import React, { useRef, useState, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { playClickSound, playHoverSound } from '../../utils/audio.js';
import { mediaUrl, optimizedMediaUrl, isGoogleDriveUrl, getGoogleDriveThumbnailUrl } from '../../api.js';
import { AnimatedSectionTitle, AnimatedParagraph, AnimatedButtonText } from './CinematicTypography.jsx';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';

gsap.registerPlugin(ScrollTrigger);

/** Detect if a portfolio item is a video based on mediaType, Google Drive/YouTube link, or URL extension */
function isVideoItem(item) {
  if (item.mediaType === 'video') return true;
  const url = item.mediaUrl || item.videoUrl || item.fileUrl || '';
  return isGoogleDriveUrl(url) || url.includes('youtu') || /\.(mp4|webm|mov|avi|mkv)/i.test(url);
}

/** Resolve the media source URL with resolution & quality optimization */
function getMediaSrc(item, options = {}) {
  const rawUrl = item.mediaUrl || item.videoUrl || item.thumbnail || item.fileUrl || '';
  if (!rawUrl) return '';
  if (isGoogleDriveUrl(rawUrl)) {
    return getGoogleDriveThumbnailUrl(rawUrl, options.width ? `w${options.width}` : 'w1280');
  }
  return optimizedMediaUrl(rawUrl, options);
}

function PortfolioMediaPreview({ item }) {
  const videoRef = useRef(null);
  const [videoError, setVideoError] = useState(false);
  const [imgError, setImgError] = useState(false);
  const isVideo = isVideoItem(item);
  const rawUrl = item.mediaUrl || item.videoUrl || item.fileUrl || item.thumbnail || '';
  const isDrive = isGoogleDriveUrl(rawUrl);
  const ytMatch = rawUrl.match(/(?:v=|youtu\.be\/|embed\/)([^&?/\s]+)/);
  const isExternalVideo = isDrive || Boolean(ytMatch?.[1]);

  // Clean direct video source for native <video> (non-Drive/YouTube streams)
  let videoSrc = '';
  if (isVideo && rawUrl && !isExternalVideo) {
    const clean = mediaUrl(rawUrl);
    videoSrc = clean.replace(/\/upload\/(?:[a-zA-Z0-9_,:]+\/)?(v\d+\/)/, '/upload/$1');
  }

  // Resolve poster thumbnail
  let poster = '';
  if (item.thumbnail && !item.thumbnail.includes('res.cloudinary.com')) {
    poster = isGoogleDriveUrl(item.thumbnail)
      ? getGoogleDriveThumbnailUrl(item.thumbnail, 'w720')
      : mediaUrl(item.thumbnail);
  } else if (isDrive) {
    poster = getGoogleDriveThumbnailUrl(rawUrl, 'w720');
  } else if (ytMatch?.[1]) {
    poster = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  } else if (rawUrl && rawUrl.includes('res.cloudinary.com') && isVideo) {
    poster = mediaUrl(rawUrl)
      .replace(/\.(mp4|webm|mov|mkv)($|\?)/i, '.jpg')
      .replace(/\/upload\/(?:[a-zA-Z0-9_,:]+\/)?/, '/upload/so_0,w_720,c_limit/');
  } else if (rawUrl) {
    poster = optimizedMediaUrl(rawUrl, { width: 720 });
  }

  // Smooth viewport-based autoplay & pause using IntersectionObserver for top performance
  useEffect(() => {
    if (!isVideo || !videoRef.current || !videoSrc || videoError) return;
    const video = videoRef.current;
    video.defaultMuted = true;
    video.muted = true;

    // Trigger initial play attempt
    video.play().catch(() => {});

    let observer;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.15 }
      );
      observer.observe(video);
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, [isVideo, videoSrc, videoError]);

  if (isVideo && !videoError && videoSrc) {
    return (
      <video
        ref={videoRef}
        src={videoSrc}
        poster={poster || undefined}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        className="port-img"
        loop
        playsInline
        autoPlay
        muted
        preload="metadata"
        onError={() => setVideoError(true)}
        onMouseEnter={(e) => {
          if (e.currentTarget.paused) {
            e.currentTarget.play().catch(() => {});
          }
        }}
      />
    );
  }

  if (poster && !imgError) {
    return (
      <img
        src={poster}
        alt=""
        referrerPolicy="no-referrer"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        className="port-img"
        loading="lazy"
        onError={() => setImgError(true)}
      />
    );
  }

  // Fallback futuristic cyberpunk placeholder
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, rgba(255,45,85,0.15), rgba(12,12,16,0.9))',
      fontSize: '2.5rem',
      color: 'rgba(255,45,85,0.7)'
    }}>
      {isVideo ? '▶' : '🖼'}
    </div>
  );
}

