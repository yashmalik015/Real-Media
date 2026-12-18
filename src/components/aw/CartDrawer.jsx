import { X, ShoppingBag, Trash2, ArrowRight, RefreshCw, AlertTriangle, ShieldCheck } from 'lucide-react';
import { mediaUrl } from '../../api.js';
import { useCart } from '../../utils/commerceHelpers.js';

export function CartDrawer({ onBrowseMarketplace }) {
  const cart = useCart();
  if (!cart || !cart.drawerOpen) return null;

  const {
    items,
    pricingSummary,
    validating,
    priceChangedNotice,
    dismissPriceNotice,
    closeDrawer,
    openCartCheckout,
    updateItemPackage,
    removeItem,
    refreshCartFromServer,
  } = cart;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10010,
        backgroundColor: 'rgba(4, 4, 7, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        style={{
          width: 'min(100vw, 470px)',
          height: '100dvh',
          backgroundColor: '#07070A',
          borderLeft: '1px solid rgba(255, 23, 79, 0.34)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.85)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 22px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontFamily: 'var(--aw-font-mono, monospace)',
                fontSize: '0.68rem',
                letterSpacing: '0.14em',
                color: '#FF174F',
              }}
            >
              <ShoppingBag size={13} /> YOUR CART ({items.length})
            </div>
            <h2
              style={{
                margin: '4px 0 0',
                fontFamily: 'var(--aw-font-display, sans-serif)',
                fontSize: '1.6rem',
                letterSpacing: '0.05em',
                color: '#FFFFFF',
              }}
            >
              SOFTWARE SOLUTION CART
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => refreshCartFromServer()}
              title="Refresh server prices"
              aria-label="Refresh server prices"
              style={{
                width: 34,
                height: 34,
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.12)',
                background: '#111116',
                color: '#92929B',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} className={validating ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close cart"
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
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {priceChangedNotice && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'rgba(251, 191, 36, 0.12)',
                border: '1px solid rgba(251, 191, 36, 0.36)',
                color: '#FDE68A',
                fontSize: '0.8rem',
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{priceChangedNotice}</span>
              </div>
              <button
                type="button"
                onClick={dismissPriceNotice}
                style={{ background: 'none', border: 'none', color: '#FDE68A', cursor: 'pointer', padding: 0 }}
                aria-label="Dismiss price change notice"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div
              style={{
                marginTop: 40,
                padding: '38px 20px',
                textAlign: 'center',
                borderRadius: 10,
                background: '#0C0C11',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <ShoppingBag size={30} color="#FF174F" style={{ margin: '0 auto 12px', opacity: 0.85 }} />
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.05rem', marginBottom: 6 }}>
                Your cart is empty
              </div>
              <p style={{ margin: '0 0 20px', color: '#92929B', fontSize: '0.85rem', lineHeight: 1.55 }}>
                Explore Software Technology solutions and pick a Basic, Professional, or Enterprise tier to get started.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  if (onBrowseMarketplace) onBrowseMarketplace();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#FF174F',
                  color: '#fff',
                  fontFamily: 'var(--aw-font-mono, monospace)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                EXPLORE MARKETPLACE <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                style={{
                  padding: 14,
                  borderRadius: 8,
                  background: '#0C0C11',
                  border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: 62,
                      height: 46,
                      borderRadius: 6,
                      background: '#111118',
                      border: '1px solid rgba(255,255,255,0.08)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {item.thumbnail ? (
                      <img
                        src={mediaUrl(item.thumbnail)}
                        alt={item.productName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <ShoppingBag size={16} color="#FF174F" />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.94rem' }}>{item.productName}</div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.productName}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#92929B',
                          cursor: 'pointer',
                          padding: 2,
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div style={{ fontFamily: 'var(--aw-font-mono, monospace)', fontSize: '0.68rem', color: '#FF7096', marginTop: 2 }}>
                      {item.packageName.toUpperCase()} TIER
                    </div>
                  </div>
                </div>

                {Array.isArray(item.availablePackages) && item.availablePackages.length > 1 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {item.availablePackages.map((pk) => {
                      const active = pk.id === item.packageId;
                      return (
                        <button
                          key={pk.id}
                          type="button"
                          onClick={() => updateItemPackage(item.key, pk.id)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 5,
                            border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                            background: active ? 'rgba(255,23,79,0.16)' : '#07070A',
                            color: active ? '#fff' : '#92929B',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                          }}
                        >
                          {pk.name} • {pk.price}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  style={{
                    paddingTop: 8,
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B4B4BE' }}>
                    <span>Package Price</span>
                    <span>{item.formatted.subtotal}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92929B' }}>
                    <span>
                      {item.taxMode === 'exempt'
                        ? 'Tax (Exempt)'
                        : item.taxMode === 'inclusive'
                          ? `GST (${item.taxRatePercent}% Incl.)`
                          : `GST (${item.taxRatePercent}%)`}
                    </span>
                    <span>{item.formatted.tax}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#FFFFFF', fontWeight: 700, paddingTop: 4 }}>
                    <span>Line Total</span>
                    <span>{item.formatted.total}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {items.length > 0 && (
          <div
            style={{
              padding: '16px 22px 22px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              background: '#0A0A0E',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#B4B4BE' }}>
                <span>Subtotal ({items.length} item{items.length > 1 ? 's' : ''})</span>
                <span>{pricingSummary.formatted.subtotal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#92929B' }}>
                <span>Total GST</span>
                <span>{pricingSummary.formatted.tax}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  paddingTop: 8,
                  marginTop: 4,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  color: '#fff',
                }}
              >
                <span style={{ fontFamily: 'var(--aw-font-mono, monospace)', fontSize: '0.74rem', color: '#FF7096' }}>
                  FINAL PAYABLE AMOUNT
                </span>
                <strong style={{ fontSize: '1.35rem' }}>{pricingSummary.formatted.total}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={openCartCheckout}
              disabled={validating}
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: 6,
                border: 'none',
                background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                color: '#fff',
                fontFamily: 'var(--aw-font-mono, monospace)',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: validating ? 'wait' : 'pointer',
              }}
            >
              <span>{validating ? 'VERIFYING SERVER PRICES...' : 'PROCEED TO CHECKOUT'}</span>
              <ArrowRight size={15} />
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  if (onBrowseMarketplace) onBrowseMarketplace();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#92929B',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                Return to Marketplace
              </button>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: '#92929B' }}>
                <ShieldCheck size={13} color="#34D399" /> Server-verified INR &amp; GST
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
