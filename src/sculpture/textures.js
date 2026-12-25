import * as THREE from 'three';

/**
 * Deterministic fast pseudo-random generator for repeatable procedural grain.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates directional anisotropic brushed-metal maps (albedo tint, roughness, bump).
 * Horizontal streaks align directly with our lofted ribbon UV `u` (along curve flow).
 */
export function createBrushedMetalMaps({
  width = 1024,
  height = 512,
  seed = 1337,
  baseRoughness = 0.27,
  roughnessSpread = 0.14,
  streakStrength = 1.0,
} = {}) {
  const rand = mulberry32(seed);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  // Base tones
  aCtx.fillStyle = '#dadde2';
  aCtx.fillRect(0, 0, width, height);

  const baseR = Math.round(baseRoughness * 255);
  rCtx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
  rCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  // Broad machined sheen bands along V
  for (let i = 0; i < 64; i++) {
    const y = rand() * height;
    const h = 4 + rand() * 20;
    const delta = (rand() - 0.5) * 16 * streakStrength;
    const aVal = Math.max(185, Math.min(242, Math.round(218 + delta)));
    aCtx.fillStyle = `rgba(${aVal},${aVal},${aVal},0.16)`;
    aCtx.fillRect(0, y, width, h);

    const rVal = Math.max(
      10,
      Math.min(245, Math.round((baseRoughness + (rand() - 0.5) * roughnessSpread) * 255))
    );
    rCtx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.22)`;
    rCtx.fillRect(0, y, width, h);
  }

  // Fine continuous brushed grain hairlines along U
  const fineCount = 2600;
  for (let i = 0; i < fineCount; i++) {
    const y = rand() * height;
    const x = rand() * width;
    const len = width * (0.25 + rand() * 0.75);
    const thick = rand() < 0.8 ? 1 : 1.6;
    const bright = rand() > 0.48;

    const aAlpha = (0.04 + rand() * 0.14) * streakStrength;
    aCtx.fillStyle = bright
      ? `rgba(255,255,255,${aAlpha.toFixed(3)})`
      : `rgba(110,115,125,${aAlpha.toFixed(3)})`;
    aCtx.fillRect(x, y, len, thick);
    if (x + len > width) aCtx.fillRect(0, y, x + len - width, thick);

    const rTone = bright
      ? Math.max(18, Math.round((baseRoughness - roughnessSpread * 0.48) * 255))
      : Math.min(230, Math.round((baseRoughness + roughnessSpread * 0.58) * 255));
    rCtx.fillStyle = `rgba(${rTone},${rTone},${rTone},${(0.18 + rand() * 0.24).toFixed(3)})`;
    rCtx.fillRect(x, y, len, thick);
    if (x + len > width) rCtx.fillRect(0, y, x + len - width, thick);

    const bTone = bright ? 150 + Math.round(rand() * 75) : 55 + Math.round(rand() * 65);
    bCtx.fillStyle = `rgba(${bTone},${bTone},${bTone},${(0.2 + rand() * 0.28).toFixed(3)})`;
    bCtx.fillRect(x, y, len, thick);
    if (x + len > width) bCtx.fillRect(0, y, x + len - width, thick);
  }

  const configure = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 2.0);
    tex.anisotropy = 8;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configure(albedoCanvas, true),
    roughnessMap: configure(roughCanvas, false),
    bumpMap: configure(bumpCanvas, false),
  };
}

/**
 * Generates ultra-subtle polished micro-variation map for liquid black chrome,
 * keeping mirror reflections crisp while avoiding sterile CGI flatness.
 */
export function createPolishedChromeRoughnessMap(size = 512, seed = 4207) {
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Very smooth base (~0.095 roughness)
  ctx.fillStyle = 'rgb(24,24,24)';
  ctx.fillRect(0, 0, size, size);

  // Soft clouded micro-polish variance
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 65;
    const val = Math.round(14 + rand() * 28);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${val},${val},${val},0.16)`);
    grad.addColorStop(1, `rgba(${val},${val},${val},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ultra-faint directional buffing hairlines
  for (let i = 0; i < 520; i++) {
    const y = rand() * size;
    const val = Math.round(12 + rand() * 34);
    ctx.fillStyle = `rgba(${val},${val},${val},0.09)`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft Gaussian contact shadow texture beneath the floating sculpture.
 */
export function createContactShadowTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
  grad.addColorStop(0.28, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle studio floor sheen reflection texture fading cleanly into obsidian void.
 */
export function createFloorPoolTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(220, 224, 232, 0.14)');
  grad.addColorStop(0.32, 'rgba(180, 186, 198, 0.06)');
  grad.addColorStop(0.68, 'rgba(120, 126, 138, 0.015)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

