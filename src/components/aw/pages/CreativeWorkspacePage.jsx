import { useCallback, useEffect, useRef, useState } from 'react';
import '../../../styles/creativeWorkspace.css';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  FolderPlus,
  KeyRound,
  Laptop,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RefreshCw,
  Save,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';
import { api } from '../../../api.js';

const DEFAULT_CONNECTOR_URL = 'http://127.0.0.1:4848';
const LOCAL_TOKEN_STORAGE_KEY = 'aw_local_connector_token';

const RESOLVE_PAGES = ['media', 'cut', 'edit', 'fusion', 'color', 'fairlight', 'deliver'];

export function CreativeWorkspacePage({ user, onOpenAuth }) {
  const [connectorUrl, setConnectorUrl] = useState(DEFAULT_CONNECTOR_URL);
  const [connectorToken, setConnectorToken] = useState(() => {
    try {
      return sessionStorage.getItem(LOCAL_TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [catalogApp, setCatalogApp] = useState(null);
  const [health, setHealth] = useState(null);
  const [resolveState, setResolveState] = useState(null);
  const [pairedDevices, setPairedDevices] = useState([]);
  const [pairingChallenge, setPairingChallenge] = useState(null);
  const [agentConfig, setAgentConfig] = useState({ configured: false, model: 'claude-sonnet-4-20250514' });

  const [activeTab, setActiveTab] = useState('control'); // control | pairing
  const [displayMode, setDisplayMode] = useState('auto'); // auto | stream | native
  const [streamActive, setStreamActive] = useState(true);
  const [frameTick, setFrameTick] = useState(0);
  const [frameError, setFrameError] = useState('');
  const [showAgentPanel, setShowAgentPanel] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [busyAction, setBusyAction] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Quick Scripting Inputs
  const [newProjectName, setNewProjectName] = useState('');
  const [importMediaPath, setImportMediaPath] = useState('');
  const [timelineName, setTimelineName] = useState('AW_Master_Sequence');

  // Claude Creative Agent State
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentMessages, setAgentMessages] = useState([]);
  const [pendingDestructiveOps, setPendingDestructiveOps] = useState([]);

  const stageContainerRef = useRef(null);
  const frameBoxRef = useRef(null);

  const persistLocalToken = (tok) => {
    setConnectorToken(tok);
    try {
      if (tok) sessionStorage.setItem(LOCAL_TOKEN_STORAGE_KEY, tok);
      else sessionStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore restricted storage mode
    }
  };

  // Call authenticated endpoint on the user's OWN local connector (127.0.0.1:4848)
  const localFetch = useCallback(
    async (path, options = {}, overrideToken = null) => {
      const tok = overrideToken !== null ? overrideToken : connectorToken;
      const headers = { ...(options.headers || {}) };
      if (tok) headers['X-AW-Connector-Token'] = tok;
      if (options.body && typeof options.body === 'object') {
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(`${connectorUrl.replace(/\/$/, '')}${path}`, {
        ...options,
        headers,
        body: options.body && typeof options.body === 'object' ? JSON.stringify(options.body) : options.body,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(json.error || `Connector returned ${res.status}`);
        err.status = res.status;
        err.payload = json;
        throw err;
      }
      return json;
    },
    [connectorUrl, connectorToken]
  );

  // Poll backend overview + local connector health + authenticated local Resolve state
  const refreshAll = useCallback(async () => {
    try {
      const cat = await api.getWorkspaceCatalog();
      if (cat?.apps?.[0]) setCatalogApp(cat.apps[0]);
    } catch {
      // Ignore transient catalog load failure
    }

    if (user) {
      try {
        const ov = await api.getWorkspaceOverview();
        if (ov?.apps?.[0]) setCatalogApp(ov.apps[0]);
        if (ov?.connectors) setPairedDevices(ov.connectors);
        if (ov?.agentConfig) setAgentConfig(ov.agentConfig);
      } catch {
        // Ignore if token refreshing
      }
    }

    try {
      const hRes = await fetch(`${connectorUrl.replace(/\/$/, '')}/api/local/health`);
      const hJson = await hRes.json();
      setHealth(hJson);

      if (user && connectorToken) {
        try {
          const st = await localFetch('/api/local/state');
          setResolveState(st);
        } catch (err) {
          if (err.status === 401) {
            setResolveState(null);
          }
        }
      } else {
        setResolveState(null);
      }
    } catch {
      setHealth(null);
      setResolveState(null);
    }
  }, [user, connectorUrl, connectorToken, localFetch]);

  useEffect(() => {
    refreshAll();
    const iv = setInterval(refreshAll, 5000);
    return () => clearInterval(iv);
  }, [refreshAll]);

  // Live Local Window Frame Polling (only when an actual Resolve window is on screen + Screen Recording granted)
  const canStreamWindow = Boolean(
    user &&
    connectorToken &&
    resolveState?.running &&
    resolveState?.window?.found &&
    resolveState?.permissions?.screenRecordingGranted &&
    (displayMode === 'auto' || displayMode === 'stream')
  );

  useEffect(() => {
    if (!canStreamWindow || !streamActive) return undefined;
    const iv = setInterval(() => {
      setFrameTick((t) => (t + 1) % 100000);
    }, 450);
    return () => clearInterval(iv);
  }, [canStreamWindow, streamActive]);

  // ── Pairing Flow ──
  const handlePairThisMac = async () => {
    setBusyAction('pair');
    try {
      const minted = await api.createWorkspaceConnectorToken({
        deviceName: health?.deviceName || 'Local Mac Workstation',
        platform: health?.hostOS || 'macOS',
      });
      if (!minted?.connectorToken) throw new Error('Backend failed to mint connector token.');

      // Bind directly to user's running 127.0.0.1:4848 connector
      try {
        await fetch(`${connectorUrl.replace(/\/$/, '')}/api/local/bind-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(connectorToken ? { 'X-AW-Connector-Token': connectorToken } : {}),
          },
          body: JSON.stringify({
            connectorId: minted.connectorId,
            deviceName: minted.deviceName,
            connectorToken: minted.connectorToken,
            pairedAt: minted.pairedAt,
          }),
        }).then(async (r) => {
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || 'Could not bind token to local connector.');
        });
        persistLocalToken(minted.connectorToken);
        setStatusMessage('Workstation paired cleanly to your account! Loading DaVinci Resolve state...');
        await refreshAll();
      } catch (connErr) {
        // Connector might not be running yet — keep token handy so user can start with --token
        persistLocalToken(minted.connectorToken);
        setPairingChallenge({
          cliCommand: `python3 connector/macos/aw_connector.py --token ${minted.connectorToken}`,
          connectorToken: minted.connectorToken,
        });
        setStatusMessage(connErr.message || 'Start the Assets Weber Creative Connector on your Mac using the command in the Pairing tab.');
        setActiveTab('pairing');
      }
    } catch (err) {
      setStatusMessage(err.message || 'Pairing failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleGeneratePairingCode = async () => {
    setBusyAction('code');
    try {
      const res = await api.createWorkspacePairingCode({ deviceName: health?.deviceName || 'My Mac' });
      const origin = window.location.origin;
      setPairingChallenge({
        ...res,
        cliCommand: `python3 connector/macos/aw_connector.py --pair ${res.pairingCode} --server ${origin}`,
      });
      setStatusMessage(`Generated one-time pairing code ${res.pairingCode} (valid 15 min).`);
    } catch (err) {
      setStatusMessage(err.message || 'Failed to generate pairing code.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDownloadConnectorBundle = async () => {
    try {
      const res = await fetch('/api/workspace/connector/macos-files');
      const data = await res.json();
      if (!data?.files) throw new Error('Connector source files unavailable.');
      const text = Object.entries(data.files)
        .map(([fname, content]) => `# ===== FILE: connector/macos/${fname} =====\n${content}`)
        .join('\n\n');
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'assets-weber-connector-macos-sources.txt';
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage('Downloaded Assets Weber macOS Connector source bundle.');
    } catch (err) {
      setStatusMessage(err.message || 'Download failed.');
    }
  };

  // ── DaVinci Resolve Execution Helpers ──
  const handleLaunchResolve = async () => {
    setBusyAction('launch');
    try {
      const res = await localFetch('/api/local/launch', { method: 'POST', body: { focus: true } });
      setStatusMessage(
        res.alreadyRunning
          ? `Brought running DaVinci Resolve (PID ${res.pid || 'active'}) to foreground on your Mac.`
          : `Launched DaVinci Resolve v${res.version || ''} locally using your Mac's GPU/CPU.`
      );
      setTimeout(refreshAll, 1500);
      setTimeout(refreshAll, 4500);
    } catch (err) {
      setStatusMessage(err.message || 'Failed to launch DaVinci Resolve.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRunResolveAction = async (action, params = {}, confirmed = false) => {
    setBusyAction(action);
    try {
      const res = await localFetch('/api/local/execute', {
        method: 'POST',
        body: { action, params, confirmed },
      });
      setStatusMessage(`Resolve confirmed "${action}": ${JSON.stringify(res)}`);
      await refreshAll();
      return res;
    } catch (err) {
      setStatusMessage(err.message || `Action "${action}" failed.`);
      return { ok: false, action, error: err.message };
    } finally {
      setBusyAction('');
    }
  };

  const handleRequestPermissions = async () => {
    setBusyAction('perms');
    try {
      const res = await localFetch('/api/local/request-permissions', { method: 'POST', body: {} });
      setStatusMessage(
        `macOS permissions checked — Screen Recording: ${res.screenRecordingGranted ? 'Granted' : 'Enable in System Settings'}, Accessibility: ${res.accessibilityGranted ? 'Granted' : 'Enable in System Settings'}.`
      );
      await refreshAll();
    } catch (err) {
      setStatusMessage(err.message || 'Permission request failed.');
    } finally {
      setBusyAction('');
    }
  };

  // ── Forward Mouse / Wheel / Keyboard to DaVinci Resolve Window (when Accessibility granted) ──
  const sendWindowInput = async (payload) => {
    if (!canStreamWindow || !resolveState?.permissions?.accessibilityGranted) return;
    try {
      await localFetch('/api/local/input', { method: 'POST', body: payload });
    } catch {
      // Ignore transient dropped input
    }
  };

  const computeNormalizedCoords = (e) => {
    const el = frameBoxRef.current;
    if (!el) return { nx: 0.5, ny: 0.5 };
    const rect = el.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  // ── Claude Creative Agent Turn -> Local Connector Execution -> Verification ──
  const handleSendAgentPrompt = async (e) => {
    e?.preventDefault();
    const prompt = agentPrompt.trim();
    if (!prompt || agentBusy) return;
    setAgentBusy(true);
    setAgentMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setAgentPrompt('');

    try {
      const stateForAgent = {
        connectorConnected: Boolean(resolveState),
        ...(resolveState || {}),
      };
      const res = await api.sendCreativeAgentMessage({
        connectorId: resolveState?.connectorId || '',
        prompt,
        resolveState: stateForAgent,
      });

      const executedResults = [];
      if (res?.safeOperations?.length && resolveState) {
        for (const op of res.safeOperations) {
          const out = await localFetch('/api/local/execute', {
            method: 'POST',
            body: { action: op.action, params: op.params || {}, confirmed: false },
          }).catch((err) => ({ ok: false, action: op.action, error: err.message }));
          executedResults.push(out);
        }
        await api
          .confirmCreativeAgentExecution({
            connectorId: resolveState?.connectorId || '',
            executedResults,
          })
          .catch(() => {});
        await refreshAll();
      }

      if (res?.pendingConfirmations?.length) {
        setPendingDestructiveOps(res.pendingConfirmations);
      }

      setAgentMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          plan: res.plan || [],
          executedResults,
          configured: res.configured,
        },
      ]);
    } catch (err) {
      setAgentMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err?.message || 'Creative Agent error.' },
      ]);
    } finally {
      setAgentBusy(false);
    }
  };

  const handleConfirmDestructiveOps = async () => {
    if (!pendingDestructiveOps.length || !resolveState) return;
    const executedResults = [];
    for (const op of pendingDestructiveOps) {
      const out = await localFetch('/api/local/execute', {
        method: 'POST',
        body: { action: op.action, params: op.params || {}, confirmed: true },
      }).catch((err) => ({ ok: false, action: op.action, error: err.message }));
      executedResults.push(out);
    }
    setPendingDestructiveOps([]);
    await api
      .confirmCreativeAgentExecution({
        connectorId: resolveState?.connectorId || '',
        confirmedDestructive: true,
        executedResults,
      })
      .catch(() => {});
    await refreshAll();
    setStatusMessage(`Executed ${executedResults.filter((r) => r.ok).length} confirmed action(s) on local Resolve.`);
  };

  const toggleFullscreen = () => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // ── Logged-Out Architecture & Local Connector Overview ──
  if (!user) {
    return (
      <section className="aw-cw-page">
        <div className="aw-cw-container">
          <div className="aw-cw-card">
            <span className="aw-cw-eyebrow">
              ASSETS WEBER CREATIVE WORKSPACE // LOCAL WORKSTATION INTEGRATION
            </span>
            <h1 className="aw-cw-h1">
              BLACKMAGIC DESIGN DAVINCI RESOLVE
            </h1>
            <p className="aw-cw-lead">
              Run your real, locally installed <strong>DaVinci Resolve</strong> on your own Mac or workstation — using your own CPU, GPU, RAM, and disk storage — while Assets Weber provides authenticated workspace orchestration, Resolve scripting automation, and Claude AI creative planning.
            </p>
            <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <button type="button" onClick={onOpenAuth} className="aw-cw-btn-primary">
                Sign In To Connect Your Mac
              </button>
              <span className={`aw-cw-pill ${health?.connectorRunning ? 'ok' : ''}`}>
                {health?.connectorRunning
                  ? `LOCAL CONNECTOR DETECTED • RESOLVE ${health.resolveVersion || ''}`
                  : 'PAIR VIA ASSETS WEBER CONNECTOR (127.0.0.1:4848)'}
              </span>
            </div>
          </div>

          <div className="aw-cw-grid-3">
            <div className="aw-cw-subcard">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Laptop size={16} color="#FF174F" />
                <strong style={{ fontSize: 13 }}>1. Runs On Your Computer</strong>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#92929B', lineHeight: 1.6 }}>
                Executes the real DaVinci Resolve binary on your computer (`/Applications/DaVinci Resolve/DaVinci Resolve.app`). Zero cloud GPU servers.
              </p>
            </div>
            <div className="aw-cw-subcard">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <ShieldCheck size={16} color="#00D5FF" />
                <strong style={{ fontSize: 13 }}>2. Per-User Pairing Isolation</strong>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#92929B', lineHeight: 1.6 }}>
                Every customer pairs their own local connector with their Assets Weber account. No visitor can ever access another customer&apos;s installation or files.
              </p>
            </div>
            <div className="aw-cw-subcard">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Bot size={16} color="#34D399" />
                <strong style={{ fontSize: 13 }}>3. Verified Claude AI Broker</strong>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#92929B', lineHeight: 1.6 }}>
                Claude inspects real Resolve projects, media pool clips, timelines, and Deliver render status through official `DaVinciResolveScript` APIs.
              </p>
            </div>
          </div>

          {catalogApp && (
            <div className="aw-cw-card" style={{ padding: 18 }}>
              <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#92929B' }}>
                LICENSING &amp; COMPATIBILITY NOTE
              </div>
              <div style={{ marginTop: 6, fontSize: 12.5, color: '#D0D0DC', lineHeight: 1.6 }}>
                {catalogApp.licenseRequirements}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ── Authenticated Real DaVinci Resolve Workspace ──
  const isConnectorUp = Boolean(health?.connectorRunning);
  const isPaired = Boolean(resolveState);

  return (
    <section ref={stageContainerRef} className="aw-cw-page" style={{ padding: '104px 18px 28px' }}>
      <div className="aw-cw-container" style={{ maxWidth: 1580, gap: 12 }}>
        {/* Top Bar */}
        <div className="aw-cw-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ width: 34, height: 34, borderRadius: 7, background: 'rgba(255,23,79,0.14)', border: '1px solid rgba(255,23,79,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Film size={16} color="#FF174F" />
            </div>
            <div>
              <div style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.16em', color: '#FF174F' }}>
                CREATIVE WORKSPACE // REAL DAVINCI RESOLVE
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
                {resolveState?.deviceName || health?.deviceName || 'Local Workstation'}
              </div>
            </div>

            <span className={`aw-cw-pill ${isPaired ? 'ok' : isConnectorUp ? 'warn' : ''}`}>
              {isPaired
                ? 'CONNECTOR PAIRED (127.0.0.1)'
                : isConnectorUp
                ? 'CONNECTOR FOUND • PAIR ACCOUNT'
                : 'CONNECTOR NOT DETECTED'}
            </span>

            {isPaired && (
              <span className={`aw-cw-pill ${resolveState.running ? 'ok' : 'red'}`}>
                {resolveState.running
                  ? `RESOLVE RUNNING (PID ${resolveState.pid})`
                  : resolveState.installed
                  ? `INSTALLED v${resolveState.version} (IDLE)`
                  : 'RESOLVE NOT INSTALLED'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              onClick={handlePairThisMac}
              disabled={busyAction === 'pair'}
              className="aw-cw-btn-secondary"
            >
              <KeyRound size={13} color="#00D5FF" />
              {busyAction === 'pair' ? 'Pairing...' : isPaired ? 'Re-Pair Mac' : 'Pair This Mac'}
            </button>

            <button
              type="button"
              onClick={handleLaunchResolve}
              disabled={!isPaired || busyAction === 'launch'}
              className="aw-cw-btn-primary"
            >
              <Play size={13} />
              {busyAction === 'launch'
                ? 'Launching...'
                : resolveState?.running
                ? 'Focus DaVinci Resolve'
                : 'Launch DaVinci Resolve'}
            </button>

            <button type="button" onClick={refreshAll} className="aw-cw-btn-secondary" title="Refresh State">
              <RefreshCw size={13} />
            </button>

            <button
              type="button"
              onClick={() => setShowAgentPanel((s) => !s)}
              className="aw-cw-btn-secondary"
              style={showAgentPanel ? { borderColor: 'rgba(255,23,79,0.55)', color: '#fff' } : {}}
            >
              <Bot size={13} color="#FF174F" /> Claude Agent
            </button>

            <button type="button" onClick={toggleFullscreen} className="aw-cw-btn-secondary" title="Fullscreen">
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div className="aw-cw-subcard" style={{ padding: '9px 14px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#E0E0EA' }}>
            <Activity size={14} color="#00D5FF" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Main 3-Column Shell */}
        <div className="aw-cw-shell">
          {/* LEFT PANEL: Control & Pairing */}
          <aside className="aw-cw-left">
            <div className="aw-cw-tabs">
              <button
                type="button"
                onClick={() => setActiveTab('control')}
                className={`aw-cw-tab ${activeTab === 'control' ? 'active' : ''}`}
              >
                Resolve Control
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('pairing')}
                className={`aw-cw-tab ${activeTab === 'pairing' ? 'active' : ''}`}
              >
                Pair &amp; Setup
              </button>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', maxHeight: 640 }}>
              {activeTab === 'control' && (
                <>
                  {/* Detected System Inspection */}
                  <div className="aw-cw-subcard">
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#FF174F', marginBottom: 6 }}>
                      LOCAL SYSTEM INSPECTION
                    </div>
                    {!isPaired ? (
                      <div style={{ fontSize: 12, color: '#92929B', lineHeight: 1.55 }}>
                        Start the Assets Weber Creative Connector on your Mac and click <strong style={{ color: '#fff' }}>Pair This Mac</strong> to inspect your real DaVinci Resolve installation.
                      </div>
                    ) : (
                      <div style={{ fontSize: 11.5, color: '#C8C8D4', lineHeight: 1.65 }}>
                        <div>Path: <code style={{ color: '#fff' }}>{resolveState.bundlePath}</code></div>
                        <div>Version: <strong style={{ color: '#fff' }}>{resolveState.version}</strong> ({resolveState.hostArch})</div>
                        <div>
                          Scripting API:{' '}
                          <strong style={{ color: resolveState.externalScriptingAvailable ? '#34D399' : '#FF963D' }}>
                            {resolveState.externalScriptingAvailable ? 'Active (Local)' : 'Unavailable'}
                          </strong>
                        </div>
                        {!resolveState.externalScriptingAvailable && resolveState.scriptingNote && (
                          <div style={{ marginTop: 6, fontSize: 11, color: '#FF963D' }}>
                            {resolveState.scriptingNote}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* macOS Permissions for Local Window Stream & Input */}
                  {isPaired && (
                    <div className="aw-cw-subcard">
                      <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#00D5FF', marginBottom: 6 }}>
                        MACOS LOCAL DISPLAY &amp; INPUT PERMISSIONS
                      </div>
                      <div style={{ fontSize: 11.5, color: '#B0B0BC', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div>
                          Screen Recording:{' '}
                          <strong style={{ color: resolveState.permissions?.screenRecordingGranted ? '#34D399' : '#FF963D' }}>
                            {resolveState.permissions?.screenRecordingGranted ? 'Granted' : 'Not Granted'}
                          </strong>
                        </div>
                        <div>
                          Accessibility (Input):{' '}
                          <strong style={{ color: resolveState.permissions?.accessibilityGranted ? '#34D399' : '#FF963D' }}>
                            {resolveState.permissions?.accessibilityGranted ? 'Granted' : 'Not Granted'}
                          </strong>
                        </div>
                      </div>
                      {(!resolveState.permissions?.screenRecordingGranted || !resolveState.permissions?.accessibilityGranted) && (
                        <button
                          type="button"
                          onClick={handleRequestPermissions}
                          disabled={busyAction === 'perms'}
                          className="aw-cw-btn-secondary"
                          style={{ width: '100%', marginTop: 8 }}
                        >
                          Request macOS Permissions
                        </button>
                      )}
                    </div>
                  )}

                  {/* Scripting Page Switcher */}
                  <div className="aw-cw-subcard">
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B', marginBottom: 8 }}>
                      RESOLVE WORKSPACE PAGES
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {RESOLVE_PAGES.map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          disabled={!isPaired || !resolveState?.externalScriptingAvailable}
                          onClick={() => handleRunResolveAction('open_page', { page: pg })}
                          className="aw-cw-btn-secondary"
                          style={{
                            padding: '5px 9px',
                            textTransform: 'uppercase',
                            borderColor: resolveState?.activePage === pg ? '#FF174F' : undefined,
                            color: resolveState?.activePage === pg ? '#FF174F' : undefined,
                          }}
                        >
                          {pg}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Project Operations */}
                  <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#34D399' }}>
                      PROJECTS ({resolveState?.projects?.length || 0})
                    </div>
                    {resolveState?.currentProject && (
                      <div style={{ fontSize: 12, color: '#fff' }}>
                        Active: <strong>{resolveState.currentProject}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        placeholder="New project name..."
                        className="aw-cw-input"
                      />
                      <button
                        type="button"
                        disabled={!resolveState?.externalScriptingAvailable || !newProjectName.trim()}
                        onClick={() => {
                          handleRunResolveAction('create_project', { name: newProjectName.trim() });
                          setNewProjectName('');
                        }}
                        className="aw-cw-btn-primary"
                        style={{ padding: '7px 10px' }}
                      >
                        <FolderPlus size={13} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        disabled={!resolveState?.externalScriptingAvailable}
                        onClick={() => handleRunResolveAction('save_project', {})}
                        className="aw-cw-btn-secondary"
                        style={{ flex: 1 }}
                      >
                        <Save size={12} /> Save Project
                      </button>
                    </div>
                    {resolveState?.projects?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                        {resolveState.projects.slice(0, 10).map((pName) => (
                          <button
                            key={pName}
                            type="button"
                            onClick={() => handleRunResolveAction('load_project', { name: pName })}
                            className="aw-cw-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: 10 }}
                          >
                            {pName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Media Pool & Deliver */}
                  <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>
                      MEDIA POOL ({resolveState?.mediaPoolCount || 0} CLIPS) &amp; RENDER
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={importMediaPath}
                        onChange={(e) => setImportMediaPath(e.target.value)}
                        placeholder="/Users/.../clip.mp4"
                        className="aw-cw-input"
                      />
                      <button
                        type="button"
                        disabled={!resolveState?.externalScriptingAvailable || !importMediaPath.trim()}
                        onClick={() => {
                          handleRunResolveAction('import_media', { filePaths: [importMediaPath.trim()] });
                          setImportMediaPath('');
                        }}
                        className="aw-cw-btn-secondary"
                      >
                        Import
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        value={timelineName}
                        onChange={(e) => setTimelineName(e.target.value)}
                        placeholder="Timeline name..."
                        className="aw-cw-input"
                      />
                      <button
                        type="button"
                        disabled={!resolveState?.externalScriptingAvailable}
                        onClick={() => handleRunResolveAction('create_timeline', { name: timelineName.trim() })}
                        className="aw-cw-btn-secondary"
                      >
                        + Timeline
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={!resolveState?.externalScriptingAvailable}
                      onClick={() => handleRunResolveAction('start_render', {})}
                      className="aw-cw-btn-primary"
                      style={{ width: '100%' }}
                    >
                      Start Local Deliver Render
                    </button>
                  </div>
                </>
              )}

              {activeTab === 'pairing' && (
                <>
                  <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#FF174F' }}>
                      CONNECT YOUR LOCAL MAC WORKSTATION
                    </div>
                    <label style={{ fontSize: 11, color: '#92929B' }}>
                      Local Loopback Connector URL
                      <input
                        value={connectorUrl}
                        onChange={(e) => setConnectorUrl(e.target.value)}
                        className="aw-cw-input"
                        style={{ marginTop: 4 }}
                      />
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button type="button" onClick={handlePairThisMac} className="aw-cw-btn-primary" style={{ flex: 1 }}>
                        1-Click Pair Local Mac
                      </button>
                      <button type="button" onClick={handleGeneratePairingCode} className="aw-cw-btn-secondary">
                        Pairing Code
                      </button>
                    </div>
                    <button type="button" onClick={handleDownloadConnectorBundle} className="aw-cw-btn-secondary" style={{ width: '100%' }}>
                      <Download size={13} /> Download Mac Connector Source
                    </button>
                  </div>

                  {pairingChallenge && (
                    <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#00D5FF' }}>
                        <Terminal size={12} style={{ verticalAlign: 'middle' }} /> RUN ON YOUR MAC TERMINAL
                      </div>
                      <div className="aw-cw-codeblock">{pairingChallenge.cliCommand}</div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(pairingChallenge.cliCommand);
                          setStatusMessage('Copied connector launch command to clipboard.');
                        }}
                        className="aw-cw-btn-secondary"
                      >
                        <Copy size={12} /> Copy Command
                      </button>
                    </div>
                  )}

                  <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>
                      YOUR PAIRED WORKSTATIONS ({pairedDevices.length})
                    </div>
                    {!pairedDevices.length ? (
                      <div style={{ fontSize: 11.5, color: '#92929B' }}>No devices paired yet.</div>
                    ) : (
                      pairedDevices.map((dev) => (
                        <div key={dev.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 9px', borderRadius: 6, background: '#0B0B11', border: '1px solid rgba(255,255,255,0.08)', fontSize: 11 }}>
                          <div>
                            <div style={{ color: '#fff', fontWeight: 600 }}>{dev.deviceName}</div>
                            <div style={{ color: '#92929B', fontSize: 10 }}>{dev.platform}</div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.revokeWorkspaceConnector(dev.id);
                              await refreshAll();
                            }}
                            style={{ background: 'transparent', color: '#FF6B8B', cursor: 'pointer' }}
                            title="Revoke Pairing"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </aside>

          {/* CENTER STAGE: LIVE LOCAL RESOLVE WINDOW OR HONEST NATIVE MONITOR */}
          <div className="aw-cw-center">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'monospace', fontSize: 11, color: '#A0A0AC' }}>
                <Monitor size={14} color="#FF174F" />
                <span>
                  {canStreamWindow
                    ? `LOCAL LOOPBACK STREAM • WINDOW #${resolveState?.window?.windowId || 'LIVE'}`
                    : 'NATIVE DAVINCI RESOLVE MONITOR (USER WORKSTATION COMPUTE)'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setDisplayMode((m) => (m === 'native' ? 'auto' : 'native'))}
                  className="aw-cw-btn-secondary"
                  style={{ padding: '5px 10px', fontSize: 10 }}
                >
                  {displayMode === 'native' ? 'Enable Local Stream' : 'Native Window Mode'}
                </button>
                {canStreamWindow && (
                  <button
                    type="button"
                    onClick={() => setStreamActive((s) => !s)}
                    className="aw-cw-btn-secondary"
                    style={{ padding: '5px 10px', fontSize: 10 }}
                  >
                    {streamActive ? 'Pause Stream' : 'Resume Stream'}
                  </button>
                )}
              </div>
            </div>

            <div
              ref={frameBoxRef}
              tabIndex={0}
              onClick={(e) => sendWindowInput({ type: 'click', ...computeNormalizedCoords(e) })}
              onDoubleClick={(e) => sendWindowInput({ type: 'double_click', ...computeNormalizedCoords(e) })}
              onContextMenu={(e) => {
                if (canStreamWindow && resolveState?.permissions?.accessibilityGranted) {
                  e.preventDefault();
                  sendWindowInput({ type: 'right_click', ...computeNormalizedCoords(e) });
                }
              }}
              onWheel={(e) => sendWindowInput({ type: 'scroll', ...computeNormalizedCoords(e), deltaX: e.deltaX, deltaY: e.deltaY })}
              onKeyDown={(e) => {
                if (!canStreamWindow || !resolveState?.permissions?.accessibilityGranted) return;
                if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  sendWindowInput({ type: 'text', text: e.key });
                } else if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  sendWindowInput({ type: 'key', keyCode: e.key === 'Enter' ? 36 : 49, meta: e.metaKey, shift: e.shiftKey });
                }
              }}
              className="aw-cw-stage"
            >
              {canStreamWindow && streamActive ? (
                <>
                  <img
                    src={`${connectorUrl.replace(/\/$/, '')}/api/local/frame.jpg?token=${encodeURIComponent(connectorToken)}&t=${frameTick}`}
                    alt="Live local DaVinci Resolve window"
                    onLoad={() => {
                      if (frameError) setFrameError('');
                    }}
                    onError={() =>
                      setFrameError('DaVinci Resolve window minimized, on another macOS Space, or awaiting Screen Recording permission.')
                    }
                    style={{ maxWidth: '100%', maxHeight: 540, objectFit: 'contain', userSelect: 'none' }}
                    draggable={false}
                  />
                  {frameError && (
                    <div style={{ position: 'absolute', bottom: 14, left: 14, right: 14, padding: '8px 12px', borderRadius: 6, background: 'rgba(10,10,14,0.9)', border: '1px solid rgba(255,150,61,0.45)', fontSize: 11, color: '#FF963D', textAlign: 'center' }}>
                      {frameError}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ padding: 28, textAlign: 'center', maxWidth: 580, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 54, height: 54, borderRadius: 12, background: 'rgba(255,23,79,0.14)', border: '1px solid rgba(255,23,79,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Film size={24} color="#FF174F" />
                  </div>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, letterSpacing: '0.03em' }}>
                    {isPaired && resolveState?.running
                      ? 'DAVINCI RESOLVE IS RUNNING ON YOUR MAC'
                      : isPaired
                      ? 'READY TO LAUNCH LOCAL DAVINCI RESOLVE'
                      : 'CONNECT ASSETS WEBER CREATIVE CONNECTOR'}
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#92929B', lineHeight: 1.6 }}>
                    {!isPaired
                      ? 'Run the lightweight connector (`./connector/macos/start-connector.sh`) on your Mac and click "Pair This Mac" above. DaVinci Resolve will execute natively on your Mac GPU & RAM.'
                      : !resolveState.running
                      ? `Detected Blackmagic Design DaVinci Resolve v${resolveState.version} at ${resolveState.bundlePath}. Click below to launch it cleanly.`
                      : resolveState.permissions?.screenRecordingGranted
                      ? 'Native Window Mode is active, or your Resolve window is on another Space. Bring Resolve to focus or switch back to Local Stream.'
                      : 'DaVinci Resolve is executing natively in its macOS window. Enable macOS Screen Recording & Accessibility in the left panel if you also want live browser embedding & input forwarding.'}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                    {!isPaired ? (
                      <button type="button" onClick={handlePairThisMac} className="aw-cw-btn-primary">
                        <KeyRound size={14} /> Pair Local Mac Now
                      </button>
                    ) : (
                      <button type="button" onClick={handleLaunchResolve} className="aw-cw-btn-primary">
                        <ExternalLink size={14} />
                        {resolveState.running ? 'Bring Resolve Window To Front' : 'Launch DaVinci Resolve'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Live Timeline / Render Telemetry Footer */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div className="aw-cw-subcard" style={{ padding: 10 }}>
                <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>ACTIVE TIMELINE</div>
                <div style={{ fontSize: 12, color: '#fff', marginTop: 3 }}>
                  {resolveState?.currentTimeline
                    ? `${resolveState.currentTimeline.name} (${resolveState.currentTimeline.videoTracks}V / ${resolveState.currentTimeline.audioTracks}A)`
                    : '—'}
                </div>
              </div>
              <div className="aw-cw-subcard" style={{ padding: 10 }}>
                <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>INPUT BRIDGE (ACCESSIBILITY)</div>
                <div style={{ fontSize: 12, color: resolveState?.permissions?.accessibilityGranted ? '#34D399' : '#FF963D', marginTop: 3 }}>
                  {resolveState?.permissions?.accessibilityGranted ? 'Mouse & Keys Forwarding Active' : 'View / Native Window Mode'}
                </div>
              </div>
              <div className="aw-cw-subcard" style={{ padding: 10 }}>
                <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#92929B' }}>RENDER QUEUE</div>
                <div style={{ fontSize: 12, color: '#fff', marginTop: 3 }}>
                  {resolveState?.renderJobs?.length
                    ? `${resolveState.renderJobs[0].name}: ${resolveState.renderJobs[0].status} (${resolveState.renderJobs[0].progress}%)`
                    : 'Idle (Uses Local Mac GPU)'}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT RAIL: CLAUDE CREATIVE AGENT FOR REAL DAVINCI RESOLVE */}
          {showAgentPanel && (
            <aside className="aw-cw-right">
              <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)', background: '#07070B', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Bot size={15} color="#FF174F" />
                  <span style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em' }}>
                    CREATIVE AGENT
                  </span>
                </div>
                <span className={`aw-cw-pill ${agentConfig.configured ? 'ok' : 'warn'}`} style={{ padding: '2px 6px', fontSize: 9 }}>
                  {agentConfig.configured ? 'CLAUDE ACTIVE' : 'API KEY NEEDED'}
                </span>
              </div>

              <div style={{ padding: 12, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                {!agentMessages.length && (
                  <div className="aw-cw-subcard" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ color: '#D0D0DC', lineHeight: 1.55 }}>
                      Instruct Claude to inspect your local DaVinci Resolve instance and execute verified Resolve scripting operations on your machine.
                    </div>
                    {[
                      'Launch DaVinci Resolve and check my active project',
                      'Switch to the Color page and save the current project',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAgentPrompt(preset)}
                        className="aw-cw-btn-secondary"
                        style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '7px 9px' }}
                      >
                        &ldquo;{preset}&rdquo;
                      </button>
                    ))}
                  </div>
                )}

                {agentMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className="aw-cw-subcard"
                    style={
                      m.role === 'user'
                        ? { borderColor: 'rgba(255,23,79,0.35)', background: 'rgba(255,23,79,0.08)', marginLeft: 14 }
                        : {}
                    }
                  >
                    <div style={{ color: '#E8E8F2', lineHeight: 1.5 }}>{m.text}</div>
                    {m.plan?.length > 0 && (
                      <ul style={{ margin: '8px 0 0', paddingLeft: 16, color: '#92929B', fontSize: 11, fontFamily: 'monospace' }}>
                        {m.plan.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    )}
                    {m.executedResults?.length > 0 && (
                      <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: 10.5, fontFamily: 'monospace' }}>
                        {m.executedResults.map((er, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, color: er.ok ? '#34D399' : '#FF963D' }}>
                            {er.ok ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                            {er.action}: {er.ok ? 'Verified' : er.error}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {pendingDestructiveOps.length > 0 && (
                  <div className="aw-cw-subcard" style={{ borderColor: 'rgba(255,150,61,0.55)', background: 'rgba(255,150,61,0.08)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FF963D', fontFamily: 'monospace', fontSize: 11 }}>
                      <AlertTriangle size={13} /> CONFIRM DESTRUCTIVE RESOLVE ACTION
                    </div>
                    <div style={{ fontSize: 11, color: '#fff' }}>
                      {pendingDestructiveOps.map((op) => op.action).join(', ')}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={handleConfirmDestructiveOps} className="aw-cw-btn-primary" style={{ padding: '6px 12px' }}>
                        Confirm
                      </button>
                      <button type="button" onClick={() => setPendingDestructiveOps([])} className="aw-cw-btn-secondary" style={{ padding: '6px 12px' }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSendAgentPrompt}
                style={{ padding: 10, borderTop: '1px solid rgba(255,255,255,0.1)', background: '#07070B', display: 'flex', gap: 8 }}
              >
                <input
                  value={agentPrompt}
                  onChange={(e) => setAgentPrompt(e.target.value)}
                  placeholder="Command local DaVinci Resolve..."
                  className="aw-cw-input"
                />
                <button
                  type="submit"
                  disabled={agentBusy || !agentPrompt.trim()}
                  className="aw-cw-btn-primary"
                  style={{ padding: '8px 14px' }}
                >
                  {agentBusy ? '...' : 'Run'}
                </button>
              </form>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
