export type GamePhase = 'DESCENT' | 'ASCENT';

import { createEmptyOceanMemory, type OceanMemoryState } from './oceanMemory';
import {
  createEmptySilencePresenceState,
  type SilencePresenceState,
} from './silencePresence';
import type { SongVoiceId } from './threeVoices';
import {
  type AllyQuestId,
  type EndingId,
  normalizeAllyQuests,
} from './storyExpansion';

export type ChapterId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15;

export type GlowSkinId = 'turquoise' | 'pearl' | 'charcoal';

export interface GlowSkinConfig {
  id: GlowSkinId;
  name: string;
  color: string;
  cost: number;
  anglerLureMultiplier: number;
  chauliodusVisibilityMultiplier: number;
  description: string;
}

export interface ChapterConfig {
  id: ChapterId;
  title: string;
  subtitle: string;
  phase: GamePhase;
  depthRangeMeters: [number, number];
  fogColor: string;
  fogDensity: number;
  ambientColor: string;
  spotColor: string;
  rooms: string[];
  implemented: boolean;
}

export const GLOW_SKINS: Record<GlowSkinId, GlowSkinConfig> = {
  turquoise: {
    id: 'turquoise',
    name: 'Бирюзовый Зов',
    color: '#26e8d4',
    cost: 0,
    anglerLureMultiplier: 1.0,
    chauliodusVisibilityMultiplier: 1.0,
    description: 'Родное свечение мамы-рыбки.',
  },
  pearl: {
    id: 'pearl',
    name: 'Жемчужный блик',
    color: '#f5e7c4',
    cost: 5,
    anglerLureMultiplier: 1.35,
    chauliodusVisibilityMultiplier: 1.1,
    description: 'Яркий свет: удильщики охотнее ведутся на приманку.',
  },
  charcoal: {
    id: 'charcoal',
    name: 'Угольная тень',
    color: '#3f7c85',
    cost: 8,
    anglerLureMultiplier: 0.85,
    chauliodusVisibilityMultiplier: 0.65,
    description: 'Приглушённое свечение: хаулиоды хуже замечают вас в темноте.',
  },
};

export interface HideoutUpgrade {
  id: 'coral_veil' | 'silent_fins';
  name: string;
  cost: number;
  description: string;
}

export const HIDEOUT_UPGRADES: HideoutUpgrade[] = [
  {
    id: 'coral_veil',
    name: 'Коралловая вуаль',
    cost: 4,
    description: 'Укрытия быстрее гасят свечение мамы и икринки.',
  },
  {
    id: 'silent_fins',
    name: 'Бесшумные плавники',
    cost: 6,
    description: 'Снижает шум плавания рядом со спящими хищниками.',
  },
];

export const HIDEOUT_UPGRADE_BY_ID: ReadonlyMap<HideoutUpgrade['id'], HideoutUpgrade> = new Map(
  HIDEOUT_UPGRADES.map((upgrade) => [upgrade.id, upgrade]),
);

