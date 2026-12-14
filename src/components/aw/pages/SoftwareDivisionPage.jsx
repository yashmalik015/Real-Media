import { lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, Code2, Cpu, Search, Layers, ExternalLink, CheckCircle2,
  Scale, X, Sparkles, SlidersHorizontal,
} from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';
import { CustomEnquiryForm } from '../CustomEnquiryModal.jsx';
import { ProductEnquiryModal } from '../ProductEnquiryModal.jsx';
import { formatProductPriceDisplay } from '../../../utils/productPricing.js';

const SoftwareStackScene3D = lazy(() => import('../../three/SoftwareStackScene3D.jsx'));

const FALLBACK_CATEGORIES = [
  'Websites & Web Applications',
  'Mobile Applications',
  'Desktop Software',
  'Operating Systems & Embedded Software',
  'AI & Business Automation',
  'LLM & AI Products',
  'SaaS Platforms',
  'Enterprise Software & APIs',
];

export function SoftwareDivisionPage({
  products = [],
  workItems = [],
  user = null,
  onNavigate,
  onOpenProduct,
  onOpenPortal,
}) {
  const [liveProducts, setLiveProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingCatalogue, setLoadingCatalogue] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('order'); // 'order' | 'price-asc' | 'price-desc' | 'newest'

  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [enquiryPackage, setEnquiryPackage] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCatalogue = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.getProductsByDivision('software'),
          api.getProductCategories('software'),
        ]);
        if (!active) return;
        setLiveProducts(Array.isArray(prodRes?.products) ? prodRes.products : []);
        setCategories(Array.isArray(catRes?.categories) ? catRes.categories : []);
      } catch {
        // fallback cleanly to props if passed
      } finally {
        if (active) setLoadingCatalogue(false);
      }
    };
    loadCatalogue();

    const onRefresh = () => loadCatalogue();
    window.addEventListener('products:changed', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('products:changed', onRefresh);
    };
  }, []);

  const softwareProducts = useMemo(() => {
    const source = liveProducts.length > 0
      ? liveProducts
      : (products || []).filter((p) => (p.division || 'software') === 'software' && p.publishStatus !== 'draft' && p.publishStatus !== 'archived' && p.published !== false);
    return source;
  }, [liveProducts, products]);

  const categoryList = useMemo(() => {
    if (categories.length > 0) return categories.map((c) => c.name);
    return FALLBACK_CATEGORIES;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = softwareProducts.filter((p) => {
      if (categoryFilter !== 'all' && (p.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.subtitle || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });

    const priceNum = (item) => Number(item.pricing?.currentPrice ?? (String(item.price || '').replace(/[^0-9.]/g, '') || 99999999));

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return priceNum(a) - priceNum(b);
      if (sortBy === 'price-desc') return priceNum(b) - priceNum(a);
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0);
    });
  }, [softwareProducts, categoryFilter, searchQuery, sortBy]);

  const comparedProducts = useMemo(
    () => softwareProducts.filter((p) => compareIds.includes(p.id)),
    [softwareProducts, compareIds]
  );

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const softwareWork = (workItems || []).filter((w) =>
    /web|app|saas|ai|software|automation/i.test(w.category || '')
  ).slice(0, 3);

  const scrollToCatalogue = () => {
    document.getElementById('software-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };
  const scrollToQuote = () => {
    document.getElementById('custom-software-quote')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Hero Section */}
      <ScrollShowcaseShell
        id="software-tech-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="SOFTWARE PRODUCTS / DIGITAL ENGINEERING"
        introTitle="DIGITAL PRODUCTS. ENGINEERED TO SCALE."
        introAccentWord="ENGINEERED TO SCALE."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 64% 60% at 52% 48%, rgba(52,120,246,0.1) 0%, rgba(0,213,255,0.06) 40%, transparent 74%)"
        SceneComponent={SoftwareStackScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">SOFTWARE PRODUCTS / DIGITAL ENGINEERING</TechnicalTag>
        <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.5rem)', lineHeight: 0.94 }}>
          DIGITAL PRODUCTS.<br />
          <span style={{ color: '#FF174F' }}>ENGINEERED TO SCALE.</span>
        </h1>
        <p className="aw-section-body">
          Explore our software solutions, digital platforms and intelligent systems, engineered to
          solve real business problems.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton variant="primary" onClick={scrollToCatalogue}>
            <span>EXPLORE SOFTWARE CATALOGUE</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton variant="secondary" onClick={scrollToQuote}>
            <Sparkles size={14} />
            <span>CUSTOM QUOTATION</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Database-Driven Software Products & Pricing Catalogue (Replaces Generic Engineering Scope) */}
      <section id="software-catalog" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1260 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 18, marginBottom: 22 }}>
            <div>
              <TechnicalTag tone="red">SOFTWARE PRODUCTS &amp; PRICING CATALOGUE</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 6 }}>
                CUSTOM-DEVELOPED SOFTWARE <span style={{ color: '#FF174F' }}>SOLUTIONS</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.92rem', maxWidth: 720, lineHeight: 1.6 }}>
                Each solution listed below represents a custom-engineered service starting scope tailored to your workflows, brand, and infrastructure—not off-the-shelf pre-built software.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '10px 16px',
                    borderRadius: 6,
                    border: '1px solid #FF174F',
                    background: 'rgba(255,23,79,0.16)',
                    color: '#fff',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  <Scale size={14} /> Compare ({compareIds.length}/3)
                </button>
              )}
              <button
                type="button"
                onClick={scrollToQuote}
                className="aw-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
              >
                <Code2 size={14} /> Need Custom Scope?
              </button>
            </div>
          </div>

          {/* Filter, Search & Sort Controls */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              padding: '14px 16px',
              borderRadius: 8,
              background: '#0A0A0E',
              border: '1px solid rgba(255,255,255,0.08)',
              marginBottom: 18,
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
              <Search size={15} color="#92929B" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products (e.g. AW Commerce, AI, SaaS...)"
                aria-label="Search software products"
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: '#050507',
                  color: '#fff',
                  fontSize: '0.86rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <SlidersHorizontal size={14} color="#92929B" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                style={{
                  padding: '9px 12px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: '#050507',
                  color: '#fff',
                  fontSize: '0.82rem',
                }}
              >
                <option value="order">Recommended Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest Added</option>
              </select>
            </div>
          </div>

          {/* 8 Category Navigation Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: categoryFilter === 'all' ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                background: categoryFilter === 'all' ? 'rgba(255,23,79,0.16)' : '#0B0B10',
                color: categoryFilter === 'all' ? '#fff' : '#92929B',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.7rem',
                letterSpacing: '0.06em',
                cursor: 'pointer',
              }}
            >
              All Solutions ({softwareProducts.length})
            </button>
            {categoryList.map((catName) => {
              const active = categoryFilter.toLowerCase() === catName.toLowerCase();
              const count = softwareProducts.filter(
                (p) => (p.category || '').toLowerCase() === catName.toLowerCase()
              ).length;
              return (
                <button
                  key={catName}
                  type="button"
                  onClick={() => setCategoryFilter(catName)}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 6,
                    border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                    background: active ? 'rgba(255,23,79,0.16)' : '#0B0B10',
                    color: active ? '#fff' : '#92929B',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.68rem',
                    letterSpacing: '0.05em',
                    cursor: 'pointer',
                  }}
                >
                  {catName} ({count})
                </button>
              );
            })}
          </div>

          {/* Catalogue Loading / Grid / Empty States */}
          {loadingCatalogue && softwareProducts.length === 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 20 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  style={{
                    height: 360,
                    borderRadius: 8,
                    background: '#0B0B10',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(335px, 1fr))', gap: 20 }}>
              {filteredProducts.map((item) => {
                const thumb = item.thumbnailUrl || item.thumbnail || item.logo;
                const priceInfo = formatProductPriceDisplay(item);
                const features = Array.isArray(item.features) ? item.features.slice(0, 4) : [];
                const pkgCount = Array.isArray(item.pricing?.packages)
                  ? item.pricing.packages.length
                  : Array.isArray(item.plans)
                    ? item.plans.length
                    : 0;
                const isCompared = compareIds.includes(item.id);

                return (
                  <ArchitecturalCard
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      borderColor: item.featured ? 'rgba(255, 23, 79, 0.34)' : 'rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    {/* Thumbnail / Technical Header */}
                    <div
                      onClick={() => onOpenProduct ? onOpenProduct(item) : onNavigate('product-detail', `/products/${item.slug || item.id}`, item)}
                      style={{
                        aspectRatio: '16 / 9',
                        background: '#09090E',
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                        position: 'relative',
                        overflow: 'hidden',
                        cursor: 'pointer',
                      }}
                    >
                      {thumb ? (
                        <img
                          src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                          alt={item.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            height: '100%',
                            padding: 20,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            background: 'linear-gradient(145deg, #0D0D13 0%, #07070A 100%)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F', letterSpacing: '0.14em' }}>
                              AW // {(item.slug || item.id).toUpperCase().slice(0, 18)}
                            </span>
                            <Cpu size={16} color="rgba(255,255,255,0.28)" />
                          </div>
                          <div>
                            <div style={{ fontFamily: 'var(--aw-font-display)', fontSize: '1.9rem', letterSpacing: '0.06em', color: '#FFFFFF', lineHeight: 1 }}>
                              {item.name}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#92929B', marginTop: 4 }}>
                              {item.subtitle || item.category}
                            </div>
                          </div>
                        </div>
                      )}

                      <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', gap: 8, pointerEvents: 'none' }}>
                        <TechnicalTag tone="red">{item.category || 'Software'}</TechnicalTag>
                        {item.featured && (
                          <span
                            style={{
                              padding: '4px 8px',
                              borderRadius: 4,
                              background: 'rgba(10,10,14,0.86)',
                              border: '1px solid rgba(255,23,79,0.45)',
                              color: '#FFFFFF',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.62rem',
                            }}
                          >
                            FEATURED
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Body */}
                    <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#FFFFFF', fontWeight: 700 }}>{item.name}</h3>
                          <button
                            type="button"
                            onClick={() => toggleCompare(item.id)}
                            title="Add to package comparison"
                            style={{
                              padding: '4px 8px',
                              borderRadius: 4,
                              border: isCompared ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.12)',
                              background: isCompared ? 'rgba(255,23,79,0.16)' : 'transparent',
                              color: isCompared ? '#fff' : '#92929B',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.62rem',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            {isCompared ? '✓ Compare' : '+ Compare'}
                          </button>
                        </div>
                        <p style={{ margin: '8px 0 0', color: '#B4B4BE', fontSize: '0.88rem', lineHeight: 1.55 }}>
                          {(item.shortDescription || item.description || '').slice(0, 145)}
                          {(item.shortDescription || item.description || '').length > 145 ? '...' : ''}
                        </p>
                      </div>

                      {/* Pricing Box */}
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: 6,
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.63rem', color: '#92929B', letterSpacing: '0.1em' }}>
                            {priceInfo.label.toUpperCase()}
                          </span>
                          {pkgCount > 0 && (
                            <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.63rem', color: '#FF174F' }}>
                              {pkgCount} TIERS AVAILABLE
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '1.5rem', fontWeight: 700, color: '#FFFFFF' }}>{priceInfo.main}</span>
                          {priceInfo.compareAt && (
                            <span style={{ fontSize: '0.9rem', color: '#787882', textDecoration: 'line-through' }}>
                              {priceInfo.compareAt}
                            </span>
                          )}
                          {priceInfo.cycle && (
                            <span style={{ fontSize: '0.74rem', color: '#92929B' }}>{priceInfo.cycle}</span>
                          )}
                        </div>
                        {priceInfo.gst && (
                          <div style={{ fontSize: '0.7rem', color: '#787882', marginTop: 3 }}>
                            {priceInfo.gst} • Custom-developed to order
                          </div>
                        )}
                      </div>

                      {/* Top Feature Highlights */}
                      {features.length > 0 && (
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}>
                          {features.map((feat, idx) => (
                            <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: '#D4D4DC', fontSize: '0.82rem', lineHeight: 1.45 }}>
                              <CheckCircle2 size={14} color="#FF174F" style={{ marginTop: 2, flexShrink: 0 }} />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Dual Actions: View Details & Get This Product */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                        <button
                          type="button"
                          onClick={() => onOpenProduct ? onOpenProduct(item) : onNavigate('product-detail', `/products/${item.slug || item.id}`, item)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: '1px solid rgba(255,255,255,0.16)',
                            background: 'transparent',
                            color: '#FFFFFF',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.7rem',
                            letterSpacing: '0.07em',
                            cursor: 'pointer',
                          }}
                        >
                          VIEW DETAILS
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEnquiryPackage('');
                            setEnquiryProduct(item);
                          }}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#FF174F',
                            color: '#FFFFFF',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            letterSpacing: '0.07em',
                            cursor: 'pointer',
                          }}
                        >
                          {(item.enquiryButtonLabel || 'Get This Product').toUpperCase()}
                        </button>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard style={{ padding: '44px 28px', textAlign: 'center' }}>
              <Layers size={34} color="#FF174F" style={{ margin: '0 auto 12px', opacity: 0.78 }} />
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 8 }}>
                {categoryFilter === 'all' ? 'CATALOGUE SEARCH' : categoryFilter.toUpperCase()}
              </div>
              <h3 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: '1.45rem' }}>
                {searchQuery
                  ? `No Solutions Match "${searchQuery}"`
                  : `Custom ${categoryFilter === 'all' ? 'Software' : categoryFilter} Builds`}
              </h3>
              <p style={{ margin: '0 auto 20px', maxWidth: 560, color: '#92929B', fontSize: '0.92rem', lineHeight: 1.65 }}>
                We engineer bespoke solutions in {categoryFilter === 'all' ? 'all 8 software categories' : categoryFilter}. Submit your exact requirements below for an engineered scope and quotation.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                {categoryFilter !== 'all' || searchQuery ? (
                  <MagneticButton
                    variant="secondary"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                  >
                    <span>RESET FILTERS</span>
                  </MagneticButton>
                ) : null}
                <MagneticButton variant="primary" onClick={scrollToQuote}>
                  <span>REQUEST CUSTOM BRIEF</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              </div>
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* Related Selected Work (if any exist in Work DB) */}
      {softwareWork.length > 0 && (
        <section className="aw-section" style={{ paddingTop: 10 }}>
          <div className="aw-container" style={{ maxWidth: 1260 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <TechnicalTag>DEPLOYED BUILDS</TechnicalTag>
                <h2 className="aw-display-title" style={{ marginTop: 8, marginBottom: 0, fontSize: '1.9rem' }}>
                  RECENT SOFTWARE WORK
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('work', '/work')}
                className="aw-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                Full Work Portfolio <ExternalLink size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 18 }}>
              {softwareWork.map((w) => (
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

      {/* Custom Software Project Quotation Section */}
      <section id="custom-software-quote" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 960 }}>
          <ArchitecturalCard style={{ padding: 'clamp(22px, 4vw, 38px)', borderColor: 'rgba(255, 23, 79, 0.28)' }}>
            <div style={{ marginBottom: 24 }}>
              <TechnicalTag tone="red">BESPOKE SOFTWARE QUOTATION</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 8 }}>
                NEED SOMETHING <span style={{ color: '#FF174F' }}>FULLY CUSTOM?</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.65 }}>
                Tell us what you are building—custom enterprise platforms, AI agents, LLM integrations, mobile apps, or hardware-coupled operating systems.
              </p>
            </div>
            <CustomEnquiryForm
              initialDivision="software"
              lockDivision={true}
              user={user}
              onOpenPortal={onOpenPortal}
            />
          </ArchitecturalCard>
        </div>
      </section>

      {/* Package / Solution Comparison Modal */}
      {compareOpen && comparedProducts.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare Software Solutions"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(4,4,7,0.88)',
            backdropFilter: 'blur(10px)',
            display: 'grid',
            placeItems: 'center',
            padding: 18,
            overflowY: 'auto',
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setCompareOpen(false); }}
        >
          <div style={{ width: '100%', maxWidth: 980, background: '#08080C', border: '1px solid rgba(255,23,79,0.34)', borderRadius: 10, padding: 24, overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ margin: 0, color: '#fff', fontFamily: 'var(--aw-font-display)', fontSize: '1.7rem' }}>
                COMPARE SOFTWARE SOLUTIONS
              </h3>
              <button type="button" onClick={() => setCompareOpen(false)} style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 7, cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${comparedProducts.length}, minmax(230px, 1fr))`, gap: 16 }}>
              {comparedProducts.map((cp) => {
                const pInfo = formatProductPriceDisplay(cp);
                return (
                  <div key={cp.id} style={{ padding: 18, borderRadius: 8, background: '#0E0E14', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#FF174F' }}>{cp.category}</div>
                      <h4 style={{ margin: '4px 0', color: '#fff', fontSize: '1.18rem' }}>{cp.name}</h4>
                      <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>{pInfo.main}</div>
                      {cp.timeline && <div style={{ fontSize: '0.76rem', color: '#92929B', marginTop: 4 }}>Timeline: {cp.timeline}</div>}
                    </div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      {(cp.features || []).slice(0, 5).map((f, idx) => (
                        <li key={idx} style={{ fontSize: '0.8rem', color: '#D4D4DC', display: 'flex', gap: 6 }}>
                          <CheckCircle2 size={13} color="#FF174F" style={{ marginTop: 2, flexShrink: 0 }} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        setCompareOpen(false);
                        setEnquiryProduct(cp);
                      }}
                      style={{ padding: '9px 12px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      Get {cp.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pre-Populated Product Enquiry Modal */}
      <ProductEnquiryModal
        open={Boolean(enquiryProduct)}
        product={enquiryProduct}
        selectedPackage={enquiryPackage}
        user={user}
        onClose={() => setEnquiryProduct(null)}
        onOpenPortal={() => {
          setEnquiryProduct(null);
          if (onOpenPortal) onOpenPortal();
        }}
      />
    </div>
  );
}
