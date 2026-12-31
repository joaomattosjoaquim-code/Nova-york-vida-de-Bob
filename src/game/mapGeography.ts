export type MapPoint = readonly [number, number];
export type BoroughId = 'manhattan' | 'brooklyn' | 'queens' | 'bronx' | 'staten_island';

/** Exact hand-drawn NYC reference map artwork rendered directly in ExpandedMapModal and Minimap. */
export const NYC_MAP_IMAGE_URL = '/assets/aistudio/1WBgZ9LiDCte5iKb-PmZuUQ_bd82fe17.png';

/** Full world span shown on the expanded NYC atlas matching the reference map proportions. */
export const MAP_WORLD_SPAN_VIEW = 4000;

export interface PlayableRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DrivableBridgeDef {
  id: string;
  name: string;
  targetBorough: BoroughId;
  axis: 'ew' | 'ns';
  /** Fixed perpendicular center coordinate (z for ew, x for ns). */
  center: number;
  /** Playable half-width of the bridge deck. */
  halfW: number;
  /** Start & end coordinates along the bridge axis (min < max). */
  minCoord: number;
  maxCoord: number;
  deckH: number;
  label: string;
  /** Color theme for bridge arches/signs. */
  accentColor: number;
}

/**
 * The 4 REAL physically drivable bridges connecting Manhattan directly to the 4 outer boroughs.
 * No bridge teleports the player home — crossing carries you straight into the new borough!
 */
export const DRIVABLE_BRIDGES: readonly DrivableBridgeDef[] = [
  {
    id: 'brooklyn_bridge',
    name: 'Ponte do Brooklyn',
    targetBorough: 'brooklyn',
    axis: 'ew',
    center: 64,
    halfW: 10.5,
    minCoord: 734,
    maxCoord: 964,
    deckH: 4.0,
    label: 'Brooklyn · DUMBO & Prospect Park',
    accentColor: 0x38bdf8,
  },
  {
    id: 'queensboro_bridge',
    name: 'Ponte Queensboro',
    targetBorough: 'queens',
    axis: 'ew',
    center: -384,
    halfW: 10.0,
    minCoord: 734,
    maxCoord: 964,
    deckH: 4.2,
    label: 'Queens · Aeroporto & Flushing Park',
    accentColor: 0x4ade80,
  },
  {
    id: 'harlem_bridge',
    name: 'Ponte Triborough · Harlem',
    targetBorough: 'bronx',
    axis: 'ns',
    center: 0,
    halfW: 10.5,
    minCoord: -964,
    maxCoord: -734,
    deckH: 3.8,
    label: 'Bronx · Estádio & Grand Concourse',
    accentColor: 0xeab308,
  },
  {
    id: 'staten_bridge',
    name: 'Ponte Staten Island',
    targetBorough: 'staten_island',
    axis: 'ew',
    center: 320,
    halfW: 9.5,
    minCoord: -964,
    maxCoord: -734,
    deckH: 3.9,
    label: 'Staten Island · Vila, Lago & Farol',
    accentColor: 0xf97316,
  },
];

/** Exact playable footprints for each outer borough hub (plus connector road between Brooklyn & Queens). */
export const PLAYABLE_BOROUGH_BOUNDS: Record<Exclude<BoroughId, 'manhattan'>, PlayableRect> = {
  brooklyn: { minX: 952, maxX: 1480, minZ: -110, maxZ: 460 },
  queens: { minX: 952, maxX: 1510, minZ: -690, maxZ: -150 },
  bronx: { minX: -390, maxX: 390, minZ: -1450, maxZ: -952 },
  staten_island: { minX: -1410, maxX: -952, minZ: 130, maxZ: 610 },
};

/** Direct East-side avenue linking Brooklyn ↔ Queens seamlessly across the shared border! */
export const BROOKLYN_QUEENS_CONNECTOR: PlayableRect = {
  minX: 1178,
  maxX: 1222,
  minZ: -165,
  maxZ: -95,
};

/** Check if a world coordinate is on any drivable bridge deck (strictly outside coastal avenues!). */
export function getBridgeAt(x: number, z: number): DrivableBridgeDef | null {
  for (const br of DRIVABLE_BRIDGES) {
    if (br.axis === 'ew') {
      if (x >= br.minCoord && x <= br.maxCoord && Math.abs(z - br.center) <= br.halfW + 0.6) {
        return br;
      }
    } else {
      if (z >= br.minCoord && z <= br.maxCoord && Math.abs(x - br.center) <= br.halfW + 0.6) {
        return br;
      }
    }
  }
  return null;
}

