import { Suspense, lazy } from 'react';
import { Code2, Bot, Gamepad2, Film, Users, Terminal } from 'lucide-react';
import { TechnicalTag } from '../AWPrimitives.jsx';

const AcademyScene3D = lazy(() => import('../../three/AcademyScene3D.jsx'));

const TRACK_PILLARS = [
  { label: 'Coding & Web Dev', icon: Code2, color: '#00D5FF' },
  { label: 'AI & Automation', icon: Bot, color: '#9164FF' },
  { label: 'Game Development', icon: Gamepad2, color: '#3478F6' },
  { label: 'Video & VFX', icon: Film, color: '#FF963D' },
  { label: 'Practical Mentorship', icon: Users, color: '#45D483' },
];

export function AcademyPage({ children }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Interactive Coding Lab Header with 3D Mechanical Keyboard & IDE */}
      <section
        className="aw-section aw-grid-bg"
        style={{
          paddingTop: 'clamp(108px, 12vw, 144px)',
          paddingBottom: 'clamp(40px, 5vw, 64px)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          background:
            'radial-gradient(circle at 75% 35%, rgba(0,213,255,0.14) 0%, rgba(69,212,131,0.07) 40%, #050505 75%)',
        }}
      >
        <div className="aw-container">
          <div
            className="aw-academy-hero-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.05fr) minmax(300px, 0.95fr)',
              gap: 'clamp(24px, 4vw, 48px)',
              alignItems: 'center',
            }}
          >
            <div>
              <TechnicalTag tone="cyan">PAGE // ASSETS WEBER ACADEMY</TechnicalTag>
              <h1
                style={{
                  fontFamily: 'var(--aw-font-display)',
                  fontSize: 'clamp(3.1rem, 6.2vw, 5.6rem)',
                  lineHeight: 0.92,
                  color: '#FFFFFF',
                  margin: '16px 0 16px',
                }}
              >
                LEARN BY BUILDING <span style={{ color: '#00D5FF' }}>REAL</span> TECHNOLOGY.
              </h1>
              <p className="aw-lead" style={{ marginBottom: 24 }}>
                Free structured resources and hands-on mentorship spanning coding, web architecture, AI workflows, game development, video editing, and VFX.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {TRACK_PILLARS.map((tr) => {
                  const Icon = tr.icon;
                  return (
                    <span
                      key={tr.label}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 13px',
                        borderRadius: 6,
                        backgroundColor: '#0B0F18',
                        border: `1px solid ${tr.color}44`,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                        color: '#E2E8F0',
                      }}
                    >
                      <Icon size={14} color={tr.color} />
                      <span>{tr.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                height: 'clamp(300px, 38vw, 420px)',
                borderRadius: 12,
                border: '1px solid rgba(0, 213, 255, 0.3)',
                backgroundColor: '#070A10',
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
                  color: '#45D483',
                }}
              >
                <Terminal size={13} />
                <span>3D WORKSTATION // MECHANICAL KEYBOARD + LIVE IDE</span>
              </div>
              <Suspense fallback={null}>
                <AcademyScene3D />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Live Course & Lesson Engine (real MongoDB + Drive courses) */}
      <div>{children}</div>

      <style>{`
        @media (max-width: 960px) {
          .aw-academy-hero-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
