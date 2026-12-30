import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildNatureField,
  createSculptedBoulderGeometry,
  createSculptedMossPadGeometry,
} from './NatureField';

test('createSculptedBoulderGeometry generates squat vertex-colored boulder with unit normals', () => {
  const geo = createSculptedBoulderGeometry(1.2, 1);
  const pos = geo.getAttribute('position');
  const col = geo.getAttribute('color');
  const norm = geo.getAttribute('normal');
  assert.ok(pos.count > 0 && col.count === pos.count && norm.count === pos.count);
  for (let i = 0; i < norm.count; i++) {
    const len = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
    assert.ok(Math.abs(len - 1) < 1e-4);
  }
  geo.dispose();
});

test('createSculptedMossPadGeometry builds lobed cushions with hollow-cup sponges in high detail', () => {
  const lowGeo = createSculptedMossPadGeometry(false);
  const highGeo = createSculptedMossPadGeometry(true);
  assert.ok(highGeo.getAttribute('position').count > lowGeo.getAttribute('position').count);
  assert.ok(lowGeo.getAttribute('color') && highGeo.getAttribute('color'));
  const hPos = highGeo.getAttribute('position');
  const hCol = highGeo.getAttribute('color');
  assert.equal(hPos.count, hCol.count);
  for (let i = 0; i < hCol.count; i++) {
    assert.ok(Number.isFinite(hCol.getX(i)) && Number.isFinite(hCol.getY(i)) && Number.isFinite(hCol.getZ(i)));
  }
  lowGeo.dispose();
  highGeo.dispose();
});

test('buildNatureField builds Chapter 1 reef arch, buttress collars, and coral rosettes with valid bounds', () => {
  const res = buildNatureField({
    chapterId: 1,
    densityScale: 1.0,
    isSoftwareGl: false,
    seagrassTimeUniform: { value: 0 },
  });
  let instCount = 0;
  for (const obj of res.group.children) {
    if (obj instanceof THREE.InstancedMesh) {
      instCount++;
      assert.ok(obj.count > 0);
      assert.ok(obj.boundingSphere && obj.boundingSphere.radius > 0);
      assert.ok(obj.frustumCulled);
    }
  }
  assert.ok(instCount >= 5, 'includes moss, kelp, collars, and coral rosettes');
  for (const d of res.disposables) {
    d.dispose();
  }
});

test('buildNatureField builds Chapter 3 kelp forest without cloning plane templates and cleans up disposables', () => {
  const res = buildNatureField({
    chapterId: 3,
    densityScale: 0.75,
    isSoftwareGl: false,
    seagrassTimeUniform: { value: 0 },
  });
  assert.ok(res.group.children.length >= 3, 'builds moss, seagrass, and giant kelp instanced meshes');
  assert.ok(res.disposables.length >= 6);
  for (const obj of res.group.children) {
    if (obj instanceof THREE.InstancedMesh) {
      assert.ok(obj.count > 0);
      assert.ok(obj.geometry.boundingSphere && obj.geometry.boundingSphere.radius > 0);
    }
  }
  for (const d of res.disposables) {
    d.dispose();
  }
});

test('sculpted seabed pebbles, fluted scallop shells, and multi-blade seagrass tufts have valid vertex colors and unit normals', async () => {
  const {
    createSculptedPebbleGeometry,
    createSculptedScallopShellGeometry,
    createSculptedSeagrassTuftGeometry,
  } = await import('../meshesExtended');

  const pebbleH = createSculptedPebbleGeometry(true);
  const pebbleL = createSculptedPebbleGeometry(false);
  const shellH = createSculptedScallopShellGeometry(true);
  const shellL = createSculptedScallopShellGeometry(false);
  const grassH = createSculptedSeagrassTuftGeometry(true);
  const grassL = createSculptedSeagrassTuftGeometry(false);

  const pairs = [
    [pebbleH, pebbleL],
    [shellH, shellL],
    [grassH, grassL],
  ] as const;

  for (const [hi, lo] of pairs) {
    assert.ok(hi.getAttribute('position').count > lo.getAttribute('position').count);
    for (const g of [hi, lo]) {
      const pos = g.getAttribute('position');
      const col = g.getAttribute('color');
      const norm = g.getAttribute('normal');
      assert.ok(pos && col && norm);
      assert.equal(pos.count, col.count);
      assert.equal(pos.count, norm.count);
      for (let i = 0; i < norm.count; i++) {
        const len = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
        assert.ok(Number.isFinite(len) && Math.abs(len - 1) < 1e-3);
      }
      g.dispose();
    }
  }
});
