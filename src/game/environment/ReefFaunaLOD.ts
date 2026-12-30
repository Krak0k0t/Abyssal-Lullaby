import * as THREE from 'three';
import { ChapterId } from '../campaign';
import { getChapterFloorHeight } from '../physics';
import { createChunkedInstancedLOD, SpatialInstanceSpec } from './ReefLOD';

export interface ReefFaunaResult {
  group: THREE.Group;
  disposables: Array<{ dispose(): void }>;
  totalInstances: number;
}

const FAUNA_PALETTES: Partial<Record<ChapterId, string[]>> = {
  1: ['#ff7fa8', '#4ff5de', '#ffd478', '#c38aff'],
  2: ['#42d4c8', '#8eb6d9', '#f2a878', '#5af0b4'],
  3: ['#45f2a8', '#78ffe8', '#b8ff7a', '#3dc7c2'],
  4: ['#66d4ff', '#9be2e8', '#b89eff', '#58b8c9'],
  5: ['#ff7442', '#ffba52', '#42f2e0', '#ff5988'],
  6: ['#3cf5e6', '#82d8ff', '#a894ff', '#62ffc7'],
  7: ['#58d2ff', '#4af0c8', '#b29cff', '#7eefff'],
  8: ['#4af5b4', '#82ffdf', '#d4ff78', '#48cfcf'],
  9: ['#6ad6ff', '#ffc26e', '#58f2dc', '#ff879c'],
  10: ['#ff8fb5', '#52fff0', '#ffe478', '#98f5a6'],
};

/**
 * Generates deterministic seabed micro-fauna coordinates (anemones, sea stars, fan polyps)
 * hugging the chapter's bathymetry outside the main collision lane.
 */
export function generateReefFaunaSpecs(
  chapterId: ChapterId,
  count: number,
): SpatialInstanceSpec[] {
  const safeCount = Math.max(0, Math.floor(count));
  const palette = FAUNA_PALETTES[chapterId] ?? FAUNA_PALETTES[1]!;
  const specs: SpatialInstanceSpec[] = new Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const laneOffset = 3.2 + (((i * 41.7) % 100) / 100) * 11.4;
    const x = side * laneOffset + Math.sin(i * 5.3) * 0.8;
    const z = 8 - ((i * 19.3) % 98);
    const y = getChapterFloorHeight(chapterId, x, z) + 0.04;
    const rotY = ((i * 67) % 360) * (Math.PI / 180);
    const s = 0.62 + (((i * 23) % 100) / 100) * 0.72;
    specs[i] = {
      x,
      y,
      z,
      rotX: Math.sin(i * 3.1) * 0.08,
      rotY,
      rotZ: Math.cos(i * 2.7) * 0.08,
      scaleX: s,
      scaleY: s * (0.8 + ((i * 11) % 5) * 0.14),
      scaleZ: s,
      colorHex: palette[i % palette.length],
    };
  }

  return specs;
}

