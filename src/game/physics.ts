import { ChapterId } from './campaign';
import type { Vec3 } from './npc';

export interface TrawlerWindow {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}

export interface CoralShelter {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface PearlPickup {
  id: string;
  x: number;
  y: number;
  z: number;
}

export type SquidState = 'patrol' | 'telegraph' | 'dash' | 'recover' | 'stunned';

export interface SquidEntity {
  position: Vec3;
  velocity: Vec3;
  headingYaw: number;
  state: SquidState;
  stateTimer: number;
  patrolPhase: number;
  dashDir: Vec3;
  stunTimer: number;
  distractedUntil: number;
  distractTarget: Vec3 | null;
}

// Smooth deterministic 2D value-noise + FBM for sandy reef seabed
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    value += amp * (smoothNoise2(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

export const WORLD_HALF_WIDTH = 24.0;
export const WORLD_MIN_Z = -96;
export const WORLD_MAX_Z = 22;
export const WORLD_MAX_Y = 15.5;

/**
 * Computes seafloor height for Chapter 1 "Тихий риф".
 * Uses ultra-gentle low-frequency Perlin/FBM bathymetry (zero sinusoidal ridges)
 * so fine surface relief comes cleanly from the tiled sand Normal Map rather than jagged vertices.
 */
export function getReefFloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.026, z * 0.026) * 0.34;
  // Gentle descent slope toward negative Z
  const slope = Math.max(-9, Math.min(2, (z + 10) * 0.085));
  // Expanded natural reef canyon shoulders along +/- X (widened to ±22m)
  const absX = Math.abs(x);
  const canyonWall = absX > 22 ? Math.pow((absX - 22) * 0.36, 1.55) : 0;
  // Deepen the final abyssal crevice near z = -88
  const creviceDip = z < -76 ? -Math.min(5.5, (-76 - z) * 0.38) : 0;
  return -2.4 + broadPerlinSwell + slope + canyonWall + creviceDip;
}

export const CHAPTER_1_SHELTERS: CoralShelter[] = [
  { id: 'shelter_tutorial', x: 5.5, y: 1.5, z: -32, radius: 3.1 },
  { id: 'shelter_mid', x: -6.2, y: 0.4, z: -49, radius: 3.0 },
  { id: 'shelter_pre_net', x: 4.2, y: -0.3, z: -55, radius: 2.8 },
];

export const CHAPTER_1_PEARLS: PearlPickup[] = [
  { id: 'ch1_pearl_1', x: 7.4, y: 2.6, z: -14 },
  { id: 'ch1_pearl_2', x: -8.5, y: 1.8, z: -36 },
  { id: 'ch1_pearl_3', x: 8.2, y: 0.2, z: -52 },
  { id: 'ch1_pearl_4', x: 0.0, y: -1.8, z: -74 },
];

export const CHAPTER_1_NET_Z = -62;

export const CHAPTER_1_NET_WINDOWS: TrawlerWindow[] = [
  { x: -7.5, y: 1.4, halfWidth: 2.5, halfHeight: 2.2 },
  { x: 0.0, y: 3.1, halfWidth: 2.7, halfHeight: 2.2 },
  { x: 7.8, y: 0.9, halfWidth: 2.5, halfHeight: 2.2 },
];

// --- Chapter 2: «Поющий кит» (50–140 m · Sunken Liner & Twilight Reef) ---

export function getChapter2FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.024 + 4.3, z * 0.024 - 2.1) * 0.36;
  const slope = Math.max(-10.5, Math.min(1.5, (z + 8) * 0.095));
  const absX = Math.abs(x);
  const hullWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.38, 1.55) : 0;
  const kelpTrenchDip = z < -76 ? -Math.min(6.0, (-76 - z) * 0.4) : 0;
  return -2.7 + broadPerlinSwell + slope + hullWall + kelpTrenchDip;
}

// --- Chapter 3: «Мёртвый шёпот» (140–280 m · Kelp Forest & Hermit Crab Outpost) ---

export function getChapter3FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.022 - 3.1, z * 0.022 + 5.7) * 0.38;
  const slope = Math.max(-11.8, Math.min(1.2, (z + 8) * 0.105));
  const absX = Math.abs(x);
  const kelpRidgeWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.4, 1.55) : 0;
  const graveTrenchDip = z < -76 ? -Math.min(6.5, (-76 - z) * 0.42) : 0;
  return -3.0 + broadPerlinSwell + slope + kelpRidgeWall + graveTrenchDip;
}

// --- Chapter 4: «Кладбище левиафанов» (280–480 m · Whale Skeletons & Charybdis Crane) ---

export function getChapter4FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.02 + 7.4, z * 0.02 - 4.8) * 0.42;
  const slope = Math.max(-13.4, Math.min(1.0, (z + 8) * 0.115));
  const absX = Math.abs(x);
  const ribTrenchWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.42, 1.55) : 0;
  const abyssalVentDip = z < -76 ? -Math.min(7.0, (-76 - z) * 0.44) : 0;
  return -3.4 + broadPerlinSwell + slope + ribTrenchWall + abyssalVentDip;
}

// --- Chapter 5: «Чёрные курильщики» (480–720 m · Hadal Thermal Vents) ---

export function getChapter5FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.02 + 11.2, z * 0.02 + 3.4) * 0.44;
  const slope = Math.max(-14.2, Math.min(0.8, (z + 8) * 0.12));
  const absX = Math.abs(x);
  const basaltWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.44, 1.55) : 0;
  const heartDip = z < -76 ? -Math.min(7.4, (-76 - z) * 0.46) : 0;
  return -3.8 + broadPerlinSwell + slope + basaltWall + heartDip;
}

// --- Chapter 6: «Бирюзовое сердце» (720–820 m · Abyssal Floor Inflection) ---

export function getChapter6FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.019 - 6.1, z * 0.019 + 9.2) * 0.36;
  const bowlSlope = -Math.sin(THREE_CLAMP01((4 - z) / 90) * Math.PI) * 3.8;
  const absX = Math.abs(x);
  const chasmWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.44, 1.55) : 0;
  const altarDx = x;
  const altarDz = z + 48;
  const altarDistSq = altarDx * altarDx + altarDz * altarDz;
  const altarPlateau =
    altarDistSq < 81 ? (1 - Math.sqrt(altarDistSq) / 9) * 1.15 : 0;
  return -5.2 + broadPerlinSwell + bowlSlope + chasmWall + altarPlateau;
}

function THREE_CLAMP01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// --- Chapter 7: «Прорыв из бездны» (820–480 m · Ascent Updraft & Squid Waves) ---

export function getChapter7FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.022 + 2.7, z * 0.022 - 8.3) * 0.4;
  const ascentSlope = Math.min(2.0, Math.max(-9.0, (4 - z) * 0.065 - 7.5));
  const absX = Math.abs(x);
  const riftWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.42, 1.55) : 0;
  return -3.2 + broadPerlinSwell + ascentSlope + riftWall;
}

// --- Chapter 8: «Ламинариевый мятеж» (480–200 m · Ascent Glowing Kelp) ---

export function getChapter8FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.023 - 5.4, z * 0.023 + 1.9) * 0.38;
  const ascentSlope = Math.min(2.2, Math.max(-6.5, (4 - z) * 0.055 - 5.2));
  const absX = Math.abs(x);
  const kelpWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.4, 1.55) : 0;
  return -2.8 + broadPerlinSwell + ascentSlope + kelpWall;
}

// --- Chapter 9: «Поющий кит. Тревога» (200–60 m · Ascent Sunken Liner Alert) ---

export function getChapter9FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.024 + 8.1, z * 0.024 - 4.4) * 0.32;
  const ascentSlope = Math.min(2.4, Math.max(-5.2, (4 - z) * 0.048 - 4.0));
  const absX = Math.abs(x);
  const hullWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.38, 1.55) : 0;
  return -2.5 + broadPerlinSwell + ascentSlope + hullWall;
}

// --- Chapter 10: «Наверх. Тихий риф» (60–4 m · Surface Sprint & Hatchling Reef) ---

export function getChapter10FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.026 - 1.5, z * 0.026 + 4.2) * 0.3;
  const surfaceClimb = THREE_CLAMP01((4 - z) / 88) * 3.4 - 2.6;
  const absX = Math.abs(x);
  const reefWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.35, 1.55) : 0;
  return surfaceClimb + broadPerlinSwell + reefWall;
}

// --- Chapter 11: «Ледяной шельф» (12–95 m · Glacial Shelf & Boris Bathyscaphe) ---

export function getChapter11FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.025 + 6.4, z * 0.025 - 3.7) * 0.34;
  const slope = Math.max(-7.5, Math.min(1.6, (z + 8) * 0.078));
  const absX = Math.abs(x);
  const iceWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.38, 1.55) : 0;
  return -2.4 + broadPerlinSwell + slope + iceWall;
}

// --- Chapter 12: «Подлёдная расщелина» (95–240 m · Subglacial Rift & Ice Leviathan) ---

export function getChapter12FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.022 - 4.8, z * 0.022 + 7.1) * 0.4;
  const slope = Math.max(-10.5, Math.min(1.0, (z + 8) * 0.095));
  const absX = Math.abs(x);
  const riftWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.42, 1.55) : 0;
  return -3.1 + broadPerlinSwell + slope + riftWall;
}

// --- Chapter 13: «Школа Прилива» (240–80 m · Tide School & Dual-Voice Gate) ---

export function getChapter13FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.024 + 2.1, z * 0.024 - 5.2) * 0.32;
  const ascentSlope = Math.min(2.2, Math.max(-6.2, (4 - z) * 0.055 - 4.8));
  const absX = Math.abs(x);
  const schoolWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.36, 1.55) : 0;
  return -2.2 + broadPerlinSwell + ascentSlope + schoolWall;
}

