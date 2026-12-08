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
    tone: 'orange',
    color: '#FF963D',
    title: 'Problem Definition & System Intent',
    summary: 'Every platform starts with measurable operational goals—identifying manual friction and user workflows.',
    icon: Lightbulb,
    status: 'CONCEPT VECTOR INITIALIZED',
  },
  {
    id: 'architecture',
    num: '02',
    label: 'ARCHITECTURE',
    tone: 'blue',
    color: '#3478F6',
    title: 'Technical System Blueprint',
    summary: 'Designing clean data boundaries, authentication layers, API gateways, and cloud storage paths.',
    icon: Network,
    status: 'TOPOLOGY MAPPED',
  },
  {
    id: 'development',
    num: '03',
    label: 'CODE',
    tone: 'cyan',
    color: '#00D5FF',
    title: 'Type-Safe Engineering & Logic',
    summary: 'Writing modular UI interfaces, REST & WebSocket backends, and resilient runtime services.',
    icon: Code2,
    status: 'COMPILER VERIFIED',
  },
  {
    id: 'assembly',
    num: '04',
    label: 'COMPONENTS / DB / API',
    tone: 'green',
    color: '#45D483',
    title: 'Database, APIs & UI Assembly',
    summary: 'Connecting schemas, endpoints, file pipelines, and responsive components into one unified system.',
    icon: Boxes,
    status: 'MODULES SYNCHRONIZED',
  },
  {
    id: 'intelligence',
    num: '05',
    label: 'INTELLIGENCE',
    tone: 'purple',
    color: '#9164FF',
    title: 'AI Processing & Automation Layer',
    summary: 'Embedding reasoning agents, WhatsApp automation triggers, and smart workflows directly into the core.',
    icon: Cpu,
    status: 'AI PIPELINE ACTIVE',
  },
  {
    id: 'application',
    num: '06',
    label: 'APPLICATION',
    tone: 'red',
    color: '#FF174F',
    title: 'From Complex Ideas to Digital Reality.',
    summary: 'Hardware, software, data, and automation converge into a fast production platform.',
    icon: LayoutDashboard,
    status: 'PRODUCTION READY',
  },
];

