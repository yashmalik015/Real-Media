import { lazy } from 'react';
import { Cpu, Bot, Layers, Clapperboard, GraduationCap, ArrowRight, Shield, Zap, Compass } from 'lucide-react';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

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
    route: 'creative-technology',
    path: '/creative-technology',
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
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="about-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="ABOUT ASSETS WEBER"
        introTitle="WE BUILD SOFTWARE & AI THAT WORK BETTER."
        introAccentWord="WORK BETTER."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 62% 60% at 52% 48%, rgba(0,213,255,0.095) 0%, rgba(145,100,255,0.055) 38%, transparent 74%)"
        SceneComponent={AboutScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">ABOUT ASSETS WEBER</TechnicalTag>
        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          WE BUILD SOFTWARE &amp; AI THAT HELP BUSINESSES{' '}
          <span style={{ color: '#FF174F' }}>WORK BETTER.</span>
        </h1>
        <p className="aw-section-body">
          Assets Weber combines custom software development, smart AI tools, original digital
          products, creative production, and practical technology education.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          <MagneticButton variant="primary" onClick={onStartProject}>
            <span>START A PROJECT</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton variant="secondary" onClick={() => onNavigate('contact', '/contact')}>
            <span>CONTACT US</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      <section className="aw-section" style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(255,23,79,0.04) 0%, transparent 70%)' }}>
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
