import { useState } from 'react';
import { FolderKanban, Send, Save, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../../../api.js';

const PROJECT_STATUSES = [
  'New Enquiry',
  'Under Review',
  'Quotation Prepared',
  'Awaiting Approval',
  'Approved',
  'In Progress',
  'Review',
  'Completed',
  'Cancelled',
];

export function ProjectsManager({ orders = [], onLoad, showToast }) {
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [priceInput, setPriceInput] = useState('');
  const [deliveryInput, setDeliveryInput] = useState('');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [assignedTeamInput, setAssignedTeamInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  const openManage = (p) => {
    setSelected(p);
    setPriceInput(String(p.totalAmount || ''));
    setDeliveryInput(p.deliveryLink || '');
    setDeadlineInput(p.deadline || '');
    setAssignedTeamInput(p.assignedTeam || '');
    setNotesInput(p.internalNotes || '');
    setReplyText('');
  };

  const handleStatusChange = async (projectId, nextStatus) => {
    try {
      await api.updateStatus(projectId, nextStatus);
      if (showToast) showToast(`Project status updated to "${nextStatus}".`);
      if (onLoad) await onLoad();
    } catch (err) {
      if (showToast) showToast(err.message || 'Status update failed.');
    }
  };

  const handleSaveMeta = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      if (priceInput !== '' && Number(priceInput) !== Number(selected.totalAmount || 0)) {
        await api.updateProjectPrice(selected.id, Number(priceInput));
      }
      if (deliveryInput !== (selected.deliveryLink || '')) {
        await api.updateDeliveryLink(selected.id, deliveryInput.trim());
      }
      await api.updateProjectMeta(selected.id, {
        deadline: deadlineInput.trim(),
        assignedTeam: assignedTeamInput.trim(),
        internalNotes: notesInput.trim(),
      });
      if (showToast) showToast('Project metadata saved.');
      if (onLoad) await onLoad();
      setSelected(null);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not update project.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendClientReply = async () => {
    if (!selected || !replyText.trim()) return;
    try {
      await api.sendMessage(selected.id, replyText.trim());
      setReplyText('');
      if (showToast) showToast('Message sent to client.');
      if (onLoad) await onLoad();
    } catch (err) {
      if (showToast) showToast(err.message || 'Message failed.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project record permanently?')) return;
    try {
      await api.deleteProject(id);
      if (showToast) showToast('Project deleted.');
      if (onLoad) await onLoad();
    } catch (err) {
      if (showToast) showToast(err.message || 'Delete failed.');
    }
  };

  const filtered = (orders || []).filter((p) => {
    const pDiv = (p.division || 'software').toLowerCase();
    if (divisionFilter !== 'all' && pDiv !== divisionFilter) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            DELIVERY PIPELINE // 9 STAGES
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            PROJECT MANAGEMENT ({orders.length})
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['all', 'software', 'hardware', 'creative'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDivisionFilter(d)}
              style={{
                padding: '7px 13px',
                borderRadius: 6,
                border: divisionFilter === d ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                background: divisionFilter === d ? 'rgba(255,23,79,0.16)' : '#0B0B10',
                color: divisionFilter === d ? '#fff' : '#92929B',
                textTransform: 'uppercase',
                fontFamily: 'monospace',
                fontSize: '0.7rem',
                cursor: 'pointer',
              }}
            >
              {d}
            </button>
          ))}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 6, background: '#0B0B10', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.8rem' }}
          >
            <option value="all">All Statuses</option>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((p) => (
            <div key={p.id} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                    <span style={{ padding: '3px 9px', borderRadius: 4, background: 'rgba(255,23,79,0.15)', color: '#FF174F', fontFamily: 'monospace', fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {p.division || 'software'}
                    </span>
                    {p.enquiryId && (
                      <span style={{ padding: '3px 9px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', color: '#92929B', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                        {p.enquiryId}
                      </span>
                    )}
                    <span style={{ padding: '3px 9px', borderRadius: 4, background: p.paymentStatus === 'paid' ? 'rgba(52,211,153,0.14)' : 'rgba(251,191,36,0.12)', color: p.paymentStatus === 'paid' ? '#34D399' : '#FBBF24', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                      {p.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'} • ₹{Number(p.totalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 4px', color: '#fff', fontSize: '1.12rem' }}>{p.title}</h3>
                  <div style={{ color: '#92929B', fontSize: '0.82rem' }}>
                    Client: {p.userName || p.userEmail || 'Unknown'} {p.assignedTeam ? `• Team: ${p.assignedTeam}` : ''} {p.deadline ? `• Due: ${p.deadline}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <select
                    value={p.status || 'In Progress'}
                    onChange={(e) => handleStatusChange(p.id, e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '0.8rem' }}
                  >
                    {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => openManage(p)}
                    style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.4)', background: 'rgba(255,23,79,0.12)', color: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Manage Scope &amp; Deliverables
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    aria-label="Delete project"
                    style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer', padding: 6 }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
          <FolderKanban size={30} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
          No projects match the selected filters.
        </div>
      )}

      {/* Manage Project Drawer */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.86)', display: 'grid', placeItems: 'center', padding: 20, overflowY: 'auto' }}
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
        >
          <div style={{ width: '100%', maxWidth: 620, background: '#09090D', border: '1px solid rgba(255,23,79,0.32)', borderRadius: 12, padding: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>{selected.title}</h3>
            <p style={{ margin: 0, color: '#92929B', fontSize: '0.86rem' }}>{selected.description}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>PROJECT QUOTE (INR)</label>
                <input type="number" value={priceInput} onChange={(e) => setPriceInput(e.target.value)} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>DEADLINE</label>
                <input value={deadlineInput} onChange={(e) => setDeadlineInput(e.target.value)} placeholder="e.g. 25 Jan 2027" style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>ASSIGNED TEAM MEMBER(S)</label>
              <input value={assignedTeamInput} onChange={(e) => setAssignedTeamInput(e.target.value)} placeholder="Names or roles" style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>DELIVERABLES URL (CLIENT PORTAL)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={deliveryInput} onChange={(e) => setDeliveryInput(e.target.value)} placeholder="https://drive.google.com/... or repo/build link" style={{ flex: 1, padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }} />
                {deliveryInput && (
                  <a href={deliveryInput} target="_blank" rel="noreferrer" style={{ padding: 9, borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}><ExternalLink size={15} /></a>
                )}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>INTERNAL NOTES</label>
              <textarea value={notesInput} onChange={(e) => setNotesInput(e.target.value)} rows={3} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'flex', gap: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Post a status update to client..." style={{ flex: 1, padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }} />
              <button type="button" onClick={handleSendClientReply} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '9px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: '#16161D', color: '#fff', cursor: 'pointer' }}>
                <Send size={13} /> Notify Client
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setSelected(null)} style={{ padding: '9px 16px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="button" disabled={saving} onClick={handleSaveMeta} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
