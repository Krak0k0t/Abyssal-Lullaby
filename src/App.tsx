/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { loadControlSettings } from './game/controlSettings';
import {
  loadGameSettings,
  shouldShowTouchControls,
} from './game/gameSettings';
import {
  getLocale,
  isRtlLanguage,
  SUPPORTED_LANGUAGE_IDS,
} from './game/i18n';
import type { ChapterId } from './game/campaign';
import { computeStoryExpansionBoons, EndingId } from './game/storyExpansion';
import { HUDSnapshot, UnderwaterEngine } from './game/UnderwaterEngine';
import { useDeviceType } from './hooks/useDeviceType';
import { TitleOverlay } from './components/TitleOverlay';
import { HUD } from './components/HUD';
import { PauseVictoryModal } from './components/PauseVictoryModal';
import { ControlsSettingsModal } from './components/ControlsSettingsModal';
import { PearlShopModal } from './components/PearlShopModal';
import { LoreJournalModal } from './components/LoreJournalModal';
import { EndingChoiceModal } from './components/EndingChoiceModal';

const INITIAL_GAME_SETTINGS = loadGameSettings(undefined, SUPPORTED_LANGUAGE_IDS);
const INITIAL_LOCALE = getLocale(INITIAL_GAME_SETTINGS.language);

const INITIAL_HUD: HUDSnapshot = {
  screenState: 'title',
  chapter: 1,
  chapterTitle: INITIAL_LOCALE.chapter1Title,
  phase: 'DESCENT',
  health: 100,
  maxHealth: 100,
  pearls: 0,
  depthMeters: 12,
  isHidden: false,
  callCooldownRemaining: 0,
  callCooldownTotal: 2.5,
  hasDashMutation: false,
  dashCooldownRemaining: 0,
  activeSkin: 'turquoise',
  unlockedSkins: ['turquoise'],
  upgrades: [],
  quests: {
    borisMug: false,
    crabDebris: false,
    whaleContainer: false,
  },
  borisMugCarried: false,
  pelicanGateOpen: false,
  pafnutiyInflated: false,
  crabScrapsCollected: 0,
  crabDebrisOpen: false,
  whaleContainerCarried: false,
  charybdisGateOpen: false,
  ch5LureCarried: false,
  ch5GateOpen: false,
  ch6EggReclaimed: false,
  ch7WhaleFreed: false,
  ch8ShortcutOpen: false,
  ch9BulkheadOpen: false,
  hatchlingBorn: false,
  objectiveText: INITIAL_LOCALE.objCh1Start,
  objectiveStepBadge: '1/4',
  toastText: null,
  eggEchoText: null,
  outcome: null,
  elapsedSec: 0,
  totalDeaths: 0,
  npcsMetCount: 0,
  npcsTotal: 2,
  styleDodges: 0,
  muted: false,
  bubbles: [],
  squidAlert: 'calm',
  savedHighestChapter: 1,
  savedPearls: 0,
  completionLabel: null,
  controlSettings: loadControlSettings(),
  gameSettings: INITIAL_GAME_SETTINGS,
  autopilotActive: false,
  hoverInteractLabel: null,
  targetLabel: null,
  collectedRelicIds: [],
  bestRankByChapter: {},
  npcsMet: [],
  lastChapterRank: null,
  awardedSRankBonus: false,
  eggResonanceActive: false,
  objectiveBearingDeg: 0,
  objectiveDistMeters: 92,
  titleLaunchActive: false,
  musicTrackIndex: 0,
  musicPlaying: false,
  inKelpStealth: false,
  inSlipstream: false,
  bestStarsByChapter: {},
  lastChapterMastery: null,
  awardedAllStarsBonus: false,
  loadingProgress: 10,
  loadingStage: INITIAL_LOCALE.loadingStageInit,
  hasSuspendedBattle: false,
  suspendedChapter: null,
  allyQuests: [],
  allyBoons: computeStoryExpansionBoons([]),
  companionActive: false,
  tideSchoolLessons: 0,
  ch11GateOpen: false,
  ch12GateOpen: false,
  ch13KelpDone: false,
  ch13SlipDone: false,
  ch13DuetDone: false,
  ch14BeaconLit: false,
  secretTempleUnlocked: false,
  endingChoiceOpen: false,
  chosenEnding: null,
  unlockedEndings: [],
  awakenedShrinesCount: 0,
  totalShrinesCount: 15,
  archiveEvidenceIds: [],
  activeVoice: 'whisper',
  unlockedVoices: ['whisper'],
  voiceWheelOpen: false,
};

