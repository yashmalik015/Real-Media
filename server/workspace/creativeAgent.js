import { davinciAdapter } from './adapters/DaVinciResolveAdapter.js';
import { getUserWorkspaceDir, listUserWorkspaceFiles } from './userStorage.js';

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

const DESTRUCTIVE_ACTIONS = new Set([
  'delete_project_file',
  'overwrite_export',
  'remove_media',
  'close_unsaved_project',
  'quit',
]);

// Conservative pricing map ($ per 1M input/output tokens) for tracking estimates only
const MODEL_PRICING = {
  'claude-sonnet-4-20250514': { inputPerM: 3.0, outputPerM: 15.0 },
  'claude-3-7-sonnet-20250219': { inputPerM: 3.0, outputPerM: 15.0 },
  'claude-3-5-haiku-20241022': { inputPerM: 0.8, outputPerM: 4.0 },
};

export function getAgentConfigStatus() {
  const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
  const model = String(process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514').trim();
  return {
    configured: Boolean(apiKey),
    provider: 'anthropic-claude-platform',
    model,
    note: apiKey
      ? 'Anthropic API key detected on backend.'
      : 'Set ANTHROPIC_API_KEY in backend environment to enable live Assets Weber Creative Agent reasoning.',
  };
}

function estimateCostUsd(model, usage = {}) {
  const rates = MODEL_PRICING[model] || { inputPerM: 3.0, outputPerM: 15.0 };
  const inCost = ((usage.input_tokens || 0) / 1_000_000) * rates.inputPerM;
  const outCost = ((usage.output_tokens || 0) / 1_000_000) * rates.outputPerM;
  return Number((inCost + outCost).toFixed(6));
}

export async function runCreativeAgentTurn({
  userId,
  sessionId = null,
  projectId = '',
  prompt,
  workspaceService,
  executeSafeActions = false,
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Prompt is required.');

  const [resolveState, filesInfo] = await Promise.all([
    davinciAdapter.getApplicationState().catch((e) => ({ running: false, error: e.message })),
    Promise.resolve(listUserWorkspaceFiles(userId, projectId)),
  ]);

  const capabilities = davinciAdapter.reportCapabilities();
  const cfg = getAgentConfigStatus();

  if (!cfg.configured) {
    const result = {
      configured: false,
      model: cfg.model,
      reply:
        'Anthropic Claude API (`ANTHROPIC_API_KEY`) is not configured on the backend server yet. I inspected your live workspace and DaVinci Resolve state honestly below without faking edits.',
      inspectedState: resolveState,
      workspaceFileCount: filesInfo.files.length,
      plan: [
        'Inspect DaVinci Resolve process & scripting status',
        'Verify user-isolated project media files',
        'Configure ANTHROPIC_API_KEY on backend to activate Claude planning & brokered execution',
      ],
      safeActions: [],
      pendingConfirmations: [],
      executedResults: [],
      usage: { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
    };
    await workspaceService.logAgentAction({
      userId,
      sessionId,
      projectId,
      prompt: cleanPrompt,
      configured: false,
      resultSummary: result.reply,
    });
    return result;
  }

  const systemInstruction = `You are ASSETS WEBER CREATIVE AGENT, embedded inside Assets Weber Creative Workspace to assist authenticated creators operating Blackmagic Design DaVinci Resolve.

STRICT TRUTHFULNESS & SAFETY RULES:
1. NEVER pretend an edit, color grade, render, or subtitle operation completed unless the software actually executed it.
2. Only propose brokered Resolve scripting actions from this exact allowlist:
   - "list_projects" ({})
   - "open_page" ({ "page": "media"|"cut"|"edit"|"fusion"|"color"|"fairlight"|"deliver" })
   - "create_project" ({ "name": "..." })
   - "load_project" ({ "name": "..." })
   - "save_project" ({})
   - "export_project" ({ "name": "..." })
   - "import_media" ({ "filePaths": [...] })
   - "quit" ({}) [DESTRUCTIVE - MUST ASK CONFIRMATION]
3. Mark any destructive action (deleting files, overwriting exports, removing media, closing unsaved work, quitting) inside "pendingConfirmations".
4. Note honestly which visual actions (fine color wheels, Magic Mask, timeline blade cuts) require the user to interact via the live streamed Resolve UI or await future scripting hooks.

Respond STRICTLY in valid JSON matching:
{
  "reply": "Clear concise summary for the user",
  "plan": ["Step 1...", "Step 2..."],
  "safeActions": [{"action": "open_page", "params": {"page": "color"}, "reason": "..."}],
  "pendingConfirmations": [{"action": "...", "params": {}, "warning": "..."}],
  "uiGuidance": "What must be performed interactively inside streamed Resolve UI if scripting API cannot execute it directly"
}`;

  const userContextMessage = JSON.stringify({
    userRequest: cleanPrompt,
    resolveState,
    capabilities,
    availableProjectFiles: filesInfo.files.slice(0, 40).map((f) => ({
      name: f.name,
      relativePath: f.relativePath,
      size: f.size,
      folder: f.folder,
    })),
  });

  const apiRes = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 1200,
      system: systemInstruction,
      messages: [{ role: 'user', content: userContextMessage }],
    }),
  });

  const rawJson = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    throw new Error(rawJson.error?.message || `Anthropic API returned ${apiRes.status}`);
  }

  const rawText = rawJson.content?.map((c) => c.text || '').join('\n') || '{}';
  let parsed = {};
  try {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
  } catch {
    parsed = {
      reply: rawText,
      plan: [],
      safeActions: [],
      pendingConfirmations: [],
      uiGuidance: '',
    };
  }

  const safeActions = Array.isArray(parsed.safeActions)
    ? parsed.safeActions.filter((a) => a && !DESTRUCTIVE_ACTIONS.has(a.action))
    : [];
  const pendingConfirmations = Array.isArray(parsed.pendingConfirmations) ? parsed.pendingConfirmations : [];

  const executedResults = [];
  if (executeSafeActions && safeActions.length > 0 && resolveState.running && resolveState.scriptingAvailable) {
    const userRoot = getUserWorkspaceDir(userId);
    for (const step of safeActions.slice(0, 5)) {
      try {
        const execRes = await davinciAdapter.executeBrokeredAction(step.action, step.params || {}, userRoot);
        executedResults.push({ action: step.action, ok: true, result: execRes });
      } catch (err) {
        executedResults.push({ action: step.action, ok: false, error: err.message });
      }
    }
  }

  const usage = {
    inputTokens: rawJson.usage?.input_tokens || 0,
    outputTokens: rawJson.usage?.output_tokens || 0,
    estimatedCostUsd: estimateCostUsd(cfg.model, rawJson.usage),
  };

  await workspaceService.logAgentAction({
    userId,
    sessionId,
    projectId,
    prompt: cleanPrompt,
    configured: true,
    model: cfg.model,
    usage,
    plan: parsed.plan || [],
    executedResults,
    pendingConfirmations,
  });

  return {
    configured: true,
    model: cfg.model,
    reply: parsed.reply || '',
    plan: parsed.plan || [],
    safeActions,
    pendingConfirmations,
    uiGuidance: parsed.uiGuidance || '',
    executedResults,
    inspectedState: resolveState,
    usage,
  };
}
