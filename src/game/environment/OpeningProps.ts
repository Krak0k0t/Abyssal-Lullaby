import * as THREE from 'three';
import { createSculptedBoulderGeometry } from './NatureField';

export interface HorizonLeviathanRig {
  group: THREE.Group;
  materials: THREE.Material[];
  update(elapsedSec: number, alpha01: number, progress01: number): void;
  dispose(): void;
}

export interface Ch1AnomalyStoneRig {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  ringMats: THREE.MeshBasicMaterial[];
  shards: THREE.Object3D[];
  beaconLight: THREE.PointLight | null;
  update(elapsedSec: number, discovered: boolean): void;
  dispose(): void;
}

export interface EchoMemoryTrailRig {
  group: THREE.Group;
  update(elapsedSec: number, intensity01: number): void;
  dispose(): void;
}

function createDeformedBodySegment(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  radialSegs: number,
  seed: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegs, 6, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const yn = y / Math.max(0.01, height * 0.5);
    const ridge = Math.sin(yn * Math.PI * 1.4 + seed) * 0.14;
    const flattenY = 0.68;
    const swell = 1 + ridge + Math.sin(Math.atan2(z, x) * 3 + seed) * 0.06;
    pos.setXYZ(i, x * swell, y, z * swell * flattenY);
  }
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Massive distant horizon silhouette gliding far behind the reef fog during the
 * Chapter 1 opening anomaly. Multi-part organic anatomy (spine segments, arched
 * dorsal ridge plates, swept pectoral wing-fins, forked tail fluke, and faint
 * gill-slit whispers). Deliberately unreadable—evokes awe, never jump-scare horror.
 */
