import { useState } from 'react';
import { playClickSound, playHoverSound } from '../../utils/audio.js';
import { mediaUrl, isGoogleDriveUrl, getGoogleDriveThumbnailUrl } from '../../api.js';
import { AnimatedSectionTitle, AnimatedParagraph, AnimatedButtonText } from './CinematicTypography.jsx';

function getCourseThumbnail(course) {
  if (course.thumbnail && !course.thumbnail.includes('res.cloudinary.com')) {
    return isGoogleDriveUrl(course.thumbnail) ? getGoogleDriveThumbnailUrl(course.thumbnail, 'w1280') : mediaUrl(course.thumbnail);
  }
  if (course.modules) {
    for (const m of course.modules) {
      for (const l of (m.lessons || [])) {
        if (l.thumbnail && !l.thumbnail.includes('res.cloudinary.com')) {
          return isGoogleDriveUrl(l.thumbnail) ? getGoogleDriveThumbnailUrl(l.thumbnail, 'w1280') : mediaUrl(l.thumbnail);
        }
        const link = l.driveLink || l.videoUrl || '';
        const ytMatch = link.match(/(?:v=|youtu\.be\/|embed\/)([^&?/\s]+)/);
        if (ytMatch?.[1]) return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
        if (isGoogleDriveUrl(link)) {
          const thumb = getGoogleDriveThumbnailUrl(link, 'w1280');
          if (thumb) return thumb;
        }
      }
    }
  }
  return course.thumbnail ? mediaUrl(course.thumbnail) : null;
}

