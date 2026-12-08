import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lightbulb, Network, Code2, Boxes, Cpu, LayoutDashboard } from 'lucide-react';
import { SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    id: 'idea',
    num: '01',
    label: 'IDEA',
    title: 'Problem Definition & System Intent',
    summary: 'Every platform begins as a structured operational goal—identifying manual bottlenecks, user friction, and measurable outcomes.',
    icon: Lightbulb,
    status: 'CONCEPT VECTOR INITIALIZED',
  },
  {
    id: 'architecture',
    num: '02',
    label: 'ARCHITECTURE',
    title: 'Technical System Blueprint',
    summary: 'Designing clean data boundaries, secure authentication layers, event pipelines, and fault-tolerant service contracts.',
    icon: Network,
    status: 'TOPOLOGY MAPPED',
  },
  {
    id: 'development',
    num: '03',
    label: 'CODE',
    title: 'Type-Safe Engineering & Logic',
    summary: 'Writing modular frontend interfaces, backend services, and real-time event handlers engineered for long-term maintainability.',
    icon: Code2,
    status: 'COMPILER VERIFIED',
  },
  {
    id: 'assembly',
    num: '04',
    label: 'COMPONENTS / DB / API',
    title: 'Database, APIs & Interface Assembly',
    summary: 'Connecting MongoDB/PostgreSQL schemas, REST & WebSocket endpoints, and reusable interface primitives into a cohesive system.',
    icon: Boxes,
    status: 'SERVICES LINKED',
  },
  {
    id: 'intelligence',
    num: '05',
    label: 'INTELLIGENCE',
    title: 'AI Processing & Automation Layer',
    summary: 'Embedding reasoning agents, automated triggers, and decision engines directly into business workflows.',
    icon: Cpu,
    status: 'AI PIPELINE ACTIVE',
  },
  {
    id: 'application',
    num: '06',
    label: 'APPLICATION',
    title: 'From Complex Ideas to Powerful Digital Solutions.',
    summary: 'All modules converge into a responsive, production-grade digital platform ready for real users and business operations.',
    icon: LayoutDashboard,
    status: 'PRODUCTION READY',
  },
];

