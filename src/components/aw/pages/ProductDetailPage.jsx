import { useEffect, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ExternalLink, Play, Globe, Smartphone,
  FileText, CheckCircle2, Layers, Cpu, Sparkles, Tag,
} from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

export function ProductDetailPage({
  productId,
  initialProduct = null,
  relatedWork = [],
  onNavigate,
  onStartProject,
}) {
  const [product, setProduct] = useState(initialProduct);
  const [workItems, setWorkItems] = useState(relatedWork || []);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const [activeMedia, setActiveMedia] = useState('video'); // 'video' | url index

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!productId) return;
      setLoading(true);
      setError('');
      try {
        const res = await api.getProductDetail(productId);
        if (active) setProduct(res);
      } catch (err) {
        if (active && !initialProduct) setError(err.message || 'Product not found');
      } finally {
        if (active) setLoading(false);
      }
      if (!relatedWork || relatedWork.length === 0) {
        try {
          const w = await api.getWork();
          if (active && Array.isArray(w)) setWorkItems(w);
        } catch {
          // ignore secondary fetch failure
        }
      }
    };
    load();
    return () => { active = false; };
  }, [productId, initialProduct, relatedWork]);

  const divisionBack = product?.division === 'hardware'
    ? { label: 'Hardware Technology', key: 'hardware-technology', path: '/hardware-technology' }
    : product?.division === 'creative'
      ? { label: 'Creative Technology', key: 'creative-technology', path: '/creative-technology' }
      : { label: 'Software Technology', key: 'software-technology', path: '/software-technology' };

  if (loading) {
    return (
      <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '85dvh', paddingTop: 150, paddingBottom: 80 }}>
        <div className="aw-container" style={{ maxWidth: 1120 }}>
          <div style={{ padding: 48, textAlign: 'center', color: '#92929B', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, background: '#0A0A0D' }}>
            Loading product architecture...
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '85dvh', paddingTop: 150, paddingBottom: 80 }}>
        <div className="aw-container" style={{ maxWidth: 820, textAlign: 'center' }}>
          <TechnicalTag tone="red">404 // PRODUCT NOT FOUND</TechnicalTag>
          <h1 className="aw-section-title" style={{ marginTop: 16 }}>PRODUCT NOT AVAILABLE</h1>
          <p className="aw-section-body" style={{ margin: '12px auto 24px' }}>
            {error || 'This product record may have been unpublished or moved.'}
          </p>
          <MagneticButton variant="primary" onClick={() => onNavigate('products', '/products')}>
            <ArrowLeft size={15} />
            <span>BACK TO CATALOGUE</span>
          </MagneticButton>
        </div>
      </div>
    );
  }

  const galleryImages = [
    product.thumbnailUrl,
    ...(Array.isArray(product.screenshots) ? product.screenshots : []),
  ].filter(Boolean);

  const hasVideo = Boolean(product.videoUrl);
  const showingVideo = activeMedia === 'video' && hasVideo;
  const activeImg =
    typeof activeMedia === 'number' && galleryImages[activeMedia]
      ? galleryImages[activeMedia]
      : galleryImages[0] || '';

  const linkedWork = workItems.filter((w) => {
    if (Array.isArray(product.relatedWorkIds) && product.relatedWorkIds.length > 0) {
      return product.relatedWorkIds.includes(w.id);
    }
    const pDiv = (product.division || '').toLowerCase();
    const wCat = (w.category || '').toLowerCase();
    if (pDiv === 'creative') return /game|video|vfx|3d|motion|creative/.test(wCat);
    if (pDiv === 'software') return /web|app|saas|ai|software|automation/.test(wCat);
    return false;
  }).slice(0, 3);

  const priceDisplay = product.pricingType === 'fixed' && Number(product.price) > 0
    ? `₹${Number(product.price).toLocaleString('en-IN')}`
    : 'Custom / Tailored Licensing';

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 'clamp(120px, 14vh, 160px)', paddingBottom: 100 }}>
      <div className="aw-container" style={{ maxWidth: 1200 }}>
        {/* Back Breadcrumb */}
        <button
          type="button"
          onClick={() => onNavigate(divisionBack.key, divisionBack.path)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'none',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 6,
            padding: '7px 14px',
            color: '#92929B',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.72rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            marginBottom: 28,
          }}
        >
          <ArrowLeft size={14} />
          Back to {divisionBack.label}
        </button>

        {/* Hero Product Summary */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 36,
            alignItems: 'start',
            marginBottom: 56,
          }}
        >
          {/* Left Visual Stage */}
          <div>
            <div
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid rgba(255, 23, 79, 0.28)',
                background: '#0A0A0D',
                aspectRatio: '16 / 10',
                position: 'relative',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {showingVideo ? (
                isGoogleDriveUrl(product.videoUrl) ? (
                  <iframe
                    src={product.videoUrl.includes('/preview') ? product.videoUrl : product.videoUrl.replace('/view', '/preview')}
                    title={product.title}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    allow="autoplay"
                  />
                ) : (
                  <FuturisticVideoPlayer src={mediaUrl(product.videoUrl)} title={product.title} />
                )
              ) : activeImg ? (
                <img
                  src={isGoogleDriveUrl(activeImg) ? getGoogleDriveThumbnailUrl(activeImg) : mediaUrl(activeImg)}
                  alt={product.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: 32, color: '#92929B' }}>
                  <Layers size={42} color="#FF174F" style={{ opacity: 0.7, margin: '0 auto 10px' }} />
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.76rem' }}>ASSETS WEBER PRODUCT BUILD</div>
                </div>
              )}
            </div>

            {/* Media Switcher Bar */}
            {(hasVideo || galleryImages.length > 0) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                {hasVideo && (
                  <button
                    type="button"
                    onClick={() => setActiveMedia('video')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 14px',
                      borderRadius: 6,
                      border: showingVideo ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.12)',
                      background: showingVideo ? 'rgba(255,23,79,0.16)' : '#0B0B10',
                      color: '#fff',
                      fontSize: '0.76rem',
                      fontFamily: 'var(--aw-font-mono)',
                      cursor: 'pointer',
                    }}
                  >
                    <Play size={13} /> UI Demo Video
                  </button>
                )}
                {galleryImages.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveMedia(i)}
                    style={{
                      width: 68,
                      height: 42,
                      padding: 0,
                      borderRadius: 6,
                      overflow: 'hidden',
                      border: !showingVideo && activeImg === img ? '2px solid #FF174F' : '1px solid rgba(255,255,255,0.14)',
                      background: '#0B0B10',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={isGoogleDriveUrl(img) ? getGoogleDriveThumbnailUrl(img) : mediaUrl(img)}
                      alt={`${product.title} preview ${i + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Metadata & Purchase / Enquiry Actions */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <TechnicalTag tone="red">{(product.division || 'software').toUpperCase()}</TechnicalTag>
              {product.category && <TechnicalTag>{product.category}</TechnicalTag>}
              <TechnicalTag>{product.status || 'Available'}</TechnicalTag>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              {product.logo && (
                <img
                  src={mediaUrl(product.logo)}
                  alt={`${product.title} logo`}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(255,255,255,0.14)' }}
                />
              )}
              <h1
                className="aw-section-title"
                style={{ fontSize: 'clamp(2.2rem, 4vw, 3.4rem)', margin: 0, lineHeight: 1.02 }}
              >
                {product.title}
              </h1>
            </div>

            <p style={{ color: '#B8B8C2', fontSize: '1.02rem', lineHeight: 1.7, marginBottom: 22 }}>
              {product.description || 'Engineered in-house by Assets Weber.'}
            </p>

            {/* Pricing Pill */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 8,
                background: 'rgba(17,17,22,0.85)',
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', letterSpacing: '0.12em' }}>
                  PRICING / LICENSING
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff', marginTop: 4 }}>
                  {priceDisplay}
                </div>
              </div>
              <MagneticButton
                variant="primary"
                onClick={() =>
                  onStartProject &&
                  onStartProject({
                    division: product.division || 'software',
                    type: product.category || '',
                    title: `Enquiry: ${product.title}`,
                  })
                }
              >
                <Sparkles size={15} />
                <span>REQUEST PURCHASE / DEMO</span>
                <ArrowRight size={15} />
              </MagneticButton>
            </div>

            {/* External Store / Live URLs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
              {product.productUrl && (
                <a
                  href={product.productUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="aw-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none', padding: '10px 16px' }}
                >
                  <Globe size={15} /> Live Product <ExternalLink size={13} />
                </a>
              )}
              {product.playStoreUrl && (
                <a
                  href={product.playStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="aw-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none', padding: '10px 16px' }}
                >
                  <Smartphone size={15} /> Google Play <ExternalLink size={13} />
                </a>
              )}
              {product.appStoreUrl && (
                <a
                  href={product.appStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="aw-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none', padding: '10px 16px' }}
                >
                  <Smartphone size={15} /> App Store <ExternalLink size={13} />
                </a>
              )}
              {product.docsUrl && (
                <a
                  href={product.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="aw-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none', padding: '10px 16px' }}
                >
                  <FileText size={15} /> Technical Docs <ExternalLink size={13} />
                </a>
              )}
            </div>

            {/* Tech Stack */}
            {Array.isArray(product.techStack) && product.techStack.length > 0 && (
              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', letterSpacing: '0.12em', marginBottom: 8 }}>
                  TECHNOLOGY STACK
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {product.techStack.map((tech) => (
                    <span
                      key={tech}
                      style={{
                        padding: '5px 11px',
                        borderRadius: 4,
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: '#E5E7EB',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Features, Specifications & Plans */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 24,
            marginBottom: 60,
          }}
        >
          {Array.isArray(product.features) && product.features.length > 0 && (
            <ArchitecturalCard style={{ padding: 26 }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 14 }}>
                KEY CAPABILITIES &amp; FEATURES
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 11 }}>
                {product.features.map((f, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#D4D4DC', fontSize: '0.92rem', lineHeight: 1.55 }}>
                    <CheckCircle2 size={16} color="#FF174F" style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </ArchitecturalCard>
          )}

          {Array.isArray(product.specs) && product.specs.length > 0 && (
            <ArchitecturalCard style={{ padding: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 14 }}>
                <Cpu size={14} /> TECHNICAL SPECIFICATIONS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {product.specs.map((sp, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <span style={{ color: '#92929B' }}>{sp.label || sp.name || 'Spec'}</span>
                    <span style={{ color: '#FFFFFF', fontWeight: 600, textAlign: 'right' }}>{sp.value || sp}</span>
                  </div>
                ))}
              </div>
            </ArchitecturalCard>
          )}

          {Array.isArray(product.plans) && product.plans.length > 0 && (
            <ArchitecturalCard style={{ padding: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 14 }}>
                <Tag size={14} /> AVAILABLE EDITIONS / PLANS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {product.plans.map((pl, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, color: '#fff' }}>
                      <span>{pl.name}</span>
                      <span style={{ color: '#FF174F' }}>{pl.price}</span>
                    </div>
                    {pl.summary && <div style={{ color: '#92929B', fontSize: '0.82rem', marginTop: 4 }}>{pl.summary}</div>}
                  </div>
                ))}
              </div>
            </ArchitecturalCard>
          )}
        </div>

        {/* Related Work */}
        {linkedWork.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <TechnicalTag tone="red">RELATED WORK</TechnicalTag>
                <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 0, fontSize: '1.9rem' }}>
                  CLIENT IMPLEMENTATIONS &amp; CASE STUDIES
                </h2>
              </div>
              <MagneticButton variant="secondary" onClick={() => onNavigate('work', '/work')}>
                <span>VIEW ALL WORK</span>
                <ArrowRight size={14} />
              </MagneticButton>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 18 }}>
              {linkedWork.map((w) => (
                <ArchitecturalCard key={w.id} style={{ overflow: 'hidden', cursor: 'pointer' }} onClick={() => onNavigate('work-detail', `/work/${w.slug || w.id}`, w)}>
                  <div style={{ aspectRatio: '16 / 9', background: '#0B0B10', overflow: 'hidden' }}>
                    {w.thumbnailUrl || w.mediaUrl ? (
                      <img
                        src={mediaUrl(w.thumbnailUrl || w.mediaUrl)}
                        alt={w.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : null}
                  </div>
                  <div style={{ padding: 18 }}>
                    <TechnicalTag>{w.category}</TechnicalTag>
                    <h3 style={{ margin: '10px 0 6px', fontSize: '1.1rem', color: '#fff' }}>{w.title}</h3>
                    <p style={{ margin: 0, color: '#92929B', fontSize: '0.84rem', lineHeight: 1.5 }}>
                      {w.description?.slice(0, 110)}{w.description?.length > 110 ? '...' : ''}
                    </p>
                  </div>
                </ArchitecturalCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