// --- Chapter 14: «Костяной Маяк» (80–14 m · Bone Lighthouse & Polar Beacon) ---

export function getChapter14FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.023 - 7.3, z * 0.023 + 3.1) * 0.32;
  const ascentClimb = THREE_CLAMP01((4 - z) / 88) * 3.0 - 2.8;
  const absX = Math.abs(x);
  const cliffWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.36, 1.55) : 0;
  return ascentClimb + broadPerlinSwell + cliffWall;
}

// --- Chapter 15: «Затонувший Храм Песни» (420–380 m · Secret Sanctuary of Song) ---

export function getChapter15FloorHeight(x: number, z: number): number {
  const broadPerlinSwell = fbm2D(x * 0.018 + 3.9, z * 0.018 + 6.3) * 0.28;
  const daisDx = x;
  const daisDz = z + 64;
  const daisDistSq = daisDx * daisDx + daisDz * daisDz;
  const daisLift = daisDistSq < 121 ? (1 - Math.sqrt(daisDistSq) / 11) * 1.4 : 0;
  const absX = Math.abs(x);
  const templeWall = absX > 22.0 ? Math.pow((absX - 22.0) * 0.4, 1.55) : 0;
  return -2.6 + broadPerlinSwell + daisLift + templeWall;
}

export function getChapterFloorHeight(
  chapter: ChapterId,
  x: number,
  z: number,
): number {
  switch (chapter) {
    case 15:
      return getChapter15FloorHeight(x, z);
    case 14:
      return getChapter14FloorHeight(x, z);
    case 13:
      return getChapter13FloorHeight(x, z);
    case 12:
      return getChapter12FloorHeight(x, z);
    case 11:
      return getChapter11FloorHeight(x, z);
    case 10:
      return getChapter10FloorHeight(x, z);
    case 9:
      return getChapter9FloorHeight(x, z);
    case 8:
      return getChapter8FloorHeight(x, z);
    case 7:
      return getChapter7FloorHeight(x, z);
    case 6:
      return getChapter6FloorHeight(x, z);
    case 5:
      return getChapter5FloorHeight(x, z);
    case 4:
      return getChapter4FloorHeight(x, z);
    case 3:
      return getChapter3FloorHeight(x, z);
    case 2:
      return getChapter2FloorHeight(x, z);
    default:
      return getReefFloorHeight(x, z);
  }
}

export const CHAPTER_2_SHELTERS: CoralShelter[] = [
  { id: 'ch2_crate_1', x: 6.2, y: 0.5, z: -26, radius: 3.2 },
  { id: 'ch2_crate_2', x: -6.0, y: -0.7, z: -44, radius: 3.1 },
  { id: 'ch2_crate_3', x: 5.2, y: -2.0, z: -68, radius: 3.0 },
];

export const CHAPTER_2_PEARLS: PearlPickup[] = [
  { id: 'ch2_pearl_1', x: -8.5, y: 2.2, z: -12 },
  { id: 'ch2_pearl_2', x: 8.6, y: 1.0, z: -34 },
  { id: 'ch2_pearl_3', x: -7.8, y: -0.3, z: -55 },
  { id: 'ch2_pearl_4', x: 7.4, y: -2.2, z: -74 },
];

export const CHAPTER_2_BORIS_MUG_POS: Vec3 = { x: 7.2, y: 0.2, z: -42 };
export const CHAPTER_2_PELICAN_GATE_Z = -62;
export const CHAPTER_2_PELICAN_LEVER_POS: Vec3 = { x: -3.2, y: -1.4, z: -59.5 };
export const CHAPTER_2_PAFNUTIY_POS: Vec3 = { x: 0.4, y: -0.8, z: -48 };

export const CHAPTER_3_SHELTERS: CoralShelter[] = [
  { id: 'ch3_kelp_refuge_1', x: 5.8, y: getChapter3FloorHeight(5.8, -26) + 1.15, z: -26, radius: 3.3 },
  { id: 'ch3_kelp_refuge_2', x: -6.2, y: getChapter3FloorHeight(-6.2, -46) + 1.15, z: -46, radius: 3.3 },
  { id: 'ch3_kelp_refuge_3', x: 5.4, y: getChapter3FloorHeight(5.4, -68) + 1.15, z: -68, radius: 3.2 },
];

export const CHAPTER_3_PEARLS: PearlPickup[] = [
  { id: 'ch3_pearl_1', x: -8.2, y: getChapter3FloorHeight(-8.2, -13) + 0.42, z: -13 },
  { id: 'ch3_pearl_2', x: 8.4, y: getChapter3FloorHeight(8.4, -33) + 0.42, z: -33 },
  { id: 'ch3_pearl_3', x: -8.0, y: getChapter3FloorHeight(-8.0, -53) + 0.42, z: -53 },
  { id: 'ch3_pearl_4', x: 7.2, y: getChapter3FloorHeight(7.2, -74) + 0.42, z: -74 },
];

export const CHAPTER_3_SCRAPS: PearlPickup[] = [
  { id: 'ch3_scrap_1', x: -6.8, y: getChapter3FloorHeight(-6.8, -22) + 1.15, z: -22 },
  { id: 'ch3_scrap_2', x: 7.4, y: getChapter3FloorHeight(7.4, -38) + 1.15, z: -38 },
  { id: 'ch3_scrap_3', x: -5.4, y: getChapter3FloorHeight(-5.4, -53) + 1.15, z: -53 },
];

export const CHAPTER_3_DEBRIS_GATE_Z = -62;
export const CHAPTER_3_CRANE_LEVER_POS: Vec3 = {
  x: 3.6,
  y: getChapter3FloorHeight(3.6, -59.5) + 1.2,
  z: -59.5,
};

export const CHAPTER_4_SHELTERS: CoralShelter[] = [
  { id: 'ch4_vertebra_1', x: 5.6, y: getChapter4FloorHeight(5.6, -24) + 1.15, z: -24, radius: 3.4 },
  { id: 'ch4_vertebra_2', x: -5.8, y: getChapter4FloorHeight(-5.8, -45) + 1.15, z: -45, radius: 3.4 },
  { id: 'ch4_vertebra_3', x: 5.2, y: getChapter4FloorHeight(5.2, -68) + 1.15, z: -68, radius: 3.3 },
];

export const CHAPTER_4_PEARLS: PearlPickup[] = [
  { id: 'ch4_pearl_1', x: -8.0, y: getChapter4FloorHeight(-8.0, -14) + 0.45, z: -14 },
  { id: 'ch4_pearl_2', x: 8.4, y: getChapter4FloorHeight(8.4, -34) + 0.45, z: -34 },
  { id: 'ch4_pearl_3', x: -7.8, y: getChapter4FloorHeight(-7.8, -54) + 0.45, z: -54 },
  { id: 'ch4_pearl_4', x: 7.0, y: getChapter4FloorHeight(7.0, -75) + 0.45, z: -75 },
];

export const CHAPTER_4_WHALE_CONTAINER_POS: Vec3 = {
  x: -6.8,
  y: getChapter4FloorHeight(-6.8, -43) + 1.15,
  z: -43,
};

export const CHAPTER_4_CHARYBDIS_GATE_Z = -62;
export const CHAPTER_4_CHARYBDIS_LEVER_POS: Vec3 = {
  x: 4.2,
  y: getChapter4FloorHeight(4.2, -59.2) + 1.25,
  z: -59.2,
};

// --- Chapter 5: Black Smokers & Queen Anglerfish ---
export const CHAPTER_5_SHELTERS: CoralShelter[] = [
  { id: 'ch5_basalt_1', x: 5.8, y: getChapter5FloorHeight(5.8, -24) + 1.2, z: -24, radius: 3.4 },
  { id: 'ch5_basalt_2', x: -6.0, y: getChapter5FloorHeight(-6.0, -45) + 1.2, z: -45, radius: 3.4 },
  { id: 'ch5_basalt_3', x: 5.4, y: getChapter5FloorHeight(5.4, -68) + 1.2, z: -68, radius: 3.3 },
];

export const CHAPTER_5_PEARLS: PearlPickup[] = [
  { id: 'ch5_pearl_1', x: -8.2, y: getChapter5FloorHeight(-8.2, -14) + 0.5, z: -14 },
  { id: 'ch5_pearl_2', x: 8.6, y: getChapter5FloorHeight(8.6, -34) + 0.5, z: -34 },
  { id: 'ch5_pearl_3', x: -7.6, y: getChapter5FloorHeight(-7.6, -54) + 0.5, z: -54 },
  { id: 'ch5_pearl_4', x: 7.2, y: getChapter5FloorHeight(7.2, -75) + 0.5, z: -75 },
];

export const CHAPTER_5_LURE_POS: Vec3 = {
  x: -6.4,
  y: getChapter5FloorHeight(-6.4, -36) + 1.2,
  z: -36,
};

export const CHAPTER_5_GATE_Z = -62;
export const CHAPTER_5_GATE_LEVER_POS: Vec3 = {
  x: 3.8,
  y: getChapter5FloorHeight(3.8, -59.2) + 1.25,
  z: -59.2,
};

export interface ThermalVent {
  id: string;
  x: number;
  z: number;
  radius: number;
  phaseOffset: number;
}

export const CHAPTER_5_THERMAL_VENTS: ThermalVent[] = [
  { id: 'ch5_vent_1', x: -2.4, z: -22, radius: 2.3, phaseOffset: 0.0 },
  { id: 'ch5_vent_2', x: 3.2, z: -34, radius: 2.4, phaseOffset: 2.1 },
  { id: 'ch5_vent_3', x: -2.8, z: -47, radius: 2.4, phaseOffset: 4.2 },
  { id: 'ch5_vent_4', x: 2.2, z: -72, radius: 2.3, phaseOffset: 1.4 },
];

