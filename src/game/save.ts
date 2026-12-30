import {
  CampaignState,
  ChapterId,
  ChapterRank,
  CHAPTERS,
  createCampaignState,
  GlowSkinId,
  QuestStatus,
} from './campaign';
import {
  type AllyQuestId,
  type EndingId,
  normalizeAllyQuests,
} from './storyExpansion';

import {
  mergeOceanMemory,
  sanitizeOceanMemory,
  type OceanMemoryState,
} from './oceanMemory';
import {
  sanitizeActiveVoice,
  sanitizeUnlockedVoices,
  type SongVoiceId,
} from './threeVoices';
import {
  sanitizeSilencePresenceState,
  type SilencePresenceState,
} from './silencePresence';

export const SAVE_STORAGE_KEY = 'deep_fish_campaign_save_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveData {
  version: 1;
  highestChapter: ChapterId;
  currentChapter: ChapterId;
  pearls: number;
  collectedPearlIds: string[];
  collectedRelicIds: string[];
  bestRankByChapter: Partial<Record<ChapterId, ChapterRank>>;
  bestStarsByChapter?: Partial<Record<ChapterId, number>>;
  npcsMet: string[];
  activeSkin: GlowSkinId;
  unlockedSkins: GlowSkinId[];
  upgrades: string[];
  hasDashMutation: boolean;
  quests: QuestStatus;
  allyQuests?: AllyQuestId[];
  tideSchoolBestGrade?: 'S' | 'A' | 'B';
  chosenEnding?: EndingId | null;
  unlockedEndings?: EndingId[];
  secretTempleUnlocked?: boolean;
  archiveEvidenceIds?: string[];
  ch1OpeningCompleted?: boolean;
  activeVoice?: SongVoiceId;
  unlockedVoices?: SongVoiceId[];
  oceanMemory?: OceanMemoryState;
  silencePresence?: SilencePresenceState;
  savedAtIso: string;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function clampChapter(ch: unknown): ChapterId {
  const num = Number(ch);
  if (Number.isInteger(num) && num >= 1 && num <= 15) {
    return num as ChapterId;
  }
  return 1;
}

const RANK_ORDER: Record<ChapterRank, number> = { B: 1, A: 2, S: 3 };

function sanitizeBestRanks(
  raw: unknown,
): Partial<Record<ChapterId, ChapterRank>> {
  const result: Partial<Record<ChapterId, ChapterRank>> = {};
  if (!raw || typeof raw !== 'object') return result;
  const obj = raw as Record<string, unknown>;
  for (const k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
    const ch = Number(k);
    const v = obj[k];
    if (
      Number.isInteger(ch) &&
      ch >= 1 &&
      ch <= 15 &&
      (v === 'S' || v === 'A' || v === 'B')
    ) {
      result[ch as ChapterId] = v;
    }
  }
  return result;
}

function sanitizeBestStars(
  raw: unknown,
): Partial<Record<ChapterId, number>> {
  const result: Partial<Record<ChapterId, number>> = {};
  if (!raw || typeof raw !== 'object') return result;
  const obj = raw as Record<string, unknown>;
  for (const k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
    const ch = Number(k);
    const stars = Number(obj[k]);
    if (Number.isInteger(ch) && ch >= 1 && ch <= 15 && Number.isFinite(stars)) {
      result[ch as ChapterId] = Math.max(0, Math.min(3, Math.floor(stars)));
    }
  }
  return result;
}

function sanitizeEndings(raw: unknown): EndingId[] {
  if (!Array.isArray(raw)) return [];
  const out: EndingId[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const v = raw[i];
    if ((v === 'harmony' || v === 'beacon') && !out.includes(v)) {
      out.push(v);
    }
  }
  return out;
}

function dedupeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const v = raw[i];
    if (typeof v === 'string' && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function dedupeUnlockedSkins(raw: unknown): GlowSkinId[] {
  const out: GlowSkinId[] = [];
  let hasTurquoise = false;
  let hasPearl = false;
  let hasCharcoal = false;
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 1) {
      const v = raw[i];
      if (v === 'turquoise' && !hasTurquoise) {
        hasTurquoise = true;
        out.push('turquoise');
      } else if (v === 'pearl' && !hasPearl) {
        hasPearl = true;
        out.push('pearl');
      } else if (v === 'charcoal' && !hasCharcoal) {
        hasCharcoal = true;
        out.push('charcoal');
      }
    }
  }
  if (!hasTurquoise) {
    out.unshift('turquoise');
  }
  return out;
}

