import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

const DIVISIONS = [
  {
    num: '01',
    id: 'tech-solutions',
    title: 'TECHNOLOGY SOLUTIONS',
    subtitle: 'Full-Stack Software, Mobile & Cloud Engineering',
    description:
      'Production-grade websites, web applications, iOS/Android apps, custom backend APIs, cloud integrations, and precision UI/UX systems.',
    capabilities: [
      'Website & Web Applications',
      'Android & iOS Apps',
      'Custom Software & APIs',
      'Backend & Cloud Integrations',
      'UI/UX Engineering',
    ],
    ctaLabel: 'Explore Solutions',
    action: 'service:Web Development',
  },
  {
    num: '02',
    id: 'ai-automation',
    title: 'AI & AUTOMATION',
    subtitle: 'Custom AI Agents & Workflow Systems',
    description:
      'Intelligent business assistants, WhatsApp automation pipelines, customer support chatbots, and custom LLM-integrated applications.',
    capabilities: [
      'Custom AI Agents & Chatbots',
      'WhatsApp & CRM Automation',
      'Workflow Orchestration',
      'Custom AI Applications',
      'Intelligent Assistants',
    ],
    ctaLabel: 'Inspect AI Engine',
    action: 'scroll:ai-engineering',
  },
  {
    num: '03',
    id: 'products',
    title: 'PRODUCTS',
    subtitle: 'Proprietary Software Developed by Assets Weber',
    description:
      'Standalone software platforms owned and engineered in-house—distinct from client services, built for scalable operations.',
    capabilities: [
      'CRM Software (In Development)',
      'Business Management Platforms',
      'AI Productivity Tools',
      'School Management Systems',
      'Content Automation Tools',
    ],
    ctaLabel: 'View Products',
    action: 'scroll:products',
  },
  {
    num: '04',
    id: 'creative-tech',
    title: 'CREATIVE TECHNOLOGY',
    subtitle: '3D, VFX, Game Dev & Cinematic Production',
    description:
      'High-retention video editing, visual effects, 3D motion graphics, game development, and interactive digital brand experiences.',
    capabilities: [
      'Cinematic Video & Editing',
      'VFX & 3D Animation',
      'Game Development',
      'Motion Graphics',
      'Interactive Experiences',
    ],
    ctaLabel: 'View Creative Tech',
    action: 'scroll:creative-tech',
  },
  {
    num: '05',
    id: 'academy',
    title: 'ASSETS WEBER ACADEMY',
    subtitle: 'Free Learning Resources & Paid Mentorship',
    description:
      'Hands-on education in coding, web development, AI, automation, game dev, video editing, and VFX—built around real projects.',
    capabilities: [
      'Coding & Web Development',
      'AI & Automation Tracks',
      'Game Dev, Video & VFX',
      'Practical Real-World Projects',
      '1-on-1 Mentorship',
    ],
    ctaLabel: 'Open Academy',
    action: 'page:learning',
  },
];

