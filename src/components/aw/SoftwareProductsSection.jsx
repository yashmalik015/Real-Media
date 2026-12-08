import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { ArchitecturalCard, MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const PROPRIETARY_PRODUCTS = [
  {
    id: 'aw-crm',
    name: 'Assets Weber CRM',
    category: 'Customer Operations',
    status: 'In Development',
    tone: 'blue',
    color: '#3478F6',
    description:
      'Proprietary client pipeline, automated WhatsApp transmission tracking, and project billing workspace.',
    features: ['Pipeline & Quote Tracking', 'Automated Follow-up Rules', 'Role-Based Client Portal'],
  },
  {
    id: 'aw-ai-suite',
    name: 'Weber AI Studio',
    category: 'AI Productivity',
    status: 'In Development',
    tone: 'purple',
    color: '#9164FF',
    description:
      'Internal agent orchestration toolkit for building custom support bots, document analyzers, and workflows.',
    features: ['Prompt & Tool Routing', 'Knowledge Base Connectors', 'Audit & Safety Logs'],
  },
  {
    id: 'aw-biz-os',
    name: 'Unified Business OS',
    category: 'Enterprise Management',
    status: 'Concept',
    tone: 'green',
    color: '#45D483',
    description:
      'Modular business management platform unifying team tasks, invoices, inventory records, and executive reporting.',
    features: ['Team Workload Control', 'Invoice & Ledger Modules', 'Custom API Webhooks'],
  },
  {
    id: 'aw-campus',
    name: 'Campus Management System',
    category: 'EdTech Software',
    status: 'Concept',
    tone: 'orange',
    color: '#FF963D',
    description:
      'School and institution management software covering admissions, attendance, LMS modules, and parent portals.',
    features: ['Student & Faculty Records', 'Attendance & Fee Tracking', 'Course Delivery Portal'],
  },
];

export function SoftwareProductsSection({ onOpenProductsPage }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-prod-card',
        { y: 54, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.68,
          stagger: 0.11,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="products"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#0A0C12',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 04 // DIVISION 03: PROPRIETARY SOFTWARE"
          title="SOFTWARE BUILT TO SCALE."
          accentWord="BUILT TO SCALE."
          tone="green"
          subtitle="Proprietary products owned and developed in-house by Assets Weber—clearly separate from custom client work and marked transparently by current stage."
          rightSlot={
            <MagneticButton variant="green" onClick={onOpenProductsPage}>
              <span>EXPLORE PRODUCTS PAGE</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          }
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
            gap: 20,
          }}
        >
          {PROPRIETARY_PRODUCTS.map((prod) => {
            const isDev = prod.status === 'In Development';
            return (
              <ArchitecturalCard key={prod.id} tone={prod.tone} className="aw-prod-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', gap: 20 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                      <TechnicalTag tone={prod.tone}>{prod.category}</TechnicalTag>
                      <span
                        style={{
                          padding: '4px 9px',
                          borderRadius: 3,
                          fontFamily: 'var(--aw-font-mono)',
                          fontSize: '0.65rem',
                          fontWeight: 600,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: isDev ? prod.color : '#9DA5B4',
                          backgroundColor: isDev ? `${prod.color}1e` : 'rgba(255, 255, 255, 0.04)',
                          border: `1px solid ${isDev ? `${prod.color}55` : 'rgba(255, 255, 255, 0.1)'}`,
                        }}
                      >
                        {prod.status}
                      </span>
                    </div>

                    {/* Domain-colored Architectural UI Window Mockup */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 5,
                        backgroundColor: '#05070B',
                        border: `1px solid ${prod.color}38`,
                        marginBottom: 18,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#9DA5B4' }}>
                          {prod.id.toUpperCase()} // UI PREVIEW
                        </span>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: prod.color }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
                        <div style={{ height: 42, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }} />
                        <div style={{ height: 42, borderRadius: 3, backgroundColor: `${prod.color}1c`, border: `1px solid ${prod.color}44` }} />
                      </div>
                    </div>

                    <h3
                      style={{
                        fontFamily: 'var(--aw-font-display)',
                        fontSize: '1.9rem',
                        letterSpacing: '0.03em',
                        color: '#FFFFFF',
                        margin: '0 0 8px',
                      }}
                    >
                      {prod.name}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, color: '#9DA5B4' }}>
                      {prod.description}
                    </p>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: 14 }}>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {prod.features.map((f) => (
                        <li key={f} style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#D4DAE6', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 5, height: 5, borderRadius: 1, backgroundColor: prod.color }} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </ArchitecturalCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