function mergeNormalizedAllyQuests(
  first: ReadonlyArray<string> | undefined,
  second: ReadonlyArray<string> | undefined,
): AllyQuestId[] {
  if (!first || first.length === 0) return normalizeAllyQuests(second);
  if (!second || second.length === 0) return normalizeAllyQuests(first);
  const normalizedA = normalizeAllyQuests(first);
  const normalizedB = normalizeAllyQuests(second);
  for (let i = 0; i < normalizedB.length; i += 1) {
    const id = normalizedB[i];
    if (!normalizedA.includes(id)) {
      normalizedA.push(id);
    }
  }
  return normalizedA;
}

function appendValidEnding(out: EndingId[], v: unknown): void {
  if ((v === 'harmony' || v === 'beacon') && !out.includes(v)) {
    out.push(v);
  }
}

function mergeEndings(
  existingEndings: ReadonlyArray<EndingId> | undefined,
  stateEndings: ReadonlyArray<EndingId> | undefined,
  chosenEnding: EndingId | null | undefined,
): EndingId[] {
  const out: EndingId[] = [];
  if (existingEndings) {
    for (let i = 0; i < existingEndings.length; i += 1) {
      appendValidEnding(out, existingEndings[i]);
    }
  }
  if (stateEndings) {
    for (let i = 0; i < stateEndings.length; i += 1) {
      appendValidEnding(out, stateEndings[i]);
    }
  }
  if (chosenEnding) {
    appendValidEnding(out, chosenEnding);
  }
  return out;
}

