import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCallMusicDuck01,
  createMusicDirectorRuntimeState,
  HUNT_EXIT_HOLD_SEC,
  resolveDynamicMusic,
  SILENCE_RETRIGGER_COOLDOWN_SEC,
  type MusicDirectorContext,
} from './musicDirector';
import { MUSIC_TRACKS, type MusicTrackId } from './musicPlaylist';

function baseCtx(overrides: Partial<MusicDirectorContext> = {}): MusicDirectorContext {
  return {
    screenState: 'playing',
    outcome: null,
    chapter: 1,
    roomId: 'ch1_nest',
    playerZ: 0,
    squidAlert: 'calm',
    openingBeat: 'calm',
    openingHush01: 0,
    ch1AnomalyPulseActive: false,
    ch1CreviceHookActive: false,
    ch6HeartAwakened: false,
    ch10HatchlingJustBorn: false,
    ch14BeaconLit: false,
    endingChoiceOpen: false,
    chosenEnding: null,
    ...overrides,
  };
}

test('all 20 official tracks are reachable by the dynamic music director with zero orphaned tracks', () => {
  const used = new Set<MusicTrackId>();
  const scenarios: Array<{ ctx: Partial<MusicDirectorContext>; nowSec: number }> = [
    { ctx: { screenState: 'title' }, nowSec: 0 },
    { ctx: { chapter: 1, openingBeat: 'egg_loss' }, nowSec: 5 },
    { ctx: { chapter: 1, openingBeat: 'calm' }, nowSec: 10 },
    { ctx: { chapter: 2, roomId: 'ch2_liner_hull', playerZ: -5 }, nowSec: 20 },
    { ctx: { chapter: 3, roomId: 'ch3_coral_drop' }, nowSec: 30 },
    { ctx: { chapter: 4, roomId: 'ch4_ribcage_hall' }, nowSec: 40 },
    { ctx: { chapter: 1, ch1AnomalyPulseActive: true }, nowSec: 100 },
    { ctx: { chapter: 1, openingBeat: 'anomaly_hush' }, nowSec: 120 },
    { ctx: { chapter: 6, ch6HeartAwakened: false }, nowSec: 150 },
    { ctx: { chapter: 6, ch6HeartAwakened: true }, nowSec: 160 },
    { ctx: { chapter: 7 }, nowSec: 170 },
    { ctx: { chapter: 10, ch10HatchlingJustBorn: true }, nowSec: 180 },
    { ctx: { chapter: 11 }, nowSec: 190 },
    { ctx: { chapter: 12 }, nowSec: 200 },
    { ctx: { chapter: 3, squidAlert: 'dash' }, nowSec: 210 },
    { ctx: { chapter: 5, squidAlert: 'telegraph' }, nowSec: 220 },
    { ctx: { chapter: 15, roomId: 'ch15_heart_altar', endingChoiceOpen: true }, nowSec: 230 },
    { ctx: { chapter: 15, chosenEnding: 'harmony', outcome: 'victory' }, nowSec: 240 },
    { ctx: { chapter: 14, ch14BeaconLit: true }, nowSec: 250 },
    { ctx: { chapter: 14, chosenEnding: 'beacon', outcome: 'victory' }, nowSec: 260 },
  ];

  for (const s of scenarios) {
    const rt = createMusicDirectorRuntimeState();
    const dec = resolveDynamicMusic(baseCtx(s.ctx), rt, 0.016, s.nowSec);
    used.add(dec.trackId);
  }

  for (const track of MUSIC_TRACKS) {
    assert.ok(used.has(track.id), `Orphaned track never reached by director: ${track.id}`);
  }
  assert.equal(used.size, 20);
});

test('Chapter 1 opening beats transition cleanly between sanctuary, Silence hush, egg loss, anomaly stone, and crevice hook', () => {
  const rt = createMusicDirectorRuntimeState();

  assert.equal(
    resolveDynamicMusic(baseCtx({ screenState: 'title' }), rt, 0.016, 0).trackId,
    'lullaby_menu',
  );
  assert.equal(
    resolveDynamicMusic(baseCtx({ chapter: 1, openingBeat: 'calm' }), rt, 0.016, 2).trackId,
    'silent_reef_sanctuary',
  );
  assert.equal(
    resolveDynamicMusic(baseCtx({ chapter: 1, openingBeat: 'anomaly_hush' }), rt, 0.016, 5).trackId,
    'silence_the_silence',
  );
  assert.equal(
    resolveDynamicMusic(baseCtx({ chapter: 1, openingBeat: 'egg_loss' }), rt, 0.016, 8).trackId,
    'lullaby_swallows_child',
  );
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 1, openingBeat: 'active_search', ch1CreviceHookActive: true }),
      rt,
      0.016,
      15,
    ).trackId,
    'silence_the_silence',
  );
  // Cooldown prevents instant Silence re-trigger after recent Silence event
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 1, openingBeat: 'active_search', ch1AnomalyPulseActive: true }),
      rt,
      0.016,
      15 + 5,
    ).trackId,
    'silent_reef_sanctuary',
  );
  // After cooldown expires, anomaly pulse triggers silence_mimicry
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 1, openingBeat: 'active_search', ch1AnomalyPulseActive: true }),
      rt,
      0.016,
      15 + SILENCE_RETRIGGER_COOLDOWN_SEC + 1,
    ).trackId,
    'silence_mimicry',
  );
});

