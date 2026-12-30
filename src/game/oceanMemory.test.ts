import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_OCEAN_MEMORY_EVENT_IDS,
  createEmptyOceanMemory,
  getCh1ReefMemoryFlags,
  getOceanMemoryEventCount,
  hasOceanMemoryEvent,
  mergeOceanMemory,
  OCEAN_MEMORY_EVENTS,
  recordOceanMemoryEvent,
  sanitizeOceanMemory,
} from './oceanMemory';

test('createEmptyOceanMemory starts with no events', () => {
  const mem = createEmptyOceanMemory();
  assert.deepEqual(mem, { events: {} });
  for (const id of ALL_OCEAN_MEMORY_EVENT_IDS) {
    assert.equal(hasOceanMemoryEvent(mem, id), false);
    assert.equal(getOceanMemoryEventCount(mem, id), 0);
  }
});

test('unique events can only be recorded once and do not mutate input', () => {
  const initial = createEmptyOceanMemory();
  const first = recordOceanMemoryEvent(initial, 'ch1_stone_whispered', 12.5);
  assert.equal(first.recorded, true);
  assert.equal(first.reason, 'recorded');
  assert.equal(hasOceanMemoryEvent(initial, 'ch1_stone_whispered'), false);
  assert.equal(hasOceanMemoryEvent(first.state, 'ch1_stone_whispered'), true);
  assert.equal(getOceanMemoryEventCount(first.state, 'ch1_stone_whispered'), 1);

  const second = recordOceanMemoryEvent(first.state, 'ch1_stone_whispered', 500);
  assert.equal(second.recorded, false);
  assert.equal(second.reason, 'already_unique');
  assert.equal(getOceanMemoryEventCount(second.state, 'ch1_stone_whispered'), 1);
  assert.equal(second.state.events.ch1_stone_whispered?.firstAtSec, 12.5);
  assert.equal(second.state.events.ch1_stone_whispered?.lastAtSec, 12.5);
});

test('cooldown_limited events enforce cooldown and maxCount anti-farm caps', () => {
  const spec = OCEAN_MEMORY_EVENTS.ch1_mildred_startled;
  assert.equal(spec.scope, 'cooldown_limited');
  assert.equal(spec.maxCount, 3);
  assert.equal(spec.cooldownSec, 25);

  let state = createEmptyOceanMemory();
  const r1 = recordOceanMemoryEvent(state, 'ch1_mildred_startled', 10);
  assert.equal(r1.recorded, true);
  state = r1.state;

  // Within cooldown window -> rejected
  const rTooSoon = recordOceanMemoryEvent(state, 'ch1_mildred_startled', 20);
  assert.equal(rTooSoon.recorded, false);
  assert.equal(rTooSoon.reason, 'cooldown');
  assert.equal(getOceanMemoryEventCount(rTooSoon.state, 'ch1_mildred_startled'), 1);

  // After cooldown -> accepted
  const r2 = recordOceanMemoryEvent(state, 'ch1_mildred_startled', 35);
  assert.equal(r2.recorded, true);
  state = r2.state;

  const r3 = recordOceanMemoryEvent(state, 'ch1_mildred_startled', 70);
  assert.equal(r3.recorded, true);
  state = r3.state;
  assert.equal(getOceanMemoryEventCount(state, 'ch1_mildred_startled'), 3);

  // Beyond maxCount -> rejected even far in the future
  const rCap = recordOceanMemoryEvent(state, 'ch1_mildred_startled', 999);
  assert.equal(rCap.recorded, false);
  assert.equal(rCap.reason, 'max_reached');
  assert.equal(getOceanMemoryEventCount(rCap.state, 'ch1_mildred_startled'), 3);
});

test('recordOceanMemoryEvent safely clamps NaN and negative timestamps to 0', () => {
  const r1 = recordOceanMemoryEvent(undefined, 'ch1_stone_awakened', Number.NaN);
  assert.equal(r1.recorded, true);
  assert.equal(r1.state.events.ch1_stone_awakened?.firstAtSec, 0);
  assert.equal(r1.state.events.ch1_stone_awakened?.lastAtSec, 0);

  const r2 = recordOceanMemoryEvent(undefined, 'ch1_school_soothed_resonance', -42);
  assert.equal(r2.recorded, true);
  assert.equal(r2.state.events.ch1_school_soothed_resonance?.firstAtSec, 0);
});

test('sanitizeOceanMemory strips corrupt, unknown, and out-of-range fields', () => {
  assert.deepEqual(sanitizeOceanMemory(null), { events: {} });
  assert.deepEqual(sanitizeOceanMemory('garbage'), { events: {} });
  assert.deepEqual(sanitizeOceanMemory({ events: [] }), { events: {} });

  const cleaned = sanitizeOceanMemory({
    events: {
      __proto__: { count: 99 },
      unknown_event: { count: 5, firstAtSec: 1, lastAtSec: 2 },
      ch1_stone_whispered: { count: 99, firstAtSec: 10, lastAtSec: 5 },
      ch1_mildred_startled: { count: 10, firstAtSec: -3, lastAtSec: 40 },
      ch1_school_scattered_cry: { count: 0, firstAtSec: 1, lastAtSec: 1 },
      ch1_squid_provoked_cry: 'invalid',
    },
  });

  assert.equal(Object.keys(cleaned.events).length, 2);
  assert.deepEqual(cleaned.events.ch1_stone_whispered, {
    count: 1,
    firstAtSec: 10,
    lastAtSec: 10,
  });
  assert.deepEqual(cleaned.events.ch1_mildred_startled, {
    count: 3,
    firstAtSec: 0,
    lastAtSec: 40,
  });
});

test('mergeOceanMemory produces deterministic union without exceeding maxCount', () => {
  let a = createEmptyOceanMemory();
  a = recordOceanMemoryEvent(a, 'ch1_stone_whispered', 5).state;
  a = recordOceanMemoryEvent(a, 'ch1_mildred_startled', 10).state;

  let b = createEmptyOceanMemory();
  b = recordOceanMemoryEvent(b, 'ch1_stone_awakened', 22).state;
  b = recordOceanMemoryEvent(b, 'ch1_mildred_startled', 2).state;
  b = recordOceanMemoryEvent(b, 'ch1_mildred_startled', 40).state;

  const mergedAB = mergeOceanMemory(a, b);
  const mergedBA = mergeOceanMemory(b, a);
  assert.deepEqual(mergedAB, mergedBA);
  assert.equal(hasOceanMemoryEvent(mergedAB, 'ch1_stone_whispered'), true);
  assert.equal(hasOceanMemoryEvent(mergedAB, 'ch1_stone_awakened'), true);
  assert.deepEqual(mergedAB.events.ch1_mildred_startled, {
    count: 2,
    firstAtSec: 2,
    lastAtSec: 40,
  });
});

test('getCh1ReefMemoryFlags returns discrete boolean flags (no karma score)', () => {
  let mem = createEmptyOceanMemory();
  mem = recordOceanMemoryEvent(mem, 'ch1_stone_whispered', 1).state;
  mem = recordOceanMemoryEvent(mem, 'ch1_mildred_connected', 2).state;
  mem = recordOceanMemoryEvent(mem, 'ch1_school_scattered_cry', 3).state;

  const flags = getCh1ReefMemoryFlags(mem);
  assert.deepEqual(flags, {
    stoneWhispered: true,
    stoneAwakened: false,
    stoneStruckByCry: false,
    mildredConnected: true,
    mildredStartled: false,
    schoolSoothed: false,
    schoolScattered: true,
  });
});
