import * as THREE from 'three';

/**
 * Procedural silicon die lithography texture (diffuse + emissive trace mask).
 * Produces crisp circuit pathways without external image assets.
 */
export function createSiliconDieTextures(accentHex = '#FF174F') {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d');

  // Silicon substrate base
  cctx.fillStyle = '#0c0d12';
  cctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Subtle etched die grid
  cctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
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

  // Core compute blocks
  const drawBlock = (x, y, w, h, active) => {
    cctx.fillStyle = '#151720';
    cctx.fillRect(x, y, w, h);
    cctx.strokeStyle = active ? accentHex : 'rgba(255,255,255,0.18)';
    cctx.lineWidth = 2;
    cctx.strokeRect(x, y, w, h);

    if (active) {
      ectx.strokeStyle = accentHex;
      ectx.lineWidth = 2.5;
      ectx.strokeRect(x, y, w, h);
    }
  };

  drawBlock(96, 96, 136, 136, true);
  drawBlock(280, 96, 136, 136, false);
  drawBlock(96, 280, 136, 136, false);
  drawBlock(280, 280, 136, 136, true);
  drawBlock(204, 204, 104, 104, true);

  // Bus traces radiating outward
  cctx.strokeStyle = 'rgba(200, 210, 225, 0.28)';
  ectx.strokeStyle = accentHex;
  cctx.lineWidth = 1.5;
  ectx.lineWidth = 1.8;

  for (let i = 0; i < 16; i++) {
    const offset = 48 + i * 26;
    // Horizontal buses
    cctx.beginPath();
    cctx.moveTo(16, offset);
    cctx.lineTo(90, offset);
    cctx.moveTo(422, offset);
    cctx.lineTo(496, offset);
    cctx.stroke();

    if (i % 3 === 0) {
      ectx.beginPath();
      ectx.moveTo(16, offset);
      ectx.lineTo(90, offset);
      ectx.moveTo(422, offset);
      ectx.lineTo(496, offset);
      ectx.stroke();
    }

    // Vertical buses
    cctx.beginPath();
    cctx.moveTo(offset, 16);
    cctx.lineTo(offset, 90);
    cctx.moveTo(offset, 422);
    cctx.lineTo(offset, 496);
    cctx.stroke();
  }

  // Silkscreen die identifier
  cctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  cctx.font = 'bold 18px monospace';
  cctx.fillText('AW-NPU // 04', 194, 262);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

/**
 * Procedural matte dark PCB substrate texture with copper/gold traces and solder pads.
 */
export function createPcbBoardTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#08090c';
  ctx.fillRect(0, 0, size, size);

  // Subtle fiberglass weave grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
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

  // Angled PCB routing traces
  ctx.strokeStyle = 'rgba(255, 23, 79, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = 40 + i * 32;
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(140 + (i % 4) * 20, y);
    ctx.lineTo(180 + (i % 4) * 20, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(488, y + (i % 2 === 0 ? 18 : -18));
    ctx.stroke();
  }

  // Gold solder vias
  ctx.fillStyle = '#d4af37';
  for (let i = 0; i < 24; i++) {
    const vx = 32 + ((i * 73) % 448);
    const vy = 32 + ((i * 137) % 448);
    ctx.beginPath();
    ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.arc(vx, vy, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4af37';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
