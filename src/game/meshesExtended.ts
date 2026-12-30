import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  PBRSurfaceTextures,
  createSkinAlbedoTexture,
  getCachedContactShadowTexture,
} from './textures';
import {
  ExpressiveEyePair,
  applySubsurfaceFresnelSkin,
  createExpressiveEyePair,
} from './characterAnimation';

function freezeStaticMesh(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

/**
 * Soft seabed contact shadow disc placed under Mama Fish for stronger spatial grounding.
 */
export function createContactShadowDisc(): THREE.Mesh {
  const tex = getCachedContactShadowTexture();
  const geo = new THREE.CircleGeometry(1.15, 16);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  return mesh;
}

export interface BlackSmokerVentRig {
  group: THREE.Group;
  rimMat: THREE.MeshStandardMaterial;
  plumeRings: THREE.Mesh[];
  glowLight: THREE.PointLight;
}

/**
 * Chapter 5: Black Smoker hydrothermal chimney with warning/eruption magma rim and rising plume rings.
 */
export function createBlackSmokerVentRig(
  lowQuality = false,
  extraPointLights = true,
): BlackSmokerVentRig {
  const group = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x261f24,
    roughness: 0.92,
    metalness: 0.14,
  });
  const sulfurMat = new THREE.MeshStandardMaterial({
    color: 0x70512c,
    roughness: 0.68,
    metalness: 0.28,
  });

  // Sculpted volcanic mineral chimney silhouette via LatheGeometry
  const ventPts = [
    new THREE.Vector2(2.35, -0.3),
    new THREE.Vector2(2.05, 0.7),
    new THREE.Vector2(1.55, 1.85),
    new THREE.Vector2(1.68, 2.55),
    new THREE.Vector2(1.22, 3.65),
    new THREE.Vector2(1.32, 4.1),
    new THREE.Vector2(1.02, 4.35),
    new THREE.Vector2(0.72, 3.9),
  ];
  const stack = new THREE.Mesh(
    new THREE.LatheGeometry(ventPts, lowQuality ? 8 : 13),
    basaltMat,
  );
  freezeStaticMesh(stack);
  group.add(stack);

  // Sulfur mineral crust collar near crater mouth + 4 jagged basalt buttress spurs
  const sulfurCollar = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.16, 6, lowQuality ? 10 : 16),
    sulfurMat,
  );
  sulfurCollar.rotation.x = Math.PI / 2;
  sulfurCollar.position.y = 4.02;
  freezeStaticMesh(sulfurCollar);
  group.add(sulfurCollar);

  const buttressGeo = new THREE.ConeGeometry(0.62, 2.35, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const spur = new THREE.Mesh(buttressGeo, basaltMat);
    spur.position.set(Math.cos(a) * 1.55, 1.05, Math.sin(a) * 1.55);
    spur.rotation.z = -Math.cos(a) * 0.26;
    spur.rotation.x = Math.sin(a) * 0.26;
    freezeStaticMesh(spur);
    group.add(spur);
  }

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xff7b3b,
    emissive: new THREE.Color('#ff541f'),
    emissiveIntensity: 0.8,
    roughness: 0.35,
  });
  const craterRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.2, lowQuality ? 6 : 8, lowQuality ? 10 : 16),
    rimMat,
  );
  craterRim.rotation.x = Math.PI / 2;
  craterRim.position.y = 4.28;
  freezeStaticMesh(craterRim);
  group.add(craterRim);

  // Glowing magma fissure seams pulsing in sync with rimMat
  const fissureGeo = new THREE.BoxGeometry(0.11, 1.35, 0.16);
  for (let f = 0; f < 3; f++) {
    const fa = (f / 3) * Math.PI * 2 + 0.2;
    const seam = new THREE.Mesh(fissureGeo, rimMat);
    seam.position.set(Math.cos(fa) * 1.36, 2.75 + (f % 2) * 0.35, Math.sin(fa) * 1.36);
    seam.rotation.y = -fa;
    seam.rotation.z = (f % 2 === 0 ? 1 : -1) * 0.14;
    freezeStaticMesh(seam);
    group.add(seam);
  }

  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xff8e47,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const plumeRings: THREE.Mesh[] = [];
  const plumeRingGeo = new THREE.TorusGeometry(0.7, 0.08, 6, 12);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(plumeRingGeo, plumeMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.setScalar(1 + i * 0.35);
    ring.position.y = 4.8 + i * 1.4;
    group.add(ring);
    plumeRings.push(ring);
  }

  const glowLight = new THREE.PointLight('#ff6a2e', 1.9, 15, 1.45);
  glowLight.position.y = 4.6;
  glowLight.visible = extraPointLights;
  glowLight.userData.isSecondaryLight = true;
  group.add(glowLight);

  return { group, rimMat, plumeRings, glowLight };
}

export interface QueenAnglerRig {
  group: THREE.Group;
  pedunclePivot: THREE.Group;
  tailPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  leftFinRays: THREE.Mesh[];
  rightFinRays: THREE.Mesh[];
  escaArm: THREE.Group;
  eyes: ExpressiveEyePair;
  escaMat: THREE.MeshStandardMaterial;
  escaLight: THREE.PointLight;
}

/**
 * Chapter 5 & 6: Queen Anglerfish with royal luminescent crown, articulated peduncle-to-tail,
 * fanged lower jaw, 3-ray feathering pectoral fins, eyebrowed royal eyes, and swaying escort esca bulb.
 */
export function createQueenAnglerRig(
  lowQuality = false,
  extraPointLights = true,
  fishScaleTex?: PBRSurfaceTextures,
): QueenAnglerRig {
  const group = new THREE.Group();

  const queenSkinMap = createSkinAlbedoTexture({
    presetId: 'queen_angler',
    dorsalAccentHex: '#7d63a8',
    ventralHighlightHex: '#d8f4f8',
    lateralBandHex: '#7efcf2',
  });
  const bodyMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x4b2959,
        map: queenSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        roughness: 0.42,
        metalness: 0.14,
        emissive: new THREE.Color('#341945'),
        emissiveIntensity: 0.85,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x4b2959,
        map: queenSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.68, 0.68),
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        roughness: 0.28,
        metalness: 0.14,
        clearcoat: 0.88,
        clearcoatRoughness: 0.1,
        iridescence: 0.74,
        iridescenceIOR: 1.38,
        sheen: 0.35,
        sheenColor: new THREE.Color('#70fff0'),
        emissive: new THREE.Color('#341945'),
        emissiveIntensity: 0.85,
      });
  applySubsurfaceFresnelSkin(bodyMat, '#52f7e8', 0.42);

  // Sculpted abyssal angler LatheGeometry fuselage (heavy broad cranium -> muscular peduncle)
  const anglerProfile: THREE.Vector2[] = [];
  const profileSteps = 14;
  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps; // 0 = nose (+Z), 1 = peduncle (-Z)
    const r = Math.sin(Math.pow(t, 0.48) * Math.PI) * (1.16 - 0.34 * t);
    const z = (0.44 - t) * 2.85;
    anglerProfile.push(new THREE.Vector2(Math.max(0.03, r), z));
  }
  const bodyGeo = new THREE.LatheGeometry(anglerProfile, lowQuality ? 14 : 24);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.88, 1.0, 1.0);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = !lowQuality;
  group.add(body);

  // Royal 5-spine bioluminescent crown crest + lateral flank photophore pearls
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x6ef7eb,
    emissive: new THREE.Color('#2ce0cf'),
    emissiveIntensity: 1.05,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const spineGeo = new THREE.ConeGeometry(0.065, 0.52, 6);
  for (let s = 0; s < 5; s++) {
    const frac = s / 4;
    const crownSpine = new THREE.Mesh(spineGeo, finMat);
    crownSpine.position.set(0, 0.92 - frac * 0.24, 0.16 - frac * 0.92);
    crownSpine.rotation.x = -0.32 - frac * 0.14;
    crownSpine.scale.setScalar(1.05 - frac * 0.28);
    group.add(crownSpine);
  }
  const photophoreGeo = new THREE.SphereGeometry(0.045, 7, 6);
  for (let p = 0; p < 5; p++) {
    const pz = 0.45 - p * 0.38;
    const px = 0.94 - p * 0.08;
    const py = -0.05 + Math.sin(p * 0.7) * 0.06;
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const pearl = new THREE.Mesh(photophoreGeo, finMat);
      pearl.position.set(side * px, py, pz);
      group.add(pearl);
    }
  }

  // Sculpted organic scalloped pectoral fins + 3 articulated glowing fin-ray ribs
  const rayGeo = new THREE.CapsuleGeometry(0.022, 0.76, 3, 5);
  const pecWingShape = new THREE.Shape();
  pecWingShape.moveTo(0, 0);
  pecWingShape.quadraticCurveTo(0.45, 0.22, 0.86, 0.56);
  pecWingShape.quadraticCurveTo(0.68, 0.74, 0.28, 0.64);
  pecWingShape.quadraticCurveTo(-0.04, 0.35, 0, 0);
  const pecFinGeo = new THREE.ExtrudeGeometry(pecWingShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  pecFinGeo.rotateZ(Math.PI / 2);

  const leftFin = new THREE.Mesh(pecFinGeo, finMat);
  leftFin.position.set(-0.88, -0.1, 0.1);
  leftFin.rotation.z = 1.1;
  const leftFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(rayGeo, finMat);
    ray.position.set(0, 0.14, (r - 1) * 0.15);
    leftFin.add(ray);
    leftFinRays.push(ray);
  }
  group.add(leftFin);

  const rightFin = new THREE.Mesh(pecFinGeo, finMat);
  rightFin.position.set(0.88, -0.1, 0.1);
  rightFin.scale.x = -1;
  rightFin.rotation.z = -1.1;
  const rightFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(rayGeo, finMat);
    ray.position.set(0, 0.14, (r - 1) * 0.15);
    rightFin.add(ray);
    rightFinRays.push(ray);
  }
  group.add(rightFin);

  // Articulated caudal peduncle -> scalloped abyssal caudal tail fan
  const pedunclePivot = new THREE.Group();
  pedunclePivot.position.z = -1.15;
  const pedMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.56, 10), bodyMat);
  pedMesh.rotation.x = Math.PI / 2;
  pedMesh.position.z = -0.22;
  pedunclePivot.add(pedMesh);

  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.42;
  const tailFanShape = new THREE.Shape();
  tailFanShape.moveTo(0, 0);
  tailFanShape.quadraticCurveTo(-0.4, 0.68, -1.06, 0.72);
  tailFanShape.quadraticCurveTo(-0.62, 0.22, -0.78, 0);
  tailFanShape.quadraticCurveTo(-0.62, -0.22, -1.06, -0.72);
  tailFanShape.quadraticCurveTo(-0.4, -0.68, 0, 0);
  const tailGeo = new THREE.ExtrudeGeometry(tailFanShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  tailGeo.rotateY(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, finMat);
  tail.position.x = 0.02;
  tailPivot.add(tail);
  pedunclePivot.add(tailPivot);
  group.add(pedunclePivot);

  // Expressive Royal Eyes
  const eyes = createExpressiveEyePair({
    radius: 0.165,
    offsetX: 0.52,
    offsetY: 0.28,
    offsetZ: 0.96,
    irisColorHex: '#52fff0',
    irisEmissiveHex: '#28d8c8',
    eyelidColorHex: '#4b2959',
    eyebrowColorHex: '#7efcf0',
    lowQuality,
  });
  group.add(eyes.left.socket, eyes.right.socket);

  // Hinged Lower Jaw + Upper Maxilla with Curved Inward-Hooked Pearlescent Fangs
  const fangMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xe6faf8,
        emissive: new THREE.Color('#388c86'),
        emissiveIntensity: 0.4,
        roughness: 0.25,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf0fffd,
        emissive: new THREE.Color('#388c86'),
        emissiveIntensity: 0.42,
        roughness: 0.14,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
      });
  const fangCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.16, 0.04),
    new THREE.Vector3(0, 0.28, -0.05),
  ]);
  const fangGeo = new THREE.TubeGeometry(fangCurve, 7, 0.028, 6, false);

  // Upper maxilla curved fangs
  for (let u = -1; u <= 1; u += 2) {
    const upperFang = new THREE.Mesh(fangGeo, fangMat);
    upperFang.position.set(u * 0.22, -0.04, 1.24);
    upperFang.rotation.x = Math.PI - 0.12;
    group.add(upperFang);
  }

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.24, 0.95);
  const lowerJawMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), bodyMat);
  lowerJawMesh.scale.set(1.04, 0.38, 1.18);
  lowerJawMesh.position.set(0, -0.05, 0.28);
  jawPivot.add(lowerJawMesh);

  for (let i = -2; i <= 2; i++) {
    const fang = new THREE.Mesh(fangGeo, fangMat);
    fang.position.set(i * 0.16, 0.02, 0.46 - Math.abs(i) * 0.08);
    fang.scale.setScalar(i === 0 ? 1.18 : 0.96);
    jawPivot.add(fang);
  }
  group.add(jawPivot);

  // Swaying curved illicium lure stalk & glowing crystal crown esca lantern with sensory filaments
  const escaArm = new THREE.Group();
  escaArm.position.set(0, 0.72, 0.45);
  const stalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.83, 0.7),
    new THREE.Vector3(0, 0.46, 1.47),
  ]);
  const stalk = new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 12, 0.055, 7, false), bodyMat);
  escaArm.add(stalk);

  const escaMat = new THREE.MeshStandardMaterial({
    color: 0xd9fffb,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const escaBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), escaMat);
  escaBulb.position.set(0, 0.4, 1.49);
  escaArm.add(escaBulb);

  const escaCalyxMat = new THREE.MeshPhysicalMaterial({
    color: 0xbafff8,
    emissive: new THREE.Color('#38f5e6'),
    emissiveIntensity: 0.35,
    roughness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.9,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const escaCalyx = new THREE.Mesh(new THREE.OctahedronGeometry(0.31, 1), escaCalyxMat);
  escaCalyx.scale.set(0.92, 1.16, 0.92);
  escaCalyx.position.set(0, 0.4, 1.49);
  escaArm.add(escaCalyx);

  const filamentGeo = new THREE.ConeGeometry(0.032, 0.36, 5);
  for (let f = -1; f <= 1; f++) {
    const filament = new THREE.Mesh(filamentGeo, escaMat);
    filament.position.set(f * 0.12, 0.14, 1.49 + Math.abs(f) * 0.04);
    filament.rotation.x = Math.PI + 0.15;
    filament.rotation.z = f * 0.22;
    escaArm.add(filament);
  }

  const escaLight = new THREE.PointLight('#38f5e4', 2.4, 15, 1.4);
  escaLight.position.set(0, 0.4, 1.6);
  escaLight.visible = extraPointLights;
  escaLight.userData.isSecondaryLight = true;
  escaArm.add(escaLight);
  group.add(escaArm);

  return {
    group,
    pedunclePivot,
    tailPivot,
    jawPivot,
    leftFin,
    rightFin,
    leftFinRays,
    rightFinRays,
    escaArm,
    eyes,
    escaMat,
    escaLight,
  };
}

/**
 * Chapter 5: Deep Luminary Pearl pickup inside a volcanic obsidian calyx.
 */
export function createLurePearlPickupRig(
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x22202c,
    roughness: 0.38,
    metalness: 0.38,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.28,
    metalness: 0.78,
  });

  // Sculpted volcanic calyx cup under the obsidian petals
  const cupPts = [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.32, -0.28),
    new THREE.Vector2(0.42, -0.08),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.18, -0.02),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, lowQuality ? 8 : 12), obsidianMat);
  group.add(cup);

  const filigreeRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 6, 16), goldTrimMat);
  filigreeRing.rotation.x = Math.PI / 2;
  filigreeRing.position.y = 0.04;
  group.add(filigreeRing);

  const petalGeo = new THREE.ConeGeometry(0.24, 0.92, 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, obsidianMat);
    petal.position.set(Math.cos(a) * 0.42, 0.16, Math.sin(a) * 0.42);
    petal.rotation.z = -Math.cos(a) * 0.56;
    petal.rotation.x = Math.sin(a) * 0.56;
    group.add(petal);
  }

  const pearlMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xfff0d4,
        emissive: new THREE.Color('#ffb74d'),
        emissiveIntensity: 1.9,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xfff4dc,
        emissive: new THREE.Color('#ffb74d'),
        emissiveIntensity: 1.8,
        clearcoat: 1.0,
        iridescence: 1.0,
        roughness: 0.08,
      });
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), pearlMat);
  pearl.position.y = 0.4;
  group.add(pearl);

  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.024, 6, 18), goldTrimMat);
  crownHalo.position.y = 0.4;
  crownHalo.rotation.set(0.55, 0.35, 0);
  group.add(crownHalo);

  const light = new THREE.PointLight('#ffbe5c', 2.2, 13, 1.45);
  light.position.y = 0.65;
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return group;
}

