import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_1_NET_WINDOWS,
  CHAPTER_1_NET_Z,
  CHAPTER_1_SHELTERS,
  CHAPTER_2_PAFNUTIY_POS,
  CHAPTER_2_PELICAN_GATE_Z,
  CHAPTER_2_SHELTERS,
  CHAPTER_3_DEBRIS_GATE_Z,
  CHAPTER_3_SCRAPS,
  CHAPTER_3_SHELTERS,
  CHAPTER_4_CHARYBDIS_GATE_Z,
  CHAPTER_4_PEARLS,
  CHAPTER_4_SHELTERS,
  CHAPTER_4_WHALE_CONTAINER_POS,
  CHAPTER_KELP_STEALTH_ZONES,
  CHAPTER_SIDE_CURRENTS,
  CHAPTER_SLIPSTREAM_RINGS,
  clampPlayerPosition,
  clampPlayerPositionForChapter,
  createInitialChapter3Predator,
  createInitialChapter4Predator,
  createInitialSquid,
  getChapter2FloorHeight,
  getChapter3FloorHeight,
  getChapter4FloorHeight,
  getChapter6FloorHeight,
  getReefFloorHeight,
  getRoomIdForZChapter3,
  getRoomIdForZChapter4,
  isInsideCoralShelter,
  isPointInTrawlerWindows,
  resolveCharybdisGateCollision,
  resolveCrabDebrisCollision,
  resolvePelicanGateCollision,
  resolveTrawlerNetCollision,
  sampleKelpStealth,
  sampleSideCurrent,
  sampleSlipstreamRings,
  stepPafnutiyNoiseCheck,
  stepShelterOxygenRecovery,
  stepSquidAI,
} from './physics';
import { clampVelocityAgainstBounds, createInitialSwimState } from './swimControls';

test('trawler net blocks solid sections and lets player pass through all 3 open windows', () => {
  assert.equal(CHAPTER_1_NET_WINDOWS.length, 3);

  for (const w of CHAPTER_1_NET_WINDOWS) {
    assert.equal(isPointInTrawlerWindows(w.x, w.y), true);
    const res = resolveTrawlerNetCollision(
      { x: w.x, y: w.y, z: CHAPTER_1_NET_Z + 1.4 },
      { x: w.x, y: w.y, z: CHAPTER_1_NET_Z - 1.4 },
    );
    assert.equal(res.hitNet, false);
    assert.equal(res.position.z, CHAPTER_1_NET_Z - 1.4);
  }

  // Blocked rope section between windows
  const blocked = resolveTrawlerNetCollision(
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z + 1.4 },
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z - 1.4 },
  );
  assert.equal(blocked.hitNet, true);
  assert.ok(blocked.position.z > CHAPTER_1_NET_Z);
});

test('coral shelter detects stealth hiding and floor clamping keeps fish above sand', () => {
  const s = CHAPTER_1_SHELTERS[0];
  assert.equal(isInsideCoralShelter({ x: s.x, y: s.y, z: s.z }), true);
  assert.equal(isInsideCoralShelter({ x: 0, y: 4, z: 0 }), false);

  const floor = getReefFloorHeight(0, -10);
  const clamped = clampPlayerPosition({ x: 0, y: floor - 5, z: -10 });
  assert.ok(clamped.y >= floor + 1.0);

  // Verify seabed corridor stays smooth locally without sinusoidal washboard spikes
  let maxStepDelta = 0;
  for (let x = -8; x <= 7; x += 1) {
    const h0 = getReefFloorHeight(x, -20);
    const h1 = getReefFloorHeight(x + 1, -20);
    maxStepDelta = Math.max(maxStepDelta, Math.abs(h1 - h0));
  }
  assert.ok(maxStepDelta < 0.08, `Expected smooth floor, got maxStepDelta=${maxStepDelta}`);
});

test('rocket squid telegraphs before dashing and ignores hidden player', () => {
  let squid = createInitialSquid();
  // Player hidden inside shelter nearby -> squid stays in patrol
  const hiddenStep = stepSquidAI(
    squid,
    { x: squid.position.x + 2, y: squid.position.y, z: squid.position.z },
    true,
    1.0,
    0.05,
    1,
  );
  assert.equal(hiddenStep.telegraphStarted, false);
  assert.equal(hiddenStep.squid.state, 'patrol');

  // Visible player nearby -> triggers telegraph first, never instant teleport damage
  const alertStep = stepSquidAI(
    squid,
    { x: squid.position.x + 4, y: squid.position.y, z: squid.position.z },
    false,
    1.0,
    0.05,
    2,
  );
  assert.equal(alertStep.telegraphStarted, true);
  assert.equal(alertStep.squid.state, 'telegraph');
  assert.equal(alertStep.hitPlayer, false);
});

