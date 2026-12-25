import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildNexoSculpture } from './geometry.js';
import { createStudioEnvironment } from './studioEnv.js';
import {
  createBrushedMetalMaps,
  createContactShadowTexture,
  createFloorPoolTexture,
  createPolishedChromeRoughnessMap,
} from './textures.js';

const FINISH_PRESETS = {
  'obsidian-silver': {
    obsidian: {
      color: 0x1a1d24,
      metalness: 1.0,
      roughness: 1.0, // modulated by roughnessMap (~0.06–0.14)
      clearcoat: 0.78,
      clearcoatRoughness: 0.055,
      envMapIntensity: 2.15,
      bumpScale: 0.0,
      anisotropy: 0.12,
    },
    silver: {
      color: 0xd9dde4,
      metalness: 0.96,
      roughness: 1.0, // modulated by brushed roughnessMap (~0.20–0.34)
      clearcoat: 0.25,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.65,
      bumpScale: 0.0045,
      anisotropy: 0.85,
    },
  },
  'black-chrome': {
    obsidian: {
      color: 0x101216,
      metalness: 1.0,
      roughness: 0.92,
      clearcoat: 0.92,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.35,
      bumpScale: 0.0,
      anisotropy: 0.08,
    },
    silver: {
      color: 0x2a2e38,
      metalness: 1.0,
      roughness: 0.62,
      clearcoat: 0.68,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.0,
      bumpScale: 0.0022,
      anisotropy: 0.45,
    },
  },
  'brushed-titanium': {
    obsidian: {
      color: 0x9aa0aa,
      metalness: 0.95,
      roughness: 1.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.5,
      bumpScale: 0.004,
      anisotropy: 0.78,
    },
    silver: {
      color: 0xe2e5ea,
      metalness: 0.95,
      roughness: 1.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.65,
      bumpScale: 0.0055,
      anisotropy: 0.9,
    },
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Computes responsive scroll keyframes for desktop vs mobile so the sculpture
 * occupies a dramatic hero proportion and glides smoothly between sections.
 */
function sampleScrollPose(progress, isCompact) {
  const stops = isCompact
    ? [
        // Hero: centered above copy (preserved)
        { p: 0.0, x: 0.0, y: 0.86, z: -0.6, s: 0.78, rx: 0.06, ry: -0.32, rz: 0.05 },
        // About section: subtle deep background drift
        { p: 0.14, x: 0.15, y: 0.72, z: -1.65, s: 0.68, rx: 0.14, ry: 0.34, rz: -0.04 },
        // Services section: slow lateral counterbalance
        { p: 0.28, x: -0.1, y: 0.65, z: -1.8, s: 0.66, rx: -0.08, ry: 0.88, rz: 0.04 },
        // Works section: receding quiet silhouette
        { p: 0.44, x: 0.12, y: 0.62, z: -2.0, s: 0.62, rx: 0.1, ry: 1.38, rz: -0.03 },
        // Process, Tech & Why: calm ambient metallic depth
        { p: 0.62, x: -0.08, y: 0.72, z: -1.9, s: 0.64, rx: -0.06, ry: 1.94, rz: 0.04 },
        // Sculpture section: pulled higher & rotated to reveal weave
        { p: 0.78, x: 0.0, y: 1.05, z: -0.9, s: 0.72, rx: 0.18, ry: 2.38, rz: -0.06 },
        // Craft section: closer macro inspection
        { p: 0.9, x: 0.06, y: 0.95, z: 0.45, s: 0.9, rx: -0.1, ry: 2.84, rz: 0.08 },
        // Studio section: centered architectural plinth framing
        { p: 1.0, x: 0.0, y: 0.88, z: -1.1, s: 0.7, rx: 0.04, ry: 3.16, rz: 0.0 },
      ]
    : [
        // Hero: monumental presence right-of-center framing hero typography (preserved)
        { p: 0.0, x: 1.48, y: 0.08, z: 0.15, s: 1.12, rx: 0.08, ry: -0.32, rz: 0.05 },
        // About section: pull gently deeper right-of-center
        { p: 0.12, x: 1.85, y: 0.12, z: -1.45, s: 0.92, rx: 0.14, ry: 0.28, rz: -0.04 },
        // Services section: calm suspended silhouette on far left
        { p: 0.26, x: -2.15, y: 0.02, z: -1.6, s: 0.88, rx: -0.08, ry: 0.82, rz: 0.05 },
        // Works section: subtle deep anchor behind Selected Works
        { p: 0.42, x: 1.95, y: 0.04, z: -2.05, s: 0.8, rx: 0.08, ry: 1.28, rz: -0.04 },
        // Process section: balanced left horizon drift
        { p: 0.56, x: -1.9, y: 0.12, z: -1.85, s: 0.84, rx: -0.1, ry: 1.72, rz: 0.04 },
        // Technology & Why sections: quiet deep architectural centerpiece
        { p: 0.68, x: 0.2, y: 0.06, z: -2.25, s: 0.76, rx: 0.12, ry: 2.08, rz: -0.03 },
        // Sculpture section: glide smoothly left, reveal deep 3D interlocking weave
        { p: 0.8, x: -1.78, y: 0.06, z: -0.25, s: 0.98, rx: 0.22, ry: 2.42, rz: -0.08 },
        // Craft section: drift right, push in slightly for macro metallic inspection
        { p: 0.91, x: 1.62, y: -0.02, z: 1.25, s: 1.16, rx: -0.12, ry: 2.86, rz: 0.09 },
        // Studio section: serene elevated center composition above studio card
        { p: 1.0, x: 0.0, y: 0.88, z: -0.95, s: 0.78, rx: 0.05, ry: 3.16, rz: 0.0 },
      ];

  const clamped = clamp(progress, 0, 1);
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].p && clamped <= stops[i + 1].p) {
      a = stops[i];
      b = stops[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, b.p - a.p);
  const t = smoothstep((clamped - a.p) / span);

  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    s: lerp(a.s, b.s, t),
    rx: lerp(a.rx, b.rx, t),
    ry: lerp(a.ry, b.ry, t),
    rz: lerp(a.rz, b.rz, t),
  };
}

