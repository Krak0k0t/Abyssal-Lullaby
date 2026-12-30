import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendArchiveEvidenceId,
  CH1_ANOMALY_STONE_POS,
  CH1_EVIDENCE_CHOIR_ECHO_ID,
  CH1_EVIDENCE_COMPASS_LINK_ID,
  CH1_EVIDENCE_SILENT_SECOND_ID,
  CH1_OPENING_COMPLETE_SEC,
  computeCh1CallPredatorAlertMult,
  computeEchoTrailIntensity,
  computeOpeningEnvelope,
  createEmptyOpeningEnvelope,
  isPointNearCh1AnomalyStone,
  resolveArchiveEvidenceIds,
  shouldRunOpeningSequence,
} from './openingSequence';
import { createCampaignState } from './campaign';
import {
  createCampaignFromSave,
  loadSaveData,
  saveCampaignProgress,
  SAVE_STORAGE_KEY,
  type StorageLike,
} from './save';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('openingSequence — Chapter 1 "The First Call"', () => {
  it('progresses through calm -> anomaly_hush -> anomaly_recover -> egg_loss -> active_search', () => {
    const out = createEmptyOpeningEnvelope();

    computeOpeningEnvelope(1.0, 'full', out);
    assert.equal(out.beat, 'calm');
    assert.equal(out.hush01, 0);
    assert.equal(out.shoalTimeScale, 1);
    assert.equal(out.silhouetteAlpha01, 0);

    computeOpeningEnvelope(7.8, 'full', out);
    assert.equal(out.beat, 'anomaly_hush');
    assert.ok(out.hush01 > 0.85, `Expected strong music hush, got ${out.hush01}`);
    assert.ok(out.lightDim01 > 0.5, `Expected bioluminescence dimming, got ${out.lightDim01}`);
    assert.ok(out.shoalTimeScale < 0, `Expected reversed shoal flow, got ${out.shoalTimeScale}`);
    assert.ok(out.silhouetteAlpha01 > 0.6, `Expected distant silhouette, got ${out.silhouetteAlpha01}`);
    assert.ok(out.heroGlowBoost01 > 0, 'Expected Mama Fish lure response');

    computeOpeningEnvelope(12.8, 'full', out);
    assert.equal(out.beat, 'anomaly_recover');
    assert.ok(out.eggProgress01 > 0.04 && out.eggProgress01 < 0.25);

    computeOpeningEnvelope(20.0, 'full', out);
    assert.equal(out.beat, 'egg_loss');
    assert.ok(out.eggProgress01 > 0.45 && out.eggProgress01 < 0.9);
    assert.equal(out.hush01, 0);
    assert.equal(out.shoalTimeScale, 1);

    computeOpeningEnvelope(CH1_OPENING_COMPLETE_SEC + 5, 'full', out);
    assert.equal(out.beat, 'active_search');
    assert.equal(out.eggProgress01, 1);
    assert.equal(out.silhouetteAlpha01, 0);
    assert.equal(out.lightDim01, 0);
  });

  it('skips forced replay for old saves and chapters > 1', () => {
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 1,
        savedHighestChapter: 1,
        ch1OpeningCompleted: false,
        isRestart: false,
      }),
      'full',
    );
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 1,
        savedHighestChapter: 2,
        ch1OpeningCompleted: false,
        isRestart: false,
      }),
      'skip',
    );
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 1,
        savedHighestChapter: 1,
        ch1OpeningCompleted: true,
        isRestart: false,
      }),
      'skip',
    );
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 1,
        savedHighestChapter: 3,
        ch1OpeningCompleted: true,
        isRestart: true,
      }),
      'short_restart',
    );
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 2,
        savedHighestChapter: 2,
        ch1OpeningCompleted: false,
        isRestart: false,
      }),
      'skip',
    );
  });

  it('handles NaN and negative elapsed times safely', () => {
    const out = computeOpeningEnvelope(Number.NaN, 'full');
    assert.equal(out.beat, 'calm');
    assert.ok(Number.isFinite(out.hush01));
    assert.ok(Number.isFinite(out.eggProgress01));

    const neg = computeOpeningEnvelope(-12, 'short_restart');
    assert.equal(neg.beat, 'egg_loss');
    assert.equal(neg.eggProgress01, 0);
  });

  it('computes echo trail envelope and predator hearing escalation cleanly', () => {
    assert.equal(computeEchoTrailIntensity(-1), 0);
    assert.ok(computeEchoTrailIntensity(0.8) > 0.9);
    assert.equal(computeEchoTrailIntensity(7.0), 0);

    assert.equal(computeCh1CallPredatorAlertMult(2.0, 2.5), 1.0);
    assert.equal(computeCh1CallPredatorAlertMult(-40.0, 0), 1.0);
    assert.ok(computeCh1CallPredatorAlertMult(-40.0, 2.5) > 1.3);
    assert.equal(computeCh1CallPredatorAlertMult(Number.NaN, 2.5), 1.0);
  });

  it('detects proximity to the Ch1 anomaly resonance stone', () => {
    assert.equal(isPointNearCh1AnomalyStone({ x: CH1_ANOMALY_STONE_POS.x, z: CH1_ANOMALY_STONE_POS.z }), true);
    assert.equal(isPointNearCh1AnomalyStone({ x: 4, z: 4 }), false);
  });

  it('deduplicates Silence Archive evidence and links existing relic/shrine ids', () => {
    const step1 = appendArchiveEvidenceId([], CH1_EVIDENCE_SILENT_SECOND_ID);
    assert.equal(step1.added, true);
    const step2 = appendArchiveEvidenceId(step1.ids, CH1_EVIDENCE_SILENT_SECOND_ID);
    assert.equal(step2.added, false);
    assert.deepEqual(step2.ids, [CH1_EVIDENCE_SILENT_SECOND_ID]);

    const resolved = resolveArchiveEvidenceIds(
      [CH1_EVIDENCE_SILENT_SECOND_ID],
      ['relic_ch1_compass'],
      new Set(['shrine_ch1_shallow_choir']),
    );
    assert.ok(resolved.includes(CH1_EVIDENCE_SILENT_SECOND_ID));
    assert.ok(resolved.includes(CH1_EVIDENCE_CHOIR_ECHO_ID));
    assert.ok(resolved.includes(CH1_EVIDENCE_COMPASS_LINK_ID));
  });

  it('stays backward-compatible with legacy version-1 saves missing new opening fields', () => {
    const storage = makeMemoryStorage();
    const legacyPayload = {
      version: 1,
      highestChapter: 3,
      currentChapter: 3,
      pearls: 12,
      collectedPearlIds: ['p1'],
      collectedRelicIds: ['relic_ch1_compass'],
      bestRankByChapter: { 1: 'A' },
      npcsMet: ['mildred'],
      activeSkin: 'turquoise',
      unlockedSkins: ['turquoise'],
      upgrades: [],
      hasDashMutation: false,
      quests: {
        borisMug: true,
        crabDebris: false,
        whaleContainer: false,
      },
      savedAtIso: '2026-01-01T00:00:00.000Z',
    };
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(legacyPayload));

    const loaded = loadSaveData(storage);
    assert.ok(loaded);
    assert.equal(loaded.highestChapter, 3);
    assert.deepEqual(loaded.archiveEvidenceIds, []);
    assert.equal(loaded.ch1OpeningCompleted, false);

    // Re-entering Ch1 from an old save with highestChapter=3 must skip forced intro replay
    assert.equal(
      shouldRunOpeningSequence({
        chapter: 1,
        savedHighestChapter: loaded.highestChapter,
        ch1OpeningCompleted: Boolean(loaded.ch1OpeningCompleted),
        isRestart: false,
      }),
      'skip',
    );

    const state = createCampaignState(1);
    state.archiveEvidenceIds = [CH1_EVIDENCE_SILENT_SECOND_ID];
    state.ch1OpeningCompleted = true;
    saveCampaignProgress(state, 3, storage);

    const roundTrip = loadSaveData(storage);
    assert.ok(roundTrip);
    assert.equal(roundTrip.ch1OpeningCompleted, true);
    assert.deepEqual(roundTrip.archiveEvidenceIds, [CH1_EVIDENCE_SILENT_SECOND_ID]);

    const restored = createCampaignFromSave(roundTrip, 1);
    assert.equal(restored.ch1OpeningCompleted, true);
    assert.deepEqual(restored.archiveEvidenceIds, [CH1_EVIDENCE_SILENT_SECOND_ID]);
  });
});
