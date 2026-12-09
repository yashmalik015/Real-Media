import { lazy, useEffect, useState } from 'react';
import { ArrowRight, Play, Pause } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const AICoreScene3D = lazy(() => import('../three/AICoreScene3D.jsx'));

const WORKFLOW_EXAMPLES = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Lead Reply',
    stages: [
      { stage: 'CUSTOMER MESSAGE', detail: 'Visitor sends a project inquiry on WhatsApp.' },
      { stage: 'AI UNDERSTANDING', detail: 'Reads service type, scope, and timeline.' },
      { stage: 'INSTANT CHECK', detail: 'Matches pricing tiers and team availability.' },
      { stage: 'CRM UPDATE', detail: 'Saves the lead automatically with quote notes.' },
      { stage: 'FOLLOW-UP SENT', detail: 'Replies to the client and alerts your team.' },
    ],
  },
  {
    id: 'support',
    name: 'Support Assistant',
    stages: [
      { stage: 'CLIENT QUESTION', detail: 'User asks about order status or documentation.' },
      { stage: 'KNOWLEDGE SEARCH', detail: 'Checks verified docs and live account data.' },
      { stage: 'SMART ROUTING', detail: 'Decides instant answer vs. team escalation.' },
      { stage: 'TICKET LOGGED', detail: 'Records summary cleanly inside support dashboard.' },
      { stage: 'RESOLVED FAST', detail: 'Delivers clear reply in seconds.' },
    ],
  },
  {
    id: 'operations',
    name: 'Task & Invoice Sync',
    stages: [
      { stage: 'PAYMENT VERIFIED', detail: 'Client payment or scope brief is approved.' },
      { stage: 'TASK BREAKDOWN', detail: 'Builds checklist and milestone schedule.' },
      { stage: 'TEAM ASSIGNED', detail: 'Notifies the right developer or editor.' },
      { stage: 'INVOICE CREATED', detail: 'Generates PDF receipt and sends WhatsApp update.' },
      { stage: 'WORKSPACE SYNCED', detail: 'Updates team and client portals automatically.' },
    ],
  },
];

export function AIEngineeringSection({ onBuildAI, onOpenSolutions }) {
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
    <ScrollShowcaseShell
      id="ai-engineering"
      gradient="radial-gradient(ellipse 62% 60% at 48% 50%, rgba(145, 100, 255, 0.11) 0%, rgba(0, 213, 255, 0.045) 36%, transparent 74%)"
      textSide="right"
      eyebrow="02 // AI & AUTOMATION"
      introTitle="AUTOMATE REPETITIVE BUSINESS TASKS."
      introAccentWord="BUSINESS TASKS."
      pinEnd="+=125%"
      SceneComponent={AICoreScene3D}
      sceneProps={{ activeStage, alignLeft: true }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <TechnicalTag tone="red">02 // AI &amp; AUTOMATION</TechnicalTag>
        <button
          type="button"
          onClick={() => setAutoCycle((prev) => !prev)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 10px',
            borderRadius: 4,
            background: 'none',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#92929B',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.68rem',
            cursor: 'pointer',
          }}
        >
          {autoCycle ? <Pause size={11} /> : <Play size={11} />}
          <span>{autoCycle ? 'Pause Flow' : 'Play Flow'}</span>
        </button>
      </div>

      <h2 className="aw-section-title">
        AUTOMATE REPETITIVE <span style={{ color: '#FF174F' }}>BUSINESS TASKS.</span>
      </h2>

      <p className="aw-section-body">
        Watch how incoming messages move through AI processing to update records, answer
        customers, and trigger real business actions automatically.
      </p>

      {/* Minimal Workflow Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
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
                fontSize: '0.7rem',
                fontWeight: 600,
                backgroundColor: active ? '#FF174F' : 'rgba(17, 17, 22, 0.55)',
                border: `1px solid ${active ? '#FF174F' : 'rgba(255,255,255,0.1)'}`,
                color: active ? '#FFFFFF' : '#92929B',
                cursor: 'pointer',
              }}
            >
              {wf.name}
            </button>
          );
        })}
      </div>

      {/* Clean Hairline Stage List */}
      <div
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: 20,
        }}
      >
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
                display: 'grid',
                gridTemplateColumns: '146px minmax(0, 1fr)',
                gap: 10,
                width: '100%',
                textAlign: 'left',
                padding: '8px 4px',
                border: 'none',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                background: isActive ? 'rgba(255, 23, 79, 0.08)' : 'transparent',
                cursor: 'pointer',
                alignItems: 'baseline',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.66rem',
                  letterSpacing: '0.08em',
                  color: isActive ? '#FF174F' : '#92929B',
                  fontWeight: 600,
                }}
              >
                0{idx + 1} // {st.stage}
              </span>
              <span
                style={{
                  fontSize: '0.84rem',
                  lineHeight: 1.38,
                  color: isActive ? '#FFFFFF' : '#92929B',
                }}
              >
                {st.detail}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <MagneticButton variant="primary" onClick={onBuildAI}>
          <span>BUILD YOUR AI TOOL</span>
          <ArrowRight size={15} />
        </MagneticButton>
        <MagneticButton variant="secondary" onClick={onOpenSolutions}>
          <span>VIEW AI SERVICES</span>
        </MagneticButton>
      </div>
    </ScrollShowcaseShell>
  );
}

export default AIEngineeringSection;