/**
 * Pure monochrome volumetric-style studio spotlight backdrop shader.
 */
function createAtmosphericBackdrop() {
  const geo = new THREE.PlaneGeometry(24, 16);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSpotPos: { value: new THREE.Vector2(0.58, 0.52) },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uSpotPos;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;
        // Main overhead studio pool drifting smoothly with spotlight
        vec2 d1 = (uv - uSpotPos) * vec2(1.15, 1.0);
        float mainPool = exp(-dot(d1, d1) * 5.2);

        // Tall subtle vertical key cone descending from top ceiling softbox
        vec2 coneOrigin = vec2(uSpotPos.x + 0.04 * sin(uTime * 0.25), 1.06);
        float dx = abs(uv.x - coneOrigin.x);
        float dy = max(0.0, coneOrigin.y - uv.y);
        float coneWidth = 0.08 + dy * 0.48;
        float cone = smoothstep(coneWidth, 0.0, dx) * exp(-dy * 2.15);

        // Whisper rim depth glow lower-left
        vec2 d2 = (uv - vec2(0.28, 0.4)) * vec2(1.2, 1.1);
        float secondary = exp(-dot(d2, d2) * 7.5) * 0.16;

        float lum = (mainPool * 0.12 + cone * 0.09 + secondary * 0.1) * uIntensity;
        vec3 col = vec3(0.92, 0.94, 0.98) * lum;
        gl_FragColor = vec4(col, clamp(lum * 3.8, 0.0, 0.9));
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.3, -6.2);
  mesh.renderOrder = -10;
  return { mesh, material: mat };
}

