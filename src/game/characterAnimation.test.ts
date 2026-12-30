import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applySubsurfaceFresnelSkin,
  computeBlinkClosed01,
  computeCrabGaitPose,
  computeDialogueMouthOpen,
  computeEyeGazeAngles,
  computeFacialExpressionPose,
  computeHeroMultiSegmentPose,
  computeHeroSwimPose,
  computeMultiJointCrabGaitPose,
  computeOctopusTentacleSegmentAngles,
  computeShrimpFlockPose,
  computeTurtleFlipperKinematics,
  computeWhaleSwimPose,
  createExpressiveEyePair,
  createHeroSecondaryDynamicsState,
  getCharacterUpdateLOD,
  resetHeroSecondaryDynamicsState,
  stepHeroSecondaryDynamics,
  updateExpressiveEyePair,
} from './characterAnimation';
import { computeChapterQuestState } from './questTracker';

test('getCharacterUpdateLOD separates full, reduced, and minimal distance tiers cleanly', () => {
  assert.equal(getCharacterUpdateLOD(100), 'full');
  assert.equal(getCharacterUpdateLOD(1023), 'full');
  assert.equal(getCharacterUpdateLOD(1600), 'reduced');
  assert.equal(getCharacterUpdateLOD(4096), 'minimal');
});

test('computeBlinkClosed01 blinks periodically when calm and holds open under high alarm', () => {
  const calmMidBlink = computeBlinkClosed01(0.085, 0, 0);
  const calmOpen = computeBlinkClosed01(1.5, 0, 0);
  const alarmed = computeBlinkClosed01(0.085, 0, 0.9);

  assert.ok(calmMidBlink > 0.7, 'mid-blink should close eyelids >70%');
  assert.equal(calmOpen, 0, 'between blinks eyelids stay open');
  assert.equal(alarmed, 0, 'high alarm widens eyes and suppresses blink');
});

test('computeDialogueMouthOpen animates speech syllables when talking or singing and returns bounded 0..1 values', () => {
  const idle = computeDialogueMouthOpen(0, 1.2, 0, 0);
  const talkingA = computeDialogueMouthOpen(2.0, 1.25, 0, 0);
  const talkingB = computeDialogueMouthOpen(2.0, 1.38, 0, 0);
  const singing = computeDialogueMouthOpen(0, 1.25, 1.0, 0);

  assert.ok(idle >= 0 && idle <= 0.25);
  assert.ok(talkingA >= 0 && talkingA <= 1);
  assert.ok(talkingB >= 0 && talkingB <= 1);
  assert.notEqual(talkingA, talkingB, 'mouth oscillates across speech syllables');
  assert.ok(singing > idle, 'Call singing opens mouth wider than idle breathing');
});

test('computeEyeGazeAngles tracks target relative to facing yaw and clamps to anatomical limits', () => {
  // Facing +Z (yaw = 0), target directly in front -> 0 yaw
  const ahead = computeEyeGazeAngles({ x: 0, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 5 });
  assert.ok(Math.abs(ahead.yaw) < 0.01);
  assert.ok(Math.abs(ahead.pitch) < 0.01);

  // Target far to the left/right should clamp symmetrically
  const extremeLeft = computeEyeGazeAngles(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 50, y: 40, z: 0 },
    0.4,
    0.25,
  );
  assert.ok(Math.abs(extremeLeft.yaw) <= 0.4001);
  assert.ok(Math.abs(extremeLeft.pitch) <= 0.2501);
  assert.ok(extremeLeft.pitch < 0, 'higher target tilts gaze upward (negative pitch)');
});

test('computeHeroSwimPose produces distinct tail phase, banking roll, gill flare, and call singing', () => {
  const calm = computeHeroSwimPose(1.0, 0, 0, 0.5, false, 0);
  const dashingTurn = computeHeroSwimPose(11.5, 0.7, 0.3, 0.5, true, 0.9);

  assert.ok(Math.abs(dashingTurn.tailYaw) > Math.abs(calm.tailYaw) || dashingTurn.bodyRoll < -0.15);
  assert.ok(dashingTurn.gillFlare > calm.gillFlare);
  assert.ok(dashingTurn.mouthOpen01 > calm.mouthOpen01);
  assert.ok(dashingTurn.bodyRoll < 0, 'positive turnFlex banks cleanly into turn');
});

