import { Suspense, lazy } from 'react';
import { Cpu, Bot, Layers, Clapperboard, GraduationCap, ArrowRight, Shield, Zap, Compass } from 'lucide-react';
import { ArchitecturalCard, FloatingTechPanel, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

const AboutScene3D = lazy(() => import('../../three/AboutScene3D.jsx'));

const DIVISIONS_OVERVIEW = [
  {
    num: '01',
    name: 'Technology Solutions',
    route: 'solutions',
    path: '/solutions',
    icon: Cpu,
    detail: 'Websites, full-stack web apps, native Android/iOS software, custom backends, APIs, cloud systems, and UI/UX engineering.',
  },
  {
    num: '02',
    name: 'AI & Automation',
    route: 'solutions',
    path: '/solutions',
    icon: Bot,
    detail: 'Custom AI agents, conversational chatbots, WhatsApp business automation, and intelligent workflow orchestration.',
  },
  {
    num: '03',
    name: 'Proprietary Products',
    route: 'products',
    path: '/products',
    icon: Layers,
    detail: 'In-house software platforms owned and engineered by Assets Weber—CRM, Business OS, AI Studio, and Campus Management.',
  },
  {
    num: '04',
    name: 'Creative Technology',
    route: 'portfolio',
    path: '/work',
    icon: Clapperboard,
    detail: 'Cinematic video editing, VFX compositing, 3D graphics, motion systems, and game development experiences.',
  },
  {
    num: '05',
    name: 'Assets Weber Academy',
    route: 'learning',
    path: '/academy',
    icon: GraduationCap,
    detail: 'Free educational tracks and structured mentorship in coding, web engineering, AI, automation, game dev, and VFX.',
  },
];

const PRINCIPLES = [
  {
    icon: Compass,
    title: 'Problem-First Engineering',
    text: 'Every platform starts with clear operational scope—eliminating unnecessary complexity so software actually serves people.',
  },
  {
    icon: Shield,
    title: 'Honest Architecture & Scope',
    text: 'We clearly separate client engineering services from proprietary products in active development and never fabricate metrics.',
  },
  {
    icon: Zap,
    title: 'End-to-End Execution',
    text: 'Design, code, cloud APIs, AI automation, and visual production under one multidisciplinary engineering roof.',
  },
];

export function AboutPage({ onNavigate, onStartProject }) {
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Full-Bleed Multicolor 3D Architectural Compass Monoliths Hero with Brand UI */}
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
              'radial-gradient(circle at 72% 45%, rgba(0,213,255,0.1) 0%, rgba(145,100,255,0.08) 38%, #050505 74%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
          <Suspense fallback={null}>
            <AboutScene3D alignRight={true} />
          </Suspense>
        </div>

        <div className="aw-exhibition-callouts" aria-hidden="true">
          <FloatingTechPanel
            tone="red"
            icon={Compass}
            label="COMPANY // FIVE DIVISIONS"
            code="company.structure(['tech','ai','products','creative','academy'])"
            style={{ top: '20%', right: '5%' }}
          />
          <FloatingTechPanel
            tone="red"
            icon={Shield}
            label="MISSION // DIGITAL FUTURE"
            code="systems.purpose('empower-people')"
            style={{ bottom: '18%', right: '6%' }}
          />
        </div>

        <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
          <div style={{ maxWidth: 660 }}>
            <TechnicalTag tone="red">PAGE // ABOUT ASSETS WEBER</TechnicalTag>
            <h1
              style={{
                fontFamily: 'var(--aw-font-display)',
                fontSize: 'clamp(3.1rem, 6.4vw, 5.8rem)',
                lineHeight: 0.9,
                color: '#FFFFFF',
                margin: '16px 0 18px',
              }}
            >
              WE TURN COMPLEX PROBLEMS INTO{' '}
              <span style={{ color: '#FF174F' }}>INTELLIGENT</span> DIGITAL SOLUTIONS.
            </h1>
            <p className="aw-lead" style={{ marginBottom: 32, backgroundColor: 'rgba(5,5,5,0.52)', padding: '6px 10px 6px 0', borderRadius: 4 }}>
              Assets Weber is a technology and innovation company building custom software, developing intelligent AI automation systems, engineering proprietary products, crafting creative technology, and empowering learners.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <MagneticButton variant="primary" onClick={onStartProject}>
                <span>START A PROJECT WITH US</span>
                <ArrowRight size={15} />
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => onNavigate('contact', '/contact')}>
                <span>CONTACT STUDIO</span>
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      <section className="aw-section" style={{ backgroundColor: '#0A0A0D', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="aw-container">
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="red">HOW WE WORK</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              ENGINEERING <span style={{ color: '#FF174F' }}>DISCIPLINE</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
            {PRINCIPLES.map((p) => {
              const Icon = p.icon;
              return (
                <ArchitecturalCard key={p.title} style={{ padding: 24 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 8, display: 'grid', placeItems: 'center', backgroundColor: 'rgba(255,23,79,0.14)', border: '1px solid rgba(255,23,79,0.34)', color: '#FF174F', marginBottom: 16 }}>
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.15rem', color: '#FFF', margin: '0 0 8px' }}>
                    {p.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.65, color: '#92929B' }}>
                    {p.text}
                  </p>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>
      </section>

      <section className="aw-section" style={{ backgroundColor: '#050505' }}>
        <div className="aw-container">
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="red">COMPANY STRUCTURE</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              FIVE CORE <span style={{ color: '#FF174F' }}>DIVISIONS</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 18 }}>
            {DIVISIONS_OVERVIEW.map((div) => {
              const Icon = div.icon;
              return (
                <ArchitecturalCard
                  key={div.num}
                  onClick={() => onNavigate(div.route, div.path)}
                  style={{ padding: 24, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F' }}>
                      DIVISION {div.num}
                    </span>
                    <div style={{ width: 38, height: 38, borderRadius: 6, display: 'grid', placeItems: 'center', backgroundColor: 'rgba(255,23,79,0.14)', border: '1px solid rgba(255,23,79,0.34)', color: '#FF174F' }}>
                      <Icon size={18} />
                    </div>
                  </div>
                  <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.9rem', color: '#FFFFFF', margin: '0 0 8px' }}>
                    {div.name}
                  </h3>
                  <p style={{ margin: '0 0 18px', fontSize: '0.9rem', lineHeight: 1.6, color: '#92929B' }}>
                    {div.detail}
                  </p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F' }}>
                    <span>EXPLORE DIVISION</span>
                    <ArrowRight size={14} />
                  </div>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </div>
  );
}
