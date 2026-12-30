# ABYSSAL LULLABY — Аудит музыкальной системы (PHASE 0)

## 1. Текущее состояние аудиосистемы

- **Точка входа:** `src/game/audio.ts` (`UnderwaterAudio`) и `src/game/musicPlaylist.ts` (`MUSIC_TRACKS`).
- **Сторонних прямых запусков музыки в обход менеджера не найдено:** поиск `new Audio(` и `.ogg` по всему `src/` подтвердил, что единственный экземпляр `HTMLAudioElement` создаётся в `UnderwaterAudio.initMusicCarousel()`, а все UI-кнопки (`NautilusMusicPlayer.tsx` → `App.tsx` → `UnderwaterEngine.ts`) обращаются к методам `this.audio`.
- **Механизмы воспроизведения до рефакторинга:**
  - Единственный `HTMLAudioElement` (`this.musicEl`) с `preload = 'metadata'` и случайной Fisher-Yates каруселью (`playOrder` / `playCursor`) поверх **7 старых OGG-файлов**.
  - `setPaused(paused)` мгновенно меняет громкость через `computeEffectiveMusicVolume` (`duckFactor = 0.55` на паузе).
  - `setAmbientHush01(0..1)` (добавлено в ТЗ №003) плавно приглушает `musicEl.volume` до ~18% во время паузы в Главе 1.
  - Переключение трека (`selectMusicTrack` / `advanceCarousel`) выполняется **жёсткой заменой `musicEl.src`** без кроссфейда и без сохранения позиции воспроизведения предыдущей темы.
  - **Нет сюжетного/динамического состояния:** музыка вообще не реагирует на главы, комнаты, опасность (преследование кальмара), Безмолвие, вылупление малька, Бирюзовое сердце или выбор концовки.
  - **Парковка сцен (`ParkedChapterScene`):** аудиосистема глобальная на уровне `UnderwaterEngine` и не дублируется при парковке/восстановлении глав — это хорошая база для избежания утечек.
  - **Внешние обходы / Web Audio:** все SFX (`playCallPing`, `playLullabyMotif`, `playDistantLowSignal`, `playOpeningEchoResponse`, `playCreviceHookChord`) идут через общий `AudioContext` (`this.sfxGain -> this.masterGain`), не конфликтуют с `musicEl` и не перезапускают фоновый трек.

---

## 2. Инвентаризация файлов (найдены все 20 новых OGG!)

### Расположение
- **7 старых треков** уже лежат в `public/music/` (и продублированы в корне `./`): `Main Menu.ogg`, `Deep Water Horizon.ogg`, `The Sunken City.ogg`, `The Drowned Kingdom.ogg`, `Abyssal Drift.ogg`, `The Tremor of the Air.ogg`, `The Tremor of the Air2.ogg`.
- **Все 20 новых оригинальных OGG-файлов найдены в корне репозитория `./`** (но ещё **не скопированы** в `public/music/`!).
- Все 20 файлов проверены через `ffprobe`: формат **Opus, 48 000 Гц, стерео, от 69.6 с до 259.7 с** (899 КБ – 3.6 МБ, все содержат валидный контейнер `OggS`).

### Критичные особенности имён файлов (точные идентификаторы)
1. **`The Turquoise Heart  - The Heart.ogg`** — **ДВОЙНОЙ пробел** перед дефисом!
2. **`The Abyss- Dunkelheit und Tiefe.ogg`** — **отсутствует пробел** перед дефисом!
3. **`The Return - Siren's Lullaby.ogg`**, **`The Return - Siren's Lullaby - Deep Sea Reunion.ogg`**, **`The Hunter Below - The Kraken's Intelligence.ogg`**, **`The Hunter Below - The Kraken's Intelligence - Ancient Cephalopod.ogg`** — содержат **апострофы** (`'`).
4. Все имена содержат пробелы и длинные дефисные последовательности → обязателен `encodeURIComponent(file)` в `getTrackUrl(file)`.

---

## 3. Фактические ID глав, комнат и ключевых триггеров

