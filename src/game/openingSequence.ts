import type { ChapterId } from './campaign';
import type { LanguageId } from './i18n';

export type OpeningMode = 'full' | 'short_restart' | 'skip';

export type OpeningBeatId =
  | 'inactive'
  | 'calm'
  | 'anomaly_hush'
  | 'anomaly_recover'
  | 'egg_loss'
  | 'active_search';

export interface OpeningEnvelope {
  beat: OpeningBeatId;
  hush01: number;
  lightDim01: number;
  fogBoost01: number;
  shoalTimeScale: number;
  silhouetteAlpha01: number;
  silhouetteProgress01: number;
  heroGlowBoost01: number;
  eggProgress01: number;
  eggVisible: boolean;
  creviceHookReady: boolean;
}

export interface SilenceArchiveEvidence {
  id: string;
  chapter: ChapterId;
  linkedRelicId?: string;
  linkedShrineId?: string;
  tintHex: string;
  text: Record<'en' | 'ru' | 'uk', { title: string; summary: string; question: string }>;
}

export const CH1_ANOMALY_STONE_POS = {
  x: -6.2,
  z: -26.0,
} as const;

export const CH1_ANOMALY_STONE_INTERACT_RADIUS = 8.5;
export const CH1_CREVICE_HOOK_Z = -72.0;
export const CH1_OPENING_LOW_SIGNAL_SEC = 5.2;
export const CH1_OPENING_LOSS_CUE_SEC = 13.8;
export const CH1_OPENING_COMPLETE_SEC = 26.5;

export const CH1_EVIDENCE_SILENT_SECOND_ID = 'ev_ch1_silent_second';
export const CH1_EVIDENCE_CHOIR_ECHO_ID = 'ev_ch1_choir_echo';
export const CH1_EVIDENCE_COMPASS_LINK_ID = 'ev_ch1_brass_note';
export const CH1_EVIDENCE_STONE_SECOND_ECHO_ID = 'ev_ch1_stone_second_echo';
export const CH1_EVIDENCE_MILDRED_REFLECTION_ID = 'ev_ch1_mildred_reflection';
export const CH12_EVIDENCE_MEMORY_BENEATH_ICE_ID = 'ev_ch12_memory_beneath_ice';

