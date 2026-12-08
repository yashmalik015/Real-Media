import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
import { MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const INDUSTRIES = [
  {
    id: 'education',
    name: 'Education',
    tone: 'cyan',
    color: '#00D5FF',
    icon: GraduationCap,
    problem: 'Fragmented student portals, manual attendance, and disconnected video course delivery.',
    solution: 'Custom LMS platforms, campus management systems, student dashboards & automated admissions.',
  },
  {
    id: 'retail',
    name: 'Retail',
    tone: 'orange',
    color: '#FF963D',
    icon: ShoppingBag,
    problem: 'Slow checkout flows, unautomated WhatsApp inquiries, and disconnected inventory records.',
    solution: 'High-speed storefronts, WhatsApp ordering bots, CRM tracking & billing workflows.',
  },
  {
    id: 'startups',
    name: 'Startups',
    tone: 'blue',
    color: '#3478F6',
    icon: Rocket,
    problem: 'Long engineering cycles delaying MVP launches and product validation.',
    solution: 'Full-stack web/mobile MVPs, scalable API backends, AI integrations & rapid launch systems.',
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    tone: 'green',
    color: '#45D483',
    icon: HeartPulse,
    problem: 'Manual appointment scheduling, delayed patient follow-ups, and scattered intake forms.',
    solution: 'Appointment portals, automated patient reminders, intake AI assistants & secure records.',
  },
  {
    id: 'hospitality',
    name: 'Hospitality',
    tone: 'purple',
    color: '#9164FF',
    icon: Hotel,
    problem: 'Missed guest inquiries outside business hours and manual booking coordination.',
    solution: '24/7 AI concierge chatbots, direct booking websites, and guest feedback automation.',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    tone: 'red',
    color: '#FF174F',
    icon: Building2,
    problem: 'Unqualified property leads and slow manual brochure/tour scheduling.',
    solution: 'Interactive property showcases, WhatsApp lead qualification agents & CRM pipelines.',
  },
  {
    id: 'creators-media',
    name: 'Creators & Media',
    tone: 'violet',
    color: '#B56BFF',
    icon: Clapperboard,
    problem: 'Production bottlenecks across post-editing, VFX, and multi-channel publishing.',
    solution: 'Cinematic video editing, VFX pipelines, brand portals & content automation workflows.',
  },
];

export function IndustriesSection({ onStartProjectForIndustry, onOpenIndustriesPage }) {
  const sectionRef = useRef(null);
  const [selectedId, setSelectedId] = useState('education');
  const active = INDUSTRIES.find((i) => i.id === selectedId) || INDUSTRIES[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-ind-card',
        { y: 28, x: -24, opacity: 0 },
        {
          y: 0,
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-ind-detail',
        { x: 52, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="industries"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#0A0B11',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 08 // DOMAIN ENGINEERING"
          title="TECHNOLOGY FOR EVERY INDUSTRY."
          accentWord="EVERY INDUSTRY."
          tone={active.tone}
          subtitle="Select a sector to inspect how Assets Weber resolves domain workflows with software, automation, and media systems."
          rightSlot={
            onOpenIndustriesPage && (
              <MagneticButton variant="secondary" onClick={onOpenIndustriesPage}>
                <span>OPEN INDUSTRIES PAGE</span>
                <ArrowUpRight size={15} />
              </MagneticButton>
            )
          }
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))',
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
                  className="aw-ind-card"
                  onClick={() => setSelectedId(ind.id)}
                  style={{
                    padding: 18,
                    borderRadius: 6,
                    textAlign: 'left',
                    backgroundColor: isSelected ? `${ind.color}16` : '#07090F',
                    border: `1px solid ${isSelected ? ind.color : 'rgba(255, 255, 255, 0.08)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Icon size={20} color={isSelected ? ind.color : '#9DA5B4'} />
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: isSelected ? ind.color : '#687082' }}>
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

          <div
            className="aw-ind-detail"
            style={{
              padding: 28,
              borderRadius: 8,
              backgroundColor: '#0E111A',
              border: `1px solid ${active.color}55`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 20,
              transition: 'border-color 0.25s ease',
            }}
          >
            <div>
              <TechnicalTag tone={active.tone}>INDUSTRY BRIEF // {active.name.toUpperCase()}</TechnicalTag>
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
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#9DA5B4', marginBottom: 6 }}>
                  CORE CHALLENGE
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#D4DAE6' }}>
                  {active.problem}
                </p>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: active.color, marginBottom: 6 }}>
                  ASSETS WEBER ARCHITECTURE
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6, color: '#FFFFFF' }}>
                  {active.solution}
                </p>
              </div>
            </div>

            <MagneticButton
              variant={active.tone}
              onClick={() => onStartProjectForIndustry && onStartProjectForIndustry(active.name)}
              style={{ width: '100%' }}
            >
              <span>BUILD FOR {active.name.toUpperCase()}</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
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
