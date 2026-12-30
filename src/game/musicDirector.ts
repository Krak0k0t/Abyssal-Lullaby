import type { ChapterId } from './campaign';
import type { OpeningBeatId } from './openingSequence';
import {
  getMusicTrackById,
  MUSIC_TRANSITION_PROFILES,
  type MusicTrackId,
  type MusicTransitionProfile,
} from './musicPlaylist';

export type MusicStateId =
  | 'MENU'
  | 'EXPLORATION'
  | 'DEEP_ABYSS'
  | 'SILENCE_PRESENCE'
  | 'TURQUOISE_HEART'
  | 'RETURN'
  | 'REUNION'
  | 'FROZEN_OCEAN'
  | 'HUNT'
  | 'FINAL_RECONCILIATION'
  | 'FINAL_SACRIFICE'
  | 'EPILOGUE';

export interface MusicDirectorContext {
  screenState: 'title' | 'playing' | 'paused' | 'gameover';
  outcome: 'victory' | 'defeat' | null;
  chapter: ChapterId;
  roomId: string;
  playerZ: number;
  squidAlert: 'calm' | 'telegraph' | 'dash';
  openingBeat: OpeningBeatId;
  openingHush01: number;
  ch1AnomalyPulseActive: boolean;
  ch1CreviceHookActive: boolean;
  ch6HeartAwakened: boolean;
  ch10HatchlingJustBorn: boolean;
  ch14BeaconLit: boolean;
  endingChoiceOpen: boolean;
  chosenEnding: 'harmony' | 'beacon' | null;
  silencePresenceState?: 'dormant' | 'observing' | 'echoing' | 'distorting' | 'withdrawing';
  silenceIntensity01?: number;
}

export interface MusicDirectorDecision {
  state: MusicStateId;
  trackId: MusicTrackId;
  priority: number;
  transitionProfile: MusicTransitionProfile;
  fadeOutSec: number;
  fadeInSec: number;
  resumeSavedPosition: boolean;
  /** Subtle duck multiplier (0..1) giving brief room for Call [E] echo / Silence pauses */
  callSpaceDuck01: number;
}

export interface MusicDirectorRuntimeState {
  huntHoldTimerSec: number;
  prevState: MusicStateId;
  lastTrackId: MusicTrackId;
  lastSilenceTriggeredAtSec: number;
  ch6ClimaxTriggered: boolean;
  ch10ReunionTriggered: boolean;
  ch1EggLossTriggered: boolean;
}

export function createMusicDirectorRuntimeState(): MusicDirectorRuntimeState {
  return {
    huntHoldTimerSec: 0,
    prevState: 'MENU',
    lastTrackId: 'lullaby_menu',
    lastSilenceTriggeredAtSec: -999,
    ch6ClimaxTriggered: false,
    ch10ReunionTriggered: false,
    ch1EggLossTriggered: false,
  };
}

export const HUNT_EXIT_HOLD_SEC = 3.2;
export const SILENCE_RETRIGGER_COOLDOWN_SEC = 28.0;

function makeDecision(
  state: MusicStateId,
  trackId: MusicTrackId,
  priority: number,
  profileOverride?: MusicTransitionProfile,
): MusicDirectorDecision {
  const track = getMusicTrackById(trackId);
  const profile = profileOverride ?? track.transitionProfile;
  const spec = MUSIC_TRANSITION_PROFILES[profile];
  return {
    state,
    trackId,
    priority,
    transitionProfile: profile,
    fadeOutSec: spec.fadeOutSec,
    fadeInSec: spec.fadeInSec,
    resumeSavedPosition: spec.resumeSavedPosition,
    callSpaceDuck01: 0,
  };
}

/**
 * Pure, deterministic narrative music director (Phase 2 & 3).
 * Resolves exactly one target MusicStateId and MusicTrackId strictly by priority:
 *   1. Finale / Ending / Epilogue
 *   2. Key Story Events (egg loss, Turquoise Heart awakening, hatchling reunion)
 *   3. Dosed Silence Manifestation
 *   4. Predator Hunt / Danger
 *   5. Special Zone / Preparation
 *   6. Chapter / Room Exploration
 *   7. Menu / Title
 */
