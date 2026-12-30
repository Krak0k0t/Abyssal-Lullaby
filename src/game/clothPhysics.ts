import * as THREE from 'three';

export interface VerletClothConfig {
  cols: number;
  rows: number;
  width: number;
  length: number;
  damping?: number;
  iterations?: number;
  anchorOffset?: { x: number; y: number; z: number };
}

export interface VerletClothState {
  cols: number;
  rows: number;
  count: number;
  width: number;
  length: number;
  segX: number;
  segZ: number;
  diagDist: number;
  damping: number;
  iterations: number;
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  prevSpeed: number;
  phaseAccum: number;
  pos: Float32Array;
  prev: Float32Array;
  rowHorizRest: Float32Array;
  rowDiagRest: Float32Array;
}

export interface VerletClothForceInput {
  dt: number;
  simTimeSec: number;
  swimSpeed: number;
  turnFlex: number;
  rollRad: number;
  pitchVel: number;
  currentX?: number;
  currentY?: number;
  callPulse01?: number;
}

export interface BioVeilClothRig {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshPhysicalMaterial;
  state: VerletClothState;
}

const _veilSheenColor = new THREE.Color('#9efff6');

/**
 * Creates a zero-allocation Verlet cloth particle state anchored along a dorsal crest.
 */
export function createVerletClothState(config: VerletClothConfig): VerletClothState {
  const cols = Math.max(2, config.cols);
  const rows = Math.max(2, config.rows);
  const count = cols * rows;
  const segX = config.width / (cols - 1);
  const segZ = config.length / (rows - 1);
  const anchorX = config.anchorOffset?.x ?? 0;
  const anchorY = config.anchorOffset?.y ?? 0.28;
  const anchorZ = config.anchorOffset?.z ?? -0.15;

  const pos = new Float32Array(count * 3);
  const prev = new Float32Array(count * 3);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 3;
      const u = c / (cols - 1) - 0.5;
      const x = anchorX + u * config.width * (1 - (r / (rows - 1)) * 0.25);
      const y =
        r === 0
          ? anchorY + Math.abs(u) * 0.04
          : anchorY + Math.sin((r / (rows - 1)) * Math.PI) * 0.06;
      const z = anchorZ - r * segZ;
      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = z;
      prev[idx] = x;
      prev[idx + 1] = y;
      prev[idx + 2] = z;
    }
  }

  const invRowsMinus1 = 1 / (rows - 1);
  const rowHorizRest = new Float32Array(rows);
  const rowDiagRest = new Float32Array(rows);
  for (let r = 0; r < rows; r++) {
    const horiz = segX * (1 - r * invRowsMinus1 * 0.38);
    rowHorizRest[r] = horiz;
    rowDiagRest[r] = Math.hypot(horiz, segZ) * 0.99;
  }

  return {
    cols,
    rows,
    count,
    width: config.width,
    length: config.length,
    segX,
    segZ,
    diagDist: Math.hypot(segX, segZ),
    damping: config.damping ?? 0.91,
    iterations: config.iterations ?? 4,
    anchorX,
    anchorY,
    anchorZ,
    prevSpeed: 0,
    phaseAccum: 0,
    pos,
    prev,
    rowHorizRest,
    rowDiagRest,
  };
}

/**
 * Clears accumulated Verlet velocity and longitudinal speed history on chapter reset or respawn.
 */
export function resetVerletClothVelocity(state: VerletClothState): void {
  state.prev.set(state.pos);
  state.prevSpeed = 0;
}

function relaxPinnedPair(
  pos: Float32Array,
  iA: number,
  iB: number,
  restLen: number,
  stiffness: number,
): void {
  const a3 = iA * 3;
  const b3 = iB * 3;
  const dx = pos[b3] - pos[a3];
  const dy = pos[b3 + 1] - pos[a3 + 1];
  const dz = pos[b3 + 2] - pos[a3 + 2];
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq < 1e-12) return;
  const dist = Math.sqrt(distSq);
  const diff = ((dist - restLen) / dist) * stiffness;
  pos[b3] -= dx * diff;
  pos[b3 + 1] -= dy * diff;
  pos[b3 + 2] -= dz * diff;
}

function relaxFreePair(
  pos: Float32Array,
  iA: number,
  iB: number,
  restLen: number,
  halfStiffness: number,
): void {
  const a3 = iA * 3;
  const b3 = iB * 3;
  const dx = pos[b3] - pos[a3];
  const dy = pos[b3 + 1] - pos[a3 + 1];
  const dz = pos[b3 + 2] - pos[a3 + 2];
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq < 1e-12) return;
  const dist = Math.sqrt(distSq);
  const half = ((dist - restLen) / dist) * halfStiffness;
  pos[a3] += dx * half;
  pos[a3 + 1] += dy * half;
  pos[a3 + 2] += dz * half;
  pos[b3] -= dx * half;
  pos[b3 + 1] -= dy * half;
  pos[b3 + 2] -= dz * half;
}

