import { useState } from 'react';
import { Play, X } from 'lucide-react';
import {
  getGoogleDrivePreviewUrl,
  getGoogleDriveThumbnailUrl,
  isGoogleDriveUrl,
  mediaUrl,
} from '../../api.js';

/**
 * ProductMockupCover — Renders either the product's UI demo video (inline Drive/MP4 playback),
 * admin-uploaded cover image, or a bespoke architectural interface mockup tailored to its category.
 * Never overlays duplicate title/category pills.
 */
export function ProductMockupCover({ product, height = 210, enableVideo = true }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const rawVideo = String(product?.videoUrl || '').trim();
  const hasVideo = enableVideo && Boolean(rawVideo) && !videoFailed;
  const isDriveVideo = hasVideo && isGoogleDriveUrl(rawVideo);
  const isYouTube = hasVideo && (rawVideo.includes('youtube.com') || rawVideo.includes('youtu.be'));
  const isDirectVideo = hasVideo && !isDriveVideo && !isYouTube;

  const rawThumb = product?.thumbnailUrl || product?.thumbnail || product?.logo || (isDriveVideo ? rawVideo : '');
  const hasRealImage = Boolean(rawThumb) && !imgFailed;

  if (playingVideo && hasVideo) {
    return (
      <div
        className="aw-mockup-stage"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '100%',
          height,
          overflow: 'hidden',
          background: '#050508',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {isDriveVideo ? (
          <iframe
            src={getGoogleDrivePreviewUrl(rawVideo)}
            title={`${product?.name || 'Product'} UI Demo Video`}
            allow="autoplay; fullscreen"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
          />
        ) : (
          <video
            src={mediaUrl(rawVideo)}
            controls
            autoPlay
            muted
            playsInline
            onError={() => {
              setVideoFailed(true);
              setPlayingVideo(false);
            }}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPlayingVideo(false);
          }}
          aria-label="Close video preview"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 4,
            width: 28,
            height: 28,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'rgba(8,8,12,0.86)',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={13} />
        </button>
      </div>
    );
  }

  if (isDirectVideo) {
    return (
      <div
        className="aw-mockup-stage"
        style={{
          position: 'relative',
          width: '100%',
          height,
          overflow: 'hidden',
          background: '#050508',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <video
          src={mediaUrl(rawVideo)}
          poster={hasRealImage ? (isGoogleDriveUrl(rawThumb) ? getGoogleDriveThumbnailUrl(rawThumb, 'w1280') : mediaUrl(rawThumb)) : undefined}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
          className="aw-mockup-zoom"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPlayingVideo(true);
          }}
          aria-label={`Play ${product?.name || 'product'} demo video with controls`}
          style={{
            position: 'absolute',
            bottom: 10,
            right: 10,
            zIndex: 3,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            borderRadius: 999,
            border: '1px solid rgba(255,23,79,0.55)',
            background: 'rgba(10,10,14,0.88)',
            color: '#fff',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.62rem',
            letterSpacing: '0.08em',
            cursor: 'pointer',
          }}
        >
          <Play size={10} fill="#FF174F" color="#FF174F" />
          UI DEMO
        </button>
      </div>
    );
  }

  if (hasRealImage) {
    const src = isGoogleDriveUrl(rawThumb)
      ? getGoogleDriveThumbnailUrl(rawThumb, 'w1280')
      : mediaUrl(rawThumb);
    return (
      <div
        className="aw-mockup-stage"
        style={{
          position: 'relative',
          width: '100%',
          height,
          overflow: 'hidden',
          background: '#09090D',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <img
          src={src}
          alt={product.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="aw-mockup-zoom"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        {hasVideo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPlayingVideo(true);
            }}
            aria-label={`Play ${product?.name || 'product'} UI demo video`}
            style={{
              position: 'absolute',
              bottom: 10,
              right: 10,
              zIndex: 3,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: '#FF174F',
              color: '#fff',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.64rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(255,23,79,0.4)',
            }}
          >
            <Play size={11} fill="currentColor" />
            PLAY UI DEMO
          </button>
        )}
      </div>
    );
  }

  const cat = (product?.category || '').toLowerCase();
  const slug = (product?.slug || '').toLowerCase();

  let variant = 'web';
  if (cat.includes('mobile') || /android|ios|duo/.test(slug)) variant = 'mobile';
  else if (cat.includes('desktop') || slug.includes('desk')) variant = 'desktop';
  else if (cat.includes('llm') || /knowledgeai|agentos/.test(slug)) variant = 'llm';
  else if (cat.includes('ai') || /smartbot|whatsflow|leadflow|autopilot/.test(slug)) variant = 'automation';
  else if (cat.includes('saas') || /clienthub|eduhub|saasforge/.test(slug)) variant = 'saas';
  else if (cat.includes('enterprise') || cat.includes('operating') || slug.includes('pos')) variant = 'enterprise';
  else if (slug.includes('commerce')) variant = 'commerce';

  const isDualPhone = slug.includes('duo');

  return (
    <div
      className="aw-mockup-stage"
      style={{
        position: 'relative',
        width: '100%',
        height,
        overflow: 'hidden',
        background: 'linear-gradient(155deg, #0D0E14 0%, #07070A 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'grid',
        placeItems: 'center',
        padding: 18,
      }}
    >
      {/* Subtle Blueprint Grid */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          pointerEvents: 'none',
        }}
      />

      {hasVideo && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPlayingVideo(true);
          }}
          aria-label={`Play ${product?.name || 'product'} UI demo video`}
          style={{
            position: 'absolute',
            bottom: 10,
            right: 10,
            zIndex: 4,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.2)',
            background: '#FF174F',
            color: '#fff',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.64rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(255,23,79,0.4)',
          }}
        >
          <Play size={11} fill="currentColor" />
          PLAY UI DEMO
        </button>
      )}

      <div
        className="aw-mockup-zoom"
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          display: 'grid',
          placeItems: 'center',
          transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {(variant === 'web' || variant === 'commerce') && (
          <div style={{ width: '92%', height: '90%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            {/* Desktop Browser Frame */}
            <div
              style={{
                width: '86%',
                height: '88%',
                borderRadius: 6,
                background: '#11121A',
                border: '1px solid rgba(255,255,255,0.12)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 14px 32px rgba(0,0,0,0.65)',
              }}
            >
              <div style={{ height: 18, background: '#181924', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 5, padding: '0 8px' }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#FF174F' }} />
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.22)' }} />
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.15)' }} />
                <span style={{ marginLeft: 8, width: '44%', height: 6, borderRadius: 2, background: 'rgba(255,255,255,0.07)' }} />
              </div>
              <div style={{ padding: 10, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ height: 42, borderRadius: 4, background: 'rgba(255,23,79,0.08)', border: '1px solid rgba(255,23,79,0.24)', padding: '7px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '58%' }}>
                    <div style={{ height: 6, width: '85%', borderRadius: 2, background: '#FFFFFF' }} />
                    <div style={{ height: 4, width: '62%', borderRadius: 2, background: 'rgba(255,255,255,0.32)' }} />
                  </div>
                  <div style={{ width: 34, height: 14, borderRadius: 3, background: '#FF174F' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: variant === 'commerce' ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: 6, flex: 1 }}>
                  {(variant === 'commerce' ? [1, 2, 3] : [1, 2]).map((n) => (
                    <div key={n} style={{ borderRadius: 4, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', padding: 6, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ height: 22, borderRadius: 2, background: 'rgba(255,255,255,0.06)' }} />
                      <div style={{ height: 4, width: '70%', borderRadius: 2, background: 'rgba(255,255,255,0.22)' }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Compact Mobile Frame Preview Overlay */}
            <div
              style={{
                position: 'absolute',
                right: 2,
                bottom: 2,
                width: 48,
                height: 82,
                borderRadius: 8,
                background: '#08090D',
                border: '1px solid rgba(255,23,79,0.45)',
                padding: 5,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                boxShadow: '0 10px 24px rgba(0,0,0,0.8)',
              }}
            >
              <div style={{ width: 14, height: 2, borderRadius: 2, background: 'rgba(255,255,255,0.2)', margin: '0 auto' }} />
              <div style={{ height: 22, borderRadius: 3, background: 'rgba(255,23,79,0.18)', border: '1px solid rgba(255,23,79,0.3)' }} />
              <div style={{ flex: 1, borderRadius: 3, background: 'rgba(255,255,255,0.05)' }} />
              <div style={{ height: 8, borderRadius: 2, background: '#FF174F' }} />
            </div>
          </div>
        )}

        {variant === 'mobile' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, height: '94%' }}>
            {(isDualPhone ? [0, 1] : [0]).map((idx) => (
              <div
                key={idx}
                style={{
                  width: isDualPhone ? 76 : 86,
                  height: isDualPhone ? (idx === 0 ? 138 : 130) : 144,
                  borderRadius: 12,
                  background: '#0B0C12',
                  border: `1px solid ${idx === 0 ? 'rgba(255,23,79,0.52)' : 'rgba(255,255,255,0.18)'}`,
                  padding: '8px 7px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  boxShadow: '0 14px 30px rgba(0,0,0,0.75)',
                  transform: isDualPhone ? `translateY(${idx === 0 ? -4 : 6}px)` : 'none',
                }}
              >
                <div style={{ width: 20, height: 3, borderRadius: 3, background: 'rgba(255,255,255,0.22)', margin: '0 auto' }} />
                <div style={{ height: 34, borderRadius: 5, background: idx === 0 ? 'rgba(255,23,79,0.15)' : 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', padding: 6 }}>
                  <div style={{ height: 5, width: '65%', borderRadius: 2, background: '#FFFFFF', marginBottom: 4 }} />
                  <div style={{ height: 4, width: '40%', borderRadius: 2, background: '#FF174F' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, flex: 1 }}>
                  {[1, 2, 3, 4].map((c) => (
                    <div key={c} style={{ borderRadius: 4, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-around', paddingTop: 3, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF174F' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.22)' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.22)' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {(variant === 'saas' || variant === 'desktop') && (
          <div
            style={{
              width: '90%',
              height: '88%',
              borderRadius: 6,
              background: '#101119',
              border: '1px solid rgba(255,255,255,0.12)',
              display: 'grid',
              gridTemplateColumns: '54px 1fr',
              overflow: 'hidden',
              boxShadow: '0 14px 32px rgba(0,0,0,0.7)',
            }}
          >
            <div style={{ background: '#090A0F', borderRight: '1px solid rgba(255,255,255,0.07)', padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ width: 18, height: 18, borderRadius: 4, background: '#FF174F', marginBottom: 4 }} />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} style={{ height: 6, borderRadius: 2, background: i === 1 ? 'rgba(255,23,79,0.55)' : 'rgba(255,255,255,0.12)' }} />
              ))}
            </div>
            <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {[1, 2, 3].map((k) => (
                  <div key={k} style={{ padding: 6, borderRadius: 4, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ height: 4, width: '50%', background: 'rgba(255,255,255,0.24)', marginBottom: 4 }} />
                    <div style={{ height: 7, width: '75%', background: k === 1 ? '#FF174F' : '#FFFFFF', borderRadius: 1 }} />
                  </div>
                ))}
              </div>
              <div style={{ flex: 1, borderRadius: 4, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', padding: 8, display: 'flex', alignItems: 'flex-end', gap: 6 }}>
                {[42, 68, 54, 86, 64, 94, 78].map((h, i) => (
                  <div key={i} style={{ flex: 1, height: `${h}%`, borderRadius: '2px 2px 0 0', background: i === 5 ? '#FF174F' : 'rgba(255,255,255,0.16)' }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {(variant === 'automation' || variant === 'llm') && (
          <div style={{ width: '92%', height: '86%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              {(variant === 'llm' ? ['INDEX', 'RAG', 'OUTPUT'] : ['INPUT', 'WORKFLOW', 'ACTION']).map((node, i) => (
                <div key={node} style={{ display: 'flex', alignItems: 'center', flex: 1, gap: 6 }}>
                  <div
                    style={{
                      flex: 1,
                      padding: '10px 6px',
                      borderRadius: 6,
                      background: i === 1 ? 'rgba(255,23,79,0.14)' : '#11121A',
                      border: `1px solid ${i === 1 ? 'rgba(255,23,79,0.55)' : 'rgba(255,255,255,0.12)'}`,
                      textAlign: 'center',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.62rem',
                      color: '#FFFFFF',
                      letterSpacing: '0.08em',
                    }}
                  >
                    {node}
                  </div>
                  {i < 2 && <div style={{ width: 14, height: 1, background: '#FF174F' }} />}
                </div>
              ))}
            </div>
            <div style={{ padding: 10, borderRadius: 6, background: '#0E0F16', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.58rem', color: '#34D399' }}>● PIPELINE READY</span>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.58rem', color: '#92929B' }}>API HOOK ACTIVE</span>
              </div>
              <div style={{ height: 4, width: '82%', borderRadius: 2, background: 'rgba(255,255,255,0.18)' }} />
              <div style={{ height: 4, width: '58%', borderRadius: 2, background: 'rgba(255,255,255,0.1)' }} />
            </div>
          </div>
        )}

        {variant === 'enterprise' && (
          <div style={{ width: '88%', height: '86%', display: 'grid', gridTemplateRows: 'repeat(3, 1fr)', gap: 8 }}>
            {['CORE COMPUTE // NODE 01', 'BILLING & API GATEWAY // NODE 02', 'DATABASE CLUSTER // REPLICA'].map((rack, idx) => (
              <div
                key={rack}
                style={{
                  borderRadius: 5,
                  background: '#11121A',
                  border: `1px solid ${idx === 1 ? 'rgba(255,23,79,0.42)' : 'rgba(255,255,255,0.1)'}`,
                  padding: '0 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#D4D4DC', letterSpacing: '0.07em' }}>
                  {rack}
                </span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34D399' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: idx === 1 ? '#FF174F' : 'rgba(255,255,255,0.2)' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
