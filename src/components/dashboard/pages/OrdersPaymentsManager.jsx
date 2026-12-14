import { useEffect, useState } from 'react';
import { Receipt, ShieldCheck, Clock, RefreshCw } from 'lucide-react';
import { api } from '../../../api.js';

export function OrdersPaymentsManager({ orders = [], showToast }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('invoices'); // 'invoices' | 'orders'

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getInvoices();
      setInvoices(res?.invoices || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load invoices.');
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

  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  const pendingAmount = (orders || [])
    .filter((o) => o.paymentStatus !== 'paid' && Number(o.totalAmount) > 0)
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            FINANCE // RAZORPAY SERVER-VERIFIED LEDGER
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            ORDERS &amp; PAYMENTS
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => setView('invoices')}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              border: view === 'invoices' ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
              background: view === 'invoices' ? 'rgba(255,23,79,0.15)' : '#0B0B10',
              color: '#fff',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            Verified Invoices ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setView('orders')}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              border: view === 'orders' ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
              background: view === 'orders' ? 'rgba(255,23,79,0.15)' : '#0B0B10',
              color: '#fff',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            All Project Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={load}
            style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', cursor: 'pointer' }}
            aria-label="Refresh invoices"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>VERIFIED COLLECTED REVENUE</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#34D399', marginTop: 6 }}>
            ₹{totalRevenue.toLocaleString('en-IN')}
          </div>
        </div>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>PENDING CLIENT PAYMENTS</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#FBBF24', marginTop: 6 }}>
            ₹{pendingAmount.toLocaleString('en-IN')}
          </div>
        </div>
        <div style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#92929B' }}>SECURITY POLICY</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: '#E5E7EB', marginTop: 8 }}>
            <ShieldCheck size={16} color="#34D399" /> HMAC-SHA256 Signature Verified
          </div>
        </div>
      </div>

      {view === 'invoices' ? (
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
      ) : (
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
                  {o.paymentStatus === 'paid' ? <ShieldCheck size={14} /> : <Clock size={14} />}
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
