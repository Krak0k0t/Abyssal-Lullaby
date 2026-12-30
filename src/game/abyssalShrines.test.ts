import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_ABYSSAL_SHRINES,
  countAwakenedShrines,
  getAbyssalShrineText,
  getShrineCompassCue,
  isPointNearShrine,
  loadAwakenedShrineIds,
  saveAwakenedShrineIds,
  clearAwakenedShrines,
} from './abyssalShrines.ts';
import type { ChapterId } from './campaign.ts';
import { WORLD_HALF_WIDTH } from './physics.ts';

test('Every chapter 1..15 has a unique outer-cove Abyssal Shrine inside navigable bounds', () => {
  const ids = new Set<string>();
  for (let ch = 1 as ChapterId; ch <= 15; ch = (ch + 1) as ChapterId) {
    const shrine = CHAPTER_ABYSSAL_SHRINES[ch];
    assert.ok(shrine, `Missing shrine for chapter ${ch}`);
    assert.equal(shrine.chapter, ch);
    assert.equal(ids.has(shrine.id), false, `Duplicate shrine id ${shrine.id}`);
    ids.add(shrine.id);
    // Placed in outer lateral exploration corridor (|x| >= 14.5) while safely inside playable bounds
    assert.ok(Math.abs(shrine.x) >= 14.5 && Math.abs(shrine.x) <= WORLD_HALF_WIDTH - 5.5);
    assert.ok(shrine.z <= -24 && shrine.z >= -70);
  }
});

test('getAbyssalShrineText returns localized names and poetic verses for RU and EN', () => {
  const s1 = CHAPTER_ABYSSAL_SHRINES[1];
  const ruText = getAbyssalShrineText(s1, 'ru');
  const enText = getAbyssalShrineText(s1, 'en');
  assert.ok(ruText.name.length > 4);
  assert.ok(ruText.verse.length > 10);
  assert.notEqual(ruText.name, enText.name);
  assert.notEqual(ruText.verse, enText.verse);
});

test('isPointNearShrine checks Euclidean 3D radius accurately and guards invalid inputs', () => {
  const target = { x: -15.6, y: 2.0, z: -31 };
  assert.equal(isPointNearShrine({ x: -12.0, y: 2.0, z: -31 }, target, 9.5), true);
  assert.equal(isPointNearShrine({ x: 0.0, y: 2.0, z: -31 }, target, 9.5), false);
  assert.equal(isPointNearShrine({ x: -15.6, y: 2.0, z: -31 }, target, -1), false);
  assert.equal(isPointNearShrine({ x: Number.NaN, y: 2.0, z: -31 }, target, 9.5), false);
});

test('Shrine persistence helpers save, filter invalid IDs, deduplicate, and clear cleanly', () => {
  const bag = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => {
      bag.set(k, v);
    },
    removeItem: (k: string) => {
      bag.delete(k);
    },
  } as unknown as Storage;

  const s1 = CHAPTER_ABYSSAL_SHRINES[1].id;
  const s2 = CHAPTER_ABYSSAL_SHRINES[2].id;
  saveAwakenedShrineIds([s1, s2, s1, 'bogus_id'], mockStorage);
  assert.deepEqual(loadAwakenedShrineIds(mockStorage), [s1, s2]);
  assert.equal(countAwakenedShrines([s1, s2, s1, 'bogus_id']), 2);
  assert.equal(countAwakenedShrines(new Set([s1, s2, 'bogus_id'])), 2);
  clearAwakenedShrines(mockStorage);
  assert.deepEqual(loadAwakenedShrineIds(mockStorage), []);
});

test('getShrineCompassCue computes directional sonar strength and lateral side accurately', () => {
  const target = { x: -15.6, y: 2.0, z: -31 };
  const cueLeft = getShrineCompassCue({ x: 0, y: 2.0, z: -31 }, target, 30);
  assert.equal(cueLeft.side, 'left');
  assert.ok(cueLeft.strength01 > 0.45 && cueLeft.strength01 < 0.55);

  const cueCenter = getShrineCompassCue({ x: -15.0, y: 2.0, z: -31 }, target, 30);
  assert.equal(cueCenter.side, 'center');
  assert.ok(cueCenter.strength01 > 0.95);

  const scratch = { distance: 0, strength01: 0, side: 'center' as const };
  const reused = getShrineCompassCue({ x: 0, y: 2.0, z: -31 }, target, 30, scratch);
  assert.equal(reused, scratch);
  assert.deepEqual(reused, cueLeft);
});
