import { lazy } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const AcademyScene3D = lazy(() => import('../three/AcademyScene3D.jsx'));

const LEARNING_TRACKS = [
  'Web & Full-Stack Coding',
  'AI & Automation Workflows',
  'Game Development',
  'Video Editing & VFX',
  '1-on-1 Guided Mentorship',
];

export function AcademyShowcaseSection({ courses = [], onOpenAcademyPage }) {
  const featured = (courses || []).slice(0, 2);

  return (
    <ScrollShowcaseShell
      id="academy-overview"
      gradient="radial-gradient(ellipse 62% 60% at 52% 50%, rgba(0, 213, 255, 0.095) 0%, rgba(69, 212, 131, 0.045) 36%, transparent 74%)"
      textSide="left"
      eyebrow="05 // ASSETS WEBER ACADEMY"
      introTitle="LEARN SKILLS BY BUILDING REAL TECH."
      introAccentWord="BUILDING REAL TECH."
      pinEnd="+=120%"
      SceneComponent={AcademyScene3D}
      sceneProps={{ alignRight: true }}
    >
      <TechnicalTag tone="red">05 // ASSETS WEBER ACADEMY</TechnicalTag>

      <h2 className="aw-section-title">
        LEARN SKILLS BY <span style={{ color: '#FF174F' }}>BUILDING REAL TECH.</span>
      </h2>

      <p className="aw-section-body">
        Practical courses and free learning guides across coding, AI workflows, game
        development, video editing, and VFX.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: featured.length > 0 ? 18 : 24,
        }}
      >
        {LEARNING_TRACKS.map((name) => (
          <span
            key={name}
            style={{
              padding: '7px 12px',
              borderRadius: 4,
              backgroundColor: 'rgba(17, 17, 22, 0.55)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.69rem',
              color: '#FFFFFF',
            }}
          >
            {name}
          </span>
        ))}
      </div>

      {featured.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
            gap: 12,
            marginBottom: 22,
          }}
        >
          {featured.map((course) => {
            const rawThumb = course.thumbnail || '';
            const thumb = isGoogleDriveUrl(rawThumb)
              ? getGoogleDriveThumbnailUrl(rawThumb, 'w720')
              : rawThumb
              ? mediaUrl(rawThumb)
              : '';

            return (
              <button
                key={course.id || course._id}
                type="button"
                onClick={onOpenAcademyPage}
                className="aw-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 10,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 46,
                    borderRadius: 4,
                    overflow: 'hidden',
                    backgroundColor: '#111116',
                    flexShrink: 0,
                  }}
                >
                  {thumb && (
                    <img
                      src={thumb}
                      alt={course.title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#FF174F' }}>
                    {course.category || 'COURSE'}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: '#FFFFFF',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {course.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div>
        <MagneticButton variant="primary" onClick={onOpenAcademyPage}>
          <BookOpen size={15} />
          <span>EXPLORE ACADEMY</span>
          <ArrowUpRight size={15} />
        </MagneticButton>
      </div>
    </ScrollShowcaseShell>
  );
}

export default AcademyShowcaseSection;
