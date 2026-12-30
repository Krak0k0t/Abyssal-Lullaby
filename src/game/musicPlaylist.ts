import { LanguageId, resolveLanguageId } from './i18n';

export type MusicThematicGroup =
  | 'THE_LULLABY'
  | 'THE_SILENT_REEF'
  | 'THE_ABYSS'
  | 'THE_SILENCE_IS_LISTENING'
  | 'THE_TURQUOISE_HEART'
  | 'THE_RETURN'
  | 'THE_FROZEN_OCEAN'
  | 'THE_HUNTER_BELOW'
  | 'SONG_OF_THE_ONE_OCEAN'
  | 'THE_ETERNAL_LIGHTHOUSE';

export type MusicTransitionProfile =
  | 'menu'
  | 'exploration'
  | 'danger'
  | 'danger_exit'
  | 'silence'
  | 'story_swell'
  | 'finale';

export type MusicTrackId =
  | 'lullaby_menu'
  | 'lullaby_swallows_child'
  | 'silent_reef_sanctuary'
  | 'silent_reef_alt'
  | 'abyss_dunkelheit'
  | 'abyss_leeren'
  | 'silence_mimicry'
  | 'silence_the_silence'
  | 'turquoise_heart'
  | 'turquoise_heart_luminous'
  | 'return_sirens_lullaby'
  | 'return_reunion'
  | 'frozen_beneath_sheets'
  | 'frozen_deep_ice_cap'
  | 'hunter_krakens_intel'
  | 'hunter_ancient_cephalopod'
  | 'song_one_ocean_prep'
  | 'song_reconciliation'
  | 'eternal_for_sacrifice'
  | 'eternal_living_sacrifice';

export interface MusicTransitionSpec {
  fadeOutSec: number;
  fadeInSec: number;
  resumeSavedPosition: boolean;
}

export interface MusicTrackMeta {
  id: MusicTrackId;
  file: string;
  thematicGroup: MusicThematicGroup;
  intendedUsage: string;
  chapterAvailability: readonly number[];
  priority: number; // 1 = highest (finale), 7 = lowest (menu)
  loopEnabled: boolean;
  transitionProfile: MusicTransitionProfile;
  fallbackTrack: MusicTrackId;
  titleEn: string;
  moodEn: string;
  titleRu: string;
  moodRu: string;
  titleUk: string;
  moodUk: string;
}

export const SUBDUED_DEFAULT_MUSIC_VOLUME = 0.24;
export const MUSIC_OUTPUT_GAIN_SCALE = 0.68;

export const MUSIC_TRANSITION_PROFILES: Record<MusicTransitionProfile, MusicTransitionSpec> = {
  menu: { fadeOutSec: 2.2, fadeInSec: 2.4, resumeSavedPosition: true },
  exploration: { fadeOutSec: 3.0, fadeInSec: 3.2, resumeSavedPosition: true },
  danger: { fadeOutSec: 1.1, fadeInSec: 1.35, resumeSavedPosition: false },
  danger_exit: { fadeOutSec: 4.0, fadeInSec: 4.4, resumeSavedPosition: true },
  silence: { fadeOutSec: 2.6, fadeInSec: 2.4, resumeSavedPosition: true },
  story_swell: { fadeOutSec: 2.4, fadeInSec: 2.8, resumeSavedPosition: false },
  finale: { fadeOutSec: 3.6, fadeInSec: 4.0, resumeSavedPosition: false },
};

/**
 * Legacy 7 OGG filenames preserved on disk in public/music/ for audit safety.
 * The active narrative soundtrack uses the 20 official compositions in MUSIC_TRACKS.
 */
export const LEGACY_MUSIC_FILES: readonly string[] = [
  'Main Menu.ogg',
  'Deep Water Horizon.ogg',
  'The Sunken City.ogg',
  'The Drowned Kingdom.ogg',
  'Abyssal Drift.ogg',
  'The Tremor of the Air.ogg',
  'The Tremor of the Air2.ogg',
];

/**
 * Unified 20-track soundtrack manifest.
 * Filenames match disk byte-for-byte (including double space in
 * "The Turquoise Heart  - The Heart.ogg", no space before hyphen in
 * "The Abyss- Dunkelheit und Tiefe.ogg", and apostrophes).
 */
