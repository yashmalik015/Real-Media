import { useEffect, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ExternalLink, Play, Globe, Smartphone,
  FileText, CheckCircle2, Cpu, Sparkles, Clock, Wrench,
  ChevronDown, ChevronUp, ShieldCheck, ShoppingBag, CreditCard,
} from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, getProductDemoVideoUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ProductEnquiryModal } from '../ProductEnquiryModal.jsx';
import { ProductMockupCover } from '../ProductMockupCover.jsx';
import { calculateProductLinePricing, formatProductPriceDisplay, normalizePackages } from '../../../utils/productPricing.js';
import { useCart } from '../../../utils/commerceHelpers.js';

export function ProductDetailPage({
  productId,
  initialProduct = null,
  relatedWork = [],
  user = null,
  showToast,
  onNavigate,
  onOpenPortal,
}) {
  const cart = useCart();
  const [product, setProduct] = useState(initialProduct);
  const [workItems, setWorkItems] = useState(relatedWork || []);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const [activeMedia, setActiveMedia] = useState(null); // null -> auto video if present, else 'video' | number index
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [modalInitialMode, setModalInitialMode] = useState('purchase');
  const [manualPkgId, setManualPkgId] = useState('');
  const pkgs = normalizePackages(product, { includeInactive: false });
  const selectedPkgId = manualPkgId && pkgs.some((pk) => pk.id === manualPkgId) ? manualPkgId : (pkgs[0]?.id || '');
  const setSelectedPkgId = setManualPkgId;

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!productId) return;
      if (!initialProduct) setLoading(true);
      setError('');
      try {
        const res = await api.getProductDetail(productId);
        if (active && res?.product) setProduct(res.product);
        else if (active && res && !res.product) setProduct(res);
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
      try {
        const divName = initialProduct?.division || 'software';
        const sibRes = await api.getProductsByDivision(divName);
        if (active && Array.isArray(sibRes?.products)) {
          setRelatedProducts(sibRes.products);
        }
      } catch {
        // ignore secondary fetch failure
      }
    };
    load();
    return () => { active = false; };
  }, [productId, initialProduct, relatedWork]);

  // Apply dynamic SEO title and meta description per product
  useEffect(() => {
    if (!product) return undefined;
    const prevTitle = document.title;
    const seoTitle = product.seo?.title || `${product.name || product.title} — Assets Weber`;
    const seoDesc = product.seo?.description || product.shortDescription || product.description || '';
    document.title = seoTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    let createdMeta = false;
    const prevContent = metaDesc ? metaDesc.getAttribute('content') : '';
    if (!metaDesc && seoDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
      createdMeta = true;
    }
    if (metaDesc && seoDesc) metaDesc.setAttribute('content', seoDesc);

    return () => {
      document.title = prevTitle;
      if (createdMeta && metaDesc) metaDesc.remove();
      else if (metaDesc && prevContent !== null) metaDesc.setAttribute('content', prevContent);
    };
  }, [product]);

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
            {error || 'This product may be drafted, archived, or unavailable.'}
          </p>
          <MagneticButton variant="primary" onClick={() => onNavigate('software-technology', '/software-technology')}>
            <ArrowLeft size={15} />
            <span>BACK TO SOFTWARE CATALOGUE</span>
          </MagneticButton>
        </div>
      </div>
    );
  }

  const galleryImages = [
    product.thumbnailUrl || product.thumbnail,
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    ...(Array.isArray(product.screenshots) ? product.screenshots : []),
  ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

  const demoVideoSrc = getProductDemoVideoUrl(product);
  const hasVideo = Boolean(demoVideoSrc);
  const resolvedMedia = activeMedia === null ? (hasVideo ? 'video' : 0) : activeMedia;
  const showingVideo = resolvedMedia === 'video' && hasVideo;
  const activeImg =
    typeof resolvedMedia === 'number' && galleryImages[resolvedMedia]
      ? galleryImages[resolvedMedia]
      : galleryImages[0] || '';

  const packages = normalizePackages(product, { includeInactive: false });
  const selectedPkg = packages.find((pk) => pk.id === selectedPkgId) || packages[0] || null;
  const linePricing = calculateProductLinePricing(product, selectedPkg?.id || '', 1);
  const priceInfo = formatProductPriceDisplay(product, selectedPkg?.id || '');
  const technologies = Array.isArray(product.technologies) && product.technologies.length > 0
    ? product.technologies
    : (Array.isArray(product.techStack) ? product.techStack : []);
  const inclusions = Array.isArray(product.inclusions) ? product.inclusions : [];
  const faqs = Array.isArray(product.faqs) ? product.faqs : [];

  const handleOpenPurchaseModal = (nextMode = 'purchase', pkgOverride = null) => {
    if (pkgOverride?.id) setSelectedPkgId(pkgOverride.id);
    setModalInitialMode(nextMode);
    setEnquiryOpen(true);
  };

  const handleQuickAddToCart = (pkgOverride = null) => {
    if (!cart) return;
    const targetPkg = pkgOverride || selectedPkg;
    cart.addToCart({
      product,
      packageId: targetPkg?.id || '',
      packageName: targetPkg?.name || '',
      openCartDrawer: true,
    });
  };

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

        {/* Top Product Split */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 36,
            alignItems: 'start',
            marginBottom: 52,
          }}
        >
          {/* Left Visual Stage */}
          <div>
            <div
              style={{
                borderRadius: 10,
                overflow: 'hidden',
                border: '1px solid rgba(255, 23, 79, 0.28)',
                background: '#0A0A0E',
                aspectRatio: '16 / 10',
                position: 'relative',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {showingVideo ? (
                <FuturisticVideoPlayer
                  src={demoVideoSrc}
                  title={product.name || product.title}
                  autoPlay
                  style={{ width: '100%', height: '100%', aspectRatio: '16 / 10', borderRadius: 0, border: 'none' }}
                />
              ) : activeImg ? (
                <img
                  src={isGoogleDriveUrl(activeImg) ? getGoogleDriveThumbnailUrl(activeImg) : mediaUrl(activeImg)}
                  alt={product.name || product.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%' }}>
                  <ProductMockupCover product={product} height="100%" enableVideo={false} />
                </div>
              )}
            </div>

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
                    <Play size={13} /> Demo Video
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
                      alt={`${product.name || product.title} gallery ${i + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Metadata & Enquiry CTA */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              <TechnicalTag tone="red">{product.category || (product.division || 'software').toUpperCase()}</TechnicalTag>
              <TechnicalTag>{product.availabilityStatus || product.status || 'Custom-Developed Solution'}</TechnicalTag>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
              {product.logo && (
                <img
                  src={mediaUrl(product.logo)}
                  alt={`${product.name || product.title} logo`}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(255,255,255,0.14)' }}
                />
              )}
              <div>
                <h1
                  className="aw-section-title"
                  style={{ fontSize: 'clamp(2.2rem, 4vw, 3.4rem)', margin: 0, lineHeight: 1.02 }}
                >
                  {product.name || product.title}
                </h1>
                {product.subtitle && (
                  <div style={{ color: '#FF174F', fontSize: '0.96rem', fontWeight: 600, marginTop: 4 }}>
                    {product.subtitle}
                  </div>
                )}
              </div>
            </div>

            <p style={{ color: '#C4C4CE', fontSize: '1rem', lineHeight: 1.72, marginBottom: 20 }}>
              {product.description || product.shortDescription}
            </p>

            {/* Pricing + Interactive Package Selector + Purchase CTAs */}
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 8,
                background: '#0C0C11',
                border: '1px solid rgba(255,23,79,0.28)',
                marginBottom: 20,
              }}
            >
              {packages.length > 0 && (
                <div style={{ marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', letterSpacing: '0.11em', marginBottom: 8 }}>
                    SELECT PACKAGE TIER TO UPDATE PRICING
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {packages.map((pk) => {
                      const active = selectedPkg?.id === pk.id;
                      return (
                        <button
                          key={pk.id}
                          type="button"
                          onClick={() => setSelectedPkgId(pk.id)}
                          style={{
                            padding: '8px 13px',
                            borderRadius: 6,
                            border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.12)',
                            background: active ? 'rgba(255,23,79,0.18)' : '#07070A',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: '0.82rem',
                          }}
                        >
                          <span style={{ fontWeight: 700 }}>{pk.name}</span>
                          <span style={{ color: active ? '#FF7096' : '#92929B', fontWeight: 600 }}>{pk.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF7096', letterSpacing: '0.12em' }}>
                    {priceInfo.label.toUpperCase()}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                    <span data-testid="hero-package-price" style={{ fontSize: '1.85rem', fontWeight: 700, color: '#FFFFFF' }}>
                      {priceInfo.main}
                    </span>
                    {priceInfo.compareAt && (
                      <span style={{ fontSize: '1rem', color: '#787882', textDecoration: 'line-through' }}>
                        {priceInfo.compareAt}
                      </span>
                    )}
                    {priceInfo.cycle && <span style={{ fontSize: '0.82rem', color: '#92929B' }}>{priceInfo.cycle}</span>}
                  </div>
                  {linePricing?.isPurchasable && (
                    <div style={{ fontSize: '0.78rem', color: '#C4C4CE', marginTop: 4 }}>
                      {linePricing.taxMode === 'exempt'
                        ? 'Tax Exempt'
                        : linePricing.taxMode === 'inclusive'
                          ? `Includes ${linePricing.formatted.tax} GST (${linePricing.taxRatePercent}%) • Total ${linePricing.formatted.total}`
                          : `+ ${linePricing.formatted.tax} GST (${linePricing.taxRatePercent}%) = ${linePricing.formatted.total} Total`}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {linePricing?.isPurchasable && (
                    <button
                      type="button"
                      onClick={() => handleQuickAddToCart()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        padding: '11px 16px',
                        borderRadius: 6,
                        border: '1px solid rgba(255,23,79,0.45)',
                        background: 'rgba(255,23,79,0.12)',
                        color: '#fff',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <ShoppingBag size={14} /> ADD TO CART
                    </button>
                  )}

                  <MagneticButton
                    variant="primary"
                    onClick={() => handleOpenPurchaseModal('purchase')}
                  >
                    {linePricing?.isPurchasable ? <CreditCard size={15} /> : <Sparkles size={15} />}
                    <span>
                      {linePricing?.isPurchasable
                        ? `BUY NOW • ${linePricing.formatted.total}`
                        : (product.enquiryButtonLabel || 'REQUEST CUSTOM QUOTE').toUpperCase()}
                    </span>
                    <ArrowRight size={15} />
                  </MagneticButton>
                </div>
              </div>

              {selectedPkg && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {selectedPkg.description && (
                    <p style={{ margin: '0 0 8px', color: '#C4C4CE', fontSize: '0.82rem', lineHeight: 1.5 }}>
                      <strong style={{ color: '#fff' }}>{selectedPkg.name}:</strong> {selectedPkg.description}
                    </p>
                  )}
                  {Array.isArray(selectedPkg.features) && selectedPkg.features.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
                      {selectedPkg.features.map((sf, sIdx) => (
                        <span key={sIdx} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', color: '#D4D4DC' }}>
                          <CheckCircle2 size={12} color="#FF174F" /> {sf}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)', color: '#92929B', fontSize: '0.76rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#FF174F" /> Instant Razorpay verification • Database-locked GST &amp; pricing
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenPurchaseModal('enquiry')}
                  style={{ background: 'none', border: 'none', color: '#FF7096', fontSize: '0.76rem', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                >
                  Request a custom quotation
                </button>
              </div>
            </div>

            {/* External Links if set */}
            {(product.productUrl || product.playStoreUrl || product.appStoreUrl || product.docsUrl) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                {product.productUrl && (
                  <a href={product.productUrl} target="_blank" rel="noreferrer" className="aw-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', padding: '9px 15px' }}>
                    <Globe size={14} /> Live Link <ExternalLink size={12} />
                  </a>
                )}
                {product.playStoreUrl && (
                  <a href={product.playStoreUrl} target="_blank" rel="noreferrer" className="aw-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', padding: '9px 15px' }}>
                    <Smartphone size={14} /> Play Store <ExternalLink size={12} />
                  </a>
                )}
                {product.appStoreUrl && (
                  <a href={product.appStoreUrl} target="_blank" rel="noreferrer" className="aw-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', padding: '9px 15px' }}>
                    <Smartphone size={14} /> App Store <ExternalLink size={12} />
                  </a>
                )}
                {product.docsUrl && (
                  <a href={product.docsUrl} target="_blank" rel="noreferrer" className="aw-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', padding: '9px 15px' }}>
                    <FileText size={14} /> Docs <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}

            {/* Technologies Used */}
            {technologies.length > 0 && (
              <div>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', letterSpacing: '0.12em', marginBottom: 8 }}>
                  TECHNOLOGIES USED
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {technologies.map((tech) => (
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

        {/* Sticky Enquiry Split Layout: Specifications + Packages Left, Sticky Project Engagement Panel Right */}
        <div className="aw-detail-split" style={{ marginBottom: 56 }}>
          <div style={{ minWidth: 0 }}>
        {/* Problem Solved + Timeline + Maintenance Strip */}
        {(product.problemSolved || product.timeline || product.maintenance) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, marginBottom: 32 }}>
            {product.problemSolved && (
              <ArchitecturalCard style={{ padding: 22 }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.12em', marginBottom: 8 }}>
                  PROBLEM IT SOLVES
                </div>
                <p style={{ margin: 0, color: '#D4D4DC', fontSize: '0.92rem', lineHeight: 1.65 }}>{product.problemSolved}</p>
              </ArchitecturalCard>
            )}
            {product.timeline && (
              <ArchitecturalCard style={{ padding: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.12em', marginBottom: 8 }}>
                  <Clock size={13} /> DELIVERY TIMELINE
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>{product.timeline}</div>
                <div style={{ fontSize: '0.82rem', color: '#92929B' }}>Measured from signed scope &amp; milestone kickoff</div>
              </ArchitecturalCard>
            )}
            {product.maintenance && (
              <ArchitecturalCard style={{ padding: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.12em', marginBottom: 8 }}>
                  <Wrench size={13} /> MAINTENANCE &amp; SUPPORT
                </div>
                <p style={{ margin: 0, color: '#D4D4DC', fontSize: '0.9rem', lineHeight: 1.6 }}>{product.maintenance}</p>
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* Features, What's Included & Specs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 20,
            marginBottom: 44,
          }}
        >
          {Array.isArray(product.features) && product.features.length > 0 && (
            <ArchitecturalCard style={{ padding: 24 }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 14 }}>
                KEY FEATURES &amp; CAPABILITIES
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {product.features.map((f, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#D4D4DC', fontSize: '0.9rem', lineHeight: 1.55 }}>
                    <CheckCircle2 size={15} color="#FF174F" style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </ArchitecturalCard>
          )}

          {inclusions.length > 0 && (
            <ArchitecturalCard style={{ padding: 24 }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 14 }}>
                WHAT&apos;S INCLUDED IN DELIVERY
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {inclusions.map((inc, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#D4D4DC', fontSize: '0.9rem', lineHeight: 1.55 }}>
                    <CheckCircle2 size={15} color="#34D399" style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </ArchitecturalCard>
          )}

          {Array.isArray(product.specs) && product.specs.length > 0 && (
            <ArchitecturalCard style={{ padding: 24 }}>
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
        </div>

        {/* Packages Comparison Grid */}
        {packages.length > 0 && (
          <div style={{ marginBottom: 52 }}>
            <div style={{ marginBottom: 20 }}>
              <TechnicalTag tone="red">PACKAGE TIERS</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 0, fontSize: '1.95rem' }}>
                CHOOSE A STARTING PACKAGE FOR {product.name?.toUpperCase()}
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
              {packages.map((pk, idx) => {
                const isSelected = selectedPkg?.id === pk.id;
                return (
                <ArchitecturalCard
                  key={pk.id || pk.name + idx}
                  onClick={() => setSelectedPkgId(pk.id)}
                  style={{
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    borderColor: isSelected ? '#FF174F' : 'rgba(255,255,255,0.1)',
                    boxShadow: isSelected ? '0 0 28px rgba(255, 23, 79, 0.18)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F' }}>TIER 0{idx + 1}</span>
                    {isSelected ? (
                      <TechnicalTag tone="red">SELECTED</TechnicalTag>
                    ) : idx === 1 ? (
                      <TechnicalTag>RECOMMENDED</TechnicalTag>
                    ) : null}
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '1.35rem', color: '#fff' }}>{pk.name}</h3>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#fff', marginBottom: 10 }}>{pk.price}</div>
                  {pk.description && <p style={{ margin: '0 0 14px', color: '#92929B', fontSize: '0.86rem', lineHeight: 1.55 }}>{pk.description}</p>}
                  {Array.isArray(pk.features) && pk.features.length > 0 && (
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 18px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                      {pk.features.map((pf, pIdx) => (
                        <li key={pIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: '#D4D4DC', fontSize: '0.84rem' }}>
                          <CheckCircle2 size={14} color="#FF174F" style={{ marginTop: 2, flexShrink: 0 }} />
                          <span>{pf}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPkgId(pk.id);
                        handleOpenPurchaseModal('purchase', pk);
                      }}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 6,
                        border: isSelected ? 'none' : '1px solid rgba(255,23,79,0.45)',
                        background: isSelected ? '#FF174F' : 'rgba(255,23,79,0.1)',
                        color: '#fff',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isSelected ? `BUY ${pk.name.toUpperCase()} NOW` : `SELECT ${pk.name.toUpperCase()} (${pk.price})`}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPkgId(pk.id);
                        handleQuickAddToCart(pk);
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 6,
                        border: '1px solid rgba(255,255,255,0.14)',
                        background: '#0A0A0F',
                        color: '#D4D4DC',
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.68rem',
                        cursor: 'pointer',
                      }}
                    >
                      + ADD {pk.name.toUpperCase()} TO CART
                    </button>
                  </div>
                </ArchitecturalCard>
                );
              })}
            </div>
          </div>
        )}

        {/* FAQ Accordion */}
        {faqs.length > 0 && (
          <div style={{ marginBottom: 52 }}>
            <TechnicalTag tone="red">FREQUENTLY ASKED QUESTIONS</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 18, fontSize: '1.9rem' }}>
              ENGINEERING &amp; DELIVERY FAQS
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {faqs.map((f, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <ArchitecturalCard key={idx} style={{ padding: '16px 20px' }}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        color: '#fff',
                        fontSize: '1rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{f.question}</span>
                      {isOpen ? <ChevronUp size={16} color="#FF174F" /> : <ChevronDown size={16} color="#92929B" />}
                    </button>
                    {isOpen && (
                      <p style={{ margin: '10px 0 0', color: '#B4B4BE', fontSize: '0.9rem', lineHeight: 1.65 }}>
                        {f.answer}
                      </p>
                    )}
                  </ArchitecturalCard>
                );
              })}
            </div>
          </div>
        )}
          </div>

          {/* Sticky Purchase / Project Engagement Sidebar */}
          <aside className="aw-detail-sticky">
            <ArchitecturalCard
              style={{
                padding: 24,
                borderColor: 'rgba(255, 23, 79, 0.34)',
                background: 'linear-gradient(170deg, #0D0D13 0%, #07070A 100%)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF7096', letterSpacing: '0.11em' }}>
                  PROJECT ENGAGEMENT
                </span>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#34D399' }}>
                  CUSTOM BUILT
                </span>
              </div>

              <h3 style={{ margin: '0 0 6px', fontSize: '1.22rem', color: '#fff' }}>{product.name || product.title}</h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: '#92929B', lineHeight: 1.5 }}>
                This is a dedicated engineering engagement—tailored architecture, setup, and support, not a generic file download.
              </p>

              <div style={{ padding: '14px 16px', borderRadius: 8, background: '#050507', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 18 }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#FF7096', letterSpacing: '0.1em' }}>
                  {priceInfo.label.toUpperCase()}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.7rem', color: '#fff' }}>{priceInfo.main}</strong>
                  {priceInfo.compareAt && (
                    <span style={{ fontSize: '0.9rem', color: '#787882', textDecoration: 'line-through' }}>
                      {priceInfo.compareAt}
                    </span>
                  )}
                  {priceInfo.cycle && <span style={{ fontSize: '0.78rem', color: '#92929B' }}>{priceInfo.cycle}</span>}
                </div>
                {linePricing?.isPurchasable ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.76rem', color: '#92929B', marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>GST ({linePricing.taxRatePercent}%)</span>
                      <span>{linePricing.formatted.tax}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fff', fontWeight: 700 }}>
                      <span>Final Total</span>
                      <span>{linePricing.formatted.total}</span>
                    </div>
                  </div>
                ) : (
                  priceInfo.gst && <div style={{ fontSize: '0.74rem', color: '#92929B', marginTop: 4 }}>{priceInfo.gst}</div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 18, fontSize: '0.82rem', color: '#D4D4DC' }}>
                {product.timeline && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: '#92929B' }}>Delivery Timeline</span>
                    <strong style={{ color: '#fff' }}>{product.timeline}</strong>
                  </div>
                )}
                {packages.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: '#92929B' }}>Selected Tier</span>
                    <strong style={{ color: '#FF7096' }}>{selectedPkg?.name}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#92929B' }}>Checkout</span>
                  <strong style={{ color: '#fff' }}>Razorpay + Order Tracking</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {linePricing?.isPurchasable && (
                  <button
                    type="button"
                    onClick={() => handleQuickAddToCart()}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: 6,
                      border: '1px solid rgba(255,23,79,0.45)',
                      background: 'rgba(255,23,79,0.12)',
                      color: '#fff',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      cursor: 'pointer',
                    }}
                  >
                    <ShoppingBag size={14} /> ADD TO CART
                  </button>
                )}

                <MagneticButton
                  variant="primary"
                  onClick={() => handleOpenPurchaseModal('purchase')}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {linePricing?.isPurchasable ? <CreditCard size={15} /> : <Sparkles size={15} />}
                  <span>
                    {linePricing?.isPurchasable
                      ? `BUY NOW • ${linePricing.formatted.total}`
                      : (product.enquiryButtonLabel || 'Get This Product').toUpperCase()}
                  </span>
                  <ArrowRight size={15} />
                </MagneticButton>
              </div>
            </ArchitecturalCard>
          </aside>
        </div>

        {/* Related Software / Division Products */}
        {(() => {
          const sibs = relatedProducts
            .filter((rp) => rp.id !== product.id && rp.slug !== product.slug && rp.showInMarketplace !== false)
            .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
            .slice(0, 3);
          if (sibs.length === 0) return null;
          return (
            <div style={{ marginBottom: 52 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <TechnicalTag tone="red">RELATED SOLUTIONS</TechnicalTag>
                  <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 0, fontSize: '1.9rem' }}>
                    EXPLORE SIMILAR PRODUCTS
                  </h2>
                </div>
                <MagneticButton variant="secondary" onClick={() => onNavigate(divisionBack.key, divisionBack.path)}>
                  <span>ALL SOLUTIONS</span>
                  <ArrowRight size={14} />
                </MagneticButton>
              </div>
              <div className="aw-marketplace-grid">
                {sibs.map((rp) => {
                  const rpPrice = formatProductPriceDisplay(rp);
                  return (
                    <ArchitecturalCard
                      key={rp.id}
                      className="aw-mkt-card"
                      style={{ overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                      onClick={() => onNavigate('product-detail', `/products/${rp.slug || rp.id}`, rp)}
                    >
                      <ProductMockupCover product={rp} height={176} />
                      <div style={{ padding: 18, display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF7096', letterSpacing: '0.1em', marginBottom: 6 }}>
                          {(rp.category || '').toUpperCase()}
                        </span>
                        <h3 style={{ margin: '0 0 6px', fontSize: '1.08rem', color: '#fff' }}>{rp.name}</h3>
                        <p style={{ margin: '0 0 12px', color: '#92929B', fontSize: '0.82rem', lineHeight: 1.5, flex: 1 }}>
                          {rp.shortDescription || rp.subtitle || rp.description?.slice(0, 95)}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <strong style={{ color: '#fff', fontSize: '1.05rem' }}>{rpPrice.main}</strong>
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F' }}>
                            VIEW DETAILS →
                          </span>
                        </div>
                      </div>
                    </ArchitecturalCard>
                  );
                })}
              </div>
            </div>
          );
        })()}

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

      {/* Purchase & Custom Quotation Modal */}
      <ProductEnquiryModal
        open={enquiryOpen}
        product={product}
        selectedPackage={selectedPkg?.id || ''}
        initialMode={modalInitialMode}
        user={user}
        showToast={showToast}
        onSelectPackage={(pk) => {
          if (pk?.id) setSelectedPkgId(pk.id);
        }}
        onClose={() => setEnquiryOpen(false)}
        onOpenPortal={() => {
          setEnquiryOpen(false);
          if (onOpenPortal) onOpenPortal();
        }}
        onViewOrder={(ord, token) => {
          setEnquiryOpen(false);
          onNavigate('order-status', `/orders/${encodeURIComponent(ord.id)}${token ? `?token=${encodeURIComponent(token)}` : ''}`);
        }}
      />
    </div>
  );
}
