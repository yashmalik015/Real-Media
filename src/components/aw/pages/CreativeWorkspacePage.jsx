import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  Bot,
  ClipboardPaste,
  Download,
  Film,
  FolderKanban,
  HardDrive,
  Maximize2,
  Minimize2,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldAlert,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { API_BASE, api, getToken } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const RESOLVE_PAGES = ['media', 'cut', 'edit', 'fusion', 'color', 'fairlight', 'deliver'];

const STATE_BADGES = {
  not_installed: { label: 'NOT INSTALLED', color: '#92929B', bg: 'rgba(255,255,255,0.06)' },
  installing: { label: 'INSTALLING...', color: '#FBBF24', bg: 'rgba(251,191,36,0.14)' },
  installed: { label: 'INSTALLED', color: '#34D399', bg: 'rgba(52,211,153,0.14)' },
  ready: { label: 'READY TO LAUNCH', color: '#34D399', bg: 'rgba(52,211,153,0.14)' },
  running: { label: 'RUNNING', color: '#FF174F', bg: 'rgba(255,23,79,0.18)' },
  suspended: { label: 'SUSPENDED', color: '#FF963D', bg: 'rgba(255,150,61,0.16)' },
  error: { label: 'ERROR', color: '#FF7096', bg: 'rgba(255,23,79,0.16)' },
};

