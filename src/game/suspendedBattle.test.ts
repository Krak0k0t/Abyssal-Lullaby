import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCampaignState } from './campaign';
import { createNPCsForChapter } from './npc';
import { createInitialPredatorForChapter } from './physics';
import { createDefaultCameraOffset, createInitialSwimState } from './swimControls';
import {
  applySwimSnapshot,
  cloneCampaignState,
  cloneNpcList,
  cloneSquidEntity,
  shouldResumeSuspendedBattle,
  snapshotSwimState,
  SuspendedBattleSnapshot,
} from './suspendedBattle';

test('suspendedBattle clones campaign, npcs, squid, and swim state without aliasing', () => {
  const campaign = createCampaignState(2);
  campaign.pearls = 7;
  campaign.collectedPearlIds.push('p_ch2_1');
  campaign.quests.borisMug = true;

  const npcs = createNPCsForChapter(2);
  npcs[0].position.x = 12.5;
  npcs[0].revealed = true;

  const squid = createInitialPredatorForChapter(2);
  squid.position.z = -31;
  squid.state = 'telegraph';

  const swim = createInitialSwimState(new THREE.Vector3(3.4, 1.8, -28.2), 1.9, -0.15);
  swim.velocity.set(0.5, -0.2, -3.1);
  swim.fishRoll = 0.22;

  const snapshot: SuspendedBattleSnapshot = {
    chapter: 2,
    campaign: cloneCampaignState(campaign),
    npcs: cloneNpcList(npcs),
    squid: cloneSquidEntity(squid),
    swim: snapshotSwimState(swim),
    cameraOffset: { ...createDefaultCameraOffset(), distance: 9.2 },
    swimDistance: 44.5,
    health: 68,
    maxHealth: 100,
    hurtInvulnTimer: 0.4,
    playElapsedSec: 51.2,
    dashBoostTimer: 0,
    dashCooldownTimer: 1.1,
    callSonarTimer: 0,
    eggResonanceTimer: 0,
    inUpdraftCurrent: false,
    inKelpStealthActive: false,
    kelpStealthNoiseMult: 1,
    slipstreamBoostTimer: 0,
    lastSlipstreamRingId: null,
    callReactionTimer: 0,
    guardianWhisperTimer: 0,
    whaleSongCooldown: 4.5,
    fovCurrent: 61,
    borisMugCarried: true,
    pelicanGateOpen: false,
    pelicanGateAnim01: 0,
    pafnutiySwellTimer: 0,
    pafnutiyScale: 1,
    collectedScrapIds: [],
    ch3DebrisOpen: false,
    ch3DebrisAnim01: 0,
    whaleContainerCarried: false,
    ch4GateOpen: false,
    ch4GateAnim01: 0,
    ch5LureCarried: false,
    ch5GateOpen: false,
    ch5GateAnim01: 0,
    ch6EggReclaimed: false,
    ch7WhaleFreed: false,
    ch7GateAnim01: 0,
    ch8ShortcutOpen: false,
    ch8GateAnim01: 0,
    ch8SporeFlareTimer: 0,
    ch9BulkheadOpen: false,
    ch9GateAnim01: 0,
    hatchlingBorn: false,
    queenEscortReady: false,
    keshaStunUsed: false,
    ch11GateOpen: false,
    ch11GateAnim01: 0,
    ch12GateOpen: false,
    ch12GateAnim01: 0,
    ch13LessonsCount: 0,
    ch13KelpDone: false,
    ch13SlipDone: false,
    ch13DuetDone: false,
    ch13GateAnim01: 0,
    ch14BeaconLit: false,
    ch14GateAnim01: 0,
    endingChoiceOpen: false,
    completionLabel: null,
  };

  // Mutate originals after capturing snapshot
  campaign.pearls = 0;
  campaign.collectedPearlIds.length = 0;
  npcs[0].position.x = -99;
  squid.position.z = 0;
  swim.position.set(0, 3, 4);

  assert.equal(snapshot.campaign.pearls, 7);
  assert.deepEqual(snapshot.campaign.collectedPearlIds, ['p_ch2_1']);
  assert.equal(snapshot.npcs[0].position.x, 12.5);
  assert.equal(snapshot.squid.position.z, -31);

  const restoredSwim = createInitialSwimState();
  applySwimSnapshot(restoredSwim, snapshot.swim);
  assert.ok(Math.abs(restoredSwim.position.x - 3.4) < 1e-5);
  assert.ok(Math.abs(restoredSwim.position.z - -28.2) < 1e-5);
  assert.equal(restoredSwim.camYaw, 1.9);
  assert.equal(restoredSwim.fishRoll, 0.22);

  assert.equal(shouldResumeSuspendedBattle(snapshot, undefined), true);
  assert.equal(shouldResumeSuspendedBattle(snapshot, 2), true);
  assert.equal(shouldResumeSuspendedBattle(snapshot, 1), false);
  assert.equal(shouldResumeSuspendedBattle(null, 2), false);

  const corruptSwim = createInitialSwimState();
  applySwimSnapshot(corruptSwim, {
    position: { x: Number.NaN, y: Number.POSITIVE_INFINITY, z: -4 },
    velocity: { x: Number.NaN, y: 0, z: Number.NEGATIVE_INFINITY },
    camYaw: Number.NaN,
    camPitch: 0.2,
    playerYaw: Number.NaN,
    fishQuat: { x: 0, y: 0, z: 0, w: 0 },
    fishRoll: Number.NaN,
    turnFlex: Number.NaN,
  });
  assert.equal(corruptSwim.position.x, 0);
  assert.equal(corruptSwim.position.y, 1.5);
  assert.equal(corruptSwim.position.z, -4);
  assert.equal(corruptSwim.fishQuat.w, 1);
  assert.equal(corruptSwim.fishRoll, 0);

  const partialSnapshot = { chapter: 2 } as unknown as SuspendedBattleSnapshot;
  assert.equal(shouldResumeSuspendedBattle(partialSnapshot, 2), false);

  const missingNestedSwim = {
    ...snapshot,
    swim: { ...snapshot.swim, position: undefined as unknown as typeof snapshot.swim.position },
  };
  assert.equal(shouldResumeSuspendedBattle(missingNestedSwim, 2), false);

  const missingCampaign = {
    ...snapshot,
    campaign: undefined as unknown as typeof snapshot.campaign,
  };
  assert.equal(shouldResumeSuspendedBattle(missingCampaign, 2), false);
});