test('Chapter 2 splits reef entry from sunken galley abyss, and Ch3 whisper corridor doses Silence', () => {
  const rt = createMusicDirectorRuntimeState();

  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 2, roomId: 'ch2_liner_hull', playerZ: -5 }),
      rt,
      0.016,
      10,
    ).trackId,
    'silent_reef_alt',
  );
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 2, roomId: 'ch2_galley', playerZ: -45 }),
      rt,
      0.016,
      15,
    ).trackId,
    'abyss_leeren',
  );
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 3, roomId: 'ch3_whisper_corridor' }),
      rt,
      0.016,
      50,
    ).trackId,
    'silence_mimicry',
  );
  // Once back in ordinary Ch3 room, cooldown prevents flapping
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 3, roomId: 'ch3_deep_trench' }),
      rt,
      0.016,
      55,
    ).trackId,
    'abyss_dunkelheit',
  );
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 3, roomId: 'ch3_whisper_corridor' }),
      rt,
      0.016,
      60,
    ).trackId,
    'abyss_dunkelheit',
  );
});

test('Hunt state overrides exploration and holds cleanly with hysteresis before calm return', () => {
  const rt = createMusicDirectorRuntimeState();

  const enterHunt = resolveDynamicMusic(
    baseCtx({ chapter: 3, roomId: 'ch3_deep_trench', squidAlert: 'telegraph' }),
    rt,
    0.016,
    10,
  );
  assert.equal(enterHunt.state, 'HUNT');
  assert.equal(enterHunt.trackId, 'hunter_krakens_intel');
  assert.equal(enterHunt.priority, 4);

  // One second calm — still holds hunt track (no thrashing)
  const holdHunt = resolveDynamicMusic(
    baseCtx({ chapter: 3, roomId: 'ch3_deep_trench', squidAlert: 'calm' }),
    rt,
    0.2,
    11,
  );
  assert.equal(holdHunt.state, 'HUNT');
  assert.equal(holdHunt.trackId, 'hunter_krakens_intel');

  // Drain hysteresis completely
  for (let i = 0; i < Math.ceil(HUNT_EXIT_HOLD_SEC / 0.2) + 2; i++) {
    resolveDynamicMusic(
      baseCtx({ chapter: 3, roomId: 'ch3_deep_trench', squidAlert: 'calm' }),
      rt,
      0.2,
      12 + i * 0.2,
    );
  }
  const exited = resolveDynamicMusic(
    baseCtx({ chapter: 3, roomId: 'ch3_deep_trench', squidAlert: 'calm' }),
    rt,
    0.2,
    20,
  );
  assert.equal(exited.state, 'DEEP_ABYSS');
  assert.equal(exited.trackId, 'abyss_dunkelheit');
});

test('Ch5/6/9/15 hunts use ancient cephalopod track while Ch12 Ice Leviathan keeps polar dread', () => {
  const rt = createMusicDirectorRuntimeState();
  assert.equal(
    resolveDynamicMusic(baseCtx({ chapter: 6, squidAlert: 'dash' }), rt, 0.016, 10).trackId,
    'hunter_ancient_cephalopod',
  );
  const rt2 = createMusicDirectorRuntimeState();
  assert.equal(
    resolveDynamicMusic(baseCtx({ chapter: 12, squidAlert: 'dash' }), rt2, 0.016, 10).trackId,
    'frozen_deep_ice_cap',
  );
});

test('two ending branches strictly separate and never spoil or overlap during temple exploration', () => {
  const rt = createMusicDirectorRuntimeState();

  // Ordinary Ch15 nave stays empty & solemn
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 15, roomId: 'ch15_nave', playerZ: -10 }),
      rt,
      0.016,
      10,
    ).trackId,
    'abyss_leeren',
  );

  // Altar prep before player decides
  assert.equal(
    resolveDynamicMusic(
      baseCtx({ chapter: 15, roomId: 'ch15_heart_altar', playerZ: -70, endingChoiceOpen: true }),
      rt,
      0.016,
      20,
    ).trackId,
    'song_one_ocean_prep',
  );

  // Ending A: Harmony
  const harmony = resolveDynamicMusic(
    baseCtx({ chapter: 15, chosenEnding: 'harmony', outcome: 'victory' }),
    rt,
    0.016,
    30,
  );
  assert.equal(harmony.trackId, 'song_reconciliation');
  assert.equal(harmony.state, 'EPILOGUE');
  assert.equal(harmony.priority, 1);

  // Ending B: Beacon sacrifice
  const beacon = resolveDynamicMusic(
    baseCtx({ chapter: 14, chosenEnding: 'beacon', outcome: 'victory' }),
    rt,
    0.016,
    40,
  );
  assert.equal(beacon.trackId, 'eternal_living_sacrifice');
  assert.equal(beacon.state, 'EPILOGUE');
  assert.equal(beacon.priority, 1);
  assert.notEqual(harmony.trackId, beacon.trackId);
});

test('computeCallMusicDuck01 stays subtle (<= 0.25) and handles NaN/negative inputs', () => {
  assert.equal(computeCallMusicDuck01(0, 0), 0);
  assert.equal(computeCallMusicDuck01(Number.NaN, -5), 0);
  const peak = computeCallMusicDuck01(1, 5);
  assert.ok(peak > 0.15 && peak <= 0.25);
  const echoOnly = computeCallMusicDuck01(0, 1.1);
  assert.ok(echoOnly > 0 && echoOnly < 0.15);
});
