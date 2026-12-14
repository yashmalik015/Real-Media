import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Code2,
  Bot,
  Gamepad2,
  Film,
  Users,
  Search,
  X,
  BookOpen,
  Play,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  ThumbsUp,
  ThumbsDown,
  Share2,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
  Layers,
  Clock,
  Eye,
} from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

gsap.registerPlugin(ScrollTrigger);

const AcademyScene3D = lazy(() => import('../../three/AcademyScene3D.jsx'));

const TRACK_PILLARS = [
  { label: 'Coding & Web Dev', keyword: 'web', icon: Code2 },
  { label: 'AI & Automation', keyword: 'ai', icon: Bot },
  { label: 'Game Development', keyword: 'game', icon: Gamepad2 },
  { label: 'Video & VFX', keyword: 'video', icon: Film },
  { label: 'Practical Mentorship', keyword: 'mentor', icon: Users },
];

function resolveCourseThumb(course) {
  let fallbackThumbnail = null;
  if ((!course.thumbnail || course.thumbnail.includes('res.cloudinary.com')) && course.modules) {
    for (const m of course.modules) {
      for (const l of m.lessons || []) {
        const link = l.driveLink || l.videoUrl || '';
        const ytMatch = link.match(/(?:v=|youtu\.be\/|embed\/)([^&?/\s]+)/);
        if (ytMatch?.[1]) {
          fallbackThumbnail = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
          break;
        }
        if (isGoogleDriveUrl(link)) {
          fallbackThumbnail = getGoogleDriveThumbnailUrl(link, 'w1280');
          if (fallbackThumbnail) break;
        }
      }
      if (fallbackThumbnail) break;
    }
  }
  if (course.thumbnail && !course.thumbnail.includes('res.cloudinary.com')) {
    return isGoogleDriveUrl(course.thumbnail)
      ? getGoogleDriveThumbnailUrl(course.thumbnail, 'w1280')
      : mediaUrl(course.thumbnail);
  }
  return fallbackThumbnail || (course.thumbnail ? mediaUrl(course.thumbnail) : null);
}

function FormattedLessonBody({ text }) {
  if (!text) return null;

  const normalized = text
    .replace(/\s*(#{1,6}\s+)/g, '\n\n$1')
    .replace(/\s*([•\-*]\s+)/g, '\n$1')
    .replace(/\s*(\*\*Next lesson:\*\*)/gi, '\n\n$1')
    .replace(/\s*(\*\*Assets Weber Academy[^*]*\*\*)/gi, '\n\n$1');

  const rawLines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);
  const elements = [];
  let currentList = [];

  const renderInline = (str) => {
    const parts = [];
    const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIdx = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) parts.push(str.substring(lastIdx, match.index));
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={match.index} style={{ color: '#FFFFFF', fontWeight: 700 }}>
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={match.index}
            style={{
              background: 'rgba(255, 23, 79, 0.12)',
              border: '1px solid rgba(255, 23, 79, 0.28)',
              borderRadius: 4,
              padding: '2px 7px',
              color: '#FF7B92',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.86em',
              margin: '0 2px',
            }}
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) parts.push(str.substring(lastIdx));
    return parts.length > 0 ? parts : str;
  };

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <div key={`list-${elements.length}`} style={{ margin: '12px 0 16px', display: 'flex', flexDirection: 'column', gap: 9 }}>
          {currentList.map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.92rem', color: '#D4DAE6', lineHeight: 1.6 }}>
              <span style={{ color: '#FF174F', fontWeight: 700 }}>•</span>
              <div style={{ flex: 1 }}>{renderInline(item)}</div>
            </div>
          ))}
        </div>
      );
      currentList = [];
    }
  };

  rawLines.forEach((line, i) => {
    if (/^#{1,6}\s+/.test(line)) {
      flushList();
      const heading = line.replace(/^#{1,6}\s+/, '');
      elements.push(
        <div
          key={`h-${i}`}
          style={{
            color: '#FFFFFF',
            fontFamily: 'var(--aw-font-display)',
            fontSize: '1.4rem',
            letterSpacing: '0.04em',
            marginTop: 18,
            marginBottom: 8,
            borderLeft: '3px solid #FF174F',
            paddingLeft: 12,
          }}
        >
          {heading}
        </div>
      );
    } else if (/^[•\-*]\s*/.test(line)) {
      currentList.push(line.replace(/^[•\-*]\s*/, ''));
    } else {
      flushList();
      elements.push(
        <p key={`p-${i}`} style={{ color: '#C4C4CC', lineHeight: 1.78, fontSize: '0.93rem', marginBottom: 12 }}>
          {renderInline(line)}
        </p>
      );
    }
  });
  flushList();

  return <div style={{ marginTop: 8 }}>{elements}</div>;
}

