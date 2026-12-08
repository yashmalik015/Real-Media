import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Layers, ShieldCheck, BarChart3 } from 'lucide-react';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const ProductsScene3D = lazy(() => import('../three/ProductsScene3D.jsx'));

const PROPRIETARY_PRODUCTS = [
  {
    id: 'aw-crm',
    name: 'Assets Weber CRM',
    category: 'Customer Operations',
    status: 'In Development',
    description:
      'Proprietary client pipeline, automated WhatsApp transmission tracking, and project billing workspace.',
    features: ['Pipeline & Quote Tracking', 'Automated Follow-up Rules', 'Role-Based Client Portal'],
  },
  {
    id: 'aw-ai-suite',
    name: 'Weber AI Studio',
    category: 'AI Productivity',
    status: 'In Development',
    description:
      'Internal agent orchestration toolkit for building custom support bots, document analyzers, and workflows.',
    features: ['Prompt & Tool Routing', 'Knowledge Base Connectors', 'Audit & Safety Logs'],
  },
  {
    id: 'aw-biz-os',
    name: 'Unified Business OS',
    category: 'Enterprise Management',
    status: 'Concept',
    description:
      'Modular business management platform unifying team tasks, invoices, inventory records, and executive reporting.',
    features: ['Team Workload Control', 'Invoice & Ledger Modules', 'Custom API Webhooks'],
  },
  {
    id: 'aw-campus',
    name: 'Campus Management System',
    category: 'EdTech Software',
    status: 'Concept',
    description:
      'School and institution management software covering admissions, attendance, LMS modules, and parent portals.',
    features: ['Student & Faculty Records', 'Attendance & Fee Tracking', 'Course Delivery Portal'],
  },
];

export function SoftwareProductsSection({ onOpenProductsPage }) {
  const sectionRef = useRef(null);
  const [selectedId, setSelectedId] = useState('aw-crm');
  const active = PROPRIETARY_PRODUCTS.find((p) => p.id === selectedId) || PROPRIETARY_PRODUCTS[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-prod-reveal',
        { y: 42, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.68,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-prod-callout',
        { scale: 0.9, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.68,
          stagger: 0.14,
          ease: 'back.out(1.4)',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 74%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="products"
      ref={sectionRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: 'clamp(660px, 84vh, 880px)',
        display: 'flex',
        alignItems: 'center',
        paddingBlock: 'clamp(72px, 8vw, 112px)',
        backgroundColor: '#050505',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 72% 46%, rgba(69, 212, 131, 0.1) 0%, rgba(52, 120, 246, 0.08) 32%, #050505 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Full-Bleed Multicolor 3D Product Interface Gallery */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
        <Suspense fallback={null}>
          <ProductsScene3D alignRight={true} />
        </Suspense>
      </div>

      {/* Brand Telemetry Callouts */}
      <div className="aw-exhibition-callouts" aria-hidden="true">
        <FloatingTechPanel
          className="aw-prod-callout"
          tone="red"
          icon={Layers}
          label="ASSETS WEBER CRM // IN DEVELOPMENT"
          code="module.attach({ pipeline: 'quotes' })"
          style={{ top: '16%', right: '5%' }}
        />
        <FloatingTechPanel
          className="aw-prod-callout"
          tone="red"
          icon={BarChart3}
          label="BUSINESS OS // CONCEPT SPEC"
          code="ledger.compile({ status: 'planned' })"
          style={{ bottom: '20%', right: '34%' }}
        />
        <FloatingTechPanel
          className="aw-prod-callout"
          tone="red"
          icon={ShieldCheck}
          label="WEBER AI STUDIO // PROPRIETARY"
          code="suite.ownedBy('AssetsWeber')"
          style={{ bottom: '18%', right: '6%' }}
        />
      </div>

      {/* Left Foreground Brand UI */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ maxWidth: 620 }}>
          <div className="aw-prod-reveal" style={{ marginBottom: 18 }}>
            <TechnicalTag tone="red">DIVISION 03 // PROPRIETARY PRODUCTS</TechnicalTag>
          </div>

          <h2
            className="aw-prod-reveal"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3rem, 6vw, 5.2rem)',
              lineHeight: 0.9,
              color: '#FFFFFF',
              margin: '0 0 16px',
            }}
          >
            PROPRIETARY <span style={{ color: '#FF174F' }}>SOFTWARE</span>
            <br />
            BUILT IN-HOUSE.
          </h2>

          <p
            className="aw-prod-reveal"
            style={{
              fontFamily: 'var(--aw-font-body)',
              fontSize: '0.98rem',
              lineHeight: 1.62,
              color: '#C4C4CC',
              margin: '0 0 22px',
              backgroundColor: 'rgba(5, 5, 5, 0.56)',
              padding: '6px 10px 6px 0',
              borderRadius: 4,
            }}
          >
            Standalone software products owned and built by Assets Weber—separate from custom client delivery and clearly labeled by development stage.
          </p>

          <div className="aw-prod-reveal" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {PROPRIETARY_PRODUCTS.map((p) => {
              const selected = p.id === active.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 5,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    backgroundColor: selected ? '#FF174F' : 'rgba(17, 17, 22, 0.85)',
                    border: `1px solid ${selected ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                    color: selected ? '#FFFFFF' : '#92929B',
                    cursor: 'pointer',
                  }}
                >
                  {p.name}
                </button>
              );
            })}
          </div>

          <div
            className="aw-prod-reveal"
            style={{
              padding: 22,
              borderRadius: 10,
              backgroundColor: 'rgba(17, 17, 22, 0.88)',
              border: '1px solid rgba(255, 23, 79, 0.34)',
              backdropFilter: 'blur(16px)',
              marginBottom: 24,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
              <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
                {active.category.toUpperCase()}
              </span>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 3,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.64rem',
                  color: active.status === 'In Development' ? '#FF174F' : '#92929B',
                  backgroundColor: active.status === 'In Development' ? 'rgba(255,23,79,0.14)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${active.status === 'In Development' ? 'rgba(255,23,79,0.38)' : 'rgba(255,255,255,0.12)'}`,
                }}
              >
                {active.status}
              </span>
            </div>

            <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.9rem', color: '#FFFFFF', margin: '0 0 8px' }}>
              {active.name}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.9rem', lineHeight: 1.58, color: '#C4C4CC' }}>
              {active.description}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {active.features.map((f) => (
                <span key={f} style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FFFFFF' }}>
                  • {f}
                </span>
              ))}
            </div>
          </div>

          <div className="aw-prod-reveal">
            <MagneticButton variant="primary" onClick={onOpenProductsPage}>
              <span>OPEN PRODUCTS SHOWCASE</span>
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