export interface AbyssalHeartAltarRig {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  beaconLight: THREE.PointLight;
}

/**
 * Chapter 6: Abyssal Heart Altar cradling Mama Fish's Egg at the deepest point of the trench.
 */
export function createAbyssalHeartAltarRig(
  lowQuality = false,
  extraPointLights = true,
): AbyssalHeartAltarRig {
  const group = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x162638,
    roughness: 0.82,
    metalness: 0.18,
  });
  const runeBrassMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x9c824c,
        roughness: 0.34,
        metalness: 0.72,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x9c824c,
        roughness: 0.28,
        metalness: 0.78,
        clearcoat: 0.3,
      });

  // Stepped beveled octagonal altar dais via LatheGeometry
  const daisPts = [
    new THREE.Vector2(3.85, -0.22),
    new THREE.Vector2(3.55, 0.28),
    new THREE.Vector2(3.15, 0.36),
    new THREE.Vector2(2.92, 0.84),
    new THREE.Vector2(2.45, 0.94),
    new THREE.Vector2(2.18, 1.24),
    new THREE.Vector2(1.55, 1.24),
    new THREE.Vector2(1.15, 1.02),
    new THREE.Vector2(0.01, 1.02),
  ];
  const dais = new THREE.Mesh(
    new THREE.LatheGeometry(daisPts, lowQuality ? 8 : 12),
    basaltMat,
  );
  group.add(dais);

  const runeCollar = new THREE.Mesh(
    new THREE.TorusGeometry(2.26, 0.085, 6, lowQuality ? 16 : 24),
    runeBrassMat,
  );
  runeCollar.rotation.x = Math.PI / 2;
  runeCollar.position.y = 1.18;
  group.add(runeCollar);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x8efffa,
    emissive: new THREE.Color('#2ef5df'),
    emissiveIntensity: 2.25,
    roughness: 0.15,
    transparent: true,
    opacity: 0.92,
    fog: false,
  });

  const shardGeo = new THREE.ConeGeometry(0.4, 2.75, 5);
  const clawGeo = new THREE.BoxGeometry(0.44, 0.95, 0.62);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, crystalMat);
    shard.position.set(Math.cos(a) * 2.55, 1.68, Math.sin(a) * 2.55);
    shard.rotation.z = Math.cos(a) * 0.28;
    shard.rotation.x = -Math.sin(a) * 0.28;
    group.add(shard);

    const claw = new THREE.Mesh(clawGeo, runeBrassMat);
    claw.position.set(Math.cos(a) * 2.75, 0.95, Math.sin(a) * 2.75);
    claw.rotation.y = -a + Math.PI / 2;
    claw.rotation.x = -0.25;
    group.add(claw);
  }

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.12, 8, lowQuality ? 18 : 28),
    crystalMat,
  );
  ringMesh.position.y = 2.6;
  const innerGimbal = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.055, 6, lowQuality ? 14 : 22),
    runeBrassMat,
  );
  innerGimbal.rotation.set(Math.PI / 3, 0.4, 0);
  ringMesh.add(innerGimbal);
  group.add(ringMesh);

  const beaconLight = new THREE.PointLight('#2ef5df', 3.2, 22, 1.35);
  beaconLight.position.y = 3.1;
  beaconLight.visible = extraPointLights;
  beaconLight.userData.isSecondaryLight = true;
  group.add(beaconLight);

  return { group, ringMesh, beaconLight };
}

export interface UpdraftCurrentRig {
  group: THREE.Group;
  rings: THREE.Mesh[];
}

/**
 * Chapters 7 & 10: Rising thermal / sunlit updraft vortex rings propelling the Ascent swim.
 */
export function createUpdraftCurrentRig(
  radius: number,
  height: number,
  colorHex: string,
  lowQuality = false,
): UpdraftCurrentRig {
  const group = new THREE.Group();

  // Basalt mineral collar anchoring the thermal/sunlit jet on the seabed
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x1a303d,
    roughness: 0.86,
    metalness: 0.12,
  });
  const baseCollar = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, 0.22, 6, lowQuality ? 12 : 18),
    collarMat,
  );
  baseCollar.rotation.x = Math.PI / 2;
  baseCollar.position.y = 0.08;
  group.add(baseCollar);

  const colMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.72, radius * 0.95, height, lowQuality ? 10 : 16, 1, true),
    colMat,
  );
  tube.position.y = height * 0.45;
  group.add(tube);

  // Subtle swirling helical current filament inside the updraft column
  const helixPts: THREE.Vector3[] = [];
  const hSteps = lowQuality ? 10 : 16;
  for (let s = 0; s <= hSteps; s++) {
    const t = s / hSteps;
    const ang = t * Math.PI * 3.2;
    const hr = radius * (0.48 - t * 0.16);
    helixPts.push(new THREE.Vector3(Math.cos(ang) * hr, t * height * 0.88, Math.sin(ang) * hr));
  }
  const helixGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), hSteps, 0.045, 5, false);
  group.add(new THREE.Mesh(helixGeo, colMat));

  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rings: THREE.Mesh[] = [];
  const ringGeo = new THREE.TorusGeometry(radius * 0.78, 0.08, 6, lowQuality ? 12 : 20);
  const finGeo = new THREE.ConeGeometry(0.11, 0.34, 4);
  const ringRadius = radius * 0.78;
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (i / 3) * height;
    for (let f = 0; f < 3; f++) {
      const fa = (f / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, ringMat);
      fin.position.set(Math.cos(fa) * ringRadius, Math.sin(fa) * ringRadius, -0.14);
      fin.rotation.x = -Math.PI / 2;
      ring.add(fin);
    }
    group.add(ring);
    rings.push(ring);
  }

  return { group, rings };
}

export interface YoungWhaleRescueRig {
  group: THREE.Group;
  whaleGroup: THREE.Group;
  jawPivot: THREE.Group;
  leftFlipper: THREE.Group;
  rightFlipper: THREE.Group;
  leftFlipperTip: THREE.Group;
  rightFlipperTip: THREE.Group;
  flukePivot: THREE.Group;
  eyes: ExpressiveEyePair;
  cableGroup: THREE.Group;
  valveGroup: THREE.Group;
  valveMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
}

/**
 * Chapter 7: Juvenile singing whale calf tethered beside a pressure release valve,
 * upgraded with ventral baleen throat pleats, eyebrowed blinking eyes, singing jaw,
 * 2-joint sweeping flippers, and articulated fluke.
 */
export function createYoungWhaleRescueRig(
  lowQuality = false,
  extraPointLights = true,
  organicTex?: PBRSurfaceTextures,
): YoungWhaleRescueRig {
  const group = new THREE.Group();
  const whaleGroup = new THREE.Group();

  const skinMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x264f73,
        map: organicTex?.map ?? null,
        normalMap: organicTex?.normalMap ?? null,
        roughnessMap: organicTex?.roughnessMap ?? null,
        roughness: 0.48,
        emissive: new THREE.Color('#0f273d'),
        emissiveIntensity: 0.35,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x264f73,
        map: organicTex?.map ?? null,
        normalMap: organicTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: organicTex?.roughnessMap ?? null,
        roughness: 0.3,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
        iridescence: 0.28,
        iridescenceIOR: 1.34,
        emissive: new THREE.Color('#0f273d'),
        emissiveIntensity: 0.35,
      });
  applySubsurfaceFresnelSkin(skinMat, '#68d5ff', 0.36);

  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x99e0ff,
    emissive: new THREE.Color('#2a80b8'),
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  const whaleBodyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, -2.75),
    new THREE.Vector2(0.32, -2.35),
    new THREE.Vector2(0.62, -1.75),
    new THREE.Vector2(0.98, -0.95),
    new THREE.Vector2(1.26, -0.15),
    new THREE.Vector2(1.36, 0.65),
    new THREE.Vector2(1.3, 1.45),
    new THREE.Vector2(1.12, 2.15),
    new THREE.Vector2(0.78, 2.68),
    new THREE.Vector2(0.34, 2.95),
    new THREE.Vector2(0.02, 3.04),
  ];
  const bodyGeo = new THREE.LatheGeometry(whaleBodyPts, lowQuality ? 12 : 20);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(1.06, 0.92, 1.0);
  const body = new THREE.Mesh(bodyGeo, skinMat);
  whaleGroup.add(body);

  // Sculpted dorsal humpback ridge
  const dorsalRidgeShape = new THREE.Shape();
  dorsalRidgeShape.moveTo(0, 0);
  dorsalRidgeShape.quadraticCurveTo(0.28, 0.36, 0.14, 0.42);
  dorsalRidgeShape.quadraticCurveTo(-0.22, 0.34, -0.68, 0.04);
  dorsalRidgeShape.closePath();
  const dorsalRidgeGeo = new THREE.ExtrudeGeometry(dorsalRidgeShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 8,
  });
  dorsalRidgeGeo.translate(0, 0, -0.06);
  dorsalRidgeGeo.rotateY(Math.PI / 2);
  const dorsalRidge = new THREE.Mesh(dorsalRidgeGeo, skinMat);
  dorsalRidge.position.set(0, 0.9, -1.05);
  whaleGroup.add(dorsalRidge);

  const bellyGeo = new THREE.SphereGeometry(1.1, lowQuality ? 10 : 14, lowQuality ? 8 : 12);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.scale.set(0.86, 0.48, 1.9);
  belly.position.set(0, -0.52, 0.35);
  whaleGroup.add(belly);

  // Ventral throat baleen grooves + flank bioluminescent calf spots
  const pleatGeo = new THREE.CapsuleGeometry(0.028, 1.55, 3, 5);
  for (let p = -3; p <= 3; p++) {
    const pleat = new THREE.Mesh(pleatGeo, skinMat);
    pleat.rotation.x = Math.PI / 2;
    pleat.position.set(p * 0.19, -0.94 + Math.abs(p) * 0.035, 1.05);
    whaleGroup.add(pleat);
  }
  const spotGeo = new THREE.SphereGeometry(0.11, 6, 5);
  for (let s = 0; s < 4; s++) {
    const spotZ = 0.85 - s * 0.72;
    const spotY = 0.28 + Math.sin(s * 1.1) * 0.12;
    const spotL = new THREE.Mesh(spotGeo, bellyMat);
    spotL.scale.set(0.35, 0.8, 1.4);
    spotL.position.set(-1.18 + s * 0.12, spotY, spotZ);
    const spotR = new THREE.Mesh(spotGeo, bellyMat);
    spotR.scale.set(0.35, 0.8, 1.4);
    spotR.position.set(1.18 - s * 0.12, spotY, spotZ);
    whaleGroup.add(spotL, spotR);
  }

  // Sculpted beveled hydrofoil 2-joint side flippers (-X left / +X right) & notched crescent tail fluke
  const flipBaseShape = new THREE.Shape();
  flipBaseShape.moveTo(0, 0.34);
  flipBaseShape.quadraticCurveTo(0.45, 0.28, 0.84, 0.12);
  flipBaseShape.lineTo(0.84, -0.18);
  flipBaseShape.quadraticCurveTo(0.38, -0.34, 0, -0.28);
  flipBaseShape.closePath();
  const flipBaseGeoR = new THREE.ExtrudeGeometry(flipBaseShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 8,
  });
  flipBaseGeoR.translate(0, 0, -0.06);
  flipBaseGeoR.rotateX(Math.PI / 2);
  const flipBaseGeoL = flipBaseGeoR.clone();
  flipBaseGeoL.rotateY(Math.PI);

  const flipTipShape = new THREE.Shape();
  flipTipShape.moveTo(0, 0.16);
  flipTipShape.quadraticCurveTo(0.42, 0.1, 0.74, -0.04);
  flipTipShape.quadraticCurveTo(0.36, -0.18, 0, -0.16);
  flipTipShape.closePath();
  const flipTipGeoR = new THREE.ExtrudeGeometry(flipTipShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8,
  });
  flipTipGeoR.translate(0, 0, -0.04);
  flipTipGeoR.rotateX(Math.PI / 2);
  const flipTipGeoL = flipTipGeoR.clone();
  flipTipGeoL.rotateY(Math.PI);

  const tubercleGeo = new THREE.SphereGeometry(0.065, 6, 5);

  const leftFlipper = new THREE.Group();
  leftFlipper.position.set(-1.12, -0.25, 0.35);
  const lFlipMesh = new THREE.Mesh(flipBaseGeoL, skinMat);
  lFlipMesh.rotation.y = 0.22;
  leftFlipper.add(lFlipMesh);
  for (let t = 0; t < 3; t++) {
    const bump = new THREE.Mesh(tubercleGeo, bellyMat);
    bump.position.set(-0.22 - t * 0.22, 0.02, 0.26 - t * 0.05);
    leftFlipper.add(bump);
  }

  const leftFlipperTip = new THREE.Group();
  leftFlipperTip.position.set(-0.78, -0.04, -0.14);
  const lTipMesh = new THREE.Mesh(flipTipGeoL, skinMat);
  lTipMesh.rotation.y = 0.28;
  leftFlipperTip.add(lTipMesh);
  leftFlipper.add(leftFlipperTip);
  whaleGroup.add(leftFlipper);

  const rightFlipper = new THREE.Group();
  rightFlipper.position.set(1.12, -0.25, 0.35);
  const rFlipMesh = new THREE.Mesh(flipBaseGeoR, skinMat);
  rFlipMesh.rotation.y = -0.22;
  rightFlipper.add(rFlipMesh);
  for (let t = 0; t < 3; t++) {
    const bump = new THREE.Mesh(tubercleGeo, bellyMat);
    bump.position.set(0.22 + t * 0.22, 0.02, 0.26 - t * 0.05);
    rightFlipper.add(bump);
  }

  const rightFlipperTip = new THREE.Group();
  rightFlipperTip.position.set(0.78, -0.04, -0.14);
  const rTipMesh = new THREE.Mesh(flipTipGeoR, skinMat);
  rTipMesh.rotation.y = -0.28;
  rightFlipperTip.add(rTipMesh);
  rightFlipper.add(rightFlipperTip);
  whaleGroup.add(rightFlipper);

  const flukePivot = new THREE.Group();
  flukePivot.position.set(0, 0, -2.75);
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.14);
  flukeShape.quadraticCurveTo(0.72, 0.04, 1.32, -0.64);
  flukeShape.quadraticCurveTo(0.55, -0.42, 0.08, -0.34);
  flukeShape.lineTo(0, -0.52);
  flukeShape.lineTo(-0.08, -0.34);
  flukeShape.quadraticCurveTo(-0.55, -0.42, -1.32, -0.64);
  flukeShape.quadraticCurveTo(-0.72, 0.04, 0, 0.14);
  flukeShape.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 10,
  });
  flukeGeo.translate(0, 0, -0.055);
  flukeGeo.rotateX(Math.PI / 2);
  const fluke = new THREE.Mesh(flukeGeo, skinMat);
  flukePivot.add(fluke);
  whaleGroup.add(flukePivot);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.28, 2.25);
  const jawShape = new THREE.Shape();
  jawShape.moveTo(-0.62, 0);
  jawShape.quadraticCurveTo(-0.56, 0.72, 0, 0.86);
  jawShape.quadraticCurveTo(0.56, 0.72, 0.62, 0);
  jawShape.quadraticCurveTo(0, 0.12, -0.62, 0);
  const jawGeo = new THREE.ExtrudeGeometry(jawShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 8,
  });
  jawGeo.translate(0, 0, -0.08);
  jawGeo.rotateX(Math.PI / 2);
  const lowerJaw = new THREE.Mesh(jawGeo, bellyMat);
  lowerJaw.position.set(0, -0.04, -0.05);
  jawPivot.add(lowerJaw);
  whaleGroup.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.16,
    offsetX: 0.96,
    offsetY: 0.16,
    offsetZ: 1.65,
    irisColorHex: '#6df5ff',
    irisEmissiveHex: '#28b4d8',
    eyelidColorHex: '#264f73',
    eyebrowColorHex: '#99e0ff',
    lowQuality,
  });
  whaleGroup.add(eyes.left.socket, eyes.right.socket);

  group.add(whaleGroup);

  // Braided mooring tether cable with iron shackle collars
  const cableGroup = new THREE.Group();
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x705842,
    emissive: new THREE.Color('#ff8844'),
    emissiveIntensity: 0.45,
    roughness: 0.72,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x394b59,
    roughness: 0.45,
    metalness: 0.62,
  });
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -3.3, 0.35),
    new THREE.Vector3(-0.08, -1.9, 0.52),
    new THREE.Vector3(0.24, -0.85, 0.35),
    new THREE.Vector3(0.05, 0.25, 0.2),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 12, 0.085, 7, false), cableMat);
  cableGroup.add(cable);
  const shackleGeo = new THREE.TorusGeometry(0.16, 0.04, 6, 12);
  const shackleBottom = new THREE.Mesh(shackleGeo, ironMat);
  shackleBottom.position.set(-0.28, -2.8, 0.42);
  shackleBottom.rotation.x = Math.PI / 2;
  const shackleTop = new THREE.Mesh(shackleGeo, ironMat);
  shackleTop.position.set(0.14, -0.35, 0.28);
  shackleTop.rotation.x = Math.PI / 2.2;
  cableGroup.add(shackleBottom, shackleTop);
  group.add(cableGroup);

  // Release Valve Pedestal with bolted flange, pressure gauge, and spoked wheel
  const valveGroup = new THREE.Group();
  valveGroup.position.set(2.4, -1.6, 1.2);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.45, 10), ironMat);
  stand.position.y = 0.72;
  valveGroup.add(stand);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 12), ironMat);
  flange.position.y = 0.07;
  valveGroup.add(flange);

  const gaugeNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), ironMat);
  gaugeNeck.position.set(0.34, 1.18, 0.08);
  gaugeNeck.rotation.z = -0.7;
  const gaugeDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12),
    bellyMat,
  );
  gaugeDial.rotation.x = Math.PI / 2;
  gaugeDial.position.set(0.46, 1.3, 0.12);
  valveGroup.add(gaugeNeck, gaugeDial);

  const valveMat = new THREE.MeshStandardMaterial({
    color: 0x62fff0,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 1.9,
    roughness: 0.28,
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.085, 8, 18), valveMat);
  wheel.position.set(0, 1.65, 0.1);
  valveGroup.add(wheel);

  const spokeGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.9, 6);
  for (let sp = 0; sp < 2; sp++) {
    const spoke = new THREE.Mesh(spokeGeo, valveMat);
    spoke.position.set(0, 1.65, 0.1);
    spoke.rotation.z = (sp * Math.PI) / 2 + Math.PI / 4;
    valveGroup.add(spoke);
  }
  group.add(valveGroup);

  const light = new THREE.PointLight('#6ec9ff', 2.2, 16, 1.4);
  light.position.set(0, 1.5, 1.2);
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return {
    group,
    whaleGroup,
    jawPivot,
    leftFlipper,
    rightFlipper,
    leftFlipperTip,
    rightFlipperTip,
    flukePivot,
    eyes,
    cableGroup,
    valveGroup,
    valveMat,
    light,
  };
}

