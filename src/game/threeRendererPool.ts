import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initKTX2Support } from './gltfAssets';

export interface SharedThreeRendererEntry {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  hasParallelShaderCompile: boolean;
  composer: EffectComposer | null;
  renderPass: RenderPass | null;
  bloomPass: UnrealBloomPass | null;
  opticalPass: ShaderPass | null;
  envMapRT: THREE.WebGLRenderTarget | null;
  shadersCompiled: boolean;
  inUse: boolean;
  mountCount: number;
  lastWidth: number;
  lastHeight: number;
}

export interface AcquireThreeRendererOptions {
  width?: number;
  height?: number;
  scene?: THREE.Scene;
  camera?: THREE.Camera;
  envFactory?: () => THREE.Scene;
  createRenderer?: (isSoftwareGl: boolean) => THREE.WebGLRenderer;
}

let cachedSoftwareWebGL: boolean | null = null;
let sharedPoolEntry: SharedThreeRendererEntry | null = null;

/**
 * Probes WebGL GPU capabilities ONCE and caches the result at module scope so
 * screen transitions never allocate throwaway WebGL contexts repeatedly.
 */
export function detectSoftwareWebGL(
  createCanvas: () => HTMLCanvasElement | null = () =>
    typeof document !== 'undefined' ? document.createElement('canvas') : null,
): boolean {
  if (cachedSoftwareWebGL !== null) {
    return cachedSoftwareWebGL;
  }
  const probe = createCanvas();
  if (!probe) {
    cachedSoftwareWebGL = true;
    return cachedSoftwareWebGL;
  }
  try {
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) {
      cachedSoftwareWebGL = true;
      return cachedSoftwareWebGL;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = true;
    return cachedSoftwareWebGL;
  }
}

export function resetSoftwareWebGLCacheForTests(): void {
  cachedSoftwareWebGL = null;
}

function createOpticalShaderPass(): ShaderPass {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uDepth01: { value: 0.0 },
      uTime: { value: 0.0 },
      uThermal01: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uDepth01;
      uniform float uTime;
      uniform float uThermal01;
      varying vec2 vUv;
      void main() {
        vec2 centered = vUv - 0.5;
        float distSq = dot(centered, centered);
        vec2 baseUv = vUv;
        if (uThermal01 > 0.001) {
          vec2 thermalShift = vec2(
            sin(vUv.y * 28.0 + uTime * 3.4),
            cos(vUv.x * 22.0 + uTime * 2.7)
          ) * (0.0014 * uThermal01);
          baseUv = clamp(vUv + thermalShift, 0.002, 0.998);
        }
        vec2 shift = centered * distSq * 0.0042;
        float r = texture2D(tDiffuse, baseUv + shift).r;
        float g = texture2D(tDiffuse, baseUv).g;
        float b = texture2D(tDiffuse, baseUv - shift).b;
        vec3 col = vec3(r, g, b);
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);
        if (uThermal01 > 0.001) {
          col = mix(col, col * vec3(1.06, 0.98, 0.90), uThermal01 * 0.25);
        }
        vec3 depthTint = mix(vec3(0.95, 1.03, 1.04), vec3(0.86, 0.99, 1.06), uDepth01);
        col *= depthTint;
        float vig = smoothstep(0.96, 0.24, distSq * 1.42);
        col *= mix(0.68, 1.0, vig);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Acquires or reuses the shared WebGLRenderer, EffectComposer, PMREM cubemap, and
 * one-time shader-compiled state across Battle <-> Main Menu transitions.
 */
export function acquireThreeRenderer(
  options: AcquireThreeRendererOptions = {},
): SharedThreeRendererEntry {
  const rawW = options.width;
  const rawH = options.height;
  const width = Math.max(320, Math.round(rawW !== undefined && Number.isFinite(rawW) ? rawW : 1280));
  const height = Math.max(240, Math.round(rawH !== undefined && Number.isFinite(rawH) ? rawH : 720));

  if (sharedPoolEntry) {
    const entry = sharedPoolEntry;
    entry.inUse = true;
    entry.mountCount += 1;

    if (entry.renderPass) {
      if (options.scene) entry.renderPass.scene = options.scene;
      if (options.camera) entry.renderPass.camera = options.camera;
    }
    if (entry.lastWidth !== width || entry.lastHeight !== height) {
      entry.lastWidth = width;
      entry.lastHeight = height;
      entry.renderer.setSize(width, height);
      if (entry.composer) {
        entry.composer.setSize(width, height);
      }
      if (entry.bloomPass) {
        entry.bloomPass.resolution.set(
          Math.max(160, Math.floor(width * 0.5)),
          Math.max(120, Math.floor(height * 0.5)),
        );
      }
    }
    return entry;
  }

  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = options.createRenderer
    ? options.createRenderer(isSoftwareGl)
    : new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });

  const glCtx = renderer.getContext?.();
  const hasParallelShaderCompile = !!glCtx?.getExtension?.('KHR_parallel_shader_compile');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const initDprCap = hasParallelShaderCompile ? 2 : 1.25;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(dpr, initDprCap));
  renderer.setSize(width, height);
  if (renderer.shadowMap) {
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
  }

  try {
    initKTX2Support(renderer);
  } catch {
    // Headless unit tests without full GL capabilities can skip KTX2 probe
  }

  let composer: EffectComposer | null = null;
  let renderPass: RenderPass | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let opticalPass: ShaderPass | null = null;

  if (!isSoftwareGl && hasParallelShaderCompile && !options.createRenderer) {
    composer = new EffectComposer(renderer);
    const placeholderScene = options.scene ?? new THREE.Scene();
    const placeholderCamera =
      options.camera ?? new THREE.PerspectiveCamera(58, width / height, 0.2, 140);
    renderPass = new RenderPass(placeholderScene, placeholderCamera);
    composer.addPass(renderPass);

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(160, Math.floor(width * 0.5)),
        Math.max(120, Math.floor(height * 0.5)),
      ),
      0.42,
      0.48,
      0.83,
    );
    composer.addPass(bloomPass);

    opticalPass = createOpticalShaderPass();
    composer.addPass(opticalPass);
    composer.addPass(new OutputPass());
  }

  sharedPoolEntry = {
    renderer,
    isSoftwareGl,
    hasParallelShaderCompile,
    composer,
    renderPass,
    bloomPass,
    opticalPass,
    envMapRT: null,
    shadersCompiled: false,
    inUse: true,
    mountCount: 1,
    lastWidth: width,
    lastHeight: height,
  };

  if (options.envFactory) {
    ensureSharedEnvironmentMap(sharedPoolEntry, options.envFactory);
  }

  return sharedPoolEntry;
}