Из `src/game/campaign.ts` (`CHAPTERS`, 15 глав):
- **Глава 1** (`DESCENT`): `ch1_reef_entry`, `ch1_squid_patrol`, `ch1_trawler_net` (вступление, потеря икринки, `openingEnvelope`, `mildred`, `ch1_anomaly_stone` → `ev_ch1_silent_second`, `shrine_ch1_shallow_choir`).
- **Глава 2** (`DESCENT`): `ch2_liner_hull`, `ch2_galley`, `ch2_pelican_gate` (`boris`, `pafnutiy`, `whale`).
- **Глава 3** (`DESCENT`): `ch3_kelp_edge`, `ch3_whisper_corridor`, `ch3_crab_outpost` (`hermit_crabs`, `glafira`).
- **Глава 4** (`DESCENT`): `ch4_ribcage_hall`, `ch4_sperm_whale`, `ch4_charybdis_gate` (`critic_crabs`, `glafira`).
- **Глава 5** (`DESCENT`): `ch5_thermal_vents`, `ch5_queen_nest` (`queen_angler`, чёрные курильщики).
- **Глава 6** (`DESCENT`): `ch6_abyss_heart` (`ch6EggReclaimed`, Бирюзовое сердце).
- **Глава 7** (`ASCENT`): `ch7_thermal_updraft`, `ch7_whale_rescue`.
- **Глава 8** (`ASCENT`): `ch8_dark_clearings`, `ch8_boris_shortcut`.
- **Глава 9** (`ASCENT`): `ch9_cabins`, `ch9_kesha_atrium`.
- **Глава 10** (`ASCENT`): `ch10_surface_sprint`, `ch10_hatchling_coral` (`hatchlingBorn` — вылупление малька!).
- **Глава 11** (`DESCENT`): `ch11_ice_shelf`, `ch11_bathyscaphe_gate`.
- **Глава 12** (`DESCENT`): `ch12_crystal_rift`, `ch12_whale_escort` (Ледяной Левиафан).
- **Глава 13** (`ASCENT`): `ch13_tide_lessons`, `ch13_duet_gate` (Школа Прилива).
- **Глава 14** (`ASCENT`): `ch14_beacon_climb`, `ch14_lighthouse_crown` (`ch14BeaconLit`, Костяной Маяк).
- **Глава 15** (`ASCENT`): `ch15_temple_nave`, `ch15_heart_altar` (`endingChoiceOpen`, `chosenEnding`: `'harmony'` — «Песнь Единого Океана», `'beacon'` — «Клятва Вечного Маяка»).

---

## 4. Риски и план безопасного рефакторинга

1. **Один `HTMLAudioElement` → резкие обрывы.** Решение: использовать **ровно два переиспользуемых `HTMLAudioElement` (A/B деки)** для плавного кроссфейда без утечек и без предзагрузки всех 20 файлов в память.
2. **Конфликт ручного плеера (`NautilusMusicPlayer`) и динамического режиссёра.** Решение: при ручном выборе трека игроком включается временный `manualOverrideTrackId` (пока игрок сам не сменит режим или не начнёт новую сцену/кнопку Auto), а список треков в UI аккуратно обновляется на **20 новых сюжетных композиций** с прокруткой (`max-h`).
3. **Угроза `SILENCE_PRESENCE` перекрыть всю игру.** Решение: использовать `The Silence` строго дозированно — во время открывающей аномалии Главы 1 (`anomaly_hush`), при исследовании камня/искажении эха (`ch1_anomaly_stone`, `ch3_whisper_corridor` тихая фаза), и с защитой от бесконечного перезапуска (`cooldown` + сохранение позиции возвращаемого трека `savedPositions`).
4. **Обратная совместимость `version: 1` сохранений.** Никакие поля `SAVE_STORAGE_KEY` не меняются; музыкальное состояние полностью вычисляется из актуального контекста игры.
5. **Отказоустойчивость при отсутствии файла.** Если любой трек выдаёт ошибку загрузки/декодирования (`error`), пишется понятное `console.warn` и выполняется безопасный переход на `fallbackTrack` без падения игры и без бесконечного цикла ретраев.
6. **Legacy 7 файлов в `public/music/`.** Сохранить их на диске нетронутыми (ничего не удаляем), но **главный саундтрек-манифест и динамический режиссёр работают исключительно с 20 новыми композициями**, как требует ТЗ.
