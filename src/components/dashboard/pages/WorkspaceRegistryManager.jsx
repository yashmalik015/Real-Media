import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Film, RefreshCw, Save, Server, AlertTriangle } from 'lucide-react';
import { api } from '../../../api.js';

export function WorkspaceRegistryManager({ showToast }) {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState('21.1.0');
  const [visibility, setVisibility] = useState('public');
  const [enabled, setEnabled] = useState(true);
  const [licenseNotes, setLicenseNotes] = useState('');

  const loadRegistry = useCallback(async () => {
    try {
      const res = await api.getAdminWorkspaceRegistry();
      setData(res);
      const dvr = res?.apps?.[0];
      if (dvr) {
        setVersion(dvr.version || '21.1.0');
        setVisibility(dvr.visibility || 'public');
        setEnabled(dvr.enabled !== false);
        setLicenseNotes(dvr.licenseRequirements || '');
      }
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load workspace registry.');
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    api.getAdminWorkspaceRegistry()
      .then((res) => {
        if (!active) return;
        setData(res);
        const dvr = res?.apps?.[0];
        if (dvr) {
          setVersion(dvr.version || '21.1.0');
          setVisibility(dvr.visibility || 'public');
          setEnabled(dvr.enabled !== false);
          setLicenseNotes(dvr.licenseRequirements || '');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateAdminWorkspaceApp('davinci-resolve', {
        version: version.trim(),
        visibility,
        enabled,
        licenseRequirements: licenseNotes.trim(),
      });
      if (showToast) showToast('Updated Creative Workspace registry.');
      await loadRegistry();
    } catch (err) {
      if (showToast) showToast(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const localDev = data?.providers?.localDev;
  const cloudGpu = data?.providers?.cloudGpu;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.14em' }}>
            CREATIVE WORKSPACE // INTEGRATION REGISTRY
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '2rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            DESKTOP SOFTWARE REGISTRY
          </h2>
        </div>
        <button
          type="button"
          onClick={loadRegistry}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: '#0B0B10', color: '#fff', cursor: 'pointer', fontSize: '0.8rem' }}
        >
          <RefreshCw size={14} /> Refresh Worker Readiness
        </button>
      </div>

      {/* Infrastructure & License Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {localDev?.ready ? <CheckCircle2 size={16} color="#34D399" /> : <AlertTriangle size={16} color="#FF963D" />}
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Local Dev Workstation (macOS)</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Resolve Installed: <strong style={{ color: '#fff' }}>{localDev?.resolveInstall?.installed ? `Yes (${localDev.resolveInstall.version})` : 'No'}</strong><br />
            Arch: <strong style={{ color: '#fff' }}>{localDev?.host?.arch || '—'}</strong> • Protocol: <code>{localDev?.streamingProtocol || '—'}</code>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {cloudGpu?.ready ? <CheckCircle2 size={16} color="#34D399" /> : <Server size={16} color="#FF963D" />}
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Cloud GPU Nodes (WebRTC)</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Status: <strong style={{ color: cloudGpu?.ready ? '#34D399' : '#FF963D' }}>{cloudGpu?.ready ? 'Connected' : 'Not Provisioned'}</strong><br />
            Active Sessions: <strong style={{ color: '#fff' }}>{data?.activeRunningSessions ?? 0}</strong>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Cpu size={16} color="#FF174F" />
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Anthropic Creative Agent</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Status: <strong style={{ color: data?.agentConfig?.configured ? '#34D399' : '#FF963D' }}>{data?.agentConfig?.configured ? 'Configured (Backend Key Set)' : 'Awaiting ANTHROPIC_API_KEY'}</strong><br />
            Model: <code>{data?.agentConfig?.model || '—'}</code>
          </div>
        </div>
      </div>

      {/* DaVinci Resolve Registry Editor (No private keys/credentials shown) */}
      <form onSubmit={handleSave} style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,23,79,0.28)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Film size={18} color="#FF174F" />
          <h3 style={{ margin: 0, color: '#fff', fontSize: '1.15rem' }}>App 01: Blackmagic Design — DaVinci Resolve</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>VERSION</label>
            <input value={version} onChange={(e) => setVersion(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>VISIBILITY</label>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}>
              <option value="public">Public</option>
              <option value="beta">Beta</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingTop: 22, fontSize: '0.86rem', color: '#fff', cursor: 'pointer' }}>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            Application Enabled
          </label>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>LICENSE COMPLIANCE NOTICE (PUBLIC METADATA ONLY)</label>
          <textarea rows={2} value={licenseNotes} onChange={(e) => setLicenseNotes(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save Registry Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
