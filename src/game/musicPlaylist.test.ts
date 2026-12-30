import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildShuffledTrackOrder,
  clampTrackIndex,
  computeEffectiveMusicVolume,
  getLocalizedTrackText,
  getMusicTrackById,
  getMusicTrackIndexById,
  getTrackUrl,
  LEGACY_MUSIC_FILES,
  MUSIC_TRACKS,
  resolveMusicTrackUrlById,
  stepCarouselIndex,
  stepShuffledCursor,
  SUBDUED_DEFAULT_MUSIC_VOLUME,
} from './musicPlaylist';

test('playlist registers all 20 official OGG tracks with exact filenames, OggS headers, and valid manifest fields', () => {
  assert.equal(MUSIC_TRACKS.length, 20);

  const expectedFiles = [
    'The Lullaby - Magical Book Lullaby.ogg',
    'The Lullaby - When the Ocean Swallows Your Child.ogg',
    'The Silent Reef - Ancient Coral Sanctuary.ogg',
    'The Silent Reef - Ancient Coral Sanctuary - Coral Reef.ogg',
    'The Abyss- Dunkelheit und Tiefe.ogg',
    'The Abyss - Das Leeren im Wasser.ogg',
    'The Silence Is Listening - Mimicry of the Deep.ogg',
    'The Silence Is Listening - Mimicry of the Deep - The Silence.ogg',
    'The Turquoise Heart  - The Heart.ogg',
    'The Turquoise Heart - The Heart - Luminous Relic of the Deep.ogg',
    "The Return - Siren's Lullaby.ogg",
    "The Return - Siren's Lullaby - Deep Sea Reunion.ogg",
    'The Frozen Ocean - Beneath Frozen Sheets.ogg',
    'The Frozen Ocean - Beneath Frozen Sheets - Deep Under the Ice Cap.ogg',
    "The Hunter Below - The Kraken's Intelligence.ogg",
    "The Hunter Below - The Kraken's Intelligence - Ancient Cephalopod.ogg",
    'Song of the One Ocean - Lullaby of the Abyss.ogg',
    'Song of the One Ocean - Lullaby of the Abyss - Song of the Deep Reconciliation.ogg',
    'The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby For A Sacrifice.ogg',
    'The Eternal Lighthouse - Sacrifice of the Eternal Light - Lullaby of the Living Sacrifice.ogg',
  ];

  const seenIds = new Set<string>();
  const seenFiles = new Set<string>();

  for (const file of expectedFiles) {
    const entry = MUSIC_TRACKS.find((t) => t.file === file);
    assert.ok(entry, `Missing playlist entry for ${file}`);
    assert.ok(!seenIds.has(entry.id), `Duplicate track id: ${entry.id}`);
    assert.ok(!seenFiles.has(entry.file), `Duplicate track file: ${entry.file}`);
    seenIds.add(entry.id);
    seenFiles.add(entry.file);

    assert.ok(entry.titleRu.length > 3);
    assert.ok(entry.titleEn.length > 3);
    assert.ok(entry.titleUk.length > 3);
    assert.ok(entry.moodRu.length > 3);
    assert.ok(entry.intendedUsage.length > 5);
    assert.ok(entry.priority >= 1 && entry.priority <= 7);

    // Non-self, existing fallback track
    assert.notEqual(entry.fallbackTrack, entry.id, `Self fallback on ${entry.id}`);
    const fb = getMusicTrackById(entry.fallbackTrack);
    assert.equal(fb.id, entry.fallbackTrack);

    const url = getTrackUrl(entry.file);
    assert.ok(url.startsWith('/music/'));
    assert.equal(resolveMusicTrackUrlById(entry.id), url);
    assert.equal(decodeURIComponent(url.replace('/music/', '')), entry.file);

    const diskPath = path.resolve(process.cwd(), 'public', 'music', entry.file);
    assert.ok(fs.existsSync(diskPath), `Missing audio asset on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 100_000, `Audio file too small: ${diskPath}`);

    const fd = fs.openSync(diskPath, 'r');
    const hdr = Buffer.alloc(4);
    fs.readSync(fd, hdr, 0, 4, 0);
    fs.closeSync(fd);
    assert.equal(hdr.toString('ascii'), 'OggS', `Invalid OGG header in ${entry.file}`);
  }
});

test('legacy 7 OGG files remain untouched on disk for audit safety', () => {
  assert.equal(LEGACY_MUSIC_FILES.length, 7);
  for (const file of LEGACY_MUSIC_FILES) {
    const diskPath = path.resolve(process.cwd(), 'public', 'music', file);
    assert.ok(fs.existsSync(diskPath), `Legacy audio file missing: ${diskPath}`);
  }
});

test('URL encoding preserves double space, missing hyphen space, and apostrophes cleanly', () => {
  const doubleSpaceUrl = resolveMusicTrackUrlById('turquoise_heart');
  assert.ok(doubleSpaceUrl.includes('%20%20-'), `Expected encoded double space in ${doubleSpaceUrl}`);

  const noHyphenSpaceUrl = resolveMusicTrackUrlById('abyss_dunkelheit');
  assert.equal(
    decodeURIComponent(noHyphenSpaceUrl.replace('/music/', '')),
    'The Abyss- Dunkelheit und Tiefe.ogg',
  );

  const sirenUrl = resolveMusicTrackUrlById('return_sirens_lullaby');
  assert.equal(
    decodeURIComponent(sirenUrl.replace('/music/', '')),
    "The Return - Siren's Lullaby.ogg",
  );
});

test('lookup helpers resolve index and metadata accurately', () => {
  assert.equal(getMusicTrackIndexById('lullaby_menu'), 0);
  assert.equal(getMusicTrackIndexById('eternal_living_sacrifice'), 19);
  assert.equal(getMusicTrackById('song_reconciliation').priority, 1);
  assert.equal(getMusicTrackById('eternal_living_sacrifice').priority, 1);
  assert.equal(getMusicTrackById('song_reconciliation').loopEnabled, true);
  assert.equal(getMusicTrackById('eternal_living_sacrifice').loopEnabled, true);
});

test('carousel stepping wraps seamlessly in both directions across all 20 tracks', () => {
  assert.equal(clampTrackIndex(-1), 19);
  assert.equal(clampTrackIndex(20), 0);
  assert.equal(stepCarouselIndex(0, 1), 1);
  assert.equal(stepCarouselIndex(19, 1), 0);
  assert.equal(stepCarouselIndex(0, -1), 19);
  assert.equal(stepCarouselIndex(3, -2), 1);
});

test('shuffled track order covers all 20 tracks once and avoids repeating boundary tracks', () => {
  let seed = 0.13;
  const detRng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const expectedSorted = Array.from({ length: 20 }, (_, i) => i);
  const order = buildShuffledTrackOrder(20, undefined, detRng);
  assert.equal(order.length, 20);
  assert.deepEqual([...order].sort((a, b) => a - b), expectedSorted);

  for (let avoid = 0; avoid < 20; avoid++) {
    const nextOrder = buildShuffledTrackOrder(20, avoid, () => 0);
    assert.notEqual(nextOrder[0], avoid);
    assert.deepEqual([...nextOrder].sort((a, b) => a - b), expectedSorted);
  }

  const endStep = stepShuffledCursor(order, order.length - 1, 1, detRng);
  assert.equal(endStep.cursor, 0);
  assert.notEqual(endStep.trackIndex, order[order.length - 1]);
  assert.deepEqual([...endStep.order].sort((a, b) => a - b), expectedSorted);
});

test('subdued music volume scaling respects mute and pause ducking', () => {
  assert.ok(SUBDUED_DEFAULT_MUSIC_VOLUME > 0.1 && SUBDUED_DEFAULT_MUSIC_VOLUME <= 0.3);
  const normal = computeEffectiveMusicVolume(SUBDUED_DEFAULT_MUSIC_VOLUME, false, false);
  const ducked = computeEffectiveMusicVolume(SUBDUED_DEFAULT_MUSIC_VOLUME, false, true);
  const muted = computeEffectiveMusicVolume(1, true, false);

  assert.ok(normal > 0 && normal < 0.25);
  assert.ok(ducked > 0 && ducked < normal);
  assert.equal(muted, 0);
});

test('localized track titles resolve cleanly for ru, uk, and fallback languages', () => {
  const first = MUSIC_TRACKS[0];
  assert.equal(getLocalizedTrackText(first, 'ru').title, first.titleRu);
  assert.equal(getLocalizedTrackText(first, 'uk').title, first.titleUk);
  assert.equal(getLocalizedTrackText(first, 'en').title, first.titleEn);
  assert.equal(getLocalizedTrackText(first, 'fr').title, first.titleEn);
});
