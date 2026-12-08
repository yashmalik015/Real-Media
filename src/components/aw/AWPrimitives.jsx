import { useRef, useState } from 'react';
import { playClickSound, playHoverSound } from '../../utils/audio.js';

/**
 * MagneticButton — subtle pointer-reactive button on desktop pointers.
 * Respects touch devices and prefers-reduced-motion.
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
    if (disabled) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 10;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 8;
    setOffset({ x: dx, y: dy });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const variantClass = variant === 'secondary' ? 'aw-btn-secondary' : 'aw-btn-primary';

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
      onMouseLeave={handleMouseLeave}
      className={`${variantClass} ${className}`}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        ...style,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * SectionHeader — standardized architectural section heading with technical eyebrow.
 */
export function SectionHeader({
  eyebrow,
  title,
  accentWord,
  subtitle,
  align = 'left',
  rightSlot = null,
}) {
  const renderTitle = () => {
    if (!accentWord || !title.includes(accentWord)) {
      return title;
    }
    const parts = title.split(accentWord);
    return (
      <>
        {parts[0]}
        <span style={{ color: 'var(--aw-red)' }}>{accentWord}</span>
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
        marginBottom: 'clamp(36px, 5vw, 56px)',
      }}
    >
      <div style={{ maxWidth: align === 'center' ? 760 : 720 }}>
        {eyebrow && (
          <div
            className="aw-eyebrow"
            style={{ justifyContent: align === 'center' ? 'center' : 'flex-start' }}
          >
            {eyebrow}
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
 * ArchitecturalCard — dark #111116 surface with hairline border & subtle cursor-tracked edge sheen.
 */
export function ArchitecturalCard({ children, className = '', style = {}, onClick, ...rest }) {
  const cardRef = useRef(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });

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
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255, 23, 79, 0.11), transparent 60%)`,
            zIndex: 0,
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>{children}</div>
    </div>
  );
}

/**
 * TechnicalTag — monospace micro annotation badge.
 */
export function TechnicalTag({ children, tone = 'neutral', style = {} }) {
  const isRed = tone === 'red';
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
        color: isRed ? 'var(--aw-red)' : 'var(--aw-muted)',
        backgroundColor: isRed ? 'rgba(255, 23, 79, 0.1)' : 'rgba(255, 255, 255, 0.04)',
        border: `1px solid ${isRed ? 'rgba(255, 23, 79, 0.35)' : 'rgba(255, 255, 255, 0.1)'}`,
        ...style,
      }}
    >
      {children}
    </span>
  );
}
