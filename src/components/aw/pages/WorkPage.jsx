import { lazy, useEffect, useState } from 'react';
import {
  ArrowRight, ArrowLeft, ExternalLink, Play, Calendar, Layers, X, Sparkles, FolderGit2,
} from 'lucide-react';
import { api, getGoogleDrivePreviewUrl, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

const WorkScene3D = lazy(() => import('../../three/WorkScene3D.jsx'));

const WORK_CATEGORIES = [
  'All Work',
  'Websites',
  'Web Applications',
  'Mobile Applications',
  'SaaS',
  'AI & Automation',
  'Games',
  'Video Production',
  'VFX & Motion Graphics',
  '3D & CGI',
  'Other Creative Projects',
];

function matchesWorkFilter(item, filter) {
  if (!filter || filter === 'All Work') return true;
  const cat = (item.category || '').toLowerCase();
  const f = filter.toLowerCase();
  if (cat === f) return true;
  if (f === 'websites' && /website|landing|web dev/.test(cat)) return true;
  if (f === 'web applications' && /web app|portal|dashboard|platform|web development/.test(cat)) return true;
  if (f === 'mobile applications' && /mobile|android|ios|app development/.test(cat)) return true;
  if (f === 'saas' && /saas|crm|erp/.test(cat)) return true;
  if (f === 'ai & automation' && /ai|llm|automation|bot|agent/.test(cat)) return true;
  if (f === 'games' && /game/.test(cat)) return true;
  if (f === 'video production' && /video|edit|film|commercial|reel/.test(cat)) return true;
  if (f === 'vfx & motion graphics' && /vfx|motion|graphic|composite/.test(cat)) return true;
  if (f === '3d & cgi' && /3d|cgi|render|blender|model/.test(cat)) return true;
  if (f === 'other creative projects' && !/web|app|saas|ai|automation|game|video|vfx|3d|cgi|motion/.test(cat)) return true;
  return false;
}

export function WorkPage({
  workItems = [],
  selectedWorkId = null,
  onStartProject,
}) {
  const [filter, setFilter] = useState('All Work');
  const [fetchedItems, setFetchedItems] = useState([]);
  const [selectedCaseStudy, setSelectedCaseStudy] = useState(null);

  useEffect(() => {
    if (Array.isArray(workItems) && workItems.length > 0) return;
    let active = true;
    api.getWork()
      .then((res) => {
        if (active && Array.isArray(res)) setFetchedItems(res);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [workItems]);

  const items = Array.isArray(workItems) && workItems.length > 0 ? workItems : fetchedItems;

  useEffect(() => {
    if (!selectedWorkId) return;
    let active = true;
    const t = setTimeout(() => {
      const match = items.find((w) => w.id === selectedWorkId || w.slug === selectedWorkId);
      if (match && active) {
        setSelectedCaseStudy(match);
      } else {
        api.getWorkDetail(selectedWorkId)
          .then((res) => active && setSelectedCaseStudy(res))
          .catch(() => {});
      }
    }, 0);
    return () => { active = false; clearTimeout(t); };
  }, [selectedWorkId, items]);

  const activeCaseStudy = selectedCaseStudy;
  const setActiveCaseStudy = setSelectedCaseStudy;

  const filteredItems = items.filter((item) => matchesWorkFilter(item, filter));

  const renderCaseStudyMedia = (project) => {
    const rawMedia = project.mediaUrl || project.videoUrl || '';
    const isVideo =
      project.mediaType === 'video' ||
      Boolean(project.videoUrl) ||
      (rawMedia && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(rawMedia));
    if (isVideo && rawMedia) {
      return isGoogleDriveUrl(rawMedia) ? (
        <iframe
          src={getGoogleDrivePreviewUrl(rawMedia)}
          title={project.title}
          style={{ width: '100%', height: '100%', border: 'none' }}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      ) : (
        <FuturisticVideoPlayer src={mediaUrl(rawMedia)} title={project.title} />
      );
    }
    const imgSrc = project.thumbnailUrl || project.mediaUrl;
    if (imgSrc) {
      return (
        <img
          src={isGoogleDriveUrl(imgSrc) ? getGoogleDriveThumbnailUrl(imgSrc) : mediaUrl(imgSrc)}
          alt={project.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      );
    }
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562' }}>
        <FolderGit2 size={42} />
      </div>
    );
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="work-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="PORTFOLIO // SELECTED WORK"
        introTitle="REAL CLIENT BUILDS DELIVERED BY ASSETS WEBER."
        introAccentWord="ASSETS WEBER."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 64% 60% at 52% 48%, rgba(255,23,79,0.09) 0%, rgba(0,213,255,0.06) 42%, transparent 74%)"
        SceneComponent={WorkScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">PORTFOLIO // WORK ARCHIVE</TechnicalTag>
        <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.4rem)' }}>
          REAL CLIENT BUILDS DELIVERED BY <span style={{ color: '#FF174F' }}>ASSETS WEBER.</span>
        </h1>
        <p className="aw-section-body">
          A curated portfolio of real production websites, web &amp; mobile applications, AI systems, games, VFX reels, and 3D builds designed and delivered for clients.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton
            variant="primary"
            onClick={() => document.getElementById('work-portfolio-grid')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <span>EXPLORE PORTFOLIO</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton variant="secondary" onClick={() => onStartProject && onStartProject('software')}>
            <Sparkles size={15} />
            <span>START YOUR PROJECT</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Portfolio Filter & Grid */}
      <section id="work-portfolio-grid" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1240 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 18, marginBottom: 24 }}>
            <div>
              <TechnicalTag tone="red">CASE STUDIES &amp; DELIVERABLES</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 0 }}>
                ENGINEERED &amp; PRODUCED <span style={{ color: '#FF174F' }}>PROJECTS</span>
              </h2>
            </div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
              SHOWING {filteredItems.length} OF {items.length} PUBLISHED PROJECTS
            </div>
          </div>

          {/* 11 Work Categories Filter Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 }}>
            {WORK_CATEGORIES.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 6,
                    border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                    background: active ? 'rgba(255,23,79,0.14)' : '#0A0A0D',
                    color: active ? '#fff' : '#92929B',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.68rem',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredItems.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 22 }}>
              {filteredItems.map((item) => {
                const thumb = item.thumbnailUrl || item.mediaUrl;
                const isVideo = item.mediaType === 'video' || (item.mediaUrl && /\.(mp4|webm|mov)(\?|$)/i.test(item.mediaUrl));
                return (
                  <ArchitecturalCard
                    key={item.id}
                    style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                    onClick={() => setActiveCaseStudy(item)}
                  >
                    <div style={{ aspectRatio: '16 / 10', background: '#0B0B11', position: 'relative', overflow: 'hidden' }}>
                      {thumb && !(/\.(mp4|webm|mov)(\?|$)/i.test(thumb)) ? (
                        <img
                          src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562', background: 'linear-gradient(135deg, #0D0D14, #14141F)' }}>
                          <Play size={38} color="#FF174F" />
                        </div>
                      )}
                      {isVideo && (
                        <span
                          style={{
                            position: 'absolute',
                            right: 12,
                            bottom: 12,
                            padding: '5px 10px',
                            borderRadius: 5,
                            background: 'rgba(5,5,8,0.85)',
                            border: '1px solid rgba(255,23,79,0.48)',
                            color: '#fff',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.66rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <Play size={11} /> VIDEO DEMO
                        </span>
                      )}
                    </div>

                    <div style={{ padding: 22, flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <TechnicalTag tone="red">{item.category || 'Project'}</TechnicalTag>
                        {item.completionDate && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--aw-font-mono)', fontSize: '0.67rem', color: '#92929B' }}>
                            <Calendar size={11} /> {item.completionDate}
                          </span>
                        )}
                      </div>

                      <h3 style={{ margin: '0 0 8px', fontSize: '1.22rem', color: '#FFFFFF' }}>{item.title}</h3>
                      <p style={{ margin: '0 0 14px', color: '#92929B', fontSize: '0.88rem', lineHeight: 1.55, flex: 1 }}>
                        {item.description?.slice(0, 130)}{item.description?.length > 130 ? '...' : ''}
                      </p>

                      {Array.isArray(item.tools) && item.tools.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                          {item.tools.slice(0, 4).map((t) => (
                            <span
                              key={t}
                              style={{
                                padding: '3px 8px',
                                borderRadius: 4,
                                background: 'rgba(255,255,255,0.05)',
                                color: '#D4D4DC',
                                fontFamily: 'var(--aw-font-mono)',
                                fontSize: '0.66rem',
                              }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#34D399' }}>
                          {item.projectStatus || 'Completed'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#FF174F', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem' }}>
                          OPEN CASE STUDY <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard style={{ padding: '44px 28px', textAlign: 'center' }}>
              <Layers size={34} color="#FF174F" style={{ margin: '0 auto 12px', opacity: 0.75 }} />
              <h3 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: '1.35rem' }}>
                {items.length === 0 ? 'Portfolio Projects Publish From Admin' : `No Projects Listed Under "${filter}"`}
              </h3>
              <p style={{ margin: '0 auto 18px', maxWidth: 520, color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
                We only showcase genuine, verified client builds uploaded through the Work Manager—never invented case studies.
              </p>
              {filter !== 'All Work' && (
                <MagneticButton variant="secondary" onClick={() => setFilter('All Work')}>
                  <ArrowLeft size={14} />
                  <span>VIEW ALL WORK</span>
                </MagneticButton>
              )}
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* Case Study Modal */}
      {activeCaseStudy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCaseStudy.title}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(3,3,6,0.88)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            overflowY: 'auto',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCaseStudy(null);
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 920,
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: 12,
              border: '1px solid rgba(255,23,79,0.32)',
              background: '#09090D',
              padding: 26,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 18 }}>
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <TechnicalTag tone="red">{activeCaseStudy.category || 'Case Study'}</TechnicalTag>
                  <TechnicalTag>{activeCaseStudy.projectStatus || 'Completed'}</TechnicalTag>
                  {activeCaseStudy.completionDate && <TechnicalTag>{activeCaseStudy.completionDate}</TechnicalTag>}
                </div>
                <h2 className="aw-display-title" style={{ margin: 0, fontSize: 'clamp(1.6rem, 3vw, 2.3rem)' }}>
                  {activeCaseStudy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCaseStudy(null)}
                aria-label="Close case study"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: '#111116',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ aspectRatio: '16 / 9', borderRadius: 10, overflow: 'hidden', background: '#050508', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 22 }}>
              {renderCaseStudyMedia(activeCaseStudy)}
            </div>

            <div style={{ color: '#D4D4DC', fontSize: '0.96rem', lineHeight: 1.72, marginBottom: 18 }}>
              {activeCaseStudy.caseStudy || activeCaseStudy.description}
            </div>

            {activeCaseStudy.caseStudy && activeCaseStudy.description && activeCaseStudy.caseStudy !== activeCaseStudy.description && (
              <p style={{ color: '#92929B', fontSize: '0.9rem', lineHeight: 1.65, marginBottom: 18 }}>
                {activeCaseStudy.description}
              </p>
            )}

            {Array.isArray(activeCaseStudy.gallery) && activeCaseStudy.gallery.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', marginBottom: 10 }}>
                  PROJECT GALLERY
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                  {activeCaseStudy.gallery.map((g, i) => (
                    <img
                      key={i}
                      src={mediaUrl(g)}
                      alt={`${activeCaseStudy.title} gallery ${i + 1}`}
                      style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 6, border: '1px solid rgba(255,255,255,0.08)' }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(activeCaseStudy.tools || []).map((t) => (
                  <span key={t} style={{ padding: '4px 9px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', color: '#E5E7EB', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem' }}>
                    {t}
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {activeCaseStudy.liveUrl && (
                  <a
                    href={activeCaseStudy.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="aw-btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
                  >
                    Live Preview <ExternalLink size={14} />
                  </a>
                )}
                <MagneticButton
                  variant="primary"
                  onClick={() => {
                    const cat = activeCaseStudy.category || '';
                    const div = /game|video|vfx|3d|cgi|motion|creative/i.test(cat) ? 'creative' : 'software';
                    setActiveCaseStudy(null);
                    if (onStartProject) onStartProject(div, cat, `Similar to ${activeCaseStudy.title}`);
                  }}
                >
                  <span>REQUEST SIMILAR BUILD</span>
                  <ArrowRight size={14} />
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
