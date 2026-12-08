import { Suspense, lazy, useState } from 'react';
import { ArrowRight, Layers, Sparkles, ShieldCheck, BarChart3 } from 'lucide-react';
import { ArchitecturalCard, FloatingTechPanel, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const ProductsScene3D = lazy(() => import('../../three/ProductsScene3D.jsx'));

const PROPRIETARY_PRODUCTS = [
  {
    id: 'aw-crm',
    name: 'Assets Weber CRM',
    status: 'In Development',
    tagline: 'Client pipelines, automated WhatsApp dispatch & milestone billing workspace.',
    description:
      'Proprietary relationship & project operations platform designed to centralize client briefs, quote approvals, team task handoffs, and payment tracking.',
    modules: ['Pipeline Stage Board', 'WhatsApp & Email Dispatch', 'Client Review Portal', 'Invoice & Ledger Sync'],
    previewRows: [
      { label: 'Client Intake Pipeline', tag: 'ACTIVE SPEC', progress: '84%' },
      { label: 'Automated Quote Generator', tag: 'UI COMPLETE', progress: '92%' },
      { label: 'Webhook Notification Engine', tag: 'TESTING', progress: '76%' },
    ],
  },
  {
    id: 'aw-ai-studio',
    name: 'Weber AI Studio',
    status: 'In Development',
    tagline: 'Visual prompt routing, knowledge retrieval & business agent orchestration.',
    description:
      'Internal and partner-ready AI orchestration platform for assembling custom customer support agents, document parsers, and safe tool-calling automation chains.',
    modules: ['Agent Graph Composer', 'Verified Document Store', 'Human Escalation Guardrails', 'Token & Latency Inspector'],
    previewRows: [
      { label: 'Multi-Step Tool Router', tag: 'INTERNAL ALPHA', progress: '80%' },
      { label: 'WhatsApp Agent Bridge', tag: 'TESTING', progress: '88%' },
      { label: 'Prompt Eval Harness', tag: 'IN BUILD', progress: '68%' },
    ],
  },
  {
    id: 'aw-biz-os',
    name: 'Unified Business OS',
    status: 'Concept',
    tagline: 'Modular company operating system uniting inventory, tasks, and invoices.',
    description:
      'Planned modular suite tailored for growing agencies and SMBs needing clean operational control over staffing, recurring deliverables, and financial reporting.',
    modules: ['Resource Scheduling', 'Deliverable Approvals', 'Tax & Receipt Exports', 'Audit Trail Logs'],
    previewRows: [
      { label: 'Core Data Model Schema', tag: 'ARCHITECTURE', progress: '60%' },
      { label: 'Role Access Matrix', tag: 'DESIGN SPEC', progress: '55%' },
      { label: 'Modular Widget Grid', tag: 'CONCEPT', progress: '40%' },
    ],
  },
  {
    id: 'aw-campus',
    name: 'Campus Management System',
    status: 'Concept',
    tagline: 'School & academy platform spanning admissions, attendance, LMS, and parents.',
    description:
      'Purpose-built software architecture for coaching centers, schools, and technical institutes to run enrollments, structured video lessons, attendance logs, and student portals.',
    modules: ['Student Lifecycle Registry', 'Cohort & LMS Delivery', 'Attendance & Alerts', 'Fee Receipt Portal'],
    previewRows: [
      { label: 'Academy LMS Foundation', tag: 'LIVE IN ACADEMY', progress: '90%' },
      { label: 'Admissions & Batch Tracker', tag: 'ARCHITECTURE', progress: '52%' },
      { label: 'Parent Notification Feed', tag: 'CONCEPT', progress: '35%' },
    ],
  },
];

export function ProductsPage({ onRequestEarlyAccess, onNavigate }) {
  const [selectedId, setSelectedId] = useState('aw-crm');
  const active = PROPRIETARY_PRODUCTS.find((p) => p.id === selectedId) || PROPRIETARY_PRODUCTS[0];

  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Full-Bleed Multicolor 3D Product Interface Gallery Hero */}
      <section
        className="aw-section-full aw-grid-bg"
        style={{
          position: 'relative',
          minHeight: 'clamp(560px, 76vh, 760px)',
          display: 'flex',
          alignItems: 'center',
          paddingTop: 120,
          paddingBottom: 64,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 72% 45%, rgba(69,212,131,0.1) 0%, rgba(145,100,255,0.08) 36%, #050505 74%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
          <Suspense fallback={null}>
            <ProductsScene3D alignRight={true} />
          </Suspense>
        </div>

        <div className="aw-exhibition-callouts" aria-hidden="true">
          <FloatingTechPanel
            tone="red"
            icon={Layers}
            label="AW CRM // IN DEVELOPMENT"
            code="pipeline.build({ clientPortal: true })"
            style={{ top: '20%', right: '5%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={BarChart3}
            label="BUSINESS OS // CONCEPT"
            code="modules.status('architecture-review')"
            style={{ bottom: '18%', right: '5%' }}
          />
        </div>

        <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
          <div style={{ maxWidth: 640 }}>
            <TechnicalTag tone="red">PAGE // PROPRIETARY SOFTWARE PRODUCTS</TechnicalTag>
            <h1
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3rem, 6.2vw, 5.6rem)',
                lineHeight: 0.92,
                color: '#FFFFFF',
                margin: '16px 0 14px',
              }}
            >
              ASSETS WEBER <span style={{ color: '#FF174F' }}>PRODUCT SUITE</span>
            </h1>
            <p className="aw-lead" style={{ marginBottom: 28, backgroundColor: 'rgba(5,5,5,0.52)', padding: '6px 10px 6px 0', borderRadius: 4 }}>
              Proprietary software platforms designed and engineered in-house by Assets Weber—separate from custom client services and presented with transparent development status.
            </p>
            <MagneticButton variant="secondary" onClick={() => onNavigate('solutions', '/solutions')}>
              <span>NEED CUSTOM SOFTWARE? SEE SOLUTIONS</span>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Product Interface Explorer (Brand UI) */}
      <section className="aw-section" style={{ backgroundColor: '#0A0A0D' }}>
        <div className="aw-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 14, marginBottom: 28 }}>
            {PROPRIETARY_PRODUCTS.map((prod) => {
              const selected = prod.id === active.id;
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setSelectedId(prod.id)}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 8,
                    textAlign: 'left',
                    backgroundColor: selected ? '#111116' : '#050505',
                    border: `1px solid ${selected ? '#FF174F' : 'rgba(255,255,255,0.08)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: selected ? '#FF174F' : '#92929B' }}>
                      {prod.id.toUpperCase()}
                    </span>
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: 3,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.6rem',
                        color: prod.status === 'In Development' ? '#FF174F' : '#92929B',
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      {prod.status}
                    </span>
                  </div>
                  <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.05rem', fontWeight: 600, color: '#FFFFFF' }}>
                    {prod.name}
                  </div>
                </button>
              );
            })}
          </div>

          <ArchitecturalCard
            style={{
              padding: 'clamp(24px, 4vw, 42px)',
              borderColor: 'rgba(255,23,79,0.34)',
              background: 'linear-gradient(155deg, #111116, #07070A)',
            }}
          >
            <div
              className="aw-products-showcase"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) minmax(300px, 1.15fr)',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <TechnicalTag tone="red">{active.status}</TechnicalTag>
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#92929B' }}>
                    OWNED SOFTWARE PLATFORM
                  </span>
                </div>

                <h2 style={{ fontFamily: 'var(--aw-font-display)', fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)', margin: '0 0 12px', color: '#FFF', lineHeight: 0.94 }}>
                  {active.name}
                </h2>
                <p style={{ margin: '0 0 14px', fontSize: '1.04rem', color: '#FF174F', fontWeight: 500 }}>
                  {active.tagline}
                </p>
                <p style={{ margin: '0 0 22px', fontSize: '0.94rem', lineHeight: 1.65, color: '#C4C4CC' }}>
                  {active.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 24 }}>
                  {active.modules.map((m) => (
                    <div
                      key={m}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 5,
                        backgroundColor: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                        color: '#E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Layers size={13} color="#FF174F" />
                      <span>{m}</span>
                    </div>
                  ))}
                </div>

                <MagneticButton
                  variant="primary"
                  onClick={() => onRequestEarlyAccess && onRequestEarlyAccess(active)}
                >
                  <span>JOIN EARLY ACCESS / PILOT</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              </div>

              <div
                style={{
                  backgroundColor: '#050505',
                  border: '1px solid rgba(255,23,79,0.34)',
                  borderRadius: 10,
                  overflow: 'hidden',
                  boxShadow: '0 28px 64px rgba(0,0,0,0.75)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    backgroundColor: '#111116',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#FF174F' }} />
                    <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.28)' }} />
                    <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.16)' }} />
                  </div>
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
                    preview://{active.id}.assetsweber.com
                  </span>
                  <Sparkles size={14} color="#FF174F" />
                </div>

                <div style={{ padding: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F' }}>
                        ARCHITECTURE PREVIEW // NOT YET PUBLICLY LAUNCHED
                      </div>
                      <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.1rem', color: '#FFFFFF', marginTop: 4 }}>
                        {active.name} Workspace
                      </div>
                    </div>
                    <ShieldCheck size={20} color="#FF174F" />
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    {active.previewRows.map((row) => (
                      <div
                        key={row.label}
                        style={{
                          padding: 14,
                          borderRadius: 6,
                          backgroundColor: '#0A0A0D',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontSize: '0.86rem', color: '#E2E8F0', fontWeight: 500 }}>{row.label}</span>
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F' }}>
                            {row.tag}
                          </span>
                        </div>
                        <div style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                          <div style={{ width: row.progress, height: '100%', backgroundColor: '#FF174F', borderRadius: 3 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </ArchitecturalCard>
        </div>
      </section>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
        @media (max-width: 920px) {
          .aw-products-showcase { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
