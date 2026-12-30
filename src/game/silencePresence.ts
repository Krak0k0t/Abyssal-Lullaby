import {
  hasOceanMemoryEvent,
  type OceanMemoryEventId,
  type OceanMemoryState,
} from './oceanMemory';
import type { SongVoiceId } from './threeVoices';

/**
 * Discrete local presence states for The Silence.
 * Never driven by a global escalating timer — transitions are strictly deterministic
 * and caused by concrete player actions, zone revisits, and Ocean Memory events.
 */
export type SilencePresenceStateId =
  | 'dormant'
  | 'observing'
  | 'echoing'
  | 'distorting'
  | 'withdrawing';

export type SilenceZoneId =
  | 'ch1_starting_nest'
  | 'ch1_quiet_reef'
  | 'ch1_mildred_edge'
  | 'ch12_crystal_rift';

export type FalseEchoId =
  | 'fe_ch1_stone_second'
  | 'fe_ch1_mildred_mimicry'
  | 'fe_ch1_nest_trace'
  | 'fe_ch12_polar_memory';

export type FalseEchoMotifId =
  | 'singing_stone'
  | 'mildred_ping'
  | 'mother_lullaby'
  | 'polar_whale_lullaby';

export type FalseEchoClueId =
  | 'missing_harmonic'
  | 'missing_second_reply'
  | 'offset_origin'
  | 'silent_wildlife'
  | 'object_mismatch'
  | 'trace_residue';

export interface FalseEchoSpec {
  id: FalseEchoId;
  chapter: number;
  zoneId: SilenceZoneId;
  motif: FalseEchoMotifId;
  position: { x: number; yOffset: number; z: number };
  radiusMeters: number;
  /** Distinct, subtle clues (never a literal "FAKE" label). */
  baseClues: readonly FalseEchoClueId[];
  /** Prerequisite Ocean Memory events (any of them unlocks motif knowledge). */
  requiredAnyMemory?: readonly OceanMemoryEventId[];
  requiresOpeningCompleted?: boolean;
  /** Fair gameplay invariant: Silence never fakes mandatory progression targets. */
  isOptional: true;
  detectMemoryEvent: OceanMemoryEventId;
  resolveMemoryEvent: OceanMemoryEventId;
  archiveEvidenceId?: string;
}

export const FALSE_ECHO_SPECS: Record<FalseEchoId, FalseEchoSpec> = {
  // Event A — Second echo of the Singing Stone (Ch1)
  fe_ch1_stone_second: {
    id: 'fe_ch1_stone_second',
    chapter: 1,
    zoneId: 'ch1_quiet_reef',
    motif: 'singing_stone',
    position: { x: -1.8, yOffset: 1.45, z: -29.4 },
    radiusMeters: 9.5,
    baseClues: ['missing_harmonic', 'offset_origin', 'silent_wildlife'],
    requiredAnyMemory: ['ch1_stone_awakened'],
    isOptional: true,
    detectMemoryEvent: 'ch1_false_echo_detected',
    resolveMemoryEvent: 'ch1_false_echo_resolved',
    archiveEvidenceId: 'ev_ch1_stone_second_echo',
  },
  // Event B — Acoustic reflection mimicking Mildred away from real Mildred (Ch1)
  fe_ch1_mildred_mimicry: {
    id: 'fe_ch1_mildred_mimicry',
    chapter: 1,
    zoneId: 'ch1_mildred_edge',
    motif: 'mildred_ping',
    position: { x: 7.4, yOffset: 1.65, z: -38.5 },
    radiusMeters: 10.5,
    baseClues: ['offset_origin', 'missing_second_reply', 'trace_residue'],
    requiredAnyMemory: ['ch1_mildred_whispered', 'ch1_mildred_connected'],
    isOptional: true,
    detectMemoryEvent: 'ch1_mildred_mimicry_detected',
    resolveMemoryEvent: 'ch1_mildred_mimicry_resolved',
    archiveEvidenceId: 'ev_ch1_mildred_reflection',
  },
  // Event D — Faint Silence trace discovered upon revisiting the starting reef nest (Ch1)
  fe_ch1_nest_trace: {
    id: 'fe_ch1_nest_trace',
    chapter: 1,
    zoneId: 'ch1_starting_nest',
    motif: 'mother_lullaby',
    position: { x: 2.3, yOffset: 1.35, z: -4.4 },
    radiusMeters: 8.5,
    baseClues: ['trace_residue', 'missing_harmonic'],
    requiresOpeningCompleted: true,
    isOptional: true,
    detectMemoryEvent: 'ch1_silence_trace_found',
    resolveMemoryEvent: 'ch1_silence_trace_found',
  },
  // Vertical Slice #2 — Polar Subglacial Rift (Ch12): learns to imitate meaning
  fe_ch12_polar_memory: {
    id: 'fe_ch12_polar_memory',
    chapter: 12,
    zoneId: 'ch12_crystal_rift',
    motif: 'polar_whale_lullaby',
    position: { x: -4.6, yOffset: 1.8, z: -32.0 },
    radiusMeters: 12.0,
    baseClues: ['missing_second_reply', 'object_mismatch', 'trace_residue'],
    isOptional: true,
    detectMemoryEvent: 'ch12_false_echo_detected',
    resolveMemoryEvent: 'ch12_false_echo_resolved',
    archiveEvidenceId: 'ev_ch12_memory_beneath_ice',
  },
};

