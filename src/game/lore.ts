import { ChapterId } from './campaign';

export interface LoreRelicConfig {
  id: string;
  chapter: ChapterId;
  x: number;
  yOffset: number;
  z: number;
  tintHex: string;
  titleEn: string;
  titleRu: string;
  bodyEn: string;
  bodyRu: string;
}

export interface CodexEntryConfig {
  id: string;
  npcId?: string;
  unlockChapter?: ChapterId;
  iconKind:
    | 'jelly'
    | 'squid'
    | 'octopus'
    | 'puffer'
    | 'crab'
    | 'turtle'
    | 'angler'
    | 'whale'
    | 'parrot'
    | 'egg'
    | 'ice_leviathan'
    | 'hatchling'
    | 'lighthouse'
    | 'temple';
  titleEn: string;
  titleRu: string;
  subtitleEn: string;
  subtitleRu: string;
  bodyEn: string;
  bodyRu: string;
}

export const CHAPTER_LORE_RELICS: Record<ChapterId, LoreRelicConfig> = {
  1: {
    id: 'relic_ch1_compass',
    chapter: 1,
    x: -7.8,
    yOffset: 0.75,
    z: -42,
    tintHex: '#f5cf6e',
    titleEn: "Trawler's Brass Compass",
    titleRu: 'Латунный компас траулера',
    bodyEn:
      'Dropped decades before the singing currents shifted. Its needle still trembles toward the turquoise Heart below.',
    bodyRu:
      'Уронен с палубы задолго до сдвига течений. Его стрелка до сих пор дрожит, указывая вглубь, к Бирюзовому сердцу.',
  },
  2: {
    id: 'relic_ch2_bell',
    chapter: 2,
    x: 8.4,
    yOffset: 0.85,
    z: -48,
    tintHex: '#5ee8d8',
    titleEn: 'Gramophone Copper Horn',
    titleRu: 'Медный раструб граммофона',
    bodyEn:
      'Once played waltzes in the Singing Whale lounge. Whales still answer its hollow brass hum across the dark hull.',
    bodyRu:
      'Когда-то играл вальсы в салоне «Поющего кита». Киты до сих пор отвечают его гулкому медному эху в темноте трюмов.',
  },
  3: {
    id: 'relic_ch3_amber',
    chapter: 3,
    x: -8.8,
    yOffset: 0.9,
    z: -36,
    tintHex: '#63f2a8',
    titleEn: 'Whisper-Amber Conch',
    titleRu: 'Раковина шёпотного янтаря',
    bodyEn:
      'Giant kelp roots wrapped this spiral shell in golden resin. Hold it close and you hear ancient tides breathing.',
    bodyRu:
      'Корни гигантских водорослей заключили спиральную раковину в золотую смолу. В ней до сих пор слышно дыхание древних приливов.',
  },
  4: {
    id: 'relic_ch4_flute',
    chapter: 4,
    x: 8.6,
    yOffset: 0.9,
    z: -52,
    tintHex: '#89d4ff',
    titleEn: 'Carved Bone Whistle',
    titleRu: 'Резной костяной свисток',
    bodyEn:
      'Crafted by Critic Crabs from a splinter of leviathan rib. A single soft breath calms passing bone-currents.',
    bodyRu:
      'Вырезан крабами-критиками из осколка ребра левиафана. Один тихий выдох усмиряет встречные течения кладбища.',
  },
  5: {
    id: 'relic_ch5_geode',
    chapter: 5,
    x: -8.2,
    yOffset: 0.95,
    z: -38,
    tintHex: '#ff9c5e',
    titleEn: 'Magma-Crowned Geode',
    titleRu: 'Магмовая жеода бездны',
    bodyEn:
      'Born beside Black Smokers where boiling mineral water meets freezing dark. Inside glitters pure turquoise quartz.',
    bodyRu:
      'Рождена у Чёрных курильщиков на границе кипятка и ледяной тьмы. Внутри неё искрится чистый бирюзовый кварц.',
  },
  6: {
    id: 'relic_ch6_shell',
    chapter: 6,
    x: 7.4,
    yOffset: 0.95,
    z: -36,
    tintHex: '#52fff0',
    titleEn: 'First Mother Crown',
    titleRu: 'Венец Первой матери',
    bodyEn:
      'A nacreous cradle laid long ago around the Abyssal Heart. Generations of luminous fry hatched beneath its light.',
    bodyRu:
      'Перламутровая колыбель, сложенная у Бирюзового сердца века назад. Под её светом выросли поколения светлящихся мальков.',
  },
  7: {
    id: 'relic_ch7_shackle',
    chapter: 7,
    x: -7.5,
    yOffset: 0.9,
    z: -34,
    tintHex: '#7ad8ff',
    titleEn: 'Snapped Anchor Link',
    titleRu: 'Разорванное якорное звено',
    bodyEn:
      'Broken by a migrating pod defending their young. Proof that even abyssal iron yields to a whale song.',
    bodyRu:
      'Переломлено стаей китов, защищавшей детёнышей. Напоминание о том, что даже сталь бездны уступает песне свободы.',
  },
  8: {
    id: 'relic_ch8_nautilus',
    chapter: 8,
    x: 7.8,
    yOffset: 0.9,
    z: -48,
    tintHex: '#5effc7',
    titleEn: 'Star-Spore Ammonite',
    titleRu: 'Звёздный аммонит мятежа',
    bodyEn:
      'Swims in memory when touched by egg-resonance. Its chambers glow with spores that guide travelers upward.',
    bodyRu:
      'Отзывается на резонанс икринки мягким изумрудным сиянием. Споры в его камерах указывают путь сквозь чащу водорослей.',
  },
  9: {
    id: 'relic_ch9_locket',
    chapter: 9,
    x: -7.8,
    yOffset: 0.9,
    z: -36,
    tintHex: '#ffd27d',
    titleEn: "Captain's Log Locket",
    titleRu: 'Медальон судового журнала',
    bodyEn:
      'Bears a faded sketch of a turquoise reef fish leaping above silver waves. The liner crew called her the Reef Lantern.',
    bodyRu:
      'Хранит выцветший набросок бирюзовой рыбки над серебристой волной. Моряки лайнера звали её Фонариком рифа.',
  },
  10: {
    id: 'relic_ch10_pearl',
    chapter: 10,
    x: 7.4,
    yOffset: 0.85,
    z: -46,
    tintHex: '#fff0ad',
    titleEn: 'Dawn-Tide Conch',
    titleRu: 'Раковина рассветного прилива',
    bodyEn:
      'Warmed every morning by sunlit shallows of Quiet Reef. Its chime greets every hatchling returning from the deep.',
    bodyRu:
      'Согрета утренним солнцем Тихого рифа. Её тихий звон встречает каждого малька, вернувшегося с мамой из бездны.',
  },
  11: {
    id: 'relic_ch11_logbook',
    chapter: 11,
    x: -8.0,
    yOffset: 0.9,
    z: -38,
    tintHex: '#8eeeff',
    titleEn: "Boris's Ice-Bound Sextant",
    titleRu: 'Вмёрзший секстант Бориса',
    bodyEn:
      'Engraved with tidal charts beneath northern pack ice. Boris used it to track the sunken bathyscaphe before winter closed in.',
    bodyRu:
      'Испещрён картами течений подо льдами. Борис чертил по нему курс к затонувшему батискафу до наступления стужи.',
  },
  12: {
    id: 'relic_ch12_prism',
    chapter: 12,
    x: 8.2,
    yOffset: 0.95,
    z: -44,
    tintHex: '#73dcff',
    titleEn: 'Blind Leviathan Ear-Stone',
    titleRu: 'Слуховой камень левиафана',
    bodyEn:
      'A translucent otolith humming softly whenever fast swimmers stir the subglacial rift.',
    bodyRu:
      'Полупрозрачный отолит, который гулко отзывается на малейший всплеск в подлёдной расщелине.',
  },
  13: {
    id: 'relic_ch13_seal',
    chapter: 13,
    x: -7.8,
    yOffset: 0.9,
    z: -36,
    tintHex: '#63ffe0',
    titleEn: 'Twin-Voice Coral Medal',
    titleRu: 'Коралловый медальон Дуэта',
    bodyEn:
      'Awarded to Reef mothers who teach their hatchling both stealth in kelp and harmony at the Dual Gate.',
    bodyRu:
      'Вручается матерям рифа, обучившим малька скрытности в водорослях и песне у Двойных врат.',
  },
  14: {
    id: 'relic_ch14_lens',
    chapter: 14,
    x: 7.8,
    yOffset: 0.95,
    z: -45,
    tintHex: '#ffd782',
    titleEn: 'Whale-Bone Beacon Lens',
    titleRu: 'Линза Костяного Маяка',
    bodyEn:
      'Ground from amber whale-baleen and sea quartz. Focuses a single turquoise Call into an oceanic lantern.',
    bodyRu:
      'Выточена из янтарного уса и морского кварца. Превращает единый бирюзовый Зов в луч маяка.',
  },
  15: {
    id: 'relic_ch15_tuning_harp',
    chapter: 15,
    x: -7.6,
    yOffset: 1.0,
    z: -40,
    tintHex: '#5ef7ea',
    titleEn: 'Heart-Strings Lyre',
    titleRu: 'Лира Сердечных Струн',
    bodyEn:
      'Rested untouched inside the Sunken Temple of Song until a mother and hatchling sang its chord together.',
    bodyRu:
      'Покоилась нетронутой в Затонувшем Храме Песни, пока мама и малёк не спели её аккорд вдвоём.',
  },
};