/** Smooth ramped height for all 4 drivable inter-borough bridges (zero abrupt vertical jumps!). */
export function getAnyBridgeDeckHeight(x: number, z: number): number | null {
  for (const br of DRIVABLE_BRIDGES) {
    const along = br.axis === 'ew' ? x : z;
    const cross = br.axis === 'ew' ? Math.abs(z - br.center) : Math.abs(x - br.center);
    if (along >= br.minCoord && along <= br.maxCoord && cross <= br.halfW + 0.6) {
      const len = br.maxCoord - br.minCoord;
      const t = Math.max(0, Math.min(1, (along - br.minCoord) / len));
      // Smooth sine-squared ramp meeting y=0 flatly at both curved shore aprons!
      const s = Math.sin(t * Math.PI);
      return br.deckH * s * s;
    }
  }
  return null;
}

export function isInsidePlayableRect(x: number, z: number, r: PlayableRect, pad = 0): boolean {
  return x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;
}

/** Checks if a coordinate sits anywhere inside playable Manhattan, the 4 outer boroughs, connector, or bridges. */
export function isInsidePlayableWorld(x: number, z: number): boolean {
  if (Math.abs(x) <= 730 && z >= -730 && z <= 756) return true;
  if (getBridgeAt(x, z)) return true;
  if (isInsidePlayableRect(x, z, BROOKLYN_QUEENS_CONNECTOR)) return true;
  for (const rect of Object.values(PLAYABLE_BOROUGH_BOUNDS)) {
    if (isInsidePlayableRect(x, z, rect)) return true;
  }
  return false;
}

/**
 * Returns the nearest valid borough/Manhattan label for ANY world coordinate.
 */
export function getOuterBoroughId(x: number, z: number): BoroughId {
  if (isInsidePlayableRect(x, z, PLAYABLE_BOROUGH_BOUNDS.bronx, 80) || z <= -860) return 'bronx';
  if (isInsidePlayableRect(x, z, PLAYABLE_BOROUGH_BOUNDS.staten_island, 90) || (x <= -860 && z >= 80)) {
    return 'staten_island';
  }
  if (isInsidePlayableRect(x, z, PLAYABLE_BOROUGH_BOUNDS.queens, 60) || (x >= 840 && z < -120)) {
    return 'queens';
  }
  if (isInsidePlayableRect(x, z, PLAYABLE_BOROUGH_BOUNDS.brooklyn, 60) || (x >= 840 && z >= -120)) {
    return 'brooklyn';
  }
  return 'manhattan';
}

/* ============================================================================
 * VISUAL COASTLINES — Styled closely after the user's NYC reference map PNG:
 * - Manhattan: tall slender central island (purple/magenta #C06EC8)
 * - Bronx: north/northeast broad olive mainland (#B7A85C)
 * - Queens: expansive east/southeast green landmass (#439A48) + JFK/LaGuardia + Rockaway strip
 * - Brooklyn: large curved teal/blue southwest half of Long Island (#61B4C1)
 * - Staten Island: warm terracotta island bottom-left (#CF7C52)
 * - New Jersey: muted light gray western shore + Newark airport marker
 * ========================================================================== */

/** Playable Manhattan island silhouette (slightly elongated Battery tip + tapered north). */
export const PLAYABLE_ISLAND_COAST: readonly MapPoint[] = [
  [-744, -610],
  [-710, -708],
  [-590, -746],
  [-360, -756],
  [-110, -748],
  [160, -756],
  [440, -748],
  [665, -720],
  [742, -620],
  [756, -420],
  [750, -180],
  [758, 70],
  [750, 320],
  [736, 540],
  [678, 690],
  [540, 742],
  [290, 756],
  [0, 766],
  [-280, 758],
  [-530, 740],
  [-678, 682],
  [-740, 560],
  [-756, 360],
  [-748, 120],
  [-758, -140],
  [-746, -390],
];

/** Broad olive Bronx north of Manhattan across the narrow Harlem River. */
export const BRONX_OUTER_POLY: readonly MapPoint[] = [
  [-520, -920],
  [-450, -1180],
  [-390, -1460],
  [-310, -1780],
  [110, -1830],
  [580, -1760],
  [1040, -1620],
  [1190, -1420],
  [1120, -1190],
  [1240, -1040],
  [1080, -940],
  [860, -990],
  [690, -915],
  [480, -935],
  [260, -905],
  [40, -928],
  [-200, -918],
  [-380, -942],
];

