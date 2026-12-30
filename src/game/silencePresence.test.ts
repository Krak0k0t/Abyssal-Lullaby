import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSilenceAtmosphere01,
  createMusicDirectorRuntimeState,
  resolveDynamicMusic,
  SILENCE_RETRIGGER_COOLDOWN_SEC,
} from './musicDirector';
import {
  createEmptyOceanMemory,
  getSilenceMemoryFlags,
  recordOceanMemoryEvent,
} from './oceanMemory';
import {
  CH1_EVIDENCE_MILDRED_REFLECTION_ID,
  CH1_EVIDENCE_STONE_SECOND_ECHO_ID,
  CH12_EVIDENCE_MEMORY_BENEATH_ICE_ID,
  SILENCE_ARCHIVE_EVIDENCE,
} from './openingSequence';
import {
  activateSilenceForChapter,
  ALL_FALSE_ECHO_IDS,
  applySilenceTransition,
  computeDistortedSchoolBlend01,
  createEmptySilencePresenceState,
  deactivateSilenceForScenePark,
  evaluateVoiceOnFalseEcho,
  FALSE_ECHO_SPECS,
  getActiveSilenceSummary,
  isFalseEchoEligible,
  resolveFalseEchoSignature,
  sanitizeSilencePresenceState,
  stepSilenceDecay,
} from './silencePresence';
import { evaluateOrganicVoiceUnlocks } from './threeVoices';

test('all False Echoes are optional and require known motifs before triggering', () => {
  const emptyMem = createEmptyOceanMemory();
  for (const id of ALL_FALSE_ECHO_IDS) {
    assert.equal(FALSE_ECHO_SPECS[id].isOptional, true);
  }

  // Event A & B & D must NOT appear before the player knows the motif or finishes opening
  assert.equal(isFalseEchoEligible('fe_ch1_stone_second', emptyMem, false), false);
  assert.equal(isFalseEchoEligible('fe_ch1_mildred_mimicry', emptyMem, false), false);
  assert.equal(isFalseEchoEligible('fe_ch1_nest_trace', emptyMem, false), false);

  // Unlocking stone enables Event A only
  const memStone = recordOceanMemoryEvent(emptyMem, 'ch1_stone_awakened', 12).state;
  assert.equal(isFalseEchoEligible('fe_ch1_stone_second', memStone, false), true);
  assert.equal(isFalseEchoEligible('fe_ch1_mildred_mimicry', memStone, false), false);

  // Meeting Mildred unlocks Event B
  const memMildred = recordOceanMemoryEvent(emptyMem, 'ch1_mildred_whispered', 18).state;
  assert.equal(isFalseEchoEligible('fe_ch1_mildred_mimicry', memMildred, false), true);

  // Completing opening unlocks Event D at familiar nest
  assert.equal(isFalseEchoEligible('fe_ch1_nest_trace', emptyMem, true), true);
});

test('Silence Presence transitions deterministically and never escalates on decay timer', () => {
  let state = createEmptySilencePresenceState();
  const mem = recordOceanMemoryEvent(createEmptyOceanMemory(), 'ch1_stone_awakened', 10).state;

  // Starts dormant across all zones
  assert.equal(state.zones.ch1_quiet_reef.state, 'dormant');

  // Entering eligible zone moves to observing
  state = applySilenceTransition(state, { kind: 'enter_zone', zoneId: 'ch1_quiet_reef' }, mem, false);
  assert.equal(state.zones.ch1_quiet_reef.state, 'observing');
  assert.equal(state.echoes.fe_ch1_stone_second.active, true);

  // Revisiting escalates gently to echoing
  state = applySilenceTransition(state, { kind: 'revisit_zone', zoneId: 'ch1_quiet_reef' }, mem, false);
  assert.equal(state.zones.ch1_quiet_reef.state, 'echoing');

  // Other zones remain independent
  assert.equal(state.zones.ch12_crystal_rift.state, 'dormant');

  // Decay NEVER escalates Silence automatically
  const before = state.zones.ch1_quiet_reef.state;
  const decayed = stepSilenceDecay(state, 0.25);
  assert.equal(decayed.zones.ch1_quiet_reef.state, before);
});

