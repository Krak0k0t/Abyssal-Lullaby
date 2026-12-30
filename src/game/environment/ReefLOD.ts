import * as THREE from 'three';

export interface SpatialInstanceSpec {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  colorHex?: string;
}

export interface ZChunkBucket<T> {
  label: string;
  centerZ: number;
  items: T[];
}

export const DEFAULT_CORRIDOR_Z_CHUNKS = [
  { label: 'near', zMin: -22, zMax: 24, centerZ: -2 },
  { label: 'mid', zMin: -58, zMax: -22, centerZ: -40 },
  { label: 'deep', zMin: -120, zMax: -58, centerZ: -80 },
] as const;

function getSpatialInstanceZ(item: SpatialInstanceSpec): number {
  return item.z;
}

export function partitionInstancesByZChunks<T>(
  items: readonly T[],
  getZ: (item: T) => number,
  chunks: ReadonlyArray<{ label: string; zMin: number; zMax: number; centerZ: number }> = DEFAULT_CORRIDOR_Z_CHUNKS,
): Array<ZChunkBucket<T>> {
  const buckets: Array<ZChunkBucket<T>> = new Array(chunks.length);
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    buckets[i] = {
      label: c.label,
      centerZ: c.centerZ,
      items: [],
    };
  }

  for (let n = 0; n < items.length; n++) {
    const item = items[n];
    const z = getZ(item);
    let placed = false;
    for (let i = 0; i < chunks.length; i++) {
      if (z >= chunks[i].zMin && z <= chunks[i].zMax) {
        buckets[i].items.push(item);
        placed = true;
        break;
      }
    }
    if (!placed && chunks.length > 0) {
      // Fallback to closest chunk by centerZ
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < chunks.length; i++) {
        const d = Math.abs(z - chunks[i].centerZ);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      buckets[bestIdx].items.push(item);
    }
  }

  const nonEmpty: Array<ZChunkBucket<T>> = [];
  for (let i = 0; i < buckets.length; i++) {
    if (buckets[i].items.length > 0) {
      nonEmpty.push(buckets[i]);
    }
  }
  return nonEmpty;
}

const _lodDummy = new THREE.Object3D();
const _lodColor = new THREE.Color();

export interface ChunkedInstancedLODResult {
  group: THREE.Group;
  clickTargets: THREE.Object3D[];
  lods: THREE.LOD[];
}

function buildChunkLevelInstancedMesh(
  items: readonly SpatialInstanceSpec[],
  avgY: number,
  centerZ: number,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  allowShadow: boolean,
  colorPalette?: readonly string[],
): THREE.InstancedMesh {
  const inst = new THREE.InstancedMesh(geo, material, items.length);
  inst.castShadow = allowShadow;
  inst.receiveShadow = allowShadow;

  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx];
    _lodDummy.position.set(it.x, it.y - avgY, it.z - centerZ);
    _lodDummy.rotation.set(it.rotX, it.rotY, it.rotZ);
    _lodDummy.scale.set(it.scaleX, it.scaleY, it.scaleZ);
    _lodDummy.updateMatrix();
    inst.setMatrixAt(idx, _lodDummy.matrix);
    if (it.colorHex || (colorPalette && colorPalette.length > 0)) {
      _lodColor.set(
        it.colorHex ?? colorPalette![idx % colorPalette!.length],
      );
      inst.setColorAt(idx, _lodColor);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = true;
  inst.matrixAutoUpdate = false;
  inst.updateMatrix();
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Splits repeated seabed/boulder instances across spatial Z-corridor chunks wrapped in THREE.LOD,
 * switching seamlessly from detailed geometry -> simplified silhouette -> empty cull node by distance.
 */
export function createChunkedInstancedLOD(options: {
  instances: readonly SpatialInstanceSpec[];
  highGeo: THREE.BufferGeometry;
  lowGeo: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
  midDistance?: number;
  cullDistance?: number;
  colorPalette?: readonly string[];
}): ChunkedInstancedLODResult {
  const {
    instances,
    highGeo,
    lowGeo,
    material,
    castShadow = false,
    receiveShadow = false,
    midDistance = 38,
    cullDistance = 76,
    colorPalette,
  } = options;

  const group = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];
  const lods: THREE.LOD[] = [];

  const buckets = partitionInstancesByZChunks(instances, getSpatialInstanceZ);
  for (let b = 0; b < buckets.length; b++) {
    const bucket = buckets[b];
    let avgY = 0;
    for (let i = 0; i < bucket.items.length; i++) {
      avgY += bucket.items[i].y;
    }
    avgY /= bucket.items.length;

    const lod = new THREE.LOD();
    lod.position.set(0, avgY, bucket.centerZ);
    lod.autoUpdate = true;

    const highInst = buildChunkLevelInstancedMesh(
      bucket.items,
      avgY,
      bucket.centerZ,
      highGeo,
      material,
      castShadow || receiveShadow,
      colorPalette,
    );
    highInst.castShadow = castShadow;
    highInst.receiveShadow = receiveShadow;

    const lowInst = buildChunkLevelInstancedMesh(
      bucket.items,
      avgY,
      bucket.centerZ,
      lowGeo,
      material,
      false,
      colorPalette,
    );
    const cullDummy = new THREE.Object3D();
    cullDummy.matrixAutoUpdate = false;
    cullDummy.updateMatrix();

    lod.addLevel(highInst, 0);
    lod.addLevel(lowInst, midDistance);
    lod.addLevel(cullDummy, cullDistance);
    lod.matrixAutoUpdate = false;
    lod.updateMatrix();

    group.add(lod);
    lods.push(lod);
    clickTargets.push(lod);
  }

  return { group, clickTargets, lods };
}
