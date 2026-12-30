import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeFishTargetQuaternion,
  computeSwimForward,
  createInitialSwimState,
  isHoldButtonSynced,
  shouldAbortStalledAutopilot,
  shouldCancelAutopilotForManualInput,
  stepAutopilotMotion,
  stepSwimMotion,
  stopSwimMotion,
  SwimInputState,
  syncMouseButtonMask,
} from './swimControls';

function neutralInput(overrides: Partial<SwimInputState> = {}): SwimInputState {
  return {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
    ascend: false,
    descend: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    ...overrides,
  };
}

test('computeSwimForward aligns local +Z nose along -Z when yaw is PI', () => {
  const fwd = computeSwimForward(Math.PI, 0);
  assert.ok(Math.abs(fwd.x) < 1e-6);
  assert.ok(Math.abs(fwd.y) < 1e-6);
  assert.ok(Math.abs(fwd.z + 1) < 1e-6);

  const q = computeFishTargetQuaternion(fwd);
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  assert.ok(nose.distanceTo(fwd) < 1e-5);
});

test('W thrusts along fish nose and releasing W decelerates smoothly via water drag', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);

  // Hold W for several steps
  let res = stepSwimMotion(state, neutralInput({ forward: true }), 1.0, 0.04);
  for (let i = 0; i < 10; i++) {
    res = stepSwimMotion(state, neutralInput({ forward: true }), 1.0, 0.04);
  }
  assert.ok(state.velocity.z < -4.0, 'Expected forward thrust toward -Z');
  assert.ok(Math.abs(state.velocity.x) < 0.05);

  const speedWithThrust = res.speed;
  // Release W -> velocity decays smoothly
  const coastRes = stepSwimMotion(state, neutralInput(), 1.0, 0.04);
  assert.ok(coastRes.speed < speedWithThrust && coastRes.speed > 0);
});

test('S brakes forward momentum rapidly without moving sideways', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  state.velocity.set(0, 0, -8.0);

  const noBrake = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  noBrake.velocity.set(0, 0, -8.0);

  const rBrake = stepSwimMotion(state, neutralInput({ backward: true }), 1.0, 0.04);
  const rCoast = stepSwimMotion(noBrake, neutralInput(), 1.0, 0.04);

  assert.ok(
    rBrake.speed < rCoast.speed * 0.85,
    `Expected S to brake faster than passive drag (${rBrake.speed} vs ${rCoast.speed})`,
  );
});

test('A and D rotate yaw and induce banking roll without lateral strafe', () => {
  const stateA = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  for (let i = 0; i < 8; i++) {
    stepSwimMotion(stateA, neutralInput({ turnLeft: true }), 1.0, 0.04);
  }
  // No velocity should be added from A alone (no strafing!)
  assert.ok(stateA.velocity.length() < 1e-6);
  // Turning left from -Z rotates nose toward -X and banks left (negative roll around +Z)
  const fwdLeft = computeSwimForward(stateA.camYaw, 0);
  assert.ok(fwdLeft.x < -0.2, `Expected left turn toward -X, got x=${fwdLeft.x}`);
  assert.ok(stateA.fishRoll < -0.05, `Expected left bank < 0, got ${stateA.fishRoll}`);

  const stateD = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  for (let i = 0; i < 8; i++) {
    stepSwimMotion(stateD, neutralInput({ turnRight: true }), 1.0, 0.04);
  }
  assert.ok(stateD.velocity.length() < 1e-6);
  const fwdRight = computeSwimForward(stateD.camYaw, 0);
  assert.ok(fwdRight.x > 0.2, `Expected right turn toward +X, got x=${fwdRight.x}`);
  assert.ok(stateD.fishRoll > 0.05, `Expected right bank > 0, got ${stateD.fishRoll}`);
});

test('Mouse orbit steers camera sightline and fish quaternion slerps smoothly toward it', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  const startQuat = state.fishQuat.clone();

  // Mouse moves right (+X) and up (-Y)
  const r = stepSwimMotion(
    state,
    neutralInput({ mouseDeltaX: 120, mouseDeltaY: -80, forward: true }),
    1.0,
    0.04,
  );
  assert.ok(state.camYaw < Math.PI, 'Moving mouse right turns camYaw right');
  assert.ok(state.camPitch > 0, 'Moving mouse up pitches camera up');
  assert.ok(startQuat.angleTo(state.fishQuat) > 0.01);
  assert.ok(r.noseDir.x > 0, 'Fish nose begins turning toward +X');
  assert.ok(r.noseDir.y > 0, 'Fish nose begins pitching upward');
});

