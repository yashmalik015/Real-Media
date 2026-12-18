import React, { useEffect, useRef, useState, useCallback, useMemo, Component } from "react";
import { styles } from "./styles/globalStyles.js";
import { COMPANY_NAME, LOGO_URL, PUBLIC_SERVICES, SERVICE_OPTIONS } from "./data/siteData.js";
import { Hero, Footer, Toast, ProcessSection } from "./components/index.jsx";
import { signInWithGoogle, handleGoogleRedirectResult, logoutFirebase } from "./firebase.js";
import { api, mediaUrl, getToken, setToken, isGoogleDriveUrl, getGoogleDriveThumbnailUrl } from "./api.js";

import { OSBootLoader } from "./components/futuristic/OSBootLoader.jsx";
import { FuturisticCursor } from "./components/futuristic/FuturisticCursor.jsx";
import { FuturisticBackground } from "./components/futuristic/FuturisticBackground.jsx";
import { FuturisticNavbar } from "./components/futuristic/FuturisticNavbar.jsx";
import { FlagshipHero } from "./components/aw/FlagshipHero.jsx";
import { GPUArchitectureSection } from "./components/aw/GPUArchitectureSection.jsx";
import { TechSolutionsSection } from "./components/aw/TechSolutionsSection.jsx";
import { AIEngineeringSection } from "./components/aw/AIEngineeringSection.jsx";
import { SoftwareProductsSection } from "./components/aw/SoftwareProductsSection.jsx";
import { CreativeTechnologySection } from "./components/aw/CreativeTechnologySection.jsx";
import { AcademyShowcaseSection } from "./components/aw/AcademyShowcaseSection.jsx";
import { CodeToAppShowcase } from "./components/aw/CodeToAppShowcase.jsx";
import { FinalCTASection } from "./components/aw/FinalCTASection.jsx";
import { SolutionsPage } from "./components/aw/pages/SolutionsPage.jsx";
import { ProductsPage } from "./components/aw/pages/ProductsPage.jsx";
import { ProductDetailPage } from "./components/aw/pages/ProductDetailPage.jsx";
import { SoftwareDivisionPage } from "./components/aw/pages/SoftwareDivisionPage.jsx";
import { HardwareDivisionPage } from "./components/aw/pages/HardwareDivisionPage.jsx";
import { CreativeDivisionPage } from "./components/aw/pages/CreativeDivisionPage.jsx";
import { CreativeWorkspacePage } from "./components/aw/pages/CreativeWorkspacePage.jsx";
import { WorkPage } from "./components/aw/pages/WorkPage.jsx";
import { StudentProfilePage } from "./components/aw/pages/StudentProfilePage.jsx";
import { CustomEnquiryModal } from "./components/aw/CustomEnquiryModal.jsx";
import { AcademyPage } from "./components/aw/pages/AcademyPage.jsx";
import { AboutPage } from "./components/aw/pages/AboutPage.jsx";
import { ContactPage } from "./components/aw/pages/ContactPage.jsx";
import { DivisionPage } from "./components/aw/pages/DivisionPage.jsx";
import { divisionByPageKey } from "./data/divisions.js";
import { LOGIN_PATH, normalizePageKey, pageKeyForPath, pageKeyForQuery, pathForPageKey } from "./routes.js";
import { HolographicServices } from "./components/futuristic/HolographicServices.jsx";
import { FuturisticPipeline } from "./components/futuristic/FuturisticPipeline.jsx";
import { HolographicTestimonials } from "./components/futuristic/HolographicTestimonials.jsx";
import { FuturisticPricing } from "./components/futuristic/FuturisticPricing.jsx";
import { CommandCenterContact } from "./components/futuristic/CommandCenterContact.jsx";
import { FuturisticFooter } from "./components/futuristic/FuturisticFooter.jsx";
import { TeamDashboard } from "./components/dashboard/TeamDashboard.jsx";
import { ClientPortal } from "./components/ClientPortal.jsx";
import GlobalErrorBoundary from "./components/ErrorBoundary.jsx";
import NotFound from "./components/NotFound.jsx";
import { FuturisticVideoPlayer } from "./components/ui/FuturisticVideoPlayer.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { useCart } from "./utils/commerceHelpers.js";
import { CartDrawer } from "./components/aw/CartDrawer.jsx";
import { OrderStatusPage } from "./components/aw/OrderStatusView.jsx";
import { ProductEnquiryModal } from "./components/aw/ProductEnquiryModal.jsx";

// ── Error Boundary ──────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("UI Error Caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '80px 24px', textAlign: 'center', maxWidth: 640, margin: '0 auto', color: '#fff' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>⚠️</div>
          <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2.2rem', color: '#ff2d55' }}>
            {this.props.fallbackTitle || 'UNEXPECTED VIEW ERROR'}
          </h3>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.92rem', margin: '12px 0 24px', lineHeight: 1.6 }}>
            {this.state.error?.message || 'An error occurred while rendering this module. Click below to recover.'}
          </p>
          <button
            className="btn-primary"
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
          >
            Reload Module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

const serviceSlug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// ── Nav ──────────────────────────────────────────────────────────────────────
function NavButton({ active, children, onClick }) {
  return <button className={`nav-link ${active ? "active" : ""}`} onClick={onClick}>{children}</button>;
}

// ── Section header ────────────────────────────────────────────────────────────
function SectionHeader({ label, title, sub }) {
  return (
    <>
      <div className="section-label">{label}</div>
      <h2 className="section-title">{title}</h2>
      {sub && <p className="section-sub">{sub}</p>}
    </>
  );
}

// ── Skeleton loader ───────────────────────────────────────────────────────────
function Skeleton({ h = 120, radius = 16 }) {
  return (
    <div style={{
      height: h, borderRadius: radius,
      background: "linear-gradient(90deg,rgba(255,255,255,.04) 25%,rgba(255,255,255,.08) 50%,rgba(255,255,255,.04) 75%)",
      backgroundSize: "200% 100%",
      animation: "skeletonShimmer 1.6s infinite",
    }} />
  );
}

// ── Empty state card ──────────────────────────────────────────────────────────
function EmptyState({ icon, title, sub, action, onAction }) {
  return (
    <div style={{
      textAlign: "center", padding: "64px 24px",
      border: "1px dashed rgba(255,255,255,.12)", borderRadius: 24,
      color: "var(--muted)", gridColumn: "1/-1",
    }}>
      <div style={{ fontSize: "3rem", marginBottom: 16 }}>{icon}</div>
      <div style={{ fontWeight: 600, fontSize: "1.1rem", marginBottom: 8, color: "rgba(255,255,255,.7)" }}>{title}</div>
      {sub && <div style={{ fontSize: ".88rem", lineHeight: 1.7, marginBottom: action ? 24 : 0 }}>{sub}</div>}
      {action && <button className="btn-primary" style={{ marginTop: 8 }} onClick={onAction}>{action}</button>}
    </div>
  );
}

// ── Service grid ──────────────────────────────────────────────────────────────
function ServiceGrid({ onPick }) {
  return (
    <section className="section" id="services">
      <div className="section-inner">
        <SectionHeader
          label="OUR SERVICES"
          title="Agency Operations and Learning"
          sub="Premium execution across video, web, apps, marketing, design, VFX, and games."
        />
        <div className="services-grid">
          {PUBLIC_SERVICES.map((s) => (
            <button className="svc-card" key={s.title} onClick={() => onPick(s.title)}>
              <div className="svc-icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              <span className="svc-arrow">→</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Service detail ────────────────────────────────────────────────────────────
function ServiceDetail({ title, onBack, onSelectPlan, portfolio, loading, pricingData = [], skillsData = [] }) {
  const safeTitle = title || "Video Editing";
  const service = PUBLIC_SERVICES.find((s) => s.title === safeTitle) || skillsData.find((s) => s.title === safeTitle);
  const work = useMemo(() => portfolio.filter((item) => item.service === safeTitle), [portfolio, safeTitle]);

  const [currency, setCurrency] = useState('INR'); // Default to INR
  const EXCHANGE_RATE = 83; // 1 USD = 83 INR

  // Skill.tiers from DB or pricingData
  const plans = useMemo(() => {
    const skillObj = skillsData.find((s) => s.title?.toLowerCase() === safeTitle?.toLowerCase());
    if (skillObj && Array.isArray(skillObj.tiers) && skillObj.tiers.length > 0) {
      return skillObj.tiers.map((t, idx) => ({
        _id: t.id || t._id || `tier_${idx}_${safeTitle}`,
        name: t.name || t.title || `Plan ${idx + 1}`,
        price: typeof t.price === 'number' ? `₹${t.price.toLocaleString('en-IN')}` : (t.price || 'Custom Quote'),
        deliveryTime: t.deliveryTime || t.turnaround || '3-5 days',
        inclusions: Array.isArray(t.inclusions) ? t.inclusions : (typeof t.inclusions === 'string' ? t.inclusions.split(',').map(s => s.trim()).filter(Boolean) : []),
        features: Array.isArray(t.features) ? t.features : (typeof t.features === 'string' ? t.features.split(',').map(s => s.trim()).filter(Boolean) : []),
        highlight: Boolean(t.highlight || t.popular),
        service: safeTitle
      }));
    }

    const dbPlans = pricingData.filter((p) => p.service === safeTitle || p.category === safeTitle);
    if (dbPlans.length > 0) return dbPlans;

    return [];
  }, [pricingData, skillsData, safeTitle]);

  return (
    <section className="section" style={{ paddingTop: 120 }}>
      <div className="section-inner">
        <button className="service-page-back" onClick={onBack}>← Back to Services</button>
        <SectionHeader label={service?.title?.toUpperCase() || safeTitle.toUpperCase()} title={service?.title || safeTitle} sub={service?.desc || ""} />
        <div className="why-grid" style={{ marginTop: 40 }}>
          {(service?.details || [
            "Premium execution tailored to business goals.",
            "Clear communication, milestones, and delivery standards.",
            "Built for long-term scalability and brand consistency.",
          ]).map((d) => (
            <div className="why-card" key={d}><p>{d}</p></div>
          ))}
        </div>

        {/* Pricing Plans — DB driven */}
        <div style={{ marginTop: 72 }}>
          <SectionHeader label="PRICING" title={`${safeTitle} Plans`} sub="Transparent starting points. Every scope is confirmed before production begins." />
          
          {plans.length > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32, marginBottom: 32 }}>
                <div style={{
                  display: 'flex', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 30, padding: 4, position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute', top: 4, bottom: 4, left: currency === 'INR' ? 4 : '50%',
                    width: 'calc(50% - 4px)', backgroundColor: '#ff2d55', borderRadius: 26,
                    transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 0
                  }} />
                  <button
                    onClick={() => setCurrency('INR')}
                    style={{
                      position: 'relative', zIndex: 1, padding: '8px 24px', background: 'none', border: 'none',
                      color: currency === 'INR' ? '#fff' : 'rgba(255,255,255,0.5)', fontFamily: 'monospace',
                      fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'color 0.3s ease'
                    }}
                  >
                    INR (₹)
                  </button>
                  <button
                    onClick={() => setCurrency('USD')}
                    style={{
                      position: 'relative', zIndex: 1, padding: '8px 24px', background: 'none', border: 'none',
                      color: currency === 'USD' ? '#fff' : 'rgba(255,255,255,0.5)', fontFamily: 'monospace',
                      fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'color 0.3s ease'
                    }}
                  >
                    USD ($)
                  </button>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 24,
                marginTop: 36
              }}>
            {plans.map((plan) => {
              const featureList = Array.isArray(plan.features) ? plan.features : String(plan.features || '').split(',').map(f => f.trim()).filter(Boolean);
              const inclusionList = Array.isArray(plan.inclusions) ? plan.inclusions : String(plan.inclusions || '').split(',').map(i => i.trim()).filter(Boolean);
              const rawPrice = Number(String(plan.price).replace(/[^\d]/g, ''));
              const isCustom = !rawPrice || String(plan.price).toLowerCase().includes('custom');
              return (
                <div key={plan._id || plan.id || plan.name} style={{
                  borderRadius: 20,
                  backgroundColor: plan.highlight ? 'rgba(255,45,85,0.08)' : 'rgba(12,12,16,0.82)',
                  border: `1px solid ${plan.highlight ? 'rgba(255,45,85,0.5)' : 'rgba(255,255,255,0.1)'}`,
                  padding: 28,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0,
                  boxShadow: plan.highlight ? '0 0 50px rgba(255,45,85,0.15)' : '0 12px 32px rgba(0,0,0,0.5)',
                  position: 'relative',
                  backdropFilter: 'blur(16px)',
                }}>
                  {plan.highlight && (
                    <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', padding: '4px 18px', borderRadius: 999, background: 'linear-gradient(90deg,#ff2d55,#bd1c3c)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>✦ MOST POPULAR</div>
                  )}
                  <div style={{ fontSize: '0.7rem', color: '#ff2d55', fontFamily: 'monospace', letterSpacing: '0.12em', marginBottom: 6 }}>{safeTitle.toUpperCase()}</div>
                  <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.9rem', color: '#fff', margin: '0 0 12px', letterSpacing: '0.03em' }}>{plan.name}</h3>
                  <div style={{ marginBottom: 20 }}>
                    <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2.8rem', color: plan.highlight ? '#ff2d55' : '#fff' }}>
                      {isCustom ? 'CUSTOM' : currency === 'INR' ? `₹${Number(rawPrice).toLocaleString('en-IN')}` : `$${Math.max(1, Math.round(Number(rawPrice) / EXCHANGE_RATE)).toLocaleString('en-US')}`}
                    </span>
                    {!isCustom && plan.period && <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', marginLeft: 4 }}>{plan.period}</span>}
                  </div>

                  {/* Delivery Time */}
                  {plan.deliveryTime && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, padding: '8px 12px', borderRadius: 10, backgroundColor: 'rgba(255,45,85,0.08)', border: '1px solid rgba(255,45,85,0.2)' }}>
                      <span style={{ fontSize: '0.75rem', color: '#ff2d55', fontFamily: 'monospace' }}>⏱ DELIVERY</span>
                      <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>{plan.deliveryTime}</span>
                    </div>
                  )}

                  {/* Inclusions */}
                  {inclusionList.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.45)', fontFamily: 'monospace', marginBottom: 8, letterSpacing: '0.1em' }}>INCLUDES</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {inclusionList.map((inc, i) => (
                          <span key={i} style={{ padding: '3px 10px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', fontSize: '0.78rem' }}>{inc}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Feature list */}
                  {featureList.length > 0 && (
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                      {featureList.map((f, i) => (
                        <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)' }}>
                          <span style={{ color: '#34c759', marginTop: 1, flexShrink: 0 }}>✓</span> {f}
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    className="pricing-cta"
                    style={{ marginTop: 'auto', width: '100%', padding: '13px', borderRadius: 12, background: plan.highlight ? 'linear-gradient(135deg,#ff2d55,#bd1c3c)' : 'rgba(255,45,85,0.12)', color: plan.highlight ? '#fff' : '#ff2d55', border: plan.highlight ? 'none' : '1px solid rgba(255,45,85,0.3)', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', letterSpacing: '0.05em' }}
                    onClick={() => onSelectPlan(plan, safeTitle)}
                  >
                    {isCustom ? 'Get Custom Quote' : 'Get Started'}
                  </button>
                </div>
              );
            })}
              </div>
            </>
          ) : (
            <div style={{
              margin: '36px auto 0',
              maxWidth: 640,
              padding: '48px 32px',
              borderRadius: 24,
              backgroundColor: 'rgba(12,12,16,0.82)',
              border: '1px dashed rgba(255,45,85,0.3)',
              textAlign: 'center',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 12px 32px rgba(0,0,0,0.5)'
            }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 14 }}>⚡</div>
              <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2rem', color: '#fff', margin: '0 0 10px', letterSpacing: '0.04em' }}>
                CUSTOM SCOPE & DIRECT QUOTE
              </h3>
              <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: 24 }}>
                This discipline is custom-quoted based on your project deliverables, assets, and turnaround requirements. Request a direct brief and consultation with our team.
              </p>
              <button
                className="btn-primary"
                onClick={() => onSelectPlan(null, safeTitle)}
                style={{
                  padding: '13px 32px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg,#ff2d55,#bd1c3c)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer'
                }}
              >
                Request Custom Quote / Start Project
              </button>
            </div>
          )}
        </div>

        {/* Portfolio work */}
        <div style={{ marginTop: 72 }}>
          <SectionHeader label="OUR WORK" title={`Selected ${safeTitle} Work`} sub="Projects are published directly by our team." />
          {loading ? <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginTop: 36 }}><Skeleton h={280} /><Skeleton h={280} /><Skeleton h={280} /></div> : work.length ? <div className="portfolio-grid" style={{ marginTop: 36 }}>{work.map((item) => <PortfolioCard key={item.id} item={item} onStartProject={() => onSelectPlan(null, safeTitle)} />)}</div> : <div style={{ display: "grid", marginTop: 36 }}><EmptyState icon="🎬" title={`No ${safeTitle} projects published yet.`} sub="Check back soon for new work from our team." /></div>}
        </div>
      </div>
    </section>
  );
}