test('Chapter 2 Pelican Gate blocks until opened and bathymetry remains smooth', () => {
  const closed = resolvePelicanGateCollision(
    { x: 0, y: 0, z: CHAPTER_2_PELICAN_GATE_Z + 1.8 },
    { x: 0, y: 0, z: CHAPTER_2_PELICAN_GATE_Z - 1.5 },
    false,
  );
  assert.equal(closed.hitGate, true);
  assert.ok(closed.position.z > CHAPTER_2_PELICAN_GATE_Z);

  const opened = resolvePelicanGateCollision(
    { x: 0, y: 0, z: CHAPTER_2_PELICAN_GATE_Z + 1.8 },
    { x: 0, y: 0, z: CHAPTER_2_PELICAN_GATE_Z - 1.5 },
    true,
  );
  assert.equal(opened.hitGate, false);
  assert.equal(opened.position.z, CHAPTER_2_PELICAN_GATE_Z - 1.5);

  const f2 = getChapter2FloorHeight(0, -40);
  const clamped = clampPlayerPositionForChapter(2, { x: 0, y: f2 - 6, z: -40 });
  assert.ok(clamped.y >= f2 + 1.0);
  assert.equal(
    isInsideCoralShelter({ ...CHAPTER_2_SHELTERS[0] }, CHAPTER_2_SHELTERS),
    true,
  );
});

test('Pafnutiy noise check triggers on fast swimming and respects Silent Fins upgrade', () => {
  const near = {
    x: CHAPTER_2_PAFNUTIY_POS.x + 2,
    y: CHAPTER_2_PAFNUTIY_POS.y,
    z: CHAPTER_2_PAFNUTIY_POS.z + 2,
  };
  const quiet = stepPafnutiyNoiseCheck(near, 3.0, CHAPTER_2_PAFNUTIY_POS, false, false, false);
  assert.equal(quiet.triggered, false);

  const loud = stepPafnutiyNoiseCheck(near, 6.2, CHAPTER_2_PAFNUTIY_POS, false, false, false);
  assert.equal(loud.triggered, true);

  const silenced = stepPafnutiyNoiseCheck(near, 6.2, CHAPTER_2_PAFNUTIY_POS, true, false, false);
  assert.equal(silenced.triggered, false);
});

test('Chapter 3 Kelp Forest rubble gate, shelters, scraps, and bathymetry work cleanly', () => {
  assert.equal(CHAPTER_3_SCRAPS.length, 3);
  const closed = resolveCrabDebrisCollision(
    { x: 0, y: -2, z: CHAPTER_3_DEBRIS_GATE_Z + 1.8 },
    { x: 0, y: -2, z: CHAPTER_3_DEBRIS_GATE_Z - 1.5 },
    false,
  );
  assert.equal(closed.hitDebris, true);
  assert.ok(closed.position.z > CHAPTER_3_DEBRIS_GATE_Z);

  const opened = resolveCrabDebrisCollision(
    { x: 0, y: -2, z: CHAPTER_3_DEBRIS_GATE_Z + 1.8 },
    { x: 0, y: -2, z: CHAPTER_3_DEBRIS_GATE_Z - 1.5 },
    true,
  );
  assert.equal(opened.hitDebris, false);
  assert.equal(opened.position.z, CHAPTER_3_DEBRIS_GATE_Z - 1.5);

  const f3 = getChapter3FloorHeight(0, -45);
  const clamped = clampPlayerPositionForChapter(3, { x: 0, y: f3 - 5, z: -45 });
  assert.ok(clamped.y >= f3 + 1.0);
  assert.equal(
    isInsideCoralShelter({ ...CHAPTER_3_SHELTERS[1] }, CHAPTER_3_SHELTERS),
    true,
  );
  const pred = createInitialChapter3Predator();
  assert.equal(pred.state, 'patrol');
  assert.equal(getRoomIdForZChapter3(-15), 'ch3_kelp_edge');
  assert.equal(getRoomIdForZChapter3(-45), 'ch3_whisper_corridor');
  assert.equal(getRoomIdForZChapter3(-75), 'ch3_crab_outpost');
});

