# Abyssal Lullaby — Музыкальная архитектура («The Ocean Has a Voice»)

## 1. Художественная концепция
Музыкальная система построена вокруг идеи, что **океан помнит и звучит как единый организм**. Все **20 оригинальных композиций** распределены строго по сюжетной и эмоциональной роли без случайного перемешивания в кампании.

- В спокойных главах звучит тихий, прозрачный пульс рифа и колыбельной.
- В бездне доминирует пустота и давление глубины — музыка не заполняет всё подряд.
- **Тишина (The Silence)** используется **дозированно**: только при её явных проявлениях и с защитным кулдауном, чтобы не превращать страх в рутину.
- **Две ветки финала** (`Song of the One Ocean` и `Vow of the Eternal Lighthouse`) разведены и никогда не звучат одновременно или заранее в обычном исследовании храма.
- **Зов (`[E]`)** не прерывает и не перезапускает музыку — он создаёт короткое «акустическое окно» (деликатное приглушение), чтобы ответ океана читался отчётливо.

---

## 2. Единая карта 20 композиций

| # | ID | Файл (точное имя в `public/music/`) | Группа | Основное назначение | Приоритет | Профиль перехода | Fallback |
|---:|---|---|---|---|---:|---|---|
| 01 | `lullaby_menu` | `The Lullaby - Magical Book Lullaby.ogg` | `THE_LULLABY` | Главное меню, экран заголовка | 7 | `menu` | `silent_reef_sanctuary` |
| 02 | `lullaby_swallows_child` | `The Lullaby - When the Ocean Swallows Your Child.ogg` | `THE_LULLABY` | Потеря икринки в прологе главы 1 (`egg_loss`) | 2 | `story_swell` | `silent_reef_sanctuary` |
| 03 | `silent_reef_sanctuary` | `The Silent Reef - Ancient Coral Sanctuary.ogg` | `THE_SILENT_REEF` | Глава 1 (спокойное исследование рифа) | 6 | `exploration` | `silent_reef_alt` |
| 04 | `silent_reef_alt` | `The Silent Reef - Ancient Coral Sanctuary - Coral Reef.ogg` | `THE_SILENT_REEF` | Глава 2, входная зона (`ch2_liner_hull`, `z > -22`) | 6 | `exploration` | `silent_reef_sanctuary` |
| 05 | `abyss_dunkelheit` | `The Abyss- Dunkelheit und Tiefe.ogg` | `THE_ABYSS` | Главы 3–5 (глубоководный спуск) | 6 | `exploration` | `abyss_leeren` |
| 06 | `abyss_leeren` | `The Abyss - Das Leeren im Wasser.ogg` | `THE_ABYSS` | Глава 2 (глубокий камбуз), Глава 4 (`ch4_ribcage_hall`), Глава 15 (неф храма) | 6 | `exploration` | `abyss_dunkelheit` |
| 07 | `silence_mimicry` | `The Silence Is Listening - Mimicry of the Deep.ogg` | `THE_SILENCE_IS_LISTENING` | Аномальный камень (гл. 1), шёпот коридора (`ch3_whisper_corridor`) с кулдауном | 3 | `silence` | `abyss_dunkelheit` |
| 08 | `silence_the_silence` | `The Silence Is Listening - Mimicry of the Deep - The Silence.ogg` | `THE_SILENCE_IS_LISTENING` | Тишина пролога (`anomaly_hush`), разлом главы 1 (`crevice_hook`) | 3 | `silence` | `silence_mimicry` |
| 09 | `turquoise_heart` | `The Turquoise Heart  - The Heart.ogg` | `THE_TURQUOISE_HEART` | Глава 6 — приближение к Бирюзовому Сердцу | 5 | `exploration` | `abyss_dunkelheit` |
| 10 | `turquoise_heart_luminous` | `The Turquoise Heart - The Heart - Luminous Relic of the Deep.ogg` | `THE_TURQUOISE_HEART` | Глава 6 — пробуждение/возвращение Сердца (`ch6EggReclaimed`) | 2 | `story_swell` | `turquoise_heart` |
| 11 | `return_sirens_lullaby` | `The Return - Siren's Lullaby.ogg` | `THE_RETURN` | Главы 7–10 — восхождение и возвращение к свету | 6 | `exploration` | `silent_reef_sanctuary` |
| 12 | `return_reunion` | `The Return - Siren's Lullaby - Deep Sea Reunion.ogg` | `THE_RETURN` | Глава 10/11 — рождение малыша (`hatchlingBorn`) | 2 | `story_swell` | `return_sirens_lullaby` |
| 13 | `frozen_beneath_sheets` | `The Frozen Ocean - Beneath Frozen Sheets.ogg` | `THE_FROZEN_OCEAN` | Главы 11, 13, 14 — дрейф подо льдом | 6 | `exploration` | `abyss_dunkelheit` |
| 14 | `frozen_deep_ice_cap` | `The Frozen Ocean - Beneath Frozen Sheets - Deep Under the Ice Cap.ogg` | `THE_FROZEN_OCEAN` | Глава 12 — Ледяной Левиафан и глубокий лёд | 5 | `exploration` | `frozen_beneath_sheets` |
| 15 | `hunter_krakens_intel` | `The Hunter Below - The Kraken's Intelligence.ogg` | `THE_HUNTER_BELOW` | Тревога/погоня в обычных главах | 4 | `danger` | `abyss_dunkelheit` |
| 16 | `hunter_ancient_cephalopod` | `The Hunter Below - The Kraken's Intelligence - Ancient Cephalopod.ogg` | `THE_HUNTER_BELOW` | Тревога/погоня в кульминационных главах 5, 6, 9, 15 | 4 | `danger` | `hunter_krakens_intel` |
| 17 | `song_one_ocean_prep` | `Song of the One Ocean - Lullaby of the Abyss.ogg` | `SONG_OF_THE_ONE_OCEAN` | Глава 15 — алтарь выбора финала (`ch15_heart_altar` / `endingChoiceOpen`) | 5 | `story_swell` | `abyss_leeren` |
| 18 | `song_reconciliation` | `Song of the One Ocean - Lullaby of the Abyss - Song of the Deep Reconciliation.ogg` | `SONG_OF_THE_ONE_OCEAN` | Финал и эпилог ветки `harmony` | 1 | `finale` | `song_one_ocean_prep` |
| 19 | `eternal_for_sacrifice` | `The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby For A Sacrifice.ogg` | `THE_ETERNAL_LIGHTHOUSE` | Глава 14 — зажжённый маяк / канун обета | 5 | `story_swell` | `frozen_beneath_sheets` |
| 20 | `eternal_living_sacrifice` | `The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby of the Living Sacrifice.ogg` | `THE_ETERNAL_LIGHTHOUSE` | Финал и эпилог ветки `beacon` | 1 | `finale` | `eternal_for_sacrifice` |