export const LORE_RELIC_LIST: LoreRelicConfig[] = Object.values(CHAPTER_LORE_RELICS);

export const LORE_RELIC_BY_ID: ReadonlyMap<string, LoreRelicConfig> = new Map(
  LORE_RELIC_LIST.map((relic) => [relic.id, relic]),
);

export function findLoreRelicById(id: string): LoreRelicConfig | null {
  if (typeof id !== 'string') return null;
  const trimmed = id.trim();
  return trimmed.length > 0 ? (LORE_RELIC_BY_ID.get(trimmed) ?? null) : null;
}

export const CODEX_ENTRIES: CodexEntryConfig[] = [
  {
    id: 'codex_mildred',
    npcId: 'mildred',
    unlockChapter: 1,
    iconKind: 'jelly',
    titleEn: 'Grandma Jellyfish Mildred',
    titleRu: 'Медуза Милдред',
    subtitleEn: 'Quiet Reef · Guide',
    subtitleRu: 'Тихий риф · Наставница',
    bodyEn:
      'An elder moon jelly who remembers every tide since the liner sank. Gentle to reef travelers, though bumping her bell still gives a buoyant bounce.',
    bodyRu:
      'Старейшая лунная медуза рифа, помнящая все течения со дня крушения лайнера. Бережёт путников, хотя при столкновении упруго отталкивает.',
  },
  {
    id: 'codex_squid',
    unlockChapter: 1,
    iconKind: 'squid',
    titleEn: 'Vampire Rocket Squid',
    titleRu: 'Ракетный кальмар бездны',
    subtitleEn: 'Abyssal Stalker',
    subtitleRu: 'Глубинный хищник',
    bodyEn:
      'Hunts by movement and bright lures, telegraphing with a violet siphon flare before lunging. Duck into coral domes or trigger Ascent Stun [E] to slip clear.',
    bodyRu:
      'Охотится на движение и яркий свет, перед рывком вспыхивая фиолетовым сифоном. Прячьтесь в укрытиях или оглушайте Зовом [E] при подъёме.',
  },
  {
    id: 'codex_boris',
    npcId: 'boris',
    unlockChapter: 2,
    iconKind: 'octopus',
    titleEn: 'Octopus Boris',
    titleRu: 'Осьминог Борис',
    subtitleEn: 'Singing Whale Mechanic',
    subtitleRu: 'Мастер затонувшего лайнера',
    bodyEn:
      'Eight-armed engineer tending rusted hull hatches with his glowing tea mug. Rewarding his friendship grants the hydro-jet Dash mutation.',
    bodyRu:
      'Восьминогий механик, чинящий переборки «Поющего кита» с любимой ламповой кружкой в щупальце. За помощь дарует способность Рывка.',
  },
  {
    id: 'codex_pafnutiy',
    npcId: 'pafnutiy',
    unlockChapter: 2,
    iconKind: 'puffer',
    titleEn: 'Pufferfish Pafnutiy',
    titleRu: 'Рыба-шар Пафнутий',
    subtitleEn: 'Sensitive Sleeper',
    subtitleRu: 'Чуткий соня камбуза',
    bodyEn:
      'Startles at loud tail-splashes and swells to triple size with a bouncy shockwave. Swim slowly or wear Silent Fins to glide past undisturbed.',
    bodyRu:
      'Пугается громких всплесков и мгновенно раздувается втрое. Плывите неспешно или наденьте «Бесшумные плавники», чтобы не разбудить его.',
  },
  {
    id: 'codex_crabs',
    npcId: 'hermit_crabs',
    unlockChapter: 3,
    iconKind: 'crab',
    titleEn: 'Hermit & Critic Crabs',
    titleRu: 'Крабы-отшельники и критики',
    subtitleEn: 'Trench Crane Keepers',
    subtitleRu: 'Смотрители кранов впадины',
    bodyEn:
      'From kelp winches to the giant Charybdis crane, crab guilds keep heavy wreckage balanced with glowing nautilus counterweights and acoustic etiquette.',
    bodyRu:
      'От лебёдок в водорослях до крана «Харибда» — кланы крабов удерживают обломки лайнера и оценивают каждый проплыв по всей строгости.',
  },
  {
    id: 'codex_glafira',
    npcId: 'glafira',
    unlockChapter: 3,
    iconKind: 'turtle',
    titleEn: 'Turtle Glafira',
    titleRu: 'Черепаха Глафира',
    subtitleEn: 'Kelp Canyon Scout',
    subtitleRu: 'Разведчица ламинарии',
    bodyEn:
      'Reads subtle whispers in towering kelp blades before predators strike. Always rests near living root shelters where light safely dims.',
    bodyRu:
      'Слышит малейший шёпот водорослей задолго до броска хищника и всегда держится поблизости от живых корней-укрытий.',
  },
  {
    id: 'codex_queen',
    npcId: 'queen_angler',
    unlockChapter: 5,
    iconKind: 'angler',
    titleEn: 'Queen Anglerfish',
    titleRu: 'Королева-удильщица',
    subtitleEn: 'Guardian of the Heart',
    subtitleRu: 'Хранительница Бирюзового сердца',
    bodyEn:
      'Sovereign of the hadal Black Smokers. Though fierce in silhouette, she honors mothers braving the dark to guard their eggs.',
    bodyRu:
      'Повелительница хадальных курильщиков. Сурова с виду, но уважает отважных матерей и защищает путь к Бирюзовому сердцу.',
  },
  {
    id: 'codex_whale',
    npcId: 'young_whale',
    unlockChapter: 7,
    iconKind: 'whale',
    titleEn: 'Young Singing Whale',
    titleRu: 'Китёнок Поющий',
    subtitleEn: 'Abyssal Breakout Ally',
    subtitleRu: 'Союзник на пути наверх',
    bodyEn:
      'Freed from a sunken trawler cable during the Ascent, his resonant low song scatters stalking squids and feeds warm upward currents.',
    bodyRu:
      'Освобождённый от стального троса при подъёме, он своей песней отгоняет кальмаров и усиливает тёплые восходящие потоки.',
  },
  {
    id: 'codex_kesha',
    npcId: 'kesha',
    unlockChapter: 9,
    iconKind: 'parrot',
    titleEn: 'Parrotfish Kesha',
    titleRu: 'Рыба-попугай Кеша',
    subtitleEn: 'Liner Atrium Herald',
    subtitleRu: 'Глашатай верхнего трюма',
    bodyEn:
      'Answers a turquoise Call with a thunderous acoustic blast strong enough to unlatch rusted liner bulkheads — and briefly stun nearby hunters.',
    bodyRu:
      'Отвечает на Зов [E] громогласным эхом, которое способно сорвать засов переборки лайнера и оглушить преследователей.',
  },
  {
    id: 'codex_egg',
    unlockChapter: 6,
    iconKind: 'egg',
    titleEn: 'The Turquoise Egg',
    titleRu: 'Бирюзовая икринка',
    subtitleEn: 'Heartbeat of the Reef',
    subtitleRu: 'Сердцебиение рифа',
    bodyEn:
      'Carries the bioluminescent cadence of Quiet Reef. Once reclaimed at the Abyssal Heart, sounding Call [E] awakens an Egg Resonance shield.',
    bodyRu:
      'Хранит живой бирюзовый ритм Тихого рифа. После возвращения в Главе 6 каждый Зов [E] пробуждает целебный резонанс икринки.',
  },
  {
    id: 'codex_hatchling',
    unlockChapter: 11,
    iconKind: 'hatchling',
    titleEn: 'Turquoise Hatchling',
    titleRu: 'Сияющий Малёк',
    subtitleEn: 'Companion of the Tide School',
    subtitleRu: 'Спутник Школы Прилива',
    bodyEn:
      'Hatched beneath Quiet Reef sunbeams, the young fish mirrors Mama Fish’s turns, spins cheerfully on Call [E], and sings the Duet to unseal ancient gates.',
    bodyRu:
      'Вылупившись под солнцем Тихого рифа, малёк повторяет виражи мамы, радуется Зову [E] и поёт дуэтом у Двойных врат.',
  },
  {
    id: 'codex_ice_leviathan',
    unlockChapter: 12,
    iconKind: 'ice_leviathan',
    titleEn: 'Blind Ice Leviathan',
    titleRu: 'Слепой Ледяной Левиафан',
    subtitleEn: 'Subglacial Acoustic Stalker',
    subtitleRu: 'Акустический хищник расщелины',
    bodyEn:
      'Eye-less hunter of freezing chasms. Rarely spots still swimmers, yet locks swiftly onto loud Calls [E] and reckless dashes.',
    bodyRu:
      'Незрячий охотник ледяных расщелин. Почти не замечает замерших пловцов, но мгновенно бросается на громкий Зов [E] и быстрый рывок.',
  },
  {
    id: 'codex_bone_lighthouse',
    unlockChapter: 14,
    iconKind: 'lighthouse',
    titleEn: 'The Bone Lighthouse',
    titleRu: 'Костяной Маяк',
    subtitleEn: 'Whale-Rib Beacon Tower',
    subtitleRu: 'Древний маяк из китовых рёбер',
    bodyEn:
      'Woven from ancient leviathan ribs atop the northern shelf. Once its golden dynamo spins, its beam guides lost shoals through dark currents.',
    bodyRu:
      'Сложен из исполинских китовых рёбер на краю шельфа. Когда его динамо зажигается, луч ведёт стаи сквозь полярную тьму.',
  },
  {
    id: 'codex_song_temple',
    unlockChapter: 15,
    iconKind: 'temple',
    titleEn: 'Sunken Temple of Song',
    titleRu: 'Затонувший Храм Песни',
    subtitleEn: 'Sanctuary of Dual Destinies',
    subtitleRu: 'Святилище Двух Судеб',
    bodyEn:
      'Hidden behind awakened Resonance Shrines. Its Heart Altar asks mother and hatchling to weave either One Ocean Harmony or an Eternal Beacon.',
    bodyRu:
      'Открывается тем, кто пробудил Алтари эха. Его Сердце предлагает выбрать между Песнью Единого Океана и Клятвой Вечного Маяка.',
  },
];

