const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

const DESTRUCTIVE_OPS = new Set(['reset_scene', 'overwrite_deliverable', 'delete_project']);

const ALLOWED_TOOL_SCHEMAS = {
  blender: new Set([
    'build_modern_commercial_building',
    'set_lighting_mood',
    'update_material_palette',
    'set_camera_preset',
    'add_uploaded_asset',
    'render_preview',
    'open_in_gui',
    ...DESTRUCTIVE_OPS,
  ]),
  'davinci-resolve': new Set([
    'open_in_gui',
    'inspect_projects',
    'open_page',
    'create_project',
    'import_media',
    'create_timeline',
    'save_project',
    'start_render',
  ]),
};

export function getAgentConfigStatus() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const model = String(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  return {
    configured: Boolean(apiKey),
    provider: 'google-gemini-api',
    model,
    note: apiKey
      ? 'Gemini orchestration API active on backend.'
      : 'Set GEMINI_API_KEY in backend environment (.env / Hostinger secrets) to activate dynamic Gemini task planning.',
  };
}

function isAllowedOp(appId, operation) {
  const allowedSet = ALLOWED_TOOL_SCHEMAS[appId];
  return Boolean(allowedSet && allowedSet.has(operation));
}

export async function runCreativeAgentTurn({
  userId,
  projectSlug = '',
  selectedAppId = 'auto',
  prompt,
  references = [],
  agentHealth = {},
  localManifest = null,
  workspaceService,
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Prompt is required.');

  const appsList = Array.isArray(agentHealth?.apps) ? agentHealth.apps : [];
  const cfg = getAgentConfigStatus();

  if (!cfg.configured) {
    const installedNames = appsList.filter((a) => a.installed).map((a) => `${a.name} (${a.version || 'detected'})`);
    const reply =
      'GEMINI_API_KEY is not configured in the backend environment yet. Your key in `.env` must be set cleanly on the server (never hardcoded in the repository). Once configured, Gemini will plan multi-step tool actions for your local apps.';
    await workspaceService.logAgentAction({
      userId,
      projectSlug,
      prompt: cleanPrompt,
      configured: false,
      summary: reply,
    });
    return {
      configured: false,
      model: cfg.model,
      reply,
      selectedAppId: selectedAppId === 'auto' ? 'blender' : selectedAppId,
      plan: [
        `Connected Agent Apps: ${installedNames.length ? installedNames.join(', ') : 'Awaiting Local Agent detection'}`,
        `Uploaded Input Assets in Project: ${(localManifest?.inputAssets || []).length}`,
        'Add GEMINI_API_KEY to backend .env / secrets manager and restart server to activate Gemini planning.',
      ],
      safeOperations: [],
      pendingConfirmations: [],
      usage: { inputTokens: 0, outputTokens: 0 },
    };
  }

  const systemPrompt = `You are AW CREATIVE AGENT, an experienced creative director and technical artist operating REAL native software installed on the user's computer via the AW Local Agent.

INSTALLED / AVAILABLE APPS ON USER MACHINE:
${JSON.stringify(appsList.map((a) => ({ appId: a.appId, name: a.name, installed: a.installed, version: a.version, capabilities: a.capabilities })), null, 2)}

CURRENT PROJECT MANIFEST:
${JSON.stringify({ projectSlug, selectedAppId, inputAssets: localManifest?.inputAssets || [], deliverables: localManifest?.deliverables || [] }, null, 2)}

VISUAL REFERENCES SUPPLIED IN CHAT: ${references.length} image/asset summary items.

TOOL ALLOWLIST & SCHEMAS:
For "blender":
- "build_modern_commercial_building": { "palette": "terracotta"|"minimal_concrete"|"sandstone", "mood": "golden_hour"|"overcast_daylight"|"night_architectural", "floors": 2..5, "brandText": string, "renderWidth": 1024, "renderHeight": 576 }
- "set_lighting_mood": { "mood": "golden_hour"|"overcast_daylight"|"night_architectural" }
- "update_material_palette": { "palette": "terracotta"|"minimal_concrete"|"sandstone"|"dark_obsidian" }
- "set_camera_preset": { "preset": "hero_3quarter"|"street_level"|"aerial_axonometric"|"close_up_facade" }
- "add_uploaded_asset": { "filename": string }
- "render_preview": {}
- "open_in_gui": {}
For "davinci-resolve":
- "open_in_gui": {}
- "inspect_projects": {}
- "open_page": { "page": "media"|"cut"|"edit"|"fusion"|"color"|"fairlight"|"deliver" }
- "create_project": { "name": string }
- "import_media": {} (imports all assets from project Input_Assets/ into Resolve Media Pool)
- "create_timeline": { "name": string }
- "save_project": {}
- "start_render": {}

STRICT RULES:
1. NEVER emit arbitrary shell code. Choose ONLY documented operations from the allowlist above.
2. Auto-select the best installed app ("blender" for 3D modeling/architecture/products/lighting, "davinci-resolve" for video editing/color) if selectedAppId is "auto".
3. Never claim an operation already rendered or succeeded — the Local Agent will run and verify your operations immediately after your response.

Respond strictly in valid JSON:
{
  "selectedAppId": "blender",
  "reply": "Clear explanation of the creative approach and operations queued for AW Local Agent.",
  "plan": ["Step 1...", "Step 2..."],
  "operations": [
    { "appId": "blender", "operation": "build_modern_commercial_building", "params": { "palette": "terracotta", "mood": "golden_hour", "floors": 3, "brandText": "ASSETS WEBER" }, "reason": "Build 3-story Indian commercial building with terracotta jaali & glass storefront" }
  ]
}`;

  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const isVercelGateway = apiKey.startsWith('vcp_');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  let apiJson = {};
  let rawText = '';
  try {
    if (isVercelGateway) {
      const contentParts = [{ type: 'text', text: `${systemPrompt}\n\nUSER PROMPT:\n${cleanPrompt}` }];
      for (const ref of references.slice(0, 4)) {
        if (ref?.mimeType?.startsWith('image/') && ref?.base64Inline) {
          contentParts.push({ type: 'image_url', image_url: { url: ref.base64Inline } });
        }
      }
      const modelName = cfg.model.includes('/') ? cfg.model : `google/${cfg.model}`;
      const apiRes = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [{ role: 'user', content: contentParts }],
          response_format: { type: 'json_object' },
          temperature: 0.35,
        }),
        signal: controller.signal,
      });
      apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        throw new Error(apiJson?.error?.message || `Vercel AI Gateway returned HTTP ${apiRes.status}`);
      }
      rawText = String(apiJson?.choices?.[0]?.message?.content || '').trim();
    } else {
      const parts = [{ text: `${systemPrompt}\n\nUSER PROMPT:\n${cleanPrompt}` }];
      for (const ref of references.slice(0, 4)) {
        if (ref?.mimeType?.startsWith('image/') && ref?.base64Inline) {
          const cleanB64 = ref.base64Inline.includes(',') ? ref.base64Inline.split(',')[1] : ref.base64Inline;
          parts.push({ inlineData: { mimeType: ref.mimeType, data: cleanB64 } });
        }
      }
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
      const apiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.35 },
        }),
        signal: controller.signal,
      });
      apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        throw new Error(apiJson?.error?.message || `Gemini API returned HTTP ${apiRes.status}`);
      }
      rawText = (apiJson?.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('\n')
        .trim();
    }
  } finally {
    clearTimeout(timeout);
  }

  let parsed = { selectedAppId: 'blender', reply: rawText, plan: [], operations: [] };
  try {
    const m = rawText.match(/\{[\s\S]*\}/);
    if (m) parsed = JSON.parse(m[0]);
  } catch {
    parsed = { selectedAppId: 'blender', reply: rawText, plan: [], operations: [] };
  }

  const rawOps = Array.isArray(parsed.operations) ? parsed.operations : [];
  const validOps = rawOps.filter((op) => isAllowedOp(op?.appId || parsed.selectedAppId, op?.operation));
  const safeOperations = validOps.filter((op) => !DESTRUCTIVE_OPS.has(op.operation));
  const pendingConfirmations = validOps.filter((op) => DESTRUCTIVE_OPS.has(op.operation));

  const usage = {
    inputTokens: apiJson?.usageMetadata?.promptTokenCount || apiJson?.usage?.prompt_tokens || 0,
    outputTokens: apiJson?.usageMetadata?.candidatesTokenCount || apiJson?.usage?.completion_tokens || 0,
  };

  await workspaceService.logAgentAction({
    userId,
    projectSlug,
    prompt: cleanPrompt,
    configured: true,
    model: cfg.model,
    usage,
    safeOperationCount: safeOperations.length,
    reply: parsed.reply,
  });

  return {
    configured: true,
    model: cfg.model,
    selectedAppId: parsed.selectedAppId || 'blender',
    reply: parsed.reply || 'Structured execution plan ready for AW Local Agent.',
    plan: Array.isArray(parsed.plan) ? parsed.plan : [],
    safeOperations,
    pendingConfirmations,
    usage,
  };
}
