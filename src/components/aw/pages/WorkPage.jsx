import { Suspense, lazy } from 'react';
import { Film, Sparkles, Gamepad2, Globe, ArrowRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const CreativeScene3D = lazy(() => import('../../three/CreativeScene3D.jsx'));

const ARCHIVE_HIGHLIGHTS = [
  { label: 'Web & App Builds', icon: Globe, color: '#3478F6' },
  { label: 'Cinematic Editing', icon: Film, color: '#FF963D' },
  { label: 'VFX & 3D Scenes', icon: Sparkles, color: '#9164FF' },
  { label: 'Game Tech & Reels', icon: Gamepad2, color: '#FF174F' },
];

export function WorkPage({ children, onStartProject }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Creative & Engineering Archive Header */}
      <section
        className="aw-section aw-grid-bg"
        style={{
          paddingTop: 'clamp(108px, 12vw, 144px)',
          paddingBottom: 'clamp(36px, 5vw, 56px)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          background:
            'radial-gradient(circle at 75% 35%, rgba(255,150,61,0.14) 0%, rgba(145,100,255,0.1) 40%, #050505 76%)',
        }}
      >
        <div className="aw-container">
          <div
            className="aw-work-hero-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.05fr) minmax(300px, 0.95fr)',
              gap: 'clamp(24px, 4vw, 48px)',
              alignItems: 'center',
            }}
          >
            <div>
              <TechnicalTag tone="orange">PAGE // PRODUCTION ARCHIVE</TechnicalTag>
              <h1
                style={{
                  fontFamily: 'var(--aw-font-display)',
                  fontSize: 'clamp(3.1rem, 6.2vw, 5.6rem)',
                  lineHeight: 0.92,
                  color: '#FFFFFF',
                  margin: '16px 0 16px',
                }}
              >
                ENGINEERED &amp; PRODUCED <span style={{ color: '#FF963D' }}>IN THE OPEN</span>.
              </h1>
              <p className="aw-lead" style={{ marginBottom: 24 }}>
                Browse real web platforms, cinematic edits, music videos, VFX reels, and client builds delivered by Assets Weber—streamed directly from our active media archive.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
                {ARCHIVE_HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 13px',
                        borderRadius: 6,
                        backgroundColor: '#0E1018',
                        border: `1px solid ${item.color}44`,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                        color: '#E2E8F0',
                      }}
                    >
                      <Icon size={14} color={item.color} />
                      <span>{item.label}</span>
                    </span>
                  );
                })}
              </div>

              {onStartProject && (
                <MagneticButton variant="orange" onClick={onStartProject}>
                  <span>COMMISSION A PROJECT</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              )}
            </div>

            <div
              style={{
                height: 'clamp(300px, 38vw, 420px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 150, 61, 0.32)',
                backgroundColor: '#09090F',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 16,
                  zIndex: 3,
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  color: '#FF963D',
                }}
              >
                <Film size={13} />
                <span>3D CREATIVE RIG // CAMERA + NLE TIMELINE + CONTROLLER</span>
              </div>
              <Suspense fallback={null}>
                <CreativeScene3D />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Live Portfolio Archive (real MongoDB + Drive video playback) */}
      <div>{children}</div>

      <style>{`
        @media (max-width: 960px) {
          .aw-work-hero-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
