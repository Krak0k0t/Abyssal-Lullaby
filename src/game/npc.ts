export type NPCBehavior = 'static' | 'patrol' | 'flock' | 'escort';

import {
  getChapter3FloorHeight,
  getChapter4FloorHeight,
  getChapter5FloorHeight,
  getChapter6FloorHeight,
  getChapter7FloorHeight,
  getChapter8FloorHeight,
  getChapter9FloorHeight,
  getChapter10FloorHeight,
  getChapter11FloorHeight,
  getChapter12FloorHeight,
  getChapter13FloorHeight,
  getChapter14FloorHeight,
  getChapter15FloorHeight,
} from './physics';
import { ChapterId } from './campaign';

export type NPCSpriteType =
  | 'mildred'
  | 'shrimp_flock'
  | 'boris'
  | 'pafnutiy'
  | 'hermit_crabs'
  | 'glafira'
  | 'critic_crabs'
  | 'kesha'
  | 'queen_angler'
  | 'young_whale';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface NPCData {
  id: string;
  name: string;
  chapter: number;
  sprite: NPCSpriteType;
  lines: [string, string];
  panicLines?: [string, string];
  behavior: NPCBehavior;
  position: Vec3;
  anchorPosition: Vec3;
  patrolRadius: number;
  triggerRadius: number;
  reward?: string;
  revealed: boolean;
  talkTimer: number;
  panicCount: number;
  hiddenUntilSec: number;
  activeText: [string, string];
}

export function createChapter1NPCs(): NPCData[] {
  return [
    {
      id: 'mildred',
      name: 'Медуза Милдред',
      chapter: 1,
      sprite: 'mildred',
      lines: [
        'Молодёжь совсем летать разучилась.',
        'Аккуратнее! Разучишься чуять — жми E (Зов).',
      ],
      behavior: 'patrol',
      position: { x: -2.2, y: 3.4, z: -16 },
      anchorPosition: { x: -2.2, y: 3.4, z: -16 },
      patrolRadius: 2.2,
      triggerRadius: 6.2,
      reward: 'call_hint',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Молодёжь совсем летать разучилась.',
        'Аккуратнее! Разучишься чуять — жми E (Зов).',
      ],
    },
    {
      id: 'panic_shrimps',
      name: 'Креветки-паникёры',
      chapter: 1,
      sprite: 'shrimp_flock',
      lines: [
        'УЧЕБНАЯ ТРЕВОГА! Прячьтесь в коралл!',
        'Держись в розовых ветвях, пока кальмар мимо пройдёт!',
      ],
      panicLines: [
        'Эй, хулиганка! Мы устали прятаться!',
        'Уходим в щель на минутку!',
      ],
      behavior: 'flock',
      position: { x: 4.8, y: 1.6, z: -34 },
      anchorPosition: { x: 4.8, y: 1.6, z: -34 },
      patrolRadius: 3.0,
      triggerRadius: 7.0,
      reward: 'distract_predator',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'УЧЕБНАЯ ТРЕВОГА! Прячьтесь в коралл!',
        'Держись в розовых ветвях, пока кальмар мимо пройдёт!',
      ],
    },
  ];
}

export function createChapter2NPCs(): NPCData[] {
  return [
    {
      id: 'boris',
      name: 'Осьминог Борис',
      chapter: 2,
      sprite: 'boris',
      lines: [
        'Потерял любимую кружку, она ламповая.',
        'Найдёшь на камбузе — покажу тайный ход!',
      ],
      panicLines: [
        'Вот это да! Моя ламповая кружка цела!',
        'Открываю створку «Пеликан» и дарю тебе Рывок!',
      ],
      behavior: 'static',
      position: { x: -4.8, y: 1.8, z: -16 },
      anchorPosition: { x: -4.8, y: 1.8, z: -16 },
      patrolRadius: 0.8,
      triggerRadius: 6.5,
      reward: 'dash_mutation',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Потерял любимую кружку, она ламповая.',
        'Найдёшь на камбузе — покажу тайный ход!',
      ],
    },
    {
      id: 'pafnutiy',
      name: 'Рыба-шар Пафнутий',
      chapter: 2,
      sprite: 'pafnutiy',
      lines: [
        'Тише! Я от любого шума раздуваюсь!',
        'Не гони мимо, а то вышибу в соседний трюм!',
      ],
      panicLines: [
        'СЛИШКОМ БЫСТРО! РАЗДУВАЮСЬ!',
        'Шум разнёсся по камбузу — держись!',
      ],
      behavior: 'static',
      position: { x: 0.4, y: 1.4, z: -48 },
      anchorPosition: { x: 0.4, y: 1.4, z: -48 },
      patrolRadius: 0.6,
      triggerRadius: 6.8,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Тише! Я от любого шума раздуваюсь!',
        'Не гони мимо, а то вышибу в соседний трюм!',
      ],
    },
  ];
}

