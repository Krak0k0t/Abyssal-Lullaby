import React, { useEffect, useMemo, useState } from 'react';
import { getLocale } from '../game/i18n';
import {
  getLocalizedTrackText,
  MUSIC_TRACKS,
} from '../game/musicPlaylist';

interface NautilusMusicPlayerProps {
  variant: 'menu' | 'hud-desktop' | 'hud-mobile';
  language: string;
  trackIndex: number;
  isPlaying: boolean;
  muted: boolean;
  musicVolume: number;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSelectTrack: (index: number) => void;
  onToggleMute: () => void;
  onChangeVolume: (volume: number) => void;
  onHoverSound?: () => void;
  onClickSound?: () => void;
}

const PlayPauseIcon: React.FC<{ isPlaying: boolean }> = React.memo(({ isPlaying }) =>
  isPlaying ? (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
      <path d="M7 5.2v13.6a.8.8 0 0 0 1.24.67l10.6-6.8a.8.8 0 0 0 0-1.34L8.24 4.53A.8.8 0 0 0 7 5.2z" />
    </svg>
  ),
);

const PrevIcon: React.FC = React.memo(() => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
    <rect x="5" y="6" width="2.2" height="12" rx="0.8" />
    <path d="M18.5 6.4v11.2a.7.7 0 0 1-1.1.58l-8.2-5.6a.7.7 0 0 1 0-1.16l8.2-5.6a.7.7 0 0 1 1.1.58z" />
  </svg>
));

const NextIcon: React.FC = React.memo(() => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
    <rect x="16.8" y="6" width="2.2" height="12" rx="0.8" />
    <path d="M5.5 6.4v11.2a.7.7 0 0 0 1.1.58l8.2-5.6a.7.7 0 0 0 0-1.16l-8.2-5.6a.7.7 0 0 0-1.1.58z" />
  </svg>
));

const ShellNoteIcon: React.FC<{ playing: boolean }> = React.memo(({ playing }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-4 h-4 shrink-0 ${playing ? 'text-[#5ef7e6]' : 'text-[#84b9c7]'}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zm0 0V6.5l10-2.2v11.2m0 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" />
  </svg>
));

