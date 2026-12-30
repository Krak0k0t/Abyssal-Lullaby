# Отчёт о реализации ТЗ №003 — «THE FIRST CALL»

## 1. Изменённые и созданные файлы

### Новые файлы
- `src/game/openingSequence.ts` — чистый конечный автомат начала Главы 1 (`calm` → `anomaly_hush` → `anomaly_recover` → `egg_loss` → `active_search`), огибающие приглушения музыки/света/реверса косяка/силуэта/отклика фонарика, кривая следа эха, эскалация слуха кальмара в Главе 1, метаданные Архива Безмолвия (Улика №01 + автосвязи со святыней и реликвией), gating для старых сохранений.
- `src/game/openingSequence.test.ts` — 7 unit-тестов (все фазы таймлайна, совместимость со старыми сохранениями `version: 1`, защита от `NaN`/отрицательного времени, эхо-след, слух кальмара, зона камня, дедупликация улик).
- `src/game/environment/OpeningProps.ts` — 3 процедурных 3D-ассета (многосоставные, с деформацией и повторным использованием процедурных текстур, корректным `dispose()`):
  1. `createHorizonLeviathanSilhouette()` — дальний нечитаемый силуэт за туманом (5 деформированных сегментов тела, вытянутые `ExtrudeGeometry`-крылья, 6 спинных пластин, раздвоенный хвостовой плавник, 4 тусклые дуги жабр на `TubeGeometry`).
  2. `createCh1AnomalyStoneRig()` — интерактивный «Поющий камень рифа» (основание `createSculptedBoulderGeometry`, центральный монолит `LatheGeometry` с вертексным цветом и шумом, кристалл-сердечник, 2 латунные акустические дуги `TubeGeometry`, 3 орбитальных осколка, 4 коралловых нароста, 2 рассинхронизированных светящихся кольца).
  3. `createEchoMemoryTrailRig()` — лёгкий след памяти вдоль пути икринки (2 кривые `TubeGeometry` + `InstancedMesh` из 36 каплевидных частиц).
- `ABYSSAL_LULLABY_OPENING_DESIGN.md` — описание сценария, режиссуры, аудио/света, Архива Безмолвия и совместимости.
- `ABYSSAL_LULLABY_OPENING_IMPLEMENTATION_REPORT.md` — данный отчёт.

### Изменённые файлы
- `src/game/campaign.ts` — добавлены опциональные поля `archiveEvidenceIds?: string[]` и `ch1OpeningCompleted?: boolean` в `CampaignState` и `createCampaignState`.
- `src/game/save.ts` — сохранена обратная совместимость `version: 1` (`SAVE_STORAGE_KEY = 'deep_fish_campaign_save_v1'`), добавлены чтение/слияние/восстановление `archiveEvidenceIds` и `ch1OpeningCompleted`.
- `src/game/audio.ts` — добавлен неразрушающий множитель приглушения `setAmbientHush01(0..1)` поверх текущего OGG-плейлиста (без удаления и замены треков) и 3 процедурных Web Audio сигнала: `playDistantLowSignal()`, `playOpeningEchoResponse()`, `playCreviceHookChord()`.
- `src/game/i18n.ts` — добавлены короткие поэтичные ключи `EN` и `RU` для открытия Главы 1, аномалии, реакции Милдред, угрозы кальмара, Архива Безмолвия и финального крючка у расщелины. Остальные языки безопасно наследуют `EN` через `makeLocale`.
- `src/game/UnderwaterEngine.ts` — интеграция `openingSequence` и 3 новых ригов в Главу 1, парковка/восстановление/очистка в `ParkedChapterScene` и `dispose()`, привязка `shoalTimeUniform` и `ambientFishSchool` к демпфированным часам `shoalClockSec`, затухание каустик/лучей/тумана в момент паузы, отклик фонарика, новый диалог Милдред при первой встрече в Главе 1, интерактивность `ch1_anomaly_stone` через клик и `[E] Зов`, усиление слуха кальмара в зоне `z ∈ [-58, -22]`, проброс `archiveEvidenceIds` в `HUDSnapshot`.
- `src/components/LoreJournalModal.tsx` — добавлен компактный блок **Архив Безмолвия** внутри существующей вкладки «Реликвии лора» (без отдельного модального окна и без `backdrop-filter`).
- `src/App.tsx` — добавлено `archiveEvidenceIds: []` в `INITIAL_HUD` и проброс `hud.archiveEvidenceIds` в `LoreJournalModal`.