test('stepAutopilotMotion steers fish to target point and stops completely on arrival', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  const target = new THREE.Vector3(-4.5, 2.5, -6.0);

  let arrived = false;
  let sawBank = false;
  for (let i = 0; i < 120; i++) {
    const res = stepAutopilotMotion(state, target, 0, 0, 1.0, 0.04);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
    if (Math.abs(state.fishRoll) > 0.04) sawBank = true;
    if (res.arrived) {
      arrived = true;
      break;
    }
  }

  assert.ok(arrived, 'Fish should arrive at double-click target within simulation steps');
  assert.ok(sawBank, 'Fish should bank organically while turning toward target');
  assert.ok(state.position.distanceTo(target) <= 0.9);
  assert.equal(state.velocity.length(), 0);
});

test('stepAutopilotMotion arrives and stops cleanly near Octopus Boris in Chapter 2', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 2.2, 4), Math.PI, -0.06);
  const borisApproach = new THREE.Vector3(-4.8, 1.8, -12.8);

  let arrived = false;
  for (let i = 0; i < 150; i++) {
    const res = stepAutopilotMotion(state, borisApproach, 0, 0, 1.0, 0.04);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
    if (res.arrived) {
      arrived = true;
      break;
    }
  }

  assert.ok(arrived, 'Fish should reach Boris approach point and stop');
  assert.equal(state.velocity.length(), 0);
});

test('isHoldButtonSynced detects missed pointerup when eventButtons drops held button bit', () => {
  assert.equal(isHoldButtonSynced(0, 1, false), true);
  assert.equal(isHoldButtonSynced(0, 0, false), false);
  assert.equal(isHoldButtonSynced(2, 2, false), true);
  assert.equal(isHoldButtonSynced(2, 1, false), false);
  assert.equal(isHoldButtonSynced(1, 4, false), true);
  assert.equal(isHoldButtonSynced(1, 0, false), false);
  assert.equal(isHoldButtonSynced(null, 1, false), false);
  assert.equal(isHoldButtonSynced(0, 0, true), true);
});

test('shouldAbortStalledAutopilot aborts when fish makes no progress against a wall or gate', () => {
  let best = Infinity;
  let stall = 0;

  // Steady progress should reset stall timer and never abort
  for (let d = 10; d >= 5; d -= 0.5) {
    const r = shouldAbortStalledAutopilot(best, d * d, stall, 0.04);
    best = r.bestDistSq;
    stall = r.stallSec;
    assert.equal(r.abort, false);
  }

  // Blocked at fixed distance 5m for > 0.6s -> must abort autopilot
  let aborted = false;
  for (let i = 0; i < 20; i++) {
    const r = shouldAbortStalledAutopilot(best, 25, stall, 0.04);
    best = r.bestDistSq;
    stall = r.stallSec;
    if (r.abort) {
      aborted = true;
      break;
    }
  }
  assert.ok(aborted, 'Blocked autopilot should abort instead of pushing forever');
});

test('stopSwimMotion immediately zeros fish velocity and clears roll', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  state.velocity.set(3, -1, -6);
  state.fishRoll = 0.4;
  state.turnFlex = -0.2;

  stopSwimMotion(state);
  assert.equal(state.velocity.length(), 0);
  assert.equal(state.fishRoll, 0);
  assert.equal(state.turnFlex, 0);
});

import {
  applyCameraPanDelta,
  clampCameraZoom,
  computeOrbitCameraVectors,
  createDefaultCameraOffset,
  MAX_CAMERA_DISTANCE,
  MIN_CAMERA_DISTANCE,
} from './swimControls';