export const NautilusMusicPlayer: React.FC<NautilusMusicPlayerProps> = React.memo(({
  variant,
  language,
  trackIndex,
  isPlaying,
  muted,
  musicVolume,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSelectTrack,
  onToggleMute,
  onChangeVolume,
  onHoverSound,
  onClickSound,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dict = useMemo(() => getLocale(language), [language]);
  const localizedTracks = useMemo(
    () =>
      MUSIC_TRACKS.map((track) => ({
        id: track.id,
        ...getLocalizedTrackText(track, language),
      })),
    [language],
  );

  const safeIdx =
    ((trackIndex % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
  const activeText = localizedTracks[safeIdx];

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [drawerOpen]);

  // MENU VARIANT: Sleek Nautilus Bar + Single-Screen 7-Track Selector Dialog
  if (variant === 'menu') {
    return (
      <>
        <div
          data-testid="menu-music-player"
          className="shell-panel inline-flex items-center gap-1.5 px-2 py-1 max-w-full pointer-events-auto"
        >
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              data-testid="menu-music-prev"
              aria-label={dict.musicPrevTrack}
              title={dict.musicPrevTrack}
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onPrevTrack();
              }}
              className="w-7 h-7 flex items-center justify-center rounded text-[#bcebf2] hover:text-[#5ef7e6] hover:bg-[#0d354a]/70 cursor-pointer"
            >
              <PrevIcon />
            </button>

            <button
              type="button"
              data-testid="menu-music-toggle"
              aria-label={isPlaying ? dict.musicPause : dict.musicPlay}
              title={isPlaying ? dict.musicPause : dict.musicPlay}
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onTogglePlay();
              }}
              className="w-7 h-7 flex items-center justify-center rounded bg-[#26e8d4]/18 text-[#74f7e8] hover:bg-[#26e8d4]/32 cursor-pointer"
            >
              <PlayPauseIcon isPlaying={isPlaying} />
            </button>

            <button
              type="button"
              data-testid="menu-music-next"
              aria-label={dict.musicNextTrack}
              title={dict.musicNextTrack}
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onNextTrack();
              }}
              className="w-7 h-7 flex items-center justify-center rounded text-[#bcebf2] hover:text-[#5ef7e6] hover:bg-[#0d354a]/70 cursor-pointer"
            >
              <NextIcon />
            </button>
          </div>

          <button
            type="button"
            data-testid="menu-music-playlist-btn"
            aria-expanded={drawerOpen}
            title={dict.musicSectionTitle}
            onMouseEnter={() => onHoverSound?.()}
            onClick={(e) => {
              e.currentTarget.blur();
              onClickSound?.();
              setDrawerOpen(true);
            }}
            className="min-w-0 flex items-center gap-1.5 px-1.5 py-1 rounded hover:bg-[#0d354a]/60 cursor-pointer text-start"
          >
            <ShellNoteIcon playing={isPlaying && !muted} />
            <span className="text-xs font-medium text-[#dff6f7] truncate max-w-[140px] sm:max-w-[210px]">
              {activeText.title}
            </span>
            <span className="text-[10px] font-semibold tabular-nums text-[#7ed6ce] shrink-0">
              {safeIdx + 1}/{MUSIC_TRACKS.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="menu-music-mute"
            aria-label={muted ? dict.hudUnmuteLabel : dict.hudMuteLabel}
            title={muted ? dict.hudUnmuteLabel : dict.hudMuteLabel}
            onMouseEnter={() => onHoverSound?.()}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-7 h-7 flex items-center justify-center rounded text-xs text-[#bcebf2] hover:text-[#5ef7e6] hover:bg-[#0d354a]/70 cursor-pointer shrink-0"
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M22 9l-6 6M16 9l6 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              </svg>
            )}
          </button>
        </div>

        {/* Compact Single-Screen 7-Track Soundtrack Modal */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 pointer-events-auto"
            style={{ backgroundColor: 'rgba(2, 12, 20, 0.8)' }}
            onClick={() => setDrawerOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="menu-playlist-title"
              data-testid="menu-music-playlist-dialog"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[calc(100dvh-1.25rem)] overflow-hidden rounded border border-[#26e8d4]/25 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.78)]"
              style={{ backgroundColor: 'rgba(5, 24, 37, 0.97)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <ShellNoteIcon playing={isPlaying && !muted} />
                  <h2
                    id="menu-playlist-title"
                    className="text-sm sm:text-base font-bold text-[#f0fffd] truncate"
                  >
                    {dict.musicSectionTitle}
                  </h2>
                  <span className="text-[10px] uppercase tracking-wider text-[#26e8d4] shrink-0">
                    · {dict.musicAutoResumeHint}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={dict.btnDone}
                  onClick={() => {
                    onClickSound?.();
                    setDrawerOpen(false);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded text-xs text-[#bdebf2] hover:bg-[#0d354a] cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Compact Transport + Volume Strip */}
              <div
                className="mt-2 flex items-center gap-2 px-2 py-1.5 rounded"
                style={{ backgroundColor: 'rgba(4, 18, 29, 0.85)' }}
              >
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={dict.musicPrevTrack}
                    onClick={() => {
                      onClickSound?.();
                      onPrevTrack();
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded text-[#bdebf2] hover:bg-[#0d354a] cursor-pointer"
                  >
                    <PrevIcon />
                  </button>
                  <button
                    type="button"
                    aria-label={isPlaying ? dict.musicPause : dict.musicPlay}
                    onClick={() => {
                      onClickSound?.();
                      onTogglePlay();
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded bg-[#26e8d4] text-[#031d29] hover:bg-[#5ef7e6] cursor-pointer"
                  >
                    <PlayPauseIcon isPlaying={isPlaying} />
                  </button>
                  <button
                    type="button"
                    aria-label={dict.musicNextTrack}
                    onClick={() => {
                      onClickSound?.();
                      onNextTrack();
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded text-[#bdebf2] hover:bg-[#0d354a] cursor-pointer"
                  >
                    <NextIcon />
                  </button>
                </div>

                <input
                  type="range"
                  aria-label={dict.labelMusicVol}
                  min={0}
                  max={1}
                  step={0.02}
                  value={muted ? 0 : musicVolume}
                  onChange={(e) => {
                    const next = parseFloat(e.target.value);
                    if (muted && next > 0) onToggleMute();
                    onChangeVolume(next);
                  }}
                  className="flex-1 min-w-0 accent-[#26e8d4] cursor-pointer"
                />
                <span className="text-[11px] font-semibold tabular-nums text-[#7ed6ce] w-8 text-end shrink-0">
                  {muted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                </span>
              </div>

              {/* Scrollable 20-Track Narrative Soundtrack List */}
              <div className="mt-1.5 grid grid-cols-1 gap-1 max-h-[54vh] overflow-y-auto pr-1">
                {localizedTracks.map((txt, idx) => {
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={txt.id}
                      type="button"
                      data-testid={`playlist-track-${txt.id}`}
                      onClick={() => {
                        onClickSound?.();
                        onSelectTrack(idx);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-start cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#0f3f52] text-[#ebfffe]'
                          : 'bg-[#041826]/80 text-[#b7e2ec] hover:bg-[#092b3d]'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold tabular-nums w-4 shrink-0 ${
                            active ? 'text-[#5ef7e6]' : 'text-[#5c92a3]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate leading-tight">
                            {txt.title}
                          </div>
                          <div className="text-[10px] text-[#7fb2c0] truncate leading-tight">
                            {txt.mood}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-[#5ef7e6] shrink-0">
                        {active ? (isPlaying ? '♪' : '❚❚') : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // HUD DESKTOP MINI-PLAYER: Compact 1-line Nautilus Capsule in Top-Right Cluster
  if (variant === 'hud-desktop') {
    return (
      <div
        data-testid="hud-mini-player"
        className="shell-panel pointer-events-auto flex items-center gap-1 px-2 py-1 opacity-85 hover:opacity-100 transition-opacity"
      >
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-music-prev"
          aria-label={dict.musicPrevTrack}
          title={dict.musicPrevTrack}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onPrevTrack();
          }}
          className="w-6 h-6 flex items-center justify-center rounded text-[#bcebf2] hover:text-[#5ef7e6] cursor-pointer"
        >
          <PrevIcon />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-music-toggle"
          aria-label={isPlaying ? dict.musicPause : dict.musicPlay}
          title={isPlaying ? dict.musicPause : dict.musicPlay}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onTogglePlay();
          }}
          className="w-6 h-6 flex items-center justify-center rounded bg-[#26e8d4]/15 text-[#74f7e8] hover:bg-[#26e8d4]/30 cursor-pointer"
        >
          <PlayPauseIcon isPlaying={isPlaying} />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-music-next"
          aria-label={dict.musicNextTrack}
          title={dict.musicNextTrack}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onNextTrack();
          }}
          className="w-6 h-6 flex items-center justify-center rounded text-[#bcebf2] hover:text-[#5ef7e6] cursor-pointer"
        >
          <NextIcon />
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-expanded={drawerOpen}
          onClick={(e) => {
            e.currentTarget.blur();
            setDrawerOpen((v) => !v);
          }}
          className="flex items-center gap-1 px-1 text-[11px] font-medium text-[#d8f7f7] hover:text-[#5ef7e6] cursor-pointer max-w-[235px]"
          title={`${activeText.title} (${safeIdx + 1}/${MUSIC_TRACKS.length})`}
        >
          <ShellNoteIcon playing={isPlaying && !muted} />
          <span className="truncate">{activeText.title}</span>
          <span className="text-[10px] tabular-nums text-[#7ed6ce] shrink-0">
            {safeIdx + 1}/{MUSIC_TRACKS.length}
          </span>
        </button>

        {drawerOpen && (
          <div
            className="shell-panel absolute right-0 top-full mt-1.5 w-64 p-1.5 z-30 shadow-[0_12px_28px_rgba(0,0,0,0.75)]"
            style={{ backgroundColor: 'rgba(5, 24, 37, 0.96)' }}
          >
            <div className="flex items-center gap-1.5 px-1 pb-1">
              <input
                type="range"
                aria-label={dict.labelMusicVol}
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : musicVolume}
                onChange={(e) => {
                  const next = parseFloat(e.target.value);
                  if (muted && next > 0) onToggleMute();
                  onChangeVolume(next);
                }}
                className="flex-1 accent-[#26e8d4] cursor-pointer"
              />
              <span className="text-[10px] font-semibold tabular-nums text-[#7ed6ce] w-7 text-end">
                {muted ? '0%' : `${Math.round(musicVolume * 100)}%`}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-0.5">
              {localizedTracks.map((txt, idx) => {
                const active = idx === safeIdx;
                return (
                  <button
                    key={txt.id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onClickSound?.();
                      onSelectTrack(idx);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-1.5 py-1 rounded text-[11px] text-start cursor-pointer ${
                      active
                        ? 'bg-[#104154] text-[#ebfffe] font-semibold'
                        : 'text-[#a8d8e3] hover:bg-[#092a3b]'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {txt.title}
                    </span>
                    {active && <span className="text-[#5ef7e6] text-[10px]">♪</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // HUD MOBILE MINI-PLAYER: Zero-clutter 36x36 toggle button + floating micro-card on demand
  return (
    <div className="relative pointer-events-auto">
      <button
        type="button"
        tabIndex={-1}
        data-testid="hud-mobile-music-toggle"
        aria-expanded={drawerOpen}
        aria-label={dict.musicPlaylistToggle}
        onClick={(e) => {
          e.currentTarget.blur();
          onClickSound?.();
          setDrawerOpen((v) => !v);
        }}
        className={`shell-panel ui-jelly w-9 h-9 flex items-center justify-center cursor-pointer ${
          drawerOpen
            ? 'opacity-100 border-[#26e8d4]'
            : 'opacity-85 hover:opacity-100 active:opacity-100'
        }`}
      >
        <ShellNoteIcon playing={isPlaying && !muted} />
      </button>

      {drawerOpen && (
        <div
          data-testid="hud-mobile-music-card"
          className="shell-panel fixed right-3 top-14 w-[min(90vw,288px)] p-2 z-30 shadow-[0_14px_32px_rgba(0,0,0,0.82)]"
          style={{ backgroundColor: 'rgba(5, 24, 37, 0.96)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-[#7ed6ce] leading-none">
                {dict.musicSectionTitle} · {safeIdx + 1}/{MUSIC_TRACKS.length}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-[#ebfffe] truncate">
                {activeText.title}
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label={dict.btnDone}
              onClick={() => setDrawerOpen(false)}
              className="w-6 h-6 flex items-center justify-center rounded text-xs text-[#bdebf2]"
            >
              ✕
            </button>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-music-prev"
                aria-label={dict.musicPrevTrack}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  onPrevTrack();
                }}
                className="w-8 h-8 flex items-center justify-center rounded bg-[#082c40] text-[#d6f4fa]"
              >
                <PrevIcon />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-music-toggle"
                aria-label={isPlaying ? dict.musicPause : dict.musicPlay}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  onTogglePlay();
                }}
                className="w-8 h-8 flex items-center justify-center rounded bg-[#26e8d4] text-[#031d29]"
              >
                <PlayPauseIcon isPlaying={isPlaying} />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-music-next"
                aria-label={dict.musicNextTrack}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  onNextTrack();
                }}
                className="w-8 h-8 flex items-center justify-center rounded bg-[#082c40] text-[#d6f4fa]"
              >
                <NextIcon />
              </button>
            </div>

            <input
              type="range"
              aria-label={dict.labelMusicVol}
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : musicVolume}
              onChange={(e) => {
                const next = parseFloat(e.target.value);
                if (muted && next > 0) onToggleMute();
                onChangeVolume(next);
              }}
              className="flex-1 min-w-0 accent-[#26e8d4]"
            />

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? dict.hudUnmuteLabel : dict.hudMuteLabel}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 flex items-center justify-center rounded bg-[#082c40] text-xs text-[#d6f4fa]"
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