test('computeHeroMultiSegmentPose drives 3-stage spine S-wave, 4 pectoral rays, and braking pitch flare', () => {
  const cruise = computeHeroMultiSegmentPose(5.0, 0.1, 0, 1.4, false, 0, false);
  const brake = computeHeroMultiSegmentPose(2.0, 0, -2.0, 1.4, false, 0.8, true);

  assert.equal(cruise.finRayAngles.length, 4);
  assert.notEqual(cruise.midSpineYaw, cruise.peduncleYaw, 'spine segments phase-lag naturally');
  assert.ok(brake.upperLipLift > cruise.upperLipLift, 'singing/braking lifts upper lip');
  assert.ok(brake.bodyPitch < cruise.bodyPitch, 'climbing & braking noses upward');
  assert.ok(Number.isFinite(cruise.barbelSway));
  assert.ok(brake.pelvicTrimPitch > cruise.pelvicTrimPitch, 'braking flares pelvic fins outward');
});

test('computeFacialExpressionPose differentiates happy, sad, and alarmed acting', () => {
  const happy = computeFacialExpressionPose(1.2, 0.5, 0, 0, 'happy', 0.2);
  const sad = computeFacialExpressionPose(1.2, 0, 0, 0, 'sad', 0.2);
  const alarmed = computeFacialExpressionPose(1.2, 0, 0, 0.9, 'alarmed', 0.2);

  assert.ok(happy.lipSmile > 0.5 && sad.lipSmile < 0);
  assert.ok(happy.lidSquint01 > 0.15);
  assert.ok(alarmed.browRaise > sad.browRaise);
  assert.ok(alarmed.pupilScale > 1.2);
});

test('computeCrabGaitPose and computeMultiJointCrabGaitPose drive 6 articulated legs, knees, elbows & wrists', () => {
  const quiet = computeCrabGaitPose(2.2, 0.2, 0, false, 0);
  const talking = computeMultiJointCrabGaitPose(2.2, 1.2, 3.0, 'talking', true, 0);

  assert.equal(quiet.legStrides.length, 6);
  assert.equal(talking.kneeBends.length, 6);
  assert.ok(talking.mandibleOpen01 >= quiet.mandibleOpen01);
  assert.notEqual(quiet.legStrides[0], quiet.legStrides[1], 'alternating tripod legs offset phase');
  assert.ok(talking.torsoPitch > 0);
  assert.ok(Math.abs(talking.wristTwistL) > 0);
});

test('computeTurtleFlipperKinematics produces figure-8 flipper sweeps and curious neck extension', () => {
  const calm = computeTurtleFlipperKinematics(1.0, 0.2, 0, 'calm');
  const curious = computeTurtleFlipperKinematics(1.0, 0.8, 0.2, 'curious');

  assert.ok(curious.neckExtend > calm.neckExtend);
  assert.notEqual(calm.shoulderLiftL, curious.shoulderLiftL);
});

test('computeOctopusTentacleSegmentAngles produces phase-lagged curling across base, mid, and tip joints', () => {
  const relaxed = computeOctopusTentacleSegmentAngles(0, 8, 1.0, 0.5, 0, 0);
  const reaching = computeOctopusTentacleSegmentAngles(0, 8, 1.0, 4.0, 1.0, 2.0);

  assert.notEqual(relaxed.midCurl, reaching.midCurl);
  assert.ok(reaching.spreadRoll > relaxed.spreadRoll, 'reaching splays arms open');
});

