import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createUnderwaterEnvironmentScene,
  getProceduralTextureWarmupSteps,
  getSkinAlbedoCacheKey,
} from './textures';

test('getSkinAlbedoCacheKey uniquely captures preset and stripe palette options', () => {
  const k1 = getSkinAlbedoCacheKey({ presetId: 'hero_mama', maxAnisotropy: 4 });
  const k2 = getSkinAlbedoCacheKey({ presetId: 'queen_angler', dorsalAccentHex: '#7d63a8' });
  const k3 = getSkinAlbedoCacheKey({ presetId: 'queen_angler', dorsalAccentHex: '#8d63a8' });
  assert.notEqual(k1, k2);
  assert.notEqual(k2, k3);
  assert.ok(k1.startsWith('hero_mama|'));
});

test('createUnderwaterEnvironmentScene builds 4 lighting bounce planes and aquatic backdrop', () => {
  const scene = createUnderwaterEnvironmentScene();
  assert.ok(scene.background instanceof THREE.Color);
  assert.equal(scene.background.getHexString(), '041c2c');
  assert.equal(scene.children.length, 4);
  for (const child of scene.children) {
    const mesh = child as THREE.Mesh;
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }
});

test('getProceduralTextureWarmupSteps splits procedural texture synthesis into 4 discrete batches', () => {
  const steps = getProceduralTextureWarmupSteps(2);
  assert.equal(steps.length, 4);
  for (const step of steps) {
    assert.equal(typeof step, 'function');
  }
});