/** Sprawling green Queens east & northeast of Brooklyn/Manhattan (includes LaGuardia & JFK bays). */
export const QUEENS_OUTER_POLY: readonly MapPoint[] = [
  [930, -760],
  [1120, -790],
  [1260, -695],
  [1440, -810],
  [1680, -730],
  [1840, -490],
  [1920, -180],
  [1880, 210],
  [1820, 560],
  [1720, 860],
  [1560, 1020],
  [1360, 920],
  [1320, 680],
  [1420, 420],
  [1480, 120],
  [1460, -120],
  [1290, -135],
  [1080, -125],
  [932, -145],
  [926, -340],
  [938, -540],
];

/** Thin green Rockaway barrier peninsula below Jamaica Bay (straight off the reference map!). */
export const ROCKAWAY_PENINSULA_POLY: readonly MapPoint[] = [
  [960, 1340],
  [1290, 1255],
  [1610, 1170],
  [1820, 1110],
  [1845, 1165],
  [1610, 1245],
  [1260, 1335],
  [945, 1415],
];

/** Iconic teal/blue Brooklyn landmass wrapping south & east of Manhattan and sharing its border with Queens. */
export const BROOKLYN_OUTER_POLY: readonly MapPoint[] = [
  [932, -125],
  [1120, -122],
  [1330, -128],
  [1490, -110],
  [1510, 160],
  [1460, 440],
  [1340, 720],
  [1170, 960],
  [960, 1120],
  [760, 1185],
  [540, 1140],
  [410, 1010],
  [460, 820],
  [680, 760],
  [850, 580],
  [925, 340],
  [920, 110],
];

/** Scattered marshy Jamaica Bay islands (purely visual map detail matching reference PNG). */
export const JAMAICA_BAY_ISLANDS: readonly (readonly MapPoint[])[] = [
  [
    [1360, 995],
    [1445, 985],
    [1475, 1055],
    [1395, 1095],
  ],
  [
    [1510, 1015],
    [1605, 1005],
    [1615, 1075],
    [1520, 1095],
  ],
  [
    [1220, 1040],
    [1305, 1030],
    [1315, 1110],
    [1235, 1135],
  ],
  [
    [1390, 1125],
    [1475, 1115],
    [1480, 1180],
    [1405, 1190],
  ],
];

/** Terracotta Staten Island in the bottom-left across the Narrows (kept calm & sparse). */
export const STATEN_ISLAND_POLY: readonly MapPoint[] = [
  [-1510, 100],
  [-1240, 75],
  [-970, 120],
  [-915, 320],
  [-930, 620],
  [-1030, 920],
  [-1240, 1240],
  [-1490, 1520],
  [-1760, 1690],
  [-1870, 1520],
  [-1800, 1180],
  [-1680, 860],
  [-1610, 520],
  [-1560, 260],
];

/** Muted light gray New Jersey backdrop along the entire west edge. */
export const NJ_WEST_POLY: readonly MapPoint[] = [
  [-1980, -1980],
  [-960, -1980],
  [-930, -1520],
  [-945, -1080],
  [-965, -640],
  [-1020, -240],
  [-1180, -30],
  [-1420, -10],
  [-1680, 25],
  [-1890, 190],
  [-1980, 520],
];

/** Small scenic harbor islands matching reference map. */
export const GOVERNORS_ISLAND_POLY: readonly MapPoint[] = [
  [120, 855],
  [205, 845],
  [250, 895],
  [210, 965],
  [125, 955],
  [85, 905],
];

export const ROOSEVELT_ISLAND_POLY: readonly MapPoint[] = [
  [815, -520],
  [848, -515],
  [852, -230],
  [820, -222],
  [810, -365],
];

export const LIBERTY_ISLAND_POLY: readonly MapPoint[] = [
  [-868, 465],
  [-810, 452],
  [-782, 498],
  [-802, 552],
  [-858, 560],
  [-888, 516],
];

/** Visual bridges drawn on the map & minimap. */
export interface NycBridgeVisual {
  name: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  drivable?: boolean;
}

export const NYC_BRIDGES: readonly NycBridgeVisual[] = [
  { name: 'Ponte do Brooklyn', x1: 704, z1: 64, x2: 960, z2: 64, width: 22, drivable: true },
  { name: 'Ponte Queensboro', x1: 704, z1: -384, x2: 960, z2: -384, width: 20, drivable: true },
  { name: 'Ponte Triborough', x1: 0, z1: -704, x2: 0, z2: -960, width: 22, drivable: true },
  { name: 'Ponte Staten Island', x1: -704, z1: 320, x2: -960, z2: 320, width: 19, drivable: true },
  { name: 'Ponte Verrazzano', x1: -925, z1: 680, x2: 455, z2: 880, width: 15, drivable: false },
];

