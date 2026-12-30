import type { SquidEntity } from './physics';
import type { Vec3 } from './npc';

export interface CombatFeelState {
  hitStopTimer: number;
  hitStopTimeScale: number;
  trauma: number;
  impactFlash01: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
  shakeOffsetZ: number;
  shakeRotPitch: number;
  shakeRotYaw: number;
  shakeRotRoll: number;
  recoilX: number;
  recoilY: number;
  recoilZ: number;
  fovKickDeg: number;
}

export function createCombatFeelState(): CombatFeelState {
  return {
    hitStopTimer: 0,
    hitStopTimeScale: 0.06,
    trauma: 0,
    impactFlash01: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
    shakeOffsetZ: 0,
    shakeRotPitch: 0,
    shakeRotYaw: 0,
    shakeRotRoll: 0,
    recoilX: 0,
    recoilY: 0,
    recoilZ: 0,
    fovKickDeg: 0,
  };
}

export function triggerImpactFlash(state: CombatFeelState, strength = 0.85): void {
  const safeStrength = Number.isFinite(strength) ? strength : 0.85;
  state.impactFlash01 = Math.max(state.impactFlash01, Math.min(1.0, Math.max(0, safeStrength)));
}

/**
 * Triggers a crisp hit-stop time dilation (clamped to 45–110 ms) without freezing real input/React clocks.
 */
export function triggerHitStop(
  state: CombatFeelState,
  durationMs = 70,
  timeScale = 0.06,
): void {
  const safeMs = Number.isFinite(durationMs) ? durationMs : 70;
  const safeScale = Number.isFinite(timeScale) ? timeScale : 0.06;
  const sec = Math.max(0.045, Math.min(0.11, safeMs / 1000));
  state.hitStopTimer = Math.max(Number.isFinite(state.hitStopTimer) ? state.hitStopTimer : 0, sec);
  state.hitStopTimeScale = Math.max(0.0, Math.min(0.25, safeScale));
  triggerImpactFlash(state, 0.9);
}

export function addCameraTrauma(state: CombatFeelState, amount: number): void {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const baseTrauma = Number.isFinite(state.trauma) ? state.trauma : 0;
  state.trauma = Math.min(1.0, Math.max(baseTrauma, 0) + Math.max(0, safeAmount));
}

/**
 * Adds a damped directional camera recoil impulse (e.g. knockback from predator, vent, or swell bump).
 */
export function triggerDirectionalRecoil(
  state: CombatFeelState,
  dirX: number,
  dirY: number,
  dirZ: number,
  strength = 0.45,
): void {
  const sx = Number.isFinite(dirX) ? dirX : 0;
  const sy = Number.isFinite(dirY) ? dirY : 0;
  const sz = Number.isFinite(dirZ) ? dirZ : 0;
  const lenSq = sx * sx + sy * sy + sz * sz;
  if (lenSq < 1e-6) return;
  const safeStr = Math.max(0, Math.min(1.2, Number.isFinite(strength) ? strength : 0.45));
  const invLen = safeStr / Math.sqrt(lenSq);
  state.recoilX = Math.max(-0.9, Math.min(0.9, (Number.isFinite(state.recoilX) ? state.recoilX : 0) + sx * invLen));
  state.recoilY = Math.max(-0.6, Math.min(0.6, (Number.isFinite(state.recoilY) ? state.recoilY : 0) + sy * invLen * 0.7));
  state.recoilZ = Math.max(-0.9, Math.min(0.9, (Number.isFinite(state.recoilZ) ? state.recoilZ : 0) + sz * invLen));
}

/**
 * Adds a brief signed FOV punch (negative pulls in for parry impact; positive expands for sonic burst).
 */
export function triggerFovKick(state: CombatFeelState, degrees: number): void {
  if (!Number.isFinite(degrees)) return;
  const cur = Number.isFinite(state.fovKickDeg) ? state.fovKickDeg : 0;
  state.fovKickDeg = Math.max(-7.5, Math.min(7.5, cur + degrees));
}

export interface CombatFeelStepResult {
  simDt: number;
  hitStopActive: boolean;
  shakePower: number;
}

export interface DashParryResult {
  parried: boolean;
  dist: number;
}

/**
 * Steps hit-stop & decaying trauma^2 positional/rotational camera shake cleanly with real dt.
 * Returns the scaled simulation deltaTime (simDt) for world physics/animations.
 */