/**
 * Bakes the shared PMREM environment map ONCE per pooled renderer lifetime and
 * disposes only the temporary offscreen environment scene & generator.
 */
export function ensureSharedEnvironmentMap(
  entry: SharedThreeRendererEntry,
  envFactory: () => THREE.Scene,
): THREE.Texture | null {
  if (entry.envMapRT) {
    return entry.envMapRT.texture;
  }
  if (entry.isSoftwareGl || !entry.hasParallelShaderCompile) {
    return null;
  }
  const pmrem = new THREE.PMREMGenerator(entry.renderer);
  const envScene = envFactory();
  const envRT = pmrem.fromScene(envScene, 0.04);
  entry.envMapRT = envRT;
  envScene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        for (let i = 0; i < m.material.length; i++) {
          m.material[i].dispose();
        }
      } else {
        m.material.dispose();
      }
    }
  });
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Detaches the canvas from its DOM mount and releases the renderer back into the
 * pool WITHOUT calling renderer.dispose() or resetting compiled GPU shaders.
 */
export function releaseThreeRenderer(
  entry: SharedThreeRendererEntry | null | undefined,
): void {
  if (!entry) return;
  const domEl = entry.renderer.domElement;
  if (domEl && domEl.parentNode) {
    domEl.parentNode.removeChild(domEl);
  }
  entry.inUse = false;
}

/**
 * Explicit hard teardown of the shared WebGLRenderer pool (only for full app shutdown).
 */
export function disposeSharedThreeRenderer(): void {
  if (!sharedPoolEntry) return;
  const entry = sharedPoolEntry;
  sharedPoolEntry = null;
  releaseThreeRenderer(entry);
  entry.composer?.dispose();
  entry.envMapRT?.dispose();
  entry.renderer.dispose();
}

export function getSharedThreeRendererSnapshot(): SharedThreeRendererEntry | null {
  return sharedPoolEntry;
}

export interface AfterDrawGlLike {
  fenceSync?: (condition: number, flags: number) => WebGLSync | null;
  flush?: () => void;
  getSyncParameter?: (sync: WebGLSync, pname: number) => number;
  deleteSync?: (sync: WebGLSync) => void;
  SYNC_GPU_COMMANDS_COMPLETE?: number;
  SYNC_STATUS?: number;
  UNSIGNALED?: number;
}

/**
 * Waits for software WebGL GPU command completion via gl.fenceSync (or falls back
 * cleanly to setTimeout) and returns an explicit cancellation handle () => void so
 * unmounted engines/components never leak timers, fences, or stale callbacks.
 */
export function scheduleAfterDraw(
  renderer: Pick<THREE.WebGLRenderer, 'getContext'>,
  cb: () => void,
  delayMs = 80,
): () => void {
  let cancelled = false;
  let timerId = 0;
  let activeSync: WebGLSync | null = null;
  const gl = renderer.getContext?.() as AfterDrawGlLike | null | undefined;
  const setTimer =
    typeof window !== 'undefined' ? window.setTimeout.bind(window) : setTimeout;
  const clearTimer =
    typeof window !== 'undefined' ? window.clearTimeout.bind(window) : clearTimeout;

  const cleanupSync = () => {
    if (activeSync && gl && typeof gl.deleteSync === 'function') {
      try {
        gl.deleteSync(activeSync);
      } catch {
        // Ignore already-deleted or lost sync
      }
      activeSync = null;
    }
  };

  if (
    gl &&
    typeof gl.fenceSync === 'function' &&
    typeof gl.getSyncParameter === 'function' &&
    typeof gl.SYNC_GPU_COMMANDS_COMPLETE === 'number' &&
    typeof gl.SYNC_STATUS === 'number' &&
    typeof gl.UNSIGNALED === 'number'
  ) {
    activeSync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush?.();
    let pollCount = 0;

    const poll = () => {
      if (cancelled) {
        cleanupSync();
        return;
      }
      pollCount += 1;
      const state = activeSync
        ? gl.getSyncParameter!(activeSync, gl.SYNC_STATUS!)
        : undefined;
      if (state === gl.UNSIGNALED && pollCount < 120) {
        timerId = setTimer(poll, 5) as unknown as number;
      } else {
        cleanupSync();
        timerId = setTimer(() => {
          if (!cancelled) cb();
        }, delayMs) as unknown as number;
      }
    };
    timerId = setTimer(poll, 5) as unknown as number;
  } else {
    timerId = setTimer(() => {
      if (!cancelled) cb();
    }, delayMs) as unknown as number;
  }

  return () => {
    if (cancelled) return;
    cancelled = true;
    if (timerId) {
      clearTimer(timerId);
      timerId = 0;
    }
    cleanupSync();
  };
}
