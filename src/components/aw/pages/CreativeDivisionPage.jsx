import { lazy, useState } from 'react';
import {
  ArrowRight, Gamepad2, Film, Layers, Sparkles, Play, Box, Wand2, ExternalLink,
} from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';
import { CustomEnquiryForm } from '../CustomEnquiryModal.jsx';

const CreativeScene3D = lazy(() => import('../../three/CreativeScene3D.jsx'));

const GAMES_CATEGORIES = [
  'PC Games',
  'Mobile Games',
  'Browser Games',
  'Interactive Experiences',
  'Game Development Products',
  'Game-related Tools',
];

const VISUAL_WORKSPACE_CATEGORIES = [
  'Video Editing',
  'Motion Graphics',
  'VFX',
  '3D Modelling',
  '3D Animation',
  'CGI',
  'Rendering',
  'Visual Effects',
  'Game Asset Creation',
  'Game Development',
];

export function CreativeDivisionPage({
  products = [],
  workItems = [],
  user = null,
  onNavigate,
  onOpenProduct,
  onOpenPortal,
}) {
  const [activeTrack, setActiveTrack] = useState('all'); // 'all' | 'games' | 'visual-workspace'
  const [categoryFilter, setCategoryFilter] = useState('all');

  const creativeProducts = (products || []).filter((p) => (p.division || '') === 'creative');

  const filteredProducts = creativeProducts.filter((p) => {
    const pGroup = (p.subGroup || '').toLowerCase();
    const pCat = (p.category || '').toLowerCase();
    if (activeTrack === 'games') {
      const matchesTrack =
        pGroup === 'games' ||
        GAMES_CATEGORIES.some((c) => pCat.includes(c.toLowerCase()) || pCat.includes('game'));
      if (!matchesTrack) return false;
    } else if (activeTrack === 'visual-workspace') {
      const matchesTrack =
        pGroup === 'visual-workspace' ||
        VISUAL_WORKSPACE_CATEGORIES.some((c) => pCat.includes(c.toLowerCase())) ||
        /video|vfx|3d|cgi|motion|render|visual/.test(pCat);
      if (!matchesTrack) return false;
    }
    if (categoryFilter !== 'all') {
      return pCat === categoryFilter.toLowerCase();
    }
    return true;
  });

  const creativeWork = (workItems || []).filter((w) =>
    /game|video|vfx|3d|cgi|motion|creative|reel|edit/i.test(w.category || '')
  ).slice(0, 3);

  const visibleCategories =
    activeTrack === 'games'
      ? GAMES_CATEGORIES
      : activeTrack === 'visual-workspace'
        ? VISUAL_WORKSPACE_CATEGORIES
        : [...GAMES_CATEGORIES.slice(0, 4), ...VISUAL_WORKSPACE_CATEGORIES.slice(0, 6)];

  const scrollToQuote = () => {
    document.getElementById('custom-creative-quote')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="creative-tech-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="03 // CREATIVE TECHNOLOGY DIVISION"
        introTitle="GAMES, VISUAL WORKSPACE & DIGITAL CINEMA."
        introAccentWord="VISUAL WORKSPACE"
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 64% 60% at 52% 48%, rgba(255,150,61,0.1) 0%, rgba(145,100,255,0.08) 42%, transparent 74%)"
        SceneComponent={CreativeScene3D}
      >
        <TechnicalTag tone="red">03 // CREATIVE TECHNOLOGY</TechnicalTag>
        <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.4rem)' }}>
          GAMES, <span style={{ color: '#FF174F' }}>VISUAL WORKSPACE</span> &amp; DIGITAL CINEMA.
        </h1>
        <p className="aw-section-body">
          Interactive games, WebGL experiences, real-time 3D pipelines, VFX workflows, and Assets Weber&apos;s own Visual Workspace tools built for creators and studios.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton variant="primary" onClick={scrollToQuote}>
            <Sparkles size={15} />
            <span>REQUEST CREATIVE PROJECT QUOTE</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton
            variant="secondary"
            onClick={() => document.getElementById('creative-ecosystems')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <span>EXPLORE ECOSYSTEM</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Two Core Pillars: Games & Visual Workspace */}
      <section id="creative-ecosystems" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="red">CREATIVE ECOSYSTEMS</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              TWO INTEGRATED <span style={{ color: '#FF174F' }}>CREATIVE TRACKS</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 22 }}>
            {/* Pillar A: Games & Interactive Experiences */}
            <ArchitecturalCard style={{ padding: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FF174F', marginBottom: 12 }}>
                <Gamepad2 size={22} />
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em' }}>
                  01 // GAMES &amp; INTERACTIVE EXPERIENCES
                </span>
              </div>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.35rem', color: '#FFFFFF' }}>
                Playable Worlds, Games &amp; Interactive Products
              </h3>
              <p style={{ margin: '0 0 18px', color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Proprietary games and playable experiences built across desktop, mobile, and browser engines alongside specialized game development tooling.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {GAMES_CATEGORIES.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      color: '#D4D4DC',
                      fontSize: '0.76rem',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </ArchitecturalCard>

            {/* Pillar B: Visual Workspace */}
            <ArchitecturalCard style={{ padding: 28, borderColor: 'rgba(255, 23, 79, 0.25)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FF174F', marginBottom: 12 }}>
                <Film size={22} />
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em' }}>
                  02 // VISUAL WORKSPACE
                </span>
              </div>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.35rem', color: '#FFFFFF' }}>
                Creative Production, CGI &amp; Game Creation Workflows
              </h3>
              <p style={{ margin: '0 0 18px', color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
                Assets Weber&apos;s software-driven creative production architecture uniting video editing, 3D animation, rendering, VFX, and game asset creation workflows developed in-house.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {VISUAL_WORKSPACE_CATEGORIES.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 4,
                      background: 'rgba(255,23,79,0.08)',
                      border: '1px solid rgba(255,23,79,0.22)',
                      color: '#F3F4F6',
                      fontSize: '0.76rem',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 18 }}>
                <MagneticButton variant="primary" onClick={() => onNavigate('creative-workspace', '/creative-workspace')}>
                  <span>OPEN CLOUD CREATIVE WORKSPACE</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              </div>
            </ArchitecturalCard>
          </div>
        </div>
      </section>

      {/* Dynamic Creative Products Catalogue */}
      <section id="creative-catalogue" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 22 }}>
            <div>
              <TechnicalTag tone="red">CREATIVE PRODUCTS CATALOGUE</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 0 }}>
                GAMES, TOOLS &amp; <span style={{ color: '#FF174F' }}>VISUAL PRODUCTS</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {[
                { id: 'all', label: 'All Creative', icon: Layers },
                { id: 'games', label: 'Games & Interactive', icon: Gamepad2 },
                { id: 'visual-workspace', label: 'Visual Workspace', icon: Wand2 },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTrack === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTrack(t.id);
                      setCategoryFilter('all');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '9px 14px',
                      borderRadius: 6,
                      border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                      background: active ? 'rgba(255,23,79,0.15)' : '#0A0A0D',
                      color: active ? '#fff' : '#92929B',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={14} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 26 }}>
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              style={{
                padding: '7px 12px',
                borderRadius: 6,
                border: categoryFilter === 'all' ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.08)',
                background: categoryFilter === 'all' ? 'rgba(255,23,79,0.12)' : '#09090D',
                color: categoryFilter === 'all' ? '#fff' : '#92929B',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.67rem',
                cursor: 'pointer',
              }}
            >
              All Categories
            </button>
            {visibleCategories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 6,
                    border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.08)',
                    background: active ? 'rgba(255,23,79,0.12)' : '#09090D',
                    color: active ? '#fff' : '#92929B',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.67rem',
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredProducts.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 20 }}>
              {filteredProducts.map((item) => {
                const thumb = item.thumbnailUrl || item.logo;
                const priceText = item.pricingType === 'fixed' && Number(item.price) > 0
                  ? `₹${Number(item.price).toLocaleString('en-IN')}`
                  : 'Custom License';
                return (
                  <ArchitecturalCard
                    key={item.id}
                    style={{ overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                    onClick={() => onOpenProduct ? onOpenProduct(item) : onNavigate('product-detail', `/products/${item.slug || item.id}`)}
                  >
                    <div style={{ aspectRatio: '16 / 10', background: '#0B0B11', position: 'relative' }}>
                      {thumb ? (
                        <img
                          src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562' }}>
                          <Box size={34} />
                        </div>
                      )}
                      {item.videoUrl && (
                        <span
                          style={{
                            position: 'absolute',
                            right: 12,
                            bottom: 12,
                            padding: '5px 10px',
                            borderRadius: 5,
                            background: 'rgba(5,5,8,0.82)',
                            border: '1px solid rgba(255,23,79,0.45)',
                            color: '#fff',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.66rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <Play size={11} /> PREVIEW
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <TechnicalTag tone="red">{item.category || 'Creative Tech'}</TechnicalTag>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#34D399' }}>
                          {item.status || 'Available'}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#FFFFFF' }}>{item.title}</h3>
                      <p style={{ margin: '0 0 14px', color: '#92929B', fontSize: '0.86rem', lineHeight: 1.55, flex: 1 }}>
                        {item.description?.slice(0, 130)}{item.description?.length > 130 ? '...' : ''}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                        <span style={{ fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>{priceText}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#FF174F', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem' }}>
                          VIEW PRODUCT <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard style={{ padding: '40px 28px', textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 10 }}>
                CREATIVE PRODUCT CATALOGUE
              </div>
              <h3 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: '1.4rem' }}>
                Creative Products Publish Dynamically Here
              </h3>
              <p style={{ margin: '0 auto 20px', maxWidth: 560, color: '#92929B', fontSize: '0.92rem', lineHeight: 1.65 }}>
                Proprietary games, interactive experiences, and Visual Workspace releases appear here once published from Admin. Need bespoke 3D, VFX, game, or video production? Start a custom brief below.
              </p>
              <MagneticButton variant="primary" onClick={scrollToQuote}>
                <span>START CUSTOM CREATIVE PROJECT</span>
                <ArrowRight size={15} />
              </MagneticButton>
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* Related Creative Work */}
      {creativeWork.length > 0 && (
        <section className="aw-section" style={{ paddingTop: 8 }}>
          <div className="aw-container" style={{ maxWidth: 1200 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <TechnicalTag>STUDIO PORTFOLIO</TechnicalTag>
                <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 0, fontSize: '1.9rem' }}>
                  CREATIVE CLIENT PRODUCTIONS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('work', '/work')}
                className="aw-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                Explore Full Work <ExternalLink size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 18 }}>
              {creativeWork.map((w) => (
                <ArchitecturalCard
                  key={w.id}
                  style={{ overflow: 'hidden', cursor: 'pointer' }}
                  onClick={() => onNavigate('work-detail', `/work/${w.slug || w.id}`, w)}
                >
                  <div style={{ aspectRatio: '16 / 9', background: '#0B0B10' }}>
                    {(w.thumbnailUrl || w.mediaUrl) && (
                      <img src={mediaUrl(w.thumbnailUrl || w.mediaUrl)} alt={w.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                  <div style={{ padding: 18 }}>
                    <TechnicalTag>{w.category}</TechnicalTag>
                    <h3 style={{ margin: '10px 0 6px', fontSize: '1.08rem', color: '#fff' }}>{w.title}</h3>
                    <p style={{ margin: 0, color: '#92929B', fontSize: '0.84rem' }}>{w.description?.slice(0, 100)}</p>
                  </div>
                </ArchitecturalCard>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Custom Creative Project Quotation */}
      <section id="custom-creative-quote" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 940 }}>
          <ArchitecturalCard style={{ padding: 'clamp(22px, 4vw, 38px)', borderColor: 'rgba(255, 23, 79, 0.28)' }}>
            <div style={{ marginBottom: 24 }}>
              <TechnicalTag tone="red">CUSTOM CREATIVE PROJECT QUOTATION</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 8 }}>
                COMMISSION A GAME, VFX OR <span style={{ color: '#FF174F' }}>3D PRODUCTION</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.65 }}>
                Tell us about your game, interactive experience, video production, motion graphics, or 3D/CGI requirements. We respond with an engineered scope and quote.
              </p>
            </div>
            <CustomEnquiryForm
              initialDivision="creative"
              lockDivision={true}
              user={user}
              onOpenPortal={onOpenPortal}
            />
          </ArchitecturalCard>
        </div>
      </section>
    </div>
  );
}