export interface ThermalVentSampleResult {
  eruptingVentId: string | null;
  warningVentId: string | null;
  pushY: number;
  hitPlayer: boolean;
}

export function sampleThermalVentHazard(
  playerPos: Vec3,
  vents: ThermalVent[],
  simTimeSec: number,
  invulnTimer: number,
  out?: ThermalVentSampleResult,
): ThermalVentSampleResult {
  const safeTime = Number.isFinite(simTimeSec) ? simTimeSec : 0;
  const safeInvuln = Number.isFinite(invulnTimer) ? invulnTimer : 0;
  const cycleSec = 6.5;
  let eruptingVentId: string | null = null;
  let warningVentId: string | null = null;
  let pushY = 0;
  let hitPlayer = false;

  for (let i = 0; i < vents.length; i++) {
    const v = vents[i];
    const dx = playerPos.x - v.x;
    const dz = playerPos.z - v.z;
    const horizDistSq = dx * dx + dz * dz;
    if (Number.isFinite(horizDistSq) && horizDistSq <= v.radius * v.radius) {
      const t = ((safeTime + v.phaseOffset) % cycleSec + cycleSec) % cycleSec;
      if (t >= 4.9) {
        eruptingVentId = v.id;
        pushY = 7.5;
        if (safeInvuln <= 0) {
          hitPlayer = true;
        }
      } else if (t >= 3.6) {
        warningVentId = v.id;
      }
    }
  }
  if (out) {
    out.eruptingVentId = eruptingVentId;
    out.warningVentId = warningVentId;
    out.pushY = pushY;
    out.hitPlayer = hitPlayer;
    return out;
  }
  return { eruptingVentId, warningVentId, pushY, hitPlayer };
}

// --- Chapter 6: Turquoise Heart ---
export const CHAPTER_6_SHELTERS: CoralShelter[] = [
  { id: 'ch6_crystal_1', x: 5.6, y: getChapter6FloorHeight(5.6, -24) + 1.25, z: -24, radius: 3.4 },
  { id: 'ch6_crystal_2', x: -5.8, y: getChapter6FloorHeight(-5.8, -56) + 1.25, z: -56, radius: 3.4 },
];

export const CHAPTER_6_PEARLS: PearlPickup[] = [
  { id: 'ch6_pearl_1', x: -7.8, y: getChapter6FloorHeight(-7.8, -16) + 0.5, z: -16 },
  { id: 'ch6_pearl_2', x: 8.2, y: getChapter6FloorHeight(8.2, -38) + 0.5, z: -38 },
  { id: 'ch6_pearl_3', x: -8.0, y: getChapter6FloorHeight(-8.0, -68) + 0.5, z: -68 },
  { id: 'ch6_pearl_4', x: 6.8, y: getChapter6FloorHeight(6.8, -76) + 0.5, z: -76 },
];

export const CHAPTER_6_EGG_ALTAR_POS: Vec3 = {
  x: 0,
  y: getChapter6FloorHeight(0, -48) + 1.65,
  z: -48,
};

// --- Chapter 7: Breakout from the Abyss ---
export const CHAPTER_7_SHELTERS: CoralShelter[] = [
  { id: 'ch7_ridge_1', x: -5.6, y: getChapter7FloorHeight(-5.6, -24) + 1.2, z: -24, radius: 3.3 },
  { id: 'ch7_ridge_2', x: 5.8, y: getChapter7FloorHeight(5.8, -46) + 1.2, z: -46, radius: 3.3 },
  { id: 'ch7_ridge_3', x: -5.2, y: getChapter7FloorHeight(-5.2, -68) + 1.2, z: -68, radius: 3.2 },
];

export const CHAPTER_7_PEARLS: PearlPickup[] = [
  { id: 'ch7_pearl_1', x: 8.0, y: getChapter7FloorHeight(8.0, -14) + 0.5, z: -14 },
  { id: 'ch7_pearl_2', x: -8.4, y: getChapter7FloorHeight(-8.4, -35) + 0.5, z: -35 },
  { id: 'ch7_pearl_3', x: 7.8, y: getChapter7FloorHeight(7.8, -55) + 0.5, z: -55 },
  { id: 'ch7_pearl_4', x: -7.2, y: getChapter7FloorHeight(-7.2, -75) + 0.5, z: -75 },
];

export const CHAPTER_7_WHALE_GATE_Z = -62;
export const CHAPTER_7_WHALE_LEVER_POS: Vec3 = {
  x: -3.6,
  y: getChapter7FloorHeight(-3.6, -59.2) + 1.25,
  z: -59.2,
};

export interface UpdraftZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  boostForward: number;
  boostY: number;
}

export const CHAPTER_7_UPDRAFT_ZONES: UpdraftZone[] = [
  { id: 'ch7_upd_1', x: 0.5, z: -20, radius: 4.0, boostForward: 5.2, boostY: 2.4 },
  { id: 'ch7_upd_2', x: -2.0, z: -42, radius: 4.2, boostForward: 5.8, boostY: 2.8 },
  { id: 'ch7_upd_3', x: 1.5, z: -74, radius: 4.2, boostForward: 6.2, boostY: 3.2 },
];

export interface UpdraftCurrentResult {
  inUpdraft: boolean;
  boostForward: number;
  boostY: number;
}

export function sampleUpdraftCurrent(
  pos: Vec3,
  zones: UpdraftZone[],
  out?: UpdraftCurrentResult,
): UpdraftCurrentResult {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = pos.x - z.x;
    const dz = pos.z - z.z;
    if (dx * dx + dz * dz <= z.radius * z.radius) {
      if (out) {
        out.inUpdraft = true;
        out.boostForward = z.boostForward;
        out.boostY = z.boostY;
        return out;
      }
      return { inUpdraft: true, boostForward: z.boostForward, boostY: z.boostY };
    }
  }
  if (out) {
    out.inUpdraft = false;
    out.boostForward = 0;
    out.boostY = 0;
    return out;
  }
  return { inUpdraft: false, boostForward: 0, boostY: 0 };
}

// --- Chapter 8: Kelp Rebellion ---
export const CHAPTER_8_SHELTERS: CoralShelter[] = [
  { id: 'ch8_kelp_1', x: 5.8, y: getChapter8FloorHeight(5.8, -25) + 1.2, z: -25, radius: 3.3 },
  { id: 'ch8_kelp_2', x: -6.0, y: getChapter8FloorHeight(-6.0, -47) + 1.2, z: -47, radius: 3.3 },
  { id: 'ch8_kelp_3', x: 5.4, y: getChapter8FloorHeight(5.4, -68) + 1.2, z: -68, radius: 3.2 },
];

export const CHAPTER_8_PEARLS: PearlPickup[] = [
  { id: 'ch8_pearl_1', x: -8.2, y: getChapter8FloorHeight(-8.2, -13) + 0.5, z: -13 },
  { id: 'ch8_pearl_2', x: 8.4, y: getChapter8FloorHeight(8.4, -34) + 0.5, z: -34 },
  { id: 'ch8_pearl_3', x: -7.6, y: getChapter8FloorHeight(-7.6, -54) + 0.5, z: -54 },
  { id: 'ch8_pearl_4', x: 7.2, y: getChapter8FloorHeight(7.2, -74) + 0.5, z: -74 },
];

export const CHAPTER_8_SHORTCUT_GATE_Z = -62;
export const CHAPTER_8_BORIS_LEVER_POS: Vec3 = {
  x: 3.4,
  y: getChapter8FloorHeight(3.4, -59.2) + 1.25,
  z: -59.2,
};

// --- Chapter 9: Singing Whale Alert ---
export const CHAPTER_9_SHELTERS: CoralShelter[] = [
  { id: 'ch9_crate_1', x: 5.8, y: getChapter9FloorHeight(5.8, -25) + 1.15, z: -25, radius: 3.2 },
  { id: 'ch9_crate_2', x: -6.0, y: getChapter9FloorHeight(-6.0, -46) + 1.15, z: -46, radius: 3.2 },
  { id: 'ch9_crate_3', x: 5.2, y: getChapter9FloorHeight(5.2, -68) + 1.15, z: -68, radius: 3.1 },
];

export const CHAPTER_9_PEARLS: PearlPickup[] = [
  { id: 'ch9_pearl_1', x: -8.2, y: getChapter9FloorHeight(-8.2, -12) + 0.5, z: -12 },
  { id: 'ch9_pearl_2', x: 8.4, y: getChapter9FloorHeight(8.4, -34) + 0.5, z: -34 },
  { id: 'ch9_pearl_3', x: -7.8, y: getChapter9FloorHeight(-7.8, -55) + 0.5, z: -55 },
  { id: 'ch9_pearl_4', x: 7.4, y: getChapter9FloorHeight(7.4, -74) + 0.5, z: -74 },
];

export const CHAPTER_9_BULKHEAD_Z = -62;
export const CHAPTER_9_BULKHEAD_LEVER_POS: Vec3 = {
  x: -3.2,
  y: getChapter9FloorHeight(-3.2, -59.2) + 1.25,
  z: -59.2,
};

// --- Chapter 10: To the Surface. Quiet Reef ---
export const CHAPTER_10_SHELTERS: CoralShelter[] = [
  { id: 'ch10_coral_1', x: 5.5, y: getChapter10FloorHeight(5.5, -24) + 1.15, z: -24, radius: 3.2 },
  { id: 'ch10_coral_2', x: -5.8, y: getChapter10FloorHeight(-5.8, -46) + 1.15, z: -46, radius: 3.2 },
  { id: 'ch10_coral_3', x: 4.8, y: getChapter10FloorHeight(4.8, -68) + 1.15, z: -68, radius: 3.0 },
];

