import { ArrowUpRight } from 'lucide-react';
import { ArchitecturalCard, MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

const PROPRIETARY_PRODUCTS = [
  {
    id: 'aw-crm',
    name: 'Assets Weber CRM',
    category: 'Customer Operations',
    status: 'In Development',
    description:
      'Proprietary client pipeline, automated lead scoring, WhatsApp transmission tracking, and project billing workspace.',
    features: ['Pipeline & Quote Tracking', 'Automated Follow-up Rules', 'Role-Based Client Portal'],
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
    id: 'aw-ai-suite',
    name: 'Weber AI Studio',
    category: 'AI Productivity',
    status: 'In Development',
    description:
      'Internal agent orchestration toolkit for building custom support bots, document analyzers, and automated workflows.',
    features: ['Prompt & Tool Routing', 'Knowledge Base Connectors', 'Audit & Safety Logs'],
  },
  {
    id: 'aw-campus',
    name: 'Campus Management System',
    category: 'EdTech Software',
    status: 'Concept',
    description:
      'Comprehensive school and institution management software covering admissions, attendance, LMS modules, and parent portals.',
    features: ['Student & Faculty Records', 'Attendance & Fee Tracking', 'Course Delivery Portal'],
  },
];

export function SoftwareProductsSection({ onRequestEarlyAccess }) {
  return (
    <section
      id="products"
      className="aw-section"
      style={{
        backgroundColor: '#0A0A0D',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 06 // PROPRIETARY SOFTWARE"
          title="SOFTWARE BUILT TO SCALE."
          accentWord="SCALE."
          subtitle="Software products owned and engineered by Assets Weber—clearly separated from custom client services, with transparent development status."
          rightSlot={
            <MagneticButton variant="secondary" onClick={onRequestEarlyAccess}>
              <span>EXPLORE OUR PRODUCTS</span>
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
              <ArchitecturalCard key={prod.id} style={{ padding: 24 }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', gap: 20 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                      <TechnicalTag>{prod.category}</TechnicalTag>
                      <span
                        style={{
                          padding: '4px 9px',
                          borderRadius: 3,
                          fontFamily: 'var(--aw-font-mono)',
                          fontSize: '0.65rem',
                          fontWeight: 600,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: isDev ? '#FF174F' : '#92929B',
                          backgroundColor: isDev ? 'rgba(255, 23, 79, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                          border: `1px solid ${isDev ? 'rgba(255, 23, 79, 0.35)' : 'rgba(255, 255, 255, 0.1)'}`,
                        }}
                      >
                        {prod.status}
                      </span>
                    </div>

                    {/* Architectural UI Preview Window */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 5,
                        backgroundColor: '#050507',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        marginBottom: 18,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B' }}>
                          {prod.id.toUpperCase()} // UI PREVIEW
                        </span>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isDev ? '#FF174F' : '#555562' }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
                        <div style={{ height: 40, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }} />
                        <div style={{ height: 40, borderRadius: 3, backgroundColor: 'rgba(255,23,79,0.08)', border: '1px solid rgba(255,23,79,0.2)' }} />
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
                    <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, color: '#92929B' }}>
                      {prod.description}
                    </p>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: 14 }}>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {prod.features.map((f) => (
                        <li key={f} style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#C4C4CC', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 4, height: 4, backgroundColor: '#FF174F' }} />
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
