import React, { useEffect, useMemo, useState } from 'react';
import { getLocale, t } from '../game/i18n';
import {
  CODEX_ENTRIES,
  CodexEntryConfig,
  getCodexEntryText,
  getLoreRelicText,
  getRelicBoonState,
  isCodexEntryUnlocked,
  LORE_RELIC_LIST,
} from '../game/lore';
import {
  ALLY_QUEST_LIST,
  AllyQuestId,
  EndingId,
  getAllyQuestText,
  getEndingInfoText,
} from '../game/storyExpansion';
import {
  getArchiveEvidenceText,
  SILENCE_ARCHIVE_EVIDENCE,
} from '../game/openingSequence';
import { useCompactViewport } from '../hooks/useCompactViewport';

const JOURNAL_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.8)' };
const JOURNAL_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.97)' };
const JOURNAL_CARD_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.8)' };
const JOURNAL_SUMMARY_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.85)' };

interface LoreJournalModalProps {
  open: boolean;
  language: string;
  highestChapter: number;
  collectedRelicIds: string[];
  npcsMet: string[];
  allyQuests?: AllyQuestId[];
  awakenedShrinesCount?: number;
  totalShrinesCount?: number;
  secretTempleUnlocked?: boolean;
  unlockedEndings?: EndingId[];
  archiveEvidenceIds?: string[];
  onEnterSecretTemple?: () => void;
  onClose: () => void;
}

