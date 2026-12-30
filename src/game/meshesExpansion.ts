import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createRustedHullTextures,
  createSandTextures,
  type PBRSurfaceTextures,
  type SandTextures,
} from './textures';

function canUseCanvasTextures(): boolean {
  return typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined';
}

function mergeNormalizedParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    if (!src.getAttribute('normal')) {
      src.computeVertexNormals();
    }
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (g.getAttribute('tangent')) {
      g.deleteAttribute('tangent');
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

export interface GlacialIceShelterRig {
  group: THREE.Group;
  crystalMat: THREE.MeshStandardMaterial;
}

function createHexQuartzPrismGeometry(
  radius: number,
  height: number,
  radialSegments = 6,
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.005, 0),
    new THREE.Vector2(radius * 0.92, 0.02),
    new THREE.Vector2(radius, height * 0.24),
    new THREE.Vector2(radius * 0.78, height * 0.68),
    new THREE.Vector2(radius * 0.42, height * 0.84),
    new THREE.Vector2(0.004, height),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

export function createGlacialIceShelfSet(
  lowQuality = false,
): { group: THREE.Group; crystals: THREE.Mesh[] } {
  const group = new THREE.Group();
  const crystals: THREE.Mesh[] = [];
  const glacialTex: SandTextures | null = canUseCanvasTextures()
    ? createSandTextures(lowQuality ? 1 : 2)
    : null;

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x9cf0ff,
    emissive: 0x166485,
    emissiveIntensity: 0.52,
    roughness: 0.16,
    metalness: 0.16,
    transparent: true,
    opacity: 0.88,
  });

  const deepStrataMat = new THREE.MeshStandardMaterial({
    color: 0x357494,
    emissive: 0x0c344d,
    emissiveIntensity: 0.28,
    normalMap: glacialTex?.normalMap ?? null,
    normalScale: glacialTex ? new THREE.Vector2(0.4, 0.4) : undefined,
    roughness: 0.42,
    metalness: 0.12,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe6fbff,
    normalMap: glacialTex?.normalMap ?? null,
    normalScale: glacialTex ? new THREE.Vector2(0.26, 0.26) : undefined,
    roughnessMap: glacialTex?.roughnessMap ?? null,
    roughness: 0.68,
    metalness: 0.04,
  });

  const positions: Array<[number, number, number, number, number]> = [
    [-16.5, 11.5, -18, 1.35, 0.2],
    [17.5, 12.2, -26, 1.5, -0.3],
    [-19, 12.8, -46, 1.65, 0.45],
    [18.2, 11.8, -62, 1.45, -0.2],
    [-14.5, 11.4, -76, 1.3, 0.15],
    [14.8, 12.6, -80, 1.4, -0.4],
  ];

  // Sculpted stratified glacier floe & snow cornice (wide faceted ice ledge, no puffball sphere look)
  const snowProfile = [
    new THREE.Vector2(0.02, -0.35),
    new THREE.Vector2(2.65, -0.32),
    new THREE.Vector2(3.55, 0.05),
    new THREE.Vector2(4.15, 0.55),
    new THREE.Vector2(4.02, 1.08),
    new THREE.Vector2(3.38, 1.48),
    new THREE.Vector2(2.45, 1.72),
    new THREE.Vector2(1.15, 1.88),
    new THREE.Vector2(0.02, 1.94),
  ];
  const snowFloeGeo = new THREE.LatheGeometry(snowProfile, lowQuality ? 9 : 14);
  snowFloeGeo.computeVertexNormals();

  // Deep glacial ice strata keel beneath snow cornice + 5 beveled ice buttress ribs
  const collarParts: THREE.BufferGeometry[] = [];
  const underHullPts = [
    new THREE.Vector2(0.02, -1.75),
    new THREE.Vector2(1.15, -1.52),
    new THREE.Vector2(2.15, -1.02),
    new THREE.Vector2(2.95, -0.42),
    new THREE.Vector2(3.55, 0.12),
    new THREE.Vector2(3.25, 0.45),
    new THREE.Vector2(1.85, 0.25),
    new THREE.Vector2(0.02, -0.15),
  ];
  collarParts.push(new THREE.LatheGeometry(underHullPts, lowQuality ? 8 : 12));

  const finShape = new THREE.Shape();
  finShape.moveTo(0, -1.28);
  finShape.lineTo(1.15, -0.52);
  finShape.lineTo(1.38, 0.38);
  finShape.lineTo(0.25, 0.28);
  finShape.closePath();
  const baseFinGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: lowQuality ? 1 : 2,
  });
  baseFinGeo.translate(1.58, 0, -0.17);
  for (let f = 0; f < 5; f++) {
    const fin = baseFinGeo.clone();
    fin.rotateY((f / 5) * Math.PI * 2 + 0.28);
    collarParts.push(fin);
  }
  baseFinGeo.dispose();
  const strataCollarGeo = mergeNormalizedParts(collarParts);

  // Tapered-root hexagonal hanging glacial spire: narrow root seats UP inside the solid keel so zero flat cap protrudes
  const spirePts = [
    new THREE.Vector2(0.01, -0.55),
    new THREE.Vector2(0.76, -0.25),
    new THREE.Vector2(1.06, 0.35),
    new THREE.Vector2(0.92, 1.45),
    new THREE.Vector2(0.62, 2.75),
    new THREE.Vector2(0.28, 3.95),
    new THREE.Vector2(0.01, 4.95),
  ];
  const spireGeo = new THREE.LatheGeometry(spirePts, 6);
  spireGeo.computeVertexNormals();

  // Instanced frost crystal shards anchored cleanly inside the under-keel shoulder (18 shards total, 1 draw call)
  const frostShardGeo = createHexQuartzPrismGeometry(0.38, 1.85, 6);
  const frostInst = new THREE.InstancedMesh(frostShardGeo, iceMat, positions.length * 3);
  const _dummy = new THREE.Object3D();
  let fIdx = 0;

  for (let i = 0; i < positions.length; i++) {
    const [x, y, z, s, rot] = positions[i];
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    cluster.rotation.y = rot;
    cluster.scale.setScalar(s);
    cluster.matrixAutoUpdate = false;
    cluster.updateMatrix();

    const cap = new THREE.Mesh(snowFloeGeo, snowMat);
    cap.position.y = 0.52;
    cap.matrixAutoUpdate = false;
    cap.updateMatrix();
    cluster.add(cap);

    const strata = new THREE.Mesh(strataCollarGeo, deepStrataMat);
    strata.position.y = 0.18;
    strata.matrixAutoUpdate = false;
    strata.updateMatrix();
    cluster.add(strata);

    for (let k = 0; k < 3; k++) {
      const spire = new THREE.Mesh(spireGeo, iceMat);
      spire.rotation.x = Math.PI + (k - 1) * 0.12;
      spire.rotation.z = (k - 1) * 0.15;
      const sx = (k - 1) * 0.98;
      const sy = -0.38 - (k === 1 ? 0.18 : 0.0);
      const sz = (k % 2 === 0 ? 1 : -1) * 0.44;
      spire.position.set(sx, sy, sz);
      spire.scale.setScalar(0.84 + (k === 1 ? 0.24 : 0.04));
      cluster.add(spire);
      crystals.push(spire);

      // Perimeter frost-quartz crystal rooted inside under-keel shoulder pointing downward-outward
      const ang = rot + (k / 3) * Math.PI * 2 + i * 0.55;
      const rimR = 1.92 * s;
      _dummy.position.set(
        x + Math.cos(ang) * rimR,
        y - 0.35 * s,
        z + Math.sin(ang) * rimR,
      );
      _dummy.rotation.set(Math.PI - Math.sin(ang) * 0.28, ang, Math.cos(ang) * 0.28);
      _dummy.scale.setScalar(s * (0.78 + (k % 2) * 0.24));
      _dummy.updateMatrix();
      frostInst.setMatrixAt(fIdx++, _dummy.matrix);
    }

    group.add(cluster);
  }

  frostInst.instanceMatrix.needsUpdate = true;
  frostInst.matrixAutoUpdate = false;
  frostInst.updateMatrix();
  frostInst.computeBoundingSphere();
  group.add(frostInst);

  return { group, crystals };
}

