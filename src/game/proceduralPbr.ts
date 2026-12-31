import * as THREE from 'three';

export interface ProceduralPbrSet {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  aoMap: THREE.DataTexture;
}

export interface CityProceduralPbr {
  asphalt: ProceduralPbrSet;
  sidewalk: ProceduralPbrSet;
  facade: ProceduralPbrSet;
  sand: ProceduralPbrSet;
  grass: ProceduralPbrSet;
  dispose: () => void;
}

/** Deterministic integer hash wrapping seamlessly across period p */
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let n = wx * 374761393 + wy * 668265263 + seed * 1442695041;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Tileable 2D value noise on [0, 1) x [0, 1) */
function tileNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const a = hash2(x0, y0, freq, seed);
  const b = hash2(x0 + 1, y0, freq, seed);
  const c = hash2(x0, y0 + 1, freq, seed);
  const d = hash2(x0 + 1, y0 + 1, freq, seed);

  const top = a + (b - a) * fx;
  const bot = c + (d - c) * fx;
  return top + (bot - top) * fy;
}

/** Multi-octave seamless fBM procedural noise */
export function fbmTile(
  u: number,
  v: number,
  baseFreq: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u, v, freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / Math.max(0.0001, norm);
}

function makeLinearDataTexture(
  data: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildPbrSetFromHeight(
  size: number,
  heightFn: (u: number, v: number) => number,
  roughFn: (u: number, v: number, h: number) => number,
  aoFn: (u: number, v: number, h: number) => number,
  normalStrength: number,
  repeatX: number,
  repeatY: number,
): ProceduralPbrSet {
  const heights = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const aoData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const h = THREE.MathUtils.clamp(heightFn(u, v), 0, 1);
      heights[idx] = h;

      const rByte = Math.round(THREE.MathUtils.clamp(roughFn(u, v, h), 0.08, 1.0) * 255);
      const aByte = Math.round(THREE.MathUtils.clamp(aoFn(u, v, h), 0.25, 1.0) * 255);

      const p = idx * 4;
      roughData[p] = rByte;
      roughData[p + 1] = rByte;
      roughData[p + 2] = rByte;
      roughData[p + 3] = 255;

      aoData[p] = aByte;
      aoData[p + 1] = aByte;
      aoData[p + 2] = aByte;
      aoData[p + 3] = 255;
    }
  }

  // Sobel gradient height -> tangent-space normal map
  const sample = (ix: number, iy: number): number => {
    const wx = ((ix % size) + size) % size;
    const wy = ((iy % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const tc = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const ml = sample(x - 1, y);
      const mr = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const bc = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dY = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      let nx = -dX * normalStrength;
      let ny = -dY * normalStrength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const p = (y * size + x) * 4;
      normalData[p] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[p + 3] = 255;
    }
  }

  return {
    roughnessMap: makeLinearDataTexture(roughData, size, repeatX, repeatY),
    normalMap: makeLinearDataTexture(normalData, size, repeatX, repeatY),
    aoMap: makeLinearDataTexture(aoData, size, repeatX, repeatY),
  };
}

/**
 * Generates seamless procedural PBR material maps (noise, roughness, normal, AO)
 * entirely in memory with zero external network assets.
 */