export const ALL_FALSE_ECHO_IDS: readonly FalseEchoId[] = Object.keys(
  FALSE_ECHO_SPECS,
) as FalseEchoId[];

export const ALL_SILENCE_ZONE_IDS: readonly SilenceZoneId[] = [
  'ch1_starting_nest',
  'ch1_quiet_reef',
  'ch1_mildred_edge',
  'ch12_crystal_rift',
];

export interface SilenceZoneState {
  id: SilenceZoneId;
  state: SilencePresenceStateId;
  intensity01: number;
  visitCount: number;
  transitionCount: number;
  lastTriggerTag: string;
  /** Anti-loop: once withdrawn after resolution, zone stays calm until explicitly reset. */
  settled: boolean;
}

export interface FalseEchoRuntimeState {
  id: FalseEchoId;
  active: boolean;
  traceRevealed: boolean;
  mismatchVerified: boolean;
  shellShattered: boolean;
  resolved: boolean;
  /** Adaptive difficulty tier shaped by Ocean Memory (1 = early clumsy, 2 = subtler mimic). */
  complexityTier: 1 | 2;
  /** Detuning in cents (subtler at tier 2 when the player already learned to listen). */
  detuneCents: number;
  lastPulseAtSec: number;
}

export interface SilencePresenceState {
  zones: Record<SilenceZoneId, SilenceZoneState>;
  echoes: Record<FalseEchoId, FalseEchoRuntimeState>;
  /** True only while the current scene actively monitors Silence zones (cleared on park). */
  sceneActive: boolean;
  activeChapter: number;
  /** Brief localized distortion timer (drives Event C school sync & visual tear). */
  schoolDistortionTimerSec: number;
  cryAgitationTimerSec: number;
}

export type SilenceTransitionTrigger =
  | { kind: 'enter_zone'; zoneId: SilenceZoneId }
  | { kind: 'revisit_zone'; zoneId: SilenceZoneId }
  | { kind: 'voice'; zoneId: SilenceZoneId; voice: SongVoiceId }
  | { kind: 'opening_completed' }
  | { kind: 'memory_recorded'; eventId: OceanMemoryEventId }
  | { kind: 'false_echo_resolved'; echoId: FalseEchoId }
  | { kind: 'leave_zone'; zoneId: SilenceZoneId };

export function createInitialSilenceZoneState(id: SilenceZoneId): SilenceZoneState {
  return {
    id,
    state: 'dormant',
    intensity01: 0,
    visitCount: 0,
    transitionCount: 0,
    lastTriggerTag: 'init',
    settled: false,
  };
}