export function initNexoScene({ canvas, onTelemetry, onWebGLFail, onReady }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onWebGLFail?.(err);
    return null;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030305);
  scene.fog = new THREE.FogExp2(0x030305, 0.042);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 48);
  camera.position.set(0, 0.12, 9.8);

  // Studio PMREM reflection rig
  const envRT = createStudioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.22;

  // Atmospheric soft monochrome studio spotlight plane
  const backdrop = createAtmosphericBackdrop();
  scene.add(backdrop.mesh);

  // Procedural metallic textures
  const brushedMaps = createBrushedMetalMaps({
    seed: 1337,
    baseRoughness: 0.25,
    roughnessSpread: 0.14,
    streakStrength: 1.0,
  });
  const chromeRoughMap = createPolishedChromeRoughnessMap(512, 4207);

  // Primary physical materials
  const obsidianMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x1a1d24,
    metalness: 1.0,
    roughness: 1.0,
    roughnessMap: chromeRoughMap,
    clearcoat: 0.78,
    clearcoatRoughness: 0.055,
    envMapIntensity: 2.15,
    anisotropy: 0.12,
  });

  const silverMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd9dde4,
    map: brushedMaps.map,
    roughness: 1.0,
    roughnessMap: brushedMaps.roughnessMap,
    bumpMap: brushedMaps.bumpMap,
    bumpScale: 0.0045,
    metalness: 0.96,
    clearcoat: 0.25,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.65,
    anisotropy: 0.85,
    anisotropyRotation: 0,
  });

  // Build custom interlocking 3D NEXO X sculpture
  const { group: sculpture, coreRing } = buildNexoSculpture({
    obsidianMaterial,
    silverMaterial,
  });

  // Anchor pivot lets scroll, float, and magnetic pointer blend smoothly
  const stageRoot = new THREE.Group();
  stageRoot.add(sculpture);
  scene.add(stageRoot);

  // Subtle dark obsidian floor + soft contact shadow tracking sculpture
  const shadowTex = createContactShadowTexture(512);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(1.48, -2.72, 0.1);
  scene.add(shadowPlane);

  const floorPoolTex = createFloorPoolTexture(512);
  const floorPool = new THREE.Mesh(
    new THREE.PlaneGeometry(12.5, 9.2),
    new THREE.MeshBasicMaterial({
      map: floorPoolTex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  floorPool.rotation.x = -Math.PI / 2;
  floorPool.position.set(1.48, -2.75, 0.0);
  scene.add(floorPool);

  // Dramatic real-time white studio spotlights (moving highlights across bevels)
  const ambientHemi = new THREE.HemisphereLight(0xf0f2f6, 0x050507, 0.22);
  scene.add(ambientHemi);

  const keySpot = new THREE.SpotLight(0xffffff, 95, 28, Math.PI * 0.26, 0.82, 1.35);
  keySpot.position.set(-4.5, 6.2, 5.4);
  scene.add(keySpot);
  scene.add(keySpot.target);

  const rimSpot = new THREE.SpotLight(0xeef2f9, 88, 26, Math.PI * 0.24, 0.76, 1.4);
  rimSpot.position.set(5.2, 3.8, -4.8);
  scene.add(rimSpot);
  scene.add(rimSpot.target);

  const sweepLight = new THREE.PointLight(0xffffff, 24, 16, 1.5);
  sweepLight.position.set(2.2, 1.5, 4.4);
  scene.add(sweepLight);

  // Subtle restrained post-processing: hairline chrome specular bloom only
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.15, // ultra-restrained cinema halation
    0.42,
    0.92 // high threshold: only peak white specular glints bloom
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // Interactive & animation state
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0, active: false };
  const magnet = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const scrollState = { target: 0, current: 0 };
  const currentFinish = {
    obsidianColor: new THREE.Color(FINISH_PRESETS['obsidian-silver'].obsidian.color),
    silverColor: new THREE.Color(FINISH_PRESETS['obsidian-silver'].silver.color),
  };
  let targetFinish = FINISH_PRESETS['obsidian-silver'];

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = reducedMotionQuery.matches;
  let userPaused = false;
  let motionTime = 0;
  let lastFrameTime = performance.now();
  let lastTelemetryTime = 0;
  let rafId = 0;
  let disposed = false;

  const isCompactViewport = () => window.innerWidth < 900;

  // Initial pose placement (so first frame renders sharply in exact position)
  const updateScrollTarget = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollState.target = clamp(window.scrollY / maxScroll, 0, 1);
  };
  updateScrollTarget();
  scrollState.current = scrollState.target;

  const onPointerMove = (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
  };

  const onPointerLeave = () => {
    pointer.active = false;
    pointer.x = 0;
    pointer.y = 0;
  };

  const onMotionPrefChange = (e) => {
    prefersReduced = e.matches;
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    updateScrollTarget();
  };

  const onContextLost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(rafId);
  };

  const onContextRestored = () => {
    if (!disposed) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  reducedMotionQuery.addEventListener('change', onMotionPrefChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const screenPos = new THREE.Vector3();

  const applyFinishLerp = (alpha) => {
    currentFinish.obsidianColor.lerp(new THREE.Color(targetFinish.obsidian.color), alpha);
    currentFinish.silverColor.lerp(new THREE.Color(targetFinish.silver.color), alpha);

    obsidianMaterial.color.copy(currentFinish.obsidianColor);
    obsidianMaterial.roughness = lerp(obsidianMaterial.roughness, targetFinish.obsidian.roughness, alpha);
    obsidianMaterial.clearcoat = lerp(obsidianMaterial.clearcoat, targetFinish.obsidian.clearcoat, alpha);
    obsidianMaterial.clearcoatRoughness = lerp(
      obsidianMaterial.clearcoatRoughness,
      targetFinish.obsidian.clearcoatRoughness,
      alpha
    );
    obsidianMaterial.envMapIntensity = lerp(
      obsidianMaterial.envMapIntensity,
      targetFinish.obsidian.envMapIntensity,
      alpha
    );
    obsidianMaterial.anisotropy = lerp(
      obsidianMaterial.anisotropy,
      targetFinish.obsidian.anisotropy,
      alpha
    );

    silverMaterial.color.copy(currentFinish.silverColor);
    silverMaterial.roughness = lerp(silverMaterial.roughness, targetFinish.silver.roughness, alpha);
    silverMaterial.clearcoat = lerp(silverMaterial.clearcoat, targetFinish.silver.clearcoat, alpha);
    silverMaterial.clearcoatRoughness = lerp(
      silverMaterial.clearcoatRoughness,
      targetFinish.silver.clearcoatRoughness,
      alpha
    );
    silverMaterial.envMapIntensity = lerp(
      silverMaterial.envMapIntensity,
      targetFinish.silver.envMapIntensity,
      alpha
    );
    silverMaterial.bumpScale = lerp(silverMaterial.bumpScale, targetFinish.silver.bumpScale, alpha);
    silverMaterial.anisotropy = lerp(silverMaterial.anisotropy, targetFinish.silver.anisotropy, alpha);
  };

  const tick = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const rawDt = (now - lastFrameTime) * 0.001;
    const dt = Math.min(rawDt, 0.05);
    lastFrameTime = now;

    const animateAmbient = !userPaused && !prefersReduced;
    if (animateAmbient) {
      motionTime += dt;
    }

    // Damped scroll interpolation (smooth cinema inertia)
    const scrollEase = prefersReduced ? 1 : 1 - Math.exp(-dt * 5.2);
    scrollState.current = lerp(scrollState.current, scrollState.target, scrollEase);

    // Damped mouse smoothing
    const pointerEase = prefersReduced ? 0.2 : 1 - Math.exp(-dt * 4.4);
    pointer.smoothX = lerp(pointer.smoothX, pointer.x, pointerEase);
    pointer.smoothY = lerp(pointer.smoothY, pointer.y, pointerEase);

    // Scroll choreography pose
    const pose = sampleScrollPose(scrollState.current, isCompactViewport());

    // Subtle magnetic attraction when pointer approaches the sculpture's screen center
    screenPos.set(pose.x, pose.y, pose.z).project(camera);
    const dx = pointer.x - screenPos.x;
    const dy = pointer.y - screenPos.y;
    const dist = Math.hypot(dx, dy);
    if (pointer.active && !prefersReduced && dist < 1.15) {
      const pull = Math.pow(1 - dist / 1.15, 1.55);
      magnet.targetX = dx * 0.42 * pull;
      magnet.targetY = dy * 0.34 * pull;
    } else {
      magnet.targetX = 0;
      magnet.targetY = 0;
    }
    const magnetEase = 1 - Math.exp(-dt * 4.0);
    magnet.x = lerp(magnet.x, magnet.targetX, magnetEase);
    magnet.y = lerp(magnet.y, magnet.targetY, magnetEase);

    // Subtle ambient float + breathing rotation
    const floatY = animateAmbient ? Math.sin(motionTime * 0.85) * 0.095 : 0;
    const driftRx = animateAmbient ? Math.sin(motionTime * 0.52) * 0.045 : 0;
    const driftRy = animateAmbient ? Math.cos(motionTime * 0.36) * 0.14 : 0;
    const driftRz = animateAmbient ? Math.sin(motionTime * 0.44 + 0.6) * 0.025 : 0;

    // Combine scroll pose + magnetic pull + ambient floating
    stageRoot.position.set(
      pose.x + magnet.x + pointer.smoothX * 0.06,
      pose.y + floatY + magnet.y + pointer.smoothY * 0.04,
      pose.z
    );
    stageRoot.scale.setScalar(pose.s);

    // Smooth response to mouse tilt + scroll rotation + idle sway
    const mouseYaw = pointer.smoothX * (prefersReduced ? 0.1 : 0.34);
    const mousePitch = -pointer.smoothY * (prefersReduced ? 0.06 : 0.22);

    sculpture.rotation.set(
      pose.rx + mousePitch + driftRx,
      pose.ry + mouseYaw + driftRy,
      pose.rz + driftRz + pointer.smoothX * -0.04
    );

    // Gentle independent rotation on the inner core aperture ring
    if (animateAmbient) {
      coreRing.rotation.y = Math.PI * 0.34 + motionTime * 0.24;
      coreRing.rotation.x = Math.PI * 0.14 + Math.sin(motionTime * 0.65) * 0.12;
    }

    // Track floor shadow + sheen directly beneath sculpture
    const shadowScale = lerp(0.84, 1.08, (1 - (floatY + 0.1) * 2.5) * 0.5) * pose.s;
    shadowPlane.position.x = stageRoot.position.x;
    shadowPlane.position.z = stageRoot.position.z;
    shadowPlane.scale.setScalar(shadowScale);
    shadowPlane.material.opacity = lerp(0.56, 0.78, 1 - clamp(pose.y * 0.7, 0, 0.5));

    floorPool.position.x = stageRoot.position.x;
    floorPool.position.z = stageRoot.position.z;
    floorPool.scale.setScalar(lerp(0.88, 1.05, pose.s));

    // Moving studio light reflections across both metals!
    const sweepAngle = motionTime * 0.34;
    scene.environmentRotation.set(
      pointer.smoothY * 0.2 + Math.sin(sweepAngle * 0.5) * 0.08,
      sweepAngle * 0.45 + pointer.smoothX * 0.55 + scrollState.current * 1.4,
      0.06 * Math.cos(sweepAngle * 0.4)
    );

    sweepLight.position.set(
      stageRoot.position.x + Math.sin(sweepAngle * 1.1) * 3.8 + pointer.smoothX * 1.8,
      1.6 + Math.cos(sweepAngle * 0.7) * 2.0 + pointer.smoothY * 1.2,
      3.9 + Math.cos(sweepAngle * 0.5) * 1.2
    );

    keySpot.target.position.copy(stageRoot.position);
    keySpot.position.set(
      stageRoot.position.x - 3.6 + Math.sin(sweepAngle * 0.55) * 1.4 + pointer.smoothX * 1.2,
      6.4,
      5.2
    );

    rimSpot.target.position.copy(stageRoot.position);
    rimSpot.position.set(
      stageRoot.position.x + 4.8 + Math.cos(sweepAngle * 0.48) * 1.1,
      3.8,
      -4.6
    );

    // Update subtle atmospheric spotlight pool behind sculpture
    const spotUvX = clamp(0.5 + screenPos.x * 0.36 + pointer.smoothX * 0.03, 0.2, 0.8);
    const spotUvY = clamp(0.5 + screenPos.y * 0.28 + pointer.smoothY * 0.02, 0.25, 0.78);
    backdrop.material.uniforms.uTime.value = motionTime;
    backdrop.material.uniforms.uSpotPos.value.set(spotUvX, spotUvY);

    // Smooth material finish transitions
    applyFinishLerp(prefersReduced ? 1 : 1 - Math.exp(-dt * 6));

    composer.render();

    // Update subtle numeric tilt readout (throttled ~12fps to keep DOM idle)
    if (onTelemetry && now - lastTelemetryTime > 85) {
      lastTelemetryTime = now;
      const yawDeg = THREE.MathUtils.radToDeg(sculpture.rotation.y % (Math.PI * 2));
      const pitchDeg = THREE.MathUtils.radToDeg(sculpture.rotation.x);
      onTelemetry(yawDeg, pitchDeg);
    }
  };

  // Reveal canvas gracefully after first rendered frame
  tick(performance.now());
  canvas.classList.add('is-ready');
  onReady?.();

  return {
    setFinish(key) {
      if (!FINISH_PRESETS[key]) return;
      targetFinish = FINISH_PRESETS[key];
      // Swap surface micro-grain maps so Brushed Titanium truly looks brushed on both pairs
      if (key === 'brushed-titanium') {
        obsidianMaterial.roughnessMap = brushedMaps.roughnessMap;
        obsidianMaterial.bumpMap = brushedMaps.bumpMap;
        obsidianMaterial.bumpScale = targetFinish.obsidian.bumpScale;
      } else {
        obsidianMaterial.roughnessMap = chromeRoughMap;
        obsidianMaterial.bumpMap = null;
        obsidianMaterial.bumpScale = 0;
      }
      obsidianMaterial.needsUpdate = true;
    },
    setPaused(paused) {
      userPaused = Boolean(paused);
    },
    isPaused() {
      return userPaused;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery.removeEventListener('change', onMotionPrefChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      brushedMaps.map.dispose();
      brushedMaps.roughnessMap.dispose();
      brushedMaps.bumpMap.dispose();
      chromeRoughMap.dispose();
      shadowTex.dispose();
      floorPoolTex.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}

