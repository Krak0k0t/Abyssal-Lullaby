import type { GamePhase } from './campaign';
import type { SongVoiceId } from './threeVoices';
import {
  buildShuffledTrackOrder,
  clampTrackIndex,
  computeEffectiveMusicVolume,
  getMusicTrackById,
  getMusicTrackIndexById,
  getTrackUrl,
  MUSIC_TRACKS,
  type MusicTrackId,
  stepShuffledCursor,
  SUBDUED_DEFAULT_MUSIC_VOLUME,
} from './musicPlaylist';

export type MusicContext =
  | 'menu'
  | 'ch1'
  | 'ch2'
  | 'ch3'
  | 'ch4'
  | 'ch5'
  | 'ch6'
  | 'ch7'
  | 'ch8'
  | 'ch9'
  | 'ch10';

const HERO_PLAYFUL_NOTES: readonly number[] = [523.25, 659.25, 783.99, 1046.5];
const PEARL_PICKUP_NOTES: readonly number[] = [587.33, 880, 1174.66];
const LULLABY_MOTIF_NOTES: readonly number[] = [392.0, 493.88, 587.33, 523.25, 493.88, 392.0];
const ASCENT_STUN_FREQS: readonly number[] = [340, 510, 680];
const HATCHLING_CELEBRATION_NOTES: readonly number[] = [
  523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51,
];

interface MusicDeckState {
  el: HTMLAudioElement;
  trackId: MusicTrackId | null;
  gain01: number;
  targetGain01: number;
  fadeSpeedPerSec: number;
  loopEnabled: boolean;
}