test('camera zoom and pan helpers clamp cleanly and shift orbit rig vectors', () => {
  assert.equal(clampCameraZoom(1.2), MIN_CAMERA_DISTANCE);
  assert.equal(clampCameraZoom(45), MAX_CAMERA_DISTANCE);
  assert.equal(clampCameraZoom(10.5), 10.5);

  let offset = createDefaultCameraOffset();
  offset = applyCameraPanDelta(offset, -5000, 5000);
  assert.equal(offset.panX, 3.8);
  assert.equal(offset.panY, 2.4);

  const playerPos = new THREE.Vector3(0, 3, 0);
  const lookDir = new THREE.Vector3(0, 0, -1);
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  computeOrbitCameraVectors(
    playerPos,
    lookDir,
    { distance: 12, panX: 1.5, panY: 0.5 },
    camPos,
    camTarget,
  );
  assert.ok(Math.abs(camPos.z - 12) < 1e-4);
  assert.ok(Math.abs(camPos.x - 1.5) < 1e-4);
  assert.ok(Math.abs(camTarget.x - 1.5) < 1e-4);
  assert.ok(camPos.y > 4.8);
});

test('stepAutopilotMotion damps strong lateral velocity near target without orbiting in place', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 0), Math.PI, 0);
  // Strong perpendicular momentum close to target — previously risked circling outside arrivalRadius
  state.velocity.set(8.5, 0, 0);
  const target = new THREE.Vector3(0, 3, -1.5);
  const noseScratch = new THREE.Vector3();

  let arrived = false;
  let maxExcursionX = 0;
  for (let i = 0; i < 40; i++) {
    const res = stepAutopilotMotion(state, target, 0, 0, 1.0, 0.04, undefined, 0.85, noseScratch);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
    maxExcursionX = Math.max(maxExcursionX, Math.abs(state.position.x));
    if (res.arrived) {
      arrived = true;
      break;
    }
  }

  assert.ok(arrived, 'Fish should quickly damp lateral velocity and arrive without orbiting');
  assert.ok(maxExcursionX < 1.2, `Expected tight lateral damping (<1.2m), drifted x=${maxExcursionX}`);
  assert.equal(state.velocity.length(), 0);
});

test('stepSwimMotion clamps extreme mouseDeltaX/Y bursts so pointer spikes cannot spin the fish', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 0), Math.PI, 0);
  const initialYaw = state.camYaw;

  stepSwimMotion(
    state,
    {
      forward: false,
      backward: false,
      turnLeft: false,
      turnRight: false,
      ascend: false,
      descend: false,
      mouseDeltaX: 1500,
      mouseDeltaY: -1200,
    },
    1.0,
    0.016,
  );

  const yawDelta = Math.abs(
    Math.atan2(
      Math.sin(state.camYaw - initialYaw),
      Math.cos(state.camYaw - initialYaw),
    ),
  );
  // Clamped to <= 90px * 0.0032 = 0.288 rad (~16.5 deg), never a full spin
  assert.ok(yawDelta <= 0.295, `Expected clamped yaw delta <= 0.295 rad, got ${yawDelta}`);
});

test('stepAutopilotMotion holds yaw steady without ±180 flip when target is nearly directly above', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 2, 0), Math.PI, 0);
  const target = new THREE.Vector3(0.01, 6.5, 0.01);
  const noseScratch = new THREE.Vector3();

  for (let i = 0; i < 12; i++) {
    const res = stepAutopilotMotion(state, target, 0, 0, 1.0, 0.03, undefined, 0.85, noseScratch);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
  }

  const yawDiff = Math.abs(
    Math.atan2(Math.sin(state.camYaw - Math.PI), Math.cos(state.camYaw - Math.PI)),
  );
  assert.ok(yawDiff < 0.2, `Expected yaw to remain stable near Math.PI, drifted by ${yawDiff} rad`);
});

import { shouldAcceptPointerDragDelta } from './swimControls';

test('shouldAcceptPointerDragDelta ignores click micro-jitter under 4px and rejects extreme pointer warp spikes', () => {
  // Micro-jitter under 4px on click is ignored
  const jitter = shouldAcceptPointerDragDelta(100, 100, 102, 101, 2, 1, false);
  assert.equal(jitter.accept, false);
  assert.equal(jitter.exceeded, false);

  // Moving >= 4px activates drag and clamps deltas cleanly
  const validDrag = shouldAcceptPointerDragDelta(100, 100, 106, 100, 6, 0, false);
  assert.equal(validDrag.accept, true);
  assert.equal(validDrag.exceeded, true);
  assert.equal(validDrag.clampedDx, 6);

  // Pointer warp spike (>220px jump in one event) is rejected so fish never spins
  const warpSpike = shouldAcceptPointerDragDelta(100, 100, 420, 100, 320, 0, true);
  assert.equal(warpSpike.accept, false);
  assert.equal(warpSpike.clampedDx, 0);
});

