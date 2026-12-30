import * as THREE from 'three';
import { getCachedEyeIrisTexture } from './textures';

export type CharacterUpdateLOD = 'full' | 'reduced' | 'minimal';
export type CharacterMood = 'calm' | 'curious' | 'talking' | 'happy' | 'sad' | 'alarmed';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface EyeGazeAngles {
  yaw: number;
  pitch: number;
}

export interface ExpressiveEyeUnit {
  socket: THREE.Group;
  pupilGroup: THREE.Group;
  pupilMesh: THREE.Mesh;
  irisMat: THREE.MeshStandardMaterial;
  eyelidTop: THREE.Mesh;
  eyelidBottom: THREE.Mesh;
  eyebrow: THREE.Mesh;
  baseBrowY: number;
  baseScale: number;
}

export interface ExpressiveEyePair {
  left: ExpressiveEyeUnit;
  right: ExpressiveEyeUnit;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
}

export interface EyeExpressionOptions {
  mood?: CharacterMood;
  talk01?: number;
  squint01?: number;
  saccadeYaw?: number;
  saccadePitch?: number;
}

export interface FacialExpressionPose {
  mouthOpen01: number;
  upperLipLift: number;
  lipSmile: number;
  cheekPuff01: number;
  browRaise: number;
  browTiltZ: number;
  browFurrow: number;
  lidSquint01: number;
  pupilScale: number;
  headTiltZ: number;
  headNodX: number;
  saccadeYaw: number;
  saccadePitch: number;
}

export interface HeroSwimPose {
  tailYaw: number;
  bodyWaveYaw: number;
  pectoralLeftRoll: number;
  pectoralRightRoll: number;
  pectoralSweepYaw: number;
  dorsalTilt: number;
  gillFlare: number;
  mouthOpen01: number;
  headCounterYaw: number;
  bodyRoll: number;
}

export interface HeroMultiSegmentPose extends HeroSwimPose {
  midSpineYaw: number;
  peduncleYaw: number;
  bodyPitch: number;
  finRayAngles: [number, number, number, number];
  upperLipLift: number;
  lipSmile: number;
  jawDropRad: number;
  barbelSway: number;
  pelvicTrimPitch: number;
  dorsalWaveZ: number;
}

export interface ShrimpPose {
  abdomenCurlX: number;
  tailFanPitchX: number;
  antennaYaw: number;
  antennaPitch: number;
  swimmeretPhase: number;
  hoverOffsetY: number;
}

export interface WhaleSwimPose {
  flukePitchX: number;
  leftFlipperRollZ: number;
  rightFlipperRollZ: number;
  flipperSweepY: number;
  bodyPitchX: number;
  bodyRollZ: number;
}

export interface CrabGaitPose {
  shellBobY: number;
  shellRoll: number;
  clawRaiseL: number;
  clawRaiseR: number;
  pincerOpenL: number;
  pincerOpenR: number;
  legStrides: number[];
  mandibleOpen01: number;
  eyeSwivelY: number;
}

export interface MultiJointCrabGaitPose extends CrabGaitPose {
  kneeBends: number[];
  torsoPitch: number;
  elbowPitchL: number;
  elbowPitchR: number;
  wristTwistL: number;
  wristTwistR: number;
  antennaeWave: number;
}

export interface TurtleFlipperKinematics {
  shoulderLiftL: number;
  shoulderSweepL: number;
  elbowTwistL: number;
  shoulderLiftR: number;
  shoulderSweepR: number;
  elbowTwistR: number;
  neckExtend: number;
  headNod: number;
}

export interface TentacleJointAngles {
  basePitch: number;
  baseYaw: number;
  midCurl: number;
  tipWhip: number;
  spreadRoll: number;
}

/**
 * Determines CPU animation fidelity tier by squared camera distance so distant
 * actors keep smooth silhouettes while skipping fine eye/finger micro-kinematics.
 */
export function getCharacterUpdateLOD(distanceSq: number): CharacterUpdateLOD {
  if (distanceSq < 1024) return 'full'; // < 32 m
  if (distanceSq < 4096) return 'reduced'; // 32–64 m
  return 'minimal'; // > 64 m
}

/**
 * Natural organic blinking envelope (0 = eyes open, 1 = eyelids closed).
 * Wide-eyed alarm suppresses blinking while calm idling blinks every ~3.4–4.6s.
 */
export function computeBlinkClosed01(
  timeSec: number,
  seedOffset = 0,
  alarmLevel = 0,
): number {
  if (alarmLevel > 0.55) {
    return 0;
  }
  const period = 3.8 + Math.abs(Math.sin(seedOffset * 1.7)) * 1.1;
  const phase = (((timeSec + seedOffset) % period) + period) % period;
  const blinkDur = 0.17;
  if (phase > blinkDur) {
    return 0;
  }
  const u = phase / blinkDur;
  return Math.sin(u * Math.PI);
}

/**
 * Computes realistic lip/jaw/beak opening (0..1) from speech timer, singing pulse,
 * and gentle gill/mouth breathing cycle.
 */
export function computeDialogueMouthOpen(
  talkTimerSec: number,
  simTimeSec: number,
  singingPulse01 = 0,
  seedOffset = 0,
): number {
  const breath = 0.08 + 0.07 * Math.sin(simTimeSec * 2.1 + seedOffset);
  if (singingPulse01 > 0.04) {
    const singOsc =
      0.52 +
      0.32 * Math.sin(simTimeSec * 9.5 + seedOffset) +
      0.16 * Math.sin(simTimeSec * 15.2);
    return Math.max(0, Math.min(1, breath + singOsc * singingPulse01));
  }
  if (talkTimerSec <= 0) {
    return Math.max(0, Math.min(0.28, breath));
  }
  const envelope = Math.min(1, talkTimerSec * 2.4);
  const syllable =
    0.5 +
    0.34 * Math.sin(simTimeSec * 13.5 + seedOffset * 2.3) +
    0.16 * Math.cos(simTimeSec * 21.0 + seedOffset);
  return Math.max(0, Math.min(1, breath + syllable * 0.72 * envelope));
}

/**
 * Full-face emotional acting solver: upper/lower lip articulation, brow raise/furrow/tilt,
 * joyful or fearful lid squint, pupil dilation, head expressiveness, and micro-saccades.
 */