export interface KelpSporeLanternRig {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
}

/**
 * Chapter 8: Bioluminescent Kelp Spore Lantern that flares up when Mama Fish emits Call.
 */
export function createKelpSporeLanternRig(extraPointLights = true): KelpSporeLanternRig {
  const group = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x165242,
    roughness: 0.65,
  });
  const cowlMat = new THREE.MeshStandardMaterial({
    color: 0x1d6b57,
    emissive: new THREE.Color('#0c382e'),
    emissiveIntensity: 0.35,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  // Curved organic kelp stalk + holdfast root disc
  const holdfast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.24, 9), stemMat);
  holdfast.position.y = 0.08;
  freezeStaticMesh(holdfast);
  group.add(holdfast);

  const stalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.16, 0.95, 0.08),
    new THREE.Vector3(0.12, 1.95, -0.06),
    new THREE.Vector3(0, 2.75, 0),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 12, 0.095, 7, false), stemMat);
  freezeStaticMesh(stem);
  group.add(stem);

  // Cupped kelp calyx & overhanging spore cap framing the luminous lantern orb
  const cowlPts = [
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.46, 0.42),
  ];
  const cowlGeo = new THREE.LatheGeometry(cowlPts, 10);
  const lowerCalyx = new THREE.Mesh(cowlGeo, cowlMat);
  lowerCalyx.position.y = 2.52;
  freezeStaticMesh(lowerCalyx);
  group.add(lowerCalyx);

  const upperHood = new THREE.Mesh(cowlGeo, cowlMat);
  upperHood.rotation.x = Math.PI;
  upperHood.scale.set(1.12, 0.9, 1.12);
  upperHood.position.y = 3.48;
  freezeStaticMesh(upperHood);
  group.add(upperHood);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0x99ffe0,
    emissive: new THREE.Color('#38f2b8'),
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const mainBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bulbMat);
  mainBulb.position.y = 2.95;
  freezeStaticMesh(mainBulb);
  group.add(mainBulb);

  const budGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const ribGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.66, 5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const bud = new THREE.Mesh(budGeo, bulbMat);
    bud.position.set(Math.cos(a) * 0.56, 2.48 + i * 0.1, Math.sin(a) * 0.56);
    freezeStaticMesh(bud);
    group.add(bud);

    const cageRib = new THREE.Mesh(ribGeo, stemMat);
    cageRib.position.set(Math.cos(a) * 0.46, 2.98, Math.sin(a) * 0.46);
    freezeStaticMesh(cageRib);
    group.add(cageRib);
  }

  const light = new THREE.PointLight('#3cf2b8', 1.5, 13, 1.5);
  light.position.y = 3.0;
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return { group, bulbMat, light };
}

export interface LinerSearchlightRig {
  group: THREE.Group;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
}

/**
 * Chapter 9: Sweeping emergency searchlight beacon inside the sunken liner hold.
 */
export function createLinerSearchlightRig(lowQuality = false): LinerSearchlightRig {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.45, metalness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29248, roughness: 0.3, metalness: 0.76 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: new THREE.Color('#ffaa44'),
    emissiveIntensity: 1.65,
    roughness: 0.18,
  });

  // Naval searchlight drum + cooling fin rings + brass bezel + mounting yoke
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.72, 12), ironMat);
  housing.rotation.x = Math.PI / 2;
  group.add(housing);

  const finGeo = new THREE.TorusGeometry(0.46, 0.04, 6, 14);
  for (let i = 0; i < 2; i++) {
    const fin = new THREE.Mesh(finGeo, brassMat);
    fin.position.z = -0.18 + i * 0.24;
    group.add(fin);
  }

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 6, 16), brassMat);
  bezel.position.z = 0.36;
  group.add(bezel);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.38, 12), lensMat);
  lens.position.z = 0.37;
  group.add(lens);

  const yokeArmGeo = new THREE.BoxGeometry(0.09, 0.65, 0.14);
  const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.11, 0.26), ironMat);
  yokeBase.position.y = -0.58;
  group.add(yokeBase);
  for (let s = 0; s < 2; s++) {
    const arm = new THREE.Mesh(yokeArmGeo, brassMat);
    arm.position.set(s === 0 ? -0.49 : 0.49, -0.28, 0);
    group.add(arm);
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffaa44,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(
    new THREE.ConeGeometry(3.4, 12.5, lowQuality ? 10 : 18, 1, true),
    beamMat,
  );
  beamMesh.rotation.x = -Math.PI / 2;
  beamMesh.position.z = 6.25;
  group.add(beamMesh);

  return { group, beamMesh, beamMat };
}

export interface KeshaParrotfishRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
  upperBeak: THREE.Mesh;
  jawPivot: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  leftWingRays: THREE.Mesh[];
  rightWingRays: THREE.Mesh[];
  crestFeathers: THREE.Mesh[];
  eyes: ExpressiveEyePair;
  crestMat: THREE.MeshStandardMaterial;
}

/**
 * Chapter 9: Vibrant Parrotfish Kesha with 3-plume articulated crest, 3-ray pectoral fins,
 * eyebrowed eyes, articulated upper/lower parrot beak, and loud Call amplification.
 */
