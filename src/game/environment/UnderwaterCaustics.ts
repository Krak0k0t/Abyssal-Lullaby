import * as THREE from 'three';

export interface UnderwaterCausticOptions {
  timeUniform: { value: number };
  strengthUniform: { value: number };
  chapterId: number;
  cacheKeyPrefix: string;
  instanced?: boolean;
  upwardMin?: number;
  horizFadeDist?: number;
  tintHex?: [number, number, number];
}

export function shouldApplyCaustics(strength: number, isLowTier: boolean): boolean {
  return !isLowTier && strength > 0.001;
}

export function buildCausticProgramKey(
  prefix: string,
  chapterId: number,
  instanced: boolean,
): string {
  return `${prefix}-caustics-v4-ch${chapterId}-${instanced ? 'inst' : 'mesh'}`;
}

const DEFAULT_CAUSTIC_TINT: readonly [number, number, number] = [0.22, 0.82, 0.92];

/**
 * Injects world-space projected dual-layer underwater sun caustics onto any MeshStandardMaterial
 * or MeshPhysicalMaterial via onBeforeCompile. Supports both regular and InstancedMesh shaders.
 */
export function applyUnderwaterCausticsShader(
  material: THREE.MeshStandardMaterial,
  options: UnderwaterCausticOptions,
): void {
  const {
    timeUniform,
    strengthUniform,
    chapterId,
    cacheKeyPrefix,
    instanced = false,
    upwardMin = 0.25,
    horizFadeDist = 24.0,
    tintHex = DEFAULT_CAUSTIC_TINT,
  } = options;

  const programKey = buildCausticProgramKey(cacheKeyPrefix, chapterId, instanced);
  const upStart = upwardMin.toFixed(2);
  const upEnd = (upwardMin + 0.34).toFixed(2);
  const fadeStart = horizFadeDist.toFixed(1);
  const fadeInner = Math.max(6.0, horizFadeDist * 0.5).toFixed(1);
  const tintVecExpr = `vec3(${tintHex[0].toFixed(3)}, ${tintHex[1].toFixed(3)}, ${tintHex[2].toFixed(3)})`;

  const vertexBeginReplacement = `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 cWPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          vec3 cWNorm = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * objectNormal));
        #else
          vec4 cWPos = modelMatrix * vec4(transformed, 1.0);
          vec3 cWNorm = normalize(mat3(modelMatrix) * objectNormal);
        #endif
        vCausticXZ = cWPos.xz;
        float cDepthAtten = clamp(1.0 - max(0.0, 5.0 - cWPos.y) * 0.038, 0.45, 1.0);
        vCausticAtten = smoothstep(${fadeStart}, ${fadeInner}, abs(cWPos.x)) * cDepthAtten;
        vCausticUp = clamp(cWNorm.y, 0.0, 1.0);`;

  const fragEmissiveReplacement = `#include <emissivemap_fragment>
        if (uCausticStrength > 0.001 && vCausticAtten > 0.002) {
          float cMask = smoothstep(${upStart}, ${upEnd}, vCausticUp) * vCausticAtten;
          if (cMask > 0.002) {
            vec2 p1 = vCausticXZ * 0.33;
            vec2 p2 = vec2(p1.x * 0.82 - p1.y * 0.57, p1.x * 0.57 + p1.y * 0.82) * 1.21;
            float a = sin(p1.x * 2.1 + uCausticTime * 0.76 + sin(p1.y * 1.85 - uCausticTime * 0.56));
            float b = cos(p1.y * 2.35 - uCausticTime * 0.65 + cos(p1.x * 1.9 - uCausticTime * 0.48));
            float c = sin(p2.x * 2.65 + uCausticTime * 0.58 - cos(p2.y * 2.25 + uCausticTime * 0.44));
            float ridge1 = 1.0 - smoothstep(0.0, 0.44, abs(a + b * 0.72));
            float ridge2 = 1.0 - smoothstep(0.0, 0.40, abs(c - a * 0.62));
            float cNet = pow(clamp(ridge1 * 0.58 + ridge2 * 0.56, 0.0, 1.0), 2.75);
            vec3 cBase = ${tintVecExpr};
            vec3 cTint = mix(cBase, vec3(0.55, 0.96, 1.0), clamp(ridge2, 0.0, 1.0));
            totalEmissiveRadiance += cTint * cNet * cMask * uCausticStrength;
          }
        }`;

  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) {
      prevCompile.call(material, shader, renderer);
    }
    shader.uniforms.uCausticTime = timeUniform;
    shader.uniforms.uCausticStrength = strengthUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vCausticXZ;
        varying float vCausticAtten;
        varying float vCausticUp;`,
      )
      .replace('#include <begin_vertex>', vertexBeginReplacement);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCausticTime;
        uniform float uCausticStrength;
        varying vec2 vCausticXZ;
        varying float vCausticAtten;
        varying float vCausticUp;`,
      )
      .replace('#include <emissivemap_fragment>', fragEmissiveReplacement);
  };

  material.customProgramCacheKey = () => programKey;
}
