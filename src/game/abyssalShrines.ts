import type { ChapterId } from './campaign';
import type { LanguageId } from './i18n';

export interface AbyssalShrine {
  id: string;
  chapter: ChapterId;
  x: number;
  yOffset: number;
  z: number;
  tintHex: string;
  nameEn: string;
  nameRu: string;
  verseEn: string;
  verseRu: string;
}

const SHRINES_STORAGE_KEY = 'abyssal_lullaby_shrines_v1';

/**
 * Outer canyon resonance shrines placed in navigable lateral coves (|x| ~ 15.2..17.6)
 * so exploring beyond the main patrol corridor rewards players with lore whispers, O2 & pearls
 * without altering the core 10-chapter storyline or pearl mastery thresholds.
 */
export const CHAPTER_ABYSSAL_SHRINES: Record<ChapterId, AbyssalShrine> = {
  1: {
    id: 'shrine_ch1_shallow_choir',
    chapter: 1,
    x: -15.6,
    yOffset: 1.5,
    z: -31,
    tintHex: '#48f7e6',
    nameEn: 'Choir Alcove of the First Tide',
    nameRu: 'Грот Хора Первого Прилива',
    verseEn: 'Long before nets fell, reef mothers tuned their lullabies against this basalt arch.',
    verseRu: 'Задолго до сетей траулеров матери рифа настраивали колыбельные под этой базальтовой аркой.',
  },
  2: {
    id: 'shrine_ch2_brass_bell',
    chapter: 2,
    x: 16.0,
    yOffset: 1.8,
    z: -42,
    tintHex: '#ffd175',
    nameEn: 'Sunken Liner Mariner Bell',
    nameRu: 'Затонувший Судовой Колокол',
    verseEn: 'Even steel hulls learn to hum in whale cadence once coral reclaims their rivets.',
    verseRu: 'Даже стальная обшивка учится петь в такт китам, когда кораллы оплетают её заклёпки.',
  },
  3: {
    id: 'shrine_ch3_kelp_loom',
    chapter: 3,
    x: -16.4,
    yOffset: 1.7,
    z: -48,
    tintHex: '#5cf0b6',
    nameEn: 'Spore-Loom Sanctuary',
    nameRu: 'Святилище Спорового Стана',
    verseEn: 'Giant fronds braid faint starlight down into sunless terraces for lost fry.',
    verseRu: 'Гигантские вайи сплетают крохи звёздного света для заблудившихся мальков на тёмных террасах.',
  },
  4: {
    id: 'shrine_ch4_leviathan_heartstone',
    chapter: 4,
    x: 16.6,
    yOffset: 1.8,
    z: -39,
    tintHex: '#7ad8ff',
    nameEn: 'Rib-Vault Resonance Stone',
    nameRu: 'Резонансный Камень Рёберного Свода',
    verseEn: 'A leviathan vertebra hollow still holds the echo of migrations three centuries old.',
    verseRu: 'В полости позвонка левиафана до сих пор звучит эхо переходов трёхвековой давности.',
  },
  5: {
    id: 'shrine_ch5_ember_chalice',
    chapter: 5,
    x: -16.8,
    yOffset: 1.9,
    z: -54,
    tintHex: '#ff9e59',
    nameEn: 'Basalt Ember Chalice',
    nameRu: 'Базальтовая Чаша Искр',
    verseEn: 'Earthfire warms hidden pockets along the canyon wall where angler queens guard quiet nests.',
    verseRu: 'Жар глубин согревает укромные ниши у стен каньона, где удильщицы стерегут тихие гнёзда.',
  },
  6: {
    id: 'shrine_ch6_abyssal_crown',
    chapter: 6,
    x: 16.2,
    yOffset: 2.0,
    z: -46,
    tintHex: '#59fff0',
    nameEn: 'Hadal Crown Stele',
    nameRu: 'Стела Хадального Венца',
    verseEn: 'Here the abyss remembers the first turquoise egg that refused to go out.',
    verseRu: 'Здесь бездна помнит самую первую бирюзовую икринку, отказавшуюся гаснуть во тьме.',
  },
  7: {
    id: 'shrine_ch7_thermal_chime',
    chapter: 7,
    x: -15.8,
    yOffset: 1.9,
    z: -41,
    tintHex: '#84ffe0',
    nameEn: 'Updraft Thermal Chime',
    nameRu: 'Термальный Звон Восхождения',
    verseEn: 'Warm plumes sing sharpest where young whales test their lungs before rising home.',
    verseRu: 'Тёплые струи звенят яснее всего там, где китята набирают силу перед дорогой домой.',
  },
  8: {
    id: 'shrine_ch8_boris_beacon',
    chapter: 8,
    x: 16.4,
    yOffset: 1.7,
    z: -50,
    tintHex: '#8df5c8',
    nameEn: 'Watchman Kelp Lantern',
    nameRu: 'Фонарь Дозорного в Водорослях',
    verseEn: 'Boris hung spare amber vials on outer ledges so weary swimmers could catch their breath.',
    verseRu: 'Борис развесил запасные янтарные склянки по боковым уступам для уставших пловцов.',
  },
  9: {
    id: 'shrine_ch9_bulkhead_sigil',
    chapter: 9,
    x: -16.0,
    yOffset: 1.8,
    z: -36,
    tintHex: '#7be3ff',
    nameEn: 'Hull-Breach Listening Post',
    nameRu: 'Слуховой Пост Переборки',
    verseEn: 'Parrotfish scouts tap secret rhythms on outer rivets to confuse trawler sonar.',
    verseRu: 'Рыбы-попугаи выстукивают тайный ритм по внешним заклёпкам, сбивая сонар траулеров.',
  },
  10: {
    id: 'shrine_ch10_dawn_prism',
    chapter: 10,
    x: 15.5,
    yOffset: 1.6,
    z: -44,
    tintHex: '#fff08a',
    nameEn: 'Sunbreak Dawn Prism',
    nameRu: 'Призма Рассветного Прибоя',
    verseEn: 'At the edge of the home shelf, noon caustics bend like a cradle welcoming hatchlings back.',
    verseRu: 'На краю родного шельфа полуденные блики сплетаются в колыбель, встречающую малька дома.',
  },
  11: {
    id: 'shrine_ch11_glacial_bell',
    chapter: 11,
    x: -16.0,
    yOffset: 1.7,
    z: -46,
    tintHex: '#8cecff',
    nameEn: 'Glacial Frost Chime',
    nameRu: 'Ледяной Звон Шельфа',
    verseEn: 'Air pockets frozen beneath sea-ice ring like crystal bowls whenever a reef mother sings.',
    verseRu: 'Пузырьки воздуха под паковым льдом звенят хрустальными чашами в ответ на песню мамы.',
  },
  12: {
    id: 'shrine_ch12_rift_crystal',
    chapter: 12,
    x: 16.5,
    yOffset: 1.9,
    z: -52,
    tintHex: '#6bdcff',
    nameEn: 'Subglacial Choir Pillar',
    nameRu: 'Подлёдная Стела Стаи',
    verseEn: 'Blind ice leviathans steer clear of whales who hum in slow, steady thirds.',
    verseRu: 'Слепые ледяные левиафаны обходят китов, поющих ровной, терпеливой терцией.',
  },
  13: {
    id: 'shrine_ch13_tide_bell',
    chapter: 13,
    x: -15.8,
    yOffset: 1.8,
    z: -42,
    tintHex: '#63ffe0',
    nameEn: 'Tide School Tuning Fork',
    nameRu: 'Камертон Школы Прилива',
    verseEn: 'Every hatchling learns silence in kelp before learning the duet that opens ancient gates.',
    verseRu: 'Каждый малёк сперва учится тишине в водорослях, а затем — дуэту у древних врат.',
  },
  14: {
    id: 'shrine_ch14_lighthouse_flame',
    chapter: 14,
    x: 16.2,
    yOffset: 1.9,
    z: -49,
    tintHex: '#ffd77a',
    nameEn: 'Whale-Bone Hearth Lamp',
    nameRu: 'Светильник Китового Маяка',
    verseEn: 'Ribs of forgotten leviathans cup a golden ember so deep currents never lose their shore.',
    verseRu: 'Рёбра древних левиафанов хранят золотой огонёк, чтобы стаи не сбивались с пути домой.',
  },
  15: {
    id: 'shrine_ch15_temple_chord',
    chapter: 15,
    x: -16.4,
    yOffset: 2.0,
    z: -44,
    tintHex: '#7efcf0',
    nameEn: 'First Song Tuning Stone',
    nameRu: 'Камень Первой Песни Храма',
    verseEn: 'Two voices — reef and abyss — once braided this sanctuary from living pearl and tide.',
    verseRu: 'Два голоса — рифа и бездны — сплели этот храм из живого перламутра и прилива.',
  },
};