export function createKeshaParrotfishRig(
  lowQuality = false,
  extraPointLights = true,
  fishScaleTex?: PBRSurfaceTextures,
): KeshaParrotfishRig {
  const group = new THREE.Group();

  const keshaSkinMap = createSkinAlbedoTexture({
    presetId: 'kesha_parrot',
    dorsalAccentHex: '#78d4cc',
    ventralHighlightHex: '#e6fffb',
    lateralBandHex: '#ffb0bf',
  });
  const bodyMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x16b8a8,
        map: keshaSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        emissive: new THREE.Color('#0c5c58'),
        emissiveIntensity: 0.4,
        roughness: 0.35,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x16b8a8,
        map: keshaSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        emissive: new THREE.Color('#0c5c58'),
        emissiveIntensity: 0.4,
        roughness: 0.28,
        clearcoat: 0.75,
        iridescence: 0.6,
      });
  applySubsurfaceFresnelSkin(bodyMat, '#45f7df', 0.38);

  // Bumphead parrotfish sculpted body profile (tail peduncle -0.9 -> blunt forehead +0.86)
  const keshaPts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, -0.9),
    new THREE.Vector2(0.22, -0.72),
    new THREE.Vector2(0.44, -0.35),
    new THREE.Vector2(0.62, 0.08),
    new THREE.Vector2(0.6, 0.48),
    new THREE.Vector2(0.48, 0.74),
    new THREE.Vector2(0.26, 0.88),
    new THREE.Vector2(0.02, 0.92),
  ];
  const bodyGeo = new THREE.LatheGeometry(keshaPts, lowQuality ? 10 : 18);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.76, 1.02, 1.0);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const crestMat = new THREE.MeshStandardMaterial({
    color: 0xff6b7d,
    emissive: new THREE.Color('#ff4564'),
    emissiveIntensity: 0.85,
    roughness: 0.28,
  });

  // Scalloped parrotfish dorsal ribbon behind crest
  const dorsalRibbonShape = new THREE.Shape();
  dorsalRibbonShape.moveTo(0.14, 0.42);
  dorsalRibbonShape.quadraticCurveTo(0.0, 0.68, -0.22, 0.56);
  dorsalRibbonShape.quadraticCurveTo(-0.46, 0.62, -0.68, 0.34);
  dorsalRibbonShape.lineTo(-0.68, 0.16);
  dorsalRibbonShape.lineTo(0.14, 0.3);
  dorsalRibbonShape.closePath();
  const dorsalRibbonGeo = new THREE.ExtrudeGeometry(dorsalRibbonShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  });
  dorsalRibbonGeo.translate(0, 0, -0.025);
  dorsalRibbonGeo.rotateY(Math.PI / 2);
  group.add(new THREE.Mesh(dorsalRibbonGeo, crestMat));

  // Swept sculpted crest plumes (preserving animated crestFeathers[0..2])
  const crestFeathers: THREE.Mesh[] = [];
  for (let c = 0; c < 3; c++) {
    const fLen = 0.76 - c * 0.14;
    const fWidth = 0.16 - c * 0.025;
    const fShape = new THREE.Shape();
    fShape.moveTo(-fWidth * 0.6, 0);
    fShape.quadraticCurveTo(-fWidth, fLen * 0.55, 0, fLen);
    fShape.quadraticCurveTo(fWidth * 0.5, fLen * 0.45, fWidth * 0.55, 0);
    fShape.closePath();
    const fGeo = new THREE.ExtrudeGeometry(fShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 6,
    });
    fGeo.translate(0, 0, -0.02);
    fGeo.rotateY(Math.PI / 2);
    const feather = new THREE.Mesh(fGeo, crestMat);
    feather.position.set(0, 0.48 - c * 0.04, 0.3 - c * 0.18);
    feather.rotation.x = -0.25 - c * 0.18;
    group.add(feather);
    crestFeathers.push(feather);
  }

  const beakMat = lowQuality
    ? new THREE.MeshStandardMaterial({ color: 0xffd15c, roughness: 0.22 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xffd15c,
        roughness: 0.14,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
      });

  // Curved glossy hooked parrotfish upper & lower beak plates
  const upperBeakShape = new THREE.Shape();
  upperBeakShape.moveTo(0, 0.1);
  upperBeakShape.quadraticCurveTo(0.24, 0.08, 0.34, -0.06);
  upperBeakShape.quadraticCurveTo(0.18, -0.04, 0, -0.02);
  upperBeakShape.closePath();
  const upperBeakGeo = new THREE.ExtrudeGeometry(upperBeakShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 6,
  });
  upperBeakGeo.translate(0, 0, -0.09);
  upperBeakGeo.rotateY(-Math.PI / 2);
  const upperBeak = new THREE.Mesh(upperBeakGeo, beakMat);
  upperBeak.position.set(0, 0.02, 0.84);
  group.add(upperBeak);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.06, 0.8);
  const lowerBeakShape = new THREE.Shape();
  lowerBeakShape.moveTo(0, 0.03);
  lowerBeakShape.quadraticCurveTo(0.18, 0.04, 0.28, 0.01);
  lowerBeakShape.quadraticCurveTo(0.14, -0.07, 0, -0.06);
  lowerBeakShape.closePath();
  const lowerBeakGeo = new THREE.ExtrudeGeometry(lowerBeakShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 6,
  });
  lowerBeakGeo.translate(0, 0, -0.075);
  lowerBeakGeo.rotateY(-Math.PI / 2);
  const lowerBeak = new THREE.Mesh(lowerBeakGeo, beakMat);
  lowerBeak.position.set(0, -0.02, 0.02);
  jawPivot.add(lowerBeak);
  group.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.11,
    offsetX: 0.36,
    offsetY: 0.18,
    offsetZ: 0.62,
    irisColorHex: '#ffe070',
    irisEmissiveHex: '#e69818',
    eyelidColorHex: '#16b8a8',
    eyebrowColorHex: '#ff6b7d',
    lowQuality,
  });
  group.add(eyes.left.socket, eyes.right.socket);

  // Swept tropical wing pectoral fins extending +Y with Z chord for animated rotation.z & rays
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.08);
  wingShape.quadraticCurveTo(0.36, 0.18, 0.72, 0.02);
  wingShape.quadraticCurveTo(0.48, -0.22, 0, -0.14);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  wingGeo.translate(0, 0, -0.02);
  wingGeo.rotateZ(Math.PI / 2);
  wingGeo.rotateY(Math.PI / 2);

  const wingRayGeo = new THREE.CapsuleGeometry(0.015, 0.54, 3, 5);
  const leftWing = new THREE.Mesh(wingGeo, crestMat);
  leftWing.position.set(-0.46, 0, 0.15);
  leftWing.rotation.z = 1.25;
  const leftWingRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(wingRayGeo, beakMat);
    ray.position.set(0, 0.24, (r - 1) * 0.09);
    leftWing.add(ray);
    leftWingRays.push(ray);
  }
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, crestMat);
  rightWing.position.set(0.46, 0, 0.15);
  rightWing.rotation.z = -1.25;
  const rightWingRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(wingRayGeo, beakMat);
    ray.position.set(0, 0.24, (r - 1) * 0.09);
    rightWing.add(ray);
    rightWingRays.push(ray);
  }
  group.add(rightWing);

  // Forked crescent parrotfish caudal tail in tailPivot (-Z)
  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.9;
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.11);
  tailShape.quadraticCurveTo(-0.34, 0.28, -0.68, 0.46);
  tailShape.quadraticCurveTo(-0.46, 0.12, -0.44, 0);
  tailShape.quadraticCurveTo(-0.46, -0.12, -0.68, -0.46);
  tailShape.quadraticCurveTo(-0.34, -0.28, 0, -0.11);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  tailGeo.translate(0, 0, -0.0225);
  tailGeo.rotateY(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, crestMat);
  tailPivot.add(tail);
  group.add(tailPivot);

  const light = new THREE.PointLight('#ff8296', 1.6, 11, 1.5);
  light.position.set(0, 0.6, 0.8);
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return {
    group,
    tailPivot,
    upperBeak,
    jawPivot,
    leftWing,
    rightWing,
    leftWingRays,
    rightWingRays,
    crestFeathers,
    eyes,
    crestMat,
  };
}

/**
 * Chapter 10: Sunlit Hatchling Coral Sanctuary Cradle.
 */
export function createHatchlingCoralSanctuaryRig(
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xff8ea6,
    emissive: new THREE.Color('#7a2240'),
    emissiveIntensity: 0.42,
    roughness: 0.45,
  });
  const nacreRimMat = lowQuality
    ? new THREE.MeshStandardMaterial({ color: 0xf7e8dc, roughness: 0.35 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf7e8dc,
        roughness: 0.22,
        clearcoat: 0.85,
        iridescence: 0.72,
      });

  // Sculpted scalloped coral cradle bed via LatheGeometry
  const nestPts = [
    new THREE.Vector2(0.01, -0.18),
    new THREE.Vector2(1.45, -0.15),
    new THREE.Vector2(2.35, 0.08),
    new THREE.Vector2(2.85, 0.46),
    new THREE.Vector2(2.55, 0.66),
    new THREE.Vector2(1.85, 0.24),
    new THREE.Vector2(0.01, 0.05),
  ];
  const cradleBowl = new THREE.Mesh(
    new THREE.LatheGeometry(nestPts, lowQuality ? 12 : 20),
    coralMat,
  );
  freezeStaticMesh(cradleBowl);
  group.add(cradleBowl);

  const pearlFlange = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.22, lowQuality ? 6 : 9, lowQuality ? 16 : 24),
    nacreRimMat,
  );
  pearlFlange.rotation.x = Math.PI / 2;
  pearlFlange.position.y = 0.42;
  freezeStaticMesh(pearlFlange);
  group.add(pearlFlange);

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0x99fff4,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });
  // Curved organic coral arch petals (shared geometry rotated around sanctuary)
  const petalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.45, 0.42, 0),
    new THREE.Vector3(2.82, 1.18, 0),
    new THREE.Vector3(2.18, 1.92, 0),
  ]);
  const sharedPetalGeo = new THREE.TubeGeometry(petalCurve, lowQuality ? 6 : 9, 0.22, 6, false);
  const stamenGeo = new THREE.SphereGeometry(0.24, 8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(sharedPetalGeo, coralMat);
    petal.rotation.y = -a;
    freezeStaticMesh(petal);
    group.add(petal);

    const stamen = new THREE.Mesh(stamenGeo, petalMat);
    stamen.position.set(Math.cos(a) * 2.18, 1.95, Math.sin(a) * 2.18);
    freezeStaticMesh(stamen);
    group.add(stamen);
  }

  const sunLight = new THREE.PointLight('#8efcf0', 3.0, 22, 1.35);
  sunLight.position.y = 2.6;
  sunLight.visible = extraPointLights;
  sunLight.userData.isSecondaryLight = true;
  group.add(sunLight);

  return group;
}

export interface BabyHatchlingRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
  jawPivot: THREE.Group;
  upperLip: THREE.Mesh;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  leftFinRays: THREE.Mesh[];
  rightFinRays: THREE.Mesh[];
  eyes: ExpressiveEyePair;
}

/**
 * Chapter 10 Finale: Tiny glowing Baby Hatchling swimming joyfully beside Mama Fish!
 */
export function createBabyHatchlingRig(fishScaleTex?: PBRSurfaceTextures): BabyHatchlingRig {
  const group = new THREE.Group();
  const hatchSkinMap = createSkinAlbedoTexture({
    presetId: 'baby_hatchling',
    dorsalAccentHex: '#9af5ec',
    ventralHighlightHex: '#ffffff',
    lateralBandHex: '#c6fffb',
  });
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x8efcf0,
    map: hatchSkinMap,
    normalMap: fishScaleTex?.normalMap ?? null,
    roughnessMap: fishScaleTex?.roughnessMap ?? null,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 1.4,
    roughness: 0.18,
    clearcoat: 0.85,
  });
  applySubsurfaceFresnelSkin(mat, '#9efff8', 0.45);

  // Sculpted plump chibi LatheGeometry hatchling torso + rounded dorsal crest
  const bodyPoints: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = Math.sin(Math.pow(t, 0.5) * Math.PI) * (0.24 - 0.1 * t);
    const z = (0.45 - t) * 0.68;
    bodyPoints.push(new THREE.Vector2(Math.max(0.01, r), z));
  }
  const bodyGeo = new THREE.LatheGeometry(bodyPoints, 16);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.84, 1.0, 1.0);
  const body = new THREE.Mesh(bodyGeo, mat);
  group.add(body);

  const babyFinMat = new THREE.MeshPhysicalMaterial({
    color: 0xa4fff6,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 0.9,
    roughness: 0.25,
    transparent: true,
    opacity: 0.85,
  });
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.03, 0.17, -0.14, 0.12);
  dorsalShape.quadraticCurveTo(-0.22, 0.05, -0.22, 0);
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  dorsalGeo.rotateY(Math.PI / 2);
  const babyDorsal = new THREE.Mesh(dorsalGeo, babyFinMat);
  babyDorsal.position.set(0.008, 0.19, 0.02);
  group.add(babyDorsal);

  // Forehead baby Call pearl bud + delicate halo ring mirroring Mama Fish
  const babyLure = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), mat);
  babyLure.position.set(0, 0.19, 0.2);
  group.add(babyLure);
  const babyLureRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 5, 10), babyFinMat);
  babyLureRing.position.set(0, 0.19, 0.2);
  babyLureRing.rotation.x = Math.PI / 2.4;
  group.add(babyLureRing);

  const rayGeo = new THREE.CapsuleGeometry(0.007, 0.14, 2, 4);
  const pecPetalShape = new THREE.Shape();
  pecPetalShape.moveTo(0, 0);
  pecPetalShape.quadraticCurveTo(0.09, 0.04, 0.16, 0.13);
  pecPetalShape.quadraticCurveTo(0.08, 0.16, 0, 0.08);
  const finGeo = new THREE.ExtrudeGeometry(pecPetalShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  finGeo.rotateZ(Math.PI / 2);

  const leftFin = new THREE.Mesh(finGeo, babyFinMat);
  leftFin.position.set(-0.18, -0.02, 0.04);
  leftFin.rotation.z = 1.2;
  const leftFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    const ray = new THREE.Mesh(rayGeo, babyFinMat);
    ray.position.set(-0.04, 0.08, (r - 0.5) * 0.04);
    ray.rotation.z = 0.45;
    leftFin.add(ray);
    leftFinRays.push(ray);
  }
  group.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, babyFinMat);
  rightFin.position.set(0.18, -0.02, 0.04);
  rightFin.scale.x = -1;
  rightFin.rotation.z = -1.2;
  const rightFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    const ray = new THREE.Mesh(rayGeo, babyFinMat);
    ray.position.set(-0.04, 0.08, (r - 0.5) * 0.04);
    ray.rotation.z = 0.45;
    rightFin.add(ray);
    rightFinRays.push(ray);
  }
  group.add(rightFin);

  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), mat);
  upperLip.scale.set(1.0, 0.55, 1.25);
  upperLip.position.set(0, 0.0, 0.28);
  group.add(upperLip);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.04, 0.25);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mat);
  chin.scale.set(0.95, 0.55, 1.25);
  chin.position.z = 0.04;
  jawPivot.add(chin);
  group.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.054,
    offsetX: 0.14,
    offsetY: 0.06,
    offsetZ: 0.22,
    irisColorHex: '#8efcf0',
    irisEmissiveHex: '#26e8d4',
    eyelidColorHex: '#5fd4c6',
    eyebrowColorHex: '#bafff8',
  });
  group.add(eyes.left.socket, eyes.right.socket);

  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.28;
  const babyTailShape = new THREE.Shape();
  babyTailShape.moveTo(0, 0);
  babyTailShape.quadraticCurveTo(-0.12, 0.2, -0.28, 0.21);
  babyTailShape.quadraticCurveTo(-0.16, 0.03, -0.17, 0);
  babyTailShape.quadraticCurveTo(-0.16, -0.03, -0.28, -0.21);
  babyTailShape.quadraticCurveTo(-0.12, -0.2, 0, 0);
  const tailGeo = new THREE.ExtrudeGeometry(babyTailShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  tailGeo.rotateY(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, babyFinMat);
  tail.position.x = 0.007;
  tailPivot.add(tail);
  group.add(tailPivot);

  return {
    group,
    tailPivot,
    jawPivot,
    upperLip,
    leftFin,
    rightFin,
    leftFinRays,
    rightFinRays,
    eyes,
  };
}

export interface AbyssalGateRig {
  group: THREE.Group;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
}

/**
 * Reusable heavy sluice / hatch barrier + glowing interactive lever wheel for Chapters 5, 7, 8, 9.
 */