test('stepAutopilotMotion locks yaw cleanly at horizMag ~0.18 when target is steeply vertical', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 2, 0), Math.PI, 0);
  // horizMag ~ 0.18 (dz > 0 opposite to facing -Z, dx small) -> previously caused ±180 flip!
  const target = new THREE.Vector3(0.4, 6.0, 0.65);
  const noseScratch = new THREE.Vector3();

  for (let i = 0; i < 8; i++) {
    const res = stepAutopilotMotion(state, target, 0, 0, 1.0, 0.03, undefined, 0.85, noseScratch);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
  }

  const yawDiff = Math.abs(
    Math.atan2(Math.sin(state.camYaw - Math.PI), Math.cos(state.camYaw - Math.PI)),
  );
  assert.ok(yawDiff < 0.15, `Expected steep target (horizMag~0.18) not to flip yaw, drifted ${yawDiff}`);
});

import {
  computeXzCameraVectors,
  stepWowMotion,
  WowInputState,
} from './swimControls';

function wowNeutralInput(overrides: Partial<WowInputState> = {}): WowInputState {
  return {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
    ascend: false,
    descend: false,
    isLeftMouseDown: false,
    isRightMouseDown: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    targetPos: null,
    ...overrides,
  };
}

test('WoW LMB only: orbits camera 360 degrees without changing character yaw or facing', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, -0.06);
  const initialQuat = state.fishQuat.clone();
  const initialPlayerYaw = state.playerYaw;

  for (let i = 0; i < 12; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({ isLeftMouseDown: true, mouseDeltaX: 60, mouseDeltaY: -15 }),
      1.0,
      0.04,
    );
  }

  // Camera azimuth and pitch changed significantly
  assert.ok(
    Math.abs(state.camYaw - Math.PI) > 0.5,
    'Holding only LMB should orbit camera yaw around hero',
  );
  assert.ok(state.camPitch > -0.06, 'Holding only LMB should adjust camera pitch');
  // Hero body rotation remained strictly locked
  assert.equal(state.playerYaw, initialPlayerYaw);
  assert.ok(initialQuat.angleTo(state.fishQuat) < 1e-4);
});

test('WoW RMB only: orbits camera AND turns character to match horizontal camera look', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);

  for (let i = 0; i < 10; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({ isRightMouseDown: true, mouseDeltaX: 55, mouseDeltaY: 0 }),
      1.0,
      0.04,
    );
  }

  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(state.fishQuat);
  assert.ok(state.camYaw < Math.PI - 0.5, 'RMB should orbit camera yaw right');
  assert.ok(
    Math.abs(state.playerYaw - state.camYaw) < 1e-4,
    'RMB should align playerYaw with horizontal camera yaw',
  );
  assert.ok(nose.x > 0.3, `Expected character nose to turn right toward +X, got x=${nose.x}`);
});

test('WoW LMB + RMB together: auto-runs forward along camera XZ (y=0) and mouse steers course', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0.45);

  for (let i = 0; i < 12; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({
        isLeftMouseDown: true,
        isRightMouseDown: true,
        mouseDeltaX: -45,
        mouseDeltaY: 0,
      }),
      1.0,
      0.04,
    );
  }

  assert.ok(state.velocity.length() > 3.5, 'LMB+RMB should auto-run forward automatically');
  // Camera pitched up (0.45), but LMB+RMB run must project onto XZ plane (y = 0)
  assert.ok(
    Math.abs(state.velocity.y) < 1e-4,
    `Expected XZ auto-run with y=0, got vy=${state.velocity.y}`,
  );
  assert.ok(state.velocity.x < -1.0, 'Steered left with mouse -> velocity moves left (-X)');
});

