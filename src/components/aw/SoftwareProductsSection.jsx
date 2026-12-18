import { lazy, useState } from 'react';
import { ArrowUpRight, ExternalLink, Globe, Play, Smartphone } from 'lucide-react';
import { getProductDemoVideoUrl } from '../../api.js';
import { FuturisticVideoPlayer } from '../ui/FuturisticVideoPlayer.jsx';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const ProductsScene3D = lazy(() => import('../three/ProductsScene3D.jsx'));

export function SoftwareProductsSection({ products = [], onOpenProductsPage }) {
  const [selectedId, setSelectedId] = useState(null);
  const [videoItem, setVideoItem] = useState(null);

  const rawList = Array.isArray(products) ? products : [];
  const homepageItems = rawList.filter((p) => p.showOnHomepage || p.division !== 'software');
  const list = homepageItems.length > 0 ? homepageItems : rawList;
  const active =
    list.find((p) => p.id === selectedId) || list[0] || null;

  return (
    <>
      <ScrollShowcaseShell
        id="products"
        gradient="radial-gradient(ellipse 62% 60% at 52% 50%, rgba(69, 212, 131, 0.09) 0%, rgba(52, 120, 246, 0.05) 36%, transparent 74%)"
        textSide="left"
        eyebrow="03 // PRODUCTS"
        introTitle="PRODUCTS BUILT BY ASSETS WEBER."
        introAccentWord="ASSETS WEBER."
        pinEnd="+=120%"
        SceneComponent={ProductsScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">03 // PRODUCTS</TechnicalTag>

        <h2 className="aw-section-title">
          PRODUCTS BUILT BY <span style={{ color: '#FF174F' }}>ASSETS WEBER.</span>
        </h2>

        <p className="aw-section-body">
          Software apps, hardware devices, and creative tools engineered in-house—complete with live
          product links, App Store / Play Store releases, and UI demos.
        </p>

        {active ? (
          <>
            {list.length > 1 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {list.slice(0, 6).map((p) => {
                  const selected = p.id === active.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      style={{
                        padding: '8px 13px',
                        borderRadius: 5,
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        backgroundColor: selected ? '#FF174F' : 'rgba(17, 17, 22, 0.55)',
                        border: `1px solid ${selected ? '#FF174F' : 'rgba(255,255,255,0.1)'}`,
                        color: selected ? '#FFFFFF' : '#92929B',
                        cursor: 'pointer',
                      }}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              className="aw-card"
              style={{
                padding: '18px 20px',
                marginBottom: 22,
                maxWidth: 490,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.68rem',
                    color: '#92929B',
                  }}
                >
                  {(active.division || 'software').toUpperCase()}
                  {active.category ? ` // ${active.category.toUpperCase()}` : ''}
                </span>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 3,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.64rem',
                    color: active.status === 'Live' ? '#45D483' : '#FF174F',
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  {active.status || 'Live'}
                </span>
              </div>

              <h3
                style={{
                  fontFamily: 'var(--aw-font-display)',
                  fontSize: '1.75rem',
                  color: '#FFFFFF',
                  margin: '0 0 8px',
                }}
              >
                {active.name}
              </h3>

              {(active.tagline || active.description) && (
                <p
                  style={{
                    margin: '0 0 12px',
                    fontSize: '0.88rem',
                    lineHeight: 1.52,
                    color: '#B4B4BE',
                  }}
                >
                  {active.description || active.tagline}
                </p>
              )}

              {Array.isArray(active.features) && active.features.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  {active.features.slice(0, 4).map((f) => (
                    <span
                      key={f}
                      style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FFFFFF' }}
                    >
                      • {f}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {getProductDemoVideoUrl(active) && (
                  <button
                    type="button"
                    onClick={() => setVideoItem(active)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 11px',
                      borderRadius: 5,
                      backgroundColor: '#FF174F',
                      border: 'none',
                      color: '#FFFFFF',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Play size={11} fill="currentColor" />
                    <span>UI VIDEO</span>
                  </button>
                )}
                {active.productUrl && (
                  <a
                    href={active.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 11px',
                      borderRadius: 5,
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.66rem',
                      textDecoration: 'none',
                    }}
                  >
                    <Globe size={11} />
                    <span>PRODUCT</span>
                    <ExternalLink size={10} />
                  </a>
                )}
                {active.appStoreUrl && (
                  <a
                    href={active.appStoreUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 11px',
                      borderRadius: 5,
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.66rem',
                      textDecoration: 'none',
                    }}
                  >
                    <Smartphone size={11} />
                    <span>APP STORE</span>
                  </a>
                )}
                {active.playStoreUrl && (
                  <a
                    href={active.playStoreUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 11px',
                      borderRadius: 5,
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.66rem',
                      textDecoration: 'none',
                    }}
                  >
                    <Smartphone size={11} />
                    <span>PLAY STORE</span>
                  </a>
                )}
              </div>
            </div>
          </>
        ) : null}

        <div>
          <MagneticButton variant="primary" onClick={onOpenProductsPage}>
            <span>EXPLORE PRODUCTS</span>
            <ArrowUpRight size={15} />
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {videoItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setVideoItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            backgroundColor: 'rgba(5, 5, 8, 0.9)',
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
                {videoItem.name} — UI Demo
              </span>
              <button
                type="button"
                onClick={() => setVideoItem(null)}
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
                src={getProductDemoVideoUrl(videoItem)}
                title={videoItem.name}
                autoPlay
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default SoftwareProductsSection;