export const CHAPTER_10_PEARLS: PearlPickup[] = [
  { id: 'ch10_pearl_1', x: -8.0, y: getChapter10FloorHeight(-8.0, -14) + 0.6, z: -14 },
  { id: 'ch10_pearl_2', x: 8.2, y: getChapter10FloorHeight(8.2, -36) + 0.6, z: -36 },
  { id: 'ch10_pearl_3', x: -7.6, y: getChapter10FloorHeight(-7.6, -56) + 0.6, z: -56 },
  { id: 'ch10_pearl_4', x: 6.8, y: getChapter10FloorHeight(6.8, -75) + 0.6, z: -75 },
];

export const CHAPTER_10_UPDRAFT_ZONES: UpdraftZone[] = [
  { id: 'ch10_upd_1', x: 0.0, z: -18, radius: 4.2, boostForward: 5.6, boostY: 2.6 },
  { id: 'ch10_upd_2', x: 1.5, z: -48, radius: 4.4, boostForward: 6.4, boostY: 3.0 },
  { id: 'ch10_upd_3', x: -0.5, z: -72, radius: 4.5, boostForward: 7.0, boostY: 3.4 },
];

// --- Chapter 11: Glacial Shelf ---
export const CHAPTER_11_SHELTERS: CoralShelter[] = [
  { id: 'ch11_ice_1', x: 5.6, y: getChapter11FloorHeight(5.6, -24) + 1.2, z: -24, radius: 3.4 },
  { id: 'ch11_ice_2', x: -5.8, y: getChapter11FloorHeight(-5.8, -46) + 1.2, z: -46, radius: 3.4 },
  { id: 'ch11_ice_3', x: 5.2, y: getChapter11FloorHeight(5.2, -68) + 1.2, z: -68, radius: 3.2 },
];

export const CHAPTER_11_PEARLS: PearlPickup[] = [
  { id: 'ch11_pearl_1', x: -8.0, y: getChapter11FloorHeight(-8.0, -14) + 0.55, z: -14 },
  { id: 'ch11_pearl_2', x: 8.2, y: getChapter11FloorHeight(8.2, -35) + 0.55, z: -35 },
  { id: 'ch11_pearl_3', x: -7.8, y: getChapter11FloorHeight(-7.8, -54) + 0.55, z: -54 },
  { id: 'ch11_pearl_4', x: 7.0, y: getChapter11FloorHeight(7.0, -74) + 0.55, z: -74 },
];

export const CHAPTER_11_BATHYSCAPHE_GATE_Z = -62;
export const CHAPTER_11_LEVER_POS: Vec3 = {
  x: -3.5,
  y: getChapter11FloorHeight(-3.5, -59.2) + 1.25,
  z: -59.2,
};

// --- Chapter 12: Subglacial Rift ---
export const CHAPTER_12_SHELTERS: CoralShelter[] = [
  { id: 'ch12_cave_1', x: -5.8, y: getChapter12FloorHeight(-5.8, -25) + 1.25, z: -25, radius: 3.4 },
  { id: 'ch12_cave_2', x: 5.8, y: getChapter12FloorHeight(5.8, -47) + 1.25, z: -47, radius: 3.4 },
  { id: 'ch12_cave_3', x: -5.4, y: getChapter12FloorHeight(-5.4, -68) + 1.25, z: -68, radius: 3.3 },
];

export const CHAPTER_12_PEARLS: PearlPickup[] = [
  { id: 'ch12_pearl_1', x: 8.2, y: getChapter12FloorHeight(8.2, -14) + 0.55, z: -14 },
  { id: 'ch12_pearl_2', x: -8.4, y: getChapter12FloorHeight(-8.4, -36) + 0.55, z: -36 },
  { id: 'ch12_pearl_3', x: 8.0, y: getChapter12FloorHeight(8.0, -55) + 0.55, z: -55 },
  { id: 'ch12_pearl_4', x: -7.2, y: getChapter12FloorHeight(-7.2, -74) + 0.55, z: -74 },
];

export const CHAPTER_12_RIFT_GATE_Z = -62;
export const CHAPTER_12_LEVER_POS: Vec3 = {
  x: 3.6,
  y: getChapter12FloorHeight(3.6, -59.2) + 1.25,
  z: -59.2,
};

// --- Chapter 13: Tide School ---
export const CHAPTER_13_SHELTERS: CoralShelter[] = [
  { id: 'ch13_school_1', x: 5.6, y: getChapter13FloorHeight(5.6, -24) + 1.2, z: -24, radius: 3.3 },
  { id: 'ch13_school_2', x: -5.8, y: getChapter13FloorHeight(-5.8, -48) + 1.2, z: -48, radius: 3.3 },
  { id: 'ch13_school_3', x: 5.2, y: getChapter13FloorHeight(5.2, -68) + 1.2, z: -68, radius: 3.2 },
];

export const CHAPTER_13_PEARLS: PearlPickup[] = [
  { id: 'ch13_pearl_1', x: -8.0, y: getChapter13FloorHeight(-8.0, -14) + 0.55, z: -14 },
  { id: 'ch13_pearl_2', x: 8.2, y: getChapter13FloorHeight(8.2, -34) + 0.55, z: -34 },
  { id: 'ch13_pearl_3', x: -7.6, y: getChapter13FloorHeight(-7.6, -54) + 0.55, z: -54 },
  { id: 'ch13_pearl_4', x: 7.0, y: getChapter13FloorHeight(7.0, -74) + 0.55, z: -74 },
];

export const CHAPTER_13_SCHOOL_GATE_Z = -62;
export const CHAPTER_13_DUET_POS: Vec3 = {
  x: 0.0,
  y: getChapter13FloorHeight(0, -59.0) + 1.5,
  z: -59.0,
};

export const CHAPTER_13_UPDRAFT_ZONES: UpdraftZone[] = [
  { id: 'ch13_upd_1', x: 1.4, z: -36, radius: 4.2, boostForward: 5.8, boostY: 2.6 },
  { id: 'ch13_upd_2', x: -1.0, z: -72, radius: 4.4, boostForward: 6.4, boostY: 3.0 },
];

// --- Chapter 14: Bone Lighthouse ---
export const CHAPTER_14_SHELTERS: CoralShelter[] = [
  { id: 'ch14_rib_1', x: -5.6, y: getChapter14FloorHeight(-5.6, -24) + 1.2, z: -24, radius: 3.3 },
  { id: 'ch14_rib_2', x: 5.8, y: getChapter14FloorHeight(5.8, -46) + 1.2, z: -46, radius: 3.3 },
  { id: 'ch14_rib_3', x: -5.2, y: getChapter14FloorHeight(-5.2, -68) + 1.2, z: -68, radius: 3.2 },
];

export const CHAPTER_14_PEARLS: PearlPickup[] = [
  { id: 'ch14_pearl_1', x: 8.0, y: getChapter14FloorHeight(8.0, -14) + 0.55, z: -14 },
  { id: 'ch14_pearl_2', x: -8.2, y: getChapter14FloorHeight(-8.2, -34) + 0.55, z: -34 },
  { id: 'ch14_pearl_3', x: 7.6, y: getChapter14FloorHeight(7.6, -54) + 0.55, z: -54 },
  { id: 'ch14_pearl_4', x: -7.0, y: getChapter14FloorHeight(-7.0, -74) + 0.55, z: -74 },
];

export const CHAPTER_14_LIGHTHOUSE_GATE_Z = -62;
export const CHAPTER_14_LEVER_POS: Vec3 = {
  x: -3.4,
  y: getChapter14FloorHeight(-3.4, -59.0) + 1.35,
  z: -59.0,
};

export const CHAPTER_14_UPDRAFT_ZONES: UpdraftZone[] = [
  { id: 'ch14_upd_1', x: -1.2, z: -22, radius: 4.2, boostForward: 5.8, boostY: 2.5 },
  { id: 'ch14_upd_2', x: 1.4, z: -48, radius: 4.4, boostForward: 6.4, boostY: 2.9 },
  { id: 'ch14_upd_3', x: 0.0, z: -74, radius: 4.5, boostForward: 7.0, boostY: 3.3 },
];

// --- Chapter 15: Sunken Temple of Song ---
export const CHAPTER_15_SHELTERS: CoralShelter[] = [
  { id: 'ch15_pillar_1', x: 6.0, y: getChapter15FloorHeight(6.0, -26) + 1.3, z: -26, radius: 3.5 },
  { id: 'ch15_pillar_2', x: -6.0, y: getChapter15FloorHeight(-6.0, -48) + 1.3, z: -48, radius: 3.5 },
];

export const CHAPTER_15_PEARLS: PearlPickup[] = [
  { id: 'ch15_pearl_1', x: -7.8, y: getChapter15FloorHeight(-7.8, -16) + 0.6, z: -16 },
  { id: 'ch15_pearl_2', x: 7.8, y: getChapter15FloorHeight(7.8, -32) + 0.6, z: -32 },
  { id: 'ch15_pearl_3', x: -7.8, y: getChapter15FloorHeight(-7.8, -52) + 0.6, z: -52 },
  { id: 'ch15_pearl_4', x: 7.8, y: getChapter15FloorHeight(7.8, -74) + 0.6, z: -74 },
];

export const CHAPTER_15_TEMPLE_ALTAR_POS: Vec3 = {
  x: 0.0,
  y: getChapter15FloorHeight(0, -64) + 1.85,
  z: -64.0,
};