test('WoW A/D without RMB rotates character yaw; A/D with RMB strafes along rightVector', () => {
  // Without RMB: A rotates left around Y with zero lateral strafe velocity
  const turnState = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  for (let i = 0; i < 10; i++) {
    stepWowMotion(turnState, wowNeutralInput({ turnLeft: true }), 1.0, 0.04);
  }
  assert.ok(turnState.velocity.length() < 1e-6, 'A/D without RMB must rotate, not strafe');
  const turnedNose = new THREE.Vector3(0, 0, 1).applyQuaternion(turnState.fishQuat);
  assert.ok(turnedNose.x < -0.5, `Expected A to rotate character nose left (-X), got x=${turnedNose.x}`);
  const yawDeltaLeft = Math.atan2(
    Math.sin(turnState.playerYaw - Math.PI),
    Math.cos(turnState.playerYaw - Math.PI),
  );
  assert.ok(yawDeltaLeft > 0.3, `Expected positive left yaw delta, got ${yawDeltaLeft}`);

  // With RMB: D strafes along camera rightVector (+X when looking toward -Z), keeps forward facing
  const strafeState = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  for (let i = 0; i < 10; i++) {
    stepWowMotion(
      strafeState,
      wowNeutralInput({ isRightMouseDown: true, turnRight: true }),
      1.0,
      0.04,
    );
  }
  assert.ok(strafeState.velocity.x > 2.5, `Expected D+RMB strafe right (+X), got vx=${strafeState.velocity.x}`);
  assert.ok(Math.abs(strafeState.velocity.z) < 0.05);
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(strafeState.fishQuat);
  assert.ok(nose.z < -0.95, 'Character keeps facing forward along camera while strafing');
});

test('WoW active target lock: slerps face toward target, A/D orbits target, LMB freely orbits camera', () => {
  const targetPos = new THREE.Vector3(0, 3, -6);
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);

  // Orbit right around target (D) while holding LMB to spin camera behind/side
  for (let i = 0; i < 15; i++) {
    const res = stepWowMotion(
      state,
      wowNeutralInput({
        turnRight: true,
        isLeftMouseDown: true,
        mouseDeltaX: 40,
        targetPos,
      }),
      1.0,
      0.04,
    );
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
  }

  // Character orbited sideways around target (+X) while still keeping eyes on target
  assert.ok(state.position.x > 1.5, `Expected D to strafe-orbit right around target, x=${state.position.x}`);
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(state.fishQuat);
  const toTarget = new THREE.Vector3()
    .subVectors(targetPos, state.position)
    .setY(0)
    .normalize();
  assert.ok(
    nose.dot(toTarget) > 0.92,
    `Hero should remain facing target despite A/D strafe & LMB orbit (dot=${nose.dot(toTarget)})`,
  );
  // Camera yaw rotated independently via LMB
  assert.ok(
    Math.abs(state.camYaw - state.playerYaw) > 0.4,
    'LMB should freely orbit camera around hero independently of target lock',
  );
});

test('computeXzCameraVectors computes horizontal forwardVector and rightVector via crossVectors(fwd, up)', () => {
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  cam.position.set(0, 6, 10);
  cam.lookAt(0, 2, -5);
  cam.updateMatrixWorld();

  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  computeXzCameraVectors(cam, Math.PI, fwd, right);

  assert.equal(fwd.y, 0);
  assert.equal(right.y, 0);
  assert.ok(fwd.z < -0.99);
  assert.ok(right.x > 0.99);
});

test('syncMouseButtonMask clears stuck LMB/RMB individually when event.buttons drops a single bit', () => {
  const dragState = {
    isLeftMouseDown: true,
    isRightMouseDown: true,
    lmbDragExceeded: true,
    rmbDragExceeded: true,
    panDragActive: true,
  };

  // Pointer-locked captures buttons separately, must not prematurely clear
  syncMouseButtonMask(dragState, 0, true);
  assert.equal(dragState.isLeftMouseDown, true);
  assert.equal(dragState.isRightMouseDown, true);

  // Releasing RMB while LMB stays pressed (buttons = 1) must clear ONLY RMB + rmbDragExceeded
  syncMouseButtonMask(dragState, 1, false);
  assert.equal(dragState.isLeftMouseDown, true);
  assert.equal(dragState.lmbDragExceeded, true);
  assert.equal(dragState.isRightMouseDown, false);
  assert.equal(dragState.rmbDragExceeded, false);
  assert.equal(dragState.panDragActive, true);

  // Releasing remaining buttons (buttons = 0) clears LMB + panDragActive
  syncMouseButtonMask(dragState, 0, false);
  assert.equal(dragState.isLeftMouseDown, false);
  assert.equal(dragState.lmbDragExceeded, false);
  assert.equal(dragState.panDragActive, false);
});

