import * as THREE from 'three';
import { ChapterId } from '../campaign';
import { getChapterFloorHeight } from '../physics';

const _shoalIdent = new THREE.Matrix4();
const _shoalCol = new THREE.Color();

export interface ShoalFishParam {
  centerX: number;
  centerY: number;
  centerZ: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  phase: number;
  scale: number;
  colorHex: string;
}

const SHOAL_PALETTES: Partial<Record<ChapterId, string[]>> = {
  1: ['#47f2e0', '#ffd070', '#63d8ff', '#ff9982', '#7effcd'],
  2: ['#3fd6cf', '#88cfff', '#e6b87d', '#58f0bc'],
  3: ['#4ef2b8', '#7be3ff', '#b2ff9e', '#3ac7a3'],
  8: ['#4af5c3', '#72ffea', '#a3ff9e', '#3fd4b5'],
  9: ['#6ad5ff', '#ffc478', '#52f2de', '#9cbfff'],
  10: ['#59fff0', '#ffe484', '#7ce0ff', '#ffa68c', '#9effd8'],
};

export function generateShoalFishInstances(
  chapterId: ChapterId,
  count: number,
): ShoalFishParam[] {
  const palette = SHOAL_PALETTES[chapterId] ?? SHOAL_PALETTES[1]!;
  const safeCount = Math.max(0, Math.floor(count));
  const out: ShoalFishParam[] = [];
  // Distribute fish in 4-5 lively reef clusters along the corridor
  const anchors = [
    { x: -6.5, z: -6.0 },
    { x: 6.2, z: -18.0 },
    { x: -5.8, z: -36.0 },
    { x: 6.8, z: -56.0 },
    { x: -4.8, z: -76.0 },
  ];

  for (let i = 0; i < safeCount; i++) {
    const anchor = anchors[i % anchors.length];
    const clusterOffX = Math.sin(i * 17.3) * 2.4;
    const clusterOffZ = Math.cos(i * 11.7) * 3.8;
    const cx = anchor.x + clusterOffX;
    const cz = anchor.z + clusterOffZ;
    const floorY = getChapterFloorHeight(chapterId, cx, cz);
    const cy = floorY + 2.2 + ((i * 23) % 100) / 100 * 3.2;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.45 + ((i * 19) % 100) / 100 * 0.5);
    const radiusX = 2.0 + ((i * 31) % 100) / 100 * 2.8;
    const radiusZ = 2.4 + ((i * 37) % 100) / 100 * 3.2;
    const phase = ((i * 43) % 628) / 100;
    const scale = 0.24 + ((i * 13) % 100) / 100 * 0.22;
    out.push({
      centerX: cx,
      centerY: cy,
      centerZ: cz,
      speed,
      radiusX,
      radiusZ,
      phase,
      scale,
      colorHex: palette[i % palette.length],
    });
  }
  return out;
}

export function evaluateShoalPositionAtTime(
  param: ShoalFishParam,
  timeSec: number,
): { x: number; y: number; z: number; yaw: number } {
  const ang = timeSec * param.speed + param.phase;
  const x = param.centerX + Math.cos(ang) * param.radiusX;
  const y = param.centerY + Math.sin(timeSec * 1.45 + param.phase) * 0.34;
  const z = param.centerZ + Math.sin(ang) * param.radiusZ;
  const vx = -Math.sin(ang) * param.radiusX * param.speed;
  const vz = Math.cos(ang) * param.radiusZ * param.speed;
  const yaw = Math.atan2(vx, vz);
  return { x, y, z, yaw };
}

/**
 * Compact streamlined reef-fish geometry (~36 triangles) where `uv.x` encodes normalized tail-flex
 * weight (0.0 at snout -> 1.0 at tail tip) for zero-CPU GPU vertex shader swim undulation.
 */