export function getSheltersForChapter(chapter: ChapterId): CoralShelter[] {
  switch (chapter) {
    case 15:
      return CHAPTER_15_SHELTERS;
    case 14:
      return CHAPTER_14_SHELTERS;
    case 13:
      return CHAPTER_13_SHELTERS;
    case 12:
      return CHAPTER_12_SHELTERS;
    case 11:
      return CHAPTER_11_SHELTERS;
    case 10:
      return CHAPTER_10_SHELTERS;
    case 9:
      return CHAPTER_9_SHELTERS;
    case 8:
      return CHAPTER_8_SHELTERS;
    case 7:
      return CHAPTER_7_SHELTERS;
    case 6:
      return CHAPTER_6_SHELTERS;
    case 5:
      return CHAPTER_5_SHELTERS;
    case 4:
      return CHAPTER_4_SHELTERS;
    case 3:
      return CHAPTER_3_SHELTERS;
    case 2:
      return CHAPTER_2_SHELTERS;
    default:
      return CHAPTER_1_SHELTERS;
  }
}

export function getPearlsForChapter(chapter: ChapterId): PearlPickup[] {
  switch (chapter) {
    case 15:
      return CHAPTER_15_PEARLS;
    case 14:
      return CHAPTER_14_PEARLS;
    case 13:
      return CHAPTER_13_PEARLS;
    case 12:
      return CHAPTER_12_PEARLS;
    case 11:
      return CHAPTER_11_PEARLS;
    case 10:
      return CHAPTER_10_PEARLS;
    case 9:
      return CHAPTER_9_PEARLS;
    case 8:
      return CHAPTER_8_PEARLS;
    case 7:
      return CHAPTER_7_PEARLS;
    case 6:
      return CHAPTER_6_PEARLS;
    case 5:
      return CHAPTER_5_PEARLS;
    case 4:
      return CHAPTER_4_PEARLS;
    case 3:
      return CHAPTER_3_PEARLS;
    case 2:
      return CHAPTER_2_PEARLS;
    default:
      return CHAPTER_1_PEARLS;
  }
}

export interface SideCurrentZone {
  id: string;
  zMin: number;
  zMax: number;
  baseForceX: number;
  baseForceY: number;
  freq: number;
}

export const CHAPTER_SIDE_CURRENTS: Partial<Record<ChapterId, SideCurrentZone[]>> = {
  4: [
    { id: 'ch4_cur_1', zMin: -54, zMax: -26, baseForceX: 2.3, baseForceY: 0.15, freq: 0.65 },
  ],
  7: [
    { id: 'ch7_cur_1', zMin: -56, zMax: -16, baseForceX: -2.6, baseForceY: 0.55, freq: 0.85 },
  ],
  10: [
    { id: 'ch10_cur_1', zMin: -72, zMax: -22, baseForceX: 2.8, baseForceY: 0.7, freq: 0.95 },
  ],
  11: [
    { id: 'ch11_cur_1', zMin: -52, zMax: -24, baseForceX: -2.1, baseForceY: 0.1, freq: 0.72 },
  ],
  12: [
    { id: 'ch12_cur_1', zMin: -56, zMax: -26, baseForceX: 2.4, baseForceY: 0.25, freq: 0.78 },
  ],
  14: [
    { id: 'ch14_cur_1', zMin: -66, zMax: -20, baseForceX: -2.3, baseForceY: 0.65, freq: 0.88 },
  ],
};

export interface SideCurrentResult {
  forceX: number;
  forceY: number;
  active: boolean;
}

export function sampleSideCurrent(
  pos: Vec3,
  zones: SideCurrentZone[] | undefined,
  simTimeSec: number,
  out?: SideCurrentResult,
): SideCurrentResult {
  if (!zones || zones.length === 0 || !Number.isFinite(pos.z)) {
    if (out) {
      out.forceX = 0;
      out.forceY = 0;
      out.active = false;
      return out;
    }
    return { forceX: 0, forceY: 0, active: false };
  }
  const safeTime = Number.isFinite(simTimeSec) ? simTimeSec : 0;
  let forceX = 0;
  let forceY = 0;
  let active = false;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (pos.z >= z.zMin && pos.z <= z.zMax) {
      const wave = 0.55 + 0.45 * Math.sin(safeTime * z.freq + pos.z * 0.12);
      forceX += z.baseForceX * wave;
      forceY += z.baseForceY * wave;
      active = true;
    }
  }
  if (out) {
    out.forceX = forceX;
    out.forceY = forceY;
    out.active = active;
    return out;
  }
  return { forceX, forceY, active };
}

export function stepShelterOxygenRecovery(
  health: number,
  maxHealth: number,
  isHidden: boolean,
  dt: number,
  rateMultiplier = 1,
): number {
  if (!Number.isFinite(health) || !Number.isFinite(maxHealth) || !Number.isFinite(dt) || dt <= 0) {
    return Number.isFinite(health) ? health : maxHealth;
  }
  if (!isHidden || health >= maxHealth) return health;
  const safeMult = Number.isFinite(rateMultiplier) ? Math.max(0.2, rateMultiplier) : 1;
  return Math.min(maxHealth, health + dt * 6.5 * safeMult);
}

export function isInsideCoralShelter(
  pos: Vec3,
  shelters: CoralShelter[] = CHAPTER_1_SHELTERS,
): boolean {
  for (let i = 0; i < shelters.length; i++) {
    const s = shelters[i];
    const dx = pos.x - s.x;
    const dy = pos.y - s.y;
    const dz = pos.z - s.z;
    if (dx * dx + dy * dy + dz * dz <= s.radius * s.radius) {
      return true;
    }
  }
  return false;
}

export function isPointInTrawlerWindows(
  x: number,
  y: number,
  windows: TrawlerWindow[] = CHAPTER_1_NET_WINDOWS,
  padding = 0.25,
): boolean {
  for (let i = 0; i < windows.length; i++) {
    const w = windows[i];
    if (
      Math.abs(x - w.x) <= w.halfWidth - padding &&
      Math.abs(y - w.y) <= w.halfHeight - padding
    ) {
      return true;
    }
  }
  return false;
}

export interface TrawlerNetCollisionResult {
  position: Vec3;
  hitNet: boolean;
}

/**
 * Prevents player from clipping through the trawler net mesh unless flying through one of the 3 open windows.
 */
export function resolveTrawlerNetCollision(
  prevPos: Vec3,
  nextPos: Vec3,
  netZ: number = CHAPTER_1_NET_Z,
  windows: TrawlerWindow[] = CHAPTER_1_NET_WINDOWS,
  out?: TrawlerNetCollisionResult,
): TrawlerNetCollisionResult {
  const halfThickness = 0.85;
  const crossesFront =
    prevPos.z >= netZ + halfThickness && nextPos.z < netZ + halfThickness;
  const crossesBack =
    prevPos.z <= netZ - halfThickness && nextPos.z > netZ - halfThickness;
  const insideBand = Math.abs(nextPos.z - netZ) < halfThickness;

  if (!crossesFront && !crossesBack && !insideBand) {
    if (out) {
      out.position.x = nextPos.x;
      out.position.y = nextPos.y;
      out.position.z = nextPos.z;
      out.hitNet = false;
      return out;
    }
    return { position: nextPos, hitNet: false };
  }

  if (isPointInTrawlerWindows(nextPos.x, nextPos.y, windows, 0.15)) {
    if (out) {
      out.position.x = nextPos.x;
      out.position.y = nextPos.y;
      out.position.z = nextPos.z;
      out.hitNet = false;
      return out;
    }
    return { position: nextPos, hitNet: false };
  }

  const clampedZ =
    prevPos.z >= netZ ? netZ + halfThickness : netZ - halfThickness;
  if (out) {
    out.position.x = nextPos.x;
    out.position.y = nextPos.y;
    out.position.z = clampedZ;
    out.hitNet = true;
    return out;
  }
  return {
    position: {
      x: nextPos.x,
      y: nextPos.y,
      z: clampedZ,
    },
    hitNet: true,
  };
}

export function clampPlayerPosition(pos: Vec3): Vec3 {
  return clampPlayerPositionForChapter(1, pos);
}

export function isPointInPlayableBounds(pos: Vec3, margin = 0): boolean {
  const safeMargin = Number.isFinite(margin) ? Math.max(0, margin) : 0;
  return (
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.y) &&
    Number.isFinite(pos.z) &&
    Math.abs(pos.x) <= WORLD_HALF_WIDTH - safeMargin &&
    pos.z >= WORLD_MIN_Z + safeMargin &&
    pos.z <= WORLD_MAX_Z - safeMargin &&
    pos.y <= WORLD_MAX_Y - safeMargin
  );
}

export function clampPlayerPositionForChapter(
  chapter: ChapterId,
  pos: Vec3,
  out?: Vec3,
): Vec3 {
  const rawX = Number.isFinite(pos.x) ? pos.x : 0;
  const rawZ = Number.isFinite(pos.z) ? pos.z : -10;
  const clampedX = Math.max(-WORLD_HALF_WIDTH, Math.min(WORLD_HALF_WIDTH, rawX));
  const clampedZ = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, rawZ));
  const floorY = getChapterFloorHeight(chapter, clampedX, clampedZ);
  const minY = floorY + 1.05;
  const maxY = WORLD_MAX_Y;
  const rawY = Number.isFinite(pos.y) ? pos.y : minY;
  const clampedY = Math.max(minY, Math.min(maxY, rawY));
  if (out) {
    out.x = clampedX;
    out.y = clampedY;
    out.z = clampedZ;
    return out;
  }
  return { x: clampedX, y: clampedY, z: clampedZ };
}

export interface GateCollisionResult {
  position: Vec3;
  hitGate: boolean;
}

export interface CrabDebrisCollisionResult {
  position: Vec3;
  hitDebris: boolean;
}

