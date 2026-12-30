import * as THREE from 'three';
import { ChapterId } from '../campaign';
import { fbm2D, getChapterFloorHeight } from '../physics';
import { applyUnderwaterCausticsShader } from './UnderwaterCaustics';

const _nfDummy = new THREE.Object3D();
const _nfColor = new THREE.Color();
const _nfBaseCol = new THREE.Color();
const _nfTipCol = new THREE.Color();
const _nfMidCol = new THREE.Color();
const _nfTmpCol = new THREE.Color();
const _nfSpinePt = new THREE.Vector3();
const _nfArchTan = new THREE.Vector3();
const _nfArchOut = new THREE.Vector3();
const _nfArchQuat = new THREE.Quaternion();
const _nfUp = new THREE.Vector3(0, 1, 0);
const ARCH_CORAL_PALETTE_CH1 = ['#2f9e98', '#428594', '#6b8f8a', '#8c6d7a', '#3a7f8c'] as const;
const ARCH_CORAL_PALETTE_CH10 = ['#45c9b6', '#5eb0c4', '#7fd4b8', '#b08694', '#4da8b8'] as const;
const ARCH_CORAL_CLUSTER_U = [0.22, 0.24, 0.255, 0.34, 0.358, 0.375, 0.46, 0.48, 0.51, 0.53, 0.62, 0.642, 0.66, 0.75, 0.77] as const;
const MOSS_CUP_PROFILE: THREE.Vector2[] = [
  new THREE.Vector2(0.01, -0.02),
  new THREE.Vector2(0.11, -0.02),
  new THREE.Vector2(0.135, 0.12),
  new THREE.Vector2(0.105, 0.28),
  new THREE.Vector2(0.145, 0.37),
  new THREE.Vector2(0.118, 0.385),
  new THREE.Vector2(0.072, 0.27),
  new THREE.Vector2(0.01, 0.22),
];
const ARCH_CURVE_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(-8.4, -3.6, -7.0),
  new THREE.Vector3(-7.5, 2.7, -7.4),
  new THREE.Vector3(-2.6, 7.1, -7.8),
  new THREE.Vector3(0.0, 7.65, -7.85),
  new THREE.Vector3(2.6, 7.1, -7.75),
  new THREE.Vector3(7.5, 2.7, -7.2),
  new THREE.Vector3(8.4, -3.6, -6.8),
];
const ARCH_COLLAR_PROFILE: THREE.Vector2[] = [
  new THREE.Vector2(0.01, -0.55),
  new THREE.Vector2(2.75, -0.45),
  new THREE.Vector2(2.42, 0.22),
  new THREE.Vector2(2.05, 0.78),
  new THREE.Vector2(1.74, 1.38),
  new THREE.Vector2(1.52, 1.98),
  new THREE.Vector2(1.32, 2.45),
];
const ARCH_POLYP_PROFILE: THREE.Vector2[] = [
  new THREE.Vector2(0.01, -0.14),
  new THREE.Vector2(0.24, -0.06),
  new THREE.Vector2(0.36, 0.08),
  new THREE.Vector2(0.42, 0.22),
  new THREE.Vector2(0.34, 0.29),
  new THREE.Vector2(0.18, 0.2),
  new THREE.Vector2(0.01, 0.15),
];

const _nfBoulderBottom = new THREE.Color('#1c333d');
const _nfBoulderMid = new THREE.Color('#2d5461');
const _nfBoulderTopMoss = new THREE.Color('#2d6b62');
const _nfMossSheenColor = new THREE.Color('#47c4a6');
const _nfGiantKelpEmissive = new THREE.Color('#147059');
const _nfKelpCacheKey = () => 'kelp-glow-sway-v1';
const _nfGiantKelpCacheKey = () => 'giant-kelp-forest-sway-ch3';
const DEG2RAD = Math.PI / 180;

const MOSS_PALETTE_CH10 = ['#266e5e', '#32826c', '#205b5c', '#3c8f73'] as const;
const MOSS_PALETTE_CH2_9 = ['#163638', '#1d4240', '#1c3b47', '#234a45'] as const;
const MOSS_PALETTE_CH3_8 = ['#0e382f', '#13473c', '#185445', '#103b36'] as const;
const MOSS_PALETTE_CH6 = ['#092238', '#0d3247', '#0f3d4d', '#0b293b'] as const;
const MOSS_PALETTE_CH5 = ['#29181c', '#362022', '#261e26', '#3d241f'] as const;
const MOSS_PALETTE_CH4_7 = ['#14283d', '#1c3752', '#173047', '#213f5c'] as const;
const MOSS_PALETTE_DEFAULT = ['#1f574b', '#276656', '#1c4a4a', '#2f6e5c'] as const;

