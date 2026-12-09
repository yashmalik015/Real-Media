import { forwardRef, useImperativeHandle, useRef } from 'react';

/**
 * Borderless 3D-projected engineering leader-line annotations.
 * Computes anti-collision vertical label spacing and safe container edge bounds
 * at 60fps directly on SVG elements without React re-renders.
 */
export const EngineeringAnnotations = forwardRef(function EngineeringAnnotations(
  { items = [], textSide = 'none' },
  ref
) {
  const nodesRef = useRef(new Map());

  useImperativeHandle(
    ref,
    () => ({
      update(projected, width, height, dynamicTextSide = textSide) {
        if (!width || !height) return;
        const isCompact = width < 640;
        const activeSide = dynamicTextSide || textSide;

        // Safe horizontal bounds ensuring neither anchors nor text spans overlap text columns or viewport edges
        const leftBound = !isCompact && activeSide === 'left' ? Math.round(width * 0.42) : 16;
        const rightBound =
          !isCompact && activeSide === 'right' ? Math.round(width * 0.58) : width - 16;

        const minY = isCompact ? 26 : 88;
        const maxY = height - (isCompact ? 34 : 38);

        const resolved = [];
        for (let i = 0; i < projected.length; i++) {
          const item = projected[i];
          const el = nodesRef.current.get(item.id);
          if (!el) continue;

          if (!item.visible || (isCompact && item.hideOnMobile)) {
            el.group.setAttribute('opacity', '0');
            continue;
          }

          const ax = Math.max(20, Math.min(width - 20, item.x));
          const ay = Math.max(minY, Math.min(maxY, item.y));

          const textSpan = isCompact
            ? Math.min(155, Math.max(70, (item.label?.length || 10) * 7.6))
            : 175;

          const centerPivot = (leftBound + rightBound) * 0.5;
          let alignRight =
            item.align === 'right'
              ? true
              : item.align === 'left'
              ? false
              : ax < centerPivot;

          if (!isCompact && activeSide === 'left') alignRight = true;
          if (!isCompact && activeSide === 'right') alignRight = false;

          // Automatically flip inward if pointing outward would overflow the safe boundary
          if (alignRight && ax + 44 + textSpan > rightBound && ax - 44 - textSpan >= leftBound) {
            alignRight = false;
          } else if (!alignRight && ax - 44 - textSpan < leftBound && ax + 44 + textSpan <= rightBound) {
            alignRight = true;
          }

          const dx = Math.abs(item.elbowX ?? (isCompact ? 14 : 30)) * (alignRight ? 1 : -1);
          const dy = item.elbowY ?? (ay > height * 0.56 ? -24 : 24);
          const arm = item.armLength ?? (isCompact ? 20 : 40);

          const ex = Math.max(leftBound + 12, Math.min(rightBound - 12, ax + dx));
          const ey = Math.max(minY, Math.min(maxY, ay + dy));
          const lx = alignRight
            ? Math.max(leftBound + 20, Math.min(rightBound - textSpan, ex + arm))
            : Math.min(rightBound - 20, Math.max(leftBound + textSpan, ex - arm));

          resolved.push({ item, el, ax, ay, ex, ey, lx, alignRight });
        }

        // Two-pass vertical separation on annotations sharing similar horizontal sides
        resolved.sort((a, b) => a.ey - b.ey);
        const minGap = isCompact ? 34 : 40;
        for (let i = 1; i < resolved.length; i++) {
          const prev = resolved[i - 1];
          const curr = resolved[i];
          const sameSide = Math.abs(prev.lx - curr.lx) < (isCompact ? 200 : 280);
          if (sameSide && curr.ey - prev.ey < minGap) {
            curr.ey = Math.min(maxY, prev.ey + minGap);
          }
        }
        for (let i = resolved.length - 2; i >= 0; i--) {
          const next = resolved[i + 1];
          const curr = resolved[i];
          const sameSide = Math.abs(next.lx - curr.lx) < (isCompact ? 200 : 280);
          if (sameSide && next.ey - curr.ey < minGap) {
            curr.ey = Math.max(minY, next.ey - minGap);
          }
        }

        for (let i = 0; i < resolved.length; i++) {
          const { item, el, ax, ay, ex, ey, lx, alignRight } = resolved[i];

          const pts = `${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${lx.toFixed(1)},${ey.toFixed(1)}`;
          el.glow.setAttribute('points', pts);
          el.line.setAttribute('points', pts);
          el.dot.setAttribute('cx', ax.toFixed(1));
          el.dot.setAttribute('cy', ay.toFixed(1));
          el.ring.setAttribute('cx', ax.toFixed(1));
          el.ring.setAttribute('cy', ay.toFixed(1));

          const textAnchor = alignRight ? 'start' : 'end';
          const textX = alignRight ? lx + 7 : lx - 7;
          el.title.setAttribute('x', textX.toFixed(1));
          el.title.setAttribute('y', (ey - 2).toFixed(1));
          el.title.setAttribute('text-anchor', textAnchor);

          if (el.sub) {
            el.sub.style.display = isCompact ? 'none' : 'block';
            el.sub.setAttribute('x', textX.toFixed(1));
            el.sub.setAttribute('y', (ey + 10).toFixed(1));
            el.sub.setAttribute('text-anchor', textAnchor);
          }

          const active = item.active;
          el.group.setAttribute('opacity', String(item.alpha ?? (active ? 1 : 0.88)));
          el.line.setAttribute('stroke-width', active ? '1.45' : '1.0');
          el.glow.setAttribute('opacity', active ? '0.45' : '0.2');
          el.ring.setAttribute('r', active ? '6.5' : '4.5');
          el.ring.setAttribute('opacity', active ? '0.95' : '0.45');
          el.dot.setAttribute('r', active ? '3.1' : '2.3');
          el.title.setAttribute('fill', active ? '#FFFFFF' : 'rgba(255,255,255,0.9)');
        }
      },
    }),
    [textSide]
  );

  if (!items || items.length === 0) return null;

  return (
    <svg
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'visible',
        zIndex: 4,
      }}
    >
      {items.map((item) => {
        const accent = item.accent || '#00D5FF';
        return (
          <g
            key={item.id}
            opacity="0"
            style={{ transition: 'opacity 180ms ease-out' }}
            ref={(group) => {
              if (!group) {
                nodesRef.current.delete(item.id);
                return;
              }
              nodesRef.current.set(item.id, {
                group,
                glow: group.querySelector('[data-role="glow"]'),
                line: group.querySelector('[data-role="line"]'),
                ring: group.querySelector('[data-role="ring"]'),
                dot: group.querySelector('[data-role="dot"]'),
                title: group.querySelector('[data-role="title"]'),
                sub: group.querySelector('[data-role="sub"]'),
              });
            }}
          >
            <polyline
              data-role="glow"
              fill="none"
              stroke={accent}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.2"
            />
            <polyline
              data-role="line"
              fill="none"
              stroke={accent}
              strokeWidth="1.0"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            <circle
              data-role="ring"
              r="4.5"
              fill="none"
              stroke={accent}
              strokeWidth="0.9"
              opacity="0.45"
            />
            <circle data-role="dot" r="2.3" fill={accent} />
            <text
              data-role="title"
              fill="rgba(255,255,255,0.9)"
              fontSize="10"
              fontWeight="600"
              fontFamily="'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
              letterSpacing="0.14em"
              style={{
                textShadow: '0 1px 8px rgba(0,0,0,0.92)',
                textTransform: 'uppercase',
              }}
            >
              {item.label}
            </text>
            {item.sublabel && (
              <text
                data-role="sub"
                fill="rgba(255,255,255,0.56)"
                fontSize="8.5"
                fontFamily="'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
                letterSpacing="0.08em"
                style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
              >
                {item.sublabel}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
});

export default EngineeringAnnotations;