export const CHAPTERS: Record<ChapterId, ChapterConfig> = {
  1: {
    id: 1,
    title: 'Тихий риф',
    subtitle: 'Мелководье · Обучение',
    phase: 'DESCENT',
    depthRangeMeters: [12, 48],
    fogColor: '#052236',
    fogDensity: 0.015,
    ambientColor: '#164e6b',
    spotColor: '#5ec9f0',
    rooms: ['ch1_reef_entry', 'ch1_squid_patrol', 'ch1_trawler_net'],
    implemented: true,
  },
  2: {
    id: 2,
    title: 'Поющий кит',
    subtitle: 'Сумеречный риф и затонувший лайнер',
    phase: 'DESCENT',
    depthRangeMeters: [50, 140],
    fogColor: '#041b2c',
    fogDensity: 0.018,
    ambientColor: '#113c54',
    spotColor: '#3f96b8',
    rooms: ['ch2_liner_hull', 'ch2_galley', 'ch2_pelican_gate'],
    implemented: true,
  },
  3: {
    id: 3,
    title: 'Мёртвый шёпот',
    subtitle: 'Ламинариевый лес',
    phase: 'DESCENT',
    depthRangeMeters: [140, 280],
    fogColor: '#041f1c',
    fogDensity: 0.02,
    ambientColor: '#0f3d36',
    spotColor: '#2c8276',
    rooms: ['ch3_kelp_edge', 'ch3_whisper_corridor', 'ch3_crab_outpost'],
    implemented: true,
  },
  4: {
    id: 4,
    title: 'Кладбище левиафанов',
    subtitle: 'Скелеты китов и крабовий кранчик',
    phase: 'DESCENT',
    depthRangeMeters: [280, 480],
    fogColor: '#071624',
    fogDensity: 0.022,
    ambientColor: '#15293d',
    spotColor: '#3b5878',
    rooms: ['ch4_ribcage_hall', 'ch4_sperm_whale', 'ch4_charybdis_gate'],
    implemented: true,
  },
  5: {
    id: 5,
    title: 'Чёрные курильщики',
    subtitle: 'Хадальная зона и Королева-удильщица',
    phase: 'DESCENT',
    depthRangeMeters: [480, 720],
    fogColor: '#0a1019',
    fogDensity: 0.025,
    ambientColor: '#26171a',
    spotColor: '#4e2f37',
    rooms: ['ch5_thermal_vents', 'ch5_queen_nest'],
    implemented: true,
  },
  6: {
    id: 6,
    title: 'Бирюзовое сердце',
    subtitle: 'Дно бездны · Перелом',
    phase: 'DESCENT',
    depthRangeMeters: [720, 820],
    fogColor: '#030812',
    fogDensity: 0.028,
    ambientColor: '#0a2433',
    spotColor: '#26e8d4',
    rooms: ['ch6_abyss_heart'],
    implemented: true,
  },
  7: {
    id: 7,
    title: 'Прорыв из бездны',
    subtitle: 'Дорога наверх · Волны кальмаров',
    phase: 'ASCENT',
    depthRangeMeters: [820, 480],
    fogColor: '#08121f',
    fogDensity: 0.024,
    ambientColor: '#1a2d42',
    spotColor: '#3b6285',
    rooms: ['ch7_thermal_updraft', 'ch7_whale_rescue'],
    implemented: true,
  },
  8: {
    id: 8,
    title: 'Ламинариевый мятеж',
    subtitle: 'Свет икринки сквозь водоросли',
    phase: 'ASCENT',
    depthRangeMeters: [480, 200],
    fogColor: '#041f1c',
    fogDensity: 0.02,
    ambientColor: '#12423a',
    spotColor: '#369487',
    rooms: ['ch8_dark_clearings', 'ch8_boris_shortcut'],
    implemented: true,
  },
  9: {
    id: 9,
    title: '«Поющий кит». Тревога',
    subtitle: 'Ящики-укрытия и попугай Кеша',
    phase: 'ASCENT',
    depthRangeMeters: [200, 60],
    fogColor: '#051f33',
    fogDensity: 0.017,
    ambientColor: '#184461',
    spotColor: '#48a4cc',
    rooms: ['ch9_cabins', 'ch9_kesha_atrium'],
    implemented: true,
  },
  10: {
    id: 10,
    title: 'Наверх. Тихий риф',
    subtitle: 'Вылупление малька и свет поверхности',
    phase: 'ASCENT',
    depthRangeMeters: [60, 4],
    fogColor: '#08334d',
    fogDensity: 0.012,
    ambientColor: '#246d91',
    spotColor: '#7be0ff',
    rooms: ['ch10_surface_sprint', 'ch10_hatchling_coral'],
    implemented: true,
  },
  11: {
    id: 11,
    title: 'Ледяной шельф',
    subtitle: 'Дрейфующие льды и батискаф Бориса',
    phase: 'DESCENT',
    depthRangeMeters: [12, 95],
    fogColor: '#072a42',
    fogDensity: 0.015,
    ambientColor: '#1f5a78',
    spotColor: '#8ae8ff',
    rooms: ['ch11_ice_shelf', 'ch11_bathyscaphe_gate'],
    implemented: true,
  },
  12: {
    id: 12,
    title: 'Подлёдная расщелина',
    subtitle: 'Слепой ледяной левиафан и китовая стая',
    phase: 'DESCENT',
    depthRangeMeters: [95, 240],
    fogColor: '#051a30',
    fogDensity: 0.018,
    ambientColor: '#144466',
    spotColor: '#69d4ff',
    rooms: ['ch12_crystal_rift', 'ch12_whale_escort'],
    implemented: true,
  },
  13: {
    id: 13,
    title: 'Школа Прилива',
    subtitle: 'Уроки скрытности, потоков и Дуэта Зова',
    phase: 'ASCENT',
    depthRangeMeters: [240, 80],
    fogColor: '#062638',
    fogDensity: 0.015,
    ambientColor: '#175469',
    spotColor: '#62f2df',
    rooms: ['ch13_tide_lessons', 'ch13_duet_gate'],
    implemented: true,
  },
  14: {
    id: 14,
    title: 'Костяной Маяк',
    subtitle: 'Древний китовый маяк на краю бездны',
    phase: 'ASCENT',
    depthRangeMeters: [80, 14],
    fogColor: '#0a2136',
    fogDensity: 0.013,
    ambientColor: '#254f6b',
    spotColor: '#ffd485',
    rooms: ['ch14_beacon_climb', 'ch14_lighthouse_crown'],
    implemented: true,
  },
  15: {
    id: 15,
    title: 'Затонувший Храм Песни',
    subtitle: 'Тайная глава · Алтарь Двух Судеб',
    phase: 'ASCENT',
    depthRangeMeters: [420, 380],
    fogColor: '#061a2e',
    fogDensity: 0.014,
    ambientColor: '#184b66',
    spotColor: '#5cf7e8',
    rooms: ['ch15_temple_nave', 'ch15_heart_altar'],
    implemented: true,
  },
};