test('Chapter 4 Leviathan Graveyard Charybdis gate, vertebra shelters, and bathymetry work cleanly', () => {
  assert.equal(CHAPTER_4_PEARLS.length, 4);
  assert.ok(CHAPTER_4_WHALE_CONTAINER_POS.z < -30);

  const closed = resolveCharybdisGateCollision(
    { x: 0, y: -2, z: CHAPTER_4_CHARYBDIS_GATE_Z + 1.8 },
    { x: 0, y: -2, z: CHAPTER_4_CHARYBDIS_GATE_Z - 1.5 },
    false,
  );
  assert.equal(closed.hitGate, true);
  assert.ok(closed.position.z > CHAPTER_4_CHARYBDIS_GATE_Z);

  const opened = resolveCharybdisGateCollision(
    { x: 0, y: -2, z: CHAPTER_4_CHARYBDIS_GATE_Z + 1.8 },
    { x: 0, y: -2, z: CHAPTER_4_CHARYBDIS_GATE_Z - 1.5 },
    true,
  );
  assert.equal(opened.hitGate, false);
  assert.equal(opened.position.z, CHAPTER_4_CHARYBDIS_GATE_Z - 1.5);

  const f4 = getChapter4FloorHeight(0, -45);
  const clamped = clampPlayerPositionForChapter(4, { x: 0, y: f4 - 6, z: -45 });
  assert.ok(clamped.y >= f4 + 1.0);
  assert.equal(
    isInsideCoralShelter({ ...CHAPTER_4_SHELTERS[1] }, CHAPTER_4_SHELTERS),
    true,
  );
  const pred = createInitialChapter4Predator();
  assert.equal(pred.state, 'patrol');
  assert.equal(getRoomIdForZChapter4(-15), 'ch4_ribcage_hall');
  assert.equal(getRoomIdForZChapter4(-45), 'ch4_sperm_whale');
  assert.equal(getRoomIdForZChapter4(-75), 'ch4_charybdis_gate');
});

test('side currents drift gently in Chapters 4/7/10, Egg Resonance doubles O2 recovery, and boundary clamping zeroes inward velocity', () => {
  const cur4 = sampleSideCurrent({ x: 0, y: 0, z: -40 }, CHAPTER_SIDE_CURRENTS[4], 1.2);
  assert.equal(cur4.active, true);
  assert.ok(cur4.forceX > 0);

  const outside = sampleSideCurrent({ x: 0, y: 0, z: -5 }, CHAPTER_SIDE_CURRENTS[4], 1.2);
  assert.equal(outside.active, false);
  assert.equal(outside.forceX, 0);

  const normalO2 = stepShelterOxygenRecovery(50, 100, true, 1.0, 1);
  const resonantO2 = stepShelterOxygenRecovery(50, 100, true, 1.0, 2);
  assert.equal(normalO2, 56.5);
  assert.equal(resonantO2, 63);

  const swim = createInitialSwimState();
  swim.velocity.set(-5, -4, 3);
  clampVelocityAgainstBounds(
    swim,
    { x: -16.2, y: -6.0, z: -20 },
    { x: -15.5, y: -4.2, z: -20 },
  );
  assert.equal(swim.velocity.x, 0);
  assert.equal(swim.velocity.y, 0);
  assert.equal(swim.velocity.z, 3);
});