function StageVisual({ stageIndex }) {
  // Stage 0: Idea Node
  if (stageIndex === 0) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="red">STAGE 01 // IDEA NODE</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>VECTOR: UNIFIED</span>
        </div>

        <div style={{ display: 'grid', placeItems: 'center', paddingBlock: 24 }}>
          <svg viewBox="0 0 360 220" style={{ width: '100%', maxWidth: 360 }}>
            <circle cx="180" cy="110" r="88" fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
            <circle cx="180" cy="110" r="58" fill="rgba(255,23,79,0.08)" stroke="rgba(255,23,79,0.45)" />
            <polygon points="180,58 228,110 180,162 132,110" fill="#111116" stroke="#FF174F" strokeWidth="1.5" />
            <circle cx="180" cy="110" r="8" fill="#FF174F" />
            <line x1="40" y1="110" x2="122" y2="110" stroke="rgba(255,255,255,0.2)" />
            <line x1="238" y1="110" x2="320" y2="110" stroke="rgba(255,255,255,0.2)" />
            <text x="180" y="195" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="10" letterSpacing="2">
              CORE OBJECTIVE // PROBLEM SPACE
            </text>
          </svg>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {['REQUIREMENTS', 'USER FLOW', 'SCOPE SPEC'].map((item) => (
            <div key={item} style={{ padding: '10px 12px', background: '#0A0A0D', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 4, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FFFFFF' }}>
              {item}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Stage 1: Architecture Diagram
  if (stageIndex === 1) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="red">STAGE 02 // SYSTEM ARCHITECTURE</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>TOPOLOGY DIAGRAM</span>
        </div>

        <svg viewBox="0 0 520 260" style={{ width: '100%', marginBlock: 12 }}>
          {/* Nodes */}
          <rect x="20" y="96" width="108" height="64" rx="4" fill="#111116" stroke="rgba(255,255,255,0.22)" />
          <text x="74" y="124" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">CLIENT UI</text>
          <text x="74" y="142" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="9">WEB / MOBILE</text>

          <rect x="196" y="96" width="124" height="64" rx="4" fill="#111116" stroke="#FF174F" strokeWidth="1.5" />
          <text x="258" y="124" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">API GATEWAY</text>
          <text x="258" y="142" textAnchor="middle" fill="#FF174F" fontFamily="monospace" fontSize="9">AUTH &amp; ROUTING</text>

          <rect x="386" y="34" width="114" height="58" rx="4" fill="#111116" stroke="rgba(255,255,255,0.2)" />
          <text x="443" y="60" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">AI ENGINE</text>
          <text x="443" y="76" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="9">AGENTS / LLM</text>

          <rect x="386" y="168" width="114" height="58" rx="4" fill="#111116" stroke="rgba(255,255,255,0.2)" />
          <text x="443" y="194" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">DATA STORE</text>
          <text x="443" y="210" textAnchor="middle" fill="#92929B" fontFamily="monospace" fontSize="9">DB / STORAGE</text>

          {/* Connections */}
          <line x1="128" y1="128" x2="196" y2="128" stroke="#FF174F" strokeWidth="1.5" />
          <path d="M 320 118 C 352 118, 354 63, 386 63" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <path d="M 320 138 C 352 138, 354 197, 386 197" fill="none" stroke="#FF174F" strokeWidth="1.5" />
        </svg>

        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B' }}>
          [BLUEPRINT] Separation of client, API gateway, intelligence layer &amp; persistent storage.
        </div>
      </div>
    );
  }

  // Stage 2: Code Editor
  if (stageIndex === 2) {
    const codeLines = [
      { ln: '01', txt: 'export async function executePipeline(req: ProjectInput) {', hi: false },
      { ln: '02', txt: '  const schema = await validateArchitecture(req.spec);', hi: false },
      { ln: '03', txt: '  const api = createGateway({ auth: "jwt", rateLimit: true });', hi: true },
      { ln: '04', txt: '  const aiNode = await initAutomationAgent(schema.workflows);', hi: true },
      { ln: '05', txt: '  return await deploySystem({ api, aiNode, db: "mongodb" });', hi: false },
      { ln: '06', txt: '}', hi: false },
    ];
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="red">STAGE 03 // DEVELOPMENT</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>engine.pipeline.ts</span>
        </div>

        <div
          style={{
            backgroundColor: '#050507',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 6,
            padding: '16px 14px',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.76rem',
            lineHeight: 1.75,
            overflowX: 'auto',
          }}
        >
          {codeLines.map((line) => (
            <div
              key={line.ln}
              style={{
                display: 'flex',
                gap: 14,
                padding: '2px 8px',
                borderRadius: 3,
                backgroundColor: line.hi ? 'rgba(255, 23, 79, 0.1)' : 'transparent',
                borderLeft: line.hi ? '2px solid #FF174F' : '2px solid transparent',
              }}
            >
              <span style={{ color: '#555562', userSelect: 'none' }}>{line.ln}</span>
              <span style={{ color: line.hi ? '#FFFFFF' : '#B4B4BE', whiteSpace: 'pre' }}>{line.txt}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
          <span style={{ color: '#FF174F' }}>● BUILD PASSING</span>
          <span>TYPESCRIPT + NODE + REACT</span>
        </div>
      </div>
    );
  }

  // Stage 3: Components / Database / API Assembly
  if (stageIndex === 3) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="red">STAGE 04 // SYSTEM ASSEMBLY</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>3 MODULES LINKED</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <div style={{ padding: 14, background: '#0A0A0D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F', marginBottom: 8 }}>DATABASE</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              users
              <br />
              projects
              <br />
              workflows
            </div>
          </div>

          <div style={{ padding: 14, background: '#0A0A0D', border: '1px solid rgba(255,23,79,0.4)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F', marginBottom: 8 }}>API LAYER</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              POST /projects
              <br />
              WS /telemetry
              <br />
              AUTH /jwt
            </div>
          </div>

          <div style={{ padding: 14, background: '#0A0A0D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F', marginBottom: 8 }}>UI SYSTEM</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              &lt;Dashboard /&gt;
              <br />
              &lt;WorkflowHUD /&gt;
              <br />
              &lt;ClientPortal /&gt;
            </div>
          </div>
        </div>

        <div style={{ padding: '10px 14px', background: 'rgba(255, 23, 79, 0.08)', border: '1px solid rgba(255, 23, 79, 0.25)', borderRadius: 4, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FFFFFF' }}>
          SYNCED: Schema contracts ↔ REST &amp; WebSocket APIs ↔ Reactive Frontend
        </div>
      </div>
    );
  }

  // Stage 4: Intelligence
  if (stageIndex === 4) {
    const chain = ['INPUT CONTEXT', 'AI REASONING', 'TOOL ROUTER', 'AUTOMATED ACTION'];
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="red">STAGE 05 // INTELLIGENCE LAYER</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FF174F' }}>AI NODE ATTACHED</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {chain.map((step, i) => (
            <div
              key={step}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 5,
                backgroundColor: i === 1 || i === 2 ? 'rgba(255, 23, 79, 0.1)' : '#0A0A0D',
                border: `1px solid ${i === 1 || i === 2 ? 'rgba(255, 23, 79, 0.45)' : 'rgba(255, 255, 255, 0.09)'}`,
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.75rem',
              }}
            >
              <span style={{ color: '#FFFFFF' }}>0{i + 1} // {step}</span>
              <span style={{ color: '#FF174F', fontSize: '0.66rem' }}>ACTIVE</span>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#92929B' }}>
          Custom AI agents &amp; workflow triggers integrated directly into the product backend.
        </div>
      </div>
    );
  }

  // Stage 5: Final Application Dashboard
  return (
    <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TechnicalTag tone="red">STAGE 06 // DEPLOYED APPLICATION</TechnicalTag>
        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#34C759' }}>● SYSTEM LIVE</span>
      </div>

      {/* Assembled App Window Mockup */}
      <div
        style={{
          backgroundColor: '#07070A',
          border: '1px solid rgba(255, 23, 79, 0.38)',
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            backgroundColor: '#111116',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.68rem',
            color: '#92929B',
          }}
        >
          <span>ASSETS WEBER // PRODUCTION CONSOLE</span>
          <span style={{ color: '#FF174F' }}>READY</span>
        </div>

        <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {['Client Workspace', 'AI Workflow Engine', 'API Telemetry', 'Cloud Storage'].map((nav, i) => (
              <div
                key={nav}
                style={{
                  padding: '8px 10px',
                  borderRadius: 4,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  color: i === 0 ? '#FFFFFF' : '#92929B',
                  backgroundColor: i === 0 ? 'rgba(255, 23, 79, 0.14)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${i === 0 ? 'rgba(255, 23, 79, 0.35)' : 'rgba(255,255,255,0.06)'}`,
                }}
              >
                {nav}
              </div>
            ))}
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 4,
              backgroundColor: '#0A0A0D',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#FF174F' }}>
              UNIFIED DIGITAL PRODUCT
            </div>
            <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '0.95rem', fontWeight: 600, color: '#FFFFFF', lineHeight: 1.35 }}>
              FROM COMPLEX IDEAS TO POWERFUL DIGITAL SOLUTIONS.
            </div>
            <div style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: '100%', height: '100%', backgroundColor: '#FF174F' }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FFFFFF' }}>
        End-to-end engineering: architecture, code, data, AI, and production launch.
      </div>
    </div>
  );
}

