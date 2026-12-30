import * as THREE from 'three';

export interface SwimInputState {
  forward: boolean; // W / ArrowUp / primary hold
  backward: boolean; // S / ArrowDown (brake / reverse)
  turnLeft: boolean; // A / ArrowLeft (yaw left, no strafe)
  turnRight: boolean; // D / ArrowRight (yaw right, no strafe)
  ascend: boolean; // Space
  descend: boolean; // C / Shift / Ctrl
  mouseDeltaX: number; // Accumulated pointer delta X (pixels)
  mouseDeltaY: number; // Accumulated pointer delta Y (pixels)
}

export interface SwimState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  camYaw: number;
  camPitch: number;
  playerYaw: number;
  fishQuat: THREE.Quaternion;
  fishRoll: number;
  turnFlex: number;
}

export interface WowInputState {
  forward: boolean;
  backward: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  ascend: boolean;
  descend: boolean;
  isLeftMouseDown: boolean;
  isRightMouseDown: boolean;
  queuedOrbitLeft?: boolean;
  queuedOrbitRight?: boolean;
  alwaysMouseLook?: boolean;
  mouseDeltaX: number;
  mouseDeltaY: number;
  cameraLookXZ?: THREE.Vector3;
  targetPos?: THREE.Vector3 | null;
}

const _worldUp = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _noseDir = new THREE.Vector3();
const _camFwdXZ = new THREE.Vector3();
const _camRightXZ = new THREE.Vector3();
const _charFwdXZ = new THREE.Vector3();
const _toTargetXZ = new THREE.Vector3();
const _targetRightXZ = new THREE.Vector3();
const _moveDirXZ = new THREE.Vector3();

export function createInitialSwimState(
  pos = new THREE.Vector3(0, 3.0, 4),
  yaw = Math.PI,
  pitch = -0.06,
): SwimState {
  const fwd = computeSwimForward(yaw, pitch);
  const fishQuat = computeFishTargetQuaternion(fwd).clone();
  return {
    position: pos.clone(),
    velocity: new THREE.Vector3(),
    camYaw: yaw,
    camPitch: pitch,
    playerYaw: yaw,
    fishQuat,
    fishRoll: 0,
    turnFlex: 0,
  };
}

export function wrapAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Computes unit forward vector from camera orbit yaw and pitch.
 * At yaw = Math.PI, pitch = 0 -> (0, 0, -1).
 */
export function computeSwimForward(
  yaw: number,
  pitch: number,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const cosP = Math.cos(pitch);
  return out
    .set(Math.sin(yaw) * cosP, Math.sin(pitch), Math.cos(yaw) * cosP)
    .normalize();
}

/**
 * Projects a camera's world forward vector onto the horizontal XZ plane (y = 0)
 * and computes rightVector = crossVectors(forwardVector, UP).
 */
export function computeXzCameraVectors(
  camera: THREE.Camera,
  fallbackYaw: number,
  forwardOut = new THREE.Vector3(),
  rightOut = new THREE.Vector3(),
): void {
  camera.getWorldDirection(forwardOut);
  forwardOut.y = 0;
  if (forwardOut.lengthSq() < 1e-6) {
    forwardOut.set(Math.sin(fallbackYaw), 0, Math.cos(fallbackYaw));
  }
  forwardOut.normalize();
  rightOut.crossVectors(forwardOut, _worldUp).normalize();
}

/**
 * Builds a right-handed orientation quaternion whose local +Z nose aligns with `forward`
 * and local +Y dorsal fin stays upright relative to world Y.
 */
export function computeFishTargetQuaternion(
  forward: THREE.Vector3,
  out = new THREE.Quaternion(),
): THREE.Quaternion {
  _fwd.copy(forward).normalize();
  if (Math.abs(_fwd.y) > 0.985) {
    _fwd.y = Math.sign(_fwd.y) * 0.985;
    _fwd.normalize();
  }
  _right.crossVectors(_worldUp, _fwd).normalize();
  _up.crossVectors(_fwd, _right).normalize();
  _basisMat.makeBasis(_right, _up, _fwd);
  return out.setFromRotationMatrix(_basisMat);
}

export interface SwimTuningOptions {
  mouseSensitivityScale?: number;
  keyTurnSpeedScale?: number;
  invertMouseY?: boolean;
}

const _toTarget = new THREE.Vector3();
const _desiredVel = new THREE.Vector3();
const _parallelVel = new THREE.Vector3();
const _perpVel = new THREE.Vector3();

/**
 * Immediately stops fish momentum and clears banking roll/flex.
 */
export function stopSwimMotion(state: SwimState): void {
  state.velocity.set(0, 0, 0);
  state.fishRoll = 0;
  state.turnFlex = 0;
}

/**
 * Zeroes inward velocity components when clamped against seabed, ceiling, or canyon walls
 * so momentum never piles up into boundaries and causes sticky turning or movement stalls.
 */
