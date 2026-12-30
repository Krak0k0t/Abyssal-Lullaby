import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createChunkedInstancedLOD,
  partitionInstancesByZChunks,
  SpatialInstanceSpec,
} from './ReefLOD';

test('partitionInstancesByZChunks splits corridor instances cleanly by Z zones', () => {
  const items = [
    { z: 6 },
    { z: -12 },
    { z: -38 },
    { z: -50 },
    { z: -72 },
    { z: -90 },
  ];
  const buckets = partitionInstancesByZChunks(items, (it) => it.z);
  assert.equal(buckets.length, 3);
  assert.equal(buckets[0].label, 'near');
  assert.equal(buckets[0].items.length, 2);
  assert.equal(buckets[1].label, 'mid');
  assert.equal(buckets[1].items.length, 2);
  assert.equal(buckets[2].label, 'deep');
  assert.equal(buckets[2].items.length, 2);
});

test('createChunkedInstancedLOD builds 3-level LODs positioned at chunk centerZ', () => {
  const specs: SpatialInstanceSpec[] = [
    { x: -6, y: -2, z: 2, rotX: 0, rotY: 0, rotZ: 0, scaleX: 1, scaleY: 1, scaleZ: 1 },
    { x: 7, y: -3, z: -42, rotX: 0, rotY: 1, rotZ: 0, scaleX: 1.2, scaleY: 0.8, scaleZ: 1 },
    { x: -8, y: -4, z: -78, rotX: 0, rotY: 2, rotZ: 0, scaleX: 1, scaleY: 1, scaleZ: 1 },
  ];
  const highGeo = new THREE.IcosahedronGeometry(1, 2);
  const lowGeo = new THREE.IcosahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff });

  const res = createChunkedInstancedLOD({
    instances: specs,
    highGeo,
    lowGeo,
    material: mat,
    midDistance: 36,
    cullDistance: 72,
    colorPalette: ['#446677'],
  });

  assert.equal(res.lods.length, 3);
  assert.equal(res.lods[0].levels.length, 3);
  assert.equal(res.lods[0].position.z, -2);
  assert.equal(res.lods[1].position.z, -40);
  assert.equal(res.lods[2].position.z, -80);

  // Verify camera at z=4 selects near LOD level 0 while deep LOD selects culled level
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 120);
  cam.position.set(0, 3, 6);
  cam.updateMatrixWorld();
  res.lods.forEach((l) => {
    l.updateMatrixWorld();
    l.update(cam);
  });
  assert.equal(res.lods[0].getCurrentLevel(), 0);
  assert.equal(res.lods[2].getCurrentLevel(), 2);

  highGeo.dispose();
  lowGeo.dispose();
  mat.dispose();
});
