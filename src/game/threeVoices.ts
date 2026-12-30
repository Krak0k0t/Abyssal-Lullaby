import {
  hasOceanMemoryEvent,
  type OceanMemoryState,
} from './oceanMemory';

export type SongVoiceId = 'whisper' | 'resonance' | 'cry';

export const SONG_VOICE_ORDER: readonly SongVoiceId[] = [
  'whisper',
  'resonance',
  'cry',
];

export interface SongVoiceSpec {
  id: SongVoiceId;
  radiusMeters: number;
  predatorAlertMult: number;
  particleCount: number;
  ringColorHex: string;
  ringScaleStart: number;
  ringScaleSpeed: number;
  waveDurationSec: number;
  cooldownMult: number;
  musicDuckPeak01: number;
  musicTensionDelta01: number;
  symbol: string;
}

export const SONG_VOICES: Record<SongVoiceId, SongVoiceSpec> = {
  whisper: {
    id: 'whisper',
    radiusMeters: 12,
    predatorAlertMult: 0.22,
    particleCount: 6,
    ringColorHex: '#92e8f5',
    ringScaleStart: 0.4,
    ringScaleSpeed: 0.52,
    waveDurationSec: 2.1,
    cooldownMult: 0.65,
    musicDuckPeak01: 0.14,
    musicTensionDelta01: 0.0,
    symbol: '◦',
  },
  resonance: {
    id: 'resonance',
    radiusMeters: 22,
    predatorAlertMult: 0.72,
    particleCount: 16,
    ringColorHex: '#26e8d4',
    ringScaleStart: 0.6,
    ringScaleSpeed: 1.0,
    waveDurationSec: 2.8,
    cooldownMult: 1.0,
    musicDuckPeak01: 0.22,
    musicTensionDelta01: 0.15,
    symbol: '◎',
  },
  cry: {
    id: 'cry',
    radiusMeters: 38,
    predatorAlertMult: 2.1,
    particleCount: 28,
    ringColorHex: '#ff9c5a',
    ringScaleStart: 0.85,
    ringScaleSpeed: 1.55,
    waveDurationSec: 3.3,
    cooldownMult: 1.35,
    musicDuckPeak01: 0.3,
    musicTensionDelta01: 0.48,
    symbol: '◈',
  },
};

export const CH1_CRY_UNLOCK_Z = -40;
export const VOICE_WHEEL_HOLD_MS = 320;

export function isValidSongVoiceId(v: unknown): v is SongVoiceId {
  return v === 'whisper' || v === 'resonance' || v === 'cry';
}

/**
 * Computes unlocked voices deterministically from progression and Ocean Memory.
 * Whisper is always unlocked from the very start.
 * Legacy saves at chapter >= 2 automatically receive all three voices so they never
 * repeat Chapter 1 onboarding.
 */
export function sanitizeUnlockedVoices(
  raw: unknown,
  highestChapter: number,
  oceanMemory?: OceanMemoryState,
): SongVoiceId[] {
  const set = new Set<SongVoiceId>(['whisper']);
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 1) {
      if (isValidSongVoiceId(raw[i])) {
        set.add(raw[i]);
      }
    }
  }
  if (highestChapter >= 2) {
    set.add('resonance');
    set.add('cry');
  }
  if (hasOceanMemoryEvent(oceanMemory, 'voice_unlocked_resonance')) {
    set.add('resonance');
  }
  if (hasOceanMemoryEvent(oceanMemory, 'voice_unlocked_cry')) {
    set.add('cry');
  }
  return SONG_VOICE_ORDER.filter((id) => set.has(id));
}

export function sanitizeActiveVoice(
  raw: unknown,
  unlockedVoices: readonly SongVoiceId[],
): SongVoiceId {
  const safeUnlocked = unlockedVoices.length > 0 ? unlockedVoices : (['whisper'] as const);
  if (isValidSongVoiceId(raw) && safeUnlocked.includes(raw)) {
    return raw;
  }
  // Prefer resonance for legacy Ch2+ saves when no explicit voice was persisted
  if (safeUnlocked.includes('resonance')) {
    return 'resonance';
  }
  return safeUnlocked[0];
}

export function cycleSongVoice(
  current: SongVoiceId,
  delta: number,
  unlockedVoices: readonly SongVoiceId[],
): SongVoiceId {
  const list = unlockedVoices.length > 0 ? unlockedVoices : (['whisper'] as const);
  if (list.length === 1) return list[0];
  const step = Math.trunc(delta);
  if (step === 0) return list.includes(current) ? current : list[0];
  const curIdx = Math.max(0, list.indexOf(current));
  const nextIdx = ((curIdx + step) % list.length + list.length) % list.length;
  return list[nextIdx];
}

/**
 * Single unified cooldown duration calculation shared by triggerCall, triggerEchoScan,
 * and UI readiness indicators.
 */
export function resolveVoiceCooldownSec(
  baseCooldownSec: number,
  voice: SongVoiceId,
  isAscentPhase: boolean,
): number {
  const safeBase = Number.isFinite(baseCooldownSec) && baseCooldownSec > 0 ? baseCooldownSec : 2.5;
  // In ASCENT (15s defensive Call), keep the strict minimum 15s cap so no voice bypasses it!
  if (isAscentPhase) {
    return Math.max(safeBase, safeBase * SONG_VOICES[voice].cooldownMult);
  }
  return Math.max(1.2, Math.round(safeBase * SONG_VOICES[voice].cooldownMult * 10) / 10);
}

/**
 * Pure organic unlock check for Chapter 1 progression.
 * - Resonance unlocks on first Whisper discovery (stone, Mildred, or first echo reply).
 * - Cry unlocks when entering the deeper predator patrol corridor (z <= -40) or Ch >= 2.
 */
export function evaluateOrganicVoiceUnlocks(params: {
  chapter: number;
  playerZ: number;
  currentUnlocked: readonly SongVoiceId[];
  firstEchoDone: boolean;
  stoneWhispered: boolean;
  mildredWhispered: boolean;
  silenceEncountered?: boolean;
}): SongVoiceId[] {
  const next: SongVoiceId[] = [];
  const has = (id: SongVoiceId) => params.currentUnlocked.includes(id);

  if (
    !has('resonance') &&
    (params.chapter >= 2 ||
      params.firstEchoDone ||
      params.stoneWhispered ||
      params.mildredWhispered)
  ) {
    next.push('resonance');
  }

  if (
    !has('cry') &&
    (params.chapter >= 2 ||
      Boolean(params.silenceEncountered) ||
      (params.chapter === 1 && params.playerZ <= CH1_CRY_UNLOCK_Z))
  ) {
    next.push('cry');
  }

  return next;
}