test('Whisper, Resonance, and Cry produce distinct outcomes on False Echoes', () => {
  const mem = recordOceanMemoryEvent(createEmptyOceanMemory(), 'ch1_stone_awakened', 5).state;
  let state = activateSilenceForChapter(createEmptySilencePresenceState(), 1, mem, false);
  state = applySilenceTransition(state, { kind: 'enter_zone', zoneId: 'ch1_quiet_reef' }, mem, false);

  // Whisper reveals trace WITHOUT banishing or resolving Silence
  const w = evaluateVoiceOnFalseEcho(state, 'fe_ch1_stone_second', 'whisper', mem, false);
  assert.equal(w.effect, 'trace_revealed');
  assert.equal(w.state.echoes.fe_ch1_stone_second.traceRevealed, true);
  assert.equal(w.state.echoes.fe_ch1_stone_second.resolved, false);
  assert.equal(w.predatorAlertBoost, 0);
  assert.ok(w.memoryToRecord.includes('ch1_false_echo_detected'));

  // Cry shatters shell, escalates distortion, triggers school sync & predator alert!
  const c = evaluateVoiceOnFalseEcho(w.state, 'fe_ch1_stone_second', 'cry', mem, false);
  assert.equal(c.effect, 'shell_shattered');
  assert.equal(c.state.echoes.fe_ch1_stone_second.shellShattered, true);
  assert.equal(c.state.zones.ch1_quiet_reef.state, 'distorting');
  assert.equal(c.shouldTriggerSchoolDistortion, true);
  assert.ok(c.predatorAlertBoost > 0);
  assert.ok(computeDistortedSchoolBlend01(c.state, 'ch1_quiet_reef') >= 0.55);

  // Resonance verifies mismatch, resolves echo cleanly, settles zone, grants Archive #02
  const r = evaluateVoiceOnFalseEcho(c.state, 'fe_ch1_stone_second', 'resonance', mem, false);
  assert.equal(r.effect, 'mismatch_verified');
  assert.equal(r.state.echoes.fe_ch1_stone_second.resolved, true);
  assert.equal(r.state.zones.ch1_quiet_reef.settled, true);
  assert.equal(r.state.zones.ch1_quiet_reef.state, 'withdrawing');
  assert.equal(r.archiveEvidenceToGrant, CH1_EVIDENCE_STONE_SECOND_ECHO_ID);

  // Re-calling on resolved echo is a safe no-op (anti-loop)
  const repeat = evaluateVoiceOnFalseEcho(r.state, 'fe_ch1_stone_second', 'resonance', mem, false);
  assert.equal(repeat.effect, 'already_resolved');
  assert.deepEqual(repeat.memoryToRecord, []);
});

test('Ocean Memory adapts later mimic signatures (Ch1 -> Ch12 polar memory)', () => {
  const emptySig = resolveFalseEchoSignature('fe_ch12_polar_memory', createEmptyOceanMemory());
  assert.equal(emptySig.complexityTier, 1);
  assert.equal(emptySig.usesReefLullabyFragment, false);

  const experiencedMem = recordOceanMemoryEvent(
    createEmptyOceanMemory(),
    'ch1_false_echo_detected',
    12,
  ).state;
  const adaptedSig = resolveFalseEchoSignature('fe_ch12_polar_memory', experiencedMem);
  assert.equal(adaptedSig.complexityTier, 2);
  assert.equal(adaptedSig.usesReefLullabyFragment, true);
  assert.ok(Math.abs(adaptedSig.detuneCents) < Math.abs(emptySig.detuneCents));
});

test('park and reactivate preserve history cleanly without leaking active timers', () => {
  let state = activateSilenceForChapter(createEmptySilencePresenceState(), 1, undefined, true);
  state = applySilenceTransition(state, { kind: 'voice', zoneId: 'ch1_quiet_reef', voice: 'cry' }, undefined, true);
  assert.ok(state.schoolDistortionTimerSec > 0);

  const parked = deactivateSilenceForScenePark(state);
  assert.equal(parked.sceneActive, false);
  assert.equal(parked.schoolDistortionTimerSec, 0);
  assert.equal(parked.cryAgitationTimerSec, 0);

  const memWithResolved = recordOceanMemoryEvent(
    createEmptyOceanMemory(),
    'ch12_false_echo_resolved',
    80,
  ).state;
  const restoredCh12 = activateSilenceForChapter(parked, 12, memWithResolved, true);
  assert.equal(restoredCh12.sceneActive, true);
  assert.equal(restoredCh12.activeChapter, 12);
  assert.equal(restoredCh12.echoes.fe_ch12_polar_memory.resolved, true);
});