export function createInitialFalseEchoRuntime(id: FalseEchoId): FalseEchoRuntimeState {
  return {
    id,
    active: false,
    traceRevealed: false,
    mismatchVerified: false,
    shellShattered: false,
    resolved: false,
    complexityTier: 1,
    detuneCents: id === 'fe_ch12_polar_memory' ? -28 : -44,
    lastPulseAtSec: -999,
  };
}

export function createEmptySilencePresenceState(): SilencePresenceState {
  return {
    zones: {
      ch1_starting_nest: createInitialSilenceZoneState('ch1_starting_nest'),
      ch1_quiet_reef: createInitialSilenceZoneState('ch1_quiet_reef'),
      ch1_mildred_edge: createInitialSilenceZoneState('ch1_mildred_edge'),
      ch12_crystal_rift: createInitialSilenceZoneState('ch12_crystal_rift'),
    },
    echoes: {
      fe_ch1_stone_second: createInitialFalseEchoRuntime('fe_ch1_stone_second'),
      fe_ch1_mildred_mimicry: createInitialFalseEchoRuntime('fe_ch1_mildred_mimicry'),
      fe_ch1_nest_trace: createInitialFalseEchoRuntime('fe_ch1_nest_trace'),
      fe_ch12_polar_memory: createInitialFalseEchoRuntime('fe_ch12_polar_memory'),
    },
    sceneActive: false,
    activeChapter: 1,
    schoolDistortionTimerSec: 0,
    cryAgitationTimerSec: 0,
  };
}

export function isFalseEchoEligible(
  id: FalseEchoId,
  memory: OceanMemoryState | undefined,
  openingCompleted: boolean,
): boolean {
  const spec = FALSE_ECHO_SPECS[id];
  if (spec.requiresOpeningCompleted && !openingCompleted) {
    return false;
  }
  if (spec.requiredAnyMemory && spec.requiredAnyMemory.length > 0) {
    return spec.requiredAnyMemory.some((evId) => hasOceanMemoryEvent(memory, evId));
  }
  return true;
}

/**
 * Computes adaptive mimic signature based strictly on Ocean Memory.
 * Once the player has learned to detect an earlier false echo, later imitations
 * tighten their pitch detune and drop the most obvious single clue.
 */
export function resolveFalseEchoSignature(
  id: FalseEchoId,
  memory: OceanMemoryState | undefined,
): {
  complexityTier: 1 | 2;
  detuneCents: number;
  clues: readonly FalseEchoClueId[];
  usesReefLullabyFragment: boolean;
} {
  const spec = FALSE_ECHO_SPECS[id];
  const learnedEarlier =
    hasOceanMemoryEvent(memory, 'ch1_false_echo_detected') ||
    hasOceanMemoryEvent(memory, 'ch1_false_echo_resolved');
  const useTier2 =
    (id === 'fe_ch1_mildred_mimicry' || id === 'fe_ch12_polar_memory') && learnedEarlier;

  const detuneCents =
    id === 'fe_ch12_polar_memory'
      ? useTier2
        ? -14
        : -26
      : useTier2
        ? -22
        : -44;

  const clues =
    useTier2 && spec.baseClues.length > 2
      ? spec.baseClues.slice(1)
      : spec.baseClues;

  const usesReefLullabyFragment =
    id === 'fe_ch12_polar_memory' &&
    (learnedEarlier ||
      hasOceanMemoryEvent(memory, 'ch1_stone_awakened') ||
      hasOceanMemoryEvent(memory, 'ch1_silence_trace_found'));

  return {
    complexityTier: useTier2 ? 2 : 1,
    detuneCents,
    clues,
    usesReefLullabyFragment,
  };
}

function setZoneState(
  zone: SilenceZoneState,
  nextState: SilencePresenceStateId,
  intensity01: number,
  tag: string,
): SilenceZoneState {
  const clamped = Number.isFinite(intensity01)
    ? Math.max(0, Math.min(1, intensity01))
    : 0;
  if (zone.state === nextState && Math.abs(zone.intensity01 - clamped) < 0.01) {
    return zone;
  }
  return {
    ...zone,
    state: nextState,
    intensity01: clamped,
    transitionCount: zone.transitionCount + 1,
    lastTriggerTag: tag,
  };
}

