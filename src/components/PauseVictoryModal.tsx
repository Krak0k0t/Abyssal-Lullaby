import React, { useEffect, useMemo, useState } from 'react';
import { getLocale, t } from '../game/i18n';
import { getEndingInfoText } from '../game/storyExpansion';
import { HUDSnapshot } from '../game/UnderwaterEngine';

const PAUSE_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.74)' };
const PAUSE_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.96)' };
const PAUSE_STATS_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.82)' };
const PAUSE_BONUS_STYLE: React.CSSProperties = { backgroundColor: 'rgba(38, 29, 10, 0.88)' };
const PAUSE_MASTERY_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 24, 41, 0.82)' };
const PAUSE_CONFIRM_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.72)' };

interface PauseVictoryModalProps {
  hud: HUDSnapshot;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onNextChapter: () => void;
  onOpenControls: () => void;
  onOpenShop: () => void;
  onOpenJournal: () => void;
  onRespawn: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onHoverSound?: () => void;
  onClickSound?: () => void;
}

export const PauseVictoryModal: React.FC<PauseVictoryModalProps> = React.memo(({
  hud,
  isFullscreen,
  onToggleFullscreen,
  onResume,
  onNextChapter,
  onOpenControls,
  onOpenShop,
  onOpenJournal,
  onRespawn,
  onRestart,
  onTitle,
  onHoverSound,
  onClickSound,
}) => {
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);

  useEffect(() => {
    if (hud.screenState !== 'paused') {
      setConfirmRestartOpen(false);
    }
  }, [hud.screenState]);

  const lang = hud.gameSettings.language;
  const dict = useMemo(() => getLocale(lang), [lang]);

  if (hud.screenState !== 'paused' && hud.screenState !== 'gameover') {
    return null;
  }
  const isVictory = hud.screenState === 'gameover' && hud.outcome === 'victory';
  const isDefeat = hud.screenState === 'gameover' && hud.outcome === 'defeat';
  const hasNextChapter =
    isVictory &&
    ((hud.chapter >= 1 && hud.chapter < 14) ||
      (hud.chapter === 14 && hud.secretTempleUnlocked));

  const ch15EndingInfo =
    isVictory && hud.chapter === 15 && hud.chosenEnding
      ? getEndingInfoText(hud.chosenEnding, lang)
      : null;

  const eyebrow = isVictory
    ? (dict[`ch${hud.chapter}CompleteLabel` as keyof typeof dict] ?? dict.ch1CompleteLabel)
    : isDefeat
      ? dict.modalDefeatEyebrow
      : dict.modalPauseEyebrow;

  const heading = isVictory
    ? (ch15EndingInfo?.title ??
      dict[`modalVictoryTitleCh${hud.chapter}` as keyof typeof dict] ??
      dict.modalVictoryTitleCh1)
    : isDefeat
      ? t(lang, 'modalDefeatTitle', { chapter: hud.chapterTitle })
      : hud.chapterTitle;

  const desc = isVictory
    ? (ch15EndingInfo?.desc ??
      dict[`modalVictoryDescCh${hud.chapter}` as keyof typeof dict] ??
      dict.modalVictoryDescCh1)
    : isDefeat
      ? dict.modalDefeatDesc
      : dict.modalPauseDesc;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-3"
      style={PAUSE_BACKDROP_STYLE}
    >
      <div
        role="dialog"
        aria-modal="true"
        data-testid="pause-victory-dialog"
        className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-hidden rounded border border-[#26e8d4]/20 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.75)]"
        style={PAUSE_DIALOG_STYLE}
      >
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#26e8d4] truncate leading-none">
            {eyebrow}
          </div>
          <h2 className="mt-0.5 text-sm sm:text-base font-bold text-[#f0fffd] truncate leading-tight">
            {heading}
          </h2>
        </div>

        <p className="mt-1 text-[11px] sm:text-xs text-[#a8d5e0] leading-snug line-clamp-2">
          {desc}
        </p>

        {/* Compact Single-Row Metrics Strip (No Heavy Borders) */}
        <div
          className={`mt-1.5 grid gap-1 rounded p-1.5 ${
            isVictory && hud.lastChapterRank ? 'grid-cols-4' : 'grid-cols-3'
          }`}
          style={PAUSE_STATS_STYLE}
        >
          <div className="flex items-baseline justify-between gap-1 px-1">
            <span className="text-[10px] uppercase text-[#73a8b8] truncate">
              {dict.statTime}
            </span>
            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#ebfffe] shrink-0">
              {hud.elapsedSec}
              {dict.hudSecUnit}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1 px-1">
            <span className="text-[10px] uppercase text-[#c9b78a] truncate">
              {dict.hudPearls}
            </span>
            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#fff5d9] shrink-0">
              {hud.pearls}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1 px-1">
            <span className="text-[10px] uppercase text-[#73a8b8] truncate">
              {isVictory ? dict.statMet : dict.statDeaths}
            </span>
            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#ebfffe] shrink-0">
              {isVictory ? `${hud.npcsMetCount}/${hud.npcsTotal}` : hud.totalDeaths}
            </span>
          </div>
          {isVictory && hud.lastChapterRank && (
            <div
              data-testid="victory-rank-card"
              className="flex items-baseline justify-between gap-1 px-1"
            >
              <span className="text-[10px] uppercase text-[#73a8b8] truncate">
                {dict.statRank}
              </span>
              <span
                className={`text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                  hud.lastChapterRank === 'S'
                    ? 'text-[#f5cf6e]'
                    : hud.lastChapterRank === 'A'
                      ? 'text-[#5ef7e6]'
                      : 'text-[#ebfffe]'
                }`}
              >
                {hud.lastChapterRank}
              </span>
            </div>
          )}
        </div>

        {isVictory && hud.awardedSRankBonus && (
          <div
            data-testid="victory-s-rank-bonus"
            className="mt-1 px-2 py-0.5 rounded text-[11px] font-semibold text-[#ffe8ad] text-center"
            style={PAUSE_BONUS_STYLE}
          >
            {dict.rankSBonus}
          </div>
        )}

        {isVictory && hud.lastChapterMastery && (
          <div
            data-testid="victory-mastery-bar"
            className="mt-1 px-2 py-1 rounded flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px]"
            style={PAUSE_MASTERY_STYLE}
          >
            <span className="font-bold text-[#f5cf6e] shrink-0">
              {dict.masteryTitle}: {hud.lastChapterMastery.starsEarned}/3
            </span>
            <div className="flex items-center gap-2 text-[#c8e7ed]">
              <span
                className={
                  hud.lastChapterMastery.zeroDamage ? 'text-[#5ef7e6]' : 'text-[#577c8a]'
                }
              >
                {hud.lastChapterMastery.zeroDamage ? '★' : '☆'} {dict.masteryGhost}
              </span>
              <span
                className={
                  hud.lastChapterMastery.allPearls ? 'text-[#5ef7e6]' : 'text-[#577c8a]'
                }
              >
                {hud.lastChapterMastery.allPearls ? '★' : '☆'} {dict.masteryPearls}
              </span>
              <span
                className={
                  hud.lastChapterMastery.relicFound ? 'text-[#5ef7e6]' : 'text-[#577c8a]'
                }
              >
                {hud.lastChapterMastery.relicFound ? '★' : '☆'} {dict.masteryRelic}
              </span>
            </div>
            {hud.awardedAllStarsBonus && (
              <span
                data-testid="victory-all-stars-bonus"
                className="font-bold text-[#ffe8ad] shrink-0"
              >
                {dict.masteryAllStarsBonus}
              </span>
            )}
          </div>
        )}

        {/* Primary CTA + Compact Multi-Column Secondary Grid */}
        <div className="mt-2 space-y-1">
          {hud.screenState === 'paused' && (
            <button
              type="button"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onResume();
              }}
              className="w-full py-1.5 rounded font-semibold text-xs sm:text-sm text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
            >
              {dict.btnResume}
            </button>
          )}

          {hasNextChapter && (
            <button
              type="button"
              data-start="true"
              data-testid="next-chapter-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onNextChapter();
              }}
              className="w-full py-1.5 rounded font-semibold text-xs sm:text-sm text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
            >
              {dict[`btnNextChapter${hud.chapter + 1}` as keyof typeof dict] ?? dict.btnNextChapter2}
            </button>
          )}

          {isDefeat && (
            <button
              type="button"
              data-start="true"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onRespawn();
              }}
              className="w-full py-1.5 rounded font-semibold text-xs sm:text-sm text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
            >
              {dict.btnRespawn}
            </button>
          )}

          {isVictory && !hasNextChapter && (
            <button
              type="button"
              data-start="true"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onRestart();
              }}
              className="w-full py-1.5 rounded font-semibold text-xs sm:text-sm text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
            >
              {dict.btnPlayAgain}
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {(hud.screenState === 'paused' || isVictory) && (
              <>
                <button
                  type="button"
                  data-testid={hud.screenState === 'paused' ? 'open-shop-pause-btn' : 'open-shop-victory-btn'}
                  onMouseEnter={() => onHoverSound?.()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onClickSound?.();
                    onOpenShop();
                  }}
                  className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#fff5d9] bg-[#142029] hover:bg-[#1e313d] cursor-pointer truncate"
                >
                  {t(lang, 'btnPearlShop', { pearls: hud.pearls })}
                </button>
                <button
                  type="button"
                  data-testid={hud.screenState === 'paused' ? 'open-journal-pause-btn' : 'open-journal-victory-btn'}
                  onMouseEnter={() => onHoverSound?.()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onClickSound?.();
                    onOpenJournal();
                  }}
                  className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer truncate"
                >
                  {dict.btnJournal}
                </button>
              </>
            )}

            {hud.screenState === 'paused' && (
              <button
                type="button"
                data-testid="open-controls-pause-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  onOpenControls();
                }}
                className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer truncate"
              >
                {dict.btnSettings}
              </button>
            )}

            <button
              type="button"
              data-testid="pause-fullscreen-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onToggleFullscreen();
              }}
              className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer truncate"
            >
              {isFullscreen ? dict.btnExitFullscreen : dict.btnFullscreen}
            </button>

            {(!isVictory || hasNextChapter) && (
              <button
                type="button"
                data-testid="pause-restart-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  if (hud.screenState === 'paused') {
                    setConfirmRestartOpen(true);
                  } else {
                    onRestart();
                  }
                }}
                className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer truncate"
              >
                {isVictory ? dict.btnPlayAgain : dict.btnRestartChapter}
              </button>
            )}

            <button
              type="button"
              data-testid="pause-menu-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={(e) => {
                e.currentTarget.blur();
                onClickSound?.();
                onTitle();
              }}
              className="py-1.5 px-2 rounded font-semibold text-[11px] text-[#9ecad4] bg-[#041826] hover:text-[#ebfffe] hover:bg-[#08263a] cursor-pointer truncate"
            >
              {dict.btnReturnMenu}
            </button>
          </div>
        </div>
      </div>

      {confirmRestartOpen && hud.screenState === 'paused' && (
        <div
          data-testid="pause-restart-confirm-dialog"
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={PAUSE_CONFIRM_BACKDROP_STYLE}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded border border-[#26e8d4]/30 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.8)]"
            style={PAUSE_DIALOG_STYLE}
          >
            <h3 className="text-sm sm:text-base font-bold text-[#f0fffd]">
              {dict.confirmDestructiveTitle}
            </h3>
            <p className="mt-1.5 text-xs text-[#a8d5e0] leading-relaxed">
              {dict.confirmRestartDesc}
            </p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="pause-restart-cancel-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  setConfirmRestartOpen(false);
                }}
                className="px-3 py-1.5 rounded text-xs font-semibold text-[#d4f7f4] bg-[#082c40] hover:bg-[#0e3f5b] cursor-pointer"
              >
                {dict.btnCancel}
              </button>
              <button
                type="button"
                data-testid="pause-restart-confirm-btn"
                onMouseEnter={() => onHoverSound?.()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClickSound?.();
                  setConfirmRestartOpen(false);
                  onRestart();
                }}
                className="px-3 py-1.5 rounded text-xs font-bold text-[#031d29] bg-[#ff8a5b] hover:bg-[#ffa57f] cursor-pointer"
              >
                {dict.btnConfirmProceed}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