function formatDuration(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function CreativeWorkspacePage({ user = null, onOpenAuth }) {
  const [catalogApps, setCatalogApps] = useState([]);
  const [overview, setOverview] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [streamToken, setStreamToken] = useState('');
  const [resolveState, setResolveState] = useState(null);
  const [filesData, setFilesData] = useState({ files: [] });
  const [selectedProjectId, setSelectedProjectId] = useState('');

  // Left/Right workspace panels + tabs
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftTab, setLeftTab] = useState('apps'); // 'apps' | 'projects' | 'files' | 'settings'
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Streaming display & telemetry
  const [streamStatus, setStreamStatus] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error'
  const [streamError, setStreamError] = useState('');
  const [frameDataUrl, setFrameDataUrl] = useState('');
  const [fpsTelemetry, setFpsTelemetry] = useState({ captureMs: 0, kb: 0 });
  const [resolution, setResolution] = useState('1280x720');
  const [saveStatus, setSaveStatus] = useState('Synced');
  const [busyAction, setBusyAction] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Projects / File upload state
  const [newProjectName, setNewProjectName] = useState('');
  const [clipboardText, setClipboardText] = useState('');

  // Creative AI Agent state
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentMessages, setAgentMessages] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [executeSafeActions, setExecuteSafeActions] = useState(true);
  const [agentBusy, setAgentBusy] = useState(false);

  const stageRef = useRef(null);
  const viewportContainerRef = useRef(null);
  const socketRef = useRef(null);
  const lastMoveSentRef = useRef(0);
  const fileInputRef = useRef(null);

  const notify = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 4000);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!user) {
      const cat = await api.getWorkspaceCatalog().catch(() => ({ apps: [] }));
      setCatalogApps(cat?.apps || []);
      return;
    }
    try {
      const [ov, files, logsRes] = await Promise.all([
        api.getWorkspaceOverview(),
        api.getWorkspaceFiles(selectedProjectId),
        api.getCreativeAgentLogs().catch(() => ({ logs: [] })),
      ]);
      setOverview(ov);
      setCatalogApps(ov?.apps || []);
      setFilesData(files || { files: [] });
      setAgentLogs(logsRes?.logs || []);

      const runningOrSuspended = (ov?.sessions || []).find(
        (s) => s.status === 'running' || s.status === 'suspended' || s.status === 'disconnected'
      );
      if (runningOrSuspended && !activeSession) {
        setActiveSession(runningOrSuspended);
      }
    } catch (err) {
      notify(err.message || 'Could not load workspace.');
    }
  }, [user, selectedProjectId, activeSession, notify]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) refreshWorkspace();
    });
    return () => {
      cancelled = true;
    };
  }, [refreshWorkspace]);

  // Connect authenticated Socket.IO stream when running session + streamToken exist
  useEffect(() => {
    if (!user || !activeSession || activeSession.status !== 'running' || !streamToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    const base = API_BASE || window.location.origin;
    const sock = io(base, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      auth: { token: getToken() },
    });
    socketRef.current = sock;

    sock.on('connect', () => {
      setStreamStatus('connecting');
      setStreamError('');
      sock.emit('workspace:join', {
        sessionId: activeSession.id,
        streamToken,
      });
    });

    sock.on('workspace:connected', () => {
      setStreamStatus('connected');
      setStreamError('');
    });

    sock.on('workspace:frame', (payload) => {
      if (payload?.frameBase64) {
        setFrameDataUrl(`data:${payload.mimeType || 'image/jpeg'};base64,${payload.frameBase64}`);
        setFpsTelemetry({
          captureMs: payload.captureMs || 0,
          kb: Math.round((payload.bytes || 0) / 1024),
        });
        setStreamStatus('connected');
      }
    });

    sock.on('workspace:webrtc-signal', (sig) => {
      setStreamStatus('connected');
      notify(sig?.message || 'Remote WebRTC channel initialized.');
    });

    sock.on('workspace:stream-error', (err) => {
      setStreamStatus('error');
      setStreamError(err?.message || 'Remote stream unavailable.');
    });

    sock.on('disconnect', () => {
      setStreamStatus((prev) => (prev === 'idle' ? 'idle' : 'disconnected'));
    });

    const hb = setInterval(() => {
      api.heartbeatWorkspaceSession(activeSession.id).then((res) => {
        if (res?.session) {
          setActiveSession((prev) => (prev && prev.id === res.session.id ? res.session : prev));
        }
      }).catch(() => {});
      api.getWorkspaceSessionState(activeSession.id).then((res) => {
        if (res?.appState) setResolveState(res.appState);
      }).catch(() => {});
    }, 10000);

    return () => {
      clearInterval(hb);
      sock.disconnect();
      socketRef.current = null;
    };
  }, [user, activeSession, streamToken, notify]);

  const handleInstallResolve = async () => {
    setBusyAction('install');
    try {
      await api.installWorkspaceApp('davinci-resolve');
      notify('DaVinci Resolve verified and ready in your workspace.');
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Install failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLaunchSession = async () => {
    setBusyAction('launch');
    try {
      const res = await api.launchWorkspaceSession({
        appId: 'davinci-resolve',
        projectId: selectedProjectId || null,
        resolution,
      });
      setActiveSession(res.session);
      setStreamToken(res.streamToken);
      setStreamStatus('connecting');
      const stateRes = await api.getWorkspaceSessionState(res.session.id).catch(() => null);
      if (stateRes?.appState) setResolveState(stateRes.appState);
      notify('DaVinci Resolve session launched.');
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Could not launch DaVinci Resolve.');
    } finally {
      setBusyAction('');
    }
  };

  const handleResumeSession = async (sessId) => {
    setBusyAction('resume');
    try {
      const res = await api.resumeWorkspaceSession(sessId, { resolution });
      setActiveSession(res.session);
      setStreamToken(res.streamToken);
      setStreamStatus('connecting');
      notify('Session resumed.');
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Resume failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSuspendSession = async () => {
    if (!activeSession) return;
    setBusyAction('suspend');
    try {
      const res = await api.suspendWorkspaceSession(activeSession.id);
      setActiveSession(res.session);
      setStreamToken('');
      setStreamStatus('disconnected');
      notify('Session suspended. Projects remain persisted.');
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Suspend failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleStopSession = async () => {
    if (!activeSession) return;
    setBusyAction('stop');
    try {
      await api.stopWorkspaceSession(activeSession.id);
      setActiveSession(null);
      setStreamToken('');
      setFrameDataUrl('');
      setStreamStatus('idle');
      notify('Workspace session stopped.');
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Stop failed.');
    } finally {
      setBusyAction('');
    }
  };

  // Input forwarding over authenticated WebSocket
  const computeNormalizedCoords = (e) => {
    const el = stageRef.current;
    if (!el) return { nx: 0.5, ny: 0.5 };
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { nx, ny };
  };

  const emitInput = (evtPayload) => {
    if (!socketRef.current || !activeSession || streamStatus !== 'connected') return;
    socketRef.current.emit('workspace:input', {
      sessionId: activeSession.id,
      ...evtPayload,
    });
  };

  const handlePointerMove = (e) => {
    const nowMs = Date.now();
    if (nowMs - lastMoveSentRef.current < 40) return;
    lastMoveSentRef.current = nowMs;
    const { nx, ny } = computeNormalizedCoords(e);
    emitInput({ type: 'move', nx, ny });
  };

  const handlePointerDown = (e) => {
    stageRef.current?.focus();
    const { nx, ny } = computeNormalizedCoords(e);
    emitInput({ type: 'mousedown', nx, ny, button: e.button === 2 ? 'right' : 'left' });
  };

  const handlePointerUp = (e) => {
    const { nx, ny } = computeNormalizedCoords(e);
    emitInput({ type: 'mouseup', nx, ny, button: e.button === 2 ? 'right' : 'left' });
  };

  const handleWheel = (e) => {
    if (streamStatus !== 'connected') return;
    e.preventDefault();
    const { nx, ny } = computeNormalizedCoords(e);
    emitInput({
      type: 'scroll',
      nx,
      ny,
      deltaX: Math.round(-e.deltaX),
      deltaY: Math.round(-e.deltaY),
    });
  };

  const handleKeyDown = (e) => {
    if (streamStatus !== 'connected') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    e.preventDefault();
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      emitInput({ type: 'text', text: e.key });
    } else {
      emitInput({
        type: 'key',
        key: e.key,
        meta: e.metaKey,
        ctrl: e.ctrlKey,
        alt: e.altKey,
        shift: e.shiftKey,
      });
    }
  };

  const handlePasteToRemote = () => {
    if (!clipboardText.trim()) return;
    emitInput({ type: 'text', text: clipboardText.slice(0, 8000) });
    notify('Clipboard text transmitted to remote workstation.');
    setClipboardText('');
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const res = await api.createWorkspaceProject({ name: newProjectName.trim(), appId: 'davinci-resolve' });
      setNewProjectName('');
      setSelectedProjectId(res.project.id);
      if (activeSession?.status === 'running') {
        await api.runWorkspaceAction(activeSession.id, {
          action: 'create_project',
          params: { name: res.project.name },
        }).catch(() => {});
      }
      notify(`Created project "${res.project.name}".`);
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Could not create project.');
    }
  };

  const handleUploadWorkspaceFile = async (file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (selectedProjectId) fd.append('projectId', selectedProjectId);
      await api.uploadWorkspaceFile(fd);
      notify(`Uploaded "${file.name}" into isolated workspace storage.`);
      await refreshWorkspace();
    } catch (err) {
      notify(err.message || 'Upload failed.');
    }
  };

  const handleBrokerAction = async (action, params = {}, confirmDestructive = false) => {
    if (!activeSession) {
      notify('Launch a Resolve session first.');
      return;
    }
    setSaveStatus('Syncing...');
    try {
      const res = await api.runWorkspaceAction(activeSession.id, { action, params, confirmDestructive });
      setSaveStatus('Saved');
      const st = await api.getWorkspaceSessionState(activeSession.id).catch(() => null);
      if (st?.appState) setResolveState(st.appState);
      notify(`Action "${action}" executed cleanly.`);
      return res;
    } catch (err) {
      setSaveStatus('Notice');
      notify(err.message || 'Action blocked or scripting API inactive.');
      return null;
    }
  };

  const handleSendAgent = async (e) => {
    if (e) e.preventDefault();
    if (!agentPrompt.trim() || agentBusy) return;
    const promptText = agentPrompt.trim();
    setAgentPrompt('');
    setAgentMessages((prev) => [...prev, { role: 'user', text: promptText }]);
    setAgentBusy(true);
    try {
      const res = await api.sendCreativeAgentMessage({
        sessionId: activeSession?.id || null,
        projectId: selectedProjectId,
        prompt: promptText,
        executeSafeActions,
      });
      setAgentMessages((prev) => [...prev, { role: 'agent', data: res }]);
      if (activeSession?.id) {
        const st = await api.getWorkspaceSessionState(activeSession.id).catch(() => null);
        if (st?.appState) setResolveState(st.appState);
      }
      const logsRes = await api.getCreativeAgentLogs().catch(() => null);
      if (logsRes?.logs) setAgentLogs(logsRes.logs);
    } catch (err) {
      setAgentMessages((prev) => [...prev, { role: 'error', text: err.message || 'Agent request failed.' }]);
    } finally {
      setAgentBusy(false);
    }
  };

  const toggleFullscreen = () => {
    const el = viewportContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const resolveApp = catalogApps.find((a) => a.appId === 'davinci-resolve') || catalogApps[0] || {
    appId: 'davinci-resolve',
    name: 'DaVinci Resolve',
    developer: 'Blackmagic Design',
    version: '21.1.0',
    userState: 'not_installed',
    resourceRequirements: { minCpuCores: 8, minRamGb: 32, minGpuVramGb: 16 },
  };
  const badge = STATE_BADGES[resolveApp.userState] || STATE_BADGES.not_installed;

  // Unauthenticated Public Landing View (No session access until signed in)
  if (!user) {
    return (
      <div style={{ background: '#050505', color: '#fff', minHeight: '100vh', paddingTop: 'clamp(112px, 13vh, 140px)', paddingBottom: 90 }}>
        <div className="aw-container" style={{ maxWidth: 1220 }}>
          <div style={{ marginBottom: 34 }}>
            <TechnicalTag tone="red">ASSETS WEBER // CLOUD CREATIVE WORKSPACE</TechnicalTag>
            <h1 className="aw-display-title" style={{ fontSize: 'clamp(2.8rem, 5vw, 4.6rem)', margin: '12px 0 14px' }}>
              PRO DESKTOP SOFTWARE. <span style={{ color: '#FF174F' }}>STREAMED TO YOUR BROWSER.</span>
            </h1>
            <p style={{ margin: 0, maxWidth: 680, color: '#B4B4BE', fontSize: '1.02rem', lineHeight: 1.65 }}>
              Operate real hardware-accelerated creative applications running on remote GPU workstations directly inside Chrome—even on low-end laptops.
            </p>
          </div>

          <ArchitecturalCard style={{ padding: 28, borderColor: 'rgba(255,23,79,0.34)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
              <div style={{ maxWidth: 680 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                  <TechnicalTag tone="red">INTEGRATED APPLICATION 01</TechnicalTag>
                  <TechnicalTag>VERSION {resolveApp.version || '21.1.0'}</TechnicalTag>
                </div>
                <h2 style={{ margin: '0 0 8px', fontSize: '1.8rem', fontFamily: 'var(--aw-font-display)' }}>
                  BLACKMAGIC DESIGN — DAVINCI RESOLVE
                </h2>
                <p style={{ margin: '0 0 14px', color: '#B4B4BE', fontSize: '0.94rem', lineHeight: 1.6 }}>
                  {resolveApp.tagline || 'Full desktop DaVinci Resolve executed remotely with browser video streaming, isolated project storage, and Creative Agent assistance.'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '0.78rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                  <span>CPU: {resolveApp.resourceRequirements?.minCpuCores || 8}+ CORES</span>
                  <span>RAM: {resolveApp.resourceRequirements?.minRamGb || 32} GB</span>
                  <span>GPU: {resolveApp.resourceRequirements?.minGpuVramGb || 16} GB VRAM</span>
                  <span>SESSION: SINGLE-USER ISOLATED</span>
                </div>
              </div>

              <div>
                <MagneticButton variant="primary" onClick={() => onOpenAuth && onOpenAuth()}>
                  <MonitorPlay size={16} />
                  <span>SIGN IN TO LAUNCH WORKSPACE</span>
                </MagneticButton>
              </div>
            </div>
          </ArchitecturalCard>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={viewportContainerRef}
      style={{
        background: '#050507',
        color: '#fff',
        minHeight: '100dvh',
        paddingTop: isFullscreen ? 0 : 80,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* ── TOP PRO WORKSPACE CONTROL BAR ── */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 16px',
          background: '#0A0A0F',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            title={leftOpen ? 'Collapse Left Sidebar' : 'Expand Left Sidebar'}
            style={{ padding: 7, borderRadius: 6, background: '#121218', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer' }}
          >
            {leftOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
          </button>
          <div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.12em', fontWeight: 700 }}>
              ASSETS WEBER // CREATIVE WORKSPACE
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#fff' }}>
              {activeSession ? `${resolveApp.name} v${resolveApp.version}` : 'No Active App Session'}
            </div>
          </div>

          <span style={{ padding: '4px 9px', borderRadius: 4, background: badge.bg, color: badge.color, fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', fontWeight: 700 }}>
            {badge.label}
          </span>
          <span style={{ padding: '4px 9px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', color: streamStatus === 'connected' ? '#34D399' : '#92929B', fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem' }}>
            STREAM: {streamStatus.toUpperCase()} {streamStatus === 'connected' ? `• ${fpsTelemetry.captureMs}ms (${fpsTelemetry.kb}KB)` : ''}
          </span>
          {activeSession && (
            <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#D4D4DC' }}>
              TIME: {formatDuration(activeSession.durationSeconds)}
            </span>
          )}
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#92929B' }}>
            SAVE: {saveStatus.toUpperCase()}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            value={resolution}
            onChange={(e) => {
              const nextRes = e.target.value;
              setResolution(nextRes);
              if (socketRef.current && activeSession) {
                socketRef.current.emit('workspace:resolution', { sessionId: activeSession.id, resolution: nextRes });
              }
            }}
            aria-label="Stream resolution"
            style={{ padding: '6px 9px', borderRadius: 6, background: '#121218', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.74rem' }}
          >
            <option value="960x540">540p (Low Bandwidth)</option>
            <option value="1280x720">720p HD</option>
            <option value="1920x1080">1080p Full HD</option>
          </select>

          {activeSession?.status === 'running' ? (
            <>
              <button
                type="button"
                onClick={() => handleBrokerAction('save_project')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 6, background: '#121218', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.74rem', cursor: 'pointer' }}
              >
                <Save size={13} /> Save
              </button>
              <button
                type="button"
                disabled={busyAction === 'suspend'}
                onClick={handleSuspendSession}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 6, background: 'rgba(255,150,61,0.14)', border: '1px solid rgba(255,150,61,0.4)', color: '#FF963D', fontSize: '0.74rem', cursor: 'pointer' }}
              >
                <Pause size={13} /> Suspend
              </button>
              <button
                type="button"
                disabled={busyAction === 'stop'}
                onClick={handleStopSession}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 6, background: 'rgba(255,23,79,0.18)', border: '1px solid rgba(255,23,79,0.5)', color: '#fff', fontSize: '0.74rem', cursor: 'pointer' }}
              >
                <Square size={12} /> Stop
              </button>
            </>
          ) : activeSession && (activeSession.status === 'suspended' || activeSession.status === 'disconnected') ? (
            <button
              type="button"
              disabled={busyAction === 'resume'}
              onClick={() => handleResumeSession(activeSession.id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 6, background: '#FF174F', border: 'none', color: '#fff', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Play size={13} /> Resume Session
            </button>
          ) : null}

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            style={{ padding: 7, borderRadius: 6, background: '#121218', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer' }}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            title={rightOpen ? 'Collapse Creative Agent' : 'Expand Creative Agent'}
            style={{ padding: 7, borderRadius: 6, background: '#121218', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer' }}
          >
            {rightOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
          </button>
        </div>
      </header>

      {toastMsg && (
        <div style={{ padding: '8px 16px', background: 'rgba(255,23,79,0.14)', borderBottom: '1px solid rgba(255,23,79,0.35)', fontSize: '0.8rem', color: '#fff', display: 'flex', justifyContent: 'space-between' }}>
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg('')} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>×</button>
        </div>
      )}

      {/* ── MAIN WORKSPACE GRID (LEFT SIDEBAR | LIVE DESKTOP | CREATIVE AGENT) ── */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `${leftOpen ? '290px' : '0px'} minmax(0, 1fr) ${rightOpen ? '330px' : '0px'}`,
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* ── LEFT SIDEBAR: APPS, PROJECTS, FILES, SETTINGS ── */}
        {leftOpen && (
          <aside style={{ background: '#08080D', borderRight: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {[
                { id: 'apps', icon: AppWindow, label: 'Apps' },
                { id: 'projects', icon: FolderKanban, label: 'Projects' },
                { id: 'files', icon: HardDrive, label: 'Files' },
                { id: 'settings', icon: Settings, label: 'Config' },
              ].map((t) => {
                const Icon = t.icon;
                const act = leftTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeftTab(t.id)}
                    style={{
                      padding: '10px 4px',
                      border: 'none',
                      borderBottom: act ? '2px solid #FF174F' : '2px solid transparent',
                      background: act ? 'rgba(255,23,79,0.08)' : 'transparent',
                      color: act ? '#fff' : '#92929B',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.66rem',
                      fontFamily: 'var(--aw-font-mono)',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={14} />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {leftTab === 'apps' && (
                <>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', letterSpacing: '0.1em' }}>
                    INTEGRATED SOFTWARE (1)
                  </div>

                  {/* DaVinci Resolve App Card */}
                  <div style={{ padding: 14, borderRadius: 8, background: '#101016', border: '1px solid rgba(255,23,79,0.28)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#fff' }}>{resolveApp.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#92929B' }}>{resolveApp.developer} • v{resolveApp.version}</div>
                      </div>
                      <Film size={18} color="#FF174F" />
                    </div>

                    <div style={{ fontSize: '0.74rem', color: '#B4B4BE', lineHeight: 1.5 }}>
                      Runs on remote workstation hardware; displays live in your browser.
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: badge.color }}>
                      <span>STATUS: {badge.label}</span>
                      <span>{overview?.providerReadiness?.streamingProtocol?.toUpperCase() || ''}</span>
                    </div>

                    {resolveApp.userState === 'not_installed' || resolveApp.userState === 'error' ? (
                      <button
                        type="button"
                        disabled={busyAction === 'install'}
                        onClick={handleInstallResolve}
                        style={{ padding: '9px 12px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {busyAction === 'install' ? 'INSTALLING...' : 'INSTALL TO WORKSPACE'}
                      </button>
                    ) : resolveApp.userState === 'running' ? (
                      <button
                        type="button"
                        onClick={handleStopSession}
                        style={{ padding: '9px 12px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.5)', background: 'rgba(255,23,79,0.16)', color: '#fff', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        STOP SESSION
                      </button>
                    ) : resolveApp.userState === 'suspended' ? (
                      <button
                        type="button"
                        onClick={() => handleResumeSession(resolveApp.activeSessionId)}
                        style={{ padding: '9px 12px', borderRadius: 6, border: 'none', background: '#FF963D', color: '#050507', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        RESUME SESSION
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyAction === 'launch'}
                        onClick={handleLaunchSession}
                        style={{ padding: '9px 12px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {busyAction === 'launch' ? 'LAUNCHING...' : 'LAUNCH APPLICATION'}
                      </button>
                    )}

                    {resolveApp.installError && (
                      <div style={{ fontSize: '0.72rem', color: '#FF7096' }}>{resolveApp.installError}</div>
                    )}
                  </div>

                  {/* Running / Recent Sessions */}
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', letterSpacing: '0.1em', marginTop: 6 }}>
                    YOUR SESSIONS ({(overview?.sessions || []).length})
                  </div>
                  {(overview?.sessions || []).slice(0, 6).map((s) => (
                    <div key={s.id} style={{ padding: 10, borderRadius: 6, background: '#0E0E14', border: '1px solid rgba(255,255,255,0.07)', fontSize: '0.74rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fff', fontWeight: 600 }}>
                        <span>{s.appId}</span>
                        <span style={{ color: s.status === 'running' ? '#34D399' : '#92929B', fontSize: '0.68rem' }}>{s.status.toUpperCase()}</span>
                      </div>
                      <div style={{ color: '#92929B', fontSize: '0.68rem', marginTop: 3 }}>
                        {formatDuration(s.durationSeconds)} • {s.workstationId}
                      </div>
                      {s.status === 'suspended' && (
                        <button type="button" onClick={() => handleResumeSession(s.id)} style={{ marginTop: 6, padding: '4px 8px', borderRadius: 4, border: '1px solid #FF174F', background: 'transparent', color: '#FF7096', fontSize: '0.68rem', cursor: 'pointer' }}>
                          Resume
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}

              {leftTab === 'projects' && (
                <>
                  <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: 6 }}>
                    <input
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="New Resolve project name"
                      style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 6, background: '#111118', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.78rem' }}
                    />
                    <button type="submit" style={{ padding: '8px 10px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', cursor: 'pointer' }}>
                      <Plus size={14} />
                    </button>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(overview?.projects || []).map((proj) => {
                      const active = selectedProjectId === proj.id;
                      return (
                        <div
                          key={proj.id}
                          style={{
                            padding: 10,
                            borderRadius: 7,
                            background: active ? 'rgba(255,23,79,0.12)' : '#101016',
                            border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.08)',
                            cursor: 'pointer',
                          }}
                          onClick={() => setSelectedProjectId(proj.id)}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ fontSize: '0.82rem', color: '#fff' }}>{proj.name}</strong>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(`Delete project "${proj.name}" record?`)) {
                                  api.deleteWorkspaceProject(proj.id).then(refreshWorkspace);
                                }
                              }}
                              style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          {activeSession?.status === 'running' && (
                            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleBrokerAction('load_project', { name: proj.name });
                                }}
                                style={{ flex: 1, padding: '4px 6px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.14)', background: '#0A0A0E', color: '#fff', fontSize: '0.68rem', cursor: 'pointer' }}
                              >
                                Load in Resolve
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleBrokerAction('export_project', { name: proj.name });
                                }}
                                style={{ flex: 1, padding: '4px 6px', borderRadius: 4, border: '1px solid rgba(255,23,79,0.4)', background: 'transparent', color: '#FF7096', fontSize: '0.68rem', cursor: 'pointer' }}
                              >
                                Export .drp
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {leftTab === 'files' && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    style={{ display: 'none' }}
                    onChange={(e) => handleUploadWorkspaceFile(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '10px 12px', borderRadius: 6, border: '1px dashed rgba(255,23,79,0.5)', background: 'rgba(255,23,79,0.08)', color: '#fff', fontSize: '0.78rem', cursor: 'pointer' }}
                  >
                    <Upload size={14} color="#FF174F" /> Upload Media to Workspace
                  </button>

                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B' }}>
                    ISOLATED FILES ({(filesData?.files || []).length})
                  </div>

                  {(filesData?.files || []).map((f) => (
                    <div key={f.relativePath} style={{ padding: 9, borderRadius: 6, background: '#101016', border: '1px solid rgba(255,255,255,0.07)', fontSize: '0.74rem' }}>
                      <div style={{ color: '#fff', wordBreak: 'break-word', fontWeight: 600 }}>{f.name}</div>
                      <div style={{ color: '#92929B', fontSize: '0.66rem', margin: '3px 0 6px' }}>
                        {Math.max(1, Math.round((f.size || 0) / 1024))} KB • {f.folder}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <a
                          href={`${API_BASE}/api/workspace/files/download?path=${encodeURIComponent(f.relativePath)}`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 7px', borderRadius: 4, background: '#181820', color: '#D4D4DC', textDecoration: 'none', fontSize: '0.66rem' }}
                        >
                          <Download size={10} /> Download
                        </a>
                        {activeSession?.status === 'running' && (
                          <button
                            type="button"
                            onClick={() => handleBrokerAction('import_media', { filePaths: [f.fullPath] })}
                            style={{ padding: '3px 7px', borderRadius: 4, border: '1px solid rgba(255,23,79,0.45)', background: 'transparent', color: '#FF7096', fontSize: '0.66rem', cursor: 'pointer' }}
                          >
                            Import to Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {leftTab === 'settings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.76rem', color: '#B4B4BE' }}>
                  <div style={{ padding: 10, borderRadius: 7, background: '#101016', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF7096', marginBottom: 6 }}>
                      WORKSTATION PROVIDER
                    </div>
                    <div style={{ color: '#fff', fontWeight: 600 }}>{overview?.providerReadiness?.providerId || 'checking...'}</div>
                    <div style={{ fontSize: '0.7rem', marginTop: 4 }}>Protocol: {overview?.providerReadiness?.streamingProtocol}</div>
                    {overview?.hostPermissions && (
                      <div style={{ marginTop: 8, fontSize: '0.7rem', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span style={{ color: overview.hostPermissions.screenCaptureReady ? '#34D399' : '#FF963D' }}>
                          Screen Capture: {overview.hostPermissions.screenCaptureReady ? 'Ready' : 'Permission Required'}
                        </span>
                        <span style={{ color: overview.hostPermissions.accessibilityTrusted ? '#34D399' : '#FF963D' }}>
                          Input Control: {overview.hostPermissions.accessibilityTrusted ? 'Ready' : 'Grant Accessibility'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Controlled Clipboard Bridge */}
                  <div style={{ padding: 10, borderRadius: 7, background: '#101016', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', marginBottom: 6 }}>
                      REMOTE CLIPBOARD SEND
                    </div>
                    <textarea
                      rows={2}
                      value={clipboardText}
                      onChange={(e) => setClipboardText(e.target.value)}
                      placeholder="Paste text to type into active Resolve input..."
                      style={{ width: '100%', padding: 7, borderRadius: 5, background: '#07070A', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.74rem', boxSizing: 'border-box' }}
                    />
                    <button
                      type="button"
                      disabled={streamStatus !== 'connected'}
                      onClick={handlePasteToRemote}
                      style={{ marginTop: 6, width: '100%', padding: '6px 10px', borderRadius: 5, border: 'none', background: '#FF174F', color: '#fff', fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    >
                      <ClipboardPaste size={12} /> Send Text to App
                    </button>
                  </div>

                  <div style={{ padding: 10, borderRadius: 7, background: 'rgba(255,150,61,0.08)', border: '1px solid rgba(255,150,61,0.28)', fontSize: '0.7rem', color: '#D4D4DC', lineHeight: 1.5 }}>
                    <strong style={{ color: '#FF963D' }}>License Notice:</strong> Dedicated 1-user-at-a-time session isolation is enforced per Blackmagic Design EULA terms.
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* ── CENTER STAGE: LIVE DESKTOP STREAM & APPLICATION VIEWPORT ── */}
        <main style={{ display: 'flex', flexDirection: 'column', background: '#040406', minWidth: 0, overflow: 'hidden' }}>
          {/* Quick DaVinci Resolve Scripting Ribbon */}
          {activeSession?.status === 'running' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '6px 12px', background: '#0B0B11', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B', marginRight: 6 }}>
                  RESOLVE PAGES:
                </span>
                {RESOLVE_PAGES.map((pg) => {
                  const activePg = (resolveState?.currentPage || '').toLowerCase() === pg;
                  return (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => handleBrokerAction('open_page', { page: pg })}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 4,
                        border: activePg ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.08)',
                        background: activePg ? 'rgba(255,23,79,0.2)' : '#121219',
                        color: activePg ? '#fff' : '#B4B4BE',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.64rem',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      {pg}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B' }}>
                <span>
                  API: {resolveState?.scriptingAvailable ? `LIVE (${resolveState.currentProject || 'Project Manager'})` : 'UI STREAM ONLY'}
                </span>
                <button
                  type="button"
                  onClick={() => socketRef.current?.emit('workspace:focus-app', { sessionId: activeSession.id })}
                  style={{ padding: '4px 8px', borderRadius: 4, background: '#161620', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  Focus Resolve Window
                </button>
              </div>
            </div>
          )}

          {/* Interactive Remote Display Viewport */}
          <div
            ref={stageRef}
            tabIndex={0}
            onMouseMove={handlePointerMove}
            onMouseDown={handlePointerDown}
            onMouseUp={handlePointerUp}
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              flex: 1,
              position: 'relative',
              display: 'grid',
              placeItems: 'center',
              outline: 'none',
              cursor: streamStatus === 'connected' ? 'crosshair' : 'default',
              overflow: 'hidden',
              background: 'radial-gradient(circle at 50% 50%, #0D0E15 0%, #040406 80%)',
            }}
          >
            {streamStatus === 'connected' && frameDataUrl ? (
              <img
                src={frameDataUrl}
                alt="Live remote DaVinci Resolve workstation display"
                draggable={false}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  userSelect: 'none',
                  pointerEvents: 'none',
                }}
              />
            ) : (
              <div style={{ maxWidth: 520, padding: 28, textAlign: 'center', borderRadius: 12, background: 'rgba(14,14,20,0.88)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <MonitorPlay size={36} color="#FF174F" style={{ margin: '0 auto 12px' }} />
                <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--aw-font-display)', fontSize: '1.9rem', letterSpacing: '0.04em' }}>
                  {streamStatus === 'error'
                    ? 'REMOTE STREAM ATTENTION NEEDED'
                    : activeSession?.status === 'running'
                      ? 'CONNECTING TO REMOTE WORKSTATION...'
                      : 'DAVINCI RESOLVE WORKSPACE'}
                </h2>
                <p style={{ margin: '0 0 18px', color: '#B4B4BE', fontSize: '0.88rem', lineHeight: 1.6 }}>
                  {streamError ||
                    (activeSession?.status === 'running'
                      ? 'Establishing live authenticated display capture and keyboard/mouse input channel...'
                      : 'Click Install or Launch Application in the left Applications panel to spin up your isolated DaVinci Resolve session.')}
                </p>

                {streamStatus === 'disconnected' && activeSession && (
                  <MagneticButton variant="primary" onClick={() => handleResumeSession(activeSession.id)}>
                    <RefreshCw size={14} /> <span>RECONNECT TO SESSION</span>
                  </MagneticButton>
                )}

                {(!activeSession || activeSession.status === 'stopped') && (
                  <MagneticButton
                    variant="primary"
                    onClick={resolveApp.userState === 'not_installed' ? handleInstallResolve : handleLaunchSession}
                  >
                    <Play size={14} />
                    <span>{resolveApp.userState === 'not_installed' ? 'INSTALL DAVINCI RESOLVE' : 'LAUNCH DAVINCI RESOLVE'}</span>
                  </MagneticButton>
                )}
              </div>
            )}
          </div>
        </main>

        {/* ── RIGHT PANEL: ASSETS WEBER CREATIVE AGENT (CLAUDE API) ── */}
        {rightOpen && (
          <aside style={{ background: '#08080D', borderLeft: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', fontWeight: 700 }}>
                  <Bot size={14} /> CREATIVE AGENT
                </span>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: overview?.agentStatus?.configured ? '#34D399' : '#FF963D' }}>
                  {overview?.agentStatus?.configured ? 'CLAUDE API READY' : 'API KEY NEEDED'}
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#92929B', marginTop: 4 }}>
                Anthropic Claude reasoning + safe brokered DaVinci Resolve execution.
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {agentMessages.length === 0 && (
                <div style={{ padding: 12, borderRadius: 8, background: '#101016', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.76rem', color: '#B4B4BE', lineHeight: 1.55 }}>
                  <strong style={{ color: '#fff' }}>Ready to inspect &amp; assist.</strong> Ask the agent to inspect current DaVinci Resolve state, switch pages, organize clips, or plan your edit/color/export workflow.
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                    {[
                      'Inspect live Resolve state and project files',
                      'Switch Resolve to the Color page and prepare project plan',
                      'Create a 30s promo edit + 4K export execution plan',
                    ].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setAgentPrompt(sample)}
                        style={{ textAlign: 'left', padding: '6px 8px', borderRadius: 5, background: '#161620', border: '1px solid rgba(255,255,255,0.08)', color: '#D4D4DC', fontSize: '0.7rem', cursor: 'pointer' }}
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {agentMessages.map((msg, i) => (
                <div
                  key={i}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: msg.role === 'user' ? 'rgba(255,23,79,0.12)' : '#101016',
                    border: `1px solid ${msg.role === 'error' ? 'rgba(255,23,79,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    fontSize: '0.78rem',
                    lineHeight: 1.55,
                  }}
                >
                  {msg.role === 'user' && <div style={{ color: '#fff' }}>{msg.text}</div>}
                  {msg.role === 'error' && <div style={{ color: '#FF7096' }}>{msg.text}</div>}
                  {msg.role === 'agent' && msg.data && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ color: '#fff' }}>{msg.data.reply}</div>
                      {Array.isArray(msg.data.plan) && msg.data.plan.length > 0 && (
                        <div style={{ padding: 8, borderRadius: 6, background: '#07070A', fontSize: '0.72rem', color: '#D4D4DC' }}>
                          <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#FF7096', marginBottom: 4 }}>EXECUTION PLAN</div>
                          {msg.data.plan.map((st, idx) => (
                            <div key={idx}>{idx + 1}. {st}</div>
                          ))}
                        </div>
                      )}
                      {Array.isArray(msg.data.executedResults) && msg.data.executedResults.map((er, idx) => (
                        <div key={idx} style={{ fontSize: '0.7rem', color: er.ok ? '#34D399' : '#FF7096' }}>
                          {er.ok ? '✓' : '✕'} Broker: <code>{er.action}</code> {er.error ? `— ${er.error}` : ''}
                        </div>
                      ))}
                      {Array.isArray(msg.data.pendingConfirmations) && msg.data.pendingConfirmations.map((pc, idx) => (
                        <div key={idx} style={{ padding: 8, borderRadius: 6, background: 'rgba(255,150,61,0.1)', border: '1px solid rgba(255,150,61,0.4)', fontSize: '0.72rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#FF963D', fontWeight: 700, marginBottom: 4 }}>
                            <ShieldAlert size={13} /> Confirm Destructive Action
                          </div>
                          <div style={{ color: '#D4D4DC', marginBottom: 6 }}>{pc.warning || pc.action}</div>
                          <button
                            type="button"
                            onClick={() => handleBrokerAction(pc.action, pc.params || {}, true)}
                            style={{ padding: '4px 9px', borderRadius: 4, border: 'none', background: '#FF174F', color: '#fff', fontSize: '0.68rem', cursor: 'pointer' }}
                          >
                            Approve &amp; Execute
                          </button>
                        </div>
                      ))}
                      {msg.data.usage?.inputTokens > 0 && (
                        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.6rem', color: '#72727D' }}>
                          TOKENS: {msg.data.usage.inputTokens}+{msg.data.usage.outputTokens} (~${msg.data.usage.estimatedCostUsd})
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {agentLogs.length > 0 && (
                <details style={{ marginTop: 8, fontSize: '0.7rem', color: '#92929B' }}>
                  <summary style={{ cursor: 'pointer', fontFamily: 'var(--aw-font-mono)' }}>
                    AUDIT LOGS ({agentLogs.length})
                  </summary>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                    {agentLogs.slice(0, 6).map((l) => (
                      <div key={l.id} style={{ padding: 6, borderRadius: 4, background: '#0E0E14' }}>
                        {l.action || l.prompt?.slice(0, 50)}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>

            <form onSubmit={handleSendAgent} style={{ padding: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: '#92929B', cursor: 'pointer' }}>
                <input type="checkbox" checked={executeSafeActions} onChange={(e) => setExecuteSafeActions(e.target.checked)} />
                Run safe Resolve API steps automatically
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={agentPrompt}
                  onChange={(e) => setAgentPrompt(e.target.value)}
                  placeholder="Ask Creative Agent..."
                  style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 6, background: '#111118', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.78rem' }}
                />
                <button
                  type="submit"
                  disabled={agentBusy}
                  style={{ padding: '8px 11px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', cursor: 'pointer' }}
                >
                  <Send size={14} />
                </button>
              </div>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