export function createAbyssalGateRig(
  frameColorHex: number,
  glowHex: string,
  rustedTex: PBRSurfaceTextures,
  leverOffset: THREE.Vector3,
  extraPointLights = true,
): AbyssalGateRig {
  const group = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColorHex,
    map: rustedTex.map,
    normalMap: rustedTex.normalMap,
    roughness: 0.76,
    metalness: 0.42,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xba8d48,
    roughness: 0.34,
    metalness: 0.74,
  });

  const pillarGeo = new THREE.BoxGeometry(5.6, 9.6, 2.2);
  const flangeGeo = new THREE.BoxGeometry(6.05, 0.46, 2.55);
  const buttressGeo = new THREE.BoxGeometry(1.15, 7.6, 2.8);
  const pillarXs = [-8.4, 8.4];
  for (let i = 0; i < pillarXs.length; i++) {
    const px = pillarXs[i];
    const pillar = new THREE.Mesh(pillarGeo, frameMat);
    pillar.position.set(px, 1.2, 0);
    freezeStaticMesh(pillar);
    group.add(pillar);

    for (let f = 0; f < 3; f++) {
      const flange = new THREE.Mesh(flangeGeo, brassMat);
      flange.position.set(px, -2.4 + f * 3.6, 0);
      freezeStaticMesh(flange);
      group.add(flange);
    }

    const buttress = new THREE.Mesh(buttressGeo, frameMat);
    buttress.position.set(px + (i === 0 ? 2.4 : -2.4), 0.6, 0);
    freezeStaticMesh(buttress);
    group.add(buttress);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.4, 2.2), frameMat);
  lintel.position.set(0, 6.2, 0);
  freezeStaticMesh(lintel);
  group.add(lintel);

  const railTrim = new THREE.Mesh(new THREE.BoxGeometry(17.9, 0.32, 2.5), brassMat);
  railTrim.position.set(0, 5.45, 0);
  freezeStaticMesh(railTrim);
  group.add(railTrim);

  const doorLeft = new THREE.Group();
  const doorRight = new THREE.Group();
  const doorMat = new THREE.MeshStandardMaterial({
    color: frameColorHex,
    map: rustedTex.map,
    roughness: 0.68,
    metalness: 0.52,
  });
  const stripMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(glowHex),
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 1.25,
  });

  const doorSlabGeo = new THREE.BoxGeometry(5.3, 8.2, 0.9);
  const doorStripeGeo = new THREE.BoxGeometry(4.4, 0.22, 1.05);
  const doorBraceGeo = new THREE.BoxGeometry(4.85, 0.34, 1.08);
  const portholeRingGeo = new THREE.TorusGeometry(0.68, 0.1, 8, 16);
  const portholePaneGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.02, 14);
  const buildDoor = (target: THREE.Group) => {
    const slab = new THREE.Mesh(doorSlabGeo, doorMat);
    slab.position.set(0, 1.4, 0);
    freezeStaticMesh(slab);
    target.add(slab);

    const stripe = new THREE.Mesh(doorStripeGeo, stripMat);
    stripe.position.set(0, 2.0, 0);
    freezeStaticMesh(stripe);
    target.add(stripe);

    for (let b = 0; b < 2; b++) {
      const brace = new THREE.Mesh(doorBraceGeo, brassMat);
      brace.position.set(0, b === 0 ? -1.15 : 4.15, 0);
      freezeStaticMesh(brace);
      target.add(brace);
    }

    const portholeCollar = new THREE.Mesh(portholeRingGeo, brassMat);
    portholeCollar.position.set(0, 2.0, 0.5);
    freezeStaticMesh(portholeCollar);
    target.add(portholeCollar);

    const portholeGlow = new THREE.Mesh(portholePaneGeo, stripMat);
    portholeGlow.rotation.x = Math.PI / 2;
    portholeGlow.position.set(0, 2.0, 0);
    freezeStaticMesh(portholeGlow);
    target.add(portholeGlow);
  };

  buildDoor(doorLeft);
  buildDoor(doorRight);
  doorLeft.position.set(-2.65, 0, 0);
  doorRight.position.set(2.65, 0, 0);
  group.add(doorLeft, doorRight);

  const leverGroup = new THREE.Group();
  leverGroup.position.copy(leverOffset);

  const pedPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.18, 10), brassMat);
  pedPlate.position.y = 0.09;
  freezeStaticMesh(pedPlate);
  leverGroup.add(pedPlate);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.58, 1.45, 10), frameMat);
  pedestal.position.y = 0.72;
  freezeStaticMesh(pedestal);
  leverGroup.add(pedestal);

  const leverMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(glowHex),
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 18), leverMat);
  wheel.position.set(0, 1.72, 0.16);
  freezeStaticMesh(wheel);
  leverGroup.add(wheel);

  const spokeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.92, 6);
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = (s * Math.PI) / 3;
    spoke.position.set(0, 1.72, 0.16);
    freezeStaticMesh(spoke);
    leverGroup.add(spoke);
  }
  const valveHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10), brassMat);
  valveHub.rotation.x = Math.PI / 2;
  valveHub.position.set(0, 1.72, 0.16);
  freezeStaticMesh(valveHub);
  leverGroup.add(valveHub);

  const leverLight = new THREE.PointLight(glowHex, 2.5, 14, 1.4);
  leverLight.position.set(0, 1.85, 0.35);
  leverLight.visible = extraPointLights;
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);

  group.add(leverGroup);

  return { group, doorLeft, doorRight, leverGroup, leverMat, leverLight };
}

/**
 * Collectible Abyssal Chronicle Lore Relic: golden-nacreous nautilus/crystal spiral inside a softly orbiting ring.
 */
export function createLoreRelicRig(
  tintHex = '#ffd67a',
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const coreMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xffe5a3,
        emissive: new THREE.Color(tintHex),
        emissiveIntensity: 0.72,
        roughness: 0.25,
        metalness: 0.35,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xfff0c2,
        emissive: new THREE.Color(tintHex),
        emissiveIntensity: 0.68,
        roughness: 0.14,
        metalness: 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        iridescence: 0.92,
      });

  const haloMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tintHex),
    emissive: new THREE.Color(tintHex),
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.45,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    roughness: 0.26,
    metalness: 0.82,
  });

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, lowQuality ? 0 : 1),
    coreMat,
  );
  crystal.scale.set(0.86, 1.32, 0.86);
  // Twin brass chronometer finials capping the crystal tips
  const capGeo = new THREE.ConeGeometry(0.14, 0.2, 6);
  const capTop = new THREE.Mesh(capGeo, brassMat);
  capTop.position.y = 0.46;
  const capBot = new THREE.Mesh(capGeo, brassMat);
  capBot.rotation.x = Math.PI;
  capBot.position.y = -0.46;
  crystal.add(capTop, capBot);
  group.add(crystal);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 6, lowQuality ? 16 : 26),
    haloMat,
  );
  ring.rotation.x = Math.PI * 0.38;
  // Inner astrolabe gimbal ring + 4 cardinal compass ticks on the outer halo
  const innerGimbal = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.028, 6, lowQuality ? 12 : 18),
    brassMat,
  );
  innerGimbal.rotation.y = Math.PI * 0.45;
  ring.add(innerGimbal);
  const tickGeo = new THREE.OctahedronGeometry(0.075, 0);
  for (let i = 0; i < 4; i++) {
    const ta = (i / 4) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, brassMat);
    tick.position.set(Math.cos(ta) * 0.64, Math.sin(ta) * 0.64, 0);
    ring.add(tick);
  }
  group.add(ring);

  const pLight = new THREE.PointLight(tintHex, 1.45, 9, 1.45);
  pLight.position.y = 0.25;
  pLight.visible = extraPointLights;
  pLight.userData.isSecondaryLight = true;
  group.add(pLight);

  group.userData.relicHalo = ring;
  group.userData.relicCrystal = crystal;

  return group;
}

export interface SlipstreamRingRig {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  motes: THREE.Group;
}

/**
 * Glowing hydrodynamic drift ring propelling Mama Fish smoothly along underwater corridors.
 */
export function createSlipstreamRingRig(
  radius: number,
  colorHex = '#59f2ff',
  lowQuality = false,
): SlipstreamRingRig {
  const group = new THREE.Group();

  const outerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.085, lowQuality ? 6 : 8, lowQuality ? 16 : 26),
    outerMat,
  );
  // 4 directional chevron guide fins pointing forward along the slipstream drift vector
  const finGeo = new THREE.ConeGeometry(0.14, 0.48, 4);
  for (let i = 0; i < 4; i++) {
    const fa = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(finGeo, outerMat);
    fin.position.set(Math.cos(fa) * (radius + 0.14), Math.sin(fa) * (radius + 0.14), -0.18);
    fin.rotation.x = -Math.PI / 2;
    outerRing.add(fin);
  }
  group.add(outerRing);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, 0.05, 6, lowQuality ? 14 : 22),
    innerMat,
  );
  innerRing.position.z = -0.35;
  group.add(innerRing);

  const motes = new THREE.Group();
  const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
  const moteCount = lowQuality ? 4 : 6;
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2;
    const mote = new THREE.Mesh(moteGeo, outerMat);
    mote.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    motes.add(mote);
  }
  group.add(motes);

  return { group, outerRing, innerRing, motes };
}

export interface KelpStealthPatchRig {
  group: THREE.Group;
  fronds: THREE.Mesh[];
  veilRing: THREE.Mesh;
}

/**
 * Dense swaying acoustic-cover kelp patch that dampens predator sightlines and footsteps/splash noise.
 */
export function createKelpStealthPatchRig(
  radius: number,
  lowQuality = false,
): KelpStealthPatchRig {
  const group = new THREE.Group();
  const fronds: THREE.Mesh[] = [];

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x165e4c,
    emissive: new THREE.Color('#0c4036'),
    emissiveIntensity: 0.42,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const veilMat = new THREE.MeshBasicMaterial({
    color: 0x3ef0c0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Sinuous wavy tapered kelp blade geometry (shared by all fronds)
  const frondCount = lowQuality ? 7 : 12;
  const frondGeo = new THREE.PlaneGeometry(0.42, 3.8, 1, lowQuality ? 5 : 8);
  frondGeo.translate(0, 1.9, 0);
  const fPos = frondGeo.attributes.position;
  for (let v = 0; v < fPos.count; v++) {
    const vy = fPos.getY(v);
    const h01 = Math.max(0, Math.min(1, vy / 3.8));
    const taper = (1 - h01 * 0.82) * (0.85 + 0.15 * Math.sin(h01 * Math.PI * 3));
    fPos.setX(v, fPos.getX(v) * taper);
    fPos.setZ(v, Math.sin(h01 * Math.PI * 2.4) * 0.24);
  }
  frondGeo.computeVertexNormals();

  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2;
    const dist = radius * (0.48 + ((i * 37) % 10) * 0.045);
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.set(Math.cos(a) * dist, -0.35, Math.sin(a) * dist);
    frond.rotation.y = a + 0.5;
    frond.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    frond.scale.y = 0.8 + (i % 3) * 0.22;
    group.add(frond);
    fronds.push(frond);
  }

  // Acoustic cover seabed holdfast rim + glowing perimeter spore nodes
  const holdfastRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.84, 0.14, 6, lowQuality ? 12 : 20),
    frondMat,
  );
  holdfastRing.rotation.x = Math.PI / 2;
  holdfastRing.position.y = -0.18;
  freezeStaticMesh(holdfastRing);
  group.add(holdfastRing);

  const veilRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius * 0.94, lowQuality ? 14 : 24),
    veilMat,
  );
  veilRing.rotation.x = -Math.PI / 2;
  veilRing.position.y = 0.08;
  group.add(veilRing);

  return { group, fronds, veilRing };
}

export interface AbyssalShrineRig {
  group: THREE.Group;
  coreCrystal: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  orbitRing: THREE.Mesh;
  beaconLight: THREE.PointLight | null;
}

/**
 * Outer-canyon bioluminescent coral & crystal resonance shrine awakened by Mama Fish's Call.
 */
export function createAbyssalShrineRig(
  tintHex: string,
  lowQuality = false,
  extraPointLights = true,
): AbyssalShrineRig {
  const group = new THREE.Group();
  const baseCol = new THREE.Color(tintHex);

  // Sculpted stepped stone altar plinth via LatheGeometry + brass rune collar
  const plinthPts = [
    new THREE.Vector2(1.48, -1.1),
    new THREE.Vector2(1.36, -0.62),
    new THREE.Vector2(1.12, -0.52),
    new THREE.Vector2(1.02, -0.14),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.01, 0.0),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPts, lowQuality ? 8 : 12);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x163848,
    roughness: 0.78,
    metalness: 0.14,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2924a,
    roughness: 0.3,
    metalness: 0.78,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  freezeStaticMesh(plinth);
  group.add(plinth);

  const runeTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.055, 6, lowQuality ? 12 : 20),
    brassMat,
  );
  runeTrim.rotation.x = Math.PI / 2;
  runeTrim.position.y = -0.04;
  freezeStaticMesh(runeTrim);
  group.add(runeTrim);

  const archGeo = new THREE.TorusGeometry(1.45, 0.18, lowQuality ? 6 : 9, lowQuality ? 16 : 26, Math.PI * 1.25);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x1f4e61,
    emissive: baseCol.clone().multiplyScalar(0.18),
    emissiveIntensity: 0.55,
    roughness: 0.45,
    metalness: 0.28,
  });
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.position.y = 0.25;
  arch.rotation.z = -Math.PI * 0.125;
  freezeStaticMesh(arch);
  group.add(arch);

  const coreMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: baseCol,
        emissive: baseCol,
        emissiveIntensity: 1.35,
        roughness: 0.18,
        metalness: 0.32,
      })
    : new THREE.MeshPhysicalMaterial({
        color: baseCol,
        emissive: baseCol,
        emissiveIntensity: 1.35,
        roughness: 0.12,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        iridescence: 0.85,
        iridescenceIOR: 1.38,
      });
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.56, lowQuality ? 0 : 1),
    coreMat,
  );
  coreCrystal.position.y = 0.72;
  group.add(coreCrystal);

  // Brass lotus calyx petals cradling the central crystal + flanking spirelets
  const calyxGeo = new THREE.ConeGeometry(0.14, 0.52, 5);
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2;
    const leaf = new THREE.Mesh(calyxGeo, brassMat);
    leaf.position.set(Math.cos(ca) * 0.34, 0.28, Math.sin(ca) * 0.34);
    leaf.rotation.z = -Math.cos(ca) * 0.55;
    leaf.rotation.x = Math.sin(ca) * 0.55;
    freezeStaticMesh(leaf);
    group.add(leaf);
  }

  // Flanking coral-crystal spirelets anchoring the shrine landmark
  const spireGeo = new THREE.ConeGeometry(0.18, 0.92, 5);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const spire = new THREE.Mesh(spireGeo, coreMat);
    spire.position.set(Math.cos(ang) * 0.95, 0.16, Math.sin(ang) * 0.95);
    spire.rotation.z = -Math.cos(ang) * 0.26;
    spire.rotation.x = Math.sin(ang) * 0.26;
    freezeStaticMesh(spire);
    group.add(spire);
  }

  const orbitMat = new THREE.MeshBasicMaterial({
    color: baseCol,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.045, 6, lowQuality ? 16 : 26),
    orbitMat,
  );
  orbitRing.position.y = 0.72;
  orbitRing.rotation.x = Math.PI / 2.4;
  group.add(orbitRing);

  let beaconLight: THREE.PointLight | null = null;
  if (extraPointLights && !lowQuality) {
    beaconLight = new THREE.PointLight(baseCol, 2.2, 13, 1.7);
    beaconLight.position.set(0, 1.0, 0);
    group.add(beaconLight);
  }

  return { group, coreCrystal, coreMat, orbitRing, beaconLight };
}

export interface TargetBeaconRig {
  group: THREE.Group;
  ringGroup: THREE.Group;
  coreGroup: THREE.Group;
  spireGroup: THREE.Group;
  disposables: Array<{ dispose(): void }>;
}

/**
 * Sculpted marine-astrolabe double-click waypoint beacon:
 * stepped compass base ring with 4 beveled cardinal chevrons, rotating faceted crystal
 * inside a brass-cyan gimbal collar, and a tapered LatheGeometry water-vortex spire
 * wrapped in an ascending helical TubeGeometry filament.
 */
