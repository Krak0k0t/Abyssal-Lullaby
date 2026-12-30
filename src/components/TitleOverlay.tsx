import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChapterId, ChapterRank } from '../game/campaign';
import { GameSettings } from '../game/gameSettings';
import { getLocale, t } from '../game/i18n';
import { EndingId, getEndingInfoText } from '../game/storyExpansion';
import { NautilusMusicPlayer } from './NautilusMusicPlayer';

interface TitleOverlayProps {
  visible: boolean;
  loadingProgress?: number;
  loadingStage?: string;
  savedHighestChapter: number;
  savedPearls: number;
  hasSuspendedBattle?: boolean;
  suspendedChapter?: ChapterId | null;
  bestRankByChapter: Partial<Record<ChapterId, ChapterRank>>;
  secretTempleUnlocked?: boolean;
  unlockedEndings?: EndingId[];
  gameSettings: GameSettings;
  musicTrackIndex: number;
  musicPlaying: boolean;
  muted: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onUpdateGameSettings?: (patch: Partial<GameSettings>) => void;
  onToggleMusicPlay?: () => void;
  onPrevMusicTrack?: () => void;
  onNextMusicTrack?: () => void;
  onSelectMusicTrack?: (index: number) => void;
  onToggleMute?: () => void;
  onStart: () => void;
  onStartChapter: (chapter: ChapterId) => void;
  onEnterSecretTemple?: () => void;
  onNewGame: () => void;
  onSquidAnchorChange?: (ndcX: number, ndcY: number) => void;
  onSquidHoverChange?: (hovered: boolean) => void;
  onOpenControls: () => void;
  onOpenShop: () => void;
  onOpenJournal: () => void;
  onHoverSound?: () => void;
  onClickSound?: () => void;
}

const CHAPTER_ACCENTS: Record<ChapterId, { border: string; text: string; bg: string }> = {
  1: { border: 'border-[#26e8d4]/40 hover:border-[#26e8d4]', text: 'text-[#7ed6ce]', bg: 'rgba(6, 26, 40, 0.86)' },
  2: { border: 'border-[#26e8d4]/50 hover:border-[#26e8d4]', text: 'text-[#26e8d4]', bg: 'rgba(8, 34, 52, 0.88)' },
  3: { border: 'border-[#42e695]/55 hover:border-[#42e695]', text: 'text-[#42e695]', bg: 'rgba(9, 38, 36, 0.88)' },
  4: { border: 'border-[#61d5ff]/55 hover:border-[#61d5ff]', text: 'text-[#61d5ff]', bg: 'rgba(10, 28, 46, 0.88)' },
  5: { border: 'border-[#ff8a47]/55 hover:border-[#ff8a47]', text: 'text-[#ff9c59]', bg: 'rgba(30, 18, 22, 0.88)' },
  6: { border: 'border-[#3cf5e2]/55 hover:border-[#3cf5e2]', text: 'text-[#5cfcf0]', bg: 'rgba(7, 26, 38, 0.88)' },
  7: { border: 'border-[#74b9ff]/55 hover:border-[#74b9ff]', text: 'text-[#89c4ff]', bg: 'rgba(12, 26, 46, 0.88)' },
  8: { border: 'border-[#38f2b8]/55 hover:border-[#38f2b8]', text: 'text-[#61ffd0]', bg: 'rgba(8, 36, 34, 0.88)' },
  9: { border: 'border-[#ffb86c]/55 hover:border-[#ffb86c]', text: 'text-[#ffc885]', bg: 'rgba(26, 24, 38, 0.88)' },
  10: { border: 'border-[#99fff4]/60 hover:border-[#99fff4]', text: 'text-[#b5fff7]', bg: 'rgba(10, 42, 56, 0.88)' },
  11: { border: 'border-[#7de2ff]/55 hover:border-[#7de2ff]', text: 'text-[#9eeeff]', bg: 'rgba(8, 30, 48, 0.88)' },
  12: { border: 'border-[#7c9cff]/55 hover:border-[#7c9cff]', text: 'text-[#a3bbff]', bg: 'rgba(10, 18, 42, 0.88)' },
  13: { border: 'border-[#45f0b8]/55 hover:border-[#45f0b8]', text: 'text-[#73ffd0]', bg: 'rgba(8, 38, 42, 0.88)' },
  14: { border: 'border-[#ffd27d]/55 hover:border-[#ffd27d]', text: 'text-[#ffe1a6]', bg: 'rgba(26, 26, 36, 0.88)' },
  15: { border: 'border-[#f5cf6e]/65 hover:border-[#f5cf6e]', text: 'text-[#ffe7a3]', bg: 'rgba(16, 32, 44, 0.90)' },
};

