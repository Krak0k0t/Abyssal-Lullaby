# Abyssal Lullaby — Отчёт о реализации ТЗ №004 («Три Голоса» и «Память Океана»)

## 1. Краткий итог
Механика Зова (`Call [E]`) расширена в систему **«Три Голоса»** (`whisper`, `resonance`, `cry`) с детерминированной **«Памятью Океана»** (`Ocean Memory`), единым шлюзом проверки перезарядки и вертикальным срезом в Главе 1. Существующие движки (`UnderwaterEngine`, `audio`, `musicDirector`, `save`) расширены без переписывания и без создания второго аудиодвижка.

## 2. Карта затронутых файлов
- **Новые модули:**
  - `src/game/oceanMemory.ts` — чистый реестр событий `Ocean Memory` (`unique` и `cooldown_limited`), санитизация, анти-фарм, детерминированный `mergeOceanMemory` и дискретные флаги `getCh1ReefMemoryFlags`.
  - `src/game/threeVoices.ts` — спецификации трёх голосов (`SONG_VOICES`), органическая разблокировка (`evaluateOrganicVoiceUnlocks`), безопасный выбор/цикл (`sanitizeUnlockedVoices`, `sanitizeActiveVoice`, `cycleSongVoice`), единый расчёт перезарядки (`resolveVoiceCooldownSec`).
  - `src/game/oceanMemory.test.ts` — модульные тесты `Ocean Memory`.
  - `src/game/threeVoices.test.ts` — модульные тесты `Three Voices` и `computeCallMusicDuck01`.
- **Изменённые модули:**
  - `src/game/campaign.ts` — опциональные поля `activeVoice`, `unlockedVoices`, `oceanMemory` в `CampaignState`.
  - `src/game/save.ts` — сохранена совместимость с `SAVE_STORAGE_KEY = 'deep_fish_campaign_save_v1'` и `version: 1`; добавлены опциональные поля `activeVoice`, `unlockedVoices`, `oceanMemory`, санитизация и слияние.
  - `src/game/audio.ts` — добавлены `playVoicePing(voice, phase)` (3 различных WebAudio-тембра), `playVoiceUnlockChime(voice)` и `playOceanMemoryChime()`. `playCallPing` делегирует в `playVoicePing('resonance', phase)`. Музыкальный трек не перезапускается.
  - `src/game/musicDirector.ts` — `computeCallMusicDuck01` принимает `voice` и формирует разное по глубине акустическое «окно» (`whisper: 0.14`, `resonance: 0.22`, `cry: 0.25`) без смены и перезапуска трека.
  - `src/game/i18n.ts` — добавлено 18 ключей локализации EN/RU (`UK` наследует через `makeLocale`).
  - `src/game/UnderwaterEngine.ts` — управление удержанием `E` (320 мс → колесо выбора без случайного Зова), `1`/`2`/`3`, `Q`, `Shift + Wheel`, опрос геймпада (`LB`/`RB`/`Y`), единый шлюз перезарядки, органическая разблокировка и реакции объектов Главы 1.
  - `src/App.tsx`, `src/components/HUD.tsx`, `src/components/DesktopControls.tsx`, `src/components/MobileControls.tsx` — отображение активного голоса, компактная панель `voice-selector-bar` и мобильная кнопка переключения `touch-voice-cycle-btn`.

## 3. Дизайн «Трёх Голосов»
| Голос | Символ | Радиус | Множитель тревоги хищника | Частицы | Множитель КД | Акустический тембр |
|---|---|---|---|---|---|---|
| **Whisper** (`◦`) | `◦` | 12 м | `0.22×` | 6 | `0.65×` | Высокочастотный кристаллический шёпот |
| **Resonance** (`◎`) | `◎` | 22 м | `0.72×` | 16 | `1.00×` | Тёплая квинта |
| **Cry** (`◈`) | `◈` | 38 м | `2.10×` | 28 | `1.35×` | Резкий низкий sawtooth-импульс с саб-ударом |

- **Разблокировка:** `Whisper` доступен со старта. `Resonance` открывается органически при первом эхе, Поющем камне или Милдред. `Cry` открывается при входе в глубокий коридор патруля (`z <= -40`) или в старых сохранениях с `chapter >= 2`.
- **Единый шлюз перезарядки (исправление обхода `triggerEchoScan`):** ранее `triggerEchoScan()` мог проигрывать звук и запускать волну в обход кулдауна. Теперь `triggerEchoScan()` строго делегирует в `this.triggerCall()`. Функция `resolveVoiceCooldownSec` гарантирует жёсткий нижний порог `15 с` в фазе `ASCENT` для любого голоса (включая `Whisper`).