export function clampVelocityAgainstBounds(
  state: SwimState,
  candidatePos: { x: number; y: number; z: number },
  clampedPos: { x: number; y: number; z: number },
): void {
  const dx = clampedPos.x - candidatePos.x;
  const dy = clampedPos.y - candidatePos.y;
  const dz = clampedPos.z - candidatePos.z;
  if ((dx > 1e-4 && state.velocity.x < 0) || (dx < -1e-4 && state.velocity.x > 0)) {
    state.velocity.x = 0;
  }
  if ((dy > 1e-4 && state.velocity.y < 0) || (dy < -1e-4 && state.velocity.y > 0)) {
    state.velocity.y = 0;
  }
  if ((dz > 1e-4 && state.velocity.z < 0) || (dz < -1e-4 && state.velocity.z > 0)) {
    state.velocity.z = 0;
  }
}

/**
 * Propels the fish forward along its current nose direction for Boris's Dash Mutation.
 */
export function triggerSwimDash(
  state: SwimState,
  dashSpeed = 20.5,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
  state.velocity.copy(_noseDir).multiplyScalar(dashSpeed);
  return out.copy(_noseDir);
}

/**
 * Advances strict World of Warcraft-style camera, movement, and target-lock physics:
 * - LMB only: orbits camYaw/camPitch 360° around character without changing playerYaw/fishQuat.
 * - RMB only: orbits camera AND rotates character to face horizontal camera direction (unless target-locked).
 * - LMB + RMB: auto-runs forward along camera XZ projection (y = 0); mouse steers run course and camera.
 * - No target: W/S move forward/back along character facing; A/D without RMB rotate character yaw;
 *   A/D with RMB strafe along rightVector while keeping forward facing.
 * - Active target: character smoothly slerps to face target on XZ via Quaternion.slerp;
 *   A/D circle-strafes around target along target's rightVector; LMB still freely orbits camera 360°.
 */
export interface SwimMotionStepResult {
  candidatePosition: { x: number; y: number; z: number };
  noseDir: THREE.Vector3;
  speed: number;
}

export interface AutopilotStepResult extends SwimMotionStepResult {
  arrived: boolean;
}

export interface PointerDragDeltaCheckResult {
  accept: boolean;
  exceeded: boolean;
  clampedDx: number;
  clampedDy: number;
}

export interface AutopilotStallCheckResult {
  bestDistSq: number;
  stallSec: number;
  abort: boolean;
}

function writeSwimMotionStepResult(
  x: number,
  y: number,
  z: number,
  noseDirSource: THREE.Vector3,
  speed: number,
  noseOut?: THREE.Vector3,
  out?: SwimMotionStepResult,
): SwimMotionStepResult {
  if (out) {
    out.candidatePosition.x = x;
    out.candidatePosition.y = y;
    out.candidatePosition.z = z;
    if (noseOut && noseOut !== out.noseDir) {
      noseOut.copy(noseDirSource);
      out.noseDir.copy(noseDirSource);
    } else {
      out.noseDir.copy(noseDirSource);
    }
    out.speed = speed;
    return out;
  }
  return {
    candidatePosition: { x, y, z },
    noseDir: (noseOut ?? new THREE.Vector3()).copy(noseDirSource),
    speed,
  };
}

function writeAutopilotStepResult(
  x: number,
  y: number,
  z: number,
  noseDirSource: THREE.Vector3,
  speed: number,
  arrived: boolean,
  noseOut?: THREE.Vector3,
  out?: AutopilotStepResult,
): AutopilotStepResult {
  if (out) {
    out.candidatePosition.x = x;
    out.candidatePosition.y = y;
    out.candidatePosition.z = z;
    if (noseOut && noseOut !== out.noseDir) {
      noseOut.copy(noseDirSource);
      out.noseDir.copy(noseDirSource);
    } else {
      out.noseDir.copy(noseDirSource);
    }
    out.speed = speed;
    out.arrived = arrived;
    return out;
  }
  return {
    candidatePosition: { x, y, z },
    noseDir: (noseOut ?? new THREE.Vector3()).copy(noseDirSource),
    speed,
    arrived,
  };
}