const SCRIM_RADIAL_STYLE: React.CSSProperties = {
  background:
    'radial-gradient(ellipse at 18% 46%, rgba(3, 18, 28, 0.36) 0%, rgba(3, 18, 28, 0.12) 52%, rgba(3, 18, 28, 0) 78%)',
};
const LOADING_BOX_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 20, 32, 0.9)' };
const RANK_PILL_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 28, 0.88)' };
const NEW_GAME_BTN_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 38, 0.55)' };
const CONFIRM_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.72)' };
const CONFIRM_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.96)' };

const CHAPTER_CARD_BG_STYLES: Record<ChapterId, React.CSSProperties> = {
  1: { backgroundColor: CHAPTER_ACCENTS[1].bg },
  2: { backgroundColor: CHAPTER_ACCENTS[2].bg },
  3: { backgroundColor: CHAPTER_ACCENTS[3].bg },
  4: { backgroundColor: CHAPTER_ACCENTS[4].bg },
  5: { backgroundColor: CHAPTER_ACCENTS[5].bg },
  6: { backgroundColor: CHAPTER_ACCENTS[6].bg },
  7: { backgroundColor: CHAPTER_ACCENTS[7].bg },
  8: { backgroundColor: CHAPTER_ACCENTS[8].bg },
  9: { backgroundColor: CHAPTER_ACCENTS[9].bg },
  10: { backgroundColor: CHAPTER_ACCENTS[10].bg },
  11: { backgroundColor: CHAPTER_ACCENTS[11].bg },
  12: { backgroundColor: CHAPTER_ACCENTS[12].bg },
  13: { backgroundColor: CHAPTER_ACCENTS[13].bg },
  14: { backgroundColor: CHAPTER_ACCENTS[14].bg },
  15: { backgroundColor: CHAPTER_ACCENTS[15].bg },
};

const PLANKTON_SPECKS = [
  { left: '8%', size: 4, dur: '14s', delay: '-2s' },
  { left: '19%', size: 3, dur: '18s', delay: '-7s' },
  { left: '31%', size: 5, dur: '16s', delay: '-11s' },
  { left: '44%', size: 3, dur: '20s', delay: '-4s' },
  { left: '57%', size: 4, dur: '15s', delay: '-9s' },
  { left: '68%', size: 3, dur: '19s', delay: '-14s' },
  { left: '79%', size: 5, dur: '17s', delay: '-6s' },
  { left: '91%', size: 3, dur: '21s', delay: '-12s' },
];
const PLANKTON_SPECK_STYLES: React.CSSProperties[] = PLANKTON_SPECKS.map((p) => ({
  left: p.left,
  width: `${p.size}px`,
  height: `${p.size}px`,
  animationDuration: p.dur,
  animationDelay: p.delay,
}));

