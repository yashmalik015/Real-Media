import { useEffect, useMemo, useState } from 'react';
import {
  X, Sparkles, CheckCircle2, ShieldCheck, Layers, ShoppingBag, CreditCard,
  ArrowRight, MessageSquareQuote, Lock,
} from 'lucide-react';
import { api } from '../../api.js';
import {
  calculateCartTotals,
  calculateProductLinePricing,
  normalizePackages,
} from '../../../shared/pricingCalculator.js';
import { loadRazorpaySdk, saveOrderReceiptCache, useCart } from '../../utils/commerceHelpers.js';
import { OrderConfirmationCard } from './OrderStatusView.jsx';

export function ProductEnquiryModal({
  open = true,
  product = null,
  selectedPackage = '',
  cartItems = null, // When non-empty array passed, opens in Cart Multi-Item Checkout mode
  initialMode = 'purchase', // 'purchase' | 'enquiry'
  user = null,
  onSelectPackage, // Sync selected package ID back to parent page
  onClose,
  onOpenPortal,
  onViewOrder,
  showToast,
}) {
  const cart = useCart();
  const isCartMode = Array.isArray(cartItems) && cartItems.length > 0;

  const [modeOverride, setModeOverride] = useState(null); // null -> use initialMode
  const mode = modeOverride || initialMode;
  const setMode = setModeOverride;
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [company, setCompany] = useState('');
  const [packageOverrideId, setPackageOverrideId] = useState('');
  const [budget, setBudget] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [error, setError] = useState('');
  const [addedToCartDone, setAddedToCartDone] = useState(false);
  const [enquirySubmitted, setEnquirySubmitted] = useState(null);
  const [orderResult, setOrderResult] = useState(null);
  const [orderAccessToken, setOrderAccessToken] = useState('');

  const activePackages = useMemo(
    () => (!isCartMode && product ? normalizePackages(product, { includeInactive: false }) : []),
    [isCartMode, product]
  );

  // Derive selected package declaratively without synchronous setState inside effects
  const packageChoice = useMemo(() => {
    if (isCartMode || !product || activePackages.length === 0) return '';
    if (packageOverrideId) {
      const m = activePackages.find((pk) => pk.id === packageOverrideId || pk.name.toLowerCase() === packageOverrideId.toLowerCase());
      if (m) return m.id;
    }
    const propDesired = typeof selectedPackage === 'object' && selectedPackage
      ? (selectedPackage.id || selectedPackage.name || '')
      : String(selectedPackage || '');
    if (propDesired) {
      const m = activePackages.find((pk) => pk.id === propDesired || pk.name.toLowerCase() === propDesired.toLowerCase());
      if (m) return m.id;
    }
    return activePackages[0].id;
  }, [isCartMode, product, activePackages, packageOverrideId, selectedPackage]);

  // Reset transient modal state asynchronously on open / target change
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => {
      setModeOverride(null);
      setPackageOverrideId('');
      setError('');
      setOrderResult(null);
      setEnquirySubmitted(null);
      setAddedToCartDone(false);
      setProcessingStatus('');
      if (user) {
        setName((prev) => prev || user.name || '');
        setEmail((prev) => prev || user.email || '');
        setPhone((prev) => prev || user.phone || '');
      }
    }, 0);
    return () => clearTimeout(t);
  }, [open, product?.id, isCartMode, initialMode, user]);

  const singleLinePricing = useMemo(() => {
    if (isCartMode || !product) return null;
    return calculateProductLinePricing(product, packageChoice, 1);
  }, [isCartMode, product, packageChoice]);

  const checkoutSummary = useMemo(() => {
    if (isCartMode) {
      return calculateCartTotals(
        cartItems.map((it) => ({
          isPurchasable: true,
          subtotalPaise: it.subtotalPaise,
          taxPaise: it.taxPaise,
          totalPaise: it.lineTotalPaise,
        }))
      );
    }
    if (!singleLinePricing || !singleLinePricing.isPurchasable) {
      return null;
    }
    return calculateCartTotals([singleLinePricing]);
  }, [isCartMode, cartItems, singleLinePricing]);

  if (!open || (!product && !isCartMode)) return null;

  const effectivePurchasable = isCartMode ? Boolean(checkoutSummary?.totalPaise >= 100) : Boolean(singleLinePricing?.isPurchasable);

  const handleSelectPackage = (pk) => {
    setPackageOverrideId(pk.id);
    setAddedToCartDone(false);
    setError('');
    if (onSelectPackage) onSelectPackage(pk);
  };

  const handleAddToCart = () => {
    if (!cart || !product || !singleLinePricing?.isPurchasable) return;
    const res = cart.addToCart({
      product,
      packageId: singleLinePricing.packageId,
      packageName: singleLinePricing.packageName,
      requirements: requirements.trim(),
    });
    if (res.added || res.duplicate) {
      setAddedToCartDone(true);
    }
  };

  const startRazorpayCheckout = async (retryOrderId = '') => {
    setError('');
    if (!name.trim() || !email.trim() || phone.replace(/\D/g, '').length < 7) {
      setError('Please enter your full name, valid email address, and phone / WhatsApp number.');
      return;
    }
    if (!isCartMode && product?.requireRequirements && !requirements.trim()) {
      setError('This solution requires your brief project requirements before checkout.');
      return;
    }

    setSubmitting(true);
    setProcessingStatus('Validating database pricing & creating secure order...');

    try {
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection and retry.');
      }

      const payloadItems = isCartMode
        ? cartItems.map((it) => ({
            productId: it.productId,
            packageId: it.packageId,
            requirements: it.requirements || requirements.trim(),
          }))
        : [
            {
              productId: product.id,
              packageId: singleLinePricing?.packageId || '',
              requirements: requirements.trim(),
            },
          ];

      const createRes = await api.createCheckoutOrder({
        retryOrderId: retryOrderId || undefined,
        orderToken: orderAccessToken || undefined,
        items: payloadItems,
        customer: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: company.trim(),
        },
        requirements: requirements.trim(),
      });

      const createdOrder = createRes.order;
      const token = createRes.accessToken || '';
      const rzpOrder = createRes.razorpayOrder;
      setOrderAccessToken(token);
      saveOrderReceiptCache(createdOrder, token);

      setProcessingStatus('Waiting for payment in Razorpay Checkout...');

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: String(rzpOrder.amount),
        currency: rzpOrder.currency || 'INR',
        name: 'Assets Weber',
        description: isCartMode
          ? `Order ${createdOrder.orderCode} (${cartItems.length} Solutions)`
          : `${product.name} — ${singleLinePricing?.packageName || 'Standard'} Package`,
        order_id: rzpOrder.id,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        notes: {
          orderCode: createdOrder.orderCode,
        },
        theme: { color: '#FF174F' },
        handler: async (response) => {
          setProcessingStatus('Verifying payment signature with server...');
          try {
            const verRes = await api.verifyCheckoutPayment({
              orderId: createdOrder.id,
              orderToken: token,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            const verifiedOrder = verRes?.order || createdOrder;
            const finalToken = verRes?.accessToken || token;
            setOrderAccessToken(finalToken);
            saveOrderReceiptCache(verifiedOrder, finalToken);
            if (isCartMode && cart) {
              cart.clearCart();
            }
            setOrderResult(verifiedOrder);
            if (showToast) showToast(`Payment confirmed (${verifiedOrder.orderCode})!`);
          } catch (verErr) {
            setError(verErr.message || 'Server signature verification failed.');
            const latest = await api.getProductOrderById(createdOrder.id, token).catch(() => null);
            setOrderResult(latest?.order || { ...createdOrder, paymentStatus: 'payment_failed', orderStatus: 'Payment Failed' });
          } finally {
            setSubmitting(false);
            setProcessingStatus('');
          }
        },
        modal: {
          ondismiss: async () => {
            await api.reportCheckoutFailure({
              orderId: createdOrder.id,
              razorpay_order_id: rzpOrder.id,
              orderToken: token,
              reason: 'Payment window closed by customer',
            }).catch(() => {});
            const latest = await api.getProductOrderById(createdOrder.id, token).catch(() => null);
            setOrderResult(
              latest?.order || {
                ...createdOrder,
                paymentStatus: 'payment_failed',
                orderStatus: 'Payment Failed',
                failureReason: 'Checkout window was closed before completing payment.',
              }
            );
            setSubmitting(false);
            setProcessingStatus('');
          },
        },
      });

      rzp.on('payment.failed', async (failEvt) => {
        const desc = failEvt?.error?.description || 'Payment failed or was declined.';
        await api.reportCheckoutFailure({
          orderId: createdOrder.id,
          razorpay_order_id: rzpOrder.id,
          razorpay_payment_id: failEvt?.error?.metadata?.payment_id || '',
          orderToken: token,
          reason: desc,
        }).catch(() => {});
        const latest = await api.getProductOrderById(createdOrder.id, token).catch(() => null);
        setError(desc);
        setOrderResult(
          latest?.order || {
            ...createdOrder,
            paymentStatus: 'payment_failed',
            orderStatus: 'Payment Failed',
            failureReason: desc,
          }
        );
        setSubmitting(false);
        setProcessingStatus('');
      });

      rzp.open();
    } catch (err) {
      setError(err.message || 'Could not start Razorpay checkout.');
      setSubmitting(false);
      setProcessingStatus('');
    }
  };

  const handleSubmitCustomQuotation = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError('Please enter your name, email address, and phone number.');
      return;
    }
    if (!requirements.trim()) {
      setError('Please describe your requirements so our team can prepare an accurate quotation.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('division', product?.division || 'software');
      fd.append('enquirySource', 'software_catalogue');
      fd.append('projectType', product?.category || 'Custom Software Project');
      if (product?.id) fd.append('productId', product.id);
      if (product?.name) fd.append('productName', product.name);
      if (product?.slug) fd.append('productSlug', product.slug);
      fd.append('name', name.trim());
      fd.append('clientName', name.trim());
      fd.append('email', email.trim());
      fd.append('phone', phone.trim());
      fd.append('company', company.trim());
      fd.append(
        'title',
        singleLinePricing?.packageName
          ? `${product?.name || 'Custom Build'} (${singleLinePricing.packageName} Custom Quote)`
          : `${product?.name || 'Software Solution'} — Custom Quotation Request`
      );
      fd.append('description', requirements.trim());
      fd.append('budget', budget.trim() || singleLinePricing?.formatted?.unitPrice || 'Custom Quote');
      fd.append('status', 'New');

      const res = await api.submitEnquiry(fd);
      setEnquirySubmitted(res);
    } catch (err) {
      setError(err.message || 'Could not submit custom quotation request.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 13px',
    borderRadius: 6,
    border: '1px solid rgba(255,255,255,0.12)',
    background: '#0C0C11',
    color: '#FFFFFF',
    fontSize: '0.88rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    marginBottom: 5,
    fontFamily: 'var(--aw-font-mono, monospace)',
    fontSize: '0.67rem',
    letterSpacing: '0.11em',
    textTransform: 'uppercase',
    color: '#92929B',
  };

  const effectiveMode = !isCartMode && !effectivePurchasable ? 'enquiry' : mode;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isCartMode ? 'Checkout Software Cart' : `Purchase or enquire about ${product?.name}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10020,
        backgroundColor: 'rgba(4,4,7,0.86)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 12px',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (!submitting && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 740,
          maxHeight: '94vh',
          overflowY: 'auto',
          borderRadius: 10,
          border: '1px solid rgba(255,23,79,0.34)',
          background: '#07070A',
          padding: '22px 24px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 14,
            paddingBottom: 14,
            marginBottom: 18,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--aw-font-mono, monospace)',
                fontSize: '0.66rem',
                letterSpacing: '0.14em',
                color: '#FF174F',
                marginBottom: 5,
              }}
            >
              <Layers size={13} />
              {orderResult
                ? 'ORDER RECEIPT // RAZORPAY'
                : effectiveMode === 'purchase'
                  ? 'PURCHASE SOFTWARE SOLUTION'
                  : 'CUSTOM SOFTWARE QUOTATION'}
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--aw-font-display, sans-serif)',
                fontSize: 'clamp(1.45rem, 3vw, 2.05rem)',
                color: '#FFFFFF',
                letterSpacing: '0.04em',
              }}
            >
              {orderResult
                ? (orderResult.paymentStatus === 'paid' ? 'PURCHASE CONFIRMED' : 'PAYMENT INCOMPLETE')
                : isCartMode
                  ? `CHECKOUT (${cartItems.length} SOLUTION${cartItems.length > 1 ? 'S' : ''})`
                  : effectiveMode === 'purchase'
                    ? `${product.name.toUpperCase()}`
                    : `REQUEST CUSTOM QUOTE — ${product?.name?.toUpperCase() || ''}`}
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.14)',
              background: '#111116',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              cursor: submitting ? 'not-allowed' : 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* State 1: Payment Confirmation / Failure View */}
        {orderResult ? (
          <OrderConfirmationCard
            order={orderResult}
            accessToken={orderAccessToken}
            user={user}
            retrying={submitting}
            errorMsg={error}
            onRetryPayment={() => startRazorpayCheckout(orderResult.id)}
            onViewMyOrder={() => {
              if (onClose) onClose();
              if (user && onOpenPortal) {
                onOpenPortal();
              } else if (onViewOrder) {
                onViewOrder(orderResult, orderAccessToken);
              }
            }}
            onContinueBrowsing={onClose}
          />
        ) : enquirySubmitted ? (
          /* State 2: Custom Quotation Confirmation */
          <div style={{ textAlign: 'center', padding: '16px 8px' }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'rgba(52,211,153,0.14)',
                border: '1px solid rgba(52,211,153,0.4)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 14px',
                color: '#34D399',
              }}
            >
              <CheckCircle2 size={26} />
            </div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#34D399', marginBottom: 6 }}>
              QUOTATION REQUEST LOGGED // {enquirySubmitted.enquiryCode || enquirySubmitted.inquiry?.enquiryCode}
            </div>
            <h3 style={{ margin: '0 0 8px', color: '#fff', fontSize: '1.45rem' }}>
              Your Custom Quotation Request Is Received
            </h3>
            <p style={{ margin: '0 auto 20px', maxWidth: 480, color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Our engineering team will review your custom scope and send a tailored proposal directly to your inbox and Client Portal.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              {onOpenPortal && (
                <button
                  type="button"
                  onClick={onOpenPortal}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '10px 18px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#FF174F',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Track in Client Portal <ArrowRight size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '10px 18px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: 'transparent',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        ) : effectiveMode === 'purchase' ? (
          /* State 3: Purchase / Checkout Flow */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startRazorpayCheckout();
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {/* Dynamic Purchase Summary Card */}
            {!isCartMode && product && singleLinePricing && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 8,
                  background: 'rgba(255,23,79,0.08)',
                  border: '1px solid rgba(255,23,79,0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F' }}>
                      {product.category || 'SOFTWARE'} // {singleLinePricing.packageName.toUpperCase()} TIER
                    </div>
                    <div style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '1.08rem', marginTop: 2 }}>
                      {product.name} — {singleLinePricing.packageName}
                    </div>
                    {singleLinePricing.packageDescription && (
                      <div style={{ color: '#C4C4CE', fontSize: '0.78rem', marginTop: 3 }}>
                        {singleLinePricing.packageDescription}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B' }}>
                      PACKAGE PRICE
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff' }}>
                      {singleLinePricing.formatted.unitPrice}
                    </div>
                  </div>
                </div>

                {Array.isArray(singleLinePricing.packageFeatures) && singleLinePricing.packageFeatures.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '5px 12px', paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    {singleLinePricing.packageFeatures.slice(0, 6).map((feat, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#E5E7EB', fontSize: '0.76rem' }}>
                        <CheckCircle2 size={12} color="#FF174F" style={{ flexShrink: 0 }} />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Cart Items Summary List */}
            {isCartMode && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cartItems.map((it) => (
                  <div
                    key={it.key}
                    style={{
                      padding: '10px 13px',
                      borderRadius: 8,
                      background: '#0C0C11',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>{it.productName}</div>
                      <div style={{ color: '#FF7096', fontSize: '0.74rem' }}>{it.packageName} Tier • {it.gstNote || 'Standard Tax'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: '#fff', fontWeight: 700 }}>{it.formatted.total}</div>
                      <div style={{ color: '#92929B', fontSize: '0.7rem' }}>
                        {it.formatted.subtotal} + {it.formatted.tax} GST
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Package Selector Pills */}
            {!isCartMode && activePackages.length > 0 && (
              <div>
                <label style={labelStyle}>Select Package Tier</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                  {activePackages.map((pk) => {
                    const active = pk.id === singleLinePricing?.packageId;
                    return (
                      <button
                        key={pk.id}
                        type="button"
                        onClick={() => handleSelectPackage(pk)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 6,
                          border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                          background: active ? 'rgba(255,23,79,0.18)' : '#0C0C11',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.86rem' }}>{pk.name}</span>
                          {active && <CheckCircle2 size={13} color="#FF174F" />}
                        </div>
                        <div style={{ color: active ? '#FF7096' : '#E5E7EB', fontSize: '0.84rem', fontWeight: 700, marginTop: 2 }}>
                          {pk.price}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tax & Final Payable Breakdown */}
            {checkoutSummary && (
              <div
                style={{
                  padding: '12px 15px',
                  borderRadius: 8,
                  background: '#0A0A0F',
                  border: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B4B4BE' }}>
                  <span>Package Price {isCartMode ? `(${cartItems.length} items)` : ''}</span>
                  <span>{checkoutSummary.formatted.subtotal}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92929B' }}>
                  <span>
                    {singleLinePricing?.taxMode === 'exempt'
                      ? 'GST (Exempt)'
                      : singleLinePricing?.taxMode === 'inclusive'
                        ? `GST (${singleLinePricing.taxRatePercent}% Included)`
                        : `GST (${singleLinePricing?.taxRatePercent ?? 18}%)`}
                  </span>
                  <span>{checkoutSummary.formatted.tax}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    paddingTop: 7,
                    marginTop: 3,
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    color: '#fff',
                  }}
                >
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF7096', letterSpacing: '0.08em' }}>
                    FINAL PAYABLE AMOUNT
                  </span>
                  <strong style={{ fontSize: '1.28rem', color: '#fff' }}>{checkoutSummary.formatted.total}</strong>
                </div>
              </div>
            )}

            {/* Customer Details (Guest Checkout Supported + Authenticated Pre-Fill) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Full Name *</label>
                <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required />
              </div>
              <div>
                <label style={labelStyle}>Email Address *</label>
                <input type="email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
              </div>
              <div>
                <label style={labelStyle}>Phone / WhatsApp *</label>
                <input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." required />
              </div>
              <div>
                <label style={labelStyle}>Company / Brand (Optional)</label>
                <input style={inputStyle} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>
                Project Requirements {product?.requireRequirements ? '*' : '(Optional)'}
              </label>
              <textarea
                style={{ ...inputStyle, minHeight: 74, resize: 'vertical' }}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Share domain, brand links, integrations, or onboarding notes..."
                required={Boolean(product?.requireRequirements)}
              />
            </div>

            {error && (
              <div style={{ padding: '10px 12px', borderRadius: 6, background: 'rgba(255,23,79,0.12)', border: '1px solid rgba(255,23,79,0.4)', color: '#FF7096', fontSize: '0.84rem' }}>
                {error}
              </div>
            )}

            {addedToCartDone && (
              <div style={{ padding: '9px 12px', borderRadius: 6, background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.35)', color: '#34D399', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span>Added {product?.name} ({singleLinePricing?.packageName}) to cart!</span>
                {cart && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onClose) onClose();
                      cart.openDrawer();
                    }}
                    style={{ background: 'none', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Open Cart ({cart.itemCount})
                  </button>
                )}
              </div>
            )}

            {/* Primary Purchase Actions */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {!isCartMode && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleAddToCart}
                  style={{
                    flex: '1 1 180px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '12px 16px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,23,79,0.45)',
                    background: 'rgba(255,23,79,0.12)',
                    color: '#fff',
                    fontFamily: 'var(--aw-font-mono)',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    letterSpacing: '0.06em',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  <ShoppingBag size={15} />
                  <span>ADD TO CART • {singleLinePricing?.formatted?.unitPrice}</span>
                </button>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  flex: '1.4 1 220px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '12px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                  color: '#fff',
                  fontFamily: 'var(--aw-font-mono)',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  letterSpacing: '0.06em',
                  cursor: submitting ? 'wait' : 'pointer',
                  opacity: submitting ? 0.72 : 1,
                }}
              >
                <CreditCard size={15} />
                <span>
                  {submitting
                    ? (processingStatus || 'PROCESSING...')
                    : `BUY NOW • ${checkoutSummary?.formatted?.total || singleLinePricing?.formatted?.total}`}
                </span>
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 2 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#92929B', fontSize: '0.74rem' }}>
                <Lock size={12} color="#34D399" /> Secured by Razorpay • {user ? 'Linked to account' : 'Guest checkout enabled'}
              </span>
              {!isCartMode && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('enquiry');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FF7096',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  <MessageSquareQuote size={13} /> Need a custom solution? Request a custom quotation.
                </button>
              )}
            </div>
          </form>
        ) : (
          /* State 4: Custom Quotation Request Flow (Preserved separately from instant payment) */
          <form onSubmit={handleSubmitCustomQuotation} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {product && (
              <div
                style={{
                  padding: '13px 16px',
                  borderRadius: 8,
                  background: 'rgba(255,23,79,0.08)',
                  border: '1px solid rgba(255,23,79,0.28)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F' }}>
                    CUSTOM QUOTATION // {product.category || 'SOFTWARE'}
                  </div>
                  <div style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '1.05rem', marginTop: 2 }}>
                    {product.name}
                  </div>
                </div>
                {effectivePurchasable && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('purchase');
                    }}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 5,
                      border: '1px solid rgba(255,23,79,0.45)',
                      background: 'rgba(255,23,79,0.12)',
                      color: '#fff',
                      fontSize: '0.74rem',
                      cursor: 'pointer',
                    }}
                  >
                    ← Back to Standard Packages
                  </button>
                )}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Full Name *</label>
                <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
              </div>
              <div>
                <label style={labelStyle}>Email Address *</label>
                <input type="email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
              </div>
              <div>
                <label style={labelStyle}>Phone / WhatsApp *</label>
                <input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." required />
              </div>
              <div>
                <label style={labelStyle}>Company / Brand (Optional)</label>
                <input style={inputStyle} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Estimated Budget Range</label>
              <input
                style={inputStyle}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder={`Baseline: ${singleLinePricing?.formatted?.unitPrice || 'Custom Scope'} (or specify budget)`}
              />
            </div>

            <div>
              <label style={labelStyle}>Custom Scope &amp; Requirements *</label>
              <textarea
                style={{ ...inputStyle, minHeight: 96, resize: 'vertical' }}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Share custom features, integrations, expected user flow, and timeline..."
                required
              />
            </div>

            {error && (
              <div style={{ padding: '9px 12px', borderRadius: 6, background: 'rgba(255,23,79,0.12)', border: '1px solid rgba(255,23,79,0.4)', color: '#FF7096', fontSize: '0.84rem' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#92929B', fontSize: '0.76rem' }}>
                <ShieldCheck size={14} color="#FF174F" /> Custom-scoped proposal • No charge yet
              </div>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '11px 20px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#FF174F',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.65 : 1,
                }}
              >
                <Sparkles size={14} />
                {submitting ? 'Submitting...' : 'Request Custom Quotation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