export function createIceCaveShelterRig(
  lowQuality = false,
  extraPointLights = true,
): GlacialIceShelterRig {
  const group = new THREE.Group();
  const glacialTex: SandTextures | null = canUseCanvasTextures()
    ? createSandTextures(lowQuality ? 1 : 2)
    : null;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x8ef2ff,
    emissive: 0x1e88ab,
    emissiveIntensity: 0.66,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x2c5870,
    normalMap: glacialTex?.normalMap ?? null,
    normalScale: glacialTex ? new THREE.Vector2(0.45, 0.45) : undefined,
    roughnessMap: glacialTex?.roughnessMap ?? null,
    roughness: 0.64,
    metalness: 0.12,
  });
  const frostRimMat = new THREE.MeshStandardMaterial({
    color: 0xcbefff,
    normalMap: glacialTex?.normalMap ?? null,
    normalScale: glacialTex ? new THREE.Vector2(0.25, 0.25) : undefined,
    roughness: 0.7,
    metalness: 0.04,
  });
  const bioCoreMat = new THREE.MeshStandardMaterial({
    color: 0xbafff8,
    emissive: 0x4df5e0,
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.12,
  });

  // 1) Grounded terraced glacial slate foundation + frost ledge (LatheGeometry)
  const plinthPts = [
    new THREE.Vector2(0.02, -0.78),
    new THREE.Vector2(2.85, -0.78),
    new THREE.Vector2(2.72, -0.56),
    new THREE.Vector2(2.38, -0.44),
    new THREE.Vector2(1.92, -0.44),
    new THREE.Vector2(1.75, -0.58),
    new THREE.Vector2(0.02, -0.62),
  ];
  const plinth = new THREE.Mesh(
    new THREE.LatheGeometry(plinthPts, lowQuality ? 12 : 20),
    baseMat,
  );
  plinth.matrixAutoUpdate = false;
  plinth.updateMatrix();
  group.add(plinth);

  // 2) Sculpted 3-ribbed glacial vault arch + beveled ice-fin haunch buttresses
  const archParts: THREE.BufferGeometry[] = [];
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.32, -0.55, 0.72),
    new THREE.Vector3(-1.82, 1.85, 0.18),
    new THREE.Vector3(0, 2.86, -0.32),
    new THREE.Vector3(1.82, 1.85, 0.18),
    new THREE.Vector3(2.32, -0.55, 0.72),
  ]);
  archParts.push(
    new THREE.TubeGeometry(mainCurve, lowQuality ? 14 : 24, 0.56, lowQuality ? 6 : 9, false),
  );

  for (let side = -1; side <= 1; side += 2) {
    const flankCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 2.48, -0.58, -0.55),
      new THREE.Vector3(side * 1.92, 1.52, -0.82),
      new THREE.Vector3(side * 0.25, 2.68, -0.55),
    ]);
    archParts.push(
      new THREE.TubeGeometry(flankCurve, lowQuality ? 10 : 16, 0.38, lowQuality ? 5 : 8, false),
    );
  }

  // Keystone crown collar ring around apex
  const crownCollar = new THREE.TorusGeometry(0.68, 0.14, 6, lowQuality ? 10 : 16);
  crownCollar.rotateX(Math.PI * 0.35);
  crownCollar.translate(0, 2.75, -0.34);
  archParts.push(crownCollar);

  const grottoVault = new THREE.Mesh(mergeNormalizedParts(archParts), baseMat);
  grottoVault.matrixAutoUpdate = false;
  grottoVault.updateMatrix();
  group.add(grottoVault);

  // Snowpack crest & beveled buttress fins sheathing the arch shoulders
  const snowParts: THREE.BufferGeometry[] = [];
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.95, 1.58, 0.24),
    new THREE.Vector3(-1.05, 2.72, -0.08),
    new THREE.Vector3(0, 3.16, -0.32),
    new THREE.Vector3(1.05, 2.72, -0.08),
    new THREE.Vector3(1.95, 1.58, 0.24),
  ]);
  snowParts.push(
    new THREE.TubeGeometry(crestCurve, lowQuality ? 10 : 18, 0.36, lowQuality ? 6 : 8, false),
  );
  const buttressShape = new THREE.Shape();
  buttressShape.moveTo(0, -0.56);
  buttressShape.lineTo(0.86, -0.56);
  buttressShape.lineTo(0.55, 1.18);
  buttressShape.lineTo(0.08, 1.35);
  buttressShape.closePath();
  const baseButtress = new THREE.ExtrudeGeometry(buttressShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: lowQuality ? 1 : 2,
  });
  baseButtress.translate(0, 0, -0.17);
  for (let side = -1; side <= 1; side += 2) {
    const bMesh = baseButtress.clone();
    if (side < 0) bMesh.rotateY(Math.PI);
    bMesh.translate(side * 1.92, 0.05, 0.42);
    snowParts.push(bMesh);
  }
  baseButtress.dispose();
  const frostCowl = new THREE.Mesh(mergeNormalizedParts(snowParts), frostRimMat);
  frostCowl.matrixAutoUpdate = false;
  frostCowl.updateMatrix();
  group.add(frostCowl);

  // 3) Instanced hexagonal quartz spire clusters flanking ONLY the left/right haunch walls (keeps swim-through doorway wide open)
  const shardGeo = createHexQuartzPrismGeometry(0.34, 1.78, 6);
  const shardCount = 10;
  const shardInst = new THREE.InstancedMesh(shardGeo, crystalMat, shardCount);
  const _dummy = new THREE.Object3D();
  for (let i = 0; i < shardCount; i++) {
    const side = i < 5 ? -1 : 1;
    const localIdx = i % 5;
    const zOff = THREE.MathUtils.lerp(-0.95, 1.05, localIdx / 4);
    const xOff = side * (2.08 + (localIdx % 2) * 0.24);
    const yOff = -0.45 + (localIdx === 2 ? 0.18 : 0.0);
    _dummy.position.set(xOff, yOff, zOff);
    _dummy.rotation.set(
      (localIdx - 2) * 0.14,
      side > 0 ? 0.4 : -0.4,
      -side * (0.28 + (localIdx % 2) * 0.14),
    );
    _dummy.scale.setScalar(0.74 + ((localIdx + 1) % 3) * 0.22);
    _dummy.updateMatrix();
    shardInst.setMatrixAt(i, _dummy.matrix);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  shardInst.matrixAutoUpdate = false;
  shardInst.updateMatrix();
  shardInst.computeBoundingSphere();
  group.add(shardInst);

  // 4) Hanging inner ceiling icicles + apex bioluminescent heart shard (1 InstancedMesh + 1 core)
  const icicleGeo = createHexQuartzPrismGeometry(0.15, 0.85, 6);
  const icicleCount = 6;
  const icicleInst = new THREE.InstancedMesh(icicleGeo, crystalMat, icicleCount);
  for (let i = 0; i < icicleCount; i++) {
    const t01 = (i + 0.5) / icicleCount;
    const ix = THREE.MathUtils.lerp(-1.48, 1.48, t01);
    const iy = 2.48 - Math.abs(ix) * 0.34;
    const iz = -0.24 + (i % 2 === 0 ? 0.2 : -0.2);
    _dummy.position.set(ix, iy, iz);
    _dummy.rotation.set(Math.PI, i * 0.7, 0);
    _dummy.scale.setScalar(0.72 + (i % 2) * 0.28);
    _dummy.updateMatrix();
    icicleInst.setMatrixAt(i, _dummy.matrix);
  }
  icicleInst.instanceMatrix.needsUpdate = true;
  icicleInst.matrixAutoUpdate = false;
  icicleInst.updateMatrix();
  icicleInst.computeBoundingSphere();
  group.add(icicleInst);

  const coreShard = new THREE.Mesh(
    createHexQuartzPrismGeometry(0.24, 0.78, 6),
    bioCoreMat,
  );
  coreShard.position.set(0, 2.82, -0.34);
  coreShard.rotation.x = Math.PI;
  coreShard.matrixAutoUpdate = false;
  coreShard.updateMatrix();
  group.add(coreShard);

  if (extraPointLights) {
    const glow = new THREE.PointLight(0x7beeff, 1.75, 13, 2);
    glow.position.set(0, 1.65, -0.1);
    glow.userData.isSecondaryLight = true;
    group.add(glow);
  }

  return { group, crystalMat };
}

export interface BorisBathyscapheRig {
  group: THREE.Group;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
  propeller: THREE.Group;
  hatchDoor: THREE.Mesh;
}

