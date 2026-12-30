import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLY_QUEST_LIST,
  computeStoryExpansionBoons,
  DUAL_ENDINGS,
  evaluateTideSchoolGrade,
  findAllyQuestMeta,
  getAllyQuestText,
  getEndingInfoText,
  isSecretTempleUnlocked,
  isSecretTempleUnlockedValues,
  normalizeAllyQuests,
  TIDE_SCHOOL_TOTAL_LESSONS,
} from './storyExpansion';

test('ALLY_QUEST_LIST defines 7 unique ally side-quests and normalizes duplicates/corrupt IDs', () => {
  assert.equal(ALLY_QUEST_LIST.length, 7);
  const normalized = normalizeAllyQuests([
    'mildred_archive',
    ' mildred_archive ',
    'unknown_quest',
    'boris_battery',
    'queen_pact',
  ]);
  assert.deepEqual(normalized, ['mildred_archive', 'boris_battery', 'queen_pact']);
});

test('computeStoryExpansionBoons computes stacked gameplay multipliers and supports zero-GC out reuse', () => {
  const empty = computeStoryExpansionBoons([]);
  assert.equal(empty.completedCount, 0);
  assert.equal(empty.callRadiusMult, 1.0);
  assert.equal(empty.dashCooldownMult, 1.0);
  assert.equal(empty.predatorDetectMult, 1.0);

  const full = computeStoryExpansionBoons(ALLY_QUEST_LIST.map((q) => q.id));
  assert.equal(full.completedCount, 7);
  assert.equal(full.callRadiusMult, 1.35);
  assert.equal(full.dashCooldownMult, 0.85);
  assert.equal(full.predatorDetectMult, 0.88);
  assert.equal(full.pafnutiyCalmMult, 1.25);
  assert.equal(full.slipstreamBoostMult, 1.12);
  assert.equal(full.pearlPickupMult, 1.2);
  assert.equal(full.shelterRegenMult, 1.25);

  const deduped = computeStoryExpansionBoons([
    ' mildred_archive ',
    'mildred_archive',
    'invalid_id',
    'pafnutiy_lullaby',
    'glafira_grotto',
  ]);
  assert.equal(deduped.completedCount, 3);
  assert.equal(deduped.pearlPickupMult, 1.2);
  assert.equal(deduped.pafnutiyCalmMult, 1.25);
  assert.equal(deduped.shelterRegenMult, 1.25);

  const scratch = computeStoryExpansionBoons([]);
  const reused = computeStoryExpansionBoons(['hermit_resonator', 'whale_current'], scratch);
  assert.equal(reused, scratch);
  assert.equal(reused.callRadiusMult, 1.35);
  assert.equal(reused.slipstreamBoostMult, 1.12);
  assert.equal(reused.dashCooldownMult, 1.0);
  assert.equal(reused.pearlPickupMult, 1.0);
});

test('Tide School grading and Secret Chapter 15 unlock thresholds evaluate cleanly', () => {
  assert.equal(TIDE_SCHOOL_TOTAL_LESSONS, 3);
  assert.equal(evaluateTideSchoolGrade(3, 0), 'S');
  assert.equal(evaluateTideSchoolGrade(3, 1), 'A');
  assert.equal(evaluateTideSchoolGrade(2, 1), 'A');
  assert.equal(evaluateTideSchoolGrade(1, 0), 'B');
  assert.equal(evaluateTideSchoolGrade(3, 3), 'B');

  assert.equal(
    isSecretTempleUnlocked({ awakenedShrinesCount: 2, collectedRelicsCount: 3, highestChapter: 14 }),
    false,
  );
  assert.equal(isSecretTempleUnlockedValues(2, 3, 14, false), false);
  assert.equal(
    isSecretTempleUnlocked({ awakenedShrinesCount: 3, collectedRelicsCount: 0, highestChapter: 10 }),
    true,
  );
  assert.equal(isSecretTempleUnlockedValues(3, 0, 10, false), true);
  assert.equal(
    isSecretTempleUnlocked({ awakenedShrinesCount: 0, collectedRelicsCount: 4, highestChapter: 10 }),
    true,
  );
  assert.equal(isSecretTempleUnlockedValues(0, 4, 10, false), true);
  assert.equal(
    isSecretTempleUnlocked({ awakenedShrinesCount: 0, collectedRelicsCount: 0, highestChapter: 15 }),
    true,
  );
  assert.equal(isSecretTempleUnlockedValues(0, 0, 1, true), true);
});

test('Localized ally texts and Dual Endings return crisp RU and EN copy', () => {
  const ruQuest = getAllyQuestText(ALLY_QUEST_LIST[0], 'ru');
  const enQuest = getAllyQuestText(ALLY_QUEST_LIST[0], 'en');
  assert.ok(ruQuest.title.length > 5 && enQuest.title.length > 5);
  assert.notEqual(ruQuest.title, enQuest.title);

  assert.ok(DUAL_ENDINGS.harmony && DUAL_ENDINGS.beacon);
  const ruEnd = getEndingInfoText('harmony', 'ru');
  const enEnd = getEndingInfoText('beacon', 'en');
  assert.ok(ruEnd.desc.length > 20 && enEnd.desc.length > 20);

  for (const meta of ALLY_QUEST_LIST) {
    assert.equal(findAllyQuestMeta(meta.id), meta);
  }
  assert.equal(findAllyQuestMeta('non_existent' as never), undefined);
});
