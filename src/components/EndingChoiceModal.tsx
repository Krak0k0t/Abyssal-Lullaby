import React, { useMemo } from 'react';
import { getLocale } from '../game/i18n';
import { EndingId, getEndingInfoText } from '../game/storyExpansion';

interface EndingChoiceModalProps {
  open: boolean;
  language: string;
  chosenEnding: EndingId | null;
  unlockedEndings: EndingId[];
  onChooseEnding: (ending: EndingId) => void;
  onHoverSound?: () => void;
  onClickSound?: () => void;
}

const ENDING_OPTIONS: ReadonlyArray<{
  id: EndingId;
  accentBorder: string;
  accentText: string;
  ctaBg: string;
}> = [
  {
    id: 'harmony',
    accentBorder: 'border-[#26e8d4]/45',
    accentText: 'text-[#8ef7ec]',
    ctaBg: 'bg-[#26e8d4] hover:bg-[#5ef7e6] text-[#031d29]',
  },
  {
    id: 'beacon',
    accentBorder: 'border-[#f5cf6e]/50',
    accentText: 'text-[#ffe6a3]',
    ctaBg: 'bg-[#f5cf6e] hover:bg-[#ffe18c] text-[#1a1404]',
  },
];

const ENDING_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.8)' };
const ENDING_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.97)' };
const ENDING_CARD_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.86)' };

export const EndingChoiceModal: React.FC<EndingChoiceModalProps> = React.memo(({
  open,
  language,
  chosenEnding,
  unlockedEndings,
  onChooseEnding,
  onHoverSound,
  onClickSound,
}) => {
  const dict = useMemo(() => getLocale(language), [language]);
  const endingEntries = useMemo(() => {
    const unlockedSet = new Set(unlockedEndings);
    return ENDING_OPTIONS.map((opt) => ({
      opt,
      info: getEndingInfoText(opt.id, language),
      alreadyUnlocked: unlockedSet.has(opt.id) || chosenEnding === opt.id,
    }));
  }, [language, unlockedEndings, chosenEnding]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={ENDING_BACKDROP_STYLE}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ending-choice-title"
        data-testid="ending-choice-modal"
        className="w-full max-w-2xl max-h-[calc(100dvh-20px)] overflow-y-auto rounded border border-[#26e8d4]/30 p-4 sm:p-5 shadow-[0_20px_56px_rgba(0,0,0,0.82)]"
        style={ENDING_DIALOG_STYLE}
      >
        <div className="text-[11px] uppercase tracking-[0.14em] text-[#26e8d4] font-semibold">
          {dict.endingModalEyebrow}
        </div>
        <h2
          id="ending-choice-title"
          className="mt-1 text-lg sm:text-xl font-bold text-[#f0fffd] leading-tight"
        >
          {dict.endingModalTitle}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#a8d5e0] leading-relaxed">
          {dict.endingModalDesc}
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {endingEntries.map(({ opt, info, alreadyUnlocked }) => {
            return (
              <div
                key={opt.id}
                className={`flex flex-col justify-between rounded border ${opt.accentBorder} p-3.5`}
                style={ENDING_CARD_STYLE}
              >
                <div>
                  <div className={`text-[11px] font-semibold ${opt.accentText}`}>
                    {info.subtitle}
                    {alreadyUnlocked ? ` · ✓` : ''}
                  </div>
                  <h3 className="mt-1 text-sm sm:text-base font-bold text-[#f0fffd] leading-snug">
                    {info.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9ecad4] leading-relaxed">
                    {info.desc}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid={`ending-choice-${opt.id}`}
                  onMouseEnter={() => onHoverSound?.()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onClickSound?.();
                    onChooseEnding(opt.id);
                  }}
                  className={`mt-4 w-full py-2 px-4 rounded text-xs sm:text-sm font-bold cursor-pointer transition-colors ${opt.ctaBg}`}
                >
                  {dict.endingChooseBtn}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
