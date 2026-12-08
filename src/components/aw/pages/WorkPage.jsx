import { Suspense, lazy } from 'react';
import { Film, Sparkles, Gamepad2, Globe, ArrowRight } from 'lucide-react';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const CreativeScene3D = lazy(() => import('../../three/CreativeScene3D.jsx'));

const ARCHIVE_HIGHLIGHTS = [
  { label: 'Web & App Builds', icon: Globe },
  { label: 'Cinematic Editing', icon: Film },
  { label: 'VFX & 3D Scenes', icon: Sparkles },
  { label: 'Game Tech & Reels', icon: Gamepad2 },
];

export function WorkPage({ children, onStartProject }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Full-Bleed Multicolor 3D Cinema Camera, VFX Layers & Timeline Hero with Brand UI */}
      <section
        className="aw-section-full aw-grid-bg"
        style={{
          position: 'relative',
          minHeight: 'clamp(560px, 76vh, 760px)',
          display: 'flex',
          alignItems: 'center',
          paddingTop: 120,
          paddingBottom: 64,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 26% 45%, rgba(255,150,61,0.12) 0%, rgba(145,100,255,0.08) 38%, #050505 75%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
          <Suspense fallback={null}>
            <CreativeScene3D alignLeft={true} />
          </Suspense>
        </div>

        <div className="aw-exhibition-callouts" aria-hidden="true">
          <FloatingTechPanel
            tone="red"
            icon={Film}
            label="RENDER ENGINE // FRAME COMPLETE"
            code="archive.stream({ source: 'gdrive' })"
            style={{ top: '20%', left: '5%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={Sparkles}
            label="VFX COMPOSITOR // 3D+COLOR"
            code="reel.play({ codec: 'h264-hd' })"
            style={{ bottom: '18%', left: '6%' }}
          />
        </div>

        <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
          <div style={{ marginLeft: 'auto', maxWidth: 620, backgroundColor: 'rgba(17,17,22,0.88)', padding: 'clamp(22px, 3vw, 34px)', borderRadius: 12, border: '1px solid rgba(255,23,79,0.34)', backdropFilter: 'blur(16px)' }}>
            <TechnicalTag tone="red">PAGE // PRODUCTION ARCHIVE</TechnicalTag>
            <h1
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3.1rem, 6vw, 5.2rem)',
                lineHeight: 0.92,
                color: '#FFFFFF',
                margin: '16px 0 16px',
              }}
            >
              ENGINEERED &amp; PRODUCED <span style={{ color: '#FF174F' }}>IN THE OPEN</span>.
            </h1>
            <p className="aw-lead" style={{ marginBottom: 24 }}>
              Browse real web platforms, cinematic edits, music videos, VFX reels, and client builds delivered by Assets Weber.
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
                      backgroundColor: '#0A0A0D',
                      border: '1px solid rgba(255,255,255,0.1)',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.72rem',
                      color: '#FFFFFF',
                    }}
                  >
                    <Icon size={14} color="#FF174F" />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>

            {onStartProject && (
              <MagneticButton variant="primary" onClick={onStartProject}>
                <span>COMMISSION A PROJECT</span>
                <ArrowRight size={15} />
              </MagneticButton>
            )}
          </div>
        </div>
      </section>

      <div>{children}</div>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </div>
  );
}