export function stepWowMotion(
  state: SwimState,
  input: WowInputState,
  speedMultiplier: number,
  dt: number,
  tuning?: SwimTuningOptions,
  dashBoostActive = false,
  noseOut?: THREE.Vector3,
  out?: SwimMotionStepResult,
): SwimMotionStepResult {
  const sensScale = tuning?.mouseSensitivityScale ?? 1.0;
  const turnScale = tuning?.keyTurnSpeedScale ?? 1.0;
  const ySign = tuning?.invertMouseY ? -1 : 1;

  const mouseSensitivity = 0.0032 * sensScale;
  const keyYawSpeed = 2.35 * turnScale;
  const maxPitch = 1.42;

  const rawMdx = Number.isFinite(input.mouseDeltaX) ? input.mouseDeltaX : 0;
  const rawMdy = Number.isFinite(input.mouseDeltaY) ? input.mouseDeltaY : 0;
  const clampedMdx = THREE.MathUtils.clamp(rawMdx, -360, 360);
  const clampedMdy = THREE.MathUtils.clamp(rawMdy, -360, 360);

  const mouseOrbitActive =
    input.isLeftMouseDown ||
    input.isRightMouseDown ||
    !!input.queuedOrbitLeft ||
    !!input.queuedOrbitRight ||
    !!input.alwaysMouseLook;

  const prevCamYaw = state.camYaw;
  if (mouseOrbitActive) {
    state.camYaw = wrapAngleRad(state.camYaw - clampedMdx * mouseSensitivity);
    state.camPitch = THREE.MathUtils.clamp(
      state.camPitch - clampedMdy * mouseSensitivity * ySign,
      -maxPitch,
      maxPitch,
    );
  }

  // Horizontal camera forward & right vectors projected onto XZ (y = 0)
  if (
    !mouseOrbitActive &&
    input.cameraLookXZ &&
    input.cameraLookXZ.x * input.cameraLookXZ.x + input.cameraLookXZ.z * input.cameraLookXZ.z >
      1e-6
  ) {
    _camFwdXZ.set(input.cameraLookXZ.x, 0, input.cameraLookXZ.z).normalize();
  } else {
    _camFwdXZ.set(Math.sin(state.camYaw), 0, Math.cos(state.camYaw)).normalize();
  }
  _camRightXZ.crossVectors(_camFwdXZ, _worldUp).normalize();

  const bothMouseButtons = input.isLeftMouseDown && input.isRightMouseDown;
  const rightMouseHeld = input.isRightMouseDown;
  const alignCharacterToCamera = rightMouseHeld || !!input.queuedOrbitRight;
  const hasTarget = !!input.targetPos;
  const keyTurn = (input.turnLeft ? 1 : 0) - (input.turnRight ? 1 : 0);
  const strafeSign = (input.turnRight ? 1 : 0) - (input.turnLeft ? 1 : 0);

  const prevPlayerYaw = state.playerYaw;
  let activeStrafe = 0;

  if (hasTarget && input.targetPos) {
    // Target lock: always smoothly slerp character orientation toward target on XZ plane
    _toTargetXZ.set(
      input.targetPos.x - state.position.x,
      0,
      input.targetPos.z - state.position.z,
    );
    if (_toTargetXZ.lengthSq() > 1e-6) {
      _toTargetXZ.normalize();
    } else {
      _toTargetXZ.set(Math.sin(state.playerYaw), 0, Math.cos(state.playerYaw)).normalize();
    }
    _targetRightXZ.crossVectors(_toTargetXZ, _worldUp).normalize();

    computeFishTargetQuaternion(_toTargetXZ, _targetQuat);
    const slerpAlpha = 1 - Math.exp(-10.5 * dt);
    state.fishQuat.slerp(_targetQuat, slerpAlpha);
    _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
    state.playerYaw = Math.atan2(_noseDir.x, _noseDir.z);

    // Build XZ movement vector: A/D orbits sideways around target via target rightVector
    _moveDirXZ.set(0, 0, 0);
    if (bothMouseButtons && !input.backward && !input.forward) {
      _moveDirXZ.add(_camFwdXZ);
    } else {
      if (input.forward || bothMouseButtons) {
        _moveDirXZ.add(bothMouseButtons ? _camFwdXZ : _toTargetXZ);
      }
      if (input.backward) {
        _moveDirXZ.addScaledVector(_toTargetXZ, -0.78);
      }
    }
    if (strafeSign !== 0) {
      _moveDirXZ.addScaledVector(_targetRightXZ, strafeSign);
      activeStrafe = strafeSign;
    }
  } else {
    // Free mode (no target)
    if (alignCharacterToCamera) {
      // RMB (or LMB+RMB): align character facing with horizontal camera look direction
      state.playerYaw = Math.atan2(_camFwdXZ.x, _camFwdXZ.z);
      _charFwdXZ.copy(_camFwdXZ);
    } else {
      // No RMB: A/D rotates character around Y axis
      if (keyTurn !== 0) {
        state.playerYaw = wrapAngleRad(state.playerYaw + keyTurn * keyYawSpeed * dt);
        // When LMB is NOT held, camera smoothly follows keyboard turns; LMB locks camera angle
        if (!input.isLeftMouseDown && !input.queuedOrbitLeft && !input.alwaysMouseLook) {
          state.camYaw = wrapAngleRad(state.camYaw + keyTurn * keyYawSpeed * dt);
        }
      }
      _charFwdXZ.set(Math.sin(state.playerYaw), 0, Math.cos(state.playerYaw)).normalize();
    }

    // Check if body orientation still needs to converge onto playerYaw (e.g. after quick RMB flick)
    _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
    const currentNoseYaw = Math.atan2(_noseDir.x, _noseDir.z);
    const yawDiverged = Math.abs(wrapAngleRad(currentNoseYaw - state.playerYaw)) > 1e-3;

    // Subtle hydrodynamic pitch visual cue from vertical velocity without altering XZ control
    const isActivelyOrienting =
      alignCharacterToCamera ||
      keyTurn !== 0 ||
      input.forward ||
      input.backward ||
      state.velocity.lengthSq() > 1e-4 ||
      yawDiverged;
    if (isActivelyOrienting) {
      const visualPitch = THREE.MathUtils.clamp(state.velocity.y * 0.055, -0.35, 0.35);
      const cosVP = Math.cos(visualPitch);
      _fwd
        .set(_charFwdXZ.x * cosVP, Math.sin(visualPitch), _charFwdXZ.z * cosVP)
        .normalize();
      computeFishTargetQuaternion(_fwd, _targetQuat);
      const turnAlpha = 1 - Math.exp(-(alignCharacterToCamera ? 24.0 : 16.0) * dt);
      state.fishQuat.slerp(_targetQuat, turnAlpha);
    }
    _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();

    // Build XZ movement vector
    _moveDirXZ.set(0, 0, 0);
    if (bothMouseButtons) {
      // LMB + RMB: auto-run forward along camera XZ projection (y = 0)
      if (input.backward) {
        _moveDirXZ.addScaledVector(_charFwdXZ, -0.75);
      } else {
        _moveDirXZ.add(_camFwdXZ);
      }
    } else {
      if (input.forward) {
        _moveDirXZ.add(_charFwdXZ);
      }
      if (input.backward) {
        _moveDirXZ.addScaledVector(_charFwdXZ, -0.75);
      }
    }

    // A/D with RMB held -> strafe along camera rightVector; without RMB -> turned yaw above
    if (rightMouseHeld && strafeSign !== 0) {
      _moveDirXZ.addScaledVector(_camRightXZ, strafeSign);
      activeStrafe = strafeSign;
    }
  }

  // Organic banking roll & body spine flex from turn velocity and strafing
  const playerYawVel = THREE.MathUtils.clamp(
    wrapAngleRad(state.playerYaw - prevPlayerYaw) / Math.max(dt, 0.001),
    -4.5,
    4.5,
  );
  const camYawVel = THREE.MathUtils.clamp(
    wrapAngleRad(state.camYaw - prevCamYaw) / Math.max(dt, 0.001),
    -4.2,
    4.2,
  );
  const activeYawVel = rightMouseHeld ? camYawVel : playerYawVel;
  const targetRoll = THREE.MathUtils.clamp(
    -activeYawVel * 0.14 + activeStrafe * 0.24,
    -0.58,
    0.58,
  );
  state.fishRoll = THREE.MathUtils.damp(state.fishRoll, targetRoll, 7.6, dt);

  const targetFlex = THREE.MathUtils.clamp(
    activeYawVel * 0.075 - activeStrafe * 0.12,
    -0.32,
    0.32,
  );
  state.turnFlex = THREE.MathUtils.damp(state.turnFlex, targetFlex, 8.2, dt);

  const swimAccel = 29 * speedMultiplier;
  if (_moveDirXZ.lengthSq() > 1e-6) {
    _moveDirXZ.normalize();
    state.velocity.addScaledVector(_moveDirXZ, swimAccel * dt);
  }

  // Vertical swim trim (Space / C / Ctrl)
  const vertTrim = (input.ascend ? 1 : 0) - (input.descend ? 1 : 0);
  if (vertTrim !== 0) {
    state.velocity.y += vertTrim * swimAccel * 0.72 * dt;
  }

  // Viscous underwater drag
  const waterDrag = Math.exp(-3.1 * dt);
  state.velocity.multiplyScalar(waterDrag);

  const maxSpeed = (dashBoostActive ? 20.5 : 10.8) * speedMultiplier;
  if (state.velocity.lengthSq() > maxSpeed * maxSpeed) {
    state.velocity.setLength(maxSpeed);
  }
  if (_moveDirXZ.lengthSq() <= 1e-6 && vertTrim === 0 && state.velocity.lengthSq() < 0.0025) {
    state.velocity.set(0, 0, 0);
  }

  return writeSwimMotionStepResult(
    state.position.x + state.velocity.x * dt,
    state.position.y + state.velocity.y * dt,
    state.position.z + state.velocity.z * dt,
    _noseDir,
    state.velocity.length(),
    noseOut,
    out,
  );
}