function DivisionVisual({ id, active }) {
  if (id === 'tech-solutions') {
    return (
      <svg viewBox="0 0 260 120" style={{ width: '100%', height: 110 }}>
        <rect x="18" y="16" width="144" height="84" rx="4" fill="#08080B" stroke={active ? '#FF174F' : 'rgba(255,255,255,0.16)'} />
        <line x1="18" y1="34" x2="162" y2="34" stroke="rgba(255,255,255,0.1)" />
        <rect x="28" y="44" width="52" height="44" rx="2" fill="rgba(255,23,79,0.12)" stroke="rgba(255,23,79,0.4)" />
        <rect x="88" y="44" width="64" height="18" rx="2" fill="rgba(255,255,255,0.06)" />
        <rect x="88" y="70" width="48" height="18" rx="2" fill="rgba(255,255,255,0.04)" />
        <rect x="176" y="28" width="66" height="62" rx="4" fill="#111116" stroke="rgba(255,255,255,0.22)" />
        <text x="209" y="56" textAnchor="middle" fill="#FF174F" fontFamily="monospace" fontSize="8">API // DB</text>
        <text x="209" y="72" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="7">REST + WS</text>
      </svg>
    );
  }
  if (id === 'ai-automation') {
    return (
      <svg viewBox="0 0 260 120" style={{ width: '100%', height: 110 }}>
        <line x1="48" y1="60" x2="130" y2="60" stroke="#FF174F" strokeWidth="1.5" />
        <line x1="130" y1="60" x2="212" y2="32" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        <line x1="130" y1="60" x2="212" y2="88" stroke="#FF174F" strokeWidth="1.2" />
        <circle cx="48" cy="60" r="14" fill="#111116" stroke="rgba(255,255,255,0.25)" />
        <circle cx="130" cy="60" r="24" fill="#111116" stroke="#FF174F" strokeWidth="1.6" />
        <text x="130" y="63" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="9">AI CORE</text>
        <circle cx="212" cy="32" r="12" fill="#111116" stroke="rgba(255,255,255,0.25)" />
        <circle cx="212" cy="88" r="12" fill="#111116" stroke="#FF174F" />
      </svg>
    );
  }
  if (id === 'products') {
    return (
      <svg viewBox="0 0 260 120" style={{ width: '100%', height: 110 }}>
        <rect x="20" y="28" width="110" height="72" rx="4" fill="#08080B" stroke="rgba(255,255,255,0.16)" />
        <rect x="76" y="16" width="118" height="76" rx="4" fill="#111116" stroke={active ? '#FF174F' : 'rgba(255,255,255,0.22)'} />
        <rect x="132" y="34" width="108" height="68" rx="4" fill="#0B0B10" stroke="rgba(255,23,79,0.42)" />
        <text x="186" y="64" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="8">AW SUITE</text>
        <text x="186" y="78" textAnchor="middle" fill="#FF174F" fontFamily="monospace" fontSize="7">PROPRIETARY</text>
      </svg>
    );
  }
  if (id === 'creative-tech') {
    return (
      <svg viewBox="0 0 260 120" style={{ width: '100%', height: 110 }}>
        <rect x="22" y="16" width="216" height="58" rx="4" fill="#08080B" stroke="rgba(255,255,255,0.16)" />
        <polygon points="118,32 148,45 118,58" fill="#FF174F" />
        <rect x="22" y="84" width="216" height="20" rx="2" fill="#111116" stroke="rgba(255,255,255,0.12)" />
        <rect x="34" y="88" width="64" height="12" rx="1" fill="rgba(255,23,79,0.45)" />
        <rect x="104" y="88" width="84" height="12" rx="1" fill="rgba(255,255,255,0.14)" />
        <line x1="130" y1="80" x2="130" y2="108" stroke="#FF174F" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 120" style={{ width: '100%', height: 110 }}>
      <rect x="20" y="18" width="136" height="84" rx="4" fill="#08080B" stroke={active ? '#FF174F' : 'rgba(255,255,255,0.18)'} />
      <text x="32" y="42" fill="#FF174F" fontFamily="monospace" fontSize="8">&gt; learn.build()</text>
      <rect x="32" y="54" width="96" height="6" rx="2" fill="rgba(255,255,255,0.14)" />
      <rect x="32" y="68" width="76" height="6" rx="2" fill="rgba(255,23,79,0.4)" />
      <rect x="168" y="18" width="72" height="84" rx="4" fill="#111116" stroke="rgba(255,255,255,0.14)" />
      <text x="204" y="54" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="8">TRACKS</text>
      <text x="204" y="70" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="7">PROJECTS</text>
    </svg>
  );
}

export function CapabilitiesDivisions({ onPickService, onNavigate, onScrollSection }) {
  const [activeId, setActiveId] = useState('tech-solutions');

  const handleAction = (action) => {
    if (action.startsWith('service:') && onPickService) {
      onPickService(action.replace('service:', ''));
    } else if (action.startsWith('scroll:') && onScrollSection) {
      onScrollSection(action.replace('scroll:', ''));
    } else if (action.startsWith('page:') && onNavigate) {
      onNavigate(action.replace('page:', ''));
    }
  };

  return (
    <section
      id="solutions"
      className="aw-section"
      style={{
        backgroundColor: '#0A0A0D',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 04 // FIVE CORE DIVISIONS"
          title="ENGINEERED FOR WHAT'S NEXT."
          accentWord="WHAT'S NEXT."
          subtitle="Five integrated divisions spanning custom engineering, AI automation, proprietary software products, creative technology, and practical tech education."
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
            gap: 18,
          }}
        >
          {DIVISIONS.map((div) => {
            const isActive = activeId === div.id;
            return (
              <article
                key={div.id}
                onMouseEnter={() => setActiveId(div.id)}
                onFocus={() => setActiveId(div.id)}
                style={{
                  position: 'relative',
                  padding: 24,
                  borderRadius: 8,
                  backgroundColor: isActive ? '#111116' : '#07070A',
                  border: `1px solid ${isActive ? 'rgba(255, 23, 79, 0.55)' : 'rgba(255, 255, 255, 0.09)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 18,
                  transition: 'border-color 0.25s ease, background-color 0.25s ease, transform 0.25s ease',
                  transform: isActive ? 'translateY(-3px)' : 'none',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <TechnicalTag tone={isActive ? 'red' : 'neutral'}>DIVISION {div.num}</TechnicalTag>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#92929B' }}>
                      {div.subtitle.split(' ')[0]}
                    </span>
                  </div>

                  {/* Interactive technical schematic */}
                  <div
                    style={{
                      marginBottom: 18,
                      borderRadius: 6,
                      backgroundColor: '#050507',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      padding: 8,
                    }}
                  >
                    <DivisionVisual id={div.id} active={isActive} />
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--aw-font-display)',
                      fontSize: '2rem',
                      letterSpacing: '0.03em',
                      color: '#FFFFFF',
                      margin: '0 0 6px',
                      lineHeight: 1,
                    }}
                  >
                    {div.title}
                  </h3>
                  <div
                    style={{
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.7rem',
                      color: '#FF174F',
                      marginBottom: 10,
                    }}
                  >
                    {div.subtitle}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: '#92929B' }}>
                    {div.description}
                  </p>

                  <ul
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      margin: '16px 0 0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    {div.capabilities.map((cap) => (
                      <li
                        key={cap}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontFamily: 'var(--aw-font-mono)',
                          fontSize: '0.72rem',
                          color: isActive ? '#FFFFFF' : '#92929B',
                        }}
                      >
                        <span style={{ width: 4, height: 4, backgroundColor: '#FF174F', flexShrink: 0 }} />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(div.action)}
                  style={{
                    marginTop: 8,
                    padding: '11px 14px',
                    borderRadius: 5,
                    backgroundColor: isActive ? 'rgba(255, 23, 79, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${isActive ? 'rgba(255, 23, 79, 0.45)' : 'rgba(255, 255, 255, 0.1)'}`,
                    color: '#FFFFFF',
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{div.ctaLabel}</span>
                  <ArrowUpRight size={15} color="#FF174F" />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
