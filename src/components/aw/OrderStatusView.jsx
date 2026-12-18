import { useEffect, useState } from 'react';
import {
  CheckCircle2, XCircle, ArrowRight, ArrowLeft, ShieldCheck,
  RefreshCw, Receipt, Clock, AlertTriangle,
} from 'lucide-react';
import { api } from '../../api.js';
import { formatInrFromPaise } from '../../../shared/pricingCalculator.js';
import { loadRazorpaySdk, readOrderReceiptCache, saveOrderReceiptCache } from '../../utils/commerceHelpers.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

export function OrderConfirmationCard({
  order,
  accessToken = '',
  user = null,
  onViewMyOrder,
  onRetryPayment,
  onContinueBrowsing,
  retrying = false,
  errorMsg = '',
}) {
  if (!order) return null;
  const isPaid = order.paymentStatus === 'paid';
  const summary = order.pricingSummary || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ textAlign: 'center', padding: '10px 6px 4px' }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            margin: '0 auto 12px',
            display: 'grid',
            placeItems: 'center',
            background: isPaid ? 'rgba(52, 211, 153, 0.14)' : 'rgba(255, 23, 79, 0.14)',
            border: isPaid ? '1px solid rgba(52, 211, 153, 0.45)' : '1px solid rgba(255, 23, 79, 0.45)',
            color: isPaid ? '#34D399' : '#FF174F',
          }}
        >
          {isPaid ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
        </div>

        <div
          style={{
            fontFamily: 'var(--aw-font-mono, monospace)',
            fontSize: '0.72rem',
            letterSpacing: '0.14em',
            color: isPaid ? '#34D399' : '#FF7096',
            marginBottom: 6,
          }}
        >
          {isPaid ? `VERIFIED PURCHASE // ${order.orderCode}` : `PAYMENT NOT COMPLETED // ${order.orderCode}`}
        </div>

        <h3 style={{ margin: '0 0 8px', fontSize: '1.65rem', fontFamily: 'var(--aw-font-display, sans-serif)', color: '#fff', letterSpacing: '0.04em' }}>
          {isPaid ? 'PAYMENT SUCCESSFUL' : 'PAYMENT NOT COMPLETED'}
        </h3>

        <p style={{ margin: '0 auto', maxWidth: 500, color: '#92929B', fontSize: '0.88rem', lineHeight: 1.55 }}>
          {isPaid
            ? 'Your purchase has been verified by Assets Weber and queued for engineering delivery.'
            : (errorMsg || order.failureReason || 'Payment was cancelled or declined before completion. You can safely retry using the button below without creating duplicate orders.')}
        </p>
      </div>

      {/* Receipt / Breakdown Box */}
      <div
        style={{
          padding: 18,
          borderRadius: 8,
          background: '#0C0C11',
          border: isPaid ? '1px solid rgba(52, 211, 153, 0.25)' : '1px solid rgba(255, 23, 79, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10, fontSize: '0.8rem' }}>
          <div>
            <div style={{ color: '#92929B', fontSize: '0.7rem', fontFamily: 'monospace' }}>ORDER ID</div>
            <div style={{ color: '#fff', fontWeight: 700, marginTop: 2 }}>{order.orderCode}</div>
          </div>
          <div>
            <div style={{ color: '#92929B', fontSize: '0.7rem', fontFamily: 'monospace' }}>PAYMENT ID</div>
            <div style={{ color: '#fff', fontWeight: 600, marginTop: 2, wordBreak: 'break-all' }}>
              {order.razorpayPaymentId || 'Not captured yet'}
            </div>
          </div>
          <div>
            <div style={{ color: '#92929B', fontSize: '0.7rem', fontFamily: 'monospace' }}>DATE &amp; TIME</div>
            <div style={{ color: '#fff', marginTop: 2 }}>
              {order.paidAt || order.updatedAt || order.createdAt
                ? new Date(order.paidAt || order.updatedAt || order.createdAt).toLocaleString('en-IN')
                : 'Pending'}
            </div>
          </div>
          <div>
            <div style={{ color: '#92929B', fontSize: '0.7rem', fontFamily: 'monospace' }}>ORDER STATUS</div>
            <div style={{ color: isPaid ? '#34D399' : '#FBBF24', fontWeight: 700, marginTop: 2 }}>
              {order.orderStatus}
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(order.items || []).map((item, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: '0.84rem' }}>
              <div>
                <div style={{ color: '#fff', fontWeight: 600 }}>{item.productName}</div>
                <div style={{ color: '#FF7096', fontSize: '0.74rem' }}>{item.packageName} Tier</div>
              </div>
              <div style={{ textAlign: 'right', color: '#E5E7EB' }}>
                <div>{formatInrFromPaise(item.subtotalPaise)}</div>
                <div style={{ fontSize: '0.72rem', color: '#92929B' }}>
                  + {formatInrFromPaise(item.taxPaise, { alwaysDecimals: true })} GST ({item.taxRatePercent || 0}%)
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92929B' }}>
            <span>Subtotal</span>
            <span>{formatInrFromPaise(summary.subtotalPaise, { alwaysDecimals: true })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92929B' }}>
            <span>GST</span>
            <span>{formatInrFromPaise(summary.taxPaise, { alwaysDecimals: true })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fff', fontWeight: 700, fontSize: '1.05rem', marginTop: 4 }}>
            <span>{isPaid ? 'Amount Paid' : 'Total Payable'}</span>
            <span style={{ color: isPaid ? '#34D399' : '#fff' }}>
              {formatInrFromPaise(summary.totalPaise, { alwaysDecimals: true })}
            </span>
          </div>
        </div>
      </div>

      {isPaid && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 8,
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '0.82rem',
            color: '#C4C4CE',
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>Next Steps:</strong>
          Our engineering lead has received your order snapshot and will contact{' '}
          <span style={{ color: '#fff' }}>{order.customer?.email}</span> /{' '}
          <span style={{ color: '#fff' }}>{order.customer?.phone}</span> to begin architecture kickoff.
          {!user && accessToken && ' Save or bookmark your View My Order link for guest status tracking.'}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
        {!isPaid && onRetryPayment && (
          <button
            type="button"
            disabled={retrying}
            onClick={onRetryPayment}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '11px 20px',
              borderRadius: 6,
              border: 'none',
              background: 'linear-gradient(135deg, #FF174F, #B90E36)',
              color: '#fff',
              fontFamily: 'var(--aw-font-mono, monospace)',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: retrying ? 'wait' : 'pointer',
            }}
          >
            <RefreshCw size={14} /> {retrying ? 'OPENING CHECKOUT...' : 'RETRY SECURE PAYMENT'}
          </button>
        )}

        {onViewMyOrder && (
          <button
            type="button"
            onClick={onViewMyOrder}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '11px 18px',
              borderRadius: 6,
              border: isPaid ? 'none' : '1px solid rgba(255,255,255,0.16)',
              background: isPaid ? '#FF174F' : '#111116',
              color: '#fff',
              fontFamily: 'var(--aw-font-mono, monospace)',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Receipt size={14} /> VIEW MY ORDER <ArrowRight size={14} />
          </button>
        )}

        {onContinueBrowsing && (
          <button
            type="button"
            onClick={onContinueBrowsing}
            style={{
              padding: '11px 16px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.16)',
              background: 'transparent',
              color: '#fff',
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Continue Browsing
          </button>
        )}
      </div>
    </div>
  );
}

export function OrderStatusPage({ user = null, showToast, onNavigate }) {
  const [order, setOrder] = useState(null);
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retrying, setRetrying] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      const pathOrderId = pathParts[0] === 'orders' && pathParts[1] ? decodeURIComponent(pathParts[1]) : '';
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token') || '';
      const cached = readOrderReceiptCache(pathOrderId);
      const resolvedId = pathOrderId || cached?.order?.id || '';
      const resolvedToken = urlToken || cached?.accessToken || '';
      setAccessToken(resolvedToken);

      if (!resolvedId) {
        if (user) {
          const listRes = await api.getProductOrders();
          const first = (listRes?.orders || [])[0] || null;
          if (first) {
            setOrder(first);
            setLoading(false);
            return;
          }
        }
        setError('No order reference found. Check your confirmation email or sign in to view your purchases.');
        setLoading(false);
        return;
      }

      const res = await api.getProductOrderById(resolvedId, resolvedToken);
      if (res?.order) {
        setOrder(res.order);
        saveOrderReceiptCache(res.order, resolvedToken);
      }
    } catch (err) {
      setError(err.message || 'Unable to load this order. Ensure you have a valid order access link or matching account.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadOrder();
    }, 0);
    return () => clearTimeout(t);
  }, [user?.id]);

  const handleRetryPayment = async () => {
    if (!order) return;
    setRetrying(true);
    setError('');
    try {
      const loaded = await loadRazorpaySdk();
      if (!loaded) throw new Error('Could not load Razorpay Checkout SDK.');
      const res = await api.createCheckoutOrder({
        retryOrderId: order.id,
        orderToken: accessToken,
        items: order.items.map((it) => ({
          productId: it.productId,
          packageId: it.packageId,
          requirements: it.requirements || '',
        })),
        customer: order.customer,
        requirements: order.requirements || '',
      });
      const rzpOrder = res.razorpayOrder;
      const nextToken = res.accessToken || accessToken;
      if (nextToken) setAccessToken(nextToken);
      if (res.order) saveOrderReceiptCache(res.order, nextToken);

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: String(rzpOrder.amount),
        currency: rzpOrder.currency || 'INR',
        name: 'Assets Weber',
        description: `${order.orderCode} (${order.items.map((i) => i.productName).join(', ')})`.slice(0, 200),
        order_id: rzpOrder.id,
        prefill: {
          name: order.customer?.name,
          email: order.customer?.email,
          contact: order.customer?.phone,
        },
        theme: { color: '#FF174F' },
        handler: async (response) => {
          try {
            const verRes = await api.verifyCheckoutPayment({
              orderId: res.order?.id || order.id,
              orderToken: nextToken,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verRes?.order) {
              setOrder(verRes.order);
              saveOrderReceiptCache(verRes.order, verRes.accessToken || nextToken);
            }
            if (showToast) showToast('Payment verified and order confirmed!');
          } catch (vErr) {
            setError(vErr.message || 'Server signature verification failed.');
            await loadOrder();
          } finally {
            setRetrying(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await api.reportCheckoutFailure({
              orderId: res.order?.id || order.id,
              razorpay_order_id: rzpOrder.id,
              orderToken: nextToken,
              reason: 'Checkout dismissed by customer',
            }).catch(() => {});
            setRetrying(false);
            await loadOrder();
          },
        },
      });
      rzp.on('payment.failed', async (failEvt) => {
        const desc = failEvt?.error?.description || 'Payment declined by Razorpay';
        await api.reportCheckoutFailure({
          orderId: res.order?.id || order.id,
          razorpay_order_id: rzpOrder.id,
          razorpay_payment_id: failEvt?.error?.metadata?.payment_id || '',
          orderToken: nextToken,
          reason: desc,
        }).catch(() => {});
        setError(desc);
        setRetrying(false);
        await loadOrder();
      });
      rzp.open();
    } catch (err) {
      setError(err.message || 'Could not initiate payment retry.');
      setRetrying(false);
    }
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '85dvh', paddingTop: 140, paddingBottom: 90 }}>
      <div className="aw-container" style={{ maxWidth: 760 }}>
        <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            onClick={() => onNavigate('software-technology', '/software-technology')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'none',
              border: 'none',
              color: '#92929B',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.75rem',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <ArrowLeft size={14} /> BACK TO MARKETPLACE
          </button>
          <TechnicalTag tone="red">ORDER TRACKING // RAZORPAY VERIFIED</TechnicalTag>
        </div>

        <ArchitecturalCard style={{ padding: 28 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#92929B', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Clock size={16} /> Loading order details...
            </div>
          ) : error && !order ? (
            <div style={{ padding: 28, textAlign: 'center' }}>
              <AlertTriangle size={28} color="#FF174F" style={{ margin: '0 auto 10px' }} />
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.1rem', marginBottom: 6 }}>Order Access Restricted or Not Found</div>
              <p style={{ color: '#92929B', fontSize: '0.88rem', marginBottom: 20 }}>{error}</p>
              <MagneticButton variant="primary" onClick={() => onNavigate('software-technology', '/software-technology')}>
                <span>EXPLORE SOFTWARE MARKETPLACE</span>
                <ArrowRight size={14} />
              </MagneticButton>
            </div>
          ) : (
            <OrderConfirmationCard
              order={order}
              accessToken={accessToken}
              user={user}
              retrying={retrying}
              errorMsg={error}
              onRetryPayment={handleRetryPayment}
              onViewMyOrder={user ? () => onNavigate('client-portal', '/client-portal') : undefined}
              onContinueBrowsing={() => onNavigate('software-technology', '/software-technology')}
            />
          )}
        </ArchitecturalCard>

        <div style={{ marginTop: 16, textAlign: 'center', color: '#92929B', fontSize: '0.76rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} color="#34D399" />
          Protected by Assets Weber HMAC-SHA256 verification and tokenized order privacy.
        </div>
      </div>
    </div>
  );
}