function resolveGateZBarrier(
  prevPos: Vec3,
  nextPos: Vec3,
  gateOpen: boolean,
  gateZ: number,
  outPos: Vec3,
): boolean {
  outPos.x = nextPos.x;
  outPos.y = nextPos.y;
  if (gateOpen) {
    outPos.z = nextPos.z;
    return false;
  }
  const halfThickness = 1.05;
  const crossesFront =
    prevPos.z >= gateZ + halfThickness && nextPos.z < gateZ + halfThickness;
  const crossesBack =
    prevPos.z <= gateZ - halfThickness && nextPos.z > gateZ - halfThickness;
  const insideBand = Math.abs(nextPos.z - gateZ) < halfThickness;

  if (!crossesFront && !crossesBack && !insideBand) {
    outPos.z = nextPos.z;
    return false;
  }

  outPos.z = prevPos.z >= gateZ ? gateZ + halfThickness : gateZ - halfThickness;
  return true;
}

/**
 * Blocks forward travel through the Pelican cargo bulkhead at z = -62 until opened.
 */
export function resolvePelicanGateCollision(
  prevPos: Vec3,
  nextPos: Vec3,
  gateOpen: boolean,
  gateZ: number = CHAPTER_2_PELICAN_GATE_Z,
  out?: GateCollisionResult,
): GateCollisionResult {
  if (out) {
    out.hitGate = resolveGateZBarrier(prevPos, nextPos, gateOpen, gateZ, out.position);
    return out;
  }
  const pos: Vec3 = { x: nextPos.x, y: nextPos.y, z: nextPos.z };
  const hitGate = resolveGateZBarrier(prevPos, nextPos, gateOpen, gateZ, pos);
  return { position: hitGate ? pos : nextPos, hitGate };
}

/**
 * Blocks forward travel through the Chapter 3 sunken crab-crane rubble barricade at z = -62 until cleared.
 */
export function resolveCrabDebrisCollision(
  prevPos: Vec3,
  nextPos: Vec3,
  debrisOpen: boolean,
  gateZ: number = CHAPTER_3_DEBRIS_GATE_Z,
  out?: CrabDebrisCollisionResult,
): CrabDebrisCollisionResult {
  if (out) {
    out.hitDebris = resolveGateZBarrier(prevPos, nextPos, debrisOpen, gateZ, out.position);
    return out;
  }
  const pos: Vec3 = { x: nextPos.x, y: nextPos.y, z: nextPos.z };
  const hitDebris = resolveGateZBarrier(prevPos, nextPos, debrisOpen, gateZ, pos);
  return { position: hitDebris ? pos : nextPos, hitDebris };
}

/**
 * Blocks forward travel through the Chapter 4 Charybdis Crane Sluice Gate at z = -62 until opened.
 */
export function resolveCharybdisGateCollision(
  prevPos: Vec3,
  nextPos: Vec3,
  gateOpen: boolean,
  gateZ: number = CHAPTER_4_CHARYBDIS_GATE_Z,
  out?: GateCollisionResult,
): GateCollisionResult {
  return resolvePelicanGateCollision(prevPos, nextPos, gateOpen, gateZ, out);
}

export interface SlipstreamRing {
  id: string;
  x: number;
  yOffset: number;
  z: number;
  radius: number;
  boostSpeed: number;
}

export const CHAPTER_SLIPSTREAM_RINGS: Partial<Record<ChapterId, SlipstreamRing[]>> = {
  1: [
    { id: 'ch1_slip_1', x: -2.2, yOffset: 2.2, z: -22, radius: 2.45, boostSpeed: 10.5 },
    { id: 'ch1_slip_2', x: 2.4, yOffset: 2.3, z: -44, radius: 2.45, boostSpeed: 11.0 },
  ],
  3: [
    { id: 'ch3_slip_1', x: 1.8, yOffset: 2.2, z: -24, radius: 2.45, boostSpeed: 11.0 },
    { id: 'ch3_slip_2', x: -2.2, yOffset: 2.2, z: -50, radius: 2.45, boostSpeed: 11.4 },
  ],
  4: [
    { id: 'ch4_slip_1', x: -2.4, yOffset: 2.4, z: -28, radius: 2.55, boostSpeed: 11.5 },
    { id: 'ch4_slip_2', x: 2.0, yOffset: 2.2, z: -54, radius: 2.55, boostSpeed: 11.8 },
  ],
  7: [
    { id: 'ch7_slip_1', x: 0.8, yOffset: 2.4, z: -30, radius: 2.6, boostSpeed: 12.0 },
    { id: 'ch7_slip_2', x: -1.8, yOffset: 2.4, z: -66, radius: 2.6, boostSpeed: 12.2 },
  ],
  8: [
    { id: 'ch8_slip_1', x: -2.0, yOffset: 2.3, z: -28, radius: 2.5, boostSpeed: 11.8 },
    { id: 'ch8_slip_2', x: 2.2, yOffset: 2.3, z: -52, radius: 2.5, boostSpeed: 12.0 },
  ],
  10: [
    { id: 'ch10_slip_1', x: -1.2, yOffset: 2.4, z: -28, radius: 2.65, boostSpeed: 12.4 },
    { id: 'ch10_slip_2', x: 1.4, yOffset: 2.5, z: -60, radius: 2.65, boostSpeed: 12.8 },
  ],
  11: [
    { id: 'ch11_slip_1', x: 1.6, yOffset: 2.3, z: -28, radius: 2.6, boostSpeed: 11.8 },
    { id: 'ch11_slip_2', x: -1.8, yOffset: 2.4, z: -48, radius: 2.6, boostSpeed: 12.2 },
  ],
  13: [
    { id: 'ch13_slip_1', x: 0.8, yOffset: 2.4, z: -38, radius: 2.9, boostSpeed: 12.6 },
    { id: 'ch13_slip_2', x: -1.2, yOffset: 2.4, z: -50, radius: 2.9, boostSpeed: 12.8 },
  ],
  14: [
    { id: 'ch14_slip_1', x: -1.4, yOffset: 2.4, z: -30, radius: 2.7, boostSpeed: 12.5 },
    { id: 'ch14_slip_2', x: 1.6, yOffset: 2.5, z: -66, radius: 2.7, boostSpeed: 13.0 },
  ],
};

export interface SlipstreamSampleResult {
  active: boolean;
  ringId: string | null;
  boostSpeed: number;
}

const _zoneFloorCache = new WeakMap<object, { chapter: ChapterId; x: number; z: number; y: number }>();

function getCachedZoneFloorY(chapter: ChapterId, zone: object, x: number, z: number): number {
  const hit = _zoneFloorCache.get(zone);
  if (hit && hit.chapter === chapter && hit.x === x && hit.z === z) {
    return hit.y;
  }
  const y = getChapterFloorHeight(chapter, x, z);
  _zoneFloorCache.set(zone, { chapter, x, z, y });
  return y;
}

export function sampleSlipstreamRings(
  chapter: ChapterId,
  pos: Vec3,
  rings: SlipstreamRing[] | undefined = CHAPTER_SLIPSTREAM_RINGS[chapter],
  out?: SlipstreamSampleResult,
): SlipstreamSampleResult {
  if (!rings || rings.length === 0) {
    if (out) {
      out.active = false;
      out.ringId = null;
      out.boostSpeed = 0;
      return out;
    }
    return { active: false, ringId: null, boostSpeed: 0 };
  }
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const dz = pos.z - r.z;
    if (Math.abs(dz) > 2.15) continue;
    const dx = pos.x - r.x;
    if (dx * dx > r.radius * r.radius) continue;
    const cy = getCachedZoneFloorY(chapter, r, r.x, r.z) + r.yOffset;
    const dy = pos.y - cy;
    if (dx * dx + dy * dy <= r.radius * r.radius) {
      if (out) {
        out.active = true;
        out.ringId = r.id;
        out.boostSpeed = r.boostSpeed;
        return out;
      }
      return { active: true, ringId: r.id, boostSpeed: r.boostSpeed };
    }
  }
  if (out) {
    out.active = false;
    out.ringId = null;
    out.boostSpeed = 0;
    return out;
  }
  return { active: false, ringId: null, boostSpeed: 0 };
}

export interface KelpStealthZone {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export const CHAPTER_KELP_STEALTH_ZONES: Partial<Record<ChapterId, KelpStealthZone[]>> = {
  1: [
    { id: 'ch1_kelp_cover_1', x: -4.2, z: -39, radius: 3.1 },
    { id: 'ch1_kelp_cover_2', x: 4.5, z: -50, radius: 3.0 },
  ],
  2: [
    { id: 'ch2_kelp_cover_1', x: -3.8, z: -41, radius: 3.2 },
    { id: 'ch2_kelp_cover_2', x: 4.4, z: -53, radius: 3.2 },
  ],
  3: [
    { id: 'ch3_kelp_cover_1', x: -4.0, z: -32, radius: 3.4 },
    { id: 'ch3_kelp_cover_2', x: 4.2, z: -54, radius: 3.4 },
  ],
  4: [
    { id: 'ch4_kelp_cover_1', x: -3.8, z: -36, radius: 3.3 },
  ],
  8: [
    { id: 'ch8_kelp_cover_1', x: -3.6, z: -38, radius: 3.5 },
    { id: 'ch8_kelp_cover_2', x: 3.8, z: -56, radius: 3.5 },
  ],
  9: [
    { id: 'ch9_kelp_cover_1', x: -4.0, z: -40, radius: 3.2 },
  ],
  12: [
    { id: 'ch12_kelp_cover_1', x: -3.6, z: -34, radius: 3.4 },
    { id: 'ch12_kelp_cover_2', x: 3.8, z: -52, radius: 3.4 },
  ],
  13: [
    { id: 'ch13_kelp_cover_1', x: -2.4, z: -24, radius: 3.8 },
    { id: 'ch13_kelp_cover_2', x: 2.6, z: -31, radius: 3.6 },
  ],
  15: [
    { id: 'ch15_kelp_cover_1', x: -4.2, z: -36, radius: 3.5 },
  ],
};

export interface KelpStealthResult {
  inKelpCover: boolean;
  detectMultiplier: number;
  noiseReductionMult: number;
}

export function sampleKelpStealth(
  chapter: ChapterId,
  pos: Vec3,
  zones: KelpStealthZone[] | undefined = CHAPTER_KELP_STEALTH_ZONES[chapter],
  out?: KelpStealthResult,
): KelpStealthResult {
  if (!zones || zones.length === 0) {
    if (out) {
      out.inKelpCover = false;
      out.detectMultiplier = 1.0;
      out.noiseReductionMult = 1.0;
      return out;
    }
    return { inKelpCover: false, detectMultiplier: 1.0, noiseReductionMult: 1.0 };
  }
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = pos.x - z.x;
    const dz = pos.z - z.z;
    if (dx * dx + dz * dz <= z.radius * z.radius) {
      const floorY = getCachedZoneFloorY(chapter, z, z.x, z.z);
      if (pos.y <= floorY + 4.8) {
        if (out) {
          out.inKelpCover = true;
          out.detectMultiplier = 0.56;
          out.noiseReductionMult = 0.52;
          return out;
        }
        return {
          inKelpCover: true,
          detectMultiplier: 0.56,
          noiseReductionMult: 0.52,
        };
      }
    }
  }
  if (out) {
    out.inKelpCover = false;
    out.detectMultiplier = 1.0;
    out.noiseReductionMult = 1.0;
    return out;
  }
  return { inKelpCover: false, detectMultiplier: 1.0, noiseReductionMult: 1.0 };
}