export interface NycOuterSkylineBand {
  id: string;
  polygon: readonly MapPoint[];
  fill: string;
  shore: string;
  stroke: string;
  skylineCenter?: MapPoint;
  skylineSpread?: MapPoint;
  skylineCount?: number;
  baseColor?: number;
  shoreColor?: number;
}

/** Palette matched directly to the user's NYC reference map PNG! */
export const OUTER_LANDMASS_DEFS: readonly NycOuterSkylineBand[] = [
  {
    id: 'bronx',
    polygon: BRONX_OUTER_POLY,
    fill: '#B5A55C',
    shore: '#1E293B',
    stroke: '#3F3A1D',
    skylineCenter: [340, -1480],
    skylineSpread: [520, 180],
    skylineCount: 28,
    baseColor: 0x8f8352,
    shoreColor: 0x766e50,
  },
  {
    id: 'queens',
    polygon: QUEENS_OUTER_POLY,
    fill: '#469C4B',
    shore: '#1E293B',
    stroke: '#1B431E',
    skylineCenter: [1600, -180],
    skylineSpread: [180, 420],
    skylineCount: 26,
    baseColor: 0x3f7c46,
    shoreColor: 0x7e8a71,
  },
  {
    id: 'rockaway',
    polygon: ROCKAWAY_PENINSULA_POLY,
    fill: '#469C4B',
    shore: '#1E293B',
    stroke: '#1B431E',
    baseColor: 0x45804b,
    shoreColor: 0xb99e6e,
  },
  {
    id: 'brooklyn',
    polygon: BROOKLYN_OUTER_POLY,
    fill: '#63B4C2',
    shore: '#1E293B',
    stroke: '#1F4B57',
    skylineCenter: [1220, 420],
    skylineSpread: [240, 175],
    skylineCount: 24,
    baseColor: 0x54858e,
    shoreColor: 0x898472,
  },
  {
    id: 'nj',
    polygon: NJ_WEST_POLY,
    fill: '#C4C6C8',
    shore: '#475569',
    stroke: '#475569',
    skylineCenter: [-1260, -860],
    skylineSpread: [180, 560],
    skylineCount: 22,
    baseColor: 0x6f767a,
    shoreColor: 0x8c8d8b,
  },
  {
    id: 'staten_island',
    polygon: STATEN_ISLAND_POLY,
    fill: '#CF7C52',
    shore: '#1E293B',
    stroke: '#5C2F18',
    baseColor: 0x8a5f46,
    shoreColor: 0xa4896c,
  },
  {
    id: 'governors',
    polygon: GOVERNORS_ISLAND_POLY,
    fill: '#B96AC9',
    shore: '#1E293B',
    stroke: '#4B2354',
    baseColor: 0x497455,
    shoreColor: 0x9a8f74,
  },
  {
    id: 'roosevelt',
    polygon: ROOSEVELT_ISLAND_POLY,
    fill: '#C57AD3',
    shore: '#1E293B',
    stroke: '#4B2354',
    baseColor: 0x54785d,
    shoreColor: 0x9a8f74,
  },
];

/**
 * Traces a smooth, hand-drawn organic closed polygon on a 2D canvas using quadratic
 * midpoint curves so coastlines match the reference map smoothly.
 */
export function traceSmoothClosedPolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly MapPoint[],
  toCanvas: (wx: number, wz: number) => { cx: number; cy: number },
): void {
  const n = points.length;
  if (n < 3) return;
  const first = toCanvas(points[0][0], points[0][1]);
  const last = toCanvas(points[n - 1][0], points[n - 1][1]);
  const startX = (last.cx + first.cx) * 0.5;
  const startY = (last.cy + first.cy) * 0.5;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  for (let i = 0; i < n; i++) {
    const curr = toCanvas(points[i][0], points[i][1]);
    const next = toCanvas(points[(i + 1) % n][0], points[(i + 1) % n][1]);
    const midX = (curr.cx + next.cx) * 0.5;
    const midY = (curr.cy + next.cy) * 0.5;
    ctx.quadraticCurveTo(curr.cx, curr.cy, midX, midY);
  }
  ctx.closePath();
}