export function createChapter3NPCs(): NPCData[] {
  const crabsY = getChapter3FloorHeight(-4.4, -16) + 0.95;
  const glafiraY = getChapter3FloorHeight(3.8, -34) + 2.2;
  return [
    {
      id: 'hermit_crabs',
      name: 'Раковое Братство',
      chapter: 3,
      sprite: 'hermit_crabs',
      lines: [
        'Гвардия в коралловых касках на посту!',
        'Принеси 3 светящиеся раковины — разберём завал.',
      ],
      panicLines: [
        'Блеск! Все три раковины уравновесят наш кран!',
        'Крабовый кран поднимает завал — путь в бездну открыт!',
      ],
      behavior: 'static',
      position: { x: -4.4, y: crabsY, z: -16 },
      anchorPosition: { x: -4.4, y: crabsY, z: -16 },
      patrolRadius: 0.7,
      triggerRadius: 6.5,
      reward: 'clear_rubble_ch4',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Гвардия в коралловых касках на посту!',
        'Принеси 3 светящиеся раковины — разберём завал.',
      ],
    },
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 3,
      sprite: 'glafira',
      lines: [
        'Икринки? Тут такие таскают вниз всех.',
        'Держись корней ламинарии, когда охотник выходит на шёпот.',
      ],
      behavior: 'patrol',
      position: { x: 3.8, y: glafiraY, z: -34 },
      anchorPosition: { x: 3.8, y: glafiraY, z: -34 },
      patrolRadius: 3.2,
      triggerRadius: 6.8,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Икринки? Тут такие таскают вниз всех.',
        'Держись корней ламинарии, когда охотник выходит на шёпот.',
      ],
    },
  ];
}

export function createChapter4NPCs(): NPCData[] {
  const criticsY = getChapter4FloorHeight(-4.6, -16) + 1.0;
  const glafiraY = getChapter4FloorHeight(4.0, -35) + 2.3;
  return [
    {
      id: 'critic_crabs',
      name: 'Крабы-критики',
      chapter: 4,
      sprite: 'critic_crabs',
      lines: [
        'Прекрасный пируэт! Три уворота — будет жемчужина.',
        'Добудь капсулу резонанса у скелета кашалота — откроем кран «Харибда»!',
      ],
      panicLines: [
        'Браво! Капсула левиафана у нас в клешнях!',
        'Кран «Харибда» открыт — спускайся к Чёрным курильщикам!',
      ],
      behavior: 'static',
      position: { x: -4.6, y: criticsY, z: -16 },
      anchorPosition: { x: -4.6, y: criticsY, z: -16 },
      patrolRadius: 0.8,
      triggerRadius: 6.8,
      reward: 'pearl_style',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Прекрасный пируэт! Три уворота — будет жемчужина.',
        'Добудь капсулу резонанса у скелета кашалота — откроем кран «Харибда»!',
      ],
    },
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 4,
      sprite: 'glafira',
      lines: [
        'Старые кости левиафанов хранят эхо твоей икринки.',
        'Прячься внутри позвонков-укрытий, когда глубинный хищник замечает свет.',
      ],
      behavior: 'patrol',
      position: { x: 4.0, y: glafiraY, z: -35 },
      anchorPosition: { x: 4.0, y: glafiraY, z: -35 },
      patrolRadius: 3.0,
      triggerRadius: 6.8,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Старые кости левиафанов хранят эхо твоей икринки.',
        'Прячься внутри позвонков-укрытий, когда глубинный хищник замечает свет.',
      ],
    },
  ];
}

export function createChapter5NPCs(): NPCData[] {
  const queenY = getChapter5FloorHeight(-4.4, -18) + 2.2;
  const crabsY = getChapter5FloorHeight(4.5, -52) + 1.05;
  return [
    {
      id: 'queen_angler',
      name: 'Королева-удильщица',
      chapter: 5,
      sprite: 'queen_angler',
      lines: [
        'Ой, какая славная бирюзовая искорка у самых курильщиков!',
        'Принеси Глубинную люминар-жемчужину — провожу к Бирюзовому сердцу.',
      ],
      panicLines: [
        'Умница! Фонарь настроен — держись рядом, я отвлеку хищника!',
        'Термальный шлюз открыт — спускайся прямо к своей икринке!',
      ],
      behavior: 'escort',
      position: { x: -4.4, y: queenY, z: -18 },
      anchorPosition: { x: -4.4, y: queenY, z: -18 },
      patrolRadius: 2.2,
      triggerRadius: 7.2,
      reward: 'abyss_escort',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Ой, какая славная бирюзовая искорка у самых курильщиков!',
        'Принеси Глубинную люминар-жемчужину — провожу к Бирюзовому сердцу.',
      ],
    },
    {
      id: 'critic_crabs',
      name: 'Крабы-критики',
      chapter: 5,
      sprite: 'critic_crabs',
      lines: [
        'Глубоковато, а?! Берегись горячих столбов курильщиков!',
        'Когда столб темнеет и гудит — через секунду рванёт вверх.',
      ],
      behavior: 'static',
      position: { x: 4.5, y: crabsY, z: -52 },
      anchorPosition: { x: 4.5, y: crabsY, z: -52 },
      patrolRadius: 0.7,
      triggerRadius: 6.5,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Глубоковато, а?! Берегись горячих столбов курильщиков!',
        'Когда столб темнеет и гудит — через секунду рванёт вверх.',
      ],
    },
  ];
}

export function createChapter6NPCs(): NPCData[] {
  const queenY = getChapter6FloorHeight(-4.8, -18) + 2.3;
  return [
    {
      id: 'queen_angler',
      name: 'Королева-удильщица',
      chapter: 6,
      sprite: 'queen_angler',
      lines: [
        'Смотри — твоя икринка сияет в самом сердце бездны!',
        'Забери её и кричи Зовом [E]: при подъёме он оглушает хищников!',
      ],
      panicLines: [
        'Ты забрала малышку! Теперь плыви наверх!',
        'Твой Зов теперь бьёт ударной волной — прорывайся к выходу!',
      ],
      behavior: 'patrol',
      position: { x: -4.8, y: queenY, z: -18 },
      anchorPosition: { x: -4.8, y: queenY, z: -18 },
      patrolRadius: 2.0,
      triggerRadius: 7.4,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Смотри — твоя икринка сияет в самом сердце бездны!',
        'Забери её и кричи Зовом [E]: при подъёме он оглушает хищников!',
      ],
    },
  ];
}

