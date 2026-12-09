import { lazy } from 'react';
import { Globe, Smartphone, Server, Cloud, ArrowUpRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const SoftwareStackScene3D = lazy(() => import('../three/SoftwareStackScene3D.jsx'));

const SOLUTION_LINKS = [
  { label: 'Websites & Web Portals', service: 'Web Development', icon: Globe },
  { label: 'Mobile Apps (iOS & Android)', service: 'Mobile Apps', icon: Smartphone },
  { label: 'Backends & APIs', service: 'Web Development', icon: Server },
  { label: 'Cloud & Product UI', service: 'Web Development', icon: Cloud },
];

export function TechSolutionsSection({ onPickService, onExploreSolutionsPage }) {
  return (
    <ScrollShowcaseShell
      id="tech-solutions"
      gradient="radial-gradient(ellipse 62% 60% at 52% 50%, rgba(52, 120, 246, 0.1) 0%, rgba(0, 213, 255, 0.045) 36%, transparent 74%)"
      textSide="left"
      eyebrow="01 // TECHNOLOGY SOLUTIONS"
      introTitle="SOFTWARE & APPS THAT SCALE CLEANLY."
      introAccentWord="SCALE CLEANLY."
      pinEnd="+=120%"
      SceneComponent={SoftwareStackScene3D}
      sceneProps={{ alignRight: true }}
    >
      <TechnicalTag tone="red">01 // TECHNOLOGY SOLUTIONS</TechnicalTag>

      <h2 className="aw-section-title">
        SOFTWARE &amp; APPS THAT <span style={{ color: '#FF174F' }}>SCALE CLEANLY.</span>
      </h2>

      <p className="aw-section-body">
        Websites, mobile apps, and cloud backends that work smoothly for real businesses and
        everyday customers.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
          gap: 10,
          marginBottom: 24,
        }}
      >
        {SOLUTION_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onPickService && onPickService(item.service)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '11px 14px',
                borderRadius: 6,
                backgroundColor: 'rgba(17, 17, 22, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                color: '#FFFFFF',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.73rem',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <Icon size={15} color="#FF174F" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <MagneticButton variant="primary" onClick={onExploreSolutionsPage}>
          <span>EXPLORE SOLUTIONS</span>
          <ArrowUpRight size={15} />
        </MagneticButton>
      </div>
    </ScrollShowcaseShell>
  );
}

export default TechSolutionsSection;