test('computeChapterQuestState tracks live step badges and scenario NPC moods across chapters', () => {
  const ch2Start = computeChapterQuestState({
    chapter: 2,
    playerZ: 0,
    npcsMet: [],
    borisMugCarried: false,
    pelicanGateOpen: false,
    crabScrapsCount: 0,
    crabScrapsTotal: 3,
    crabDebrisOpen: false,
    whaleContainerCarried: false,
    charybdisGateOpen: false,
    ch5LureCarried: false,
    ch5GateOpen: false,
    ch6EggReclaimed: false,
    ch7WhaleFreed: false,
    ch8ShortcutOpen: false,
    ch9BulkheadOpen: false,
    hatchlingBorn: false,
    pafnutiyInflated: false,
    callReactionActive: false,
  });
  assert.equal(ch2Start.stepBadge, '1/4');
  assert.equal(ch2Start.moodByNpcId.boris, 'sad');

  const ch2Open = computeChapterQuestState({
    chapter: 2,
    playerZ: -64,
    npcsMet: ['boris'],
    borisMugCarried: true,
    pelicanGateOpen: true,
    crabScrapsCount: 0,
    crabScrapsTotal: 3,
    crabDebrisOpen: false,
    whaleContainerCarried: false,
    charybdisGateOpen: false,
    ch5LureCarried: false,
    ch5GateOpen: false,
    ch6EggReclaimed: false,
    ch7WhaleFreed: false,
    ch8ShortcutOpen: false,
    ch9BulkheadOpen: false,
    hatchlingBorn: false,
    pafnutiyInflated: true,
    callReactionActive: false,
  });
  assert.equal(ch2Open.stepBadge, '4/4');
  assert.equal(ch2Open.moodByNpcId.boris, 'happy');
  assert.equal(ch2Open.moodByNpcId.pafnutiy, 'alarmed');
});

test('computeShrimpFlockPose and computeWhaleSwimPose animate crustacean panic & whale strokes cleanly', () => {
  const calmShrimpA = computeShrimpFlockPose(0.9, 0, 0);
  const panicShrimpA = computeShrimpFlockPose(0.9, 0, 1);
  const calmShrimpB = computeShrimpFlockPose(0.9, 2, 0);

  assert.notEqual(calmShrimpA.tailFanPitchX, calmShrimpB.tailFanPitchX);
  assert.notEqual(calmShrimpA.abdomenCurlX, panicShrimpA.abdomenCurlX);
  assert.ok(Math.abs(panicShrimpA.swimmeretPhase) > Math.abs(calmShrimpA.swimmeretPhase));

  const whaleIdle = computeWhaleSwimPose(2.1, 0);
  const whaleSinging = computeWhaleSwimPose(2.1, 1);
  assert.ok(Number.isFinite(whaleIdle.flukePitchX));
  assert.notEqual(whaleIdle.flukePitchX, whaleSinging.flukePitchX);
  assert.ok(Math.abs(whaleIdle.leftFlipperRollZ + whaleIdle.rightFlipperRollZ) < 1e-6);
});