export function createCityProceduralPbr(): CityProceduralPbr {
  const size = 128;

  // 1. Asphalt road: fine stone aggregate + worn tire sheen streaks + subtle patch cracks
  const asphalt = buildPbrSetFromHeight(
    size,
    (u, v) => {
      const coarse = fbmTile(u, v, 4, 3, 11);
      const grit = fbmTile(u, v, 16, 2, 29);
      const fine = hash2(Math.floor(u * size), Math.floor(v * size), size, 71);
      return coarse * 0.35 + grit * 0.4 + fine * 0.25;
    },
    (u, v, h) => {
      // Subtle glossy patches where tires wear the asphalt smooth
      const dampPatch = smoothstep(Math.max(0, Math.min(1, (fbmTile(u, v, 3, 2, 57) - 0.48) * 3.0)));
      return 0.78 + h * 0.16 - dampPatch * 0.26;
    },
    (u, v, h) => {
      // Soft crack/aggregate occlusion
      const seam = Math.abs(fbmTile(u, v, 5, 2, 83) - 0.5);
      const crack = seam < 0.018 ? 0.72 : 1.0;
      return (0.76 + h * 0.24) * crack;
    },
    2.6,
    22,
    22,
  );

  // 2. Concrete sidewalk slabs: expansion joints + pitted stone grain
  const sidewalk = buildPbrSetFromHeight(
    size,
    (u, v) => {
      const grain = fbmTile(u, v, 8, 3, 103);
      const gx = Math.min(u * 4 - Math.floor(u * 4), 1 - (u * 4 - Math.floor(u * 4)));
      const gy = Math.min(v * 4 - Math.floor(v * 4), 1 - (v * 4 - Math.floor(v * 4)));
      const joint = Math.min(gx, gy) < 0.028 ? 0.12 : 1.0;
      return (0.55 + grain * 0.45) * joint;
    },
    (_u, _v, h) => 0.74 + (1 - h) * 0.22,
    (_u, _v, h) => 0.62 + h * 0.38,
    2.8,
    6,
    6,
  );

  // 3. Architectural facade relief: recessed window bays + stone grain + crevice AO
  const facade = buildPbrSetFromHeight(
    size,
    (u, v) => {
      const wu = (u * 4) % 1;
      const wv = (v * 6) % 1;
      const inPane = wu > 0.18 && wu < 0.82 && wv > 0.2 && wv < 0.78;
      const stone = fbmTile(u, v, 8, 2, 199);
      return inPane ? 0.2 + stone * 0.06 : 0.78 + stone * 0.22;
    },
    (u, v, h) => {
      const wu = (u * 4) % 1;
      const wv = (v * 6) % 1;
      const inPane = wu > 0.18 && wu < 0.82 && wv > 0.2 && wv < 0.78;
      return inPane ? 0.18 + h * 0.1 : 0.72 + h * 0.22;
    },
    (u, v, h) => {
      // Base contact occlusion + window frame crevice darkening
      const bottomAo = 0.68 + 0.32 * smoothstep(Math.min(1, v * 2.4));
      return bottomAo * (0.68 + h * 0.32);
    },
    2.2,
    1,
    1,
  );

  // 4. Beach sand: wind-sculpted ripples + sparkling dry grain
  const sand = buildPbrSetFromHeight(
    size,
    (u, v) => {
      const warp = fbmTile(u, v, 4, 2, 311) * 0.35;
      const ripple = Math.sin((v * 14 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const fine = hash2(Math.floor(u * size), Math.floor(v * size), size, 349);
      return ripple * 0.62 + fine * 0.38;
    },
    (_u, _v, h) => 0.86 + (1 - h) * 0.12,
    (_u, _v, h) => 0.8 + h * 0.2,
    2.4,
    24,
    8,
  );

  // 5. Park grass: soft organic fBM mounds + matte blade texture
  const grass = buildPbrSetFromHeight(
    size,
    (u, v) => {
      const macro = fbmTile(u, v, 4, 3, 401);
      const blades = fbmTile(u, v, 16, 2, 439);
      return macro * 0.55 + blades * 0.45;
    },
    (_u, _v, h) => 0.84 + (1 - h) * 0.14,
    (_u, _v, h) => 0.72 + h * 0.28,
    2.1,
    10,
    10,
  );

  const allSets = [asphalt, sidewalk, facade, sand, grass];
  return {
    asphalt,
    sidewalk,
    facade,
    sand,
    grass,
    dispose: () => {
      for (const s of allSets) {
        s.roughnessMap.dispose();
        s.normalMap.dispose();
        s.aoMap.dispose();
      }
    },
  };
}