export const MUSIC_TRACKS: ReadonlyArray<MusicTrackMeta> = [
  // A. THE LULLABY
  {
    id: 'lullaby_menu',
    file: 'The Lullaby - Magical Book Lullaby.ogg',
    thematicGroup: 'THE_LULLABY',
    intendedUsage: 'Main menu, title screen, calm moments outside active campaign',
    chapterAvailability: [],
    priority: 7,
    loopEnabled: true,
    transitionProfile: 'menu',
    fallbackTrack: 'silent_reef_sanctuary',
    titleEn: 'Magical Book Lullaby',
    moodEn: 'The Lullaby · Main Menu',
    titleRu: 'Колыбельная волшебной книги',
    moodRu: 'Колыбельная · Главное меню',
    titleUk: 'Колискова чарівної книги',
    moodUk: 'Колискова · Головне меню',
  },
  {
    id: 'lullaby_swallows_child',
    file: 'The Lullaby - When the Ocean Swallows Your Child.ogg',
    thematicGroup: 'THE_LULLABY',
    intendedUsage: 'Chapter 1 egg loss beat, rare mother memories (not regular exploration)',
    chapterAvailability: [1],
    priority: 2,
    loopEnabled: false,
    transitionProfile: 'story_swell',
    fallbackTrack: 'lullaby_menu',
    titleEn: 'When the Ocean Swallows Your Child',
    moodEn: 'The Lullaby · The Loss',
    titleRu: 'Когда океан уносит дитя',
    moodRu: 'Колыбельная · Потеря икринки',
    titleUk: 'Коли океан забирає дитя',
    moodUk: 'Колискова · Втрата ікринки',
  },

  // B. THE SILENT REEF
  {
    id: 'silent_reef_sanctuary',
    file: 'The Silent Reef - Ancient Coral Sanctuary.ogg',
    thematicGroup: 'THE_SILENT_REEF',
    intendedUsage: 'Chapter 1 reef exploration, calm Quiet Reef passages',
    chapterAvailability: [1],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'silent_reef_alt',
    titleEn: 'Ancient Coral Sanctuary',
    moodEn: 'The Silent Reef · Quiet Reef',
    titleRu: 'Древнее коралловое святилище',
    moodRu: 'Тихий риф · Исследование',
    titleUk: 'Давнє коралове святилище',
    moodUk: 'Тихий риф · Дослідження',
  },
  {
    id: 'silent_reef_alt',
    file: 'The Silent Reef - Ancient Coral Sanctuary - Coral Reef.ogg',
    thematicGroup: 'THE_SILENT_REEF',
    intendedUsage: 'Alternate reef zones and returning to familiar safe reef edges (Ch2 entry)',
    chapterAvailability: [1, 2],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'silent_reef_sanctuary',
    titleEn: 'Coral Reef Echo',
    moodEn: 'The Silent Reef · Safe Return',
    titleRu: 'Эхо кораллового рифа',
    moodRu: 'Тихий риф · Знакомые воды',
    titleUk: 'Відлуння коралового рифу',
    moodUk: 'Тихий риф · Знайомі води',
  },

  // C. THE ABYSS
  {
    id: 'abyss_dunkelheit',
    file: 'The Abyss- Dunkelheit und Tiefe.ogg',
    thematicGroup: 'THE_ABYSS',
    intendedUsage: 'Deep, dark, vast, and dangerous regions of Chapters 3–6',
    chapterAvailability: [3, 4, 5, 6],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'abyss_leeren',
    titleEn: 'Dunkelheit und Tiefe',
    moodEn: 'The Abyss · Deep Dark Waters',
    titleRu: 'Мрак и глубина',
    moodRu: 'Бездна · Тёмные глубины',
    titleUk: 'Морок і глибина',
    moodUk: 'Безодня · Темні глибини',
  },
  {
    id: 'abyss_leeren',
    file: 'The Abyss - Das Leeren im Wasser.ogg',
    thematicGroup: 'THE_ABYSS',
    intendedUsage: 'Empty, abandoned spaces, loneliness, premonition of Silence',
    chapterAvailability: [2, 3, 4, 15],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'abyss_dunkelheit',
    titleEn: 'Das Leeren im Wasser',
    moodEn: 'The Abyss · Empty Waters',
    titleRu: 'Пустота в воде',
    moodRu: 'Бездна · Одиночество и тишина',
    titleUk: 'Порожнеча у воді',
    moodUk: 'Безодня · Самотність і тиша',
  },

  // D. THE SILENCE IS LISTENING
  {
    id: 'silence_mimicry',
    file: 'The Silence Is Listening - Mimicry of the Deep.ogg',
    thematicGroup: 'THE_SILENCE_IS_LISTENING',
    intendedUsage: 'First subtle signs of Silence, rare atmospheric disturbances',
    chapterAvailability: [1, 3, 4],
    priority: 3,
    loopEnabled: false,
    transitionProfile: 'silence',
    fallbackTrack: 'abyss_leeren',
    titleEn: 'Mimicry of the Deep',
    moodEn: 'The Silence · First Signs',
    titleRu: 'Мимикрия глубины',
    moodRu: 'Безмолвие · Первые признаки',
    titleUk: 'Мімікрія глибини',
    moodUk: 'Безмовність · Перші ознаки',
  },
  {
    id: 'silence_the_silence',
    file: 'The Silence Is Listening - Mimicry of the Deep - The Silence.ogg',
    thematicGroup: 'THE_SILENCE_IS_LISTENING',
    intendedUsage: 'Strong Silence manifestations, echo distortion, key encounters (dosed)',
    chapterAvailability: [1, 3, 5, 6, 15],
    priority: 3,
    loopEnabled: false,
    transitionProfile: 'silence',
    fallbackTrack: 'silence_mimicry',
    titleEn: 'The Silence',
    moodEn: 'The Silence · Manifestation',
    titleRu: 'Безмолвие',
    moodRu: 'Безмолвие · Прямое присутствие',
    titleUk: 'Безмовність',
    moodUk: 'Безмовність · Пряма присутність',
  },

  // E. THE TURQUOISE HEART
  {
    id: 'turquoise_heart',
    file: 'The Turquoise Heart  - The Heart.ogg',
    thematicGroup: 'THE_TURQUOISE_HEART',
    intendedUsage: 'Approaching the Turquoise Heart in Chapter 6 before awakening',
    chapterAvailability: [6],
    priority: 5,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'abyss_dunkelheit',
    titleEn: 'The Turquoise Heart',
    moodEn: 'Chapter 6 · Approach',
    titleRu: 'Бирюзовое сердце',
    moodRu: 'Глава 6 · Приближение',
    titleUk: 'Бірюзове серце',
    moodUk: 'Глава 6 · Наближення',
  },
  {
    id: 'turquoise_heart_luminous',
    file: 'The Turquoise Heart - The Heart - Luminous Relic of the Deep.ogg',
    thematicGroup: 'THE_TURQUOISE_HEART',
    intendedUsage: 'Opening/awakening the Turquoise Heart, one-shot culmination',
    chapterAvailability: [6],
    priority: 2,
    loopEnabled: false,
    transitionProfile: 'story_swell',
    fallbackTrack: 'turquoise_heart',
    titleEn: 'Luminous Relic of the Deep',
    moodEn: 'The Turquoise Heart · Awakening',
    titleRu: 'Сияющая реликвия глубин',
    moodRu: 'Бирюзовое сердце · Пробуждение',
    titleUk: 'Сяюча реліквія глибин',
    moodUk: 'Бірюзове серце · Пробудження',
  },

  // F. THE RETURN
  {
    id: 'return_sirens_lullaby',
    file: "The Return - Siren's Lullaby.ogg",
    thematicGroup: 'THE_RETURN',
    intendedUsage: 'Chapters 7–10 ascent toward light and restored hope',
    chapterAvailability: [7, 8, 9, 10],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'silent_reef_alt',
    titleEn: "Siren's Lullaby",
    moodEn: 'The Return · Journey to Light',
    titleRu: 'Колыбельная сирены',
    moodRu: 'Возвращение · Путь к свету',
    titleUk: 'Колискова сирени',
    moodUk: 'Повернення · Шлях до світла',
  },
  {
    id: 'return_reunion',
    file: "The Return - Siren's Lullaby - Deep Sea Reunion.ogg",
    thematicGroup: 'THE_RETURN',
    intendedUsage: 'Hatchling birth in Chapter 10 and mother–child reunion moments',
    chapterAvailability: [10, 11],
    priority: 2,
    loopEnabled: false,
    transitionProfile: 'story_swell',
    fallbackTrack: 'return_sirens_lullaby',
    titleEn: 'Deep Sea Reunion',
    moodEn: 'The Return · Hatchling Born',
    titleRu: 'Глубинное воссоединение',
    moodRu: 'Возвращение · Рождение малька',
    titleUk: 'Глибинне возз’єднання',
    moodUk: 'Повернення · Народження малька',
  },

  // G. THE FROZEN OCEAN
  {
    id: 'frozen_beneath_sheets',
    file: 'The Frozen Ocean - Beneath Frozen Sheets.ogg',
    thematicGroup: 'THE_FROZEN_OCEAN',
    intendedUsage: 'Polar waters exploration in Chapters 11, 13, 14',
    chapterAvailability: [11, 13, 14],
    priority: 6,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'return_sirens_lullaby',
    titleEn: 'Beneath Frozen Sheets',
    moodEn: 'The Frozen Ocean · Polar Drift',
    titleRu: 'Под ледяными полями',
    moodRu: 'Ледяной океан · Полярные воды',
    titleUk: 'Під крижаними полями',
    moodUk: 'Крижаний океан · Полярні води',
  },
  {
    id: 'frozen_deep_ice_cap',
    file: 'The Frozen Ocean - Beneath Frozen Sheets - Deep Under the Ice Cap.ogg',
    thematicGroup: 'THE_FROZEN_OCEAN',
    intendedUsage: 'Sub-ice spaces, deep polar rift, Ice Leviathan encounters (Ch12)',
    chapterAvailability: [12],
    priority: 5,
    loopEnabled: true,
    transitionProfile: 'exploration',
    fallbackTrack: 'frozen_beneath_sheets',
    titleEn: 'Deep Under the Ice Cap',
    moodEn: 'The Frozen Ocean · Ice Leviathan',
    titleRu: 'Глубоко под ледяной шапкой',
    moodRu: 'Ледяной океан · Ледяной Левиафан',
    titleUk: 'Глибоко під крижаною шапкою',
    moodUk: 'Крижаний океан · Крижаний Левіафан',
  },

  // H. THE HUNTER BELOW
  {
    id: 'hunter_krakens_intel',
    file: "The Hunter Below - The Kraken's Intelligence.ogg",
    thematicGroup: 'THE_HUNTER_BELOW',
    intendedUsage: 'Active Rocket Squid pursuit and tense encounters',
    chapterAvailability: [1, 2, 3, 4, 7, 8, 10, 11, 13, 14],
    priority: 4,
    loopEnabled: true,
    transitionProfile: 'danger',
    fallbackTrack: 'abyss_dunkelheit',
    titleEn: "The Kraken's Intelligence",
    moodEn: 'The Hunter Below · Pursuit',
    titleRu: 'Разум охотника',
    moodRu: 'Охотник снизу · Преследование',
    titleUk: 'Розум мисливця',
    moodUk: 'Мисливець знизу · Переслідування',
  },
  {
    id: 'hunter_ancient_cephalopod',
    file: "The Hunter Below - The Kraken's Intelligence - Ancient Cephalopod.ogg",
    thematicGroup: 'THE_HUNTER_BELOW',
    intendedUsage: 'Special/culminating predator encounters (Ch5, 6, 9, 15)',
    chapterAvailability: [5, 6, 9, 15],
    priority: 4,
    loopEnabled: true,
    transitionProfile: 'danger',
    fallbackTrack: 'hunter_krakens_intel',
    titleEn: 'Ancient Cephalopod',
    moodEn: 'The Hunter Below · Climax Hunt',
    titleRu: 'Древний головоногий',
    moodRu: 'Охотник снизу · Особая встреча',
    titleUk: 'Давній головоногий',
    moodUk: 'Мисливець знизу · Особлива зустріч',
  },

  // I. SONG OF THE ONE OCEAN
  {
    id: 'song_one_ocean_prep',
    file: 'Song of the One Ocean - Lullaby of the Abyss.ogg',
    thematicGroup: 'SONG_OF_THE_ONE_OCEAN',
    intendedUsage: 'Preparing for harmony ending at the Temple Altar (Ch15)',
    chapterAvailability: [15],
    priority: 5,
    loopEnabled: true,
    transitionProfile: 'story_swell',
    fallbackTrack: 'abyss_leeren',
    titleEn: 'Lullaby of the Abyss',
    moodEn: 'One Ocean · Before Reconciliation',
    titleRu: 'Колыбельная бездны',
    moodRu: 'Единый океан · Порог согласия',
    titleUk: 'Колискова безодні',
    moodUk: 'Єдиний океан · Поріг згоди',
  },
  {
    id: 'song_reconciliation',
    file: 'Song of the One Ocean - Lullaby of the Abyss - Song of the Deep Reconciliation.ogg',
    thematicGroup: 'SONG_OF_THE_ONE_OCEAN',
    intendedUsage: 'Climax, ending "Song of the One Ocean", and its playable epilogue',
    chapterAvailability: [15],
    priority: 1,
    loopEnabled: true,
    transitionProfile: 'finale',
    fallbackTrack: 'song_one_ocean_prep',
    titleEn: 'Song of the Deep Reconciliation',
    moodEn: 'Ending · Song of the One Ocean',
    titleRu: 'Песнь глубинного примирения',
    moodRu: 'Финал · Песнь Единого Океана',
    titleUk: 'Пісня глибинного примирення',
    moodUk: 'Фінал · Пісня Єдиного Океану',
  },

  // J. THE ETERNAL LIGHTHOUSE
  {
    id: 'eternal_for_sacrifice',
    file: 'The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby For A Sacrifice.ogg',
    thematicGroup: 'THE_ETERNAL_LIGHTHOUSE',
    intendedUsage: 'Preparing for alternative sacrifice ending (Ch14 beacon lit / reflection)',
    chapterAvailability: [14, 15],
    priority: 5,
    loopEnabled: true,
    transitionProfile: 'story_swell',
    fallbackTrack: 'frozen_beneath_sheets',
    titleEn: 'Lullaby For A Sacrifice',
    moodEn: 'Eternal Lighthouse · Before the Vow',
    titleRu: 'Колыбельная для жертвы',
    moodRu: 'Вечный Маяк · Перед клятвой',
    titleUk: 'Колискова для жертви',
    moodUk: 'Вічний Маяк · Перед клятвою',
  },
  {
    id: 'eternal_living_sacrifice',
    file: 'The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby of the Living Sacrifice.ogg',
    thematicGroup: 'THE_ETERNAL_LIGHTHOUSE',
    intendedUsage: 'Climax, ending "Vow of the Eternal Lighthouse", and its playable epilogue',
    chapterAvailability: [15],
    priority: 1,
    loopEnabled: true,
    transitionProfile: 'finale',
    fallbackTrack: 'eternal_for_sacrifice',
    titleEn: 'Lullaby of the Living Sacrifice',
    moodEn: 'Ending · Eternal Lighthouse',
    titleRu: 'Колыбельная живой жертвы',
    moodRu: 'Финал · Клятва Вечного Маяка',
    titleUk: 'Колискова живої жертви',
    moodUk: 'Фінал · Клятва Вічного Маяка',
  },
];