/**
 * Advances Subnautica-style swimming physics:
 * - Mouse deltas and A/D rotate the camera orbit yaw/pitch (no lateral strafe).
 * - Fish smoothly slerps toward camera forward look direction (quaternion.slerp).
 * - W applies thrust strictly along the fish's nose; releasing W glides smoothly under water drag.
 * - S brakes forward momentum rapidly, then gently reverses.
 * - Turning induces organic banking roll (left turn dips left fin, right turn dips right fin).
 */
export function stepSwimMotion(
  state: SwimState,
  input: SwimInputState,
  speedMultiplier: number,
  dt: number,
  tuning?: SwimTuningOptions,
  dashBoostActive = false,
  noseOut?: THREE.Vector3,
  out?: SwimMotionStepResult,
): SwimMotionStepResult {
  const sensScale = tuning?.mouseSensitivityScale ?? 1.0;
  const turnScale = tuning?.keyTurnSpeedScale ?? 1.0;
  const ySign = tuning?.invertMouseY ? -1 : 1;

  const mouseSensitivity = 0.0032 * sensScale;
  const keyYawSpeed = 2.15 * turnScale;
  const maxPitch = 1.05;

  const keyTurn = (input.turnLeft ? 1 : 0) - (input.turnRight ? 1 : 0);
  const prevCamYaw = state.camYaw;

  const rawMdx = Number.isFinite(input.mouseDeltaX) ? input.mouseDeltaX : 0;
  const rawMdy = Number.isFinite(input.mouseDeltaY) ? input.mouseDeltaY : 0;
  const clampedMdx = THREE.MathUtils.clamp(rawMdx, -90, 90);
  const clampedMdy = THREE.MathUtils.clamp(rawMdy, -90, 90);

  state.camYaw = wrapAngleRad(
    state.camYaw -
      clampedMdx * mouseSensitivity +
      keyTurn * keyYawSpeed * dt,
  );
  state.camPitch = THREE.MathUtils.clamp(
    state.camPitch - clampedMdy * mouseSensitivity * ySign,
    -maxPitch,
    maxPitch,
  );

  // Target orientation from camera sightline (center screen reticle)
  const lookDir = computeSwimForward(state.camYaw, state.camPitch, _fwd);
  computeFishTargetQuaternion(lookDir, _targetQuat);

  // Smooth quaternion slerp for organic underwater turning weight
  const slerpAlpha = 1 - Math.exp(-7.5 * dt);
  state.fishQuat.slerp(_targetQuat, slerpAlpha);

  // Actual fish nose direction in world space (local +Z)
  _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();

  // Compute banking roll & body bend from yaw angular velocity + heading error
  const fishYaw = Math.atan2(_noseDir.x, _noseDir.z);
  const yawError = wrapAngleRad(state.camYaw - fishYaw);
  const camYawVel = THREE.MathUtils.clamp(
    wrapAngleRad(state.camYaw - prevCamYaw) / Math.max(dt, 0.001),
    -4.2,
    4.2,
  );

  // Positive roll around +Z dips -X (right fin); negative roll dips +X (left fin)
  const targetRoll = THREE.MathUtils.clamp(
    -yawError * 0.95 - camYawVel * 0.16,
    -0.62,
    0.62,
  );
  state.fishRoll = THREE.MathUtils.damp(state.fishRoll, targetRoll, 7.2, dt);

  const targetFlex = THREE.MathUtils.clamp(yawError * 0.45 + camYawVel * 0.06, -0.32, 0.32);
  state.turnFlex = THREE.MathUtils.damp(state.turnFlex, targetFlex, 8.0, dt);

  // Thrust (W) and Braking / Reverse (S) along the fish's nose
  const swimAccel = 27 * speedMultiplier;
  const forwardSpeed = state.velocity.dot(_noseDir);

  if (input.forward) {
    state.velocity.addScaledVector(_noseDir, swimAccel * dt);
  }

  if (input.backward) {
    if (forwardSpeed > 0.45) {
      // Rapid hydrodynamic braking when swimming forward
      const brakeDrag = Math.exp(-8.5 * dt);
      state.velocity.multiplyScalar(brakeDrag);
    } else {
      // Gentle reverse thrust once slowed
      state.velocity.addScaledVector(_noseDir, -swimAccel * 0.45 * dt);
    }
  }

  // Optional vertical trim (Space / C)
  const vertTrim = (input.ascend ? 1 : 0) - (input.descend ? 1 : 0);
  if (vertTrim !== 0) {
    state.velocity.y += vertTrim * swimAccel * 0.72 * dt;
  }

  // Viscous water drag: smooth glide when W is released
  const waterDrag = Math.exp(-2.85 * dt);
  state.velocity.multiplyScalar(waterDrag);

  const maxSpeed = (dashBoostActive ? 20.5 : 10.8) * speedMultiplier;
  if (state.velocity.lengthSq() > maxSpeed * maxSpeed) {
    state.velocity.setLength(maxSpeed);
  }

  return writeSwimMotionStepResult(
    state.position.x + state.velocity.x * dt,
    state.position.y + state.velocity.y * dt,
    state.position.z + state.velocity.z * dt,
    _noseDir,
    state.velocity.length(),
    noseOut,
    out,
  );
}

