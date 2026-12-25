import * as THREE from 'three';

/**
 * Builds a high-resolution, seamless lofted superellipse ribbon with rounded
 * hemispherical end-caps, parallel-transport framing, continuous UV flow,
 * and welded seam normals for razor-clean studio chrome reflections.
 */
export function createSculptedRibbonGeometry({
  curveFn,
  widthFn,
  thicknessFn,
  twistFn,
  uSegments = 220,
  vSegments = 52,
  superExp = 2.6,
  capFraction = 0.085,
  uvRepeatLength = 1,
}) {
  const sampleCount = uSegments + 1;
  const ringCount = vSegments + 1;

  // Sample centerline positions and estimate arc length for distortion-free UVs
  const centers = [];
  const arcLengths = [0];
  for (let i = 0; i <= uSegments; i++) {
    const u = i / uSegments;
    const t = u * 2 - 1;
    const p = curveFn(t);
    centers.push(p);
    if (i > 0) {
      arcLengths.push(arcLengths[i - 1] + p.distanceTo(centers[i - 1]));
    }
  }
  const totalLength = arcLengths[uSegments] || 1;

  // Tangents
  const tangents = [];
  for (let i = 0; i <= uSegments; i++) {
    const prev = centers[Math.max(0, i - 1)];
    const next = centers[Math.min(uSegments, i + 1)];
    tangents.push(new THREE.Vector3().subVectors(next, prev).normalize());
  }

  // Parallel-transport (Bishop) frames to avoid Frenet twisting flips
  const normals = [];
  const binormals = [];
  const initUp =
    Math.abs(tangents[0].z) < 0.9
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(tangents[0], initUp).normalize();
  const b0 = new THREE.Vector3().crossVectors(tangents[0], n0).normalize();
  normals.push(n0);
  binormals.push(b0);

  const q = new THREE.Quaternion();
  for (let i = 1; i <= uSegments; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    q.setFromUnitVectors(prevT, currT);
    const nextN = normals[i - 1].clone().applyQuaternion(q);
    // Re-orthogonalize for drift-free framing
    nextN.addScaledVector(currT, -nextN.dot(currT)).normalize();
    const nextB = new THREE.Vector3().crossVectors(currT, nextN).normalize();
    normals.push(nextN);
    binormals.push(nextB);
  }

  // Precompute unit superellipse ring (squircle blade profile)
  const expInv = 2 / superExp;
  const ringProfile = [];
  for (let j = 0; j <= vSegments; j++) {
    const theta = (j / vSegments) * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const sx = Math.sign(ct) * Math.pow(Math.abs(ct), expInv);
    const sy = Math.sign(st) * Math.pow(Math.abs(st), expInv);
    ringProfile.push([sx, sy]);
  }

  const positions = new Float32Array(sampleCount * ringCount * 3);
  const uvs = new Float32Array(sampleCount * ringCount * 2);
  const indices = [];

  const localX = new THREE.Vector3();
  const localY = new THREE.Vector3();
  const vPos = new THREE.Vector3();

  for (let i = 0; i <= uSegments; i++) {
    const u = i / uSegments;
    const t = u * 2 - 1;
    const center = centers[i];
    const tangent = tangents[i];

    // Smooth elliptical cap taper at both ends so tips close organically
    let capScale = 1;
    const distFromEnd = Math.min(u, 1 - u);
    if (distFromEnd < capFraction) {
      const s = 1 - distFromEnd / capFraction;
      capScale = Math.sqrt(Math.max(0.0004, 1 - s * s));
    }

    const halfW = widthFn(t) * 0.5 * capScale;
    const halfT = thicknessFn(t) * 0.5 * capScale;
    const twist = twistFn(t);
    const cosTw = Math.cos(twist);
    const sinTw = Math.sin(twist);

    // Rotate parallel-transport frame by smooth sculptural twist
    localX
      .copy(normals[i])
      .multiplyScalar(cosTw)
      .addScaledVector(binormals[i], sinTw);
    localY
      .copy(normals[i])
      .multiplyScalar(-sinTw)
      .addScaledVector(binormals[i], cosTw);

    // Subtle outward rounded dome offset at the very tips for silky highlights
    const domeOffset =
      distFromEnd < capFraction
        ? Math.sign(t) * (1 - capScale) * Math.min(widthFn(t), thicknessFn(t)) * 0.16
        : 0;

    const uCoord = (arcLengths[i] / totalLength) * uvRepeatLength;

    for (let j = 0; j <= vSegments; j++) {
      const [px, py] = ringProfile[j];
      const idx = i * ringCount + j;

      vPos
        .copy(center)
        .addScaledVector(tangent, domeOffset)
        .addScaledVector(localX, px * halfW)
        .addScaledVector(localY, py * halfT);

      positions[idx * 3] = vPos.x;
      positions[idx * 3 + 1] = vPos.y;
      positions[idx * 3 + 2] = vPos.z;

      uvs[idx * 2] = uCoord;
      uvs[idx * 2 + 1] = j / vSegments;
    }
  }

  for (let i = 0; i < uSegments; i++) {
    for (let j = 0; j < vSegments; j++) {
      const a = i * ringCount + j;
      const b = (i + 1) * ringCount + j;
      const c = (i + 1) * ringCount + (j + 1);
      const d = i * ringCount + (j + 1);
      // Right-handed outward winding: (d - a) x (b - a) = (+localY) x (+tangent) = +localX
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Weld normals along the UV seam (j = 0 and j = vSegments) for flawless chrome reflection
  const normAttr = geometry.attributes.normal;
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  for (let i = 0; i <= uSegments; i++) {
    const i0 = i * ringCount;
    const i1 = i * ringCount + vSegments;
    nA.fromBufferAttribute(normAttr, i0);
    nB.fromBufferAttribute(normAttr, i1);
    nA.add(nB).normalize();
    normAttr.setXYZ(i0, nA.x, nA.y, nA.z);
    normAttr.setXYZ(i1, nA.x, nA.y, nA.z);
  }
  normAttr.needsUpdate = true;

  // Also ensure tangent-outward normals at both rounded poles
  const endPairs = [
    { row: 0, sign: -1 },
    { row: uSegments, sign: 1 },
  ];
  for (const { row, sign } of endPairs) {
    const poleDir = tangents[row].clone().multiplyScalar(sign);
    for (let j = 0; j <= vSegments; j++) {
      const idx = row * ringCount + j;
      normAttr.setXYZ(idx, poleDir.x, poleDir.y, poleDir.z);
    }
  }
  normAttr.needsUpdate = true;

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Exact curve definitions exported so geometry checks & clearances are transparent.
 * Every ribbon flows smoothly in 3D without intersecting any other ribbon.
 */
export const RIBBON_DEFS = [
  {
    name: 'primary-obsidian',
    role: 'obsidian',
    uSegments: 240,
    vSegments: 56,
    superExp: 2.75,
    capFraction: 0.09,
    uvRepeatLength: 1.0,
    curveFn: (t) =>
      new THREE.Vector3(
        1.64 * t - 0.24 * Math.sin(t * Math.PI),
        1.94 * t + 0.09 * Math.sin(t * Math.PI * 1.1),
        0.58 * Math.cos(t * Math.PI * 0.58) - 0.12
      ),
    widthFn: (t) => 0.58 - 0.14 * Math.pow(Math.abs(t), 1.75) + 0.06 * Math.cos(t * Math.PI),
    thicknessFn: (t) => 0.165 - 0.045 * Math.pow(Math.abs(t), 1.9),
    twistFn: (t) => 0.62 * t + 0.22 * Math.sin(t * Math.PI * 0.85),
  },
  {
    name: 'primary-silver',
    role: 'silver',
    uSegments: 240,
    vSegments: 56,
    superExp: 2.75,
    capFraction: 0.09,
    uvRepeatLength: 1.0,
    curveFn: (t) =>
      new THREE.Vector3(
        1.64 * t + 0.24 * Math.sin(t * Math.PI),
        -1.94 * t + 0.09 * Math.sin(t * Math.PI * 1.1),
        -0.58 * Math.cos(t * Math.PI * 0.58) + 0.12
      ),
    widthFn: (t) => 0.58 - 0.14 * Math.pow(Math.abs(t), 1.75) + 0.06 * Math.cos(t * Math.PI),
    thicknessFn: (t) => 0.165 - 0.045 * Math.pow(Math.abs(t), 1.9),
    twistFn: (t) => -0.62 * t + 0.22 * Math.sin(t * Math.PI * 0.85),
  },
  {
    // Left counter-weaving crescent ribbon — passes over upper-left arm and behind lower-left arm
    name: 'weave-left-silver',
    role: 'silver',
    uSegments: 190,
    vSegments: 44,
    superExp: 2.5,
    capFraction: 0.095,
    uvRepeatLength: 0.9,
    curveFn: (t) =>
      new THREE.Vector3(
        -1.96 + 1.08 * Math.cos(t * Math.PI * 0.54),
        1.66 * t,
        0.58 * Math.sin(t * Math.PI * 0.6)
      ),
    widthFn: (t) => 0.28 + 0.11 * Math.cos(t * Math.PI * 0.55),
    thicknessFn: (t) => 0.095 + 0.025 * Math.cos(t * Math.PI * 0.5),
    twistFn: (t) => 0.95 * t - 0.18 * Math.sin(t * Math.PI),
  },
  {
    // Right counter-weaving crescent ribbon — passes behind upper-right arm and over lower-right arm
    name: 'weave-right-obsidian',
    role: 'obsidian',
    uSegments: 190,
    vSegments: 44,
    superExp: 2.5,
    capFraction: 0.095,
    uvRepeatLength: 0.9,
    curveFn: (t) =>
      new THREE.Vector3(
        1.96 - 1.08 * Math.cos(t * Math.PI * 0.54),
        1.66 * t,
        -0.58 * Math.sin(t * Math.PI * 0.6)
      ),
    widthFn: (t) => 0.28 + 0.11 * Math.cos(t * Math.PI * 0.55),
    thicknessFn: (t) => 0.095 + 0.025 * Math.cos(t * Math.PI * 0.5),
    twistFn: (t) => -0.95 * t - 0.18 * Math.sin(t * Math.PI),
  },
];

/**
 * Assembles the complete NEXO X interlocking metal sculpture group.
 */
export function buildNexoSculpture({ obsidianMaterial, silverMaterial }) {
  const group = new THREE.Group();
  group.name = 'nexo-x-sculpture';

  const obsidianMeshes = [];
  const silverMeshes = [];

  for (const def of RIBBON_DEFS) {
    const geometry = createSculptedRibbonGeometry(def);
    const material = def.role === 'obsidian' ? obsidianMaterial : silverMaterial;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = def.name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);

    if (def.role === 'obsidian') {
      obsidianMeshes.push(mesh);
    } else {
      silverMeshes.push(mesh);
    }
  }

  // Subtle precision-machined floating aperture ring suspended in the center vault
  // (pure architectural catchlight between the front & back ribbons — zero clutter)
  const coreRingGeo = new THREE.TorusGeometry(0.32, 0.018, 28, 96);
  const coreRing = new THREE.Mesh(coreRingGeo, silverMaterial);
  coreRing.name = 'core-aperture-ring';
  coreRing.rotation.set(Math.PI * 0.14, Math.PI * 0.34, 0.18);
  coreRing.scale.set(1.0, 1.24, 1.0);
  group.add(coreRing);
  silverMeshes.push(coreRing);

  return { group, obsidianMeshes, silverMeshes, coreRing };
}