export function createBorisBathyscapheRig(
  lowQuality = false,
  extraPointLights = true,
): BorisBathyscapheRig {
  const group = new THREE.Group();
  const hullTex: PBRSurfaceTextures | null = canUseCanvasTextures()
    ? createRustedHullTextures(lowQuality ? 1 : 2)
    : null;

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9994e,
    roughness: 0.34,
    metalness: 0.78,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: hullTex ? new THREE.Vector2(0.28, 0.28) : undefined,
  });
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x2a4f66,
    map: hullTex?.map ?? null,
    normalMap: hullTex?.normalMap ?? null,
    roughnessMap: hullTex?.roughnessMap ?? null,
    roughness: 0.56,
    metalness: 0.44,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1d303d,
    roughness: 0.62,
    metalness: 0.68,
    normalMap: hullTex?.normalMap ?? null,
    normalScale: hullTex ? new THREE.Vector2(0.35, 0.35) : undefined,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9ef9ff,
    emissive: 0x3ef2e0,
    emissiveIntensity: 0.92,
    roughness: 0.12,
    metalness: 0.16,
  });

  // 1) Multi-stepped bathysphere bell hull (LatheGeometry with pressure ribs + flange seat)
  const hullPts = [
    new THREE.Vector2(0.01, -1.68),
    new THREE.Vector2(1.05, -1.58),
    new THREE.Vector2(1.52, -1.32),
    new THREE.Vector2(1.62, -1.16),
    new THREE.Vector2(1.94, -0.62),
    new THREE.Vector2(2.04, -0.14),
    new THREE.Vector2(2.12, 0.0),
    new THREE.Vector2(2.04, 0.14),
    new THREE.Vector2(1.98, 0.52),
    new THREE.Vector2(1.68, 1.18),
    new THREE.Vector2(1.25, 1.56),
    new THREE.Vector2(0.95, 1.72),
    new THREE.Vector2(0.95, 1.88),
    new THREE.Vector2(0.01, 1.94),
  ];
  const hull = new THREE.Mesh(
    new THREE.LatheGeometry(hullPts, lowQuality ? 14 : 24),
    hullMat,
  );
  hull.rotation.z = 0.12;
  hull.matrixAutoUpdate = false;
  hull.updateMatrix();
  group.add(hull);

  // 2) Twin heavy landing sled runners + crossbeams (TubeGeometry)
  const runnerGeoParts: THREE.BufferGeometry[] = [];
  for (let side = -1; side <= 1; side += 2) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.35, -1.86, 1.65),
      new THREE.Vector3(side * 1.35, -1.96, 0.8),
      new THREE.Vector3(side * 1.35, -1.96, -0.8),
      new THREE.Vector3(side * 1.35, -1.86, -1.65),
    ]);
    runnerGeoParts.push(new THREE.TubeGeometry(curve, lowQuality ? 10 : 16, 0.12, 8, false));
    for (let strut = -1; strut <= 1; strut += 2) {
      const s = new THREE.CylinderGeometry(0.09, 0.11, 0.72, 8);
      s.translate(side * 1.24, -1.62, strut * 0.85);
      runnerGeoParts.push(s);
    }
  }
  const sledMesh = new THREE.Mesh(mergeNormalizedParts(runnerGeoParts), darkIronMat);
  sledMesh.rotation.z = 0.12;
  sledMesh.matrixAutoUpdate = false;
  sledMesh.updateMatrix();
  group.add(sledMesh);

  // 3) Equatorial pressure flange + sculpted view porthole collar + side floodlight pods
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.08, 0.14, 10, lowQuality ? 18 : 30),
    brassMat,
  );
  ring.rotation.x = Math.PI / 2;
  ring.rotation.y = -0.12;
  ring.matrixAutoUpdate = false;
  ring.updateMatrix();
  group.add(ring);

  const portholeCollarPts = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.18),
    new THREE.Vector2(0.68, 0.28),
    new THREE.Vector2(0.58, 0.28),
    new THREE.Vector2(0.56, 0.05),
  ];
  const portholeCollar = new THREE.Mesh(
    new THREE.LatheGeometry(portholeCollarPts, lowQuality ? 14 : 22),
    brassMat,
  );
  portholeCollar.rotation.x = Math.PI / 2;
  portholeCollar.position.set(0, 0.25, 1.88);
  portholeCollar.matrixAutoUpdate = false;
  portholeCollar.updateMatrix();
  group.add(portholeCollar);

  // Protective cross-grille over porthole glass
  const grilleParts: THREE.BufferGeometry[] = [];
  for (let gIdx = 0; gIdx < 2; gIdx++) {
    const bar = new THREE.CylinderGeometry(0.032, 0.032, 1.24, 6);
    bar.rotateZ(gIdx === 0 ? Math.PI / 4 : -Math.PI / 4);
    bar.translate(0, 0.25, 2.13);
    grilleParts.push(bar);
  }
  const grilleMesh = new THREE.Mesh(mergeNormalizedParts(grilleParts), darkIronMat);
  grilleMesh.matrixAutoUpdate = false;
  grilleMesh.updateMatrix();
  group.add(grilleMesh);

  const portholeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, lowQuality ? 12 : 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    glassMat,
  );
  portholeGlass.rotation.x = Math.PI / 2;
  portholeGlass.position.set(0, 0.25, 1.9);
  portholeGlass.matrixAutoUpdate = false;
  portholeGlass.updateMatrix();
  group.add(portholeGlass);

  // Copper hydraulic conduit curving up to the top pressure hatch
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.85, 0.15, 0.8),
    new THREE.Vector3(1.72, 1.12, 0.55),
    new THREE.Vector3(0.98, 1.72, 0.22),
    new THREE.Vector3(0.52, 1.88, 0.0),
  ]);
  const conduit = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, lowQuality ? 10 : 16, 0.065, 8, false),
    brassMat,
  );
  conduit.matrixAutoUpdate = false;
  conduit.updateMatrix();
  group.add(conduit);

  // 4) InstancedMesh rivets (20 around equatorial ring + 12 around porthole collar)
  const rivetGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const eqRivets = lowQuality ? 14 : 20;
  const portRivets = lowQuality ? 8 : 12;
  const rivetsInst = new THREE.InstancedMesh(rivetGeo, brassMat, eqRivets + portRivets);
  const rivetObj = new THREE.Object3D();
  let rIdx = 0;
  for (let i = 0; i < eqRivets; i++) {
    const a = (i / eqRivets) * Math.PI * 2;
    const rx = Math.cos(a) * 2.15;
    const rz = Math.sin(a) * 2.15;
    rivetObj.position.set(rx * Math.cos(0.12), rx * Math.sin(0.12) + 0.02, rz);
    rivetObj.rotation.set(0, 0, 0);
    rivetObj.scale.setScalar(1);
    rivetObj.updateMatrix();
    rivetsInst.setMatrixAt(rIdx++, rivetObj.matrix);
  }
  for (let i = 0; i < portRivets; i++) {
    const a = (i / portRivets) * Math.PI * 2;
    rivetObj.position.set(Math.cos(a) * 0.69, 0.25 + Math.sin(a) * 0.69, 2.09);
    rivetObj.scale.setScalar(0.85);
    rivetObj.updateMatrix();
    rivetsInst.setMatrixAt(rIdx++, rivetObj.matrix);
  }
  rivetsInst.instanceMatrix.needsUpdate = true;
  rivetsInst.matrixAutoUpdate = false;
  rivetsInst.updateMatrix();
  group.add(rivetsInst);

  // 5) Sculpted Kort-shrouded Side Thruster Pod (shroud & blades both aligned to local Z)
  const thrusterPodMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.52, 8),
    darkIronMat,
  );
  thrusterPodMount.rotation.z = Math.PI / 2;
  thrusterPodMount.position.set(-2.0, 0.18, 0);
  thrusterPodMount.matrixAutoUpdate = false;
  thrusterPodMount.updateMatrix();
  group.add(thrusterPodMount);

  const shroudGroup = new THREE.Group();
  shroudGroup.position.set(-2.28, 0.18, 0);
  const shroudRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.085, 8, lowQuality ? 14 : 22),
    darkIronMat,
  );
  shroudRing.matrixAutoUpdate = false;
  shroudRing.updateMatrix();
  shroudGroup.add(shroudRing);
  const shroudStrutParts: THREE.BufferGeometry[] = [];
  for (let s = 0; s < 4; s++) {
    const strut = new THREE.CylinderGeometry(0.03, 0.035, 0.65, 6);
    strut.rotateZ((s * Math.PI) / 2);
    shroudStrutParts.push(strut);
  }
  const shroudStruts = new THREE.Mesh(mergeNormalizedParts(shroudStrutParts), brassMat);
  shroudStruts.position.z = -0.16;
  shroudStruts.matrixAutoUpdate = false;
  shroudStruts.updateMatrix();
  shroudGroup.add(shroudStruts);
  group.add(shroudGroup);

  const propeller = new THREE.Group();
  propeller.position.set(-2.28, 0.18, 0);
  // Rotate propeller child sub-frame so propeller.rotation.z spins thruster naturally
  const spinnerPts = [
    new THREE.Vector2(0.01, -0.26),
    new THREE.Vector2(0.19, -0.22),
    new THREE.Vector2(0.21, 0.04),
    new THREE.Vector2(0.11, 0.26),
    new THREE.Vector2(0.01, 0.34),
  ];
  const hubGeo = new THREE.LatheGeometry(spinnerPts, 12);
  hubGeo.rotateX(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, brassMat);
  hubMesh.matrixAutoUpdate = false;
  hubMesh.updateMatrix();
  propeller.add(hubMesh);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.12);
  bladeShape.quadraticCurveTo(0.22, 0.28, 0.16, 0.56);
  bladeShape.quadraticCurveTo(0.02, 0.64, -0.14, 0.52);
  bladeShape.quadraticCurveTo(-0.18, 0.28, -0.06, 0.12);
  bladeShape.closePath();
  const baseBladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: lowQuality ? 5 : 8,
  });
  const bladeParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const bGeo = baseBladeGeo.clone();
    bGeo.rotateY(0.32); // hydrofoil pitch angle
    bGeo.rotateZ((b * Math.PI) / 2);
    bladeParts.push(bGeo);
  }
  baseBladeGeo.dispose();
  const bladesMesh = new THREE.Mesh(mergeNormalizedParts(bladeParts), brassMat);
  bladesMesh.matrixAutoUpdate = false;
  bladesMesh.updateMatrix();
  propeller.add(bladesMesh);
  group.add(propeller);

  // 6) Sculpted Top Pressure Hatch Door (merged LatheGeometry dome + locking dog wheel)
  const hatchPts = [
    new THREE.Vector2(0.01, -0.12),
    new THREE.Vector2(0.88, -0.12),
    new THREE.Vector2(0.84, 0.06),
    new THREE.Vector2(0.68, 0.16),
    new THREE.Vector2(0.32, 0.23),
    new THREE.Vector2(0.01, 0.25),
  ];
  const hatchBody = new THREE.LatheGeometry(hatchPts, lowQuality ? 12 : 20);
  const hatchRim = new THREE.TorusGeometry(0.45, 0.055, 6, 16);
  hatchRim.rotateX(Math.PI / 2);
  hatchRim.translate(0, 0.25, 0);
  const hatchBar = new THREE.CylinderGeometry(0.04, 0.04, 0.92, 6);
  hatchBar.rotateZ(Math.PI / 2);
  hatchBar.translate(0, 0.26, 0);
  const hatchDoor = new THREE.Mesh(
    mergeNormalizedParts([hatchBody, hatchRim, hatchBar]),
    brassMat,
  );
  hatchDoor.position.set(0, 1.92, 0);
  group.add(hatchDoor);

  // 7) Interactive Hatch Valve Lever Pedestal + 6-Spoked Ship's Wheel
  const leverGroup = new THREE.Group();
  leverGroup.position.set(2.4, 0.2, 1.2);
  const postPts = [
    new THREE.Vector2(0.01, -0.62),
    new THREE.Vector2(0.36, -0.62),
    new THREE.Vector2(0.28, -0.45),
    new THREE.Vector2(0.21, -0.32),
    new THREE.Vector2(0.18, 0.22),
    new THREE.Vector2(0.25, 0.34),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.01, 0.54),
  ];
  const valvePost = new THREE.Mesh(
    new THREE.LatheGeometry(postPts, lowQuality ? 10 : 16),
    brassMat,
  );
  valvePost.matrixAutoUpdate = false;
  valvePost.updateMatrix();
  leverGroup.add(valvePost);

  const leverMat = new THREE.MeshStandardMaterial({
    color: 0x3ef2e0,
    emissive: 0x26e8d4,
    emissiveIntensity: 1.5,
    roughness: 0.24,
    metalness: 0.38,
  });
  const wheelParts: THREE.BufferGeometry[] = [
    new THREE.TorusGeometry(0.54, 0.085, 8, lowQuality ? 14 : 22),
    new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10).rotateX(Math.PI / 2),
  ];
  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.CylinderGeometry(0.036, 0.042, 1.06, 6);
    spoke.rotateZ((s * Math.PI) / 3);
    wheelParts.push(spoke);
  }
  const valveWheel = new THREE.Mesh(mergeNormalizedParts(wheelParts), leverMat);
  valveWheel.position.y = 0.68;
  valveWheel.matrixAutoUpdate = false;
  valveWheel.updateMatrix();
  leverGroup.add(valveWheel);

  const leverLight = new THREE.PointLight(0x26e8d4, extraPointLights ? 2.4 : 0.8, 12, 2);
  leverLight.position.set(0, 0.88, 0.38);
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);
  group.add(leverGroup);

  return { group, leverGroup, leverMat, leverLight, propeller, hatchDoor };
}