test('shouldCancelAutopilotForManualInput yields autopilot on any movement key, RMB steering, or virtual stick', () => {
  const idle = {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
    ascend: false,
    descend: false,
    isRightMouseDown: false,
    bothMouseAutorun: false,
    stickActive: false,
  };
  assert.equal(shouldCancelAutopilotForManualInput(idle), false);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, forward: true }), true);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, backward: true }), true);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, turnLeft: true }), true);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, isRightMouseDown: true }), true);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, bothMouseAutorun: true }), true);
  assert.equal(shouldCancelAutopilotForManualInput({ ...idle, stickActive: true }), true);
});

test('stepWowMotion settles tiny residual coasting velocity cleanly to exact zero', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  state.velocity.set(0.02, 0, -0.02);

  const res = stepWowMotion(state, wowNeutralInput(), 1.0, 0.04);
  assert.equal(res.speed, 0);
  assert.equal(state.velocity.length(), 0);
});

test('WoW straight W swim produces zero lateral X drift and ignores LMB-orbited camera yaw', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, -0.16);
  // First orbit camera 90 degrees left with LMB only (character must stay facing -Z)
  for (let i = 0; i < 12; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({ isLeftMouseDown: true, mouseDeltaX: -40 }),
      1.0,
      0.04,
    );
  }
  assert.equal(state.playerYaw, Math.PI);

  // Now release LMB and hold W -> fish moves straight along -Z (x === 0, zero rightward drift)
  for (let i = 0; i < 15; i++) {
    const res = stepWowMotion(state, wowNeutralInput({ forward: true }), 1.0, 0.04);
    state.position.set(
      res.candidatePosition.x,
      res.candidatePosition.y,
      res.candidatePosition.z,
    );
  }
  assert.ok(Math.abs(state.position.x) < 1e-6, `Expected zero X drift, got x=${state.position.x}`);
  assert.ok(state.position.z < 1.5, `Expected forward progress toward -Z, got z=${state.position.z}`);
});

test('WoW quick RMB flick finishes aligning fishQuat to playerYaw even after RMB release', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, -0.16);

  // Single 120px right flick while holding RMB, then immediately release RMB while standing still
  stepWowMotion(
    state,
    wowNeutralInput({ isRightMouseDown: true, mouseDeltaX: 180 }),
    1.0,
    0.016,
  );
  const targetYaw = state.playerYaw;
  assert.ok(targetYaw < Math.PI - 0.5);

  for (let i = 0; i < 20; i++) {
    stepWowMotion(state, wowNeutralInput(), 1.0, 0.02);
  }
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
  const actualYaw = Math.atan2(nose.x, nose.z);
  const diff = Math.abs(
    Math.atan2(Math.sin(actualYaw - targetYaw), Math.cos(actualYaw - targetYaw)),
  );
  assert.ok(diff < 0.01, `Expected fishQuat to converge to playerYaw after RMB release, diff=${diff}`);
});

test('WoW queuedOrbitLeft consumes fast LMB drag released before frame tick without turning fish', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, -0.16);
  const initialQuat = state.fishQuat.clone();

  stepWowMotion(
    state,
    wowNeutralInput({
      isLeftMouseDown: false,
      queuedOrbitLeft: true,
      mouseDeltaX: 160,
      mouseDeltaY: -40,
    }),
    1.0,
    0.04,
  );

  assert.ok(state.camYaw < Math.PI - 0.3, 'Queued LMB drag should orbit camera');
  assert.equal(state.playerYaw, Math.PI, 'Queued LMB drag must not rotate character');
  assert.ok(initialQuat.angleTo(state.fishQuat) < 1e-4);
});

test('WoW queuedOrbitRight aligns hero yaw on fast RMB flick without triggering strafe or autorun', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, -0.16);

  stepWowMotion(
    state,
    wowNeutralInput({
      isRightMouseDown: false,
      queuedOrbitRight: true,
      turnRight: true,
      mouseDeltaX: 160,
      mouseDeltaY: 0,
    }),
    1.0,
    0.04,
  );

  assert.ok(state.camYaw < Math.PI - 0.3, 'Queued RMB drag should orbit camera');
  assert.ok(
    Math.abs(state.playerYaw - state.camYaw) < 1e-4,
    'Queued RMB drag should align playerYaw with camera look',
  );
  // Without RMB currently held, turnRight turns rather than strafing sideways
  assert.ok(state.velocity.length() < 1e-4);
});