export type ChapterRank = 'S' | 'A' | 'B';

export interface QuestStatus {
  borisMug: boolean;
  crabDebris: boolean;
  whaleContainer: boolean;
  queenEscort?: boolean;
  eggReclaimed?: boolean;
  whaleRescued?: boolean;
  borisShortcut?: boolean;
  keshaAlert?: boolean;
  hatchlingBorn?: boolean;
  bathyscapheOpen?: boolean;
  riftGateOpen?: boolean;
  tideSchoolGraduated?: boolean;
  lighthouseLit?: boolean;
  templeHeartChoice?: EndingId | null;
}

export interface CampaignState {
  chapter: ChapterId;
  phase: GamePhase;
  currentRoomId: string;
  checkpointRoomId: string;
  pearls: number;
  collectedPearlIds: string[];
  collectedRelicIds: string[];
  bestRankByChapter: Partial<Record<ChapterId, ChapterRank>>;
  bestStarsByChapter: Partial<Record<ChapterId, number>>;
  chapterHitsTaken: number;
  chapterTimesSpotted: number;
  activeSkin: GlowSkinId;
  unlockedSkins: GlowSkinId[];
  upgrades: string[];
  hasDashMutation: boolean;
  quests: QuestStatus;
  deathsByRoom: Record<string, number>;
  consecutiveDeathsInRoom: Record<string, number>;
  lastCallTimeSec: number;
  styleDodgeCombo: number;
  totalStyleDodges: number;
  npcsMet: string[];
  allyQuests: AllyQuestId[];
  tideSchoolLessons: number;
  chosenEnding: EndingId | null;
  unlockedEndings: EndingId[];
  secretTempleUnlocked: boolean;
  archiveEvidenceIds?: string[];
  ch1OpeningCompleted?: boolean;
  activeVoice?: SongVoiceId;
  unlockedVoices?: SongVoiceId[];
  oceanMemory?: OceanMemoryState;
  silencePresence?: SilencePresenceState;
  startedAtMs: number;
}

