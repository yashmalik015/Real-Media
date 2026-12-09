import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const HeroScene3D = lazy(() => import('../three/HeroScene3D.jsx'));

export function FlagshipHero({ onExploreSolutions, onStartProject }) {
  const outerRef = useRef(null);
  const pinRef = useRef(null);
  const introTopRef = useRef(null);
  const introBottomRef = useRef(null);
  const copyRef = useRef(null);
  const scrubProgressRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.innerWidth >= 960;

    if (reduced) {
      scrubProgressRef.current = 0.45;
      if (introTopRef.current) introTopRef.current.style.opacity = '0';
      if (introBottomRef.current) introBottomRef.current.style.opacity = '0';
      if (copyRef.current) {
        copyRef.current.style.opacity = '1';
        copyRef.current.style.transform = 'none';
        copyRef.current.style.pointerEvents = 'auto';
      }
      return;
    }

    const applyHeroProgress = (p) => {
      scrubProgressRef.current = p;
      if (!isDesktop) return;

      // Top title + bottom quick-CTA fade out gracefully once scroll begins (p = 0.04 -> 0.22)
      const introFade = Math.max(0, Math.min(1, 1 - (p - 0.04) / 0.18));
      if (introTopRef.current) {
        introTopRef.current.style.opacity = String(introFade);
        introTopRef.current.style.transform = `translate3d(-50%, ${((1 - introFade) * -18).toFixed(1)}px, 0)`;
      }
      if (introBottomRef.current) {
        introBottomRef.current.style.opacity = String(introFade);
        introBottomRef.current.style.transform = `translate3d(-50%, ${((1 - introFade) * 18).toFixed(1)}px, 0)`;
        introBottomRef.current.style.pointerEvents = introFade > 0.25 ? 'auto' : 'none';
      }

      // Full left editorial block slides in synced with 3D explosion & right shift (p = 0.15 -> 0.44)
      if (copyRef.current) {
        const copyT = Math.max(0, Math.min(1, (p - 0.15) / 0.29));
        const eased = 1 - Math.pow(1 - copyT, 3);
        const slideX = (1 - eased) * -46;
        const slideY = (1 - eased) * 12;
        copyRef.current.style.opacity = String(eased);
        copyRef.current.style.transform = `translate3d(${slideX.toFixed(1)}px, ${slideY.toFixed(1)}px, 0)`;
        copyRef.current.style.pointerEvents = eased > 0.35 ? 'auto' : 'none';
      }
    };

    const ctx = gsap.context(() => {
      if (isDesktop) {
        applyHeroProgress(0);
        gsap.fromTo(
          '.aw-hero-center-enter',
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
        );

        ScrollTrigger.create({
          trigger: pinRef.current,
          start: 'top top',
          end: '+=115%',
          pin: true,
          scrub: 0.78,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyHeroProgress(self.progress),
        });
      } else {
        ScrollTrigger.create({
          trigger: pinRef.current,
          start: 'top 90%',
          end: 'bottom top',
          scrub: 0.65,
          onUpdate: (self) => {
            scrubProgressRef.current = self.progress;
          },
        });
        if (copyRef.current) {
          gsap.fromTo(
            copyRef.current,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.68,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }
      }
    }, outerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={outerRef}>
      <section
        id="hero"
        ref={pinRef}
        className="aw-split-section"
        style={{
          minHeight: 'min(96dvh, 840px)',
          paddingTop: 94,
          paddingBottom: 42,
          background:
            'radial-gradient(ellipse 62% 58% at 50% 48%, rgba(52, 120, 246, 0.13) 0%, rgba(0, 213, 255, 0.055) 36%, transparent 74%)',
        }}
      >
        {/* Centered Top Hero Title Over Large Centered 3D Workstation (Desktop p = 0) */}
        <div
          ref={introTopRef}
          className="aw-showcase-intro"
          style={{
            position: 'absolute',
            top: 90,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(92vw, 820px)',
            textAlign: 'center',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          <div className="aw-hero-center-enter" style={{ marginBottom: 8 }}>
            <TechnicalTag tone="red">ASSETS WEBER // SOFTWARE, AI &amp; CREATIVE STUDIO</TechnicalTag>
          </div>
          <h1
            className="aw-hero-center-enter"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(2.55rem, 4.7vw, 4.35rem)',
              lineHeight: 0.94,
              letterSpacing: '0.025em',
              color: '#FFFFFF',
              margin: 0,
            }}
          >
            WE ENGINEER THE DIGITAL <span style={{ color: '#FF174F' }}>FUTURE.</span>
          </h1>
        </div>

        {/* Centered Bottom Quick-CTA Bar (Desktop p = 0) */}
        <div
          ref={introBottomRef}
          className="aw-showcase-intro"
          style={{
            position: 'absolute',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(92vw, 680px)',
            textAlign: 'center',
            zIndex: 5,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div className="aw-hero-center-enter" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            <MagneticButton variant="primary" onClick={onExploreSolutions}>
              <span>EXPLORE SOLUTIONS</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={onStartProject}>
              <span>START A PROJECT</span>
            </MagneticButton>
          </div>

          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: window.innerHeight * 0.45, behavior: 'smooth' });
            }}
            aria-label="Scroll to explode workstation and explore divisions"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'none',
              border: 'none',
              padding: 4,
              cursor: 'pointer',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.6rem',
              letterSpacing: '0.2em',
              color: '#9DA5B4',
            }}
          >
            <span>SCROLL TO EXPLODE &amp; EXPLORE</span>
            <span style={{ color: '#FF174F' }}>↓</span>
          </button>
        </div>

        {/* Full-Frame Interactive Centered->Exploded 3D Workstation */}
        <div className="aw-stage-fullframe">
          <Suspense fallback={null}>
            <HeroScene3D scrubProgressRef={scrubProgressRef} />
          </Suspense>
        </div>

        {/* Left Editorial Column (Reveals Smoothly on Scroll / Stacks Below on Mobile) */}
        <div className="aw-container" style={{ position: 'relative', zIndex: 4, pointerEvents: 'none' }}>
          <div ref={copyRef} className="aw-swiss-copy">
            <div style={{ marginBottom: 14 }}>
              <TechnicalTag tone="red">ASSETS WEBER // SOFTWARE, AI &amp; CREATIVE STUDIO</TechnicalTag>
            </div>

            <h2
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(2.8rem, 4.9vw, 4.7rem)',
                lineHeight: 0.9,
                letterSpacing: '0.02em',
                color: '#FFFFFF',
                margin: 0,
              }}
            >
              WE ENGINEER
              <br />
              THE DIGITAL{' '}
              <span style={{ color: '#FF174F' }}>FUTURE.</span>
            </h2>

            <p className="aw-section-body" style={{ marginTop: 18 }}>
              We build reliable software, smart AI tools, and creative digital products that help
              businesses work faster and grow.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 14,
                marginTop: 22,
              }}
            >
              <MagneticButton variant="primary" onClick={onExploreSolutions}>
                <span>EXPLORE SOLUTIONS</span>
                <ArrowRight size={15} />
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={onStartProject}>
                <span>START A PROJECT</span>
              </MagneticButton>
            </div>

            <div
              style={{
                marginTop: 28,
                paddingTop: 14,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px 18px',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.67rem',
                letterSpacing: '0.12em',
                color: '#9DA5B4',
              }}
            >
              <span><strong style={{ color: '#FF174F' }}>01</strong> SOLUTIONS</span>
              <span><strong style={{ color: '#FF174F' }}>02</strong> AI &amp; AUTOMATION</span>
              <span><strong style={{ color: '#FF174F' }}>03</strong> PRODUCTS</span>
              <span><strong style={{ color: '#FF174F' }}>04</strong> CREATIVE TECH</span>
              <span><strong style={{ color: '#FF174F' }}>05</strong> ACADEMY</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default FlagshipHero;
