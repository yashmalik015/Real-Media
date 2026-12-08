import { useState } from 'react';
import {
  GraduationCap,
  ShoppingBag,
  Rocket,
  HeartPulse,
  Hotel,
  Building2,
  Clapperboard,
  ArrowUpRight,
} from 'lucide-react';
import { SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

const INDUSTRIES = [
  {
    id: 'education',
    name: 'Education',
    icon: GraduationCap,
    problem: 'Fragmented student portals, manual attendance, and disconnected video course delivery.',
    solution: 'Custom LMS platforms, campus management systems, student dashboards & automated admissions.',
  },
  {
    id: 'retail',
    name: 'Retail',
    icon: ShoppingBag,
    problem: 'Slow checkout flows, unautomated WhatsApp inquiries, and disconnected inventory records.',
    solution: 'High-speed storefronts, WhatsApp ordering bots, CRM tracking & billing workflows.',
  },
  {
    id: 'startups',
    name: 'Startups',
    icon: Rocket,
    problem: 'Long engineering cycles delaying MVP launches and product validation.',
    solution: 'Full-stack web/mobile MVPs, scalable API backends, AI integrations & rapid launch systems.',
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    icon: HeartPulse,
    problem: 'Manual appointment scheduling, delayed patient follow-ups, and scattered intake forms.',
    solution: 'Appointment portals, automated patient reminders, intake AI assistants & secure records.',
  },
  {
    id: 'hospitality',
    name: 'Hospitality',
    icon: Hotel,
    problem: 'Missed guest inquiries outside business hours and manual booking coordination.',
    solution: '24/7 AI concierge chatbots, direct booking websites, and guest feedback automation.',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    icon: Building2,
    problem: 'Unqualified property leads and slow manual brochure/tour scheduling.',
    solution: 'Interactive property showcases, WhatsApp lead qualification agents & CRM pipelines.',
  },
  {
    id: 'creators-media',
    name: 'Creators & Media',
    icon: Clapperboard,
    problem: 'Production bottlenecks across post-editing, VFX, and multi-channel publishing.',
    solution: 'Cinematic video editing, VFX pipelines, brand portals & content automation workflows.',
  },
];

export function IndustriesSection({ onStartProjectForIndustry }) {
  const [selectedId, setSelectedId] = useState('education');
  const active = INDUSTRIES.find((i) => i.id === selectedId) || INDUSTRIES[0];

  return (
    <section
      id="industries"
      className="aw-section"
      style={{
        backgroundColor: '#0A0A0D',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 08 // DOMAIN ENGINEERING"
          title="TECHNOLOGY FOR EVERY INDUSTRY."
          accentWord="EVERY INDUSTRY."
          subtitle="Select a sector to examine how Assets Weber resolves operational bottlenecks with tailored software, AI automation, and creative systems."
        />

        <div
          className="aw-industries-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.35fr) minmax(280px, 0.95fr)',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          {/* Left: 7 Industry Modules */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
              gap: 12,
            }}
          >
            {INDUSTRIES.map((ind) => {
              const Icon = ind.icon;
              const isSelected = ind.id === selectedId;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => setSelectedId(ind.id)}
                  style={{
                    padding: 18,
                    borderRadius: 6,
                    textAlign: 'left',
                    backgroundColor: isSelected ? '#111116' : '#060608',
                    border: `1px solid ${isSelected ? '#FF174F' : 'rgba(255, 255, 255, 0.08)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Icon size={20} color={isSelected ? '#FF174F' : '#92929B'} />
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: isSelected ? '#FF174F' : '#555562' }}>
                      SECTOR
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--aw-font-heading)',
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      color: '#FFFFFF',
                    }}
                  >
                    {ind.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Industry Solution Brief */}
          <div
            style={{
              padding: 28,
              borderRadius: 8,
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 23, 79, 0.34)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div>
              <TechnicalTag tone="red">INDUSTRY BRIEF // {active.name.toUpperCase()}</TechnicalTag>
              <h3
                style={{
                  fontFamily: 'var(--aw-font-display)',
                  fontSize: '2.4rem',
                  letterSpacing: '0.03em',
                  color: '#FFFFFF',
                  margin: '16px 0 18px',
                  lineHeight: 0.98,
                }}
              >
                {active.name.toUpperCase()} SOLUTIONS
              </h3>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', marginBottom: 6 }}>
                  CORE CHALLENGE
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#C4C4CC' }}>
                  {active.problem}
                </p>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', marginBottom: 6 }}>
                  ASSETS WEBER ARCHITECTURE
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#FFFFFF' }}>
                  {active.solution}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartProjectForIndustry && onStartProjectForIndustry(active.name)}
              className="aw-btn-primary"
              style={{ width: '100%' }}
            >
              <span>BUILD FOR {active.name.toUpperCase()}</span>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .aw-industries-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