export function loadSaveData(
  storage: StorageLike | null = getDefaultStorage(),
): SaveData | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || parsed.version !== 1) return null;

    return {
      version: 1,
      highestChapter: clampChapter(parsed.highestChapter),
      currentChapter: clampChapter(parsed.currentChapter),
      pearls: Math.max(0, Math.floor(Number(parsed.pearls) || 0)),
      collectedPearlIds: dedupeStringArray(parsed.collectedPearlIds),
      collectedRelicIds: dedupeStringArray(parsed.collectedRelicIds),
      bestRankByChapter: sanitizeBestRanks(parsed.bestRankByChapter),
      bestStarsByChapter: sanitizeBestStars(parsed.bestStarsByChapter),
      npcsMet: dedupeStringArray(parsed.npcsMet),
      activeSkin:
        parsed.activeSkin === 'pearl' || parsed.activeSkin === 'charcoal'
          ? parsed.activeSkin
          : 'turquoise',
      unlockedSkins: dedupeUnlockedSkins(parsed.unlockedSkins),
      upgrades: dedupeStringArray(parsed.upgrades),
      hasDashMutation: Boolean(parsed.hasDashMutation),
      quests: {
        borisMug: Boolean(parsed.quests?.borisMug),
        crabDebris: Boolean(parsed.quests?.crabDebris),
        whaleContainer: Boolean(parsed.quests?.whaleContainer),
        queenEscort: Boolean(parsed.quests?.queenEscort),
        eggReclaimed: Boolean(parsed.quests?.eggReclaimed),
        whaleRescued: Boolean(parsed.quests?.whaleRescued),
        borisShortcut: Boolean(parsed.quests?.borisShortcut),
        keshaAlert: Boolean(parsed.quests?.keshaAlert),
        hatchlingBorn: Boolean(parsed.quests?.hatchlingBorn),
        bathyscapheOpen: Boolean(parsed.quests?.bathyscapheOpen),
        riftGateOpen: Boolean(parsed.quests?.riftGateOpen),
        tideSchoolGraduated: Boolean(parsed.quests?.tideSchoolGraduated),
        lighthouseLit: Boolean(parsed.quests?.lighthouseLit),
        templeHeartChoice:
          parsed.quests?.templeHeartChoice === 'harmony' ||
          parsed.quests?.templeHeartChoice === 'beacon'
            ? parsed.quests.templeHeartChoice
            : null,
      },
      allyQuests: normalizeAllyQuests(parsed.allyQuests),
      tideSchoolBestGrade:
        parsed.tideSchoolBestGrade === 'S' ||
        parsed.tideSchoolBestGrade === 'A' ||
        parsed.tideSchoolBestGrade === 'B'
          ? parsed.tideSchoolBestGrade
          : undefined,
      chosenEnding:
        parsed.chosenEnding === 'harmony' || parsed.chosenEnding === 'beacon'
          ? parsed.chosenEnding
          : null,
      unlockedEndings: sanitizeEndings(parsed.unlockedEndings),
      secretTempleUnlocked: Boolean(parsed.secretTempleUnlocked),
      archiveEvidenceIds: dedupeStringArray(parsed.archiveEvidenceIds),
      ch1OpeningCompleted: Boolean(parsed.ch1OpeningCompleted),
      ...(parsed.unlockedVoices !== undefined || parsed.oceanMemory !== undefined || parsed.activeVoice !== undefined
        ? (() => {
            const highestCh = clampChapter(parsed.highestChapter);
            const cleanMem = sanitizeOceanMemory(parsed.oceanMemory);
            const cleanUnlocked = sanitizeUnlockedVoices(parsed.unlockedVoices, highestCh, cleanMem);
            const cleanActive = sanitizeActiveVoice(parsed.activeVoice, cleanUnlocked);
            return {
              activeVoice: cleanActive,
              unlockedVoices: cleanUnlocked,
              oceanMemory: cleanMem,
            };
          })()
        : {}),
      ...(parsed.silencePresence !== undefined
        ? { silencePresence: sanitizeSilencePresenceState(parsed.silencePresence) }
        : {}),
      savedAtIso:
        typeof parsed.savedAtIso === 'string'
          ? parsed.savedAtIso
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCampaignProgress(
  state: CampaignState,
  highestChapterReached: ChapterId,
  storage: StorageLike | null = getDefaultStorage(),
): SaveData {
  const existing = loadSaveData(storage);
  const highestChapter = Math.max(
    highestChapterReached,
    existing?.highestChapter ?? 1,
    state.chapter,
  ) as ChapterId;

  const mergedNpcsSet = new Set<string>(existing?.npcsMet);
  for (let i = 0; i < state.npcsMet.length; i++) {
    mergedNpcsSet.add(state.npcsMet[i]);
  }
  const mergedNpcsMet = Array.from(mergedNpcsSet);

  const mergedRelicsSet = new Set<string>(existing?.collectedRelicIds);
  for (let i = 0; i < state.collectedRelicIds.length; i++) {
    mergedRelicsSet.add(state.collectedRelicIds[i]);
  }
  const mergedRelics = Array.from(mergedRelicsSet);

  const mergedRanks: Partial<Record<ChapterId, ChapterRank>> = {
    ...(existing?.bestRankByChapter ?? {}),
  };
  const stateRanks = state.bestRankByChapter as Record<string, ChapterRank | undefined>;
  for (const k in stateRanks) {
    if (!Object.prototype.hasOwnProperty.call(stateRanks, k)) continue;
    const ch = Number(k) as ChapterId;
    const rank = stateRanks[k];
    if (!rank) continue;
    const prev = mergedRanks[ch];
    if (!prev || RANK_ORDER[rank] > RANK_ORDER[prev]) {
      mergedRanks[ch] = rank;
    }
  }

  const mergedStars: Partial<Record<ChapterId, number>> = {
    ...(existing?.bestStarsByChapter ?? {}),
  };
  const stateStars = (state.bestStarsByChapter ?? {}) as Record<string, number | undefined>;
  for (const k in stateStars) {
    if (!Object.prototype.hasOwnProperty.call(stateStars, k)) continue;
    const ch = Number(k) as ChapterId;
    const stars = Math.max(0, Math.min(3, Math.floor(Number(stateStars[k]) || 0)));
    mergedStars[ch] = Math.max(mergedStars[ch] ?? 0, stars);
  }

  const mergedAllyQuests = mergeNormalizedAllyQuests(
    existing?.allyQuests,
    state.allyQuests,
  );

  const mergedEndings = mergeEndings(
    existing?.unlockedEndings,
    state.unlockedEndings,
    state.chosenEnding,
  );
  const chosenEnding = state.chosenEnding ?? existing?.chosenEnding ?? null;
  const secretTempleUnlocked = Boolean(
    existing?.secretTempleUnlocked ||
      state.secretTempleUnlocked ||
      highestChapter >= 15 ||
      mergedEndings.length > 0,
  );

  const mergedEvidenceSet = new Set<string>(existing?.archiveEvidenceIds);
  if (state.archiveEvidenceIds) {
    for (let i = 0; i < state.archiveEvidenceIds.length; i++) {
      const id = state.archiveEvidenceIds[i];
      if (typeof id === 'string' && id.length > 0) mergedEvidenceSet.add(id);
    }
  }
  const mergedEvidenceIds = Array.from(mergedEvidenceSet);
  const ch1OpeningCompleted = Boolean(
    existing?.ch1OpeningCompleted || state.ch1OpeningCompleted || highestChapter > 1,
  );
  const mergedOceanMemory = mergeOceanMemory(existing?.oceanMemory, state.oceanMemory);
  const mergedUnlockedVoices = sanitizeUnlockedVoices(
    [...(existing?.unlockedVoices ?? []), ...(state.unlockedVoices ?? [])],
    highestChapter,
    mergedOceanMemory,
  );
  const resolvedActiveVoice = sanitizeActiveVoice(
    state.activeVoice ?? existing?.activeVoice,
    mergedUnlockedVoices,
  );

  const payload: SaveData = {
    version: 1,
    highestChapter,
    currentChapter: state.chapter,
    pearls: state.pearls,
    collectedPearlIds: dedupeStringArray(state.collectedPearlIds),
    collectedRelicIds: mergedRelics,
    bestRankByChapter: mergedRanks,
    bestStarsByChapter: mergedStars,
    npcsMet: mergedNpcsMet,
    activeSkin: state.activeSkin,
    unlockedSkins: dedupeUnlockedSkins(state.unlockedSkins),
    upgrades: dedupeStringArray(state.upgrades),
    hasDashMutation: state.hasDashMutation,
    quests: { ...state.quests },
    allyQuests: mergedAllyQuests,
    tideSchoolBestGrade: existing?.tideSchoolBestGrade ?? mergedRanks[13],
    chosenEnding,
    unlockedEndings: mergedEndings,
    secretTempleUnlocked,
    archiveEvidenceIds: mergedEvidenceIds,
    ch1OpeningCompleted,
    activeVoice: resolvedActiveVoice,
    unlockedVoices: mergedUnlockedVoices,
    oceanMemory: mergedOceanMemory,
    ...(state.silencePresence !== undefined || existing?.silencePresence !== undefined
      ? {
          silencePresence: sanitizeSilencePresenceState(
            state.silencePresence ?? existing?.silencePresence,
          ),
        }
      : {}),
    savedAtIso: new Date().toISOString(),
  };

  if (storage) {
    try {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota/private mode errors
    }
  }
  return payload;
}

export function clearSaveData(
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createCampaignFromSave(
  save: SaveData,
  targetChapter?: ChapterId,
): CampaignState {
  const ch = targetChapter ?? save.highestChapter;
  const playableChapter: ChapterId = CHAPTERS[ch]?.implemented ? ch : 1;
  const base = createCampaignState(playableChapter);
  return {
    ...base,
    pearls: save.pearls,
    collectedPearlIds: [...save.collectedPearlIds],
    collectedRelicIds: [...save.collectedRelicIds],
    bestRankByChapter: { ...save.bestRankByChapter },
    bestStarsByChapter: { ...(save.bestStarsByChapter ?? {}) },
    npcsMet: [...save.npcsMet],
    activeSkin: save.activeSkin,
    unlockedSkins: [...save.unlockedSkins],
    upgrades: [...save.upgrades],
    hasDashMutation: save.hasDashMutation || playableChapter >= 11,
    quests: {
      ...base.quests,
      ...save.quests,
      hatchlingBorn: Boolean(save.quests?.hatchlingBorn || playableChapter >= 11),
    },
    allyQuests: normalizeAllyQuests(save.allyQuests),
    chosenEnding: save.chosenEnding ?? null,
    unlockedEndings: sanitizeEndings(save.unlockedEndings),
    secretTempleUnlocked: Boolean(save.secretTempleUnlocked || save.highestChapter >= 15),
    archiveEvidenceIds: dedupeStringArray(save.archiveEvidenceIds),
    ch1OpeningCompleted: Boolean(save.ch1OpeningCompleted || save.highestChapter > 1),
    ...(() => {
      const cleanMem = sanitizeOceanMemory(save.oceanMemory);
      const cleanUnlocked = sanitizeUnlockedVoices(
        save.unlockedVoices,
        Math.max(save.highestChapter, playableChapter),
        cleanMem,
      );
      const cleanActive = sanitizeActiveVoice(save.activeVoice, cleanUnlocked);
      return {
        oceanMemory: cleanMem,
        unlockedVoices: cleanUnlocked,
        activeVoice: cleanActive,
        silencePresence: sanitizeSilencePresenceState(save.silencePresence),
      };
    })(),
  };
}
