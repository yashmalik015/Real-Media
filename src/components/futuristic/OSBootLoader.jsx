import { useEffect, useState } from 'react';
import { LOGO_URL, COMPANY_NAME } from '../../data/siteData.js';
import { playBootSound } from '../../utils/audio.js';

export function OSBootLoader({ onComplete }) {
  const [percent, setPercent] = useState(18);
  const [statusText, setStatusText] = useState('INITIALIZING DIGITAL EXPERIENCE...');
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sessionStorage.getItem('aw_os_booted') || prefersReduced) {
      sessionStorage.setItem('aw_os_booted', 'true');
      if (onComplete) onComplete();
      return;
    }
    sessionStorage.setItem('aw_os_booted', 'true');

    try {
      playBootSound();
    } catch {
      // ignore autoplay block
    }

    const t1 = setTimeout(() => {
      setPercent(62);
      setStatusText('CALIBRATING 3D SYSTEMS...');
    }, 180);

    const t2 = setTimeout(() => {
      setPercent(100);
      setStatusText('SYSTEM ONLINE');
    }, 420);

    const t3 = setTimeout(() => {
      setIsDone(true);
      setTimeout(() => {
        if (onComplete) onComplete();
      }, 280);
    }, 620);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  if (typeof window !== 'undefined' && sessionStorage.getItem('aw_os_booted') && isDone) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Loading Assets Weber experience"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#050505',
        zIndex: 999999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        opacity: isDone ? 0 : 1,
        pointerEvents: isDone ? 'none' : 'all',
        transition: 'opacity 0.28s ease',
      }}
    >
      <div style={{ width: '100%', maxWidth: 340, textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 20 }}>
          <img
            src={LOGO_URL}
            alt={COMPANY_NAME}
            style={{ width: 36, height: 36, objectFit: 'contain' }}
          />
          <span
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: '1.7rem',
              letterSpacing: '0.24em',
              color: '#FFFFFF',
            }}
          >
            ASSETS WEBER
          </span>
        </div>

        <div
          style={{
            width: '100%',
            height: 2,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            overflow: 'hidden',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: '100%',
              backgroundColor: '#FF174F',
              transition: 'width 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.68rem',
            letterSpacing: '0.16em',
            color: '#92929B',
          }}
        >
          <span>{statusText}</span>
          <span style={{ color: '#FF174F' }}>{percent}%</span>
        </div>
      </div>
    </div>
  );
}
