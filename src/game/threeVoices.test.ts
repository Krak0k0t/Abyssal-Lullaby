import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCallMusicDuck01 } from './musicDirector';
import { createEmptyOceanMemory, recordOceanMemoryEvent } from './oceanMemory';
import {
  CH1_CRY_UNLOCK_Z,
  cycleSongVoice,
  evaluateOrganicVoiceUnlocks,
  resolveVoiceCooldownSec,
  sanitizeActiveVoice,
  sanitizeUnlockedVoices,
  SONG_VOICE_ORDER,
  SONG_VOICES,
} from './threeVoices';

test('SONG_VOICES defines three distinct acoustic and mechanical identities', () => {
  assert.deepEqual(SONG_VOICE_ORDER, ['whisper', 'resonance', 'cry']);
  const { whisper, resonance, cry } = SONG_VOICES;

  // Radius scales strictly upward
  assert.ok(whisper.radiusMeters < resonance.radiusMeters);
  assert.ok(resonance.radiusMeters < cry.radiusMeters);

  // Predator alert scales strictly upward
  assert.ok(whisper.predatorAlertMult < resonance.predatorAlertMult);
  assert.ok(resonance.predatorAlertMult < cry.predatorAlertMult);

  // Particle density and cooldown scale upward
  assert.ok(whisper.particleCount < resonance.particleCount);
  assert.ok(resonance.particleCount < cry.particleCount);
  assert.ok(whisper.cooldownMult < resonance.cooldownMult);
  assert.ok(resonance.cooldownMult < cry.cooldownMult);

  // Distinct visual colors & symbols
  assert.equal(new Set([whisper.ringColorHex, resonance.ringColorHex, cry.ringColorHex]).size, 3);
  assert.equal(new Set([whisper.symbol, resonance.symbol, cry.symbol]).size, 3);
});

test('sanitizeUnlockedVoices keeps Ch1 starting at whisper and unlocks all for legacy Ch>=2', () => {
  assert.deepEqual(sanitizeUnlockedVoices(undefined, 1), ['whisper']);
  assert.deepEqual(sanitizeUnlockedVoices(['invalid', 'cry'], 1), ['whisper', 'cry']);
  assert.deepEqual(sanitizeUnlockedVoices(undefined, 2), ['whisper', 'resonance', 'cry']);

  let mem = createEmptyOceanMemory();
  mem = recordOceanMemoryEvent(mem, 'voice_unlocked_resonance', 5).state;
  assert.deepEqual(sanitizeUnlockedVoices(undefined, 1, mem), ['whisper', 'resonance']);

  mem = recordOceanMemoryEvent(mem, 'voice_unlocked_cry', 20).state;
  assert.deepEqual(sanitizeUnlockedVoices(undefined, 1, mem), ['whisper', 'resonance', 'cry']);
});

test('sanitizeActiveVoice falls back cleanly to unlocked voices and prefers resonance for Ch2+', () => {
  assert.equal(sanitizeActiveVoice('cry', ['whisper']), 'whisper');
  assert.equal(sanitizeActiveVoice('invalid', ['whisper']), 'whisper');
  assert.equal(sanitizeActiveVoice(undefined, ['whisper', 'resonance', 'cry']), 'resonance');
  assert.equal(sanitizeActiveVoice('whisper', ['whisper', 'resonance', 'cry']), 'whisper');
  assert.equal(sanitizeActiveVoice('cry', ['whisper', 'resonance', 'cry']), 'cry');
});

test('cycleSongVoice wraps forward/backward and handles single-voice lock safely', () => {
  assert.equal(cycleSongVoice('whisper', 1, ['whisper']), 'whisper');
  assert.equal(cycleSongVoice('whisper', -1, ['whisper']), 'whisper');

  const two = ['whisper', 'resonance'] as const;
  assert.equal(cycleSongVoice('whisper', 1, two), 'resonance');
  assert.equal(cycleSongVoice('resonance', 1, two), 'whisper');
  assert.equal(cycleSongVoice('whisper', -1, two), 'resonance');

  const all = ['whisper', 'resonance', 'cry'] as const;
  assert.equal(cycleSongVoice('whisper', 1, all), 'resonance');
  assert.equal(cycleSongVoice('resonance', 1, all), 'cry');
  assert.equal(cycleSongVoice('cry', 1, all), 'whisper');
  assert.equal(cycleSongVoice('whisper', -1, all), 'cry');
  assert.equal(cycleSongVoice('cry', 0, all), 'cry');
});

test('resolveVoiceCooldownSec enforces strict 15s floor in ASCENT and scales per voice in DESCENT', () => {
  // ASCENT: Whisper must NEVER drop below 15s!
  assert.equal(resolveVoiceCooldownSec(15, 'whisper', true), 15);
  assert.equal(resolveVoiceCooldownSec(15, 'resonance', true), 15);
  assert.ok(resolveVoiceCooldownSec(15, 'cry', true) > 15);

  // DESCENT: Whisper shorter, Cry longer, minimum >= 1.2s
  const w = resolveVoiceCooldownSec(4, 'whisper', false);
  const r = resolveVoiceCooldownSec(4, 'resonance', false);
  const c = resolveVoiceCooldownSec(4, 'cry', false);
  assert.ok(w < r && r < c);
  assert.ok(resolveVoiceCooldownSec(0.1, 'whisper', false) >= 1.2);
});

test('evaluateOrganicVoiceUnlocks grants Resonance on discovery and Cry deeper in Ch1 or Ch>=2', () => {
  assert.deepEqual(
    evaluateOrganicVoiceUnlocks({
      chapter: 1,
      playerZ: -10,
      currentUnlocked: ['whisper'],
      firstEchoDone: false,
      stoneWhispered: false,
      mildredWhispered: false,
    }),
    [],
  );

  assert.deepEqual(
    evaluateOrganicVoiceUnlocks({
      chapter: 1,
      playerZ: -10,
      currentUnlocked: ['whisper'],
      firstEchoDone: true,
      stoneWhispered: false,
      mildredWhispered: false,
    }),
    ['resonance'],
  );

  assert.deepEqual(
    evaluateOrganicVoiceUnlocks({
      chapter: 1,
      playerZ: CH1_CRY_UNLOCK_Z,
      currentUnlocked: ['whisper', 'resonance'],
      firstEchoDone: true,
      stoneWhispered: true,
      mildredWhispered: false,
    }),
    ['cry'],
  );

  assert.deepEqual(
    evaluateOrganicVoiceUnlocks({
      chapter: 2,
      playerZ: 0,
      currentUnlocked: ['whisper'],
      firstEchoDone: false,
      stoneWhispered: false,
      mildredWhispered: false,
    }),
    ['resonance', 'cry'],
  );
});

test('computeCallMusicDuck01 scales acoustic pocket per voice without crashing on NaN', () => {
  assert.equal(computeCallMusicDuck01(Number.NaN, Number.NaN, 'whisper'), 0);
  const dWhisper = computeCallMusicDuck01(1, 0, 'whisper');
  const dResonance = computeCallMusicDuck01(1, 0, 'resonance');
  const dCry = computeCallMusicDuck01(1, 0, 'cry');
  assert.ok(dWhisper > 0 && dWhisper < dResonance);
  assert.ok(dResonance < dCry && dCry <= 0.3);
});