/**
 * Deterministic state-machine transition for a Silence zone.
 * Pure & immutable — never uses randomness or a global escalating timer.
 */
export function applySilenceTransition(
  current: SilencePresenceState,
  trigger: SilenceTransitionTrigger,
  memory: OceanMemoryState | undefined,
  openingCompleted: boolean,
): SilencePresenceState {
  if (trigger.kind === 'opening_completed') {
    const nest = current.zones.ch1_starting_nest;
    const nextNest = nest.settled
      ? nest
      : setZoneState(nest, 'observing', 0.28, 'opening_completed');
    const sig = resolveFalseEchoSignature('fe_ch1_nest_trace', memory);
    return {
      ...current,
      zones: { ...current.zones, ch1_starting_nest: nextNest },
      echoes: {
        ...current.echoes,
        fe_ch1_nest_trace: {
          ...current.echoes.fe_ch1_nest_trace,
          complexityTier: sig.complexityTier,
          detuneCents: sig.detuneCents,
        },
      },
    };
  }

  if (trigger.kind === 'memory_recorded') {
    const zones = { ...current.zones };
    const echoes = { ...current.echoes };

    if (trigger.eventId === 'ch1_stone_awakened') {
      const z = zones.ch1_quiet_reef;
      if (!z.settled && z.state === 'dormant') {
        zones.ch1_quiet_reef = setZoneState(z, 'observing', 0.35, 'stone_awakened');
      }
      const sig = resolveFalseEchoSignature('fe_ch1_stone_second', memory);
      echoes.fe_ch1_stone_second = {
        ...echoes.fe_ch1_stone_second,
        complexityTier: sig.complexityTier,
        detuneCents: sig.detuneCents,
      };
    }

    if (
      trigger.eventId === 'ch1_mildred_whispered' ||
      trigger.eventId === 'ch1_mildred_connected'
    ) {
      const z = zones.ch1_mildred_edge;
      if (!z.settled && z.state === 'dormant') {
        zones.ch1_mildred_edge = setZoneState(z, 'observing', 0.32, trigger.eventId);
      }
      const sig = resolveFalseEchoSignature('fe_ch1_mildred_mimicry', memory);
      echoes.fe_ch1_mildred_mimicry = {
        ...echoes.fe_ch1_mildred_mimicry,
        complexityTier: sig.complexityTier,
        detuneCents: sig.detuneCents,
      };
    }

    if (trigger.eventId === 'ch1_false_echo_detected') {
      // Update later mimics deterministically to tier 2 once player catches a fake
      const mSig = resolveFalseEchoSignature('fe_ch1_mildred_mimicry', memory);
      const pSig = resolveFalseEchoSignature('fe_ch12_polar_memory', memory);
      echoes.fe_ch1_mildred_mimicry = {
        ...echoes.fe_ch1_mildred_mimicry,
        complexityTier: mSig.complexityTier,
        detuneCents: mSig.detuneCents,
      };
      echoes.fe_ch12_polar_memory = {
        ...echoes.fe_ch12_polar_memory,
        complexityTier: pSig.complexityTier,
        detuneCents: pSig.detuneCents,
      };
    }

    return { ...current, zones, echoes };
  }

  if (trigger.kind === 'false_echo_resolved') {
    const spec = FALSE_ECHO_SPECS[trigger.echoId];
    const z = current.zones[spec.zoneId];
    const nextZone: SilenceZoneState = {
      ...setZoneState(z, 'withdrawing', 0.18, `resolved:${trigger.echoId}`),
      settled: true,
    };
    return {
      ...current,
      zones: { ...current.zones, [spec.zoneId]: nextZone },
      echoes: {
        ...current.echoes,
        [trigger.echoId]: {
          ...current.echoes[trigger.echoId],
          resolved: true,
          active: false,
          mismatchVerified: true,
        },
      },
    };
  }

  const zone = current.zones[trigger.zoneId];
  if (!zone) return current;

  if (trigger.kind === 'leave_zone') {
    if (zone.state === 'dormant' || zone.state === 'withdrawing') return current;
    return {
      ...current,
      zones: {
        ...current.zones,
        [trigger.zoneId]: setZoneState(
          zone,
          zone.settled ? 'dormant' : 'withdrawing',
          zone.settled ? 0 : 0.15,
          'leave_zone',
        ),
      },
    };
  }

  if (trigger.kind === 'enter_zone' || trigger.kind === 'revisit_zone') {
    const isRevisit = trigger.kind === 'revisit_zone' || zone.visitCount > 0;
    const nextVisits = zone.visitCount + 1;
    let nextZone: SilenceZoneState = { ...zone, visitCount: nextVisits };
    const nextEchoes = { ...current.echoes };

    // Activate matching eligible false echo cleanly without infinite re-triggers
    for (const echoId of ALL_FALSE_ECHO_IDS) {
      const spec = FALSE_ECHO_SPECS[echoId];
      if (spec.zoneId !== trigger.zoneId) continue;
      const rt = nextEchoes[echoId];
      if (rt.resolved) continue;
      if (!isFalseEchoEligible(echoId, memory, openingCompleted)) continue;

      const sig = resolveFalseEchoSignature(echoId, memory);
      if (trigger.zoneId === 'ch1_starting_nest' && !isRevisit && !openingCompleted) {
        continue;
      }
      nextEchoes[echoId] = {
        ...rt,
        active: true,
        complexityTier: sig.complexityTier,
        detuneCents: sig.detuneCents,
      };
      if (!nextZone.settled) {
        nextZone = setZoneState(
          nextZone,
          trigger.zoneId === 'ch12_crystal_rift' ? 'echoing' : isRevisit ? 'echoing' : 'observing',
          trigger.zoneId === 'ch12_crystal_rift' ? 0.58 : isRevisit ? 0.48 : 0.34,
          trigger.kind,
        );
      }
    }

    return {
      ...current,
      zones: { ...current.zones, [trigger.zoneId]: nextZone },
      echoes: nextEchoes,
    };
  }

  // trigger.kind === 'voice'
  if (zone.settled && trigger.voice !== 'cry') {
    return current;
  }

  if (trigger.voice === 'whisper') {
    // Whisper reveals observing/echoing presence without banishing it
    if (zone.state === 'dormant' || zone.state === 'withdrawing') {
      return current;
    }
    return {
      ...current,
      zones: {
        ...current.zones,
        [trigger.zoneId]: setZoneState(
          zone,
          zone.state === 'observing' ? 'echoing' : zone.state,
          Math.max(zone.intensity01, 0.46),
          'voice:whisper',
        ),
      },
    };
  }

  if (trigger.voice === 'resonance') {
    // Resonance softens distortions gently, never destroys Silence completely
    if (zone.state === 'distorting') {
      return {
        ...current,
        zones: {
          ...current.zones,
          [trigger.zoneId]: setZoneState(zone, 'echoing', 0.42, 'voice:resonance'),
        },
      };
    }
    return current;
  }

  // Cry: breaks the acoustic calm and visibly escalates zone into distorting!
  const nextZone = setZoneState(
    { ...zone, settled: zone.settled && zone.id !== 'ch12_crystal_rift' },
    'distorting',
    0.85,
    'voice:cry',
  );
  return {
    ...current,
    zones: { ...current.zones, [trigger.zoneId]: nextZone },
    schoolDistortionTimerSec: Math.max(current.schoolDistortionTimerSec, 7.5),
    cryAgitationTimerSec: Math.max(current.cryAgitationTimerSec, 6.0),
  };
}