const CodexIcon: React.FC<{ kind: CodexEntryConfig['iconKind']; unlocked: boolean }> = React.memo(({
  kind,
  unlocked,
}) => {
  const stroke = unlocked ? '#5ef7e6' : '#3a6273';
  const fill = unlocked ? '#0c3b4d' : '#061b28';
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="4" fill={fill} stroke={stroke} strokeWidth="1.5" />
      {kind === 'jelly' && (
        <>
          <path d="M9 17c0-5 18-5 18 0H9z" fill={stroke} opacity="0.85" />
          <path d="M13 18v8M18 18v9M23 18v8" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'squid' && (
        <path d="M18 7l6 11-3 2 2 8-5-3-5 3 2-8-3-2 6-11z" fill={unlocked ? '#ff7c7c' : stroke} opacity="0.9" />
      )}
      {kind === 'octopus' && (
        <>
          <circle cx="18" cy="14" r="6" fill={stroke} opacity="0.85" />
          <path d="M11 20c-1 5 2 7 3 7M16 20v8M20 20v8M25 20c1 5-2 7-3 7" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'puffer' && (
        <>
          <circle cx="18" cy="18" r="7" fill={unlocked ? '#f5cf6e' : stroke} opacity="0.9" />
          <path d="M18 8v3M18 25v3M8 18h3M25 18h3" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'crab' && (
        <>
          <ellipse cx="18" cy="20" rx="7" ry="5" fill={stroke} opacity="0.85" />
          <path d="M10 15l3 3M26 15l-3 3M9 22l4-1M27 22l-4-1" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'turtle' && (
        <>
          <ellipse cx="18" cy="18" rx="6" ry="8" fill={stroke} opacity="0.85" />
          <path d="M11 14l-3-2M25 14l3-2M12 24l-3 3M24 24l3 3" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'angler' && (
        <>
          <ellipse cx="18" cy="20" rx="7" ry="6" fill={stroke} opacity="0.82" />
          <path d="M18 14c0-5 5-6 8-4" fill="none" stroke="#ffb86c" strokeWidth="1.6" />
          <circle cx="27" cy="11" r="2" fill="#ffd98a" />
        </>
      )}
      {kind === 'whale' && (
        <path d="M7 20c3-7 13-8 19-3l3-3v8l-3-2c-5 4-14 4-19 0z" fill={stroke} opacity="0.88" />
      )}
      {kind === 'parrot' && (
        <>
          <ellipse cx="17" cy="19" rx="7" ry="5" fill={unlocked ? '#ffd27d' : stroke} opacity="0.9" />
          <path d="M24 18l4 1-3 3" fill="#ff8f59" />
        </>
      )}
      {kind === 'egg' && (
        <circle cx="18" cy="18" r="7" fill={stroke} opacity="0.9" />
      )}
    </svg>
  );
});

export const LoreJournalModal: React.FC<LoreJournalModalProps> = React.memo(({
  open,
  language,
  highestChapter,
  collectedRelicIds,
  npcsMet,
  allyQuests = [],
  awakenedShrinesCount = 0,
  totalShrinesCount = 15,
  secretTempleUnlocked = false,
  unlockedEndings = [],
  archiveEvidenceIds = [],
  onEnterSecretTemple,
  onClose,
}) => {
  const [tab, setTab] = useState<'relics' | 'codex' | 'allies'>('relics');
  const [page, setPage] = useState(0);
  const { isShort, isNarrow } = useCompactViewport();
  const dict = useMemo(() => getLocale(language), [language]);

  useEffect(() => {
    if (!open) {
      setPage(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  const unlockedCodexCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < CODEX_ENTRIES.length; i++) {
      if (isCodexEntryUnlocked(CODEX_ENTRIES[i], highestChapter, npcsMet)) count++;
    }
    return count;
  }, [highestChapter, npcsMet]);
  const boons = useMemo(() => getRelicBoonState(collectedRelicIds), [collectedRelicIds]);
  const collectedRelicSet = useMemo(() => new Set(collectedRelicIds), [collectedRelicIds]);
  const archiveEvidenceSet = useMemo(() => new Set(archiveEvidenceIds), [archiveEvidenceIds]);
  const allyQuestSet = useMemo(() => new Set(allyQuests), [allyQuests]);
  const unlockedEndingsText = useMemo(() => {
    if (unlockedEndings.length === 0) return '';
    let out = '';
    for (let i = 0; i < unlockedEndings.length; i++) {
      if (i > 0) out += ' / ';
      out += getEndingInfoText(unlockedEndings[i], language).title;
    }
    return out;
  }, [unlockedEndings, language]);

  if (!open) return null;

  const pageSize = isShort ? 2 : isNarrow ? 5 : 6;
  const itemsCount =
    tab === 'relics'
      ? LORE_RELIC_LIST.length
      : tab === 'codex'
        ? CODEX_ENTRIES.length
        : ALLY_QUEST_LIST.length;
  const totalPages = Math.max(1, Math.ceil(itemsCount / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const startIdx = safePage * pageSize;

  const visibleRelics = LORE_RELIC_LIST.slice(startIdx, startIdx + pageSize);
  const visibleCodex = CODEX_ENTRIES.slice(startIdx, startIdx + pageSize);
  const visibleAllies = ALLY_QUEST_LIST.slice(startIdx, startIdx + pageSize);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3"
      style={JOURNAL_BACKDROP_STYLE}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lore-journal-title"
        data-testid="lore-journal-dialog"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-hidden flex flex-col rounded border border-[#26e8d4]/20 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.78)]"
        style={JOURNAL_DIALOG_STYLE}
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-baseline gap-2">
            <h2
              id="lore-journal-title"
              className="text-sm sm:text-base font-bold text-[#f0fffd] truncate leading-tight"
            >
              {dict.journalTitle}
            </h2>
            <span className="text-[11px] font-medium text-[#fff5d9] tabular-nums shrink-0">
              {t(language, 'journalCollectedCount', {
                count:
                  tab === 'relics'
                    ? collectedRelicIds.length
                    : tab === 'codex'
                      ? unlockedCodexCount
                      : allyQuests.length,
                total:
                  tab === 'relics'
                    ? LORE_RELIC_LIST.length
                    : tab === 'codex'
                      ? CODEX_ENTRIES.length
                      : ALLY_QUEST_LIST.length,
              })}
            </span>
          </div>

          <button
            type="button"
            aria-label={dict.btnDone}
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded bg-[#082c40] text-xs text-[#bdebf2] hover:text-[#ffffff] cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Slim Tabs + Compact 1-Line Ancestral Boons Tier Strip */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="journal-tab-relics"
              onClick={() => {
                setTab('relics');
                setPage(0);
              }}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'relics'
                  ? 'bg-[#26e8d4] text-[#031d29]'
                  : 'text-[#a5d9e3] bg-[#072233] hover:text-[#ffffff]'
              }`}
            >
              {dict.journalTabRelics} ({collectedRelicIds.length}/{LORE_RELIC_LIST.length})
            </button>

            <button
              type="button"
              data-testid="journal-tab-codex"
              onClick={() => {
                setTab('codex');
                setPage(0);
              }}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'codex'
                  ? 'bg-[#26e8d4] text-[#031d29]'
                  : 'text-[#a5d9e3] bg-[#072233] hover:text-[#ffffff]'
              }`}
            >
              {dict.journalTabCodex} ({unlockedCodexCount}/{CODEX_ENTRIES.length})
            </button>

            <button
              type="button"
              data-testid="journal-tab-allies"
              onClick={() => {
                setTab('allies');
                setPage(0);
              }}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'allies'
                  ? 'bg-[#26e8d4] text-[#031d29]'
                  : 'text-[#a5d9e3] bg-[#072233] hover:text-[#ffffff]'
              }`}
            >
              {dict.journalTabAllies} ({allyQuests.length}/{ALLY_QUEST_LIST.length})
            </button>
          </div>

          <div
            data-testid="journal-boons-strip"
            className="flex items-center gap-1 text-[10px] leading-none"
          >
            <span className="text-[#7ed6ce] font-semibold uppercase tracking-wider hidden sm:inline me-0.5">
              {dict.journalBoonsLabel}:
            </span>
            {[
              { active: boons.tier1Unlocked, name: dict.boonTier1Name, desc: dict.boonTier1Desc },
              { active: boons.tier2Unlocked, name: dict.boonTier2Name, desc: dict.boonTier2Desc },
              { active: boons.tier3Unlocked, name: dict.boonTier3Name, desc: dict.boonTier3Desc },
            ].map((b, idx) => (
              <span
                key={idx}
                title={b.desc}
                className={`px-1.5 py-1 rounded border truncate max-w-[115px] ${
                  b.active
                    ? 'border-[#f5cf6e]/65 bg-[#1b3634] text-[#ffe9a8] font-semibold'
                    : 'border-[#1d4357]/60 bg-[#061c29] text-[#6d9cad]'
                }`}
              >
                {b.name}
              </span>
            ))}
          </div>
        </div>

        {tab === 'allies' && (
          <div className="mt-1.5 text-[11px] text-[#98cdd9] leading-tight shrink-0">
            {dict.journalAlliesSubtitle}
          </div>
        )}

        {/* Paginated Dense 2-Column Grid without heavy inner frames */}
        <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 overflow-y-auto">
          {tab === 'relics'
            ? visibleRelics.map((relic) => {
                const found = collectedRelicSet.has(relic.id);
                const chShort = dict[`chapter${relic.chapter}Short` as keyof typeof dict];
                const chTitle = dict[`chapter${relic.chapter}Title` as keyof typeof dict];
                const loc = getLoreRelicText(relic, language);
                return (
                  <div
                    key={relic.id}
                    className={`p-1.5 rounded ${found ? 'ring-1 ring-[#e8cf8e]/40' : ''}`}
                    style={JOURNAL_CARD_STYLE}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#7ed6ce] truncate">
                        {chShort} · {chTitle}
                      </span>
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{
                          backgroundColor: found ? relic.tintHex : '#1b3e4f',
                        }}
                      />
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#ebfffe] truncate leading-tight">
                      {found ? loc.title : '???'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#89bcc9] leading-tight line-clamp-2">
                      {found ? loc.body : dict.journalLockedRelic}
                    </div>
                  </div>
                );
              })
            : tab === 'codex'
              ? visibleCodex.map((entry) => {
                  const unlocked = isCodexEntryUnlocked(entry, highestChapter, npcsMet);
                  const loc = getCodexEntryText(entry, language);
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-start gap-2 p-1.5 rounded ${
                        unlocked ? 'ring-1 ring-[#26e8d4]/35' : ''
                      }`}
                      style={JOURNAL_CARD_STYLE}
                    >
                      <CodexIcon kind={entry.iconKind} unlocked={unlocked} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] uppercase tracking-wider text-[#7ed6ce] truncate leading-none">
                          {unlocked ? loc.subtitle : '—'}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-[#ebfffe] truncate leading-tight">
                          {unlocked ? loc.title : '???'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#89bcc9] leading-tight line-clamp-2">
                          {unlocked ? loc.body : dict.journalLockedCodex}
                        </div>
                      </div>
                    </div>
                  );
                })
              : visibleAllies.map((quest) => {
                  const done = allyQuestSet.has(quest.id);
                  const loc = getAllyQuestText(quest, language);
                  const chShort = dict[`chapter${quest.chapterHint}Short` as keyof typeof dict];
                  return (
                    <div
                      key={quest.id}
                      data-testid={`ally-quest-card-${quest.id}`}
                      className={`p-1.5 rounded ${done ? 'ring-1 ring-[#5ef7e6]/45' : ''}`}
                      style={JOURNAL_CARD_STYLE}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="uppercase tracking-wider text-[#7ed6ce] truncate">
                          {chShort}
                        </span>
                        <span
                          className={`font-semibold shrink-0 ${
                            done ? 'text-[#5ef7e6]' : 'text-[#89bcc9]'
                          }`}
                        >
                          {done ? dict.allyQuestCompletedTag : dict.allyQuestActiveTag}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[#ebfffe] truncate leading-snug">
                        {loc.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#89bcc9] leading-snug line-clamp-2">
                        {loc.desc}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#ffe7a3] truncate">
                        {loc.perk}
                      </div>
                    </div>
                  );
                })}
        </div>

        {tab === 'relics' && (
          <div
            data-testid="journal-silence-archive"
            className="mt-1.5 px-2 py-1.5 rounded border border-[#26e8d4]/20 shrink-0"
            style={JOURNAL_SUMMARY_STYLE}
          >
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold uppercase tracking-wider text-[#7deef0]">
                {dict.journalArchiveLabel}
              </span>
              <span className="tabular-nums text-[#bcebf2]">
                {archiveEvidenceIds.length}/{SILENCE_ARCHIVE_EVIDENCE.length}
              </span>
            </div>
            {archiveEvidenceIds.length === 0 ? (
              <div className="mt-0.5 text-[11px] text-[#89bcc9] leading-tight">
                {dict.journalArchiveEmpty}
              </div>
            ) : (
              <div className="mt-1 grid grid-cols-1 sm:grid-cols-3 gap-1">
                {SILENCE_ARCHIVE_EVIDENCE.map((ev) => {
                  const found = archiveEvidenceSet.has(ev.id);
                  const txt = getArchiveEvidenceText(ev, language);
                  return (
                    <div
                      key={ev.id}
                      data-testid={`archive-card-${ev.id}`}
                      className={`p-1 rounded text-[10px] leading-tight ${
                        found ? 'ring-1 ring-[#7deef0]/40 bg-[#072638]' : 'bg-[#041826]/70 opacity-60'
                      }`}
                    >
                      <div className="font-semibold text-[#ebfffe] truncate">
                        {found ? txt.title : '???'}
                      </div>
                      {found && (
                        <>
                          <div className="mt-0.5 text-[#9bc8d4] line-clamp-2">{txt.summary}</div>
                          <div className="mt-0.5 text-[#ffe6a3] italic line-clamp-1">
                            {txt.question}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'allies' && (
          <div
            data-testid="journal-saga-summary"
            className="mt-1.5 px-2 py-1.5 rounded flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0"
            style={JOURNAL_SUMMARY_STYLE}
          >
            <div className="min-w-0 flex-1 text-[#bcebf2] leading-snug">
              <span className="font-semibold text-[#7ed6ce]">
                {dict.journalShrineChronicles}:{' '}
                <span className="tabular-nums text-[#ebfffe]">
                  {awakenedShrinesCount}/{totalShrinesCount}
                </span>
              </span>
              {unlockedEndingsText && (
                <span>
                  {' · '}
                  <span className="text-[#ffe7a3] font-semibold">
                    {dict.journalEndingsTitle}:{' '}
                    {unlockedEndingsText}
                  </span>
                </span>
              )}
              <div className="mt-0.5 text-[10px] text-[#9ecad4]">
                {secretTempleUnlocked
                  ? dict.journalSecretTempleReady
                  : dict.journalSecretTempleLocked}
              </div>
            </div>

            {secretTempleUnlocked && onEnterSecretTemple && (
              <button
                type="button"
                data-testid="btn-enter-secret-temple"
                onClick={() => {
                  onClose();
                  onEnterSecretTemple();
                }}
                className="px-3 py-1.5 rounded text-xs font-bold text-[#1a1404] bg-[#f5cf6e] hover:bg-[#ffe18c] cursor-pointer shrink-0"
              >
                {dict.btnEnterSecretTemple}
              </button>
            )}
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="journal-back-btn"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-2.5 py-1 rounded text-xs font-semibold text-[#bdebf2] bg-[#082c40] disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              ← {dict.btnBack}
            </button>
            <span className="text-xs font-semibold tabular-nums text-[#8ec1cf] px-1">
              {safePage + 1}/{totalPages}
            </span>
            <button
              type="button"
              data-testid="journal-next-btn"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1 rounded text-xs font-semibold text-[#031d29] bg-[#5ef7e6] hover:bg-[#99fff4] disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              {dict.btnNext} →
            </button>
          </div>

          <button
            type="button"
            data-testid="journal-close-btn"
            onClick={onClose}
            className="px-4 py-1 rounded text-xs font-semibold text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
          >
            {dict.btnDone}
          </button>
        </div>
      </div>
    </div>
  );
});
