import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ArrowRight, Cpu, Code2, Layers } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

const HeroScene3D = lazy(() => import('../three/HeroScene3D.jsx'));

const HOLOGRAPHIC_FRAGMENTS = [
  {
    id: 'frag-gpu',
    icon: Cpu,
    label: 'HARDWARE // GPU+CPU',
    color: '#00D5FF',
    border: 'rgba(0, 213, 255, 0.34)',
    code: 'compute.allocate({ pipeline: "webgl" })',
    style: { top: '18%', right: '4%' },
  },
  {
    id: 'frag-code',
    icon: Code2,
    label: 'SOFTWARE // STACK',
    color: '#3478F6',
    border: 'rgba(52, 120, 246, 0.36)',
    code: 'api.compile({ routes, auth: "jwt" })',
    style: { bottom: '24%', right: '6%' },
  },
  {
    id: 'frag-ai',
    icon: Layers,
    label: 'AI // WORKFLOW',
    color: '#9164FF',
    border: 'rgba(145, 100, 255, 0.36)',
    code: 'agent.dispatch({ trigger: "ready" })',
    style: { top: '60%', right: '34%' },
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
          duration: 0.72,
          stagger: 0.085,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      gsap.fromTo(
        '.aw-hero-frag',
        { x: 36, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.14,
          delay: 0.25,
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
        backgroundColor: '#050609',
        overflow: 'hidden',
      }}
    >
      {/* Multi-tonal depth studio backdrop (cool electric blue + cyan hardware lighting + subtle brand warmth) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 72% 44%, rgba(52, 120, 246, 0.18) 0%, rgba(0, 213, 255, 0.08) 28%, rgba(145, 100, 255, 0.06) 46%, #050609 78%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Interactive 3D Exploded PC Hardware & Glass Workstation Environment */}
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

      {/* Floating Holographic Multi-Color Spec Panels (Desktop) */}
      <div className="aw-hero-fragments" aria-hidden="true">
        {HOLOGRAPHIC_FRAGMENTS.map((frag) => {
          const Icon = frag.icon;
          return (
            <div
              key={frag.id}
              className="aw-hero-frag"
              style={{
                position: 'absolute',
                zIndex: 3,
                padding: '10px 14px',
                borderRadius: 6,
                backgroundColor: 'rgba(8, 11, 18, 0.78)',
                border: `1px solid ${frag.border}`,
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
                  color: frag.color,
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
                  color: '#E2E8F0',
                }}
              >
                {frag.code}
              </code>
            </div>
          );
        })}
      </div>

      {/* Foreground Editorial Headline & Actions */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ maxWidth: 680 }}>
          <div className="aw-hero-reveal" style={{ marginBottom: 22 }}>
            <TechnicalTag tone="cyan">
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  backgroundColor: '#00D5FF',
                }}
              />
              ASSETS WEBER // ENGINEERING &amp; CREATIVE TECHNOLOGY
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
                color: '#3478F6',
                textShadow: '0 0 32px rgba(52, 120, 246, 0.35)',
              }}
            >
              DIGITAL
            </span>
            <br />
            <span
              style={{
                color: '#FF174F',
                textShadow: '0 0 32px rgba(255, 23, 79, 0.25)',
              }}
            >
              FUTURE.
            </span>
          </h1>

          <p
            className="aw-hero-reveal"
            style={{
              marginTop: 24,
              fontFamily: 'var(--aw-font-body)',
              fontSize: 'clamp(1rem, 1.35vw, 1.18rem)',
              lineHeight: 1.65,
              color: '#D4DAE6',
              maxWidth: 560,
              backgroundColor: 'rgba(5, 6, 9, 0.55)',
              padding: '8px 12px 8px 0',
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
              marginTop: 32,
            }}
          >
            <MagneticButton variant="blue" onClick={onExploreSolutions}>
              <span>EXPLORE OUR SOLUTIONS</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <MagneticButton variant="primary" onClick={onStartProject}>
              <span>START A PROJECT</span>
            </MagneticButton>
          </div>

          {/* 5 Divisions Multicolor Index Strip */}
          <div
            className="aw-hero-reveal"
            style={{
              marginTop: 44,
              paddingTop: 18,
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px 24px',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.68rem',
              letterSpacing: '0.12em',
              color: '#9DA5B4',
            }}
          >
            <span><strong style={{ color: '#3478F6' }}>01</strong> TECH SOLUTIONS</span>
            <span><strong style={{ color: '#9164FF' }}>02</strong> AI &amp; AUTOMATION</span>
            <span><strong style={{ color: '#45D483' }}>03</strong> PRODUCTS</span>
            <span><strong style={{ color: '#FF963D' }}>04</strong> CREATIVE TECH</span>
            <span><strong style={{ color: '#00D5FF' }}>05</strong> ACADEMY</span>
          </div>
        </div>
      </div>

      {/* Scroll Prompt */}
      <button
        type="button"
        onClick={() => {
          const el = document.getElementById('tech-solutions');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        aria-label="Scroll down to explore divisions"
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
          padding: 6,
          cursor: 'pointer',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.62rem',
            letterSpacing: '0.2em',
            color: '#9DA5B4',
          }}
        >
          SCROLL EXPLORATION
        </span>
        <span
          style={{
            position: 'relative',
            width: 1,
            height: 36,
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            overflow: 'hidden',
          }}
        >
          <span
            className="aw-scroll-beam"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to bottom, transparent, #00D5FF, transparent)',
            }}
          />
        </span>
      </button>

      <style>{`
        @media (max-width: 1024px) {
          .aw-hero-fragments {
            display: none;
          }
        }
      `}</style>
    </section>
  );
}