export function createChapter7NPCs(): NPCData[] {
  const whaleY = getChapter7FloorHeight(-4.8, -50) + 2.4;
  const glafiraY = getChapter7FloorHeight(4.4, -22) + 2.2;
  return [
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 7,
      sprite: 'glafira',
      lines: [
        'Восходящие струи сами несут вверх — входи в сияющие кольца!',
        'Ниже к шлюзу старый канат зацепил китёнка — освободи его!',
      ],
      behavior: 'patrol',
      position: { x: 4.4, y: glafiraY, z: -22 },
      anchorPosition: { x: 4.4, y: glafiraY, z: -22 },
      patrolRadius: 2.6,
      triggerRadius: 7.0,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Восходящие струи сами несут вверх — входи в сияющие кольца!',
        'Ниже к шлюзу старый канат зацепил китёнка — освободи его!',
      ],
    },
    {
      id: 'young_whale',
      name: 'Китёнок Поющий',
      chapter: 7,
      sprite: 'young_whale',
      lines: [
        'У-у-у... Трос держит мой плавник у засова!',
        'Поверни клапан сброса слева — и я расчищу путь наверх!',
      ],
      panicLines: [
        'У-У-У! Свободен! Моя песня сбивает кальмаров!',
        'Плывите скорее в Ламинариевый мятеж — вы дома почти!',
      ],
      behavior: 'static',
      position: { x: -4.8, y: whaleY, z: -50 },
      anchorPosition: { x: -4.8, y: whaleY, z: -50 },
      patrolRadius: 1.0,
      triggerRadius: 7.8,
      reward: 'whale_rescue',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'У-у-у... Трос держит мой плавник у засова!',
        'Поверни клапан сброса слева — и я расчищу путь наверх!',
      ],
    },
  ];
}

export function createChapter8NPCs(): NPCData[] {
  const borisY = getChapter8FloorHeight(4.4, -52) + 1.8;
  const glafiraY = getChapter8FloorHeight(-4.2, -20) + 2.2;
  return [
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 8,
      sprite: 'glafira',
      lines: [
        'Твоя икринка будит споровые фонари ламинарий!',
        'Жми E (Зов), чтобы зажечь просеки и оглушить преследователя!',
      ],
      behavior: 'patrol',
      position: { x: -4.2, y: glafiraY, z: -20 },
      anchorPosition: { x: -4.2, y: glafiraY, z: -20 },
      patrolRadius: 2.8,
      triggerRadius: 7.0,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Твоя икринка будит споровые фонари ламинарий!',
        'Жми E (Зов), чтобы зажечь просеки и оглушить преследователя!',
      ],
    },
    {
      id: 'boris',
      name: 'Осьминог Борис',
      chapter: 8,
      sprite: 'boris',
      lines: [
        'Эй, ты уже с икринкой?! Вот это рывок из бездны!',
        'Я расчистил тайный люк к «Поющему киту» — открой рычаг!',
      ],
      panicLines: [
        'Тайный люк открыт! Быстрее к затонувшему лайнеру!',
        'Там тебя ждёт горластый попугай Кеша — не пугайся его!',
      ],
      behavior: 'static',
      position: { x: 4.4, y: borisY, z: -52 },
      anchorPosition: { x: 4.4, y: borisY, z: -52 },
      patrolRadius: 0.8,
      triggerRadius: 7.4,
      reward: 'boris_shortcut',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Эй, ты уже с икринкой?! Вот это рывок из бездны!',
        'Я расчистил тайный люк к «Поющему киту» — открой рычаг!',
      ],
    },
  ];
}

export function createChapter9NPCs(): NPCData[] {
  const keshaY = getChapter9FloorHeight(4.0, -24) + 2.4;
  const pafY = getChapter9FloorHeight(-2.6, -46) + 1.5;
  return [
    {
      id: 'kesha',
      name: 'Рыба-попугай Кеша',
      chapter: 9,
      sprite: 'kesha',
      lines: [
        'КР-Р-РА! Сирена в трюме! Прожекторы ищут чужаков!',
        'Подай Зов [E] рядом со мной — крикну так, что кальмар оглохнет!',
      ],
      panicLines: [
        'КР-Р-РА! Перегрузка переборки снята! Прожекторы мигают!',
        'Путь к выходу свободен — пора домой на Тихий риф!',
      ],
      behavior: 'patrol',
      position: { x: 4.0, y: keshaY, z: -24 },
      anchorPosition: { x: 4.0, y: keshaY, z: -24 },
      patrolRadius: 2.5,
      triggerRadius: 7.5,
      reward: 'kesha_alert',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'КР-Р-РА! Сирена в трюме! Прожекторы ищут чужаков!',
        'Подай Зов [E] рядом со мной — крикну так, что кальмар оглохнет!',
      ],
    },
    {
      id: 'pafnutiy',
      name: 'Рыба-шар Пафнутий',
      chapter: 9,
      sprite: 'pafnutiy',
      lines: [
        'Опять ты! И с икринкой?! Не гони — сирена и так гудит!',
        'Открой переборку слева и всплывай к солнцу!',
      ],
      panicLines: [
        'СЛИШКОМ БЫСТРО! РАЗДУВАЮСЬ В ТРЭВОГЕ!',
        'Держи икринку крепче!',
      ],
      behavior: 'static',
      position: { x: -2.6, y: pafY, z: -46 },
      anchorPosition: { x: -2.6, y: pafY, z: -46 },
      patrolRadius: 0.7,
      triggerRadius: 6.8,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Опять ты! И с икринкой?! Не гони — сирена и так гудит!',
        'Открой переборку слева и всплывай к солнцу!',
      ],
    },
  ];
}

