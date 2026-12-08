import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Play, Pause, Cpu, Workflow, Zap } from 'lucide-react';
import { FloatingTechPanel, MagneticButton, TechnicalTag } from './AWPrimitives.jsx';

gsap.registerPlugin(ScrollTrigger);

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
        '.aw-ai-panel-el',
        { x: 56, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 76%', once: true },
        }
      );
      gsap.fromTo(
        '.aw-ai-callout',
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.14,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: sectionRef.current, start: 'top 74%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="ai-engineering"
      ref={sectionRef}
      className="aw-section-full aw-grid-bg"
      style={{
        position: 'relative',
        minHeight: 'clamp(700px, 88vh, 920px)',
        display: 'flex',
        alignItems: 'center',
        paddingBlock: 'clamp(72px, 8vw, 112px)',
        backgroundColor: '#0A0A0D',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Subtle localized 3D scene lighting behind left neural environment */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 26% 50%, rgba(145, 100, 255, 0.14) 0%, rgba(0, 213, 255, 0.06) 28%, #0A0A0D 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Full-Bleed Multicolor 3D Neural Core + GLSL Floor Environment */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
        <Suspense fallback={null}>
          <AICoreScene3D activeStage={activeStage} alignLeft={true} />
        </Suspense>
      </div>

      {/* Brand-styled Floating Telemetry Panels */}
      <div className="aw-exhibition-callouts" aria-hidden="true">
        <FloatingTechPanel
          className="aw-ai-callout"
          tone="red"
          icon={Cpu}
          label="NEURAL CORE // AGENT ACTIVE"
          code={`stage[${activeStage + 1}] -> "${workflow.stages[activeStage].stage}"`}
          style={{ top: '16%', left: '5%' }}
        />
        <FloatingTechPanel
          className="aw-ai-callout"
          tone="red"
          icon={Workflow}
          label="WORKFLOW // EXECUTION READY"
          code="trigger.dispatch({ crm: true, whatsapp: true })"
          style={{ bottom: '18%', left: '6%' }}
        />
        <FloatingTechPanel
          className="aw-ai-callout"
          tone="red"
          icon={Zap}
          label="SYNAPTIC BUS // STREAMING"
          code="tokens.route({ latency: 'realtime' })"
          style={{ top: '58%', left: '34%' }}
        />
      </div>

      {/* Right Foreground Interactive Workflow Console (Original Assets Weber Brand UI) */}
      <div className="aw-container" style={{ position: 'relative', zIndex: 4 }}>
        <div
          style={{
            marginLeft: 'auto',
            maxWidth: 620,
            backgroundColor: 'rgba(17, 17, 22, 0.88)',
            border: '1px solid rgba(255, 23, 79, 0.34)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderRadius: 12,
            padding: 'clamp(22px, 3.5vw, 34px)',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.82)',
          }}
        >
          <div className="aw-ai-panel-el" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <TechnicalTag tone="red">DIVISION 02 // AI &amp; AUTOMATION</TechnicalTag>
            <button
              type="button"
              onClick={() => setAutoCycle((c) => !c)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 4,
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.68rem',
                color: '#FF174F',
                backgroundColor: 'rgba(255, 23, 79, 0.1)',
                border: '1px solid rgba(255, 23, 79, 0.34)',
                cursor: 'pointer',
              }}
            >
              {autoCycle ? <Pause size={12} /> : <Play size={12} />}
              <span>{autoCycle ? 'Pause' : 'Play'}</span>
            </button>
          </div>

          <h2
            className="aw-ai-panel-el"
            style={{
              fontFamily: 'var(--aw-font-display)',
              fontSize: 'clamp(2.6rem, 5vw, 4.4rem)',
              lineHeight: 0.92,
              color: '#FFFFFF',
              margin: '0 0 12px',
            }}
          >
            INTELLIGENCE THAT{' '}
            <span style={{ color: '#FF174F' }}>AUTOMATES</span> WORK.
          </h2>

          <p className="aw-ai-panel-el" style={{ margin: '0 0 18px', fontSize: '0.94rem', lineHeight: 1.6, color: '#C4C4CC' }}>
            Watch data enter the neural processing layer and trigger automated business actions across WhatsApp, CRM records, and internal operations.
          </p>

          {/* Workflow Selector */}
          <div className="aw-ai-panel-el" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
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
                    padding: '7px 12px',
                    borderRadius: 4,
                    fontFamily: 'var(--aw-font-mono)',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    color: '#FFFFFF',
                    backgroundColor: active ? '#FF174F' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${active ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                    cursor: 'pointer',
                  }}
                >
                  {wf.name}
                </button>
              );
            })}
          </div>

          {/* 5 Interactive Stage Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            {workflow.stages.map((st, idx) => {
              const isSelected = idx === activeStage;
              return (
                <button
                  key={st.stage}
                  type="button"
                  className="aw-ai-panel-el"
                  onClick={() => {
                    setAutoCycle(false);
                    setActiveStage(idx);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 6,
                    backgroundColor: isSelected ? 'rgba(255, 23, 79, 0.14)' : 'rgba(10, 10, 13, 0.72)',
                    border: `1px solid ${isSelected ? '#FF174F' : 'rgba(255, 255, 255, 0.08)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: isSelected ? '#FF174F' : '#92929B', marginBottom: 2 }}>
                    0{idx + 1} // {st.stage}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: isSelected ? '#FFFFFF' : '#92929B', lineHeight: 1.45 }}>
                    {st.detail}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="aw-ai-panel-el" style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <MagneticButton variant="primary" onClick={onBuildAI}>
              <span>BUILD YOUR AI SYSTEM</span>
              <ArrowRight size={15} />
            </MagneticButton>
            {onOpenSolutions && (
              <MagneticButton variant="secondary" onClick={onOpenSolutions}>
                <span>VIEW AI SOLUTIONS</span>
              </MagneticButton>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .aw-exhibition-callouts { display: none; }
        }
      `}</style>
    </section>
  );
}