test('WoW LMB+RMB releasing LMB keeps RMB steering active and stops autorun cleanly', () => {
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);

  for (let i = 0; i < 8; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({ isLeftMouseDown: true, isRightMouseDown: true }),
      1.0,
      0.04,
    );
  }
  const autorunSpeed = state.velocity.length();
  assert.ok(autorunSpeed > 2.5);

  // Release LMB only; keep RMB held and steer right
  for (let i = 0; i < 6; i++) {
    stepWowMotion(
      state,
      wowNeutralInput({ isLeftMouseDown: false, isRightMouseDown: true, mouseDeltaX: 40 }),
      1.0,
      0.04,
    );
  }
  assert.ok(state.velocity.length() < autorunSpeed, 'Releasing LMB should end autorun thrust');
  assert.ok(state.playerYaw < Math.PI - 0.2, 'Remaining RMB must continue turning character with camera');
});

test('WoW active target lock + backward (S) retreats away from target while still facing target', () => {
  const targetPos = new THREE.Vector3(0, 3, -6);
  const state = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);

  for (let i = 0; i < 12; i++) {
    const res = stepWowMotion(
      state,
      wowNeutralInput({ backward: true, targetPos }),
      1.0,
      0.04,
    );
    state.position.set(res.candidatePosition.x, res.candidatePosition.y, res.candidatePosition.z);
  }

  assert.ok(state.position.z > 5.0, `Expected S to back away from target (+Z), got z=${state.position.z}`);
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(state.fishQuat);
  assert.ok(nose.z < -0.95, `Hero must stay facing target (-Z) while backing away, got nose.z=${nose.z}`);
});

test('swimControls out-parameter reuse matches pure outputs and preserves reference identity', () => {
  const sPure = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  const sReuse = createInitialSwimState(new THREE.Vector3(0, 3, 4), Math.PI, 0);
  const nosePure = new THREE.Vector3();
  const noseReuse = new THREE.Vector3();
  const wowOut = {
    candidatePosition: { x: 0, y: 0, z: 0 },
    noseDir: new THREE.Vector3(),
    speed: 0,
  };
  const wowCandidateRef = wowOut.candidatePosition;
  const wowNoseRef = wowOut.noseDir;

  const wowResPure = stepWowMotion(
    sPure,
    wowNeutralInput({ forward: true, isRightMouseDown: true, mouseDeltaX: 25 }),
    1.1,
    0.03,
    undefined,
    false,
    nosePure,
  );
  const wowResReuse = stepWowMotion(
    sReuse,
    wowNeutralInput({ forward: true, isRightMouseDown: true, mouseDeltaX: 25 }),
    1.1,
    0.03,
    undefined,
    false,
    noseReuse,
    wowOut,
  );
  assert.equal(wowResReuse, wowOut);
  assert.equal(wowResReuse.candidatePosition, wowCandidateRef);
  assert.equal(wowResReuse.noseDir, wowNoseRef);
  assert.deepEqual(wowResReuse.candidatePosition, wowResPure.candidatePosition);
  assert.equal(wowResReuse.speed, wowResPure.speed);
  assert.ok(wowResReuse.noseDir.distanceTo(wowResPure.noseDir) < 1e-12);
  assert.ok(noseReuse.distanceTo(nosePure) < 1e-12);

  const dragOut = { accept: false, exceeded: false, clampedDx: 0, clampedDy: 0 };
  const dragPure = shouldAcceptPointerDragDelta(10, 10, 20, 10, 15, -4, false, 4, 90, 220);
  const dragReuse = shouldAcceptPointerDragDelta(10, 10, 20, 10, 15, -4, false, 4, 90, 220, dragOut);
  assert.equal(dragReuse, dragOut);
  assert.deepEqual(dragReuse, dragPure);

  const stallOut = { bestDistSq: 0, stallSec: 0, abort: false };
  const stallPure = shouldAbortStalledAutopilot(100, 100, 0.4, 0.05, 0.42);
  const stallReuse = shouldAbortStalledAutopilot(100, 100, 0.4, 0.05, 0.42, stallOut);
  assert.equal(stallReuse, stallOut);
  assert.deepEqual(stallReuse, stallPure);
});