export function createCampaignState(chapter: ChapterId = 1): CampaignState {
  const cfg = CHAPTERS[chapter];
  const initialRoom = cfg.rooms[0];
  const postHatchling = chapter >= 11;
  return {
    chapter,
    phase: cfg.phase,
    currentRoomId: initialRoom,
    checkpointRoomId: initialRoom,
    pearls: 0,
    collectedPearlIds: [],
    collectedRelicIds: [],
    bestRankByChapter: {},
    bestStarsByChapter: {},
    chapterHitsTaken: 0,
    chapterTimesSpotted: 0,
    activeSkin: 'turquoise',
    unlockedSkins: ['turquoise'],
    upgrades: [],
    hasDashMutation: postHatchling,
    quests: {
      borisMug: postHatchling,
      crabDebris: false,
      whaleContainer: false,
      queenEscort: false,
      eggReclaimed: chapter >= 7,
      whaleRescued: false,
      borisShortcut: false,
      keshaAlert: false,
      hatchlingBorn: postHatchling,
      bathyscapheOpen: false,
      riftGateOpen: false,
      tideSchoolGraduated: false,
      lighthouseLit: false,
      templeHeartChoice: null,
    },
    deathsByRoom: {},
    consecutiveDeathsInRoom: {},
    lastCallTimeSec: -999,
    styleDodgeCombo: 0,
    totalStyleDodges: 0,
    npcsMet: [],
    allyQuests: [],
    tideSchoolLessons: 0,
    chosenEnding: null,
    unlockedEndings: [],
    secretTempleUnlocked: chapter === 15,
    archiveEvidenceIds: [],
    ch1OpeningCompleted: chapter > 1,
    activeVoice: chapter >= 2 ? 'resonance' : 'whisper',
    unlockedVoices: chapter >= 2 ? ['whisper', 'resonance', 'cry'] : ['whisper'],
    oceanMemory: createEmptyOceanMemory(),
    silencePresence: createEmptySilencePresenceState(),
    startedAtMs: Date.now(),
  };
}

export function getPredatorSpeedMultiplier(
  state: CampaignState,
  roomId: string = state.currentRoomId,
): number {
  const consecutive = state.consecutiveDeathsInRoom[roomId] ?? 0;
  return consecutive >= 2 ? 0.8 : 1.0;
}

export function getPlayerSpeedMultiplier(state: CampaignState): number {
  return state.phase === 'ASCENT' ? 0.85 : 1.0;
}

export function getCallCooldownSec(phase: GamePhase): number {
  return phase === 'ASCENT' ? 15 : 2.5;
}

export function canEmitCall(state: CampaignState, nowSec: number): boolean {
  return nowSec - state.lastCallTimeSec >= getCallCooldownSec(state.phase);
}

export function emitCall(
  state: CampaignState,
  nowSec: number,
): { state: CampaignState; fired: boolean; stunDurationSec: number } {
  if (!canEmitCall(state, nowSec)) {
    return { state, fired: false, stunDurationSec: 0 };
  }
  return {
    state: { ...state, lastCallTimeSec: nowSec },
    fired: true,
    stunDurationSec: state.phase === 'ASCENT' ? 2.0 : 0,
  };
}

export function recordRoomDeath(
  state: CampaignState,
  roomId: string = state.currentRoomId,
): CampaignState {
  return {
    ...state,
    styleDodgeCombo: 0,
    deathsByRoom: {
      ...state.deathsByRoom,
      [roomId]: (state.deathsByRoom[roomId] ?? 0) + 1,
    },
    consecutiveDeathsInRoom: {
      ...state.consecutiveDeathsInRoom,
      [roomId]: (state.consecutiveDeathsInRoom[roomId] ?? 0) + 1,
    },
  };
}

