import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  getExternalAssetCacheStats,
  loadCachedGLTF,
  loadCachedZip,
  pruneZipCache,
  stripGiantBackdropMeshes,
  tuneCoralMaterial,
  tuneFishMaterial,
} from './gltfAssets';

test('gltfAssets isolates HTTP 404 failures from blocking sibling remote requests and supports zip pruning', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    calls++;
    const url = String(input);
    if (url.includes('missing_404.glb')) {
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
    }
    if (url.includes('sample_zip.zip')) {
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
    }
    return { ok: false, status: 500, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
  }) as typeof fetch;

  try {
    // 4 consecutive 404s on raw.githubusercontent.com must not trigger host-wide skip
    for (let i = 0; i < 4; i++) {
      await assert.rejects(
        () => loadCachedGLTF(`https://raw.githubusercontent.com/test/repo/main/missing_404.glb?v=${i}`),
        /HTTP 404/,
      );
    }
    assert.equal(calls, 4);

    // Failed zip cleans up cache cleanly and pruneZipCache leaves cache empty
    await assert.rejects(
      () => loadCachedZip('https://raw.githubusercontent.com/test/repo/main/sample_zip.zip'),
      /HTTP 404/,
    );
    pruneZipCache('https://raw.githubusercontent.com/test/repo/main/sample_zip.zip');
    assert.equal(getExternalAssetCacheStats().zipEntries, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('tuneCoralMaterial tints coral material idempotently across repeated calls', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  tuneCoralMaterial(mat);
  const firstR = mat.color.r;
  const firstG = mat.color.g;
  const firstB = mat.color.b;
  assert.ok(firstR < 1 && firstG < 1 && firstB < 1);
  assert.equal(mat.roughness, 0.82);

  tuneCoralMaterial([mat]);
  assert.equal(mat.color.r, firstR);
  assert.equal(mat.color.g, firstG);
  assert.equal(mat.color.b, firstB);
  mat.dispose();
});

test('tuneFishMaterial assigns stable shader keys and stripGiantBackdropMeshes removes studio backdrops', () => {
  const group = new THREE.Group();
  const fishMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.5, 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  const skyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(8000, 8000, 8000),
    new THREE.MeshStandardMaterial({ color: 0x000000 }),
  );
  const namedBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    [new THREE.MeshStandardMaterial({ name: 'material_4' })],
  );
  group.add(fishMesh, skyMesh, namedBackdrop);

  stripGiantBackdropMeshes(group, 5000);
  assert.equal(group.children.length, 1);
  assert.equal(group.children[0], fishMesh);

  const handleLow = tuneFishMaterial(group, 'z', true);
  assert.equal((fishMesh.material as THREE.MeshStandardMaterial).customProgramCacheKey(), 'fish-swim-v3-z-std');
  handleLow.updateSwim(2.5, 1.0);
  handleLow.updateCallGlow(0.8);
  handleLow.updateMouthAndGill?.(0.5, 1.2);
  assert.ok((fishMesh.material as THREE.MeshStandardMaterial).emissiveIntensity > 0.9);
  (fishMesh.material as THREE.Material).dispose();

  const handleHighX = tuneFishMaterial(group, 'x', false);
  assert.equal((fishMesh.material as THREE.MeshPhysicalMaterial).customProgramCacheKey(), 'fish-swim-v3-x-phys');
  handleHighX.updateCallGlow(0);
  fishMesh.geometry.dispose();
  (fishMesh.material as THREE.Material).dispose();
  skyMesh.geometry.dispose();
  (skyMesh.material as THREE.Material).dispose();
  namedBackdrop.geometry.dispose();
  (namedBackdrop.material as THREE.Material[]).forEach((m) => m.dispose());
});