export function createChapter10NPCs(): NPCData[] {
  const mildredY = getChapter10FloorHeight(-4.2, -18) + 2.8;
  const shrimpY = getChapter10FloorHeight(4.4, -74) + 2.0;
  return [
    {
      id: 'mildred',
      name: 'Медуза Милдред',
      chapter: 10,
      sprite: 'mildred',
      lines: [
        'Видишь солнечные столбы?! Ты вернулась с самой бездны!',
        'Лови восходящий поток и плыви в родной коралловый сад!',
      ],
      behavior: 'patrol',
      position: { x: -4.2, y: mildredY, z: -18 },
      anchorPosition: { x: -4.2, y: mildredY, z: -18 },
      patrolRadius: 2.0,
      triggerRadius: 7.4,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Видишь солнечные столбы?! Ты вернулась с самой бездны!',
        'Лови восходящий поток и плыви в родной коралловый сад!',
      ],
    },
    {
      id: 'panic_shrimps',
      name: 'Креветки-паникёры',
      chapter: 10,
      sprite: 'shrimp_flock',
      lines: [
        'ТРЕВОГА СЧАСТЬЯ! Она вернула икринку! Колыбель готова!',
        'Заплывай в бирюзовый коралл — малыш вот-вот вылупится!',
      ],
      behavior: 'flock',
      position: { x: 4.4, y: shrimpY, z: -74 },
      anchorPosition: { x: 4.4, y: shrimpY, z: -74 },
      patrolRadius: 2.4,
      triggerRadius: 8.5,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'ТРЕВОГА СЧАСТЬЯ! Она вернула икринку! Колыбель готова!',
        'Заплывай в бирюзовый коралл — малыш вот-вот вылупится!',
      ],
    },
  ];
}

export function createChapter11NPCs(): NPCData[] {
  const borisY = getChapter11FloorHeight(-4.4, -52) + 1.8;
  const keshaY = getChapter11FloorHeight(4.0, -22) + 2.4;
  return [
    {
      id: 'kesha',
      name: 'Рыба-попугай Кеша',
      chapter: 11,
      sprite: 'kesha',
      lines: [
        'КР-Р-РА! Паковый лёд стучит сверху — вы с мальком держитесь льдин!',
        'У Бориса на -60м вмёрз батискаф, помоги открыть люк ПКМ!',
      ],
      behavior: 'patrol',
      position: { x: 4.0, y: keshaY, z: -22 },
      anchorPosition: { x: 4.0, y: keshaY, z: -22 },
      patrolRadius: 2.2,
      triggerRadius: 7.2,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'КР-Р-РА! Паковый лёд стучит сверху — вы с мальком держитесь льдин!',
        'У Бориса на -60м вмёрз батискаф, помоги открыть люк ПКМ!',
      ],
    },
    {
      id: 'boris',
      name: 'Осьминог Борис',
      chapter: 11,
      sprite: 'boris',
      lines: [
        'Мой батискаф застрял в ледяном проходе! Малёк-то как вырос!',
        'Поверни штурвал люка (ПКМ) и подай Зов [E] — дам запасную батарею!',
      ],
      panicLines: [
        'Люк батискафа открыт! Вперёд к Подлёдной расщелине!',
        'Берегись там ледяного левиафана — он слепой, но слышит всплески!',
      ],
      behavior: 'static',
      position: { x: -4.4, y: borisY, z: -52 },
      anchorPosition: { x: -4.4, y: borisY, z: -52 },
      patrolRadius: 0.8,
      triggerRadius: 7.5,
      reward: 'bathyscaphe_open',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Мой батискаф застрял в ледяном проходе! Малёк-то как вырос!',
        'Поверни штурвал люка (ПКМ) и подай Зов [E] — дам запасную батарею!',
      ],
    },
  ];
}

export function createChapter12NPCs(): NPCData[] {
  const whaleY = getChapter12FloorHeight(4.6, -50) + 2.5;
  const glafiraY = getChapter12FloorHeight(-4.2, -20) + 2.2;
  return [
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 12,
      sprite: 'glafira',
      lines: [
        'Ледяной левиафан совсем слеп — замри в кристальной пещере или в водорослях.',
        'Но от громкого Зова [E] и Рывка он срывается на звук!',
      ],
      behavior: 'patrol',
      position: { x: -4.2, y: glafiraY, z: -20 },
      anchorPosition: { x: -4.2, y: glafiraY, z: -20 },
      patrolRadius: 2.5,
      triggerRadius: 7.2,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Ледяной левиафан совсем слеп — замри в кристальной пещере или в водорослях.',
        'Но от громкого Зова [E] и Рывка он срывается на звук!',
      ],
    },
    {
      id: 'young_whale',
      name: 'Китёнок Поющий',
      chapter: 12,
      sprite: 'young_whale',
      lines: [
        'У-у-у... Стая ждёт у Школы Прилива за ледяным затвором!',
        'Потяни ледяной рычаг (ПКМ) и подай мне тихий Зов [E]!',
      ],
      panicLines: [
        'У-У-У! Ледяной затвор сдвинут! Течение стаи несёт вас наверх!',
        'Добро пожаловать в Школу Прилива!',
      ],
      behavior: 'patrol',
      position: { x: 4.6, y: whaleY, z: -50 },
      anchorPosition: { x: 4.6, y: whaleY, z: -50 },
      patrolRadius: 1.6,
      triggerRadius: 7.6,
      reward: 'whale_current',
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'У-у-у... Стая ждёт у Школы Прилива за ледяным затвором!',
        'Потяни ледяной рычаг (ПКМ) и подай мне тихий Зов [E]!',
      ],
    },
  ];
}