export interface TideSchoolGateRig {
  group: THREE.Group;
  ringMeshes: THREE.Mesh[];
  ringMats: THREE.MeshStandardMaterial[];
  doorLeft: THREE.Mesh;
  doorRight: THREE.Mesh;
  duetCrystalMat: THREE.MeshStandardMaterial;
  duetLight: THREE.PointLight;
}

export function createTideSchoolGateRig(
  lowQuality = false,
  extraPointLights = true,
): TideSchoolGateRig {
  const group = new THREE.Group();
  const stoneTex: SandTextures | null = canUseCanvasTextures()
    ? createSandTextures(lowQuality ? 1 : 2)
    : null;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x2a5c6b,
    map: stoneTex?.map ?? null,
    normalMap: stoneTex?.normalMap ?? null,
    roughnessMap: stoneTex?.roughnessMap ?? null,
    normalScale: stoneTex ? new THREE.Vector2(0.45, 0.45) : undefined,
    roughness: 0.72,
    metalness: 0.14,
  });
  const carvedTrimMat = new THREE.MeshStandardMaterial({
    color: 0x458699,
    roughness: 0.48,
    metalness: 0.28,
    normalMap: stoneTex?.normalMap ?? null,
    normalScale: stoneTex ? new THREE.Vector2(0.3, 0.3) : undefined,
  });
  const coralTrimMat = new THREE.MeshStandardMaterial({
    color: 0x52e0c8,
    emissive: 0x157a6e,
    emissiveIntensity: 0.62,
    roughness: 0.32,
    metalness: 0.22,
  });

  // 1) Stepped limestone plinth pillars flanking the school gate (LatheGeometry)
  const plinthPts = [
    new THREE.Vector2(0.01, -1.6),
    new THREE.Vector2(1.42, -1.6),
    new THREE.Vector2(1.36, -1.05),
    new THREE.Vector2(1.12, -0.78),
    new THREE.Vector2(0.95, 0.35),
    new THREE.Vector2(1.18, 0.68),
    new THREE.Vector2(0.84, 0.92),
    new THREE.Vector2(0.01, 0.95),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPts, lowQuality ? 10 : 16);
  for (let side = -1; side <= 1; side += 2) {
    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.set(side * 5.2, 0.0, 0);
    plinth.matrixAutoUpdate = false;
    plinth.updateMatrix();
    group.add(plinth);
  }

  // 2) Grand sculpted main archway + inner grooved rib + wrapping coral vines
  const archPts = [
    new THREE.Vector3(-5.2, -1.2, 0),
    new THREE.Vector3(-4.55, 3.65, 0),
    new THREE.Vector3(-2.4, 5.25, 0),
    new THREE.Vector3(0, 5.85, 0),
    new THREE.Vector3(2.4, 5.25, 0),
    new THREE.Vector3(4.55, 3.65, 0),
    new THREE.Vector3(5.2, -1.2, 0),
  ];
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const arch = new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, lowQuality ? 18 : 30, 0.72, lowQuality ? 8 : 12, false),
    stoneMat,
  );
  arch.matrixAutoUpdate = false;
  arch.updateMatrix();
  group.add(arch);

  // Spiraling bioluminescent coral vine ribbons around the main arch
  const vineParts: THREE.BufferGeometry[] = [];
  for (let v = 0; v < 2; v++) {
    const vineCurvePts: THREE.Vector3[] = [];
    const steps = lowQuality ? 16 : 24;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const basePt = archCurve.getPoint(t);
      const ang = t * Math.PI * 6 + v * Math.PI;
      vineCurvePts.push(
        new THREE.Vector3(
          basePt.x + Math.cos(ang) * 0.72,
          basePt.y + Math.sin(ang) * 0.25,
          basePt.z + Math.sin(ang) * 0.72,
        ),
      );
    }
    const vCurve = new THREE.CatmullRomCurve3(vineCurvePts);
    vineParts.push(new THREE.TubeGeometry(vCurve, steps, 0.095, 6, false));
  }
  const vineMesh = new THREE.Mesh(mergeNormalizedParts(vineParts), coralTrimMat);
  vineMesh.matrixAutoUpdate = false;
  vineMesh.updateMatrix();
  group.add(vineMesh);

  // 3) Sculpted arched twin doors (beveled ExtrudeGeometry + carved wave relief + central clasp)
  function buildSculptedDoorGeometry(side: -1 | 1): THREE.BufferGeometry {
    const w = 4.35;
    const h = 5.35;
    const doorShape = new THREE.Shape();
    if (side < 0) {
      // Left door: inner seam at x=+w/2, arched shoulder stays cleanly beneath the stone arch
      doorShape.moveTo(-w * 0.5, -h * 0.5);
      doorShape.lineTo(w * 0.5, -h * 0.5);
      doorShape.lineTo(w * 0.5, h * 0.5);
      doorShape.quadraticCurveTo(-w * 0.08, h * 0.34, -w * 0.5, -h * 0.05);
      doorShape.closePath();
    } else {
      // Right door: mirror symmetry
      doorShape.moveTo(-w * 0.5, -h * 0.5);
      doorShape.lineTo(w * 0.5, -h * 0.5);
      doorShape.lineTo(w * 0.5, -h * 0.05);
      doorShape.quadraticCurveTo(w * 0.08, h * 0.34, -w * 0.5, h * 0.5);
      doorShape.closePath();
    }
    const slab = new THREE.ExtrudeGeometry(doorShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: lowQuality ? 6 : 12,
    });
    slab.translate(0, 0, -0.22);

    const parts: THREE.BufferGeometry[] = [slab];
    // Carved tidal arc ribs on front & back faces
    const innerX = side < 0 ? w * 0.42 : -w * 0.42;
    for (let r = 0; r < 2; r++) {
      const ringRib = new THREE.TorusGeometry(0.95 + r * 0.72, 0.075, 6, 16, Math.PI);
      ringRib.rotateZ(side < 0 ? Math.PI / 2 : -Math.PI / 2);
      ringRib.translate(innerX, -0.15, 0.28);
      parts.push(ringRib);
      const ringRibBack = ringRib.clone();
      ringRibBack.translate(0, 0, -0.56);
      parts.push(ringRibBack);
    }
    // Seam clasp medallion
    const clasp = new THREE.CylinderGeometry(0.36, 0.42, 0.68, 10);
    clasp.rotateX(Math.PI / 2);
    clasp.translate(innerX, -0.15, 0);
    parts.push(clasp);
    return mergeNormalizedParts(parts);
  }

  const doorLeft = new THREE.Mesh(buildSculptedDoorGeometry(-1), carvedTrimMat);
  doorLeft.position.set(-2.2, 2.1, 0);
  group.add(doorLeft);

  const doorRight = new THREE.Mesh(buildSculptedDoorGeometry(1), carvedTrimMat);
  doorRight.position.set(2.2, 2.1, 0);
  group.add(doorRight);

  // 4) 3 Astrolabe Lesson Sigil Rings above the gate (merged ring + notched inner compass arcs)
  const ringMeshes: THREE.Mesh[] = [];
  const ringMats: THREE.MeshStandardMaterial[] = [];
  const sigilOuter = new THREE.TorusGeometry(0.64, 0.095, 8, lowQuality ? 14 : 20);
  const sigilInner = new THREE.TorusGeometry(0.38, 0.045, 6, lowQuality ? 12 : 16);
  const sigilSpoke1 = new THREE.CylinderGeometry(0.032, 0.032, 1.24, 6);
  const sigilSpoke2 = new THREE.CylinderGeometry(0.032, 0.032, 1.24, 6);
  sigilSpoke2.rotateZ(Math.PI / 2);
  const sigilGeo = mergeNormalizedParts([sigilOuter, sigilInner, sigilSpoke1, sigilSpoke2]);

  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8ef7ec,
      emissive: 0x144f5c,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.35,
    });
    const m = new THREE.Mesh(sigilGeo, mat);
    m.position.set((i - 1) * 1.9, 6.4 + (i === 1 ? 0.45 : 0), 0.35);
    group.add(m);
    ringMeshes.push(m);
    ringMats.push(mat);
  }

  // 5) InstancedMesh glowing pearl rune studs along the archway ridge
  const studCount = lowQuality ? 11 : 17;
  const studGeo = new THREE.OctahedronGeometry(0.14, 0);
  const studInst = new THREE.InstancedMesh(studGeo, coralTrimMat, studCount);
  const studDummy = new THREE.Object3D();
  for (let i = 0; i < studCount; i++) {
    const t = 0.08 + (i / (studCount - 1)) * 0.84;
    const pt = archCurve.getPoint(t);
    studDummy.position.set(pt.x, pt.y, pt.z + 0.72);
    studDummy.rotation.set(0, 0, t * Math.PI);
    studDummy.scale.set(1, 1, 0.65);
    studDummy.updateMatrix();
    studInst.setMatrixAt(i, studDummy.matrix);
  }
  studInst.instanceMatrix.needsUpdate = true;
  studInst.matrixAutoUpdate = false;
  studInst.updateMatrix();
  group.add(studInst);

  // 6) Faceted Duet Crystal Spire + Double Coral Halo Crown
  const duetCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xf0c14b,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.38,
  });
  const crystalPts = [
    new THREE.Vector2(0.01, -0.95),
    new THREE.Vector2(0.46, -0.35),
    new THREE.Vector2(0.58, 0.05),
    new THREE.Vector2(0.38, 0.55),
    new THREE.Vector2(0.01, 1.08),
  ];
  const crystal = new THREE.Mesh(
    new THREE.LatheGeometry(crystalPts, 6),
    duetCrystalMat,
  );
  crystal.position.set(0, 4.9, 0.72);
  crystal.matrixAutoUpdate = false;
  crystal.updateMatrix();
  group.add(crystal);

  const crown = new THREE.Mesh(
    mergeNormalizedParts([
      new THREE.TorusGeometry(1.18, 0.095, 8, 20),
      new THREE.TorusGeometry(0.88, 0.05, 6, 18).rotateX(0.35),
    ]),
    coralTrimMat,
  );
  crown.position.set(0, 4.9, 0.72);
  crown.matrixAutoUpdate = false;
  crown.updateMatrix();
  group.add(crown);

  const duetLight = new THREE.PointLight(0x74fff0, extraPointLights ? 2.6 : 0.9, 18, 2);
  duetLight.position.set(0, 4.8, 1.45);
  duetLight.userData.isSecondaryLight = true;
  group.add(duetLight);

  return {
    group,
    ringMeshes,
    ringMats,
    doorLeft,
    doorRight,
    duetCrystalMat,
    duetLight,
  };
}

