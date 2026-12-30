import React, { useEffect, useMemo, useState } from 'react';
import {
  ControlSettings,
  GameAction,
  MouseAction,
  MouseBinding,
  MouseLookMode,
  rebindKey,
} from '../game/controlSettings';
import {
  DifficultyId,
  GameSettings,
  GraphicsQualityId,
  TouchControlsMode,
} from '../game/gameSettings';
import {
  formatLocalizedKeyCode,
  formatLocalizedMouseBinding,
  getLocale,
  getLocalizedActionLabel,
  SUPPORTED_LANGUAGES,
  t,
} from '../game/i18n';
import { useCompactViewport } from '../hooks/useCompactViewport';

interface ControlsSettingsModalProps {
  open: boolean;
  controlSettings: ControlSettings;
  gameSettings: GameSettings;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onUpdateControls: (patch: Partial<ControlSettings>) => void;
  onUpdateGameSettings: (patch: Partial<GameSettings>) => void;
  onResetControls: () => void;
  onClose: () => void;
  onHoverSound?: () => void;
  onClickSound?: () => void;
}

const KEY_ACTIONS: GameAction[] = [
  'forward',
  'backward',
  'turnLeft',
  'turnRight',
  'ascend',
  'descend',
  'call',
  'dash',
  'stopFish',
  'pause',
  'restart',
  'mute',
  'fullscreen',
];

const MOUSE_ACTIONS: MouseAction[] = ['moveToPoint', 'holdSwim', 'interact'];
const MOUSE_BINDING_VALUES: MouseBinding[] = [
  'LMB',
  'DBL_LMB',
  'RMB',
  'MMB',
  'NONE',
];
const DIFFICULTIES: DifficultyId[] = ['calm', 'standard', 'abyssal'];
const QUALITIES: GraphicsQualityId[] = ['very_low', 'low', 'medium', 'high', 'ultra'];
const TOUCH_MODES: TouchControlsMode[] = ['auto', 'on', 'off'];

const SETTINGS_BACKDROP_STYLE: React.CSSProperties = { backgroundColor: 'rgba(2, 12, 20, 0.8)' };
const SETTINGS_DIALOG_STYLE: React.CSSProperties = { backgroundColor: 'rgba(5, 24, 37, 0.97)' };
const SETTINGS_ROW_STYLE: React.CSSProperties = { backgroundColor: 'rgba(4, 18, 29, 0.78)' };
const SETTINGS_SUBCARD_STYLE: React.CSSProperties = { backgroundColor: 'rgba(6, 28, 42, 0.78)' };
const SETTINGS_SELECT_STYLE: React.CSSProperties = { backgroundColor: '#072a3e' };

const ToggleRow: React.FC<{
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}> = React.memo(({ id, label, checked, disabled, onChange }) => (
  <label
    htmlFor={id}
    className={`flex items-center justify-between gap-2 py-1 px-2 rounded ${
      disabled
        ? 'opacity-45 cursor-not-allowed'
        : 'cursor-pointer hover:bg-[#082c40]/90'
    }`}
    style={SETTINGS_ROW_STYLE}
  >
    <span className="text-xs font-medium text-[#e6fcfb] leading-tight truncate">
      {label}
    </span>
    <input
      id={id}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="h-3.5 w-3.5 accent-[#26e8d4] shrink-0 cursor-pointer"
    />
  </label>
));

