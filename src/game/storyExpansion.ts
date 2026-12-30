export type AllyQuestId =
  | 'mildred_archive'
  | 'pafnutiy_lullaby'
  | 'hermit_resonator'
  | 'glafira_grotto'
  | 'boris_battery'
  | 'queen_pact'
  | 'whale_current';

export type EndingId = 'harmony' | 'beacon';

export interface AllyQuestMeta {
  id: AllyQuestId;
  chapterHint: number;
  npcId: string;
  ruTitle: string;
  enTitle: string;
  ruDesc: string;
  enDesc: string;
  ruPerk: string;
  enPerk: string;
}

export const ALLY_QUEST_LIST: ReadonlyArray<AllyQuestMeta> = [
  {
    id: 'mildred_archive',
    chapterHint: 1,
    npcId: 'mildred',
    ruTitle: 'Колыбельная Бабушки Милдред',
    enTitle: "Grandma Mildred's Lullaby",
    ruDesc: 'Откликнитесь Песней Зова рядом с Милдред или на Тихом Рифе.',
    enDesc: 'Sing a Resonance Call near Mildred at Calm Reef or Homeward Reef.',
    ruPerk: '+20% дальность притяжения жемчужин',
    enPerk: '+20% pearl collection pickup reach',
  },
  {
    id: 'pafnutiy_lullaby',
    chapterHint: 2,
    npcId: 'pafnutiy',
    ruTitle: 'Тихий вальс с Пафнутием',
    enTitle: 'Calm Waltz with Pafnutiy',
    ruDesc: 'Спойте Зов возле Пафнутия, не разбудив его колючки.',
    enDesc: 'Hum a Call near Pafnutiy without startling his spines.',
    ruPerk: '+25% порог спокойствия Пафнутия',
    enPerk: '+25% Pafnutiy noise calm tolerance',
  },
  {
    id: 'hermit_resonator',
    chapterHint: 3,
    npcId: 'hermit_crabs',
    ruTitle: 'Резонатор Братства Раков',
    enTitle: 'Hermit Crabs Resonator Shell',
    ruDesc: 'Помогите крабам расчистить завал и спойте у их раковины.',
    enDesc: 'Help the Hermit Crabs clear the rubble and chime near their shell.',
    ruPerk: '+35% радиус волны Зова и эха',
    enPerk: '+35% Call wave and echo radius',
  },
  {
    id: 'glafira_grotto',
    chapterHint: 3,
    npcId: 'glafira',
    ruTitle: 'Карта тайных гротов Глафиры',
    enTitle: "Glafira's Secret Grotto Map",
    ruDesc: 'Поприветствуйте черепаху Глафиру Песней Зова в лесу ламинарий.',
    enDesc: 'Greet Glafira the Loggerhead with a Call in the kelp forest.',
    ruPerk: '+25% скорости восстановления O₂ в укрытии',
    enPerk: '+25% faster O₂ shelter recovery',
  },
  {
    id: 'boris_battery',
    chapterHint: 8,
    npcId: 'boris',
    ruTitle: 'Запасная гидробатарея Бориса',
    enTitle: "Boris's Spare Hydro-Battery",
    ruDesc: 'Помогите осьминогу Борису с фонарём или батискафом.',
    enDesc: 'Aid Octopus Boris with his reef shortcut or sunken bathyscaphe.',
    ruPerk: '-15% перезарядка Рывка [Shift]',
    enPerk: '-15% Dash [Shift] cooldown',
  },
  {
    id: 'queen_pact',
    chapterHint: 5,
    npcId: 'queen_angler',
    ruTitle: 'Договор Королевы Удильщиков',
    enTitle: "Queen Anglerfish's Deep Pact",
    ruDesc: 'Примите сопровождение Королевы бездны среди чёрных курильщиков.',
    enDesc: "Earn the Abyssal Queen's escort pact among the black smokers.",
    ruPerk: '-12% радиус обнаружения хищниками',
    enPerk: '-12% predator detection radius',
  },
  {
    id: 'whale_current',
    chapterHint: 7,
    npcId: 'young_whale',
    ruTitle: 'Струя китовой стаи',
    enTitle: "Young Whale's Pod Slipstream",
    ruDesc: 'Освободите китёнка или отзовитесь ему среди ледяной расщелины.',
    enDesc: 'Free the Young Whale or answer his song in the Subglacial Rift.',
    ruPerk: '+12% скорость в потоках течений',
    enPerk: '+12% slipstream current speed boost',
  },
];