export const CODEX_ENTRY_BY_ID: ReadonlyMap<string, CodexEntryConfig> = new Map(
  CODEX_ENTRIES.map((entry) => [entry.id, entry]),
);

export function findCodexEntryById(id: string): CodexEntryConfig | null {
  if (typeof id !== 'string') return null;
  const trimmed = id.trim();
  return trimmed.length > 0 ? (CODEX_ENTRY_BY_ID.get(trimmed) ?? null) : null;
}

export function isCodexEntryUnlocked(
  entry: CodexEntryConfig,
  highestChapter: number,
  npcsMet: string[],
): boolean {
  const safeHighest = Number.isFinite(highestChapter) ? highestChapter : 1;
  if (entry.npcId && Array.isArray(npcsMet) && npcsMet.includes(entry.npcId)) return true;
  if (entry.unlockChapter && safeHighest >= entry.unlockChapter) return true;
  return false;
}

export function getLoreRelicText(
  relic: LoreRelicConfig,
  lang: string,
): { title: string; body: string } {
  const useRu = lang === 'ru' || lang === 'uk';
  return {
    title: useRu ? relic.titleRu : relic.titleEn,
    body: useRu ? relic.bodyRu : relic.bodyEn,
  };
}

export function getCodexEntryText(
  entry: CodexEntryConfig,
  lang: string,
): { title: string; subtitle: string; body: string } {
  const useRu = lang === 'ru' || lang === 'uk';
  return {
    title: useRu ? entry.titleRu : entry.titleEn,
    subtitle: useRu ? entry.subtitleRu : entry.subtitleEn,
    body: useRu ? entry.bodyRu : entry.bodyEn,
  };
}

