import * as THREE from 'three';
import {
  PBRSurfaceTextures,
  SandTextures,
  createSkinAlbedoTexture,
} from './textures';
import { BioVeilClothRig, createBioVeilClothMesh } from './clothPhysics';
import {
  ExpressiveEyePair,
  applySubsurfaceFresnelSkin,
  createExpressiveEyePair,
} from './characterAnimation';

function freezeStaticSubtree(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    obj.matrixAutoUpdate = false;
  });
}

function freezeStaticObject(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

export interface PlayerFishRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  midBodyGroup: THREE.Group;
  pedunclePivot: THREE.Group;
  tailPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  leftFinGroup: THREE.Group;
  rightFinGroup: THREE.Group;
  leftFinRays: THREE.Mesh[];
  rightFinRays: THREE.Mesh[];
  dorsalFin: THREE.Mesh;
  pelvicFins: THREE.Mesh[];
  chinBarbels: THREE.Mesh[];
  leftGill: THREE.Mesh;
  rightGill: THREE.Mesh;
  upperLip: THREE.Mesh;
  jawPivot: THREE.Group;
  eyes: ExpressiveEyePair;
  lureMesh: THREE.Mesh;
  veilCloth: BioVeilClothRig;
  bodyMat: THREE.MeshPhysicalMaterial;
  lureMat: THREE.MeshStandardMaterial;
  pointLight: THREE.PointLight;
}

/**
 * Composite multi-joint procedural Mother Fish with 3-stage articulated spine-to-tail S-wave,
 * 4-ray feathered pectoral "finger" fins, dorsal/pelvic fins, breathing gill opercula,
 * sculpted upper/lower lips, chin barbels, eyebrow/pupil eyes, and glowing Call lure.
 */
export function createPlayerFishRig(fishScaleTex?: PBRSurfaceTextures): PlayerFishRig {
  const group = new THREE.Group();
  const heroSkinMap = createSkinAlbedoTexture({
    presetId: 'hero_mama',
    dorsalAccentHex: '#7ed5e8',
    ventralHighlightHex: '#f5ffff',
    lateralBandHex: '#96fff6',
  });

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f495c,
    map: heroSkinMap,
    normalMap: fishScaleTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: fishScaleTex?.roughnessMap ?? null,
    roughness: 0.3,
    metalness: 0.14,
    clearcoat: 0.78,
    clearcoatRoughness: 0.14,
    iridescence: 0.68,
    iridescenceIOR: 1.38,
    sheen: 0.42,
    sheenRoughness: 0.32,
    sheenColor: new THREE.Color('#70fff0'),
    emissive: new THREE.Color('#093a42'),
    emissiveIntensity: 0.4,
  });
  applySubsurfaceFresnelSkin(bodyMat, '#42f7e8', 0.46);

  // 1a. Anterior torso (nose t=0 at z=+1.28 back to z=-0.18 overlap under midBody)
  const frontPoints: THREE.Vector2[] = [];
  const frontSteps = 13;
  for (let i = 0; i <= frontSteps; i++) {
    const t = (i / frontSteps) * 0.56;
    const r = Math.sin(Math.pow(t, 0.55) * Math.PI) * (0.46 - 0.16 * t);
    const z = (0.5 - t) * 2.55;
    frontPoints.push(new THREE.Vector2(Math.max(0.01, r), z));
  }
  const frontBodyGeo = new THREE.LatheGeometry(frontPoints, 28);
  frontBodyGeo.rotateX(Math.PI / 2);
  frontBodyGeo.scale(0.76, 1.05, 1.0);
  const frontBodyMesh = new THREE.Mesh(frontBodyGeo, bodyMat);
  frontBodyMesh.castShadow = true;
  group.add(frontBodyMesh);

  // 1b. Articulated Mid-Body Trunk Group (pivots at z = -0.05 for organic spine S-wave)
  const midBodyGroup = new THREE.Group();
  midBodyGroup.position.set(0, 0, -0.05);
  group.add(midBodyGroup);

  const midPoints: THREE.Vector2[] = [];
  const midSteps = 10;
  for (let i = 0; i <= midSteps; i++) {
    const t = 0.5 + (i / midSteps) * 0.34; // overlaps smoothly inside front torso
    const r = Math.sin(Math.pow(t, 0.55) * Math.PI) * (0.46 - 0.16 * t);
    const zLocal = (0.5 - t) * 2.55 + 0.05;
    midPoints.push(new THREE.Vector2(Math.max(0.01, r), zLocal));
  }
  const midBodyGeo = new THREE.LatheGeometry(midPoints, 24);
  midBodyGeo.rotateX(Math.PI / 2);
  midBodyGeo.scale(0.76, 1.05, 1.0);
  const midBodyMesh = new THREE.Mesh(midBodyGeo, bodyMat);
  midBodyMesh.castShadow = true;
  midBodyGroup.add(midBodyMesh);

  // Iridescent lateral stripes along midBody + torso
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: 0x26e8d4,
    emissive: new THREE.Color('#14998e'),
    emissiveIntensity: 0.48,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const stripeGeo = new THREE.CapsuleGeometry(0.03, 0.92, 4, 8);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const ridge = new THREE.Mesh(stripeGeo, stripeMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(side * 0.25, 0.13, -0.28);
    midBodyGroup.add(ridge);
  }

  // 2. Dorsal fin with embedded dorsal fin-spine ribs
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.1, 0.62, -0.52, 0.48);
  dorsalShape.quadraticCurveTo(-0.82, 0.26, -0.86, 0);
  dorsalShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  finGeo.translate(0, 0, -0.02);
  finGeo.rotateY(-Math.PI / 2);

  const finMat = new THREE.MeshPhysicalMaterial({
    color: 0x26e8d4,
    emissive: new THREE.Color('#19b8a8'),
    emissiveIntensity: 0.75,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.86,
  });
  applySubsurfaceFresnelSkin(finMat, '#7efff2', 0.36);

  const dorsalFin = new THREE.Mesh(finGeo, finMat);
  dorsalFin.position.set(0, 0.38, 0.18);
  midBodyGroup.add(dorsalFin);

  const finRayMat = new THREE.MeshStandardMaterial({
    color: 0x62fff0,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 0.48,
    roughness: 0.35,
    transparent: true,
    opacity: 0.62,
  });

  const dorsalRayGeo = new THREE.CylinderGeometry(0.0045, 0.008, 0.28, 5);
  for (let r = 0; r < 5; r++) {
    const ray = new THREE.Mesh(dorsalRayGeo, finRayMat);
    ray.position.set(0, 0.4 - r * 0.024, 0.02 - r * 0.14);
    ray.rotation.x = -0.62 - r * 0.08;
    midBodyGroup.add(ray);
  }

  // 2b. Ventral anal fin + dorsal bioluminescent photophore pearl ridge for full top-to-bottom balance
  const analShape = new THREE.Shape();
  analShape.moveTo(0, 0);
  analShape.quadraticCurveTo(-0.08, -0.32, -0.44, -0.24);
  analShape.quadraticCurveTo(-0.56, -0.1, -0.58, 0);
  analShape.closePath();
  const analGeo = new THREE.ExtrudeGeometry(analShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  analGeo.translate(0, 0, -0.0125);
  analGeo.rotateY(-Math.PI / 2);
  const analFin = new THREE.Mesh(analGeo, finMat);
  analFin.position.set(0, -0.27, -0.14);
  midBodyGroup.add(analFin);

  const dorsalPearlGeo = new THREE.SphereGeometry(0.022, 8, 6);
  for (let p = 0; p < 4; p++) {
    const pearl = new THREE.Mesh(dorsalPearlGeo, finRayMat);
    pearl.position.set(0, 0.34 - p * 0.036, 0.24 - p * 0.18);
    midBodyGroup.add(pearl);
  }

  // 3 & 4. Articulated Pectoral Fin Groups (sculpted swept leaf-wing blade + 4 articulated fin-ray ribs)
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.24, 0.08, 0.44, 0.28);
  pecShape.quadraticCurveTo(0.32, 0.38, 0.1, 0.3);
  pecShape.quadraticCurveTo(-0.02, 0.18, 0, 0);
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  pecGeo.rotateX(Math.PI / 2);

  const rayFingerGeo = new THREE.CapsuleGeometry(0.006, 0.19, 3, 5);
  rayFingerGeo.translate(0, 0.095, 0);

  const buildPectoralWing = (side: -1 | 1) => {
    const finGroup = new THREE.Group();
    finGroup.position.set(side * 0.31, -0.1, 0.28);

    const blade = new THREE.Mesh(pecGeo, finMat);
    if (side === 1) {
      blade.scale.x = 1;
      blade.rotation.y = 0.42;
      blade.rotation.z = -0.16;
    } else {
      blade.scale.x = -1;
      blade.rotation.y = -0.42;
      blade.rotation.z = 0.16;
    }
    finGroup.add(blade);

    const rays: THREE.Mesh[] = [];
    for (let f = 0; f < 4; f++) {
      const ray = new THREE.Mesh(rayFingerGeo, finRayMat);
      ray.position.set(side * 0.05, -0.015 + (1.5 - f) * 0.025, 0.02 - f * 0.038);
      ray.rotation.z = side * (-1.15 - f * 0.08);
      ray.rotation.y = side * (-0.5 - f * 0.11);
      finGroup.add(ray);
      rays.push(ray);
    }
    group.add(finGroup);
    return { finGroup, blade, rays };
  };

  const leftWing = buildPectoralWing(-1);
  const rightWing = buildPectoralWing(1);

  const pelvicFins: THREE.Mesh[] = [];
  const pelvicGeo = new THREE.ConeGeometry(0.08, 0.26, 7);
  pelvicGeo.scale(0.22, 1, 0.72);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const pv = new THREE.Mesh(pelvicGeo, finMat);
    pv.position.set(side * 0.12, -0.34, 0.12);
    pv.rotation.x = -0.92;
    pv.rotation.z = side * 0.26;
    midBodyGroup.add(pv);
    pelvicFins.push(pv);
  }

  // 5. Breathing gill opercula plates
  const gillGeo = new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI, 0, Math.PI);
  gillGeo.scale(0.35, 1.35, 0.95);
  const leftGill = new THREE.Mesh(gillGeo, bodyMat);
  leftGill.position.set(-0.32, 0.0, 0.56);
  leftGill.rotation.y = -Math.PI / 2;
  group.add(leftGill);

  const rightGill = new THREE.Mesh(gillGeo, bodyMat);
  rightGill.position.set(0.32, 0.0, 0.56);
  rightGill.rotation.y = Math.PI / 2;
  group.add(rightGill);

  // 6. Muscular Caudal Peduncle Pivot -> Forked Caudal Tail Pivot
  const pedunclePivot = new THREE.Group();
  pedunclePivot.position.set(0, 0, -0.78);
  midBodyGroup.add(pedunclePivot);

  const pedPoints: THREE.Vector2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = 0.8 + (i / 6) * 0.2;
    const r = Math.sin(Math.pow(t, 0.55) * Math.PI) * (0.46 - 0.16 * t);
    const zLocal = (0.5 - t) * 2.55 + 0.83;
    pedPoints.push(new THREE.Vector2(Math.max(0.02, r), zLocal));
  }
  const pedGeo = new THREE.LatheGeometry(pedPoints, 16);
  pedGeo.rotateX(Math.PI / 2);
  pedGeo.scale(0.74, 1.02, 1.0);
  const pedMesh = new THREE.Mesh(pedGeo, bodyMat);
  pedunclePivot.add(pedMesh);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.4);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.quadraticCurveTo(-0.34, 0.6, -0.9, 0.64);
  tailShape.quadraticCurveTo(-0.48, 0.08, -0.5, 0);
  tailShape.quadraticCurveTo(-0.48, -0.08, -0.9, -0.64);
  tailShape.quadraticCurveTo(-0.34, -0.6, 0, 0);

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  tailGeo.translate(0, 0, -0.015);
  tailGeo.rotateY(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);

  // Delicate radiating caudal tail fin-ray ribs seated strictly inside tailMesh silhouette
  const tailRayGeo = new THREE.CylinderGeometry(0.0035, 0.006, 0.44, 5);
  for (let tr = -2; tr <= 2; tr++) {
    const tRay = new THREE.Mesh(tailRayGeo, finRayMat);
    tRay.position.set(0, tr * 0.08, -0.24);
    tRay.rotation.x = Math.PI / 2 - tr * 0.38;
    tRay.scale.y = tr === 0 ? 0.85 : Math.abs(tr) === 1 ? 1.05 : 1.32;
    tailPivot.add(tRay);
  }
  pedunclePivot.add(tailPivot);

  // 7. Articulated Head, Sculpted Upper/Lower Lips, Curved Barbels, Crystal Call Lure & Eyebrow Eyes
  const headGroup = new THREE.Group();
  group.add(headGroup);

  const lureMat = new THREE.MeshStandardMaterial({
    color: 0x99fff4,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.0,
  });
  const stalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, 0.62),
    new THREE.Vector3(0, 0.42, 0.78),
    new THREE.Vector3(0, 0.33, 0.91),
  ]);
  const lureStalk = new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 9, 0.019, 6, false), stripeMat);
  headGroup.add(lureStalk);

  const lureMesh = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 14), lureMat);
  lureMesh.position.set(0, 0.32, 0.91);
  headGroup.add(lureMesh);

  const lureGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2fff8,
    emissive: new THREE.Color('#38f5e6'),
    emissiveIntensity: 0.32,
    roughness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.9,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const lureCalyx = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), lureGlassMat);
  lureCalyx.scale.set(0.95, 1.18, 0.95);
  lureCalyx.position.set(0, 0.32, 0.91);
  headGroup.add(lureCalyx);

  const lureCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 14), finRayMat);
  lureCollar.position.set(0, 0.33, 0.89);
  lureCollar.rotation.x = Math.PI / 2.2;
  headGroup.add(lureCollar);

  // Subtle curved bioluminescent brow crest arches above eye sockets
  const browCrestCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.22, 0.96),
    new THREE.Vector3(-0.3, 0.25, 0.78),
    new THREE.Vector3(-0.31, 0.21, 0.56),
  ]);
  const browCrestGeo = new THREE.TubeGeometry(browCrestCurveL, 8, 0.014, 5, false);
  const browCrestL = new THREE.Mesh(browCrestGeo, stripeMat);
  const browCrestR = new THREE.Mesh(browCrestGeo, stripeMat);
  browCrestR.scale.x = -1;
  headGroup.add(browCrestL, browCrestR);

  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
  upperLip.scale.set(1.06, 0.4, 1.4);
  upperLip.position.set(0, -0.02, 1.15);
  headGroup.add(upperLip);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.08, 1.02);
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), bodyMat);
  lowerLip.scale.set(0.96, 0.42, 1.46);
  lowerLip.position.set(0, -0.02, 0.14);
  jawPivot.add(lowerLip);

  // Twin curved sensory chin barbels
  const chinBarbels: THREE.Mesh[] = [];
  const barbelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, -0.08, 0.03),
    new THREE.Vector3(0.05, -0.15, -0.02),
  ]);
  const barbelGeo = new THREE.TubeGeometry(barbelCurve, 7, 0.012, 5, false);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const barbel = new THREE.Mesh(barbelGeo, stripeMat);
    barbel.position.set(side * 0.075, -0.04, 0.2);
    barbel.scale.x = side;
    jawPivot.add(barbel);
    chinBarbels.push(barbel);
  }
  headGroup.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.105,
    offsetX: 0.27,
    offsetY: 0.12,
    offsetZ: 0.85,
    irisColorHex: '#3bf7e6',
    irisEmissiveHex: '#18b8a8',
    eyelidColorHex: '#0f495c',
    eyebrowColorHex: '#26e8d4',
  });
  headGroup.add(eyes.left.socket, eyes.right.socket);

  // Bioluminescent flashlight PointLight lighting up surrounding reef and seabed
  const pointLight = new THREE.PointLight('#26e8d4', 3.0, 20, 1.3);
  pointLight.position.set(0, 0.35, 1.05);
  group.add(pointLight);

  // Flowing Verlet-simulated dorsal-caudal bioluminescent ribbon veil
  const veilCloth = createBioVeilClothMesh({
    cols: 4,
    rows: 7,
    width: 0.26,
    length: 1.05,
    colorHex: '#46f0e2',
    emissiveHex: '#149e91',
    anchorOffset: { x: 0, y: 0.42, z: -0.28 },
  });
  group.add(veilCloth.mesh);

  return {
    group,
    headGroup,
    midBodyGroup,
    pedunclePivot,
    tailPivot,
    leftFin: leftWing.blade,
    rightFin: rightWing.blade,
    leftFinGroup: leftWing.finGroup,
    rightFinGroup: rightWing.finGroup,
    leftFinRays: leftWing.rays,
    rightFinRays: rightWing.rays,
    dorsalFin,
    pelvicFins,
    chinBarbels,
    leftGill,
    rightGill,
    upperLip,
    jawPivot,
    eyes,
    lureMesh,
    veilCloth,
    bodyMat,
    lureMat,
    pointLight,
  };
}

