/**
 * Ocean Memory — deterministic, non-karma, event-driven memory of the ocean.
 *
 * The ocean does not track a "good/evil" score or infinitely farmable points.
 * It remembers specific, meaningful actions taken by the player across Chapters 1-15.
 */

export type OceanMemoryScope = 'unique' | 'cooldown_limited';

export type OceanMemoryEventId =
  | 'voice_unlocked_resonance'
  | 'voice_unlocked_cry'
  | 'ch1_stone_whispered'
  | 'ch1_stone_awakened'
  | 'ch1_stone_struck_by_cry'
  | 'ch1_mildred_whispered'
  | 'ch1_mildred_connected'
  | 'ch1_mildred_startled'
  | 'ch1_squid_tracked_whisper'
  | 'ch1_squid_distracted_resonance'
  | 'ch1_squid_provoked_cry'
  | 'ch1_school_soothed_resonance'
  | 'ch1_school_scattered_cry'
  | 'ch1_false_echo_detected'
  | 'ch1_false_echo_ignored'
  | 'ch1_false_echo_resolved'
  | 'ch1_mildred_mimicry_detected'
  | 'ch1_mildred_mimicry_resolved'
  | 'ch1_silence_trace_found'
  | 'ch1_reef_distortion_witnessed'
  | 'ch12_false_echo_detected'
  | 'ch12_false_echo_resolved';

export interface OceanMemoryEventSpec {
  id: OceanMemoryEventId;
  chapter: number;
  scope: OceanMemoryScope;
  /** Maximum times this event may ever be recorded (1 for unique). */
  maxCount: number;
  /** Minimum game-time seconds between repeated recordings (0 for unique). */
  cooldownSec: number;
  /** Semantic category used by NPC dialogue, environment, and later chapters. */
  consequenceTag:
    | 'voice_growth'
    | 'discovery'
    | 'harmony'
    | 'disturbance'
    | 'caution'
    | 'provocation';
}

