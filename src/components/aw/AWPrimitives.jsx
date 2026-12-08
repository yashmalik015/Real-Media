import { useRef, useState } from 'react';
import { playClickSound, playHoverSound } from '../../utils/audio.js';

const ACCENT_MAP = {
  red: {
    hex: '#FF174F',
    soft: 'rgba(255, 23, 79, 0.11)',
    border: 'rgba(255, 23, 79, 0.35)',
    gradient: 'linear-gradient(135deg, #FF174F, #B90E36)',
  },
  blue: {
    hex: '#3478F6',
    soft: 'rgba(52, 120, 246, 0.12)',
    border: 'rgba(52, 120, 246, 0.38)',
    gradient: 'linear-gradient(135deg, #3478F6, #1B55C4)',
  },
  cyan: {
    hex: '#00D5FF',
    soft: 'rgba(0, 213, 255, 0.11)',
    border: 'rgba(0, 213, 255, 0.38)',
    gradient: 'linear-gradient(135deg, #00D5FF, #008BB5)',
  },
  purple: {
    hex: '#9164FF',
    soft: 'rgba(145, 100, 255, 0.12)',
    border: 'rgba(145, 100, 255, 0.38)',
    gradient: 'linear-gradient(135deg, #9164FF, #6738E6)',
  },
  violet: {
    hex: '#B56BFF',
    soft: 'rgba(181, 107, 255, 0.12)',
    border: 'rgba(181, 107, 255, 0.38)',
    gradient: 'linear-gradient(135deg, #B56BFF, #7D36D9)',
  },
  green: {
    hex: '#45D483',
    soft: 'rgba(69, 212, 131, 0.11)',
    border: 'rgba(69, 212, 131, 0.38)',
    gradient: 'linear-gradient(135deg, #45D483, #239655)',
  },
  orange: {
    hex: '#FF963D',
    soft: 'rgba(255, 150, 61, 0.12)',
    border: 'rgba(255, 150, 61, 0.38)',
    gradient: 'linear-gradient(135deg, #FF963D, #D66912)',
  },
  silver: {
    hex: '#D4DAE6',
    soft: 'rgba(212, 218, 230, 0.08)',
    border: 'rgba(212, 218, 230, 0.25)',
    gradient: 'linear-gradient(135deg, #D4DAE6, #8D96A8)',
  },
  neutral: {
    hex: '#92929B',
    soft: 'rgba(255, 255, 255, 0.04)',
    border: 'rgba(255, 255, 255, 0.1)',
    gradient: 'linear-gradient(135deg, #2B2F3B, #161821)',
  },
};

/**
 * MagneticButton — subtle pointer-reactive button on desktop pointers.
 * Supports primary (red), blue, cyan, purple, green, orange, or secondary styles.
 */
export function MagneticButton({
  children,
  variant = 'primary',
  onClick,
  className = '',
  style = {},
  type = 'button',
  disabled = false,
  ariaLabel,
  ...rest
}) {
  const btnRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (disabled || typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 9;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 7;
    setOffset({ x: dx, y: dy });
  };

  const variantClass =
    variant === 'secondary'
      ? 'aw-btn-secondary'
      : variant === 'blue'
      ? 'aw-btn-blue'
      : 'aw-btn-primary';

  const customTone = ACCENT_MAP[variant];
  const toneStyle =
    variant !== 'primary' && variant !== 'secondary' && variant !== 'blue' && customTone
      ? {
          background: customTone.gradient,
          boxShadow: `0 12px 30px ${customTone.soft}`,
        }
      : {};

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      data-cursor="interactive"
      onClick={(e) => {
        if (!disabled) playClickSound();
        if (onClick) onClick(e);
      }}
      onMouseEnter={() => {
        if (!disabled) playHoverSound();
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className={`${variantClass} ${className}`}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        ...toneStyle,
        ...style,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * SectionHeader — architectural section heading with domain-matched accent tone.
 */
export function SectionHeader({
  eyebrow,
  title,
  accentWord,
  tone = 'blue',
  subtitle,
  align = 'left',
  rightSlot = null,
}) {
  const accent = ACCENT_MAP[tone] || ACCENT_MAP.blue;

  const renderTitle = () => {
    if (!accentWord || !title.includes(accentWord)) {
      return title;
    }
    const parts = title.split(accentWord);
    return (
      <>
        {parts[0]}
        <span style={{ color: accent.hex }}>{accentWord}</span>
        {parts.slice(1).join(accentWord)}
      </>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'space-between',
        alignItems: align === 'center' ? 'center' : 'flex-end',
        textAlign: align,
        gap: 24,
        marginBottom: 'clamp(32px, 4.5vw, 52px)',
      }}
    >
      <div style={{ maxWidth: align === 'center' ? 760 : 720 }}>
        {eyebrow && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.72rem',
              fontWeight: 600,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: accent.hex,
              justifyContent: align === 'center' ? 'center' : 'flex-start',
            }}
          >
            <span style={{ width: 22, height: 1, backgroundColor: accent.hex, flexShrink: 0 }} />
            <span>{eyebrow}</span>
          </div>
        )}
        <h2 className="aw-display-title">{renderTitle()}</h2>
        {subtitle && (
          <p
            className="aw-lead"
            style={{
              marginTop: 14,
              marginInline: align === 'center' ? 'auto' : undefined,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div>{rightSlot}</div>}
    </div>
  );
}

/**
 * ArchitecturalCard — dark #111116 surface with domain-accented spotlight & border sheen.
 */
export function ArchitecturalCard({
  children,
  tone = 'blue',
  className = '',
  style = {},
  onClick,
  ...rest
}) {
  const cardRef = useRef(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });
  const accent = ACCENT_MAP[tone] || ACCENT_MAP.blue;

  const handleMouseMove = (e) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      className={`aw-card ${className}`}
      style={{
        overflow: 'hidden',
        borderColor: spotlight.active ? accent.border : undefined,
        ...style,
      }}
      {...rest}
    >
      {spotlight.active && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, ${accent.soft}, transparent 60%)`,
            zIndex: 0,
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>{children}</div>
    </div>
  );
}

/**
 * TechnicalTag — monospace micro annotation badge with domain color.
 */
export function TechnicalTag({ children, tone = 'neutral', style = {} }) {
  const accent = ACCENT_MAP[tone] || ACCENT_MAP.neutral;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 3,
        fontFamily: 'var(--aw-font-mono)',
        fontSize: '0.68rem',
        fontWeight: 600,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: accent.hex,
        backgroundColor: accent.soft,
        border: `1px solid ${accent.border}`,
        ...style,
      }}
    >
      {children}
    </span>
  );
}