export const SILENCE_ARCHIVE_EVIDENCE: ReadonlyArray<SilenceArchiveEvidence> = [
  {
    id: CH1_EVIDENCE_SILENT_SECOND_ID,
    chapter: 1,
    tintHex: '#7deef0',
    text: {
      en: {
        title: 'Evidence #01: The Silent Second',
        summary:
          'A cracked reef tuning-stone caught a brief low pulse that turned the shoal backwards and answered Mama Fish’s call.',
        question: 'Who is humming beneath the reef—and why did it recognize your voice?',
      },
      ru: {
        title: 'Улика №01: Секунда глухой воды',
        summary:
          'Треснувший рифовый камень поймал короткий низкий импульс: косяк резко сменил курс, а глубины отозвались на зов Рыбки-мамы.',
        question: 'Кто гудит под рифом — и почему он узнал твой голос?',
      },
      uk: {
        title: 'Доказ №01: Секунда глухої води',
        summary:
          'Тріснутий рифовий камінь зловив короткий низький імпульс: зграя різко змінила курс, а глибини відповіли на поклик Рибки-мами.',
        question: 'Хто гуде під рифом — і чому він упізнав твій голос?',
      },
    },
  },
  {
    id: CH1_EVIDENCE_CHOIR_ECHO_ID,
    chapter: 1,
    linkedShrineId: 'shrine_ch1_shallow_choir',
    tintHex: '#ffe299',
    text: {
      en: {
        title: 'Linked Echo: Broken Grotto Choir',
        summary:
          'The shallow choir shrine keeps singing its opening note, but the answer from the abyss arrives half a beat too late.',
        question: 'What tore the chorus out of sync?',
      },
      ru: {
        title: 'Связанное эхо: Оборванный хор грота',
        summary:
          'Святыня мелкого грота всё ещё тянет первую ноту, но ответ из бездны приходит на полтакта позже.',
        question: 'Что разорвало хор и сбило его ритм?',
      },
      uk: {
        title: 'Пов’язане відлуння: Обірваний хор грота',
        summary:
          'Святиня мілкого грота ще тягне першу ноту, але відповідь із безодні приходить на півтакту пізніше.',
        question: 'Що розірвало хор і збило його ритм?',
      },
    },
  },
  {
    id: CH1_EVIDENCE_COMPASS_LINK_ID,
    chapter: 1,
    linkedRelicId: 'relic_ch1_compass',
    tintHex: '#f5cf6e',
    text: {
      en: {
        title: 'Linked Relic: Drozd Brass Note',
        summary:
          'An old brass compass inside the reef vibrates toward the abyssal crevice—not magnetic north.',
        question: 'Why does human brass hear the broken song?',
      },
      ru: {
        title: 'Связанная реликвия: Латунная нота Дрозда',
        summary:
          'Старый латунный компас у рифа дрожит не на север, а в сторону бездонной расщелины.',
        question: 'Почему старая латунь слышит оборванную песню?',
      },
      uk: {
        title: 'Пов’язана реліквія: Латунна нота Дрозда',
        summary:
          'Старий латунний компас біля рифа тремтить не на північ, а в бік безодні.',
        question: 'Чому стара латунь чує обірвану пісню?',
      },
    },
  },
  {
    id: CH1_EVIDENCE_STONE_SECOND_ECHO_ID,
    chapter: 1,
    tintHex: '#8ce8ff',
    text: {
      en: {
        title: 'Evidence #02: The Missing Fifth',
        summary:
          'After the tuning-stone spoke, a second echo answered from empty water nearby—missing its upper harmonic and ignored by every passing fish.',
        question: 'Why did it repeat the stone inaccurately? And what was it trying to call back?',
      },
      ru: {
        title: 'Улика №02: Пропавшая квинта',
        summary:
          'После настоящего отклика камня рядом из пустой воды пришло второе эхо — без верхней гармоники, и рыбы его даже не заметили.',
        question: 'Почему оно ошиблось в звучании? И кого оно пыталось позвать?',
      },
      uk: {
        title: 'Доказ №02: Зникла квінта',
        summary:
          'Після справжньої відповіді каменя поруч із порожньої води прийшло друге відлуння — без верхньої гармоніки, і риби його не помітили.',
        question: 'Чому воно помилилося у звучанні? І кого намагалося покликати?',
      },
    },
  },
  {
    id: CH1_EVIDENCE_MILDRED_REFLECTION_ID,
    chapter: 1,
    tintHex: '#9fdcff',
    text: {
      en: {
        title: 'Evidence #03: Borrowed Lullaby',
        summary:
          'A reflection of Grandma Mildred’s call drifted across the far reef edge where no jellyfish swims. When tested with Resonance, it left no second answer.',
        question: 'How does the water remember Mildred’s voice without her—and does it know it is only repeating?',
      },
      ru: {
        title: 'Улика №03: Чужая колыбельная',
        summary:
          'Отражение голоса бабушки Милдред звучало у дальнего края рифа, где нет ни одной медузы. На Резонанс оно не смогло ответить второй нотой.',
        question: 'Откуда вода помнит голос Милдред — и понимает ли она, что лишь повторяет его?',
      },
      uk: {
        title: 'Доказ №03: Чужа колискова',
        summary:
          'Відлуння голосу бабусі Мілдред звучало біля дальнього краю рифу, де немає медуз. На Резонанс воно не змогло відповісти другою нотою.',
        question: 'Звідки вода пам’ятає голос Мілдред — і чи розуміє вона, що лише повторює його?',
      },
    },
  },
  {
    id: CH12_EVIDENCE_MEMORY_BENEATH_ICE_ID,
    chapter: 12,
    linkedRelicId: 'relic_ch12_prism',
    tintHex: '#b2f2ff',
    text: {
      en: {
        title: 'Polar Trace: A Song It Never Heard',
        summary:
          'Beneath the ice cap, a false echo wove together the Young Whale’s harmonic and a fragment of Quiet Reef’s lullaby—sharper and closer than any reef mimicry.',
        question: 'If the Silence is not the absence of the Song, what part of the ocean is still trapped inside it?',
      },
      ru: {
        title: 'Полярный след: Песня, которой здесь не было',
        summary:
          'Подо льдом ложное эхо сплело голос Китёнка с мотивом Тихого рифа — точнее и тоньше, чем любые отражения у берега.',
        question: 'Если Безмолвие — не отсутствие Песни, какая часть океана всё ещё звучит внутри него?',
      },
      uk: {
        title: 'Полярний слід: Пісня, якої тут не було',
        summary:
          'Під льодом хибне відлуння сплело голос Китеняти з мотивом Тихого рифу — точніше й тонше, ніж будь-які віддзеркалення біля берега.',
        question: 'Якщо Безмовність — не відсутність Пісні, яка частина океану досі звучить усередині неї?',
      },
    },
  },
];

export function getArchiveEvidenceText(
  evidence: SilenceArchiveEvidence,
  lang: LanguageId | string,
): { title: string; summary: string; question: string } {
  if (lang === 'ru') return evidence.text.ru;
  if (lang === 'uk') return evidence.text.uk;
  return evidence.text.en;
}

