import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ArrowRight, Terminal, Cpu, Activity } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

const HeroScene3D = lazy(() => import('../three/HeroScene3D.jsx'));

const HOLOGRAPHIC_FRAGMENTS = [
  {
    id: 'frag-kernel',
    icon: Terminal,
    label: 'CORE.RUNTIME',
    code: 'pipeline.compile({ mode: "edge" })',
    style: { top: '20%', right: '5%' },
  },
  {
    id: 'frag-ai',
    icon: Cpu,
    label: 'NEURAL.NODE',
    code: 'agent.orchestrate(ctx => ctx.solve())',
    style: { bottom: '24%', right: '8%' },
  },
  {
    id: 'frag-bus',
    icon: Activity,
    label: 'SYS.STREAM',
    code: 'bus.emit("EXECUTION_READY")',
    style: { top: '62%', right: '34%' },
  },
];

export function FlagshipHero({ onExploreSolutions, onStartProject }) {
  const heroRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-hero-reveal',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        paddingTop: 108,
        paddingBottom: 72,
        backgroundColor: '#050505',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural crimson & depth radial lighting */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 72% 45%, rgba(255, 23, 79, 0.14) 0%, rgba(10, 10, 13, 0.25) 42%, #050505 78%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Interactive 3D Computational Core Environment */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        <Suspense fallback={null}>
          <HeroScene3D />
        </Suspense>
      </div>

      {/* Floating Holographic Code Fragments (Desktop) */}
      <div className="aw-hero-fragments" aria-hidden="true">
        {HOLOGRAPHIC_FRAGMENTS.map((frag) => {
          const Icon = frag.icon;
          return (
            <div
              key={frag.id}
              style={{
                position: 'absolute',
                zIndex: 3,
                padding: '10px 14px',
                borderRadius: 6,
                backgroundColor: 'rgba(10, 10, 13, 0.78)',
                border: '1px solid rgba(255, 23, 79, 0.28)',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
                pointerEvents: 'none',
                ...frag.style,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.64rem',
                  letterSpacing: '0.14em',
                  color: '#FF174F',
                  marginBottom: 4,
                }}
              >
                <Icon size={12} />
                <span>{frag.label}</span>
              </div>
              <code
                style={{
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  color: 'rgba(255, 255, 255, 0.85)',
                }}
              >
                {frag.code}
              </code>
            </div>
          );
        })}
      </div>

      {/* Foreground Editorial Copy & CTAs */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ maxWidth: 680 }}>
          <div className="aw-hero-reveal" style={{ marginBottom: 22 }}>
            <TechnicalTag tone="red">
              <span className="aw-status-dot" />
              ASSETS WEBER // TECHNOLOGY &amp; AI LABORATORY
            </TechnicalTag>
          </div>

          <h1
            className="aw-hero-reveal"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3.75rem, 8.6vw, 7.6rem)',
              lineHeight: 0.88,
              letterSpacing: '0.025em',
              color: '#FFFFFF',
              margin: 0,
            }}
          >
            WE ENGINEER
            <br />
            THE{' '}
            <span
              style={{
                color: '#FF174F',
                textShadow: '0 0 36px rgba(255, 23, 79, 0.28)',
              }}
            >
              DIGITAL
            </span>
            <br />
            <span
              style={{
                color: '#FF174F',
                textShadow: '0 0 36px rgba(255, 23, 79, 0.28)',
              }}
            >
              FUTURE.
            </span>
          </h1>

          <p
            className="aw-hero-reveal"
            style={{
              marginTop: 26,
              fontFamily: 'var(--aw-font-body)',
              fontSize: 'clamp(1rem, 1.35vw, 1.18rem)',
              lineHeight: 1.65,
              color: '#C4C4CC',
              maxWidth: 560,
              backgroundColor: 'rgba(5, 5, 5, 0.45)',
              padding: '8px 0',
              borderRadius: 4,
            }}
          >
            From intelligent software to advanced AI systems, we build technology that simplifies
            work, empowers businesses and creates new possibilities.
          </p>

          <div
            className="aw-hero-reveal"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              marginTop: 34,
            }}
          >
            <MagneticButton variant="primary" onClick={onExploreSolutions}>
              <span>EXPLORE OUR SOLUTIONS</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={onStartProject}>
              <span>START A PROJECT</span>
            </MagneticButton>
          </div>

          {/* Division Anchor Index */}
          <div
            className="aw-hero-reveal"
            style={{
              marginTop: 48,
              paddingTop: 20,
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px 28px',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.7rem',
              letterSpacing: '0.14em',
              color: '#92929B',
            }}
          >
            <span>01 / TECHNOLOGY SOLUTIONS</span>
            <span>02 / AI &amp; AUTOMATION</span>
            <span>03 / PRODUCTS</span>
            <span>04 / CREATIVE TECH</span>
            <span>05 / ACADEMY</span>
          </div>
        </div>
      </div>

      {/* Animated Scroll Indicator */}
      <button
        type="button"
        onClick={() => {
          const el = document.getElementById('engineering');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        aria-label="Scroll down to explore the engineering process"
        style={{
          position: 'absolute',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 6,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.62rem',
            letterSpacing: '0.24em',
            color: '#92929B',
          }}
        >
          SCROLL TO EXPLORE
        </span>
        <div
          style={{
            width: 1,
            height: 36,
            backgroundColor: 'rgba(255, 255, 255, 0.14)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            className="aw-scroll-beam"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#FF174F',
            }}
          />
        </div>
      </button>

      <style>{`
        @media (max-width: 1080px) {
          .aw-hero-fragments { display: none; }
        }
      `}</style>
    </section>
  );
}
