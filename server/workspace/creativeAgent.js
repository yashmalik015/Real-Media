const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

const DESTRUCTIVE_RESOLVE_ACTIONS = new Set([
  'delete_project',
  'overwrite_render',
  'remove_media_pool_clips',
  'quit_resolve',
]);

const ALLOWED_RESOLVE_ACTIONS = new Set([
  'launch_resolve',
  'focus_resolve',
  'open_page',
  'create_project',
  'load_project',
  'save_project',
  'import_media',
  'create_timeline',
  'append_clips_to_timeline',
  'import_subtitle',
  'set_render_preset',
  'start_render',
  ...DESTRUCTIVE_RESOLVE_ACTIONS,
]);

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
    executionLocation: 'backend-api-key-only',
    note: apiKey
      ? 'Anthropic API key configured on backend for local DaVinci Resolve agent planning.'
      : 'Set ANTHROPIC_API_KEY in Hostinger backend environment to activate live Claude Resolve control.',
  };
}

function estimateCostUsd(model, usage = {}) {
  const rates = MODEL_PRICING[model] || { inputPerM: 3.0, outputPerM: 15.0 };
  const inCost = ((usage.input_tokens || 0) / 1_000_000) * rates.inputPerM;
  const outCost = ((usage.output_tokens || 0) / 1_000_000) * rates.outputPerM;
  return Number((inCost + outCost).toFixed(6));
}

function sanitizeResolveState(state = {}) {
  return {
    connectorConnected: Boolean(state?.connectorConnected),
    installed: Boolean(state?.installed),
    bundlePath: String(state?.bundlePath || ''),
    version: String(state?.version || ''),
    running: Boolean(state?.running),
    externalScriptingAvailable: Boolean(state?.externalScriptingAvailable),
    scriptingNote: String(state?.scriptingNote || ''),
    activePage: state?.activePage || null,
    currentProject: state?.currentProject || null,
    projects: Array.isArray(state?.projects) ? state.projects.slice(0, 60) : [],
    mediaPoolCount: Number(state?.mediaPoolCount || 0),
    mediaPoolItems: Array.isArray(state?.mediaPoolItems) ? state.mediaPoolItems.slice(0, 80) : [],
    currentTimeline: state?.currentTimeline || null,
    renderJobs: Array.isArray(state?.renderJobs) ? state.renderJobs.slice(0, 20) : [],
    permissions: state?.permissions || { screenRecordingGranted: false, accessibilityGranted: false },
  };
}

