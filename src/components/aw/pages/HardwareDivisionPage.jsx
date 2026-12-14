import { lazy } from 'react';
import {
  ArrowRight, Cpu, CircuitBoard, Radio, ShieldAlert, FileText, Sparkles, Clock,
} from 'lucide-react';
import { getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';
import { CustomEnquiryForm } from '../CustomEnquiryModal.jsx';

const GPUDisassemblyScene3D = lazy(() => import('../../three/GPUDisassemblyScene3D.jsx'));

const HARDWARE_CAPABILITIES = [
  { icon: CircuitBoard, title: 'Embedded Systems & PCB Engineering', desc: 'Schematic capture, multi-layer PCB prototyping, microcontroller firmware, and sensor interfaces.' },
  { icon: Radio, title: 'IoT & Connected Edge Hardware', desc: 'BLE, Wi-Fi, LoRa, cellular telemetry nodes paired seamlessly with cloud dashboards and automation.' },
  { icon: Cpu, title: 'Custom Compute & Hardware R&D', desc: 'Feasibility prototyping, bill-of-materials planning, enclosure concepts, and hardware-to-software bridges.' },
];

export function HardwareDivisionPage({
  products = [],
  user = null,
  onNavigate,
  onOpenProduct,
  onOpenPortal,
}) {
  const hardwareProducts = (products || []).filter((p) => (p.division || '') === 'hardware');

  const scrollToQuote = () => {
    document.getElementById('custom-hardware-quote')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="hardware-tech-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="02 // HARDWARE TECHNOLOGY DIVISION"
        introTitle="PHYSICAL COMPUTING & HARDWARE R&D."
        introAccentWord="HARDWARE R&D."
        pinEnd="+=115%"
        gradient="radial-gradient(ellipse 64% 60% at 52% 48%, rgba(0,213,255,0.09) 0%, rgba(52,120,246,0.06) 40%, transparent 74%)"
        SceneComponent={GPUDisassemblyScene3D}
      >
        <TechnicalTag tone="red">02 // HARDWARE TECHNOLOGY</TechnicalTag>
        <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.4rem)' }}>
          PHYSICAL COMPUTING &amp; <span style={{ color: '#FF174F' }}>HARDWARE R&amp;D.</span>
        </h1>
        <p className="aw-section-body">
          Engineering infrastructure for intelligent connected devices, embedded hardware prototypes,
          and bespoke physical-digital systems.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <MagneticButton variant="primary" onClick={scrollToQuote}>
            <Sparkles size={15} />
            <span>REQUEST CUSTOM HARDWARE QUOTE</span>
            <ArrowRight size={15} />
          </MagneticButton>
          <MagneticButton
            variant="secondary"
            onClick={() => document.getElementById('hardware-catalogue')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <span>VIEW HARDWARE ROADMAP</span>
          </MagneticButton>
        </div>
      </ScrollShowcaseShell>

      {/* Capabilities Overview */}
      <section className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
            {HARDWARE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <ArchitecturalCard key={cap.title} style={{ padding: 24 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 8,
                      background: 'rgba(255,23,79,0.12)',
                      border: '1px solid rgba(255,23,79,0.3)',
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

      {/* Hardware Product Catalogue — Honest Coming Soon Empty State if 0 DB products */}
      <section id="hardware-catalogue" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 1200 }}>
          <div style={{ marginBottom: 28 }}>
            <TechnicalTag tone="red">PROPRIETARY HARDWARE CATALOGUE</TechnicalTag>
            <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 0 }}>
              ASSETS WEBER <span style={{ color: '#FF174F' }}>HARDWARE LINEUP</span>
            </h2>
          </div>

          {hardwareProducts.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 20 }}>
              {hardwareProducts.map((item) => {
                const thumb = item.thumbnailUrl || item.logo;
                const priceText = item.pricingType === 'fixed' && Number(item.price) > 0
                  ? `₹${Number(item.price).toLocaleString('en-IN')}`
                  : 'Custom Quote';
                return (
                  <ArchitecturalCard
                    key={item.id}
                    style={{ overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                    onClick={() => onOpenProduct ? onOpenProduct(item) : onNavigate('product-detail', `/products/${item.slug || item.id}`)}
                  >
                    <div style={{ aspectRatio: '16 / 10', background: '#0B0B11' }}>
                      {thumb ? (
                        <img
                          src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562' }}>
                          <Cpu size={36} />
                        </div>
                      )}
                    </div>
                    <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <TechnicalTag tone="red">{item.category || 'Hardware'}</TechnicalTag>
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
                          SPECS &amp; DOCS <FileText size={13} />
                        </span>
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })}
            </div>
          ) : (
            <ArchitecturalCard
              style={{
                padding: 'clamp(32px, 5vw, 54px)',
                borderColor: 'rgba(255, 23, 79, 0.25)',
                background: 'linear-gradient(145deg, rgba(14,14,20,0.94) 0%, rgba(9,9,13,0.98) 100%)',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, alignItems: 'center' }}>
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: '1px solid rgba(255, 23, 79, 0.35)',
                      background: 'rgba(255, 23, 79, 0.1)',
                      color: '#FF174F',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.7rem',
                      letterSpacing: '0.12em',
                      marginBottom: 16,
                    }}
                  >
                    <Clock size={13} /> HARDWARE CATALOGUE // COMING SOON
                  </div>
                  <h3 className="aw-display-title" style={{ margin: '0 0 12px', fontSize: 'clamp(1.7rem, 3vw, 2.4rem)' }}>
                    PROPRIETARY HARDWARE PRODUCTS ARE IN DEVELOPMENT.
                  </h3>
                  <p style={{ margin: 0, color: '#B8B8C2', fontSize: '0.95rem', lineHeight: 1.7 }}>
                    Assets Weber does not list fabricated inventory. While our upcoming in-house hardware products are being researched and engineered, our Hardware Technology platform is open today for custom embedded systems, IoT prototypes, and hardware engineering commissions.
                  </p>
                </div>

                <div
                  style={{
                    padding: 22,
                    borderRadius: 10,
                    background: 'rgba(5,5,8,0.72)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontWeight: 700, fontSize: '0.94rem' }}>
                    <ShieldAlert size={17} color="#FF174F" /> Transparency Standard
                  </div>
                  <div style={{ color: '#92929B', fontSize: '0.84rem', lineHeight: 1.6 }}>
                    Hardware releases will appear in this catalogue automatically as soon as they pass engineering validation and are published in our product system.
                  </div>
                  <MagneticButton variant="primary" onClick={scrollToQuote}>
                    <span>COMMISSION CUSTOM HARDWARE</span>
                    <ArrowRight size={15} />
                  </MagneticButton>
                </div>
              </div>
            </ArchitecturalCard>
          )}
        </div>
      </section>

      {/* Dedicated Custom Hardware Project Form */}
      <section id="custom-hardware-quote" className="aw-section">
        <div className="aw-container" style={{ maxWidth: 940 }}>
          <ArchitecturalCard style={{ padding: 'clamp(22px, 4vw, 38px)', borderColor: 'rgba(255, 23, 79, 0.28)' }}>
            <div style={{ marginBottom: 24 }}>
              <TechnicalTag tone="red">CUSTOM HARDWARE PROJECT QUOTATION</TechnicalTag>
              <h2 className="aw-display-title" style={{ marginTop: 10, marginBottom: 8 }}>
                SUBMIT A HARDWARE ENGINEERING <span style={{ color: '#FF174F' }}>BRIEF</span>
              </h2>
              <p style={{ margin: 0, color: '#92929B', fontSize: '0.94rem', lineHeight: 1.65 }}>
                Share your hardware concept, intended application, technical specifications, and component constraints. Our engineers review every hardware brief individually.
              </p>
            </div>
            <CustomEnquiryForm
              initialDivision="hardware"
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