export function computeFacialExpressionPose(
  simTimeSec: number,
  talkTimerSec: number,
  singPulse01: number,
  alarm01: number,
  mood: CharacterMood = 'calm',
  seedOffset = 0,
  out?: FacialExpressionPose,
): FacialExpressionPose {
  const mouthOpen01 = computeDialogueMouthOpen(
    talkTimerSec,
    simTimeSec,
    singPulse01,
    seedOffset,
  );
  const talkEnv = talkTimerSec > 0 ? Math.min(1, talkTimerSec * 2.2) : 0;
  const moodSmile = mood === 'happy' ? 0.85 : mood === 'curious' ? 0.3 : mood === 'sad' ? -0.45 : mood === 'alarmed' ? -0.35 : 0.1;
  const upperLipLift =
    mouthOpen01 * 0.48 +
    (mood === 'happy' ? 0.16 : 0) +
    talkEnv * 0.12 * Math.abs(Math.sin(simTimeSec * 11.2 + seedOffset));
  const lipSmile = moodSmile + talkEnv * 0.14 * Math.sin(simTimeSec * 4.8 + seedOffset);

  const cheekPuff01 =
    alarm01 * 0.7 +
    singPulse01 * 0.35 +
    (mood === 'happy' ? 0.25 : 0) +
    0.08 * Math.sin(simTimeSec * 2.3 + seedOffset);

  let browRaise = 0.04 * Math.sin(simTimeSec * 1.4 + seedOffset);
  let browTiltZ = 0; // + tilts outer brow down (angry/curious), - tilts inner brow up (sad)
  let browFurrow = 0;
  let lidSquint01 = 0;
  let pupilScale = 1.0;

  if (mood === 'alarmed' || alarm01 > 0.5) {
    browRaise += 0.55;
    browTiltZ = -0.22;
    pupilScale = 1.32;
  } else if (mood === 'happy') {
    browRaise += 0.28 + 0.06 * Math.sin(simTimeSec * 3.1 + seedOffset);
    browTiltZ = -0.06;
    lidSquint01 = 0.26;
    pupilScale = 1.14;
  } else if (mood === 'sad') {
    browRaise += 0.12;
    browTiltZ = -0.32;
    lidSquint01 = 0.18;
    pupilScale = 0.92;
  } else if (mood === 'curious') {
    browRaise += 0.34;
    browTiltZ = 0.16;
    pupilScale = 1.12;
  } else if (mood === 'talking' || talkEnv > 0.15) {
    browRaise += 0.22 * talkEnv + 0.1 * Math.sin(simTimeSec * 6.4 + seedOffset);
    browTiltZ = 0.08 * Math.sin(simTimeSec * 3.2 + seedOffset);
    pupilScale = 1.08;
  } else {
    browFurrow = 0.05;
  }

  const headTiltZ =
    mood === 'curious'
      ? 0.14 * Math.sin(simTimeSec * 1.3 + seedOffset)
      : mood === 'sad'
        ? -0.09
        : 0.05 * Math.sin(simTimeSec * 1.8 + seedOffset) * (0.4 + talkEnv * 0.8);
  const headNodX =
    talkEnv * 0.08 * Math.sin(simTimeSec * 7.2 + seedOffset) +
    (mood === 'sad' ? 0.1 : mood === 'happy' ? -0.04 : 0);

  // Subtle organic ocular micro-saccades
  const saccadeYaw =
    Math.sin(simTimeSec * 2.7 + seedOffset) * 0.035 +
    Math.sin(simTimeSec * 6.9 + seedOffset * 1.9) * 0.018;
  const saccadePitch =
    Math.cos(simTimeSec * 2.1 + seedOffset) * 0.025 +
    Math.cos(simTimeSec * 5.3 + seedOffset * 1.4) * 0.012;
  const clampedCheek = Math.max(0, Math.min(1, cheekPuff01));

  if (out) {
    out.mouthOpen01 = mouthOpen01;
    out.upperLipLift = upperLipLift;
    out.lipSmile = lipSmile;
    out.cheekPuff01 = clampedCheek;
    out.browRaise = browRaise;
    out.browTiltZ = browTiltZ;
    out.browFurrow = browFurrow;
    out.lidSquint01 = lidSquint01;
    out.pupilScale = pupilScale;
    out.headTiltZ = headTiltZ;
    out.headNodX = headNodX;
    out.saccadeYaw = saccadeYaw;
    out.saccadePitch = saccadePitch;
    return out;
  }

  return {
    mouthOpen01,
    upperLipLift,
    lipSmile,
    cheekPuff01: clampedCheek,
    browRaise,
    browTiltZ,
    browFurrow,
    lidSquint01,
    pupilScale,
    headTiltZ,
    headNodX,
    saccadeYaw,
    saccadePitch,
  };
}

const TWO_PI = Math.PI * 2;

function wrapAngleRad(a: number): number {
  if (!Number.isFinite(a)) return 0;
  let res = a % TWO_PI;
  if (res > Math.PI) res -= TWO_PI;
  else if (res < -Math.PI) res += TWO_PI;
  return res;
}

/**
 * Computes clamped local eye gaze yaw & pitch toward a world-space target
 * relative to a character facing `selfYawRad` (+Z forward).
 */
export function computeEyeGazeAngles(
  selfPos: Vec3Like,
  selfYawRad: number,
  targetPos: Vec3Like,
  maxYawRad = 0.42,
  maxPitchRad = 0.28,
  out?: EyeGazeAngles,
): EyeGazeAngles {
  const dx = targetPos.x - selfPos.x;
  const dy = targetPos.y - selfPos.y;
  const dz = targetPos.z - selfPos.z;
  const horizSq = dx * dx + dz * dz;
  const finite = Number.isFinite(horizSq) && Number.isFinite(dy) && Number.isFinite(selfYawRad);
  const horiz = finite ? Math.sqrt(horizSq) : 0;
  if (!finite || (horiz < 0.001 && Math.abs(dy) < 0.001)) {
    if (out) {
      out.yaw = 0;
      out.pitch = 0;
      return out;
    }
    return { yaw: 0, pitch: 0 };
  }
  const worldYaw = Math.atan2(dx, dz);
  const relYaw = wrapAngleRad(worldYaw - selfYawRad);
  const worldPitch = -Math.atan2(dy, Math.max(0.05, horiz));
  const yaw = Math.max(-maxYawRad, Math.min(maxYawRad, relYaw));
  const pitch = Math.max(-maxPitchRad, Math.min(maxPitchRad, worldPitch));
  if (out) {
    out.yaw = yaw;
    out.pitch = pitch;
    return out;
  }
  return { yaw, pitch };
}