/**
 * Steers the fish smoothly toward a 3D double-click target point and stops cleanly on arrival.
 * Damps tangential velocity perpendicular to target so close-range arrivals never orbit in circles.
 * Camera orbit gently follows unless the player is actively panning with the mouse.
 */
export function stepAutopilotMotion(
  state: SwimState,
  target: THREE.Vector3,
  mouseDeltaX: number,
  mouseDeltaY: number,
  speedMultiplier: number,
  dt: number,
  tuning?: SwimTuningOptions,
  arrivalRadius = 0.85,
  noseOut?: THREE.Vector3,
  out?: AutopilotStepResult,
): AutopilotStepResult {
  _toTarget.subVectors(target, state.position);
  const dist = _toTarget.length();
  const horizDist = Math.hypot(_toTarget.x, _toTarget.z);
  const nearVerticalArrived =
    horizDist < Math.min(0.65, arrivalRadius * 0.78) &&
    Math.abs(_toTarget.y) < Math.max(1.35, arrivalRadius * 1.6);

  if (dist <= arrivalRadius || nearVerticalArrived) {
    state.velocity.set(0, 0, 0);
    state.fishRoll = THREE.MathUtils.damp(state.fishRoll, 0, 10, dt);
    state.turnFlex = THREE.MathUtils.damp(state.turnFlex, 0, 10, dt);
    _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
    return writeAutopilotStepResult(
      state.position.x,
      state.position.y,
      state.position.z,
      _noseDir,
      0,
      true,
      noseOut,
      out,
    );
  }

  const dirToTarget = _toTarget.multiplyScalar(1 / dist);
  _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
  const currentFishYaw = Math.atan2(_noseDir.x, _noseDir.z);
  const horizMag = Math.hypot(dirToTarget.x, dirToTarget.z);
  // Prevent ±180 deg gimbal flip & micro-orbiting when target lies steeply above or below the fish
  const desiredYaw =
    horizMag < 0.28 ? currentFishYaw : Math.atan2(dirToTarget.x, dirToTarget.z);
  const yawWeight =
    horizMag < 0.28 ? 0 : THREE.MathUtils.clamp((horizMag - 0.28) / (0.45 - 0.28), 0, 1);
  const desiredPitch = THREE.MathUtils.clamp(
    Math.asin(THREE.MathUtils.clamp(dirToTarget.y, -0.94, 0.94)),
    -1.05,
    1.05,
  );

  // Allow optional manual mouse look during autopilot, otherwise smoothly align camera behind swim path
  const clampedMdx = THREE.MathUtils.clamp(Number.isFinite(mouseDeltaX) ? mouseDeltaX : 0, -90, 90);
  const clampedMdy = THREE.MathUtils.clamp(Number.isFinite(mouseDeltaY) ? mouseDeltaY : 0, -90, 90);
  if (Math.abs(clampedMdx) > 0.01 || Math.abs(clampedMdy) > 0.01) {
    const sensScale = tuning?.mouseSensitivityScale ?? 1.0;
    const ySign = tuning?.invertMouseY ? -1 : 1;
    const mouseSensitivity = 0.0032 * sensScale;
    state.camYaw = wrapAngleRad(state.camYaw - clampedMdx * mouseSensitivity);
    state.camPitch = THREE.MathUtils.clamp(
      state.camPitch - clampedMdy * mouseSensitivity * ySign,
      -1.05,
      1.05,
    );
  } else {
    const yawDiff = wrapAngleRad(desiredYaw - state.camYaw) * yawWeight;
    const camFollow = 1 - Math.exp(-3.4 * dt);
    state.camYaw = wrapAngleRad(state.camYaw + yawDiff * camFollow);
    state.camPitch = THREE.MathUtils.damp(state.camPitch, desiredPitch, 3.4, dt);
  }

  // Smooth quaternion slerp toward stabilized heading (never twist yaw when swimming nearly straight up/down)
  const quatAimDir =
    horizMag < 0.28
      ? computeSwimForward(desiredYaw, desiredPitch, _desiredVel)
      : dirToTarget;
  computeFishTargetQuaternion(quatAimDir, _targetQuat);
  const turnRate = dist < 3.0 ? 12.5 : 8.5;
  const slerpAlpha = 1 - Math.exp(-turnRate * dt);
  state.fishQuat.slerp(_targetQuat, slerpAlpha);

  _noseDir.set(0, 0, 1).applyQuaternion(state.fishQuat).normalize();
  const fishYaw = Math.atan2(_noseDir.x, _noseDir.z);
  state.playerYaw = fishYaw;
  const yawError = wrapAngleRad(desiredYaw - fishYaw) * yawWeight;

  const targetRoll = THREE.MathUtils.clamp(-yawError * 0.95, -0.62, 0.62);
  state.fishRoll = THREE.MathUtils.damp(state.fishRoll, targetRoll, 7.2, dt);

  const targetFlex = THREE.MathUtils.clamp(yawError * 0.5, -0.32, 0.32);
  state.turnFlex = THREE.MathUtils.damp(state.turnFlex, targetFlex, 8.0, dt);

  // Proportional arrival speed + aggressive lateral slip damping prevents circling near target
  const maxSpeed = 10.2 * speedMultiplier;
  const slowZone = 3.8;
  const targetSpeed =
    dist < slowZone
      ? Math.max(0.85, maxSpeed * (dist / slowZone))
      : maxSpeed;

  const vDot = state.velocity.dot(dirToTarget);
  _parallelVel.copy(dirToTarget).multiplyScalar(Math.max(0, vDot));
  _perpVel.copy(state.velocity).addScaledVector(dirToTarget, -vDot);

  const perpDecay = Math.exp(-(dist < slowZone ? 20.0 : 11.0) * dt);
  _perpVel.multiplyScalar(perpDecay);

  _desiredVel.copy(dirToTarget).multiplyScalar(targetSpeed);
  const velLerp = 1 - Math.exp(-8.5 * dt);
  _parallelVel.lerp(_desiredVel, velLerp);
  state.velocity.copy(_parallelVel).add(_perpVel);

  // Prevent overshooting past target in a single sub-step
  const stepTravel = state.velocity.length() * dt;
  if (stepTravel >= dist - arrivalRadius * 0.5) {
    state.velocity.set(0, 0, 0);
    return writeAutopilotStepResult(
      target.x,
      target.y,
      target.z,
      _noseDir,
      0,
      true,
      noseOut,
      out,
    );
  }

  return writeAutopilotStepResult(
    state.position.x + state.velocity.x * dt,
    state.position.y + state.velocity.y * dt,
    state.position.z + state.velocity.z * dt,
    _noseDir,
    state.velocity.length(),
    false,
    noseOut,
    out,
  );
}

