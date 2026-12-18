import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Filter,
  GitCompareArrows,
  Globe,
  Layers,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Wrench,
  Workflow,
  X,
} from 'lucide-react';
import { api } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

function PrimaryCTA({ children, onClick, style = {}, ...rest }) {
  return (
    <MagneticButton variant="primary" onClick={onClick} style={style} {...rest}>
      {children}
    </MagneticButton>
  );
}

function SecondaryCTA({ children, onClick, style = {}, ...rest }) {
  return (
    <MagneticButton variant="secondary" onClick={onClick} style={style} {...rest}>
      {children}
    </MagneticButton>
  );
}
import { ProductEnquiryModal } from '../ProductEnquiryModal.jsx';
import { CustomEnquiryModal } from '../CustomEnquiryModal.jsx';
import { ProductMockupCover } from '../ProductMockupCover.jsx';
import { formatProductPriceDisplay } from '../../../utils/productPricing.js';

const SoftwareStackScene3D = lazy(() => import('../../three/SoftwareStackScene3D.jsx'));

const CATEGORY_TABS = [
  { id: 'all', label: 'All Products', dbName: '', icon: Layers },
  { id: 'websites', label: 'Websites', dbName: 'Websites & Web Applications', icon: Globe },
  { id: 'mobile', label: 'Mobile Apps', dbName: 'Mobile Applications', icon: Smartphone },
  { id: 'desktop', label: 'Desktop Software', dbName: 'Desktop Software', icon: Monitor },
  { id: 'os', label: 'OS & Embedded', dbName: 'Operating Systems & Embedded Software', icon: Cpu },
  { id: 'automation', label: 'AI Automation', dbName: 'AI & Business Automation', icon: Workflow },
  { id: 'llm', label: 'LLM & AI', dbName: 'LLM & AI Products', icon: Bot },
  { id: 'saas', label: 'SaaS Platforms', dbName: 'SaaS Platforms', icon: Database },
  { id: 'enterprise', label: 'Enterprise Systems', dbName: 'Enterprise Software & APIs', icon: Server },
];

const VALUE_PILLARS = [
  {
    id: 'architecture',
    code: '01 // ARCHITECTURE',
    title: 'Custom-Engineered Architecture',
    summary: 'Every codebase is architected cleanly around your exact business logic, permissions, and integrations—never forced into bloated templates.',
    deliverables: [
      'Modular frontend + API service boundaries designed for clean ownership',
      'Database schemas modeled around real operational entities and audit logs',
      'Clean documentation and structured codebase ready for internal handoff',
    ],
    specNote: 'SYSTEM DESIGN: MODULAR CLEAN ARCHITECTURE',
  },
  {
    id: 'stack',
    code: '02 // TECH STACK',
    title: 'Modern Technology Stack',
    summary: 'Built with proven, long-lived frameworks across web, native mobile, AI pipelines, and relational or document data stores.',
    deliverables: [
      'React, Next.js, Node.js, TypeScript, Python & Native Android/iOS runtimes',
      'REST / WebSocket APIs, Redis caching, and structured validation layers',
      'Real LLM tool-calling, RAG pipelines, and WhatsApp / webhook automation',
    ],
    specNote: 'RUNTIME: REACT • NODE • PYTHON • CLOUD NATIVE',
  },
  {
    id: 'scalability',
    code: '03 // INFRASTRUCTURE',
    title: 'Scalable Infrastructure',
    summary: 'Engineered to stay fast on day one and expand effortlessly as user traffic, data volume, and team seats grow.',
    deliverables: [
      'Indexed database queries, pagination, and zero-bottleneck asset delivery',
      'Containerized deployments, CDN media routing, and automated health checks',
      'Horizontal API scaling without rewriting core product workflows',
    ],
    specNote: 'PERFORMANCE: INDEXED QUERIES & CDN PIPELINES',
  },
  {
    id: 'security',
    code: '04 // SECURITY',
    title: 'Security-First Engineering',
    summary: 'Role-based access controls, strict server-side input sanitization, and encrypted secret management come standard from sprint one.',
    deliverables: [
      'Role-scoped authentication & protected admin/client API routes',
      'Rate limiting, CORS hardening, CSP headers, and sanitized uploads',
      'Separated staging and production credential boundaries',
    ],
    specNote: 'COMPLIANCE: RBAC • INPUT VALIDATION • TLS',
  },
  {
    id: 'support',
    code: '05 // LIFECYCLE',
    title: 'Maintenance & Reliability',
    summary: 'Production software needs active stewardship—clear monitoring, dependency updates, and rapid SLA-backed iterations post-launch.',
    deliverables: [
      'Error telemetry, automated backups, and uptime verification',
      'Post-launch feature sprints tied directly to real customer feedback',
      'Transparent maintenance retainers with direct engineering communication',
    ],
    specNote: 'OPERATIONS: TELEMETRY • BACKUPS • SLA UPDATES',
  },
  {
    id: 'delivery',
    code: '06 // EXECUTION',
    title: 'Transparent Project Delivery',
    summary: 'Track requirements, scope milestones, quotations, and deliverables directly inside your Assets Weber Client Portal.',
    deliverables: [
      'Unique project enquiry ID linked directly to our engineering team',
      'Milestone previews on real staging URLs before final production rollout',
      'Clear GST-compliant commercial breakdown with zero hidden lock-in',
    ],
    specNote: 'WORKFLOW: PORTAL TRACKING • STAGING PREVIEWS',
  },
];