function getMossPalette(chapterId: ChapterId): readonly string[] {
  if (chapterId === 10) return MOSS_PALETTE_CH10;
  if (chapterId === 9 || chapterId === 2) return MOSS_PALETTE_CH2_9;
  if (chapterId === 8 || chapterId === 3) return MOSS_PALETTE_CH3_8;
  if (chapterId === 6) return MOSS_PALETTE_CH6;
  if (chapterId === 5) return MOSS_PALETTE_CH5;
  if (chapterId === 4 || chapterId === 7) return MOSS_PALETTE_CH4_7;
  return MOSS_PALETTE_DEFAULT;
}

/**
 * Generates an eroded, vertex-colored seabed boulder geometry with natural mineral strata.
 */
export function createSculptedBoulderGeometry(
  radius = 1.15,
  detail = 2,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ridge = fbm2D(x * 1.45 + y * 0.9, z * 1.45 - y * 0.7);
    const scale = 1.0 + ridge * 0.24;
    const ny = y * 0.72; // natural settled boulder squatness
    pos.setXYZ(i, x * scale, ny * scale, z * scale);

    const h01 = THREE.MathUtils.clamp((ny / radius + 1) * 0.5, 0, 1);
    if (h01 < 0.5) {
      _nfTmpCol.lerpColors(_nfBoulderBottom, _nfBoulderMid, h01 * 2);
    } else {
      _nfTmpCol.lerpColors(_nfBoulderMid, _nfBoulderTopMoss, (h01 - 0.5) * 2);
    }
    colors[i * 3] = _nfTmpCol.r;
    colors[i * 3 + 1] = _nfTmpCol.g;
    colors[i * 3 + 2] = _nfTmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic multi-lobed reef moss cushion topped with subtle cupped
 * sea-sponge rims and crevice-to-crest vertex shading (replaces bare sphere domes).
 */
export function createSculptedMossPadGeometry(useHighDetail: boolean): THREE.BufferGeometry {
  const segs = useHighDetail ? 14 : 7;
  const rings = useHighDetail ? 8 : 4;
  const baseGeo = new THREE.SphereGeometry(0.66, segs, rings, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const pos = baseGeo.attributes.position;
  const vCount = pos.count;

  // Sculpt lobed cushion skirt and organic velvety undulations
  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rXZ = Math.sqrt(x * x + z * z);
    const ang = Math.atan2(z, x);
    const lobe = 1.0 + Math.sin(ang * 5.0 + 0.4) * 0.16 + Math.cos(ang * 3.0 - 0.7) * 0.12;
    const fbm = fbm2D(x * 2.4 + 1.3, z * 2.4 - 0.9);
    const ny = Math.max(-0.04, y * 0.42 + fbm * 0.085);
    const radScale = (rXZ > 0.02 ? lobe + fbm * 0.1 : 1.0);
    pos.setXYZ(i, x * 1.28 * radScale, ny, z * 1.18 * radScale);
  }
  baseGeo.computeVertexNormals();

  if (!useHighDetail) {
    const colors = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      const h01 = Math.max(0, Math.min(1, (pos.getY(i) + 0.04) / 0.34));
      const lum = 0.68 + h01 * 0.38;
      colors[i * 3] = lum;
      colors[i * 3 + 1] = lum;
      colors[i * 3 + 2] = lum;
    }
    baseGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return baseGeo;
  }

  // Merge 2 tiny sculpted hollow-cup reef sponges into the high-detail moss cushion
  const cupA = new THREE.LatheGeometry(MOSS_CUP_PROFILE, 9);
  cupA.rotateZ(-0.18);
  cupA.translate(0.24, 0.16, 0.12);

  const cupB = new THREE.LatheGeometry(MOSS_CUP_PROFILE, 8);
  cupB.scale(0.76, 0.72, 0.76);
  cupB.rotateZ(0.22);
  cupB.rotateX(-0.12);
  cupB.translate(-0.22, 0.14, -0.15);

  const parts = [baseGeo.toNonIndexed(), cupA.toNonIndexed(), cupB.toNonIndexed()];
  baseGeo.dispose();
  cupA.dispose();
  cupB.dispose();

  let totalVerts = 0;
  for (let p = 0; p < parts.length; p++) totalVerts += parts[p].attributes.position.count;
  const mergedPos = new Float32Array(totalVerts * 3);
  const mergedNorm = new Float32Array(totalVerts * 3);
  const mergedCol = new Float32Array(totalVerts * 3);

  let cursor = 0;
  for (let p = 0; p < parts.length; p++) {
    const part = parts[p];
    const pPos = part.attributes.position as THREE.BufferAttribute;
    const pNorm = part.attributes.normal as THREE.BufferAttribute;
    const isCup = p > 0;
    for (let i = 0; i < pPos.count; i++) {
      const vx = pPos.getX(i);
      const vy = pPos.getY(i);
      const vz = pPos.getZ(i);
      const vi3 = (cursor + i) * 3;
      mergedPos[vi3] = vx;
      mergedPos[vi3 + 1] = vy;
      mergedPos[vi3 + 2] = vz;
      mergedNorm[vi3] = pNorm.getX(i);
      mergedNorm[vi3 + 1] = pNorm.getY(i);
      mergedNorm[vi3 + 2] = pNorm.getZ(i);
      const h01 = Math.max(0, Math.min(1, (vy + 0.04) / 0.56));
      const lum = isCup ? 0.78 + h01 * 0.42 : 0.62 + h01 * 0.46 + Math.max(0, pNorm.getY(i)) * 0.14;
      mergedCol[vi3] = Math.min(1, lum * (isCup ? 1.08 : 0.94));
      mergedCol[vi3 + 1] = Math.min(1, lum * (isCup ? 1.04 : 1.02));
      mergedCol[vi3 + 2] = Math.min(1, lum * (isCup ? 0.96 : 0.98));
    }
    cursor += pPos.count;
    part.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(mergedCol, 3));
  return merged;
}