/**
 * Full-body natural swimming mechanics for Mama Fish & fish NPCs:
 * tail propulsive phase, counter-yaw head stability, pectoral feathering, gill breathing, and Call singing jaw.
 */
export function computeHeroSwimPose(
  speedMag: number,
  turnFlex: number,
  pitchVel: number,
  simTimeSec: number,
  isDashing: boolean,
  callPulse01: number,
  out?: HeroSwimPose,
): HeroSwimPose {
  const speedNorm = Math.min(1.8, speedMag / 7.2);
  const freq = (isDashing ? 8.8 : 3.2) + speedMag * 1.08;
  const wave = Math.sin(simTimeSec * freq);
  const waveLag = Math.sin(simTimeSec * freq - 0.85);
  const amp = (isDashing ? 0.56 : 0.28) + speedNorm * 0.16;

  const tailYaw = wave * amp - turnFlex * 0.62;
  const bodyWaveYaw = waveLag * (0.09 + speedNorm * 0.06) + turnFlex * 0.24;
  const pectoralWave = Math.sin(simTimeSec * (3.6 + speedNorm * 2.2));
  const turnBrakeDiff = turnFlex * 0.24;
  const pectoralLeftRoll =
    pectoralWave * (0.2 + speedNorm * 0.12) + pitchVel * 0.14 - turnBrakeDiff;
  const pectoralRightRoll =
    -pectoralWave * (0.2 + speedNorm * 0.12) + pitchVel * 0.14 - turnBrakeDiff;
  const pectoralSweepYaw =
    Math.cos(simTimeSec * (3.6 + speedNorm * 2.2)) * 0.14 - turnFlex * 0.28;
  const dorsalTilt = -Math.abs(turnFlex) * 0.26 + waveLag * 0.075 - pitchVel * 0.04;
  const gillBreath =
    0.06 +
    0.055 * Math.sin(simTimeSec * 2.4) +
    speedNorm * 0.055 +
    callPulse01 * 0.14;
  const mouthOpen01 = computeDialogueMouthOpen(0, simTimeSec, callPulse01, 0.4);
  const headCounterYaw = -wave * (0.045 + speedNorm * 0.03) + turnFlex * 0.16;
  const bodyRoll = -turnFlex * 0.38 + waveLag * 0.048;

  if (out) {
    out.tailYaw = tailYaw;
    out.bodyWaveYaw = bodyWaveYaw;
    out.pectoralLeftRoll = pectoralLeftRoll;
    out.pectoralRightRoll = pectoralRightRoll;
    out.pectoralSweepYaw = pectoralSweepYaw;
    out.dorsalTilt = dorsalTilt;
    out.gillFlare = gillBreath;
    out.mouthOpen01 = mouthOpen01;
    out.headCounterYaw = headCounterYaw;
    out.bodyRoll = bodyRoll;
    return out;
  }

  return {
    tailYaw,
    bodyWaveYaw,
    pectoralLeftRoll,
    pectoralRightRoll,
    pectoralSweepYaw,
    dorsalTilt,
    gillFlare: gillBreath,
    mouthOpen01,
    headCounterYaw,
    bodyRoll,
  };
}

/**
 * Enhanced 3-stage spine S-wave, climbing/diving pitch, 4-ray pectoral finger feathering,
 * and facial lip/jaw singing articulation for Mama Fish.
 */
export function computeHeroMultiSegmentPose(
  speedMag: number,
  turnFlex: number,
  pitchVel: number,
  simTimeSec: number,
  isDashing: boolean,
  callPulse01: number,
  isBraking = false,
  out?: HeroMultiSegmentPose,
): HeroMultiSegmentPose {
  const base = computeHeroSwimPose(
    speedMag,
    turnFlex,
    pitchVel,
    simTimeSec,
    isDashing,
    callPulse01,
    out,
  );
  const speedNorm = Math.min(1.8, speedMag / 7.2);
  const freq = (isDashing ? 8.8 : 3.2) + speedMag * 1.08;
  const sMid = Math.sin(simTimeSec * freq - 0.52);
  const sPed = Math.sin(simTimeSec * freq - 1.18);
  const sTail = Math.sin(simTimeSec * freq - 1.72);

  const midSpineYaw = sMid * (0.06 + speedNorm * 0.055) + turnFlex * 0.28;
  const peduncleYaw = sPed * (0.14 + speedNorm * 0.11) + turnFlex * 0.42;
  const tailYaw = sTail * ((isDashing ? 0.56 : 0.28) + speedNorm * 0.16) - turnFlex * 0.55;

  // Pitch dive/climb + braking hydrofoil flare with 4-ray traveling propagation
  const bodyPitch = THREE.MathUtils.clamp(-pitchVel * 0.06, -0.34, 0.34) + (isBraking ? -0.16 : 0);
  const rayPhaseBase = simTimeSec * (isBraking ? 2.6 : 3.8 + speedNorm * 2.4);
  const rayAmp = isBraking ? 0.32 : (isDashing ? 0.24 : 0.14) + speedNorm * 0.09;
  const turnFeatherBias = Math.abs(turnFlex) * 0.08;
  const ray0 = Math.sin(rayPhaseBase) * rayAmp + turnFeatherBias * 0.4;
  const ray1 = Math.sin(rayPhaseBase - 0.35) * rayAmp * 1.08 + turnFeatherBias * 0.7;
  const ray2 = Math.sin(rayPhaseBase - 0.7) * rayAmp * 1.15 + turnFeatherBias;
  const ray3 = Math.sin(rayPhaseBase - 1.05) * rayAmp * 1.22 + turnFeatherBias * 1.25;

  const upperLipLift = base.mouthOpen01 * 0.24 + callPulse01 * 0.16;
  const lipSmile = 0.18 + callPulse01 * 0.26 - (isBraking ? 0.1 : 0);
  const jawDropRad = base.mouthOpen01 * 0.44;
  const barbelSway =
    Math.sin(simTimeSec * (3.1 + speedNorm * 2.6)) * (0.14 + speedNorm * 0.16) -
    turnFlex * 0.35 +
    callPulse01 * 0.12;
  const pelvicTrimPitch =
    -0.82 +
    THREE.MathUtils.clamp(-pitchVel * 0.08, -0.35, 0.35) +
    (isBraking ? 0.36 : 0) -
    (isDashing ? 0.14 : 0);
  const dorsalWaveZ = sMid * (0.08 + speedNorm * 0.06) - turnFlex * 0.24;

  if (out) {
    out.tailYaw = tailYaw;
    out.midSpineYaw = midSpineYaw;
    out.peduncleYaw = peduncleYaw;
    out.bodyPitch = bodyPitch;
    out.finRayAngles[0] = ray0;
    out.finRayAngles[1] = ray1;
    out.finRayAngles[2] = ray2;
    out.finRayAngles[3] = ray3;
    out.upperLipLift = upperLipLift;
    out.lipSmile = lipSmile;
    out.jawDropRad = jawDropRad;
    out.barbelSway = barbelSway;
    out.pelvicTrimPitch = pelvicTrimPitch;
    out.dorsalWaveZ = dorsalWaveZ;
    return out;
  }

  return {
    ...base,
    tailYaw,
    midSpineYaw,
    peduncleYaw,
    bodyPitch,
    finRayAngles: [ray0, ray1, ray2, ray3],
    upperLipLift,
    lipSmile,
    jawDropRad,
    barbelSway,
    pelvicTrimPitch,
    dorsalWaveZ,
  };
}

