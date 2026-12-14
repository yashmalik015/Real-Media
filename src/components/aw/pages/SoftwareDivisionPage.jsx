import { lazy, useState } from 'react';
import {
  ArrowRight, Code2, Cpu, Smartphone, Globe, Bot, Workflow,
  Database, Layers, Play, ExternalLink, Sparkles,
} from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';
import { CustomEnquiryForm } from '../CustomEnquiryModal.jsx';

const SoftwareStackScene3D = lazy(() => import('../../three/SoftwareStackScene3D.jsx'));

const SOFTWARE_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'Website Development', label: 'Website Development' },
  { id: 'Web Applications', label: 'Web Applications' },
  { id: 'Mobile Applications (Android/iOS)', label: 'Mobile Apps (Android/iOS)' },
  { id: 'SaaS Products', label: 'SaaS Products' },
  { id: 'AI Products', label: 'AI Products' },
  { id: 'LLM-Based Products', label: 'LLM-Based Products' },
  { id: 'AI Automation', label: 'AI Automation' },
  { id: 'Enterprise Software', label: 'Enterprise Software' },
  { id: 'Custom Software Solutions', label: 'Custom Software Solutions' },
];

const CAPABILITY_PILLARS = [
  { icon: Globe, title: 'Websites & Web Applications', desc: 'Fast responsive platforms, customer dashboards, e-commerce systems and full-stack web software.' },
  { icon: Smartphone, title: 'Android & iOS Applications', desc: 'Native & cross-platform mobile apps connected cleanly to real-time cloud APIs and payments.' },
  { icon: Bot, title: 'AI Products & LLM Systems', desc: 'Custom AI assistants, retrieval-augmented knowledge systems, WhatsApp bots & intelligent tooling.' },
  { icon: Workflow, title: 'Business Workflow Automation', desc: 'Automated onboarding, CRM pipelines, billing triggers, notifications & multi-tool integrations.' },
  { icon: Database, title: 'Enterprise & API Infrastructure', desc: 'Scalable Node.js / Python / Cloud backends, microservices, security controls & data pipelines.' },
  { icon: Layers, title: 'Proprietary SaaS Systems', desc: 'Multi-tenant software products designed for long-term commercial reliability and clean UX.' },
];

