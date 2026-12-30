import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_LORE_RELICS,
  CODEX_ENTRIES,
  findCodexEntryById,
  findLoreRelicById,
  getCodexEntryText,
  getLoreExplorationSummary,
  getLoreRelicText,
  getRelicBoonState,
  getRelicSonarCue,
  isCodexEntryUnlocked,
  LORE_RELIC_LIST,
} from './lore';
import {
  createCampaignFromSave,
  loadSaveData,
  saveCampaignProgress,
  StorageLike,
} from './save';
import { collectLoreRelic, completeChapterMastery, createCampaignState } from './campaign';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('lore defines 15 unique chapter relics and 14 codex entries with localized text', () => {
  assert.equal(LORE_RELIC_LIST.length, 15);
  const seenIds = new Set<string>();
  for (let ch = 1; ch <= 15; ch++) {
    const relic = CHAPTER_LORE_RELICS[ch as 1];
    assert.ok(relic, `Missing relic for chapter ${ch}`);
    assert.equal(seenIds.has(relic.id), false);
    seenIds.add(relic.id);
    const ru = getLoreRelicText(relic, 'ru');
    const en = getLoreRelicText(relic, 'en');
    assert.ok(ru.title.length > 0 && ru.body.length > 0);
    assert.ok(en.title.length > 0 && en.body.length > 0);
  }

  assert.equal(CODEX_ENTRIES.length, 14);
  const queenEntry = CODEX_ENTRIES.find((e) => e.id === 'codex_queen')!;
  assert.equal(isCodexEntryUnlocked(queenEntry, 1, []), false);
  assert.equal(isCodexEntryUnlocked(queenEntry, 1, ['queen_angler']), true);
  assert.equal(isCodexEntryUnlocked(queenEntry, 5, []), true);
  assert.ok(getCodexEntryText(queenEntry, 'ru').title.includes('Королева'));
  assert.ok(getCodexEntryText(queenEntry, 'en').title.includes('Queen'));
});