/**
 * Advances Verlet integration with hydrodynamic drag, swim speed streaming,
 * centrifugal turn whip, buoyancy, and constraint relaxation. Zero allocations.
 */
export function stepVerletCloth(
  state: VerletClothState,
  input: VerletClothForceInput,
): void {
  const rawDt = Number.isFinite(input.dt) ? input.dt : 0.016;
  const dt = Math.min(0.04, Math.max(0.001, rawDt));
  const dtSq = dt * dt;
  const { cols, rows, pos, prev, damping, segZ, rowHorizRest, rowDiagRest } = state;

  const safeSpeed = Number.isFinite(input.swimSpeed) ? input.swimSpeed : 0;
  const safeTurnFlex = Number.isFinite(input.turnFlex) ? input.turnFlex : 0;
  const safeRollRad = Number.isFinite(input.rollRad) ? input.rollRad : 0;
  const safePitchVel = Number.isFinite(input.pitchVel) ? input.pitchVel : 0;

  const speedNorm = Math.min(2.2, Math.max(0, safeSpeed) / 7.5);
  const rawFlare = input.callPulse01 ?? 0;
  const callFlare = Number.isFinite(rawFlare) ? Math.max(0, Math.min(1, rawFlare)) : 0;
  const curX = input.currentX !== undefined && Number.isFinite(input.currentX) ? input.currentX : 0;
  const curY = input.currentY !== undefined && Number.isFinite(input.currentY) ? input.currentY : 0;

  // Longitudinal acceleration drives surge whip (tight drag on burst, buoyant billow on brake)
  const rawSpeedAccel = (Math.max(0, safeSpeed) - state.prevSpeed) / dt;
  const speedAccel = Math.max(-28, Math.min(28, rawSpeedAccel));
  state.prevSpeed = Math.max(0, safeSpeed);
  const surge01 = Math.max(-1, Math.min(1, speedAccel / 16));

  // Integrate wave phase continuously so speed surges never snap the ripple pattern
  const waveFreq = 3.8 + speedNorm * 5.2;
  state.phaseAccum += waveFreq * dt;
  if (state.phaseAccum > 6283.185) state.phaseAccum -= 6283.185;
  const phaseBaseTime = state.phaseAccum;

  // Subtle velocity-coupled damping: crisp & taut on dash, silky & lingering when hovering
  const effectiveDamping = Math.max(0.84, Math.min(0.95, damping - speedNorm * 0.014 - Math.max(0, surge01) * 0.015));

  // Hydrodynamic acceleration acting on trailing veil nodes
  const backStreamZ = -(6.2 + speedNorm * 14.5 + Math.max(0, surge01) * 7.8) + Math.max(0, -surge01) * 3.4;
  const buoyancyY = 2.25 - speedNorm * 0.85 + curY * 0.45 + safePitchVel * 0.85 + Math.max(0, -surge01) * 1.4;
  const lateralWhipX = -safeTurnFlex * 8.2 + Math.sin(safeRollRad) * 2.4 + curX * 0.55;
  const minTorsoY = state.anchorY - state.length * 0.14;
  const maxStepDisp = 0.24;
  const invRowsMinus1 = 1 / (rows - 1);
  const invColsMinus1 = 1 / (cols - 1);

  // Pinned top anchor row (r = 0)
  for (let c = 0; c < cols; c++) {
    const i3 = c * 3;
    const u = c * invColsMinus1 - 0.5;
    const ax = state.anchorX + u * state.width;
    const ay = state.anchorY + Math.abs(u) * 0.04;
    const az = state.anchorZ;
    pos[i3] = ax;
    pos[i3 + 1] = ay;
    pos[i3 + 2] = az;
    prev[i3] = ax;
    prev[i3 + 1] = ay;
    prev[i3 + 2] = az;
  }

  for (let r = 1; r < rows; r++) {
    const r01 = r * invRowsMinus1;
    const rowOffset = r * cols;
    const surgeFlatten = 1 - Math.max(0, surge01) * 0.28 + Math.max(0, -surge01) * 0.22;
    const flutterXAmp = (1.25 + speedNorm * 2.2) * (0.35 + r01 * 0.75) * surgeFlatten;
    const flutterYAmp = (0.78 + speedNorm * 1.05 + callFlare * 1.65) * r01;
    const ay = buoyancyY * (1 - r01 * 0.35);
    const lateralBase = lateralWhipX * (0.45 + r01 * 0.85);
    const basePhase = phaseBaseTime - r * 0.85;

    for (let c = 0; c < cols; c++) {
      const idx = rowOffset + c;
      const i3 = idx * 3;
      const u = c * invColsMinus1 - 0.5;
      const edgeWeight = 0.65 + Math.abs(u) * 1.15;

      const x = Number.isFinite(pos[i3]) ? pos[i3] : state.anchorX;
      const y = Number.isFinite(pos[i3 + 1]) ? pos[i3 + 1] : state.anchorY;
      const z = Number.isFinite(pos[i3 + 2]) ? pos[i3 + 2] : state.anchorZ - r * segZ;

      const vx = Math.max(-maxStepDisp, Math.min(maxStepDisp, (x - prev[i3]) * effectiveDamping));
      const vy = Math.max(-maxStepDisp, Math.min(maxStepDisp, (y - prev[i3 + 1]) * effectiveDamping));
      const vz = Math.max(-maxStepDisp, Math.min(maxStepDisp, (z - prev[i3 + 2]) * effectiveDamping));

      prev[i3] = x;
      prev[i3 + 1] = y;
      prev[i3 + 2] = z;

      // Cross-column anti-symmetric vorticity ripple gives outer veil edges organic silk curl
      const phase = basePhase + u * 2.15 + c * 0.08;
      const vortexCurl = Math.sin(basePhase * 0.68 - r * 0.55) * u * (1.15 + speedNorm * 0.75) * r01;
      const flutterX = Math.sin(phase) * flutterXAmp * edgeWeight;
      const flutterY = (Math.cos(phase * 0.84) + Math.sin(basePhase * 1.25 + u * 3.1) * 0.42) * flutterYAmp * edgeWeight;
      const flareOutX = u * (callFlare * 2.2 + Math.max(0, -surge01) * 1.1) * r01;

      const ax = lateralBase + flutterX + flareOutX;
      const rowAy = ay + flutterY + vortexCurl;

      pos[i3] = x + vx + ax * dtSq;
      const nextY = y + vy + rowAy * dtSq;
      pos[i3 + 1] = nextY < minTorsoY ? minTorsoY + (nextY - minTorsoY) * 0.2 : nextY;
      pos[i3 + 2] = z + vz + backStreamZ * dtSq;
    }
  }

  const row0DiagRest = rowDiagRest[0];
  for (let iter = 0; iter < state.iterations; iter++) {
    // Row 0 is fully pinned: only push row 1 downward/diagonally
    for (let c = 0; c < cols; c++) {
      relaxPinnedPair(pos, c, c + cols, segZ, 0.94);
      if (c + 1 < cols) {
        relaxPinnedPair(pos, c, c + cols + 1, row0DiagRest, 0.52);
      }
      if (c > 0) {
        relaxPinnedPair(pos, c, c + cols - 1, row0DiagRest, 0.52);
      }
    }

    // Dynamic rows 1..rows-1
    for (let r = 1; r < rows; r++) {
      const horizRest = rowHorizRest[r];
      const diagRest = rowDiagRest[r];
      const rowOffset = r * cols;
      const hasNextRow = r + 1 < rows;
      for (let c = 0; c < cols; c++) {
        const idx = rowOffset + c;
        if (c + 1 < cols) {
          relaxFreePair(pos, idx, idx + 1, horizRest, 0.42);
        }
        if (hasNextRow) {
          relaxFreePair(pos, idx, idx + cols, segZ, 0.47);
          if (c + 1 < cols) {
            relaxFreePair(pos, idx, idx + cols + 1, diagRest, 0.26);
          }
          if (c > 0) {
            relaxFreePair(pos, idx, idx + cols - 1, diagRest, 0.26);
          }
        }
      }
    }
  }
}