export function createTargetBeaconRig(): TargetBeaconRig {
  const disposables: Array<{ dispose(): void }> = [];
  const group = new THREE.Group();
  const ringGroup = new THREE.Group();
  const coreGroup = new THREE.Group();
  const spireGroup = new THREE.Group();

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#5ef7e6',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a65a',
    emissive: '#382a10',
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.78,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#a8fff6',
    transparent: true,
    opacity: 0.92,
  });
  const spireMat = new THREE.MeshBasicMaterial({
    color: '#5ef7e6',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const filamentMat = new THREE.MeshBasicMaterial({
    color: '#a8fff6',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(ringMat, brassMat, coreMat, spireMat, filamentMat);

  // 1. Sculpted stepped astrolabe halo base + beveled cardinal chevrons
  const haloPts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.49, 0.045),
    new THREE.Vector2(0.58, 0.045),
    new THREE.Vector2(0.64, 0.0),
    new THREE.Vector2(0.42, 0.0),
  ];
  const haloGeo = new THREE.LatheGeometry(haloPts, 28);
  const haloMesh = new THREE.Mesh(haloGeo, ringMat);
  ringGroup.add(haloMesh);

  const outerGimbalGeo = new THREE.TorusGeometry(0.68, 0.022, 6, 32);
  outerGimbalGeo.rotateX(Math.PI / 2);
  const outerGimbal = new THREE.Mesh(outerGimbalGeo, brassMat);
  outerGimbal.position.y = 0.02;
  ringGroup.add(outerGimbal);

  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(0, 0.14);
  chevronShape.lineTo(0.085, -0.05);
  chevronShape.lineTo(0.032, -0.025);
  chevronShape.lineTo(0, -0.08);
  chevronShape.lineTo(-0.032, -0.025);
  chevronShape.lineTo(-0.085, -0.05);
  chevronShape.closePath();
  const chevronGeo = new THREE.ExtrudeGeometry(chevronShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  chevronGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const chev = new THREE.Mesh(chevronGeo, ringMat);
    chev.position.set(Math.cos(a) * 0.72, 0.025, Math.sin(a) * 0.72);
    chev.rotation.y = -a + Math.PI / 2;
    ringGroup.add(chev);
  }
  disposables.push(haloGeo, outerGimbalGeo, chevronGeo);

  // 2. Sculpted astrolabe diamond core + brass meridian gimbal ring
  const corePts = [
    new THREE.Vector2(0.001, -0.24),
    new THREE.Vector2(0.14, -0.06),
    new THREE.Vector2(0.19, 0.02),
    new THREE.Vector2(0.13, 0.12),
    new THREE.Vector2(0.001, 0.28),
  ];
  const coreGeo = new THREE.LatheGeometry(corePts, 8);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  const gimbalGeo = new THREE.TorusGeometry(0.24, 0.018, 6, 24);
  const gimbalRing = new THREE.Mesh(gimbalGeo, brassMat);
  gimbalRing.rotation.x = Math.PI * 0.34;
  coreGroup.position.y = 0.34;
  coreGroup.add(coreMesh, gimbalRing);
  disposables.push(coreGeo, gimbalGeo);

  // 3. Tapered organic LatheGeometry beacon vortex spire + helical ascending filament
  const spirePts = [
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.19, 0.55),
    new THREE.Vector2(0.11, 1.35),
    new THREE.Vector2(0.06, 2.2),
    new THREE.Vector2(0.02, 2.85),
  ];
  const spireGeo = new THREE.LatheGeometry(spirePts, 18);
  const spireMesh = new THREE.Mesh(spireGeo, spireMat);

  const helixPts: THREE.Vector3[] = [];
  const helixSteps = 22;
  for (let i = 0; i <= helixSteps; i++) {
    const t = i / helixSteps;
    const ang = t * Math.PI * 4.0;
    const rad = 0.25 * (1 - t * 0.82);
    helixPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.08 + t * 2.65, Math.sin(ang) * rad));
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPts);
  const helixGeo = new THREE.TubeGeometry(helixCurve, 36, 0.014, 5, false);
  const helixMesh = new THREE.Mesh(helixGeo, filamentMat);
  spireGroup.add(spireMesh, helixMesh);
  disposables.push(spireGeo, helixGeo);

  group.add(ringGroup, coreGroup, spireGroup);
  return { group, ringGroup, coreGroup, spireGroup, disposables };
}

export interface TargetLockRingRig {
  group: THREE.Group;
  primaryMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshBasicMaterial;
  disposables: Array<{ dispose(): void }>;
}

/**
 * Sculpted WoW active-target lock reticle:
 * stepped beveled collar ring + inner glowing dial + 4 beveled inward lock brackets
 * and corner nodes that tint cleanly between friendly cyan and predator coral-red.
 */
export function createTargetLockRingRig(): TargetLockRingRig {
  const disposables: Array<{ dispose(): void }> = [];
  const group = new THREE.Group();

  const primaryMat = new THREE.MeshBasicMaterial({
    color: '#5ef7e6',
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: '#9efff6',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(primaryMat, accentMat);

  const collarPts = [
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.91, 0.048),
    new THREE.Vector2(1.06, 0.048),
    new THREE.Vector2(1.12, 0.0),
    new THREE.Vector2(0.84, 0.0),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPts, 36);
  const collarMesh = new THREE.Mesh(collarGeo, primaryMat);
  group.add(collarMesh);

  const innerRingGeo = new THREE.RingGeometry(0.7, 0.76, 36);
  innerRingGeo.rotateX(-Math.PI / 2);
  const innerRing = new THREE.Mesh(innerRingGeo, accentMat);
  innerRing.position.y = 0.015;
  group.add(innerRing);

  const bracketShape = new THREE.Shape();
  bracketShape.moveTo(0, 0.2);
  bracketShape.lineTo(0.14, -0.06);
  bracketShape.lineTo(0.055, -0.02);
  bracketShape.lineTo(0, -0.1);
  bracketShape.lineTo(-0.055, -0.02);
  bracketShape.lineTo(-0.14, -0.06);
  bracketShape.closePath();
  const bracketGeo = new THREE.ExtrudeGeometry(bracketShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  bracketGeo.rotateX(-Math.PI / 2);

  const nodeGeo = new THREE.OctahedronGeometry(0.065, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bracket = new THREE.Mesh(bracketGeo, primaryMat);
    bracket.position.set(Math.cos(a) * 1.18, 0.03, Math.sin(a) * 1.18);
    bracket.rotation.y = -a + Math.PI / 2;
    group.add(bracket);

    const aMid = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeo, accentMat);
    node.position.set(Math.cos(aMid) * 0.98, 0.06, Math.sin(aMid) * 0.98);
    group.add(node);
  }
  disposables.push(collarGeo, innerRingGeo, bracketGeo, nodeGeo);

  return { group, primaryMat, accentMat, disposables };
}

export interface TrawlerNetBarricadeWindowSpec {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  floorY: number;
}

export interface TrawlerNetBarricadePropsOptions {
  netZ: number;
  windows: ReadonlyArray<TrawlerNetBarricadeWindowSpec>;
  pilingPositions: ReadonlyArray<{ x: number; floorY: number; height: number }>;
  ropeBumpMap?: THREE.Texture | null;
  rustedTex?: PBRSurfaceTextures;
  woodTex?: PBRSurfaceTextures;
  lowQuality?: boolean;
}

export interface TrawlerNetBarricadePropsRig {
  group: THREE.Group;
  disposables: Array<{ dispose(): void }>;
}

/**
 * Chapter 1 Trawler Net Barricade architectural & maritime hardware:
 * stepped rusted-iron & timber mooring pilings (LatheGeometry), catenary headline/footrope
 * TubeGeometry cables, InstancedMesh ribbed coral-orange trawl floats & cast-iron sinkers,
 * beveled corner shackle gussets (ExtrudeGeometry), knotted rope collars, and seafoam marker buoys.
 */
export function createTrawlerNetBarricadePropsRig(
  options: TrawlerNetBarricadePropsOptions,
): TrawlerNetBarricadePropsRig {
  const {
    netZ,
    windows,
    pilingPositions,
    ropeBumpMap = null,
    rustedTex,
    woodTex,
    lowQuality = false,
  } = options;
  const disposables: Array<{ dispose(): void }> = [];
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: rustedTex ? 0xbecad1 : 0x3b4952,
    map: rustedTex?.map ?? null,
    normalMap: rustedTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: rustedTex?.roughnessMap ?? null,
    roughness: 0.72,
    metalness: 0.56,
    envMapIntensity: lowQuality ? 0.0 : 0.35,
  });
  const woodPilingMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xcfc0ad : 0x4f4338,
    map: woodTex?.map ?? null,
    normalMap: woodTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: woodTex?.roughnessMap ?? null,
    roughness: 0.86,
    metalness: 0.05,
    envMapIntensity: lowQuality ? 0.0 : 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2934e,
    roughness: 0.34,
    metalness: 0.76,
    emissive: new THREE.Color('#3b280d'),
    emissiveIntensity: 0.2,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x5c6862,
    bumpMap: ropeBumpMap,
    bumpScale: 0.42,
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.1,
  });
  const floatMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xd96b45,
        emissive: new THREE.Color('#47190c'),
        emissiveIntensity: 0.25,
        roughness: 0.48,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xd96b45,
        emissive: new THREE.Color('#47190c'),
        emissiveIntensity: 0.25,
        roughness: 0.38,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
      });
  const markerGlassMat = new THREE.MeshStandardMaterial({
    color: 0x8effef,
    emissive: new THREE.Color('#28ead6'),
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  disposables.push(ironMat, woodPilingMat, brassMat, ropeMat, floatMat, markerGlassMat);

  // 1. Stepped LatheGeometry Moored Timber & Iron Anchor Pilings
  const footingPts = [
    new THREE.Vector2(0.85, -0.3),
    new THREE.Vector2(0.76, 0.15),
    new THREE.Vector2(0.56, 0.35),
    new THREE.Vector2(0.46, 0.72),
    new THREE.Vector2(0.32, 0.85),
    new THREE.Vector2(0.01, 0.85),
  ];
  const footingGeo = new THREE.LatheGeometry(footingPts, lowQuality ? 8 : 14);

  const pilingShaftPts = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.32, 0.38),
    new THREE.Vector2(0.28, 0.92),
    new THREE.Vector2(0.31, 0.94),
    new THREE.Vector2(0.31, 0.98),
    new THREE.Vector2(0.25, 1.0),
    new THREE.Vector2(0.01, 1.04),
  ];
  const pilingShaftGeo = new THREE.LatheGeometry(pilingShaftPts, lowQuality ? 8 : 12);
  const shackleCollarGeo = new THREE.TorusGeometry(0.35, 0.055, 6, 14);
  shackleCollarGeo.rotateX(Math.PI / 2);
  disposables.push(footingGeo, pilingShaftGeo, shackleCollarGeo);

  for (let i = 0; i < pilingPositions.length; i++) {
    const p = pilingPositions[i];
    const pilingGroup = new THREE.Group();
    pilingGroup.position.set(p.x, p.floorY, netZ);

    const footing = new THREE.Mesh(footingGeo, ironMat);
    pilingGroup.add(footing);

    const shaft = new THREE.Mesh(pilingShaftGeo, woodPilingMat);
    shaft.scale.set(1, p.height, 1);
    shaft.castShadow = !lowQuality;
    shaft.receiveShadow = true;
    pilingGroup.add(shaft);

    const lowerCollar = new THREE.Mesh(shackleCollarGeo, brassMat);
    lowerCollar.position.y = 1.15;
    const upperCollar = new THREE.Mesh(shackleCollarGeo, brassMat);
    upperCollar.position.y = p.height * 0.88;
    pilingGroup.add(lowerCollar, upperCollar);

    group.add(pilingGroup);
  }

  // 2. Sculpted Catenary Headline & Seabed Footrope Cables
  const headlinePts: THREE.Vector3[] = [];
  const footropePts: THREE.Vector3[] = [];
  const spanCount = 14;
  for (let s = 0; s <= spanCount; s++) {
    const t = s / spanCount;
    const x = -25.2 + t * 50.4;
    const sag = Math.sin(t * Math.PI * 4) * 0.36;
    headlinePts.push(new THREE.Vector3(x, 12.02 - Math.abs(sag), netZ + 0.04));
    footropePts.push(new THREE.Vector3(x, -3.1 + Math.cos(t * Math.PI * 2) * 0.14, netZ + 0.04));
  }
  const headlineGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(headlinePts),
    lowQuality ? 22 : 40,
    0.14,
    lowQuality ? 5 : 7,
    false,
  );
  const footropeGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(footropePts),
    lowQuality ? 18 : 30,
    0.12,
    lowQuality ? 5 : 7,
    false,
  );
  disposables.push(headlineGeo, footropeGeo);
  group.add(new THREE.Mesh(headlineGeo, ropeMat));
  group.add(new THREE.Mesh(footropeGeo, ropeMat));

  // 3. Instanced Ribbed Barrel Trawl Floats (1 draw-call) & Iron Sinkers (1 draw-call)
  const floatPts = [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.14, -0.32),
    new THREE.Vector2(0.24, -0.2),
    new THREE.Vector2(0.26, -0.05),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.24, 0.2),
    new THREE.Vector2(0.14, 0.32),
    new THREE.Vector2(0.01, 0.34),
  ];
  const floatGeo = new THREE.LatheGeometry(floatPts, lowQuality ? 8 : 12);
  floatGeo.rotateZ(Math.PI / 2);

  const floatTransforms: Array<{ x: number; y: number; z: number; rz: number; s: number }> = [];
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const x = -23.5 + t * 47;
    const sag = Math.sin(t * Math.PI * 4) * 0.36;
    floatTransforms.push({
      x,
      y: 12.08 - Math.abs(sag),
      z: netZ + 0.05,
      rz: Math.sin(i * 1.9) * 0.14,
      s: 1.08 + (i % 3) * 0.1,
    });
  }
  for (let wIdx = 0; wIdx < windows.length; wIdx++) {
    const win = windows[wIdx];
    const wy2 = win.y + win.halfHeight;
    for (let f = -1; f <= 1; f++) {
      floatTransforms.push({
        x: win.x + f * (win.halfWidth * 0.62),
        y: wy2 + 0.24,
        z: netZ + 0.05,
        rz: f * -0.08,
        s: 0.78,
      });
    }
  }
  const floatInst = new THREE.InstancedMesh(floatGeo, floatMat, floatTransforms.length);
  const instDummy = new THREE.Object3D();
  for (let i = 0; i < floatTransforms.length; i++) {
    const tr = floatTransforms[i];
    instDummy.position.set(tr.x, tr.y, tr.z);
    instDummy.rotation.set(0, 0, tr.rz);
    instDummy.scale.setScalar(tr.s);
    instDummy.updateMatrix();
    floatInst.setMatrixAt(i, instDummy.matrix);
  }
  floatInst.instanceMatrix.needsUpdate = true;
  disposables.push(floatGeo);
  group.add(floatInst);

  const sinkerPts = [
    new THREE.Vector2(0.01, -0.26),
    new THREE.Vector2(0.22, -0.24),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.01, 0.25),
  ];
  const sinkerGeo = new THREE.LatheGeometry(sinkerPts, lowQuality ? 6 : 10);
  const sinkerCount = 15;
  const sinkerInst = new THREE.InstancedMesh(sinkerGeo, ironMat, sinkerCount);
  for (let i = 0; i < sinkerCount; i++) {
    const t = i / (sinkerCount - 1);
    const x = -23 + t * 46;
    instDummy.position.set(x, -3.12 + Math.cos(t * Math.PI * 2) * 0.14, netZ + 0.05);
    instDummy.rotation.set(0, i * 0.7, 0);
    instDummy.scale.setScalar(1.0);
    instDummy.updateMatrix();
    sinkerInst.setMatrixAt(i, instDummy.matrix);
  }
  sinkerInst.instanceMatrix.needsUpdate = true;
  disposables.push(sinkerGeo);
  group.add(sinkerInst);

  // 4. Sculpted Swim-Through Window Portal Frames (beveled shackle brackets, rope knots, glass beacon buoys)
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(-0.34, 0.34);
  gussetShape.lineTo(0.42, 0.34);
  gussetShape.lineTo(0.12, 0.08);
  gussetShape.lineTo(0.08, -0.42);
  gussetShape.lineTo(-0.34, -0.42);
  gussetShape.closePath();
  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  gussetGeo.translate(0, 0, -0.07);

  const knotGeo = new THREE.TorusGeometry(0.15, 0.055, 6, 12);
  const markerDomeGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.18),
      new THREE.Vector2(0.14, -0.14),
      new THREE.Vector2(0.18, 0.02),
      new THREE.Vector2(0.12, 0.16),
      new THREE.Vector2(0.01, 0.2),
    ],
    10,
  );
  const markerCageGeo = new THREE.TorusGeometry(0.19, 0.026, 6, 12);
  const tasselCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, -0.35, 0.05),
    new THREE.Vector3(0.04, -0.72, -0.03),
  ]);
  const tasselGeo = new THREE.TubeGeometry(tasselCurve, 7, 0.036, 5, false);
  disposables.push(gussetGeo, knotGeo, markerDomeGeo, markerCageGeo, tasselGeo);

  for (let wIdx = 0; wIdx < windows.length; wIdx++) {
    const win = windows[wIdx];
    const wx1 = win.x - win.halfWidth;
    const wx2 = win.x + win.halfWidth;
    const wy1 = win.y - win.halfHeight;
    const wy2 = win.y + win.halfHeight;

    const topBarGeo = new THREE.CylinderGeometry(0.085, 0.085, win.halfWidth * 2 + 0.16, 8);
    topBarGeo.rotateZ(Math.PI / 2);
    const sideBarGeo = new THREE.CylinderGeometry(0.085, 0.085, win.halfHeight * 2 + 0.16, 8);
    disposables.push(topBarGeo, sideBarGeo);

    const topRope = new THREE.Mesh(topBarGeo, ropeMat);
    topRope.position.set(win.x, wy2, netZ);
    const botRope = new THREE.Mesh(topBarGeo, ropeMat);
    botRope.position.set(win.x, wy1, netZ);
    const leftRope = new THREE.Mesh(sideBarGeo, ropeMat);
    leftRope.position.set(wx1, win.y, netZ);
    const rightRope = new THREE.Mesh(sideBarGeo, ropeMat);
    rightRope.position.set(wx2, win.y, netZ);
    group.add(topRope, botRope, leftRope, rightRope);

    // 4 Beveled corner iron shackles + lashed rope collars
    for (let sxIdx = 0; sxIdx < 2; sxIdx++) {
      const sx = sxIdx === 0 ? -1 : 1;
      const cx = sx < 0 ? wx1 : wx2;
      for (let syIdx = 0; syIdx < 2; syIdx++) {
        const sy = syIdx === 0 ? -1 : 1;
        const cy = sy < 0 ? wy1 : wy2;

        const gusset = new THREE.Mesh(gussetGeo, brassMat);
        gusset.position.set(cx, cy, netZ);
        gusset.scale.set(-sx, sy, 1);
        group.add(gusset);

        const knot = new THREE.Mesh(knotGeo, ropeMat);
        knot.position.set(cx, cy, netZ);
        knot.rotation.y = sx * 0.45;
        group.add(knot);
      }

      // Upper portal seafoam glass marker buoys + cut-rope tassels on frame sides
      const beaconGroup = new THREE.Group();
      beaconGroup.position.set(cx - sx * 0.34, wy2 + 0.24, netZ + 0.06);
      const dome = new THREE.Mesh(markerDomeGeo, markerGlassMat);
      const cage = new THREE.Mesh(markerCageGeo, brassMat);
      cage.rotation.x = Math.PI / 2;
      beaconGroup.add(dome, cage);
      group.add(beaconGroup);

      const tassel = new THREE.Mesh(tasselGeo, ropeMat);
      tassel.position.set(cx + sx * 0.14, wy2 - 0.38, netZ + 0.05);
      tassel.scale.x = -sx;
      group.add(tassel);
    }
  }

  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    obj.matrixAutoUpdate = false;
  });

  return { group, disposables };
}

function mergeNormalizedParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    normalized.push(g);
    src.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  if (!merged) {
    return new THREE.BufferGeometry();
  }
  merged.computeBoundingSphere();
  return merged;
}

export interface SquidInkCloudRig {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  wispMat: THREE.MeshStandardMaterial;
  swirlGroup: THREE.Group;
  disposables: Array<{ dispose(): void }>;
}

/**
 * Title screen squid escape ink cloud:
 * billowing multi-lobe turbulent cloud (merged deformed icosahedra with radial vertex shading),
 * helical TubeGeometry vortex wisps, and instanced suspended ink droplets.
 */
export function createSquidInkCloudRig(lowQuality = false): SquidInkCloudRig {
  const disposables: Array<{ dispose(): void }> = [];
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
    emissive: new THREE.Color('#071f33'),
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wispMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a517a'),
    emissive: new THREE.Color('#0b3352'),
    emissiveIntensity: 0.6,
    roughness: 0.85,
    metalness: 0.02,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(coreMat, wispMat);

  // 1. Multi-lobe organically turbulent billowing ink core (smooth indexed normals before merge)
  const lobeSpecs = [
    { x: 0.0, y: 0.0, z: 0.0, r: 0.4 },
    { x: 0.2, y: 0.12, z: -0.06, r: 0.3 },
    { x: -0.19, y: -0.09, z: 0.1, r: 0.28 },
    { x: 0.07, y: -0.17, z: -0.15, r: 0.26 },
    { x: -0.12, y: 0.18, z: -0.12, r: 0.24 },
  ];
  const lobeGeos: THREE.BufferGeometry[] = [];
  const segW = lowQuality ? 16 : 22;
  const segH = lowQuality ? 12 : 16;
  for (let li = 0; li < lobeSpecs.length; li++) {
    const spec = lobeSpecs[li];
    const g = new THREE.SphereGeometry(spec.r, segW, segH);
    const pos = g.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    for (let vi = 0; vi < pos.count; vi++) {
      const lx = pos.getX(vi);
      const ly = pos.getY(vi);
      const lz = pos.getZ(vi);
      const billow =
        1.0 +
        0.16 * Math.sin(lx * 6.4 + ly * 4.2 + li * 1.7) +
        0.11 * Math.cos(lz * 5.8 - lx * 3.9 + li * 0.9);
      const wx = lx * billow + spec.x;
      const wy = ly * billow + spec.y;
      const wz = lz * billow + spec.z;
      pos.setXYZ(vi, wx, wy, wz);

      const radial = Math.min(1, Math.sqrt(wx * wx + wy * wy + wz * wz) / 0.72);
      const fold = 0.5 + 0.5 * Math.sin(lx * 5.1 + lz * 4.7);
      // Deep abyssal ink center transitioning to muted cobalt-indigo outer curls
      colors[vi * 3] = 0.025 + radial * 0.055 + fold * 0.03;
      colors[vi * 3 + 1] = 0.075 + radial * 0.17 + fold * 0.06;
      colors[vi * 3 + 2] = 0.145 + radial * 0.29 + fold * 0.1;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // Compute smooth shared-vertex normals BEFORE mergeNormalizedParts converts to non-indexed
    g.computeVertexNormals();
    lobeGeos.push(g);
  }
  const coreGeo = mergeNormalizedParts(lobeGeos);
  disposables.push(coreGeo);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  group.add(coreMesh);

  // 2. Helical ink vortex ribbons & subtle orbiting ink droplets
  const swirlGroup = new THREE.Group();
  const wispParts: THREE.BufferGeometry[] = [];
  const wispCount = 4;
  for (let wi = 0; wi < wispCount; wi++) {
    const baseAngle = (wi / wispCount) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      const rad = 0.16 + t * 0.58;
      const ang = baseAngle + t * 2.15;
      const yLift = (wi % 2 === 0 ? 1 : -1) * Math.sin(t * Math.PI) * 0.24 + (t - 0.3) * 0.16;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, yLift, Math.sin(ang) * rad));
    }
    const tube = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      lowQuality ? 12 : 18,
      0.034,
      lowQuality ? 6 : 8,
      false,
    );
    tube.computeVertexNormals();
    wispParts.push(tube);
  }
  const wispGeo = mergeNormalizedParts(wispParts);
  disposables.push(wispGeo);
  swirlGroup.add(new THREE.Mesh(wispGeo, wispMat));

  const dropletGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const dropletCount = 12;
  const dropletInst = new THREE.InstancedMesh(dropletGeo, wispMat, dropletCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dropletCount; i++) {
    const t = (i + 0.5) / dropletCount;
    const ang = i * 2.39996;
    const rad = 0.38 + t * 0.44;
    const dy = Math.sin(i * 1.7) * 0.28;
    dummy.position.set(Math.cos(ang) * rad, dy, Math.sin(ang) * rad);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    const s = 0.6 + (i % 3) * 0.25;
    dummy.scale.set(s * 1.25, s * 0.8, s);
    dummy.updateMatrix();
    dropletInst.setMatrixAt(i, dummy.matrix);
  }
  dropletInst.instanceMatrix.needsUpdate = true;
  dropletInst.matrixAutoUpdate = false;
  disposables.push(dropletGeo);
  swirlGroup.add(dropletInst);

  group.add(swirlGroup);
  return { group, coreMat, wispMat, swirlGroup, disposables };
}

/**
 * Chapter 1 Reef Coral Pillar:
 * sculpted fluted holdfast & main calyx trunk (LatheGeometry with harmonic ridges),
 * 3 branching staghorn/organ-pipe limbs (TubeGeometry), shelf coral collars,
 * and ambient-occlusion-shaded vertex luminance for single-draw InstancedMesh rendering.
 */
export function createSculptedCoralPillarGeometry(lowQuality = false): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const radialSegs = lowQuality ? 8 : 13;

  // 1. Flared holdfast base + stepped growth collars + cupped calyx crown
  const trunkPts = [
    new THREE.Vector2(0.01, -0.05),
    new THREE.Vector2(0.52, -0.02),
    new THREE.Vector2(0.45, 0.16),
    new THREE.Vector2(0.32, 0.38),
    new THREE.Vector2(0.35, 0.52),
    new THREE.Vector2(0.26, 0.72),
    new THREE.Vector2(0.28, 1.05),
    new THREE.Vector2(0.22, 1.38),
    new THREE.Vector2(0.25, 1.68),
    new THREE.Vector2(0.31, 1.98),
    new THREE.Vector2(0.29, 2.18),
    new THREE.Vector2(0.18, 2.2),
    new THREE.Vector2(0.01, 2.02),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkPts, radialSegs);
  const tPos = trunkGeo.getAttribute('position');
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r > 0.03) {
      const ang = Math.atan2(z, x);
      const flute =
        1.0 +
        0.15 * Math.sin(ang * 6 + y * 2.3) +
        0.07 * Math.cos(ang * 3 - y * 1.6);
      const swayX = Math.sin(y * 1.45) * 0.055;
      tPos.setXYZ(i, x * flute + swayX, y, z * flute);
    }
  }
  trunkGeo.computeVertexNormals();
  parts.push(trunkGeo);

  // 2. Three asymmetrical curved staghorn / organ-pipe coral branches
  const branchSpecs = [
    {
      pts: [
        new THREE.Vector3(-0.08, 0.58, 0.04),
        new THREE.Vector3(-0.34, 0.96, 0.11),
        new THREE.Vector3(-0.49, 1.44, 0.16),
        new THREE.Vector3(-0.42, 1.88, 0.12),
      ],
      rBase: 0.15,
      rTip: 0.09,
    },
    {
      pts: [
        new THREE.Vector3(0.08, 0.92, -0.05),
        new THREE.Vector3(0.32, 1.34, -0.14),
        new THREE.Vector3(0.45, 1.86, -0.18),
        new THREE.Vector3(0.39, 2.32, -0.12),
      ],
      rBase: 0.14,
      rTip: 0.085,
    },
    {
      pts: [
        new THREE.Vector3(0.04, 0.42, 0.1),
        new THREE.Vector3(0.18, 0.72, 0.34),
        new THREE.Vector3(0.24, 1.08, 0.46),
        new THREE.Vector3(0.19, 1.38, 0.41),
      ],
      rBase: 0.12,
      rTip: 0.075,
    },
  ];
  for (let b = 0; b < branchSpecs.length; b++) {
    const spec = branchSpecs[b];
    const tube = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(spec.pts),
      lowQuality ? 7 : 11,
      spec.rBase,
      lowQuality ? 5 : 7,
      false,
    );
    const bPos = tube.getAttribute('position');
    const bCurve = new THREE.CatmullRomCurve3(spec.pts);
    const maxY = spec.pts[spec.pts.length - 1].y;
    const minY = spec.pts[0].y;
    const spanY = Math.max(0.1, maxY - minY);
    for (let vi = 0; vi < bPos.count; vi++) {
      const vx = bPos.getX(vi);
      const vy = bPos.getY(vi);
      const vz = bPos.getZ(vi);
      const u = Math.max(0, Math.min(1, (vy - minY) / spanY));
      const spine = bCurve.getPoint(u);
      const dx = vx - spine.x;
      const dy = vy - spine.y;
      const dz = vz - spine.z;
      // Smoothly taper along branch and flare slightly into polyp rim at tip
      const tipFlare = u > 0.85 ? (u - 0.85) * 1.4 : 0;
      const scaleR = (1 - u * (1 - spec.rTip / spec.rBase)) * (1 + tipFlare);
      bPos.setXYZ(vi, spine.x + dx * scaleR, spine.y + dy * scaleR, spine.z + dz * scaleR);
    }
    tube.computeVertexNormals();
    parts.push(tube);

    // Rounded polyp bud cap sealing each branch tip
    const tip = spec.pts[spec.pts.length - 1];
    const cap = new THREE.IcosahedronGeometry(spec.rTip * 1.15, lowQuality ? 0 : 1);
    cap.scale(1, 0.72, 1);
    cap.translate(tip.x, tip.y, tip.z);
    parts.push(cap);
  }

  // 3. Sculpted reef shelf collars around the lower & middle trunk
  const shelfPts = [
    new THREE.Vector2(0.05, 0.0),
    new THREE.Vector2(0.28, -0.02),
    new THREE.Vector2(0.42, 0.03),
    new THREE.Vector2(0.45, 0.08),
    new THREE.Vector2(0.32, 0.1),
    new THREE.Vector2(0.1, 0.06),
  ];
  const shelfLow = new THREE.LatheGeometry(shelfPts, lowQuality ? 7 : 11);
  shelfLow.rotateX(0.18);
  shelfLow.rotateZ(-0.14);
  shelfLow.translate(-0.12, 0.62, 0.14);
  parts.push(shelfLow);

  const shelfHigh = new THREE.LatheGeometry(shelfPts, lowQuality ? 7 : 11);
  shelfHigh.scale(0.76, 0.85, 0.76);
  shelfHigh.rotateX(-0.16);
  shelfHigh.rotateZ(0.2);
  shelfHigh.translate(0.14, 1.32, -0.1);
  parts.push(shelfHigh);

  const merged = mergeNormalizedParts(parts);

  // Add subtle crevice-to-crown luminance gradient so coral ridges read richly under instanceColor
  const pos = merged.getAttribute('position');
  const norm = merged.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = norm ? norm.getY(i) : 0;
    const h01 = Math.max(0, Math.min(1, y / 2.25));
    const lum = 0.62 + h01 * 0.44 + Math.max(0, ny) * 0.14;
    colors[i * 3] = lum;
    colors[i * 3 + 1] = lum * 0.94;
    colors[i * 3 + 2] = lum * 1.04;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