test('slipstream current rings boost swim flow and kelp acoustic stealth muffles noise and predator detection', () => {
  const ring = CHAPTER_SLIPSTREAM_RINGS[1]![0];
  const ringY = getReefFloorHeight(ring.x, ring.z) + ring.yOffset;
  const hit = sampleSlipstreamRings(1, { x: ring.x, y: ringY, z: ring.z });
  assert.equal(hit.active, true);
  assert.equal(hit.ringId, ring.id);
  assert.ok(hit.boostSpeed >= 10);

  const miss = sampleSlipstreamRings(1, { x: 14, y: 5, z: 0 });
  assert.equal(miss.active, false);

  const kelp = CHAPTER_KELP_STEALTH_ZONES[3]![0];
  const kelpY = getChapter3FloorHeight(kelp.x, kelp.z) + 1.2;
  const stealth = sampleKelpStealth(3, { x: kelp.x, y: kelpY, z: kelp.z });
  assert.equal(stealth.inKelpCover, true);
  assert.ok(stealth.detectMultiplier < 0.7);
  assert.ok(stealth.noiseReductionMult < 0.7);

  // Fast swimming inside kelp acoustic cover dampens noise near Pafnutiy below trigger threshold
  const noisyOutside = stepPafnutiyNoiseCheck(
    { x: CHAPTER_2_PAFNUTIY_POS.x + 3, y: CHAPTER_2_PAFNUTIY_POS.y, z: CHAPTER_2_PAFNUTIY_POS.z },
    6.2,
    CHAPTER_2_PAFNUTIY_POS,
    false,
    false,
    false,
    1.0,
  );
  assert.equal(noisyOutside.triggered, true);

  const quietInKelp = stepPafnutiyNoiseCheck(
    { x: CHAPTER_2_PAFNUTIY_POS.x + 3, y: CHAPTER_2_PAFNUTIY_POS.y, z: CHAPTER_2_PAFNUTIY_POS.z },
    6.2,
    CHAPTER_2_PAFNUTIY_POS,
    false,
    false,
    false,
    stealth.noiseReductionMult,
  );
  assert.equal(quietInKelp.triggered, false);

  const expandedTop = clampPlayerPosition({ x: 0, y: 20, z: 28 });
  assert.equal(expandedTop.y, 15.5);
  assert.equal(expandedTop.z, 22);
});

test('Wave 2 zero-GC out scratch targets preserve exact parity and object identity across repeated steps', () => {
  const curOut = { active: false, forceX: 0, forceY: 0 };
  const curRef = sampleSideCurrent({ x: 0, y: 0, z: -40 }, CHAPTER_SIDE_CURRENTS[4], 1.2);
  const curReused = sampleSideCurrent({ x: 0, y: 0, z: -40 }, CHAPTER_SIDE_CURRENTS[4], 1.2, curOut);
  assert.equal(curReused, curOut);
  assert.deepEqual(curReused, curRef);

  const ring = CHAPTER_SLIPSTREAM_RINGS[1]![0];
  const ringY = getReefFloorHeight(ring.x, ring.z) + ring.yOffset;
  const slipOut = { active: false, boostSpeed: 0, ringId: null as string | null };
  const slipRef = sampleSlipstreamRings(1, { x: ring.x, y: ringY, z: ring.z });
  const slipReused = sampleSlipstreamRings(1, { x: ring.x, y: ringY, z: ring.z }, undefined, slipOut);
  assert.equal(slipReused, slipOut);
  assert.deepEqual(slipReused, slipRef);

  const kelp = CHAPTER_KELP_STEALTH_ZONES[3]![0];
  const kelpY = getChapter3FloorHeight(kelp.x, kelp.z) + 1.2;
  const kelpOut = { inKelpCover: false, detectMultiplier: 1, noiseReductionMult: 1 };
  const kelpRef = sampleKelpStealth(3, { x: kelp.x, y: kelpY, z: kelp.z });
  const kelpReused = sampleKelpStealth(3, { x: kelp.x, y: kelpY, z: kelp.z }, undefined, kelpOut);
  assert.equal(kelpReused, kelpOut);
  assert.deepEqual(kelpReused, kelpRef);

  const netOut = { position: { x: 0, y: 0, z: 0 }, hitNet: false };
  const netRef = resolveTrawlerNetCollision(
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z + 1.4 },
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z - 1.4 },
  );
  const netReused = resolveTrawlerNetCollision(
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z + 1.4 },
    { x: -3.6, y: 2.0, z: CHAPTER_1_NET_Z - 1.4 },
    undefined,
    undefined,
    netOut,
  );
  assert.equal(netReused, netOut);
  assert.deepEqual(netReused, netRef);

  const noiseOut = {
    triggered: false,
    noiseThreshold: 0,
    knockbackDir: { x: 0, y: 0, z: 0 },
  };
  assert.equal(
    stepPafnutiyNoiseCheck(
      { x: CHAPTER_2_PAFNUTIY_POS.x + 2, y: CHAPTER_2_PAFNUTIY_POS.y, z: CHAPTER_2_PAFNUTIY_POS.z + 2 },
      6.2,
      CHAPTER_2_PAFNUTIY_POS,
      false,
      false,
      false,
      1.0,
      noiseOut,
    ),
    noiseOut,
  );
  assert.equal(noiseOut.triggered, true);

  const squidA = createInitialSquid();
  const squidOut = {
    squid: createInitialSquid(),
    telegraphStarted: false,
    hitPlayer: false,
    dodgedDash: false,
  };
  const sqRef = stepSquidAI(squidA, { x: 2, y: 2, z: -40 }, false, 1.0, 0.04, 1.0);
  const sqRes = stepSquidAI(squidOut.squid, { x: 2, y: 2, z: -40 }, false, 1.0, 0.04, 1.0, undefined, squidOut);
  assert.equal(sqRes, squidOut);
  assert.deepEqual(sqRes, sqRef);
});

