import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';
import { SOLUTION_DIVISIONS } from '../../../data/divisions.js';

// Interim page for /software-solutions, /hardware-technology and /creative-technology
// (stage W1). Stage W3 adds the 3D scenes, process rail and showcase sections.
// Content comes from src/data/divisions.js; lists the founder has not confirmed
// are hidden in production builds (integrity rule).

const SHOW_UNCONFIRMED = import.meta.env.DEV;

const panelStyle = {
  backgroundColor: '#0B0B0F',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: 8,
};

function renderAccented(text, accent) {
  if (!accent || !text.includes(accent)) return text;
  const [before, ...rest] = text.split(accent);
  return (
    <>
      {before}
      <span style={{ color: '#FF174F' }}>{accent}</span>
      {rest.join(accent)}
    </>
  );
}

export function DivisionPage({ division, onNavigate, onStartProject }) {
  const others = SOLUTION_DIVISIONS.filter((d) => d.id !== division.id);
  const showList = division.list.confirmed || SHOW_UNCONFIRMED;

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      {/* Hero */}
      <section className="aw-section" style={{ paddingTop: 'clamp(140px, 18vh, 200px)' }}>
        <div className="aw-container" style={{ maxWidth: 1100 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            <TechnicalTag tone="red">
              {division.number} // {division.name}
            </TechnicalTag>
            {division.product && <TechnicalTag>{division.product.status}</TechnicalTag>}
          </div>
          <h1 className="aw-section-title" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.6rem)', maxWidth: 980 }}>
            {renderAccented(division.headline, division.accent)}
          </h1>
          <p className="aw-section-body" style={{ maxWidth: 720, marginTop: 20 }}>
            {division.supportingText}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 28 }}>
            <MagneticButton variant="primary" onClick={onStartProject}>
              <span>{division.inquiryLabel}</span>
              <ArrowRight size={15} />
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => onNavigate('solutions', '/solutions')}>
              <span>ALL SOLUTIONS</span>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Statement */}
      <section className="aw-section" style={{ paddingTop: 0 }}>
        <div className="aw-container" style={{ maxWidth: 1100 }}>
          <div style={{ ...panelStyle, padding: 'clamp(20px, 3vw, 32px)', borderLeft: '2px solid #FF174F' }}>
            <p className="aw-section-body" style={{ margin: 0, color: '#FFFFFF' }}>{division.statement}</p>
          </div>
        </div>
      </section>

      {/* Services / areas / capabilities */}
      {showList && (
        <section className="aw-section" style={{ paddingTop: 0 }}>
          <div className="aw-container" style={{ maxWidth: 1100 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <TechnicalTag tone="red">{division.listTitle}</TechnicalTag>
              {!division.list.confirmed && (
                <TechnicalTag style={{ color: '#FFB020', borderColor: 'rgba(255,176,32,0.4)' }}>
                  NEEDS_FOUNDER_INPUT · hidden in production
                </TechnicalTag>
              )}
            </div>
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 12,
              }}
            >
              {division.list.items.map((item, idx) => (
                <li key={item} style={{ ...panelStyle, padding: '18px 18px', display: 'flex', gap: 14, alignItems: 'baseline' }}>
                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span style={{ color: '#FFFFFF', fontSize: '0.98rem' }}>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Flagship product (Creative Workspace) */}
      {division.product && (
        <section className="aw-section" style={{ paddingTop: 0 }}>
          <div className="aw-container" style={{ maxWidth: 1100 }}>
            <div style={{ ...panelStyle, padding: 'clamp(20px, 3vw, 32px)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                <h2 className="aw-display-title" style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.2rem)', margin: 0 }}>
                  {division.product.name}
                </h2>
                <TechnicalTag tone="red">{division.product.status}</TechnicalTag>
              </div>
              <p className="aw-section-body" style={{ margin: 0, maxWidth: 760 }}>{division.product.text}</p>
            </div>
          </div>
        </section>
      )}

      {/* Other divisions */}
      <section className="aw-section" style={{ paddingTop: 0 }}>
        <div className="aw-container" style={{ maxWidth: 1100 }}>
          <TechnicalTag>OTHER SOLUTIONS</TechnicalTag>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, marginTop: 16 }}>
            {others.map((d) => (
              <a
                key={d.id}
                href={d.path}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate(d.pageKey, d.path);
                }}
                style={{ ...panelStyle, padding: 20, textDecoration: 'none', display: 'flex', justifyContent: 'space-between', gap: 16 }}
              >
                <span>
                  <span style={{ display: 'block', fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.12em' }}>
                    {d.number}
                  </span>
                  <span style={{ display: 'block', color: '#FFFFFF', fontFamily: 'var(--aw-font-display)', fontSize: '1.4rem', letterSpacing: '0.06em', marginTop: 4 }}>
                    {d.name.toUpperCase()}
                  </span>
                  <span style={{ display: 'block', color: '#92929B', fontSize: '0.9rem', marginTop: 6 }}>{d.summary}</span>
                </span>
                <ArrowUpRight size={18} color="#92929B" style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
