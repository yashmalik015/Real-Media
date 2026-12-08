import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Globe, Smartphone, Server, Cloud, ArrowUpRight } from 'lucide-react';
import { ArchitecturalCard, MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const SoftwareStackScene3D = lazy(() => import('../three/SoftwareStackScene3D.jsx'));

const SOFTWARE_CAPABILITIES = [
  {
    icon: Globe,
    title: 'Websites & Web Applications',
    detail: 'High-performance marketing websites, customer portals, and interactive dashboards.',
  },
  {
    icon: Smartphone,
    title: 'Android & iOS Apps',
    detail: 'Cross-platform mobile apps engineered for smooth daily workflows and retention.',
  },
  {
    icon: Server,
    title: 'Custom Software & APIs',
    detail: 'Backend services, database architecture, payment webhooks & secure role auth.',
  },
  {
    icon: Cloud,
    title: 'Cloud Systems & UI/UX',
    detail: 'Modular design systems, storage pipelines & fault-tolerant cloud deployments.',
  },
];

export function TechSolutionsSection({ onPickService, onExploreSolutionsPage }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-sol-left',
        { x: -56, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 80%', once: true },
        }
      );

      gsap.fromTo(
        '.aw-sol-right',
        { x: 64, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );

      gsap.fromTo(
        '.aw-sol-tile',
        { y: -26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.1,
          ease: 'power2.out',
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
      className="aw-section aw-grid-bg"
      style={{
        backgroundColor: '#07090E',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 02 // DIVISION 01: TECHNOLOGY SOLUTIONS"
          title="SOFTWARE ENGINEERED FROM CODE TO CLOUD."
          accentWord="CODE TO CLOUD."
          tone="blue"
          subtitle="We architect responsive web platforms, Android/iOS mobile applications, secure APIs, and scalable databases built around real operational goals."
          rightSlot={
            <MagneticButton variant="blue" onClick={onExploreSolutionsPage}>
              <span>OPEN SOLUTIONS PAGE</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          }
        />

        <div
          className="aw-sol-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.08fr) minmax(300px, 0.92fr)',
            gap: 28,
            alignItems: 'stretch',
          }}
        >
          {/* Left: 4 Engineering Capability Cards entering from Top / Left */}
          <div className="aw-sol-left" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 16 }}>
            {SOFTWARE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <ArchitecturalCard
                  key={cap.title}
                  tone="blue"
                  className="aw-sol-tile"
                  onClick={() => onPickService && onPickService('Web Development')}
                  style={{ padding: 22, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 6,
                        backgroundColor: 'rgba(52, 120, 246, 0.14)',
                        border: '1px solid rgba(0, 213, 255, 0.35)',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#00D5FF',
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <h3 style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.08rem', fontWeight: 600, color: '#FFFFFF', margin: 0 }}>
                      {cap.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.58, color: '#9DA5B4' }}>
                      {cap.detail}
                    </p>
                  </div>
                </ArchitecturalCard>
              );
            })}
          </div>

          {/* Right: 3D Software Architecture & Cloud Stack Scene */}
          <div
            className="aw-sol-right"
            style={{
              minHeight: 370,
              borderRadius: 10,
              backgroundColor: '#05070B',
              border: '1px solid rgba(52, 120, 246, 0.34)',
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
              }}
            >
              <TechnicalTag tone="cyan">3D APPLICATION + CLOUD ARCHITECTURE</TechnicalTag>
            </div>
            <Suspense fallback={null}>
              <SoftwareStackScene3D />
            </Suspense>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .aw-sol-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