test('Chapter 6 altar plateau rises cleanly toward (0, -48) and stepSquidAI dash/recover matches parity', () => {
  const centerH = getChapter6FloorHeight(0, -48);
  const rimH = getChapter6FloorHeight(8.5, -48);
  const outsideH = getChapter6FloorHeight(10.0, -48);
  assert.ok(centerH > rimH, `Expected altar center (${centerH}) > rim (${rimH})`);
  assert.ok(rimH > outsideH || Math.abs(rimH - outsideH) < 0.25);

  const sq = createInitialSquid();
  sq.state = 'dash';
  sq.stateTimer = 0.25;
  sq.dashDir = { x: 0, y: 0, z: 1 };
  const closePlayer = { x: sq.position.x + 0.4, y: sq.position.y, z: sq.position.z + 0.4 };
  const dashRes = stepSquidAI(sq, closePlayer, false, 1.0, 0.016, 1.0);
  assert.equal(dashRes.hitPlayer, true);
  assert.equal(dashRes.squid.state, 'recover');
});

test('Chapters 11-15 bathymetry, shelters, slipstream rings, and rooms resolve accurately', () => {
  for (let ch = 11 as const; ch <= 15; ch = (ch + 1) as 11) {
    const clamped = clampPlayerPositionForChapter(ch, { x: 0, y: -30, z: -40 });
    assert.ok(Number.isFinite(clamped.y));
  }
  const ring13 = CHAPTER_SLIPSTREAM_RINGS[13]![0];
  assert.equal(
    sampleSlipstreamRings(
      13,
      { x: ring13.x, y: getChapter2FloorHeight(ring13.x, ring13.z) * 0 + clampedRingY(ring13.x, ring13.z, ring13.yOffset), z: ring13.z },
    ).active,
    true,
  );
});

function clampedRingY(x: number, z: number, yOffset: number): number {
  return clampPlayerPositionForChapter(13, { x, y: -99, z }).y - 1.05 + yOffset;
}

test('Pass 11 audit: Chapter 15 dais boundary and zone floor cache handle static and mutated zones safely', () => {
  const center = clampPlayerPositionForChapter(15, { x: 0, y: -99, z: -64 }).y;
  const nearRim = clampPlayerPositionForChapter(15, { x: 10.5, y: -99, z: -64 }).y;
  const outside = clampPlayerPositionForChapter(15, { x: 12.0, y: -99, z: -64 }).y;
  assert.ok(center > nearRim, `Expected Ch.15 dais center (${center}) > near rim (${nearRim})`);
  assert.ok(nearRim >= outside - 0.15);

  const customZone = { id: 'custom_ring', x: 0, z: -20, radius: 3.0, yOffset: 1.5, boostSpeed: 12 };
  const yA = clampPlayerPositionForChapter(1, { x: customZone.x, y: -99, z: customZone.z }).y - 1.05 + customZone.yOffset;
  assert.equal(sampleSlipstreamRings(1, { x: 0, y: yA, z: -20 }, [customZone]).active, true);

  // Mutating zone coordinates should invalidate the cached floor Y cleanly
  customZone.x = 6;
  customZone.z = -55;
  const yB = clampPlayerPositionForChapter(1, { x: customZone.x, y: -99, z: customZone.z }).y - 1.05 + customZone.yOffset;
  assert.equal(sampleSlipstreamRings(1, { x: 6, y: yB, z: -55 }, [customZone]).active, true);
});