export interface RelicBoonState {
  count: number;
  tier: 0 | 1 | 2 | 3;
  tier1Unlocked: boolean;
  tier2Unlocked: boolean;
  tier3Unlocked: boolean;
  nextTierTarget: 3 | 6 | 10 | null;
  nextTierRemaining: number;
  pickupRadiusMult: number;
  relicSonarEnabled: boolean;
  shelterRegenMult: number;
  dashCooldownMult: number;
  predatorDetectMult: number;
}

const _relicUniqueIdsScratch = new Set<string>();

export function getRelicBoonState(
  collectedRelicIds: readonly string[],
  out?: RelicBoonState,
): RelicBoonState {
  _relicUniqueIdsScratch.clear();
  if (Array.isArray(collectedRelicIds)) {
    for (let i = 0; i < collectedRelicIds.length; i += 1) {
      const id = collectedRelicIds[i];
      if (typeof id === 'string') {
        const trimmed = id.trim();
        if (trimmed.length > 0) _relicUniqueIdsScratch.add(trimmed);
      }
    }
  }
  const uniqueCount = _relicUniqueIdsScratch.size;
  const tier1Unlocked = uniqueCount >= 3;
  const tier2Unlocked = uniqueCount >= 6;
  const tier3Unlocked = uniqueCount >= 10;
  const tier: 0 | 1 | 2 | 3 = tier3Unlocked ? 3 : tier2Unlocked ? 2 : tier1Unlocked ? 1 : 0;
  const nextTierTarget: 3 | 6 | 10 | null = tier3Unlocked ? null : tier2Unlocked ? 10 : tier1Unlocked ? 6 : 3;
  const nextTierRemaining = nextTierTarget === null ? 0 : Math.max(0, nextTierTarget - uniqueCount);

  const res: RelicBoonState = out ?? ({} as RelicBoonState);
  res.count = uniqueCount;
  res.tier = tier;
  res.tier1Unlocked = tier1Unlocked;
  res.tier2Unlocked = tier2Unlocked;
  res.tier3Unlocked = tier3Unlocked;
  res.nextTierTarget = nextTierTarget;
  res.nextTierRemaining = nextTierRemaining;
  res.pickupRadiusMult = tier1Unlocked ? 1.28 : 1.0;
  res.relicSonarEnabled = tier1Unlocked;
  res.shelterRegenMult = tier2Unlocked ? 1.3 : 1.0;
  res.dashCooldownMult = tier2Unlocked ? 0.82 : 1.0;
  res.predatorDetectMult = tier3Unlocked ? 0.85 : 1.0;
  return res;
}

