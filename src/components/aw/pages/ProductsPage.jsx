import { lazy, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Layers,
  Play,
  Smartphone,
  Cpu,
  Clapperboard,
  Package,
} from 'lucide-react';
import { getGoogleDriveThumbnailUrl, getProductDemoVideoUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

const ProductsScene3D = lazy(() => import('../../three/ProductsScene3D.jsx'));

const DIVISION_TABS = [
  { id: 'all', label: 'All Products', icon: Layers },
  { id: 'software', label: 'Software', icon: Globe },
  { id: 'hardware', label: 'Hardware', icon: Cpu },
  { id: 'creative', label: 'Creative', icon: Clapperboard },
];

export function ProductsPage({ products = [], onRequestEarlyAccess, onNavigate }) {
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [videoModalItem, setVideoModalItem] = useState(null);

  const visibleProducts = (products || []).filter((item) =>
    divisionFilter === 'all' ? true : (item.division || 'software') === divisionFilter
  );

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="products-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="ASSETS WEBER PRODUCTS"
        introTitle="PRODUCTS BUILT BY ASSETS WEBER."
        introAccentWord="ASSETS WEBER."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 62% 60% at 52% 48%, rgba(69,212,131,0.09) 0%, rgba(145,100,255,0.05) 36%, transparent 74%)"
        SceneComponent={ProductsScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">ASSETS WEBER PRODUCTS</TechnicalTag>
        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          PRODUCTS BUILT BY <span style={{ color: '#FF174F' }}>ASSETS WEBER.</span>
        </h1>
        <p className="aw-section-body">
          Explore software applications, hardware systems, and creative technology products
          engineered in-house by our team—complete with live store links and UI demos.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton variant="primary" onClick={() => document.getElementById('products-catalog')?.scrollIntoView({ behavior: 'smooth' })}>
            <span>BROWSE PRODUCTS</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton variant="secondary" onClick={() => onNavigate('software-solutions', '/software-solutions')}>
            <span>NEED CUSTOM SOFTWARE?</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Live Products Catalog */}
      <section
        id="products-catalog"
        className="aw-section"
        style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 50%, rgba(17,17,24,0.38) 0%, transparent 72%)' }}
      >
        <div className="aw-container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, marginBottom: 28 }}>
            <div>
              <TechnicalTag tone="red">PRODUCT CATALOG</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 0 }}>
                SOFTWARE, HARDWARE &amp; <span style={{ color: '#FF174F' }}>CREATIVE BUILDS</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DIVISION_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = divisionFilter === tab.id;
                const count =
                  tab.id === 'all'
                    ? products.length
                    : products.filter((p) => (p.division || 'software') === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDivisionFilter(tab.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '8px 14px',
                      borderRadius: 6,
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      backgroundColor: active ? '#FF174F' : 'rgba(17, 17, 22, 0.72)',
                      border: `1px solid ${active ? '#FF174F' : 'rgba(255,255,255,0.1)'}`,
                      color: active ? '#FFFFFF' : '#92929B',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Icon size={13} />
                    <span>{tab.label.toUpperCase()}</span>
                    <span style={{ opacity: 0.75 }}>({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibleProducts.length === 0 ? (
            <ArchitecturalCard
              style={{
                padding: '56px 28px',
                textAlign: 'center',
                borderColor: 'rgba(255,255,255,0.1)',
                backgroundColor: '#0A0A0E',
              }}
            >
              <Package size={36} color="#FF174F" style={{ marginBottom: 14 }} />
              <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2rem', color: '#FFFFFF', margin: '0 0 8px' }}>
                {products.length === 0 ? 'NO PRODUCTS PUBLISHED YET' : `NO ${divisionFilter.toUpperCase()} PRODUCTS YET`}
              </h3>
              <p style={{ margin: '0 auto 22px', maxWidth: 540, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.6 }}>
                Real products uploaded from the Assets Weber Admin Dashboard will appear here
                with live web URLs, App Store / Play Store links, and UI demo videos.
              </p>
              {onRequestEarlyAccess && (
                <MagneticButton
                  variant="secondary"
                  onClick={() => onRequestEarlyAccess({ name: 'Custom Product Inquiry' })}
                >
                  <span>START A CUSTOM BUILD</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              )}
            </ArchitecturalCard>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: 22 }}>
              {visibleProducts.map((prod) => {
                const demoVideoSrc = getProductDemoVideoUrl(prod);
                const thumbUrl = prod.thumbnail
                  ? isGoogleDriveUrl(prod.thumbnail)
                    ? getGoogleDriveThumbnailUrl(prod.thumbnail, 'w1280')
                    : mediaUrl(prod.thumbnail)
                  : isGoogleDriveUrl(prod.driveWebViewLink || prod.videoUrl)
                  ? getGoogleDriveThumbnailUrl(prod.driveWebViewLink || prod.videoUrl, 'w1280')
                  : '';

                return (
                  <ArchitecturalCard
                    key={prod.id}
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      borderColor: 'rgba(255,255,255,0.1)',
                      backgroundColor: '#0A0A0E',
                    }}
                  >
                    {/* UI Video / Media Frame */}
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16 / 9',
                        backgroundColor: '#050507',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        overflow: 'hidden',
                      }}
                    >
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={prod.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : demoVideoSrc ? (
                        <video
                          src={demoVideoSrc}
                          muted
                          playsInline
                          preload="metadata"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'grid',
                            placeItems: 'center',
                            background: 'radial-gradient(circle, rgba(255,23,79,0.12) 0%, transparent 70%)',
                          }}
                        >
                          <Package size={32} color="rgba(255,255,255,0.28)" />
                        </div>
                      )}

                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(5,5,8,0.88) 0%, transparent 55%)',
                          pointerEvents: 'none',
                        }}
                      />

                      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '4px 9px',
                            borderRadius: 4,
                            backgroundColor: 'rgba(5,5,8,0.88)',
                            border: '1px solid rgba(255,23,79,0.45)',
                            color: '#FF174F',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {prod.division || 'software'}
                        </span>
                        {prod.category && (
                          <span
                            style={{
                              padding: '4px 9px',
                              borderRadius: 4,
                              backgroundColor: 'rgba(5,5,8,0.88)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              color: '#FFFFFF',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.62rem',
                            }}
                          >
                            {prod.category}
                          </span>
                        )}
                      </div>

                      <span
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          padding: '4px 9px',
                          borderRadius: 4,
                          backgroundColor: prod.status === 'Live' ? 'rgba(69,212,131,0.18)' : 'rgba(5,5,8,0.88)',
                          border: `1px solid ${prod.status === 'Live' ? 'rgba(69,212,131,0.45)' : 'rgba(255,255,255,0.14)'}`,
                          color: prod.status === 'Live' ? '#45D483' : '#FFFFFF',
                          fontFamily: 'var(--aw-font-mono)',
                          fontSize: '0.62rem',
                          fontWeight: 600,
                        }}
                      >
                        {prod.status || 'Live'}
                      </span>

                      {demoVideoSrc && (
                        <button
                          type="button"
                          onClick={() => setVideoModalItem(prod)}
                          style={{
                            position: 'absolute',
                            bottom: 12,
                            right: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '8px 14px',
                            borderRadius: 999,
                            backgroundColor: '#FF174F',
                            border: 'none',
                            color: '#FFFFFF',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 8px 20px rgba(255,23,79,0.45)',
                          }}
                        >
                          <Play size={12} fill="currentColor" />
                          <span>WATCH UI VIDEO</span>
                        </button>
                      )}
                    </div>

                    {/* Content */}
                    <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                      <div>
                        <h3 style={{ fontFamily: 'var(--aw-font-display)', fontSize: '2rem', color: '#FFFFFF', margin: '0 0 6px', lineHeight: 0.98 }}>
                          {prod.name}
                        </h3>
                        {prod.tagline && (
                          <p style={{ margin: '0 0 8px', fontSize: '0.94rem', color: '#FF174F', fontWeight: 500 }}>
                            {prod.tagline}
                          </p>
                        )}
                        {prod.description && (
                          <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.58, color: '#B4B4BE' }}>
                            {prod.description}
                          </p>
                        )}
                      </div>

                      {Array.isArray(prod.features) && prod.features.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {prod.features.map((feat) => (
                            <span
                              key={feat}
                              style={{
                                padding: '4px 9px',
                                borderRadius: 4,
                                backgroundColor: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(255,255,255,0.09)',
                                fontFamily: 'var(--aw-font-mono)',
                                fontSize: '0.67rem',
                                color: '#E2E8F0',
                              }}
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Links: Product URL / App Store / Play Store */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 'auto', paddingTop: 10 }}>
                        {prod.productUrl && (
                          <a
                            href={prod.productUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '9px 14px',
                              borderRadius: 6,
                              background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                              color: '#FFFFFF',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              textDecoration: 'none',
                            }}
                          >
                            <Globe size={13} />
                            <span>OPEN PRODUCT</span>
                            <ExternalLink size={12} />
                          </a>
                        )}

                        {prod.appStoreUrl && (
                          <a
                            href={prod.appStoreUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '9px 14px',
                              borderRadius: 6,
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.16)',
                              color: '#FFFFFF',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                          >
                            <Smartphone size={13} color="#FF174F" />
                            <span>APP STORE</span>
                            <ExternalLink size={12} />
                          </a>
                        )}

                        {prod.playStoreUrl && (
                          <a
                            href={prod.playStoreUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '9px 14px',
                              borderRadius: 6,
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.16)',
                              color: '#FFFFFF',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                          >
                            <Smartphone size={13} color="#FF174F" />
                            <span>PLAY STORE</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* UI Demo Video Player Modal */}
      {videoModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setVideoModalItem(null)}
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
              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F' }}>
                  {(videoModalItem.division || 'software').toUpperCase()} // UI DEMO
                </div>
                <span style={{ fontFamily: 'var(--aw-font-heading)', color: '#FFFFFF', fontWeight: 600 }}>
                  {videoModalItem.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalItem(null)}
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
                src={getProductDemoVideoUrl(videoModalItem)}
                title={videoModalItem.name}
                autoPlay
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductsPage;