function StageVisual({ stageIndex }) {
  const stage = STAGES[stageIndex] || STAGES[0];
  const accent = stage.color;

  if (stageIndex === 0) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="orange">STAGE 01 // IDEA VECTOR</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#9DA5B4' }}>SCOPE DEFINITION</span>
        </div>

        <div style={{ display: 'grid', placeItems: 'center', paddingBlock: 24 }}>
          <svg viewBox="0 0 360 220" style={{ width: '100%', maxWidth: 360 }}>
            <circle cx="180" cy="110" r="88" fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
            <circle cx="180" cy="110" r="58" fill="rgba(255,150,61,0.09)" stroke="rgba(255,150,61,0.48)" />
            <polygon points="180,58 228,110 180,162 132,110" fill="#10131C" stroke="#FF963D" strokeWidth="1.5" />
            <circle cx="180" cy="110" r="8" fill="#FF963D" />
            <line x1="40" y1="110" x2="122" y2="110" stroke="rgba(255,255,255,0.22)" />
            <line x1="238" y1="110" x2="320" y2="110" stroke="rgba(255,255,255,0.22)" />
            <text x="180" y="195" textAnchor="middle" fill="#9DA5B4" fontFamily="monospace" fontSize="10" letterSpacing="2">
              CORE OBJECTIVE // PROBLEM SPACE
            </text>
          </svg>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {['REQUIREMENTS', 'USER FLOW', 'SCOPE SPEC'].map((item) => (
            <div key={item} style={{ padding: '10px 12px', background: '#070A10', border: `1px solid ${accent}40`, borderRadius: 4, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FFFFFF' }}>
              {item}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stageIndex === 1) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="blue">STAGE 02 // SYSTEM ARCHITECTURE</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#9DA5B4' }}>TOPOLOGY DIAGRAM</span>
        </div>

        <svg viewBox="0 0 520 260" style={{ width: '100%', marginBlock: 12 }}>
          <rect x="20" y="96" width="108" height="64" rx="4" fill="#0F1420" stroke="#00D5FF" />
          <text x="74" y="124" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">CLIENT UI</text>
          <text x="74" y="142" textAnchor="middle" fill="#00D5FF" fontFamily="monospace" fontSize="9">WEB / MOBILE</text>

          <rect x="196" y="96" width="124" height="64" rx="4" fill="#0F1420" stroke="#3478F6" strokeWidth="1.5" />
          <text x="258" y="124" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">API GATEWAY</text>
          <text x="258" y="142" textAnchor="middle" fill="#3478F6" fontFamily="monospace" fontSize="9">AUTH &amp; ROUTING</text>

          <rect x="386" y="34" width="114" height="58" rx="4" fill="#0F1420" stroke="#9164FF" />
          <text x="443" y="60" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">AI ENGINE</text>
          <text x="443" y="76" textAnchor="middle" fill="#9164FF" fontFamily="monospace" fontSize="9">AGENTS / LLM</text>

          <rect x="386" y="168" width="114" height="58" rx="4" fill="#0F1420" stroke="#45D483" />
          <text x="443" y="194" textAnchor="middle" fill="#FFF" fontFamily="monospace" fontSize="11">DATA STORE</text>
          <text x="443" y="210" textAnchor="middle" fill="#45D483" fontFamily="monospace" fontSize="9">DB / DRIVE</text>

          <line x1="128" y1="128" x2="196" y2="128" stroke="#3478F6" strokeWidth="1.8" />
          <path d="M 320 118 C 352 118, 354 63, 386 63" fill="none" stroke="#9164FF" strokeWidth="1.6" />
          <path d="M 320 138 C 352 138, 354 197, 386 197" fill="none" stroke="#45D483" strokeWidth="1.6" />
        </svg>

        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#9DA5B4' }}>
          [BLUEPRINT] Clean separation between client interface, API gateway, AI nodes, and persistent DB.
        </div>
      </div>
    );
  }

  if (stageIndex === 2) {
    const codeLines = [
      { ln: '01', txt: 'export async function executePipeline(req: ProjectInput) {', col: '#00D5FF' },
      { ln: '02', txt: '  const schema = await validateArchitecture(req.spec);', col: '#D4DAE6' },
      { ln: '03', txt: '  const api = createGateway({ auth: "jwt", rateLimit: true });', col: '#3478F6' },
      { ln: '04', txt: '  const aiNode = await initAutomationAgent(schema.workflows);', col: '#9164FF' },
      { ln: '05', txt: '  return await deploySystem({ api, aiNode, db: "mongodb" });', col: '#45D483' },
      { ln: '06', txt: '}', col: '#D4DAE6' },
    ];
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="cyan">STAGE 03 // CODE ENGINEERING</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#00D5FF' }}>engine.pipeline.ts</span>
        </div>

        <div
          style={{
            backgroundColor: '#060910',
            border: '1px solid rgba(0, 213, 255, 0.28)',
            borderRadius: 6,
            padding: '16px 14px',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.76rem',
            lineHeight: 1.75,
            overflowX: 'auto',
          }}
        >
          {codeLines.map((line) => (
            <div key={line.ln} style={{ display: 'flex', gap: 14, padding: '2px 8px' }}>
              <span style={{ color: '#475569', userSelect: 'none' }}>{line.ln}</span>
              <span style={{ color: line.col, whiteSpace: 'pre' }}>{line.txt}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#9DA5B4' }}>
          <span style={{ color: '#45D483' }}>● BUILD PASSING</span>
          <span>TYPESCRIPT + REACT + NODE</span>
        </div>
      </div>
    );
  }

  if (stageIndex === 3) {
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="green">STAGE 04 // SYSTEM ASSEMBLY</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#45D483' }}>3 TIERS LINKED</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <div style={{ padding: 14, background: '#070A10', border: '1px solid rgba(69, 212, 131, 0.4)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#45D483', marginBottom: 8 }}>DATABASE</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              users<br />projects<br />workflows
            </div>
          </div>

          <div style={{ padding: 14, background: '#070A10', border: '1px solid rgba(52, 120, 246, 0.45)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#3478F6', marginBottom: 8 }}>API LAYER</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              POST /projects<br />WS /telemetry<br />AUTH /jwt
            </div>
          </div>

          <div style={{ padding: 14, background: '#070A10', border: '1px solid rgba(0, 213, 255, 0.4)', borderRadius: 6 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#00D5FF', marginBottom: 8 }}>UI SYSTEM</div>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#FFF', lineHeight: 1.7 }}>
              &lt;Dashboard /&gt;<br />&lt;WorkflowHUD /&gt;<br />&lt;ClientPortal /&gt;
            </div>
          </div>
        </div>

        <div style={{ padding: '10px 14px', background: 'rgba(69, 212, 131, 0.1)', border: '1px solid rgba(69, 212, 131, 0.3)', borderRadius: 4, fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FFFFFF' }}>
          SYNCED: Database Schemas ↔ REST &amp; WebSocket APIs ↔ UI Components
        </div>
      </div>
    );
  }

  if (stageIndex === 4) {
    const chain = [
      { name: 'INPUT CONTEXT', col: '#00D5FF' },
      { name: 'AI REASONING', col: '#9164FF' },
      { name: 'TOOL ROUTER', col: '#3478F6' },
      { name: 'AUTOMATED ACTION', col: '#45D483' },
    ];
    return (
      <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <TechnicalTag tone="purple">STAGE 05 // INTELLIGENCE LAYER</TechnicalTag>
          <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#9164FF' }}>AI NODE ATTACHED</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {chain.map((step, i) => (
            <div
              key={step.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 5,
                backgroundColor: `${step.col}14`,
                border: `1px solid ${step.col}55`,
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.75rem',
              }}
            >
              <span style={{ color: '#FFFFFF' }}>0{i + 1} // {step.name}</span>
              <span style={{ color: step.col, fontSize: '0.66rem' }}>ACTIVE</span>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#9DA5B4' }}>
          Custom AI agents &amp; workflow triggers embedded cleanly into product operations.
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 28, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TechnicalTag tone="red">STAGE 06 // DEPLOYED APPLICATION</TechnicalTag>
        <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#45D483' }}>● SYSTEM LIVE</span>
      </div>

      <div
        style={{
          backgroundColor: '#06080E',
          border: '1px solid rgba(0, 213, 255, 0.35)',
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
            backgroundColor: '#0E121D',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.68rem',
            color: '#9DA5B4',
          }}
        >
          <span>ASSETS WEBER // PRODUCTION CONSOLE</span>
          <span style={{ color: '#45D483' }}>READY</span>
        </div>

        <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { label: 'Client Workspace', c: '#3478F6' },
              { label: 'AI Workflow Engine', c: '#9164FF' },
              { label: 'API Telemetry', c: '#00D5FF' },
              { label: 'Cloud Storage', c: '#45D483' },
            ].map((nav, i) => (
              <div
                key={nav.label}
                style={{
                  padding: '8px 10px',
                  borderRadius: 4,
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  color: i === 0 ? '#FFFFFF' : '#9DA5B4',
                  backgroundColor: `${nav.c}18`,
                  border: `1px solid ${nav.c}44`,
                }}
              >
                {nav.label}
              </div>
            ))}
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 4,
              backgroundColor: '#0A0D16',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#00D5FF' }}>
              UNIFIED DIGITAL PRODUCT
            </div>
            <div style={{ fontFamily: 'var(--aw-font-heading)', fontSize: '0.95rem', fontWeight: 600, color: '#FFFFFF', lineHeight: 1.35 }}>
              FROM COMPLEX IDEAS TO POWERFUL DIGITAL SOLUTIONS.
            </div>
            <div style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(90deg, #3478F6, #00D5FF, #45D483)' }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#D4DAE6' }}>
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
        end: '+=1800',
        pin: true,
        scrub: 0.55,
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
        backgroundColor: '#05060A',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div ref={triggerRef} className="aw-container">
        <SectionHeader
          eyebrow="SECTION 07 // THE ENGINEERING PROCESS"
          title="IDEAS ARE NOTHING WITHOUT EXECUTION."
          accentWord="EXECUTION."
          tone={current.tone}
          subtitle="Scroll or select a stage to follow our multi-layer progression from initial concept to deployed software."
        />

        {/* Progress Bar colored per stage */}
        <div
          style={{
            height: 3,
            width: '100%',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            marginBottom: 24,
            overflow: 'hidden',
            borderRadius: 2,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.max(16.6, ((activeStage + 1) / STAGES.length) * 100, scrollProgress * 100)}%`,
              backgroundColor: current.color,
              transition: 'width 0.25s ease, background-color 0.25s ease',
            }}
          />
        </div>

        <div
          className="aw-code-app-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 0.9fr) minmax(0, 1.35fr)',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          {/* Left: 6 Stage Buttons */}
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
                    backgroundColor: active ? `${stage.color}18` : '#0A0D14',
                    border: `1px solid ${active ? stage.color : passed ? `${stage.color}44` : 'rgba(255, 255, 255, 0.08)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.22s ease',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 4,
                      backgroundColor: active ? stage.color : 'rgba(255, 255, 255, 0.05)',
                      color: active ? '#050505' : '#9DA5B4',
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
                        color: active ? stage.color : '#9DA5B4',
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

          {/* Right: Synchronized Stage Viewport */}
          <div
            style={{
              backgroundColor: '#0D1018',
              border: `1px solid ${current.color}55`,
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: 420,
              boxShadow: '0 28px 64px rgba(0, 0, 0, 0.7)',
              transition: 'border-color 0.25s ease',
            }}
          >
            <div style={{ flex: 1 }}>
              <StageVisual stageIndex={activeStage} />
            </div>

            <div
              style={{
                padding: '18px 28px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                backgroundColor: '#080A10',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 560 }}>
                <CurrentIcon size={18} color={current.color} style={{ flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5, color: '#D4DAE6' }}>
                  {current.summary}
                </p>
              </div>
              <span
                style={{
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.14em',
                  color: current.color,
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