export interface FalseEchoVoiceOutcome {
  state: SilencePresenceState;
  effect:
    | 'none'
    | 'trace_revealed'
    | 'mismatch_verified'
    | 'shell_shattered'
    | 'already_resolved';
  memoryToRecord: OceanMemoryEventId[];
  archiveEvidenceToGrant?: string;
  predatorAlertBoost: number;
  shouldTriggerSchoolDistortion: boolean;
}

/**
 * Resolves how Whisper, Resonance, and Cry interact with a False Echo.
 * - Whisper: best at detecting the anomaly & revealing faint traces.
 * - Resonance: checks authenticity & resolves the echo gently (no universal banish).
 * - Cry: shatters the false shell visually, provokes distortion & predators!
 */
export function evaluateVoiceOnFalseEcho(
  current: SilencePresenceState,
  echoId: FalseEchoId,
  voice: SongVoiceId,
  memory: OceanMemoryState | undefined,
  openingCompleted: boolean,
): FalseEchoVoiceOutcome {
  const spec = FALSE_ECHO_SPECS[echoId];
  const rt = current.echoes[echoId];
  if (rt.resolved) {
    return {
      state: current,
      effect: 'already_resolved',
      memoryToRecord: [],
      predatorAlertBoost: 0,
      shouldTriggerSchoolDistortion: false,
    };
  }
  if (!rt.active && !isFalseEchoEligible(echoId, memory, openingCompleted)) {
    return {
      state: current,
      effect: 'none',
      memoryToRecord: [],
      predatorAlertBoost: 0,
      shouldTriggerSchoolDistortion: false,
    };
  }

  let nextEcho: FalseEchoRuntimeState = { ...rt, active: true };
  let nextState: SilencePresenceState = {
    ...current,
    echoes: { ...current.echoes, [echoId]: nextEcho },
  };
  const memoryToRecord: OceanMemoryEventId[] = [];
  let effect: FalseEchoVoiceOutcome['effect'] = 'none';
  let archiveEvidenceToGrant: string | undefined;
  let predatorAlertBoost = 0;
  let shouldTriggerSchoolDistortion = false;

  if (voice === 'whisper') {
    nextEcho.traceRevealed = true;
    effect = 'trace_revealed';
    memoryToRecord.push(spec.detectMemoryEvent);
    nextState = {
      ...nextState,
      echoes: { ...nextState.echoes, [echoId]: nextEcho },
    };
    nextState = applySilenceTransition(
      nextState,
      { kind: 'voice', zoneId: spec.zoneId, voice: 'whisper' },
      memory,
      openingCompleted,
    );
    return {
      state: nextState,
      effect,
      memoryToRecord,
      predatorAlertBoost,
      shouldTriggerSchoolDistortion,
    };
  }

  if (voice === 'resonance') {
    nextEcho.mismatchVerified = true;
    nextEcho.resolved = true;
    nextEcho.active = false;
    effect = 'mismatch_verified';
    memoryToRecord.push(spec.detectMemoryEvent);
    if (spec.resolveMemoryEvent !== spec.detectMemoryEvent) {
      memoryToRecord.push(spec.resolveMemoryEvent);
    }
    archiveEvidenceToGrant = spec.archiveEvidenceId;
    nextState = {
      ...nextState,
      echoes: { ...nextState.echoes, [echoId]: nextEcho },
    };
    nextState = applySilenceTransition(
      nextState,
      { kind: 'false_echo_resolved', echoId },
      memory,
      openingCompleted,
    );
    return {
      state: nextState,
      effect,
      memoryToRecord,
      archiveEvidenceToGrant,
      predatorAlertBoost,
      shouldTriggerSchoolDistortion,
    };
  }

  // Cry: briefly shatters the false shell, escalates distortion & attracts predators
  nextEcho.shellShattered = true;
  nextEcho.traceRevealed = true;
  effect = 'shell_shattered';
  memoryToRecord.push(spec.detectMemoryEvent);
  if (spec.chapter === 1) {
    memoryToRecord.push('ch1_reef_distortion_witnessed');
  }
  archiveEvidenceToGrant = spec.archiveEvidenceId;
  predatorAlertBoost = spec.chapter === 12 ? 2.4 : 1.6;
  shouldTriggerSchoolDistortion = true;
  nextState = {
    ...nextState,
    echoes: { ...nextState.echoes, [echoId]: nextEcho },
  };
  nextState = applySilenceTransition(
    nextState,
    { kind: 'voice', zoneId: spec.zoneId, voice: 'cry' },
    memory,
    openingCompleted,
  );
  return {
    state: nextState,
    effect,
    memoryToRecord,
    archiveEvidenceToGrant,
    predatorAlertBoost,
    shouldTriggerSchoolDistortion,
  };
}