test('getRelicBoonState unlocks 3, 6, and 10 relic tiers cleanly and deduplicates IDs', () => {
  const tier0 = getRelicBoonState(['relic_ch1_compass', 'relic_ch1_compass']);
  assert.equal(tier0.count, 1);
  assert.equal(tier0.tier, 0);
  assert.equal(tier0.pickupRadiusMult, 1.0);
  assert.equal(tier0.relicSonarEnabled, false);

  const tier1 = getRelicBoonState(['r1', 'r2', 'r3']);
  assert.equal(tier1.tier, 1);
  assert.equal(tier1.tier1Unlocked, true);
  assert.equal(tier1.tier2Unlocked, false);
  assert.equal(tier1.pickupRadiusMult, 1.28);
  assert.equal(tier1.relicSonarEnabled, true);
  assert.equal(tier1.shelterRegenMult, 1.0);

  const tier2 = getRelicBoonState(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
  assert.equal(tier2.tier, 2);
  assert.equal(tier2.tier2Unlocked, true);
  assert.equal(tier2.shelterRegenMult, 1.3);
  assert.equal(tier2.dashCooldownMult, 0.82);
  assert.equal(tier2.predatorDetectMult, 1.0);

  const tier3 = getRelicBoonState(LORE_RELIC_LIST.map((r) => r.id));
  assert.equal(tier3.tier, 3);
  assert.equal(tier3.tier3Unlocked, true);
  assert.equal(tier3.predatorDetectMult, 0.85);
});

test('getRelicSonarCue returns directional bearing for uncollected chapter relics', () => {
  const cueAhead = getRelicSonarCue({ x: 0, z: 0 }, 1, []);
  assert.ok(cueAhead);
  assert.equal(cueAhead.relicId, CHAPTER_LORE_RELICS[1].id);
  assert.equal(cueAhead.direction, 'left');
  assert.ok(cueAhead.distanceMeters > 30);

  const cueCollected = getRelicSonarCue({ x: 0, z: 0 }, 1, [CHAPTER_LORE_RELICS[1].id]);
  assert.equal(cueCollected, null);
});

test('save persistence preserves collected relics, best chapter ranks, and met NPCs across loads', () => {
  const storage = createMemoryStorage();
  let state = createCampaignState(3);
  const relicRes = collectLoreRelic(state, CHAPTER_LORE_RELICS[3].id);
  assert.equal(relicRes.isNew, true);
  state = { ...relicRes.state, npcsMet: ['mildred', 'boris'] };
  const mastery = completeChapterMastery(state);
  assert.equal(mastery.rank, 'S');
  assert.equal(mastery.awardedSRankBonus, true);

  saveCampaignProgress(mastery.state, 4, storage);

  // Saving an A rank later must NOT downgrade existing S rank
  let lowerRank = createCampaignState(3);
  lowerRank = { ...lowerRank, chapterHitsTaken: 1 };
  const lowerMastery = completeChapterMastery(lowerRank);
  assert.equal(lowerMastery.rank, 'A');
  saveCampaignProgress(lowerMastery.state, 4, storage);

  const loaded = loadSaveData(storage);
  assert.ok(loaded);
  assert.deepEqual(loaded.collectedRelicIds, ['relic_ch3_amber']);
  assert.equal(loaded.bestRankByChapter[3], 'S');
  assert.ok(loaded.npcsMet.includes('mildred'));
  assert.ok(loaded.npcsMet.includes('boris'));

  const restored = createCampaignFromSave(loaded, 3);
  assert.deepEqual(restored.collectedRelicIds, ['relic_ch3_amber']);
  assert.equal(restored.bestRankByChapter[3], 'S');
});

test('findLoreRelicById, corrupt-id sanitization, NaN sonar guard, and exploration summary behave safely', () => {
  assert.equal(findLoreRelicById(' relic_ch1_compass ')?.chapter, 1);
  assert.equal(findLoreRelicById('unknown'), null);
  assert.equal(findLoreRelicById(''), null);

  const sanitized = getRelicBoonState(['', '  ', 'relic_ch1_compass', 'relic_ch1_compass ']);
  assert.equal(sanitized.count, 1);
  assert.equal(sanitized.nextTierTarget, 3);
  assert.equal(sanitized.nextTierRemaining, 2);

  assert.equal(getRelicSonarCue({ x: Number.NaN, z: 0 }, 1, []), null);
  assert.equal(getRelicSonarCue({ x: 0, z: Number.POSITIVE_INFINITY }, 1, []), null);

  const summary = getLoreExplorationSummary(['relic_ch1_compass', 'nonexistent_id'], 2, ['mildred', 'boris']);
  assert.equal(summary.relicsCollected, 1);
  assert.equal(summary.relicsTotal, 15);
  assert.ok(summary.codexUnlocked >= 4);
  assert.equal(summary.codexTotal, 14);
  assert.ok(summary.completionPercent > 0 && summary.completionPercent <= 100);

  const outScratch = getRelicBoonState([]);
  const tier2Ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
  const pureTier2 = getRelicBoonState(tier2Ids);
  const reusedTier2 = getRelicBoonState(tier2Ids, outScratch);
  assert.equal(reusedTier2, outScratch);
  assert.deepEqual(reusedTier2, pureTier2);

  assert.equal(findCodexEntryById(' codex_queen ')?.npcId, 'queen_angler');
  assert.equal(findCodexEntryById('unknown_entry'), null);

  const sonarOut = { relicId: '', distanceMeters: 0, direction: 'ahead' as const };
  const pureCue = getRelicSonarCue({ x: 0, z: 0 }, 1, []);
  const reusedCue = getRelicSonarCue({ x: 0, z: 0 }, 1, [], sonarOut);
  assert.equal(reusedCue, sonarOut);
  assert.deepEqual(reusedCue, pureCue);
});