/**
 * Filters micro-jitter before drag threshold (4px) and rejects single-frame pointer warp spikes
 * (e.g. window focus change or pointer-lock warp) that could cause sudden camera/fish spinning.
 */
export function shouldAcceptPointerDragDelta(
  originX: number,
  originY: number,
  clientX: number,
  clientY: number,
  dx: number,
  dy: number,
  alreadyExceeded: boolean,
  thresholdPx = 4,
  maxStepPx = 90,
  spikeMaxPx = 220,
  out?: PointerDragDeltaCheckResult,
): PointerDragDeltaCheckResult {
  const res: PointerDragDeltaCheckResult = out ?? {
    accept: false,
    exceeded: false,
    clampedDx: 0,
    clampedDy: 0,
  };
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    res.accept = false;
    res.exceeded = alreadyExceeded;
    res.clampedDx = 0;
    res.clampedDy = 0;
    return res;
  }
  const exceeded =
    alreadyExceeded || Math.hypot(clientX - originX, clientY - originY) >= thresholdPx;
  if (!exceeded) {
    res.accept = false;
    res.exceeded = false;
    res.clampedDx = 0;
    res.clampedDy = 0;
    return res;
  }
  if (Math.abs(dx) > spikeMaxPx || Math.abs(dy) > spikeMaxPx) {
    res.accept = false;
    res.exceeded = true;
    res.clampedDx = 0;
    res.clampedDy = 0;
    return res;
  }
  res.accept = true;
  res.exceeded = true;
  res.clampedDx = THREE.MathUtils.clamp(dx, -maxStepPx, maxStepPx);
  res.clampedDy = THREE.MathUtils.clamp(dy, -maxStepPx, maxStepPx);
  return res;
}

