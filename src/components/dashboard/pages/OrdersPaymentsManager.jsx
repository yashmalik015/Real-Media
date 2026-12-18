import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Receipt, ShieldCheck, Clock, RefreshCw, Search, Package, XCircle,
  CheckCircle2, Save, RotateCcw, AlertTriangle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { api } from '../../../api.js';
import { formatInrFromPaise } from '../../../../shared/pricingCalculator.js';

const ORDER_STATUSES = [
  'Pending Payment',
  'Payment Failed',
  'Paid',
  'Processing',
  'In Progress',
  'Completed',
  'Cancelled',
  'Refunded',
];

const PAYMENT_STATUS_STYLE = {
  paid: { color: '#34D399', bg: 'rgba(52,211,153,0.12)', label: 'PAID & VERIFIED' },
  pending_payment: { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)', label: 'PENDING PAYMENT' },
  payment_failed: { color: '#FF7096', bg: 'rgba(255,23,79,0.14)', label: 'PAYMENT FAILED' },
  refunded: { color: '#60A5FA', bg: 'rgba(96,165,250,0.14)', label: 'REFUNDED' },
  partially_refunded: { color: '#60A5FA', bg: 'rgba(96,165,250,0.14)', label: 'PARTIAL REFUND' },
};

export function OrdersPaymentsManager({ orders = [], showToast }) {
  const [productOrders, setProductOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [gatewayCfg, setGatewayCfg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('purchases'); // 'purchases' | 'invoices' | 'orders'

  // Filters for Product Purchases
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState('');

  // Editable admin state per expanded order
  const [draftStatus, setDraftStatus] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingId, setSavingId] = useState('');
  const [refundingId, setRefundingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [poRes, invRes, cfgRes] = await Promise.all([
        api.getProductOrders().catch(() => ({ orders: [] })),
        api.getInvoices().catch(() => ({ invoices: [] })),
        api.getCheckoutConfig().catch(() => null),
      ]);
      setProductOrders(poRes?.orders || []);
      setInvoices(invRes?.invoices || []);
      setGatewayCfg(cfgRes);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load orders & invoices.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const filteredProductOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (productOrders || []).filter((o) => {
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
      if (fromDate && o.createdAt && new Date(o.createdAt) < new Date(fromDate)) return false;
      if (toDate && o.createdAt) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(o.createdAt) > end) return false;
      }
      if (q) {
        const haystack = [
          o.orderCode,
          o.id,
          o.customer?.name,
          o.customer?.email,
          o.customer?.phone,
          o.customer?.company,
          o.razorpayOrderId,
          o.razorpayPaymentId,
          ...(o.items || []).map((it) => `${it.productName} ${it.packageName}`),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [productOrders, search, paymentFilter, statusFilter, fromDate, toDate]);

  const totalEcommercePaid = useMemo(
    () =>
      (productOrders || [])
        .filter((o) => o.paymentStatus === 'paid')
        .reduce((s, o) => s + (Number(o.pricingSummary?.totalInr) || 0), 0),
    [productOrders]
  );

  const totalInvoiceRevenue = invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  const pendingProjectAmount = (orders || [])
    .filter((o) => o.paymentStatus !== 'paid' && Number(o.totalAmount) > 0)
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const toggleExpand = (ord) => {
    if (expandedOrderId === ord.id) {
      setExpandedOrderId('');
      return;
    }
    setExpandedOrderId(ord.id);
    setDraftStatus(ord.orderStatus || 'Paid');
    setDraftNotes(ord.adminNotes || '');
  };

  const handleSaveOrderAdmin = async (ord) => {
    setSavingId(ord.id);
    try {
      const res = await api.updateAdminProductOrder(ord.id, {
        orderStatus: draftStatus,
        adminNotes: draftNotes,
      });
      if (res?.order) {
        setProductOrders((prev) => prev.map((p) => (p.id === ord.id ? res.order : p)));
      }
      if (showToast) showToast(`Updated order ${ord.orderCode} (${draftStatus}).`);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not update order.');
    } finally {
      setSavingId('');
    }
  };

  const handleIssueRefund = async (ord) => {
    if (!window.confirm(`Issue a full Razorpay refund for ${ord.orderCode} (${formatInrFromPaise(ord.pricingSummary?.totalPaise)})?`)) {
      return;
    }
    setRefundingId(ord.id);
    try {
      const res = await api.refundAdminProductOrder(ord.id, { reason: 'Admin refunded via dashboard' });
      if (res?.order) {
        setProductOrders((prev) => prev.map((p) => (p.id === ord.id ? res.order : p)));
      }
      if (showToast) showToast(`Refund initiated for ${ord.orderCode}.`);
    } catch (err) {
      if (showToast) showToast(err.message || 'Refund failed.');
    } finally {
      setRefundingId('');
    }
  };

  const inputStyle = {
    padding: '8px 11px',
    borderRadius: 6,
    background: '#0A0A0E',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#fff',
    fontSize: '0.82rem',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            COMMERCE // RAZORPAY CHECKOUT &amp; VERIFIED LEDGER
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            ORDERS &amp; PAYMENTS
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[
            { id: 'purchases', label: `Product Purchases (${productOrders.length})` },
            { id: 'invoices', label: `Verified Invoices (${invoices.length})` },
            { id: 'orders', label: `Custom Project Orders (${orders.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: view === tab.id ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                background: view === tab.id ? 'rgba(255,23,79,0.15)' : '#0B0B10',
                color: '#fff',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={load}
            style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', cursor: 'pointer' }}
            aria-label="Refresh orders and invoices"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>PRODUCT CHECKOUT REVENUE</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#34D399', marginTop: 6 }}>
            ₹{totalEcommercePaid.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#92929B', marginTop: 3 }}>
            {productOrders.filter((o) => o.paymentStatus === 'paid').length} paid orders
          </div>
        </div>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>ALL VERIFIED INVOICES</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#FFFFFF', marginTop: 6 }}>
            ₹{totalInvoiceRevenue.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#FBBF24', marginTop: 3 }}>
            Project pending due: ₹{pendingProjectAmount.toLocaleString('en-IN')}
          </div>
        </div>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>RAZORPAY GATEWAY</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: gatewayCfg?.configured ? '#34D399' : '#FBBF24', marginTop: 8 }}>
            {gatewayCfg?.configured ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}
            {gatewayCfg?.configured
              ? `Connected (${(gatewayCfg.mode || 'test').toUpperCase()})`
              : 'Add RAZORPAY_KEY_ID & SECRET in .env'}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#92929B', marginTop: 4 }}>
            Webhook secret: {gatewayCfg?.webhookConfigured ? 'Configured' : 'Not set (RAZORPAY_WEBHOOK_SECRET)'}
          </div>
        </div>
      </div>

      {/* VIEW 1: PRODUCT PURCHASES */}
      {view === 'purchases' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Search & Filters */}
          <div style={{ padding: 14, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} color="#92929B" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, email, order ID..."
                style={{ ...inputStyle, width: '100%', paddingLeft: 30, boxSizing: 'border-box' }}
              />
            </div>
            <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} style={inputStyle}>
              <option value="all">All Payment States</option>
              <option value="paid">Paid &amp; Verified</option>
              <option value="pending_payment">Pending Payment</option>
              <option value="payment_failed">Payment Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={inputStyle}>
              <option value="all">All Order Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From date" style={inputStyle} />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} title="To date" style={inputStyle} />
          </div>

          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>Loading product orders...</div>
          ) : filteredProductOrders.length === 0 ? (
            <div style={{ padding: 42, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
              <Package size={30} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
              No product purchases match your current filters.
            </div>
          ) : (
            filteredProductOrders.map((ord) => {
              const pMeta = PAYMENT_STATUS_STYLE[ord.paymentStatus] || PAYMENT_STATUS_STYLE.pending_payment;
              const expanded = expandedOrderId === ord.id;
              return (
                <div
                  key={ord.id}
                  style={{
                    borderRadius: 10,
                    background: '#0C0C11',
                    border: expanded ? '1px solid rgba(255,23,79,0.45)' : '1px solid rgba(255,255,255,0.08)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    onClick={() => toggleExpand(ord)}
                    style={{
                      padding: 18,
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: '#FF174F', fontWeight: 700 }}>
                          {ord.orderCode}
                        </span>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: pMeta.bg,
                            color: pMeta.color,
                            fontFamily: 'monospace',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                          }}
                        >
                          {pMeta.label}
                        </span>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: 'rgba(255,255,255,0.06)',
                            color: '#E5E7EB',
                            fontFamily: 'monospace',
                            fontSize: '0.68rem',
                          }}
                        >
                          {ord.orderStatus}
                        </span>
                      </div>

                      <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.98rem' }}>
                        {(ord.items || []).map((i) => `${i.productName} (${i.packageName})`).join(' + ')}
                      </div>
                      <div style={{ color: '#92929B', fontSize: '0.8rem', marginTop: 3 }}>
                        {ord.customer?.name} ({ord.customer?.email} • {ord.customer?.phone}) • {new Date(ord.createdAt).toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.22rem', fontWeight: 700, color: ord.paymentStatus === 'paid' ? '#34D399' : '#fff' }}>
                          {formatInrFromPaise(ord.pricingSummary?.totalPaise, { alwaysDecimals: true })}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#92929B' }}>
                          Base {formatInrFromPaise(ord.pricingSummary?.subtotalPaise)} + GST {formatInrFromPaise(ord.pricingSummary?.taxPaise, { alwaysDecimals: true })}
                        </div>
                      </div>
                      {expanded ? <ChevronUp size={18} color="#92929B" /> : <ChevronDown size={18} color="#92929B" />}
                    </div>
                  </div>

                  {expanded && (
                    <div style={{ padding: '0 18px 18px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.82rem' }}>
                        <div style={{ padding: 12, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <div style={{ color: '#FF7096', fontFamily: 'monospace', fontSize: '0.68rem', marginBottom: 6 }}>CUSTOMER &amp; REQUIREMENTS</div>
                          <div style={{ color: '#fff', fontWeight: 600 }}>{ord.customer?.name} {ord.customer?.company ? `— ${ord.customer.company}` : ''}</div>
                          <div style={{ color: '#92929B' }}>{ord.customer?.email} | {ord.customer?.phone}</div>
                          {ord.requirements && (
                            <p style={{ margin: '8px 0 0', color: '#D4D4DC', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                              {ord.requirements}
                            </p>
                          )}
                        </div>

                        <div style={{ padding: 12, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <div style={{ color: '#FF7096', fontFamily: 'monospace', fontSize: '0.68rem', marginBottom: 6 }}>RAZORPAY PAYMENT REFERENCE</div>
                          <div style={{ color: '#D4D4DC' }}>Razorpay Order: <strong style={{ color: '#fff' }}>{ord.razorpayOrderId || '—'}</strong></div>
                          <div style={{ color: '#D4D4DC', marginTop: 4 }}>Razorpay Payment: <strong style={{ color: '#34D399' }}>{ord.razorpayPaymentId || '—'}</strong></div>
                          <div style={{ color: '#D4D4DC', marginTop: 4 }}>
                            Signature Verified: {ord.razorpaySignatureVerified ? 'Yes (HMAC-SHA256)' : 'Pending'}
                          </div>
                          {ord.failureReason && (
                            <div style={{ color: '#FF7096', marginTop: 4 }}>Failure Note: {ord.failureReason}</div>
                          )}
                        </div>
                      </div>

                      {/* Immutable Snapshot Items */}
                      <div style={{ padding: 12, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ color: '#FF7096', fontFamily: 'monospace', fontSize: '0.68rem' }}>PURCHASED PACKAGE SNAPSHOT</div>
                        {(ord.items || []).map((it, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem', color: '#D4D4DC', paddingBottom: 6, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <div>
                              <strong style={{ color: '#fff' }}>{it.productName}</strong> — {it.packageName} ({it.packageId})
                            </div>
                            <div>
                              {formatInrFromPaise(it.subtotalPaise)} + {formatInrFromPaise(it.taxPaise, { alwaysDecimals: true })} GST = <strong style={{ color: '#fff' }}>{formatInrFromPaise(it.lineTotalPaise, { alwaysDecimals: true })}</strong>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Delivery Status & Internal Notes Editor */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'end' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.68rem', color: '#92929B', fontFamily: 'monospace', marginBottom: 5 }}>
                            DELIVERY ORDER STATUS
                          </label>
                          <select value={draftStatus} onChange={(e) => setDraftStatus(e.target.value)} style={{ ...inputStyle, width: '100%' }}>
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.68rem', color: '#92929B', fontFamily: 'monospace', marginBottom: 5 }}>
                            ADMIN INTERNAL NOTES
                          </label>
                          <input
                            value={draftNotes}
                            onChange={(e) => setDraftNotes(e.target.value)}
                            placeholder="Assignee, onboarding notes, repo links..."
                            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            disabled={savingId === ord.id}
                            onClick={() => handleSaveOrderAdmin(ord)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '9px 15px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#FF174F',
                              color: '#fff',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                            }}
                          >
                            <Save size={14} /> {savingId === ord.id ? 'Saving...' : 'Save Order'}
                          </button>

                          {ord.paymentStatus === 'paid' && ord.razorpayPaymentId && (
                            <button
                              type="button"
                              disabled={refundingId === ord.id}
                              onClick={() => handleIssueRefund(ord)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '9px 14px',
                                borderRadius: 6,
                                border: '1px solid rgba(96,165,250,0.4)',
                                background: 'rgba(96,165,250,0.12)',
                                color: '#60A5FA',
                                fontWeight: 600,
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                              }}
                            >
                              <RotateCcw size={13} /> {refundingId === ord.id ? 'Refunding...' : 'Refund Payment'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: VERIFIED INVOICES */}
      {view === 'invoices' && (
        loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#92929B' }}>Loading invoices...</div>
        ) : invoices.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {invoices.map((inv) => (
              <div key={inv.id} style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F' }}>{inv.invoiceNumber}</span>
                    <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#34D399' }}>PAID &amp; VERIFIED</span>
                  </div>
                  <div style={{ color: '#fff', fontWeight: 600 }}>{inv.title}</div>
                  <div style={{ color: '#92929B', fontSize: '0.8rem' }}>
                    {inv.clientName} ({inv.clientEmail}) • Payment Ref: {inv.paymentId || '—'} • {new Date(inv.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#34D399' }}>
                  ₹{Number(inv.amount || 0).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
            <Receipt size={30} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
            No verified invoices logged yet.
          </div>
        )
      )}

      {/* VIEW 3: CUSTOM PROJECT ORDERS */}
      {view === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {orders.map((o) => (
            <div key={o.id} style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <div style={{ color: '#fff', fontWeight: 600 }}>{o.title}</div>
                <div style={{ color: '#92929B', fontSize: '0.8rem' }}>
                  {o.userName || o.userEmail} • Status: {o.status} • {o.division || 'software'}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: o.paymentStatus === 'paid' ? '#34D399' : '#FBBF24', fontFamily: 'monospace', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  {o.paymentStatus === 'paid' ? <CheckCircle2 size={14} /> : o.paymentStatus === 'failed' ? <XCircle size={14} /> : <Clock size={14} />}
                  {o.paymentStatus === 'paid' ? 'VERIFIED PAID' : 'PENDING PAYMENT'}
                </span>
                <strong style={{ color: '#fff', fontSize: '1.05rem' }}>
                  ₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
