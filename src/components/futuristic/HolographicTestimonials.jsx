import React, { useState, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { playClickSound, playHoverSound } from '../../utils/audio.js';
import { AnimatedSectionTitle, AnimatedParagraph } from './CinematicTypography.jsx';
import { mediaUrl } from '../../api.js';

gsap.registerPlugin(ScrollTrigger);

export function HolographicTestimonials({ testimonials = [] }) {
  const reviews = testimonials;

  useEffect(() => {
    if (reviews.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.testi-card',
        { y: 30, opacity: 0.8 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: '#testimonials-grid',
            start: 'top 90%',
          }
        }
      );
    });
    return () => ctx.revert();
  }, [reviews]);

  return (
    <section id="testimonials" style={{ padding: 'clamp(60px, 8vw, 100px) clamp(18px, 3vw, 44px)', position: 'relative' }}>
      <div style={{ maxWidth: 'var(--aw-container, 1580px)', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 'clamp(36px, 5vw, 64px)' }}>
          <AnimatedSectionTitle
            label="VERIFIED HOLOGRAPHIC REVIEWS"
            title="CLIENT TRUST & TESTIMONIALS"
            sub="Real feedback from visionary clients who built their next-gen systems with Assets Weber."
            animationStyle="testimonials"
          />
        </div>

        {reviews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 32px' }}>
            <div style={{ fontSize: '3rem', marginBottom: 16, opacity: 0.3 }}>⬡</div>
            <h4 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.6rem', color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
              NO CLIENT REVIEWS YET
            </h4>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.9rem', maxWidth: 460, margin: '0 auto', lineHeight: 1.6 }}>
              Be the first to share your experience with us. Start a project today and join our list of visionary clients.
            </p>
          </div>
        ) : (
          /* Floating 3D Cards */
          <div
            id="testimonials-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: 24
            }}
          >
            {reviews.map((rev, idx) => (
              <div
                key={rev.name || idx}
                onMouseEnter={playHoverSound}
                style={{
                  position: 'relative',
                  padding: 'clamp(20px, 4vw, 36px)',
                  borderRadius: 28,
                  backgroundColor: 'rgba(12, 12, 16, 0.8)',
                  border: '1px solid rgba(255, 45, 85, 0.3)',
                  backdropFilter: 'blur(28px)',
                  boxShadow: '0 25px 60px rgba(0,0,0,0.85)',
                  transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 280
                }}
                className="testi-card"
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                    <div style={{ color: '#ff2d55', fontSize: '1.1rem', letterSpacing: '2px' }}>
                      {'★'.repeat(rev.rating || 5)}
                    </div>
                    <span style={{ fontSize: '0.68rem', fontFamily: 'monospace', color: 'rgba(255,255,255,0.4)' }}>
                      VERIFIED
                    </span>
                  </div>

                  <AnimatedParagraph style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.98rem', lineHeight: 1.7, fontStyle: 'italic', marginBottom: 24 }}>
                    "{rev.review}"
                  </AnimatedParagraph>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  {rev.photo || rev.image || rev.avatar ? (
                    <img
                      src={mediaUrl(rev.photo || rev.image || rev.avatar)}
                      alt={rev.name}
                      style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '1px solid #ff2d55' }}
                    />
                  ) : (
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%', border: '1px solid #ff2d55',
                      backgroundColor: 'rgba(255,45,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#ff2d55', fontWeight: 'bold', fontSize: '1.2rem', flexShrink: 0
                    }}>
                      {(rev.name || 'C').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.95rem' }}>{rev.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)' }}>{rev.company}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .testi-card:hover {
          transform: translateY(-10px) scale(1.03);
          border-color: rgba(255, 45, 85, 0.7) !important;
          box-shadow: 0 30px 70px rgba(255, 45, 85, 0.3) !important;
        }
      `}</style>
    </section>
  );
}
