import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

const STATUS_ITEMS = [
  'ASSETS WEBER / TECHNOLOGY SYSTEMS',
  'BUILDING DIGITAL SOLUTIONS',
  'AI ENGINEERING',
  'SOFTWARE DEVELOPMENT',
  'CREATIVE TECHNOLOGY',
  'PROPRIETARY PRODUCTS',
  'ASSETS WEBER ACADEMY',
];

export function SystemStatusMarquee() {
  const [paused, setPaused] = useState(false);

  const renderGroup = (prefix) =>
    STATUS_ITEMS.map((item, idx) => (
      <span
        key={`${prefix}-${idx}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 24,
          paddingInline: 20,
          fontFamily: 'var(--aw-font-mono)',
          fontSize: '0.74rem',
          fontWeight: 600,
          letterSpacing: '0.2em',
          color: idx === 0 ? '#FFFFFF' : '#92929B',
          whiteSpace: 'nowrap',
        }}
      >
        <span>{item}</span>
        <span aria-hidden="true" style={{ color: '#FF174F', fontSize: '0.65rem' }}>
          //
        </span>
      </span>
    ));

  return (
    <section
      aria-label="Assets Weber technology capabilities ticker"
      className="aw-section-full"
      style={{
        position: 'relative',
        backgroundColor: '#0A0A0D',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBlock: 16,
        overflow: 'hidden',
        zIndex: 5,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div className={`aw-marquee-track aw-marquee-track--running ${paused ? 'aw-marquee-track--paused' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center' }}>{renderGroup('a')}</div>
            <div style={{ display: 'flex', alignItems: 'center' }} aria-hidden="true">
              {renderGroup('b')}
            </div>
          </div>
        </div>

        {/* Accessible Pause/Play control (WCAG 2.2.2) */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play system status ticker' : 'Pause system status ticker'}
          style={{
            flexShrink: 0,
            marginRight: 'clamp(12px, 3vw, 32px)',
            width: 32,
            height: 32,
            borderRadius: 4,
            backgroundColor: '#111116',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#92929B',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>
      </div>
    </section>
  );
}