export interface HeroSecondaryDynamicsState {
  midSpineYaw: number;
  midSpineVel: number;
  peduncleYaw: number;
  peduncleVel: number;
  tailYaw: number;
  tailVel: number;
  bodyPitch: number;
  bodyPitchVel: number;
  dorsalWaveZ: number;
  dorsalVel: number;
  barbelSway: number;
  barbelVel: number;
  pelvicTrimPitch: number;
  pelvicVel: number;
  barbelTrailPitchBias: number;
  prevSpeed: number;
  initialized: boolean;
}

export function createHeroSecondaryDynamicsState(): HeroSecondaryDynamicsState {
  return {
    midSpineYaw: 0,
    midSpineVel: 0,
    peduncleYaw: 0,
    peduncleVel: 0,
    tailYaw: 0,
    tailVel: 0,
    bodyPitch: 0,
    bodyPitchVel: 0,
    dorsalWaveZ: 0,
    dorsalVel: 0,
    barbelSway: 0,
    barbelVel: 0,
    pelvicTrimPitch: -0.82,
    pelvicVel: 0,
    barbelTrailPitchBias: 0,
    prevSpeed: 0,
    initialized: false,
  };
}

export function resetHeroSecondaryDynamicsState(state: HeroSecondaryDynamicsState): void {
  state.midSpineYaw = 0;
  state.midSpineVel = 0;
  state.peduncleYaw = 0;
  state.peduncleVel = 0;
  state.tailYaw = 0;
  state.tailVel = 0;
  state.bodyPitch = 0;
  state.bodyPitchVel = 0;
  state.dorsalWaveZ = 0;
  state.dorsalVel = 0;
  state.barbelSway = 0;
  state.barbelVel = 0;
  state.pelvicTrimPitch = -0.82;
  state.pelvicVel = 0;
  state.barbelTrailPitchBias = 0;
  state.prevSpeed = 0;
  state.initialized = false;
}

/**
 * Applies spring-damped hydrodynamic follow-through, turn whip transfer, and acceleration drag
 * onto a `HeroMultiSegmentPose` in-place with zero heap allocations.
 */
export function stepHeroSecondaryDynamics(
  state: HeroSecondaryDynamicsState,
  pose: HeroMultiSegmentPose,
  speedMag: number,
  turnFlex: number,
  dt: number,
): number {
  const safeDt = Number.isFinite(dt) ? Math.min(0.05, Math.max(0, dt)) : 0;
  const speed = Number.isFinite(speedMag) ? Math.max(0, speedMag) : 0;
  const turn = Number.isFinite(turnFlex) ? Math.max(-1.5, Math.min(1.5, turnFlex)) : 0;

  if (!state.initialized || safeDt <= 0) {
    state.midSpineYaw = pose.midSpineYaw;
    state.midSpineVel = 0;
    state.peduncleYaw = pose.peduncleYaw;
    state.peduncleVel = 0;
    state.tailYaw = pose.tailYaw;
    state.tailVel = 0;
    state.bodyPitch = pose.bodyPitch;
    state.bodyPitchVel = 0;
    state.dorsalWaveZ = pose.dorsalWaveZ;
    state.dorsalVel = 0;
    state.barbelSway = pose.barbelSway;
    state.barbelVel = 0;
    state.pelvicTrimPitch = pose.pelvicTrimPitch;
    state.pelvicVel = 0;
    state.barbelTrailPitchBias = Math.min(0.42, speed * 0.032);
    state.prevSpeed = speed;
    state.initialized = true;
    return state.barbelTrailPitchBias;
  }

  const accel = Math.max(-18, Math.min(18, (speed - state.prevSpeed) / Math.max(0.004, safeDt)));
  state.prevSpeed = speed;

  // Fluid drag transfers longitudinal acceleration into pitch trim, tail kick, pelvic flare & trailing barbels
  const pitchTarget = pose.bodyPitch - accel * 0.009;
  const peduncleTarget = pose.peduncleYaw + turn * 0.11;
  const tailTarget = pose.tailYaw - turn * 0.14 - accel * 0.012;
  const pelvicTarget = pose.pelvicTrimPitch + (accel < -2.5 ? 0.14 : 0);

  // Integrate springs with 20ms max substeps for numerical stability across variable framerates
  const steps = safeDt > 0.02 ? 2 : 1;
  const h = safeDt / steps;
  for (let s = 0; s < steps; s++) {
    state.midSpineVel += (140 * (pose.midSpineYaw - state.midSpineYaw) - 18 * state.midSpineVel) * h;
    state.midSpineYaw += state.midSpineVel * h;

    state.peduncleVel += (115 * (peduncleTarget - state.peduncleYaw) - 14 * state.peduncleVel) * h;
    state.peduncleYaw += state.peduncleVel * h;

    state.tailVel += (96 * (tailTarget - state.tailYaw) - 11.5 * state.tailVel) * h;
    state.tailYaw += state.tailVel * h;

    state.bodyPitchVel += (82 * (pitchTarget - state.bodyPitch) - 12 * state.bodyPitchVel) * h;
    state.bodyPitch += state.bodyPitchVel * h;

    state.dorsalVel += (78 * (pose.dorsalWaveZ - state.dorsalWaveZ) - 10.5 * state.dorsalVel) * h;
    state.dorsalWaveZ += state.dorsalVel * h;

    state.barbelVel += (62 * (pose.barbelSway - state.barbelSway) - 8.8 * state.barbelVel) * h;
    state.barbelSway += state.barbelVel * h;

    state.pelvicVel += (72 * (pelvicTarget - state.pelvicTrimPitch) - 11 * state.pelvicVel) * h;
    state.pelvicTrimPitch += state.pelvicVel * h;
  }

  const targetTrailBias = Math.min(0.46, speed * 0.036 + Math.max(0, accel) * 0.012);
  state.barbelTrailPitchBias = THREE.MathUtils.damp(
    state.barbelTrailPitchBias,
    targetTrailBias,
    9,
    safeDt,
  );

  pose.midSpineYaw = state.midSpineYaw;
  pose.peduncleYaw = state.peduncleYaw;
  pose.tailYaw = state.tailYaw;
  pose.bodyPitch = state.bodyPitch;
  pose.dorsalWaveZ = state.dorsalWaveZ;
  pose.barbelSway = state.barbelSway;
  pose.pelvicTrimPitch = state.pelvicTrimPitch;
  return state.barbelTrailPitchBias;
}

