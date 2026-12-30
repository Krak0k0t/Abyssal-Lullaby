import * as THREE from 'three';

export interface SandTextures {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

export interface CoralTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicNoise(u: number, v: number, scale: number): number {
  const x = u * scale;
  const y = v * scale;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const ix0 = ((ix % scale) + scale) % scale;
  const iy0 = ((iy % scale) + scale) % scale;
  const ix1 = (ix0 + 1) % scale;
  const iy1 = (iy0 + 1) % scale;

  const a = hash2(ix0, iy0);
  const b = hash2(ix1, iy0);
  const c = hash2(ix0, iy1);
  const d = hash2(ix1, iy1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

type ProceduralSurface = HTMLCanvasElement | OffscreenCanvas;
type ProceduralCtx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface CachedCanvasTriple {
  c1: ProceduralSurface;
  c2: ProceduralSurface;
  c3?: ProceduralSurface;
}

const _eyeIrisTextureCache = new Map<string, THREE.Texture>();
const _canvasTextureCache = new Map<string, THREE.CanvasTexture>();
const _skinAlbedoSurfaceCache = new Map<string, ProceduralSurface>();
let _cachedContactShadowSurface: ProceduralSurface | null = null;
let _cachedHaloSpriteSurface: ProceduralSurface | null = null;

const _sharedHeightField128 = new Float32Array(128 * 128);
const _eyeWhiteColor = new THREE.Color('#ffffff');
const _eyeBaseColor = new THREE.Color();
const _eyeDerivedColor = new THREE.Color();
const _skinDorsalScratch = new THREE.Color();
const _skinVentralScratch = new THREE.Color();
const _skinBandScratch = new THREE.Color();

function getHeightField128(): Float32Array {
  return _sharedHeightField128;
}

function writeTangentNormalMapFromHeightField(
  nCtx: ProceduralCtx2D,
  size: number,
  heightField: Float32Array,
  strength: number,
): void {
  const normalData = nCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    const rowOffset = y * size;
    const prevOffset = yPrev * size;
    const nextOffset = yNext * size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;
      const dx = (heightField[rowOffset + xPrev] - heightField[rowOffset + xNext]) * strength;
      const dy = (heightField[prevOffset + x] - heightField[nextOffset + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (rowOffset + x) * 4;
      normalData.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      normalData.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      normalData.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normalData.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(normalData, 0, 0);
}

function createProceduralSurface(
  width: number,
  height: number,
): { surface: ProceduralSurface; ctx: ProceduralCtx2D } {
  if (typeof OffscreenCanvas !== 'undefined') {
    const surface = new OffscreenCanvas(width, height);
    const ctx = surface.getContext('2d');
    if (ctx) {
      return { surface, ctx };
    }
  }
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext('2d')!;
  return { surface, ctx };
}

let _cachedSand: CachedCanvasTriple | null = null;
let _cachedCoral: CachedCanvasTriple | null = null;
let _cachedNet: CachedCanvasTriple | null = null;
let _cachedGlowCanvas: ProceduralSurface | null = null;
let _cachedHull: CachedCanvasTriple | null = null;
let _cachedWood: CachedCanvasTriple | null = null;
let _cachedNacre: CachedCanvasTriple | null = null;
let _cachedFishScale: CachedCanvasTriple | null = null;
let _cachedCarapace: CachedCanvasTriple | null = null;
let _cachedOctoSkin: CachedCanvasTriple | null = null;

function wrapRepeatTexture(
  surface: ProceduralSurface,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy: number,
  rx = 1,
  ry = 1,
  clampToEdge = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(
    surface as unknown as HTMLCanvasElement,
  );
  tex.colorSpace = colorSpace;
  tex.wrapS = clampToEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampToEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (rx !== 1 || ry !== 1) tex.repeat.set(rx, ry);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function getOrCreateCachedCanvasTexture(
  cacheKey: string,
  surface: ProceduralSurface,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy: number,
  rx = 1,
  ry = 1,
  clampToEdge = false,
): THREE.CanvasTexture {
  const existing = _canvasTextureCache.get(cacheKey);
  if (existing) {
    if (maxAnisotropy > existing.anisotropy) {
      existing.anisotropy = maxAnisotropy;
      existing.needsUpdate = true;
    }
    return existing;
  }
  const tex = wrapRepeatTexture(surface, colorSpace, maxAnisotropy, rx, ry, clampToEdge);
  _canvasTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Releases all cached procedural CanvasTexture instances and offscreen surfaces.
 */
export function disposeProceduralTextureCache(): void {
  for (const tex of _eyeIrisTextureCache.values()) {
    tex.dispose();
  }
  _eyeIrisTextureCache.clear();
  for (const tex of _canvasTextureCache.values()) {
    tex.dispose();
  }
  _canvasTextureCache.clear();
  _skinAlbedoSurfaceCache.clear();
  _cachedContactShadowSurface = null;
  _cachedHaloSpriteSurface = null;
  _cachedSand = null;
  _cachedCoral = null;
  _cachedNet = null;
  _cachedGlowCanvas = null;
  _cachedHull = null;
  _cachedWood = null;
  _cachedNacre = null;
  _cachedFishScale = null;
  _cachedCarapace = null;
  _cachedOctoSkin = null;
}

/**
 * Generates and caches a radial iris fiber + limbal ring texture via OffscreenCanvas & ImageBitmap
 * so NPC and Hero spawns share cached GPU-ready iris maps without per-spawn rasterization.
 */
export function getCachedEyeIrisTexture(irisColorHex: string): THREE.Texture {
  const key = irisColorHex.toLowerCase();
  const cached = _eyeIrisTextureCache.get(key);
  if (cached) return cached;

  const size = 96;
  const { surface, ctx } = createProceduralSurface(size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;
  _eyeBaseColor.set(irisColorHex);
  const darkHex = `#${_eyeDerivedColor.copy(_eyeBaseColor).multiplyScalar(0.32).getHexString()}`;
  const brightHex = `#${_eyeDerivedColor.copy(_eyeBaseColor).lerp(_eyeWhiteColor, 0.35).getHexString()}`;

  const grad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.5);
  grad.addColorStop(0, brightHex);
  grad.addColorStop(0.55, irisColorHex);
  grad.addColorStop(0.88, darkHex);
  grad.addColorStop(1, '#040a0e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = brightHex;
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r0 = size * (0.14 + (i % 3) * 0.03);
    const r1 = size * (0.41 + (i % 2) * 0.04);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  // Collarette inner shimmer ring & limbal depth highlight
  ctx.strokeStyle = brightHex;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = wrapRepeatTexture(surface, THREE.SRGBColorSpace, 2, 1, 1, true);
  _eyeIrisTextureCache.set(key, tex);
  return tex;
}

export interface SkinAlbedoOptions {
  presetId: string;
  dorsalAccentHex?: string;
  ventralHighlightHex?: string;
  lateralBandHex?: string;
  maxAnisotropy?: number;
}

export function getSkinAlbedoCacheKey(opts: SkinAlbedoOptions): string {
  return [
    opts.presetId,
    (opts.dorsalAccentHex ?? '#8fc4d4').toLowerCase(),
    (opts.ventralHighlightHex ?? '#f4ffff').toLowerCase(),
    (opts.lateralBandHex ?? '#b6fff6').toLowerCase(),
  ].join('|');
}

/**
 * Generates and caches a neutral-high-luminance organic countershaded skinAlbedo map
 * (dorsal countershading, bright ventral sheen, lateral iridescent wave, and fine chromatophore pores)
 * backed by OffscreenCanvas + ImageBitmap so repeated creature spawns reuse cached GPU textures.
 */
export function createSkinAlbedoTexture(opts: SkinAlbedoOptions): THREE.CanvasTexture {
  const maxAniso = opts.maxAnisotropy ?? 4;
  const key = getSkinAlbedoCacheKey(opts);
  const existing = _skinAlbedoSurfaceCache.get(key);
  if (existing) {
    return getOrCreateCachedCanvasTexture(`skin:${key}`, existing, THREE.SRGBColorSpace, maxAniso, 2, 1);
  }

  const size = 128;
  const { surface, ctx } = createProceduralSurface(size, size);
  const imgData = ctx.createImageData(size, size);
  const dorsal = _skinDorsalScratch.set(opts.dorsalAccentHex ?? '#8fc4d4');
  const ventral = _skinVentralScratch.set(opts.ventralHighlightHex ?? '#f4ffff');
  const band = _skinBandScratch.set(opts.lateralBandHex ?? '#b6fff6');

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    // Smooth dorsal-to-ventral gradient + narrow lateral shimmer band around mid-flank
    const ventralMix = Math.pow(Math.sin(v * Math.PI), 0.72);
    const lateralPulse = Math.exp(-Math.pow((v - 0.48) / 0.14, 2));
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const microScale =
        periodicNoise(u * 2.0, v * 2.0, 12) * 0.14 +
        periodicNoise(u * 3.0 + 0.15, v * 3.0 + 0.35, 24) * 0.08;
      const flankBar =
        Math.sin(u * Math.PI * 10 + periodicNoise(u, v, 8) * 1.8) * 0.055 * lateralPulse;
      const pore = hash2(x * 1.13, y * 1.47) > 0.94 ? -0.1 : 0.0;
      const shimmer = Math.max(0.56, Math.min(1.06, 0.78 + microScale + flankBar + pore));

      const rCol =
        (dorsal.r * (1 - ventralMix * 0.78) + ventral.r * (ventralMix * 0.78)) *
          (1 - lateralPulse * 0.32) +
        band.r * (lateralPulse * 0.32);
      const gCol =
        (dorsal.g * (1 - ventralMix * 0.78) + ventral.g * (ventralMix * 0.78)) *
          (1 - lateralPulse * 0.32) +
        band.g * (lateralPulse * 0.32);
      const bCol =
        (dorsal.b * (1 - ventralMix * 0.78) + ventral.b * (ventralMix * 0.78)) *
          (1 - lateralPulse * 0.32) +
        band.b * (lateralPulse * 0.32);

      imgData.data[idx] = Math.min(255, Math.max(96, Math.round(rCol * shimmer * 255)));
      imgData.data[idx + 1] = Math.min(255, Math.max(104, Math.round(gCol * shimmer * 255)));
      imgData.data[idx + 2] = Math.min(255, Math.max(112, Math.round(bCol * shimmer * 255)));
      imgData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  _skinAlbedoSurfaceCache.set(key, surface);
  return getOrCreateCachedCanvasTexture(`skin:${key}`, surface, THREE.SRGBColorSpace, maxAniso, 2, 1);
}

/**
 * OffscreenCanvas + ImageBitmap cached seabed contact shadow disc texture.
 */
export function getCachedContactShadowTexture(): THREE.CanvasTexture {
  if (!_cachedContactShadowSurface) {
    const size = 64;
    const { surface, ctx } = createProceduralSurface(size, size);
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(2, 12, 18, 0.56)');
    grad.addColorStop(0.55, 'rgba(3, 18, 28, 0.24)');
    grad.addColorStop(1, 'rgba(3, 18, 28, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    _cachedContactShadowSurface = surface;
  }
  return getOrCreateCachedCanvasTexture(
    'contact-shadow',
    _cachedContactShadowSurface,
    THREE.SRGBColorSpace,
    1,
    1,
    1,
    true,
  );
}

/**
 * OffscreenCanvas + ImageBitmap cached additive bioluminescent halo glow sprite texture.
 */
export function getCachedHaloSpriteTexture(): THREE.CanvasTexture {
  if (!_cachedHaloSpriteSurface) {
    const size = 128;
    const { surface, ctx } = createProceduralSurface(size, size);
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 54);
    grad.addColorStop(0, 'rgba(32, 255, 244, 0.88)');
    grad.addColorStop(0.24, 'rgba(0, 238, 255, 0.62)');
    grad.addColorStop(0.52, 'rgba(122, 62, 255, 0.28)');
    grad.addColorStop(0.8, 'rgba(30, 125, 240, 0.06)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    _cachedHaloSpriteSurface = surface;
  }
  return getOrCreateCachedCanvasTexture(
    'halo-sprite',
    _cachedHaloSpriteSurface,
    THREE.SRGBColorSpace,
    1,
    1,
    1,
    true,
  );
}

/**
 * Fine-grained deep-sea sand & silt textures (albedo map + tangent-space normalMap)
 * built purely from multi-octave periodic noise + mineral grain (zero sinusoidal rows),
 * tiled finely at (24, 44) so sand grains look crisp and natural. Cached once per session.
 */
export function createSandTextures(maxAnisotropy: number): SandTextures {
  if (_cachedSand) {
    return {
      map: getOrCreateCachedCanvasTexture('sand:map', _cachedSand.c1, THREE.SRGBColorSpace, maxAnisotropy, 24, 44),
      normalMap: getOrCreateCachedCanvasTexture('sand:norm', _cachedSand.c2, THREE.NoColorSpace, maxAnisotropy, 24, 44),
      roughnessMap: _cachedSand.c3
        ? getOrCreateCachedCanvasTexture('sand:rough', _cachedSand.c3, THREE.NoColorSpace, maxAnisotropy, 24, 44)
        : undefined,
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;

      // Multi-octave periodic noise (organic silt pockets + subtle drift, no regular bands)
      const fbm =
        periodicNoise(u, v, 6) * 0.44 +
        periodicNoise(u + 0.37, v + 0.19, 14) * 0.3 +
        periodicNoise(u + 0.11, v + 0.63, 28) * 0.16 +
        periodicNoise(u, v, 56) * 0.1;

      const fineGrain = hash2(x * 0.91, y * 0.91) * 0.22;
      const shellFlecks =
        hash2(x * 1.7 + 13.0, y * 1.7 + 7.0) > 0.982 ? 0.2 : 0.0;
      const h = Math.min(1, fbm * 0.78 + fineGrain + shellFlecks);
      heightField[y * size + x] = h;

      // Uniform dark blue-green deep-sea sand/silt palette
      imgData.data[idx] = Math.round(20 + h * 26);
      imgData.data[idx + 1] = Math.round(44 + h * 34);
      imgData.data[idx + 2] = Math.round(52 + h * 32);
      imgData.data[idx + 3] = 255;

      // Wet silt troughs are glossier (0.44) while raised sand crests/shell flecks stay crisp matte (0.94)
      const rVal = Math.round((0.44 + h * 0.5) * 255);
      roughData.data[idx] = rVal;
      roughData.data[idx + 1] = rVal;
      roughData.data[idx + 2] = rVal;
      roughData.data[idx + 3] = 255;
    }
  }

  // Convert heightfield into a seamless tangent-space Normal Map
  writeTangentNormalMapFromHeightField(nCtx, size, heightField, 2.6);

  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);

  _cachedSand = { c1: colorCanvas, c2: normalCanvas, c3: roughCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('sand:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy, 24, 44),
    normalMap: getOrCreateCachedCanvasTexture('sand:norm', normalCanvas, THREE.NoColorSpace, maxAnisotropy, 24, 44),
    roughnessMap: getOrCreateCachedCanvasTexture('sand:rough', roughCanvas, THREE.NoColorSpace, maxAnisotropy, 24, 44),
  };
}

export interface TrawlerNetTextures {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Natural porous limestone & coral micro-texture (organic stony cavities, zero plastic smoothness).
 */
export function createCoralTextures(maxAnisotropy: number): CoralTextures {
  if (_cachedCoral) {
    return {
      map: getOrCreateCachedCanvasTexture('coral:map', _cachedCoral.c1, THREE.SRGBColorSpace, maxAnisotropy, 2, 2),
      bumpMap: getOrCreateCachedCanvasTexture('coral:bump', _cachedCoral.c2, THREE.NoColorSpace, maxAnisotropy, 2, 2),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: bumpCanvas, ctx: bCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const bumpData = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;

      const ridges =
        periodicNoise(u, v, 10) * 0.48 +
        periodicNoise(u, v, 24) * 0.32 +
        periodicNoise(u, v, 48) * 0.2;
      // Stony coral pores / pitted limestone cavities with sharper mineral relief
      const poreCell = periodicNoise(u + 0.17, v + 0.31, 36);
      const pore = poreCell < 0.34 ? (0.34 - poreCell) * 2.35 : 0;
      const fine = hash2(x, y) * 0.18;
      const val = Math.min(1, Math.max(0, ridges * 0.88 + fine - pore * 0.78));

      const shade = Math.round(118 + val * 116);
      imgData.data[idx] = shade;
      imgData.data[idx + 1] = Math.round(shade * 0.94);
      imgData.data[idx + 2] = Math.min(255, shade + 8);
      imgData.data[idx + 3] = 255;

      const bVal = Math.round(Math.min(1, Math.max(0, (val - 0.12) * 1.2)) * 255);
      bumpData.data[idx] = bVal;
      bumpData.data[idx + 1] = bVal;
      bumpData.data[idx + 2] = bVal;
      bumpData.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  bCtx.putImageData(bumpData, 0, 0);

  _cachedCoral = { c1: colorCanvas, c2: bumpCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('coral:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy, 2, 2),
    bumpMap: getOrCreateCachedCanvasTexture('coral:bump', bumpCanvas, THREE.NoColorSpace, maxAnisotropy, 2, 2),
  };
}

/**
 * Generates weathered wet hemp/nylon fishing net textures: color map, crisp AlphaMap, and knot BumpMap.
 */
export function createTrawlerNetTexture(maxAnisotropy: number): TrawlerNetTextures {
  if (_cachedNet && _cachedNet.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('net:map', _cachedNet.c1, THREE.SRGBColorSpace, maxAnisotropy),
      alphaMap: getOrCreateCachedCanvasTexture('net:alpha', _cachedNet.c2, THREE.NoColorSpace, maxAnisotropy),
      bumpMap: getOrCreateCachedCanvasTexture('net:bump', _cachedNet.c3, THREE.NoColorSpace, maxAnisotropy),
    };
  }
  const size = 128;

  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: alphaCanvas, ctx: aCtx } = createProceduralSurface(size, size);
  const { surface: bumpCanvas, ctx: bCtx } = createProceduralSurface(size, size);

  // Solid rope color background avoids edge-bleed halos where alpha transitions to 0
  ctx.fillStyle = '#384147';
  ctx.fillRect(0, 0, size, size);

  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#000000';
  bCtx.fillRect(0, 0, size, size);

  const step = 16;
  ctx.lineCap = 'round';
  aCtx.lineCap = 'round';
  bCtx.lineCap = 'round';

  for (let i = -size; i <= size * 2; i += step) {
    // 1. Alpha mask (solid white where rope fibers sit, black in open water holes)
    aCtx.strokeStyle = '#ffffff';
    aCtx.lineWidth = 2.2;
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + size, size);
    aCtx.moveTo(i, size);
    aCtx.lineTo(i + size, 0);
    aCtx.stroke();

    // 2. Bump height (rounded rope ridge + braided twist dashes)
    bCtx.strokeStyle = '#999999';
    bCtx.lineWidth = 2.4;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + size, size);
    bCtx.moveTo(i, size);
    bCtx.lineTo(i + size, 0);
    bCtx.stroke();

    bCtx.save();
    bCtx.setLineDash([4, 3]);
    bCtx.strokeStyle = '#ffffff';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + size, size);
    bCtx.moveTo(i, size);
    bCtx.lineTo(i + size, 0);
    bCtx.stroke();
    bCtx.restore();

    // 3. Rope color (wet dark olive-grey outer shade + lighter twisted strands)
    ctx.strokeStyle = '#252c31';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();

    ctx.strokeStyle = '#535e63';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#7b878c';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + size + 0.5, size);
    ctx.moveTo(i - 0.5, size);
    ctx.lineTo(i + size - 0.5, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Frayed loose micro-fibers sticking slightly out of the ropes (single batched readback!)
  const alphaPixels = aCtx.getImageData(0, 0, size, size).data;
  for (let n = 0; n < 120; n++) {
    const px = hash2(n, 3.1) * size;
    const py = hash2(n, 9.7) * size;
    const ang = hash2(n, 17.3) * Math.PI * 2;
    const gx = Math.max(0, Math.min(size - 1, Math.round(px)));
    const gy = Math.max(0, Math.min(size - 1, Math.round(py)));
    const alphaPixel = alphaPixels[(gy * size + gx) * 4];
    if (alphaPixel > 120) {
      ctx.strokeStyle = 'rgba(110, 118, 120, 0.65)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(ang) * 4, py + Math.sin(ang) * 4);
      ctx.stroke();

      aCtx.strokeStyle = 'rgba(200, 200, 200, 0.8)';
      aCtx.lineWidth = 0.8;
      aCtx.beginPath();
      aCtx.moveTo(px, py);
      aCtx.lineTo(px + Math.cos(ang) * 4, py + Math.sin(ang) * 4);
      aCtx.stroke();
    }
  }

  // Thick tied knots at every diamond intersection
  for (let y = 0; y <= size; y += step / 2) {
    for (let x = 0; x <= size; x += step / 2) {
      if ((Math.round(x / (step / 2)) + Math.round(y / (step / 2))) % 2 === 0) {
        aCtx.fillStyle = '#ffffff';
        aCtx.beginPath();
        aCtx.arc(x, y, 2.5, 0, Math.PI * 2);
        aCtx.fill();

        bCtx.fillStyle = '#ffffff';
        bCtx.beginPath();
        bCtx.arc(x, y, 2.5, 0, Math.PI * 2);
        bCtx.fill();

        ctx.fillStyle = '#20262b';
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#6c777c';
        ctx.beginPath();
        ctx.arc(x - 0.7, y - 0.7, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _cachedNet = { c1: colorCanvas, c2: alphaCanvas, c3: bumpCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('net:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy),
    alphaMap: getOrCreateCachedCanvasTexture('net:alpha', alphaCanvas, THREE.NoColorSpace, maxAnisotropy),
    bumpMap: getOrCreateCachedCanvasTexture('net:bump', bumpCanvas, THREE.NoColorSpace, maxAnisotropy),
  };
}

export function createParticleGlowTexture(): THREE.CanvasTexture {
  if (!_cachedGlowCanvas) {
    const size = 64;
    const { surface, ctx } = createProceduralSurface(size, size);
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(180, 255, 245, 0.65)');
    grad.addColorStop(1, 'rgba(38, 232, 212, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    _cachedGlowCanvas = surface;
  }
  return getOrCreateCachedCanvasTexture(
    'particle-glow',
    _cachedGlowCanvas,
    THREE.SRGBColorSpace,
    1,
    1,
    1,
    true,
  );
}

export interface PBRSurfaceTextures {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates weathered sunken-ship naval steel textures: oxidized blue-slate plates,
 * rust corrosion streaks, salt patina, riveted panel seams, normalMap, and roughnessMap.
 */
export function createRustedHullTextures(maxAnisotropy: number): PBRSurfaceTextures {
  if (_cachedHull && _cachedHull.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('hull:map', _cachedHull.c1, THREE.SRGBColorSpace, maxAnisotropy, 3, 3),
      normalMap: getOrCreateCachedCanvasTexture('hull:norm', _cachedHull.c2, THREE.NoColorSpace, maxAnisotropy, 3, 3),
      roughnessMap: getOrCreateCachedCanvasTexture('hull:rough', _cachedHull.c3, THREE.NoColorSpace, maxAnisotropy, 3, 3),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;

      const baseNoise =
        periodicNoise(u, v, 8) * 0.45 +
        periodicNoise(u + 0.21, v + 0.43, 18) * 0.35 +
        periodicNoise(u, v, 40) * 0.2;
      const rustMask = Math.max(
        0,
        Math.min(
          1,
          (periodicNoise(u * 1.1, v * 0.55, 6) * 0.65 +
            periodicNoise(u, v * 0.4, 16) * 0.35 -
            0.44) *
            2.4,
        ),
      );

      // Panel grid seams + vertical corrosion drips
      const seamX = x % 64 < 2 || x % 64 > 62 ? 1 : 0;
      const seamY = y % 64 < 2 || y % 64 > 62 ? 1 : 0;
      const seam = Math.max(seamX, seamY);

      // Rivet bumps near panel borders
      const localX = x % 64;
      const localY = y % 64;
      const nearBorder =
        ((localX === 6 || localX === 58) && localY % 12 < 3) ||
        ((localY === 6 || localY === 58) && localX % 12 < 3);
      const rivet = nearBorder ? 0.25 : 0;

      const microScratch = hash2(x * 0.73, y * 1.41) * 0.08;
      const h = Math.max(
        0,
        Math.min(1, 0.52 + baseNoise * 0.25 - seam * 0.38 + rivet + rustMask * 0.14 + microScratch),
      );
      heightField[y * size + x] = h;

      // Blend weathered naval slate-steel (#385263) with warm oxidized rust (#9e5638)
      const steelR = 54 + baseNoise * 26;
      const steelG = 78 + baseNoise * 30;
      const steelB = 94 + baseNoise * 34;

      const rustR = 148 + baseNoise * 46;
      const rustG = 82 + baseNoise * 28;
      const rustB = 54 + baseNoise * 20;

      const r = steelR * (1 - rustMask) + rustR * rustMask - seam * 18 + rivet * 38;
      const g = steelG * (1 - rustMask) + rustG * rustMask - seam * 20 + rivet * 34;
      const b = steelB * (1 - rustMask) + rustB * rustMask - seam * 22 + rivet * 30;

      imgData.data[idx] = Math.max(12, Math.min(255, Math.round(r)));
      imgData.data[idx + 1] = Math.max(14, Math.min(255, Math.round(g)));
      imgData.data[idx + 2] = Math.max(16, Math.min(255, Math.round(b)));
      imgData.data[idx + 3] = 255;

      // Roughness: polished wet steel is ~0.36, flaky rust is ~0.92
      const roughVal = Math.max(
        0.3,
        Math.min(0.95, 0.44 + rustMask * 0.44 + seam * 0.2 - rivet * 0.16 + microScratch),
      );
      const roughByte = Math.round(roughVal * 255);
      roughData.data[idx] = roughByte;
      roughData.data[idx + 1] = roughByte;
      roughData.data[idx + 2] = roughByte;
      roughData.data[idx + 3] = 255;
    }
  }

  writeTangentNormalMapFromHeightField(nCtx, size, heightField, 3.6);

  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);

  _cachedHull = { c1: colorCanvas, c2: normalCanvas, c3: roughCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('hull:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy, 3, 3),
    normalMap: getOrCreateCachedCanvasTexture('hull:norm', normalCanvas, THREE.NoColorSpace, maxAnisotropy, 3, 3),
    roughnessMap: getOrCreateCachedCanvasTexture('hull:rough', roughCanvas, THREE.NoColorSpace, maxAnisotropy, 3, 3),
  };
}

/**
 * Generates waterlogged ship-crate timber textures with fibrous wood grain,
 * dark salt stains, plank gaps, normalMap, and roughnessMap.
 */
export function createWeatheredWoodTextures(maxAnisotropy: number): PBRSurfaceTextures {
  if (_cachedWood && _cachedWood.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('wood:map', _cachedWood.c1, THREE.SRGBColorSpace, maxAnisotropy),
      normalMap: getOrCreateCachedCanvasTexture('wood:norm', _cachedWood.c2, THREE.NoColorSpace, maxAnisotropy),
      roughnessMap: getOrCreateCachedCanvasTexture('wood:rough', _cachedWood.c3, THREE.NoColorSpace, maxAnisotropy),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;

      const grain =
        periodicNoise(u * 0.25, v * 3.5, 12) * 0.55 +
        periodicNoise(u * 0.5, v * 7.0, 24) * 0.3 +
        hash2(x, y) * 0.15;
      const algae = Math.max(0, periodicNoise(u, v, 6) - 0.55) * 1.6;
      const plankGap = y % 32 < 2 ? 1 : 0;

      const h = Math.max(0, Math.min(1, grain * 0.85 - plankGap * 0.5));
      heightField[y * size + x] = h;

      const r = 92 + grain * 48 - plankGap * 32 - algae * 20;
      const g = 74 + grain * 38 - plankGap * 26 + algae * 18;
      const b = 56 + grain * 28 - plankGap * 20 + algae * 12;

      imgData.data[idx] = Math.max(10, Math.min(255, Math.round(r)));
      imgData.data[idx + 1] = Math.max(10, Math.min(255, Math.round(g)));
      imgData.data[idx + 2] = Math.max(10, Math.min(255, Math.round(b)));
      imgData.data[idx + 3] = 255;

      const roughByte = Math.round(Math.max(0.55, Math.min(0.95, 0.72 + (1 - grain) * 0.22)) * 255);
      roughData.data[idx] = roughByte;
      roughData.data[idx + 1] = roughByte;
      roughData.data[idx + 2] = roughByte;
      roughData.data[idx + 3] = 255;
    }
  }

  writeTangentNormalMapFromHeightField(nCtx, size, heightField, 2.8);

  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);

  _cachedWood = { c1: colorCanvas, c2: normalCanvas, c3: roughCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('wood:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy),
    normalMap: getOrCreateCachedCanvasTexture('wood:norm', normalCanvas, THREE.NoColorSpace, maxAnisotropy),
    roughnessMap: getOrCreateCachedCanvasTexture('wood:rough', roughCanvas, THREE.NoColorSpace, maxAnisotropy),
  };
}

/**
 * Generates fluted clam-shell nacre textures for pearl pickups & seabed shells.
 */
export function createNacreTextures(maxAnisotropy: number): SandTextures {
  if (_cachedNacre) {
    return {
      map: getOrCreateCachedCanvasTexture('nacre:map', _cachedNacre.c1, THREE.SRGBColorSpace, maxAnisotropy),
      normalMap: getOrCreateCachedCanvasTexture('nacre:norm', _cachedNacre.c2, THREE.NoColorSpace, maxAnisotropy),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const ridge = 0.5 + 0.5 * Math.sin(u * Math.PI * 16);
      const ring = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + periodicNoise(u, v, 8) * 1.4);
      const h = ridge * 0.65 + ring * 0.25 + hash2(x, y) * 0.1;
      heightField[y * size + x] = h;

      imgData.data[idx] = Math.round(92 + h * 58);
      imgData.data[idx + 1] = Math.round(104 + h * 62);
      imgData.data[idx + 2] = Math.round(118 + h * 64);
      imgData.data[idx + 3] = 255;
    }
  }

  writeTangentNormalMapFromHeightField(nCtx, size, heightField, 2.4);

  ctx.putImageData(imgData, 0, 0);
  _cachedNacre = { c1: colorCanvas, c2: normalCanvas };

  return {
    map: getOrCreateCachedCanvasTexture('nacre:map', colorCanvas, THREE.SRGBColorSpace, maxAnisotropy),
    normalMap: getOrCreateCachedCanvasTexture('nacre:norm', normalCanvas, THREE.NoColorSpace, maxAnisotropy),
  };
}

function buildNormalAndWrapTriple(
  keyPrefix: string,
  size: number,
  colorCanvas: ProceduralSurface,
  normalCanvas: ProceduralSurface,
  roughCanvas: ProceduralSurface,
  heightField: Float32Array,
  strength: number,
  nCtx: ProceduralCtx2D,
  maxAnisotropy: number,
  rx: number,
  ry: number,
): { triple: CachedCanvasTriple; pbr: PBRSurfaceTextures } {
  writeTangentNormalMapFromHeightField(nCtx, size, heightField, strength);
  const triple: CachedCanvasTriple = { c1: colorCanvas, c2: normalCanvas, c3: roughCanvas };
  return {
    triple,
    pbr: {
      map: getOrCreateCachedCanvasTexture(`${keyPrefix}:map`, colorCanvas, THREE.SRGBColorSpace, maxAnisotropy, rx, ry),
      normalMap: getOrCreateCachedCanvasTexture(`${keyPrefix}:norm`, normalCanvas, THREE.NoColorSpace, maxAnisotropy, rx, ry),
      roughnessMap: getOrCreateCachedCanvasTexture(`${keyPrefix}:rough`, roughCanvas, THREE.NoColorSpace, maxAnisotropy, rx, ry),
    },
  };
}

/**
 * Overlapping diamond fish-scale micro-texture (128x128 OffscreenCanvas/ImageBitmap cached)
 * with tangent normal & wet mucus roughness.
 */
export function createFishScaleTextures(maxAnisotropy = 4): PBRSurfaceTextures {
  if (_cachedFishScale && _cachedFishScale.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('fish-scale:map', _cachedFishScale.c1, THREE.SRGBColorSpace, maxAnisotropy, 5, 3),
      normalMap: getOrCreateCachedCanvasTexture('fish-scale:norm', _cachedFishScale.c2, THREE.NoColorSpace, maxAnisotropy, 5, 3),
      roughnessMap: getOrCreateCachedCanvasTexture('fish-scale:rough', _cachedFishScale.c3, THREE.NoColorSpace, maxAnisotropy, 5, 3),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  const cols = 10;
  const rows = 10;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const row = Math.floor(v * rows);
      const uStagger = (u * cols + (row % 2) * 0.5) % 1;
      const vLocal = (v * rows) % 1;
      const d = Math.hypot(uStagger - 0.5, vLocal - 0.55);
      const dome = Math.max(0, 1 - d * 1.65);
      const rim = d > 0.42 && d < 0.58 ? 0.14 : 0;
      const shimmer = periodicNoise(u, v, 14) * 0.14 + hash2(x, y) * 0.05;
      const h = Math.min(1, dome * 0.72 + shimmer - rim);
      heightField[y * size + x] = h;

      // Neutral-bright multiply tint so base material color shines cleanly with micro-scale contrast
      const tone = Math.round(192 + h * 62);
      imgData.data[idx] = Math.min(255, tone - 6);
      imgData.data[idx + 1] = Math.min(255, tone + 4);
      imgData.data[idx + 2] = Math.min(255, tone + 8);
      imgData.data[idx + 3] = 255;

      const rByte = Math.round((0.18 + (1 - dome) * 0.24) * 255);
      roughData.data[idx] = rByte;
      roughData.data[idx + 1] = rByte;
      roughData.data[idx + 2] = rByte;
      roughData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  const built = buildNormalAndWrapTriple(
    'fish-scale',
    size,
    colorCanvas,
    normalCanvas,
    roughCanvas,
    heightField,
    2.4,
    nCtx,
    maxAnisotropy,
    5,
    3,
  );
  _cachedFishScale = built.triple;
  return built.pbr;
}

/**
 * Mottled crustacean/turtle carapace chitin & scute micro-texture (128x128 cached).
 */
export function createCarapaceTextures(maxAnisotropy = 4): PBRSurfaceTextures {
  if (_cachedCarapace && _cachedCarapace.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('carapace:map', _cachedCarapace.c1, THREE.SRGBColorSpace, maxAnisotropy, 2, 2),
      normalMap: getOrCreateCachedCanvasTexture('carapace:norm', _cachedCarapace.c2, THREE.NoColorSpace, maxAnisotropy, 2, 2),
      roughnessMap: getOrCreateCachedCanvasTexture('carapace:rough', _cachedCarapace.c3, THREE.NoColorSpace, maxAnisotropy, 2, 2),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const plates = periodicNoise(u, v, 6) * 0.52 + periodicNoise(u + 0.3, v + 0.1, 16) * 0.32;
      const speckle = hash2(x * 1.3, y * 0.9) > 0.9 ? 0.2 : 0;
      const groove = periodicNoise(u, v, 10) < 0.28 ? 0.24 : 0;
      const h = Math.max(0, Math.min(1, plates + speckle - groove));
      heightField[y * size + x] = h;

      const tone = Math.round(175 + h * 76);
      imgData.data[idx] = Math.min(255, tone + 6);
      imgData.data[idx + 1] = Math.min(255, tone);
      imgData.data[idx + 2] = Math.max(0, tone - 10);
      imgData.data[idx + 3] = 255;

      const rByte = Math.round((0.28 + (1 - h) * 0.42) * 255);
      roughData.data[idx] = rByte;
      roughData.data[idx + 1] = rByte;
      roughData.data[idx + 2] = rByte;
      roughData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  const built = buildNormalAndWrapTriple(
    'carapace',
    size,
    colorCanvas,
    normalCanvas,
    roughCanvas,
    heightField,
    2.6,
    nCtx,
    maxAnisotropy,
    2,
    2,
  );
  _cachedCarapace = built.triple;
  return built.pbr;
}

/**
 * Mottled cephalopod chromatophore skin micro-texture (128x128 OffscreenCanvas/ImageBitmap cached)
 * for Boris & Squid rigs.
 */
export function createOctopusSkinTextures(maxAnisotropy = 4): PBRSurfaceTextures {
  if (_cachedOctoSkin && _cachedOctoSkin.c3) {
    return {
      map: getOrCreateCachedCanvasTexture('octo-skin:map', _cachedOctoSkin.c1, THREE.SRGBColorSpace, maxAnisotropy, 3, 3),
      normalMap: getOrCreateCachedCanvasTexture('octo-skin:norm', _cachedOctoSkin.c2, THREE.NoColorSpace, maxAnisotropy, 3, 3),
      roughnessMap: getOrCreateCachedCanvasTexture('octo-skin:rough', _cachedOctoSkin.c3, THREE.NoColorSpace, maxAnisotropy, 3, 3),
    };
  }
  const size = 128;
  const { surface: colorCanvas, ctx } = createProceduralSurface(size, size);
  const { surface: normalCanvas, ctx: nCtx } = createProceduralSurface(size, size);
  const { surface: roughCanvas, ctx: rCtx } = createProceduralSurface(size, size);

  const imgData = ctx.createImageData(size, size);
  const roughData = rCtx.createImageData(size, size);
  const heightField = getHeightField128();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const papillae =
        periodicNoise(u, v, 10) * 0.45 +
        periodicNoise(u + 0.25, v + 0.4, 24) * 0.35 +
        hash2(x, y) * 0.12;
      const spot = periodicNoise(u + 0.5, v + 0.2, 18) > 0.66 ? 0.16 : 0;
      const h = Math.min(1, papillae + spot);
      heightField[y * size + x] = h;

      const tone = Math.round(186 + h * 65 - spot * 52);
      imgData.data[idx] = Math.min(255, tone + 10);
      imgData.data[idx + 1] = Math.max(0, tone - 8);
      imgData.data[idx + 2] = Math.min(255, tone + 4);
      imgData.data[idx + 3] = 255;

      const rByte = Math.round((0.2 + (1 - h) * 0.22) * 255);
      roughData.data[idx] = rByte;
      roughData.data[idx + 1] = rByte;
      roughData.data[idx + 2] = rByte;
      roughData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  const built = buildNormalAndWrapTriple(
    'octo-skin',
    size,
    colorCanvas,
    normalCanvas,
    roughCanvas,
    heightField,
    2.2,
    nCtx,
    maxAnisotropy,
    3,
    3,
  );
  _cachedOctoSkin = built.triple;
  return built.pbr;
}

/**
 * Builds a procedural miniature underwater light dome for PMREMGenerator so metallic brass,
 * wet fish scales, glass octopus tissues, and pearls reflect rich aquatic cyan zeniths,
 * warm lantern accents, and deep abyssal ocean gradients instead of generic white studio cards.
 */
export function createUnderwaterEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#041c2c');

  // Sun-filtered turquoise-cyan surface skylight disc overhead
  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: '#74ecff', side: THREE.DoubleSide }),
  );
  skyPanel.position.set(0, 8, 0);
  skyPanel.rotation.x = Math.PI / 2;
  envScene.add(skyPanel);

  // Secondary caustic bounce ring
  const sideCyan = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 5),
    new THREE.MeshBasicMaterial({ color: '#1d84a6', side: THREE.DoubleSide }),
  );
  sideCyan.position.set(-9, 2, -4);
  sideCyan.lookAt(0, 0, 0);
  envScene.add(sideCyan);

  // Warm bioluminescent / galley lantern reflection accent
  const warmAccent = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 4),
    new THREE.MeshBasicMaterial({ color: '#ffbe66', side: THREE.DoubleSide }),
  );
  warmAccent.position.set(9, 0.5, 4);
  warmAccent.lookAt(0, 0, 0);
  envScene.add(warmAccent);

  // Dark abyssal seabed bounce
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: '#061a24', side: THREE.DoubleSide }),
  );
  floorBounce.position.set(0, -8, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  return envScene;
}

/**
 * Returns discrete procedural texture synthesis steps so startup can yield
 * between batches and update the loading bar cleanly without freezing frames.
 */
export function getProceduralTextureWarmupSteps(maxAnisotropy = 4): Array<() => void> {
  return [
    () => {
      createSandTextures(maxAnisotropy);
      getCachedContactShadowTexture();
      getCachedHaloSpriteTexture();
      createParticleGlowTexture();
    },
    () => {
      createCoralTextures(maxAnisotropy);
      createNacreTextures(maxAnisotropy);
      createRustedHullTextures(maxAnisotropy);
      createWeatheredWoodTextures(maxAnisotropy);
      createTrawlerNetTexture(maxAnisotropy);
    },
    () => {
      createFishScaleTextures(maxAnisotropy);
      createCarapaceTextures(maxAnisotropy);
      createOctopusSkinTextures(maxAnisotropy);
      createSkinAlbedoTexture({ presetId: 'hero_mama', maxAnisotropy });
      createSkinAlbedoTexture({
        presetId: 'queen_angler',
        dorsalAccentHex: '#7d63a8',
        ventralHighlightHex: '#d8f4f8',
        lateralBandHex: '#7efcf2',
        maxAnisotropy,
      });
      createSkinAlbedoTexture({
        presetId: 'pafnutiy_puffer',
        dorsalAccentHex: '#c8ab72',
        ventralHighlightHex: '#fff5d9',
        lateralBandHex: '#ffe399',
        maxAnisotropy,
      });
      createSkinAlbedoTexture({
        presetId: 'kesha_parrot',
        dorsalAccentHex: '#78d4cc',
        ventralHighlightHex: '#e6fffb',
        lateralBandHex: '#ffb0bf',
        maxAnisotropy,
      });
      createSkinAlbedoTexture({
        presetId: 'baby_hatchling',
        dorsalAccentHex: '#9af5ec',
        ventralHighlightHex: '#ffffff',
        lateralBandHex: '#c6fffb',
        maxAnisotropy,
      });
    },
    () => {
      getCachedEyeIrisTexture('#3bf7e6');
      getCachedEyeIrisTexture('#ff8a6b');
      getCachedEyeIrisTexture('#ffe070');
      getCachedEyeIrisTexture('#ff4f28');
      getCachedEyeIrisTexture('#7efcf2');
    },
  ];
}

/**
 * Pre-warms procedural OffscreenCanvas texture caches synchronously when needed.
 */
export function warmProceduralTextureCache(
  maxAnisotropy = 4,
  onStep?: (completed: number, total: number) => void,
): void {
  const steps = getProceduralTextureWarmupSteps(maxAnisotropy);
  const total = steps.length;
  for (let i = 0; i < total; i++) {
    steps[i]();
    onStep?.(i + 1, total);
  }
}


