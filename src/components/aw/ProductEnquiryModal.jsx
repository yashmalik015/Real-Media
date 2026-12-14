import { useEffect, useState } from 'react';
import { X, Sparkles, CheckCircle2, ArrowRight, ShieldCheck, Layers } from 'lucide-react';
import { api } from '../../api.js';
import { formatProductPriceDisplay } from '../../utils/productPricing.js';

export function ProductEnquiryModal({
  open = true,
  product = null,
  selectedPackage = '',
  user = null,
  onClose,
  onOpenPortal,
}) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [company, setCompany] = useState('');
  const [packageChoice, setPackageChoice] = useState(selectedPackage || '');
  const [budget, setBudget] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (user) {
        setName((prev) => prev || user.name || '');
        setEmail((prev) => prev || user.email || '');
        setPhone((prev) => prev || user.phone || '');
      }
      if (selectedPackage) setPackageChoice(selectedPackage);
    }, 0);
    return () => clearTimeout(t);
  }, [user, selectedPackage]);

  if (!open || !product) return null;

  const priceInfo = formatProductPriceDisplay(product);
  const packages = Array.isArray(product.pricing?.packages) && product.pricing.packages.length > 0
    ? product.pricing.packages
    : Array.isArray(product.plans)
      ? product.plans
      : [];

  const handleSubmit = async (e) => {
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
      fd.append('division', product.division || 'software');
      fd.append('enquirySource', 'software_catalogue');
      fd.append('projectType', product.category || 'Software Product');
      fd.append('productId', product.id);
      fd.append('productName', product.name);
      fd.append('productSlug', product.slug || '');
      fd.append('productCategory', product.category || '');
      fd.append('name', name.trim());
      fd.append('clientName', name.trim());
      fd.append('email', email.trim());
      fd.append('phone', phone.trim());
      fd.append('company', company.trim());
      fd.append(
        'title',
        packageChoice ? `${product.name} (${packageChoice} Tier)` : `${product.name} — Custom Build Enquiry`
      );
      fd.append('description', requirements.trim());
      fd.append('budget', budget.trim() || priceInfo.main);
      fd.append('status', 'New');

      const res = await api.submitEnquiry(fd);
      setSubmitted(res);
    } catch (err) {
      setError(err.message || 'Could not submit product enquiry.');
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enquire about ${product.name}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(4,4,7,0.86)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '18px 14px',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 10,
          border: '1px solid rgba(255,23,79,0.34)',
          background: '#07070A',
          padding: '24px 26px',
        }}
      >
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
                marginBottom: 6,
              }}
            >
              <Layers size={13} /> SOFTWARE PRODUCT ENQUIRY
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--aw-font-display, sans-serif)',
                fontSize: 'clamp(1.5rem, 3vw, 2.1rem)',
                color: '#FFFFFF',
                letterSpacing: '0.04em',
              }}
            >
              REQUEST {product.name.toUpperCase()}
            </h2>
          </div>
          <button
            type="button"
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
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {submitted ? (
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
              ENQUIRY LOGGED // {submitted.enquiryCode || submitted.inquiry?.enquiryCode}
            </div>
            <h3 style={{ margin: '0 0 8px', color: '#fff', fontSize: '1.45rem' }}>
              Your {product.name} Request Is Received
            </h3>
            <p style={{ margin: '0 auto 20px', maxWidth: 480, color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Every solution is custom-developed around your exact goals. Our engineering team will review your requirements and follow up with a scoped proposal.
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
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {/* Locked Selected Product Card */}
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
                  SELECTED SOLUTION // {product.category || 'SOFTWARE'}
                </div>
                <div style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '1.05rem', marginTop: 2 }}>
                  {product.name}
                </div>
                <div style={{ color: '#92929B', fontSize: '0.76rem', marginTop: 2 }}>
                  {product.availabilityStatus || 'Custom-Developed Solution (Built to Order)'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B' }}>
                  {priceInfo.label.toUpperCase()}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fff' }}>{priceInfo.main}</div>
              </div>
            </div>

            {packages.length > 0 && (
              <div>
                <label style={labelStyle}>Preferred Package Tier (Optional)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                  {packages.map((pk) => {
                    const active = packageChoice === pk.name;
                    return (
                      <button
                        key={pk.name}
                        type="button"
                        onClick={() => setPackageChoice(active ? '' : pk.name)}
                        style={{
                          padding: '9px 11px',
                          borderRadius: 6,
                          border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                          background: active ? 'rgba(255,23,79,0.16)' : '#0C0C11',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.84rem' }}>{pk.name}</div>
                        <div style={{ color: '#FF174F', fontSize: '0.78rem', fontWeight: 600 }}>{pk.price}</div>
                      </button>
                    );
                  })}
                </div>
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
                placeholder={`Default baseline: ${priceInfo.main} (or specify custom range)`}
              />
            </div>

            <div>
              <label style={labelStyle}>Your Project Requirements *</label>
              <textarea
                style={{ ...inputStyle, minHeight: 96, resize: 'vertical' }}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Share target features, integrations, expected user flow, and preferred launch timeline..."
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
                <ShieldCheck size={14} color="#FF174F" /> Custom-scoped proposal • No instant fake billing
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
                {submitting ? 'Submitting...' : 'Submit Product Enquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