// ── FAQ data per service ───────────────────────────────────────────────────────
const SERVICE_FAQS = {
  "Video Editing": [
    { q: "What formats do you deliver?", a: "We deliver in MP4 (H.264/H.265), MOV, and any format you need for your platform. Resolution from 1080p to 4K." },
    { q: "How do I share raw footage?", a: "Upload a Google Drive / Dropbox link below. Ensure the folder is set to 'Anyone with link can view'." },
    { q: "How many revisions are included?", a: "Revision rounds are specified per package. Additional rounds are available at $500/round." },
    { q: "Do you add subtitles or captions?", a: "Yes — SRT files and burned-in captions are included in Professional and above packages." },
  ],
  "Web Development": [
    { q: "Will the website be mobile responsive?", a: "Absolutely. Every site we build is fully responsive across mobile, tablet, and desktop." },
    { q: "Do you provide hosting?", a: "We can set up and configure hosting for you (additional cost), or deploy to your existing provider." },
    { q: "What CMS do you use?", a: "We build on Next.js, React, or use headless CMS options like Sanity or Contentful based on your needs." },
    { q: "How long does development take?", a: "Landing pages: 5–7 days. Business websites: 2–4 weeks. Custom apps: 4–12 weeks." },
  ],
  "Digital Marketing": [
    { q: "Which platforms do you manage?", a: "Instagram, Facebook, Google Ads, YouTube, LinkedIn, and Twitter/X based on your target audience." },
    { q: "How are results reported?", a: "You get weekly/monthly performance reports with impressions, clicks, conversions, and ROAS." },
    { q: "Do you create ad creatives?", a: "Yes — static and video ad creatives are included with every marketing package." },
    { q: "Can I control the ad budget?", a: "You control ad spend directly in your ad account. Our fee covers strategy and management." },
  ],
  default: [
    { q: "How does the process work?", a: "After payment, our team reviews your requirements, assigns a dedicated specialist, and starts work within 24–48 hours." },
    { q: "What if I need changes after delivery?", a: "Every package includes revision rounds. We work until you're satisfied with the result." },
    { q: "How do I contact my project manager?", a: "Via the Client Portal chat after your order is created. You'll receive login credentials by email." },
    { q: "Is my payment secure?", a: "Payments are processed via Razorpay, India's most trusted payment gateway, with full SSL encryption." },
  ]
};

