import { Suspense, lazy, useState } from 'react';
import {
  Globe,
  Smartphone,
  Server,
  Bot,
  Workflow,
  Cloud,
  Layers,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Database,
} from 'lucide-react';
import { ArchitecturalCard, FloatingTechPanel, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const SoftwareStackScene3D = lazy(() => import('../../three/SoftwareStackScene3D.jsx'));

const SOLUTION_PILLARS = [
  {
    id: 'web',
    code: 'SYS // 01',
    title: 'Websites & Web Applications',
    serviceMatch: 'Web Development',
    icon: Globe,
    headline: 'High-speed, conversion-ready web platforms & interactive portals.',
    capabilities: [
      'Marketing sites, interactive 3D landing experiences & brand portals',
      'React / Next.js Single-Page & SSR customer dashboards',
      'Role-based admin workspaces, CMS pipelines & payment flows',
      'Accessibility-first, mobile-responsive & Core Web Vitals tuned',
    ],
    stack: ['React / Next.js', 'TypeScript', 'Node.js / Express', 'MongoDB / PostgreSQL', 'Three.js'],
  },
  {
    id: 'mobile',
    code: 'SYS // 02',
    title: 'Android & iOS Applications',
    serviceMatch: 'Mobile Apps',
    icon: Smartphone,
    headline: 'Cross-platform & native mobile products built for daily reliability.',
    capabilities: [
      'Startup MVPs & consumer mobile applications',
      'Real-time push notifications, offline sync & media playback',
      'Clean mobile UX architecture engineered for retention',
      'API backend integration & App Store / Play Store deployment support',
    ],
    stack: ['React Native / Expo', 'REST & WebSockets', 'Firebase Auth', 'Cloud Storage'],
  },
  {
    id: 'custom-api',
    code: 'SYS // 03',
    title: 'Custom Software, APIs & Cloud',
    serviceMatch: 'Web Development',
    icon: Server,
    headline: 'Tailored internal tools, REST/GraphQL gateways & scalable cloud infrastructure.',
    capabilities: [
      'Secure JWT & OAuth authentication backends',
      'Modular database schema design & migration pipelines',
      'Third-party payment, storage & messaging webhook integrations',
      'Custom SaaS multi-tenant architecture & reporting engines',
    ],
    stack: ['Node.js', 'PostgreSQL / MongoDB', 'Docker / Cloud', 'Google Drive / S3'],
  },
  {
    id: 'ai-agents',
    code: 'SYS // 04',
    title: 'AI Agents & Intelligent Chatbots',
    serviceMatch: 'AI Solutions',
    icon: Bot,
    headline: 'Context-aware AI assistants embedded directly into customer & internal workflows.',
    capabilities: [
      'Customer support bots trained on verified company knowledge bases',
      'Lead qualification assistants & conversational intake routing',
      'Document parsing, summarization & structured extraction pipelines',
      'Human-handoff guardrails & audit logging',
    ],
    stack: ['LLM Orchestration', 'Tool Calling', 'Vector Retrieval', 'Streaming APIs'],
  },
  {
    id: 'automation',
    code: 'SYS // 05',
    title: 'WhatsApp & Business Workflow Automation',
    serviceMatch: 'Automation',
    icon: Workflow,
    headline: 'Eliminate repetitive manual tasks across sales, billing & operations.',
    capabilities: [
      'WhatsApp automated customer inquiries & status notifications',
      'CRM lead capture, quote generation & follow-up sequences',
      'Invoice generation, payment confirmations & internal alerts',
      'Cross-app webhook bridges connecting forms, sheets & databases',
    ],
    stack: ['WhatsApp APIs', 'Event Webhooks', 'Scheduled Workers', 'CRM Sync'],
  },
  {
    id: 'ui-ux',
    code: 'SYS // 06',
    title: 'UI/UX Engineering & Systems',
    serviceMatch: 'Branding',
    icon: Layers,
    headline: 'Design systems, interactive prototypes & technical product interfaces.',
    capabilities: [
      'Component token systems & responsive multi-breakpoint specs',
      'Interactive clickable prototypes before engineering sprint kickoff',
      'Brand identity alignment across web, mobile & marketing collateral',
      'Motion choreography & 3D spatial product storytelling',
    ],
    stack: ['Design Tokens', 'Figma Systems', 'CSS Architecture', 'GSAP Motion'],
  },
];

export function SolutionsPage({ onPickService, onStartProject, onNavigate }) {
  const [selectedId, setSelectedId] = useState('web');
  const active = SOLUTION_PILLARS.find((p) => p.id === selectedId) || SOLUTION_PILLARS[0];
  const ActiveIcon = active.icon;

  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Full-Bleed Multicolor 3D Software Architecture Hero with Brand UI */}
      <section
        className="aw-section-full aw-grid-bg"
        style={{
          position: 'relative',
          minHeight: 'clamp(580px, 78vh, 780px)',
          display: 'flex',
          alignItems: 'center',
          paddingTop: 120,
          paddingBottom: 72,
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
              'radial-gradient(circle at 72% 45%, rgba(52,120,246,0.14) 0%, rgba(0,213,255,0.06) 32%, #050505 72%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
          <Suspense fallback={null}>
            <SoftwareStackScene3D alignRight={true} />
          </Suspense>
        </div>

        <div className="aw-exhibition-callouts" aria-hidden="true">
          <FloatingTechPanel
            tone="red"
            icon={Cloud}
            label="CLOUD // AUTO-SCALE"
            code="services.deploy({ region: 'edge' })"
            style={{ top: '20%', right: '5%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={Database}
            label="DATABASE // CONNECTED"
            code="schema.migrate({ zeroDowntime: true })"
            style={{ bottom: '18%', right: '34%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={Smartphone}
            label="MOBILE // IOS + ANDROID"
            code="build.compile({ platform: 'native' })"
            style={{ bottom: '18%', right: '5%' }}
          />
        </div>

        <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
          <div style={{ maxWidth: 640 }}>
            <TechnicalTag tone="red">PAGE // SOLUTIONS &amp; ENGINEERING</TechnicalTag>
            <h1
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3.1rem, 6.4vw, 5.8rem)',
                lineHeight: 0.92,
                color: '#FFFFFF',
                margin: '16px 0 18px',
              }}
            >
              SOFTWARE &amp; AI <span style={{ color: '#FF174F' }}>ENGINEERED</span> FOR REAL OPERATIONS.
            </h1>
            <p className="aw-lead" style={{ marginBottom: 28, backgroundColor: 'rgba(5,5,5,0.52)', padding: '6px 10px 6px 0', borderRadius: 4 }}>
              From customer-facing websites and native mobile apps to backend APIs, AI agents, and automated business workflows—Assets Weber architects cohesive systems end to end.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <MagneticButton variant="primary" onClick={onStartProject}>
                <span>START A SOLUTION BUILD</span>
                <ArrowRight size={15} />
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => onNavigate('portfolio', '/work')}>
                <span>INSPECT DELIVERED WORK</span>
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Solution Architecture Explorer */}
      <section className="aw-section" style={{ backgroundColor: '#0A0A0D' }}>
        <div className="aw-container">
          <div style={{ marginBottom: 32 }}>
            <TechnicalTag tone="red">ARCHITECTURE CATALOGUE</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 12 }}>
              EXPLORE EVERY <span style={{ color: '#FF174F' }}>CAPABILITY</span> LAYER
            </h2>
          </div>

          <div
            className="aw-solutions-split"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(260px, 0.9fr) minmax(0, 1.35fr)',
              gap: 24,
              alignItems: 'start',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {SOLUTION_PILLARS.map((item) => {
                const Icon = item.icon;
                const isSelected = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '15px 18px',
                      borderRadius: 8,
                      textAlign: 'left',
                      backgroundColor: isSelected ? '#111116' : '#050505',
                      border: `1px solid ${isSelected ? '#FF174F' : 'rgba(255,255,255,0.08)'}`,
                      color: '#FFFFFF',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 6,
                          display: 'grid',
                          placeItems: 'center',
                          backgroundColor: isSelected ? 'rgba(255,23,79,0.16)' : 'rgba(255,255,255,0.04)',
                          color: isSelected ? '#FF174F' : '#92929B',
                        }}
                      >
                        <Icon size={17} />
                      </span>
                      <div>
                        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: isSelected ? '#FF174F' : '#92929B' }}>
                          {item.code}
                        </div>
                        <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '0.98rem', fontWeight: 600 }}>
                          {item.title}
                        </div>
                      </div>
                    </div>
                    <ArrowRight size={15} color={isSelected ? '#FF174F' : '#687082'} />
                  </button>
                );
              })}
            </div>

            <ArchitecturalCard style={{ padding: 'clamp(24px, 4vw, 38px)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <TechnicalTag tone="red">{active.code}</TechnicalTag>
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
                    CUSTOM CLIENT DELIVERY
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      display: 'grid',
                      placeItems: 'center',
                      backgroundColor: 'rgba(255,23,79,0.14)',
                      border: '1px solid rgba(255,23,79,0.38)',
                      color: '#FF174F',
                    }}
                  >
                    <ActiveIcon size={22} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: 'clamp(2rem, 3.6vw, 3rem)', color: '#FFF', margin: 0, lineHeight: 0.96 }}>
                    {active.title.toUpperCase()}
                  </h3>
                </div>

                <p style={{ margin: 0, fontSize: '1.05rem', lineHeight: 1.6, color: '#D4DAE6' }}>
                  {active.headline}
                </p>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 18 }}>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', marginBottom: 12, letterSpacing: '0.14em' }}>
                    DELIVERABLES &amp; SYSTEM SCOPE
                  </div>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {active.capabilities.map((cap) => (
                      <div key={cap} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.94rem', color: '#C4C4CC' }}>
                        <CheckCircle2 size={16} color="#FF174F" style={{ flexShrink: 0, marginTop: 3 }} />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {active.stack.map((tech) => (
                    <span
                      key={tech}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 4,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.7rem',
                        color: '#D4DAE6',
                        backgroundColor: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 10 }}>
                  {onPickService && (
                    <MagneticButton variant="primary" onClick={() => onPickService(active.serviceMatch)}>
                      <span>VIEW PACKAGES &amp; DETAILS</span>
                      <ArrowUpRight size={15} />
                    </MagneticButton>
                  )}
                  <MagneticButton variant="secondary" onClick={onStartProject}>
                    <span>REQUEST CUSTOM QUOTE</span>
                  </MagneticButton>
                </div>
              </div>
            </ArchitecturalCard>
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
        @media (max-width: 960px) {
          .aw-solutions-split { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
