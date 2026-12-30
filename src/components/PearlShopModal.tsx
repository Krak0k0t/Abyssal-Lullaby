import React, { useEffect, useMemo, useState } from 'react';
import {
  GLOW_SKINS,
  GlowSkinId,
  HIDEOUT_UPGRADES,
} from '../game/campaign';
import { getLocale, t } from '../game/i18n';
import { useCompactViewport } from '../hooks/useCompactViewport';

const SHOP_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.8)' };
const SHOP_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.97)' };
const SHOP_ITEM_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.8)' };

interface PearlShopModalProps {
  open: boolean;
  language: string;
  pearls: number;
  activeSkin: GlowSkinId;
  unlockedSkins: GlowSkinId[];
  upgrades: string[];
  onSelectOrBuySkin: (skinId: GlowSkinId) => void;
  onBuyUpgrade: (upgradeId: 'coral_veil' | 'silent_fins') => void;
  onClose: () => void;
}

const SKIN_ORDER: GlowSkinId[] = ['turquoise', 'pearl', 'charcoal'];

function getSkinLocale(dict: ReturnType<typeof getLocale>, skinId: GlowSkinId) {
  if (skinId === 'pearl') return { name: dict.skinPearlName, desc: dict.skinPearlDesc };
  if (skinId === 'charcoal') return { name: dict.skinCharcoalName, desc: dict.skinCharcoalDesc };
  return { name: dict.skinTurquoiseName, desc: dict.skinTurquoiseDesc };
}

function getUpgradeLocale(dict: ReturnType<typeof getLocale>, id: 'coral_veil' | 'silent_fins') {
  if (id === 'coral_veil') return { name: dict.upgCoralName, desc: dict.upgCoralDesc };
  return { name: dict.upgFinsName, desc: dict.upgFinsDesc };
}

export const PearlShopModal: React.FC<PearlShopModalProps> = React.memo(({
  open,
  language,
  pearls,
  activeSkin,
  unlockedSkins,
  upgrades,
  onSelectOrBuySkin,
  onBuyUpgrade,
  onClose,
}) => {
  const [page, setPage] = useState(0);
  const { isShort } = useCompactViewport();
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

  if (!open) return null;

  // Fits cleanly in 1 single window on desktop and portrait mobile; paginate via Next only on short screens
  const totalPages = isShort ? 2 : 1;
  const safePage = Math.min(page, totalPages - 1);
  const showSkins = !isShort || safePage === 0;
  const showUpgrades = !isShort || safePage === 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3"
      style={SHOP_BACKDROP_STYLE}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pearl-shop-title"
        data-testid="pearl-shop-dialog"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[calc(100dvh-16px)] overflow-hidden rounded border border-[#26e8d4]/20 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.78)]"
        style={SHOP_DIALOG_STYLE}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-baseline gap-2">
            <h2
              id="pearl-shop-title"
              className="text-sm sm:text-base font-bold text-[#f0fffd] truncate leading-tight"
            >
              {dict.shopTitle}
            </h2>
            {totalPages > 1 && (
              <span className="text-[11px] font-semibold tabular-nums text-[#7ed6ce] shrink-0">
                {safePage + 1}/{totalPages}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="px-2 py-0.5 rounded text-xs font-bold tabular-nums text-[#fff5d9] bg-[#142029]"
              data-testid="shop-pearls-balance"
            >
              {dict.hudPearls}: {pearls}
            </span>
            <button
              type="button"
              aria-label={dict.btnDone}
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded bg-[#082c40] text-xs text-[#bdebf2] hover:text-[#ffffff] cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Glow Skins */}
        {showSkins && (
          <div className="mt-2">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7ed6ce]">
              {dict.shopSkinsTitle}
            </div>
            <div className="mt-1 grid grid-cols-1 sm:grid-cols-3 gap-1">
              {SKIN_ORDER.map((skinId) => {
                const skin = GLOW_SKINS[skinId];
                const loc = getSkinLocale(dict, skinId);
                const isUnlocked = unlockedSkins.includes(skinId);
                const isActive = activeSkin === skinId;
                const canAfford = pearls >= skin.cost;

                return (
                  <div
                    key={skinId}
                    className={`flex sm:flex-col items-center sm:items-stretch justify-between gap-2 sm:gap-1.5 p-1.5 rounded ${
                      isActive ? 'ring-1 ring-[#26e8d4]/60' : ''
                    }`}
                    style={SHOP_ITEM_STYLE}
                  >
                    <div className="flex items-center sm:items-start gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: skin.color }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#ebfffe] truncate leading-tight">
                          {loc.name}
                        </div>
                        <div className="text-[11px] text-[#89bcc9] leading-tight line-clamp-2">
                          {loc.desc}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`shop-skin-${skinId}`}
                      disabled={isActive || (!isUnlocked && !canAfford)}
                      onClick={() => onSelectOrBuySkin(skinId)}
                      className={`shrink-0 sm:w-full px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#174d5e] text-[#99fff4] cursor-default'
                          : isUnlocked
                            ? 'bg-[#26e8d4] text-[#031d29] hover:bg-[#5ef7e6] cursor-pointer'
                            : canAfford
                              ? 'bg-[#e8cf8e] text-[#1c1607] hover:bg-[#f5df9f] cursor-pointer'
                              : 'bg-[#102b3b] text-[#5e8594] cursor-not-allowed'
                      }`}
                    >
                      {isActive
                        ? dict.shopActive
                        : isUnlocked
                          ? dict.shopEquip
                          : t(language, 'shopUnlock', { cost: skin.cost })}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Hideout Upgrades */}
        {showUpgrades && (
          <div className="mt-2">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7ed6ce]">
              {dict.shopUpgradesTitle}
            </div>
            <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-1">
              {HIDEOUT_UPGRADES.map((upg) => {
                const loc = getUpgradeLocale(dict, upg.id);
                const owned = upgrades.includes(upg.id);
                const canAfford = pearls >= upg.cost;

                return (
                  <div
                    key={upg.id}
                    className={`flex sm:flex-col items-center sm:items-stretch justify-between gap-2 sm:gap-1.5 p-1.5 rounded ${
                      owned ? 'ring-1 ring-[#26e8d4]/55' : ''
                    }`}
                    style={SHOP_ITEM_STYLE}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#ebfffe] leading-tight truncate">
                        {loc.name}
                      </div>
                      <div className="text-[11px] text-[#89bcc9] leading-tight line-clamp-2">
                        {loc.desc}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`shop-upgrade-${upg.id}`}
                      disabled={owned || !canAfford}
                      onClick={() => onBuyUpgrade(upg.id)}
                      className={`shrink-0 sm:w-full px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        owned
                          ? 'bg-[#174d5e] text-[#99fff4] cursor-default'
                          : canAfford
                            ? 'bg-[#e8cf8e] text-[#1c1607] hover:bg-[#f5df9f] cursor-pointer'
                            : 'bg-[#102b3b] text-[#5e8594] cursor-not-allowed'
                      }`}
                    >
                      {owned
                        ? dict.shopOwned
                        : t(language, 'shopBuy', { cost: upg.cost })}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-2">
          {totalPages > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="shop-back-btn"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1 rounded text-xs font-semibold text-[#bdebf2] bg-[#082c40] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                ← {dict.btnBack}
              </button>
              <button
                type="button"
                data-testid="shop-next-btn"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="px-3 py-1 rounded text-xs font-semibold text-[#031d29] bg-[#5ef7e6] hover:bg-[#99fff4] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                {dict.btnNext} →
              </button>
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            data-testid="shop-close-btn"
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
