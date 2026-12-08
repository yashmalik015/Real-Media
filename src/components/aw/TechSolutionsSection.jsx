import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Globe, Smartphone, Server, Cloud, ArrowUpRight, Database } from 'lucide-react';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const SoftwareStackScene3D = lazy(() => import('../three/SoftwareStackScene3D.jsx'));

const SOLUTION_LINKS = [
  { label: 'Web Applications', service: 'Web Development', icon: Globe },
  { label: 'Android & iOS Apps', service: 'Mobile Apps', icon: Smartphone },
  { label: 'Backend & APIs', service: 'Web Development', icon: Server },
  { label: 'Cloud & UI/UX Systems', service: 'Web Development', icon: Cloud },
];

export function TechSolutionsSection({ onPickService, onExploreSolutionsPage }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-sol-copy',
        { x: -64, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );

      gsap.fromTo(
        '.aw-sol-callout',
        { y: -32, x: 28, opacity: 0 },
        {
          y: 0,
          x: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 74%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="tech-solutions"
      ref={sectionRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: 'clamp(640px, 82vh, 840px)',
        display: 'flex',
        alignItems: 'center',
        paddingBlock: 'clamp(72px, 8vw, 110px)',
        backgroundColor: '#050505',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Atmospheric 3D-object halo (multicolor lighting localized behind 3D software scene) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 74% 48%, rgba(52, 120, 246, 0.12) 0%, rgba(0, 213, 255, 0.06) 28%, #050505 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Full-Bleed Multicolor 3D Application Assembly Stage */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
        <Suspense fallback={null}>
          <SoftwareStackScene3D alignRight={true} />
        </Suspense>
      </div>

      {/* Brand-styled Floating Technical Info Panels */}
      <div className="aw-exhibition-callouts" aria-hidden="true">
        <FloatingTechPanel
          className="aw-sol-callout"
          tone="red"
          icon={Server}
          label="API // APPLICATION LAYER"
          code="gateway.route({ rest, ws: 'active' })"
          style={{ top: '16%', right: '6%' }}
        />
        <FloatingTechPanel
          className="aw-sol-callout"
          tone="red"
          icon={Database}
          label="DATABASE // CONNECTED"
          code="cluster.sync({ replicas: 'verified' })"
          style={{ bottom: '20%', right: '34%' }}
        />
        <FloatingTechPanel
          className="aw-sol-callout"
          tone="red"
          icon={Smartphone}
          label="FRONTEND // WEB + MOBILE"
          code="client.render({ target: 'cross-platform' })"
          style={{ bottom: '18%', right: '4%' }}
        />
      </div>

      {/* Left Foreground Brand UI */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ maxWidth: 620 }}>
          <div className="aw-sol-copy" style={{ marginBottom: 18 }}>
            <TechnicalTag tone="red">DIVISION 01 // TECHNOLOGY SOLUTIONS</TechnicalTag>
          </div>

          <h2
            className="aw-sol-copy"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3rem, 6.2vw, 5.4rem)',
              lineHeight: 0.9,
              color: '#FFFFFF',
              margin: '0 0 18px',
            }}
          >
            SOFTWARE <span style={{ color: '#FF174F' }}>APPLICATIONS</span>
            <br />
            BUILT TO PERFORM.
          </h2>

          <p
            className="aw-sol-copy"
            style={{
              fontFamily: 'var(--aw-font-body)',
              fontSize: 'clamp(0.98rem, 1.25vw, 1.12rem)',
              lineHeight: 1.65,
              color: '#C4C4CC',
              margin: '0 0 26px',
              backgroundColor: 'rgba(5, 5, 5, 0.56)',
              padding: '6px 10px 6px 0',
              borderRadius: 4,
            }}
          >
            Floating browser windows, cross-platform Android &amp; iOS interfaces, API gateways, and resilient databases assembled into production business systems.
          </p>

          <div
            className="aw-sol-copy"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 10,
              marginBottom: 28,
            }}
          >
            {SOLUTION_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onPickService && onPickService(item.service)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '11px 14px',
                    borderRadius: 6,
                    backgroundColor: 'rgba(17, 17, 22, 0.86)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                    color: '#FFFFFF',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.74rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={15} color="#FF174F" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="aw-sol-copy" style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <MagneticButton variant="primary" onClick={onExploreSolutionsPage}>
              <span>EXPLORE SOLUTIONS PAGE</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </section>
  );
}