function getCleanCourseDescription(desc) {
  if (!desc) return '';
  return desc
    .replace(/#{1,6}\s?/g, '')
    .replace(/[*_~`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function LearningPlatformHUD({ onOpenLearning, courses = [] }) {
  const [activeTab, setActiveTab] = useState('All');

  const categories = ['All', ...new Set((courses || []).map(c => c.category).filter(Boolean))];
  const filtered = activeTab === 'All' ? courses : courses.filter((c) => c.category === activeTab);

  return (
    <section
      id="academy"
      style={{
        padding: 'clamp(72px, 8vw, 112px) 0',
        position: 'relative',
        background: '#0A0A0D',
        borderTop: '1px solid rgba(255,255,255,0.06)'
      }}
    >
      <div id="learning" style={{ position: 'absolute', top: 0 }} aria-hidden="true" />
      <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 clamp(16px, 4vw, 32px) 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <AnimatedSectionTitle
              label="SECTION 10 // ASSETS WEBER ACADEMY"
              title="LEARN TODAY. BUILD TOMORROW."
              sub="Coding, web development, AI engineering, automation, game dev, and VFX — practical projects and mentorship."
              animationStyle="learning"
            />
          </div>

          {/* Category Tabs & Explore CTA */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {courses.length > 0 && categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { playClickSound(); setActiveTab(cat); }}
                onMouseEnter={playHoverSound}
                style={{
                  padding: '8px 16px',
                  borderRadius: 4,
                  fontSize: '0.8rem',
                  fontFamily: "'JetBrains Mono', monospace",
                  letterSpacing: '0.06em',
                  fontWeight: 600,
                  backgroundColor: activeTab === cat ? '#FF174F' : 'rgba(255, 255, 255, 0.04)',
                  border: activeTab === cat ? '1px solid #FF174F' : '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease'
                }}
              >
                <AnimatedButtonText label={cat} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => { playClickSound(); if (onOpenLearning) onOpenLearning(); }}
              onMouseEnter={playHoverSound}
              className="aw-btn-secondary"
              style={{ padding: '9px 18px', fontSize: '0.76rem' }}
            >
              EXPLORE ACADEMY ↗
            </button>
          </div>
        </div>
      </div>

      {courses.length === 0 ? (
        /* Empty state — no courses in DB */
        <div style={{ textAlign: 'center', padding: '56px 32px', maxWidth: 680, margin: '0 auto', background: '#111116', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.75rem', letterSpacing: '0.18em', color: '#FF174F', marginBottom: 12 }}>
            ACADEMY CURRICULUM
          </div>
          <h4 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.8rem', color: '#FFFFFF', marginBottom: 10, letterSpacing: '0.04em' }}>
            CURRICULUM MODULES PREPARING FOR RELEASE
          </h4>
          <p style={{ color: '#92929B', fontSize: '0.92rem', maxWidth: 460, margin: '0 auto', lineHeight: 1.65 }}>
            Structured free resources and hands-on mentorship tracks covering web development, AI engineering, automation, game dev, and VFX.
          </p>
          <button
            type="button"
            onClick={() => { playClickSound(); if (onOpenLearning) onOpenLearning(); }}
            onMouseEnter={playHoverSound}
            className="aw-btn-primary"
            style={{ marginTop: 24 }}
          >
            <AnimatedButtonText label="EXPLORE ACADEMY" />
          </button>
        </div>
      ) : (
        /* Horizontal Course Cards Slider */
        <div style={{ display: 'flex', gap: 24, overflowX: 'auto', padding: '10px clamp(16px, 4vw, 32px) 40px', scrollbarWidth: 'none' }}>
          {filtered.map((course) => {
            const thumbUrl = getCourseThumbnail(course);
            const cleanDesc = getCleanCourseDescription(course.description);
            const lessonsCount = course.modules?.reduce((s, m) => s + (m.lessons?.length || 0), 0) || 0;

            return (
              <div
                key={course.id}
                onClick={() => { playClickSound(); if (onOpenLearning) onOpenLearning(); }}
                onMouseEnter={playHoverSound}
                style={{
                  flex: '0 0 clamp(280px, 85vw, 380px)', borderRadius: 24,
                  backgroundColor: 'rgba(12, 12, 16, 0.85)',
                  border: '1px solid rgba(255, 45, 85, 0.3)',
                  backdropFilter: 'blur(24px)',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85)',
                  overflow: 'hidden', cursor: 'pointer',
                  transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)', position: 'relative'
                }}
                className="course-card"
              >
                {/* Thumbnail */}
                <div style={{ position: 'relative', height: 220, overflow: 'hidden', backgroundColor: '#0d0d12' }}>
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={course.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
                      className="course-img"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '100%', height: '100%',
                      background: 'linear-gradient(135deg, rgba(255,45,85,0.2), rgba(12,12,16,0.9))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '2rem', color: 'rgba(255,255,255,0.2)'
                    }}>▶</div>
                  )}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(12,12,16,1) 0%, transparent 70%)', pointerEvents: 'none' }} />

                  {/* Play Button Overlay */}
                  <div
                    style={{
                      position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
                      backgroundColor: 'rgba(0,0,0,0.3)', opacity: 0, transition: 'opacity 0.3s ease', pointerEvents: 'none'
                    }}
                    className="play-overlay"
                  >
                    <div style={{
                      width: 60, height: 60, borderRadius: '50%', backgroundColor: '#ff2d55',
                      color: '#ffffff', display: 'grid', placeItems: 'center', fontSize: '1.5rem',
                      boxShadow: '0 0 30px #ff2d55'
                    }}>▶</div>
                  </div>
                </div>

                {/* Course Meta */}
                <div style={{ padding: '20px 24px 24px' }}>
                  {course.category && (
                    <span style={{
                      display: 'inline-block', padding: '4px 10px', borderRadius: 999,
                      backgroundColor: 'rgba(255,45,85,0.15)', color: '#ff2d55',
                      fontSize: '0.7rem', fontFamily: 'monospace', letterSpacing: '0.1em', marginBottom: 10
                    }}>{course.category}</span>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', border: '1px solid #ff2d55',
                      background: 'linear-gradient(135deg, #ff2d55, #9f1111)',
                      display: 'grid', placeItems: 'center', color: '#fff', fontSize: '0.7rem', fontWeight: 700
                    }}>
                      {(course.teacherName || course.instructor || 'AW')[0]}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)' }}>
                      {course.teacherName || course.instructor || 'Assets Weber Academy'}
                    </span>
                  </div>

                  <h4 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', color: '#ffffff', margin: '0 0 8px 0', lineHeight: 1.15 }}>
                    {course.title}
                  </h4>
                  {/* Clean 2-line clamped description snippet */}
                  <AnimatedParagraph style={{
                    fontSize: '0.85rem',
                    color: 'rgba(255,255,255,0.55)',
                    lineHeight: 1.5,
                    marginBottom: 20,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    minHeight: '2.8em'
                  }}>
                    {cleanDesc || 'Master core fundamentals and build industry-grade projects.'}
                  </AnimatedParagraph>

                  {/* Lesson count and duration */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <span style={{ fontSize: '0.78rem', fontFamily: 'monospace', color: 'rgba(255,255,255,0.5)' }}>
                      {lessonsCount} Lessons
                    </span>
                    {(course.totalDuration || course.duration) && (
                      <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace' }}>
                        {course.totalDuration || course.duration}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .course-card:hover {
          transform: translateY(-8px) scale(1.02);
          border-color: rgba(255, 45, 85, 0.65) !important;
          box-shadow: 0 30px 60px rgba(255, 45, 85, 0.3) !important;
        }
        .course-card:hover .course-img {
          transform: scale(1.08);
        }
        .course-card:hover .play-overlay {
          opacity: 1 !important;
        }
      `}</style>
    </section>
  );
}
