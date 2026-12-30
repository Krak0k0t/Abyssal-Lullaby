import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN_NPC_BLUEPRINTS,
  createChapter1NPCs,
  createChapter3NPCs,
  createChapter4NPCs,
  createChapter5NPCs,
  getLocalizedChapterNpcText,
  triggerNPCCallReaction,
  triggerShrimpPanic,
  updateNPCProximity,
} from './npc';

test('all 8 campaign NPC blueprints have 2-line speech bubbles and valid behaviors', () => {
  assert.equal(CAMPAIGN_NPC_BLUEPRINTS.length, 8);
  for (const npc of CAMPAIGN_NPC_BLUEPRINTS) {
    assert.equal(npc.lines.length, 2);
    assert.ok(['static', 'patrol', 'flock', 'escort'].includes(npc.behavior));
  }
});

test('NPC speech bubble stays hidden until player swims close', () => {
  const [mildred] = createChapter1NPCs();
  assert.equal(mildred.revealed, false);

  const far = updateNPCProximity(mildred, { x: 0, y: 3, z: 10 }, 0.1, 1);
  assert.equal(far.npc.revealed, false);
  assert.equal(far.justMet, false);

  const near = updateNPCProximity(
    far.npc,
    { x: mildred.position.x + 1, y: mildred.position.y, z: mildred.position.z },
    0.1,
    2,
  );
  assert.equal(near.npc.revealed, true);
  assert.equal(near.justMet, true);
});

test('panic shrimps distract predator 4 times and hide for 60s on 5th panic', () => {
  const [, shrimps] = createChapter1NPCs();
  let cur = shrimps;
  for (let i = 1; i <= 4; i++) {
    const res = triggerShrimpPanic(cur, i * 2);
    assert.equal(res.distractedPredator, true);
    assert.equal(res.wentHiding, false);
    cur = res.npc;
  }

  const fifth = triggerShrimpPanic(cur, 10);
  assert.equal(fifth.wentHiding, true);
  assert.equal(fifth.distractedPredator, false);
  assert.equal(fifth.npc.hiddenUntilSec, 70);

  // While hidden, cannot panic again
  const whileHidden = triggerShrimpPanic(fifth.npc, 20);
  assert.equal(whileHidden.distractedPredator, false);
});

test('Chapter 3 spawns Hermit Crabs and Loggerhead Turtle Glafira', () => {
  const npcs = createChapter3NPCs();
  assert.equal(npcs.length, 2);
  assert.equal(npcs[0].id, 'hermit_crabs');
  assert.equal(npcs[1].id, 'glafira');
  assert.equal(npcs[0].chapter, 3);
  assert.equal(npcs[1].behavior, 'patrol');
});

test('Chapter 4 spawns Critic Crabs and Loggerhead Turtle Glafira', () => {
  const npcs = createChapter4NPCs();
  assert.equal(npcs.length, 2);
  assert.equal(npcs[0].id, 'critic_crabs');
  assert.equal(npcs[1].id, 'glafira');
  assert.equal(npcs[0].chapter, 4);
  assert.equal(npcs[0].reward, 'pearl_style');
  assert.equal(npcs[1].behavior, 'patrol');
});

test('getLocalizedChapterNpcText returns English lines for Chapters 5-10 when language is not ru/uk', () => {
  const [queen] = createChapter5NPCs();
  const ruLines = getLocalizedChapterNpcText(5, 'queen_angler', false, 'ru', queen.activeText);
  assert.equal(ruLines[0], queen.activeText[0]);

  const enActive = getLocalizedChapterNpcText(5, 'queen_angler', false, 'en', queen.activeText);
  assert.ok(enActive[0].includes('Black Smokers'));
  const enDone = getLocalizedChapterNpcText(5, 'queen_angler', true, 'en', queen.activeText);
  assert.ok(enDone[1].includes('Thermal Sluice'));

  const ch10Mildred = getLocalizedChapterNpcText(10, 'mildred', false, 'es', ['ru1', 'ru2']);
  assert.ok(ch10Mildred[0].includes('golden sunbeams'));
});

test('updateNPCProximity preserves reference when steady, guards NaN/clock jumps, and Call reaction respects range', () => {
  const [mildred] = createChapter1NPCs();
  const steadyFar = updateNPCProximity(mildred, { x: 0, y: 3, z: 25 }, 0.016, 5);
  assert.equal(steadyFar.npc, mildred);
  assert.equal(steadyFar.justMet, false);

  const nanPos = updateNPCProximity(mildred, { x: Number.NaN, y: 0, z: 0 }, 0.016, 5);
  assert.equal(nanPos.npc, mildred);
  assert.equal(nanPos.justMet, false);

  const near = updateNPCProximity(mildred, mildred.position, 0.016, 6);
  const stillNear = updateNPCProximity(near.npc, mildred.position, 0.016, 6.1);
  assert.equal(stillNear.npc, near.npc);
  assert.equal(stillNear.justMet, false);

  const farCall = triggerNPCCallReaction(mildred, { x: 80, y: 0, z: 0 }, 7, 16);
  assert.equal(farCall.responded, false);
  const closeCall = triggerNPCCallReaction(mildred, { x: mildred.position.x + 3, y: mildred.position.y, z: mildred.position.z }, 7, 16);
  assert.equal(closeCall.responded, true);
  assert.equal(closeCall.npc.revealed, true);
});

test('updateNPCProximity mutateInPlace + out matches immutable behavior with zero allocations', () => {
  const [immBase] = createChapter1NPCs();
  const [mutBase] = createChapter1NPCs();
  const out = { npc: mutBase, justMet: false };

  // Enter proximity
  const immEnter = updateNPCProximity(immBase, immBase.position, 0.016, 10);
  const mutEnter = updateNPCProximity(mutBase, mutBase.position, 0.016, 10, out, true);
  assert.equal(mutEnter, out);
  assert.equal(mutEnter.npc, mutBase);
  assert.equal(mutEnter.justMet, immEnter.justMet);
  assert.equal(mutEnter.npc.revealed, immEnter.npc.revealed);
  assert.equal(mutEnter.npc.talkTimer, immEnter.npc.talkTimer);

  // Move out of range and tick talkTimer down
  let curImm = immEnter.npc;
  for (let i = 0; i < 6; i++) {
    const far = { x: 80, y: 0, z: 0 };
    const nextImm = updateNPCProximity(curImm, far, 0.5, 11 + i);
    curImm = nextImm.npc;
    const nextMut = updateNPCProximity(mutBase, far, 0.5, 11 + i, out, true);
    assert.equal(nextMut.npc, mutBase);
    assert.equal(nextMut.justMet, nextImm.justMet);
    assert.equal(nextMut.npc.talkTimer, curImm.talkTimer);
    assert.equal(nextMut.npc.revealed, curImm.revealed);
  }
});