/**
 * Verifies whether the mouse button used for hold-to-swim is still physically pressed
 * according to PointerEvent.buttons, preventing permanently stuck LMB/MMB/RMB hold states
 * when pointerup is swallowed by pointer lock, context menus, overlays, or leaving the frame.
 */
export function isHoldButtonSynced(
  holdButton: number | null,
  eventButtons: number,
  isPointerLocked: boolean,
): boolean {
  if (holdButton === null) return false;
  if (isPointerLocked) return true;
  const mask =
    holdButton === 0 ? 1 : holdButton === 1 ? 4 : holdButton === 2 ? 2 : 0;
  if (mask === 0) return false;
  return (eventButtons & mask) !== 0;
}

export interface MouseButtonDragState {
  isLeftMouseDown: boolean;
  isRightMouseDown: boolean;
  lmbDragExceeded: boolean;
  rmbDragExceeded: boolean;
  panDragActive: boolean;
}

/**
 * Synchronizes tracked LMB/RMB/pan button flags individually against PointerEvent.buttons
 * so releasing a single button outside the canvas/iframe (e.g. LMB+RMB -> only LMB left down)
 * immediately clears the released button instead of leaving bothMouseAutorun stuck.
 */
export function syncMouseButtonMask(
  state: MouseButtonDragState,
  eventButtons: number,
  isPointerLocked: boolean,
): void {
  if (isPointerLocked) return;
  if ((eventButtons & 1) === 0 && state.isLeftMouseDown) {
    state.isLeftMouseDown = false;
    state.lmbDragExceeded = false;
  }
  if ((eventButtons & 2) === 0 && state.isRightMouseDown) {
    state.isRightMouseDown = false;
    state.rmbDragExceeded = false;
  }
  if ((eventButtons & 7) === 0 && state.panDragActive) {
    state.panDragActive = false;
  }
}

