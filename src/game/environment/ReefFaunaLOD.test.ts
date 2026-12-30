import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createInstancedReefFaunaLOD,
  generateReefFaunaSpecs,
} from './ReefFaunaLOD';
import { getChapterFloorHeight } from '../physics';

test('generateReefFaunaSpecs anchors seabed micro-fauna onto terrain height outside center swim corridor', () => {
  const specs = generateReefFaunaSpecs(3, 18);
  assert.equal(specs.length, 18);

  for (const s of specs) {
    const floor = getChapterFloorHeight(3, s.x, s.z);
    assert.ok(Math.abs(s.y - (floor + 0.04)) < 1e-4);
    assert.ok(Math.abs(s.x) > 1.8, 'micro-fauna flanks corridor without cluttering center line');
  }
});

test('createInstancedReefFaunaLOD builds valid high/low geometry buffers and handles zero count', () => {
  const empty = createInstancedReefFaunaLOD({
    chapterId: 1,
    count: 0,
    timeUniform: { value: 0 },
  });
  assert.equal(empty.totalInstances, 0);
  assert.equal(empty.disposables.length, 0);

  const result = createInstancedReefFaunaLOD({
    chapterId: 1,
    count: 24,
    timeUniform: { value: 0 },
  });

  assert.equal(result.totalInstances, 24);
  assert.ok(result.group.children.length >= 1, 'at least 1 LOD chunk created');
  assert.equal(result.disposables.length, 3, 'returns highGeo, lowGeo, and mat for disposal');

  const highGeo = result.disposables[0] as THREE.BufferGeometry;
  const lowGeo = result.disposables[1] as THREE.BufferGeometry;
  for (const geo of [highGeo, lowGeo]) {
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    assert.ok(pos.count > 0 && pos.count === norm.count && pos.count === uv.count);
    for (let i = 0; i < norm.count; i++) {
      const len = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
      assert.ok(Math.abs(len - 1) < 1e-4, `unit normal expected at vertex ${i}, got ${len}`);
    }
    assert.ok(geo.boundingSphere && geo.boundingSphere.radius > 0);
  }

  result.disposables.forEach((d) => d.dispose());
});
