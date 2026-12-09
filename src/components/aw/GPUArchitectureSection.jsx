import { lazy, useCallback, useState } from 'react';
import { TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const GPUDisassemblyScene3D = lazy(() => import('../three/GPUDisassemblyScene3D.jsx'));

const TELEMETRY_PHASES = [
  { id: 'entry', threshold: 0.0, label: 'Outer Chassis & Frame' },
  { id: 'shroud', threshold: 0.2, label: 'Brushed Aluminum Shroud' },
  { id: 'fans', threshold: 0.34, label: 'Dual Cooling Fans' },
  { id: 'heatsink', threshold: 0.48, label: '48-Fin Vapor Heatsink' },
  { id: 'silicon', threshold: 0.62, label: 'Silicon Processor & VRAM' },
  { id: 'assemble', threshold: 0.78, label: 'Complete Reassembly' },
];

export function GPUArchitectureSection() {
  const [activePhase, setActivePhase] = useState(0);

  const handleProgress = useCallback((p) => {
    let phaseIdx = 0;
    for (let i = TELEMETRY_PHASES.length - 1; i >= 0; i--) {
      if (p >= TELEMETRY_PHASES[i].threshold) {
        phaseIdx = i;
        break;
      }
    }
    setActivePhase((prev) => (prev !== phaseIdx ? phaseIdx : prev));
  }, []);

  const currentPhase = TELEMETRY_PHASES[activePhase] || TELEMETRY_PHASES[0];

  return (
    <ScrollShowcaseShell
      id="gpu-architecture"
      gradient="radial-gradient(ellipse 64% 62% at 54% 50%, rgba(0, 213, 255, 0.068) 0%, rgba(52, 120, 246, 0.032) 40%, transparent 74%)"
      textSide="left"
      eyebrow="HARDWARE ENGINEERING"
      introTitle="ENGINEERED FROM THE SILICON UP."
      introAccentWord="SILICON UP."
      pinEnd="+=135%"
      onProgress={handleProgress}
      SceneComponent={GPUDisassemblyScene3D}
    >
      <TechnicalTag tone="red">HARDWARE ENGINEERING</TechnicalTag>

      <h2 className="aw-section-title">
        ENGINEERED FROM THE <span style={{ color: '#FF174F' }}>SILICON UP.</span>
      </h2>

      <p className="aw-section-body">
        Scroll to separate every layer—from the outer cooling shroud and fans down to copper
        heatpipes, high-speed memory chips, and core graphics silicon. Drag to inspect at any
        angle.
      </p>

      {/* Minimal Swiss Hairline Telemetry Indicator */}
      <div
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          paddingTop: 14,
          maxWidth: 400,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--aw-font-mono)',
            fontSize: '0.68rem',
            letterSpacing: '0.14em',
            color: '#92929B',
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          <span>ACTIVE LAYER // 0{activePhase + 1}</span>
          <span style={{ color: '#FFFFFF' }}>{currentPhase.label}</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 6,
          }}
        >
          {TELEMETRY_PHASES.map((ph, idx) => (
            <span
              key={ph.id}
              style={{
                height: 2,
                borderRadius: 2,
                backgroundColor:
                  idx <= activePhase ? '#FF174F' : 'rgba(255, 255, 255, 0.14)',
                transition: 'background-color 220ms ease',
              }}
            />
          ))}
        </div>
      </div>
    </ScrollShowcaseShell>
  );
}

export default GPUArchitectureSection;