export async function runCreativeAgentTurn({
  userId,
  connectorId = '',
  prompt,
  resolveState = {},
  workspaceService,
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Prompt is required.');

  const inspectedState = sanitizeResolveState(resolveState);
  const cfg = getAgentConfigStatus();

  if (!cfg.configured) {
    const plan = [
      `Checked local Resolve status: installed=${inspectedState.installed ? 'Yes' : 'No'}, running=${inspectedState.running ? 'Yes' : 'No'}, externalScripting=${inspectedState.externalScriptingAvailable ? 'Active' : 'Unavailable'}`,
      inspectedState.currentProject
        ? `Active Project: "${inspectedState.currentProject}" (${inspectedState.mediaPoolCount} clips in Media Pool)`
        : 'No active DaVinci Resolve project detected via External Scripting.',
      'Configure ANTHROPIC_API_KEY in backend environment to enable Claude multi-step Resolve automation.',
    ];
    const reply =
      'Anthropic Claude API (`ANTHROPIC_API_KEY`) is not configured on the backend yet. I inspected your real local DaVinci Resolve connector state below without pretending edits happened.';
    await workspaceService.logAgentAction({
      userId,
      connectorId,
      prompt: cleanPrompt,
      configured: false,
      summary: reply,
    });
    return {
      configured: false,
      model: cfg.model,
      reply,
      inspectedState,
      plan,
      safeOperations: [],
      pendingConfirmations: [],
      usage: { inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 },
    };
  }

  const systemInstruction = `You are ASSETS WEBER CREATIVE AGENT, helping an authenticated creator operate their REAL local installation of Blackmagic Design DaVinci Resolve via the Assets Weber Creative Connector running on their computer.

STRICT TRUTHFULNESS & SAFETY RULES:
1. NEVER claim an operation succeeded before the local connector executes and confirms it. Describe operations you are dispatching to the local connector.
2. Check "inspectedState.externalScriptingAvailable". If DaVinci Resolve is not running yet, you may propose "launch_resolve" first. If externalScriptingAvailable is false even while Resolve is running (e.g. Free edition or External Scripting not enabled in Preferences > System > General > Local), state that limitation clearly and only propose supported window/launch actions.
3. Propose ONLY actions from this exact allowlist:
   - "launch_resolve": {}
   - "focus_resolve": {}
   - "open_page": { "page": "media"|"cut"|"edit"|"fusion"|"color"|"fairlight"|"deliver" }
   - "create_project": { "name": string }
   - "load_project": { "name": string }
   - "save_project": {}
   - "import_media": { "filePaths": string[] }
   - "create_timeline": { "name": string, "clipNames"?: string[] }
   - "append_clips_to_timeline": { "clipNames"?: string[] }
   - "import_subtitle": { "filePath": string }
   - "set_render_preset": { "presetName"?: string, "format"?: string, "codec"?: string, "targetDir"?: string, "customName"?: string, "width"?: number, "height"?: number }
   - "start_render": {}
   - Destructive (always requires user confirmation): "delete_project" ({ "name" }), "overwrite_render" ({ "targetDir", "customName" }), "remove_media_pool_clips" ({ "clipNames": string[] }), "quit_resolve" ({})

Respond STRICTLY as valid JSON:
{
  "reply": "Clear explanation referencing inspected local Resolve state and what actions are proposed.",
  "plan": ["Step 1", "Step 2"],
  "operations": [
    { "action": "open_page", "params": { "page": "deliver" }, "reason": "Switch to Deliver page before setting export options" }
  ]
}`;

  const userMessage = `LOCAL DAVINCI RESOLVE STATE (FROM USER'S CONNECTOR):\n${JSON.stringify(inspectedState, null, 2)}\n\nUSER INSTRUCTION:\n${cleanPrompt}`;

  const apiRes = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 1400,
      system: systemInstruction,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  const apiJson = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    throw new Error(apiJson?.error?.message || `Anthropic API returned ${apiRes.status}`);
  }

  const rawText = (apiJson?.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();

  let parsed = { reply: rawText, plan: [], operations: [] };
  try {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) parsed = JSON.parse(match[0]);
  } catch {
    parsed = { reply: rawText, plan: [], operations: [] };
  }

  const rawOps = Array.isArray(parsed.operations) ? parsed.operations : [];
  const validOps = rawOps.filter((op) => ALLOWED_RESOLVE_ACTIONS.has(op?.action));
  const safeOperations = validOps.filter((op) => !DESTRUCTIVE_RESOLVE_ACTIONS.has(op.action));
  const pendingConfirmations = validOps.filter((op) => DESTRUCTIVE_RESOLVE_ACTIONS.has(op.action));

  const usage = {
    inputTokens: apiJson?.usage?.input_tokens || 0,
    outputTokens: apiJson?.usage?.output_tokens || 0,
    estimatedCostUsd: estimateCostUsd(cfg.model, apiJson?.usage),
  };

  await workspaceService.logAgentAction({
    userId,
    connectorId,
    prompt: cleanPrompt,
    configured: true,
    model: cfg.model,
    usage,
    safeOperationCount: safeOperations.length,
    pendingConfirmationCount: pendingConfirmations.length,
    reply: parsed.reply,
  });

  return {
    configured: true,
    model: cfg.model,
    reply: parsed.reply || 'Prepared verified Resolve operations for your local connector.',
    inspectedState,
    plan: Array.isArray(parsed.plan) ? parsed.plan : [],
    safeOperations,
    pendingConfirmations,
    requiresConnectorExecution: true,
    usage,
  };
}
