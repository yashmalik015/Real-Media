import { useState } from 'react';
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

const SECTOR_ENVIRONMENTS = [
  {
    id: 'education',
    name: 'Education & Institutions',
    tone: 'cyan',
    color: '#00D5FF',
    icon: GraduationCap,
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
    tone: 'orange',
    color: '#FF963D',
    icon: ShoppingBag,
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
    tone: 'blue',
    color: '#3478F6',
    icon: Rocket,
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
    tone: 'green',
    color: '#45D483',
    icon: HeartPulse,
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
    tone: 'purple',
    color: '#9164FF',
    icon: Hotel,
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
    tone: 'red',
    color: '#FF174F',
    icon: Building2,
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
    tone: 'violet',
    color: '#B56BFF',
    icon: Clapperboard,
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
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 'clamp(108px, 12vw, 144px)' }}>
      <section className="aw-section aw-grid-bg" style={{ paddingTop: 24, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="aw-container">
          <TechnicalTag tone={active.tone}>PAGE // INDUSTRIES &amp; SECTORS</TechnicalTag>
          <h1
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3rem, 6.2vw, 5.6rem)',
              lineHeight: 0.92,
              color: '#FFFFFF',
              margin: '16px 0 14px',
              maxWidth: 880,
            }}
          >
            DOMAIN SYSTEMS FOR{' '}
            <span style={{ color: active.color, transition: 'color 0.25s ease' }}>
              {active.name.toUpperCase()}
            </span>
          </h1>
          <p className="aw-lead" style={{ marginBottom: 36 }}>
            We study the real workflows of each sector before writing code or building automation—so every system solves measurable operational bottlenecks.
          </p>

          {/* Horizontal Sector Switcher Tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 32 }}>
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
                    padding: '10px 16px',
                    borderRadius: 6,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    backgroundColor: isSelected ? `${sec.color}20` : '#0B0D14',
                    border: `1px solid ${isSelected ? sec.color : 'rgba(255,255,255,0.1)'}`,
                    color: isSelected ? '#FFFFFF' : '#92929B',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Icon size={15} color={sec.color} />
                  <span>{sec.name}</span>
                </button>
              );
            })}
          </div>

          {/* Large Sector Architecture Spotlight Environment */}
          <ArchitecturalCard
            tone={active.tone}
            style={{
              padding: 'clamp(26px, 4vw, 44px)',
              borderColor: `${active.color}55`,
              background: `linear-gradient(145deg, #0D1018, #07080D)`,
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
                      backgroundColor: `${active.color}22`,
                      border: `1px solid ${active.color}55`,
                      color: active.color,
                    }}
                  >
                    <ActiveIcon size={24} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: active.color }}>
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
                    variant={active.tone}
                    onClick={() => onStartProjectForIndustry && onStartProjectForIndustry(active)}
                  >
                    <span>BUILD FOR {active.name.toUpperCase()}</span>
                    <ArrowRight size={15} />
                  </MagneticButton>
                  <MagneticButton variant="secondary" onClick={() => onNavigate('solutions')}>
                    <span>VIEW TECH STACK</span>
                  </MagneticButton>
                </div>
              </div>

              <div
                style={{
                  padding: 22,
                  borderRadius: 8,
                  backgroundColor: '#05070B',
                  border: `1px solid ${active.color}40`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: active.color, marginBottom: 16 }}>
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
                        backgroundColor: '#0C101A',
                        borderLeft: `3px solid ${active.color}`,
                        fontSize: '0.88rem',
                        lineHeight: 1.5,
                        color: '#D4DAE6',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: active.color, display: 'block', marginBottom: 3 }}>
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
                        color: active.color,
                        backgroundColor: `${active.color}16`,
                        border: `1px solid ${active.color}44`,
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
        @media (max-width: 900px) {
          .aw-industries-spotlight {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