export interface AcousticCallWaveRig {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
    uColor: { value: THREE.Color };
  };
  dropletMat: THREE.MeshBasicMaterial;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

/**
 * Builds a sculptural multi-layered acoustic Call wave with custom GLSL Fresnel
 * harmonic ripples, an inner echo ring, a flared volumetric corona shell, and
 * 28 instanced resonant droplets.
 */
export function createAcousticCallWaveRig(): AcousticCallWaveRig {
  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color('#5ef7e6') },
  };

  const waveShaderMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      uniform float uTime;
      void main() {
        vLocalPos = position;
        float ang = atan(position.y, position.x);
        float ripple = sin(ang * 12.0 - uTime * 7.2) * 0.014 + cos(ang * 7.0 + uTime * 4.4) * 0.009;
        vec3 displaced = position + normal * ripple;
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        float ndotv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));
        float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 1.35);
        float ang = atan(vLocalPos.y, vLocalPos.x);
        float caustic = 0.62 + 0.38 * sin(ang * 14.0 - uTime * 6.5) * cos(ang * 5.0 + uTime * 3.1);
        float radialCore = smoothstep(0.66, 0.99, length(vLocalPos.xy));
        vec3 pearlShift = mix(uColor, vec3(0.88, 1.0, 0.98), fresnel * 0.55 + radialCore * 0.22);
        float alpha = uOpacity * (0.38 + fresnel * 0.92) * caustic;
        gl_FragColor = vec4(pearlShift, clamp(alpha, 0.0, 0.92));
      }
    `,
  });

  // Main sculptural harmonic torus ring (mesh root preserves position/scale/lookAt compatibility)
  const mainGeo = new THREE.TorusGeometry(0.98, 0.036, 14, 72);
  const mesh = new THREE.Mesh(mainGeo, waveShaderMat);
  mesh.visible = false;
  mesh.renderOrder = 5;

  // Inner trailing harmonic echo torus sharing the exact same shader material
  const innerGeo = new THREE.TorusGeometry(0.76, 0.015, 10, 56);
  const innerMesh = new THREE.Mesh(innerGeo, waveShaderMat);
  innerMesh.position.z = -0.05;
  innerMesh.renderOrder = 5;
  mesh.add(innerMesh);

  // Subtle volumetric flared corona shell so the wave reads with depth at oblique camera angles
  const coronaPts = [
    new THREE.Vector2(0.84, -0.14),
    new THREE.Vector2(0.95, -0.04),
    new THREE.Vector2(1.01, 0.0),
    new THREE.Vector2(0.96, 0.08),
    new THREE.Vector2(0.86, 0.16),
  ];
  const coronaGeo = new THREE.LatheGeometry(coronaPts, 56);
  coronaGeo.rotateX(Math.PI * 0.5);
  const coronaMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying float vUvY;
      void main() {
        vUvY = uv.y;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying float vUvY;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        float edgeFade = sin(clamp(vUvY, 0.0, 1.0) * 3.14159265);
        float ndotv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));
        float rim = pow(1.0 - clamp(ndotv, 0.0, 1.0), 1.8);
        float alpha = uOpacity * edgeFade * (0.14 + rim * 0.42);
        gl_FragColor = vec4(mix(uColor, vec3(0.92, 1.0, 1.0), 0.35), alpha);
      }
    `,
  });
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
  coronaMesh.renderOrder = 4;
  mesh.add(coronaMesh);

  // 28 instanced resonant acoustic droplets hugging the expanding crest
  const dropletCount = 28;
  const dropletGeo = new THREE.IcosahedronGeometry(0.02, 0);
  const dropletMat = new THREE.MeshBasicMaterial({
    color: '#9efff6',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const droplets = new THREE.InstancedMesh(dropletGeo, dropletMat, dropletCount);
  droplets.renderOrder = 6;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dropletCount; i++) {
    const a = (i / dropletCount) * Math.PI * 2 + (i % 3) * 0.06;
    const r = 0.89 + (i % 4) * 0.05;
    const zOff = ((i % 5) - 2) * 0.045;
    const s = 0.65 + (i % 3) * 0.45;
    dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, zOff);
    dummy.rotation.set(i * 0.5, i * 0.9, 0);
    dummy.scale.set(s, s * 1.25, s);
    dummy.updateMatrix();
    droplets.setMatrixAt(i, dummy.matrix);
  }
  droplets.instanceMatrix.needsUpdate = true;
  droplets.matrixAutoUpdate = false;
  droplets.updateMatrix();
  mesh.add(droplets);

  return {
    mesh,
    uniforms,
    dropletMat,
    disposables: [mainGeo, innerGeo, coronaGeo, dropletGeo, waveShaderMat, coronaMat, dropletMat],
  };
}

/**
 * Builds a sculpted stratified canyon monolith / abyssal ridge spire with a wide
 * planted root skirt, columnar basalt fluting, sedimentary overhang ledges, and
 * crevice-to-crest mineral vertex shading for distant perimeter depth silhouettes.
 */
export function createStratifiedRidgeGeometry(lowQuality = false): THREE.BufferGeometry {
  const radialSegs = lowQuality ? 9 : 14;
  const profile = [
    new THREE.Vector2(0.01, -1.65),
    new THREE.Vector2(4.75, -1.55),
    new THREE.Vector2(4.35, -0.35),
    new THREE.Vector2(3.95, 0.35),
    new THREE.Vector2(3.25, 1.35),
    new THREE.Vector2(3.52, 2.05), // sedimentary ledge 1
    new THREE.Vector2(2.75, 2.85),
    new THREE.Vector2(2.98, 3.62), // sedimentary ledge 2
    new THREE.Vector2(2.22, 4.45),
    new THREE.Vector2(1.85, 5.15),
    new THREE.Vector2(1.18, 5.75),
    new THREE.Vector2(0.01, 6.08),
  ];
  const geo = new THREE.LatheGeometry(profile, radialSegs);
  const pos = geo.getAttribute('position');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const h01 = Math.max(0, Math.min(1, (y + 1.65) / 7.73));
      const strataLedge = Math.sin(y * 2.55 + Math.cos(ang * 2.0) * 0.7) * 0.095;
      const basaltFlute = Math.cos(ang * 6.0 + 0.4) * 0.12 + Math.sin(ang * 3.0 - y * 0.5) * 0.085;
      const overhang = h01 > 0.45 && h01 < 0.78 ? Math.sin((h01 - 0.45) * 9.5) * 0.08 : 0;
      const factor = 1.0 + strataLedge + basaltFlute + overhang;
      const tiltX = Math.sin(h01 * 2.4) * 0.34;
      const tiltZ = Math.cos(h01 * 1.9) * 0.24;
      pos.setXYZ(i, x * factor + tiltX, y + Math.sin(ang * 3.0) * 0.22 * h01, z * factor + tiltZ);
    } else if (y > 5.0) {
      pos.setY(i, y + 0.18);
    }
  }
  geo.computeVertexNormals();

  // Crevice-to-crest mineral vertex colors for atmospheric fog depth separation
  const norm = geo.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = norm ? norm.getY(i) : 0;
    const h01 = Math.max(0, Math.min(1, (y + 1.65) / 7.8));
    const strataTone = 0.9 + Math.sin(y * 3.1) * 0.1;
    const lum = (0.56 + h01 * 0.5 + Math.max(0, ny) * 0.2) * strataTone;
    colors[i * 3] = Math.min(1, lum * 0.92);
    colors[i * 3 + 1] = Math.min(1, lum * 1.0);
    colors[i * 3 + 2] = Math.min(1, lum * 1.08);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Water-worn smooth river pebble with layered harmonic facets and mineral vertex shading.
 */
export function createSculptedPebbleGeometry(highDetail: boolean): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.18, highDetail ? 2 : 1);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const erode =
      1.0 +
      Math.sin(x * 16.0 + z * 11.0) * 0.09 +
      Math.cos(ang * 3.0 + y * 14.0) * 0.08 +
      Math.sin(z * 19.0 - y * 10.0) * 0.05;
    const ny = y < 0 ? y * 0.56 : y * 0.88;
    pos.setXYZ(i, x * erode * 1.12, ny * erode, z * erode * 0.96);
    const h01 = Math.max(0, Math.min(1, (ny + 0.1) / 0.26));
    const lum = 0.62 + h01 * 0.44;
    colors[i * 3] = Math.min(1, lum * 0.96);
    colors[i * 3 + 1] = Math.min(1, lum);
    colors[i * 3 + 2] = Math.min(1, lum * 1.04);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted fluted scallop seashell with flared hinge ears, radial pleated ribs,
 * gentle concave curvature, and nacreous hinge-to-lip vertex shading.
 */
export function createSculptedScallopShellGeometry(highDetail: boolean): THREE.BufferGeometry {
  const uSegs = highDetail ? 16 : 8;
  const vSegs = highDetail ? 8 : 4;
  const ribCount = highDetail ? 9 : 5;
  const vCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  const colors = new Float32Array(vCount * 3);
  const indices = new Uint16Array(uSegs * vSegs * 6);
  let idxPtr = 0;

  let p = 0;
  let uvIdx = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = hinge umbo, 1 = scalloped lip
    const halfSpan = Math.PI * 0.44;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 across shell fan
      const theta = (u - 0.5) * 2 * halfSpan;
      const ribWave = Math.sin(u * ribCount * Math.PI);
      const ribAmp = (0.008 + v * 0.022) * Math.abs(Math.sin(u * Math.PI));
      const scallopRim = 1.0 + Math.abs(ribWave) * 0.065 * v;
      // Flared triangular hinge wings ("ears") near v < 0.25
      const earFlare = v < 0.24 ? (1.0 - v / 0.24) * 0.055 * Math.sign(theta || 1) : 0;
      const rad = (0.02 + v * 0.235) * scallopRim;
      const x = Math.sin(theta) * rad + earFlare;
      const z = Math.cos(theta) * rad - 0.1;
      const dome = Math.sin(v * Math.PI) * Math.cos(theta * 0.9) * 0.072;
      const y = dome + ribWave * ribAmp;

      positions[p] = x;
      positions[p + 1] = y;
      positions[p + 2] = z;

      uvs[uvIdx] = u;
      uvs[uvIdx + 1] = v;

      // Darker warm umbo & rib troughs -> luminous pearly crest & rim
      const troughAO = 0.8 + ribWave * 0.14;
      const rimGlow = 0.72 + v * 0.34;
      const lum = Math.max(0.45, Math.min(1.0, rimGlow * troughAO));
      colors[p] = Math.min(1, lum * 1.04);
      colors[p + 1] = Math.min(1, lum * 0.99);
      colors[p + 2] = Math.min(1, lum * 0.95);

      p += 3;
      uvIdx += 2;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices[idxPtr++] = a;
      indices[idxPtr++] = c;
      indices[idxPtr++] = b;
      indices[idxPtr++] = b;
      indices[idxPtr++] = c;
      indices[idxPtr++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

const SEAGRASS_BLADE_SPECS_HIGH = [
  { height: 1.04, width: 0.125, yaw: 0.0, leanX: 0.04, archZ: 0.22 },
  { height: 0.86, width: 0.11, yaw: 2.08, leanX: -0.05, archZ: 0.25 },
  { height: 0.72, width: 0.1, yaw: -2.12, leanX: 0.06, archZ: 0.2 },
] as const;

const SEAGRASS_BLADE_SPECS_LOW = [
  { height: 0.96, width: 0.125, yaw: 0.0, leanX: 0.03, archZ: 0.18 },
  { height: 0.76, width: 0.11, yaw: 1.9, leanX: -0.03, archZ: 0.16 },
] as const;

/**
 * Fanned multi-blade arched seagrass tuft merged into one BufferGeometry
 * with base-to-tip vertex color gradient (compatible with GPU wind-sway shader).
 */
export function createSculptedSeagrassTuftGeometry(highDetail: boolean): THREE.BufferGeometry {
  const blades = highDetail ? SEAGRASS_BLADE_SPECS_HIGH : SEAGRASS_BLADE_SPECS_LOW;
  const segs = highDetail ? 5 : 3;
  const parts: THREE.BufferGeometry[] = [];

  for (let b = 0; b < blades.length; b++) {
    const spec = blades[b];
    const blade = new THREE.PlaneGeometry(spec.width, spec.height, 1, segs);
    blade.translate(0, spec.height * 0.49, 0);
    const pos = blade.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cosY = Math.cos(spec.yaw);
    const sinY = Math.sin(spec.yaw);
    for (let i = 0; i < pos.count; i++) {
      const rx = pos.getX(i);
      const ry = pos.getY(i);
      const h01 = Math.max(0, Math.min(1, ry / spec.height));
      const taper = 1.0 - Math.pow(h01, 1.35) * 0.88;
      const lx = rx * taper + Math.sin(h01 * Math.PI) * spec.leanX;
      const lz = Math.pow(h01, 1.75) * spec.archZ;
      const wx = lx * cosY + lz * sinY;
      const wz = -lx * sinY + lz * cosY;
      pos.setXYZ(i, wx, ry, wz);

      // Dark root -> sunlit bioluminescent seagrass tip gradient
      const lum = 0.5 + h01 * 0.62;
      cols[i * 3] = Math.min(1, lum * 0.86);
      cols[i * 3 + 1] = Math.min(1, lum * 1.06);
      cols[i * 3 + 2] = Math.min(1, lum * 0.96);
    }
    blade.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    blade.computeVertexNormals();
    parts.push(blade);
  }

  const merged = mergeGeometries(parts, false);
  for (let b = 0; b < parts.length; b++) parts[b].dispose();
  if (!merged) {
    return new THREE.PlaneGeometry(0.13, 0.95, 1, 2);
  }
  return merged;
}
