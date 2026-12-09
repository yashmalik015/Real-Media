import { lazy, useState } from 'react';
import { Film, Sparkles, Gamepad2, Box, ArrowUpRight, Play } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const CreativeScene3D = lazy(() => import('../three/CreativeScene3D.jsx'));

const CREATIVE_DISCIPLINES = [
  { id: 'video', label: 'Video Production', icon: Film },
  { id: 'vfx', label: 'Visual Effects', icon: Sparkles },
  { id: '3d', label: '3D Animation', icon: Box },
  { id: 'game', label: 'Interactive Games', icon: Gamepad2 },
];

export function CreativeTechnologySection({ portfolio = [], onOpenWork }) {
  const [previewItem, setPreviewItem] = useState(null);

  const creativeItems = (portfolio || [])
    .filter((item) => {
      const text = `${item.category || ''} ${item.title || ''}`.toLowerCase();
      return (
        item.mediaType === 'video' ||
        text.includes('video') ||
        text.includes('vfx') ||
        text.includes('edit') ||
        text.includes('motion') ||
        text.includes('film') ||
        text.includes('3d')
      );
    })
    .slice(0, 2);

  return (
    <>
      <ScrollShowcaseShell
        id="creative-tech"
        gradient="radial-gradient(ellipse 68% 60% at 48% 50%, rgba(255, 150, 61, 0.095) 0%, rgba(145, 100, 255, 0.05) 36%, transparent 74%)"
        textSide="right"
        eyebrow="04 // CREATIVE TECHNOLOGY"
        introTitle="WHERE ENGINEERING MEETS CREATIVITY."
        introAccentWord="CREATIVITY."
        pinEnd="+=125%"
        SceneComponent={CreativeScene3D}
        sceneProps={{ alignLeft: true }}
      >
        <TechnicalTag tone="red">04 // CREATIVE TECHNOLOGY</TechnicalTag>

        <h2 className="aw-section-title">
          WHERE ENGINEERING MEETS <span style={{ color: '#FF174F' }}>CREATIVITY.</span>
        </h2>

        <p className="aw-section-body">
          Cinema-grade video production, layered visual effects, 3D motion graphics, and
          interactive game experiences built cleanly in-house.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: creativeItems.length > 0 ? 16 : 22,
          }}
        >
          {CREATIVE_DISCIPLINES.map((disc) => {
            const Icon = disc.icon;
            return (
              <span
                key={disc.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 12px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(17, 17, 22, 0.65)',
                  border: '1px solid rgba(255, 255, 255, 0.09)',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.69rem',
                  color: '#FFFFFF',
                }}
              >
                <Icon size={13} color="#FF174F" />
                <span>{disc.label}</span>
              </span>
            );
          })}
        </div>

        {/* Real Portfolio Reels Strip */}
        {creativeItems.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 12,
              marginBottom: 20,
            }}
          >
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
                  className="aw-card"
                  style={{
                    position: 'relative',
                    padding: 0,
                    overflow: 'hidden',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ position: 'relative', height: 96, backgroundColor: '#07070A', overflow: 'hidden' }}>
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
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(to top, rgba(5,5,5,0.9), transparent 55%)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: 10,
                        bottom: 10,
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        backgroundColor: '#FF174F',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#FFFFFF',
                      }}
                    >
                      <Play size={11} fill="currentColor" />
                    </span>
                  </div>
                  <div style={{ padding: '8px 12px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>
                      {item.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div>
          <MagneticButton variant="primary" onClick={onOpenWork}>
            <span>EXPLORE CREATIVE WORK</span>
            <ArrowUpRight size={15} />
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            backgroundColor: 'rgba(5, 5, 8, 0.88)',
            backdropFilter: 'blur(12px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 920,
              backgroundColor: '#0A0A0D',
              border: '1px solid rgba(255,23,79,0.4)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '14px 18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <span style={{ fontFamily: 'var(--aw-font-heading)', color: '#FFFFFF', fontWeight: 600 }}>
                {previewItem.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                style={{
                  background: 'none',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 4,
                  color: '#FFF',
                  padding: '5px 12px',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                }}
              >
                CLOSE
              </button>
            </div>
            <div style={{ aspectRatio: '16 / 9', backgroundColor: '#000' }}>
              <FuturisticVideoPlayer
                src={mediaUrl(previewItem.mediaUrl || previewItem.videoUrl || '')}
                title={previewItem.title}
                autoPlay
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CreativeTechnologySection;
