import { useEffect, useState } from 'react';
import { Save, ShieldCheck, Users, Activity } from 'lucide-react';
import { api } from '../../../api.js';
import { GoogleDriveConnectCard } from '../ui/GoogleDriveConnectCard.jsx';

export function SettingsPanel({ settings = {}, onLoad, showToast }) {
  const [subTab, setSubTab] = useState('company'); // 'company' | 'team' | 'audit'
  const [loading, setLoading] = useState(false);
  const [team, setTeam] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [form, setForm] = useState({
    companyName: settings.companyName || 'Assets Weber',
    email: settings.email || 'assetsweber@assetsweber.com',
    phone: settings.phone || '+91 94160 85060',
    whatsappNumber: settings.whatsappNumber || settings.whatsapp_number || '+91 94160 85060',
    address: settings.address || 'Assets Weber Technology Labs',
    website: settings.website || 'https://assetsweber.com',
    instagram: settings.instagram || '',
    linkedIn: settings.linkedIn || '',
    youtube: settings.youtube || '',
    github: settings.github || '',
  });

  useEffect(() => {
    if (subTab === 'team') {
      api.getAdminTeam().then((r) => setTeam(r?.team || [])).catch(() => {});
    } else if (subTab === 'audit') {
      api.getAdminAuditLogs().then((r) => setAuditLogs(r?.logs || [])).catch(() => {});
    }
  }, [subTab]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.updateSettings(form);
      if (showToast) showToast('Settings saved successfully.');
      if (onLoad) await onLoad();
    } catch (err) {
      if (showToast) showToast(err.message || 'Save settings failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (member, adminRole) => {
    try {
      await api.updateAdminTeam(member.id, { adminRole });
      if (showToast) showToast(`${member.name} role updated to ${adminRole}.`);
      const r = await api.getAdminTeam();
      setTeam(r?.team || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Role update failed.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            SYSTEM // CONFIGURATION &amp; RBAC
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            SETTINGS &amp; GOVERNANCE
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { id: 'company', label: 'Company & Integrations' },
            { id: 'team', label: 'Team & Roles (RBAC)' },
            { id: 'audit', label: 'Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: subTab === t.id ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                background: subTab === t.id ? 'rgba(255,23,79,0.15)' : '#0B0B10',
                color: '#fff',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'company' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <form onSubmit={handleSave} style={{ padding: 24, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {[
                { k: 'companyName', label: 'Company Name' },
                { k: 'email', label: 'Primary Support Email' },
                { k: 'phone', label: 'Contact Phone' },
                { k: 'whatsappNumber', label: 'WhatsApp Number' },
                { k: 'website', label: 'Website URL' },
                { k: 'address', label: 'Location / Studio' },
              ].map((f) => (
                <div key={f.k}>
                  <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>{f.label.toUpperCase()}</label>
                  <input
                    value={form[f.k]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                    style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#34D399', fontSize: '0.84rem' }}>
                <ShieldCheck size={16} /> Razorpay Server-Side Signature Enforcement Active
              </div>
              <button type="submit" disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                <Save size={14} /> {loading ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>

          <div>
            <div style={{ fontFamily: 'monospace', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 8 }}>
              CLOUD MEDIA STORAGE // GOOGLE DRIVE
            </div>
            <GoogleDriveConnectCard />
          </div>
        </div>
      )}

      {subTab === 'team' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {team.map((m) => (
            <div key={m.id} style={{ padding: 16, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Users size={16} color="#FF174F" />
                <div>
                  <div style={{ color: '#fff', fontWeight: 600 }}>{m.name}</div>
                  <div style={{ color: '#92929B', fontSize: '0.8rem' }}>{m.email}</div>
                </div>
              </div>
              <select
                value={m.adminRole || 'Admin'}
                onChange={(e) => handleUpdateRole(m, e.target.value)}
                style={{ padding: '7px 12px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '0.82rem' }}
              >
                {['Super Admin', 'Admin', 'Project Manager', 'Instructor', 'Sales / Operations'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          ))}
          {team.length === 0 && <div style={{ color: '#92929B', padding: 24 }}>No team accounts loaded.</div>}
        </div>
      )}

      {subTab === 'audit' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {auditLogs.map((log) => (
            <div key={log.id} style={{ padding: 14, borderRadius: 8, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Activity size={14} color="#FF174F" />
                <div>
                  <div style={{ color: '#fff', fontSize: '0.86rem', fontWeight: 600 }}>{log.action}</div>
                  <div style={{ color: '#92929B', fontSize: '0.76rem' }}>{log.actorEmail || log.actorName || 'System'} • {log.targetType} {log.targetId || ''}</div>
                </div>
              </div>
              <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#92929B' }}>
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
          {auditLogs.length === 0 && <div style={{ color: '#92929B', padding: 24 }}>Audit events appear here automatically as admins modify records.</div>}
        </div>
      )}
    </div>
  );
}
