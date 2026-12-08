import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, Play, Pause } from 'lucide-react';
import { MagneticButton, SectionHeader, TechnicalTag } from './AWPrimitives.jsx';

const AICoreScene3D = lazy(() => import('../three/AICoreScene3D.jsx'));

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

export function AIEngineeringSection({ onBuildAI }) {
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

  return (
    <section
      id="ai-engineering"
      className="aw-section aw-grid-bg"
      style={{
        backgroundColor: '#050505',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="aw-container">
        <SectionHeader
          eyebrow="SECTION 05 // AI ENGINEERING EXPERIENCE"
          title="INTELLIGENCE THAT GETS THINGS DONE."
          accentWord="GETS THINGS DONE."
          subtitle="Select a workflow blueprint below to inspect how Assets Weber connects customer inputs, AI decision engines, and automated business actions."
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
                    padding: '10px 16px',
                    borderRadius: 5,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.72rem',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: active ? '#FFFFFF' : '#92929B',
                    backgroundColor: active ? 'rgba(255, 23, 79, 0.16)' : '#0A0A0D',
                    border: `1px solid ${active ? '#FF174F' : 'rgba(255, 255, 255, 0.1)'}`,
                  }}
                >
                  {wf.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAutoCycle((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 5,
              backgroundColor: '#111116',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#92929B',
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.7rem',
            }}
          >
            {autoCycle ? <Pause size={13} /> : <Play size={13} />}
            <span>{autoCycle ? 'Pause Simulation' : 'Play Simulation'}</span>
          </button>
        </div>

        {/* 3D AI Core + Interactive 5-Stage Pipeline */}
        <div
          className="aw-ai-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 1fr) minmax(0, 1.15fr)',
            gap: 24,
            alignItems: 'stretch',
          }}
        >
          {/* Left: 3D AI Neural Core */}
          <div
            style={{
              position: 'relative',
              minHeight: 380,
              borderRadius: 8,
              backgroundColor: '#0A0A0D',
              border: '1px solid rgba(255, 23, 79, 0.28)',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 3 }}>
              <TechnicalTag tone="red">{workflow.tag}</TechnicalTag>
            </div>
            <div style={{ position: 'absolute', bottom: 14, left: 16, right: 16, zIndex: 3, display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--aw-font-mono)', fontSize: '0.65rem', color: '#92929B' }}>
              <span>INTERACTIVE ARCHITECTURE DEMO</span>
              <span style={{ color: '#FF174F' }}>NODE 0{activeStage + 1}/05</span>
            </div>

            <Suspense fallback={null}>
              <AICoreScene3D activeStage={activeStage} />
            </Suspense>
          </div>

          {/* Right: 5-Stage Animated Chain */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            {workflow.stages.map((st, idx) => {
              const isActive = idx === activeStage;
              return (
                <button
                  key={st.stage}
                  type="button"
                  onClick={() => {
                    setAutoCycle(false);
                    setActiveStage(idx);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 14,
                    padding: '14px 18px',
                    borderRadius: 6,
                    textAlign: 'left',
                    backgroundColor: isActive ? '#111116' : '#0A0A0D',
                    border: `1px solid ${isActive ? '#FF174F' : 'rgba(255, 255, 255, 0.08)'}`,
                    boxShadow: isActive ? '0 12px 32px rgba(255, 23, 79, 0.14)' : 'none',
                    transition: 'all 0.22s ease',
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 4,
                      backgroundColor: isActive ? '#FF174F' : 'rgba(255, 255, 255, 0.05)',
                      color: isActive ? '#FFFFFF' : '#92929B',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: 'var(--aw-font-mono)',
                        fontSize: '0.72rem',
                        letterSpacing: '0.12em',
                        color: isActive ? '#FF174F' : '#FFFFFF',
                        fontWeight: 600,
                      }}
                    >
                      {st.stage}
                    </div>
                    <div style={{ fontSize: '0.88rem', color: isActive ? '#FFFFFF' : '#92929B', marginTop: 4, lineHeight: 1.5 }}>
                      {st.detail}
                    </div>
                  </div>
                </button>
              );
            })}

            <div style={{ marginTop: 8 }}>
              <MagneticButton variant="primary" onClick={onBuildAI}>
                <span>BUILD YOUR AI SOLUTION</span>
                <ArrowRight size={15} />
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 959px) {
          .aw-ai-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