export function CodeToAppShowcase() {
  const sectionRef = useRef(null);
  const triggerRef = useRef(null);
  const [activeStage, setActiveStage] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.innerWidth >= 960;
    if (reduced || !isDesktop) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: triggerRef.current,
        start: 'top top+=84',
        end: '+=2000',
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          setScrollProgress(p);
          const idx = Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
          setActiveStage(idx);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const current = STAGES[activeStage];
  const CurrentIcon = current.icon;

  return (
    <section
      id="engineering"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#050505',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div ref={triggerRef} className="aw-container">
        <SectionHeader
          eyebrow="SECTION 03 // THE ENGINEERING PROCESS"
          title="IDEAS ARE NOTHING WITHOUT EXECUTION."
          accentWord="EXECUTION."
          subtitle="Scroll or select a stage to watch how Assets Weber transforms an abstract product concept into an engineered, AI-enabled application."
        />

        {/* Progress Bar */}
        <div
          style={{
            height: 2,
            width: '100%',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            marginBottom: 24,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.max(16.6, ((activeStage + 1) / STAGES.length) * 100, scrollProgress * 100)}%`,
              backgroundColor: '#FF174F',
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        {/* Interactive Stage Grid */}
        <div
          className="aw-code-app-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 0.9fr) minmax(0, 1.35fr)',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          {/* Left: 6 Stages Rail */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const active = idx === activeStage;
              const passed = idx < activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '13px 16px',
                    borderRadius: 6,
                    textAlign: 'left',
                    backgroundColor: active ? 'rgba(255, 23, 79, 0.1)' : '#0A0A0D',
                    border: `1px solid ${active ? '#FF174F' : passed ? 'rgba(255, 23, 79, 0.24)' : 'rgba(255, 255, 255, 0.08)'}`,
                    transition: 'all 0.22s ease',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 4,
                      backgroundColor: active ? '#FF174F' : 'rgba(255, 255, 255, 0.04)',
                      color: active ? '#FFFFFF' : '#92929B',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={16} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.68rem',
                        letterSpacing: '0.14em',
                        color: active ? '#FF174F' : '#92929B',
                      }}
                    >
                      STAGE {stage.num} — {stage.label}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--aw-font-heading)',
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        color: '#FFFFFF',
                        marginTop: 2,
                      }}
                    >
                      {stage.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Synchronized Engineering Laboratory Stage Viewport */}
          <div
            style={{
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 23, 79, 0.3)',
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: 420,
              boxShadow: '0 28px 64px rgba(0, 0, 0, 0.7)',
            }}
          >
            <div style={{ flex: 1 }}>
              <StageVisual stageIndex={activeStage} />
            </div>

            <div
              style={{
                padding: '18px 28px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                backgroundColor: '#0A0A0D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 560 }}>
                <CurrentIcon size={18} color="#FF174F" style={{ flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5, color: '#C4C4CC' }}>
                  {current.summary}
                </p>
              </div>
              <span
                style={{
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.14em',
                  color: '#FF174F',
                }}
              >
                {current.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 959px) {
          .aw-code-app-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