export function SoftwareDivisionPage({
  products = [],
  workItems = [],
  user = null,
  onNavigate,
  onOpenProduct,
  onOpenPortal,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');

  const softwareProducts = (products || []).filter((p) => (p.division || 'software') === 'software');
  const filteredProducts = softwareProducts.filter((p) => {
    if (categoryFilter === 'all') return true;
    return (p.category || '').toLowerCase() === categoryFilter.toLowerCase();
  });

  const softwareWork = (workItems || []).filter((w) =>
    /web|app|saas|ai|software|automation/i.test(w.category || '')
  ).slice(0, 3);

  const scrollToQuote = () => {
    document.getElementById('custom-software-quote')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="software-tech-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="01 // SOFTWARE TECHNOLOGY DIVISION"
        introTitle="SOFTWARE SYSTEMS ENGINEERED FOR REAL WORK."
        introAccentWord="REAL WORK."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 64% 60% at 52% 48%, rgba(52,120,246,0.1) 0%, rgba(0,213,255,0.06) 40%, transparent 74%)"
        SceneComponent={SoftwareStackScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">01 // SOFTWARE TECHNOLOGY</TechnicalTag>
        <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.4rem)' }}>
          SOFTWARE SYSTEMS ENGINEERED FOR <span style={{ color: '#FF174F' }}>REAL WORK.</span>
        </h1>
        <p className="aw-section-body">
          From bespoke websites, mobile apps, and enterprise backends to proprietary SaaS products,
          LLM systems, and AI workflow automation.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton variant="primary" onClick={scrollToQuote}>
            <Sparkles size={15} />
            <span>REQUEST CUSTOM SOFTWARE QUOTE</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton
            variant="secondary"
            onClick={() => document.getElementById('software-catalog')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <span>EXPLORE PRODUCTS</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Software Engineering Capabilities Grid */}
      <section className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ marginBottom: 32 }}>
            <TechnicalTag tone="red">ENGINEERING SCOPE</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10 }}>
              FULL-STACK SOFTWARE, AI &amp; <span style={{ color: '#FF174F' }}>AUTOMATION</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
            {CAPABILITY_PILLARS.map((cap) => {
              const Icon = cap.icon;
              return (
                <ArchitecturalCard key={cap.title} style={{ padding: 24 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 8,
                      background: 'rgba(255, 23, 79, 0.12)',
                      border: '1px solid rgba(255, 23, 79, 0.3)',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#FF174F',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', color: '#FFFFFF' }}>{cap.title}</h3>
                  <p style={{ margin: 0, color: '#92929B', fontSize: '0.88rem', lineHeight: 1.6 }}>{cap.desc}</p>
                </ArchitecturalCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Software Products Catalogue */}
      <section id="software-catalog" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
            <div>
              <TechnicalTag tone="red">SOFTWARE CATALOGUE</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 0 }}>
                SOFTWARE &amp; AI <span style={{ color: '#FF174F' }}>PRODUCTS</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={scrollToQuote}
              className="aw-btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Code2 size={14} /> Commission Custom Build
            </button>
          </div>

          {/* 9 Category Filters */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            {SOFTWARE_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 6,
                    border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                    background: active ? 'rgba(255,23,79,0.14)' : '#0A0A0D',
                    color: active ? '#fff' : '#92929B',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.68rem',
                    letterSpacing: '0.07em',
                    cursor: 'pointer',
                  }}
                >
                  {cat.label}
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
                  : 'Custom Quote';
                return (
                  <ArchitecturalCard
                    key={item.id}
                    style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                    onClick={() => onOpenProduct ? onOpenProduct(item) : onNavigate('product-detail', `/products/${item.slug || item.id}`)}
                  >
                    <div style={{ aspectRatio: '16 / 10', background: '#0B0B11', position: 'relative', overflow: 'hidden' }}>
                      {thumb ? (
                        <img
                          src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562' }}>
                          <Cpu size={34} />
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
                          <Play size={11} /> DEMO
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <TechnicalTag tone="red">{item.category || 'Software'}</TechnicalTag>
                        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#34D399' }}>
                          {item.status || 'Available'}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#FFFFFF' }}>{item.title}</h3>
                      <p style={{ margin: '0 0 16px', color: '#92929B', fontSize: '0.86rem', lineHeight: 1.55, flex: 1 }}>
                        {item.description?.slice(0, 130)}{item.description?.length > 130 ? '...' : ''}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                        <span style={{ fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>{priceText}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#FF174F', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem' }}>
                          VIEW DETAILS <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard style={{ padding: '42px 28px', textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.14em', marginBottom: 10 }}>
                SOFTWARE CATALOGUE // BESPOKE &amp; LAUNCHING RELEASES
              </div>
              <h3 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: '1.45rem' }}>
                {categoryFilter === 'all'
                  ? 'Software Products Publish Directly From Admin'
                  : `No Published Products in "${categoryFilter}" Yet`}
              </h3>
              <p style={{ margin: '0 auto 20px', maxWidth: 560, color: '#92929B', fontSize: '0.92rem', lineHeight: 1.65 }}>
                We engineer bespoke client software and upcoming commercial releases across {categoryFilter === 'all' ? 'all 9 software categories' : categoryFilter}. Use our custom quotation brief below to scope your exact build.
              </p>
              <MagneticButton variant="primary" onClick={scrollToQuote}>
                <span>START CUSTOM SOFTWARE BRIEF</span>
                <ArrowRight size={15} />
              </MagneticButton>
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* Related Selected Work (if any exist in Work DB) */}
      {softwareWork.length > 0 && (
        <section className="aw-section" style={{ paddingTop: 10 }}>
          <div className="aw-container" style={{ maxWidth: 1200 }}>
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
        <div className="aw-container" style={{ maxWidth: 940 }}>
          <ArchitecturalCard style={{ padding: 'clamp(22px, 4vw, 38px)', borderColor: 'rgba(255, 23, 79, 0.28)' }}>
            <div style={{ marginBottom: 24 }}>
              <TechnicalTag tone="red">CUSTOM SOFTWARE PROJECT QUOTATION</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 8 }}>
                REQUEST A TAILORED SOFTWARE <span style={{ color: '#FF174F' }}>QUOTATION</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.65 }}>
                Tell us what you are building — websites, full-stack web apps, mobile applications, SaaS platforms, AI agents, LLM systems, or workflow automation. Your brief generates a trackable enquiry ID and bespoke engineering quote.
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
    </div>
  );
}