export interface AirportBadge {
  label: string;
  x: number;
  z: number;
}

export const MAP_AIRPORTS: readonly AirportBadge[] = [
  { label: 'LaGuardia', x: 1255, z: -515 },
  { label: 'JFK Airport', x: 1620, z: 685 },
  { label: 'Newark', x: -1640, z: -200 },
];

export interface MapUv {
  u: number;
  v: number;
}

const manhattanToUv = (wx: number, wz: number): MapUv => ({
  u: 0.502 + (wx / 732) * 0.036 - (wz / 732) * 0.068,
  v: 0.312 + (wx / 732) * 0.015 + (wz / 732) * 0.168,
});

const brooklynToUv = (wx: number, wz: number): MapUv => {
  const r = PLAYABLE_BOROUGH_BOUNDS.brooklyn;
  const tx = (wx - r.minX) / (r.maxX - r.minX);
  const tz = (wz - r.minZ) / (r.maxZ - r.minZ);
  return { u: 0.462 + tx * 0.185, v: 0.505 + tz * 0.245 };
};

const queensToUv = (wx: number, wz: number): MapUv => {
  const r = PLAYABLE_BOROUGH_BOUNDS.queens;
  const tx = (wx - r.minX) / (r.maxX - r.minX);
  const tz = (wz - r.minZ) / (r.maxZ - r.minZ);
  return { u: 0.585 + tx * 0.275, v: 0.315 + tz * 0.245 };
};

const bronxToUv = (wx: number, wz: number): MapUv => {
  const r = PLAYABLE_BOROUGH_BOUNDS.bronx;
  const tx = (wx - r.minX) / (r.maxX - r.minX);
  const tz = (wz - r.minZ) / (r.maxZ - r.minZ);
  return { u: 0.598 + tx * 0.185, v: 0.065 + tz * 0.16 };
};

const statenToUv = (wx: number, wz: number): MapUv => {
  const r = PLAYABLE_BOROUGH_BOUNDS.staten_island;
  const tx = (wx - r.minX) / (r.maxX - r.minX);
  const tz = (wz - r.minZ) / (r.maxZ - r.minZ);
  return { u: 0.105 + tx * 0.18, v: 0.678 + tz * 0.215 };
};

const lerpUv = (a: MapUv, b: MapUv, t: number): MapUv => {
  const c = Math.max(0, Math.min(1, t));
  return { u: a.u + (b.u - a.u) * c, v: a.v + (b.v - a.v) * c };
};

/**
 * Projects any playable 3D world coordinate directly onto its exact normalized (u, v) spot
 * inside the user's NYC reference map PNG (/assets/aistudio/1WBgZ9LiDCte5iKb-PmZuUQ_bd82fe17.png).
 */
export function worldToMapUv(wx: number, wz: number): MapUv {
  // Smooth interpolation along each of the 4 drivable inter-borough bridges
  const br = getBridgeAt(wx, wz);
  if (br) {
    if (br.id === 'brooklyn_bridge') {
      const t = (wx - br.minCoord) / (br.maxCoord - br.minCoord);
      return lerpUv(manhattanToUv(704, 64), brooklynToUv(952, 64), t);
    }
    if (br.id === 'queensboro_bridge') {
      const t = (wx - br.minCoord) / (br.maxCoord - br.minCoord);
      return lerpUv(manhattanToUv(704, -384), queensToUv(952, -384), t);
    }
    if (br.id === 'harlem_bridge') {
      const t = (br.maxCoord - wz) / (br.maxCoord - br.minCoord);
      return lerpUv(manhattanToUv(0, -704), bronxToUv(0, -952), t);
    }
    if (br.id === 'staten_bridge') {
      const t = (br.maxCoord - wx) / (br.maxCoord - br.minCoord);
      return lerpUv(manhattanToUv(-704, 320), statenToUv(-952, 320), t);
    }
  }

  // Direct Brooklyn ↔ Queens border connector
  if (isInsidePlayableRect(wx, wz, BROOKLYN_QUEENS_CONNECTOR, 6)) {
    const t = (wz - BROOKLYN_QUEENS_CONNECTOR.minZ) / (BROOKLYN_QUEENS_CONNECTOR.maxZ - BROOKLYN_QUEENS_CONNECTOR.minZ);
    return lerpUv(queensToUv(1200, -150), brooklynToUv(1200, -110), t);
  }

  // Outer playable borough hubs
  if (isInsidePlayableRect(wx, wz, PLAYABLE_BOROUGH_BOUNDS.brooklyn, 45)) {
    return brooklynToUv(wx, wz);
  }
  if (isInsidePlayableRect(wx, wz, PLAYABLE_BOROUGH_BOUNDS.queens, 45)) {
    return queensToUv(wx, wz);
  }
  if (isInsidePlayableRect(wx, wz, PLAYABLE_BOROUGH_BOUNDS.bronx, 60)) {
    return bronxToUv(wx, wz);
  }
  if (isInsidePlayableRect(wx, wz, PLAYABLE_BOROUGH_BOUNDS.staten_island, 60)) {
    return statenToUv(wx, wz);
  }

  // Manhattan (including Battery/Statue of Liberty side)
  if (wx < -740 && wz > 400 && wz < 580) {
    return { u: 0.375, v: 0.515 }; // Statue of Liberty island pixel
  }
  return manhattanToUv(wx, wz);
}