export interface StoryExpansionBoons {
  completedCount: number;
  callRadiusMult: number;
  dashCooldownMult: number;
  predatorDetectMult: number;
  pafnutiyCalmMult: number;
  slipstreamBoostMult: number;
  pearlPickupMult: number;
  shelterRegenMult: number;
}

const VALID_ALLY_QUEST_IDS = new Set<string>();
const ALLY_QUEST_BY_ID: Partial<Record<AllyQuestId, AllyQuestMeta>> = {};
for (let i = 0; i < ALLY_QUEST_LIST.length; i++) {
  const meta = ALLY_QUEST_LIST[i];
  VALID_ALLY_QUEST_IDS.add(meta.id);
  ALLY_QUEST_BY_ID[meta.id] = meta;
}

export function findAllyQuestMeta(id: AllyQuestId): AllyQuestMeta | undefined {
  return ALLY_QUEST_BY_ID[id];
}

export function normalizeAllyQuests(
  raw: ReadonlyArray<string> | null | undefined,
): AllyQuestId[] {
  if (!Array.isArray(raw)) return [];
  const out: AllyQuestId[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const id = typeof raw[i] === 'string' ? raw[i].trim() : '';
    if (VALID_ALLY_QUEST_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id as AllyQuestId);
    }
  }
  return out;
}

const ALLY_BIT_MILDRED = 1 << 0;
const ALLY_BIT_PAFNUTIY = 1 << 1;
const ALLY_BIT_HERMIT = 1 << 2;
const ALLY_BIT_GLAFIRA = 1 << 3;
const ALLY_BIT_BORIS = 1 << 4;
const ALLY_BIT_QUEEN = 1 << 5;
const ALLY_BIT_WHALE = 1 << 6;

export function computeStoryExpansionBoons(
  completedRaw: ReadonlyArray<string> | null | undefined,
  out?: StoryExpansionBoons,
): StoryExpansionBoons {
  let mask = 0;
  let completedCount = 0;
  if (Array.isArray(completedRaw)) {
    for (let i = 0; i < completedRaw.length; i++) {
      const raw = completedRaw[i];
      if (typeof raw !== 'string') continue;
      const id = raw.trim();
      let bit = 0;
      if (id === 'mildred_archive') bit = ALLY_BIT_MILDRED;
      else if (id === 'pafnutiy_lullaby') bit = ALLY_BIT_PAFNUTIY;
      else if (id === 'hermit_resonator') bit = ALLY_BIT_HERMIT;
      else if (id === 'glafira_grotto') bit = ALLY_BIT_GLAFIRA;
      else if (id === 'boris_battery') bit = ALLY_BIT_BORIS;
      else if (id === 'queen_pact') bit = ALLY_BIT_QUEEN;
      else if (id === 'whale_current') bit = ALLY_BIT_WHALE;
      if (bit !== 0 && (mask & bit) === 0) {
        mask |= bit;
        completedCount++;
      }
    }
  }

  const res = out ?? {
    completedCount: 0,
    callRadiusMult: 1,
    dashCooldownMult: 1,
    predatorDetectMult: 1,
    pafnutiyCalmMult: 1,
    slipstreamBoostMult: 1,
    pearlPickupMult: 1,
    shelterRegenMult: 1,
  };
  res.completedCount = completedCount;
  res.pearlPickupMult = (mask & ALLY_BIT_MILDRED) !== 0 ? 1.2 : 1.0;
  res.pafnutiyCalmMult = (mask & ALLY_BIT_PAFNUTIY) !== 0 ? 1.25 : 1.0;
  res.callRadiusMult = (mask & ALLY_BIT_HERMIT) !== 0 ? 1.35 : 1.0;
  res.shelterRegenMult = (mask & ALLY_BIT_GLAFIRA) !== 0 ? 1.25 : 1.0;
  res.dashCooldownMult = (mask & ALLY_BIT_BORIS) !== 0 ? 0.85 : 1.0;
  res.predatorDetectMult = (mask & ALLY_BIT_QUEEN) !== 0 ? 0.88 : 1.0;
  res.slipstreamBoostMult = (mask & ALLY_BIT_WHALE) !== 0 ? 1.12 : 1.0;
  return res;
}