export function createChapter13NPCs(): NPCData[] {
  const mildredY = getChapter13FloorHeight(-4.2, -16) + 2.6;
  const glafiraY = getChapter13FloorHeight(4.0, -34) + 2.2;
  return [
    {
      id: 'mildred',
      name: 'Медуза Милдред',
      chapter: 13,
      sprite: 'mildred',
      lines: [
        'Добро пожаловать в Школу Прилива! Пора научить малька трём урокам:',
        '1) Тишина в зарослях · 2) Попутный поток · 3) Дуэт Зова [E] у Двойных врат!',
      ],
      panicLines: [
        'Браво, мама и малёк! Все три урока Школы Прилива пройдены!',
        'Двойные врата открыты — впереди Костяной Маяк!',
      ],
      behavior: 'patrol',
      position: { x: -4.2, y: mildredY, z: -16 },
      anchorPosition: { x: -4.2, y: mildredY, z: -16 },
      patrolRadius: 2.0,
      triggerRadius: 7.6,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Добро пожаловать в Школу Прилива! Пора научить малька трём урокам:',
        '1) Тишина в зарослях · 2) Попутный поток · 3) Дуэт Зова [E] у Двойных врат!',
      ],
    },
    {
      id: 'glafira',
      name: 'Черепаха Глафира',
      chapter: 13,
      sprite: 'glafira',
      lines: [
        'Заплывите с мальком в зелёную траву, потом в сияющее кольцо течения.',
        'Когда соберёте оба урока, спойте Зов [E] прямо у Двойных врат!',
      ],
      behavior: 'patrol',
      position: { x: 4.0, y: glafiraY, z: -34 },
      anchorPosition: { x: 4.0, y: glafiraY, z: -34 },
      patrolRadius: 2.2,
      triggerRadius: 7.2,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Заплывите с мальком в зелёную траву, потом в сияющее кольцо течения.',
        'Когда соберёте оба урока, спойте Зов [E] прямо у Двойных врат!',
      ],
    },
  ];
}

export function createChapter14NPCs(): NPCData[] {
  const keshaY = getChapter14FloorHeight(4.0, -24) + 2.4;
  const borisY = getChapter14FloorHeight(-4.2, -52) + 1.8;
  return [
    {
      id: 'kesha',
      name: 'Рыба-попугай Кеша',
      chapter: 14,
      sprite: 'kesha',
      lines: [
        'КР-Р-РА! Костяной Маяк погас перед самой бурей!',
        'Доберись до основания башни на -59м и зажги динамо (ПКМ)!',
      ],
      panicLines: [
        'КР-Р-РА-СВЕТ! Маяк вспыхнул золотым лучом над океаном!',
        'Летите по восходящим потокам к самой короне!',
      ],
      behavior: 'patrol',
      position: { x: 4.0, y: keshaY, z: -24 },
      anchorPosition: { x: 4.0, y: keshaY, z: -24 },
      patrolRadius: 2.4,
      triggerRadius: 7.4,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'КР-Р-РА! Костяной Маяк погас перед самой бурей!',
        'Доберись до основания башни на -59м и зажги динамо (ПКМ)!',
      ],
    },
    {
      id: 'boris',
      name: 'Осьминог Борис',
      chapter: 14,
      sprite: 'boris',
      lines: [
        'Динамо Костяного Маяка ждёт бирюзовой искры!',
        'Поверни рычаг маяка (ПКМ) — и его луч откроет путь дальше!',
      ],
      panicLines: [
        'Вот это сияние! Костяной Маяк горит для всех стай!',
        'Если пробудила Алтари эха — загляни в Храм Песни!',
      ],
      behavior: 'static',
      position: { x: -4.2, y: borisY, z: -52 },
      anchorPosition: { x: -4.2, y: borisY, z: -52 },
      patrolRadius: 0.8,
      triggerRadius: 7.5,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Динамо Костяного Маяка ждёт бирюзовой искры!',
        'Поверни рычаг маяка (ПКМ) — и его луч откроет путь дальше!',
      ],
    },
  ];
}

export function createChapter15NPCs(): NPCData[] {
  const mildredY = getChapter15FloorHeight(-4.4, -20) + 2.4;
  const queenY = getChapter15FloorHeight(4.6, -46) + 2.4;
  return [
    {
      id: 'mildred',
      name: 'Медуза Милдред',
      chapter: 15,
      sprite: 'mildred',
      lines: [
        'Затонувший Храм Песни открыл двери только самым внимательным матерям.',
        'Плыви к Сердцу Храма впереди — там вы с мальком выберете судьбу океана.',
      ],
      behavior: 'patrol',
      position: { x: -4.4, y: mildredY, z: -20 },
      anchorPosition: { x: -4.4, y: mildredY, z: -20 },
      patrolRadius: 1.8,
      triggerRadius: 7.5,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Затонувший Храм Песни открыл двери только самым внимательным матерям.',
        'Плыви к Сердцу Храма впереди — там вы с мальком выберете судьбу океана.',
      ],
    },
    {
      id: 'queen_angler',
      name: 'Королева-удильщица',
      chapter: 15,
      sprite: 'queen_angler',
      lines: [
        'Даже бездна склоняется перед Песнью, которой научился твой малёк.',
        'Коснись Алтаря Сердца Храма (ПКМ), чтобы выбрать Единый Океан или Вечный Маяк.',
      ],
      behavior: 'patrol',
      position: { x: 4.6, y: queenY, z: -46 },
      anchorPosition: { x: 4.6, y: queenY, z: -46 },
      patrolRadius: 1.6,
      triggerRadius: 7.6,
      revealed: false,
      talkTimer: 0,
      panicCount: 0,
      hiddenUntilSec: 0,
      activeText: [
        'Даже бездна склоняется перед Песнью, которой научился твой малёк.',
        'Коснись Алтаря Сердца Храма (ПКМ), чтобы выбрать Единый Океан или Вечный Маяк.',
      ],
    },
  ];
}

