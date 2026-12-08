import * as THREE from 'three';

/**
 * Procedural silicon die lithography texture (diffuse + emissive trace mask).
 */
export function createSiliconDieTextures(accentHex = '#00D5FF', label = 'AW-CORE // X9') {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d');

  cctx.fillStyle = '#12151e';
  cctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  cctx.strokeStyle = 'rgba(212, 218, 230, 0.08)';
  cctx.lineWidth = 1;
  for (let i = 32; i < size; i += 32) {
    cctx.beginPath();
    cctx.moveTo(i, 16);
    cctx.lineTo(i, size - 16);
    cctx.stroke();
    cctx.beginPath();
    cctx.moveTo(16, i);
    cctx.lineTo(size - 16, i);
    cctx.stroke();
  }

  const drawBlock = (x, y, w, h, active) => {
    cctx.fillStyle = '#1b202d';
    cctx.fillRect(x, y, w, h);
    cctx.strokeStyle = active ? accentHex : 'rgba(212,218,230,0.22)';
    cctx.lineWidth = 2;
    cctx.strokeRect(x, y, w, h);

    if (active) {
      ectx.strokeStyle = accentHex;
      ectx.lineWidth = 2.5;
      ectx.strokeRect(x, y, w, h);
    }
  };

  drawBlock(88, 88, 144, 144, true);
  drawBlock(280, 88, 144, 144, false);
  drawBlock(88, 280, 144, 144, false);
  drawBlock(280, 280, 144, 144, true);
  drawBlock(196, 196, 120, 120, true);

  cctx.strokeStyle = 'rgba(200, 214, 235, 0.35)';
  ectx.strokeStyle = accentHex;
  cctx.lineWidth = 1.5;
  ectx.lineWidth = 1.8;

  for (let i = 0; i < 16; i++) {
    const offset = 48 + i * 26;
    cctx.beginPath();
    cctx.moveTo(16, offset);
    cctx.lineTo(84, offset);
    cctx.moveTo(428, offset);
    cctx.lineTo(496, offset);
    cctx.stroke();

    if (i % 3 === 0) {
      ectx.beginPath();
      ectx.moveTo(16, offset);
      ectx.lineTo(84, offset);
      ectx.moveTo(428, offset);
      ectx.lineTo(496, offset);
      ectx.stroke();
    }

    cctx.beginPath();
    cctx.moveTo(offset, 16);
    cctx.lineTo(offset, 84);
    cctx.moveTo(offset, 428);
    cctx.lineTo(offset, 496);
    cctx.stroke();
  }

  cctx.fillStyle = '#d8e0ef';
  cctx.font = 'bold 18px monospace';
  cctx.textAlign = 'center';
  cctx.fillText(label, 256, 262);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

/**
 * Procedural dark graphite motherboard PCB substrate with copper/blue routing traces & gold vias.
 */
export function createPcbBoardTexture(traceColor = 'rgba(52, 120, 246, 0.38)') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.strokeStyle = traceColor;
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const y = 32 + i * 28;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(132 + (i % 4) * 22, y);
    ctx.lineTo(174 + (i % 4) * 22, y + (i % 2 === 0 ? 16 : -16));
    ctx.lineTo(492, y + (i % 2 === 0 ? 16 : -16));
    ctx.stroke();
  }

  ctx.fillStyle = '#d8b254';
  for (let i = 0; i < 28; i++) {
    const vx = 32 + ((i * 73) % 448);
    const vy = 32 + ((i * 137) % 448);
    ctx.beginPath();
    ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c0f16';
    ctx.beginPath();
    ctx.arc(vx, vy, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8b254';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates crisp procedural software interface / IDE code / timeline screen textures
 * for translucent laptops, floating UI panels, and editing displays.
 */
export function createCodeScreenTexture(variant = 'hero') {
  const width = 640;
  const height = 400;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep translucent IDE surface
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, width, height);

  // Subtle top bar
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, width, 34);
  ctx.fillStyle = '#FF174F';
  ctx.beginPath();
  ctx.arc(20, 17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FF963D';
  ctx.beginPath();
  ctx.arc(38, 17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#45D483';
  ctx.beginPath();
  ctx.arc(56, 17, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#92929B';
  ctx.font = '13px monospace';
  const titleMap = {
    hero: 'ASSETS WEBER // WORKSTATION RUNTIME v4.2',
    software: 'CLOUD ARCHITECTURE // API + UI COMPILER',
    academy: 'ACADEMY LAB // lesson-engine.tsx',
    timeline: 'CREATIVE STUDIO // NLE + VFX TIMELINE',
  };
  ctx.fillText(titleMap[variant] || titleMap.hero, 80, 21);

  if (variant === 'timeline') {
    // Viewport monitor box + NLE multi-track timeline
    ctx.fillStyle = '#121521';
    ctx.fillRect(24, 48, 592, 165);
    ctx.strokeStyle = 'rgba(255, 150, 61, 0.55)';
    ctx.strokeRect(24, 48, 592, 165);

    ctx.fillStyle = '#FF963D';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('FRAME 0248 // 4K ANAMORPHIC RENDER PASS', 42, 82);
    ctx.fillStyle = '#9164FF';
    ctx.fillRect(42, 102, 220, 92);
    ctx.fillStyle = '#00D5FF';
    ctx.fillRect(278, 102, 180, 92);
    ctx.fillStyle = '#FF174F';
    ctx.fillRect(474, 102, 120, 92);

    const tracks = [
      { y: 232, w: 380, x: 40, color: '#FF963D', label: 'V2 // VFX COMP' },
      { y: 274, w: 480, x: 24, color: '#9164FF', label: 'V1 // 3D CAMERA' },
      { y: 316, w: 510, x: 30, color: '#00D5FF', label: 'A1 // SOUND DESIGN' },
      { y: 356, w: 420, x: 56, color: '#45D483', label: 'FX // COLOR GRADE' },
    ];
    tracks.forEach((tr) => {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(24, tr.y, 592, 30);
      ctx.fillStyle = tr.color;
      ctx.fillRect(tr.x, tr.y + 3, tr.w, 24);
      ctx.fillStyle = '#050608';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(tr.label, tr.x + 10, tr.y + 19);
    });

    // Playhead
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(310, 48);
    ctx.lineTo(310, 392);
    ctx.stroke();
  } else {
    // Left file tree / telemetry column
    ctx.fillStyle = '#0d1322';
    ctx.fillRect(18, 48, 170, 332);
    ctx.strokeStyle = 'rgba(52, 120, 246, 0.3)';
    ctx.strokeRect(18, 48, 170, 332);

    const nav = ['core/engine.ts', 'ai/agentRouter.ts', 'gpu/shaderPass.glsl', 'api/gateway.ts', 'ui/AppShell.tsx'];
    nav.forEach((name, idx) => {
      ctx.fillStyle = idx === 1 ? '#00D5FF' : '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(`> ${name}`, 30, 82 + idx * 32);
    });

    // Main code editor panel
    ctx.fillStyle = '#070a12';
    ctx.fillRect(204, 48, 418, 224);
    ctx.strokeStyle = 'rgba(0, 213, 255, 0.35)';
    ctx.strokeRect(204, 48, 418, 224);

    const code = [
      { txt: 'import { NeuralMesh, Pipeline } from "@aw/core";', col: '#9164FF' },
      { txt: 'export async function buildSystem(spec: AppSpec) {', col: '#00D5FF' },
      { txt: '  const api = Pipeline.compile(spec.routes);', col: '#E2E8F0' },
      { txt: '  const agent = await NeuralMesh.connect({', col: '#45D483' },
      { txt: '    workflows: spec.automations,', col: '#FF963D' },
      { txt: '    latencyTarget: "realtime"', col: '#3478F6' },
      { txt: '  });', col: '#45D483' },
      { txt: '  return { status: "DEPLOYED", api, agent };', col: '#00D5FF' },
      { txt: '}', col: '#E2E8F0' },
    ];
    code.forEach((line, idx) => {
      ctx.fillStyle = '#475569';
      ctx.font = '12px monospace';
      ctx.fillText(`0${idx + 1}`, 216, 78 + idx * 21);
      ctx.fillStyle = line.col;
      ctx.fillText(line.txt, 246, 78 + idx * 21);
    });

    // Bottom live graph / system bar
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(204, 284, 418, 96);
    ctx.strokeStyle = 'rgba(69, 212, 131, 0.35)';
    ctx.strokeRect(204, 284, 418, 96);

    const bars = [
      { label: 'BUILD', w: 310, col: '#45D483' },
      { label: 'AI BUS', w: 265, col: '#9164FF' },
      { label: 'GPU 3D', w: 290, col: '#00D5FF' },
    ];
    bars.forEach((b, i) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(b.label, 218, 310 + i * 26);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(280, 300 + i * 26, 324, 12);
      ctx.fillStyle = b.col;
      ctx.fillRect(280, 300 + i * 26, b.w, 12);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