/**
 * Articulated shrimp crustacean swim posture: abdomen curl, rapid tail-fan snap on panic,
 * sensory antenna sweep, and metachronal swimmeret paddle phase.
 */
export function computeShrimpFlockPose(
  simTimeSec: number,
  index: number,
  panic01 = 0,
  out?: ShrimpPose,
): ShrimpPose {
  const p = Math.max(0, Math.min(1, panic01));
  const freq = 4.6 + p * 8.4;
  const phase = simTimeSec * freq + index * 1.15;
  const abdomenCurlX = -0.12 + Math.sin(phase) * (0.14 + p * 0.34);
  const tailFanPitchX = Math.sin(phase - 0.8) * (0.22 + p * 0.52);
  const antennaYaw = Math.sin(simTimeSec * (2.4 + p * 3.0) + index * 0.9) * (0.22 + p * 0.25);
  const antennaPitch = Math.cos(simTimeSec * 2.9 + index * 1.3) * 0.14;
  const swimmeretPhase = simTimeSec * (11.0 + p * 14.0) + index * 0.7;
  const hoverOffsetY = Math.sin(simTimeSec * 2.2 + index * 1.4) * (0.06 + p * 0.09);

  if (out) {
    out.abdomenCurlX = abdomenCurlX;
    out.tailFanPitchX = tailFanPitchX;
    out.antennaYaw = antennaYaw;
    out.antennaPitch = antennaPitch;
    out.swimmeretPhase = swimmeretPhase;
    out.hoverOffsetY = hoverOffsetY;
    return out;
  }

  return {
    abdomenCurlX,
    tailFanPitchX,
    antennaYaw,
    antennaPitch,
    swimmeretPhase,
    hoverOffsetY,
  };
}

/**
 * Slow majestic baleen whale undulation: dorsoventral tail fluke stroke, wing-like pectoral sweep,
 * and deep oceanic body pitch/roll counterbalancing.
 */
export function computeWhaleSwimPose(
  simTimeSec: number,
  singingBoost01 = 0,
  out?: WhaleSwimPose,
): WhaleSwimPose {
  const s = Math.max(0, Math.min(1, singingBoost01));
  const cycle = simTimeSec * (0.85 + s * 0.25);
  const flukePitchX = Math.sin(cycle) * (0.28 + s * 0.1);
  const flipperWave = Math.sin(cycle - 0.9);
  const leftFlipperRollZ = -0.18 + flipperWave * 0.16;
  const rightFlipperRollZ = 0.18 - flipperWave * 0.16;
  const flipperSweepY = Math.cos(cycle - 0.6) * 0.11;
  const bodyPitchX = Math.sin(cycle + 0.5) * 0.045;
  const bodyRollZ = Math.sin(simTimeSec * 0.32) * 0.04;

  if (out) {
    out.flukePitchX = flukePitchX;
    out.leftFlipperRollZ = leftFlipperRollZ;
    out.rightFlipperRollZ = rightFlipperRollZ;
    out.flipperSweepY = flipperSweepY;
    out.bodyPitchX = bodyPitchX;
    out.bodyRollZ = bodyRollZ;
    return out;
  }

  return {
    flukePitchX,
    leftFlipperRollZ,
    rightFlipperRollZ,
    flipperSweepY,
    bodyPitchX,
    bodyRollZ,
  };
}

/**
 * Multi-joint crab walking legs, gesturing pincer claws, shell bobbing,
 * eyestalk swivel, and mandible talking motion.
 */