export function createNPCsForChapter(chapter: ChapterId): NPCData[] {
  switch (chapter) {
    case 15:
      return createChapter15NPCs();
    case 14:
      return createChapter14NPCs();
    case 13:
      return createChapter13NPCs();
    case 12:
      return createChapter12NPCs();
    case 11:
      return createChapter11NPCs();
    case 10:
      return createChapter10NPCs();
    case 9:
      return createChapter9NPCs();
    case 8:
      return createChapter8NPCs();
    case 7:
      return createChapter7NPCs();
    case 6:
      return createChapter6NPCs();
    case 5:
      return createChapter5NPCs();
    case 4:
      return createChapter4NPCs();
    case 3:
      return createChapter3NPCs();
    case 2:
      return createChapter2NPCs();
    default:
      return createChapter1NPCs();
  }
}

export const CAMPAIGN_NPC_BLUEPRINTS: Array<{
  id: string;
  name: string;
  chapter: number;
  sprite: NPCSpriteType;
  behavior: NPCBehavior;
  lines: [string, string];
  reward?: string;
}> = [
  {
    id: 'mildred',
    name: 'Медуза Милдред',
    chapter: 1,
    sprite: 'mildred',
    behavior: 'patrol',
    lines: [
      'Молодёжь совсем летать разучилась.',
      'Разучишься чуять — жми E (Зов).',
    ],
    reward: 'call_hint',
  },
  {
    id: 'boris',
    name: 'Осьминог Борис',
    chapter: 2,
    sprite: 'boris',
    behavior: 'static',
    lines: [
      'Потерял любимую кружку, она ламповая.',
      'Найдёшь на камбузе — покажу тайный ход!',
    ],
    reward: 'dash_mutation',
  },
  {
    id: 'pafnutiy',
    name: 'Рыба-шар Пафнутий',
    chapter: 2,
    sprite: 'pafnutiy',
    behavior: 'static',
    lines: [
      'Тише! Я от любого шума раздуваюсь!',
      'Не гони мимо, а то вышибу в соседний трюм!',
    ],
  },
  {
    id: 'hermit_crabs',
    name: 'Раковое Братство',
    chapter: 3,
    sprite: 'hermit_crabs',
    behavior: 'static',
    lines: [
      'Гвардия в коралловых касках на посту!',
      'Принеси 3 блестящих обломка — разберём завал.',
    ],
    reward: 'clear_rubble_ch4',
  },
  {
    id: 'glafira',
    name: 'Черепаха Глафира',
    chapter: 3,
    sprite: 'glafira',
    behavior: 'patrol',
    lines: [
      'Икринки? Тут такие таскают вниз всех.',
      'Верхний удильщик — Дрозд. Крупный. Жадный.',
    ],
  },
  {
    id: 'critic_crabs',
    name: 'Крабы-критики',
    chapter: 4,
    sprite: 'critic_crabs',
    behavior: 'static',
    lines: [
      'Прекрасный пируэт! Три уворота — будет жемчужина.',
      'А вот об стенку биться — это не искусство!',
    ],
    reward: 'pearl_style',
  },
  {
    id: 'queen_angler',
    name: 'Королева-удильщица',
    chapter: 5,
    sprite: 'queen_angler',
    behavior: 'escort',
    lines: [
      'Ой, да ты тоже бирюзовенькая? Бери детку...',
      'Пойду провожу до выхода, чтоб не обидели.',
    ],
    reward: 'abyss_escort',
  },
  {
    id: 'kesha',
    name: 'Рыба-попугай Кеша',
    chapter: 9,
    sprite: 'kesha',
    behavior: 'patrol',
    lines: [
      'КР-Р-РА! Кто тут светится в каюте?!',
      'Не пугай меня, а то как крикну Зовом!',
    ],
  },
];

