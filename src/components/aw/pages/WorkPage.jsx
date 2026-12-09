import { lazy } from 'react';
import { Film, Sparkles, Gamepad2, Globe, ArrowRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

const WorkScene3D = lazy(() => import('../../three/WorkScene3D.jsx'));

const ARCHIVE_HIGHLIGHTS = [
  { label: 'Web & App Builds', icon: Globe },
  { label: 'Video & Editing', icon: Film },
  { label: 'VFX & 3D Scenes', icon: Sparkles },
  { label: 'Game & Studio Reels', icon: Gamepad2 },
];

export function WorkPage({ children, onStartProject }) {
  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="work-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="OUR WORK"
        introTitle="REAL PROJECTS BUILT TO PERFORM."
        introAccentWord="PERFORM."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 62% 60% at 52% 48%, rgba(0,213,255,0.1) 0%, rgba(255,150,61,0.05) 38%, transparent 74%)"
        SceneComponent={WorkScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">OUR WORK</TechnicalTag>

        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          REAL PROJECTS BUILT TO <span style={{ color: '#FF174F' }}>PERFORM.</span>
        </h1>

        <p className="aw-section-body">
          Explore real client websites, web platforms, commercial video edits, music videos,
          and 3D motion projects delivered by our team.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginBottom: 24 }}>
          {ARCHIVE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <span
                key={item.label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 13px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(17, 17, 22, 0.65)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  color: '#FFFFFF',
                }}
              >
                <Icon size={14} color="#FF174F" />
                <span>{item.label}</span>
              </span>
            );
          })}
        </div>

        {onStartProject && (
          <MagneticButton variant="primary" onClick={onStartProject}>
            <span>START A PROJECT</span>
            <ArrowRight size={15} />
          </MagneticButton>
        )}
      </ScrollShowcaseShell>

      <div>{children}</div>
    </div>
  );
}

export default WorkPage;