export function createHorizonLeviathanSilhouette(): HorizonLeviathanRig {
  const group = new THREE.Group();
  group.name = 'ch1-horizon-leviathan';
  group.visible = false;

  const disposables: Array<{ dispose(): void }> = [];

  const bodyMat = new THREE.MeshBasicMaterial({
    color: '#062231',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: true,
  });
  const finMat = new THREE.MeshBasicMaterial({
    color: '#0a3142',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: true,
  });
  const slitMat = new THREE.MeshBasicMaterial({
    color: '#58c9cf',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: true,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(bodyMat, finMat, slitMat);

  const spineRoot = new THREE.Group();
  group.add(spineRoot);

  // Macro anatomical body segments (head prow -> torso -> mid -> peduncle)
  const segSpecs: Array<[number, number, number, number, number]> = [
    [1.8, 3.6, 8.5, 16, 0.2],   // head prow
    [3.6, 4.9, 12.0, 14, 1.1],  // shoulders
    [4.9, 4.2, 13.5, 14, 2.0],  // mid torso
    [4.2, 2.6, 12.0, 12, 2.9],  // aft body
    [2.6, 1.25, 10.5, 10, 3.7], // peduncle
  ];
  let cursorX = 18.0;
  for (let i = 0; i < segSpecs.length; i++) {
    const [rt, rb, len, segs, seed] = segSpecs[i];
    const geo = createDeformedBodySegment(rt, rb, len, segs, seed);
    const mesh = new THREE.Mesh(geo, bodyMat);
    mesh.position.set(cursorX - len * 0.42, Math.sin(i * 0.65) * 0.65, 0);
    spineRoot.add(mesh);
    disposables.push(geo);
    cursorX -= len * 0.78;
  }

  // Swept pectoral wing-fins (ExtrudeGeometry silhouette)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(-5.5, 3.8, -13.5, 9.2);
  finShape.quadraticCurveTo(-16.0, 9.4, -14.2, 6.2);
  finShape.quadraticCurveTo(-9.0, -0.5, -2.5, -2.2);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  finGeo.computeVertexNormals();
  disposables.push(finGeo);

  const leftWing = new THREE.Mesh(finGeo, finMat);
  leftWing.position.set(7.2, -0.9, 2.8);
  leftWing.rotation.set(Math.PI * 0.42, -0.22, -0.18);
  spineRoot.add(leftWing);

  const rightWing = new THREE.Mesh(finGeo, finMat);
  rightWing.position.set(7.2, -0.9, -2.8);
  rightWing.rotation.set(-Math.PI * 0.42, 0.22, -0.18);
  spineRoot.add(rightWing);

  // Dorsal ancient ridge plates (7 distinct meso fins along spine)
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-2.4, 0);
  plateShape.quadraticCurveTo(-0.4, 2.6, 1.8, 3.2);
  plateShape.quadraticCurveTo(2.4, 1.6, 1.9, 0);
  plateShape.closePath();
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.4,
    bevelEnabled: false,
  });
  plateGeo.translate(0, 0, -0.2);
  disposables.push(plateGeo);

  for (let i = 0; i < 6; i++) {
    const plate = new THREE.Mesh(plateGeo, finMat);
    const s = 1.05 - Math.abs(i - 2.2) * 0.16;
    plate.scale.set(s, s * (0.72 + (i % 2) * 0.18), 1);
    plate.position.set(9.5 - i * 5.6, 2.8 + Math.sin(i * 0.7) * 0.4, 0);
    spineRoot.add(plate);
  }

  // Forked colossal tail fluke
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0);
  flukeShape.quadraticCurveTo(-5.5, 4.8, -11.0, 9.6);
  flukeShape.quadraticCurveTo(-7.2, 3.0, -4.6, 0);
  flukeShape.quadraticCurveTo(-7.2, -3.0, -11.0, -9.6);
  flukeShape.quadraticCurveTo(-5.5, -4.8, 0, 0);
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.45,
    bevelEnabled: false,
  });
  flukeGeo.translate(0, 0, -0.22);
  flukeGeo.rotateX(Math.PI * 0.18);
  disposables.push(flukeGeo);

  const tailFluke = new THREE.Mesh(flukeGeo, finMat);
  tailFluke.position.set(cursorX + 1.5, 0.2, 0);
  spineRoot.add(tailFluke);

  // Subtle distant gill-slit wisps (5 tiny dim cyan arcs)
  for (let i = 0; i < 4; i++) {
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(10.5 - i * 2.4, -0.6, 3.55 - i * 0.08),
      new THREE.Vector3(10.2 - i * 2.4, 0.35, 3.9 - i * 0.08),
      new THREE.Vector3(9.8 - i * 2.4, 1.15, 3.4 - i * 0.08),
    ]);
    const arcGeo = new THREE.TubeGeometry(arcCurve, 8, 0.13, 6, false);
    const arcMesh = new THREE.Mesh(arcGeo, slitMat);
    spineRoot.add(arcMesh);
    disposables.push(arcGeo);
  }

  return {
    group,
    materials: [bodyMat, finMat, slitMat],
    update(elapsedSec: number, alpha01: number, progress01: number): void {
      const clampedAlpha = Math.max(0, Math.min(1, alpha01));
      if (clampedAlpha <= 0.01) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const p = Math.max(0, Math.min(1, progress01));
      // Glide majestically across far horizon from left-to-right behind the reef fog
      group.position.set(
        THREE.MathUtils.lerp(-58, 62, p),
        12.5 + Math.sin(elapsedSec * 0.45) * 1.4,
        -112,
      );
      group.rotation.set(0.04, 0.18, Math.sin(elapsedSec * 0.35) * 0.025);
      tailFluke.rotation.z = Math.sin(elapsedSec * 0.9) * 0.14;
      leftWing.rotation.z = -0.18 + Math.sin(elapsedSec * 0.6) * 0.06;
      rightWing.rotation.z = -0.18 + Math.sin(elapsedSec * 0.6) * 0.06;

      bodyMat.opacity = clampedAlpha * 0.68;
      finMat.opacity = clampedAlpha * 0.52;
      slitMat.opacity = clampedAlpha * (0.16 + Math.sin(elapsedSec * 1.4) * 0.06);
    },
    dispose(): void {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}

/**
 * Interactive Chapter 1 Anomaly Resonance Stone (Silence Archive Evidence #01).
 * 3-tier procedural asset: sculpted monolith pedestal, 3 fractured floating/tilted
 * shards, 2 curved brass-verdigris acoustic arcs, barnacle/coral buds, and 2 off-phase
 * glowing resonance rings (>= 14 distinct sub-meshes).
 */
export function createCh1AnomalyStoneRig(
  coralTex: { map: THREE.Texture; bumpMap: THREE.Texture },
  allowPointLight: boolean,
): Ch1AnomalyStoneRig {
  const group = new THREE.Group();
  group.name = 'ch1-anomaly-stone';

  const disposables: Array<{ dispose(): void }> = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#46616e',
    vertexColors: true,
    map: coralTex.map,
    bumpMap: coralTex.bumpMap,
    bumpScale: 0.75,
    roughness: 0.84,
    metalness: 0.08,
  });
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#5b8a99',
    map: coralTex.map,
    bumpMap: coralTex.bumpMap,
    bumpScale: 0.45,
    roughness: 0.42,
    metalness: 0.25,
    emissive: new THREE.Color('#135361'),
    emissiveIntensity: 0.65,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#8e845c',
    roughness: 0.48,
    metalness: 0.68,
    emissive: new THREE.Color('#1c2a24'),
    emissiveIntensity: 0.15,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#89fff5',
    emissive: new THREE.Color('#38f2e0'),
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.1,
  });
  const ringMatA = new THREE.MeshBasicMaterial({
    color: '#7ef5eb',
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ringMatB = new THREE.MeshBasicMaterial({
    color: '#f5cf6e',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(stoneMat, shardMat, brassMat, coreMat, ringMatA, ringMatB);

  // Macro base plinth (sculpted eroded rock)
  const baseGeo = createSculptedBoulderGeometry(1.75, 2);
  baseGeo.scale(1.18, 0.52, 1.12);
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.position.y = 0.25;
  group.add(baseMesh);
  disposables.push(baseGeo);

  // Macro central tuning monolith (displaced octagonal lathe)
  const lathePts: THREE.Vector2[] = [
    new THREE.Vector2(0.95, 0.0),
    new THREE.Vector2(0.84, 0.9),
    new THREE.Vector2(0.62, 2.05),
    new THREE.Vector2(0.76, 2.65),
    new THREE.Vector2(0.46, 3.45),
    new THREE.Vector2(0.18, 3.95),
    new THREE.Vector2(0.0, 4.05),
  ];
  const monolithGeo = new THREE.LatheGeometry(lathePts, 9);
  const mPos = monolithGeo.attributes.position as THREE.BufferAttribute;
  const mColors = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    const n = Math.sin(x * 3.1 + y * 2.4) * 0.09 + Math.cos(z * 2.9 - y * 1.9) * 0.07;
    mPos.setXYZ(i, x + n, y, z + n * 0.8);
    const shade = 0.62 + (y / 4.05) * 0.32 + Math.sin(x * 5 + y * 3) * 0.06;
    mColors[i * 3] = shade * 0.86;
    mColors[i * 3 + 1] = shade;
    mColors[i * 3 + 2] = shade * 1.06;
  }
  monolithGeo.setAttribute('color', new THREE.BufferAttribute(mColors, 3));
  monolithGeo.computeVertexNormals();
  const monolith = new THREE.Mesh(monolithGeo, stoneMat);
  monolith.position.y = 0.35;
  monolith.rotation.z = 0.08;
  group.add(monolith);
  disposables.push(monolithGeo);

  // Glowing acoustic core crystal embedded in the fissure
  const coreGeo = new THREE.OctahedronGeometry(0.42, 1);
  coreGeo.scale(0.68, 1.45, 0.56);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(0.05, 2.35, 0.52);
  group.add(coreMesh);
  disposables.push(coreGeo);

  // 2 curved tarnished-brass acoustic tuning arcs hugging the monolith
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.92, 0.9, -0.35),
      new THREE.Vector3(side * 1.25, 2.15, 0.25),
      new THREE.Vector3(side * 0.78, 3.25, 0.55),
      new THREE.Vector3(side * 0.22, 3.65, 0.2),
    ]);
    const arcGeo = new THREE.TubeGeometry(curve, 16, 0.065, 6, false);
    const arc = new THREE.Mesh(arcGeo, brassMat);
    group.add(arc);
    disposables.push(arcGeo);
  }

  // 3 fractured orbiting resonance shards
  const shards: THREE.Object3D[] = [];
  const shardGeo = createSculptedBoulderGeometry(0.32, 1);
  shardGeo.scale(0.62, 1.65, 0.45);
  disposables.push(shardGeo);
  for (let i = 0; i < 3; i++) {
    const shard = new THREE.Mesh(shardGeo, shardMat);
    const a = (i * Math.PI * 2) / 3 + 0.4;
    shard.position.set(Math.cos(a) * 1.45, 1.9 + i * 0.48, Math.sin(a) * 1.25);
    shard.rotation.set(0.25 * i, a, -0.2);
    shard.userData.baseAngle = a;
    shard.userData.baseY = shard.position.y;
    group.add(shard);
    shards.push(shard);
  }

  // 4 encrusted reef barnacle/coral buds around base (meso detail)
  const budGeo = createSculptedBoulderGeometry(0.28, 0);
  disposables.push(budGeo);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.55 + 0.35;
    const bud = new THREE.Mesh(budGeo, stoneMat);
    bud.position.set(Math.cos(a) * 1.35, 0.45 + (i % 2) * 0.14, Math.sin(a) * 1.22);
    bud.scale.set(0.85, 0.65 + (i % 2) * 0.35, 0.85);
    group.add(bud);
  }

  // 2 off-phase humming echo rings (broken song visual signifier)
  const ringGeoA = new THREE.TorusGeometry(1.55, 0.045, 8, 36);
  const ringGeoB = new THREE.TorusGeometry(2.05, 0.032, 8, 36);
  const ringA = new THREE.Mesh(ringGeoA, ringMatA);
  ringA.position.y = 2.35;
  ringA.rotation.x = Math.PI * 0.46;
  const ringB = new THREE.Mesh(ringGeoB, ringMatB);
  ringB.position.y = 2.15;
  ringB.rotation.set(Math.PI * 0.52, 0.25, 0);
  group.add(ringA, ringB);
  disposables.push(ringGeoA, ringGeoB);

  let beaconLight: THREE.PointLight | null = null;
  if (allowPointLight) {
    beaconLight = new THREE.PointLight('#45f2e0', 1.65, 11, 1.5);
    beaconLight.position.set(0, 2.6, 0.9);
    group.add(beaconLight);
  }

  return {
    group,
    coreMat,
    ringMats: [ringMatA, ringMatB],
    shards,
    beaconLight,
    update(elapsedSec: number, discovered: boolean): void {
      const pulse = Math.sin(elapsedSec * (discovered ? 1.8 : 3.4));
      const wobble = Math.sin(elapsedSec * 5.7) * (discovered ? 0.0 : 0.18);
      coreMat.emissiveIntensity = (discovered ? 2.1 : 1.35) + pulse * 0.35 + wobble;
      ringA.rotation.z = elapsedSec * (discovered ? 0.45 : 0.95);
      ringA.scale.setScalar(1.0 + Math.sin(elapsedSec * 2.2) * 0.12);
      ringB.rotation.z = -elapsedSec * (discovered ? 0.35 : 1.35);
      ringB.scale.setScalar(1.0 + Math.sin(elapsedSec * 2.2 + 1.8) * 0.14);
      ringMatA.opacity = discovered ? 0.48 : 0.38 + pulse * 0.16;
      ringMatB.opacity = discovered ? 0.18 : 0.28 + Math.cos(elapsedSec * 3.1) * 0.14;
      if (beaconLight) {
        beaconLight.intensity = discovered ? 2.3 : 1.45 + pulse * 0.45;
      }
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const baseA = Number(s.userData.baseAngle) || 0;
        const baseY = Number(s.userData.baseY) || 2;
        const a = baseA + elapsedSec * (discovered ? 0.22 : 0.55);
        s.position.set(
          Math.cos(a) * 1.45,
          baseY + Math.sin(elapsedSec * 2.1 + i * 1.9) * 0.18,
          Math.sin(a) * 1.25,
        );
        s.rotation.y = -a;
      }
    },
    dispose(): void {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}