export function distanceSq3(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function triggerShrimpPanic(
  npc: NPCData,
  nowSec: number,
): { npc: NPCData; distractedPredator: boolean; wentHiding: boolean } {
  const safeNow = Number.isFinite(nowSec) ? nowSec : 0;
  if (safeNow < npc.hiddenUntilSec) {
    return { npc, distractedPredator: false, wentHiding: false };
  }
  const nextCount = npc.panicCount + 1;
  if (nextCount >= 5) {
    return {
      npc: {
        ...npc,
        panicCount: 0,
        hiddenUntilSec: safeNow + 60,
        revealed: true,
        talkTimer: 5.5,
        activeText: npc.panicLines ?? npc.lines,
      },
      distractedPredator: false,
      wentHiding: true,
    };
  }
  return {
    npc: {
      ...npc,
      panicCount: nextCount,
      revealed: true,
      talkTimer: 5.0,
      activeText: npc.lines,
    },
    distractedPredator: true,
    wentHiding: false,
  };
}

export function triggerNPCCallReaction(
  npc: NPCData,
  playerPos: Vec3,
  nowSec: number,
  callRadius = 16,
): { npc: NPCData; responded: boolean } {
  const safeNow = Number.isFinite(nowSec) ? nowSec : 0;
  if (
    safeNow < npc.hiddenUntilSec ||
    !Number.isFinite(playerPos.x) ||
    !Number.isFinite(playerPos.y) ||
    !Number.isFinite(playerPos.z)
  ) {
    return { npc, responded: false };
  }
  const safeRadius = Number.isFinite(callRadius) && callRadius > 0 ? callRadius : 16;
  const distSq = distanceSq3(npc.position, playerPos);
  if (distSq > safeRadius * safeRadius) {
    return { npc, responded: false };
  }
  return {
    npc: {
      ...npc,
      revealed: true,
      talkTimer: Math.max(npc.talkTimer, 4.8),
      activeText: npc.panicLines && npc.panicCount > 0 ? npc.panicLines : npc.lines,
    },
    responded: true,
  };
}

export interface NpcProximityResult {
  npc: NPCData;
  justMet: boolean;
}

export function updateNPCProximity(
  npc: NPCData,
  playerPos: Vec3,
  dt: number,
  nowSec: number,
  out?: NpcProximityResult,
  mutateInPlace = false,
): NpcProximityResult {
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
  const safeNow = Number.isFinite(nowSec) ? nowSec : 0;
  const validPlayer =
    Number.isFinite(playerPos.x) && Number.isFinite(playerPos.y) && Number.isFinite(playerPos.z);
  const safeRadius = Number.isFinite(npc.triggerRadius) && npc.triggerRadius > 0 ? npc.triggerRadius : 0;
  const distSq = validPlayer ? distanceSq3(npc.position, playerPos) : Infinity;
  const inRange = distSq <= safeRadius * safeRadius;
  const wasRevealed = npc.revealed;

  if (safeNow < npc.hiddenUntilSec) {
    const nextHiddenTimer = Math.max(0, npc.talkTimer - safeDt);
    const nextRevealed = nextHiddenTimer > 0;
    if (nextHiddenTimer === npc.talkTimer && nextRevealed === npc.revealed) {
      if (out) {
        out.npc = npc;
        out.justMet = false;
        return out;
      }
      return { npc, justMet: false };
    }
    if (mutateInPlace) {
      npc.talkTimer = nextHiddenTimer;
      npc.revealed = nextRevealed;
      if (out) {
        out.npc = npc;
        out.justMet = false;
        return out;
      }
      return { npc, justMet: false };
    }
    const nextNpc: NPCData = {
      ...npc,
      talkTimer: nextHiddenTimer,
      revealed: nextRevealed,
    };
    if (out) {
      out.npc = nextNpc;
      out.justMet = false;
      return out;
    }
    return { npc: nextNpc, justMet: false };
  }

  if (inRange) {
    if (npc.revealed && npc.talkTimer === 4.5 && npc.activeText === npc.lines) {
      if (out) {
        out.npc = npc;
        out.justMet = false;
        return out;
      }
      return { npc, justMet: false };
    }
    if (mutateInPlace) {
      npc.revealed = true;
      npc.talkTimer = 4.5;
      npc.activeText = npc.lines;
      if (out) {
        out.npc = npc;
        out.justMet = !wasRevealed;
        return out;
      }
      return { npc, justMet: !wasRevealed };
    }
    const nextNpc: NPCData = {
      ...npc,
      revealed: true,
      talkTimer: 4.5,
      activeText: npc.lines,
    };
    if (out) {
      out.npc = nextNpc;
      out.justMet = !wasRevealed;
      return out;
    }
    return { npc: nextNpc, justMet: !wasRevealed };
  }

  const nextTimer = Math.max(0, npc.talkTimer - safeDt);
  const nextRevealed = nextTimer > 0;
  if (nextTimer === npc.talkTimer && nextRevealed === npc.revealed) {
    if (out) {
      out.npc = npc;
      out.justMet = false;
      return out;
    }
    return { npc, justMet: false };
  }
  if (mutateInPlace) {
    npc.talkTimer = nextTimer;
    npc.revealed = nextRevealed;
    if (out) {
      out.npc = npc;
      out.justMet = false;
      return out;
    }
    return { npc, justMet: false };
  }
  const nextNpc: NPCData = {
    ...npc,
    talkTimer: nextTimer,
    revealed: nextRevealed,
  };
  if (out) {
    out.npc = nextNpc;
    out.justMet = false;
    return out;
  }
  return { npc: nextNpc, justMet: false };
}

const CHAPTER_5_10_NPC_LINES_EN: Record<
  string,
  { active: [string, string]; done?: [string, string] }
> = {
  '5:queen_angler': {
    active: [
      'Oh, what a bright turquoise spark right beside the Black Smokers!',
      'Bring me the Deep Luminary Pearl and I will guide you to the Heart.',
    ],
    done: [
      'Clever swimmer! My lantern is tuned — stay close while I distract the stalker!',
      'The Thermal Sluice is open — glide straight down to your egg!',
    ],
  },
  '5:critic_crabs': {
    active: [
      'Getting deep, eh?! Mind those scalding Black Smoker plumes!',
      'When a chimney rumbles and darkens, a vertical jet erupts next second.',
    ],
  },
  '6:queen_angler': {
    active: [
      'Look ahead — your egg glows in the very Heart of the abyss!',
      'Claim it and sound Call [E]: during the Ascent it stuns predators!',
    ],
    done: [
      'You have your little one! Now swim upward with all your heart!',
      'Your Call unleashes a shockwave now — break clear toward the rift!',
    ],
  },
  '7:glafira': {
    active: [
      'Warm updrafts lift you upward on their own — ride the glowing rings!',
      'A rusted trawler cable snagged a young whale near the gate — free him!',
    ],
  },
  '7:young_whale': {
    active: [
      'Hoooom... That cable pins my fin beside the sluice!',
      'Turn the release valve on the left and I will clear the way up!',
    ],
    done: [
      'HOOOOM! Free at last! My song scatters the stalking squids!',
      'Hurry into the Kelp Rebellion — you are almost home!',
    ],
  },
  '8:glafira': {
    active: [
      'Your egg awakens the spore lanterns of the giant kelp!',
      'Press E (Call) to flare the clearings and stun pursuing stalkers!',
    ],
  },
  '8:boris': {
    active: [
      'Whoa, already carrying the egg?! What an ascent from the deep!',
      'I cleared a secret hatch into the Singing Whale — pull the lever!',
    ],
    done: [
      'Secret hatch is open! Hurry inside the sunken liner!',
      'Loudmouth parrotfish Kesha waits ahead — do not mind his squawking!',
    ],
  },
  '9:kesha': {
    active: [
      'SQUAWK! Sirens in the hold! Searchlights sweep for intruders!',
      'Sound Call [E] beside me — I will shout loud enough to stun the squid!',
    ],
    done: [
      'SQUAWK-BOOM! Bulkhead overload cleared and searchlights staggered!',
      'The upper exit is wide open — time to return to Quiet Reef!',
    ],
  },
  '9:pafnutiy': {
    active: [
      'You again! With the egg?! Swim softly — the hold sirens are loud enough!',
      'Unlatch the left bulkhead and ride the sunlight up!',
    ],
    done: [
      'TOO FAST! PUFFING UP IN FULL ALARM!',
      'Hold your little egg tight!',
    ],
  },
  '10:mildred': {
    active: [
      'See those golden sunbeams?! You made it back from the deepest dark!',
      'Catch the final updraft and swim home into the coral cradle!',
    ],
  },
  '10:panic_shrimps': {
    active: [
      'JOY ALARM! She brought the egg back! The cradle is warm!',
      'Glide into the turquoise sanctuary — your hatchling is ready to bloom!',
    ],
  },
  '11:kesha': {
    active: [
      'SQUAWK! Pack ice creaks overhead — watch your hatchling beside the floes!',
      "Boris's bathyscaphe is iced shut at -60m — open its hatch wheel (RMB)!",
    ],
  },
  '11:boris': {
    active: [
      'My research bathyscaphe jammed the ice shelf gate! Look how fast your fry grew!',
      'Turn the hatch wheel (RMB) and sound Call [E] — I saved a spare hydro-battery!',
    ],
    done: [
      'Bathyscaphe hatch is wide open! Glide toward the Subglacial Rift!',
      'Beware the Ice Leviathan ahead — blind in the dark, yet sharp-eared!',
    ],
  },
  '12:glafira': {
    active: [
      'The Ice Leviathan has no eyes — stay still inside crystal caves or kelp cover.',
      'Be mindful: loud Calls [E] and fast dashes draw its acoustic lunge!',
    ],
  },
  '12:young_whale': {
    active: [
      'Hoooom... The pod waits at Tide School beyond the frozen sluice!',
      'Pull the rift latch (RMB) and sing a gentle Call [E] to join my slipstream!',
    ],
    done: [
      'HOOOOM! Frozen gate lifted! Our whale pod currents carry you upward!',
      'Welcome to Tide School!',
    ],
  },
  '13:mildred': {
    active: [
      'Welcome to Tide School! Three lessons await you and your little hatchling:',
      '1) Kelp Veil stealth · 2) Slipstream surge · 3) Duet Call [E] at the Twin Gate!',
    ],
    done: [
      'Splendidly sung, mother and fry! Every Tide School lesson is complete!',
      'The Twin-Voice Gate is open — swim toward the Bone Lighthouse!',
    ],
  },
  '13:glafira': {
    active: [
      'Slip into glowing kelp cover first, then ride a luminous slipstream ring.',
      'Once both lessons shine, sound Call [E] at the Tide School Gate for a Duet!',
    ],
  },
  '14:kesha': {
    active: [
      'SQUAWK! The Bone Lighthouse went dark before the northern gale!',
      'Reach the tower base at -59m and ignite the golden dynamo (RMB)!',
    ],
    done: [
      'SQUAWK-GOLD! The Bone Lighthouse beam blazes across the sea!',
      'Ride the warm beacon updrafts up to the crown!',
    ],
  },
  '14:boris': {
    active: [
      'The whale-bone dynamo awaits a bright turquoise spark!',
      'Pull the lighthouse lever (RMB) to raise its golden beacon!',
    ],
    done: [
      'What a magnificent glow! The Bone Lighthouse shines for every shoal!',
      'If you awakened the Resonance Shrines, the Sunken Temple awaits!',
    ],
  },
  '15:mildred': {
    active: [
      'Only dedicated reef mothers ever find the Sunken Temple of Song.',
      'Swim ahead to the Heart Altar — together with your hatchling, choose your legacy.',
    ],
  },
  '15:queen_angler': {
    active: [
      'Even the abyss bows to the song you taught your hatchling.',
      'Touch the Heart Altar (RMB) to choose One Ocean Harmony or the Eternal Beacon.',
    ],
  },
};

export function getLocalizedChapterNpcText(
  chapter: number,
  npcId: string,
  isDoneOrPanic: boolean,
  lang: string,
  fallback: [string, string],
): [string, string] {
  if (lang === 'ru' || lang === 'uk' || !Number.isFinite(chapter) || typeof npcId !== 'string') {
    return fallback;
  }
  const entry = CHAPTER_5_10_NPC_LINES_EN[`${Math.trunc(chapter)}:${npcId}`];
  if (!entry) return fallback;
  if (isDoneOrPanic && entry.done) return entry.done;
  return entry.active;
}