/** Smooth 0..1 blend driving unnatural synchronized fish schooling (Event C). */
export function computeDistortedSchoolBlend01(
  presence: SilencePresenceState,
  zoneId: SilenceZoneId = 'ch1_quiet_reef',
): number {
  if (presence.schoolDistortionTimerSec > 0) {
    return Math.min(1, presence.schoolDistortionTimerSec / 2.2);
  }
  const zone = presence.zones[zoneId];
  if (!zone) return 0;
  if (zone.state === 'distorting') return Math.max(0.55, zone.intensity01);
  if (zone.state === 'echoing') return 0.34;
  return 0;
}

/** Returns peak intensity across active zones in the current chapter for audio/visual cues. */
export function getActiveSilenceSummary(presence: SilencePresenceState): {
  dominantState: SilencePresenceStateId;
  maxIntensity01: number;
  hasActiveFalseEcho: boolean;
} {
  let dominantState: SilencePresenceStateId = 'dormant';
  let maxIntensity01 = 0;
  const order: Record<SilencePresenceStateId, number> = {
    dormant: 0,
    withdrawing: 1,
    observing: 2,
    echoing: 3,
    distorting: 4,
  };

  for (const id of ALL_SILENCE_ZONE_IDS) {
    const z = presence.zones[id];
    const matchesChapter =
      (presence.activeChapter === 1 && id.startsWith('ch1_')) ||
      (presence.activeChapter === 12 && id.startsWith('ch12_'));
    if (!matchesChapter) continue;
    if (
      order[z.state] > order[dominantState] ||
      (order[z.state] === order[dominantState] && z.intensity01 > maxIntensity01)
    ) {
      dominantState = z.state;
      maxIntensity01 = z.intensity01;
    }
  }

  const hasActiveFalseEcho = ALL_FALSE_ECHO_IDS.some((id) => {
    const spec = FALSE_ECHO_SPECS[id];
    return spec.chapter === presence.activeChapter && presence.echoes[id].active;
  });

  return { dominantState, maxIntensity01, hasActiveFalseEcho };
}