## 4. «Память Океана» (`Ocean Memory`)
- Реализована **без шкалы кармы** и без бесконечно фармимых очков.
- Зарегистрировано 13 дискретных событий (`unique` с `maxCount: 1` и `cooldown_limited` с жёстким потолком `maxCount` и `cooldownSec`).
- Невалидные, `NaN`, отрицательные и неизвестные поля безопасно отфильтровываются в `sanitizeOceanMemory`.
- При сохранении выполняется детерминированное объединение `mergeOceanMemory`.

## 5. Вертикальный срез Главы 1
- **Поющий камень (Singing Stone):** `Whisper` обнаруживает сигнал и открывает `Resonance`; `Resonance` пробуждает камень (Archive #01); `Cry` сотрясает камень без получения улики.
- **Милдред (Mildred):** `Whisper` ловит пульс и открывает `Resonance`; `Resonance` устанавливает связь (`mildred_archive`); `Cry` пугает её (уход в укрытие, `panicCount++`, запись `ch1_mildred_startled`).
- **Ракетный кальмар (Rocket Squid):** `Whisper` тихо отслеживает след (`0.22×`); `Resonance` мягко отвлекает кальмара в сторону от игрока через реальные поля `distractedUntil` / `distractTarget` (если он не в рывке `dash`); `Cry` привлекает внимание хищника к позиции игрока (`distractTarget = playerPos`), а **не** является универсальным станом босса.
- **Стайка рифовых рыб (Reef Fish School):** `Resonance` успокаивает и подтягивает к игроку; `Cry` разгоняет стайку в стороны.

## 6. Что исправлено в финальной проверке
Во время `tsc --noEmit` выявлены и устранены 2 ошибки:
1. `src/components/MobileControls.tsx`: сужение типа значения по умолчанию `unlockedVoices = ['whisper'] as SongVoiceId[]`.
2. `src/game/UnderwaterEngine.ts`: заменены обращения к несуществующему `this.squid.alertTimer` на реальные поля ИИ из `SquidEntity` (`distractedUntil`, `distractTarget`, `stateTimer`).

## 7. Результаты автоматических проверок
- **Модульные тесты** (`npx --yes tsx --test src/game/*.test.ts`): **168 / 168 пройдено** (`0 fail`, `0 skipped`), включая новые тесты `oceanMemory.test.ts` и `threeVoices.test.ts`.
- **Сборка** (`compile_applet`): **успешно** (`Build succeeded`).
- **Типы и линтинг** (`lint_applet` / `tsc --noEmit`): **0 ошибок**.
- **Проверка в headless-браузере (`playwright-cli` на `http://localhost:3000`):**
  - Свежая Глава 1: кнопка Зова отображает `◦Whisper [E] · Ready`, панель голосов скрыта.
  - Удержание `KeyE` 480 мс: открывается `voice-selector-bar` (`1 Whisper` активен, `2 Locked`, `3 Locked` отключены), случайный Зов **не** срабатывает; отпускание закрывает панель без выстрела.
  - Короткое нажатие `KeyE`: срабатывает `Whisper`, приходит эхо, органически открывается `Resonance` (тост: `New Voice awakened: Resonance...`), уходит в перезарядку (`2.5s`).
  - Спам `KeyE` во время перезарядки не сбрасывает таймер (`1.9s → 1.8s`).
  - `Digit1` переключает на `Whisper` (`0.9s`), `KeyQ` возвращает на `Resonance` (`1.8s`) без запуска Зова.
  - Старое сохранение `version: 1` (`deep_fish_campaign_save_v1`, `highestChapter: 2`, без новых полей): успешно загружает Главу 2, автоматически открывает все 3 голоса (`1 Whisper`, `2 Resonance`, `3 Cry`), активен `Resonance`.
  - `Digit3` выбирает `Cry` (`◈Cry [E] · Ready`), короткое нажатие `KeyE` запускает `Cry` с повышенной перезарядкой (`3.4s`).
  - Консоль браузера: **0 errors, 0 warnings**.

## 8. Честные ограничения (не проверено автоматически)
- **Физический геймпад** (`LB`/`RB`/`Y`): код опроса реализован, но физический контроллер в контейнере отсутствует — требуется ручная проверка.
- **Реальное сенсорное устройство**: кнопка `touch-voice-cycle-btn` скомпилирована и типизирована, но мультитач/виброотклик на телефоне не проверялись физически.
- **Субъективное звучание и баланс микса**: тембры `Whisper`/`Resonance`/`Cry` и глубина дакинга музыки реализованы через WebAudio, но в headless-среде невозможна слуховая оценка громкости и чистоты переходов.
- **Неизменность активного трека в DOM во время игры**: в headless-проверке селектор `hud-music-playlist-btn` вернул `null` на экране геймплея; отсутствие перезапуска музыки подтверждено статически по коду `musicDirector.ts` и `audio.ts` (метод выбора голоса не обращается к смене трека).
