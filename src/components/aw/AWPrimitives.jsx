import { useRef, useState } from 'react';
import { playClickSound, playHoverSound } from '../../utils/audio.js';

/**
 * MagneticButton — preserves original Assets Weber primary (#FF174F) & secondary button styling.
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
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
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
 * SectionHeader — standardized brand heading (#FFFFFF display + #FF174F accent word).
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
        marginBottom: 'clamp(32px, 4.5vw, 52px)',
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
 * ArchitecturalCard — dark #111116 surface with original brand border & spotlight sheen.
 */
export function ArchitecturalCard({
  children,
  className = '',
  style = {},
  onClick,
  ...rest
}) {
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
 * FloatingTechPanel — translucent brand telemetry badge over 3D exhibitions.
 */
export function FloatingTechPanel({
  label,
  code,
  tone = 'red',
  icon: Icon = null,
  className = '',
  style = {},
}) {
  const isRed = tone !== 'neutral';
  return (
    <div
      className={className}
      style={{
        position: 'absolute',
        zIndex: 3,
        padding: '10px 14px',
        borderRadius: 6,
        backgroundColor: 'rgba(10, 10, 13, 0.82)',
        border: `1px solid ${isRed ? 'rgba(255, 23, 79, 0.34)' : 'rgba(255, 255, 255, 0.14)'}`,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontFamily: 'var(--aw-font-mono)',
          fontSize: '0.64rem',
          letterSpacing: '0.14em',
          color: isRed ? '#FF174F' : '#92929B',
          marginBottom: 4,
        }}
      >
        {Icon && <Icon size={12} />}
        <span>{label}</span>
      </div>
      {code && (
        <code
          style={{
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.72rem',
            color: 'rgba(255, 255, 255, 0.88)',
          }}
        >
          {code}
        </code>
      )}
    </div>
  );
}

/**
 * TechnicalTag — original monospace micro annotation badge.
 */
export function TechnicalTag({ children, tone = 'neutral', style = {} }) {
  const isRed = tone !== 'neutral';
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