/** Parks scene cleanly — pauses active effects without losing discovered history. */
export function deactivateSilenceForScenePark(
  current: SilencePresenceState,
): SilencePresenceState {
  return {
    ...current,
    sceneActive: false,
    schoolDistortionTimerSec: 0,
    cryAgitationTimerSec: 0,
  };
}

/** Reactivates Silence monitoring safely when a chapter scene loads or restores. */
export function activateSilenceForChapter(
  current: SilencePresenceState,
  chapter: number,
  memory: OceanMemoryState | undefined,
  openingCompleted: boolean,
): SilencePresenceState {
  const echoes = { ...current.echoes };
  const zones = { ...current.zones };

  for (const id of ALL_FALSE_ECHO_IDS) {
    const spec = FALSE_ECHO_SPECS[id];
    const resolvedByMemory = hasOceanMemoryEvent(memory, spec.resolveMemoryEvent);
    const sig = resolveFalseEchoSignature(id, memory);
    const prev = echoes[id];
    const isResolved =
      spec.resolveMemoryEvent === spec.detectMemoryEvent
        ? prev.resolved || resolvedByMemory
        : prev.resolved || resolvedByMemory;
    echoes[id] = {
      ...prev,
      resolved: isResolved,
      active: spec.chapter === chapter && !isResolved && prev.active,
      complexityTier: sig.complexityTier,
      detuneCents: sig.detuneCents,
    };
  }

  if (chapter === 1 && openingCompleted && !zones.ch1_starting_nest.settled) {
    zones.ch1_starting_nest = setZoneState(
      zones.ch1_starting_nest,
      'observing',
      0.26,
      'opening_already_complete',
    );
  }

  return {
    ...current,
    zones,
    echoes,
    sceneActive: chapter === 1 || chapter === 12,
    activeChapter: chapter,
    schoolDistortionTimerSec: 0,
    cryAgitationTimerSec: 0,
  };
}