/** Exact UV endpoints of the 4 drivable bridge routes drawn softly over the reference map PNG. */
export const MAP_BRIDGE_UV_LINKS: readonly { from: MapUv; to: MapUv; color: string }[] = [
  { from: manhattanToUv(704, 64), to: brooklynToUv(952, 64), color: '#38BDF8' },
  { from: manhattanToUv(704, -384), to: queensToUv(952, -384), color: '#4ADE80' },
  { from: manhattanToUv(0, -704), to: bronxToUv(0, -952), color: '#FACC15' },
  { from: manhattanToUv(-704, 320), to: statenToUv(-952, 320), color: '#FB923C' },
  { from: queensToUv(1200, -150), to: brooklynToUv(1200, -110), color: '#E2E8F0' },
];

/**
 * Inverse projection: clicking any colored borough on the reference map image routes GPS
 * straight to the matching playable 3D coordinate inside that borough!
 */
export function mapUvToWorld(u: number, v: number): { wx: number; wz: number } {
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  // Staten Island (bottom-left orange)
  if (u < 0.38 && v > 0.62) {
    const r = PLAYABLE_BOROUGH_BOUNDS.staten_island;
    const tx = clamp((u - 0.105) / 0.18, 0.04, 0.96);
    const tz = clamp((v - 0.678) / 0.215, 0.04, 0.96);
    return { wx: Math.round(r.minX + tx * (r.maxX - r.minX)), wz: Math.round(r.minZ + tz * (r.maxZ - r.minZ)) };
  }

  // Bronx (top olive)
  if (v < 0.265 && u > 0.56) {
    const r = PLAYABLE_BOROUGH_BOUNDS.bronx;
    const tx = clamp((u - 0.598) / 0.185, 0.04, 0.96);
    const tz = clamp((v - 0.065) / 0.16, 0.04, 0.96);
    return { wx: Math.round(r.minX + tx * (r.maxX - r.minX)), wz: Math.round(r.minZ + tz * (r.maxZ - r.minZ)) };
  }

  // Brooklyn (south-central teal)
  if (v > 0.48 && u >= 0.39 && u <= 0.69) {
    const r = PLAYABLE_BOROUGH_BOUNDS.brooklyn;
    const tx = clamp((u - 0.462) / 0.185, 0.04, 0.96);
    const tz = clamp((v - 0.505) / 0.245, 0.04, 0.96);
    return { wx: Math.round(r.minX + tx * (r.maxX - r.minX)), wz: Math.round(r.minZ + tz * (r.maxZ - r.minZ)) };
  }

  // Queens (east green)
  if (u > 0.575 && v >= 0.265 && v <= 0.66) {
    const r = PLAYABLE_BOROUGH_BOUNDS.queens;
    const tx = clamp((u - 0.585) / 0.275, 0.04, 0.96);
    const tz = clamp((v - 0.315) / 0.245, 0.04, 0.96);
    return { wx: Math.round(r.minX + tx * (r.maxX - r.minX)), wz: Math.round(r.minZ + tz * (r.maxZ - r.minZ)) };
  }

  // Manhattan exact 2x2 inverse solve
  const du = u - 0.502;
  const dv = v - 0.312;
  const a = 0.036 / 732;
  const b = -0.068 / 732;
  const c = 0.015 / 732;
  const d = 0.168 / 732;
  const det = a * d - b * c;
  const wx = clamp(Math.round((d * du - b * dv) / det), -700, 700);
  const wz = clamp(Math.round((-c * du + a * dv) / det), -700, 700);
  return { wx, wz };
}