---

## 2. Переиспользованные существующие системы

- **Хранение и прогресс:** существующие `campaign.ts`, `save.ts` (`version: 1`), `lore.ts` (`relic_ch1_compass`) и `abyssalShrines.ts` (`shrine_ch1_shallow_choir`) без создания дублирующей БД или нового журнала.
- **Отрисовка и атмосфера:** существующий `InstancedShoal` (`shoalTimeUniform`), `causticStrengthUniform`, `godRayMat.uniforms.uIntensity`, `scene.fog.density` и `playerRig.lureMat.emissiveIntensity`.
- **Музыка и звук:** существующий `UnderwaterAudio` и карусель из 7 OGG-треков.
- **NPC и враги:** существующие `mildred`, `panic_shrimps` и `stepSquidAI` в Главе 1.
- **Процедурные примитивы:** повторное использование `createSculptedBoulderGeometry` из `src/game/environment/NatureField.ts` и текстур `this.coralTex`.

---

## 3. Обнаруженные и исправленные проблемы

1. **`src/App.tsx` (`INITIAL_HUD`):** `tsc --noEmit` выявил отсутствие `archiveEvidenceIds` в начальном снапшоте HUD — исправлено добавлением `archiveEvidenceIds: []`.
2. **Парковка сцены при смене глав (`ParkedChapterScene`):** три новых рига Главы 1 изначально не входили в пул парковки/восстановления сцен; добавлены в `ParkedChapterScene`, `parkCurrentChapterScene`, `restoreParkedChapterScene` и `disposeParkedEntry`, чтобы при переходах Глава 1 ↔ Глава 2 не возникало утечек памяти и висячих ссылок.
3. **Задел на дальнейшую полировку:** подпись-подзаголовок на титульном экране (`titleTagline`) сохранена прежней во избежание ненужных правок в `TitleScreen.tsx` и может быть обновлена в следующем нарративном проходе.

---

## 4. Результаты проверок (честное разделение)

### Автоматические проверки (выполнено)
- **Unit-тесты (`npx --yes tsx --test src/game/*.test.ts`):** **144 / 144 тестов пройдено** (`0` ошибок), включая 7 новых тестов в `src/game/openingSequence.test.ts`.
- **Сборка (`compile_applet` / Vite build):** **успешно**.
- **Проверка типов (`lint_applet` / `tsc --noEmit`):** **успешно, 0 ошибок**.
- **Браузерная проверка (`playwright-cli` на `http://localhost:3000`, `1440×900`):**
  - Титульный экран загрузился без ошибок (`Errors: 0, Warnings: 0`).
  - Журнал («Deep Journal») открыл новую секцию **`Silence Archive · 0/3`** (*«Investigate the humming stone on the Quiet Reef (Ch. 1).»*).
  - Вход в Главу 1 показал новый вводный тост *«The reef is calm… for now.»*.
  - Нажатие **`E` (Call)** вызвало *«Call echo in the depths (~92 m ahead)»* и *«An echo lingers along the reef — and something far below answered.»*.
  - **Проверка старого сохранения:** записан legacy JSON (`version: 1`, `highestChapter: 2`, `collectedRelicIds: ['relic_ch1_compass']`, без полей `archiveEvidenceIds` и `ch1OpeningCompleted`), выполнена перезагрузка — игра корректно показала **`Saved · Chapter 2 · 9 pearls`**, а в журнале автоматически открылась связанная улика **`Silence Archive · 1/3 · Linked Relic: Drozd Brass Note`**. Ошибок в консоли: **0**.

### Что НЕ проверялось вручную / ограничения среды
- **Визуальные скриншоты WebGL под SwiftShader:** вызов `playwright-cli screenshot` в контейнере завершился по таймауту (`20000ms` из-за нагрузки программного рендера в фоне), поэтому финальная визуальная оценка полупрозрачности силуэта в тумане, мягкости затемнения каустик и плотности частиц следа эха **на реальном GPU-браузере** не проводилась.
- **Прослушивание баланса громкости на слух:** уровень приглушения музыки (`hush01` до ~18%) и громкость новых процедурных сигналов Web Audio не прослушивались человеком в наушниках/колонках.
- **Физический геймпад и реальное мобильное устройство:** проверялась логика в коде и десктопный браузер; физический контроллер и тач-экран не тестировались.
