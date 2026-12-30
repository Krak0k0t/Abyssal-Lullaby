import type { CharacterMood } from './characterAnimation';

export interface ChapterQuestInput {
  chapter: number;
  playerZ: number;
  npcsMet: readonly string[];
  borisMugCarried: boolean;
  pelicanGateOpen: boolean;
  crabScrapsCount: number;
  crabScrapsTotal: number;
  crabDebrisOpen: boolean;
  whaleContainerCarried: boolean;
  charybdisGateOpen: boolean;
  ch5LureCarried: boolean;
  ch5GateOpen: boolean;
  ch6EggReclaimed: boolean;
  ch7WhaleFreed: boolean;
  ch8ShortcutOpen: boolean;
  ch9BulkheadOpen: boolean;
  hatchlingBorn: boolean;
  pafnutiyInflated: boolean;
  callReactionActive: boolean;
  bathyscapheOpen?: boolean;
  riftGateOpen?: boolean;
  tideSchoolLessons?: number;
  schoolGateOpen?: boolean;
  lighthouseLit?: boolean;
  templeChoiceMade?: boolean;
}

export interface ChapterQuestState {
  stepIndex: number;
  totalSteps: number;
  stepBadge: string;
  moodByNpcId: Record<string, CharacterMood>;
}

const prevChapterByOut = new WeakMap<ChapterQuestState, number>();

function hasNpcMet(npcsMet: readonly string[], npcId: string): boolean {
  for (let i = 0; i < npcsMet.length; i += 1) {
    if (npcsMet[i] === npcId) return true;
  }
  return false;
}

/**
 * Pure scenario tracker computing chapter quest step progression and emotional moods
 * for every story NPC so faces, eyebrows, and body language react to player deeds.
 */