export function advanceToRoom(
  state: CampaignState,
  nextRoomId: string,
): CampaignState {
  if (state.currentRoomId === nextRoomId) return state;
  return {
    ...state,
    currentRoomId: nextRoomId,
    checkpointRoomId: nextRoomId,
    consecutiveDeathsInRoom: {
      ...state.consecutiveDeathsInRoom,
      [state.currentRoomId]: 0,
      [nextRoomId]: 0,
    },
  };
}

export function collectPearl(state: CampaignState, pearlId: string): CampaignState {
  if (state.collectedPearlIds.includes(pearlId)) return state;
  return {
    ...state,
    pearls: state.pearls + 1,
    collectedPearlIds: [...state.collectedPearlIds, pearlId],
  };
}

export function collectLoreRelic(state: CampaignState, relicId: string): {
  state: CampaignState;
  isNew: boolean;
} {
  if (state.collectedRelicIds.includes(relicId)) {
    return { state, isNew: false };
  }
  return {
    state: {
      ...state,
      pearls: state.pearls + 2,
      collectedRelicIds: [...state.collectedRelicIds, relicId],
    },
    isNew: true,
  };
}

export function recordChapterHit(state: CampaignState): CampaignState {
  return {
    ...state,
    chapterHitsTaken: state.chapterHitsTaken + 1,
  };
}

export function recordPredatorSpot(state: CampaignState): CampaignState {
  return {
    ...state,
    chapterTimesSpotted: state.chapterTimesSpotted + 1,
  };
}

export function calculateChapterRank(
  hitsTaken: number,
  spotsCount: number,
): ChapterRank {
  if (hitsTaken === 0 && spotsCount <= 1) return 'S';
  if (hitsTaken <= 1 && spotsCount <= 3) return 'A';
  return 'B';
}

const RANK_ORDER: Record<ChapterRank, number> = { B: 1, A: 2, S: 3 };

export interface ChapterMasteryBreakdown {
  zeroDamage: boolean;
  allPearls: boolean;
  relicFound: boolean;
  starsEarned: number;
}

export function evaluateChapterMasteryChallenges(
  state: CampaignState,
  chapterPearlIds: readonly string[],
  chapterRelicId: string | undefined,
): ChapterMasteryBreakdown {
  const zeroDamage = (state.chapterHitsTaken ?? 0) === 0;
  let allPearls = chapterPearlIds.length > 0;
  if (allPearls) {
    for (let i = 0; i < chapterPearlIds.length; i += 1) {
      if (!state.collectedPearlIds.includes(chapterPearlIds[i])) {
        allPearls = false;
        break;
      }
    }
  }
  const relicFound = chapterRelicId
    ? state.collectedRelicIds.includes(chapterRelicId)
    : false;
  const starsEarned = (zeroDamage ? 1 : 0) + (allPearls ? 1 : 0) + (relicFound ? 1 : 0);
  return { zeroDamage, allPearls, relicFound, starsEarned };
}

export function completeChapterMastery(
  state: CampaignState,
  chapter: ChapterId = state.chapter,
  chapterPearlIds: readonly string[] = [],
  chapterRelicId?: string,
): {
  state: CampaignState;
  rank: ChapterRank;
  awardedSRankBonus: boolean;
  mastery: ChapterMasteryBreakdown;
  awardedAllStarsBonus: boolean;
} {
  const rank = calculateChapterRank(state.chapterHitsTaken ?? 0, state.chapterTimesSpotted ?? 0);
  const prevBest = state.bestRankByChapter?.[chapter];
  const nextBest =
    !prevBest || RANK_ORDER[rank] > RANK_ORDER[prevBest] ? rank : prevBest;
  const awardedSRankBonus = rank === 'S' && prevBest !== 'S';

  const mastery = evaluateChapterMasteryChallenges(state, chapterPearlIds, chapterRelicId);
  const prevBestStars = state.bestStarsByChapter?.[chapter] ?? 0;
  const nextBestStars = Math.max(prevBestStars, mastery.starsEarned);
  const awardedAllStarsBonus = mastery.starsEarned === 3 && prevBestStars < 3;
  const bonusPearls = (awardedSRankBonus ? 2 : 0) + (awardedAllStarsBonus ? 1 : 0);

  return {
    state: {
      ...state,
      pearls: state.pearls + bonusPearls,
      bestRankByChapter: {
        ...(state.bestRankByChapter ?? {}),
        [chapter]: nextBest,
      },
      bestStarsByChapter: {
        ...(state.bestStarsByChapter ?? {}),
        [chapter]: nextBestStars,
      },
    },
    rank,
    awardedSRankBonus,
    mastery,
    awardedAllStarsBonus,
  };
}

