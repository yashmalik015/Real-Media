import { useCallback, useEffect, useRef, useState } from 'react';
import '../../../styles/creativeWorkspace.css';
import {
  AlertTriangle,
  Bot,
  Box,
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Laptop,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Square,
  Upload,
} from 'lucide-react';
import { api } from '../../../api.js';

const DEFAULT_AGENT_URL = 'http://127.0.0.1:4949';
const TOKEN_STORAGE_KEY = 'aw_creative_agent_token';

const BUILDING_TEST_PROMPT =
  'Create a realistic small modern Indian commercial building with materials, lighting and a camera. Save the editable Blender project and render a preview.';

export function CreativeWorkspacePage({ user, onOpenAuth }) {
  const [agentUrl, setAgentUrl] = useState(DEFAULT_AGENT_URL);
  const [agentToken, setAgentToken] = useState(() => {
    try {
      return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [catalogApps, setCatalogApps] = useState([]);
  const [agentHealth, setAgentHealth] = useState(null);
  const [pairedDevices, setPairedDevices] = useState([]);
  const [localProjects, setLocalProjects] = useState([]);
  const [agentConfig, setAgentConfig] = useState({ configured: false, model: 'gemini-2.5-flash' });
  const [pairingInfo, setPairingInfo] = useState(null);

  const [selectedAppId, setSelectedAppId] = useState('auto');
  const [projectName, setProjectName] = useState('Indian_Commercial_Building');
  const [projectSlug, setProjectSlug] = useState('Indian_Commercial_Building');
  const [manifest, setManifest] = useState(null);

  const [uploadedRefs, setUploadedRefs] = useState([]); // { filename, mimeType, sizeBytes, base64Inline? }
  const [promptInput, setPromptInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [taskPlan, setTaskPlan] = useState([]);
  const [completedOps, setCompletedOps] = useState([]);
  const [failedOps, setFailedOps] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [activePreviewPath, setActivePreviewPath] = useState('');
  const [previewNonce, setPreviewNonce] = useState(0);

  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const fileInputRef = useRef(null);

  const saveToken = (tok) => {
    setAgentToken(tok);
    try {
      if (tok) sessionStorage.setItem(TOKEN_STORAGE_KEY, tok);
      else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore restricted storage mode
    }
  };

  const agentFetch = useCallback(
    async (path, options = {}, tokenOverride = null) => {
      const tok = tokenOverride !== null ? tokenOverride : agentToken;
      const headers = { ...(options.headers || {}) };
      if (tok) headers['X-AW-Agent-Token'] = tok;
      if (options.body && typeof options.body === 'object') {
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(`${agentUrl.replace(/\/$/, '')}${path}`, {
        ...options,
        headers,
        body: options.body && typeof options.body === 'object' ? JSON.stringify(options.body) : options.body,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(json.error || `AW Local Agent error (${res.status})`);
        err.status = res.status;
        err.payload = json;
        throw err;
      }
      return json;
    },
    [agentUrl, agentToken]
  );

  const refreshState = useCallback(async () => {
    try {
      const cat = await api.getWorkspaceCatalog();
      if (cat?.apps) setCatalogApps(cat.apps);
    } catch {
      // Ignore catalog failure
    }

    if (user) {
      try {
        const ov = await api.getWorkspaceOverview();
        if (ov?.apps) setCatalogApps(ov.apps);
        if (ov?.connectors) setPairedDevices(ov.connectors);
        if (ov?.agentConfig) setAgentConfig(ov.agentConfig);
      } catch {
        // Ignore if session expiring
      }
    }

    try {
      const h = await fetch(`${agentUrl.replace(/\/$/, '')}/api/agent/health`).then((r) => r.json());
      setAgentHealth(h);

      if (user && agentToken) {
        try {
          const pr = await agentFetch('/api/agent/projects');
          setLocalProjects(pr.projects || []);
          const current = (pr.projects || []).find((p) => p.slug === projectSlug || p.name === projectName);
          if (current) {
            setManifest(current);
            const prevDeliv = (current.deliverables || []).find((d) => d.kind === 'render_preview');
            if (prevDeliv?.relativePath) setActivePreviewPath(prevDeliv.relativePath);
          }
        } catch {
          // Ignore 401 before pairing
        }
      }
    } catch {
      setAgentHealth(null);
    }
  }, [user, agentUrl, agentToken, projectSlug, projectName, agentFetch]);

  useEffect(() => {
    refreshState();
    const iv = setInterval(refreshState, 5000);
    return () => clearInterval(iv);
  }, [refreshState]);

  // Pairing flow
  const handlePairComputer = async () => {
    try {
      const minted = await api.createWorkspaceConnectorToken({
        deviceName: agentHealth?.deviceName || 'macOS Workstation',
        platform: agentHealth?.platform || 'macOS',
      });
      if (!minted?.connectorToken) throw new Error('Token mint failed.');

      try {
        await fetch(`${agentUrl.replace(/\/$/, '')}/api/agent/bind-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(agentToken ? { 'X-AW-Agent-Token': agentToken } : {}),
          },
          body: JSON.stringify(minted),
        }).then(async (r) => {
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || 'Could not bind token to AW Local Agent.');
        });
        saveToken(minted.connectorToken);
        setStatusNote('AW Local Agent paired cleanly to your Assets Weber account.');
        await refreshState();
      } catch (err) {
        saveToken(minted.connectorToken);
        setPairingInfo({
          cliCommand: `python3 local_agent/aw_local_agent.py --token ${minted.connectorToken}`,
        });
        setStatusNote(err.message || 'Start ./local_agent/start-agent.sh on your Mac and pair.');
      }
    } catch (err) {
      setStatusNote(err.message || 'Pairing failed.');
    }
  };

  const handleGeneratePairingCode = async () => {
    try {
      const res = await api.createWorkspacePairingCode({ deviceName: agentHealth?.deviceName || 'Mac' });
      setPairingInfo({
        code: res.pairingCode,
        cliCommand: `python3 local_agent/aw_local_agent.py --pair ${res.pairingCode} --server ${window.location.origin}`,
      });
    } catch (err) {
      setStatusNote(err.message || 'Could not generate pairing code.');
    }
  };

  // New / Select Project
  const handleCreateOrSwitchProject = async (customName) => {
    const clean = String(customName || '').trim();
    if (!clean) return;
    setProjectName(clean);
    if (!agentToken || !agentHealth?.agentRunning) {
      setProjectSlug(clean.replace(/[^a-zA-Z0-9_-]+/g, '_'));
      setStatusNote(`Selected project "${clean}". Pair AW Local Agent to initialize ~/AW_Creative_Projects folder.`);
      return;
    }
    try {
      const appToUse = selectedAppId === 'auto' ? 'blender' : selectedAppId;
      const res = await agentFetch('/api/agent/projects/ensure', {
        method: 'POST',
        body: { name: clean, appId: appToUse },
      });
      if (res?.manifest) {
        setProjectSlug(res.manifest.slug);
        setManifest(res.manifest);
        setActivePreviewPath('');
        await api.syncWorkspaceProject({
          id: res.manifest.slug,
          slug: res.manifest.slug,
          name: clean,
          appId: appToUse,
          localManifest: res.manifest,
          deliverables: res.manifest.deliverables || [],
        }).catch(() => {});
        await refreshState();
        setStatusNote(`Initialized project folder: ${res.projectDir}`);
      }
    } catch (err) {
      setStatusNote(err.message || 'Could not initialize local project.');
    }
  };

  // Auto-flush any assets uploaded before AW Local Agent finished pairing
  useEffect(() => {
    if (!agentToken || !agentHealth?.agentRunning) return;
    const pending = uploadedRefs.filter((r) => !r.syncedToLocal && r.dataUrl);
    if (!pending.length) return;
    (async () => {
      for (const item of pending) {
        try {
          const res = await agentFetch('/api/agent/projects/upload-asset', {
            method: 'POST',
            body: { projectSlug, filename: item.filename, base64Data: item.dataUrl },
          });
          if (res?.asset) {
            setUploadedRefs((prev) =>
              prev.map((x) => (x.filename === item.filename ? { ...x, ...res.asset, syncedToLocal: true } : x))
            );
          }
        } catch {
          // Ignore transient upload error
        }
      }
      await refreshState();
    })();
  }, [agentToken, agentHealth?.agentRunning, uploadedRefs, projectSlug, agentFetch, refreshState]);

  // Upload assets -> saved strictly inside project's local Input_Assets/ directory!
  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const newRefs = [];
    for (const file of files) {
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      let stored = { filename: file.name, relativePath: file.name, sizeBytes: file.size };
      let syncedToLocal = false;
      if (agentToken && agentHealth?.agentRunning) {
        try {
          const res = await agentFetch('/api/agent/projects/upload-asset', {
            method: 'POST',
            body: { projectSlug, filename: file.name, base64Data: dataUrl },
          });
          if (res?.asset) {
            stored = res.asset;
            syncedToLocal = true;
          }
        } catch {
          // Keep ref in chat and sync once agent connects
        }
      }
      newRefs.push({
        ...stored,
        syncedToLocal,
        dataUrl,
        mimeType: file.type || 'application/octet-stream',
        base64Inline: file.type?.startsWith('image/') && file.size < 2 * 1024 * 1024 ? dataUrl : null,
      });
    }
    setUploadedRefs((prev) => [...prev, ...newRefs]);
    setStatusNote(
      agentToken && agentHealth?.agentRunning
        ? `Saved ${newRefs.length} file(s) to Input_Assets.`
        : `Queued ${newRefs.length} file(s) locally — will sync into Input_Assets when AW Local Agent connects.`
    );
    await refreshState();
  };

  // Execute array of typed adapter operations on AW Local Agent
  const executeOperationsOnLocalAgent = async (ops) => {
    const stepResults = [];
    for (const op of ops) {
      const res = await agentFetch('/api/agent/execute', {
        method: 'POST',
        body: {
          appId: op.appId || (selectedAppId === 'auto' ? 'blender' : selectedAppId),
          operation: op.operation,
          params: op.params || {},
          projectSlug,
          confirmed: Boolean(op.confirmed),
        },
      }).catch((err) => ({ ok: false, operation: op.operation, error: err.message }));

      stepResults.push({ operation: op.operation, appId: op.appId, ...res });
      if (res.ok) {
        setCompletedOps((prev) => [...prev, { operation: op.operation, detail: res.previewRelPath || 'Verified' }]);
        if (res.manifest) setManifest(res.manifest);
        if (res.previewRelPath) {
          setActivePreviewPath(res.previewRelPath);
          setPreviewNonce((n) => n + 1);
        }
      } else {
        setFailedOps((prev) => [...prev, { operation: op.operation, error: res.error || 'Failed' }]);
      }
    }
    await api.confirmCreativeAgentExecution({ projectSlug, executedResults: stepResults }).catch(() => {});
    await refreshState();
    return stepResults;
  };

  // Send natural language task -> Gemini Orchestrator -> AW Local Agent
  const handleSendTask = async (e, overridePrompt = null) => {
    e?.preventDefault();
    const prompt = String(overridePrompt !== null ? overridePrompt : promptInput).trim();
    if (!prompt || busy) return;
    setBusy(true);
    setPromptInput('');
    setMessages((prev) => [...prev, { role: 'user', text: prompt, refs: uploadedRefs.map((r) => r.filename) }]);

    try {
      const planRes = await api.sendCreativeAgentMessage({
        projectSlug,
        selectedAppId,
        prompt,
        references: uploadedRefs,
        agentHealth,
        localManifest: manifest,
      });

      if (planRes.plan?.length) setTaskPlan(planRes.plan);

      let executed = [];
      if (planRes.safeOperations?.length && agentHealth?.agentRunning && agentToken) {
        executed = await executeOperationsOnLocalAgent(planRes.safeOperations);
      }

      if (planRes.pendingConfirmations?.length) {
        setPendingApprovals(planRes.pendingConfirmations);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: planRes.reply,
          plan: planRes.plan || [],
          executed,
          configured: planRes.configured,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: err?.message || 'Task orchestration failed.' }]);
    } finally {
      setBusy(false);
    }
  };

  // Direct verified Blender execution button (works cleanly even while setting up GEMINI_API_KEY!)
  const handleRunDirectBlenderBuild = async () => {
    if (!agentHealth?.agentRunning || !agentToken || busy) return;
    setBusy(true);
    setMessages((prev) => [...prev, { role: 'user', text: BUILDING_TEST_PROMPT }]);
    setTaskPlan([
      '1. Initialize project folder ~/AW_Creative_Projects/' + projectSlug,
      '2. Execute Blender 5.x bpy architectural scene generator (Indian Commercial Building)',
      '3. Save editable Native_Projects/*.blend & render Previews/*_preview.png',
    ]);
    try {
      const executed = await executeOperationsOnLocalAgent([
        {
          appId: 'blender',
          operation: 'build_modern_commercial_building',
          params: { palette: 'terracotta', mood: 'golden_hour', floors: 3, brandText: 'ASSETS WEBER' },
        },
      ]);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: executed[0]?.ok
            ? `Blender ${executed[0].blenderVersion} built ${executed[0].objectCount} objects & ${executed[0].materialCount} PBR materials using ${executed[0].renderEngine}, saved the editable .blend file, and rendered the preview image.`
            : `Blender task failed: ${executed[0]?.error}`,
          executed,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleControl = async (command) => {
    if (!agentToken) return;
    try {
      const res = await agentFetch('/api/agent/control', { method: 'POST', body: { command } });
      setStatusNote(`Execution control: ${res.executionState?.status || command}`);
      await refreshState();
    } catch (err) {
      setStatusNote(err.message);
    }
  };

  const detectedApps = agentHealth?.apps || catalogApps;
  const activeAppObj =
    detectedApps.find((a) => a.appId === (selectedAppId === 'auto' ? 'blender' : selectedAppId)) || detectedApps[0];
  const isPaired = Boolean(agentHealth?.agentRunning && agentToken);

  // ── Logged-Out Landing Overview ──
  if (!user) {
    return (
      <section className="aw-ca-page">
        <div className="aw-ca-container" style={{ maxWidth: 1240, gap: 18 }}>
          <div className="aw-ca-card">
            <span className="aw-ca-eyebrow">ASSETS WEBER CREATIVE WORKSPACE // AW CREATIVE AGENT</span>
            <h1 className="aw-ca-h1">AI AGENT FOR REAL CREATIVE SOFTWARE</h1>
            <p className="aw-ca-lead">
              Control real native applications installed on your computer — <strong>Blender</strong>, <strong>DaVinci Resolve</strong>, <strong>Adobe Premiere Pro</strong>, <strong>After Effects</strong>, and <strong>SideFX Houdini</strong> — via Gemini AI planning and the paired AW Local Agent. Produces real editable project files (`.blend`, `.drp`, `.aep`, `.prproj`, `.hip`) alongside rendered deliverables.
            </p>
            <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <button type="button" onClick={onOpenAuth} className="aw-ca-btn-primary">
                Sign In To Launch AW Creative Agent
              </button>
              <span className={`aw-ca-pill ${agentHealth?.agentRunning ? 'ok' : ''}`}>
                {agentHealth?.agentRunning
                  ? `AW LOCAL AGENT DETECTED (${agentHealth.platform})`
                  : 'AW LOCAL AGENT LOOPBACK (127.0.0.1:4949)'}
              </span>
            </div>
          </div>

          <div className="aw-ca-card" style={{ padding: 20 }}>
            <div style={{ fontFamily: 'monospace', fontSize: 11.5, color: '#fff', marginBottom: 12 }}>
              SUPPORTED SOFTWARE ADAPTER ARCHITECTURE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {detectedApps.map((app) => (
                <div key={app.appId} className="aw-ca-subcard">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13 }}>{app.name}</strong>
                    <span className={`aw-ca-pill ${app.installed ? 'ok' : ''}`} style={{ fontSize: 9 }}>
                      {app.installed ? `v${app.version || 'OK'}` : app.nativeExtension}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#92929B', marginTop: 5 }}>{app.category}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ── Authenticated 3-Column AW Creative Agent UI (Section 8 Layout) ──
  return (
    <section className="aw-ca-page">
      <div className="aw-ca-container">
        <div className="aw-ca-shell">
          {/* LEFT SIDEBAR: Projects, Applications, Connected Computers, Assets, Settings */}
          <aside className="aw-ca-left">
            <button
              type="button"
              onClick={() => handleCreateOrSwitchProject(`AW_Project_${localProjects.length + 1}`)}
              className="aw-ca-btn-primary"
              style={{ width: '100%' }}
            >
              <Plus size={13} /> New Project
            </button>

            <div>
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 6 }}>
                APPLICATIONS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <button
                  type="button"
                  onClick={() => setSelectedAppId('auto')}
                  className={`aw-ca-navitem ${selectedAppId === 'auto' ? 'active' : ''}`}
                >
                  <span>Auto-Select Best App</span>
                  <span className="aw-ca-pill red" style={{ fontSize: 9 }}>AUTO</span>
                </button>
                {detectedApps.map((app) => (
                  <button
                    key={app.appId}
                    type="button"
                    onClick={() => setSelectedAppId(app.appId)}
                    className={`aw-ca-navitem ${selectedAppId === app.appId ? 'active' : ''}`}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{app.name}</span>
                    <span className={`aw-ca-pill ${app.installed ? 'ok' : ''}`} style={{ fontSize: 9 }}>
                      {app.installed ? `v${app.version || 'ON'}` : 'N/A'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 6 }}>
                RECENT LOCAL PROJECTS ({localProjects.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {localProjects.slice(0, 6).map((lp) => (
                  <button
                    key={lp.slug}
                    type="button"
                    onClick={() => handleCreateOrSwitchProject(lp.name || lp.slug)}
                    className={`aw-ca-navitem ${projectSlug === lp.slug ? 'active' : ''}`}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lp.name || lp.slug}</span>
                    <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#92929B' }}>{lp.primaryApp}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>CONNECTED COMPUTERS</span>
                <button type="button" onClick={refreshState} style={{ background: 'transparent', color: '#92929B', cursor: 'pointer' }}>
                  <RefreshCw size={11} />
                </button>
              </div>
              <div className="aw-ca-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Laptop size={12} color="#FF174F" /> Local Mac
                  </span>
                  <span className={`aw-ca-pill ${isPaired ? 'ok' : agentHealth?.agentRunning ? 'warn' : ''}`} style={{ fontSize: 9 }}>
                    {isPaired ? 'PAIRED' : agentHealth?.agentRunning ? 'READY' : 'OFFLINE'}
                  </span>
                </div>
                {!agentHealth?.agentRunning && (
                  <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#FF963D', background: '#050508', padding: '6px 8px', borderRadius: 5, border: '1px solid rgba(255,150,61,0.35)' }}>
                    Run in Mac Terminal:<br />
                    <code style={{ color: '#fff' }}>./local_agent/start-agent.sh</code>
                  </div>
                )}
                <button type="button" onClick={handlePairComputer} className="aw-ca-btn-secondary" style={{ width: '100%', fontSize: 10 }}>
                  <KeyRound size={11} color="#00D5FF" /> {isPaired ? 'Re-Pair Computer' : 'Pair Local Agent'}
                </button>
                <button type="button" onClick={handleGeneratePairingCode} className="aw-ca-btn-secondary" style={{ width: '100%', fontSize: 10 }}>
                  Generate CLI Code
                </button>
                {pairingInfo?.cliCommand && (
                  <div style={{ fontFamily: 'monospace', fontSize: 9.5, color: '#00D5FF', wordBreak: 'break-all' }}>
                    {pairingInfo.cliCommand}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 6 }}>
                PROJECT ASSETS ({(manifest?.inputAssets || []).length})
              </div>
              <div className="aw-ca-subcard" style={{ fontSize: 11, color: '#92929B' }}>
                {!(manifest?.inputAssets || []).length
                  ? 'Drop images, 3D models (.glb/.obj), audio or video in center workspace.'
                  : (manifest.inputAssets || []).map((a) => (
                      <div key={a.filename} style={{ color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        • {a.filename}
                      </div>
                    ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              className="aw-ca-btn-secondary"
              style={{ marginTop: 'auto', width: '100%' }}
            >
              <Settings size={12} /> Agent Settings
            </button>
            {showSettings && (
              <div className="aw-ca-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
                <label>
                  Local Agent Loopback URL
                  <input value={agentUrl} onChange={(e) => setAgentUrl(e.target.value)} className="aw-ca-input" style={{ marginTop: 4 }} />
                </label>
                <div style={{ fontSize: 10, color: '#92929B', fontFamily: 'monospace' }}>
                  Paired Accounts: {pairedDevices.length}
                </div>
              </div>
            )}
          </aside>

          {/* CENTRAL WORKSPACE: Conversation, Drag-Drop Assets, Previews & Approvals */}
          <div className="aw-ca-center">
            <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', background: '#07070B', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={16} color="#FF174F" />
                <strong style={{ fontSize: 13.5 }}>AW CREATIVE AGENT</strong>
                <span className="aw-ca-pill" style={{ fontSize: 9.5 }}>{projectSlug}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`aw-ca-pill ${agentConfig.configured ? 'ok' : 'warn'}`} style={{ fontSize: 9.5 }}>
                  {agentConfig.configured ? `GEMINI (${agentConfig.model})` : 'GEMINI_API_KEY NEEDED'}
                </span>
                {statusNote && (
                  <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#00D5FF' }}>{statusNote}</span>
                )}
              </div>
            </div>

            {/* Feed + Live Render Preview */}
            <div style={{ padding: 14, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Real Rendered Preview Window */}
              {activePreviewPath && isPaired && (
                <div className="aw-ca-subcard" style={{ borderColor: 'rgba(255,23,79,0.4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontFamily: 'monospace', fontSize: 10.5 }}>
                    <span style={{ color: '#FF174F' }}>LIVE SOFTWARE RENDER PREVIEW ({activePreviewPath})</span>
                    <button
                      type="button"
                      onClick={() => executeOperationsOnLocalAgent([{ appId: 'blender', operation: 'open_in_gui' }])}
                      className="aw-ca-btn-secondary"
                      style={{ padding: '4px 9px', fontSize: 10 }}
                    >
                      <ExternalLink size={11} /> Open .blend in Blender
                    </button>
                  </div>
                  <img
                    src={`${agentUrl.replace(/\/$/, '')}/api/agent/file?project=${encodeURIComponent(projectSlug)}&path=${encodeURIComponent(activePreviewPath)}&token=${encodeURIComponent(agentToken)}&v=${previewNonce}`}
                    alt="Real native application render output"
                    style={{ width: '100%', maxHeight: 340, objectFit: 'contain', borderRadius: 6, background: '#030305' }}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {[
                      { label: 'Night Architectural Light', op: 'set_lighting_mood', params: { mood: 'night_architectural' } },
                      { label: 'Golden Hour Light', op: 'set_lighting_mood', params: { mood: 'golden_hour' } },
                      { label: 'Sandstone Palette', op: 'update_material_palette', params: { palette: 'sandstone' } },
                      { label: 'Street Camera', op: 'set_camera_preset', params: { preset: 'street_level' } },
                    ].map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        disabled={busy}
                        onClick={() => executeOperationsOnLocalAgent([{ appId: 'blender', operation: f.op, params: f.params }])}
                        className="aw-ca-btn-secondary"
                        style={{ padding: '5px 9px', fontSize: 10 }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!messages.length && (
                <div className="aw-ca-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 12.5, color: '#E0E0EA', lineHeight: 1.6 }}>
                    Describe a creative build, attach reference files or 3D assets, and watch AW Creative Agent operate your locally installed software (starting with <strong>Blender 5.3.0</strong> and <strong>DaVinci Resolve 21.1.0</strong>).
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setPromptInput(BUILDING_TEST_PROMPT)}
                      className="aw-ca-btn-secondary"
                      style={{ textAlign: 'left' }}
                    >
                      Fill Phase 3 Test Prompt (Modern Indian Commercial Building)
                    </button>
                    <button
                      type="button"
                      disabled={!isPaired || busy}
                      onClick={handleRunDirectBlenderBuild}
                      className="aw-ca-btn-primary"
                    >
                      <Box size={13} /> Execute Verified Blender 5.3 Build Now
                    </button>
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className="aw-ca-subcard"
                  style={msg.role === 'user' ? { borderColor: 'rgba(255,23,79,0.4)', background: 'rgba(255,23,79,0.08)', marginLeft: 32 } : {}}
                >
                  <div style={{ fontSize: 12.5, color: '#fff', lineHeight: 1.55 }}>{msg.text}</div>
                  {msg.refs?.length > 0 && (
                    <div style={{ marginTop: 5, fontFamily: 'monospace', fontSize: 10, color: '#00D5FF' }}>
                      Assets: {msg.refs.join(', ')}
                    </div>
                  )}
                  {msg.plan?.length > 0 && (
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontFamily: 'monospace', fontSize: 11, color: '#A0A0AC' }}>
                      {msg.plan.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ul>
                  )}
                  {msg.executed?.length > 0 && (
                    <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontFamily: 'monospace', fontSize: 11 }}>
                      {msg.executed.map((ex, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, color: ex.ok ? '#34D399' : '#FF963D' }}>
                          {ex.ok ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                          {ex.operation}: {ex.ok ? `Success (${ex.blenderVersion || 'verified'})` : ex.error}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {pendingApprovals.length > 0 && (
                <div className="aw-ca-subcard" style={{ borderColor: 'rgba(255,150,61,0.55)', background: 'rgba(255,150,61,0.1)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FF963D', fontFamily: 'monospace', fontSize: 11 }}>
                    <AlertTriangle size={13} /> APPROVAL REQUIRED FOR DESTRUCTIVE OPERATION
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={async () => {
                        const ops = pendingApprovals.map((o) => ({ ...o, confirmed: true }));
                        setPendingApprovals([]);
                        await executeOperationsOnLocalAgent(ops);
                      }}
                      className="aw-ca-btn-primary"
                    >
                      Approve Execution
                    </button>
                    <button type="button" onClick={() => setPendingApprovals([])} className="aw-ca-btn-secondary">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Drag-and-Drop Asset Zone + Chat Prompt Bar */}
            <div style={{ padding: 12, borderTop: '1px solid rgba(255,255,255,0.1)', background: '#07070B', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleUploadFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleUploadFiles(e.dataTransfer.files);
                }}
                className={`aw-ca-dropzone ${isDragging ? 'over' : ''}`}
              >
                <span>
                  {uploadedRefs.length
                    ? `Uploaded ${uploadedRefs.length} reference file(s): ${uploadedRefs.map((r) => r.filename).join(', ')}`
                    : 'Drag & drop photos, textures, logos, video, audio or 3D (.glb/.obj) assets'}
                </span>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="aw-ca-btn-secondary" style={{ padding: '4px 10px', fontSize: 10 }}>
                  <Upload size={11} /> Browse Files
                </button>
              </div>

              <form onSubmit={handleSendTask} style={{ display: 'flex', gap: 8 }}>
                <input
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Describe creative task for Blender, DaVinci Resolve, etc..."
                  className="aw-ca-input"
                />
                <button type="submit" disabled={busy || !promptInput.trim()} className="aw-ca-btn-primary">
                  <Send size={12} /> {busy ? 'Running...' : 'Execute'}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT PANEL: Selected Software, Task Plan, Pause/Stop Controls, Deliverables */}
          <aside className="aw-ca-right">
            <div className="aw-ca-subcard">
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#FF174F', marginBottom: 4 }}>
                TARGET APPLICATION
              </div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{activeAppObj?.name || 'Blender'}</div>
              <div style={{ fontSize: 11, color: '#92929B', marginTop: 3 }}>
                Version: <strong style={{ color: '#fff' }}>{activeAppObj?.version || 'Not Installed'}</strong> • Ext: <code>{activeAppObj?.nativeExtension || '.blend'}</code>
              </div>
              <div style={{ marginTop: 6, fontSize: 11, fontFamily: 'monospace', color: isPaired ? '#34D399' : '#FF963D' }}>
                Status: {isPaired ? `Connected (${agentHealth?.executionState?.status || 'idle'})` : 'Pair AW Local Agent'}
              </div>
            </div>

            <div className="aw-ca-subcard">
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 4 }}>
                PROJECT WORKSPACE FOLDER
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: 10.5, color: '#D0D0DF', wordBreak: 'break-all' }}>
                {manifest?.projectDir || `~/AW_Creative_Projects/${projectSlug}`}
              </div>
            </div>

            <div className="aw-ca-subcard">
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#00D5FF', marginBottom: 8 }}>
                EXECUTION CONTROLS
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                <button type="button" disabled={!isPaired} onClick={() => handleControl('resume')} className="aw-ca-btn-secondary" style={{ padding: '6px 4px', fontSize: 10 }}>
                  <Play size={11} /> Resume
                </button>
                <button type="button" disabled={!isPaired} onClick={() => handleControl('pause')} className="aw-ca-btn-secondary" style={{ padding: '6px 4px', fontSize: 10 }}>
                  <Pause size={11} /> Pause
                </button>
                <button type="button" disabled={!isPaired} onClick={() => handleControl('stop')} className="aw-ca-btn-secondary" style={{ padding: '6px 4px', fontSize: 10, color: '#FF6B8B' }}>
                  <Square size={11} /> Stop
                </button>
              </div>
            </div>

            <div className="aw-ca-subcard">
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 6 }}>
                TASK PLAN ({taskPlan.length} STEPS)
              </div>
              {!taskPlan.length ? (
                <div style={{ fontSize: 11, color: '#92929B' }}>No active plan yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: '#D0D0DC' }}>
                  {taskPlan.map((step, i) => (
                    <div key={i}>{step}</div>
                  ))}
                </div>
              )}
              {(completedOps.length > 0 || failedOps.length > 0) && (
                <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 10.5, fontFamily: 'monospace' }}>
                  <div style={{ color: '#34D399' }}>Completed Ops: {completedOps.length}</div>
                  {failedOps.length > 0 && <div style={{ color: '#FF6B8B' }}>Failed Ops: {failedOps.length}</div>}
                </div>
              )}
            </div>

            <div className="aw-ca-subcard" style={{ flex: 1 }}>
              <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#34D399', marginBottom: 8 }}>
                OUTPUT DELIVERABLES ({(manifest?.deliverables || []).length})
              </div>
              {!(manifest?.deliverables || []).length ? (
                <div style={{ fontSize: 11, color: '#92929B' }}>
                  Editable project files (.blend) and renders will appear here after execution.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {(manifest.deliverables || []).map((d) => {
                    const dlUrl = `${agentUrl.replace(/\/$/, '')}/api/agent/file?project=${encodeURIComponent(projectSlug)}&path=${encodeURIComponent(d.relativePath)}&token=${encodeURIComponent(agentToken)}`;
                    return (
                      <div key={d.relativePath} style={{ padding: '7px 9px', borderRadius: 6, background: '#0B0B11', border: '1px solid rgba(255,255,255,0.08)', fontSize: 11 }}>
                        <div style={{ fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</div>
                        <div style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#92929B', marginTop: 2 }}>
                          {d.app} • {((d.sizeBytes || 0) / 1024).toFixed(0)} KB
                        </div>
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <a href={dlUrl} download={d.name} className="aw-ca-btn-secondary" style={{ padding: '3px 8px', fontSize: 9.5, textDecoration: 'none' }}>
                            <Download size={10} /> Save
                          </a>
                          {d.kind === 'native_project' && (
                            <button
                              type="button"
                              onClick={() => executeOperationsOnLocalAgent([{ appId: 'blender', operation: 'open_in_gui' }])}
                              className="aw-ca-btn-primary"
                              style={{ padding: '3px 8px', fontSize: 9.5 }}
                            >
                              Open App
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