function matchPriceBand(product, band) {
  if (band === 'all') return true;
  const p = product.pricing || {};
  if (band === 'custom') return p.type === 'custom_quote' || !Number(p.currentPrice);
  const price = Number(p.currentPrice) || 0;
  if (!price) return false;
  if (band === 'under_25k') return price < 25000;
  if (band === '25k_75k') return price >= 25000 && price <= 75000;
  if (band === '75k_plus') return price > 75000;
  return true;
}

export function SoftwareDivisionPage({
  products = [],
  user = null,
  onNavigate,
  onOpenProduct,
  onOpenPortal,
}) {
  const [liveProducts, setLiveProducts] = useState(null);
  const [liveCategories, setLiveCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [pricingModelFilter, setPricingModelFilter] = useState('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');

  const [enquiryTarget, setEnquiryTarget] = useState(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [packageProductId, setPackageProductId] = useState('');
  const [activePillarId, setActivePillarId] = useState(VALUE_PILLARS[0].id);
  const [showStickyCustomBtn, setShowStickyCustomBtn] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getProductsByDivision('software').catch(() => null),
      api.getProductCategories('software').catch(() => ({ categories: [] })),
    ]).then(([prodRes, catRes]) => {
      if (!active) return;
      if (prodRes?.products) setLiveProducts(prodRes.products);
      if (catRes?.categories) setLiveCategories(catRes.categories);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyCustomBtn(window.scrollY > 460);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const softwareProducts = useMemo(() => {
    const src = Array.isArray(liveProducts) ? liveProducts : products;
    return src.filter((p) => {
      const div = (p.division || 'software').toLowerCase();
      const status = p.publishStatus || (p.published === false ? 'draft' : 'published');
      return div === 'software' && status === 'published' && p.showInMarketplace !== false;
    });
  }, [liveProducts, products]);

  const maxEnquiryCount = useMemo(
    () => softwareProducts.reduce((acc, p) => Math.max(acc, Number(p.enquiryCount) || 0), 0),
    [softwareProducts]
  );

  // Merge standard icon tabs with any extra admin-created categories dynamically
  const categoryTabs = useMemo(() => {
    const knownDb = new Set(CATEGORY_TABS.map((t) => t.dbName).filter(Boolean));
    const extra = liveCategories
      .filter((c) => c.status === 'active' && !knownDb.has(c.name))
      .map((c) => ({
        id: c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        label: c.name,
        dbName: c.name,
        icon: Code2,
      }));
    return [...CATEGORY_TABS, ...extra].map((tab) => {
      const count = !tab.dbName
        ? softwareProducts.length
        : softwareProducts.filter(
            (p) => (p.category || '').toLowerCase() === tab.dbName.toLowerCase()
          ).length;
      return { ...tab, count };
    });
  }, [liveCategories, softwareProducts]);

  const featuredProducts = useMemo(
    () => softwareProducts.filter((p) => Boolean(p.featured)),
    [softwareProducts]
  );

  const productsWithPackages = useMemo(
    () =>
      softwareProducts.filter((p) => {
        const pkgs = Array.isArray(p.pricing?.packages) ? p.pricing.packages : p.plans;
        return Array.isArray(pkgs) && pkgs.length >= 2;
      }),
    [softwareProducts]
  );

  const activePackageProduct = useMemo(() => {
    if (!productsWithPackages.length) return null;
    return (
      productsWithPackages.find((p) => p.id === packageProductId) || productsWithPackages[0]
    );
  }, [productsWithPackages, packageProductId]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeTabObj = categoryTabs.find((t) => t.id === selectedTab);

    let list = softwareProducts.filter((p) => {
      if (activeTabObj?.dbName) {
        if ((p.category || '').toLowerCase() !== activeTabObj.dbName.toLowerCase()) {
          return false;
        }
      }
      if (featuredOnly && !p.featured) return false;
      if (pricingModelFilter !== 'all') {
        const pType = p.pricing?.type || 'starting_from';
        if (pType !== pricingModelFilter) return false;
      }
      if (!matchPriceBand(p, priceRange)) return false;

      if (!q) return true;
      const haystack = [
        p.name,
        p.subtitle,
        p.category,
        p.shortDescription,
        p.description,
        ...(Array.isArray(p.features) ? p.features : []),
        ...(Array.isArray(p.technologies) ? p.technologies : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === 'price_asc') {
      list = [...list].sort(
        (a, b) => (Number(a.pricing?.currentPrice) || 9e9) - (Number(b.pricing?.currentPrice) || 9e9)
      );
    } else if (sortBy === 'price_desc') {
      list = [...list].sort(
        (a, b) => (Number(b.pricing?.currentPrice) || -1) - (Number(a.pricing?.currentPrice) || -1)
      );
    } else if (sortBy === 'newest') {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    } else if (sortBy === 'popular' && maxEnquiryCount > 0) {
      list = [...list].sort(
        (a, b) =>
          (Number(b.enquiryCount) || 0) - (Number(a.enquiryCount) || 0) ||
          (a.displayOrder ?? 99) - (b.displayOrder ?? 99)
      );
    } else {
      list = [...list].sort(
        (a, b) =>
          (Number(Boolean(b.featured)) - Number(Boolean(a.featured))) ||
          (a.displayOrder ?? 99) - (b.displayOrder ?? 99)
      );
    }
    return list;
  }, [
    softwareProducts,
    categoryTabs,
    selectedTab,
    featuredOnly,
    pricingModelFilter,
    priceRange,
    searchQuery,
    sortBy,
    maxEnquiryCount,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedTab !== 'all' ||
    priceRange !== 'all' ||
    pricingModelFilter !== 'all' ||
    featuredOnly ||
    sortBy !== 'recommended';

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedTab('all');
    setPriceRange('all');
    setPricingModelFilter('all');
    setFeaturedOnly(false);
    setSortBy('recommended');
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedProducts = useMemo(
    () => softwareProducts.filter((p) => compareIds.includes(p.id)),
    [softwareProducts, compareIds]
  );

  const openDetail = (item) => {
    if (onOpenProduct) onOpenProduct(item);
    else onNavigate('product-detail', `/products/${item.slug || item.id}`, item);
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePillar = VALUE_PILLARS.find((v) => v.id === activePillarId) || VALUE_PILLARS[0];
  const heroSolutionsBadge =
    softwareProducts.length >= 20
      ? '20+ DIGITAL SOLUTIONS'
      : `${softwareProducts.length} VERIFIED SOLUTIONS`;

  return (
    <div style={{ background: 'var(--aw-bg-deep)', color: '#fff', minHeight: '100vh' }}>
      {/* Sticky Compact + CUSTOM PROJECT Button when scrolling catalogue */}
      {showStickyCustomBtn && (
        <button
          type="button"
          onClick={() => setCustomModalOpen(true)}
          aria-label="Open Custom Software Project Enquiry"
          style={{
            position: 'fixed',
            top: 86,
            right: 20,
            zIndex: 65,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '10px 16px',
            borderRadius: 6,
            border: '1px solid rgba(255, 23, 79, 0.72)',
            background: 'rgba(12, 12, 18, 0.92)',
            backdropFilter: 'blur(12px)',
            color: '#FFFFFF',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.72rem',
            letterSpacing: '0.1em',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(0,0,0,0.55), 0 0 18px rgba(255,23,79,0.22)',
          }}
        >
          <Plus size={14} color="#FF174F" />
          CUSTOM PROJECT
        </button>
      )}

      {/* ── 01. CINEMATIC NON-OVERLAPPING MARKETPLACE HERO ── */}
      <section
        id="software-hero"
        style={{
          position: 'relative',
          paddingTop: 'clamp(108px, 12vh, 134px)',
          paddingBottom: 'clamp(44px, 5vh, 64px)',
          overflow: 'hidden',
          background:
            'radial-gradient(ellipse 75% 55% at 72% 45%, rgba(52, 120, 246, 0.08) 0%, rgba(255, 23, 79, 0.04) 45%, transparent 72%)',
        }}
      >
        <div className="aw-container" style={{ maxWidth: 1360 }}>
          {/* Hero Top Bar with Prominent Upper-Right + CUSTOM PROJECT Button */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 'clamp(22px, 3vw, 34px)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <TechnicalTag tone="red">ASSETS WEBER / DIGITAL ENGINEERING MARKETPLACE</TechnicalTag>
              {softwareProducts.length > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '4px 10px',
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: 'rgba(255,255,255,0.03)',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.66rem',
                    letterSpacing: '0.1em',
                    color: '#D4D4DC',
                  }}
                >
                  <span className="aw-status-dot" />
                  {heroSolutionsBadge}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid rgba(255, 23, 79, 0.65)',
                background: 'rgba(255, 23, 79, 0.14)',
                color: '#FFFFFF',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.74rem',
                letterSpacing: '0.12em',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} color="#FF174F" />
              CUSTOM PROJECT
            </button>
          </div>

          {/* Balanced 2-Column Stage: Left Copy & CTAs, Right 3D Engineering Model */}
          <div className="aw-marketplace-hero-grid">
            <div>
              <h1
                className="aw-display-title"
                style={{
                  fontSize: 'clamp(2.85rem, 5.2vw, 4.9rem)',
                  lineHeight: 0.93,
                  margin: '0 0 18px',
                }}
              >
                SOFTWARE THAT{' '}
                <span style={{ color: '#FF174F' }}>MOVES BUSINESS FORWARD.</span>
              </h1>
              <p
                style={{
                  margin: '0 0 28px',
                  fontSize: 'clamp(0.98rem, 1.15vw, 1.08rem)',
                  lineHeight: 1.65,
                  color: '#B4B4BE',
                  maxWidth: 530,
                }}
              >
                Discover powerful digital products, intelligent automation and custom-engineered
                software solutions built for ambitious businesses.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
                <PrimaryCTA onClick={() => scrollToSection('software-marketplace')}>
                  EXPLORE PRODUCTS <ArrowRight size={15} />
                </PrimaryCTA>
                <SecondaryCTA onClick={() => setCustomModalOpen(true)}>
                  BUILD A CUSTOM PROJECT
                </SecondaryCTA>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 18,
                  paddingTop: 18,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.09em',
                  color: '#92929B',
                }}
              >
                <span>INR TRANSPARENT STARTING PRICING</span>
                <span>•</span>
                <span>BUILT-TO-ORDER OWNERSHIP</span>
                {productsWithPackages.length > 0 && (
                  <>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => scrollToSection('package-comparison')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#FF7096',
                        fontFamily: 'inherit',
                        fontSize: 'inherit',
                        letterSpacing: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      COMPARE PACKAGES ↓
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Dedicated Interactive 3D Engineering Stage (Retained Model, Centered & Framed) */}
            <div className="aw-marketplace-3d-stage">
              <Suspense fallback={null}>
                <SoftwareStackScene3D alignRight={false} />
              </Suspense>

              {/* Restrained Technical Frame Annotation */}
              <div
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 16,
                  pointerEvents: 'none',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.64rem',
                  letterSpacing: '0.12em',
                  color: 'rgba(212, 212, 220, 0.72)',
                }}
              >
                SYSTEM STACK // FULL-SCALE ENGINEERING STAGE
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 02. FEATURED SOLUTIONS SPOTLIGHT (ADMIN-CONTROLLED) ── */}
      {featuredProducts.length > 0 && (
        <section id="featured-solutions" className="aw-section" style={{ paddingBottom: 'clamp(30px, 3vw, 48px)' }}>
          <div className="aw-container" style={{ maxWidth: 1360 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: 14,
                marginBottom: 24,
              }}
            >
              <div>
                <TechnicalTag tone="red">CURATED FLAGSHIPS</TechnicalTag>
                <h2 className="aw-section-title" style={{ marginBottom: 6 }}>
                  FEATURED <span style={{ color: '#FF174F' }}>SOLUTIONS.</span>
                </h2>
                <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem' }}>
                  Highlighted platforms and digital builds configured dynamically from the Assets Weber catalogue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('software-marketplace')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'none',
                  border: 'none',
                  color: '#FF7096',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.1em',
                  cursor: 'pointer',
                }}
              >
                VIEW ALL {softwareProducts.length} SOLUTIONS <ArrowRight size={14} />
              </button>
            </div>

            <div className="aw-featured-grid">
              {featuredProducts.slice(0, 4).map((item) => {
                const priceInfo = formatProductPriceDisplay(item);
                const features = Array.isArray(item.features) ? item.features.slice(0, 4) : [];
                const pkgCount = Array.isArray(item.pricing?.packages)
                  ? item.pricing.packages.length
                  : Array.isArray(item.plans)
                    ? item.plans.length
                    : 0;

                return (
                  <ArchitecturalCard
                    key={`feat-${item.id}`}
                    className="aw-mkt-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      borderColor: 'rgba(255, 23, 79, 0.28)',
                    }}
                  >
                    <div onClick={() => openDetail(item)} style={{ cursor: 'pointer' }}>
                      <ProductMockupCover product={item} height={240} />
                    </div>

                    <div style={{ padding: '22px 24px 24px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.67rem', color: '#FF7096', letterSpacing: '0.11em' }}>
                          {(item.category || 'SOFTWARE').toUpperCase()}
                        </span>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: 4,
                            background: 'rgba(255, 23, 79, 0.14)',
                            border: '1px solid rgba(255, 23, 79, 0.36)',
                            color: '#FFFFFF',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.62rem',
                            letterSpacing: '0.1em',
                          }}
                        >
                          FEATURED
                        </span>
                      </div>

                      <h3 style={{ margin: '0 0 6px', fontSize: '1.38rem', fontWeight: 700, color: '#fff' }}>
                        {item.name}
                      </h3>
                      <p style={{ margin: '0 0 16px', color: '#B4B4BE', fontSize: '0.9rem', lineHeight: 1.6 }}>
                        {item.shortDescription || item.subtitle || item.description?.slice(0, 140)}
                      </p>

                      {features.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px 14px', marginBottom: 18 }}>
                          {features.map((f, i) => (
                            <div key={i} style={{ display: 'flex', gap: 7, alignItems: 'flex-start', fontSize: '0.82rem', color: '#D4D4DC' }}>
                              <Check size={14} color="#FF174F" style={{ flexShrink: 0, marginTop: 2 }} />
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: 16,
                          borderTop: '1px solid rgba(255,255,255,0.08)',
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 14,
                        }}
                      >
                        <div>
                          <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', letterSpacing: '0.09em' }}>
                            {priceInfo.label.toUpperCase()} {pkgCount > 0 ? `• ${pkgCount} TIERS` : ''}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                            <strong style={{ fontSize: '1.42rem', color: '#fff' }}>{priceInfo.main}</strong>
                            {priceInfo.compareAt && (
                              <span style={{ fontSize: '0.84rem', color: '#72727D', textDecoration: 'line-through' }}>
                                {priceInfo.compareAt}
                              </span>
                            )}
                            <span style={{ fontSize: '0.76rem', color: '#92929B' }}>{priceInfo.cycle}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          <SecondaryCTA onClick={() => openDetail(item)} style={{ padding: '9px 14px', fontSize: '0.78rem' }}>
                            View Details
                          </SecondaryCTA>
                          <PrimaryCTA onClick={() => setEnquiryTarget({ product: item, pkg: '' })} style={{ padding: '9px 16px', fontSize: '0.78rem' }}>
                            {item.enquiryButtonLabel || 'Get This Product'} <ArrowUpRight size={14} />
                          </PrimaryCTA>
                        </div>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 03. COMPLETE SOFTWARE MARKETPLACE DISCOVERY ── */}
      <section id="software-marketplace" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1360 }}>
          {/* Marketplace Header & Count */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: 16,
              marginBottom: 22,
            }}
          >
            <div>
              <TechnicalTag>CATALOGUE DIRECTORY</TechnicalTag>
              <h2 className="aw-section-title" style={{ marginBottom: 6 }}>
                SOFTWARE <span style={{ color: '#FF174F' }}>MARKETPLACE.</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem' }}>
                Browse digital products engineered by Assets Weber.
              </p>
            </div>
            <div
              style={{
                padding: '9px 14px',
                borderRadius: 6,
                background: '#0B0B10',
                border: '1px solid rgba(255,255,255,0.09)',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.1em',
                color: '#D4D4DC',
              }}
            >
              SHOWING <strong style={{ color: '#FF174F' }}>{filteredProducts.length}</strong> OF {softwareProducts.length} PUBLISHED SOLUTIONS
            </div>
          </div>

          {/* Search Bar + Filter / Sort Toolbar */}
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              background: '#0B0B10',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              marginBottom: 26,
            }}
          >
            {/* Row A: Large Search + Sort + Filters */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '2 1 300px' }}>
                <Search size={17} color="#FF174F" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What are you looking to build?"
                  aria-label="Search software products by name, category, feature, or technology"
                  style={{
                    width: '100%',
                    padding: '12px 38px 12px 42px',
                    borderRadius: 7,
                    background: '#050507',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#fff',
                    fontSize: '0.94rem',
                    boxSizing: 'border-box',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#92929B',
                      cursor: 'pointer',
                      padding: 4,
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Price Range Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#050507', padding: '0 12px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', flex: '1 1 170px' }}>
                <Filter size={13} color="#92929B" />
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  aria-label="Filter by price range"
                  style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', padding: '11px 0', fontSize: '0.84rem', outline: 'none' }}
                >
                  <option value="all" style={{ background: '#0B0B10' }}>All Budgets</option>
                  <option value="under_25k" style={{ background: '#0B0B10' }}>Under ₹25,000</option>
                  <option value="25k_75k" style={{ background: '#0B0B10' }}>₹25,000 – ₹75,000</option>
                  <option value="75k_plus" style={{ background: '#0B0B10' }}>Above ₹75,000</option>
                  <option value="custom" style={{ background: '#0B0B10' }}>Custom Quote</option>
                </select>
              </div>

              {/* Pricing Model Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#050507', padding: '0 12px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', flex: '1 1 165px' }}>
                <SlidersHorizontal size={13} color="#92929B" />
                <select
                  value={pricingModelFilter}
                  onChange={(e) => setPricingModelFilter(e.target.value)}
                  aria-label="Filter by pricing model"
                  style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', padding: '11px 0', fontSize: '0.84rem', outline: 'none' }}
                >
                  <option value="all" style={{ background: '#0B0B10' }}>All Pricing Models</option>
                  <option value="starting_from" style={{ background: '#0B0B10' }}>Starting From</option>
                  <option value="fixed" style={{ background: '#0B0B10' }}>Fixed Price</option>
                  <option value="custom_quote" style={{ background: '#0B0B10' }}>Custom Quote</option>
                </select>
              </div>

              {/* Sort Selector */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                style={{
                  flex: '1 1 170px',
                  padding: '11px 12px',
                  borderRadius: 7,
                  background: '#050507',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#fff',
                  fontSize: '0.84rem',
                }}
              >
                <option value="recommended" style={{ background: '#0B0B10' }}>Sort: Recommended</option>
                <option value="price_asc" style={{ background: '#0B0B10' }}>Price: Low to High</option>
                <option value="price_desc" style={{ background: '#0B0B10' }}>Price: High to Low</option>
                <option value="newest" style={{ background: '#0B0B10' }}>Sort: Newest</option>
                {maxEnquiryCount > 0 && (
                  <option value="popular" style={{ background: '#0B0B10' }}>Sort: Most Popular</option>
                )}
              </select>

              {/* Featured Toggle */}
              <button
                type="button"
                onClick={() => setFeaturedOnly((f) => !f)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 14px',
                  borderRadius: 7,
                  border: featuredOnly ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                  background: featuredOnly ? 'rgba(255,23,79,0.16)' : '#050507',
                  color: featuredOnly ? '#fff' : '#B4B4BE',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={13} color={featuredOnly ? '#FF174F' : '#92929B'} />
                Featured Only
              </button>
            </div>

            {/* Row B: Horizontally Scrollable Icon Category Tabs */}
            <div className="aw-cat-rail" role="tablist" aria-label="Software product categories">
              {categoryTabs.map((tab) => {
                const Icon = tab.icon;
                const active = selectedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTab(tab.id)}
                    style={{
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '8px 13px',
                      borderRadius: 6,
                      border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.09)',
                      background: active ? 'rgba(255, 23, 79, 0.16)' : '#050507',
                      color: active ? '#fff' : '#B4B4BE',
                      fontSize: '0.78rem',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Icon size={14} color={active ? '#FF174F' : '#92929B'} />
                    <span>{tab.label}</span>
                    <span
                      style={{
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.68rem',
                        color: active ? '#FF7096' : '#72727D',
                      }}
                    >
                      ({tab.count})
                    </span>
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  style={{
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,255,255,0.14)',
                    background: 'transparent',
                    color: '#FF7096',
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={13} /> Reset
                </button>
              )}
            </div>
          </div>

          {/* Floating Multi-Product Compare Drawer Bar */}
          {compareIds.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 8,
                background: 'rgba(255, 23, 79, 0.08)',
                border: '1px solid rgba(255, 23, 79, 0.35)',
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <GitCompareArrows size={16} color="#FF174F" />
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                  Selected to compare ({compareIds.length}/3):
                </span>
                {comparedProducts.map((cp) => (
                  <span
                    key={cp.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 4,
                      background: '#0A0A0F',
                      border: '1px solid rgba(255,255,255,0.14)',
                      fontSize: '0.78rem',
                    }}
                  >
                    {cp.name}
                    <button
                      type="button"
                      onClick={() => toggleCompare(cp.id)}
                      aria-label={`Remove ${cp.name} from comparison`}
                      style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <SecondaryCTA onClick={() => setCompareIds([])} style={{ padding: '7px 12px', fontSize: '0.76rem' }}>
                  Clear
                </SecondaryCTA>
                <PrimaryCTA onClick={() => setCompareOpen(true)} style={{ padding: '7px 14px', fontSize: '0.76rem' }}>
                  Compare Side by Side
                </PrimaryCTA>
              </div>
            </div>
          )}

          {/* Product Grid (Desktop 3 / Tablet 2 / Mobile 1) */}
          {filteredProducts.length > 0 ? (
            <div className="aw-marketplace-grid">
              {filteredProducts.map((item) => {
                const priceInfo = formatProductPriceDisplay(item);
                const features = Array.isArray(item.features) ? item.features.slice(0, 3) : [];
                const pkgCount = Array.isArray(item.pricing?.packages)
                  ? item.pricing.packages.length
                  : Array.isArray(item.plans)
                    ? item.plans.length
                    : 0;
                const isCompared = compareIds.includes(item.id);

                return (
                  <ArchitecturalCard
                    key={item.id}
                    className="aw-mkt-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      borderColor: item.featured ? 'rgba(255, 23, 79, 0.34)' : 'rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    {/* Visual Mockup / Cover Area (Zero colliding badges/titles inside cover) */}
                    <div onClick={() => openDetail(item)} style={{ cursor: 'pointer' }}>
                      <ProductMockupCover product={item} height={206} />
                    </div>

                    {/* Clean Card Body */}
                    <div style={{ padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      {/* Clean Single Category & Badges Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span
                          style={{
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.64rem',
                            color: '#FF7096',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.category || 'Software Product'}
                        </span>
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                          {item.featured && (
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: 4,
                                background: 'rgba(255,23,79,0.14)',
                                border: '1px solid rgba(255,23,79,0.34)',
                                color: '#fff',
                                fontFamily: 'var(--aw-font-mono)',
                                fontSize: '0.6rem',
                                letterSpacing: '0.08em',
                              }}
                            >
                              FEATURED
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleCompare(item.id)}
                            style={{
                              padding: '2px 7px',
                              borderRadius: 4,
                              border: isCompared ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.12)',
                              background: isCompared ? 'rgba(255,23,79,0.18)' : 'transparent',
                              color: isCompared ? '#fff' : '#92929B',
                              fontFamily: 'var(--aw-font-mono)',
                              fontSize: '0.62rem',
                              cursor: 'pointer',
                            }}
                          >
                            {isCompared ? '✓ Added' : '+ Compare'}
                          </button>
                        </div>
                      </div>

                      <h3 style={{ margin: '0 0 6px', fontSize: '1.16rem', fontWeight: 700, color: '#fff' }}>
                        {item.name}
                      </h3>

                      <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#92929B', lineHeight: 1.55 }}>
                        {item.shortDescription || item.subtitle || item.description?.slice(0, 115)}
                      </p>

                      {/* INR Pricing Strip */}
                      <div
                        style={{
                          padding: '11px 13px',
                          borderRadius: 7,
                          background: '#07070A',
                          border: '1px solid rgba(255,255,255,0.06)',
                          marginBottom: 14,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#92929B', letterSpacing: '0.1em' }}>
                            {priceInfo.label.toUpperCase()}
                          </span>
                          {pkgCount > 0 && (
                            <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.62rem', color: '#FF7096' }}>
                              {pkgCount} TIERS AVAILABLE
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '1.35rem', color: '#fff', fontWeight: 700 }}>
                            {priceInfo.main}
                          </strong>
                          {priceInfo.compareAt && (
                            <span style={{ fontSize: '0.82rem', color: '#72727D', textDecoration: 'line-through' }}>
                              {priceInfo.compareAt}
                            </span>
                          )}
                          <span style={{ fontSize: '0.74rem', color: '#92929B' }}>{priceInfo.cycle}</span>
                        </div>
                      </div>

                      {/* Feature Highlights */}
                      {features.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                          {features.map((f, i) => (
                            <div key={i} style={{ display: 'flex', gap: 7, alignItems: 'flex-start', fontSize: '0.8rem', color: '#D4D4DC' }}>
                              <Check size={13} color="#FF174F" style={{ flexShrink: 0, marginTop: 3 }} />
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Card CTAs */}
                      <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)', gap: 8, paddingTop: 10 }}>
                        <SecondaryCTA onClick={() => openDetail(item)} style={{ justifyContent: 'center', padding: '10px 8px', fontSize: '0.72rem', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>
                          View Details
                        </SecondaryCTA>
                        <PrimaryCTA onClick={() => setEnquiryTarget({ product: item, pkg: '' })} style={{ justifyContent: 'center', padding: '10px 8px', fontSize: '0.72rem', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>
                          {item.enquiryButtonLabel || 'Get This Product'} <ArrowUpRight size={13} />
                        </PrimaryCTA>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard style={{ padding: 48, textAlign: 'center' }}>
              <Wrench size={26} color="#FF174F" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: '0 0 8px', color: '#fff' }}>No matching software products</h3>
              <p style={{ margin: '0 auto 20px', maxWidth: 500, color: '#92929B', fontSize: '0.9rem' }}>
                {softwareProducts.length === 0
                  ? 'No published software products are live yet, or you can request a completely custom build below.'
                  : 'Try adjusting your search query, price range, or category filter—or scope a custom build with our engineers.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
                {hasActiveFilters && (
                  <SecondaryCTA onClick={resetAllFilters}>
                    Show All Solutions
                  </SecondaryCTA>
                )}
                <PrimaryCTA onClick={() => setCustomModalOpen(true)}>
                  Request Custom Software Quote <ArrowRight size={15} />
                </PrimaryCTA>
              </div>
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* ── 04. INTERACTIVE PACKAGE TIER COMPARISON (FROM REAL DB PACKAGES) ── */}
      {activePackageProduct && (
        <section id="package-comparison" className="aw-section">
          <div className="aw-container" style={{ maxWidth: 1360 }}>
            <div style={{ marginBottom: 22 }}>
              <TechnicalTag tone="red">TIER MATRIX // DB-SYNCHRONIZED</TechnicalTag>
              <h2 className="aw-section-title" style={{ marginBottom: 8 }}>
                COMPARE <span style={{ color: '#FF174F' }}>PACKAGES.</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem', maxWidth: 660 }}>
                Switch between solutions to compare Basic, Professional, and Enterprise tiers side by side—directly mapped from our engineering catalogue.
              </p>
            </div>

            {/* Product Selector Rail for Package Comparison */}
            <div className="aw-cat-rail" style={{ marginBottom: 22 }}>
              {productsWithPackages.map((p) => {
                const active = p.id === activePackageProduct.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPackageProductId(p.id)}
                    style={{
                      flexShrink: 0,
                      padding: '8px 14px',
                      borderRadius: 6,
                      border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                      background: active ? 'rgba(255,23,79,0.15)' : '#0B0B10',
                      color: active ? '#fff' : '#92929B',
                      fontSize: '0.8rem',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 18,
              }}
            >
              {(Array.isArray(activePackageProduct.pricing?.packages)
                ? activePackageProduct.pricing.packages
                : activePackageProduct.plans || []
              ).map((pkg, idx) => {
                const isMidTier = idx === 1;
                return (
                  <ArchitecturalCard
                    key={`${activePackageProduct.id}-${pkg.name}-${idx}`}
                    style={{
                      padding: 24,
                      display: 'flex',
                      flexDirection: 'column',
                      borderColor: isMidTier ? 'rgba(255, 23, 79, 0.45)' : 'rgba(255, 255, 255, 0.09)',
                      background: isMidTier ? 'linear-gradient(180deg, rgba(255,23,79,0.06) 0%, #0A0A0F 100%)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: isMidTier ? '#FF174F' : '#92929B', letterSpacing: '0.12em' }}>
                        TIER 0{idx + 1} // {activePackageProduct.name.toUpperCase()}
                      </span>
                      {isMidTier && (
                        <span style={{ padding: '2px 8px', borderRadius: 4, background: '#FF174F', color: '#fff', fontFamily: 'var(--aw-font-mono)', fontSize: '0.6rem', fontWeight: 700 }}>
                          POPULAR SCOPE
                        </span>
                      )}
                    </div>

                    <h3 style={{ margin: '0 0 4px', fontSize: '1.25rem', color: '#fff' }}>{pkg.name}</h3>
                    <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#fff', marginBottom: 10 }}>
                      {pkg.price || 'Custom Quote'}
                    </div>
                    {pkg.description && (
                      <p style={{ margin: '0 0 16px', color: '#92929B', fontSize: '0.86rem', lineHeight: 1.55 }}>
                        {pkg.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20, flex: 1 }}>
                      {(pkg.features || []).map((feat, fi) => (
                        <div key={fi} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.84rem', color: '#D4D4DC' }}>
                          <Check size={14} color="#FF174F" style={{ flexShrink: 0, marginTop: 3 }} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>

                    <PrimaryCTA
                      onClick={() => setEnquiryTarget({ product: activePackageProduct, pkg: pkg.name })}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      Select {pkg.name} Tier <ArrowRight size={14} />
                    </PrimaryCTA>
                  </ArchitecturalCard>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 05. MARKETPLACE VALUE SECTION (ARCHITECTURAL SPEC INSPECTOR — NO BORING 6-CARD GRID) ── */}
      <section id="engineering-value" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1360 }}>
          <div style={{ marginBottom: 26 }}>
            <TechnicalTag tone="red">ENGINEERING DISCIPLINE</TechnicalTag>
            <h2 className="aw-section-title" style={{ marginBottom: 8 }}>
              NOT JUST SOFTWARE.{' '}
              <span style={{ color: '#FF174F' }}>ENGINEERED SOLUTIONS.</span>
            </h2>
            <p style={{ margin: 0, color: '#92929B', fontSize: '0.96rem', maxWidth: 640 }}>
              Every digital product we ship is architected for ownership, clean performance, and long-term business leverage.
            </p>
          </div>

          <div className="aw-value-split">
            {/* Interactive Pillar Selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {VALUE_PILLARS.map((pillar) => {
                const selected = pillar.id === activePillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillarId(pillar.id)}
                    style={{
                      textAlign: 'left',
                      padding: '15px 18px',
                      borderRadius: 8,
                      border: selected ? '1px solid rgba(255, 23, 79, 0.55)' : '1px solid rgba(255, 255, 255, 0.08)',
                      background: selected ? 'rgba(255, 23, 79, 0.1)' : '#0B0B10',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: selected ? '#FF7096' : '#72727D', letterSpacing: '0.1em' }}>
                        {pillar.code}
                      </div>
                      <div style={{ fontSize: '1.02rem', fontWeight: 600, marginTop: 3 }}>{pillar.title}</div>
                    </div>
                    <ArrowRight size={15} color={selected ? '#FF174F' : '#72727D'} />
                  </button>
                );
              })}
            </div>

            {/* Active Pillar Architectural Specification Panel */}
            <ArchitecturalCard
              style={{
                padding: 'clamp(22px, 3vw, 34px)',
                borderColor: 'rgba(255, 23, 79, 0.28)',
                background: 'linear-gradient(155deg, #0E0E14 0%, #07070A 100%)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F', letterSpacing: '0.12em' }}>
                  {activePillar.code}
                </span>
                <ShieldCheck size={18} color="#FF174F" />
              </div>

              <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--aw-font-display)', fontSize: 'clamp(1.7rem, 2.8vw, 2.3rem)', letterSpacing: '0.02em', color: '#fff' }}>
                {activePillar.title.toUpperCase()}
              </h3>
              <p style={{ margin: '0 0 22px', color: '#B4B4BE', fontSize: '0.96rem', lineHeight: 1.65 }}>
                {activePillar.summary}
              </p>

              <div style={{ padding: '16px 18px', borderRadius: 8, background: '#060609', border: '1px solid rgba(255,255,255,0.07)', marginBottom: 22 }}>
                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', letterSpacing: '0.1em', marginBottom: 12 }}>
                  INCLUDED ENGINEERING STANDARDS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activePillar.deliverables.map((d, i) => (
                    <div key={i} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: '0.88rem', color: '#E4E4EC' }}>
                      <Check size={15} color="#FF174F" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#92929B', letterSpacing: '0.1em' }}>
                  {activePillar.specNote}
                </span>
                <SecondaryCTA onClick={() => setCustomModalOpen(true)} style={{ padding: '9px 15px', fontSize: '0.8rem' }}>
                  Scope With Our Team <ArrowUpRight size={14} />
                </SecondaryCTA>
              </div>
            </ArchitecturalCard>
          </div>
        </div>
      </section>

      {/* ── 06. STRONG FINAL CUSTOM PROJECT CTA ── */}
      <section className="aw-section" style={{ paddingBottom: 'clamp(64px, 8vh, 104px)' }}>
        <div className="aw-container" style={{ maxWidth: 1120 }}>
          <ArchitecturalCard
            style={{
              padding: 'clamp(28px, 5vw, 56px)',
              textAlign: 'center',
              borderColor: 'rgba(255, 23, 79, 0.34)',
              background:
                'radial-gradient(circle at 50% 0%, rgba(255, 23, 79, 0.14) 0%, #09090E 65%)',
            }}
          >
            <TechnicalTag tone="red">CUSTOM SOFTWARE ENGINEERING</TechnicalTag>
            <h2
              className="aw-display-title"
              style={{
                fontSize: 'clamp(2.2rem, 4.4vw, 3.8rem)',
                margin: '14px auto 12px',
                maxWidth: 820,
              }}
            >
              HAVE AN IDEA THAT{' '}
              <span style={{ color: '#FF174F' }}>DOESN&apos;T EXIST YET?</span>
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: 620, color: '#B4B4BE', fontSize: '0.98rem', lineHeight: 1.65 }}>
              Share your workflows, automation requirements, AI product vision, or enterprise platform
              scope. Our team reviews every enquiry directly with a tailored quotation inside your portal.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12 }}>
              <PrimaryCTA onClick={() => setCustomModalOpen(true)}>
                BUILD A CUSTOM PROJECT <ArrowRight size={15} />
              </PrimaryCTA>
              <SecondaryCTA onClick={() => scrollToSection('software-marketplace')}>
                EXPLORE OUR SOLUTIONS
              </SecondaryCTA>
            </div>
          </ArchitecturalCard>
        </div>
      </section>

      {/* Multi-Product Compare Modal */}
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
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompareOpen(false);
          }}
        >
          <div style={{ width: '100%', maxWidth: 1020, background: '#08080C', border: '1px solid rgba(255,23,79,0.34)', borderRadius: 10, padding: 24, overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ margin: 0, color: '#fff', fontFamily: 'var(--aw-font-display)', fontSize: '1.7rem' }}>
                COMPARE SOFTWARE SOLUTIONS
              </h3>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                aria-label="Close comparison"
                style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 7, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${comparedProducts.length}, minmax(240px, 1fr))`, gap: 16 }}>
              {comparedProducts.map((cp) => {
                const pInfo = formatProductPriceDisplay(cp);
                return (
                  <div key={cp.id} style={{ padding: 18, borderRadius: 8, background: '#0E0E14', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.65rem', color: '#FF7096' }}>
                      {(cp.category || '').toUpperCase()}
                    </div>
                    <h4 style={{ margin: 0, color: '#fff', fontSize: '1.15rem' }}>{cp.name}</h4>
                    <div>
                      <strong style={{ fontSize: '1.35rem', color: '#fff' }}>{pInfo.main}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#92929B' }}>{pInfo.label} • {pInfo.cycle}</div>
                    </div>
                    {cp.timeline && (
                      <div style={{ fontSize: '0.78rem', color: '#D4D4DC' }}>
                        <strong>Timeline:</strong> {cp.timeline}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      {(cp.features || []).slice(0, 6).map((f, i) => (
                        <div key={i} style={{ display: 'flex', gap: 6, fontSize: '0.78rem', color: '#B4B4BE' }}>
                          <Check size={12} color="#FF174F" style={{ marginTop: 3, flexShrink: 0 }} />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <SecondaryCTA onClick={() => { setCompareOpen(false); openDetail(cp); }} style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: '0.76rem' }}>
                        Details <ExternalLink size={12} />
                      </SecondaryCTA>
                      <PrimaryCTA onClick={() => { setCompareOpen(false); setEnquiryTarget({ product: cp, pkg: '' }); }} style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: '0.76rem' }}>
                        Enquire
                      </PrimaryCTA>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Purchase & Custom Quotation Modal */}
      {enquiryTarget?.product && (
        <ProductEnquiryModal
          open={true}
          product={enquiryTarget.product}
          selectedPackage={enquiryTarget.pkg || ''}
          user={user}
          onClose={() => setEnquiryTarget(null)}
          onOpenPortal={onOpenPortal}
          onViewOrder={(ord, token) => {
            setEnquiryTarget(null);
            if (onNavigate) {
              onNavigate('order-status', `/orders/${encodeURIComponent(ord.id)}${token ? `?token=${encodeURIComponent(token)}` : ''}`);
            }
          }}
        />
      )}

      {/* Custom Software Project Modal */}
      {customModalOpen && (
        <CustomEnquiryModal
          open={true}
          initialDivision="software"
          user={user}
          onClose={() => setCustomModalOpen(false)}
          onOpenPortal={onOpenPortal}
        />
      )}
    </div>
  );
}