export function resolveDynamicMusic(
  ctx: MusicDirectorContext,
  runtime: MusicDirectorRuntimeState,
  dt: number,
  nowSec: number,
): MusicDirectorDecision {
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;

  // Priority 7 — Menu / Title screen
  if (ctx.screenState === 'title') {
    runtime.huntHoldTimerSec = 0;
    const dec = makeDecision('MENU', 'lullaby_menu', 7, 'menu');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  // Priority 1 — Branching endings & epilogues (strictly non-overlapping!)
  if (ctx.chosenEnding === 'harmony') {
    const state: MusicStateId = ctx.outcome === 'victory' ? 'EPILOGUE' : 'FINAL_RECONCILIATION';
    const dec = makeDecision(state, 'song_reconciliation', 1, 'finale');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }
  if (ctx.chosenEnding === 'beacon') {
    const state: MusicStateId = ctx.outcome === 'victory' ? 'EPILOGUE' : 'FINAL_SACRIFICE';
    const dec = makeDecision(state, 'eternal_living_sacrifice', 1, 'finale');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  // Maintain short hunt hysteresis so stealth peeks don't thrash tracks
  if (ctx.squidAlert === 'telegraph' || ctx.squidAlert === 'dash') {
    runtime.huntHoldTimerSec = HUNT_EXIT_HOLD_SEC;
  } else if (runtime.huntHoldTimerSec > 0) {
    runtime.huntHoldTimerSec = Math.max(0, runtime.huntHoldTimerSec - safeDt);
  }

  // Priority 2 — Key one-shot story events
  if (ctx.chapter === 1 && ctx.openingBeat === 'egg_loss') {
    runtime.ch1EggLossTriggered = true;
    const dec = makeDecision('EXPLORATION', 'lullaby_swallows_child', 2, 'story_swell');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.chapter === 6 && ctx.ch6HeartAwakened) {
    runtime.ch6ClimaxTriggered = true;
    const dec = makeDecision('TURQUOISE_HEART', 'turquoise_heart_luminous', 2, 'story_swell');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.ch10HatchlingJustBorn && (ctx.chapter === 10 || ctx.chapter === 11)) {
    runtime.ch10ReunionTriggered = true;
    const dec = makeDecision('REUNION', 'return_reunion', 2, 'story_swell');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  // Priority 3 — Strong Silence manifestations (dosed, never constant loop)
  if (
    ctx.chapter === 1 &&
    (ctx.openingBeat === 'anomaly_hush' || ctx.ch1CreviceHookActive)
  ) {
    runtime.lastSilenceTriggeredAtSec = nowSec;
    const dec = makeDecision('SILENCE_PRESENCE', 'silence_the_silence', 3, 'silence');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.chapter === 1 && ctx.ch1AnomalyPulseActive) {
    const canRetrigger =
      runtime.lastTrackId === 'silence_mimicry' ||
      nowSec - runtime.lastSilenceTriggeredAtSec >= SILENCE_RETRIGGER_COOLDOWN_SEC;
    if (canRetrigger) {
      if (runtime.lastTrackId !== 'silence_mimicry') {
        runtime.lastSilenceTriggeredAtSec = nowSec;
      }
      const dec = makeDecision('SILENCE_PRESENCE', 'silence_mimicry', 3, 'silence');
      runtime.prevState = dec.state;
      runtime.lastTrackId = dec.trackId;
      return dec;
    }
  }

  // Subtle dosed Silence intrusion in Ch3 whisper corridor (when calm)
  if (
    ctx.chapter === 3 &&
    ctx.roomId === 'ch3_whisper_corridor' &&
    ctx.squidAlert === 'calm' &&
    runtime.huntHoldTimerSec <= 0
  ) {
    const inActiveWindow = runtime.lastTrackId === 'silence_mimicry';
    const cooldownReady = nowSec - runtime.lastSilenceTriggeredAtSec >= SILENCE_RETRIGGER_COOLDOWN_SEC;
    if (inActiveWindow || cooldownReady) {
      if (!inActiveWindow) runtime.lastSilenceTriggeredAtSec = nowSec;
      const dec = makeDecision('SILENCE_PRESENCE', 'silence_mimicry', 3, 'silence');
      runtime.prevState = dec.state;
      runtime.lastTrackId = dec.trackId;
      return dec;
    }
  }

  // Subtle dosed Silence mimicry cue in Ch12 polar rift when actively distorting (never on every Call)
  if (
    ctx.chapter === 12 &&
    ctx.silencePresenceState === 'distorting' &&
    ctx.squidAlert === 'calm' &&
    runtime.huntHoldTimerSec <= 0
  ) {
    const inActiveWindow = runtime.lastTrackId === 'silence_the_silence';
    const cooldownReady = nowSec - runtime.lastSilenceTriggeredAtSec >= SILENCE_RETRIGGER_COOLDOWN_SEC;
    if (inActiveWindow || cooldownReady) {
      if (!inActiveWindow) runtime.lastSilenceTriggeredAtSec = nowSec;
      const dec = makeDecision('SILENCE_PRESENCE', 'silence_the_silence', 3, 'silence');
      runtime.prevState = dec.state;
      runtime.lastTrackId = dec.trackId;
      return dec;
    }
  }

  // Priority 4 — Predator Hunt / Danger
  if (runtime.huntHoldTimerSec > 0) {
    const huntTrack: MusicTrackId =
      ctx.chapter === 12
        ? 'frozen_deep_ice_cap'
        : ctx.chapter === 5 || ctx.chapter === 6 || ctx.chapter === 9 || ctx.chapter === 15
          ? 'hunter_ancient_cephalopod'
          : 'hunter_krakens_intel';
    const dec = makeDecision('HUNT', huntTrack, 4, 'danger');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  const exitProfile: MusicTransitionProfile =
    runtime.prevState === 'HUNT' ? 'danger_exit' : 'exploration';

  // Priority 5 — Special zones & ending preparation (before player picks branch)
  if (ctx.chapter === 15 && (ctx.endingChoiceOpen || ctx.roomId === 'ch15_heart_altar' || ctx.playerZ <= -56)) {
    const dec = makeDecision('FINAL_RECONCILIATION', 'song_one_ocean_prep', 5, 'story_swell');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.chapter === 14 && (ctx.ch14BeaconLit || ctx.roomId === 'ch14_lighthouse_crown')) {
    const dec = makeDecision('FINAL_SACRIFICE', 'eternal_for_sacrifice', 5, 'story_swell');
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.chapter === 6) {
    const dec = makeDecision('TURQUOISE_HEART', 'turquoise_heart', 5, exitProfile);
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  if (ctx.chapter === 12) {
    const dec = makeDecision('FROZEN_OCEAN', 'frozen_deep_ice_cap', 5, exitProfile);
    runtime.prevState = dec.state;
    runtime.lastTrackId = dec.trackId;
    return dec;
  }

  // Priority 6 — Chapter & room biome exploration
  let nextState: MusicStateId = 'EXPLORATION';
  let nextTrack: MusicTrackId = 'silent_reef_sanctuary';

  if (ctx.chapter === 1) {
    nextState = 'EXPLORATION';
    nextTrack = 'silent_reef_sanctuary';
  } else if (ctx.chapter === 2) {
    if (ctx.roomId === 'ch2_liner_hull' || ctx.playerZ > -22) {
      nextState = 'EXPLORATION';
      nextTrack = 'silent_reef_alt';
    } else {
      nextState = 'DEEP_ABYSS';
      nextTrack = 'abyss_leeren';
    }
  } else if (ctx.chapter === 3 || ctx.chapter === 4 || ctx.chapter === 5) {
    nextState = 'DEEP_ABYSS';
    nextTrack =
      ctx.roomId === 'ch4_ribcage_hall'
        ? 'abyss_leeren'
        : 'abyss_dunkelheit';
  } else if (ctx.chapter >= 7 && ctx.chapter <= 10) {
    nextState = 'RETURN';
    nextTrack = 'return_sirens_lullaby';
  } else if (ctx.chapter === 11 || ctx.chapter === 13 || ctx.chapter === 14) {
    nextState = 'FROZEN_OCEAN';
    nextTrack = 'frozen_beneath_sheets';
  } else if (ctx.chapter === 15) {
    // Ordinary temple nave exploration stays solemn and empty — does NOT spoil finale track
    nextState = 'DEEP_ABYSS';
    nextTrack = 'abyss_leeren';
  }

  const dec = makeDecision(nextState, nextTrack, 6, exitProfile);
  runtime.prevState = dec.state;
  runtime.lastTrackId = dec.trackId;
  return dec;
}

/**
 * Computes brief subtle ducking space for Call [E] echoes so voice & world answer
 * remain clear without stopping or restarting the music track.
 * Accepts optional SongVoiceId ('whisper' | 'resonance' | 'cry') so each voice
 * shapes its own acoustic pocket.
 */
export function computeCallMusicDuck01(
  callWaveActive: number,
  echoTimer: number,
  voice: 'whisper' | 'resonance' | 'cry' = 'resonance',
): number {
  const wave = Number.isFinite(callWaveActive) && callWaveActive > 0 ? Math.min(1, callWaveActive) : 0;
  const echo = Number.isFinite(echoTimer) && echoTimer > 0 ? Math.min(1, echoTimer / 2.2) : 0;
  const peak = voice === 'whisper' ? 0.14 : voice === 'cry' ? 0.25 : 0.22;
  return Math.max(wave * peak, echo * (peak * 0.62));
}

/**
 * Computes gentle continuous acoustic thinning (0..0.38) while The Silence is
 * observing, echoing, or distorting — never restarts tracks, never mutes music,
 * and smoothly returns to 0 as Silence withdraws.
 */
export function computeSilenceAtmosphere01(
  state: 'dormant' | 'observing' | 'echoing' | 'distorting' | 'withdrawing' | undefined,
  intensity01: number | undefined,
): number {
  if (!state || state === 'dormant') return 0;
  const safeInt = Number.isFinite(intensity01) ? Math.max(0, Math.min(1, intensity01!)) : 0;
  if (state === 'withdrawing') return safeInt * 0.1;
  if (state === 'observing') return Math.min(0.16, 0.08 + safeInt * 0.1);
  if (state === 'echoing') return Math.min(0.24, 0.12 + safeInt * 0.15);
  // distorting
  return Math.min(0.36, 0.18 + safeInt * 0.2);
}