function createAnemoneClusterGeometry(highDetail: boolean): THREE.BufferGeometry {
  const fronds = highDetail ? 9 : 4;
  const totalTris = fronds * 2 + (highDetail ? 3 : 0);
  const positions = new Float32Array(totalTris * 9);
  const normals = new Float32Array(totalTris * 9);
  const uvs = new Float32Array(totalTris * 6);
  let pOff = 0;
  let uOff = 0;

  const pushTri = (
    ax: number, ay: number, az: number, au: number,
    bx: number, by: number, bz: number, bu: number,
    cx: number, cy: number, cz: number, cu: number,
  ) => {
    positions[pOff] = ax;
    positions[pOff + 1] = ay;
    positions[pOff + 2] = az;
    positions[pOff + 3] = bx;
    positions[pOff + 4] = by;
    positions[pOff + 5] = bz;
    positions[pOff + 6] = cx;
    positions[pOff + 7] = cy;
    positions[pOff + 8] = cz;

    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    normals[pOff] = nx;
    normals[pOff + 1] = ny;
    normals[pOff + 2] = nz;
    normals[pOff + 3] = nx;
    normals[pOff + 4] = ny;
    normals[pOff + 5] = nz;
    normals[pOff + 6] = nx;
    normals[pOff + 7] = ny;
    normals[pOff + 8] = nz;
    pOff += 9;

    uvs[uOff] = au;
    uvs[uOff + 1] = 0.5;
    uvs[uOff + 2] = bu;
    uvs[uOff + 3] = 0.5;
    uvs[uOff + 4] = cu;
    uvs[uOff + 5] = 0.5;
    uOff += 6;
  };

  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2;
    const a2 = ((i + 0.55) / fronds) * Math.PI * 2;
    const baseR = 0.16;
    const tipR = highDetail ? 0.36 + (i % 2) * 0.09 : 0.34;
    const tipH = highDetail ? 0.48 + (i % 3) * 0.14 : 0.44;

    const bx1 = Math.cos(a) * baseR;
    const bz1 = Math.sin(a) * baseR;
    const bx2 = Math.cos(a2) * baseR;
    const bz2 = Math.sin(a2) * baseR;
    const tx = Math.cos((a + a2) * 0.5) * tipR;
    const tz = Math.sin((a + a2) * 0.5) * tipR;

    pushTri(bx1, 0, bz1, 0, bx2, 0, bz2, 0, tx, tipH, tz, 1);
    pushTri(bx2, 0, bz2, 0, bx1, 0, bz1, 0, tx, tipH, tz, 1);
  }

  if (highDetail) {
    const corePts = 3;
    const coreR = 0.085;
    for (let c = 0; c < corePts; c++) {
      const ca = (c / corePts) * Math.PI * 2;
      const ca2 = ((c + 1) / corePts) * Math.PI * 2;
      pushTri(
        Math.cos(ca) * coreR, 0.02, Math.sin(ca) * coreR, 0.65,
        Math.cos(ca2) * coreR, 0.02, Math.sin(ca2) * coreR, 0.65,
        0, 0.24, 0, 1.0,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Single-draw-call-per-chunk bioluminescent micro-fauna swaying gently in the ocean current.
 */
export function createInstancedReefFaunaLOD(options: {
  chapterId: ChapterId;
  count: number;
  timeUniform: { value: number };
  envMapIntensity?: number;
}): ReefFaunaResult {
  const { chapterId, count, timeUniform, envMapIntensity = 0.25 } = options;
  const specs = generateReefFaunaSpecs(chapterId, count);
  if (specs.length === 0) {
    return { group: new THREE.Group(), disposables: [], totalInstances: 0 };
  }

  const highGeo = createAnemoneClusterGeometry(true);
  const lowGeo = createAnemoneClusterGeometry(false);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.04,
    emissive: new THREE.Color('#28d4c8'),
    emissiveIntensity: 0.28,
    envMapIntensity,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFaunaTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFaunaTime;
        varying float vTipGlow;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTipGlow = uv.x;
        float swayPhase = uFaunaTime * 1.9 + position.x * 2.5 + position.z * 2.1;
        #ifdef USE_INSTANCING
          swayPhase += instanceMatrix[3][0] * 0.4 + instanceMatrix[3][2] * 0.25;
        #endif
        transformed.x += sin(swayPhase) * uv.x * 0.11;
        transformed.z += cos(swayPhase * 0.85) * uv.x * 0.09;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vTipGlow;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance *= (0.35 + vTipGlow * 1.45);`,
      );
  };
  mat.customProgramCacheKey = () => 'reef-fauna-lod-v1';

  const lodResult = createChunkedInstancedLOD({
    instances: specs,
    highGeo,
    lowGeo,
    material: mat,
    castShadow: false,
    receiveShadow: false,
    midDistance: 30,
    cullDistance: 64,
  });

  return {
    group: lodResult.group,
    disposables: [highGeo, lowGeo, mat],
    totalInstances: specs.length,
  };
}