export function stepCombatFeel(
  state: CombatFeelState,
  rawDt: number,
  simTimeSec: number,
  reducedEffects = false,
  out?: CombatFeelStepResult,
): CombatFeelStepResult {
  const safeRawDt = Number.isFinite(rawDt) ? rawDt : 0.016;
  const safeTime = Number.isFinite(simTimeSec) ? simTimeSec : 0;
  const dt = Math.min(0.1, Math.max(0.0001, safeRawDt));
  let simDt = dt;
  let hitStopActive = false;

  if (!Number.isFinite(state.hitStopTimer)) state.hitStopTimer = 0;
  if (!Number.isFinite(state.hitStopTimeScale)) state.hitStopTimeScale = 0.06;
  if (!Number.isFinite(state.trauma)) state.trauma = 0;
  if (!Number.isFinite(state.impactFlash01)) state.impactFlash01 = 0;
  if (!Number.isFinite(state.recoilX)) state.recoilX = 0;
  if (!Number.isFinite(state.recoilY)) state.recoilY = 0;
  if (!Number.isFinite(state.recoilZ)) state.recoilZ = 0;
  if (!Number.isFinite(state.fovKickDeg)) state.fovKickDeg = 0;

  if (state.hitStopTimer > 0) {
    const remainingBeforeStep = state.hitStopTimer;
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    // Ease out of HitStop smoothly across the final 12ms so motion resumes without a harsh snap
    const releaseBlend =
      remainingBeforeStep < 0.012
        ? 1 - remainingBeforeStep / 0.012
        : 0;
    const effectiveScale =
      state.hitStopTimeScale + (1 - state.hitStopTimeScale) * (releaseBlend * releaseBlend);
    simDt = dt * effectiveScale;
    hitStopActive = true;
  }

  // Slightly faster hydrodynamic tail decay at low trauma so micro-jitter settles crisply
  const traumaDecayRate = state.trauma < 0.35 ? 2.25 : 1.9;
  state.trauma = Math.max(0, state.trauma - dt * traumaDecayRate);
  state.impactFlash01 = Math.max(0, state.impactFlash01 - dt * 4.2);

  // Exponentially decay directional recoil & FOV punch so camera rebounds smoothly in water
  if (reducedEffects) {
    state.recoilX = 0;
    state.recoilY = 0;
    state.recoilZ = 0;
    state.fovKickDeg = 0;
  } else {
    const recoilDecay = Math.exp(-dt * 9.5);
    state.recoilX *= recoilDecay;
    state.recoilY *= recoilDecay;
    state.recoilZ *= recoilDecay;
    if (Math.abs(state.recoilX) < 0.001) state.recoilX = 0;
    if (Math.abs(state.recoilY) < 0.001) state.recoilY = 0;
    if (Math.abs(state.recoilZ) < 0.001) state.recoilZ = 0;

    state.fovKickDeg *= Math.exp(-dt * 6.8);
    if (Math.abs(state.fovKickDeg) < 0.02) state.fovKickDeg = 0;
  }

  const shakePower = reducedEffects ? 0 : state.trauma * state.trauma;

  if (shakePower > 0.0005) {
    const posAmp = shakePower * 0.42;
    const rotAmp = shakePower * 0.036;
    const vertHydroDamp = 0.85 + 0.15 * shakePower;
    state.shakeOffsetX =
      (Math.sin(safeTime * 47.0) * 0.65 + Math.cos(safeTime * 73.0) * 0.35) * posAmp;
    state.shakeOffsetY =
      (Math.cos(safeTime * 53.0) * 0.65 + Math.sin(safeTime * 89.0) * 0.35) * posAmp * vertHydroDamp;
    state.shakeOffsetZ = Math.sin(safeTime * 61.0) * posAmp * 0.45;
    state.shakeRotPitch = Math.sin(safeTime * 43.0) * rotAmp * vertHydroDamp;
    state.shakeRotYaw = Math.cos(safeTime * 59.0) * rotAmp * 0.8;
    state.shakeRotRoll = Math.sin(safeTime * 67.0) * rotAmp * 1.35;
  } else {
    state.shakeOffsetX = 0;
    state.shakeOffsetY = 0;
    state.shakeOffsetZ = 0;
    state.shakeRotPitch = 0;
    state.shakeRotYaw = 0;
    state.shakeRotRoll = 0;
  }

  if (out) {
    out.simDt = simDt;
    out.hitStopActive = hitStopActive;
    out.shakePower = shakePower;
    return out;
  }
  return { simDt, hitStopActive, shakePower };
}

/**
 * Checks whether a player Dash near a telegraphing or dashing predator executes a Sonic Dash Parry,
 * stunning the squid and rewarding tactile hitstop + style dodge without taking damage.
 */
export function tryTriggerDashParry(
  playerPos: Vec3,
  dashBoostTimer: number,
  squid: SquidEntity,
  maxRange = 4.2,
  out?: DashParryResult,
): DashParryResult {
  if (
    !Number.isFinite(dashBoostTimer) ||
    dashBoostTimer <= 0 ||
    (squid.state !== 'telegraph' && squid.state !== 'dash')
  ) {
    if (out) {
      out.parried = false;
      out.dist = Infinity;
      return out;
    }
    return { parried: false, dist: Infinity };
  }
  const safeRange = Number.isFinite(maxRange) ? Math.max(0, maxRange) : 4.2;
  const dx = playerPos.x - squid.position.x;
  const dy = playerPos.y - squid.position.y;
  const dz = playerPos.z - squid.position.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (!Number.isFinite(distSq)) {
    if (out) {
      out.parried = false;
      out.dist = Infinity;
      return out;
    }
    return { parried: false, dist: Infinity };
  }
  const parried = distSq <= safeRange * safeRange;
  const dist = parried ? Math.sqrt(distSq) : Infinity;
  if (out) {
    out.parried = parried;
    out.dist = dist;
    return out;
  }
  return { parried, dist };
}
