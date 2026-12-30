import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCameraTrauma,
  createCombatFeelState,
  stepCombatFeel,
  triggerDirectionalRecoil,
  triggerFovKick,
  triggerHitStop,
  tryTriggerDashParry,
} from './combatFeel';
import { createInitialSquid } from './physics';

test('triggerHitStop dilates simDt for 50-100ms then restores full speed cleanly', () => {
  const feel = createCombatFeelState();
  triggerHitStop(feel, 75, 0.05);
  addCameraTrauma(feel, 0.8);
  assert.ok(feel.impactFlash01 > 0.7);

  const step1 = stepCombatFeel(feel, 0.02, 1.0, false);
  assert.equal(step1.hitStopActive, true);
  assert.ok(step1.simDt < 0.002);
  assert.ok(step1.shakePower > 0.4);
  assert.ok(Math.abs(feel.shakeOffsetX) + Math.abs(feel.shakeOffsetY) > 0);
  assert.ok(Math.abs(feel.shakeRotRoll) > 0);
  const midFlash = feel.impactFlash01;

  // Advance past 75ms and flash decay
  for (let i = 0; i < 12; i++) {
    stepCombatFeel(feel, 0.02, 1.1 + i * 0.02, false);
  }
  const stepAfter = stepCombatFeel(feel, 0.02, 1.5, false);
  assert.equal(stepAfter.hitStopActive, false);
  assert.equal(stepAfter.simDt, 0.02);
  assert.ok(feel.impactFlash01 < midFlash);
  assert.equal(feel.impactFlash01, 0);
});

test('reducedEffects suppresses camera shake while preserving HitStop timing', () => {
  const feel = createCombatFeelState();
  triggerHitStop(feel, 60);
  addCameraTrauma(feel, 0.9);
  const res = stepCombatFeel(feel, 0.016, 2.0, true);
  assert.equal(res.hitStopActive, true);
  assert.equal(res.shakePower, 0);
  assert.equal(feel.shakeOffsetX, 0);
  assert.equal(feel.shakeRotRoll, 0);
});

test('tryTriggerDashParry detects sonic parry only during active dash against telegraph/dash squid', () => {
  const squid = createInitialSquid();
  squid.state = 'dash';
  squid.position = { x: 0, y: 2, z: -30 };

  assert.equal(tryTriggerDashParry({ x: 0, y: 2, z: -32 }, 0, squid).parried, false);
  assert.equal(tryTriggerDashParry({ x: 0, y: 2, z: -32 }, 0.35, squid).parried, true);

  squid.state = 'patrol';
  assert.equal(tryTriggerDashParry({ x: 0, y: 2, z: -32 }, 0.35, squid).parried, false);

  squid.state = 'dash';
  const feelA = createCombatFeelState();
  const feelB = createCombatFeelState();
  triggerHitStop(feelA, 70, 0.04);
  triggerHitStop(feelB, 70, 0.04);
  const stepScratch = { simDt: 0, hitStopActive: false, shakePower: 0 };
  const sRef = stepCombatFeel(feelA, 0.016, 1.25, false);
  const sReused = stepCombatFeel(feelB, 0.016, 1.25, false, stepScratch);
  assert.equal(sReused, stepScratch);
  assert.deepEqual(sReused, sRef);

  const parryScratch = { parried: false, dist: Infinity };
  const pReused = tryTriggerDashParry({ x: 0, y: 2, z: -32 }, 0.35, squid, 4.2, parryScratch);
  assert.equal(pReused, parryScratch);
  assert.equal(pReused.parried, true);
});

test('triggerDirectionalRecoil and triggerFovKick decay smoothly and respect reducedEffects', () => {
  const feel = createCombatFeelState();
  triggerDirectionalRecoil(feel, 3, 0, -4, 0.5);
  triggerFovKick(feel, -4.0);
  assert.ok(Math.abs(feel.recoilX - 0.3) < 1e-6);
  assert.ok(Math.abs(feel.recoilZ + 0.4) < 1e-6);
  assert.equal(feel.fovKickDeg, -4.0);

  stepCombatFeel(feel, 0.05, 1.0, false);
  assert.ok(feel.recoilX > 0 && feel.recoilX < 0.3);
  assert.ok(feel.fovKickDeg < 0 && feel.fovKickDeg > -4.0);

  stepCombatFeel(feel, 0.016, 1.1, true);
  assert.equal(feel.recoilX, 0);
  assert.equal(feel.recoilZ, 0);
  assert.equal(feel.fovKickDeg, 0);
});

test('Cycle 1 audit: triggerDirectionalRecoil and triggerFovKick clamp extremes and ignore NaN/zero vectors', () => {
  const feel = createCombatFeelState();
  triggerDirectionalRecoil(feel, 0, 0, 0, 1.0);
  assert.equal(feel.recoilX, 0);
  assert.equal(feel.recoilY, 0);
  assert.equal(feel.recoilZ, 0);

  triggerDirectionalRecoil(feel, Number.NaN, 1, 0, 10.0);
  assert.equal(feel.recoilX, 0);
  assert.ok(feel.recoilY > 0 && feel.recoilY <= 0.6);

  triggerDirectionalRecoil(feel, 1, 0, 0, 99);
  assert.ok(Math.abs(feel.recoilX) <= 0.9);
  triggerFovKick(feel, Number.NaN);
  assert.equal(feel.fovKickDeg, 0);
  triggerFovKick(feel, -25);
  assert.equal(feel.fovKickDeg, -7.5);
  triggerFovKick(feel, 40);
  assert.equal(feel.fovKickDeg, 7.5);
});