export function purchaseGlowSkin(
  state: CampaignState,
  skinId: GlowSkinId,
): { state: CampaignState; ok: boolean } {
  if (state.unlockedSkins.includes(skinId)) {
    return { state: { ...state, activeSkin: skinId }, ok: true };
  }
  const skin = GLOW_SKINS[skinId];
  if (state.pearls < skin.cost) {
    return { state, ok: false };
  }
  return {
    state: {
      ...state,
      pearls: state.pearls - skin.cost,
      unlockedSkins: [...state.unlockedSkins, skinId],
      activeSkin: skinId,
    },
    ok: true,
  };
}

export function purchaseHideoutUpgrade(
  state: CampaignState,
  upgradeId: 'coral_veil' | 'silent_fins',
): { state: CampaignState; ok: boolean } {
  if (state.upgrades.includes(upgradeId)) {
    return { state, ok: true };
  }
  const upgrade = HIDEOUT_UPGRADE_BY_ID.get(upgradeId);
  if (!upgrade || state.pearls < upgrade.cost) {
    return { state, ok: false };
  }
  return {
    state: {
      ...state,
      pearls: state.pearls - upgrade.cost,
      upgrades: [...state.upgrades, upgradeId],
    },
    ok: true,
  };
}

function appendNpcMet(npcsMet: readonly string[], npcId: string): string[] {
  if (npcsMet.includes(npcId)) {
    return npcsMet as string[];
  }
  return [...npcsMet, npcId];
}

export function completeBorisMugQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    hasDashMutation: true,
    quests: {
      ...state.quests,
      borisMug: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'boris'),
  };
}

export function completeCrabDebrisQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      crabDebris: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'hermit_crabs'),
  };
}

export function completeWhaleContainerQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      whaleContainer: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'critic_crabs'),
  };
}

export function completeQueenEscortQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      queenEscort: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'queen_angler'),
  };
}

export function completeWhaleRescueQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      whaleRescued: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'young_whale'),
  };
}

export function completeBorisShortcutQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      borisShortcut: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'boris'),
  };
}

export function completeKeshaAlertQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      keshaAlert: true,
    },
    npcsMet: appendNpcMet(state.npcsMet, 'kesha'),
  };
}

export function completeHatchlingQuest(state: CampaignState): CampaignState {
  return {
    ...state,
    quests: {
      ...state.quests,
      hatchlingBorn: true,
    },
  };
}

export function completeAllyQuest(
  state: CampaignState,
  questId: AllyQuestId,
): { state: CampaignState; isNew: boolean } {
  if (Array.isArray(state.allyQuests) && state.allyQuests.includes(questId)) {
    return { state, isNew: false };
  }
  const current = normalizeAllyQuests(state.allyQuests);
  if (current.includes(questId)) {
    return { state, isNew: false };
  }
  return {
    state: {
      ...state,
      allyQuests: [...current, questId],
    },
    isNew: true,
  };
}

export function setTideSchoolLessons(
  state: CampaignState,
  lessonsCount: number,
): CampaignState {
  const clamped = Math.max(0, Math.min(3, Math.floor(Number.isFinite(lessonsCount) ? lessonsCount : 0)));
  const graduated = clamped >= 3;
  return {
    ...state,
    tideSchoolLessons: Math.max(state.tideSchoolLessons ?? 0, clamped),
    quests: {
      ...state.quests,
      tideSchoolGraduated: Boolean(state.quests.tideSchoolGraduated || graduated),
    },
  };
}