export function resolveArchiveEvidenceIds(
  storedIds: ReadonlyArray<string> | undefined,
  collectedRelicIds: ReadonlyArray<string> | undefined,
  awakenedShrineIds: ReadonlySet<string> | ReadonlyArray<string> | undefined,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (id: string) => {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  };
  if (storedIds) {
    for (let i = 0; i < storedIds.length; i++) {
      const id = storedIds[i];
      if (typeof id === 'string' && id.length > 0) add(id);
    }
  }
  const hasRelic = (id: string) =>
    collectedRelicIds ? collectedRelicIds.includes(id) : false;
  const hasShrine = (id: string) => {
    if (!awakenedShrineIds) return false;
    if (awakenedShrineIds instanceof Set) return awakenedShrineIds.has(id);
    return (awakenedShrineIds as ReadonlyArray<string>).includes(id);
  };

  for (let i = 0; i < SILENCE_ARCHIVE_EVIDENCE.length; i++) {
    const ev = SILENCE_ARCHIVE_EVIDENCE[i];
    if (ev.linkedRelicId && hasRelic(ev.linkedRelicId)) add(ev.id);
    if (ev.linkedShrineId && hasShrine(ev.linkedShrineId)) add(ev.id);
  }
  return out;
}

export function appendArchiveEvidenceId(
  current: ReadonlyArray<string> | undefined,
  newId: string,
): { ids: string[]; added: boolean } {
  const out: string[] = [];
  let exists = false;
  if (current) {
    for (let i = 0; i < current.length; i++) {
      const id = current[i];
      if (id === newId) exists = true;
      if (!out.includes(id)) out.push(id);
    }
  }
  if (!exists && newId.length > 0) {
    out.push(newId);
    return { ids: out, added: true };
  }
  return { ids: out, added: false };
}

export function shouldRunOpeningSequence(params: {
  chapter: ChapterId;
  savedHighestChapter: number;
  ch1OpeningCompleted: boolean;
  isRestart: boolean;
}): OpeningMode {
  if (params.chapter !== 1) return 'skip';
  if (params.savedHighestChapter > 1 || params.ch1OpeningCompleted) {
    return params.isRestart ? 'short_restart' : 'skip';
  }
  return params.isRestart ? 'short_restart' : 'full';
}