export interface BoneLighthouseRig {
  group: THREE.Group;
  beaconPivot: THREE.Group;
  lensMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight;
  beamCone: THREE.Mesh;
  leverGroup: THREE.Group;
  leverMat: THREE.MeshStandardMaterial;
  leverLight: THREE.PointLight;
}

export function createBoneLighthouseRig(
  lowQuality = false,
  extraPointLights = true,
): BoneLighthouseRig {
  const group = new THREE.Group();
  const boneTex: SandTextures | null = canUseCanvasTextures()
    ? createSandTextures(lowQuality ? 1 : 2)
    : null;
  const brassTex: PBRSurfaceTextures | null = canUseCanvasTextures()
    ? createRustedHullTextures(lowQuality ? 1 : 2)
    : null;

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xefe7d4,
    emissive: 0x262118,
    emissiveIntensity: 0.34,
    map: boneTex?.map ?? null,
    normalMap: boneTex?.normalMap ?? null,
    roughnessMap: boneTex?.roughnessMap ?? null,
    normalScale: boneTex ? new THREE.Vector2(0.42, 0.42) : undefined,
    roughness: 0.54,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad62,
    emissive: 0x3b260b,
    emissiveIntensity: 0.32,
    map: brassTex?.map ?? null,
    normalMap: brassTex?.normalMap ?? null,
    roughnessMap: brassTex?.roughnessMap ?? null,
    normalScale: brassTex ? new THREE.Vector2(0.32, 0.32) : undefined,
    roughness: 0.32,
    metalness: 0.78,
  });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0x6b4712,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  // 1) Sculpted stepped whale-bone plinth (LatheGeometry) + 6 beveled buttress fins
  const plinthPts = [
    new THREE.Vector2(0.01, -0.65),
    new THREE.Vector2(3.85, -0.65),
    new THREE.Vector2(3.7, -0.15),
    new THREE.Vector2(3.25, 0.28),
    new THREE.Vector2(3.38, 0.56),
    new THREE.Vector2(2.86, 0.95),
    new THREE.Vector2(2.68, 1.52),
    new THREE.Vector2(2.85, 1.78),
    new THREE.Vector2(2.42, 2.02),
    new THREE.Vector2(0.01, 2.05),
  ];
  const plinth = new THREE.Mesh(
    new THREE.LatheGeometry(plinthPts, lowQuality ? 12 : 20),
    boneMat,
  );
  plinth.matrixAutoUpdate = false;
  plinth.updateMatrix();
  group.add(plinth);

  const finShape = new THREE.Shape();
  finShape.moveTo(0, -0.5);
  finShape.lineTo(1.35, -0.5);
  finShape.quadraticCurveTo(1.18, 0.45, 0.42, 1.55);
  finShape.lineTo(0, 1.95);
  finShape.closePath();
  const baseFinGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 6,
  });
  baseFinGeo.translate(2.2, 0.1, -0.12);
  const finParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const fg = baseFinGeo.clone();
    fg.rotateY((i / 6) * Math.PI * 2);
    finParts.push(fg);
  }
  baseFinGeo.dispose();
  const buttressMesh = new THREE.Mesh(mergeNormalizedParts(finParts), boneMat);
  buttressMesh.matrixAutoUpdate = false;
  buttressMesh.updateMatrix();
  group.add(buttressMesh);

  // 2) Central sculpted whale-vertebrae spine column + 6 spiraling tapered whale ribs
  const spinePts: THREE.Vector2[] = [new THREE.Vector2(0.01, 1.85)];
  const vertebrae = 7;
  for (let v = 0; v < vertebrae; v++) {
    const t0 = v / vertebrae;
    const t1 = (v + 0.5) / vertebrae;
    const y0 = 1.95 + t0 * 7.15;
    const y1 = 1.95 + t1 * 7.15;
    const baseR = THREE.MathUtils.lerp(1.08, 0.62, t0);
    spinePts.push(new THREE.Vector2(baseR * 0.78, y0));
    spinePts.push(new THREE.Vector2(baseR * 1.12, y1));
  }
  spinePts.push(new THREE.Vector2(0.72, 9.25));
  spinePts.push(new THREE.Vector2(0.01, 9.3));
  const spineCore = new THREE.Mesh(
    new THREE.LatheGeometry(spinePts, lowQuality ? 10 : 16),
    boneMat,
  );
  spineCore.matrixAutoUpdate = false;
  spineCore.updateMatrix();
  group.add(spineCore);

  const ribCount = 6;
  const ribParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 2.58, 1.55, Math.sin(a) * 2.58),
      new THREE.Vector3(Math.cos(a + 0.24) * 2.15, 4.1, Math.sin(a + 0.24) * 2.15),
      new THREE.Vector3(Math.cos(a + 0.48) * 1.68, 6.75, Math.sin(a + 0.48) * 1.68),
      new THREE.Vector3(Math.cos(a + 0.72) * 1.32, 9.25, Math.sin(a + 0.72) * 1.32),
    ]);
    const ribGeo = new THREE.TubeGeometry(curve, lowQuality ? 12 : 20, 0.26, 7, false);
    const pos = ribGeo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      const py = pos.getY(vi);
      const t = THREE.MathUtils.clamp((py - 1.55) / 7.7, 0, 1);
      const taper = 1.0 - t * 0.34;
      const px = pos.getX(vi);
      const pz = pos.getZ(vi);
      const radial = Math.hypot(px, pz) || 1;
      const centerPt = curve.getPointAt(t);
      const dx = px - centerPt.x;
      const dz = pz - centerPt.z;
      pos.setXYZ(vi, centerPt.x + dx * taper * (1.0 + (1 - t) * 0.15 / radial), py, centerPt.z + dz * taper);
    }
    ribGeo.computeVertexNormals();
    ribParts.push(ribGeo);
  }
  const ribsMesh = new THREE.Mesh(mergeNormalizedParts(ribParts), boneMat);
  ribsMesh.matrixAutoUpdate = false;
  ribsMesh.updateMatrix();
  group.add(ribsMesh);

  // Brass structural tension bands binding the ribcage
  const bandParts: THREE.BufferGeometry[] = [];
  const bandHeights: Array<[number, number, number]> = [
    [3.5, 2.26, 0.11],
    [6.1, 1.82, 0.1],
    [8.95, 1.4, 0.11],
  ];
  for (let b = 0; b < bandHeights.length; b++) {
    const [by, br, tr] = bandHeights[b];
    const band = new THREE.TorusGeometry(br, tr, 8, lowQuality ? 14 : 22);
    band.rotateX(Math.PI / 2);
    band.translate(0, by, 0);
    bandParts.push(band);
  }
  const bandsMesh = new THREE.Mesh(mergeNormalizedParts(bandParts), brassMat);
  bandsMesh.matrixAutoUpdate = false;
  bandsMesh.updateMatrix();
  group.add(bandsMesh);

  // 3) Sculpted Lantern Gallery Deck (LatheGeometry) + Brass Mullion Cage + Glass Housing
  const galleryPts = [
    new THREE.Vector2(0.01, 9.02),
    new THREE.Vector2(1.42, 9.02),
    new THREE.Vector2(1.75, 9.28),
    new THREE.Vector2(1.94, 9.52),
    new THREE.Vector2(1.88, 9.8),
    new THREE.Vector2(1.46, 9.84),
    new THREE.Vector2(0.01, 9.86),
  ];
  const gallery = new THREE.Mesh(
    new THREE.LatheGeometry(galleryPts, lowQuality ? 12 : 20),
    brassMat,
  );
  gallery.matrixAutoUpdate = false;
  gallery.updateMatrix();
  group.add(gallery);

  const railParts: THREE.BufferGeometry[] = [
    new THREE.TorusGeometry(1.84, 0.055, 6, lowQuality ? 14 : 22).rotateX(Math.PI / 2).translate(0, 10.35, 0),
    new THREE.TorusGeometry(1.48, 0.08, 7, lowQuality ? 12 : 20).rotateX(Math.PI / 2).translate(0, 11.45, 0),
  ];
  for (let m = 0; m < 8; m++) {
    const ma = (m / 8) * Math.PI * 2;
    const post = new THREE.CylinderGeometry(0.04, 0.048, 0.6, 6);
    post.translate(Math.cos(ma) * 1.84, 10.08, Math.sin(ma) * 1.84);
    railParts.push(post);

    const mullionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ma) * 1.38, 9.82, Math.sin(ma) * 1.38),
      new THREE.Vector3(Math.cos(ma) * 1.48, 10.65, Math.sin(ma) * 1.48),
      new THREE.Vector3(Math.cos(ma) * 1.42, 11.46, Math.sin(ma) * 1.42),
    ]);
    railParts.push(new THREE.TubeGeometry(mullionCurve, 8, 0.06, 6, false));
  }
  const lanternCage = new THREE.Mesh(mergeNormalizedParts(railParts), brassMat);
  lanternCage.matrixAutoUpdate = false;
  lanternCage.updateMatrix();
  group.add(lanternCage);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.32, 1.56, lowQuality ? 12 : 18, 1, true),
    lanternGlassMat,
  );
  lanternGlass.position.y = 10.65;
  lanternGlass.matrixAutoUpdate = false;
  lanternGlass.updateMatrix();
  group.add(lanternGlass);

  // 4) Sculpted Domed Bell Cupola & Compass Finial (LatheGeometry, replaces raw ConeGeometry)
  const cupolaPts = [
    new THREE.Vector2(0.01, 11.42),
    new THREE.Vector2(1.74, 11.44),
    new THREE.Vector2(1.8, 11.62),
    new THREE.Vector2(1.48, 11.86),
    new THREE.Vector2(1.22, 12.24),
    new THREE.Vector2(0.68, 12.66),
    new THREE.Vector2(0.24, 12.95),
    new THREE.Vector2(0.32, 13.12),
    new THREE.Vector2(0.12, 13.38),
    new THREE.Vector2(0.04, 13.95),
    new THREE.Vector2(0.01, 14.08),
  ];
  const cupola = new THREE.Mesh(
    new THREE.LatheGeometry(cupolaPts, lowQuality ? 12 : 20),
    brassMat,
  );
  cupola.matrixAutoUpdate = false;
  cupola.updateMatrix();
  group.add(cupola);

  // 5) InstancedMesh glowing amber-bronze rivets along rib cage bands & plinth collar (1 draw call)
  const rivetCount = lowQuality ? 20 : 32;
  const rivetMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xd98a2b,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.48,
  });
  const rivetInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.09, 6, 5),
    rivetMat,
    rivetCount,
  );
  const rivetDummy = new THREE.Object3D();
  let rIdx = 0;
  for (let b = 0; b < 2; b++) {
    const [by, br] = bandHeights[b];
    const perRing = rivetCount / 2;
    for (let i = 0; i < perRing; i++) {
      const a = (i / perRing) * Math.PI * 2;
      rivetDummy.position.set(Math.cos(a) * (br + 0.08), by, Math.sin(a) * (br + 0.08));
      rivetDummy.scale.set(1, 0.75, 1);
      rivetDummy.updateMatrix();
      rivetInst.setMatrixAt(rIdx++, rivetDummy.matrix);
    }
  }
  rivetInst.instanceMatrix.needsUpdate = true;
  rivetInst.matrixAutoUpdate = false;
  rivetInst.updateMatrix();
  group.add(rivetInst);

  // 6) Rotating Sculpted Fresnel Lens Core + Volumetric Light Cone (beaconPivot contract)
  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 10.65, 0);

  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffba42,
    emissiveIntensity: 0.75,
    roughness: 0.16,
    metalness: 0.2,
  });
  const lensPts = [
    new THREE.Vector2(0.01, -0.78),
    new THREE.Vector2(0.42, -0.58),
    new THREE.Vector2(0.76, -0.25),
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(0.76, 0.25),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.01, 0.78),
  ];
  const lensCore = new THREE.Mesh(
    new THREE.LatheGeometry(lensPts, 8),
    lensMat,
  );
  lensCore.matrixAutoUpdate = false;
  lensCore.updateMatrix();
  beaconPivot.add(lensCore);

  const lensGimbal = new THREE.Mesh(
    mergeNormalizedParts([
      new THREE.TorusGeometry(0.95, 0.055, 6, 18),
      new THREE.TorusGeometry(0.95, 0.045, 6, 18).rotateY(Math.PI / 2),
    ]),
    brassMat,
  );
  lensGimbal.matrixAutoUpdate = false;
  lensGimbal.updateMatrix();
  beaconPivot.add(lensGimbal);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffeaa8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 13, 14, 1, true), beamMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = 6.8;
  beamCone.matrixAutoUpdate = false;
  beamCone.updateMatrix();
  beaconPivot.add(beamCone);

  const beaconLight = new THREE.PointLight(0xffd27a, extraPointLights ? 2.4 : 0.8, 32, 1.6);
  beaconLight.userData.isSecondaryLight = true;
  beaconPivot.add(beaconLight);
  group.add(beaconPivot);

  // 7) Sculpted Interactive Lighthouse Dynamo Switch at tower base (LatheGeometry + TubeGeometry cradle + prism crystal)
  const leverGroup = new THREE.Group();
  leverGroup.position.set(-3.2, 1.1, 2.4);
  const dynPts = [
    new THREE.Vector2(0.01, -0.78),
    new THREE.Vector2(0.56, -0.78),
    new THREE.Vector2(0.48, -0.52),
    new THREE.Vector2(0.32, -0.28),
    new THREE.Vector2(0.24, 0.25),
    new THREE.Vector2(0.38, 0.52),
    new THREE.Vector2(0.22, 0.72),
    new THREE.Vector2(0.01, 0.75),
  ];
  const dynParts: THREE.BufferGeometry[] = [
    new THREE.LatheGeometry(dynPts, lowQuality ? 10 : 16),
    new THREE.TorusGeometry(0.42, 0.05, 6, 14).rotateX(Math.PI / 2).translate(0, 0.78, 0),
  ];
  for (let p = 0; p < 3; p++) {
    const pa = (p / 3) * Math.PI * 2;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(pa) * 0.34, 0.62, Math.sin(pa) * 0.34),
      new THREE.Vector3(Math.cos(pa) * 0.52, 1.0, Math.sin(pa) * 0.52),
      new THREE.Vector3(Math.cos(pa) * 0.36, 1.32, Math.sin(pa) * 0.36),
    ]);
    dynParts.push(new THREE.TubeGeometry(prongCurve, 8, 0.042, 6, false));
  }
  const leverPedestal = new THREE.Mesh(mergeNormalizedParts(dynParts), brassMat);
  leverPedestal.matrixAutoUpdate = false;
  leverPedestal.updateMatrix();
  leverGroup.add(leverPedestal);

  const leverMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffba42,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.38,
  });
  const orbPts = [
    new THREE.Vector2(0.01, -0.46),
    new THREE.Vector2(0.32, -0.18),
    new THREE.Vector2(0.38, 0.04),
    new THREE.Vector2(0.26, 0.32),
    new THREE.Vector2(0.01, 0.52),
  ];
  const leverOrb = new THREE.Mesh(new THREE.LatheGeometry(orbPts, 6), leverMat);
  leverOrb.position.y = 1.08;
  leverOrb.matrixAutoUpdate = false;
  leverOrb.updateMatrix();
  leverGroup.add(leverOrb);

  const leverLight = new THREE.PointLight(0xffd27a, extraPointLights ? 2.4 : 0.8, 14, 2);
  leverLight.position.set(0, 1.25, 0.35);
  leverLight.userData.isSecondaryLight = true;
  leverGroup.add(leverLight);
  group.add(leverGroup);

  return {
    group,
    beaconPivot,
    lensMat,
    beaconLight,
    beamCone,
    leverGroup,
    leverMat,
    leverLight,
  };
}