function AcademyCourseCard({ course, onOpen }) {
  const thumbUrl = resolveCourseThumb(course);
  const lessonsCount = course.modules?.reduce((s, m) => s + (m.lessons?.length || 0), 0) || 0;
  const instructorName = course.instructor || course.teacherName || 'Assets Weber Academy';
  const instructorInitial = (instructorName || 'A').charAt(0).toUpperCase();

  const cleanSnippet = (course.description || '')
    .replace(/#{1,6}\s?/g, '')
    .replace(/[*_~`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <article
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      tabIndex={0}
      role="button"
      className="aw-academy-card"
      style={{
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: '#111116',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.28s ease, box-shadow 0.28s ease',
      }}
    >
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', backgroundColor: '#050505', overflow: 'hidden' }}>
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={course.title}
            loading="lazy"
            className="aw-academy-card-img"
            style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.38s ease' }}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              background: 'radial-gradient(circle at 50% 45%, rgba(255,23,79,0.14), #050505 70%)',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                border: '1px solid rgba(255,23,79,0.38)',
                backgroundColor: 'rgba(255,23,79,0.12)',
                display: 'grid',
                placeItems: 'center',
                color: '#FF174F',
              }}
            >
              <Play size={18} fill="#FF174F" />
            </div>
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(17, 17, 22, 0.94) 0%, transparent 56%)',
            pointerEvents: 'none',
          }}
        />

        {course.category && (
          <span
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              padding: '4px 9px',
              borderRadius: 4,
              backgroundColor: 'rgba(5, 5, 8, 0.86)',
              border: '1px solid rgba(255, 23, 79, 0.36)',
              color: '#FF174F',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.64rem',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {course.category}
          </span>
        )}

        <span
          style={{
            position: 'absolute',
            bottom: 10,
            right: 10,
            padding: '4px 9px',
            borderRadius: 4,
            backgroundColor: 'rgba(5, 5, 8, 0.88)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: '#FFFFFF',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.66rem',
            fontWeight: 600,
          }}
        >
          {lessonsCount > 0 ? `${lessonsCount} LESSONS` : course.duration || 'MODULE SERIES'}
        </span>
      </div>

      <div style={{ padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 6,
              backgroundColor: 'rgba(255, 23, 79, 0.14)',
              border: '1px solid rgba(255, 23, 79, 0.35)',
              color: '#FF174F',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.78rem',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {instructorInitial}
          </div>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
            {instructorName}
          </span>
        </div>

        <h3
          style={{
            fontFamily: 'var(--aw-font-heading)',
            fontSize: '1.08rem',
            fontWeight: 600,
            color: '#FFFFFF',
            margin: 0,
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {course.title}
        </h3>

        {cleanSnippet && (
          <p
            style={{
              margin: 0,
              fontSize: '0.84rem',
              lineHeight: 1.55,
              color: '#92929B',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {cleanSnippet}
          </p>
        )}

        <div
          style={{
            marginTop: 'auto',
            paddingTop: 12,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.7rem',
            color: '#92929B',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Eye size={13} />
              <span>{course.views || 0}</span>
            </span>
            {course.duration && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={13} />
                <span>{course.duration}</span>
              </span>
            )}
          </div>

          <span
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              color: course.price ? '#FF174F' : '#FFFFFF',
              backgroundColor: course.price ? 'rgba(255, 23, 79, 0.14)' : 'rgba(255, 255, 255, 0.06)',
              border: `1px solid ${course.price ? 'rgba(255, 23, 79, 0.35)' : 'rgba(255, 255, 255, 0.14)'}`,
              fontWeight: 700,
            }}
          >
            {course.price ? `$${course.price}` : 'FREE ACCESS'}
          </span>
        </div>
      </div>
    </article>
  );
}

function AcademyLessonPlayer({ course, lesson, user, onBack, onSelectLesson, showToast, onRequireAuth }) {
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [progress, setProgress] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [submissionUrls, setSubmissionUrls] = useState({});
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState(null);

  const lessons = course.modules?.flatMap((m) => (m.lessons || []).map((l) => ({ ...l, moduleTitle: m.title }))) || [];
  const currentIndex = lessons.findIndex((l) => l.id === lesson.id);
  const prev = lessons[currentIndex - 1];
  const next = lessons[currentIndex + 1];

  const shareUrl = `${window.location.origin}/academy?courseId=${encodeURIComponent(course.id || course._id)}&lessonId=${encodeURIComponent(lesson.id || lesson._id)}`;

  useEffect(() => {
    if (!lesson.id) return;
    let mounted = true;
    const loadMeta = async () => {
      setLoadingComments(true);
      try {
        const res = await api.getLessonComments(lesson.id);
        if (mounted) setComments(res.comments || []);
      } catch {
        // silent
      } finally {
        if (mounted) setLoadingComments(false);
      }

      if (user) {
        api.enrolCourse(course.id).catch(() => {});
        api.trackProgress(course.id, lesson.id).then((res) => mounted && setProgress(res.progress)).catch(() => {});
        api.getLessonLiked(lesson.id).then((res) => mounted && setLiked(res.liked)).catch(() => {});
        api.getAssignments(course.id).then((res) => mounted && setAssignments(res.assignments || [])).catch(() => {});
      }
    };
    loadMeta();
    return () => {
      mounted = false;
    };
  }, [lesson.id, user, course.id]);

  const completedIds = new Set(progress?.completedLessons || []);
  const completionPct = lessons.length > 0 ? Math.min(100, Math.round((completedIds.size / lessons.length) * 100)) : 0;

  const addComment = async () => {
    if (!commentText.trim()) return;
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      else showToast('Please login to post a comment.');
      return;
    }
    try {
      const { comment } = await api.addComment(lesson.id, commentText.trim(), course.id);
      setComments((prevList) => [comment, ...prevList]);
      setCommentText('');
    } catch (e) {
      showToast(e.message || 'Comment failed.');
    }
  };

  const deleteComment = async (id) => {
    try {
      await api.deleteComment(id);
      setComments((prevList) => prevList.filter((c) => c.id !== id));
    } catch (e) {
      showToast(e.message);
    }
  };

  const toggleLike = async () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      else showToast('Please login to react.');
      return;
    }
    try {
      const { liked: newLiked } = await api.likeLesson(lesson.id);
      setLiked(newLiked);
      if (newLiked && disliked) setDisliked(false);
      showToast(newLiked ? 'Liked lesson.' : 'Removed like.');
    } catch {
      // silent
    }
  };

  const shareVideo = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${lesson.title} · Assets Weber Academy`,
          text: `Watch "${lesson.title}" on Assets Weber Academy:`,
          url: shareUrl,
        });
        showToast('Share dialog opened.');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Lesson link copied to clipboard.');
    } catch {
      showToast('Failed to copy link.');
    }
  };

  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 112, paddingBottom: 84 }} className="aw-grid-bg">
      <div className="aw-container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 24,
            paddingBottom: 18,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 6,
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 23, 79, 0.34)',
              color: '#FFFFFF',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.74rem',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} color="#FF174F" />
            <span>BACK TO COURSE LIBRARY</span>
          </button>

          {user && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 14px',
                borderRadius: 6,
                backgroundColor: 'rgba(255, 23, 79, 0.1)',
                border: '1px solid rgba(255, 23, 79, 0.34)',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.72rem',
                color: '#FFFFFF',
              }}
            >
              <CheckCircle2 size={14} color="#FF174F" />
              <span>{user.name} · {completionPct}% Complete</span>
            </div>
          )}
        </div>

        <div
          className="aw-lesson-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 360px',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <div>
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255, 23, 79, 0.3)', backgroundColor: '#000' }}>
              <FuturisticVideoPlayer
                key={lesson.id || lesson.videoUrl || lesson.driveLink || ''}
                src={lesson.videoUrl || lesson.driveLink || ''}
                poster={lesson.thumbnail || course.thumbnail || ''}
                title={lesson.title}
                initialDuration={lesson.duration}
                autoPlay={false}
                shareUrl={shareUrl}
                onEnded={() => {
                  if (next) onSelectLesson(course, next);
                }}
              />
            </div>

            <div style={{ marginTop: 22, paddingBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <TechnicalTag tone="red">{course.category || 'ACADEMY'}</TechnicalTag>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
                  {course.title} // {lesson.moduleTitle}
                </span>
              </div>
              <h1 style={{ fontFamily: 'var(--aw-font-display)', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', color: '#FFFFFF', margin: '0 0 16px', lineHeight: 0.96 }}>
                {lesson.title}
              </h1>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={toggleLike}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '8px 14px',
                    borderRadius: 6,
                    backgroundColor: liked ? 'rgba(255, 23, 79, 0.16)' : '#111116',
                    border: `1px solid ${liked ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                    color: liked ? '#FF174F' : '#FFFFFF',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  <ThumbsUp size={14} />
                  <span>{liked ? 'Liked' : 'Like'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      if (onRequireAuth) onRequireAuth();
                      else showToast('Please login to react.');
                      return;
                    }
                    setDisliked((d) => {
                      const nextD = !d;
                      if (nextD && liked) setLiked(false);
                      return nextD;
                    });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '8px 14px',
                    borderRadius: 6,
                    backgroundColor: disliked ? 'rgba(255, 23, 79, 0.16)' : '#111116',
                    border: `1px solid ${disliked ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                    color: disliked ? '#FF174F' : '#FFFFFF',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  <ThumbsDown size={14} />
                </button>

                <button
                  type="button"
                  onClick={shareVideo}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '8px 14px',
                    borderRadius: 6,
                    backgroundColor: '#111116',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#FFFFFF',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={14} />
                  <span>Share</span>
                </button>

                {lesson.driveLink && (
                  <a
                    href={lesson.driveLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '8px 14px',
                      borderRadius: 6,
                      backgroundColor: '#111116',
                      border: '1px solid rgba(255, 23, 79, 0.34)',
                      color: '#FF174F',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.72rem',
                      textDecoration: 'none',
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>Drive Source</span>
                  </a>
                )}

                <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                  {prev && (
                    <MagneticButton variant="secondary" onClick={() => onSelectLesson(course, prev)} style={{ padding: '9px 14px' }}>
                      <ChevronLeft size={14} />
                      <span>Prev</span>
                    </MagneticButton>
                  )}
                  {next && (
                    <MagneticButton variant="primary" onClick={() => onSelectLesson(course, next)} style={{ padding: '9px 16px' }}>
                      <span>Next Lesson</span>
                      <ChevronRight size={14} />
                    </MagneticButton>
                  )}
                </div>
              </div>
            </div>

            {lesson.description && (
              <div style={{ marginTop: 20, padding: 22, borderRadius: 10, backgroundColor: '#111116', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em' }}>
                  LESSON OVERVIEW
                </div>
                <FormattedLessonBody text={lesson.description} />
              </div>
            )}

            {assignments.length > 0 && (
              <div style={{ marginTop: 18, padding: 20, borderRadius: 10, backgroundColor: '#0E0E14', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 12 }}>
                  COURSE ASSIGNMENTS &amp; PRACTICAL PROJECTS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {assignments.map((asg) => {
                    const mySub = Array.isArray(asg.submissions)
                      ? asg.submissions.find((s) => s.studentId === user?.id)
                      : null;
                    return (
                      <div key={asg.id} style={{ padding: 14, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
                          <strong style={{ color: '#fff', fontSize: '0.96rem' }}>{asg.title}</strong>
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: mySub ? '#34D399' : '#92929B' }}>
                            {mySub ? `SUBMITTED (${mySub.status || 'pending'})` : 'OPEN'}
                          </span>
                        </div>
                        {asg.instructions && <p style={{ margin: '0 0 10px', color: '#92929B', fontSize: '0.84rem' }}>{asg.instructions}</p>}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <input
                            value={submissionUrls[asg.id] ?? (mySub?.submissionUrl || '')}
                            onChange={(e) => setSubmissionUrls((prevMap) => ({ ...prevMap, [asg.id]: e.target.value }))}
                            placeholder="Paste GitHub repo, Drive link, or live project URL"
                            style={{ flex: 1, minWidth: 220, padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', fontSize: '0.82rem' }}
                          />
                          <button
                            type="button"
                            disabled={submittingAssignmentId === asg.id}
                            onClick={async () => {
                              const urlVal = (submissionUrls[asg.id] || '').trim();
                              if (!urlVal) return;
                              setSubmittingAssignmentId(asg.id);
                              try {
                                await api.submitAssignment(asg.id, { submissionUrl: urlVal });
                                const refreshed = await api.getAssignments(course.id);
                                setAssignments(refreshed.assignments || []);
                                showToast('Assignment submitted for review!');
                              } catch (err) {
                                showToast(err.message || 'Submission failed.');
                              } finally {
                                setSubmittingAssignmentId(null);
                              }
                            }}
                            style={{ padding: '8px 14px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}
                          >
                            {submittingAssignmentId === asg.id ? 'Sending...' : mySub ? 'Update Submission' : 'Submit Work'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {lesson.notes && (
              <div style={{ marginTop: 16, padding: 20, borderRadius: 10, backgroundColor: 'rgba(255, 23, 79, 0.08)', border: '1px solid rgba(255, 23, 79, 0.28)' }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 8 }}>
                  INSTRUCTOR NOTES
                </div>
                <p style={{ margin: 0, color: '#D4DAE6', lineHeight: 1.72, whiteSpace: 'pre-wrap', fontSize: '0.92rem' }}>
                  {lesson.notes}
                </p>
              </div>
            )}

            {lesson.resources && (
              <div style={{ marginTop: 16, padding: 20, borderRadius: 10, backgroundColor: '#111116', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 8 }}>
                  RESOURCES
                </div>
                <p style={{ margin: 0, color: '#D4DAE6', lineHeight: 1.72, fontSize: '0.92rem' }}>{lesson.resources}</p>
              </div>
            )}

            <div style={{ marginTop: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <MessageSquare size={18} color="#FF174F" />
                <h2 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.8rem', margin: 0, color: '#FFFFFF' }}>
                  DISCUSSION · {comments.length}
                </h2>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: 8,
                  backgroundColor: '#111116',
                  border: '1px solid rgba(255,255,255,0.12)',
                  marginBottom: 18,
                }}
              >
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (user ? addComment() : onRequireAuth && onRequireAuth())}
                  placeholder={user ? 'Ask a question or share a takeaway...' : 'Sign in to join the lesson discussion...'}
                  onClick={() => {
                    if (!user && onRequireAuth) onRequireAuth();
                  }}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    color: '#FFFFFF',
                    fontSize: '0.92rem',
                    outline: 'none',
                  }}
                />
                <MagneticButton variant="primary" onClick={user ? addComment : onRequireAuth} style={{ padding: '8px 18px' }}>
                  {user ? 'Post' : 'Sign In'}
                </MagneticButton>
              </div>

              {loadingComments ? (
                <div style={{ padding: 20, borderRadius: 8, backgroundColor: '#111116', color: '#92929B', fontFamily: 'var(--aw-font-mono)', fontSize: '0.78rem' }}>
                  Loading comments...
                </div>
              ) : comments.length === 0 ? (
                <div style={{ padding: 20, borderRadius: 8, backgroundColor: '#111116', color: '#92929B', textAlign: 'center', fontSize: '0.9rem' }}>
                  No questions posted yet. Start the discussion above.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {comments.map((c) => (
                    <div key={c.id} style={{ padding: 16, borderRadius: 8, backgroundColor: '#111116', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.88rem', color: '#FFFFFF' }}>{c.userName}</span>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#92929B' }}>
                          {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: '#D4DAE6', fontSize: '0.9rem', lineHeight: 1.6 }}>{c.text}</p>
                      {(user?.id === c.userId || user?.role === 'team') && (
                        <button
                          type="button"
                          onClick={() => deleteComment(c.id)}
                          style={{ marginTop: 8, background: 'none', border: 'none', color: '#FF174F', fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', cursor: 'pointer', padding: 0 }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside
            style={{
              position: 'sticky',
              top: 100,
              borderRadius: 10,
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 23, 79, 0.3)',
              padding: 20,
              maxHeight: 'calc(100vh - 120px)',
              overflowY: 'auto',
            }}
          >
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 6 }}>
              COURSE CURRICULUM
            </div>
            <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.5rem', color: '#FFFFFF', margin: '0 0 12px' }}>
              {course.title}
            </h3>

            {user && lessons.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F', marginBottom: 6 }}>
                  <span>PROGRESS</span>
                  <span>{completionPct}%</span>
                </div>
                <div style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ width: `${completionPct}%`, height: '100%', backgroundColor: '#FF174F' }} />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {course.modules?.map((mod) => (
                <div key={mod.id}>
                  <div
                    style={{
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.68rem',
                      color: '#92929B',
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      paddingBottom: 6,
                      marginBottom: 8,
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {mod.title}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(mod.lessons || []).map((l, idx) => {
                      const active = l.id === lesson.id;
                      const done = completedIds.has(l.id);
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => onSelectLesson(course, { ...l, moduleTitle: mod.title })}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: 'none',
                            borderLeft: active ? '2px solid #FF174F' : '2px solid transparent',
                            backgroundColor: active ? 'rgba(255, 23, 79, 0.14)' : 'rgba(255,255,255,0.02)',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: active || done ? '#FF174F' : '#687082', minWidth: 20 }}>
                            {done ? '✓' : idx + 1}
                          </span>
                          <span style={{ fontSize: '0.86rem', color: active ? '#FFFFFF' : '#D4DAE6', lineHeight: 1.4 }}>
                            {l.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>

      <style>{`
        @media (max-width: 980px) {
          .aw-lesson-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * Unified Assets Weber Academy Page (/academy & preserved /learning deep links):
 * Multicolor 3D Developer Workstation inside the Original Assets Weber Red/White/Black UI.
 */
export function AcademyPage({ user, showToast, initialCourseId, initialLessonId, onRequireAuth }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [manualCourse, setManualCourse] = useState(null);
  const [manualLesson, setManualLesson] = useState(null);
  const [dismissedDeepLink, setDismissedDeepLink] = useState(false);
  const searchTimer = useRef(null);
  const pageRef = useRef(null);
  const libraryRef = useRef(null);

  useEffect(() => {
    let active = true;
    api
      .getCourses()
      .then((res) => {
        if (active) setCourses(res.courses || []);
      })
      .catch(() => {
        if (active) setCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const deepLinkMatch = useMemo(() => {
    if (dismissedDeepLink || !initialCourseId || courses.length === 0) return null;
    const foundCourse = courses.find(
      (c) => c.id === initialCourseId || c._id === initialCourseId || String(c.id) === String(initialCourseId)
    );
    if (!foundCourse) return null;
    let foundLesson = null;
    if (initialLessonId && foundCourse.modules) {
      for (const m of foundCourse.modules) {
        foundLesson = (m.lessons || []).find(
          (l) => l.id === initialLessonId || l._id === initialLessonId || String(l.id) === String(initialLessonId)
        );
        if (foundLesson) {
          foundLesson = { ...foundLesson, moduleTitle: m.title };
          break;
        }
      }
    }
    if (!foundLesson && foundCourse.modules?.[0]?.lessons?.[0]) {
      foundLesson = { ...foundCourse.modules[0].lessons[0], moduleTitle: foundCourse.modules[0].title };
    }
    return foundLesson ? { course: foundCourse, lesson: foundLesson } : null;
  }, [dismissedDeepLink, initialCourseId, initialLessonId, courses]);

  const activeCourse = manualCourse || deepLinkMatch?.course || null;
  const activeLesson = manualLesson || deepLinkMatch?.lesson || null;

  useEffect(() => {
    if (activeCourse && activeLesson) {
      const deepLink = `/academy?courseId=${encodeURIComponent(activeCourse.id || activeCourse._id)}&lessonId=${encodeURIComponent(activeLesson.id || activeLesson._id)}`;
      window.history.replaceState({ page: 'learning', courseId: activeCourse.id, lessonId: activeLesson.id }, '', deepLink);
    }
  }, [activeCourse, activeLesson]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeCourse) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-acad-lib-bar',
        { y: 34, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.68,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: libraryRef.current, start: 'top 84%', once: true },
        }
      );
    }, pageRef);

    return () => ctx.revert();
  }, [activeCourse]);

  const handleSearchChange = (val) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = val ? await api.searchCourses(val) : await api.getCourses();
        setCourses(res.courses || []);
      } catch {
        setCourses([]);
      } finally {
        setLoading(false);
      }
    }, 280);
  };

  const handleOpenCourse = (course) => {
    const firstMod = course.modules?.[0];
    const firstLesson = firstMod?.lessons?.[0];
    if (firstLesson) {
      setManualCourse(course);
      setManualLesson({ ...firstLesson, moduleTitle: firstMod.title });
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (showToast) {
      showToast('Lessons for this course are being published shortly.');
    }
  };

  const handleBackToLibrary = () => {
    setDismissedDeepLink(true);
    setManualLesson(null);
    setManualCourse(null);
    window.history.replaceState({}, '', '/academy');
  };

  if (activeCourse && activeLesson) {
    return (
      <AcademyLessonPlayer
        course={activeCourse}
        lesson={activeLesson}
        user={user}
        onBack={handleBackToLibrary}
        onSelectLesson={(c, l) => {
          setManualCourse(c);
          setManualLesson(l);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        showToast={showToast}
        onRequireAuth={onRequireAuth}
      />
    );
  }

  const categories = ['All', ...new Set((courses || []).map((c) => c.category).filter(Boolean))];
  const filtered = category === 'All' ? courses : courses.filter((c) => c.category === category);
  const popularCourses = [...filtered].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3);

  return (
    <div ref={pageRef} style={{ backgroundColor: '#050505', minHeight: '100dvh' }} className="aw-grid-bg">
      {/* 1. Big Centered 3D Developer Workstation Hero -> Scroll-Exploded Learning Lab */}
      <ScrollShowcaseShell
        id="academy-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="ASSETS WEBER ACADEMY"
        introTitle="LEARN BY BUILDING REAL TECHNOLOGY."
        introAccentWord="REAL TECHNOLOGY."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 62% 60% at 52% 48%, rgba(0, 213, 255, 0.1) 0%, rgba(69, 212, 131, 0.05) 36%, transparent 76%)"
        SceneComponent={AcademyScene3D}
        sceneProps={{ alignRight: true }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <TechnicalTag tone="red">ASSETS WEBER ACADEMY</TechnicalTag>
          {user && (
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                backgroundColor: 'rgba(255, 23, 79, 0.12)',
                border: '1px solid rgba(255, 23, 79, 0.35)',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.68rem',
                color: '#FFFFFF',
              }}
            >
              ● LEARNER: {user.name}
            </span>
          )}
        </div>

        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          LEARN BY BUILDING <span style={{ color: '#FF174F' }}>REAL TECHNOLOGY.</span>
        </h1>

        <p className="aw-section-body">
          Practical courses and free learning guides across web coding, AI automation, game
          development, video editing, and VFX.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
          {TRACK_PILLARS.map((tr) => {
            const Icon = tr.icon;
            return (
              <button
                key={tr.label}
                type="button"
                onClick={() => {
                  const matchedCat = categories.find((c) => c.toLowerCase().includes(tr.keyword));
                  if (matchedCat) setCategory(matchedCat);
                  libraryRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 13px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(17, 17, 22, 0.68)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} color="#FF174F" />
                <span>{tr.label}</span>
              </button>
            );
          })}
        </div>
      </ScrollShowcaseShell>

      {/* 2. Integrated Course Library (Brand UI System) */}
      <section ref={libraryRef} id="academy-library" className="aw-section" style={{ paddingTop: 'clamp(48px, 6vw, 72px)' }}>
        <div className="aw-container">
          <div
            className="aw-acad-lib-bar"
            style={{
              padding: '22px clamp(18px, 3vw, 28px)',
              borderRadius: 10,
              backgroundColor: 'rgba(17, 17, 22, 0.92)',
              border: '1px solid rgba(255, 23, 79, 0.25)',
              marginBottom: 40,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 18, marginBottom: 20 }}>
              <div>
                <TechnicalTag tone="red">INTERACTIVE CURRICULUM // BROWSE CATALOG</TechnicalTag>
                <h2 style={{ fontFamily: 'var(--aw-font-display)', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', color: '#FFFFFF', margin: '10px 0 0', lineHeight: 0.96 }}>
                  COURSE <span style={{ color: '#FF174F' }}>LIBRARY</span>
                </h2>
              </div>

              <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
                <Search size={16} color="#FF174F" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search courses by skill, topic, or title..."
                  aria-label="Search Academy courses"
                  style={{
                    width: '100%',
                    padding: '12px 38px 12px 42px',
                    borderRadius: 6,
                    backgroundColor: '#050505',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#FFFFFF',
                    fontFamily: 'var(--aw-font-body)',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => handleSearchChange('')}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#92929B',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {categories.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    style={{
                      padding: '8px 15px',
                      borderRadius: 5,
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      color: '#FFFFFF',
                      backgroundColor: isSelected ? '#FF174F' : '#0A0A0D',
                      border: `1px solid ${isSelected ? '#FF174F' : 'rgba(255,255,255,0.1)'}`,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: 22 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  style={{
                    height: 310,
                    borderRadius: 10,
                    backgroundColor: '#111116',
                    border: '1px solid rgba(255,255,255,0.08)',
                    opacity: 0.65,
                  }}
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div
              style={{
                padding: '64px 28px',
                borderRadius: 12,
                backgroundColor: '#111116',
                border: '1px solid rgba(255, 23, 79, 0.26)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  margin: '0 auto 16px',
                  backgroundColor: 'rgba(255, 23, 79, 0.12)',
                  border: '1px solid rgba(255, 23, 79, 0.35)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#FF174F',
                }}
              >
                <BookOpen size={24} />
              </div>
              <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2.2rem', color: '#FFFFFF', margin: '0 0 8px' }}>
                {search || category !== 'All' ? 'NO MATCHING COURSES FOUND' : 'COURSES PREPARING FOR LAUNCH'}
              </h3>
              <p style={{ margin: '0 auto 22px', maxWidth: 480, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.6 }}>
                {search || category !== 'All'
                  ? 'Try clearing your filter or searching another programming, AI, or creative skill.'
                  : 'Our engineering and creative faculty are uploading new modules to Assets Weber Academy.'}
              </p>
              {(search || category !== 'All') && (
                <MagneticButton
                  variant="primary"
                  onClick={() => {
                    setCategory('All');
                    handleSearchChange('');
                  }}
                >
                  Reset Search &amp; Filters
                </MagneticButton>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
              {!search && popularCourses.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                    <Layers size={15} color="#FF174F" />
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', letterSpacing: '0.16em', color: '#FF174F' }}>
                      FEATURED TRACKS // MOST WATCHED
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 22 }}>
                    {popularCourses.map((course) => (
                      <AcademyCourseCard key={`pop-${course.id}`} course={course} onOpen={() => handleOpenCourse(course)} />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', letterSpacing: '0.16em', color: '#92929B' }}>
                    {search ? `SEARCH RESULTS FOR "${search.toUpperCase()}"` : 'ALL ACADEMY COURSES'} // {filtered.length}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 22 }}>
                  {filtered.map((course) => (
                    <AcademyCourseCard key={course.id} course={course} onOpen={() => handleOpenCourse(course)} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <style>{`
        .aw-academy-card:hover,
        .aw-academy-card:focus-visible {
          transform: translateY(-4px);
          border-color: rgba(255, 23, 79, 0.5) !important;
          box-shadow: 0 20px 48px rgba(0, 0, 0, 0.72), 0 0 24px rgba(255, 23, 79, 0.14);
          outline: none;
        }
        .aw-academy-card:hover .aw-academy-card-img {
          transform: scale(1.04);
        }
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </div>
  );
}