export function computeChapterQuestState(
  input: ChapterQuestInput,
  out?: ChapterQuestState,
): ChapterQuestState {
  const { chapter, npcsMet } = input;
  const playerZ = Number.isFinite(input.playerZ) ? input.playerZ : 0;
  let moods: Record<string, CharacterMood>;
  if (out) {
    moods = out.moodByNpcId;
    if (prevChapterByOut.get(out) !== chapter) {
      for (const key in moods) {
        if (Object.prototype.hasOwnProperty.call(moods, key)) {
          delete moods[key];
        }
      }
      prevChapterByOut.set(out, chapter);
    }
  } else {
    moods = {};
  }
  let stepIndex = 1;
  let totalSteps = 3;

  switch (chapter) {
    case 1: {
      totalSteps = 4;
      if (playerZ <= -66) stepIndex = 4;
      else if (playerZ <= -56) stepIndex = 3;
      else if (playerZ <= -26) stepIndex = 2;
      else stepIndex = 1;
      moods.mildred = input.callReactionActive
        ? 'happy'
        : playerZ < -30
          ? 'alarmed'
          : hasNpcMet(npcsMet, 'mildred')
            ? 'talking'
            : 'curious';
      moods.shrimps = playerZ < -32 ? 'alarmed' : 'curious';
      break;
    }
    case 2: {
      totalSteps = 4;
      if (input.pelicanGateOpen && playerZ <= -62) stepIndex = 4;
      else if (input.pelicanGateOpen) stepIndex = 3;
      else if (input.borisMugCarried || hasNpcMet(npcsMet, 'boris')) stepIndex = 2;
      else stepIndex = 1;
      moods.boris = input.pelicanGateOpen
        ? 'happy'
        : input.borisMugCarried
          ? 'curious'
          : 'sad';
      moods.pafnutiy = input.pafnutiyInflated ? 'alarmed' : 'curious';
      break;
    }
    case 3: {
      totalSteps = 4;
      if (input.crabDebrisOpen && playerZ <= -62) stepIndex = 4;
      else if (input.crabDebrisOpen) stepIndex = 3;
      else if (input.crabScrapsCount >= input.crabScrapsTotal) stepIndex = 3;
      else if (hasNpcMet(npcsMet, 'hermit_crabs')) stepIndex = 2;
      else stepIndex = 1;
      moods.hermit_crabs = input.crabDebrisOpen
        ? 'happy'
        : input.crabScrapsCount >= input.crabScrapsTotal
          ? 'curious'
          : 'talking';
      moods.glafira = input.callReactionActive ? 'happy' : 'calm';
      break;
    }
    case 4: {
      totalSteps = 4;
      if (input.charybdisGateOpen && playerZ <= -62) stepIndex = 4;
      else if (input.charybdisGateOpen) stepIndex = 3;
      else if (input.whaleContainerCarried || hasNpcMet(npcsMet, 'critic_crabs')) stepIndex = 2;
      else stepIndex = 1;
      moods.critic_crabs = input.charybdisGateOpen
        ? 'happy'
        : input.whaleContainerCarried
          ? 'curious'
          : 'talking';
      moods.glafira = input.charybdisGateOpen ? 'happy' : 'curious';
      break;
    }
    case 5: {
      totalSteps = 4;
      if (input.ch5GateOpen && playerZ <= -62) stepIndex = 4;
      else if (input.ch5GateOpen) stepIndex = 3;
      else if (input.ch5LureCarried || hasNpcMet(npcsMet, 'queen_angler')) stepIndex = 2;
      else stepIndex = 1;
      moods.queen_angler = input.ch5GateOpen
        ? 'happy'
        : input.ch5LureCarried
          ? 'curious'
          : 'alarmed';
      moods.critic_crabs = input.ch5GateOpen ? 'happy' : 'talking';
      break;
    }
    case 6: {
      totalSteps = 2;
      stepIndex = input.ch6EggReclaimed ? 2 : 1;
      moods.queen_angler = input.ch6EggReclaimed ? 'happy' : 'alarmed';
      break;
    }
    case 7: {
      totalSteps = 2;
      stepIndex = input.ch7WhaleFreed ? 2 : 1;
      moods.young_whale = input.ch7WhaleFreed ? 'happy' : 'sad';
      moods.glafira = input.ch7WhaleFreed ? 'happy' : 'alarmed';
      break;
    }
    case 8: {
      totalSteps = 2;
      stepIndex = input.ch8ShortcutOpen ? 2 : 1;
      moods.boris = input.ch8ShortcutOpen ? 'happy' : 'curious';
      moods.glafira = input.callReactionActive ? 'happy' : 'calm';
      break;
    }
    case 9: {
      totalSteps = 2;
      stepIndex = input.ch9BulkheadOpen ? 2 : 1;
      moods.kesha = input.ch9BulkheadOpen || input.callReactionActive ? 'happy' : 'alarmed';
      moods.pafnutiy = input.pafnutiyInflated ? 'alarmed' : 'curious';
      break;
    }
    case 10: {
      totalSteps = 2;
      stepIndex = input.hatchlingBorn || playerZ <= -62 ? 2 : 1;
      moods.mildred = 'happy';
      moods.shrimps = 'happy';
      moods.hatchling = 'happy';
      break;
    }
    case 11: {
      totalSteps = 3;
      if (input.bathyscapheOpen && playerZ <= -62) stepIndex = 3;
      else if (input.bathyscapheOpen) stepIndex = 2;
      else stepIndex = 1;
      moods.boris = input.bathyscapheOpen ? 'happy' : 'curious';
      moods.kesha = input.callReactionActive ? 'happy' : 'talking';
      moods.hatchling = input.callReactionActive ? 'happy' : 'curious';
      break;
    }
    case 12: {
      totalSteps = 3;
      if (input.riftGateOpen && playerZ <= -62) stepIndex = 3;
      else if (input.riftGateOpen) stepIndex = 2;
      else stepIndex = 1;
      moods.young_whale = input.riftGateOpen || input.callReactionActive ? 'happy' : 'curious';
      moods.glafira = input.riftGateOpen ? 'happy' : 'calm';
      moods.hatchling = 'curious';
      break;
    }
    case 13: {
      const lessons = Math.max(0, Math.min(3, input.tideSchoolLessons ?? 0));
      totalSteps = 4;
      if (input.schoolGateOpen) stepIndex = 4;
      else stepIndex = Math.min(4, lessons + 1);
      moods.mildred = input.schoolGateOpen ? 'happy' : 'talking';
      moods.glafira = lessons >= 2 ? 'happy' : 'calm';
      moods.hatchling = input.schoolGateOpen || input.callReactionActive ? 'happy' : 'curious';
      break;
    }
    case 14: {
      totalSteps = 3;
      if (input.lighthouseLit && playerZ <= -62) stepIndex = 3;
      else if (input.lighthouseLit) stepIndex = 2;
      else stepIndex = 1;
      moods.kesha = input.lighthouseLit ? 'happy' : 'alarmed';
      moods.boris = input.lighthouseLit ? 'happy' : 'talking';
      moods.hatchling = input.lighthouseLit ? 'happy' : 'curious';
      break;
    }
    case 15:
    default: {
      totalSteps = 2;
      stepIndex = input.templeChoiceMade ? 2 : 1;
      moods.queen_angler = input.templeChoiceMade ? 'happy' : 'calm';
      moods.mildred = input.templeChoiceMade ? 'happy' : 'talking';
      moods.hatchling = 'happy';
      break;
    }
  }

  if (out) {
    if (out.stepIndex !== stepIndex || out.totalSteps !== totalSteps || !out.stepBadge) {
      out.stepBadge = `${stepIndex}/${totalSteps}`;
    }
    out.stepIndex = stepIndex;
    out.totalSteps = totalSteps;
    return out;
  }

  return {
    stepIndex,
    totalSteps,
    stepBadge: `${stepIndex}/${totalSteps}`,
    moodByNpcId: moods,
  };
}
