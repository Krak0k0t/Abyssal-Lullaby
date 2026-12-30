import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  acquireThreeRenderer,
  detectSoftwareWebGL,
  disposeSharedThreeRenderer,
  releaseThreeRenderer,
  resetSoftwareWebGLCacheForTests,
  scheduleAfterDraw,
} from './threeRendererPool';

test('detectSoftwareWebGL caches module probe result without creating repeat contexts', () => {
  resetSoftwareWebGLCacheForTests();
  let probeCalls = 0;
  let lostContexts = 0;

  const mockFactory = () => {
    probeCalls += 1;
    return {
      getContext: () => ({
        RENDERER: 0x1f01,
        getExtension: (name: string) => {
          if (name === 'WEBGL_debug_renderer_info') {
            return { UNMASKED_RENDERER_WEBGL: 0x9246 };
          }
          if (name === 'WEBGL_lose_context') {
            return {
              loseContext: () => {
                lostContexts += 1;
              },
            };
          }
          return null;
        },
        getParameter: () => 'Google SwiftShader Subzero',
      }),
    } as unknown as HTMLCanvasElement;
  };

  assert.equal(detectSoftwareWebGL(mockFactory), true);
  assert.equal(detectSoftwareWebGL(mockFactory), true);
  assert.equal(detectSoftwareWebGL(mockFactory), true);
  assert.equal(probeCalls, 1);
  assert.equal(lostContexts, 1);
  resetSoftwareWebGLCacheForTests();
});

test('acquireThreeRenderer and releaseThreeRenderer pool context without calling renderer.dispose()', () => {
  resetSoftwareWebGLCacheForTests();
  detectSoftwareWebGL(() => null);

  let disposeCalls = 0;
  let createdRenderers = 0;
  const fakeParentChildren = new Set<unknown>();
  const fakeCanvas = {
    parentNode: {
      removeChild: (child: unknown) => {
        fakeParentChildren.delete(child);
      },
    },
  };
  fakeParentChildren.add(fakeCanvas);

  const createFakeRenderer = () => {
    createdRenderers += 1;
    return {
      domElement: fakeCanvas,
      outputColorSpace: THREE.SRGBColorSpace,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: 1,
      shadowMap: { enabled: false, type: THREE.PCFShadowMap },
      setPixelRatio: () => undefined,
      setSize: () => undefined,
      getContext: () => ({
        getExtension: () => null,
      }),
      dispose: () => {
        disposeCalls += 1;
      },
    } as unknown as THREE.WebGLRenderer;
  };

  const entry1 = acquireThreeRenderer({
    width: 800,
    height: 600,
    createRenderer: createFakeRenderer,
  });
  entry1.shadersCompiled = true;
  assert.equal(entry1.mountCount, 1);
  assert.equal(entry1.inUse, true);

  releaseThreeRenderer(entry1);
  assert.equal(disposeCalls, 0);
  assert.equal(entry1.inUse, false);
  assert.equal(fakeParentChildren.size, 0);

  const entry2 = acquireThreeRenderer({
    width: 1440,
    height: 900,
    createRenderer: createFakeRenderer,
  });
  assert.equal(entry2, entry1);
  assert.equal(createdRenderers, 1);
  assert.equal(entry2.mountCount, 2);
  assert.equal(entry2.shadersCompiled, true);

  disposeSharedThreeRenderer();
  assert.equal(disposeCalls, 1);
  resetSoftwareWebGLCacheForTests();
});

test('scheduleAfterDraw returns cancel function that cleans up sync fence and suppresses callback', async () => {
  let deletedSyncCount = 0;
  let cbCount = 0;
  const fakeSync = { id: 1 } as unknown as WebGLSync;

  const mockRenderer = {
    getContext: () => ({
      SYNC_GPU_COMMANDS_COMPLETE: 0x9117,
      SYNC_STATUS: 0x9114,
      UNSIGNALED: 0x9118,
      fenceSync: () => fakeSync,
      flush: () => undefined,
      getSyncParameter: () => 0x9118,
      deleteSync: () => {
        deletedSyncCount += 1;
      },
    }),
  } as unknown as THREE.WebGLRenderer;

  const cancel = scheduleAfterDraw(
    mockRenderer,
    () => {
      cbCount += 1;
    },
    10,
  );

  cancel();
  await new Promise((r) => setTimeout(r, 35));
  assert.equal(deletedSyncCount, 1);
  assert.equal(cbCount, 0);
});

test('acquireThreeRenderer skips redundant setSize calls when width/height are unchanged and sanitizes NaN sizes', () => {
  resetSoftwareWebGLCacheForTests();
  detectSoftwareWebGL(() => null);

  const recordedSizes: Array<[number, number]> = [];
  const createFakeRenderer = () =>
    ({
      domElement: { parentNode: null },
      outputColorSpace: THREE.SRGBColorSpace,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: 1,
      shadowMap: { enabled: false, type: THREE.PCFShadowMap },
      setPixelRatio: () => undefined,
      setSize: (w: number, h: number) => {
        recordedSizes.push([w, h]);
      },
      getContext: () => ({ getExtension: () => null }),
      dispose: () => undefined,
    }) as unknown as THREE.WebGLRenderer;

  const entry1 = acquireThreeRenderer({
    width: 1280,
    height: 720,
    createRenderer: createFakeRenderer,
  });
  releaseThreeRenderer(entry1);

  // Re-acquiring with identical dimensions (or NaN which falls back to 1280x720) must not re-call setSize
  const entry2 = acquireThreeRenderer({
    width: Number.NaN,
    height: 720,
    createRenderer: createFakeRenderer,
  });
  assert.equal(recordedSizes.length, 1);
  releaseThreeRenderer(entry2);

  // Changing dimensions invokes setSize once with the updated size
  acquireThreeRenderer({
    width: 1600,
    height: 900,
    createRenderer: createFakeRenderer,
  });
  assert.deepEqual(recordedSizes, [
    [1280, 720],
    [1600, 900],
  ]);

  disposeSharedThreeRenderer();
  resetSoftwareWebGLCacheForTests();
});