export const TitleOverlay: React.FC<TitleOverlayProps> = React.memo(({
  visible,
  loadingProgress = 100,
  loadingStage,
  savedHighestChapter,
  savedPearls,
  hasSuspendedBattle = false,
  suspendedChapter = null,
  bestRankByChapter,
  secretTempleUnlocked = false,
  unlockedEndings = [],
  gameSettings,
  musicTrackIndex,
  musicPlaying,
  muted,
  onUpdateGameSettings,
  onToggleMusicPlay,
  onPrevMusicTrack,
  onNextMusicTrack,
  onSelectMusicTrack,
  onToggleMute,
  onStart,
  onStartChapter,
  onEnterSecretTemple,
  onNewGame,
  onSquidAnchorChange,
  onSquidHoverChange,
  onOpenControls,
  onOpenShop,
  onOpenJournal,
  onHoverSound,
  onClickSound,
}) => {
  const squidWindowRef = useRef<HTMLButtonElement | null>(null);
  const anchorCbRef = useRef(onSquidAnchorChange);
  anchorCbRef.current = onSquidAnchorChange;
  const [confirmAction, setConfirmAction] = useState<
    { type: 'new_game' } | { type: 'switch_chapter'; chapter: ChapterId } | null
  >(null);

  useEffect(() => {
    if (!visible) {
      setConfirmAction(null);
      return;
    }
    if (!confirmAction) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setConfirmAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, confirmAction]);

  const lang = gameSettings.language;
  const dict = useMemo(() => getLocale(lang), [lang]);
  const safeHighestChapter = Number.isFinite(savedHighestChapter) ? savedHighestChapter : 1;
  const safePearls = Number.isFinite(savedPearls) ? Math.max(0, Math.floor(savedPearls)) : 0;
  const normalizedLoadingProgress = Number.isFinite(loadingProgress)
    ? Math.max(0, Math.min(100, Math.round(loadingProgress)))
    : 0;
  const hasSecretTemple = secretTempleUnlocked || safeHighestChapter >= 15;
  const hasSave = safeHighestChapter > 1 || safePearls > 0 || hasSecretTemple;
  const maxUnlocked = Math.max(1, Math.min(14, Math.floor(safeHighestChapter)));
  const unlockedChapters = useMemo(() => {
    const len = maxUnlocked + (hasSecretTemple ? 1 : 0);
    const list = new Array<ChapterId>(len);
    for (let i = 0; i < maxUnlocked; i++) {
      list[i] = (i + 1) as ChapterId;
    }
    if (hasSecretTemple) {
      list[maxUnlocked] = 15;
    }
    return list;
  }, [maxUnlocked, hasSecretTemple]);

  const unlockedEndingsSummary = useMemo(() => {
    if (unlockedEndings.length === 0) return '';
    let summary = '';
    for (let i = 0; i < unlockedEndings.length; i++) {
      if (i > 0) summary += ' · ';
      summary += getEndingInfoText(unlockedEndings[i], lang).title;
    }
    return summary;
  }, [unlockedEndings, lang]);

  const handleMusicTogglePlay = useCallback(() => {
    onToggleMusicPlay?.();
  }, [onToggleMusicPlay]);
  const handleMusicPrev = useCallback(() => {
    onPrevMusicTrack?.();
  }, [onPrevMusicTrack]);
  const handleMusicNext = useCallback(() => {
    onNextMusicTrack?.();
  }, [onNextMusicTrack]);
  const handleMusicSelect = useCallback(
    (idx: number) => {
      onSelectMusicTrack?.(idx);
    },
    [onSelectMusicTrack],
  );
  const handleMusicToggleMute = useCallback(() => {
    onToggleMute?.();
  }, [onToggleMute]);
  const handleMusicVolume = useCallback(
    (vol: number) => {
      onUpdateGameSettings?.({ musicVolume: vol });
    },
    [onUpdateGameSettings],
  );

  const statusText = useMemo(
    () =>
      hasSave
        ? t(lang, 'saveBadge', { chapter: maxUnlocked, pearls: safePearls })
        : `${dict.chapter1Short} · ${dict.chapter1Title}`,
    [hasSave, lang, maxUnlocked, safePearls, dict],
  );

  useLayoutEffect(() => {
    if (!visible) return;
    const updateAnchor = () => {
      const el = squidWindowRef.current;
      if (!el || window.innerWidth <= 0 || window.innerHeight <= 0) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const ndcX = (cx / window.innerWidth) * 2 - 1;
      const ndcY = -((cy / window.innerHeight) * 2 - 1);
      anchorCbRef.current?.(ndcX, ndcY);
    };

    updateAnchor();
    const rafId = window.requestAnimationFrame(updateAnchor);
    const timerId = window.setTimeout(updateAnchor, 60);
    window.addEventListener('resize', updateAnchor);
    const observer =
      typeof ResizeObserver !== 'undefined' && squidWindowRef.current
        ? new ResizeObserver(updateAnchor)
        : null;
    if (observer && squidWindowRef.current) {
      observer.observe(squidWindowRef.current);
      observer.observe(document.documentElement);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', updateAnchor);
      observer?.disconnect();
    };
  }, [visible, maxUnlocked, lang]);

  const interactiveClass = visible ? 'pointer-events-auto' : 'pointer-events-none';

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-20 flex flex-col justify-between pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] sm:p-6 md:p-10 pointer-events-none ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Localized Left & Bottom Edge Readability Scrims (keeps center-right ocean & squid 100% vivid) */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-20 pointer-events-none bg-gradient-to-t from-[#03131e]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="fixed inset-y-0 start-0 w-full md:w-[48%] pointer-events-none"
        style={SCRIM_RADIAL_STYLE}
      />

      {/* Slowly rising underwater plankton particles */}
      {visible && (
        <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none">
          {PLANKTON_SPECK_STYLES.map((style, idx) => (
            <span
              key={idx}
              className="plankton-speck absolute bottom-0 rounded-full bg-[#74f7e8]/55"
              style={style}
            />
          ))}
        </div>
      )}

      {/* Minimal Top-Right Utility Trio (48x48px): Shop, Journal, Settings */}
      <div className={`fixed top-[max(0.75rem,env(safe-area-inset-top))] end-[max(0.75rem,env(safe-area-inset-right))] sm:top-5 sm:end-6 z-30 flex items-center gap-2 ${interactiveClass}`}>
        <button
          type="button"
          data-testid="open-shop-title-btn"
          aria-label={t(lang, 'btnShop', { pearls: safePearls })}
          title={t(lang, 'btnShop', { pearls: safePearls })}
          onMouseEnter={() => onHoverSound?.()}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onOpenShop();
          }}
          className="shell-panel ui-jelly relative w-12 h-12 flex items-center justify-center text-[#f2e9cf] border-[#c9b78a]/40 hover:border-[#f5df9f] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="7" fill="#f2e9cf" fillOpacity="0.22" />
            <circle cx="9.5" cy="9.5" r="1.6" fill="#fffdf6" stroke="none" />
          </svg>
          {safePearls > 0 && (
            <span className="absolute -bottom-1 -end-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-[#082436] border border-[#f2e9cf]/60 text-[10px] font-bold tabular-nums text-[#f2e9cf] flex items-center justify-center">
              {safePearls}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="open-journal-title-btn"
          aria-label={dict.btnJournal}
          title={dict.btnJournal}
          onMouseEnter={() => onHoverSound?.()}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onOpenJournal();
          }}
          className="shell-panel ui-jelly w-12 h-12 flex items-center justify-center text-[#bcebf2] hover:border-[#26e8d4] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
            <path d="M4 5.5v16" />
            <path d="M9 8h7M9 12h5" />
          </svg>
        </button>

        <button
          type="button"
          data-testid="open-controls-title-btn"
          aria-label={dict.btnSettings}
          title={dict.btnSettings}
          onMouseEnter={() => onHoverSound?.()}
          onClick={(e) => {
            e.currentTarget.blur();
            onClickSound?.();
            onOpenControls();
          }}
          className="shell-panel ui-jelly w-12 h-12 flex items-center justify-center text-[#99fff4] hover:border-[#26e8d4] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      <div aria-hidden="true" className="hidden lg:block h-4" />

      {/* Left-Aligned Vertically Centered Hero Lockup (keeps center-right fish & arches open) */}
      <div className="relative my-auto max-w-md md:max-w-lg max-h-[calc(100dvh-7rem)] overflow-y-auto no-scrollbar pointer-events-none">
        <div className="flex items-center gap-2 mb-1.5 sm:mb-2 [@media(max-height:560px)]:mb-1">
          <svg viewBox="0 0 36 36" className="w-5 h-5 shrink-0 ui-breathe" aria-hidden="true">
            <circle cx="18" cy="18" r="15" fill="rgba(7, 44, 68, 0.72)" stroke="#26e8d4" strokeWidth="1.4" />
            <path d="M9 18c4-5 11-5 15 0-4 5-11 5-15 0z" fill="#26e8d4" opacity="0.92" />
            <path d="M24 18l5-4v8l-5-4z" fill="#179c91" />
          </svg>
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#8ef7ec] hud-text-shadow">
            {statusText}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl [@media(max-height:560px)]:text-3xl md:text-[3.4rem] font-bold tracking-tight text-[#dff6f7] title-glow leading-[1.03]">
          {dict.gameTitleLine1}
          <span className="block text-[#26e8d4]">{dict.gameTitleLine2}</span>
        </h1>

        <p className="mt-2 [@media(max-height:560px)]:mt-1 text-sm sm:text-base [@media(max-height:560px)]:text-xs text-[#dff6f7]/90 leading-snug hud-text-shadow max-w-sm [@media(max-height:560px)]:max-w-md">
          {dict.titleTagline}
        </p>

        {normalizedLoadingProgress < 100 && (
          <div
            data-testid="boot-loading-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={normalizedLoadingProgress}
            aria-valuetext={`${loadingStage || dict.loadingStageInit} (${normalizedLoadingProgress}%)`}
            aria-label={loadingStage || dict.loadingStageInit}
            className="mt-3 max-w-xs sm:max-w-sm rounded-[14px_6px_14px_6px] border border-[#26e8d4]/45 px-3 py-2 shadow-[0_6px_18px_rgba(4,20,32,0.55)]"
            style={LOADING_BOX_STYLE}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#99fff4]">
              <span className="truncate">{loadingStage || dict.loadingStageInit}</span>
              <span className="tabular-nums shrink-0 font-semibold text-[#dff6f7]">
                {normalizedLoadingProgress}%
              </span>
            </div>
            <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#072b3d]">
              <div
                className="relative h-full rounded-full bg-gradient-to-r from-[#149188] via-[#26e8d4] to-[#a6fff7] transition-[width] duration-300 ease-out"
                style={{ width: `${Math.max(4, normalizedLoadingProgress)}%` }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 end-0 w-2.5 rounded-full bg-[#f0ffff]/85 blur-[1px]"
                />
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-[#dff6f7]/15"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-[#dff6f7]/15"
              />
            </div>
          </div>
        )}

        {unlockedEndingsSummary && (
          <div
            data-testid="title-unlocked-endings"
            className="mt-1.5 text-[11px] font-medium text-[#ffe7a3] hud-text-shadow"
          >
            {unlockedEndingsSummary}
          </div>
        )}

        {/* Swipeable Horizontal Chapter Carousel directly above primary CTA */}
        {(maxUnlocked >= 2 || hasSecretTemple) && (
          <div
            data-testid="title-chapters-carousel"
            className={`mt-4 [@media(max-height:560px)]:mt-2 flex items-stretch gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 max-w-full ${interactiveClass}`}
          >
            {unlockedChapters.map((ch) => {
              const accent = CHAPTER_ACCENTS[ch];
              const shortStr = dict[`chapter${ch}Short` as keyof typeof dict];
              const titleStr = dict[`chapter${ch}Title` as keyof typeof dict];
              const rank = bestRankByChapter[ch];
              const rankColor =
                rank === 'S'
                  ? 'text-[#f5cf6e] border-[#f5cf6e]/55'
                  : rank === 'A'
                    ? 'text-[#5ef7e6] border-[#5ef7e6]/45'
                    : 'text-[#9de5f5] border-[#9de5f5]/35';
              return (
                <button
                  key={ch}
                  type="button"
                  data-testid={`select-chapter-${ch}-btn`}
                  onMouseEnter={() => onHoverSound?.()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onClickSound?.();
                    if (
                      hasSuspendedBattle &&
                      suspendedChapter !== null &&
                      ch !== suspendedChapter
                    ) {
                      setConfirmAction({ type: 'switch_chapter', chapter: ch });
                      return;
                    }
                    if (ch === 15 && onEnterSecretTemple) {
                      onEnterSecretTemple();
                    } else {
                      onStartChapter(ch);
                    }
                  }}
                  className={`ui-jelly snap-start shrink-0 w-36 sm:w-40 px-3 py-2 [@media(max-height:560px)]:py-1 rounded-[14px_8px_14px_8px] text-start border ${accent.border} ${
                    hasSuspendedBattle && suspendedChapter === ch
                      ? 'ring-2 ring-[#26e8d4]/80'
                      : ''
                  } cursor-pointer`}
                  style={CHAPTER_CARD_BG_STYLES[ch]}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-[10px] font-semibold uppercase tracking-wider ${accent.text}`}>
                      {shortStr}
                    </span>
                    {rank && (
                      <span
                        className={`px-1.5 rounded text-[10px] font-bold border ${rankColor}`}
                        style={RANK_PILL_STYLE}
                      >
                        {rank}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#dff6f7] truncate">
                    {titleStr}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Living 3D Library Squid Start Button + Instant Resume CTA + Secondary New Game */}
        <div className="mt-4 [@media(max-height:560px)]:mt-2 ml-2 sm:ml-6 flex flex-wrap items-center gap-3 sm:gap-4 pointer-events-none">
          <button
            ref={squidWindowRef as React.RefObject<HTMLButtonElement>}
            type="button"
            data-start="true"
            data-testid="title-squid-window"
            aria-label={`${hasSuspendedBattle || hasSave ? dict.btnContinueDive : dict.btnStartDive} — ${dict.titleTapSquidHint}`}
            title={`${hasSuspendedBattle || hasSave ? dict.btnContinueDive : dict.btnStartDive} — ${dict.titleTapSquidHint}`}
            onMouseEnter={() => {
              onHoverSound?.();
              onSquidHoverChange?.(true);
            }}
            onMouseLeave={() => {
              onSquidHoverChange?.(false);
            }}
            onFocus={() => onSquidHoverChange?.(true)}
            onBlur={() => onSquidHoverChange?.(false)}
            onClick={(e) => {
              e.currentTarget.blur();
              onSquidHoverChange?.(false);
              onClickSound?.();
              onStart();
            }}
            className={`w-24 h-24 sm:w-28 sm:h-28 [@media(max-height:560px)]:w-20 [@media(max-height:560px)]:h-20 shrink-0 rounded-full bg-transparent border-0 p-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#99fff4]/70 ${interactiveClass}`}
          />

          {hasSuspendedBattle && (
            <button
              type="button"
              data-testid="title-continue-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onStart();
              }}
              className={`ui-jelly min-h-[44px] [@media(max-height:560px)]:min-h-[38px] px-4 py-2 rounded-[16px_8px_16px_10px] text-xs font-bold text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(38,232,212,0.3)] ${interactiveClass}`}
            >
              {suspendedChapter
                ? t(lang, 'btnResumeChapter', { chapter: suspendedChapter })
                : dict.btnContinueDive}
            </button>
          )}

          {(hasSave || hasSuspendedBattle) && (
            <button
              type="button"
              data-testid="title-newgame-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                setConfirmAction({ type: 'new_game' });
              }}
              className={`ui-jelly min-h-[44px] [@media(max-height:560px)]:min-h-[38px] px-4 py-2 rounded-[16px_8px_16px_10px] text-xs font-medium text-[#d2eff5] hover:text-[#ffffff] border border-[#26e8d4]/35 hover:border-[#26e8d4]/75 cursor-pointer whitespace-nowrap ${interactiveClass}`}
              style={NEW_GAME_BTN_STYLE}
            >
              {dict.btnNewGame}
            </button>
          )}
        </div>
      </div>

      {confirmAction && visible && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-auto"
          style={CONFIRM_BACKDROP_STYLE}
        >
          <div
            role="dialog"
            aria-modal="true"
            data-testid="title-confirm-dialog"
            className="w-full max-w-sm rounded border border-[#26e8d4]/30 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.8)]"
            style={CONFIRM_DIALOG_STYLE}
          >
            <h3 className="text-sm sm:text-base font-bold text-[#f0fffd]">
              {dict.confirmDestructiveTitle}
            </h3>
            <p className="mt-1.5 text-xs text-[#a8d5e0] leading-relaxed">
              {confirmAction.type === 'new_game'
                ? dict.confirmNewGameDesc
                : t(lang, 'confirmSwitchChapterDesc', {
                    chapter: confirmAction.chapter,
                    activeChapter: suspendedChapter ?? 1,
                  })}
            </p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="title-confirm-cancel-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  setConfirmAction(null);
                }}
                className="px-3 py-1.5 rounded text-xs font-semibold text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer"
              >
                {dict.btnCancel}
              </button>
              <button
                type="button"
                data-testid="title-confirm-proceed-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action.type === 'new_game') {
                    onNewGame();
                  } else {
                    onStartChapter(action.chapter);
                  }
                }}
                className="px-3 py-1.5 rounded text-xs font-bold text-[#031d29] bg-[#ff8a5b] hover:bg-[#ffa57f] cursor-pointer"
              >
                {dict.btnConfirmProceed}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar: Compact Nautilus Music Controls (Mobile & Desktop) + Desktop Control Hint */}
      <div
        className={`relative flex flex-wrap items-center justify-between gap-2 ${interactiveClass}`}
      >
        <NautilusMusicPlayer
          variant="menu"
          language={lang}
          trackIndex={musicTrackIndex}
          isPlaying={musicPlaying}
          muted={muted}
          musicVolume={gameSettings.musicVolume}
          onTogglePlay={handleMusicTogglePlay}
          onPrevTrack={handleMusicPrev}
          onNextTrack={handleMusicNext}
          onSelectTrack={handleMusicSelect}
          onToggleMute={handleMusicToggleMute}
          onChangeVolume={handleMusicVolume}
          onHoverSound={onHoverSound}
          onClickSound={onClickSound}
        />

        <div className="hidden lg:flex items-center gap-3 text-xs text-[#91c4d2] tracking-wide hud-text-shadow ms-auto pointer-events-none">
          <span className="truncate">{dict.titleControlLine}</span>
          <span className="text-[#74e9dc]/90 font-medium whitespace-nowrap">
            {dict.titleHintHeroClick}
          </span>
        </div>
      </div>
    </div>
  );
});