export interface NatureFieldBuildResult {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Builds instanced mossy cushions, glowing-tip kelp/seagrass tufts, and sculpted reef arches
 * scaled cleanly by the active graphics quality preset.
 */
export function buildNatureField(options: {
  chapterId: ChapterId;
  densityScale: number;
  isSoftwareGl: boolean;
  seagrassTimeUniform: { value: number };
  causticTimeUniform?: { value: number };
  causticStrengthUniform?: { value: number };
  causticsEnabled?: boolean;
  coralMap?: THREE.Texture;
  coralBumpMap?: THREE.Texture;
  shadowsEnabled?: boolean;
  envMapIntensity?: number;
}): NatureFieldBuildResult {
  const {
    chapterId,
    densityScale,
    isSoftwareGl,
    seagrassTimeUniform,
    causticTimeUniform,
    causticStrengthUniform,
    causticsEnabled = false,
    coralMap,
    coralBumpMap,
    shadowsEnabled = true,
    envMapIntensity = 0.16,
  } = options;
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const effectiveDensity = isSoftwareGl ? Math.min(0.45, densityScale) : densityScale;
  const isLowTier = effectiveDensity <= 0.4;

  // 1. Soft seabed moss pads with 2-tier geometric LOD (near sculptural sheen vs far low-poly silhouettes)
  const mossCount = Math.max(6, Math.round(68 * effectiveDensity));
  const nearMossList: number[] = [];
  const farMossList: number[] = [];
  for (let i = 0; i < mossCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const rx = side * (3.5 + ((i * 29.3) % 100) / 100 * 18.0);
    if (!isLowTier && Math.abs(rx) > 12.5) {
      farMossList.push(i);
    } else {
      nearMossList.push(i);
    }
  }

  const mossPalette = getMossPalette(chapterId);

  const buildMossBatch = (indices: number[], useHighDetail: boolean) => {
    if (indices.length === 0) return;
    const geo = createSculptedMossPadGeometry(useHighDetail);
    const mat = useHighDetail
      ? new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          vertexColors: true,
          roughness: 0.88,
          metalness: 0.0,
          sheen: 0.48,
          sheenColor: _nfMossSheenColor,
          envMapIntensity,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          vertexColors: true,
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: envMapIntensity * 0.5,
        });
    const inst = new THREE.InstancedMesh(geo, mat, indices.length);
    inst.receiveShadow = shadowsEnabled && useHighDetail;
    for (let k = 0; k < indices.length; k++) {
      const origIdx = indices[k];
      const side = origIdx % 2 === 0 ? 1 : -1;
      const rx = side * (3.5 + ((origIdx * 29.3) % 100) / 100 * 18.0);
      const rz = 12 - ((origIdx * 19.7) % 104);
      const ry = getChapterFloorHeight(chapterId, rx, rz) - 0.08;
      _nfDummy.position.set(rx, ry, rz);
      _nfDummy.rotation.set(0, ((origIdx * 59) % 360) * DEG2RAD, 0);
      const s = 0.75 + ((origIdx * 17) % 100) / 100 * 1.3;
      _nfDummy.scale.set(s, s * (0.7 + (origIdx % 3) * 0.2), s);
      _nfDummy.updateMatrix();
      inst.setMatrixAt(k, _nfDummy.matrix);
      _nfColor.set(mossPalette[origIdx % mossPalette.length]);
      inst.setColorAt(k, _nfColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.frustumCulled = true;
    inst.matrixAutoUpdate = false;
    inst.updateMatrix();
    inst.computeBoundingSphere();
    group.add(inst);
    disposables.push(geo, mat);
  };
  buildMossBatch(nearMossList, !isLowTier);
  buildMossBatch(farMossList, false);

  // 2. Curved kelp ribbons with 2-tier geometric LOD, subtle bioluminescent tips & current sway
  const isKelpBiome = chapterId === 3 || chapterId === 8;
  const kelpCount = Math.max(
    6,
    Math.round((isKelpBiome ? 116 : chapterId === 4 || chapterId === 5 || chapterId === 6 ? 62 : 96) * effectiveDensity),
  );
  _nfBaseCol.set(
    chapterId === 5
      ? '#261414'
      : chapterId === 6
        ? '#0a2236'
        : chapterId === 4 || chapterId === 7
          ? '#13243b'
          : isKelpBiome
            ? '#0e3d32'
            : chapterId === 2 || chapterId === 9
              ? '#12383b'
              : '#164d47',
  );
  _nfTipCol.set(
    chapterId === 5
      ? '#ff8547'
      : chapterId === 6
        ? '#26e8d4'
        : chapterId === 10
          ? '#7bf5e2'
          : chapterId === 4 || chapterId === 7
            ? '#5eb4ff'
            : isKelpBiome
              ? '#46f2bc'
              : chapterId === 2 || chapterId === 9
                ? '#34d1bf'
                : '#4af2d8',
  );

  const makeKelpGeo = (segs: number) => {
    const geo = new THREE.PlaneGeometry(0.26, 2.2, 1, segs);
    geo.translate(0, 1.05, 0);
    const kPos = geo.attributes.position;
    const kColors = new Float32Array(kPos.count * 3);
    for (let i = 0; i < kPos.count; i++) {
      const y = kPos.getY(i);
      const h01 = THREE.MathUtils.clamp(y / 2.2, 0, 1);
      const taper = 1 - h01 * 0.78;
      kPos.setX(i, kPos.getX(i) * taper);
      kPos.setZ(i, Math.sin(h01 * Math.PI) * 0.28);

      _nfTmpCol.lerpColors(_nfBaseCol, _nfTipCol, Math.pow(h01, 1.9));
      kColors[i * 3] = _nfTmpCol.r;
      kColors[i * 3 + 1] = _nfTmpCol.g;
      kColors[i * 3 + 2] = _nfTmpCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(kColors, 3));
    geo.computeVertexNormals();
    return geo;
  };

  const kelpMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.0,
    envMapIntensity,
    emissive: new THREE.Color(
      chapterId === 5
        ? '#8f3818'
        : chapterId === 6
          ? '#158f85'
          : chapterId === 4 || chapterId === 7
            ? '#28568f'
            : isKelpBiome
              ? '#157d62'
              : chapterId === 2 || chapterId === 9
                ? '#146b65'
                : '#1b857b',
    ),
    emissiveIntensity: chapterId === 4 || chapterId === 5 || chapterId === 6 ? 0.36 : isKelpBiome ? 0.34 : 0.26,
    side: THREE.DoubleSide,
  });
  kelpMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSeagrassTime = seagrassTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSeagrassTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float kh = clamp(position.y / 2.2, 0.0, 1.0);
        #ifdef USE_INSTANCING
          float kPhase = instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.45;
        #else
          float kPhase = 0.0;
        #endif
        transformed.x += sin(uSeagrassTime * 1.2 + kPhase + kh * 2.4) * kh * 0.28;`,
      );
  };
  kelpMat.customProgramCacheKey = _nfKelpCacheKey;
  disposables.push(kelpMat);

  const nearKelpIdx: number[] = [];
  const farKelpIdx: number[] = [];
  for (let i = 0; i < kelpCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rx = side * (4.8 + ((i * 23.1) % 100) / 100 * 16.8);
    if (!isLowTier && Math.abs(rx) > 13.0) {
      farKelpIdx.push(i);
    } else {
      nearKelpIdx.push(i);
    }
  }

  const spawnKelpBatch = (indices: number[], segs: number) => {
    if (indices.length === 0) return;
    const kGeo = makeKelpGeo(segs);
    const kInst = new THREE.InstancedMesh(kGeo, kelpMat, indices.length);
    for (let k = 0; k < indices.length; k++) {
      const origIdx = indices[k];
      const side = origIdx % 2 === 0 ? -1 : 1;
      const rx = side * (4.8 + ((origIdx * 23.1) % 100) / 100 * 16.8);
      const rz = 10 - ((origIdx * 15.7) % 100);
      const ry = getChapterFloorHeight(chapterId, rx, rz) - 0.1;
      _nfDummy.position.set(rx, ry, rz);
      _nfDummy.rotation.set(0, ((origIdx * 47) % 360) * DEG2RAD, 0);
      const s = 0.75 + ((origIdx * 31) % 100) / 100 * 1.15;
      _nfDummy.scale.set(s, s * (0.85 + (origIdx % 4) * 0.24), s);
      _nfDummy.updateMatrix();
      kInst.setMatrixAt(k, _nfDummy.matrix);
    }
    kInst.instanceMatrix.needsUpdate = true;
    kInst.frustumCulled = true;
    kInst.matrixAutoUpdate = false;
    kInst.updateMatrix();
    kInst.computeBoundingSphere();
    group.add(kInst);
    disposables.push(kGeo);
  };
  spawnKelpBatch(nearKelpIdx, isLowTier ? 3 : 7);
  spawnKelpBatch(farKelpIdx, 3);

  // 2b. Chapter 3 & 8 Towering Giant Kelp Forest Canopy (7-14m undulating emerald stalks)
  if (isKelpBiome) {
    const giantCount = Math.max(10, Math.round(84 * effectiveDensity));
    const frondSegs = isLowTier ? 5 : 9;
    const basePlaneA = new THREE.PlaneGeometry(0.82, 10.2, 1, frondSegs);
    basePlaneA.translate(0, 5.05, 0);

    // Merge two crossed kelp blades directly from one base plane (zero intermediate BufferGeometry clone)
    const posA = basePlaneA.attributes.position as THREE.BufferAttribute;
    const uvA = basePlaneA.attributes.uv as THREE.BufferAttribute;
    const idxA = basePlaneA.getIndex()!;
    const vCountA = posA.count;
    const totalVerts = vCountA * 2;
    const mergedPos = new Float32Array(totalVerts * 3);
    const mergedUv = new Float32Array(totalVerts * 2);
    const gCols = new Float32Array(totalVerts * 3);
    _nfBaseCol.set('#0c3329');
    _nfMidCol.set('#1d6e58');
    _nfTipCol.set('#4cf2c0');

    const cosRotB = Math.cos(Math.PI * 0.46);
    const sinRotB = Math.sin(Math.PI * 0.46);
    const fillBlade = (offset: number, cosR: number, sinR: number) => {
      for (let i = 0; i < vCountA; i++) {
        const rawX = posA.getX(i);
        const rawY = posA.getY(i);
        const rawZ = posA.getZ(i);
        const rotX = rawX * cosR + rawZ * sinR;
        const rotZ = -rawX * sinR + rawZ * cosR;
        const h01 = THREE.MathUtils.clamp(rawY / 10.2, 0, 1);
        const wave = 0.5 + 0.5 * Math.sin(h01 * Math.PI * 3.5);
        const x = rotX * (1 - h01 * 0.42) * wave;
        const z = rotZ * (1 - h01 * 0.42) * wave + Math.sin(h01 * Math.PI * 2.0) * 0.42;
        const vi = offset + i;
        mergedPos[vi * 3] = x;
        mergedPos[vi * 3 + 1] = rawY;
        mergedPos[vi * 3 + 2] = z;
        mergedUv[vi * 2] = uvA.getX(i);
        mergedUv[vi * 2 + 1] = uvA.getY(i);

        if (h01 < 0.62) {
          _nfTmpCol.lerpColors(_nfBaseCol, _nfMidCol, h01 / 0.62);
        } else {
          _nfTmpCol.lerpColors(_nfMidCol, _nfTipCol, (h01 - 0.62) / 0.38);
        }
        gCols[vi * 3] = _nfTmpCol.r;
        gCols[vi * 3 + 1] = _nfTmpCol.g;
        gCols[vi * 3 + 2] = _nfTmpCol.b;
      }
    };
    fillBlade(0, 1, 0);
    fillBlade(vCountA, cosRotB, sinRotB);

    const idxCountA = idxA.count;
    const mergedIdx = new Uint16Array(idxCountA * 2);
    for (let i = 0; i < idxCountA; i++) {
      const iv = idxA.getX(i);
      mergedIdx[i] = iv;
      mergedIdx[idxCountA + i] = iv + vCountA;
    }

    const giantGeo = new THREE.BufferGeometry();
    giantGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    giantGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    giantGeo.setAttribute('color', new THREE.BufferAttribute(gCols, 3));
    giantGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    giantGeo.computeVertexNormals();
    basePlaneA.dispose();

    const giantMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity,
      emissive: _nfGiantKelpEmissive,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    giantMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeagrassTime = seagrassTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSeagrassTime;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float gh = clamp(position.y / 10.2, 0.0, 1.0);
          #ifdef USE_INSTANCING
            float gPhase = instanceMatrix[3][0] * 0.4 + instanceMatrix[3][2] * 0.35;
          #else
            float gPhase = 0.0;
          #endif
          transformed.x += sin(uSeagrassTime * 0.85 + gPhase + gh * 3.2) * gh * 0.85;
          transformed.z += cos(uSeagrassTime * 0.72 + gPhase + gh * 2.5) * gh * 0.55;`,
        );
    };
    giantMat.customProgramCacheKey = _nfGiantKelpCacheKey;

    const giantInst = new THREE.InstancedMesh(giantGeo, giantMat, giantCount);
    giantInst.castShadow = shadowsEnabled && !isSoftwareGl;
    for (let i = 0; i < giantCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const rx = side * (4.6 + ((i * 27.9) % 100) / 100 * 17.2);
      const rz = 10 - ((i * 19.3) % 100);
      const ry = getChapterFloorHeight(chapterId, rx, rz) - 0.2;
      _nfDummy.position.set(rx, ry, rz);
      _nfDummy.rotation.set(0, ((i * 61) % 360) * DEG2RAD, 0);
      const sx = 0.88 + ((i * 13) % 100) / 100 * 0.72;
      const sy = 0.85 + ((i * 37) % 100) / 100 * 0.7;
      _nfDummy.scale.set(sx, sy, sx);
      _nfDummy.updateMatrix();
      giantInst.setMatrixAt(i, _nfDummy.matrix);
    }
    giantInst.instanceMatrix.needsUpdate = true;
    giantInst.matrixAutoUpdate = false;
    giantInst.updateMatrix();
    giantInst.computeBoundingSphere();
    group.add(giantInst);
    disposables.push(giantGeo, giantMat);
  }

  // 3. Sculpted natural limestone Reef Archway with buttresses, carved strata & crest coral rosettes (Ch.1 & Ch.10)
  if (chapterId === 1 || chapterId === 10) {
    const archCurve = new THREE.CatmullRomCurve3(ARCH_CURVE_POINTS);
    const tubSegs = isLowTier ? 18 : 36;
    const radSegs = isLowTier ? 8 : 14;
    const archGeo = new THREE.TubeGeometry(archCurve, tubSegs, 1.08, radSegs, false);

    // Sculpt non-uniform thickness: wide flared buttresses, carved keystone, sedimentary ribs
    const aPos = archGeo.attributes.position;
    const aColors = new Float32Array(aPos.count * 3);
    for (let i = 0; i < aPos.count; i++) {
      const ringIdx = Math.floor(i / (radSegs + 1));
      const u = Math.max(0, Math.min(1, ringIdx / tubSegs));
      archCurve.getPointAt(u, _nfSpinePt);
      const dx = aPos.getX(i) - _nfSpinePt.x;
      const dy = aPos.getY(i) - _nfSpinePt.y;
      const dz = aPos.getZ(i) - _nfSpinePt.z;
      const distFromCenter = Math.abs(u - 0.5) * 2; // 0 at crown, 1 at base
      const ang = Math.atan2(dy, dx);
      const buttress = 0.74 + Math.pow(distFromCenter, 1.55) * 0.96;
      const strataRib =
        1.0 +
        Math.sin(u * 28.0 + ang * 2.0) * 0.1 +
        Math.cos(ang * 6.0 - u * 10.0) * 0.085 +
        fbm2D(u * 7.8 + _nfSpinePt.x * 0.35, ang * 1.45) * 0.16;
      const s = buttress * strataRib;
      const vx = _nfSpinePt.x + dx * s;
      const vy = _nfSpinePt.y + dy * s * (dy > 0 ? 1.08 : 0.92);
      const vz = _nfSpinePt.z + dz * s * 1.18;
      aPos.setXYZ(i, vx, vy, vz);

      // High-contrast mineral crevice-to-sunlit-crest vertex shading
      const crownLight = 0.58 + (1 - distFromCenter) * 0.42 + (dy > 0 ? 0.24 : -0.1);
      const strataShade = 0.88 + Math.sin(vy * 2.4 + u * 9.0) * 0.12;
      const ridgeBoost = Math.max(0, strataRib - 0.98) * 0.85;
      const lum = Math.max(0.42, Math.min(1.0, crownLight * strataShade + ridgeBoost));
      aColors[i * 3] = Math.min(1, lum * 0.92);
      aColors[i * 3 + 1] = Math.min(1, lum * 1.04);
      aColors[i * 3 + 2] = Math.min(1, lum * 1.09);
    }
    archGeo.setAttribute('color', new THREE.BufferAttribute(aColors, 3));
    archGeo.computeVertexNormals();

    const archMat = new THREE.MeshStandardMaterial({
      color: chapterId === 10 ? 0x6ea0b2 : 0x5c8da0,
      vertexColors: true,
      map: coralMap ?? null,
      bumpMap: isLowTier ? null : (coralBumpMap ?? null),
      bumpScale: isLowTier ? 0 : 0.95,
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: envMapIntensity * 1.45,
    });
    if (causticsEnabled && causticTimeUniform && causticStrengthUniform) {
      applyUnderwaterCausticsShader(archMat, {
        timeUniform: causticTimeUniform,
        strengthUniform: causticStrengthUniform,
        chapterId,
        cacheKeyPrefix: 'arch-sculpted',
        instanced: false,
        upwardMin: 0.08,
      });
    }
    const archMesh = new THREE.Mesh(archGeo, archMat);
    archMesh.castShadow = shadowsEnabled && !isSoftwareGl;
    archMesh.receiveShadow = shadowsEnabled;
    archMesh.matrixAutoUpdate = false;
    archMesh.updateMatrix();
    group.add(archMesh);
    disposables.push(archGeo, archMat);

    // Organic terraced basalt buttresses tucked seamlessly into both arch feet
    const collarGeo = new THREE.LatheGeometry(ARCH_COLLAR_PROFILE, isLowTier ? 8 : 13);
    const cPos = collarGeo.attributes.position;
    const cCol = new Float32Array(cPos.count * 3);
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i);
      const cy = cPos.getY(i);
      const cz = cPos.getZ(i);
      const ang = Math.atan2(cz, cx);
      const flute =
        1.0 +
        Math.cos(ang * 5.0 + cy * 0.45) * 0.14 +
        fbm2D(cx * 0.95 + cy * 0.4, cz * 0.95) * 0.16;
      cPos.setXYZ(i, cx * flute, cy, cz * flute * 1.16);
      const h01 = Math.max(0, Math.min(1, (cy + 0.55) / 3.0));
      const lum = 0.48 + h01 * 0.44;
      cCol[i * 3] = Math.min(1, lum * 0.92);
      cCol[i * 3 + 1] = Math.min(1, lum * 1.04);
      cCol[i * 3 + 2] = Math.min(1, lum * 1.09);
    }
    collarGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
    collarGeo.computeVertexNormals();
    const collarInst = new THREE.InstancedMesh(collarGeo, archMat, 2);
    const footLeftY = getChapterFloorHeight(chapterId, -8.1, -7.0) - 0.18;
    const footRightY = getChapterFloorHeight(chapterId, 8.1, -6.8) - 0.18;
    _nfDummy.position.set(-8.12, footLeftY, -7.0);
    _nfDummy.rotation.set(0, 0.35, -0.18);
    _nfDummy.scale.set(1.06, 1.08, 1.04);
    _nfDummy.updateMatrix();
    collarInst.setMatrixAt(0, _nfDummy.matrix);
    _nfDummy.position.set(8.12, footRightY, -6.8);
    _nfDummy.rotation.set(0, -0.42, 0.18);
    _nfDummy.scale.set(1.1, 1.04, 1.02);
    _nfDummy.updateMatrix();
    collarInst.setMatrixAt(1, _nfDummy.matrix);
    collarInst.instanceMatrix.needsUpdate = true;
    collarInst.receiveShadow = shadowsEnabled;
    collarInst.frustumCulled = true;
    collarInst.matrixAutoUpdate = false;
    collarInst.updateMatrix();
    collarInst.computeBoundingSphere();
    group.add(collarInst);
    disposables.push(collarGeo);

    // Clustered ribbed coral rosettes & shelf fans hugging the upper arch crest along curve normals
    const polypCount = isLowTier ? 12 : 24;
    const polypGeo = new THREE.LatheGeometry(ARCH_POLYP_PROFILE, isLowTier ? 7 : 12);
    const pPos = polypGeo.attributes.position;
    const pCol = new Float32Array(pPos.count * 3);
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const py = pPos.getY(i);
      const pz = pPos.getZ(i);
      const ang = Math.atan2(pz, px);
      const scallop = 1.0 + Math.sin(ang * 7.0) * 0.22 + Math.cos(ang * 3.0 + 0.5) * 0.1;
      pPos.setXYZ(i, px * scallop, py + Math.sin(ang * 7.0) * Math.max(0, py) * 0.16, pz * scallop);
      const rNorm = Math.min(1, Math.hypot(px, pz) / 0.42);
      const lum = 0.5 + rNorm * 0.5;
      pCol[i * 3] = lum;
      pCol[i * 3 + 1] = lum;
      pCol[i * 3 + 2] = lum;
    }
    polypGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    polypGeo.computeVertexNormals();

    const polypMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: chapterId === 10 ? '#186e66' : '#0f474d',
      emissiveIntensity: 0.22,
      roughness: 0.76,
      metalness: 0.0,
      envMapIntensity,
    });
    const coralPalette = chapterId === 10 ? ARCH_CORAL_PALETTE_CH10 : ARCH_CORAL_PALETTE_CH1;
    const polypInst = new THREE.InstancedMesh(polypGeo, polypMat, polypCount);
    for (let i = 0; i < polypCount; i++) {
      const baseU = ARCH_CORAL_CLUSTER_U[i % ARCH_CORAL_CLUSTER_U.length];
      const jitterU = ((i >= ARCH_CORAL_CLUSTER_U.length ? 0.018 : 0) * (i % 2 === 0 ? 1 : -1)) + Math.sin(i * 4.3) * 0.008;
      const u = Math.max(0.16, Math.min(0.84, baseU + jitterU));
      archCurve.getPointAt(u, _nfSpinePt);
      archCurve.getTangentAt(u, _nfArchTan);
      // Outward upward normal perpendicular to the arch curve tangent in XY plane
      _nfArchOut.set(-_nfArchTan.y, _nfArchTan.x, 0).normalize();
      if (_nfArchOut.y < 0) _nfArchOut.negate();
      const distFromCenter = Math.abs(u - 0.5) * 2;
      const archRad = 0.74 + Math.pow(distFromCenter, 1.55) * 0.92;
      const sideOffset = (((i * 7) % 5) - 2) * 0.26;
      const embedDist = archRad * (0.72 + (i % 3) * 0.08);
      _nfDummy.position.set(
        _nfSpinePt.x + _nfArchOut.x * embedDist,
        _nfSpinePt.y + _nfArchOut.y * embedDist,
        _nfSpinePt.z + sideOffset,
      );
      _nfArchQuat.setFromUnitVectors(_nfUp, _nfArchOut);
      _nfDummy.quaternion.copy(_nfArchQuat);
      _nfDummy.rotateY(i * 1.65);
      _nfDummy.rotateX(sideOffset * 0.45);
      const isCrown = distFromCenter < 0.22;
      const ps = (isCrown ? 0.42 : 0.34) + ((i * 17) % 100) / 100 * 0.48;
      _nfDummy.scale.set(ps * 1.15, ps * (0.62 + (i % 3) * 0.24), ps);
      _nfDummy.updateMatrix();
      polypInst.setMatrixAt(i, _nfDummy.matrix);
      _nfColor.set(coralPalette[i % coralPalette.length]);
      polypInst.setColorAt(i, _nfColor);
    }
    polypInst.instanceMatrix.needsUpdate = true;
    if (polypInst.instanceColor) polypInst.instanceColor.needsUpdate = true;
    polypInst.frustumCulled = true;
    polypInst.matrixAutoUpdate = false;
    polypInst.updateMatrix();
    polypInst.computeBoundingSphere();
    group.add(polypInst);
    disposables.push(polypGeo, polypMat);
  }

  return { group, disposables };
}