export const TIDE_SCHOOL_TOTAL_LESSONS = 3;

export function evaluateTideSchoolGrade(
  lessonsCompleted: number,
  hitsTaken: number,
): 'S' | 'A' | 'B' {
  const safeLessons = Number.isFinite(lessonsCompleted)
    ? Math.max(0, Math.min(TIDE_SCHOOL_TOTAL_LESSONS, Math.floor(lessonsCompleted)))
    : 0;
  const safeHits = Number.isFinite(hitsTaken) ? Math.max(0, Math.floor(hitsTaken)) : 0;
  if (safeLessons >= TIDE_SCHOOL_TOTAL_LESSONS && safeHits === 0) return 'S';
  if (safeLessons >= 2 && safeHits <= 1) return 'A';
  return 'B';
}

export function isSecretTempleUnlockedValues(
  awakenedShrinesCount: number,
  collectedRelicsCount: number,
  highestChapter: number,
  unlockedExplicit?: boolean,
): boolean {
  if (unlockedExplicit) return true;
  if (highestChapter >= 15) return true;
  if (awakenedShrinesCount >= 3) return true;
  if (collectedRelicsCount >= 4) return true;
  return false;
}

export function isSecretTempleUnlocked(params: {
  awakenedShrinesCount: number;
  collectedRelicsCount: number;
  highestChapter: number;
  unlockedExplicit?: boolean;
}): boolean {
  return isSecretTempleUnlockedValues(
    params.awakenedShrinesCount,
    params.collectedRelicsCount,
    params.highestChapter,
    params.unlockedExplicit,
  );
}

export interface EndingInfo {
  id: EndingId;
  ruTitle: string;
  enTitle: string;
  ruSubtitle: string;
  enSubtitle: string;
  ruDesc: string;
  enDesc: string;
}

export const DUAL_ENDINGS: Record<EndingId, EndingInfo> = {
  harmony: {
    id: 'harmony',
    ruTitle: 'Песнь Единого Океана',
    enTitle: 'Song of One Ocean',
    ruSubtitle: 'Союз рифа, бездны и древних струн',
    enSubtitle: 'Union of reef, abyss, and ancient strings',
    ruDesc:
      'Вы разделили мелодию Храма между Тихим Рифом и Бездной. Спрут-Ракета сменил ярость на бирюзовый покой и стал стражем общих вод.',
    enDesc:
      'You shared the Temple melody between Calm Reef and the Abyss. The Rocket Squid traded fury for serene turquoise stillness as guardian of shared waters.',
  },
  beacon: {
    id: 'beacon',
    ruTitle: 'Клятва Вечного Маяка',
    enTitle: 'Oath of the Eternal Beacon',
    ruSubtitle: 'Свет через льды, глубины и приливы',
    enSubtitle: 'Lantern across ice, trenches, and tides',
    ruDesc:
      'Вы зажгли Костяной Маяк живым сердцем Храма. Малёк получил голос Хранителя Глубин, а его песнь ведёт домой каждую заблудившуюся стаю.',
    enDesc:
      'You kindled the Bone Lighthouse with the living Heart of the Temple. Your hatchling takes up the voice of Keeper of the Deep, guiding every lost shoal home.',
  },
};

export function getAllyQuestText(meta: AllyQuestMeta, lang: string) {
  const isRu = lang === 'ru' || lang === 'uk' || lang === 'be';
  return {
    title: isRu ? meta.ruTitle : meta.enTitle,
    desc: isRu ? meta.ruDesc : meta.enDesc,
    perk: isRu ? meta.ruPerk : meta.enPerk,
  };
}

export function getEndingInfoText(id: EndingId, lang: string) {
  const info = DUAL_ENDINGS[id];
  const isRu = lang === 'ru' || lang === 'uk' || lang === 'be';
  return {
    title: isRu ? info.ruTitle : info.enTitle,
    subtitle: isRu ? info.ruSubtitle : info.enSubtitle,
    desc: isRu ? info.ruDesc : info.enDesc,
  };
}