test('sanitizeSilencePresenceState safely recovers from corrupt/legacy saves', () => {
  const fromNull = sanitizeSilencePresenceState(null);
  assert.equal(fromNull.zones.ch1_quiet_reef.state, 'dormant');

  const fromGarbage = sanitizeSilencePresenceState({
    zones: {
      ch1_quiet_reef: { state: 'INVALID', intensity01: 99, visitCount: -5 },
    },
    echoes: {
      fe_ch1_stone_second: { resolved: true, complexityTier: 9, detuneCents: -999 },
    },
  });
  assert.equal(fromGarbage.zones.ch1_quiet_reef.state, 'dormant');
  assert.equal(fromGarbage.zones.ch1_quiet_reef.intensity01, 1);
  assert.equal(fromGarbage.zones.ch1_quiet_reef.visitCount, 0);
  assert.equal(fromGarbage.echoes.fe_ch1_stone_second.resolved, true);
  assert.equal(fromGarbage.echoes.fe_ch1_stone_second.complexityTier, 1);
  assert.equal(fromGarbage.echoes.fe_ch1_stone_second.detuneCents, -80);
});

test('Archive of Silence contains 3 new unique evidence entries with EN/RU/UK text', () => {
  const ids = new Set(SILENCE_ARCHIVE_EVIDENCE.map((e) => e.id));
  assert.equal(ids.size, SILENCE_ARCHIVE_EVIDENCE.length);
  for (const id of [
    CH1_EVIDENCE_STONE_SECOND_ECHO_ID,
    CH1_EVIDENCE_MILDRED_REFLECTION_ID,
    CH12_EVIDENCE_MEMORY_BENEATH_ICE_ID,
  ]) {
    const entry = SILENCE_ARCHIVE_EVIDENCE.find((e) => e.id === id);
    assert.ok(entry, `Missing archive evidence ${id}`);
    assert.ok(entry.text.en.question.length > 10);
    assert.ok(entry.text.ru.question.length > 10);
    assert.ok(entry.text.uk.question.length > 10);
  }
});

test('Silence music atmosphere and Ch12 dosed cue respect cooldown and never spike', () => {
  assert.equal(computeSilenceAtmosphere01('dormant', 0.9), 0);
  assert.equal(computeSilenceAtmosphere01('observing', Number.NaN), 0.08);
  const obs = computeSilenceAtmosphere01('observing', 0.5);
  const ech = computeSilenceAtmosphere01('echoing', 0.6);
  const dis = computeSilenceAtmosphere01('distorting', 1.0);
  assert.ok(obs > 0 && obs < ech && ech < dis && dis <= 0.36);

  const rt = createMusicDirectorRuntimeState();
  const baseCtx = {
    screenState: 'playing' as const,
    outcome: null,
    chapter: 12 as const,
    roomId: 'ch12_crystal_rift',
    playerZ: -30,
    squidAlert: 'calm' as const,
    openingBeat: 'inactive' as const,
    openingHush01: 0,
    ch1AnomalyPulseActive: false,
    ch1CreviceHookActive: false,
    ch6HeartAwakened: false,
    ch10HatchlingJustBorn: false,
    ch14BeaconLit: false,
    endingChoiceOpen: false,
    chosenEnding: null,
    silencePresenceState: 'distorting' as const,
    silenceIntensity01: 0.85,
  };
  const d1 = resolveDynamicMusic(baseCtx, rt, 0.016, 100);
  assert.equal(d1.trackId, 'silence_the_silence');

  // Calm back down -> returns to polar track
  const d2 = resolveDynamicMusic({ ...baseCtx, silencePresenceState: 'observing' }, rt, 0.016, 102);
  assert.equal(d2.trackId, 'frozen_deep_ice_cap');

  // Within cooldown -> must NOT thrash back to silence_the_silence
  const d3 = resolveDynamicMusic(baseCtx, rt, 0.016, 100 + SILENCE_RETRIGGER_COOLDOWN_SEC - 5);
  assert.equal(d3.trackId, 'frozen_deep_ice_cap');
});

test('getSilenceMemoryFlags and Cry narrative unlock work deterministically', () => {
  const mem = recordOceanMemoryEvent(createEmptyOceanMemory(), 'ch1_false_echo_detected', 20).state;
  const flags = getSilenceMemoryFlags(mem);
  assert.equal(flags.falseEchoDetected, true);
  assert.equal(flags.falseEchoResolved, false);

  const unlocks = evaluateOrganicVoiceUnlocks({
    chapter: 1,
    playerZ: -15, // shallow depth — Cry unlocks via Silence encounter instead of depth!
    currentUnlocked: ['whisper', 'resonance'],
    firstEchoDone: true,
    stoneWhispered: true,
    mildredWhispered: false,
    silenceEncountered: true,
  });
  assert.deepEqual(unlocks, ['cry']);

  const sum = getActiveSilenceSummary(createEmptySilencePresenceState());
  assert.equal(sum.dominantState, 'dormant');
  assert.equal(sum.hasActiveFalseEcho, false);
});