test('characterAnimation solvers match pure output exactly when writing into pre-allocated out structs', () => {
  const heroPure = computeHeroMultiSegmentPose(4.2, -0.35, 0.4, 3.1, true, 0.65, false);
  const heroFinRays: [number, number, number, number] = [0, 0, 0, 0];
  const heroScratch = { ...heroPure, finRayAngles: heroFinRays };
  const heroRes = computeHeroMultiSegmentPose(4.2, -0.35, 0.4, 3.1, true, 0.65, false, heroScratch);
  assert.equal(heroRes, heroScratch);
  assert.equal(heroRes.finRayAngles, heroFinRays);
  assert.deepEqual(heroRes, heroPure);

  const crabPure = computeMultiJointCrabGaitPose(5.5, 0.8, 1.4, 'talking', true, 0.7);
  const crabLegStrides = [0, 0, 0, 0, 0, 0];
  const crabKneeBends = [0, 0, 0, 0, 0, 0];
  const crabScratch = { ...crabPure, legStrides: crabLegStrides, kneeBends: crabKneeBends };
  const crabRes = computeMultiJointCrabGaitPose(5.5, 0.8, 1.4, 'talking', true, 0.7, crabScratch);
  assert.equal(crabRes, crabScratch);
  assert.equal(crabRes.legStrides, crabLegStrides);
  assert.equal(crabRes.kneeBends, crabKneeBends);
  assert.deepEqual(crabRes, crabPure);

  const facePure = computeFacialExpressionPose(2.4, 0.9, 0.4, 0.2, 'happy', 1.1);
  const faceScratch = { ...facePure, browRaise: 0 };
  const faceRes = computeFacialExpressionPose(2.4, 0.9, 0.4, 0.2, 'happy', 1.1, faceScratch);
  assert.equal(faceRes, faceScratch);
  assert.deepEqual(faceRes, facePure);

  const gazePure = computeEyeGazeAngles({ x: 1, y: 2, z: 3 }, 0.3, { x: -4, y: 5, z: -2 });
  const gazeScratch = { yaw: 0, pitch: 0 };
  const gazeRes = computeEyeGazeAngles({ x: 1, y: 2, z: 3 }, 0.3, { x: -4, y: 5, z: -2 }, 0.42, 0.28, gazeScratch);
  assert.equal(gazeRes, gazeScratch);
  assert.deepEqual(gazeRes, gazePure);

  const turtlePure = computeTurtleFlipperKinematics(2.8, 0.6, 0.25, 'curious');
  const turtleScratch = { ...turtlePure, headNod: 0 };
  const turtleRes = computeTurtleFlipperKinematics(2.8, 0.6, 0.25, 'curious', turtleScratch);
  assert.equal(turtleRes, turtleScratch);
  assert.deepEqual(turtleRes, turtlePure);

  const octoPure = computeOctopusTentacleSegmentAngles(3, 8, 4.1, 1.2, 0.7, 0.5);
  const octoScratch = { ...octoPure, tipWhip: 0 };
  const octoRes = computeOctopusTentacleSegmentAngles(3, 8, 4.1, 1.2, 0.7, 0.5, octoScratch);
  assert.equal(octoRes, octoScratch);
  assert.deepEqual(octoRes, octoPure);
});

test('Pass 11 audit: expressive eyes freeze static child matrices and subsurface Fresnel caches key cleanly', () => {
  const pair = createExpressiveEyePair({
    radius: 0.14,
    offsetX: 0.22,
    offsetY: 0.08,
    offsetZ: 0.35,
    irisColorHex: '#3be8ff',
    irisEmissiveHex: '#0b4a5e',
    eyelidColorHex: '#183a4a',
  });

  // sclera (0), pupilGroup (1), cornea (2), eyelidTop (3), eyelidBottom (4), eyebrow (5)
  assert.equal(pair.left.socket.children[0].matrixAutoUpdate, false);
  assert.equal(pair.left.socket.children[2].matrixAutoUpdate, false);
  assert.equal(pair.left.pupilGroup.children[0].matrixAutoUpdate, false);
  assert.equal(pair.left.pupilGroup.children[1].matrixAutoUpdate, false);

  updateExpressiveEyePair(pair, 0, 0.1, -0.05, 0.8, { mood: 'alarmed' });
  assert.ok(pair.left.pupilGroup.scale.x > 1.2);
  updateExpressiveEyePair(pair, 0.5, 0.1, -0.05, 0, { mood: 'calm' });
  assert.equal(pair.left.pupilGroup.scale.x, 1);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#45d0c8' });
  applySubsurfaceFresnelSkin(skinMat, '#72ffe8', 0.36);
  const k1 = skinMat.customProgramCacheKey();
  const k2 = skinMat.customProgramCacheKey();
  assert.equal(k1, k2);
  assert.ok(k1.endsWith('-sss-fresnel-v1'));
  // Calling twice should be idempotent
  applySubsurfaceFresnelSkin(skinMat, '#ffffff', 0.99);
  assert.equal(skinMat.userData.subsurfaceUniforms.uSubsurfaceStrength.value, 0.36);

  pair.geometries.forEach((g) => g.dispose());
  pair.materials.forEach((m) => m.dispose());
  skinMat.dispose();
});

