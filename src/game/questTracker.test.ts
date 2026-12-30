import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeChapterQuestState,
  type ChapterQuestInput,
  type ChapterQuestState,
} from './questTracker';

function makeInput(overrides: Partial<ChapterQuestInput> = {}): ChapterQuestInput {
  return {
    chapter: 1,
    playerZ: -10,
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
    ...overrides,
  };
}

test('computeChapterQuestState tracks chapter steps and NPC moods accurately', () => {
  const ch1 = computeChapterQuestState(
    makeInput({ chapter: 1, playerZ: -15, npcsMet: ['mildred'] }),
  );
  assert.equal(ch1.stepBadge, '1/4');
  assert.equal(ch1.moodByNpcId.mildred, 'talking');

  const ch2 = computeChapterQuestState(
    makeInput({ chapter: 2, playerZ: -64, pelicanGateOpen: true, pafnutiyInflated: true }),
  );
  assert.equal(ch2.stepBadge, '4/4');
  assert.equal(ch2.moodByNpcId.boris, 'happy');
  assert.equal(ch2.moodByNpcId.pafnutiy, 'alarmed');

  const ch10 = computeChapterQuestState(makeInput({ chapter: 10, hatchlingBorn: true }));
  assert.equal(ch10.stepBadge, '2/2');
  assert.equal(ch10.moodByNpcId.hatchling, 'happy');
});

test('computeChapterQuestState with out reuses moodByNpcId within a chapter and resets cleanly across chapters', () => {
  const scratch: ChapterQuestState = {
    stepIndex: 0,
    totalSteps: 0,
    stepBadge: '',
    moodByNpcId: {},
  };

  const first = computeChapterQuestState(makeInput({ chapter: 1, playerZ: -12 }), scratch);
  assert.equal(first, scratch);
  const firstMoodObj = scratch.moodByNpcId;
  const firstBadge = scratch.stepBadge;

  const second = computeChapterQuestState(
    makeInput({ chapter: 1, playerZ: -14, callReactionActive: true }),
    scratch,
  );
  assert.equal(second, scratch);
  assert.equal(scratch.moodByNpcId, firstMoodObj);
  assert.equal(scratch.stepBadge, firstBadge);
  assert.equal(scratch.moodByNpcId.mildred, 'happy');

  computeChapterQuestState(makeInput({ chapter: 2, pelicanGateOpen: true }), scratch);
  assert.equal(scratch.moodByNpcId, firstMoodObj);
  assert.equal('mildred' in scratch.moodByNpcId, false);
  assert.equal(scratch.moodByNpcId.boris, 'happy');
  assert.equal(scratch.stepBadge, '3/4');

  const ch11 = computeChapterQuestState(
    makeInput({ chapter: 11, bathyscapheOpen: true }),
    scratch,
  );
  assert.equal(scratch.moodByNpcId, firstMoodObj);
  assert.equal(ch11.stepBadge, '2/3');
  assert.equal(ch11.moodByNpcId.boris, 'happy');

  const ch12 = computeChapterQuestState(
    makeInput({ chapter: 12, riftGateOpen: false, callReactionActive: true }),
    scratch,
  );
  assert.equal(ch12.stepBadge, '1/3');
  assert.equal(ch12.moodByNpcId.young_whale, 'happy');

  const ch13 = computeChapterQuestState(
    makeInput({ chapter: 13, tideSchoolLessons: 2, schoolGateOpen: false }),
    scratch,
  );
  assert.equal(ch13.stepBadge, '3/4');
  assert.equal(ch13.moodByNpcId.glafira, 'happy');

  const ch14 = computeChapterQuestState(
    makeInput({ chapter: 14, lighthouseLit: true }),
    scratch,
  );
  assert.equal(ch14.stepBadge, '2/3');
  assert.equal(ch14.moodByNpcId.kesha, 'happy');

  const ch15 = computeChapterQuestState(
    makeInput({ chapter: 15, templeChoiceMade: true }),
    scratch,
  );
  assert.equal(scratch.moodByNpcId, firstMoodObj);
  assert.equal(ch15.stepBadge, '2/2');
  assert.equal(ch15.moodByNpcId.queen_angler, 'happy');
});