export function createEggMesh(lowQuality = false, extraPointLights = true): THREE.Group {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xd4fff9,
    emissive: new THREE.Color('#2ef7e2'),
    emissiveIntensity: 3.1,
    roughness: 0.18,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, lowQuality ? 10 : 16, lowQuality ? 8 : 14), coreMat);
  core.position.set(0, 0.03, 0.02);
  group.add(core);

  // Sculpted tucked bio-embryo silhouette coiled inside the luminous membrane
  const embryoMat = new THREE.MeshPhysicalMaterial({
    color: 0x9cfcf0,
    emissive: new THREE.Color('#1ac4b4'),
    emissiveIntensity: 1.45,
    roughness: 0.24,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.88,
  });
  const embryoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.15, 0.12),
    new THREE.Vector3(0.11, 0.02, 0.06),
    new THREE.Vector3(0.04, -0.14, -0.05),
    new THREE.Vector3(-0.08, -0.16, -0.12),
  ]);
  const embryoBody = new THREE.Mesh(new THREE.TubeGeometry(embryoCurve, lowQuality ? 8 : 14, 0.068, 8, false), embryoMat);
  group.add(embryoBody);
  const embryoHead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), embryoMat);
  embryoHead.position.set(0.03, 0.16, 0.13);
  group.add(embryoHead);

  const shellMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x73fff0,
        roughness: 0.18,
        metalness: 0.04,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x86fff2,
        roughness: 0.08,
        metalness: 0.04,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 1.0,
        iridescenceIOR: 1.38,
      });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.43, lowQuality ? 14 : 24, lowQuality ? 12 : 24), shellMat);
  shell.scale.set(0.92, 1.2, 0.92);
  group.add(shell);

  // Delicate double-helix bioluminescent calyx ribbons cradling the egg membrane
  if (!lowQuality) {
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0x70fff0,
      emissive: new THREE.Color('#26e8d4'),
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.68,
      roughness: 0.25,
    });
    for (let h = 0; h < 2; h++) {
      const pts: THREE.Vector3[] = [];
      const phase = h * Math.PI;
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const y = -0.44 + u * 0.88;
        const r = 0.44 * Math.sin(u * Math.PI * 0.84 + 0.24);
        const a = u * Math.PI * 1.9 + phase;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      const ribbonGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.013, 5, false);
      group.add(new THREE.Mesh(ribbonGeo, ribbonMat));
    }
  }

  // Orbiting faceted crystal motes replacing plain spheres
  const sporeMat = new THREE.MeshStandardMaterial({
    color: 0xc2fff8,
    emissive: new THREE.Color('#2ef7e2'),
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });
  const sporeGeo = new THREE.OctahedronGeometry(0.056, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mote = new THREE.Mesh(sporeGeo, sporeMat);
    mote.position.set(
      Math.cos(a) * 0.58,
      Math.sin(i * 1.3) * 0.16,
      Math.sin(a) * 0.58,
    );
    mote.rotation.set(i * 0.6, a, i * 0.4);
    group.add(mote);
  }

  const light = new THREE.PointLight('#26e8d4', 1.9, 13, 1.45);
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return group;
}

export interface MildredOralArmChain {
  root: THREE.Group;
  mid: THREE.Group;
  tip: THREE.Group;
}

export interface MildredRig {
  group: THREE.Group;
  bell: THREE.Mesh;
  bellLobes: THREE.Mesh[];
  jawPivot: THREE.Group;
  upperLip: THREE.Mesh;
  tentacles: THREE.Mesh[];
  oralArms: THREE.Group[];
  oralArmChains: MildredOralArmChain[];
  eyes: ExpressiveEyePair;
}

/**
 * Multi-layered Grandma Jellyfish Mildred with translucent bell, 8 scalloped pulsing rim lobes,
 * radial bioluminescent canals, granny spectacles, smiling mouth, eyebrowed eyes, and 3-joint frilled oral arms.
 */
