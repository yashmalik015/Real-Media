import { useEffect, useState } from 'react';
import {
  FileSpreadsheet, FolderPlus, Paperclip, Trash2, CheckCircle2, X, ExternalLink, Plus,
} from 'lucide-react';
import { api, mediaUrl } from '../../../api.js';

const ENQUIRY_STATUSES = [
  'New Enquiry',
  'Under Review',
  'Quotation Prepared',
  'Awaiting Approval',
  'Approved',
  'Converted to Project',
  'Closed',
];

export function EnquiriesQuotationsManager({ showToast, onRefreshAll }) {
  const [enquiries, setEnquiries] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  // Quotation Builder modal state
  const [quoteModalEnquiry, setQuoteModalEnquiry] = useState(null);
  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteTimeline, setQuoteTimeline] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [lineItems, setLineItems] = useState([{ label: 'Engineering & Implementation', amount: 0 }]);
  const [savingQuote, setSavingQuote] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [enqRes, qRes] = await Promise.all([
        api.getEnquiries(),
        api.getQuotations().catch(() => ({ quotations: [] })),
      ]);
      setEnquiries(Array.isArray(enqRes) ? enqRes : enqRes?.enquiries || []);
      setQuotations(qRes?.quotations || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load enquiries.');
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

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await api.updateEnquiry(id, { status: nextStatus });
      if (showToast) showToast(`Enquiry status updated to "${nextStatus}".`);
      await load();
    } catch (err) {
      if (showToast) showToast(err.message || 'Status update failed.');
    }
  };

  const handleConvertToProject = async (enq) => {
    try {
      await api.updateEnquiry(enq.id, { convertToProject: true, status: 'Approved' });
      if (showToast) showToast(`Enquiry ${enq.enquiryCode || enq.id} converted to an active Project.`);
      await load();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not convert enquiry.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this enquiry?')) return;
    try {
      await api.deleteEnquiry(id);
      if (showToast) showToast('Enquiry deleted.');
      await load();
    } catch (err) {
      if (showToast) showToast(err.message || 'Delete failed.');
    }
  };

  const openQuoteBuilder = (enq) => {
    setQuoteModalEnquiry(enq);
    setQuoteTitle(`${enq.title} — Custom Quotation`);
    setQuoteTimeline(enq.timeline || '4–6 Weeks');
    setQuoteNotes('');
    setLineItems([{ label: `${(enq.division || 'Software').toUpperCase()} Engineering Scope`, amount: 0 }]);
  };

  const handleCreateQuotation = async (e) => {
    e.preventDefault();
    if (!quoteModalEnquiry) return;
    setSavingQuote(true);
    try {
      const cleaned = lineItems
        .map((li) => ({ label: li.label.trim(), amount: Number(li.amount) || 0 }))
        .filter((li) => li.label);
      const totalAmount = cleaned.reduce((s, li) => s + li.amount, 0);
      await api.createQuotation({
        enquiryId: quoteModalEnquiry.id,
        clientUserId: quoteModalEnquiry.userId || null,
        clientEmail: quoteModalEnquiry.email,
        clientName: quoteModalEnquiry.clientName,
        division: quoteModalEnquiry.division || 'software',
        title: quoteTitle.trim(),
        lineItems: cleaned,
        totalAmount,
        timeline: quoteTimeline.trim(),
        notes: quoteNotes.trim(),
        status: 'sent',
      });
      if (showToast) showToast('Tailored quotation created and sent to Client Portal!');
      setQuoteModalEnquiry(null);
      await load();
    } catch (err) {
      if (showToast) showToast(err.message || 'Quotation creation failed.');
    } finally {
      setSavingQuote(false);
    }
  };

  const filtered = enquiries.filter((e) => divisionFilter === 'all' || (e.division || 'software') === divisionFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            UNIFIED ENQUIRY ENGINE // SOFTWARE · HARDWARE · CREATIVE
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            ENQUIRIES ({enquiries.length}) &amp; QUOTATIONS ({quotations.length})
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['all', 'software', 'hardware', 'creative', 'general'].map((d) => (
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
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>Loading enquiries...</div>
      ) : filtered.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map((enq) => (
            <div key={enq.id} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <span style={{ padding: '3px 9px', borderRadius: 4, background: 'rgba(255,23,79,0.15)', color: '#FF174F', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                      {enq.enquiryCode || enq.id}
                    </span>
                    <span style={{ padding: '3px 9px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', color: '#E5E7EB', fontFamily: 'monospace', fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {enq.division || 'software'}
                    </span>
                    <span style={{ padding: '3px 9px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', color: '#92929B', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                      {enq.projectType}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 4px', color: '#fff', fontSize: '1.15rem' }}>{enq.title}</h3>
                  <div style={{ color: '#92929B', fontSize: '0.82rem', marginBottom: 8 }}>
                    {enq.clientName} ({enq.email}) {enq.company ? `• ${enq.company}` : ''} {enq.phone ? `• ${enq.phone}` : ''}
                  </div>
                  <p style={{ margin: 0, color: '#D4D4DC', fontSize: '0.88rem', lineHeight: 1.55 }}>{enq.description}</p>

                  {enq.specs && (
                    <div style={{ marginTop: 8, fontSize: '0.82rem', color: '#92929B' }}>
                      <strong>Specs:</strong> {enq.specs}
                    </div>
                  )}
                  {Array.isArray(enq.attachments) && enq.attachments.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      {enq.attachments.map((att, idx) => (
                        <a
                          key={idx}
                          href={mediaUrl(att.url)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', color: '#FF174F', textDecoration: 'none' }}
                        >
                          <Paperclip size={12} /> {att.name || `Attachment ${idx + 1}`} <ExternalLink size={11} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 }}>
                  <select
                    value={enq.status || 'New Enquiry'}
                    onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '0.82rem' }}
                  >
                    {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>

                  <button
                    type="button"
                    onClick={() => openQuoteBuilder(enq)}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    <FileSpreadsheet size={14} /> Prepare Quotation
                  </button>

                  {!enq.convertedProjectId ? (
                    <button
                      type="button"
                      onClick={() => handleConvertToProject(enq)}
                      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 12px', borderRadius: 6, border: '1px solid rgba(52,211,153,0.4)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      <FolderPlus size={14} /> Convert to Project
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: '#34D399', fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle2 size={13} /> Converted ({enq.convertedProjectId.slice(0, 8)})
                    </span>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setSelectedEnquiry(enq)}
                      style={{ background: 'none', border: 'none', color: '#92929B', fontSize: '0.76rem', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                    >
                      Full Brief Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(enq.id)}
                      aria-label="Delete enquiry"
                      style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
          No custom project enquiries match this division filter.
        </div>
      )}

      {/* Quotation Builder Modal */}
      {quoteModalEnquiry && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.86)', display: 'grid', placeItems: 'center', padding: 20, overflowY: 'auto' }}
          onClick={(e) => { if (e.target === e.currentTarget) setQuoteModalEnquiry(null); }}
        >
          <form
            onSubmit={handleCreateQuotation}
            style={{ width: '100%', maxWidth: 640, background: '#09090D', border: '1px solid rgba(255,23,79,0.35)', borderRadius: 12, padding: 26, display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.7rem', color: '#FF174F' }}>PREPARE TAILORED QUOTATION</div>
                <h3 style={{ margin: '4px 0 0', color: '#fff' }}>{quoteModalEnquiry.enquiryCode || quoteModalEnquiry.title}</h3>
              </div>
              <button type="button" onClick={() => setQuoteModalEnquiry(null)} style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 8, cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 5, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>QUOTATION TITLE</label>
              <input value={quoteTitle} onChange={(e) => setQuoteTitle(e.target.value)} required style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>LINE ITEMS (INR)</label>
                <button
                  type="button"
                  onClick={() => setLineItems((prev) => [...prev, { label: '', amount: 0 }])}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: '#FF174F', fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  <Plus size={13} /> Add Line
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {lineItems.map((li, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={li.label}
                      onChange={(e) => setLineItems((prev) => prev.map((r, i) => i === idx ? { ...r, label: e.target.value } : r))}
                      placeholder="Deliverable or phase name"
                      style={{ flex: 1, padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
                    />
                    <input
                      type="number"
                      value={li.amount}
                      onChange={(e) => setLineItems((prev) => prev.map((r, i) => i === idx ? { ...r, amount: e.target.value } : r))}
                      placeholder="Amount"
                      style={{ width: 130, padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>DELIVERY TIMELINE</label>
                <input value={quoteTimeline} onChange={(e) => setQuoteTimeline(e.target.value)} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>TOTAL QUOTE</label>
                <div style={{ padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,23,79,0.35)', color: '#FF174F', fontWeight: 700 }}>
                  ₹{lineItems.reduce((s, li) => s + (Number(li.amount) || 0), 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 5, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>TERMS &amp; ENGINEERING NOTES</label>
              <textarea value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} rows={3} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <button
              type="submit"
              disabled={savingQuote}
              style={{ padding: '11px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {savingQuote ? 'Sending Quotation...' : 'Send Quotation to Client Portal'}
            </button>
          </form>
        </div>
      )}

      {/* Full Enquiry Inspection Modal */}
      {selectedEnquiry && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.86)', display: 'grid', placeItems: 'center', padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedEnquiry(null); }}
        >
          <div style={{ width: '100%', maxWidth: 620, background: '#09090D', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 12, padding: 26 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <h3 style={{ margin: 0, color: '#fff' }}>{selectedEnquiry.enquiryCode} — {selectedEnquiry.title}</h3>
              <button type="button" onClick={() => setSelectedEnquiry(null)} style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 6, cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: '#D4D4DC', fontSize: '0.88rem' }}>
              <div><strong>Division:</strong> {selectedEnquiry.division} ({selectedEnquiry.projectType})</div>
              <div><strong>Client:</strong> {selectedEnquiry.clientName} • {selectedEnquiry.email} {selectedEnquiry.phone ? `• ${selectedEnquiry.phone}` : ''}</div>
              <div><strong>Description:</strong> {selectedEnquiry.description}</div>
              {selectedEnquiry.intendedApplication && <div><strong>Intended Application:</strong> {selectedEnquiry.intendedApplication}</div>}
              {selectedEnquiry.specs && <div><strong>Specs:</strong> {selectedEnquiry.specs}</div>}
              {selectedEnquiry.preferredTech && <div><strong>Preferred Tech:</strong> {selectedEnquiry.preferredTech}</div>}
              {Array.isArray(selectedEnquiry.features) && selectedEnquiry.features.length > 0 && (
                <div><strong>Features:</strong> {selectedEnquiry.features.join(', ')}</div>
              )}
              {Array.isArray(selectedEnquiry.components) && selectedEnquiry.components.length > 0 && (
                <div><strong>Components:</strong> {selectedEnquiry.components.join(', ')}</div>
              )}
              {selectedEnquiry.budget && <div><strong>Budget:</strong> {selectedEnquiry.budget}</div>}
              {selectedEnquiry.timeline && <div><strong>Timeline:</strong> {selectedEnquiry.timeline}</div>}
              {selectedEnquiry.additionalNotes && <div><strong>Additional Notes:</strong> {selectedEnquiry.additionalNotes}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