export function recordChosenEnding(
  state: CampaignState,
  ending: EndingId,
): CampaignState {
  const prevUnlocked = Array.isArray(state.unlockedEndings) ? state.unlockedEndings : [];
  const nextUnlocked = prevUnlocked.includes(ending)
    ? prevUnlocked
    : [...prevUnlocked, ending];
  return {
    ...state,
    chosenEnding: ending,
    unlockedEndings: nextUnlocked,
    secretTempleUnlocked: true,
    quests: {
      ...state.quests,
      templeHeartChoice: ending,
    },
  };
}

export function registerStyleDodge(
  state: CampaignState,
): { state: CampaignState; awardedPearl: boolean } {
  const nextCombo = state.styleDodgeCombo + 1;
  const awardedPearl = nextCombo >= 3;
  return {
    state: {
      ...state,
      styleDodgeCombo: awardedPearl ? 0 : nextCombo,
      totalStyleDodges: state.totalStyleDodges + 1,
      pearls: awardedPearl ? state.pearls + 1 : state.pearls,
    },
    awardedPearl,
  };
}

export function triggerEggPickupAscent(state: CampaignState): CampaignState {
  return {
    ...state,
    chapter: Math.max(state.chapter, 6) as ChapterId,
    phase: 'ASCENT',
    lastCallTimeSec: -999,
    quests: {
      ...state.quests,
      eggReclaimed: true,
    },
  };
}

export interface BalanceTelemetry {
  chapter: ChapterId;
  phase: GamePhase;
  elapsedSec: number;
  pearlsCollected: number;
  deathsByRoom: Record<string, number>;
  totalDeaths: number;
  questsCompleted: string[];
  npcsMet: string[];
  totalStyleDodges: number;
  relicsCollected: number;
}

export function buildBalanceTelemetry(
  state: CampaignState,
  elapsedSec: number,
): BalanceTelemetry {
  const questsCompleted: string[] = [];
  if (state.quests.borisMug) questsCompleted.push('borisMug');
  if (state.quests.crabDebris) questsCompleted.push('crabDebris');
  if (state.quests.whaleContainer) questsCompleted.push('whaleContainer');
  if (state.quests.queenEscort) questsCompleted.push('queenEscort');
  if (state.quests.eggReclaimed) questsCompleted.push('eggReclaimed');
  if (state.quests.whaleRescued) questsCompleted.push('whaleRescued');
  if (state.quests.borisShortcut) questsCompleted.push('borisShortcut');
  if (state.quests.keshaAlert) questsCompleted.push('keshaAlert');
  if (state.quests.hatchlingBorn) questsCompleted.push('hatchlingBorn');
  if (state.quests.bathyscapheOpen) questsCompleted.push('bathyscapheOpen');
  if (state.quests.riftGateOpen) questsCompleted.push('riftGateOpen');
  if (state.quests.tideSchoolGraduated) questsCompleted.push('tideSchoolGraduated');
  if (state.quests.lighthouseLit) questsCompleted.push('lighthouseLit');
  if (state.quests.templeHeartChoice) questsCompleted.push('templeHeartChoice');

  let totalDeaths = 0;
  for (const room in state.deathsByRoom) {
    if (Object.prototype.hasOwnProperty.call(state.deathsByRoom, room)) {
      const count = state.deathsByRoom[room];
      if (Number.isFinite(count) && count > 0) {
        totalDeaths += count;
      }
    }
  }

  return {
    chapter: state.chapter,
    phase: state.phase,
    elapsedSec: Math.round(elapsedSec * 10) / 10,
    pearlsCollected: state.pearls,
    deathsByRoom: { ...state.deathsByRoom },
    totalDeaths,
    questsCompleted,
    npcsMet: [...state.npcsMet],
    totalStyleDodges: state.totalStyleDodges,
    relicsCollected: state.collectedRelicIds.length,
  };
}
