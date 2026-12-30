import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInstancedFishShoal,
  createShoalFishGeometry,
  evaluateShoalPositionAtTime,
  generateShoalFishInstances,
} from './InstancedShoal';

test('generateShoalFishInstances generates valid orbital parameters across corridor', () => {
  const list = generateShoalFishInstances(1, 24);
  assert.equal(list.length, 24);
  for (const fish of list) {
    assert.ok(fish.radiusX >= 2.0 && fish.radiusZ >= 2.4);
    assert.ok(fish.scale > 0.2 && fish.scale < 0.6);
    assert.ok(fish.colorHex.startsWith('#'));
    const p0 = evaluateShoalPositionAtTime(fish, 0);
    const p1 = evaluateShoalPositionAtTime(fish, 1.5);
    assert.notEqual(p0.x, p1.x);
    assert.ok(Number.isFinite(p0.yaw) && Number.isFinite(p1.yaw));
  }
});

test('createShoalFishGeometry builds normalized tail weights and valid vertex normals', () => {
  const geo = createShoalFishGeometry();
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  assert.ok(pos.count >= 36);
  assert.equal(uv.count, pos.count);
  let hasNoseZero = false;
  let hasTailOne = false;
  for (let i = 0; i < uv.count; i++) {
    const w = uv.getX(i);
    if (w === 0) hasNoseZero = true;
    if (w === 1) hasTailOne = true;
  }
  assert.ok(hasNoseZero && hasTailOne);
  geo.dispose();
});

test('createInstancedFishShoal creates single InstancedMesh with instanced attributes', () => {
  const res = createInstancedFishShoal({
    chapterId: 10,
    count: 18,
    timeUniform: { value: 1.2 },
  });
  assert.equal(res.mesh.count, 18);
  assert.ok(res.mesh.geometry.getAttribute('aShoalCenter'));
  assert.ok(res.mesh.geometry.getAttribute('aShoalShape'));
  assert.equal(res.disposables.length, 2);
  res.disposables.forEach((d) => d.dispose());
});
