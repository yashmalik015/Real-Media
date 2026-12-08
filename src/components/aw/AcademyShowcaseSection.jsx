import { Suspense, lazy, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Terminal, BookOpen, Code2, Sparkles } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const AcademyScene3D = lazy(() => import('../three/AcademyScene3D.jsx'));

const LEARNING_TRACKS = [
  'Coding & Full-Stack Web',
  'AI & Workflow Automation',
  'Game Development',
  'Video Editing & VFX',
  'Practical 1-on-1 Mentorship',
];

export function AcademyShowcaseSection({ courses = [], onOpenAcademyPage }) {
  const sectionRef = useRef(null);
  const featured = (courses || []).slice(0, 2);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-acad-left-el',
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-acad-callout',
        { y: -32, x: 24, opacity: 0 },
        {
          y: 0,
          x: 0,
          opacity: 1,
          duration: 0.68,
          stagger: 0.14,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 74%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="academy-overview"
      ref={sectionRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: 'clamp(680px, 85vh, 880px)',
        display: 'flex',
        alignItems: 'center',
        paddingBlock: 'clamp(72px, 8vw, 112px)',
        backgroundColor: '#050505',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Isolated 3D Workstation Lighting */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 72% 45%, rgba(0, 213, 255, 0.1) 0%, rgba(69, 212, 131, 0.05) 30%, #050505 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Full-Bleed Multicolor 3D Developer Workstation */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
        <Suspense fallback={null}>
          <AcademyScene3D alignRight={true} />
        </Suspense>
      </div>

      {/* Brand Floating Callouts */}
      <div className="aw-exhibition-callouts" aria-hidden="true">
        <FloatingTechPanel
          className="aw-acad-callout"
          tone="red"
          icon={Terminal}
          label="ACADEMY LAB // CODE TERMINAL"
          code="workspace.run({ track: 'fullstack-ai' })"
          style={{ top: '16%', right: '5%' }}
        />
        <FloatingTechPanel
          className="aw-acad-callout"
          tone="red"
          icon={Code2}
          label="PROJECT // BUILD VERIFIED"
          code="mentor.review({ status: 'approved' })"
          style={{ bottom: '18%', right: '34%' }}
        />
        <FloatingTechPanel
          className="aw-acad-callout"
          tone="red"
          icon={Sparkles}
          label="MULTI-DISCIPLINE // TRACKS"
          code="['code', 'ai', 'game-dev', 'vfx']"
          style={{ bottom: '18%', right: '5%' }}
        />
      </div>

      {/* Left Foreground Brand UI */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div style={{ maxWidth: 620 }}>
          <div className="aw-acad-left-el" style={{ marginBottom: 18 }}>
            <TechnicalTag tone="red">DIVISION 05 // ASSETS WEBER ACADEMY</TechnicalTag>
          </div>

          <h2
            className="aw-acad-left-el"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(3rem, 6vw, 5.2rem)',
              lineHeight: 0.9,
              color: '#FFFFFF',
              margin: '0 0 16px',
            }}
          >
            LEARN TODAY. <span style={{ color: '#FF174F' }}>BUILD</span>
            <br />
            TOMORROW.
          </h2>

          <p
            className="aw-acad-left-el"
            style={{
              fontFamily: 'var(--aw-font-body)',
              fontSize: '0.96rem',
              lineHeight: 1.62,
              color: '#C4C4CC',
              margin: '0 0 22px',
              backgroundColor: 'rgba(5, 5, 5, 0.56)',
              padding: '6px 10px 6px 0',
              borderRadius: 4,
            }}
          >
            Hands-on training combining coding, AI engineering, game development, video editing, and VFX—offering free learning resources alongside guided mentorship.
          </p>

          <div className="aw-acad-left-el" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: featured.length > 0 ? 18 : 24 }}>
            {LEARNING_TRACKS.map((name) => (
              <span
                key={name}
                style={{
                  padding: '8px 12px',
                  borderRadius: 5,
                  backgroundColor: 'rgba(17, 17, 22, 0.86)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.7rem',
                  color: '#FFFFFF',
                }}
              >
                {name}
              </span>
            ))}
          </div>

          {featured.length > 0 && (
            <div className="aw-acad-left-el" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 22 }}>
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
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 10,
                      borderRadius: 8,
                      backgroundColor: 'rgba(17, 17, 22, 0.9)',
                      border: '1px solid rgba(255, 23, 79, 0.32)',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ width: 64, height: 48, borderRadius: 4, overflow: 'hidden', backgroundColor: '#111116', flexShrink: 0 }}>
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
                        {course.category || 'ACADEMY COURSE'}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {course.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="aw-acad-left-el">
            <MagneticButton variant="primary" onClick={onOpenAcademyPage}>
              <BookOpen size={15} />
              <span>ENTER ASSETS WEBER ACADEMY</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </section>
  );
}
