import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Cloud, ExternalLink, KeyRound, RefreshCw, Unlink, AlertTriangle, Copy } from 'lucide-react';
import { api } from '../../../api.js';

export function GoogleDriveConnectCard({ onStatusChange, compact = false }) {
  const [status, setStatus] = useState(null);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [folderUrlOrId, setFolderUrlOrId] = useState('');
  const [rootName, setRootName] = useState('AssetsWeber');
  const [manualRefreshToken, setManualRefreshToken] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [callbackHealth, setCallbackHealth] = useState(null);
  const [msg, setMsg] = useState(null);

  const onStatusChangeRef = useRef(onStatusChange);
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  const loadStatus = useCallback(async () => {
    try {
      const [s, cb] = await Promise.all([
        api.getStorageStatus(),
        api.checkDriveCallbackHealth().catch(() => null),
      ]);
      setStatus(s);
      setCallbackHealth(cb ? { ok: Boolean(cb.ok), effectiveRedirectUri: cb.effectiveRedirectUri } : { ok: false });
      if (s?.folderId) setFolderUrlOrId((prev) => prev || s.folderId);
      if (s?.rootName) setRootName(s.rootName);
      onStatusChangeRef.current?.(s);
    } catch {
      // ignore if offline
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getStorageStatus().catch(() => null),
      api.checkDriveCallbackHealth().catch(() => null),
    ]).then(([s, cb]) => {
      if (!active) return;
      if (s) {
        setStatus(s);
        if (s.folderId) setFolderUrlOrId((prev) => prev || s.folderId);
        if (s.rootName) setRootName(s.rootName);
        onStatusChangeRef.current?.(s);
      }
      setCallbackHealth(cb ? { ok: Boolean(cb.ok), effectiveRedirectUri: cb.effectiveRedirectUri } : { ok: false });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onMsg = (evt) => {
      const origin = String(evt?.origin || '').toLowerCase();
      const allowedOrigin =
        origin === window.location.origin.toLowerCase() ||
        origin === 'https://assetsweber.com' ||
        origin === 'https://www.assetsweber.com' ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:');
      if (!allowedOrigin) return;
      if (evt?.data?.type === 'AW_GDRIVE_OAUTH') {
        setMsg({ ok: Boolean(evt.data.ok), text: evt.data.message || '' });
        loadStatus();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [loadStatus]);

  const redirectUri =
    status?.effectiveRedirectUri ||
    callbackHealth?.effectiveRedirectUri ||
    (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
      ? `${window.location.origin}/api/storage/drive/callback`
      : 'https://assetsweber.com/api/storage/drive/callback');

  const handleSaveAndConnect = async (connectOAuth = true) => {
    setBusy(true);
    setMsg(null);
    try {
      const saved = await api.saveGoogleDriveConfig({
        ...(clientId.trim() ? { clientId: clientId.trim() } : {}),
        ...(clientSecret.trim() ? { clientSecret: clientSecret.trim() } : {}),
        ...(manualRefreshToken.trim() ? { refreshToken: manualRefreshToken.trim() } : {}),
        folderUrl: folderUrlOrId.trim(),
        rootName: rootName.trim() || 'AssetsWeber',
      });
      setStatus((prev) => ({ ...(prev || {}), ...saved }));
      onStatusChangeRef.current?.(saved);

      if (connectOAuth && !manualRefreshToken.trim()) {
        const authRes = await api.getGoogleDriveAuthUrl();
        if (authRes?.url) {
          window.open(authRes.url, 'aw_gdrive_oauth', 'width=560,height=680,noopener=no');
          setMsg({ ok: true, text: 'Complete Google Sign-In in the popup window to connect your Drive.' });
        }
      } else {
        const testRes = await api.testGoogleDriveConnection();
        setMsg({
          ok: true,
          text: `Google Drive connected${testRes.email ? ` (${testRes.email})` : ''}!`,
        });
        await loadStatus();
      }
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Could not configure Google Drive.' });
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.testGoogleDriveConnection();
      setMsg({
        ok: true,
        text: `Verified active Drive access${res.email ? ` for ${res.email}` : ''}. Target folder ready.`,
      });
      await loadStatus();
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Verification failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect saved Google Drive OAuth credentials from the database?')) return;
    setBusy(true);
    setMsg(null);
    try {
      const s = await api.clearGoogleDriveConfig();
      setStatus(s);
      setClientSecret('');
      setManualRefreshToken('');
      onStatusChangeRef.current?.(s);
      setMsg({ ok: true, text: 'Disconnected stored Google Drive credentials.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Could not disconnect.' });
    } finally {
      setBusy(false);
    }
  };

  const connected = Boolean(status?.gdriveConfigured);
  const healthy = connected && status?.connectionState !== 'error';

  return (
    <div
      style={{
        padding: compact ? 14 : 20,
        borderRadius: 10,
        backgroundColor: '#0A0A0E',
        border: `1px solid ${healthy ? 'rgba(52,211,153,0.34)' : 'rgba(255,150,61,0.38)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {healthy ? (
            <CheckCircle2 size={17} color="#34D399" />
          ) : (
            <AlertTriangle size={17} color="#FF963D" />
          )}
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>
              {healthy
                ? 'Google Drive Storage Connected'
                : connected
                  ? 'Google Drive Connection Needs Attention'
                  : 'Connect Google Drive for Product Video Storage'}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#92929B' }}>
              {healthy
                ? `Account: ${status.connectedEmail || 'Verified Google Account'} • Target: ${status.productVideosFolderPath || `${status.rootName || 'Assets Weber'} / Products / Demo Videos`}`
                : connected
                  ? `Last error: ${status.lastError || 'Token verification failed'}. Click Test Drive or Reconnect.`
                  : 'Currently not configured on server. Connect OAuth once so uploaded product videos stream directly to Google Drive instead of Hostinger disk.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {connected && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleTest}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 11px',
                  borderRadius: 6,
                  border: '1px solid rgba(52,211,153,0.35)',
                  background: 'rgba(52,211,153,0.1)',
                  color: '#34D399',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={12} /> Test Drive
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDisconnect}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 11px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: 'transparent',
                  color: '#92929B',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}
              >
                <Unlink size={12} /> Disconnect
              </button>
            </>
          )}
        </div>
      </div>

      {msg && (
        <div
          style={{
            padding: '9px 12px',
            borderRadius: 6,
            fontSize: '0.8rem',
            background: msg.ok ? 'rgba(52,211,153,0.1)' : 'rgba(255,23,79,0.12)',
            border: `1px solid ${msg.ok ? 'rgba(52,211,153,0.35)' : 'rgba(255,23,79,0.4)'}`,
            color: msg.ok ? '#34D399' : '#FF7096',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* OAuth & Drive Diagnostics Matrix */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: 8,
          padding: 10,
          borderRadius: 8,
          backgroundColor: '#111117',
          border: '1px solid rgba(255,255,255,0.08)',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.67rem',
        }}
      >
        <div>
          <span style={{ color: '#92929B', display: 'block' }}>OAUTH CLIENT CONFIG</span>
          <strong style={{ color: status?.oauthReady ? '#34D399' : '#FF963D' }}>
            {status?.oauthReady
              ? (status?.isValidClientIdFormat ? 'Web Client Ready' : 'Check Client ID Format')
              : 'Missing Client ID / Secret'}
          </strong>
        </div>
        <div>
          <span style={{ color: '#92929B', display: 'block' }}>OAUTH CLIENT ID (MASKED)</span>
          <strong style={{ color: '#FFFFFF' }}>{status?.clientIdPreview || 'Not saved'}</strong>
        </div>
        <div>
          <span style={{ color: '#92929B', display: 'block' }}>CONNECTED ACCOUNT</span>
          <strong style={{ color: healthy ? '#34D399' : '#D4D4DC' }}>
            {status?.connectedEmail || 'Not connected'}
          </strong>
        </div>
        <div>
          <span style={{ color: '#92929B', display: 'block' }}>CALLBACK ROUTE HEALTH</span>
          <strong style={{ color: callbackHealth?.ok ? '#34D399' : '#FF963D' }}>
            {callbackHealth === null ? 'Checking...' : callbackHealth.ok ? 'GET /api/storage/drive/callback OK' : 'Route Unreachable (Deploy Needed)'}
          </strong>
        </div>
        <div>
          <span style={{ color: '#92929B', display: 'block' }}>DRIVE API AUTHORIZATION</span>
          <strong style={{ color: healthy ? '#34D399' : status?.connectionState === 'error' ? '#FF7096' : '#FF963D' }}>
            {healthy
              ? (status?.verified ? 'Verified & Active' : 'Authorized')
              : status?.connectionState === 'error'
                ? 'Expired / Reconnect Needed'
                : 'Awaiting OAuth Consent'}
          </strong>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B', marginBottom: 4 }}>
            GOOGLE OAUTH CLIENT ID {status?.hasClientId ? `(Saved: ${status.clientIdPreview})` : ''}
          </label>
          <input
            type="text"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            placeholder={status?.hasClientId ? 'Leave blank to keep saved Client ID' : 'xxxx.apps.googleusercontent.com'}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.82rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B', marginBottom: 4 }}>
            GOOGLE OAUTH CLIENT SECRET {status?.hasClientSecret ? '(Saved)' : ''}
          </label>
          <input
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            placeholder={status?.hasClientSecret ? 'Leave blank to keep saved Secret' : 'GOCSPX-...'}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.82rem', boxSizing: 'border-box' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B', marginBottom: 4 }}>
            GOOGLE DRIVE FOLDER URL OR ID (OPTIONAL)
          </label>
          <input
            type="text"
            value={folderUrlOrId}
            onChange={(e) => setFolderUrlOrId(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.82rem', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.72rem', color: '#92929B' }}>
          <span>Authorized Redirect URI:</span>
          <code style={{ color: '#D4D4DC', background: '#15151C', padding: '2px 6px', borderRadius: 4 }}>{redirectUri}</code>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(redirectUri).catch(() => {})}
            style={{ background: 'none', border: 'none', color: '#FF7096', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.72rem' }}
          >
            <Copy size={11} /> Copy
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            style={{ background: 'none', border: 'none', color: '#92929B', fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <KeyRound size={12} /> {showAdvanced ? 'Hide Token Field' : 'Or Paste Refresh Token'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSaveAndConnect(false)}
            style={{
              padding: '8px 13px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.14)',
              background: '#14141B',
              color: '#fff',
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            Save Config
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSaveAndConnect(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 15px',
              borderRadius: 6,
              border: 'none',
              background: '#FF174F',
              color: '#fff',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Cloud size={14} /> {connected ? 'Reconnect Drive OAuth' : 'Connect Google Drive'} <ExternalLink size={12} />
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B', marginBottom: 4 }}>
            MANUAL OAUTH REFRESH TOKEN (OPTIONAL)
          </label>
          <input
            type="password"
            value={manualRefreshToken}
            onChange={(e) => setManualRefreshToken(e.target.value)}
            placeholder="1//0..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.82rem', boxSizing: 'border-box' }}
          />
        </div>
      )}
    </div>
  );
}
