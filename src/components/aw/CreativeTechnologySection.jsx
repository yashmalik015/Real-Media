import { useState } from 'react';
import { Film, Sparkles, Gamepad2, Box, Layers, ArrowUpRight, Play } from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../api.js';
import { ArchitecturalCard, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';

const CREATIVE_DISCIPLINES = [
  {
    id: 'video',
    label: 'Cinematic Video Production',
    icon: Film,
    detail: 'High-retention brand films, trailers, documentaries, and short-form social reels.',
  },
  {
    id: 'vfx',
    label: 'VFX & Compositing',
    icon: Sparkles,
    detail: 'Clean plate compositing, camera tracking, CGI integration, and dynamic visual finishing.',
  },
  {
    id: '3d',
    label: '3D & Motion Graphics',
    icon: Box,
    detail: 'Interactive WebGL scenes, product renders, kinetic typography, and broadcast motion systems.',
  },
  {
    id: 'game',
    label: 'Game Development',
    icon: Gamepad2,
    detail: 'Interactive 2D/3D gameplay systems, multiplayer foundations, and experiential brand worlds.',
  },
];

export function CreativeTechnologySection({ portfolio = [], onOpenWork }) {
  const [previewItem, setPreviewItem] = useState(null);

  // Pull real creative portfolio items (Video Editing, VFX, Game Development, Graphic Design)
  const creativeItems = (portfolio || [])
    .filter((item) => {
      const s = (item.service || item.category || '').toLowerCase();
      return s.includes('video') || s.includes('vfx') || s.includes('game') || s.includes('graphic');
    })
    .slice(0, 4);

  return (
    <section
      id="creative-tech"
      className="aw-section"
      style={{
        backgroundColor: '#050505',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 07 // CREATIVE TECHNOLOGY"
          title="WHERE TECHNOLOGY MEETS CREATIVITY."
          accentWord="CREATIVITY."
          subtitle="Combining engineering discipline with visual storytelling—across game development, VFX, 3D motion, and high-retention video production."
          rightSlot={
            <button
              type="button"
              onClick={onOpenWork}
              className="aw-btn-secondary"
            >
              <span>FULL ARCHIVE</span>
              <ArrowUpRight size={15} />
            </button>
          }
        />

        {/* 4 Discipline Matrix */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
            gap: 16,
            marginBottom: 32,
          }}
        >
          {CREATIVE_DISCIPLINES.map((disc) => {
            const Icon = disc.icon;
            return (
              <ArchitecturalCard key={disc.id} style={{ padding: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 6,
                      backgroundColor: 'rgba(255, 23, 79, 0.12)',
                      border: '1px solid rgba(255, 23, 79, 0.35)',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#FF174F',
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--aw-font-heading)',
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      color: '#FFFFFF',
                      margin: 0,
                    }}
                  >
                    {disc.label}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.55, color: '#92929B' }}>
                    {disc.detail}
                  </p>
                </div>
              </ArchitecturalCard>
            );
          })}
        </div>

        {/* Real Portfolio Media Gallery */}
        {creativeItems.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: 18,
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
                  style={{
                    position: 'relative',
                    padding: 0,
                    borderRadius: 8,
                    overflow: 'hidden',
                    backgroundColor: '#0A0A0D',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ position: 'relative', height: 190, backgroundColor: '#07070A', overflow: 'hidden' }}>
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'grid',
                          placeItems: 'center',
                          background: 'linear-gradient(135deg, rgba(255,23,79,0.14), #0A0A0D)',
                        }}
                      >
                        <Layers size={28} color="#FF174F" />
                      </div>
                    )}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(to top, rgba(5,5,5,0.92), transparent 60%)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                      }}
                    >
                      <TechnicalTag tone="red">{item.service || 'CREATIVE'}</TechnicalTag>
                    </div>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 12,
                        right: 12,
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        backgroundColor: '#FF174F',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#FFFFFF',
                      }}
                    >
                      <Play size={14} fill="#FFFFFF" />
                    </div>
                  </div>
                  <div style={{ padding: '14px 16px' }}>
                    <div style={{ fontFamily: 'var(--aw-font-heading)', fontWeight: 600, fontSize: '0.98rem', color: '#FFFFFF' }}>
                      {item.title}
                    </div>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#92929B', marginTop: 4 }}>
                      {item.client || 'Assets Weber'}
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
          onClick={() => setPreviewItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(5, 5, 8, 0.9)',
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
              maxWidth: 780,
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 23, 79, 0.4)',
              borderRadius: 10,
              padding: 24,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2rem', margin: 0, color: '#FFFFFF' }}>
                {previewItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 6,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF',
                }}
              >
                ✕
              </button>
            </div>
            <FuturisticVideoPlayer
              src={previewItem.mediaUrl || previewItem.videoUrl || previewItem.fileUrl}
              poster={previewItem.thumbnail}
              title={previewItem.title}
              autoPlay={true}
            />
          </div>
        </div>
      )}
    </section>
  );
}