export const ControlsSettingsModal: React.FC<ControlsSettingsModalProps> = React.memo(({
  open,
  controlSettings,
  gameSettings,
  isFullscreen,
  onToggleFullscreen,
  onUpdateControls,
  onUpdateGameSettings,
  onResetControls,
  onClose,
  onHoverSound,
  onClickSound,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'controls'>('general');
  const [page, setPage] = useState(0);
  const [listeningAction, setListeningAction] = useState<GameAction | null>(null);
  const { isCompact, isShort } = useCompactViewport();

  const lang = gameSettings.language;
  const dict = useMemo(() => getLocale(lang), [lang]);

  useEffect(() => {
    if (!open) {
      setListeningAction(null);
      setActiveTab('general');
      setPage(0);
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (listeningAction) {
        e.stopPropagation();
        e.preventDefault();
        if (e.code === 'Escape') {
          setListeningAction(null);
          return;
        }
        const code = e.code || e.key;
        if (code) {
          const updated = rebindKey(
            controlSettings.keyBindings,
            listeningAction,
            code,
          );
          onUpdateControls({ keyBindings: updated });
          setListeningAction(null);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, listeningAction, controlSettings.keyBindings, onUpdateControls, onClose]);

  if (!open) return null;

  const handleMouseBindingChange = (action: MouseAction, binding: MouseBinding) => {
    const nextMouse = {
      ...controlSettings.mouseBindings,
      [action]: binding,
    };
    const patch: Partial<ControlSettings> = { mouseBindings: nextMouse };
    if (action === 'moveToPoint') {
      patch.doubleClickMove = binding !== 'NONE';
    } else if (action === 'holdSwim') {
      patch.lmbHoldToSwim = binding !== 'NONE';
    }
    onUpdateControls(patch);
  };

  const getMouseActionLabel = (action: MouseAction) => {
    if (action === 'moveToPoint') return dict.mActMoveToPoint;
    if (action === 'holdSwim') return dict.mActHoldSwim;
    return dict.mActInteract;
  };

  // Single-window first: General fits in 1 screen on both Desktop and Portrait Mobile;
  // paginate via "Next" only on short landscape viewports (<620px height).
  // Controls tab fits in 1 screen on Desktop, and splits cleanly into 2 dense pages on compact/mobile (3 if short).
  const totalPages =
    activeTab === 'general'
      ? isShort
        ? 2
        : 1
      : !isCompact
        ? 1
        : isShort
          ? 3
          : 2;
  const safePage = Math.min(page, totalPages - 1);

  const renderKeyRebindCard = (action: GameAction) => {
    const isListening = listeningAction === action;
    const currentCode = controlSettings.keyBindings[action];
    return (
      <div
        key={action}
        className="flex items-center justify-between gap-1 px-1.5 py-1 rounded"
        style={SETTINGS_SUBCARD_STYLE}
      >
        <span className="text-[10.5px] sm:text-[11px] text-[#d9f7f6] leading-tight">
          {getLocalizedActionLabel(action, lang)}
        </span>
        <button
          type="button"
          data-testid={`rebind-key-${action}`}
          onClick={() => {
            onClickSound?.();
            setListeningAction(isListening ? null : action);
          }}
          className={`px-1.5 py-0.5 min-w-[44px] rounded text-[11px] font-semibold tabular-nums cursor-pointer transition-colors shrink-0 ${
            isListening
              ? 'bg-[#26e8d4] text-[#031d29]'
              : 'text-[#99fff4] bg-[#041724] hover:text-[#ffffff]'
          }`}
        >
          {isListening
            ? dict.pressKeyPrompt
            : formatLocalizedKeyCode(currentCode, lang)}
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3"
      style={SETTINGS_BACKDROP_STYLE}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="controls-settings-title"
        data-testid="controls-settings-dialog"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[calc(100dvh-16px)] overflow-hidden rounded border border-[#26e8d4]/20 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.78)] flex flex-col"
        style={SETTINGS_DIALOG_STYLE}
      >
        {/* Compact Header + Tabs Row */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-baseline gap-2">
            <h2
              id="controls-settings-title"
              className="text-sm sm:text-base font-bold text-[#f0fffd] truncate leading-tight"
            >
              {dict.settingsTitle}
            </h2>
            {totalPages > 1 && (
              <span className="text-[11px] font-semibold tabular-nums text-[#7ed6ce] shrink-0">
                {safePage + 1}/{totalPages}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="settings-fullscreen-btn"
              onMouseEnter={() => onHoverSound?.()}
              onClick={() => {
                onClickSound?.();
                onToggleFullscreen();
              }}
              className="h-7 px-2 text-[11px] flex items-center justify-center rounded bg-[#082c40] text-[#bdebf2] hover:text-[#ffffff] cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? dict.btnExitFullscreen : dict.btnFullscreen}
            </button>
            <button
              type="button"
              aria-label={dict.btnDone}
              onClick={() => {
                onClickSound?.();
                onClose();
              }}
              className="w-7 h-7 flex items-center justify-center rounded bg-[#082c40] text-xs text-[#bdebf2] hover:text-[#ffffff] cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Slim Tab Switcher */}
        <div className="mt-1.5 flex items-center gap-1 border-b border-white/10 pb-1.5 shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'general'}
            data-testid="settings-tab-general"
            onClick={() => {
              onClickSound?.();
              setActiveTab('general');
              setPage(0);
            }}
            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'general'
                ? 'bg-[#26e8d4] text-[#031d29]'
                : 'text-[#bdebf2] hover:bg-[#0d354a]'
            }`}
          >
            {dict.tabGeneral}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            data-testid="settings-tab-controls"
            onClick={() => {
              onClickSound?.();
              setActiveTab('controls');
              setPage(0);
            }}
            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'controls'
                ? 'bg-[#26e8d4] text-[#031d29]'
                : 'text-[#bdebf2] hover:bg-[#0d354a]'
            }`}
          >
            {dict.tabControls}
          </button>
        </div>

        {/* GENERAL TAB */}
        {activeTab === 'general' && (
          <div className="mt-1.5 space-y-1">
            {(!isShort || safePage === 0) && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {/* Language */}
                  <div
                    className="p-1.5 rounded flex items-center justify-between gap-2"
                    style={SETTINGS_ROW_STYLE}
                  >
                    <label
                      htmlFor="settings-language-select"
                      className="text-[11px] font-medium text-[#e6fcfb] shrink-0"
                    >
                      {dict.labelLanguage}
                    </label>
                    <select
                      id="settings-language-select"
                      data-testid="settings-language-select"
                      value={lang}
                      onChange={(e) => {
                        onClickSound?.();
                        onUpdateGameSettings({ language: e.target.value });
                      }}
                      className="min-w-0 flex-1 rounded px-1.5 py-0.5 text-xs text-[#ebfffe] focus:outline-none cursor-pointer"
                      style={SETTINGS_SELECT_STYLE}
                    >
                      {SUPPORTED_LANGUAGES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nativeName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Touch Controls Mode */}
                  <div
                    className="p-1.5 rounded flex items-center justify-between gap-2"
                    style={SETTINGS_ROW_STYLE}
                  >
                    <span className="text-[11px] font-medium text-[#e6fcfb] leading-tight">
                      {dict.labelTouchControls}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {TOUCH_MODES.map((m) => {
                        const active = gameSettings.touchControls === m;
                        const label =
                          m === 'auto'
                            ? dict.touchAuto
                            : m === 'on'
                              ? dict.touchOn
                              : dict.touchOff;
                        return (
                          <button
                            key={m}
                            type="button"
                            data-testid={`settings-touch-${m}`}
                            onClick={() => {
                              onClickSound?.();
                              onUpdateGameSettings({ touchControls: m });
                            }}
                            className={`py-0.5 px-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#26e8d4] text-[#031d29]'
                                : 'bg-[#072a3e] text-[#bdebf2] hover:text-[#ffffff]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Difficulty */}
                <div
                  className="p-1.5 rounded"
                  style={SETTINGS_ROW_STYLE}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7ed6ce] mb-1 leading-none">
                    {dict.labelDifficulty}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {DIFFICULTIES.map((d) => {
                      const active = gameSettings.difficulty === d;
                      const name =
                        d === 'calm'
                          ? dict.diffCalmName
                          : d === 'abyssal'
                            ? dict.diffAbyssalName
                            : dict.diffStandardName;
                      const desc =
                        d === 'calm'
                          ? dict.diffCalmDesc
                          : d === 'abyssal'
                            ? dict.diffAbyssalDesc
                            : dict.diffStandardDesc;
                      return (
                        <button
                          key={d}
                          type="button"
                          data-testid={`settings-diff-${d}`}
                          onMouseEnter={() => onHoverSound?.()}
                          onClick={() => {
                            onClickSound?.();
                            onUpdateGameSettings({ difficulty: d });
                          }}
                          className={`px-2 py-1 rounded text-start cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#10495e] text-[#ffffff]'
                              : 'bg-[#062233] text-[#bdebf2] hover:bg-[#09324a]'
                          }`}
                        >
                          <div className="text-xs font-bold truncate leading-tight">
                            {name}
                          </div>
                          <div className="text-[10px] text-[#8ec1cf] leading-tight line-clamp-2">
                            {desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Graphics Quality */}
                <div
                  className="p-1.5 rounded"
                  style={SETTINGS_ROW_STYLE}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7ed6ce] mb-1 leading-none">
                    {dict.labelQuality}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                    {QUALITIES.map((q) => {
                      const active = gameSettings.graphicsQuality === q;
                      const label =
                        q === 'very_low'
                          ? dict.qualVeryLow
                          : q === 'low'
                            ? dict.qualLow
                            : q === 'medium'
                              ? dict.qualMedium
                              : q === 'high'
                                ? dict.qualHigh
                                : dict.qualUltra;
                      return (
                        <button
                          key={q}
                          type="button"
                          data-testid={`settings-quality-${q}`}
                          onMouseEnter={() => onHoverSound?.()}
                          onClick={() => {
                            onClickSound?.();
                            onUpdateGameSettings({ graphicsQuality: q });
                          }}
                          className={`py-1 px-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors truncate ${
                            active
                              ? 'bg-[#26e8d4] text-[#031d29]'
                              : 'bg-[#062233] text-[#bdebf2] hover:bg-[#09324a]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {(!isShort || safePage === 1) && (
              <>
                <div className="grid grid-cols-2 gap-1">
                  <div
                    className="p-1.5 rounded"
                    style={SETTINGS_ROW_STYLE}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#d6f4fa]">
                      <label htmlFor="settings-music-vol">{dict.labelMusicVol}</label>
                      <span className="tabular-nums font-semibold text-[#26e8d4]">
                        {Math.round(gameSettings.musicVolume * 100)}%
                      </span>
                    </div>
                    <input
                      id="settings-music-vol"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={gameSettings.musicVolume}
                      onChange={(e) =>
                        onUpdateGameSettings({ musicVolume: parseFloat(e.target.value) })
                      }
                      className="mt-1 w-full accent-[#26e8d4] cursor-pointer"
                    />
                  </div>
                  <div
                    className="p-1.5 rounded"
                    style={SETTINGS_ROW_STYLE}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#d6f4fa]">
                      <label htmlFor="settings-sfx-vol">{dict.labelSfxVol}</label>
                      <span className="tabular-nums font-semibold text-[#26e8d4]">
                        {Math.round(gameSettings.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      id="settings-sfx-vol"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={gameSettings.sfxVolume}
                      onChange={(e) =>
                        onUpdateGameSettings({ sfxVolume: parseFloat(e.target.value) })
                      }
                      className="mt-1 w-full accent-[#26e8d4] cursor-pointer"
                    />
                  </div>
                </div>

                {/* UI Scale + Accessibility Toggles */}
                <div
                  className="p-1.5 rounded space-y-1"
                  style={SETTINGS_ROW_STYLE}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#d6f4fa]">
                    <label htmlFor="settings-ui-scale" className="truncate">
                      {dict.labelUiScale}
                    </label>
                    <input
                      id="settings-ui-scale"
                      data-testid="settings-ui-scale"
                      type="range"
                      min={0.85}
                      max={1.2}
                      step={0.05}
                      value={gameSettings.uiScale ?? 1}
                      onChange={(e) =>
                        onUpdateGameSettings({ uiScale: parseFloat(e.target.value) })
                      }
                      className="w-32 sm:w-44 accent-[#26e8d4] cursor-pointer"
                    />
                    <span className="tabular-nums font-semibold text-[#26e8d4] shrink-0">
                      {Math.round((gameSettings.uiScale ?? 1) * 100)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    <ToggleRow
                      id="settings-reduced-effects"
                      label={dict.labelReducedEffects}
                      checked={gameSettings.reducedEffects}
                      onChange={(checked) =>
                        onUpdateGameSettings({ reducedEffects: checked })
                      }
                    />
                    <ToggleRow
                      id="settings-high-contrast"
                      label={dict.labelHighContrastSymbols}
                      checked={gameSettings.highContrastSymbols}
                      onChange={(checked) =>
                        onUpdateGameSettings({ highContrastSymbols: checked })
                      }
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* CONTROLS TAB */}
        {activeTab === 'controls' && (
          <div className="mt-1.5 space-y-1">
            {(!isCompact || safePage === 0) && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <ToggleRow
                    id="ctrl-kb-enabled"
                    label={dict.kbEnabledLabel}
                    checked={controlSettings.keyboardEnabled}
                    onChange={(checked) => onUpdateControls({ keyboardEnabled: checked })}
                  />

                  <div
                    className={`py-1 px-2 rounded flex items-center justify-between gap-2 ${
                      !controlSettings.keyboardEnabled ? 'opacity-45' : ''
                    }`}
                    style={SETTINGS_ROW_STYLE}
                  >
                    <label htmlFor="ctrl-kb-turn" className="text-[11px] text-[#d6f4fa] leading-tight">
                      {dict.kbTurnSpeedLabel}
                    </label>
                    <input
                      id="ctrl-kb-turn"
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      disabled={!controlSettings.keyboardEnabled}
                      value={controlSettings.keyboardTurnSpeed}
                      onChange={(e) =>
                        onUpdateControls({ keyboardTurnSpeed: parseFloat(e.target.value) })
                      }
                      className="w-24 sm:w-28 accent-[#26e8d4] cursor-pointer"
                    />
                    <span className="tabular-nums text-[11px] font-semibold text-[#26e8d4] shrink-0">
                      {controlSettings.keyboardTurnSpeed.toFixed(1)}×
                    </span>
                  </div>
                </div>

                <div
                  className="p-1.5 rounded"
                  style={SETTINGS_ROW_STYLE}
                >
                  <div className="text-[10px] font-medium text-[#8ec1cf] mb-1 leading-none">
                    {dict.kbRebindTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                    {(isShort ? KEY_ACTIONS.slice(0, 8) : KEY_ACTIONS).map(
                      renderKeyRebindCard,
                    )}
                  </div>
                </div>
              </>
            )}

            {isShort && safePage === 1 && (
              <div
                className="p-1.5 rounded"
                style={SETTINGS_ROW_STYLE}
              >
                <div className="text-[10px] font-medium text-[#8ec1cf] mb-1 leading-none">
                  {dict.kbRebindTitle} (2/2)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                  {KEY_ACTIONS.slice(8).map(renderKeyRebindCard)}
                </div>
              </div>
            )}

            {(!isCompact || (!isShort && safePage === 1) || (isShort && safePage === 2)) && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <ToggleRow
                    id="ctrl-mouse-enabled"
                    label={dict.mouseEnabledLabel}
                    checked={controlSettings.mouseEnabled}
                    onChange={(checked) => onUpdateControls({ mouseEnabled: checked })}
                  />

                  <ToggleRow
                    id="ctrl-mouse-invert"
                    label={dict.mouseInvertYLabel}
                    checked={controlSettings.invertMouseY}
                    disabled={!controlSettings.mouseEnabled}
                    onChange={(checked) => onUpdateControls({ invertMouseY: checked })}
                  />

                  <div
                    className={`py-1 px-2 rounded flex items-center justify-between gap-2 ${
                      !controlSettings.mouseEnabled ? 'opacity-45' : ''
                    }`}
                    style={SETTINGS_ROW_STYLE}
                  >
                    <label
                      htmlFor="ctrl-mouse-mode"
                      className="text-[11px] font-medium text-[#e6fcfb] shrink-0"
                    >
                      {dict.mouseLookModeLabel}
                    </label>
                    <select
                      id="ctrl-mouse-mode"
                      disabled={!controlSettings.mouseEnabled}
                      value={controlSettings.mouseLookMode}
                      onChange={(e) =>
                        onUpdateControls({
                          mouseLookMode: e.target.value as MouseLookMode,
                        })
                      }
                      className="min-w-0 flex-1 rounded px-1.5 py-0.5 text-[11px] text-[#ebfffe] focus:outline-none"
                      style={SETTINGS_SELECT_STYLE}
                    >
                      <option value="always">{dict.mouseModeAlways}</option>
                      <option value="drag">{dict.mouseModeDrag}</option>
                      <option value="pointerLock">{dict.mouseModeLock}</option>
                    </select>
                  </div>

                  <div
                    className={`py-1 px-2 rounded flex items-center justify-between gap-2 ${
                      !controlSettings.mouseEnabled ? 'opacity-45' : ''
                    }`}
                    style={SETTINGS_ROW_STYLE}
                  >
                    <label htmlFor="ctrl-mouse-sens" className="text-[11px] text-[#d6f4fa] truncate">
                      {dict.mouseSensLabel}
                    </label>
                    <input
                      id="ctrl-mouse-sens"
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      disabled={!controlSettings.mouseEnabled}
                      value={controlSettings.mouseSensitivity}
                      onChange={(e) =>
                        onUpdateControls({ mouseSensitivity: parseFloat(e.target.value) })
                      }
                      className="w-24 sm:w-28 accent-[#26e8d4] cursor-pointer"
                    />
                    <span className="tabular-nums text-[11px] font-semibold text-[#26e8d4] shrink-0">
                      {controlSettings.mouseSensitivity.toFixed(1)}×
                    </span>
                  </div>
                </div>

                <div
                  className={`p-1.5 rounded ${
                    !controlSettings.mouseEnabled ? 'opacity-45' : ''
                  }`}
                  style={SETTINGS_ROW_STYLE}
                >
                  <div className="text-[10px] font-medium text-[#8ec1cf] mb-1 leading-none">
                    {dict.mouseRebindTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    {MOUSE_ACTIONS.map((action) => (
                      <div
                        key={action}
                        className="flex items-center sm:flex-col sm:items-stretch justify-between gap-1 px-1.5 py-1 rounded"
                        style={SETTINGS_SUBCARD_STYLE}
                      >
                        <label
                          htmlFor={`rebind-mouse-${action}`}
                          className="text-[11px] text-[#d9f7f6] truncate leading-tight"
                        >
                          {getMouseActionLabel(action)}
                        </label>
                        <select
                          id={`rebind-mouse-${action}`}
                          data-testid={`rebind-mouse-${action}`}
                          disabled={!controlSettings.mouseEnabled}
                          value={controlSettings.mouseBindings[action]}
                          onChange={(e) =>
                            handleMouseBindingChange(
                              action,
                              e.target.value as MouseBinding,
                            )
                          }
                          className="rounded px-1.5 py-0.5 text-[11px] text-[#ebfffe] focus:outline-none"
                          style={SETTINGS_SELECT_STYLE}
                        >
                          {MOUSE_BINDING_VALUES.map((val) => (
                            <option key={val} value={val}>
                              {formatLocalizedMouseBinding(val, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-[10px] text-[#89bcc9] leading-snug">
                  {t(lang, 'mouseCameraTip', {
                    fsKey: formatLocalizedKeyCode(controlSettings.keyBindings.fullscreen, lang),
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Compact Footer with Next / Back Pagination when Split + Done */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
          {totalPages > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="settings-back-btn"
                disabled={safePage === 0}
                onClick={() => {
                  onClickSound?.();
                  setPage((p) => Math.max(0, p - 1));
                }}
                className="px-2.5 py-1 rounded text-xs font-semibold text-[#bdebf2] bg-[#082c40] hover:bg-[#0d3c56] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                ← {dict.btnBack}
              </button>
              <button
                type="button"
                data-testid="settings-next-btn"
                disabled={safePage >= totalPages - 1}
                onClick={() => {
                  onClickSound?.();
                  setPage((p) => Math.min(totalPages - 1, p + 1));
                }}
                className="px-3 py-1 rounded text-xs font-semibold text-[#031d29] bg-[#5ef7e6] hover:bg-[#99fff4] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                {dict.btnNext} →
              </button>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1.5">
            {activeTab === 'controls' && (
              <button
                type="button"
                data-testid="controls-reset-btn"
                onClick={() => {
                  onClickSound?.();
                  setListeningAction(null);
                  onResetControls();
                }}
                className="px-2.5 py-1 rounded text-xs font-medium text-[#bdebf2] bg-[#082c40] hover:bg-[#0d3c56] cursor-pointer"
              >
                {dict.btnReset}
              </button>
            )}
            <button
              type="button"
              data-testid="controls-close-btn"
              onClick={() => {
                onClickSound?.();
                onClose();
              }}
              className="px-4 py-1 rounded text-xs font-semibold text-[#031d29] bg-[#26e8d4] hover:bg-[#5ef7e6] cursor-pointer"
            >
              {dict.btnDone}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