test('stepHeroSecondaryDynamics provides damped follow-through, trailing barbels, and clean reset', () => {
  const dyn = createHeroSecondaryDynamicsState();
  const pose0 = computeHeroMultiSegmentPose(1.5, 0, 0, 0.2, false, 0, false);
  const trailIdle = stepHeroSecondaryDynamics(dyn, pose0, 1.5, 0, 0.016);
  assert.ok(dyn.initialized);
  assert.ok(trailIdle >= 0);

  const poseBurst = computeHeroMultiSegmentPose(11.0, 0.8, 0.2, 0.25, true, 0, false);
  const tailBeforeSpring = poseBurst.tailYaw;
  const trailBurst = stepHeroSecondaryDynamics(dyn, poseBurst, 11.0, 0.8, 0.016);
  // Spring lag prevents instant teleporting of spine/tail angles while speed increases barbel trail
  assert.notEqual(poseBurst.tailYaw, tailBeforeSpring);
  assert.ok(trailBurst > trailIdle, 'acceleration/speed sweeps chin barbels smoothly backward');
  assert.ok(Number.isFinite(poseBurst.bodyPitch) && Number.isFinite(poseBurst.dorsalWaveZ));

  resetHeroSecondaryDynamicsState(dyn);
  assert.equal(dyn.initialized, false);
  assert.equal(dyn.prevSpeed, 0);
});

test('Cycle 1 audit: stepHeroSecondaryDynamics stays finite under NaN inputs and large dt spikes', () => {
  const dyn = createHeroSecondaryDynamicsState();
  const basePose = computeHeroMultiSegmentPose(3.0, 0.2, 0.1, 0.4, false, 0, false);
  stepHeroSecondaryDynamics(dyn, basePose, 3.0, 0.2, 0.016);

  const spikedPose = computeHeroMultiSegmentPose(14.0, -1.2, -0.5, 0.5, true, 1.0, false);
  const trail = stepHeroSecondaryDynamics(dyn, spikedPose, Number.NaN, Number.POSITIVE_INFINITY, 2.5);
  assert.ok(Number.isFinite(trail) && trail >= 0 && trail <= 0.46);
  assert.ok(Number.isFinite(spikedPose.midSpineYaw));
  assert.ok(Number.isFinite(spikedPose.peduncleYaw));
  assert.ok(Number.isFinite(spikedPose.tailYaw));
  assert.ok(Number.isFinite(spikedPose.bodyPitch));
  assert.ok(Number.isFinite(spikedPose.dorsalWaveZ));
  assert.ok(Number.isFinite(spikedPose.barbelSway));
  assert.ok(Number.isFinite(spikedPose.pelvicTrimPitch));
});

test('Cycle 2 audit: whale, turtle, and crab solvers stay finite and symmetric under varied song/mood phases', () => {
  const whaleCalm = computeWhaleSwimPose(0.5, 0);
  const whaleFullSong = computeWhaleSwimPose(0.5, 1.0);
  assert.ok(Number.isFinite(whaleCalm.bodyPitchX) && Number.isFinite(whaleFullSong.bodyRollZ));
  assert.ok(Math.abs(whaleCalm.leftFlipperRollZ + whaleCalm.rightFlipperRollZ) < 1e-6);

  const turtleTalk = computeTurtleFlipperKinematics(12.4, 0.7, 0.9, 'talking');
  assert.ok(Number.isFinite(turtleTalk.shoulderLiftL) && Number.isFinite(turtleTalk.neckExtend));

  const crabCalm = computeMultiJointCrabGaitPose(3.2, 0.35, 0, 'curious', false, 0);
  const crabCall = computeMultiJointCrabGaitPose(3.2, 0.6, 1.35, 'talking', true, 1.37);
  assert.equal(crabCalm.legStrides.length, 6);
  assert.equal(crabCall.kneeBends.length, 6);
  assert.ok(crabCall.mandibleOpen01 >= crabCalm.mandibleOpen01);
});