const TRACK_BY_ID = new Map<MusicTrackId, MusicTrackMeta>();
const TRACK_INDEX_BY_ID = new Map<MusicTrackId, number>();
for (let i = 0; i < MUSIC_TRACKS.length; i++) {
  const tr = MUSIC_TRACKS[i];
  TRACK_BY_ID.set(tr.id, tr);
  TRACK_INDEX_BY_ID.set(tr.id, i);
}

export function getMusicTrackById(id: MusicTrackId): MusicTrackMeta {
  return TRACK_BY_ID.get(id) ?? MUSIC_TRACKS[0];
}

export function getMusicTrackIndexById(id: MusicTrackId): number {
  return TRACK_INDEX_BY_ID.get(id) ?? 0;
}

export function resolveMusicTrackUrlById(id: MusicTrackId): string {
  return getTrackUrl(getMusicTrackById(id).file);
}

export function getTrackUrl(file: string): string {
  return `/music/${encodeURIComponent(file)}`;
}

export function clampTrackIndex(
  index: number,
  total: number = MUSIC_TRACKS.length,
): number {
  if (total <= 0 || !Number.isFinite(index)) return 0;
  const mod = Math.trunc(index) % total;
  return mod < 0 ? mod + total : mod;
}

export function stepCarouselIndex(
  currentIndex: number,
  delta: number,
  total: number = MUSIC_TRACKS.length,
): number {
  return clampTrackIndex(currentIndex + delta, total);
}