/**
 * Copies active (non-pinned) Verlet particle positions directly into a pre-allocated BufferGeometry
 * using partial buffer update ranges when available, skipping row-0 anchor nodes. Zero allocations.
 */
export function syncVerletClothGeometry(
  state: VerletClothState,
  geometry: THREE.BufferGeometry,
): void {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  const activeOffset = Math.min(arr.length, state.cols * 3);
  for (let i = activeOffset; i < arr.length; i++) {
    arr[i] = state.pos[i];
  }
  if (typeof posAttr.clearUpdateRanges === 'function' && typeof posAttr.addUpdateRange === 'function') {
    posAttr.clearUpdateRanges();
    posAttr.addUpdateRange(activeOffset, arr.length - activeOffset);
  }
  posAttr.needsUpdate = true;

  const normAttr = geometry.attributes.normal as THREE.BufferAttribute | undefined;
  const indexAttr = geometry.index;
  if (normAttr && indexAttr) {
    const nArr = normAttr.array as Float32Array;
    const idxArr = indexAttr.array;
    nArr.fill(0);
    for (let i = 0; i < idxArr.length; i += 3) {
      const a = idxArr[i] * 3;
      const b = idxArr[i + 1] * 3;
      const c = idxArr[i + 2] * 3;
      const abx = arr[b] - arr[a];
      const aby = arr[b + 1] - arr[a + 1];
      const abz = arr[b + 2] - arr[a + 2];
      const acx = arr[c] - arr[a];
      const acy = arr[c + 1] - arr[a + 1];
      const acz = arr[c + 2] - arr[a + 2];
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;
      nArr[a] += nx;
      nArr[a + 1] += ny;
      nArr[a + 2] += nz;
      nArr[b] += nx;
      nArr[b + 1] += ny;
      nArr[b + 2] += nz;
      nArr[c] += nx;
      nArr[c + 1] += ny;
      nArr[c + 2] += nz;
    }
    for (let i = 0; i < nArr.length; i += 3) {
      const nx = nArr[i];
      const ny = nArr[i + 1];
      const nz = nArr[i + 2];
      const lenSq = nx * nx + ny * ny + nz * nz;
      if (lenSq > 1e-12) {
        const invLen = 1 / Math.sqrt(lenSq);
        nArr[i] = nx * invLen;
        nArr[i + 1] = ny * invLen;
        nArr[i + 2] = nz * invLen;
      } else {
        nArr[i] = 0;
        nArr[i + 1] = 1;
        nArr[i + 2] = 0;
      }
    }
    if (typeof normAttr.clearUpdateRanges === 'function' && typeof normAttr.addUpdateRange === 'function') {
      normAttr.clearUpdateRanges();
      normAttr.addUpdateRange(0, nArr.length);
    }
    normAttr.needsUpdate = true;
  } else {
    geometry.computeVertexNormals();
  }
}