export function getAbyssalShrineText(
  shrine: AbyssalShrine,
  lang: LanguageId | string,
): { name: string; verse: string } {
  const isRuFamily = lang === 'ru' || lang === 'uk';
  return {
    name: isRuFamily ? shrine.nameRu : shrine.nameEn,
    verse: isRuFamily ? shrine.verseRu : shrine.verseEn,
  };
}

const VALID_SHRINE_IDS = new Set<string>(
  Object.values(CHAPTER_ABYSSAL_SHRINES).map((s) => s.id),
);

export function loadAwakenedShrineIds(storage?: Storage): string[] {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return [];
    const raw = store.getItem(SHRINES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const unique: string[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const id = parsed[i];
      if (typeof id === 'string' && VALID_SHRINE_IDS.has(id) && !seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

export function countAwakenedShrines(ids: Iterable<string>): number {
  let count = 0;
  if (ids instanceof Set) {
    for (const id of ids) {
      if (VALID_SHRINE_IDS.has(id)) {
        count++;
      }
    }
    return count;
  }
  const seen = new Set<string>();
  for (const id of ids) {
    if (VALID_SHRINE_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      count++;
    }
  }
  return count;
}

export function saveAwakenedShrineIds(ids: Iterable<string>, storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return;
    store.setItem(SHRINES_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota / private-browsing blocks
  }
}

export function clearAwakenedShrines(storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    store?.removeItem(SHRINES_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function isPointNearShrine(
  pos: { x: number; y: number; z: number },
  shrineWorldPos: { x: number; y: number; z: number },
  maxRadius: number,
): boolean {
  if (!Number.isFinite(maxRadius) || maxRadius < 0) return false;
  const dx = pos.x - shrineWorldPos.x;
  const dy = pos.y - shrineWorldPos.y;
  const dz = pos.z - shrineWorldPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  return Number.isFinite(distSq) && distSq <= maxRadius * maxRadius;
}

export interface ShrineCompassCue {
  distance: number;
  strength01: number;
  side: 'left' | 'right' | 'center';
}

/**
 * Computes zero-throw acoustic sonar proximity (0..1) and lateral side hint toward an unawakened shrine.
 */
export function getShrineCompassCue(
  playerPos: { x: number; y: number; z: number },
  shrineWorldPos: { x: number; y: number; z: number },
  detectRange = 28,
  out?: ShrineCompassCue,
): ShrineCompassCue {
  const dx = shrineWorldPos.x - playerPos.x;
  const dy = shrineWorldPos.y - playerPos.y;
  const dz = shrineWorldPos.z - playerPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(dist) || !Number.isFinite(detectRange) || detectRange <= 0) {
    if (out) {
      out.distance = Infinity;
      out.strength01 = 0;
      out.side = 'center';
      return out;
    }
    return { distance: Infinity, strength01: 0, side: 'center' };
  }
  const strength01 = Math.max(0, Math.min(1, 1 - dist / detectRange));
  const side: 'left' | 'right' | 'center' =
    dx < -2.0 ? 'left' : dx > 2.0 ? 'right' : 'center';
  if (out) {
    out.distance = dist;
    out.strength01 = strength01;
    out.side = side;
    return out;
  }
  return { distance: dist, strength01, side };
}
