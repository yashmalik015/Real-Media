import { LOGO_URL, COMPANY_NAME } from '../../data/siteData.js';
import { playClickSound, playHoverSound } from '../../utils/audio.js';
import { Mail, Phone } from 'lucide-react';

const Instagram = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);
const Youtube = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
  </svg>
);
const Twitter = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
  </svg>
);
const Linkedin = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
    <rect x="2" y="9" width="4" height="12"></rect>
    <circle cx="4" cy="4" r="2"></circle>
  </svg>
);

export function FuturisticFooter({ onNavigate, onScrollSection }) {
  const scrollToTop = () => {
    playClickSound();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLink = (sectionId, fallbackPage) => {
    playClickSound();
    if (onScrollSection && sectionId) {
      onScrollSection(sectionId);
    } else if (fallbackPage && onNavigate) {
      onNavigate(fallbackPage);
    }
  };

  const socials = [
    { name: 'Instagram', icon: <Instagram size={20} />, url: 'https://www.instagram.com/assetsweber/' },
    { name: 'YouTube', icon: <Youtube size={20} />, url: 'https://youtube.com/@AssetsWeber' },
    { name: 'Twitter/X', icon: <Twitter size={20} />, url: 'https://x.com/AssetsWeber' },
    { name: 'LinkedIn', icon: <Linkedin size={20} />, url: 'https://linkedin.com/in/yash-malik-31720837a' },
    { name: 'Email', icon: <Mail size={20} />, url: 'mailto:assetsweber@assetsweber.com' }
  ];

  return (
    <footer
      style={{
        position: 'relative',
        backgroundColor: '#050505',
        borderTop: '1px solid rgba(255, 23, 79, 0.28)',
        padding: 'clamp(60px, 8vw, 84px) clamp(16px, 4vw, 32px) 40px',
        overflow: 'hidden'
      }}
    >
      {/* Background Volumetric Glow */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '80%',
          height: 200,
          background: 'radial-gradient(ellipse at bottom, rgba(255, 23, 79, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />

      <div style={{ maxWidth: 1440, margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <div
          className="footer-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.45fr repeat(3, 1fr)',
            gap: 'clamp(28px, 4vw, 48px)',
            marginBottom: 'clamp(36px, 5vw, 64px)'
          }}
        >
          {/* Company Brand Column */}
          <div>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', marginBottom: 20 }}
              onClick={() => onNavigate('home')}
            >
              <img
                src={LOGO_URL}
                alt={COMPANY_NAME}
                style={{
                  width: 48,
                  height: 48,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 0 18px rgba(255, 23, 79, 0.6))'
                }}
              />
              <span
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: '1.8rem',
                  letterSpacing: '0.2em',
                  color: '#ffffff'
                }}
              >
                {COMPANY_NAME.toUpperCase()}
              </span>
            </div>
            <p style={{ color: '#92929B', fontSize: '0.92rem', lineHeight: 1.7, maxWidth: 380 }}>
              Technology & innovation company building digital solutions, intelligent AI automation, proprietary software products, creative technology, and practical tech education.
            </p>

            {/* Social Icons */}
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              {socials.map((s) => (
                <a
                  key={s.name}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.name}
                  onMouseEnter={playHoverSound}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    backgroundColor: '#0A0A0D',
                    border: '1px solid rgba(255, 23, 79, 0.28)',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#ffffff',
                    transition: 'all 0.25s ease'
                  }}
                  className="social-btn"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Divisions */}
          <div>
            <h4 style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#FF174F', letterSpacing: '0.16em', marginBottom: 20 }}>
              DIVISIONS
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem', color: '#92929B' }}>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('solutions', 'services')}>Technology Solutions</button>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('ai-engineering', 'services')}>AI & Automation</button>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('products', 'home')}>Software Products</button>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('creative-tech', 'portfolio')}>Creative Technology</button>
              <button type="button" className="aw-footer-link" onClick={() => onNavigate('learning')}>Assets Weber Academy</button>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#FF174F', letterSpacing: '0.16em', marginBottom: 20 }}>
              NAVIGATION
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem', color: '#92929B' }}>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('industries', 'home')}>Industries</button>
              <button type="button" className="aw-footer-link" onClick={() => onNavigate('portfolio')}>Work & Portfolio</button>
              <button type="button" className="aw-footer-link" onClick={() => handleLink('about', 'home')}>About</button>
              <button type="button" className="aw-footer-link" onClick={() => onNavigate('pricing')}>Pricing</button>
              <button type="button" className="aw-footer-link" onClick={() => onNavigate('contact')}>Contact</button>
            </div>
          </div>

          {/* Contact Info */}
          <div>
            <h4 style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#FF174F', letterSpacing: '0.16em', marginBottom: 20 }}>
              CONTACT
            </h4>
            <div style={{ fontSize: '0.9rem', color: '#92929B', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={16} color="#FF174F" />
                <a href="mailto:assetsweber@assetsweber.com" style={{ color: 'inherit', textDecoration: 'none' }}>assetsweber@assetsweber.com</a>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={16} color="#FF174F" />
                <span>+91 94160 85060</span>
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.45)', marginTop: 4 }}>
                ASSETSWEBER.COM
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar & Warp Top Button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
            paddingTop: 28,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '0.82rem',
            color: '#92929B'
          }}
        >
          <div>
            © {new Date().getFullYear()} {COMPANY_NAME}. ALL RIGHTS RESERVED.
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            onMouseEnter={playHoverSound}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 18px',
              borderRadius: 4,
              backgroundColor: 'rgba(255, 23, 79, 0.1)',
              border: '1px solid rgba(255, 23, 79, 0.35)',
              color: '#FF174F',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.76rem',
              letterSpacing: '0.1em',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            BACK TO TOP ↑
          </button>
        </div>
      </div>

      <style>{`
        .aw-footer-link {
          background: transparent;
          border: none;
          padding: 0;
          color: #92929B;
          font: inherit;
          text-align: left;
          cursor: pointer;
          transition: color 0.2s ease, transform 0.2s ease;
        }
        .aw-footer-link:hover {
          color: #FFFFFF;
          transform: translateX(3px);
        }
        .social-btn:hover {
          transform: translateY(-3px);
          background-color: rgba(255, 23, 79, 0.18) !important;
          border-color: #FF174F !important;
        }
        @media (max-width: 900px) {
          footer div[style*="grid-template-columns"] { grid-template-columns: 1fr !important; gap: 32px !important; }
        }
      `}</style>
    </footer>
  );
}
