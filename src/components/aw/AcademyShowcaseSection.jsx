import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Terminal, BookOpen, Play } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { ArchitecturalCard, MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const AcademyScene3D = lazy(() => import('../three/AcademyScene3D.jsx'));

const LEARNING_TRACKS = [
  { name: 'Coding & Web Architecture', color: '#00D5FF' },
  { name: 'AI & Workflow Automation', color: '#9164FF' },
  { name: 'Game Development', color: '#3478F6' },
  { name: 'Video Editing & VFX', color: '#FF963D' },
  { name: 'Practical 1-on-1 Mentorship', color: '#45D483' },
];

export function AcademyShowcaseSection({ courses = [], onOpenAcademyPage }) {
  const sectionRef = useRef(null);
  const featured = (courses || []).slice(0, 3);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-acad-left',
        { y: 44, x: -32, opacity: 0 },
        {
          y: 0,
          x: 0,
          opacity: 1,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-acad-right',
        { y: -36, x: 40, opacity: 0 },
        {
          y: 0,
          x: 0,
          opacity: 1,
          duration: 0.82,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="academy-overview"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#07090F',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        backgroundImage:
          'radial-gradient(circle at 80% 42%, rgba(0, 213, 255, 0.12) 0%, rgba(69, 212, 131, 0.06) 35%, transparent 66%)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 06 // DIVISION 05: ASSETS WEBER ACADEMY"
          title="LEARN TODAY. BUILD TOMORROW."
          accentWord="BUILD TOMORROW."
          tone="cyan"
          subtitle="Practical education built around real code, real software workflows, and creative production—offering free learning resources alongside guided mentorship."
          rightSlot={
            <MagneticButton variant="cyan" onClick={onOpenAcademyPage}>
              <span>OPEN ACADEMY &amp; COURSES</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          }
        />

        <div
          className="aw-acad-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.05fr) minmax(300px, 0.95fr)',
            gap: 24,
            alignItems: 'stretch',
            marginBottom: featured.length > 0 ? 28 : 0,
          }}
        >
          {/* Left: Interactive Terminal Tracks & Highlights */}
          <ArchitecturalCard tone="cyan" className="aw-acad-left" style={{ padding: 26 }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', gap: 20 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <TechnicalTag tone="green">FREE RESOURCES + GUIDED MENTORSHIP</TechnicalTag>
                  <Terminal size={16} color="#00D5FF" />
                </div>

                <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2.1rem', color: '#FFFFFF', margin: '0 0 10px' }}>
                  PRACTICAL TECH EDUCATION
                </h3>
                <p style={{ margin: '0 0 20px', fontSize: '0.92rem', lineHeight: 1.62, color: '#9DA5B4' }}>
                  No recycled theory slides. Learn coding, full-stack engineering, AI workflow tools, game systems, and high-retention video editing through structured studio tracks.
                </p>

                <div style={{ display: 'grid', gap: 10 }}>
                  {LEARNING_TRACKS.map((tr, i) => (
                    <div
                      key={tr.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '11px 14px',
                        borderRadius: 6,
                        backgroundColor: '#05070C',
                        borderLeft: `3px solid ${tr.color}`,
                      }}
                    >
                      <span style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '0.94rem', color: '#FFFFFF', fontWeight: 500 }}>
                        {tr.name}
                      </span>
                      <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: tr.color }}>
                        TRACK 0{i + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ paddingTop: 10 }}>
                <MagneticButton variant="green" onClick={onOpenAcademyPage}>
                  <BookOpen size={15} />
                  <span>BROWSE ALL COURSES</span>
                </MagneticButton>
              </div>
            </div>
          </ArchitecturalCard>

          {/* Right: 3D Coding Workstation (Keyboard + Dual IDE Screens) */}
          <div
            className="aw-acad-right"
            style={{
              minHeight: 370,
              borderRadius: 10,
              backgroundColor: '#05070B',
              border: '1px solid rgba(0, 213, 255, 0.34)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 14, left: 16, zIndex: 3, pointerEvents: 'none' }}>
              <TechnicalTag tone="cyan">3D CODING WORKSTATION // MECHANICAL + IDE</TechnicalTag>
            </div>
            <Suspense fallback={null}>
              <AcademyScene3D />
            </Suspense>
          </div>
        </div>

        {/* Real Live Course Preview Row if courses exist in MongoDB */}
        {featured.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 18 }}>
            {featured.map((course) => {
              const rawThumb = course.thumbnail || '';
              const thumb = isGoogleDriveUrl(rawThumb)
                ? getGoogleDriveThumbnailUrl(rawThumb, 'w720')
                : rawThumb
                ? mediaUrl(rawThumb)
                : '';

              return (
                <ArchitecturalCard
                  key={course.id || course._id}
                  tone="cyan"
                  onClick={onOpenAcademyPage}
                  style={{ padding: 0, cursor: 'pointer', overflow: 'hidden' }}
                >
                  <div style={{ position: 'relative', height: 156, backgroundColor: '#090D16' }}>
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={course.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: '#00D5FF' }}>
                        <Play size={28} />
                      </div>
                    )}
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(7,9,15,0.94), transparent 55%)' }} />
                  </div>
                  <div style={{ padding: '16px 18px' }}>
                    <TechnicalTag tone="cyan">{course.category || 'Academy Course'}</TechnicalTag>
                    <h4 style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.02rem', fontWeight: 600, color: '#FFFFFF', margin: '10px 0 4px' }}>
                      {course.title}
                    </h4>
                  </div>
                </ArchitecturalCard>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 960px) {
          .aw-acad-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