export function buildShuffledTrackOrder(
  total: number = MUSIC_TRACKS.length,
  avoidFirstIndex?: number,
  rng: () => number = Math.random,
): number[] {
  const count = Math.max(0, Math.trunc(total));
  if (count === 0) return [];
  const order: number[] = new Array(count);
  for (let i = 0; i < count; i++) {
    order[i] = i;
  }
  for (let i = count - 1; i > 0; i--) {
    const r = Math.min(i, Math.max(0, Math.floor(rng() * (i + 1))));
    const tmp = order[i];
    order[i] = order[r];
    order[r] = tmp;
  }
  if (
    count > 1 &&
    avoidFirstIndex !== undefined &&
    order[0] === avoidFirstIndex
  ) {
    const swapIdx = 1 + Math.min(count - 2, Math.max(0, Math.floor(rng() * (count - 1))));
    const tmp = order[0];
    order[0] = order[swapIdx];
    order[swapIdx] = tmp;
  }
  return order;
}

export interface ShuffledStepResult {
  order: number[];
  cursor: number;
  trackIndex: number;
}

export function stepShuffledCursor(
  order: readonly number[],
  cursor: number,
  delta: number,
  rng: () => number = Math.random,
): ShuffledStepResult {
  const total = order.length;
  if (total === 0) {
    return { order: [], cursor: 0, trackIndex: 0 };
  }
  const safeCursor = clampTrackIndex(cursor, total);
  const currentTrack = clampTrackIndex(order[safeCursor], total);
  const nextRaw = safeCursor + Math.trunc(delta);
  if (nextRaw >= 0 && nextRaw < total) {
    return {
      order: order as number[],
      cursor: nextRaw,
      trackIndex: clampTrackIndex(order[nextRaw], total),
    };
  }
  if (nextRaw >= total) {
    const freshOrder = buildShuffledTrackOrder(total, currentTrack, rng);
    return {
      order: freshOrder,
      cursor: 0,
      trackIndex: freshOrder[0] ?? 0,
    };
  }
  const wrappedCursor = clampTrackIndex(nextRaw, total);
  return {
    order: order as number[],
    cursor: wrappedCursor,
    trackIndex: clampTrackIndex(order[wrappedCursor], total),
  };
}

export function computeEffectiveMusicVolume(
  settingVolume: number,
  muted: boolean,
  ducked: boolean,
): number {
  if (muted) return 0;
  const clamped = Number.isFinite(settingVolume)
    ? Math.max(0, Math.min(1, settingVolume))
    : SUBDUED_DEFAULT_MUSIC_VOLUME;
  const duckFactor = ducked ? 0.55 : 1;
  return Math.max(0, Math.min(1, clamped * MUSIC_OUTPUT_GAIN_SCALE * duckFactor));
}

export function getLocalizedTrackText(
  track: MusicTrackMeta,
  language: string,
): { title: string; mood: string } {
  const lang: LanguageId = resolveLanguageId(language);
  if (lang === 'ru') {
    return { title: track.titleRu, mood: track.moodRu };
  }
  if (lang === 'uk') {
    return { title: track.titleUk, mood: track.moodUk };
  }
  return { title: track.titleEn, mood: track.moodEn };
}
