import { ArrowRight, Mail } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

export function FinalCTASection({ onStartProject, onOpenContact }) {
  return (
    <section
      id="final-cta"
      className="aw-section aw-grid-bg"
      style={{
        backgroundColor: '#050505',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <div
          style={{
            position: 'relative',
            padding: 'clamp(36px, 6vw, 72px)',
            borderRadius: 10,
            background: 'linear-gradient(155deg, #111116 0%, #07070A 100%)',
            border: '1px solid rgba(255, 23, 79, 0.42)',
            boxShadow: '0 32px 80px rgba(0, 0, 0, 0.8)',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(circle at 50% 0%, rgba(255, 23, 79, 0.14), transparent 58%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: 680, margin: '0 auto' }}>
            <TechnicalTag tone="red">SECTION 10 // INITIATE PROJECT</TechnicalTag>

            <h2
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3rem, 6.5vw, 5.5rem)',
                lineHeight: 0.9,
                letterSpacing: '0.025em',
                color: '#FFFFFF',
                margin: '20px 0 18px',
              }}
            >
              HAVE AN IDEA?
              <br />
              <span style={{ color: '#FF174F' }}>LET&apos;S ENGINEER IT.</span>
            </h2>

            <p
              style={{
                fontFamily: 'var(--aw-font-body)',
                fontSize: 'clamp(0.98rem, 1.3vw, 1.12rem)',
                lineHeight: 1.65,
                color: '#C4C4CC',
                margin: '0 auto 32px',
              }}
            >
              Tell us what you&apos;re trying to build. We&apos;ll architect the software, AI workflow, or creative system to ship it.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
              <MagneticButton variant="primary" onClick={onStartProject}>
                <span>START YOUR PROJECT</span>
                <ArrowRight size={16} />
              </MagneticButton>
              {onOpenContact && (
                <MagneticButton variant="secondary" onClick={onOpenContact}>
                  <Mail size={15} />
                  <span>CONTACT PAGE</span>
                </MagneticButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