export function computeCrabGaitPose(
  simTimeSec: number,
  moveSpeed: number,
  talkTimerSec: number,
  isCritiquing = false,
  seedOffset = 0,
  out?: CrabGaitPose,
): CrabGaitPose {
  const gaitSpeed = 2.6 + moveSpeed * 2.2 + (talkTimerSec > 0 ? 1.4 : 0);
  const legStrides: number[] = out ? out.legStrides : new Array(6);
  if (legStrides.length !== 6) legStrides.length = 6;
  const amp = 0.14 + Math.min(0.28, moveSpeed * 0.15);
  for (let i = 0; i < 6; i++) {
    const tripodPhase = i % 2 === 0 ? 0 : Math.PI;
    legStrides[i] =
      Math.sin(simTimeSec * gaitSpeed + tripodPhase + i * 0.42 + seedOffset) * amp;
  }

  const talkBoost = talkTimerSec > 0 ? 1 : 0;
  const gestureFreq = isCritiquing ? 4.2 : 3.1;
  const clawRaiseL =
    0.12 +
    Math.sin(simTimeSec * gestureFreq + seedOffset) * (0.14 + talkBoost * 0.24);
  const clawRaiseR =
    0.12 +
    Math.cos(simTimeSec * (gestureFreq * 0.92) + seedOffset + 0.7) *
      (0.14 + talkBoost * 0.22);
  const pincerOpenL =
    0.08 +
    Math.max(0, Math.sin(simTimeSec * (4.8 + talkBoost * 4.5) + seedOffset)) *
      (0.18 + talkBoost * 0.36);
  const pincerOpenR =
    0.08 +
    Math.max(0, Math.cos(simTimeSec * (4.4 + talkBoost * 4.2) + seedOffset)) *
      (0.18 + talkBoost * 0.34);
  const shellBobY = Math.sin(simTimeSec * 2.4 + seedOffset) * 0.032;
  const shellRoll = Math.sin(simTimeSec * 1.9 + seedOffset) * 0.055;
  const mandibleOpen01 = computeDialogueMouthOpen(talkTimerSec, simTimeSec, 0, seedOffset);
  const eyeSwivelY = Math.sin(simTimeSec * 1.5 + seedOffset) * 0.14;

  if (out) {
    out.shellBobY = shellBobY;
    out.shellRoll = shellRoll;
    out.clawRaiseL = clawRaiseL;
    out.clawRaiseR = clawRaiseR;
    out.pincerOpenL = pincerOpenL;
    out.pincerOpenR = pincerOpenR;
    out.mandibleOpen01 = mandibleOpen01;
    out.eyeSwivelY = eyeSwivelY;
    return out;
  }

  return {
    shellBobY,
    shellRoll,
    clawRaiseL,
    clawRaiseR,
    pincerOpenL,
    pincerOpenR,
    legStrides,
    mandibleOpen01,
    eyeSwivelY,
  };
}

/**
 * Enhanced 2-joint arthropod leg (coxa+knee), torso lean, wrist & thumb/index claw manipulation,
 * and emotional debate/fencing-salute gestures for Hermit & Critic Crabs.
 */
export function computeMultiJointCrabGaitPose(
  simTimeSec: number,
  moveSpeed: number,
  talkTimerSec: number,
  mood: CharacterMood = 'calm',
  isCritiquing = false,
  seedOffset = 0,
  out?: MultiJointCrabGaitPose,
): MultiJointCrabGaitPose {
  const base = computeCrabGaitPose(
    simTimeSec,
    moveSpeed,
    talkTimerSec,
    isCritiquing,
    seedOffset,
    out,
  );
  const gaitSpeed = 2.6 + moveSpeed * 2.2 + (talkTimerSec > 0 ? 1.4 : 0);
  const kneeBends: number[] = out ? out.kneeBends : new Array(6);
  if (kneeBends.length !== 6) kneeBends.length = 6;
  for (let i = 0; i < 6; i++) {
    const tripodPhase = i % 2 === 0 ? 0 : Math.PI;
    const liftPhase = Math.cos(
      simTimeSec * gaitSpeed + tripodPhase + i * 0.42 + seedOffset,
    );
    kneeBends[i] = -0.35 + Math.max(0, liftPhase) * (0.28 + moveSpeed * 0.18);
  }

  const talkBoost = talkTimerSec > 0 ? 1 : 0;
  const expressive = isCritiquing || mood === 'talking' || mood === 'happy';
  const torsoPitch =
    (mood === 'sad' ? 0.12 : -0.04) +
    Math.min(0.16, moveSpeed * 0.14) +
    Math.sin(simTimeSec * 2.4 + seedOffset) * 0.03;

  const elbowPitchL =
    -0.25 +
    Math.sin(simTimeSec * (expressive ? 3.8 : 2.1) + seedOffset) *
      (0.18 + talkBoost * 0.25);
  const elbowPitchR =
    -0.25 +
    Math.cos(simTimeSec * (expressive ? 3.5 : 2.0) + seedOffset + 0.5) *
      (0.18 + talkBoost * 0.25);
  const wristTwistL =
    Math.sin(simTimeSec * 4.4 + seedOffset) * (0.22 + talkBoost * 0.34);
  const wristTwistR =
    Math.cos(simTimeSec * 4.1 + seedOffset) * (0.22 + talkBoost * 0.34);
  const antennaeWave =
    Math.sin(simTimeSec * 4.8 + seedOffset) * 0.24 + (mood === 'alarmed' ? 0.3 : 0);

  if (out) {
    out.torsoPitch = torsoPitch;
    out.elbowPitchL = elbowPitchL;
    out.elbowPitchR = elbowPitchR;
    out.wristTwistL = wristTwistL;
    out.wristTwistR = wristTwistR;
    out.antennaeWave = antennaeWave;
    return out;
  }

  return {
    ...base,
    kneeBends,
    torsoPitch,
    elbowPitchL,
    elbowPitchR,
    wristTwistL,
    wristTwistR,
    antennaeWave,
  };
}

/**
 * Sea turtle figure-8 underwater "flight" flipper stroke + telescoping neck & head posture.
 */
export function computeTurtleFlipperKinematics(
  simTimeSec: number,
  swimSpeed01: number,
  turnFlex = 0,
  mood: CharacterMood = 'calm',
  out?: TurtleFlipperKinematics,
): TurtleFlipperKinematics {
  const freq = 2.4 + swimSpeed01 * 2.2;
  const amp = 0.34 + swimSpeed01 * 0.18;
  const ph = simTimeSec * freq;

  const turnDiff = THREE.MathUtils.clamp(turnFlex, -1, 1);
  const shoulderLiftL = Math.sin(ph) * amp * (1 - turnDiff * 0.18);
  const shoulderSweepL = Math.cos(ph) * (amp * 0.65) - turnDiff * 0.26;
  const elbowTwistL = Math.sin(ph - 0.72) * (amp * 0.82) - turnDiff * 0.12;

  const shoulderLiftR = -Math.sin(ph + 0.18) * amp * (1 + turnDiff * 0.18);
  const shoulderSweepR = -Math.cos(ph + 0.18) * (amp * 0.65) - turnDiff * 0.26;
  const elbowTwistR = -Math.sin(ph - 0.54) * (amp * 0.82) + turnDiff * 0.12;

  const neckExtend =
    mood === 'curious' || mood === 'talking'
      ? 0.16
      : mood === 'sad'
        ? -0.06
        : 0.05 + 0.04 * Math.sin(simTimeSec * 1.4);
  const headNod =
    mood === 'happy'
      ? Math.sin(simTimeSec * 3.2) * 0.08
      : Math.sin(simTimeSec * 1.6) * 0.04;

  if (out) {
    out.shoulderLiftL = shoulderLiftL;
    out.shoulderSweepL = shoulderSweepL;
    out.elbowTwistL = elbowTwistL;
    out.shoulderLiftR = shoulderLiftR;
    out.shoulderSweepR = shoulderSweepR;
    out.elbowTwistR = elbowTwistR;
    out.neckExtend = neckExtend;
    out.headNod = headNod;
    return out;
  }

  return {
    shoulderLiftL,
    shoulderSweepL,
    elbowTwistL,
    shoulderLiftR,
    shoulderSweepR,
    elbowTwistR,
    neckExtend,
    headNod,
  };
}