// ── Package Project Modal (replaces InquiryModal) ──────────────────────────────
function PackageProjectModal({ plan, service, onClose, onOpenPortal, settings, showToast, session, skills = [] }) {
  const isTeam = session?.role === "team";

  // Build unified skills list
  const availableSkills = useMemo(() => {
    let list = Array.isArray(skills) && skills.length > 0 ? skills : [];
    if (list.length === 0) {
      list = PUBLIC_SERVICES.map(s => ({
        id: s.id || s.title,
        title: s.title,
        icon: s.icon || '⚡',
        category: s.category || 'Service',
        desc: s.desc || '',
        tiers: []
      }));
    }
    return list;
  }, [skills]);

  // Skill & Plan State
  const initialSkill = service || plan?.service || availableSkills[0]?.title || 'Video Editing';
  const [activeSkillTitle, setActiveSkillTitle] = useState(initialSkill);
  const activeSkill = availableSkills.find(s => s.title.toLowerCase() === activeSkillTitle.toLowerCase()) || availableSkills[0] || { title: activeSkillTitle, tiers: [] };
  const currentTiers = Array.isArray(activeSkill.tiers) ? activeSkill.tiers : [];
  const [selectedTier, setSelectedTier] = useState(plan || (currentTiers.length > 0 ? currentTiers[0] : null));
  const [isCustomMode, setIsCustomMode] = useState(!plan || plan?.name === 'Custom' || String(plan?.price || '').toLowerCase().includes('custom') || currentTiers.length === 0);

  // Form State
  const [form, setForm] = useState({
    name: isTeam ? "" : (session?.name || ""),
    email: isTeam ? "" : (session?.email || ""),
    phone: isTeam ? "" : (session?.phone || ""),
    company: "",
    skill: initialSkill,
    title: "",
    budget: "",
    driveLink: "",
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const isCustom = isCustomMode || !selectedTier || String(selectedTier?.price || '').toLowerCase().includes('custom') || selectedTier?.name === 'Custom';

  const faqs = SERVICE_FAQS[activeSkillTitle] || SERVICE_FAQS.default;
  const featureList = selectedTier ? (Array.isArray(selectedTier.features) ? selectedTier.features : String(selectedTier.features || '').split(',').map(f => f.trim()).filter(Boolean)) : [];
  const inclusionList = selectedTier ? (Array.isArray(selectedTier.inclusions) ? selectedTier.inclusions : String(selectedTier.inclusions || '').split(',').map(i => i.trim()).filter(Boolean)) : [];
  const rawPrice = selectedTier ? Number(String(selectedTier.price).replace(/[^\d]/g, '')) : 0;
  const isExplicitUsd = String(selectedTier?.price || '').startsWith('$') || (rawPrice < 500 && rawPrice > 0);
  const inrAmount = isCustom ? 0 : (isExplicitUsd ? rawPrice * 83 : rawPrice);
  const priceInPaise = Math.round(inrAmount * 100);

  // Switch skill
  const handleSelectSkill = (skillTitle) => {
    setActiveSkillTitle(skillTitle);
    setForm(prev => ({ ...prev, skill: skillTitle }));
    const targetSkill = availableSkills.find(s => s.title.toLowerCase() === skillTitle.toLowerCase());
    if (targetSkill && Array.isArray(targetSkill.tiers) && targetSkill.tiers.length > 0) {
      if (!isCustomMode) {
        setSelectedTier(targetSkill.tiers.find(t => t.highlight || t.popular) || targetSkill.tiers[0]);
      }
    } else {
      setSelectedTier(null);
      setIsCustomMode(true);
    }
  };

  // Submit Custom Project Brief
  const handleCustomSubmit = async () => {
    if (!form.name || !form.email) { showToast("Please enter your name and email."); return; }
    if (!form.phone) { showToast("Please enter your phone number so our team can contact you."); return; }
    if (!form.description) { showToast("Please provide details or description of your project."); return; }

    setLoading(true);
    try {
      const targetSkill = form.skill || activeSkillTitle || 'General';

      // 1. Create project in backend / database tied to user (or guest email)
      const fd = new FormData();
      fd.append('service', targetSkill);
      fd.append('title', form.title ? `${targetSkill}: ${form.title}` : `Custom ${targetSkill} — ${form.name}`);
      fd.append('description', `${form.description}${form.budget ? `\n\nEstimated Budget: ${form.budget}` : ''}${form.driveLink ? `\nRaw Assets / Drive Link: ${form.driveLink}` : ''}`);
      fd.append('servicePlan', 'Custom');
      fd.append('totalAmount', 0);
      fd.append('name', form.name);
      fd.append('email', form.email);
      fd.append('phone', form.phone);
      fd.append('answers', JSON.stringify({
        name: form.name,
        email: form.email,
        phone: form.phone,
        company: form.company,
        budget: form.budget || 'Custom Quote',
        driveLink: form.driveLink,
        customOrder: true
      }));

      await api.createProject(fd).catch(err => {
        console.warn('[Project Creation Fallback]:', err);
      });

      // 2. Submit Inquiry so team is notified immediately in Request CRM & socket.io
      await api.submitInquiry({
        name: form.name,
        email: form.email,
        phone: form.phone,
        company: form.company,
        service: targetSkill,
        description: `${form.description}${form.budget ? `\nEstimated Budget: ${form.budget}` : ''}${form.driveLink ? `\nDrive Link: ${form.driveLink}` : ''}`,
        budget: form.budget || 'Custom Quote',
        driveLink: form.driveLink,
      }).catch(() => {});

      setPaymentDone(false);
      setDone(true);
      if (showToast) showToast('Custom Project Brief Transmitted! Order logged to Client Portal.');
    } catch (e) {
      showToast(e.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Standard Package Razorpay Payment
  const handleRazorpay = async () => {
    if (!form.name || !form.email) { showToast("Please enter your name and email."); return; }
    if (!form.phone) { showToast("Please enter your phone number."); return; }
    setLoading(true);
    try {
      const keyRes = await api.getPaymentKey().catch(() => ({ key: null }));
      const rzpKey = keyRes?.key || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_TaoMw0lsJ25hzS';
      if (!rzpKey) throw new Error('Payment gateway not configured. Please contact support.');

      const orderRes = await api.createPackageOrder({ amount: priceInPaise, currency: 'INR', receipt: `pkg_${Date.now()}` });

      const launchCheckout = (orderId) => new Promise((resolve, reject) => {
        const options = {
          key: rzpKey,
          amount: priceInPaise,
          currency: 'INR',
          name: 'Assets Weber',
          description: `${form.skill || activeSkillTitle} — ${selectedTier?.name || 'Package'}`,
          order_id: orderId,
          prefill: { name: form.name, email: form.email, contact: form.phone },
          theme: { color: '#ff2d55' },
          modal: {
            backdropclose: false,
            escape: false,
            ondismiss: function () {
              reject(new Error('Payment cancelled by user.'));
            },
          },
          handler: resolve,
        };
        if (!window.Razorpay) { reject(new Error('Razorpay SDK not loaded. Please check your network connection.')); return; }
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (resp) => reject(new Error(resp.error?.description || 'Payment failed. Please try again.')));
        rzp.open();
      });

      const paymentResult = await launchCheckout(orderRes?.order_id || orderRes?.id);

      await api.verifyPackagePayment({
        razorpay_payment_id: paymentResult.razorpay_payment_id,
        razorpay_order_id: paymentResult.razorpay_order_id,
        razorpay_signature: paymentResult.razorpay_signature,
      });

      const fd = new FormData();
      fd.append('service', form.skill || activeSkillTitle || 'General');
      fd.append('title', `${form.skill || activeSkillTitle} — ${selectedTier?.name || 'Package'} — ${form.name}`);
      fd.append('description', `${form.description || 'Package project'}${form.driveLink ? `\n\nRaw files: ${form.driveLink}` : ''}`);
      fd.append('servicePlan', selectedTier?.name || 'Standard');
      fd.append('totalAmount', inrAmount || 0);
      fd.append('answers', JSON.stringify({
        name: form.name, email: form.email, phone: form.phone,
        company: form.company, driveLink: form.driveLink,
        paymentId: paymentResult.razorpay_payment_id,
      }));
      await api.createProject(fd).catch(() => {});

      setPaymentDone(true);
      setDone(true);
    } catch (e) {
      if (e.message && !e.message.toLowerCase().includes('cancelled')) {
        showToast(e.message || 'Payment failed. Please try again.');
      } else if (e.message) {
        showToast('Payment window closed.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Ensure Razorpay script is loaded
  useEffect(() => {
    if (!window.Razorpay && !isCustom) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, [isCustom]);

  if (done) {
    return (
      <div className="msf-backdrop">
        <div className="msf-modal" style={{ textAlign: 'center', maxWidth: 580 }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>{paymentDone ? '🎉' : '📋'}</div>
          <h2 className="bn" style={{ fontSize: '2.2rem', marginBottom: 12 }}>
            {paymentDone ? 'Payment Successful!' : 'Custom Project Brief Received!'}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.75, marginBottom: 20 }}>
            {paymentDone
              ? `Thank you, ${form.name}! Your project has been initialized and is active in your Client Portal. Our team will begin production within 24 hours.`
              : `Thank you, ${form.name}! Your custom order has been logged into the system and is now listed under "My Orders" in your Client Portal.`
            }
          </p>

          {!paymentDone && (
            <div style={{
              textAlign: 'left',
              backgroundColor: 'rgba(255,45,85,0.06)',
              border: '1px solid rgba(255,45,85,0.25)',
              borderRadius: 14,
              padding: '16px 20px',
              marginBottom: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}>
              <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#ff2d55', letterSpacing: '0.12em', fontWeight: 700 }}>
                NEXT STEPS TO PRODUCTION:
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)' }}>
                <span style={{ color: '#ff2d55', fontWeight: 700 }}>1.</span>
                <span><strong>Direct Consultation:</strong> Our production team will contact you via <strong>phone call ({form.phone})</strong> and <strong>website DM</strong> to review specs and deliverables.</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)' }}>
                <span style={{ color: '#ff2d55', fontWeight: 700 }}>2.</span>
                <span><strong>Quote Assignment:</strong> The team will set and update your tailored order price in your portal.</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)' }}>
                <span style={{ color: '#ff2d55', fontWeight: 700 }}>3.</span>
                <span><strong>Secure Checkout:</strong> Pay the updated quote directly on your Client Portal via Razorpay to commence production.</span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {onOpenPortal && (
              <button
                className="btn-primary"
                onClick={onOpenPortal}
                style={{ flex: 1, minWidth: 200, padding: '12px 24px', background: 'linear-gradient(135deg,#ff2d55,#bd1c3c)' }}
              >
                🚀 Go to Client Portal & View Order
              </button>
            )}
            <a className="btn-ghost" href={`https://wa.me/${(settings?.whatsappNumber || '+919416085060').replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={{ flex: 1, minWidth: 160, textAlign: 'center' }}>
              💬 Chat on WhatsApp
            </a>
          </div>
          <button className="service-page-back" style={{ marginTop: 20 }} onClick={onClose}>Close ✕</button>
        </div>
      </div>
    );
  }

  return (
    <div className="msf-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="msf-modal" style={{ maxWidth: 760, maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#ff2d55', fontFamily: 'monospace', letterSpacing: '0.14em', marginBottom: 4 }}>
              ASSETS WEBER // FUI OS 2045 // PROJECT INITIATION MATRIX
            </div>
            <h2 className="bn" style={{ fontSize: '2rem', margin: 0 }}>
              START A PROJECT
            </h2>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.84rem', marginTop: 4 }}>
              Choose a discipline and standard package, or select <strong>Custom Project</strong> for tailored scope, budget, and direct quote.
            </div>
          </div>
          <button onClick={onClose} className="service-page-back">✕</button>
        </div>

        {/* 1. Skill Disciplines Selector */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', letterSpacing: '0.1em', marginBottom: 8 }}>
            TARGET SKILL / DISCIPLINE:
          </div>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, scrollbarWidth: 'thin' }}>
            {availableSkills.map((s) => {
              const isActive = s.title.toLowerCase() === activeSkillTitle.toLowerCase();
              return (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => handleSelectSkill(s.title)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 999,
                    backgroundColor: isActive ? 'rgba(255,45,85,0.18)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${isActive ? '#ff2d55' : 'rgba(255,255,255,0.1)'}`,
                    color: isActive ? '#fff' : 'rgba(255,255,255,0.7)',
                    fontSize: '0.82rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? '0 0 15px rgba(255,45,85,0.3)' : 'none'
                  }}
                >
                  <span>{s.icon || '⚡'}</span>
                  <span>{s.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Packages Grid (Standard Tiers + Custom Project Option) */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
              AVAILABLE PACKAGES FOR {activeSkillTitle.toUpperCase()}:
            </div>
            <button
              type="button"
              onClick={() => { setIsCustomMode(true); setSelectedTier(null); }}
              style={{
                background: 'none',
                border: 'none',
                color: isCustomMode ? '#ff2d55' : 'rgba(255,255,255,0.6)',
                fontSize: '0.76rem',
                fontFamily: 'monospace',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Need Custom Scope? Click Here →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            {currentTiers.length === 0 && (
              <div style={{ gridColumn: '1 / -1', fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)', padding: '6px 2px' }}>
                No pre-configured package tiers for {activeSkillTitle} yet. Fill in your requirements below for a custom scope & quote:
              </div>
            )}
            {currentTiers.map((tier, idx) => {
              const tierPrice = typeof tier.price === 'number' ? tier.price : Number(String(tier.price || '').replace(/[^\d]/g, '')) || 0;
              const isSelected = !isCustomMode && selectedTier?.name === tier.name;
              return (
                <div
                  key={tier.name || idx}
                  onClick={() => {
                    setSelectedTier(tier);
                    setIsCustomMode(false);
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    cursor: 'pointer',
                    backgroundColor: isSelected ? 'rgba(255,45,85,0.12)' : 'rgba(255,255,255,0.03)',
                    border: `1.5px solid ${isSelected ? '#ff2d55' : 'rgba(255,255,255,0.08)'}`,
                    boxShadow: isSelected ? '0 0 20px rgba(255,45,85,0.25)' : 'none',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                >
                  {tier.highlight && (
                    <span style={{
                      position: 'absolute', top: -8, right: 8,
                      backgroundColor: '#ff2d55', color: '#fff',
                      fontSize: '0.62rem', padding: '2px 8px', borderRadius: 999, fontWeight: 700
                    }}>
                      POPULAR
                    </span>
                  )}
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff' }}>{tier.name}</div>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.4rem', color: '#ff2d55', margin: '4px 0' }}>
                    ₹{tierPrice.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.3 }}>
                    ⏱ {tier.deliveryTime || '3-5 days'}
                  </div>
                </div>
              );
            })}

            {/* Custom Project Card */}
            <div
              onClick={() => {
                setIsCustomMode(true);
                setSelectedTier(null);
              }}
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                cursor: 'pointer',
                backgroundColor: isCustomMode ? 'rgba(255,45,85,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1.5px dashed ${isCustomMode ? '#ff2d55' : 'rgba(255,45,85,0.5)'}`,
                boxShadow: isCustomMode ? '0 0 25px rgba(255,45,85,0.35)' : 'none',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
            >
              <span style={{
                position: 'absolute', top: -8, right: 8,
                backgroundColor: '#ff9500', color: '#000',
                fontSize: '0.62rem', padding: '2px 8px', borderRadius: 999, fontWeight: 800
              }}>
                CUSTOM
              </span>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ff2d55', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>⚡</span> Custom Project
              </div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.4rem', color: '#ff9500', margin: '4px 0' }}>
                Tailored Quote
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.3 }}>
                Custom budget & specs
              </div>
            </div>
          </div>
        </div>

        {/* Selected Tier Summary (if standard package is selected) */}
        {!isCustom && selectedTier && (
          <div style={{ background: 'rgba(255,45,85,0.05)', border: '1px solid rgba(255,45,85,0.2)', borderRadius: 14, padding: '14px 18px', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: '#ff2d55', fontFamily: 'monospace' }}>ACTIVE PLAN: </span>
                <strong style={{ color: '#fff' }}>{activeSkillTitle} — {selectedTier.name}</strong>
              </div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.4rem', color: '#ff2d55' }}>
                ₹{inrAmount.toLocaleString('en-IN')}
              </div>
            </div>
            {inclusionList.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {inclusionList.map((inc, i) => (
                  <span key={i} style={{ padding: '3px 10px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', fontSize: '0.76rem' }}>
                    ✓ {inc}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Custom Project Highlight Box (if custom mode is selected) */}
        {isCustom && (
          <div style={{ background: 'rgba(255,149,0,0.06)', border: '1px solid rgba(255,149,0,0.25)', borderRadius: 14, padding: '14px 18px', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ff9500', fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
              <span>⚡</span> CUSTOM PROJECT SCOPE CONFIGURATION
            </div>
            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.5 }}>
              Specify your skill, estimated budget, and project requirements. Our team will contact you via <strong>phone call</strong> & <strong>chat</strong> to review specs, set the order quote in your portal, and commence production upon payment.
            </div>
          </div>
        )}

        {/* Form fields */}
        <div className="msf-grid">
          <div className="field">
            <label>Client Full Name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Yash Malik" />
          </div>
          <div className="field">
            <label>Email Transmission Address *</label>
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          </div>
        </div>

        <div className="msf-grid">
          <div className="field">
            <label>Phone Number (for Consultation Call) *</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 94160 85060" />
          </div>
          <div className="field">
            <label>Company / Brand Name</label>
            <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. Assets Weber" />
          </div>
        </div>

        {/* Custom Project Specific Fields */}
        {isCustom && (
          <div className="msf-grid" style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Target Skill / Service</label>
              <select
                value={form.skill || activeSkillTitle}
                onChange={(e) => {
                  setForm({ ...form, skill: e.target.value });
                  setActiveSkillTitle(e.target.value);
                }}
                style={{ width: '100%', padding: '12px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.95rem' }}
              >
                {availableSkills.map(s => (
                  <option key={s.title} value={s.title}>{s.title}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Estimated Budget (₹ INR or $ USD)</label>
              <input
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="e.g. ₹20,000 / $300 / Flexible"
              />
            </div>
          </div>
        )}

        {isCustom && (
          <div className="field" style={{ marginBottom: 16 }}>
            <label>Project Concept / Title</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Next.js SaaS Website / Cinematic Brand Reel"
            />
          </div>
        )}

        {/* Drive link */}
        <div className="field" style={{ marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>📁</span> Google Drive / Raw Files Link
            <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontWeight: 400 }}>(optional)</span>
          </label>
          <input
            value={form.driveLink}
            onChange={(e) => setForm({ ...form, driveLink: e.target.value })}
            placeholder="https://drive.google.com/drive/folders/..."
            style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
          />
          <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>
            Share raw footage, design files, or references here (set access to "Anyone with link can view").
          </div>
        </div>

        {/* Project description */}
        <div className="field" style={{ marginBottom: 20 }}>
          <label>{isCustom ? 'Project Brief & Specifications *' : 'Project Notes / Instructions'}</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={isCustom
              ? "Describe your vision, deliverables, key features, target timeline, and any reference links..."
              : "Describe your specific requirements, brand guidelines, or notes for the team..."
            }
            style={{ minHeight: 90 }}
          />
        </div>

        {/* FAQ Section */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', letterSpacing: '0.12em', marginBottom: 10 }}>
            FREQUENTLY ASKED QUESTIONS
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {faqs.slice(0, 3).map((faq, i) => (
              <div key={i} style={{ borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: '0.84rem', fontWeight: 600 }}
                >
                  {faq.q}
                  <span style={{ color: '#ff2d55', fontSize: '0.9rem', flexShrink: 0, marginLeft: 8 }}>{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <div style={{ padding: '0 14px 12px', fontSize: '0.8rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6 }}>{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        {isCustom ? (
          <>
            <button
              type="button"
              className="btn-primary"
              onClick={handleCustomSubmit}
              disabled={loading}
              style={{ width: '100%', marginBottom: 8, padding: '15px', fontSize: '1rem', background: 'linear-gradient(135deg,#ff9500,#ff2d55)' }}
            >
              {loading ? 'Transmitting Custom Brief…' : '🚀 Transmit Custom Project Brief'}
            </button>
            <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.45)', textAlign: 'center', marginBottom: 14 }}>
              Order will be listed in your Client Portal. Production team will call ({form.phone || 'your phone'}) and DM on website to finalize quote.
            </div>
          </>
        ) : (
          <>
            <button
              id="start-project-pay-btn"
              type="button"
              className="btn-primary"
              onClick={handleRazorpay}
              disabled={loading}
              style={{ width: '100%', padding: '15px', fontSize: '1rem', letterSpacing: '0.05em', marginBottom: 8, background: 'linear-gradient(135deg,#ff2d55,#bd1c3c)', boxShadow: '0 0 30px rgba(255,45,85,0.4)' }}
            >
              {loading ? '⏳ Processing…' : `🚀 Start Project — Pay ₹${Number(inrAmount).toLocaleString('en-IN')} via Razorpay`}
            </button>
            <div style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.35)', textAlign: 'center', marginBottom: 14 }}>
              🔒 Secured by Razorpay · UPI, Cards, Net Banking accepted · Direct order creation
            </div>
          </>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn-ghost" href={settings?.bookingUrl || 'https://calendly.com/'} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', fontSize: '0.84rem' }}>
            📅 Book Discovery Call
          </a>
          <a className="btn-primary" href={`https://wa.me/${(settings?.whatsappNumber || '+919416085060').replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', background: '#25d366', boxShadow: 'none', fontSize: '0.84rem' }}>
            💬 Chat on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Login Modal ───────────────────────────────────────────────────────────────
function LoginModal({ onLogin, onGoogleLogin, onClose }) {
  const [mode, setMode] = useState("login"); // login | register
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr(""); setLoading(true);
    try {
      await onLogin({ role: "learner", name: form.name, email: form.email, phone: form.phone, password: form.password, mode });
    } catch (e) {
      setErr(e.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErr("");
    setGLoading(true);
    try {
      await onGoogleLogin();
    } catch (e) {
      setErr(e.message || "Google Sign-In failed.");
    } finally {
      setGLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card login-card--wide">
        <button className="login-close" onClick={onClose}>✕</button>
        <div className="login-hero">
          <img src={LOGO_URL} alt={COMPANY_NAME} className="login-logo" />
          <div className="bn login-title">{COMPANY_NAME.toUpperCase()}</div>
          <p className="login-copy">Sign in with email or Google to access your account.</p>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button className={`est-opt ${mode === "login" ? "sel" : ""}`} onClick={() => setMode("login")}>Login</button>
          <button className={`est-opt ${mode === "register" ? "sel" : ""}`} onClick={() => setMode("register")}>Register</button>
        </div>
        {mode === "register" && <div className="field"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" /></div>}
        <div className="field"><label>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></div>
        {mode === "register" && <div className="field"><label>Phone Number</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1234567890" /></div>}
        <div className="field"><label>Password</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" /></div>
        <button className="btn-primary" style={{ width: "100%" }} onClick={submit} disabled={loading || gLoading}>{loading ? "…" : mode === "register" ? "Create Account" : "Login"}</button>
        <div className="divider">or</div>
        <button className="google-btn" onClick={handleGoogle} disabled={loading || gLoading}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z"/></svg>
          {gLoading ? "Authenticating with Google..." : "Continue with Google"}
        </button>
        {err && <div style={{ background: "rgba(229,57,53,.12)", border: "1px solid rgba(229,57,53,.35)", borderRadius: 12, padding: "10px 14px", fontSize: ".86rem", color: "#fca5a5", marginTop: 14 }}>{err}</div>}
      </div>
    </div>
  );
}

// ── Verification Modal ────────────────────────────────────────────────────────
function VerificationModal({ user, onVerified, onClose, showToast }) {
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (type, otp) => {
    if (!otp) return showToast(`Please enter the ${type} OTP.`);
    setLoading(true);
    try {
      const res = await api.verifyOtp({ type, otp });
      if (res.user) {
        showToast(res.message);
        onVerified(res.user);
      }
    } catch (e) {
      showToast(e.message || `Failed to verify ${type}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (type) => {
    setResending(true);
    try {
      const res = await api.sendVerification({ type });
      showToast(res.message);
    } catch (e) {
      showToast(e.message || `Failed to resend ${type} code.`);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card login-card--wide">
        <button className="login-close" onClick={onClose}>✕</button>
        <div className="login-hero" style={{ paddingBottom: 10 }}>
          <div className="bn login-title">Verify Account</div>
          <p className="login-copy">Please verify your contact details to continue.</p>
        </div>
        
        {!user?.isEmailVerified && (
          <div style={{ marginBottom: 20, padding: 16, background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
            <div className="field">
              <label>Email Verification ({user?.email})</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={emailOtp} onChange={e => setEmailOtp(e.target.value)} placeholder="6-digit code" style={{ flex: 1 }} />
                <button className="btn-primary" onClick={() => handleVerify("email", emailOtp)} disabled={loading}>Verify</button>
              </div>
            </div>
            <button className="btn-ghost" style={{ fontSize: "0.8rem", padding: "4px 8px" }} onClick={() => handleResend("email")} disabled={resending}>Resend Email Code</button>
          </div>
        )}

        {!user?.isPhoneVerified && user?.phone && (
          <div style={{ marginBottom: 20, padding: 16, background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
            <div className="field">
              <label>Phone Verification ({user?.phone})</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={phoneOtp} onChange={e => setPhoneOtp(e.target.value)} placeholder="6-digit code" style={{ flex: 1 }} />
                <button className="btn-primary" onClick={() => handleVerify("phone", phoneOtp)} disabled={loading}>Verify</button>
              </div>
            </div>
            <button className="btn-ghost" style={{ fontSize: "0.8rem", padding: "4px 8px" }} onClick={() => handleResend("phone")} disabled={resending}>Resend SMS Code</button>
          </div>
        )}

        {(user?.isEmailVerified && (user?.isPhoneVerified || !user?.phone)) && (
          <div style={{ textAlign: "center", padding: 20 }}>
            <h3 style={{ color: "#4ade80", marginBottom: 10 }}>All set!</h3>
            <button className="btn-primary" onClick={() => onVerified(user)}>Continue to Dashboard</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Learner Profile Page ──────────────────────────────────────────────────────
function LearnerProfilePage({ user, onBack, onSwitchToClient, showToast }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ bio: "", skills: "", github: "", linkedin: "", portfolioLink: "", availability: "available" });
  const [completedCourses, setCompletedCourses] = useState(0);
  const photoRef = useRef(null);
  const resumeRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getLearnerProfile();
        setProfile(data.profile);
        setCompletedCourses(data.completedCourses || 0);
        setForm({
          bio: data.profile?.bio || "",
          skills: Array.isArray(data.profile?.skills) ? data.profile.skills.join(", ") : "",
          github: data.profile?.github || "",
          linkedin: data.profile?.linkedin || "",
          portfolioLink: data.profile?.portfolioLink || "",
          availability: data.profile?.availability || "available",
        });
      } catch {
        showToast("Could not load profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  const save = async () => {
    setSaving(true);
    try {
      const skills = form.skills.split(",").map(s => s.trim()).filter(Boolean);
      const updated = await api.updateLearnerProfile({ ...form, skills });
      setProfile(updated.profile);
      showToast("Profile saved.");
    } catch (e) {
      showToast(e.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append("photo", file);
    try {
      const { profile: p } = await api.uploadProfilePhoto(fd);
      setProfile(p); showToast("Photo updated.");
    } catch { showToast("Photo upload failed."); }
  };

  const uploadResume = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append("resume", file);
    try {
      const { profile: p } = await api.uploadResume(fd);
      setProfile(p); showToast("Resume uploaded.");
    } catch { showToast("Resume upload failed."); }
  };

  const initials = user?.name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "?";

  return (
    <section className="section" style={{ paddingTop: 120 }}>
      <div className="section-inner">
        <button className="service-page-back" onClick={onBack}>← Back</button>
        <SectionHeader label="LEARNER PROFILE" title="Your Profile" sub="Build your professional identity. Verified profiles get matched with real client opportunities." />

        {/* ── Student ↔ Client Persona Switcher Banner ── */}
        <div
          style={{
            marginTop: 28,
            background: "linear-gradient(135deg, rgba(255,45,85,0.12), rgba(18,18,24,0.92))",
            border: "1px solid rgba(255,45,85,0.4)",
            borderRadius: 20,
            padding: "20px 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: "linear-gradient(135deg, rgba(255,45,85,0.3), rgba(255,45,85,0.1))",
                border: "1px solid #ff2d55",
                display: "grid",
                placeItems: "center",
                fontSize: "1.5rem"
              }}
            >
              🎓
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "#fff" }}>Current Persona: Student / Learner</span>
                <span style={{ padding: "3px 10px", borderRadius: 999, backgroundColor: "rgba(255,45,85,0.2)", color: "#ff2d55", fontSize: ".72rem", fontWeight: 700, fontFamily: "monospace" }}>ACADEMY MODE</span>
              </div>
              <div style={{ color: "var(--muted)", fontSize: ".86rem", marginTop: 3 }}>
                Want to hire Assets Weber, purchase creative/software skills, or track client orders & chat on WhatsApp?
              </div>
            </div>
          </div>

          <button
            className="btn-primary"
            style={{
              padding: "12px 24px",
              fontSize: ".9rem",
              display: "flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "0 0 25px rgba(255,45,85,0.45)",
              cursor: "pointer"
            }}
            onClick={onSwitchToClient}
          >
            <span>Switch to Client Portal 💼</span>
            <span style={{ fontSize: "1.1rem" }}>➔</span>
          </button>
        </div>

        {loading ? (
          <div style={{ display: "grid", gap: 16, marginTop: 40 }}>
            {[1,2,3].map(i => <Skeleton key={i} h={80} />)}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 32, marginTop: 48, alignItems: "start" }}>
            {/* Left – avatar + stats */}
            <div>
              <div style={{ border: "1px solid rgba(229,57,53,.24)", borderRadius: 24, padding: 28, background: "linear-gradient(145deg,rgba(14,14,16,.95),rgba(4,4,6,.98))" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, marginBottom: 24, paddingBottom: 24, borderBottom: "1px solid var(--line)" }}>
                  {profile?.photo ? (
                    <img src={mediaUrl(profile.photo)} alt={user?.name} style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(229,57,53,.5)" }} />
                  ) : (
                    <div style={{ width: 96, height: 96, borderRadius: "50%", background: "linear-gradient(135deg,var(--red),var(--red-dark))", display: "grid", placeItems: "center", fontSize: "2rem", fontFamily: "'Bebas Neue',sans-serif" }}>{initials}</div>
                  )}
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "1.6rem", letterSpacing: ".06em" }}>{user?.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: ".84rem" }}>{user?.email}</div>
                  </div>
                  <button className="btn-ghost" style={{ fontSize: ".82rem", padding: "8px 16px" }} onClick={() => photoRef.current?.click()}>📷 Change Photo</button>
                  <input ref={photoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={uploadPhoto} />
                </div>
                <div style={{ display: "grid", gap: 12 }}>
                  {[
                    { label: "Completed Courses", value: completedCourses },
                    { label: "Profile Status", value: profile?.bio ? "✅ Complete" : "⚠️ Incomplete" },
                    { label: "Availability", value: form.availability === "available" ? "🟢 Available" : "🔴 Unavailable" },
                  ].map(stat => (
                    <div key={stat.label} style={{ border: "1px solid var(--line)", borderRadius: 14, padding: "12px 16px", background: "rgba(255,255,255,.03)" }}>
                      <div style={{ color: "var(--muted)", fontSize: ".72rem", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 4 }}>{stat.label}</div>
                      <div style={{ fontWeight: 600 }}>{stat.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 20 }}>
                  <button className="btn-ghost" style={{ width: "100%", fontSize: ".82rem" }} onClick={() => resumeRef.current?.click()}>📄 {profile?.resumeUrl ? "Update Resume" : "Upload Resume"}</button>
                  <input ref={resumeRef} type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={uploadResume} />
                  {profile?.resumeUrl && (
                    <a href={mediaUrl(profile.resumeUrl)} target="_blank" rel="noreferrer" className="btn-ghost" style={{ width: "100%", marginTop: 8, display: "flex", justifyContent: "center", fontSize: ".82rem" }}>View Resume →</a>
                  )}
                </div>
              </div>
            </div>

            {/* Right – edit form */}
            <div style={{ border: "1px solid var(--line2)", borderRadius: 24, padding: 28, background: "rgba(10,10,12,.8)" }}>
              <h3 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "1.6rem", letterSpacing: ".06em", marginBottom: 24 }}>Edit Profile</h3>
              <div className="field">
                <label>Bio</label>
                <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell clients and the team about yourself — your skills, experience, and goals..." style={{ minHeight: 120 }} />
              </div>
              <div className="field">
                <label>Skills (comma-separated)</label>
                <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="e.g. Video Editing, Motion Graphics, Web Development" />
              </div>
              <div className="msf-grid">
                <div className="field">
                  <label>GitHub</label>
                  <input value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} placeholder="https://github.com/username" />
                </div>
                <div className="field">
                  <label>LinkedIn</label>
                  <input value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} placeholder="https://linkedin.com/in/username" />
                </div>
              </div>
              <div className="field">
                <label>Portfolio Website</label>
                <input value={form.portfolioLink} onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })} placeholder="https://yourportfolio.com" />
              </div>
              <div className="field">
                <label>Availability</label>
                <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                  <option value="available">🟢 Available for projects</option>
                  <option value="busy">🟡 Busy – limited availability</option>
                  <option value="unavailable">🔴 Not available right now</option>
                </select>
              </div>
              <button className="btn-primary" onClick={save} disabled={saving} style={{ marginTop: 8 }}>
                {saving ? "Saving…" : "Save Profile ✓"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ── Notifications Panel ───────────────────────────────────────────────────────
function NotificationsPanel({ onClose, notifications, onMarkRead }) {
  return (
    <div style={{
      position: "fixed", top: 81, right: 16, zIndex: 300, width: 360,
      background: "linear-gradient(145deg,rgba(14,14,16,.98),rgba(4,4,6,.99))",
      border: "1px solid rgba(229,57,53,.28)", borderRadius: 22,
      boxShadow: "0 24px 80px rgba(0,0,0,.6)", padding: 20, maxHeight: "70vh", overflowY: "auto",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "1.4rem", letterSpacing: ".06em" }}>Notifications</div>
        <div style={{ display: "flex", gap: 8 }}>
          {notifications.some(n => !n.read) && (
            <button className="btn-ghost" style={{ fontSize: ".76rem", padding: "6px 12px" }} onClick={onMarkRead}>Mark all read</button>
          )}
          <button onClick={onClose} style={{ background: "rgba(255,255,255,.06)", border: "1px solid var(--line2)", borderRadius: "50%", width: 32, height: 32, display: "grid", placeItems: "center" }}>✕</button>
        </div>
      </div>
      {notifications.length === 0 ? (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>
          <div style={{ fontSize: "2rem", marginBottom: 8 }}>🔔</div>
          <div>No notifications yet.</div>
        </div>
      ) : notifications.map(n => (
        <div key={n.id} style={{
          border: `1px solid ${!n.read ? "rgba(229,57,53,.45)" : "var(--line)"}`,
          borderRadius: 14, padding: 14, marginBottom: 10,
          background: !n.read ? "rgba(229,57,53,.06)" : "rgba(255,255,255,.02)",
        }}>
          <div style={{ fontWeight: 500, fontSize: ".9rem", marginBottom: 4 }}>{n.title}</div>
          <div style={{ color: "var(--muted)", fontSize: ".82rem", lineHeight: 1.6 }}>{n.message}</div>
          <div style={{ color: "var(--muted)", fontSize: ".72rem", marginTop: 6 }}>{new Date(n.createdAt || n.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}

// ── Global Search ─────────────────────────────────────────────────────────────
function GlobalSearch({ onClose, onNavigate }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState({ courses: [], portfolio: [], teachers: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (!q.trim()) { setResults({ courses: [], portfolio: [], teachers: [] }); return; }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const [coursesRes, portfolioRes] = await Promise.all([
          api.searchCourses(q),
          api.getPublicPortfolio().catch(() => ({ portfolio: [] })),
        ]);
        const courses = coursesRes.courses || [];
        const portfolio = (portfolioRes.portfolio || []).filter(p =>
          p.title?.toLowerCase().includes(q.toLowerCase()) ||
          p.description?.toLowerCase().includes(q.toLowerCase()) ||
          p.service?.toLowerCase().includes(q.toLowerCase())
        );
        setResults({ courses, portfolio, teachers: [] });
      } catch { /* silent */ } finally {
        setLoading(false);
      }
    }, 300);
  }, [q]);

  const total = results.courses.length + results.portfolio.length + results.teachers.length;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "rgba(0,0,0,.88)", backdropFilter: "blur(18px)",
      display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 24px 24px",
    }} onClick={onClose}>
      <div style={{ width: "100%", maxWidth: 720 }} onClick={e => e.stopPropagation()}>
        <div style={{ position: "relative", marginBottom: 24 }}>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search courses, portfolio, teachers…"
            style={{
              width: "100%", border: "1px solid rgba(229,57,53,.5)", borderRadius: 16,
              background: "rgba(14,14,16,.98)", color: "#fff", padding: "16px 56px 16px 20px",
              fontSize: "1.05rem", outline: "none",
            }}
          />
          <span style={{ position: "absolute", right: 18, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", cursor: "pointer" }} onClick={onClose}>✕</span>
        </div>

        {loading && <div style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>Searching…</div>}

        {!loading && q && total === 0 && (
          <div style={{ textAlign: "center", color: "var(--muted)", padding: 32 }}>No results for "{q}"</div>
        )}

        {results.courses.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "var(--red)", fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase", marginBottom: 10 }}>Courses</div>
            {results.courses.map(c => (
              <button key={c.id} style={{ display: "flex", gap: 14, alignItems: "center", width: "100%", border: "1px solid var(--line)", borderRadius: 14, padding: "12px 16px", marginBottom: 8, background: "rgba(255,255,255,.03)", cursor: "pointer", textAlign: "left" }}
                onClick={() => { onNavigate("learning"); onClose(); }}>
                {c.thumbnail ? <img src={mediaUrl(c.thumbnail)} alt={c.title} style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 8 }} /> : <div style={{ width: 56, height: 40, borderRadius: 8, background: "rgba(229,57,53,.15)", display: "grid", placeItems: "center" }}>📚</div>}
                <div>
                  <div style={{ fontWeight: 600, fontSize: ".95rem" }}>{c.title}</div>
                  <div style={{ color: "var(--muted)", fontSize: ".8rem" }}>{c.category} · {c.views || 0} views</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.portfolio.length > 0 && (
          <div>
            <div style={{ color: "var(--red)", fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase", marginBottom: 10 }}>Portfolio</div>
            {results.portfolio.slice(0, 4).map(p => (
              <button key={p.id} style={{ display: "flex", gap: 14, alignItems: "center", width: "100%", border: "1px solid var(--line)", borderRadius: 14, padding: "12px 16px", marginBottom: 8, background: "rgba(255,255,255,.03)", cursor: "pointer", textAlign: "left" }}
                onClick={() => { onNavigate("portfolio"); onClose(); }}>
                <div style={{ width: 56, height: 40, borderRadius: 8, background: "rgba(229,57,53,.15)", display: "grid", placeItems: "center" }}>🎬</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: ".95rem" }}>{p.title}</div>
                  <div style={{ color: "var(--muted)", fontSize: ".8rem" }}>{p.service} · {p.client}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── YouTube-style Learning Page ────────────────────────────────────────────────
function LearningPage({ user, onBack, onOpenLesson, showToast, initialCourseId, initialLessonId, onRequireAuth }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [activeCourse, setActiveCourse] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const searchTimer = useRef(null);

  const loadCourses = useCallback(async (q = "") => {
    setLoading(true);
    try {
      const res = q ? await api.searchCourses(q) : await api.getCourses();
      setCourses(res.courses || []);
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCourses(); }, [loadCourses]);

  // Handle deep-linked course & lesson from share link
  useEffect(() => {
    if (initialCourseId && courses.length > 0 && !activeCourse) {
      const foundCourse = courses.find(c => c.id === initialCourseId || c._id === initialCourseId || String(c.id) === String(initialCourseId));
      if (foundCourse) {
        setActiveCourse(foundCourse);
        let foundLesson = null;
        if (initialLessonId && foundCourse.modules) {
          for (const m of foundCourse.modules) {
            foundLesson = (m.lessons || []).find(l => l.id === initialLessonId || l._id === initialLessonId || String(l.id) === String(initialLessonId));
            if (foundLesson) {
              foundLesson = { ...foundLesson, moduleTitle: m.title };
              break;
            }
          }
        }
        if (!foundLesson && foundCourse.modules?.[0]?.lessons?.[0]) {
          foundLesson = { ...foundCourse.modules[0].lessons[0], moduleTitle: foundCourse.modules[0].title };
        }
        if (foundLesson) {
          setActiveLesson(foundLesson);
        }
      }
    }
  }, [initialCourseId, initialLessonId, courses, activeCourse]);

  // Keep browser address bar in sync when navigating lessons
  useEffect(() => {
    if (activeCourse && activeLesson) {
      const deepLink = `/?page=learning&courseId=${encodeURIComponent(activeCourse.id || activeCourse._id)}&lessonId=${encodeURIComponent(activeLesson.id || activeLesson._id)}`;
      window.history.replaceState({ page: 'learning', courseId: activeCourse.id, lessonId: activeLesson.id }, '', deepLink);
    }
  }, [activeCourse, activeLesson]);

  const handleBackToCourses = () => {
    setActiveLesson(null);
    setActiveCourse(null);
    window.history.replaceState({}, '', '/?page=learning');
  };

  const onSearch = (val) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => loadCourses(val), 300);
  };

  const categories = ["All", ...new Set((courses || []).map(c => c.category).filter(Boolean))];
  const filtered = category === "All" ? courses : courses.filter(c => c.category === category);

  // When a course is selected, go to lesson player
  if (activeCourse && activeLesson) {
    return (
      <LessonPlayer
        course={activeCourse}
        lesson={activeLesson}
        courses={courses}
        user={user}
        onBack={handleBackToCourses}
        onSelectLesson={(course, lesson) => { setActiveCourse(course); setActiveLesson(lesson); }}
        showToast={showToast}
        onRequireAuth={onRequireAuth}
      />
    );
  }

  const shellStyle = {
    background: "radial-gradient(ellipse at top, rgba(229,57,53,.16) 0%, transparent 38%), #030303",
    minHeight: "100vh", color: "#fff",
  };

  return (
    <section className="section learning-shell" style={shellStyle}>
      <div className="section-inner learning-shell-inner">
        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
          <button className="service-page-back" onClick={onBack}>← Back to Home</button>
          {user && (
            <div className="learning-user-chip">
              <span className="learning-user-dot" />
              {user.name}
            </div>
          )}
        </div>

        <SectionHeader label="LEARNING" title="Course Library" sub="Browse our growing catalog of practical digital skills courses." />

        {/* Search + filter */}
        <div style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search courses…"
              style={{
                width: "100%", border: "1px solid var(--line2)", borderRadius: 999,
                background: "rgba(255,255,255,.05)", color: "#fff",
                padding: "13px 44px 13px 18px", outline: "none", fontSize: ".92rem",
              }}
            />
            <span style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>🔍</span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {categories.map(cat => (
              <button key={cat} className={`est-opt ${category === cat ? "sel" : ""}`} onClick={() => setCategory(cat)}>{cat}</button>
            ))}
          </div>
        </div>

        {/* Course grid */}
        <div style={{ marginTop: 40 }}>
          {loading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
              {[1,2,3,4,5,6].map(i => <Skeleton key={i} h={260} radius={22} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ display: "grid" }}>
              <EmptyState icon="📚" title="No courses yet." sub="The team is building amazing courses. Check back soon!" />
            </div>
          ) : (
            <>
              {/* Popular */}
              {!search && (
                <div style={{ marginBottom: 40 }}>
                  <div style={{ color: "var(--red)", fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase", marginBottom: 16 }}>🔥 Popular</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
                    {[...filtered].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3).map(course => (
                      <CourseCard key={course.id} course={course} onOpen={() => {
                        const firstLesson = course.modules?.[0]?.lessons?.[0];
                        if (firstLesson) { setActiveCourse(course); setActiveLesson(firstLesson); }
                      }} />
                    ))}
                  </div>
                </div>
              )}
              {/* All */}
              <div>
                <div style={{ color: "var(--muted)", fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase", marginBottom: 16 }}>{search ? `Results for "${search}"` : "All Courses"} · {filtered.length}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
                  {filtered.map(course => (
                    <CourseCard key={course.id} course={course} onOpen={() => {
                      const firstLesson = course.modules?.[0]?.lessons?.[0];
                      if (firstLesson) { setActiveCourse(course); setActiveLesson(firstLesson); }
                    }} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ── Course Card (YouTube Video Style) ──────────────────────────────────────────
function CourseCard({ course, onOpen }) {
  const lessonsCount = course.modules?.reduce((s, m) => s + (m.lessons?.length || 0), 0) || 0;

  // Extract thumbnail fallback from lessons (e.g. YouTube or Google Drive video thumbnail) if custom thumbnail is not set
  let fallbackThumbnail = null;
  if ((!course.thumbnail || course.thumbnail.includes('res.cloudinary.com')) && course.modules) {
    for (const m of course.modules) {
      for (const l of (m.lessons || [])) {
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

  const thumbUrl = (course.thumbnail && !course.thumbnail.includes('res.cloudinary.com'))
    ? (isGoogleDriveUrl(course.thumbnail) ? getGoogleDriveThumbnailUrl(course.thumbnail, 'w1280') : mediaUrl(course.thumbnail))
    : (fallbackThumbnail || (course.thumbnail ? mediaUrl(course.thumbnail) : null));
  const instructorName = course.instructor || course.teacherName || "Assets Weber Academy";
  const instructorInitial = (instructorName || "A").charAt(0).toUpperCase();

  // Strip markdown syntax for clean, elegant 1-line preview
  const cleanSnippet = (course.description || '')
    .replace(/#{1,6}\s?/g, '')
    .replace(/[*_~`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <div
      className="yt-course-card"
      onClick={onOpen}
      style={{
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        borderRadius: 18,
        padding: 12,
        backgroundColor: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        transition: "transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = "rgba(255,45,85,0.4)";
        e.currentTarget.style.boxShadow = "0 14px 35px rgba(0,0,0,0.55)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* 16:9 Thumbnail Container */}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "16/9",
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: "#0d0d12",
          background: "linear-gradient(135deg, #181824, #0a0a0f)",
        }}
      >
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={course.title}
            style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s ease" }}
            loading="lazy"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", backgroundColor: "rgba(255,45,85,0.15)", border: "1px solid rgba(255,45,85,0.3)", display: "grid", placeItems: "center", color: "#ff2d55", fontSize: "1.2rem" }}>
              ▶
            </div>
            <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.5)", fontFamily: "monospace" }}>
              {course.category || "COURSE"}
            </span>
          </div>
        )}

        {/* Category badge (top left) */}
        {course.category && (
          <span style={{
            position: "absolute",
            top: 8,
            left: 8,
            padding: "3px 8px",
            borderRadius: 6,
            backgroundColor: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            color: "#fff",
            fontSize: "0.68rem",
            fontWeight: 600,
            letterSpacing: "0.03em"
          }}>
            {course.category}
          </span>
        )}

        {/* Duration / Lesson Count Pill (bottom right - YouTube style) */}
        <span style={{
          position: "absolute",
          bottom: 8,
          right: 8,
          padding: "3px 8px",
          borderRadius: 4,
          backgroundColor: "rgba(0,0,0,0.85)",
          color: "#fff",
          fontSize: "0.72rem",
          fontWeight: 700,
          fontFamily: "monospace",
          letterSpacing: "0.04em",
          display: "flex",
          alignItems: "center",
          gap: 4
        }}>
          {lessonsCount > 0 ? `${lessonsCount} LESSONS` : (course.duration || "PLAYLIST")}
        </span>
      </div>

      {/* Video Info Section (YouTube Style: Avatar + Title + Channel + Metadata) */}
      <div style={{ display: "flex", gap: 12, padding: "2px 4px 4px" }}>
        {/* Channel Avatar */}
        <div style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          backgroundColor: "#ff2d55",
          background: "linear-gradient(135deg, #ff2d55, #991b1b)",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          fontSize: "0.85rem",
          fontWeight: 700,
          flexShrink: 0,
          boxShadow: "0 2px 8px rgba(255,45,85,0.3)"
        }}>
          {instructorInitial}
        </div>

        {/* Details */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Title (YouTube 2-line clamp) */}
          <h3
            style={{
              fontSize: "0.98rem",
              fontWeight: 600,
              color: "#ffffff",
              margin: 0,
              lineHeight: 1.35,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {course.title}
          </h3>

          {/* Channel / Instructor name with verified checkmark */}
          <div style={{
            fontSize: "0.8rem",
            color: "rgba(255,255,255,0.6)",
            marginTop: 4,
            display: "flex",
            alignItems: "center",
            gap: 4
          }}>
            <span>{instructorName}</span>
            <span style={{ color: "#30d158", fontSize: "0.75rem" }}>✓</span>
          </div>

          {/* Metadata line: views • lessons • price */}
          <div style={{
            fontSize: "0.76rem",
            color: "rgba(255,255,255,0.45)",
            marginTop: 3,
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap"
          }}>
            <span>{course.views || 0} views</span>
            <span>•</span>
            <span>{lessonsCount} lessons</span>
            {course.duration && (
              <>
                <span>•</span>
                <span>{course.duration}</span>
              </>
            )}
            <span>•</span>
            <span style={{ color: course.price ? "#ff2d55" : "#30d158", fontWeight: 600 }}>
              {course.price ? `$${course.price}` : "FREE"}
            </span>
          </div>

          {/* Clean 1-line description snippet without raw markdown */}
          {cleanSnippet && (
            <div style={{
              fontSize: "0.78rem",
              color: "rgba(255,255,255,0.4)",
              marginTop: 6,
              display: "-webkit-box",
              WebkitLineClamp: 1,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis",
              lineHeight: 1.4
            }}>
              {cleanSnippet}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Rich Formatted Lesson Description Component ─────────────────────────────
function FormattedLessonDescription({ text }) {
  if (!text) return null;

  // Normalize string: ensure markdown headings, bullet points, and special sections have newlines even if stored inline
  const normalized = text
    .replace(/\s*(#{1,6}\s+)/g, '\n\n$1')
    .replace(/\s*([•\-\*]\s+)/g, '\n$1')
    .replace(/\s*(\*\*Next lesson:\*\*)/gi, '\n\n$1')
    .replace(/\s*(\*\*Assets Weber Academy[^\*]*\*\*)/gi, '\n\n$1');

  const rawLines = normalized.split('\n').map(l => l.trim()).filter(Boolean);
  const elements = [];
  let currentList = [];

  const renderInline = (str) => {
    const parts = [];
    const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIdx = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        parts.push(str.substring(lastIdx, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(<strong key={match.index} style={{ color: '#ffffff', fontWeight: 700 }}>{token.slice(2, -2)}</strong>);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code key={match.index} style={{
            background: 'rgba(255,45,85,0.12)',
            border: '1px solid rgba(255,45,85,0.3)',
            borderRadius: 6,
            padding: '2px 7px',
            color: '#ff7b92',
            fontFamily: 'monospace',
            fontSize: '0.86em',
            margin: '0 2px'
          }}>
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) {
      parts.push(str.substring(lastIdx));
    }
    return parts.length > 0 ? parts : str;
  };

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <div key={`list-${elements.length}`} style={{ margin: '14px 0 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {currentList.map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '.92rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.6 }}>
              <span style={{ color: '#ff2d55', fontWeight: 800, fontSize: '1rem', lineHeight: 1 }}>•</span>
              <div style={{ flex: 1 }}>{renderInline(item)}</div>
            </div>
          ))}
        </div>
      );
      currentList = [];
    }
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    if (/^#{1,6}\s+/.test(line)) {
      flushList();
      const title = line.replace(/^#{1,6}\s+/, '');
      elements.push(
        <div key={`heading-${i}`} style={{
          color: '#ffffff',
          fontFamily: "'Bebas Neue', sans-serif",
          fontSize: '1.45rem',
          letterSpacing: '.05em',
          marginTop: 20,
          marginBottom: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          borderLeft: '3px solid #ff2d55',
          paddingLeft: 12
        }}>
          {title}
        </div>
      );
    } else if (/^[•\-\*]\s*/.test(line)) {
      const itemText = line.replace(/^[•\-\*]\s*/, '');
      currentList.push(itemText);
    } else {
      flushList();
      elements.push(
        <p key={`p-${i}`} style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.8, fontSize: '.93rem', marginBottom: 14 }}>
          {renderInline(line)}
        </p>
      );
    }
  }
  flushList();

  return <div className="formatted-lesson-description" style={{ marginTop: 10 }}>{elements}</div>;
}

// ── Lesson Player Page ────────────────────────────────────────────────────────
function LessonPlayer({ course, lesson, courses, user, onBack, onSelectLesson, showToast, onRequireAuth }) {
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [progress, setProgress] = useState(null);
  const lessons = course.modules?.flatMap(m => m.lessons.map(l => ({ ...l, moduleTitle: m.title }))) || [];
  const currentIndex = lessons.findIndex(l => l.id === lesson.id);
  const prev = lessons[currentIndex - 1];
  const next = lessons[currentIndex + 1];

  // Clean, canonical share URL for deep linking directly to this lesson
  const shareUrl = `${window.location.origin}/?page=learning&courseId=${encodeURIComponent(course.id || course._id)}&lessonId=${encodeURIComponent(lesson.id || lesson._id)}`;

  // Load comments + track progress
  useEffect(() => {
    if (!lesson.id) return;
    setLoadingComments(true);
    api.getLessonComments(lesson.id).then(res => setComments(res.comments || [])).catch(() => {}).finally(() => setLoadingComments(false));
    if (user) {
      api.trackProgress(course.id, lesson.id).then(res => setProgress(res.progress)).catch(() => {});
      api.getLessonLiked(lesson.id).then(res => setLiked(res.liked)).catch(() => {});
    }
  }, [lesson.id, user, course.id]);

  const addComment = async () => {
    if (!commentText.trim()) return;
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      else showToast("Please login to comment.");
      return;
    }
    try {
      const { comment } = await api.addComment(lesson.id, commentText.trim(), course.id);
      setComments(prev => [comment, ...prev]);
      setCommentText("");
    } catch (e) { showToast(e.message || "Comment failed."); }
  };

  const deleteComment = async (id) => {
    try {
      await api.deleteComment(id);
      setComments(prev => prev.filter(c => c.id !== id));
    } catch (e) { showToast(e.message); }
  };

  const toggleLike = async () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      else showToast("Please login to like.");
      return;
    }
    try {
      const { liked: newLiked } = await api.likeLesson(lesson.id);
      setLiked(newLiked);
      if (newLiked && disliked) setDisliked(false);
      showToast(newLiked ? "Liked video!" : "Removed like.");
    } catch { /* silent */ }
  };

  const toggleDislike = () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      else showToast("Please login to react.");
      return;
    }
    setDisliked(prev => {
      const next = !prev;
      if (next && liked) setLiked(false);
      showToast(next ? "Disliked video." : "Removed dislike.");
      return next;
    });
  };

  const shareVideo = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${lesson.title} · Assets Weber Academy`,
          text: `Watch "${lesson.title}" on Assets Weber Academy:`,
          url: shareUrl,
        });
        showToast("Share sheet opened!");
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Video link copied to clipboard!");
    } catch (_) {
      showToast("Failed to copy link.");
    }
  };

  const scrollToComments = () => {
    const el = document.getElementById("lesson-comments-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      const input = el.querySelector("input");
      if (input) input.focus();
    }
  };

  const shellStyle = {
    background: "radial-gradient(ellipse at top, rgba(229,57,53,.16) 0%, transparent 38%), #030303",
    minHeight: "100vh", color: "#fff", paddingTop: 0,
  };

  return (
    <section className="section learning-shell" style={shellStyle}>
      <div className="section-inner learning-shell-inner">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <button className="service-page-back" onClick={onBack}>← Back to Courses</button>
          {user && <div className="learning-user-chip"><span className="learning-user-dot" />{user.name}</div>}
        </div>

        <div className="lesson-player-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 24, alignItems: "start" }}>
          {/* Main player */}
          <div>
            {/* Futuristic Video Player with HUD controls & loading rings */}
            <FuturisticVideoPlayer
              key={lesson.id || (lesson.videoUrl || lesson.driveLink || '')}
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

            {/* Title + actions */}
            <div style={{ marginTop: 20, marginBottom: 16 }}>
              <div style={{ color: "var(--muted)", fontSize: ".72rem", letterSpacing: ".16em", textTransform: "uppercase", marginBottom: 8 }}>{course.title} · {lesson.moduleTitle}</div>
              <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "2.4rem", letterSpacing: ".04em", marginBottom: 12 }}>{lesson.title}</h2>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <button className={`est-opt ${liked ? "sel" : ""}`} onClick={toggleLike} title="Like this video">
                  👍 {liked ? "Liked" : "Like"}
                </button>
                <button className={`est-opt ${disliked ? "sel" : ""}`} onClick={toggleDislike} title="Dislike this video">
                  👎 {disliked ? "Disliked" : "Dislike"}
                </button>
                <button className="est-opt" onClick={shareVideo} title="Share video link">
                  ↗ Share
                </button>
                <button className="est-opt" onClick={scrollToComments} title="Jump to discussion">
                  💬 Comment ({comments.length})
                </button>
                {lesson.driveLink && <a className="btn-ghost" href={lesson.driveLink} target="_blank" rel="noreferrer" style={{ fontSize: ".88rem", padding: "8px 16px" }}>📁 Google Drive</a>}
                {prev && <button className="btn-ghost" style={{ fontSize: ".88rem" }} onClick={() => onSelectLesson(course, prev)}>← Previous</button>}
                {next && <button className="btn-primary" style={{ fontSize: ".88rem" }} onClick={() => onSelectLesson(course, next)}>Next Lesson →</button>}
              </div>
            </div>

            {/* Description + Notes + Resources */}
            {lesson.description && (
              <div style={{ border: "1px solid var(--line)", borderRadius: 18, padding: 24, background: "rgba(255,255,255,.03)", marginBottom: 16 }}>
                <div className="dashboard-label">Description</div>
                <FormattedLessonDescription text={lesson.description} />
              </div>
            )}
            {lesson.notes && (
              <div style={{ border: "1px solid rgba(229,57,53,.2)", borderRadius: 18, padding: 20, background: "rgba(229,57,53,.06)", marginBottom: 16 }}>
                <div className="dashboard-label">Notes</div>
                <p style={{ color: "var(--muted2)", lineHeight: 1.75, marginTop: 8, whiteSpace: "pre-wrap" }}>{lesson.notes}</p>
              </div>
            )}
            {lesson.resources && (
              <div style={{ border: "1px solid var(--line)", borderRadius: 18, padding: 20, background: "rgba(255,255,255,.03)", marginBottom: 16 }}>
                <div className="dashboard-label">Resources</div>
                <p style={{ color: "var(--muted)", lineHeight: 1.75, marginTop: 8 }}>{lesson.resources}</p>
              </div>
            )}

            {/* Comments */}
            <div id="lesson-comments-section" style={{ marginTop: 28 }}>
              <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "1.8rem", letterSpacing: ".06em", marginBottom: 20 }}>
                Comments · {comments.length}
              </div>

              {/* Comment Input Box (Visible to ALL users & guests) */}
              <div style={{
                display: "flex",
                gap: 12,
                marginBottom: 24,
                alignItems: "center",
                padding: "12px 18px",
                borderRadius: 18,
                background: "rgba(255,255,255,.03)",
                border: "1px solid var(--line2)"
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: user ? "var(--red)" : "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,45,85,0.3)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  fontWeight: 700,
                  fontSize: ".9rem",
                  color: "#fff"
                }}>
                  {user ? (user.name?.[0]?.toUpperCase() || 'U') : '👤'}
                </div>
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (user ? addComment() : (onRequireAuth && onRequireAuth()))}
                  placeholder={user ? "Add a public comment…" : "Add a public comment… (Sign in to join the conversation)"}
                  onClick={() => {
                    if (!user && onRequireAuth) onRequireAuth();
                  }}
                  style={{
                    flex: 1,
                    border: "none",
                    background: "transparent",
                    color: "#fff",
                    padding: "8px 6px",
                    outline: "none",
                    fontSize: ".92rem"
                  }}
                />
                {user ? (
                  <button
                    className="btn-primary"
                    style={{ padding: "8px 22px", fontSize: ".88rem", borderRadius: 999 }}
                    onClick={addComment}
                  >
                    Post
                  </button>
                ) : (
                  <button
                    className="btn-primary"
                    style={{ padding: "8px 22px", fontSize: ".88rem", borderRadius: 999 }}
                    onClick={onRequireAuth}
                  >
                    Sign In
                  </button>
                )}
              </div>

              {loadingComments ? (
                <Skeleton h={80} />
              ) : comments.length === 0 ? (
                <div style={{ color: "var(--muted)", padding: "24px 0", textAlign: "center" }}>
                  No comments yet. Be the first to share your thoughts!
                </div>
              ) : (
                comments.map(c => (
                  <div key={c.id} style={{ border: "1px solid var(--line)", borderRadius: 16, padding: 16, marginBottom: 12, background: "rgba(255,255,255,.02)" }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: "rgba(229,57,53,.3)", display: "grid", placeItems: "center", fontSize: ".82rem", fontWeight: 700, flexShrink: 0 }}>
                        {c.userName?.[0]?.toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <div style={{ fontWeight: 600, fontSize: ".88rem" }}>{c.userName}</div>
                          <div style={{ color: "var(--muted)", fontSize: ".76rem" }}>{new Date(c.createdAt).toLocaleDateString()}</div>
                        </div>
                        <div style={{ color: "var(--muted2)", lineHeight: 1.65 }}>{c.text}</div>
                        {(user?.id === c.userId || user?.role === "team") && (
                          <button style={{ marginTop: 8, color: "rgba(229,57,53,.7)", fontSize: ".78rem", background: "none", border: "none", cursor: "pointer" }} onClick={() => deleteComment(c.id)}>Delete</button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar – playlist */}
          <div className="lesson-player-playlist" style={{ position: "sticky", top: 100, border: "1px solid var(--line)", borderRadius: 24, background: "rgba(10,10,12,.9)", padding: 20, maxHeight: "calc(100vh - 120px)", overflowY: "auto" }}>
            <div className="dashboard-label">Course Playlist</div>
            <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "1.4rem", marginBottom: 16 }}>{course.title}</div>
            {course.modules?.map(mod => (
              <div key={mod.id} style={{ marginBottom: 16 }}>
                <div style={{ color: "var(--muted)", fontSize: ".76rem", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 8, paddingBottom: 8, borderBottom: "1px solid var(--line)" }}>{mod.title}</div>
                {mod.lessons?.map((l, idx) => (
                  <button key={l.id} onClick={() => onSelectLesson(course, { ...l, moduleTitle: mod.title })} style={{
                    display: "flex", gap: 10, alignItems: "center", width: "100%",
                    border: "none", borderRadius: 12, padding: "10px 12px", marginBottom: 6,
                    background: l.id === lesson.id ? "rgba(229,57,53,.15)" : "transparent",
                    borderLeft: l.id === lesson.id ? "2px solid var(--red)" : "2px solid transparent",
                    cursor: "pointer", textAlign: "left",
                  }}>
                    <span style={{ color: l.id === lesson.id ? "var(--red)" : "var(--muted)", fontSize: ".76rem", minWidth: 18 }}>{idx + 1}</span>
                    <span style={{ color: l.id === lesson.id ? "#fff" : "var(--muted2)", fontSize: ".88rem", lineHeight: 1.4 }}>{l.title}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Team Dashboard (Imported from ./components/dashboard/TeamDashboard.jsx) ──
function LegacyTeamDashboard({ user, onBack, showToast, onPortfolioChanged }) {
  const [activeNav, setActiveNav] = useState("dashboard");
  const [analytics, setAnalytics] = useState(null);
  const [portfolio, setPortfolio] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [courses, setCourses] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [settings, setSettings] = useState({ whatsappNumber: "", bookingUrl: "" });
  const [pricing, setPricing] = useState([]);
  const [loading, setLoading] = useState({});
  const [portForm, setPortForm] = useState({ title: "", service: "Video Editing", description: "", client: "", outcome: "" });
  const [portMedia, setPortMedia] = useState(null);
  const [testimonialForm, setTestimonialForm] = useState({ name: "", company: "", review: "", rating: "5", service: "Video Editing" });
  const [testimonialPhoto, setTestimonialPhoto] = useState(null);
  const [editingTestimonial, setEditingTestimonial] = useState(null);
  const [courseForm, setCourseForm] = useState({ title: "", category: "", description: "" });
  const [pricingForm, setPricingForm] = useState({ name: "", price: "", period: "", desc: "", features: "" });
  const [editingPricing, setEditingPricing] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [moduleTitle, setModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({ title: "", description: "", videoUrl: "", driveLink: "", resources: "", notes: "" });
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const portPhotoRef = useRef(null);
  const testimonialPhotoRef = useRef(null);
  const courseThumbnailRef = useRef(null);
  const lessonVideoRef = useRef(null);

  const setLoad = (key, val) => setLoading(p => ({ ...p, [key]: val }));

  const load = useCallback(async () => {
    try {
      const [analyticsRes, portfolioRes, testimonialsRes, coursesRes, inquiriesRes, settingsRes] = await Promise.all([
        api.getAnalytics().catch(() => ({ analytics: {} })),
        api.getPublicPortfolio().catch(() => ({ portfolio: [] })),
        api.getAllTestimonials().catch(() => ({ testimonials: [] })),
        api.getAllCourses().catch(() => ({ courses: [] })),
        api.getInquiries().catch(() => ({ inquiries: [] })),
        api.getSettings().catch(() => ({ settings: {} })),
        api.getPricing().catch(() => ({ pricing: [] })),
      ]);
      setAnalytics(analyticsRes.analytics);
      setPortfolio(portfolioRes.portfolio || []);
      setTestimonials(testimonialsRes.testimonials || []);
      setCourses(coursesRes.courses || []);
      setInquiries(inquiriesRes.inquiries || []);
      setPricing(pricingRes.pricing || pricingRes || []);
      const s = settingsRes.settings || {};
      setSettings({ whatsappNumber: s.whatsappNumber || s.whatsapp_number || "", bookingUrl: s.bookingUrl || s.booking_url || "" });
    } catch (e) {
      showToast(e.message || "Failed to load dashboard.");
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const selectedCourse = courses.find(c => c.id === selectedCourseId) || null;

  const addPortfolio = async () => {
    if (!portForm.title || !portForm.description) { showToast("Title and description are required."); return; }
    setLoad("port", true);
    try {
      const fd = new FormData();
      Object.entries(portForm).forEach(([k, v]) => fd.append(k, v));
      if (portMedia) fd.append("media", portMedia);
      await api.addPortfolio(fd);
      setPortForm({ title: "", service: "Video Editing", description: "", client: "", outcome: "" });
      setPortMedia(null);
      await load();
      await onPortfolioChanged?.();
      showToast("Portfolio item added!");
    } catch (e) { showToast(e.message || "Upload failed."); } finally { setLoad("port", false); }
  };

  const deletePortfolio = async (id) => {
    if (!confirm("Delete this portfolio item?")) return;
    try { await api.deletePortfolio(id); await load(); await onPortfolioChanged?.(); showToast("Deleted."); } catch (e) { showToast(e.message); }
  };

  const saveTestimonial = async () => {
    if (!testimonialForm.name || !testimonialForm.review) { showToast("Name and review required."); return; }
    setLoad("testi", true);
    try {
      const fd = new FormData();
      Object.entries(testimonialForm).forEach(([k, v]) => fd.append(k, v));
      if (testimonialPhoto) fd.append("photo", testimonialPhoto);
      if (editingTestimonial) {
        await api.updateTestimonial(editingTestimonial.id, fd);
      } else {
        await api.addTestimonialManage(fd);
      }
      setTestimonialForm({ name: "", company: "", review: "", rating: "5", service: "Video Editing" });
      setTestimonialPhoto(null);
      setEditingTestimonial(null);
      await load(); showToast(editingTestimonial ? "Updated." : "Testimonial added!");
    } catch (e) { showToast(e.message || "Failed."); } finally { setLoad("testi", false); }
  };

  const deleteTestimonial = async (id) => {
    if (!confirm("Delete this testimonial?")) return;
    try { await api.deleteTestimonialManage(id); await load(); showToast("Deleted."); } catch (e) { showToast(e.message); }
  };

  const createCourse = async () => {
    if (!courseForm.title) { showToast("Title required."); return; }
    try {
      const { course } = await api.createCourse(courseForm);
      setSelectedCourseId(course.id);
      setCourseForm({ title: "", category: "", description: "" });
      await load(); showToast("Course created!");
    } catch (e) { showToast(e.message); }
  };

  const togglePublish = async (course) => {
    try {
      await api.updateCourse(course.id, { ...course, published: !course.published });
      await load();
    } catch (e) { showToast(e.message); }
  };

  const deleteCourse = async (id) => {
    if (!confirm("Delete this course?")) return;
    try { await api.deleteCourse(id); setSelectedCourseId(null); await load(); showToast("Deleted."); } catch (e) { showToast(e.message); }
  };

  const uploadThumbnail = async (courseId, file) => {
    const fd = new FormData(); fd.append("thumbnail", file);
    try { await api.uploadCourseThumbnail(courseId, fd); await load(); showToast("Thumbnail uploaded!"); } catch (e) { showToast(e.message); }
  };

  const addModule = async () => {
    if (!moduleTitle.trim() || !selectedCourse) return;
    const modules = [...(selectedCourse.modules || []), { id: uid("mod"), title: moduleTitle.trim(), lessons: [] }];
    try { await api.updateCourse(selectedCourse.id, { ...selectedCourse, modules }); setModuleTitle(""); await load(); } catch (e) { showToast(e.message); }
  };

  const deleteModule = async (modId) => {
    if (!selectedCourse) return;
    const modules = selectedCourse.modules.filter(m => m.id !== modId);
    try { await api.updateCourse(selectedCourse.id, { ...selectedCourse, modules }); await load(); } catch (e) { showToast(e.message); }
  };

  const addLesson = async (modId) => {
    if (!lessonForm.title.trim() || !selectedCourse) return;
    setLoad("lesson", true);
    try {
      let videoUrl = lessonForm.videoUrl?.trim() || '';
      const driveLink = lessonForm.driveLink?.trim() || '';
      if (!videoUrl && driveLink) {
        videoUrl = driveLink;
      }
      const lessonId = uid("les");
      if (videoFile && !driveLink) {
        if (videoFile.size > 50 * 1024 * 1024) {
          const chunkRes = await api.uploadFileInChunks(videoFile, { folder: 'courses/videos' });
          videoUrl = chunkRes.url;
        } else {
          const fd = new FormData(); fd.append("video", videoFile);
          const { url } = await api.uploadLessonVideo(selectedCourse.id, lessonId, fd);
          videoUrl = url;
        }
      }
      const lesson = { id: lessonId, ...lessonForm, videoUrl };
      const modules = selectedCourse.modules.map(m => m.id === modId ? { ...m, lessons: [...(m.lessons || []), lesson] } : m);
      await api.updateCourse(selectedCourse.id, { ...selectedCourse, modules });
      setLessonForm({ title: "", description: "", videoUrl: "", driveLink: "", resources: "", notes: "" });
      setVideoFile(null);
      await load(); showToast("Lesson added!");
    } catch (e) { showToast(e.message); } finally { setLoad("lesson", false); }
  };

  const deleteLesson = async (modId, lessonId) => {
    if (!selectedCourse) return;
    const modules = selectedCourse.modules.map(m => m.id === modId ? { ...m, lessons: m.lessons.filter(l => l.id !== lessonId) } : m);
    try { await api.updateCourse(selectedCourse.id, { ...selectedCourse, modules }); await load(); } catch (e) { showToast(e.message); }
  };

  const saveSettings = async () => {
    try { await api.updateSettings(settings); showToast("Settings saved."); } catch (e) { showToast(e.message); }
  };

  const savePricing = async () => {
    if (!pricingForm.name || !pricingForm.price) { showToast("Name and price required."); return; }
    try {
      const payload = {
        ...pricingForm,
        features: pricingForm.features.split("\n").map(s => s.trim()).filter(Boolean)
      };
      if (editingPricing) {
        await api.updatePricing(editingPricing.id, payload);
      } else {
        await api.createPricing(payload);
      }
      setPricingForm({ name: "", price: "", period: "", desc: "", features: "" });
      setEditingPricing(null);
      await load(); showToast(editingPricing ? "Pricing updated." : "Pricing added!");
    } catch (e) { showToast(e.message); }
  };

  const deletePricing = async (id) => {
    if (!confirm("Delete this pricing tier?")) return;
    try { await api.deletePricing(id); await load(); showToast("Deleted."); } catch (e) { showToast(e.message); }
  };

  const navItems = ["dashboard", "portfolio", "courses", "testimonials", "pricing", "requests", "settings"];

  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src={LOGO_URL} alt={COMPANY_NAME} />
          <div><div className="bn" style={{ fontSize: "1.1rem", letterSpacing: ".2em" }}>{COMPANY_NAME.toUpperCase()}</div><div style={{ color: "var(--muted)", fontSize: ".76rem" }}>Team Dashboard</div></div>
        </div>
        <button className="btn-ghost" style={{ width: "100%", marginBottom: 16 }} onClick={onBack}>Exit Dashboard</button>
        {navItems.map((k) => (
          <button key={k} className={`snav-btn ${activeNav === k ? "active" : ""}`} onClick={() => setActiveNav(k)}>
            {k === "dashboard" ? "📊" : k === "portfolio" ? "🎬" : k === "courses" ? "📚" : k === "testimonials" ? "⭐" : k === "pricing" ? "💳" : k === "requests" ? "📬" : "⚙️"} {k[0].toUpperCase() + k.slice(1)}
          </button>
        ))}
      </aside>
      <div className="workspace-content">
        <div className="ws-header">
          <div className="ws-title">Team Admin</div>
          <div style={{ color: "var(--muted)" }}>Logged in as {user?.name}</div>
        </div>

        {/* Dashboard overview */}
        {activeNav === "dashboard" && (
          <div className="category-grid">
            {[
              { title: "Portfolio Items", value: analytics?.portfolioCount || portfolio.length },
              { title: "Published Courses", value: analytics?.publishedCourses || 0 },
              { title: "Total Inquiries", value: analytics?.inquiryCount || inquiries.length },
              { title: "Testimonials", value: analytics?.testimonialCount || testimonials.length },
              { title: "Course Views", value: analytics?.totalCourseViews || 0 },
              { title: "New Inquiries", value: analytics?.newInquiries || 0 },
            ].map(stat => (
              <div className="category-card" key={stat.title}>
                <h3>{stat.title}</h3>
                <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "2.4rem", color: "var(--red)", marginTop: 8 }}>{stat.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Portfolio */}
        {activeNav === "portfolio" && (
          <>
            <div className="port-upload-form">
              <h3 className="bn" style={{ fontSize: "1.4rem", marginBottom: 18 }}>Upload Portfolio Item</h3>
              <div className="msf-grid">
                <div className="field"><label>Title *</label><input value={portForm.title} onChange={(e) => setPortForm({ ...portForm, title: e.target.value })} placeholder="Project title" /></div>
                <div className="field"><label>Service</label>
                  <select value={portForm.service} onChange={(e) => setPortForm({ ...portForm, service: e.target.value })}>
                    {SERVICE_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="field"><label>Description *</label><textarea value={portForm.description} onChange={(e) => setPortForm({ ...portForm, description: e.target.value })} /></div>
              <div className="msf-grid">
                <div className="field"><label>Client</label><input value={portForm.client} onChange={(e) => setPortForm({ ...portForm, client: e.target.value })} /></div>
                <div className="field"><label>Key Outcome</label><input value={portForm.outcome} onChange={(e) => setPortForm({ ...portForm, outcome: e.target.value })} placeholder="e.g. 2x Revenue" /></div>
              </div>
              <div className="field"><label>Upload Media (Video / Image)</label>
                <div className="drop-zone" style={{ position: "relative" }}>
                  <div style={{ fontSize: "2rem", marginBottom: 8 }}>📤</div>
                  <div style={{ fontSize: ".88rem", color: "var(--muted)" }}>{portMedia ? portMedia.name : "Click to upload"}</div>
                  <input ref={portPhotoRef} type="file" accept="video/*,image/*" style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} onChange={(e) => setPortMedia(e.target.files?.[0] || null)} />
                </div>
              </div>
              <button className="btn-primary" onClick={addPortfolio} disabled={loading.port}>{loading.port ? "Uploading…" : "Save Portfolio Item ✓"}</button>
            </div>
            {portfolio.length === 0 ? (
              <div style={{ display: "grid" }}><EmptyState icon="🎬" title="No portfolio items yet." sub="Upload your first item above." /></div>
            ) : (
              <div className="portfolio-grid">
                {portfolio.map(item => (
                  <div key={item.id} className="port-card">
                    <div className="port-media" style={{ height: 200 }}>
                      {item.mediaType === "video" && item.mediaUrl ? (
                        <video src={mediaUrl(item.mediaUrl)} style={{ width: "100%", height: "100%", objectFit: "cover" }} muted playsInline preload="metadata" />
                      ) : item.mediaUrl ? (
                        <img src={mediaUrl(item.mediaUrl)} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
                      ) : (
                        <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", fontSize: "3rem" }}>🎬</div>
                      )}
                      <div className="port-tag">{item.service}</div>
                    </div>
                    <div className="port-body">
                      <div className="port-client">{item.client}</div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      <button className="btn-ghost" style={{ width: "100%", marginTop: 8 }} onClick={() => deletePortfolio(item.id)}>🗑 Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Courses */}
        {activeNav === "courses" && (
          <>
            <div className="port-upload-form">
              <h3 className="bn" style={{ fontSize: "1.4rem", marginBottom: 18 }}>Create Course</h3>
              <div className="msf-grid">
                <div className="field"><label>Title *</label><input value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} /></div>
                <div className="field"><label>Category</label><input value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} placeholder="e.g. Web Development" /></div>
              </div>
              <div className="field"><label>Description</label><textarea value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} /></div>
              <button className="btn-primary" onClick={createCourse}>Create Course</button>
            </div>
            <div className="category-grid">
              {courses.map(course => (
                <button key={course.id} className={`category-card ${selectedCourseId === course.id ? "active" : ""}`} onClick={() => setSelectedCourseId(course.id)} style={{ textAlign: "left", cursor: "pointer" }}>
                  {course.thumbnail && <img src={mediaUrl(course.thumbnail)} alt={course.title} style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 12, marginBottom: 12 }} loading="lazy" />}
                  <h3>{course.title}</h3>
                  <ul>
                    <li>{course.category}</li>
                    <li>{course.published ? "✅ Published" : "⬜ Draft"}</li>
                    <li>{course.modules?.length || 0} modules</li>
                  </ul>
                </button>
              ))}
            </div>
            {selectedCourse && (
              <div className="dashboard-card" style={{ marginTop: 20 }}>
                <div className="dashboard-card-head">
                  <h3>{selectedCourse.title}</h3>
                  <span className="dashboard-pill">{selectedCourse.published ? "Published" : "Draft"}</span>
                </div>
                <p style={{ color: "var(--muted)", marginTop: 8 }}>{selectedCourse.description}</p>
                {/* Thumbnail upload */}
                <div className="field" style={{ marginTop: 16 }}>
                  <label>Thumbnail</label>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    {selectedCourse.thumbnail && <img src={mediaUrl(selectedCourse.thumbnail)} alt="thumb" style={{ width: 80, height: 56, objectFit: "cover", borderRadius: 8 }} />}
                    <input ref={courseThumbnailRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadThumbnail(selectedCourse.id, f); }} />
                    <button className="btn-ghost" style={{ fontSize: ".82rem" }} onClick={() => courseThumbnailRef.current?.click()}>📷 Upload Thumbnail</button>
                  </div>
                </div>
                <div className="profile-actions" style={{ marginTop: 14 }}>
                  <button className="btn-ghost" onClick={() => togglePublish(selectedCourse)}>{selectedCourse.published ? "Unpublish" : "Publish"}</button>
                  <button className="btn-ghost" style={{ color: "#fca5a5" }} onClick={() => deleteCourse(selectedCourse.id)}>Delete Course</button>
                </div>
                {/* Add module */}
                <div className="why-card" style={{ marginTop: 18 }}>
                  <h4>Add Module</h4>
                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    <input value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} placeholder="Module title" style={{ flex: 1, border: "1px solid var(--line2)", borderRadius: 10, background: "rgba(255,255,255,.05)", color: "#fff", padding: "10px 14px", outline: "none" }} />
                    <button className="btn-primary" onClick={addModule}>Add</button>
                  </div>
                </div>
                {/* Modules */}
                <div className="why-grid" style={{ marginTop: 18 }}>
                  {(selectedCourse.modules || []).map((mod) => (
                    <div className="why-card" key={mod.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h4>{mod.title}</h4>
                        <button className="btn-ghost" style={{ fontSize: ".78rem", color: "#fca5a5" }} onClick={() => deleteModule(mod.id)}>Delete Module</button>
                      </div>
                      {(mod.lessons || []).map((lesson) => (
                        <div key={lesson.id} className="learning-notes" style={{ marginTop: 10 }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <strong>{lesson.title}</strong>
                            <button className="btn-ghost" style={{ fontSize: ".76rem", color: "#fca5a5" }} onClick={() => deleteLesson(mod.id, lesson.id)}>Delete</button>
                          </div>
                          {lesson.description && <p style={{ marginTop: 4, color: "var(--muted)", fontSize: ".84rem" }}>{lesson.description}</p>}
                        </div>
                      ))}
                      {/* Add lesson form */}
                      <div style={{ marginTop: 14, background: "rgba(255,255,255,.03)", borderRadius: 14, padding: 16 }}>
                        <div style={{ fontSize: ".76rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>Add Lesson</div>
                        <div className="field"><input value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} placeholder="Lesson title *" /></div>
                        <div className="field"><textarea value={lessonForm.description} onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })} placeholder="Description" style={{ minHeight: 60 }} /></div>
                        <div className="field"><input value={lessonForm.videoUrl} onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })} placeholder="Video URL (YouTube / Google Drive / direct)" /></div>
                        <div className="field"><input value={lessonForm.driveLink} onChange={(e) => setLessonForm({ ...lessonForm, driveLink: e.target.value })} placeholder="Google Drive resources link" /></div>
                        <div className="field"><textarea value={lessonForm.notes} onChange={(e) => setLessonForm({ ...lessonForm, notes: e.target.value })} placeholder="Lesson notes" style={{ minHeight: 60 }} /></div>
                        <div className="field">
                          <label>Or upload video file</label>
                          <input ref={lessonVideoRef} type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
                          {videoFile && <div style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: 4 }}>Selected: {videoFile.name}</div>}
                        </div>
                        <button className="btn-primary" onClick={() => addLesson(mod.id)} disabled={loading.lesson}>
                          {loading.lesson ? "Adding…" : "Add Lesson ✓"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Testimonials */}
        {activeNav === "testimonials" && (
          <>
            <div className="port-upload-form">
              <h3 className="bn" style={{ fontSize: "1.4rem", marginBottom: 18 }}>{editingTestimonial ? "Edit Testimonial" : "Add Testimonial"}</h3>
              <div className="msf-grid">
                <div className="field"><label>Client Name *</label><input value={testimonialForm.name} onChange={(e) => setTestimonialForm({ ...testimonialForm, name: e.target.value })} /></div>
                <div className="field"><label>Company / Role</label><input value={testimonialForm.company} onChange={(e) => setTestimonialForm({ ...testimonialForm, company: e.target.value })} /></div>
              </div>
              <div className="field"><label>Review *</label><textarea value={testimonialForm.review} onChange={(e) => setTestimonialForm({ ...testimonialForm, review: e.target.value })} /></div>
              <div className="msf-grid">
                <div className="field"><label>Rating (1-5)</label>
                  <select value={testimonialForm.rating} onChange={(e) => setTestimonialForm({ ...testimonialForm, rating: e.target.value })}>
                    {["5","4","3","2","1"].map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div className="field"><label>Service</label>
                  <select value={testimonialForm.service} onChange={(e) => setTestimonialForm({ ...testimonialForm, service: e.target.value })}>
                    {SERVICE_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Client Photo</label>
                <input ref={testimonialPhotoRef} type="file" accept="image/*" onChange={(e) => setTestimonialPhoto(e.target.files?.[0] || null)} />
                {testimonialPhoto && <div style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: 4 }}>{testimonialPhoto.name}</div>}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-primary" onClick={saveTestimonial} disabled={loading.testi}>{loading.testi ? "Saving…" : editingTestimonial ? "Update ✓" : "Save ✓"}</button>
                {editingTestimonial && <button className="btn-ghost" onClick={() => { setEditingTestimonial(null); setTestimonialForm({ name: "", company: "", review: "", rating: "5", service: "Video Editing" }); }}>Cancel</button>}
              </div>
            </div>
            {testimonials.length === 0 ? (
              <div style={{ display: "grid" }}><EmptyState icon="⭐" title="No testimonials yet." sub="Add your first testimonial above." /></div>
            ) : (
              <div className="testimonials-grid">
                {testimonials.map(t => (
                  <div key={t.id} className="testi-card">
                    <div className="testi-stars">{"★".repeat(t.rating || 5)}</div>
                    <p className="testi-quote">"{t.quote}"</p>
                    <div className="testi-author">
                      {t.photo ? <img src={mediaUrl(t.photo)} alt={t.name} style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover" }} /> : <div className="testi-avatar">{t.initials}</div>}
                      <div><div className="testi-name">{t.name}</div><div className="testi-biz">{t.biz}</div></div>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button className="btn-ghost" style={{ fontSize: ".78rem" }} onClick={() => { setEditingTestimonial(t); setTestimonialForm({ name: t.name, company: t.biz || "", review: t.quote, rating: String(t.rating || 5), service: t.tag || "Video Editing" }); setActiveNav("testimonials"); }}>Edit</button>
                      <button className="btn-ghost" style={{ fontSize: ".78rem", color: "#fca5a5" }} onClick={() => deleteTestimonial(t.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Requests / Inquiries */}
        {activeNav === "requests" && (
          <div className="dashboard-card">
            {inquiries.length === 0 ? (
              <EmptyState icon="📬" title="No inquiries yet." sub="Client inquiries submitted through the Start Project form will appear here." />
            ) : inquiries.map(inq => (
              <div key={inq.id} className="why-card" style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <h4>{inq.name}</h4>
                  <span className={`proj-status ${inq.status === "New" ? "status-new" : inq.status === "Contacted" ? "status-active" : "status-done"}`}>{inq.status}</span>
                </div>
                <p style={{ color: "var(--muted)", fontSize: ".88rem", marginBottom: 4 }}>{inq.email} · {inq.phone} · {inq.company}</p>
                <p style={{ color: "var(--muted)", fontSize: ".88rem", marginBottom: 4 }}>{inq.service} · {inq.budget}</p>
                <p style={{ color: "var(--muted)", fontSize: ".88rem", lineHeight: 1.6, marginBottom: 12 }}>{inq.description}</p>
                <div className="profile-actions">
                  <button className="btn-ghost" style={{ fontSize: ".82rem" }} onClick={async () => { await api.updateInquiry(inq.id, "Contacted"); await load(); }}>Mark Contacted</button>
                  <button className="btn-ghost" style={{ fontSize: ".82rem" }} onClick={async () => { await api.updateInquiry(inq.id, "Closed"); await load(); }}>Mark Closed</button>
                  <button className="btn-ghost" style={{ fontSize: ".82rem", color: "#fca5a5" }} onClick={async () => { if (confirm("Delete inquiry?")) { await api.deleteInquiry(inq.id); await load(); } }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pricing */}
        {activeNav === "pricing" && (
          <>
            <div className="port-upload-form">
              <h3 className="bn" style={{ fontSize: "1.4rem", marginBottom: 18 }}>{editingPricing ? "Edit Pricing Tier" : "Add Pricing Tier"}</h3>
              <div className="msf-grid">
                <div className="field"><label>Plan Name *</label><input value={pricingForm.name} onChange={(e) => setPricingForm({ ...pricingForm, name: e.target.value })} placeholder="e.g. STARTUP ENGINE" /></div>
                <div className="field"><label>Price *</label><input value={pricingForm.price} onChange={(e) => setPricingForm({ ...pricingForm, price: e.target.value })} placeholder="e.g. $24,999" /></div>
              </div>
              <div className="msf-grid">
                <div className="field"><label>Period</label><input value={pricingForm.period} onChange={(e) => setPricingForm({ ...pricingForm, period: e.target.value })} placeholder="e.g. per project" /></div>
              </div>
              <div className="field"><label>Description</label><textarea value={pricingForm.desc} onChange={(e) => setPricingForm({ ...pricingForm, desc: e.target.value })} placeholder="Ideal for landing pages..." style={{ minHeight: 60 }} /></div>
              <div className="field"><label>Features (one per line)</label><textarea value={pricingForm.features} onChange={(e) => setPricingForm({ ...pricingForm, features: e.target.value })} placeholder="Single Page Ultra Web App&#10;Custom 60 FPS Animations" style={{ minHeight: 100 }} /></div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-primary" onClick={savePricing}>{editingPricing ? "Update Pricing ✓" : "Add Pricing ✓"}</button>
                {editingPricing && <button className="btn-ghost" onClick={() => { setEditingPricing(null); setPricingForm({ name: "", price: "", period: "", desc: "", features: "" }); }}>Cancel</button>}
              </div>
            </div>
            {pricing.length === 0 ? (
              <div style={{ display: "grid" }}><EmptyState icon="💳" title="No pricing tiers." sub="Add your first pricing tier above." /></div>
            ) : (
              <div className="category-grid">
                {pricing.map(p => (
                  <div key={p.id} className="category-card" style={{ textAlign: "left" }}>
                    <h3>{p.name}</h3>
                    <div style={{ color: "var(--red)", fontSize: "1.6rem", fontFamily: "'Bebas Neue',sans-serif", margin: "8px 0" }}>{p.price} <span style={{ fontSize: "1rem", color: "var(--muted)" }}>/ {p.period}</span></div>
                    <p style={{ fontSize: ".88rem", color: "var(--muted)", marginBottom: 12 }}>{p.desc}</p>
                    <ul style={{ paddingLeft: 16, fontSize: ".84rem", color: "var(--line)", marginBottom: 16 }}>
                      {(p.features || []).map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn-ghost" style={{ fontSize: ".78rem" }} onClick={() => { setEditingPricing(p); setPricingForm({ name: p.name, price: p.price, period: p.period || "", desc: p.desc || "", features: (p.features || []).join("\n") }); }}>Edit</button>
                      <button className="btn-ghost" style={{ fontSize: ".78rem", color: "#fca5a5" }} onClick={() => deletePricing(p.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Settings */}
        {activeNav === "settings" && (
          <div className="port-upload-form">
            <h3 className="bn" style={{ fontSize: "1.4rem", marginBottom: 18 }}>Site Settings</h3>
            <div className="field"><label>WhatsApp Number</label><input value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} placeholder="+919416085060" /></div>
            <div className="field"><label>Discovery Call / Booking Link</label><input value={settings.bookingUrl} onChange={(e) => setSettings({ ...settings, bookingUrl: e.target.value })} placeholder="https://calendly.com/..." /></div>
            <button className="btn-primary" onClick={saveSettings}>Save Settings ✓</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [selectedService, setSelectedService] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null); // { plan, service }
  const [showInquiry, setShowInquiry] = useState(false);
  const [enquiryContext, setEnquiryContext] = useState({ division: 'software', type: '', title: '' });
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedProductObj, setSelectedProductObj] = useState(null);
  const [selectedWorkId, setSelectedWorkId] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationUser, setVerificationUser] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [toast, setToast] = useState({ show: false, msg: "" });
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [products, setProducts] = useState([]);
  const [portfolioFilter, setPortfolioFilter] = useState("All");
  const [testimonials, setTestimonials] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [skills, setSkills] = useState([]);
  const [homeCourses, setHomeCourses] = useState([]);
  const [deepLinkCourseId, setDeepLinkCourseId] = useState(null);
  const [deepLinkLessonId, setDeepLinkLessonId] = useState(null);
  const [settings, setSettings] = useState({ whatsappNumber: "+919416085060", bookingUrl: "https://calendly.com/" });
  const [dataLoading, setDataLoading] = useState(true);
  const toastTimer = useRef(null);

  const refreshPortfolio = useCallback(async () => {
    const result = await api.getPublicPortfolio();
    const newestFirst = [...(result.portfolio || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    setPortfolio(newestFirst);
    return newestFirst;
  }, []);

  const refreshProducts = useCallback(async () => {
    const result = await api.getProducts();
    const list = [...(result.products || [])];
    setProducts(list);
    return list;
  }, []);

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, msg });
    toastTimer.current = setTimeout(() => setToast({ show: false, msg: "" }), 3000);
  }, []);

  // Restore session from token
  useEffect(() => {
    const restoreSession = async () => {
      // Clear legacy localStorage token so closed-browser visits start logged out
      try { localStorage.removeItem('realmedia_token'); } catch (e) {}
      const token = getToken();
      if (!token) {
        setSession(null);
        setSessionLoading(false);
        return;
      }
      try {
        const data = await api.me();
        if (data?.user) {
          const user = { ...data.user };
          setSession(user);
          if (user.role === "team") setPage("team");
        } else {
          setToken(null);
          setSession(null);
        }
      } catch {
        setToken(null);
        setSession(null);
      } finally {
        setSessionLoading(false);
      }
    };
    restoreSession();
  }, []);

  // Handle Google redirect result
  useEffect(() => {
    handleGoogleRedirectResult().then(async (res) => {
      if (!res?.idToken) return;
      try {
        const data = await api.loginGoogleLearner({ idToken: res.idToken, picture: res.user?.photoURL });
        setToken(data.accessToken || data.token);
        setSession(data.user);
        setShowAuth(false);
        if (data.user?.role === "team") {
          setPage("team");
          showToast("Signed in as Admin.");
        } else {
          setPage("learning");
          showToast("Signed in with Google.");
        }
      } catch (e) {
        showToast(e.message || "Google login failed.");
      }
    }).catch(() => {});
  }, [showToast]);

  // Load public data (portfolio, testimonials, settings, skills)
  useEffect(() => {
    const loadPublicData = async () => {
      setDataLoading(true);
      try {
        const [portRes, prodRes, testiRes, settingsRes, pricingRes, coursesRes, skillsRes] = await Promise.all([
          api.getPublicPortfolio().catch(() => ({ portfolio: [] })),
          api.getProducts().catch(() => ({ products: [] })),
          api.getTestimonials().catch(() => ({ testimonials: [] })),
          api.getSettings().catch(() => ({ settings: {} })),
          api.getPricing().catch(() => ({ pricing: [] })),
          api.getCourses().catch(() => ({ courses: [] })),
          api.getSkills().catch(() => ({ skills: [] })),
        ]);
        setPortfolio([...(portRes.portfolio || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
        setProducts(prodRes.products || []);
        setTestimonials(testiRes.testimonials || []);
        setPricing(pricingRes.pricing || pricingRes || []);
        setHomeCourses(coursesRes.courses || []);
        setSkills(skillsRes.skills || []);
        const s = settingsRes.settings || {};
        setSettings({
          whatsappNumber: s.whatsappNumber || s.whatsapp_number || "+919416085060",
          bookingUrl: s.bookingUrl || s.booking_url || "https://calendly.com/",
        });
      } catch { /* silent – use defaults */ } finally {
        setDataLoading(false);
      }
    };
    loadPublicData();
  }, []);

  // Keep public portfolio and products views current after an upload in another dashboard tab.
  useEffect(() => {
    const refresh = () => {
      refreshPortfolio().catch(() => {});
      refreshProducts().catch(() => {});
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("portfolio:changed", refresh);
    window.addEventListener("products:changed", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("portfolio:changed", refresh);
      window.removeEventListener("products:changed", refresh);
    };
  }, [refreshPortfolio, refreshProducts]);

  // Keep skills current when updated in the admin CMS
  useEffect(() => {
    const refreshSkills = () => api.getSkills().then(res => setSkills(res.skills || [])).catch(() => {});
    window.addEventListener("skills:changed", refreshSkills);
    return () => window.removeEventListener("skills:changed", refreshSkills);
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      let rawPath = '';
      try {
        rawPath = decodeURIComponent(window.location.pathname || '').trim();
      } catch (_) {
        rawPath = window.location.pathname || '';
      }

      const searchParams = new URLSearchParams(window.location.search);
      const pageParam = searchParams.get('page');
      const courseIdParam = searchParams.get('courseId');
      const lessonIdParam = searchParams.get('lessonId');

      // 1. Check query parameters first (e.g. ?page=learning&courseId=...&lessonId=...)
      if (courseIdParam || pageParam === 'learning' || pageParam === 'academy') {
        if (courseIdParam) setDeepLinkCourseId(courseIdParam);
        if (lessonIdParam) setDeepLinkLessonId(lessonIdParam);
        setPage('academy');
        return;
      }
      const queryPage = pageKeyForQuery(pageParam);
      if (queryPage) { setPage(queryPage); return; }
      if (pageParam) {
        setPage(pageParam === 'home' ? 'home' : '404');
        return;
      }

      // /login: show Home with the existing login modal open (skipped when already signed in)
      if (rawPath === LOGIN_PATH) {
        setPage('home');
        if (getToken()) window.history.replaceState({}, '', '/');
        else setShowAuth(true);
        return;
      }

      // 2. Root pathname shows Home
      if (rawPath === '/' || rawPath === '') {
        setPage('home');
        return;
      }

      // 3. Service details route
      const serviceMatch = rawPath.match(/^\/services\/([^/]+)$/);
      if (serviceMatch) {
        const slug = serviceMatch[1];
        const foundInPublic = PUBLIC_SERVICES.find((item) => serviceSlug(item.title) === slug);
        const foundInSkills = skills.find((item) => serviceSlug(item.title) === slug);
        const matched = foundInPublic || foundInSkills;

        if (matched) {
          setSelectedService(matched.title);
          setPage("service");
        } else {
          setPage("404");
        }
        return;
      }

      const prodMatch = rawPath.match(/^\/products\/([^/]+)$/);
      if (prodMatch) {
        setSelectedProductId(decodeURIComponent(prodMatch[1]));
        setPage("product-detail");
        return;
      }

      const workMatch = rawPath.match(/^\/work\/([^/]+)$/);
      if (workMatch) {
        setSelectedWorkId(decodeURIComponent(workMatch[1]));
        setPage("work-detail");
        return;
      }

      // 4. Dedicated multi-page routes & preserved legacy paths
      const pathPage = pageKeyForPath(rawPath.replace(/\/+$/, ''));
      if (pathPage) { setPage(pathPage); return; }

      // 5. Catch accidentally shared video text in pathname (e.g. /%20Watch%20"What%20REALLY%20Happens...)
      const lowerPath = rawPath.toLowerCase();
      if (lowerPath.includes('watch') || lowerPath.includes('lesson') || lowerPath.includes('video') || lowerPath.includes('course')) {
        window.history.replaceState({}, '', '/academy');
        setPage('academy');
        return;
      }

      setPage("404");
    };

    syncRoute();
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, [skills]);

  // /login: once the login modal has been shown and then closed (or the user is
  // already signed in), drop /login from the address bar so a refresh doesn't reopen it.
  const loginModalShownRef = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined" || window.location.pathname !== LOGIN_PATH) return;
    if (showAuth) { loginModalShownRef.current = true; return; }
    if (loginModalShownRef.current) {
      loginModalShownRef.current = false;
      window.history.replaceState({}, "", "/");
    }
  }, [showAuth]);

  // Load notifications when session is learner
  useEffect(() => {
    if (!session || session.role !== "learner") return;
    api.getNotifications().then(res => setNotifications(res.notifications || [])).catch(() => {});
  }, [session]);

  const onLogin = async (payload) => {
    const data = await api.loginLearner({ name: payload.name, email: payload.email, phone: payload.phone, password: payload.password, mode: payload.mode });
    setToken(data.accessToken || data.token);
    
    const user = data.user;
    if (!user.isEmailVerified || (!user.isPhoneVerified && user.phone)) {
      setVerificationUser(user);
      setShowAuth(false);
      setShowVerification(true);
      // Automatically send OTPs
      if (!user.isEmailVerified) api.sendVerification({ type: 'email' }).catch(console.error);
      if (!user.isPhoneVerified && user.phone) api.sendVerification({ type: 'phone' }).catch(console.error);
    } else {
      setSession(user);
      setShowAuth(false);
      showToast(`Welcome${payload.mode === "register" ? " to Assets Weber" : " back"}, ${user.name}!`);
    }
  };

  const onGoogleLogin = async () => {
    const res = await signInWithGoogle();
    if (!res?.idToken) return;
    const data = await api.loginGoogleLearner({ idToken: res.idToken, picture: res.user?.photoURL });
    if (!data || (!data.accessToken && !data.token)) {
      throw new Error(data?.message || "Google auth failed.");
    }
    setToken(data.accessToken || data.token);
    setSession(data.user);
    setShowAuth(false);
    // If user has team role (admin), go to team dashboard
    if (data.user?.role === "team") {
      setPage("team");
      showToast(`Welcome back, Admin!`);
    } else {
      showToast(`Welcome back, ${data.user?.name || "Learner"}!`);
    }
  };

  const onLogout = async () => {
    try { await api.logout(); } catch { /* silent */ }
    try { await logoutFirebase(); } catch { /* silent */ }
    setToken(null);
    setSession(null);
    setNotifications([]);
    setPage("home");
    showToast("Signed out.");
  };

  const markNotificationsRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch { /* silent */ }
  };

  const switchToClientMode = async () => {
    try {
      if (session?.role === 'team') {
        setPage("client-portal");
        showToast("Opened Client Portal (Admin View).");
        return;
      }
      const res = await api.switchMode('client');
      if (res?.user) setSession(res.user);
      if (res?.accessToken) setToken(res.accessToken);
      setPage("client-portal");
      showToast("Switched to Client Portal! Browse skills and track orders.");
    } catch (e) {
      if (session && session.role !== 'team') setSession({ ...session, role: 'client' });
      setPage("client-portal");
      showToast("Switched to Client Portal.");
    }
  };

  const switchToStudentMode = async () => {
    try {
      if (session?.role === 'team') {
        setPage("profile");
        showToast("Opened Student Profile (Admin View).");
        return;
      }
      const res = await api.switchMode('learner');
      if (res?.user) setSession(res.user);
      if (res?.accessToken) setToken(res.accessToken);
      setPage("profile");
      showToast("Switched to Student Profile.");
    } catch (e) {
      if (session && session.role !== 'team') setSession({ ...session, role: 'learner' });
      setPage("profile");
      showToast("Switched to Student Profile.");
    }
  };

  const openCustomEnquiry = (division = 'software', type = '', title = '') => {
    setEnquiryContext({ division, type, title });
    setShowInquiry(true);
  };

  const requestPage = (target, explicitPath, itemData = null) => {
    const normalized = normalizePageKey(target);
    if (normalized === 'product-detail') {
      if (itemData) {
        setSelectedProductObj(itemData);
        setSelectedProductId(itemData.slug || itemData.id);
      } else if (explicitPath && explicitPath.startsWith('/products/')) {
        setSelectedProductId(decodeURIComponent(explicitPath.replace('/products/', '')));
      }
    }
    if (normalized === 'work-detail') {
      if (itemData) setSelectedWorkId(itemData.slug || itemData.id);
      else if (explicitPath && explicitPath.startsWith('/work/')) {
        setSelectedWorkId(decodeURIComponent(explicitPath.replace('/work/', '')));
      }
    } else if (normalized === 'work') {
      setSelectedWorkId(null);
    }
    setPage(normalized);
    const nextUrl = explicitPath || pathForPageKey(normalized) || "/";
    if (typeof window !== "undefined" && (window.location.pathname + window.location.search) !== nextUrl) {
      window.history.pushState({}, "", nextUrl);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const openService = (title) => {
    setSelectedService(title);
    setPage("service");
    window.history.pushState({}, "", `/services/${serviceSlug(title)}`);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const [booting, setBooting] = useState(true);

  const unreadCount = notifications.filter(n => !n.read).length;
  const filteredPortfolio = portfolioFilter === "All" ? portfolio : portfolio.filter((item) => item.service === portfolioFilter);

  return (
    <GlobalErrorBoundary>
    <CartProvider products={products} showToast={showToast}>
    <>
      <style>{styles}</style>
      <style>{`
        @keyframes skeletonShimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        .page--home { padding-top: 0 !important; }
      `}</style>

      {/* 2045 OS Booting Screen */}
      {booting && <OSBootLoader onComplete={() => setBooting(false)} />}

      {/* Custom Engineering Cursor & Legacy Subpage Volumetric Background */}
      <FuturisticCursor />
      {["services", "service", "pricing", "process", "testimonials"].includes(page) && <FuturisticBackground />}

      <div className={`site-shell ${showAuth || showVerification ? "site-shell--blurred" : ""}`} data-page={page}>
        <Toast msg={toast.msg} show={toast.show} />

        {/* Floating Engineering HUD Navbar (Real Separate Pages) */}
        <FuturisticNavbar
          page={page}
          onNavigate={requestPage}
          session={session}
          onOpenAuth={() => setShowAuth(true)}
          onLogout={onLogout}
          onStartProject={() => openCustomEnquiry('software')}
          onOpenNotifications={() => setShowNotifications(v => !v)}
          unreadCount={unreadCount}
        />

        {/* Notification panel */}
        {showNotifications && (
          <NotificationsPanel
            notifications={notifications}
            onClose={() => setShowNotifications(false)}
            onMarkRead={markNotificationsRead}
          />
        )}

        {/* Pages */}
        {session?.role === "team" && page === "team" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <TeamDashboard
              user={session}
              onBack={() => requestPage("home", "/")}
              showToast={showToast}
              onPortfolioChanged={async () => { await refreshPortfolio(); window.dispatchEvent(new Event("portfolio:changed")); }}
              onProductsChanged={async () => { await refreshProducts(); window.dispatchEvent(new Event("products:changed")); }}
            />
          </div>
        ) : page === "learning" || page === "academy" ? (
          <div className="page" key="learning-page" style={{ paddingTop: 0, backgroundColor: "#050505" }}>
            <AcademyPage
              user={session}
              showToast={showToast}
              initialCourseId={deepLinkCourseId}
              initialLessonId={deepLinkLessonId}
              onRequireAuth={() => setShowAuth(true)}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "order-status" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <OrderStatusPage
              user={session}
              showToast={showToast}
              onNavigate={requestPage}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "client-portal" || page === "orders" || (page === "profile" && session?.role === "client") ? (
          <div className="page" style={{ paddingTop: 0 }}>
            {session ? (
              <ErrorBoundary fallbackTitle="CLIENT PORTAL SYSTEM">
                <ClientPortal
                  user={session}
                  onBackToStudent={switchToStudentMode}
                  showToast={showToast}
                  onStartCustomProject={(div) => openCustomEnquiry(div || 'software')}
                />
              </ErrorBoundary>
            ) : (
              <div className="section" style={{ paddingTop: 140 }}>
                <div className="section-inner">
                  <p style={{ color: "var(--muted)" }}>Please login to access the Client Portal.</p>
                  <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => setShowAuth(true)}>Login</button>
                </div>
              </div>
            )}
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "profile" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            {session?.role === "learner" || session?.role === "team" ? (
              <StudentProfilePage
                user={session}
                onUserUpdated={setSession}
                onNavigate={requestPage}
                onOpenCourse={(cId) => { setDeepLinkCourseId(cId); requestPage("academy", "/academy"); }}
                onSwitchToClient={switchToClientMode}
                showToast={showToast}
              />
            ) : (
              <div className="section" style={{ paddingTop: 140 }}>
                <div className="section-inner">
                  <p style={{ color: "var(--muted)" }}>Please login as a student to view your Academy profile.</p>
                  <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => setShowAuth(true)}>Login</button>
                </div>
              </div>
            )}
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "software-technology" || page === "software-solutions" || page === "solutions" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <SoftwareDivisionPage
              products={products}
              workItems={portfolio}
              user={session}
              onNavigate={requestPage}
              onOpenProduct={(item) => requestPage("product-detail", `/products/${item.slug || item.id}`, item)}
              onOpenPortal={() => (session ? requestPage("client-portal", "/client-portal") : setShowAuth(true))}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "hardware-technology" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <HardwareDivisionPage
              products={products}
              user={session}
              onNavigate={requestPage}
              onOpenProduct={(item) => requestPage("product-detail", `/products/${item.slug || item.id}`, item)}
              onOpenPortal={() => (session ? requestPage("client-portal", "/client-portal") : setShowAuth(true))}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "creative-technology" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <CreativeDivisionPage
              products={products}
              workItems={portfolio}
              user={session}
              onNavigate={requestPage}
              onOpenProduct={(item) => requestPage("product-detail", `/products/${item.slug || item.id}`, item)}
              onOpenPortal={() => (session ? requestPage("client-portal", "/client-portal") : setShowAuth(true))}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "creative-workspace" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <CreativeWorkspacePage
              user={session}
              onOpenAuth={() => setShowAuth(true)}
            />
          </div>
        ) : page === "work" || page === "work-detail" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <WorkPage
              workItems={portfolio}
              selectedWorkId={selectedWorkId}
              onNavigate={requestPage}
              onStartProject={(div, type, title) => openCustomEnquiry(div || 'software', type || '', title || '')}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "product-detail" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <ProductDetailPage
              productId={selectedProductId}
              initialProduct={selectedProductObj}
              relatedWork={portfolio}
              user={session}
              showToast={showToast}
              onNavigate={requestPage}
              onOpenPortal={() => (session ? requestPage("client-portal", "/client-portal") : setShowAuth(true))}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "products" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <ProductsPage
              products={products}
              onRequestEarlyAccess={(product) => openCustomEnquiry(product?.division || 'software', product?.category || '', `Enquiry: ${product?.title || product?.name || ''}`)}
              onNavigate={requestPage}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "services" ? (
          <div className="page" style={{ paddingTop: 100 }}>
            <HolographicServices onPickService={openService} />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "service" ? (
          <div className="page" style={{ paddingTop: 100 }}>
            <ErrorBoundary fallbackTitle="SERVICE DETAIL">
              <ServiceDetail
                title={selectedService || "Video Editing"}
                portfolio={portfolio}
                loading={dataLoading}
                pricingData={pricing}
                skillsData={skills}
                onBack={() => requestPage("software-technology", "/software-technology")}
                onSelectPlan={(plan, svc) => openCustomEnquiry('software', svc || selectedService || '', plan?.name || '')}
              />
            </ErrorBoundary>
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : divisionByPageKey(page) ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <DivisionPage
              division={divisionByPageKey(page)}
              onNavigate={requestPage}
              onStartProject={() => openCustomEnquiry('software')}
            />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "about" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <AboutPage onNavigate={requestPage} onStartProject={() => openCustomEnquiry('software')} />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "testimonials" ? (
          <div className="page" style={{ paddingTop: 100 }}>
            <HolographicTestimonials testimonials={testimonials} />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "process" ? (
          <div className="page" style={{ paddingTop: 100 }}>
            <FuturisticPipeline onStartProject={() => openCustomEnquiry('software')} />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "contact" ? (
          <div className="page" style={{ paddingTop: 0 }}>
            <ContactPage>
              <CommandCenterContact showToast={showToast} />
            </ContactPage>
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "pricing" ? (
          <div className="page" style={{ paddingTop: 100 }}>
            <FuturisticPricing onSelectPlan={(plan, svc) => openCustomEnquiry('software', svc || '', plan?.name || '')} skills={skills} />
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        ) : page === "404" ? (
          <NotFound />
        ) : (
          /* ASSETS WEBER — MULTICOLOR 3D ENGINEERING & CREATIVE STUDIO HOMEPAGE */
          <div className="page page--home aw-grid-bg" style={{ paddingTop: 0, backgroundColor: '#050505' }}>
            {/* 01. HERO: Exploded Workstation 3D Environment */}
            <FlagshipHero
              onExploreSolutions={() => requestPage("software-technology", "/software-technology")}
              onStartProject={() => openCustomEnquiry('software')}
            />

            {/* 01B. PINNED 9-STEP EXPLODED GPU ARCHITECTURE */}
            <GPUArchitectureSection />

            {/* 02. TECHNOLOGY SOLUTIONS: 3D Software Stack & Cloud */}
            <TechSolutionsSection
              onPickService={openService}
              onExploreSolutionsPage={() => requestPage("software-technology", "/software-technology")}
            />

            {/* 03. AI & AUTOMATION: 3D NPU Matrix & Workflow Simulation */}
            <AIEngineeringSection
              onBuildAI={() => openCustomEnquiry('software', 'AI System / Agents')}
              onOpenSolutions={() => requestPage("software-technology", "/software-technology")}
            />

            {/* 04. PRODUCTS: Proprietary Assets Weber Products */}
            <SoftwareProductsSection
              products={products}
              onOpenProductsPage={() => requestPage("products", "/products")}
            />

            {/* 05. CREATIVE TECHNOLOGY: 3D Cinema Camera, Timeline & Game Controller */}
            <CreativeTechnologySection
              portfolio={portfolio}
              onOpenWork={() => requestPage("creative-technology", "/creative-technology")}
            />

            {/* 06. ACADEMY: 3D Coding Workstation & Live Courses */}
            <AcademyShowcaseSection
              courses={homeCourses}
              onOpenAcademyPage={() => requestPage("academy", "/academy")}
            />

            {/* 07. ENGINEERING PROCESS: Pinned GSAP ScrollTrigger Transformation */}
            <CodeToAppShowcase />

            {/* Verified Client Feedback (only when DB reviews exist) */}
            {testimonials.length > 0 && <HolographicTestimonials testimonials={testimonials} />}

            {/* 10. FINAL CTA */}
            <FinalCTASection
              onStartProject={() => openCustomEnquiry('software')}
              onOpenContact={() => requestPage("contact", "/contact")}
            />

            {/* Footer */}
            <FuturisticFooter onNavigate={requestPage} />
          </div>
        )}
      </div>

      {/* Modals */}
      {showSearch && <GlobalSearch onClose={() => setShowSearch(false)} onNavigate={requestPage} />}
      {showInquiry && (
        <CustomEnquiryModal
          open={showInquiry}
          onClose={() => { setShowInquiry(false); setSelectedPlan(null); }}
          initialDivision={enquiryContext.division}
          initialType={enquiryContext.type}
          initialTitle={enquiryContext.title}
          user={session}
          onOpenPortal={() => {
            setShowInquiry(false);
            setSelectedPlan(null);
            if (session) requestPage('client-portal', '/client-portal');
            else setShowAuth(true);
          }}
        />
      )}
      {showAuth && <LoginModal onLogin={onLogin} onGoogleLogin={onGoogleLogin} onClose={() => setShowAuth(false)} />}
      {showVerification && (
        <VerificationModal 
          user={verificationUser} 
          onVerified={(u) => {
            setVerificationUser(u);
            if (u.isEmailVerified && (u.isPhoneVerified || !u.phone)) {
              setSession(u);
              setShowVerification(false);
              showToast(`Welcome to Assets Weber, ${u.name}!`);
            }
          }}
          onClose={() => setShowVerification(false)}
          showToast={showToast}
        />
      )}
      <CartDrawer onBrowseMarketplace={() => requestPage("software-technology", "/software-technology")} />
      <CartCheckoutOverlay
        user={session}
        showToast={showToast}
        onOpenPortal={() => (session ? requestPage("client-portal", "/client-portal") : setShowAuth(true))}
        onViewOrder={(order, token) => requestPage("order-status", `/orders/${encodeURIComponent(order.id)}${token ? `?token=${encodeURIComponent(token)}` : ""}`)}
      />
    </>
    </CartProvider>
    </GlobalErrorBoundary>
  );
}

function CartCheckoutOverlay({ user, showToast, onOpenPortal, onViewOrder }) {
  const cart = useCart();
  if (!cart || !cart.checkoutCartOpen || cart.items.length === 0) return null;
  return (
    <ProductEnquiryModal
      open={true}
      cartItems={cart.items}
      initialMode="purchase"
      user={user}
      showToast={showToast}
      onClose={cart.closeCartCheckout}
      onOpenPortal={onOpenPortal}
      onViewOrder={onViewOrder}
    />
  );
}

// ── Portfolio Card (standalone) ────────────────────────────────────────────────
function PortfolioCard({ item, onStartProject }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);
  const rawSrc = item.mediaUrl || item.videoUrl || item.fileUrl || "";
  const isDrive = isGoogleDriveUrl(rawSrc);
  const src = rawSrc ? mediaUrl(rawSrc) : "";
  const driveThumb = isDrive ? getGoogleDriveThumbnailUrl(rawSrc, 'w720') : "";
  const isVideo = item.mediaType === "video" || isDrive || (rawSrc && /\.(mp4|webm|mov)/i.test(rawSrc)) || Boolean(item.fileUrl);
  const desc = item.desc || item.description || "";

  useEffect(() => {
    if (isVideo && !isDrive && videoRef.current) {
      videoRef.current.defaultMuted = true;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    }
  }, [isVideo, isDrive, src]);

  return (
    <>
      <div className="port-card">
        <div className="port-media" style={{ height: 240, cursor: isVideo ? "pointer" : "default" }} onClick={isVideo ? () => setModalOpen(true) : undefined}>
          {isVideo && isDrive && driveThumb ? (
            <img src={driveThumb} alt={item.title} referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
          ) : isVideo && !isDrive && !videoError ? (
            <video ref={videoRef} src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} loop playsInline autoPlay muted preload="metadata"
              onCanPlay={() => videoRef.current?.play().catch(() => {})} onError={() => setVideoError(true)} />
          ) : (!isVideo && src) ? (
            <img src={src} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "3rem", background: "linear-gradient(135deg,rgba(229,57,53,.15),rgba(0,0,0,.8))" }}>🎬</div>
          )}
          {isVideo && <div className="port-play-btn">⤢</div>}
          <div className="port-tag">{item.service}</div>
        </div>
        <div className="port-body">
          <div className="port-client">{item.client}</div>
          <h3>{item.title}</h3>
          <p>{desc}</p>
          {item.outcome && <div className="port-results"><span className="port-result">{item.outcome}</span></div>}
          <button className="btn-primary" style={{ width: "100%", marginTop: 14, fontSize: ".86rem" }} onClick={onStartProject}>View Project</button>
        </div>
      </div>
      {modalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.96)", zIndex: 99999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={() => setModalOpen(false)}>
          <div style={{ position: "absolute", top: 20, right: 20, display: "flex", gap: 16, zIndex: 100000 }}>
            <button onClick={(e) => { e.stopPropagation(); setModalOpen(false); }} style={{ background: "transparent", border: "none", color: "#fff", fontSize: "2rem", cursor: "pointer" }}>✕</button>
          </div>
          <div style={{ maxWidth: 960, width: "100%" }} onClick={e => e.stopPropagation()}>
            <FuturisticVideoPlayer
              src={src}
              poster={item.thumbnail}
              title={item.title}
              autoPlay={true}
            />
          </div>
          <div style={{ marginTop: 20, textAlign: "center", maxWidth: 800 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: "1.5rem", marginBottom: 8, color: "#fff" }}>{item.title}</h3>
            <p style={{ color: "rgba(255,255,255,.7)" }}>{desc}</p>
          </div>
        </div>
      )}
    </>
  );
}