export default function App() {
  const mainRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<UnderwaterEngine | null>(null);
  const { isMobile } = useDeviceType();

  const [hud, setHud] = useState<HUDSnapshot>(INITIAL_HUD);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const uiFullscreenRef = useRef(false);

  const toggleFullscreen = useCallback(async () => {
    const nativeEl = document.fullscreenElement;
    if (nativeEl) {
      uiFullscreenRef.current = false;
      setIsFullscreen(false);
      try {
        await document.exitFullscreen?.();
      } catch {
        // Ignore browser exit errors
      }
      return;
    }

    if (uiFullscreenRef.current) {
      uiFullscreenRef.current = false;
      setIsFullscreen(false);
      return;
    }

    const target = mainRef.current ?? document.documentElement;
    if (typeof target?.requestFullscreen === 'function') {
      try {
        await target.requestFullscreen();
        if (document.fullscreenElement) {
          uiFullscreenRef.current = false;
          setIsFullscreen(true);
          return;
        }
      } catch {
        // Fallback to clean viewport-locked theater fullscreen if iframe/headless denies Fullscreen API
      }
    }

    uiFullscreenRef.current = true;
    setIsFullscreen(true);
  }, []);

  const toggleFullscreenRef = useRef(toggleFullscreen);
  toggleFullscreenRef.current = toggleFullscreen;

  useEffect(() => {
    const onFsChange = () => {
      const nativeFs = !!document.fullscreenElement;
      if (nativeFs) {
        uiFullscreenRef.current = false;
        setIsFullscreen(true);
      } else if (!uiFullscreenRef.current) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const lang = hud.gameSettings.language;
    const dict = getLocale(lang);
    document.documentElement.lang = lang === 'elvish' || lang === 'orcish' ? 'en' : lang;
    const chKey = `chapter${hud.chapter}` as const;
    const shortStr = dict[`${chKey}Short` as keyof typeof dict] ?? dict.chapter1Short;
    const titleStr = dict[`${chKey}Title` as keyof typeof dict] ?? dict.chapter1Title;
    document.title = `${dict.gameTitleLine1} ${dict.gameTitleLine2} — ${shortStr}: ${titleStr}`;
  }, [hud.gameSettings.language, hud.chapter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new UnderwaterEngine(
      container,
      (snapshot) => {
        if (!disposed) {
          setHud(snapshot);
        }
      },
      autostart,
      () => {
        void toggleFullscreenRef.current();
      },
    );
    engineRef.current = engine;
    window.dispatchEvent(new Event('resize'));

    return () => {
      disposed = true;
      engine.detachForPool();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncExternalState({
      isMobile,
      inputMode: isMobile ? 'touch' : 'keyboard',
      reducedEffects: hud.gameSettings.reducedEffects,
    });
  }, [isMobile, hud.gameSettings.reducedEffects]);

  useEffect(() => {
    engineRef.current?.setControlsActive(
      !(controlsOpen || shopOpen || journalOpen || hud.endingChoiceOpen),
    );
  }, [controlsOpen, shopOpen, journalOpen, hud.endingChoiceOpen]);

  const handleToggleFullscreen = useCallback(() => {
    void toggleFullscreen();
  }, [toggleFullscreen]);

  const handleUpdateGameSettings = useCallback(
    (patch: Parameters<UnderwaterEngine['updateGameSettings']>[0]) => {
      engineRef.current?.updateGameSettings(patch);
    },
    [],
  );
  const handleToggleMusicPlay = useCallback(() => engineRef.current?.toggleMusicPlay(), []);
  const handlePrevMusicTrack = useCallback(() => engineRef.current?.prevMusicTrack(), []);
  const handleNextMusicTrack = useCallback(() => engineRef.current?.nextMusicTrack(), []);
  const handleSelectMusicTrack = useCallback(
    (idx: number) => engineRef.current?.selectMusicTrack(idx),
    [],
  );
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleStart = useCallback(() => engineRef.current?.startGame(true), []);
  const handleStartChapter = useCallback(
    (ch: ChapterId) => engineRef.current?.startGame(true, ch),
    [],
  );
  const handleNewGame = useCallback(() => engineRef.current?.startNewGame(), []);
  const handleSquidAnchorChange = useCallback(
    (ndcX: number, ndcY: number) => engineRef.current?.setTitleSquidAnchor(ndcX, ndcY),
    [],
  );
  const handleSquidHoverChange = useCallback(
    (hovered: boolean) => engineRef.current?.setTitleSquidHovered(hovered),
    [],
  );
  const handleOpenControls = useCallback(() => setControlsOpen(true), []);
  const handleCloseControls = useCallback(() => setControlsOpen(false), []);
  const handleOpenShop = useCallback(() => setShopOpen(true), []);
  const handleCloseShop = useCallback(() => setShopOpen(false), []);
  const handleOpenJournal = useCallback(() => setJournalOpen(true), []);
  const handleCloseJournal = useCallback(() => setJournalOpen(false), []);
  const handleHoverSound = useCallback(() => engineRef.current?.playUiHover(), []);
  const handleClickSound = useCallback(() => engineRef.current?.playUiClick(), []);
  const handleChangeMusicVolume = useCallback(
    (vol: number) => engineRef.current?.updateGameSettings({ musicVolume: vol }),
    [],
  );
  const handleReturnToMenu = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handlePause = useCallback(() => engineRef.current?.pauseGame(), []);
  const handleRestart = useCallback(() => engineRef.current?.restartChapter(), []);
  const handleEmitCall = useCallback(() => engineRef.current?.triggerCall(), []);
  const handleEchoScan = useCallback(() => engineRef.current?.triggerEchoScan(), []);
  const handleSelectVoice = useCallback(
    (voice: 'whisper' | 'resonance' | 'cry') => engineRef.current?.setActiveSongVoice(voice),
    [],
  );
  const handleTriggerDash = useCallback(() => engineRef.current?.triggerDash(), []);
  const handleVirtualMoveInput = useCallback(
    (x: number, y: number, ascend: boolean, descend: boolean) =>
      engineRef.current?.setVirtualMoveInput(x, y, ascend, descend),
    [],
  );
  const handleInteract = useCallback(() => engineRef.current?.interactNearestObject(), []);
  const handleStopFish = useCallback(() => engineRef.current?.stopFish(), []);
  const handleClearTarget = useCallback(() => engineRef.current?.setTarget(null), []);
  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleNextChapter = useCallback(() => engineRef.current?.advanceToNextChapter(), []);
  const handleRespawn = useCallback(() => engineRef.current?.respawnAtCheckpoint(), []);
  const handleChooseEnding = useCallback(
    (ending: EndingId) => engineRef.current?.chooseEnding(ending),
    [],
  );
  const handleEnterSecretTemple = useCallback(
    () => engineRef.current?.enterSecretTemple(),
    [],
  );
  const handleUpdateControls = useCallback(
    (patch: Parameters<UnderwaterEngine['updateControlSettings']>[0]) =>
      engineRef.current?.updateControlSettings(patch),
    [],
  );
  const handleResetControls = useCallback(
    () => engineRef.current?.resetControlSettingsToDefault(),
    [],
  );
  const handleSelectOrBuySkin = useCallback(
    (skinId: HUDSnapshot['activeSkin']) => engineRef.current?.buyOrEquipSkin(skinId),
    [],
  );
  const handleBuyUpgrade = useCallback(
    (upgradeId: 'coral_veil' | 'silent_fins') =>
      engineRef.current?.buyHideoutUpgrade(upgradeId),
    [],
  );

  const lang = hud.gameSettings.language;
  const rtl = isRtlLanguage(lang);
  const showMobileControls =
    hud.screenState === 'playing' &&
    shouldShowTouchControls(hud.gameSettings.touchControls, isMobile);

  return (
    <main
      ref={mainRef}
      dir={rtl ? 'rtl' : 'ltr'}
      data-fullscreen={isFullscreen ? '1' : '0'}
      data-lang={lang}
      data-device={isMobile ? 'mobile' : 'desktop'}
      data-reduced-effects={hud.gameSettings.reducedEffects ? '1' : '0'}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen overflow-hidden bg-[#052236]'
          : 'relative w-screen h-screen overflow-hidden bg-[#052236]'
      }
    >
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        data-testid="underwater-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {hud.screenState === 'title' && !hud.titleLaunchActive && (
        <TitleOverlay
          visible={true}
          loadingProgress={hud.loadingProgress}
          loadingStage={hud.loadingStage}
          savedHighestChapter={hud.savedHighestChapter}
          savedPearls={hud.savedPearls}
          hasSuspendedBattle={hud.hasSuspendedBattle}
          suspendedChapter={hud.suspendedChapter}
          bestRankByChapter={hud.bestRankByChapter}
          secretTempleUnlocked={hud.secretTempleUnlocked}
          unlockedEndings={hud.unlockedEndings}
          gameSettings={hud.gameSettings}
          musicTrackIndex={hud.musicTrackIndex}
          musicPlaying={hud.musicPlaying}
          muted={hud.muted}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onUpdateGameSettings={handleUpdateGameSettings}
          onToggleMusicPlay={handleToggleMusicPlay}
          onPrevMusicTrack={handlePrevMusicTrack}
          onNextMusicTrack={handleNextMusicTrack}
          onSelectMusicTrack={handleSelectMusicTrack}
          onToggleMute={handleToggleMute}
          onStart={handleStart}
          onStartChapter={handleStartChapter}
          onEnterSecretTemple={handleEnterSecretTemple}
          onNewGame={handleNewGame}
          onSquidAnchorChange={handleSquidAnchorChange}
          onSquidHoverChange={handleSquidHoverChange}
          onOpenControls={handleOpenControls}
          onOpenShop={handleOpenShop}
          onOpenJournal={handleOpenJournal}
          onHoverSound={handleHoverSound}
          onClickSound={handleClickSound}
        />
      )}

      {hud.screenState !== 'title' && (
        <HUD
          hud={hud}
          isMobileLayout={isMobile}
          showMobileControls={showMobileControls}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
          onToggleMusicPlay={handleToggleMusicPlay}
          onPrevMusicTrack={handlePrevMusicTrack}
          onNextMusicTrack={handleNextMusicTrack}
          onSelectMusicTrack={handleSelectMusicTrack}
          onChangeMusicVolume={handleChangeMusicVolume}
          onReturnToMenu={handleReturnToMenu}
          onPause={handlePause}
          onRestart={handleRestart}
          onEmitCall={handleEmitCall}
          onEchoScan={handleEchoScan}
          onSelectVoice={handleSelectVoice}
          onTriggerDash={handleTriggerDash}
          onVirtualMoveInput={handleVirtualMoveInput}
          onInteract={handleInteract}
          onStopFish={handleStopFish}
          onClearTarget={handleClearTarget}
          onHoverSound={handleHoverSound}
          onClickSound={handleClickSound}
        />
      )}

      <PauseVictoryModal
        hud={hud}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onResume={handleResume}
        onNextChapter={handleNextChapter}
        onOpenControls={handleOpenControls}
        onOpenShop={handleOpenShop}
        onOpenJournal={handleOpenJournal}
        onRespawn={handleRespawn}
        onRestart={handleRestart}
        onTitle={handleReturnToMenu}
        onHoverSound={handleHoverSound}
        onClickSound={handleClickSound}
      />

      <ControlsSettingsModal
        open={controlsOpen}
        controlSettings={hud.controlSettings}
        gameSettings={hud.gameSettings}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onUpdateControls={handleUpdateControls}
        onUpdateGameSettings={handleUpdateGameSettings}
        onResetControls={handleResetControls}
        onClose={handleCloseControls}
        onHoverSound={handleHoverSound}
        onClickSound={handleClickSound}
      />

      <PearlShopModal
        open={shopOpen}
        language={lang}
        pearls={hud.pearls}
        activeSkin={hud.activeSkin}
        unlockedSkins={hud.unlockedSkins}
        upgrades={hud.upgrades}
        onSelectOrBuySkin={handleSelectOrBuySkin}
        onBuyUpgrade={handleBuyUpgrade}
        onClose={handleCloseShop}
      />

      <LoreJournalModal
        open={journalOpen}
        language={lang}
        highestChapter={Math.max(hud.savedHighestChapter, hud.chapter)}
        collectedRelicIds={hud.collectedRelicIds}
        npcsMet={hud.npcsMet}
        allyQuests={hud.allyQuests}
        awakenedShrinesCount={hud.awakenedShrinesCount}
        totalShrinesCount={hud.totalShrinesCount}
        secretTempleUnlocked={hud.secretTempleUnlocked}
        unlockedEndings={hud.unlockedEndings}
        archiveEvidenceIds={hud.archiveEvidenceIds}
        onEnterSecretTemple={handleEnterSecretTemple}
        onClose={handleCloseJournal}
      />

      <EndingChoiceModal
        open={hud.endingChoiceOpen}
        language={lang}
        chosenEnding={hud.chosenEnding}
        unlockedEndings={hud.unlockedEndings}
        onChooseEnding={handleChooseEnding}
        onHoverSound={handleHoverSound}
        onClickSound={handleClickSound}
      />
    </main>
  );
}
