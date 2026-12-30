import { CampaignState, ChapterId } from './campaign';
import { NPCData } from './npc';
import { SquidEntity } from './physics';
import { CameraRigOffset, SwimState } from './swimControls';

export interface SuspendedSwimSnapshot {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  camYaw: number;
  camPitch: number;
  playerYaw: number;
  fishQuat: { x: number; y: number; z: number; w: number };
  fishRoll: number;
  turnFlex: number;
}

export interface SuspendedBattleSnapshot {
  chapter: ChapterId;
  campaign: CampaignState;
  npcs: NPCData[];
  squid: SquidEntity;
  swim: SuspendedSwimSnapshot;
  cameraOffset: CameraRigOffset;
  swimDistance: number;
  health: number;
  maxHealth: number;
  hurtInvulnTimer: number;
  playElapsedSec: number;
  dashBoostTimer: number;
  dashCooldownTimer: number;
  callSonarTimer: number;
  eggResonanceTimer: number;
  inUpdraftCurrent: boolean;
  inKelpStealthActive: boolean;
  kelpStealthNoiseMult: number;
  slipstreamBoostTimer: number;
  lastSlipstreamRingId: string | null;
  callReactionTimer: number;
  guardianWhisperTimer: number;
  whaleSongCooldown: number;
  fovCurrent: number;
  borisMugCarried: boolean;
  pelicanGateOpen: boolean;
  pelicanGateAnim01: number;
  pafnutiySwellTimer: number;
  pafnutiyScale: number;
  collectedScrapIds: string[];
  ch3DebrisOpen: boolean;
  ch3DebrisAnim01: number;
  whaleContainerCarried: boolean;
  ch4GateOpen: boolean;
  ch4GateAnim01: number;
  ch5LureCarried: boolean;
  ch5GateOpen: boolean;
  ch5GateAnim01: number;
  ch6EggReclaimed: boolean;
  ch7WhaleFreed: boolean;
  ch7GateAnim01: number;
  ch8ShortcutOpen: boolean;
  ch8GateAnim01: number;
  ch8SporeFlareTimer: number;
  ch9BulkheadOpen: boolean;
  ch9GateAnim01: number;
  hatchlingBorn: boolean;
  queenEscortReady: boolean;
  keshaStunUsed: boolean;
  ch11GateOpen: boolean;
  ch11GateAnim01: number;
  ch12GateOpen: boolean;
  ch12GateAnim01: number;
  ch13LessonsCount: number;
  ch13KelpDone: boolean;
  ch13SlipDone: boolean;
  ch13DuetDone: boolean;
  ch13GateAnim01: number;
  ch14BeaconLit: boolean;
  ch14GateAnim01: number;
  endingChoiceOpen: boolean;
  completionLabel: string | null;
}

export function cloneCampaignState(c: CampaignState): CampaignState {
  return {
    ...c,
    collectedPearlIds: [...c.collectedPearlIds],
    collectedRelicIds: [...c.collectedRelicIds],
    bestRankByChapter: { ...c.bestRankByChapter },
    bestStarsByChapter: { ...(c.bestStarsByChapter ?? {}) },
    unlockedSkins: [...c.unlockedSkins],
    upgrades: [...c.upgrades],
    quests: { ...c.quests },
    deathsByRoom: { ...c.deathsByRoom },
    consecutiveDeathsInRoom: { ...c.consecutiveDeathsInRoom },
    npcsMet: [...c.npcsMet],
    allyQuests: [...(c.allyQuests ?? [])],
    unlockedEndings: [...(c.unlockedEndings ?? [])],
  };
}

export function cloneNpcList(npcs: NPCData[]): NPCData[] {
  const len = npcs.length;
  const out = new Array<NPCData>(len);
  for (let i = 0; i < len; i += 1) {
    const n = npcs[i];
    out[i] = {
      ...n,
      lines: [n.lines[0], n.lines[1]],
      panicLines: n.panicLines ? [n.panicLines[0], n.panicLines[1]] : undefined,
      activeText: [n.activeText[0], n.activeText[1]],
      position: { ...n.position },
      anchorPosition: { ...n.anchorPosition },
    };
  }
  return out;
}

export function cloneSquidEntity(s: SquidEntity): SquidEntity {
  return {
    ...s,
    position: { ...s.position },
    velocity: { ...s.velocity },
    dashDir: { ...s.dashDir },
    distractTarget: s.distractTarget ? { ...s.distractTarget } : null,
  };
}

export function snapshotSwimState(swim: SwimState): SuspendedSwimSnapshot {
  return {
    position: {
      x: swim.position.x,
      y: swim.position.y,
      z: swim.position.z,
    },
    velocity: {
      x: swim.velocity.x,
      y: swim.velocity.y,
      z: swim.velocity.z,
    },
    camYaw: swim.camYaw,
    camPitch: swim.camPitch,
    playerYaw: swim.playerYaw,
    fishQuat: {
      x: swim.fishQuat.x,
      y: swim.fishQuat.y,
      z: swim.fishQuat.z,
      w: swim.fishQuat.w,
    },
    fishRoll: swim.fishRoll,
    turnFlex: swim.turnFlex,
  };
}

function finiteOr(val: number, fallback: number): number {
  return Number.isFinite(val) ? val : fallback;
}

export function applySwimSnapshot(swim: SwimState, snap: SuspendedSwimSnapshot): void {
  swim.position.set(
    finiteOr(snap.position.x, 0),
    finiteOr(snap.position.y, 1.5),
    finiteOr(snap.position.z, 0),
  );
  swim.velocity.set(
    finiteOr(snap.velocity.x, 0),
    finiteOr(snap.velocity.y, 0),
    finiteOr(snap.velocity.z, 0),
  );
  swim.camYaw = finiteOr(snap.camYaw, 0);
  swim.camPitch = finiteOr(snap.camPitch, 0);
  swim.playerYaw = finiteOr(snap.playerYaw, 0);
  const qx = finiteOr(snap.fishQuat.x, 0);
  const qy = finiteOr(snap.fishQuat.y, 0);
  const qz = finiteOr(snap.fishQuat.z, 0);
  const qw = finiteOr(snap.fishQuat.w, 1);
  if (qx === 0 && qy === 0 && qz === 0 && qw === 0) {
    swim.fishQuat.set(0, 0, 0, 1);
  } else {
    swim.fishQuat.set(qx, qy, qz, qw);
  }
  swim.fishRoll = finiteOr(snap.fishRoll, 0);
  swim.turnFlex = finiteOr(snap.turnFlex, 0);
}

export function shouldResumeSuspendedBattle(
  snapshot: SuspendedBattleSnapshot | null | undefined,
  targetChapter?: ChapterId,
): snapshot is SuspendedBattleSnapshot {
  if (
    !snapshot ||
    !snapshot.campaign ||
    !snapshot.swim ||
    !snapshot.swim.position ||
    !snapshot.swim.velocity ||
    !snapshot.swim.fishQuat ||
    !snapshot.squid ||
    !Array.isArray(snapshot.npcs)
  ) {
    return false;
  }
  if (targetChapter !== undefined && targetChapter !== snapshot.chapter) {
    return false;
  }
  return true;
}
