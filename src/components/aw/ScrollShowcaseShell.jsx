import { Suspense, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

/**
 * ScrollShowcaseShell — Unified center-stage 3D showcase wrapper used across
 * all homepage divisions and internal page heroes.
 * - Starts with a LARGE centered 3D centerpiece + clean top heading.
 * - As the user scrolls, GSAP pins (on desktop) and scrubs the 3D scene through
 *   exploded disassembly & reassembly while smoothly animating the description block
 *   into view on the left/right or bottom.
 * - Static `outerRef` prevents React `removeChild` errors against GSAP pin-spacers.
 */
export function ScrollShowcaseShell({
  id,
  gradient,
  textSide = 'left', // 'left' | 'right' | 'center'
  isPageHero = false,
  eyebrow,
  introTitle,
  introAccentWord,
  pinEnd = '+=120%',
  onProgress,
  SceneComponent,
  sceneProps = {},
  children,
}) {
  const outerRef = useRef(null);
  const pinRef = useRef(null);
  const introRef = useRef(null);
  const copyRef = useRef(null);
  const scrubProgressRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.innerWidth >= 960;

    if (reduced) {
      scrubProgressRef.current = 0.5;
      if (introRef.current) introRef.current.style.opacity = '0';
      if (copyRef.current) {
        copyRef.current.style.opacity = '1';
        copyRef.current.style.transform = 'none';
        copyRef.current.style.pointerEvents = 'auto';
      }
      return;
    }

    const applyVisualProgress = (p) => {
      scrubProgressRef.current = p;
      if (onProgress) onProgress(p);

      if (isDesktop) {
        // Intro title sits clean at top on arrival (`p = 0..0.18`), fades up as copy arrives
        if (introRef.current) {
          const introFade = Math.max(0, Math.min(1, 1 - (p - 0.06) / 0.16));
          introRef.current.style.opacity = String(introFade);
          introRef.current.style.transform = `translate3d(-50%, ${((1 - introFade) * -18).toFixed(1)}px, 0)`;
        }

        // Description slides & fades smoothly into place (`p = 0.16 -> 0.42`)
        if (copyRef.current) {
          const copyT = Math.max(0, Math.min(1, (p - 0.14) / 0.28));
          const eased = 1 - Math.pow(1 - copyT, 3);
          const slideX = textSide === 'right' ? (1 - eased) * 44 : textSide === 'left' ? (1 - eased) * -44 : 0;
          const slideY = textSide === 'center' ? (1 - eased) * 32 : (1 - eased) * 14;
          copyRef.current.style.opacity = String(eased);
          copyRef.current.style.transform = `translate3d(${slideX.toFixed(1)}px, ${slideY.toFixed(1)}px, 0)`;
          copyRef.current.style.pointerEvents = eased > 0.35 ? 'auto' : 'none';
        }
      }
    };

    const ctx = gsap.context(() => {
      if (isDesktop) {
        applyVisualProgress(0);
        ScrollTrigger.create({
          trigger: pinRef.current,
          start: isPageHero ? 'top top' : 'top 64px',
          end: pinEnd,
          pin: true,
          scrub: 0.78,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyVisualProgress(self.progress),
        });
      } else {
        // Mobile / Tablet: no viewport lock, scroll controls 3D explosion + description fade-up cleanly
        ScrollTrigger.create({
          trigger: pinRef.current,
          start: 'top 85%',
          end: 'bottom 20%',
          scrub: 0.65,
          onUpdate: (self) => {
            scrubProgressRef.current = self.progress;
            if (onProgress) onProgress(self.progress);
          },
        });
        if (copyRef.current) {
          gsap.fromTo(
            copyRef.current,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: copyRef.current, start: 'top 88%', once: true },
            }
          );
        }
      }
    }, outerRef);

    return () => ctx.revert();
  }, [isPageHero, onProgress, pinEnd, textSide]);

  const renderIntroHeading = () => {
    if (!introTitle) return null;
    if (!introAccentWord || !introTitle.includes(introAccentWord)) return introTitle;
    const parts = introTitle.split(introAccentWord);
    return (
      <>
        {parts[0]}
        <span style={{ color: '#FF174F' }}>{introAccentWord}</span>
        {parts.slice(1).join(introAccentWord)}
      </>
    );
  };

  return (
    <div ref={outerRef}>
      <section
        id={id}
        ref={pinRef}
        className="aw-split-section"
        style={{
          minHeight: isPageHero ? 'min(96dvh, 840px)' : 'min(92dvh, 800px)',
          paddingTop: isPageHero ? 96 : 72,
          paddingBottom: 48,
          background: gradient,
        }}
      >
        {/* Top Centered Showcase Heading (Visible immediately at scroll = 0 over large centered 3D centerpiece) */}
        {introTitle && (
          <div
            ref={introRef}
            className="aw-showcase-intro"
            style={{
              position: 'absolute',
              top: isPageHero ? 90 : 32,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(92vw, 780px)',
              textAlign: 'center',
              zIndex: 5,
              pointerEvents: 'none',
            }}
          >
            {eyebrow && (
              <div style={{ marginBottom: 8 }}>
                <TechnicalTag tone="red">{eyebrow}</TechnicalTag>
              </div>
            )}
            <h2
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)',
                lineHeight: 0.96,
                letterSpacing: '0.025em',
                color: '#FFFFFF',
                margin: 0,
              }}
            >
              {renderIntroHeading()}
            </h2>
          </div>
        )}

        {/* Full-Frame Interactive Centered->Exploding 3D Stage */}
        <div className="aw-stage-fullframe">
          <Suspense fallback={null}>
            {SceneComponent ? (
              <SceneComponent {...sceneProps} scrubProgressRef={scrubProgressRef} />
            ) : null}
          </Suspense>
        </div>

        {/* Scroll-Animated Description Panel */}
        <div className="aw-container" style={{ position: 'relative', zIndex: 4, pointerEvents: 'none' }}>
          <div
            ref={copyRef}
            className={
              textSide === 'right'
                ? 'aw-swiss-copy aw-swiss-copy--right'
                : textSide === 'center'
                ? 'aw-swiss-copy aw-swiss-copy--center'
                : 'aw-swiss-copy'
            }
            style={{ opacity: 0 }}
          >
            {children}
          </div>
        </div>
      </section>
    </div>
  );
}

export default ScrollShowcaseShell;