export class UnderwaterAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private paused = false;
  private musicVolume = SUBDUED_DEFAULT_MUSIC_VOLUME;
  private sfxVolume = 0.85;
  private ambientHush01 = 0;
  private callSpaceDuck01 = 0;
  private silenceAtmosphere01 = 0;
  private lastHeartbeatMs = 0;

  // Dual-deck A/B dynamic crossfade music engine (lazy loading, never preloads all 20)
  private decks: [MusicDeckState, MusicDeckState] | null = null;
  private activeDeckIdx: 0 | 1 = 0;
  private savedPositions = new Map<MusicTrackId, number>();
  private failedTrackIds = new Set<MusicTrackId>();
  private manualOverrideActive = false;
  private activeTrackId: MusicTrackId = 'lullaby_menu';

  private playOrder: number[] = buildShuffledTrackOrder(MUSIC_TRACKS.length);
  private playCursor = 0;
  private trackIndex = Math.max(0, getMusicTrackIndexById('lullaby_menu'));
  private musicWanted = true;
  private musicPlaying = false;
  private autoplayUnlockBound = false;
  private onMusicChange: (() => void) | null = null;
  private disposed = false;

  constructor(onMusicChange?: () => void) {
    this.onMusicChange = onMusicChange ?? null;
    this.playCursor = Math.max(0, this.playOrder.indexOf(this.trackIndex));
    this.initMusicDecks();
  }

  public setMusicChangeListener(cb: (() => void) | null): void {
    this.onMusicChange = cb;
  }

  private createDeck(deckIndex: 0 | 1): MusicDeckState {
    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.crossOrigin = 'anonymous';
    el.volume = 0;

    const deck: MusicDeckState = {
      el,
      trackId: null,
      gain01: 0,
      targetGain01: 0,
      fadeSpeedPerSec: 1.0,
      loopEnabled: true,
    };

    el.addEventListener('ended', () => {
      if (this.disposed) return;
      if (deckIndex !== this.activeDeckIdx) return;
      if (this.manualOverrideActive && !deck.loopEnabled) {
        this.advanceCarousel(1, true);
        return;
      }
      if (!deck.loopEnabled) {
        // Non-looping ending tracks stay gracefully settled at the end
        this.musicPlaying = false;
        this.onMusicChange?.();
      }
    });

    el.addEventListener('play', () => {
      if (this.disposed || deckIndex !== this.activeDeckIdx) return;
      this.musicPlaying = true;
      this.onMusicChange?.();
    });

    el.addEventListener('pause', () => {
      if (this.disposed || deckIndex !== this.activeDeckIdx) return;
      if (!el.ended && deck.targetGain01 > 0) {
        this.musicPlaying = false;
        this.onMusicChange?.();
      }
    });

    el.addEventListener('error', () => {
      if (this.disposed) return;
      const failedId = deck.trackId;
      if (!failedId) return;
      if (this.failedTrackIds.has(failedId)) return;
      this.failedTrackIds.add(failedId);
      const fallbackId = this.resolvePlayableTrackId(getMusicTrackById(failedId).fallbackTrack);
      console.warn(
        `[Music] Failed to load/decode track "${failedId}"; falling back to "${fallbackId ?? 'none'}".`,
      );
      if (deckIndex === this.activeDeckIdx && fallbackId && fallbackId !== failedId) {
        this.startTrackOnDeck(fallbackId, 1.5, 1.8, false, true);
      } else if (deckIndex === this.activeDeckIdx) {
        this.musicPlaying = false;
        this.onMusicChange?.();
      }
    });

    return deck;
  }

  private initMusicDecks(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (this.decks) return;

    this.decks = [this.createDeck(0), this.createDeck(1)];
    const initial = getMusicTrackById(this.activeTrackId);
    const active = this.decks[0];
    active.trackId = initial.id;
    active.loopEnabled = initial.loopEnabled;
    active.gain01 = 1;
    active.targetGain01 = 1;
    active.el.preload = 'metadata';
    active.el.loop = initial.loopEnabled;
    active.el.src = getTrackUrl(initial.file);
    this.syncMusicElementVolumes();

    this.installAutoplayUnlock();
    window.setTimeout(() => {
      if (!this.disposed && this.musicWanted) {
        this.attemptDeckPlayback(this.decks?.[this.activeDeckIdx] ?? null, true);
      }
    }, 320);
  }

  private installAutoplayUnlock(): void {
    if (this.autoplayUnlockBound || typeof window === 'undefined') return;
    this.autoplayUnlockBound = true;

    const handleFirstGesture = () => {
      if (this.disposed) return;
      this.unlock();
      const active = this.getActiveDeck();
      if (this.musicWanted && active && active.el.paused) {
        this.attemptDeckPlayback(active, true);
      }
      if (!active || !active.el.paused || !this.musicWanted) {
        cleanup();
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      window.removeEventListener('touchstart', handleFirstGesture, true);
    };

    window.addEventListener('pointerdown', handleFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', handleFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', handleFirstGesture, {
      capture: true,
      passive: true,
    });
  }

  private getActiveDeck(): MusicDeckState | null {
    return this.decks ? this.decks[this.activeDeckIdx] : null;
  }

  private getInactiveDeck(): MusicDeckState | null {
    return this.decks ? this.decks[this.activeDeckIdx === 0 ? 1 : 0] : null;
  }

  private getGlobalMusicGain(): number {
    const base = computeEffectiveMusicVolume(this.musicVolume, this.muted, this.paused);
    if (base <= 0) return 0;
    const hushMul = 1 - Math.max(0, Math.min(1, this.ambientHush01)) * 0.82;
    const callMul = 1 - Math.max(0, Math.min(1, this.callSpaceDuck01)) * 0.45;
    const silenceMul = 1 - Math.max(0, Math.min(0.36, this.silenceAtmosphere01)) * 0.62;
    return base * hushMul * callMul * silenceMul;
  }

  private syncMusicElementVolumes(): void {
    if (!this.decks) return;
    const globalGain = this.getGlobalMusicGain();
    for (let i = 0; i < 2; i++) {
      const deck = this.decks[i];
      const clampedDeckGain = Number.isFinite(deck.gain01)
        ? Math.max(0, Math.min(1, deck.gain01))
        : 0;
      deck.el.volume = Math.max(0, Math.min(1, globalGain * clampedDeckGain));
    }
  }

  public setAmbientHush01(hush01: number): void {
    const clamped = Number.isFinite(hush01) ? Math.max(0, Math.min(1, hush01)) : 0;
    if (Math.abs(clamped - this.ambientHush01) < 0.005 && (clamped !== 0 || this.ambientHush01 === 0)) {
      return;
    }
    this.ambientHush01 = clamped;
    this.syncMusicElementVolumes();
  }

  public setCallSpaceDuck01(duck01: number): void {
    const clamped = Number.isFinite(duck01) ? Math.max(0, Math.min(1, duck01)) : 0;
    if (
      Math.abs(clamped - this.callSpaceDuck01) < 0.005 &&
      (clamped !== 0 || this.callSpaceDuck01 === 0)
    ) {
      return;
    }
    this.callSpaceDuck01 = clamped;
    this.syncMusicElementVolumes();
  }

  /** Subtle acoustic air thinning when Silence observes/echoes/distorts; never restarts music. */
  public setSilenceAtmosphere01(atmo01: number): void {
    const clamped = Number.isFinite(atmo01) ? Math.max(0, Math.min(0.36, atmo01)) : 0;
    if (
      Math.abs(clamped - this.silenceAtmosphere01) < 0.005 &&
      (clamped !== 0 || this.silenceAtmosphere01 === 0)
    ) {
      return;
    }
    this.silenceAtmosphere01 = clamped;
    this.syncMusicElementVolumes();
  }

  private resolvePlayableTrackId(requestedId: MusicTrackId): MusicTrackId | null {
    const visited = new Set<MusicTrackId>();
    let candidate: MusicTrackId | undefined = requestedId;
    while (candidate && !visited.has(candidate)) {
      visited.add(candidate);
      if (!this.failedTrackIds.has(candidate)) {
        return candidate;
      }
      candidate = getMusicTrackById(candidate).fallbackTrack;
    }
    for (let i = 0; i < MUSIC_TRACKS.length; i++) {
      if (!this.failedTrackIds.has(MUSIC_TRACKS[i].id)) {
        return MUSIC_TRACKS[i].id;
      }
    }
    return null;
  }

  private saveDeckPosition(deck: MusicDeckState): void {
    if (!deck.trackId) return;
    const t = deck.el.currentTime;
    if (Number.isFinite(t) && t > 1.5 && (!Number.isFinite(deck.el.duration) || t < deck.el.duration - 2)) {
      this.savedPositions.set(deck.trackId, t);
    }
  }

  private attemptDeckPlayback(deck: MusicDeckState | null, isActive: boolean): void {
    if (!deck || !this.musicWanted || this.disposed) return;
    this.syncMusicElementVolumes();
    try {
      const res = deck.el.play();
      if (res && typeof res.then === 'function') {
        res
          .then(() => {
            if (!this.disposed && isActive) {
              this.musicPlaying = true;
              this.onMusicChange?.();
            }
          })
          .catch(() => {
            // Browser autoplay policy blocked unmuted playback until first user gesture
            if (!this.disposed && isActive) {
              this.musicPlaying = false;
              this.onMusicChange?.();
            }
          });
      }
    } catch {
      if (isActive) this.musicPlaying = false;
    }
  }

  private startTrackOnDeck(
    trackId: MusicTrackId,
    fadeOutSec: number,
    fadeInSec: number,
    resumeSavedPosition: boolean,
    forceSwap: boolean,
  ): void {
    const resolvedId = this.resolvePlayableTrackId(trackId);
    if (!resolvedId) return;

    const meta = getMusicTrackById(resolvedId);
    const nextIndex = Math.max(0, getMusicTrackIndexById(resolvedId));

    // Update logical state even in headless/node environments
    if (!forceSwap && this.activeTrackId === resolvedId) {
      return;
    }

    const prevDeck = this.getActiveDeck();
    const nextDeckIdx: 0 | 1 = this.activeDeckIdx === 0 ? 1 : 0;
    const nextDeck = this.decks ? this.decks[nextDeckIdx] : null;

    this.activeTrackId = resolvedId;
    this.trackIndex = nextIndex;
    const foundCursor = this.playOrder.indexOf(nextIndex);
    if (foundCursor >= 0) this.playCursor = foundCursor;

    if (!prevDeck || !nextDeck) {
      this.onMusicChange?.();
      return;
    }

    // Fade out outgoing deck and save its position for seamless return later
    const safeFadeOut = Number.isFinite(fadeOutSec) && fadeOutSec > 0.05 ? fadeOutSec : 0.05;
    const safeFadeIn = Number.isFinite(fadeInSec) && fadeInSec > 0.05 ? fadeInSec : 0.05;
    this.saveDeckPosition(prevDeck);
    prevDeck.targetGain01 = 0;
    prevDeck.fadeSpeedPerSec = 1 / safeFadeOut;

    // Prepare incoming deck
    const targetUrl = getTrackUrl(meta.file);
    nextDeck.trackId = resolvedId;
    nextDeck.loopEnabled = meta.loopEnabled;
    nextDeck.el.loop = meta.loopEnabled;
    nextDeck.el.preload = 'auto';
    if (!nextDeck.el.src.endsWith(targetUrl)) {
      nextDeck.el.src = targetUrl;
    }
    const savedTime = resumeSavedPosition ? this.savedPositions.get(resolvedId) ?? 0 : 0;
    const applyStartTime = () => {
      try {
        nextDeck.el.currentTime = savedTime;
      } catch {
        // Metadata may still be loading; loadedmetadata listener below handles it
      }
    };
    if (savedTime > 0 && nextDeck.el.readyState < 1) {
      const onMeta = () => {
        nextDeck.el.removeEventListener('loadedmetadata', onMeta);
        if (nextDeck.trackId === resolvedId) {
          applyStartTime();
        }
      };
      nextDeck.el.addEventListener('loadedmetadata', onMeta);
    } else {
      applyStartTime();
    }

    nextDeck.gain01 = 0;
    nextDeck.targetGain01 = 1;
    nextDeck.fadeSpeedPerSec = 1 / safeFadeIn;
    this.activeDeckIdx = nextDeckIdx;
    this.syncMusicElementVolumes();

    if (this.musicWanted) {
      this.attemptDeckPlayback(nextDeck, true);
    }
    this.onMusicChange?.();
  }

  /**
   * Called by the dynamic MusicDirector. Ignores requests if the player manually
   * chose a track from the playlist until clearManualMusicOverride() is called.
   * Never restarts a track that is already active.
   */
  public requestDynamicTrack(
    trackId: MusicTrackId,
    fadeOutSec = 2.8,
    fadeInSec = 3.0,
    resumeSavedPosition = true,
  ): void {
    if (this.manualOverrideActive || this.disposed) return;
    if (this.activeTrackId === trackId) return;
    this.startTrackOnDeck(trackId, fadeOutSec, fadeInSec, resumeSavedPosition, false);
  }

  /** Advances dual-deck crossfades. Safe against NaN/negative dt; zero allocations. */
  public stepMusic(dt: number): void {
    if (!this.decks || this.disposed) return;
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;
    if (safeDt <= 0) return;

    let changed = false;
    for (let i = 0; i < 2; i++) {
      const deck = this.decks[i];
      if (deck.gain01 === deck.targetGain01) continue;
      changed = true;
      const step = deck.fadeSpeedPerSec * safeDt;
      if (deck.gain01 < deck.targetGain01) {
        deck.gain01 = Math.min(deck.targetGain01, deck.gain01 + step);
      } else {
        deck.gain01 = Math.max(deck.targetGain01, deck.gain01 - step);
        if (deck.gain01 <= 0.0005 && deck.targetGain01 === 0) {
          deck.gain01 = 0;
          if (!deck.el.paused) {
            this.saveDeckPosition(deck);
            try {
              deck.el.pause();
            } catch {
              // ignore pause race errors
            }
          }
        }
      }
    }
    if (changed) {
      this.syncMusicElementVolumes();
    }
  }

  public clearManualMusicOverride(): void {
    this.manualOverrideActive = false;
  }

  public isManualMusicOverrideActive(): boolean {
    return this.manualOverrideActive;
  }

  public getActiveTrackId(): MusicTrackId {
    return this.activeTrackId;
  }

  public getFailedTrackIds(): string[] {
    return Array.from(this.failedTrackIds);
  }

  private advanceCarousel(delta: number, autoPlay: boolean): void {
    const stepped = stepShuffledCursor(this.playOrder, this.playCursor, delta);
    this.playOrder = stepped.order;
    this.playCursor = stepped.cursor;
    const nextMeta = MUSIC_TRACKS[stepped.trackIndex];
    if (!nextMeta) return;
    if (autoPlay) this.musicWanted = true;
    this.startTrackOnDeck(nextMeta.id, 1.4, 1.6, false, true);
  }

  public selectMusicTrack(index: number, startPlaying = true): void {
    this.unlock();
    const target = clampTrackIndex(index, MUSIC_TRACKS.length);
    const meta = MUSIC_TRACKS[target];
    if (!meta) return;
    this.manualOverrideActive = true;
    this.trackIndex = target;
    const foundCursor = this.playOrder.indexOf(target);
    if (foundCursor >= 0) {
      this.playCursor = foundCursor;
    } else {
      this.playOrder = buildShuffledTrackOrder(MUSIC_TRACKS.length);
      this.playCursor = Math.max(0, this.playOrder.indexOf(target));
    }
    if (startPlaying) {
      this.musicWanted = true;
    }
    this.startTrackOnDeck(meta.id, 1.1, 1.3, false, true);
  }

  public nextMusicTrack(): void {
    this.unlock();
    this.manualOverrideActive = true;
    this.musicWanted = true;
    this.advanceCarousel(1, true);
  }

  public prevMusicTrack(): void {
    this.unlock();
    this.manualOverrideActive = true;
    this.musicWanted = true;
    this.advanceCarousel(-1, true);
  }

  public toggleMusicPlay(): void {
    this.unlock();
    const active = this.getActiveDeck();
    if (!active) return;
    if (active.el.paused) {
      active.el.preload = 'auto';
      this.musicWanted = true;
      active.targetGain01 = 1;
      active.gain01 = Math.max(active.gain01, 0.25);
      this.attemptDeckPlayback(active, true);
    } else {
      this.musicWanted = false;
      this.saveDeckPosition(active);
      active.el.pause();
      const inactive = this.getInactiveDeck();
      if (inactive && !inactive.el.paused) {
        inactive.el.pause();
      }
      this.musicPlaying = false;
      this.onMusicChange?.();
    }
  }

  public getMusicTrackIndex(): number {
    return this.trackIndex;
  }

  public isMusicPlaying(): boolean {
    const active = this.getActiveDeck();
    if (active) {
      return !active.el.paused && !active.el.ended;
    }
    return this.musicPlaying;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.48;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxVolume;
        this.sfxGain.connect(this.masterGain);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const active = this.getActiveDeck();
    if (this.musicWanted && active && active.el.paused) {
      this.attemptDeckPlayback(active, true);
    }
  }

  public setVolumes(musicVolume: number, sfxVolume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.syncMusicElementVolumes();
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.06);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMusicElementVolumes();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.48,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncMusicElementVolumes();
  }

  private getSfxTarget(): AudioNode | null {
    return this.sfxGain ?? this.masterGain;
  }

  public playUiHover(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playUiClick(): void {
    this.unlock();
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const drop = this.ctx.createOscillator();
    const dropGain = this.ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(420, now);
    drop.frequency.exponentialRampToValueAtTime(920, now + 0.065);
    dropGain.gain.setValueAtTime(0.001, now);
    dropGain.gain.linearRampToValueAtTime(0.095, now + 0.008);
    dropGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    drop.connect(dropGain);
    dropGain.connect(out);
    drop.start(now);
    drop.stop(now + 0.12);
  }

  public playHeroPlayful(): void {
    this.unlock();
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < HERO_PLAYFUL_NOTES.length; idx++) {
      const freq = HERO_PLAYFUL_NOTES[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.14);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  public playCallPing(phase: GamePhase): void {
    this.playVoicePing('resonance', phase);
  }

  /**
   * Three distinct WebAudio voice timbres sharing the existing SFX bus.
   * Never creates a second audio engine or restarts the music track.
   */
  public playVoicePing(voice: SongVoiceId, phase: GamePhase): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (voice === 'whisper') {
      // Soft high-passed crystalline sigh with delicate echo tail
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(640, now);
      filter.connect(out);

      const tones = [880, 1174.66];
      for (let i = 0; i < tones.length; i++) {
        const t = now + i * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(tones[i], t);
        osc.frequency.exponentialRampToValueAtTime(tones[i] * 1.06, t + 0.34);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.085 : 0.045, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(t);
        osc.stop(t + 0.58);
      }
      return;
    }

    if (voice === 'cry') {
      // Powerful brassy resonant sweep with deep sub-thump (distinct, urgent)
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.9);
      filter.connect(out);

      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'sawtooth';
      lead.frequency.setValueAtTime(phase === 'ASCENT' ? 280 : 340, now);
      lead.frequency.exponentialRampToValueAtTime(phase === 'ASCENT' ? 98 : 165, now + 0.72);
      leadGain.gain.setValueAtTime(0.001, now);
      leadGain.gain.linearRampToValueAtTime(0.22, now + 0.025);
      leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      lead.connect(leadGain);
      leadGain.connect(filter);
      lead.start(now);
      lead.stop(now + 0.96);

      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.55);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      sub.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.65);
      return;
    }

    // Resonance: warm harmonic fifth chord with singing bloom
    const freqs = phase === 'ASCENT' ? [261.63, 392.0] : [392.0, 587.33];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.12, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(freqs[i], now + 0.78);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.075, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.92);
    }
  }

  public playVoiceUnlockChime(voice: SongVoiceId): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes =
      voice === 'cry'
        ? [220, 329.63, 440]
        : voice === 'resonance'
          ? [392, 493.88, 587.33, 783.99]
          : [523.25, 659.25];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = voice === 'cry' && i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.74);
    }
  }

  public playOceanMemoryChime(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [493.88, 659.25, 987.77];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  }

  public playSquidTelegraph(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public maybePlayHeartbeat(proximity01: number): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || proximity01 <= 0.1) return;
    const nowMs = performance.now();
    const intervalMs = 850 - proximity01 * 480;
    if (nowMs - this.lastHeartbeatMs < intervalMs) return;
    this.lastHeartbeatMs = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.14);

    const vol = 0.08 + proximity01 * 0.18;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playPearlPickup(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < PEARL_PICKUP_NOTES.length; idx++) {
      const freq = PEARL_PICKUP_NOTES[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.32);
    }
  }

  public playMildredBump(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playHurt(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playLullabyMotif(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < LULLABY_MOTIF_NOTES.length; idx++) {
      const freq = LULLABY_MOTIF_NOTES[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.24;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    }
  }

  public playDashSurge(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playPafnutiySwell(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playGateOpen(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(86, now + 0.75);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.88);
  }

  public playWhaleSong(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.6);
    osc.frequency.exponentialRampToValueAtTime(174.61, now + 1.4);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  public playThermalVentBurst(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.48);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playAscentStunWave(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < ASCENT_STUN_FREQS.length; idx++) {
      const f = ASCENT_STUN_FREQS[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.58);
    }
  }

  public playHatchlingCelebration(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted) return;
    const now = this.ctx.currentTime;
    for (let idx = 0; idx < HATCHLING_CELEBRATION_NOTES.length; idx++) {
      const freq = HATCHLING_CELEBRATION_NOTES[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  }

  public playDistantLowSignal(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 3.4);
    filter.connect(out);

    const freqs = [65.41, 98.0, 130.81];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.96, now + 3.2);
      const peak = i === 0 ? 0.2 : i === 1 ? 0.09 : 0.045;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.75);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3.5);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 3.6);
    }
  }

  public playOpeningEchoResponse(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.95;

    const notes = [329.63, 493.88, 392.0];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.38;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      osc.frequency.exponentialRampToValueAtTime(notes[i] * 0.985, t + 1.25);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075 - i * 0.015, t + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.4);
    }
  }

  public playCreviceHookChord(): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 3.8);
    filter.connect(out);

    const chord = [130.81, 196.0, 293.66, 392.0];
    for (let i = 0; i < chord.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(chord[i], now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.065, now + i * 0.08 + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3.9);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + i * 0.08);
      osc.stop(now + 4.0);
    }
  }

  /**
   * Reproduces a familiar ocean motif with a subtle missing harmonic and detuned tail
   * so attentive players can recognize the imitation without any "FAKE" UI label.
   */
  public playFalseEchoSignal(
    motif: 'singing_stone' | 'mildred_ping' | 'mother_lullaby' | 'polar_whale_lullaby',
    detuneCents = -38,
  ): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const safeDetune = Number.isFinite(detuneCents) ? Math.max(-80, Math.min(0, detuneCents)) : -38;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(motif === 'polar_whale_lullaby' ? 320 : 520, now);
    filter.Q.setValueAtTime(1.6, now);
    filter.connect(out);

    const notes =
      motif === 'singing_stone'
        ? [392.0, 523.25] // missing the resonant fifth!
        : motif === 'mildred_ping'
          ? [329.63, 440.0] // incomplete bell echo without warm decay tail
          : motif === 'polar_whale_lullaby'
            ? [196.0, 293.66, 261.63, 246.94] // unresolved haunting phrase
            : [392.0, 493.88, 523.25]; // truncated mother lullaby

    for (let i = 0; i < notes.length; i++) {
      const t = now + i * (motif === 'polar_whale_lullaby' ? 0.42 : 0.28);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      osc.detune.setValueAtTime(i === notes.length - 1 ? safeDetune : safeDetune * 0.45, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(motif === 'polar_whale_lullaby' ? 0.085 : 0.068, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + 0.9);
    }
  }

  /** Delicate shimmer when Whisper spots a Silence trace or Cry briefly shatters its shell. */
  public playSilenceTraceReveal(voice: SongVoiceId): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs =
      voice === 'cry'
        ? [520, 246.94, 130.81]
        : voice === 'resonance'
          ? [392.0, 587.33, 493.88]
          : [783.99, 698.46, 587.33];

    for (let i = 0; i < freqs.length; i++) {
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = voice === 'cry' && i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], t);
      osc.detune.setValueAtTime(voice === 'whisper' ? -18 : -10, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(voice === 'cry' ? 0.09 : 0.055, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.66);
    }
  }

  /** Deep polar memory echo weaving Quiet Reef's lullaby into the subglacial rift. */
  public playPolarMimicryMotif(knowsReefMotif: boolean, detuneCents = -24): void {
    const out = this.getSfxTarget();
    if (!this.ctx || !out || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const seq = knowsReefMotif
      ? [196.0, 246.94, 293.66, 261.63, 246.94] // Quiet Reef lullaby an octave below, unresolved
      : [196.0, 293.66, 220.0];
    for (let i = 0; i < seq.length; i++) {
      const t = now + i * 0.46;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(seq[i], t);
      osc.detune.setValueAtTime(i === seq.length - 1 ? detuneCents : detuneCents * 0.4, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.2);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.onMusicChange = null;
    if (this.decks) {
      for (let i = 0; i < 2; i++) {
        const deck = this.decks[i];
        try {
          deck.el.pause();
          deck.el.removeAttribute('src');
          deck.el.load();
        } catch {
          // ignore audio teardown errors
        }
      }
      this.decks = null;
    }
    try {
      void this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.ctx = null;
  }
}