export function createShoalFishGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(12 * 9);
  const uvs = new Float32Array(12 * 6);
  let pOff = 0;
  let uOff = 0;

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    au: number,
    bx: number,
    by: number,
    bz: number,
    bu: number,
    cx: number,
    cy: number,
    cz: number,
    cu: number,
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
    pOff += 9;

    uvs[uOff] = au;
    uvs[uOff + 1] = 0.5;
    uvs[uOff + 2] = bu;
    uvs[uOff + 3] = 0.5;
    uvs[uOff + 4] = cu;
    uvs[uOff + 5] = 0.5;
    uOff += 6;
  };

  // Nose (+Z = 0.56) -> Mid-body (0.14) -> Peduncle (-0.34)
  // Front cone (4 tris)
  pushTri(0, 0, 0.56, 0.0, 0, 0.22, 0.14, 0.18, 0.14, 0.01, 0.14, 0.18);
  pushTri(0, 0, 0.56, 0.0, 0.14, 0.01, 0.14, 0.18, 0, -0.19, 0.14, 0.18);
  pushTri(0, 0, 0.56, 0.0, 0, -0.19, 0.14, 0.18, -0.14, 0.01, 0.14, 0.18);
  pushTri(0, 0, 0.56, 0.0, -0.14, 0.01, 0.14, 0.18, 0, 0.22, 0.14, 0.18);

  // Rear body taper (4 tris)
  pushTri(0, 0, -0.34, 0.62, 0.14, 0.01, 0.14, 0.18, 0, 0.22, 0.14, 0.18);
  pushTri(0, 0, -0.34, 0.62, 0, -0.19, 0.14, 0.18, 0.14, 0.01, 0.14, 0.18);
  pushTri(0, 0, -0.34, 0.62, -0.14, 0.01, 0.14, 0.18, 0, -0.19, 0.14, 0.18);
  pushTri(0, 0, -0.34, 0.62, 0, 0.22, 0.14, 0.18, -0.14, 0.01, 0.14, 0.18);

  // Forked tail fin (double-sided 2 tris)
  pushTri(0, 0, -0.34, 0.62, 0, 0.28, -0.68, 1.0, 0, 0.0, -0.52, 0.85);
  pushTri(0, 0, -0.34, 0.62, 0, 0.0, -0.52, 0.85, 0, 0.28, -0.68, 1.0);
  pushTri(0, 0, -0.34, 0.62, 0, 0.0, -0.52, 0.85, 0, -0.26, -0.68, 1.0);
  pushTri(0, 0, -0.34, 0.62, 0, -0.26, -0.68, 1.0, 0, 0.0, -0.52, 0.85);

  // Dorsal crest fin (double-sided 2 tris)
  pushTri(0, 0.22, 0.14, 0.18, 0, 0.36, -0.1, 0.38, 0, 0, -0.34, 0.62);
  pushTri(0, 0.22, 0.14, 0.18, 0, 0, -0.34, 0.62, 0, 0.36, -0.1, 0.38);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface InstancedShoalResult {
  mesh: THREE.InstancedMesh;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Single-draw-call GPU-animated fish shoal. Zero CPU loops required after creation!
 */
export function createInstancedFishShoal(options: {
  chapterId: ChapterId;
  count: number;
  timeUniform: { value: number };
  envMapIntensity?: number;
}): InstancedShoalResult {
  const { chapterId, count, timeUniform, envMapIntensity = 0.28 } = options;
  const params = generateShoalFishInstances(chapterId, count);
  const safeCount = Math.max(1, params.length);

  const geo = createShoalFishGeometry();
  const centerArr = new Float32Array(safeCount * 4);
  const shapeArr = new Float32Array(safeCount * 4);
  for (let i = 0; i < params.length; i++) {
    const p = params[i];
    centerArr[i * 4] = p.centerX;
    centerArr[i * 4 + 1] = p.centerY;
    centerArr[i * 4 + 2] = p.centerZ;
    centerArr[i * 4 + 3] = p.speed;
    shapeArr[i * 4] = p.radiusX;
    shapeArr[i * 4 + 1] = p.radiusZ;
    shapeArr[i * 4 + 2] = p.phase;
    shapeArr[i * 4 + 3] = p.scale;
  }

  geo.setAttribute('aShoalCenter', new THREE.InstancedBufferAttribute(centerArr, 4));
  geo.setAttribute('aShoalShape', new THREE.InstancedBufferAttribute(shapeArr, 4));

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.14,
    emissive: new THREE.Color('#134d52'),
    emissiveIntensity: 0.35,
    envMapIntensity,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShoalTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uShoalTime;
        attribute vec4 aShoalCenter;
        attribute vec4 aShoalShape;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float sAng = uShoalTime * aShoalCenter.w + aShoalShape.z;
        float sSinAng = sin(sAng);
        float sCosAng = cos(sAng);
        float sVx = -sSinAng * aShoalShape.x * aShoalCenter.w;
        float sVz = sCosAng * aShoalShape.y * aShoalCenter.w;
        float sInvLen = 1.0 / max(0.0001, length(vec2(sVx, sVz)));
        float sSinYaw = sVx * sInvLen;
        float sCosYaw = sVz * sInvLen;
        vec2 rotNormXZ = vec2(
          objectNormal.x * sCosYaw + objectNormal.z * sSinYaw,
          -objectNormal.x * sSinYaw + objectNormal.z * sCosYaw
        );
        objectNormal.x = rotNormXZ.x;
        objectNormal.z = rotNormXZ.y;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float tailWeight = uv.x;
        float fishScale = aShoalShape.w;
        transformed *= fishScale;
        float swimWave = sin(uShoalTime * (5.6 + abs(aShoalCenter.w) * 2.4) + aShoalShape.z - position.z * 3.0) * tailWeight * 0.16 * fishScale;
        transformed.x += swimWave;

        vec2 rotPosXZ = vec2(
          transformed.x * sCosYaw + transformed.z * sSinYaw,
          -transformed.x * sSinYaw + transformed.z * sCosYaw
        );
        transformed.x = rotPosXZ.x + aShoalCenter.x + sCosAng * aShoalShape.x;
        transformed.y += aShoalCenter.y + sin(uShoalTime * 1.45 + aShoalShape.z) * 0.34;
        transformed.z = rotPosXZ.y + aShoalCenter.z + sSinAng * aShoalShape.y;`,
      );
  };
  mat.customProgramCacheKey = () => 'gpu-instanced-shoal-v1';

  const mesh = new THREE.InstancedMesh(geo, mat, safeCount);
  for (let i = 0; i < params.length; i++) {
    mesh.setMatrixAt(i, _shoalIdent);
    _shoalCol.set(params[i].colorHex);
    mesh.setColorAt(i, _shoalCol);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  // Single tiny draw call spanning corridor: keep always rendered without CPU bounding recompute
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();

  return { mesh, disposables: [geo, mat] };
}