/**
 * Lightweight Echo Memory Trail along the Ch1 egg pull path (z = 1.0 -> -84.0).
 * Hidden until the player sings Call [E], then softly illuminates a drifting
 * ribbon and bioluminescent motes pulling toward the abyssal crevice.
 */
export function createEchoMemoryTrailRig(): EchoMemoryTrailRig {
  const group = new THREE.Group();
  group.name = 'ch1-echo-memory-trail';
  group.visible = false;

  const ribbonPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const p = i / 18;
    const z = THREE.MathUtils.lerp(1.0, -84.0, p);
    const x = Math.sin(p * Math.PI * 3.0) * 2.2;
    const y = THREE.MathUtils.lerp(2.7, -1.35, p) + Math.sin(p * Math.PI * 4.5) * 0.45;
    ribbonPts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(ribbonPts);
  const ribbonGeo = new THREE.TubeGeometry(curve, 64, 0.085, 6, false);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: '#6dfaf0',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  group.add(ribbonMesh);

  // Secondary thinner golden filament recalling Mama Fish's egg
  const goldRibbonGeo = new THREE.TubeGeometry(curve, 48, 0.04, 5, false);
  const goldRibbonMat = new THREE.MeshBasicMaterial({
    color: '#ffe399',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const goldMesh = new THREE.Mesh(goldRibbonGeo, goldRibbonMat);
  goldMesh.position.y = 0.16;
  group.add(goldMesh);

  // Instanced sculpted mote droplets flowing along the echo ribbon
  const moteCount = 36;
  const moteGeo = new THREE.OctahedronGeometry(0.16, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: '#b8fff9',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  motes.frustumCulled = false;
  group.add(motes);

  const dummy = new THREE.Object3D();
  const ptScratch = new THREE.Vector3();

  return {
    group,
    update(elapsedSec: number, intensity01: number): void {
      const a = Math.max(0, Math.min(1, intensity01));
      if (a <= 0.01) {
        group.visible = false;
        return;
      }
      group.visible = true;
      ribbonMat.opacity = a * 0.24;
      goldRibbonMat.opacity = a * 0.2;
      moteMat.opacity = a * 0.72;

      for (let i = 0; i < moteCount; i++) {
        const u = (i / moteCount + elapsedSec * 0.11) % 1;
        curve.getPointAt(u, ptScratch);
        const swirl = elapsedSec * 2.1 + i * 0.9;
        dummy.position.set(
          ptScratch.x + Math.cos(swirl) * 0.45,
          ptScratch.y + Math.sin(swirl * 0.85) * 0.28,
          ptScratch.z,
        );
        const s = (0.55 + Math.sin(elapsedSec * 3.8 + i) * 0.35) * (1 - u * 0.2);
        dummy.scale.set(s, s * 1.35, s);
        dummy.rotation.set(swirl * 0.5, swirl, 0);
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
    },
    dispose(): void {
      ribbonGeo.dispose();
      ribbonMat.dispose();
      goldRibbonGeo.dispose();
      goldRibbonMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
    },
  };
}
