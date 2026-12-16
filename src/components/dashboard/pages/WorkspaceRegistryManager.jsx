import { useCallback, useEffect, useState } from 'react';
import { Film, Laptop, RefreshCw, Save, Sparkles, AlertTriangle, Shield } from 'lucide-react';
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
      const dvr = res?.apps?.find((a) => a.appId === 'davinci-resolve') || res?.apps?.[0];
      if (dvr) {
        setVersion(dvr.version || '21.1.0');
        setVisibility(dvr.visibility || 'public');
        setEnabled(dvr.enabled !== false);
        setLicenseNotes(dvr.licenseRequirements || '');
      }
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load Creative Workspace registry.');
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    api.getAdminWorkspaceRegistry()
      .then((res) => {
        if (!active) return;
        setData(res);
        const dvr = res?.apps?.find((a) => a.appId === 'davinci-resolve') || res?.apps?.[0];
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
      if (showToast) showToast('Updated DaVinci Resolve Creative Workspace registry.');
      await loadRegistry();
    } catch (err) {
      if (showToast) showToast(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.14em' }}>
            CREATIVE WORKSPACE // LOCAL WORKSTATION CONNECTOR
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '2rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            DAVINCI RESOLVE INTEGRATION REGISTRY
          </h2>
        </div>
        <button
          type="button"
          onClick={loadRegistry}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: '#0B0B10', color: '#fff', cursor: 'pointer', fontSize: '0.8rem' }}
        >
          <RefreshCw size={14} /> Refresh Registry
        </button>
      </div>

      {/* Architecture Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Laptop size={16} color="#34D399" />
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>User-Local Execution Model</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Application: <strong style={{ color: '#fff' }}>Blackmagic Design DaVinci Resolve</strong><br />
            Compute Source: <strong style={{ color: '#34D399' }}>User&apos;s Own Mac/PC CPU, GPU &amp; RAM</strong><br />
            Active Paired Devices: <strong style={{ color: '#fff' }}>{data?.pairedDevicesCount ?? 0}</strong>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Shield size={16} color="#00D5FF" />
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Multi-User Pairing &amp; Licensing</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Isolation: <strong style={{ color: '#fff' }}>Per-User Loopback Secret (127.0.0.1:4848)</strong><br />
            Hostinger Binary Redistribution: <strong style={{ color: '#34D399' }}>None (Zero Copyrighted Files)</strong><br />
            External Scripting: <strong style={{ color: '#fff' }}>Studio Pref &rarr; Local</strong>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {data?.agentConfig?.configured ? <Sparkles size={16} color="#FF174F" /> : <AlertTriangle size={16} color="#FF963D" />}
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Claude Creative Agent (Backend)</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            API Key Status: <strong style={{ color: data?.agentConfig?.configured ? '#34D399' : '#FF963D' }}>{data?.agentConfig?.configured ? 'Configured on Backend' : 'ANTHROPIC_API_KEY Not Set'}</strong><br />
            Model: <code>{data?.agentConfig?.model || 'claude-sonnet-4-20250514'}</code><br />
            Broker Safety: <strong style={{ color: '#fff' }}>Allowlisted Resolve Operations Only</strong>
          </div>
        </div>
      </div>

      {/* DaVinci Resolve Entry Config */}
      <form onSubmit={handleSave} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Film size={18} color="#FF174F" />
          <strong style={{ color: '#fff', fontSize: '1rem' }}>DaVinci Resolve Catalog Configuration</strong>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
            Target Resolve Version
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
            Catalog Visibility
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
            >
              <option value="public">Public (Visible in Creative Workspace)</option>
              <option value="hidden">Hidden from Public Catalog</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: '#fff', marginTop: 22 }}>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            Enable DaVinci Resolve Integration
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
          Software Licensing &amp; Local Requirements Notice
          <textarea
            rows={2}
            value={licenseNotes}
            onChange={(e) => setLicenseNotes(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 6, background: '#FF174F', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save Registry Config'}
          </button>
        </div>
      </form>
    </div>
  );
}
