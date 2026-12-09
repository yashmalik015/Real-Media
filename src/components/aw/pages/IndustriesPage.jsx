import { lazy, useState } from 'react';
import {
  GraduationCap,
  ShoppingBag,
  Rocket,
  HeartPulse,
  Hotel,
  Building2,
  Clapperboard,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

const IndustriesScene3D = lazy(() => import('../../three/IndustriesScene3D.jsx'));

const SECTOR_ENVIRONMENTS = [
  {
    id: 'education',
    name: 'Education & Institutions',
    halo: 'rgba(0,213,255,0.14)',
    icon: GraduationCap,
    worldLabel: '3D DIGITAL CLASSROOM // LMS + PORTALS',
    challenge: 'Disconnected admissions spreadsheets, static websites, manual attendance, and scattered video lectures.',
    blueprint: [
      'Custom LMS Portals with gated modules & Google Drive/HLS playback',
      'Student & Parent portals with progress certificates',
      'Automated WhatsApp admissions inquiry & fee reminder bots',
    ],
    recommended: ['Web Applications', 'Assets Weber Academy Tech', 'WhatsApp Automation'],
  },
  {
    id: 'retail',
    name: 'Retail & Commerce',
    halo: 'rgba(255,150,61,0.14)',
    icon: ShoppingBag,
    worldLabel: '3D SMART COMMERCE // KIOSK + INVENTORY',
    challenge: 'High drop-off storefronts, overwhelmed WhatsApp customer chats, and slow manual invoice prep.',
    blueprint: [
      'Fast product catalogs & conversion-tuned web storefronts',
      '24/7 WhatsApp order inquiry & catalog assistant agents',
      'Inventory sync dashboards & automated order receipts',
    ],
    recommended: ['Web Development', 'AI Support Bots', 'Workflow Automation'],
  },
  {
    id: 'startups',
    name: 'Startups & Founders',
    halo: 'rgba(52,120,246,0.14)',
    icon: Rocket,
    worldLabel: '3D VENTURE INFRASTRUCTURE // CLOUD + API',
    challenge: 'Month-long MVP backlogs delaying user validation, investor demos, and iterative launches.',
    blueprint: [
      'Full-stack web + mobile MVPs with clean scalable schemas',
      'Production APIs, JWT auth, and subscription/payment readiness',
      'Interactive 3D product showcases for high-impact launches',
    ],
    recommended: ['Web Apps', 'Mobile Apps', 'Custom Software & APIs'],
  },
  {
    id: 'healthcare',
    name: 'Healthcare & Clinics',
    halo: 'rgba(69,212,131,0.14)',
    icon: HeartPulse,
    worldLabel: '3D MEDICAL TELEMETRY // BOOKING + INTAKE',
    challenge: 'Missed bookings, phone-heavy reception queues, and scattered patient intake records.',
    blueprint: [
      'Patient booking portals & structured digital intake forms',
      'Automated appointment confirmation & WhatsApp follow-up flows',
      'Doctor schedule & service showcase platforms',
    ],
    recommended: ['Booking Portals', 'AI Triage Assistants', 'Cloud Backends'],
  },
  {
    id: 'hospitality',
    name: 'Hospitality & Travel',
    halo: 'rgba(145,100,255,0.14)',
    icon: Hotel,
    worldLabel: '3D CONCIERGE HUB // DIRECT BOOKING',
    challenge: 'Lost direct bookings to aggregators and unanswered after-hours guest questions.',
    blueprint: [
      'Direct reservation websites with rich video & spatial storytelling',
      'Multi-lingual AI concierge chatbots on web & WhatsApp',
      'Automated feedback collection & CRM guest tagging',
    ],
    recommended: ['Direct Booking Web', 'AI Concierge', 'Cinematic Brand Film'],
  },
  {
    id: 'real-estate',
    name: 'Real Estate & Architecture',
    halo: 'rgba(255,23,79,0.14)',
    icon: Building2,
    worldLabel: '3D SPATIAL PIPELINE // LEADS + CRM',
    challenge: 'Low lead qualification speed and generic static property galleries.',
    blueprint: [
      'Interactive architectural showcases & curated video tours',
      'WhatsApp AI qualification assistant capturing budget & timeline',
      'Lead pipeline dashboards for brokers & sales teams',
    ],
    recommended: ['3D Property Showcase', 'Lead AI Agent', 'CRM Workflows'],
  },
  {
    id: 'creators',
    name: 'Creators & Media Studios',
    halo: 'rgba(181,107,255,0.14)',
    icon: Clapperboard,
    worldLabel: '3D PRODUCTION PIPELINE // VIDEO + VFX',
    challenge: 'Editing bottlenecks, inconsistent visual identity, and manual multi-channel publishing.',
    blueprint: [
      'High-retention video editing, VFX compositing & 3D motion graphics',
      'Creator storefronts, course memberships & sponsor kits',
      'Content script/metadata workflow automation tools',
    ],
    recommended: ['Video & VFX', 'Creative Technology', 'Custom Creator Sites'],
  },
];

export function IndustriesPage({ onStartProjectForIndustry, onNavigate }) {
  const [activeId, setActiveId] = useState('education');
  const active = SECTOR_ENVIRONMENTS.find((s) => s.id === activeId) || SECTOR_ENVIRONMENTS[0];
  const ActiveIcon = active.icon;

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="industries-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="INDUSTRIES WE SERVE"
        introTitle={`SOLUTIONS FOR ${active.name.toUpperCase()}.`}
        introAccentWord={`${active.name.toUpperCase()}.`}
        pinEnd="+=115%"
        gradient={`radial-gradient(ellipse 62% 60% at 52% 48%, ${active.halo} 0%, rgba(10,10,13,0.28) 42%, transparent 76%)`}
        SceneComponent={IndustriesScene3D}
        sceneProps={{ activeIndustry: active.id, alignRight: true }}
      >
        <TechnicalTag tone="red">INDUSTRIES WE SERVE</TechnicalTag>
        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          SOLUTIONS FOR{' '}
          <span style={{ color: '#FF174F' }}>
            {active.name.toUpperCase()}
          </span>
        </h1>
        <p className="aw-section-body">
          Pick an industry below to explore the live 3D environment and see how we tailor
          software and AI tools for that sector.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
          {SECTOR_ENVIRONMENTS.map((sec) => {
            const Icon = sec.icon;
            const isSelected = sec.id === active.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveId(sec.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 14px',
                  borderRadius: 6,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  backgroundColor: isSelected ? 'rgba(255,23,79,0.16)' : 'rgba(17,17,22,0.68)',
                  border: `1px solid ${isSelected ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                  color: isSelected ? '#FFFFFF' : '#92929B',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon size={14} color={isSelected ? '#FF174F' : '#92929B'} />
                <span>{sec.name}</span>
              </button>
            );
          })}
        </div>
      </ScrollShowcaseShell>

      {/* Sector Blueprint Detail Band */}
      <section className="aw-section" style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(17,17,24,0.38) 0%, transparent 72%)' }}>
        <div className="aw-container">
          <ArchitecturalCard
            style={{
              padding: 'clamp(26px, 4vw, 44px)',
              borderColor: 'rgba(255,23,79,0.34)',
              background: 'linear-gradient(145deg, #111116, #07070A)',
            }}
          >
            <div
              className="aw-industries-spotlight"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.1fr) minmax(280px, 0.9fr)',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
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
                    <ActiveIcon size={24} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F' }}>
                      SECTOR ENVIRONMENT // {active.id.toUpperCase()}
                    </div>
                    <h2 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2.4rem', margin: 0, color: '#FFF' }}>
                      {active.name}
                    </h2>
                  </div>
                </div>

                <div style={{ padding: 16, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 20 }}>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.65rem', color: '#92929B', marginBottom: 6 }}>
                    OPERATIONAL BOTTLENECK
                  </div>
                  <p style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.6, color: '#E2E8F0' }}>
                    {active.challenge}
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <MagneticButton
                    variant="primary"
                    onClick={() => onStartProjectForIndustry && onStartProjectForIndustry(active)}
                  >
                    <span>BUILD FOR {active.name.toUpperCase()}</span>
                    <ArrowRight size={15} />
                  </MagneticButton>
                  <MagneticButton variant="secondary" onClick={() => onNavigate('solutions', '/solutions')}>
                    <span>VIEW TECH STACK</span>
                  </MagneticButton>
                </div>
              </div>

              <div
                style={{
                  padding: 22,
                  borderRadius: 8,
                  backgroundColor: '#050505',
                  border: '1px solid rgba(255,23,79,0.28)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', marginBottom: 16 }}>
                  <Layers size={14} />
                  <span>SYSTEM ARCHITECTURE BLUEPRINT</span>
                </div>

                <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
                  {active.blueprint.map((b, i) => (
                    <div
                      key={b}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 6,
                        backgroundColor: '#111116',
                        borderLeft: '3px solid #FF174F',
                        fontSize: '0.88rem',
                        lineHeight: 1.5,
                        color: '#D4DAE6',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', display: 'block', marginBottom: 3 }}>
                        MODULE 0{i + 1}
                      </span>
                      {b}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {active.recommended.map((rec) => (
                    <span
                      key={rec}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 4,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.68rem',
                        color: '#FF174F',
                        backgroundColor: 'rgba(255,23,79,0.1)',
                        border: '1px solid rgba(255,23,79,0.34)',
                      }}
                    >
                      {rec}
                    </span>
                  ))}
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
        @media (max-width: 900px) {
          .aw-industries-spotlight { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
