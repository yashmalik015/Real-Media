import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Film, Sparkles, Gamepad2, Box, ArrowUpRight, Play } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';

gsap.registerPlugin(ScrollTrigger);

const CreativeScene3D = lazy(() => import('../three/CreativeScene3D.jsx'));

const CREATIVE_DISCIPLINES = [
  { id: 'video', label: 'Video & Cinema Production', icon: Film },
  { id: 'vfx', label: 'VFX & Alpha Compositing', icon: Sparkles },
  { id: '3d', label: '3D Motion Graphics', icon: Box },
  { id: 'game', label: 'Game Development', icon: Gamepad2 },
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
        '.aw-creative-el',
        { x: 56, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-creative-callout',
        { x: -40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.7,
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
      id="creative-tech"
      ref={sectionRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: 'clamp(700px, 86vh, 900px)',
        display: 'flex',
        alignItems: 'center',
        paddingBlock: 'clamp(72px, 8vw, 112px)',
        backgroundColor: '#0A0A0D',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Subtle 3D Lighting Halo behind left Cinema Rig */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 26% 48%, rgba(255, 150, 61, 0.12) 0%, rgba(145, 100, 255, 0.08) 32%, #0A0A0D 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Full-Bleed Multicolor 3D Cinema Camera, VFX Stack & Controller Rig */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
        <Suspense fallback={null}>
          <CreativeScene3D alignLeft={true} />
        </Suspense>
      </div>

      {/* Brand Telemetry Callout Panels */}
      <div className="aw-exhibition-callouts" aria-hidden="true">
        <FloatingTechPanel
          className="aw-creative-callout"
          tone="red"
          icon={Film}
          label="RENDER ENGINE // FRAME COMPLETE"
          code="timeline.render({ codec: 'prores-4k' })"
          style={{ top: '16%', left: '5%' }}
        />
        <FloatingTechPanel
          className="aw-creative-callout"
          tone="red"
          icon={Sparkles}
          label="VFX COMPOSITOR // ALPHA PASS"
          code="comp.merge([footage, depth, grade])"
          style={{ bottom: '18%', left: '5%' }}
        />
        <FloatingTechPanel
          className="aw-creative-callout"
          tone="red"
          icon={Gamepad2}
          label="GAME ENGINE // 3D INTERACTIVE"
          code="scene.step({ physics: '60fps' })"
          style={{ top: '62%', left: '34%' }}
        />
      </div>

      {/* Right Foreground Studio Story + Real Production Reels (Brand UI) */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div
          style={{
            marginLeft: 'auto',
            maxWidth: 620,
            backgroundColor: 'rgba(17, 17, 22, 0.88)',
            border: '1px solid rgba(255, 23, 79, 0.34)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderRadius: 12,
            padding: 'clamp(22px, 3.5vw, 34px)',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.82)',
          }}
        >
          <div className="aw-creative-el" style={{ marginBottom: 14 }}>
            <TechnicalTag tone="red">DIVISION 04 // CREATIVE TECHNOLOGY</TechnicalTag>
          </div>

          <h2
            className="aw-creative-el"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(2.8rem, 5.2vw, 4.6rem)',
              lineHeight: 0.9,
              color: '#FFFFFF',
              margin: '0 0 14px',
            }}
          >
            WHERE ENGINEERING MEETS{' '}
            <span style={{ color: '#FF174F' }}>CREATIVITY.</span>
          </h2>

          <p className="aw-creative-el" style={{ margin: '0 0 20px', fontSize: '0.94rem', lineHeight: 1.62, color: '#C4C4CC' }}>
            Cinema camera production, multi-layer VFX compositing, 3D motion graphics, high-retention video editing, and interactive game development.
          </p>

          <div
            className="aw-creative-el"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 10,
              marginBottom: creativeItems.length > 0 ? 18 : 22,
            }}
          >
            {CREATIVE_DISCIPLINES.map((disc) => {
              const Icon = disc.icon;
              return (
                <div
                  key={disc.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 6,
                    backgroundColor: 'rgba(10, 10, 13, 0.85)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    color: '#FFFFFF',
                  }}
                >
                  <Icon size={15} color="#FF174F" />
                  <span>{disc.label}</span>
                </div>
              );
            })}
          </div>

          {creativeItems.length > 0 && (
            <div className="aw-creative-el" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 20 }}>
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
                      backgroundColor: '#050505',
                      border: '1px solid rgba(255, 23, 79, 0.3)',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ position: 'relative', height: 112, backgroundColor: '#07070A', overflow: 'hidden' }}>
                      {thumb && (
                        <img
                          src={thumb}
                          alt={item.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(5,5,5,0.92), transparent 55%)' }} />
                      <span
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 10,
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          backgroundColor: '#FF174F',
                          display: 'grid',
                          placeItems: 'center',
                          color: '#FFFFFF',
                        }}
                      >
                        <Play size={12} fill="#FFFFFF" />
                      </span>
                    </div>
                    <div style={{ padding: '8px 10px', fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="aw-creative-el">
            <MagneticButton variant="primary" onClick={onOpenWork}>
              <span>EXPLORE WORK ARCHIVE</span>
              <ArrowUpRight size={15} />
            </MagneticButton>
          </div>
        </div>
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
              border: '1px solid rgba(255, 23, 79, 0.45)',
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
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </section>
  );
}
