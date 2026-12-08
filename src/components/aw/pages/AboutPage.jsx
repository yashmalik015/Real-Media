import { Cpu, Bot, Layers, Clapperboard, GraduationCap, ArrowRight, Shield, Zap, Compass } from 'lucide-react';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const DIVISIONS_OVERVIEW = [
  {
    num: '01',
    name: 'Technology Solutions',
    route: 'solutions',
    tone: 'blue',
    color: '#3478F6',
    icon: Cpu,
    detail: 'Websites, full-stack web apps, native Android/iOS software, custom backends, APIs, cloud systems, and UI/UX engineering.',
  },
  {
    num: '02',
    name: 'AI & Automation',
    route: 'solutions',
    tone: 'purple',
    color: '#9164FF',
    icon: Bot,
    detail: 'Custom AI agents, conversational chatbots, WhatsApp business automation, and intelligent workflow orchestration.',
  },
  {
    num: '03',
    name: 'Proprietary Products',
    route: 'products',
    tone: 'green',
    color: '#45D483',
    icon: Layers,
    detail: 'In-house software platforms owned and engineered by Assets Weber—CRM, Business OS, AI Studio, and Campus Management.',
  },
  {
    num: '04',
    name: 'Creative Technology',
    route: 'work',
    tone: 'orange',
    color: '#FF963D',
    icon: Clapperboard,
    detail: 'Cinematic video editing, VFX compositing, 3D graphics, motion systems, and game development experiences.',
  },
  {
    num: '05',
    name: 'Assets Weber Academy',
    route: 'academy',
    tone: 'cyan',
    color: '#00D5FF',
    icon: GraduationCap,
    detail: 'Free educational tracks and structured mentorship in coding, web engineering, AI, automation, game dev, and VFX.',
  },
];

const PRINCIPLES = [
  {
    icon: Compass,
    title: 'Problem-First Engineering',
    color: '#3478F6',
    text: 'Every platform starts with clear operational scope—eliminating unnecessary complexity so software actually serves people.',
  },
  {
    icon: Shield,
    title: 'Honest Architecture & Scope',
    color: '#45D483',
    text: 'We clearly separate client engineering services from proprietary products in active development and never fabricate metrics.',
  },
  {
    icon: Zap,
    title: 'End-to-End Execution',
    color: '#FF963D',
    text: 'Design, code, cloud APIs, AI automation, and visual production under one multidisciplinary engineering roof.',
  },
];

export function AboutPage({ onNavigate, onStartProject }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 'clamp(108px, 12vw, 144px)' }}>
      {/* Company Narrative Banner */}
      <section
        className="aw-section aw-grid-bg"
        style={{
          paddingTop: 24,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          background:
            'radial-gradient(circle at 20% 25%, rgba(52,120,246,0.14) 0%, rgba(145,100,255,0.08) 40%, #050505 74%)',
        }}
      >
        <div className="aw-container">
          <TechnicalTag tone="blue">PAGE // ABOUT ASSETS WEBER</TechnicalTag>
          <h1
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3.1rem, 6.8vw, 6.2rem)',
              lineHeight: 0.9,
              color: '#FFFFFF',
              margin: '16px 0 18px',
              maxWidth: 960,
            }}
          >
            WE TURN COMPLEX PROBLEMS INTO{' '}
            <span style={{ color: '#00D5FF' }}>INTELLIGENT</span> DIGITAL SOLUTIONS.
          </h1>
          <p className="aw-lead" style={{ maxWidth: 740, marginBottom: 32 }}>
            Assets Weber is a technology and innovation company building custom software, developing intelligent AI automation systems, engineering proprietary products, crafting creative technology, and empowering learners through practical education.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <MagneticButton variant="primary" onClick={onStartProject}>
              <span>START A PROJECT WITH US</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => onNavigate('contact')}>
              <span>CONTACT STUDIO</span>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Operating Principles */}
      <section className="aw-section" style={{ backgroundColor: '#080A0F', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="aw-container">
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="green">HOW WE WORK</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              ENGINEERING <span style={{ color: '#45D483' }}>DISCIPLINE</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
            {PRINCIPLES.map((p) => {
              const Icon = p.icon;
              return (
                <ArchitecturalCard key={p.title} tone="silver" style={{ padding: 24 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 8, display: 'grid', placeItems: 'center', backgroundColor: `${p.color}20`, border: `1px solid ${p.color}45`, color: p.color, marginBottom: 16 }}>
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.15rem', color: '#FFF', margin: '0 0 8px' }}>
                    {p.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.65, color: '#9DA5B4' }}>
                    {p.text}
                  </p>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 Company Divisions Directory */}
      <section className="aw-section" style={{ backgroundColor: '#050505' }}>
        <div className="aw-container">
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="purple">COMPANY STRUCTURE</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              FIVE CORE <span style={{ color: '#9164FF' }}>DIVISIONS</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 18 }}>
            {DIVISIONS_OVERVIEW.map((div) => {
              const Icon = div.icon;
              return (
                <ArchitecturalCard
                  key={div.num}
                  tone={div.tone}
                  onClick={() => onNavigate(div.route)}
                  style={{ padding: 24, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: div.color }}>
                      DIVISION {div.num}
                    </span>
                    <div style={{ width: 38, height: 38, borderRadius: 6, display: 'grid', placeItems: 'center', backgroundColor: `${div.color}1e`, border: `1px solid ${div.color}44`, color: div.color }}>
                      <Icon size={18} />
                    </div>
                  </div>
                  <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.9rem', color: '#FFFFFF', margin: '0 0 8px' }}>
                    {div.name}
                  </h3>
                  <p style={{ margin: '0 0 18px', fontSize: '0.9rem', lineHeight: 1.6, color: '#9DA5B4' }}>
                    {div.detail}
                  </p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: div.color }}>
                    <span>EXPLORE DIVISION</span>
                    <ArrowRight size={14} />
                  </div>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