export interface ManualOverrideCheck {
  forward: boolean;
  backward: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  ascend: boolean;
  descend: boolean;
  isRightMouseDown: boolean;
  bothMouseAutorun: boolean;
  stickActive: boolean;
}

/**
 * Returns true whenever intentional manual movement or RMB steering is active so
 * double-click autopilot immediately yields control back to the player.
 */
export function shouldCancelAutopilotForManualInput(
  input: ManualOverrideCheck,
): boolean {
  return (
    input.forward ||
    input.backward ||
    input.turnLeft ||
    input.turnRight ||
    input.ascend ||
    input.descend ||
    input.isRightMouseDown ||
    input.bothMouseAutorun ||
    input.stickActive
  );
}

/**
 * Tracks whether autopilot is making meaningful progress toward its destination.
 * If the fish stays blocked against terrain, the liner hull, or a closed gate without
 * getting closer for `maxStallSec`, aborts autopilot so the fish stops cleanly.
 */
export function shouldAbortStalledAutopilot(
  bestDistSq: number,
  currentDistSq: number,
  stallSec: number,
  dt: number,
  maxStallSec = 0.42,
  out?: AutopilotStallCheckResult,
): AutopilotStallCheckResult {
  const res: AutopilotStallCheckResult = out ?? {
    bestDistSq: 0,
    stallSec: 0,
    abort: false,
  };
  const bestDist = Math.sqrt(Math.max(0, bestDistSq));
  const currentDist = Math.sqrt(Math.max(0, currentDistSq));
  if (!Number.isFinite(bestDist) || currentDist < bestDist - 0.05) {
    res.bestDistSq = currentDistSq;
    res.stallSec = 0;
    res.abort = false;
    return res;
  }
  const nextStall = stallSec + Math.max(0, dt);
  res.bestDistSq = bestDistSq;
  res.stallSec = nextStall;
  res.abort = nextStall >= maxStallSec;
  return res;
}

export interface CameraRigOffset {
  distance: number;
  panX: number;
  panY: number;
}

export const DEFAULT_CAMERA_DISTANCE = 8.2;
export const MIN_CAMERA_DISTANCE = 4.0;
export const MAX_CAMERA_DISTANCE = 18.5;

export function createDefaultCameraOffset(): CameraRigOffset {
  return {
    distance: DEFAULT_CAMERA_DISTANCE,
    panX: 0,
    panY: 0,
  };
}

export function clampCameraZoom(distance: number): number {
  if (!Number.isFinite(distance)) return DEFAULT_CAMERA_DISTANCE;
  return THREE.MathUtils.clamp(distance, MIN_CAMERA_DISTANCE, MAX_CAMERA_DISTANCE);
}

export function applyCameraPanDelta(
  offset: CameraRigOffset,
  dxPixels: number,
  dyPixels: number,
): CameraRigOffset {
  const sensitivity = 0.0085;
  return {
    distance: offset.distance,
    panX: THREE.MathUtils.clamp(offset.panX - dxPixels * sensitivity, -3.8, 3.8),
    panY: THREE.MathUtils.clamp(offset.panY + dyPixels * sensitivity, -2.4, 2.4),
  };
}

const _camRightVec = new THREE.Vector3();

export function computeOrbitCameraVectors(
  playerPos: THREE.Vector3,
  lookDir: THREE.Vector3,
  offset: CameraRigOffset,
  desiredPosOut: THREE.Vector3,
  lookTargetOut: THREE.Vector3,
): void {
  _camRightVec.crossVectors(lookDir, _worldUp);
  if (_camRightVec.lengthSq() < 1e-5) {
    _camRightVec.set(1, 0, 0);
  } else {
    _camRightVec.normalize();
  }

  const dist = clampCameraZoom(offset.distance);
  desiredPosOut.set(
    playerPos.x - lookDir.x * dist + _camRightVec.x * offset.panX,
    playerPos.y - lookDir.y * dist + 1.45 + offset.panY,
    playerPos.z - lookDir.z * dist + _camRightVec.z * offset.panX,
  );

  lookTargetOut.set(
    playerPos.x + lookDir.x * 14.0 + _camRightVec.x * offset.panX,
    playerPos.y + lookDir.y * 14.0 + 0.35 + offset.panY,
    playerPos.z + lookDir.z * 14.0 + _camRightVec.z * offset.panX,
  );
}