export function FuturisticPortfolio({ portfolio = [], isStandalone = false, onNavigate }) {
  const scrollContainerRef = useRef(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const selectedVideoRef = useRef(null);
  const [selectedVideoError, setSelectedVideoError] = useState(false);
  const [isVideoVertical, setIsVideoVertical] = useState(false);

  // Standalone page filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const categories = ['All', 'Video Editing', 'Web Development', 'App Development', 'Digital Marketing', 'Graphic Design', 'UI/UX Design', 'VFX'];

  // Home Page logic (isStandalone === false): Display 4 items on the landing page showcase
  // Prioritize projects marked as featured, and fill any remaining slots up to 4 with video portfolio items
  const featuredItems = portfolio.filter((item) => Boolean(item.featured));
  const otherItems = portfolio.filter((item) => !item.featured);
  const sortedOthers = [...otherItems].sort((a, b) => {
    const aVid = isVideoItem(a) ? 1 : 0;
    const bVid = isVideoItem(b) ? 1 : 0;
    return bVid - aVid;
  });
  const homeDisplayItems = [...featuredItems, ...sortedOthers].slice(0, 4);

  // Dedicated Portfolio Page logic (isStandalone === true): Display EVERY portfolio project uploaded with category/search filters
  const fullFilteredItems = portfolio.filter((item) => {
    const matchesSearch = !search || item.title?.toLowerCase().includes(search.toLowerCase()) || item.client?.toLowerCase().includes(search.toLowerCase()) || item.description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.service === categoryFilter || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const items = isStandalone ? fullFilteredItems : homeDisplayItems;

  const scroll = (direction) => {
    playClickSound();
    if (scrollContainerRef.current) {
      const amount = direction === 'left' ? -420 : 420;
      scrollContainerRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (items.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.port-card',
        { x: 40, opacity: 0.8 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: scrollContainerRef.current,
            start: 'top 90%',
          }
        }
      );
    });
    return () => ctx.revert();
  }, [items]);

  // Reset modal video error and vertical state when selecting new item
  useEffect(() => {
    setSelectedVideoError(false);
    setIsVideoVertical(false);
  }, [selectedItem]);

  // Play modal video when opened
  useEffect(() => {
    if (selectedItem && isVideoItem(selectedItem) && selectedVideoRef.current) {
      selectedVideoRef.current.defaultMuted = true;
      selectedVideoRef.current.muted = true;
      selectedVideoRef.current.play().catch(() => {});
    }
  }, [selectedItem]);

  return (
    <section
      id={isStandalone ? "portfolio" : "work"}
      style={{
        padding: 'clamp(72px, 8vw, 112px) 0',
        position: 'relative',
        overflow: 'hidden',
        background: isStandalone ? 'transparent' : '#050505',
        borderTop: isStandalone ? 'none' : '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {!isStandalone && <div id="portfolio" style={{ position: 'absolute', top: 0 }} aria-hidden="true" />}
      <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 clamp(16px, 4vw, 32px) 32px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20 }}>
          <div>
            <AnimatedSectionTitle
              label={isStandalone ? "COMPLETE WORK ARCHIVE" : "SECTION 09 // OUR WORK"}
              title={isStandalone ? "OUR FULL PORTFOLIO & RECENT PROJECTS" : "BUILT WITH PURPOSE. DELIVERED WITH PRECISION."}
              sub={isStandalone ? `Explore all ${portfolio.length} video edits, web apps, VFX reels, and brand campaigns delivered by Assets Weber.` : "Real production deployments, web applications, AI systems, and creative technology reels delivered by Assets Weber."}
              animationStyle="portfolio"
            />
          </div>

          {/* Action buttons or slider controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {!isStandalone && onNavigate && (
              <button
                onClick={() => { playClickSound(); onNavigate('portfolio'); }}
                onMouseEnter={playHoverSound}
                style={{
                  padding: '12px 24px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(255, 45, 85, 0.15)',
                  border: '1px solid #ff2d55',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  boxShadow: '0 0 20px rgba(255, 45, 85, 0.3)',
                  transition: 'all 0.2s ease'
                }}
              >
                View Full Portfolio ({portfolio.length}) →
              </button>
            )}

            {!isStandalone && items.length > 0 && (
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => scroll('left')}
                  onMouseEnter={playHoverSound}
                  style={{
                    width: 48, height: 48, borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 45, 85, 0.3)',
                    color: '#ffffff', fontSize: '1.2rem', cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  ←
                </button>
                <button
                  onClick={() => scroll('right')}
                  onMouseEnter={playHoverSound}
                  style={{
                    width: 48, height: 48, borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 45, 85, 0.3)',
                    color: '#ffffff', fontSize: '1.2rem', cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Standalone Filter & Search Bar */}
        {isStandalone && (
          <div style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(14, 14, 20, 0.8)', padding: 20, borderRadius: 20, border: '1px solid rgba(255, 45, 85, 0.25)' }}>
            {/* Category Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { playClickSound(); setCategoryFilter(cat); }}
                  onMouseEnter={playHoverSound}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: categoryFilter === cat ? '1px solid #ff2d55' : '1px solid rgba(255, 255, 255, 0.1)',
                    backgroundColor: categoryFilter === cat ? '#ff2d55' : 'rgba(255, 255, 255, 0.05)',
                    color: '#ffffff',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div style={{ minWidth: 260, flex: 1, maxWidth: 360 }}>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects by title or client..."
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  border: '1px solid rgba(255, 45, 85, 0.3)',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  outline: 'none'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        /* Empty state */
        <div style={{ textAlign: 'center', padding: '60px 32px' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16, opacity: 0.3 }}>⬡</div>
          <h4 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
            NO PROJECTS FOUND
          </h4>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.9rem', maxWidth: 420, margin: '0 auto' }}>
            {isStandalone ? "No projects match your selected filter or search query." : "No projects featured yet. Mark projects as featured in the Team Dashboard to display them here."}
          </p>
        </div>
      ) : isStandalone ? (
        /* Standalone Page Responsive Grid */
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 clamp(16px, 4vw, 32px) 40px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              onClick={() => { playClickSound(); setSelectedItem(item); }}
              onMouseEnter={playHoverSound}
              style={{
                borderRadius: 28,
                backgroundColor: 'rgba(14, 14, 20, 0.8)',
                border: '1px solid rgba(255, 45, 85, 0.3)',
                backdropFilter: 'blur(24px)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
                overflow: 'hidden', cursor: 'pointer',
                transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
              className="port-card"
            >
              <div style={{ position: 'relative', height: 240, overflow: 'hidden' }}>
                <PortfolioMediaPreview item={item} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(14, 14, 20, 1) 0%, transparent 60%)', pointerEvents: 'none' }} />
                {isVideoItem(item) && (
                  <div style={{
                    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    width: 48, height: 48, borderRadius: '50%', backgroundColor: 'rgba(255,45,85,0.85)',
                    display: 'grid', placeItems: 'center', color: '#fff', fontSize: '1.2rem',
                    boxShadow: '0 0 20px rgba(255,45,85,0.6)', pointerEvents: 'none'
                  }}>▶</div>
                )}
                <span style={{
                  position: 'absolute', top: 16, left: 16, padding: '6px 14px', borderRadius: 999,
                  backgroundColor: 'rgba(10, 10, 14, 0.85)', border: '1px solid rgba(255, 45, 85, 0.5)',
                  color: '#ff2d55', fontSize: '0.72rem', fontFamily: 'monospace', letterSpacing: '0.15em'
                }}>
                  {item.service || item.category || 'DEPLOYMENT'}
                </span>
              </div>

              <div style={{ padding: '24px 28px 28px' }}>
                <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', color: '#ffffff', margin: '0 0 10px 0', lineHeight: 1.1 }}>
                  {item.title}
                </h3>
                <AnimatedParagraph style={{
                  color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.88rem', lineHeight: 1.6,
                  marginBottom: 20, display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden'
                }}>
                  {item.description || item.desc || ''}
                </AnimatedParagraph>

                {item.outcome && (
                  <div style={{
                    padding: '10px 14px', borderRadius: 12,
                    backgroundColor: 'rgba(255, 45, 85, 0.1)', border: '1px solid rgba(255, 45, 85, 0.25)',
                    color: '#ff2d55', fontSize: '0.78rem', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    {item.outcome}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Home Page 3D Horizontal Slider */
        <div
          ref={scrollContainerRef}
          style={{
            display: 'flex', gap: 24, overflowX: 'auto',
            scrollSnapType: 'x mandatory', padding: '20px clamp(16px, 4vw, 32px) 40px',
            scrollbarWidth: 'none'
          }}
        >
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              onClick={() => { playClickSound(); setSelectedItem(item); }}
              onMouseEnter={playHoverSound}
              style={{
                flex: '0 0 clamp(280px, 85vw, 420px)', scrollSnapAlign: 'start', borderRadius: 28,
                backgroundColor: 'rgba(14, 14, 20, 0.8)',
                border: '1px solid rgba(255, 45, 85, 0.3)',
                backdropFilter: 'blur(24px)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
                overflow: 'hidden', cursor: 'pointer',
                transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                perspective: 1000
              }}
              className="port-card"
            >
              {/* Media Container with Cinematic Zoom */}
              <div style={{ position: 'relative', height: 260, overflow: 'hidden' }}>
                <PortfolioMediaPreview item={item} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(14, 14, 20, 1) 0%, transparent 60%)', pointerEvents: 'none' }} />
                {isVideoItem(item) && (
                  <div style={{
                    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    width: 48, height: 48, borderRadius: '50%', backgroundColor: 'rgba(255,45,85,0.85)',
                    display: 'grid', placeItems: 'center', color: '#fff', fontSize: '1.2rem',
                    boxShadow: '0 0 20px rgba(255,45,85,0.6)', pointerEvents: 'none'
                  }}>▶</div>
                )}
                <span style={{
                  position: 'absolute', top: 16, left: 16, padding: '6px 14px', borderRadius: 999,
                  backgroundColor: 'rgba(10, 10, 14, 0.85)', border: '1px solid rgba(255, 45, 85, 0.5)',
                  color: '#ff2d55', fontSize: '0.72rem', fontFamily: 'monospace', letterSpacing: '0.15em'
                }}>
                  {item.service || item.category || 'DEPLOYMENT'}
                </span>
              </div>

              {/* Card Meta Details */}
              <div style={{ padding: '24px 28px 28px' }}>
                <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', color: '#ffffff', margin: '0 0 10px 0', lineHeight: 1.1 }}>
                  {item.title}
                </h3>
                <AnimatedParagraph style={{
                  color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.88rem', lineHeight: 1.6,
                  marginBottom: 20, display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden'
                }}>
                  {item.description || item.desc || ''}
                </AnimatedParagraph>

                {item.outcome && (
                  <div style={{
                    padding: '10px 14px', borderRadius: 12,
                    backgroundColor: 'rgba(255, 45, 85, 0.1)', border: '1px solid rgba(255, 45, 85, 0.25)',
                    color: '#ff2d55', fontSize: '0.78rem', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    {item.outcome}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Modal Preview */}
      {selectedItem && (
        <div
          onClick={() => { playClickSound(); setSelectedItem(null); }}
          style={{
            position: 'fixed', inset: 0, zIndex: 99999,
            backgroundColor: 'rgba(2, 2, 4, 0.88)', backdropFilter: 'blur(32px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(10px, 3vw, 24px)'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative', width: '100%', maxWidth: 780,
              backgroundColor: 'rgba(14, 14, 20, 0.95)',
              border: '1px solid rgba(255, 45, 85, 0.5)', borderRadius: 28,
              padding: 'clamp(20px, 4vw, 40px)', boxShadow: '0 30px 100px rgba(0,0,0,0.95), 0 0 60px rgba(255, 45, 85, 0.3)',
              maxHeight: '92dvh', overflowY: 'auto'
            }}
          >
            <button
              onClick={() => { playClickSound(); setSelectedItem(null); }}
              style={{
                position: 'absolute', top: 18, right: 18, width: 38, height: 38,
                borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.2)', color: '#ffffff',
                fontSize: '1.2rem', cursor: 'pointer', zIndex: 10
              }}
            >
              ✕
            </button>

            <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#ff2d55', letterSpacing: '0.2em' }}>
              PROJECT INSPECTION // {selectedItem.service || selectedItem.category || 'DEPLOYMENT'}
            </span>
            <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(1.8rem, 5vw, 3rem)', color: '#ffffff', margin: '8px 0 20px 0', lineHeight: 1 }}>
              {selectedItem.title}
            </h2>

            {/* Modal media: video or image */}
            {isVideoItem(selectedItem) ? (
              <div style={{ width: '100%', marginBottom: 24 }}>
                <FuturisticVideoPlayer
                  src={selectedItem.mediaUrl || selectedItem.videoUrl || selectedItem.fileUrl}
                  poster={selectedItem.thumbnail || (selectedItem.mediaUrl && selectedItem.mediaUrl.includes('res.cloudinary.com') ? mediaUrl(selectedItem.mediaUrl).replace(/\.(mp4|webm|mov|mkv)($|\?)/i, '.jpg').replace(/\/upload\/(?:[a-zA-Z0-9_,:]+\/)?/, '/upload/so_0,w_1280,c_limit/') : '')}
                  title={selectedItem.title}
                  autoPlay={true}
                />
              </div>
            ) : getMediaSrc(selectedItem) ? (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                width: '100%',
                marginBottom: 24,
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                borderRadius: 24,
                padding: isVideoVertical ? '20px 0' : '0',
                border: '1px solid rgba(255, 45, 85, 0.3)',
                overflow: 'hidden'
              }}>
                <img
                  src={getMediaSrc(selectedItem, { width: 1280 })}
                  alt={selectedItem.title}
                  onLoad={(e) => {
                    if (e.target.naturalHeight > e.target.naturalWidth) {
                      setIsVideoVertical(true);
                    }
                  }}
                  style={{
                    width: isVideoVertical ? 'auto' : '100%',
                    maxWidth: isVideoVertical ? '360px' : '100%',
                    maxHeight: isVideoVertical ? '65vh' : '55vh',
                    height: isVideoVertical ? '520px' : 'auto',
                    aspectRatio: isVideoVertical ? '9/16' : 'auto',
                    objectFit: 'contain',
                    borderRadius: isVideoVertical ? 20 : 16,
                  }}
                />
              </div>
            ) : (
              <div style={{
                width: '100%', height: 320, borderRadius: 20, marginBottom: 24,
                background: 'linear-gradient(135deg, rgba(255,45,85,0.15), rgba(12,12,16,0.9))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1px solid rgba(255,255,255,0.1)', fontSize: '3rem', color: 'rgba(255,255,255,0.2)'
              }}>⬡</div>
            )}

            <AnimatedParagraph style={{ color: 'rgba(255,255,255,0.7)', fontSize: '1rem', lineHeight: 1.75, marginBottom: 24 }}>
              {selectedItem.description || selectedItem.desc || ''}
            </AnimatedParagraph>

            {selectedItem.outcome && (
              <div style={{ padding: 16, borderRadius: 16, backgroundColor: 'rgba(255,45,85,0.12)', border: '1px solid rgba(255,45,85,0.3)', color: '#ff2d55', fontWeight: 600, marginBottom: 24 }}>
                KEY IMPACT: {selectedItem.outcome}
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        .port-card:hover {
          transform: translateY(-10px) scale(1.02);
          border-color: rgba(255, 45, 85, 0.65) !important;
          box-shadow: 0 30px 60px rgba(255, 45, 85, 0.3) !important;
        }
        .port-card:hover .port-img {
          transform: scale(1.08);
        }
      `}</style>
    </section>
  );
}
