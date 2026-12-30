import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBioVeilClothMesh,
  createVerletClothState,
  resetVerletClothVelocity,
  stepVerletCloth,
  syncVerletClothGeometry,
} from './clothPhysics';
import * as THREE from 'three';

test('Verlet cloth keeps top row pinned and streams trailing nodes behind swim speed', () => {
  const state = createVerletClothState({
    cols: 4,
    rows: 6,
    width: 0.36,
    length: 1.4,
    anchorOffset: { x: 0, y: 0.28, z: -0.15 },
  });

  const initialTipZ = state.pos[(5 * 4 + 1) * 3 + 2];
  for (let i = 0; i < 30; i++) {
    stepVerletCloth(state, {
      dt: 0.016,
      simTimeSec: i * 0.016,
      swimSpeed: 10.5,
      turnFlex: 0.28,
      rollRad: -0.25,
      pitchVel: 0,
      callPulse01: 0.4,
    });
  }

  // Top pinned row stays anchored at z = -0.15
  assert.ok(Math.abs(state.pos[2] - -0.15) < 1e-4);
  assert.ok(Math.abs(state.pos[1] - 0.28) < 0.05);

  // Tail nodes remain finite, stretched backward, and whip laterally under turnFlex
  const tipIdx = (5 * 4 + 1) * 3;
  assert.ok(Number.isFinite(state.pos[tipIdx]));
  assert.ok(state.pos[tipIdx + 2] < -0.9, `Expected trailing tip z < -0.9, got ${state.pos[tipIdx + 2]}`);
  assert.ok(Math.abs(initialTipZ - state.pos[tipIdx + 2]) < 1.2);
});

test('syncVerletClothGeometry updates BufferGeometry active vertices with partial update ranges and vertex colors', () => {
  const rig = createBioVeilClothMesh({ cols: 3, rows: 4, width: 0.3, length: 0.9 });
  const { state, geometry } = rig;

  stepVerletCloth(state, {
    dt: 0.02,
    simTimeSec: 1.2,
    swimSpeed: 6,
    turnFlex: -0.2,
    rollRad: 0.15,
    pitchVel: 0.2,
  });
  syncVerletClothGeometry(state, geometry);

  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  assert.equal(posArr.length, state.count * 3);
  for (let i = 0; i < posArr.length; i++) {
    assert.ok(Number.isFinite(posArr[i]));
  }
  const colorAttr = geometry.attributes.color as THREE.BufferAttribute;
  assert.ok(colorAttr && colorAttr.count === state.count);
  if (Array.isArray(posAttr.updateRanges) && posAttr.updateRanges.length > 0) {
    assert.equal(posAttr.updateRanges[0].start, state.cols * 3);
  }
});

test('Verlet cloth precomputes row rest lengths and stays finite under NaN/Infinity force inputs', () => {
  const state = createVerletClothState({
    cols: 4,
    rows: 7,
    width: 0.26,
    length: 1.05,
  });
  assert.equal(state.rowHorizRest.length, state.rows);
  assert.equal(state.rowDiagRest.length, state.rows);
  assert.ok(state.rowHorizRest[0] > state.rowHorizRest[state.rows - 1]);

  stepVerletCloth(state, {
    dt: 0.016,
    simTimeSec: 1.0,
    swimSpeed: Number.NaN,
    turnFlex: Number.POSITIVE_INFINITY,
    rollRad: Number.NaN,
    pitchVel: Number.NEGATIVE_INFINITY,
    currentX: Number.NaN,
    currentY: Number.NaN,
    callPulse01: Number.NaN,
  });

  for (let i = 0; i < state.pos.length; i++) {
    assert.ok(Number.isFinite(state.pos[i]), `pos[${i}] must remain finite`);
  }
});

test('Pass 11 audit: all pinned row-0 columns remain invariant and sync skips anchor vertices', () => {
  const rig = createBioVeilClothMesh({ cols: 4, rows: 5, width: 0.4, length: 1.2 });
  const row0Snapshot = Array.from(rig.state.pos.slice(0, rig.state.cols * 3));

  for (let i = 0; i < 10; i++) {
    stepVerletCloth(rig.state, {
      dt: 0.016,
      simTimeSec: i * 0.016,
      swimSpeed: 12,
      turnFlex: 0.5,
      rollRad: -0.4,
      pitchVel: 0.3,
      currentX: 2.0,
      currentY: -1.5,
      callPulse01: 0.8,
    });
  }
  syncVerletClothGeometry(rig.state, rig.geometry);

  const posAttr = rig.geometry.attributes.position.array as Float32Array;
  for (let i = 0; i < row0Snapshot.length; i++) {
    assert.ok(Math.abs(rig.state.pos[i] - row0Snapshot[i]) < 1e-6);
    assert.ok(Math.abs(posAttr[i] - row0Snapshot[i]) < 1e-6);
  }
  rig.geometry.dispose();
  rig.material.dispose();
});

test('Verlet cloth tracks continuous phase, exhibits edge vorticity ripple, and resets velocity cleanly', () => {
  const state = createVerletClothState({
    cols: 5,
    rows: 7,
    width: 0.34,
    length: 1.3,
    anchorOffset: { x: 0, y: 0.3, z: -0.2 },
  });

  // Accelerate smoothly so phaseAccum advances monotonically without jumps
  let prevPhase = state.phaseAccum;
  for (let i = 0; i < 15; i++) {
    stepVerletCloth(state, {
      dt: 0.016,
      simTimeSec: i * 0.016,
      swimSpeed: i * 1.1,
      turnFlex: 0.15,
      rollRad: 0.05,
      pitchVel: 0,
    });
    assert.ok(state.phaseAccum > prevPhase, 'phaseAccum must advance continuously');
    prevPhase = state.phaseAccum;
  }

  // Left and right trailing tip corners should ripple asymmetrically under vorticity curl
  const tipRowOffset = (state.rows - 1) * state.cols * 3;
  const leftTipY = state.pos[tipRowOffset + 1];
  const rightTipY = state.pos[tipRowOffset + (state.cols - 1) * 3 + 1];
  assert.ok(Math.abs(leftTipY - rightTipY) > 1e-4, 'outer edges should exhibit vorticity asymmetry');

  // Velocity reset clears prevSpeed and aligns prev positions to pos
  resetVerletClothVelocity(state);
  assert.equal(state.prevSpeed, 0);
  for (let i = 0; i < state.pos.length; i++) {
    assert.equal(state.prev[i], state.pos[i]);
  }
});