export interface PafnutiyNoiseResult {
  triggered: boolean;
  noiseThreshold: number;
  knockbackDir: Vec3;
}

/**
 * Checks whether fast swimming near Pufferfish Pafnutiy triggers his inflation shockwave.
 * Moving quietly (or equipping Silent Fins / Kelp Acoustic Cover) lets the player glide past safely.
 */
export function stepPafnutiyNoiseCheck(
  playerPos: Vec3,
  playerSpeed: number,
  pafnutiyPos: Vec3,
  hasSilentFins: boolean,
  playerHidden: boolean,
  alreadyInflated: boolean,
  noiseReductionMult = 1.0,
  out?: PafnutiyNoiseResult,
): PafnutiyNoiseResult {
  const effectiveSpeed = playerSpeed * Math.max(0.25, noiseReductionMult);
  const noiseThreshold = hasSilentFins ? 8.5 : 4.2;
  if (alreadyInflated || playerHidden) {
    if (out) {
      out.triggered = false;
      out.noiseThreshold = noiseThreshold;
      out.knockbackDir.x = 0;
      out.knockbackDir.y = 0;
      out.knockbackDir.z = 0;
      return out;
    }
    return {
      triggered: false,
      noiseThreshold,
      knockbackDir: { x: 0, y: 0, z: 0 },
    };
  }
  const dx = playerPos.x - pafnutiyPos.x;
  const dy = playerPos.y - pafnutiyPos.y;
  const dz = playerPos.z - pafnutiyPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq > 7.5 * 7.5 || effectiveSpeed <= noiseThreshold) {
    if (out) {
      out.triggered = false;
      out.noiseThreshold = noiseThreshold;
      out.knockbackDir.x = 0;
      out.knockbackDir.y = 0;
      out.knockbackDir.z = 0;
      return out;
    }
    return {
      triggered: false,
      noiseThreshold,
      knockbackDir: { x: 0, y: 0, z: 0 },
    };
  }
  const len = Math.sqrt(distSq) || 1;
  const kx = dx / len;
  const ky = Math.max(0.2, dy / len);
  const kz = dz / len;
  if (out) {
    out.triggered = true;
    out.noiseThreshold = noiseThreshold;
    out.knockbackDir.x = kx;
    out.knockbackDir.y = ky;
    out.knockbackDir.z = kz;
    return out;
  }
  return {
    triggered: true,
    noiseThreshold,
    knockbackDir: { x: kx, y: ky, z: kz },
  };
}

export function createInitialSquid(): SquidEntity {
  return {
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
  };
}

