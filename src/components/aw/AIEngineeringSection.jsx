import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Play, Pause } from 'lucide-react';
import { MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

const AICoreScene3D = lazy(() => import('../three/AICoreScene3D.jsx'));

const STAGE_ACCENTS = ['#00D5FF', '#9164FF', '#3478F6', '#45D483', '#FF963D'];

const WORKFLOW_EXAMPLES = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Lead Qualification',
    tag: 'AI AGENT + WHATSAPP',
    stages: [
      { stage: 'CUSTOMER INPUT', detail: 'Incoming WhatsApp message asking for project pricing & timeline.' },
      { stage: 'AI PROCESSING', detail: 'Extracts service category, scope complexity, and budget intent.' },
      { stage: 'DECISION ENGINE', detail: 'Matches tier rules and checks team availability slots.' },
      { stage: 'BUSINESS AUTOMATION', detail: 'Creates CRM lead record and prepares tailored quote summary.' },
      { stage: 'COMPLETED ACTION', detail: 'Sends instant structured reply & notifies studio handler.' },
    ],
  },
  {
    id: 'support',
    name: 'Intelligent Support Assistant',
    tag: 'CUSTOM AI CHATBOT',
    stages: [
      { stage: 'CUSTOMER INPUT', detail: 'User asks about order status or technical documentation.' },
      { stage: 'AI PROCESSING', detail: 'Queries verified knowledge base and authenticated order state.' },
      { stage: 'DECISION ENGINE', detail: 'Determines direct answer vs. human escalation threshold.' },
      { stage: 'BUSINESS AUTOMATION', detail: 'Logs interaction transcript and updates ticket status.' },
      { stage: 'COMPLETED ACTION', detail: 'Delivers accurate resolution or routes directly to specialist.' },
    ],
  },
  {
    id: 'operations',
    name: 'Workflow & Invoice Sync',
    tag: 'BUSINESS AUTOMATION',
    stages: [
      { stage: 'CUSTOMER INPUT', detail: 'Payment verified or client brief approved in portal.' },
      { stage: 'AI PROCESSING', detail: 'Parses deliverable checklist and milestone dates.' },
      { stage: 'DECISION ENGINE', detail: 'Assigns project pipeline stage and department owner.' },
      { stage: 'BUSINESS AUTOMATION', detail: 'Generates invoice record and dispatches WhatsApp/email alert.' },
      { stage: 'COMPLETED ACTION', detail: 'Workspace updated in real time across team & client portals.' },
    ],
  },
];

export function AIEngineeringSection({ onBuildAI, onOpenSolutions }) {
  const sectionRef = useRef(null);
  const [selectedWorkflowIdx, setSelectedWorkflowIdx] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);

  const workflow = WORKFLOW_EXAMPLES[selectedWorkflowIdx];

  useEffect(() => {
    if (!autoCycle) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % workflow.stages.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [autoCycle, workflow.stages.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aw-ai-canvas-card',
        { y: 48, scale: 0.94, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 80%', once: true },
        }
      );

      gsap.fromTo(
        '.aw-ai-stage-step',
        { x: 42, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.52,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="ai-engineering"
      ref={sectionRef}
      className="aw-section"
      style={{
        backgroundColor: '#050508',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        backgroundImage:
          'radial-gradient(circle at 22% 55%, rgba(145, 100, 255, 0.14) 0%, rgba(69, 212, 131, 0.06) 35%, transparent 65%)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 03 // DIVISION 02: AI & AUTOMATION"
          title="INTELLIGENCE THAT GETS THINGS DONE."
          accentWord="GETS THINGS DONE."
          tone="purple"
          subtitle="Select a workflow blueprint below to see how custom AI agents, decision routers, and green business automations execute real work."
        />

        {/* Workflow Selector Pills + Auto-Play Toggle */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {WORKFLOW_EXAMPLES.map((wf, idx) => {
              const active = idx === selectedWorkflowIdx;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => {
                    setSelectedWorkflowIdx(idx);
                    setActiveStage(0);
                  }}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 5,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    color: active ? '#FFFFFF' : '#9DA5B4',
                    backgroundColor: active ? '#9164FF' : '#0B0D14',
                    border: `1px solid ${active ? '#9164FF' : 'rgba(255, 255, 255, 0.1)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {wf.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAutoCycle((c) => !c)}
            aria-label={autoCycle ? 'Pause AI workflow simulation' : 'Play AI workflow simulation'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 5,
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.7rem',
              color: '#45D483',
              backgroundColor: 'rgba(69, 212, 131, 0.08)',
              border: '1px solid rgba(69, 212, 131, 0.35)',
              cursor: 'pointer',
            }}
          >
            {autoCycle ? <Pause size={13} /> : <Play size={13} />}
            <span>{autoCycle ? 'Pause Simulation' : 'Resume Simulation'}</span>
          </button>
        </div>

        {/* Left 3D NPU Matrix Canvas + Right 5-Stage Automation Trace */}
        <div
          className="aw-ai-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 0.95fr) minmax(0, 1.15fr)',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          <div
            className="aw-ai-canvas-card"
            style={{
              minHeight: 370,
              borderRadius: 10,
              backgroundColor: '#090B12',
              border: '1px solid rgba(145, 100, 255, 0.34)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 14,
                left: 16,
                zIndex: 3,
                pointerEvents: 'none',
              }}
            >
              <TechnicalTag tone="purple">NPU TENSOR MATRIX // {workflow.tag}</TechnicalTag>
            </div>
            <Suspense fallback={null}>
              <AICoreScene3D activeStage={activeStage} />
            </Suspense>
          </div>

          <div
            style={{
              padding: '24px clamp(18px, 3vw, 28px)',
              borderRadius: 10,
              backgroundColor: '#0A0D14',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {workflow.stages.map((st, idx) => {
                const isSelected = idx === activeStage;
                const stageCol = STAGE_ACCENTS[idx % STAGE_ACCENTS.length];
                return (
                  <button
                    key={st.stage}
                    type="button"
                    className="aw-ai-stage-step"
                    onClick={() => {
                      setAutoCycle(false);
                      setActiveStage(idx);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '13px 16px',
                      borderRadius: 6,
                      backgroundColor: isSelected ? `${stageCol}18` : '#0E121C',
                      border: `1px solid ${isSelected ? stageCol : 'rgba(255, 255, 255, 0.08)'}`,
                      cursor: 'pointer',
                      transition: 'all 0.22s ease',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--aw-font-mono)',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          letterSpacing: '0.1em',
                          color: isSelected ? stageCol : '#9DA5B4',
                        }}
                      >
                        0{idx + 1} // {st.stage}
                      </span>
                      {isSelected && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            backgroundColor: stageCol,
                          }}
                        />
                      )}
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.88rem',
                        lineHeight: 1.5,
                        color: isSelected ? '#FFFFFF' : '#9DA5B4',
                      }}
                    >
                      {st.detail}
                    </p>
                  </button>
                );
              })}
            </div>

            <div style={{ paddingTop: 6, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <MagneticButton variant="purple" onClick={onBuildAI}>
                <span>BUILD YOUR AI SYSTEM</span>
                <ArrowRight size={15} />
              </MagneticButton>
              {onOpenSolutions && (
                <MagneticButton variant="secondary" onClick={onOpenSolutions}>
                  <span>AI ARCHITECTURE SPEC</span>
                </MagneticButton>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .aw-ai-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
