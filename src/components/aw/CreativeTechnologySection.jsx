import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Film, Sparkles, Gamepad2, Box, ArrowUpRight, Play } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { ArchitecturalCard, MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';

gsap.registerPlugin(ScrollTrigger);

const CreativeScene3D = lazy(() => import('../three/CreativeScene3D.jsx'));

const CREATIVE_DISCIPLINES = [
  {
    id: 'video',
    label: 'Cinematic Production & Editing',
    icon: Film,
    tone: 'orange',
    color: '#FF963D',
    detail: 'High-retention brand films, trailers, music videos, and short-form edits.',
  },
  {
    id: 'vfx',
    label: 'VFX & Compositing',
    icon: Sparkles,
    tone: 'purple',
    color: '#9164FF',
    detail: 'Camera tracking, CGI integration, particle systems, and finishing.',
  },
  {
    id: '3d',
    label: '3D Animation & Motion',
    icon: Box,
    tone: 'cyan',
    color: '#00D5FF',
    detail: 'Interactive WebGL scenes, product renders, and dynamic motion graphics.',
  },
  {
    id: 'game',
    label: 'Game Development',
    icon: Gamepad2,
    tone: 'blue',
    color: '#3478F6',
    detail: 'Interactive 2D/3D gameplay systems, experiential worlds & gaming reels.',
  },
];

export function CreativeTechnologySection({ portfolio = [], onOpenWork }) {
  const sectionRef = useRef(null);
  const [previewItem, setPreviewItem] = useState(null);

  const creativeItems = (portfolio || [])
    .filter((item) => {
      const s = (item.service || item.category || '').toLowerCase();
      return s.includes('video') || s.includes('vfx') || s.includes('game') || s.includes('graphic');
    })
    .slice(0, 2);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-creative-left',
        { x: -64, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.82,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-creative-right',
        { x: 64, opacity: 0 },
        {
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
      id="creative-tech"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#050507',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        backgroundImage:
          'radial-gradient(circle at 18% 45%, rgba(255, 150, 61, 0.12) 0%, rgba(145, 100, 255, 0.08) 34%, transparent 66%)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 05 // DIVISION 04: CREATIVE TECHNOLOGY"
          title="WHERE TECHNOLOGY MEETS CREATIVITY."
          accentWord="CREATIVITY."
          tone="orange"
          subtitle="Combining engineering discipline with visual storytelling—across cinema editing, VFX compositing, 3D graphics, and interactive game development."
          rightSlot={
            <MagneticButton variant="orange" onClick={onOpenWork}>
              <span>EXPLORE FULL ARCHIVE</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          }
        />

        {/* 3D Cinema Camera / Timeline / Controller + Discipline Matrix */}
        <div
          className="aw-creative-split"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(300px, 0.96fr) minmax(0, 1.04fr)',
            gap: 24,
            alignItems: 'stretch',
            marginBottom: creativeItems.length > 0 ? 28 : 0,
          }}
        >
          <div
            className="aw-creative-left"
            style={{
              minHeight: 370,
              borderRadius: 10,
              backgroundColor: '#09090F',
              border: '1px solid rgba(255, 150, 61, 0.34)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 14, left: 16, zIndex: 3, pointerEvents: 'none' }}>
              <TechnicalTag tone="orange">3D CAMERA + NLE TIMELINE + GAME CONTROLLER</TechnicalTag>
            </div>
            <Suspense fallback={null}>
              <CreativeScene3D />
            </Suspense>
          </div>

          <div
            className="aw-creative-right"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: 16,
            }}
          >
            {CREATIVE_DISCIPLINES.map((disc) => {
              const Icon = disc.icon;
              return (
                <ArchitecturalCard key={disc.id} tone={disc.tone} style={{ padding: 20 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 6,
                        backgroundColor: `${disc.color}1f`,
                        border: `1px solid ${disc.color}55`,
                        display: 'grid',
                        placeItems: 'center',
                        color: disc.color,
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <h3 style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '1.05rem', fontWeight: 600, color: '#FFFFFF', margin: 0 }}>
                      {disc.label}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.55, color: '#9DA5B4' }}>
                      {disc.detail}
                    </p>
                  </div>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>

        {/* Highlighted Real Production Media */}
        {creativeItems.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 18 }}>
            {creativeItems.map((item) => {
              const rawMedia = item.mediaUrl || item.videoUrl || item.thumbnail || '';
              const isDrive = isGoogleDriveUrl(rawMedia);
              const thumb =
                item.thumbnail && !item.thumbnail.includes('res.cloudinary.com')
                  ? isGoogleDriveUrl(item.thumbnail)
                    ? getGoogleDriveThumbnailUrl(item.thumbnail, 'w720')
                    : mediaUrl(item.thumbnail)
                  : isDrive
                  ? getGoogleDriveThumbnailUrl(rawMedia, 'w720')
                  : '';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  style={{
                    position: 'relative',
                    padding: 0,
                    borderRadius: 8,
                    overflow: 'hidden',
                    backgroundColor: '#0A0A0D',
                    border: '1px solid rgba(255, 150, 61, 0.24)',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ position: 'relative', height: 195, backgroundColor: '#07070A', overflow: 'hidden' }}>
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: '#9DA5B4', fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem' }}>
                        PRODUCTION REEL
                      </div>
                    )}
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(5,5,5,0.92), transparent 60%)' }} />
                    <span
                      style={{
                        position: 'absolute',
                        right: 12,
                        bottom: 12,
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 150, 61, 0.92)',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#050505',
                      }}
                    >
                      <Play size={15} fill="#050505" />
                    </span>
                  </div>
                  <div style={{ padding: '14px 16px' }}>
                    <TechnicalTag tone="orange">{item.service || 'Creative Tech'}</TechnicalTag>
                    <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '0.98rem', fontWeight: 600, color: '#FFFFFF', marginTop: 8 }}>
                      {item.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(3,3,5,0.92)',
            backdropFilter: 'blur(20px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 900,
              backgroundColor: '#0A0A0D',
              border: '1px solid rgba(255, 150, 61, 0.4)',
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <span style={{ fontFamily: 'var(--aw-font-heading)', color: '#FFFFFF', fontWeight: 600 }}>{previewItem.title}</span>
              <button type="button" onClick={() => setPreviewItem(null)} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 4, color: '#FFF', padding: '5px 12px', fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', cursor: 'pointer' }}>
                CLOSE
              </button>
            </div>
            <div style={{ aspectRatio: '16 / 9', backgroundColor: '#000' }}>
              <FuturisticVideoPlayer
                src={mediaUrl(previewItem.mediaUrl || previewItem.videoUrl)}
                autoPlay
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .aw-creative-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
