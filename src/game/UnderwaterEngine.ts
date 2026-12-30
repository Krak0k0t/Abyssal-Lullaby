import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  acquireThreeRenderer,
  ensureSharedEnvironmentMap,
  releaseThreeRenderer,
  scheduleAfterDraw,
  SharedThreeRendererEntry,
} from './threeRendererPool';
import {
  applySwimSnapshot,
  cloneCampaignState,
  cloneNpcList,
  cloneSquidEntity,
  shouldResumeSuspendedBattle,
  snapshotSwimState,
  SuspendedBattleSnapshot,
} from './suspendedBattle';

import {
  advanceToRoom,
  buildBalanceTelemetry,
  CampaignState,
  ChapterId,
  ChapterMasteryBreakdown,
  ChapterRank,
  CHAPTERS,
  collectLoreRelic,
  collectPearl,
  completeAllyQuest,
  completeBorisMugQuest,
  completeBorisShortcutQuest,
  completeChapterMastery,
  completeCrabDebrisQuest,
  completeHatchlingQuest,
  completeKeshaAlertQuest,
  completeQueenEscortQuest,
  completeWhaleContainerQuest,
  completeWhaleRescueQuest,
  createCampaignState,
  emitCall,
  getCallCooldownSec,
  getPlayerSpeedMultiplier,
  getPredatorSpeedMultiplier,
  GLOW_SKINS,
  GlowSkinId,
  purchaseGlowSkin,
  purchaseHideoutUpgrade,
  QuestStatus,
  recordChapterHit,
  recordChosenEnding,
  recordPredatorSpot,
  recordRoomDeath,
  registerStyleDodge,
  setTideSchoolLessons,
  triggerEggPickupAscent,
} from './campaign';
import {
  createChapter1NPCs,
  createChapter2NPCs,
  createChapter3NPCs,
  createChapter4NPCs,
  createChapter5NPCs,
  createChapter6NPCs,
  createChapter7NPCs,
  createChapter8NPCs,
  createChapter9NPCs,
  createChapter10NPCs,
  createChapter11NPCs,
  createChapter12NPCs,
  createChapter13NPCs,
  createChapter14NPCs,
  createChapter15NPCs,
  createNPCsForChapter,
  distanceSq3,
  getLocalizedChapterNpcText,
  NPCData,
  type NpcProximityResult,
  triggerShrimpPanic,
  updateNPCProximity,
  type Vec3,
} from './npc';
import {
  CHAPTER_1_NET_WINDOWS,
  CHAPTER_1_NET_Z,
  CHAPTER_1_PEARLS,
  CHAPTER_1_SHELTERS,
  CHAPTER_2_BORIS_MUG_POS,
  CHAPTER_2_PEARLS,
  CHAPTER_2_PELICAN_GATE_Z,
  CHAPTER_2_PELICAN_LEVER_POS,
  CHAPTER_2_SHELTERS,
  CHAPTER_3_CRANE_LEVER_POS,
  CHAPTER_3_DEBRIS_GATE_Z,
  CHAPTER_3_PEARLS,
  CHAPTER_3_SCRAPS,
  CHAPTER_3_SHELTERS,
  CHAPTER_4_CHARYBDIS_GATE_Z,
  CHAPTER_4_CHARYBDIS_LEVER_POS,
  CHAPTER_4_PEARLS,
  CHAPTER_4_SHELTERS,
  CHAPTER_4_WHALE_CONTAINER_POS,
  CHAPTER_5_GATE_LEVER_POS,
  CHAPTER_5_GATE_Z,
  CHAPTER_5_LURE_POS,
  CHAPTER_5_PEARLS,
  CHAPTER_5_SHELTERS,
  CHAPTER_5_THERMAL_VENTS,
  CHAPTER_6_EGG_ALTAR_POS,
  CHAPTER_6_PEARLS,
  CHAPTER_6_SHELTERS,
  CHAPTER_7_PEARLS,
  CHAPTER_7_SHELTERS,
  CHAPTER_7_UPDRAFT_ZONES,
  CHAPTER_7_WHALE_GATE_Z,
  CHAPTER_7_WHALE_LEVER_POS,
  CHAPTER_8_BORIS_LEVER_POS,
  CHAPTER_8_PEARLS,
  CHAPTER_8_SHELTERS,
  CHAPTER_8_SHORTCUT_GATE_Z,
  CHAPTER_9_BULKHEAD_LEVER_POS,
  CHAPTER_9_BULKHEAD_Z,
  CHAPTER_9_PEARLS,
  CHAPTER_9_SHELTERS,
  CHAPTER_10_PEARLS,
  CHAPTER_10_SHELTERS,
  CHAPTER_10_UPDRAFT_ZONES,
  CHAPTER_11_BATHYSCAPHE_GATE_Z,
  CHAPTER_11_LEVER_POS,
  CHAPTER_11_PEARLS,
  CHAPTER_11_SHELTERS,
  CHAPTER_12_LEVER_POS,
  CHAPTER_12_PEARLS,
  CHAPTER_12_RIFT_GATE_Z,
  CHAPTER_12_SHELTERS,
  CHAPTER_13_DUET_POS,
  CHAPTER_13_PEARLS,
  CHAPTER_13_SCHOOL_GATE_Z,
  CHAPTER_13_SHELTERS,
  CHAPTER_13_UPDRAFT_ZONES,
  CHAPTER_14_LEVER_POS,
  CHAPTER_14_LIGHTHOUSE_GATE_Z,
  CHAPTER_14_PEARLS,
  CHAPTER_14_SHELTERS,
  CHAPTER_14_UPDRAFT_ZONES,
  CHAPTER_15_PEARLS,
  CHAPTER_15_SHELTERS,
  CHAPTER_15_TEMPLE_ALTAR_POS,
  CHAPTER_KELP_STEALTH_ZONES,
  CHAPTER_SIDE_CURRENTS,
  CHAPTER_SLIPSTREAM_RINGS,
  clampPlayerPositionForChapter,
  CoralShelter,
  type CrabDebrisCollisionResult,
  createInitialPredatorForChapter,
  type GateCollisionResult,
  getChapterFloorHeight,
  getPearlsForChapter,
  getRoomIdForChapter,
  getSheltersForChapter,
  isInsideCoralShelter,
  type KelpStealthResult,
  type PafnutiyNoiseResult,
  PearlPickup,
  resolveCharybdisGateCollision,
  resolveCrabDebrisCollision,
  resolvePelicanGateCollision,
  resolveTrawlerNetCollision,
  sampleKelpStealth,
  sampleSideCurrent,
  sampleSlipstreamRings,
  sampleThermalVentHazard,
  sampleUpdraftCurrent,
  type SideCurrentResult,
  type SlipstreamSampleResult,
  SquidAIOptions,
  SquidEntity,
  type SquidStepResult,
  stepPafnutiyNoiseCheck,
  stepShelterOxygenRecovery,
  stepSquidAI,
  type ThermalVentSampleResult,
  type TrawlerNetCollisionResult,
  type UpdraftCurrentResult,
} from './physics';
import {
  CoralTextures,
  createCarapaceTextures,
  createCoralTextures,
  createFishScaleTextures,
  createNacreTextures,
  createOctopusSkinTextures,
  createParticleGlowTexture,
  createRustedHullTextures,
  createSandTextures,
  createTrawlerNetTexture,
  createUnderwaterEnvironmentScene,
  createWeatheredWoodTextures,
  getCachedHaloSpriteTexture,
  getProceduralTextureWarmupSteps,
  PBRSurfaceTextures,
  SandTextures,
} from './textures';
import {
  ArticulatedCrabUnit,
  BorisRig,
  CharybdisGateRig,
  createBoneShelterRig,
  createBorisRig,
  createCargoCrateShelterRig,
  createCharybdisGateRig,
  createCoralShelterRig,
  createCriticCrabsRig,
  createDebrisScrapRig,
  createEggMesh,
  createGlafiraTurtleRig,
  createGlowingMugRig,
  createGodRayBeams,
  createHermitCrabSquadRig,
  createKelpDebrisBarricadeRig,
  createKelpShelterRig,
  createLeviathanSkeletonSet,
  createMantaFallbackRig,
  createMildredRig,
  createPafnutiyRig,
  createPearlPickupRig,
  createPelicanGateRig,
  createPlayerFishRig,
  createShrimpFlockRig,
  createSquidRig,
  createSunkenLinerSet,
  createWhaleContainerRig,
  createWhaleSilhouetteRig,
  CriticCrabsRig,
  GlafiraTurtleRig,
  HermitCrabSquadRig,
  KelpDebrisBarricadeRig,
  MildredRig,
  PafnutiyRig,
  PelicanGateRig,
  PlayerFishRig,
  SquidRig,
} from './meshes';
import {
  AbyssalGateRig,
  AbyssalHeartAltarRig,
  AbyssalShrineRig,
  BabyHatchlingRig,
  BlackSmokerVentRig,
  createAbyssalGateRig,
  createAbyssalHeartAltarRig,
  createAbyssalShrineRig,
  createBabyHatchlingRig,
  createBlackSmokerVentRig,
  createContactShadowDisc,
  createHatchlingCoralSanctuaryRig,
  createKelpSporeLanternRig,
  createKelpStealthPatchRig,
  createKeshaParrotfishRig,
  createLinerSearchlightRig,
  createLoreRelicRig,
  createLurePearlPickupRig,
  createQueenAnglerRig,
  createAcousticCallWaveRig,
  createSculptedCoralPillarGeometry,
  createStratifiedRidgeGeometry,
  createSlipstreamRingRig,
  createSquidInkCloudRig,
  createTargetBeaconRig,
  createTargetLockRingRig,
  createSculptedPebbleGeometry,
  createSculptedScallopShellGeometry,
  createSculptedSeagrassTuftGeometry,
  createTrawlerNetBarricadePropsRig,
  createUpdraftCurrentRig,
  createYoungWhaleRescueRig,
  KelpSporeLanternRig,
  KelpStealthPatchRig,
  KeshaParrotfishRig,
  LinerSearchlightRig,
  QueenAnglerRig,
  SlipstreamRingRig,
  SquidInkCloudRig,
  TargetLockRingRig,
  UpdraftCurrentRig,
  YoungWhaleRescueRig,
} from './meshesExtended';
import {
  BoneLighthouseRig,
  BorisBathyscapheRig,
  createBoneLighthouseRig,
  createBorisBathyscapheRig,
  createGlacialIceShelfSet,
  createIceCaveShelterRig,
  createSongTempleAltarRig,
  createTideSchoolGateRig,
  SongTempleAltarRig,
  TideSchoolGateRig,
} from './meshesExpansion';
import {
  AllyQuestId,
  computeStoryExpansionBoons,
  EndingId,
  evaluateTideSchoolGrade,
  findAllyQuestMeta,
  getAllyQuestText,
  isSecretTempleUnlockedValues,
  StoryExpansionBoons,
  TIDE_SCHOOL_TOTAL_LESSONS,
} from './storyExpansion';
import {
  CHAPTER_LORE_RELICS,
  getLoreRelicText,
  getRelicBoonState,
  getRelicSonarCue,
  type RelicBoonState,
  type RelicSonarCue,
} from './lore';
import {
  CHAPTER_ABYSSAL_SHRINES,
  clearAwakenedShrines,
  getAbyssalShrineText,
  getShrineCompassCue,
  isPointNearShrine,
  loadAwakenedShrineIds,
  saveAwakenedShrineIds,
  type ShrineCompassCue,
} from './abyssalShrines';
import {
  clearSaveData,
  createCampaignFromSave,
  loadSaveData,
  saveCampaignProgress,
} from './save';
import { CHAPTER_TRANSITIONS, isInsideTransitionTrigger } from './transition';
import {
  extractInstancedMeshParts,
  FishSwimHandle,
  GITHUB_MODEL_CATALOG,
  loadCachedGLTF,
  loadTropicalFishFromZip,
  prepareNormalizedModel,
  pruneZipCache,
  resolveAssetUrls,
  stripGiantBackdropMeshes,
  tuneCoralMaterial,
  tuneFireflySquidMaterial,
  tuneFishMaterial,
  tuneGlassOctopusMaterial,
  tuneJellyfishMaterial,
  tunePufferfishMaterial,
  tuneSquidPredatorMaterial,
} from './gltfAssets';
import {
  resetVerletClothVelocity,
  stepVerletCloth,
  syncVerletClothGeometry,
  type VerletClothForceInput,
} from './clothPhysics';
import {
  addCameraTrauma,
  type CombatFeelStepResult,
  CombatFeelState,
  createCombatFeelState,
  type DashParryResult,
  stepCombatFeel,
  triggerDirectionalRecoil,
  triggerFovKick,
  triggerHitStop,
  triggerImpactFlash,
  tryTriggerDashParry,
} from './combatFeel';
import {
  CameraRigOffset,
  type AutopilotStallCheckResult,
  type AutopilotStepResult,
  clampCameraZoom,
  clampVelocityAgainstBounds,
  computeFishTargetQuaternion,
  computeSwimForward,
  computeXzCameraVectors,
  createDefaultCameraOffset,
  createInitialSwimState,
  type ManualOverrideCheck,
  MAX_CAMERA_DISTANCE,
  MIN_CAMERA_DISTANCE,
  type PointerDragDeltaCheckResult,
  shouldAbortStalledAutopilot,
  shouldAcceptPointerDragDelta,
  shouldCancelAutopilotForManualInput,
  stepAutopilotMotion,
  stepWowMotion,
  stopSwimMotion,
  type SwimMotionStepResult,
  SwimState,
  SwimTuningOptions,
  syncMouseButtonMask,
  triggerSwimDash,
  type WowInputState,
} from './swimControls';

export type WowKeyInputMap = Partial<
  Record<
    | 'forward'
    | 'backward'
    | 'turnLeft'
    | 'turnRight'
    | 'left'
    | 'right'
    | 'ascend'
    | 'descend'
    | 'KeyW'
    | 'KeyS'
    | 'KeyA'
    | 'KeyD'
    | 'ArrowUp'
    | 'ArrowDown'
    | 'ArrowLeft'
    | 'ArrowRight'
    | 'Space'
    | 'KeyC',
    boolean
  >
>;
import {
  ControlSettings,
  GameAction,
  loadControlSettings,
  resetControlSettings as resetStoredControlSettings,
  saveControlSettings,
} from './controlSettings';
import {
  type CompassBearing,
  computeCompassBearing,
  computeEffectivePixelRatio,
  computePlanktonDrawBudget,
  DIFFICULTY_PRESETS,
  GameSettings,
  GRAPHICS_PRESETS,
  GraphicsQualityId,
  loadGameSettings,
  saveGameSettings,
} from './gameSettings';
import { getLocale, resolveLanguageId, SUPPORTED_LANGUAGE_IDS, t } from './i18n';
import {
  BioluminescentPortalRig,
  createBioluminescentSanctuaryPortalRig,
} from './environment/BioluminescentPortals';
import {
  buildNatureField,
  createSculptedBoulderGeometry,
} from './environment/NatureField';
import { applyUnderwaterCausticsShader } from './environment/UnderwaterCaustics';
import { createInstancedFishShoal } from './environment/InstancedShoal';
import {
  createChunkedInstancedLOD,
  SpatialInstanceSpec,
} from './environment/ReefLOD';
import { createInstancedReefFaunaLOD } from './environment/ReefFaunaLOD';
import {
  type CharacterMood,
  computeBlinkClosed01,
  computeDialogueMouthOpen,
  computeEyeGazeAngles,
  computeFacialExpressionPose,
  computeHeroMultiSegmentPose,
  computeMultiJointCrabGaitPose,
  computeOctopusTentacleSegmentAngles,
  computeShrimpFlockPose,
  computeTurtleFlipperKinematics,
  computeWhaleSwimPose,
  createHeroSecondaryDynamicsState,
  type EyeExpressionOptions,
  type EyeGazeAngles,
  type FacialExpressionPose,
  getCharacterUpdateLOD,
  type HeroMultiSegmentPose,
  type HeroSecondaryDynamicsState,
  type MultiJointCrabGaitPose,
  resetHeroSecondaryDynamicsState,
  type ShrimpPose,
  stepHeroSecondaryDynamics,
  type TentacleJointAngles,
  type TurtleFlipperKinematics,
  updateExpressiveEyePair,
  type Vec3Like,
  type WhaleSwimPose,
} from './characterAnimation';
import {
  type ChapterQuestInput,
  ChapterQuestState,
  computeChapterQuestState,
} from './questTracker';
import { UnderwaterAudio } from './audio';
import {
  computeCallMusicDuck01,
  computeSilenceAtmosphere01,
  createMusicDirectorRuntimeState,
  resolveDynamicMusic,
  type MusicDirectorContext,
  type MusicStateId,
} from './musicDirector';
import {
  createEmptyOceanMemory,
  getSilenceMemoryFlags,
  hasOceanMemoryEvent,
  recordOceanMemoryEvent,
  type OceanMemoryEventId,
} from './oceanMemory';
import {
  activateSilenceForChapter,
  ALL_FALSE_ECHO_IDS,
  applySilenceTransition,
  computeDistortedSchoolBlend01,
  createEmptySilencePresenceState,
  deactivateSilenceForScenePark,
  evaluateVoiceOnFalseEcho,
  FALSE_ECHO_SPECS,
  getActiveSilenceSummary,
  isFalseEchoEligible,
  resolveFalseEchoSignature,
  sanitizeSilencePresenceState,
  stepSilenceDecay,
  type FalseEchoId,
  type SilencePresenceState,
  type SilenceZoneId,
} from './silencePresence';
import {
  cycleSongVoice,
  evaluateOrganicVoiceUnlocks,
  resolveVoiceCooldownSec,
  sanitizeActiveVoice,
  sanitizeUnlockedVoices,
  SONG_VOICES,
  type SongVoiceId,
  VOICE_WHEEL_HOLD_MS,
} from './threeVoices';
import {
  computeTitleSquidFlightFrame,
  computeTitleSquidIdleFrame,
  TITLE_SQUID_FLEE_DURATION_SEC,
  type TitleSquidFlightFrame,
  type TitleSquidIdleFrame,
} from './titleSquidFlight';
import {
  CH1_ANOMALY_STONE_POS,
  CH1_CREVICE_HOOK_Z,
  CH1_EVIDENCE_SILENT_SECOND_ID,
  CH1_OPENING_COMPLETE_SEC,
  CH1_OPENING_LOSS_CUE_SEC,
  CH1_OPENING_LOW_SIGNAL_SEC,
  appendArchiveEvidenceId,
  computeCh1CallPredatorAlertMult,
  computeEchoTrailIntensity,
  computeOpeningEnvelope,
  createEmptyOpeningEnvelope,
  isPointNearCh1AnomalyStone,
  type OpeningEnvelope,
  type OpeningMode,
  resolveArchiveEvidenceIds,
  shouldRunOpeningSequence,
} from './openingSequence';
import {
  type Ch1AnomalyStoneRig,
  createCh1AnomalyStoneRig,
  createEchoMemoryTrailRig,
  createHorizonLeviathanSilhouette,
  type EchoMemoryTrailRig,
  type HorizonLeviathanRig,
} from './environment/OpeningProps';

interface InteractableMeta {
  type:
    | 'pearl'
    | 'lore_relic'
    | 'npc'
    | 'shelter'
    | 'egg'
    | 'net'
    | 'mug'
    | 'gate_lever'
    | 'scrap'
    | 'crane_lever'
    | 'whale_container'
    | 'charybdis_lever'
    | 'lure_pearl'
    | 'ch5_lever'
    | 'egg_altar'
    | 'whale_valve'
    | 'ch7_lever'
    | 'ch8_lever'
    | 'ch9_lever'
    | 'ch11_lever'
    | 'ch12_lever'
    | 'ch13_duet_crystal'
    | 'ch14_lever'
    | 'temple_altar'
    | 'abyssal_shrine'
    | 'ch1_anomaly_stone';
  id?: string;
  label: string;
  targetPos?: { x: number; y: number; z: number };
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export interface FloatingBubble {
  id: string;
  speaker: string;
  line1: string;
  line2: string;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface HUDSnapshot {
  screenState: GameScreenState;
  chapter: number;
  chapterTitle: string;
  phase: 'DESCENT' | 'ASCENT';
  health: number;
  maxHealth: number;
  pearls: number;
  depthMeters: number;
  isHidden: boolean;
  callCooldownRemaining: number;
  callCooldownTotal: number;
  hasDashMutation: boolean;
  dashCooldownRemaining: number;
  activeSkin: GlowSkinId;
  unlockedSkins: GlowSkinId[];
  upgrades: string[];
  quests: QuestStatus;
  borisMugCarried: boolean;
  pelicanGateOpen: boolean;
  pafnutiyInflated: boolean;
  crabScrapsCollected: number;
  crabDebrisOpen: boolean;
  whaleContainerCarried: boolean;
  charybdisGateOpen: boolean;
  ch5LureCarried: boolean;
  ch5GateOpen: boolean;
  ch6EggReclaimed: boolean;
  ch7WhaleFreed: boolean;
  ch8ShortcutOpen: boolean;
  ch9BulkheadOpen: boolean;
  hatchlingBorn: boolean;
  objectiveText: string;
  objectiveStepBadge: string;
  toastText: string | null;
  eggEchoText: string | null;
  outcome: 'victory' | 'defeat' | null;
  elapsedSec: number;
  totalDeaths: number;
  npcsMetCount: number;
  npcsTotal: number;
  styleDodges: number;
  muted: boolean;
  bubbles: FloatingBubble[];
  squidAlert: 'calm' | 'telegraph' | 'dash';
  savedHighestChapter: number;
  savedPearls: number;
  completionLabel: string | null;
  controlSettings: ControlSettings;
  gameSettings: GameSettings;
  autopilotActive: boolean;
  hoverInteractLabel: string | null;
  collectedRelicIds: string[];
  bestRankByChapter: Partial<Record<ChapterId, ChapterRank>>;
  npcsMet: string[];
  lastChapterRank: ChapterRank | null;
  awardedSRankBonus: boolean;
  eggResonanceActive: boolean;
  objectiveBearingDeg: number;
  objectiveDistMeters: number;
  titleLaunchActive: boolean;
  musicTrackIndex: number;
  musicPlaying: boolean;
  inKelpStealth: boolean;
  inSlipstream: boolean;
  bestStarsByChapter: Partial<Record<ChapterId, number>>;
  lastChapterMastery: ChapterMasteryBreakdown | null;
  awardedAllStarsBonus: boolean;
  loadingProgress: number;
  loadingStage: string;
  hasSuspendedBattle: boolean;
  suspendedChapter: ChapterId | null;
  targetLabel?: string | null;
  allyQuests: AllyQuestId[];
  allyBoons: StoryExpansionBoons;
  companionActive: boolean;
  tideSchoolLessons: number;
  ch11GateOpen: boolean;
  ch12GateOpen: boolean;
  ch13KelpDone: boolean;
  ch13SlipDone: boolean;
  ch13DuetDone: boolean;
  ch14BeaconLit: boolean;
  secretTempleUnlocked: boolean;
  endingChoiceOpen: boolean;
  chosenEnding: EndingId | null;
  unlockedEndings: EndingId[];
  awakenedShrinesCount: number;
  totalShrinesCount: number;
  archiveEvidenceIds: string[];
  activeVoice: SongVoiceId;
  unlockedVoices: SongVoiceId[];
  voiceWheelOpen: boolean;
}

interface ParkedChapterScene {
  chapterId: ChapterId;
  chapterGroup: THREE.Group;
  coralContainer: THREE.Group;
  rockContainer: THREE.Group;
  chapterDisposables: Array<{ dispose: () => void }>;
  activeShelters: CoralShelter[];
  activePearls: PearlPickup[];
  clickTargetMeshes: THREE.Object3D[];
  interactiveObjects: THREE.Object3D[];
  pearlMeshes: Map<string, THREE.Group>;
  coralMatrices: THREE.Matrix4[];
  rockMatrices: THREE.Matrix4[];
  mildredMixer: THREE.AnimationMixer | null;
  mildredRig: MildredRig | null;
  mildredUsingExternalModel: boolean;
  shrimpRig: THREE.Group | null;
  borisRig: BorisRig | null;
  borisMixer: THREE.AnimationMixer | null;
  borisUsingExternalModel: boolean;
  pafnutiyRig: PafnutiyRig | null;
  pafnutiyMixer: THREE.AnimationMixer | null;
  mugMesh: THREE.Group | null;
  pelicanGateRig: PelicanGateRig | null;
  whaleRig: THREE.Group | null;
  hermitCrabRig: HermitCrabSquadRig | null;
  glafiraRig: GlafiraTurtleRig | null;
  glafiraMixer: THREE.AnimationMixer | null;
  glafiraUsingExternalModel: boolean;
  mantaRig: THREE.Group | null;
  mantaMixer: THREE.AnimationMixer | null;
  ch3DebrisRig: KelpDebrisBarricadeRig | null;
  scrapMeshes: Map<string, THREE.Group>;
  criticCrabsRig: CriticCrabsRig | null;
  ch4GateRig: CharybdisGateRig | null;
  whaleContainerMesh: THREE.Group | null;
  queenAnglerRig: QueenAnglerRig | null;
  ventRigs: BlackSmokerVentRig[];
  ch5LureMesh: THREE.Group | null;
  ch5GateRig: AbyssalGateRig | null;
  ch6AltarRig: AbyssalHeartAltarRig | null;
  updraftRigs: UpdraftCurrentRig[];
  youngWhaleRig: YoungWhaleRescueRig | null;
  ch7GateRig: AbyssalGateRig | null;
  ch8SporeLanterns: KelpSporeLanternRig[];
  ch8GateRig: AbyssalGateRig | null;
  keshaRig: KeshaParrotfishRig | null;
  ch9Searchlights: LinerSearchlightRig[];
  ch9GateRig: AbyssalGateRig | null;
  ch11BathyscapheRig: BorisBathyscapheRig | null;
  ch12GateRig: AbyssalGateRig | null;
  ch13GateRig: TideSchoolGateRig | null;
  ch14LighthouseRig: BoneLighthouseRig | null;
  ch14GateRig: AbyssalGateRig | null;
  ch15TempleAltarRig: SongTempleAltarRig | null;
  iceShelfCrystals: THREE.Mesh[];
  loreRelicMesh: THREE.Group | null;
  abyssalShrineRig: AbyssalShrineRig | null;
  abyssalShrineId: string | null;
  secondaryLights: THREE.PointLight[];
  fireflySquidSchool: Array<{
    group: THREE.Group;
    mixer: THREE.AnimationMixer | null;
    glowLight: THREE.PointLight | null;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }>;
  slipstreamRingRigs: Array<{ rig: SlipstreamRingRig; radius: number }>;
  kelpStealthRigs: KelpStealthPatchRig[];
  activePortalRig: BioluminescentPortalRig | null;
  horizonLeviathanRig: HorizonLeviathanRig | null;
  ch1AnomalyStoneRig: Ch1AnomalyStoneRig | null;
  echoMemoryTrailRig: EchoMemoryTrailRig | null;
}

const MAX_PARKED_CHAPTERS = 2;

const CHAPTER_LIGHTING_PRESETS: Record<
  ChapterId,
  {
    spot: number;
    hemi: number;
    sun: number;
    rim: number;
    caustic: number;
    floorTint: number;
    ridgeTint: number;
  }
> = {
  1: { spot: 62, hemi: 0.6, sun: 0.78, rim: 0.46, caustic: 0.135, floorTint: 0xffffff, ridgeTint: 0x153545 },
  2: { spot: 48, hemi: 0.46, sun: 0.52, rim: 0.34, caustic: 0.045, floorTint: 0xb4cad6, ridgeTint: 0x102430 },
  3: { spot: 44, hemi: 0.44, sun: 0.46, rim: 0.36, caustic: 0.055, floorTint: 0x8dbab0, ridgeTint: 0x0c2b26 },
  4: { spot: 38, hemi: 0.38, sun: 0.36, rim: 0.34, caustic: 0.032, floorTint: 0x738e9c, ridgeTint: 0x0b1a28 },
  5: { spot: 44, hemi: 0.42, sun: 0.34, rim: 0.42, caustic: 0.025, floorTint: 0x7a6263, ridgeTint: 0x1e151c },
  6: { spot: 48, hemi: 0.40, sun: 0.30, rim: 0.48, caustic: 0.032, floorTint: 0x578796, ridgeTint: 0x0d2130 },
  7: { spot: 40, hemi: 0.36, sun: 0.34, rim: 0.38, caustic: 0.03, floorTint: 0x5d7a8f, ridgeTint: 0x0e1d2e },
  8: { spot: 46, hemi: 0.46, sun: 0.48, rim: 0.38, caustic: 0.05, floorTint: 0x7cb5a6, ridgeTint: 0x0c2b26 },
  9: { spot: 50, hemi: 0.48, sun: 0.54, rim: 0.38, caustic: 0.06, floorTint: 0x9fc2d4, ridgeTint: 0x102636 },
  10: { spot: 68, hemi: 0.66, sun: 0.88, rim: 0.5, caustic: 0.16, floorTint: 0xf0fcff, ridgeTint: 0x184254 },
  11: { spot: 56, hemi: 0.56, sun: 0.68, rim: 0.46, caustic: 0.095, floorTint: 0xdaf4ff, ridgeTint: 0x19425a },
  12: { spot: 42, hemi: 0.38, sun: 0.34, rim: 0.4, caustic: 0.032, floorTint: 0x7ab4cf, ridgeTint: 0x0e2538 },
  13: { spot: 58, hemi: 0.58, sun: 0.72, rim: 0.46, caustic: 0.115, floorTint: 0xb8f0e6, ridgeTint: 0x144542 },
  14: { spot: 62, hemi: 0.6, sun: 0.78, rim: 0.48, caustic: 0.125, floorTint: 0xdcebf2, ridgeTint: 0x1a3f52 },
  15: { spot: 54, hemi: 0.5, sun: 0.52, rim: 0.48, caustic: 0.065, floorTint: 0x70b8c4, ridgeTint: 0x112b3d },
};

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _squidCamRight = new THREE.Vector3();
const _squidCamUp = new THREE.Vector3();
const _squidCamFwd = new THREE.Vector3();
const _squidHomePos = new THREE.Vector3();
const _squidAttackPos = new THREE.Vector3();
const _squidTargetAim = new THREE.Vector3();
const _squidArmDirWorld = new THREE.Vector3();
const _squidMantlePos = new THREE.Vector3();
const _squidMouthCenter = new THREE.Vector3();
const _squidTentacleFwd = new THREE.Vector3();
const _squidBonePos0 = new THREE.Vector3();
const _squidBonePos1 = new THREE.Vector3();
const _squidBoneDir = new THREE.Vector3();
const _squidRadialOut = new THREE.Vector3();
const _squidRotAxis = new THREE.Vector3();
const _squidIdleQuat = new THREE.Quaternion();
const _squidAttackQuat = new THREE.Quaternion();
const _squidDeltaQuat = new THREE.Quaternion();
const _squidParentInvQuat = new THREE.Quaternion();
const _squidEuler = new THREE.Euler();
const _squidFluoroCyan = new THREE.Color('#00fff2');
const _squidFluoroViolet = new THREE.Color('#7464ff');
const _squidFluoroBlended = new THREE.Color('#00fff2');
const _titleSquidBox = new THREE.Box3();
const _camDesired = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _rollQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _lookFwd = new THREE.Vector3();
const _swimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _planeHit = new THREE.Vector3();

// Zero-allocation scratch structs for 60Hz character kinematics, eyes, and cloth
const _heroPoseScratch: HeroMultiSegmentPose = {
  tailYaw: 0,
  bodyWaveYaw: 0,
  pectoralLeftRoll: 0,
  pectoralRightRoll: 0,
  pectoralSweepYaw: 0,
  dorsalTilt: 0,
  gillFlare: 0,
  mouthOpen01: 0,
  headCounterYaw: 0,
  bodyRoll: 0,
  midSpineYaw: 0,
  peduncleYaw: 0,
  bodyPitch: 0,
  finRayAngles: [0, 0, 0, 0],
  upperLipLift: 0,
  lipSmile: 0,
  jawDropRad: 0,
  barbelSway: 0,
  pelvicTrimPitch: 0,
  dorsalWaveZ: 0,
};
const _faceScratch: FacialExpressionPose = {
  mouthOpen01: 0,
  upperLipLift: 0,
  lipSmile: 0,
  cheekPuff01: 0,
  browRaise: 0,
  browTiltZ: 0,
  browFurrow: 0,
  lidSquint01: 0,
  pupilScale: 1,
  headTiltZ: 0,
  headNodX: 0,
  saccadeYaw: 0,
  saccadePitch: 0,
};
const _gazeScratch: EyeGazeAngles = { yaw: 0, pitch: 0 };
const _gazeTargetScratch: Vec3Like = { x: 0, y: 0, z: 0 };
const _eyeOptsScratch: EyeExpressionOptions = {
  mood: 'calm',
  talk01: 0,
  squint01: 0,
  saccadeYaw: 0,
  saccadePitch: 0,
};
const _crabPoseScratch: MultiJointCrabGaitPose = {
  shellBobY: 0,
  shellRoll: 0,
  clawRaiseL: 0,
  clawRaiseR: 0,
  pincerOpenL: 0,
  pincerOpenR: 0,
  legStrides: [0, 0, 0, 0, 0, 0],
  mandibleOpen01: 0,
  eyeSwivelY: 0,
  kneeBends: [0, 0, 0, 0, 0, 0],
  torsoPitch: 0,
  elbowPitchL: 0,
  elbowPitchR: 0,
  wristTwistL: 0,
  wristTwistR: 0,
  antennaeWave: 0,
};
const _turtleKinScratch: TurtleFlipperKinematics = {
  shoulderLiftL: 0,
  shoulderSweepL: 0,
  elbowTwistL: 0,
  shoulderLiftR: 0,
  shoulderSweepR: 0,
  elbowTwistR: 0,
  neckExtend: 0,
  headNod: 0,
};
const _whalePoseScratch: WhaleSwimPose = {
  flukePitchX: 0,
  leftFlipperRollZ: 0,
  rightFlipperRollZ: 0,
  flipperSweepY: 0,
  bodyPitchX: 0,
  bodyRollZ: 0,
};
const _shrimpPoseScratch: ShrimpPose = {
  abdomenCurlX: 0,
  tailFanPitchX: 0,
  antennaYaw: 0,
  antennaPitch: 0,
  swimmeretPhase: 0,
  hoverOffsetY: 0,
};
const _tentacleAngScratch: TentacleJointAngles = {
  basePitch: 0,
  baseYaw: 0,
  midCurl: 0,
  tipWhip: 0,
  spreadRoll: 0,
};
const _veilClothInputScratch: VerletClothForceInput = {
  dt: 0.016,
  simTimeSec: 0,
  swimSpeed: 0,
  turnFlex: 0,
  rollRad: 0,
  pitchVel: 0,
  currentX: 0,
  currentY: 0,
  callPulse01: 0,
};
const _swimTuningScratch: SwimTuningOptions = {
  mouseSensitivityScale: 1,
  keyTurnSpeedScale: 1,
  invertMouseY: false,
};
const _autopilotCancelScratch: ManualOverrideCheck = {
  forward: false,
  backward: false,
  turnLeft: false,
  turnRight: false,
  ascend: false,
  descend: false,
  isRightMouseDown: false,
  bothMouseAutorun: false,
  stickActive: false,
};
const _wowInputScratch: WowInputState = {
  forward: false,
  backward: false,
  turnLeft: false,
  turnRight: false,
  ascend: false,
  descend: false,
  isLeftMouseDown: false,
  isRightMouseDown: false,
  queuedOrbitLeft: false,
  queuedOrbitRight: false,
  alwaysMouseLook: false,
  mouseDeltaX: 0,
  mouseDeltaY: 0,
  cameraLookXZ: undefined,
  targetPos: null,
};
const _squidOptsScratch: SquidAIOptions = {
  chapter: 1,
  patrolCenterZ: undefined,
  patrolCenterY: undefined,
  zMin: undefined,
  zMax: undefined,
  detectionMultiplier: 1,
};
const _emptyBridgeKeys: Partial<Record<GameAction, boolean>> = {};
const _bridgeKeysScratch: Partial<
  Record<'forward' | 'backward' | 'turnLeft' | 'turnRight' | 'ascend' | 'descend', boolean>
> = {
  forward: false,
  backward: false,
  turnLeft: false,
  turnRight: false,
  ascend: false,
  descend: false,
};
const _mouseButtonsScratch = {
  isLeftMouseDown: false,
  isRightMouseDown: false,
  lmbDragExceeded: false,
  rmbDragExceeded: false,
  panDragActive: false,
};
const _relicSonarCueScratch: RelicSonarCue = {
  relicId: '',
  distanceMeters: 0,
  direction: 'ahead',
};
const _bubbleMat4 = new THREE.Matrix4();
const _zeroScaleMat4 = new THREE.Matrix4().makeScale(0, 0, 0);
const SEABED_PEBBLE_PALETTE = ['#314c59', '#3f5b66', '#4c6269', '#2b404c', '#576366'] as const;
const SEABED_SHELL_PALETTE = ['#6b777c', '#7a756f', '#606d73', '#82776e'] as const;
const SEABED_GRASS_PALETTE_CH5 = ['#2a1b24', '#38222a', '#1d141a', '#42282d'] as const;
const SEABED_GRASS_PALETTE_CH6 = ['#0d2b36', '#143c4a', '#091f29', '#194d5c'] as const;
const SEABED_GRASS_PALETTE_CH7 = ['#153242', '#1c4254', '#0f2736', '#245266'] as const;
const SEABED_GRASS_PALETTE_CH4 = ['#14333d', '#1c444d', '#0f2832', '#204d52'] as const;
const SEABED_GRASS_PALETTE_CH3_8 = ['#154a3e', '#1c5e4e', '#103b34', '#236954'] as const;
const SEABED_GRASS_PALETTE_DEFAULT = ['#1f4b48', '#26574b', '#1b4044', '#2c5442'] as const;
const _seagrassProgramCacheKey = () => 'seabed-seagrass-sway';
const TRAWLER_PILING_XS = [-23.8, -13.6, 13.6, 23.8] as const;
const DEG2RAD = Math.PI / 180;

function getSeabedGrassPalette(chapterId: ChapterId): readonly string[] {
  if (chapterId === 5) return SEABED_GRASS_PALETTE_CH5;
  if (chapterId === 6) return SEABED_GRASS_PALETTE_CH6;
  if (chapterId === 7) return SEABED_GRASS_PALETTE_CH7;
  if (chapterId === 4) return SEABED_GRASS_PALETTE_CH4;
  if (chapterId === 3 || chapterId === 8) return SEABED_GRASS_PALETTE_CH3_8;
  return SEABED_GRASS_PALETTE_DEFAULT;
}
const _combatFeelStepScratch: CombatFeelStepResult = {
  simDt: 0.016,
  hitStopActive: false,
  shakePower: 0,
};
const _idleFeelStubScratch: CombatFeelStepResult = {
  simDt: 0.016,
  hitStopActive: false,
  shakePower: 0,
};
const _dashParryScratch: DashParryResult = {
  parried: false,
  dist: Infinity,
};
const _ventCheckScratch: ThermalVentSampleResult = {
  eruptingVentId: null,
  warningVentId: null,
  pushY: 0,
  hitPlayer: false,
};
const _updraftScratch: UpdraftCurrentResult = {
  inUpdraft: false,
  boostForward: 0,
  boostY: 0,
};
const _sideCurScratch: SideCurrentResult = {
  forceX: 0,
  forceY: 0,
  active: false,
};
const _kelpStealthScratch: KelpStealthResult = {
  inKelpCover: false,
  detectMultiplier: 1,
  noiseReductionMult: 1,
};
const _slipstreamScratch: SlipstreamSampleResult = {
  active: false,
  ringId: null,
  boostSpeed: 0,
};
const _netCollisionScratch: TrawlerNetCollisionResult = {
  position: { x: 0, y: 0, z: 0 },
  hitNet: false,
};
const _gateCollisionScratch: GateCollisionResult = {
  position: { x: 0, y: 0, z: 0 },
  hitGate: false,
};
const _debrisCollisionScratch: CrabDebrisCollisionResult = {
  position: { x: 0, y: 0, z: 0 },
  hitDebris: false,
};
const _clampPosScratch: Vec3 = { x: 0, y: 0, z: 0 };
const _pafnutiyNoiseScratch: PafnutiyNoiseResult = {
  triggered: false,
  noiseThreshold: 4.2,
  knockbackDir: { x: 0, y: 0, z: 0 },
};
const _npcProximityScratch: NpcProximityResult = {
  npc: null as unknown as NPCData,
  justMet: false,
};
const _pickCandidatesScratch: THREE.Object3D[] = [];
const _titleFlightFrameScratch: TitleSquidFlightFrame = {
  progress: 0,
  offsetRight: 0,
  offsetUp: 0,
  offsetForward: 0,
  rollRad: 0,
  pitchRad: 0,
  yawOffsetRad: 0,
  squashRadial: 1,
  stretchAxial: 1,
  glowIntensity: 1,
  inkScale: 1,
  inkOpacity: 0,
  animSpeedMult: 1,
  done: false,
};
const _titleIdleFrameScratch: TitleSquidIdleFrame = {
  phosphorPulse: 0,
  glowIntensity: 1,
  fluoroFlash: 0,
  fluoroHueShift: 0,
  fluoroPhase: 0,
  offsetRight: 0,
  offsetUp: 0,
  yawRad: 0,
  rollRad: 0,
  pitchRad: 0,
  animSpeedMult: 1,
  isSwimming: false,
  isAttacking: false,
  attackAdvance: 0,
  attackAimBlend: 0,
  tentacleFlare: 0,
  lungeScale: 1,
};
const _wowStepScratch: SwimMotionStepResult = {
  candidatePosition: { x: 0, y: 0, z: 0 },
  noseDir: new THREE.Vector3(0, 0, -1),
  speed: 0,
};
const _autopilotStepScratch: AutopilotStepResult = {
  candidatePosition: { x: 0, y: 0, z: 0 },
  noseDir: new THREE.Vector3(0, 0, -1),
  speed: 0,
  arrived: false,
};
const _pointerDragCheckScratch: PointerDragDeltaCheckResult = {
  accept: false,
  exceeded: false,
  clampedDx: 0,
  clampedDy: 0,
};
const _autopilotStallScratch: AutopilotStallCheckResult = {
  bestDistSq: Infinity,
  stallSec: 0,
  abort: false,
};
const _shrineCueScratch: ShrineCompassCue = {
  distance: 0,
  strength01: 0,
  side: 'center',
};
const AWAKENED_SHRINE_CUE: ShrineCompassCue = {
  distance: 0,
  strength01: 1,
  side: 'center',
};
const _compassBearingScratch: CompassBearing = {
  bearingDeg: 0,
  distMeters: 0,
};
const _npcLineTupleScratch: [string, string] = ['', ''];
const _disposableSeenScratch = new Set<object>();

export class UnderwaterEngine {
  private container: HTMLElement;
  private onHUDUpdate: (snapshot: HUDSnapshot) => void;
  private audio = new UnderwaterAudio();

  private rendererPoolEntry: SharedThreeRendererEntry | null = null;
  private isSoftwareGl = false;
  private hasParallelShaderCompile = false;
  private runtimePostProcessBlocked = false;
  private slowFrameStreak = 0;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private syncingControlsCamera = false;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private opticalPass: ShaderPass | null = null;
  private godRays!: THREE.Group;
  private godRayMat: THREE.ShaderMaterial | null = null;

  private playerRig!: PlayerFishRig;
  private glbFishPivot: THREE.Group | null = null;
  private glbFishSwim: FishSwimHandle | null = null;
  private glbFishYawOffset = 0;
  private eggMesh!: THREE.Group;

  // Per-chapter scene container, scene pool & disposables
  private activeSceneChapter: ChapterId = 1;
  private chapterBuildEpoch = 0;
  private chapterGroup = new THREE.Group();
  private chapterDisposables: Array<{ dispose: () => void }> = [];
  private chapterScenePool = new Map<ChapterId, ParkedChapterScene>();
  private suspendedBattle: SuspendedBattleSnapshot | null = null;
  private activeShelters: CoralShelter[] = CHAPTER_1_SHELTERS;
  private activePearls: PearlPickup[] = CHAPTER_1_PEARLS;

  // Chapter 1 actors
  private mildredRig: MildredRig | null = null;
  private mildredMixer: THREE.AnimationMixer | null = null;
  private mildredUsingExternalModel = false;
  private shrimpRig: THREE.Group | null = null;

  // Chapter 2 actors & setpieces
  private borisRig: BorisRig | null = null;
  private borisMixer: THREE.AnimationMixer | null = null;
  private borisUsingExternalModel = false;
  private pafnutiyRig: PafnutiyRig | null = null;
  private pafnutiyMixer: THREE.AnimationMixer | null = null;
  private mugMesh: THREE.Group | null = null;
  private pelicanGateRig: PelicanGateRig | null = null;
  private whaleRig: THREE.Group | null = null;
  private whaleSongCooldown = 8;

  // Chapter 3 actors & setpieces
  private hermitCrabRig: HermitCrabSquadRig | null = null;
  private glafiraRig: GlafiraTurtleRig | null = null;
  private glafiraMixer: THREE.AnimationMixer | null = null;
  private glafiraUsingExternalModel = false;
  private mantaRig: THREE.Group | null = null;
  private mantaMixer: THREE.AnimationMixer | null = null;
  private ch3DebrisRig: KelpDebrisBarricadeRig | null = null;
  private scrapMeshes = new Map<string, THREE.Group>();

  // Chapter 4 actors & setpieces
  private criticCrabsRig: CriticCrabsRig | null = null;
  private ch4GateRig: CharybdisGateRig | null = null;
  private whaleContainerMesh: THREE.Group | null = null;

  // Chapters 5-10 actors & setpieces
  private queenAnglerRig: QueenAnglerRig | null = null;
  private ventRigs: BlackSmokerVentRig[] = [];
  private ch5LureMesh: THREE.Group | null = null;
  private ch5GateRig: AbyssalGateRig | null = null;
  private ch6AltarRig: AbyssalHeartAltarRig | null = null;
  private updraftRigs: UpdraftCurrentRig[] = [];
  private youngWhaleRig: YoungWhaleRescueRig | null = null;
  private ch7GateRig: AbyssalGateRig | null = null;
  private ch8SporeLanterns: KelpSporeLanternRig[] = [];
  private ch8GateRig: AbyssalGateRig | null = null;
  private keshaRig: KeshaParrotfishRig | null = null;
  private ch9Searchlights: LinerSearchlightRig[] = [];
  private ch9GateRig: AbyssalGateRig | null = null;
  private ch11BathyscapheRig: BorisBathyscapheRig | null = null;
  private ch12GateRig: AbyssalGateRig | null = null;
  private ch13GateRig: TideSchoolGateRig | null = null;
  private ch14LighthouseRig: BoneLighthouseRig | null = null;
  private ch14GateRig: AbyssalGateRig | null = null;
  private ch15TempleAltarRig: SongTempleAltarRig | null = null;
  private iceShelfCrystals: THREE.Mesh[] = [];
  private babyHatchlingRig: BabyHatchlingRig | null = null;
  private carriedEggRig!: THREE.Group;
  private playerShadow!: THREE.Mesh;

  // Cached secondary lights + zero-GC scratch structs (Pass 1 Performance)
  private secondaryLights: THREE.PointLight[] = [];
  private _prevPosScratch = { x: 0, y: 0, z: 0 };
  private _nextPosScratch = { x: 0, y: 0, z: 0 };
  private lastShadowSnapZ = Number.NaN;
  private lastOpticalDepth01 = Number.NaN;
  private lastThermal01 = Number.NaN;
  private shrineResonanceActive = false;
  private collectedPearlSet = new Set<string>();
  private collectedRelicSet = new Set<string>();
  private collectedScrapSet = new Set<string>();
  private cachedUpgradesRef: ReadonlyArray<string> | null = null;
  private cachedHasCoralVeil = false;
  private chapterPatrolCenterYCache = new Float64Array(16).fill(Number.NaN);
  private _squidStepScratch: SquidStepResult = {
    squid: {
      position: { x: 0, y: 2.2, z: -46 },
      velocity: { x: 0, y: 0, z: 0 },
      headingYaw: 0,
      state: 'patrol',
      stateTimer: 0,
      patrolPhase: 0,
      dashDir: { x: 0, y: 0, z: 1 },
      stunTimer: 0,
      distractedUntil: 0,
      distractTarget: null,
    },
    telegraphStarted: false,
    hitPlayer: false,
    dodgedDash: false,
  };
  private _squidOptsScratch = {
    chapter: 1 as ChapterId,
    patrolCenterZ: -44,
    patrolCenterY: 2.0,
    zMin: -62,
    zMax: -24,
    detectionMultiplier: 1.0,
  };

  private squidRig!: SquidRig;
  private squidPredatorMixer: THREE.AnimationMixer | null = null;
  private squidPredatorActions: Record<
    'patrol' | 'telegraph' | 'dash' | 'stun',
    THREE.AnimationAction | null
  > = { patrol: null, telegraph: null, dash: null, stun: null };
  private squidPredatorActiveState: 'patrol' | 'telegraph' | 'dash' | 'stun' | null = null;
  private squidPredatorEyeMats: THREE.MeshStandardMaterial[] = [];
  private fireflySquidSchool: Array<{
    group: THREE.Group;
    mixer: THREE.AnimationMixer | null;
    glowLight: THREE.PointLight | null;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }> = [];
  private ambientFishSchool: Array<{
    group: THREE.Group;
    swimHandle: FishSwimHandle;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }> = [];
  private pearlMeshes = new Map<string, THREE.Group>();
  private loreRelicMesh: THREE.Group | null = null;
  private abyssalShrineRig: AbyssalShrineRig | null = null;
  private abyssalShrineId: string | null = null;
  private awakenedShrineSet = new Set<string>(loadAwakenedShrineIds());
  private callWaveRing!: THREE.Mesh;
  private callWaveMat!: THREE.MeshBasicMaterial;
  private callWaveUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
    uColor: { value: THREE.Color };
  } | null = null;
  private callWaveDropletMat: THREE.MeshBasicMaterial | null = null;
  private callWaveActive = 0;
  private callWaveIdleApplied = false;
  private lastCamClearChapter = -1;
  private lastCamClearX = 1e9;
  private lastCamClearY = 1e9;
  private lastCamClearZ = 1e9;
  private lastCamClearYaw = 1e9;
  private lastCamClearPitch = 1e9;
  private lastCamClearDistIn = 1e9;
  private lastCamClearSafeDist = 9.5;
  private lastCamFloorY = 0;

  private coralContainer = new THREE.Group();
  private rockContainer = new THREE.Group();
  private coralMatrices: THREE.Matrix4[] = [];
  private rockMatrices: THREE.Matrix4[] = [];
  private coralTex!: CoralTextures;
  private seagrassTimeUniform = { value: 0 };
  private ambientFloraPhase = 0;
  private causticTimeUniform = { value: 0 };
  private causticStrengthUniform = { value: 0.135 };
  private shoalTimeUniform = { value: 0 };
  private faunaTimeUniform = { value: 0 };
  private slipstreamRingRigs: Array<{ rig: SlipstreamRingRig; radius: number }> = [];
  private kelpStealthRigs: KelpStealthPatchRig[] = [];
  private ambientAnimFrameCounter = 0;
  private ambientAnimAccumDt = 0;

  private planktonPoints!: THREE.Points;
  private planktonMat: THREE.ShaderMaterial | null = null;
  private planktonCount = 680;

  private readonly maxBubbles = 84;
  private bubbleInstMesh!: THREE.InstancedMesh;
  private bubblePos = new Float32Array(84 * 3);
  private bubbleVel = new Float32Array(84 * 3);
  private bubbleLife = new Float32Array(84);
  private bubbleMaxLife = new Float32Array(84);
  private bubbleScale = new Float32Array(84);
  private bubbleZeroed = new Uint8Array(84).fill(1);
  private bubbleCursor = 0;
  private bubbleSpawnAccum = 0;
  private bubbleHadActive = false;

  private disposables: Array<{ dispose: () => void }> = [];
  private frameId = 0;
  private afterDrawCancel: (() => void) | null = null;
  private eventsBound = false;
  private disposed = false;
  private lastTimeMs = performance.now();
  private lastTickNowMs = this.lastTimeMs;
  private frameTimeEmaMs = 16.6;
  private adaptiveDprScale = 1.0;
  private adaptiveDprCounter = 0;
  private gameplayAssetsStarted = false;
  private chapter1ExternalsStarted = false;
  private deferredStartupTimers: number[] = [];

  // Simulation state
  private screenState: GameScreenState = 'title';
  private outcome: 'victory' | 'defeat' | null = null;
  private campaign: CampaignState = createCampaignState(1);
  private npcs: NPCData[] = createNPCsForChapter(1);
  private squid: SquidEntity = createInitialPredatorForChapter(1);

  // Chapter 2-10 & Dash/Input-buffering state
  private dashBoostTimer = 0;
  private dashCooldownTimer = 0;
  private bufferedCallTimer = 0;
  private bufferedDashTimer = 0;
  private borisMugCarried = false;
  private pelicanGateOpen = false;
  private pelicanGateAnim01 = 0;
  private pafnutiySwellTimer = 0;
  private pafnutiyScale = 1.0;
  private collectedScrapIds: string[] = [];
  private ch3DebrisOpen = false;
  private ch3DebrisAnim01 = 0;
  private whaleContainerCarried = false;
  private ch4GateOpen = false;
  private ch4GateAnim01 = 0;
  private ch5LureCarried = false;
  private ch5GateOpen = false;
  private ch5GateAnim01 = 0;
  private ch6EggReclaimed = false;
  private ch7WhaleFreed = false;
  private ch7GateAnim01 = 0;
  private ch8ShortcutOpen = false;
  private ch8GateAnim01 = 0;
  private ch8SporeFlareTimer = 0;
  private ch9BulkheadOpen = false;
  private ch9GateAnim01 = 0;
  private hatchlingBorn = false;
  private queenEscortReady = false;
  private keshaStunUsed = false;
  private ch11GateOpen = false;
  private ch11GateAnim01 = 0;
  private ch12GateOpen = false;
  private ch12GateAnim01 = 0;
  private ch13LessonsCount = 0;
  private ch13KelpDone = false;
  private ch13SlipDone = false;
  private ch13DuetDone = false;
  private ch13GateAnim01 = 0;
  private ch14BeaconLit = false;
  private ch14GateAnim01 = 0;
  private endingChoiceOpen = false;

  // Damped secondary kinematics state for NPCs & Squid Predator (zero-GC)
  private squidTentacleExcite = 0.18;
  private squidTentacleRate = 2.2;
  private squidPrevHeadingYaw = 0;
  private squidBankRoll = 0;
  private squidBodyPitch = 0;
  private mildredBellPhase = 0;
  private mildredExcite = 0;
  private borisHeadYaw = 0;
  private borisExcite = 0;
  private pafnutiyBodyYaw = 0;
  private glafiraBankRoll = 0;
  private glafiraPitch = 0;
  private glafiraHeadYaw = 0;
  private glafiraNeckExtend = 0;
  private whaleYawSmooth = -Math.PI * 0.42;
  private whaleBankRoll = 0;
  private whaleSongSmooth = 0.15;
  private mantaBankRoll = 0;
  private mantaPitch = 0;
  private mantaPrevYaw = 0;
  private keshaBankRoll = 0;
  private keshaPitch = 0;
  private keshaExcite = 0;
  private hatchYawSmooth = Math.PI;
  private hatchBankRoll = 0;
  private hatchPitch = 0;
  private hatchTailPhase = 0;
  private hatchExcite = 0;
  private hatchPrevY = 0;
  private queenExcite = 0;
  private queenEscaPhase = 0;
  private crabExcite = 0;

  private swimState: SwimState = createInitialSwimState(
    new THREE.Vector3(0, 3.0, 4),
    Math.PI,
    -0.06,
  );
  private playerPos = this.swimState.position;
  private playerVel = this.swimState.velocity;
  private heroDynamicsState: HeroSecondaryDynamicsState =
    createHeroSecondaryDynamicsState();
  private _stepNoseDir = new THREE.Vector3();
  private swimDistance = 0;
  private callSonarTimer = 0;
  private eggResonanceTimer = 0;
  private lastChapterRank: ChapterRank | null = null;
  private lastAwardedSRankBonus = false;
  private lastChapterMastery: ChapterMasteryBreakdown | null = null;
  private lastAwardedAllStarsBonus = false;
  private inUpdraftCurrent = false;
  private inKelpStealthActive = false;
  private kelpStealthNoiseMult = 1.0;
  private slipstreamBoostTimer = 0;
  private lastSlipstreamRingId: string | null = null;
  private callReactionTimer = 0;
  private guardianWhisperTimer = 0;
  private fovCurrent = 58;
  private cameraRollCurrent = 0;
  private cameraClearDist = 11;

  private health = 100;
  private maxHealth = 100;
  private hurtInvulnTimer = 0;
  private mildredBumpCooldown = 0;
  private shrimpPanicCooldown = 0;
  private combatFeel: CombatFeelState = createCombatFeelState();
  private loadingProgress = 12;
  private loadingStage = '';
  private persistentCoreInitialized = false;
  private worldBootCompleted = false;
  private bootDeferGameplayAssets = true;

  private simTimeSec = 0;
  private shoalClockSec = 0;
  private playElapsedSec = 0;
  private introBeatTimer = 0;
  private openingMode: OpeningMode = 'skip';
  private openingElapsedSec = 0;
  private openingEnvelope: OpeningEnvelope = createEmptyOpeningEnvelope();
  private openingLowSignalFired = false;
  private openingHushHintFired = false;
  private openingLossCueFired = false;
  private openingFirstEchoDone = false;
  private openingPredatorHeardDone = false;
  private openingCreviceHookDone = false;
  private openingMildredShown = false;
  private openingEchoTrailAgeSec = 99;
  private musicDirectorRuntime = createMusicDirectorRuntimeState();
  private activeMusicState: MusicStateId = 'MENU';
  private ch1AnomalyMusicTimer = 0;
  private ch1CreviceMusicTimer = 0;
  private voiceWheelOpen = false;
  private callHoldTimerId = 0;
  private callHoldTriggeredWheel = false;
  private voiceSchoolMode: 'neutral' | 'soothed' | 'scattered' = 'neutral';
  private voiceSchoolTimer = 0;
  private voiceSchoolOrigin = new THREE.Vector3();
  private voiceSquidAlertMult = 1.0;
  private voiceSquidAlertTimer = 0;
  private lastVoiceUsed: SongVoiceId = 'whisper';
  private gamepadPrevLb = false;
  private gamepadPrevRb = false;
  private gamepadPrevCall = false;
  private musicCtxScratch: MusicDirectorContext = {
    screenState: 'title',
    outcome: null,
    chapter: 1,
    roomId: 'ch1_nest',
    playerZ: 4,
    squidAlert: 'calm',
    openingBeat: 'calm',
    openingHush01: 0,
    ch1AnomalyPulseActive: false,
    ch1CreviceHookActive: false,
    ch6HeartAwakened: false,
    ch10HatchlingJustBorn: false,
    ch14BeaconLit: false,
    endingChoiceOpen: false,
    chosenEnding: null,
    silencePresenceState: 'dormant',
    silenceIntensity01: 0,
  };
  private silenceState: SilencePresenceState = createEmptySilencePresenceState();
  private silenceLastZoneId: SilenceZoneId | null = null;
  private silenceEchoCueCooldownSec = 0;
  private silenceSchoolDistortNotified = false;
  private silenceStoneHintNotified = false;
  private silenceMildredHintNotified = false;
  private silenceNestTraceNotified = false;
  private silencePolarHintNotified = false;
  private silenceTraceGroup: THREE.Group = new THREE.Group();
  private silenceTraceVisuals: Array<{
    echoId: FalseEchoId;
    group: THREE.Group;
    ring: THREE.Mesh;
    inner: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    innerMat: THREE.MeshBasicMaterial;
  }> = [];
  private ch1GodRayBaseIntensity = 1.0;
  private horizonLeviathanRig: HorizonLeviathanRig | null = null;
  private ch1AnomalyStoneRig: Ch1AnomalyStoneRig | null = null;
  private echoMemoryTrailRig: EchoMemoryTrailRig | null = null;
  private cachedArchiveEvidenceIds: string[] = [];
  private lastArchiveEvidenceSig = '';
  private eggEchoTimer = 0;
  private eggEchoText: string | null = null;
  private toastTimer = 0;
  private toastText: string | null = null;
  private lastHudEmitMs = 0;
  private lastQuestSyncMs = -1000;
  private projectedScreenScratch = { x: 0, y: 0, visible: false };
  private static readonly EMPTY_BUBBLES: FloatingBubble[] = [];
  private lastHudSig = '';
  private lastBubblesSig = '';
  private lastEmittedBubbles: FloatingBubble[] = UnderwaterEngine.EMPTY_BUBBLES;
  private _questInputScratch: ChapterQuestInput = {
    chapter: 1,
    playerZ: 4,
    npcsMet: [],
    borisMugCarried: false,
    pelicanGateOpen: false,
    crabScrapsCount: 0,
    crabScrapsTotal: 3,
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
    pafnutiyInflated: false,
    callReactionActive: false,
    bathyscapheOpen: false,
    riftGateOpen: false,
    tideSchoolLessons: 0,
    schoolGateOpen: false,
    lighthouseLit: false,
    templeChoiceMade: false,
  };
  private lastCampaignRef: CampaignState | null = null;
  private cachedUnlockedSkins: GlowSkinId[] = [];
  private cachedUpgrades: string[] = [];
  private cachedQuests!: QuestStatus;
  private cachedCollectedRelicIds: string[] = [];
  private cachedBestRankByChapter: Partial<Record<ChapterId, ChapterRank>> = {};
  private cachedBestStarsByChapter: Partial<Record<ChapterId, number>> = {};
  private cachedNpcsMet: string[] = [];
  private cachedAllyQuests: AllyQuestId[] = [];
  private cachedUnlockedEndings: EndingId[] = [];
  private cachedAllyBoonRef: readonly AllyQuestId[] | null = null;
  private cachedAllyBoons: StoryExpansionBoons = computeStoryExpansionBoons([]);
  private cachedTotalDeaths = 0;
  private cachedBoonIdsRef: readonly string[] | null = null;
  private cachedRelicBoons: RelicBoonState = getRelicBoonState([]);
  private cachedControlSettings!: ControlSettings;
  private cachedGameSettings!: GameSettings;
  private allowShiftDescendCached = true;
  private boundKeysSet = new Set<string>();
  private savedHighestChapter = 1;
  private savedPearls = 0;
  private completionLabel: string | null = null;

  // Input, control settings & world settings state
  private onToggleFullscreen?: () => void;
  private controlSettings: ControlSettings = loadControlSettings();
  private gameSettings: GameSettings = loadGameSettings(undefined, SUPPORTED_LANGUAGE_IDS);
  private controlsActive = true;
  private keys = new Set<string>();
  private externalBridgeKeys: Partial<
    Record<'forward' | 'backward' | 'turnLeft' | 'turnRight' | 'ascend' | 'descend', boolean>
  > = {};
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private hasLastPointer = false;
  private isLeftMouseDown = false;
  private isRightMouseDown = false;
  private lmbDownOriginX = 0;
  private lmbDownOriginY = 0;
  private lmbDownTimeMs = 0;
  private lmbDragExceeded = false;
  private rmbDownOriginX = 0;
  private rmbDownOriginY = 0;
  private rmbDownTimeMs = 0;
  private rmbDragExceeded = false;
  private lastRmbActivityMs = 0;
  private pendingOrbitLeft = false;
  private pendingOrbitRight = false;
  private panDragActive = false;
  private lastMmbDownMs = 0;
  private viewportWidth = 1280;
  private viewportHeight = 720;
  private windowHadFocus =
    typeof document !== 'undefined' && typeof document.hasFocus === 'function'
      ? document.hasFocus()
      : true;
  private lastQuestState: ChapterQuestState = computeChapterQuestState({
    chapter: 1,
    playerZ: 4,
    npcsMet: [],
    borisMugCarried: false,
    pelicanGateOpen: false,
    crabScrapsCount: 0,
    crabScrapsTotal: 3,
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
    pafnutiyInflated: false,
    callReactionActive: false,
    bathyscapheOpen: false,
    riftGateOpen: false,
    tideSchoolLessons: 0,
    schoolGateOpen: false,
    lighthouseLit: false,
    templeChoiceMade: false,
  });

  // Orbit / Zoom / Pan camera & Menu Cinema state
  private cameraOffset: CameraRigOffset = createDefaultCameraOffset();
  private titleParallaxX = 0;
  private titleParallaxY = 0;
  private heroPlayfulTimer = 0;
  private startFlythroughTimer = 0;
  private flythroughStartPos = new THREE.Vector3(0, 5.2, 11.5);
  private flythroughStartLook = new THREE.Vector3(0.5, 2.8, -4);

  // Title screen interactive 3D Squid button & escape sequence
  private titleSquidGroup!: THREE.Group;
  private titleSquidFallbackRig!: SquidRig;
  private titleSquidModelPivot: THREE.Group | null = null;
  private titleSquidGlowMats: Array<{ mat: THREE.MeshStandardMaterial; baseEmissive: number }> = [];
  private titleSquidFluoroUniforms: Array<{
    uFluoroFlash: { value: number };
    uFluoroColor: { value: THREE.Color };
    uFluoroPhase: { value: number };
  }> = [];
  private titleSquidAttackBurstFired = false;
  private titleSquidTentacleChains: Array<{
    b0: THREE.Object3D;
    b1: THREE.Object3D;
    b2: THREE.Object3D | null;
  }> = [];
  private titleSquidMantleBone: THREE.Object3D | null = null;
  private titleSquidArmForwardLocal = new THREE.Vector3(0.45, -0.35, 0.82).normalize();
  private titleSquidMixer: THREE.AnimationMixer | null = null;
  private titleSquidLight!: THREE.PointLight;
  private titleSquidHaloSprite!: THREE.Sprite;
  private titleSquidHaloMat!: THREE.SpriteMaterial;
  private titleSquidCoreSprite!: THREE.Sprite;
  private titleSquidCoreMat!: THREE.SpriteMaterial;
  private titleSquidClockSec = 0;
  private titleSquidInkMesh!: THREE.Group;
  private titleSquidInkMat!: THREE.MeshStandardMaterial;
  private titleSquidInkRig!: SquidInkCloudRig;
  private titleSquidAnchorNdc = { x: -0.52, y: -0.45 };
  private titleSquidHovered = false;
  private titleSquidFleeing = false;
  private titleSquidFleeTimer = 0;
  private titleSquidFleeStartMs = 0;
  private titleSquidFleeTimeoutId = 0;
  private titleSquidPendingChapter: ChapterId | undefined = undefined;
  private titleSquidPendingNewGame = false;
  private titleSquidFleeOrigin = new THREE.Vector3();
  private titleSquidFleeRight = new THREE.Vector3(1, 0, 0);
  private titleSquidFleeUp = new THREE.Vector3(0, 1, 0);
  private titleSquidFleeFwd = new THREE.Vector3(0, 0, -1);
  private titleSquidFleeBubbleAccum = 0;
  private titleSquidHoverScale = 1.0;

  // Touch & Virtual Joystick state + Adaptive External UI state
  private externalMobileMode = false;
  private activeInputMode: 'touch' | 'keyboard' = 'keyboard';
  private externalReducedEffects = false;
  private _compassTargetScratch = { x: 0, y: 0, z: -88 };
  private virtualStickX = 0;
  private virtualStickY = 0;
  private virtualAscend = false;
  private virtualDescend = false;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;

  // Double-click target swimming, right-click interaction, WoW target lock & beacon
  private clickTargetMeshes: THREE.Object3D[] = [];
  private interactiveObjects: THREE.Object3D[] = [];
  private currentTarget: THREE.Object3D | null = null;
  private targetLockRing!: THREE.Group;
  private targetLockRingRig!: TargetLockRingRig;
  private lastTargetFloorCh = -1;
  private lastTargetFloorX = Number.NaN;
  private lastTargetFloorZ = Number.NaN;
  private lastTargetFloorY = 0;
  private lastShadowFloorCh = -1;
  private lastShadowFloorX = Number.NaN;
  private lastShadowFloorZ = Number.NaN;
  private lastShadowFloorY = 0;
  private targetWorldPosScratch = new THREE.Vector3();
  private camForwardXZScratch = new THREE.Vector3();
  private camRightXZScratch = new THREE.Vector3();
  private activePortalRig: BioluminescentPortalRig | null = null;
  private isPortalHovered = false;
  private hoveredInteractLabel: string | null = null;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private swimTargetBuf = new THREE.Vector3();
  private swimTarget: THREE.Vector3 | null = null;
  private autopilotBestDistSq = Infinity;
  private autopilotStallSec = 0;
  private targetBeaconGroup!: THREE.Group;
  private targetBeaconRing!: THREE.Object3D;
  private targetBeaconCore!: THREE.Object3D;
  private targetBeaconBeam!: THREE.Object3D;
  private lastHoverCheckMs = 0;
  private lastTitleHoverMs = 0;

  constructor(
    container: HTMLElement,
    onHUDUpdate: (snapshot: HUDSnapshot) => void,
    autostart = false,
    onToggleFullscreen?: () => void,
  ) {
    this.container = container;
    this.onHUDUpdate = onHUDUpdate;
    this.onToggleFullscreen = onToggleFullscreen;

    const saved = loadSaveData();
    if (saved) {
      this.campaign = createCampaignFromSave(saved, 1);
      this.savedHighestChapter = saved.highestChapter;
      this.savedPearls = saved.pearls;
    }
    this.syncCollectionSets();
    this.syncControlDerivedFlags();
    this.cachedControlSettings = { ...this.controlSettings };
    this.cachedGameSettings = { ...this.gameSettings };

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const langParam = params.get('lang');
      if (langParam) {
        this.gameSettings = {
          ...this.gameSettings,
          language: resolveLanguageId(langParam),
        };
        this.cachedGameSettings = { ...this.gameSettings };
      }
    }

    const bootLang = this.gameSettings.language;
    this.bootDeferGameplayAssets = !autostart;
    this.loadingProgress = 14;
    this.loadingStage = t(bootLang, 'loadingStageInit');

    this.initThree();
    this.syncSavedSummary();
    this.syncBodyState('title');
    this.emitHUD(true);

    if (autostart) {
      this.ensureBootCompletedSync();
      const params =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams();
      const startChParam = Number(params.get('chapter'));
      const targetCh: ChapterId =
        Number.isInteger(startChParam) && startChParam >= 1 && startChParam <= 15
          ? (startChParam as ChapterId)
          : 1;
      this.loadingProgress = 100;
      this.loadingStage = t(bootLang, 'loadingStageWorld');
      this.startGame(false, targetCh);
      this.scheduleDeferredEnvironmentBake(120);
    } else {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      const texSteps = getProceduralTextureWarmupSteps(maxAniso);
      let stepIdx = 0;

      const finishBootProgress = () => {
        if (this.disposed) return;
        if (this.rendererPoolEntry) {
          this.rendererPoolEntry.shadersCompiled = true;
        }
        this.loadingProgress = 100;
        this.loadingStage = t(this.gameSettings.language, 'loadingStageWorld');
        this.emitHUD(true);
        this.scheduleDeferredEnvironmentBake(120);
        if (!this.isSoftwareGl && this.hasParallelShaderCompile) {
          const titleSquidTid = window.setTimeout(() => {
            if (this.disposed) return;
            void this.loadPersistentTitleSquid();
            void this.loadPersistentHeroOnly();
          }, 40);
          this.deferredStartupTimers.push(titleSquidTid);
        } else {
          void this.loadPersistentHeroOnly();
        }
      };

      const runSceneStep = () => {
        if (this.disposed) return;
        if (!this.persistentCoreInitialized) {
          this.loadingProgress = 58;
          this.emitHUD(true);
          this.initPersistentCore();
          this.applyGraphicsQualitySettings(false);
          this.audio.setVolumes(this.gameSettings.musicVolume, this.gameSettings.sfxVolume);
          this.audio.setMusicChangeListener(() => {
            if (!this.disposed) {
              this.emitHUD(true);
            }
          });
          this.persistentCoreInitialized = true;
          const sceneTid = window.setTimeout(runSceneStep, 0);
          this.deferredStartupTimers.push(sceneTid);
          return;
        }

        if (!this.worldBootCompleted) {
          this.loadingProgress = 78;
          this.loadingStage = t(this.gameSettings.language, 'loadingStageWorld');
          this.emitHUD(true);
          this.buildChapterScene(1, true);
          this.applyActiveSkinVisuals();
          this.bindEvents();
          this.syncRendererViewport(false);
          this.worldBootCompleted = true;
        }

        this.lastTimeMs = performance.now();
        this.tick();

        if (
          !this.isSoftwareGl &&
          this.hasParallelShaderCompile &&
          !this.rendererPoolEntry?.shadersCompiled &&
          typeof this.renderer.compileAsync === 'function'
        ) {
          this.loadingProgress = 92;
          this.loadingStage = t(this.gameSettings.language, 'loadingStageShaders');
          this.emitHUD(true);
          const safetyTid = window.setTimeout(finishBootProgress, 240);
          this.deferredStartupTimers.push(safetyTid);
          void this.renderer
            .compileAsync(this.scene, this.camera)
            .catch(() => undefined)
            .finally(() => {
              window.clearTimeout(safetyTid);
              finishBootProgress();
            });
        } else {
          finishBootProgress();
        }
      };

      const runNextTexStep = () => {
        if (this.disposed || this.persistentCoreInitialized) {
          if (!this.disposed && !this.worldBootCompleted) {
            runSceneStep();
          }
          return;
        }
        if (stepIdx === 0) {
          this.loadingProgress = 24;
          this.loadingStage = t(this.gameSettings.language, 'loadingStageTextures');
          this.emitHUD(true);
        }
        if (stepIdx < texSteps.length) {
          texSteps[stepIdx]();
          stepIdx++;
          this.loadingProgress = 24 + Math.round((stepIdx / texSteps.length) * 28);
          this.emitHUD(true);
          const nextTid = window.setTimeout(
            stepIdx < texSteps.length ? runNextTexStep : runSceneStep,
            0,
          );
          this.deferredStartupTimers.push(nextTid);
        } else {
          runSceneStep();
        }
      };

      const stage1Tid = window.setTimeout(runNextTexStep, 0);
      this.deferredStartupTimers.push(stage1Tid);
    }
  }

  private ensureBootCompletedSync(): void {
    if (this.disposed) return;
    if (!this.persistentCoreInitialized) {
      this.initPersistentCore();
      this.applyGraphicsQualitySettings(false);
      this.audio.setVolumes(this.gameSettings.musicVolume, this.gameSettings.sfxVolume);
      this.audio.setMusicChangeListener(() => {
        if (!this.disposed) {
          this.emitHUD(true);
        }
      });
      this.persistentCoreInitialized = true;
    }
    if (!this.worldBootCompleted) {
      this.buildChapterScene(1, this.bootDeferGameplayAssets);
      this.applyActiveSkinVisuals();
      this.bindEvents();
      this.syncRendererViewport(false);
      this.worldBootCompleted = true;
      this.lastTimeMs = performance.now();
      this.tick();
      if (!this.isSoftwareGl && this.hasParallelShaderCompile) {
        const extTid = window.setTimeout(() => {
          if (this.disposed) return;
          void this.loadPersistentTitleSquid();
          void this.loadPersistentHeroOnly();
          if (!this.bootDeferGameplayAssets) {
            this.ensureGameplayAssetsLoaded();
          }
        }, 40);
        this.deferredStartupTimers.push(extTid);
      } else {
        void this.loadPersistentHeroOnly();
      }
    }
    this.loadingProgress = 100;
  }

  private envBakeScheduled = false;
  private scheduleDeferredEnvironmentBake(delayMs = 120): void {
    if (
      this.envBakeScheduled ||
      this.disposed ||
      this.isSoftwareGl ||
      !this.hasParallelShaderCompile ||
      !this.rendererPoolEntry
    ) {
      return;
    }
    if (this.rendererPoolEntry.envMapRT) {
      this.envBakeScheduled = true;
      this.scene.environment = this.rendererPoolEntry.envMapRT.texture;
      this.scene.environmentIntensity =
        GRAPHICS_PRESETS[this.gameSettings.graphicsQuality].envMapIntensity;
      return;
    }
    this.envBakeScheduled = true;
    const pmremTimer = window.setTimeout(() => {
      if (this.disposed || !this.rendererPoolEntry) return;
      const envTex = ensureSharedEnvironmentMap(
        this.rendererPoolEntry,
        createUnderwaterEnvironmentScene,
      );
      if (envTex) {
        this.scene.environment = envTex;
        this.scene.environmentIntensity =
          GRAPHICS_PRESETS[this.gameSettings.graphicsQuality].envMapIntensity;
      }
    }, delayMs);
    this.deferredStartupTimers.push(pmremTimer);
  }

  private initThree(): void {
    const rect = this.container.getBoundingClientRect();
    this.viewportWidth = Math.max(320, rect.width || window.innerWidth);
    this.viewportHeight = Math.max(240, rect.height || window.innerHeight);

    const ch1 = CHAPTERS[1];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ch1.fogColor);
    // Methodology requirement: <fogExp2 attach="fog" args={['#052236', 0.015]} />
    this.scene.fog = new THREE.FogExp2(ch1.fogColor, ch1.fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      58,
      this.viewportWidth / this.viewportHeight,
      0.2,
      140,
    );
    this.camera.position.set(0, 5.2, 11.5);

    const entry = acquireThreeRenderer({
      width: this.viewportWidth,
      height: this.viewportHeight,
      scene: this.scene,
      camera: this.camera,
    });
    this.rendererPoolEntry = entry;
    this.isSoftwareGl = entry.isSoftwareGl;
    this.hasParallelShaderCompile = entry.hasParallelShaderCompile;
    this.renderer = entry.renderer;
    this.composer = entry.composer;
    this.bloomPass = entry.bloomPass;
    this.opticalPass = entry.opticalPass;

    if (entry.envMapRT) {
      this.envBakeScheduled = true;
      this.scene.environment = entry.envMapRT.texture;
      this.scene.environmentIntensity =
        GRAPHICS_PRESETS[this.gameSettings.graphicsQuality].envMapIntensity;
    }

    if (this.renderer.domElement.parentNode !== this.container) {
      this.container.appendChild(this.renderer.domElement);
    }

    // WoW-style OrbitControls: wheel zoom only, rotation/pan disabled to prevent mouse conflict
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableRotate = false;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.enableDamping = false;
    this.controls.minDistance = MIN_CAMERA_DISTANCE;
    this.controls.maxDistance = MAX_CAMERA_DISTANCE;
    this.controls.zoomSpeed = 0.9;
    this.controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: null as unknown as THREE.MOUSE,
      RIGHT: null as unknown as THREE.MOUSE,
    };
    this.controls.touches = {
      ONE: null as unknown as THREE.TOUCH,
      TWO: null as unknown as THREE.TOUCH,
    };
    this.controls.target.set(this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z);
    this.controls.enabled = false;
    this.controls.addEventListener('change', this.handleControlsChange);
    // Detach OrbitControls' pointer/contextmenu listeners so it handles wheel zoom only
    // and never calls setPointerCapture/releasePointerCapture during LMB+RMB dragging.
    const ocListeners = this.controls as unknown as {
      _onPointerDown?: EventListener;
      _onPointerUp?: EventListener;
      _onContextMenu?: EventListener;
    };
    if (ocListeners._onPointerDown) {
      this.renderer.domElement.removeEventListener('pointerdown', ocListeners._onPointerDown);
    }
    if (ocListeners._onPointerUp) {
      this.renderer.domElement.removeEventListener('pointercancel', ocListeners._onPointerUp);
    }
    if (ocListeners._onContextMenu) {
      this.renderer.domElement.removeEventListener('contextmenu', ocListeners._onContextMenu);
    }
  }

  private ambientLight!: THREE.AmbientLight;
  private hemiLight!: THREE.HemisphereLight;
  private spotLight!: THREE.SpotLight;
  private sunDirLight!: THREE.DirectionalLight;
  private rimDirLight!: THREE.DirectionalLight;
  private sandTex!: SandTextures;
  private rustedHullTex: PBRSurfaceTextures | null = null;
  private weatheredWoodTex: PBRSurfaceTextures | null = null;
  private nacreTex!: SandTextures;
  private fishScaleTex!: PBRSurfaceTextures;
  private carapaceTex: PBRSurfaceTextures | null = null;
  private octoSkinTex: PBRSurfaceTextures | null = null;
  private ambientFishGroup = new THREE.Group();

  private getCarapaceTex(): PBRSurfaceTextures {
    if (!this.carapaceTex) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.carapaceTex = createCarapaceTextures(maxAniso);
    }
    return this.carapaceTex;
  }

  private getOctoSkinTex(): PBRSurfaceTextures {
    if (!this.octoSkinTex) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.octoSkinTex = createOctopusSkinTextures(maxAniso);
    }
    return this.octoSkinTex;
  }

  private getRustedHullTex(): PBRSurfaceTextures {
    if (!this.rustedHullTex) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.rustedHullTex = createRustedHullTextures(maxAniso);
    }
    return this.rustedHullTex;
  }

  private getWeatheredWoodTex(): PBRSurfaceTextures {
    if (!this.weatheredWoodTex) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.weatheredWoodTex = createWeatheredWoodTextures(maxAniso);
    }
    return this.weatheredWoodTex;
  }

  private initPersistentCore(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const qualInitCore = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const ch1 = CHAPTERS[1];

    // 1. Persistent 3-point + rim lighting updated per chapter
    this.ambientLight = new THREE.AmbientLight('#143a4d', 0.52);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight('#52a8cc', '#0a1f2b', 0.6);
    this.scene.add(this.hemiLight);

    this.spotLight = new THREE.SpotLight(
      ch1.spotColor,
      62,
      98,
      Math.PI / 2.7,
      0.95,
      1.32,
    );
    this.spotLight.position.set(0, 32, -16);
    this.spotLight.target.position.set(0, -2, -26);
    this.scene.add(this.spotLight);
    this.scene.add(this.spotLight.target);

    this.sunDirLight = new THREE.DirectionalLight('#74cff2', 0.78);
    this.sunDirLight.position.set(12, 28, 10);
    if (!this.isSoftwareGl) {
      this.sunDirLight.castShadow = qualInitCore.shadows;
      this.sunDirLight.shadow.mapSize.set(
        qualInitCore.shadowMapSize,
        qualInitCore.shadowMapSize,
      );
      this.sunDirLight.shadow.radius = 2.0;
      this.sunDirLight.shadow.camera.left = -22;
      this.sunDirLight.shadow.camera.right = 22;
      this.sunDirLight.shadow.camera.top = 22;
      this.sunDirLight.shadow.camera.bottom = -22;
      this.sunDirLight.shadow.camera.near = 2;
      this.sunDirLight.shadow.camera.far = 72;
      this.sunDirLight.shadow.bias = -0.0004;
      this.sunDirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunDirLight);
    this.scene.add(this.sunDirLight.target);

    this.rimDirLight = new THREE.DirectionalLight('#3899b8', 0.44);
    this.rimDirLight.position.set(-16, 12, -32);
    this.scene.add(this.rimDirLight);

    // Volumetric God Rays (material cached on group.userData for O(1) uniform updates)
    this.godRays = createGodRayBeams();
    this.godRayMat = (this.godRays.userData.beamMaterial as THREE.ShaderMaterial) ?? null;
    this.scene.add(this.godRays);

    // Shared procedural PBR textures needed immediately for Chapter 1 / Title (owned by textures.ts cache)
    this.sandTex = createSandTextures(maxAniso);
    this.coralTex = createCoralTextures(maxAniso);
    this.nacreTex = createNacreTextures(maxAniso);
    this.fishScaleTex = createFishScaleTextures(maxAniso);

    // GPU-animated Bioluminescent Plankton & Marine Snow Bokeh (0 CPU updates per frame)
    const pTex = createParticleGlowTexture();
    this.planktonCount = 680;
    const planktonPos = new Float32Array(this.planktonCount * 3);
    const planktonColors = new Float32Array(this.planktonCount * 3);
    const planktonPhase = new Float32Array(this.planktonCount);
    const planktonScale = new Float32Array(this.planktonCount);
    const tintCyan = new THREE.Color('#7cf5ff');
    const tintPale = new THREE.Color('#ccf7ff');
    const tintGold = new THREE.Color('#ffd98a');
    for (let i = 0; i < this.planktonCount; i++) {
      planktonPos[i * 3] = (Math.random() - 0.5) * 70;
      planktonPos[i * 3 + 1] = -4.5 + Math.random() * 20.5;
      planktonPos[i * 3 + 2] = 24 - Math.random() * 134;
      planktonPhase[i] = Math.random() * Math.PI * 2;
      planktonScale[i] = 0.72 + Math.random() * 0.85;
      const col = i % 7 === 0 ? tintGold : i % 3 === 0 ? tintPale : tintCyan;
      planktonColors[i * 3] = col.r;
      planktonColors[i * 3 + 1] = col.g;
      planktonColors[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(planktonPos, 3));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(planktonColors, 3));
    pGeo.setAttribute('aPhase', new THREE.BufferAttribute(planktonPhase, 1));
    pGeo.setAttribute('aScale', new THREE.BufferAttribute(planktonScale, 1));

    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uMap: { value: pTex },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aScale;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec3 p = position;
          float driftSpeed = 0.14 + fract(aPhase * 1.37) * 0.14;
          p.y = -4.0 + mod(p.y + 4.0 + uTime * driftSpeed, 15.0);
          p.x += sin(uTime * 0.55 + aPhase) * 0.42;
          p.z += cos(uTime * 0.42 + aPhase * 1.3) * 0.35;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mvPos.z);
          gl_PointSize = clamp((92.0 * aScale * uPixelRatio) / dist, 1.5, 22.0);
          vColor = aColor;
          vTwinkle = 0.52 + 0.48 * sin(uTime * 1.9 + aPhase * 3.1);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float alpha = tex.a * (0.45 + 0.42 * vTwinkle);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(vColor * (0.85 + 0.35 * vTwinkle), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.planktonMat = pMat;
    this.planktonPoints = new THREE.Points(pGeo, pMat);
    this.planktonPoints.frustumCulled = false;
    this.scene.add(this.planktonPoints);
    this.disposables.push(pGeo, pMat);

    // Pre-allocated pooled swim & pickup bubble stream (InstancedMesh, zero GC)
    const bubbleGeo = new THREE.SphereGeometry(0.042, 7, 7);
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: '#9cf8ff',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.bubbleInstMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, this.maxBubbles);
    this.bubbleInstMesh.frustumCulled = false;
    this.bubbleInstMesh.visible = false;
    _dummy.scale.setScalar(0);
    _dummy.updateMatrix();
    for (let i = 0; i < this.maxBubbles; i++) {
      this.bubbleInstMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.bubbleInstMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.bubbleInstMesh);
    this.disposables.push(bubbleGeo, bubbleMat);

    this.playerRig = createPlayerFishRig(this.fishScaleTex);
    this.playerRig.group.position.copy(this.playerPos);
    this.scene.add(this.playerRig.group);
    this.disposables.push(...this.playerRig.eyes.geometries, ...this.playerRig.eyes.materials);

    this.playerShadow = createContactShadowDisc();
    this.playerShadow.position.set(this.playerPos.x, 0.04, this.playerPos.z);
    this.scene.add(this.playerShadow);

    const qualInit = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQualInit = qualInit.id === 'very_low' || qualInit.id === 'low';
    this.eggMesh = createEggMesh(isLowQualInit, qualInit.extraPointLights);
    this.eggMesh.position.set(1.2, 3.2, 2.2);
    this.eggMesh.userData.interactable = {
      type: 'egg',
      label: t(this.gameSettings.language, 'labelEgg'),
    } satisfies InteractableMeta;
    this.scene.add(this.eggMesh);

    this.carriedEggRig = createEggMesh(true, false);
    this.carriedEggRig.scale.setScalar(0.52);
    this.carriedEggRig.visible = false;
    this.scene.add(this.carriedEggRig);

    this.babyHatchlingRig = createBabyHatchlingRig(this.fishScaleTex);
    this.babyHatchlingRig.group.visible = false;
    this.scene.add(this.babyHatchlingRig.group);
    this.disposables.push(
      ...this.babyHatchlingRig.eyes.geometries,
      ...this.babyHatchlingRig.eyes.materials,
    );

    this.squidRig = createSquidRig(this.getOctoSkinTex());
    this.squidRig.group.position.set(
      this.squid.position.x,
      this.squid.position.y,
      this.squid.position.z,
    );
    this.scene.add(this.squidRig.group);
    this.disposables.push(...this.squidRig.eyes.geometries, ...this.squidRig.eyes.materials);

    this.scene.add(this.ambientFishGroup);

    // Expanding sculptural acoustic Call Wave rig (GLSL Fresnel torus + echo ring + corona + instanced droplets)
    const callRig = createAcousticCallWaveRig();
    this.callWaveMat = new THREE.MeshBasicMaterial({
      color: '#5ef7e6',
      transparent: true,
      opacity: 0,
    });
    this.callWaveRing = callRig.mesh;
    this.callWaveUniforms = callRig.uniforms;
    this.callWaveDropletMat = callRig.dropletMat;
    this.scene.add(this.callWaveRing);
    this.disposables.push(this.callWaveMat, ...callRig.disposables);

    // Double-click target astrolabe beacon
    const beaconRig = createTargetBeaconRig();
    this.targetBeaconGroup = beaconRig.group;
    this.targetBeaconGroup.visible = false;
    this.targetBeaconRing = beaconRig.ringGroup;
    this.targetBeaconCore = beaconRig.coreGroup;
    this.targetBeaconBeam = beaconRig.spireGroup;
    this.scene.add(this.targetBeaconGroup);
    this.disposables.push(...beaconRig.disposables);

    // WoW active target lock reticle rig
    const lockRig = createTargetLockRingRig();
    this.targetLockRingRig = lockRig;
    this.targetLockRing = lockRig.group;
    this.targetLockRing.visible = false;
    this.scene.add(this.targetLockRing);
    this.disposables.push(...lockRig.disposables);

    // Interactive Title Screen Squid (library firefly-squid-glowing.glb + instant procedural fallback)
    this.titleSquidGroup = new THREE.Group();
    this.titleSquidFallbackRig = createSquidRig(this.getOctoSkinTex());
    this.titleSquidFallbackRig.group.scale.setScalar(0.46);
    this.titleSquidFallbackRig.group.rotation.set(0.18, Math.PI * 0.3, 0);
    this.titleSquidLight = new THREE.PointLight('#64fff7', 6.5, 16, 1.0);
    this.scene.add(this.titleSquidLight);

    const haloTex = getCachedHaloSpriteTexture();
    this.titleSquidHaloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: '#00ffe8',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    });
    this.titleSquidHaloSprite = new THREE.Sprite(this.titleSquidHaloMat);
    this.titleSquidHaloSprite.scale.set(2.8, 2.8, 1);

    this.titleSquidCoreMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: '#48fff4',
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    });
    this.titleSquidCoreSprite = new THREE.Sprite(this.titleSquidCoreMat);
    this.titleSquidCoreSprite.scale.set(1.4, 1.4, 1);
    this.disposables.push(this.titleSquidHaloMat, this.titleSquidCoreMat);

    this.titleSquidGroup.add(
      this.titleSquidFallbackRig.group,
      this.titleSquidHaloSprite,
      this.titleSquidCoreSprite,
    );
    this.scene.add(this.titleSquidGroup);

    this.titleSquidInkRig = createSquidInkCloudRig(
      this.isSoftwareGl || this.gameSettings.graphicsQuality === 'very_low',
    );
    this.titleSquidInkMat = this.titleSquidInkRig.coreMat;
    this.titleSquidInkMesh = this.titleSquidInkRig.group;
    this.titleSquidInkMesh.visible = false;
    this.scene.add(this.titleSquidInkMesh);
    for (let i = 0; i < this.titleSquidInkRig.disposables.length; i++) {
      this.disposables.push(this.titleSquidInkRig.disposables[i]);
    }

    this.scene.add(this.chapterGroup);
  }

  private ensureGameplayAssetsLoaded(): void {
    if (this.disposed) return;
    const sp =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const forceExternal =
      sp.has('fishPack') ||
      sp.has('ambientPack') ||
      sp.has('fish') ||
      sp.has('jellyfish') ||
      sp.has('octopus') ||
      sp.has('pufferfish') ||
      sp.has('squidPredatorUrl') ||
      sp.has('entranceUrl');
    if ((this.isSoftwareGl || !this.hasParallelShaderCompile) && !forceExternal) {
      return;
    }
    if (!this.gameplayAssetsStarted) {
      this.gameplayAssetsStarted = true;
      const urls = resolveAssetUrls();
      void this.loadPersistentSquidPredator();
      if ((sp.has('fishPack') || sp.has('ambientPack')) && !urls.fish && urls.tropicalFishPack) {
        void this.populateAmbientFishSchool(urls.tropicalFishPack);
      }
    }
    if (this.activeSceneChapter === 1 && !this.chapter1ExternalsStarted) {
      this.chapter1ExternalsStarted = true;
      void this.applyChapterExternalModels(1);
    }
  }

  private syncControlDerivedFlags(): void {
    this.boundKeysSet.clear();
    const kb = this.controlSettings.keyBindings;
    for (const k in kb) {
      const code = kb[k as GameAction];
      if (code) this.boundKeysSet.add(code);
    }
    this.allowShiftDescendCached = !this.boundKeysSet.has('ShiftLeft');
  }

  private syncCollectionSets(): void {
    this.collectedPearlSet.clear();
    const pearls = this.campaign.collectedPearlIds;
    for (let i = 0; i < pearls.length; i++) {
      this.collectedPearlSet.add(pearls[i]);
    }
    this.collectedRelicSet.clear();
    const relics = this.campaign.collectedRelicIds;
    for (let i = 0; i < relics.length; i++) {
      this.collectedRelicSet.add(relics[i]);
    }
    this.collectedScrapSet.clear();
    const scraps = this.collectedScrapIds;
    for (let i = 0; i < scraps.length; i++) {
      this.collectedScrapSet.add(scraps[i]);
    }
  }

  private disposeMixer(mixer: THREE.AnimationMixer | null): void {
    if (!mixer) return;
    mixer.stopAllAction();
    mixer.uncacheRoot(mixer.getRoot());
  }

  private disposeDisposableList(
    list: Array<{ dispose: () => void }>,
    seen?: Set<object>,
  ): void {
    const tracker = seen ?? _disposableSeenScratch;
    if (!seen) {
      tracker.clear();
    }
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || tracker.has(item)) continue;
      if ((item as { userData?: { sharedAsset?: boolean } }).userData?.sharedAsset) continue;
      tracker.add(item);
      item.dispose();
    }
    if (!seen) {
      tracker.clear();
    }
    list.length = 0;
  }

  private disposeParkedEntry(entry: ParkedChapterScene): void {
    this.disposeMixer(entry.mildredMixer);
    this.disposeMixer(entry.borisMixer);
    this.disposeMixer(entry.pafnutiyMixer);
    this.disposeMixer(entry.glafiraMixer);
    this.disposeMixer(entry.mantaMixer);
    for (let i = 0; i < entry.fireflySquidSchool.length; i++) {
      this.disposeMixer(entry.fireflySquidSchool[i].mixer);
    }
    _disposableSeenScratch.clear();
    this.disposeDisposableList(entry.chapterDisposables, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(entry.chapterGroup, _disposableSeenScratch);
    _disposableSeenScratch.clear();
    entry.chapterGroup.clear();
    entry.activePortalRig?.dispose();
    entry.horizonLeviathanRig?.dispose();
    entry.ch1AnomalyStoneRig?.dispose();
    entry.echoMemoryTrailRig?.dispose();
  }

  private disposeObjectTreeGeometriesAndMaterials(
    root: THREE.Object3D | null | undefined,
    seen: Set<object>,
  ): void {
    if (!root) return;
    root.traverse((obj) => {
      const renderable = obj as THREE.Mesh;
      if (
        renderable.geometry &&
        !renderable.geometry.userData?.sharedAsset &&
        !seen.has(renderable.geometry)
      ) {
        seen.add(renderable.geometry);
        renderable.geometry.dispose();
      }
      const mat = renderable.material;
      if (Array.isArray(mat)) {
        for (let i = 0; i < mat.length; i++) {
          if (mat[i] && !mat[i].userData?.sharedAsset && !seen.has(mat[i])) {
            seen.add(mat[i]);
            mat[i].dispose();
          }
        }
      } else if (mat && !mat.userData?.sharedAsset && !seen.has(mat)) {
        seen.add(mat);
        mat.dispose();
      }
    });
  }

  private clearChapterScene(detachFreshContainers = false): void {
    this.chapterBuildEpoch++;
    if (detachFreshContainers) {
      this.scene.remove(this.chapterGroup);
      this.chapterGroup = new THREE.Group();
      this.scene.add(this.chapterGroup);
      this.coralContainer = new THREE.Group();
      this.rockContainer = new THREE.Group();
      this.pearlMeshes = new Map<string, THREE.Group>();
      this.scrapMeshes = new Map<string, THREE.Group>();
      this.chapterDisposables = [];
    } else {
      this.disposeMixer(this.mildredMixer);
      this.disposeMixer(this.borisMixer);
      this.disposeMixer(this.pafnutiyMixer);
      this.disposeMixer(this.glafiraMixer);
      this.disposeMixer(this.mantaMixer);
      for (let i = 0; i < this.fireflySquidSchool.length; i++) {
        this.disposeMixer(this.fireflySquidSchool[i].mixer);
      }
      _disposableSeenScratch.clear();
      this.disposeDisposableList(this.chapterDisposables, _disposableSeenScratch);
      this.disposeObjectTreeGeometriesAndMaterials(this.chapterGroup, _disposableSeenScratch);
      _disposableSeenScratch.clear();
      this.chapterGroup.clear();
      this.pearlMeshes.clear();
      this.scrapMeshes.clear();
      this.coralContainer.clear();
      this.rockContainer.clear();
      if (this.activePortalRig) {
        this.activePortalRig.dispose();
      }
      if (this.horizonLeviathanRig) {
        this.horizonLeviathanRig.dispose();
      }
      if (this.ch1AnomalyStoneRig) {
        this.ch1AnomalyStoneRig.dispose();
      }
      if (this.echoMemoryTrailRig) {
        this.echoMemoryTrailRig.dispose();
      }
    }
    this.horizonLeviathanRig = null;
    this.ch1AnomalyStoneRig = null;
    this.echoMemoryTrailRig = null;
    this.clickTargetMeshes = [];
    this.interactiveObjects = [this.eggMesh];
    this.coralMatrices = [];
    this.rockMatrices = [];
    this.lastShadowSnapZ = Number.NaN;
    this.lastOpticalDepth01 = Number.NaN;
    this.lastThermal01 = Number.NaN;
    this.shrineResonanceActive = false;
    if (this.opticalPass?.uniforms.uThermal01) {
      this.opticalPass.uniforms.uThermal01.value = 0;
    }

    this.mildredMixer = null;
    this.mildredRig = null;
    this.mildredUsingExternalModel = false;
    this.shrimpRig = null;
    this.borisRig = null;
    this.borisMixer = null;
    this.borisUsingExternalModel = false;
    this.pafnutiyRig = null;
    this.pafnutiyMixer = null;
    this.mugMesh = null;
    this.pelicanGateRig = null;
    this.whaleRig = null;
    this.hermitCrabRig = null;
    this.glafiraRig = null;
    this.glafiraMixer = null;
    this.glafiraUsingExternalModel = false;
    this.mantaRig = null;
    this.mantaMixer = null;
    this.ch3DebrisRig = null;
    this.criticCrabsRig = null;
    this.ch4GateRig = null;
    this.whaleContainerMesh = null;
    this.queenAnglerRig = null;
    this.ventRigs = [];
    this.ch5LureMesh = null;
    this.ch5GateRig = null;
    this.ch6AltarRig = null;
    this.updraftRigs = [];
    this.youngWhaleRig = null;
    this.ch7GateRig = null;
    this.ch8SporeLanterns = [];
    this.ch8GateRig = null;
    this.keshaRig = null;
    this.ch9Searchlights = [];
    this.ch9GateRig = null;
    this.ch11BathyscapheRig = null;
    this.ch12GateRig = null;
    this.ch13GateRig = null;
    this.ch14LighthouseRig = null;
    this.ch14GateRig = null;
    this.ch15TempleAltarRig = null;
    this.iceShelfCrystals = [];
    this.loreRelicMesh = null;
    this.abyssalShrineRig = null;
    this.abyssalShrineId = null;
    this.secondaryLights = [];
    this.fireflySquidSchool = [];
    this.slipstreamRingRigs = [];
    this.kelpStealthRigs = [];
    this.slipstreamBoostTimer = 0;
    this.lastSlipstreamRingId = null;
    this.inKelpStealthActive = false;
    this.kelpStealthNoiseMult = 1.0;
    this.callReactionTimer = 0;
    this.guardianWhisperTimer = 0;
    this.activePortalRig = null;
    this.isPortalHovered = false;
    this.hoveredInteractLabel = null;
  }

  private parkCurrentChapterScene(): void {
    this.silenceState = deactivateSilenceForScenePark(this.silenceState);
    this.silenceLastZoneId = null;
    this.silenceTraceGroup.visible = false;
    this.audio.setSilenceAtmosphere01(0);
    const prevChapter = this.activeSceneChapter;
    const stale = this.chapterScenePool.get(prevChapter);
    if (stale) {
      this.disposeParkedEntry(stale);
      this.chapterScenePool.delete(prevChapter);
    }
    while (this.chapterScenePool.size >= MAX_PARKED_CHAPTERS) {
      const oldestKey = this.chapterScenePool.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.chapterScenePool.get(oldestKey);
      if (oldest) {
        this.disposeParkedEntry(oldest);
      }
      this.chapterScenePool.delete(oldestKey);
    }
    this.chapterScenePool.set(prevChapter, {
      chapterId: prevChapter,
      chapterGroup: this.chapterGroup,
      coralContainer: this.coralContainer,
      rockContainer: this.rockContainer,
      chapterDisposables: this.chapterDisposables,
      activeShelters: this.activeShelters,
      activePearls: this.activePearls,
      clickTargetMeshes: this.clickTargetMeshes,
      interactiveObjects: this.interactiveObjects,
      pearlMeshes: this.pearlMeshes,
      coralMatrices: this.coralMatrices,
      rockMatrices: this.rockMatrices,
      mildredMixer: this.mildredMixer,
      mildredRig: this.mildredRig,
      mildredUsingExternalModel: this.mildredUsingExternalModel,
      shrimpRig: this.shrimpRig,
      borisRig: this.borisRig,
      borisMixer: this.borisMixer,
      borisUsingExternalModel: this.borisUsingExternalModel,
      pafnutiyRig: this.pafnutiyRig,
      pafnutiyMixer: this.pafnutiyMixer,
      mugMesh: this.mugMesh,
      pelicanGateRig: this.pelicanGateRig,
      whaleRig: this.whaleRig,
      hermitCrabRig: this.hermitCrabRig,
      glafiraRig: this.glafiraRig,
      glafiraMixer: this.glafiraMixer,
      glafiraUsingExternalModel: this.glafiraUsingExternalModel,
      mantaRig: this.mantaRig,
      mantaMixer: this.mantaMixer,
      ch3DebrisRig: this.ch3DebrisRig,
      scrapMeshes: this.scrapMeshes,
      criticCrabsRig: this.criticCrabsRig,
      ch4GateRig: this.ch4GateRig,
      whaleContainerMesh: this.whaleContainerMesh,
      queenAnglerRig: this.queenAnglerRig,
      ventRigs: this.ventRigs,
      ch5LureMesh: this.ch5LureMesh,
      ch5GateRig: this.ch5GateRig,
      ch6AltarRig: this.ch6AltarRig,
      updraftRigs: this.updraftRigs,
      youngWhaleRig: this.youngWhaleRig,
      ch7GateRig: this.ch7GateRig,
      ch8SporeLanterns: this.ch8SporeLanterns,
      ch8GateRig: this.ch8GateRig,
      keshaRig: this.keshaRig,
      ch9Searchlights: this.ch9Searchlights,
      ch9GateRig: this.ch9GateRig,
      ch11BathyscapheRig: this.ch11BathyscapheRig,
      ch12GateRig: this.ch12GateRig,
      ch13GateRig: this.ch13GateRig,
      ch14LighthouseRig: this.ch14LighthouseRig,
      ch14GateRig: this.ch14GateRig,
      ch15TempleAltarRig: this.ch15TempleAltarRig,
      iceShelfCrystals: this.iceShelfCrystals,
      loreRelicMesh: this.loreRelicMesh,
      abyssalShrineRig: this.abyssalShrineRig,
      abyssalShrineId: this.abyssalShrineId,
      secondaryLights: this.secondaryLights,
      fireflySquidSchool: this.fireflySquidSchool,
      slipstreamRingRigs: this.slipstreamRingRigs,
      kelpStealthRigs: this.kelpStealthRigs,
      activePortalRig: this.activePortalRig,
      horizonLeviathanRig: this.horizonLeviathanRig,
      ch1AnomalyStoneRig: this.ch1AnomalyStoneRig,
      echoMemoryTrailRig: this.echoMemoryTrailRig,
    });
    this.clearChapterScene(true);
  }

  private restoreParkedChapterScene(chapterId: ChapterId): boolean {
    const parked = this.chapterScenePool.get(chapterId);
    if (!parked) return false;
    this.chapterScenePool.delete(chapterId);
    if (this.activeSceneChapter !== chapterId && this.worldBootCompleted) {
      this.parkCurrentChapterScene();
    } else {
      this.clearChapterScene(false);
    }
    this.scene.remove(this.chapterGroup);
    this.chapterBuildEpoch++;
    this.activeSceneChapter = chapterId;
    this.chapterGroup = parked.chapterGroup;
    this.coralContainer = parked.coralContainer;
    this.rockContainer = parked.rockContainer;
    this.chapterDisposables = parked.chapterDisposables;
    this.activeShelters = parked.activeShelters;
    this.activePearls = parked.activePearls;
    this.clickTargetMeshes = parked.clickTargetMeshes;
    this.interactiveObjects = parked.interactiveObjects;
    this.pearlMeshes = parked.pearlMeshes;
    this.coralMatrices = parked.coralMatrices;
    this.rockMatrices = parked.rockMatrices;
    this.mildredMixer = parked.mildredMixer;
    this.mildredRig = parked.mildredRig;
    this.mildredUsingExternalModel = parked.mildredUsingExternalModel;
    this.shrimpRig = parked.shrimpRig;
    this.borisRig = parked.borisRig;
    this.borisMixer = parked.borisMixer;
    this.borisUsingExternalModel = parked.borisUsingExternalModel;
    this.pafnutiyRig = parked.pafnutiyRig;
    this.pafnutiyMixer = parked.pafnutiyMixer;
    this.mugMesh = parked.mugMesh;
    this.pelicanGateRig = parked.pelicanGateRig;
    this.whaleRig = parked.whaleRig;
    this.hermitCrabRig = parked.hermitCrabRig;
    this.glafiraRig = parked.glafiraRig;
    this.glafiraMixer = parked.glafiraMixer;
    this.glafiraUsingExternalModel = parked.glafiraUsingExternalModel;
    this.mantaRig = parked.mantaRig;
    this.mantaMixer = parked.mantaMixer;
    this.ch3DebrisRig = parked.ch3DebrisRig;
    this.scrapMeshes = parked.scrapMeshes;
    this.criticCrabsRig = parked.criticCrabsRig;
    this.ch4GateRig = parked.ch4GateRig;
    this.whaleContainerMesh = parked.whaleContainerMesh;
    this.queenAnglerRig = parked.queenAnglerRig;
    this.ventRigs = parked.ventRigs;
    this.ch5LureMesh = parked.ch5LureMesh;
    this.ch5GateRig = parked.ch5GateRig;
    this.ch6AltarRig = parked.ch6AltarRig;
    this.updraftRigs = parked.updraftRigs;
    this.youngWhaleRig = parked.youngWhaleRig;
    this.ch7GateRig = parked.ch7GateRig;
    this.ch8SporeLanterns = parked.ch8SporeLanterns;
    this.ch8GateRig = parked.ch8GateRig;
    this.keshaRig = parked.keshaRig;
    this.ch9Searchlights = parked.ch9Searchlights;
    this.ch9GateRig = parked.ch9GateRig;
    this.ch11BathyscapheRig = parked.ch11BathyscapheRig;
    this.ch12GateRig = parked.ch12GateRig;
    this.ch13GateRig = parked.ch13GateRig;
    this.ch14LighthouseRig = parked.ch14LighthouseRig;
    this.ch14GateRig = parked.ch14GateRig;
    this.ch15TempleAltarRig = parked.ch15TempleAltarRig;
    this.iceShelfCrystals = parked.iceShelfCrystals;
    this.loreRelicMesh = parked.loreRelicMesh;
    this.abyssalShrineRig = parked.abyssalShrineRig;
    this.abyssalShrineId = parked.abyssalShrineId;
    this.secondaryLights = parked.secondaryLights;
    this.fireflySquidSchool = parked.fireflySquidSchool;
    this.slipstreamRingRigs = parked.slipstreamRingRigs;
    this.kelpStealthRigs = parked.kelpStealthRigs;
    this.activePortalRig = parked.activePortalRig;
    this.horizonLeviathanRig = parked.horizonLeviathanRig;
    this.ch1AnomalyStoneRig = parked.ch1AnomalyStoneRig;
    this.echoMemoryTrailRig = parked.echoMemoryTrailRig;
    this.scene.add(this.chapterGroup);
    this.applyChapterAtmosphere(chapterId);
    this.refreshInteractableLabels();
    this.activateSilenceScene(chapterId);
    return true;
  }

  private switchToChapterScene(chapterId: ChapterId, deferExternalAssets = false): void {
    if (chapterId === this.activeSceneChapter && this.worldBootCompleted) {
      this.applyChapterAtmosphere(chapterId);
      this.activateSilenceScene(chapterId);
      return;
    }
    if (this.restoreParkedChapterScene(chapterId)) {
      return;
    }
    if (this.worldBootCompleted && this.activeSceneChapter !== chapterId) {
      this.parkCurrentChapterScene();
    }
    this.buildChapterScene(chapterId, deferExternalAssets);
    this.activateSilenceScene(chapterId);
  }

  private disposeParkedChapterPool(): void {
    for (const parked of this.chapterScenePool.values()) {
      this.disposeParkedEntry(parked);
    }
    this.chapterScenePool.clear();
  }

  private applyChapterAtmosphere(chapterId: ChapterId): void {
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const cfg = CHAPTERS[chapterId];
    const lgt = this.getLightingForChapter(chapterId);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.set(cfg.fogColor);
    } else {
      this.scene.background = new THREE.Color(cfg.fogColor);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(cfg.fogColor);
      this.scene.fog.density = cfg.fogDensity;
    } else {
      this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    }
    this.ambientLight.color.set(cfg.ambientColor);
    this.spotLight.color.set(cfg.spotColor);
    this.spotLight.intensity = lgt.spot;
    this.hemiLight.intensity = lgt.hemi;
    this.sunDirLight.intensity = lgt.sun;
    this.rimDirLight.intensity = lgt.rim;
    this.causticStrengthUniform.value = qual.causticsEnabled ? lgt.caustic : 0;
    this.applyGodRaysForChapter(chapterId, qual.causticsEnabled);
    this.ambientFishGroup.visible =
      chapterId === 1 ||
      chapterId === 10 ||
      chapterId === 11 ||
      chapterId === 13 ||
      chapterId === 14;
    for (let i = 0; i < this.secondaryLights.length; i++) {
      this.secondaryLights[i].visible = qual.extraPointLights;
    }
  }

  private collectGroupDisposables(root: THREE.Object3D): void {
    _disposableSeenScratch.clear();
    for (let i = 0; i < this.chapterDisposables.length; i++) {
      _disposableSeenScratch.add(this.chapterDisposables[i]);
    }
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (
          m.geometry &&
          !m.geometry.userData?.sharedAsset &&
          !_disposableSeenScratch.has(m.geometry)
        ) {
          _disposableSeenScratch.add(m.geometry);
          this.chapterDisposables.push(m.geometry);
        }
        if (Array.isArray(m.material)) {
          for (let i = 0; i < m.material.length; i++) {
            const mat = m.material[i];
            if (mat && !mat.userData?.sharedAsset && !_disposableSeenScratch.has(mat)) {
              _disposableSeenScratch.add(mat);
              this.chapterDisposables.push(mat);
            }
          }
        } else if (
          m.material &&
          !m.material.userData?.sharedAsset &&
          !_disposableSeenScratch.has(m.material)
        ) {
          _disposableSeenScratch.add(m.material);
          this.chapterDisposables.push(m.material);
        }
      }
    });
    _disposableSeenScratch.clear();
  }

  private collectSecondaryLights(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.PointLight && obj.userData?.isSecondaryLight === true) {
        this.secondaryLights.push(obj);
      }
    });
  }

  private getLightingForChapter(chapterId: ChapterId): {
    spot: number;
    hemi: number;
    sun: number;
    rim: number;
    caustic: number;
    floorTint: number;
    ridgeTint: number;
  } {
    return CHAPTER_LIGHTING_PRESETS[chapterId];
  }

  private buildChapterScene(chapterId: ChapterId, deferExternalAssets = false): void {
    const stale = this.chapterScenePool.get(chapterId);
    if (stale) {
      this.disposeParkedEntry(stale);
      this.chapterScenePool.delete(chapterId);
    }
    this.clearChapterScene(false);
    this.activeSceneChapter = chapterId;

    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const shadowsEnabled = qual.shadows && !this.isSoftwareGl;
    const cfg = CHAPTERS[chapterId];
    const lgt = this.getLightingForChapter(chapterId);

    this.applyChapterAtmosphere(chapterId);

    // Expanded 168x224m sandy/silty seabed contoured per chapter + underwater sun caustics shader
    const [segX, segZ] = this.isSoftwareGl ? [28, 42] : qual.seabedSegments;
    const floorGeo = new THREE.PlaneGeometry(168, 224, segX, segZ);
    floorGeo.rotateX(-Math.PI / 2);
    const posAttr = floorGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i) - 38;
      posAttr.setZ(i, z);
      posAttr.setY(i, getChapterFloorHeight(chapterId, x, z));
    }
    floorGeo.computeVertexNormals();

    const floorMat = new THREE.MeshStandardMaterial({
      color: lgt.floorTint,
      map: this.sandTex.map,
      normalMap: qual.id === 'very_low' ? null : this.sandTex.normalMap,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: qual.id === 'very_low' ? null : (this.sandTex.roughnessMap ?? null),
      roughness: qual.id === 'very_low' ? 0.88 : 1.0,
      metalness: 0.02,
      envMapIntensity: qual.envMapIntensity * 0.4,
    });
    this.causticStrengthUniform.value = qual.causticsEnabled ? lgt.caustic : 0;
    if (qual.causticsEnabled) {
      applyUnderwaterCausticsShader(floorMat, {
        timeUniform: this.causticTimeUniform,
        strengthUniform: this.causticStrengthUniform,
        chapterId,
        cacheKeyPrefix: 'seabed',
        instanced: false,
        upwardMin: 0.62,
        horizFadeDist: 22.0,
      });
    } else {
      floorMat.customProgramCacheKey = () => `seabed-flat-v4-ch${chapterId}`;
    }

    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = shadowsEnabled;
    floorMesh.castShadow = false;
    floorMesh.matrixAutoUpdate = false;
    floorMesh.updateMatrix();
    this.chapterGroup.add(floorMesh);
    this.clickTargetMeshes.push(floorMesh);
    this.chapterDisposables.push(floorGeo, floorMat);

    this.buildHorizonSilhouettes(chapterId, lgt.ridgeTint);

    const fastMode = this.isSoftwareGl || !this.hasParallelShaderCompile;
    const natureField = buildNatureField({
      chapterId,
      densityScale: fastMode ? qual.foliageDensity * 0.55 : qual.foliageDensity,
      isSoftwareGl: fastMode,
      seagrassTimeUniform: this.seagrassTimeUniform,
      causticTimeUniform: this.causticTimeUniform,
      causticStrengthUniform: this.causticStrengthUniform,
      causticsEnabled: qual.causticsEnabled,
      coralMap: this.coralTex.map,
      coralBumpMap: isLowQual || fastMode ? undefined : this.coralTex.bumpMap,
      shadowsEnabled,
      envMapIntensity: qual.envMapIntensity * 0.4,
    });
    this.chapterGroup.add(natureField.group);
    this.chapterDisposables.push(...natureField.disposables);

    if (
      chapterId === 1 ||
      chapterId === 2 ||
      chapterId === 3 ||
      chapterId === 8 ||
      chapterId === 9 ||
      chapterId === 10 ||
      chapterId === 11 ||
      chapterId === 13 ||
      chapterId === 14
    ) {
      const shoalCount = isLowQual ? 12 : qual.id === 'medium' ? 24 : 38;
      const shoal = createInstancedFishShoal({
        chapterId,
        count: shoalCount,
        timeUniform: this.shoalTimeUniform,
        envMapIntensity: qual.envMapIntensity * 0.3,
      });
      this.chapterGroup.add(shoal.mesh);
      this.chapterDisposables.push(...shoal.disposables);
    }

    // GPU-instanced seabed micro-fauna (starfish, anemones, nautilus, crablets) chunked via ReefLOD
    const faunaCount = this.isSoftwareGl
      ? Math.round(14 * qual.foliageDensity)
      : Math.round(38 * qual.foliageDensity);
    const faunaLOD = createInstancedReefFaunaLOD({
      chapterId,
      count: faunaCount,
      timeUniform: this.faunaTimeUniform,
      envMapIntensity: qual.envMapIntensity * 0.4,
    });
    this.chapterGroup.add(faunaLOD.group);
    this.chapterDisposables.push(...faunaLOD.disposables);

    // Slipstream hydrodynamic current rings for fluid exploration boost
    const slipColor =
      chapterId === 5 ? '#ffaa66' : chapterId >= 8 ? '#72ffe8' : '#52efff';
    const ringDefs = CHAPTER_SLIPSTREAM_RINGS[chapterId];
    if (ringDefs) {
      for (let i = 0; i < ringDefs.length; i++) {
        const ringDef = ringDefs[i];
        const ringRig = createSlipstreamRingRig(ringDef.radius, slipColor, isLowQual);
        const ringY = getChapterFloorHeight(chapterId, ringDef.x, ringDef.z) + ringDef.yOffset;
        ringRig.group.position.set(ringDef.x, ringY, ringDef.z);
        this.chapterGroup.add(ringRig.group);
        this.slipstreamRingRigs.push({ rig: ringRig, radius: ringDef.radius });
        this.collectGroupDisposables(ringRig.group);
      }
    }

    // Acoustic-cover kelp stealth patches dampening predator sight and swimming noise
    const kelpDefs = CHAPTER_KELP_STEALTH_ZONES[chapterId];
    if (kelpDefs) {
      for (let i = 0; i < kelpDefs.length; i++) {
        const kelpDef = kelpDefs[i];
        const kRig = createKelpStealthPatchRig(kelpDef.radius, isLowQual);
        const floorY = getChapterFloorHeight(chapterId, kelpDef.x, kelpDef.z);
        kRig.group.position.set(kelpDef.x, floorY, kelpDef.z);
        this.chapterGroup.add(kRig.group);
        this.kelpStealthRigs.push(kRig);
        this.collectGroupDisposables(kRig.group);
      }
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    switch (chapterId) {
      case 15:
        this.buildChapter15Props();
        break;
      case 14:
        this.buildChapter14Props();
        break;
      case 13:
        this.buildChapter13Props();
        break;
      case 12:
        this.buildChapter12Props();
        break;
      case 11:
        this.buildChapter11Props();
        break;
      case 10:
        this.buildChapter10Props();
        break;
      case 9:
        this.buildChapter9Props();
        break;
      case 8:
        this.buildChapter8Props();
        break;
      case 7:
        this.buildChapter7Props();
        break;
      case 6:
        this.buildChapter6Props();
        break;
      case 5:
        this.buildChapter5Props();
        break;
      case 4:
        this.buildChapter4Props();
        break;
      case 3:
        this.buildChapter3Props();
        break;
      case 2:
        this.buildChapter2Props();
        break;
      default:
        this.buildChapter1Props(maxAniso, deferExternalAssets);
        break;
    }

    this.spawnChapterLoreRelic(chapterId, isLowQual, qual.extraPointLights);
    this.spawnChapterAbyssalShrine(chapterId, isLowQual, qual.extraPointLights);

    this.collectSecondaryLights(this.chapterGroup);
    if (this.eggMesh) {
      this.collectSecondaryLights(this.eggMesh);
    }
  }

  private applyGodRaysForChapter(chapterId: ChapterId, causticsEnabled: boolean): void {
    if (!this.godRays) return;
    const enabledChapters =
      chapterId === 1 ||
      chapterId === 2 ||
      chapterId === 3 ||
      chapterId === 8 ||
      chapterId === 9 ||
      chapterId === 10 ||
      chapterId === 11 ||
      chapterId === 13 ||
      chapterId === 14 ||
      chapterId === 15;
    this.godRays.visible = enabledChapters && causticsEnabled;
    if (!enabledChapters || !this.godRayMat) return;
    const colorMap: Partial<Record<ChapterId, [string, number]>> = {
      1: ['#6ee2ff', 1.0],
      2: ['#4896b8', 0.55],
      3: ['#56c4a4', 0.65],
      8: ['#66d8b4', 0.72],
      9: ['#7ac4e6', 0.78],
      10: ['#ffe89e', 1.15],
      11: ['#9cf0ff', 0.92],
      13: ['#6ff5df', 0.96],
      14: ['#ffd98c', 1.08],
      15: ['#58f0e4', 0.78],
    };
    const pair = colorMap[chapterId] ?? ['#6ee2ff', 0.8];
    this.godRayMat.uniforms.uColor?.value.set(pair[0]);
    if (this.godRayMat.uniforms.uIntensity) {
      this.godRayMat.uniforms.uIntensity.value = pair[1];
    }
    if (chapterId === 1) {
      this.ch1GodRayBaseIntensity = pair[1];
    }
  }

  private spawnChapterLoreRelic(
    chapterId: ChapterId,
    isLowQual: boolean,
    extraPointLights: boolean,
  ): void {
    const relic = CHAPTER_LORE_RELICS[chapterId];
    if (!relic) return;
    const rig = createLoreRelicRig(relic.tintHex, isLowQual, extraPointLights);
    const y = getChapterFloorHeight(chapterId, relic.x, relic.z) + relic.yOffset;
    rig.position.set(relic.x, y, relic.z);
    rig.visible = !this.campaign.collectedRelicIds.includes(relic.id);
    rig.userData.interactable = {
      type: 'lore_relic',
      id: relic.id,
      label: t(this.gameSettings.language, 'labelLoreRelic'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(rig);
    this.interactiveObjects.push(rig);
    this.loreRelicMesh = rig;
    rig.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        this.chapterDisposables.push(m.geometry);
        if (Array.isArray(m.material)) {
          this.chapterDisposables.push(...m.material);
        } else {
          this.chapterDisposables.push(m.material);
        }
      }
    });
  }

  private spawnChapterAbyssalShrine(
    chapterId: ChapterId,
    isLowQual: boolean,
    extraPointLights: boolean,
  ): void {
    const shrine = CHAPTER_ABYSSAL_SHRINES[chapterId];
    if (!shrine) return;
    const rig = createAbyssalShrineRig(shrine.tintHex, isLowQual, extraPointLights);
    const y = getChapterFloorHeight(chapterId, shrine.x, shrine.z) + shrine.yOffset;
    rig.group.position.set(shrine.x, y, shrine.z);
    rig.group.rotation.y = shrine.x < 0 ? 0.52 : -0.52;
    const alreadyAwakened = this.awakenedShrineSet.has(shrine.id);
    rig.coreMat.emissiveIntensity = alreadyAwakened ? 2.2 : 0.95;
    if (rig.beaconLight) {
      rig.beaconLight.intensity = alreadyAwakened ? 3.1 : 1.5;
    }
    rig.group.userData.interactable = {
      type: 'abyssal_shrine',
      id: shrine.id,
      label: t(this.gameSettings.language, 'labelAbyssalShrine'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(rig.group);
    this.interactiveObjects.push(rig.group);
    this.abyssalShrineRig = rig;
    this.abyssalShrineId = shrine.id;
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        this.chapterDisposables.push(m.geometry);
        if (Array.isArray(m.material)) {
          this.chapterDisposables.push(...m.material);
        } else {
          this.chapterDisposables.push(m.material);
        }
      }
    });
  }

  /**
   * Distant perimeter rock canyon monoliths & abyssal ridges that dissolve naturally
   * into the exponential fog so technical world edges never show.
   */
  private buildHorizonSilhouettes(chapterId: ChapterId, ridgeColorHex: number): void {
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const baseCount = this.isSoftwareGl ? 18 : 42;
    const count = Math.max(12, Math.round(baseCount * Math.min(1, qual.foliageDensity + 0.25)));
    const ridgeGeo = createStratifiedRidgeGeometry(qual.id === 'very_low');
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: ridgeColorHex,
      vertexColors: true,
      map: this.coralTex.map,
      bumpMap: qual.id === 'very_low' ? null : this.coralTex.bumpMap,
      bumpScale: 0.78,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: qual.envMapIntensity * 0.42,
    });
    const inst = new THREE.InstancedMesh(ridgeGeo, ridgeMat, count);
    inst.receiveShadow = qual.shadows && !this.isSoftwareGl;

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isFarBack = i >= count - 6;
      const isOuterRing = !isFarBack && i % 3 === 0;
      const x = isFarBack
        ? (i - (count - 3.5)) * 16
        : side * ((isOuterRing ? 43 : 29) + ((i * 19) % 14));
      const z = isFarBack ? -122 - (i % 3) * 6 : 22 - i * 3.9;
      const y = getChapterFloorHeight(chapterId, Math.max(-24, Math.min(24, x)), Math.max(-96, z)) - 2.6;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(
        (((i * 7) % 10) - 5) * 0.04,
        ((i * 43) % 360) * (Math.PI / 180),
        (((i * 11) % 10) - 5) * 0.04,
      );
      const sx = (isOuterRing ? 1.55 : 1.15) + ((i * 23) % 10) * 0.14;
      const sy = (isOuterRing ? 2.15 : 1.6) + ((i * 17) % 10) * 0.22;
      _dummy.scale.set(sx, sy, sx * 1.14);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.matrixAutoUpdate = false;
    inst.updateMatrix();
    this.chapterGroup.add(inst);
    this.chapterDisposables.push(ridgeGeo, ridgeMat);
  }

  private buildChapter1Props(maxAniso: number, deferExternalAssets = false): void {
    this.activeShelters = CHAPTER_1_SHELTERS;
    this.activePearls = CHAPTER_1_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const shadowsEnabled = qual.shadows && !this.isSoftwareGl;

    const coralMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: this.coralTex.map,
      bumpMap: qual.id === 'very_low' ? null : this.coralTex.bumpMap,
      bumpScale: 0.72,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: qual.envMapIntensity * 0.3,
      emissive: new THREE.Color('#221126'),
      emissiveIntensity: 0.24,
    });
    if (qual.causticsEnabled) {
      applyUnderwaterCausticsShader(coralMat, {
        timeUniform: this.causticTimeUniform,
        strengthUniform: this.causticStrengthUniform,
        chapterId: 1,
        cacheKeyPrefix: 'coral-stalk',
        instanced: true,
        upwardMin: 0.25,
        horizFadeDist: 24.0,
      });
    }

    // Variety A: Sculpted branching organ-pipe & reef coral pillars (single InstancedMesh)
    const coralBase = this.isSoftwareGl ? 36 : 92;
    const coralCount = Math.max(10, Math.round(coralBase * qual.foliageDensity));
    const stalkGeo = createSculptedCoralPillarGeometry(
      qual.id === 'very_low' || this.isSoftwareGl,
    );
    const coralInst = new THREE.InstancedMesh(stalkGeo, coralMat, coralCount);
    coralInst.castShadow = shadowsEnabled;
    coralInst.receiveShadow = shadowsEnabled;

    const coralPalette = [
      '#783d58',
      '#663760',
      '#58335c',
      '#84465f',
      '#6d3d5e',
      '#724269',
    ];

    for (let i = 0; i < coralCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const laneRand = ((i * 37.7) % 100) / 100;
      let x = side * (7.2 + laneRand * 15.5);
      const z = 12 - ((i * 23.1) % 102);
      if (z > -2 && x < 2) {
        x = 7.5 + laneRand * 10;
      }
      const y = getChapterFloorHeight(1, x, z) - 0.25;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(
        (((i * 13) % 10) - 5) * 0.06,
        ((i * 47) % 360) * (Math.PI / 180),
        (((i * 19) % 10) - 5) * 0.06,
      );
      const s = 0.7 + (((i * 29) % 100) / 100) * 1.05;
      _dummy.scale.set(s, s * (0.75 + ((i * 7) % 5) * 0.22), s);
      _dummy.updateMatrix();
      coralInst.setMatrixAt(i, _dummy.matrix);
      this.coralMatrices.push(_dummy.matrix.clone());

      _color.set(coralPalette[i % coralPalette.length]);
      coralInst.setColorAt(i, _color);
    }
    coralInst.instanceMatrix.needsUpdate = true;
    if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
    coralInst.frustumCulled = true;
    coralInst.computeBoundingSphere();
    coralInst.matrixAutoUpdate = false;
    coralInst.updateMatrix();
    this.coralContainer.add(coralInst);
    this.chapterGroup.add(this.coralContainer);

    // Variety B: Eroded vertex-colored reef boulders with spatial Z-chunk LOD
    const rockCount = Math.max(8, Math.round((this.isSoftwareGl ? 28 : 58) * qual.foliageDensity));
    const rockGeo = createSculptedBoulderGeometry(1.15, qual.id === 'very_low' ? 1 : 2);
    const lowRockGeo = createSculptedBoulderGeometry(1.15, 0);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: this.coralTex.map,
      bumpMap: qual.id === 'very_low' ? null : this.coralTex.bumpMap,
      bumpScale: 0.65,
      roughness: 0.86,
      metalness: 0.03,
      envMapIntensity: qual.envMapIntensity * 0.35,
    });
    if (qual.causticsEnabled) {
      applyUnderwaterCausticsShader(boulderMat, {
        timeUniform: this.causticTimeUniform,
        strengthUniform: this.causticStrengthUniform,
        chapterId: 1,
        cacheKeyPrefix: 'boulder',
        instanced: true,
        upwardMin: 0.25,
        horizFadeDist: 24.0,
      });
    }

    const rockPalette = ['#5c7f8f', '#6d8f9c', '#7c939b', '#4d6f80', '#7c8f96'];
    const ch1RockSpecs: SpatialInstanceSpec[] = [];
    for (let i = 0; i < rockCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const laneRand = ((i * 53.3) % 100) / 100;
      let x = side * (6.0 + laneRand * 17.0);
      const z = 12 - ((i * 31.7) % 104);
      if (z > -3 && x < 2.5) x = 6.5 + laneRand * 11;
      const y = getChapterFloorHeight(1, x, z) - 0.52;
      const rotX = (((i * 17) % 10) - 5) * 0.03;
      const rotY = ((i * 41) % 360) * (Math.PI / 180);
      const rotZ = (((i * 13) % 10) - 5) * 0.03;
      const sx = 0.85 + (((i * 19) % 100) / 100) * 1.1;
      const sy = 0.55 + (((i * 23) % 100) / 100) * 0.65;
      const sz = sx * 0.9;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(rotX, rotY, rotZ);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      this.rockMatrices.push(_dummy.matrix.clone());

      ch1RockSpecs.push({
        x,
        y,
        z,
        rotX,
        rotY,
        rotZ,
        scaleX: sx,
        scaleY: sy,
        scaleZ: sz,
        colorHex: rockPalette[i % rockPalette.length],
      });
    }
    const ch1RockLod = createChunkedInstancedLOD({
      instances: ch1RockSpecs,
      highGeo: rockGeo,
      lowGeo: lowRockGeo,
      material: boulderMat,
      castShadow: shadowsEnabled,
      receiveShadow: shadowsEnabled,
      midDistance: 38,
      cullDistance: 74,
    });
    this.rockContainer.add(ch1RockLod.group);
    this.chapterGroup.add(this.rockContainer);
    this.clickTargetMeshes.push(this.coralContainer, this.rockContainer);

    this.chapterDisposables.push(stalkGeo, rockGeo, lowRockGeo, coralMat, boulderMat);

    const qual1 = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual1 = qual1.id === 'very_low' || qual1.id === 'low';
    const fastQual1 = isLowQual1 || this.isSoftwareGl || !this.hasParallelShaderCompile;
    const ch1ExtraLights = qual1.extraPointLights && !fastQual1;

    // Coral Shelters
    for (const shelter of CHAPTER_1_SHELTERS) {
      const rig = createCoralShelterRig(this.coralTex, ch1ExtraLights);
      const floorY = getChapterFloorHeight(1, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.5, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(this.gameSettings.language, 'labelCoralShelter'),
        targetPos: { x: shelter.x, y: floorY + 1.15, z: shelter.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(1);

    // Collectible Pearls
    for (const p of CHAPTER_1_PEARLS) {
      const rig = createPearlPickupRig(this.nacreTex, fastQual1, ch1ExtraLights);
      const floorY = getChapterFloorHeight(1, p.x, p.z);
      const pearlY = Math.max(p.y, floorY + 0.65);
      rig.position.set(p.x, pearlY, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(this.gameSettings.language, 'labelPearl'),
        targetPos: { x: p.x, y: Math.max(pearlY, floorY + 1.05), z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    this.buildTrawlerNetBarricade(maxAniso);

    // Abyssal Crevice Bioluminescent Dew/Spore Sanctuary (End of Chapter 1 — zero flat rings)
    const portalFloorY = getChapterFloorHeight(1, 0, -86);
    const crevicePortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#26e8d4',
      sporeAccentColor: '#99fff4',
      scale: 1.25,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual1,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual1,
      extraPointLights: qual1.extraPointLights,
    });
    crevicePortal.group.position.set(0, portalFloorY + 0.65, -86);
    crevicePortal.group.userData.interactable = {
      type: 'egg',
      label: t(this.gameSettings.language, 'labelCrevicePortal'),
      targetPos: { x: 0, y: portalFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(crevicePortal.group);
    this.interactiveObjects.push(crevicePortal.group);
    this.activePortalRig = crevicePortal;

    // Chapter 1 NPCs: Mildred & Shrimps
    const ch1Npcs = createChapter1NPCs();
    if (this.campaign.chapter === 1) {
      this.npcs = ch1Npcs;
    }
    this.mildredRig = createMildredRig(
      this.isSoftwareGl || !this.hasParallelShaderCompile,
      isLowQual1,
      qual1.extraPointLights,
    );
    const mildredData = ch1Npcs[0];
    this.mildredRig.group.position.set(
      mildredData.position.x,
      mildredData.position.y,
      mildredData.position.z,
    );
    this.mildredRig.group.userData.interactable = {
      type: 'npc',
      id: 'mildred',
      label: t(this.gameSettings.language, 'npcMildredName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.mildredRig.group);
    this.interactiveObjects.push(this.mildredRig.group);

    this.shrimpRig = createShrimpFlockRig();
    const shrimpData = ch1Npcs[1];
    this.shrimpRig.position.set(
      shrimpData.position.x,
      shrimpData.position.y,
      shrimpData.position.z,
    );
    this.shrimpRig.userData.interactable = {
      type: 'npc',
      id: 'panic_shrimps',
      label: t(this.gameSettings.language, 'npcShrimpsName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.shrimpRig);
    this.interactiveObjects.push(this.shrimpRig);

    // "The First Call" Chapter 1 Opening Props (3-tier procedural rigs)
    this.horizonLeviathanRig = createHorizonLeviathanSilhouette();
    this.chapterGroup.add(this.horizonLeviathanRig.group);

    this.echoMemoryTrailRig = createEchoMemoryTrailRig();
    this.chapterGroup.add(this.echoMemoryTrailRig.group);

    const anomalyFloorY = getChapterFloorHeight(
      1,
      CH1_ANOMALY_STONE_POS.x,
      CH1_ANOMALY_STONE_POS.z,
    );
    this.ch1AnomalyStoneRig = createCh1AnomalyStoneRig(this.coralTex, ch1ExtraLights);
    this.ch1AnomalyStoneRig.group.position.set(
      CH1_ANOMALY_STONE_POS.x,
      anomalyFloorY - 0.12,
      CH1_ANOMALY_STONE_POS.z,
    );
    this.ch1AnomalyStoneRig.group.userData.interactable = {
      type: 'ch1_anomaly_stone',
      id: CH1_EVIDENCE_SILENT_SECOND_ID,
      label: t(this.gameSettings.language, 'labelCh1AnomalyStone'),
      targetPos: {
        x: CH1_ANOMALY_STONE_POS.x + 1.5,
        y: anomalyFloorY + 1.85,
        z: CH1_ANOMALY_STONE_POS.z + 2.5,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch1AnomalyStoneRig.group);
    this.interactiveObjects.push(this.ch1AnomalyStoneRig.group);

    if (!deferExternalAssets) {
      this.chapter1ExternalsStarted = true;
      void this.applyChapterExternalModels(1);
    } else {
      this.chapter1ExternalsStarted = false;
    }
  }

  private freezeStaticSubtree(root: THREE.Object3D): void {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      obj.matrixAutoUpdate = false;
    });
  }

  private buildChapterBoulderLOD(params: {
    chapterId: ChapterId;
    radius: number;
    baseCount: number;
    colorHex: number;
    roughness: number;
    metalness: number;
    xMin: number;
    xSpan: number;
    zStart: number;
    zMod: number;
    zStep: number;
    laneMul: number;
    yOffset: number;
    sxMin: number;
    sxSpan: number;
    syMin: number;
    sySpan: number;
    rotMul: number;
    scaleZRatio: number;
    palette?: readonly string[];
    useCoralTex?: boolean;
    castShadow?: boolean;
  }): void {
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const rockCount = Math.max(8, Math.round(params.baseCount * qual.foliageDensity));
    const rockGeo = createSculptedBoulderGeometry(params.radius, qual.id === 'very_low' ? 1 : 2);
    const lowRockGeo = createSculptedBoulderGeometry(params.radius, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: params.colorHex,
      vertexColors: true,
      map: params.useCoralTex ? this.coralTex.map : null,
      bumpMap: params.useCoralTex && qual.id !== 'very_low' ? this.coralTex.bumpMap : null,
      bumpScale: params.useCoralTex ? 0.65 : 0,
      roughness: params.roughness,
      metalness: params.metalness,
      envMapIntensity: qual.envMapIntensity * (params.useCoralTex ? 0.35 : 0.25),
    });
    if (qual.causticsEnabled) {
      applyUnderwaterCausticsShader(rockMat, {
        timeUniform: this.causticTimeUniform,
        strengthUniform: this.causticStrengthUniform,
        chapterId: params.chapterId,
        cacheKeyPrefix: 'boulder',
        instanced: true,
        upwardMin: 0.25,
      });
    }
    const specs: SpatialInstanceSpec[] = new Array(rockCount);
    const radPerDeg = Math.PI / 180;
    for (let i = 0; i < rockCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const laneRand = ((i * params.laneMul) % 100) / 100;
      const x = side * (params.xMin + laneRand * params.xSpan);
      const z = params.zStart - ((i * params.zStep) % params.zMod);
      const y = getChapterFloorHeight(params.chapterId, x, z) + params.yOffset;
      const sx = params.sxMin + (((i * 19) % 100) / 100) * params.sxSpan;
      const sy = params.syMin + (((i * 23) % 100) / 100) * params.sySpan;
      specs[i] = {
        x,
        y,
        z,
        rotX: 0,
        rotY: ((i * params.rotMul) % 360) * radPerDeg,
        rotZ: 0,
        scaleX: sx,
        scaleY: sy,
        scaleZ: sx * params.scaleZRatio,
        colorHex: params.palette ? params.palette[i % params.palette.length] : undefined,
      };
    }
    const lod = createChunkedInstancedLOD({
      instances: specs,
      highGeo: rockGeo,
      lowGeo: lowRockGeo,
      material: rockMat,
      castShadow: params.castShadow ?? false,
      receiveShadow: qual.shadows && !this.isSoftwareGl,
      midDistance: 38,
      cullDistance: 74,
    });
    this.freezeStaticSubtree(lod.group);
    this.chapterGroup.add(lod.group);
    for (let c = 0; c < lod.clickTargets.length; c++) {
      this.clickTargetMeshes.push(lod.clickTargets[c]);
    }
    this.chapterDisposables.push(rockGeo, lowRockGeo, rockMat);
  }

  private buildChapter2Props(): void {
    this.activeShelters = CHAPTER_2_SHELTERS;
    this.activePearls = CHAPTER_2_PEARLS;
    const qual2 = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual2 = qual2.id === 'very_low' || qual2.id === 'low';

    // 1. Sunken Liner Architecture (rusting ribs, porthole plates, galley counter)
    const rustedHullTex = this.getRustedHullTex();
    const weatheredWoodTex = this.getWeatheredWoodTex();
    const linerSet = createSunkenLinerSet(
      rustedHullTex,
      weatheredWoodTex,
      isLowQual2,
      qual2.extraPointLights,
    );
    this.chapterGroup.add(linerSet);
    this.clickTargetMeshes.push(linerSet);

    // 2. Cargo Crate Hideout Shelters (wood/iron sanctuary cages)
    for (let i = 0; i < CHAPTER_2_SHELTERS.length; i++) {
      const shelter = CHAPTER_2_SHELTERS[i];
      const rig = createCargoCrateShelterRig(
        weatheredWoodTex,
        rustedHullTex,
        qual2.extraPointLights,
      );
      const floorY = getChapterFloorHeight(2, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 1.0, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(this.gameSettings.language, 'labelCrateShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(2);

    // 3. Collectible Pearls for Chapter 2
    for (let i = 0; i < CHAPTER_2_PEARLS.length; i++) {
      const p = CHAPTER_2_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual2, qual2.extraPointLights);
      const floorY = getChapterFloorHeight(2, p.x, p.z);
      const pearlY = Math.max(p.y, floorY + 0.7);
      rig.position.set(p.x, pearlY, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(this.gameSettings.language, 'labelPearl'),
        targetPos: { x: p.x, y: Math.max(pearlY, floorY + 1.1), z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Pelican Gate Cargo Bulkhead + Hatch Lever at z = -62
    const gateFloorY = getChapterFloorHeight(2, 0, CHAPTER_2_PELICAN_GATE_Z);
    this.pelicanGateRig = createPelicanGateRig(
      this.getRustedHullTex(),
      isLowQual2,
      qual2.extraPointLights,
    );
    this.pelicanGateRig.group.position.set(
      0,
      gateFloorY + 1.8,
      CHAPTER_2_PELICAN_GATE_Z,
    );
    this.pelicanGateRig.leverGroup.userData.interactable = {
      type: 'gate_lever',
      label: t(this.gameSettings.language, 'labelGateLever'),
      targetPos: {
        x: CHAPTER_2_PELICAN_LEVER_POS.x,
        y: gateFloorY + 1.2,
        z: CHAPTER_2_PELICAN_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.pelicanGateRig.group);
    this.interactiveObjects.push(this.pelicanGateRig.leverGroup);

    // 5. Boris's Glowing Lamp Mug in the sunken galley (if quest not already done)
    this.mugMesh = createGlowingMugRig(isLowQual2, qual2.extraPointLights);
    this.mugMesh.position.set(
      CHAPTER_2_BORIS_MUG_POS.x,
      CHAPTER_2_BORIS_MUG_POS.y,
      CHAPTER_2_BORIS_MUG_POS.z,
    );
    this.mugMesh.visible = !this.campaign.quests.borisMug && !this.borisMugCarried;
    this.mugMesh.userData.interactable = {
      type: 'mug',
      label: t(this.gameSettings.language, 'labelBorisMug'),
      targetPos: {
        x: CHAPTER_2_BORIS_MUG_POS.x,
        y: CHAPTER_2_BORIS_MUG_POS.y + 0.5,
        z: CHAPTER_2_BORIS_MUG_POS.z,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.mugMesh);
    this.interactiveObjects.push(this.mugMesh);

    // 6. Chapter 2 NPCs: Octopus Boris & Pufferfish Pafnutiy
    const ch2Npcs = createChapter2NPCs();
    this.borisRig = createBorisRig(isLowQual2, qual2.extraPointLights, this.getOctoSkinTex());
    const borisData = ch2Npcs[0];
    this.borisRig.group.position.set(
      borisData.position.x,
      borisData.position.y,
      borisData.position.z,
    );
    this.borisRig.group.userData.interactable = {
      type: 'npc',
      id: 'boris',
      label: t(this.gameSettings.language, 'npcBorisName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.borisRig.group);
    this.interactiveObjects.push(this.borisRig.group);

    this.pafnutiyRig = createPafnutiyRig(isLowQual2, qual2.extraPointLights, this.fishScaleTex);
    const pafData = ch2Npcs[1];
    this.pafnutiyRig.group.position.set(
      pafData.position.x,
      pafData.position.y,
      pafData.position.z,
    );
    this.pafnutiyRig.group.userData.interactable = {
      type: 'npc',
      id: 'pafnutiy',
      label: t(this.gameSettings.language, 'npcPafnutiyName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.pafnutiyRig.group);
    this.interactiveObjects.push(this.pafnutiyRig.group);

    // 7. Distant Singing Whale Silhouette gliding high above the sunken liner
    this.whaleRig = createWhaleSilhouetteRig(isLowQual2);
    this.whaleRig.position.set(16, 15, -52);
    this.whaleRig.rotation.y = -Math.PI * 0.42;
    this.chapterGroup.add(this.whaleRig);

    // 8. Kelp-Trench Bioluminescent Dew/Spore Sanctuary (End of Chapter 2 — zero flat rings)
    const exitFloorY = getChapterFloorHeight(2, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#36e8c8',
      sporeAccentColor: '#a6fff0',
      scale: 1.3,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual2,
      allowTransmission: !this.isSoftwareGl && !isLowQual2,
      extraPointLights: qual2.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(this.gameSettings.language, 'labelKelpPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(2);
  }

  private buildChapter3Props(): void {
    this.activeShelters = CHAPTER_3_SHELTERS;
    this.activePearls = CHAPTER_3_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];

    // 1. Kelp Canyon Boulders along flanks (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 3,
      radius: 1.2,
      baseCount: this.isSoftwareGl ? 24 : 46,
      colorHex: 0x3b6156,
      roughness: 0.9,
      metalness: 0.02,
      xMin: 6.5,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 27.3,
      laneMul: 47.1,
      yOffset: -0.5,
      sxMin: 0.9,
      sxSpan: 1.1,
      syMin: 0.6,
      sySpan: 0.7,
      rotMul: 53,
      scaleZRatio: 0.95,
    });

    // 2. Kelp Root Canopy Refuge Shelters
    for (let i = 0; i < CHAPTER_3_SHELTERS.length; i++) {
      const shelter = CHAPTER_3_SHELTERS[i];
      const rig = createKelpShelterRig();
      const floorY = getChapterFloorHeight(3, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.7, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(this.gameSettings.language, 'labelKelpShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(3);

    // 3. Collectible Pearls for Chapter 3
    const isLowQual3 = qual.id === 'very_low' || qual.id === 'low';
    for (let i = 0; i < CHAPTER_3_PEARLS.length; i++) {
      const p = CHAPTER_3_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual3, qual.extraPointLights);
      const floorY = getChapterFloorHeight(3, p.x, p.z);
      const pearlY = floorY + 0.42;
      rig.position.set(p.x, pearlY, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(this.gameSettings.language, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.05, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Organic Luminous Nautilus Shells (3 quest collectibles for Hermit Crabs)
    for (let i = 0; i < CHAPTER_3_SCRAPS.length; i++) {
      const s = CHAPTER_3_SCRAPS[i];
      const rig = createDebrisScrapRig(isLowQual3, qual.extraPointLights);
      const floorY = getChapterFloorHeight(3, s.x, s.z);
      const scrapY = floorY + 1.15;
      rig.position.set(s.x, scrapY, s.z);
      rig.visible = !this.collectedScrapIds.includes(s.id) && !this.campaign.quests.crabDebris;
      rig.userData.interactable = {
        type: 'scrap',
        id: s.id,
        label: t(this.gameSettings.language, 'labelScrapShard'),
        targetPos: { x: s.x, y: scrapY, z: s.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.scrapMeshes.set(s.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 5. Crab Outpost Crane & Rubble Barricade at z = -62
    const gateFloorY = getChapterFloorHeight(3, 0, CHAPTER_3_DEBRIS_GATE_Z);
    this.ch3DebrisRig = createKelpDebrisBarricadeRig(
      this.getRustedHullTex(),
      this.getWeatheredWoodTex(),
      qual.extraPointLights,
    );
    this.ch3DebrisRig.group.position.set(
      0,
      gateFloorY + 1.8,
      CHAPTER_3_DEBRIS_GATE_Z,
    );
    this.ch3DebrisRig.leverLight.visible = qual.extraPointLights;
    this.ch3DebrisRig.leverGroup.userData.interactable = {
      type: 'crane_lever',
      label: t(this.gameSettings.language, 'labelCraneLever'),
      targetPos: {
        x: CHAPTER_3_CRANE_LEVER_POS.x,
        y: gateFloorY + 1.2,
        z: CHAPTER_3_DEBRIS_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch3DebrisRig.group);
    this.interactiveObjects.push(this.ch3DebrisRig.leverGroup);

    // 6. Chapter 3 NPCs: Hermit Crab Guard & Turtle Glafira
    const ch3Npcs = createChapter3NPCs();
    this.hermitCrabRig = createHermitCrabSquadRig(qual.extraPointLights, this.getCarapaceTex());
    const crabsData = ch3Npcs[0];
    this.hermitCrabRig.group.position.set(
      crabsData.position.x,
      crabsData.position.y,
      crabsData.position.z,
    );
    this.hermitCrabRig.beaconLight.visible = qual.extraPointLights;
    this.hermitCrabRig.group.userData.interactable = {
      type: 'npc',
      id: 'hermit_crabs',
      label: t(this.gameSettings.language, 'npcHermitCrabsName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.hermitCrabRig.group);
    this.interactiveObjects.push(this.hermitCrabRig.group);

    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafiraData = ch3Npcs[1];
    this.glafiraRig.group.position.set(
      glafiraData.position.x,
      glafiraData.position.y,
      glafiraData.position.z,
    );
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(this.gameSettings.language, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    // 7. Distant Manta Ray gliding smoothly through upper kelp canopy
    this.mantaRig = createMantaFallbackRig();
    this.mantaRig.position.set(-10, 9.5, -48);
    this.chapterGroup.add(this.mantaRig);

    // 8. Leviathan Graveyard Bioluminescent Portal (End of Chapter 3)
    const exitFloorY = getChapterFloorHeight(3, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#20f0b4',
      sporeAccentColor: '#9cffde',
      scale: 1.32,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual3,
      allowTransmission: !this.isSoftwareGl && !isLowQual3,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(this.gameSettings.language, 'labelGraveyardPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(3);
  }

  private buildChapter4Props(): void {
    this.activeShelters = CHAPTER_4_SHELTERS;
    this.activePearls = CHAPTER_4_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';

    // 1. Deep-trench basalt & bone canyon boulders along flanks (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 4,
      radius: 1.25,
      baseCount: this.isSoftwareGl ? 20 : 42,
      colorHex: 0x3b4d5c,
      roughness: 0.9,
      metalness: 0.03,
      xMin: 6.6,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 29.1,
      laneMul: 51.3,
      yOffset: -0.55,
      sxMin: 0.95,
      sxSpan: 1.15,
      syMin: 0.65,
      sySpan: 0.75,
      rotMul: 61,
      scaleZRatio: 0.95,
    });

    // 2. Colossal Leviathan Whale Ribcages & Sunken Sperm Whale Skull
    const skeletonSet = createLeviathanSkeletonSet(isLowQual);
    this.chapterGroup.add(skeletonSet);
    this.clickTargetMeshes.push(skeletonSet);

    // 3. Hollow Whale-Vertebra Bone Sanctuary Shelters
    for (let i = 0; i < CHAPTER_4_SHELTERS.length; i++) {
      const shelter = CHAPTER_4_SHELTERS[i];
      const rig = createBoneShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(4, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.7, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(this.gameSettings.language, 'labelVertebraShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(4);

    // 4. Collectible Pearls for Chapter 4
    for (let i = 0; i < CHAPTER_4_PEARLS.length; i++) {
      const p = CHAPTER_4_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(4, p.x, p.z);
      const pearlY = floorY + 0.45;
      rig.position.set(p.x, pearlY, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(this.gameSettings.language, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.1, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 5. Whale Resonance Container near the Sperm Whale Skull
    this.whaleContainerMesh = createWhaleContainerRig(isLowQual, qual.extraPointLights);
    this.whaleContainerMesh.position.set(
      CHAPTER_4_WHALE_CONTAINER_POS.x,
      CHAPTER_4_WHALE_CONTAINER_POS.y,
      CHAPTER_4_WHALE_CONTAINER_POS.z,
    );
    this.whaleContainerMesh.visible =
      !this.campaign.quests.whaleContainer && !this.whaleContainerCarried;
    this.whaleContainerMesh.userData.interactable = {
      type: 'whale_container',
      label: t(this.gameSettings.language, 'labelWhaleContainer'),
      targetPos: {
        x: CHAPTER_4_WHALE_CONTAINER_POS.x,
        y: CHAPTER_4_WHALE_CONTAINER_POS.y + 0.4,
        z: CHAPTER_4_WHALE_CONTAINER_POS.z,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.whaleContainerMesh);
    this.interactiveObjects.push(this.whaleContainerMesh);

    // 6. Charybdis Crane & Bone-Sluice Gate at z = -62
    const gateFloorY = getChapterFloorHeight(4, 0, CHAPTER_4_CHARYBDIS_GATE_Z);
    this.ch4GateRig = createCharybdisGateRig(
      this.getRustedHullTex(),
      this.getWeatheredWoodTex(),
      qual.extraPointLights,
    );
    this.ch4GateRig.group.position.set(
      0,
      gateFloorY + 1.8,
      CHAPTER_4_CHARYBDIS_GATE_Z,
    );
    this.ch4GateRig.leverGroup.userData.interactable = {
      type: 'charybdis_lever',
      label: t(this.gameSettings.language, 'labelCharybdisLever'),
      targetPos: {
        x: CHAPTER_4_CHARYBDIS_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_4_CHARYBDIS_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch4GateRig.group);
    this.interactiveObjects.push(this.ch4GateRig.leverGroup);

    // 7. Chapter 4 NPCs: Critic Crabs & Turtle Glafira
    const ch4Npcs = createChapter4NPCs();
    this.criticCrabsRig = createCriticCrabsRig(qual.extraPointLights, this.getCarapaceTex());
    const criticsData = ch4Npcs[0];
    this.criticCrabsRig.group.position.set(
      criticsData.position.x,
      criticsData.position.y,
      criticsData.position.z,
    );
    this.criticCrabsRig.group.userData.interactable = {
      type: 'npc',
      id: 'critic_crabs',
      label: t(this.gameSettings.language, 'npcCriticCrabsName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.criticCrabsRig.group);
    this.interactiveObjects.push(this.criticCrabsRig.group);

    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafiraData = ch4Npcs[1];
    this.glafiraRig.group.position.set(
      glafiraData.position.x,
      glafiraData.position.y,
      glafiraData.position.z,
    );
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(this.gameSettings.language, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    // 8. Distant Manta Ray gliding high over the bone valley
    this.mantaRig = createMantaFallbackRig();
    this.mantaRig.position.set(-11, 9.8, -46);
    this.chapterGroup.add(this.mantaRig);

    // 9. Hydrothermal Vents Bioluminescent Portal (End of Chapter 4)
    const exitFloorY = getChapterFloorHeight(4, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#36f5e0',
      sporeAccentColor: '#b0fffa',
      scale: 1.35,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(this.gameSettings.language, 'labelVentPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(4);
  }

  private buildChapter5Props(): void {
    this.activeShelters = CHAPTER_5_SHELTERS;
    this.activePearls = CHAPTER_5_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    // 1. Volcanic basalt trench boulders along flanks (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 5,
      radius: 1.3,
      baseCount: this.isSoftwareGl ? 20 : 40,
      colorHex: 0x2c2026,
      roughness: 0.92,
      metalness: 0.08,
      xMin: 6.8,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 28.3,
      laneMul: 49.7,
      yOffset: -0.55,
      sxMin: 1.0,
      sxSpan: 1.15,
      syMin: 0.7,
      sySpan: 0.85,
      rotMul: 61,
      scaleZRatio: 0.95,
    });

    // 2. Basalt Arch Shelters
    for (let i = 0; i < CHAPTER_5_SHELTERS.length; i++) {
      const shelter = CHAPTER_5_SHELTERS[i];
      const rig = createBoneShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(5, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.7, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelVertebraShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(5);

    // 3. Collectible Pearls
    for (let i = 0; i < CHAPTER_5_PEARLS.length; i++) {
      const p = CHAPTER_5_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(5, p.x, p.z);
      rig.position.set(p.x, floorY + 0.5, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(lang, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.15, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Black Smoker Hydrothermal Chimneys
    for (let i = 0; i < CHAPTER_5_THERMAL_VENTS.length; i++) {
      const vent = CHAPTER_5_THERMAL_VENTS[i];
      const ventRig = createBlackSmokerVentRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(5, vent.x, vent.z);
      ventRig.group.position.set(vent.x, floorY - 0.35, vent.z);
      this.chapterGroup.add(ventRig.group);
      this.clickTargetMeshes.push(ventRig.group);
      this.ventRigs.push(ventRig);
    }

    // 5. Deep Luminary Pearl Pickup for Queen Anglerfish
    this.ch5LureMesh = createLurePearlPickupRig(isLowQual, qual.extraPointLights);
    const lureFloorY = getChapterFloorHeight(5, CHAPTER_5_LURE_POS.x, CHAPTER_5_LURE_POS.z);
    this.ch5LureMesh.position.set(
      CHAPTER_5_LURE_POS.x,
      lureFloorY + 0.55,
      CHAPTER_5_LURE_POS.z,
    );
    this.ch5LureMesh.visible = !this.campaign.quests.queenEscort && !this.ch5LureCarried;
    this.ch5LureMesh.userData.interactable = {
      type: 'lure_pearl',
      label: t(lang, 'labelLuminaryPearl'),
      targetPos: {
        x: CHAPTER_5_LURE_POS.x,
        y: lureFloorY + 1.15,
        z: CHAPTER_5_LURE_POS.z,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch5LureMesh);
    this.interactiveObjects.push(this.ch5LureMesh);

    // 6. Thermal Sluice Gate at z = -62
    const gateFloorY = getChapterFloorHeight(5, 0, CHAPTER_5_GATE_Z);
    this.ch5GateRig = createAbyssalGateRig(
      0x3b262d,
      '#ff8e52',
      this.getRustedHullTex(),
      new THREE.Vector3(CHAPTER_5_GATE_LEVER_POS.x, -1.6, 2.8),
      qual.extraPointLights,
    );
    this.ch5GateRig.group.position.set(0, gateFloorY + 1.8, CHAPTER_5_GATE_Z);
    this.ch5GateRig.leverGroup.userData.interactable = {
      type: 'ch5_lever',
      label: t(lang, 'labelVentGateLever'),
      targetPos: {
        x: CHAPTER_5_GATE_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_5_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch5GateRig.group);
    this.interactiveObjects.push(this.ch5GateRig.leverGroup);

    // 7. NPCs: Queen Anglerfish & Critic Crabs
    const ch5Npcs = createChapter5NPCs();
    this.queenAnglerRig = createQueenAnglerRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const queenData = ch5Npcs[0];
    this.queenAnglerRig.group.position.set(
      queenData.position.x,
      queenData.position.y,
      queenData.position.z,
    );
    this.queenAnglerRig.group.userData.interactable = {
      type: 'npc',
      id: 'queen_angler',
      label: t(lang, 'npcQueenName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.queenAnglerRig.group);
    this.interactiveObjects.push(this.queenAnglerRig.group);

    this.criticCrabsRig = createCriticCrabsRig(qual.extraPointLights, this.getCarapaceTex());
    const crabsData = ch5Npcs[1];
    this.criticCrabsRig.group.position.set(
      crabsData.position.x,
      crabsData.position.y,
      crabsData.position.z,
    );
    this.criticCrabsRig.group.userData.interactable = {
      type: 'npc',
      id: 'critic_crabs',
      label: t(lang, 'npcCriticCrabsName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.criticCrabsRig.group);
    this.interactiveObjects.push(this.criticCrabsRig.group);

    // 8. Turquoise Heart Rift Portal
    const exitFloorY = getChapterFloorHeight(5, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#26e8d4',
      sporeAccentColor: '#9effef',
      scale: 1.38,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelHeartPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(5);
  }

  private buildChapter6Props(): void {
    this.activeShelters = CHAPTER_6_SHELTERS;
    this.activePearls = CHAPTER_6_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    // 1. Abyssal trench crystal boulders (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 6,
      radius: 1.35,
      baseCount: this.isSoftwareGl ? 18 : 36,
      colorHex: 0x1a2e3d,
      roughness: 0.88,
      metalness: 0.08,
      xMin: 7.0,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 27.9,
      laneMul: 53.1,
      yOffset: -0.55,
      sxMin: 1.0,
      sxSpan: 1.15,
      syMin: 0.7,
      sySpan: 0.85,
      rotMul: 61,
      scaleZRatio: 0.95,
    });

    // 2. Crystal Canopy Shelters
    for (let i = 0; i < CHAPTER_6_SHELTERS.length; i++) {
      const shelter = CHAPTER_6_SHELTERS[i];
      const rig = createCoralShelterRig(this.coralTex, qual.extraPointLights);
      const floorY = getChapterFloorHeight(6, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.55, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelCoralShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(6);

    // 3. Collectible Pearls
    for (let i = 0; i < CHAPTER_6_PEARLS.length; i++) {
      const p = CHAPTER_6_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(6, p.x, p.z);
      rig.position.set(p.x, floorY + 0.5, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(lang, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.15, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Abyssal Heart Egg Altar at center (-48)
    const altarFloorY = getChapterFloorHeight(
      6,
      CHAPTER_6_EGG_ALTAR_POS.x,
      CHAPTER_6_EGG_ALTAR_POS.z,
    );
    this.ch6AltarRig = createAbyssalHeartAltarRig(isLowQual, qual.extraPointLights);
    this.ch6AltarRig.group.position.set(
      CHAPTER_6_EGG_ALTAR_POS.x,
      altarFloorY - 0.1,
      CHAPTER_6_EGG_ALTAR_POS.z,
    );
    this.ch6AltarRig.group.userData.interactable = {
      type: 'egg_altar',
      label: t(lang, 'labelEggAltar'),
      targetPos: {
        x: CHAPTER_6_EGG_ALTAR_POS.x,
        y: altarFloorY + 1.85,
        z: CHAPTER_6_EGG_ALTAR_POS.z,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch6AltarRig.group);
    this.interactiveObjects.push(this.ch6AltarRig.group);

    // 5. Queen Anglerfish guiding from the Heart rim
    const ch6Npcs = createChapter6NPCs();
    this.queenAnglerRig = createQueenAnglerRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const queenData = ch6Npcs[0];
    this.queenAnglerRig.group.position.set(
      queenData.position.x,
      queenData.position.y,
      queenData.position.z,
    );
    this.queenAnglerRig.group.userData.interactable = {
      type: 'npc',
      id: 'queen_angler',
      label: t(lang, 'npcQueenName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.queenAnglerRig.group);
    this.interactiveObjects.push(this.queenAnglerRig.group);

    // 6. Abyssal Breakout Rift Portal (locked until Egg reclaimed)
    const exitFloorY = getChapterFloorHeight(6, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#52e8ff',
      sporeAccentColor: '#d2fbff',
      scale: 1.42,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelAscentPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(6);
  }

  private buildChapter7Props(): void {
    this.activeShelters = CHAPTER_7_SHELTERS;
    this.activePearls = CHAPTER_7_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    // 1. Ascending rift boulders (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 7,
      radius: 1.25,
      baseCount: this.isSoftwareGl ? 20 : 40,
      colorHex: 0x263f54,
      roughness: 0.88,
      metalness: 0.04,
      xMin: 6.8,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 28.5,
      laneMul: 44.3,
      yOffset: -0.55,
      sxMin: 0.95,
      sxSpan: 1.1,
      syMin: 0.65,
      sySpan: 0.8,
      rotMul: 61,
      scaleZRatio: 0.95,
    });

    // 2. Ridge Shelters
    for (let i = 0; i < CHAPTER_7_SHELTERS.length; i++) {
      const shelter = CHAPTER_7_SHELTERS[i];
      const rig = createBoneShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(7, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.7, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelVertebraShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(7);

    // 3. Collectible Pearls
    for (let i = 0; i < CHAPTER_7_PEARLS.length; i++) {
      const p = CHAPTER_7_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(7, p.x, p.z);
      rig.position.set(p.x, floorY + 0.5, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(lang, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.15, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Thermal Updraft Currents
    for (let i = 0; i < CHAPTER_7_UPDRAFT_ZONES.length; i++) {
      const upd = CHAPTER_7_UPDRAFT_ZONES[i];
      const rig = createUpdraftCurrentRig(upd.radius, 9.5, '#52e8ff', isLowQual);
      const floorY = getChapterFloorHeight(7, upd.x, upd.z);
      rig.group.position.set(upd.x, floorY - 0.3, upd.z);
      this.chapterGroup.add(rig.group);
      this.updraftRigs.push(rig);
    }

    // 5. Ascent Sluice Gate at z = -62
    const gateFloorY = getChapterFloorHeight(7, 0, CHAPTER_7_WHALE_GATE_Z);
    this.ch7GateRig = createAbyssalGateRig(
      0x29465c,
      '#5ee8ff',
      this.getRustedHullTex(),
      new THREE.Vector3(CHAPTER_7_WHALE_LEVER_POS.x, -1.6, 2.8),
      qual.extraPointLights,
    );
    this.ch7GateRig.group.position.set(0, gateFloorY + 1.8, CHAPTER_7_WHALE_GATE_Z);
    this.ch7GateRig.leverGroup.userData.interactable = {
      type: 'ch7_lever',
      label: t(lang, 'labelVentGateLever'),
      targetPos: {
        x: CHAPTER_7_WHALE_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_7_WHALE_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch7GateRig.group);
    this.interactiveObjects.push(this.ch7GateRig.leverGroup);

    // 6. NPCs: Turtle Glafira & Young Singing Whale
    const ch7Npcs = createChapter7NPCs();
    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafiraData = ch7Npcs[0];
    this.glafiraRig.group.position.set(
      glafiraData.position.x,
      glafiraData.position.y,
      glafiraData.position.z,
    );
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(lang, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    this.youngWhaleRig = createYoungWhaleRescueRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const whaleData = ch7Npcs[1];
    this.youngWhaleRig.group.position.set(
      whaleData.position.x,
      whaleData.position.y,
      whaleData.position.z,
    );
    this.youngWhaleRig.cableGroup.visible = !this.ch7WhaleFreed;
    this.youngWhaleRig.whaleGroup.userData.interactable = {
      type: 'npc',
      id: 'young_whale',
      label: t(lang, 'npcYoungWhaleName'),
    } satisfies InteractableMeta;
    this.youngWhaleRig.valveGroup.userData.interactable = {
      type: 'whale_valve',
      label: t(lang, 'labelWhaleValve'),
      targetPos: {
        x: whaleData.position.x + 2.4,
        y: whaleData.position.y - 0.6,
        z: whaleData.position.z + 1.5,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.youngWhaleRig.group);
    this.interactiveObjects.push(
      this.youngWhaleRig.whaleGroup,
      this.youngWhaleRig.valveGroup,
    );

    // 7. Kelp Rebellion Updraft Portal
    const exitFloorY = getChapterFloorHeight(7, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#48f2c2',
      sporeAccentColor: '#b5ffe9',
      scale: 1.35,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelRebellionPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(7);
  }

  private buildChapter8Props(): void {
    this.activeShelters = CHAPTER_8_SHELTERS;
    this.activePearls = CHAPTER_8_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    // 1. Kelp Rebellion boulders (Z-chunk LOD)
    this.buildChapterBoulderLOD({
      chapterId: 8,
      radius: 1.2,
      baseCount: this.isSoftwareGl ? 22 : 42,
      colorHex: 0x244f46,
      roughness: 0.9,
      metalness: 0.02,
      xMin: 6.6,
      xSpan: 15.0,
      zStart: 10,
      zMod: 98,
      zStep: 27.1,
      laneMul: 46.1,
      yOffset: -0.5,
      sxMin: 0.9,
      sxSpan: 1.1,
      syMin: 0.6,
      sySpan: 0.7,
      rotMul: 53,
      scaleZRatio: 0.95,
    });

    // 2. Kelp Root Shelters
    for (let i = 0; i < CHAPTER_8_SHELTERS.length; i++) {
      const shelter = CHAPTER_8_SHELTERS[i];
      const rig = createKelpShelterRig();
      const floorY = getChapterFloorHeight(8, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.7, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelKelpShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(8);

    // 3. Collectible Pearls
    for (let i = 0; i < CHAPTER_8_PEARLS.length; i++) {
      const p = CHAPTER_8_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(8, p.x, p.z);
      rig.position.set(p.x, floorY + 0.5, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(lang, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.1, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Bioluminescent Spore Lanterns ignited by Call [E]
    const lanternCoords = [
      { x: -4.2, z: -18 },
      { x: 4.4, z: -32 },
      { x: -4.6, z: -45 },
      { x: 3.6, z: -58 },
      { x: -3.4, z: -74 },
    ];
    for (let i = 0; i < lanternCoords.length; i++) {
      const lc = lanternCoords[i];
      const lantern = createKelpSporeLanternRig(qual.extraPointLights);
      const floorY = getChapterFloorHeight(8, lc.x, lc.z);
      lantern.group.position.set(lc.x, floorY - 0.1, lc.z);
      this.chapterGroup.add(lantern.group);
      this.ch8SporeLanterns.push(lantern);
    }

    // 5. Boris's Secret Liner Hatch at z = -62
    const gateFloorY = getChapterFloorHeight(8, 0, CHAPTER_8_SHORTCUT_GATE_Z);
    this.ch8GateRig = createAbyssalGateRig(
      0x1f4f42,
      '#48f2b8',
      this.getWeatheredWoodTex(),
      new THREE.Vector3(CHAPTER_8_BORIS_LEVER_POS.x, -1.6, 2.8),
      qual.extraPointLights,
    );
    this.ch8GateRig.group.position.set(0, gateFloorY + 1.8, CHAPTER_8_SHORTCUT_GATE_Z);
    this.ch8GateRig.leverGroup.userData.interactable = {
      type: 'ch8_lever',
      label: t(lang, 'labelShortcutLever'),
      targetPos: {
        x: CHAPTER_8_BORIS_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_8_SHORTCUT_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch8GateRig.group);
    this.interactiveObjects.push(this.ch8GateRig.leverGroup);

    // 6. NPCs: Turtle Glafira & Octopus Boris
    const ch8Npcs = createChapter8NPCs();
    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafData = ch8Npcs[0];
    this.glafiraRig.group.position.set(
      glafData.position.x,
      glafData.position.y,
      glafData.position.z,
    );
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(lang, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    this.borisRig = createBorisRig(isLowQual, qual.extraPointLights, this.getOctoSkinTex());
    const borisData = ch8Npcs[1];
    this.borisRig.group.position.set(
      borisData.position.x,
      borisData.position.y,
      borisData.position.z,
    );
    this.borisRig.group.userData.interactable = {
      type: 'npc',
      id: 'boris',
      label: t(lang, 'npcBorisName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.borisRig.group);
    this.interactiveObjects.push(this.borisRig.group);

    this.mantaRig = createMantaFallbackRig();
    this.mantaRig.position.set(-10, 9.5, -48);
    this.chapterGroup.add(this.mantaRig);

    // 7. Singing Whale Hatch Portal
    const exitFloorY = getChapterFloorHeight(8, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#48b8ff',
      sporeAccentColor: '#b5e8ff',
      scale: 1.32,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelLinerPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(8);
  }

  private buildChapter9Props(): void {
    this.activeShelters = CHAPTER_9_SHELTERS;
    this.activePearls = CHAPTER_9_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    // 1. Sunken Liner Architecture (upper hold return)
    const rustedHullTex = this.getRustedHullTex();
    const weatheredWoodTex = this.getWeatheredWoodTex();
    const linerSet = createSunkenLinerSet(
      rustedHullTex,
      weatheredWoodTex,
      isLowQual,
      qual.extraPointLights,
    );
    this.chapterGroup.add(linerSet);
    this.clickTargetMeshes.push(linerSet);

    // 2. Cargo Crate Shelters
    for (let i = 0; i < CHAPTER_9_SHELTERS.length; i++) {
      const shelter = CHAPTER_9_SHELTERS[i];
      const rig = createCargoCrateShelterRig(
        weatheredWoodTex,
        rustedHullTex,
        qual.extraPointLights,
      );
      const floorY = getChapterFloorHeight(9, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 1.0, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelCrateShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(9);

    // 3. Collectible Pearls
    for (let i = 0; i < CHAPTER_9_PEARLS.length; i++) {
      const p = CHAPTER_9_PEARLS[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(9, p.x, p.z);
      rig.position.set(p.x, floorY + 0.55, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label: t(lang, 'labelPearl'),
        targetPos: { x: p.x, y: floorY + 1.15, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }

    // 4. Sweeping Liner Alarm Searchlights
    const lightAnchors = [
      { x: -7.5, z: -20 },
      { x: 7.5, z: -38 },
      { x: -7.0, z: -54 },
    ];
    for (let i = 0; i < lightAnchors.length; i++) {
      const la = lightAnchors[i];
      const sLight = createLinerSearchlightRig(isLowQual);
      const floorY = getChapterFloorHeight(9, la.x, la.z);
      sLight.group.position.set(la.x, floorY + 4.4, la.z);
      this.chapterGroup.add(sLight.group);
      this.ch9Searchlights.push(sLight);
    }

    // 5. Alarm Bulkhead Gate at z = -62
    const gateFloorY = getChapterFloorHeight(9, 0, CHAPTER_9_BULKHEAD_Z);
    this.ch9GateRig = createAbyssalGateRig(
      0x3d4d59,
      '#ffb347',
      this.getRustedHullTex(),
      new THREE.Vector3(CHAPTER_9_BULKHEAD_LEVER_POS.x, -1.6, 2.8),
      qual.extraPointLights,
    );
    this.ch9GateRig.group.position.set(0, gateFloorY + 1.8, CHAPTER_9_BULKHEAD_Z);
    this.ch9GateRig.leverGroup.userData.interactable = {
      type: 'ch9_lever',
      label: t(lang, 'labelBulkheadLever'),
      targetPos: {
        x: CHAPTER_9_BULKHEAD_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_9_BULKHEAD_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.ch9GateRig.group);
    this.interactiveObjects.push(this.ch9GateRig.leverGroup);

    // 6. NPCs: Parrotfish Kesha & Pufferfish Pafnutiy
    const ch9Npcs = createChapter9NPCs();
    this.keshaRig = createKeshaParrotfishRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const keshaData = ch9Npcs[0];
    this.keshaRig.group.position.set(
      keshaData.position.x,
      keshaData.position.y,
      keshaData.position.z,
    );
    this.keshaRig.group.userData.interactable = {
      type: 'npc',
      id: 'kesha',
      label: t(lang, 'npcKeshaName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.keshaRig.group);
    this.interactiveObjects.push(this.keshaRig.group);

    this.pafnutiyRig = createPafnutiyRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const pafData = ch9Npcs[1];
    this.pafnutiyRig.group.position.set(
      pafData.position.x,
      pafData.position.y,
      pafData.position.z,
    );
    this.pafnutiyRig.group.userData.interactable = {
      type: 'npc',
      id: 'pafnutiy',
      label: t(lang, 'npcPafnutiyName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.pafnutiyRig.group);
    this.interactiveObjects.push(this.pafnutiyRig.group);

    // 7. Singing Whale Silhouette above
    this.whaleRig = createWhaleSilhouetteRig(isLowQual);
    this.whaleRig.position.set(16, 15, -52);
    this.whaleRig.rotation.y = -Math.PI * 0.42;
    this.chapterGroup.add(this.whaleRig);

    // 8. Sunlit Reef Current Portal
    const exitFloorY = getChapterFloorHeight(9, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#66e6ff',
      sporeAccentColor: '#d9fbff',
      scale: 1.34,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelSurfacePortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(9);
  }

  private buildChapter10Props(): void {
    this.activeShelters = CHAPTER_10_SHELTERS;
    this.activePearls = CHAPTER_10_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const shadowsEnabled = qual.shadows && !this.isSoftwareGl;
    const lang = this.gameSettings.language;

    // 1. Sunlit Coral Reef Boulders along flanks (Z-chunk LOD + instanced caustics)
    const rockPalette = ['#5c7f8f', '#6d8f9c', '#7c939b', '#4d6f80', '#7c8f96'];
    this.buildChapterBoulderLOD({
      chapterId: 10,
      radius: 1.15,
      baseCount: this.isSoftwareGl ? 24 : 52,
      colorHex: 0xffffff,
      roughness: 0.84,
      metalness: 0.03,
      xMin: 6.2,
      xSpan: 16.5,
      zStart: 12,
      zMod: 104,
      zStep: 31.7,
      laneMul: 53.3,
      yOffset: -0.5,
      sxMin: 0.85,
      sxSpan: 1.1,
      syMin: 0.55,
      sySpan: 0.65,
      rotMul: 41,
      scaleZRatio: 0.9,
      palette: rockPalette,
      useCoralTex: true,
      castShadow: shadowsEnabled,
    });

    // 2. Pink Coral Shelters
    for (let i = 0; i < CHAPTER_10_SHELTERS.length; i++) {
      const shelter = CHAPTER_10_SHELTERS[i];
      const rig = createCoralShelterRig(this.coralTex, qual.extraPointLights);
      const floorY = getChapterFloorHeight(10, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.5, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelCoralShelter'),
        targetPos: { x: shelter.x, y: floorY + 1.15, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(10);

    // 3. Collectible Pearls
    this.buildChapterPearls(10, CHAPTER_10_PEARLS, 0.6, isLowQual, qual.extraPointLights);

    // 4. Golden-Turquoise Sunlit Updrafts propelling home
    for (let i = 0; i < CHAPTER_10_UPDRAFT_ZONES.length; i++) {
      const upd = CHAPTER_10_UPDRAFT_ZONES[i];
      const rig = createUpdraftCurrentRig(upd.radius, 10.5, '#7bf5ff', isLowQual);
      const floorY = getChapterFloorHeight(10, upd.x, upd.z);
      rig.group.position.set(upd.x, floorY - 0.3, upd.z);
      this.chapterGroup.add(rig.group);
      this.updraftRigs.push(rig);
    }

    // 5. Hatchling Coral Nursery Cradle + Sanctuary Portal at z = -86
    const exitFloorY = getChapterFloorHeight(10, 0, -86);
    const cradle = createHatchlingCoralSanctuaryRig(isLowQual, qual.extraPointLights);
    cradle.position.set(0, exitFloorY + 0.1, -86);
    this.freezeStaticSubtree(cradle);
    this.chapterGroup.add(cradle);

    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#7bfcf0',
      sporeAccentColor: '#fff6c2',
      scale: 1.4,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.75, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelHatchlingSanctuary'),
      targetPos: { x: 0, y: exitFloorY + 1.5, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    // 6. Chapter 10 NPCs: Grandma Mildred & Celebration Shrimps
    const ch10Npcs = createChapter10NPCs();
    this.mildredRig = createMildredRig(
      this.isSoftwareGl || !this.hasParallelShaderCompile,
      isLowQual,
      qual.extraPointLights,
    );
    const mildredData = ch10Npcs[0];
    this.mildredRig.group.position.set(
      mildredData.position.x,
      mildredData.position.y,
      mildredData.position.z,
    );
    this.mildredRig.group.userData.interactable = {
      type: 'npc',
      id: 'mildred',
      label: t(lang, 'npcMildredName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.mildredRig.group);
    this.interactiveObjects.push(this.mildredRig.group);

    this.shrimpRig = createShrimpFlockRig();
    const shrimpData = ch10Npcs[1];
    this.shrimpRig.position.set(
      shrimpData.position.x,
      shrimpData.position.y,
      shrimpData.position.z,
    );
    this.shrimpRig.userData.interactable = {
      type: 'npc',
      id: 'panic_shrimps',
      label: t(lang, 'npcShrimpsName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.shrimpRig);
    this.interactiveObjects.push(this.shrimpRig);

    void this.applyChapterExternalModels(10);
  }

  private buildChapterPearls(
    chapterId: ChapterId,
    pearls: ReadonlyArray<PearlPickup>,
    yOffset: number,
    isLowQual: boolean,
    extraPointLights: boolean,
  ): void {
    const label = t(this.gameSettings.language, 'labelPearl');
    for (let i = 0; i < pearls.length; i++) {
      const p = pearls[i];
      const rig = createPearlPickupRig(this.nacreTex, isLowQual, extraPointLights);
      const floorY = getChapterFloorHeight(chapterId, p.x, p.z);
      rig.position.set(p.x, floorY + yOffset, p.z);
      rig.visible = !this.campaign.collectedPearlIds.includes(p.id);
      rig.userData.interactable = {
        type: 'pearl',
        id: p.id,
        label,
        targetPos: { x: p.x, y: floorY + 1.15, z: p.z },
      } satisfies InteractableMeta;
      this.chapterGroup.add(rig);
      this.pearlMeshes.set(p.id, rig);
      this.interactiveObjects.push(rig);
    }
  }

  private buildChapter11Props(): void {
    this.activeShelters = CHAPTER_11_SHELTERS;
    this.activePearls = CHAPTER_11_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    this.buildChapterBoulderLOD({
      chapterId: 11,
      radius: 1.25,
      baseCount: this.isSoftwareGl ? 20 : 42,
      colorHex: 0x9bdbf0,
      roughness: 0.42,
      metalness: 0.08,
      xMin: 6.8,
      xSpan: 15.5,
      zStart: 10,
      zMod: 100,
      zStep: 28.4,
      laneMul: 47.3,
      yOffset: -0.5,
      sxMin: 0.9,
      sxSpan: 1.1,
      syMin: 0.6,
      sySpan: 0.75,
      rotMul: 57,
      scaleZRatio: 0.95,
    });

    const iceSet = createGlacialIceShelfSet(isLowQual);
    this.chapterGroup.add(iceSet.group);
    this.iceShelfCrystals.push(...iceSet.crystals);
    this.collectGroupDisposables(iceSet.group);

    for (let i = 0; i < CHAPTER_11_SHELTERS.length; i++) {
      const shelter = CHAPTER_11_SHELTERS[i];
      const rig = createIceCaveShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(11, shelter.x, shelter.z);
      rig.group.position.set(shelter.x, floorY + 0.55, shelter.z);
      rig.group.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelIceCaveShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.collectGroupDisposables(rig.group);
      this.freezeStaticSubtree(rig.group);
      this.chapterGroup.add(rig.group);
      this.interactiveObjects.push(rig.group);
    }

    this.buildSeabedDetails(11);
    this.buildChapterPearls(11, CHAPTER_11_PEARLS, 0.55, isLowQual, qual.extraPointLights);

    // Boris's Sunken Bathyscaphe Gate at z = -62
    const gateFloorY = getChapterFloorHeight(11, 0, CHAPTER_11_BATHYSCAPHE_GATE_Z);
    this.ch11BathyscapheRig = createBorisBathyscapheRig(isLowQual, qual.extraPointLights);
    this.ch11BathyscapheRig.group.position.set(0, gateFloorY + 1.55, CHAPTER_11_BATHYSCAPHE_GATE_Z);
    this.ch11BathyscapheRig.leverGroup.position.set(CHAPTER_11_LEVER_POS.x, -0.35, 2.8);
    this.ch11BathyscapheRig.leverGroup.userData.interactable = {
      type: 'ch11_lever',
      label: t(lang, 'labelBathyscapheLever'),
      targetPos: {
        x: CHAPTER_11_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_11_BATHYSCAPHE_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.collectGroupDisposables(this.ch11BathyscapheRig.group);
    this.chapterGroup.add(this.ch11BathyscapheRig.group);
    this.interactiveObjects.push(this.ch11BathyscapheRig.leverGroup);

    // NPCs: Parrotfish Kesha & Octopus Boris
    const ch11Npcs = createChapter11NPCs();
    this.keshaRig = createKeshaParrotfishRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const keshaData = ch11Npcs[0];
    this.keshaRig.group.position.set(keshaData.position.x, keshaData.position.y, keshaData.position.z);
    this.keshaRig.group.userData.interactable = {
      type: 'npc',
      id: 'kesha',
      label: t(lang, 'npcKeshaName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.keshaRig.group);
    this.interactiveObjects.push(this.keshaRig.group);

    this.borisRig = createBorisRig(isLowQual, qual.extraPointLights, this.getOctoSkinTex());
    const borisData = ch11Npcs[1];
    this.borisRig.group.position.set(borisData.position.x, borisData.position.y, borisData.position.z);
    this.borisRig.group.userData.interactable = {
      type: 'npc',
      id: 'boris',
      label: t(lang, 'npcBorisName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.borisRig.group);
    this.interactiveObjects.push(this.borisRig.group);

    const exitFloorY = getChapterFloorHeight(11, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#7befff',
      sporeAccentColor: '#e2fbff',
      scale: 1.36,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelGlacialPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(11);
  }

  private buildChapter12Props(): void {
    this.activeShelters = CHAPTER_12_SHELTERS;
    this.activePearls = CHAPTER_12_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    this.buildChapterBoulderLOD({
      chapterId: 12,
      radius: 1.32,
      baseCount: this.isSoftwareGl ? 20 : 40,
      colorHex: 0x3b6f8f,
      roughness: 0.5,
      metalness: 0.12,
      xMin: 6.8,
      xSpan: 15.0,
      zStart: 10,
      zMod: 100,
      zStep: 27.7,
      laneMul: 49.5,
      yOffset: -0.5,
      sxMin: 0.95,
      sxSpan: 1.15,
      syMin: 0.65,
      sySpan: 0.85,
      rotMul: 59,
      scaleZRatio: 0.95,
    });

    const iceSet = createGlacialIceShelfSet(isLowQual);
    this.chapterGroup.add(iceSet.group);
    this.iceShelfCrystals.push(...iceSet.crystals);
    this.collectGroupDisposables(iceSet.group);

    for (let i = 0; i < CHAPTER_12_SHELTERS.length; i++) {
      const shelter = CHAPTER_12_SHELTERS[i];
      const rig = createIceCaveShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(12, shelter.x, shelter.z);
      rig.group.position.set(shelter.x, floorY + 0.55, shelter.z);
      rig.group.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelIceCaveShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.collectGroupDisposables(rig.group);
      this.freezeStaticSubtree(rig.group);
      this.chapterGroup.add(rig.group);
      this.interactiveObjects.push(rig.group);
    }

    this.buildSeabedDetails(12);
    this.buildChapterPearls(12, CHAPTER_12_PEARLS, 0.55, isLowQual, qual.extraPointLights);

    // Subglacial Rift Latch Gate at z = -62
    const gateFloorY = getChapterFloorHeight(12, 0, CHAPTER_12_RIFT_GATE_Z);
    this.ch12GateRig = createAbyssalGateRig(
      0x275b78,
      '#6ae8ff',
      this.getRustedHullTex(),
      new THREE.Vector3(CHAPTER_12_LEVER_POS.x, -1.55, 2.8),
      qual.extraPointLights,
    );
    this.ch12GateRig.group.position.set(0, gateFloorY + 1.75, CHAPTER_12_RIFT_GATE_Z);
    this.ch12GateRig.leverGroup.userData.interactable = {
      type: 'ch12_lever',
      label: t(lang, 'labelRiftLever'),
      targetPos: {
        x: CHAPTER_12_LEVER_POS.x,
        y: gateFloorY + 1.25,
        z: CHAPTER_12_RIFT_GATE_Z + 3.0,
      },
    } satisfies InteractableMeta;
    this.collectGroupDisposables(this.ch12GateRig.group);
    this.chapterGroup.add(this.ch12GateRig.group);
    this.interactiveObjects.push(this.ch12GateRig.leverGroup);

    // NPCs: Turtle Glafira & Young Singing Whale
    const ch12Npcs = createChapter12NPCs();
    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafData = ch12Npcs[0];
    this.glafiraRig.group.position.set(glafData.position.x, glafData.position.y, glafData.position.z);
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(lang, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    this.youngWhaleRig = createYoungWhaleRescueRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const whaleData = ch12Npcs[1];
    this.youngWhaleRig.group.position.set(whaleData.position.x, whaleData.position.y, whaleData.position.z);
    this.youngWhaleRig.cableGroup.visible = false;
    this.youngWhaleRig.whaleGroup.userData.interactable = {
      type: 'npc',
      id: 'young_whale',
      label: t(lang, 'npcYoungWhaleName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.youngWhaleRig.group);
    this.interactiveObjects.push(this.youngWhaleRig.whaleGroup);

    const exitFloorY = getChapterFloorHeight(12, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#5cf2df',
      sporeAccentColor: '#c9fff6',
      scale: 1.36,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelRiftPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(12);
  }

  private buildChapter13Props(): void {
    this.activeShelters = CHAPTER_13_SHELTERS;
    this.activePearls = CHAPTER_13_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    const schoolPalette = ['#3fa69b', '#4eb8a9', '#61c9b5', '#2f827c'];
    this.buildChapterBoulderLOD({
      chapterId: 13,
      radius: 1.15,
      baseCount: this.isSoftwareGl ? 20 : 42,
      colorHex: 0xffffff,
      roughness: 0.8,
      metalness: 0.04,
      xMin: 6.5,
      xSpan: 15.5,
      zStart: 10,
      zMod: 100,
      zStep: 28.9,
      laneMul: 46.7,
      yOffset: -0.5,
      sxMin: 0.85,
      sxSpan: 1.1,
      syMin: 0.6,
      sySpan: 0.7,
      rotMul: 47,
      scaleZRatio: 0.92,
      palette: schoolPalette,
      useCoralTex: true,
    });

    for (let i = 0; i < CHAPTER_13_SHELTERS.length; i++) {
      const shelter = CHAPTER_13_SHELTERS[i];
      const rig = createCoralShelterRig(this.coralTex, qual.extraPointLights);
      const floorY = getChapterFloorHeight(13, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.55, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelCoralShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(13);
    this.buildChapterPearls(13, CHAPTER_13_PEARLS, 0.55, isLowQual, qual.extraPointLights);

    for (let i = 0; i < CHAPTER_13_UPDRAFT_ZONES.length; i++) {
      const upd = CHAPTER_13_UPDRAFT_ZONES[i];
      const rig = createUpdraftCurrentRig(upd.radius, 9.5, '#62f2df', isLowQual);
      const floorY = getChapterFloorHeight(13, upd.x, upd.z);
      rig.group.position.set(upd.x, floorY - 0.3, upd.z);
      this.chapterGroup.add(rig.group);
      this.updraftRigs.push(rig);
    }

    // Tide School Twin-Voice Gate at z = -62
    const gateFloorY = getChapterFloorHeight(13, 0, CHAPTER_13_SCHOOL_GATE_Z);
    this.ch13GateRig = createTideSchoolGateRig(isLowQual, qual.extraPointLights);
    this.ch13GateRig.group.position.set(0, gateFloorY + 0.3, CHAPTER_13_SCHOOL_GATE_Z);
    this.ch13GateRig.group.userData.interactable = {
      type: 'ch13_duet_crystal',
      label: t(lang, 'labelSchoolDuetCrystal'),
      targetPos: {
        x: CHAPTER_13_DUET_POS.x,
        y: CHAPTER_13_DUET_POS.y,
        z: CHAPTER_13_DUET_POS.z,
      },
    } satisfies InteractableMeta;
    this.collectGroupDisposables(this.ch13GateRig.group);
    this.chapterGroup.add(this.ch13GateRig.group);
    this.interactiveObjects.push(this.ch13GateRig.group);

    // NPCs: Mildred & Glafira
    const ch13Npcs = createChapter13NPCs();
    this.mildredRig = createMildredRig(
      this.isSoftwareGl || !this.hasParallelShaderCompile,
      isLowQual,
      qual.extraPointLights,
    );
    const mildredData = ch13Npcs[0];
    this.mildredRig.group.position.set(
      mildredData.position.x,
      mildredData.position.y,
      mildredData.position.z,
    );
    this.mildredRig.group.userData.interactable = {
      type: 'npc',
      id: 'mildred',
      label: t(lang, 'npcMildredName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.mildredRig.group);
    this.interactiveObjects.push(this.mildredRig.group);

    this.glafiraRig = createGlafiraTurtleRig(this.getCarapaceTex());
    const glafData = ch13Npcs[1];
    this.glafiraRig.group.position.set(glafData.position.x, glafData.position.y, glafData.position.z);
    this.glafiraRig.group.userData.interactable = {
      type: 'npc',
      id: 'glafira',
      label: t(lang, 'npcGlafiraName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.glafiraRig.group);
    this.interactiveObjects.push(this.glafiraRig.group);

    const exitFloorY = getChapterFloorHeight(13, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#66f7df',
      sporeAccentColor: '#fff4ba',
      scale: 1.38,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.65, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelSchoolPortal'),
      targetPos: { x: 0, y: exitFloorY + 1.4, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(13);
  }

  private buildChapter14Props(): void {
    this.activeShelters = CHAPTER_14_SHELTERS;
    this.activePearls = CHAPTER_14_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    this.buildChapterBoulderLOD({
      chapterId: 14,
      radius: 1.22,
      baseCount: this.isSoftwareGl ? 20 : 42,
      colorHex: 0x456b82,
      roughness: 0.82,
      metalness: 0.06,
      xMin: 6.8,
      xSpan: 15.5,
      zStart: 10,
      zMod: 100,
      zStep: 29.1,
      laneMul: 44.3,
      yOffset: -0.5,
      sxMin: 0.9,
      sxSpan: 1.1,
      syMin: 0.65,
      sySpan: 0.8,
      rotMul: 51,
      scaleZRatio: 0.94,
    });

    for (let i = 0; i < CHAPTER_14_SHELTERS.length; i++) {
      const shelter = CHAPTER_14_SHELTERS[i];
      const rig = createBoneShelterRig(isLowQual, qual.extraPointLights);
      const floorY = getChapterFloorHeight(14, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.65, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelVertebraShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(14);
    this.buildChapterPearls(14, CHAPTER_14_PEARLS, 0.55, isLowQual, qual.extraPointLights);

    for (let i = 0; i < CHAPTER_14_UPDRAFT_ZONES.length; i++) {
      const upd = CHAPTER_14_UPDRAFT_ZONES[i];
      const rig = createUpdraftCurrentRig(upd.radius, 10.2, '#ffd485', isLowQual);
      const floorY = getChapterFloorHeight(14, upd.x, upd.z);
      rig.group.position.set(upd.x, floorY - 0.3, upd.z);
      this.chapterGroup.add(rig.group);
      this.updraftRigs.push(rig);
    }

    // Towering Whale-Bone Lighthouse + Gate at z = -62
    const towerFloorY = getChapterFloorHeight(14, 0, -61.4);
    this.ch14LighthouseRig = createBoneLighthouseRig(isLowQual, qual.extraPointLights);
    this.ch14LighthouseRig.group.position.set(0, towerFloorY, -61.4);
    this.ch14LighthouseRig.leverGroup.position.set(CHAPTER_14_LEVER_POS.x, 1.1, 2.4);
    this.ch14LighthouseRig.leverGroup.userData.interactable = {
      type: 'ch14_lever',
      label: t(lang, 'labelLighthouseLever'),
      targetPos: {
        x: CHAPTER_14_LEVER_POS.x,
        y: towerFloorY + 1.35,
        z: CHAPTER_14_LEVER_POS.z + 2.4,
      },
    } satisfies InteractableMeta;
    this.collectGroupDisposables(this.ch14LighthouseRig.group);
    this.chapterGroup.add(this.ch14LighthouseRig.group);
    this.interactiveObjects.push(this.ch14LighthouseRig.leverGroup);

    const gateFloorY = getChapterFloorHeight(14, 0, CHAPTER_14_LIGHTHOUSE_GATE_Z);
    this.ch14GateRig = createAbyssalGateRig(
      0x4f4332,
      '#ffd485',
      this.getWeatheredWoodTex(),
      new THREE.Vector3(CHAPTER_14_LEVER_POS.x, -1.6, 2.8),
      qual.extraPointLights,
    );
    this.ch14GateRig.group.position.set(0, gateFloorY + 1.8, CHAPTER_14_LIGHTHOUSE_GATE_Z);
    this.ch14GateRig.leverGroup.visible = false;
    this.collectGroupDisposables(this.ch14GateRig.group);
    this.chapterGroup.add(this.ch14GateRig.group);

    // NPCs: Parrotfish Kesha & Octopus Boris
    const ch14Npcs = createChapter14NPCs();
    this.keshaRig = createKeshaParrotfishRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const keshaData = ch14Npcs[0];
    this.keshaRig.group.position.set(keshaData.position.x, keshaData.position.y, keshaData.position.z);
    this.keshaRig.group.userData.interactable = {
      type: 'npc',
      id: 'kesha',
      label: t(lang, 'npcKeshaName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.keshaRig.group);
    this.interactiveObjects.push(this.keshaRig.group);

    this.borisRig = createBorisRig(isLowQual, qual.extraPointLights, this.getOctoSkinTex());
    const borisData = ch14Npcs[1];
    this.borisRig.group.position.set(borisData.position.x, borisData.position.y, borisData.position.z);
    this.borisRig.group.userData.interactable = {
      type: 'npc',
      id: 'boris',
      label: t(lang, 'npcBorisName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.borisRig.group);
    this.interactiveObjects.push(this.borisRig.group);

    const exitFloorY = getChapterFloorHeight(14, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#ffe082',
      sporeAccentColor: '#fff9d6',
      scale: 1.42,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.75, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelLighthousePortal'),
      targetPos: { x: 0, y: exitFloorY + 1.5, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(14);
  }

  private buildChapter15Props(): void {
    this.activeShelters = CHAPTER_15_SHELTERS;
    this.activePearls = CHAPTER_15_PEARLS;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';
    const lang = this.gameSettings.language;

    const templePalette = ['#234c66', '#2c5c75', '#d6b672', '#1d3c52'];
    this.buildChapterBoulderLOD({
      chapterId: 15,
      radius: 1.3,
      baseCount: this.isSoftwareGl ? 18 : 34,
      colorHex: 0xffffff,
      roughness: 0.72,
      metalness: 0.16,
      xMin: 7.4,
      xSpan: 14.5,
      zStart: 10,
      zMod: 100,
      zStep: 30.1,
      laneMul: 51.3,
      yOffset: -0.5,
      sxMin: 0.9,
      sxSpan: 1.1,
      syMin: 0.7,
      sySpan: 0.85,
      rotMul: 61,
      scaleZRatio: 0.95,
      palette: templePalette,
    });

    for (let i = 0; i < CHAPTER_15_SHELTERS.length; i++) {
      const shelter = CHAPTER_15_SHELTERS[i];
      const rig = createCoralShelterRig(this.coralTex, qual.extraPointLights);
      const floorY = getChapterFloorHeight(15, shelter.x, shelter.z);
      rig.position.set(shelter.x, floorY + 0.6, shelter.z);
      rig.userData.interactable = {
        type: 'shelter',
        id: shelter.id,
        label: t(lang, 'labelCoralShelter'),
        targetPos: { x: shelter.x, y: shelter.y, z: shelter.z },
      } satisfies InteractableMeta;
      this.freezeStaticSubtree(rig);
      this.chapterGroup.add(rig);
      this.interactiveObjects.push(rig);
    }

    this.buildSeabedDetails(15);
    this.buildChapterPearls(15, CHAPTER_15_PEARLS, 0.6, isLowQual, qual.extraPointLights);

    // Sunken Temple Heart Altar at z = -64
    const altarFloorY = getChapterFloorHeight(
      15,
      CHAPTER_15_TEMPLE_ALTAR_POS.x,
      CHAPTER_15_TEMPLE_ALTAR_POS.z,
    );
    this.ch15TempleAltarRig = createSongTempleAltarRig(isLowQual, qual.extraPointLights);
    this.ch15TempleAltarRig.group.position.set(
      CHAPTER_15_TEMPLE_ALTAR_POS.x,
      altarFloorY + 0.1,
      CHAPTER_15_TEMPLE_ALTAR_POS.z,
    );
    this.ch15TempleAltarRig.group.userData.interactable = {
      type: 'temple_altar',
      label: t(lang, 'labelTempleHeartAltar'),
      targetPos: {
        x: CHAPTER_15_TEMPLE_ALTAR_POS.x,
        y: altarFloorY + 1.95,
        z: CHAPTER_15_TEMPLE_ALTAR_POS.z + 3.8,
      },
    } satisfies InteractableMeta;
    this.collectGroupDisposables(this.ch15TempleAltarRig.group);
    this.chapterGroup.add(this.ch15TempleAltarRig.group);
    this.interactiveObjects.push(this.ch15TempleAltarRig.group);

    // NPCs: Mildred & Queen Anglerfish
    const ch15Npcs = createChapter15NPCs();
    this.mildredRig = createMildredRig(
      this.isSoftwareGl || !this.hasParallelShaderCompile,
      isLowQual,
      qual.extraPointLights,
    );
    const mildredData = ch15Npcs[0];
    this.mildredRig.group.position.set(
      mildredData.position.x,
      mildredData.position.y,
      mildredData.position.z,
    );
    this.mildredRig.group.userData.interactable = {
      type: 'npc',
      id: 'mildred',
      label: t(lang, 'npcMildredName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.mildredRig.group);
    this.interactiveObjects.push(this.mildredRig.group);

    this.queenAnglerRig = createQueenAnglerRig(isLowQual, qual.extraPointLights, this.fishScaleTex);
    const queenData = ch15Npcs[1];
    this.queenAnglerRig.group.position.set(
      queenData.position.x,
      queenData.position.y,
      queenData.position.z,
    );
    this.queenAnglerRig.group.userData.interactable = {
      type: 'npc',
      id: 'queen_angler',
      label: t(lang, 'npcQueenName'),
    } satisfies InteractableMeta;
    this.chapterGroup.add(this.queenAnglerRig.group);
    this.interactiveObjects.push(this.queenAnglerRig.group);

    const exitFloorY = getChapterFloorHeight(15, 0, -86);
    const exitPortal = createBioluminescentSanctuaryPortalRig({
      primaryColor: '#5cf7e8',
      sporeAccentColor: '#ffe89e',
      scale: 1.45,
      isSoftwareGl: this.isSoftwareGl,
      lowQuality: isLowQual,
      allowTransmission: !this.isSoftwareGl && this.hasParallelShaderCompile && !isLowQual,
      extraPointLights: qual.extraPointLights,
    });
    exitPortal.group.position.set(0, exitFloorY + 0.75, -86);
    exitPortal.group.userData.interactable = {
      type: 'egg',
      label: t(lang, 'labelTemplePortal'),
      targetPos: { x: 0, y: exitFloorY + 1.5, z: -87 },
    } satisfies InteractableMeta;
    this.chapterGroup.add(exitPortal.group);
    this.interactiveObjects.push(exitPortal.group);
    this.activePortalRig = exitPortal;

    void this.applyChapterExternalModels(15);
  }

  private async loadPersistentHeroOnly(): Promise<void> {
    const sp =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const allowExternalFish = sp.has('fish');
    const allowFishPackHero = sp.has('fishPack') || sp.has('fishSpecies');
    if (!allowExternalFish && !allowFishPackHero) {
      // Keep the crisp, articulated multi-segment Mama Fish rig immediately without downloading multi-MB zip/FBX packs
      return;
    }

    const urls = resolveAssetUrls();
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';

    // Explicit GLB override or TropicalFish_FBX.zip hero species via URL parameters
    if (allowExternalFish && urls.fish) {
      try {
        const gltf = await loadCachedGLTF(urls.fish);
        if (this.disposed) return;
        const normalizedFish = prepareNormalizedModel(gltf.scene.clone(), {
          targetSize: 2.55,
          alignBottomToZero: false,
          yawOffsetRad: Math.PI / 2,
        });
        this.glbFishYawOffset = Math.PI / 2;
        this.glbFishSwim = tuneFishMaterial(normalizedFish, 'x', isLowQual);
        this.playerRig.group.children.forEach((child) => {
          if (!(child instanceof THREE.Light)) {
            child.visible = false;
          }
        });
        this.glbFishPivot = normalizedFish;
        this.playerRig.group.add(normalizedFish);
        this.applyActiveSkinVisuals();
      } catch {
        // Keep procedural hero rig cleanly without noisy console warning
      }
    } else if (allowFishPackHero && urls.tropicalFishPack) {
      const packUrl = urls.tropicalFishPack;
      const speciesId =
        sp.get('fishSpecies') || GITHUB_MODEL_CATALOG.heroFishSpecies;

      try {
        const loaded = await loadTropicalFishFromZip(packUrl, speciesId, 2.55, isLowQual);
        if (this.disposed) return;
        this.glbFishYawOffset = 0;
        this.glbFishSwim = loaded.swimHandle;
        this.playerRig.group.children.forEach((child) => {
          if (!(child instanceof THREE.Light)) {
            child.visible = false;
          }
        });
        this.glbFishPivot = loaded.group;
        this.playerRig.group.add(loaded.group);
        this.applyActiveSkinVisuals();
      } catch {
        // Keep procedural hero rig cleanly without noisy console warning
      }
    }
  }

  private async loadPersistentSquidPredator(): Promise<void> {
    const urls = resolveAssetUrls();
    if (!urls.squidPredator) return;

    try {
      const gltf = await loadCachedGLTF(urls.squidPredator);
      if (this.disposed) return;

      const lurkerClone = SkeletonUtils.clone(gltf.scene);
      const mixer = new THREE.AnimationMixer(lurkerClone);
      const findClip = (patterns: string[]) =>
        gltf.animations.find((a) =>
          patterns.some((p) => a.name.toLowerCase().includes(p)),
        ) ?? gltf.animations[0];

      const patrolClip = findClip(['swim_forward', 'swim']);
      const telegraphClip = findClip(['dash_back', 'idle_2']);
      const dashClip = findClip(['attack_heavy', 'attack']);
      const stunClip = findClip(['idle_1', 'idle']);

      const patrolAction = patrolClip ? mixer.clipAction(patrolClip) : null;
      const telegraphAction = telegraphClip ? mixer.clipAction(telegraphClip) : null;
      const dashAction = dashClip ? mixer.clipAction(dashClip) : null;
      const stunAction = stunClip ? mixer.clipAction(stunClip) : null;

      if (patrolAction) {
        patrolAction.play();
        mixer.update(0);
      }

      const normalized = prepareNormalizedModel(lurkerClone, {
        targetSize: 5.4,
        alignBottomToZero: false,
      });
      const tuned = tuneSquidPredatorMaterial(normalized);

      this.squidRig.group.children.forEach((child) => {
        if (!(child instanceof THREE.Light)) {
          child.visible = false;
        }
      });
      this.squidRig.group.add(normalized);

      this.squidPredatorMixer = mixer;
      this.squidPredatorActions = {
        patrol: patrolAction,
        telegraph: telegraphAction,
        dash: dashAction,
        stun: stunAction,
      };
      this.squidPredatorActiveState = patrolAction ? 'patrol' : null;
      this.squidPredatorEyeMats = tuned.eyeMaterials;
    } catch {
      // Keep procedural predator squid cleanly on offline/timeout fallback
    }
  }

  private async loadPersistentTitleSquid(): Promise<void> {
    if (this.isSoftwareGl || !this.hasParallelShaderCompile) {
      return;
    }
    const urls = resolveAssetUrls();
    const squidUrl = urls.fireflySquid ?? urls.squidPredator;
    if (!squidUrl) return;

    try {
      const gltf = await loadCachedGLTF(squidUrl);
      if (this.disposed) return;

      const clone = SkeletonUtils.clone(gltf.scene);
      let mixer: THREE.AnimationMixer | null = null;
      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(clone);
        const action = mixer.clipAction(gltf.animations[0]);
        action.play();
        mixer.update(0);
      }

      const normalized = prepareNormalizedModel(clone, {
        targetSize: 1.48,
        alignBottomToZero: false,
      });
      if (urls.fireflySquid && squidUrl === urls.fireflySquid) {
        tuneFireflySquidMaterial(normalized);
      } else {
        tuneSquidPredatorMaterial(normalized);
      }
      const glowMats: Array<{ mat: THREE.MeshStandardMaterial; baseEmissive: number }> = [];
      const fluoroUniforms: Array<{
        uFluoroFlash: { value: number };
        uFluoroColor: { value: THREE.Color };
        uFluoroPhase: { value: number };
      }> = [];
      normalized.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const srcMats = Array.isArray(mesh.material)
            ? (mesh.material as THREE.Material[])
            : [mesh.material as THREE.Material];
          const clonedMats = srcMats.map((m) => m.clone());
          mesh.material = Array.isArray(mesh.material)
            ? clonedMats
            : clonedMats[0];
          this.disposables.push(...clonedMats);

          for (const mat of clonedMats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              // Preserve the GLB bioluminescent photophore emissiveMap while adding
              // saturated Fresnel rim + traveling neon cyan/UV-violet bio-waves
              mat.emissive.set('#00fff2');
              const baseEmissive = 0.85;
              mat.emissiveIntensity = baseEmissive;
              mat.color.set('#0c4f75');
              mat.roughness = 0.22;
              mat.metalness = 0.06;
              mat.envMapIntensity = 0.25;
              mat.toneMapped = false;

              const uFluoroFlash = { value: 0.35 };
              const uFluoroColor = { value: new THREE.Color('#00fff2') };
              const uFluoroPhase = { value: 0 };
              mat.onBeforeCompile = (shader) => {
                shader.uniforms.uFluoroFlash = uFluoroFlash;
                shader.uniforms.uFluoroColor = uFluoroColor;
                shader.uniforms.uFluoroPhase = uFluoroPhase;
                shader.vertexShader = shader.vertexShader
                  .replace(
                    '#include <common>',
                    `#include <common>
                    varying vec3 vFluoroLocalPos;`,
                  )
                  .replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>
                    vFluoroLocalPos = position;`,
                  );
                shader.fragmentShader = shader.fragmentShader
                  .replace(
                    '#include <common>',
                    `#include <common>
                    uniform float uFluoroFlash;
                    uniform vec3 uFluoroColor;
                    uniform float uFluoroPhase;
                    varying vec3 vFluoroLocalPos;`,
                  )
                  .replace(
                    '#include <emissivemap_fragment>',
                    `#include <emissivemap_fragment>
                    float fluoroRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.55);
                    float bioBand = 0.5 + 0.5 * sin(vFluoroLocalPos.y * 0.28 + vFluoroLocalPos.z * 0.24 - uFluoroPhase);
                    float bioSpark = pow(bioBand, 2.1);
                    vec3 neonViolet = vec3(0.58, 0.12, 1.0);
                    vec3 pulseHue = mix(uFluoroColor, neonViolet, 0.42 * (1.0 - bioBand));
                    vec3 spotBoost = totalEmissiveRadiance * (1.35 + uFluoroFlash * 0.95);
                    vec3 bioGlow = pulseHue * uFluoroFlash * (0.09 + 0.72 * fluoroRim + 0.58 * bioSpark);
                    totalEmissiveRadiance = spotBoost + bioGlow;
                    float fluoroPeak = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));
                    if (fluoroPeak > 0.001) {
                      float softCap = 0.96 * (1.0 - exp(-fluoroPeak * 0.92));
                      totalEmissiveRadiance *= min(fluoroPeak, softCap) / fluoroPeak;
                    }`,
                  );
              };
              mat.customProgramCacheKey = () => 'title-squid-fluoro-v5';
              mat.needsUpdate = true;
              glowMats.push({ mat, baseEmissive });
              fluoroUniforms.push({ uFluoroFlash, uFluoroColor, uFluoroPhase });
            }
          }
        }
      });
      normalized.rotation.set(0.28, Math.PI * 0.22, -0.28);

      // Discover articulated tentacle chains + natural arm forward vector for attack lunges
      const tentacleChains: Array<{
        b0: THREE.Object3D;
        b1: THREE.Object3D;
        b2: THREE.Object3D | null;
      }> = [];
      const headJoint =
        normalized.getObjectByName('joint1_00_8') ??
        normalized.getObjectByName('Front_04');
      const mantleJoint =
        normalized.getObjectByName('joint51_073_58') ??
        normalized.getObjectByName('Back_03') ??
        null;

      if (headJoint) {
        for (const child of headJoint.children) {
          if (child === mantleJoint) continue;
          const lower = child.name.toLowerCase();
          if (lower.includes('curve') || lower.includes('back') || lower.includes('forehead')) {
            continue;
          }
          const b1 = child.children.find((c) => c.type === 'Bone') ?? child.children[0];
          if (b1) {
            const b2 = b1.children.find((c) => c.type === 'Bone') ?? b1.children[0] ?? null;
            tentacleChains.push({ b0: child, b1, b2 });
          }
        }
      }
      if (tentacleChains.length === 0) {
        normalized.traverse((obj) => {
          if (/tentacle.*_1_/i.test(obj.name) && obj.children.length > 0) {
            const b1 = obj.children[0];
            const b2 = b1.children[0] ?? null;
            tentacleChains.push({ b0: obj, b1, b2 });
          }
        });
      }

      normalized.updateMatrixWorld(true);
      _titleSquidBox.setFromObject(normalized, true);
      if (!_titleSquidBox.isEmpty()) {
        _titleSquidBox.getCenter(_vec3B);
        normalized.position.sub(_vec3B);
        normalized.updateMatrixWorld(true);
      }
      if (tentacleChains.length > 0) {
        _squidMouthCenter.set(0, 0, 0);
        for (const chain of tentacleChains) {
          chain.b0.getWorldPosition(_squidBonePos0);
          _squidMouthCenter.add(_squidBonePos0);
        }
        _squidMouthCenter.divideScalar(tentacleChains.length);
        if (mantleJoint) {
          mantleJoint.getWorldPosition(_squidMantlePos);
        } else {
          _squidMantlePos.set(0, 0, 0);
        }
        _squidTentacleFwd.copy(_squidMouthCenter).sub(_squidMantlePos);
        if (_squidTentacleFwd.lengthSq() > 0.001) {
          this.titleSquidArmForwardLocal.copy(_squidTentacleFwd).normalize();
        }
      }

      this.titleSquidFallbackRig.group.visible = false;
      this.titleSquidModelPivot = normalized;
      this.titleSquidGlowMats = glowMats;
      this.titleSquidFluoroUniforms = fluoroUniforms;
      this.titleSquidTentacleChains = tentacleChains;
      this.titleSquidMantleBone = mantleJoint;
      this.titleSquidMixer = mixer;
      this.titleSquidGroup.add(normalized);
    } catch {
      // Keep procedural title squid cleanly on offline/timeout fallback
    }
  }

  private async populateFireflySquids(
    chapterId: ChapterId,
    fireflyUrl: string | null,
    epoch: number,
  ): Promise<void> {
    if (!fireflyUrl || this.fireflySquidSchool.length > 0) return;
    try {
      const gltf = await loadCachedGLTF(fireflyUrl);
      if (this.disposed || this.activeSceneChapter !== chapterId || epoch !== this.chapterBuildEpoch) {
        return;
      }

      const placements =
        chapterId === 1 || chapterId === 10
          ? [
              { x: -6.5, y: 2.6, z: -26, rx: 3.2, rz: 4.5, spd: 0.44, size: 1.9 },
              { x: 7.2, y: 3.1, z: -38, rx: 3.0, rz: 4.2, spd: -0.48, size: 2.1 },
              { x: -7.8, y: 2.4, z: -52, rx: 3.4, rz: 4.8, spd: 0.41, size: 1.85 },
              { x: 6.4, y: 2.0, z: -74, rx: 2.8, rz: 4.0, spd: -0.45, size: 2.05 },
            ]
          : chapterId >= 4 && chapterId <= 7
            ? [
                { x: -5.4, y: 0.8, z: -20, rx: 2.5, rz: 3.5, spd: 0.42, size: 1.95 },
                { x: 5.6, y: 0.4, z: -36, rx: 2.6, rz: 3.8, spd: -0.41, size: 2.05 },
                { x: -5.2, y: -0.8, z: -54, rx: 2.4, rz: 3.4, spd: 0.44, size: 1.9 },
                { x: 4.8, y: -1.4, z: -75, rx: 2.3, rz: 3.5, spd: -0.45, size: 2.0 },
              ]
            : chapterId === 3 || chapterId === 8
              ? [
                  { x: -5.2, y: 1.6, z: -20, rx: 2.5, rz: 3.6, spd: 0.44, size: 1.9 },
                  { x: 5.8, y: 1.8, z: -36, rx: 2.6, rz: 3.8, spd: -0.43, size: 2.05 },
                  { x: -5.6, y: 0.8, z: -56, rx: 2.4, rz: 3.5, spd: 0.42, size: 1.85 },
                  { x: 5.0, y: 0.4, z: -76, rx: 2.3, rz: 3.6, spd: -0.46, size: 1.95 },
                ]
              : [
                  { x: -5.5, y: 1.8, z: -18, rx: 2.6, rz: 3.8, spd: 0.46, size: 1.95 },
                  { x: 5.8, y: 2.2, z: -34, rx: 2.8, rz: 4.0, spd: -0.42, size: 2.1 },
                  { x: -5.2, y: 1.4, z: -56, rx: 2.6, rz: 3.6, spd: 0.44, size: 1.9 },
                  { x: 5.4, y: 1.2, z: -76, rx: 2.5, rz: 3.8, spd: -0.47, size: 2.0 },
                ];

      const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
      const isLowQualSq = qual.id === 'very_low' || qual.id === 'low';
      const spawnCap =
        isLowQualSq || this.isSoftwareGl ? 2 : Math.min(3, placements.length);
      const maxVisible = Math.min(
        spawnCap,
        Math.round(placements.length * qual.ambientActorFraction),
      );

      for (let i = 0; i < spawnCap; i++) {
        if (i > 0) {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 16));
          if (
            this.disposed ||
            this.activeSceneChapter !== chapterId ||
            epoch !== this.chapterBuildEpoch
          ) {
            return;
          }
        }
        const p = placements[i];
        const clone = SkeletonUtils.clone(gltf.scene);
        let mixer: THREE.AnimationMixer | null = null;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(clone);
          const action = mixer.clipAction(gltf.animations[0]);
          action.time = i * 0.65;
          action.play();
          mixer.update(0);
        }

        const normalized = prepareNormalizedModel(clone, {
          targetSize: p.size,
          alignBottomToZero: false,
        });
        tuneFireflySquidMaterial(normalized);

        const container = new THREE.Group();
        container.add(normalized);
        const glow = new THREE.PointLight('#2ee6ff', 1.35, 9, 1.5);
        glow.visible = qual.extraPointLights;
        glow.userData.isSecondaryLight = true;
        container.add(glow);
        container.visible = i < maxVisible;

        this.chapterGroup.add(container);
        this.fireflySquidSchool.push({
          group: container,
          mixer,
          glowLight: glow,
          anchorX: p.x,
          anchorY: p.y,
          anchorZ: p.z,
          radiusX: p.rx,
          radiusZ: p.rz,
          speed: p.spd,
          phase: i * 1.45,
        });
      }
    } catch {
      // Optional decorative firefly squids omitted on offline/timeout
    }
  }

  private async applyChapterExternalModels(chapterId: ChapterId): Promise<void> {
    const urls = resolveAssetUrls();
    const sp =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const allowExtTurtle = sp.has('turtle');
    const allowExtOctopus = sp.has('octopus');
    const allowExtPuffer = sp.has('pufferfish');
    const allowExtJelly = sp.has('jellyfish');
    const allowExtEntrance = sp.has('entranceUrl');
    const allowExtFirefly = sp.has('fireflySquid');
    const allowHwDecor = !this.isSoftwareGl && this.hasParallelShaderCompile;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const isLowQual = qual.id === 'very_low' || qual.id === 'low';

    const epoch = this.chapterBuildEpoch;

    // Glowing firefly squids skipped on software/slow WebGL unless explicitly requested
    if (allowHwDecor || allowExtFirefly) {
      void this.populateFireflySquids(chapterId, urls.fireflySquid, epoch);
    }

    // Chapters 3, 4, 7, 8, 12, 13: Manta Ray + optional URL-overridden Turtle Glafira / Octopus Boris
    if (
      chapterId === 3 ||
      chapterId === 4 ||
      chapterId === 7 ||
      chapterId === 8 ||
      chapterId === 12 ||
      chapterId === 13
    ) {
      const tasks: Promise<void>[] = [];

      if (allowExtTurtle && urls.turtle && this.activeSceneChapter === chapterId && this.glafiraRig) {
        tasks.push(
          (async () => {
            try {
              const gltf = await loadCachedGLTF(urls.turtle!);
              if (
                this.disposed ||
                this.activeSceneChapter !== chapterId ||
                epoch !== this.chapterBuildEpoch ||
                !this.glafiraRig
              ) {
                return;
              }

              const clone = SkeletonUtils.clone(gltf.scene);
              let mixer: THREE.AnimationMixer | null = null;
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(clone);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                mixer.update(0);
              }
              const normalized = prepareNormalizedModel(clone, {
                targetSize: 3.6,
                alignBottomToZero: false,
              });
              this.glafiraRig.bodyGroup.children.forEach((child) => {
                child.visible = false;
              });
              this.glafiraRig.bodyGroup.add(normalized);
              this.glafiraUsingExternalModel = true;
              this.glafiraMixer = mixer;
            } catch {
              // Keep procedural Glafira turtle rig cleanly
            }
          })(),
        );
      }

      if ((allowHwDecor || sp.has('manta')) && urls.manta && this.activeSceneChapter === chapterId && this.mantaRig) {
        tasks.push(
          (async () => {
            try {
              const gltf = await loadCachedGLTF(urls.manta!);
              if (
                this.disposed ||
                this.activeSceneChapter !== chapterId ||
                epoch !== this.chapterBuildEpoch ||
                !this.mantaRig
              ) {
                return;
              }
              const clone = SkeletonUtils.clone(gltf.scene);
              let mixer: THREE.AnimationMixer | null = null;
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(clone);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                mixer.update(0);
              }
              const normalized = prepareNormalizedModel(clone, {
                targetSize: 7.5,
                alignBottomToZero: false,
              });
              this.mantaRig.children.forEach((child) => {
                child.visible = false;
              });
              this.mantaRig.add(normalized);
              this.mantaMixer = mixer;
            } catch {
              // Keep procedural manta silhouette cleanly
            }
          })(),
        );
      }

      // Chapter 8 optional URL-overridden Octopus Boris
      if (allowExtOctopus && chapterId === 8 && urls.octopus && this.activeSceneChapter === 8 && this.borisRig) {
        tasks.push(
          (async () => {
            try {
              const gltf = await loadCachedGLTF(urls.octopus!);
              if (
                this.disposed ||
                this.activeSceneChapter !== 8 ||
                epoch !== this.chapterBuildEpoch ||
                !this.borisRig
              ) {
                return;
              }
              const borisClone = SkeletonUtils.clone(gltf.scene);
              stripGiantBackdropMeshes(borisClone);
              let mixer: THREE.AnimationMixer | null = null;
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(borisClone);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                mixer.update(0);
              }
              const normalizedBoris = prepareNormalizedModel(borisClone, {
                targetSize: 4.5,
                alignBottomToZero: false,
              });
              tuneGlassOctopusMaterial(normalizedBoris, this.isSoftwareGl, isLowQual);
              this.borisRig.group.children.forEach((child) => {
                if (!(child instanceof THREE.Light)) {
                  child.visible = false;
                }
              });
              this.borisRig.group.add(normalizedBoris);
              this.borisUsingExternalModel = true;
              this.borisMixer = mixer;
            } catch {
              // Keep procedural Boris rig cleanly
            }
          })(),
        );
      }

      await Promise.all(tasks);
      return;
    }

    // Chapter 2, 9, 11, 14: keep articulated expressive Boris & Pafnutiy rigs unless overridden via URL
    if (chapterId === 2 || chapterId === 9 || chapterId === 11 || chapterId === 14) {
      const tasks: Promise<void>[] = [];

      if (
        allowExtOctopus &&
        (chapterId === 2 || chapterId === 11 || chapterId === 14) &&
        urls.octopus &&
        this.activeSceneChapter === chapterId &&
        this.borisRig
      ) {
        tasks.push(
          (async () => {
            try {
              const gltf = await loadCachedGLTF(urls.octopus!);
              if (
                this.disposed ||
                this.activeSceneChapter !== chapterId ||
                epoch !== this.chapterBuildEpoch ||
                !this.borisRig
              ) {
                return;
              }

              const borisClone = SkeletonUtils.clone(gltf.scene);
              stripGiantBackdropMeshes(borisClone);
              let mixer: THREE.AnimationMixer | null = null;
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(borisClone);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                mixer.update(0);
              }

              const normalizedBoris = prepareNormalizedModel(borisClone, {
                targetSize: 4.5,
                alignBottomToZero: false,
              });
              tuneGlassOctopusMaterial(normalizedBoris, this.isSoftwareGl, isLowQual);

              this.borisRig.group.children.forEach((child) => {
                if (!(child instanceof THREE.Light)) {
                  child.visible = false;
                }
              });
              this.borisRig.group.add(normalizedBoris);
              this.borisUsingExternalModel = true;
              this.borisMixer = mixer;
            } catch {
              // Keep procedural Boris rig cleanly
            }
          })(),
        );
      }

      if (allowExtPuffer && urls.pufferfish && this.activeSceneChapter === chapterId && this.pafnutiyRig) {
        tasks.push(
          (async () => {
            try {
              const gltf = await loadCachedGLTF(urls.pufferfish!);
              if (
                this.disposed ||
                this.activeSceneChapter !== chapterId ||
                epoch !== this.chapterBuildEpoch ||
                !this.pafnutiyRig
              ) {
                return;
              }

              const pafClone = SkeletonUtils.clone(gltf.scene);
              let mixer: THREE.AnimationMixer | null = null;
              if (gltf.animations && gltf.animations.length > 0) {
                mixer = new THREE.AnimationMixer(pafClone);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                mixer.update(0);
              }

              const normalizedPaf = prepareNormalizedModel(pafClone, {
                targetSize: 2.35,
                alignBottomToZero: false,
              });
              tunePufferfishMaterial(normalizedPaf, isLowQual);

              this.pafnutiyRig.bodyGroup.children.forEach((child) => {
                child.visible = false;
              });
              this.pafnutiyRig.bodyGroup.add(normalizedPaf);
              this.pafnutiyMixer = mixer;
            } catch {
              // Keep procedural Pafnutiy rig cleanly
            }
          })(),
        );
      }

      await Promise.all(tasks);
      return;
    }

    // Corals + Rocks + Stone Entrance run in parallel for fast chapter load (Mildred uses articulated rig unless ?jellyfish=)
    const ch1Tasks: Promise<void>[] = [];

    if (
      allowExtJelly &&
      urls.jellyfish &&
      (this.activeSceneChapter === 1 ||
        this.activeSceneChapter === 10 ||
        this.activeSceneChapter === 13 ||
        this.activeSceneChapter === 15) &&
      this.mildredRig
    ) {
      const targetChapter = this.activeSceneChapter;
      ch1Tasks.push(
        (async () => {
          try {
            const gltf = await loadCachedGLTF(urls.jellyfish!);
            if (
              this.disposed ||
              this.activeSceneChapter !== targetChapter ||
              epoch !== this.chapterBuildEpoch ||
              !this.mildredRig
            ) {
              return;
            }
            const jellyClone = SkeletonUtils.clone(gltf.scene);
            const normalizedJelly = prepareNormalizedModel(jellyClone, {
              targetSize: 5.8,
              alignBottomToZero: false,
            });
            tuneJellyfishMaterial(normalizedJelly, this.isSoftwareGl, isLowQual);
            normalizedJelly.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = false;
                obj.receiveShadow = false;
              }
            });
            normalizedJelly.rotation.z = Math.PI / 2;
            this.mildredRig.group.children.forEach((child) => {
              if (!(child instanceof THREE.Light)) {
                child.visible = false;
              }
            });
            this.mildredRig.group.add(normalizedJelly);
            this.mildredUsingExternalModel = true;

            if (gltf.animations && gltf.animations.length > 0) {
              this.mildredMixer = new THREE.AnimationMixer(jellyClone);
              const action = this.mildredMixer.clipAction(gltf.animations[0]);
              action.play();
            }
          } catch {
            // Keep procedural Mildred rig cleanly
          }
        })(),
      );
    }

    if (!isLowQual && allowHwDecor && urls.corals.length > 0 && this.activeSceneChapter === 1) {
      ch1Tasks.push(
        (async () => {
          try {
            const settled = await Promise.allSettled(
              urls.corals.map(async (coralUrl) => {
                const gltf = await loadCachedGLTF(coralUrl);
                const normalized = prepareNormalizedModel(gltf.scene.clone(), {
                  targetSize: 2.6,
                  alignBottomToZero: true,
                });
                return extractInstancedMeshParts(normalized);
              }),
            );
            if (this.disposed || this.activeSceneChapter !== 1 || epoch !== this.chapterBuildEpoch) {
              return;
            }

            const validVariants = settled
              .filter(
                (r): r is PromiseFulfilledResult<ReturnType<typeof extractInstancedMeshParts>> =>
                  r.status === 'fulfilled' && r.value.length > 0,
              )
              .map((r) => r.value);

            if (validVariants.length > 0) {
              this.coralContainer.clear();
              const variantCount = validVariants.length;
              for (let variantIdx = 0; variantIdx < variantCount; variantIdx++) {
                const parts = validVariants[variantIdx];
                const subsetMatrices: THREE.Matrix4[] = [];
                for (let m = 0; m < this.coralMatrices.length; m++) {
                  if (m % variantCount === variantIdx) {
                    subsetMatrices.push(this.coralMatrices[m]);
                  }
                }
                if (subsetMatrices.length === 0) continue;

                for (let p = 0; p < parts.length; p++) {
                  const part = parts[p];
                  tuneCoralMaterial(part.material, this.coralTex);
                  const inst = new THREE.InstancedMesh(
                    part.geometry,
                    part.material,
                    subsetMatrices.length,
                  );
                  inst.castShadow = !this.isSoftwareGl && qual.shadows;
                  inst.receiveShadow = qual.shadows;
                  inst.frustumCulled = true;
                  for (let idx = 0; idx < subsetMatrices.length; idx++) {
                    inst.setMatrixAt(idx, subsetMatrices[idx]);
                  }
                  inst.instanceMatrix.needsUpdate = true;
                  inst.computeBoundingSphere();
                  inst.matrixAutoUpdate = false;
                  this.coralContainer.add(inst);
                  this.chapterDisposables.push(part.geometry);
                }
              }
            }
          } catch {
            // Keep procedural coral instancing cleanly
          }
        })(),
      );
    }

    if (!isLowQual && allowHwDecor && urls.rocks.length > 0 && this.activeSceneChapter === 1) {
      ch1Tasks.push(
        (async () => {
          try {
            const loadedVariants = await Promise.all(
              urls.rocks.map(async (rockUrl) => {
                const gltf = await loadCachedGLTF(rockUrl);
                const normalized = prepareNormalizedModel(gltf.scene.clone(), {
                  targetSize: 2.2,
                  alignBottomToZero: true,
                });
                return extractInstancedMeshParts(normalized);
              }),
            );
            if (this.disposed || this.activeSceneChapter !== 1 || epoch !== this.chapterBuildEpoch) {
              return;
            }
            const validVariants = loadedVariants.filter((parts) => parts.length > 0);
            if (validVariants.length > 0) {
              this.rockContainer.clear();
              const variantCount = validVariants.length;
              for (let variantIdx = 0; variantIdx < variantCount; variantIdx++) {
                const parts = validVariants[variantIdx];
                const subsetMatrices: THREE.Matrix4[] = [];
                for (let m = 0; m < this.rockMatrices.length; m++) {
                  if (m % variantCount === variantIdx) {
                    subsetMatrices.push(this.rockMatrices[m]);
                  }
                }
                if (subsetMatrices.length === 0) continue;
                for (let p = 0; p < parts.length; p++) {
                  const part = parts[p];
                  const inst = new THREE.InstancedMesh(
                    part.geometry,
                    part.material,
                    subsetMatrices.length,
                  );
                  inst.castShadow = !this.isSoftwareGl;
                  inst.receiveShadow = true;
                  inst.frustumCulled = true;
                  for (let idx = 0; idx < subsetMatrices.length; idx++) {
                    inst.setMatrixAt(idx, subsetMatrices[idx]);
                  }
                  inst.instanceMatrix.needsUpdate = true;
                  inst.computeBoundingSphere();
                  inst.matrixAutoUpdate = false;
                  this.rockContainer.add(inst);
                  this.chapterDisposables.push(part.geometry);
                }
              }
            }
          } catch {
            // Keep procedural rock instancing cleanly
          }
        })(),
      );
    }

    if ((allowHwDecor || allowExtEntrance) && urls.stoneEntrance && this.activeSceneChapter === 1) {
      ch1Tasks.push(
        (async () => {
          try {
            const gltf = await loadCachedGLTF(urls.stoneEntrance!);
            if (this.disposed || this.activeSceneChapter !== 1 || epoch !== this.chapterBuildEpoch) {
              return;
            }
            const entrance = prepareNormalizedModel(gltf.scene.clone(), {
              targetSize: 11.5,
              alignBottomToZero: true,
            });
            const floorY = getChapterFloorHeight(1, 0, -86.5);
            entrance.position.set(0, floorY - 0.35, -86.5);
            this.chapterGroup.add(entrance);
            this.collectGroupDisposables(entrance);
          } catch {
            // Keep procedural sanctuary archway cleanly
          }
        })(),
      );
    }

    if (ch1Tasks.length > 0) {
      await Promise.allSettled(ch1Tasks);
    }
  }

  private async populateAmbientFishSchool(packUrl: string): Promise<void> {
    // Parse only 2 representative species and clone across 6 swimmers with frame yields
    const speciesList = GITHUB_MODEL_CATALOG.ambientFishSpecies.slice(0, 2);
    const placements = [
      { x: -7.5, y: 2.2, z: -12, rx: 2.6, rz: 4.0, spd: 0.48 },
      { x: 8.2, y: 2.6, z: -16, rx: 2.4, rz: 3.6, spd: -0.42 },
      { x: -9.0, y: 1.8, z: -32, rx: 2.8, rz: 4.4, spd: 0.52 },
      { x: 9.2, y: 3.0, z: -38, rx: 2.2, rz: 3.8, spd: -0.46 },
      { x: -6.5, y: 2.4, z: -48, rx: 2.5, rz: 3.5, spd: 0.44 },
      { x: 7.4, y: 2.1, z: -52, rx: 2.4, rz: 4.1, spd: -0.5 },
    ];

    try {
      const qualFish = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
      const isLowFish = qualFish.id === 'very_low' || qualFish.id === 'low';
      const maxVisibleFish = Math.round(placements.length * qualFish.ambientActorFraction);

      for (let idx = 0; idx < placements.length; idx++) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, idx === 0 ? 16 : 8));
        if (this.disposed) return;

        const p = placements[idx];
        const sp = speciesList[idx % speciesList.length];
        const size = 1.05 + (idx % 3) * 0.18;
        const loaded = await loadTropicalFishFromZip(packUrl, sp, size, isLowFish);
        if (this.disposed) return;

        loaded.group.visible = idx < maxVisibleFish;
        this.ambientFishGroup.add(loaded.group);
        this.ambientFishSchool.push({
          group: loaded.group,
          swimHandle: loaded.swimHandle,
          anchorX: p.x,
          anchorY: p.y,
          anchorZ: p.z,
          radiusX: p.rx,
          radiusZ: p.rz,
          speed: p.spd,
          phase: idx * 1.15,
        });
      }
    } catch {
      // Keep procedural instanced reef shoal cleanly
    } finally {
      pruneZipCache(packUrl);
    }
  }

  private buildSeabedDetails(chapterId: ChapterId): void {
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const density = this.isSoftwareGl ? Math.min(0.45, qual.foliageDensity) : qual.foliageDensity;
    const shadowsEnabled = qual.shadows && !this.isSoftwareGl;

    // Skip micro-clutter (pebbles & shells) on very_low & low quality presets for peak FPS
    if (density > 0.35) {
      // 1. Water-worn sculpted river pebbles scattered across the sandy floor (Z-chunk LOD)
      const pebbleCount = Math.max(16, Math.round(180 * density));
      const pebbleGeo = createSculptedPebbleGeometry(density >= 0.5);
      const lowPebbleGeo = createSculptedPebbleGeometry(false);
      const pebbleMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.72,
        metalness: 0.04,
        envMapIntensity: qual.envMapIntensity * 0.34,
      });
      const pebbleSpecs = new Array<SpatialInstanceSpec>(pebbleCount);
      for (let i = 0; i < pebbleCount; i++) {
        const rx = Math.sin(i * 19.37) * 15.5;
        const rz = 9 - ((i * 11.73 + (i % 7) * 2.3) % 96);
        const ry = getChapterFloorHeight(chapterId, rx, rz) - 0.02;
        const s = 0.7 + ((i * 29) % 100) / 100 * 1.35;
        pebbleSpecs[i] = {
          x: rx,
          y: ry,
          z: rz,
          rotX: ((i * 13) % 10) * 0.04,
          rotY: ((i * 53) % 360) * DEG2RAD,
          rotZ: ((i * 17) % 10) * 0.04,
          scaleX: s * 1.25,
          scaleY: s * 0.56,
          scaleZ: s * 0.95,
          colorHex: SEABED_PEBBLE_PALETTE[i % SEABED_PEBBLE_PALETTE.length],
        };
      }
      const pebbleLod = createChunkedInstancedLOD({
        instances: pebbleSpecs,
        highGeo: pebbleGeo,
        lowGeo: lowPebbleGeo,
        material: pebbleMat,
        receiveShadow: shadowsEnabled,
        midDistance: 32,
        cullDistance: 64,
      });
      this.chapterGroup.add(pebbleLod.group);
      this.chapterDisposables.push(pebbleGeo, lowPebbleGeo, pebbleMat);

      // 2. Sculpted fluted scallop seashells scattered along sand ripples (Z-chunk LOD)
      const shellCount = Math.max(12, Math.round(110 * density));
      const shellGeo = createSculptedScallopShellGeometry(density >= 0.5);
      const lowShellGeo = createSculptedScallopShellGeometry(false);
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.46,
        metalness: 0.08,
        envMapIntensity: qual.envMapIntensity * 0.42,
        side: THREE.DoubleSide,
      });
      const shellSpecs = new Array<SpatialInstanceSpec>(shellCount);
      for (let i = 0; i < shellCount; i++) {
        const rx = Math.cos(i * 27.13) * 14.5;
        const rz = 8 - ((i * 17.89 + (i % 5) * 3.1) % 94);
        const ry = getChapterFloorHeight(chapterId, rx, rz) + 0.025;
        const s = 0.8 + ((i * 23) % 100) / 100 * 0.95;
        shellSpecs[i] = {
          x: rx,
          y: ry,
          z: rz,
          rotX: (((i * 7) % 5) - 2) * 0.06,
          rotY: ((i * 71) % 360) * DEG2RAD,
          rotZ: (((i * 11) % 5) - 2) * 0.06,
          scaleX: s * 1.12,
          scaleY: s * 0.85,
          scaleZ: s * 1.05,
          colorHex: SEABED_SHELL_PALETTE[i % SEABED_SHELL_PALETTE.length],
        };
      }
      const shellLod = createChunkedInstancedLOD({
        instances: shellSpecs,
        highGeo: shellGeo,
        lowGeo: lowShellGeo,
        material: shellMat,
        receiveShadow: shadowsEnabled,
        midDistance: 32,
        cullDistance: 64,
      });
      this.chapterGroup.add(shellLod.group);
      this.chapterDisposables.push(shellGeo, lowShellGeo, shellMat);
    }

    // 3. Fanned multi-blade swaying seagrass tufts on the reef seabed (Z-chunk LOD)
    const grassCount = Math.max(16, Math.round(160 * density));
    const grassGeo = createSculptedSeagrassTuftGeometry(density >= 0.35);
    const lowGrassGeo = createSculptedSeagrassTuftGeometry(false);

    const grassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: 0x0f4742,
      emissiveIntensity: 0.28,
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: qual.envMapIntensity * 0.28,
      side: THREE.DoubleSide,
    });
    const timeUniform = this.seagrassTimeUniform;
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeagrassTime = timeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSeagrassTime;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float bladeH = clamp(position.y, 0.0, 1.0);
          #ifdef USE_INSTANCING
            float instPhase = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.5;
          #else
            float instPhase = 0.0;
          #endif
          transformed.x += sin(uSeagrassTime * 1.45 + instPhase + bladeH * 2.2) * bladeH * 0.16;`,
        );
    };
    grassMat.customProgramCacheKey = _seagrassProgramCacheKey;

    const grassPalette = getSeabedGrassPalette(chapterId);
    const grassSpecs = new Array<SpatialInstanceSpec>(grassCount);
    for (let i = 0; i < grassCount; i++) {
      const rx = Math.sin(i * 13.71) * 15.2;
      const rz = 9 - ((i * 14.37 + (i % 9) * 1.9) % 95);
      const ry = getChapterFloorHeight(chapterId, rx, rz) - 0.04;
      const s = 0.65 + ((i * 31) % 100) / 100 * 1.05;
      grassSpecs[i] = {
        x: rx,
        y: ry,
        z: rz,
        rotX: (((i * 7) % 7) - 3) * 0.04,
        rotY: ((i * 67) % 360) * DEG2RAD,
        rotZ: (((i * 11) % 7) - 3) * 0.04,
        scaleX: s,
        scaleY: s * (0.8 + ((i * 5) % 4) * 0.25),
        scaleZ: s,
        colorHex: grassPalette[i % grassPalette.length],
      };
    }
    const grassLod = createChunkedInstancedLOD({
      instances: grassSpecs,
      highGeo: grassGeo,
      lowGeo: lowGrassGeo,
      material: grassMat,
      midDistance: 36,
      cullDistance: 72,
    });
    this.chapterGroup.add(grassLod.group);
    this.chapterDisposables.push(grassGeo, lowGrassGeo, grassMat);
  }

  private buildTrawlerNetBarricade(maxAniso: number): void {
    const netTex = createTrawlerNetTexture(maxAniso);

    const netMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: netTex.map,
      alphaMap: netTex.alphaMap,
      bumpMap: netTex.bumpMap,
      bumpScale: 0.45,
      transparent: true,
      opacity: 0.86,
      alphaTest: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.1,
    });
    this.chapterDisposables.push(netMat);

    const minX = -25;
    const maxX = 25;
    const minY = -3.4;
    const maxY = 11.75;

    const addPanel = (x1: number, x2: number, y1: number, y2: number, zOffset = 0) => {
      const w = x2 - x1;
      const h = y2 - y1;
      if (w <= 0.1 || h <= 0.1) return;
      const geo = new THREE.PlaneGeometry(w, h);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (w / 4.2), uv.getY(i) * (h / 4.2));
      }
      const mesh = new THREE.Mesh(geo, netMat);
      mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, CHAPTER_1_NET_Z + zOffset);
      mesh.userData.interactable = {
        type: 'net',
        label: t(this.gameSettings.language, 'labelNet'),
      } satisfies InteractableMeta;
      this.chapterGroup.add(mesh);
      this.interactiveObjects.push(mesh);
      this.chapterDisposables.push(geo);
    };

    const sortedWins = [...CHAPTER_1_NET_WINDOWS].sort((a, b) => a.x - b.x);
    let cursorX = minX;

    for (let i = 0; i < sortedWins.length; i++) {
      const win = sortedWins[i];
      const wx1 = win.x - win.halfWidth;
      const wx2 = win.x + win.halfWidth;
      const wy1 = win.y - win.halfHeight;
      const wy2 = win.y + win.halfHeight;

      addPanel(cursorX, wx1, minY, maxY);
      addPanel(wx1, wx2, wy2, maxY);
      addPanel(wx1, wx2, minY, wy1);

      cursorX = wx2;
    }
    addPanel(cursorX, maxX, minY, maxY);

    const winSpecs = new Array<{
      x: number;
      y: number;
      halfWidth: number;
      halfHeight: number;
      floorY: number;
    }>(sortedWins.length);
    for (let i = 0; i < sortedWins.length; i++) {
      const win = sortedWins[i];
      winSpecs[i] = {
        x: win.x,
        y: win.y,
        halfWidth: win.halfWidth,
        halfHeight: win.halfHeight,
        floorY: getChapterFloorHeight(1, win.x, CHAPTER_1_NET_Z),
      };
    }
    const pilingPositions = new Array<{ x: number; floorY: number; height: number }>(
      TRAWLER_PILING_XS.length,
    );
    for (let i = 0; i < TRAWLER_PILING_XS.length; i++) {
      const px = TRAWLER_PILING_XS[i];
      const floorY = getChapterFloorHeight(1, px, CHAPTER_1_NET_Z);
      pilingPositions[i] = {
        x: px,
        floorY,
        height: Math.max(11, 13.2 - floorY),
      };
    }
    const propsRig = createTrawlerNetBarricadePropsRig({
      netZ: CHAPTER_1_NET_Z,
      windows: winSpecs,
      pilingPositions,
      ropeBumpMap: netTex.bumpMap,
      rustedTex: this.getRustedHullTex(),
      woodTex: this.getWeatheredWoodTex(),
      lowQuality: this.gameSettings.graphicsQuality === 'low' || this.isSoftwareGl,
    });
    this.chapterGroup.add(propsRig.group);
    this.chapterDisposables.push(...propsRig.disposables);
  }

  private applyActiveSkinVisuals(): void {
    const skin = GLOW_SKINS[this.campaign.activeSkin];
    this.playerRig.pointLight.color.set(skin.color);
    this.playerRig.lureMat.emissive.set(skin.color);
    this.playerRig.lureMat.color.set(skin.color);
    this.callWaveMat.color.set(skin.color);
  }

  private bindEvents(): void {
    if (this.eventsBound) return;
    this.eventsBound = true;
    const canvas = this.renderer.domElement;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('wheel', this.handleVoiceWheel, { passive: false });
    window.addEventListener('pointerdown', this.handleWindowButtonsSync, {
      capture: true,
      passive: true,
    });
    window.addEventListener('pointerup', this.handlePointerUp, { capture: true });
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointercancel', this.handlePointerCancel, { capture: true });
    window.addEventListener('contextmenu', this.handleContextMenu, { capture: true });
    window.addEventListener('focus', this.handleWindowFocus);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('pagehide', this.handleBlur);
    document.addEventListener('focusout', this.handleDocumentFocusOut);
    document.addEventListener('mouseleave', this.handleDocumentMouseLeave);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('lostpointercapture', this.handleLostPointerCapture);
    canvas.addEventListener('dblclick', this.handleDoubleClick);
    canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEnd);
    canvas.addEventListener('touchcancel', this.handleTouchEnd);
  }

  private unbindEvents(): void {
    if (!this.eventsBound) return;
    this.eventsBound = false;
    const canvas = this.renderer?.domElement;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp, { capture: true });
    window.removeEventListener('wheel', this.handleVoiceWheel);
    window.removeEventListener('pointerdown', this.handleWindowButtonsSync, {
      capture: true,
    });
    window.removeEventListener('pointerup', this.handlePointerUp, { capture: true });
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointercancel', this.handlePointerCancel, { capture: true });
    window.removeEventListener('contextmenu', this.handleContextMenu, { capture: true });
    window.removeEventListener('focus', this.handleWindowFocus);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pagehide', this.handleBlur);
    document.removeEventListener('focusout', this.handleDocumentFocusOut);
    document.removeEventListener('mouseleave', this.handleDocumentMouseLeave);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    window.removeEventListener('resize', this.handleResize);
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('pointerleave', this.handlePointerLeave);
      canvas.removeEventListener('lostpointercapture', this.handleLostPointerCapture);
      canvas.removeEventListener('dblclick', this.handleDoubleClick);
      canvas.removeEventListener('touchstart', this.handleTouchStart);
      canvas.removeEventListener('touchmove', this.handleTouchMove);
      canvas.removeEventListener('touchend', this.handleTouchEnd);
      canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    }
  }

  private handleControlsChange = (): void => {
    if (this.syncingControlsCamera || this.screenState !== 'playing') return;
    const dist = this.controls.getDistance();
    if (Number.isFinite(dist) && dist > 0.1) {
      const clamped = clampCameraZoom(dist);
      if (Math.abs(this.cameraOffset.distance - clamped) > 1e-4) {
        this.cameraOffset.distance = clamped;
      }
    }
  };

  public setInputState(keys: WowKeyInputMap | Iterable<string>): void {
    if (!this.controlsActive) {
      this.externalBridgeKeys = _emptyBridgeKeys;
      return;
    }
    _bridgeKeysScratch.forward = false;
    _bridgeKeysScratch.backward = false;
    _bridgeKeysScratch.turnLeft = false;
    _bridgeKeysScratch.turnRight = false;
    _bridgeKeysScratch.ascend = false;
    _bridgeKeysScratch.descend = false;
    if (
      keys &&
      typeof (keys as Iterable<string>)[Symbol.iterator] === 'function'
    ) {
      for (const k of keys as Iterable<string>) {
        if (k === 'KeyW' || k === 'ArrowUp' || k === 'forward') _bridgeKeysScratch.forward = true;
        else if (k === 'KeyS' || k === 'ArrowDown' || k === 'backward') _bridgeKeysScratch.backward = true;
        else if (k === 'KeyA' || k === 'ArrowLeft' || k === 'turnLeft' || k === 'left') _bridgeKeysScratch.turnLeft = true;
        else if (k === 'KeyD' || k === 'ArrowRight' || k === 'turnRight' || k === 'right') _bridgeKeysScratch.turnRight = true;
        else if (k === 'Space' || k === 'ascend') _bridgeKeysScratch.ascend = true;
        else if (k === 'KeyC' || k === 'ControlLeft' || k === 'descend') _bridgeKeysScratch.descend = true;
      }
      this.externalBridgeKeys = _bridgeKeysScratch;
      if (
        this.swimTarget !== null &&
        (_bridgeKeysScratch.forward ||
          _bridgeKeysScratch.backward ||
          _bridgeKeysScratch.turnLeft ||
          _bridgeKeysScratch.turnRight ||
          _bridgeKeysScratch.ascend ||
          _bridgeKeysScratch.descend)
      ) {
        this.clearSwimTarget();
      }
      return;
    }

    const map = (keys ?? {}) as WowKeyInputMap;
    _bridgeKeysScratch.forward = Boolean(map.forward ?? map.KeyW ?? map.ArrowUp);
    _bridgeKeysScratch.backward = Boolean(map.backward ?? map.KeyS ?? map.ArrowDown);
    _bridgeKeysScratch.turnLeft = Boolean(map.turnLeft ?? map.left ?? map.KeyA ?? map.ArrowLeft);
    _bridgeKeysScratch.turnRight = Boolean(map.turnRight ?? map.right ?? map.KeyD ?? map.ArrowRight);
    _bridgeKeysScratch.ascend = Boolean(map.ascend ?? map.Space);
    _bridgeKeysScratch.descend = Boolean(map.descend ?? map.KeyC);
    this.externalBridgeKeys = _bridgeKeysScratch;
    if (
      this.swimTarget !== null &&
      (_bridgeKeysScratch.forward ||
        _bridgeKeysScratch.backward ||
        _bridgeKeysScratch.turnLeft ||
        _bridgeKeysScratch.turnRight ||
        _bridgeKeysScratch.ascend ||
        _bridgeKeysScratch.descend)
    ) {
      this.clearSwimTarget();
    }
  }

  public setTarget(target: THREE.Object3D | null): void {
    if (target === this.playerRig?.group) {
      target = null;
    }
    if (target && !this.isObjectTreeVisible(target)) {
      target = null;
    }
    if (this.currentTarget === target) return;
    this.currentTarget = target;
    if (this.targetLockRing) {
      this.targetLockRing.visible = !!target;
      const isHostile = target === this.squidRig?.group;
      this.targetLockRingRig.primaryMat.color.setHex(isHostile ? 0xff7056 : 0x5ef7e6);
      this.targetLockRingRig.accentMat.color.setHex(isHostile ? 0xffb09e : 0x9efff6);
    }
    this.emitHUD(true);
  }

  public setControlsActive(active: boolean): void {
    this.controlsActive = active;
    if (!active) {
      this.clearTransientInputs();
      this.externalBridgeKeys = _emptyBridgeKeys;
      stopSwimMotion(this.swimState);
      if (this.controls) {
        this.controls.enabled = false;
      }
      if (document.pointerLockElement === this.renderer?.domElement) {
        document.exitPointerLock?.();
      }
    } else if (this.controls) {
      this.controls.enabled =
        this.screenState === 'playing' && this.controlSettings.mouseEnabled;
    }
  }

  public setUiOverlayOpen(open: boolean): void {
    this.setControlsActive(!open);
  }

  private syncMouseButtonsFromMask(
    eventButtons: number,
    isPointerLocked: boolean,
  ): void {
    if (!this.isLeftMouseDown && !this.isRightMouseDown && !this.panDragActive) {
      return;
    }
    _mouseButtonsScratch.isLeftMouseDown = this.isLeftMouseDown;
    _mouseButtonsScratch.isRightMouseDown = this.isRightMouseDown;
    _mouseButtonsScratch.lmbDragExceeded = this.lmbDragExceeded;
    _mouseButtonsScratch.rmbDragExceeded = this.rmbDragExceeded;
    _mouseButtonsScratch.panDragActive = this.panDragActive;
    syncMouseButtonMask(_mouseButtonsScratch, eventButtons, isPointerLocked);
    this.isLeftMouseDown = _mouseButtonsScratch.isLeftMouseDown;
    this.isRightMouseDown = _mouseButtonsScratch.isRightMouseDown;
    this.lmbDragExceeded = _mouseButtonsScratch.lmbDragExceeded;
    this.rmbDragExceeded = _mouseButtonsScratch.rmbDragExceeded;
    this.panDragActive = _mouseButtonsScratch.panDragActive;
  }

  private handleWindowButtonsSync = (e: PointerEvent): void => {
    this.syncMouseButtonsFromMask(
      e.buttons,
      document.pointerLockElement === this.renderer?.domElement,
    );
  };

  private normalizeMoveCode(e: KeyboardEvent): string {
    if (e.code) return e.code;
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'ц') return 'KeyW';
    if (k === 's' || k === 'ы') return 'KeyS';
    if (k === 'a' || k === 'ф') return 'KeyA';
    if (k === 'd' || k === 'в') return 'KeyD';
    if (k === 'c' || k === 'с') return 'KeyC';
    if (k === 'e' || k === 'у') return 'KeyE';
    return e.key;
  }

  private isMovementKey(code: string): boolean {
    const kb = this.controlSettings.keyBindings;
    if (
      code === kb.forward ||
      code === kb.backward ||
      code === kb.turnLeft ||
      code === kb.turnRight ||
      code === kb.ascend ||
      code === kb.descend ||
      code === kb.dash
    ) {
      return true;
    }
    return (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ControlLeft'
    );
  }

  private isBoundMovementDown(action: GameAction, secondary?: string): boolean {
    const primary = this.controlSettings.keyBindings[action];
    if (this.keys.has(primary)) return true;
    if (!secondary) return false;
    if (!this.boundKeysSet.has(secondary) && this.keys.has(secondary)) {
      return true;
    }
    return false;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = this.normalizeMoveCode(e);
    if (
      e.metaKey ||
      e.key === 'Meta' ||
      code === 'MetaLeft' ||
      code === 'MetaRight'
    ) {
      this.clearTransientInputs();
      return;
    }
    if (typeof document.hasFocus === 'function' && document.hasFocus()) {
      this.windowHadFocus = true;
    }
    this.audio.unlock();
    const kb = this.controlSettings.keyBindings;

    if (code === kb.fullscreen && !e.repeat) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'SELECT') {
        e.preventDefault();
        this.clearTransientInputs();
        this.onToggleFullscreen?.();
        return;
      }
    }

    if (this.screenState === 'title') {
      if (code === 'Enter' || code === 'Space') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'BUTTON') {
          return;
        }
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (code === kb.stopFish) {
      if (this.screenState === 'playing') {
        e.preventDefault();
        if (this.currentTarget !== null) {
          this.setTarget(null);
          return;
        }
        if (
          this.swimTarget !== null ||
          this.playerVel.lengthSq() > 0.005 ||
          this.isLeftMouseDown ||
          this.isRightMouseDown ||
          this.hasActiveMovementKey()
        ) {
          this.stopFish(true);
          return;
        }
        if (kb.stopFish === 'Escape' || kb.stopFish === kb.pause) {
          this.pauseGame();
          return;
        }
        return;
      } else if (
        this.screenState === 'paused' &&
        (kb.stopFish === 'Escape' || kb.stopFish === kb.pause)
      ) {
        e.preventDefault();
        this.resumeGame();
        return;
      }
    }

    if (code === kb.pause) {
      if (this.screenState === 'playing') {
        e.preventDefault();
        this.pauseGame();
        return;
      } else if (this.screenState === 'paused') {
        e.preventDefault();
        this.resumeGame();
        return;
      }
    }

    if (code === kb.mute && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (this.screenState !== 'playing' || !this.controlsActive) return;

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (code === kb.restart && !e.repeat) {
      this.restartChapter();
      return;
    }

    if (code === kb.call && !e.repeat) {
      if (this.callHoldTimerId) window.clearTimeout(this.callHoldTimerId);
      this.callHoldTriggeredWheel = false;
      this.callHoldTimerId = window.setTimeout(() => {
        this.callHoldTimerId = 0;
        if (this.screenState === 'playing' && this.controlsActive) {
          this.callHoldTriggeredWheel = true;
          this.setVoiceWheelOpen(true);
        }
      }, VOICE_WHEEL_HOLD_MS);
      return;
    }

    if (!e.repeat && code === 'KeyQ' && kb.call !== 'KeyQ') {
      this.cycleActiveSongVoice(1);
      return;
    }

    if (!e.repeat && (code === 'Digit1' || code === 'Digit2' || code === 'Digit3')) {
      const targetVoice: SongVoiceId =
        code === 'Digit1' ? 'whisper' : code === 'Digit2' ? 'resonance' : 'cry';
      this.setActiveSongVoice(targetVoice);
      return;
    }

    if (code === kb.dash && !e.repeat) {
      this.triggerDash();
      return;
    }

    if (this.isMovementKey(code)) {
      if (!this.controlSettings.keyboardEnabled) return;
      e.preventDefault();
      const activeEl = document.activeElement;
      if (
        activeEl instanceof HTMLButtonElement ||
        (activeEl instanceof HTMLInputElement && activeEl.type === 'range')
      ) {
        activeEl.blur();
      }
      if (this.swimTarget !== null) {
        this.clearSwimTarget();
      }
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = this.normalizeMoveCode(e);
    if (e.key === 'Meta' || code === 'MetaLeft' || code === 'MetaRight') {
      this.keys.clear();
      this.cancelCallHoldTimer();
      return;
    }
    const kb = this.controlSettings.keyBindings;
    if (code === kb.call) {
      const wasWheelOpen = this.callHoldTriggeredWheel || this.voiceWheelOpen;
      this.cancelCallHoldTimer();
      if (wasWheelOpen) {
        this.setVoiceWheelOpen(false);
      } else if (this.screenState === 'playing' && this.controlsActive) {
        this.triggerCall();
      }
    }
    this.keys.delete(code);
  };

  private handleVoiceWheel = (e: WheelEvent): void => {
    if (this.screenState !== 'playing' || !this.controlsActive) return;
    if (!e.shiftKey && !this.voiceWheelOpen) return;
    if (Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    this.cycleActiveSongVoice(e.deltaY > 0 ? 1 : -1);
  };

  private cancelCallHoldTimer(): void {
    if (this.callHoldTimerId) {
      window.clearTimeout(this.callHoldTimerId);
      this.callHoldTimerId = 0;
    }
    this.callHoldTriggeredWheel = false;
  }

  private hasActiveMovementKey(): boolean {
    if (!this.controlSettings.keyboardEnabled) return false;
    return (
      this.isBoundMovementDown('forward', 'ArrowUp') ||
      this.isBoundMovementDown('backward', 'ArrowDown') ||
      this.isBoundMovementDown('turnLeft', 'ArrowLeft') ||
      this.isBoundMovementDown('turnRight', 'ArrowRight') ||
      this.isBoundMovementDown('ascend') ||
      this.isBoundMovementDown('descend') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ControlLeft')
    );
  }

  private clearTransientInputs(): void {
    this.keys.clear();
    this.externalBridgeKeys = {};
    this.hasLastPointer = false;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.isLeftMouseDown = false;
    this.isRightMouseDown = false;
    this.lmbDragExceeded = false;
    this.rmbDragExceeded = false;
    this.pendingOrbitLeft = false;
    this.pendingOrbitRight = false;
    this.panDragActive = false;
    this.virtualStickX = 0;
    this.virtualStickY = 0;
    this.virtualAscend = false;
    this.virtualDescend = false;
    this.bufferedCallTimer = 0;
    this.bufferedDashTimer = 0;
    this.cancelCallHoldTimer();
    this.voiceWheelOpen = false;
  }

  private handleBlur = (): void => {
    this.windowHadFocus = false;
    this.clearTransientInputs();
  };

  private handleWindowFocus = (): void => {
    this.windowHadFocus = true;
  };

  private handleDocumentFocusOut = (e: FocusEvent): void => {
    if (!e.relatedTarget) {
      this.clearTransientInputs();
    }
  };

  private handleDocumentMouseLeave = (e: MouseEvent): void => {
    if (e.buttons === 0) {
      this.isLeftMouseDown = false;
      this.isRightMouseDown = false;
      this.lmbDragExceeded = false;
      this.rmbDragExceeded = false;
      this.panDragActive = false;
      this.hasLastPointer = false;
    }
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.windowHadFocus = false;
      this.clearTransientInputs();
    } else {
      this.lastTimeMs = performance.now();
    }
  };

  private handleLostPointerCapture = (e: PointerEvent): void => {
    this.syncMouseButtonsFromMask(
      e.buttons,
      document.pointerLockElement === this.renderer?.domElement,
    );
  };

  private handlePointerCancel = (): void => {
    this.isLeftMouseDown = false;
    this.isRightMouseDown = false;
    this.lmbDragExceeded = false;
    this.rmbDragExceeded = false;
    this.panDragActive = false;
    this.hasLastPointer = false;
  };

  private handlePointerLockChange = (): void => {
    if (document.pointerLockElement !== this.renderer.domElement) {
      this.clearTransientInputs();
    }
  };

  private handleFullscreenChange = (): void => {
    this.clearTransientInputs();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    // Block browser context menu cleanly without breaking active RMB camera/steer drag
    if (this.screenState === 'playing' && this.controlsActive) {
      const target = e.target as Node | null;
      const onCanvas = target === this.renderer?.domElement;
      const recentRmb = performance.now() - this.lastRmbActivityMs < 500;
      if (onCanvas || this.isRightMouseDown || this.isLeftMouseDown || recentRmb) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  };

  private setRaycasterFromScreenPoint(clientX: number, clientY: number): boolean {
    if (document.pointerLockElement === this.renderer.domElement) {
      this.pointerNdc.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
    }
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    return true;
  }

  private setAutopilotDestination(
    x: number,
    y: number,
    z: number,
    toastMessage = t(this.gameSettings.language, 'toastAutopilot'),
  ): void {
    const safeX = Math.max(-14.6, Math.min(14.6, x));
    const lockedGateZ =
      this.activeSceneChapter === 2 && !this.pelicanGateOpen
        ? CHAPTER_2_PELICAN_GATE_Z
        : this.activeSceneChapter === 3 && !this.ch3DebrisOpen
          ? CHAPTER_3_DEBRIS_GATE_Z
          : this.activeSceneChapter === 4 && !this.ch4GateOpen
            ? CHAPTER_4_CHARYBDIS_GATE_Z
            : this.activeSceneChapter === 5 && !this.ch5GateOpen
              ? CHAPTER_5_GATE_Z
              : this.activeSceneChapter === 7 && !this.ch7WhaleFreed
                ? CHAPTER_7_WHALE_GATE_Z
                : this.activeSceneChapter === 8 && !this.ch8ShortcutOpen
                  ? CHAPTER_8_SHORTCUT_GATE_Z
                  : this.activeSceneChapter === 9 && !this.ch9BulkheadOpen
                    ? CHAPTER_9_BULKHEAD_Z
                    : this.activeSceneChapter === 11 && !this.ch11GateOpen
                      ? CHAPTER_11_BATHYSCAPHE_GATE_Z
                      : this.activeSceneChapter === 12 && !this.ch12GateOpen
                        ? CHAPTER_12_RIFT_GATE_Z
                        : this.activeSceneChapter === 13 && !this.ch13DuetDone
                          ? CHAPTER_13_SCHOOL_GATE_Z
                          : this.activeSceneChapter === 14 && !this.ch14BeaconLit
                            ? CHAPTER_14_LIGHTHOUSE_GATE_Z
                            : null;
    const minSafeZ = lockedGateZ !== null ? lockedGateZ + 1.8 : -91.0;
    const safeZ = Math.max(minSafeZ, Math.min(13.0, z));
    const floorY = getChapterFloorHeight(this.activeSceneChapter, safeX, safeZ);
    const clamped = clampPlayerPositionForChapter(this.activeSceneChapter, {
      x: safeX,
      y: Math.min(9.8, Math.max(y, floorY + 1.25)),
      z: safeZ,
    });
    this.swimTargetBuf.set(clamped.x, clamped.y, clamped.z);
    this.swimTarget = this.swimTargetBuf;
    this.autopilotBestDistSq = Infinity;
    this.autopilotStallSec = 0;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.lmbDragExceeded = false;
    this.rmbDragExceeded = false;
    this.targetBeaconGroup.position.copy(this.swimTargetBuf);
    this.targetBeaconGroup.visible = true;
    this.showToast(toastMessage);
    this.emitHUD(true);
  }

  private moveToScreenPoint(clientX: number, clientY: number): void {
    if (!this.setRaycasterFromScreenPoint(clientX, clientY)) return;
    const hits = this.raycaster.intersectObjects(this.clickTargetMeshes, true);
    // Ignore foreground terrain hits between the camera and Mama Fish so clicks never snap behind her
    const camToPlayerDist = this.camera.position.distanceTo(this.playerPos);
    const minHitDist = Math.max(2.2, camToPlayerDist - 0.35);
    let validHit: THREE.Intersection | undefined;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance >= minHitDist && h.distance <= 58) {
        validHit = h;
        break;
      }
    }

    if (validHit) {
      _vec3.copy(validHit.point);
      const floorY = getChapterFloorHeight(
        this.activeSceneChapter,
        _vec3.x,
        _vec3.z,
      );
      _vec3.y = Math.max(_vec3.y + 0.9, floorY + 1.15);
    } else {
      // Intersect horizontal swim plane at player height so double-clicks near open water stay predictable
      _swimPlane.constant = -this.playerPos.y;
      const hitPlane = this.raycaster.ray.intersectPlane(_swimPlane, _planeHit);
      if (hitPlane && _planeHit.distanceToSquared(this.camera.position) < 62 * 62) {
        _vec3.copy(_planeHit);
        const distFromPlayer = _vec3.distanceTo(this.playerPos);
        if (distFromPlayer > 26) {
          _vec3.sub(this.playerPos).setLength(26).add(this.playerPos);
        }
      } else {
        _vec3
          .copy(this.playerPos)
          .addScaledVector(this.raycaster.ray.direction, 14);
      }
      const floorY = getChapterFloorHeight(
        this.activeSceneChapter,
        _vec3.x,
        _vec3.z,
      );
      _vec3.y = Math.max(_vec3.y, floorY + 1.15);
    }
    if (_vec3.distanceTo(this.playerPos) < 1.5) {
      _vec3
        .copy(this.playerPos)
        .addScaledVector(this.raycaster.ray.direction, 4.0);
    }
    this.setAutopilotDestination(_vec3.x, _vec3.y, _vec3.z);
  }

  private isObjectTreeVisible(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  private findInteractableMeta(obj: THREE.Object3D): {
    root: THREE.Object3D;
    meta: InteractableMeta;
  } | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur.userData?.interactable) {
        return { root: cur, meta: cur.userData.interactable as InteractableMeta };
      }
      cur = cur.parent;
    }
    return null;
  }

  private persistCampaignSnapshot(): void {
    const saved = saveCampaignProgress(
      this.campaign,
      this.savedHighestChapter as ChapterId,
    );
    this.savedHighestChapter = saved.highestChapter;
    this.savedPearls = saved.pearls;
  }

  private completeBorisQuestAndOpenGate(): void {
    this.borisMugCarried = false;
    this.pelicanGateOpen = true;
    const wasDone = this.campaign.quests.borisMug;
    this.campaign = completeBorisMugQuest(this.campaign);
    this.audio.playGateOpen();
    triggerHitStop(this.combatFeel, 52, 0.09);
    addCameraTrauma(this.combatFeel, 0.35);
    this.persistCampaignSnapshot();

    const borisIdx = this.npcs.findIndex((n) => n.id === 'boris');
    if (borisIdx !== -1) {
      const boris = this.npcs[borisIdx];
      this.npcs[borisIdx] = {
        ...boris,
        revealed: true,
        talkTimer: 6.0,
        activeText: boris.panicLines ?? boris.lines,
      };
    }

    const lang = this.gameSettings.language;
    this.showToast(
      wasDone
        ? t(lang, 'toastBorisGateOpened')
        : t(lang, 'toastBorisQuestComplete'),
    );
    this.grantAllyQuest('boris_battery');
    this.emitHUD(true);
  }

  private completeCrabQuestAndClearDebris(fromCrabsTurnIn: boolean): void {
    const wasDone = this.campaign.quests.crabDebris;
    this.ch3DebrisOpen = true;
    this.audio.playGateOpen();

    if (fromCrabsTurnIn && !wasDone) {
      this.campaign = completeCrabDebrisQuest(this.campaign);
      this.campaign = {
        ...this.campaign,
        pearls: this.campaign.pearls + 2,
      };
      this.persistCampaignSnapshot();
    } else if (!wasDone && this.collectedScrapIds.length >= CHAPTER_3_SCRAPS.length) {
      this.campaign = completeCrabDebrisQuest(this.campaign);
      this.persistCampaignSnapshot();
    }

    const crabIdx = this.npcs.findIndex((n) => n.id === 'hermit_crabs');
    if (crabIdx !== -1) {
      const crabs = this.npcs[crabIdx];
      this.npcs[crabIdx] = {
        ...crabs,
        revealed: true,
        talkTimer: 6.0,
        activeText: crabs.panicLines ?? crabs.lines,
      };
    }

    const lang = this.gameSettings.language;
    this.showToast(
      fromCrabsTurnIn && !wasDone
        ? t(lang, 'toastCrabQuestCompleteBonus')
        : t(lang, 'toastCrabDebrisCleared'),
    );
    this.grantAllyQuest('hermit_resonator');
    this.emitHUD(true);
  }

  private completeWhaleQuestAndOpenGate(fromCrabsTurnIn: boolean): void {
    const wasDone = this.campaign.quests.whaleContainer;
    this.ch4GateOpen = true;
    this.whaleContainerCarried = false;
    this.audio.playGateOpen();

    if (fromCrabsTurnIn && !wasDone) {
      this.campaign = completeWhaleContainerQuest(this.campaign);
      this.campaign = {
        ...this.campaign,
        pearls: this.campaign.pearls + 2,
      };
      this.persistCampaignSnapshot();
    } else if (!wasDone) {
      this.campaign = completeWhaleContainerQuest(this.campaign);
      this.persistCampaignSnapshot();
    }

    const criticIdx = this.npcs.findIndex((n) => n.id === 'critic_crabs');
    if (criticIdx !== -1) {
      const critics = this.npcs[criticIdx];
      this.npcs[criticIdx] = {
        ...critics,
        revealed: true,
        talkTimer: 6.0,
        activeText: critics.panicLines ?? critics.lines,
      };
    }

    const lang = this.gameSettings.language;
    this.showToast(
      fromCrabsTurnIn && !wasDone
        ? t(lang, 'toastCriticQuestCompleteBonus')
        : t(lang, 'toastCharybdisOpened'),
    );
    this.emitHUD(true);
  }

  private completeQueenQuestAndOpenGate(fromQueenTurnIn: boolean): void {
    const wasDone = !!this.campaign.quests.queenEscort;
    this.ch5GateOpen = true;
    this.ch5LureCarried = false;
    this.queenEscortReady = true;
    if (this.ch5LureMesh) {
      this.ch5LureMesh.visible = false;
    }
    this.audio.playGateOpen();

    if (fromQueenTurnIn && !wasDone) {
      this.campaign = completeQueenEscortQuest(this.campaign);
      this.campaign = {
        ...this.campaign,
        pearls: this.campaign.pearls + 2,
      };
      this.persistCampaignSnapshot();
    } else if (!wasDone) {
      this.campaign = completeQueenEscortQuest(this.campaign);
      this.persistCampaignSnapshot();
    }

    const queenIdx = this.npcs.findIndex((n) => n.id === 'queen_angler');
    if (queenIdx !== -1) {
      const queen = this.npcs[queenIdx];
      this.npcs[queenIdx] = {
        ...queen,
        revealed: true,
        talkTimer: 6.0,
        activeText: queen.panicLines ?? queen.lines,
      };
    }

    const lang = this.gameSettings.language;
    this.showToast(
      fromQueenTurnIn && !wasDone
        ? t(lang, 'toastQueenEscortStart')
        : t(lang, 'toastCh5GateOpened'),
    );
    this.grantAllyQuest('queen_pact');
    this.emitHUD(true);
  }

  private reclaimEggAtAltar(): void {
    if (this.ch6EggReclaimed) return;
    this.ch6EggReclaimed = true;
    this.campaign = triggerEggPickupAscent(this.campaign);
    this.eggMesh.visible = false;
    this.carriedEggRig.visible = true;
    this.spawnBubbleBurst(this.eggMesh.position, 22, 1.35);
    this.audio.playLullabyMotif();
    this.persistCampaignSnapshot();

    const queenIdx = this.npcs.findIndex((n) => n.id === 'queen_angler');
    if (queenIdx !== -1) {
      const queen = this.npcs[queenIdx];
      this.npcs[queenIdx] = {
        ...queen,
        revealed: true,
        talkTimer: 6.5,
        activeText: queen.panicLines ?? queen.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastEggReclaimed'));
    this.emitHUD(true);
  }

  private completeWhaleRescueAndOpenGate(): void {
    const wasDone = !!this.campaign.quests.whaleRescued;
    this.ch7WhaleFreed = true;
    if (this.youngWhaleRig) {
      this.youngWhaleRig.cableGroup.visible = false;
    }
    this.squid.stunTimer = Math.max(this.squid.stunTimer, 4.0);
    this.audio.playWhaleSong();
    this.audio.playGateOpen();
    triggerHitStop(this.combatFeel, 68, 0.06);
    addCameraTrauma(this.combatFeel, 0.55);

    if (!wasDone) {
      this.campaign = completeWhaleRescueQuest(this.campaign);
      this.campaign = {
        ...this.campaign,
        pearls: this.campaign.pearls + 2,
      };
      this.persistCampaignSnapshot();
    }

    const whaleIdx = this.npcs.findIndex((n) => n.id === 'young_whale');
    if (whaleIdx !== -1) {
      const whale = this.npcs[whaleIdx];
      this.npcs[whaleIdx] = {
        ...whale,
        revealed: true,
        talkTimer: 6.5,
        activeText: whale.panicLines ?? whale.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastWhaleRescued'));
    this.grantAllyQuest('whale_current');
    this.emitHUD(true);
  }

  private completeBorisShortcutAndOpenGate(): void {
    const wasDone = !!this.campaign.quests.borisShortcut;
    this.ch8ShortcutOpen = true;
    this.audio.playGateOpen();

    if (!wasDone) {
      this.campaign = completeBorisShortcutQuest(this.campaign);
      this.persistCampaignSnapshot();
    }

    const borisIdx = this.npcs.findIndex((n) => n.id === 'boris');
    if (borisIdx !== -1) {
      const boris = this.npcs[borisIdx];
      this.npcs[borisIdx] = {
        ...boris,
        revealed: true,
        talkTimer: 6.0,
        activeText: boris.panicLines ?? boris.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastBorisShortcutOpen'));
    this.grantAllyQuest('boris_battery');
    this.emitHUD(true);
  }

  private completeKeshaAlertAndOpenGate(fromBlast: boolean): void {
    const wasDone = !!this.campaign.quests.keshaAlert;
    this.ch9BulkheadOpen = true;
    this.audio.playGateOpen();
    if (fromBlast) {
      triggerHitStop(this.combatFeel, 72, 0.06);
      addCameraTrauma(this.combatFeel, 0.6);
    } else {
      addCameraTrauma(this.combatFeel, 0.32);
    }

    if (!wasDone) {
      this.campaign = completeKeshaAlertQuest(this.campaign);
      this.persistCampaignSnapshot();
    }

    const keshaIdx = this.npcs.findIndex((n) => n.id === 'kesha');
    if (keshaIdx !== -1) {
      const kesha = this.npcs[keshaIdx];
      this.npcs[keshaIdx] = {
        ...kesha,
        revealed: true,
        talkTimer: 6.0,
        activeText: kesha.panicLines ?? kesha.lines,
      };
    }

    const lang = this.gameSettings.language;
    this.showToast(
      fromBlast ? t(lang, 'toastKeshaStunBlast') : t(lang, 'toastCh9GateOpened'),
    );
    this.emitHUD(true);
  }

  private getCachedAllyBoons(): StoryExpansionBoons {
    const allies = this.campaign.allyQuests ?? [];
    if (this.cachedAllyBoonRef !== allies) {
      this.cachedAllyBoonRef = allies;
      computeStoryExpansionBoons(allies, this.cachedAllyBoons);
    }
    return this.cachedAllyBoons;
  }

  private grantAllyQuest(questId: AllyQuestId): void {
    const res = completeAllyQuest(this.campaign, questId);
    if (!res.isNew) return;
    this.campaign = res.state;
    this.persistCampaignSnapshot();
    this.audio.playPearlPickup();
    const meta = findAllyQuestMeta(questId);
    if (meta) {
      const info = getAllyQuestText(meta, this.gameSettings.language);
      this.showToast(
        t(this.gameSettings.language, 'toastAllyQuestComplete', {
          title: info.title,
          perk: info.perk,
        }),
      );
    }
    this.emitHUD(true);
  }

  private checkSecretTempleUnlock(toastOnUnlock = true): void {
    const unlocked = isSecretTempleUnlockedValues(
      this.awakenedShrineSet.size,
      this.campaign.collectedRelicIds.length,
      this.savedHighestChapter,
      this.campaign.secretTempleUnlocked,
    );
    if (unlocked && !this.campaign.secretTempleUnlocked) {
      this.campaign = { ...this.campaign, secretTempleUnlocked: true };
      this.persistCampaignSnapshot();
      if (toastOnUnlock) {
        this.showToast(t(this.gameSettings.language, 'toastSecretTempleUnlocked'));
      }
      this.emitHUD(true);
    }
  }

  private completeBathyscapheAndOpenGate(): void {
    if (this.ch11GateOpen) return;
    this.ch11GateOpen = true;
    this.campaign = {
      ...this.campaign,
      quests: {
        ...this.campaign.quests,
        bathyscapheOpen: true,
      },
    };
    this.audio.playGateOpen();
    triggerHitStop(this.combatFeel, 55, 0.08);
    addCameraTrauma(this.combatFeel, 0.35);
    this.persistCampaignSnapshot();

    const borisIdx = this.npcs.findIndex((n) => n.id === 'boris');
    if (borisIdx !== -1) {
      const boris = this.npcs[borisIdx];
      this.npcs[borisIdx] = {
        ...boris,
        revealed: true,
        talkTimer: 6.0,
        activeText: boris.panicLines ?? boris.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastCh11BathyscapheOpen'));
    this.grantAllyQuest('boris_battery');
    this.emitHUD(true);
  }

  private completeCh12RiftAndOpenGate(): void {
    if (this.ch12GateOpen) return;
    this.ch12GateOpen = true;
    this.campaign = {
      ...this.campaign,
      quests: {
        ...this.campaign.quests,
        riftGateOpen: true,
      },
    };
    this.audio.playWhaleSong();
    this.audio.playGateOpen();
    triggerHitStop(this.combatFeel, 58, 0.08);
    addCameraTrauma(this.combatFeel, 0.42);
    this.persistCampaignSnapshot();

    const whaleIdx = this.npcs.findIndex((n) => n.id === 'young_whale');
    if (whaleIdx !== -1) {
      const whale = this.npcs[whaleIdx];
      this.npcs[whaleIdx] = {
        ...whale,
        revealed: true,
        talkTimer: 6.0,
        activeText: whale.panicLines ?? whale.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastCh12GateOpen'));
    this.grantAllyQuest('whale_current');
    this.emitHUD(true);
  }

  private completeCh13TideSchoolLesson(kind: 'kelp' | 'slipstream' | 'duet'): void {
    const lang = this.gameSettings.language;
    if (kind === 'kelp') {
      if (this.ch13KelpDone) return;
      this.ch13KelpDone = true;
      this.audio.playPearlPickup();
      this.showToast(t(lang, 'toastCh13LessonKelp'));
    } else if (kind === 'slipstream') {
      if (this.ch13SlipDone) return;
      this.ch13SlipDone = true;
      this.audio.playPearlPickup();
      this.showToast(t(lang, 'toastCh13LessonSlipstream'));
    } else {
      if (this.ch13DuetDone) return;
      this.ch13DuetDone = true;
      this.audio.playGateOpen();
      this.audio.playHatchlingCelebration();
      triggerHitStop(this.combatFeel, 64, 0.07);
      addCameraTrauma(this.combatFeel, 0.36);
      const mildredIdx = this.npcs.findIndex((n) => n.id === 'mildred');
      if (mildredIdx !== -1) {
        const m = this.npcs[mildredIdx];
        this.npcs[mildredIdx] = {
          ...m,
          revealed: true,
          talkTimer: 6.5,
          activeText: m.panicLines ?? m.lines,
        };
      }
      this.showToast(t(lang, 'toastCh13LessonDuet'));
    }
    this.ch13LessonsCount =
      (this.ch13KelpDone ? 1 : 0) +
      (this.ch13SlipDone ? 1 : 0) +
      (this.ch13DuetDone ? 1 : 0);
    this.campaign = setTideSchoolLessons(this.campaign, this.ch13LessonsCount);
    this.persistCampaignSnapshot();
    this.emitHUD(true);
  }

  private completeCh14LighthouseAndOpenGate(): void {
    if (this.ch14BeaconLit) return;
    this.ch14BeaconLit = true;
    this.campaign = {
      ...this.campaign,
      quests: {
        ...this.campaign.quests,
        lighthouseLit: true,
      },
    };
    this.audio.playGateOpen();
    this.audio.playLullabyMotif();
    triggerHitStop(this.combatFeel, 66, 0.07);
    addCameraTrauma(this.combatFeel, 0.48);
    this.persistCampaignSnapshot();

    const keshaIdx = this.npcs.findIndex((n) => n.id === 'kesha');
    if (keshaIdx !== -1) {
      const k = this.npcs[keshaIdx];
      this.npcs[keshaIdx] = {
        ...k,
        revealed: true,
        talkTimer: 6.5,
        activeText: k.panicLines ?? k.lines,
      };
    }

    this.showToast(t(this.gameSettings.language, 'toastCh14BeaconLit'));
    this.emitHUD(true);
  }

  private openTempleEndingChoice(): void {
    if (this.endingChoiceOpen) return;
    this.endingChoiceOpen = true;
    this.clearTransientInputs();
    this.clearSwimTarget();
    stopSwimMotion(this.swimState);
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHUD(true);
  }

  public chooseEnding(ending: EndingId): void {
    this.endingChoiceOpen = false;
    this.campaign = recordChosenEnding(this.campaign, ending);
    this.persistCampaignSnapshot();
    this.audio.playHatchlingCelebration();
    const lang = this.gameSettings.language;
    this.showToast(
      t(lang, ending === 'harmony' ? 'toastEndingHarmony' : 'toastEndingBeacon'),
    );
    this.completeCurrentChapter('Temple Finale Complete');
  }

  public enterSecretTemple(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    window.focus();
    this.suspendedBattle = null;
    this.executeStartGameNow(true, 15, false);
  }

  private interactAtScreenPoint(clientX: number, clientY: number): void {
    if (!this.setRaycasterFromScreenPoint(clientX, clientY)) return;
    const lang = this.gameSettings.language;

    const hits = this.raycaster.intersectObjects(this.interactiveObjects, true);
    let picked: { root: THREE.Object3D; meta: InteractableMeta; dist: number } | null =
      null;

    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance < 1.5 || h.distance > 65) continue;
      if (!this.isObjectTreeVisible(h.object)) continue;
      const found = this.findInteractableMeta(h.object);
      if (found) {
        picked = { ...found, dist: h.distance };
        break;
      }
    }

    if (!picked) {
      let bestRayDist = 2.4;
      for (let i = 0; i < this.interactiveObjects.length; i++) {
        const obj = this.interactiveObjects[i];
        if (!this.isObjectTreeVisible(obj)) continue;
        const meta = obj.userData?.interactable as InteractableMeta | undefined;
        if (!meta || meta.type === 'net') continue;
        obj.getWorldPosition(_vec3);
        const camDist = _vec3.distanceTo(this.camera.position);
        if (camDist < 2 || camDist > 52) continue;
        const perpDist = this.raycaster.ray.distanceToPoint(_vec3);
        if (perpDist < bestRayDist) {
          bestRayDist = perpDist;
          picked = { root: obj, meta, dist: camDist };
        }
      }
    }

    if (!picked) {
      this.showToast(t(lang, 'toastRightClickHint'));
      this.emitHUD(true);
      return;
    }

    const { root, meta } = picked;

    const boons = this.getCachedRelicBoons();
    const allyBoons = this.getCachedAllyBoons();

    if (meta.type === 'pearl' && meta.id) {
      if (this.collectedPearlSet.has(meta.id)) return;
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 8.5 * boons.pickupRadiusMult * allyBoons.pearlPickupMult) {
        this.campaign = collectPearl(this.campaign, meta.id);
        this.collectedPearlSet.add(meta.id);
        root.visible = false;
        this.audio.playPearlPickup();
        this.persistCampaignSnapshot();
        this.showToast(t(lang, 'toastPearlCollected', { pearls: this.campaign.pearls }));
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.35,
          _vec3.z,
          t(lang, 'toastGoingToPearl'),
        );
      }
      return;
    }

    if (meta.type === 'lore_relic' && meta.id) {
      if (this.collectedRelicSet.has(meta.id)) return;
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 9.0 * boons.pickupRadiusMult * allyBoons.pearlPickupMult) {
        const res = collectLoreRelic(this.campaign, meta.id);
        this.campaign = res.state;
        this.collectedRelicSet.add(meta.id);
        root.visible = false;
        this.spawnBubbleBurst(_vec3, 14, 1.25);
        this.audio.playPearlPickup();
        this.persistCampaignSnapshot();
        this.checkSecretTempleUnlock(true);
        const relic = CHAPTER_LORE_RELICS[this.activeSceneChapter];
        const relicTitle = relic ? getLoreRelicText(relic, lang).title : meta.label;
        this.showToast(
          t(lang, 'toastLoreRelicCollected', { title: relicTitle }),
        );
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.35,
          _vec3.z,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'abyssal_shrine' && meta.id) {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (this.awakenedShrineSet.has(meta.id)) {
        const shrine = CHAPTER_ABYSSAL_SHRINES[this.activeSceneChapter];
        if (shrine) {
          const text = getAbyssalShrineText(shrine, lang);
          this.showToast(`«${text.verse}»`);
        }
        return;
      }
      if (playerDist <= 5.2) {
        this.awakenChapterAbyssalShrine(false);
      } else if (playerDist <= 9.5) {
        this.showToast(t(lang, 'toastShrineHint'));
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.4,
          _vec3.z,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch1_anomaly_stone') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 9.0) {
        this.investigateCh1AnomalyStone(false);
      } else {
        this.setAutopilotDestination(
          _vec3.x + 1.5,
          _vec3.y + 1.8,
          _vec3.z + 2.5,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'mug') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 8.5 * boons.pickupRadiusMult) {
        this.borisMugCarried = true;
        root.visible = false;
        this.audio.playPearlPickup();
        this.showToast(t(lang, 'toastMugFound'));
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.35,
          _vec3.z,
          t(lang, 'toastGoingToMug'),
        );
      }
      return;
    }

    if (meta.type === 'gate_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.pelicanGateOpen) {
          this.pelicanGateOpen = true;
          this.audio.playGateOpen();
          if (this.borisMugCarried && !this.campaign.quests.borisMug) {
            this.campaign = completeBorisMugQuest(this.campaign);
            this.borisMugCarried = false;
            this.persistCampaignSnapshot();
            this.showToast(t(lang, 'toastGateOpenedWithDash'));
          } else {
            this.showToast(t(lang, 'toastGateOpening'));
          }
          this.emitHUD(true);
        } else {
          this.showToast(t(lang, 'toastGateAlreadyOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastGoingToLever'),
        );
      }
      return;
    }

    if (meta.type === 'scrap' && meta.id) {
      if (this.collectedScrapSet.has(meta.id)) return;
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 8.5 * boons.pickupRadiusMult) {
        this.collectedScrapIds.push(meta.id);
        this.collectedScrapSet.add(meta.id);
        root.visible = false;
        this.audio.playPearlPickup();
        const count = this.collectedScrapIds.length;
        this.showToast(
          count >= CHAPTER_3_SCRAPS.length
            ? t(lang, 'toastScrapAllFound')
            : t(lang, 'toastScrapFound', { count, total: CHAPTER_3_SCRAPS.length }),
        );
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.35,
          _vec3.z,
          t(lang, 'toastGoingToScrap'),
        );
      }
      return;
    }

    if (meta.type === 'crane_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.ch3DebrisOpen) {
          this.completeCrabQuestAndClearDebris(false);
        } else {
          this.showToast(t(lang, 'toastGateAlreadyOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastGoingToLever'),
        );
      }
      return;
    }

    if (meta.type === 'whale_container') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 8.5) {
        this.whaleContainerCarried = true;
        root.visible = false;
        this.audio.playPearlPickup();
        this.showToast(t(lang, 'toastWhaleContainerFound'));
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.35,
          _vec3.z,
          t(lang, 'toastGoingToWhaleContainer'),
        );
      }
      return;
    }

    if (meta.type === 'charybdis_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.ch4GateOpen) {
          this.completeWhaleQuestAndOpenGate(false);
        } else {
          this.showToast(t(lang, 'toastGateAlreadyOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastGoingToLever'),
        );
      }
      return;
    }

    if (meta.type === 'lure_pearl') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 8.5) {
        this.ch5LureCarried = true;
        root.visible = false;
        this.audio.playPearlPickup();
        this.showToast(t(lang, 'toastCh5LureFound'));
        this.emitHUD(true);
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 0.4,
          _vec3.z,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch5_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.ch5GateOpen) {
          this.completeQueenQuestAndOpenGate(false);
        } else {
          this.showToast(t(lang, 'toastCh5GateOpened'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'egg_altar') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10.5) {
        this.reclaimEggAtAltar();
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.8,
          _vec3.z + 2.6,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'whale_valve' || meta.type === 'ch7_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10.5) {
        if (!this.ch7WhaleFreed) {
          this.completeWhaleRescueAndOpenGate();
        } else {
          this.showToast(t(lang, 'toastWhaleRescued'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch8_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.ch8ShortcutOpen) {
          this.completeBorisShortcutAndOpenGate();
        } else {
          this.showToast(t(lang, 'toastBorisShortcutOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch9_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10) {
        if (!this.ch9BulkheadOpen) {
          this.completeKeshaAlertAndOpenGate(false);
        } else {
          this.showToast(t(lang, 'toastCh9GateOpened'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch11_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10.5) {
        if (!this.ch11GateOpen) {
          this.completeBathyscapheAndOpenGate();
        } else {
          this.showToast(t(lang, 'toastCh11BathyscapheOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch12_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 10.5) {
        if (!this.ch12GateOpen) {
          this.completeCh12RiftAndOpenGate();
        } else {
          this.showToast(t(lang, 'toastCh12GateOpen'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch13_duet_crystal') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (this.ch13DuetDone) {
        this.showToast(t(lang, 'toastCh13LessonDuet'));
        this.emitHUD(true);
      } else if (playerDist <= 13) {
        if (this.ch13KelpDone && this.ch13SlipDone) {
          this.completeCh13TideSchoolLesson('duet');
        } else {
          this.showToast(t(lang, 'toastCh13NeedLessons'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          CHAPTER_13_DUET_POS.x,
          CHAPTER_13_DUET_POS.y,
          CHAPTER_13_DUET_POS.z,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'ch14_lever') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 11) {
        if (!this.ch14BeaconLit) {
          this.completeCh14LighthouseAndOpenGate();
        } else {
          this.showToast(t(lang, 'toastCh14BeaconLit'));
          this.emitHUD(true);
        }
      } else {
        this.setAutopilotDestination(
          _vec3.x,
          _vec3.y + 1.2,
          _vec3.z + 2.4,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'temple_altar') {
      root.getWorldPosition(_vec3);
      const playerDist = this.playerPos.distanceTo(_vec3);
      if (playerDist <= 12) {
        this.openTempleEndingChoice();
      } else {
        this.setAutopilotDestination(
          CHAPTER_15_TEMPLE_ALTAR_POS.x,
          CHAPTER_15_TEMPLE_ALTAR_POS.y,
          CHAPTER_15_TEMPLE_ALTAR_POS.z + 3.8,
          t(lang, 'toastNpcGoing', { name: meta.label }),
        );
      }
      return;
    }

    if (meta.type === 'npc' && meta.id) {
      const idx = this.npcs.findIndex((n) => n.id === meta.id);
      if (idx === -1) return;
      const npc = this.npcs[idx];
      const playerDist = Math.sqrt(distanceSq3(this.playerPos, npc.position));

      if (meta.id === 'panic_shrimps' && this.activeSceneChapter === 1) {
        const panicRes = triggerShrimpPanic(npc, this.simTimeSec);
        this.npcs[idx] = panicRes.npc;
        if (!this.campaign.npcsMet.includes(npc.id)) {
          this.campaign.npcsMet.push(npc.id);
        }
        if (panicRes.distractedPredator) {
          this.squid.distractedUntil = this.simTimeSec + 4.5;
          this.squid.distractTarget = { ...CHAPTER_1_SHELTERS[0] };
          this.showToast(t(lang, 'toastShrimpsDistract'));
        } else {
          this.showToast(t(lang, 'toastShrimpsHidden'));
        }
        this.emitHUD(true);
        return;
      }

      if (
        meta.id === 'boris' &&
        this.activeSceneChapter === 2 &&
        this.borisMugCarried &&
        playerDist <= 10
      ) {
        this.completeBorisQuestAndOpenGate();
        return;
      }

      if (
        meta.id === 'boris' &&
        this.activeSceneChapter === 8 &&
        playerDist <= 11 &&
        !this.ch8ShortcutOpen
      ) {
        this.completeBorisShortcutAndOpenGate();
        return;
      }

      if (
        meta.id === 'hermit_crabs' &&
        this.collectedScrapIds.length >= CHAPTER_3_SCRAPS.length &&
        playerDist <= 10 &&
        !this.ch3DebrisOpen
      ) {
        this.completeCrabQuestAndClearDebris(true);
        return;
      }

      if (
        meta.id === 'critic_crabs' &&
        this.activeSceneChapter === 4 &&
        this.whaleContainerCarried &&
        playerDist <= 10 &&
        !this.ch4GateOpen
      ) {
        this.completeWhaleQuestAndOpenGate(true);
        return;
      }

      if (
        meta.id === 'queen_angler' &&
        this.activeSceneChapter === 5 &&
        this.ch5LureCarried &&
        playerDist <= 11 &&
        !this.ch5GateOpen
      ) {
        this.completeQueenQuestAndOpenGate(true);
        return;
      }

      if (
        meta.id === 'young_whale' &&
        this.activeSceneChapter === 7 &&
        playerDist <= 11 &&
        !this.ch7WhaleFreed
      ) {
        this.completeWhaleRescueAndOpenGate();
        return;
      }

      this.npcs[idx] = {
        ...npc,
        revealed: true,
        talkTimer: 5.5,
        activeText: npc.lines,
      };
      if (!this.campaign.npcsMet.includes(npc.id)) {
        this.campaign.npcsMet.push(npc.id);
      }
      this.audio.playMildredBump();
      const locName = this.getLocalizedNpcName(npc.id, npc.name);
      if (playerDist > 14) {
        this.setAutopilotDestination(
          npc.position.x,
          npc.position.y,
          npc.position.z + 3.2,
          t(lang, 'toastNpcGoing', { name: locName }),
        );
      } else {
        this.showToast(t(lang, 'toastNpcHint', { name: locName }));
        this.emitHUD(true);
      }
      return;
    }

    if (meta.type === 'shelter') {
      if (isInsideCoralShelter(this.playerPos, this.activeShelters)) {
        this.showToast(t(lang, 'toastAlreadyHidden'));
        this.emitHUD(true);
        return;
      }
      const pos = meta.targetPos;
      if (pos) {
        const ch = this.activeSceneChapter;
        const shelterToastKey =
          ch === 4 || ch === 5 || ch === 7
            ? 'toastGoingToVertebraShelter'
            : ch === 3 || ch === 8
              ? 'toastGoingToKelpShelter'
              : ch === 2 || ch === 9
                ? 'toastGoingToCrate'
                : 'toastGoingToCoral';
        this.setAutopilotDestination(pos.x, pos.y, pos.z, t(lang, shelterToastKey));
      }
      return;
    }

    if (meta.type === 'egg') {
      if (this.activeSceneChapter === 6 && root === this.eggMesh && !this.ch6EggReclaimed) {
        root.getWorldPosition(_vec3);
        if (this.playerPos.distanceTo(_vec3) <= 10.5) {
          this.reclaimEggAtAltar();
        } else {
          this.setAutopilotDestination(
            _vec3.x,
            _vec3.y + 0.5,
            _vec3.z + 2.4,
            t(lang, 'toastNpcGoing', { name: t(lang, 'labelEggAltar') }),
          );
        }
        return;
      }

      this.triggerCall();
      if (meta.targetPos) {
        const d = Math.hypot(
          this.playerPos.x - meta.targetPos.x,
          this.playerPos.z - meta.targetPos.z,
        );
        if (d < 34) {
          const ch = this.activeSceneChapter;
          const portalToast =
            ch === 4
              ? t(lang, 'toastGoingToVentPortal')
              : ch === 3
                ? t(lang, 'toastGoingToGraveyardPortal')
                : ch === 2
                  ? t(lang, 'toastGoingToKelpPortal')
                  : ch === 1
                    ? t(lang, 'toastGoingToCrevicePortal')
                    : t(lang, 'toastNpcGoing', { name: meta.label });
          this.setAutopilotDestination(
            meta.targetPos.x,
            meta.targetPos.y,
            meta.targetPos.z,
            portalToast,
          );
          return;
        }
      }
      this.showToast(t(lang, 'toastEggCallsBelow'));
      this.emitHUD(true);
      return;
    }

    if (meta.type === 'net') {
      this.showToast(t(lang, 'toastNetHint'));
      this.emitHUD(true);
    }
  }

  private resolveTargetLabel(target: THREE.Object3D | null): string | null {
    if (!target) return null;
    if (target === this.squidRig?.group) {
      return t(this.gameSettings.language, 'npcSquidName');
    }
    const meta = this.findInteractableMeta(target);
    return meta?.meta.label ?? null;
  }

  private pickTargetAtScreenPoint(clientX: number, clientY: number): THREE.Object3D | null {
    if (!this.setRaycasterFromScreenPoint(clientX, clientY)) return null;
    const candidates = _pickCandidatesScratch;
    candidates.length = 0;
    if (this.squidRig?.group && this.isObjectTreeVisible(this.squidRig.group)) {
      candidates.push(this.squidRig.group);
    }
    for (let i = 0; i < this.interactiveObjects.length; i++) {
      const obj = this.interactiveObjects[i];
      if (!this.isObjectTreeVisible(obj)) continue;
      const meta = obj.userData?.interactable as InteractableMeta | undefined;
      if (!meta || meta.type !== 'npc') continue;
      candidates.push(obj);
    }
    if (candidates.length === 0) return null;
    const hits = this.raycaster.intersectObjects(candidates, true);
    candidates.length = 0;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance < 1.2 || h.distance > 70) continue;
      if (!this.isObjectTreeVisible(h.object)) continue;
      if (this.squidRig?.group) {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (cur === this.squidRig.group) return this.squidRig.group;
          cur = cur.parent;
        }
      }
      const found = this.findInteractableMeta(h.object);
      if (found && found.meta.type === 'npc') return found.root;
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    window.focus();
    this.audio.unlock();

    // Title screen interactive 3D Squid button & hero fish reaction
    if (this.screenState === 'title') {
      if (e.button === 0 && this.setRaycasterFromScreenPoint(e.clientX, e.clientY)) {
        if (this.titleSquidGroup?.visible && !this.titleSquidFleeing) {
          const squidHits = this.raycaster.intersectObject(this.titleSquidGroup, true);
          if (squidHits.length > 0) {
            this.startGame(true);
            return;
          }
        }
        const hits = this.raycaster.intersectObject(this.playerRig.group, true);
        if (hits.length > 0) {
          this.heroPlayfulTimer = 1.05;
          this.callWaveActive = 0.85;
          this.callWaveRing.position.copy(this.playerPos);
          this.callWaveRing.scale.setScalar(0.5);
          this.audio.playHeroPlayful();
        }
      }
      return;
    }

    if (this.screenState !== 'playing' || !this.controlsActive) return;
    if (!this.controlSettings.mouseEnabled) return;
    if (e.pointerType === 'touch') return;

    if (typeof document.hasFocus === 'function' && document.hasFocus()) {
      this.windowHadFocus = true;
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.hasLastPointer = true;
    this.panDragActive = false;

    if (e.button === 1) {
      const now = performance.now();
      if (now - this.lastMmbDownMs < 320) {
        this.cameraOffset = createDefaultCameraOffset();
        this.showToast(t(this.gameSettings.language, 'toastCameraReset'));
        this.emitHUD(true);
        this.lastMmbDownMs = 0;
      } else {
        this.lastMmbDownMs = now;
      }
      return;
    }

    if (e.button === 0) {
      this.isLeftMouseDown = true;
      this.lmbDownOriginX = e.clientX;
      this.lmbDownOriginY = e.clientY;
      this.lmbDownTimeMs = performance.now();
      this.lmbDragExceeded = false;
      try {
        this.renderer.domElement.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture rejections
      }

      if (
        this.controlSettings.mouseLookMode === 'pointerLock' &&
        document.pointerLockElement !== this.renderer.domElement
      ) {
        try {
          const maybePromise = this.renderer.domElement.requestPointerLock?.() as unknown as
            | Promise<void>
            | undefined;
          maybePromise?.catch?.(() => {});
        } catch {
          // Ignore sandbox pointer lock rejection
        }
      }
    } else if (e.button === 2) {
      e.preventDefault();
      this.isRightMouseDown = true;
      this.rmbDownOriginX = e.clientX;
      this.rmbDownOriginY = e.clientY;
      this.rmbDownTimeMs = performance.now();
      this.lastRmbActivityMs = this.rmbDownTimeMs;
      this.rmbDragExceeded = false;
      if (this.swimTarget !== null) {
        this.clearSwimTarget();
      }
      try {
        this.renderer.domElement.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture rejections
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const nowMs = performance.now();
    if (e.button === 0) {
      const wasShortClick =
        this.isLeftMouseDown &&
        !this.lmbDragExceeded &&
        !this.isRightMouseDown &&
        nowMs - this.lmbDownTimeMs < 340;
      this.isLeftMouseDown = false;
      this.lmbDragExceeded = false;
      if (wasShortClick && this.screenState === 'playing' && this.controlsActive) {
        const pickedTarget = this.pickTargetAtScreenPoint(e.clientX, e.clientY);
        this.setTarget(pickedTarget);
      }
    } else if (e.button === 2) {
      this.lastRmbActivityMs = nowMs;
      const wasShortRmbClick =
        this.isRightMouseDown &&
        !this.rmbDragExceeded &&
        !this.isLeftMouseDown &&
        nowMs - this.rmbDownTimeMs < 360;
      this.isRightMouseDown = false;
      this.rmbDragExceeded = false;
      if (
        wasShortRmbClick &&
        this.screenState === 'playing' &&
        this.controlsActive &&
        this.controlSettings.mouseEnabled
      ) {
        this.interactAtScreenPoint(e.clientX, e.clientY);
      }
    } else if (e.button === 1) {
      this.panDragActive = false;
    }

    if (
      (e.buttons & 3) === 0 &&
      !this.isLeftMouseDown &&
      !this.isRightMouseDown &&
      this.renderer?.domElement?.hasPointerCapture?.(e.pointerId)
    ) {
      try {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore stale capture release
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const nowMs = performance.now();
    if (this.screenState === 'title') {
      if (e.target !== this.renderer.domElement) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.titleParallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        this.titleParallaxY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        if (
          nowMs - this.lastTitleHoverMs >= 85 &&
          this.setRaycasterFromScreenPoint(e.clientX, e.clientY)
        ) {
          this.lastTitleHoverMs = nowMs;
          const squidHits =
            this.titleSquidGroup?.visible && !this.titleSquidFleeing
              ? this.raycaster.intersectObject(this.titleSquidGroup, true)
              : [];
          this.titleSquidHovered = squidHits.length > 0;
          const hits = this.raycaster.intersectObject(this.playerRig.group, true);
          this.renderer.domElement.style.cursor =
            squidHits.length > 0 || hits.length > 0 ? 'pointer' : '';
        }
      }
      return;
    }

    if (this.screenState !== 'playing' || !this.controlsActive) return;
    if (!this.controlSettings.mouseEnabled) return;
    if (e.pointerType === 'touch') return;

    const isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.syncMouseButtonsFromMask(e.buttons, isPointerLocked);

    if (isPointerLocked) {
      const mx = e.movementX || 0;
      const my = e.movementY || 0;
      if (Math.abs(mx) <= 220 && Math.abs(my) <= 220) {
        this.mouseDeltaX += THREE.MathUtils.clamp(mx, -140, 140);
        this.mouseDeltaY += THREE.MathUtils.clamp(my, -140, 140);
      }
      return;
    }

    const anyMouseButtonHeld =
      this.isLeftMouseDown || this.isRightMouseDown || this.panDragActive;
    if (e.target !== this.renderer.domElement && !anyMouseButtonHeld) {
      this.hasLastPointer = false;
      return;
    }

    if (this.hasLastPointer) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      const isAlwaysLook = this.controlSettings.mouseLookMode === 'always';
      const canOrbit =
        isAlwaysLook || this.isLeftMouseDown || this.isRightMouseDown;
      if (canOrbit) {
        if (isAlwaysLook && !this.isLeftMouseDown && !this.isRightMouseDown) {
          if (Math.hypot(dx, dy) < 160) {
            this.mouseDeltaX += dx;
            this.mouseDeltaY += dy;
          }
        } else {
          let acceptedDx = 0;
          let acceptedDy = 0;
          let accepted = false;
          if (this.isLeftMouseDown) {
            const lmbCheck = shouldAcceptPointerDragDelta(
              this.lmbDownOriginX,
              this.lmbDownOriginY,
              e.clientX,
              e.clientY,
              dx,
              dy,
              this.lmbDragExceeded,
              4,
              220,
              480,
              _pointerDragCheckScratch,
            );
            this.lmbDragExceeded = lmbCheck.exceeded;
            if (lmbCheck.accept) {
              accepted = true;
              acceptedDx = lmbCheck.clampedDx;
              acceptedDy = lmbCheck.clampedDy;
              this.pendingOrbitLeft = true;
            }
          }
          if (this.isRightMouseDown) {
            const rmbCheck = shouldAcceptPointerDragDelta(
              this.rmbDownOriginX,
              this.rmbDownOriginY,
              e.clientX,
              e.clientY,
              dx,
              dy,
              this.rmbDragExceeded,
              4,
              220,
              480,
              _pointerDragCheckScratch,
            );
            this.rmbDragExceeded = rmbCheck.exceeded;
            if (rmbCheck.accept) {
              accepted = true;
              acceptedDx = rmbCheck.clampedDx;
              acceptedDy = rmbCheck.clampedDy;
              this.pendingOrbitRight = true;
            }
          }
          if (accepted) {
            this.mouseDeltaX += acceptedDx;
            this.mouseDeltaY += acceptedDy;
          }
        }
      }
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.hasLastPointer = true;

    if (
      e.target === this.renderer.domElement &&
      !this.isLeftMouseDown &&
      !this.isRightMouseDown &&
      !this.panDragActive &&
      nowMs - this.lastHoverCheckMs >= 90
    ) {
      this.lastHoverCheckMs = nowMs;
      this.updatePointerHoverState(e.clientX, e.clientY);
    }
  };

  private updatePointerHoverState(clientX: number, clientY: number): void {
    if (!this.setRaycasterFromScreenPoint(clientX, clientY)) {
      this.isPortalHovered = false;
      this.hoveredInteractLabel = null;
      return;
    }
    let nextPortalHover = false;
    let nextLabel: string | null = null;

    const hits = this.raycaster.intersectObjects(this.interactiveObjects, true);
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance < 1.5 || h.distance > 65) continue;
      if (!this.isObjectTreeVisible(h.object)) continue;
      const found = this.findInteractableMeta(h.object);
      if (found) {
        nextLabel = found.meta.label;
        if (this.activePortalRig && found.root === this.activePortalRig.group) {
          nextPortalHover = true;
        }
        break;
      }
    }

    this.isPortalHovered = nextPortalHover;
    this.hoveredInteractLabel = nextLabel;
    this.renderer.domElement.style.cursor = nextLabel ? 'pointer' : '';
  }

  private upsertActiveTouch(identifier: number, x: number, y: number): void {
    const existing = this.activeTouches.get(identifier);
    if (existing) {
      existing.x = x;
      existing.y = y;
    } else {
      this.activeTouches.set(identifier, { x, y });
    }
  }

  private getFirstTwoTouchDistance(): number {
    const it = this.activeTouches.values();
    const a = it.next().value;
    const b = it.next().value;
    if (!a || !b) return 0;
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  private handleTouchStart = (e: TouchEvent): void => {
    this.audio.unlock();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      this.upsertActiveTouch(touch.identifier, touch.clientX, touch.clientY);
    }
    if (this.activeTouches.size === 2) {
      this.lastPinchDist = this.getFirstTwoTouchDistance();
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.screenState !== 'playing') return;
    e.preventDefault();
    if (this.activeTouches.size === 1 && e.changedTouches.length === 1) {
      const stickOrTrimActive =
        Math.abs(this.virtualStickX) > 0.05 ||
        Math.abs(this.virtualStickY) > 0.05 ||
        this.virtualAscend ||
        this.virtualDescend;
      const touch = e.changedTouches[0];
      const prev = this.activeTouches.get(touch.identifier);
      if (prev) {
        if (!stickOrTrimActive) {
          this.mouseDeltaX += THREE.MathUtils.clamp((touch.clientX - prev.x) * 1.35, -80, 80);
          this.mouseDeltaY += THREE.MathUtils.clamp((touch.clientY - prev.y) * 1.35, -80, 80);
        }
        prev.x = touch.clientX;
        prev.y = touch.clientY;
      }
    } else if (this.activeTouches.size >= 2) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        this.upsertActiveTouch(touch.identifier, touch.clientX, touch.clientY);
      }
      const dist = this.getFirstTwoTouchDistance();
      if (dist > 0) {
        if (this.lastPinchDist > 0) {
          const delta = this.lastPinchDist - dist;
          this.cameraOffset.distance = clampCameraZoom(this.cameraOffset.distance + delta * 0.03);
        }
        this.lastPinchDist = dist;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      this.activeTouches.delete(e.changedTouches[i].identifier);
    }
    if (this.activeTouches.size < 2) {
      this.lastPinchDist = 0;
    }
  };

  private handleDoubleClick = (e: MouseEvent): void => {
    if (this.screenState !== 'playing' || !this.controlsActive) return;
    if (!this.controlSettings.mouseEnabled) return;
    if (e.button !== 0) return;

    this.audio.unlock();
    this.isLeftMouseDown = false;
    this.isRightMouseDown = false;
    this.lmbDragExceeded = false;
    this.rmbDragExceeded = false;
    this.panDragActive = false;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    const mb = this.controlSettings.mouseBindings;
    if (mb.interact === 'DBL_LMB') {
      this.interactAtScreenPoint(e.clientX, e.clientY);
      return;
    }
    if (this.controlSettings.doubleClickMove && mb.moveToPoint === 'DBL_LMB') {
      this.setTarget(null);
      this.moveToScreenPoint(e.clientX, e.clientY);
    }
  };

  private handlePointerLeave = (): void => {
    this.hasLastPointer = false;
    this.isPortalHovered = false;
    this.hoveredInteractLabel = null;
  };

  private syncRendererViewport(renderNow = true): void {
    const rect = this.container.getBoundingClientRect();
    const nextW = Math.max(320, rect.width || window.innerWidth);
    const nextH = Math.max(240, rect.height || window.innerHeight);
    if (nextW !== this.viewportWidth || nextH !== this.viewportHeight) {
      this.viewportWidth = nextW;
      this.viewportHeight = nextH;
      this.camera.aspect = nextW / nextH;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nextW, nextH);
      if (this.composer) {
        this.composer.setSize(nextW, nextH);
      }
      if (this.bloomPass) {
        this.bloomPass.resolution.set(
          Math.max(160, Math.floor(nextW * 0.5)),
          Math.max(120, Math.floor(nextH * 0.5)),
        );
      }
    }
    if (this.planktonMat?.uniforms.uPixelRatio) {
      this.planktonMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    }
    if (renderNow) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleResize = (): void => {
    this.syncRendererViewport(true);
  };

  private syncBodyState(state: GameScreenState): void {
    this.screenState = state;
    document.body.dataset.state = state;
    if (this.controls) {
      this.controls.enabled =
        state === 'playing' &&
        this.controlsActive &&
        this.controlSettings.mouseEnabled;
    }
    if (state !== 'title') {
      delete document.body.dataset.titleSquidPhase;
    }
    if (this.titleSquidGroup) {
      this.titleSquidGroup.visible = state === 'title';
    }
    if (this.titleSquidLight) {
      // Keep visible=true with intensity=0 so Three.js NUM_POINT_LIGHTS never changes on Play
      this.titleSquidLight.visible = true;
      if (state !== 'title') {
        this.titleSquidLight.intensity = 0;
      }
    }
    if (this.titleSquidInkMesh && state !== 'title') {
      this.titleSquidInkMesh.visible = false;
    }
    if (this.squidRig?.group) {
      this.squidRig.group.visible = state !== 'title';
    }
  }

  public setTitleSquidAnchor(ndcX: number, ndcY: number): void {
    const nextX = Math.max(-0.92, Math.min(0.92, ndcX));
    const nextY = Math.max(-0.92, Math.min(0.92, ndcY));
    const changed =
      Math.abs(this.titleSquidAnchorNdc.x - nextX) > 0.03 ||
      Math.abs(this.titleSquidAnchorNdc.y - nextY) > 0.03;
    this.titleSquidAnchorNdc.x = nextX;
    this.titleSquidAnchorNdc.y = nextY;
    if (
      changed &&
      this.screenState === 'title' &&
      !this.titleSquidFleeing &&
      this.titleSquidGroup?.visible &&
      this.renderer &&
      !this.disposed
    ) {
      this.updateTitleStage(0.016);
      this.renderImmediateSceneFrame();
    }
  }

  public setTitleSquidHovered(hovered: boolean): void {
    this.titleSquidHovered = hovered;
  }

  private finishTitleSquidEscape(): void {
    if (!this.titleSquidFleeing || this.disposed) return;
    if (this.titleSquidFleeTimeoutId) {
      window.clearTimeout(this.titleSquidFleeTimeoutId);
      this.titleSquidFleeTimeoutId = 0;
    }
    const pendingNewGame = this.titleSquidPendingNewGame;
    const pendingChapter = this.titleSquidPendingChapter;
    this.titleSquidFleeing = false;
    this.titleSquidFleeTimer = 0;
    this.titleSquidFleeStartMs = 0;
    this.titleSquidGroup.visible = false;
    this.titleSquidInkMesh.visible = false;
    if (pendingNewGame) {
      this.executeStartNewGameNow(true);
    } else {
      this.executeStartGameNow(false, pendingChapter, true);
    }
  }

  private triggerTitleSquidEscape(
    isNewGame: boolean,
    targetChapter?: ChapterId,
  ): void {
    if (this.titleSquidFleeing) return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.audio.playSquidTelegraph();
    this.audio.playDashSurge();
    window.focus();

    this.camera.updateMatrixWorld();
    this.titleSquidFleeOrigin.copy(this.titleSquidGroup.position);
    this.titleSquidFleeFwd
      .set(0, 0, -1)
      .applyQuaternion(this.camera.quaternion)
      .normalize();
    this.titleSquidFleeRight
      .set(1, 0, 0)
      .applyQuaternion(this.camera.quaternion)
      .normalize();
    this.titleSquidFleeUp
      .set(0, 1, 0)
      .applyQuaternion(this.camera.quaternion)
      .normalize();

    this.titleSquidFleeing = true;
    this.titleSquidFleeTimer = TITLE_SQUID_FLEE_DURATION_SEC;
    this.titleSquidFleeStartMs = performance.now();
    this.titleSquidFleeBubbleAccum = 0;
    this.titleSquidPendingNewGame = isNewGame;
    this.titleSquidPendingChapter = targetChapter;
    this.titleSquidHovered = false;
    this.renderer.domElement.style.cursor = '';

    if (this.titleSquidFleeTimeoutId) {
      window.clearTimeout(this.titleSquidFleeTimeoutId);
    }
    this.titleSquidFleeTimeoutId = window.setTimeout(() => {
      this.finishTitleSquidEscape();
    }, Math.round(TITLE_SQUID_FLEE_DURATION_SEC * 1000) + 60);

    this.titleSquidInkMesh.visible = true;
    this.titleSquidInkMesh.position.copy(this.titleSquidFleeOrigin);
    this.titleSquidInkMesh.scale.setScalar(0.3);
    this.titleSquidInkMat.opacity = 0.72;
    this.titleSquidInkRig.wispMat.opacity = 0.48;
    this.titleSquidInkRig.swirlGroup.rotation.set(0, 0, 0);
    this.spawnBubbleBurst(this.titleSquidFleeOrigin, 22, 1.75);
    this.emitHUD(true);
  }

  private syncSavedSummary(): void {
    const saved = loadSaveData();
    this.savedHighestChapter = saved?.highestChapter ?? 1;
    this.savedPearls = saved?.pearls ?? 0;
  }

  public startGame(fromUserGesture = true, targetChapter?: ChapterId): void {
    this.ensureBootCompletedSync();
    if (shouldResumeSuspendedBattle(this.suspendedBattle, targetChapter)) {
      this.resumeSuspendedBattle(fromUserGesture);
      return;
    }
    this.suspendedBattle = null;
    if (this.screenState === 'title' && fromUserGesture) {
      this.triggerTitleSquidEscape(false, targetChapter);
      return;
    }
    this.executeStartGameNow(fromUserGesture, targetChapter, false);
  }

  private captureSuspendedBattle(): SuspendedBattleSnapshot {
    return {
      chapter: this.activeSceneChapter,
      campaign: cloneCampaignState(this.campaign),
      npcs: cloneNpcList(this.npcs),
      squid: cloneSquidEntity(this.squid),
      swim: snapshotSwimState(this.swimState),
      cameraOffset: { ...this.cameraOffset },
      swimDistance: this.swimDistance,
      health: this.health,
      maxHealth: this.maxHealth,
      hurtInvulnTimer: this.hurtInvulnTimer,
      playElapsedSec: this.playElapsedSec,
      dashBoostTimer: this.dashBoostTimer,
      dashCooldownTimer: this.dashCooldownTimer,
      callSonarTimer: this.callSonarTimer,
      eggResonanceTimer: this.eggResonanceTimer,
      inUpdraftCurrent: this.inUpdraftCurrent,
      inKelpStealthActive: this.inKelpStealthActive,
      kelpStealthNoiseMult: this.kelpStealthNoiseMult,
      slipstreamBoostTimer: this.slipstreamBoostTimer,
      lastSlipstreamRingId: this.lastSlipstreamRingId,
      callReactionTimer: this.callReactionTimer,
      guardianWhisperTimer: this.guardianWhisperTimer,
      whaleSongCooldown: this.whaleSongCooldown,
      fovCurrent: this.fovCurrent,
      borisMugCarried: this.borisMugCarried,
      pelicanGateOpen: this.pelicanGateOpen,
      pelicanGateAnim01: this.pelicanGateAnim01,
      pafnutiySwellTimer: this.pafnutiySwellTimer,
      pafnutiyScale: this.pafnutiyScale,
      collectedScrapIds: [...this.collectedScrapIds],
      ch3DebrisOpen: this.ch3DebrisOpen,
      ch3DebrisAnim01: this.ch3DebrisAnim01,
      whaleContainerCarried: this.whaleContainerCarried,
      ch4GateOpen: this.ch4GateOpen,
      ch4GateAnim01: this.ch4GateAnim01,
      ch5LureCarried: this.ch5LureCarried,
      ch5GateOpen: this.ch5GateOpen,
      ch5GateAnim01: this.ch5GateAnim01,
      ch6EggReclaimed: this.ch6EggReclaimed,
      ch7WhaleFreed: this.ch7WhaleFreed,
      ch7GateAnim01: this.ch7GateAnim01,
      ch8ShortcutOpen: this.ch8ShortcutOpen,
      ch8GateAnim01: this.ch8GateAnim01,
      ch8SporeFlareTimer: this.ch8SporeFlareTimer,
      ch9BulkheadOpen: this.ch9BulkheadOpen,
      ch9GateAnim01: this.ch9GateAnim01,
      hatchlingBorn: this.hatchlingBorn,
      queenEscortReady: this.queenEscortReady,
      keshaStunUsed: this.keshaStunUsed,
      ch11GateOpen: this.ch11GateOpen,
      ch11GateAnim01: this.ch11GateAnim01,
      ch12GateOpen: this.ch12GateOpen,
      ch12GateAnim01: this.ch12GateAnim01,
      ch13LessonsCount: this.ch13LessonsCount,
      ch13KelpDone: this.ch13KelpDone,
      ch13SlipDone: this.ch13SlipDone,
      ch13DuetDone: this.ch13DuetDone,
      ch13GateAnim01: this.ch13GateAnim01,
      ch14BeaconLit: this.ch14BeaconLit,
      ch14GateAnim01: this.ch14GateAnim01,
      endingChoiceOpen: this.endingChoiceOpen,
      completionLabel: this.completionLabel,
    };
  }

  private resumeSuspendedBattle(fromUserGesture: boolean): void {
    const snap = this.suspendedBattle;
    if (!snap) return;
    this.suspendedBattle = null;

    if (fromUserGesture) {
      this.audio.unlock();
      this.audio.playUiClick();
      window.focus();
    }

    if (this.titleSquidFleeTimeoutId) {
      window.clearTimeout(this.titleSquidFleeTimeoutId);
      this.titleSquidFleeTimeoutId = 0;
    }
    this.titleSquidFleeing = false;
    this.titleSquidFleeTimer = 0;
    this.titleSquidFleeStartMs = 0;
    if (this.titleSquidGroup) {
      this.titleSquidGroup.visible = false;
    }
    if (this.titleSquidInkMesh) {
      this.titleSquidInkMesh.visible = false;
    }

    this.switchToChapterScene(snap.chapter);
    const ch = snap.chapter;
    this.activeShelters = getSheltersForChapter(ch);
    this.activePearls = getPearlsForChapter(ch);
    this.campaign = cloneCampaignState(snap.campaign);
    this.npcs = cloneNpcList(snap.npcs);
    this.squid = cloneSquidEntity(snap.squid);
    applySwimSnapshot(this.swimState, snap.swim);
    this.cameraOffset = { ...snap.cameraOffset };
    this.swimDistance = snap.swimDistance;
    this.health = snap.health;
    this.maxHealth = snap.maxHealth;
    this.hurtInvulnTimer = snap.hurtInvulnTimer;
    this.playElapsedSec = snap.playElapsedSec;
    this.dashBoostTimer = snap.dashBoostTimer;
    this.dashCooldownTimer = snap.dashCooldownTimer;
    this.callSonarTimer = snap.callSonarTimer;
    this.eggResonanceTimer = snap.eggResonanceTimer;
    this.inUpdraftCurrent = snap.inUpdraftCurrent;
    this.inKelpStealthActive = snap.inKelpStealthActive;
    this.kelpStealthNoiseMult = snap.kelpStealthNoiseMult;
    this.slipstreamBoostTimer = snap.slipstreamBoostTimer;
    this.lastSlipstreamRingId = snap.lastSlipstreamRingId;
    this.callReactionTimer = snap.callReactionTimer;
    this.guardianWhisperTimer = snap.guardianWhisperTimer;
    this.whaleSongCooldown = snap.whaleSongCooldown;
    this.fovCurrent = snap.fovCurrent;
    this.borisMugCarried = snap.borisMugCarried;
    this.pelicanGateOpen = snap.pelicanGateOpen;
    this.pelicanGateAnim01 = snap.pelicanGateAnim01;
    this.pafnutiySwellTimer = snap.pafnutiySwellTimer;
    this.pafnutiyScale = snap.pafnutiyScale;
    this.collectedScrapIds = [...snap.collectedScrapIds];
    this.ch3DebrisOpen = snap.ch3DebrisOpen;
    this.ch3DebrisAnim01 = snap.ch3DebrisAnim01;
    this.whaleContainerCarried = snap.whaleContainerCarried;
    this.ch4GateOpen = snap.ch4GateOpen;
    this.ch4GateAnim01 = snap.ch4GateAnim01;
    this.ch5LureCarried = snap.ch5LureCarried;
    this.ch5GateOpen = snap.ch5GateOpen;
    this.ch5GateAnim01 = snap.ch5GateAnim01;
    this.ch6EggReclaimed = snap.ch6EggReclaimed;
    this.ch7WhaleFreed = snap.ch7WhaleFreed;
    this.ch7GateAnim01 = snap.ch7GateAnim01;
    this.ch8ShortcutOpen = snap.ch8ShortcutOpen;
    this.ch8GateAnim01 = snap.ch8GateAnim01;
    this.ch8SporeFlareTimer = snap.ch8SporeFlareTimer;
    this.ch9BulkheadOpen = snap.ch9BulkheadOpen;
    this.ch9GateAnim01 = snap.ch9GateAnim01;
    this.hatchlingBorn = snap.hatchlingBorn;
    this.queenEscortReady = snap.queenEscortReady;
    this.keshaStunUsed = snap.keshaStunUsed;
    this.ch11GateOpen = !!snap.ch11GateOpen;
    this.ch11GateAnim01 = snap.ch11GateAnim01 ?? (this.ch11GateOpen ? 1 : 0);
    this.ch12GateOpen = !!snap.ch12GateOpen;
    this.ch12GateAnim01 = snap.ch12GateAnim01 ?? (this.ch12GateOpen ? 1 : 0);
    this.ch13LessonsCount = snap.ch13LessonsCount ?? 0;
    this.ch13KelpDone = !!snap.ch13KelpDone;
    this.ch13SlipDone = !!snap.ch13SlipDone;
    this.ch13DuetDone = !!snap.ch13DuetDone;
    this.ch13GateAnim01 = snap.ch13GateAnim01 ?? (this.ch13DuetDone ? 1 : 0);
    this.ch14BeaconLit = !!snap.ch14BeaconLit;
    this.ch14GateAnim01 = snap.ch14GateAnim01 ?? (this.ch14BeaconLit ? 1 : 0);
    this.endingChoiceOpen = !!snap.endingChoiceOpen;
    this.completionLabel = snap.completionLabel;
    this.outcome = null;
    this.startFlythroughTimer = 0;
    this.introBeatTimer = 0;

    this.syncCollectionSets();
    this.clearSwimTarget();
    this.setTarget(null);
    this.clearTransientInputs();
    this.applyActiveSkinVisuals();

    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.quaternion.copy(this.swimState.fishQuat);
    this.squidRig.group.position.set(
      this.squid.position.x,
      this.squid.position.y,
      this.squid.position.z,
    );

    if (this.mugMesh) {
      this.mugMesh.visible = !this.borisMugCarried && !this.campaign.quests.borisMug;
    }
    for (let i = 0; i < CHAPTER_3_SCRAPS.length; i++) {
      const s = CHAPTER_3_SCRAPS[i];
      const m = this.scrapMeshes.get(s.id);
      if (m) m.visible = !this.collectedScrapSet.has(s.id) && !this.campaign.quests.crabDebris;
    }
    if (this.whaleContainerMesh) {
      this.whaleContainerMesh.visible =
        !this.whaleContainerCarried && !this.campaign.quests.whaleContainer;
    }
    if (this.ch5LureMesh) {
      this.ch5LureMesh.visible = !this.ch5LureCarried && !this.campaign.quests.queenEscort;
    }
    if (this.youngWhaleRig) {
      this.youngWhaleRig.cableGroup.visible = ch === 7 && !this.ch7WhaleFreed;
    }
    this.eggMesh.visible = ch < 6 || (ch === 6 && !this.ch6EggReclaimed);
    this.carriedEggRig.visible =
      ch <= 10 && (ch >= 7 || this.ch6EggReclaimed) && !this.hatchlingBorn;
    if (this.babyHatchlingRig) {
      this.babyHatchlingRig.group.visible = ch >= 11 || (ch === 10 && this.hatchlingBorn);
    }
    for (let i = 0; i < this.activePearls.length; i++) {
      const p = this.activePearls[i];
      const m = this.pearlMeshes.get(p.id);
      if (m) m.visible = !this.collectedPearlSet.has(p.id);
    }
    if (this.loreRelicMesh) {
      const relic = CHAPTER_LORE_RELICS[ch];
      this.loreRelicMesh.visible = !this.collectedRelicSet.has(relic.id);
    }

    this.lastTimeMs = performance.now();
    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.emitHUD(true);
  }

  private executeStartGameNow(
    fromUserGesture: boolean,
    targetChapter: ChapterId | undefined,
    fromSquidLaunch: boolean,
  ): void {
    this.ensureBootCompletedSync();
    if (fromUserGesture) {
      this.audio.unlock();
      this.audio.playUiClick();
      window.focus();
    }
    const saved = loadSaveData();
    const resolvedChapter: ChapterId =
      targetChapter ??
      (saved && CHAPTERS[saved.highestChapter]?.implemented
        ? saved.highestChapter
        : 1);

    this.startFlythroughTimer = 0;

    if (resolvedChapter !== this.activeSceneChapter) {
      this.switchToChapterScene(resolvedChapter);
    }

    const restored = saved
      ? createCampaignFromSave(saved, resolvedChapter)
      : createCampaignState(resolvedChapter);
    this.resetChapterState(false, restored, resolvedChapter);
    this.applyActiveSkinVisuals();

    const lang = this.gameSettings.language;
    this.openingMode = shouldRunOpeningSequence({
      chapter: resolvedChapter,
      savedHighestChapter: saved?.highestChapter ?? 1,
      ch1OpeningCompleted: Boolean(restored.ch1OpeningCompleted || saved?.ch1OpeningCompleted),
      isRestart: false,
    });
    this.openingElapsedSec = 0;
    computeOpeningEnvelope(0, this.openingMode, this.openingEnvelope);
    this.introBeatTimer = 0;
    this.showToast(t(lang, `toastCh${resolvedChapter}Intro` as 'toastCh1Intro'));

    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.clearManualMusicOverride();
    if (fromUserGesture || fromSquidLaunch) {
      this.audio.setPaused(false);
    }
    this.renderImmediateSceneFrame();
    this.emitHUD(true);

    if (this.bootDeferGameplayAssets) {
      const gameplayAssetTid = window.setTimeout(() => {
        if (!this.disposed && this.screenState === 'playing') {
          this.ensureGameplayAssetsLoaded();
        }
      }, 250);
      this.deferredStartupTimers.push(gameplayAssetTid);
    }
  }

  public startNewGame(): void {
    this.ensureBootCompletedSync();
    this.suspendedBattle = null;
    if (this.screenState === 'title') {
      this.triggerTitleSquidEscape(true, 1);
      return;
    }
    this.executeStartNewGameNow(false);
  }

  private executeStartNewGameNow(fromSquidLaunch: boolean): void {
    if (!fromSquidLaunch) {
      this.audio.unlock();
      this.audio.playUiClick();
      window.focus();
    }
    this.startFlythroughTimer = 0;
    clearSaveData();
    clearAwakenedShrines();
    this.awakenedShrineSet.clear();
    this.savedHighestChapter = 1;
    this.savedPearls = 0;
    this.suspendedBattle = null;
    this.disposeParkedChapterPool();
    if (this.activeSceneChapter !== 1) {
      this.buildChapterScene(1);
    }
    this.resetChapterState(false, undefined, 1);
    this.applyActiveSkinVisuals();
    this.openingMode = 'full';
    this.openingElapsedSec = 0;
    computeOpeningEnvelope(0, 'full', this.openingEnvelope);
    this.introBeatTimer = 0;
    this.showToast(t(this.gameSettings.language, 'toastCh1Intro'));
    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.clearManualMusicOverride();
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.emitHUD(true);

    if (this.bootDeferGameplayAssets) {
      const gameplayAssetTid = window.setTimeout(() => {
        if (!this.disposed && this.screenState === 'playing') {
          this.ensureGameplayAssetsLoaded();
        }
      }, 250);
      this.deferredStartupTimers.push(gameplayAssetTid);
    }
  }

  public advanceToNextChapter(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    window.focus();
    this.suspendedBattle = null;
    const secretUnlocked = isSecretTempleUnlockedValues(
      this.awakenedShrineSet.size,
      this.campaign.collectedRelicIds.length,
      this.savedHighestChapter,
      this.campaign.secretTempleUnlocked,
    );
    const nextChapter: ChapterId = (
      this.activeSceneChapter < 14
        ? this.activeSceneChapter + 1
        : this.activeSceneChapter === 14 && secretUnlocked
          ? 15
          : 1
    ) as ChapterId;
    if (!CHAPTERS[nextChapter]?.implemented) return;

    const saved = loadSaveData();
    const restored = saved
      ? createCampaignFromSave(saved, nextChapter)
      : {
          ...createCampaignState(nextChapter),
          pearls: this.campaign.pearls,
          collectedPearlIds: [...this.campaign.collectedPearlIds],
          collectedRelicIds: [...this.campaign.collectedRelicIds],
          activeSkin: this.campaign.activeSkin,
          unlockedSkins: [...this.campaign.unlockedSkins],
          upgrades: [...this.campaign.upgrades],
          hasDashMutation: this.campaign.hasDashMutation || nextChapter >= 11,
          allyQuests: [...(this.campaign.allyQuests ?? [])],
          unlockedEndings: [...(this.campaign.unlockedEndings ?? [])],
          chosenEnding: this.campaign.chosenEnding ?? null,
          secretTempleUnlocked: this.campaign.secretTempleUnlocked,
          quests: {
            ...this.campaign.quests,
            hatchlingBorn: nextChapter >= 11 || !!this.campaign.quests.hatchlingBorn,
          },
        };

    this.switchToChapterScene(nextChapter);
    this.resetChapterState(true, restored, nextChapter);
    this.applyActiveSkinVisuals();
    this.introBeatTimer = 0;
    this.openingMode = 'skip';
    this.openingElapsedSec = 0;
    computeOpeningEnvelope(0, 'skip', this.openingEnvelope);
    this.audio.setAmbientHush01(0);
    this.audio.clearManualMusicOverride();
    this.startFlythroughTimer = 0;
    const nextToastKey =
      nextChapter === 2 || nextChapter === 3 || nextChapter === 4
        ? (`toastCh${nextChapter}NextIntro` as 'toastCh2NextIntro')
        : (`toastCh${nextChapter}Intro` as 'toastCh5Intro');
    this.showToast(t(this.gameSettings.language, nextToastKey));
    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.emitHUD(true);
  }

  public restartChapter(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.suspendedBattle = null;
    this.resetChapterState(true, undefined, this.activeSceneChapter);
    this.openingMode = shouldRunOpeningSequence({
      chapter: this.activeSceneChapter,
      savedHighestChapter: this.savedHighestChapter,
      ch1OpeningCompleted: Boolean(this.campaign.ch1OpeningCompleted),
      isRestart: true,
    });
    this.openingElapsedSec = 0;
    computeOpeningEnvelope(0, this.openingMode, this.openingEnvelope);
    this.introBeatTimer = 0;
    this.startFlythroughTimer = 0;
    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.emitHUD(true);
  }

  private resetSwimOrientation(yaw = Math.PI, pitch = -0.16): void {
    this.swimState.camYaw = yaw;
    this.swimState.camPitch = pitch;
    this.swimState.playerYaw = yaw;
    const fwd = computeSwimForward(yaw, 0, _lookFwd);
    computeFishTargetQuaternion(fwd, this.swimState.fishQuat);
    this.swimState.fishRoll = 0;
    this.swimState.turnFlex = 0;
    resetHeroSecondaryDynamicsState(this.heroDynamicsState);
    if (this.playerRig.veilCloth) {
      resetVerletClothVelocity(this.playerRig.veilCloth.state);
    }
    this.squidTentacleExcite = 0.18;
    this.squidTentacleRate = 2.2;
    this.squidPrevHeadingYaw = this.squid.headingYaw;
    this.squidBankRoll = 0;
    this.squidBodyPitch = 0;
    this.mildredExcite = 0;
    this.borisHeadYaw = 0;
    this.borisExcite = 0;
    this.pafnutiyBodyYaw = 0;
    this.glafiraBankRoll = 0;
    this.glafiraPitch = 0;
    this.glafiraHeadYaw = 0;
    this.glafiraNeckExtend = 0;
    this.whaleYawSmooth = -Math.PI * 0.42;
    this.whaleBankRoll = 0;
    this.whaleSongSmooth = 0.15;
    this.mantaBankRoll = 0;
    this.mantaPitch = 0;
    this.mantaPrevYaw = 0;
    this.keshaBankRoll = 0;
    this.keshaPitch = 0;
    this.keshaExcite = 0;
    this.hatchYawSmooth = yaw;
    this.hatchBankRoll = 0;
    this.hatchPitch = 0;
    this.hatchTailPhase = 0;
    this.hatchExcite = 0;
    this.hatchPrevY = this.playerPos.y;
    this.queenExcite = 0;
    this.queenEscaPhase = 0;
    this.crabExcite = 0;
    this.ambientFloraPhase = 0;
    this.cameraRollCurrent = 0;
    this.slipstreamBoostTimer = 0;
    this.lastSlipstreamRingId = null;
    this.callWaveActive = 0;
    this.lastCamClearChapter = -1;
    this.lastShadowFloorCh = -1;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.hasLastPointer = false;
  }

  public respawnAtCheckpoint(): void {
    const room = this.campaign.checkpointRoomId;
    const ch = this.activeSceneChapter;
    if (ch === 15) {
      const z = room === 'ch15_heart_altar' ? -50 : 4;
      this.playerPos.set(0, getChapterFloorHeight(15, 0, z) + 2.2, z);
    } else if (ch === 14) {
      const z = room === 'ch14_lighthouse_crown' ? -54 : 4;
      this.playerPos.set(0, getChapterFloorHeight(14, 0, z) + 2.2, z);
    } else if (ch === 13) {
      const z = room === 'ch13_duet_gate' ? -52 : 4;
      this.playerPos.set(0, getChapterFloorHeight(13, 0, z) + 2.2, z);
    } else if (ch === 12) {
      const z = room === 'ch12_whale_escort' ? -54 : 4;
      this.playerPos.set(0, getChapterFloorHeight(12, 0, z) + 2.2, z);
    } else if (ch === 11) {
      const z = room === 'ch11_bathyscaphe_gate' ? -54 : 4;
      this.playerPos.set(0, getChapterFloorHeight(11, 0, z) + 2.2, z);
    } else if (ch === 10) {
      const z = room === 'ch10_hatchling_coral' ? -58 : 4;
      this.playerPos.set(0, getChapterFloorHeight(10, 0, z) + 2.2, z);
    } else if (ch === 9) {
      const z = room === 'ch9_kesha_atrium' ? -46 : 4;
      this.playerPos.set(0, getChapterFloorHeight(9, 0, z) + 2.2, z);
      this.pafnutiySwellTimer = 0;
      this.pafnutiyScale = 1.0;
    } else if (ch === 8) {
      const z = room === 'ch8_boris_shortcut' ? -48 : 4;
      this.playerPos.set(0, getChapterFloorHeight(8, 0, z) + 2.2, z);
    } else if (ch === 7) {
      const z = room === 'ch7_whale_rescue' ? -46 : 4;
      this.playerPos.set(0, getChapterFloorHeight(7, 0, z) + 2.2, z);
    } else if (ch === 6) {
      this.playerPos.set(0, getChapterFloorHeight(6, 0, 4) + 2.2, 4);
    } else if (ch === 5) {
      const z = room === 'ch5_queen_nest' ? -46 : 4;
      this.playerPos.set(0, getChapterFloorHeight(5, 0, z) + 2.2, z);
    } else if (ch === 4) {
      const z =
        room === 'ch4_charybdis_gate'
          ? -64
          : room === 'ch4_sperm_whale'
            ? -34
            : 4;
      this.playerPos.set(0, getChapterFloorHeight(4, 0, z) + 2.0, z);
    } else if (ch === 3) {
      if (room === 'ch3_crab_outpost') {
        this.playerPos.set(0, -0.4, -64);
      } else if (room === 'ch3_whisper_corridor') {
        this.playerPos.set(0, 0.8, -32);
      } else {
        this.playerPos.set(0, 1.8, 4);
      }
    } else if (ch === 2) {
      if (room === 'ch2_pelican_gate') {
        this.playerPos.set(0, 0.2, -64);
      } else if (room === 'ch2_galley') {
        this.playerPos.set(0, 1.2, -34);
      } else {
        this.playerPos.set(0, 2.2, 4);
      }
      this.pafnutiySwellTimer = 0;
      this.pafnutiyScale = 1.0;
    } else {
      if (room === 'ch1_trawler_net') {
        this.playerPos.set(0, 2.2, -55);
      } else if (room === 'ch1_squid_patrol') {
        this.playerPos.set(0, 2.6, -28);
      } else {
        this.playerPos.set(0, 3.0, 4);
      }
    }
    this.squid = createInitialPredatorForChapter(ch);

    this.playerVel.set(0, 0, 0);
    this.clearSwimTarget();
    this.clearTransientInputs();
    this.cameraOffset = createDefaultCameraOffset();
    this.resetSwimOrientation(Math.PI, -0.16);
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.quaternion.copy(this.swimState.fishQuat);
    this.health = this.maxHealth;
    this.hurtInvulnTimer = 1.5;
    this.dashBoostTimer = 0;
    this.outcome = null;
    this.syncBodyState('playing');
    this.updateCameraRig(10);
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.showToast(t(this.gameSettings.language, 'toastRespawn'));
    this.emitHUD(true);
  }

  private resetChapterState(
    keepPearls: boolean,
    restoredCampaign?: CampaignState,
    chapterOverride?: ChapterId,
  ): void {
    const ch = chapterOverride ?? restoredCampaign?.chapter ?? this.activeSceneChapter;
    if (restoredCampaign) {
      this.campaign = restoredCampaign;
    } else {
      const prevPearls = keepPearls ? this.campaign.pearls : 0;
      const prevIds = keepPearls ? [...this.campaign.collectedPearlIds] : [];
      const prevRelics = keepPearls ? [...this.campaign.collectedRelicIds] : [];
      const prevSkin = keepPearls ? this.campaign.activeSkin : 'turquoise';
      const prevUnlocked = keepPearls ? [...this.campaign.unlockedSkins] : ['turquoise' as GlowSkinId];
      const prevUpgrades = keepPearls ? [...this.campaign.upgrades] : [];
      const prevDash = keepPearls ? this.campaign.hasDashMutation || ch >= 11 : ch >= 11;
      const prevAllies = keepPearls ? [...(this.campaign.allyQuests ?? [])] : [];
      const prevEndings = keepPearls ? [...(this.campaign.unlockedEndings ?? [])] : [];
      const prevChosenEnding = keepPearls ? this.campaign.chosenEnding ?? null : null;
      const prevSecretTemple = keepPearls ? this.campaign.secretTempleUnlocked || ch === 15 : ch === 15;
      const prevEvidence = keepPearls ? [...(this.campaign.archiveEvidenceIds ?? [])] : [];
      const prevOpeningDone = keepPearls ? Boolean(this.campaign.ch1OpeningCompleted || ch > 1) : ch > 1;
      const prevQuests: QuestStatus = keepPearls
        ? { ...this.campaign.quests }
        : {
            borisMug: ch >= 11,
            crabDebris: false,
            whaleContainer: false,
            queenEscort: false,
            eggReclaimed: ch >= 7,
            whaleRescued: false,
            borisShortcut: false,
            keshaAlert: false,
            hatchlingBorn: ch >= 11,
            bathyscapheOpen: false,
            riftGateOpen: false,
            tideSchoolGraduated: false,
            lighthouseLit: false,
            templeHeartChoice: null,
          };

      this.campaign = createCampaignState(ch);
      this.campaign.pearls = prevPearls;
      this.campaign.collectedPearlIds = prevIds;
      this.campaign.collectedRelicIds = prevRelics;
      this.campaign.activeSkin = prevSkin;
      this.campaign.unlockedSkins = prevUnlocked;
      this.campaign.upgrades = prevUpgrades;
      this.campaign.hasDashMutation = prevDash;
      this.campaign.allyQuests = prevAllies;
      this.campaign.unlockedEndings = prevEndings;
      this.campaign.chosenEnding = prevChosenEnding;
      this.campaign.secretTempleUnlocked = prevSecretTemple;
      this.campaign.archiveEvidenceIds = prevEvidence;
      this.campaign.ch1OpeningCompleted = prevOpeningDone;
      this.campaign.quests = prevQuests;
    }

    this.openingLowSignalFired = false;
    this.openingHushHintFired = false;
    this.openingLossCueFired = false;
    this.openingFirstEchoDone = false;
    this.openingPredatorHeardDone = false;
    this.openingCreviceHookDone = false;
    this.openingMildredShown = false;
    this.openingEchoTrailAgeSec = 99;
    this.audio.setAmbientHush01(0);

    this.activeShelters = getSheltersForChapter(ch);
    this.activePearls = getPearlsForChapter(ch);
    this.npcs = createNPCsForChapter(ch);
    this.squid = createInitialPredatorForChapter(ch);
    this.completionLabel = null;

    this.borisMugCarried = false;
    this.pelicanGateOpen = ch === 2 && this.campaign.quests.borisMug;
    this.pelicanGateAnim01 = this.pelicanGateOpen ? 1 : 0;
    this.pafnutiySwellTimer = 0;
    this.pafnutiyScale = 1.0;
    this.collectedScrapIds = [];
    this.syncCollectionSets();
    this.ch3DebrisOpen = ch === 3 && this.campaign.quests.crabDebris;
    this.ch3DebrisAnim01 = this.ch3DebrisOpen ? 1 : 0;
    this.whaleContainerCarried = false;
    this.ch4GateOpen = ch === 4 && this.campaign.quests.whaleContainer;
    this.ch4GateAnim01 = this.ch4GateOpen ? 1 : 0;
    this.ch5LureCarried = false;
    this.ch5GateOpen = ch === 5 && !!this.campaign.quests.queenEscort;
    this.ch5GateAnim01 = this.ch5GateOpen ? 1 : 0;
    this.queenEscortReady = this.ch5GateOpen;
    this.ch6EggReclaimed = ch >= 7 || !!this.campaign.quests.eggReclaimed;
    this.ch7WhaleFreed = ch === 7 && !!this.campaign.quests.whaleRescued;
    this.ch7GateAnim01 = this.ch7WhaleFreed ? 1 : 0;
    this.ch8ShortcutOpen = ch === 8 && !!this.campaign.quests.borisShortcut;
    this.ch8GateAnim01 = this.ch8ShortcutOpen ? 1 : 0;
    this.ch8SporeFlareTimer = 0;
    this.ch9BulkheadOpen = ch === 9 && !!this.campaign.quests.keshaAlert;
    this.ch9GateAnim01 = this.ch9BulkheadOpen ? 1 : 0;
    this.keshaStunUsed = this.ch9BulkheadOpen;
    this.hatchlingBorn = ch >= 11 || (ch === 10 && !!this.campaign.quests.hatchlingBorn);
    this.ch11GateOpen = ch === 11 && !!this.campaign.quests.bathyscapheOpen;
    this.ch11GateAnim01 = this.ch11GateOpen ? 1 : 0;
    this.ch12GateOpen = ch === 12 && !!this.campaign.quests.riftGateOpen;
    this.ch12GateAnim01 = this.ch12GateOpen ? 1 : 0;
    this.ch13KelpDone = ch === 13 && !!this.campaign.quests.tideSchoolGraduated;
    this.ch13SlipDone = ch === 13 && !!this.campaign.quests.tideSchoolGraduated;
    this.ch13DuetDone = ch === 13 && !!this.campaign.quests.tideSchoolGraduated;
    this.ch13LessonsCount = this.ch13DuetDone ? 3 : 0;
    this.ch13GateAnim01 = this.ch13DuetDone ? 1 : 0;
    this.ch14BeaconLit = ch === 14 && !!this.campaign.quests.lighthouseLit;
    this.ch14GateAnim01 = this.ch14BeaconLit ? 1 : 0;
    this.endingChoiceOpen = false;
    this.dashBoostTimer = 0;
    this.dashCooldownTimer = 0;
    this.whaleSongCooldown = 6;
    this.voiceSchoolMode = 'neutral';
    this.voiceSchoolTimer = 0;
    this.voiceSquidAlertMult = 1.0;
    this.voiceSquidAlertTimer = 0;
    this.voiceWheelOpen = false;
    this.cancelCallHoldTimer();

    const startY =
      ch === 1
        ? 3.0
        : ch === 2
          ? 2.2
          : getChapterFloorHeight(ch, 0, 4) + 2.2;
    this.playerPos.set(0, startY, 4);
    this.playerVel.set(0, 0, 0);
    this.clearSwimTarget();
    this.setTarget(null);
    this.cameraOffset = createDefaultCameraOffset();
    this.resetSwimOrientation(Math.PI, -0.16);
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.quaternion.copy(this.swimState.fishQuat);
    this.health = this.maxHealth;
    this.hurtInvulnTimer = 0;
    this.playElapsedSec = 0;
    this.outcome = null;
    this.lastChapterRank = null;
    this.lastAwardedSRankBonus = false;
    this.lastChapterMastery = null;
    this.lastAwardedAllStarsBonus = false;
    this.eggResonanceTimer = 0;
    this.inUpdraftCurrent = false;
    this.inKelpStealthActive = false;
    this.kelpStealthNoiseMult = 1.0;
    this.slipstreamBoostTimer = 0;
    this.lastSlipstreamRingId = null;
    this.callReactionTimer = 0;
    this.guardianWhisperTimer = 0;
    this.eggEchoText = null;
    this.eggEchoTimer = 0;
    this.clearTransientInputs();

    if (this.mugMesh) {
      this.mugMesh.visible = !this.campaign.quests.borisMug;
    }

    for (let i = 0; i < CHAPTER_3_SCRAPS.length; i++) {
      const s = CHAPTER_3_SCRAPS[i];
      const m = this.scrapMeshes.get(s.id);
      if (m) m.visible = !this.campaign.quests.crabDebris;
    }

    if (this.whaleContainerMesh) {
      this.whaleContainerMesh.visible = !this.campaign.quests.whaleContainer;
    }

    if (this.ch5LureMesh) {
      this.ch5LureMesh.visible = !this.campaign.quests.queenEscort;
    }

    if (this.youngWhaleRig) {
      this.youngWhaleRig.cableGroup.visible = ch === 7 && !this.ch7WhaleFreed;
    }

    this.eggMesh.visible = ch < 6 || (ch === 6 && !this.ch6EggReclaimed);
    this.carriedEggRig.visible =
      ch <= 10 && (ch >= 7 || this.ch6EggReclaimed) && !this.hatchlingBorn;
    if (this.babyHatchlingRig) {
      this.babyHatchlingRig.group.visible = ch >= 11 || (ch === 10 && this.hatchlingBorn);
    }

    for (let i = 0; i < this.activePearls.length; i++) {
      const p = this.activePearls[i];
      const m = this.pearlMeshes.get(p.id);
      if (m) m.visible = !this.collectedPearlSet.has(p.id);
    }
    if (this.loreRelicMesh) {
      const relic = CHAPTER_LORE_RELICS[ch];
      this.loreRelicMesh.visible = !this.collectedRelicSet.has(relic.id);
    }
  }

  public triggerDash(): void {
    if (this.screenState !== 'playing') return;
    if (!this.campaign.hasDashMutation) {
      this.showToast(t(this.gameSettings.language, 'toastDashLocked'));
      this.emitHUD(true);
      return;
    }
    if (this.dashCooldownTimer > 0) return;

    this.audio.unlock();
    this.clearSwimTarget();
    triggerSwimDash(this.swimState, 20.5, this._stepNoseDir);
    const boons = this.getCachedRelicBoons();
    const allyBoons = this.getCachedAllyBoons();
    this.dashBoostTimer = 0.55;
    this.dashCooldownTimer = 2.4 * boons.dashCooldownMult * allyBoons.dashCooldownMult;
    this.spawnBubbleBurst(this.playerPos, 22, 1.45);
    this.audio.playDashSurge();
    this.emitHUD(true);
  }

  public buyOrEquipSkin(skinId: GlowSkinId): { ok: boolean } {
    const lang = this.gameSettings.language;
    const res = purchaseGlowSkin(this.campaign, skinId);
    if (!res.ok) {
      this.showToast(t(lang, 'toastInsufficientPearls'));
      this.emitHUD(true);
      return { ok: false };
    }
    this.campaign = res.state;
    this.applyActiveSkinVisuals();
    this.persistCampaignSnapshot();
    this.audio.playPearlPickup();
    const skinKey =
      skinId === 'pearl'
        ? 'skinPearlName'
        : skinId === 'charcoal'
          ? 'skinCharcoalName'
          : 'skinTurquoiseName';
    this.showToast(t(lang, 'toastSkinEquipped', { name: t(lang, skinKey) }));
    this.emitHUD(true);
    return { ok: true };
  }

  public buyHideoutUpgrade(upgradeId: 'coral_veil' | 'silent_fins'): { ok: boolean } {
    const lang = this.gameSettings.language;
    const res = purchaseHideoutUpgrade(this.campaign, upgradeId);
    if (!res.ok) {
      this.showToast(t(lang, 'toastInsufficientPearls'));
      this.emitHUD(true);
      return { ok: false };
    }
    this.campaign = res.state;
    this.persistCampaignSnapshot();
    this.audio.playPearlPickup();
    this.showToast(t(lang, 'toastUpgradeActive'));
    this.emitHUD(true);
    return { ok: true };
  }

  private clearSwimTarget(): void {
    const hadTarget = this.swimTarget !== null;
    this.swimTarget = null;
    this.autopilotBestDistSq = Infinity;
    this.autopilotStallSec = 0;
    if (this.targetBeaconGroup) {
      this.targetBeaconGroup.visible = false;
    }
    if (hadTarget && !this.disposed && this.worldBootCompleted && this.screenState === 'playing') {
      this.emitHUD(true);
    }
  }

  public stopFish(showNotice = true): void {
    stopSwimMotion(this.swimState);
    this.clearSwimTarget();
    this.clearTransientInputs();
    if (showNotice && this.screenState === 'playing') {
      this.showToast(t(this.gameSettings.language, 'toastFishStopped'));
    }
    this.emitHUD(true);
  }

  public getControlSettings(): ControlSettings {
    return { ...this.controlSettings };
  }

  public updateControlSettings(patch: Partial<ControlSettings>): ControlSettings {
    this.controlSettings = saveControlSettings({
      ...this.controlSettings,
      ...patch,
    });
    this.syncControlDerivedFlags();
    this.cachedControlSettings = { ...this.controlSettings };
    if (!this.controlSettings.keyboardEnabled) {
      this.keys.clear();
    }
    if (!this.controlSettings.mouseEnabled) {
      this.isLeftMouseDown = false;
      this.isRightMouseDown = false;
      this.lmbDragExceeded = false;
      this.rmbDragExceeded = false;
      this.mouseDeltaX = 0;
      this.mouseDeltaY = 0;
      if (this.controls) this.controls.enabled = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } else if (this.controls) {
      this.controls.enabled = this.screenState === 'playing' && this.controlsActive;
    }
    if (
      this.controlSettings.mouseLookMode !== 'pointerLock' &&
      document.pointerLockElement === this.renderer.domElement
    ) {
      document.exitPointerLock?.();
    }
    if (!this.controlSettings.doubleClickMove || !this.controlSettings.mouseEnabled) {
      this.clearSwimTarget();
    }
    this.emitHUD(true);
    return { ...this.controlSettings };
  }

  public resetControlSettingsToDefault(): ControlSettings {
    this.controlSettings = resetStoredControlSettings();
    this.syncControlDerivedFlags();
    this.cachedControlSettings = { ...this.controlSettings };
    this.emitHUD(true);
    return { ...this.controlSettings };
  }

  public pauseGame(): void {
    if (this.screenState !== 'playing') return;
    this.clearTransientInputs();
    this.clearSwimTarget();
    stopSwimMotion(this.swimState);
    if (this.controls) {
      this.controls.enabled = false;
    }
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.syncBodyState('paused');
    this.audio.setPaused(true);
    this.emitHUD(true);
  }

  public resumeGame(): void {
    if (this.screenState !== 'paused') return;
    window.focus();
    this.lastTimeMs = performance.now();
    this.clearTransientInputs();
    this.syncBodyState('playing');
    this.audio.setPaused(false);
    this.emitHUD(true);
  }

  public returnToTitle(): void {
    const canSuspend =
      (this.screenState === 'playing' || this.screenState === 'paused') &&
      this.outcome === null;
    if (canSuspend) {
      this.suspendedBattle = this.captureSuspendedBattle();
    } else if (this.screenState === 'gameover') {
      this.suspendedBattle = null;
    }

    this.clearTransientInputs();
    this.clearSwimTarget();
    stopSwimMotion(this.swimState);
    if (this.controls) {
      this.controls.enabled = false;
    }

    if (this.activeSceneChapter !== 1) {
      this.switchToChapterScene(1, true);
    }

    if (!this.suspendedBattle) {
      const saved = loadSaveData();
      const restored = saved ? createCampaignFromSave(saved, 1) : createCampaignState(1);
      this.resetChapterState(false, restored, 1);
    } else {
      // Keep Title backdrop visually clean (Mildred + egg showcase) while preserving suspendedBattle
      this.activeShelters = CHAPTER_1_SHELTERS;
      this.activePearls = CHAPTER_1_PEARLS;
      if (this.activeSceneChapter === 1 && !this.npcs.length) {
        this.npcs = createNPCsForChapter(1);
      }
      this.eggMesh.visible = true;
      this.carriedEggRig.visible = false;
    }

    this.applyActiveSkinVisuals();
    this.cameraOffset = createDefaultCameraOffset();
    this.startFlythroughTimer = 0;
    this.heroPlayfulTimer = 0;
    if (this.titleSquidFleeTimeoutId) {
      window.clearTimeout(this.titleSquidFleeTimeoutId);
      this.titleSquidFleeTimeoutId = 0;
    }
    this.titleSquidFleeing = false;
    this.titleSquidFleeTimer = 0;
    this.titleSquidHovered = false;
    this.titleSquidHoverScale = 1.0;
    if (this.titleSquidGroup) {
      this.titleSquidGroup.visible = true;
      this.titleSquidGroup.scale.setScalar(1);
    }
    if (this.titleSquidInkMesh) {
      this.titleSquidInkMesh.visible = false;
    }
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.lastTimeMs = performance.now();
    this.audio.clearManualMusicOverride();
    this.audio.setAmbientHush01(0);
    this.syncBodyState('title');
    this.updateTitleStage(0.016);
    this.audio.setPaused(false);
    this.renderImmediateSceneFrame();
    this.emitHUD(true);
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHUD(true);
  }

  public toggleMusicPlay(): void {
    this.audio.toggleMusicPlay();
    this.emitHUD(true);
  }

  public nextMusicTrack(): void {
    this.audio.nextMusicTrack();
    this.emitHUD(true);
  }

  public prevMusicTrack(): void {
    this.audio.prevMusicTrack();
    this.emitHUD(true);
  }

  public selectMusicTrack(index: number): void {
    this.audio.selectMusicTrack(index, true);
    this.emitHUD(true);
  }

  public getActiveMusicState(): {
    state: MusicStateId;
    trackId: string;
    manualOverride: boolean;
  } {
    return {
      state: this.activeMusicState,
      trackId: this.audio.getActiveTrackId(),
      manualOverride: this.audio.isManualMusicOverrideActive(),
    };
  }

  public playUiHover(): void {
    this.audio.playUiHover();
  }

  public playUiClick(): void {
    this.audio.playUiClick();
  }

  public syncExternalState(state: {
    isMobile?: boolean;
    inputMode?: 'touch' | 'keyboard';
    reducedEffects?: boolean;
  }): void {
    if (typeof state.isMobile === 'boolean') {
      this.externalMobileMode = state.isMobile;
    }
    if (state.inputMode === 'touch' || state.inputMode === 'keyboard') {
      this.activeInputMode = state.inputMode;
      if (state.inputMode === 'touch') {
        this.clearTransientInputs();
      } else {
        this.virtualStickX = 0;
        this.virtualStickY = 0;
        this.virtualAscend = false;
        this.virtualDescend = false;
      }
    }
    if (typeof state.reducedEffects === 'boolean') {
      this.externalReducedEffects = state.reducedEffects;
      if (this.planktonPoints?.geometry) {
        const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
        const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
        this.planktonPoints.geometry.setDrawRange(
          0,
          computePlanktonDrawBudget(qual, this.isSoftwareGl, reducedFx),
        );
      }
    }
  }

  public setVirtualMoveInput(
    x: number,
    y: number,
    ascend = false,
    descend = false,
  ): void {
    this.virtualStickX = Math.max(-1, Math.min(1, x));
    this.virtualStickY = Math.max(-1, Math.min(1, y));
    this.virtualAscend = ascend;
    this.virtualDescend = descend;
    if ((Math.abs(x) > 0.1 || Math.abs(y) > 0.1) && this.swimTarget !== null) {
      this.clearSwimTarget();
    }
  }

  public interactNearestObject(): void {
    if (this.screenState !== 'playing') return;
    this.audio.unlock();
    // Look ahead from center reticle for touch "Interact" button
    const rect = this.renderer.domElement.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    this.interactAtScreenPoint(cx, cy);
  }

  public updateGameSettings(patch: Partial<GameSettings>): GameSettings {
    const prevQuality = this.gameSettings.graphicsQuality;
    const prevLang = this.gameSettings.language;
    this.gameSettings = saveGameSettings(
      { ...this.gameSettings, ...patch },
      undefined,
      SUPPORTED_LANGUAGE_IDS,
    );
    this.cachedGameSettings = { ...this.gameSettings };
    this.audio.setVolumes(this.gameSettings.musicVolume, this.gameSettings.sfxVolume);

    if (patch.graphicsQuality && patch.graphicsQuality !== prevQuality && this.worldBootCompleted) {
      this.applyGraphicsQualitySettings(true);
    } else if (patch.language && patch.language !== prevLang && this.worldBootCompleted) {
      this.refreshInteractableLabels();
    }
    this.emitHUD(true);
    return { ...this.gameSettings };
  }

  private syncPixelRatio(dpr: number): void {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(dpr);
    if (this.composer && typeof this.composer.setPixelRatio === 'function') {
      this.composer.setPixelRatio(dpr);
    }
    if (this.planktonMat?.uniforms.uPixelRatio) {
      this.planktonMat.uniforms.uPixelRatio.value = dpr;
    }
  }

  private applyGraphicsQualitySettings(rebuildChapter: boolean): void {
    this.callWaveIdleApplied = false;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    if (this.renderer) {
      const nextDpr = computeEffectivePixelRatio(qual, {
        devicePixelRatio: window.devicePixelRatio || 1,
        adaptiveScale: this.adaptiveDprScale,
        isSoftwareGl: this.isSoftwareGl,
        runtimePostProcessBlocked: this.runtimePostProcessBlocked,
        hasParallelShaderCompile: this.hasParallelShaderCompile,
      });
      this.syncPixelRatio(nextDpr);
      const shadowsOn = !this.isSoftwareGl && qual.shadows;
      this.renderer.shadowMap.enabled = shadowsOn;
      this.renderer.shadowMap.autoUpdate = shadowsOn;
      if (this.sunDirLight && !this.isSoftwareGl) {
        this.sunDirLight.castShadow = qual.shadows;
        this.sunDirLight.shadow.radius = qual.id === 'ultra' ? 3.0 : 1.5;
        if (this.sunDirLight.shadow.mapSize.width !== qual.shadowMapSize) {
          this.sunDirLight.shadow.mapSize.set(qual.shadowMapSize, qual.shadowMapSize);
          this.sunDirLight.shadow.map?.dispose();
          this.sunDirLight.shadow.map = null;
          this.lastShadowSnapZ = Number.NaN;
        }
      }
    }
    if (this.scene) {
      this.scene.environmentIntensity = qual.envMapIntensity;
      for (let i = 0; i < this.secondaryLights.length; i++) {
        this.secondaryLights[i].visible = qual.extraPointLights;
      }
    }
    if (this.camera) {
      this.camera.far = qual.cameraFar;
      this.camera.updateProjectionMatrix();
    }
    const baseCausticStrength = this.getLightingForChapter(this.activeSceneChapter).caustic;
    this.causticStrengthUniform.value = qual.causticsEnabled ? baseCausticStrength : 0;
    this.applyGodRaysForChapter(this.activeSceneChapter, qual.causticsEnabled);
    if (this.fireflySquidSchool.length > 0) {
      const maxSq = Math.round(this.fireflySquidSchool.length * qual.ambientActorFraction);
      for (let i = 0; i < this.fireflySquidSchool.length; i++) {
        const sq = this.fireflySquidSchool[i];
        sq.group.visible = i < maxSq;
        if (sq.glowLight) sq.glowLight.visible = qual.extraPointLights;
      }
    }
    if (this.ambientFishSchool.length > 0) {
      const maxFish = Math.round(this.ambientFishSchool.length * qual.ambientActorFraction);
      for (let i = 0; i < this.ambientFishSchool.length; i++) {
        this.ambientFishSchool[i].group.visible = i < maxFish;
      }
    }
    if (this.planktonPoints?.geometry) {
      const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
      this.planktonPoints.geometry.setDrawRange(
        0,
        computePlanktonDrawBudget(qual, this.isSoftwareGl, reducedFx),
      );
    }
    if (rebuildChapter) {
      this.disposeParkedChapterPool();
      this.buildChapterScene(this.activeSceneChapter);
      this.applyActiveSkinVisuals();
    }
  }

  private refreshInteractableLabels(): void {
    const lang = this.gameSettings.language;
    const ch = this.activeSceneChapter;
    for (let i = 0; i < this.interactiveObjects.length; i++) {
      const obj = this.interactiveObjects[i];
      const meta = obj.userData?.interactable as InteractableMeta | undefined;
      if (!meta) continue;
      if (meta.type === 'pearl') meta.label = t(lang, 'labelPearl');
      else if (meta.type === 'lore_relic') meta.label = t(lang, 'labelLoreRelic');
      else if (meta.type === 'abyssal_shrine') meta.label = t(lang, 'labelAbyssalShrine');
      else if (meta.type === 'ch1_anomaly_stone') meta.label = t(lang, 'labelCh1AnomalyStone');
      else if (meta.type === 'mug') meta.label = t(lang, 'labelBorisMug');
      else if (meta.type === 'scrap') meta.label = t(lang, 'labelScrapShard');
      else if (meta.type === 'whale_container') meta.label = t(lang, 'labelWhaleContainer');
      else if (meta.type === 'gate_lever') meta.label = t(lang, 'labelGateLever');
      else if (meta.type === 'crane_lever') meta.label = t(lang, 'labelCraneLever');
      else if (meta.type === 'charybdis_lever') meta.label = t(lang, 'labelCharybdisLever');
      else if (meta.type === 'lure_pearl') meta.label = t(lang, 'labelLuminaryPearl');
      else if (meta.type === 'ch5_lever' || meta.type === 'ch7_lever') {
        meta.label = t(lang, 'labelVentGateLever');
      } else if (meta.type === 'egg_altar') meta.label = t(lang, 'labelEggAltar');
      else if (meta.type === 'whale_valve') meta.label = t(lang, 'labelWhaleValve');
      else if (meta.type === 'ch8_lever') meta.label = t(lang, 'labelShortcutLever');
      else if (meta.type === 'ch9_lever') meta.label = t(lang, 'labelBulkheadLever');
      else if (meta.type === 'ch11_lever') meta.label = t(lang, 'labelBathyscapheLever');
      else if (meta.type === 'ch12_lever') meta.label = t(lang, 'labelRiftLever');
      else if (meta.type === 'ch13_duet_crystal') meta.label = t(lang, 'labelSchoolDuetCrystal');
      else if (meta.type === 'ch14_lever') meta.label = t(lang, 'labelLighthouseLever');
      else if (meta.type === 'temple_altar') meta.label = t(lang, 'labelTempleHeartAltar');
      else if (meta.type === 'net') meta.label = t(lang, 'labelNet');
      else if (meta.type === 'shelter') {
        meta.label = t(
          lang,
          ch === 11 || ch === 12
            ? 'labelIceCaveShelter'
            : ch === 4 || ch === 5 || ch === 7 || ch === 14
              ? 'labelVertebraShelter'
              : ch === 3 || ch === 8
                ? 'labelKelpShelter'
                : ch === 2 || ch === 9
                  ? 'labelCrateShelter'
                  : 'labelCoralShelter',
        );
      } else if (meta.type === 'egg') {
        meta.label =
          obj === this.eggMesh
            ? t(lang, 'labelEgg')
            : t(
                lang,
                ch === 15
                  ? 'labelTemplePortal'
                  : ch === 14
                    ? 'labelLighthousePortal'
                    : ch === 13
                      ? 'labelSchoolPortal'
                      : ch === 12
                        ? 'labelRiftPortal'
                        : ch === 11
                          ? 'labelGlacialPortal'
                          : ch === 10
                            ? 'labelHatchlingSanctuary'
                            : ch === 9
                              ? 'labelSurfacePortal'
                              : ch === 8
                                ? 'labelLinerPortal'
                                : ch === 7
                                  ? 'labelRebellionPortal'
                                  : ch === 6
                                    ? 'labelAscentPortal'
                                    : ch === 5
                                      ? 'labelHeartPortal'
                                      : ch === 4
                                        ? 'labelVentPortal'
                                        : ch === 3
                                          ? 'labelGraveyardPortal'
                                          : ch === 2
                                            ? 'labelKelpPortal'
                                            : 'labelCrevicePortal',
              );
      } else if (meta.type === 'npc' && meta.id) {
        meta.label = this.getLocalizedNpcName(meta.id, meta.label);
      }
    }
  }

  private getLocalizedNpcName(id: string, fallback: string): string {
    const lang = this.gameSettings.language;
    if (id === 'mildred') return t(lang, 'npcMildredName');
    if (id === 'panic_shrimps') return t(lang, 'npcShrimpsName');
    if (id === 'boris') return t(lang, 'npcBorisName');
    if (id === 'pafnutiy') return t(lang, 'npcPafnutiyName');
    if (id === 'hermit_crabs') return t(lang, 'npcHermitCrabsName');
    if (id === 'critic_crabs') return t(lang, 'npcCriticCrabsName');
    if (id === 'glafira') return t(lang, 'npcGlafiraName');
    if (id === 'queen_angler') return t(lang, 'npcQueenName');
    if (id === 'young_whale') return t(lang, 'npcYoungWhaleName');
    if (id === 'kesha') return t(lang, 'npcKeshaName');
    return fallback;
  }

  private fillNpcLineTuple(line1: string, line2: string): [string, string] {
    _npcLineTupleScratch[0] = line1;
    _npcLineTupleScratch[1] = line2;
    return _npcLineTupleScratch;
  }

  private getLocalizedNpcLines(npc: NPCData): [string, string] {
    const lang = this.gameSettings.language;
    if (npc.chapter >= 5) {
      if (lang === 'ru' || lang === 'uk') {
        return npc.activeText;
      }
      const isDoneOrPanic =
        npc.id === 'queen_angler'
          ? npc.chapter === 6
            ? this.ch6EggReclaimed
            : npc.chapter === 15
              ? Boolean(this.campaign.chosenEnding)
              : this.ch5GateOpen
          : npc.id === 'young_whale'
            ? npc.chapter === 12
              ? this.ch12GateOpen
              : this.ch7WhaleFreed
            : npc.id === 'boris'
              ? npc.chapter === 11
                ? this.ch11GateOpen
                : npc.chapter === 14
                  ? this.ch14BeaconLit
                  : this.ch8ShortcutOpen
              : npc.id === 'kesha'
                ? npc.chapter === 14
                  ? this.ch14BeaconLit
                  : this.ch9BulkheadOpen
                : npc.id === 'mildred'
                  ? npc.chapter === 13
                    ? this.ch13DuetDone
                    : npc.chapter === 15
                      ? Boolean(this.campaign.chosenEnding)
                      : false
                  : npc.id === 'pafnutiy'
                    ? this.pafnutiySwellTimer > 0
                    : npc.id === 'panic_shrimps'
                      ? this.simTimeSec < npc.hiddenUntilSec
                      : false;
      return getLocalizedChapterNpcText(
        npc.chapter,
        npc.id,
        isDoneOrPanic,
        lang,
        npc.activeText,
      );
    }
    if (npc.id === 'mildred') {
      const sFlags = getSilenceMemoryFlags(this.campaign.oceanMemory);
      if (this.activeSceneChapter === 1 && (sFlags.mildredMimicryDetected || sFlags.mildredMimicryResolved)) {
        return this.fillNpcLineTuple(
          t(lang, 'npcMildredKnowsMimicry1'),
          t(lang, 'npcMildredKnowsMimicry2'),
        );
      }
      if (this.activeSceneChapter === 1 && !this.openingMildredShown) {
        return this.fillNpcLineTuple(t(lang, 'npcMildredAnomaly1'), t(lang, 'npcMildredAnomaly2'));
      }
      return this.fillNpcLineTuple(t(lang, 'npcMildredL1'), t(lang, 'npcMildredL2'));
    }
    if (npc.id === 'panic_shrimps') {
      const isPanic = this.simTimeSec < npc.hiddenUntilSec;
      return isPanic
        ? this.fillNpcLineTuple(t(lang, 'npcShrimpsPanic1'), t(lang, 'npcShrimpsPanic2'))
        : this.fillNpcLineTuple(t(lang, 'npcShrimpsL1'), t(lang, 'npcShrimpsL2'));
    }
    if (npc.id === 'boris') {
      const isDone =
        this.activeSceneChapter === 8 ? this.ch8ShortcutOpen : this.campaign.quests.borisMug;
      return isDone
        ? this.fillNpcLineTuple(t(lang, 'npcBorisDone1'), t(lang, 'npcBorisDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcBorisL1'), t(lang, 'npcBorisL2'));
    }
    if (npc.id === 'pafnutiy') {
      return this.pafnutiySwellTimer > 0
        ? this.fillNpcLineTuple(t(lang, 'npcPafnutiyPanic1'), t(lang, 'npcPafnutiyPanic2'))
        : this.fillNpcLineTuple(t(lang, 'npcPafnutiyL1'), t(lang, 'npcPafnutiyL2'));
    }
    if (npc.id === 'hermit_crabs') {
      return this.ch3DebrisOpen
        ? this.fillNpcLineTuple(t(lang, 'npcHermitCrabsDone1'), t(lang, 'npcHermitCrabsDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcHermitCrabsL1'), t(lang, 'npcHermitCrabsL2'));
    }
    if (npc.id === 'critic_crabs') {
      return this.ch4GateOpen
        ? this.fillNpcLineTuple(t(lang, 'npcCriticCrabsDone1'), t(lang, 'npcCriticCrabsDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcCriticCrabsL1'), t(lang, 'npcCriticCrabsL2'));
    }
    if (npc.id === 'glafira') {
      return this.fillNpcLineTuple(t(lang, 'npcGlafiraL1'), t(lang, 'npcGlafiraL2'));
    }
    if (npc.id === 'queen_angler') {
      const done =
        this.activeSceneChapter === 6 ? this.ch6EggReclaimed : this.ch5GateOpen;
      return done
        ? this.fillNpcLineTuple(t(lang, 'npcQueenDone1'), t(lang, 'npcQueenDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcQueenL1'), t(lang, 'npcQueenL2'));
    }
    if (npc.id === 'young_whale') {
      return this.ch7WhaleFreed
        ? this.fillNpcLineTuple(t(lang, 'npcYoungWhaleDone1'), t(lang, 'npcYoungWhaleDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcYoungWhaleL1'), t(lang, 'npcYoungWhaleL2'));
    }
    if (npc.id === 'kesha') {
      return this.ch9BulkheadOpen
        ? this.fillNpcLineTuple(t(lang, 'npcKeshaDone1'), t(lang, 'npcKeshaDone2'))
        : this.fillNpcLineTuple(t(lang, 'npcKeshaL1'), t(lang, 'npcKeshaL2'));
    }
    return npc.activeText;
  }

  private awakenChapterAbyssalShrine(fromCall: boolean): boolean {
    const shrine = CHAPTER_ABYSSAL_SHRINES[this.activeSceneChapter];
    const rig = this.abyssalShrineRig;
    if (!shrine || !rig || this.awakenedShrineSet.has(shrine.id)) return false;

    this.awakenedShrineSet.add(shrine.id);
    saveAwakenedShrineIds(this.awakenedShrineSet);
    this.campaign = {
      ...this.campaign,
      pearls: this.campaign.pearls + 1,
    };
    this.health = Math.min(this.maxHealth, this.health + 18);
    rig.coreMat.emissiveIntensity = 2.45;
    if (rig.beaconLight) {
      rig.beaconLight.intensity = 3.2;
    }
    this.callWaveActive = Math.max(this.callWaveActive, 0.85);
    this.callWaveIdleApplied = false;
    this.spawnBubbleBurst(rig.group.position, 18, 1.3);
    this.audio.playPearlPickup();
    triggerHitStop(this.combatFeel, 58, 0.08);
    addCameraTrauma(this.combatFeel, fromCall ? 0.32 : 0.25);
    this.persistCampaignSnapshot();

    const lang = this.gameSettings.language;
    const text = getAbyssalShrineText(shrine, lang);
    this.showToast(
      t(lang, 'toastShrineAwakened', { name: text.name, verse: text.verse }),
    );
    this.checkSecretTempleUnlock(true);
    this.emitHUD(true);
    return true;
  }

  private getUnlockedVoices(): SongVoiceId[] {
    return sanitizeUnlockedVoices(
      this.campaign.unlockedVoices,
      Math.max(this.savedHighestChapter, this.activeSceneChapter),
      this.campaign.oceanMemory,
    );
  }

  private getActiveVoice(): SongVoiceId {
    return sanitizeActiveVoice(this.campaign.activeVoice, this.getUnlockedVoices());
  }

  private activateSilenceScene(chapterId: ChapterId): void {
    const base = sanitizeSilencePresenceState(this.campaign.silencePresence);
    this.silenceState = activateSilenceForChapter(
      base,
      chapterId,
      this.campaign.oceanMemory,
      Boolean(this.campaign.ch1OpeningCompleted),
    );
    this.campaign = { ...this.campaign, silencePresence: this.silenceState };
    this.silenceLastZoneId = null;
    this.silenceEchoCueCooldownSec = 2.0;
    this.silenceSchoolDistortNotified = false;
    this.silenceStoneHintNotified = false;
    this.silenceMildredHintNotified = false;
    this.silenceNestTraceNotified = false;
    this.silencePolarHintNotified = false;
    this.ensureSilenceTraceVisuals();
    this.silenceTraceGroup.visible = chapterId === 1 || chapterId === 12;
  }

  private ensureSilenceTraceVisuals(): void {
    if (this.silenceTraceVisuals.length > 0) return;
    this.silenceTraceGroup.name = 'silence_trace_pool';
    this.scene.add(this.silenceTraceGroup);
    const outerGeo = new THREE.RingGeometry(0.95, 1.18, 28);
    const innerGeo = new THREE.RingGeometry(0.42, 0.56, 20);
    for (let i = 0; i < ALL_FALSE_ECHO_IDS.length; i++) {
      const echoId = ALL_FALSE_ECHO_IDS[i];
      const spec = FALSE_ECHO_SPECS[echoId];
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: spec.chapter === 12 ? '#b6f4ff' : '#7ae7f2',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: '#d8fbff',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(outerGeo, mat);
      ring.rotation.x = Math.PI * 0.5;
      const inner = new THREE.Mesh(innerGeo, innerMat);
      g.add(ring, inner);
      g.visible = false;
      this.silenceTraceGroup.add(g);
      this.silenceTraceVisuals.push({ echoId, group: g, ring, inner, mat, innerMat });
    }
  }

  private detectPlayerSilenceZone(): SilenceZoneId | null {
    if (this.activeSceneChapter === 1) {
      if (this.playerPos.z >= -11) return 'ch1_starting_nest';
      if (this.playerPos.x >= 3.2 && this.playerPos.z <= -30 && this.playerPos.z >= -48) {
        return 'ch1_mildred_edge';
      }
      if (this.playerPos.z <= -19 && this.playerPos.z >= -42) {
        return 'ch1_quiet_reef';
      }
      return null;
    }
    if (this.activeSceneChapter === 12) {
      if (this.playerPos.z <= -16 && this.playerPos.z >= -52) {
        return 'ch12_crystal_rift';
      }
      return null;
    }
    return null;
  }

  private grantSilenceArchiveEvidence(evidenceId: string | undefined): boolean {
    if (!evidenceId) return false;
    const res = appendArchiveEvidenceId(this.campaign.archiveEvidenceIds, evidenceId);
    if (!res.added) return false;
    this.campaign = { ...this.campaign, archiveEvidenceIds: res.ids };
    this.persistCampaignSnapshot();
    return true;
  }

  private evaluateFalseEchoesOnCall(voice: SongVoiceId): boolean {
    if (!this.silenceState.sceneActive) return false;
    const lang = this.gameSettings.language;
    const voiceRadius = SONG_VOICES[voice].radiusMeters;
    const reachSq = (voiceRadius + 3.0) * (voiceRadius + 3.0);
    let handled = false;

    for (let i = 0; i < ALL_FALSE_ECHO_IDS.length; i++) {
      const echoId = ALL_FALSE_ECHO_IDS[i];
      const spec = FALSE_ECHO_SPECS[echoId];
      if (spec.chapter !== this.activeSceneChapter) continue;
      const dx = this.playerPos.x - spec.position.x;
      const dz = this.playerPos.z - spec.position.z;
      if (dx * dx + dz * dz > reachSq) continue;

      const rt = this.silenceState.echoes[echoId];
      if (rt.resolved) continue;
      if (
        !rt.active &&
        !isFalseEchoEligible(echoId, this.campaign.oceanMemory, Boolean(this.campaign.ch1OpeningCompleted))
      ) {
        continue;
      }

      const outcome = evaluateVoiceOnFalseEcho(
        this.silenceState,
        echoId,
        voice,
        this.campaign.oceanMemory,
        Boolean(this.campaign.ch1OpeningCompleted),
      );
      if (outcome.effect === 'none' || outcome.effect === 'already_resolved') continue;

      this.silenceState = outcome.state;
      for (let m = 0; m < outcome.memoryToRecord.length; m++) {
        this.recordMemory(outcome.memoryToRecord[m]);
      }
      this.campaign = { ...this.campaign, silencePresence: this.silenceState };
      if (outcome.archiveEvidenceToGrant) {
        this.grantSilenceArchiveEvidence(outcome.archiveEvidenceToGrant);
      }

      this.audio.playSilenceTraceReveal(voice);
      const floorY = getChapterFloorHeight(this.activeSceneChapter, spec.position.x, spec.position.z);
      this.spawnBubbleBurst(
        new THREE.Vector3(spec.position.x, floorY + spec.position.yOffset, spec.position.z),
        voice === 'cry' ? 22 : voice === 'resonance' ? 14 : 8,
        voice === 'cry' ? 1.35 : 0.85,
      );

      if (outcome.predatorAlertBoost > 0 && this.squid.state !== 'stunned') {
        this.squid.distractedUntil = this.simTimeSec + 5.2;
        this.squid.distractTarget = {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
        };
        if (this.squid.state === 'patrol') {
          this.squid.stateTimer = Math.max(this.squid.stateTimer, outcome.predatorAlertBoost);
        }
        addCameraTrauma(this.combatFeel, 0.28);
      }

      if (echoId === 'fe_ch1_stone_second') {
        this.showToast(
          t(
            lang,
            voice === 'whisper'
              ? 'toastSilenceStoneWhisper'
              : voice === 'resonance'
                ? 'toastSilenceStoneResonance'
                : 'toastSilenceStoneCry',
          ),
        );
      } else if (echoId === 'fe_ch1_mildred_mimicry') {
        this.showToast(
          t(
            lang,
            voice === 'whisper'
              ? 'toastSilenceMildredWhisper'
              : voice === 'resonance'
                ? 'toastSilenceMildredResonance'
                : 'toastSilenceMildredCry',
          ),
        );
      } else if (echoId === 'fe_ch1_nest_trace') {
        this.showToast(t(lang, 'toastSilenceNestTrace'));
      } else if (echoId === 'fe_ch12_polar_memory') {
        this.showToast(
          t(
            lang,
            voice === 'whisper'
              ? 'toastSilencePolarWhisper'
              : voice === 'resonance'
                ? 'toastSilencePolarResonance'
                : 'toastSilencePolarCry',
          ),
        );
      }

      this.persistCampaignSnapshot();
      this.checkOrganicVoiceUnlocks(false, false);
      this.emitHUD(true);
      handled = true;
      break;
    }

    return handled;
  }

  private updateSilenceVisualsAndZones(dt: number): void {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;
    if (!this.silenceState.sceneActive) {
      this.silenceTraceGroup.visible = false;
      return;
    }

    if (this.silenceEchoCueCooldownSec > 0) {
      this.silenceEchoCueCooldownSec = Math.max(0, this.silenceEchoCueCooldownSec - safeDt);
    }
    this.silenceState = stepSilenceDecay(this.silenceState, safeDt);

    const curZone = this.detectPlayerSilenceZone();
    if (curZone !== this.silenceLastZoneId) {
      if (this.silenceLastZoneId) {
        this.silenceState = applySilenceTransition(
          this.silenceState,
          { kind: 'leave_zone', zoneId: this.silenceLastZoneId },
          this.campaign.oceanMemory,
          Boolean(this.campaign.ch1OpeningCompleted),
        );
      }
      if (curZone) {
        const prevVisits = this.silenceState.zones[curZone].visitCount;
        this.silenceState = applySilenceTransition(
          this.silenceState,
          { kind: prevVisits > 0 ? 'revisit_zone' : 'enter_zone', zoneId: curZone },
          this.campaign.oceanMemory,
          Boolean(this.campaign.ch1OpeningCompleted),
        );
        this.campaign = { ...this.campaign, silencePresence: this.silenceState };
      }
      this.silenceLastZoneId = curZone;
    }

    // Dosed subtle audio hint when approaching an active eligible False Echo (never constant spam)
    const lang = this.gameSettings.language;
    const isLowQual = this.gameSettings.graphicsQuality === 'low';
    this.silenceTraceGroup.visible = true;

    for (let i = 0; i < this.silenceTraceVisuals.length; i++) {
      const vis = this.silenceTraceVisuals[i];
      const spec = FALSE_ECHO_SPECS[vis.echoId];
      const rt = this.silenceState.echoes[vis.echoId];
      const eligible =
        spec.chapter === this.activeSceneChapter &&
        !rt.resolved &&
        (rt.active ||
          isFalseEchoEligible(
            vis.echoId,
            this.campaign.oceanMemory,
            Boolean(this.campaign.ch1OpeningCompleted),
          ));

      if (!eligible) {
        vis.group.visible = false;
        continue;
      }

      const floorY = getChapterFloorHeight(this.activeSceneChapter, spec.position.x, spec.position.z);
      vis.group.position.set(spec.position.x, floorY + spec.position.yOffset, spec.position.z);
      vis.group.visible = !isLowQual || rt.traceRevealed || rt.shellShattered || vis.echoId === 'fe_ch12_polar_memory';

      const baseOpacity = rt.shellShattered
        ? 0.62
        : rt.traceRevealed
          ? 0.42
          : isLowQual
            ? 0.16
            : 0.24;
      const pulse = 0.65 + 0.35 * Math.sin(this.simTimeSec * (rt.shellShattered ? 4.2 : 1.7) + i);
      vis.mat.opacity = baseOpacity * pulse;
      vis.innerMat.opacity = baseOpacity * 0.65 * (1 - pulse * 0.35);
      const scale = (rt.shellShattered ? 1.45 : 1.0) + Math.sin(this.simTimeSec * 1.1 + i) * 0.12;
      vis.ring.scale.setScalar(scale);
      vis.ring.rotation.z = this.simTimeSec * (rt.shellShattered ? 0.9 : 0.28);
      vis.inner.rotation.y = -this.simTimeSec * 0.45;
      vis.inner.rotation.z = this.simTimeSec * 0.32;

      const dist = Math.hypot(
        this.playerPos.x - spec.position.x,
        this.playerPos.z - spec.position.z,
      );
      if (dist <= spec.radiusMeters + 5.0 && this.silenceEchoCueCooldownSec <= 0) {
        const sig = resolveFalseEchoSignature(vis.echoId, this.campaign.oceanMemory);
        if (vis.echoId === 'fe_ch12_polar_memory') {
          this.audio.playPolarMimicryMotif(sig.usesReefLullabyFragment, sig.detuneCents);
          if (!this.silencePolarHintNotified) {
            this.silencePolarHintNotified = true;
            this.showToast(t(lang, 'toastSilencePolarHint'));
          }
        } else {
          this.audio.playFalseEchoSignal(spec.motif, sig.detuneCents);
          if (vis.echoId === 'fe_ch1_stone_second' && !this.silenceStoneHintNotified) {
            this.silenceStoneHintNotified = true;
            this.showToast(t(lang, 'toastSilenceStoneHint'));
          } else if (vis.echoId === 'fe_ch1_mildred_mimicry' && !this.silenceMildredHintNotified) {
            this.silenceMildredHintNotified = true;
            this.showToast(t(lang, 'toastSilenceMildredHint'));
          } else if (vis.echoId === 'fe_ch1_nest_trace' && !this.silenceNestTraceNotified) {
            this.silenceNestTraceNotified = true;
            this.showToast(t(lang, 'toastSilenceNestTrace'));
          }
        }
        this.silenceEchoCueCooldownSec = 14.5;
      }
    }

    if (
      this.activeSceneChapter === 1 &&
      !this.silenceSchoolDistortNotified &&
      computeDistortedSchoolBlend01(this.silenceState, 'ch1_quiet_reef') >= 0.48
    ) {
      this.silenceSchoolDistortNotified = true;
      this.recordMemory('ch1_reef_distortion_witnessed');
      this.showToast(t(lang, 'toastSilenceSchoolSync'));
    }
  }

  public getSilencePresenceSnapshot(): {
    activeChapter: number;
    dominantState: string;
    intensity01: number;
    hasActiveFalseEcho: boolean;
  } {
    const sum = getActiveSilenceSummary(this.silenceState);
    return {
      activeChapter: this.silenceState.activeChapter,
      dominantState: sum.dominantState,
      intensity01: sum.maxIntensity01,
      hasActiveFalseEcho: sum.hasActiveFalseEcho,
    };
  }

  private recordMemory(id: OceanMemoryEventId): boolean {
    const res = recordOceanMemoryEvent(this.campaign.oceanMemory, id, this.simTimeSec);
    if (!res.recorded) return false;
    this.silenceState = applySilenceTransition(
      this.silenceState,
      { kind: 'memory_recorded', eventId: id },
      res.state,
      Boolean(this.campaign.ch1OpeningCompleted),
    );
    this.campaign = {
      ...this.campaign,
      oceanMemory: res.state,
      silencePresence: this.silenceState,
    };
    this.persistCampaignSnapshot();
    return true;
  }

  private checkOrganicVoiceUnlocks(forceStoneWhispered = false, forceMildredWhispered = false): void {
    const unlocked = this.getUnlockedVoices();
    const sFlags = getSilenceMemoryFlags(this.campaign.oceanMemory);
    const silenceEncountered =
      sFlags.falseEchoDetected ||
      sFlags.falseEchoResolved ||
      sFlags.mildredMimicryDetected ||
      sFlags.silenceTraceFound ||
      hasOceanMemoryEvent(this.campaign.oceanMemory, 'ch1_stone_struck_by_cry');
    const newly = evaluateOrganicVoiceUnlocks({
      chapter: this.activeSceneChapter,
      playerZ: this.playerPos.z,
      currentUnlocked: unlocked,
      firstEchoDone: this.openingFirstEchoDone,
      stoneWhispered:
        forceStoneWhispered || hasOceanMemoryEvent(this.campaign.oceanMemory, 'ch1_stone_whispered'),
      mildredWhispered:
        forceMildredWhispered || hasOceanMemoryEvent(this.campaign.oceanMemory, 'ch1_mildred_whispered'),
      silenceEncountered,
    });
    if (newly.length === 0) return;

    const merged = sanitizeUnlockedVoices([...unlocked, ...newly], this.activeSceneChapter, this.campaign.oceanMemory);
    let nextMem = this.campaign.oceanMemory ?? createEmptyOceanMemory();
    for (let i = 0; i < newly.length; i++) {
      const v = newly[i];
      const evId: OceanMemoryEventId =
        v === 'resonance' ? 'voice_unlocked_resonance' : 'voice_unlocked_cry';
      nextMem = recordOceanMemoryEvent(nextMem, evId, this.simTimeSec).state;
    }
    const autoSelect = newly.includes('resonance') ? 'resonance' : this.getActiveVoice();
    this.campaign = {
      ...this.campaign,
      unlockedVoices: merged,
      activeVoice: autoSelect,
      oceanMemory: nextMem,
    };
    this.audio.playVoiceUnlockChime(newly[0]);
    this.showToast(
      t(
        this.gameSettings.language,
        newly[0] === 'resonance' ? 'voiceUnlockedResonance' : 'voiceUnlockedCry',
      ),
    );
    this.persistCampaignSnapshot();
    this.emitHUD(true);
  }

  public setVoiceWheelOpen(open: boolean): void {
    const next = Boolean(open) && this.screenState === 'playing';
    if (this.voiceWheelOpen === next) return;
    this.voiceWheelOpen = next;
    this.emitHUD(true);
  }

  public setActiveSongVoice(voice: SongVoiceId): boolean {
    const unlocked = this.getUnlockedVoices();
    if (!unlocked.includes(voice)) {
      this.showToast(t(this.gameSettings.language, 'toastVoiceLocked'));
      this.emitHUD(true);
      return false;
    }
    if (this.getActiveVoice() === voice) return true;
    this.campaign = { ...this.campaign, activeVoice: voice };
    this.audio.playUiHover();
    this.persistCampaignSnapshot();
    this.emitHUD(true);
    return true;
  }

  public cycleActiveSongVoice(delta: number): SongVoiceId {
    const unlocked = this.getUnlockedVoices();
    const cur = this.getActiveVoice();
    const next = cycleSongVoice(cur, delta, unlocked);
    if (next !== cur) {
      this.campaign = { ...this.campaign, activeVoice: next };
      this.audio.playUiHover();
      this.persistCampaignSnapshot();
      this.emitHUD(true);
    }
    return next;
  }

  public getThreeVoicesState(): {
    activeVoice: SongVoiceId;
    unlockedVoices: SongVoiceId[];
    voiceWheelOpen: boolean;
  } {
    return {
      activeVoice: this.getActiveVoice(),
      unlockedVoices: this.getUnlockedVoices(),
      voiceWheelOpen: this.voiceWheelOpen,
    };
  }

  private investigateCh1AnomalyStone(fromCall: boolean, voice: SongVoiceId = 'resonance'): boolean {
    if (this.activeSceneChapter !== 1 || !this.ch1AnomalyStoneRig) return false;
    const lang = this.gameSettings.language;
    const rigPos = this.ch1AnomalyStoneRig.group.position;
    this.openingEchoTrailAgeSec = 0;

    if (fromCall && voice === 'whisper') {
      const added = this.recordMemory('ch1_stone_whispered');
      this.spawnBubbleBurst(rigPos, 9, 0.72);
      this.callWaveActive = Math.max(this.callWaveActive, 0.75);
      this.callWaveIdleApplied = false;
      this.audio.playOceanMemoryChime();
      this.showToast(t(lang, 'toastStoneWhisper'));
      if (added) {
        this.checkOrganicVoiceUnlocks(true, false);
      }
      this.emitHUD(true);
      return added;
    }

    if (fromCall && voice === 'cry') {
      const added = this.recordMemory('ch1_stone_struck_by_cry');
      this.spawnBubbleBurst(rigPos, 24, 1.35);
      this.callWaveActive = Math.max(this.callWaveActive, 1.0);
      this.callWaveIdleApplied = false;
      addCameraTrauma(this.combatFeel, 0.34);
      this.showToast(t(lang, 'toastStoneCry'));
      this.emitHUD(true);
      return added;
    }

    // Resonance (or direct inspection click): awakens the stone & grants Archive Evidence #01
    const res = appendArchiveEvidenceId(
      this.campaign.archiveEvidenceIds,
      CH1_EVIDENCE_SILENT_SECOND_ID,
    );
    this.recordMemory('ch1_stone_awakened');
    this.spawnBubbleBurst(rigPos, fromCall ? 18 : 12, 1.05);
    this.callWaveActive = Math.max(this.callWaveActive, 0.85);
    this.callWaveIdleApplied = false;

    if (res.added) {
      this.campaign = {
        ...this.campaign,
        archiveEvidenceIds: res.ids,
      };
      this.audio.playOpeningEchoResponse();
      this.ch1AnomalyMusicTimer = 14.0;
      triggerHitStop(this.combatFeel, 48, 0.08);
      addCameraTrauma(this.combatFeel, 0.24);
      this.persistCampaignSnapshot();
      this.showToast(t(lang, 'toastCh1ArchiveFound'));
    } else {
      this.audio.playVoicePing('resonance', this.campaign.phase);
      this.showToast(t(lang, 'toastCh1ArchiveAlready'));
    }
    this.emitHUD(true);
    return res.added;
  }

  /**
   * Single unified Song / Call validation gate shared by keyboard, mouse, touch,
   * gamepad, and triggerEchoScan(). No path may bypass cooldown.
   */
  public triggerCall(voiceOverride?: SongVoiceId): void {
    if (this.screenState !== 'playing') return;
    this.audio.unlock();
    const unlocked = this.getUnlockedVoices();
    const voice: SongVoiceId =
      voiceOverride && unlocked.includes(voiceOverride)
        ? voiceOverride
        : this.getActiveVoice();
    const voiceSpec = SONG_VOICES[voice];

    const diffCfg = DIFFICULTY_PRESETS[this.gameSettings.difficulty];
    const baseCooldown = getCallCooldownSec(this.campaign.phase) * diffCfg.callCooldownMult;
    const effectiveCooldown = resolveVoiceCooldownSec(
      baseCooldown,
      voice,
      this.campaign.phase === 'ASCENT',
    );
    if (this.simTimeSec - this.campaign.lastCallTimeSec < effectiveCooldown) return;

    // In ASCENT (15s cap) keep emitCall stun semantics intact; otherwise stamp lastCallTimeSec directly
    let stunDurationSec = 0;
    if (this.campaign.phase === 'ASCENT') {
      const res = emitCall(this.campaign, this.simTimeSec);
      if (!res.fired) return;
      this.campaign = res.state;
      // Only Cry / Resonance trigger defensive stun pulse in Ascent; Whisper stays stealthy
      stunDurationSec = voice === 'whisper' ? 0 : res.stunDurationSec;
    } else {
      this.campaign = { ...this.campaign, lastCallTimeSec: this.simTimeSec };
    }

    this.lastVoiceUsed = voice;
    this.audio.playVoicePing(voice, this.campaign.phase);
    this.callWaveActive = 1.0;
    this.callWaveIdleApplied = false;
    this.callSonarTimer = voiceSpec.waveDurationSec;
    this.callReactionTimer = voiceSpec.waveDurationSec;
    this.voiceSquidAlertMult = voiceSpec.predatorAlertMult;
    this.voiceSquidAlertTimer = voice === 'cry' ? 5.5 : voice === 'whisper' ? 3.5 : 3.2;

    if (voice === 'cry') {
      triggerFovKick(this.combatFeel, 2.8);
      addCameraTrauma(this.combatFeel, 0.22);
    } else if (voice === 'resonance') {
      triggerFovKick(this.combatFeel, 1.9);
    } else {
      triggerFovKick(this.combatFeel, 0.8);
    }

    const resonanceActive =
      voice === 'resonance' && (this.ch6EggReclaimed || this.activeSceneChapter >= 6);
    this.eggResonanceTimer = resonanceActive ? 4.5 : voice === 'whisper' ? 1.5 : 2.5;
    if (this.callWaveMat) {
      this.callWaveMat.color.set(
        voice !== 'resonance'
          ? voiceSpec.ringColorHex
          : this.activeSceneChapter === 11 || this.activeSceneChapter === 12
            ? '#8beeff'
            : this.activeSceneChapter === 14
              ? '#ffe082'
              : this.activeSceneChapter === 5
                ? '#ffb36b'
                : this.activeSceneChapter >= 7
                  ? '#74fff0'
                  : voiceSpec.ringColorHex,
      );
    }
    this.callWaveRing.position.copy(this.playerPos);
    this.callWaveRing.scale.setScalar(voiceSpec.ringScaleStart);
    this.spawnBubbleBurst(this.playerPos, voiceSpec.particleCount, voice === 'cry' ? 1.45 : voice === 'whisper' ? 0.65 : 1.1);

    const lang = this.gameSettings.language;
    const allyBoons = this.getCachedAllyBoons();
    const eggTargetZ =
      this.activeSceneChapter === 6 && !this.ch6EggReclaimed
        ? CHAPTER_6_EGG_ALTAR_POS.z
        : this.activeSceneChapter === 15
          ? CHAPTER_15_TEMPLE_ALTAR_POS.z
          : -88;
    const dist = Math.max(0, Math.round(this.playerPos.z - eggTargetZ));
    this.eggEchoText = this.formatEchoText(dist);
    this.eggEchoTimer = voice === 'whisper' ? 2.6 : 3.2;

    if (this.activeSceneChapter === 8) {
      this.ch8SporeFlareTimer = voice === 'cry' ? 8.0 : 6.5;
    }

    if (
      this.activeSceneChapter === 13 &&
      this.ch13KelpDone &&
      this.ch13SlipDone &&
      !this.ch13DuetDone &&
      distanceSq3(this.playerPos, CHAPTER_13_DUET_POS) < 16 * 16
    ) {
      this.completeCh13TideSchoolLesson('duet');
    }

    // Silence Presence & False Echo voice check (Ch1 Events A/B/D + Ch12 Polar Rift)
    this.evaluateFalseEchoesOnCall(voice);
    if (this.silenceLastZoneId) {
      this.silenceState = applySilenceTransition(
        this.silenceState,
        { kind: 'voice', zoneId: this.silenceLastZoneId, voice },
        this.campaign.oceanMemory,
        Boolean(this.campaign.ch1OpeningCompleted),
      );
      this.campaign = { ...this.campaign, silencePresence: this.silenceState };
    }

    // Chapter 1 Reef Fish School reaction (real movement mode!)
    if (this.activeSceneChapter === 1 && this.ambientFishSchool.length > 0) {
      if (voice === 'resonance') {
        this.voiceSchoolMode = 'soothed';
        this.voiceSchoolTimer = 6.0;
        this.voiceSchoolOrigin.copy(this.playerPos);
        if (this.recordMemory('ch1_school_soothed_resonance')) {
          this.showToast(t(lang, 'toastSchoolSoothed'));
        }
      } else if (voice === 'cry') {
        this.voiceSchoolMode = 'scattered';
        this.voiceSchoolTimer = 5.5;
        this.voiceSchoolOrigin.copy(this.playerPos);
        if (this.recordMemory('ch1_school_scattered_cry')) {
          this.showToast(t(lang, 'toastSchoolScattered'));
        }
      }
    }

    // Chapter 1 NPC / Mildred real state reactions & Ally Quests
    const callReachSq = Math.pow(voiceSpec.radiusMeters * allyBoons.callRadiusMult, 2);
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (distanceSq3(this.playerPos, npc.position) >= callReachSq) continue;

      if (npc.id === 'mildred' && this.activeSceneChapter === 1) {
        if (voice === 'whisper') {
          const added = this.recordMemory('ch1_mildred_whispered');
          npc.revealed = true;
          this.showToast(t(lang, 'toastMildredWhisper'));
          if (added) this.checkOrganicVoiceUnlocks(false, true);
        } else if (voice === 'cry') {
          // Real NPC state change: Mildred retreats temporarily!
          npc.panicCount += 1;
          npc.hiddenUntilSec = this.simTimeSec + 9.0;
          npc.talkTimer = 3.2;
          npc.activeText = [
            t(lang, 'toastMildredStartled'),
            t(lang, 'npcMildredAnomaly2'),
          ];
          this.recordMemory('ch1_mildred_startled');
          this.showToast(t(lang, 'toastMildredStartled'));
        } else {
          this.recordMemory('ch1_mildred_connected');
          this.grantAllyQuest('mildred_archive');
          npc.revealed = true;
          npc.talkTimer = 5.0;
          this.showToast(t(lang, 'toastMildredResonance'));
        }
        continue;
      }

      if (npc.id === 'mildred') this.grantAllyQuest('mildred_archive');
      else if (npc.id === 'pafnutiy' && this.pafnutiySwellTimer <= 0) {
        this.grantAllyQuest('pafnutiy_lullaby');
      } else if (npc.id === 'hermit_crabs') {
        this.grantAllyQuest('hermit_resonator');
      } else if (npc.id === 'glafira') {
        this.grantAllyQuest('glafira_grotto');
      } else if (npc.id === 'boris') {
        this.grantAllyQuest('boris_battery');
      } else if (npc.id === 'queen_angler') {
        this.grantAllyQuest('queen_pact');
      } else if (npc.id === 'young_whale') {
        this.grantAllyQuest('whale_current');
      }
    }

    // Chapter 1 Rocket Squid voice reactions (Cry is NOT a universal boss stun!)
    if (this.activeSceneChapter === 1) {
      const sqDist = Math.hypot(
        this.playerPos.x - this.squid.position.x,
        this.playerPos.z - this.squid.position.z,
      );
      if (voice === 'whisper' && sqDist <= 34) {
        this.recordMemory('ch1_squid_tracked_whisper');
        this.showToast(t(lang, 'toastSquidWhisper', { dist: Math.round(sqDist) }));
      } else if (voice === 'resonance' && sqDist <= 30 && this.squid.state !== 'dash') {
        // Gentle distraction away from player when not already lunging
        const awayX = Math.max(-10, Math.min(10, this.squid.position.x + (this.squid.position.x >= this.playerPos.x ? 5.5 : -5.5)));
        this.squid.distractedUntil = this.simTimeSec + 4.2;
        this.squid.distractTarget = {
          x: awayX,
          y: this.squid.position.y,
          z: this.squid.position.z,
        };
        this.recordMemory('ch1_squid_distracted_resonance');
        this.showToast(t(lang, 'toastSquidResonance'));
      } else if (voice === 'cry' && sqDist <= 42) {
        // Draws predator attention toward player instead of giving a free stun!
        this.squid.distractedUntil = this.simTimeSec + 4.8;
        this.squid.distractTarget = {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
        };
        if (this.squid.state === 'patrol') {
          this.squid.stateTimer = Math.max(this.squid.stateTimer, 0.9);
        }
        this.recordMemory('ch1_squid_provoked_cry');
        this.showToast(t(lang, 'toastSquidCry'));
      }
    }

    if (this.activeSceneChapter === 9 && !this.keshaStunUsed) {
      let kesha: NPCData | undefined;
      for (let i = 0; i < this.npcs.length; i++) {
        if (this.npcs[i].id === 'kesha') {
          kesha = this.npcs[i];
          break;
        }
      }
      if (kesha && distanceSq3(this.playerPos, kesha.position) < 18 * 18) {
        this.keshaStunUsed = true;
        this.squid.stunTimer = Math.max(this.squid.stunTimer, 4.0);
        this.audio.playAscentStunWave();
        this.completeKeshaAlertAndOpenGate(true);
        return;
      }
    }

    let shrineAwakened = false;
    if (
      voice !== 'whisper' &&
      this.abyssalShrineRig &&
      this.abyssalShrineId &&
      !this.awakenedShrineSet.has(this.abyssalShrineId) &&
      isPointNearShrine(this.playerPos, this.abyssalShrineRig.group.position, 9.5 * allyBoons.callRadiusMult)
    ) {
      shrineAwakened = this.awakenChapterAbyssalShrine(true);
    } else if (
      this.abyssalShrineRig &&
      this.abyssalShrineId &&
      !this.awakenedShrineSet.has(this.abyssalShrineId)
    ) {
      const shrineCue = getShrineCompassCue(
        this.playerPos,
        this.abyssalShrineRig.group.position,
        voice === 'whisper' ? 44 : 32,
        _shrineCueScratch,
      );
      if (shrineCue.strength01 > 0.1) {
        this.spawnBubbleBurst(this.abyssalShrineRig.group.position, 8, 0.75);
      }
    }

    let anomalyInvestigated = false;
    if (this.activeSceneChapter === 1) {
      this.openingEchoTrailAgeSec = 0;
      if (isPointNearCh1AnomalyStone(this.playerPos)) {
        anomalyInvestigated = this.investigateCh1AnomalyStone(true, voice);
      } else if (!this.openingFirstEchoDone) {
        this.openingFirstEchoDone = true;
        this.audio.playOpeningEchoResponse();
        this.showToast(t(lang, 'toastCh1FirstEcho'));
        this.checkOrganicVoiceUnlocks(false, false);
      } else if (
        !this.openingPredatorHeardDone &&
        this.playerPos.z <= -22 &&
        this.playerPos.z >= -58 &&
        voice !== 'whisper'
      ) {
        this.openingPredatorHeardDone = true;
        this.showToast(t(lang, 'toastCh1PredatorHeard'));
      }
    }

    const chRelic = CHAPTER_LORE_RELICS[this.activeSceneChapter];
    if (stunDurationSec > 0) {
      this.squid.stunTimer = Math.max(this.squid.stunTimer, stunDurationSec);
      this.audio.playAscentStunWave();
      triggerHitStop(this.combatFeel, 55, 0.08);
      addCameraTrauma(this.combatFeel, 0.42);
      if (!shrineAwakened) {
        this.showToast(t(lang, 'toastAscentStunHit'));
      }
    } else if (!shrineAwakened && resonanceActive) {
      this.showToast(t(lang, 'toastEggResonance'));
    } else if (
      !shrineAwakened &&
      !anomalyInvestigated &&
      chRelic &&
      !this.collectedRelicSet.has(chRelic.id) &&
      this.guardianWhisperTimer <= 0 &&
      this.loreRelicMesh &&
      distanceSq3(this.playerPos, this.loreRelicMesh.position) < (voice === 'whisper' ? 24 : 18) ** 2
    ) {
      this.guardianWhisperTimer = 18;
      this.showToast(t(lang, 'toastGuardianWhisper'));
    }
    this.emitHUD(true);
  }

  private getCachedRelicBoons(): RelicBoonState {
    const relicIds = this.campaign.collectedRelicIds;
    if (this.cachedBoonIdsRef !== relicIds) {
      this.cachedBoonIdsRef = relicIds;
      getRelicBoonState(relicIds, this.cachedRelicBoons);
    }
    return this.cachedRelicBoons;
  }

  private formatEchoText(dist: number): string {
    const lang = this.gameSettings.language;
    let echoMsg = dist > 25 ? t(lang, 'echoDeep', { dist }) : t(lang, 'echoNear');
    const boons = this.getCachedRelicBoons();
    if (boons.relicSonarEnabled) {
      const cue = getRelicSonarCue(
        this.playerPos,
        this.activeSceneChapter,
        this.campaign.collectedRelicIds,
        _relicSonarCueScratch,
      );
      if (cue) {
        const dirKey =
          cue.direction === 'left'
            ? 'echoDirLeft'
            : cue.direction === 'right'
              ? 'echoDirRight'
              : cue.direction === 'behind'
                ? 'echoDirBehind'
                : 'echoDirAhead';
        echoMsg += ` · ${t(lang, 'echoRelicHint', {
          dist: cue.distanceMeters,
          dir: t(lang, dirKey),
        })}`;
      }
    }
    return echoMsg;
  }

  /**
   * Delegates strictly to triggerCall() so cooldown can NEVER be bypassed.
   */
  public triggerEchoScan(): void {
    this.triggerCall();
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    this.toastTimer = 4.0;
  }

  private tick = (): void => {
    if (this.disposed) return;

    const hasDocFocus =
      typeof document.hasFocus === 'function' ? document.hasFocus() : true;
    if (this.windowHadFocus && !hasDocFocus) {
      this.clearTransientInputs();
      this.windowHadFocus = false;
    } else if (hasDocFocus) {
      this.windowHadFocus = true;
    }

    const nowMs = performance.now();
    this.lastTickNowMs = nowMs;
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    if (this.screenState === 'title') {
      this.titleSquidClockSec += Math.min(Math.max(rawDt, 0.001), 6.0);
    }
    const maxDt = this.titleSquidFleeing
      ? 0.5
      : this.isSoftwareGl && this.screenState === 'title'
        ? 0.5
        : 0.08;
    const totalDt = Math.min(Math.max(rawDt, 0.001), maxDt);

    if (!this.isSoftwareGl && this.screenState === 'playing') {
      const frameMs = Math.min(65, Math.max(4, rawDt * 1000));
      this.frameTimeEmaMs = this.frameTimeEmaMs * 0.92 + frameMs * 0.08;
      this.adaptiveDprCounter++;
      if (this.adaptiveDprCounter >= 45) {
        this.adaptiveDprCounter = 0;
        const nextScale =
          this.frameTimeEmaMs > 30
            ? Math.max(0.72, this.adaptiveDprScale - 0.06)
            : this.frameTimeEmaMs < 18 && this.adaptiveDprScale < 1.0
              ? Math.min(1.0, this.adaptiveDprScale + 0.04)
              : this.adaptiveDprScale;
        if (Math.abs(nextScale - this.adaptiveDprScale) > 0.01) {
          this.adaptiveDprScale = nextScale;
          const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
          const nextDpr = computeEffectivePixelRatio(qual, {
            devicePixelRatio: window.devicePixelRatio || 1,
            adaptiveScale: this.adaptiveDprScale,
            isSoftwareGl: this.isSoftwareGl,
            runtimePostProcessBlocked: this.runtimePostProcessBlocked,
            hasParallelShaderCompile: this.hasParallelShaderCompile,
          });
          this.syncPixelRatio(nextDpr);
        }
      }
    }

    const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
    let feelStep: CombatFeelStepResult;
    if (this.screenState === 'playing' && !this.endingChoiceOpen) {
      feelStep = stepCombatFeel(
        this.combatFeel,
        totalDt,
        this.simTimeSec,
        reducedFx,
        _combatFeelStepScratch,
      );
    } else {
      _idleFeelStubScratch.simDt = totalDt;
      _idleFeelStubScratch.hitStopActive = false;
      _idleFeelStubScratch.shakePower = 0;
      feelStep = _idleFeelStubScratch;
    }

    let remaining = feelStep.simDt;
    while (remaining > 0.0001) {
      const stepDt = Math.min(remaining, 0.04);
      remaining -= stepDt;
      this.simTimeSec += stepDt;

      if (this.screenState === 'title') {
        this.updateTitleStage(stepDt);
      } else if (this.screenState === 'playing' && !this.endingChoiceOpen) {
        this.updatePlaying(stepDt);
      }
    }
    // Update lighting, shadows, post-process optical grading, ambient shaders, schools, and bubbles once per render frame
    if (this.screenState === 'playing') {
      this.updatePerFrameEnvironmentLighting(feelStep.simDt);
    }
    this.updateAmbientVisuals(feelStep.simDt);
    this.updateDynamicMusic(feelStep.simDt);

    const renderStartMs = performance.now();
    this.renderImmediateSceneFrame();
    const renderElapsedMs = performance.now() - renderStartMs;
    if (!this.isSoftwareGl && this.composer && !this.runtimePostProcessBlocked) {
      if (renderElapsedMs > 110) {
        this.slowFrameStreak++;
        if (this.slowFrameStreak >= 2) {
          this.runtimePostProcessBlocked = true;
          this.syncPixelRatio(1);
        }
      } else {
        this.slowFrameStreak = 0;
      }
    }

    if (nowMs - this.lastHudEmitMs > 100) {
      this.emitHUD(false);
    }

    if (this.isSoftwareGl && !this.titleSquidFleeing) {
      this.afterDraw(this.tick);
    } else if (this.isSoftwareGl && this.titleSquidFleeing) {
      this.frameId = window.setTimeout(this.tick, 16);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateDynamicMusic(dt: number): void {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.25, dt) : 0;
    if (this.screenState === 'playing' && !this.endingChoiceOpen) {
      if (this.ch1AnomalyMusicTimer > 0) {
        this.ch1AnomalyMusicTimer = Math.max(0, this.ch1AnomalyMusicTimer - safeDt);
      }
      if (this.ch1CreviceMusicTimer > 0) {
        this.ch1CreviceMusicTimer = Math.max(0, this.ch1CreviceMusicTimer - safeDt);
      }
    }

    if (this.activeSceneChapter !== 1 || this.screenState !== 'playing') {
      this.audio.setAmbientHush01(0);
    }

    const ch = this.activeSceneChapter;
    const rooms = CHAPTERS[ch]?.rooms ?? [];
    const progress01 = Math.max(0, Math.min(1, (4 - this.playerPos.z) / 92));
    const roomIdx =
      rooms.length > 0 ? Math.min(rooms.length - 1, Math.floor(progress01 * rooms.length)) : 0;
    const roomId = rooms[roomIdx] ?? '';

    const squidAlert: 'calm' | 'telegraph' | 'dash' =
      this.squid.state === 'telegraph'
        ? 'telegraph'
        : this.squid.state === 'dash'
          ? 'dash'
          : 'calm';

    const ctx = this.musicCtxScratch;
    ctx.screenState = this.screenState;
    ctx.outcome = this.outcome;
    ctx.chapter = ch;
    ctx.roomId = roomId;
    ctx.playerZ = this.playerPos.z;
    ctx.squidAlert = squidAlert;
    ctx.openingBeat = this.openingEnvelope.beat;
    ctx.openingHush01 = this.openingEnvelope.hush01;
    ctx.ch1AnomalyPulseActive = this.ch1AnomalyMusicTimer > 0;
    ctx.ch1CreviceHookActive = this.ch1CreviceMusicTimer > 0;
    ctx.ch6HeartAwakened = ch === 6 && this.ch6EggReclaimed;
    ctx.ch10HatchlingJustBorn = (ch === 10 || ch === 11) && this.hatchlingBorn;
    ctx.ch14BeaconLit = ch === 14 && this.ch14BeaconLit;
    const silenceSummary = getActiveSilenceSummary(this.silenceState);
    ctx.endingChoiceOpen = this.endingChoiceOpen;
    ctx.chosenEnding = this.campaign.chosenEnding ?? null;
    ctx.silencePresenceState = silenceSummary.dominantState;
    ctx.silenceIntensity01 = silenceSummary.maxIntensity01;

    const decision = resolveDynamicMusic(ctx, this.musicDirectorRuntime, safeDt, this.simTimeSec);
    this.activeMusicState = decision.state;
    this.audio.requestDynamicTrack(
      decision.trackId,
      decision.fadeOutSec,
      decision.fadeInSec,
      decision.resumeSavedPosition,
    );
    this.audio.setSilenceAtmosphere01(
      computeSilenceAtmosphere01(silenceSummary.dominantState, silenceSummary.maxIntensity01),
    );
    this.audio.setCallSpaceDuck01(
      computeCallMusicDuck01(this.callWaveActive, this.eggEchoTimer, this.lastVoiceUsed),
    );
    this.audio.stepMusic(safeDt);
  }

  private renderImmediateSceneFrame(): void {
    if (this.disposed || !this.renderer || !this.scene || !this.camera) return;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    if (
      this.composer &&
      qual.postProcessing &&
      !this.isSoftwareGl &&
      !this.runtimePostProcessBlocked
    ) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void): void {
    this.afterDrawCancel?.();
    this.afterDrawCancel = scheduleAfterDraw(
      this.renderer,
      () => {
        this.afterDrawCancel = null;
        if (!this.disposed) cb();
      },
      80,
    );
  }

  private applyHeroPoseToRig(
    heroPose: HeroMultiSegmentPose,
    heroFace: FacialExpressionPose,
    mood: 'calm' | 'curious' | 'talking' | 'happy' | 'sad' | 'alarmed',
    gazeYaw: number,
    gazePitch: number,
    blinkClosed01: number,
    alarmLevel: number,
    barbelExcite: number,
    jetDashBoost: number,
    resonanceLift: number,
    barbelTrailPitchBias: number,
  ): void {
    this.playerRig.midBodyGroup.rotation.y = heroPose.midSpineYaw;
    this.playerRig.pedunclePivot.rotation.y = heroPose.peduncleYaw;
    this.playerRig.tailPivot.rotation.y = heroPose.tailYaw;
    this.playerRig.headGroup.rotation.y = heroPose.headCounterYaw;
    this.playerRig.headGroup.rotation.x = heroPose.bodyPitch * 0.35 + heroFace.headNodX;
    this.playerRig.headGroup.rotation.z = heroFace.headTiltZ * 0.5;
    const callSing01 = this.callWaveActive > 0 ? Math.min(1, this.callWaveActive * 1.4) : 0;
    const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
    this.playerRig.dorsalFin.rotation.y = heroPose.dorsalTilt;
    this.playerRig.dorsalFin.rotation.z =
      heroPose.dorsalWaveZ + callSing01 * 0.14 * Math.sin(this.simTimeSec * 9.0);
    this.playerRig.leftFinGroup.rotation.z = heroPose.pectoralLeftRoll;
    this.playerRig.leftFinGroup.rotation.y = heroPose.pectoralSweepYaw;
    this.playerRig.rightFinGroup.rotation.z = heroPose.pectoralRightRoll;
    this.playerRig.rightFinGroup.rotation.y = -heroPose.pectoralSweepYaw;
    for (let f = 0; f < this.playerRig.leftFinRays.length; f++) {
      this.playerRig.leftFinRays[f].rotation.z = 1.15 + f * 0.12 - heroPose.finRayAngles[f];
    }
    for (let f = 0; f < this.playerRig.rightFinRays.length; f++) {
      this.playerRig.rightFinRays[f].rotation.z = -1.15 - f * 0.12 + heroPose.finRayAngles[f];
    }
    for (let pIdx = 0; pIdx < this.playerRig.pelvicFins.length; pIdx++) {
      this.playerRig.pelvicFins[pIdx].rotation.x =
        heroPose.pelvicTrimPitch + Math.sin(this.simTimeSec * 4.2 + pIdx) * 0.14;
    }
    for (let bIdx = 0; bIdx < this.playerRig.chinBarbels.length; bIdx++) {
      const side = bIdx === 0 ? -1 : 1;
      this.playerRig.chinBarbels[bIdx].rotation.z =
        side * (0.24 + callSing01 * 0.08) + heroPose.barbelSway * 0.65 * barbelExcite;
      this.playerRig.chinBarbels[bIdx].rotation.x =
        Math.PI * 0.72 +
        barbelTrailPitchBias +
        Math.abs(heroPose.barbelSway) * 0.35 * barbelExcite;
    }
    this.playerRig.leftGill.rotation.y =
      -Math.PI / 2 - heroPose.gillFlare * (1 + jetDashBoost * 0.28 + resonanceLift);
    this.playerRig.rightGill.rotation.y =
      Math.PI / 2 + heroPose.gillFlare * (1 + jetDashBoost * 0.28 + resonanceLift);
    this.playerRig.upperLip.position.y = -0.02 + heroPose.upperLipLift * 0.08 + callSing01 * 0.02;
    this.playerRig.upperLip.scale.x = 1.02 + heroPose.lipSmile * 0.14;
    this.playerRig.jawPivot.rotation.x = heroPose.jawDropRad + callSing01 * 0.11;
    if (this.playerRig.lureMat) {
      const lureBreath = reducedFx ? 0 : Math.sin(this.simTimeSec * 2.6) * 0.22;
      const slipBoost = this.slipstreamBoostTimer > 0 ? Math.min(1, this.slipstreamBoostTimer) * 0.45 : 0;
      const openingGlow = this.activeSceneChapter === 1 ? this.openingEnvelope.heroGlowBoost01 * 1.15 : 0;
      this.playerRig.lureMat.emissiveIntensity =
        1.55 + lureBreath + callSing01 * 0.95 + slipBoost + openingGlow + resonanceLift * 0.5;
    }

    _eyeOptsScratch.mood = mood;
    _eyeOptsScratch.talk01 = callSing01;
    _eyeOptsScratch.squint01 = heroFace.lidSquint01;
    _eyeOptsScratch.saccadeYaw = heroFace.saccadeYaw;
    _eyeOptsScratch.saccadePitch = heroFace.saccadePitch;
    updateExpressiveEyePair(
      this.playerRig.eyes,
      blinkClosed01,
      gazeYaw,
      gazePitch,
      alarmLevel,
      _eyeOptsScratch,
    );
  }

  private updateTitleStage(dt: number): void {
    const tSec = this.simTimeSec;
    this.heroPlayfulTimer = Math.max(0, this.heroPlayfulTimer - dt);

    const playSpin =
      this.heroPlayfulTimer > 0
        ? Math.sin((1 - this.heroPlayfulTimer / 1.05) * Math.PI * 2) * Math.PI * 2
        : 0;
    const playHop =
      this.heroPlayfulTimer > 0
        ? Math.sin((1 - this.heroPlayfulTimer / 1.05) * Math.PI) * 0.65
        : 0;

    this.playerPos.set(
      Math.sin(tSec * 0.5) * 0.6,
      3.0 + Math.sin(tSec * 1.1) * 0.3 + playHop,
      4.0,
    );
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.set(
      0.04 * Math.sin(tSec),
      Math.PI * 0.64 + Math.sin(tSec * 0.4) * 0.18,
      playSpin,
    );
    const titleHeroPose = computeHeroMultiSegmentPose(
      this.heroPlayfulTimer > 0 ? 7.5 : 2.2,
      0,
      0,
      tSec,
      this.heroPlayfulTimer > 0,
      this.heroPlayfulTimer > 0 ? 0.55 : 0,
      false,
      _heroPoseScratch,
    );
    const titleBarbelTrail = stepHeroSecondaryDynamics(
      this.heroDynamicsState,
      titleHeroPose,
      this.heroPlayfulTimer > 0 ? 7.5 : 2.2,
      Math.sin(tSec * 0.4) * 0.18,
      dt,
    );
    const titleMood = this.heroPlayfulTimer > 0 ? 'happy' : 'curious';
    const titleFace = computeFacialExpressionPose(
      tSec,
      0,
      this.heroPlayfulTimer > 0 ? 0.55 : 0,
      0,
      titleMood,
      0.25,
      _faceScratch,
    );
    this.applyHeroPoseToRig(
      titleHeroPose,
      titleFace,
      titleMood,
      Math.sin(tSec * 0.7) * 0.24,
      0,
      computeBlinkClosed01(tSec, 0.25, 0),
      0,
      1.0,
      this.heroPlayfulTimer > 0 ? 0.15 : 0,
      0,
      titleBarbelTrail,
    );
    if (this.playerRig.veilCloth) {
      _veilClothInputScratch.dt = dt;
      _veilClothInputScratch.simTimeSec = tSec;
      _veilClothInputScratch.swimSpeed = this.heroPlayfulTimer > 0 ? 7.5 : 2.2;
      _veilClothInputScratch.turnFlex = Math.sin(tSec * 0.4) * 0.18;
      _veilClothInputScratch.rollRad = playSpin;
      _veilClothInputScratch.pitchVel = 0;
      _veilClothInputScratch.currentX = 0;
      _veilClothInputScratch.currentY = 0;
      _veilClothInputScratch.callPulse01 = this.heroPlayfulTimer > 0 ? 0.5 : 0;
      stepVerletCloth(this.playerRig.veilCloth.state, _veilClothInputScratch);
      syncVerletClothGeometry(
        this.playerRig.veilCloth.state,
        this.playerRig.veilCloth.geometry,
      );
    }
    if (this.glbFishPivot) {
      this.glbFishPivot.position.y = Math.sin(tSec * 2.4) * 0.12;
      this.glbFishPivot.rotation.y =
        this.glbFishYawOffset + Math.sin(tSec * 3.8) * 0.1;
      this.glbFishPivot.rotation.z = Math.sin(tSec * 3.8 - 0.5) * 0.06;
    }
    this.glbFishSwim?.updateSwim(
      tSec * (this.heroPlayfulTimer > 0 ? 9.5 : 4.2),
      this.heroPlayfulTimer > 0 ? 1.1 : 0.45,
    );
    this.glbFishSwim?.updateMouthAndGill?.(titleHeroPose.mouthOpen01, tSec * 2.4);
    if (this.mildredRig && this.npcs[0]) {
      this.stepMildredRig(
        this.npcs[0],
        dt,
        tSec,
        0.45,
        1.1,
        0.9,
        0.4,
        'happy',
        true,
        Math.sin(tSec * 0.6) * 0.25,
      );
    }

    this.eggMesh.position.set(
      this.playerPos.x + 1.5,
      this.playerPos.y + 0.3 + Math.cos(tSec * 1.4) * 0.25,
      this.playerPos.z - 2.1,
    );
    const pulse =
      2.6 + Math.sin(tSec * 2.6) * 0.45 + (this.heroPlayfulTimer > 0 ? 2.2 : 0);
    this.playerRig.pointLight.intensity = pulse;
    this.glbFishSwim?.updateCallGlow(this.heroPlayfulTimer > 0 ? 1.2 : 0.15);

    // Graceful orbital drift + gentle pointer parallax framing the coral arch behind
    const camX = Math.sin(tSec * 0.15) * 2.6 - 1.4 + this.titleParallaxX * 0.9;
    const camY = 4.45 + Math.sin(tSec * 0.24) * 0.38 - this.titleParallaxY * 0.55;
    const camZ = 10.6 + Math.cos(tSec * 0.13) * 1.1;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(0.4 + this.titleParallaxX * 0.4, 2.8 - this.titleParallaxY * 0.25, -4);
    this.camera.updateMatrixWorld();

    // Update interactive 3D Library Squid button or dramatic escape trajectory
    if (this.titleSquidFleeing) {
      const wallElapsedSec =
        this.titleSquidFleeStartMs > 0
          ? (performance.now() - this.titleSquidFleeStartMs) / 1000
          : 0;
      this.titleSquidFleeTimer = Math.max(
        0,
        Math.min(
          this.titleSquidFleeTimer - dt,
          TITLE_SQUID_FLEE_DURATION_SEC - wallElapsedSec,
        ),
      );
      const elapsed = TITLE_SQUID_FLEE_DURATION_SEC - this.titleSquidFleeTimer;
      const frame = computeTitleSquidFlightFrame(
        elapsed,
        TITLE_SQUID_FLEE_DURATION_SEC,
        _titleFlightFrameScratch,
      );

      this.titleSquidGroup.visible = true;
      this.titleSquidGroup.position
        .copy(this.titleSquidFleeOrigin)
        .addScaledVector(this.titleSquidFleeRight, frame.offsetRight)
        .addScaledVector(this.titleSquidFleeUp, frame.offsetUp)
        .addScaledVector(this.titleSquidFleeFwd, frame.offsetForward);

      this.titleSquidGroup.rotation.set(
        frame.pitchRad,
        this.camera.rotation.y + Math.PI * 0.35 + frame.yawOffsetRad,
        frame.rollRad,
      );
      this.titleSquidGroup.scale.set(
        frame.squashRadial,
        frame.squashRadial,
        frame.stretchAxial,
      );
      this.titleSquidLight.intensity = frame.glowIntensity;

      this.titleSquidInkMesh.visible = frame.inkOpacity > 0.01;
      this.titleSquidInkMesh.scale.setScalar(frame.inkScale);
      this.titleSquidInkMat.opacity = frame.inkOpacity;
      this.titleSquidInkRig.wispMat.opacity = frame.inkOpacity * 0.68;
      this.titleSquidInkRig.swirlGroup.rotation.z += dt * 1.65;
      this.titleSquidInkRig.swirlGroup.rotation.y += dt * 0.95;

      this.titleSquidMixer?.update(dt * frame.animSpeedMult);
      this.titleSquidFallbackRig.tentacles.rotation.z += dt * 11;
      this.titleSquidFallbackRig.siphonMat.emissiveIntensity = frame.glowIntensity;

      this.titleSquidFleeBubbleAccum += dt;
      if (this.titleSquidFleeBubbleAccum >= 0.065) {
        this.titleSquidFleeBubbleAccum = 0;
        this.spawnBubbleBurst(this.titleSquidGroup.position, 4, 1.3);
      }

      if (frame.done) {
        this.finishTitleSquidEscape();
      }
      return;
    }

    if (this.titleSquidGroup) {
      this.titleSquidGroup.visible = true;
      this.titleSquidLight.visible = true;
      const idle = computeTitleSquidIdleFrame(
        this.titleSquidClockSec,
        this.titleSquidHovered,
        _titleIdleFrameScratch,
      );
      document.body.dataset.titleSquidPhase =
        idle.attackAdvance > 0.35
          ? 'attack'
          : idle.isAttacking
            ? 'windup'
            : idle.isSwimming
              ? 'swim'
              : 'idle';

      _vec3.set(this.titleSquidAnchorNdc.x, this.titleSquidAnchorNdc.y, 0.5).unproject(this.camera);
      _vec3.sub(this.camera.position).normalize();
      _squidCamFwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      _squidCamRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
      _squidCamUp.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();

      if (idle.isAttacking && idle.attackAdvance > 0.45 && !this.titleSquidAttackBurstFired) {
        this.titleSquidAttackBurstFired = true;
        this.spawnBubbleBurst(this.titleSquidGroup.position, 14, 1.35);
      } else if (!idle.isAttacking) {
        this.titleSquidAttackBurstFired = false;
      }

      if (idle.attackAdvance > 0.6) {
        const impactJolt = (idle.attackAdvance - 0.6) * 0.055;
        this.camera.position.x += Math.sin(tSec * 42) * impactJolt;
        this.camera.position.y += Math.cos(tSec * 37) * impactJolt * 0.7;
        this.camera.updateMatrixWorld();
      }

      _squidHomePos.copy(this.camera.position).addScaledVector(_vec3, 4.9);
      if (idle.attackAdvance < 0) {
        _squidHomePos.addScaledVector(_vec3, -idle.attackAdvance * 2.4);
      } else if (idle.attackAdvance > 0) {
        _squidAttackPos
          .copy(this.camera.position)
          .addScaledVector(_squidCamFwd, 2.08)
          .addScaledVector(_squidCamRight, 0.14)
          .addScaledVector(_squidCamUp, -0.05);
        _squidHomePos.lerp(_squidAttackPos, Math.min(1, idle.attackAdvance));
      }

      const swimDamp = 1 - Math.min(1, Math.max(0, idle.attackAdvance) * 0.94);
      this.titleSquidGroup.position
        .copy(_squidHomePos)
        .addScaledVector(_squidCamRight, idle.offsetRight * swimDamp)
        .addScaledVector(_squidCamUp, idle.offsetUp * swimDamp);

      const targetScale =
        (this.titleSquidHovered ? 1.15 : 1.0) * idle.lungeScale;
      this.titleSquidHoverScale +=
        (targetScale - this.titleSquidHoverScale) * Math.min(1, dt * 12);
      this.titleSquidGroup.scale.setScalar(this.titleSquidHoverScale);

      _squidEuler.set(idle.pitchRad, idle.yawRad, idle.rollRad);
      _squidIdleQuat.setFromEuler(_squidEuler);
      if (idle.attackAimBlend > 0.001) {
        _squidTargetAim
          .copy(this.camera.position)
          .addScaledVector(_squidCamRight, 0.22)
          .addScaledVector(_squidCamUp, 0.16)
          .sub(this.titleSquidGroup.position);
        if (_squidTargetAim.lengthSq() > 0.001) {
          _squidTargetAim.normalize();
          _squidArmDirWorld
            .copy(this.titleSquidArmForwardLocal)
            .applyQuaternion(_squidIdleQuat)
            .normalize();
          _squidDeltaQuat.setFromUnitVectors(_squidArmDirWorld, _squidTargetAim);
          _squidAttackQuat.multiplyQuaternions(_squidDeltaQuat, _squidIdleQuat);
          _squidIdleQuat.slerp(_squidAttackQuat, idle.attackAimBlend);
        }
      }
      this.titleSquidGroup.quaternion.copy(_squidIdleQuat);

      _squidFluoroBlended
        .copy(_squidFluoroCyan)
        .lerp(_squidFluoroViolet, idle.fluoroHueShift);

      // Position camera-facing fluorescent light directly in front of the squid
      _vec3B
        .copy(this.camera.position)
        .sub(this.titleSquidGroup.position);
      if (_vec3B.lengthSq() > 0.001) {
        _vec3B.normalize();
      } else {
        _vec3B.set(0, 0, 1);
      }
      this.titleSquidLight.position
        .copy(this.titleSquidGroup.position)
        .addScaledVector(_vec3B, 1.35)
        .addScaledVector(_squidCamUp, 0.26);
      this.titleSquidLight.color.copy(_squidFluoroBlended);
      this.titleSquidLight.intensity = 1.4 + idle.fluoroFlash * 3.6;

      for (let i = 0; i < this.titleSquidGlowMats.length; i++) {
        const entry = this.titleSquidGlowMats[i];
        entry.mat.emissive.copy(_squidFluoroBlended);
        entry.mat.emissiveIntensity = 0.35 + idle.fluoroFlash * 0.55;
      }
      for (let i = 0; i < this.titleSquidFluoroUniforms.length; i++) {
        const u = this.titleSquidFluoroUniforms[i];
        u.uFluoroFlash.value = idle.fluoroFlash;
        u.uFluoroColor.value.copy(_squidFluoroBlended);
        u.uFluoroPhase.value = idle.fluoroPhase;
      }

      const closeDamp = Math.max(0, idle.attackAdvance);
      const baseHalo = 2.65 + idle.phosphorPulse * 1.95;
      const haloScale =
        baseHalo * (1 - closeDamp * 0.16) * (1 + idle.tentacleFlare * 0.15);
      _vec3B.copy(this.titleSquidGroup.position).sub(this.camera.position);
      if (_vec3B.lengthSq() > 0.001) {
        _vec3B.normalize().multiplyScalar(0.16);
      } else {
        _vec3B.set(0, 0, -0.16);
      }
      this.titleSquidHaloSprite.position.copy(_vec3B).applyQuaternion(
        _squidParentInvQuat.copy(this.titleSquidGroup.quaternion).invert(),
      );
      this.titleSquidCoreSprite.position.copy(this.titleSquidHaloSprite.position);

      this.titleSquidHaloSprite.scale.set(haloScale, haloScale, 1);
      this.titleSquidHaloMat.color.copy(_squidFluoroBlended);
      this.titleSquidHaloMat.opacity = Math.min(
        0.78,
        0.22 + idle.phosphorPulse * 0.46 + (idle.isAttacking ? 0.18 : 0),
      );
      const coreScale =
        (1.35 + idle.phosphorPulse * 0.85) * (1 - closeDamp * 0.12) * (1 + idle.tentacleFlare * 0.14);
      this.titleSquidCoreSprite.scale.set(coreScale, coreScale, 1);
      this.titleSquidCoreMat.opacity = Math.min(
        0.65,
        0.16 + idle.phosphorPulse * 0.38 + (idle.isAttacking ? 0.14 : 0),
      );

      this.titleSquidMixer?.update(dt * idle.animSpeedMult);
      if (this.titleSquidModelPivot && idle.tentacleFlare > 0.005 && this.titleSquidTentacleChains.length > 0) {
        this.applyTitleSquidTentacleFlare(idle.tentacleFlare);
      }

      this.titleSquidFallbackRig.tentacles.rotation.z +=
        dt *
        (idle.isAttacking
          ? 7.5
          : idle.isSwimming
            ? 3.8
            : this.titleSquidHovered
              ? 4.8
              : 2.2);
      const fbArms = this.titleSquidFallbackRig.tentacleArms;
      const flare = idle.tentacleFlare;
      for (let i = 0; i < fbArms.length; i++) {
        const arm = fbArms[i];
        const a = (i / Math.max(1, fbArms.length)) * Math.PI * 2;
        arm.base.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0);
        arm.base.rotation.set(0, 0.08 + flare * 0.72 + Math.sin(this.simTimeSec * 3.1 + i) * 0.07, a);
        arm.mid.rotation.y = -0.26 + flare * 0.52 + Math.sin(this.simTimeSec * 4.2 + i * 1.1) * 0.14;
        arm.tip.rotation.y = -0.32 + flare * 0.45 + Math.cos(this.simTimeSec * 5.0 + i * 1.3) * 0.18;
      }
      this.titleSquidFallbackRig.siphonMat.emissiveIntensity =
        2.4 + idle.glowIntensity * 1.8;
    }
  }

  private applyTitleSquidTentacleFlare(flare: number): void {
    const chains = this.titleSquidTentacleChains;
    if (chains.length === 0) return;

    this.titleSquidGroup.updateMatrixWorld(true);
    _squidMouthCenter.set(0, 0, 0);
    for (let i = 0; i < chains.length; i++) {
      chains[i].b0.getWorldPosition(_squidBonePos0);
      _squidMouthCenter.add(_squidBonePos0);
    }
    _squidMouthCenter.divideScalar(chains.length);

    if (this.titleSquidMantleBone) {
      this.titleSquidMantleBone.getWorldPosition(_squidMantlePos);
      _squidTentacleFwd.copy(_squidMouthCenter).sub(_squidMantlePos);
    } else {
      _squidTentacleFwd
        .copy(this.titleSquidArmForwardLocal)
        .applyQuaternion(this.titleSquidGroup.quaternion);
    }
    if (_squidTentacleFwd.lengthSq() < 1e-5) {
      _squidTentacleFwd.set(0, 0, 1);
    } else {
      _squidTentacleFwd.normalize();
    }

    const angle0 = flare * 1.25;
    const angle1 = flare * 0.45;
    const angle2 = flare * -0.34;

    for (let i = 0; i < chains.length; i++) {
      const chain = chains[i];
      chain.b0.getWorldPosition(_squidBonePos0);
      chain.b1.getWorldPosition(_squidBonePos1);
      _squidBoneDir.copy(_squidBonePos1).sub(_squidBonePos0);
      if (_squidBoneDir.lengthSq() < 1e-6) continue;
      _squidBoneDir.normalize();

      _squidRadialOut.copy(_squidBonePos0).sub(_squidMouthCenter);
      const proj = _squidRadialOut.dot(_squidTentacleFwd);
      _squidRadialOut.addScaledVector(_squidTentacleFwd, -proj);
      if (_squidRadialOut.lengthSq() < 1e-5) continue;
      _squidRadialOut.normalize();

      _squidRotAxis.crossVectors(_squidBoneDir, _squidRadialOut);
      if (_squidRotAxis.lengthSq() < 1e-5) continue;
      _squidRotAxis.normalize();

      if (chain.b0.parent) {
        chain.b0.parent.getWorldQuaternion(_squidParentInvQuat).invert();
        _vec3B.copy(_squidRotAxis).applyQuaternion(_squidParentInvQuat);
        if (_vec3B.lengthSq() > 1e-6) {
          _vec3B.normalize();
          _squidDeltaQuat.setFromAxisAngle(_vec3B, angle0);
          chain.b0.quaternion.premultiply(_squidDeltaQuat);
          chain.b0.updateMatrixWorld(true);
        }
      }

      if (chain.b1.parent) {
        chain.b1.parent.getWorldQuaternion(_squidParentInvQuat).invert();
        _vec3B.copy(_squidRotAxis).applyQuaternion(_squidParentInvQuat);
        if (_vec3B.lengthSq() > 1e-6) {
          _vec3B.normalize();
          _squidDeltaQuat.setFromAxisAngle(_vec3B, angle1);
          chain.b1.quaternion.premultiply(_squidDeltaQuat);
          chain.b1.updateMatrixWorld(true);
        }
      }

      if (chain.b2 && chain.b2.parent) {
        chain.b2.parent.getWorldQuaternion(_squidParentInvQuat).invert();
        _vec3B.copy(_squidRotAxis).applyQuaternion(_squidParentInvQuat);
        if (_vec3B.lengthSq() > 1e-6) {
          _vec3B.normalize();
          _squidDeltaQuat.setFromAxisAngle(_vec3B, angle2);
          chain.b2.quaternion.premultiply(_squidDeltaQuat);
        }
      }
    }
  }

  private updatePlaying(dt: number): void {
    this.playElapsedSec += dt;
    this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
    this.mildredBumpCooldown = Math.max(0, this.mildredBumpCooldown - dt);
    this.shrimpPanicCooldown = Math.max(0, this.shrimpPanicCooldown - dt);
    this.dashBoostTimer = Math.max(0, this.dashBoostTimer - dt);
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    this.slipstreamBoostTimer = Math.max(0, this.slipstreamBoostTimer - dt);
    this.callReactionTimer = Math.max(0, this.callReactionTimer - dt);
    this.guardianWhisperTimer = Math.max(0, this.guardianWhisperTimer - dt);
    this.pafnutiySwellTimer = Math.max(0, this.pafnutiySwellTimer - dt);
    this.callSonarTimer = Math.max(0, this.callSonarTimer - dt);
    this.eggResonanceTimer = Math.max(0, this.eggResonanceTimer - dt);
    this.ch8SporeFlareTimer = Math.max(0, this.ch8SporeFlareTimer - dt);
    if (this.voiceSchoolTimer > 0) {
      this.voiceSchoolTimer = Math.max(0, this.voiceSchoolTimer - dt);
      if (this.voiceSchoolTimer === 0) this.voiceSchoolMode = 'neutral';
    }
    if (this.voiceSquidAlertTimer > 0) {
      this.voiceSquidAlertTimer = Math.max(0, this.voiceSquidAlertTimer - dt);
      if (this.voiceSquidAlertTimer === 0) this.voiceSquidAlertMult = 1.0;
    }
    if (this.activeSceneChapter === 1 && !this.getUnlockedVoices().includes('cry')) {
      this.checkOrganicVoiceUnlocks(false, false);
    }
    this.updateSilenceVisualsAndZones(dt);
    // Lightweight edge-triggered gamepad polling (LB/RB cycle voice, Y/Triangle sings)
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (pad) {
        const lb = Boolean(pad.buttons[4]?.pressed);
        const rb = Boolean(pad.buttons[5]?.pressed);
        const callBtn = Boolean(pad.buttons[3]?.pressed);
        if (lb && !this.gamepadPrevLb) this.cycleActiveSongVoice(-1);
        if (rb && !this.gamepadPrevRb) this.cycleActiveSongVoice(1);
        if (callBtn && !this.gamepadPrevCall) this.triggerCall();
        this.gamepadPrevLb = lb;
        this.gamepadPrevRb = rb;
        this.gamepadPrevCall = callBtn;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toastText = null;
    }
    if (this.eggEchoTimer > 0) {
      this.eggEchoTimer = Math.max(0, this.eggEchoTimer - dt);
      if (this.eggEchoTimer === 0) this.eggEchoText = null;
    }

    // Chapter 1 "The First Call" non-blocking opening timeline & egg choreography
    if (this.activeSceneChapter === 1 && this.screenState === 'playing') {
      if (this.openingMode !== 'skip') {
        this.openingElapsedSec += dt;
        computeOpeningEnvelope(
          this.openingElapsedSec,
          this.openingMode,
          this.openingEnvelope,
        );
        this.audio.setAmbientHush01(this.openingEnvelope.hush01);

        if (
          this.openingMode === 'full' &&
          !this.openingHushHintFired &&
          this.openingElapsedSec >= 3.8
        ) {
          this.openingHushHintFired = true;
          this.showToast(t(this.gameSettings.language, 'toastCh1HushHint'));
        }
        if (
          this.openingMode === 'full' &&
          !this.openingLowSignalFired &&
          this.openingElapsedSec >= CH1_OPENING_LOW_SIGNAL_SEC
        ) {
          this.openingLowSignalFired = true;
          this.audio.playDistantLowSignal();
        }
        if (
          this.openingMode === 'full' &&
          !this.openingLossCueFired &&
          this.openingElapsedSec >= CH1_OPENING_LOSS_CUE_SEC
        ) {
          this.openingLossCueFired = true;
          this.showToast(t(this.gameSettings.language, 'toastCh1EggLoss'));
          this.openingEchoTrailAgeSec = 0;
        }
        if (
          this.openingMode === 'full' &&
          !this.campaign.ch1OpeningCompleted &&
          this.openingElapsedSec >= CH1_OPENING_COMPLETE_SEC
        ) {
          this.silenceState = applySilenceTransition(
            this.silenceState,
            { kind: 'opening_completed' },
            this.campaign.oceanMemory,
            true,
          );
          this.campaign = {
            ...this.campaign,
            ch1OpeningCompleted: true,
            silencePresence: this.silenceState,
          };
          this.persistCampaignSnapshot();
        }
      } else {
        this.audio.setAmbientHush01(0);
      }

      if (
        !this.openingCreviceHookDone &&
        this.openingEnvelope.creviceHookReady &&
        this.playerPos.z <= CH1_CREVICE_HOOK_Z
      ) {
        this.openingCreviceHookDone = true;
        this.ch1CreviceMusicTimer = 14.0;
        this.audio.playCreviceHookChord();
        this.openingEchoTrailAgeSec = 0;
        this.showToast(t(this.gameSettings.language, 'toastCh1CreviceHook'));
      }

      if (this.openingEchoTrailAgeSec < 12) {
        this.openingEchoTrailAgeSec += dt;
      }

      if (this.mildredRig && this.npcs[0] && !this.openingMildredShown && this.npcs[0].talkTimer > 0 && this.npcs[0].talkTimer < 0.8) {
        this.openingMildredShown = true;
      }

      this.horizonLeviathanRig?.update(
        this.simTimeSec,
        this.openingEnvelope.silhouetteAlpha01,
        this.openingEnvelope.silhouetteProgress01,
      );
      this.echoMemoryTrailRig?.update(
        this.simTimeSec,
        computeEchoTrailIntensity(this.openingEchoTrailAgeSec, 6.2),
      );
      if (this.ch1AnomalyStoneRig) {
        const stoneFound = Boolean(
          this.campaign.archiveEvidenceIds?.includes(CH1_EVIDENCE_SILENT_SECOND_ID),
        );
        this.ch1AnomalyStoneRig.update(this.simTimeSec, stoneFound);
      }
    } else if (this.activeSceneChapter === 1) {
      this.audio.setAmbientHush01(0);
    }

    if (this.activeSceneChapter === 1) {
      const p = this.openingEnvelope.eggProgress01;
      const targetEggY = getChapterFloorHeight(1, 0, -88) + 2.2;
      this.eggMesh.visible = true;
      if (p < 0.999) {
        this.eggMesh.position.set(
          THREE.MathUtils.lerp(1.1, 0.0, p) + Math.sin(p * 10 + this.simTimeSec * 1.4) * (1.2 - p * 0.8),
          THREE.MathUtils.lerp(3.25, targetEggY, p) + Math.sin(this.simTimeSec * 2.1) * 0.16,
          THREE.MathUtils.lerp(1.2, -88.0, Math.pow(p, 1.18)),
        );
      } else {
        this.eggMesh.position.set(
          Math.sin(this.simTimeSec * 1.5) * 0.4,
          targetEggY + Math.sin(this.simTimeSec * 2.2) * 0.25,
          -88,
        );
      }
    } else if (this.activeSceneChapter === 6) {
      this.eggMesh.visible = !this.ch6EggReclaimed;
      if (!this.ch6EggReclaimed) {
        this.eggMesh.position.set(
          CHAPTER_6_EGG_ALTAR_POS.x + Math.sin(this.simTimeSec * 1.5) * 0.14,
          CHAPTER_6_EGG_ALTAR_POS.y + 1.35 + Math.sin(this.simTimeSec * 2.4) * 0.22,
          CHAPTER_6_EGG_ALTAR_POS.z,
        );
      }
    } else if (this.activeSceneChapter < 6) {
      this.eggMesh.visible = true;
      const targetEggY = getChapterFloorHeight(this.activeSceneChapter, 0, -88) + 2.2;
      this.eggMesh.position.set(
        Math.sin(this.simTimeSec * 1.5) * 0.4,
        targetEggY + Math.sin(this.simTimeSec * 2.2) * 0.25,
        -88,
      );
    } else {
      this.eggMesh.visible = false;
    }

    // 1. WoW-style Camera / WASD / Target-Lock swimming OR double-click autopilot
    const speedMult = getPlayerSpeedMultiplier(this.campaign);
    const mdx =
      this.controlsActive && this.controlSettings.mouseEnabled
        ? THREE.MathUtils.clamp(this.mouseDeltaX, -360, 360)
        : 0;
    const mdy =
      this.controlsActive && this.controlSettings.mouseEnabled
        ? THREE.MathUtils.clamp(this.mouseDeltaY, -360, 360)
        : 0;
    const queuedOrbitLeft =
      this.controlsActive && this.controlSettings.mouseEnabled && this.pendingOrbitLeft;
    const queuedOrbitRight =
      this.controlsActive && this.controlSettings.mouseEnabled && this.pendingOrbitRight;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.pendingOrbitLeft = false;
    this.pendingOrbitRight = false;

    _swimTuningScratch.mouseSensitivityScale = this.controlSettings.mouseSensitivity;
    _swimTuningScratch.keyTurnSpeedScale = this.controlSettings.keyboardTurnSpeed;
    _swimTuningScratch.invertMouseY = this.controlSettings.invertMouseY;
    const tuning = _swimTuningScratch;

    const kbActive = this.controlsActive && this.controlSettings.keyboardEnabled;
    const allowShiftDescend = this.allowShiftDescendCached;
    const stickBack = this.controlsActive && this.virtualStickY > 0.35;
    const stickLeft = this.controlsActive && this.virtualStickX < -0.25;
    const stickRight = this.controlsActive && this.virtualStickX > 0.25;
    const stickFwd =
      this.controlsActive &&
      (this.virtualStickY < -0.2 ||
        (!stickBack && Math.abs(this.virtualStickX) > 0.25));
    const stickAscend = this.controlsActive && this.virtualAscend;
    const stickDescend = this.controlsActive && this.virtualDescend;
    const stickActive =
      stickFwd || stickBack || stickLeft || stickRight || stickAscend || stickDescend;
    const bridge = this.controlsActive ? this.externalBridgeKeys : _emptyBridgeKeys;

    const manualForward =
      (kbActive && this.isBoundMovementDown('forward', 'ArrowUp')) ||
      !!bridge.forward ||
      stickFwd;
    const manualBackward =
      (kbActive && this.isBoundMovementDown('backward', 'ArrowDown')) ||
      !!bridge.backward ||
      stickBack;
    const manualTurnLeft =
      (kbActive && this.isBoundMovementDown('turnLeft', 'ArrowLeft')) ||
      !!bridge.turnLeft ||
      stickLeft;
    const manualTurnRight =
      (kbActive && this.isBoundMovementDown('turnRight', 'ArrowRight')) ||
      !!bridge.turnRight ||
      stickRight;
    const manualAscend =
      (kbActive && this.isBoundMovementDown('ascend')) ||
      !!bridge.ascend ||
      stickAscend;
    const manualDescend =
      (kbActive &&
        (this.isBoundMovementDown('descend') ||
          (allowShiftDescend && this.keys.has('ShiftLeft')) ||
          this.keys.has('ControlLeft'))) ||
      !!bridge.descend ||
      stickDescend;

    const leftMouseHeld =
      this.controlsActive &&
      this.controlSettings.mouseEnabled &&
      this.isLeftMouseDown;
    const rightMouseHeld =
      this.controlsActive &&
      this.controlSettings.mouseEnabled &&
      this.isRightMouseDown;
    const bothMouseAutorun = leftMouseHeld && rightMouseHeld;

    if (this.swimTarget !== null) {
      _autopilotCancelScratch.forward = manualForward;
      _autopilotCancelScratch.backward = manualBackward;
      _autopilotCancelScratch.turnLeft = manualTurnLeft;
      _autopilotCancelScratch.turnRight = manualTurnRight;
      _autopilotCancelScratch.ascend = manualAscend;
      _autopilotCancelScratch.descend = manualDescend;
      _autopilotCancelScratch.isRightMouseDown = rightMouseHeld;
      _autopilotCancelScratch.bothMouseAutorun = bothMouseAutorun;
      _autopilotCancelScratch.stickActive = stickActive;
      if (shouldCancelAutopilotForManualInput(_autopilotCancelScratch)) {
        this.clearSwimTarget();
      }
    }

    // Validate current target lock (auto-clear if object was collected/hidden/unmounted)
    let activeTargetWorldPos: THREE.Vector3 | null = null;
    if (this.currentTarget) {
      if (this.isObjectTreeVisible(this.currentTarget)) {
        this.currentTarget.getWorldPosition(this.targetWorldPosScratch);
        activeTargetWorldPos = this.targetWorldPosScratch;
      } else {
        this.setTarget(null);
      }
    }

    computeXzCameraVectors(
      this.camera,
      this.swimState.camYaw,
      this.camForwardXZScratch,
      this.camRightXZScratch,
    );

    let swimStep: SwimMotionStepResult;

    if (this.swimTarget !== null) {
      const autoRes = stepAutopilotMotion(
        this.swimState,
        this.swimTarget,
        mdx,
        mdy,
        speedMult,
        dt,
        tuning,
        0.85,
        this._stepNoseDir,
        _autopilotStepScratch,
      );
      swimStep = autoRes;
      if (autoRes.arrived) {
        this.clearSwimTarget();
        const autoToast = t(this.gameSettings.language, 'toastAutopilot');
        if (this.toastText === autoToast) {
          this.toastText = null;
          this.toastTimer = 0;
        }
        this.emitHUD(true);
      }
    } else {
      _wowInputScratch.forward = manualForward;
      _wowInputScratch.backward = manualBackward;
      _wowInputScratch.turnLeft = manualTurnLeft;
      _wowInputScratch.turnRight = manualTurnRight;
      _wowInputScratch.ascend = manualAscend;
      _wowInputScratch.descend = manualDescend;
      _wowInputScratch.isLeftMouseDown = leftMouseHeld;
      _wowInputScratch.isRightMouseDown = rightMouseHeld;
      _wowInputScratch.queuedOrbitLeft = queuedOrbitLeft;
      _wowInputScratch.queuedOrbitRight = queuedOrbitRight;
      _wowInputScratch.alwaysMouseLook =
        this.controlsActive &&
        this.controlSettings.mouseEnabled &&
        (this.controlSettings.mouseLookMode === 'always' ||
          document.pointerLockElement === this.renderer.domElement);
      _wowInputScratch.mouseDeltaX = mdx;
      _wowInputScratch.mouseDeltaY = mdy;
      _wowInputScratch.cameraLookXZ = this.camForwardXZScratch;
      _wowInputScratch.targetPos = activeTargetWorldPos;
      swimStep = stepWowMotion(
        this.swimState,
        _wowInputScratch,
        speedMult,
        dt,
        tuning,
        this.dashBoostTimer > 0,
        this._stepNoseDir,
        _wowStepScratch,
      );
    }

    const prevPos = this._prevPosScratch;
    prevPos.x = this.playerPos.x;
    prevPos.y = this.playerPos.y;
    prevPos.z = this.playerPos.z;
    this._nextPosScratch.x = swimStep.candidatePosition.x;
    this._nextPosScratch.y = swimStep.candidatePosition.y;
    this._nextPosScratch.z = swimStep.candidatePosition.z;
    let nextPos = this._nextPosScratch;

    // Environmental forces: Ch. 5 hydrothermal vents, Ch. 7/10 updrafts, & Ch. 4/7/10 ocean side currents
    this.inUpdraftCurrent = false;
    if (this.activeSceneChapter === 5) {
      const ventCheck = sampleThermalVentHazard(
        nextPos,
        CHAPTER_5_THERMAL_VENTS,
        this.simTimeSec,
        this.hurtInvulnTimer,
        _ventCheckScratch,
      );
      if (ventCheck.pushY > 0) {
        nextPos.y += ventCheck.pushY * dt;
      }
      if (ventCheck.hitPlayer) {
        this.audio.playThermalVentBurst();
        this.handlePlayerHurt('toastVentHit');
      }
    } else if (
      this.activeSceneChapter === 7 ||
      this.activeSceneChapter === 10 ||
      this.activeSceneChapter === 13 ||
      this.activeSceneChapter === 14
    ) {
      const zones =
        this.activeSceneChapter === 7
          ? CHAPTER_7_UPDRAFT_ZONES
          : this.activeSceneChapter === 10
            ? CHAPTER_10_UPDRAFT_ZONES
            : this.activeSceneChapter === 13
              ? CHAPTER_13_UPDRAFT_ZONES
              : CHAPTER_14_UPDRAFT_ZONES;
      const updraft = sampleUpdraftCurrent(nextPos, zones, _updraftScratch);
      this.inUpdraftCurrent = updraft.inUpdraft;
      if (updraft.inUpdraft) {
        const ch14Mult =
          this.activeSceneChapter === 14 ? (this.ch14BeaconLit ? 1.15 : 0.65) : 1.0;
        nextPos.z -= updraft.boostForward * ch14Mult * dt;
        nextPos.y += updraft.boostY * ch14Mult * dt;
      }
    }

    const ch = this.activeSceneChapter;
    const allyBoons = this.getCachedAllyBoons();
    const sideCur = sampleSideCurrent(
      nextPos,
      CHAPTER_SIDE_CURRENTS[ch],
      this.simTimeSec,
      _sideCurScratch,
    );
    if (sideCur.active) {
      nextPos.x += sideCur.forceX * dt;
      nextPos.y += sideCur.forceY * dt;
    }

    // Slipstream drift rings + Acoustic-cover kelp stealth patches
    const kelpStealth = sampleKelpStealth(ch, nextPos, undefined, _kelpStealthScratch);
    this.inKelpStealthActive = kelpStealth.inKelpCover;
    this.kelpStealthNoiseMult = kelpStealth.noiseReductionMult;

    const slipstream = sampleSlipstreamRings(ch, nextPos, undefined, _slipstreamScratch);
    if (slipstream.active) {
      if (slipstream.ringId !== this.lastSlipstreamRingId) {
        this.lastSlipstreamRingId = slipstream.ringId;
        this.audio.playDashSurge();
        this.spawnBubbleBurst(this.playerPos, 12, 1.15);
        triggerFovKick(this.combatFeel, 3.2);
        triggerDirectionalRecoil(
          this.combatFeel,
          -swimStep.noseDir.x,
          -swimStep.noseDir.y * 0.4,
          -swimStep.noseDir.z,
          0.22,
        );
        addCameraTrauma(this.combatFeel, 0.14);
        this.showToast(t(this.gameSettings.language, 'toastSlipstream'));
      }
      this.slipstreamBoostTimer = Math.max(this.slipstreamBoostTimer, 1.35);
      const boostDist =
        Math.max(3.5, slipstream.boostSpeed - swimStep.speed) *
        allyBoons.slipstreamBoostMult *
        dt;
      nextPos.x += swimStep.noseDir.x * boostDist;
      nextPos.y += swimStep.noseDir.y * boostDist * 0.4;
      nextPos.z += swimStep.noseDir.z * boostDist;
    } else if (this.slipstreamBoostTimer > 0) {
      const glideDist =
        3.2 * Math.min(1, this.slipstreamBoostTimer) * allyBoons.slipstreamBoostMult * dt;
      nextPos.x += swimStep.noseDir.x * glideDist;
      nextPos.z += swimStep.noseDir.z * glideDist;
    } else {
      this.lastSlipstreamRingId = null;
    }

    if (ch === 13) {
      if (this.inKelpStealthActive && !this.ch13KelpDone) {
        this.completeCh13TideSchoolLesson('kelp');
      }
      if (slipstream.active && !this.ch13SlipDone) {
        this.completeCh13TideSchoolLesson('slipstream');
      }
    }

    const slipSpinMult = slipstream.active ? 2.15 : this.slipstreamBoostTimer > 0 ? 1.45 : 1.0;
    for (let i = 0; i < this.slipstreamRingRigs.length; i++) {
      const sr = this.slipstreamRingRigs[i].rig;
      sr.motes.rotation.z += dt * 1.85 * slipSpinMult;
      sr.innerRing.rotation.z -= dt * 1.25 * slipSpinMult;
    }
    for (let i = 0; i < this.kelpStealthRigs.length; i++) {
      const kr = this.kelpStealthRigs[i];
      for (let f = 0; f < kr.fronds.length; f++) {
        kr.fronds[f].rotation.x = Math.sin(this.simTimeSec * 1.45 + i * 0.7 + f * 0.6) * 0.12;
      }
    }

    if (ch === 1) {
      const netRes = resolveTrawlerNetCollision(
        prevPos,
        nextPos,
        CHAPTER_1_NET_Z,
        CHAPTER_1_NET_WINDOWS,
        _netCollisionScratch,
      );
      if (netRes.hitNet) {
        this.playerVel.z = Math.max(0, this.playerVel.z * -0.35);
        if (this.swimTarget !== null) {
          this.clearSwimTarget();
          stopSwimMotion(this.swimState);
        }
        this.showToast(t(this.gameSettings.language, 'toastHitNet'));
      }
      nextPos = netRes.position;
    } else if (ch === 2) {
      const gateRes = resolvePelicanGateCollision(
        prevPos,
        nextPos,
        this.pelicanGateOpen,
        CHAPTER_2_PELICAN_GATE_Z,
        _gateCollisionScratch,
      );
      if (gateRes.hitGate) {
        this.playerVel.z = Math.max(0, this.playerVel.z * -0.35);
        if (this.swimTarget !== null) {
          this.clearSwimTarget();
          stopSwimMotion(this.swimState);
        }
        this.showToast(t(this.gameSettings.language, 'toastPelicanLocked'));
      }
      nextPos = gateRes.position;
    } else if (ch === 3) {
      const debrisRes = resolveCrabDebrisCollision(
        prevPos,
        nextPos,
        this.ch3DebrisOpen,
        CHAPTER_3_DEBRIS_GATE_Z,
        _debrisCollisionScratch,
      );
      if (debrisRes.hitDebris) {
        this.playerVel.z = Math.max(0, this.playerVel.z * -0.35);
        if (this.swimTarget !== null) {
          this.clearSwimTarget();
          stopSwimMotion(this.swimState);
        }
        this.showToast(t(this.gameSettings.language, 'toastDebrisLocked'));
      }
      nextPos = debrisRes.position;
    } else if (ch === 4) {
      const gateRes = resolveCharybdisGateCollision(
        prevPos,
        nextPos,
        this.ch4GateOpen,
        CHAPTER_4_CHARYBDIS_GATE_Z,
        _gateCollisionScratch,
      );
      if (gateRes.hitGate) {
        this.playerVel.z = Math.max(0, this.playerVel.z * -0.35);
        if (this.swimTarget !== null) {
          this.clearSwimTarget();
          stopSwimMotion(this.swimState);
        }
        this.showToast(t(this.gameSettings.language, 'toastCharybdisLocked'));
      }
      nextPos = gateRes.position;
    } else if (
      ch === 5 ||
      ch === 7 ||
      ch === 8 ||
      ch === 9 ||
      ch === 11 ||
      ch === 12 ||
      ch === 13 ||
      ch === 14
    ) {
      const gateOpen =
        ch === 5
          ? this.ch5GateOpen
          : ch === 7
            ? this.ch7WhaleFreed
            : ch === 8
              ? this.ch8ShortcutOpen
              : ch === 9
                ? this.ch9BulkheadOpen
                : ch === 11
                  ? this.ch11GateOpen
                  : ch === 12
                    ? this.ch12GateOpen
                    : ch === 13
                      ? this.ch13DuetDone
                      : this.ch14BeaconLit;
      const gateZ =
        ch === 5
          ? CHAPTER_5_GATE_Z
          : ch === 7
            ? CHAPTER_7_WHALE_GATE_Z
            : ch === 8
              ? CHAPTER_8_SHORTCUT_GATE_Z
              : ch === 9
                ? CHAPTER_9_BULKHEAD_Z
                : ch === 11
                  ? CHAPTER_11_BATHYSCAPHE_GATE_Z
                  : ch === 12
                    ? CHAPTER_12_RIFT_GATE_Z
                    : ch === 13
                      ? CHAPTER_13_SCHOOL_GATE_Z
                      : CHAPTER_14_LIGHTHOUSE_GATE_Z;
      const lockedToastKey =
        ch === 5
          ? 'toastCh5GateLocked'
          : ch === 7
            ? 'toastCh7GateLocked'
            : ch === 8
              ? 'toastCh8GateLocked'
              : ch === 9
                ? 'toastCh9GateLocked'
                : ch === 11
                  ? 'toastCh11BathyscapheLocked'
                  : ch === 12
                    ? 'toastCh12GateLocked'
                    : ch === 13
                      ? 'toastCh13NeedLessons'
                      : 'toastCh14BeaconLocked';
      const gateRes = resolvePelicanGateCollision(
        prevPos,
        nextPos,
        gateOpen,
        gateZ,
        _gateCollisionScratch,
      );
      if (gateRes.hitGate) {
        this.playerVel.z = Math.max(0, this.playerVel.z * -0.35);
        if (this.swimTarget !== null) {
          this.clearSwimTarget();
          stopSwimMotion(this.swimState);
        }
        this.showToast(t(this.gameSettings.language, lockedToastKey));
      }
      nextPos = gateRes.position;
    }

    const clamped = clampPlayerPositionForChapter(ch, nextPos, _clampPosScratch);
    clampVelocityAgainstBounds(this.swimState, nextPos, clamped);
    this.playerPos.set(clamped.x, clamped.y, clamped.z);

    if (this.swimTarget !== null) {
      const distSq = this.playerPos.distanceToSquared(this.swimTarget);
      const stallCheck = shouldAbortStalledAutopilot(
        this.autopilotBestDistSq,
        distSq,
        this.autopilotStallSec,
        dt,
        0.42,
        _autopilotStallScratch,
      );
      this.autopilotBestDistSq = stallCheck.bestDistSq;
      this.autopilotStallSec = stallCheck.stallSec;
      if (stallCheck.abort) {
        this.clearSwimTarget();
        stopSwimMotion(this.swimState);
        this.showToast(t(this.gameSettings.language, 'toastPathBlocked'));
        this.emitHUD(true);
      }
    }

    // Track room checkpoint transitions
    const roomId = getRoomIdForChapter(ch, this.playerPos.z);
    if (roomId !== this.campaign.currentRoomId) {
      this.campaign = advanceToRoom(this.campaign, roomId);
    }

    // Player visuals, carried egg, seabed shadow & shelter recovery (doubled during Egg Resonance + Ancestral & Ally Boons)
    const boons = this.getCachedRelicBoons();
    const isHidden = isInsideCoralShelter(this.playerPos, this.activeShelters);
    this.health = stepShelterOxygenRecovery(
      this.health,
      this.maxHealth,
      isHidden,
      dt,
      (this.eggResonanceTimer > 0 ? 2.0 : 1.0) * boons.shelterRegenMult * allyBoons.shelterRegenMult,
    );
    const speedMag = swimStep.speed;
    this.swimDistance += speedMag * dt;

    this.playerRig.group.position.copy(this.playerPos);
    _rollQuat.setFromAxisAngle(_zAxis, this.swimState.fishRoll);
    this.playerRig.group.quaternion
      .copy(this.swimState.fishQuat)
      .multiply(_rollQuat);

    // Carried glowing egg orbits Mama Fish throughout Ascent with gentle heartbeat shimmer (Ch. 6-10)
    const showCarriedEgg = ch <= 10 && (ch >= 7 || this.ch6EggReclaimed) && !this.hatchlingBorn;
    this.carriedEggRig.visible = showCarriedEgg;
    if (showCarriedEgg) {
      this.carriedEggRig.position.set(
        this.playerPos.x + Math.sin(this.simTimeSec * 2.1) * 0.85,
        this.playerPos.y + 0.52 + Math.cos(this.simTimeSec * 2.7) * 0.16,
        this.playerPos.z + 0.65,
      );
      this.carriedEggRig.rotation.y += dt * 1.4;
      const hb =
        0.52 *
        (1 +
          Math.sin(this.simTimeSec * 4.2) *
            (this.eggResonanceTimer > 0 ? 0.12 : 0.055));
      this.carriedEggRig.scale.setScalar(hb);
    }

    this.syncQuestState(this.lastTickNowMs, false);

    const shrineResonanceActive =
      this.abyssalShrineRig !== null &&
      isPointNearShrine(this.playerPos, this.abyssalShrineRig.group.position, 11.5);
    this.shrineResonanceActive = shrineResonanceActive;

    const callPulse =
      this.callWaveActive > 0
        ? Math.sin(Math.min(1, this.callWaveActive) * Math.PI) * 1.15 +
          this.callWaveActive * 1.5
        : 0;
    const isBraking =
      kbActive &&
      (this.isBoundMovementDown('backward', 'ArrowDown') || this.virtualStickY > 0.35);
    const heroPose = computeHeroMultiSegmentPose(
      speedMag,
      this.swimState.turnFlex,
      this.playerVel.y,
      this.simTimeSec,
      this.dashBoostTimer > 0 || this.slipstreamBoostTimer > 0,
      Math.min(1, callPulse + (shrineResonanceActive ? 0.22 : 0)),
      isBraking,
      _heroPoseScratch,
    );
    const barbelTrailPitch = stepHeroSecondaryDynamics(
      this.heroDynamicsState,
      heroPose,
      speedMag,
      this.swimState.turnFlex,
      dt,
    );
    const heroMood =
      this.squid.state === 'dash'
        ? 'alarmed'
        : callPulse > 0.1 || this.eggResonanceTimer > 0 || shrineResonanceActive
          ? 'happy'
          : 'curious';
    const heroFace = computeFacialExpressionPose(
      this.simTimeSec,
      0,
      Math.min(1, callPulse),
      this.squid.state === 'dash' ? 0.9 : this.squid.state === 'telegraph' ? 0.55 : 0,
      heroMood,
      0.25,
      _faceScratch,
    );
    const barbelExcite = shrineResonanceActive ? 1.35 : 1.0;
    const jetDashBoost = this.dashBoostTimer > 0 || this.slipstreamBoostTimer > 0 ? 1 : 0;
    const resonanceLift = this.eggResonanceTimer > 0 || shrineResonanceActive ? 0.12 : 0;

    let heroGazeTarget: Vec3Like;
    if (this.squid.state !== 'patrol') {
      heroGazeTarget = this.squid.position;
    } else if (this.npcs[0]) {
      heroGazeTarget = this.npcs[0].position;
    } else {
      _gazeTargetScratch.x = this.playerPos.x;
      _gazeTargetScratch.y = this.playerPos.y;
      _gazeTargetScratch.z = this.playerPos.z - 8;
      heroGazeTarget = _gazeTargetScratch;
    }
    const heroYaw = Math.atan2(swimStep.noseDir.x, swimStep.noseDir.z);
    const heroGaze = computeEyeGazeAngles(this.playerPos, heroYaw, heroGazeTarget, 0.42, 0.28, _gazeScratch);
    const heroBlink = computeBlinkClosed01(
      this.simTimeSec,
      0.25,
      this.squid.state === 'patrol' ? 0 : 0.85,
    );
    this.applyHeroPoseToRig(
      heroPose,
      heroFace,
      heroMood,
      heroGaze.yaw,
      heroGaze.pitch,
      heroBlink,
      this.squid.state === 'dash' ? 0.9 : 0,
      barbelExcite,
      jetDashBoost,
      resonanceLift,
      barbelTrailPitch,
    );

    if (this.playerRig.veilCloth) {
      _veilClothInputScratch.dt = dt;
      _veilClothInputScratch.simTimeSec = this.simTimeSec;
      const slipVeil01 = this.slipstreamBoostTimer > 0 ? Math.min(1, this.slipstreamBoostTimer) : 0;
      _veilClothInputScratch.swimSpeed = speedMag + jetDashBoost * 2.8 + slipVeil01 * 2.4;
      _veilClothInputScratch.turnFlex = this.swimState.turnFlex;
      _veilClothInputScratch.rollRad = this.swimState.fishRoll;
      _veilClothInputScratch.pitchVel = this.playerVel.y;
      _veilClothInputScratch.currentX = sideCur.forceX;
      _veilClothInputScratch.currentY = sideCur.forceY;
      _veilClothInputScratch.callPulse01 = Math.min(
        1,
        callPulse + (shrineResonanceActive ? 0.18 : 0) + slipVeil01 * 0.28,
      );
      stepVerletCloth(this.playerRig.veilCloth.state, _veilClothInputScratch);
      syncVerletClothGeometry(
        this.playerRig.veilCloth.state,
        this.playerRig.veilCloth.geometry,
      );
    }

    if (this.glbFishPivot) {
      const tailFreq = 3.2 + speedMag * 1.15;
      const swimBob = Math.sin(this.simTimeSec * 2.8) * 0.1;
      this.glbFishPivot.position.y = swimBob;
      this.glbFishPivot.rotation.y =
        this.glbFishYawOffset +
        Math.sin(this.simTimeSec * tailFreq) * 0.12 +
        this.swimState.turnFlex * 0.55;
      this.glbFishPivot.rotation.z =
        Math.sin(this.simTimeSec * tailFreq - 0.6) * 0.07;
      this.glbFishPivot.rotation.x = Math.cos(this.simTimeSec * 2.8) * 0.035;
    }
    this.glbFishSwim?.updateSwim(
      this.simTimeSec * (4.2 + speedMag * 0.9),
      Math.min(1.4, speedMag / 7.5 + Math.abs(this.swimState.turnFlex) * 0.65),
    );
    this.glbFishSwim?.updateMouthAndGill?.(heroPose.mouthOpen01, this.simTimeSec * 2.4);

    const targetLightIntensity =
      (isHidden ? 1.1 : 3.0) +
      callPulse * 2.5 +
      (this.dashBoostTimer > 0 || this.slipstreamBoostTimer > 0 ? 1.8 : 0);
    if (this.cachedUpgradesRef !== this.campaign.upgrades) {
      this.cachedUpgradesRef = this.campaign.upgrades;
      this.cachedHasCoralVeil = this.campaign.upgrades.includes('coral_veil');
    }
    const lightDampRate = isHidden && this.cachedHasCoralVeil ? 18 : 10;
    this.playerRig.pointLight.intensity = THREE.MathUtils.damp(
      this.playerRig.pointLight.intensity,
      targetLightIntensity,
      lightDampRate,
      dt,
    );
    const impactFlash = this.combatFeel.impactFlash01;
    this.glbFishSwim?.updateCallGlow(callPulse + impactFlash * 0.65);
    this.playerRig.bodyMat.emissiveIntensity = 0.38 + callPulse * 0.32 + impactFlash * 0.95;
    this.playerRig.lureMat.emissiveIntensity =
      (isHidden ? 0.55 : 1.8) + callPulse * 1.6 + impactFlash * 1.1;

    // Emit delicate swim wake bubbles behind the fish tail proportional to swim speed
    if (speedMag > 2.4 && this.gameSettings.graphicsQuality !== 'very_low') {
      this.bubbleSpawnAccum += dt * (speedMag * 1.15 + (this.dashBoostTimer > 0 ? 14 : 0));
      while (this.bubbleSpawnAccum >= 1) {
        this.bubbleSpawnAccum -= 1;
        _vec3B
          .copy(this.playerPos)
          .addScaledVector(swimStep.noseDir, -1.05);
        this.spawnBubble(
          _vec3B.x + (Math.random() - 0.5) * 0.42,
          _vec3B.y + (Math.random() - 0.5) * 0.25,
          _vec3B.z + (Math.random() - 0.5) * 0.42,
          0.48 + Math.random() * 0.52,
        );
      }
    }

    // 2. Chapter NPCs & Mechanics
    if (ch === 15) {
      this.updateChapter15Actors(dt);
    } else if (ch === 14) {
      this.updateChapter14Actors(dt);
    } else if (ch === 13) {
      this.updateChapter13Actors(dt);
    } else if (ch === 12) {
      this.updateChapter12Actors(dt);
    } else if (ch === 11) {
      this.updateChapter11Actors(dt);
    } else if (ch === 10) {
      this.updateChapter10Actors(dt);
    } else if (ch === 9) {
      this.updateChapter9Actors(dt, isHidden, speedMag);
    } else if (ch === 8) {
      this.updateChapter8Actors(dt);
    } else if (ch === 7) {
      this.updateChapter7Actors(dt);
    } else if (ch === 6) {
      this.updateChapter6Actors(dt);
    } else if (ch === 5) {
      this.updateChapter5Actors(dt);
    } else if (ch === 4) {
      this.updateChapter4Actors(dt);
    } else if (ch === 3) {
      this.updateChapter3Actors(dt);
    } else if (ch === 2) {
      this.updateChapter2Actors(dt, isHidden, speedMag);
    } else {
      this.updateChapter1NPCs(dt, isHidden);
    }

    if (ch >= 11 && this.hatchlingBorn) {
      this.updateCompanionHatchling(dt, speedMag);
    }

    // 3. Collectible Pearls & Chapter Lore Relic (+ sonar highlight pulse on Call)
    const sonarActive = this.callSonarTimer > 0;
    const pickupRadiusSqMult =
      boons.pickupRadiusMult *
      boons.pickupRadiusMult *
      allyBoons.pearlPickupMult *
      allyBoons.pearlPickupMult;
    for (let i = 0; i < this.activePearls.length; i++) {
      const p = this.activePearls[i];
      if (this.collectedPearlSet.has(p.id)) continue;
      const mesh = this.pearlMeshes.get(p.id);
      if (!mesh) continue;
      mesh.rotation.y += dt * (sonarActive ? 2.6 : 1.1);
      if (sonarActive && distanceSq3(this.playerPos, mesh.position) < 1300) {
        const pulse = 1 + Math.sin(this.simTimeSec * 9.0) * 0.22;
        mesh.scale.setScalar(pulse);
      } else if (mesh.scale.x !== 1) {
        mesh.scale.setScalar(1);
      }
      if (distanceSq3(this.playerPos, mesh.position) < 4.5 * pickupRadiusSqMult) {
        this.campaign = collectPearl(this.campaign, p.id);
        this.collectedPearlSet.add(p.id);
        mesh.visible = false;
        this.spawnBubbleBurst(mesh.position, 10, 1.15);
        this.audio.playPearlPickup();
        this.persistCampaignSnapshot();
        this.showToast(
          t(this.gameSettings.language, 'toastPearlCollected', {
            pearls: this.campaign.pearls,
          }),
        );
      }
    }

    if (this.loreRelicMesh && this.loreRelicMesh.visible) {
      const relic = CHAPTER_LORE_RELICS[ch];
      if (relic && !this.collectedRelicSet.has(relic.id)) {
        this.loreRelicMesh.rotation.y += dt * (sonarActive ? 2.8 : 1.25);
        const halo = this.loreRelicMesh.userData.relicHalo as THREE.Mesh | undefined;
        if (halo) {
          halo.rotation.z += dt * 1.8;
        }
        if (sonarActive && distanceSq3(this.playerPos, this.loreRelicMesh.position) < 1800) {
          this.loreRelicMesh.scale.setScalar(1 + Math.sin(this.simTimeSec * 9.0) * 0.24);
        } else if (this.loreRelicMesh.scale.x !== 1) {
          this.loreRelicMesh.scale.setScalar(1);
        }
        if (distanceSq3(this.playerPos, this.loreRelicMesh.position) < 5.0 * pickupRadiusSqMult) {
          const pick = collectLoreRelic(this.campaign, relic.id);
          this.campaign = pick.state;
          this.collectedRelicSet.add(relic.id);
          // Sanctuary Blessing micro-boon: restore O2, reset Call cooldown, emit soft ripple
          this.health = Math.min(this.maxHealth, this.health + 22);
          this.campaign.lastCallTimeSec = -999;
          this.callWaveActive = Math.max(this.callWaveActive, 0.75);
          this.callWaveRing.position.copy(this.playerPos);
          this.loreRelicMesh.visible = false;
          this.spawnBubbleBurst(this.loreRelicMesh.position, 16, 1.25);
          this.audio.playPearlPickup();
          this.persistCampaignSnapshot();
          this.checkSecretTempleUnlock(true);
          const lang = this.gameSettings.language;
          const title = getLoreRelicText(relic, lang).title;
          this.showToast(
            `${t(lang, 'toastLoreRelicCollected', { title })} ${t(lang, 'toastSanctuaryBlessing')}`,
          );
          this.emitHUD(true);
        }
      }
    }

    if (this.abyssalShrineRig && this.abyssalShrineId) {
      const awakened = this.awakenedShrineSet.has(this.abyssalShrineId);
      const rig = this.abyssalShrineRig;
      const cue = awakened
        ? AWAKENED_SHRINE_CUE
        : getShrineCompassCue(this.playerPos, rig.group.position, 28, _shrineCueScratch);
      rig.coreCrystal.rotation.y += dt * (awakened ? 1.85 : sonarActive ? 2.4 : 0.9 + cue.strength01 * 0.7);
      rig.coreCrystal.position.y = 0.72 + Math.sin(this.simTimeSec * 2.1) * 0.12;
      rig.orbitRing.rotation.z += dt * (awakened ? 1.3 : 0.55 + cue.strength01 * 0.5);
      const ringPulse =
        awakened || sonarActive || cue.strength01 > 0.15
          ? 1 +
            Math.sin(this.simTimeSec * (sonarActive ? 8.2 : 3.2)) *
              (0.05 + cue.strength01 * 0.12)
          : 1;
      rig.orbitRing.scale.setScalar(ringPulse);
      const pulseBase = awakened ? 2.25 : (sonarActive ? 1.7 : 0.95) + cue.strength01 * 0.65;
      rig.coreMat.emissiveIntensity =
        pulseBase + Math.sin(this.simTimeSec * (awakened ? 3.2 : 2.0)) * 0.28;
      if (rig.beaconLight) {
        rig.beaconLight.intensity = awakened
          ? 3.1 + Math.sin(this.simTimeSec * 2.6) * 0.35
          : 1.55 + cue.strength01 * 1.15 + (sonarActive ? 0.65 : 0);
      }
    }

    // 4. Predator AI & Proximity Heartbeat scaled by Difficulty preset, Egg Resonance, Ancestral & Ally Boons
    const diffCfg = DIFFICULTY_PRESETS[this.gameSettings.difficulty];
    const predatorSpeedMult =
      getPredatorSpeedMultiplier(this.campaign) * diffCfg.predatorSpeedMult;
    const activeSkin = GLOW_SKINS[this.campaign.activeSkin];
    const resonanceMult = this.eggResonanceTimer > 0 ? 0.84 : 1.0;
    const baseDetect =
      activeSkin.chauliodusVisibilityMultiplier *
      diffCfg.predatorDetectMult *
      resonanceMult *
      boons.predatorDetectMult *
      allyBoons.predatorDetectMult *
      kelpStealth.detectMultiplier;
    _squidOptsScratch.chapter = ch;
    let cachedFloorY = this.chapterPatrolCenterYCache[ch];
    if (ch === 15) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(15, 0, -44);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -44;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.4;
      _squidOptsScratch.zMin = -60;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * 0.65;
    } else if (ch === 14) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(14, 0, -46);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.4;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -22;
      _squidOptsScratch.detectionMultiplier = baseDetect * (this.ch14BeaconLit ? 0.65 : 1.08);
    } else if (ch === 13) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(13, 0, -45);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -45;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.3;
      _squidOptsScratch.zMin = -72;
      _squidOptsScratch.zMax = -22;
      _squidOptsScratch.detectionMultiplier = baseDetect * 0.85;
    } else if (ch === 12) {
      // Blind Ice Leviathan predator hunts by acoustic vibration & Call pings
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(12, 0, -46);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      const acousticMult =
        this.callSonarTimer > 0 || this.dashBoostTimer > 0 || speedMag > 6.5
          ? 1.35
          : isHidden || speedMag < 2.2
            ? 0.55
            : 0.78;
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.4;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * acousticMult;
    } else if (ch === 11) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(11, 0, -46);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.04;
    } else if (ch === 10) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(10, 0, -48);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -48;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.4;
      _squidOptsScratch.zMin = -76;
      _squidOptsScratch.zMax = -22;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.02;
    } else if (ch === 9) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(9, 0, -46);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.08;
    } else if (ch === 8) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(8, 0, -46);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier =
        baseDetect * (this.ch8SporeFlareTimer > 0 ? 0.72 : 1.1);
    } else if (ch === 7) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(7, 0, -45);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -45;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -74;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * (this.ch7WhaleFreed ? 0.65 : 1.14);
    } else if (ch === 6) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(6, 0, -52);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -52;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -76;
      _squidOptsScratch.zMax = -24;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.16;
    } else if (ch === 5) {
      if (Number.isNaN(cachedFloorY)) {
        cachedFloorY = getChapterFloorHeight(5, 0, -45);
        this.chapterPatrolCenterYCache[ch] = cachedFloorY;
      }
      _squidOptsScratch.patrolCenterZ = -45;
      _squidOptsScratch.patrolCenterY = cachedFloorY + 2.2;
      _squidOptsScratch.zMin = -72;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * (this.queenEscortReady ? 0.55 : 1.15);
    } else if (ch === 4) {
      _squidOptsScratch.patrolCenterZ = -44;
      _squidOptsScratch.patrolCenterY = -1.4;
      _squidOptsScratch.zMin = -72;
      _squidOptsScratch.zMax = -20;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.12;
    } else if (ch === 3) {
      _squidOptsScratch.patrolCenterZ = -45;
      _squidOptsScratch.patrolCenterY = -0.2;
      _squidOptsScratch.zMin = -72;
      _squidOptsScratch.zMax = -22;
      _squidOptsScratch.detectionMultiplier = baseDetect * 1.06;
    } else if (ch === 2) {
      _squidOptsScratch.patrolCenterZ = -46;
      _squidOptsScratch.patrolCenterY = 0.4;
      _squidOptsScratch.zMin = -72;
      _squidOptsScratch.zMax = -22;
      _squidOptsScratch.detectionMultiplier = baseDetect;
    } else {
      _squidOptsScratch.patrolCenterZ = undefined;
      _squidOptsScratch.patrolCenterY = undefined;
      _squidOptsScratch.zMin = undefined;
      _squidOptsScratch.zMax = undefined;
      _squidOptsScratch.detectionMultiplier =
        ch === 1
          ? baseDetect *
            computeCh1CallPredatorAlertMult(this.playerPos.z, this.callSonarTimer) *
            this.voiceSquidAlertMult
          : baseDetect * this.voiceSquidAlertMult;
    }
    const squidOpts = _squidOptsScratch;
    const dashParry = tryTriggerDashParry(
      this.playerPos,
      this.dashBoostTimer,
      this.squid,
      4.2,
      _dashParryScratch,
    );
    if (dashParry.parried) {
      this.squid.stunTimer = Math.max(this.squid.stunTimer, 2.8);
      this.squid.state = 'stunned';
      this.hurtInvulnTimer = Math.max(this.hurtInvulnTimer, 0.75);
      triggerHitStop(this.combatFeel, 82, 0.05);
      addCameraTrauma(this.combatFeel, 0.65);
      triggerFovKick(this.combatFeel, -3.4);
      triggerDirectionalRecoil(
        this.combatFeel,
        this.playerPos.x - this.squid.position.x,
        this.playerPos.y - this.squid.position.y,
        this.playerPos.z - this.squid.position.z,
        0.55,
      );
      this.audio.playAscentStunWave();
      this.spawnBubbleBurst(this.playerPos, 18, 1.35);
      const parryStyleRes = registerStyleDodge(this.campaign);
      this.campaign = parryStyleRes.state;
      if (parryStyleRes.awardedPearl) {
        this.audio.playPearlPickup();
        this.persistCampaignSnapshot();
      }
      this.showToast(t(this.gameSettings.language, 'toastDashParry'));
    }
    const squidStep = stepSquidAI(
      this.squid,
      this.playerPos,
      isHidden,
      predatorSpeedMult,
      dt,
      this.simTimeSec,
      squidOpts,
      this._squidStepScratch,
    );
    this.squid = squidStep.squid;

    if (squidStep.telegraphStarted) {
      this.campaign = recordPredatorSpot(this.campaign);
      this.audio.playSquidTelegraph();
    }
    if (squidStep.dodgedDash) {
      const styleRes = registerStyleDodge(this.campaign);
      this.campaign = styleRes.state;
      if (styleRes.awardedPearl) {
        this.audio.playPearlPickup();
        this.persistCampaignSnapshot();
        this.showToast(t(this.gameSettings.language, 'toastStyleDodge'));
      }
    }
    if (squidStep.hitPlayer && this.hurtInvulnTimer <= 0) {
      this.handlePlayerHurt();
    }

    this.squidRig.group.position.set(
      this.squid.position.x,
      this.squid.position.y,
      this.squid.position.z,
    );
    const yawDiffRaw = this.squid.headingYaw - this.squidPrevHeadingYaw;
    const yawDelta =
      yawDiffRaw > Math.PI
        ? yawDiffRaw - Math.PI * 2
        : yawDiffRaw < -Math.PI
          ? yawDiffRaw + Math.PI * 2
          : yawDiffRaw;
    this.squidPrevHeadingYaw = this.squid.headingYaw;
    const squidTurnRate = THREE.MathUtils.clamp(yawDelta / Math.max(0.008, dt), -4.5, 4.5);

    this.squidRig.group.rotation.y = this.squid.headingYaw;
    const isTelegraph = this.squid.state === 'telegraph';
    const isDash = this.squid.state === 'dash';
    const isStun = this.squid.stunTimer > 0;
    const targetPitch = isTelegraph
      ? 0.16
      : isDash
        ? -0.18
        : isStun
          ? 0.12 + Math.sin(this.simTimeSec * 3.8) * 0.06
          : Math.sin(this.simTimeSec * 1.4) * 0.035;
    this.squidBodyPitch = THREE.MathUtils.damp(this.squidBodyPitch, targetPitch, 7.5, dt);
    this.squidRig.group.rotation.x = this.squidBodyPitch;

    const targetBank = isStun
      ? Math.sin(this.simTimeSec * 12) * 0.24
      : isDash
        ? Math.sin(this.simTimeSec * 14) * 0.08 - squidTurnRate * 0.12
        : -squidTurnRate * 0.11;
    this.squidBankRoll = THREE.MathUtils.damp(this.squidBankRoll, targetBank, 8.5, dt);
    this.squidRig.group.rotation.z = this.squidBankRoll;

    const mantlePulse = isStun
      ? Math.sin(this.simTimeSec * 11) * 0.04
      : isDash
        ? Math.sin(this.simTimeSec * 13.5) * 0.085
        : isTelegraph
          ? Math.sin(this.simTimeSec * 8.5) * 0.065
          : Math.sin(this.simTimeSec * 2.7) * 0.035;
    this.squidRig.group.scale.set(
      1 - mantlePulse,
      1 - mantlePulse * 0.65,
      1 + mantlePulse * 1.15,
    );
    const targetSiphonIntensity = isStun
      ? 0.35 + Math.max(0, Math.sin(this.simTimeSec * 15)) * 0.28
      : isTelegraph
        ? 3.1 + Math.sin(this.simTimeSec * 16) * 0.75
        : isDash
          ? 2.7
          : 0.9 + Math.sin(this.simTimeSec * 2.4) * 0.14;
    this.squidRig.siphonMat.emissiveIntensity = THREE.MathUtils.damp(
      this.squidRig.siphonMat.emissiveIntensity,
      targetSiphonIntensity,
      12,
      dt,
    );
    this.squidRig.warnLight.intensity = THREE.MathUtils.damp(
      this.squidRig.warnLight.intensity,
      isStun ? 0.45 : isTelegraph ? 3.8 : isDash ? 2.85 : 1.0,
      12,
      dt,
    );
    this.squidRig.tentacles.rotation.z += dt * (isStun ? 0.5 : isDash ? 8.4 : 2.1);

    const targetExcite = isStun ? 0.08 : isTelegraph ? 0.85 : isDash ? 1.0 : 0.18;
    const targetRate = isStun ? 1.1 : isDash ? 7.8 : isTelegraph ? 5.2 : 2.2;
    this.squidTentacleExcite = THREE.MathUtils.damp(this.squidTentacleExcite, targetExcite, 7.5, dt);
    this.squidTentacleRate = THREE.MathUtils.damp(this.squidTentacleRate, targetRate, 6.5, dt);

    const sArms = this.squidRig.tentacleArms;
    const armTargetBaseY = isStun ? -0.18 : isTelegraph ? 0.52 : isDash ? 0.78 : 0.12;
    const armTargetMidY = isStun ? -0.45 : isTelegraph ? -0.36 : isDash ? 0.18 : -0.22;
    const armTargetTipY = isStun ? -0.52 : isTelegraph ? -0.42 : isDash ? 0.24 : -0.28;
    const turnWhip = squidTurnRate * 0.065;
    for (let i = 0; i < sArms.length; i++) {
      const arm = sArms[i];
      const wave = Math.sin(this.simTimeSec * (3.0 + this.squidTentacleExcite * 6.0) + i * 1.05);
      arm.base.rotation.y = armTargetBaseY + wave * (isStun ? 0.04 : 0.09) + turnWhip * (i % 2 === 0 ? 1 : 0.65);
      arm.mid.rotation.y = armTargetMidY + Math.cos(this.simTimeSec * 3.8 + i) * 0.13;
      arm.tip.rotation.y = armTargetTipY + wave * 0.16;
    }
    const squidDistSq = distanceSq3(this.playerPos, this.squid.position);
    const squidLod = getCharacterUpdateLOD(squidDistSq);
    const squidGaze = computeEyeGazeAngles(
      this.squid.position,
      this.squid.headingYaw,
      this.playerPos,
      0.42,
      0.28,
      _gazeScratch,
    );
    const squidBlink = computeBlinkClosed01(this.simTimeSec, 1.4, isTelegraph || isDash ? 1 : 0);
    updateExpressiveEyePair(
      this.squidRig.eyes,
      squidBlink,
      squidGaze.yaw,
      squidGaze.pitch,
      isTelegraph || isDash ? 1 : 0,
    );
    const finFlap = Math.sin(this.simTimeSec * (isStun ? 2.0 : isDash ? 9.5 : 4.2));
    const finSweep = isDash ? -0.34 : isTelegraph ? 0.26 : -squidTurnRate * 0.055;
    this.squidRig.leftFin.rotation.z = finFlap * (isStun ? 0.12 : 0.28);
    this.squidRig.leftFin.rotation.y = THREE.MathUtils.damp(
      this.squidRig.leftFin.rotation.y,
      finSweep,
      10,
      dt,
    );
    this.squidRig.rightFin.rotation.z = -finFlap * (isStun ? 0.12 : 0.28);
    this.squidRig.rightFin.rotation.y = THREE.MathUtils.damp(
      this.squidRig.rightFin.rotation.y,
      -finSweep,
      10,
      dt,
    );
    if (squidLod !== 'minimal') {
      for (let i = 0; i < this.squidRig.tentacleArms.length; i++) {
        const arm = this.squidRig.tentacleArms[i];
        const ang = computeOctopusTentacleSegmentAngles(
          i,
          this.squidRig.tentacleArms.length,
          this.simTimeSec,
          this.squidTentacleRate,
          this.squidTentacleExcite,
          0,
          _tentacleAngScratch,
        );
        arm.base.rotation.x = ang.basePitch + (isTelegraph ? -0.18 : 0);
        arm.mid.rotation.x = ang.midCurl;
        arm.tip.rotation.x = ang.tipWhip;
      }
    }
    const eyeIntensity = isTelegraph ? 3.4 : isDash ? 2.8 : isStun ? 0.5 : 1.25;
    for (let i = 0; i < this.squidPredatorEyeMats.length; i++) {
      this.squidPredatorEyeMats[i].emissiveIntensity = eyeIntensity;
    }
    if (this.squidPredatorMixer) {
      const targetAnimState: 'patrol' | 'telegraph' | 'dash' | 'stun' = isStun
        ? 'stun'
        : isDash
          ? 'dash'
          : isTelegraph
            ? 'telegraph'
            : 'patrol';
      if (this.squidPredatorActiveState !== targetAnimState) {
        const prevAction = this.squidPredatorActiveState
          ? this.squidPredatorActions[this.squidPredatorActiveState]
          : null;
        const nextAction =
          this.squidPredatorActions[targetAnimState] ??
          this.squidPredatorActions.patrol;
        if (nextAction && nextAction !== prevAction) {
          nextAction.reset().play();
          if (prevAction) {
            prevAction.crossFadeTo(nextAction, 0.2, true);
          }
        }
        this.squidPredatorActiveState = targetAnimState;
      }
      this.squidPredatorMixer.update(
        dt * (isDash ? 1.4 : isTelegraph ? 1.15 : 1.0),
      );
    }

    const distToSquid = Math.sqrt(distanceSq3(this.playerPos, this.squid.position));
    const proximity01 = Math.max(0, Math.min(1, 1 - (distToSquid - 3) / 18));
    if (!isHidden && proximity01 > 0.15) {
      this.audio.maybePlayHeartbeat(proximity01);
    }

    // 5. Check Chapter Transition Trigger (Ch. 6 requires Egg Reclaim; Ch. 15 opens Ending Choice)
    const chTrigger = CHAPTER_TRANSITIONS[ch];
    if (chTrigger && isInsideTransitionTrigger(this.playerPos, chTrigger)) {
      if (ch === 6 && !this.ch6EggReclaimed) {
        this.playerPos.z = Math.max(this.playerPos.z, -82.5);
        stopSwimMotion(this.swimState);
        this.clearSwimTarget();
        this.showToast(t(this.gameSettings.language, 'toastCh6PortalLocked'));
        this.emitHUD(true);
      } else if (ch === 15 && !this.campaign.chosenEnding) {
        this.playerPos.z = Math.max(this.playerPos.z, -82.5);
        this.openTempleEndingChoice();
        return;
      } else {
        this.completeCurrentChapter(chTrigger.completionLabel);
        return;
      }
    }

    this.updateCameraRig(dt);
  }

  private updateChapter1NPCs(dt: number, playerHidden: boolean): void {
    const t = this.simTimeSec;

    if (this.mildredRig && this.npcs[0]) {
      const m = this.npcs[0];
      this.stepMildredRig(m, dt, t, 0.45, 1.8, 0.9, 0.55);

      if (
        this.mildredBumpCooldown <= 0 &&
        distanceSq3(this.playerPos, m.position) < 4.4
      ) {
        this.mildredBumpCooldown = 2.0;
        _vec3
          .set(
            this.playerPos.x - m.position.x,
            this.playerPos.y - m.position.y,
            this.playerPos.z - m.position.z,
          )
          .normalize();
        this.playerVel.addScaledVector(_vec3, 7.5);
        addCameraTrauma(this.combatFeel, 0.24);
        triggerDirectionalRecoil(this.combatFeel, _vec3.x, _vec3.y, _vec3.z, 0.28);
        this.audio.playMildredBump();
      }
    }

    if (this.shrimpRig && this.npcs[1]) {
      const s = this.npcs[1];
      const hidden = t < s.hiddenUntilSec;
      this.shrimpRig.visible = !hidden;
      if (!hidden) {
        s.position.x = s.anchorPosition.x + Math.cos(t * 1.4) * 1.4;
        s.position.y = s.anchorPosition.y + Math.sin(t * 2.0) * 0.35;
        s.position.z = s.anchorPosition.z + Math.sin(t * 1.2) * 1.4;
        this.shrimpRig.position.set(s.position.x, s.position.y, s.position.z);
        this.shrimpRig.rotation.y = t * 1.3;

        const distSq = distanceSq3(this.playerPos, s.position);
        const panic01 = this.shrimpPanicCooldown > 0 ? Math.min(1, this.shrimpPanicCooldown / 4.5) : this.callReactionTimer > 0 ? 0.55 : 0;
        if (getCharacterUpdateLOD(distSq) !== 'minimal') {
          this.animateShrimpFlock(this.shrimpRig, panic01);
        }

        if (
          this.shrimpPanicCooldown <= 0 &&
          distSq < 28 &&
          !playerHidden &&
          this.playerVel.lengthSq() > 10.24
        ) {
          this.shrimpPanicCooldown = 4.5;
          const panicRes = triggerShrimpPanic(s, t);
          this.npcs[1] = panicRes.npc;
          if (panicRes.distractedPredator) {
            this.squid.distractedUntil = t + 4.5;
            if (this.squid.distractTarget) {
              this.squid.distractTarget.x = CHAPTER_1_SHELTERS[0].x;
              this.squid.distractTarget.y = CHAPTER_1_SHELTERS[0].y;
              this.squid.distractTarget.z = CHAPTER_1_SHELTERS[0].z;
            } else {
              this.squid.distractTarget = { ...CHAPTER_1_SHELTERS[0] };
            }
          }
        }
      }
    }

    for (let i = 0; i < this.npcs.length; i++) {
      const res = updateNPCProximity(
        this.npcs[i],
        this.playerPos,
        dt,
        t,
        _npcProximityScratch,
        true,
      );
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private syncGateLeverColors(
    leverMat: THREE.MeshStandardMaterial,
    leverLight: THREE.PointLight,
    isOpen: boolean,
    openHex: number,
    closedHex: number,
  ): void {
    const targetHex = isOpen ? openHex : closedHex;
    if (leverLight.color.getHex() !== targetHex) {
      leverMat.emissive.setHex(targetHex);
      leverLight.color.setHex(targetHex);
    }
  }

  private animateShrimpFlock(shrimpRig: THREE.Group, intensity01: number): void {
    const shrimpItems = shrimpRig.userData.shrimpItems as
      | Array<{
          root: THREE.Group;
          abdomenPivot: THREE.Group;
          tailPivot: THREE.Group;
          antennae: THREE.Group;
          swimmerets: THREE.Mesh[];
        }>
      | undefined;
    if (!shrimpItems) return;
    const t = this.simTimeSec;
    for (let idx = 0; idx < shrimpItems.length; idx++) {
      const item = shrimpItems[idx];
      const pose = computeShrimpFlockPose(t, idx, intensity01, _shrimpPoseScratch);
      item.abdomenPivot.rotation.x = pose.abdomenCurlX;
      item.tailPivot.rotation.x = pose.tailFanPitchX;
      item.antennae.rotation.y = pose.antennaYaw;
      item.antennae.rotation.x = pose.antennaPitch;
      item.root.position.y = Math.sin(idx * 1.7) * 0.35 + pose.hoverOffsetY;
      for (let l = 0; l < item.swimmerets.length; l++) {
        item.swimmerets[l].rotation.x = Math.sin(pose.swimmeretPhase + l * 0.85) * 0.48;
      }
    }
  }

  private updateChapter2Actors(
    dt: number,
    playerHidden: boolean,
    playerSpeed: number,
  ): void {
    const simT = this.simTimeSec;

    // 1. Octopus Boris subtle idle motion + mug turn-in proximity
    if (this.borisRig && this.npcs[0]) {
      const boris = this.npcs[0];
      boris.position.y = boris.anchorPosition.y + Math.sin(simT * 1.3) * 0.25;
      this.borisRig.group.position.set(
        boris.position.x,
        boris.position.y,
        boris.position.z,
      );
      if (!this.borisUsingExternalModel) {
        this.animateBorisRig(boris, dt);
      }

      if (
        this.borisMugCarried &&
        distanceSq3(this.playerPos, boris.position) < 25
      ) {
        this.completeBorisQuestAndOpenGate();
      }
    }

    // 2. Boris's Glowing Mug pickup on proximity
    if (this.mugMesh && this.mugMesh.visible && !this.borisMugCarried) {
      this.mugMesh.rotation.y += dt * 1.1;
      this.mugMesh.position.y =
        CHAPTER_2_BORIS_MUG_POS.y + Math.sin(simT * 2.2) * 0.15;
      if (distanceSq3(this.playerPos, this.mugMesh.position) < 5.5) {
        this.borisMugCarried = true;
        this.mugMesh.visible = false;
        this.audio.playPearlPickup();
        this.showToast(t(this.gameSettings.language, 'toastMugFound'));
      }
    }

    // 3. Pelican Hatch Lever proximity fallback + sliding bulkhead door animation
    if (this.pelicanGateRig) {
      this.pelicanGateRig.leverGroup.getWorldPosition(_vec3);
      if (
        !this.pelicanGateOpen &&
        distanceSq3(this.playerPos, _vec3) < 6.5
      ) {
        this.pelicanGateOpen = true;
        this.audio.playGateOpen();
        const lang = this.gameSettings.language;
        if (this.borisMugCarried && !this.campaign.quests.borisMug) {
          this.campaign = completeBorisMugQuest(this.campaign);
          this.borisMugCarried = false;
          this.persistCampaignSnapshot();
          this.showToast(t(lang, 'toastGateOpenedWithDash'));
        } else {
          this.showToast(t(lang, 'toastGateOpening'));
        }
      }

      const targetGate = this.pelicanGateOpen ? 1 : 0;
      this.pelicanGateAnim01 = THREE.MathUtils.damp(
        this.pelicanGateAnim01,
        targetGate,
        4.5,
        dt,
      );
      const slideOffset = this.pelicanGateAnim01 * 4.4;
      this.pelicanGateRig.doorLeft.position.x = -2.55 - slideOffset;
      this.pelicanGateRig.doorRight.position.x = 2.55 + slideOffset;
      this.syncGateLeverColors(
        this.pelicanGateRig.leverMat,
        this.pelicanGateRig.leverLight,
        this.pelicanGateOpen,
        0x5ef799,
        0x26e8d4,
      );
    }

    // 4. Pufferfish Pafnutiy noise & inflation hazard
    if (this.pafnutiyRig && this.npcs[1]) {
      this.stepPafnutiyActor(this.npcs[1], 1, dt, simT, playerHidden, playerSpeed);
    }

    // 5. Distant Singing Whale gentle glide, articulated fluke stroke & ambient bass vocalization
    this.stepDistantWhale(dt, simT);

    // 6. NPC Proximity Bubbles (do not overwrite active turn-in / panic quotes while still showing)
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'boris' && this.campaign.quests.borisMug && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      if (npc.id === 'pafnutiy' && this.pafnutiySwellTimer > 0 && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter3Actors(dt: number): void {
    const simT = this.simTimeSec;
    const sonarActive = this.callSonarTimer > 0;

    // 1. Hermit Crab Brotherhood natural tripod gait, snapping claws & player tracking
    if (this.hermitCrabRig && this.npcs[0]) {
      const crabs = this.npcs[0];
      this.animateCrabSquad(this.hermitCrabRig.crabs, crabs, false, dt);
      if (
        this.collectedScrapIds.length >= CHAPTER_3_SCRAPS.length &&
        !this.ch3DebrisOpen &&
        distanceSq3(this.playerPos, crabs.position) < 25
      ) {
        this.completeCrabQuestAndClearDebris(true);
      }
    }

    // 2. Glafira Loggerhead Turtle graceful patrol
    if (this.glafiraRig && this.npcs[1]) {
      this.stepGlafiraPatrol(this.npcs[1], dt, simT, 2.6, 0.3);
    }

    // 3. Distant Manta Ray canopy glide
    this.stepDistantManta(dt, simT, 9.2, -46);

    // 4. Shiny Shipwreck Scrap Shards pickup on swim-by
    for (let i = 0; i < CHAPTER_3_SCRAPS.length; i++) {
      const s = CHAPTER_3_SCRAPS[i];
      if (this.collectedScrapSet.has(s.id) || this.ch3DebrisOpen) continue;
      const mesh = this.scrapMeshes.get(s.id);
      if (!mesh || !mesh.visible) continue;
      mesh.rotation.y += dt * (sonarActive ? 3.2 : 1.5);
      mesh.rotation.z = Math.sin(simT * 2.0) * 0.18;
      if (sonarActive && distanceSq3(this.playerPos, mesh.position) < 1300) {
        mesh.scale.setScalar(1 + Math.sin(simT * 9.0) * 0.24);
      } else if (mesh.scale.x !== 1) {
        mesh.scale.setScalar(1);
      }
      if (distanceSq3(this.playerPos, mesh.position) < 5.0) {
        this.collectedScrapIds.push(s.id);
        this.collectedScrapSet.add(s.id);
        mesh.visible = false;
        this.spawnBubbleBurst(mesh.position, 10, 1.15);
        this.audio.playPearlPickup();
        const lang = this.gameSettings.language;
        const count = this.collectedScrapIds.length;
        this.showToast(
          count >= CHAPTER_3_SCRAPS.length
            ? t(lang, 'toastScrapAllFound')
            : t(lang, 'toastScrapFound', { count, total: CHAPTER_3_SCRAPS.length }),
        );
      }
    }

    // 5. Crab Outpost Crane Winch proximity activation & animated debris parting
    if (this.ch3DebrisRig) {
      this.ch3DebrisRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch3DebrisOpen && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeCrabQuestAndClearDebris(false);
      }

      const targetOpen = this.ch3DebrisOpen ? 1 : 0;
      this.ch3DebrisAnim01 = THREE.MathUtils.damp(
        this.ch3DebrisAnim01,
        targetOpen,
        4.2,
        dt,
      );
      const slideOffset = this.ch3DebrisAnim01 * 4.5;
      this.ch3DebrisRig.doorLeft.position.x = -2.55 - slideOffset;
      this.ch3DebrisRig.doorRight.position.x = 2.55 + slideOffset;
      this.syncGateLeverColors(
        this.ch3DebrisRig.leverMat,
        this.ch3DebrisRig.leverLight,
        this.ch3DebrisOpen,
        0x5ef799,
        0x28e8b6,
      );
    }

    // 6. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'hermit_crabs' && this.ch3DebrisOpen && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter4Actors(dt: number): void {
    const simT = this.simTimeSec;
    const sonarActive = this.callSonarTimer > 0;

    // 1. Critic Crabs animated critique gestures & whale container turn-in proximity
    if (this.criticCrabsRig && this.npcs[0]) {
      const critics = this.npcs[0];
      this.animateCrabSquad(this.criticCrabsRig.crabs, critics, true, dt);
      if (
        this.whaleContainerCarried &&
        !this.ch4GateOpen &&
        distanceSq3(this.playerPos, critics.position) < 25
      ) {
        this.completeWhaleQuestAndOpenGate(true);
      }
    }

    // 2. Glafira Loggerhead Turtle graceful patrol
    if (this.glafiraRig && this.npcs[1]) {
      const glaf = this.npcs[1];
      const ang = simT * 0.26;
      const nx = glaf.anchorPosition.x + Math.sin(ang) * glaf.patrolRadius;
      const nz = glaf.anchorPosition.z + Math.cos(ang * 0.7) * 2.6;
      const ny = glaf.anchorPosition.y + Math.sin(simT * 1.1) * 0.3;
      const vx = Math.cos(ang) * glaf.patrolRadius * 0.26;
      const vz = -Math.sin(ang * 0.7) * 2.6 * 0.7 * 0.26;
      glaf.position.x = nx;
      glaf.position.y = ny;
      glaf.position.z = nz;
      this.glafiraRig.group.position.set(nx, ny, nz);
      const glafYaw = Math.atan2(vx, vz);
      this.glafiraRig.group.rotation.y = glafYaw;

      if (!this.glafiraUsingExternalModel) {
        this.animateGlafiraRig(glaf, glafYaw);
      }
      this.glafiraMixer?.update(dt * 0.85);
    }

    // 3. Distant Manta Ray glide above the bone valley
    if (this.mantaRig) {
      this.mantaRig.position.x = Math.sin(simT * 0.13) * 14.5;
      this.mantaRig.position.y = 9.5 + Math.sin(simT * 0.32) * 0.75;
      this.mantaRig.position.z = -46 + Math.cos(simT * 0.1) * 16;
      this.mantaRig.rotation.y = Math.atan2(
        Math.cos(simT * 0.13) * 14.5 * 0.13,
        -Math.sin(simT * 0.1) * 16 * 0.1,
      );
      this.mantaMixer?.update(dt);
    }

    // 4. Whale Resonance Container pickup near Sperm Whale Skull
    if (
      this.whaleContainerMesh &&
      this.whaleContainerMesh.visible &&
      !this.whaleContainerCarried &&
      !this.ch4GateOpen
    ) {
      this.whaleContainerMesh.rotation.y += dt * (sonarActive ? 2.8 : 1.2);
      this.whaleContainerMesh.position.y =
        CHAPTER_4_WHALE_CONTAINER_POS.y + Math.sin(simT * 2.1) * 0.16;
      if (sonarActive && distanceSq3(this.playerPos, this.whaleContainerMesh.position) < 1300) {
        this.whaleContainerMesh.scale.setScalar(1 + Math.sin(simT * 8.5) * 0.2);
      } else if (this.whaleContainerMesh.scale.x !== 1) {
        this.whaleContainerMesh.scale.setScalar(1);
      }
      if (distanceSq3(this.playerPos, this.whaleContainerMesh.position) < 5.5) {
        this.whaleContainerCarried = true;
        this.whaleContainerMesh.visible = false;
        this.spawnBubbleBurst(this.whaleContainerMesh.position, 12, 1.2);
        this.audio.playPearlPickup();
        this.showToast(t(this.gameSettings.language, 'toastWhaleContainerFound'));
      }
    }

    // 5. Charybdis Crane Lever proximity fallback + sliding bone-sluice gate animation
    if (this.ch4GateRig) {
      this.ch4GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch4GateOpen && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeWhaleQuestAndOpenGate(false);
      }

      const targetOpen = this.ch4GateOpen ? 1 : 0;
      this.ch4GateAnim01 = THREE.MathUtils.damp(
        this.ch4GateAnim01,
        targetOpen,
        4.2,
        dt,
      );
      const slideOffset = this.ch4GateAnim01 * 4.5;
      this.ch4GateRig.doorLeft.position.x = -2.55 - slideOffset;
      this.ch4GateRig.doorRight.position.x = 2.55 + slideOffset;
      this.syncGateLeverColors(
        this.ch4GateRig.leverMat,
        this.ch4GateRig.leverLight,
        this.ch4GateOpen,
        0x5ef799,
        0x2ef0dc,
      );
    }

    // 6. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'critic_crabs' && this.ch4GateOpen && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter5Actors(dt: number): void {
    const simT = this.simTimeSec;
    const sonarActive = this.callSonarTimer > 0;

    // 1. Black Smoker Hydrothermal Vents cycle visual warning/eruption
    const cycleSec = 6.5;
    for (let i = 0; i < this.ventRigs.length; i++) {
      const rig = this.ventRigs[i];
      const vent = CHAPTER_5_THERMAL_VENTS[i];
      if (!rig || !vent) continue;
      const phase = ((simT + vent.phaseOffset) % cycleSec + cycleSec) % cycleSec;
      const isWarning = phase >= 3.6 && phase < 4.9;
      const isErupting = phase >= 4.9;

      rig.rimMat.emissiveIntensity = isErupting
        ? 3.2
        : isWarning
          ? 1.6 + Math.sin(simT * 18) * 0.7
          : 0.75;
      rig.glowLight.intensity = isErupting ? 4.2 : isWarning ? 2.6 : 1.4;

      for (let r = 0; r < rig.plumeRings.length; r++) {
        const ring = rig.plumeRings[r];
        const riseSpeed = isErupting ? 5.2 : isWarning ? 1.8 : 0.75;
        const offset = ((simT * riseSpeed + r * 1.6) % 4.8);
        ring.position.y = 4.6 + offset;
        const s = (isErupting ? 1.35 : 0.9) + offset * 0.14;
        ring.scale.setScalar(s);
      }
    }

    // 2. Queen Anglerfish escort & lure turn-in
    if (this.queenAnglerRig && this.npcs[0]) {
      const queen = this.npcs[0];
      if (this.queenEscortReady) {
        const targetX = THREE.MathUtils.clamp(this.playerPos.x - 3.2, -11, 11);
        const targetZ = Math.max(-78, Math.min(queen.anchorPosition.z, this.playerPos.z - 5.5));
        const targetY =
          getChapterFloorHeight(5, targetX, targetZ) + 2.4 + Math.sin(simT * 1.8) * 0.3;
        queen.position.x = THREE.MathUtils.damp(queen.position.x, targetX, 2.2, dt);
        queen.position.y = THREE.MathUtils.damp(queen.position.y, targetY, 2.2, dt);
        queen.position.z = THREE.MathUtils.damp(queen.position.z, targetZ, 2.2, dt);
        this.queenAnglerRig.group.rotation.y = Math.PI;
      } else {
        queen.position.y = queen.anchorPosition.y + Math.sin(simT * 1.4) * 0.25;
      }
      this.queenAnglerRig.group.position.set(queen.position.x, queen.position.y, queen.position.z);
      this.animateQueenAnglerRig(queen, this.queenEscortReady ? Math.PI : 0, dt);
      this.queenAnglerRig.escaMat.emissiveIntensity =
        (this.queenEscortReady ? 3.2 : 2.1) + Math.sin(simT * 3.5) * 0.35;

      if (
        this.ch5LureCarried &&
        !this.ch5GateOpen &&
        distanceSq3(this.playerPos, queen.position) < 25
      ) {
        this.completeQueenQuestAndOpenGate(true);
      }
    }

    // 3. Critic Crabs expressive critique gestures
    if (this.criticCrabsRig) {
      this.animateCrabSquad(this.criticCrabsRig.crabs, this.npcs[1], true, dt);
    }

    // 4. Deep Luminary Pearl pickup
    if (this.ch5LureMesh && this.ch5LureMesh.visible && !this.ch5LureCarried && !this.ch5GateOpen) {
      this.ch5LureMesh.rotation.y += dt * (sonarActive ? 3.0 : 1.4);
      const baseY = getChapterFloorHeight(5, CHAPTER_5_LURE_POS.x, CHAPTER_5_LURE_POS.z) + 0.55;
      this.ch5LureMesh.position.y = baseY + Math.sin(simT * 2.2) * 0.16;
      if (sonarActive && distanceSq3(this.playerPos, this.ch5LureMesh.position) < 1300) {
        this.ch5LureMesh.scale.setScalar(1 + Math.sin(simT * 8.5) * 0.2);
      } else if (this.ch5LureMesh.scale.x !== 1) {
        this.ch5LureMesh.scale.setScalar(1);
      }
      if (distanceSq3(this.playerPos, this.ch5LureMesh.position) < 5.5) {
        this.ch5LureCarried = true;
        this.ch5LureMesh.visible = false;
        this.spawnBubbleBurst(this.ch5LureMesh.position, 12, 1.2);
        this.audio.playPearlPickup();
        this.showToast(t(this.gameSettings.language, 'toastCh5LureFound'));
      }
    }

    // 5. Thermal Sluice Gate proximity lever + sliding doors
    if (this.ch5GateRig) {
      this.ch5GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch5GateOpen && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeQueenQuestAndOpenGate(false);
      }
      const targetOpen = this.ch5GateOpen ? 1 : 0;
      this.ch5GateAnim01 = THREE.MathUtils.damp(this.ch5GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch5GateAnim01 * 4.5;
      this.ch5GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch5GateRig.doorRight.position.x = 2.65 + slideOffset;
      this.syncGateLeverColors(
        this.ch5GateRig.leverMat,
        this.ch5GateRig.leverLight,
        this.ch5GateOpen,
        0x5ef799,
        0xff8e52,
      );
    }

    // 6. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'queen_angler' && this.ch5GateOpen && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter6Actors(dt: number): void {
    const simT = this.simTimeSec;

    // 1. Abyssal Heart Egg Altar pulse & reclaim proximity
    if (this.ch6AltarRig) {
      this.ch6AltarRig.ringMesh.rotation.y += dt * 0.9;
      this.ch6AltarRig.ringMesh.rotation.x = Math.sin(simT * 0.7) * 0.35;
      this.ch6AltarRig.beaconLight.intensity = this.ch6EggReclaimed
        ? 1.8
        : 3.2 + Math.sin(simT * 2.5) * 0.7;
    }

    if (!this.ch6EggReclaimed && distanceSq3(this.playerPos, CHAPTER_6_EGG_ALTAR_POS) < 8.5) {
      this.reclaimEggAtAltar();
    }

    // 2. Queen Anglerfish gentle guard hover & facial speech
    if (this.queenAnglerRig && this.npcs[0]) {
      const queen = this.npcs[0];
      queen.position.y = queen.anchorPosition.y + Math.sin(simT * 1.4) * 0.28;
      this.queenAnglerRig.group.position.set(queen.position.x, queen.position.y, queen.position.z);
      this.animateQueenAnglerRig(queen, 0, dt);
    }

    // 3. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'queen_angler' && this.ch6EggReclaimed && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter7Actors(dt: number): void {
    const simT = this.simTimeSec;

    // 1. Rising Thermal Updraft Current vortex rings
    this.stepUpdraftRings(dt, simT, 3.0, 9.5, 3.5);

    // 2. Turtle Glafira patrol
    if (this.glafiraRig && this.npcs[0]) {
      this.stepGlafiraPatrol(this.npcs[0], dt, simT, 2.4, 0.3);
    }

    // 3. Young Whale rescue, singing jaw, sweeping flippers & valve proximity
    if (this.youngWhaleRig && this.npcs[1]) {
      const whaleNpc = this.npcs[1];
      this.youngWhaleRig.whaleGroup.position.y = Math.sin(simT * 1.4) * 0.28;
      this.youngWhaleRig.whaleGroup.rotation.z = Math.sin(simT * 0.9) * 0.06;
      const wDistSq = distanceSq3(this.playerPos, whaleNpc.position);
      if (getCharacterUpdateLOD(wDistSq) !== 'minimal') {
        const wMood = this.lastQuestState.moodByNpcId.young_whale ?? (this.ch7WhaleFreed ? 'happy' : 'sad');
        const singPulse = this.ch7WhaleFreed ? 0.65 : 0.15;
        const wFace = computeFacialExpressionPose(simT, whaleNpc.talkTimer, singPulse, 0, wMood, 2.7, _faceScratch);
        const wSwim = Math.sin(simT * (this.ch7WhaleFreed ? 3.2 : 1.9));
        const wLag = Math.sin(simT * (this.ch7WhaleFreed ? 3.2 : 1.9) - 0.65);
        this.youngWhaleRig.leftFlipper.rotation.z = 0.1 + wSwim * 0.24;
        this.youngWhaleRig.leftFlipperTip.rotation.z = wLag * 0.28;
        this.youngWhaleRig.rightFlipper.rotation.z = -0.1 - wSwim * 0.24;
        this.youngWhaleRig.rightFlipperTip.rotation.z = -wLag * 0.28;
        this.youngWhaleRig.flukePivot.rotation.x = Math.sin(simT * 2.4) * 0.22;
        this.youngWhaleRig.jawPivot.rotation.x = wFace.mouthOpen01 * 0.36;
        const wGaze = computeEyeGazeAngles(whaleNpc.position, 0, this.playerPos, 0.42, 0.28, _gazeScratch);
        _eyeOptsScratch.mood = wMood;
        _eyeOptsScratch.talk01 = whaleNpc.talkTimer > 0 ? 1 : 0;
        _eyeOptsScratch.squint01 = wFace.lidSquint01;
        _eyeOptsScratch.saccadeYaw = wFace.saccadeYaw;
        _eyeOptsScratch.saccadePitch = wFace.saccadePitch;
        updateExpressiveEyePair(
          this.youngWhaleRig.eyes,
          computeBlinkClosed01(simT, 2.7, 0),
          wGaze.yaw,
          wGaze.pitch,
          whaleNpc.talkTimer > 0 ? 0.35 : 0,
          _eyeOptsScratch,
        );
      }

      this.youngWhaleRig.valveGroup.getWorldPosition(_vec3);
      if (!this.ch7WhaleFreed && distanceSq3(this.playerPos, _vec3) < 7.5) {
        this.completeWhaleRescueAndOpenGate();
      }
      const valveHex = this.ch7WhaleFreed ? 0x5ef799 : 0x26e8d4;
      if (this.youngWhaleRig.valveMat.emissive.getHex() !== valveHex) {
        this.youngWhaleRig.valveMat.emissive.setHex(valveHex);
      }

      if (this.ch7WhaleFreed) {
        this.whaleSongCooldown -= dt;
        if (this.whaleSongCooldown <= 0) {
          this.whaleSongCooldown = 11;
          this.audio.playWhaleSong();
        }
      }
    }

    // 4. Ascent Sluice Gate lever proximity & sliding doors
    if (this.ch7GateRig) {
      this.ch7GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch7WhaleFreed && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeWhaleRescueAndOpenGate();
      }
      const targetOpen = this.ch7WhaleFreed ? 1 : 0;
      this.ch7GateAnim01 = THREE.MathUtils.damp(this.ch7GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch7GateAnim01 * 4.5;
      this.ch7GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch7GateRig.doorRight.position.x = 2.65 + slideOffset;
      this.syncGateLeverColors(
        this.ch7GateRig.leverMat,
        this.ch7GateRig.leverLight,
        this.ch7WhaleFreed,
        0x5ef799,
        0x5ee8ff,
      );
    }

    // 5. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'young_whale' && this.ch7WhaleFreed && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter8Actors(dt: number): void {
    const simT = this.simTimeSec;

    // 1. Kelp Spore Lanterns flare up brightly after Call [E]
    const flare01 = Math.min(1, this.ch8SporeFlareTimer / 6.5);
    for (let i = 0; i < this.ch8SporeLanterns.length; i++) {
      const l = this.ch8SporeLanterns[i];
      const pulse = 0.9 + Math.sin(simT * 2.2 + i * 0.9) * 0.25;
      l.bulbMat.emissiveIntensity = pulse + flare01 * 2.4;
      l.light.intensity = 1.4 + flare01 * 2.6;
    }

    // 2. Turtle Glafira patrol
    if (this.glafiraRig && this.npcs[0]) {
      this.stepGlafiraPatrol(this.npcs[0], dt, simT, 2.4, 0.3);
    }

    // 3. Octopus Boris secret shortcut turn-in proximity
    if (this.borisRig && this.npcs[1]) {
      const boris = this.npcs[1];
      boris.position.y = boris.anchorPosition.y + Math.sin(simT * 1.3) * 0.24;
      this.borisRig.group.position.set(boris.position.x, boris.position.y, boris.position.z);
      if (!this.borisUsingExternalModel) {
        this.animateBorisRig(boris, dt);
      }
      if (!this.ch8ShortcutOpen && distanceSq3(this.playerPos, boris.position) < 16) {
        this.completeBorisShortcutAndOpenGate();
      }
    }

    // 4. Distant Manta Ray glide
    this.stepDistantManta(dt, simT, 9.4, -48);

    // 5. Boris's Secret Liner Hatch proximity lever & sliding doors
    if (this.ch8GateRig) {
      this.ch8GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch8ShortcutOpen && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeBorisShortcutAndOpenGate();
      }
      const targetOpen = this.ch8ShortcutOpen ? 1 : 0;
      this.ch8GateAnim01 = THREE.MathUtils.damp(this.ch8GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch8GateAnim01 * 4.5;
      this.ch8GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch8GateRig.doorRight.position.x = 2.65 + slideOffset;
      this.syncGateLeverColors(
        this.ch8GateRig.leverMat,
        this.ch8GateRig.leverLight,
        this.ch8ShortcutOpen,
        0x5ef799,
        0x48f2b8,
      );
    }

    // 6. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'boris' && this.ch8ShortcutOpen && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter9Actors(
    dt: number,
    playerHidden: boolean,
    playerSpeed: number,
  ): void {
    const simT = this.simTimeSec;

    // 1. Sweeping Emergency Searchlights
    for (let i = 0; i < this.ch9Searchlights.length; i++) {
      const sl = this.ch9Searchlights[i];
      sl.group.rotation.y = Math.sin(simT * 0.9 + i * 1.7) * 0.72;
      sl.beamMat.opacity = this.ch9BulkheadOpen
        ? 0.06 + Math.abs(Math.sin(simT * 6)) * 0.05
        : 0.14;
    }

    // 2. Parrotfish Kesha patrol
    if (this.keshaRig && this.npcs[0]) {
      this.animateKeshaRig(this.npcs[0], dt);
    }

    // 3. Pufferfish Pafnutiy noise check & swell
    if (this.pafnutiyRig && this.npcs[1]) {
      this.stepPafnutiyActor(this.npcs[1], 1, dt, simT, playerHidden, playerSpeed);
    }

    // 4. Distant Singing Whale silhouette above with articulated tail fluke stroke
    this.stepDistantWhale(dt, simT);

    // 5. Alarm Bulkhead lever proximity & sliding doors
    if (this.ch9GateRig) {
      this.ch9GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch9BulkheadOpen && distanceSq3(this.playerPos, _vec3) < 6.8) {
        this.completeKeshaAlertAndOpenGate(false);
      }
      const targetOpen = this.ch9BulkheadOpen ? 1 : 0;
      this.ch9GateAnim01 = THREE.MathUtils.damp(this.ch9GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch9GateAnim01 * 4.5;
      this.ch9GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch9GateRig.doorRight.position.x = 2.65 + slideOffset;
      this.syncGateLeverColors(
        this.ch9GateRig.leverMat,
        this.ch9GateRig.leverLight,
        this.ch9BulkheadOpen,
        0x5ef799,
        0xffb347,
      );
    }

    // 6. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.id === 'kesha' && this.ch9BulkheadOpen && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      if (npc.id === 'pafnutiy' && this.pafnutiySwellTimer > 0 && npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
        continue;
      }
      const res = updateNPCProximity(npc, this.playerPos, dt, simT, _npcProximityScratch, true);
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private updateChapter10Actors(dt: number): void {
    const simT = this.simTimeSec;

    // 1. Sunlit Updraft Vortex Rings
    this.stepUpdraftRings(dt, simT, 3.4, 10.5, 3.8);

    // 2. Grandma Mildred joyful greeting
    if (this.mildredRig && this.npcs[0]) {
      this.stepMildredRig(this.npcs[0], dt, simT, 0.5, 1.6, 1.0, 0.5, 'happy');
    }

    // 3. Celebration Shrimps circling above the Coral Nursery
    if (this.shrimpRig && this.npcs[1]) {
      const s = this.npcs[1];
      s.position.x = s.anchorPosition.x + Math.cos(simT * 1.5) * 1.5;
      s.position.y = s.anchorPosition.y + Math.sin(simT * 2.2) * 0.35;
      s.position.z = s.anchorPosition.z + Math.sin(simT * 1.3) * 1.5;
      this.shrimpRig.position.set(s.position.x, s.position.y, s.position.z);
      this.shrimpRig.rotation.y = simT * 1.6;
      const distSq = distanceSq3(this.playerPos, s.position);
      if (getCharacterUpdateLOD(distSq) !== 'minimal') {
        const joyBoost = this.callReactionTimer > 0 || this.hatchlingBorn ? 0.72 : 0.35;
        this.animateShrimpFlock(this.shrimpRig, joyBoost);
      }
    }

    // 4. Baby Hatchling celebratory swim once hatched
    if (this.babyHatchlingRig && this.hatchlingBorn) {
      this.babyHatchlingRig.group.visible = true;
      this.babyHatchlingRig.group.position.set(
        this.playerPos.x + Math.cos(simT * 2.2) * 1.15,
        this.playerPos.y + 0.38 + Math.sin(simT * 3.1) * 0.22,
        this.playerPos.z + Math.sin(simT * 2.2) * 1.15,
      );
      const hatchYaw = Math.atan2(-Math.sin(simT * 2.2), Math.cos(simT * 2.2));
      this.babyHatchlingRig.group.rotation.y = hatchYaw;
      this.babyHatchlingRig.tailPivot.rotation.y = Math.sin(simT * 10) * 0.48;
      const bFlap = Math.sin(simT * 7.5);
      this.babyHatchlingRig.leftFin.rotation.z = 1.2 + bFlap * 0.25;
      this.babyHatchlingRig.rightFin.rotation.z = -1.2 - bFlap * 0.25;
      for (let r = 0; r < this.babyHatchlingRig.leftFinRays.length; r++) {
        this.babyHatchlingRig.leftFinRays[r].rotation.z = Math.sin(simT * 7.5 - r * 0.3) * 0.2;
        this.babyHatchlingRig.rightFinRays[r].rotation.z = -Math.sin(simT * 7.5 - r * 0.3) * 0.2;
      }
      const bFace = computeFacialExpressionPose(simT, 0, 0.45, 0, 'happy', 4.2, _faceScratch);
      this.babyHatchlingRig.upperLip.position.y = bFace.upperLipLift * 0.035;
      this.babyHatchlingRig.jawPivot.rotation.x = bFace.mouthOpen01 * 0.35;
      const hGaze = computeEyeGazeAngles(this.babyHatchlingRig.group.position, hatchYaw, this.playerPos, 0.42, 0.28, _gazeScratch);
      _eyeOptsScratch.mood = 'happy';
      _eyeOptsScratch.talk01 = 0;
      _eyeOptsScratch.squint01 = bFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = bFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = bFace.saccadePitch;
      updateExpressiveEyePair(
        this.babyHatchlingRig.eyes,
        computeBlinkClosed01(simT, 4.2, 0),
        hGaze.yaw,
        hGaze.pitch,
        0.3,
        _eyeOptsScratch,
      );
    }

    // 5. NPC Proximity Bubbles
    for (let i = 0; i < this.npcs.length; i++) {
      const res = updateNPCProximity(
        this.npcs[i],
        this.playerPos,
        dt,
        simT,
        _npcProximityScratch,
        true,
      );
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private animateKeshaRig(kesha: NPCData, dt = 0.016): void {
    if (!this.keshaRig) return;
    const simT = this.simTimeSec;
    const ang = simT * 0.85;
    const nx = kesha.anchorPosition.x + Math.sin(ang) * kesha.patrolRadius;
    const nz = kesha.anchorPosition.z + Math.sin(ang * 2) * 1.2;
    const ny = kesha.anchorPosition.y + Math.cos(simT * 2.2) * 0.25;
    const vx = Math.cos(ang) * kesha.patrolRadius * 0.85;
    const vy = -Math.sin(simT * 2.2) * 0.25 * 2.2;
    const vz = Math.cos(ang * 2) * 1.2 * 2 * 0.85;
    const ax = -Math.sin(ang) * kesha.patrolRadius * 0.85 * 0.85;
    const az = -Math.sin(ang * 2) * 1.2 * 4 * 0.85 * 0.85;
    const speedSq = vx * vx + vz * vz;
    const turnRate = speedSq > 0.001 ? (vz * ax - vx * az) / speedSq : 0;

    kesha.position.x = nx;
    kesha.position.y = ny;
    kesha.position.z = nz;
    this.keshaRig.group.position.set(nx, ny, nz);
    const kYaw = Math.atan2(vx, vz);
    this.keshaBankRoll = THREE.MathUtils.damp(
      this.keshaBankRoll,
      THREE.MathUtils.clamp(-turnRate * 0.34, -0.32, 0.32),
      5.2,
      dt,
    );
    this.keshaPitch = THREE.MathUtils.damp(
      this.keshaPitch,
      THREE.MathUtils.clamp(-vy * 0.38, -0.24, 0.24),
      4.8,
      dt,
    );
    const targetExcite = kesha.talkTimer > 0 || this.callReactionTimer > 0 ? 1 : 0;
    this.keshaExcite = THREE.MathUtils.damp(this.keshaExcite, targetExcite, 4.4, dt);

    this.keshaRig.group.rotation.y = kYaw;
    this.keshaRig.group.rotation.z = this.keshaBankRoll;
    this.keshaRig.group.rotation.x = this.keshaPitch;
    const tailFreq = 8.0 + this.keshaExcite * 2.4;
    this.keshaRig.tailPivot.rotation.y = Math.sin(simT * tailFreq) * (0.35 + this.keshaExcite * 0.08);
    const kFlap = Math.sin(simT * (6.5 + this.keshaExcite * 1.8));
    this.keshaRig.leftWing.rotation.z = 1.25 + kFlap * (0.28 + this.keshaExcite * 0.06);
    this.keshaRig.rightWing.rotation.z = -1.25 - kFlap * (0.28 + this.keshaExcite * 0.06);
    const kDistSq = distanceSq3(this.playerPos, kesha.position);
    if (getCharacterUpdateLOD(kDistSq) !== 'minimal') {
      const kMood = this.lastQuestState.moodByNpcId.kesha ?? 'curious';
      const kFace = computeFacialExpressionPose(
        simT,
        kesha.talkTimer,
        this.callReactionTimer > 0 ? 0.85 : 0,
        kMood === 'alarmed' ? 0.55 : 0,
        kMood,
        3.1,
        _faceScratch,
      );
      for (let c = 0; c < this.keshaRig.crestFeathers.length; c++) {
        this.keshaRig.crestFeathers[c].rotation.x =
          -0.25 -
          c * 0.18 +
          this.keshaExcite * 0.18 +
          Math.sin(simT * 5.2 - c * 0.65) * (0.08 + kFace.mouthOpen01 * 0.18);
      }
      for (let r = 0; r < this.keshaRig.leftWingRays.length; r++) {
        const rWave = Math.sin(simT * 6.5 - r * 0.42) * (0.18 + this.keshaExcite * 0.05);
        this.keshaRig.leftWingRays[r].rotation.z = rWave;
        this.keshaRig.rightWingRays[r].rotation.z = -rWave;
      }
      this.keshaRig.upperBeak.position.y = 0.02 + kFace.upperLipLift * 0.04;
      this.keshaRig.jawPivot.rotation.x = kFace.mouthOpen01 * 0.44;
      const kGaze = computeEyeGazeAngles(kesha.position, kYaw, this.playerPos, 0.42, 0.28, _gazeScratch);
      _eyeOptsScratch.mood = kMood;
      _eyeOptsScratch.talk01 = kesha.talkTimer > 0 ? 1 : 0;
      _eyeOptsScratch.squint01 = kFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = kFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = kFace.saccadePitch;
      updateExpressiveEyePair(
        this.keshaRig.eyes,
        computeBlinkClosed01(simT, 3.1, this.callReactionTimer > 0 ? 0.4 : 0),
        kGaze.yaw,
        kGaze.pitch,
        kesha.talkTimer > 0 || this.callReactionTimer > 0 ? 0.5 : 0,
        _eyeOptsScratch,
      );
    }
  }

  private updateCompanionHatchling(dt: number, playerSpeed: number): void {
    if (!this.babyHatchlingRig || !this.hatchlingBorn) return;
    const simT = this.simTimeSec;
    this.babyHatchlingRig.group.visible = true;

    const fwdX = this._stepNoseDir.x;
    const fwdZ = this._stepNoseDir.z;
    const sideX = -fwdZ;
    const sideZ = fwdX;
    const targetX = this.playerPos.x + sideX * 1.15 - fwdX * 0.65;
    const targetY = this.playerPos.y + 0.36 + Math.sin(simT * 3.1) * 0.16;
    const targetZ = this.playerPos.z + sideZ * 1.15 - fwdZ * 0.65;

    this.babyHatchlingRig.group.position.x = THREE.MathUtils.damp(
      this.babyHatchlingRig.group.position.x,
      targetX,
      7.5,
      dt,
    );
    this.babyHatchlingRig.group.position.y = THREE.MathUtils.damp(
      this.babyHatchlingRig.group.position.y,
      targetY,
      7.5,
      dt,
    );
    this.babyHatchlingRig.group.position.z = THREE.MathUtils.damp(
      this.babyHatchlingRig.group.position.z,
      targetZ,
      7.5,
      dt,
    );

    const targetYaw = Math.atan2(fwdX, fwdZ);
    const yawDiff = Math.atan2(
      Math.sin(targetYaw - this.hatchYawSmooth),
      Math.cos(targetYaw - this.hatchYawSmooth),
    );
    this.hatchYawSmooth += yawDiff * (1 - Math.exp(-dt * 8.0));
    const hatchVy = dt > 0.001 ? (this.babyHatchlingRig.group.position.y - this.hatchPrevY) / dt : 0;
    this.hatchPrevY = this.babyHatchlingRig.group.position.y;
    this.hatchBankRoll = THREE.MathUtils.damp(
      this.hatchBankRoll,
      THREE.MathUtils.clamp(-yawDiff * 0.62, -0.34, 0.34),
      6.4,
      dt,
    );
    this.hatchPitch = THREE.MathUtils.damp(
      this.hatchPitch,
      THREE.MathUtils.clamp(-hatchVy * 0.22, -0.26, 0.26),
      5.8,
      dt,
    );
    this.hatchExcite = THREE.MathUtils.damp(this.hatchExcite, this.callReactionTimer > 0 ? 1 : 0, 5.0, dt);

    this.babyHatchlingRig.group.rotation.y = this.hatchYawSmooth;
    this.babyHatchlingRig.group.rotation.z = this.hatchBankRoll;
    this.babyHatchlingRig.group.rotation.x = this.hatchPitch;

    const tailRate = (6.5 + playerSpeed * 0.9) * (1 + this.hatchExcite * 0.42);
    this.hatchTailPhase += dt * tailRate;
    if (this.hatchTailPhase > 6283.185) this.hatchTailPhase -= 6283.185;
    this.babyHatchlingRig.tailPivot.rotation.y = Math.sin(this.hatchTailPhase) * (0.42 + this.hatchExcite * 0.08);
    const bFlap = Math.sin(this.hatchTailPhase * 1.08);
    this.babyHatchlingRig.leftFin.rotation.z = 1.2 + bFlap * (0.25 + this.hatchExcite * 0.08);
    this.babyHatchlingRig.rightFin.rotation.z = -1.2 - bFlap * (0.25 + this.hatchExcite * 0.08);
    for (let r = 0; r < this.babyHatchlingRig.leftFinRays.length; r++) {
      const rw = Math.sin(this.hatchTailPhase * 1.08 - r * 0.32) * 0.2;
      this.babyHatchlingRig.leftFinRays[r].rotation.z = rw;
      this.babyHatchlingRig.rightFinRays[r].rotation.z = -rw;
    }
    const bFace = computeFacialExpressionPose(
      simT,
      this.callReactionTimer,
      this.callReactionTimer > 0 ? 0.8 : 0.25,
      0,
      'happy',
      4.2,
      _faceScratch,
    );
    this.babyHatchlingRig.upperLip.position.y = bFace.upperLipLift * 0.035;
    this.babyHatchlingRig.jawPivot.rotation.x = bFace.mouthOpen01 * 0.34;
    const hGaze = computeEyeGazeAngles(
      this.babyHatchlingRig.group.position,
      this.hatchYawSmooth,
      this.playerPos,
      0.42,
      0.28,
      _gazeScratch,
    );
    _eyeOptsScratch.mood = 'happy';
    _eyeOptsScratch.talk01 = this.callReactionTimer > 0 ? 1 : 0;
    _eyeOptsScratch.squint01 = bFace.lidSquint01;
    _eyeOptsScratch.saccadeYaw = bFace.saccadeYaw;
    _eyeOptsScratch.saccadePitch = bFace.saccadePitch;
    updateExpressiveEyePair(
      this.babyHatchlingRig.eyes,
      computeBlinkClosed01(simT, 4.2, 0),
      hGaze.yaw,
      hGaze.pitch,
      this.callReactionTimer > 0 ? 0.5 : 0.2,
      _eyeOptsScratch,
    );
  }

  private syncChapterNpcsProximity(dt: number, simT: number): void {
    for (let i = 0; i < this.npcs.length; i++) {
      const res = updateNPCProximity(
        this.npcs[i],
        this.playerPos,
        dt,
        simT,
        _npcProximityScratch,
        true,
      );
      if (res.justMet && !this.campaign.npcsMet.includes(res.npc.id)) {
        this.campaign.npcsMet.push(res.npc.id);
      }
    }
  }

  private stepPafnutiyActor(
    paf: NPCData,
    npcIndex: number,
    dt: number,
    simT: number,
    playerHidden: boolean,
    playerSpeed: number,
  ): void {
    if (!this.pafnutiyRig) return;
    paf.position.y = paf.anchorPosition.y + Math.sin(simT * 1.6) * 0.22;
    this.pafnutiyRig.group.position.set(paf.position.x, paf.position.y, paf.position.z);

    const hasSilentFins = this.campaign.upgrades.includes('silent_fins');
    const alreadyInflated = this.pafnutiySwellTimer > 0;
    const pafNoiseMult = this.kelpStealthNoiseMult / this.getCachedAllyBoons().pafnutiyCalmMult;
    const noiseCheck = stepPafnutiyNoiseCheck(
      this.playerPos,
      playerSpeed,
      paf.position,
      hasSilentFins,
      playerHidden,
      alreadyInflated,
      pafNoiseMult,
      _pafnutiyNoiseScratch,
    );
    if (noiseCheck.triggered) {
      this.pafnutiySwellTimer = 3.2;
      this.audio.playPafnutiySwell();
      this.playerVel.x += noiseCheck.knockbackDir.x * 11;
      this.playerVel.y += noiseCheck.knockbackDir.y * 5;
      this.playerVel.z += noiseCheck.knockbackDir.z * 11;
      triggerHitStop(this.combatFeel, 55, 0.09);
      triggerImpactFlash(this.combatFeel, 0.72);
      addCameraTrauma(this.combatFeel, 0.52);
      triggerFovKick(this.combatFeel, 2.4);
      triggerDirectionalRecoil(
        this.combatFeel,
        noiseCheck.knockbackDir.x,
        noiseCheck.knockbackDir.y,
        noiseCheck.knockbackDir.z,
        0.48,
      );
      this.npcs[npcIndex] = {
        ...paf,
        revealed: true,
        talkTimer: 4.5,
        activeText: paf.panicLines ?? paf.lines,
      };
      this.showToast(t(this.gameSettings.language, 'toastPafnutiySwell'));
    }

    const targetScale = this.pafnutiySwellTimer > 0 ? 2.45 : 1.0;
    this.pafnutiyScale = THREE.MathUtils.damp(this.pafnutiyScale, targetScale, 8, dt);
    this.pafnutiyRig.bodyGroup.scale.setScalar(this.pafnutiyScale);
    this.pafnutiyRig.warnLight.intensity = this.pafnutiySwellTimer > 0 ? 3.2 : 1.1;
    this.animatePafnutiyRig(paf, dt);
    this.pafnutiyMixer?.update(dt * (this.pafnutiySwellTimer > 0 ? 1.85 : 0.72));
  }

  private stepDistantWhale(dt: number, simT: number): void {
    if (!this.whaleRig) return;
    const vx = Math.cos(simT * 0.08) * 18 * 0.08;
    const vy = -Math.sin(simT * 0.14) * 1.4 * 0.14;
    const vz = Math.cos(simT * 0.05) * 12 * 0.05;
    this.whaleRig.position.x = Math.sin(simT * 0.08) * 18;
    this.whaleRig.position.y = 14.5 + Math.cos(simT * 0.14) * 1.4;
    this.whaleRig.position.z = -52 + Math.sin(simT * 0.05) * 12;

    // Continuous velocity-aligned heading (eliminates instant 180-deg flip at turning points)
    const targetYaw = Math.atan2(vx, vz);
    const yawDiff = Math.atan2(Math.sin(targetYaw - this.whaleYawSmooth), Math.cos(targetYaw - this.whaleYawSmooth));
    this.whaleYawSmooth += yawDiff * (1 - Math.exp(-dt * 1.6));
    this.whaleBankRoll = THREE.MathUtils.damp(
      this.whaleBankRoll,
      THREE.MathUtils.clamp(-yawDiff * 0.28, -0.14, 0.14),
      1.8,
      dt,
    );
    this.whaleRig.rotation.y = this.whaleYawSmooth;
    this.whaleRig.rotation.z = this.whaleBankRoll;
    this.whaleRig.rotation.x = THREE.MathUtils.clamp(-vy * 0.18, -0.12, 0.12);

    const whaleHandles = this.whaleRig.userData.whaleHandles as
      | {
          bodyPivot: THREE.Group;
          flukePivot: THREE.Group;
          leftFlipperPivot: THREE.Group;
          rightFlipperPivot: THREE.Group;
          bioMat: THREE.MeshStandardMaterial;
        }
      | undefined;
    if (whaleHandles) {
      const targetSong = this.callReactionTimer > 0 || this.whaleSongCooldown > 10 ? 0.85 : 0.15;
      this.whaleSongSmooth = THREE.MathUtils.damp(this.whaleSongSmooth, targetSong, 2.2, dt);
      const wPose = computeWhaleSwimPose(simT, this.whaleSongSmooth, _whalePoseScratch);
      whaleHandles.flukePivot.rotation.x = wPose.flukePitchX;
      whaleHandles.leftFlipperPivot.rotation.z = -wPose.leftFlipperRollZ;
      whaleHandles.leftFlipperPivot.rotation.y = wPose.flipperSweepY;
      whaleHandles.rightFlipperPivot.rotation.z = -wPose.rightFlipperRollZ;
      whaleHandles.rightFlipperPivot.rotation.y = -wPose.flipperSweepY;
      whaleHandles.bodyPivot.rotation.x = wPose.bodyPitchX;
      whaleHandles.bodyPivot.rotation.z = wPose.bodyRollZ;
      whaleHandles.bioMat.emissiveIntensity = 1.0 + this.whaleSongSmooth * 1.15;
    }
    this.whaleSongCooldown -= dt;
    if (this.whaleSongCooldown <= 0) {
      this.whaleSongCooldown = 14;
      this.audio.playWhaleSong();
    }
  }

  private stepDistantManta(dt: number, simT: number, baseY: number, baseZ: number): void {
    if (!this.mantaRig) return;
    const vx = Math.cos(simT * 0.14) * 14 * 0.14;
    const vy = Math.cos(simT * 0.34) * 0.75 * 0.34;
    const vz = -Math.sin(simT * 0.11) * 16 * 0.11;
    this.mantaRig.position.x = Math.sin(simT * 0.14) * 14;
    this.mantaRig.position.y = baseY + Math.sin(simT * 0.34) * 0.75;
    this.mantaRig.position.z = baseZ + Math.cos(simT * 0.11) * 16;
    const yaw = Math.atan2(vx, vz);
    const turnRate =
      dt > 0.001
        ? Math.atan2(Math.sin(yaw - this.mantaPrevYaw), Math.cos(yaw - this.mantaPrevYaw)) / dt
        : 0;
    this.mantaPrevYaw = yaw;
    this.mantaBankRoll = THREE.MathUtils.damp(
      this.mantaBankRoll,
      THREE.MathUtils.clamp(-turnRate * 0.55, -0.34, 0.34),
      3.5,
      dt,
    );
    this.mantaPitch = THREE.MathUtils.damp(
      this.mantaPitch,
      THREE.MathUtils.clamp(-vy * 0.42, -0.22, 0.22),
      3.2,
      dt,
    );
    this.mantaRig.rotation.y = yaw;
    this.mantaRig.rotation.z = this.mantaBankRoll;
    this.mantaRig.rotation.x = this.mantaPitch;
    this.mantaMixer?.update(dt);
  }

  private stepIceShelfCrystals(dt: number): void {
    for (let i = 0; i < this.iceShelfCrystals.length; i++) {
      this.iceShelfCrystals[i].rotation.y += dt * (0.28 + (i % 3) * 0.12);
    }
  }

  private updateChapter11Actors(dt: number): void {
    const simT = this.simTimeSec;

    this.stepIceShelfCrystals(dt);

    if (this.keshaRig && this.npcs[0]) {
      this.animateKeshaRig(this.npcs[0], dt);
    }

    if (this.borisRig && this.npcs[1]) {
      const boris = this.npcs[1];
      boris.position.y = boris.anchorPosition.y + Math.sin(simT * 1.3) * 0.24;
      this.borisRig.group.position.set(boris.position.x, boris.position.y, boris.position.z);
      if (!this.borisUsingExternalModel) {
        this.animateBorisRig(boris, dt);
      }
    }

    if (this.ch11BathyscapheRig) {
      const callBoost = this.callWaveActive > 0 ? this.callWaveActive * 3.0 : 0;
      this.ch11BathyscapheRig.propeller.rotation.z +=
        dt * ((this.ch11GateOpen ? 7.5 : 1.1) + callBoost);
      this.ch11BathyscapheRig.group.rotation.z = Math.sin(simT * 0.85) * 0.016;
      this.ch11BathyscapheRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch11GateOpen && distanceSq3(this.playerPos, _vec3) < 7.5) {
        this.completeBathyscapheAndOpenGate();
      }
      const targetOpen = this.ch11GateOpen ? 1 : 0;
      this.ch11GateAnim01 = THREE.MathUtils.damp(this.ch11GateAnim01, targetOpen, 4.2, dt);
      this.ch11BathyscapheRig.hatchDoor.position.y = 1.92 + this.ch11GateAnim01 * 2.6;
      this.syncGateLeverColors(
        this.ch11BathyscapheRig.leverMat,
        this.ch11BathyscapheRig.leverLight,
        this.ch11GateOpen,
        0x5ef799,
        0x26e8d4,
      );
    }

    this.syncChapterNpcsProximity(dt, simT);
  }

  private stepGlafiraPatrol(
    glaf: NPCData,
    dt: number,
    simT: number,
    zAmp = 2.2,
    yAmp = 0.28,
  ): void {
    if (!this.glafiraRig) return;
    const ang = simT * 0.28;
    const nx = glaf.anchorPosition.x + Math.sin(ang) * glaf.patrolRadius;
    const nz = glaf.anchorPosition.z + Math.cos(ang * 0.7) * zAmp;
    const ny = glaf.anchorPosition.y + Math.sin(simT * 1.1) * yAmp;
    const vx = Math.cos(ang) * glaf.patrolRadius * 0.28;
    const vy = Math.cos(simT * 1.1) * yAmp * 1.1;
    const vz = -Math.sin(ang * 0.7) * zAmp * 0.7 * 0.28;
    const ax = -Math.sin(ang) * glaf.patrolRadius * 0.28 * 0.28;
    const az = -Math.cos(ang * 0.7) * zAmp * 0.7 * 0.28 * 0.7 * 0.28;
    const speedSq = vx * vx + vz * vz;
    const turnRate = speedSq > 0.0001 ? (vz * ax - vx * az) / speedSq : 0;

    glaf.position.x = nx;
    glaf.position.y = ny;
    glaf.position.z = nz;
    this.glafiraRig.group.position.set(nx, ny, nz);
    const glafYaw = Math.atan2(vx, vz);
    this.glafiraBankRoll = THREE.MathUtils.damp(
      this.glafiraBankRoll,
      THREE.MathUtils.clamp(-turnRate * 0.36, -0.18, 0.18),
      3.4,
      dt,
    );
    this.glafiraPitch = THREE.MathUtils.damp(
      this.glafiraPitch,
      THREE.MathUtils.clamp(-vy * 0.32, -0.14, 0.14),
      3.2,
      dt,
    );
    this.glafiraRig.group.rotation.y = glafYaw;
    this.glafiraRig.group.rotation.z = this.glafiraBankRoll;
    this.glafiraRig.group.rotation.x = this.glafiraPitch;
    if (!this.glafiraUsingExternalModel) {
      this.animateGlafiraRig(glaf, glafYaw, dt);
    }
    this.glafiraMixer?.update(dt * 0.85);
  }

  private stepUpdraftRings(
    dt: number,
    simT: number,
    riseSpeed: number,
    maxHeight: number,
    pulseFreq: number,
  ): void {
    for (let u = 0; u < this.updraftRigs.length; u++) {
      const rings = this.updraftRigs[u].rings;
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        ring.position.y = (ring.position.y + dt * riseSpeed) % maxHeight;
        ring.scale.setScalar(0.88 + Math.sin(simT * pulseFreq + ring.position.y) * 0.12);
      }
    }
  }

  private updateChapter12Actors(dt: number): void {
    const simT = this.simTimeSec;

    this.stepIceShelfCrystals(dt);

    if (this.glafiraRig && this.npcs[0]) {
      this.stepGlafiraPatrol(this.npcs[0], dt, simT);
    }

    if (this.youngWhaleRig && this.npcs[1]) {
      const whaleNpc = this.npcs[1];
      this.youngWhaleRig.whaleGroup.position.y = Math.sin(simT * 1.4) * 0.28;
      this.youngWhaleRig.whaleGroup.rotation.z = Math.sin(simT * 0.9) * 0.06;
      const wDistSq = distanceSq3(this.playerPos, whaleNpc.position);
      if (getCharacterUpdateLOD(wDistSq) !== 'minimal') {
        const wMood = this.lastQuestState.moodByNpcId.young_whale ?? (this.ch12GateOpen ? 'happy' : 'curious');
        const singPulse = this.ch12GateOpen || this.callReactionTimer > 0 ? 0.65 : 0.2;
        const wFace = computeFacialExpressionPose(simT, whaleNpc.talkTimer, singPulse, 0, wMood, 2.7, _faceScratch);
        const wSwim = Math.sin(simT * (this.ch12GateOpen ? 3.2 : 2.1));
        const wLag = Math.sin(simT * (this.ch12GateOpen ? 3.2 : 2.1) - 0.65);
        this.youngWhaleRig.leftFlipper.rotation.z = 0.1 + wSwim * 0.24;
        this.youngWhaleRig.leftFlipperTip.rotation.z = wLag * 0.28;
        this.youngWhaleRig.rightFlipper.rotation.z = -0.1 - wSwim * 0.24;
        this.youngWhaleRig.rightFlipperTip.rotation.z = -wLag * 0.28;
        this.youngWhaleRig.flukePivot.rotation.x = Math.sin(simT * 2.4) * 0.22;
        this.youngWhaleRig.jawPivot.rotation.x = wFace.mouthOpen01 * 0.36;
        const wGaze = computeEyeGazeAngles(whaleNpc.position, 0, this.playerPos, 0.42, 0.28, _gazeScratch);
        _eyeOptsScratch.mood = wMood;
        _eyeOptsScratch.talk01 = whaleNpc.talkTimer > 0 ? 1 : 0;
        _eyeOptsScratch.squint01 = wFace.lidSquint01;
        _eyeOptsScratch.saccadeYaw = wFace.saccadeYaw;
        _eyeOptsScratch.saccadePitch = wFace.saccadePitch;
        updateExpressiveEyePair(
          this.youngWhaleRig.eyes,
          computeBlinkClosed01(simT, 2.7, 0),
          wGaze.yaw,
          wGaze.pitch,
          whaleNpc.talkTimer > 0 ? 0.35 : 0,
          _eyeOptsScratch,
        );
      }
      if (this.ch12GateOpen) {
        this.whaleSongCooldown -= dt;
        if (this.whaleSongCooldown <= 0) {
          this.whaleSongCooldown = 12;
          this.audio.playWhaleSong();
        }
      }
    }

    if (this.ch12GateRig) {
      this.ch12GateRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch12GateOpen && distanceSq3(this.playerPos, _vec3) < 7.5) {
        this.completeCh12RiftAndOpenGate();
      }
      const targetOpen = this.ch12GateOpen ? 1 : 0;
      this.ch12GateAnim01 = THREE.MathUtils.damp(this.ch12GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch12GateAnim01 * 4.5;
      this.ch12GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch12GateRig.doorRight.position.x = 2.65 + slideOffset;
      this.syncGateLeverColors(
        this.ch12GateRig.leverMat,
        this.ch12GateRig.leverLight,
        this.ch12GateOpen,
        0x5ef799,
        0x6ae8ff,
      );
    }

    this.syncChapterNpcsProximity(dt, simT);
  }

  private updateChapter13Actors(dt: number): void {
    const simT = this.simTimeSec;

    this.stepUpdraftRings(dt, simT, 3.1, 9.5, 3.4);

    if (this.mildredRig && this.npcs[0]) {
      this.stepMildredRig(this.npcs[0], dt, simT, 0.48, 1.5, 0.95, 0.45, 'happy');
    }

    if (this.glafiraRig && this.npcs[1]) {
      this.stepGlafiraPatrol(this.npcs[1], dt, simT);
    }

    if (this.ch13GateRig) {
      const ringCount = this.ch13GateRig.ringMats.length;
      for (let i = 0; i < ringCount; i++) {
        const done =
          i === 0 ? this.ch13KelpDone : i === 1 ? this.ch13SlipDone : i === 2 ? this.ch13DuetDone : false;
        const mat = this.ch13GateRig.ringMats[i];
        const targetHex = done ? 0x5ef799 : 0x144f5c;
        if (mat.emissive.getHex() !== targetHex) {
          mat.emissive.setHex(targetHex);
        }
        const callRes = this.callWaveActive > 0 ? this.callWaveActive * 0.55 : 0;
        mat.emissiveIntensity =
          (done ? 1.85 + Math.sin(simT * 3.0 + i) * 0.25 : 0.45) + callRes;
        this.ch13GateRig.ringMeshes[i].rotation.z += dt * ((done ? 1.4 : 0.25) + callRes * 1.2);
      }
      const readyForDuet = this.ch13KelpDone && this.ch13SlipDone;
      const crystalHex = this.ch13DuetDone ? 0x5ef799 : readyForDuet ? 0xffe49e : 0x3b6e78;
      if (this.ch13GateRig.duetCrystalMat.emissive.getHex() !== crystalHex) {
        this.ch13GateRig.duetCrystalMat.emissive.setHex(crystalHex);
      }
      const callCrystalBoost = this.callWaveActive > 0 ? this.callWaveActive * 0.75 : 0;
      this.ch13GateRig.duetCrystalMat.emissiveIntensity =
        (this.ch13DuetDone
          ? 2.4 + Math.sin(simT * 2.4) * 0.18
          : readyForDuet
            ? 1.7 + Math.sin(simT * 4.2) * 0.35
            : 0.55) + callCrystalBoost;
      this.ch13GateRig.duetLight.intensity =
        (this.ch13DuetDone ? 3.2 : readyForDuet ? 2.6 : 1.1) + callCrystalBoost * 0.9;

      const targetOpen = this.ch13DuetDone ? 1 : 0;
      this.ch13GateAnim01 = THREE.MathUtils.damp(this.ch13GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch13GateAnim01 * 4.3;
      this.ch13GateRig.doorLeft.position.x = -2.2 - slideOffset;
      this.ch13GateRig.doorRight.position.x = 2.2 + slideOffset;
    }

    this.syncChapterNpcsProximity(dt, simT);
  }

  private updateChapter14Actors(dt: number): void {
    const simT = this.simTimeSec;

    this.stepUpdraftRings(dt, simT, this.ch14BeaconLit ? 3.8 : 1.9, 10.2, 3.6);

    if (this.keshaRig && this.npcs[0]) {
      this.animateKeshaRig(this.npcs[0], dt);
    }

    if (this.borisRig && this.npcs[1]) {
      const boris = this.npcs[1];
      boris.position.y = boris.anchorPosition.y + Math.sin(simT * 1.3) * 0.24;
      this.borisRig.group.position.set(boris.position.x, boris.position.y, boris.position.z);
      if (!this.borisUsingExternalModel) {
        this.animateBorisRig(boris, dt);
      }
    }

    if (this.ch14LighthouseRig) {
      const callBeacon = this.callWaveActive > 0 ? this.callWaveActive * 0.65 : 0;
      this.ch14LighthouseRig.beaconPivot.rotation.y +=
        dt * ((this.ch14BeaconLit ? 1.85 : 0.3) + callBeacon * 0.9);
      this.ch14LighthouseRig.lensMat.emissiveIntensity =
        (this.ch14BeaconLit ? 2.6 + Math.sin(simT * 3.0) * 0.35 : 0.75) + callBeacon;
      this.ch14LighthouseRig.beaconLight.intensity =
        (this.ch14BeaconLit ? 5.2 + Math.sin(simT * 3.0) * 0.4 : 2.1) + callBeacon * 1.4;
      const beamMat = this.ch14LighthouseRig.beamCone.material as THREE.MeshBasicMaterial;
      beamMat.opacity =
        (this.ch14BeaconLit ? 0.32 + Math.sin(simT * 3.0) * 0.04 : 0.08) + callBeacon * 0.08;

      this.ch14LighthouseRig.leverGroup.getWorldPosition(_vec3);
      if (!this.ch14BeaconLit && distanceSq3(this.playerPos, _vec3) < 8.0) {
        this.completeCh14LighthouseAndOpenGate();
      }
      this.syncGateLeverColors(
        this.ch14LighthouseRig.leverMat,
        this.ch14LighthouseRig.leverLight,
        this.ch14BeaconLit,
        0x5ef799,
        0xffba42,
      );
    }

    if (this.ch14GateRig) {
      const targetOpen = this.ch14BeaconLit ? 1 : 0;
      this.ch14GateAnim01 = THREE.MathUtils.damp(this.ch14GateAnim01, targetOpen, 4.2, dt);
      const slideOffset = this.ch14GateAnim01 * 4.5;
      this.ch14GateRig.doorLeft.position.x = -2.65 - slideOffset;
      this.ch14GateRig.doorRight.position.x = 2.65 + slideOffset;
    }

    this.syncChapterNpcsProximity(dt, simT);
  }

  private updateChapter15Actors(dt: number): void {
    const simT = this.simTimeSec;

    if (this.ch15TempleAltarRig) {
      const altar = this.ch15TempleAltarRig;
      altar.heartOrb.rotation.y += dt * 0.9;
      altar.heartOrb.position.y = 4.1 + Math.sin(simT * 2.2) * 0.22;
      altar.heartOrb.scale.setScalar(1 + Math.sin(simT * 3.1) * 0.07);
      for (let i = 0; i < altar.harpRings.length; i++) {
        altar.harpRings[i].rotation.y += dt * (i === 0 ? 0.55 : -0.45);
        altar.harpRings[i].rotation.z += dt * (i === 0 ? 0.3 : -0.35);
      }
      altar.heartMat.emissiveIntensity =
        (this.campaign.chosenEnding ? 2.8 : 2.0) + Math.sin(simT * 3.2) * 0.35;
      altar.heartLight.intensity =
        (this.campaign.chosenEnding ? 4.2 : 3.1) + Math.sin(simT * 2.4) * 0.4;

      if (
        !this.campaign.chosenEnding &&
        !this.endingChoiceOpen &&
        distanceSq3(this.playerPos, CHAPTER_15_TEMPLE_ALTAR_POS) < 20
      ) {
        this.openTempleEndingChoice();
      }
    }

    if (this.mildredRig && this.npcs[0]) {
      this.stepMildredRig(this.npcs[0], dt, simT, 0.45, 1.4, 0.9, 0.45, 'happy');
    }

    if (this.queenAnglerRig && this.npcs[1]) {
      const queen = this.npcs[1];
      queen.position.y = queen.anchorPosition.y + Math.sin(simT * 1.35) * 0.28;
      this.queenAnglerRig.group.position.set(queen.position.x, queen.position.y, queen.position.z);
      this.animateQueenAnglerRig(queen, 0, dt);
    }

    this.syncChapterNpcsProximity(dt, simT);
  }

  private stepMildredRig(
    m: NPCData,
    dt: number,
    simT: number,
    swayXRate: number,
    swayXAmp: number,
    swayYRate: number,
    swayYAmp: number,
    forcedMood?: CharacterMood,
    alwaysAnimateFace = false,
    gazeOverrideYaw?: number,
  ): void {
    if (!this.mildredRig) return;
    const vx = Math.cos(simT * swayXRate) * swayXAmp * swayXRate;
    const vy = Math.cos(simT * swayYRate) * swayYAmp * swayYRate;
    m.position.x = m.anchorPosition.x + Math.sin(simT * swayXRate) * swayXAmp;
    m.position.y = m.anchorPosition.y + Math.sin(simT * swayYRate) * swayYAmp;
    this.mildredRig.group.position.set(m.position.x, m.position.y, m.position.z);

    // Thrust banking & bell lean into horizontal/vertical jellyfish drift
    this.mildredRig.group.rotation.z = THREE.MathUtils.damp(
      this.mildredRig.group.rotation.z,
      THREE.MathUtils.clamp(-vx * 0.11, -0.18, 0.18),
      5.5,
      dt,
    );
    this.mildredRig.group.rotation.x = THREE.MathUtils.damp(
      this.mildredRig.group.rotation.x,
      THREE.MathUtils.clamp(vy * 0.09, -0.14, 0.14),
      5.5,
      dt,
    );
    if (this.mildredUsingExternalModel) return;

    const targetExcite = this.callReactionTimer > 0 ? 1.0 : 0.0;
    this.mildredExcite = THREE.MathUtils.damp(this.mildredExcite, targetExcite, 5.2, dt);
    this.mildredBellPhase += dt * (2.1 + this.mildredExcite * 1.15);

    const pulseAmp = 0.08 + this.mildredExcite * 0.028;
    const mPulse = Math.sin(this.mildredBellPhase);
    this.mildredRig.bell.scale.set(
      1 + mPulse * pulseAmp,
      1 - mPulse * pulseAmp,
      1 + mPulse * pulseAmp,
    );
    for (let li = 0; li < this.mildredRig.bellLobes.length; li++) {
      this.mildredRig.bellLobes[li].scale.y =
        0.52 + Math.sin(this.mildredBellPhase - 0.35 + li * 0.65) * (0.14 + this.mildredExcite * 0.04);
    }
    const mildredTentacles = this.mildredRig.tentacles;
    for (let idx = 0; idx < mildredTentacles.length; idx++) {
      mildredTentacles[idx].rotation.z =
        Math.sin(this.mildredBellPhase - 0.65 + idx * 0.72) * 0.14 - vx * 0.08;
    }

    const mDistSq = distanceSq3(this.playerPos, m.position);
    if (alwaysAnimateFace || getCharacterUpdateLOD(mDistSq) !== 'minimal') {
      const mMood: CharacterMood =
        forcedMood ?? this.lastQuestState.moodByNpcId.mildred ?? 'curious';
      const mFace = computeFacialExpressionPose(
        simT,
        m.talkTimer,
        forcedMood === 'happy' ? 0.35 : this.mildredExcite * 0.7,
        mMood === 'alarmed' ? 0.65 : 0,
        mMood,
        0.85,
        _faceScratch,
      );
      const oralLag = -vx * 0.06;
      for (let oi = 0; oi < this.mildredRig.oralArmChains.length; oi++) {
        const ch = this.mildredRig.oralArmChains[oi];
        const amp = 0.14 + this.mildredExcite * 0.14;
        ch.root.rotation.x = Math.sin(this.mildredBellPhase - 0.4 + oi * 1.1) * amp + oralLag;
        ch.mid.rotation.x = Math.sin(this.mildredBellPhase - 1.15 + oi * 1.1) * (amp + 0.06);
        ch.tip.rotation.x = Math.sin(this.mildredBellPhase - 1.9 + oi * 1.1) * (amp + 0.12);
      }
      this.mildredRig.upperLip.position.y = 0.02 + mFace.upperLipLift * 0.05;
      this.mildredRig.jawPivot.rotation.x = mFace.mouthOpen01 * 0.28;
      const mGaze = computeEyeGazeAngles(m.position, 0, this.playerPos, 0.42, 0.28, _gazeScratch);
      _eyeOptsScratch.mood = mMood;
      _eyeOptsScratch.talk01 = m.talkTimer > 0 ? 1 : 0;
      _eyeOptsScratch.squint01 = mFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = mFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = mFace.saccadePitch;
      updateExpressiveEyePair(
        this.mildredRig.eyes,
        computeBlinkClosed01(simT, 0.85, mMood === 'alarmed' ? 0.7 : 0),
        gazeOverrideYaw ?? mGaze.yaw,
        gazeOverrideYaw !== undefined ? 0 : mGaze.pitch,
        m.talkTimer > 0 ? 0.35 : forcedMood === 'happy' ? 0.2 : 0,
        _eyeOptsScratch,
      );
    }
  }

  private animateBorisRig(boris: NPCData, dt: number): void {
    if (!this.borisRig) return;
    const simT = this.simTimeSec;
    const distSq = distanceSq3(this.playerPos, boris.position);
    const lod = getCharacterUpdateLOD(distSq);
    this.borisExcite = THREE.MathUtils.damp(
      this.borisExcite,
      this.callReactionTimer > 0 ? 1 : 0,
      6.0,
      dt,
    );
    const callBoost = this.borisExcite * 1.5;
    const talkActive = boris.talkTimer > 0 || this.borisExcite > 0.15;
    const bGaze = computeEyeGazeAngles(boris.position, 0, this.playerPos, 0.42, 0.28, _gazeScratch);
    const bMood = this.lastQuestState.moodByNpcId.boris ?? 'curious';
    const bFace = computeFacialExpressionPose(
      simT,
      boris.talkTimer + callBoost,
      0,
      0,
      bMood,
      1.3,
      _faceScratch,
    );

    const targetHeadYaw = THREE.MathUtils.clamp(bGaze.yaw * 0.48, -0.35, 0.35);
    this.borisHeadYaw = THREE.MathUtils.damp(this.borisHeadYaw, targetHeadYaw, 7.5, dt);
    this.borisRig.headGroup.rotation.y = this.borisHeadYaw;
    this.borisRig.headGroup.rotation.x =
      Math.sin(simT * 1.8) * 0.055 + bGaze.pitch * 0.25 + bFace.headNodX;
    this.borisRig.headGroup.rotation.z = bFace.headTiltZ - this.borisHeadYaw * 0.14;
    // Gentle mantle breathing tilt on Boris's whole posture
    this.borisRig.group.rotation.z =
      Math.sin(simT * 1.3 + 0.6) * 0.045 + (talkActive ? Math.sin(simT * 3.1) * 0.025 : 0);

    if (lod !== 'minimal') {
      this.borisRig.upperLip.position.y = 0.29 + bFace.upperLipLift * 0.06;
      this.borisRig.jawPivot.rotation.x = bFace.mouthOpen01 * 0.34;
      _eyeOptsScratch.mood = bMood;
      _eyeOptsScratch.talk01 = talkActive ? 1 : 0;
      _eyeOptsScratch.squint01 = bFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = bFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = bFace.saccadePitch;
      updateExpressiveEyePair(
        this.borisRig.eyes,
        computeBlinkClosed01(simT, 1.3, 0),
        bGaze.yaw - this.borisHeadYaw * 0.45,
        bGaze.pitch,
        talkActive ? 0.35 : 0,
        _eyeOptsScratch,
      );
      this.borisRig.wrenchProp.rotation.x =
        -0.35 + Math.sin(simT * (talkActive ? 4.4 : 1.9) - 0.35) * (talkActive ? 0.36 : 0.14);
      this.borisRig.wrenchProp.rotation.z = Math.cos(simT * 2.5) * 0.24;
      for (let idx = 0; idx < this.borisRig.tentacleChains.length; idx++) {
        const ch = this.borisRig.tentacleChains[idx];
        const ang = computeOctopusTentacleSegmentAngles(
          idx,
          this.borisRig.tentacleChains.length,
          simT,
          1.4,
          0.14 + this.borisExcite * 0.41,
          boris.talkTimer + callBoost,
          _tentacleAngScratch,
        );
        ch.base.rotation.x = ang.basePitch;
        ch.mid.rotation.x = ang.midCurl;
        ch.tip.rotation.x = ang.tipWhip;
        if (ch.fingerL && ch.fingerR) {
          const pinch = idx === 0 ? 0.08 : 0.18 + Math.sin(simT * 3.8 + idx) * 0.14;
          ch.fingerL.rotation.y = pinch;
          ch.fingerR.rotation.y = -pinch;
        }
      }
    }
  }

  private animatePafnutiyRig(paf: NPCData, dt: number): void {
    if (!this.pafnutiyRig) return;
    const simT = this.simTimeSec;
    const distSq = distanceSq3(this.playerPos, paf.position);
    const alarm = this.pafnutiySwellTimer > 0 ? 1.0 : 0.0;
    const swell01 = THREE.MathUtils.clamp((this.pafnutiyScale - 1.0) / 1.45, 0, 1);

    const pGaze = computeEyeGazeAngles(paf.position, 0, this.playerPos, 0.42, 0.28, _gazeScratch);
    const targetYaw = THREE.MathUtils.clamp(pGaze.yaw * 0.38, -0.35, 0.35);
    this.pafnutiyBodyYaw = THREE.MathUtils.damp(this.pafnutiyBodyYaw, targetYaw, 6.2, dt);
    this.pafnutiyRig.group.rotation.y = this.pafnutiyBodyYaw;
    this.pafnutiyRig.group.rotation.z =
      Math.sin(simT * 1.6 + 0.5) * (0.045 + swell01 * 0.04) - this.pafnutiyBodyYaw * 0.15;

    const finFreq = 4.8 + swell01 * 5.7;
    const finWave = Math.sin(simT * finFreq);
    this.pafnutiyRig.leftFin.rotation.z = 1.25 + finWave * (0.28 + swell01 * 0.1);
    this.pafnutiyRig.rightFin.rotation.z = -1.25 - finWave * (0.28 + swell01 * 0.1);
    this.pafnutiyRig.tailPivot.rotation.y = Math.sin(simT * (finFreq * 0.9) - 0.45) * 0.34;
    for (let r = 0; r < this.pafnutiyRig.leftFinRays.length; r++) {
      const rw = Math.sin(simT * finFreq - r * 0.35) * 0.18;
      this.pafnutiyRig.leftFinRays[r].rotation.z = rw;
      this.pafnutiyRig.rightFinRays[r].rotation.z = -rw;
    }
    if (getCharacterUpdateLOD(distSq) !== 'minimal') {
      const pMood = this.lastQuestState.moodByNpcId.pafnutiy ?? (alarm > 0 ? 'alarmed' : 'curious');
      const pFace = computeFacialExpressionPose(
        simT,
        paf.talkTimer,
        alarm * 0.65,
        alarm,
        pMood,
        2.1,
        _faceScratch,
      );
      const cheekScale = 1 + Math.max(pFace.cheekPuff01, swell01) * 0.38;
      this.pafnutiyRig.leftCheek.scale.setScalar(cheekScale);
      this.pafnutiyRig.rightCheek.scale.setScalar(cheekScale);
      // Tie spine bristle extension directly to damped inflation volume + alarm tremor
      const bristleOut = swell01 * 0.16 + (alarm > 0 ? Math.sin(simT * 12) * 0.035 * swell01 : 0);
      for (let sIdx = 0; sIdx < this.pafnutiyRig.spines.length; sIdx++) {
        const spMesh = this.pafnutiyRig.spines[sIdx];
        const baseDir = spMesh.userData.baseDir as THREE.Vector3 | undefined;
        if (baseDir) {
          spMesh.position.copy(baseDir).multiplyScalar(0.84 + bristleOut);
        }
      }
      this.pafnutiyRig.upperLip.position.y = -0.02 + pFace.upperLipLift * 0.05;
      this.pafnutiyRig.jawPivot.rotation.x = pFace.mouthOpen01 * 0.45;
      _eyeOptsScratch.mood = pMood;
      _eyeOptsScratch.talk01 = paf.talkTimer > 0 ? 1 : 0;
      _eyeOptsScratch.squint01 = pFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = pFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = pFace.saccadePitch;
      updateExpressiveEyePair(
        this.pafnutiyRig.eyes,
        computeBlinkClosed01(simT, 2.1, alarm),
        pGaze.yaw - this.pafnutiyBodyYaw * 0.5,
        pGaze.pitch,
        alarm,
        _eyeOptsScratch,
      );
    }
  }

  private animateCrabSquad(
    crabs: ArticulatedCrabUnit[],
    npc: NPCData | undefined,
    isCritic: boolean,
    dt = 0.016,
  ): void {
    const simT = this.simTimeSec;
    const npcPos = npc?.position ?? this.playerPos;
    const distSq = distanceSq3(this.playerPos, npcPos);
    const lod = getCharacterUpdateLOD(distSq);
    const targetExcite = this.callReactionTimer > 0 || (npc?.talkTimer ?? 0) > 0 ? 1 : 0;
    this.crabExcite = THREE.MathUtils.damp(this.crabExcite, targetExcite, 4.6, dt);
    const talkTimer = (npc?.talkTimer ?? 0) + this.crabExcite * 1.35;
    const crabId = isCritic ? 'critic_crabs' : 'hermit_crabs';
    const crabMood = this.lastQuestState.moodByNpcId[crabId] ?? (talkTimer > 0.1 ? 'talking' : 'curious');

    for (let c = 0; c < crabs.length; c++) {
      const u = crabs[c];
      const phaseOff = c * 1.37;
      const pose = computeMultiJointCrabGaitPose(
        simT,
        0.35 + this.crabExcite * 0.25,
        talkTimer,
        crabMood,
        isCritic,
        phaseOff,
        _crabPoseScratch,
      );
      u.bodyGroup.position.y = pose.shellBobY + Math.sin(simT * 2.1 + phaseOff) * 0.012;
      u.bodyGroup.rotation.z = pose.shellRoll + Math.sin(simT * 1.6 + phaseOff) * 0.025;
      u.bodyGroup.rotation.x = pose.torsoPitch - this.crabExcite * 0.06;
      if (lod === 'minimal') continue;

      const cFace = computeFacialExpressionPose(simT, talkTimer, 0, 0, crabMood, phaseOff, _faceScratch);
      const cGaze = computeEyeGazeAngles(npcPos, u.root.rotation.y, this.playerPos, 0.42, 0.28, _gazeScratch);
      u.headPivot.rotation.y = cGaze.yaw * 0.42 + pose.eyeSwivelY * 0.3;
      u.headPivot.rotation.x = cFace.headNodX;
      u.jawPivot.rotation.x = pose.mandibleOpen01 * 0.38;
      u.antennae.rotation.x = pose.antennaeWave + Math.sin(simT * (4.2 + this.crabExcite * 3.8) + phaseOff) * 0.08;
      _eyeOptsScratch.mood = crabMood;
      _eyeOptsScratch.talk01 = talkTimer > 0.1 ? 1 : 0;
      _eyeOptsScratch.squint01 = cFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = cFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = cFace.saccadePitch;
      updateExpressiveEyePair(
        u.eyes,
        computeBlinkClosed01(simT, c * 1.15, 0),
        cGaze.yaw,
        cGaze.pitch,
        talkTimer > 0.1 ? 0.35 : 0,
        _eyeOptsScratch,
      );

      for (let li = 0; li < u.legChains.length; li++) {
        const chain = u.legChains[li];
        chain.hip.rotation.x = pose.legStrides[li % pose.legStrides.length];
        chain.knee.rotation.z = (li < 3 ? -1 : 1) * pose.kneeBends[li % pose.kneeBends.length];
      }
      const clawSnap = this.crabExcite * 0.12;
      if (u.arms[0]) {
        u.arms[0].shoulder.rotation.x = -pose.clawRaiseL - clawSnap;
        u.arms[0].elbow.rotation.x = pose.elbowPitchL;
        u.arms[0].elbow.rotation.y = Math.sin(simT * 2.2 + c) * (0.14 + clawSnap * 0.6);
        u.arms[0].wrist.rotation.z = pose.wristTwistL;
        u.arms[0].upperPincer.rotation.x = -pose.pincerOpenL;
        u.arms[0].lowerPincer.rotation.x = pose.pincerOpenL * 0.7;
      }
      if (u.arms[1]) {
        u.arms[1].shoulder.rotation.x = -pose.clawRaiseR - clawSnap * 0.85;
        u.arms[1].elbow.rotation.x = pose.elbowPitchR;
        u.arms[1].elbow.rotation.y = -Math.cos(simT * 2.1 + c) * (0.14 + clawSnap * 0.6);
        u.arms[1].wrist.rotation.z = pose.wristTwistR;
        u.arms[1].upperPincer.rotation.x = -pose.pincerOpenR;
        u.arms[1].lowerPincer.rotation.x = pose.pincerOpenR * 0.7;
      }
    }
  }

  private animateGlafiraRig(glaf: NPCData, facingYaw: number, dt = 0.016): void {
    if (!this.glafiraRig) return;
    const simT = this.simTimeSec;
    const distSq = distanceSq3(this.playerPos, glaf.position);
    const lod = getCharacterUpdateLOD(distSq);
    const gMood = this.lastQuestState.moodByNpcId.glafira ?? 'calm';
    const kin = computeTurtleFlipperKinematics(simT, 0.7, 0, gMood, _turtleKinScratch);

    if (this.glafiraRig.flipperChains[0]) {
      const leftF = this.glafiraRig.flipperChains[0];
      leftF.root.rotation.z = -kin.shoulderLiftL;
      leftF.root.rotation.x = kin.shoulderSweepL;
      leftF.blade.rotation.z = -kin.elbowTwistL;
    }
    if (this.glafiraRig.flipperChains[1]) {
      const rightF = this.glafiraRig.flipperChains[1];
      rightF.root.rotation.z = kin.shoulderLiftR;
      rightF.root.rotation.x = kin.shoulderSweepR;
      rightF.blade.rotation.z = kin.elbowTwistR;
    }

    if (lod !== 'minimal') {
      const callBoost = this.callReactionTimer > 0 ? 0.9 : 0;
      const gFace = computeFacialExpressionPose(
        simT,
        glaf.talkTimer + callBoost,
        callBoost * 0.5,
        0,
        gMood,
        1.8,
        _faceScratch,
      );
      const targetNeck = kin.neckExtend + (this.callReactionTimer > 0 ? 0.07 : 0);
      this.glafiraNeckExtend = THREE.MathUtils.damp(this.glafiraNeckExtend, targetNeck, 4.2, dt);
      this.glafiraRig.neckPivot.position.z = 1.08 + this.glafiraNeckExtend;
      const gGaze = computeEyeGazeAngles(glaf.position, facingYaw, this.playerPos, 0.42, 0.28, _gazeScratch);
      const targetHeadYaw = THREE.MathUtils.clamp(gGaze.yaw * 0.55, -0.42, 0.42);
      this.glafiraHeadYaw = THREE.MathUtils.damp(this.glafiraHeadYaw, targetHeadYaw, 4.8, dt);
      this.glafiraRig.headPivot.rotation.y = this.glafiraHeadYaw;
      this.glafiraRig.headPivot.rotation.x = gGaze.pitch * 0.35 + kin.headNod + gFace.headNodX;
      this.glafiraRig.headPivot.rotation.z = gFace.headTiltZ - this.glafiraBankRoll * 0.45;
      this.glafiraRig.upperBeak.position.y = -0.02 + gFace.upperLipLift * 0.04;
      this.glafiraRig.jawPivot.rotation.x = gFace.mouthOpen01 * 0.34;
      _eyeOptsScratch.mood = gMood;
      _eyeOptsScratch.talk01 = glaf.talkTimer > 0 ? 1 : 0;
      _eyeOptsScratch.squint01 = gFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = gFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = gFace.saccadePitch;
      updateExpressiveEyePair(
        this.glafiraRig.eyes,
        computeBlinkClosed01(simT, 1.8, 0),
        gGaze.yaw - this.glafiraHeadYaw * 0.45,
        gGaze.pitch,
        glaf.talkTimer > 0 || this.callReactionTimer > 0 ? 0.28 : 0,
        _eyeOptsScratch,
      );
    }
  }

  private animateQueenAnglerRig(queen: NPCData, facingYaw: number, dt = 0.016): void {
    if (!this.queenAnglerRig) return;
    const simT = this.simTimeSec;
    const distSq = distanceSq3(this.playerPos, queen.position);
    const qMood = this.lastQuestState.moodByNpcId.queen_angler ?? 'curious';
    const callReact = this.callReactionTimer > 0;
    const targetQExcite = callReact || this.queenEscortReady || queen.talkTimer > 0 ? 1 : 0;
    this.queenExcite = THREE.MathUtils.damp(this.queenExcite, targetQExcite, 3.8, dt);

    const swimRate = 4.2 + this.queenExcite * 1.4;
    this.queenAnglerRig.pedunclePivot.rotation.y = Math.sin(simT * swimRate - 0.55) * (0.18 + this.queenExcite * 0.05);
    this.queenAnglerRig.tailPivot.rotation.y = Math.sin(simT * swimRate - 1.2) * (0.36 + this.queenExcite * 0.08);
    const qFin = Math.sin(simT * (4.6 + this.queenExcite * 1.6));
    this.queenAnglerRig.leftFin.rotation.z = 1.1 + qFin * (0.22 + this.queenExcite * 0.06);
    this.queenAnglerRig.rightFin.rotation.z = -1.1 - qFin * (0.22 + this.queenExcite * 0.06);
    for (let r = 0; r < this.queenAnglerRig.leftFinRays.length; r++) {
      const rw = Math.sin(simT * (4.6 + this.queenExcite * 1.2) - r * 0.42) * 0.16;
      this.queenAnglerRig.leftFinRays[r].rotation.z = rw;
      this.queenAnglerRig.rightFinRays[r].rotation.z = -rw;
    }

    // Damped continuous esca pendulum (eliminates phase jump when Call triggers)
    this.queenEscaPhase += dt * (2.25 + this.queenExcite * 1.45);
    if (this.queenEscaPhase > 6283.185) this.queenEscaPhase -= 6283.185;
    const escaAmp = 0.14 + this.queenExcite * 0.11;
    this.queenAnglerRig.escaArm.rotation.x = Math.sin(this.queenEscaPhase) * escaAmp;
    this.queenAnglerRig.escaArm.rotation.y = Math.cos(this.queenEscaPhase * 0.72) * (0.11 + this.queenExcite * 0.06);
    this.queenAnglerRig.escaArm.rotation.z = Math.sin(this.queenEscaPhase * 0.54) * 0.07;

    // Subtle heavy abyssal breathing pitch heave on the main body group
    this.queenAnglerRig.group.rotation.x = Math.sin(simT * 1.65) * 0.032 - this.queenExcite * 0.04;

    if (getCharacterUpdateLOD(distSq) !== 'minimal') {
      const qFace = computeFacialExpressionPose(
        simT,
        queen.talkTimer + this.queenExcite * 0.85,
        this.queenExcite * 0.5,
        qMood === 'alarmed' ? 0.5 : 0,
        qMood,
        2.5,
        _faceScratch,
      );
      const qGaze = computeEyeGazeAngles(queen.position, facingYaw, this.playerPos, 0.42, 0.28, _gazeScratch);
      const breathJaw = 0.048 + Math.sin(simT * 1.65 - 0.4) * 0.036;
      this.queenAnglerRig.jawPivot.rotation.x = breathJaw + qFace.mouthOpen01 * 0.42;
      _eyeOptsScratch.mood = qMood;
      _eyeOptsScratch.talk01 = queen.talkTimer > 0 ? 1 : 0;
      _eyeOptsScratch.squint01 = qFace.lidSquint01;
      _eyeOptsScratch.saccadeYaw = qFace.saccadeYaw;
      _eyeOptsScratch.saccadePitch = qFace.saccadePitch;
      updateExpressiveEyePair(
        this.queenAnglerRig.eyes,
        computeBlinkClosed01(simT, 2.5, qMood === 'alarmed' ? 0.6 : 0),
        qGaze.yaw,
        qGaze.pitch,
        queen.talkTimer > 0 || this.queenEscortReady || callReact ? 0.45 : 0,
        _eyeOptsScratch,
      );
    }
  }

  private handlePlayerHurt(overrideToastKey?: 'toastVentHit'): void {
    const damage = DIFFICULTY_PRESETS[this.gameSettings.difficulty].damagePerHit;
    this.campaign = recordChapterHit(this.campaign);
    this.health = Math.max(0, this.health - damage);
    this.hurtInvulnTimer = 1.6;
    triggerHitStop(this.combatFeel, 78, 0.05);
    addCameraTrauma(this.combatFeel, 0.85);
    triggerFovKick(this.combatFeel, -4.2);
    triggerDirectionalRecoil(
      this.combatFeel,
      this.playerPos.x - this.squid.position.x,
      0.28,
      this.playerPos.z - this.squid.position.z,
      0.68,
    );
    this.audio.playHurt();

    const lang = this.gameSettings.language;
    if (this.health <= 0) {
      this.campaign = recordRoomDeath(this.campaign);
      this.outcome = 'defeat';
      this.clearTransientInputs();
      this.clearSwimTarget();
      stopSwimMotion(this.swimState);
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.syncBodyState('gameover');
      this.audio.setPaused(true);
      this.emitHUD(true);
    } else {
      const ch = this.activeSceneChapter;
      const hurtToastKey =
        overrideToastKey ??
        (ch === 4 || ch === 5 || ch === 7
          ? 'toastHurtVertebra'
          : ch === 3 || ch === 8
            ? 'toastHurtKelp'
            : ch === 2 || ch === 9
              ? 'toastHurtCrate'
              : 'toastHurtCoral');
      this.showToast(t(lang, hurtToastKey));
    }
  }

  private completeCurrentChapter(_completionLabel: string): void {
    const lang = this.gameSettings.language;
    const ch = this.activeSceneChapter;
    this.outcome = 'victory';
    if (ch === 1 && !this.campaign.ch1OpeningCompleted) {
      this.campaign = { ...this.campaign, ch1OpeningCompleted: true };
    }
    this.completionLabel = t(lang, `ch${ch}CompleteLabel` as 'ch1CompleteLabel');
    this.eggEchoText = ch <= 10 ? t(lang, `echoCh${ch}End` as 'echoCh1End') : null;

    if (ch === 10) {
      this.hatchlingBorn = true;
      this.campaign = completeHatchlingQuest(this.campaign);
      this.carriedEggRig.visible = false;
      if (this.babyHatchlingRig) {
        this.babyHatchlingRig.group.visible = true;
        this.babyHatchlingRig.group.position.set(
          this.playerPos.x + 1.0,
          this.playerPos.y + 0.35,
          this.playerPos.z - 0.6,
        );
      }
      this.callWaveActive = 1.0;
      this.callWaveMat.color.set('#ffe594');
      this.callWaveRing.position.copy(this.playerPos);
      this.callWaveRing.scale.setScalar(0.8);
      this.spawnBubbleBurst(this.playerPos, 24, 1.4);
      this.audio.playHatchlingCelebration();
      this.showToast(t(lang, 'toastHatchlingBorn'));
    } else {
      this.audio.playLullabyMotif();
    }

    const pearlIds = new Array<string>(this.activePearls.length);
    for (let i = 0; i < this.activePearls.length; i++) {
      pearlIds[i] = this.activePearls[i].id;
    }
    const mastery = completeChapterMastery(
      this.campaign,
      ch,
      pearlIds,
      CHAPTER_LORE_RELICS[ch]?.id,
    );
    this.campaign = mastery.state;
    this.lastChapterRank = mastery.rank;
    this.lastAwardedSRankBonus = mastery.awardedSRankBonus;
    this.lastChapterMastery = mastery.mastery;
    this.lastAwardedAllStarsBonus = mastery.awardedAllStarsBonus;

    const highestNext = (ch < 14 ? Math.min(14, ch + 1) : ch === 14 ? 14 : 15) as ChapterId;
    const saved = saveCampaignProgress(this.campaign, highestNext);
    this.savedHighestChapter = saved.highestChapter;
    this.savedPearls = saved.pearls;
    this.checkSecretTempleUnlock(true);

    const schoolGradeSuffix =
      ch === 13
        ? `, Tide School ${evaluateTideSchoolGrade(this.ch13LessonsCount, this.campaign.chapterHitsTaken)}`
        : '';
    const telemetry = buildBalanceTelemetry(this.campaign, this.playElapsedSec);
    console.log(
      `[Abyssal Lullaby] Telemetry (Ch.${ch}, Rank ${mastery.rank}${schoolGradeSuffix}):`,
      telemetry,
    );

    this.clearTransientInputs();
    this.clearSwimTarget();
    stopSwimMotion(this.swimState);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.syncBodyState('gameover');
    this.audio.setPaused(true);
    this.emitHUD(true);
  }

  private updateCameraRig(dt: number): void {
    const lookDir = computeSwimForward(
      this.swimState.camYaw,
      this.swimState.camPitch,
      _lookFwd,
    );

    // Bind OrbitControls target strictly to character position (enablePan = false)
    this.controls.target.set(
      this.playerPos.x,
      this.playerPos.y + 0.35,
      this.playerPos.z,
    );

    const dist = clampCameraZoom(this.cameraOffset.distance);
    const ch = this.activeSceneChapter;
    const tx = this.controls.target.x;
    const ty = this.controls.target.y;
    const tz = this.controls.target.z;
    const camMoved =
      ch !== this.lastCamClearChapter ||
      Math.abs(tx - this.lastCamClearX) > 0.03 ||
      Math.abs(ty - this.lastCamClearY) > 0.03 ||
      Math.abs(tz - this.lastCamClearZ) > 0.03 ||
      Math.abs(this.swimState.camYaw - this.lastCamClearYaw) > 0.008 ||
      Math.abs(this.swimState.camPitch - this.lastCamClearPitch) > 0.008 ||
      Math.abs(dist - this.lastCamClearDistIn) > 0.03;

    // Pull camera smoothly forward if seabed ridges rise between target and ideal orbit point
    let safeDist = this.lastCamClearSafeDist;
    if (camMoved || dt > 2) {
      safeDist = dist;
      for (let s = 1; s < 3; s++) {
        const sampleDist = dist * (s / 3);
        const sx = tx - lookDir.x * sampleDist;
        const sy = ty - lookDir.y * sampleDist;
        const sz = tz - lookDir.z * sampleDist;
        const fY = getChapterFloorHeight(ch, sx, sz) + 0.72;
        if (sy < fY && fY - sy > 0.65) {
          safeDist = Math.max(3.2, sampleDist * 0.92);
          break;
        }
      }
      this.lastCamClearChapter = ch;
      this.lastCamClearX = tx;
      this.lastCamClearY = ty;
      this.lastCamClearZ = tz;
      this.lastCamClearYaw = this.swimState.camYaw;
      this.lastCamClearPitch = this.swimState.camPitch;
      this.lastCamClearDistIn = dist;
      this.lastCamClearSafeDist = safeDist;
    }

    this.cameraClearDist =
      dt > 2
        ? safeDist
        : THREE.MathUtils.damp(
            this.cameraClearDist,
            safeDist,
            safeDist < this.cameraClearDist ? 14 : 6.5,
            dt,
          );
    const activeDist = Math.min(dist, this.cameraClearDist);
    _camDesired
      .copy(this.controls.target)
      .addScaledVector(lookDir, -activeDist);
    if (camMoved || dt > 2) {
      this.lastCamFloorY = getChapterFloorHeight(ch, _camDesired.x, _camDesired.z);
    }
    _camDesired.y = Math.max(this.lastCamFloorY + 0.85, _camDesired.y);

    // Position camera directly on spherical orbit around controls.target (zero chord-lerp lag)
    this.camera.position.copy(_camDesired);

    const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
    const speedRatio = Math.min(1, this.playerVel.lengthSq() / 169);
    const baseFov =
      this.dashBoostTimer > 0
        ? 64
        : this.slipstreamBoostTimer > 0
          ? 62
          : this.inUpdraftCurrent
            ? 61.5
            : 58 + speedRatio * 2.1;
    const targetFov = baseFov + (reducedFx ? 0 : this.combatFeel.fovKickDeg);
    this.fovCurrent = THREE.MathUtils.damp(this.fovCurrent, targetFov, 7.5, dt);
    if (Math.abs(this.fovCurrent - this.camera.fov) > 0.02) {
      this.camera.fov = this.fovCurrent;
      this.camera.updateProjectionMatrix();
    }

    // Update OrbitControls spherical framing around player without fighting wheel zoom
    this.syncingControlsCamera = true;
    this.controls.update();
    this.syncingControlsCamera = false;

    if (
      !reducedFx &&
      (this.combatFeel.trauma > 0.005 ||
        this.combatFeel.hitStopTimer > 0 ||
        this.combatFeel.recoilX !== 0 ||
        this.combatFeel.recoilY !== 0 ||
        this.combatFeel.recoilZ !== 0)
    ) {
      this.camera.position.x += this.combatFeel.shakeOffsetX + this.combatFeel.recoilX;
      this.camera.position.y += this.combatFeel.shakeOffsetY + this.combatFeel.recoilY;
      this.camera.position.z += this.combatFeel.shakeOffsetZ + this.combatFeel.recoilZ;
    }

    const targetBankRoll = reducedFx
      ? 0
      : THREE.MathUtils.clamp(-this.swimState.turnFlex * 0.032, -0.045, 0.045);
    this.cameraRollCurrent = THREE.MathUtils.damp(this.cameraRollCurrent, targetBankRoll, 6.2, dt);
    if (!reducedFx && (this.combatFeel.trauma > 0.005 || Math.abs(this.cameraRollCurrent) > 0.0004)) {
      this.camera.rotateX(this.combatFeel.shakeRotPitch);
      this.camera.rotateY(this.combatFeel.shakeRotYaw);
      this.camera.rotateZ(this.combatFeel.shakeRotRoll + this.cameraRollCurrent);
    }
    this.camera.updateMatrixWorld();
  }

  private updatePerFrameEnvironmentLighting(dt: number): void {
    const ch = this.activeSceneChapter;
    const qualCfg = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];

    // Seabed contact shadow beneath Mama Fish (once per render frame, never per substep)
    if (this.playerShadow) {
      let shadowFloorY = this.lastShadowFloorY;
      if (
        this.lastShadowFloorCh !== ch ||
        Math.abs(this.playerPos.x - this.lastShadowFloorX) > 0.04 ||
        Math.abs(this.playerPos.z - this.lastShadowFloorZ) > 0.04
      ) {
        shadowFloorY = getChapterFloorHeight(ch, this.playerPos.x, this.playerPos.z);
        this.lastShadowFloorCh = ch;
        this.lastShadowFloorX = this.playerPos.x;
        this.lastShadowFloorZ = this.playerPos.z;
        this.lastShadowFloorY = shadowFloorY;
      }
      const hAbove = Math.max(0, this.playerPos.y - shadowFloorY);
      const sScale = Math.max(0.45, 1.15 - hAbove * 0.08);
      this.playerShadow.position.set(this.playerPos.x, shadowFloorY + 0.05, this.playerPos.z);
      this.playerShadow.scale.setScalar(sScale);
      const shadowMat = this.playerShadow.material as THREE.MeshBasicMaterial;
      shadowMat.opacity = Math.max(0.12, 0.72 - hAbove * 0.075);
    }

    // Track sun shadow frustum along active swim Z using true integer texel-step snapping (44m frustum)
    if (!this.isSoftwareGl && this.sunDirLight.castShadow) {
      const texelStep = (44 / Math.max(256, qualCfg.shadowMapSize)) * 16;
      const snapZ = Math.round((this.playerPos.z - 8) / texelStep) * texelStep;
      if (snapZ !== this.lastShadowSnapZ) {
        this.lastShadowSnapZ = snapZ;
        this.sunDirLight.target.position.set(0, 0, snapZ);
        this.sunDirLight.position.set(12, 28, snapZ + 18);
        this.sunDirLight.target.updateMatrixWorld();
        this.sunDirLight.updateMatrixWorld();
      }
    }

    // Depth-dependent fog density, caustics & post-process optical grading
    const zProgress = Math.max(0, Math.min(1, (4 - this.playerPos.z) / 92));
    if (this.scene.fog instanceof THREE.FogExp2) {
      const baseDensity = CHAPTERS[ch].fogDensity;
      const depthFogScale =
        ch <= 5
          ? 0.94 + zProgress * 0.14
          : ch >= 7
            ? 1.06 - zProgress * 0.14
            : 1.0;
      const resonanceClarify =
        this.shrineResonanceActive || this.eggResonanceTimer > 0 ? 0.91 : 1.0;
      const hushFogMult = ch === 1 ? 1 + this.openingEnvelope.fogBoost01 : 1.0;
      const targetFogDensity = baseDensity * depthFogScale * resonanceClarify * hushFogMult;
      if (Math.abs(this.scene.fog.density - targetFogDensity) > 1e-6) {
        this.scene.fog.density = THREE.MathUtils.damp(
          this.scene.fog.density,
          targetFogDensity,
          4.5,
          dt,
        );
      } else {
        this.scene.fog.density = targetFogDensity;
      }
    }

    if (qualCfg.causticsEnabled) {
      const baseCaustic = this.getLightingForChapter(ch).caustic;
      const causticFactor =
        ch <= 5
          ? 1.08 - zProgress * 0.28
          : ch >= 7
            ? 0.85 + zProgress * 0.25
            : 1.0;
      const hushDimMult = ch === 1 ? 1 - this.openingEnvelope.lightDim01 : 1.0;
      const targetCaustic = baseCaustic * causticFactor * hushDimMult;
      if (Math.abs(this.causticStrengthUniform.value - targetCaustic) > 1e-5) {
        this.causticStrengthUniform.value = THREE.MathUtils.damp(
          this.causticStrengthUniform.value,
          targetCaustic,
          5,
          dt,
        );
      } else {
        this.causticStrengthUniform.value = targetCaustic;
      }
    }

    if (this.opticalPass?.uniforms.uDepth01) {
      const baseOptical =
        ch === 15
          ? 0.55
          : ch === 14
            ? 0.35 - zProgress * 0.2
            : ch === 13
              ? 0.48 - zProgress * 0.22
              : ch === 12
                ? 0.42 + zProgress * 0.26
                : ch === 11
                  ? 0.2 + zProgress * 0.28
                  : ch === 6
                    ? 0.92
                    : ch === 5
                      ? 0.82
                      : ch === 7
                        ? 0.78 - zProgress * 0.22
                        : ch === 4
                          ? 0.72 + zProgress * 0.24
                          : ch === 8
                            ? 0.6 - zProgress * 0.22
                            : ch === 3
                              ? 0.55 + zProgress * 0.3
                              : ch === 9
                                ? 0.44 - zProgress * 0.2
                                : ch === 2
                                  ? 0.42 + zProgress * 0.35
                                  : ch === 10
                                    ? 0.26 - zProgress * 0.2
                                    : zProgress * 0.45;
      const nextDepth01 = Math.max(0, Math.min(1, baseOptical));
      if (Math.abs(nextDepth01 - this.lastOpticalDepth01) > 0.0005 || Number.isNaN(this.lastOpticalDepth01)) {
        this.lastOpticalDepth01 = nextDepth01;
        this.opticalPass.uniforms.uDepth01.value = nextDepth01;
      }
      if (this.opticalPass.uniforms.uThermal01) {
        const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
        const nextThermal01 = reducedFx
          ? 0
          : ch === 5
            ? 0.85
            : ch === 6
              ? 0.32
              : 0;
        if (nextThermal01 !== this.lastThermal01) {
          this.lastThermal01 = nextThermal01;
          this.opticalPass.uniforms.uThermal01.value = nextThermal01;
        }
      }
    }
  }

  private updateAmbientVisuals(dt: number): void {
    const t = this.simTimeSec;
    const qual = GRAPHICS_PRESETS[this.gameSettings.graphicsQuality];
    const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;

    if (this.activePortalRig) {
      this.activePortalRig.update(t, dt, this.isPortalHovered);
    }

    const npcAnimCullSq = (qual.cameraFar * 0.72) * (qual.cameraFar * 0.72);
    if (
      this.mildredMixer &&
      this.mildredRig &&
      (this.activeSceneChapter === 1 ||
        this.activeSceneChapter === 10 ||
        this.activeSceneChapter === 13 ||
        this.activeSceneChapter === 15) &&
      distanceSq3(this.camera.position, this.mildredRig.group.position) < npcAnimCullSq
    ) {
      this.mildredMixer.update(dt);
    }

    if (
      this.borisMixer &&
      this.borisRig &&
      (this.activeSceneChapter === 2 ||
        this.activeSceneChapter === 8 ||
        this.activeSceneChapter === 11 ||
        this.activeSceneChapter === 14) &&
      distanceSq3(this.camera.position, this.borisRig.group.position) < npcAnimCullSq
    ) {
      this.borisMixer.update(dt);
    }

    this.ambientAnimFrameCounter++;
    this.ambientAnimAccumDt += dt;
    const shouldStepAmbientSchools =
      qual.animThrottleStride <= 1 || this.ambientAnimFrameCounter % qual.animThrottleStride === 0;

    if (shouldStepAmbientSchools) {
      const stepDt = this.ambientAnimAccumDt;
      this.ambientAnimAccumDt = 0;
      const cullDist = qual.cameraFar * 0.85;
      const cullDistSq = cullDist * cullDist;
      const camX = this.camera.position.x;
      const camY = this.camera.position.y;
      const camZ = this.camera.position.z;

      for (let i = 0; i < this.fireflySquidSchool.length; i++) {
        const sq = this.fireflySquidSchool[i];
        if (!sq.group.visible) continue;
        const ang = t * sq.speed + sq.phase;
        const x = sq.anchorX + Math.cos(ang) * sq.radiusX;
        const z = sq.anchorZ + Math.sin(ang) * sq.radiusZ;
        const y = sq.anchorY + Math.sin(t * 1.5 + sq.phase) * 0.4;
        const dx = x - camX;
        const dy = y - camY;
        const dz = z - camZ;
        if (dx * dx + dy * dy + dz * dz > cullDistSq) continue;
        const vx = -Math.sin(ang) * sq.radiusX * sq.speed;
        const vz = Math.cos(ang) * sq.radiusZ * sq.speed;
        sq.group.position.set(x, y, z);
        sq.group.rotation.y = Math.atan2(vx, vz);
        sq.mixer?.update(stepDt);
      }

      if (this.ambientFishGroup.visible) {
        const schoolClock = this.activeSceneChapter === 1 ? this.shoalClockSec : t;
        const sm = this.activeSceneChapter === 1 ? this.voiceSchoolMode : 'neutral';
        const syncBlend =
          this.activeSceneChapter === 1
            ? computeDistortedSchoolBlend01(this.silenceState, 'ch1_quiet_reef')
            : 0;
        const ox = this.voiceSchoolOrigin.x;
        const oz = this.voiceSchoolOrigin.z;
        for (let i = 0; i < this.ambientFishSchool.length; i++) {
          const f = this.ambientFishSchool[i];
          if (!f.group.visible) continue;
          const naturalPhase = f.phase;
          const syncPhase = Math.floor(i / 4) * 0.14; // brief unnatural unison in small clusters
          const effPhase = naturalPhase + (syncPhase - naturalPhase) * syncBlend;
          const ang = schoolClock * f.speed * (sm === 'scattered' ? 1.65 : sm === 'soothed' ? 0.68 : 1) + effPhase;
          let x = f.anchorX + Math.cos(ang) * f.radiusX;
          let z = f.anchorZ + Math.sin(ang) * f.radiusZ;
          const y = f.anchorY + Math.sin(t * 1.7 + effPhase) * 0.28;
          if (sm === 'soothed') {
            const dxo = ox - x;
            const dzo = oz - z;
            const distO = Math.hypot(dxo, dzo);
            if (distO < 26 && distO > 2.2) {
              const pull = Math.min(0.45, (1 - distO / 26) * 0.55);
              x += dxo * pull;
              z += dzo * pull;
            }
          } else if (sm === 'scattered') {
            const dxo = x - ox;
            const dzo = z - oz;
            const distO = Math.hypot(dxo, dzo);
            if (distO < 28 && distO > 0.2) {
              const push = (1 - distO / 28) * 6.5;
              x += (dxo / distO) * push;
              z += (dzo / distO) * push;
            }
          }
          const dx = x - camX;
          const dy = y - camY;
          const dz = z - camZ;
          if (dx * dx + dy * dy + dz * dz > cullDistSq) continue;
          const dirSign = this.activeSceneChapter === 1 && this.openingEnvelope.shoalTimeScale < 0 ? -1 : 1;
          const vx = -Math.sin(ang) * f.radiusX * f.speed * dirSign;
          const vz = Math.cos(ang) * f.radiusZ * f.speed * dirSign;
          f.group.position.set(x, y, z);
          f.group.rotation.y = Math.atan2(vx, vz);
          f.group.rotation.z = Math.sin(t * (sm === 'scattered' ? 9.0 : 4.5) + f.phase) * (sm === 'scattered' ? 0.16 : 0.07);
          f.swimHandle.updateSwim(t * (sm === 'scattered' ? 8.8 : sm === 'soothed' ? 3.8 : 5.2) + f.phase, sm === 'scattered' ? 1.15 : 0.75);
        }
      }
    }

    const floraEnergy =
      1.0 +
      Math.min(0.75, this.callWaveActive * 0.75) +
      (this.inUpdraftCurrent ? 0.42 : 0) +
      (this.callReactionTimer > 0 ? 0.18 : 0);
    this.ambientFloraPhase += dt * floraEnergy;
    if (this.ambientFloraPhase > 6283.185) this.ambientFloraPhase -= 6283.185;
    const shoalScale = this.activeSceneChapter === 1 ? this.openingEnvelope.shoalTimeScale : 1.0;
    this.shoalClockSec += dt * shoalScale;
    this.seagrassTimeUniform.value = this.ambientFloraPhase;
    this.causticTimeUniform.value = t;
    this.shoalTimeUniform.value = this.shoalClockSec;
    this.faunaTimeUniform.value = this.ambientFloraPhase * 0.85;
    if (
      this.opticalPass?.uniforms.uTime &&
      (this.opticalPass.uniforms.uThermal01?.value ?? 0) > 0.001
    ) {
      this.opticalPass.uniforms.uTime.value = t;
    }

    if (this.targetBeaconGroup && this.targetBeaconGroup.visible) {
      const pulse = 1 + Math.sin(t * 5.0) * 0.14;
      this.targetBeaconRing.scale.setScalar(pulse);
      this.targetBeaconRing.rotation.y = -t * 0.65;
      this.targetBeaconCore.rotation.y = t * 2.2;
      this.targetBeaconCore.position.y = 0.34 + Math.sin(t * 4.0) * 0.08;
      this.targetBeaconBeam.scale.set(1, 0.9 + Math.sin(t * 3.5) * 0.12, 1);
      this.targetBeaconBeam.rotation.y = t * 1.45;
    }

    if (this.targetLockRing) {
      if (this.currentTarget && this.screenState === 'playing' && this.isObjectTreeVisible(this.currentTarget)) {
        this.currentTarget.getWorldPosition(this.targetWorldPosScratch);
        const tx = this.targetWorldPosScratch.x;
        const tz = this.targetWorldPosScratch.z;
        let floorY = this.lastTargetFloorY;
        if (
          this.lastTargetFloorCh !== this.activeSceneChapter ||
          Math.abs(tx - this.lastTargetFloorX) > 0.05 ||
          Math.abs(tz - this.lastTargetFloorZ) > 0.05
        ) {
          floorY = getChapterFloorHeight(this.activeSceneChapter, tx, tz);
          this.lastTargetFloorCh = this.activeSceneChapter;
          this.lastTargetFloorX = tx;
          this.lastTargetFloorZ = tz;
          this.lastTargetFloorY = floorY;
        }
        this.targetLockRing.visible = true;
        this.targetLockRing.position.set(
          tx,
          Math.max(floorY + 0.09, this.targetWorldPosScratch.y - 0.72),
          tz,
        );
        this.targetLockRing.scale.setScalar(1.0 + Math.sin(t * 4.5) * 0.09);
        this.targetLockRing.rotation.y = t * 0.85;
      } else {
        this.targetLockRing.visible = false;
      }
    }

    if (this.godRays.visible && this.godRayMat?.uniforms.uTime) {
      this.godRayMat.uniforms.uTime.value = t;
      if (this.activeSceneChapter === 1 && this.godRayMat.uniforms.uIntensity) {
        this.godRayMat.uniforms.uIntensity.value =
          this.ch1GodRayBaseIntensity * (1 - this.openingEnvelope.lightDim01 * 0.82);
      }
    }

    if (this.callWaveActive > 0) {
      this.callWaveIdleApplied = false;
      this.callWaveActive = Math.max(0, this.callWaveActive - dt * 0.85);
      const scale = 1.1 + (1 - this.callWaveActive) * 14;
      const waveAlpha = this.callWaveActive * 0.42;
      this.callWaveRing.visible = true;
      this.callWaveRing.scale.setScalar(scale);
      this.callWaveMat.opacity = waveAlpha;
      if (this.callWaveUniforms) {
        this.callWaveUniforms.uTime.value = t;
        this.callWaveUniforms.uOpacity.value = waveAlpha;
        this.callWaveUniforms.uColor.value.copy(this.callWaveMat.color);
      }
      if (this.callWaveDropletMat) {
        this.callWaveDropletMat.color.copy(this.callWaveMat.color);
        this.callWaveDropletMat.opacity = Math.min(0.68, this.callWaveActive * 0.65);
      }
      this.callWaveRing.lookAt(this.camera.position);

      if (this.bloomPass) {
        if (reducedFx) {
          this.bloomPass.strength = 0.42;
          this.bloomPass.threshold = 0.83;
          this.bloomPass.radius = 0.48;
        } else {
          const bloomSurge = Math.pow(this.callWaveActive, 0.72);
          this.bloomPass.strength = 0.42 + bloomSurge * 1.35;
          this.bloomPass.threshold = 0.83 - bloomSurge * 0.38;
          this.bloomPass.radius = 0.48 + bloomSurge * 0.32;
        }
      }
    } else if (!this.callWaveIdleApplied) {
      this.callWaveRing.visible = false;
      this.callWaveMat.opacity = 0;
      if (this.callWaveUniforms) this.callWaveUniforms.uOpacity.value = 0;
      if (this.callWaveDropletMat) this.callWaveDropletMat.opacity = 0;
      if (this.bloomPass) {
        this.bloomPass.strength = 0.42;
        this.bloomPass.threshold = 0.83;
        this.bloomPass.radius = 0.48;
      }
      this.callWaveIdleApplied = true;
    }

    if (this.planktonMat?.uniforms.uTime) {
      this.planktonMat.uniforms.uTime.value = t;
    }

    this.updateBubbles(dt, t);
  }

  private spawnBubble(x: number, y: number, z: number, sizeScale = 1): void {
    const idx = this.bubbleCursor;
    this.bubbleCursor = (this.bubbleCursor + 1) % this.maxBubbles;
    const i3 = idx * 3;
    this.bubblePos[i3] = x;
    this.bubblePos[i3 + 1] = y;
    this.bubblePos[i3 + 2] = z;
    this.bubbleVel[i3] = (Math.random() - 0.5) * 0.55;
    this.bubbleVel[i3 + 1] = 0.95 + Math.random() * 1.15;
    this.bubbleVel[i3 + 2] = (Math.random() - 0.5) * 0.55;
    const maxL = 0.85 + Math.random() * 0.85;
    this.bubbleLife[idx] = maxL;
    this.bubbleMaxLife[idx] = maxL;
    this.bubbleScale[idx] = sizeScale;
    this.bubbleZeroed[idx] = 0;
    this.bubbleHadActive = true;
    if (this.bubbleInstMesh) {
      this.bubbleInstMesh.visible = true;
    }
  }

  private spawnBubbleBurst(center: THREE.Vector3, count: number, sizeScale = 1.1): void {
    const reducedFx = this.gameSettings.reducedEffects || this.externalReducedEffects;
    const cappedCount = reducedFx ? Math.min(2, count) : count;
    for (let i = 0; i < cappedCount; i++) {
      this.spawnBubble(
        center.x + (Math.random() - 0.5) * 0.9,
        center.y + (Math.random() - 0.5) * 0.7,
        center.z + (Math.random() - 0.5) * 0.9,
        sizeScale * (0.7 + Math.random() * 0.65),
      );
    }
  }

  private updateBubbles(dt: number, t: number): void {
    if (!this.bubbleInstMesh || !this.bubbleHadActive) return;
    let anyActive = false;
    let dirty = false;
    const drag = Math.exp(-2.5 * dt);
    const matEl = _bubbleMat4.elements;

    for (let i = 0; i < this.maxBubbles; i++) {
      const life = this.bubbleLife[i];
      if (life <= 0) {
        if (this.bubbleZeroed[i] === 0) {
          this.bubbleInstMesh.setMatrixAt(i, _zeroScaleMat4);
          this.bubbleZeroed[i] = 1;
          dirty = true;
        }
        continue;
      }
      anyActive = true;
      const nextLife = Math.max(0, life - dt);
      this.bubbleLife[i] = nextLife;
      const i3 = i * 3;
      this.bubblePos[i3] += (this.bubbleVel[i3] + Math.sin(t * 4.5 + i) * 0.22) * dt;
      this.bubblePos[i3 + 1] += this.bubbleVel[i3 + 1] * dt;
      this.bubblePos[i3 + 2] += (this.bubbleVel[i3 + 2] + Math.cos(t * 3.8 + i) * 0.22) * dt;
      this.bubbleVel[i3] *= drag;
      this.bubbleVel[i3 + 2] *= drag;

      const age01 = 1 - nextLife / Math.max(0.01, this.bubbleMaxLife[i]);
      const env = age01 < 0.15 ? age01 / 0.15 : 1 - (age01 - 0.15) / 0.85;
      const s = Math.max(0, env) * this.bubbleScale[i];
      // Direct column-major affine TRS write for unrotated uniform-scale sphere (zero Euler/Quaternion math)
      matEl[0] = s;
      matEl[5] = s;
      matEl[10] = s;
      matEl[12] = this.bubblePos[i3];
      matEl[13] = this.bubblePos[i3 + 1];
      matEl[14] = this.bubblePos[i3 + 2];
      this.bubbleInstMesh.setMatrixAt(i, _bubbleMat4);
      dirty = true;
    }
    if (dirty) {
      this.bubbleInstMesh.instanceMatrix.needsUpdate = true;
    }
    this.bubbleInstMesh.visible = anyActive;
    this.bubbleHadActive = anyActive;
  }

  private projectWorldToScreen(pos: { x: number; y: number; z: number }): {
    x: number;
    y: number;
    visible: boolean;
  } {
    _vec3B.set(pos.x, pos.y + 2.0, pos.z);
    _vec3B.project(this.camera);
    this.projectedScreenScratch.visible = _vec3B.z >= -1 && _vec3B.z <= 1;
    this.projectedScreenScratch.x = (_vec3B.x * 0.5 + 0.5) * this.viewportWidth;
    this.projectedScreenScratch.y = (-_vec3B.y * 0.5 + 0.5) * this.viewportHeight;
    return this.projectedScreenScratch;
  }

  private syncQuestState(nowMs: number, force = false): ChapterQuestState {
    if (!force && nowMs - this.lastQuestSyncMs < 95) {
      return this.lastQuestState;
    }
    this.lastQuestSyncMs = nowMs;
    const q = this._questInputScratch;
    q.chapter = this.activeSceneChapter;
    q.playerZ = this.playerPos.z;
    q.npcsMet = this.campaign.npcsMet;
    q.borisMugCarried = this.borisMugCarried;
    q.pelicanGateOpen = this.pelicanGateOpen;
    q.crabScrapsCount = this.collectedScrapIds.length;
    q.crabScrapsTotal = CHAPTER_3_SCRAPS.length;
    q.crabDebrisOpen = this.ch3DebrisOpen;
    q.whaleContainerCarried = this.whaleContainerCarried;
    q.charybdisGateOpen = this.ch4GateOpen;
    q.ch5LureCarried = this.ch5LureCarried;
    q.ch5GateOpen = this.ch5GateOpen;
    q.ch6EggReclaimed = this.ch6EggReclaimed;
    q.ch7WhaleFreed = this.ch7WhaleFreed;
    q.ch8ShortcutOpen = this.ch8ShortcutOpen;
    q.ch9BulkheadOpen = this.ch9BulkheadOpen;
    q.hatchlingBorn = this.hatchlingBorn;
    q.pafnutiyInflated = this.pafnutiySwellTimer > 0;
    q.callReactionActive = this.callReactionTimer > 0;
    q.bathyscapheOpen = this.ch11GateOpen;
    q.riftGateOpen = this.ch12GateOpen;
    q.tideSchoolLessons = this.ch13LessonsCount;
    q.schoolGateOpen = this.ch13DuetDone;
    q.lighthouseLit = this.ch14BeaconLit;
    q.templeChoiceMade = !!this.campaign.chosenEnding;
    return computeChapterQuestState(q, this.lastQuestState);
  }

  private emitHUD(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmitMs < 95) return;
    this.lastHudEmitMs = now;

    const lang = this.gameSettings.language;
    const dict = getLocale(lang);
    const activeVoice = this.getActiveVoice();
    const unlockedVoices = this.getUnlockedVoices();
    const diffCfg = DIFFICULTY_PRESETS[this.gameSettings.difficulty];
    const callTotal = resolveVoiceCooldownSec(
      getCallCooldownSec(this.campaign.phase) * diffCfg.callCooldownMult,
      activeVoice,
      this.campaign.phase === 'ASCENT',
    );
    const callElapsed = this.simTimeSec - this.campaign.lastCallTimeSec;
    const callRemaining = Math.max(0, callTotal - callElapsed);

    const ch = this.activeSceneChapter;
    let objectiveText = dict.objCh1Start;
    if (ch === 15) {
      objectiveText = this.campaign.chosenEnding ? dict.objCh15TempleExit : dict.objCh15TempleAltar;
    } else if (ch === 14) {
      objectiveText = this.ch14BeaconLit ? dict.objCh14Crown : dict.objCh14Beacon;
    } else if (ch === 13) {
      if (this.ch13DuetDone) {
        objectiveText = dict.objCh13Exit;
      } else if (this.ch13KelpDone && this.ch13SlipDone) {
        objectiveText = dict.objCh13DuetGate;
      } else {
        objectiveText = t(lang, 'objCh13Lessons', {
          count: this.ch13LessonsCount,
          total: TIDE_SCHOOL_TOTAL_LESSONS,
        });
      }
    } else if (ch === 12) {
      objectiveText = this.ch12GateOpen ? dict.objCh12Exit : dict.objCh12Rift;
    } else if (ch === 11) {
      objectiveText = this.ch11GateOpen ? dict.objCh11Exit : dict.objCh11Bathyscaphe;
    } else if (ch === 10) {
      objectiveText =
        this.playerPos.z <= -62 ? dict.objCh10Sanctuary : dict.objCh10SurfaceSprint;
    } else if (ch === 9) {
      objectiveText = this.ch9BulkheadOpen ? dict.objCh9PassBulkhead : dict.objCh9KeshaAlert;
    } else if (ch === 8) {
      objectiveText = this.ch8ShortcutOpen ? dict.objCh8Exit : dict.objCh8Shortcut;
    } else if (ch === 7) {
      objectiveText = this.ch7WhaleFreed ? dict.objCh7EscapeUpdraft : dict.objCh7FreeWhale;
    } else if (ch === 6) {
      objectiveText = this.ch6EggReclaimed ? dict.objCh6EscapeAscent : dict.objCh6ReachAltar;
    } else if (ch === 5) {
      if (this.ch5GateOpen && this.playerPos.z <= -62) {
        objectiveText = dict.objCh5Exit;
      } else if (this.ch5GateOpen) {
        objectiveText = dict.objCh5PassGate;
      } else if (this.ch5LureCarried) {
        objectiveText = dict.objCh5ReturnQueen;
      } else if (this.playerPos.z > -28 && !this.campaign.npcsMet.includes('queen_angler')) {
        objectiveText = dict.objCh5TalkQueen;
      } else {
        objectiveText = dict.objCh5FindLure;
      }
    } else if (ch === 4) {
      if (this.ch4GateOpen && this.playerPos.z <= -62) {
        objectiveText = dict.objCh4Exit;
      } else if (this.ch4GateOpen) {
        objectiveText = dict.objCh4PassGate;
      } else if (this.whaleContainerCarried) {
        objectiveText = dict.objCh4ReturnCrabs;
      } else if (this.playerPos.z > -28 && !this.campaign.npcsMet.includes('critic_crabs')) {
        objectiveText = dict.objCh4TalkCrabs;
      } else {
        objectiveText = dict.objCh4FindContainer;
      }
    } else if (ch === 3) {
      if (this.ch3DebrisOpen && this.playerPos.z <= -62) {
        objectiveText = dict.objCh3Exit;
      } else if (this.ch3DebrisOpen) {
        objectiveText = dict.objCh3PassGate;
      } else if (this.collectedScrapIds.length >= CHAPTER_3_SCRAPS.length) {
        objectiveText = dict.objCh3ReturnCrabs;
      } else if (this.playerPos.z > -28 && !this.campaign.npcsMet.includes('hermit_crabs')) {
        objectiveText = dict.objCh3TalkCrabs;
      } else {
        objectiveText = t(lang, 'objCh3CollectScraps', {
          count: this.collectedScrapIds.length,
          total: CHAPTER_3_SCRAPS.length,
        });
      }
    } else if (ch === 2) {
      if (this.borisMugCarried && !this.pelicanGateOpen) {
        objectiveText = dict.objCh2MugCarried;
      } else if (!this.pelicanGateOpen && this.playerPos.z > -32) {
        objectiveText = dict.objCh2TalkBoris;
      } else if (!this.pelicanGateOpen) {
        objectiveText = dict.objCh2Pafnutiy;
      } else if (this.playerPos.z <= -62) {
        objectiveText = dict.objCh2Exit;
      } else {
        objectiveText = dict.objCh2ReturnBoris;
      }
    } else {
      if (this.playerPos.z < -26 && this.playerPos.z > -56) {
        objectiveText = dict.objCh1Squid;
      } else if (this.playerPos.z <= -56 && this.playerPos.z > -66) {
        objectiveText = dict.objCh1Net;
      } else if (this.playerPos.z <= -66) {
        objectiveText = dict.objCh1Exit;
      }
    }

    let bubblesSig = '';
    if (this.screenState !== 'title') {
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        if (!npc.revealed || npc.talkTimer <= 0) continue;
        const proj = this.projectWorldToScreen(npc.position);
        const [line1, line2] = this.getLocalizedNpcLines(npc);
        const sx = Math.round(Math.max(150, Math.min(this.viewportWidth - 150, proj.x)));
        const sy = Math.round(Math.max(90, Math.min(this.viewportHeight - 130, proj.y)));
        const vis = proj.visible;
        bubblesSig += `${npc.id}:${sx},${sy},${vis ? 1 : 0}:${line1}|${line2};`;
      }
    }

    if (this.campaign !== this.lastCampaignRef) {
      this.lastCampaignRef = this.campaign;
      this.cachedUnlockedSkins = [...this.campaign.unlockedSkins];
      this.cachedUpgrades = [...this.campaign.upgrades];
      this.cachedQuests = { ...this.campaign.quests };
      this.cachedCollectedRelicIds = [...this.campaign.collectedRelicIds];
      this.cachedBestRankByChapter = { ...this.campaign.bestRankByChapter };
      this.cachedBestStarsByChapter = { ...(this.campaign.bestStarsByChapter ?? {}) };
      this.cachedAllyQuests = [...(this.campaign.allyQuests ?? [])];
      this.cachedUnlockedEndings = [...(this.campaign.unlockedEndings ?? [])];
      let deaths = 0;
      const deathVals = this.campaign.deathsByRoom;
      for (const k in deathVals) {
        deaths += deathVals[k] ?? 0;
      }
      this.cachedTotalDeaths = deaths;
    }
    if (this.cachedNpcsMet.length !== this.campaign.npcsMet.length) {
      this.cachedNpcsMet = [...this.campaign.npcsMet];
    }

    const squidAlert: 'calm' | 'telegraph' | 'dash' =
      this.squid.state === 'telegraph'
        ? 'telegraph'
        : this.squid.state === 'dash'
          ? 'dash'
          : 'calm';

    const [startDepth, endDepth] = CHAPTERS[ch].depthRangeMeters;
    const zProgress = Math.max(0, Math.min(1, (4 - this.playerPos.z) / 90));
    const currentDepthMeters = Math.round(startDepth + (endDepth - startDepth) * zProgress);

    // Zero-GC Echo Compass target selection based on active chapter objective
    this._compassTargetScratch.x = 0;
    this._compassTargetScratch.y = 0;
    this._compassTargetScratch.z = -87;
    if (ch === 2 && !this.pelicanGateOpen) {
      if (this.borisMugCarried && this.borisRig) {
        this._compassTargetScratch.x = this.borisRig.group.position.x;
        this._compassTargetScratch.y = this.borisRig.group.position.y;
        this._compassTargetScratch.z = this.borisRig.group.position.z;
      } else if (this.mugMesh?.visible) {
        this._compassTargetScratch.x = CHAPTER_2_BORIS_MUG_POS.x;
        this._compassTargetScratch.y = CHAPTER_2_BORIS_MUG_POS.y;
        this._compassTargetScratch.z = CHAPTER_2_BORIS_MUG_POS.z;
      } else {
        this._compassTargetScratch.x = CHAPTER_2_PELICAN_LEVER_POS.x;
        this._compassTargetScratch.y = CHAPTER_2_PELICAN_LEVER_POS.y;
        this._compassTargetScratch.z = CHAPTER_2_PELICAN_LEVER_POS.z;
      }
    } else if (ch === 6 && !this.ch6EggReclaimed) {
      this._compassTargetScratch.x = CHAPTER_6_EGG_ALTAR_POS.x;
      this._compassTargetScratch.y = CHAPTER_6_EGG_ALTAR_POS.y;
      this._compassTargetScratch.z = CHAPTER_6_EGG_ALTAR_POS.z;
    } else if (ch === 7 && !this.ch7WhaleFreed) {
      this._compassTargetScratch.x = CHAPTER_7_WHALE_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_7_WHALE_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_7_WHALE_LEVER_POS.z;
    } else if (ch === 8 && !this.ch8ShortcutOpen) {
      this._compassTargetScratch.x = CHAPTER_8_BORIS_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_8_BORIS_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_8_BORIS_LEVER_POS.z;
    } else if (ch === 9 && !this.ch9BulkheadOpen) {
      this._compassTargetScratch.x = CHAPTER_9_BULKHEAD_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_9_BULKHEAD_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_9_BULKHEAD_LEVER_POS.z;
    } else if (ch === 11 && !this.ch11GateOpen) {
      this._compassTargetScratch.x = CHAPTER_11_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_11_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_11_LEVER_POS.z;
    } else if (ch === 12 && !this.ch12GateOpen) {
      this._compassTargetScratch.x = CHAPTER_12_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_12_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_12_LEVER_POS.z;
    } else if (ch === 13 && !this.ch13DuetDone) {
      this._compassTargetScratch.x = CHAPTER_13_DUET_POS.x;
      this._compassTargetScratch.y = CHAPTER_13_DUET_POS.y;
      this._compassTargetScratch.z = CHAPTER_13_DUET_POS.z;
    } else if (ch === 14 && !this.ch14BeaconLit) {
      this._compassTargetScratch.x = CHAPTER_14_LEVER_POS.x;
      this._compassTargetScratch.y = CHAPTER_14_LEVER_POS.y;
      this._compassTargetScratch.z = CHAPTER_14_LEVER_POS.z;
    } else if (ch === 15 && !this.campaign.chosenEnding) {
      this._compassTargetScratch.x = CHAPTER_15_TEMPLE_ALTAR_POS.x;
      this._compassTargetScratch.y = CHAPTER_15_TEMPLE_ALTAR_POS.y;
      this._compassTargetScratch.z = CHAPTER_15_TEMPLE_ALTAR_POS.z;
    }
    const compass = computeCompassBearing(
      this.playerPos,
      this.swimState.camYaw,
      this._compassTargetScratch,
      _compassBearingScratch,
    );

    const questState =
      this.screenState === 'title'
        ? this.lastQuestState
        : this.syncQuestState(now, force);

    const healthRounded = Math.round(this.health);
    const isHidden = isInsideCoralShelter(this.playerPos, this.activeShelters);
    const callRem = Math.round(callRemaining * 10) / 10;
    const dashRem = Math.round(this.dashCooldownTimer * 10) / 10;
    const elapsedSec = Math.round(this.playElapsedSec);
    const autopilotActive = this.swimTarget !== null;
    const targetLabel = this.resolveTargetLabel(this.currentTarget);
    const muted = this.audio.isMuted();
    const trackIdx = this.audio.getMusicTrackIndex();
    const musicPlaying = this.audio.isMusicPlaying();
    const inSlipstream = this.slipstreamBoostTimer > 0;
    const eggResonanceActive = this.eggResonanceTimer > 0;
    const pafnutiyInflated = this.pafnutiySwellTimer > 0;
    const allyBoons = this.getCachedAllyBoons();
    const companionActive = this.hatchlingBorn && ch >= 10;
    const secretTempleUnlocked = isSecretTempleUnlockedValues(
      this.awakenedShrineSet.size,
      this.campaign.collectedRelicIds.length,
      this.savedHighestChapter,
      this.campaign.secretTempleUnlocked,
    );
    const chosenEnding = this.campaign.chosenEnding ?? null;
    const archiveSig = `${(this.campaign.archiveEvidenceIds ?? []).join(',')}|${this.campaign.collectedRelicIds.join(',')}|${this.awakenedShrineSet.size}`;
    if (archiveSig !== this.lastArchiveEvidenceSig) {
      this.lastArchiveEvidenceSig = archiveSig;
      this.cachedArchiveEvidenceIds = resolveArchiveEvidenceIds(
        this.campaign.archiveEvidenceIds,
        this.campaign.collectedRelicIds,
        this.awakenedShrineSet,
      );
    }

    const sig = `${this.screenState}|${ch}|${healthRounded}|${this.campaign.pearls}|${currentDepthMeters}|${isHidden ? 1 : 0}|${callRem}|${dashRem}|${objectiveText}|${questState.stepBadge}|${this.toastText ?? ''}|${this.eggEchoText ?? ''}|${squidAlert}|${this.outcome ?? ''}|${elapsedSec}|${compass.bearingDeg}|${compass.distMeters}|${this.loadingProgress}|${this.loadingStage}|${this.hoveredInteractLabel ?? ''}|${targetLabel ?? ''}|${autopilotActive ? 1 : 0}|${this.titleSquidFleeing ? 1 : 0}|${muted ? 1 : 0}|${trackIdx}|${musicPlaying ? 1 : 0}|${inSlipstream ? 1 : 0}|${this.inKelpStealthActive ? 1 : 0}|${eggResonanceActive ? 1 : 0}|${pafnutiyInflated ? 1 : 0}|${this.campaign.activeSkin}|${this.campaign.totalStyleDodges}|${this.campaign.npcsMet.length}|${this.campaign.collectedRelicIds.length}|${this.suspendedBattle !== null ? 1 : 0}|${this.pelicanGateOpen ? 1 : 0}|${this.ch3DebrisOpen ? 1 : 0}|${this.ch4GateOpen ? 1 : 0}|${this.ch5GateOpen ? 1 : 0}|${this.ch6EggReclaimed ? 1 : 0}|${this.ch7WhaleFreed ? 1 : 0}|${this.ch8ShortcutOpen ? 1 : 0}|${this.ch9BulkheadOpen ? 1 : 0}|${this.hatchlingBorn ? 1 : 0}|${this.cachedAllyQuests.length}|${this.ch11GateOpen ? 1 : 0}|${this.ch12GateOpen ? 1 : 0}|${this.ch13LessonsCount}|${this.ch14BeaconLit ? 1 : 0}|${this.endingChoiceOpen ? 1 : 0}|${chosenEnding ?? ''}|${secretTempleUnlocked ? 1 : 0}|${this.awakenedShrineSet.size}|${this.cachedArchiveEvidenceIds.length}|${activeVoice}|${unlockedVoices.join(',')}|${this.voiceWheelOpen ? 1 : 0}|${lang}`;

    if (!force && bubblesSig === this.lastBubblesSig && sig === this.lastHudSig) {
      return;
    }

    let bubbles: FloatingBubble[] = this.lastEmittedBubbles;
    if (bubblesSig !== this.lastBubblesSig || force) {
      if (bubblesSig.length === 0) {
        bubbles = UnderwaterEngine.EMPTY_BUBBLES;
      } else {
        bubbles = [];
        for (let i = 0; i < this.npcs.length; i++) {
          const npc = this.npcs[i];
          if (!npc.revealed || npc.talkTimer <= 0) continue;
          const proj = this.projectWorldToScreen(npc.position);
          const [line1, line2] = this.getLocalizedNpcLines(npc);
          const sx = Math.round(Math.max(150, Math.min(this.viewportWidth - 150, proj.x)));
          const sy = Math.round(Math.max(90, Math.min(this.viewportHeight - 130, proj.y)));
          bubbles.push({
            id: npc.id,
            speaker: this.getLocalizedNpcName(npc.id, npc.name),
            line1,
            line2,
            screenX: sx,
            screenY: sy,
            visible: proj.visible,
          });
        }
      }
      this.lastEmittedBubbles = bubbles;
    }

    this.lastHudSig = sig;
    this.lastBubblesSig = bubblesSig;

    this.onHUDUpdate({
      screenState: this.screenState,
      chapter: ch,
      chapterTitle: dict[`chapter${ch}Title` as 'chapter1Title'],
      phase: this.campaign.phase,
      health: healthRounded,
      maxHealth: this.maxHealth,
      pearls: this.campaign.pearls,
      depthMeters: currentDepthMeters,
      isHidden,
      callCooldownRemaining: callRem,
      callCooldownTotal: callTotal,
      hasDashMutation: this.campaign.hasDashMutation,
      dashCooldownRemaining: dashRem,
      activeSkin: this.campaign.activeSkin,
      unlockedSkins: this.cachedUnlockedSkins,
      upgrades: this.cachedUpgrades,
      quests: this.cachedQuests,
      borisMugCarried: this.borisMugCarried,
      pelicanGateOpen: this.pelicanGateOpen,
      pafnutiyInflated,
      crabScrapsCollected: this.collectedScrapIds.length,
      crabDebrisOpen: this.ch3DebrisOpen,
      whaleContainerCarried: this.whaleContainerCarried,
      charybdisGateOpen: this.ch4GateOpen,
      ch5LureCarried: this.ch5LureCarried,
      ch5GateOpen: this.ch5GateOpen,
      ch6EggReclaimed: this.ch6EggReclaimed,
      ch7WhaleFreed: this.ch7WhaleFreed,
      ch8ShortcutOpen: this.ch8ShortcutOpen,
      ch9BulkheadOpen: this.ch9BulkheadOpen,
      hatchlingBorn: this.hatchlingBorn,
      objectiveText,
      objectiveStepBadge: questState.stepBadge,
      toastText: this.toastText,
      eggEchoText: this.eggEchoText,
      outcome: this.outcome,
      elapsedSec,
      totalDeaths: this.cachedTotalDeaths,
      npcsMetCount: this.campaign.npcsMet.length,
      npcsTotal: this.npcs.length || 2,
      styleDodges: this.campaign.totalStyleDodges,
      muted,
      bubbles,
      squidAlert,
      savedHighestChapter: this.savedHighestChapter,
      savedPearls: this.savedPearls,
      completionLabel: this.completionLabel,
      controlSettings: this.cachedControlSettings,
      gameSettings: this.cachedGameSettings,
      autopilotActive,
      hoverInteractLabel: this.hoveredInteractLabel,
      collectedRelicIds: this.cachedCollectedRelicIds,
      bestRankByChapter: this.cachedBestRankByChapter,
      npcsMet: this.cachedNpcsMet,
      lastChapterRank: this.lastChapterRank,
      awardedSRankBonus: this.lastAwardedSRankBonus,
      eggResonanceActive,
      objectiveBearingDeg: compass.bearingDeg,
      objectiveDistMeters: compass.distMeters,
      titleLaunchActive: this.titleSquidFleeing,
      musicTrackIndex: trackIdx,
      musicPlaying,
      inKelpStealth: this.inKelpStealthActive,
      inSlipstream,
      bestStarsByChapter: this.cachedBestStarsByChapter,
      lastChapterMastery: this.lastChapterMastery,
      awardedAllStarsBonus: this.lastAwardedAllStarsBonus,
      loadingProgress: this.loadingProgress,
      loadingStage: this.loadingStage,
      hasSuspendedBattle: this.suspendedBattle !== null,
      suspendedChapter: this.suspendedBattle?.chapter ?? null,
      targetLabel,
      allyQuests: this.cachedAllyQuests,
      allyBoons,
      companionActive,
      tideSchoolLessons: this.ch13LessonsCount,
      ch11GateOpen: this.ch11GateOpen,
      ch12GateOpen: this.ch12GateOpen,
      ch13KelpDone: this.ch13KelpDone,
      ch13SlipDone: this.ch13SlipDone,
      ch13DuetDone: this.ch13DuetDone,
      ch14BeaconLit: this.ch14BeaconLit,
      secretTempleUnlocked,
      endingChoiceOpen: this.endingChoiceOpen,
      chosenEnding,
      unlockedEndings: this.cachedUnlockedEndings,
      awakenedShrinesCount: this.awakenedShrineSet.size,
      totalShrinesCount: 15,
      archiveEvidenceIds: this.cachedArchiveEvidenceIds,
      activeVoice,
      unlockedVoices,
      voiceWheelOpen: this.voiceWheelOpen,
    });
  }

  public attachToMount(
    mountEl: HTMLElement,
    quality?: GraphicsQualityId,
    onLoadProgress?: (progress: number, stage: string) => void,
  ): void {
    this.container = mountEl;
    const rect = this.container.getBoundingClientRect();
    this.viewportWidth = Math.max(320, rect.width || window.innerWidth);
    this.viewportHeight = Math.max(240, rect.height || window.innerHeight);

    const entry = acquireThreeRenderer({
      width: this.viewportWidth,
      height: this.viewportHeight,
      scene: this.scene,
      camera: this.camera,
    });
    this.rendererPoolEntry = entry;
    this.isSoftwareGl = entry.isSoftwareGl;
    this.hasParallelShaderCompile = entry.hasParallelShaderCompile;
    this.renderer = entry.renderer;
    this.composer = entry.composer;
    this.bloomPass = entry.bloomPass;
    this.opticalPass = entry.opticalPass;

    if (this.renderer.domElement.parentNode !== this.container) {
      this.container.appendChild(this.renderer.domElement);
    }
    this.disposed = false;

    if (quality && quality !== this.gameSettings.graphicsQuality) {
      this.updateGameSettings({ graphicsQuality: quality });
    }
    this.ensureBootCompletedSync();
    this.bindEvents();
    this.syncRendererViewport(false);
    this.loadingProgress = 100;
    this.loadingStage = t(this.gameSettings.language, 'loadingStageWorld');
    onLoadProgress?.(this.loadingProgress, this.loadingStage);
    this.emitHUD(true);

    this.lastTimeMs = performance.now();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.afterDrawCancel?.();
    this.afterDrawCancel = null;
    this.tick();
  }

  public detachForPool(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.frameId = 0;
    this.afterDrawCancel?.();
    this.afterDrawCancel = null;

    if (this.titleSquidFleeTimeoutId) {
      clearTimeout(this.titleSquidFleeTimeoutId);
      this.titleSquidFleeTimeoutId = 0;
    }
    for (let i = 0; i < this.deferredStartupTimers.length; i++) {
      clearTimeout(this.deferredStartupTimers[i]);
    }
    this.deferredStartupTimers = [];

    this.clearTransientInputs();
    this.clearSwimTarget();
    stopSwimMotion(this.swimState);
    if (this.controls) {
      this.controls.enabled = false;
    }
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock?.();
    }
    this.unbindEvents();
    if (this.controls) {
      this.controls.removeEventListener('change', this.handleControlsChange);
      this.controls.dispose();
    }
    this.audio.setPaused(true);
    releaseThreeRenderer(this.rendererPoolEntry);
  }

  public dispose(): void {
    this.detachForPool();
    this.disposeMixer(this.squidPredatorMixer);
    this.squidPredatorMixer = null;
    this.disposeMixer(this.titleSquidMixer);
    this.titleSquidMixer = null;
    this.disposeMixer(this.mildredMixer);
    this.mildredMixer = null;
    this.disposeMixer(this.borisMixer);
    this.borisMixer = null;
    this.disposeMixer(this.pafnutiyMixer);
    this.pafnutiyMixer = null;
    this.disposeMixer(this.glafiraMixer);
    this.glafiraMixer = null;
    this.disposeMixer(this.mantaMixer);
    this.mantaMixer = null;
    for (let i = 0; i < this.fireflySquidSchool.length; i++) {
      this.disposeMixer(this.fireflySquidSchool[i].mixer);
    }
    this.fireflySquidSchool = [];
    if (this.activePortalRig) {
      this.activePortalRig.dispose();
      this.activePortalRig = null;
    }
    if (this.horizonLeviathanRig) {
      this.horizonLeviathanRig.dispose();
      this.horizonLeviathanRig = null;
    }
    if (this.ch1AnomalyStoneRig) {
      this.ch1AnomalyStoneRig.dispose();
      this.ch1AnomalyStoneRig = null;
    }
    if (this.echoMemoryTrailRig) {
      this.echoMemoryTrailRig.dispose();
      this.echoMemoryTrailRig = null;
    }
    this.disposeObjectTreeGeometriesAndMaterials(this.silenceTraceGroup, _disposableSeenScratch);
    this.silenceTraceGroup.clear();
    this.silenceTraceVisuals = [];
    this.disposeParkedChapterPool();
    this.audio.dispose();
    _disposableSeenScratch.clear();
    this.disposeDisposableList(this.chapterDisposables, _disposableSeenScratch);
    this.disposeDisposableList(this.disposables, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.chapterGroup, _disposableSeenScratch);
    this.chapterGroup.clear();
    this.disposeObjectTreeGeometriesAndMaterials(this.playerRig?.group, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.eggMesh, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.carriedEggRig, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.babyHatchlingRig?.group, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.squidRig?.group, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.titleSquidFallbackRig?.group, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.titleSquidGroup, _disposableSeenScratch);
    this.disposeObjectTreeGeometriesAndMaterials(this.ambientFishGroup, _disposableSeenScratch);
    if (this.godRayMat && !_disposableSeenScratch.has(this.godRayMat)) {
      _disposableSeenScratch.add(this.godRayMat);
      this.godRayMat.dispose();
      this.godRayMat = null;
    }
    if (this.godRays) {
      this.disposeObjectTreeGeometriesAndMaterials(this.godRays, _disposableSeenScratch);
    }
    if (this.playerShadow) {
      this.disposeObjectTreeGeometriesAndMaterials(this.playerShadow, _disposableSeenScratch);
    }
    this.callWaveUniforms = null;
    this.callWaveDropletMat = null;
    this.lastCamClearChapter = -1;
    this.lastShadowFloorCh = -1;
    _disposableSeenScratch.clear();
    // Keep pooled WebGLRenderer, EffectComposer, and shared environment/texture caches alive
  }
}

export { UnderwaterEngine as SceneEngine };