*(В именах файлов сохранены оригинальные особенности: двойной пробел перед `-` в `The Turquoise Heart  - The Heart.ogg`, отсутствие пробела перед `-` в `The Abyss- Dunkelheit und Tiefe.ogg` и апострофы в `Siren's` / `Kraken's`.)*

---

## 3. 12 состояний музыкального директора (`MusicStateId`)
1. `MENU`
2. `EXPLORATION`
3. `DEEP_ABYSS`
4. `SILENCE_PRESENCE`
5. `TURQUOISE_HEART`
6. `RETURN`
7. `REUNION`
8. `FROZEN_OCEAN`
9. `HUNT`
10. `FINAL_RECONCILIATION`
11. `FINAL_SACRIFICE`
12. `EPILOGUE`

## 4. Лестница приоритетов (1 = высший, 7 = низший)
1. **Финал / Эпилог** (`chosenEnding === 'harmony' | 'beacon'`).
2. **Ключевые сюжетные события** (потеря икринки, пробуждение Бирюзового Сердца, рождение малыша).
3. **Дозированное проявление Тишины** (`anomaly_hush`, разлом гл. 1, камень аномалии и коридор шёпота гл. 3 с кулдауном `28.0 с`).
4. **Охота / Опасность** (`telegraph` / `dash` + удержание после выхода `HUNT_EXIT_HOLD_SEC = 3.2 с`).
5. **Особые зоны / Подготовка к выбору** (глава 6, глава 12, корона маяка гл. 14, алтарь гл. 15).
6. **Базовое исследование главы/комнаты**.
7. **Главное меню (`MENU`)**.

## 5. Профили переходов (двухдековый кроссфейд A/B)

| Профиль | Fade-out (с) | Fade-in (с) | Возврат к сохранённой позиции |
|---|---:|---:|---|
| `menu` | 2.2 | 2.4 | Да |
| `exploration` | 3.0 | 3.2 | Да |
| `danger` | 1.1 | 1.35 | Нет |
| `danger_exit` | 4.0 | 4.4 | Да |
| `silence` | 2.6 | 2.4 | Да |
| `story_swell` | 2.4 | 2.8 | Нет |
| `finale` | 3.6 | 4.0 | Нет |

## 6. Пространство для Тишины и Зова `[E]`
- **`ambientHush01` (пролог главы 1):** мягко приглушает музыку до множителя `1 - hush01 * 0.82` во время аномального затишья (`anomaly_hush`). В остальных главах автоматически сбрасывается в `0`.
- **`callSpaceDuck01` (Зов `[E]`):** `computeCallMusicDuck01(callWaveActive, echoTimer)` возвращает значение в диапазоне `0..0.22` (максимум ~10% дополнительного приглушения громкости музыки на выходе `1 - duck01 * 0.45`), оставляя трек на той же позиции и не перезапуская его.
- **Ручной выбор игрока:** выбор трека в плеере (`NautilusMusicPlayer`) включает `manualOverrideActive = true`, позволяя свободно прослушать любой из 20 треков. Переход в игру, новая игра, следующая глава или возврат в меню автоматически снимают ручной перехват (`clearManualMusicOverride()`).
- **Режим без звука (`muted`):** гарантирует строгий `0` на **обеих** деках A и B.
