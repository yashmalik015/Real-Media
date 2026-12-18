import { useEffect, useState } from 'react';
import { LOGO_URL, COMPANY_NAME } from '../../data/siteData.js';
import { playHoverSound, playClickSound, toggleAudioMute, isAudioMuted } from '../../utils/audio.js';
import { LogOut, Volume2, VolumeX, Menu, X, ArrowUpRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../utils/commerceHelpers.js';

const navLinkStyle = (active) => ({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '7px 8px',
  borderRadius: 5,
  fontFamily: 'var(--aw-font-mono)',
  fontSize: '0.67rem',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  fontWeight: active ? 600 : 500,
  color: active ? '#FFFFFF' : '#92929B',
  backgroundColor: active ? 'rgba(255, 23, 79, 0.12)' : 'transparent',
  border: active ? '1px solid rgba(255, 23, 79, 0.38)' : '1px solid transparent',
  cursor: 'pointer',
  transition: 'color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease',
});

const ActiveUnderline = () => (
  <span
    aria-hidden="true"
    style={{ position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, backgroundColor: '#FF174F' }}
  />
);

export function FuturisticNavbar({
  page,
  onNavigate,
  session,
  onOpenAuth,
  onLogout,
  onStartProject,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(isAudioMuted());
  const cart = useCart();
  const cartCount = cart?.itemCount || 0;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: 'Home', pageKey: 'home', path: '/' },
    { label: 'Software Technology', pageKey: 'software-technology', path: '/software-technology' },
    { label: 'Hardware Technology', pageKey: 'hardware-technology', path: '/hardware-technology' },
    { label: 'Creative Technology', pageKey: 'creative-technology', path: '/creative-technology' },
    { label: 'Work', pageKey: 'work', path: '/work' },
    { label: 'Academy', pageKey: 'academy', path: '/academy' },
    { label: 'About', pageKey: 'about', path: '/about' },
  ];

  const handleItemClick = (e, item) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    if (e) e.preventDefault();
    playClickSound();
    setMobileOpen(false);
    onNavigate(item.pageKey, item.path);
  };

  const isNavActive = (item) => {
    const p = (page || 'home').toLowerCase();
    if (item.pageKey === 'software-technology' && (p === 'software-technology' || p === 'software-solutions' || p === 'solutions')) return true;
    if (item.pageKey === 'academy' && (p === 'learning' || p === 'academy')) return true;
    if (item.pageKey === 'work' && (p === 'work' || p === 'work-detail' || p === 'portfolio')) return true;
    return p === item.pageKey;
  };

  const handleAudioToggle = () => {
    const muted = toggleAudioMute();
    setAudioMuted(muted);
    if (!muted) playClickSound();
  };

  return (
    <>
      <header
        style={{
          position: 'fixed',
          top: scrolled ? 10 : 14,
          left: '50%',
          transform: 'translateX(-50%)',
          width: scrolled ? 'min(calc(100vw - 16px), 1540px)' : 'min(calc(100vw - 16px), 1580px)',
          zIndex: 9999,
          transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="aw-nav-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: scrolled ? '9px 18px' : '12px 24px',
            backgroundColor: scrolled ? 'rgba(5, 5, 8, 0.88)' : 'rgba(10, 10, 13, 0.68)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: `1px solid ${scrolled ? 'rgba(255, 23, 79, 0.34)' : 'rgba(255, 255, 255, 0.1)'}`,
            borderRadius: 8,
            boxShadow: scrolled
              ? '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 28px rgba(255, 23, 79, 0.12)'
              : '0 14px 36px rgba(0, 0, 0, 0.55)',
            transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Animated Logo Treatment */}
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onNavigate('home');
            }}
            onMouseEnter={playHoverSound}
            aria-label="Assets Weber Home"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              textAlign: 'left',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: 'relative',
                width: scrolled ? 36 : 40,
                height: scrolled ? 36 : 40,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 6,
                border: '1px solid rgba(255, 23, 79, 0.35)',
                background: 'rgba(17, 17, 22, 0.9)',
                transition: 'all 0.3s ease',
              }}
            >
              <img
                src={LOGO_URL}
                alt={COMPANY_NAME}
                style={{
                  width: scrolled ? 26 : 30,
                  height: scrolled ? 26 : 30,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 0 10px rgba(255, 23, 79, 0.55))',
                  transition: 'all 0.3s ease',
                }}
              />
              <span
                aria-hidden="true"
                className="aw-logo-corner"
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 6,
                  height: 6,
                  backgroundColor: '#FF174F',
                  borderRadius: 1,
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontFamily: 'var(--aw-font-display)',
                  fontSize: scrolled ? '1.25rem' : '1.4rem',
                  letterSpacing: '0.2em',
                  color: '#FFFFFF',
                  lineHeight: 1,
                  transition: 'all 0.3s ease',
                }}
              >
                {COMPANY_NAME.toUpperCase()}
              </span>
              <span
                className="nav-logo-sub"
                style={{
                  fontSize: '0.58rem',
                  fontFamily: 'var(--aw-font-mono)',
                  letterSpacing: '0.16em',
                  color: '#FF174F',
                  marginTop: 2,
                }}
              >
                TECH LABS // SYS
              </span>
            </div>
          </button>

          {/* Desktop 7-Item Real-Page Navigation */}
          <nav className="desktop-nav" aria-label="Primary navigation" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {navItems.map((item) => {
              const active = isNavActive(item);
              return (
                <a
                  key={item.label}
                  href={item.path}
                  onClick={(e) => handleItemClick(e, item)}
                  onMouseEnter={playHoverSound}
                  aria-current={active ? 'page' : undefined}
                  style={navLinkStyle(active)}
                >
                  {item.label}
                  {active && <ActiveUnderline />}
                </a>
              );
            })}
          </nav>

          {/* Right Actions: Audio, Session/Login, Primary CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                if (cart) cart.openDrawer();
              }}
              onMouseEnter={playHoverSound}
              aria-label={`Open shopping cart (${cartCount} items)`}
              title={`Cart (${cartCount})`}
              style={{
                position: 'relative',
                width: 36,
                height: 36,
                borderRadius: 6,
                backgroundColor: cartCount > 0 ? 'rgba(255, 23, 79, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                border: cartCount > 0 ? '1px solid rgba(255, 23, 79, 0.45)' : '1px solid rgba(255, 255, 255, 0.1)',
                display: 'grid',
                placeItems: 'center',
                color: cartCount > 0 ? '#FFFFFF' : '#92929B',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <ShoppingBag size={15} />
              {cartCount > 0 && (
                <span
                  data-testid="nav-cart-count"
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    minWidth: 18,
                    height: 18,
                    padding: '0 4px',
                    borderRadius: 999,
                    background: '#FF174F',
                    color: '#fff',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 0 10px rgba(255, 23, 79, 0.65)',
                  }}
                >
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleAudioToggle}
              onMouseEnter={playHoverSound}
              aria-label={audioMuted ? 'Unmute UI sound effects' : 'Mute UI sound effects'}
              title={audioMuted ? 'Unmute Audio' : 'Mute Audio'}
              style={{
                width: 36,
                height: 36,
                borderRadius: 6,
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'grid',
                placeItems: 'center',
                color: audioMuted ? '#92929B' : '#FF174F',
                transition: 'all 0.2s ease',
              }}
            >
              {audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            {session && (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  if (onLogout) onLogout();
                }}
                onMouseEnter={playHoverSound}
                aria-label="Logout"
                title="Logout"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 6,
                  backgroundColor: 'rgba(255, 23, 79, 0.1)',
                  border: '1px solid rgba(255, 23, 79, 0.3)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#FF174F',
                }}
              >
                <LogOut size={15} />
              </button>
            )}

            {session ? (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onNavigate(session.role === 'team' ? 'team' : session.role === 'client' ? 'client-portal' : 'profile');
                }}
                onMouseEnter={playHoverSound}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 12px',
                  borderRadius: 6,
                  backgroundColor: session.role === 'client' ? 'rgba(52, 199, 89, 0.12)' : 'rgba(255, 23, 79, 0.12)',
                  border: `1px solid ${session.role === 'client' ? 'rgba(52, 199, 89, 0.36)' : 'rgba(255, 23, 79, 0.36)'}`,
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontFamily: 'var(--aw-font-mono)',
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 4,
                    background: session.role === 'client' ? '#249b46' : '#FF174F',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '0.72rem',
                  }}
                >
                  {session.name?.[0]?.toUpperCase() || 'A'}
                </span>
                <span style={{ maxWidth: 84, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {session.name}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="nav-auth-btn"
                onClick={() => {
                  playClickSound();
                  onOpenAuth();
                }}
                onMouseEnter={playHoverSound}
                style={{
                  padding: '8px 15px',
                  borderRadius: 5,
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.74rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                  transition: 'border-color 0.2s ease, background-color 0.2s ease',
                }}
              >
                Login
              </button>
            )}

            <button
              type="button"
              className="nav-cta-btn"
              onClick={() => {
                playClickSound();
                onStartProject();
              }}
              onMouseEnter={playHoverSound}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: scrolled ? '9px 16px' : '10px 18px',
                borderRadius: 5,
                background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                color: '#FFFFFF',
                fontFamily: 'var(--aw-font-mono)',
                fontWeight: 600,
                fontSize: '0.73rem',
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                boxShadow: '0 8px 24px rgba(255, 23, 79, 0.3)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
            >
              <span>Let&apos;s Build Something</span>
              <ArrowUpRight size={14} />
            </button>

            <button
              type="button"
              className="mobile-toggle"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => {
                playClickSound();
                setMobileOpen(!mobileOpen);
              }}
              style={{
                display: 'none',
                width: 40,
                height: 40,
                borderRadius: 6,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 23, 79, 0.35)',
                color: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="aw-mobile-drawer"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99998,
            backgroundColor: 'rgba(5, 5, 8, 0.97)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '28px 24px 36px',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', letterSpacing: '0.2em', color: '#FF174F' }}>
              NAVIGATION // ASSETS WEBER
            </span>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setMobileOpen(false);
              }}
              aria-label="Close menu"
              style={{
                width: 42,
                height: 42,
                borderRadius: 6,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 23, 79, 0.35)',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={18} />
            </button>
          </div>

          <nav aria-label="Mobile navigation" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBlock: 24 }}>
            {navItems.map((item, idx) => {
              const active = isNavActive(item);
              const rowStyle = {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '14px 16px',
                borderRadius: 6,
                textDecoration: 'none',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'var(--aw-font-display)',
                fontSize: '1.75rem',
                letterSpacing: '0.08em',
                color: active ? '#FF174F' : '#FFFFFF',
                backgroundColor: active ? 'rgba(255, 23, 79, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                border: active ? '1px solid rgba(255, 23, 79, 0.35)' : '1px solid rgba(255, 255, 255, 0.06)',
              };
              const indexLabel = (
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
                  0{idx + 1}
                </span>
              );

              return (
                <a
                  key={item.label}
                  href={item.path}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => handleItemClick(e, item)}
                  style={rowStyle}
                >
                  <span>{item.label}</span>
                  {indexLabel}
                </a>
              );
            })}
          </nav>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setMobileOpen(false);
                if (cart) cart.openDrawer();
              }}
              className="aw-btn-secondary"
              style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <ShoppingBag size={16} /> View Cart ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setMobileOpen(false);
                onStartProject();
              }}
              className="aw-btn-primary"
              style={{ width: '100%' }}
            >
              Let&apos;s Build Something <ArrowUpRight size={16} />
            </button>

            {!session ? (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="aw-btn-secondary"
                style={{ width: '100%' }}
              >
                Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setMobileOpen(false);
                  onNavigate(session.role === 'team' ? 'team' : session.role === 'client' ? 'client-portal' : 'profile');
                }}
                className="aw-btn-secondary nav-auth-btn"
                style={{ width: '100%' }}
              >
                Open Dashboard ({session.name || 'Account'})
              </button>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes awDrawerIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .aw-mobile-drawer {
          animation: awDrawerIn 0.22s ease-out;
        }
        .aw-solutions-menu {
          animation: awDrawerIn 0.16s ease-out;
        }
        .aw-solutions-menu-item:hover,
        .aw-solutions-menu-item:focus-visible {
          background-color: rgba(255, 255, 255, 0.05) !important;
          outline: none;
        }
        .aw-solutions-menu-item:focus-visible {
          box-shadow: inset 0 0 0 1px rgba(255, 23, 79, 0.6);
        }
        @media (max-width: 1280px) {
          .desktop-nav { display: none !important; }
          .mobile-toggle { display: grid !important; place-items: center; }
        }
        @media (max-width: 640px) {
          .nav-cta-btn { display: none !important; }
          .nav-logo-sub { display: none !important; }
        }
        @media (max-width: 520px) {
          .aw-nav-bar { padding: 8px 12px !important; gap: 8px !important; }
          .nav-auth-btn { display: none !important; }
        }
      `}</style>
    </>
  );
}