export const OCEAN_MEMORY_EVENTS: Record<OceanMemoryEventId, OceanMemoryEventSpec> = {
  voice_unlocked_resonance: {
    id: 'voice_unlocked_resonance',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'voice_growth',
  },
  voice_unlocked_cry: {
    id: 'voice_unlocked_cry',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'voice_growth',
  },
  ch1_stone_whispered: {
    id: 'ch1_stone_whispered',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'discovery',
  },
  ch1_stone_awakened: {
    id: 'ch1_stone_awakened',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
  ch1_stone_struck_by_cry: {
    id: 'ch1_stone_struck_by_cry',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'disturbance',
  },
  ch1_mildred_whispered: {
    id: 'ch1_mildred_whispered',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'caution',
  },
  ch1_mildred_connected: {
    id: 'ch1_mildred_connected',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
  ch1_mildred_startled: {
    id: 'ch1_mildred_startled',
    chapter: 1,
    scope: 'cooldown_limited',
    maxCount: 3,
    cooldownSec: 25,
    consequenceTag: 'disturbance',
  },
  ch1_squid_tracked_whisper: {
    id: 'ch1_squid_tracked_whisper',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'caution',
  },
  ch1_squid_distracted_resonance: {
    id: 'ch1_squid_distracted_resonance',
    chapter: 1,
    scope: 'cooldown_limited',
    maxCount: 4,
    cooldownSec: 20,
    consequenceTag: 'harmony',
  },
  ch1_squid_provoked_cry: {
    id: 'ch1_squid_provoked_cry',
    chapter: 1,
    scope: 'cooldown_limited',
    maxCount: 4,
    cooldownSec: 20,
    consequenceTag: 'provocation',
  },
  ch1_school_soothed_resonance: {
    id: 'ch1_school_soothed_resonance',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
  ch1_school_scattered_cry: {
    id: 'ch1_school_scattered_cry',
    chapter: 1,
    scope: 'cooldown_limited',
    maxCount: 3,
    cooldownSec: 20,
    consequenceTag: 'disturbance',
  },
  ch1_false_echo_detected: {
    id: 'ch1_false_echo_detected',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'discovery',
  },
  ch1_false_echo_ignored: {
    id: 'ch1_false_echo_ignored',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'caution',
  },
  ch1_false_echo_resolved: {
    id: 'ch1_false_echo_resolved',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
  ch1_mildred_mimicry_detected: {
    id: 'ch1_mildred_mimicry_detected',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'discovery',
  },
  ch1_mildred_mimicry_resolved: {
    id: 'ch1_mildred_mimicry_resolved',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
  ch1_silence_trace_found: {
    id: 'ch1_silence_trace_found',
    chapter: 1,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'discovery',
  },
  ch1_reef_distortion_witnessed: {
    id: 'ch1_reef_distortion_witnessed',
    chapter: 1,
    scope: 'cooldown_limited',
    maxCount: 2,
    cooldownSec: 30,
    consequenceTag: 'disturbance',
  },
  ch12_false_echo_detected: {
    id: 'ch12_false_echo_detected',
    chapter: 12,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'discovery',
  },
  ch12_false_echo_resolved: {
    id: 'ch12_false_echo_resolved',
    chapter: 12,
    scope: 'unique',
    maxCount: 1,
    cooldownSec: 0,
    consequenceTag: 'harmony',
  },
};

export const ALL_OCEAN_MEMORY_EVENT_IDS: readonly OceanMemoryEventId[] = Object.keys(
  OCEAN_MEMORY_EVENTS,
) as OceanMemoryEventId[];

export interface OceanMemoryEntry {
  count: number;
  firstAtSec: number;
  lastAtSec: number;
}

export interface OceanMemoryState {
  events: Partial<Record<OceanMemoryEventId, OceanMemoryEntry>>;
}

export interface OceanMemoryRecordResult {
  state: OceanMemoryState;
  recorded: boolean;
  reason: 'recorded' | 'already_unique' | 'max_reached' | 'cooldown';
}

export function createEmptyOceanMemory(): OceanMemoryState {
  return { events: {} };
}

function isValidEventId(id: string): id is OceanMemoryEventId {
  return Object.prototype.hasOwnProperty.call(OCEAN_MEMORY_EVENTS, id);
}

/** Safely sanitizes arbitrary/missing/corrupt saved memory payloads. */
export function sanitizeOceanMemory(raw: unknown): OceanMemoryState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyOceanMemory();
  }
  const source = (raw as { events?: unknown }).events;
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return createEmptyOceanMemory();
  }

  const events: Partial<Record<OceanMemoryEventId, OceanMemoryEntry>> = {};
  const obj = source as Record<string, unknown>;
  for (const key in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    if (!isValidEventId(key)) continue;
    const spec = OCEAN_MEMORY_EVENTS[key];
    const entry = obj[key];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const rawCount = Number((entry as { count?: unknown }).count);
    if (!Number.isFinite(rawCount) || rawCount <= 0) continue;
    const count = Math.min(spec.maxCount, Math.max(1, Math.floor(rawCount)));
    const rawFirst = Number((entry as { firstAtSec?: unknown }).firstAtSec);
    const rawLast = Number((entry as { lastAtSec?: unknown }).lastAtSec);
    const firstAtSec = Number.isFinite(rawFirst) && rawFirst >= 0 ? rawFirst : 0;
    const lastAtSec =
      Number.isFinite(rawLast) && rawLast >= firstAtSec ? rawLast : firstAtSec;
    events[key] = { count, firstAtSec, lastAtSec };
  }

  return { events };
}

/**
 * Pure, deterministic, anti-farm recorder.
 * Never mutates the input state.
 */
export function recordOceanMemoryEvent(
  state: OceanMemoryState | undefined,
  id: OceanMemoryEventId,
  nowSec: number,
): OceanMemoryRecordResult {
  const safeState = state ?? createEmptyOceanMemory();
  const safeNow = Number.isFinite(nowSec) && nowSec >= 0 ? nowSec : 0;
  const spec = OCEAN_MEMORY_EVENTS[id];
  const prev = safeState.events[id];

  if (prev) {
    if (spec.scope === 'unique') {
      return { state: safeState, recorded: false, reason: 'already_unique' };
    }
    if (prev.count >= spec.maxCount) {
      return { state: safeState, recorded: false, reason: 'max_reached' };
    }
    if (safeNow - prev.lastAtSec < spec.cooldownSec) {
      return { state: safeState, recorded: false, reason: 'cooldown' };
    }
    return {
      state: {
        events: {
          ...safeState.events,
          [id]: {
            count: prev.count + 1,
            firstAtSec: prev.firstAtSec,
            lastAtSec: safeNow,
          },
        },
      },
      recorded: true,
      reason: 'recorded',
    };
  }

  return {
    state: {
      events: {
        ...safeState.events,
        [id]: {
          count: 1,
          firstAtSec: safeNow,
          lastAtSec: safeNow,
        },
      },
    },
    recorded: true,
    reason: 'recorded',
  };
}

export function hasOceanMemoryEvent(
  state: OceanMemoryState | undefined,
  id: OceanMemoryEventId,
): boolean {
  return Boolean(state?.events?.[id] && state.events[id]!.count > 0);
}

export function getOceanMemoryEventCount(
  state: OceanMemoryState | undefined,
  id: OceanMemoryEventId,
): number {
  return state?.events?.[id]?.count ?? 0;
}

/** Deterministic union merge used when persisting campaign progress without losing history. */
export function mergeOceanMemory(
  existing: OceanMemoryState | undefined,
  incoming: OceanMemoryState | undefined,
): OceanMemoryState {
  const a = sanitizeOceanMemory(existing);
  const b = sanitizeOceanMemory(incoming);
  const merged: Partial<Record<OceanMemoryEventId, OceanMemoryEntry>> = { ...a.events };

  for (const id of ALL_OCEAN_MEMORY_EVENT_IDS) {
    const eb = b.events[id];
    if (!eb) continue;
    const ea = merged[id];
    if (!ea) {
      merged[id] = { ...eb };
    } else {
      const spec = OCEAN_MEMORY_EVENTS[id];
      merged[id] = {
        count: Math.min(spec.maxCount, Math.max(ea.count, eb.count)),
        firstAtSec: Math.min(ea.firstAtSec, eb.firstAtSec),
        lastAtSec: Math.max(ea.lastAtSec, eb.lastAtSec),
      };
    }
  }
  return { events: merged };
}

/**
 * Computes a deterministic summary of Chapter 1 reef impressions for NPC dialogue/UI
 * (NOT a karma meter — strictly discrete boolean flags).
 */
export interface Ch1ReefMemoryFlags {
  stoneWhispered: boolean;
  stoneAwakened: boolean;
  stoneStruckByCry: boolean;
  mildredConnected: boolean;
  mildredStartled: boolean;
  schoolSoothed: boolean;
  schoolScattered: boolean;
}

export function getCh1ReefMemoryFlags(
  state: OceanMemoryState | undefined,
): Ch1ReefMemoryFlags {
  return {
    stoneWhispered: hasOceanMemoryEvent(state, 'ch1_stone_whispered'),
    stoneAwakened: hasOceanMemoryEvent(state, 'ch1_stone_awakened'),
    stoneStruckByCry: hasOceanMemoryEvent(state, 'ch1_stone_struck_by_cry'),
    mildredConnected: hasOceanMemoryEvent(state, 'ch1_mildred_connected'),
    mildredStartled: hasOceanMemoryEvent(state, 'ch1_mildred_startled'),
    schoolSoothed: hasOceanMemoryEvent(state, 'ch1_school_soothed_resonance'),
    schoolScattered: hasOceanMemoryEvent(state, 'ch1_school_scattered_cry'),
  };
}

export interface SilenceMemoryFlags {
  falseEchoDetected: boolean;
  falseEchoIgnored: boolean;
  falseEchoResolved: boolean;
  mildredMimicryDetected: boolean;
  mildredMimicryResolved: boolean;
  silenceTraceFound: boolean;
  reefDistortionWitnessed: boolean;
  polarFalseEchoDetected: boolean;
  polarFalseEchoResolved: boolean;
}

export function getSilenceMemoryFlags(
  state: OceanMemoryState | undefined,
): SilenceMemoryFlags {
  return {
    falseEchoDetected: hasOceanMemoryEvent(state, 'ch1_false_echo_detected'),
    falseEchoIgnored: hasOceanMemoryEvent(state, 'ch1_false_echo_ignored'),
    falseEchoResolved: hasOceanMemoryEvent(state, 'ch1_false_echo_resolved'),
    mildredMimicryDetected: hasOceanMemoryEvent(state, 'ch1_mildred_mimicry_detected'),
    mildredMimicryResolved: hasOceanMemoryEvent(state, 'ch1_mildred_mimicry_resolved'),
    silenceTraceFound: hasOceanMemoryEvent(state, 'ch1_silence_trace_found'),
    reefDistortionWitnessed: hasOceanMemoryEvent(state, 'ch1_reef_distortion_witnessed'),
    polarFalseEchoDetected: hasOceanMemoryEvent(state, 'ch12_false_echo_detected'),
    polarFalseEchoResolved: hasOceanMemoryEvent(state, 'ch12_false_echo_resolved'),
  };
}