/**
 * Realistic 3-segment curling tentacle kinematics for Boris, Squid Predator,
 * and Mildred oral arms (traveling sinusoidal wave from root -> mid -> tip).
 */
export function computeOctopusTentacleSegmentAngles(
  armIndex: number,
  totalArms: number,
  simTimeSec: number,
  speedMag: number,
  reach01: number,
  talkTimerSec = 0,
  out?: TentacleJointAngles,
): TentacleJointAngles {
  const phase = (armIndex / Math.max(1, totalArms)) * Math.PI * 2;
  const talkEnergy = talkTimerSec > 0 && armIndex < 2 ? 0.32 : 0;
  const freq = 2.1 + Math.min(3.5, speedMag * 0.45) + reach01 * 2.2;
  const amp = 0.22 + reach01 * 0.36 + talkEnergy;

  const basePitch =
    -0.25 * reach01 + Math.sin(simTimeSec * freq + phase) * amp * 0.75;
  const baseYaw =
    Math.cos(simTimeSec * (freq * 0.78) + phase * 1.3) *
    (0.18 + talkEnergy * 0.65);
  const midCurl =
    0.24 -
    reach01 * 0.48 +
    Math.sin(simTimeSec * freq + phase - 0.9) * amp * 0.95;
  const tipWhip =
    0.18 -
    reach01 * 0.55 +
    Math.sin(simTimeSec * freq + phase - 1.75) * amp * 1.25;
  const spreadRoll = reach01 * 0.42 + Math.sin(simTimeSec * 1.6 + phase) * 0.08;

  if (out) {
    out.basePitch = basePitch;
    out.baseYaw = baseYaw;
    out.midCurl = midCurl;
    out.tipWhip = tipWhip;
    out.spreadRoll = spreadRoll;
    return out;
  }

  return { basePitch, baseYaw, midCurl, tipWhip, spreadRoll };
}

/**
 * Reusable detailed dual eye rig with sclera, colored iris, dilating pupil,
 * specular wet cornea, articulated top & bottom eyelids, and 3D sculpted eyebrows.
 */
export function createExpressiveEyePair(options: {
  radius: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  irisColorHex: string;
  irisEmissiveHex?: string;
  pupilColorHex?: string;
  eyelidColorHex: string;
  eyebrowColorHex?: string;
  lowQuality?: boolean;
  slitPupil?: boolean;
}): ExpressiveEyePair {
  const {
    radius,
    offsetX,
    offsetY,
    offsetZ,
    irisColorHex,
    irisEmissiveHex = '#10242c',
    pupilColorHex = '#04080c',
    eyelidColorHex,
    eyebrowColorHex = eyelidColorHex,
    lowQuality = false,
    slitPupil = false,
  } = options;

  const seg = lowQuality ? 8 : 12;
  const scleraGeo = new THREE.SphereGeometry(radius, seg, seg);
  const irisGeo = new THREE.SphereGeometry(radius * 0.64, seg, seg);
  const pupilGeo = new THREE.SphereGeometry(radius * 0.38, seg, seg);
  const corneaGeo = new THREE.SphereGeometry(radius * 1.06, seg, seg);
  const lidGeo = new THREE.SphereGeometry(
    radius * 1.12,
    seg,
    seg,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.52,
  );
  const browGeo = new THREE.CapsuleGeometry(radius * 0.14, radius * 1.25, 3, 6);
  browGeo.rotateZ(Math.PI / 2);

  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9fb,
    roughness: 0.22,
    metalness: 0.02,
  });
  const hasCanvasSupport =
    typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined';
  const irisMat = new THREE.MeshStandardMaterial({
    color: irisColorHex,
    map: hasCanvasSupport ? getCachedEyeIrisTexture(irisColorHex) : null,
    emissive: new THREE.Color(irisEmissiveHex),
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.05,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: pupilColorHex,
    roughness: 0.08,
    metalness: 0.1,
  });
  const corneaMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.05,
        transparent: true,
        opacity: 0.28,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.04,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.34,
      });
  const lidMat = new THREE.MeshStandardMaterial({
    color: eyelidColorHex,
    roughness: 0.45,
    metalness: 0.05,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: eyebrowColorHex,
    roughness: 0.42,
    metalness: 0.05,
  });

  const baseBrowY = radius * 1.18;

  const buildSingle = (side: -1 | 1): ExpressiveEyeUnit => {
    const socket = new THREE.Group();
    socket.position.set(side * offsetX, offsetY, offsetZ);

    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(0.88, 1.0, 0.96);
    sclera.updateMatrix();
    sclera.matrixAutoUpdate = false;
    socket.add(sclera);

    const pupilGroup = new THREE.Group();
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.z = radius * 0.52;
    iris.scale.set(1.0, 1.0, 0.48);
    iris.updateMatrix();
    iris.matrixAutoUpdate = false;
    pupilGroup.add(iris);

    const pupilMesh = new THREE.Mesh(pupilGeo, pupilMat);
    pupilMesh.position.z = radius * 0.72;
    pupilMesh.scale.set(slitPupil ? 0.42 : 1.0, slitPupil ? 1.38 : 1.0, 0.42);
    pupilMesh.updateMatrix();
    pupilMesh.matrixAutoUpdate = false;
    pupilGroup.add(pupilMesh);
    socket.add(pupilGroup);

    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.updateMatrix();
    cornea.matrixAutoUpdate = false;
    socket.add(cornea);

    const eyelidTop = new THREE.Mesh(lidGeo, lidMat);
    eyelidTop.rotation.x = -0.82;
    socket.add(eyelidTop);

    const eyelidBottom = new THREE.Mesh(lidGeo, lidMat);
    eyelidBottom.rotation.x = Math.PI + 0.88;
    socket.add(eyelidBottom);

    const eyebrow = new THREE.Mesh(browGeo, browMat);
    eyebrow.position.set(0, baseBrowY, radius * 0.55);
    eyebrow.rotation.z = side * -0.06;
    socket.add(eyebrow);

    return {
      socket,
      pupilGroup,
      pupilMesh,
      irisMat,
      eyelidTop,
      eyelidBottom,
      eyebrow,
      baseBrowY,
      baseScale: 1,
    };
  };

  return {
    left: buildSingle(-1),
    right: buildSingle(1),
    materials: [scleraMat, irisMat, pupilMat, corneaMat, lidMat, browMat],
    geometries: [scleraGeo, irisGeo, pupilGeo, corneaGeo, lidGeo, browGeo],
  };
}