function clamp01(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function createEmptyOpeningEnvelope(): OpeningEnvelope {
  return {
    beat: 'inactive',
    hush01: 0,
    lightDim01: 0,
    fogBoost01: 0,
    shoalTimeScale: 1,
    silhouetteAlpha01: 0,
    silhouetteProgress01: 0,
    heroGlowBoost01: 0,
    eggProgress01: 1,
    eggVisible: true,
    creviceHookReady: true,
  };
}

export function computeOpeningEnvelope(
  rawElapsedSec: number,
  mode: OpeningMode,
  out: OpeningEnvelope = createEmptyOpeningEnvelope(),
): OpeningEnvelope {
  const t = Number.isFinite(rawElapsedSec) && rawElapsedSec > 0 ? rawElapsedSec : 0;

  if (mode === 'skip') {
    out.beat = 'inactive';
    out.hush01 = 0;
    out.lightDim01 = 0;
    out.fogBoost01 = 0;
    out.shoalTimeScale = 1;
    out.silhouetteAlpha01 = 0;
    out.silhouetteProgress01 = 0;
    out.heroGlowBoost01 = 0;
    out.eggProgress01 = 1;
    out.eggVisible = true;
    out.creviceHookReady = true;
    return out;
  }

  if (mode === 'short_restart') {
    const dur = 4.6;
    if (t < dur) {
      out.beat = 'egg_loss';
      out.eggProgress01 = smoothstep01(t / dur);
    } else {
      out.beat = 'active_search';
      out.eggProgress01 = 1;
    }
    out.hush01 = 0;
    out.lightDim01 = 0;
    out.fogBoost01 = 0;
    out.shoalTimeScale = 1;
    out.silhouetteAlpha01 = 0;
    out.silhouetteProgress01 = 0;
    out.heroGlowBoost01 = t < 2.2 ? Math.sin((t / 2.2) * Math.PI) * 0.45 : 0;
    out.eggVisible = true;
    out.creviceHookReady = true;
    return out;
  }

  // Full opening timeline (non-blocking; player keeps full control)
  if (t < 3.4) {
    out.beat = 'calm';
  } else if (t < 11.4) {
    out.beat = 'anomaly_hush';
  } else if (t < 14.8) {
    out.beat = 'anomaly_recover';
  } else if (t < CH1_OPENING_COMPLETE_SEC) {
    out.beat = 'egg_loss';
  } else {
    out.beat = 'active_search';
  }

  // Music hush & reef dimming peak cleanly during anomaly_hush (3.4 -> 11.4s)
  const hushIn = smoothstep01((t - 3.4) / 1.9);
  const hushOut = 1 - smoothstep01((t - 9.8) / 3.4);
  const hushEnv = t >= 3.4 && t <= 13.2 ? clamp01(hushIn * hushOut) : 0;
  out.hush01 = hushEnv;
  out.lightDim01 = hushEnv * 0.62;
  out.fogBoost01 = hushEnv * 0.16;

  // Shoal slows down, pauses, then briefly reverses before recovering
  if (t >= 3.2 && t <= 13.8) {
    const slowIn = smoothstep01((t - 3.2) / 1.5);
    const revOut = 1 - smoothstep01((t - 10.6) / 3.2);
    out.shoalTimeScale = 1.0 - 1.48 * clamp01(slowIn * revOut);
  } else {
    out.shoalTimeScale = 1.0;
  }

  // Distant unreadable horizon silhouette glides across far fog (4.8 -> 12.6s)
  if (t >= 4.8 && t <= 12.6) {
    const p = (t - 4.8) / (12.6 - 4.8);
    const fadeIn = smoothstep01(p / 0.24);
    const fadeOut = 1 - smoothstep01((p - 0.7) / 0.3);
    out.silhouetteAlpha01 = clamp01(fadeIn * fadeOut * 0.92);
    out.silhouetteProgress01 = clamp01(p);
  } else {
    out.silhouetteAlpha01 = 0;
    out.silhouetteProgress01 = t > 12.6 ? 1 : 0;
  }

  // Mama Fish's lure pulses gently in involuntary answer to the distant low signal (~5.2s)
  if (t >= 5.0 && t <= 9.6) {
    const pulseP = (t - 5.0) / 4.6;
    const wave = 0.5 + 0.5 * Math.sin(pulseP * Math.PI * 3.0 - Math.PI * 0.5);
    const fade = Math.sin(pulseP * Math.PI);
    out.heroGlowBoost01 = clamp01(wave * fade * 1.15);
  } else if (t >= 13.8 && t <= 16.5) {
    const p2 = (t - 13.8) / 2.7;
    out.heroGlowBoost01 = clamp01(Math.sin(p2 * Math.PI) * 0.65);
  } else {
    out.heroGlowBoost01 = 0;
  }

  // Egg hovers visibly nearby during calm & hush, then drifts slowly toward the abyssal crevice
  if (t < 12.4) {
    out.eggProgress01 = clamp01((t / 12.4) * 0.045);
  } else if (t < CH1_OPENING_COMPLETE_SEC) {
    const driftP = (t - 12.4) / (CH1_OPENING_COMPLETE_SEC - 12.4);
    out.eggProgress01 = 0.045 + Math.pow(smoothstep01(driftP), 1.12) * 0.955;
  } else {
    out.eggProgress01 = 1;
  }
  out.eggVisible = true;
  out.creviceHookReady = t >= 12.4;
  return out;
}

export function computeEchoTrailIntensity(
  callAgeSec: number,
  maxDurationSec = 6.2,
): number {
  if (!Number.isFinite(callAgeSec) || callAgeSec < 0 || maxDurationSec <= 0) {
    return 0;
  }
  if (callAgeSec >= maxDurationSec) return 0;
  const fadeIn = smoothstep01(callAgeSec / 0.35);
  const fadeOut = 1 - smoothstep01((callAgeSec - maxDurationSec * 0.45) / (maxDurationSec * 0.55));
  return clamp01(fadeIn * fadeOut);
}

export function computeCh1CallPredatorAlertMult(
  playerZ: number,
  callSonarTimer: number,
): number {
  if (!Number.isFinite(playerZ) || !Number.isFinite(callSonarTimer) || callSonarTimer <= 0) {
    return 1.0;
  }
  if (playerZ > -20 || playerZ < -60) return 1.0;
  const boost01 = clamp01(callSonarTimer / 2.8);
  return 1.0 + boost01 * 0.42;
}

export function isPointNearCh1AnomalyStone(
  pos: { x: number; z: number },
  radius: number = CH1_ANOMALY_STONE_INTERACT_RADIUS,
): boolean {
  const dx = pos.x - CH1_ANOMALY_STONE_POS.x;
  const dz = pos.z - CH1_ANOMALY_STONE_POS.z;
  return dx * dx + dz * dz <= radius * radius;
}