export function createInitialChapter2Predator(): SquidEntity {
  return {
    position: { x: 0, y: 0.4, z: -42 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 0.8,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter3Predator(): SquidEntity {
  return {
    position: { x: 0.6, y: -0.2, z: -43 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.4,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter4Predator(): SquidEntity {
  return {
    position: { x: -1.2, y: -1.4, z: -42 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 2.1,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter5Predator(): SquidEntity {
  return {
    position: { x: 1.5, y: -1.8, z: -44 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 0.4,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter6Predator(): SquidEntity {
  return {
    position: { x: -2.2, y: -2.4, z: -50 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.9,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter7Predator(): SquidEntity {
  return {
    position: { x: 1.8, y: -1.6, z: -44 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.1,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter8Predator(): SquidEntity {
  return {
    position: { x: -1.6, y: -0.8, z: -45 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 2.5,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter9Predator(): SquidEntity {
  return {
    position: { x: 1.4, y: 0.4, z: -45 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 0.7,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter10Predator(): SquidEntity {
  return {
    position: { x: -0.8, y: 2.0, z: -48 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.6,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter11Predator(): SquidEntity {
  return {
    position: { x: 1.2, y: 1.0, z: -44 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 0.9,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter12Predator(): SquidEntity {
  return {
    position: { x: -1.4, y: 0.2, z: -45 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.7,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter13Predator(): SquidEntity {
  return {
    position: { x: 1.8, y: 0.8, z: -43 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 2.2,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter14Predator(): SquidEntity {
  return {
    position: { x: -1.2, y: 1.6, z: -46 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 0.5,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialChapter15Predator(): SquidEntity {
  return {
    position: { x: 3.4, y: 1.4, z: -42 },
    velocity: { x: 0, y: 0, z: 0 },
    headingYaw: 0,
    state: 'patrol',
    stateTimer: 0,
    patrolPhase: 1.3,
    dashDir: { x: 0, y: 0, z: 1 },
    stunTimer: 0,
    distractedUntil: 0,
    distractTarget: null,
  };
}

export function createInitialPredatorForChapter(chapter: ChapterId): SquidEntity {
  switch (chapter) {
    case 15:
      return createInitialChapter15Predator();
    case 14:
      return createInitialChapter14Predator();
    case 13:
      return createInitialChapter13Predator();
    case 12:
      return createInitialChapter12Predator();
    case 11:
      return createInitialChapter11Predator();
    case 10:
      return createInitialChapter10Predator();
    case 9:
      return createInitialChapter9Predator();
    case 8:
      return createInitialChapter8Predator();
    case 7:
      return createInitialChapter7Predator();
    case 6:
      return createInitialChapter6Predator();
    case 5:
      return createInitialChapter5Predator();
    case 4:
      return createInitialChapter4Predator();
    case 3:
      return createInitialChapter3Predator();
    case 2:
      return createInitialChapter2Predator();
    default:
      return createInitialSquid();
  }
}

export interface SquidAIOptions {
  patrolCenterZ?: number;
  patrolCenterY?: number;
  zMin?: number;
  zMax?: number;
  detectionMultiplier?: number;
  chapter?: ChapterId;
}

export interface SquidStepResult {
  squid: SquidEntity;
  telegraphStarted: boolean;
  hitPlayer: boolean;
  dodgedDash: boolean;
}

export function stepSquidAI(
  squid: SquidEntity,
  playerPos: Vec3,
  playerHidden: boolean,
  predatorSpeedMult: number,
  dt: number,
  nowSec: number,
  options?: SquidAIOptions,
  out?: SquidStepResult,
): SquidStepResult {
  let telegraphStarted = false;
  let hitPlayer = false;
  let dodgedDash = false;
  const safeDt = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0;
  const safeSpeedMult = Number.isFinite(predatorSpeedMult) ? Math.max(0.1, predatorSpeedMult) : 1.0;

  if (squid.stunTimer > 0) {
    const nextStun = Math.max(0, squid.stunTimer - safeDt);
    if (out) {
      const target = out.squid;
      if (target !== squid) {
        target.position.x = squid.position.x;
        target.position.y = squid.position.y;
        target.position.z = squid.position.z;
        target.dashDir.x = squid.dashDir.x;
        target.dashDir.y = squid.dashDir.y;
        target.dashDir.z = squid.dashDir.z;
        target.headingYaw = squid.headingYaw;
        target.stateTimer = squid.stateTimer;
        target.patrolPhase = squid.patrolPhase;
        target.distractedUntil = squid.distractedUntil;
        target.distractTarget = squid.distractTarget;
      }
      target.stunTimer = nextStun;
      target.state = nextStun > 0 ? 'stunned' : 'patrol';
      target.velocity.x = 0;
      target.velocity.y = 0;
      target.velocity.z = 0;
      out.telegraphStarted = false;
      out.hitPlayer = false;
      out.dodgedDash = false;
      return out;
    }
    return {
      squid: {
        ...squid,
        stunTimer: nextStun,
        state: nextStun > 0 ? 'stunned' : 'patrol',
        velocity: { x: 0, y: 0, z: 0 },
      },
      telegraphStarted: false,
      hitPlayer: false,
      dodgedDash: false,
    };
  }

  let next: SquidEntity;
  if (out) {
    next = out.squid;
    if (next !== squid) {
      next.position.x = squid.position.x;
      next.position.y = squid.position.y;
      next.position.z = squid.position.z;
      next.velocity.x = squid.velocity.x;
      next.velocity.y = squid.velocity.y;
      next.velocity.z = squid.velocity.z;
      next.dashDir.x = squid.dashDir.x;
      next.dashDir.y = squid.dashDir.y;
      next.dashDir.z = squid.dashDir.z;
      next.headingYaw = squid.headingYaw;
      next.state = squid.state;
      next.stateTimer = squid.stateTimer;
      next.patrolPhase = squid.patrolPhase;
      next.stunTimer = squid.stunTimer;
      next.distractedUntil = squid.distractedUntil;
      next.distractTarget = squid.distractTarget;
    }
  } else {
    next = {
      ...squid,
      position: { ...squid.position },
      velocity: { ...squid.velocity },
      dashDir: { ...squid.dashDir },
    };
  }
  dt = safeDt;
  predatorSpeedMult = safeSpeedMult;

  const dx = playerPos.x - next.position.x;
  const dy = playerPos.y - next.position.y;
  const dz = playerPos.z - next.position.z;
  const distToPlayerSq = dx * dx + dy * dy + dz * dz;

  const isDistracted =
    nowSec < next.distractedUntil && next.distractTarget !== null;

  const zMin = options?.zMin ?? -59.5;
  const zMax = options?.zMax ?? -24;
  const chapter = options?.chapter ?? 1;

  if (next.state === 'patrol' || next.state === 'stunned') {
    next.state = 'patrol';
    next.patrolPhase += dt * 0.9 * predatorSpeedMult;
    let targetX: number;
    let targetY: number;
    let targetZ: number;
    if (isDistracted && next.distractTarget) {
      targetX = next.distractTarget.x;
      targetY = next.distractTarget.y;
      targetZ = next.distractTarget.z;
    } else {
      const patrolCenterZ = options?.patrolCenterZ ?? -47;
      const patrolCenterY = options?.patrolCenterY ?? 2.3;
      targetX = Math.sin(next.patrolPhase) * 8.8;
      targetZ = patrolCenterZ + Math.cos(next.patrolPhase * 0.7) * 6.5;
      targetY = patrolCenterY + Math.sin(next.patrolPhase * 1.4) * 0.9;
    }

    const toX = targetX - next.position.x;
    const toY = targetY - next.position.y;
    const toZ = targetZ - next.position.z;
    const lenSq = toX * toX + toY * toY + toZ * toZ;
    const len = lenSq > 1e-12 ? Math.sqrt(lenSq) : 1;
    const speed = 4.5 * predatorSpeedMult;
    next.velocity.x = (toX / len) * speed;
    next.velocity.y = (toY / len) * speed;
    next.velocity.z = (toZ / len) * speed;
    next.position.x += next.velocity.x * dt;
    next.position.y += next.velocity.y * dt;
    next.position.z += next.velocity.z * dt;
    next.headingYaw = Math.atan2(next.velocity.x, next.velocity.z);

    if (!playerHidden && !isDistracted) {
      const detectRange = 13.5 * (options?.detectionMultiplier ?? 1.0);
      if (distToPlayerSq < detectRange * detectRange) {
        const distToPlayer = Math.sqrt(distToPlayerSq);
        next.state = 'telegraph';
        next.stateTimer = 0.95; // generous telegraph
        const inv = 1 / (distToPlayer || 1);
        next.dashDir.x = dx * inv;
        next.dashDir.y = dy * inv;
        next.dashDir.z = dz * inv;
        next.headingYaw = Math.atan2(next.dashDir.x, next.dashDir.z);
        telegraphStarted = true;
      }
    }
  } else if (next.state === 'telegraph') {
    next.stateTimer -= dt;
    // Track gently during first half of telegraph so player can dodge cleanly
    if (next.stateTimer > 0.45 && !playerHidden && distToPlayerSq > 0.01) {
      const inv = 1 / Math.sqrt(distToPlayerSq);
      next.dashDir.x = dx * inv;
      next.dashDir.y = dy * inv;
      next.dashDir.z = dz * inv;
      next.headingYaw = Math.atan2(next.dashDir.x, next.dashDir.z);
    }
    // Slight recoil windup
    next.position.x -= next.dashDir.x * 1.1 * dt;
    next.position.y -= next.dashDir.y * 1.1 * dt;
    next.position.z -= next.dashDir.z * 1.1 * dt;

    if (next.stateTimer <= 0) {
      next.state = 'dash';
      next.stateTimer = 0.72;
    }
  } else if (next.state === 'dash') {
    next.stateTimer -= dt;
    const dashSpeed = 16.5 * predatorSpeedMult;
    next.velocity.x = next.dashDir.x * dashSpeed;
    next.velocity.y = next.dashDir.y * dashSpeed;
    next.velocity.z = next.dashDir.z * dashSpeed;
    next.position.x += next.velocity.x * dt;
    next.position.y += next.velocity.y * dt;
    next.position.z += next.velocity.z * dt;

    if (!playerHidden && distToPlayerSq < 1.85 * 1.85) {
      hitPlayer = true;
      next.state = 'recover';
      next.stateTimer = 1.6;
    } else if (next.stateTimer <= 0) {
      next.state = 'recover';
      next.stateTimer = 1.4;
      if (distToPlayerSq < 6.5 * 6.5) {
        dodgedDash = true;
      }
    }
  } else if (next.state === 'recover') {
    next.stateTimer -= dt;
    const damp = Math.exp(-3.5 * dt);
    next.velocity.x *= damp;
    next.velocity.y *= damp;
    next.velocity.z *= damp;
    next.position.x += next.velocity.x * dt;
    next.position.y += next.velocity.y * dt;
    next.position.z += next.velocity.z * dt;
    if (next.stateTimer <= 0) {
      next.state = 'patrol';
      next.stateTimer = 0;
    }
  }

  // Keep predator above seafloor and inside expanded corridor
  const floorY = getChapterFloorHeight(chapter, next.position.x, next.position.z);
  next.position.y = Math.max(floorY + 1.3, Math.min(WORLD_MAX_Y - 1.5, next.position.y));
  next.position.x = Math.max(-(WORLD_HALF_WIDTH - 2.5), Math.min(WORLD_HALF_WIDTH - 2.5, next.position.x));
  next.position.z = Math.max(zMin, Math.min(zMax, next.position.z));

  if (out) {
    out.telegraphStarted = telegraphStarted;
    out.hitPlayer = hitPlayer;
    out.dodgedDash = dodgedDash;
    return out;
  }
  return { squid: next, telegraphStarted, hitPlayer, dodgedDash };
}

export function getRoomIdForZChapter1(z: number): string {
  if (z > -27) return 'ch1_reef_entry';
  if (z > -57) return 'ch1_squid_patrol';
  return 'ch1_trawler_net';
}

export function getRoomIdForZChapter2(z: number): string {
  if (z > -32) return 'ch2_liner_hull';
  if (z > -62) return 'ch2_galley';
  return 'ch2_pelican_gate';
}

export function getRoomIdForZChapter3(z: number): string {
  if (z > -30) return 'ch3_kelp_edge';
  if (z > -62) return 'ch3_whisper_corridor';
  return 'ch3_crab_outpost';
}

export function getRoomIdForZChapter4(z: number): string {
  if (z > -32) return 'ch4_ribcage_hall';
  if (z > -58) return 'ch4_sperm_whale';
  return 'ch4_charybdis_gate';
}

export function getRoomIdForZChapter5(z: number): string {
  if (z > -42) return 'ch5_thermal_vents';
  return 'ch5_queen_nest';
}

export function getRoomIdForZChapter6(_z: number): string {
  return 'ch6_abyss_heart';
}

export function getRoomIdForZChapter7(z: number): string {
  if (z > -46) return 'ch7_thermal_updraft';
  return 'ch7_whale_rescue';
}

export function getRoomIdForZChapter8(z: number): string {
  if (z > -48) return 'ch8_dark_clearings';
  return 'ch8_boris_shortcut';
}

export function getRoomIdForZChapter9(z: number): string {
  if (z > -46) return 'ch9_cabins';
  return 'ch9_kesha_atrium';
}

export function getRoomIdForZChapter10(z: number): string {
  if (z > -58) return 'ch10_surface_sprint';
  return 'ch10_hatchling_coral';
}

export function getRoomIdForZChapter11(z: number): string {
  if (z > -54) return 'ch11_ice_shelf';
  return 'ch11_bathyscaphe_gate';
}

export function getRoomIdForZChapter12(z: number): string {
  if (z > -54) return 'ch12_crystal_rift';
  return 'ch12_whale_escort';
}

export function getRoomIdForZChapter13(z: number): string {
  if (z > -52) return 'ch13_tide_lessons';
  return 'ch13_duet_gate';
}

export function getRoomIdForZChapter14(z: number): string {
  if (z > -54) return 'ch14_beacon_climb';
  return 'ch14_lighthouse_crown';
}

export function getRoomIdForZChapter15(z: number): string {
  if (z > -50) return 'ch15_temple_nave';
  return 'ch15_heart_altar';
}

export function getRoomIdForChapter(chapter: ChapterId, z: number): string {
  switch (chapter) {
    case 15:
      return getRoomIdForZChapter15(z);
    case 14:
      return getRoomIdForZChapter14(z);
    case 13:
      return getRoomIdForZChapter13(z);
    case 12:
      return getRoomIdForZChapter12(z);
    case 11:
      return getRoomIdForZChapter11(z);
    case 10:
      return getRoomIdForZChapter10(z);
    case 9:
      return getRoomIdForZChapter9(z);
    case 8:
      return getRoomIdForZChapter8(z);
    case 7:
      return getRoomIdForZChapter7(z);
    case 6:
      return getRoomIdForZChapter6(z);
    case 5:
      return getRoomIdForZChapter5(z);
    case 4:
      return getRoomIdForZChapter4(z);
    case 3:
      return getRoomIdForZChapter3(z);
    case 2:
      return getRoomIdForZChapter2(z);
    default:
      return getRoomIdForZChapter1(z);
  }
}