function applyEyeUnitPose(
  u: ExpressiveEyeUnit,
  sideBias: number,
  topRotX: number,
  botRotX: number,
  gazeYawCombined: number,
  gazePitchCombined: number,
  pupilDilation: number,
  browLiftMult: number,
  browTiltBase: number,
  irisEmissiveIntensity: number,
): void {
  u.eyelidTop.rotation.x = topRotX;
  u.eyelidBottom.rotation.x = botRotX;
  u.pupilGroup.rotation.y = Math.max(
    -0.48,
    Math.min(0.48, gazeYawCombined * 0.85 + sideBias * 0.06),
  );
  u.pupilGroup.rotation.x = Math.max(
    -0.32,
    Math.min(0.32, gazePitchCombined * 0.85),
  );
  if (Math.abs(u.pupilGroup.scale.x - pupilDilation) > 0.001) {
    u.pupilGroup.scale.setScalar(pupilDilation);
  }
  u.eyebrow.position.y = u.baseBrowY * (1 + browLiftMult);
  u.eyebrow.rotation.z = sideBias * browTiltBase;
  if (Math.abs(u.irisMat.emissiveIntensity - irisEmissiveIntensity) > 0.002) {
    u.irisMat.emissiveIntensity = irisEmissiveIntensity;
  }
}

/**
 * Updates blinking eyelids, pupil dilation, eyebrow expressions, and eye gaze tracking
 * on a character eye pair. Backward compatible when `options` is omitted.
 */
export function updateExpressiveEyePair(
  pair: ExpressiveEyePair | undefined,
  blinkClosed01: number,
  gazeYaw: number,
  gazePitch: number,
  alarmLevel = 0,
  options?: EyeExpressionOptions,
): void {
  if (!pair) return;
  const mood = options?.mood ?? (alarmLevel > 0.5 ? 'alarmed' : 'calm');
  const squint01 =
    options?.squint01 ?? (mood === 'happy' ? 0.28 : mood === 'sad' ? 0.16 : 0);
  const gazeYawCombined = gazeYaw + (options?.saccadeYaw ?? 0);
  const gazePitchCombined = gazePitch + (options?.saccadePitch ?? 0);

  const openTop = -0.88 - alarmLevel * 0.24 + squint01 * 0.28;
  const topRotX = openTop + (0.05 - openTop) * blinkClosed01;

  const openBot = Math.PI + 0.92 + alarmLevel * 0.2 - squint01 * 0.34;
  const botRotX = openBot + (Math.PI - 0.05 - openBot) * blinkClosed01;

  const moodBrowShift =
    mood === 'alarmed'
      ? 0.45
      : mood === 'happy'
        ? 0.25
        : mood === 'curious'
          ? 0.32
          : mood === 'talking'
            ? 0.16 * (options?.talk01 ?? 0.6)
            : mood === 'sad'
              ? 0.1
              : 0;
  const browLiftMult = (moodBrowShift + alarmLevel * 0.22) * 0.24;
  const browTiltBase =
    mood === 'sad'
      ? -0.28
      : mood === 'curious'
        ? 0.18
        : mood === 'alarmed'
          ? -0.18
          : mood === 'happy'
            ? -0.06
            : 0.06;

  const pupilDilation = 1 + alarmLevel * 0.28 + (mood === 'happy' ? 0.14 : 0);
  const irisEmissive = 0.55 + alarmLevel * 0.95 + (mood === 'happy' ? 0.25 : 0);

  applyEyeUnitPose(
    pair.left,
    -1,
    topRotX,
    botRotX,
    gazeYawCombined,
    gazePitchCombined,
    pupilDilation,
    browLiftMult,
    browTiltBase,
    irisEmissive,
  );
  applyEyeUnitPose(
    pair.right,
    1,
    topRotX,
    botRotX,
    gazeYawCombined,
    gazePitchCombined,
    pupilDilation,
    browLiftMult,
    browTiltBase,
    irisEmissive,
  );
}

/**
 * Upgrades skin/scale/carapace materials with physical wet subsurface Fresnel rim glow
 * so underwater silhouettes glow softly around edges without losing shadow depth.
 */
export function applySubsurfaceFresnelSkin(
  mat: THREE.MeshStandardMaterial,
  rimTintHex: string,
  strength = 0.42,
): void {
  if (mat.userData.__subsurfaceApplied) return;
  mat.userData.__subsurfaceApplied = true;
  const uSubsurfaceColor = { value: new THREE.Color(rimTintHex) };
  const uSubsurfaceStrength = { value: strength };
  mat.userData.subsurfaceUniforms = { uSubsurfaceColor, uSubsurfaceStrength };

  const prevCompile = mat.onBeforeCompile;
  const sssCacheKey = `${mat.customProgramCacheKey ? mat.customProgramCacheKey() : 'std'}-sss-fresnel-v1`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) {
      prevCompile.call(mat, shader, renderer);
    }
    shader.uniforms.uSubsurfaceColor = uSubsurfaceColor;
    shader.uniforms.uSubsurfaceStrength = uSubsurfaceStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSubsurfaceColor;
        uniform float uSubsurfaceStrength;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float sssFresnel = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.15);
        totalEmissiveRadiance += uSubsurfaceColor * sssFresnel * uSubsurfaceStrength;`,
      );
  };
  mat.customProgramCacheKey = () => sssCacheKey;
  mat.needsUpdate = true;
}