/**
 * Builds a translucent bioluminescent dorsal-caudal ribbon veil mesh driven by Verlet cloth physics.
 */
export function createBioVeilClothMesh(options?: {
  cols?: number;
  rows?: number;
  width?: number;
  length?: number;
  colorHex?: string;
  emissiveHex?: string;
  anchorOffset?: { x: number; y: number; z: number };
}): BioVeilClothRig {
  const cols = options?.cols ?? 4;
  const rows = options?.rows ?? 7;
  const width = options?.width ?? 0.34;
  const length = options?.length ?? 1.42;

  const state = createVerletClothState({
    cols,
    rows,
    width,
    length,
    anchorOffset: options?.anchorOffset ?? { x: 0, y: 0.27, z: -0.18 },
  });

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(state.pos);
  const uvs = new Float32Array(state.count * 2);
  const colors = new Float32Array(state.count * 3);
  const indices = new Uint16Array((rows - 1) * (cols - 1) * 6);
  let idxCursor = 0;

  for (let r = 0; r < rows; r++) {
    const r01 = r / Math.max(1, rows - 1);
    const crestFade = 1.0 - r01 * 0.44;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const edge01 = Math.abs((c / Math.max(1, cols - 1)) * 2 - 1);
      // Slight luminous edge rim at outer margins and tip for delicate underwater silk silhouette
      const edgeShimmer = 1.0 - edge01 * 0.16 + edge01 * r01 * 0.14;
      const lum = crestFade * edgeShimmer;
      uvs[i * 2] = c / (cols - 1);
      uvs[i * 2 + 1] = r01;
      colors[i * 3] = Math.min(1, lum * 0.9);
      colors[i * 3 + 1] = Math.min(1, lum);
      colors[i * 3 + 2] = Math.min(1, lum * 1.1);
      if (r + 1 < rows && c + 1 < cols) {
        const a = r * cols + c;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        indices[idxCursor++] = a;
        indices[idxCursor++] = d;
        indices[idxCursor++] = b;
        indices[idxCursor++] = b;
        indices[idxCursor++] = d;
        indices[idxCursor++] = e;
      }
    }
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(options?.colorHex ?? '#46f0e2'),
    emissive: new THREE.Color(options?.emissiveHex ?? '#149e91'),
    emissiveIntensity: 0.4,
    roughness: 0.38,
    metalness: 0.02,
    iridescence: 0.32,
    iridescenceIOR: 1.33,
    sheen: 0.36,
    sheenRoughness: 0.42,
    sheenColor: _veilSheenColor,
    vertexColors: true,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  return { mesh, geometry, material, state };
}