/** Advances only short local decay timers (never escalates Silence automatically). */
export function stepSilenceDecay(
  current: SilencePresenceState,
  dt: number,
): SilencePresenceState {
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;
  if (safeDt <= 0) return current;
  if (current.schoolDistortionTimerSec <= 0 && current.cryAgitationTimerSec <= 0) {
    return current;
  }
  const nextSchool = Math.max(0, current.schoolDistortionTimerSec - safeDt);
  const nextCry = Math.max(0, current.cryAgitationTimerSec - safeDt);
  let nextZones = current.zones;

  if (current.cryAgitationTimerSec > 0 && nextCry === 0) {
    // Gently withdraw agitated zones after Cry fades
    nextZones = { ...current.zones };
    for (const id of ALL_SILENCE_ZONE_IDS) {
      const z = nextZones[id];
      if (z.state === 'distorting') {
        nextZones[id] = setZoneState(
          z,
          z.settled ? 'withdrawing' : 'echoing',
          z.settled ? 0.14 : 0.42,
          'cry_decay',
        );
      }
    }
  }

  return {
    ...current,
    zones: nextZones,
    schoolDistortionTimerSec: nextSchool,
    cryAgitationTimerSec: nextCry,
  };
}

/** Sanitizes persisted optional silence state (backwards-compatible with version: 1 saves). */
export function sanitizeSilencePresenceState(raw: unknown): SilencePresenceState {
  const base = createEmptySilencePresenceState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as {
    zones?: Record<string, unknown>;
    echoes?: Record<string, unknown>;
  };

  const validStates = new Set<SilencePresenceStateId>([
    'dormant',
    'observing',
    'echoing',
    'distorting',
    'withdrawing',
  ]);

  if (obj.zones && typeof obj.zones === 'object') {
    for (const id of ALL_SILENCE_ZONE_IDS) {
      const src = obj.zones[id] as Partial<SilenceZoneState> | undefined;
      if (!src || typeof src !== 'object') continue;
      const st =
        typeof src.state === 'string' && validStates.has(src.state as SilencePresenceStateId)
          ? (src.state as SilencePresenceStateId)
          : 'dormant';
      const intensity = Number(src.intensity01);
      base.zones[id] = {
        id,
        state: st,
        intensity01: Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0,
        visitCount: Math.max(0, Math.floor(Number(src.visitCount) || 0)),
        transitionCount: Math.max(0, Math.floor(Number(src.transitionCount) || 0)),
        lastTriggerTag: typeof src.lastTriggerTag === 'string' ? src.lastTriggerTag.slice(0, 48) : 'init',
        settled: Boolean(src.settled),
      };
    }
  }

  if (obj.echoes && typeof obj.echoes === 'object') {
    for (const id of ALL_FALSE_ECHO_IDS) {
      const src = obj.echoes[id] as Partial<FalseEchoRuntimeState> | undefined;
      if (!src || typeof src !== 'object') continue;
      base.echoes[id] = {
        id,
        active: Boolean(src.active),
        traceRevealed: Boolean(src.traceRevealed),
        mismatchVerified: Boolean(src.mismatchVerified),
        shellShattered: Boolean(src.shellShattered),
        resolved: Boolean(src.resolved),
        complexityTier: src.complexityTier === 2 ? 2 : 1,
        detuneCents:
          Number.isFinite(Number(src.detuneCents))
            ? Math.max(-80, Math.min(0, Number(src.detuneCents)))
            : base.echoes[id].detuneCents,
        lastPulseAtSec: -999,
      };
    }
  }

  return base;
}