export interface SongTempleAltarRig {
  group: THREE.Group;
  heartOrb: THREE.Mesh;
  heartMat: THREE.MeshStandardMaterial;
  harpRings: THREE.Mesh[];
  heartLight: THREE.PointLight;
}

export function createSongTempleAltarRig(
  lowQuality = false,
  extraPointLights = true,
): SongTempleAltarRig {
  const group = new THREE.Group();
  const marbleTex: SandTextures | null = canUseCanvasTextures()
    ? createSandTextures(lowQuality ? 1 : 2)
    : null;
  const goldTex: PBRSurfaceTextures | null = canUseCanvasTextures()
    ? createRustedHullTextures(lowQuality ? 1 : 2)
    : null;

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0x457fa3,
    emissive: 0x0f2d42,
    emissiveIntensity: 0.36,
    map: marbleTex?.map ?? null,
    normalMap: marbleTex?.normalMap ?? null,
    roughnessMap: marbleTex?.roughnessMap ?? null,
    normalScale: marbleTex ? new THREE.Vector2(0.42, 0.42) : undefined,
    roughness: 0.4,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2cf7e,
    map: goldTex?.map ?? null,
    normalMap: goldTex?.normalMap ?? null,
    roughnessMap: goldTex?.roughnessMap ?? null,
    normalScale: goldTex ? new THREE.Vector2(0.24, 0.24) : undefined,
    emissive: 0x6b4b16,
    emissiveIntensity: 0.54,
    roughness: 0.22,
    metalness: 0.78,
  });
  const runeInlayMat = new THREE.MeshStandardMaterial({
    color: 0x72fff0,
    emissive: 0x24d6c4,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.24,
  });

  // 1) Monolithic sculpted 3-tier amphitheater sanctuary dais (LatheGeometry + 4 beveled ramp wings)
  const daisPts = [
    new THREE.Vector2(0.01, -0.4),
    new THREE.Vector2(6.35, -0.4),
    new THREE.Vector2(6.1, 0.18),
    new THREE.Vector2(5.45, 0.32),
    new THREE.Vector2(5.1, 0.78),
    new THREE.Vector2(4.45, 0.92),
    new THREE.Vector2(4.15, 1.38),
    new THREE.Vector2(3.45, 1.56),
    new THREE.Vector2(1.95, 1.62),
    new THREE.Vector2(1.62, 1.35),
    new THREE.Vector2(0.01, 1.32),
  ];
  const daisMesh = new THREE.Mesh(
    new THREE.LatheGeometry(daisPts, lowQuality ? 16 : 28),
    marbleMat,
  );
  daisMesh.matrixAutoUpdate = false;
  daisMesh.updateMatrix();
  group.add(daisMesh);

  // Golden inlaid amphitheater step moldings + 4 beveled processional stair wings (ExtrudeGeometry)
  const daisTrimParts: THREE.BufferGeometry[] = [
    new THREE.TorusGeometry(5.12, 0.065, 6, lowQuality ? 18 : 28).rotateX(Math.PI / 2).translate(0, 0.78, 0),
    new THREE.TorusGeometry(4.16, 0.065, 6, lowQuality ? 16 : 26).rotateX(Math.PI / 2).translate(0, 1.38, 0),
    new THREE.TorusGeometry(1.78, 0.075, 6, lowQuality ? 14 : 22).rotateX(Math.PI / 2).translate(0, 1.58, 0),
  ];
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.32);
  wingShape.lineTo(2.15, -0.32);
  wingShape.lineTo(1.72, 0.38);
  wingShape.lineTo(0.85, 0.92);
  wingShape.lineTo(0, 1.24);
  wingShape.closePath();
  const baseWing = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  baseWing.translate(3.85, 0, -0.36);
  const wingParts: THREE.BufferGeometry[] = [];
  for (let w = 0; w < 4; w++) {
    const wg = baseWing.clone();
    wg.rotateY((w / 4) * Math.PI * 2 + Math.PI / 4);
    wingParts.push(wg);
  }
  baseWing.dispose();
  const wingMesh = new THREE.Mesh(mergeNormalizedParts(wingParts), marbleMat);
  wingMesh.matrixAutoUpdate = false;
  wingMesh.updateMatrix();
  group.add(wingMesh);

  const daisTrimMesh = new THREE.Mesh(mergeNormalizedParts(daisTrimParts), goldMat);
  daisTrimMesh.matrixAutoUpdate = false;
  daisTrimMesh.updateMatrix();
  group.add(daisTrimMesh);

  // 2) 6 Sculpted Fluted Amphitheater Columns (LatheGeometry with entasis + lotus capitals + acoustic arch ribs)
  const colPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.68, 0.28),
    new THREE.Vector2(0.54, 0.56),
    new THREE.Vector2(0.48, 2.2),
    new THREE.Vector2(0.44, 4.8),
    new THREE.Vector2(0.36, 6.85),
    new THREE.Vector2(0.46, 7.12),
    new THREE.Vector2(0.64, 7.45),
    new THREE.Vector2(0.58, 7.65),
    new THREE.Vector2(0.01, 7.68),
  ];
  const pillarGeo = new THREE.LatheGeometry(colPts, lowQuality ? 10 : 16);
  const capAccentGeo = mergeNormalizedParts([
    new THREE.TorusGeometry(0.56, 0.085, 7, 16).rotateX(Math.PI / 2).translate(0, 7.42, 0),
    new THREE.TorusGeometry(0.42, 0.055, 6, 14).rotateX(Math.PI / 2).translate(0, 6.95, 0),
    new THREE.TorusGeometry(0.56, 0.065, 6, 14).rotateX(Math.PI / 2).translate(0, 0.42, 0),
  ]);

  const harpArchParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const px = Math.cos(a) * 4.85;
    const pz = Math.sin(a) * 4.85;
    const p = new THREE.Mesh(pillarGeo, marbleMat);
    p.position.set(px, 0.2, pz);
    p.matrixAutoUpdate = false;
    p.updateMatrix();
    group.add(p);

    const cap = new THREE.Mesh(capAccentGeo, goldMat);
    cap.position.set(px, 0.2, pz);
    cap.matrixAutoUpdate = false;
    cap.updateMatrix();
    group.add(cap);

    // Sweeping acoustic sound-rib curving from each column capital toward an overhead halo crown
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 7.65, pz),
      new THREE.Vector3(px * 0.72, 8.85, pz * 0.72),
      new THREE.Vector3(px * 0.36, 8.2, pz * 0.36),
    ]);
    harpArchParts.push(new THREE.TubeGeometry(archCurve, lowQuality ? 8 : 14, 0.085, 6, false));
  }
  harpArchParts.push(
    new THREE.TorusGeometry(1.75, 0.095, 8, lowQuality ? 16 : 24)
      .rotateX(Math.PI / 2)
      .translate(0, 8.2, 0),
  );
  const canopyMesh = new THREE.Mesh(mergeNormalizedParts(harpArchParts), goldMat);
  canopyMesh.matrixAutoUpdate = false;
  canopyMesh.updateMatrix();
  group.add(canopyMesh);

  // 3) InstancedMesh glowing acoustic rune studs around dais tiers & column capitals (1 draw call)
  const runeCount = lowQuality ? 18 : 30;
  const runeGeo = new THREE.OctahedronGeometry(0.16, 0);
  const runeInst = new THREE.InstancedMesh(runeGeo, runeInlayMat, runeCount);
  const runeDummy = new THREE.Object3D();
  let ri = 0;
  const daisRunes = runeCount - 6;
  for (let i = 0; i < daisRunes; i++) {
    const a = (i / daisRunes) * Math.PI * 2;
    runeDummy.position.set(Math.cos(a) * 3.45, 1.56, Math.sin(a) * 3.45);
    runeDummy.rotation.set(0, -a, Math.PI / 4);
    runeDummy.scale.set(0.85, 1.15, 0.65);
    runeDummy.updateMatrix();
    runeInst.setMatrixAt(ri++, runeDummy.matrix);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    runeDummy.position.set(Math.cos(a) * 4.85, 8.05, Math.sin(a) * 4.85);
    runeDummy.rotation.set(0, -a, 0);
    runeDummy.scale.set(1.1, 1.55, 1.1);
    runeDummy.updateMatrix();
    runeInst.setMatrixAt(ri++, runeDummy.matrix);
  }
  runeInst.instanceMatrix.needsUpdate = true;
  runeInst.matrixAutoUpdate = false;
  runeInst.updateMatrix();
  group.add(runeInst);

  // 4) Sculpted Concentric Resonant Harp Rings (astrolabe lyre bands + harmonic nodes)
  const harpRings: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    const rad = 2.15 + r * 0.68;
    const ringParts: THREE.BufferGeometry[] = [
      new THREE.TorusGeometry(rad, 0.085, 8, lowQuality ? 18 : 30),
      new THREE.TorusGeometry(rad - 0.16, 0.032, 6, lowQuality ? 16 : 24),
    ];
    for (let n = 0; n < 4; n++) {
      const na = (n / 4) * Math.PI * 2;
      const node = new THREE.OctahedronGeometry(0.14, 0);
      node.translate(Math.cos(na) * rad, Math.sin(na) * rad, 0);
      ringParts.push(node);
    }
    const ring = new THREE.Mesh(mergeNormalizedParts(ringParts), goldMat);
    ring.position.set(0, 4.1, 0);
    ring.rotation.x = r === 0 ? 0.45 : -0.45;
    group.add(ring);
    harpRings.push(ring);
  }

  // 5) Sculpted Pearl-Heart of Song (faceted LatheGeometry crystal chalice core + gold filigree meridian cage)
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0x66f5e8,
    emissive: 0x1cb8a8,
    emissiveIntensity: 1.35,
    roughness: 0.14,
    metalness: 0.28,
    flatShading: true,
  });
  const heartPts = [
    new THREE.Vector2(0.01, -1.25),
    new THREE.Vector2(0.55, -0.72),
    new THREE.Vector2(1.06, -0.18),
    new THREE.Vector2(1.14, 0.16),
    new THREE.Vector2(0.86, 0.66),
    new THREE.Vector2(0.36, 1.08),
    new THREE.Vector2(0.01, 1.32),
  ];
  const heartOrb = new THREE.Mesh(
    new THREE.LatheGeometry(heartPts, lowQuality ? 8 : 10),
    heartMat,
  );
  heartOrb.position.set(0, 4.1, 0);
  const heartFiligree = new THREE.Mesh(
    mergeNormalizedParts([
      new THREE.TorusGeometry(1.18, 0.05, 6, 20).rotateX(Math.PI / 2).translate(0, 0.06, 0),
      new THREE.TorusGeometry(1.16, 0.036, 6, 20).rotateY(0.45),
      new THREE.TorusGeometry(1.16, 0.036, 6, 20).rotateY(-0.45),
    ]),
    goldMat,
  );
  heartFiligree.matrixAutoUpdate = false;
  heartFiligree.updateMatrix();
  heartOrb.add(heartFiligree);
  group.add(heartOrb);

  const heartLight = new THREE.PointLight(0x74fff0, extraPointLights ? 3.2 : 1.0, 26, 1.5);
  heartLight.position.set(0, 4.3, 0);
  heartLight.userData.isSecondaryLight = true;
  group.add(heartLight);

  return { group, heartOrb, heartMat, harpRings, heartLight };
}
