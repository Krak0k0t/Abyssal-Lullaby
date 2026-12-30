import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applyUnderwaterCausticsShader,
  buildCausticProgramKey,
  shouldApplyCaustics,
} from './UnderwaterCaustics';

test('shouldApplyCaustics respects quality tier and strength threshold', () => {
  assert.equal(shouldApplyCaustics(0.14, false), true);
  assert.equal(shouldApplyCaustics(0.0, false), false);
  assert.equal(shouldApplyCaustics(0.14, true), false);
});

test('buildCausticProgramKey distinguishes chapter and instancing mode', () => {
  const k1 = buildCausticProgramKey('seabed', 1, false);
  const k2 = buildCausticProgramKey('seabed', 1, true);
  const k3 = buildCausticProgramKey('seabed', 5, true);
  assert.notEqual(k1, k2);
  assert.notEqual(k2, k3);
  assert.ok(k2.includes('inst'));
});

test('applyUnderwaterCausticsShader preserves customProgramCacheKey and attaches hook', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const timeUniform = { value: 0 };
  const strengthUniform = { value: 0.14 };

  applyUnderwaterCausticsShader(mat, {
    timeUniform,
    strengthUniform,
    chapterId: 3,
    cacheKeyPrefix: 'boulder',
    instanced: true,
  });

  assert.equal(typeof mat.onBeforeCompile, 'function');
  assert.equal(mat.customProgramCacheKey(), 'boulder-caustics-v4-ch3-inst');
  mat.dispose();
});