export type RelicSonarDirection = 'ahead' | 'left' | 'right' | 'behind';

export interface RelicSonarCue {
  relicId: string;
  distanceMeters: number;
  direction: RelicSonarDirection;
}

export function getRelicSonarCue(
  playerPos: { x: number; z: number },
  chapter: ChapterId,
  collectedRelicIds: readonly string[],
  out?: RelicSonarCue,
): RelicSonarCue | null {
  if (!Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return null;
  const relic = CHAPTER_LORE_RELICS[chapter];
  if (!relic) return null;
  if (Array.isArray(collectedRelicIds)) {
    for (let i = 0; i < collectedRelicIds.length; i += 1) {
      if (collectedRelicIds[i] === relic.id) return null;
    }
  }
  const dx = relic.x - playerPos.x;
  const dz = relic.z - playerPos.z;
  const dist = Math.max(1, Math.round(Math.sqrt(dx * dx + dz * dz)));
  // Forward corridor points toward -Z
  let direction: RelicSonarDirection = 'ahead';
  if (dz > 6 && Math.abs(dz) > Math.abs(dx)) {
    direction = 'behind';
  } else if (Math.abs(dx) > 4.5) {
    direction = dx < 0 ? 'left' : 'right';
  }
  if (out) {
    out.relicId = relic.id;
    out.distanceMeters = dist;
    out.direction = direction;
    return out;
  }
  return {
    relicId: relic.id,
    distanceMeters: dist,
    direction,
  };
}

export interface LoreExplorationSummary {
  relicsCollected: number;
  relicsTotal: number;
  codexUnlocked: number;
  codexTotal: number;
  completionPercent: number;
}

const _summaryRelicsScratch = new Set<string>();

export function getLoreExplorationSummary(
  collectedRelicIds: readonly string[],
  highestChapter: number,
  npcsMet: string[],
): LoreExplorationSummary {
  _summaryRelicsScratch.clear();
  if (Array.isArray(collectedRelicIds)) {
    for (let i = 0; i < collectedRelicIds.length; i += 1) {
      const relic = findLoreRelicById(collectedRelicIds[i]);
      if (relic) _summaryRelicsScratch.add(relic.id);
    }
  }
  let codexUnlocked = 0;
  for (let i = 0; i < CODEX_ENTRIES.length; i += 1) {
    if (isCodexEntryUnlocked(CODEX_ENTRIES[i], highestChapter, npcsMet)) {
      codexUnlocked += 1;
    }
  }
  const relicsTotal = LORE_RELIC_LIST.length;
  const codexTotal = CODEX_ENTRIES.length;
  const totalItems = Math.max(1, relicsTotal + codexTotal);
  const completionPercent = Math.round(((_summaryRelicsScratch.size + codexUnlocked) / totalItems) * 100);
  return {
    relicsCollected: _summaryRelicsScratch.size,
    relicsTotal,
    codexUnlocked,
    codexTotal,
    completionPercent,
  };
}

