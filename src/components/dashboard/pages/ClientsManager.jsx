import { useEffect, useState } from 'react';
import { Search, Users, X, IndianRupee, FolderKanban, FileSpreadsheet, Save, MessageSquare } from 'lucide-react';
import { api } from '../../../api.js';

const CLIENT_STATUSES = ['New', 'Active', 'Inactive', 'VIP'];

export function ClientsManager({ showToast, onOpenClientChat }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedClient, setSelectedClient] = useState(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Active');
  const [assignedTo, setAssignedTo] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminClients();
      setClients(res?.clients || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load clients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const openClientDrawer = (c) => {
    setSelectedClient(c);
    setStatus(c.clientStatus || 'Active');
    setNotes(c.internalNotes || '');
    setAssignedTo(c.assignedTeamMember || '');
  };

  const handleSaveClient = async () => {
    if (!selectedClient) return;
    setSaving(true);
    try {
      await api.updateAdminClient(selectedClient.id, {
        clientStatus: status,
        internalNotes: notes,
        assignedTeamMember: assignedTo,
      });
      if (showToast) showToast('Client CRM record updated.');
      await load();
      setSelectedClient(null);
    } catch (err) {
      if (showToast) showToast(err.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = clients.filter((c) => {
    const matchesStatus = statusFilter === 'all' || (c.clientStatus || 'Active') === statusFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.company || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            CRM // CLIENT DIRECTORY
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            CLIENTS ({clients.length})
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: '#92929B' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, email..."
              style={{
                padding: '8px 12px 8px 32px',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.12)',
                background: '#0A0A0D',
                color: '#fff',
                fontSize: '0.84rem',
                minWidth: 220,
              }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.12)',
              background: '#0A0A0D',
              color: '#fff',
              fontSize: '0.84rem',
            }}
          >
            <option value="all">All Statuses</option>
            {CLIENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>Loading client accounts...</div>
      ) : filtered.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => openClientDrawer(c)}
              style={{
                padding: 20,
                borderRadius: 10,
                background: '#0C0C11',
                border: '1px solid rgba(255,255,255,0.08)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.05rem' }}>{c.name || 'Unnamed Client'}</div>
                  <div style={{ color: '#92929B', fontSize: '0.8rem' }}>{c.email}</div>
                </div>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 99,
                    fontSize: '0.7rem',
                    fontFamily: 'monospace',
                    background: c.clientStatus === 'VIP' ? 'rgba(255,23,79,0.2)' : 'rgba(255,255,255,0.06)',
                    color: c.clientStatus === 'VIP' ? '#FF174F' : '#D4D4DC',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  {c.clientStatus || 'Active'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '0.78rem' }}>
                <div>
                  <div style={{ color: '#92929B', fontSize: '0.66rem' }}>PROJECTS</div>
                  <div style={{ color: '#fff', fontWeight: 700 }}>{c.projectsCount || 0}</div>
                </div>
                <div>
                  <div style={{ color: '#92929B', fontSize: '0.66rem' }}>ENQUIRIES</div>
                  <div style={{ color: '#fff', fontWeight: 700 }}>{c.enquiriesCount || 0}</div>
                </div>
                <div>
                  <div style={{ color: '#92929B', fontSize: '0.66rem' }}>PAID</div>
                  <div style={{ color: '#34D399', fontWeight: 700 }}>₹{Number(c.totalSpent || 0).toLocaleString('en-IN')}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
          <Users size={30} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
          No matching client accounts found.
        </div>
      )}

      {/* Client Detail Slide-Over */}
      {selectedClient && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.82)', display: 'flex', justifyContent: 'flex-end' }}
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedClient(null); }}
        >
          <div style={{ width: '100%', maxWidth: 520, height: '100%', overflowY: 'auto', background: '#09090D', borderLeft: '1px solid rgba(255,23,79,0.3)', padding: 26 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.7rem', color: '#FF174F' }}>CLIENT PROFILE</div>
                <h3 style={{ margin: '4px 0 0', color: '#fff', fontSize: '1.35rem' }}>{selectedClient.name}</h3>
                <div style={{ color: '#92929B', fontSize: '0.84rem' }}>{selectedClient.email}</div>
              </div>
              <button type="button" onClick={() => setSelectedClient(null)} style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 8, cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 22 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>CLIENT STATUS</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}>
                  {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>ASSIGNED TEAM LEAD</label>
                <input value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="Engineer or account manager name" style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>INTERNAL NOTES</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveClient}
                  style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Save size={14} /> {saving ? 'Saving...' : 'Save CRM Record'}
                </button>
                {onOpenClientChat && (
                  <button
                    type="button"
                    onClick={() => {
                      const cid = selectedClient.id;
                      setSelectedClient(null);
                      onOpenClientChat(cid);
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 16px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.45)', background: 'rgba(255,23,79,0.12)', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                  >
                    <MessageSquare size={14} /> Message Client
                  </button>
                )}
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontWeight: 600 }}>
                <FolderKanban size={15} color="#FF174F" /> Projects ({(selectedClient.projects || []).length})
              </div>
              {(selectedClient.projects || []).map((p) => (
                <div key={p.id} style={{ padding: 10, borderRadius: 6, background: '#111116', fontSize: '0.84rem', color: '#D4D4DC' }}>
                  <strong>{p.title}</strong> — {p.status} (₹{Number(p.totalAmount || 0).toLocaleString('en-IN')})
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontWeight: 600, marginTop: 6 }}>
                <FileSpreadsheet size={15} color="#FF174F" /> Quotations ({(selectedClient.quotations || []).length})
              </div>
              {(selectedClient.quotations || []).map((q) => (
                <div key={q.id} style={{ padding: 10, borderRadius: 6, background: '#111116', fontSize: '0.84rem', color: '#D4D4DC' }}>
                  {q.quotationCode}: {q.title} — ₹{Number(q.totalAmount || 0).toLocaleString('en-IN')} ({q.status})
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontWeight: 600, marginTop: 6 }}>
                <IndianRupee size={15} color="#34D399" /> Invoices ({(selectedClient.invoices || []).length})
              </div>
              {(selectedClient.invoices || []).map((inv) => (
                <div key={inv.id} style={{ padding: 10, borderRadius: 6, background: '#111116', fontSize: '0.84rem', color: '#34D399' }}>
                  {inv.invoiceNumber}: ₹{Number(inv.amount || 0).toLocaleString('en-IN')}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
