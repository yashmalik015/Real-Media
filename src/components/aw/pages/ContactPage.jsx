import { Suspense, lazy } from 'react';
import { Mail, Radio, Workflow } from 'lucide-react';
import { FloatingTechPanel, TechnicalTag } from '../AWPrimitives.jsx';

const ContactScene3D = lazy(() => import('../../three/ContactScene3D.jsx'));

export function ContactPage({ children }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Full-Bleed Multicolor 3D Signal Relay Beacon Hero with Brand UI */}
      <section
        className="aw-section-full aw-grid-bg"
        style={{
          position: 'relative',
          minHeight: 'clamp(440px, 56vh, 560px)',
          display: 'flex',
          alignItems: 'center',
          paddingTop: 120,
          paddingBottom: 48,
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
              'radial-gradient(circle at 72% 45%, rgba(0,213,255,0.1) 0%, rgba(52,120,246,0.08) 36%, #050505 74%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
          <Suspense fallback={null}>
            <ContactScene3D alignRight={true} />
          </Suspense>
        </div>

        <div className="aw-exhibition-callouts" aria-hidden="true">
          <FloatingTechPanel
            tone="red"
            icon={Radio}
            label="SIGNAL // INTAKE ACTIVE"
            code="brief.dispatch({ studio: 'assets-weber' })"
            style={{ top: '22%', right: '5%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={Workflow}
            label="SCOPING // ARCHITECTURE"
            code="response.schedule({ mode: 'direct' })"
            style={{ bottom: '18%', right: '6%' }}
          />
        </div>

        <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
          <div style={{ maxWidth: 620 }}>
            <TechnicalTag tone="red">
              <Mail size={12} />
              <span>PAGE // INITIATE A PROJECT</span>
            </TechnicalTag>
            <h1
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3rem, 6vw, 5.4rem)',
                lineHeight: 0.9,
                color: '#FFFFFF',
                margin: '16px 0 14px',
              }}
            >
              LET&apos;S BUILD <span style={{ color: '#FF174F' }}>SOMETHING</span> EXTRAORDINARY.
            </h1>
            <p className="aw-lead" style={{ margin: 0, backgroundColor: 'rgba(5,5,5,0.52)', padding: '6px 10px 6px 0', borderRadius: 4 }}>
              Share your goals, timeline, and problem space below. We&apos;ll architect a clear engineering plan with transparent deliverables.
            </p>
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
