import { useCallback, useEffect, useState } from 'react';
import { Bot, CheckCircle2, Cpu, RefreshCw, Save, ShieldCheck, AlertTriangle } from 'lucide-react';
import { api } from '../../../api.js';

export function WorkspaceRegistryManager({ showToast }) {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [targetApp, setTargetApp] = useState('blender');
  const [tagline, setTagline] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [enabled, setEnabled] = useState(true);

  const syncForm = useCallback((res, pickId = targetApp) => {
    const app = res?.apps?.find((a) => a.appId === pickId) || res?.apps?.[0];
    if (app) {
      setTargetApp(app.appId);
      setTagline(app.tagline || '');
      setVisibility(app.visibility || 'public');
      setEnabled(app.enabled !== false);
    }
  }, [targetApp]);

  const loadRegistry = useCallback(async () => {
    try {
      const res = await api.getAdminWorkspaceRegistry();
      setData(res);
      syncForm(res);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load AW Creative Agent registry.');
    }
  }, [showToast, syncForm]);

  useEffect(() => {
    let active = true;
    api.getAdminWorkspaceRegistry()
      .then((res) => {
        if (!active) return;
        setData(res);
        syncForm(res, 'blender');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [syncForm]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateAdminWorkspaceApp(targetApp, { tagline: tagline.trim(), visibility, enabled });
      if (showToast) showToast(`Updated ${targetApp} adapter entry.`);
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
            AW CREATIVE AGENT // ADAPTER &amp; GEMINI REGISTRY
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '2rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            SOFTWARE ADAPTERS &amp; ORCHESTRATION
          </h2>
        </div>
        <button
          type="button"
          onClick={loadRegistry}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: '#0B0B10', color: '#fff', cursor: 'pointer', fontSize: '0.8rem' }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Cpu size={16} color="#34D399" />
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>AW Local Agent Companion</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Architecture: <strong style={{ color: '#fff' }}>127.0.0.1:4949 Loopback Companion</strong><br />
            Active Paired Devices: <strong style={{ color: '#fff' }}>{data?.pairedDevicesCount ?? 0}</strong><br />
            Outputs: <strong style={{ color: '#fff' }}>Editable Native Files (.blend / .drp)</strong>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {data?.agentConfig?.configured ? <CheckCircle2 size={16} color="#34D399" /> : <AlertTriangle size={16} color="#FF963D" />}
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Gemini API Orchestration</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Backend Secret: <strong style={{ color: data?.agentConfig?.configured ? '#34D399' : '#FF963D' }}>{data?.agentConfig?.configured ? 'GEMINI_API_KEY Active' : 'GEMINI_API_KEY Not Set'}</strong><br />
            Model: <code>{data?.agentConfig?.model || 'gemini-2.5-flash'}</code>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ShieldCheck size={16} color="#00D5FF" />
            <strong style={{ color: '#fff', fontSize: '0.92rem' }}>Security Boundary</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92929B', lineHeight: 1.55 }}>
            Execution Model: <strong style={{ color: '#fff' }}>Typed Adapter Operations Only</strong><br />
            Unrestricted Shell: <strong style={{ color: '#34D399' }}>Blocked</strong>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bot size={18} color="#FF174F" />
          <strong style={{ color: '#fff', fontSize: '1rem' }}>Configure Software Adapter Entry</strong>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
            Adapter
            <select
              value={targetApp}
              onChange={(e) => {
                setTargetApp(e.target.value);
                syncForm(data, e.target.value);
              }}
              style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
            >
              {(data?.apps || []).map((a) => (
                <option key={a.appId} value={a.appId}>{a.name} ({a.nativeExtension})</option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
            Visibility
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
            >
              <option value="public">Public</option>
              <option value="hidden">Hidden</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: '#fff', marginTop: 22 }}>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            Adapter Enabled
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#92929B' }}>
          Capabilities Tagline
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: 6, background: '#060609', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 6, background: '#FF174F', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save Adapter Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