export function createMildredRig(
  isSoftwareGl = false,
  lowQuality = false,
  extraPointLights = true,
): MildredRig {
  const group = new THREE.Group();
  const skipTransmission = isSoftwareGl || lowQuality;

  const bellMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x957ae8,
        emissive: new THREE.Color('#7f5de0'),
        emissiveIntensity: 0.48,
        roughness: 0.24,
        metalness: 0.0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x957ae8,
        emissive: new THREE.Color('#7f5de0'),
        emissiveIntensity: 0.48,
        roughness: 0.13,
        metalness: 0.0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        clearcoat: 0.9,
        clearcoatRoughness: 0.09,
        iridescence: 0.65,
        iridescenceIOR: 1.34,
        transmission: skipTransmission ? 0 : 0.78,
        ior: 1.38,
        thickness: 1.4,
        side: THREE.DoubleSide,
      });

  bellMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float rimFresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
      totalEmissiveRadiance *= (0.18 + 0.95 * rimFresnel);`,
    );
  };
  bellMat.customProgramCacheKey = () =>
    `mildred-fresnel-bell-${isSoftwareGl ? 'sw' : 'hw'}`;

  const bellGeo = new THREE.SphereGeometry(
    1.25,
    24,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.58,
  );
  const bell = new THREE.Mesh(bellGeo, bellMat);
  group.add(bell);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xe6b8ff,
    emissive: new THREE.Color('#c76bff'),
    emissiveIntensity: 0.9,
    roughness: 0.35,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), coreMat);
  nucleus.position.y = 0.28;
  group.add(nucleus);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a6ff,
    emissive: new THREE.Color('#cf75ff'),
    emissiveIntensity: 1.35,
    roughness: 0.3,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.06, 10, 28),
    rimMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.22;
  group.add(rim);

  // 8 scalloped bell-rim lobes + radial luminescent canals
  const bellLobes: THREE.Mesh[] = [];
  const lobeGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const canalGeo = new THREE.CapsuleGeometry(0.025, 0.95, 3, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lobe = new THREE.Mesh(lobeGeo, rimMat);
    lobe.scale.set(1.15, 0.52, 0.85);
    lobe.position.set(Math.cos(a) * 1.15, -0.25, Math.sin(a) * 1.15);
    lobe.rotation.y = -a;
    group.add(lobe);
    bellLobes.push(lobe);

    if (i % 2 === 0) {
      const canal = new THREE.Mesh(canalGeo, rimMat);
      canal.position.set(Math.cos(a) * 0.56, 0.46, Math.sin(a) * 0.56);
      canal.rotation.z = Math.cos(a) * 0.85;
      canal.rotation.x = Math.sin(a) * -0.85;
      group.add(canal);
    }
  }

  // Cute granny spectacles + expressive eyebrowed eyes + warm grandmother smile lips
  const specMat = new THREE.MeshStandardMaterial({
    color: 0xd9b968,
    metalness: 0.8,
    roughness: 0.28,
  });
  const specFrameGeo = new THREE.TorusGeometry(0.18, 0.03, 8, 18);
  const specTempleGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.28, 5);
  for (let s = 0; s < 2; s++) {
    const x = s === 0 ? -0.3 : 0.3;
    const frame = new THREE.Mesh(specFrameGeo, specMat);
    frame.position.set(x, 0.22, 1.15);
    group.add(frame);

    const temple = new THREE.Mesh(specTempleGeo, specMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(x + Math.sign(x) * 0.17, 0.23, 1.03);
    group.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), specMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.24, 1.17);
  group.add(bridge);

  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 6), rimMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.02, 1.06);
  group.add(upperLip);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.04, 1.02);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 6), rimMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.02, 0.04);
  jawPivot.add(lowerLip);
  group.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.115,
    offsetX: 0.3,
    offsetY: 0.22,
    offsetZ: 1.0,
    irisColorHex: '#f5b8ff',
    irisEmissiveHex: '#a854eb',
    eyelidColorHex: '#7f5de0',
    eyebrowColorHex: '#e6b8ff',
    lowQuality,
  });
  group.add(eyes.left.socket, eyes.right.socket);

  // 4 multi-segment frilled oral arms (3 joints each) + 5 waving translucent tentacles
  const oralArms: THREE.Group[] = [];
  const oralArmChains: MildredOralArmChain[] = [];
  const armSeg1Geo = new THREE.CylinderGeometry(0.075, 0.058, 0.56, 6);
  const armSeg2Geo = new THREE.CylinderGeometry(0.055, 0.04, 0.52, 6);
  const armSeg3Geo = new THREE.ConeGeometry(0.065, 0.5, 6);
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    root.position.set(Math.cos(angle) * 0.28, -0.05, Math.sin(angle) * 0.28);

    const seg1 = new THREE.Mesh(armSeg1Geo, coreMat);
    seg1.position.y = -0.28;
    root.add(seg1);

    const mid = new THREE.Group();
    mid.position.y = -0.54;
    const seg2 = new THREE.Mesh(armSeg2Geo, coreMat);
    seg2.position.y = -0.26;
    mid.add(seg2);

    const tip = new THREE.Group();
    tip.position.y = -0.5;
    const seg3 = new THREE.Mesh(armSeg3Geo, rimMat);
    seg3.rotation.x = Math.PI;
    seg3.scale.set(0.55, 1, 1.45);
    seg3.position.y = -0.24;
    tip.add(seg3);

    mid.add(tip);
    root.add(mid);
    group.add(root);
    oralArms.push(root);
    oralArmChains.push({ root, mid, tip });
  }

  const tentacles: THREE.Mesh[] = [];
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0x9b6be0,
    emissive: new THREE.Color('#7b3dc9'),
    emissiveIntensity: 0.55,
    roughness: 0.45,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const tentCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12, -0.7, 0.08),
    new THREE.Vector3(-0.1, -1.45, -0.06),
    new THREE.Vector3(0.08, -2.2, 0.05),
  ]);
  const sharedTentGeo = new THREE.TubeGeometry(tentCurve, 14, 0.055, 6, false);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const tMesh = new THREE.Mesh(sharedTentGeo, tentMat);
    tMesh.position.set(Math.cos(angle) * 0.55, -0.15, Math.sin(angle) * 0.55);
    group.add(tMesh);
    tentacles.push(tMesh);
  }

  const light = new THREE.PointLight('#a86eff', 1.1, 11, 1.5);
  light.position.y = 0.2;
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return {
    group,
    bell,
    bellLobes,
    jawPivot,
    upperLip,
    tentacles,
    oralArms,
    oralArmChains,
    eyes,
  };
}

export interface SquidTentacleArm {
  base: THREE.Group;
  mid: THREE.Group;
  tip: THREE.Group;
}

export interface SquidRig {
  group: THREE.Group;
  siphonMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshPhysicalMaterial;
  tentacles: THREE.Group;
  tentacleArms: SquidTentacleArm[];
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  eyes: ExpressiveEyePair;
  warnLight: THREE.PointLight;
}

/**
 * Articulated Rocket Squid predator with torpedo mantle, lateral stabilizer fins,
 * bioluminescent telegraph bands, slit-pupil hunter eyes, and 6 3-segment grabbing arms.
 */
export function createSquidRig(octoTex?: PBRSurfaceTextures): SquidRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b2032,
    map: octoTex?.map ?? null,
    normalMap: octoTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: octoTex?.roughnessMap ?? null,
    roughness: 0.26,
    metalness: 0.14,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    iridescence: 0.34,
    emissive: new THREE.Color('#2b0912'),
    emissiveIntensity: 0.45,
  });
  applySubsurfaceFresnelSkin(bodyMat, '#ff4830', 0.44);

  // Sculpted torpedo mantle along +Z with pronounced muscular collar ridge
  const mantlePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.62),
    new THREE.Vector2(0.28, -1.2),
    new THREE.Vector2(0.48, -0.78),
    new THREE.Vector2(0.58, -0.1),
    new THREE.Vector2(0.52, 0.45),
    new THREE.Vector2(0.38, 0.85),
    new THREE.Vector2(0.32, 1.05),
  ];
  const mantleGeo = new THREE.LatheGeometry(mantlePoints, 24);
  mantleGeo.rotateX(Math.PI / 2);
  const mantle = new THREE.Mesh(mantleGeo, bodyMat);
  mantle.castShadow = true;
  group.add(mantle);

  // Sculpted swept arrow-mantle wing fins near tail apex (-Z)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.38);
  wingShape.quadraticCurveTo(0.42, 0.18, 0.68, -0.26);
  wingShape.quadraticCurveTo(0.36, -0.34, 0, -0.42);
  wingShape.closePath();
  const arrowFinGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  arrowFinGeo.rotateX(Math.PI / 2);
  const leftFin = new THREE.Mesh(arrowFinGeo, bodyMat);
  leftFin.position.set(-0.18, 0, -1.16);
  leftFin.scale.x = -1;
  leftFin.rotation.y = 0.14;
  group.add(leftFin);

  const rightFin = new THREE.Mesh(arrowFinGeo, bodyMat);
  rightFin.position.set(0.18, 0, -1.16);
  rightFin.rotation.y = -0.14;
  group.add(rightFin);

  // Pulsing chromatophore telegraph rings + dorsal bio-stripe + slit-pupil hunter eyes
  const siphonMat = new THREE.MeshStandardMaterial({
    color: 0xff6f4a,
    emissive: new THREE.Color('#ff4824'),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.49, 0.068, 10, 24),
    siphonMat,
  );
  ring.position.set(0, 0, 0.38);
  group.add(ring);

  const midRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.036, 8, 24),
    siphonMat,
  );
  midRing.position.set(0, 0, -0.15);
  group.add(midRing);

  const dorsalBioCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.39, 0.72),
    new THREE.Vector3(0, 0.59, 0.0),
    new THREE.Vector3(0, 0.44, -0.82),
    new THREE.Vector3(0, 0.08, -1.45),
  ]);
  const dorsalBioCrest = new THREE.Mesh(
    new THREE.TubeGeometry(dorsalBioCurve, 12, 0.026, 6, false),
    siphonMat,
  );
  group.add(dorsalBioCrest);

  const eyes = createExpressiveEyePair({
    radius: 0.135,
    offsetX: 0.34,
    offsetY: 0.13,
    offsetZ: 0.84,
    irisColorHex: '#ff6e3a',
    irisEmissiveHex: '#ff3010',
    eyelidColorHex: '#521725',
    slitPupil: true,
  });
  group.add(eyes.left.socket, eyes.right.socket);

  // Chitinous predator beak recessed cleanly inside the mouth collar
  const beakMat = new THREE.MeshStandardMaterial({
    color: 0x1e090f,
    roughness: 0.18,
    metalness: 0.25,
  });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.15, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0, 1.03);
  group.add(beak);

  // 6 multi-jointed hunting arms forward (+Z)
  const tentacles = new THREE.Group();
  tentacles.position.set(0, 0, 0.98);

  const tentacleArms: SquidTentacleArm[] = [];
  const baseGeo = new THREE.CylinderGeometry(0.068, 0.088, 0.48, 7);
  baseGeo.rotateX(Math.PI / 2);
  const midGeo = new THREE.CylinderGeometry(0.048, 0.066, 0.46, 7);
  midGeo.rotateX(Math.PI / 2);
  const tipGeo = new THREE.ConeGeometry(0.056, 0.54, 6);
  tipGeo.rotateX(Math.PI / 2);
  const suckerGlowGeo = new THREE.SphereGeometry(0.042, 6, 6);
  const clubTipGeo = new THREE.OctahedronGeometry(0.048, 0);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const base = new THREE.Group();
    base.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0);
    base.rotation.z = a;

    const seg1 = new THREE.Mesh(baseGeo, bodyMat);
    seg1.position.z = 0.24;
    base.add(seg1);
    const suckerBase = new THREE.Mesh(suckerGlowGeo, siphonMat);
    suckerBase.position.set(0, -0.068, 0.28);
    base.add(suckerBase);

    const mid = new THREE.Group();
    mid.position.z = 0.46;
    const seg2 = new THREE.Mesh(midGeo, bodyMat);
    seg2.position.z = 0.22;
    mid.add(seg2);
    const suckerMid = new THREE.Mesh(suckerGlowGeo, siphonMat);
    suckerMid.position.set(0, -0.052, 0.24);
    mid.add(suckerMid);

    const tip = new THREE.Group();
    tip.position.z = 0.44;
    const seg3 = new THREE.Mesh(tipGeo, bodyMat);
    seg3.position.z = 0.24;
    tip.add(seg3);
    const suckerGlow = new THREE.Mesh(clubTipGeo, siphonMat);
    suckerGlow.position.z = 0.44;
    tip.add(suckerGlow);

    mid.add(tip);
    base.add(mid);
    tentacles.add(base);
    tentacleArms.push({ base, mid, tip });
  }
  group.add(tentacles);

  const warnLight = new THREE.PointLight('#ff5430', 1.4, 12, 1.5);
  warnLight.position.set(0, 0.2, 0.6);
  group.add(warnLight);

  return { group, siphonMat, bodyMat, tentacles, tentacleArms, leftFin, rightFin, eyes, warnLight };
}

export function createShrimpFlockRig(): THREE.Group {
  const group = new THREE.Group();
  const shrimpMat = new THREE.MeshPhysicalMaterial({
    color: 0xff9d76,
    emissive: new THREE.Color('#ff5e3a'),
    emissiveIntensity: 0.85,
    roughness: 0.3,
    clearcoat: 0.65,
  });
  applySubsurfaceFresnelSkin(shrimpMat, '#ff986e', 0.38);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x091015, roughness: 0.1 });
  const antMat = new THREE.MeshStandardMaterial({
    color: 0xffc6ad,
    emissive: new THREE.Color('#ff7a52'),
    emissiveIntensity: 0.5,
  });
  const shrimpItems: Array<{
    root: THREE.Group;
    abdomenPivot: THREE.Group;
    tailPivot: THREE.Group;
    antennae: THREE.Group;
    swimmerets: THREE.Mesh[];
  }> = [];
  // Sculpted shrimp cephalothorax Lathe carapace, rostrum, abdomen plate & 3-blade tail fan (shared geometries)
  const cephaPts = [
    new THREE.Vector2(0.012, 0.19),
    new THREE.Vector2(0.052, 0.14),
    new THREE.Vector2(0.078, 0.06),
    new THREE.Vector2(0.074, -0.04),
    new THREE.Vector2(0.056, -0.12),
  ];
  const seg1Geo = new THREE.LatheGeometry(cephaPts, 10);
  seg1Geo.rotateX(Math.PI / 2);
  const rostrumGeo = new THREE.ConeGeometry(0.018, 0.11, 5);
  const stalkGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.04, 5);
  const eyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const antGeo = new THREE.CylinderGeometry(0.007, 0.014, 0.38, 5);
  const legGeo = new THREE.CylinderGeometry(0.007, 0.01, 0.09, 4);
  const seg2Geo = new THREE.CapsuleGeometry(0.054, 0.13, 4, 6);
  const ringGeo = new THREE.TorusGeometry(0.052, 0.01, 5, 10);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.quadraticCurveTo(0.055, -0.08, 0.042, -0.18);
  tailShape.quadraticCurveTo(0, -0.2, -0.042, -0.18);
  tailShape.quadraticCurveTo(-0.055, -0.08, 0, 0);
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  tailGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 6; i++) {
    const shrimp = new THREE.Group();
    const angle = (i / 6) * Math.PI * 2;
    shrimp.position.set(
      Math.cos(angle) * 0.95,
      Math.sin(i * 1.7) * 0.35,
      Math.sin(angle) * 0.95,
    );
    shrimp.rotation.y = -angle;

    const seg1 = new THREE.Mesh(seg1Geo, shrimpMat);
    seg1.scale.set(0.92, 1.06, 1.0);
    seg1.position.z = 0.05;
    shrimp.add(seg1);

    const rostrum = new THREE.Mesh(rostrumGeo, antMat);
    rostrum.rotation.x = Math.PI / 2 - 0.18;
    rostrum.position.set(0, 0.036, 0.24);
    shrimp.add(rostrum);

    // Stalked eyes & sweeping twin antennae
    for (const ex of [-0.045, 0.045]) {
      const stalk = new THREE.Mesh(stalkGeo, antMat);
      stalk.position.set(ex, 0.045, 0.15);
      stalk.rotation.x = 0.4;
      shrimp.add(stalk);

      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.058, 0.175);
      shrimp.add(eye);
    }

    const antennae = new THREE.Group();
    antennae.position.set(0, 0.02, 0.16);
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(antGeo, antMat);
      ant.rotation.x = Math.PI / 2 - 0.25;
      ant.rotation.z = side * -0.45;
      ant.position.set(side * 0.09, 0.04, 0.16);
      antennae.add(ant);
    }
    shrimp.add(antennae);

    // Fluttering swimmeret pleopod legs under torso
    const swimmerets: THREE.Mesh[] = [];
    for (let l = 0; l < 3; l++) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, antMat);
        leg.position.set(side * 0.042, -0.065, 0.06 - l * 0.065);
        leg.rotation.z = side * 0.35;
        shrimp.add(leg);
        swimmerets.push(leg);
      }
    }

    // 2nd joint: articulated abdomen with chitin armor rings -> 3-blade fanned tail
    const abdomenPivot = new THREE.Group();
    abdomenPivot.position.z = -0.06;
    const seg2 = new THREE.Mesh(seg2Geo, shrimpMat);
    seg2.rotation.x = Math.PI / 2 + 0.22;
    seg2.position.set(0, -0.02, -0.08);
    abdomenPivot.add(seg2);

    const ring1 = new THREE.Mesh(ringGeo, antMat);
    ring1.position.set(0, -0.01, -0.04);
    abdomenPivot.add(ring1);
    const ring2 = new THREE.Mesh(ringGeo, antMat);
    ring2.scale.setScalar(0.84);
    ring2.position.set(0, -0.025, -0.1);
    abdomenPivot.add(ring2);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.03, -0.15);
    for (let b = -1; b <= 1; b++) {
      const blade = new THREE.Mesh(tailGeo, b === 0 ? antMat : shrimpMat);
      blade.rotation.y = b * 0.44;
      blade.scale.set(b === 0 ? 0.78 : 0.92, 1, 1);
      tailPivot.add(blade);
    }
    abdomenPivot.add(tailPivot);
    shrimp.add(abdomenPivot);

    group.add(shrimp);
    shrimpItems.push({ root: shrimp, abdomenPivot, tailPivot, antennae, swimmerets });
  }
  group.userData.shrimpItems = shrimpItems;

  return group;
}

export function createCoralShelterRig(
  coralTextures?: {
    map?: THREE.Texture;
    bumpMap?: THREE.Texture;
  },
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x2e1e30,
    map: coralTextures?.map ?? null,
    bumpMap: coralTextures?.bumpMap ?? null,
    bumpScale: 0.55,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const branchMat = new THREE.MeshStandardMaterial({
    color: 0x572f42,
    map: coralTextures?.map ?? null,
    bumpMap: coralTextures?.bumpMap ?? null,
    bumpScale: 0.58,
    roughness: 0.85,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });

  // Terraced reef pedestal base seated flush on floor + coral polyp cluster
  const basePts = [
    new THREE.Vector2(2.85, -1.25),
    new THREE.Vector2(2.65, -0.78),
    new THREE.Vector2(2.38, -0.58),
    new THREE.Vector2(2.22, -0.35),
    new THREE.Vector2(0.01, -0.35),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 14), baseMat);
  freezeStaticObject(base);
  group.add(base);

  const polypGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.34, 6);
  const polypMat = new THREE.MeshStandardMaterial({
    color: 0xff8ea6,
    emissive: new THREE.Color('#6b2844'),
    emissiveIntensity: 0.45,
    roughness: 0.52,
  });

  // 7 curved staghorn shelter ribs forming a hollow protective sanctuary dome (shared geometry)
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.3, -0.5, 0),
    new THREE.Vector3(2.5, 1.3, 0),
    new THREE.Vector3(1.15, 2.7, 0),
  ]);
  const sharedRibGeo = new THREE.TubeGeometry(ribCurve, 12, 0.24, 8, false);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rib = new THREE.Mesh(sharedRibGeo, branchMat);
    rib.rotation.y = -a;
    rib.castShadow = true;
    rib.receiveShadow = true;
    freezeStaticObject(rib);
    group.add(rib);

    const polyp = new THREE.Mesh(polypGeo, polypMat);
    polyp.position.set(Math.cos(a + 0.28) * 2.48, -0.32, Math.sin(a + 0.28) * 2.48);
    polyp.rotation.z = -Math.cos(a + 0.28) * 0.25;
    polyp.rotation.x = Math.sin(a + 0.28) * 0.25;
    freezeStaticObject(polyp);
    group.add(polyp);
  }

  // Subtle interior refuge warmth (non-blooming)
  const safeGlow = new THREE.PointLight('#9e4e6e', 0.45, 7, 1.8);
  safeGlow.position.set(0, 0.6, 0);
  safeGlow.visible = extraPointLights;
  safeGlow.userData.isSecondaryLight = true;
  group.add(safeGlow);

  return group;
}

export function createPearlPickupRig(
  nacreTex?: SandTextures,
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const shellMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x7a8a99,
        map: nacreTex?.map ?? null,
        normalMap: nacreTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.45,
        metalness: 0.14,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x7a8a99,
        map: nacreTex?.map ?? null,
        normalMap: nacreTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.42,
        metalness: 0.14,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        iridescence: 0.72,
        iridescenceIOR: 1.36,
      });
  const innerMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xcfe2eb,
        roughness: 0.3,
        metalness: 0.08,
        emissive: new THREE.Color('#274754'),
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xcfe2eb,
        roughness: 0.26,
        metalness: 0.08,
        clearcoat: 0.65,
        iridescence: 0.85,
        emissive: new THREE.Color('#274754'),
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      });

  // Sculpted radial scalloped fluting on clam shells
  const fluteShellGeo = (geo: THREE.SphereGeometry) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vx, vz);
      const rFactor = 1 + 0.055 * Math.cos(ang * 10);
      pos.setXYZ(i, vx * rFactor, vy * (1 + 0.03 * Math.cos(ang * 10)), vz * rFactor);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const lowerShellGeo = fluteShellGeo(
    new THREE.SphereGeometry(0.68, lowQuality ? 12 : 20, lowQuality ? 8 : 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
  );
  const lowerShell = new THREE.Mesh(lowerShellGeo, shellMat);
  lowerShell.scale.set(1.24, 0.52, 1.02);
  lowerShell.position.y = -0.24;
  lowerShell.castShadow = !lowQuality;
  lowerShell.receiveShadow = !lowQuality;
  freezeStaticObject(lowerShell);
  group.add(lowerShell);

  const lowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.045, lowQuality ? 6 : 8, lowQuality ? 14 : 20),
    innerMat,
  );
  lowerLip.rotation.x = Math.PI / 2;
  lowerLip.scale.set(1.22, 1.0, 1.0);
  lowerLip.position.y = -0.23;
  freezeStaticObject(lowerLip);
  group.add(lowerLip);

  const upperShellGeo = fluteShellGeo(
    new THREE.SphereGeometry(0.68, lowQuality ? 12 : 20, lowQuality ? 8 : 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
  );
  const upperShell = new THREE.Mesh(upperShellGeo, shellMat);
  upperShell.scale.set(1.24, 0.52, 1.02);
  upperShell.position.set(0, -0.18, -0.22);
  upperShell.rotation.x = -0.88;
  upperShell.castShadow = !lowQuality;
  freezeStaticObject(upperShell);
  group.add(upperShell);

  // Scalloped hinge pin & nacre jewel cradle ring inside the clam
  const hingeMat = new THREE.MeshStandardMaterial({
    color: 0x998055,
    roughness: 0.48,
    metalness: 0.65,
  });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10), hingeMat);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, -0.22, -0.62);
  freezeStaticObject(hinge);
  group.add(hinge);

  const pearlSeat = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.028, 6, 14),
    hingeMat,
  );
  pearlSeat.rotation.x = Math.PI / 2;
  pearlSeat.position.y = -0.16;
  freezeStaticObject(pearlSeat);
  group.add(pearlSeat);

  const pearlMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xfff8e7,
        emissive: new THREE.Color('#f7df9c'),
        emissiveIntensity: 1.38,
        roughness: 0.14,
        metalness: 0.08,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xfff8e7,
        emissive: new THREE.Color('#f7df9c'),
        emissiveIntensity: 1.38,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 1.0,
        iridescenceIOR: 1.42,
      });
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.32, lowQuality ? 14 : 22, lowQuality ? 12 : 22), pearlMat);
  pearl.position.y = 0.07;
  pearl.castShadow = !lowQuality;
  freezeStaticObject(pearl);
  group.add(pearl);

  const pLight = new THREE.PointLight('#ffe8a6', 1.25, 8, 1.55);
  pLight.position.y = 0.38;
  pLight.visible = extraPointLights;
  pLight.userData.isSecondaryLight = true;
  group.add(pLight);

  return group;
}

/**
 * Translucent volumetric sunlight cones ("God Rays") filtering down from surface.
 */
export function createGodRayBeams(): THREE.Group {
  const group = new THREE.Group();

  const beamMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#6ee2ff') },
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormal, viewDir)), 1.75);
        float verticalFade = smoothstep(0.0, 0.32, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float streaks = 0.68 + 0.32 * sin(uTime * 0.85 + vUv.x * 16.0) * cos(uTime * 0.48 + vUv.x * 9.0 + vUv.y * 2.5);
        float alpha = fresnel * verticalFade * streaks * 0.135 * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beamConfigs = [
    { x: -5.5, y: 8.5, z: -2, rTop: 1.4, rBot: 6.4, h: 27, rx: 0.15, rz: -0.11 },
    { x: 5.5, y: 9.2, z: -14, rTop: 1.9, rBot: 7.4, h: 29, rx: 0.12, rz: 0.09 },
    { x: -3.2, y: 8.2, z: -30, rTop: 1.7, rBot: 6.8, h: 27, rx: 0.11, rz: -0.13 },
    { x: 6.2, y: 8.8, z: -46, rTop: 1.8, rBot: 7.2, h: 28, rx: 0.14, rz: 0.08 },
    { x: -4.8, y: 7.6, z: -62, rTop: 2.0, rBot: 7.8, h: 28, rx: 0.13, rz: -0.09 },
    { x: 2.0, y: 7.2, z: -78, rTop: 2.3, rBot: 8.5, h: 29, rx: 0.15, rz: 0.05 },
  ];

  for (let i = 0; i < beamConfigs.length; i++) {
    const cfg = beamConfigs[i];
    const geo = new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 22, 1, true);
    const mesh = new THREE.Mesh(geo, beamMat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.rotation.set(cfg.rx, 0, cfg.rz);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }
  group.userData.beamMaterial = beamMat;
  group.matrixAutoUpdate = false;
  group.updateMatrix();

  return group;
}

// --- Chapter 2: «Поющий кит» (Sunken Liner & Twilight Reef) 3D Rigs ---

export interface BorisTentacleChain {
  base: THREE.Group;
  mid: THREE.Group;
  tip: THREE.Group;
  fingerL?: THREE.Mesh;
  fingerR?: THREE.Mesh;
}

export interface BorisRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  upperLip: THREE.Mesh;
  jawPivot: THREE.Group;
  eyes: ExpressiveEyePair;
  tentacles: THREE.Mesh[];
  tentacleChains: BorisTentacleChain[];
  wrenchProp: THREE.Group;
  lanternLight: THREE.PointLight;
}

export function createBorisRig(
  lowQuality = false,
  extraPointLights = true,
  octoTex?: PBRSurfaceTextures,
): BorisRig {
  const group = new THREE.Group();

  const skinMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x6b2f45,
        map: octoTex?.map ?? null,
        normalMap: octoTex?.normalMap ?? null,
        roughnessMap: octoTex?.roughnessMap ?? null,
        roughness: 0.44,
        metalness: 0.06,
        emissive: new THREE.Color('#210a15'),
        emissiveIntensity: 0.35,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x6b2f45,
        map: octoTex?.map ?? null,
        normalMap: octoTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: octoTex?.roughnessMap ?? null,
        roughness: 0.34,
        metalness: 0.06,
        clearcoat: 0.8,
        clearcoatRoughness: 0.15,
        iridescence: 0.35,
        iridescenceIOR: 1.34,
        emissive: new THREE.Color('#210a15'),
        emissiveIntensity: 0.35,
      });
  applySubsurfaceFresnelSkin(skinMat, '#e87fa8', 0.38);

  const suckerMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xf4a8c4,
        emissive: new THREE.Color('#8c3255'),
        emissiveIntensity: 0.42,
        roughness: 0.28,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf4a8c4,
        emissive: new THREE.Color('#8c3255'),
        emissiveIntensity: 0.42,
        roughness: 0.22,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
      });

  // Expressive tilting Octopus Mantle (sculpted bulbous Lathe dome + lateral flaps + brass brow band)
  const headGroup = new THREE.Group();
  const mantleProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.56, 0.05),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(0.92, 0.72),
    new THREE.Vector2(0.86, 1.24),
    new THREE.Vector2(0.58, 1.68),
    new THREE.Vector2(0.02, 1.88),
  ];
  const headGeo = new THREE.LatheGeometry(mantleProfile, lowQuality ? 16 : 24);
  headGeo.scale(0.92, 1.0, 0.96);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = !lowQuality;
  headGroup.add(head);

  // Lateral octopus ear-flaps & mechanic brass goggles-strap + amber loupe lens
  const flapShape = new THREE.Shape();
  flapShape.moveTo(0, 0.14);
  flapShape.quadraticCurveTo(0.28, 0.22, 0.34, 0.02);
  flapShape.quadraticCurveTo(0.22, -0.14, 0, -0.1);
  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const flap = new THREE.Mesh(flapGeo, skinMat);
    flap.position.set(side * 0.72, 1.12, -0.08);
    flap.scale.x = side;
    flap.rotation.y = side * -0.35;
    headGroup.add(flap);
  }

  const wrenchBrass = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.3,
    metalness: 0.82,
    emissive: new THREE.Color('#5c3e12'),
    emissiveIntensity: 0.3,
  });
  const headStrap = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.032, 6, 24), wrenchBrass);
  headStrap.rotation.x = Math.PI / 2 - 0.18;
  headStrap.position.set(0, 0.88, -0.02);
  headGroup.add(headStrap);

  const loupeRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 6, 14), wrenchBrass);
  loupeRim.position.set(0.32, 0.88, 0.78);
  loupeRim.rotation.y = 0.32;
  headGroup.add(loupeRim);

  // Subtle chromatophore mantle spots
  const mantleSpotGeo = new THREE.SphereGeometry(0.11, 7, 7);
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const spot = new THREE.Mesh(mantleSpotGeo, suckerMat);
    spot.scale.set(1.0, 0.45, 1.0);
    spot.position.set(Math.cos(a) * 0.62, 1.24 + (s % 2) * 0.14, Math.sin(a) * 0.56);
    headGroup.add(spot);
  }

  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), suckerMat);
  upperLip.scale.set(1.25, 0.42, 0.85);
  upperLip.position.set(0, 0.29, 0.84);
  headGroup.add(upperLip);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.22, 0.78);
  const siphon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.24, 10), skinMat);
  siphon.rotation.x = Math.PI / 2.2;
  siphon.position.set(0, -0.03, 0.12);
  jawPivot.add(siphon);
  headGroup.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.185,
    offsetX: 0.42,
    offsetY: 0.48,
    offsetZ: 0.76,
    irisColorHex: '#ffd670',
    irisEmissiveHex: '#e69b22',
    eyelidColorHex: '#592337',
    eyebrowColorHex: '#f4a8c4',
    lowQuality,
  });
  headGroup.add(eyes.left.socket, eyes.right.socket);
  group.add(headGroup);

  // 8 articulated 3-segment curling tentacles with dual suction rows & opposable tip-fingers
  const tentacles: THREE.Mesh[] = [];
  const tentacleChains: BorisTentacleChain[] = [];
  const seg1Geo = new THREE.CylinderGeometry(0.13, 0.18, 0.78, 8);
  seg1Geo.rotateX(Math.PI / 2);
  const seg2Geo = new THREE.CylinderGeometry(0.09, 0.13, 0.72, 8);
  seg2Geo.rotateX(Math.PI / 2);
  const seg3Geo = new THREE.ConeGeometry(0.088, 0.72, 7);
  seg3Geo.rotateX(Math.PI / 2);
  const suckerGeo = new THREE.SphereGeometry(0.048, 6, 6);
  const fingerGeo = new THREE.CapsuleGeometry(0.022, 0.13, 3, 5);
  fingerGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const base = new THREE.Group();
    base.position.set(Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48);
    base.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));

    const m1 = new THREE.Mesh(seg1Geo, skinMat);
    m1.position.set(0, -0.16, 0.36);
    m1.rotation.x = 0.35;
    m1.castShadow = !lowQuality;
    base.add(m1);
    tentacles.push(m1);

    const mid = new THREE.Group();
    mid.position.set(0, -0.28, 0.7);
    const m2 = new THREE.Mesh(seg2Geo, skinMat);
    m2.position.set(0, 0.02, 0.34);
    mid.add(m2);
    for (let k = 0; k < 2; k++) {
      const sx = k === 0 ? -0.04 : 0.04;
      const s1 = new THREE.Mesh(suckerGeo, suckerMat);
      s1.position.set(sx, -0.09, 0.28);
      mid.add(s1);
      const s1b = new THREE.Mesh(suckerGeo, suckerMat);
      s1b.position.set(sx, -0.08, 0.48);
      mid.add(s1b);
    }

    const tip = new THREE.Group();
    tip.position.set(0, 0.04, 0.68);
    const m3 = new THREE.Mesh(seg3Geo, skinMat);
    m3.position.set(0, 0.08, 0.34);
    m3.rotation.x = -0.24;
    tip.add(m3);
    const s2 = new THREE.Mesh(suckerGeo, suckerMat);
    s2.position.set(0, 0.03, 0.38);
    tip.add(s2);

    // Delicate opposable tip-fingers on Boris's primary front arms for tool manipulation
    let fingerL: THREE.Mesh | undefined;
    let fingerR: THREE.Mesh | undefined;
    if (i < 3) {
      fingerL = new THREE.Mesh(fingerGeo, skinMat);
      fingerL.position.set(-0.045, 0.14, 0.64);
      fingerL.rotation.y = 0.25;
      tip.add(fingerL);

      fingerR = new THREE.Mesh(fingerGeo, skinMat);
      fingerR.position.set(0.045, 0.14, 0.64);
      fingerR.rotation.y = -0.25;
      tip.add(fingerR);
    }

    mid.add(tip);
    base.add(mid);
    group.add(base);
    tentacleChains.push({ base, mid, tip, fingerL, fingerR });
  }

  // Boris's signature chamfered deep-sea mechanic brass spanner/wrench cradled in tentacle[0].tip
  const wrenchProp = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.44, 6), wrenchBrass);
  handle.rotation.x = Math.PI / 2;
  handle.scale.set(1.25, 1, 0.75);
  wrenchProp.add(handle);
  const gripCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 8), suckerMat);
  gripCollar.rotation.x = Math.PI / 2;
  gripCollar.position.z = -0.1;
  wrenchProp.add(gripCollar);
  const headRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.026, 6, 14, Math.PI * 1.48),
    wrenchBrass,
  );
  headRing.rotation.x = Math.PI / 2;
  headRing.rotation.z = 0.62;
  headRing.position.z = 0.26;
  wrenchProp.add(headRing);
  const tailRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.02, 6, 12, Math.PI * 1.4),
    wrenchBrass,
  );
  tailRing.rotation.x = Math.PI / 2;
  tailRing.rotation.z = -2.2;
  tailRing.position.z = -0.24;
  wrenchProp.add(tailRing);
  wrenchProp.position.set(0, 0.15, 0.66);
  wrenchProp.rotation.x = -0.35;
  tentacleChains[0].tip.add(wrenchProp);

  const lanternLight = new THREE.PointLight('#ffbb66', 1.4, 10, 1.5);
  lanternLight.position.set(0, 0.7, 1.2);
  lanternLight.visible = extraPointLights;
  lanternLight.userData.isSecondaryLight = true;
  group.add(lanternLight);

  return {
    group,
    headGroup,
    upperLip,
    jawPivot,
    eyes,
    tentacles,
    tentacleChains,
    wrenchProp,
    lanternLight,
  };
}

export interface PafnutiyRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  upperLip: THREE.Mesh;
  jawPivot: THREE.Group;
  leftCheek: THREE.Mesh;
  rightCheek: THREE.Mesh;
  spines: THREE.Mesh[];
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  leftFinRays: THREE.Mesh[];
  rightFinRays: THREE.Mesh[];
  tailPivot: THREE.Group;
  eyes: ExpressiveEyePair;
  warnLight: THREE.PointLight;
}

export function createPafnutiyRig(
  lowQuality = false,
  extraPointLights = true,
  fishScaleTex?: PBRSurfaceTextures,
): PafnutiyRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const pafSkinMap = createSkinAlbedoTexture({
    presetId: 'pafnutiy_puffer',
    dorsalAccentHex: '#c8ab72',
    ventralHighlightHex: '#fff5d9',
    lateralBandHex: '#ffe399',
  });
  const bodyMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xb8964f,
        map: pafSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        roughness: 0.48,
        metalness: 0.05,
        emissive: new THREE.Color('#3b290c'),
        emissiveIntensity: 0.32,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xb8964f,
        map: pafSkinMap,
        normalMap: fishScaleTex?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.68, 0.68),
        roughnessMap: fishScaleTex?.roughnessMap ?? null,
        roughness: 0.38,
        metalness: 0.05,
        clearcoat: 0.68,
        clearcoatRoughness: 0.16,
        iridescence: 0.42,
        iridescenceIOR: 1.33,
        emissive: new THREE.Color('#3b290c'),
        emissiveIntensity: 0.32,
      });
  applySubsurfaceFresnelSkin(bodyMat, '#ffe08a', 0.36);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 16), bodyMat);
  body.castShadow = !lowQuality;
  bodyGroup.add(body);

  // Cute dorsal & side spines radiating around pufferfish with dark amber collar bases
  const spineMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xebd9a7,
        roughness: 0.48,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xebd9a7,
        roughness: 0.36,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
      });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x6b471e,
    roughness: 0.68,
  });
  const spineGeo = new THREE.ConeGeometry(0.082, 0.36, 7);
  const collarGeo = new THREE.TorusGeometry(0.068, 0.024, 5, 10);
  collarGeo.rotateX(Math.PI / 2);
  const upVec = new THREE.Vector3(0, 1, 0);
  const spines: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta),
    );
    const spine = new THREE.Mesh(spineGeo, spineMat);
    spine.position.copy(dir).multiplyScalar(0.84);
    spine.userData.baseDir = dir.clone();
    spine.quaternion.setFromUnitVectors(upVec, dir);
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = -0.14;
    spine.add(collar);
    bodyGroup.add(spine);
    spines.push(spine);
  }

  // Puffable cheeks + raised dorsal puffer crest + cute nostril buds
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf7c986,
    roughness: 0.42,
    emissive: new THREE.Color('#4d330c'),
    emissiveIntensity: 0.25,
  });
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), cheekMat);
  leftCheek.position.set(-0.46, -0.04, 0.58);
  bodyGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), cheekMat);
  rightCheek.position.set(0.46, -0.04, 0.58);
  bodyGroup.add(rightCheek);

  // Sculpted beveled dorsal fin crest & nostril bumps
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(-0.08, 0.24, -0.26, 0.28);
  dorsalShape.quadraticCurveTo(-0.34, 0.14, -0.28, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  dorsalGeo.rotateY(Math.PI / 2);

  // Sculpted beveled fan-shaped pectoral fins (oriented along +Y, wide along Z for rotation.z wingbeat)
  const finMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d692,
    roughness: 0.34,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0.9,
  });
  const dorsalCrest = new THREE.Mesh(dorsalGeo, finMat);
  dorsalCrest.position.set(0.018, 0.72, -0.26);
  bodyGroup.add(dorsalCrest);

  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, -0.06);
  pecShape.quadraticCurveTo(0.26, -0.2, 0.48, -0.14);
  pecShape.quadraticCurveTo(0.54, 0, 0.48, 0.14);
  pecShape.quadraticCurveTo(0.26, 0.2, 0, 0.06);
  pecShape.closePath();
  const pFinGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  pFinGeo.rotateZ(Math.PI / 2);
  pFinGeo.rotateY(Math.PI / 2);

  const rayGeo = new THREE.CapsuleGeometry(0.012, 0.34, 3, 5);
  const leftFin = new THREE.Mesh(pFinGeo, finMat);
  leftFin.position.set(-0.78, -0.05, 0.14);
  leftFin.rotation.z = 1.25;
  const leftFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(rayGeo, spineMat);
    ray.position.set(0, 0.14, (r - 1) * 0.08);
    leftFin.add(ray);
    leftFinRays.push(ray);
  }
  bodyGroup.add(leftFin);

  const rightFin = new THREE.Mesh(pFinGeo, finMat);
  rightFin.position.set(0.78, -0.05, 0.14);
  rightFin.rotation.z = -1.25;
  const rightFinRays: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ray = new THREE.Mesh(rayGeo, spineMat);
    ray.position.set(0, 0.14, (r - 1) * 0.08);
    rightFin.add(ray);
    rightFinRays.push(ray);
  }
  bodyGroup.add(rightFin);

  // Forked beveled caudal tail fin inside tailPivot
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.06);
  tailShape.quadraticCurveTo(-0.28, 0.26, -0.46, 0.3);
  tailShape.quadraticCurveTo(-0.34, 0, -0.46, -0.3);
  tailShape.quadraticCurveTo(-0.28, -0.26, 0, -0.06);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  tailGeo.rotateY(Math.PI / 2);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.82);
  const tailFan = new THREE.Mesh(tailGeo, finMat);
  tailFan.position.x = 0.018;
  tailPivot.add(tailFan);
  bodyGroup.add(tailPivot);

  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), spineMat);
  upperLip.scale.set(1.2, 0.45, 0.78);
  upperLip.position.set(0, -0.02, 0.86);
  bodyGroup.add(upperLip);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.08, 0.78);
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), spineMat);
  lowerLip.scale.set(1.2, 0.55, 0.8);
  lowerLip.position.set(0, -0.04, 0.08);
  jawPivot.add(lowerLip);
  bodyGroup.add(jawPivot);

  // Expressive wide surprised eyes with eyelids & eyebrows
  const eyes = createExpressiveEyePair({
    radius: 0.185,
    offsetX: 0.36,
    offsetY: 0.24,
    offsetZ: 0.72,
    irisColorHex: '#59f2e6',
    irisEmissiveHex: '#20a89e',
    eyelidColorHex: '#b8964f',
    eyebrowColorHex: '#f2d48f',
    lowQuality,
  });
  bodyGroup.add(eyes.left.socket, eyes.right.socket);

  const warnLight = new THREE.PointLight('#ffd27a', 1.1, 9, 1.5);
  warnLight.position.set(0, 0.3, 0.9);
  warnLight.visible = extraPointLights;
  warnLight.userData.isSecondaryLight = true;
  group.add(warnLight);

  return {
    group,
    bodyGroup,
    bodyMat,
    upperLip,
    jawPivot,
    leftCheek,
    rightCheek,
    spines,
    leftFin,
    rightFin,
    leftFinRays,
    rightFinRays,
    tailPivot,
    eyes,
    warnLight,
  };
}

export function createGlowingMugRig(lowQuality = false, extraPointLights = true): THREE.Group {
  const group = new THREE.Group();

  const brassMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xc2904a,
        roughness: 0.34,
        metalness: 0.74,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xc2904a,
        roughness: 0.28,
        metalness: 0.78,
        clearcoat: 0.28,
        clearcoatRoughness: 0.22,
      });
  const patinaBrassMat = new THREE.MeshStandardMaterial({
    color: 0x6c5938,
    roughness: 0.56,
    metalness: 0.52,
  });

  // Sculpted Lathe naval brass tankard wall + flared foot
  const mugPts = [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.35, -0.34),
    new THREE.Vector2(0.35, -0.26),
    new THREE.Vector2(0.29, -0.22),
    new THREE.Vector2(0.32, 0.04),
    new THREE.Vector2(0.34, 0.28),
    new THREE.Vector2(0.36, 0.32),
    new THREE.Vector2(0.31, 0.32),
    new THREE.Vector2(0.29, 0.2),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 20), brassMat);
  body.castShadow = !lowQuality;
  group.add(body);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.08, 20), patinaBrassMat);
  baseRing.position.y = -0.3;
  group.add(baseRing);

  const lipRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 24), brassMat);
  lipRim.rotation.x = Math.PI / 2;
  lipRim.position.y = 0.31;
  group.add(lipRim);

  // Embossed naval compass medallion on front wall
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 14), patinaBrassMat);
  emblemRing.position.set(0, 0.02, 0.32);
  group.add(emblemRing);
  const emblemStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), brassMat);
  emblemStar.scale.set(1, 1, 0.4);
  emblemStar.position.set(0, 0.02, 0.33);
  group.add(emblemStar);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.048, 10, 18, Math.PI),
    brassMat,
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.33, 0, 0);
  group.add(handle);

  // Handle rivet brackets (shared geometry)
  const bracketGeo = new THREE.BoxGeometry(0.1, 0.06, 0.08);
  const bracketYs = [-0.17, 0.17];
  for (let i = 0; i < bracketYs.length; i++) {
    const bracket = new THREE.Mesh(bracketGeo, patinaBrassMat);
    bracket.position.set(0.33, bracketYs[i], 0);
    group.add(bracket);
  }

  // Warm glowing lamp tea inside the mug
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: new THREE.Color('#ffb84d'),
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.28, 0.12, 20), glowMat);
  core.position.y = 0.27;
  group.add(core);

  const light = new THREE.PointLight('#ffbb55', 2.6, 12, 1.4);
  light.position.y = 0.5;
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return group;
}

export function createCargoCrateShelterRig(
  woodTex?: PBRSurfaceTextures,
  hullTex?: PBRSurfaceTextures,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xe0d2bf : 0x45382e,
    map: woodTex?.map ?? null,
    normalMap: woodTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: woodTex?.roughnessMap ?? null,
    roughness: 0.85,
    metalness: 0.04,
    envMapIntensity: 0.28,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0xd4dfe6 : 0x3b4852,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.64,
    metalness: 0.5,
    envMapIntensity: 0.42,
  });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd796,
    emissive: new THREE.Color('#ffaa44'),
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });

  // 4 corner steel posts with riveted base plates + wooden beams open for fish to swim inside
  const w = 4.6;
  const h = 3.4;
  const postGeo = new THREE.BoxGeometry(0.34, h, 0.34);
  const footGeo = new THREE.BoxGeometry(0.54, 0.16, 0.54);
  const capGeo = new THREE.BoxGeometry(0.44, 0.18, 0.44);
  const beamGeo = new THREE.BoxGeometry(w, 0.3, 0.28);
  const sideBeamGeo = new THREE.BoxGeometry(0.28, 0.3, w);

  const corners: Array<[number, number]> = [
    [-w / 2, -w / 2],
    [w / 2, -w / 2],
    [-w / 2, w / 2],
    [w / 2, w / 2],
  ];
  for (let c = 0; c < corners.length; c++) {
    const px = corners[c][0];
    const pz = corners[c][1];
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(px, 0.5, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const foot = new THREE.Mesh(footGeo, ironMat);
    foot.position.set(px, -h / 2 + 0.45, pz);
    group.add(foot);

    const cap = new THREE.Mesh(capGeo, ironMat);
    cap.position.set(px, h / 2 + 0.52, pz);
    group.add(cap);
  }

  const pyLevels = [h / 2 + 0.5, -h / 2 + 0.5];
  const offsets = [-w / 2, w / 2];
  for (let yi = 0; yi < pyLevels.length; yi++) {
    const py = pyLevels[yi];
    for (let oi = 0; oi < offsets.length; oi++) {
      const offset = offsets[oi];
      const b1 = new THREE.Mesh(beamGeo, woodMat);
      b1.position.set(0, py, offset);
      b1.castShadow = true;
      b1.receiveShadow = true;
      group.add(b1);
      const b2 = new THREE.Mesh(sideBeamGeo, woodMat);
      b2.position.set(offset, py, 0);
      b2.castShadow = true;
      b2.receiveShadow = true;
      group.add(b2);
    }
  }

  // Diagonal iron corner braces for industrial naval crate silhouette
  const braceGeo = new THREE.BoxGeometry(0.14, 1.35, 0.16);
  const signs = [-1, 1];
  for (let sxi = 0; sxi < signs.length; sxi++) {
    const sx = signs[sxi];
    for (let szi = 0; szi < signs.length; szi++) {
      const sz = signs[szi];
      const brace = new THREE.Mesh(braceGeo, ironMat);
      brace.position.set(sx * (w / 2 - 0.38), h / 2 + 0.08, sz * (w / 2));
      brace.rotation.z = sx * 0.78;
      group.add(brace);
    }
  }

  // Top roof planks (shared geometry) with slight organic weathering tilt
  const plankGeo = new THREE.BoxGeometry(w + 0.28, 0.15, 0.62);
  for (let i = -2; i <= 2; i++) {
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, h / 2 + 0.66, i * 0.85);
    plank.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.015;
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Hanging warm refuge lantern with iron guard cage inside crate roof
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), ironMat);
  chain.position.set(0, h / 2 + 0.35, 0);
  group.add(chain);
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.28, 8), lanternGlassMat);
  lanternBody.position.set(0, h / 2 + 0.06, 0);
  group.add(lanternBody);
  const lanternGuard = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 12), ironMat);
  lanternGuard.rotation.x = Math.PI / 2;
  lanternGuard.position.set(0, h / 2 + 0.06, 0);
  group.add(lanternGuard);

  const safeGlow = new THREE.PointLight('#e89e4e', 0.95, 9.5, 1.6);
  safeGlow.position.set(0, 1.2, 0);
  safeGlow.visible = extraPointLights;
  safeGlow.userData.isSecondaryLight = true;
  group.add(safeGlow);

  return group;
}

export interface PelicanGateRig {
  group: THREE.Group;
  doorLeft: THREE.Mesh;
  doorRight: THREE.Mesh;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
}

export function createPelicanGateRig(
  hullTex?: PBRSurfaceTextures,
  lowQuality = false,
  extraPointLights = true,
): PelicanGateRig {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0xd0dce3 : 0x263540,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.68,
    metalness: 0.46,
    envMapIntensity: lowQuality ? 0.0 : 0.38,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0xe3edf2 : 0x3b4e5c,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.58,
    metalness: 0.54,
    envMapIntensity: lowQuality ? 0.0 : 0.45,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0x8f6b29,
    roughness: 0.72,
    metalness: 0.25,
  });
  const brassMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xc2934e,
        roughness: 0.36,
        metalness: 0.74,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xc2934e,
        roughness: 0.3,
        metalness: 0.78,
        clearcoat: 0.25,
      });

  // Flanking bulkhead walls leaving center cargo doorway open when doors slide apart
  const wallGeo = new THREE.BoxGeometry(11, 14, 1.6);
  const leftWall = new THREE.Mesh(wallGeo, hullMat);
  leftWall.position.set(-10.5, 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(wallGeo, hullMat);
  rightWall.position.set(10.5, 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Heavy riveted vertical frame jambs flanking the doorway
  const jambGeo = new THREE.BoxGeometry(0.65, 11.2, 1.95);
  const jambXs = [-5.15, 5.15];
  for (let j = 0; j < jambXs.length; j++) {
    const jamb = new THREE.Mesh(jambGeo, hullMat);
    jamb.position.set(jambXs[j], 0.6, 0);
    jamb.castShadow = true;
    group.add(jamb);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.6, 1.85), hullMat);
  lintel.position.set(0, 7.2, 0);
  lintel.castShadow = true;
  group.add(lintel);

  // Overhead hydraulic rail, brass lock pistons & riveted lintel gussets
  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.55, 2.2), hullMat);
  railBeam.position.set(0, 5.15, 0);
  group.add(railBeam);
  const pistonGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.6, 10);
  const gussetGeo = new THREE.BoxGeometry(0.45, 1.5, 2.05);
  const pistonXs = [-3.2, 3.2];
  for (let p = 0; p < pistonXs.length; p++) {
    const px = pistonXs[p];
    const piston = new THREE.Mesh(pistonGeo, brassMat);
    piston.rotation.z = Math.PI / 2;
    piston.position.set(px, 5.55, 1.05);
    group.add(piston);

    const gusset = new THREE.Mesh(gussetGeo, brassMat);
    gusset.position.set(px * 1.35, 5.9, 0);
    gusset.rotation.z = p === 0 ? -0.42 : 0.42;
    group.add(gusset);
  }

  // Sliding Pelican beak doors with structural horizontal ribs, hazard stripe & brass pressure porthole
  const doorSlabGeo = new THREE.BoxGeometry(5.1, 9.5, 0.85);
  const doorRibGeo = new THREE.BoxGeometry(4.85, 0.38, 1.04);
  const doorStripeGeo = new THREE.BoxGeometry(4.95, 0.52, 0.92);
  const portholeRingGeo = new THREE.TorusGeometry(0.62, 0.09, 8, 16);
  const portholeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7df5ff,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
  const portholeGlassGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.96, 14);
  const ribYs = [-2.6, 0, 2.6];

  const doorLeft = new THREE.Mesh(doorSlabGeo, doorMat);
  doorLeft.position.set(-2.55, 0.2, 0);
  doorLeft.castShadow = true;
  doorLeft.receiveShadow = true;
  for (let r = 0; r < ribYs.length; r++) {
    const rib = new THREE.Mesh(doorRibGeo, hullMat);
    rib.position.y = ribYs[r];
    doorLeft.add(rib);
  }
  const stripeL = new THREE.Mesh(doorStripeGeo, hazardMat);
  stripeL.position.y = -1.3;
  doorLeft.add(stripeL);
  const portRimL = new THREE.Mesh(portholeRingGeo, brassMat);
  portRimL.position.set(-0.4, 1.35, 0.46);
  const portGlassL = new THREE.Mesh(portholeGlassGeo, portholeGlowMat);
  portGlassL.rotation.x = Math.PI / 2;
  portGlassL.position.set(-0.4, 1.35, 0);
  doorLeft.add(portRimL, portGlassL);
  group.add(doorLeft);

  const doorRight = new THREE.Mesh(doorSlabGeo, doorMat);
  doorRight.position.set(2.55, 0.2, 0);
  doorRight.castShadow = true;
  doorRight.receiveShadow = true;
  for (let r = 0; r < ribYs.length; r++) {
    const rib = new THREE.Mesh(doorRibGeo, hullMat);
    rib.position.y = ribYs[r];
    doorRight.add(rib);
  }
  const stripeR = new THREE.Mesh(doorStripeGeo, hazardMat);
  stripeR.position.y = -1.3;
  doorRight.add(stripeR);
  const portRimR = new THREE.Mesh(portholeRingGeo, brassMat);
  portRimR.position.set(0.4, 1.35, 0.46);
  const portGlassR = new THREE.Mesh(portholeGlassGeo, portholeGlowMat);
  portGlassR.rotation.x = Math.PI / 2;
  portGlassR.position.set(0.4, 1.35, 0);
  doorRight.add(portRimR, portGlassR);
  group.add(doorRight);

  // Interactive glowing Pelican Hatch Wheel Pedestal ahead of gate
  const leverGroup = new THREE.Group();
  leverGroup.position.set(-3.2, -1.4, 2.5);
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 1.15), hullMat);
  basePlate.position.y = -0.5;
  leverGroup.add(basePlate);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 1.1, 14), hullMat);
  pedestal.castShadow = true;
  leverGroup.add(pedestal);

  const leverMat = new THREE.MeshStandardMaterial({
    color: 0x7df5ff,
    emissive: new THREE.Color('#26e8d4'),
    emissiveIntensity: 1.5,
    roughness: 0.24,
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.085, 10, 22), leverMat);
  wheel.position.set(0, 0.78, 0.08);
  leverGroup.add(wheel);
  // 6 spokes on the hatch wheel
  const spokeGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.92, 6);
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = (s * Math.PI) / 3;
    spoke.position.set(0, 0.78, 0.08);
    leverGroup.add(spoke);
  }
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), brassMat);
  centerHub.rotation.x = Math.PI / 2;
  centerHub.position.set(0, 0.78, 0.08);
  leverGroup.add(centerHub);

  const leverLight = new THREE.PointLight('#26e8d4', 2.4, 12, 1.4);
  leverLight.position.set(0, 0.95, 0.45);
  leverLight.visible = extraPointLights;
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);
  group.add(leverGroup);

  return { group, doorLeft, doorRight, leverGroup, leverMat, leverLight };
}

export function createSunkenLinerSet(
  hullTex?: PBRSurfaceTextures,
  woodTex?: PBRSurfaceTextures,
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const rustIronMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0xd2dde6 : 0x26343e,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.74,
    metalness: 0.42,
    envMapIntensity: lowQuality ? 0.0 : 0.38,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0xb8c6d1 : 0x1b2833,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.7,
    metalness: 0.46,
    envMapIntensity: lowQuality ? 0.0 : 0.34,
  });
  const woodCounterMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xe0d2bf : 0x45382e,
    map: woodTex?.map ?? null,
    normalMap: woodTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: woodTex?.roughnessMap ?? null,
    roughness: 0.82,
    metalness: 0.04,
  });
  const brassFixtureMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xb88644,
        roughness: 0.38,
        metalness: 0.7,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xb88644,
        roughness: 0.34,
        metalness: 0.74,
        clearcoat: 0.2,
      });
  const portholeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8be2f2,
    emissive: new THREE.Color('#2c88a3'),
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  // Arched sunken ship hull ribs with riveted flange collars framing the twilight trench
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-14.5, -5.0, 0),
    new THREE.Vector3(-12.5, 4.5, 0),
    new THREE.Vector3(0, 10.2, 0),
    new THREE.Vector3(12.5, 4.2, 0),
    new THREE.Vector3(14.5, -5.2, 0),
  ]);
  const ribGeo = new THREE.TubeGeometry(archCurve, 22, 0.44, 10, false);
  const collarGeo = new THREE.CylinderGeometry(0.66, 0.7, 0.55, 10);
  const portholeGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.05, 18);
  const collarRingGeo = new THREE.TorusGeometry(0.75, 0.13, 8, 20);
  const chainLinkGeo = new THREE.TorusGeometry(0.18, 0.045, 6, 12);

  const ribZs = [-8, -18, -28, -38, -50, -72];
  for (let i = 0; i < ribZs.length; i++) {
    const z = ribZs[i];
    const tilt = (i % 2 === 0 ? 1 : -1) * 0.09;
    const rib = new THREE.Mesh(ribGeo, rustIronMat);
    rib.position.set(0, -i * 0.45, z);
    rib.rotation.z = tilt;
    rib.castShadow = true;
    rib.receiveShadow = true;
    group.add(rib);

    // Structural flange gussets on each side of the rib
    const collarL = new THREE.Mesh(collarGeo, darkSteelMat);
    collarL.position.set(-12.4, 1.8 - i * 0.45, z);
    const collarR = new THREE.Mesh(collarGeo, darkSteelMat);
    collarR.position.set(12.4, 1.8 - i * 0.45, z);
    group.add(collarL, collarR);
  }

  // Tilted starboard & port liner plates with recessed riveted porthole collars + glowing sea-glass
  const hullPlates = [
    { x: -13.2, y: 1.5, z: -20, ry: 0.16, rz: -0.18, len: 24 },
    { x: 13.4, y: 0.6, z: -38, ry: -0.14, rz: 0.16, len: 28 },
    { x: -13.0, y: -0.8, z: -52, ry: 0.12, rz: -0.14, len: 22 },
  ];
  for (let pIdx = 0; pIdx < hullPlates.length; pIdx++) {
    const plate = hullPlates[pIdx];
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 8.5, plate.len),
      darkSteelMat,
    );
    panel.position.set(plate.x, plate.y, plate.z);
    panel.rotation.set(0, plate.ry, plate.rz);
    panel.receiveShadow = true;
    group.add(panel);

    // Horizontal deck stringer rail along the hull plate
    const stringer = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.45, plate.len),
      rustIronMat,
    );
    stringer.position.set(plate.x, plate.y - 2.3, plate.z);
    stringer.rotation.set(0, plate.ry, plate.rz);
    group.add(stringer);

    for (let k = -1; k <= 1; k++) {
      const pz = plate.z + k * 6.0;
      const py = plate.y + 0.8;
      const porthole = new THREE.Mesh(portholeGeo, portholeGlowMat);
      porthole.rotation.z = Math.PI / 2;
      porthole.position.set(plate.x, py, pz);
      group.add(porthole);

      const collarRing = new THREE.Mesh(collarRingGeo, brassFixtureMat);
      collarRing.rotation.y = Math.PI / 2;
      collarRing.position.set(
        plate.x + (plate.x < 0 ? 0.52 : -0.52),
        py,
        pz,
      );
      group.add(collarRing);
    }
  }

  // Fallen rusted catwalk beam & mooring bollard with hanging anchor chain near z = -22
  const fallenBeam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 9.5), rustIronMat);
  fallenBeam.position.set(-8.8, -2.55, -22);
  fallenBeam.rotation.set(0.08, 0.35, -0.12);
  fallenBeam.receiveShadow = true;
  group.add(fallenBeam);

  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.2, 12), darkSteelMat);
  bollard.position.set(9.2, -2.1, -24);
  group.add(bollard);
  for (let c = 0; c < 6; c++) {
    const link = new THREE.Mesh(chainLinkGeo, rustIronMat);
    link.position.set(9.2 - c * 0.25, -1.6 - c * 0.18, -24 + c * 0.2);
    link.rotation.y = (c % 2) * (Math.PI / 2);
    group.add(link);
  }

  // Sunken galley counter + timber countertop + brass kettle & warm galley storytelling light near Boris's mug (x=7.2, z=-42)
  const galleyGroup = new THREE.Group();
  galleyGroup.position.set(7.4, -1.65, -42);
  galleyGroup.rotation.y = -0.22;

  const galleyBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 4.6), rustIronMat);
  galleyBase.castShadow = true;
  galleyBase.receiveShadow = true;
  galleyGroup.add(galleyBase);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.22, 4.88), woodCounterMat);
  counterTop.position.y = 0.76;
  counterTop.receiveShadow = true;
  galleyGroup.add(counterTop);

  // Brass tea kettle, ship helm telegraph pedestal & copper galley pipes on the counter
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), brassFixtureMat);
  kettle.scale.set(1, 0.8, 1);
  kettle.position.set(-0.65, 1.15, 1.15);
  galleyGroup.add(kettle);

  const telegraphCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.05, 10), brassFixtureMat);
  telegraphCol.position.set(0.65, 1.38, -0.8);
  galleyGroup.add(telegraphCol);
  const telegraphDial = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14), brassFixtureMat);
  telegraphDial.rotation.z = Math.PI / 2;
  telegraphDial.position.set(0.65, 1.98, -0.8);
  galleyGroup.add(telegraphDial);

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.4, 10), brassFixtureMat);
  pipe.position.set(1.25, 1.65, -1.6);
  galleyGroup.add(pipe);

  const galleyWarmLight = new THREE.PointLight('#ffaa4c', 3.2, 18, 1.4);
  galleyWarmLight.position.set(-0.3, 2.3, 0.2);
  galleyWarmLight.visible = extraPointLights;
  galleyWarmLight.userData.isSecondaryLight = true;
  galleyGroup.add(galleyWarmLight);

  group.add(galleyGroup);

  // Architectural corridor accent sconces illuminating the rusted ribs, anchor chain, and portholes
  const portWarmSconce = new THREE.PointLight('#e89e4e', 2.2, 18, 1.45);
  portWarmSconce.position.set(-9.6, 2.4, -18);
  portWarmSconce.visible = extraPointLights;
  portWarmSconce.userData.isSecondaryLight = true;
  group.add(portWarmSconce);

  const starboardCyanSconce = new THREE.PointLight('#47bdd9', 2.4, 20, 1.4);
  starboardCyanSconce.position.set(9.2, 2.0, -26);
  starboardCyanSconce.visible = extraPointLights;
  starboardCyanSconce.userData.isSecondaryLight = true;
  group.add(starboardCyanSconce);

  freezeStaticSubtree(group);
  return group;
}

export function createWhaleSilhouetteRig(lowQuality = false): THREE.Group {
  const group = new THREE.Group();
  const whaleMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x164660,
        emissive: new THREE.Color('#144a63'),
        emissiveIntensity: 0.42,
        roughness: 0.48,
        metalness: 0.06,
        transparent: true,
        opacity: 0.9,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x164660,
        emissive: new THREE.Color('#144a63'),
        emissiveIntensity: 0.42,
        roughness: 0.42,
        metalness: 0.06,
        clearcoat: 0.45,
        transparent: true,
        opacity: 0.9,
      });

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Streamlined baleen whale torso sculpted via LatheGeometry along Z
  const whalePoints: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = nose (+Z), 1 = tail stock (-Z)
    const r = Math.sin(Math.pow(t, 0.62) * Math.PI) * (2.65 - 1.55 * t);
    const z = (0.48 - t) * 18.5;
    whalePoints.push(new THREE.Vector2(Math.max(0.05, r), z));
  }
  const bodyGeo = new THREE.LatheGeometry(whalePoints, 24);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.95, 0.84, 1.0);
  const body = new THREE.Mesh(bodyGeo, whaleMat);
  bodyPivot.add(body);

  // Dorsal ridge fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(-0.3, 1.4, -1.5, 1.1);
  dorsalShape.quadraticCurveTo(-2.0, 0.4, -2.3, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsal = new THREE.Mesh(dorsalGeo, whaleMat);
  dorsal.position.set(0.09, 1.35, -3.2);
  bodyPivot.add(dorsal);

  // Swept wing-like pectoral flippers inside articulated pivots
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(1.8, 0.45, 5.4, -1.6);
  pecShape.quadraticCurveTo(3.4, -2.15, 0.2, -1.4);
  pecShape.closePath();
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  pecGeo.rotateX(Math.PI / 2);

  const leftFlipperPivot = new THREE.Group();
  leftFlipperPivot.position.set(-1.7, -0.55, 2.5);
  leftFlipperPivot.rotation.z = 0.18;
  const leftFin = new THREE.Mesh(pecGeo, whaleMat);
  leftFin.scale.x = -1;
  leftFlipperPivot.add(leftFin);
  bodyPivot.add(leftFlipperPivot);

  const rightFlipperPivot = new THREE.Group();
  rightFlipperPivot.position.set(1.7, -0.55, 2.5);
  rightFlipperPivot.rotation.z = -0.18;
  const rightFin = new THREE.Mesh(pecGeo, whaleMat);
  rightFlipperPivot.add(rightFin);
  bodyPivot.add(rightFlipperPivot);

  // Crescent notched tail fluke inside dorsoventral swim pivot
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0.6);
  flukeShape.quadraticCurveTo(2.4, 0.3, 3.6, -1.1);
  flukeShape.quadraticCurveTo(1.4, -0.6, 0, -0.2);
  flukeShape.quadraticCurveTo(-1.4, -0.6, -3.6, -1.1);
  flukeShape.quadraticCurveTo(-2.4, 0.3, 0, 0.6);
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  flukeGeo.rotateX(Math.PI / 2);
  const flukePivot = new THREE.Group();
  flukePivot.position.set(0, 0.12, -8.5);
  const fluke = new THREE.Mesh(flukeGeo, whaleMat);
  fluke.position.set(0, 0, -0.7);
  flukePivot.add(fluke);
  bodyPivot.add(flukePivot);

  // Subtle bioluminescent teal flank eyes, dorsal saddle bands & ventral baleen throat pleats
  const bioMat = new THREE.MeshStandardMaterial({
    color: 0x4ce8dc,
    emissive: new THREE.Color('#24d4c8'),
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  const eyeGlowGeo = new THREE.SphereGeometry(0.16, 10, 10);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const eyeGlow = new THREE.Mesh(eyeGlowGeo, bioMat);
    eyeGlow.position.set(side * 1.42, 0.1, 5.4);
    bodyPivot.add(eyeGlow);
  }

  const pleatGeo = new THREE.CapsuleGeometry(0.08, 4.6, 3, 6);
  pleatGeo.rotateX(Math.PI / 2);
  for (let p = -2; p <= 2; p++) {
    const pleat = new THREE.Mesh(pleatGeo, whaleMat);
    pleat.position.set(p * 0.36, -1.65 + Math.abs(p) * 0.1, 2.2);
    bodyPivot.add(pleat);
  }
  const saddleGeo = new THREE.TorusGeometry(1.55, 0.08, 6, 16, Math.PI * 0.78);
  for (let s = 0; s < 2; s++) {
    const saddle = new THREE.Mesh(saddleGeo, bioMat);
    saddle.rotation.z = Math.PI * 0.11;
    saddle.position.set(0, 0.25, -0.5 - s * 2.4);
    saddle.scale.set(1.15 - s * 0.18, 1.05 - s * 0.15, 1);
    bodyPivot.add(saddle);
  }
  const tubercleGeo = new THREE.SphereGeometry(0.14, 6, 6);
  for (let b = 0; b < 4; b++) {
    const tL = new THREE.Mesh(tubercleGeo, bioMat);
    tL.position.set(-1.1 - b * 0.9, -0.05, 0.1 - b * 0.4);
    leftFlipperPivot.add(tL);
    const tR = new THREE.Mesh(tubercleGeo, bioMat);
    tR.position.set(1.1 + b * 0.9, -0.05, 0.1 - b * 0.4);
    rightFlipperPivot.add(tR);
  }

  group.userData.whaleHandles = {
    bodyPivot,
    flukePivot,
    leftFlipperPivot,
    rightFlipperPivot,
    bioMat,
  };

  return group;
}

// --- Chapter 3: «Мёртвый шёпот» (Kelp Forest & Hermit Crab Outpost) ---

export interface ArticulatedCrabArm {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  upperPincer: THREE.Mesh;
  lowerPincer: THREE.Mesh;
}

export interface ArticulatedCrabLeg {
  hip: THREE.Group;
  knee: THREE.Group;
}

export interface ArticulatedCrabUnit {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  antennae: THREE.Group;
  eyes: ExpressiveEyePair;
  legs: THREE.Group[];
  legChains: ArticulatedCrabLeg[];
  arms: ArticulatedCrabArm[];
}

function buildArticulatedCrabSubparts(
  crab: THREE.Group,
  bodyMat: THREE.MeshStandardMaterial,
  eyelidColorHex: string,
  irisColorHex: string,
): { unit: ArticulatedCrabUnit; clawMeshes: THREE.Mesh[] } {
  const clawMeshes: THREE.Mesh[] = [];
  const bodyGroup = new THREE.Group();
  crab.add(bodyGroup);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.05, 0.26);
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), bodyMat);
  thorax.scale.set(1.12, 0.86, 1.02);
  headPivot.add(thorax);

  const browRidge = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.042, 6, 12, Math.PI), bodyMat);
  browRidge.rotation.x = Math.PI * 0.28;
  browRidge.position.set(0, 0.14, 0.22);
  headPivot.add(browRidge);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.06, 0.3);
  const mandible = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.14), bodyMat);
  mandible.position.set(0, -0.02, 0.05);
  jawPivot.add(mandible);
  headPivot.add(jawPivot);

  const antennae = new THREE.Group();
  antennae.position.set(0, 0.08, 0.32);
  const antGeo = new THREE.CylinderGeometry(0.008, 0.014, 0.28, 5);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const ant = new THREE.Mesh(antGeo, bodyMat);
    ant.rotation.x = Math.PI / 2 - 0.35;
    ant.rotation.z = side * -0.4;
    ant.position.set(side * 0.08, 0.05, 0.11);
    antennae.add(ant);
  }
  headPivot.add(antennae);

  const eyes = createExpressiveEyePair({
    radius: 0.075,
    offsetX: 0.15,
    offsetY: 0.24,
    offsetZ: 0.22,
    irisColorHex,
    irisEmissiveHex: irisColorHex,
    eyelidColorHex,
    eyebrowColorHex: eyelidColorHex,
  });
  headPivot.add(eyes.left.socket, eyes.right.socket);
  bodyGroup.add(headPivot);

  // 6 2-joint arthropod legs (hip/coxa -> knee -> dactylus foot touching seabed)
  const legs: THREE.Group[] = [];
  const legChains: ArticulatedCrabLeg[] = [];
  const femurGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.24, 6);
  const jointKnobGeo = new THREE.SphereGeometry(0.036, 6, 5);
  const tibiaGeo = new THREE.ConeGeometry(0.024, 0.28, 5);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    for (let li = 0; li < 3; li++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.28, -0.05, 0.18 - li * 0.18);

      const femur = new THREE.Mesh(femurGeo, bodyMat);
      femur.rotation.z = side * 1.15;
      femur.position.set(side * 0.11, 0.02, 0);
      hip.add(femur);

      const knee = new THREE.Group();
      knee.position.set(side * 0.21, 0.04, 0);
      const knob = new THREE.Mesh(jointKnobGeo, bodyMat);
      knee.add(knob);
      const tibia = new THREE.Mesh(tibiaGeo, bodyMat);
      tibia.rotation.z = Math.PI - side * 0.32;
      tibia.position.set(side * 0.04, -0.14, 0);
      knee.add(tibia);

      hip.add(knee);
      bodyGroup.add(hip);
      legs.push(hip);
      legChains.push({ hip, knee });
    }
  }

  // 2 multi-jointed arms with sculpted curved beveled pincers (upper dactylus & lower propodus)
  const arms: ArticulatedCrabArm[] = [];
  const armSegGeo = new THREE.CylinderGeometry(0.054, 0.042, 0.26, 7);
  const upperClawShape = new THREE.Shape();
  upperClawShape.moveTo(0, 0);
  upperClawShape.quadraticCurveTo(0.14, 0.075, 0.28, 0.01);
  upperClawShape.quadraticCurveTo(0.16, -0.02, 0, -0.025);
  upperClawShape.closePath();
  const upperClawGeo = new THREE.ExtrudeGeometry(upperClawShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  upperClawGeo.center();
  upperClawGeo.rotateY(Math.PI / 2);

  const lowerClawShape = new THREE.Shape();
  lowerClawShape.moveTo(0, 0);
  lowerClawShape.quadraticCurveTo(0.12, -0.055, 0.23, -0.005);
  lowerClawShape.quadraticCurveTo(0.12, 0.02, 0, 0.02);
  lowerClawShape.closePath();
  const lowerClawGeo = new THREE.ExtrudeGeometry(lowerClawShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  lowerClawGeo.center();
  lowerClawGeo.rotateY(Math.PI / 2);

  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.32, 0.04, 0.28);

    const upperArm = new THREE.Mesh(armSegGeo, bodyMat);
    upperArm.rotation.z = side * -1.05;
    upperArm.rotation.x = 0.42;
    upperArm.position.set(side * 0.11, 0.02, 0.08);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.21, 0.05, 0.19);
    const forearm = new THREE.Mesh(armSegGeo, bodyMat);
    forearm.scale.set(0.85, 0.65, 0.85);
    forearm.rotation.x = Math.PI / 2.3;
    forearm.position.set(0, 0.01, 0.08);
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.set(0, 0.02, 0.16);

    const upperPincer = new THREE.Mesh(upperClawGeo, bodyMat);
    upperPincer.position.set(0, 0.032, 0.13);
    wrist.add(upperPincer);
    clawMeshes.push(upperPincer);

    const lowerPincer = new THREE.Mesh(lowerClawGeo, bodyMat);
    lowerPincer.position.set(0, -0.034, 0.11);
    wrist.add(lowerPincer);

    elbow.add(wrist);
    shoulder.add(elbow);
    bodyGroup.add(shoulder);
    arms.push({ shoulder, elbow, wrist, upperPincer, lowerPincer });
  }

  return {
    unit: { root: crab, bodyGroup, headPivot, jawPivot, antennae, eyes, legs, legChains, arms },
    clawMeshes,
  };
}

export interface HermitCrabSquadRig {
  group: THREE.Group;
  claws: THREE.Mesh[];
  crabs: ArticulatedCrabUnit[];
  beaconLight: THREE.PointLight;
}

export function createHermitCrabSquadRig(
  extraPointLights = true,
  carapaceTex?: PBRSurfaceTextures,
): HermitCrabSquadRig {
  const group = new THREE.Group();
  const claws: THREE.Mesh[] = [];
  const crabs: ArticulatedCrabUnit[] = [];

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xd96b4e,
    map: carapaceTex?.map ?? null,
    normalMap: carapaceTex?.normalMap ?? null,
    roughnessMap: carapaceTex?.roughnessMap ?? null,
    roughness: 0.48,
    metalness: 0.08,
    clearcoat: 0.45,
    emissive: new THREE.Color('#471910'),
    emissiveIntensity: 0.25,
  });
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf28c5c,
    map: carapaceTex?.map ?? null,
    normalMap: carapaceTex?.normalMap ?? null,
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.55,
  });
  applySubsurfaceFresnelSkin(bodyMat, '#ffaf80', 0.3);
  const helmetGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffb38a,
    emissive: new THREE.Color('#3de8c4'),
    emissiveIntensity: 0.55,
    roughness: 0.38,
  });

  // Mossy stepped outpost cairn mound with barnacle stones rooted into the seabed
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1a3b34,
    roughness: 0.9,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.35, 1.9, 9), baseMat);
  base.position.y = -1.2;
  group.add(base);
  const rimRockGeo = new THREE.DodecahedronGeometry(0.42, 0);
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2;
    const rock = new THREE.Mesh(rimRockGeo, baseMat);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.position.set(Math.cos(a) * 1.72, -0.35, Math.sin(a) * 1.72);
    rock.rotation.y = a;
    group.add(rock);
  }

  // Coiled sea-whelk shell geometry built from Lathe + stepped spiral whorls
  const whelkPts = [
    new THREE.Vector2(0.02, 0.76),
    new THREE.Vector2(0.16, 0.54),
    new THREE.Vector2(0.28, 0.36),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.49, -0.08),
    new THREE.Vector2(0.54, -0.34),
    new THREE.Vector2(0.46, -0.52),
  ];
  const whelkGeo = new THREE.LatheGeometry(whelkPts, 14);
  const whorlRingGeo = new THREE.TorusGeometry(0.34, 0.068, 6, 14);

  const crabOffsets = [
    { x: 0, y: 0.0, z: 0.2, scale: 1.05, ry: 0.1 },
    { x: -0.95, y: -0.18, z: -0.35, scale: 0.78, ry: 0.45 },
    { x: 0.95, y: -0.15, z: -0.3, scale: 0.82, ry: -0.4 },
  ];

  const crestGeo = new THREE.TorusGeometry(0.32, 0.1, 6, 12);

  for (let c = 0; c < crabOffsets.length; c++) {
    const cfg = crabOffsets[c];
    const crab = new THREE.Group();
    crab.position.set(cfg.x, cfg.y, cfg.z);
    crab.rotation.y = cfg.ry;
    crab.scale.setScalar(cfg.scale);

    const { unit, clawMeshes } = buildArticulatedCrabSubparts(
      crab,
      bodyMat,
      '#d96b4e',
      '#58f2d8',
    );
    claws.push(...clawMeshes);
    crabs.push(unit);

    // Sculpted coiled sea-whelk shell + 2 spiraled suture ribs + glowing guard crest
    const shell = new THREE.Mesh(whelkGeo, shellMat);
    shell.rotation.x = -0.62;
    shell.position.set(0, 0.24, -0.24);
    for (let w = 0; w < 2; w++) {
      const whorl = new THREE.Mesh(whorlRingGeo, shellMat);
      whorl.rotation.x = Math.PI / 2 + 0.14;
      whorl.scale.setScalar(1.25 - w * 0.42);
      whorl.position.y = -0.08 + w * 0.3;
      shell.add(whorl);
    }
    unit.bodyGroup.add(shell);

    const crest = new THREE.Mesh(crestGeo, helmetGlowMat);
    crest.rotation.x = Math.PI * 0.32;
    crest.position.set(0, 0.3, -0.02);
    unit.bodyGroup.add(crest);

    group.add(crab);
  }

  const beaconLight = new THREE.PointLight('#3ae6c3', 1.9, 13, 1.5);
  beaconLight.position.set(0, 0.9, 0.4);
  beaconLight.visible = extraPointLights;
  beaconLight.userData.isSecondaryLight = true;
  group.add(beaconLight);

  return { group, claws, crabs, beaconLight };
}

export interface GlafiraTurtleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  upperBeak: THREE.Mesh;
  jawPivot: THREE.Group;
  eyes: ExpressiveEyePair;
  flippers: THREE.Mesh[];
  flipperChains: Array<{ root: THREE.Group; blade: THREE.Group }>;
}

export function createGlafiraTurtleRig(carapaceTex?: PBRSurfaceTextures): GlafiraTurtleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const flippers: THREE.Mesh[] = [];
  const flipperChains: Array<{ root: THREE.Group; blade: THREE.Group }> = [];

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b614b,
    map: carapaceTex?.map ?? null,
    normalMap: carapaceTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: carapaceTex?.roughnessMap ?? null,
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
    iridescence: 0.32,
    iridescenceIOR: 1.34,
    emissive: new THREE.Color('#133329'),
    emissiveIntensity: 0.28,
  });
  applySubsurfaceFresnelSkin(shellMat, '#52e8c0', 0.28);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x769469,
    roughness: 0.62,
  });
  const plastronMat = new THREE.MeshStandardMaterial({
    color: 0xb8ad7e,
    roughness: 0.55,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c8062,
    roughness: 0.5,
    clearcoat: 0.42,
  });
  applySubsurfaceFresnelSkin(skinMat, '#6ef2cc', 0.28);

  // Domed carapace + plastron belly + sculpted dorsal scute plates
  const carapace = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), shellMat);
  carapace.scale.set(0.95, 0.46, 1.28);
  carapace.castShadow = true;
  bodyGroup.add(carapace);

  const plastron = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), plastronMat);
  plastron.scale.set(0.86, 0.22, 1.15);
  plastron.position.y = -0.18;
  bodyGroup.add(plastron);

  const scutePlateGeo = new THREE.CylinderGeometry(0.3, 0.36, 0.12, 6);
  const costalPlateGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.09, 6);
  for (let s = -1; s <= 1; s++) {
    const plate = new THREE.Mesh(scutePlateGeo, rimMat);
    plate.position.set(0, 0.49 - Math.abs(s) * 0.08, s * 0.56);
    bodyGroup.add(plate);

    const leftCostal = new THREE.Mesh(costalPlateGeo, rimMat);
    leftCostal.position.set(-0.52, 0.34 - Math.abs(s) * 0.05, s * 0.46);
    leftCostal.rotation.z = 0.38;
    bodyGroup.add(leftCostal);

    const rightCostal = new THREE.Mesh(costalPlateGeo, rimMat);
    rightCostal.position.set(0.52, 0.34 - Math.abs(s) * 0.05, s * 0.46);
    rightCostal.rotation.z = -0.38;
    bodyGroup.add(rightCostal);
  }

  // Sculpted marginal scute rim + tapered turtle tail
  const scuteRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.13, 8, 22), rimMat);
  scuteRim.rotation.x = Math.PI / 2;
  scuteRim.scale.set(0.96, 1.25, 0.72);
  scuteRim.position.y = -0.08;
  bodyGroup.add(scuteRim);

  const turtleTail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), skinMat);
  turtleTail.rotation.x = -Math.PI / 2 - 0.12;
  turtleTail.position.set(0, -0.08, -1.52);
  bodyGroup.add(turtleTail);

  // Wise ancient gold sea-charm collar & medallion resting beneath Glafira's neck
  const charmMat = new THREE.MeshStandardMaterial({
    color: 0xe6c36e,
    metalness: 0.82,
    roughness: 0.25,
    emissive: new THREE.Color('#5e4312'),
    emissiveIntensity: 0.3,
  });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 14), charmMat);
  neckCollar.position.set(0, -0.01, 1.06);
  bodyGroup.add(neckCollar);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), charmMat);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, -0.22, 1.22);
  bodyGroup.add(medallion);

  // Telescoping neck -> turning head -> sculpted upper/lower turtle beak & eyebrowed eyes
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.02, 1.08);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.44, 10), skinMat);
  neckMesh.rotation.x = Math.PI / 2;
  neckMesh.position.z = 0.18;
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.03, 0.34);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), skinMat);
  head.scale.set(0.9, 0.78, 1.25);
  head.position.z = 0.14;
  headPivot.add(head);

  const upperBeak = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), rimMat);
  upperBeak.scale.set(0.98, 0.42, 1.26);
  upperBeak.position.set(0, -0.02, 0.54);
  headPivot.add(upperBeak);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.1, 0.44);
  const lowerBeak = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), rimMat);
  lowerBeak.scale.set(0.95, 0.45, 1.2);
  lowerBeak.position.set(0, -0.02, 0.08);
  jawPivot.add(lowerBeak);
  headPivot.add(jawPivot);

  const eyes = createExpressiveEyePair({
    radius: 0.09,
    offsetX: 0.24,
    offsetY: 0.12,
    offsetZ: 0.34,
    irisColorHex: '#ffe094',
    irisEmissiveHex: '#b88228',
    eyelidColorHex: '#4f7355',
    eyebrowColorHex: '#84b08a',
  });
  headPivot.add(eyes.left.socket, eyes.right.socket);
  neckPivot.add(headPivot);
  bodyGroup.add(neckPivot);

  // Two-segment sculpted hydrofoil sea-turtle flippers (shoulder root + outer paddle + 3 claw digits)
  const innerFlipShape = new THREE.Shape();
  innerFlipShape.moveTo(-0.34, 0.22);
  innerFlipShape.quadraticCurveTo(0.0, 0.28, 0.34, 0.18);
  innerFlipShape.quadraticCurveTo(0.36, -0.14, 0.0, -0.2);
  innerFlipShape.quadraticCurveTo(-0.34, -0.18, -0.34, 0.22);
  const innerFlipGeo = new THREE.ExtrudeGeometry(innerFlipShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  innerFlipGeo.center();
  innerFlipGeo.rotateX(Math.PI / 2);

  const outerFlipShape = new THREE.Shape();
  outerFlipShape.moveTo(-0.34, 0.18);
  outerFlipShape.quadraticCurveTo(0.12, 0.16, 0.36, 0.0);
  outerFlipShape.quadraticCurveTo(0.16, -0.16, -0.34, -0.16);
  outerFlipShape.closePath();
  const outerFlipGeo = new THREE.ExtrudeGeometry(outerFlipShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  outerFlipGeo.center();
  outerFlipGeo.rotateX(Math.PI / 2);

  const clawDigitGeo = new THREE.ConeGeometry(0.026, 0.14, 5);
  for (let s = 0; s < 2; s++) {
    const side = s === 0 ? -1 : 1;
    const frontRoot = new THREE.Group();
    frontRoot.position.set(side * 0.88, -0.05, 0.55);
    frontRoot.rotation.y = side * -0.42;
    const fInner = new THREE.Mesh(innerFlipGeo, skinMat);
    fInner.scale.x = side;
    fInner.position.x = side * 0.3;
    frontRoot.add(fInner);

    const blade = new THREE.Group();
    blade.position.x = side * 0.6;
    const fOuter = new THREE.Mesh(outerFlipGeo, skinMat);
    fOuter.scale.x = side;
    fOuter.position.x = side * 0.28;
    blade.add(fOuter);

    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(clawDigitGeo, plastronMat);
      claw.rotation.z = side * -1.42;
      claw.position.set(side * 0.62, 0.0, (c - 1) * 0.11);
      blade.add(claw);
    }

    frontRoot.add(blade);
    bodyGroup.add(frontRoot);
    flipperChains.push({ root: frontRoot, blade });
    flippers.push(fInner);

    const rear = new THREE.Mesh(outerFlipGeo, skinMat);
    rear.scale.set(side * 0.82, 0.9, 0.86);
    rear.position.set(side * 0.78, -0.1, -1.05);
    rear.rotation.y = side * -0.82;
    bodyGroup.add(rear);
    flippers.push(rear);
  }

  group.add(bodyGroup);
  return {
    group,
    bodyGroup,
    neckPivot,
    headPivot,
    upperBeak,
    jawPivot,
    eyes,
    flippers,
    flipperChains,
  };
}

export function createKelpShelterRig(): THREE.Group {
  const group = new THREE.Group();

  const rootMat = new THREE.MeshStandardMaterial({
    color: 0x1c4a3e,
    roughness: 0.78,
    metalness: 0.03,
    emissive: new THREE.Color('#0c2b24'),
    emissiveIntensity: 0.22,
  });
  const sporeMat = new THREE.MeshStandardMaterial({
    color: 0x7effdb,
    emissive: new THREE.Color('#2ce8b5'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Holdfast seabed collar + ring of shared curving kelp-root canopy ribs
  const holdfastRing = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.24, 6, 18), rootMat);
  holdfastRing.rotation.x = Math.PI / 2;
  holdfastRing.position.y = -0.82;
  group.add(holdfastRing);

  const ribCount = 6;
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.3, -1.0, 0),
    new THREE.Vector3(2.0, 0.85, 0),
    new THREE.Vector3(0.42, 2.15, 0.18),
  ]);
  const sharedRibGeo = new THREE.TubeGeometry(ribCurve, 12, 0.2, 7, false);
  const sharedBulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
  for (let i = 0; i < ribCount; i++) {
    const ang = (i / ribCount) * Math.PI * 2;
    const rib = new THREE.Mesh(sharedRibGeo, rootMat);
    rib.rotation.y = -ang;
    group.add(rib);

    // Glowing sanctuary spore bulb inside the arch
    const bulb = new THREE.Mesh(sharedBulbGeo, sporeMat);
    bulb.position.set(Math.cos(ang) * 1.45, 0.95, Math.sin(ang) * 1.45);
    group.add(bulb);
  }

  return group;
}

export interface KelpDebrisBarricadeRig {
  group: THREE.Group;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
}

export function createKelpDebrisBarricadeRig(
  rustedTex: PBRSurfaceTextures,
  woodTex: PBRSurfaceTextures,
  extraPointLights = true,
): KelpDebrisBarricadeRig {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4e54,
    map: rustedTex.map,
    normalMap: rustedTex.normalMap,
    roughnessMap: rustedTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.45,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x4f4438,
    map: woodTex.map,
    normalMap: woodTex.normalMap,
    roughness: 0.86,
  });
  const kelpVineMat = new THREE.MeshStandardMaterial({
    color: 0x1d5e4c,
    roughness: 0.72,
    emissive: new THREE.Color('#0c3329'),
    emissiveIntensity: 0.25,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2934e,
    roughness: 0.32,
    metalness: 0.76,
  });

  // Organic mossy canyon boulders flanking the rubble barricade (shared geos)
  const rockFlankMat = new THREE.MeshStandardMaterial({
    color: 0x1c3d36,
    roughness: 0.92,
    metalness: 0.04,
  });
  const lowerRockGeo = new THREE.DodecahedronGeometry(4.6, 1);
  const upperRockGeo = new THREE.DodecahedronGeometry(3.4, 1);
  const flankXs = [-8.5, 8.5];
  for (let idx = 0; idx < flankXs.length; idx++) {
    const px = flankXs[idx];
    const lowerRock = new THREE.Mesh(lowerRockGeo, rockFlankMat);
    lowerRock.scale.set(1.35, 1.15, 0.72);
    lowerRock.position.set(px, -0.4, 0);
    lowerRock.rotation.set(0.2 * idx, 0.6 * idx, 0.15);
    lowerRock.receiveShadow = true;
    group.add(lowerRock);

    const upperRock = new THREE.Mesh(upperRockGeo, rockFlankMat);
    upperRock.scale.set(1.25, 1.05, 0.68);
    upperRock.position.set(px + (idx === 0 ? -0.9 : 0.9), 4.0, -0.2);
    upperRock.rotation.set(-0.3, 0.4, -0.2);
    group.add(upperRock);
  }

  // Slanted rusted crane boom arm, suspended pulley block & glowing guide beacon overhead
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.55, 0.65), ironMat);
  craneBoom.position.set(1.2, 6.2, 0.1);
  craneBoom.rotation.z = 0.14;
  group.add(craneBoom);

  const counterweight = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.6, 8), ironMat);
  counterweight.position.set(-5.8, 5.1, 0.1);
  group.add(counterweight);

  const pulleyBlock = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.1, 6, 14), brassMat);
  pulleyBlock.position.set(0, 5.45, 0.25);
  group.add(pulleyBlock);
  const hookStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), ironMat);
  hookStem.position.set(0, 5.78, 0.25);
  group.add(hookStem);

  const craneBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x7effdb,
      emissive: new THREE.Color('#30e8b8'),
      emissiveIntensity: 1.8,
      roughness: 0.25,
    }),
  );
  craneBeacon.position.set(0, 6.0, 0.45);
  group.add(craneBeacon);

  // Movable rubble & sunken crab-pot doors blocking the central gap (shared geometries)
  const doorLeft = new THREE.Group();
  const doorRight = new THREE.Group();
  const frameGeo = new THREE.BoxGeometry(5.2, 8.2, 1.3);
  const boulderGeo = new THREE.DodecahedronGeometry(1.35, 0);
  const vineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.7, 0.72),
    new THREE.Vector3(0.28, 0.3, 0.85),
    new THREE.Vector3(-0.22, 2.4, 0.76),
    new THREE.Vector3(0.14, 4.5, 0.68),
  ]);
  const sharedVineGeo = new THREE.TubeGeometry(vineCurve, 10, 0.16, 6, false);

  const buildDoorHalf = (target: THREE.Group, sign: number) => {
    const frame = new THREE.Mesh(frameGeo, timberMat);
    frame.position.set(0, 1.5, 0);
    target.add(frame);

    for (let k = -1; k <= 1; k++) {
      const boulder = new THREE.Mesh(boulderGeo, ironMat);
      boulder.position.set(k * 1.15, -0.3 + Math.abs(k) * 1.35, sign * 0.25);
      boulder.rotation.set(k * 0.5, k * 0.8, 0.3);
      target.add(boulder);

      const vine = new THREE.Mesh(sharedVineGeo, kelpVineMat);
      vine.position.set(k * 1.38, 0, 0);
      vine.rotation.z = k * 0.16;
      target.add(vine);
    }
  };

  buildDoorHalf(doorLeft, -1);
  buildDoorHalf(doorRight, 1);
  doorLeft.position.set(-2.55, 0, 0);
  doorRight.position.set(2.55, 0, 0);
  group.add(doorLeft, doorRight);

  // Interactive Crab Crane Winch Pedestal at front-right (z = +2.5 local -> world -59.5)
  const leverGroup = new THREE.Group();
  leverGroup.position.set(3.6, -1.6, 2.5);

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.5, 10), ironMat);
  stand.position.y = 0.75;
  leverGroup.add(stand);

  const leverMat = new THREE.MeshStandardMaterial({
    color: 0x3bf0c2,
    emissive: new THREE.Color('#28e8b6'),
    emissiveIntensity: 1.9,
    roughness: 0.24,
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 18), leverMat);
  wheel.position.set(0, 1.72, 0.16);
  leverGroup.add(wheel);

  const spokeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.92, 6);
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = (s * Math.PI) / 3;
    spoke.position.set(0, 1.72, 0.16);
    leverGroup.add(spoke);
  }
  const valveHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10), brassMat);
  valveHub.rotation.x = Math.PI / 2;
  valveHub.position.set(0, 1.72, 0.16);
  leverGroup.add(valveHub);

  const leverLight = new THREE.PointLight('#2ee8b8', 2.6, 13, 1.4);
  leverLight.position.set(0, 1.85, 0.4);
  leverLight.visible = extraPointLights;
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);

  group.add(leverGroup);

  return { group, doorLeft, doorRight, leverGroup, leverMat, leverLight };
}

/**
 * Organic Chapter 3 pickup: a coiled calcified Luminous Nautilus / Sea-Amber Conch Shell
 * cradling a bioluminescent sea-pearl and delicate sea-moss blades (zero geometric shards).
 */
export function createDebrisScrapRig(
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const shellMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0xebd7b7,
        emissive: new THREE.Color('#2a4542'),
        emissiveIntensity: 0.25,
        roughness: 0.36,
        metalness: 0.04,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xebd7b7,
        emissive: new THREE.Color('#2a4542'),
        emissiveIntensity: 0.25,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
        iridescence: 0.72,
        iridescenceIOR: 1.38,
      });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xc27b53,
    roughness: 0.46,
    metalness: 0.02,
  });

  const pearlCoreMat = new THREE.MeshStandardMaterial({
    color: 0xb8fff3,
    emissive: new THREE.Color('#34ecd2'),
    emissiveIntensity: 1.75,
    roughness: 0.16,
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x226952,
    emissive: new THREE.Color('#0f382d'),
    emissiveIntensity: 0.25,
    roughness: 0.78,
  });

  // Helical nautilus whorl built from 8 tapered organic chambers
  const whorl = new THREE.Group();
  const chamberGeo = new THREE.SphereGeometry(0.24, lowQuality ? 10 : 14, lowQuality ? 8 : 12);
  const ridgeGeo = new THREE.SphereGeometry(0.25, lowQuality ? 8 : 12, lowQuality ? 6 : 10);

  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const angle = t * Math.PI * 1.75 - 0.6;
    const radius = 0.06 + t * 0.34;
    const scale = 0.28 + t * 0.85;

    const chamber = new THREE.Mesh(chamberGeo, shellMat);
    chamber.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius + 0.06,
      0,
    );
    chamber.scale.set(scale * 0.92, scale * 1.08, scale * 0.78);
    chamber.rotation.z = angle + 0.35;
    whorl.add(chamber);

    if (i > 1) {
      const ridge = new THREE.Mesh(ridgeGeo, stripeMat);
      ridge.position.copy(chamber.position);
      ridge.scale.set(scale * 0.96, scale * 0.22, scale * 0.82);
      ridge.rotation.z = angle + 0.45;
      whorl.add(ridge);
    }
  }

  // Softly glowing bioluminescent sea-pearl & shared anemone tendrils nestled in the shell aperture
  const pearlCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, lowQuality ? 10 : 14, lowQuality ? 8 : 12),
    pearlCoreMat,
  );
  pearlCore.position.set(0.36, -0.08, 0.12);
  whorl.add(pearlCore);

  const apertureBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.028, 6, 14),
    stripeMat,
  );
  apertureBezel.position.set(0.36, -0.08, 0.12);
  whorl.add(apertureBezel);

  const tendrilGeo = new THREE.ConeGeometry(0.032, 0.19, 6);
  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    const tendril = new THREE.Mesh(tendrilGeo, pearlCoreMat);
    tendril.position.set(
      0.36 + Math.cos(pa) * 0.09,
      -0.08 + Math.sin(pa) * 0.09,
      0.2,
    );
    tendril.rotation.set(Math.PI / 2 + Math.sin(pa) * 0.35, 0, Math.cos(pa) * 0.35);
    whorl.add(tendril);
  }

  // Delicate sea-moss frond blades embracing the bottom of the shell (shared geo)
  const bladeGeo = new THREE.ConeGeometry(0.075, 0.42, 6);
  const sides = [-1, 1];
  for (let s = 0; s < sides.length; s++) {
    const side = sides[s];
    const blade = new THREE.Mesh(bladeGeo, mossMat);
    blade.position.set(side * 0.24, -0.34, -0.06);
    blade.rotation.z = side * -0.45;
    blade.rotation.x = 0.22;
    whorl.add(blade);
  }

  whorl.rotation.x = -0.22;
  whorl.rotation.y = 0.35;
  group.add(whorl);

  const glow = new THREE.PointLight('#3ae8d0', 1.15, 7.5, 1.5);
  glow.position.set(0.2, 0.12, 0.28);
  glow.visible = extraPointLights;
  glow.userData.isSecondaryLight = true;
  group.add(glow);

  return group;
}

export function createMantaFallbackRig(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x163847,
    emissive: new THREE.Color('#185e68'),
    emissiveIntensity: 0.42,
    roughness: 0.38,
    metalness: 0.06,
    clearcoat: 0.58,
    clearcoatRoughness: 0.18,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xa6e8f0,
    emissive: new THREE.Color('#2ca8b8'),
    emissiveIntensity: 0.45,
    roughness: 0.42,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), bodyMat);
  body.scale.set(1.22, 0.3, 1.5);
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), bellyMat);
  belly.scale.set(1.08, 0.18, 1.25);
  belly.position.y = -0.12;
  group.add(belly);

  // Beveled hydrofoil manta wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.95);
  wingShape.quadraticCurveTo(2.4, 0.55, 4.35, -0.92);
  wingShape.quadraticCurveTo(1.85, -0.92, 0, -1.12);
  wingShape.quadraticCurveTo(-1.85, -0.92, -4.35, -0.92);
  wingShape.quadraticCurveTo(-2.4, 0.55, 0, 0.95);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, bodyMat);
  group.add(wings);

  // Anterior cephalic horn lobes flanking the feeding mouth + ventral gill arch ribs + dorsal chevron glow marks
  const hornGeo = new THREE.ConeGeometry(0.16, 0.72, 7);
  hornGeo.rotateX(Math.PI / 2);
  const gillGeo = new THREE.CapsuleGeometry(0.025, 0.45, 3, 5);
  gillGeo.rotateZ(Math.PI / 2);
  const chevronGeo = new THREE.SphereGeometry(0.14, 8, 6);
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, bodyMat);
    horn.position.set(side * 0.56, 0.02, 1.48);
    horn.rotation.y = side * -0.14;
    group.add(horn);

    const mark = new THREE.Mesh(chevronGeo, bellyMat);
    mark.scale.set(1.6, 0.25, 0.9);
    mark.position.set(side * 0.82, 0.18, 0.25);
    mark.rotation.y = side * 0.45;
    group.add(mark);
  }
  for (let g = 0; g < 3; g++) {
    const gill = new THREE.Mesh(gillGeo, bellyMat);
    gill.position.set(0, -0.22, 0.35 - g * 0.24);
    group.add(gill);
  }

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 3.2, 7), bodyMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -2.25;
  group.add(tail);

  return group;
}

// --- Chapter 4: «Кладбище левиафанов» (Leviathan Graveyard, 280–480 m) ---

export function createLeviathanSkeletonSet(lowQuality = false): THREE.Group {
  const group = new THREE.Group();

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xb7c4be,
    roughness: 0.84,
    metalness: 0.04,
    emissive: new THREE.Color('#10282b'),
    emissiveIntensity: 0.22,
  });
  const agedBoneMat = new THREE.MeshStandardMaterial({
    color: 0x7b8d8a,
    roughness: 0.9,
    metalness: 0.03,
  });
  const veinMat = new THREE.MeshStandardMaterial({
    color: 0x4ae8d8,
    emissive: new THREE.Color('#1eb5a8'),
    emissiveIntensity: 0.72,
    roughness: 0.32,
  });

  // 4 colossal arched Leviathan whale ribcages framing the bone abyss
  const anchorGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const jointGeo = new THREE.CylinderGeometry(1.05, 1.05, 1.55, 8);
  const neuralSpineGeo = new THREE.ConeGeometry(0.45, 1.85, 6);
  const ribSegs = lowQuality ? 10 : 16;
  const ribRadSegs = lowQuality ? 6 : 8;
  const ribZs = [-12, -24, -38, -52];
  for (let i = 0; i < ribZs.length; i++) {
    const z = ribZs[i];
    const span = 12.8 - i * 0.45;
    const crestY = 9.4 - i * 0.35;
    const tilt = (i % 2 === 0 ? 1 : -1) * 0.08;

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * span, -4.6, 0),
        new THREE.Vector3(side * (span * 0.92), 2.8, 0.3 * side),
        new THREE.Vector3(side * (span * 0.42), crestY, -0.15),
        new THREE.Vector3(side * 0.12, crestY + 0.45, 0),
      ]);
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(ribCurve, ribSegs, 0.52, ribRadSegs, false),
        boneMat,
      );
      rib.position.set(0, -i * 0.3, z);
      rib.rotation.z = tilt;
      rib.castShadow = !lowQuality;
      rib.receiveShadow = !lowQuality;
      group.add(rib);

      // Calcified rib knuckle & barnacle cluster at seabed anchor
      const anchor = new THREE.Mesh(anchorGeo, agedBoneMat);
      anchor.position.set(side * span, -3.6 - i * 0.25, z);
      anchor.scale.set(1.2, 0.85, 1.1);
      group.add(anchor);
    }

    // Overhead dorsal vertebra joint with neural spine locking the rib pair together
    const joint = new THREE.Mesh(jointGeo, boneMat);
    joint.rotation.x = Math.PI / 2;
    joint.rotation.y = -tilt * 0.5;
    joint.position.set(0, crestY + 0.45 - i * 0.3, z);
    group.add(joint);

    const neuralSpine = new THREE.Mesh(neuralSpineGeo, agedBoneMat);
    neuralSpine.position.set(0, crestY + 1.55 - i * 0.3, z - 0.15);
    neuralSpine.rotation.x = -0.25;
    neuralSpine.rotation.z = tilt;
    group.add(neuralSpine);
  }

  // Massive sunken Sperm Whale skull & upper/lower mandible resting on the left ridge near (-6.8, floor, -43)
  const skullGroup = new THREE.Group();
  skullGroup.position.set(-7.6, -2.5, -42.5);
  skullGroup.rotation.set(0.08, 0.45, -0.14);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, lowQuality ? 10 : 14, lowQuality ? 8 : 12),
    boneMat,
  );
  cranium.scale.set(1.05, 0.88, 1.55);
  skullGroup.add(cranium);

  // Tapered sperm whale rostrum & lower jawbone creating a cavernous cradle
  const rostrum = new THREE.Mesh(new THREE.ConeGeometry(1.65, 6.2, 8), boneMat);
  rostrum.rotation.x = Math.PI / 2;
  rostrum.scale.set(1.1, 1.0, 0.52);
  rostrum.position.set(0, 0.45, 3.6);
  skullGroup.add(rostrum);

  const jaw = new THREE.Mesh(new THREE.ConeGeometry(1.05, 5.4, 7), agedBoneMat);
  jaw.rotation.x = Math.PI / 2 + 0.24;
  jaw.scale.set(0.85, 1.0, 0.42);
  jaw.position.set(0, -0.75, 3.2);
  skullGroup.add(jaw);

  // Subtle glowing abyssal vein & fossilized orbital eye rings along the cranium
  const vein = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), veinMat);
  vein.position.set(0.9, 1.15, 0.8);
  skullGroup.add(vein);

  const orbitalRingGeo = new THREE.TorusGeometry(0.68, 0.14, 6, 12);
  const orbitalSides = [-1, 1];
  for (let o = 0; o < orbitalSides.length; o++) {
    const orbit = new THREE.Mesh(orbitalRingGeo, agedBoneMat);
    orbit.rotation.y = Math.PI / 2;
    orbit.position.set(orbitalSides[o] * 2.15, 0.18, 1.45);
    skullGroup.add(orbit);
  }

  // Partially buried spinal column vertebrae trailing behind the skull
  const vertGeo = new THREE.CylinderGeometry(0.82, 0.86, 0.92, 8);
  for (let v = 0; v < 7; v++) {
    const vert = new THREE.Mesh(vertGeo, agedBoneMat);
    const vScale = 1 - v * 0.06;
    vert.scale.set(vScale, 1, vScale);
    vert.rotation.x = Math.PI / 2 + 0.06;
    vert.position.set(-v * 0.55, -0.45 - v * 0.08, -3.4 - v * 1.55);
    vert.rotation.y = v * 0.1;
    skullGroup.add(vert);
  }

  group.add(skullGroup);
  freezeStaticSubtree(group);
  return group;
}

export function createBoneShelterRig(
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xaab8b3,
    roughness: 0.85,
    metalness: 0.03,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x1c4a46,
    roughness: 0.88,
  });
  const sporeMat = new THREE.MeshStandardMaterial({
    color: 0x7effeb,
    emissive: new THREE.Color('#28e6cf'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Calcified vertebra base ring seated flush on the abyssal floor
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 0.85, 10), mossMat);
  base.position.y = -0.78;
  group.add(base);
  const vertebraCollar = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.22, 6, 16), boneMat);
  vertebraCollar.rotation.x = Math.PI / 2;
  vertebraCollar.position.y = -0.42;
  group.add(vertebraCollar);

  // Hollow whale-vertebra sanctuary ribs curving into a bone canopy (shared geos)
  const ribCount = 6;
  const boneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.25, -0.55, 0),
    new THREE.Vector3(2.38, 1.25, 0),
    new THREE.Vector3(0.95, 2.55, 0),
  ]);
  const sharedBoneArchGeo = new THREE.TubeGeometry(boneCurve, lowQuality ? 8 : 11, 0.28, 7, false);
  const sharedSporeBulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const boneArch = new THREE.Mesh(sharedBoneArchGeo, boneMat);
    boneArch.rotation.y = -a;
    boneArch.castShadow = !lowQuality;
    boneArch.receiveShadow = !lowQuality;
    group.add(boneArch);

    const bulb = new THREE.Mesh(sharedSporeBulbGeo, sporeMat);
    bulb.position.set(Math.cos(a) * 1.4, 1.35, Math.sin(a) * 1.4);
    group.add(bulb);
  }

  const safeGlow = new THREE.PointLight('#2ee6d0', 0.85, 8.5, 1.6);
  safeGlow.position.set(0, 0.8, 0);
  safeGlow.visible = extraPointLights;
  safeGlow.userData.isSecondaryLight = true;
  group.add(safeGlow);

  return group;
}

export interface CriticCrabsRig {
  group: THREE.Group;
  claws: THREE.Mesh[];
  crabs: ArticulatedCrabUnit[];
  beaconLight: THREE.PointLight;
}

export function createCriticCrabsRig(
  extraPointLights = true,
  carapaceTex?: PBRSurfaceTextures,
): CriticCrabsRig {
  const group = new THREE.Group();
  const claws: THREE.Mesh[] = [];
  const crabs: ArticulatedCrabUnit[] = [];

  const perchMat = new THREE.MeshStandardMaterial({
    color: 0x9aa8a4,
    roughness: 0.86,
  });
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x576780,
    map: carapaceTex?.map ?? null,
    normalMap: carapaceTex?.normalMap ?? null,
    roughnessMap: carapaceTex?.roughnessMap ?? null,
    roughness: 0.42,
    metalness: 0.16,
    clearcoat: 0.5,
    emissive: new THREE.Color('#132236'),
    emissiveIntensity: 0.25,
  });
  const crabMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97352,
    map: carapaceTex?.map ?? null,
    normalMap: carapaceTex?.normalMap ?? null,
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.55,
  });
  applySubsurfaceFresnelSkin(crabMat, '#ff9f78', 0.3);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe8c468,
    roughness: 0.26,
    metalness: 0.82,
    emissive: new THREE.Color('#664810'),
    emissiveIntensity: 0.35,
  });

  // Fossilized whale vertebra lectern platform with carved brass trim ring
  const lectern = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.25, 1.9, 10), perchMat);
  lectern.position.y = -1.2;
  group.add(lectern);
  const lecternRim = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.055, 6, 18), brassMat);
  lecternRim.rotation.x = Math.PI / 2;
  lecternRim.position.y = -0.26;
  group.add(lecternRim);

  // Coiled calcified nautilus shell for Critic Crabs
  const nautilusPts = [
    new THREE.Vector2(0.02, 0.68),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.32, 0.24),
    new THREE.Vector2(0.45, -0.02),
    new THREE.Vector2(0.48, -0.32),
    new THREE.Vector2(0.4, -0.46),
  ];
  const nautilusGeo = new THREE.LatheGeometry(nautilusPts, 14);
  const nautilusRibGeo = new THREE.TorusGeometry(0.4, 0.042, 6, 14);

  const pairConfigs = [
    { x: -0.58, y: 0.05, z: 0.12, scale: 1.02, ry: 0.28 },
    { x: 0.65, y: -0.08, z: -0.05, scale: 0.94, ry: -0.32 },
  ];

  for (let idx = 0; idx < pairConfigs.length; idx++) {
    const cfg = pairConfigs[idx];
    const crab = new THREE.Group();
    crab.position.set(cfg.x, cfg.y, cfg.z);
    crab.rotation.y = cfg.ry;
    crab.scale.setScalar(cfg.scale);

    const { unit, clawMeshes } = buildArticulatedCrabSubparts(
      crab,
      crabMat,
      '#576780',
      '#a6fff4',
    );
    claws.push(...clawMeshes);
    crabs.push(unit);

    // Ornate ribbed calcified conch cap with brass rib collars
    const shell = new THREE.Mesh(nautilusGeo, shellMat);
    shell.rotation.x = -0.54;
    shell.position.set(0, 0.24, -0.22);
    const rib = new THREE.Mesh(nautilusRibGeo, brassMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = -0.14;
    shell.add(rib);
    unit.bodyGroup.add(shell);

    // Brass monocle + chain on left Critic Crab & gesturing brass spyglass + critique scroll on right crab
    if (idx === 0) {
      const monocle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 14), brassMat);
      monocle.position.set(0.15, 0.24, 0.31);
      unit.headPivot.add(monocle);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.015, 12),
        new THREE.MeshPhysicalMaterial({
          color: 0xc2fff8,
          roughness: 0.08,
          transparent: true,
          opacity: 0.42,
        }),
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0.15, 0.24, 0.31);
      unit.headPivot.add(lens);
    } else {
      const spyglass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.064, 0.38, 8), brassMat);
      spyglass.rotation.x = Math.PI / 2.4;
      spyglass.position.set(0, 0.06, 0.18);
      unit.arms[0].wrist.add(spyglass);

      const scrollMat = new THREE.MeshStandardMaterial({ color: 0xe8dec2, roughness: 0.72 });
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), scrollMat);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(0, 0.02, 0.14);
      unit.arms[1].wrist.add(scroll);
    }

    group.add(crab);
  }

  const beaconLight = new THREE.PointLight('#45f0df', 2.1, 14, 1.45);
  beaconLight.position.set(0, 0.95, 0.5);
  beaconLight.visible = extraPointLights;
  beaconLight.userData.isSecondaryLight = true;
  group.add(beaconLight);

  return { group, claws, crabs, beaconLight };
}

export function createWhaleContainerRig(
  lowQuality = false,
  extraPointLights = true,
): THREE.Group {
  const group = new THREE.Group();

  const cradleBoneMat = new THREE.MeshStandardMaterial({
    color: 0xb6c4bd,
    roughness: 0.76,
    metalness: 0.05,
  });
  const glassMat = lowQuality
    ? new THREE.MeshStandardMaterial({
        color: 0x8efcf0,
        emissive: new THREE.Color('#28d8c8'),
        emissiveIntensity: 0.55,
        roughness: 0.2,
        transparent: true,
        opacity: 0.62,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x9efcf2,
        emissive: new THREE.Color('#28d8c8'),
        emissiveIntensity: 0.42,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 0.9,
        iridescence: 0.75,
        transparent: true,
        opacity: 0.68,
      });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xd8fffb,
    emissive: new THREE.Color('#3cf5e2'),
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });

  const brassCollarMat = new THREE.MeshStandardMaterial({
    color: 0xc2934e,
    roughness: 0.34,
    metalness: 0.76,
  });

  // Sculpted organic bone-and-brass resonance capsule
  const vial = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.56, 6, 12), glassMat);
  group.add(vial);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), coreMat);
  core.scale.set(0.95, 1.35, 0.95);
  group.add(core);

  // Brass equatorial pressure belt + shared bone cradle ribs
  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.04, 6, 16), brassCollarMat);
  waistBelt.rotation.x = Math.PI / 2;
  group.add(waistBelt);

  const ribGeo = new THREE.CylinderGeometry(0.05, 0.065, 0.85, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, cradleBoneMat);
    rib.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
    rib.rotation.z = Math.cos(a) * 0.16;
    rib.rotation.x = Math.sin(a) * -0.16;
    group.add(rib);
  }

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 12), cradleBoneMat);
  capTop.position.y = 0.46;
  group.add(capTop);

  const capFinial = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.038, 6, 12), brassCollarMat);
  capFinial.rotation.x = Math.PI / 2;
  capFinial.position.y = 0.56;
  group.add(capFinial);

  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.16, 12), cradleBoneMat);
  capBot.position.y = -0.46;
  group.add(capBot);

  const light = new THREE.PointLight('#45f5e6', 2.4, 14, 1.4);
  light.position.set(0, 0.3, 0.2);
  light.visible = extraPointLights;
  light.userData.isSecondaryLight = true;
  group.add(light);

  return group;
}

export interface CharybdisGateRig {
  group: THREE.Group;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
}

export function createCharybdisGateRig(
  rustedTex: PBRSurfaceTextures,
  woodTex: PBRSurfaceTextures,
  extraPointLights = true,
): CharybdisGateRig {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x32424b,
    map: rustedTex.map,
    normalMap: rustedTex.normalMap,
    roughnessMap: rustedTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.48,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0x9aa8a3,
    roughness: 0.84,
    metalness: 0.04,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x453d34,
    map: woodTex.map,
    normalMap: woodTex.normalMap,
    roughness: 0.86,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2934e,
    roughness: 0.34,
    metalness: 0.76,
  });

  // Twin flanking whalebone & basalt canyon buttresses (shared geometries)
  const buttressRockGeo = new THREE.DodecahedronGeometry(4.7, 1);
  const tuskGeo = new THREE.ConeGeometry(0.9, 7.6, 8);
  const buttressXs = [-8.6, 8.6];
  for (let idx = 0; idx < buttressXs.length; idx++) {
    const px = buttressXs[idx];
    const pillar = new THREE.Mesh(buttressRockGeo, ironMat);
    pillar.scale.set(1.3, 1.25, 0.75);
    pillar.position.set(px, -0.2, 0);
    pillar.rotation.set(0.18 * idx, 0.55 * idx, 0.1);
    group.add(pillar);

    const tusk = new THREE.Mesh(tuskGeo, boneMat);
    tusk.position.set(px + (idx === 0 ? 1.8 : -1.8), 3.6, 0.25);
    tusk.rotation.z = idx === 0 ? -0.45 : 0.45;
    group.add(tusk);
  }

  // Overhead Charybdis Crane beam, pulley wheel & glowing hydrothermal guide lantern
  const beam = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.65, 0.85), ironMat);
  beam.position.set(0, 6.4, 0.1);
  beam.rotation.z = -0.08;
  group.add(beam);

  const cranePulley = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 6, 14), brassMat);
  cranePulley.position.set(0, 5.55, 0.35);
  group.add(cranePulley);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x9efff5,
      emissive: new THREE.Color('#2ef0dc'),
      emissiveIntensity: 1.9,
      roughness: 0.22,
    }),
  );
  lantern.position.set(0, 6.1, 0.55);
  group.add(lantern);

  // Heavy bone-and-iron sluice doors blocking z = -62 (shared curved whale-rib arches & cross-straps)
  const doorLeft = new THREE.Group();
  const doorRight = new THREE.Group();
  const slabGeo = new THREE.BoxGeometry(5.2, 8.4, 1.2);
  const strapGeo = new THREE.BoxGeometry(5.05, 0.36, 1.32);
  const ribArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, -2.1, 0),
    new THREE.Vector3(0.24, 1.6, 0.16),
    new THREE.Vector3(-0.14, 5.3, 0),
  ]);
  const sharedWhaleRibGeo = new THREE.TubeGeometry(ribArchCurve, 10, 0.24, 7, false);

  const buildGateHalf = (target: THREE.Group, sign: number) => {
    const slab = new THREE.Mesh(slabGeo, timberMat);
    slab.position.set(0, 1.6, 0);
    target.add(slab);

    for (let s = 0; s < 2; s++) {
      const strap = new THREE.Mesh(strapGeo, brassMat);
      strap.position.set(0, s === 0 ? -0.45 : 3.65, 0);
      target.add(strap);
    }

    for (let k = -1; k <= 1; k++) {
      const whaleRibBar = new THREE.Mesh(sharedWhaleRibGeo, boneMat);
      whaleRibBar.position.set(k * 1.45, 0, sign * 0.55);
      whaleRibBar.rotation.z = k * 0.12;
      target.add(whaleRibBar);
    }
  };

  buildGateHalf(doorLeft, -1);
  buildGateHalf(doorRight, 1);
  doorLeft.position.set(-2.55, 0, 0);
  doorRight.position.set(2.55, 0, 0);
  group.add(doorLeft, doorRight);

  // Interactive Charybdis Crane Lever Pedestal at front-right (4.2, floor, -59.2 -> local +2.8)
  const leverGroup = new THREE.Group();
  leverGroup.position.set(4.2, -1.6, 2.8);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.5, 10), ironMat);
  pedestal.position.y = 0.75;
  leverGroup.add(pedestal);

  const leverMat = new THREE.MeshStandardMaterial({
    color: 0x62fff0,
    emissive: new THREE.Color('#2ef0dc'),
    emissiveIntensity: 1.9,
    roughness: 0.22,
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 18), leverMat);
  wheel.position.set(0, 1.72, 0.16);
  leverGroup.add(wheel);

  const spokeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.92, 6);
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = (s * Math.PI) / 3;
    spoke.position.set(0, 1.72, 0.16);
    leverGroup.add(spoke);
  }
  const valveHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10), brassMat);
  valveHub.rotation.x = Math.PI / 2;
  valveHub.position.set(0, 1.72, 0.16);
  leverGroup.add(valveHub);

  const leverLight = new THREE.PointLight('#2ef0dc', 2.6, 13, 1.4);
  leverLight.position.set(0, 1.85, 0.42);
  leverLight.visible = extraPointLights;
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);

  group.add(leverGroup);

  return { group, doorLeft, doorRight, leverGroup, leverMat, leverLight };
}
