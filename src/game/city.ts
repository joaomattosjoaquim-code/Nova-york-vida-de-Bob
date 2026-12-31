import * as THREE from 'three';
import { HOUSE_CATALOG } from './catalog';
import { CityTextures } from './textures';
import {
  getAnyBridgeDeckHeight,
  getOuterBoroughId,
  OUTER_LANDMASS_DEFS,
  PLAYABLE_ISLAND_COAST,
} from './mapGeography';
import { buildOuterBoroughs } from './outerBoroughs';
import { createCityProceduralPbr } from './proceduralPbr';
import { GraphicsTier, HouseId, InteriorId, SubwayStationInfo } from './types';

export const GRID_COUNT = 11;
export const BLOCK_PITCH = 128;
export const WORLD_HALF = (GRID_COUNT * BLOCK_PITCH) / 2; // 704m -> 1408m x 1408m expanded island
export const SHORE_MARGIN = 28; // Scenic waterfront promenade & full coastal road buffer all around the island
export const ROAD_COORDS: number[] = Array.from(
  { length: GRID_COUNT + 1 },
  (_, i) => (i - GRID_COUNT / 2) * BLOCK_PITCH,
);

export const SUBWAY_STATIONS: SubwayStationInfo[] = [
  { id: 'sub_times', name: 'Times Square · 42nd St', x: -48, z: 48 },
  { id: 'sub_park', name: 'Central Park · Feirinha', x: -48, z: -206 },
  { id: 'sub_wall', name: 'Wall Street · Downtown', x: 48, z: 304 },
  { id: 'sub_hudson', name: 'Vila Hudson', x: -336, z: 48 },
  { id: 'sub_brooklyn', name: 'Brooklyn · East Side', x: 336, z: 48 },
  { id: 'sub_beach', name: 'Praia de Coney', x: -48, z: 522 },
  { id: 'sub_harlem', name: 'Harlem Norte · 125th St', x: -48, z: -560 },
  { id: 'sub_hudson_w', name: 'Orla Hudson Oeste', x: -560, z: 48 },
  { id: 'sub_queens', name: 'Midtown Leste · Ponte', x: 560, z: -176 },
];

export interface StreetPropSpot {
  id: string;
  x: number;
  z: number;
  rotY: number;
  label: string;
}

export const NEWSSTAND_SPOTS: StreetPropSpot[] = [
  { id: 'news_1', x: -48.5, z: -18, rotY: Math.PI / 2, label: 'Banca Times Square' },
  { id: 'news_2', x: 48.5, z: 18, rotY: -Math.PI / 2, label: 'Banca Midtown' },
  { id: 'news_3', x: -176.5, z: 18, rotY: -Math.PI / 2, label: 'Banca 5ª Avenida' },
  { id: 'news_4', x: 176.5, z: -18, rotY: Math.PI / 2, label: 'Banca East Midtown' },
  { id: 'news_5', x: 48.5, z: 236, rotY: -Math.PI / 2, label: 'Banca Wall Street' },
  { id: 'news_6', x: -176.5, z: 236, rotY: -Math.PI / 2, label: 'Banca SoHo' },
  { id: 'news_7', x: 48.5, z: -536, rotY: -Math.PI / 2, label: 'Banca Harlem Norte' },
  { id: 'news_8', x: -536, z: 18, rotY: Math.PI / 2, label: 'Banca Orla Hudson' },
  { id: 'news_9', x: 536, z: 18, rotY: -Math.PI / 2, label: 'Banca Ponte Brooklyn' },
  { id: 'news_10', x: -304, z: 530, rotY: Math.PI, label: 'Banca Praia Oeste' },
  { id: 'news_bk_1', x: 1185, z: 80, rotY: 0, label: 'Banca DUMBO · Brooklyn' },
  { id: 'news_qn_1', x: 1280, z: -286, rotY: 0, label: 'Banca Flushing · Queens' },
  { id: 'news_bx_1', x: -46, z: -1080, rotY: Math.PI / 2, label: 'Banca Grand Concourse · Bronx' },
  { id: 'news_si_1', x: -1042, z: 262, rotY: 0, label: 'Banca Harbor Café · Staten Island' },
];

export const BUS_STOP_SPOTS: StreetPropSpot[] = [
  { id: 'bus_1', x: 49, z: -22, rotY: -Math.PI / 2, label: 'Ponto Times Square' },
  { id: 'bus_2', x: -49, z: 152, rotY: Math.PI / 2, label: 'Ponto Midtown Sul' },
  { id: 'bus_3', x: 177, z: 108, rotY: -Math.PI / 2, label: 'Ponto Lexington' },
  { id: 'bus_4', x: -177, z: -108, rotY: Math.PI / 2, label: 'Ponto 5ª Avenida' },
  { id: 'bus_5', x: 49, z: -148, rotY: -Math.PI / 2, label: 'Ponto Central Park Sul' },
  { id: 'bus_6', x: 305, z: 152, rotY: -Math.PI / 2, label: 'Ponto Brooklyn' },
  { id: 'bus_7', x: -305, z: 152, rotY: Math.PI / 2, label: 'Ponto Hudson' },
  { id: 'bus_8', x: 49, z: 420, rotY: -Math.PI / 2, label: 'Ponto Praia Coney' },
  { id: 'bus_9', x: -49, z: -536, rotY: Math.PI / 2, label: 'Ponto Harlem Norte' },
  { id: 'bus_10', x: -536, z: 152, rotY: Math.PI / 2, label: 'Ponto Orla Hudson' },
  { id: 'bus_11', x: 536, z: -148, rotY: -Math.PI / 2, label: 'Ponto Midtown Leste' },
  { id: 'bus_12', x: 692, z: -48, rotY: -Math.PI / 2, label: 'Ponto Acesso Ponte' },
  { id: 'bus_bk_dumbo', x: 1020, z: 80, rotY: 0, label: 'Ponto DUMBO · Brooklyn' },
  { id: 'bus_bk_arena', x: 1245, z: 306, rotY: 0, label: 'Ponto Brooklyn Arena' },
  { id: 'bus_qn_lga', x: 1138, z: -400, rotY: 0, label: 'Ponto Aeroporto LaGuardia' },
  { id: 'bus_qn_uni', x: 1184, z: -290, rotY: -Math.PI / 2, label: 'Ponto Unisphere · Queens' },
  { id: 'bus_bx_stad', x: 30, z: -1200, rotY: -Math.PI / 2, label: 'Ponto Estádio · Bronx' },
  { id: 'bus_bx_arthur', x: -140, z: -1116, rotY: 0, label: 'Ponto Arthur Ave · Bronx' },
  { id: 'bus_si_ferry', x: -1012, z: 500, rotY: -Math.PI / 2, label: 'Ponto Ferry · Staten Island' },
];

export const ATM_SPOTS: StreetPropSpot[] = [
  { id: 'atm_bank', x: 16, z: 121, rotY: 0, label: 'Caixa Eletrônico Banco NY' },
  { id: 'atm_market', x: -112, z: 121, rotY: 0, label: 'Caixa Eletrônico Mercado 24H' },
  { id: 'atm_burger', x: 144, z: -135, rotY: 0, label: "Caixa Eletrônico Mc'Junior's" },
  { id: 'atm_clothes', x: 148, z: 116, rotY: 0, label: 'Caixa Eletrônico Complexo Comercial' },
  { id: 'atm_times', x: 46, z: 42, rotY: -Math.PI / 2, label: 'Caixa Eletrônico Times Square' },
  { id: 'atm_sports', x: 240, z: 121, rotY: 0, label: 'Caixa Eletrônico Esportes' },
  { id: 'atm_nypd', x: -236, z: -135, rotY: 0, label: 'Caixa Eletrônico West Midtown' },
  { id: 'atm_beach', x: -24, z: 531, rotY: Math.PI, label: 'Caixa Eletrônico Calçadão' },
  { id: 'atm_harlem', x: 16, z: -554, rotY: 0, label: 'Caixa Eletrônico Harlem Norte' },
  { id: 'atm_hudson_w', x: -554, z: 16, rotY: Math.PI / 2, label: 'Caixa Eletrônico Orla Hudson' },
  { id: 'atm_queens', x: 554, z: -16, rotY: -Math.PI / 2, label: 'Caixa Eletrônico Midtown Leste' },
  { id: 'atm_bridge', x: 692, z: 28, rotY: -Math.PI / 2, label: 'Caixa Eletrônico Praça da Ponte' },
  { id: 'atm_bk_diner', x: 1248, z: 196, rotY: 0, label: 'Caixa Eletrônico Bklyn Diner' },
  { id: 'atm_bk_arena', x: 1262, z: 382, rotY: -Math.PI / 2, label: 'Caixa Eletrônico Brooklyn Arena' },
  { id: 'atm_qn_lga', x: 1110, z: -468, rotY: 0, label: 'Caixa Eletrônico LaGuardia' },
  { id: 'atm_qn_flush', x: 1320, z: -286, rotY: 0, label: 'Caixa Eletrônico Flushing' },
  { id: 'atm_bx_stad', x: 114, z: -1218, rotY: -Math.PI / 2, label: 'Caixa Eletrônico Bronx Stadium' },
  { id: 'atm_bx_arthur', x: -256, z: -1204, rotY: Math.PI / 2, label: 'Caixa Eletrônico Arthur Ave' },
  { id: 'atm_si_cafe', x: -1014, z: 254, rotY: 0, label: 'Caixa Eletrônico Harbor Café' },
];

export const CHOP_SHOP_POS = { x: 256, z: 158, label: 'Desmanche Clandestino' };

export interface ParkingSpot {
  x: number;
  z: number;
  yaw: number;
  preferKind?: 'sedan' | 'hatch' | 'motorcycle' | 'scooter' | 'sports' | 'convertible' | 'suv' | 'taxi' | 'muscle';
}

export const PARKING_SPOTS: ParkingSpot[] = [
  // 0. Bob's Starter House Front Driveway (Vila Hudson, house_hudson x=-408, z=-24)
  { x: -398, z: -10, yaw: 0, preferKind: 'hatch' },
  // 1. Super Cars Zone Parking Lot
  { x: -152, z: 22, yaw: 0, preferKind: 'motorcycle' },
  { x: -144, z: 22, yaw: 0, preferKind: 'sedan' },
  { x: -136, z: 22, yaw: 0, preferKind: 'convertible' },
  { x: -120, z: 22, yaw: 0, preferKind: 'scooter' },
  { x: -112, z: 22, yaw: 0, preferKind: 'muscle' },
  // 2. Banco de Nova York Parking Lot
  { x: -24, z: 152, yaw: 0, preferKind: 'suv' },
  { x: -16, z: 152, yaw: 0, preferKind: 'hatch' },
  { x: 16, z: 152, yaw: 0, preferKind: 'sports' },
  { x: 24, z: 152, yaw: 0, preferKind: 'motorcycle' },
  // 3. Mercado 24H Parking Lot
  { x: -152, z: 152, yaw: 0, preferKind: 'scooter' },
  { x: -144, z: 152, yaw: 0, preferKind: 'taxi' },
  { x: -112, z: 152, yaw: 0, preferKind: 'sedan' },
  // 4. Concessionária NYC Parking Lot
  { x: 104, z: 22, yaw: 0, preferKind: 'sports' },
  { x: 112, z: 22, yaw: 0, preferKind: 'motorcycle' },
  { x: 144, z: 22, yaw: 0, preferKind: 'convertible' },
  // 5. Praia de Coney Parking Lot
  { x: -144, z: 522, yaw: Math.PI, preferKind: 'convertible' },
  { x: -136, z: 522, yaw: Math.PI, preferKind: 'scooter' },
  { x: -120, z: 522, yaw: Math.PI, preferKind: 'suv' },
  { x: -112, z: 522, yaw: Math.PI, preferKind: 'motorcycle' },
  // 6. Residential Village Driveways & House Garages
  { x: 370, z: 117.5, yaw: 0, preferKind: 'muscle' },       // house_brooklyn
  { x: -270, z: -266.5, yaw: 0, preferKind: 'suv' },       // house_manhattan
  { x: 370, z: 421.5, yaw: 0, preferKind: 'convertible' }, // house_beach
  { x: -350, z: -10, yaw: 0, preferKind: 'sedan' },
  { x: -350, z: 117.5, yaw: 0, preferKind: 'suv' },
  { x: 322, z: -10, yaw: 0, preferKind: 'scooter' },
  { x: 418, z: 117.5, yaw: 0, preferKind: 'motorcycle' },
  { x: -222, z: -266.5, yaw: 0, preferKind: 'hatch' },
  // 7. Outer Expanded Districts (Harlem Norte, Orla Hudson, Midtown Leste, Ponte do Brooklyn)
  { x: -22, z: -560, yaw: 0, preferKind: 'muscle' },
  { x: 22, z: -560, yaw: 0, preferKind: 'sports' },
  { x: -556, z: 117.5, yaw: Math.PI / 2, preferKind: 'suv' },
  { x: -556, z: -117.5, yaw: Math.PI / 2, preferKind: 'convertible' },
  { x: 556, z: -12, yaw: -Math.PI / 2, preferKind: 'taxi' },
  { x: 556, z: 140, yaw: -Math.PI / 2, preferKind: 'motorcycle' },
  { x: 642, z: 24, yaw: Math.PI / 2, preferKind: 'sports' },
  { x: 642, z: 104, yaw: Math.PI / 2, preferKind: 'sedan' },
  // 8. Outer NYC Boroughs (Brooklyn, Queens, Bronx, Staten Island!)
  { x: 1060, z: 74, yaw: Math.PI / 2, preferKind: 'muscle' },
  { x: 1230, z: 284, yaw: Math.PI / 2, preferKind: 'sports' },
  { x: 1384, z: 128, yaw: 0, preferKind: 'convertible' },
  { x: 1085, z: 300, yaw: Math.PI / 2, preferKind: 'scooter' },
  { x: 1164, z: -435, yaw: Math.PI / 2, preferKind: 'taxi' },
  { x: 1265, z: -435, yaw: Math.PI / 2, preferKind: 'suv' },
  { x: 1345, z: -204, yaw: Math.PI / 2, preferKind: 'sports' },
  { x: 1152, z: -380, yaw: Math.PI / 2, preferKind: 'sedan' },
  { x: -16, z: -1060, yaw: 0, preferKind: 'muscle' },
  { x: 16, z: -1150, yaw: Math.PI, preferKind: 'suv' },
  { x: 115, z: -1112, yaw: Math.PI / 2, preferKind: 'motorcycle' },
  { x: -232, z: -1140, yaw: 0, preferKind: 'sedan' },
  { x: -1028, z: 312, yaw: Math.PI / 2, preferKind: 'hatch' },
  { x: -1192, z: 505, yaw: 0, preferKind: 'convertible' },
];

export function isInsideCentralPark(x: number, z: number, margin = 0): boolean {
  return (
    x > -54 - margin &&
    x < 182 + margin &&
    z > -438 - margin &&
    z < -202 + margin
  );
}

export const PARK_LAKE_CX = 64;
export const PARK_LAKE_CZ = -320;
export const PARK_LAKE_RADIUS = 34;
export const PARK_BRIDGE_HALF_SPAN = 36;
export const PARK_BRIDGE_HALF_W = 4.6;
export const PARK_BRIDGE_ARCH_H = 3.2;

export const PARK_FENCE_MIN_X = -48.5;
export const PARK_FENCE_MAX_X = 176.5;
export const PARK_FENCE_MIN_Z = -432.5;
export const PARK_FENCE_MAX_Z = -207.5;

export function getParkBridgeDeckHeight(x: number, z: number): number | null {
  const dx = x - PARK_LAKE_CX;
  const dz = z - PARK_LAKE_CZ;
  if (Math.abs(dx) <= PARK_BRIDGE_HALF_SPAN && Math.abs(dz) <= PARK_BRIDGE_HALF_W) {
    const t = dx / PARK_BRIDGE_HALF_SPAN; // -1 .. 1
    // Smooth cosine arch blending seamlessly into park ground at both ends
    return 0.08 + PARK_BRIDGE_ARCH_H * Math.pow(Math.cos(t * Math.PI * 0.5), 1.35);
  }
  return null;
}

export const BROOKLYN_BRIDGE_START_X = WORLD_HALF; // 704
export const BROOKLYN_BRIDGE_MID_X = WORLD_HALF + 256; // 960 (seamless landing in Brooklyn!)
export const BROOKLYN_BRIDGE_END_X = WORLD_HALF + 216; // 920 (visual span; extended in outerBoroughs.ts)
export const BROOKLYN_BRIDGE_Z = 64;
export const BROOKLYN_BRIDGE_HALF_W = 10.5;
export const BROOKLYN_BRIDGE_DECK_H = 3.8;

export function getBrooklynBridgeDeckHeight(x: number, z: number): number | null {
  const startX = 734;
  const endX = 964;
  if (
    x >= startX &&
    x <= endX &&
    Math.abs(z - BROOKLYN_BRIDGE_Z) <= BROOKLYN_BRIDGE_HALF_W + 0.6
  ) {
    const t = Math.max(0, Math.min(1, (x - startX) / (endX - startX)));
    // Smooth sine-squared arch meeting y=0 flatly at both curved shore aprons!
    const s = Math.sin(t * Math.PI);
    return 4.0 * s * s;
  }
  return null;
}

export interface SpeedRadarSpot {
  id: string;
  label: string;
  x: number;
  z: number;
  axis: 'ns' | 'ew';
  poleOffset: number;
  minSpeedKmh: number;
  fine: number;
}

export const SPEED_RADAR_SPOTS: SpeedRadarSpot[] = [
  {
    id: 'radar_times_n',
    label: 'Radar Av. Times Square',
    x: -64,
    z: 0,
    axis: 'ns',
    poleOffset: 14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_lexington',
    label: 'Radar Lexington Ave',
    x: 192,
    z: 0,
    axis: 'ns',
    poleOffset: 14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_brooklyn_way',
    label: 'Radar Via Ponte Brooklyn',
    x: 420,
    z: 64,
    axis: 'ew',
    poleOffset: -14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_wall_st',
    label: 'Radar Wall Street',
    x: 64,
    z: 256,
    axis: 'ns',
    poleOffset: 14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_west_hwy',
    label: 'Radar 5ª Avenida Oeste',
    x: -192,
    z: 256,
    axis: 'ns',
    poleOffset: -14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_harlem',
    label: 'Radar Expresso Harlem Norte',
    x: 64,
    z: -512,
    axis: 'ns',
    poleOffset: 14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_hudson_outer',
    label: 'Radar Marginal Hudson Oeste',
    x: -576,
    z: 0,
    axis: 'ns',
    poleOffset: -14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
  {
    id: 'radar_bridge_ramp',
    label: 'Radar Acesso Ponte Brooklyn',
    x: 592,
    z: 64,
    axis: 'ew',
    poleOffset: -14.0,
    minSpeedKmh: 85,
    fine: 150,
  },
];

export function getGroundHeight(x: number, z: number): number {
  const brooklynH = getBrooklynBridgeDeckHeight(x, z);
  if (brooklynH !== null) return brooklynH;
  const anyBridgeH = getAnyBridgeDeckHeight(x, z);
  if (anyBridgeH !== null) return anyBridgeH;
  if (Math.abs(x) >= WORLD_HALF || Math.abs(z) >= WORLD_HALF) return 0.1;
  const bridgeH = getParkBridgeDeckHeight(x, z);
  if (bridgeH !== null) return bridgeH;
  if (z >= 462) return 0.095;
  if (x >= -50.5 && x <= 178.5 && z >= -434.5 && z <= -205.5) return 0.06;
  const distToBlockX = Math.abs(x - Math.round(x / BLOCK_PITCH) * BLOCK_PITCH);
  const distToBlockZ = Math.abs(z - Math.round(z / BLOCK_PITCH) * BLOCK_PITCH);
  if (distToBlockX <= 50.5 && distToBlockZ <= 50.5) return 0.22;
  return 0;
}

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityPOI {
  id:
    | 'garage'
    | 'dealer'
    | 'paint'
    | 'clothes'
    | 'burger'
    | 'market'
    | 'sports_shop'
    | 'gun_shop'
    | 'bank'
    | 'police_station'
    | 'fire_station'
    | 'job_midtown'
    | 'job_downtown'
    | 'job_park'
    | 'beach'
    | 'chop_shop'
    | 'bk_dumbo'
    | 'bk_court'
    | 'bk_barclays'
    | 'bk_diner'
    | 'bk_burger'
    | 'bk_clothes'
    | 'bk_police'
    | 'bk_park'
    | 'qn_laguardia'
    | 'qn_unisphere'
    | 'qn_flushing'
    | 'qn_burger'
    | 'qn_clothes'
    | 'qn_police'
    | 'qn_park'
    | 'bx_stadium'
    | 'bx_conservatory'
    | 'bx_arthur'
    | 'bx_zoo'
    | 'bx_burger'
    | 'bx_clothes'
    | 'bx_police'
    | 'bx_park'
    | 'si_lighthouse'
    | 'si_ferry'
    | 'si_burger'
    | 'si_clothes'
    | 'si_police'
    | 'si_park'
    | HouseId;
  label: string;
  x: number;
  z: number;
  color: number;
  interiorId?: InteriorId;
  housePrice?: number;
}

export const CITY_POIS: CityPOI[] = [
  {
    id: 'burger',
    label: "Hamburgueria Mc'Junior's",
    x: 128,
    z: -132,
    color: 0xef4444,
    interiorId: 'burger',
  },
  {
    id: 'clothes',
    label: 'Loja de Roupas 5ª Av',
    x: 130,
    z: 117,
    color: 0xf472b6,
    interiorId: 'clothes',
  },
  {
    id: 'dealer',
    label: 'Concessionária NYC',
    x: 128,
    z: -4,
    color: 0xfacc15,
    interiorId: 'dealer',
  },
  {
    id: 'bank',
    label: 'Banco de Nova York',
    x: 0,
    z: 124,
    color: 0xfacc15,
    interiorId: 'bank',
  },
  {
    id: 'market',
    label: 'Mercado 24H NYC',
    x: -128,
    z: 124,
    color: 0x10b981,
    interiorId: 'market',
  },
  {
    id: 'gun_shop',
    label: 'Loja de Armas NYC',
    x: 112,
    z: 117,
    color: 0xef4444,
    interiorId: 'gun_shop',
  },
  {
    id: 'sports_shop',
    label: 'Loja Esportes & Tech',
    x: 256,
    z: 124,
    color: 0x38bdf8,
    interiorId: 'sports_shop',
  },
  {
    id: 'garage',
    label: 'Super Cars Zone',
    x: -128,
    z: -4,
    color: 0x38bdf8,
    interiorId: 'garage',
  },
  ...HOUSE_CATALOG.map((h) => ({
    id: h.id,
    label: h.name,
    x: h.x,
    z: h.doorZ,
    color: h.price === 0 ? 0x22c55e : 0xf59e0b,
    interiorId: h.id as InteriorId,
    housePrice: h.price,
  })),
  {
    id: 'police_station',
    label: 'Delegacia NYPD',
    x: -256,
    z: -132,
    color: 0x3b82f6,
    interiorId: 'police_station',
  },
  {
    id: 'fire_station',
    label: 'Corpo de Bombeiros FDNY',
    x: 256,
    z: -132,
    color: 0xf97316,
    interiorId: 'fire_station',
  },
  {
    id: 'paint',
    label: 'Oficina & Pintura ($120)',
    x: -256,
    z: 256,
    color: 0xa855f7,
  },
  {
    id: 'chop_shop',
    label: 'Desmanche Clandestino',
    x: CHOP_SHOP_POS.x,
    z: CHOP_SHOP_POS.z,
    color: 0xef4444,
  },
  {
    id: 'job_midtown',
    label: 'Central de Entregas',
    x: 0,
    z: -64,
    color: 0x3b82f6,
  },
  {
    id: 'job_downtown',
    label: 'Ponto de Táxi Wall St',
    x: 192,
    z: 320,
    color: 0x3b82f6,
  },
  {
    id: 'job_park',
    label: 'Passeio Central Park',
    x: -64,
    z: -320,
    color: 0x3b82f6,
  },
  {
    id: 'beach',
    label: 'Praia & Calçadão Coney',
    x: 0,
    z: 562,
    color: 0x06b6d4,
  },
  {
    id: 'bk_dumbo',
    label: 'Brooklyn · DUMBO & Brownstones',
    x: 1085,
    z: 64,
    color: 0x38bdf8,
  },
  {
    id: 'bk_court',
    label: 'Brooklyn · Quadra & Parque',
    x: 1090,
    z: 365,
    color: 0x38bdf8,
  },
  {
    id: 'bk_barclays',
    label: 'Brooklyn · Arena & Shows',
    x: 1255,
    z: 382,
    color: 0x38bdf8,
  },
  {
    id: 'bk_diner',
    label: 'Brooklyn · Diner & Bedford Ave',
    x: 1272,
    z: 215,
    color: 0x38bdf8,
  },
  {
    id: 'bk_burger',
    label: "King's Grill · Brooklyn",
    x: 1272,
    z: 194,
    color: 0xef4444,
    interiorId: 'burger',
  },
  {
    id: 'bk_clothes',
    label: 'Bklyn Threads · Moda',
    x: 1285,
    z: 8,
    color: 0xf472b6,
    interiorId: 'clothes',
  },
  {
    id: 'bk_police',
    label: 'Delegacia NYPD 78th · Brooklyn',
    x: 1416,
    z: 102,
    color: 0x3b82f6,
    interiorId: 'police_station',
  },
  {
    id: 'bk_park',
    label: 'Prospect Park · Brooklyn',
    x: 1085,
    z: 224,
    color: 0x22c55e,
  },
  {
    id: 'qn_laguardia',
    label: 'Queens · Aeroporto LaGuardia',
    x: 1240,
    z: -482,
    color: 0x4ade80,
  },
  {
    id: 'qn_unisphere',
    label: 'Queens · Praça Unisphere',
    x: 1102,
    z: -290,
    color: 0x4ade80,
  },
  {
    id: 'qn_flushing',
    label: 'Queens · Flushing & Astoria',
    x: 1320,
    z: -280,
    color: 0x4ade80,
  },
  {
    id: 'qn_burger',
    label: 'Queens Bite · Hamburgueria',
    x: 1290,
    z: -285,
    color: 0xef4444,
    interiorId: 'burger',
  },
  {
    id: 'qn_clothes',
    label: 'Queens Style · Roupas',
    x: 1368,
    z: -285,
    color: 0xf472b6,
    interiorId: 'clothes',
  },
  {
    id: 'qn_police',
    label: 'Delegacia NYPD 114th · Queens',
    x: 1054,
    z: -196,
    color: 0x3b82f6,
    interiorId: 'police_station',
  },
  {
    id: 'qn_park',
    label: 'Flushing Meadows Corona Park',
    x: 1102,
    z: -332,
    color: 0x22c55e,
  },
  {
    id: 'bx_stadium',
    label: 'Bronx · Estádio de Beisebol',
    x: 110,
    z: -1215,
    color: 0xeab308,
  },
  {
    id: 'bx_conservatory',
    label: 'Bronx · Jardim Botânico',
    x: -212,
    z: -1330,
    color: 0xeab308,
  },
  {
    id: 'bx_arthur',
    label: 'Bronx · Arthur Ave Little Italy',
    x: -242,
    z: -1210,
    color: 0xeab308,
  },
  {
    id: 'bx_zoo',
    label: 'Bronx · Entrada do Zoo',
    x: 212,
    z: -1028,
    color: 0xeab308,
  },
  {
    id: 'bx_burger',
    label: 'Bronx Burger · Hamburgueria',
    x: -76,
    z: -1056,
    color: 0xef4444,
    interiorId: 'burger',
  },
  {
    id: 'bx_clothes',
    label: 'Bronx Kicks · Moda Urbana',
    x: 78,
    z: -1056,
    color: 0xf472b6,
    interiorId: 'clothes',
  },
  {
    id: 'bx_police',
    label: 'Delegacia NYPD 44th · Bronx',
    x: 116,
    z: -1312,
    color: 0x3b82f6,
    interiorId: 'police_station',
  },
  {
    id: 'bx_park',
    label: 'Crotona Park · Bronx',
    x: 256,
    z: -1372,
    color: 0x22c55e,
  },
  {
    id: 'si_lighthouse',
    label: 'Staten Island · Farol da Costa',
    x: -1220,
    z: 460,
    color: 0xf97316,
  },
  {
    id: 'si_ferry',
    label: 'Staten Island · Terminal Ferry',
    x: -1012,
    z: 515,
    color: 0xf97316,
  },
  {
    id: 'si_burger',
    label: 'Island Grill · Staten Island',
    x: -1028,
    z: 256,
    color: 0xef4444,
    interiorId: 'burger',
  },
  {
    id: 'si_clothes',
    label: 'Seaside Moda · Staten Island',
    x: -1258,
    z: 248,
    color: 0xf472b6,
    interiorId: 'clothes',
  },
  {
    id: 'si_police',
    label: 'NYPD Posto Costeiro · Staten Island',
    x: -1042,
    z: 452,
    color: 0x3b82f6,
    interiorId: 'police_station',
  },
  {
    id: 'si_park',
    label: 'Silver Lake Park · Staten Island',
    x: -1248,
    z: 344,
    color: 0x22c55e,
  },
];

export function getDistrictName(x: number, z: number): string {
  const outer = getOuterBoroughId(x, z);
  if (outer === 'bronx') {
    if (x >= 70 && z <= -1110) return 'Bronx · Estádio';
    if (x >= 120 && z > -1110) return 'Bronx · Bronx Zoo';
    if (x <= -120 && z <= -1300) return 'Bronx · Jardim Botânico';
    if (x <= -120 && z > -1300) return 'Bronx · Arthur Ave';
    return 'Bronx · Grand Concourse';
  }
  if (outer === 'queens') {
    if (z <= -430) return 'Queens · Aeroporto LaGuardia';
    if (x <= 1160) return 'Queens · Flushing Unisphere';
    return 'Queens · Flushing & Astoria';
  }
  if (outer === 'brooklyn') {
    if (z <= 120) return 'Brooklyn · DUMBO';
    if (x >= 1220 && z >= 310) return 'Brooklyn · Arena';
    if (z >= 310) return 'Brooklyn · Quadra & Parque';
    if (x >= 1220) return 'Brooklyn · Bedford Ave';
    return 'Brooklyn · Brownstones';
  }
  if (outer === 'staten_island') {
    if (x >= -1060 && z >= 440) return 'Staten Island · Ferry';
    return z >= 400 ? 'Staten Island · Farol' : 'Staten Island · Vila Costeira';
  }
  // Core Manhattan zones
  if (z <= -510) return 'Manhattan · Harlem Norte';
  if (x >= 460) return 'Manhattan · East Side';
  if (z >= 490) return 'Manhattan · Battery Beach';
  if (x <= -480) return 'Manhattan · Orla Hudson';
  if (x > -80 && x < 200 && z > -460 && z < -180) return 'Manhattan · Central Park';
  if (x <= -200 && x >= -312 && z <= -198 && z >= -312) return 'Manhattan · Vila do Parque';
  if (Math.abs(x) < 190 && Math.abs(z) < 170) return 'Manhattan · Times Square';
  if (z >= 210 && Math.abs(x) < 280) return 'Manhattan · Wall Street';
  if (x <= -280) return 'Manhattan · Vila Hudson';
  return 'Manhattan';
}

export interface CityBuildResult {
  group: THREE.Group;
  colliders: BuildingCollider[];
  poiRings: THREE.Mesh[];
  lampBulbMat: THREE.MeshBasicMaterial;
  lampGlowMat: THREE.PointsMaterial;
  lampPoolMat: THREE.MeshBasicMaterial;
  lampConeMat: THREE.MeshBasicMaterial;
  disposables: { dispose: () => void }[];
  getNearbyLamps: (px: number, pz: number, maxCount: number) => { x: number; z: number; color: number }[];
  updateStreaming: (
    px: number,
    pz: number,
    streamRadius: number,
    maxBuildsPerFrame?: number,
    forwardX?: number,
    forwardZ?: number,
    minIntervalMs?: number,
    manageVisibility?: boolean,
  ) => void;
  updateViewCulling: (
    frustum: THREE.Frustum | null,
    px: number,
    pz: number,
    streamRadius: number,
  ) => void;
  updateOwnedHouseVisuals: (activeHomeId: HouseId) => void;
  setAtmReady: (atmId: string, ready: boolean) => void;
  updateOcean: (timeSec: number, isNight: boolean, twilight: number) => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface TransformEntry {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  tint: number;
}

interface SignPlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  texIdx: number;
  small?: boolean;
  houseId?: HouseId;
}

interface WallAdPlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  sx: number;
  sy: number;
  texIdx: number;
  isGiant?: boolean;
  isLedFrame?: boolean;
  borderHex?: number;
}

interface DoorPlacement {
  x: number;
  z: number;
  accent: number;
  isGarage?: boolean;
  isSmallHouse?: boolean;
  houseId?: HouseId;
}

interface ChunkBlueprint {
  key: string;
  cx: number;
  cz: number;
  centerX: number;
  centerZ: number;
  bounds: THREE.Box3;
  built: boolean;
  group: THREE.Group | null;
  cullableGroups?: { obj: THREE.Object3D; sphere: THREE.Sphere }[];
  glassBuildings: TransformEntry[];
  warmBuildings: TransformEntry[];
  brickBuildings: TransformEntry[];
  brownstoneBuildings: TransformEntry[];
  apartmentBuildings: TransformEntry[];
  shopBuildings: TransformEntry[];
  artDecoBuildings: TransformEntry[];
  modernBuildings: TransformEntry[];
  houseWalls: TransformEntry[];
  houseRoofs: TransformEntry[];
  houseLawns: TransformEntry[];
  houseDetails: TransformEntry[];
  driveways: TransformEntry[];
  garageDoors: TransformEntry[];
  roofDetails: TransformEntry[];
  awnings: TransformEntry[];
  sidewalkSlabs: TransformEntry[];
  treePositions: {
    x: number;
    z: number;
    scale: number;
    tint: number;
    pine?: boolean;
    style?: 'elm' | 'maple' | 'pine' | 'ornamental';
    hasPit?: boolean;
  }[];
  palmPositions: { x: number; z: number; scale: number }[];
  umbrellaPositions: { x: number; z: number; tint: number }[];
  towelPositions: { x: number; z: number; tint: number }[];
  benchPositions: { x: number; z: number; rotY: number }[];
  flowerPositions: { x: number; z: number; tint: number }[];
  waterTowerPositions: { x: number; y: number; z: number }[];
  litSpirePositions: { x: number; y: number; z: number; sx: number; h: number; warm: boolean }[];
  lampPositions: { x: number; z: number }[];
  hydrantPositions: { x: number; z: number }[];
  trashCanPositions: { x: number; z: number }[];
  mailboxPositions: { x: number; z: number }[];
  signPlacements: SignPlacement[];
  wallAdPlacements: WallAdPlacement[];
  doorPlacements: DoorPlacement[];
  outdoorPlacements: [number, number, number, number, number, boolean?][];
  clockAdSpots: [number, number, number][];
  trafficLights: [number, number, number][];
  hotDogSpots: [number, number][];
  parkingLots: { cx: number; cz: number; w: number; d: number; bays: number; facing: 1 | -1 }[];
  newsstands: StreetPropSpot[];
  busStops: StreetPropSpot[];
  subways: SubwayStationInfo[];
  pois: CityPOI[];
  playgrounds: { cx: number; cz: number }[];
  atms: StreetPropSpot[];
  miniFairs: { x: number; z: number; tint: number; rotY?: number }[];
  hasChopShop?: boolean;
  hasParkCore?: boolean;
  hasBeachCore?: boolean;
  hasBrooklynBridge?: boolean;
  hasStatueLiberty?: boolean;
  hasEmpireSpire?: boolean;
  hasChrysler?: boolean;
  hasTimesSquarePlaza?: boolean;
  hasPaintSign?: boolean;
}

const CHUNK_DIM = 6;

function getChunkCoords(x: number, z: number): { cx: number; cz: number } {
  const cx = Math.max(0, Math.min(CHUNK_DIM - 1, Math.floor((x + WORLD_HALF) / 235)));
  const cz = Math.max(0, Math.min(CHUNK_DIM - 1, Math.floor((z + WORLD_HALF) / 235)));
  return { cx, cz };
}

function getChunkCenter(c: number): number {
  return -587 + c * 235;
}

export function buildNewYorkCity(
  textures: CityTextures,
  tier: GraphicsTier,
  initialActiveHomeId: HouseId = 'house_hudson',
): CityBuildResult {
  const group = new THREE.Group();
  const colliders: BuildingCollider[] = [];
  const poiRings: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];
  const rand = seededRand(19852026);
  let currentActiveHomeId: HouseId = initialActiveHomeId;

  const houseSignMeshes = new Map<HouseId, THREE.Mesh>();
  const housePoiRings = new Map<HouseId, THREE.Mesh>();
  const houseDoormats = new Map<HouseId, THREE.Mesh>();
  const atmScreenMeshes = new Map<string, THREE.Mesh>();

  const pbr = tier !== 'low' ? createCityProceduralPbr() : null;
  if (pbr) disposables.push(pbr);

  const defaultNormalScale = new THREE.Vector2(0.45, 0.45);
  const makeCityMat = (
    opts: THREE.MeshStandardMaterialParameters,
  ): THREE.Material => {
    if (tier === 'low') {
      const mat = new THREE.MeshLambertMaterial({
        color: opts.color ?? 0xffffff,
        map: opts.map ?? null,
        emissive: opts.emissive ?? 0x000000,
      });
      disposables.push(mat);
      return mat;
    }
    const mat = new THREE.MeshStandardMaterial({
      color: opts.color ?? 0xffffff,
      map: opts.map ?? null,
      emissive: opts.emissive ?? 0x000000,
      roughness: opts.roughnessMap ? 1.0 : (opts.roughness ?? 0.8),
      metalness: opts.metalness ?? 0.06,
      roughnessMap: opts.roughnessMap ?? null,
      normalMap: opts.normalMap ?? null,
      normalScale: opts.normalScale ?? defaultNormalScale,
      aoMap: opts.aoMap ?? null,
      aoMapIntensity: opts.aoMapIntensity ?? 0.55,
      envMapIntensity: opts.envMapIntensity ?? 0.48,
    });
    disposables.push(mat);
    return mat;
  };

  // ==================== SHARED MATERIALS & GEOMETRIES (Zero duplicated allocations per chunk!) ====================
  const sharedUnitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const sharedRoofConeGeo = new THREE.ConeGeometry(1, 1, 4);
  sharedRoofConeGeo.rotateY(Math.PI / 4);
  const sharedSignGeo = new THREE.PlaneGeometry(14, 3.6);
  const sharedSmallSignGeo = new THREE.PlaneGeometry(4.4, 1.15);
  const sharedWallAdGeo = new THREE.PlaneGeometry(1, 1);
  const sharedRingGeo = new THREE.RingGeometry(3.8, 4.8, 24);
  sharedRingGeo.rotateX(-Math.PI / 2);

  disposables.push(
    sharedUnitBoxGeo,
    sharedRoofConeGeo,
    sharedSignGeo,
    sharedSmallSignGeo,
    sharedWallAdGeo,
    sharedRingGeo,
  );

  const nrmSoft = new THREE.Vector2(0.38, 0.38);
  const nrmCrisp = new THREE.Vector2(0.55, 0.55);

  const matSidewalk = makeCityMat({
    map: textures.sidewalkTile,
    color: 0xffffff,
    roughness: 0.88,
    roughnessMap: pbr?.sidewalk.roughnessMap,
    normalMap: pbr?.sidewalk.normalMap,
    normalScale: nrmSoft,
    aoMap: pbr?.sidewalk.aoMap,
    aoMapIntensity: 0.58,
  });
  const makeSimpleBuildingMat = (
    opts: { map?: THREE.Texture | null; color?: number; emissive?: number },
  ): THREE.Material => {
    const mat = new THREE.MeshLambertMaterial({
      color: opts.color ?? 0xffffff,
      map: opts.map ?? null,
      emissive: opts.emissive ?? 0x000000,
    });
    disposables.push(mat);
    return mat;
  };
  const matGlass = makeCityMat({
    map: textures.facadeGlass,
    roughness: 0.22,
    metalness: 0.5,
    aoMap: pbr?.facade.aoMap,
    aoMapIntensity: 0.35,
    envMapIntensity: 0.85,
  });
  const matWarm = makeCityMat({
    map: textures.facadeWarm,
    roughness: 0.62,
    metalness: 0.16,
    aoMap: pbr?.facade.aoMap,
    aoMapIntensity: 0.4,
    envMapIntensity: 0.58,
  });
  const matBrick = makeSimpleBuildingMat({
    map: textures.facadeBrick,
  });
  const matBrownstone = makeSimpleBuildingMat({
    map: textures.facadeBrownstone,
  });
  const matApartment = makeSimpleBuildingMat({
    map: textures.facadeApartment,
  });
  const matShop = makeSimpleBuildingMat({
    map: textures.facadeShop,
  });
  const matArtDeco = makeCityMat({
    map: textures.facadeArtDeco,
    roughness: 0.56,
    metalness: 0.22,
    aoMap: pbr?.facade.aoMap,
    aoMapIntensity: 0.4,
    envMapIntensity: 0.65,
  });
  const matModern = makeCityMat({
    map: textures.facadeModern,
    roughness: 0.2,
    metalness: 0.55,
    aoMap: pbr?.facade.aoMap,
    aoMapIntensity: 0.35,
    envMapIntensity: 0.88,
  });
  const matLawn = makeCityMat({
    map: textures.lawnGrassTile,
    color: 0xffffff,
    roughness: 0.94,
    roughnessMap: pbr?.grass.roughnessMap,
    normalMap: tier === 'high' ? pbr?.grass.normalMap : null,
    normalScale: nrmSoft,
    aoMap: pbr?.grass.aoMap,
    aoMapIntensity: 0.5,
  });
  const matDriveway = makeCityMat({
    color: 0x475569,
    roughness: 0.9,
    roughnessMap: pbr?.asphalt.roughnessMap,
    normalMap: pbr?.asphalt.normalMap,
    normalScale: nrmSoft,
  });
  const matHouseWall = makeSimpleBuildingMat({
    map: textures.facadeHouse,
  });
  const matGarageDoor = makeCityMat({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.25 });
  const matWhiteStd = makeCityMat({ color: 0xffffff, roughness: 0.75 });
  const matRoofDetail = makeCityMat({ color: 0x475569, roughness: 0.78 });
  const matWood = makeCityMat({ color: 0x8b5a3c, roughness: 0.85 });
  const matSteelDark = makeCityMat({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const matWaterTank = makeCityMat({ color: 0x78350f, roughness: 0.9 });
  const matTrunk = makeCityMat({ color: 0x4a3121, roughness: 0.96 });
  const matPoleDark = makeCityMat({ color: 0x334155, metalness: 0.5, roughness: 0.5 });
  const matHydrant = makeCityMat({ color: 0xdc2626, roughness: 0.5 });
  const matBin = makeCityMat({ color: 0x166534, roughness: 0.65 });
  const matMailbox = makeCityMat({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.35 });
  const matPalmTrunk = makeCityMat({ color: 0x6b4f35, roughness: 0.92 });
  const matPalmTop = makeCityMat({ color: 0xffffff, roughness: 0.78 });
  const matCrown = makeCityMat({ color: 0xffffff, roughness: 0.84 });
  const matBush = makeCityMat({ color: 0x1e6b3a, roughness: 0.88 });
  const matPit = makeCityMat({ color: 0x1e293b, roughness: 0.92 });
  const matLotAsphalt = makeCityMat({ color: 0x1e2430, roughness: 0.92 });
  const matYellowStop = makeCityMat({ color: 0xfacc15, roughness: 0.6 });
  const matSpire = makeCityMat({
    map: textures.facadeArtDeco,
    color: 0xe2e8f0,
    roughness: 0.4,
    metalness: 0.5,
  });

  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const lampGlowMat = new THREE.PointsMaterial({
    map: textures.lightGlow,
    color: 0xffd166,
    size: tier === 'low' ? 4.8 : 6.2,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
  });

  // Procedural soft radial light pool texture (warm streetlamp spillover onto asphalt & sidewalks)
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 128;
  poolCanvas.height = 128;
  const poolCtx = poolCanvas.getContext('2d');
  if (poolCtx) {
    const grad = poolCtx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255,244,212,0.92)');
    grad.addColorStop(0.28, 'rgba(255,202,115,0.52)');
    grad.addColorStop(0.62, 'rgba(255,158,60,0.17)');
    grad.addColorStop(1.0, 'rgba(255,125,25,0.0)');
    poolCtx.fillStyle = grad;
    poolCtx.fillRect(0, 0, 128, 128);
  }
  const lampPoolTex = new THREE.CanvasTexture(poolCanvas);
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    color: 0xffbf66,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
  });

  // Procedural soft vertical light cone gradient (gentle atmospheric shaft down from streetlamp)
  const coneCanvas = document.createElement('canvas');
  coneCanvas.width = 32;
  coneCanvas.height = 96;
  const coneCtx = coneCanvas.getContext('2d');
  if (coneCtx) {
    const cGrad = coneCtx.createLinearGradient(0, 0, 0, 96);
    cGrad.addColorStop(0.0, 'rgba(255,238,185,0.55)');
    cGrad.addColorStop(0.32, 'rgba(255,205,120,0.22)');
    cGrad.addColorStop(0.74, 'rgba(255,172,82,0.05)');
    cGrad.addColorStop(1.0, 'rgba(255,150,50,0.0)');
    coneCtx.fillStyle = cGrad;
    coneCtx.fillRect(0, 0, 32, 96);
  }
  const lampConeTex = new THREE.CanvasTexture(coneCanvas);
  const lampConeMat = new THREE.MeshBasicMaterial({
    map: lampConeTex,
    color: 0xffcc78,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: true,
  });

  const lampPoolGeo = new THREE.PlaneGeometry(tier === 'low' ? 14 : 18.5, tier === 'low' ? 14 : 18.5);
  lampPoolGeo.rotateX(-Math.PI / 2);
  const lampConeGeo = new THREE.CylinderGeometry(0.55, 5.6, 6.1, 8, 1, true);

  const openPortalMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const clockScreenMat = new THREE.MeshBasicMaterial({ map: textures.clockAdTexture });
  const clockCapMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const tlRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tlGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const subGlobeMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const parkGroundPoolMat = new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    color: 0xffc86b,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
  });
  disposables.push(
    lampBulbMat,
    lampGlowMat,
    lampPoolTex,
    lampPoolMat,
    lampConeTex,
    lampConeMat,
    lampPoolGeo,
    lampConeGeo,
    parkGroundPoolMat,
    openPortalMat,
    stripeMat,
    clockScreenMat,
    clockCapMat,
    tlRedMat,
    tlGreenMat,
    subGlobeMat,
  );

  const doorFrameMat = makeCityMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
  const doorGlassMat = makeCityMat({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.7,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
  });
  const handleMat = makeCityMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
  const shutterMat = makeCityMat({ color: 0x94a3b8, roughness: 0.4, metalness: 0.55 });
  const woodDoorMat = makeCityMat({ color: 0x78350f, roughness: 0.7 });
  const matPlayPad = makeCityMat({ color: 0x0369a1, roughness: 0.88 });
  const matPlaySlide = makeCityMat({ color: 0xf97316, roughness: 0.35, metalness: 0.15 });
  const matPlaySand = makeCityMat({ color: 0xfde68a, roughness: 0.95 });
  const matPlayTeal = makeCityMat({ color: 0x14b8a6, roughness: 0.4, metalness: 0.25 });
  const matAtmBody = makeCityMat({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });
  const matAtmTrim = makeCityMat({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.45 });
  const matAtmReady = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const matAtmCool = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const matChopNeon = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const matChopHazard = makeCityMat({ color: 0xfacc15, roughness: 0.55 });
  const matChopTire = makeCityMat({ color: 0x111827, roughness: 0.92 });
  disposables.push(matAtmReady, matAtmCool, matChopNeon);

  const signMaterials = textures.shopSigns.map((tex) => {
    const m = new THREE.MeshBasicMaterial({ map: tex });
    disposables.push(m);
    return m;
  });

  const billboardMaterials = textures.billboards.map((tex) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
    disposables.push(m);
    return m;
  });

  // Shared prop geometries
  const wtTankGeo = new THREE.CylinderGeometry(2.1, 2.1, 3.6, 8);
  const wtRoofGeo = new THREE.ConeGeometry(2.4, 1.8, 8);
  const wtLegGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.4, 5);
  // Sculpted flared root trunk (LatheGeometry centered around y=0, total height ~4.3)
  const trunkProfile = [
    new THREE.Vector2(0.62, -2.05),
    new THREE.Vector2(0.46, -1.65),
    new THREE.Vector2(0.36, -0.9),
    new THREE.Vector2(0.3, 0.2),
    new THREE.Vector2(0.24, 1.35),
    new THREE.Vector2(0.29, 1.95),
    new THREE.Vector2(0.18, 2.25),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkProfile, 8);
  // Subtle organic fluting on the root flare
  {
    const pos = trunkGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      if (py < -1.0) {
        const ang = Math.atan2(pz, px);
        const flare = 1 + 0.14 * Math.sin(ang * 5) * Math.min(1, (-1.0 - py) / 1.05);
        pos.setX(i, px * flare);
        pos.setZ(i, pz * flare);
      }
    }
    trunkGeo.computeVertexNormals();
  }

  const branchGeo = new THREE.CylinderGeometry(0.065, 0.165, 2.85, 5);

  // Organic multi-lobed pillowy leaf cluster geometry (detail=1 -> 80 tris, 4x faster than detail=2!)
  const crownGeo = new THREE.IcosahedronGeometry(1.98, 1);
  {
    const pos = crownGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        1 +
        0.13 * Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.9 - 0.3) +
        0.09 * Math.sin(y * 2.4 + x * 1.3) +
        0.06 * Math.cos(z * 2.7 - y * 1.7);
      const bottomFlatten = y < -0.25 ? 0.84 : 1.0;
      pos.setXYZ(i, x * n, y * n * bottomFlatten, z * n);
    }
    crownGeo.computeVertexNormals();
  }

  // Helper to sculpt scalloped drooping evergreen bough tiers (10x2 -> 2.7x fewer tris!)
  const makeScallopedPineGeo = (radius: number, height: number, lobes: number, radialSegs = 10) => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.05) {
        const ang = Math.atan2(z, x);
        const t = Math.max(0, (height * 0.5 - y) / height);
        const wave = 1 + 0.16 * Math.sin(ang * lobes) * t;
        const droop = -0.26 * t * t * Math.abs(Math.sin(ang * lobes));
        const bow = 1 + 0.08 * Math.sin(t * Math.PI);
        pos.setXYZ(i, x * wave * bow, y + droop, z * wave * bow);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };
  const pineTierBotGeo = makeScallopedPineGeo(2.95, 2.7, 5);
  const pineTierMidLowGeo = makeScallopedPineGeo(2.38, 2.5, 5);
  const pineTierMidHighGeo = makeScallopedPineGeo(1.78, 2.3, 5, 9);
  const pineTierTopGeo = makeScallopedPineGeo(1.12, 2.15, 5, 8);

  const treePitGeo = new THREE.BoxGeometry(2.15, 0.11, 2.15);

  // Lush rounded shrub mound + colorful blossom cluster
  const flowerGeo = new THREE.SphereGeometry(0.95, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62);
  flowerGeo.scale(1.15, 0.62, 1.15);
  const flowerBloomGeo = new THREE.IcosahedronGeometry(0.55, 0);
  flowerBloomGeo.scale(1.3, 0.55, 1.3);

  // Composite slatted park bench + cast-iron legs
  const benchGeo = new THREE.BoxGeometry(2.65, 0.12, 0.68);
  const benchBackGeo = new THREE.BoxGeometry(2.65, 0.52, 0.1);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.52, 0.66);

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.2, 7);
  const lampBaseGeo = new THREE.CylinderGeometry(0.24, 0.36, 1.35, 8);
  const lampArmGeo = new THREE.BoxGeometry(1.56, 0.12, 0.12);
  const lampArmCapGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.48, 6);
  const bulbGeo = new THREE.SphereGeometry(0.32, 8, 6);
  const spireCrownGeo = new THREE.ConeGeometry(1, 1, 4);
  spireCrownGeo.rotateY(Math.PI / 4);
  const spireBandGeo = new THREE.BoxGeometry(1, 1.15, 1);
  const spireNeedleGeo = new THREE.CylinderGeometry(0.16, 0.72, 1, 6);
  const spireTipGeo = new THREE.SphereGeometry(0.58, 7, 5);
  const hydGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.95, 7);
  const binGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.92, 7);
  const boxMailGeo = new THREE.BoxGeometry(0.65, 1.05, 0.65);
  const umbPoleGeo = new THREE.CylinderGeometry(0.1, 0.1, 2.8, 6);
  const umbTopGeo = new THREE.ConeGeometry(2.3, 0.95, 10);
  const towelGeo = new THREE.BoxGeometry(1.4, 0.06, 2.4);

  // Ringed curved palm trunk (LatheGeometry) + arched curved frond blade (replaces flat cone!)
  const pTrunkProfile = [
    new THREE.Vector2(0.48, -2.6),
    new THREE.Vector2(0.36, -1.9),
    new THREE.Vector2(0.33, -0.8),
    new THREE.Vector2(0.29, 0.4),
    new THREE.Vector2(0.24, 1.6),
    new THREE.Vector2(0.22, 2.65),
  ];
  const pTrunkGeo = new THREE.LatheGeometry(pTrunkProfile, 10);
  {
    const pos = pTrunkGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const t = (py + 2.6) / 5.25;
      const sway = Math.sin(t * Math.PI * 0.65) * 0.36;
      const ring = 1 + 0.06 * Math.sin(py * 9.5);
      pos.setX(i, pos.getX(i) * ring + sway);
      pos.setZ(i, pos.getZ(i) * ring);
    }
    pTrunkGeo.computeVertexNormals();
  }
  const pTopGeo = new THREE.BoxGeometry(0.76, 0.09, 3.2, 1, 1, 6);
  {
    const pos = pTopGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i) + 1.6; // pivot at frond base z=0 -> tip z=3.2
      const t = Math.max(0, Math.min(1, pz / 3.2));
      const archY = Math.sin(t * Math.PI * 0.85) * 0.85 - t * t * 1.45;
      const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
      pos.setXYZ(i, px * (0.18 + 0.92 * taper), py + archY, pz);
    }
    pos.needsUpdate = true;
    pTopGeo.computeVertexNormals();
  }
  const pCoconutGeo = new THREE.SphereGeometry(0.2, 8, 6);
  const boardGeo = new THREE.PlaneGeometry(22, 11);
  const boardBackGeo = new THREE.BoxGeometry(22.3, 11.3, 0.18);
  const boardPillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 11.5, 7);
  const giantBoardGeo = new THREE.PlaneGeometry(34, 17);
  const giantBoardBackGeo = new THREE.BoxGeometry(34.4, 17.4, 0.22);
  const clockKioskBaseGeo = new THREE.BoxGeometry(0.95, 0.9, 0.55);
  const clockKioskFrameGeo = new THREE.BoxGeometry(2.15, 2.25, 0.34);
  const clockKioskScreenGeo = new THREE.PlaneGeometry(1.9, 1.9);
  const clockKioskCapGeo = new THREE.BoxGeometry(2.15, 0.16, 0.38);
  const tlPoleGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6);
  const tlArmGeo = new THREE.BoxGeometry(3.2, 0.14, 0.14);
  const tlBoxGeo = new THREE.BoxGeometry(0.42, 1.05, 0.38);
  const tlLightGeo = new THREE.SphereGeometry(0.11, 6, 6);
  const pSignGeo = new THREE.PlaneGeometry(5.6, 1.5);
  const pSignMat = new THREE.MeshBasicMaterial({ map: textures.shopSigns[18] });

  // Shared geos for doors, parking lots, newsstands, bus stops, subways & hot dog carts
  const gFrameTopGeo = new THREE.BoxGeometry(9.6, 0.5, 0.7);
  const gPostGeo = new THREE.BoxGeometry(0.5, 4.8, 0.7);
  const gBayGeo = new THREE.PlaneGeometry(8.6, 4.3);
  const gShutterGeo = new THREE.BoxGeometry(8.6, 0.85, 0.55);
  const gMatGeo = new THREE.BoxGeometry(8.6, 0.08, 3.0);
  const shFrameTopGeo = new THREE.BoxGeometry(2.5, 0.24, 0.35);
  const shPostGeo = new THREE.BoxGeometry(0.22, 2.35, 0.35);
  const shOpenGeo = new THREE.PlaneGeometry(2.05, 2.2);
  const shLeafGeo = new THREE.BoxGeometry(1.15, 2.15, 0.1);
  const shMatGeo = new THREE.BoxGeometry(2.2, 0.06, 1.2);
  const dFrameTopGeo = new THREE.BoxGeometry(4.8, 0.4, 0.6);
  const dPostGeo = new THREE.BoxGeometry(0.35, 3.6, 0.6);
  const dOpenGeo = new THREE.PlaneGeometry(4.1, 3.4);
  const dLeafGeo = new THREE.BoxGeometry(1.75, 3.25, 0.14);
  const dHandleGeo = new THREE.BoxGeometry(0.12, 0.6, 0.24);
  const dMatGeo = new THREE.BoxGeometry(4.2, 0.08, 2.2);
  const lotLineGeo = new THREE.BoxGeometry(0.24, 0.03, 7.6);
  const lotStopGeo = new THREE.BoxGeometry(3.2, 0.16, 0.35);
  const lotPostGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.2, 6);
  const newsBodyGeo = new THREE.BoxGeometry(3.2, 2.3, 1.8);
  const newsRoofGeo = new THREE.BoxGeometry(3.7, 0.26, 2.4);
  const newsSignGeo = new THREE.PlaneGeometry(3.0, 0.75);
  const bsPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6);
  const bsRoofGeo = new THREE.BoxGeometry(3.8, 0.14, 1.7);
  const bsBenchGeo = new THREE.BoxGeometry(2.8, 0.45, 0.65);
  const bsSignGeo = new THREE.PlaneGeometry(2.6, 0.65);
  const subCurbGeo = new THREE.BoxGeometry(3.4, 0.4, 5.2);
  const subRailSideGeo = new THREE.BoxGeometry(0.12, 1.15, 5.0);
  const subRailBackGeo = new THREE.BoxGeometry(3.2, 1.15, 0.12);
  const subPostGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6);
  const subGlobeGeo = new THREE.SphereGeometry(0.28, 7, 7);
  const subSignGeo = new THREE.PlaneGeometry(3.2, 0.8);
  const hdBodyGeo = new THREE.BoxGeometry(2.0, 1.0, 1.05);
  const hdStripeGeo = new THREE.BoxGeometry(2.04, 0.26, 1.08);
  const hdPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6);
  const hdUmb1Geo = new THREE.ConeGeometry(1.55, 0.65, 8);
  const hdUmb2Geo = new THREE.ConeGeometry(1.05, 0.45, 8);

  // Kids' Playground (Parquinho Infantil) shared geometries
  const pgPadGeo = new THREE.BoxGeometry(16, 0.08, 14);
  const pgFenceLongGeo = new THREE.BoxGeometry(5.6, 0.85, 0.2);
  const pgFenceShortGeo = new THREE.BoxGeometry(0.2, 0.85, 5.2);
  const pgSwingLegGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.25, 6);
  const pgSwingTopGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.7, 7);
  const pgSwingChainGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.05, 4);
  const pgSwingSeatGeo = new THREE.BoxGeometry(0.76, 0.08, 0.36);
  const pgSlidePlatGeo = new THREE.BoxGeometry(2.1, 0.18, 2.1);
  const pgSlidePostGeo = new THREE.CylinderGeometry(0.09, 0.09, 3.55, 6);
  const pgSlideRoofGeo = new THREE.ConeGeometry(1.78, 1.05, 4);
  const pgSlideChuteGeo = new THREE.BoxGeometry(1.08, 0.14, 4.1);
  const pgSlideLadderGeo = new THREE.BoxGeometry(0.88, 0.14, 2.75);
  const pgSeesawBaseGeo = new THREE.ConeGeometry(0.38, 0.82, 4);
  const pgSeesawPlankGeo = new THREE.BoxGeometry(4.2, 0.14, 0.56);
  const pgCarouselDiscGeo = new THREE.CylinderGeometry(1.65, 1.65, 0.16, 12);
  const pgCarouselPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.02, 6);
  const pgCarouselRingGeo = new THREE.TorusGeometry(1.32, 0.055, 6, 14);
  const pgSandboxRimGeo = new THREE.BoxGeometry(4.0, 0.36, 3.4);
  const pgSandboxSandGeo = new THREE.BoxGeometry(3.45, 0.24, 2.85);

  // ATM Kiosk, Mini Street-Fair Stall & Chop Shop shared geometries
  const atmBaseGeo = new THREE.BoxGeometry(1.15, 2.15, 0.85);
  const atmHeaderGeo = new THREE.BoxGeometry(1.22, 0.34, 0.92);
  const atmScreenGeo = new THREE.PlaneGeometry(0.76, 0.52);
  const atmSlotGeo = new THREE.BoxGeometry(0.58, 0.14, 0.1);
  const fairPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.9, 5);
  const fairTableGeo = new THREE.BoxGeometry(4.2, 0.85, 1.85);
  const fairCanopyGeo = new THREE.ConeGeometry(3.0, 1.2, 4);
  fairCanopyGeo.rotateY(Math.PI / 4);
  const fairLanternGeo = new THREE.SphereGeometry(0.2, 6, 5);
  const chopTireGeo = new THREE.TorusGeometry(0.38, 0.16, 6, 10);
  chopTireGeo.rotateX(Math.PI / 2);
  const chopBarrelGeo = new THREE.CylinderGeometry(0.36, 0.36, 1.05, 8);

  disposables.push(
    wtTankGeo,
    wtRoofGeo,
    trunkGeo,
    branchGeo,
    crownGeo,
    pineTierBotGeo,
    pineTierMidLowGeo,
    pineTierMidHighGeo,
    pineTierTopGeo,
    treePitGeo,
    flowerGeo,
    flowerBloomGeo,
    benchGeo,
    benchBackGeo,
    benchLegGeo,
    poleGeo,
    lampBaseGeo,
    lampArmGeo,
    lampArmCapGeo,
    bulbGeo,
    spireCrownGeo,
    spireBandGeo,
    spireNeedleGeo,
    spireTipGeo,
    hydGeo,
    binGeo,
    boxMailGeo,
    umbPoleGeo,
    umbTopGeo,
    towelGeo,
    pTrunkGeo,
    pTopGeo,
    pCoconutGeo,
    boardGeo,
    boardBackGeo,
    boardPillarGeo,
    giantBoardGeo,
    giantBoardBackGeo,
    clockKioskBaseGeo,
    clockKioskFrameGeo,
    clockKioskScreenGeo,
    clockKioskCapGeo,
    tlPoleGeo,
    tlArmGeo,
    tlBoxGeo,
    tlLightGeo,
    pSignGeo,
    pSignMat,
    gFrameTopGeo,
    gPostGeo,
    gBayGeo,
    gShutterGeo,
    gMatGeo,
    shFrameTopGeo,
    shPostGeo,
    shOpenGeo,
    shLeafGeo,
    shMatGeo,
    dFrameTopGeo,
    dPostGeo,
    dOpenGeo,
    dLeafGeo,
    dHandleGeo,
    dMatGeo,
    lotLineGeo,
    lotStopGeo,
    lotPostGeo,
    newsBodyGeo,
    newsRoofGeo,
    newsSignGeo,
    bsPostGeo,
    bsRoofGeo,
    bsBenchGeo,
    bsSignGeo,
    subCurbGeo,
    subRailSideGeo,
    subRailBackGeo,
    subPostGeo,
    subGlobeGeo,
    subSignGeo,
    hdBodyGeo,
    hdStripeGeo,
    hdPoleGeo,
    hdUmb1Geo,
    hdUmb2Geo,
    pgPadGeo,
    pgFenceLongGeo,
    pgFenceShortGeo,
    pgSwingLegGeo,
    pgSwingTopGeo,
    pgSwingChainGeo,
    pgSwingSeatGeo,
    pgSlidePlatGeo,
    pgSlidePostGeo,
    pgSlideRoofGeo,
    pgSlideChuteGeo,
    pgSlideLadderGeo,
    pgSeesawBaseGeo,
    pgSeesawPlankGeo,
    pgCarouselDiscGeo,
    pgCarouselPoleGeo,
    pgCarouselRingGeo,
    pgSandboxRimGeo,
    pgSandboxSandGeo,
    atmBaseGeo,
    atmHeaderGeo,
    atmScreenGeo,
    atmSlotGeo,
    fairPostGeo,
    fairTableGeo,
    fairCanopyGeo,
    fairLanternGeo,
    chopTireGeo,
    chopBarrelGeo,
  );

  // ==================== 1. ALWAYS-VISIBLE BASE LAYER (Animated Ocean + Island Seawall + Beach Sand) ====================
  const oceanUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x0b4069) },
    uShallowColor: { value: new THREE.Color(0x0ea5a9) },
    uGlintColor: { value: new THREE.Color(0xfffbeb) },
    uFogColor: { value: new THREE.Color(0xbae6fd) },
    uFoamColor: { value: new THREE.Color(0xf0f9ff) },
  };
  const waterGeo = new THREE.PlaneGeometry(5800, 5800, 1, 1);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uGlintColor;
      uniform vec3 uFogColor;
      uniform vec3 uFoamColor;
      varying vec3 vWorldPos;

      float wavePattern(vec2 p, float t) {
        float w1 = sin(p.x * 0.048 + t * 1.15) * cos(p.y * 0.062 - t * 0.9);
        float w2 = sin((p.x * 0.095 - p.y * 0.075) + t * 1.65) * 0.5;
        float w3 = sin((p.x * 0.17 + p.y * 0.14) - t * 2.15) * 0.25;
        return (w1 + w2 + w3) / 1.75;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float w = wavePattern(p, uTime);
        float w2 = wavePattern(p * 1.45 + vec2(37.0, 19.0), uTime * 1.15);

        // Distance from the island edge (x in ±582, z in -582..634 south beach)
        float dx = max(0.0, abs(p.x) - 578.0);
        float dzSouth = p.y - 634.0;
        float dzNorth = max(0.0, -578.0 - p.y);
        float shoreDist = p.y > 520.0 ? max(0.0, dzSouth) : max(dx, dzNorth);
        float shallowMask = exp(-shoreDist * 0.016);

        vec3 col = mix(uDeepColor, uShallowColor, clamp(shallowMask * 0.92 + w * 0.08, 0.0, 1.0));

        // Subtle animated wave crests & sunlit glints
        float crest = smoothstep(0.32, 0.88, w * 0.6 + w2 * 0.4);
        col = mix(col, col + vec3(0.08, 0.14, 0.16), crest * 0.72);
        float sparkle = smoothstep(0.72, 0.95, w2) * smoothstep(0.2, 0.9, w);
        col += uGlintColor * sparkle * 0.28;

        // Rhythmic lapping shoreline foam bands along beach & island seawall
        float lap1 = sin(shoreDist * 0.28 - uTime * 2.2 + sin(p.x * 0.06) * 1.4);
        float foamEdge = smoothstep(14.0, 0.0, shoreDist);
        float foamBand = smoothstep(0.55, 0.92, lap1) * foamEdge;
        float contactFoam = smoothstep(4.5, 0.2, shoreDist) * (0.6 + 0.4 * sin(p.x * 0.18 + uTime * 1.9));
        float totalFoam = clamp(foamBand * 0.75 + contactFoam * 0.85, 0.0, 1.0);
        col = mix(col, uFoamColor, totalFoam);

        // Soft horizon blend so ocean dissolves seamlessly into the sky
        float dist = length(p - cameraPosition.xz);
        float fogAmt = smoothstep(320.0, 1550.0, dist);
        col = mix(col, uFogColor, fogAmt * 0.92);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  group.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  // Island foundation, expanded coastal waterfront margin (no abrupt drop-off near outer roads!) & seawall
  const outerSpan = (WORLD_HALF + SHORE_MARGIN) * 2;
  const islandBaseGeo = new THREE.BoxGeometry(outerSpan + 12, 1.3, outerSpan + 12);
  const islandBaseMat = makeCityMat({ color: 0x475569, roughness: 0.88 });
  const islandBase = new THREE.Mesh(islandBaseGeo, islandBaseMat);
  islandBase.position.y = -0.78;
  group.add(islandBase);
  disposables.push(islandBaseGeo);

  const seawallRimGeo = new THREE.BoxGeometry(outerSpan + 16, 0.46, outerSpan + 16);
  const seawallRimMat = makeCityMat({ color: 0x94a3b8, roughness: 0.82 });
  const seawallRim = new THREE.Mesh(seawallRimGeo, seawallRimMat);
  // Keep seawallRim top cleanly at y=-0.07 so groundMesh (y=0.00) road markings are ALWAYS 100% visible!
  seawallRim.position.y = -0.3;
  group.add(seawallRim);
  disposables.push(seawallRimGeo);

  // Organic curved coastline apron beneath playable Manhattan/grid so corners never read as a sharp square slab
  const createOrganicShape = (pts: readonly (readonly [number, number])[]): THREE.Shape => {
    const shape = new THREE.Shape();
    const n = pts.length;
    if (n < 3) return shape;
    // Rotation around X by -PI/2 maps (sx, sy, 0) -> (sx, 0, -sy), so pass -wz for sy
    const first = pts[0];
    const last = pts[n - 1];
    shape.moveTo((last[0] + first[0]) * 0.5, -(last[1] + first[1]) * 0.5);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      shape.quadraticCurveTo(
        curr[0],
        -curr[1],
        (curr[0] + next[0]) * 0.5,
        -(curr[1] + next[1]) * 0.5,
      );
    }
    shape.closePath();
    return shape;
  };

  const playableCoastGeo = new THREE.ShapeGeometry(createOrganicShape(PLAYABLE_ISLAND_COAST), 6);
  const playableCoastMat = makeCityMat({ color: 0x8b8473, roughness: 0.9 });
  const playableCoastMesh = new THREE.Mesh(playableCoastGeo, playableCoastMat);
  playableCoastMesh.rotation.x = -Math.PI / 2;
  playableCoastMesh.position.y = -0.26;
  group.add(playableCoastMesh);
  disposables.push(playableCoastGeo, playableCoastMat);

  // Sculpted outer NYC landmasses (Bronx, Queens, Brooklyn, NJ, Staten Island, Governors, Roosevelt)
  // Zero colliders & 1 draw call per landmass + 1 merged instanced draw call for distant skyline blocks
  const skylineTransforms: { x: number; z: number; sx: number; sy: number; sz: number; color: number }[] = [];
  const horizonRand = seededRand(90210);
  const skylineColors = [0x475569, 0x526072, 0x64748b, 0x5b5563, 0x4b5563, 0x6b7280];

  const createExpandedShoreShape = (
    pts: readonly (readonly [number, number])[],
    expandM: number,
  ): THREE.Shape => {
    let cx = 0;
    let cz = 0;
    for (const [x, z] of pts) {
      cx += x;
      cz += z;
    }
    cx /= Math.max(1, pts.length);
    cz /= Math.max(1, pts.length);
    const expanded = pts.map(([x, z]): readonly [number, number] => {
      const dx = x - cx;
      const dz = z - cz;
      const len = Math.hypot(dx, dz) || 1;
      return [x + (dx / len) * expandM, z + (dz / len) * expandM];
    });
    return createOrganicShape(expanded);
  };

  for (const band of OUTER_LANDMASS_DEFS) {
    const shape = createOrganicShape(band.polygon);
    const shoreShape = createExpandedShoreShape(band.polygon, 14);
    const shoreGeo = new THREE.ShapeGeometry(shoreShape, 5);
    const shoreMat = makeCityMat({ color: band.shoreColor ?? 0x8a826f, roughness: 0.92 });
    const shoreMesh = new THREE.Mesh(shoreGeo, shoreMat);
    shoreMesh.rotation.x = -Math.PI / 2;
    shoreMesh.position.y = -0.24;
    group.add(shoreMesh);
    disposables.push(shoreGeo, shoreMat);

    const landGeo = new THREE.ShapeGeometry(shape, 5);
    const landMat = makeCityMat({ color: band.baseColor ?? 0x3a4942, roughness: 0.94 });
    const landMesh = new THREE.Mesh(landGeo, landMat);
    landMesh.rotation.x = -Math.PI / 2;
    // Keep outer silhouette base cleanly below playable borough hubs (y=0.05..0.14) to prevent z-fighting
    landMesh.position.y = -0.21;
    group.add(landMesh);
    disposables.push(landGeo, landMat);

    if (band.skylineCenter && band.skylineSpread && band.skylineCount) {
      const [cx, cz] = band.skylineCenter;
      const [sxSpan, szSpan] = band.skylineSpread;
      for (let i = 0; i < band.skylineCount; i++) {
        const bx = cx + (horizonRand() - 0.5) * sxSpan * 2;
        const bz = cz + (horizonRand() - 0.5) * szSpan * 2;
        const bw = 22 + horizonRand() * 36;
        const bd = 20 + horizonRand() * 34;
        const bh = 16 + horizonRand() * (horizonRand() > 0.7 ? 78 : 34);
        skylineTransforms.push({
          x: bx,
          z: bz,
          sx: bw,
          sy: bh,
          sz: bd,
          color: skylineColors[Math.floor(horizonRand() * skylineColors.length)],
        });
      }
    }
  }

  if (skylineTransforms.length > 0) {
    const skyBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const skyBoxMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const skyInst = new THREE.InstancedMesh(skyBoxGeo, skyBoxMat, skylineTransforms.length);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < skylineTransforms.length; i++) {
      const s = skylineTransforms[i];
      dummy.position.set(s.x, s.sy * 0.5, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s.sx, s.sy, s.sz);
      dummy.updateMatrix();
      skyInst.setMatrixAt(i, dummy.matrix);
      tmpCol.setHex(s.color);
      skyInst.setColorAt(i, tmpCol);
    }
    skyInst.instanceMatrix.needsUpdate = true;
    if (skyInst.instanceColor) skyInst.instanceColor.needsUpdate = true;
    skyInst.frustumCulled = false;
    group.add(skyInst);
    disposables.push(skyBoxGeo, skyBoxMat);
  }

  // Smooth coastal ring road apron + scenic stone boardwalk wrapping all 4 island sides
  const apronMat = makeCityMat({ color: 0x262930, roughness: 0.9, metalness: 0.04 });
  const boardwalkStoneMat = makeCityMat({ color: 0xc8c2b4, roughness: 0.86 });
  const railStoneMat = makeCityMat({ color: 0x64748b, roughness: 0.78 });
  const coastBollardMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  disposables.push(coastBollardMat);

  const apronDepth = SHORE_MARGIN;
  // Stop east/west coastal road aprons & boardwalk cleanly at the last city avenue (z <= 462) so NO road touches the beach!
  const ewRoadLen = (WORLD_HALF + SHORE_MARGIN) + 462;
  const ewRoadCenterZ = (-(WORLD_HALF + SHORE_MARGIN) + 462) * 0.5;
  const ewStripGeo = new THREE.BoxGeometry(apronDepth, 0.08, ewRoadLen);
  const nsStripGeo = new THREE.BoxGeometry(WORLD_HALF * 2, 0.08, apronDepth);
  const coastStripeMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
  const coastDashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  disposables.push(coastStripeMat, coastDashMat);

  const ewRangesBySide: Record<number, [number, number][]> = {
    1: [
      [-(WORLD_HALF + SHORE_MARGIN), -410],
      [-358, 38],
      [90, 462],
    ],
    [-1]: [
      [-(WORLD_HALF + SHORE_MARGIN), 294],
      [346, 462],
    ],
  };

  for (const side of [-1, 1]) {
    const ewApron = new THREE.Mesh(ewStripGeo, apronMat);
    ewApron.position.set(side * (WORLD_HALF + apronDepth * 0.5), -0.055, ewRoadCenterZ);
    ewApron.receiveShadow = false;
    group.add(ewApron);

    // Split yellow shoulder line & stone boardwalk cleanly at every bridge mouth!
    for (const [zStart, zEnd] of ewRangesBySide[side]) {
      const segLen = zEnd - zStart;
      if (segLen < 6) continue;
      const segCenterZ = (zStart + zEnd) * 0.5;
      const edgeLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.04, Math.max(2, segLen - 4)),
        coastStripeMat,
      );
      edgeLine.position.set(side * (WORLD_HALF + apronDepth - 9.2), -0.008, segCenterZ);
      group.add(edgeLine);

      const bwGeo = new THREE.BoxGeometry(7.5, 0.24, segLen);
      const bw = new THREE.Mesh(bwGeo, boardwalkStoneMat);
      bw.position.set(side * (WORLD_HALF + SHORE_MARGIN - 3.75), 0.06, segCenterZ);
      bw.receiveShadow = false;
      group.add(bw);
      disposables.push(bwGeo);
    }
  }
  // North coastal promenade apron (south is open golden beach sand straight to the sea!)
  const nApron = new THREE.Mesh(nsStripGeo, apronMat);
  nApron.position.set(0, -0.055, -(WORLD_HALF + apronDepth * 0.5));
  nApron.receiveShadow = false;
  group.add(nApron);
  for (const [xStart, xEnd] of [
    [-(WORLD_HALF + SHORE_MARGIN), -26],
    [26, WORLD_HALF + SHORE_MARGIN],
  ]) {
    const segLen = xEnd - xStart;
    const segCenterX = (xStart + xEnd) * 0.5;
    const nEdgeLine = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(2, segLen - 4), 0.04, 0.42),
      coastStripeMat,
    );
    nEdgeLine.position.set(segCenterX, -0.008, -(WORLD_HALF + apronDepth - 9.2));
    group.add(nEdgeLine);
    const nBwGeo = new THREE.BoxGeometry(segLen, 0.24, 7.5);
    const nBw = new THREE.Mesh(nBwGeo, boardwalkStoneMat);
    nBw.position.set(segCenterX, 0.06, -(WORLD_HALF + SHORE_MARGIN - 3.75));
    nBw.receiveShadow = false;
    group.add(nBw);
    disposables.push(nBwGeo);
  }
  disposables.push(ewStripGeo, nsStripGeo);

  // Visible seawall parapet railings with warm promenade bollards (open at bridges & completely open around the beach!)
  const parapetGeo = new THREE.BoxGeometry(1.1, 0.92, 22);
  const bollardGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.35, 6);
  const bollardCapGeo = new THREE.SphereGeometry(0.2, 6, 5);
  disposables.push(parapetGeo, bollardGeo, bollardCapGeo);
  for (let p = -WORLD_HALF; p <= WORLD_HALF; p += 28) {
    if (p <= 452) {
      // East seawall (clean wide openings for Brooklyn Bridge z=64 & Queensboro Bridge z=-384)
      if (Math.abs(p - BROOKLYN_BRIDGE_Z) > 28 && Math.abs(p - -384) > 28) {
        const rp = new THREE.Mesh(parapetGeo, railStoneMat);
        rp.position.set(WORLD_HALF + SHORE_MARGIN - 0.6, 0.55, p);
        group.add(rp);
        if (Math.abs(p) % 56 === 0) {
          const bp = new THREE.Mesh(bollardGeo, railStoneMat);
          bp.position.set(WORLD_HALF + SHORE_MARGIN - 1.4, 0.78, p);
          const bc = new THREE.Mesh(bollardCapGeo, coastBollardMat);
          bc.position.set(WORLD_HALF + SHORE_MARGIN - 1.4, 1.54, p);
          group.add(bp, bc);
        }
      }
      // West seawall (clean wide openings for West Pier z=0 & Staten Island Bridge z=320)
      if (Math.abs(p) > 28 && Math.abs(p - 320) > 28) {
        const lp = new THREE.Mesh(parapetGeo, railStoneMat);
        lp.position.set(-(WORLD_HALF + SHORE_MARGIN - 0.6), 0.55, p);
        group.add(lp);
        if (Math.abs(p) % 56 === 0) {
          const bp = new THREE.Mesh(bollardGeo, railStoneMat);
          bp.position.set(-(WORLD_HALF + SHORE_MARGIN - 1.4), 0.78, p);
          const bc = new THREE.Mesh(bollardCapGeo, coastBollardMat);
          bc.position.set(-(WORLD_HALF + SHORE_MARGIN - 1.4), 1.54, p);
          group.add(bp, bc);
        }
      }
    }
    // North seawall (clean wide opening for Triborough / Harlem Bridge x=0)
    if (Math.abs(p) > 28) {
      const np = new THREE.Mesh(parapetGeo, railStoneMat);
      np.rotation.y = Math.PI / 2;
      np.position.set(p, 0.55, -(WORLD_HALF + SHORE_MARGIN - 0.6));
      group.add(np);
      if (Math.abs(p) % 56 === 0) {
        const bp = new THREE.Mesh(bollardGeo, railStoneMat);
        bp.position.set(p, 0.78, -(WORLD_HALF + SHORE_MARGIN - 1.4));
        const bc = new THREE.Mesh(bollardCapGeo, coastBollardMat);
        bc.position.set(p, 1.54, -(WORLD_HALF + SHORE_MARGIN - 1.4));
        group.add(bp, bc);
      }
    }
  }

  // Mount the 4 distinct playable outer NYC boroughs & inter-borough bridges (lazy visibility culled!)
  const outerBoroughs = buildOuterBoroughs(textures);
  group.add(outerBoroughs.group);
  for (const c of outerBoroughs.colliders) colliders.push(c);
  for (const d of outerBoroughs.disposables) disposables.push(d);

  textures.roadTile.repeat.set(GRID_COUNT, GRID_COUNT);
  const groundGeo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2);
  const groundMat = makeCityMat({
    map: textures.roadTile,
    roughness: 0.86,
    metalness: 0.06,
    roughnessMap: pbr?.asphalt.roughnessMap,
    normalMap: pbr?.asphalt.normalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    aoMap: pbr?.asphalt.aoMap,
    aoMapIntensity: 0.58,
    envMapIntensity: 0.42,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = tier !== 'low';
  group.add(groundMesh);
  disposables.push(groundGeo);

  // Open golden beach sand starting right past the last avenue (z=462) straight to the ocean — ZERO road on or around the beach!
  const sandGeo = new THREE.BoxGeometry(WORLD_HALF * 2 + SHORE_MARGIN * 2 + 28, 0.9, 295);
  const sandMat = makeCityMat({
    color: 0xebd197,
    roughness: 0.95,
    metalness: 0.02,
    roughnessMap: pbr?.sand.roughnessMap,
    normalMap: pbr?.sand.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    aoMap: pbr?.sand.aoMap,
    aoMapIntensity: 0.45,
  });
  const beachSand = new THREE.Mesh(sandGeo, sandMat);
  beachSand.position.set(0, -0.355, 609.5);
  beachSand.receiveShadow = tier !== 'low';
  group.add(beachSand);
  // Subtle damp shoreline sand slope meeting the waves naturally
  const wetSandGeo = new THREE.BoxGeometry(WORLD_HALF * 2 + SHORE_MARGIN * 2 + 42, 0.45, 22);
  const wetSandMat = makeCityMat({
    color: 0xcab078,
    roughness: 0.55,
    metalness: 0.14,
    normalMap: pbr?.sand.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMapIntensity: 0.72,
  });
  const wetSand = new THREE.Mesh(wetSandGeo, wetSandMat);
  wetSand.position.set(0, -0.18, 756);
  wetSand.receiveShadow = tier !== 'low';
  group.add(wetSand);
  disposables.push(sandGeo, wetSandGeo);

  // Scenic NON-PLAYABLE Beach Continuation (East & West coast stretching into soft coastal mist/blur!)
  const contLen = 780;
  const contSandGeo = new THREE.BoxGeometry(contLen, 0.88, 258);
  const contWetGeo = new THREE.BoxGeometry(contLen + 20, 0.44, 24);
  const contSandMat = makeCityMat({ color: 0xe6cb90, roughness: 0.96, metalness: 0.0 });
  const duneGeo = new THREE.SphereGeometry(28, 10, 6);
  const duneMat = makeCityMat({ color: 0xdbc184, roughness: 0.97 });
  const duneGrassMat = makeCityMat({ color: 0x6b8f5e, roughness: 0.94 });
  const distantTrunkMat = makeCityMat({ color: 0x6e543a, roughness: 0.95 });
  const distantFrondMat = makeCityMat({ color: 0x3b7a4f, roughness: 0.9 });
  const distantTrunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 10, 6);
  const distantFrondGeo = new THREE.ConeGeometry(4.2, 2.2, 6);
  const fencePostGeo = new THREE.BoxGeometry(0.36, 1.45, 0.36);
  const fenceRailGeo = new THREE.BoxGeometry(0.16, 0.14, 14.5);
  const fenceMat = makeCityMat({ color: 0x8b6b4a, roughness: 0.9 });
  const contHutGeo = new THREE.BoxGeometry(5.2, 3.6, 5.2);
  const contRoofGeo = new THREE.ConeGeometry(4.5, 2.2, 4);
  const contHutMat = makeCityMat({ color: 0xf1f5f9, roughness: 0.8 });
  const contRoofMat = makeCityMat({ color: 0xdc5f4a, roughness: 0.78 });
  disposables.push(
    contSandGeo,
    contWetGeo,
    duneGeo,
    distantTrunkGeo,
    distantFrondGeo,
    fencePostGeo,
    fenceRailGeo,
    contHutGeo,
    contRoofGeo,
  );

  // Soft coastal mist/blur gradient texture (fades cleanly from sharp playable edge into hazy horizon)
  const makeCoastMistTex = (dir: 'east' | 'west' | 'south') => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g =
        dir === 'east'
          ? ctx.createLinearGradient(0, 0, 128, 0)
          : dir === 'west'
            ? ctx.createLinearGradient(128, 0, 0, 0)
            : ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.28)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.62)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.88)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    disposables.push(tex);
    return tex;
  };
  const mistMatEast = new THREE.MeshBasicMaterial({
    map: makeCoastMistTex('east'),
    color: 0xdbeeff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: false,
  });
  const mistMatWest = new THREE.MeshBasicMaterial({
    map: makeCoastMistTex('west'),
    color: 0xdbeeff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: false,
  });
  const mistMatSouth = new THREE.MeshBasicMaterial({
    map: makeCoastMistTex('south'),
    color: 0xdbeeff,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    fog: false,
  });
  const mistPlaneSideGeo = new THREE.PlaneGeometry(contLen + 40, 320);
  const mistPlaneSouthGeo = new THREE.PlaneGeometry(WORLD_HALF * 2 + contLen * 2, 520);
  disposables.push(mistMatEast, mistMatWest, mistMatSouth, mistPlaneSideGeo, mistPlaneSouthGeo);

  const coastRng = seededRand(44099);
  for (const side of [-1, 1]) {
    const startX = side * (WORLD_HALF + SHORE_MARGIN + 14); // ±746
    const centerX = startX + side * (contLen * 0.5);

    const cSand = new THREE.Mesh(contSandGeo, contSandMat);
    cSand.position.set(centerX, -0.37, 628);
    const cWet = new THREE.Mesh(contWetGeo, wetSandMat);
    cWet.position.set(centerX, -0.19, 756);
    group.add(cSand, cWet);

    // Coastal boardwalk railing extending visually along the back of the distant shore
    const extBw = new THREE.Mesh(
      new THREE.BoxGeometry(contLen, 0.34, 15),
      makeCityMat({ color: 0x9b744d, roughness: 0.9 }),
    );
    extBw.position.set(centerX, 0.2, 540);
    group.add(extBw);

    // Rolling sand dunes + sage grass mounds + distant palm clusters + scenic lifeguard huts
    for (let dx = 40; dx < contLen - 30; dx += 68) {
      const worldX = startX + side * dx;
      const dune = new THREE.Mesh(duneGeo, duneMat);
      dune.scale.set(1.4 + coastRng() * 0.7, 0.22 + coastRng() * 0.14, 1.0 + coastRng() * 0.4);
      dune.position.set(worldX, 0.6, 515 + coastRng() * 48);
      group.add(dune);

      const tuft = new THREE.Mesh(duneGeo, duneGrassMat);
      tuft.scale.set(0.45 + coastRng() * 0.3, 0.11, 0.4 + coastRng() * 0.2);
      tuft.position.set(worldX + (coastRng() - 0.5) * 24, 1.1, 520 + coastRng() * 34);
      group.add(tuft);

      // Distant stylized coastal palms
      const px = worldX + (coastRng() - 0.5) * 28;
      const pz = 562 + coastRng() * 92;
      const sc = 0.85 + coastRng() * 0.55;
      const trunk = new THREE.Mesh(distantTrunkGeo, distantTrunkMat);
      trunk.scale.set(sc, sc, sc);
      trunk.position.set(px, 4.8 * sc, pz);
      trunk.rotation.z = (coastRng() - 0.5) * 0.18;
      const frond = new THREE.Mesh(distantFrondGeo, distantFrondMat);
      frond.scale.set(sc, sc, sc);
      frond.position.set(px, 9.8 * sc, pz);
      group.add(trunk, frond);
    }

    // Two scenic lifeguard towers down the continuing coast
    for (const offset of [170, 410]) {
      const hx = startX + side * offset;
      const hut = new THREE.Mesh(contHutGeo, contHutMat);
      hut.position.set(hx, 3.4, 622);
      const roof = new THREE.Mesh(contRoofGeo, contRoofMat);
      roof.position.set(hx, 6.2, 622);
      roof.rotation.y = Math.PI / 4;
      group.add(hut, roof);
    }

    // Low wooden dune boundary rope fence marking the end of walkable beach (x = ±722)
    const fenceX = side * 722;
    for (let fz = 506; fz <= 752; fz += 14) {
      const post = new THREE.Mesh(fencePostGeo, fenceMat);
      post.position.set(fenceX, 0.72, fz);
      group.add(post);
      if (fz < 746) {
        const railTop = new THREE.Mesh(fenceRailGeo, fenceMat);
        railTop.position.set(fenceX, 1.12, fz + 7);
        const railMid = new THREE.Mesh(fenceRailGeo, fenceMat);
        railMid.position.set(fenceX, 0.65, fz + 7);
        group.add(railTop, railMid);
      }
    }
    colliders.push({
      minX: fenceX - 1.2,
      maxX: fenceX + 1.2,
      minZ: 500,
      maxZ: 760,
    });

    // Layered soft horizontal mist/blur sheets softening the non-playable continuation into coastal haze
    const mistLow = new THREE.Mesh(mistPlaneSideGeo, side > 0 ? mistMatEast : mistMatWest);
    mistLow.rotation.x = -Math.PI / 2;
    mistLow.position.set(startX + side * (contLen * 0.5 - 12), 1.6, 628);
    const mistHigh = new THREE.Mesh(mistPlaneSideGeo, side > 0 ? mistMatEast : mistMatWest);
    mistHigh.rotation.x = -Math.PI / 2;
    mistHigh.position.set(startX + side * (contLen * 0.5 + 10), 11.5, 628);
    group.add(mistLow, mistHigh);
  }

  // Distant scenic hazy barrier islands across the water south of the beach (like outer islands — non-playable!)
  const distantIslands: { x: number; z: number; sx: number; sz: number; h: number }[] = [
    { x: -460, z: 1090, sx: 210, sz: 62, h: 10 },
    { x: 390, z: 1130, sx: 240, sz: 68, h: 12 },
    { x: -1040, z: 1020, sx: 170, sz: 54, h: 9 },
    { x: 1040, z: 1040, sx: 195, sz: 58, h: 11 },
  ];
  for (const di of distantIslands) {
    const islSand = new THREE.Mesh(duneGeo, contSandMat);
    islSand.scale.set(di.sx / 28, 0.24, di.sz / 28);
    islSand.position.set(di.x, -0.2, di.z);
    const islGreen = new THREE.Mesh(duneGeo, duneGrassMat);
    islGreen.scale.set((di.sx * 0.72) / 28, di.h / 28, (di.sz * 0.62) / 28);
    islGreen.position.set(di.x, 1.4, di.z);
    group.add(islSand, islGreen);
  }
  const mistSouth = new THREE.Mesh(mistPlaneSouthGeo, mistMatSouth);
  mistSouth.rotation.x = -Math.PI / 2;
  mistSouth.position.set(0, 2.2, 1085);
  group.add(mistSouth);

  // Highway Speed Radar Gantries (drive >= 85 km/h to win cash bonuses!)
  const radarPoleMat = makeCityMat({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const radarHeadMat = makeCityMat({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const radarGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const radarAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const radarPoleGeo = new THREE.CylinderGeometry(0.18, 0.24, 7.6, 8);
  const radarArmGeo = new THREE.BoxGeometry(0.24, 0.24, 8.8);
  const radarBoxGeo = new THREE.BoxGeometry(0.65, 1.05, 1.15);
  const radarLensGeo = new THREE.CircleGeometry(0.24, 12);
  const radarStripGeo = new THREE.BoxGeometry(0.14, 0.14, 6.8);
  disposables.push(radarPoleGeo, radarArmGeo, radarBoxGeo, radarLensGeo, radarStripGeo, radarGlowMat, radarAmberMat);

  for (const r of SPEED_RADAR_SPOTS) {
    const rg = new THREE.Group();
    const poleX = r.axis === 'ns' ? r.x + r.poleOffset : r.x;
    const poleZ = r.axis === 'ew' ? r.z + r.poleOffset : r.z;
    const rotY = r.axis === 'ns' ? (r.poleOffset > 0 ? Math.PI / 2 : -Math.PI / 2) : (r.poleOffset > 0 ? Math.PI : 0);

    const pole = new THREE.Mesh(radarPoleGeo, radarPoleMat);
    pole.position.y = 3.8;
    pole.castShadow = false;
    const arm = new THREE.Mesh(radarArmGeo, radarPoleMat);
    arm.position.set(0, 7.1, 4.2);
    const strip = new THREE.Mesh(radarStripGeo, radarGlowMat);
    strip.position.set(0, 6.9, 4.2);
    const camBox = new THREE.Mesh(radarBoxGeo, radarHeadMat);
    camBox.position.set(0, 7.1, 6.4);
    const lensA = new THREE.Mesh(radarLensGeo, radarAmberMat);
    lensA.position.set(0.34, 7.15, 6.4);
    lensA.rotation.y = Math.PI / 2;
    const lensB = new THREE.Mesh(radarLensGeo, radarAmberMat);
    lensB.position.set(-0.34, 7.15, 6.4);
    lensB.rotation.y = -Math.PI / 2;
    const beacon = new THREE.Mesh(radarLensGeo, radarGlowMat);
    beacon.scale.setScalar(0.85);
    beacon.position.set(0.35, 4.6, 0);
    beacon.rotation.y = Math.PI / 2;

    rg.add(pole, arm, strip, camBox, lensA, lensB, beacon);
    rg.position.set(poleX, 0, poleZ);
    rg.rotation.y = rotY;
    group.add(rg);
  }

  // Soft animated shoreline surf foam ribbons lapping across the open beach edge AND continuation (z=758..766)
  const foamSpan = WORLD_HALF * 2 + SHORE_MARGIN * 2 + 28 + contLen * 2;
  const foamGeo = new THREE.PlaneGeometry(foamSpan, 5.2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const foamStrip = new THREE.Mesh(foamGeo, foamMat);
  foamStrip.rotation.x = -Math.PI / 2;
  foamStrip.position.set(0, -0.05, 764);
  group.add(foamStrip);

  const foamGeo2 = new THREE.PlaneGeometry(foamSpan, 3.2);
  const foamMat2 = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const foamStrip2 = new THREE.Mesh(foamGeo2, foamMat2);
  foamStrip2.rotation.x = -Math.PI / 2;
  foamStrip2.position.set(0, -0.02, 759);
  group.add(foamStrip2);

  disposables.push(foamGeo, foamMat, foamGeo2, foamMat2);

  const oceanDeepDay = new THREE.Color(0x0b4069);
  const oceanShallowDay = new THREE.Color(0x0ea5a9);
  const oceanGlintDay = new THREE.Color(0xfffbeb);
  const oceanFogDay = new THREE.Color(0xbae6fd);
  const oceanDeepSunset = new THREE.Color(0x163356);
  const oceanShallowSunset = new THREE.Color(0x1d7a8a);
  const oceanGlintSunset = new THREE.Color(0xfdba74);
  const oceanFogSunset = new THREE.Color(0xfbd38d);
  const oceanDeepNight = new THREE.Color(0x041326);
  const oceanShallowNight = new THREE.Color(0x0c3452);
  const oceanGlintNight = new THREE.Color(0x93c5fd);
  const oceanFogNight = new THREE.Color(0x0f172a);
  const foamDay = new THREE.Color(0xf0f9ff);
  const foamNight = new THREE.Color(0x7dd3fc);

  const updateOcean = (timeSec: number, isNight: boolean, twilight: number) => {
    oceanUniforms.uTime.value = timeSec;
    if (isNight) {
      oceanUniforms.uDeepColor.value.copy(oceanDeepNight);
      oceanUniforms.uShallowColor.value.copy(oceanShallowNight);
      oceanUniforms.uGlintColor.value.copy(oceanGlintNight);
      oceanUniforms.uFogColor.value.copy(oceanFogNight);
      oceanUniforms.uFoamColor.value.copy(foamNight);
      parkGroundPoolMat.opacity = 0.56;
      lampPoolMat.opacity = 0.62;
      lampConeMat.opacity = 0.16;
      mistMatEast.color.setHex(0x13223b);
      mistMatWest.color.setHex(0x13223b);
      mistMatSouth.color.setHex(0x0f1c32);
    } else {
      oceanUniforms.uDeepColor.value.copy(oceanDeepDay).lerp(oceanDeepSunset, twilight);
      oceanUniforms.uShallowColor.value.copy(oceanShallowDay).lerp(oceanShallowSunset, twilight);
      oceanUniforms.uGlintColor.value.copy(oceanGlintDay).lerp(oceanGlintSunset, twilight);
      oceanUniforms.uFogColor.value.copy(oceanFogDay).lerp(oceanFogSunset, twilight);
      oceanUniforms.uFoamColor.value.copy(foamDay);
      parkGroundPoolMat.opacity = 0.02 + twilight * 0.44;
      lampPoolMat.opacity = twilight > 0.12 ? (twilight - 0.12) * 0.62 : 0;
      lampConeMat.opacity = twilight > 0.18 ? (twilight - 0.18) * 0.16 : 0;
      mistMatEast.color.copy(oceanFogDay).lerp(oceanFogSunset, twilight);
      mistMatWest.color.copy(mistMatEast.color);
      mistMatSouth.color.copy(mistMatEast.color);
    }

    // Gentle lapping foam waves over the wet sand shoreline
    foamStrip.position.z = 763.5 + Math.sin(timeSec * 1.15) * 3.8;
    foamMat.opacity = 0.45 + Math.max(0, Math.sin(timeSec * 1.15)) * 0.35;
    foamStrip2.position.z = 759.2 + Math.sin(timeSec * 1.15 + 1.8) * 2.4;
    foamMat2.opacity = 0.25 + Math.max(0, Math.sin(timeSec * 1.15 + 1.8)) * 0.38;

    outerBoroughs.update(timeSec, isNight, isNight ? 1 : twilight);
  };

  // ==================== 2. INITIALIZE 5x5 SPATIAL CHUNK BLUEPRINTS ====================
  const chunks = new Map<string, ChunkBlueprint>();
  for (let cx = 0; cx < CHUNK_DIM; cx++) {
    for (let cz = 0; cz < CHUNK_DIM; cz++) {
      const key = `${cx}_${cz}`;
      const centerX = getChunkCenter(cx);
      const centerZ = getChunkCenter(cz);
      chunks.set(key, {
        key,
        cx,
        cz,
        centerX,
        centerZ,
        bounds: new THREE.Box3(
          new THREE.Vector3(centerX - 122, -14, centerZ - 122),
          new THREE.Vector3(centerX + 122, 185, centerZ + 122),
        ),
        built: false,
        group: null,
        glassBuildings: [],
        warmBuildings: [],
        brickBuildings: [],
        brownstoneBuildings: [],
        apartmentBuildings: [],
        shopBuildings: [],
        artDecoBuildings: [],
        modernBuildings: [],
        houseWalls: [],
        houseRoofs: [],
        houseLawns: [],
        houseDetails: [],
        driveways: [],
        garageDoors: [],
        roofDetails: [],
        awnings: [],
        sidewalkSlabs: [],
        treePositions: [],
        palmPositions: [],
        umbrellaPositions: [],
        towelPositions: [],
        benchPositions: [],
        flowerPositions: [],
        waterTowerPositions: [],
        litSpirePositions: [],
        lampPositions: [],
        hydrantPositions: [],
        trashCanPositions: [],
        mailboxPositions: [],
        signPlacements: [],
        wallAdPlacements: [],
        doorPlacements: [],
        outdoorPlacements: [],
        clockAdSpots: [],
        trafficLights: [],
        hotDogSpots: [],
        parkingLots: [],
        newsstands: [],
        busStops: [],
        subways: [],
        pois: [],
        playgrounds: [],
        atms: [],
        miniFairs: [],
      });
    }
  }

  const chunkAt = (x: number, z: number): ChunkBlueprint => {
    const { cx, cz } = getChunkCoords(x, z);
    return chunks.get(`${cx}_${cz}`)!;
  };

  // Assign static landmark cores to their spatial chunks
  chunkAt(64, -320).hasParkCore = true;
  chunkAt(0, 560).hasBeachCore = true;
  chunkAt(WORLD_HALF + 88, 64).hasBrooklynBridge = true;
  // Solid side-wall colliders strictly OUTSIDE Manhattan's coastal road (x >= 736) so driving along the coast never snags!
  colliders.push(
    {
      minX: 738,
      maxX: 960,
      minZ: BROOKLYN_BRIDGE_Z - BROOKLYN_BRIDGE_HALF_W - 1.8,
      maxZ: BROOKLYN_BRIDGE_Z - BROOKLYN_BRIDGE_HALF_W + 0.1,
    },
    {
      minX: 738,
      maxX: 960,
      minZ: BROOKLYN_BRIDGE_Z + BROOKLYN_BRIDGE_HALF_W - 0.1,
      maxZ: BROOKLYN_BRIDGE_Z + BROOKLYN_BRIDGE_HALF_W + 1.8,
    },
  );
  chunkAt(-808, 480).hasStatueLiberty = true;
  chunkAt(256, 256).hasEmpireSpire = true;
  colliders.push({ minX: 242, maxX: 270, minZ: 242, maxZ: 270 });
  chunkAt(0, -128).hasChrysler = true;
  colliders.push({ minX: -13, maxX: 13, minZ: -141, maxZ: -115 });
  chunkAt(0, 0).hasTimesSquarePlaza = true;
  colliders.push({ minX: -5.4, maxX: 5.4, minZ: -4.2, maxZ: 4.2 });
  chunkAt(-256, 256).hasPaintSign = true;
  chunkAt(CHOP_SHOP_POS.x, CHOP_SHOP_POS.z).hasChopShop = true;

  // Central Park perimeter stone wall + wrought-iron fence segments (wide open gates at all paths)
  const parkWallSegments: { x1: number; z1: number; x2: number; z2: number }[] = [
    // South wall (z = -207.5): Grand South Gate [-18..18] for Feirinha + SE Gate [58..70]
    { x1: PARK_FENCE_MIN_X, z1: PARK_FENCE_MAX_Z, x2: -18, z2: PARK_FENCE_MAX_Z },
    { x1: 18, z1: PARK_FENCE_MAX_Z, x2: 58, z2: PARK_FENCE_MAX_Z },
    { x1: 70, z1: PARK_FENCE_MAX_Z, x2: PARK_FENCE_MAX_X, z2: PARK_FENCE_MAX_Z },
    // North wall (z = -432.5): North Gate [-10..10] + NE Gate [58..70]
    { x1: PARK_FENCE_MIN_X, z1: PARK_FENCE_MIN_Z, x2: -10, z2: PARK_FENCE_MIN_Z },
    { x1: 10, z1: PARK_FENCE_MIN_Z, x2: 58, z2: PARK_FENCE_MIN_Z },
    { x1: 70, z1: PARK_FENCE_MIN_Z, x2: PARK_FENCE_MAX_X, z2: PARK_FENCE_MIN_Z },
    // West wall (x = -48.5): West Gate [-330..-310] + SW corner opening [-220..-207.5] near subway
    { x1: PARK_FENCE_MIN_X, z1: PARK_FENCE_MIN_Z, x2: PARK_FENCE_MIN_X, z2: -330 },
    { x1: PARK_FENCE_MIN_X, z1: -310, x2: PARK_FENCE_MIN_X, z2: -220 },
    // East wall (x = 176.5): East Gate [-330..-310]
    { x1: PARK_FENCE_MAX_X, z1: PARK_FENCE_MIN_Z, x2: PARK_FENCE_MAX_X, z2: -330 },
    { x1: PARK_FENCE_MAX_X, z1: -310, x2: PARK_FENCE_MAX_X, z2: PARK_FENCE_MAX_Z },
  ];
  for (const seg of parkWallSegments) {
    const halfT = 0.42;
    colliders.push({
      minX: Math.min(seg.x1, seg.x2) - halfT,
      maxX: Math.max(seg.x1, seg.x2) + halfT,
      minZ: Math.min(seg.z1, seg.z2) - halfT,
      maxZ: Math.max(seg.z1, seg.z2) + halfT,
    });
  }

  for (const ns of NEWSSTAND_SPOTS) chunkAt(ns.x, ns.z).newsstands.push(ns);
  for (const bs of BUS_STOP_SPOTS) chunkAt(bs.x, bs.z).busStops.push(bs);
  for (const st of SUBWAY_STATIONS) chunkAt(st.x, st.z).subways.push(st);
  for (const atm of ATM_SPOTS) chunkAt(atm.x, atm.z).atms.push(atm);
  for (const poi of CITY_POIS) chunkAt(poi.x, poi.z).pois.push(poi);

  const parkingLotsList: { cx: number; cz: number; w: number; d: number; bays: number; facing: 1 | -1 }[] = [
    { cx: -132, cz: 22, w: 62, d: 24, bays: 6, facing: 1 },
    { cx: 0, cz: 152, w: 62, d: 24, bays: 6, facing: 1 },
    { cx: -132, cz: 152, w: 54, d: 24, bays: 5, facing: 1 },
    { cx: 124, cz: 22, w: 54, d: 24, bays: 5, facing: 1 },
    { cx: -128, cz: 522, w: 54, d: 18, bays: 5, facing: -1 },
  ];
  for (const lot of parkingLotsList) chunkAt(lot.cx, lot.cz).parkingLots.push(lot);

  // Cleanly organized open-plaza & highway outdoors (zero clipping into buildings or streets)
  const outdoorPlacements: [number, number, number, number, number, boolean?][] = [
    [128, 13, 44, 0, 3, false],             // Praça em frente à Concessionária NYC (Viper GT)
    [-128, 13, 44, 0, 9, false],            // Praça da Super Cars Zone (Superbike)
    [0, 14, 174, 0, 6, true],               // Praça Wall St / Banco de NY
    [-128, 13, 174, 0, 12, false],          // Praça Mercado 24H / Brooklyn Coffee
    [164, 13, -214, Math.PI, 14, false],    // Borda Sul do Central Park
    [-240, 14, 522, Math.PI, 4, true],      // Orla Oeste da Praia de Coney
    [240, 14, 522, Math.PI, 1, true],       // Orla Leste da Praia de Coney
    [594, 15, 36, -Math.PI / 2, 0, true],   // Entrada da Ponte do Brooklyn
  ];
  for (const op of outdoorPlacements) chunkAt(op[0], op[2]).outdoorPlacements.push(op);

  const clockAdSpots: [number, number, number][] = [
    [-48, 34, Math.PI / 2],
    [48, -34, -Math.PI / 2],
    [-48, -172, Math.PI / 2],
    [48, 172, -Math.PI / 2],
    [-176, -34, Math.PI / 2],
    [176, 34, -Math.PI / 2],
    [48, 348, -Math.PI / 2],
    [-176, 212, Math.PI / 2],
    [306, 86, -Math.PI / 2],
    [-306, -34, Math.PI / 2],
    [-208, -214, Math.PI / 2],
    [36, 530, Math.PI],
  ];
  for (const ca of clockAdSpots) chunkAt(ca[0], ca[1]).clockAdSpots.push(ca);

  for (const rcx of [-192, -64, 64, 192]) {
    for (const rcz of [-192, -64, 64, 192]) {
      chunkAt(rcx - 15, rcz - 15).trafficLights.push([rcx - 15, rcz - 15, 0]);
      chunkAt(rcx + 15, rcz + 15).trafficLights.push([rcx + 15, rcz + 15, Math.PI]);
    }
  }

  const hdSpots: [number, number][] = [
    [-46, 12],
    [46, -12],
    [24, -206.4],
    [46, 206],
  ];
  for (const hd of hdSpots) chunkAt(hd[0], hd[1]).hotDogSpots.push(hd);

  // ==================== 3. POPULATE EXPANDED 11x11 CITY GRID (Preserves inner 9x9 coords!) ====================
  for (let gridX = 0; gridX < GRID_COUNT; gridX++) {
    for (let gridZ = 0; gridZ < GRID_COUNT; gridZ++) {
      const ix = gridX - 1; // -1..9 (0..8 = exact original NYC blocks!)
      const iz = gridZ - 1; // -1..9 (0..8 = exact original NYC blocks!)
      const bx = (ix - 4) * BLOCK_PITCH;
      const bz = (iz - 4) * BLOCK_PITCH;
      const ch = chunkAt(bx, bz);

      const isPark = (ix === 4 || ix === 5) && (iz === 1 || iz === 2);
      const isBeachRow = iz >= 8;
      const isTimesSquare = ix === 4 && iz === 4;

      if (!isPark && !isBeachRow) {
        ch.sidewalkSlabs.push({
          x: bx,
          y: 0.11,
          z: bz,
          sx: 101,
          sy: 0.22,
          sz: 101,
          tint: (ix + iz) % 2 === 0 ? 0xf6f4ef : 0xebe8e1,
        });
        ch.trashCanPositions.push({ x: bx - 48.8, z: bz + 34 });
        if ((ix + iz) % 2 === 0) {
          ch.mailboxPositions.push({ x: bx + 48.8, z: bz - 34 });
        }
      }

      if (isPark) {
        // Lush cover-photo Central Park palette: deep forest emerald, olive-moss, warm honey-gold, autumn amber & sage!
        const treeTints = [
          0x1e5631,
          0x2d6a4f,
          0x40916c,
          0x527948,
          0x6b8e23,
          0xb58932,
          0xc88a2e,
          0x9e6f2d,
          0x1b4332,
        ];
        const parkStyles: ('elm' | 'maple' | 'pine' | 'ornamental')[] = [
          'elm',
          'elm',
          'maple',
          'maple',
          'pine',
          'ornamental',
        ];
        for (let t = 0; t < 46; t++) {
          const tx = bx + (rand() - 0.5) * 92;
          const tz = bz + (rand() - 0.5) * 92;
          const nearFence =
            tx < PARK_FENCE_MIN_X + 4.2 ||
            tx > PARK_FENCE_MAX_X - 4.2 ||
            tz < PARK_FENCE_MIN_Z + 4.2 ||
            tz > PARK_FENCE_MAX_Z - 4.2;
          const nearFair = Math.abs(tx) < 45 && tz > -244 && tz < -198;
          const onFootpath = Math.abs(tz + 320) < 6.8 || Math.abs(tx) < 6.8;
          if (
            !nearFence &&
            !nearFair &&
            !onFootpath &&
            Math.hypot(tx - 64, tz + 320) > 38 &&
            Math.hypot(tx, tz + 256) > 15
          ) {
            const st = parkStyles[Math.floor(rand() * parkStyles.length)];
            ch.treePositions.push({
              x: tx,
              z: tz,
              scale: 0.85 + rand() * 0.72,
              tint: treeTints[Math.floor(rand() * treeTints.length)],
              pine: st === 'pine',
              style: st,
            });
          }
        }
        const flowerColors = [0xf43f5e, 0xfacc15, 0xc084fc, 0xfb923c];
        for (let f = 0; f < 12; f++) {
          const fx = bx + (rand() - 0.5) * 82;
          const fz = bz + (rand() - 0.5) * 82;
          const nearFenceF =
            fx < PARK_FENCE_MIN_X + 3.5 ||
            fx > PARK_FENCE_MAX_X - 3.5 ||
            fz < PARK_FENCE_MIN_Z + 3.5 ||
            fz > PARK_FENCE_MAX_Z - 3.5;
          if (!nearFenceF && Math.hypot(fx - 64, fz + 320) > 37 && Math.abs(fz + 320) > 6 && Math.abs(fx) > 6) {
            ch.flowerPositions.push({
              x: fx,
              z: fz,
              tint: flowerColors[Math.floor(rand() * flowerColors.length)],
            });
          }
        }
        ch.benchPositions.push({ x: bx - 14, z: bz - 8, rotY: 0 });
        ch.benchPositions.push({ x: bx + 14, z: bz + 8, rotY: Math.PI });

        // Warm vintage candelabra streetlamps lining Central Park lawns & footpaths
        const parkLampCandidates: [number, number][] = [
          // Along main E-W promenade (z = -320)
          [bx - 36, -325.2],
          [bx - 12, -314.8],
          [bx + 12, -325.2],
          [bx + 36, -314.8],
          // Along main N-S promenade (x = 0)
          [-5.2, bz - 30],
          [5.2, bz - 6],
          [-5.2, bz + 18],
          [5.2, bz + 40],
          // Cozy lawn & corner clearings inside each park quadrant
          [bx - 28, bz - 28],
          [bx + 28, bz - 24],
          [bx - 26, bz + 26],
          [bx + 26, bz + 24],
          [bx, bz - 36],
        ];
        for (const [lx, lz] of parkLampCandidates) {
          const insideFence =
            lx > PARK_FENCE_MIN_X + 3 &&
            lx < PARK_FENCE_MAX_X - 3 &&
            lz > PARK_FENCE_MIN_Z + 3 &&
            lz < PARK_FENCE_MAX_Z - 3;
          const outOfLake = Math.hypot(lx - PARK_LAKE_CX, lz - PARK_LAKE_CZ) > PARK_LAKE_RADIUS + 4.5;
          const outOfFountain = Math.hypot(lx, lz + 256) > 15;
          const outOfFairStalls = !(Math.abs(lx) < 39 && lz > -235 && lz < -211);
          if (insideFence && outOfLake && outOfFountain && outOfFairStalls) {
            ch.lampPositions.push({ x: lx, z: lz });
          }
        }
        continue;
      }

      if (isBeachRow) {
        const umbColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x10b981];
        const rowZ = iz === 8 ? 576 : 656;
        for (let u = 0; u < 4; u++) {
          const ux = bx + (u - 1.5) * 24;
          const uz = rowZ + (rand() - 0.5) * 20;
          const c = umbColors[Math.floor(rand() * umbColors.length)];
          ch.umbrellaPositions.push({ x: ux, z: uz, tint: c });
          ch.towelPositions.push({ x: ux + 2.2, z: uz + 1.5, tint: c });
        }
        if (iz === 8) {
          ch.palmPositions.push({ x: bx - 32, z: 530, scale: 1 + rand() * 0.25 });
          ch.palmPositions.push({ x: bx + 32, z: 530, scale: 1 + rand() * 0.25 });
        } else {
          ch.palmPositions.push({ x: bx, z: 626, scale: 1.05 + rand() * 0.2 });
        }
        continue;
      }

      const isSpecialLot =
        (ix === 3 && iz === 4) ||
        (ix === 5 && iz === 4) ||
        (ix === 3 && iz === 3) ||
        (ix === 5 && iz === 3) ||
        (ix === 2 && iz === 3) ||
        (ix === 6 && iz === 3) ||
        (ix === 4 && iz === 5) ||
        (ix === 3 && iz === 5) ||
        (ix === 5 && iz === 5) ||
        (ix === 6 && iz === 5);

      if (isSpecialLot) {
        const isPolice = ix === 2 && iz === 3;
        const isFire = ix === 6 && iz === 3;
        const isBurger = ix === 5 && iz === 3;
        const isClothes = ix === 3 && iz === 3;
        const isDealer = ix === 5 && iz === 4;
        const isGarage = ix === 3 && iz === 4;
        const isBank = ix === 4 && iz === 5;
        const isMarket = ix === 3 && iz === 5;
        const isGunShop = ix === 5 && iz === 5;
        const isSports = ix === 6 && iz === 5;

        // Compact Multi-Store Shopping Complex ("Complexo de Lojas"):
        // Gun Shop & Clothes Shop sit side by side as cozy small storefronts surrounded by illustrative shops!
        if (isGunShop) {
          const rowZ = bz - 24; // 104
          const rowD = 18;      // front facade at z = 113
          const frontZ = rowZ + rowD / 2;

          // Warm paved plaza floor under the whole complex
          ch.driveways.push({
            x: bx,
            y: 0.21,
            z: bz + 14,
            sx: 90,
            sy: 0.03,
            sz: 62,
            tint: 0x64748b,
          });

          const rowStores = [
            // Illustrative left neighbor: Café / Padaria
            { x: bx - 35.2, w: 17.6, h: 10.6, tint: 0xfef3c7, awning: 0xf59e0b, interactive: null as null | 'gun_shop' | 'clothes' },
            // INTERACTIVE: Loja de Armas NYC (compact 16m storefront)
            { x: bx - 16, w: 16.0, h: 9.2, tint: 0xfecaca, awning: 0xdc2626, interactive: 'gun_shop' as const },
            // INTERACTIVE: Loja de Roupas 5ª Av (right next door!)
            { x: bx + 2, w: 16.0, h: 10.0, tint: 0xfce7f3, awning: 0xec4899, interactive: 'clothes' as const },
            // Illustrative right neighbor 1: Farmácia / Ótica
            { x: bx + 19.6, w: 16.0, h: 11.4, tint: 0xd1fae5, awning: 0x10b981, interactive: null },
            // Illustrative right neighbor 2: Barbearia / Celulares
            { x: bx + 36.2, w: 15.6, h: 9.8, tint: 0xe0f2fe, awning: 0x0ea5e9, interactive: null },
          ];

          for (const st of rowStores) {
            ch.shopBuildings.push({
              x: st.x,
              y: st.h / 2,
              z: rowZ,
              sx: st.w,
              sy: st.h,
              sz: rowD,
              tint: st.tint,
            });
            colliders.push({
              minX: st.x - st.w / 2,
              maxX: st.x + st.w / 2,
              minZ: rowZ - rowD / 2,
              maxZ: rowZ + rowD / 2,
            });
            ch.awnings.push({
              x: st.x,
              y: 3.65,
              z: frontZ + 1.2,
              sx: st.w * 0.84,
              sy: 0.36,
              sz: 2.4,
              tint: st.awning,
            });
            ch.roofDetails.push({
              x: st.x,
              y: st.h + 0.85,
              z: rowZ - 1.5,
              sx: 4.2,
              sy: 1.7,
              sz: 3.6,
              tint: 0x64748b,
            });
            if (st.interactive === 'gun_shop') {
              ch.doorPlacements.push({ x: st.x, z: frontZ + 0.18, accent: st.awning, isGarage: false });
              ch.signPlacements.push({ x: st.x, y: 5.9, z: frontZ + 0.34, rotY: 0, texIdx: 19 });
            } else if (st.interactive === 'clothes') {
              ch.doorPlacements.push({ x: st.x, z: frontZ + 0.18, accent: st.awning, isGarage: false });
              ch.signPlacements.push({ x: st.x, y: 5.9, z: frontZ + 0.34, rotY: 0, texIdx: 2 });
            } else {
              // Illustrative tinted storefront display window strip (non-interactive)
              ch.houseDetails.push({
                x: st.x,
                y: 1.75,
                z: frontZ + 0.12,
                sx: st.w * 0.68,
                sy: 2.5,
                sz: 0.2,
                tint: 0x0f172a,
              });
              ch.houseDetails.push({
                x: st.x,
                y: 5.1,
                z: frontZ + 0.16,
                sx: st.w * 0.72,
                sy: 1.25,
                sz: 0.24,
                tint: st.awning,
              });
            }
          }

          // Flanking illustrative side-wing boutiques (2 on West, 2 on East) framing the plaza courtyard
          const wings = [
            { side: -1, z: bz + 6, h: 9.2, tint: 0xede9fe, awning: 0x8b5cf6 },
            { side: -1, z: bz + 26, h: 10.2, tint: 0xffedd5, awning: 0xf97316 },
            { side: 1, z: bz + 6, h: 10.0, tint: 0xccfbf1, awning: 0x14b8a6 },
            { side: 1, z: bz + 26, h: 9.4, tint: 0xfef9c3, awning: 0xeab308 },
          ];
          for (const wg of wings) {
            const wx = bx + wg.side * 36;
            const ww = 16;
            const wd = 19;
            ch.shopBuildings.push({
              x: wx,
              y: wg.h / 2,
              z: wg.z,
              sx: ww,
              sy: wg.h,
              sz: wd,
              tint: wg.tint,
            });
            colliders.push({
              minX: wx - ww / 2,
              maxX: wx + ww / 2,
              minZ: wg.z - wd / 2,
              maxZ: wg.z + wd / 2,
            });
            // Awning & illustrative display glass facing inward toward the shopping courtyard
            const innerX = wx - wg.side * (ww / 2);
            ch.awnings.push({
              x: innerX - wg.side * 1.15,
              y: 3.45,
              z: wg.z,
              sx: 2.3,
              sy: 0.34,
              sz: wd * 0.76,
              tint: wg.awning,
            });
            ch.houseDetails.push({
              x: innerX - wg.side * 0.1,
              y: 1.75,
              z: wg.z,
              sx: 0.2,
              sy: 2.4,
              sz: wd * 0.62,
              tint: 0x0f172a,
            });
            ch.houseDetails.push({
              x: innerX - wg.side * 0.14,
              y: 4.8,
              z: wg.z,
              sx: 0.22,
              sy: 1.15,
              sz: wd * 0.68,
              tint: wg.awning,
            });
            ch.roofDetails.push({
              x: wx,
              y: wg.h + 0.8,
              z: wg.z,
              sx: 3.8,
              sy: 1.6,
              sz: 3.8,
              tint: 0x64748b,
            });
          }

          // Central plaza green planter island, umbrella seating, benches, trees & mini-fair stalls
          ch.houseLawns.push({
            x: bx,
            y: 0.22,
            z: bz + 21,
            sx: 24,
            sy: 0.16,
            sz: 16,
            tint: 0x1e613b,
          });
          ch.treePositions.push(
            { x: bx - 7, z: bz + 21, scale: 0.64, tint: 0x16a34a },
            { x: bx + 7, z: bz + 21, scale: 0.64, tint: 0x22c55e },
          );
          ch.flowerPositions.push(
            { x: bx - 3, z: bz + 16, tint: 0xec4899 },
            { x: bx + 3, z: bz + 16, tint: 0xfacc15 },
            { x: bx, z: bz + 26, tint: 0xf43f5e },
          );
          ch.benchPositions.push(
            { x: bx - 15, z: bz + 18, rotY: Math.PI / 2 },
            { x: bx + 15, z: bz + 18, rotY: -Math.PI / 2 },
            { x: bx - 8, z: bz + 33, rotY: Math.PI },
            { x: bx + 8, z: bz + 33, rotY: Math.PI },
          );
          ch.umbrellaPositions.push(
            { x: bx - 18, z: bz + 30, tint: 0xec4899 },
            { x: bx + 18, z: bz + 30, tint: 0x0ea5e9 },
          );
          ch.miniFairs.push(
            { x: bx - 18, z: bz + 6, tint: 0xf59e0b, rotY: Math.PI / 2 },
            { x: bx + 18, z: bz + 6, tint: 0x10b981, rotY: -Math.PI / 2 },
          );
          ch.lampPositions.push(
            { x: bx - 12, z: bz + 40 },
            { x: bx + 12, z: bz + 40 },
            { x: bx - 22, z: bz - 2 },
            { x: bx + 22, z: bz - 2 },
          );
          continue;
        }

        // Old Clothes lot (-128, -128) becomes a lively Midtown Pocket Plaza with small illustrative shops & street fair
        if (isClothes) {
          ch.houseLawns.push({
            x: bx,
            y: 0.16,
            z: bz + 6,
            sx: 84,
            sy: 0.14,
            sz: 72,
            tint: 0x1e603a,
          });
          ch.driveways.push(
            { x: bx, y: 0.23, z: bz + 6, sx: 10, sy: 0.03, sz: 74, tint: 0x64748b },
            { x: bx, y: 0.23, z: bz + 10, sx: 84, sy: 0.03, sz: 9, tint: 0x64748b },
          );
          const miniSpecs = [
            { x: bx - 28, z: bz - 20, w: 18, d: 18, h: 10.5, tint: 0xfef3c7, awning: 0xef4444 },
            { x: bx, z: bz - 22, w: 20, d: 16, h: 11.8, tint: 0xe0f2fe, awning: 0x0ea5e9 },
            { x: bx + 28, z: bz - 20, w: 18, d: 18, h: 10.2, tint: 0xd1fae5, awning: 0x10b981 },
          ];
          for (const ms of miniSpecs) {
            ch.shopBuildings.push({ x: ms.x, y: ms.h / 2, z: ms.z, sx: ms.w, sy: ms.h, sz: ms.d, tint: ms.tint });
            ch.awnings.push({ x: ms.x, y: 3.5, z: ms.z + ms.d / 2 + 1.1, sx: ms.w * 0.8, sy: 0.34, sz: 2.2, tint: ms.awning });
            ch.houseDetails.push({ x: ms.x, y: 1.75, z: ms.z + ms.d / 2 + 0.12, sx: ms.w * 0.65, sy: 2.4, sz: 0.2, tint: 0x0f172a });
            ch.roofDetails.push({ x: ms.x, y: ms.h + 0.85, z: ms.z - 1, sx: 4.0, sy: 1.7, sz: 3.5, tint: 0x64748b });
            colliders.push({ minX: ms.x - ms.w / 2, maxX: ms.x + ms.w / 2, minZ: ms.z - ms.d / 2, maxZ: ms.z + ms.d / 2 });
          }
          const fairColors = [0xec4899, 0xa855f7, 0xfacc15, 0x38bdf8, 0xf97316, 0x10b981];
          for (let s = 0; s < 6; s++) {
            const side = s < 3 ? -1 : 1;
            const col = s % 3;
            ch.miniFairs.push({ x: bx + side * (16 + col * 10), z: bz + (col % 2 === 0 ? 22 : 34), tint: fairColors[s], rotY: side < 0 ? 0 : Math.PI });
          }
          ch.treePositions.push(
            { x: bx - 36, z: bz + 18, scale: 0.72, tint: 0x16a34a },
            { x: bx + 36, z: bz + 18, scale: 0.72, tint: 0x22c55e },
            { x: bx - 32, z: bz + 40, scale: 0.68, tint: 0x15803d },
            { x: bx + 32, z: bz + 40, scale: 0.68, tint: 0x16a34a },
          );
          ch.benchPositions.push(
            { x: bx - 10, z: bz + 26, rotY: Math.PI / 2 },
            { x: bx + 10, z: bz + 26, rotY: -Math.PI / 2 },
          );
          ch.umbrellaPositions.push(
            { x: bx - 22, z: bz + 2, tint: 0xfacc15 },
            { x: bx + 22, z: bz + 2, tint: 0xec4899 },
          );
          ch.flowerPositions.push(
            { x: bx - 14, z: bz + 38, tint: 0xf43f5e },
            { x: bx + 14, z: bz + 38, tint: 0xfacc15 },
          );
          ch.lampPositions.push({ x: bx - 9, z: bz + 40 }, { x: bx + 9, z: bz + 40 });
          continue;
        }

        const w = 48;
        const d = 28;
        const h = ix === 4 && iz === 5 ? 20 : 15;
        const cz = bz - 24;

        const targetArr =
          isPolice || isBank
            ? ch.artDecoBuildings
            : isDealer || isSports
              ? ch.modernBuildings
              : ch.shopBuildings;

        targetArr.push({
          x: bx,
          y: h / 2,
          z: cz,
          sx: w,
          sy: h,
          sz: d,
          tint: isBurger
            ? 0xfef2f2
            : isPolice
              ? 0xdbeafe
              : isBank
                ? 0xfef9c3
                : isGarage
                  ? 0xe0f2fe
                  : isMarket
                    ? 0xd1fae5
                    : isGunShop
                      ? 0xfecaca
                      : isSports
                        ? 0xe0f2fe
                        : 0xffffff,
        });
        colliders.push({
          minX: bx - w / 2,
          maxX: bx + w / 2,
          minZ: cz - d / 2,
          maxZ: cz + d / 2,
        });

        const texIdx = isBurger
          ? 8
          : isPolice
            ? 9
            : isFire
              ? 10
              : isClothes
                ? 2
                : isDealer
                  ? 6
                  : isBank
                    ? 17
                    : isMarket
                      ? 12
                      : isGunShop
                        ? 19
                        : isSports
                          ? 13
                          : 5;

        ch.signPlacements.push({
          x: bx,
          y: 6.4,
          z: cz + d / 2 + 0.35,
          rotY: 0,
          texIdx,
        });

        const accentColor = isBurger || isGunShop
          ? 0xdc2626
          : isPolice
            ? 0x2563eb
            : isFire
              ? 0xf97316
              : isClothes
                ? 0xec4899
                : isDealer || isBank
                  ? 0xfacc15
                  : isMarket
                    ? 0x10b981
                    : 0x38bdf8;

        ch.awnings.push({
          x: bx,
          y: 3.9,
          z: cz + d / 2 + 1.4,
          sx: 18,
          sy: 0.4,
          sz: 2.8,
          tint: accentColor,
        });

        if (isDealer) {
          // Modern Glass Showroom Windows, Roof Neon Cornice & Flanking Display Podiums
          for (const sideX of [-14.5, 14.5]) {
            ch.houseDetails.push({
              x: bx + sideX,
              y: 2.35,
              z: cz + d / 2 + 0.14,
              sx: 15,
              sy: 4.3,
              sz: 0.25,
              tint: 0x38bdf8,
            });
            // Flanking outdoor showcase plinths on dealership forecourt (leaves entrance x=128 clear)
            const px = bx + (sideX < 0 ? -19 : 19);
            const pz = cz + d / 2 + 4.5;
            ch.houseDetails.push({
              x: px,
              y: 0.52,
              z: pz,
              sx: 6.2,
              sy: 0.65,
              sz: 3.4,
              tint: 0x334155,
            });
            ch.houseDetails.push({
              x: px,
              y: 1.38,
              z: pz,
              sx: 3.9,
              sy: 0.85,
              sz: 1.9,
              tint: sideX < 0 ? 0xef4444 : 0xfacc15,
            });
            colliders.push({
              minX: px - 3.1,
              maxX: px + 3.1,
              minZ: pz - 1.7,
              maxZ: pz + 1.7,
            });
          }
          // Glowing showroom rooftop billboard + cyan canopy stripe
          ch.awnings.push({
            x: bx,
            y: h + 0.35,
            z: cz + d / 2 + 0.15,
            sx: w + 0.8,
            sy: 0.55,
            sz: 0.5,
            tint: 0x38bdf8,
          });
          ch.wallAdPlacements.push({
            x: bx,
            y: 11.4,
            z: cz + d / 2 + 0.34,
            rotY: 0,
            sx: 24,
            sy: 6.6,
            texIdx: 3,
          });
        }

        if (isBank) {
          for (const pxOff of [-12, -5.5, 5.5, 12]) {
            ch.houseDetails.push({
              x: bx + pxOff,
              y: 5.5,
              z: cz + d / 2 + 1.6,
              sx: 1.4,
              sy: 11,
              sz: 1.4,
              tint: 0xf1f5f9,
            });
          }
          // Illuminated screen on Banco de Nova York roof pediment
          ch.wallAdPlacements.push({
            x: bx,
            y: 14.5,
            z: cz + d / 2 + 0.36,
            rotY: 0,
            sx: 26,
            sy: 7.5,
            texIdx: 6,
          });
        }

        ch.doorPlacements.push({
          x: bx,
          z: cz + d / 2 + 0.18,
          accent: accentColor,
          isGarage,
        });

        // ====== FILL EMPTY SIDE & SOUTH APRONS AROUND EVERY SPECIAL LOT ======
        // 1) Flanking neighborhood mini-shops (left & right of the main 48x28 building)
        const sideTints = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xd1fae5, 0xffedd5, 0xe2e8f0];
        const sideAwnings = [0xef4444, 0x0ea5e9, 0x10b981, 0xf59e0b, 0xec4899, 0x6366f1];
        for (const side of [-1, 1]) {
          const sx = bx + side * 38;
          const sw = 18;
          const sd = 22;
          const sh = 9.5 + ((ix + iz + (side > 0 ? 2 : 0)) % 3) * 2.2;
          const sz = cz + 2;
          const cIdx = (ix * 2 + iz + (side > 0 ? 1 : 0)) % sideTints.length;
          ch.shopBuildings.push({
            x: sx,
            y: sh / 2,
            z: sz,
            sx: sw,
            sy: sh,
            sz: sd,
            tint: sideTints[cIdx],
          });
          ch.awnings.push({
            x: sx,
            y: 3.3,
            z: sz + sd / 2 + 1.15,
            sx: sw * 0.78,
            sy: 0.34,
            sz: 2.3,
            tint: sideAwnings[cIdx],
          });
          ch.roofDetails.push({
            x: sx,
            y: sh + 0.9,
            z: sz - 2,
            sx: 4.5,
            sy: 1.8,
            sz: 3.8,
            tint: 0x64748b,
          });
          ch.flowerPositions.push({ x: sx - side * 5.2, z: sz + sd / 2 + 2.8, tint: sideAwnings[cIdx] });
          ch.treePositions.push({
            x: sx + side * 4.5,
            z: sz + sd / 2 + 4.2,
            scale: 0.58,
            tint: 0x16a34a,
          });
          colliders.push({
            minX: sx - sw / 2,
            maxX: sx + sw / 2,
            minZ: sz - sd / 2,
            maxZ: sz + sd / 2,
          });
        }

        // 2) South half filling (bz + 10..42) tailored to each block (respecting parking lots & outdoors!)
        const hasParkingLot = isBank || isMarket || isDealer || isGarage;
        if (hasParkingLot) {
          // Manicured green border planters & street life flanking the parking lot (keeps driveway & bays clear!)
          for (const side of [-1, 1]) {
            const gx = bx + side * 42;
            ch.houseLawns.push({
              x: gx,
              y: 0.16,
              z: bz + 20,
              sx: 10,
              sy: 0.14,
              sz: 34,
              tint: 0x1f6b3e,
            });
            ch.treePositions.push(
              { x: gx, z: bz + 10, scale: 0.65, tint: 0x16a34a },
              { x: gx, z: bz + 30, scale: 0.68, tint: 0x22c55e },
            );
            ch.flowerPositions.push(
              { x: gx, z: bz + 20, tint: side < 0 ? 0xf43f5e : 0xfacc15 },
            );
            ch.benchPositions.push({
              x: gx - side * 3.8,
              z: bz + 22,
              rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
            });
            ch.lampPositions.push({ x: gx, z: bz + 38 });
          }
          // Low ornamental corner lawns along south sidewalk edge (leaving outdoor sign posts untouched)
          ch.houseLawns.push(
            { x: bx - 30, y: 0.16, z: bz + 41, sx: 18, sy: 0.14, sz: 7.5, tint: 0x226b40 },
            { x: bx + 30, y: 0.16, z: bz + 41, sx: 18, sy: 0.14, sz: 7.5, tint: 0x226b40 },
          );
          ch.flowerPositions.push(
            { x: bx - 30, z: bz + 41, tint: 0xfacc15 },
            { x: bx + 30, z: bz + 41, tint: 0x38bdf8 },
          );
        } else if (isSports) {
          // Chop Shop ("Desmanche Clandestino") on south apron at (256, 158) + flanking trees & garden beds!
          for (const side of [-1, 1]) {
            ch.houseLawns.push({
              x: bx + side * 36,
              y: 0.16,
              z: bz + 24,
              sx: 18,
              sy: 0.14,
              sz: 34,
              tint: 0x1e5c39,
            });
            ch.treePositions.push(
              { x: bx + side * 38, z: bz + 14, scale: 0.72, tint: 0x15803d },
              { x: bx + side * 34, z: bz + 34, scale: 0.68, tint: 0x22c55e },
            );
            ch.benchPositions.push({ x: bx + side * 28, z: bz + 26, rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2 });
          }
        } else if (isBurger) {
          // Outdoor Mc'Junior's Burger Patio Terrace + Mini Street Fair + Pocket Park!
          ch.houseLawns.push(
            { x: bx - 28, y: 0.16, z: bz + 22, sx: 30, sy: 0.14, sz: 34, tint: 0x216b40 },
            { x: bx + 28, y: 0.16, z: bz + 22, sx: 30, sy: 0.14, sz: 34, tint: 0x216b40 },
          );
          const stallPalette = [0xef4444, 0xfacc15, 0xf97316, 0x10b981];
          for (let s = 0; s < 4; s++) {
            const fx = bx + (s < 2 ? -30 + s * 10 : 18 + (s - 2) * 10);
            const fz = bz + 16;
            ch.miniFairs.push({ x: fx, z: fz, tint: stallPalette[s] });
          }
          for (const px of [-28, -18, 18, 28]) {
            ch.umbrellaPositions.push({ x: bx + px, z: bz + 30, tint: px < 0 ? 0xef4444 : 0xfacc15 });
            ch.benchPositions.push({ x: bx + px, z: bz + 33, rotY: Math.PI });
          }
          ch.treePositions.push(
            { x: bx - 40, z: bz + 36, scale: 0.72, tint: 0x16a34a },
            { x: bx + 40, z: bz + 36, scale: 0.72, tint: 0x16a34a },
          );
          ch.flowerPositions.push(
            { x: bx - 10, z: bz + 38, tint: 0xf43f5e },
            { x: bx + 10, z: bz + 38, tint: 0xfacc15 },
          );
        } else if (isClothes || isGunShop) {
          // Neighborhood Artisan Street Fair ("Feirinha de Bairro") + lush park square!
          ch.houseLawns.push(
            { x: bx, y: 0.155, z: bz + 26, sx: 84, sy: 0.13, sz: 34, tint: 0x1e613b },
          );
          // Warm paved cross walkway right to the store entrance
          ch.driveways.push(
            { x: bx, y: 0.23, z: bz + 24, sx: 11, sy: 0.03, sz: 44, tint: 0x64748b },
            { x: bx, y: 0.23, z: bz + 25, sx: 82, sy: 0.03, sz: 7.5, tint: 0x64748b },
          );
          const tints = isClothes
            ? [0xec4899, 0xa855f7, 0x38bdf8, 0xfacc15, 0xf43f5e, 0x10b981]
            : [0xf97316, 0xef4444, 0xfacc15, 0x14b8a6, 0x3b82f6, 0x84cc16];
          for (let s = 0; s < 6; s++) {
            const side = s < 3 ? -1 : 1;
            const col = s % 3;
            const fx = bx + side * (16 + col * 10);
            const fz = bz + (col % 2 === 0 ? 17 : 33);
            ch.miniFairs.push({ x: fx, z: fz, tint: tints[s], rotY: side < 0 ? 0 : Math.PI });
          }
          ch.treePositions.push(
            { x: bx - 38, z: bz + 12, scale: 0.68, tint: 0x22c55e },
            { x: bx + 38, z: bz + 12, scale: 0.68, tint: 0x16a34a },
            { x: bx - 38, z: bz + 40, scale: 0.72, tint: 0x16a34a },
            { x: bx + 38, z: bz + 40, scale: 0.72, tint: 0x22c55e },
          );
          ch.benchPositions.push(
            { x: bx - 10, z: bz + 34, rotY: Math.PI / 2 },
            { x: bx + 10, z: bz + 34, rotY: -Math.PI / 2 },
          );
          ch.flowerPositions.push(
            { x: bx - 22, z: bz + 40, tint: tints[0] },
            { x: bx + 22, z: bz + 40, tint: tints[1] },
          );
        } else {
          // NYPD & FDNY Civic Courtyard & Pocket Park!
          ch.houseLawns.push(
            { x: bx - 26, y: 0.16, z: bz + 26, sx: 32, sy: 0.14, sz: 32, tint: 0x1e603a },
            { x: bx + 26, y: 0.16, z: bz + 26, sx: 32, sy: 0.14, sz: 32, tint: 0x1e603a },
          );
          ch.treePositions.push(
            { x: bx - 36, z: bz + 16, scale: 0.76, tint: 0x15803d },
            { x: bx - 18, z: bz + 36, scale: 0.68, tint: 0x22c55e },
            { x: bx + 36, z: bz + 16, scale: 0.76, tint: 0x15803d },
            { x: bx + 18, z: bz + 36, scale: 0.68, tint: 0x22c55e },
          );
          ch.benchPositions.push(
            { x: bx - 12, z: bz + 20, rotY: Math.PI / 2 },
            { x: bx + 12, z: bz + 20, rotY: -Math.PI / 2 },
            { x: bx - 12, z: bz + 32, rotY: Math.PI / 2 },
            { x: bx + 12, z: bz + 32, rotY: -Math.PI / 2 },
          );
          ch.flowerPositions.push(
            { x: bx - 28, z: bz + 26, tint: isPolice ? 0x3b82f6 : 0xf97316 },
            { x: bx + 28, z: bz + 26, tint: 0xfacc15 },
          );
          ch.miniFairs.push(
            { x: bx - 28, z: bz + 14, tint: isPolice ? 0x2563eb : 0xf97316 },
            { x: bx + 28, z: bz + 14, tint: isPolice ? 0x0ea5e9 : 0xef4444 },
          );
          ch.lampPositions.push({ x: bx - 10, z: bz + 40 }, { x: bx + 10, z: bz + 40 });
        }
        continue;
      }

      const isResidentialSuburb =
        ((ix === 0 || ix === 1 || ix === 7 || ix === 8) && iz >= 1 && iz <= 7) ||
        (ix === 2 && iz === 2);

      const subOffsets = [
        [-24, -24],
        [24, -24],
        [-24, 24],
        [24, 24],
      ];

      if (isResidentialSuburb) {
        type HouseStyle =
          | 'cottage'
          | 'colonial'
          | 'modern'
          | 'bungalow'
          | 'victorian'
          | 'brick_dormer';

        const isBuyableVillage =
          (ix === 1 && iz === 4) ||
          (ix === 7 && iz === 5) ||
          (ix === 2 && iz === 2) ||
          (ix === 7 && iz === 7);
        const isUVillageBlock = isBuyableVillage || (ix + iz) % 2 === 1;

        if (isUVillageBlock) {
          // Lush green village lawn inside the block (leaves crisp 3.5m concrete sidewalk perimeter)
          ch.houseLawns.push({
            x: bx,
            y: 0.145,
            z: bz,
            sx: 93,
            sy: 0.16,
            sz: 93,
            tint: 0x22663c,
          });

          // U-shaped residential village street ("Rua em Forma de U")
          ch.driveways.push(
            // Top horizontal street connecting both arms right in front of North house driveways
            { x: bx, y: 0.232, z: bz - 1.5, sx: 89.2, sy: 0.04, sz: 7.2, tint: 0x3f4c5e },
            // Left vertical arm entering from South avenue
            { x: bx - 41, y: 0.232, z: bz + 22.75, sx: 7.2, sy: 0.04, sz: 55.5, tint: 0x3f4c5e },
            // Right vertical arm entering from South avenue
            { x: bx + 41, y: 0.232, z: bz + 22.75, sx: 7.2, sy: 0.04, sz: 55.5, tint: 0x3f4c5e },
          );

          // Crisp stone curbs along the U-street + dashed lane markings
          ch.houseDetails.push(
            { x: bx, y: 0.245, z: bz + 2.35, sx: 74, sy: 0.06, sz: 0.65, tint: 0xcbd5e1 },
            { x: bx - 37.1, y: 0.245, z: bz + 26.2, sx: 0.65, sy: 0.06, sz: 48, tint: 0xcbd5e1 },
            { x: bx + 37.1, y: 0.245, z: bz + 26.2, sx: 0.65, sy: 0.06, sz: 48, tint: 0xcbd5e1 },
          );
          for (let dx = -34; dx <= 34; dx += 8.5) {
            ch.houseDetails.push({
              x: bx + dx,
              y: 0.256,
              z: bz - 1.5,
              sx: 3.4,
              sy: 0.02,
              sz: 0.24,
              tint: 0xf8fafc,
            });
          }
          for (let dz = 6; dz <= 44; dz += 9) {
            ch.houseDetails.push(
              { x: bx - 41, y: 0.256, z: bz + dz, sx: 0.24, sy: 0.02, sz: 3.4, tint: 0xf8fafc },
              { x: bx + 41, y: 0.256, z: bz + dz, sx: 0.24, sy: 0.02, sz: 3.4, tint: 0xf8fafc },
            );
          }

          // Village streetlamps & colorful corner flower planters along the U-street
          ch.lampPositions.push(
            { x: bx - 36, z: bz + 4 },
            { x: bx + 36, z: bz + 4 },
            { x: bx - 36, z: bz + 36 },
            { x: bx + 36, z: bz + 36 },
          );
          ch.flowerPositions.push(
            { x: bx - 35.5, z: bz + 6.5, tint: 0xf43f5e },
            { x: bx + 35.5, z: bz + 6.5, tint: 0xfacc15 },
            { x: bx - 35.5, z: bz + 43, tint: 0xa855f7 },
            { x: bx + 35.5, z: bz + 43, tint: 0x38bdf8 },
          );
        }

        const houseStylesCycle: HouseStyle[] = [
          'cottage',
          'victorian',
          'colonial',
          'brick_dormer',
          'modern',
          'bungalow',
        ];
        const houseColors = [0xfef3c7, 0xdbeafe, 0xfce7f3, 0xd1fae5, 0xfed7aa, 0xf8fafc];
        const roofColors = [0x991b1b, 0x334155, 0x92400e, 0x1e3a8a, 0x7c2d12];

        const activeSlots = isUVillageBlock
          ? subOffsets.slice(0, 3) // 3 distinct houses + 1 Kids' Playground inside the U-village!
          : subOffsets;

        activeSlots.forEach(([ox, oz], slotIdx) => {
          const cx = bx + ox;
          const cz = bz + oz;
          const catalogHouse = HOUSE_CATALOG.find(
            (h) => Math.abs(h.x - cx) < 6 && Math.abs(h.z - cz) < 6,
          );

          let style: HouseStyle =
            houseStylesCycle[(ix * 3 + iz * 5 + slotIdx) % houseStylesCycle.length];
          let wallTint = houseColors[(ix + iz + slotIdx) % houseColors.length];
          let roofTint = roofColors[(ix * 2 + iz + slotIdx) % roofColors.length];

          if (ix === 1 && iz === 4) {
            if (slotIdx === 0) style = 'cottage';
            else if (slotIdx === 1) {
              style = 'victorian';
              wallTint = 0xd1fae5;
              roofTint = 0x334155;
            } else {
              style = 'brick_dormer';
              wallTint = 0xfed7aa;
              roofTint = 0x7c2d12;
            }
          } else if (ix === 7 && iz === 5) {
            if (slotIdx === 0) style = 'colonial';
            else if (slotIdx === 1) {
              style = 'modern';
              wallTint = 0xf8fafc;
              roofTint = 0x1e293b;
            } else {
              style = 'cottage';
              wallTint = 0xfce7f3;
              roofTint = 0x991b1b;
            }
          } else if (ix === 2 && iz === 2) {
            if (slotIdx === 0) style = 'modern';
            else if (slotIdx === 1) {
              style = 'colonial';
              wallTint = 0xdbeafe;
              roofTint = 0x1e3a8a;
            } else {
              style = 'victorian';
              wallTint = 0xfef3c7;
              roofTint = 0x7c2d12;
            }
          } else if (ix === 7 && iz === 7) {
            if (slotIdx === 0) {
              style = 'victorian';
              wallTint = 0xfce7f3;
              roofTint = 0x334155;
            } else if (slotIdx === 1) {
              style = 'modern';
              wallTint = 0xf8fafc;
              roofTint = 0x0f172a;
            } else style = 'bungalow';
          }

          if (catalogHouse) {
            wallTint = catalogHouse.wallColor;
            roofTint = catalogHouse.roofColor;
            if (catalogHouse.id === 'house_hudson') style = 'cottage';
            else if (catalogHouse.id === 'house_brooklyn') style = 'colonial';
            else if (catalogHouse.id === 'house_manhattan') style = 'modern';
            else if (catalogHouse.id === 'house_beach') style = 'bungalow';
          }

          let hw = 10.6;
          let hd = 8.8;
          let hh = 3.6;
          let gw = 4.6;
          let gd = 6.0;
          let gh = 3.0;

          if (style === 'colonial') {
            hw = 13.0;
            hd = 10.4;
            hh = 6.2;
            gw = 6.0;
            gd = 6.4;
            gh = 3.2;
          } else if (style === 'modern') {
            hw = 11.8;
            hd = 10.6;
            hh = 6.8;
            gw = 5.2;
            gd = 6.2;
            gh = 3.2;
          } else if (style === 'bungalow') {
            hw = 14.0;
            hd = 9.4;
            hh = 3.8;
            gw = 4.8;
            gd = 6.0;
            gh = 3.1;
          } else if (style === 'victorian') {
            hw = 11.2;
            hd = 9.4;
            hh = 4.6;
            gw = 4.4;
            gd = 5.8;
            gh = 3.0;
          } else if (style === 'brick_dormer') {
            hw = 10.0;
            hd = 9.2;
            hh = 4.0;
            gw = 4.4;
            gd = 5.8;
            gh = 2.9;
          }

          // Individual lawn pad if not already covered by U-village grass
          if (!isUVillageBlock) {
            ch.houseLawns.push({
              x: cx,
              y: 0.14,
              z: cz,
              sx: 38,
              sy: 0.14,
              sz: 38,
              tint: 0x256d42,
            });
          }

          // Main house body
          ch.houseWalls.push({
            x: cx,
            y: 0.22 + hh / 2,
            z: cz,
            sx: hw,
            sy: hh,
            sz: hd,
            tint: wallTint,
          });

          // Style-specific roof & architectural massing!
          if (style === 'modern') {
            // Flat cantilevered contemporary roof slab + parapet + warm wood terrace pergola
            ch.houseDetails.push(
              {
                x: cx,
                y: 0.22 + hh + 0.22,
                z: cz,
                sx: hw + 1.4,
                sy: 0.44,
                sz: hd + 1.4,
                tint: roofTint,
              },
              {
                x: cx - hw * 0.15,
                y: 0.22 + hh + 1.35,
                z: cz,
                sx: hw * 0.55,
                sy: 0.18,
                sz: hd * 0.55,
                tint: 0x92400e,
              },
              {
                x: cx - hw * 0.4,
                y: 0.22 + hh + 0.82,
                z: cz + hd * 0.25,
                sx: 0.28,
                sy: 1.0,
                sz: 0.28,
                tint: 0x334155,
              },
              {
                x: cx + hw * 0.1,
                y: 0.22 + hh + 0.82,
                z: cz + hd * 0.25,
                sx: 0.28,
                sy: 1.0,
                sz: 0.28,
                tint: 0x334155,
              },
              // Panoramic modern cyan glass panels + warm cedar accent stripe
              {
                x: cx - 3.0,
                y: 0.22 + 4.8,
                z: cz + hd / 2 + 0.12,
                sx: 4.8,
                sy: 2.1,
                sz: 0.22,
                tint: 0x38bdf8,
              },
              {
                x: cx + 3.2,
                y: 0.22 + 4.8,
                z: cz + hd / 2 + 0.12,
                sx: 3.2,
                sy: 2.1,
                sz: 0.22,
                tint: 0x38bdf8,
              },
              {
                x: cx,
                y: 0.22 + 3.35,
                z: cz + hd / 2 + 0.14,
                sx: hw + 0.3,
                sy: 0.36,
                sz: 0.28,
                tint: 0x78350f,
              },
            );
          } else if (style === 'colonial') {
            // 2-Story Colonial with projecting front wing, second roof, stone base, upper balcony & 4 shuttered windows
            ch.houseRoofs.push({
              x: cx,
              y: 0.22 + hh + 1.5,
              z: cz,
              sx: hw * 0.86,
              sy: 3.0,
              sz: hd * 0.86,
              tint: roofTint,
            });
            // Projecting left front bay + its own gable roof
            ch.houseWalls.push({
              x: cx - 3.4,
              y: 0.22 + 2.9,
              z: cz + hd / 2 + 0.9,
              sx: 4.8,
              sy: 5.8,
              sz: 1.8,
              tint: wallTint,
            });
            ch.houseRoofs.push({
              x: cx - 3.4,
              y: 0.22 + 5.8 + 1.0,
              z: cz + hd / 2 + 0.9,
              sx: 4.4,
              sy: 2.0,
              sz: 2.2,
              tint: roofTint,
            });
            // Upper front balcony over entrance + white railing
            ch.houseDetails.push(
              {
                x: cx + 2.4,
                y: 0.22 + 3.2,
                z: cz + hd / 2 + 1.0,
                sx: 4.8,
                sy: 0.25,
                sz: 2.0,
                tint: 0xf8fafc,
              },
              {
                x: cx + 2.4,
                y: 0.22 + 3.8,
                z: cz + hd / 2 + 1.9,
                sx: 4.8,
                sy: 0.8,
                sz: 0.18,
                tint: 0xf1f5f9,
              },
              // Upper windows with dark shutters
              {
                x: cx - 3.4,
                y: 0.22 + 4.4,
                z: cz + hd / 2 + 1.85,
                sx: 1.8,
                sy: 1.5,
                sz: 0.16,
                tint: 0x38bdf8,
              },
              {
                x: cx + 2.4,
                y: 0.22 + 4.5,
                z: cz + hd / 2 + 0.1,
                sx: 1.8,
                sy: 1.5,
                sz: 0.16,
                tint: 0x38bdf8,
              },
              // Chimney
              {
                x: cx + hw * 0.3,
                y: 0.22 + hh + 1.9,
                z: cz - hd * 0.2,
                sx: 1.15,
                sy: 2.6,
                sz: 1.15,
                tint: 0x7f1d1d,
              },
            );
          } else if (style === 'victorian') {
            // Victorian home with tall 7.6m corner spire turret + wrap-around cornice
            ch.houseRoofs.push({
              x: cx,
              y: 0.22 + hh + 1.4,
              z: cz,
              sx: hw * 0.84,
              sy: 2.8,
              sz: hd * 0.84,
              tint: roofTint,
            });
            // Corner turret tower
            ch.houseWalls.push({
              x: cx - hw / 2 + 1.4,
              y: 0.22 + 3.6,
              z: cz + hd / 2 - 1.2,
              sx: 4.2,
              sy: 7.2,
              sz: 4.2,
              tint: wallTint,
            });
            ch.houseRoofs.push({
              x: cx - hw / 2 + 1.4,
              y: 0.22 + 7.2 + 1.65,
              z: cz + hd / 2 - 1.2,
              sx: 4.0,
              sy: 3.3,
              sz: 4.0,
              tint: roofTint,
            });
            ch.houseDetails.push(
              {
                x: cx - hw / 2 + 1.4,
                y: 0.22 + 5.6,
                z: cz + hd / 2 + 0.96,
                sx: 1.4,
                sy: 1.5,
                sz: 0.18,
                tint: 0xfef08a,
              },
              {
                x: cx + 2.2,
                y: 0.22 + 2.8,
                z: cz + hd / 2 + 0.1,
                sx: 1.8,
                sy: 1.4,
                sz: 0.16,
                tint: 0xfef08a,
              },
              {
                x: cx + hw * 0.28,
                y: 0.22 + hh + 1.7,
                z: cz - hd * 0.22,
                sx: 0.95,
                sy: 2.2,
                sz: 0.95,
                tint: 0x64748b,
              },
            );
          } else if (style === 'brick_dormer') {
            // Steep slate cottage with 2 attic dormer windows jutting out of front roof slope
            ch.houseRoofs.push({
              x: cx,
              y: 0.22 + hh + 1.65,
              z: cz,
              sx: hw * 0.88,
              sy: 3.3,
              sz: hd * 0.88,
              tint: roofTint,
            });
            for (const dx of [-2.4, 2.4]) {
              ch.houseWalls.push({
                x: cx + dx,
                y: 0.22 + hh + 0.85,
                z: cz + hd * 0.24,
                sx: 1.8,
                sy: 1.5,
                sz: 1.9,
                tint: wallTint,
              });
              ch.houseRoofs.push({
                x: cx + dx,
                y: 0.22 + hh + 1.9,
                z: cz + hd * 0.24,
                sx: 1.7,
                sy: 0.95,
                sz: 1.8,
                tint: roofTint,
              });
              ch.houseDetails.push({
                x: cx + dx,
                y: 0.22 + hh + 0.85,
                z: cz + hd * 0.24 + 0.98,
                sx: 1.0,
                sy: 0.95,
                sz: 0.14,
                tint: 0xfef08a,
              });
            }
            ch.houseDetails.push({
              x: cx - hw * 0.26,
              y: 0.22 + hh + 1.9,
              z: cz - hd * 0.18,
              sx: 1.1,
              sy: 2.4,
              sz: 1.1,
              tint: 0x7f1d1d,
            });
          } else if (style === 'bungalow') {
            // Wide low-slung coastal bungalow with full wrap-around front wooden deck + palm trees
            ch.houseRoofs.push({
              x: cx,
              y: 0.22 + hh + 1.15,
              z: cz,
              sx: hw * 0.92,
              sy: 2.3,
              sz: hd * 0.92,
              tint: roofTint,
            });
            // Coastal timber front deck (top at 0.245 so entry door & doormat sit cleanly above it)
            ch.houseDetails.push(
              {
                x: cx,
                y: 0.215,
                z: cz + hd / 2 + 1.5,
                sx: hw + 1.2,
                sy: 0.06,
                sz: 3.0,
                tint: 0x92400e,
              },
              {
                x: cx - 4.4,
                y: 0.56,
                z: cz + hd / 2 + 2.85,
                sx: 5.2,
                sy: 0.65,
                sz: 0.2,
                tint: 0xf8fafc,
              },
              {
                x: cx + 4.4,
                y: 0.56,
                z: cz + hd / 2 + 2.85,
                sx: 5.2,
                sy: 0.65,
                sz: 0.2,
                tint: 0xf8fafc,
              },
              // Coastal deck overhang posts
              {
                x: cx - hw / 2 + 0.6,
                y: 1.96,
                z: cz + hd / 2 + 2.75,
                sx: 0.26,
                sy: 3.4,
                sz: 0.26,
                tint: 0xf8fafc,
              },
              {
                x: cx + hw / 2 - 0.6,
                y: 1.96,
                z: cz + hd / 2 + 2.75,
                sx: 0.26,
                sy: 3.4,
                sz: 0.26,
                tint: 0xf8fafc,
              },
            );
            ch.awnings.push({
              x: cx,
              y: 3.7,
              z: cz + hd / 2 + 1.5,
              sx: hw + 1.2,
              sy: 0.24,
              sz: 3.0,
              tint: roofTint,
            });
            ch.palmPositions.push({ x: cx - hw / 2 - 2.4, z: cz + 2.5, scale: 0.85 });
          } else {
            // Classic starter cottage ('cottage') with porch columns, shuttered windows, chimney & white picket fence
            ch.houseRoofs.push({
              x: cx,
              y: 0.22 + hh + 1.25,
              z: cz,
              sx: hw * 0.84,
              sy: 2.5,
              sz: hd * 0.84,
              tint: roofTint,
            });
            ch.houseDetails.push(
              {
                x: cx - hw * 0.26,
                y: 0.22 + hh + 1.75,
                z: cz - hd * 0.2,
                sx: 1.0,
                sy: 2.1,
                sz: 1.0,
                tint: 0x7f1d1d,
              },
              // Porch columns + shuttered windows
              {
                x: cx - 1.9,
                y: 1.55,
                z: cz + hd / 2 + 1.55,
                sx: 0.24,
                sy: 2.4,
                sz: 0.24,
                tint: 0xf8fafc,
              },
              {
                x: cx + 1.9,
                y: 1.55,
                z: cz + hd / 2 + 1.55,
                sx: 0.24,
                sy: 2.4,
                sz: 0.24,
                tint: 0xf8fafc,
              },
              {
                x: cx - 3.3,
                y: 1.95,
                z: cz + hd / 2 + 0.08,
                sx: 1.5,
                sy: 1.25,
                sz: 0.14,
                tint: 0xfef08a,
              },
              {
                x: cx + 3.3,
                y: 1.95,
                z: cz + hd / 2 + 0.08,
                sx: 1.5,
                sy: 1.25,
                sz: 0.14,
                tint: 0xfef08a,
              },
            );
          }

          // Attached garage / carport + paved driveway
          const gx = cx + hw / 2 + gw / 2 - 0.1;
          const gz = cz + 0.5;
          if (style === 'bungalow') {
            // Open coastal pergola carport instead of boxy enclosed garage
            ch.houseDetails.push(
              {
                x: gx,
                y: 0.22 + gh + 0.16,
                z: gz,
                sx: gw + 0.5,
                sy: 0.26,
                sz: gd + 0.5,
                tint: 0x92400e,
              },
              {
                x: gx + gw / 2 - 0.25,
                y: 0.22 + gh / 2,
                z: gz + gd / 2 - 0.25,
                sx: 0.32,
                sy: gh,
                sz: 0.32,
                tint: 0x78350f,
              },
              {
                x: gx + gw / 2 - 0.25,
                y: 0.22 + gh / 2,
                z: gz - gd / 2 + 0.25,
                sx: 0.32,
                sy: gh,
                sz: 0.32,
                tint: 0x78350f,
              },
            );
          } else {
            ch.houseWalls.push({
              x: gx,
              y: 0.22 + gh / 2,
              z: gz,
              sx: gw,
              sy: gh,
              sz: gd,
              tint: wallTint,
            });
            ch.houseDetails.push({
              x: gx,
              y: 0.22 + gh + 0.18,
              z: gz,
              sx: gw + 0.4,
              sy: 0.36,
              sz: gd + 0.4,
              tint: roofTint,
            });
            ch.garageDoors.push({
              x: gx,
              y: 0.22 + 1.28,
              z: gz + gd / 2 + 0.08,
              sx: gw * 0.72,
              sy: 2.45,
              sz: 0.16,
              tint: 0xe2e8f0,
            });
          }

          ch.driveways.push({
            x: gx,
            y: 0.225,
            z: gz + gd / 2 + 5.2,
            sx: gw + 0.6,
            sy: 0.05,
            sz: 10.4,
            tint: 0x475569,
          });

          // Porch step & canopy (except bungalow which already has full wrap deck)
          if (style !== 'bungalow') {
            ch.houseDetails.push({
              x: cx,
              y: 0.215,
              z: cz + hd / 2 + 0.9,
              sx: 4.4,
              sy: 0.06,
              sz: 1.8,
              tint: 0xcbd5e1,
            });
            ch.awnings.push({
              x: cx,
              y: 2.75,
              z: cz + hd / 2 + 0.9,
              sx: 4.8,
              sy: 0.22,
              sz: 1.75,
              tint: roofTint,
            });
          }

          // White picket fence along front yard (leaving driveway & walk path open)
          ch.houseDetails.push(
            {
              x: cx - hw * 0.62,
              y: 0.56,
              z: cz + hd / 2 + 7.2,
              sx: 6.4,
              sy: 0.7,
              sz: 0.22,
              tint: 0xf8fafc,
            },
            {
              x: cx + 2.2,
              y: 0.56,
              z: cz + hd / 2 + 7.2,
              sx: 2.6,
              sy: 0.7,
              sz: 0.22,
              tint: 0xf8fafc,
            },
          );

          if (catalogHouse) {
            const isOwned = catalogHouse.id === currentActiveHomeId;
            ch.signPlacements.push({
              x: cx,
              y: style === 'colonial' || style === 'modern' ? 3.85 : 3.55,
              z: cz + hd / 2 + 0.28,
              rotY: 0,
              texIdx: isOwned ? 20 : 21,
              small: true,
              houseId: catalogHouse.id,
            });
            ch.doorPlacements.push({
              x: cx,
              z: cz + hd / 2 + 0.14,
              accent: isOwned ? 0x22c55e : 0xf59e0b,
              isSmallHouse: true,
              houseId: catalogHouse.id,
            });
          } else {
            ch.houseDetails.push({
              x: cx,
              y: 1.32,
              z: cz + hd / 2 + 0.08,
              sx: 1.4,
              sy: 2.2,
              sz: 0.16,
              tint: 0x78350f,
            });
          }

          ch.treePositions.push({
            x: cx - hw * 0.5 - 3.0,
            z: cz + 2.8,
            scale: 0.65 + rand() * 0.22,
            tint: style === 'victorian' ? 0x22c55e : 0x16a34a,
            pine: style === 'brick_dormer',
          });
          ch.flowerPositions.push({
            x: cx - 3.8,
            z: cz + hd / 2 + 2.4,
            tint: slotIdx % 2 === 0 ? 0xf43f5e : 0xfacc15,
          });
          ch.mailboxPositions.push({
            x: cx - 2.6,
            z: cz + hd / 2 + 6.4,
          });

          colliders.push({
            minX: cx - hw / 2,
            maxX: cx + hw / 2,
            minZ: cz - hd / 2,
            maxZ: cz + hd / 2,
          });
          if (style !== 'bungalow') {
            colliders.push({
              minX: gx - gw / 2,
              maxX: gx + gw / 2,
              minZ: gz - gd / 2,
              maxZ: gz + gd / 2,
            });
          }
        });

        // Kids' Playground & Neighborhood Mini-Park in the South-East pocket inside the U-street!
        if (isUVillageBlock) {
          const pgX = bx + 18;
          const pgZ = bz + 24;
          ch.playgrounds.push({ cx: pgX, cz: pgZ });
          ch.benchPositions.push(
            { x: pgX - 9.8, z: pgZ - 3.5, rotY: Math.PI / 2 },
            { x: pgX + 9.8, z: pgZ + 3.5, rotY: -Math.PI / 2 },
          );
          ch.treePositions.push(
            { x: pgX - 11.2, z: pgZ - 11.2, scale: 0.78, tint: 0x22c55e },
            { x: pgX + 11.5, z: pgZ - 10.8, scale: 0.72, tint: 0x16a34a },
          );
          ch.flowerPositions.push(
            { x: pgX - 9.5, z: pgZ + 9.5, tint: 0xf43f5e },
            { x: pgX + 9.5, z: pgZ - 9.5, tint: 0xfacc15 },
          );
          ch.trashCanPositions.push({ x: pgX - 10.5, z: pgZ + 6.5 });

          // Colliders for swing set, slide tower, and sandbox
          colliders.push(
            { minX: pgX - 5.6, maxX: pgX - 1.2, minZ: pgZ - 4.4, maxZ: pgZ - 1.6 },
            { minX: pgX + 1.4, maxX: pgX + 5.6, minZ: pgZ - 4.6, maxZ: pgZ + 1.2 },
            { minX: pgX + 1.0, maxX: pgX + 5.2, minZ: pgZ + 1.8, maxZ: pgZ + 5.4 },
          );
        }

        ch.lampPositions.push({ x: bx - 48, z: bz - 48 });
        ch.lampPositions.push({ x: bx + 48, z: bz + 48 });
        continue;
      }

      // Inner City NYC Blocks
      let blockSignCount = 0;
      for (let subIdx = 0; subIdx < subOffsets.length; subIdx++) {
        const [ox, oz] = subOffsets[subIdx];
        const cx = bx + ox;
        const cz = bz + oz;
        const w = isTimesSquare ? 31 + rand() * 3 : 33 + rand() * 7;
        const d = isTimesSquare ? 31 + rand() * 3 : 33 + rand() * 7;

        const isOuterSkyline = ix === -1 || ix === 9 || iz === -1;
        const distCenter = Math.hypot(cx, cz);
        const isCommercialCore = isTimesSquare || distCenter < 220 || bz >= 200 || isOuterSkyline;
        const isBrownstoneAve = (ix === 2 || ix === 6) && iz >= 1 && iz <= 6;

        const roleRoll = rand();
        let buildingCategory: 'shop' | 'apartment' | 'brownstone' | 'commercial';
        if (!isCommercialCore && roleRoll < 0.28) {
          buildingCategory = 'shop';
        } else if (isBrownstoneAve && roleRoll < 0.72) {
          buildingCategory = 'brownstone';
        } else if (!isCommercialCore && roleRoll < 0.76) {
          buildingCategory = 'apartment';
        } else if (isCommercialCore && roleRoll < 0.14) {
          buildingCategory = 'shop';
        } else {
          buildingCategory = 'commercial';
        }

        const h =
          buildingCategory === 'shop'
            ? 9 + rand() * 5
            : buildingCategory === 'brownstone'
              ? 14 + rand() * 6
              : buildingCategory === 'apartment'
                ? 24 + rand() * 18
                : isCommercialCore
                  ? 54 + rand() * 58
                  : 36 + rand() * 32;

        const tintPalette = [0xffffff, 0xe2e8f0, 0xdbeafe, 0xfef3c7, 0xe0e7ff];
        const tint = tintPalette[Math.floor(rand() * tintPalette.length)];
        const entry: TransformEntry = {
          x: cx,
          y: h / 2,
          z: cz,
          sx: w,
          sy: h,
          sz: d,
          tint,
        };

        if (buildingCategory === 'shop') {
          ch.shopBuildings.push(entry);
          ch.roofDetails.push({
            x: cx - 5,
            y: h + 1.2,
            z: cz,
            sx: 7,
            sy: 2.2,
            sz: 5,
            tint: 0x94a3b8,
          });
        } else if (buildingCategory === 'brownstone') {
          ch.brownstoneBuildings.push({
            ...entry,
            tint: rand() > 0.5 ? 0xffffff : 0xfde8d7,
          });
          ch.waterTowerPositions.push({ x: cx - 6, y: h + 2.2, z: cz + 4 });
          ch.houseDetails.push({
            x: cx,
            y: 0.9,
            z: oz > 0 ? cz + d / 2 + 1.3 : cz - d / 2 - 1.3,
            sx: 6.4,
            sy: 1.8,
            sz: 2.6,
            tint: 0x7c3f2c,
          });
        } else if (buildingCategory === 'apartment') {
          ch.apartmentBuildings.push({
            ...entry,
            tint: rand() > 0.5 ? 0xf5ebe0 : 0xfed7aa,
          });
          if (rand() > 0.35) {
            ch.waterTowerPositions.push({ x: cx + 6, y: h + 2.4, z: cz - 6 });
          }
          ch.houseDetails.push({
            x: cx,
            y: 0.7,
            z: oz > 0 ? cz + d / 2 + 1.0 : cz - d / 2 - 1.0,
            sx: 8,
            sy: 1.4,
            sz: 2.2,
            tint: 0x78716c,
          });
        } else {
          const styleRoll = rand();
          if (styleRoll < 0.28) {
            ch.artDecoBuildings.push(entry);
            ch.roofDetails.push({
              x: cx,
              y: h + 5.5,
              z: cz,
              sx: w * 0.62,
              sy: 11,
              sz: d * 0.62,
              tint: 0xd6d3d1,
            });
          } else if (styleRoll < 0.62) {
            ch.modernBuildings.push(entry);
          } else if (styleRoll < 0.85) {
            ch.glassBuildings.push(entry);
          } else {
            ch.warmBuildings.push(entry);
          }
          if (rand() > 0.4) {
            ch.roofDetails.push({
              x: cx + (rand() - 0.5) * 6,
              y: h + 2.4,
              z: cz + (rand() - 0.5) * 6,
              sx: w * 0.44,
              sy: 4.8,
              sz: d * 0.44,
              tint: 0x64748b,
            });
          }

          // Iconic Illuminated Pointed Art Deco Spires on tall Midtown / Uptown / Outer skyline towers!
          if (h >= 60 && rand() > 0.42) {
            ch.litSpirePositions.push({
              x: cx,
              y: h,
              z: cz,
              sx: Math.min(w, d) * 0.48,
              h: 16 + rand() * 24,
              warm: rand() > 0.32,
            });
          }

          // SLEEK FLUSH NYC SKYSCRAPER OUTDOORS & VARIED TIMES SQUARE LED WALLS
          const faceSouth = oz > 0;
          const faceZ = faceSouth ? cz + d / 2 + 0.14 : cz - d / 2 - 0.14;
          const rotY = faceSouth ? 0 : Math.PI;
          const sideEast = ox > 0;
          const sideX = sideEast ? cx + w / 2 + 0.14 : cx - w / 2 - 0.14;
          const sideRotY = sideEast ? Math.PI / 2 : -Math.PI / 2;

          if (isTimesSquare) {
            // Each of the 4 Times Square towers gets a unique billboard index & varied framing!
            const baseAds = [
              [0, 5, 2],   // NW: Times Sq LED, I Love NY, Broadway
              [1, 11, 10], // NE: Mc'Junior's, SoHo Moda, NY Chronicle
              [3, 7, 13],  // SW: Viper GT, Radio 104.5, Empire 360
              [15, 8, 9],  // SE: NY Yanks, Pizza $5, Liberty 900
            ];
            const set = baseAds[subIdx % 4];
            ch.wallAdPlacements.push({
              x: cx,
              y: subIdx % 2 === 0 ? 12.5 : 14.5,
              z: faceZ,
              rotY,
              sx: w * (subIdx % 2 === 0 ? 0.88 : 0.78),
              sy: subIdx % 2 === 0 ? 11.2 : 12.8,
              texIdx: set[0],
            });
            ch.wallAdPlacements.push({
              x: cx,
              y: subIdx % 2 === 0 ? 28.5 : 32.5,
              z: faceZ,
              rotY,
              sx: w * (subIdx % 2 === 0 ? 0.72 : 0.84),
              sy: subIdx % 2 === 0 ? 13.8 : 11.6,
              texIdx: set[1],
            });
            ch.wallAdPlacements.push({
              x: sideX,
              y: 21 + (subIdx % 2) * 5,
              z: cz,
              rotY: sideRotY,
              sx: d * 0.82,
              sy: 13.5,
              texIdx: set[2],
            });
          } else if (h >= 42 && rand() > 0.52) {
            // Curated avenue skyscraper billboards on select tall towers
            const tallVertical = h > 64 && rand() > 0.5;
            ch.wallAdPlacements.push({
              x: cx,
              y: tallVertical ? Math.min(h * 0.45, 28) : 18 + rand() * 6,
              z: faceZ,
              rotY,
              sx: tallVertical ? w * 0.58 : w * 0.78,
              sy: tallVertical ? 22 : w * 0.4,
              texIdx: Math.floor(rand() * textures.billboards.length),
            });
          }
        }

        if (buildingCategory === 'shop' || rand() > 0.45) {
          const awningColors = [0xdc2626, 0x059669, 0x2563eb, 0xd97706, 0x7c3aed];
          const faceSouth = oz > 0;
          const signZ = faceSouth ? cz + d / 2 + 0.3 : cz - d / 2 - 0.3;
          const rotY = faceSouth ? 0 : Math.PI;

          ch.awnings.push({
            x: cx,
            y: 3.4,
            z: faceSouth ? cz + d / 2 + 1.2 : cz - d / 2 - 1.2,
            sx: w * 0.58,
            sy: 0.42,
            sz: 2.5,
            tint: awningColors[Math.floor(rand() * awningColors.length)],
          });

          if (blockSignCount < 2 && (buildingCategory === 'shop' || rand() > 0.45)) {
            blockSignCount++;
            ch.signPlacements.push({
              x: cx,
              y: 5.2,
              z: signZ,
              rotY,
              texIdx: Math.floor(rand() * 5),
            });
          }
        }

        colliders.push({
          minX: cx - w / 2,
          maxX: cx + w / 2,
          minZ: cz - d / 2,
          maxZ: cz + d / 2,
        });
      }

      // Fill inner-city block center plaza strips & leafy Manhattan avenue sidewalk trees!
      // (Skip center lawn/tree in Times Square so the glowing red TKTS plaza stays wide open!)
      if (!isTimesSquare) {
        ch.houseLawns.push({
          x: bx,
          y: 0.145,
          z: bz,
          sx: 12,
          sy: 0.15,
          sz: 12,
          tint: 0x1e603a,
        });
        ch.treePositions.push({
          x: bx,
          z: bz,
          scale: 0.86 + rand() * 0.28,
          tint: (ix + iz) % 2 === 0 ? 0x2d6a4f : 0x527948,
          style: (ix + iz) % 3 === 0 ? 'maple' : 'elm',
        });
        ch.flowerPositions.push({
          x: bx - 3.6,
          z: bz + 3.6,
          tint: (ix * 3 + iz) % 2 === 0 ? 0xf43f5e : 0xfacc15,
        });
        ch.benchPositions.push({ x: bx + 7.2, z: bz, rotY: -Math.PI / 2 });
        ch.benchPositions.push({ x: bx - 7.2, z: bz, rotY: Math.PI / 2 });
        if ((ix + iz) % 3 === 0) {
          ch.miniFairs.push({
            x: bx,
            z: bz + 26,
            tint: [0xef4444, 0xfacc15, 0x3b82f6, 0x10b981][(ix + iz) % 4],
          });
        }
      }

      // Iconic Cover-Photo NYC Avenue Sidewalk Trees with dark cast-iron soil grates!
      const aveTints = [0x4a703f, 0x6b8e23, 0x9b7e34, 0x2d6a4f, 0xb58932, 0x3d6b4a];
      const aveEdgeSpots: [number, number][] = [
        [bx - 47.4, bz - 16],
        [bx - 47.4, bz + 16],
        [bx + 47.4, bz - 16],
        [bx + 47.4, bz + 16],
        [bx - 16, bz - 47.4],
        [bx + 16, bz - 47.4],
        [bx - 16, bz + 47.4],
        [bx + 16, bz + 47.4],
      ];
      for (let ai = 0; ai < aveEdgeSpots.length; ai++) {
        const [ax, az] = aveEdgeSpots[ai];
        // Leave clear sightlines around Brooklyn Bridge ramp, POIs, and Times Square front corner
        if (Math.abs(az - 64) < 16 && ax > 520) continue;
        if (isTimesSquare && ai % 2 === 1) continue;
        ch.treePositions.push({
          x: ax,
          z: az,
          scale: 0.78 + rand() * 0.24,
          tint: aveTints[(ix + iz + ai) % aveTints.length],
          style: ai % 3 === 0 ? 'ornamental' : 'elm',
          hasPit: true,
        });
      }

      ch.lampPositions.push({ x: bx - 48, z: bz - 48 });
      ch.lampPositions.push({ x: bx + 48, z: bz + 48 });
      ch.lampPositions.push({ x: bx + 48, z: bz - 48 });
      ch.lampPositions.push({ x: bx - 48, z: bz + 48 });
      if ((ix + iz) % 2 === 0) {
        ch.hydrantPositions.push({ x: bx + 48, z: bz - 44 });
      }
    }
  }

  // ==================== 4. LAZY PER-CHUNK MESH BUILDER ====================
  const buildInstancedBoxes = (
    targetGroup: THREE.Group,
    entries: TransformEntry[],
    material: THREE.Material,
    castShadow: boolean,
  ) => {
    if (entries.length === 0) return;
    const inst = new THREE.InstancedMesh(sharedUnitBoxGeo, material, entries.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      dummy.position.set(e.x, e.y, e.z);
      dummy.scale.set(e.sx, e.sy, e.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      c.setHex(e.tint);
      inst.setColorAt(i, c);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    targetGroup.add(inst);
  };

  const buildChunk = (ch: ChunkBlueprint) => {
    if (ch.built) return;
    ch.built = true;
    const cg = new THREE.Group();
    ch.group = cg;

    // Instanced structural layers
    buildInstancedBoxes(cg, ch.sidewalkSlabs, matSidewalk, false);
    buildInstancedBoxes(cg, ch.glassBuildings, matGlass, tier !== 'low');
    buildInstancedBoxes(cg, ch.warmBuildings, matWarm, tier !== 'low');
    buildInstancedBoxes(cg, ch.brickBuildings, matBrick, tier !== 'low');
    buildInstancedBoxes(cg, ch.brownstoneBuildings, matBrownstone, tier !== 'low');
    buildInstancedBoxes(cg, ch.apartmentBuildings, matApartment, tier !== 'low');
    buildInstancedBoxes(cg, ch.shopBuildings, matShop, tier !== 'low');
    buildInstancedBoxes(cg, ch.artDecoBuildings, matArtDeco, tier !== 'low');
    buildInstancedBoxes(cg, ch.modernBuildings, matModern, tier !== 'low');
    if (ch.houseLawns.length > 0) {
      buildInstancedBoxes(
        cg,
        ch.houseLawns.map((e) => ({ ...e, tint: 0xffffff })),
        matLawn,
        false,
      );
    }
    buildInstancedBoxes(cg, ch.driveways, matDriveway, false);
    buildInstancedBoxes(cg, ch.houseWalls, matHouseWall, tier !== 'low');
    buildInstancedBoxes(cg, ch.garageDoors, matGarageDoor, false);
    buildInstancedBoxes(cg, ch.houseDetails, matWhiteStd, false);
    buildInstancedBoxes(cg, ch.roofDetails, matRoofDetail, tier === 'high');
    buildInstancedBoxes(cg, ch.awnings, matWhiteStd, tier !== 'low');

    // Pitched House Roofs
    if (ch.houseRoofs.length > 0) {
      const inst = new THREE.InstancedMesh(sharedRoofConeGeo, matWhiteStd, ch.houseRoofs.length);
      inst.castShadow = false;
      inst.receiveShadow = false;
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      ch.houseRoofs.forEach((r, idx) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        c.setHex(r.tint);
        inst.setColorAt(idx, c);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      cg.add(inst);
    }

    // Physical Open Doors (using shared geometries)
    for (const dp of ch.doorPlacements) {
      const dGroup = new THREE.Group();
      const isOwnedHouse = dp.houseId ? dp.houseId === currentActiveHomeId : false;
      const matColor = dp.houseId ? (isOwnedHouse ? 0x22c55e : 0xf59e0b) : dp.accent;
      const doormatMat = new THREE.MeshBasicMaterial({ color: matColor });
      disposables.push(doormatMat);

      if (dp.isGarage) {
        const frameTop = new THREE.Mesh(gFrameTopGeo, doorFrameMat);
        frameTop.position.set(0, 4.7, 0);
        const postL = new THREE.Mesh(gPostGeo, doorFrameMat);
        postL.position.set(-4.6, 2.4, 0);
        const postR = new THREE.Mesh(gPostGeo, doorFrameMat);
        postR.position.set(4.6, 2.4, 0);
        const openBay = new THREE.Mesh(gBayGeo, openPortalMat);
        openBay.position.set(0, 2.25, 0.14);
        const rolledShutter = new THREE.Mesh(gShutterGeo, shutterMat);
        rolledShutter.position.set(0, 4.05, 0.18);
        const safetyMat = new THREE.Mesh(gMatGeo, doormatMat);
        safetyMat.position.set(0, 0.24, 1.5);
        dGroup.add(frameTop, postL, postR, openBay, rolledShutter, safetyMat);
      } else if (dp.isSmallHouse) {
        const frameTop = new THREE.Mesh(shFrameTopGeo, doorFrameMat);
        frameTop.position.set(0, 2.35, 0);
        const postL = new THREE.Mesh(shPostGeo, doorFrameMat);
        postL.position.set(-1.15, 1.18, 0);
        const postR = new THREE.Mesh(shPostGeo, doorFrameMat);
        postR.position.set(1.15, 1.18, 0);
        const openInterior = new THREE.Mesh(shOpenGeo, openPortalMat);
        openInterior.position.set(0, 1.15, 0.08);
        const woodDoorLeaf = new THREE.Mesh(shLeafGeo, woodDoorMat);
        woodDoorLeaf.position.set(-1.1, 1.1, 0.55);
        woodDoorLeaf.rotation.y = Math.PI * 0.38;
        const doormat = new THREE.Mesh(shMatGeo, doormatMat);
        doormat.position.set(0, 0.25, 0.75);
        if (dp.houseId) houseDoormats.set(dp.houseId, doormat);
        dGroup.add(frameTop, postL, postR, openInterior, woodDoorLeaf, doormat);
      } else {
        const frameTop = new THREE.Mesh(dFrameTopGeo, doorFrameMat);
        frameTop.position.set(0, 3.6, 0);
        const postL = new THREE.Mesh(dPostGeo, doorFrameMat);
        postL.position.set(-2.25, 1.8, 0);
        const postR = new THREE.Mesh(dPostGeo, doorFrameMat);
        postR.position.set(2.25, 1.8, 0);
        const openInterior = new THREE.Mesh(dOpenGeo, openPortalMat);
        openInterior.position.set(0, 1.75, 0.12);
        const leafL = new THREE.Mesh(dLeafGeo, doorGlassMat);
        leafL.position.set(-2.15, 1.65, 0.95);
        leafL.rotation.y = Math.PI * 0.38;
        const leafR = new THREE.Mesh(dLeafGeo, doorGlassMat);
        leafR.position.set(2.15, 1.65, 0.95);
        leafR.rotation.y = -Math.PI * 0.38;
        const handleL = new THREE.Mesh(dHandleGeo, handleMat);
        handleL.position.set(-1.7, 1.45, 1.55);
        const doormat = new THREE.Mesh(dMatGeo, doormatMat);
        doormat.position.set(0, 0.24, 1.2);
        dGroup.add(frameTop, postL, postR, openInterior, leafL, leafR, handleL, doormat);
      }
      dGroup.position.set(dp.x, 0, dp.z);
      cg.add(dGroup);
    }

    // Storefront & House signs (dynamic SUA CASA vs CASA À VENDA!)
    for (const sp of ch.signPlacements) {
      const idx = sp.houseId
        ? sp.houseId === currentActiveHomeId
          ? 20
          : 21
        : sp.texIdx % signMaterials.length;
      const mesh = new THREE.Mesh(
        sp.small ? sharedSmallSignGeo : sharedSignGeo,
        signMaterials[idx],
      );
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.rotation.y = sp.rotY;
      cg.add(mesh);
      if (sp.houseId) {
        houseSignMeshes.set(sp.houseId, mesh);
      }
    }

    // Skyscraper Wall Outdoors (single mesh per screen; illuminated borders baked in billboard texture)
    for (const wa of ch.wallAdPlacements) {
      const mesh = new THREE.Mesh(
        sharedWallAdGeo,
        billboardMaterials[wa.texIdx % billboardMaterials.length],
      );
      mesh.scale.set(wa.sx, wa.sy, 1);
      mesh.position.set(wa.x, wa.y, wa.z);
      mesh.rotation.y = wa.rotY;
      cg.add(mesh);
    }

    // Standalone Steel-Framed Plaza & Beach Highway Outdoors
    for (const [x, y, z, rotY, texIdx, isGiant] of ch.outdoorPlacements) {
      const og = new THREE.Group();
      const back = new THREE.Mesh(isGiant ? giantBoardBackGeo : boardBackGeo, matSteelDark);
      const front = new THREE.Mesh(
        isGiant ? giantBoardGeo : boardGeo,
        billboardMaterials[texIdx % billboardMaterials.length],
      );
      front.position.z = isGiant ? 0.14 : 0.11;
      const postL = new THREE.Mesh(boardPillarGeo, matSteelDark);
      postL.position.set(isGiant ? -11 : -7, -y / 2 - 2.2, 0);
      const postR = new THREE.Mesh(boardPillarGeo, matSteelDark);
      postR.position.set(isGiant ? 11 : 7, -y / 2 - 2.2, 0);
      og.add(back, front, postL, postR);
      og.position.set(x, y, z);
      og.rotation.y = rotY;
      cg.add(og);
    }

    // Parking lots (shared geometries)
    for (const lot of ch.parkingLots) {
      const baseY = lot.cz >= 490 ? 0.08 : 0.21;
      const pad = new THREE.Mesh(sharedUnitBoxGeo, matLotAsphalt);
      pad.scale.set(lot.w, 0.04, lot.d);
      pad.position.set(lot.cx, baseY, lot.cz);
      cg.add(pad);
      for (let b = 0; b <= lot.bays; b++) {
        const lx = lot.cx - (lot.bays * 8) / 2 + b * 8;
        const line = new THREE.Mesh(lotLineGeo, stripeMat);
        line.position.set(lx, baseY + 0.025, lot.cz);
        cg.add(line);
        if (b < lot.bays) {
          const stop = new THREE.Mesh(lotStopGeo, matYellowStop);
          stop.position.set(lx + 4, baseY + 0.09, lot.cz - lot.facing * 3.4);
          cg.add(stop);
        }
      }
      const pPost = new THREE.Mesh(lotPostGeo, doorFrameMat);
      pPost.position.set(lot.cx - lot.w / 2 + 2.5, baseY + 1.6, lot.cz + 6);
      const pBoard = new THREE.Mesh(pSignGeo, pSignMat);
      pBoard.position.set(lot.cx - lot.w / 2 + 2.5, baseY + 3.4, lot.cz + 6);
      cg.add(pPost, pBoard);
    }

    // Water Towers with classic NYC dark-steel stilt legs anchored to roofs
    if (ch.waterTowerPositions.length > 0) {
      const tanks = new THREE.InstancedMesh(wtTankGeo, matWaterTank, ch.waterTowerPositions.length);
      const roofs = new THREE.InstancedMesh(wtRoofGeo, matWaterTank, ch.waterTowerPositions.length);
      const legs = new THREE.InstancedMesh(wtLegGeo, matSteelDark, ch.waterTowerPositions.length * 4);
      tanks.castShadow = false;
      tanks.receiveShadow = false;
      roofs.castShadow = false;
      legs.castShadow = false;
      const dummy = new THREE.Object3D();
      const legOffsets: [number, number][] = [
        [-1.15, -1.15],
        [1.15, -1.15],
        [-1.15, 1.15],
        [1.15, 1.15],
      ];
      ch.waterTowerPositions.forEach((p, idx) => {
        dummy.position.set(p.x, p.y + 1.0, p.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tanks.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, p.y + 3.6, p.z);
        dummy.updateMatrix();
        roofs.setMatrixAt(idx, dummy.matrix);
        legOffsets.forEach(([lx, lz], li) => {
          dummy.position.set(p.x + lx, p.y - 1.2, p.z + lz);
          dummy.updateMatrix();
          legs.setMatrixAt(idx * 4 + li, dummy.matrix);
        });
      });
      tanks.instanceMatrix.needsUpdate = true;
      roofs.instanceMatrix.needsUpdate = true;
      legs.instanceMatrix.needsUpdate = true;
      tanks.computeBoundingSphere();
      roofs.computeBoundingSphere();
      legs.computeBoundingSphere();
      cg.add(legs, tanks, roofs);
    }

    // Illuminated Pointed Art Deco / Neo-Gothic Spires across the Manhattan skyline!
    if (ch.litSpirePositions.length > 0) {
      const n = ch.litSpirePositions.length;
      const spireMat = makeCityMat({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.72 });
      const glowWarmMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
      const glowCoolMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
      const tipRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      disposables.push(glowWarmMat, glowCoolMat, tipRedMat);

      const crowns = new THREE.InstancedMesh(spireCrownGeo, spireMat, n);
      const needles = new THREE.InstancedMesh(spireNeedleGeo, spireMat, n);
      const tips = new THREE.InstancedMesh(spireTipGeo, tipRedMat, n);
      const warmBands = ch.litSpirePositions.filter((s) => s.warm);
      const coolBands = ch.litSpirePositions.filter((s) => !s.warm);
      const dummy = new THREE.Object3D();

      ch.litSpirePositions.forEach((s, idx) => {
        const crownH = s.h * 0.56;
        dummy.position.set(s.x, s.y + crownH * 0.5, s.z);
        dummy.scale.set(s.sx, crownH, s.sx);
        dummy.updateMatrix();
        crowns.setMatrixAt(idx, dummy.matrix);

        const needleH = s.h * 0.68;
        dummy.position.set(s.x, s.y + crownH * 0.85 + needleH * 0.5, s.z);
        dummy.scale.set(1, needleH, 1);
        dummy.updateMatrix();
        needles.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(s.x, s.y + crownH * 0.85 + needleH + 0.4, s.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tips.setMatrixAt(idx, dummy.matrix);
      });
      crowns.instanceMatrix.needsUpdate = true;
      needles.instanceMatrix.needsUpdate = true;
      tips.instanceMatrix.needsUpdate = true;
      crowns.computeBoundingSphere();
      needles.computeBoundingSphere();
      tips.computeBoundingSphere();
      cg.add(crowns, needles, tips);

      const addBands = (list: typeof ch.litSpirePositions, mat: THREE.Material) => {
        if (list.length === 0) return;
        const bands = new THREE.InstancedMesh(spireBandGeo, mat, list.length * 2);
        list.forEach((s, idx) => {
          dummy.position.set(s.x, s.y + 0.7, s.z);
          dummy.scale.set(s.sx * 1.48, 1.0, s.sx * 1.48);
          dummy.updateMatrix();
          bands.setMatrixAt(idx * 2, dummy.matrix);

          dummy.position.set(s.x, s.y + s.h * 0.28, s.z);
          dummy.scale.set(s.sx * 0.92, 0.75, s.sx * 0.92);
          dummy.updateMatrix();
          bands.setMatrixAt(idx * 2 + 1, dummy.matrix);
        });
        bands.instanceMatrix.needsUpdate = true;
        bands.computeBoundingSphere();
        cg.add(bands);
      };
      addBands(warmBands, glowWarmMat);
      addBands(coolBands, glowCoolMat);
    }

    // Lush Sculpted Multi-Style Layered NYC Trees (Root-flared Elm, Maple, 4-Tier Scalloped Pine & Ornamental w/ Sidewalk Pits!)
    if (ch.treePositions.length > 0) {
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      const crownMat = matCrown;
      const pitMat = matPit;

      const broadleaf = ch.treePositions.filter((t) => (t.style ?? (t.pine ? 'pine' : 'elm')) !== 'pine');
      const pineTrees = ch.treePositions.filter((t) => (t.style ?? (t.pine ? 'pine' : 'elm')) === 'pine');
      const pittedTrees = ch.treePositions.filter((t) => t.hasPit);

      // Root-flared tapered bark trunks for every tree
      const trunks = new THREE.InstancedMesh(trunkGeo, matTrunk, ch.treePositions.length);
      trunks.castShadow = false;
      trunks.receiveShadow = false;
      ch.treePositions.forEach((tp, idx) => {
        const yBase = getGroundHeight(tp.x, tp.z);
        dummy.position.set(tp.x, yBase + 2.0 * tp.scale, tp.z);
        dummy.rotation.set(0, ((tp.x * 13 + tp.z * 7) % 628) / 100, 0);
        dummy.scale.set(tp.scale * 0.96, tp.scale, tp.scale * 0.96);
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);
      });
      trunks.instanceMatrix.needsUpdate = true;
      trunks.computeBoundingSphere();
      cg.add(trunks);

      // Sidewalk cast-iron tree pits beneath avenue trees
      if (pittedTrees.length > 0) {
        const pits = new THREE.InstancedMesh(treePitGeo, pitMat, pittedTrees.length);
        pits.receiveShadow = false;
        pittedTrees.forEach((tp, idx) => {
          dummy.position.set(tp.x, 0.23, tp.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pits.setMatrixAt(idx, dummy.matrix);
        });
        pits.instanceMatrix.needsUpdate = true;
        pits.computeBoundingSphere();
        cg.add(pits);
      }

      // Spreading forked limbs + layered organic canopy clusters with inner-shadow & sunlit-top color grading!
      if (broadleaf.length > 0) {
        const branchCount = broadleaf.length * 4;
        const branches = new THREE.InstancedMesh(branchGeo, matTrunk, branchCount);
        const puffCount = broadleaf.length * 7;
        const puffs = new THREE.InstancedMesh(crownGeo, crownMat, puffCount);
        puffs.castShadow = false;
        puffs.receiveShadow = false;

        let bi = 0;
        let pi = 0;
        broadleaf.forEach((tp) => {
          const st = tp.style ?? 'elm';
          const yBase = getGroundHeight(tp.x, tp.z);
          const s = tp.scale;
          const rotBase = ((tp.x * 19 + tp.z * 11) % 628) / 100;

          // 4 spreading angled limbs fanning organically from the upper trunk collar
          for (let k = 0; k < 4; k++) {
            const ang = rotBase + k * (Math.PI / 2) + (k % 2) * 0.2;
            const spread = st === 'elm' ? 0.92 : st === 'maple' ? 0.78 : 0.66;
            const lean = st === 'elm' ? 0.62 : 0.48;
            dummy.position.set(
              tp.x + Math.cos(ang) * spread * s,
              yBase + 4.1 * s,
              tp.z + Math.sin(ang) * spread * s,
            );
            dummy.rotation.set(Math.sin(ang) * lean, -ang, -Math.cos(ang) * lean);
            dummy.scale.set(s * 0.92, s * (st === 'elm' ? 1.15 : 0.95), s * 0.92);
            dummy.updateMatrix();
            branches.setMatrixAt(bi++, dummy.matrix);
          }

          // 7 organic pillowy canopy clusters: shaded lower core, mid-volume skirt, and warm sunlit apex tufts
          const layout =
            st === 'elm'
              ? [
                  { ox: 0, oy: 5.15, oz: 0, sx: 1.32, sy: 0.72, sz: 1.32, shade: 0.78, warm: -0.02 },
                  { ox: 1.65, oy: 5.05, oz: 0.7, sx: 1.04, sy: 0.68, sz: 1.0, shade: 0.94, warm: 0.01 },
                  { ox: -1.55, oy: 5.12, oz: 0.6, sx: 1.02, sy: 0.7, sz: 1.06, shade: 0.88, warm: -0.01 },
                  { ox: 0.15, oy: 5.15, oz: -1.55, sx: 1.08, sy: 0.68, sz: 0.98, shade: 0.96, warm: 0.02 },
                  { ox: 0.1, oy: 5.0, oz: 1.5, sx: 1.02, sy: 0.66, sz: 0.96, shade: 0.92, warm: 0.01 },
                  { ox: -0.65, oy: 6.05, oz: -0.45, sx: 1.05, sy: 0.76, sz: 1.05, shade: 1.12, warm: 0.04 },
                  { ox: 0.62, oy: 6.18, oz: 0.42, sx: 0.96, sy: 0.72, sz: 0.96, shade: 1.18, warm: 0.05 },
                ]
              : st === 'maple'
                ? [
                    { ox: 0, oy: 5.1, oz: 0, sx: 1.24, sy: 0.92, sz: 1.24, shade: 0.78, warm: -0.02 },
                    { ox: 1.38, oy: 4.95, oz: 0.45, sx: 0.96, sy: 0.88, sz: 0.96, shade: 0.96, warm: 0.02 },
                    { ox: -1.32, oy: 5.0, oz: -0.35, sx: 1.0, sy: 0.92, sz: 0.94, shade: 0.88, warm: -0.01 },
                    { ox: 0.25, oy: 5.0, oz: 1.25, sx: 0.94, sy: 0.85, sz: 0.9, shade: 0.94, warm: 0.01 },
                    { ox: -0.15, oy: 5.1, oz: -1.22, sx: 0.96, sy: 0.86, sz: 0.92, shade: 1.02, warm: 0.02 },
                    { ox: 0.15, oy: 6.25, oz: 0.2, sx: 0.98, sy: 0.92, sz: 0.98, shade: 1.16, warm: 0.05 },
                    { ox: -0.45, oy: 5.95, oz: -0.3, sx: 0.82, sy: 0.8, sz: 0.82, shade: 1.1, warm: 0.03 },
                  ]
                : [
                    // Ornamental slender avenue / blossom tree
                    { ox: 0, oy: 4.85, oz: 0, sx: 1.08, sy: 0.72, sz: 1.08, shade: 0.84, warm: -0.01 },
                    { ox: 1.08, oy: 4.65, oz: 0.45, sx: 0.82, sy: 0.64, sz: 0.82, shade: 0.98, warm: 0.02 },
                    { ox: -1.02, oy: 4.72, oz: -0.38, sx: 0.84, sy: 0.66, sz: 0.84, shade: 0.92, warm: 0.0 },
                    { ox: 0.2, oy: 4.75, oz: 1.02, sx: 0.76, sy: 0.6, sz: 0.76, shade: 1.02, warm: 0.02 },
                    { ox: -0.12, oy: 4.8, oz: -0.98, sx: 0.8, sy: 0.62, sz: 0.8, shade: 0.96, warm: 0.01 },
                    { ox: 0.22, oy: 5.65, oz: 0.22, sx: 0.84, sy: 0.66, sz: 0.84, shade: 1.16, warm: 0.04 },
                    { ox: -0.32, oy: 5.55, oz: -0.25, sx: 0.76, sy: 0.62, sz: 0.76, shade: 1.12, warm: 0.03 },
                  ];

          const baseColor = new THREE.Color(tp.tint);
          for (const lf of layout) {
            const rx = lf.ox * Math.cos(rotBase) - lf.oz * Math.sin(rotBase);
            const rz = lf.ox * Math.sin(rotBase) + lf.oz * Math.cos(rotBase);
            dummy.position.set(tp.x + rx * s, yBase + lf.oy * s, tp.z + rz * s);
            dummy.rotation.set(lf.warm * 2.5, rotBase + lf.shade * 3.1, -lf.warm * 2.0);
            dummy.scale.set(lf.sx * s, lf.sy * s, lf.sz * s);
            dummy.updateMatrix();
            puffs.setMatrixAt(pi, dummy.matrix);
            c.copy(baseColor).offsetHSL(lf.warm, 0.02, 0).multiplyScalar(lf.shade);
            puffs.setColorAt(pi, c);
            pi++;
          }
        });

        branches.instanceMatrix.needsUpdate = true;
        branches.computeBoundingSphere();
        puffs.instanceMatrix.needsUpdate = true;
        if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
        puffs.computeBoundingSphere();
        cg.add(branches, puffs);
      }

      // Layered 4-tier Scalloped Evergreen Pine Trees
      if (pineTrees.length > 0) {
        const tierBot = new THREE.InstancedMesh(pineTierBotGeo, crownMat, pineTrees.length);
        const tierMidLow = new THREE.InstancedMesh(pineTierMidLowGeo, crownMat, pineTrees.length);
        const tierMidHigh = new THREE.InstancedMesh(pineTierMidHighGeo, crownMat, pineTrees.length);
        const tierTop = new THREE.InstancedMesh(pineTierTopGeo, crownMat, pineTrees.length);
        const tiers = [tierBot, tierMidLow, tierMidHigh, tierTop];
        tierBot.castShadow = false;
        tierMidLow.castShadow = false;
        tierMidHigh.castShadow = false;
        tierTop.castShadow = false;
        tiers.forEach((m) => {
          m.receiveShadow = false;
        });

        pineTrees.forEach((tp, idx) => {
          const yBase = getGroundHeight(tp.x, tp.z);
          const s = tp.scale;
          const rot = ((tp.x * 17 + tp.z * 23) % 628) / 100;
          const baseColor = new THREE.Color(tp.tint);

          const tierSpecs = [
            { mesh: tierBot, y: 3.15, dRot: 0, shade: 0.74 },
            { mesh: tierMidLow, y: 4.55, dRot: 0.42, shade: 0.9 },
            { mesh: tierMidHigh, y: 5.95, dRot: 0.88, shade: 1.04 },
            { mesh: tierTop, y: 7.3, dRot: 1.35, shade: 1.18 },
          ];
          for (const ts of tierSpecs) {
            dummy.position.set(tp.x, yBase + ts.y * s, tp.z);
            dummy.rotation.set(0, rot + ts.dRot, 0);
            dummy.scale.setScalar(s);
            dummy.updateMatrix();
            ts.mesh.setMatrixAt(idx, dummy.matrix);
            c.copy(baseColor).multiplyScalar(ts.shade);
            ts.mesh.setColorAt(idx, c);
          }
        });

        tiers.forEach((m) => {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          m.computeBoundingSphere();
          cg.add(m);
        });
      }
    }

    // Lush Shrubs/Blossom Mounds, Slatted Park Benches, Lamps, Hydrants, Bins, Mailboxes, Umbrellas, Curved Palms
    if (ch.flowerPositions.length > 0) {
      const bushes = new THREE.InstancedMesh(flowerGeo, matBush, ch.flowerPositions.length);
      const flowers = new THREE.InstancedMesh(flowerBloomGeo, matWhiteStd, ch.flowerPositions.length);
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      ch.flowerPositions.forEach((fp, idx) => {
        const rot = ((fp.x * 13 + fp.z * 29) % 628) / 100;
        dummy.position.set(fp.x, 0.16, fp.z);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.set(1.0, 1.0, 1.0);
        dummy.updateMatrix();
        bushes.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(fp.x, 0.62, fp.z);
        dummy.rotation.set(0, rot + 0.5, 0);
        dummy.scale.set(1.05, 0.9, 1.05);
        dummy.updateMatrix();
        flowers.setMatrixAt(idx, dummy.matrix);
        c.setHex(fp.tint);
        flowers.setColorAt(idx, c);
      });
      bushes.instanceMatrix.needsUpdate = true;
      bushes.computeBoundingSphere();
      flowers.instanceMatrix.needsUpdate = true;
      if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
      flowers.computeBoundingSphere();
      cg.add(bushes, flowers);
    }

    if (ch.benchPositions.length > 0) {
      const bn = ch.benchPositions.length;
      const seats = new THREE.InstancedMesh(benchGeo, matWood, bn);
      const backs = new THREE.InstancedMesh(benchBackGeo, matWood, bn);
      const legs = new THREE.InstancedMesh(benchLegGeo, matPoleDark, bn * 2);
      const dummy = new THREE.Object3D();
      ch.benchPositions.forEach((bp, idx) => {
        const cosR = Math.cos(bp.rotY);
        const sinR = Math.sin(bp.rotY);
        dummy.position.set(bp.x, 0.52, bp.z);
        dummy.rotation.set(0, bp.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        seats.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(bp.x - sinR * 0.28, 0.86, bp.z - cosR * 0.28);
        dummy.rotation.set(-0.18, bp.rotY, 0);
        dummy.updateMatrix();
        backs.setMatrixAt(idx, dummy.matrix);

        [-1.08, 1.08].forEach((ox, li) => {
          dummy.position.set(bp.x + cosR * ox, 0.28, bp.z - sinR * ox);
          dummy.rotation.set(0, bp.rotY, 0);
          dummy.updateMatrix();
          legs.setMatrixAt(idx * 2 + li, dummy.matrix);
        });
      });
      [seats, backs, legs].forEach((m) => {
        m.castShadow = false;
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
        cg.add(m);
      });
    }

    if (ch.umbrellaPositions.length > 0) {
      const poles = new THREE.InstancedMesh(umbPoleGeo, matGarageDoor, ch.umbrellaPositions.length);
      const tops = new THREE.InstancedMesh(umbTopGeo, matWhiteStd, ch.umbrellaPositions.length);
      const towels = new THREE.InstancedMesh(towelGeo, matWhiteStd, ch.towelPositions.length);
      poles.castShadow = false;
      tops.castShadow = false;
      tops.receiveShadow = false;
      towels.receiveShadow = false;
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      ch.umbrellaPositions.forEach((u, idx) => {
        dummy.position.set(u.x, 1.4, u.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(u.x, 2.8, u.z);
        dummy.updateMatrix();
        tops.setMatrixAt(idx, dummy.matrix);
        c.setHex(u.tint);
        tops.setColorAt(idx, c);
      });
      ch.towelPositions.forEach((t, idx) => {
        dummy.position.set(t.x, 0.14, t.z);
        dummy.updateMatrix();
        towels.setMatrixAt(idx, dummy.matrix);
        c.setHex(t.tint);
        towels.setColorAt(idx, c);
      });
      poles.instanceMatrix.needsUpdate = true;
      tops.instanceMatrix.needsUpdate = true;
      towels.instanceMatrix.needsUpdate = true;
      if (tops.instanceColor) tops.instanceColor.needsUpdate = true;
      if (towels.instanceColor) towels.instanceColor.needsUpdate = true;
      poles.computeBoundingSphere();
      tops.computeBoundingSphere();
      towels.computeBoundingSphere();
      cg.add(poles, tops, towels);
    }

    if (ch.palmPositions.length > 0) {
      const pn = ch.palmPositions.length;
      const frondCount = pn * 7;
      const pTrunks = new THREE.InstancedMesh(pTrunkGeo, matPalmTrunk, pn);
      const pFronds = new THREE.InstancedMesh(pTopGeo, matPalmTop, frondCount);
      const pCoconuts = new THREE.InstancedMesh(pCoconutGeo, matTrunk, pn * 3);
      pTrunks.castShadow = false;
      pFronds.castShadow = false;
      pFronds.receiveShadow = false;
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      let fi = 0;
      let ci = 0;
      ch.palmPositions.forEach((p, idx) => {
        const s = p.scale;
        const rot = ((p.x * 11 + p.z * 17) % 628) / 100;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        dummy.position.set(p.x, 2.6 * s, p.z);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        pTrunks.setMatrixAt(idx, dummy.matrix);

        // Top of curved trunk matches sway at t=1 (Math.sin(Math.PI*0.65)*0.36 ≈ 0.32)
        const topX = p.x + cosR * 0.32 * s;
        const topY = 5.25 * s;
        const topZ = p.z - sinR * 0.32 * s;

        dummy.rotation.order = 'YXZ';
        for (let k = 0; k < 7; k++) {
          const ang = rot + (k * Math.PI * 2) / 7;
          const isUpper = k % 2 === 0;
          dummy.position.set(topX, topY + (isUpper ? 0.14 : -0.02) * s, topZ);
          dummy.rotation.set(isUpper ? -0.22 : 0.12, ang, 0);
          dummy.scale.set(s * (isUpper ? 0.92 : 1.06), s, s * (isUpper ? 0.9 : 1.05));
          dummy.updateMatrix();
          pFronds.setMatrixAt(fi, dummy.matrix);
          c.setHex(isUpper ? 0x22a34a : 0x15803d);
          pFronds.setColorAt(fi, c);
          fi++;
        }
        dummy.rotation.order = 'XYZ';

        for (let k = 0; k < 3; k++) {
          const ang = rot + (k * Math.PI * 2) / 3;
          dummy.position.set(
            topX + Math.cos(ang) * 0.22 * s,
            topY - 0.18 * s,
            topZ + Math.sin(ang) * 0.22 * s,
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          pCoconuts.setMatrixAt(ci++, dummy.matrix);
        }
      });
      pTrunks.instanceMatrix.needsUpdate = true;
      pFronds.instanceMatrix.needsUpdate = true;
      if (pFronds.instanceColor) pFronds.instanceColor.needsUpdate = true;
      pCoconuts.instanceMatrix.needsUpdate = true;
      pTrunks.computeBoundingSphere();
      pFronds.computeBoundingSphere();
      pCoconuts.computeBoundingSphere();
      cg.add(pTrunks, pFronds, pCoconuts);
    }

    // Iconic Triple-Globe Vintage NYC Candelabra Streetlamps (matching the title cover photo!)
    if (ch.lampPositions.length > 0) {
      const n = ch.lampPositions.length;
      const bases = new THREE.InstancedMesh(lampBaseGeo, matPoleDark, n);
      const poles = new THREE.InstancedMesh(poleGeo, matPoleDark, n);
      const arms = new THREE.InstancedMesh(lampArmGeo, matPoleDark, n);
      const sideCaps = new THREE.InstancedMesh(lampArmCapGeo, matPoleDark, n * 2);
      const bulbs = new THREE.InstancedMesh(bulbGeo, lampBulbMat, n * 3);
      poles.castShadow = false;
      bases.castShadow = false;
      const dummy = new THREE.Object3D();
      ch.lampPositions.forEach((lp, idx) => {
        const rot = ((Math.round(lp.x) + Math.round(lp.z)) & 1) === 0 ? 0 : Math.PI / 2;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);

        dummy.rotation.set(0, rot, 0);
        dummy.position.set(lp.x, 0.68, lp.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bases.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(lp.x, 3.3, lp.z);
        dummy.updateMatrix();
        poles.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(lp.x, 5.75, lp.z);
        dummy.updateMatrix();
        arms.setMatrixAt(idx, dummy.matrix);

        // Two side lantern necks
        for (let si = 0; si < 2; si++) {
          const dir = si === 0 ? -0.72 : 0.72;
          const ox = dir * cosR;
          const oz = -dir * sinR;
          dummy.position.set(lp.x + ox, 6.02, lp.z + oz);
          dummy.updateMatrix();
          sideCaps.setMatrixAt(idx * 2 + si, dummy.matrix);

          // Side warm globes
          dummy.position.set(lp.x + ox, 6.38, lp.z + oz);
          dummy.scale.setScalar(0.86);
          dummy.updateMatrix();
          bulbs.setMatrixAt(idx * 3 + si, dummy.matrix);
        }

        // Raised central warm globe
        dummy.position.set(lp.x, 6.72, lp.z);
        dummy.scale.setScalar(1.02);
        dummy.updateMatrix();
        bulbs.setMatrixAt(idx * 3 + 2, dummy.matrix);
      });
      bases.instanceMatrix.needsUpdate = true;
      poles.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
      sideCaps.instanceMatrix.needsUpdate = true;
      bulbs.instanceMatrix.needsUpdate = true;
      bases.computeBoundingSphere();
      poles.computeBoundingSphere();
      arms.computeBoundingSphere();
      sideCaps.computeBoundingSphere();
      bulbs.computeBoundingSphere();
      cg.add(bases, poles, arms, sideCaps, bulbs);

      // Soft warm ground light pools spilling across road & sidewalk around every lamp (1 draw call per chunk!)
      const pools = new THREE.InstancedMesh(lampPoolGeo, lampPoolMat, n);
      pools.frustumCulled = true;
      ch.lampPositions.forEach((lp, idx) => {
        dummy.position.set(lp.x, 0.245, lp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pools.setMatrixAt(idx, dummy.matrix);
      });
      pools.instanceMatrix.needsUpdate = true;
      pools.computeBoundingSphere();
      cg.add(pools);

      if (tier !== 'low') {
        // Gentle volumetric vertical light cones descending from the candelabra globes
        const cones = new THREE.InstancedMesh(lampConeGeo, lampConeMat, n);
        cones.frustumCulled = true;
        ch.lampPositions.forEach((lp, idx) => {
          dummy.position.set(lp.x, 3.28, lp.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          cones.setMatrixAt(idx, dummy.matrix);
        });
        cones.instanceMatrix.needsUpdate = true;
        cones.computeBoundingSphere();
        cg.add(cones);

        const glowPositions = new Float32Array(n * 3);
        ch.lampPositions.forEach((lp, idx) => {
          glowPositions[idx * 3] = lp.x;
          glowPositions[idx * 3 + 1] = 6.55;
          glowPositions[idx * 3 + 2] = lp.z;
        });
        const glowGeo = new THREE.BufferGeometry();
        glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPositions, 3));
        disposables.push(glowGeo);
        const glowPoints = new THREE.Points(glowGeo, lampGlowMat);
        glowPoints.frustumCulled = true;
        cg.add(glowPoints);
      }
    }

    if (ch.hydrantPositions.length > 0) {
      const hyds = new THREE.InstancedMesh(hydGeo, matHydrant, ch.hydrantPositions.length);
      hyds.castShadow = false;
      const dummy = new THREE.Object3D();
      ch.hydrantPositions.forEach((hp, idx) => {
        dummy.position.set(hp.x, 0.69, hp.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hyds.setMatrixAt(idx, dummy.matrix);
      });
      hyds.instanceMatrix.needsUpdate = true;
      hyds.computeBoundingSphere();
      cg.add(hyds);
    }

    if (ch.trashCanPositions.length > 0) {
      const bins = new THREE.InstancedMesh(binGeo, matBin, ch.trashCanPositions.length);
      bins.castShadow = false;
      const dummy = new THREE.Object3D();
      ch.trashCanPositions.forEach((tp, idx) => {
        dummy.position.set(tp.x, 0.68, tp.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bins.setMatrixAt(idx, dummy.matrix);
      });
      bins.instanceMatrix.needsUpdate = true;
      bins.computeBoundingSphere();
      cg.add(bins);
    }

    if (ch.mailboxPositions.length > 0) {
      const boxes = new THREE.InstancedMesh(boxMailGeo, matMailbox, ch.mailboxPositions.length);
      boxes.castShadow = false;
      const dummy = new THREE.Object3D();
      ch.mailboxPositions.forEach((mp, idx) => {
        dummy.position.set(mp.x, 0.74, mp.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boxes.setMatrixAt(idx, dummy.matrix);
      });
      boxes.instanceMatrix.needsUpdate = true;
      boxes.computeBoundingSphere();
      cg.add(boxes);
    }

    // Newsstands, Bus Stops, Subways, Clock Plaques, Traffic Lights, Hot Dog Carts (shared geometries)
    for (const ns of ch.newsstands) {
      const ng = new THREE.Group();
      const body = new THREE.Mesh(newsBodyGeo, matBin);
      body.position.set(0, 1.15, 0);
      const roof = new THREE.Mesh(newsRoofGeo, matYellowStop);
      roof.position.set(0, 2.42, 0.15);
      roof.rotation.x = 0.14;
      const sign = new THREE.Mesh(newsSignGeo, signMaterials[15]);
      sign.position.set(0, 2.15, 0.96);
      ng.add(body, roof, sign);
      ng.position.set(ns.x, 0.22, ns.z);
      ng.rotation.y = ns.rotY;
      cg.add(ng);
    }

    for (const bs of ch.busStops) {
      const bg = new THREE.Group();
      const p1 = new THREE.Mesh(bsPostGeo, matSteelDark);
      p1.position.set(-1.7, 1.3, -0.65);
      const p2 = new THREE.Mesh(bsPostGeo, matSteelDark);
      p2.position.set(1.7, 1.3, -0.65);
      const roof = new THREE.Mesh(bsRoofGeo, matSteelDark);
      roof.position.set(0, 2.62, 0);
      const bench = new THREE.Mesh(bsBenchGeo, matWood);
      bench.position.set(0, 0.4, -0.2);
      const sign = new THREE.Mesh(bsSignGeo, signMaterials[16]);
      sign.position.set(0, 2.98, 0.2);
      bg.add(p1, p2, roof, bench, sign);
      bg.position.set(bs.x, 0.22, bs.z);
      bg.rotation.y = bs.rotY;
      cg.add(bg);
    }

    for (const st of ch.subways) {
      const sg = new THREE.Group();
      const curb = new THREE.Mesh(subCurbGeo, matSteelDark);
      curb.position.set(0, 0.2, 0);
      const railL = new THREE.Mesh(subRailSideGeo, matBin);
      railL.position.set(-1.58, 0.78, 0);
      const railR = new THREE.Mesh(subRailSideGeo, matBin);
      railR.position.set(1.58, 0.78, 0);
      const railBack = new THREE.Mesh(subRailBackGeo, matBin);
      railBack.position.set(0, 0.78, -2.5);
      const postL = new THREE.Mesh(subPostGeo, matBin);
      postL.position.set(-1.58, 1.5, 2.35);
      const postR = new THREE.Mesh(subPostGeo, matBin);
      postR.position.set(1.58, 1.5, 2.35);
      const globeL = new THREE.Mesh(subGlobeGeo, subGlobeMat);
      globeL.position.set(-1.58, 2.9, 2.35);
      const globeR = new THREE.Mesh(subGlobeGeo, subGlobeMat);
      globeR.position.set(1.58, 2.9, 2.35);
      const sign = new THREE.Mesh(subSignGeo, signMaterials[4]);
      sign.position.set(0, 2.35, 2.35);
      sg.add(curb, railL, railR, railBack, postL, postR, globeL, globeR, sign);
      sg.position.set(st.x, st.z >= 490 ? 0.08 : 0.22, st.z);
      cg.add(sg);
    }

    for (const [cx, cz, rotY] of ch.clockAdSpots) {
      const kg = new THREE.Group();
      const base = new THREE.Mesh(clockKioskBaseGeo, matSteelDark);
      base.position.y = 0.45;
      const frame = new THREE.Mesh(clockKioskFrameGeo, matSteelDark);
      frame.position.y = 2.02;
      const frontScreen = new THREE.Mesh(clockKioskScreenGeo, clockScreenMat);
      frontScreen.position.set(0, 2.02, 0.18);
      const backScreen = new THREE.Mesh(clockKioskScreenGeo, clockScreenMat);
      backScreen.position.set(0, 2.02, -0.18);
      backScreen.rotation.y = Math.PI;
      const cap = new THREE.Mesh(clockKioskCapGeo, clockCapMat);
      cap.position.y = 3.22;
      kg.add(base, frame, frontScreen, backScreen, cap);
      kg.position.set(cx, cz >= 490 ? 0.08 : 0.22, cz);
      kg.rotation.y = rotY;
      cg.add(kg);
    }

    for (let i = 0; i < ch.trafficLights.length; i++) {
      const [tx, tz, rotY] = ch.trafficLights[i];
      const tlg = new THREE.Group();
      const pole = new THREE.Mesh(tlPoleGeo, matSteelDark);
      pole.position.y = 2.6;
      pole.castShadow = false;
      const arm = new THREE.Mesh(tlArmGeo, matSteelDark);
      arm.position.set(1.5, 5.1, 0);
      arm.castShadow = false;
      const box = new THREE.Mesh(tlBoxGeo, matYellowStop);
      box.position.set(2.4, 4.75, 0);
      box.castShadow = false;
      const lamp = new THREE.Mesh(tlLightGeo, i % 2 === 0 ? tlGreenMat : tlRedMat);
      lamp.position.set(2.4, i % 2 === 0 ? 4.45 : 5.02, 0.21);
      tlg.add(pole, arm, box, lamp);
      tlg.position.set(tx, 0.22, tz);
      tlg.rotation.y = rotY;
      cg.add(tlg);
    }

    for (const [hx, hz] of ch.hotDogSpots) {
      const hdg = new THREE.Group();
      const body = new THREE.Mesh(hdBodyGeo, matGarageDoor);
      body.position.y = 0.72;
      body.castShadow = false;
      body.receiveShadow = false;
      const stripe = new THREE.Mesh(hdStripeGeo, matMailbox);
      stripe.position.y = 0.75;
      const pole = new THREE.Mesh(hdPoleGeo, matSteelDark);
      pole.position.y = 1.85;
      pole.castShadow = false;
      const umbBlue = new THREE.Mesh(hdUmb1Geo, matMailbox);
      umbBlue.position.y = 2.95;
      umbBlue.castShadow = false;
      const umbTop = new THREE.Mesh(hdUmb2Geo, matYellowStop);
      umbTop.position.y = 3.1;
      hdg.add(body, stripe, pole, umbBlue, umbTop);
      hdg.position.set(hx, 0.22, hz);
      cg.add(hdg);
    }

    // Neighborhood Kids' Playgrounds ("Parquinho Infantil") inside residential U-villages
    for (const pg of ch.playgrounds) {
      const pgGroup = new THREE.Group();

      // Safety rubber play court
      const pad = new THREE.Mesh(pgPadGeo, matPlayPad);
      pad.position.set(0, 0.26, 0);
      pgGroup.add(pad);

      // White picket perimeter fence with open North & West entry gates
      for (const fx of [-5.2, 5.2]) {
        const fNorth = new THREE.Mesh(pgFenceLongGeo, matWhiteStd);
        fNorth.position.set(fx, 0.66, -7.1);
        const fSouth = new THREE.Mesh(pgFenceLongGeo, matWhiteStd);
        fSouth.position.set(fx, 0.66, 7.1);
        pgGroup.add(fNorth, fSouth);
      }
      for (const fz of [-4.5, 4.5]) {
        const fWest = new THREE.Mesh(pgFenceShortGeo, matWhiteStd);
        fWest.position.set(-8.1, 0.66, fz);
        const fEast = new THREE.Mesh(pgFenceShortGeo, matWhiteStd);
        fEast.position.set(8.1, 0.66, fz);
        pgGroup.add(fWest, fEast);
      }

      // 1. Double Swing Set (Balanço Duplo) at (-3.4, -3.0)
      const swingG = new THREE.Group();
      for (const sx of [-2.2, 2.2]) {
        const legA = new THREE.Mesh(pgSwingLegGeo, matHydrant);
        legA.position.set(sx, 1.5, -0.78);
        legA.rotation.x = 0.26;
        const legB = new THREE.Mesh(pgSwingLegGeo, matHydrant);
        legB.position.set(sx, 1.5, 0.78);
        legB.rotation.x = -0.26;
        swingG.add(legA, legB);
      }
      const topBar = new THREE.Mesh(pgSwingTopGeo, matYellowStop);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 3.05, 0);
      swingG.add(topBar);
      for (const seatX of [-0.95, 0.95]) {
        for (const chainOff of [-0.32, 0.32]) {
          const chMesh = new THREE.Mesh(pgSwingChainGeo, matSteelDark);
          chMesh.position.set(seatX + chainOff, 1.98, 0);
          swingG.add(chMesh);
        }
        const seat = new THREE.Mesh(pgSwingSeatGeo, matMailbox);
        seat.position.set(seatX, 0.92, 0);
        swingG.add(seat);
      }
      swingG.position.set(-3.4, 0.26, -3.0);
      pgGroup.add(swingG);

      // 2. Colorful Slide Tower (Escorregador) at (3.4, -2.8)
      const slideG = new THREE.Group();
      for (const px of [-0.92, 0.92]) {
        for (const pz of [-0.92, 0.92]) {
          const post = new THREE.Mesh(pgSlidePostGeo, matWood);
          post.position.set(px, 1.75, pz);
          slideG.add(post);
        }
      }
      const plat = new THREE.Mesh(pgSlidePlatGeo, matYellowStop);
      plat.position.set(0, 1.82, 0);
      const roof = new THREE.Mesh(pgSlideRoofGeo, matHydrant);
      roof.position.set(0, 3.95, 0);
      roof.rotation.y = Math.PI / 4;
      const chute = new THREE.Mesh(pgSlideChuteGeo, matPlaySlide);
      chute.position.set(0, 1.0, 2.45);
      chute.rotation.x = 0.44;
      const ladder = new THREE.Mesh(pgSlideLadderGeo, matPlayTeal);
      ladder.position.set(0, 0.92, -1.75);
      ladder.rotation.x = -0.62;
      slideG.add(plat, roof, chute, ladder);
      slideG.position.set(3.4, 0.26, -2.8);
      pgGroup.add(slideG);

      // 3. Seesaw (Gangorra) at (-3.8, 3.2)
      const seesawBase = new THREE.Mesh(pgSeesawBaseGeo, matSteelDark);
      seesawBase.position.set(-3.8, 0.68, 3.2);
      const seesawPlank = new THREE.Mesh(pgSeesawPlankGeo, matYellowStop);
      seesawPlank.position.set(-3.8, 1.05, 3.2);
      seesawPlank.rotation.z = 0.16;
      pgGroup.add(seesawBase, seesawPlank);

      // 4. Merry-Go-Round Carousel (Gira-Gira) at (0, 0.6)
      const carDisc = new THREE.Mesh(pgCarouselDiscGeo, matPlayTeal);
      carDisc.position.set(-0.2, 0.46, 0.6);
      const carRing = new THREE.Mesh(pgCarouselRingGeo, matYellowStop);
      carRing.rotation.x = Math.PI / 2;
      carRing.position.set(-0.2, 1.38, 0.6);
      pgGroup.add(carDisc, carRing);
      for (let cp = 0; cp < 4; cp++) {
        const ca = (cp / 4) * Math.PI * 2;
        const cPole = new THREE.Mesh(pgCarouselPoleGeo, matWhiteStd);
        cPole.position.set(-0.2 + Math.cos(ca) * 1.32, 0.9, 0.6 + Math.sin(ca) * 1.32);
        pgGroup.add(cPole);
      }

      // 5. Kids' Sandbox (Caixa de Areia) at (3.2, 3.5)
      const sbRim = new THREE.Mesh(pgSandboxRimGeo, matWood);
      sbRim.position.set(3.2, 0.42, 3.5);
      const sbSand = new THREE.Mesh(pgSandboxSandGeo, matPlaySand);
      sbSand.position.set(3.2, 0.5, 3.5);
      pgGroup.add(sbRim, sbSand);

      pgGroup.position.set(pg.cx, 0, pg.cz);
      cg.add(pgGroup);
    }

    // Mini Street-Fair Stalls ("Feirinhas de Bairro") with colorful produce crates
    const crateBoxGeo = new THREE.BoxGeometry(0.95, 0.38, 0.72);
    const goodsGeo = new THREE.SphereGeometry(0.18, 6, 5);
    const matCrateWood = makeCityMat({ color: 0x92400e, roughness: 0.9 });
    const matGoodRed = makeCityMat({ color: 0xef4444, roughness: 0.65 });
    const matGoodYellow = makeCityMat({ color: 0xfacc15, roughness: 0.65 });
    const matGoodGreen = makeCityMat({ color: 0x22c55e, roughness: 0.65 });
    const matGoodOrange = makeCityMat({ color: 0xf97316, roughness: 0.65 });
    disposables.push(crateBoxGeo, goodsGeo);
    const goodMats = [matGoodRed, matGoodYellow, matGoodGreen, matGoodOrange];

    for (let mi = 0; mi < ch.miniFairs.length; mi++) {
      const mf = ch.miniFairs[mi];
      const stallG = new THREE.Group();
      const table = new THREE.Mesh(fairTableGeo, matWood);
      table.position.set(0, 0.44, 0);
      const clothMat = makeCityMat({ color: 0xfef3c7, roughness: 0.85 });
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.08, 1.85), clothMat);
      cloth.position.set(0, 0.9, 0);
      const canopyMat = makeCityMat({ color: mf.tint, roughness: 0.72 });
      const canopy = new THREE.Mesh(fairCanopyGeo, canopyMat);
      canopy.scale.set(1.18, 1, 0.72);
      canopy.position.set(0, 3.05, 0);
      const lantern = new THREE.Mesh(fairLanternGeo, lampBulbMat);
      lantern.position.set(0, 2.4, 0.85);
      stallG.add(table, cloth, canopy, lantern);
      for (const px of [-1.85, 1.85]) {
        for (const pz of [-0.78, 0.78]) {
          const post = new THREE.Mesh(fairPostGeo, matWood);
          post.position.set(px, 1.45, pz);
          stallG.add(post);
        }
      }
      // 3 wooden display crates heaped with colorful fruit/flowers on every table!
      for (let ci = 0; ci < 3; ci++) {
        const cx = -1.25 + ci * 1.25;
        const crate = new THREE.Mesh(crateBoxGeo, matCrateWood);
        crate.position.set(cx, 1.1, 0);
        stallG.add(crate);
        const gm = goodMats[(mi + ci) % goodMats.length];
        for (const ox of [-0.24, 0, 0.24]) {
          const item = new THREE.Mesh(goodsGeo, gm);
          item.position.set(cx + ox, 1.35, 0);
          stallG.add(item);
        }
      }
      stallG.position.set(mf.x, 0.22, mf.z);
      if (mf.rotY) stallG.rotation.y = mf.rotY;
      cg.add(stallG);
    }

    // Interactive Glowing ATMs (Caixas Eletrônicos Arrombáveis)
    for (const atm of ch.atms) {
      const ag = new THREE.Group();
      const body = new THREE.Mesh(atmBaseGeo, matAtmBody);
      body.position.y = 1.08;
      const header = new THREE.Mesh(atmHeaderGeo, matAtmTrim);
      header.position.y = 2.02;
      const screen = new THREE.Mesh(atmScreenGeo, matAtmReady);
      screen.position.set(0, 1.42, 0.44);
      const slot = new THREE.Mesh(atmSlotGeo, matChopHazard);
      slot.position.set(0, 0.96, 0.43);
      ag.add(body, header, screen, slot);
      ag.position.set(atm.x, atm.z >= 490 ? 0.08 : 0.22, atm.z);
      ag.rotation.y = atm.rotY;
      cg.add(ag);
      atmScreenMeshes.set(atm.id, screen);
    }

    // Chop Shop ("Desmanche Clandestino" — Sell Stolen Vehicles!)
    if (ch.hasChopShop) {
      const cs = new THREE.Group();
      const pad = new THREE.Mesh(sharedUnitBoxGeo, matLotAsphalt);
      pad.scale.set(22, 0.06, 18);
      pad.position.set(0, 0.24, 0);
      const roof = new THREE.Mesh(sharedUnitBoxGeo, matSteelDark);
      roof.scale.set(14.5, 0.45, 11);
      roof.position.set(0, 5.2, 0);
      const stripe = new THREE.Mesh(sharedUnitBoxGeo, matChopNeon);
      stripe.scale.set(14.8, 0.28, 0.35);
      stripe.position.set(0, 5.22, 5.55);
      const stripeBack = new THREE.Mesh(sharedUnitBoxGeo, matChopHazard);
      stripeBack.scale.set(14.8, 0.22, 0.35);
      stripeBack.position.set(0, 5.22, -5.55);
      cs.add(pad, roof, stripe, stripeBack);

      for (const px of [-6.8, 6.8]) {
        for (const pz of [-5.0, 5.0]) {
          const pillar = new THREE.Mesh(sharedUnitBoxGeo, matSteelDark);
          pillar.scale.set(0.55, 5.0, 0.55);
          pillar.position.set(px, 2.7, pz);
          cs.add(pillar);
        }
      }
      // Tire stacks & oil barrels for gritty GTA Chop Shop look
      for (let t = 0; t < 4; t++) {
        const tire = new THREE.Mesh(chopTireGeo, matChopTire);
        tire.position.set(-8.6, 0.4 + t * 0.3, -4.2);
        cs.add(tire);
      }
      for (const [bxB, bzB, colMat] of [
        [8.6, -4.2, matHydrant],
        [8.6, -3.2, matChopHazard],
        [-8.6, 4.2, matAtmTrim],
      ] as [number, number, THREE.Material][]) {
        const barrel = new THREE.Mesh(chopBarrelGeo, colMat);
        barrel.position.set(bxB, 0.74, bzB);
        cs.add(barrel);
      }
      const sign = new THREE.Mesh(sharedSmallSignGeo, signMaterials[7]);
      sign.scale.set(1.6, 1.4, 1);
      sign.position.set(0, 6.2, 5.55);
      cs.add(sign);
      cs.position.set(CHOP_SHOP_POS.x, 0, CHOP_SHOP_POS.z);
      cg.add(cs);
    }

    // Specialized Landmarks inside their respective chunks
    if (ch.hasParkCore) {
      // Crisp light-stone outer promenade sidewalk border framing Central Park flush to surrounding avenue curbs
      const parkPromenadeGeo = new THREE.BoxGeometry(229, 0.12, 229);
      const parkPromenadeMat = makeCityMat({ color: 0xd9d6ce, roughness: 0.88 });
      const parkPromenade = new THREE.Mesh(parkPromenadeGeo, parkPromenadeMat);
      parkPromenade.position.set(64, 0.01, -320);
      cg.add(parkPromenade);
      disposables.push(parkPromenadeGeo);

      // Seamless Central Park lawn cleanly inside the stone wall perimeter (lightweight drawn grass tufts & flowers!)
      const parkGrassGeo = new THREE.PlaneGeometry(225, 225);
      const parkGrassMat = makeCityMat({ map: textures.parkGrassTile, color: 0xffffff, roughness: 0.94 });
      disposables.push(parkGrassGeo);
      const grass = new THREE.Mesh(parkGrassGeo, parkGrassMat);
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(64, 0.075, -320);
      grass.receiveShadow = false;
      cg.add(grass);

      // Warm gravel walking footpaths (never car streets) connecting cleanly to the gates
      const pathMat = makeCityMat({ color: 0xc2b280, roughness: 0.9 });
      const pathH = new THREE.Mesh(new THREE.PlaneGeometry(228, 6), pathMat);
      pathH.rotation.x = -Math.PI / 2;
      pathH.position.set(64, 0.085, -320);
      const pathV = new THREE.Mesh(new THREE.PlaneGeometry(6, 228), pathMat);
      pathV.rotation.x = -Math.PI / 2;
      pathV.position.set(0, 0.085, -320);
      const lakeMat = makeCityMat({ color: 0x0e7490, roughness: 0.14, metalness: 0.45 });
      const lakeRimMat = makeCityMat({ color: 0xbcb39f, roughness: 0.85 });
      const lake = new THREE.Mesh(new THREE.CircleGeometry(PARK_LAKE_RADIUS, 32), lakeMat);
      lake.rotation.x = -Math.PI / 2;
      lake.position.set(PARK_LAKE_CX, 0.095, PARK_LAKE_CZ);
      const lakeRim = new THREE.Mesh(new THREE.RingGeometry(PARK_LAKE_RADIUS - 0.6, PARK_LAKE_RADIUS + 1.8, 36), lakeRimMat);
      lakeRim.rotation.x = -Math.PI / 2;
      lakeRim.position.set(PARK_LAKE_CX, 0.1, PARK_LAKE_CZ);

      // Real-life Central Park Beaux-Arts perimeter: low limestone wall + ornamental wrought-iron picket fence + stone lantern gate piers
      const wallStoneMat = makeCityMat({ color: 0xcfc7b8, roughness: 0.86 });
      const wallCapMat = makeCityMat({ color: 0xe6e0d4, roughness: 0.78 });
      const fenceIronMat = makeCityMat({ color: 0x1e2530, roughness: 0.42, metalness: 0.72 });
      const gateGlobeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
      disposables.push(gateGlobeMat);

      const picketEntries: { x: number; z: number }[] = [];
      const pillarEntries: { x: number; z: number; isGate: boolean }[] = [];
      const wallBaseEntries: { x: number; z: number; sx: number; sz: number }[] = [];

      const pierSet = new Set<string>();
      const addPier = (x: number, z: number, isGate: boolean) => {
        const key = `${x.toFixed(1)}_${z.toFixed(1)}`;
        if (pierSet.has(key)) return;
        pierSet.add(key);
        pillarEntries.push({ x, z, isGate });
      };

      for (const seg of parkWallSegments) {
        const isHoriz = Math.abs(seg.z2 - seg.z1) < 0.01;
        const len = isHoriz ? Math.abs(seg.x2 - seg.x1) : Math.abs(seg.z2 - seg.z1);
        const mx = (seg.x1 + seg.x2) * 0.5;
        const mz = (seg.z1 + seg.z2) * 0.5;
        wallBaseEntries.push({
          x: mx,
          z: mz,
          sx: isHoriz ? len : 0.62,
          sz: isHoriz ? 0.62 : len,
        });

        // Stone gate piers at both ends of every wall segment (gate openings + corners)
        addPier(seg.x1, seg.z1, true);
        addPier(seg.x2, seg.z2, true);

        // Ornamental vertical iron pickets every 2.0m + intermediate stone pilasters every 24m
        const steps = Math.max(2, Math.floor(len / 2.0));
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const px = seg.x1 + (seg.x2 - seg.x1) * t;
          const pz = seg.z1 + (seg.z2 - seg.z1) * t;
          const distFromStart = len * t;
          const distFromEnd = len * (1 - t);
          if (distFromStart > 12 && distFromEnd > 12 && Math.abs((distFromStart % 24) - 12) < 1.0) {
            addPier(px, pz, false);
          } else {
            picketEntries.push({ x: px, z: pz });
          }
        }
      }

      const dummy = new THREE.Object3D();
      // 1. Stone wall base + coping cap + horizontal wrought-iron top & bottom rails
      const segCount = wallBaseEntries.length;
      const wallBaseInst = new THREE.InstancedMesh(sharedUnitBoxGeo, wallStoneMat, segCount);
      const wallCapInst = new THREE.InstancedMesh(sharedUnitBoxGeo, wallCapMat, segCount);
      const railTopInst = new THREE.InstancedMesh(sharedUnitBoxGeo, fenceIronMat, segCount);
      const railMidInst = new THREE.InstancedMesh(sharedUnitBoxGeo, fenceIronMat, segCount);
      for (let i = 0; i < segCount; i++) {
        const w = wallBaseEntries[i];
        dummy.position.set(w.x, 0.42, w.z);
        dummy.scale.set(w.sx, 0.72, w.sz);
        dummy.updateMatrix();
        wallBaseInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(w.x, 0.85, w.z);
        dummy.scale.set(w.sx > w.sz ? w.sx + 0.14 : 0.78, 0.15, w.sz > w.sx ? w.sz + 0.14 : 0.78);
        dummy.updateMatrix();
        wallCapInst.setMatrixAt(i, dummy.matrix);

        const railW = w.sx > w.sz ? w.sx : 0.1;
        const railD = w.sz > w.sx ? w.sz : 0.1;
        dummy.position.set(w.x, 1.66, w.z);
        dummy.scale.set(railW, 0.09, railD);
        dummy.updateMatrix();
        railTopInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(w.x, 1.18, w.z);
        dummy.scale.set(railW, 0.07, railD);
        dummy.updateMatrix();
        railMidInst.setMatrixAt(i, dummy.matrix);
      }
      wallBaseInst.instanceMatrix.needsUpdate = true;
      wallCapInst.instanceMatrix.needsUpdate = true;
      railTopInst.instanceMatrix.needsUpdate = true;
      railMidInst.instanceMatrix.needsUpdate = true;
      cg.add(wallBaseInst, wallCapInst, railTopInst, railMidInst);

      // 2. Slender wrought-iron vertical pickets & ornamental spear finials (1 draw call each!)
      const picketGeo = new THREE.BoxGeometry(0.08, 0.92, 0.08);
      const finialGeo = new THREE.OctahedronGeometry(0.11, 0);
      disposables.push(picketGeo, finialGeo);
      const picketInst = new THREE.InstancedMesh(picketGeo, fenceIronMat, picketEntries.length);
      const finialInst = new THREE.InstancedMesh(finialGeo, fenceIronMat, picketEntries.length);
      for (let i = 0; i < picketEntries.length; i++) {
        const p = picketEntries[i];
        dummy.position.set(p.x, 1.38, p.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        picketInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, 1.88, p.z);
        dummy.scale.set(0.7, 1.35, 0.7);
        dummy.updateMatrix();
        finialInst.setMatrixAt(i, dummy.matrix);
      }
      picketInst.instanceMatrix.needsUpdate = true;
      finialInst.instanceMatrix.needsUpdate = true;
      cg.add(picketInst, finialInst);

      // 3. Carved stone gate piers, pilasters & warm lantern globes
      const gatePiers = pillarEntries.filter((p) => p.isGate);
      const pierInst = new THREE.InstancedMesh(sharedUnitBoxGeo, wallStoneMat, pillarEntries.length);
      const pierCapInst = new THREE.InstancedMesh(sharedUnitBoxGeo, wallCapMat, pillarEntries.length);
      for (let i = 0; i < pillarEntries.length; i++) {
        const p = pillarEntries[i];
        const w = p.isGate ? 1.35 : 0.92;
        const h = p.isGate ? 2.45 : 1.98;
        dummy.position.set(p.x, h * 0.5 + 0.06, p.z);
        dummy.scale.set(w, h, w);
        dummy.updateMatrix();
        pierInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, h + 0.16, p.z);
        dummy.scale.set(w + 0.24, 0.22, w + 0.24);
        dummy.updateMatrix();
        pierCapInst.setMatrixAt(i, dummy.matrix);
      }
      pierInst.instanceMatrix.needsUpdate = true;
      pierCapInst.instanceMatrix.needsUpdate = true;
      cg.add(pierInst, pierCapInst);

      const globeGeo = new THREE.SphereGeometry(0.28, 8, 6);
      disposables.push(globeGeo);
      const globeInst = new THREE.InstancedMesh(globeGeo, gateGlobeMat, gatePiers.length);
      for (let i = 0; i < gatePiers.length; i++) {
        const g = gatePiers[i];
        dummy.position.set(g.x, 2.86, g.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        globeInst.setMatrixAt(i, dummy.matrix);
      }
      globeInst.instanceMatrix.needsUpdate = true;
      cg.add(globeInst);

      // Curved Central Park Bow Bridge matching getParkBridgeDeckHeight() exactly!
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(PARK_LAKE_CX, 0, PARK_LAKE_CZ);
      const ironMat = makeCityMat({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.55 });
      const stonePierMat = makeCityMat({ color: 0xd6d3c9, roughness: 0.84 });
      const deckWoodMat = makeCityMat({ color: 0x9c6644, roughness: 0.78 });
      const lampGlobeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

      const sampleBridgeY = (dx: number) => {
        const t = dx / PARK_BRIDGE_HALF_SPAN;
        return 0.08 + PARK_BRIDGE_ARCH_H * Math.pow(Math.cos(t * Math.PI * 0.5), 1.35);
      };

      // Sculpted curved wooden deck + underside cream-iron arch shell
      const segs = 28;
      const deckShape = new THREE.Shape();
      deckShape.moveTo(-PARK_BRIDGE_HALF_SPAN, sampleBridgeY(-PARK_BRIDGE_HALF_SPAN));
      for (let s = 1; s <= segs; s++) {
        const dx = -PARK_BRIDGE_HALF_SPAN + (s / segs) * (PARK_BRIDGE_HALF_SPAN * 2);
        deckShape.lineTo(dx, sampleBridgeY(dx));
      }
      for (let s = segs; s >= 0; s--) {
        const dx = -PARK_BRIDGE_HALF_SPAN + (s / segs) * (PARK_BRIDGE_HALF_SPAN * 2);
        const thick = 0.42 + (1 - Math.abs(dx) / PARK_BRIDGE_HALF_SPAN) * 0.35;
        deckShape.lineTo(dx, sampleBridgeY(dx) - thick);
      }
      deckShape.closePath();

      const deckDepth = PARK_BRIDGE_HALF_W * 2;
      const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
        depth: deckDepth,
        bevelEnabled: false,
      });
      deckGeo.translate(0, 0, -PARK_BRIDGE_HALF_W);
      deckGeo.computeVertexNormals();
      const deckMesh = new THREE.Mesh(deckGeo, deckWoodMat);
      bridgeGroup.add(deckMesh);
      disposables.push(deckGeo);

      // Curved structural iron arch ribs & handrails on both sides
      const archCurvePts: THREE.Vector3[] = [];
      const railCurvePts: THREE.Vector3[] = [];
      for (let s = 0; s <= segs; s++) {
        const dx = -PARK_BRIDGE_HALF_SPAN + (s / segs) * (PARK_BRIDGE_HALF_SPAN * 2);
        const dy = sampleBridgeY(dx);
        archCurvePts.push(new THREE.Vector3(dx, dy - 0.32, 0));
        railCurvePts.push(new THREE.Vector3(dx, dy + 1.05, 0));
      }
      const archCurve = new THREE.CatmullRomCurve3(archCurvePts);
      const railCurve = new THREE.CatmullRomCurve3(railCurvePts);
      const archTubeGeo = new THREE.TubeGeometry(archCurve, 28, 0.24, 6, false);
      const railTubeGeo = new THREE.TubeGeometry(railCurve, 28, 0.1, 6, false);
      const balusterGeo = new THREE.BoxGeometry(0.12, 1.08, 0.12);
      disposables.push(archTubeGeo, railTubeGeo, balusterGeo);

      for (const side of [-1, 1]) {
        const rz = side * (PARK_BRIDGE_HALF_W - 0.12);
        const archRib = new THREE.Mesh(archTubeGeo, ironMat);
        archRib.position.z = rz;
        const rail = new THREE.Mesh(railTubeGeo, ironMat);
        rail.position.z = rz;
        bridgeGroup.add(archRib, rail);

        // Slender vertical railing posts along the curve (every ~4.5m -> low draw calls)
        for (let dx = -PARK_BRIDGE_HALF_SPAN + 2; dx <= PARK_BRIDGE_HALF_SPAN - 2; dx += 4.5) {
          const post = new THREE.Mesh(balusterGeo, ironMat);
          post.position.set(dx, sampleBridgeY(dx) + 0.52, rz);
          bridgeGroup.add(post);
        }

        // Stone approach piers with warm ornamental lamp globes at both ends
        for (const endX of [-PARK_BRIDGE_HALF_SPAN + 0.4, PARK_BRIDGE_HALF_SPAN - 0.4]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 1.2), stonePierMat);
          pier.position.set(endX, 0.9, rz);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), lampGlobeMat);
          globe.position.set(endX, 2.08, rz);
          bridgeGroup.add(pier, globe);
        }

        // Extra warm handrail lantern globes glowing across the curved Bow Bridge arch
        for (const archX of [-18, -6, 6, 18]) {
          const railGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), lampGlobeMat);
          railGlobe.position.set(archX, sampleBridgeY(archX) + 1.28, rz);
          bridgeGroup.add(railGlobe);
        }
      }
      disposables.push(lampGlobeMat);

      const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(11, 12, 1.2, 16), matRoofDetail);
      fountainRim.position.set(0, 0.6, -256);
      const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 0.9, 16), lakeMat);
      fountainWater.position.set(0, 0.82, -256);
      const fountainPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 4.8, 10), matGarageDoor);
      fountainPillar.position.set(0, 2.5, -256);
      cg.add(pathH, pathV, lake, lakeRim, bridgeGroup, fountainRim, fountainWater, fountainPillar);

      // Extra Central Park Atmospheric Lights: Fountain Ring, Lake Shoreline Bollards, Bridge Halos & Ground Pools
      const parkGlowCoords: number[] = [];
      const parkPoolPositions: [number, number, number][] = []; // [x, z, scale]
      const parkLanternPostGeo = new THREE.CylinderGeometry(0.11, 0.16, 2.6, 6);
      const parkLanternGlobeGeo = new THREE.SphereGeometry(0.34, 8, 6);
      const parkPedestalGeo = new THREE.BoxGeometry(0.75, 1.35, 0.75);
      disposables.push(parkLanternPostGeo, parkLanternGlobeGeo, parkPedestalGeo);

      // Gate pier lantern halos around Central Park perimeter
      for (const gp of gatePiers) {
        parkGlowCoords.push(gp.x, 3.0, gp.z);
        parkPoolPositions.push([gp.x, gp.z, 10]);
      }

      // 8 Stone pedestal lantern globes framing Bethesda Fountain
      const fountainPostInst = new THREE.InstancedMesh(parkPedestalGeo, wallStoneMat, 8);
      const fountainGlobeInst = new THREE.InstancedMesh(parkLanternGlobeGeo, lampBulbMat, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fx = Math.cos(a) * 13.4;
        const fz = -256 + Math.sin(a) * 13.4;
        dummy.position.set(fx, 0.68, fz);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fountainPostInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(fx, 1.62, fz);
        dummy.scale.setScalar(1.08);
        dummy.updateMatrix();
        fountainGlobeInst.setMatrixAt(i, dummy.matrix);

        parkGlowCoords.push(fx, 1.72, fz);
      }
      fountainPostInst.instanceMatrix.needsUpdate = true;
      fountainGlobeInst.instanceMatrix.needsUpdate = true;
      // Top fountain halo
      parkGlowCoords.push(0, 5.2, -256);
      parkPoolPositions.push([0, -256, 36]);
      cg.add(fountainPostInst, fountainGlobeInst);

      // 12 Vintage shoreline lamps encircling Central Park Lake (skipping Bow Bridge decks)
      const lakeLampCoords: [number, number][] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const lx = PARK_LAKE_CX + Math.cos(a) * (PARK_LAKE_RADIUS + 2.4);
        const lz = PARK_LAKE_CZ + Math.sin(a) * (PARK_LAKE_RADIUS + 2.4);
        // Leave clear gap for Bow Bridge approaches (east/west)
        if (Math.abs(lz - PARK_LAKE_CZ) < 6.5) continue;
        lakeLampCoords.push([lx, lz]);
      }
      if (lakeLampCoords.length > 0) {
        const lakePostInst = new THREE.InstancedMesh(parkLanternPostGeo, matPoleDark, lakeLampCoords.length);
        const lakeGlobeInst = new THREE.InstancedMesh(parkLanternGlobeGeo, lampBulbMat, lakeLampCoords.length);
        lakeLampCoords.forEach(([lx, lz], idx) => {
          dummy.position.set(lx, 1.32, lz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lakePostInst.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(lx, 2.86, lz);
          dummy.scale.setScalar(1.0);
          dummy.updateMatrix();
          lakeGlobeInst.setMatrixAt(idx, dummy.matrix);

          parkGlowCoords.push(lx, 2.95, lz);
          parkPoolPositions.push([lx, lz, 14]);
        });
        lakePostInst.instanceMatrix.needsUpdate = true;
        lakeGlobeInst.instanceMatrix.needsUpdate = true;
        cg.add(lakePostInst, lakeGlobeInst);
      }

      // Bow Bridge arch glow halos
      for (const side of [-1, 1]) {
        const rz = PARK_LAKE_CZ + side * (PARK_BRIDGE_HALF_W - 0.12);
        for (const archX of [-PARK_BRIDGE_HALF_SPAN + 0.4, -18, -6, 6, 18, PARK_BRIDGE_HALF_SPAN - 0.4]) {
          const gy =
            Math.abs(archX) > 20
              ? 2.15
              : sampleBridgeY(archX) + 1.35;
          parkGlowCoords.push(PARK_LAKE_CX + archX, gy, rz);
        }
      }

      // Feirinha Central Park corner light pools & festoon halos
      parkPoolPositions.push(
        [-22, -223, 24],
        [0, -223, 28],
        [22, -223, 24],
        [0, -208, 22],
        [0, -320, 26],
        [-36, -320, 18],
        [120, -320, 18],
        [0, -370, 18],
        [0, -405, 18],
      );
      for (let i = 0; i < 6; i++) {
        const sx = (i - 2.5) * 11.5;
        const sz = i % 2 === 0 ? -217 : -229;
        parkGlowCoords.push(sx, 3.0, sz);
      }

      if (tier !== 'low') {
        const parkGlowGeo = new THREE.BufferGeometry();
        parkGlowGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(new Float32Array(parkGlowCoords), 3),
        );
        disposables.push(parkGlowGeo);
        const parkGlowPoints = new THREE.Points(parkGlowGeo, lampGlowMat);
        parkGlowPoints.frustumCulled = true;
        cg.add(parkGlowPoints);

        // Soft baked warm additive ground light pools (1 draw call!)
        const poolGeo = new THREE.PlaneGeometry(1, 1);
        poolGeo.rotateX(-Math.PI / 2);
        disposables.push(poolGeo);
        const poolInst = new THREE.InstancedMesh(poolGeo, parkGroundPoolMat, parkPoolPositions.length);
        parkPoolPositions.forEach(([px, pz, sc], idx) => {
          dummy.position.set(px, 0.135, pz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, 1, sc);
          dummy.updateMatrix();
          poolInst.setMatrixAt(idx, dummy.matrix);
        });
        poolInst.instanceMatrix.needsUpdate = true;
        poolInst.computeBoundingSphere();
        cg.add(poolInst);
      }

      // Feirinha Central Park — COMPLETE artisanal market plaza tucked cleanly inside the Grand South Gate!
      const fairPlazaMat = makeCityMat({ color: 0xd6cfc2, roughness: 0.88 });
      const fairPlaza = new THREE.Mesh(new THREE.BoxGeometry(78, 0.14, 30), fairPlazaMat);
      fairPlaza.position.set(0, 0.04, -223);
      fairPlaza.receiveShadow = false;
      cg.add(fairPlaza);

      // Decorative brick border strips around the market plaza
      const borderMat = makeCityMat({ color: 0x9c6e44, roughness: 0.9 });
      const borderN = new THREE.Mesh(new THREE.BoxGeometry(78.8, 0.18, 0.9), borderMat);
      borderN.position.set(0, 0.06, -238);
      const borderS = new THREE.Mesh(new THREE.BoxGeometry(78.8, 0.18, 0.9), borderMat);
      borderS.position.set(0, 0.06, -208);
      cg.add(borderN, borderS);

      // Complete wooden entrance archway supporting double-sided "FEIRINHA CENTRAL PARK" signboard!
      const archPostGeo = new THREE.BoxGeometry(0.65, 7.6, 0.65);
      const archBeamGeo = new THREE.BoxGeometry(20.6, 0.65, 0.8);
      const fairPostMat = makeCityMat({ color: 0x5c3416, roughness: 0.86 });
      const archPostL = new THREE.Mesh(archPostGeo, fairPostMat);
      archPostL.position.set(-9.6, 3.8, -207.8);
      archPostL.castShadow = false;
      const archPostR = new THREE.Mesh(archPostGeo, fairPostMat);
      archPostR.position.set(9.6, 3.8, -207.8);
      archPostR.castShadow = false;
      const archTop = new THREE.Mesh(archBeamGeo, fairPostMat);
      archTop.position.set(0, 7.55, -207.8);
      const signBack = new THREE.Mesh(new THREE.BoxGeometry(18.6, 4.6, 0.36), fairPostMat);
      signBack.position.set(0, 5.2, -207.8);
      const fairSignFront = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.2), signMaterials[14]);
      fairSignFront.position.set(0, 5.2, -207.6);
      const fairSignBackFace = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.2), signMaterials[14]);
      fairSignBackFace.position.set(0, 5.2, -208.0);
      fairSignBackFace.rotation.y = Math.PI;
      cg.add(archPostL, archPostR, archTop, signBack, fairSignFront, fairSignBackFace);

      // 6 fully built market stalls (4 sturdy posts, tablecloth, striped canopy, lantern, stacked produce & flowers!)
      const fairColors = [0xef4444, 0xfacc15, 0x10b981, 0x3b82f6, 0xf97316, 0xec4899];
      const goodPalettes = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316, 0xc084fc, 0xfb7185];
      const fairLanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const fairClothMat = makeCityMat({ color: 0xfef9ec, roughness: 0.85 });
      const stallPostGeo = new THREE.CylinderGeometry(0.11, 0.12, 3.15, 6);
      const stallCrateGeo = new THREE.BoxGeometry(1.15, 0.42, 0.82);
      const stallProduceGeo = new THREE.SphereGeometry(0.22, 6, 5);
      disposables.push(fairLanternMat, stallPostGeo, stallCrateGeo, stallProduceGeo);

      const stallCenters: [number, number][] = [];
      for (let s = 0; s < 6; s++) {
        const sx = (s - 2.5) * 11.5;
        const sz = s % 2 === 0 ? -217 : -229;
        stallCenters.push([sx, sz]);

        const stall = new THREE.Group();
        const table = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.92, 2.2), matWood);
        table.position.set(0, 0.46, 0);
        table.castShadow = false;
        table.receiveShadow = false;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.1, 2.32), fairClothMat);
        cloth.position.set(0, 0.94, 0);

        // 4 sturdy corner wooden posts grounded into the plaza
        for (const px of [-2.4, 2.4]) {
          for (const pz of [-0.95, 0.95]) {
            const p = new THREE.Mesh(stallPostGeo, fairPostMat);
            p.position.set(px, 1.58, pz);
            stall.add(p);
          }
        }
        // Decorative wooden valance beam & pitched fabric tent roof
        const canopyMat = makeCityMat({ color: fairColors[s % fairColors.length], roughness: 0.72 });
        const valance = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 2.5), canopyMat);
        valance.position.set(0, 3.15, 0);
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.45, 4), canopyMat);
        canopy.rotation.y = Math.PI / 4;
        canopy.scale.set(1.22, 1, 0.74);
        canopy.position.set(0, 3.92, 0);
        canopy.castShadow = false;
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), fairLanternMat);
        lantern.position.set(0, 2.75, 1.15);

        // Colorful produce crates & bouquets displayed across every table
        for (let ci = 0; ci < 3; ci++) {
          const cx = -1.6 + ci * 1.6;
          const crate = new THREE.Mesh(stallCrateGeo, fairPostMat);
          crate.position.set(cx, 1.18, 0);
          stall.add(crate);
          const itemMat = makeCityMat({
            color: goodPalettes[(s + ci) % goodPalettes.length],
            roughness: 0.55,
          });
          for (const ox of [-0.28, 0, 0.28]) {
            for (const oz of [-0.16, 0.16]) {
              const item = new THREE.Mesh(stallProduceGeo, itemMat);
              item.position.set(cx + ox, 1.45, oz);
              stall.add(item);
            }
          }
        }

        // Front-side wooden display basket leaning next to stall
        const floorCrate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.8), matWood);
        floorCrate.position.set(1.85, 0.28, 1.55);
        const floorItem = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 6, 5),
          makeCityMat({ color: goodPalettes[(s + 2) % goodPalettes.length], roughness: 0.55 }),
        );
        floorItem.position.set(1.85, 0.65, 1.55);

        stall.add(table, cloth, valance, canopy, lantern, floorCrate, floorItem);
        stall.position.set(sx, 0.08, sz);
        cg.add(stall);
      }

      // Warm overhead festoon string-light cables connecting all market stalls!
      const bulbGeoFair = new THREE.SphereGeometry(0.16, 6, 5);
      const wireMat = makeCityMat({ color: 0x1e293b, roughness: 0.8 });
      disposables.push(bulbGeoFair);
      for (let i = 0; i < stallCenters.length - 1; i++) {
        const [x1, z1] = stallCenters[i];
        const [x2, z2] = stallCenters[i + 1];
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x1, 3.2, z1),
          new THREE.Vector3((x1 + x2) * 0.5, 2.75, (z1 + z2) * 0.5),
          new THREE.Vector3(x2, 3.2, z2),
        ]);
        const wireGeo = new THREE.TubeGeometry(curve, 10, 0.03, 4, false);
        cg.add(new THREE.Mesh(wireGeo, wireMat));
        disposables.push(wireGeo);
        for (let b = 1; b <= 4; b++) {
          const pt = curve.getPoint(b / 5);
          const bulb = new THREE.Mesh(bulbGeoFair, fairLanternMat);
          bulb.position.copy(pt);
          cg.add(bulb);
        }
      }

      // 4 cozy park benches & wooden flower barrel planters framing the fairground
      const barrelGeo = new THREE.CylinderGeometry(0.55, 0.48, 0.72, 8);
      const bushGeo = new THREE.SphereGeometry(0.55, 7, 6);
      const flowerMatA = makeCityMat({ color: 0xec4899, roughness: 0.7 });
      const flowerMatB = makeCityMat({ color: 0x22c55e, roughness: 0.8 });
      disposables.push(barrelGeo, bushGeo);
      for (const bxP of [-35.5, 35.5]) {
        for (const bzP of [-212, -234]) {
          const barrel = new THREE.Mesh(barrelGeo, fairPostMat);
          barrel.position.set(bxP, 0.44, bzP);
          const leaves = new THREE.Mesh(bushGeo, flowerMatB);
          leaves.position.set(bxP, 0.96, bzP);
          const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), flowerMatA);
          blossom.position.set(bxP, 1.38, bzP);
          cg.add(barrel, leaves, blossom);
        }
      }
      for (const bxP of [-24, 24]) {
        for (const bzP of [-235.5]) {
          const bench = new THREE.Mesh(benchGeo, matWood);
          bench.position.set(bxP, 0.42, bzP);
          cg.add(bench);
        }
      }
    }

    if (ch.hasBeachCore) {
      const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 1.82, 0.36, 16), matWood);
      boardwalk.position.set(0, 0.22, 540);
      const beachPier = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 196), matWood);
      beachPier.position.set(0, 0.34, 646);
      const pilingGeo = new THREE.CylinderGeometry(0.45, 0.48, 2.2, 6);
      for (const px of [-8.8, 8.8]) {
        for (const pz of [580, 610, 640, 670, 700, 730]) {
          const post = new THREE.Mesh(pilingGeo, matWood);
          post.position.set(px, -0.7, pz);
          cg.add(post);
        }
      }
      const beachSignGeo = new THREE.PlaneGeometry(16, 4);
      cg.add(boardwalk, beachPier);

      // 3 Grand Boardwalk Beach Entrance Gates ("três portas para entrada da praia") with open wide access!
      const gateCreamMat = makeCityMat({ color: 0xf8f4e8, roughness: 0.72 });
      const gateTealMat = makeCityMat({ color: 0x0f766e, roughness: 0.68 });
      const gateTimberMat = makeCityMat({ color: 0x8b6239, roughness: 0.85 });
      const gatePillarGeo = new THREE.BoxGeometry(2.1, 8.2, 2.1);
      const gateCapGeo = new THREE.BoxGeometry(2.8, 0.75, 2.8);
      const gateBeamGeo = new THREE.BoxGeometry(28.0, 1.35, 1.85);
      const gateTrimGeo = new THREE.BoxGeometry(29.2, 0.45, 2.2);
      const gateGlobeGeo = new THREE.SphereGeometry(0.55, 8, 6);
      const railPostGeo = new THREE.BoxGeometry(0.32, 1.25, 0.32);
      const makeGateSignMat = (title: string, subtitle: string, bg: string) => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 128;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 512, 128);
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 6;
          ctx.strokeRect(8, 8, 496, 112);
          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 44px sans-serif';
          ctx.fillText(title, 256, 48);
          ctx.fillStyle = '#fde68a';
          ctx.font = '700 24px sans-serif';
          ctx.fillText(subtitle, 256, 92);
        }
        const t = new THREE.CanvasTexture(c);
        const m = new THREE.MeshBasicMaterial({ map: t });
        disposables.push(t, m);
        return m;
      };
      disposables.push(beachSignGeo, gatePillarGeo, gateCapGeo, gateBeamGeo, gateTrimGeo, gateGlobeGeo, railPostGeo);

      const gates: { x: number; title: string; subtitle: string; bg: string }[] = [
        { x: -256, title: 'PRAIA OESTE', subtitle: 'CALÇADÃO · ACESSO 01', bg: '#0f4c5c' },
        { x: 0, title: 'PRAIA DE CONEY', subtitle: 'ENTRADA PRINCIPAL · PÍER', bg: '#0f766e' },
        { x: 256, title: 'PRAIA LESTE', subtitle: 'DUNAS & QUIOSQUES · ACESSO 03', bg: '#155e75' },
      ];
      for (const gt of gates) {
        const gGroup = new THREE.Group();
        gGroup.position.set(gt.x, 0, 540);
        for (const side of [-1, 1]) {
          const px = side * 12.6;
          const pillar = new THREE.Mesh(gatePillarGeo, gateCreamMat);
          pillar.position.set(px, 4.1, 0);
          const plinth = new THREE.Mesh(gateCapGeo, gateTimberMat);
          plinth.position.set(px, 0.45, 0);
          const cap = new THREE.Mesh(gateCapGeo, gateTealMat);
          cap.position.set(px, 8.45, 0);
          const globe = new THREE.Mesh(gateGlobeGeo, lampBulbMat);
          globe.position.set(px, 9.35, 0);
          gGroup.add(pillar, plinth, cap, globe);
        }
        const beam = new THREE.Mesh(gateBeamGeo, gateTimberMat);
        beam.position.set(0, 8.2, 0);
        const topTrim = new THREE.Mesh(gateTrimGeo, gateCreamMat);
        topTrim.position.set(0, 9.05, 0);
        const signMat = makeGateSignMat(gt.title, gt.subtitle, gt.bg);
        const signFront = new THREE.Mesh(beachSignGeo, signMat);
        signFront.position.set(0, 8.2, 1.0);
        const signBack = new THREE.Mesh(beachSignGeo, signMat);
        signBack.position.set(0, 8.2, -1.0);
        signBack.rotation.y = Math.PI;
        gGroup.add(beam, topTrim, signFront, signBack);
        cg.add(gGroup);
      }

      // Decorative low coastal boardwalk railings between the 3 entrance portals (with clean 28m openings at each gate!)
      const railSegments: [number, number][] = [
        [-704, -271],
        [-241, -15],
        [15, 241],
        [271, 704],
      ];
      for (const [x1, x2] of railSegments) {
        const len = x2 - x1;
        const cx = (x1 + x2) * 0.5;
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.22), gateCreamMat);
        topBar.position.set(cx, 1.25, 532);
        const midBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.18), gateTimberMat);
        midBar.position.set(cx, 0.78, 532);
        cg.add(topBar, midBar);
        for (let px = x1; px <= x2; px += 12) {
          const post = new THREE.Mesh(railPostGeo, gateCreamMat);
          post.position.set(px, 0.72, 532);
          cg.add(post);
        }
      }

      for (const ltx of [-72, 128]) {
        const lgStilt = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 4.2), matWood);
        lgStilt.position.set(ltx, 1.1, 616);
        const lgTower = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 5.2), matGarageDoor);
        lgTower.position.set(ltx, 3.6, 616);
        const lgRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), matHydrant);
        lgRoof.position.set(ltx, 6.2, 616);
        lgRoof.rotation.y = Math.PI / 4;
        cg.add(lgStilt, lgTower, lgRoof);
      }

      const hullMat = makeCityMat({ color: 0xf8fafc, roughness: 0.4 });
      const sailMat = makeCityMat({ color: 0xfef08a, roughness: 0.6 });
      for (const [bxBoat, bzBoat] of [[-190, 815], [180, 840], [-40, 860]]) {
        const boatG = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.2, 3.6), hullMat);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 12, 6), matWood);
        mast.position.y = 6.5;
        const sail = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9.5, 3), sailMat);
        sail.position.set(0, 6.8, 0.8);
        sail.scale.set(0.15, 1, 1);
        boatG.add(hull, mast, sail);
        boatG.position.set(bxBoat, -1.2, bzBoat);
        boatG.rotation.y = bxBoat > 0 ? -0.4 : 0.45;
        cg.add(boatG);
      }
    }

    if (ch.hasBrooklynBridge) {
      const stoneMat = makeCityMat({ color: 0xc2baa6, roughness: 0.88 });
      const darkStoneMat = makeCityMat({ color: 0x8b8372, roughness: 0.92 });
      const asphaltMat = makeCityMat({ color: 0x26292f, roughness: 0.9 });
      const walkwayMat = makeCityMat({ color: 0x9c6e44, roughness: 0.88 });
      const steelMat = makeCityMat({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
      const cableMat = makeCityMat({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.78 });
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const portalMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      disposables.push(stripeMat, lampMat, portalMat);

      const bridgeStart = 734;
      const bridgeEnd = 964;
      const bLen = bridgeEnd - bridgeStart;
      const segs = 38;

      // Arched extruded bridge deck matching getBrooklynBridgeDeckHeight exactly!
      const deckShape = new THREE.Shape();
      for (let i = 0; i <= segs; i++) {
        const bx = bridgeStart + (bLen * i) / segs;
        const by = getBrooklynBridgeDeckHeight(bx, BROOKLYN_BRIDGE_Z) ?? 0;
        if (i === 0) deckShape.moveTo(bx, by);
        else deckShape.lineTo(bx, by);
      }
      for (let i = segs; i >= 0; i--) {
        const bx = bridgeStart + (bLen * i) / segs;
        const by = (getBrooklynBridgeDeckHeight(bx, BROOKLYN_BRIDGE_Z) ?? 0) - 1.5;
        deckShape.lineTo(bx, by);
      }
      deckShape.closePath();

      const underDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
        depth: BROOKLYN_BRIDGE_HALF_W * 2 + 1.6,
        bevelEnabled: false,
      });
      underDeckGeo.translate(0, 0, BROOKLYN_BRIDGE_Z - BROOKLYN_BRIDGE_HALF_W - 0.8);
      const underDeck = new THREE.Mesh(underDeckGeo, stoneMat);
      underDeck.receiveShadow = false;
      cg.add(underDeck);
      disposables.push(underDeckGeo);

      // Roadway surface, wooden promenade strips, dashed yellow center line & steel guardrails
      const roadStripGeo = new THREE.BoxGeometry(bLen / segs + 0.3, 0.16, BROOKLYN_BRIDGE_HALF_W * 2 - 2.6);
      const boardGeo = new THREE.BoxGeometry(bLen / segs + 0.3, 0.24, 1.45);
      const dashGeo = new THREE.BoxGeometry(3.2, 0.08, 0.26);
      const railGeo = new THREE.BoxGeometry(bLen / segs + 0.3, 0.24, 0.24);
      const postGeo = new THREE.BoxGeometry(0.24, 1.45, 0.24);
      disposables.push(roadStripGeo, boardGeo, dashGeo, railGeo, postGeo);

      const deckGroup = new THREE.Group();
      for (let i = 0; i < segs; i++) {
        const x1 = bridgeStart + (bLen * i) / segs;
        const x2 = bridgeStart + (bLen * (i + 1)) / segs;
        const xm = (x1 + x2) * 0.5;
        const y1 = getBrooklynBridgeDeckHeight(x1, BROOKLYN_BRIDGE_Z) ?? 0;
        const y2 = getBrooklynBridgeDeckHeight(x2, BROOKLYN_BRIDGE_Z) ?? 0;
        const ym = (y1 + y2) * 0.5;
        const slope = Math.atan2(y2 - y1, x2 - x1);

        const roadSeg = new THREE.Mesh(roadStripGeo, asphaltMat);
        roadSeg.position.set(xm, ym + 0.01, BROOKLYN_BRIDGE_Z);
        roadSeg.rotation.z = slope;
        roadSeg.receiveShadow = false;
        deckGroup.add(roadSeg);

        for (const side of [-1, 1]) {
          const zBoard = BROOKLYN_BRIDGE_Z + side * (BROOKLYN_BRIDGE_HALF_W - 0.8);
          const bw = new THREE.Mesh(boardGeo, walkwayMat);
          bw.position.set(xm, ym + 0.08, zBoard);
          bw.rotation.z = slope;
          deckGroup.add(bw);

          const zRail = BROOKLYN_BRIDGE_Z + side * (BROOKLYN_BRIDGE_HALF_W - 0.05);
          const topRail = new THREE.Mesh(railGeo, steelMat);
          topRail.position.set(xm, ym + 1.32, zRail);
          topRail.rotation.z = slope;
          const midRail = new THREE.Mesh(railGeo, steelMat);
          midRail.position.set(xm, ym + 0.72, zRail);
          midRail.rotation.z = slope;
          deckGroup.add(topRail, midRail);

          if (i % 2 === 0) {
            const p = new THREE.Mesh(postGeo, steelMat);
            p.position.set(xm, ym + 0.75, zRail);
            deckGroup.add(p);
          }
        }
        if (i % 2 === 0) {
          const dash = new THREE.Mesh(dashGeo, stripeMat);
          dash.position.set(xm, ym + 0.11, BROOKLYN_BRIDGE_Z);
          dash.rotation.z = slope;
          deckGroup.add(dash);
        }
      }
      cg.add(deckGroup);

      // Clean sweeping lane curves leading onto Brooklyn Bridge (no overlapping dark slab across the coastal road!)
      const approachGroup = new THREE.Group();

      // Sweeping curved lane guide curves from north & south coastal lanes smoothly into the bridge mouth
      for (const side of [-1, 1]) {
        const curvePts = [
          new THREE.Vector3(716, 0.08, BROOKLYN_BRIDGE_Z + side * 58),
          new THREE.Vector3(718, 0.08, BROOKLYN_BRIDGE_Z + side * 34),
          new THREE.Vector3(722, 0.08, BROOKLYN_BRIDGE_Z + side * 16),
          new THREE.Vector3(729, 0.08, BROOKLYN_BRIDGE_Z + side * 7),
          new THREE.Vector3(738, 0.08, BROOKLYN_BRIDGE_Z + side * 3.5),
        ];
        const curve = new THREE.CatmullRomCurve3(curvePts);
        for (let d = 0; d < 10; d++) {
          const u = d / 9;
          const pt = curve.getPoint(u);
          const tan = curve.getTangent(u);
          const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 0.34), stripeMat);
          dash.position.set(pt.x, pt.y + 0.02, pt.z);
          dash.rotation.y = Math.atan2(-tan.z, tan.x);
          approachGroup.add(dash);
        }
        // Gentle curved corner curb outside the turning radius
        const curbPts = [
          new THREE.Vector3(732, 0.25, BROOKLYN_BRIDGE_Z + side * 28),
          new THREE.Vector3(734, 0.25, BROOKLYN_BRIDGE_Z + side * 18),
          new THREE.Vector3(739, 0.28, BROOKLYN_BRIDGE_Z + side * (BROOKLYN_BRIDGE_HALF_W + 0.9)),
        ];
        const curbGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curbPts), 8, 0.42, 6, false);
        const curbMesh = new THREE.Mesh(curbGeo, stoneMat);
        approachGroup.add(curbMesh);
        disposables.push(curbGeo);
      }
      cg.add(approachGroup);

      // Neo-Gothic Twin Limestone Towers (west & east of midpoint)
      const towerXs = [BROOKLYN_BRIDGE_START_X + 46, BROOKLYN_BRIDGE_END_X - 46];
      const towerH = 54;
      for (const tx of towerXs) {
        const pierBase = new THREE.Mesh(new THREE.BoxGeometry(10.5, 11, 29), darkStoneMat);
        pierBase.position.set(tx, 1.5, BROOKLYN_BRIDGE_Z);
        cg.add(pierBase);

        for (const pzOff of [-10.8, 0, 10.8]) {
          const pillar = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, towerH, pzOff === 0 ? 3.2 : 4.2),
            stoneMat,
          );
          pillar.position.set(tx, towerH * 0.5 + 1, BROOKLYN_BRIDGE_Z + pzOff);
          pillar.castShadow = false;
          pillar.receiveShadow = false;
          cg.add(pillar);
        }
        // Upper stone lintel framing pointed Gothic arches
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.8, 12.5, 27.6), stoneMat);
        lintel.position.set(tx, 46.5, BROOKLYN_BRIDGE_Z);
        lintel.castShadow = false;
        cg.add(lintel);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.2, 29.2), darkStoneMat);
        cornice.position.set(tx, 53.6, BROOKLYN_BRIDGE_Z);
        cornice.castShadow = false;
        cg.add(cornice);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.6, 25.4), stoneMat);
        cap.position.set(tx, 55.8, BROOKLYN_BRIDGE_Z);
        cap.castShadow = false;
        cg.add(cap);

        // Warm aircraft warning lanterns on top of towers
        for (const lz of [-10.8, 10.8]) {
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6), portalMat);
          globe.position.set(tx, 57.6, BROOKLYN_BRIDGE_Z + lz);
          cg.add(globe);
        }

        // Diagonal iconic fan stay cables radiating from tower tops
        for (const dir of [-1, 1]) {
          for (let s = 1; s <= 4; s++) {
            const targetX = tx + dir * (14 + s * 10);
            const targetY = getBrooklynBridgeDeckHeight(targetX, BROOKLYN_BRIDGE_Z) ?? 4;
            for (const sz of [-10.4, 10.4]) {
              const p1 = new THREE.Vector3(tx, 48.5, BROOKLYN_BRIDGE_Z + sz);
              const p2 = new THREE.Vector3(targetX, targetY + 0.5, BROOKLYN_BRIDGE_Z + sz);
              const stayGeo = new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 1, 0.09, 4, false);
              const stayMesh = new THREE.Mesh(stayGeo, cableMat);
              stayMesh.castShadow = false;
              cg.add(stayMesh);
              disposables.push(stayGeo);
            }
          }
        }
      }

      // Main catenary steel suspension cables + vertical suspender cables (instanced)
      const suspenderPts: { x: number; yTop: number; yBot: number; z: number }[] = [];
      for (const side of [-1, 1]) {
        const cz = BROOKLYN_BRIDGE_Z + side * 10.4;
        const westPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const cx = bridgeStart + t * (towerXs[0] - bridgeStart);
          const cy = (getBrooklynBridgeDeckHeight(cx, BROOKLYN_BRIDGE_Z) ?? 0) + 1.2 + Math.pow(t, 1.75) * 44;
          westPts.push(new THREE.Vector3(cx, cy, cz));
        }
        const midPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const cx = towerXs[0] + t * (towerXs[1] - towerXs[0]);
          const u = (t - 0.5) * 2;
          const cy = 12.5 + u * u * 37.5;
          midPts.push(new THREE.Vector3(cx, cy, cz));
          if (i % 1 === 0) {
            suspenderPts.push({
              x: cx,
              yTop: cy,
              yBot: (getBrooklynBridgeDeckHeight(cx, BROOKLYN_BRIDGE_Z) ?? 4) + 0.3,
              z: cz,
            });
          }
        }
        const eastPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const cx = towerXs[1] + t * (bridgeEnd - towerXs[1]);
          const cy = (getBrooklynBridgeDeckHeight(cx, BROOKLYN_BRIDGE_Z) ?? 0) + 1.2 + Math.pow(1 - t, 1.75) * 44;
          eastPts.push(new THREE.Vector3(cx, cy, cz));
        }
        for (const pts of [westPts, midPts, eastPts]) {
          const curve = new THREE.CatmullRomCurve3(pts);
          const cGeo = new THREE.TubeGeometry(curve, pts.length * 2, 0.34, 6, false);
          cg.add(new THREE.Mesh(cGeo, cableMat));
          disposables.push(cGeo);
        }
      }
      if (suspenderPts.length > 0) {
        const sGeo = new THREE.CylinderGeometry(0.08, 0.08, 1, 5);
        const sInst = new THREE.InstancedMesh(sGeo, cableMat, suspenderPts.length);
        const dummy = new THREE.Object3D();
        suspenderPts.forEach((sp, i) => {
          const h = Math.max(0.5, sp.yTop - sp.yBot);
          dummy.position.set(sp.x, sp.yBot + h * 0.5, sp.z);
          dummy.scale.set(1, h, 1);
          dummy.updateMatrix();
          sInst.setMatrixAt(i, dummy.matrix);
        });
        sInst.instanceMatrix.needsUpdate = true;
        cg.add(sInst);
        disposables.push(sGeo);
      }

      // Warm bridge roadway lamp globes
      const bulbGeo = new THREE.SphereGeometry(0.32, 7, 5);
      disposables.push(bulbGeo);
      for (let lx = bridgeStart + 20; lx <= bridgeEnd - 20; lx += 24) {
        const ly = getBrooklynBridgeDeckHeight(lx, BROOKLYN_BRIDGE_Z) ?? 4;
        for (const side of [-1, 1]) {
          const lz = BROOKLYN_BRIDGE_Z + side * (BROOKLYN_BRIDGE_HALF_W - 0.1);
          const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.4, 5), steelMat);
          lp.position.set(lx, ly + 2.2, lz);
          const lb = new THREE.Mesh(bulbGeo, lampMat);
          lb.position.set(lx, ly + 4.5, lz);
          cg.add(lp, lb);
        }
      }

      // Open pass-through on Brooklyn Bridge leading straight into Brooklyn (no blocking turnaround barrier!)
      void portalMat;
    }

    if (ch.hasStatueLiberty) {
      const pierMesh = new THREE.Mesh(new THREE.BoxGeometry(160, 0.9, 34), islandBaseMat);
      pierMesh.position.set(-WORLD_HALF - 78, -0.35, 0);
      cg.add(pierMesh);

      const libertyGroup = new THREE.Group();
      const pedStoneMat = makeCityMat({ color: 0x94a3b8, roughness: 0.85 });
      const copperMat = makeCityMat({ color: 0x4fd1c5, roughness: 0.48, metalness: 0.3 });
      const libIsland = new THREE.Mesh(new THREE.CylinderGeometry(36, 42, 3, 12), pedStoneMat);
      const libPedLower = new THREE.Mesh(new THREE.CylinderGeometry(16, 19, 14, 8), pedStoneMat);
      libPedLower.position.y = 8;
      const libPedUpper = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 18), pedStoneMat);
      libPedUpper.position.y = 21;
      const libGown = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 8.8, 28, 10), copperMat);
      libGown.position.y = 40;
      const libShoulders = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.2, 6, 8), copperMat);
      libShoulders.position.y = 54;
      const libHead = new THREE.Mesh(new THREE.SphereGeometry(3.3, 10, 8), copperMat);
      libHead.position.y = 60.5;
      const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.2, 1.3, 10), copperMat);
      crownBase.position.y = 62.6;
      const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 18, 7), copperMat);
      rightArm.position.set(5.8, 63, 1.5);
      rightArm.rotation.z = -0.22;
      const torchCup = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.9, 2.5, 7), copperMat);
      torchCup.position.set(7.8, 72, 1.5);
      const torchFlame = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.2, 7), lampBulbMat);
      torchFlame.position.set(7.8, 75, 1.5);
      const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 10, 7), copperMat);
      leftArm.position.set(-5.6, 51, 2.2);
      leftArm.rotation.z = 0.35;
      const tablet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 1.1), copperMat);
      tablet.position.set(-6.4, 52, 3.8);
      tablet.rotation.y = 0.4;
      libertyGroup.add(
        libIsland,
        libPedLower,
        libPedUpper,
        libGown,
        libShoulders,
        libHead,
        crownBase,
        rightArm,
        torchCup,
        torchFlame,
        leftArm,
        tablet,
      );
      for (let s = 0; s < 7; s++) {
        const angle = -Math.PI * 0.45 + (s / 6) * Math.PI * 0.9;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.4, 5), copperMat);
        spike.position.set(Math.sin(angle) * 3.6, 64.5, Math.cos(angle) * 3.6);
        spike.rotation.z = -Math.sin(angle) * 0.45;
        spike.rotation.x = Math.cos(angle) * 0.45;
        libertyGroup.add(spike);
      }
      libertyGroup.position.set(-808, 0, 480);
      libertyGroup.rotation.y = Math.PI * 0.35;
      cg.add(libertyGroup);
    }

    if (ch.hasEmpireSpire) {
      const spireGroup = new THREE.Group();
      const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const crownGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      disposables.push(beaconRedMat, crownGlowMat);
      // Iconic multi-tiered Art Deco limestone setbacks wrapped in textured facade
      const basePodium = new THREE.Mesh(new THREE.BoxGeometry(28, 30, 28), matArtDeco);
      basePodium.position.y = 15;
      basePodium.castShadow = false;
      basePodium.receiveShadow = false;
      const shaftLower = new THREE.Mesh(new THREE.BoxGeometry(22, 48, 22), matArtDeco);
      shaftLower.position.y = 54;
      shaftLower.castShadow = false;
      const shaftMid = new THREE.Mesh(new THREE.BoxGeometry(17, 26, 17), matArtDeco);
      shaftMid.position.y = 91;
      const obsDeck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 4.5, 13.5), matSpire);
      obsDeck.position.y = 106;
      const obsRing = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.4, 14.2), crownGlowMat);
      obsRing.position.y = 107.6;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 14, 12), matSpire);
      lantern.position.y = 115;
      const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.5, 28, 8), lampBulbMat);
      sn.position.y = 136;
      const redTip = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconRedMat);
      redTip.position.y = 150.5;
      spireGroup.add(basePodium, shaftLower, shaftMid, obsDeck, obsRing, lantern, sn, redTip);
      spireGroup.position.set(256, 0, 256);
      cg.add(spireGroup);
    }

    if (ch.hasChrysler) {
      const chryslerGroup = new THREE.Group();
      const silverCrownMat = makeCityMat({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
      const archGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
      disposables.push(archGlowMat);
      const cBase = new THREE.Mesh(new THREE.BoxGeometry(26, 46, 26), matArtDeco);
      cBase.position.y = 23;
      cBase.castShadow = false;
      cBase.receiveShadow = false;
      const cShaft = new THREE.Mesh(new THREE.BoxGeometry(21, 34, 21), matArtDeco);
      cShaft.position.y = 63;
      chryslerGroup.add(cBase, cShaft);
      // Iconic stepped stainless-steel sunburst crown with glowing triangular window arches
      for (let tierIdx = 0; tierIdx < 5; tierIdx++) {
        const rad = 11.4 - tierIdx * 2.0;
        const ty = 81.5 + tierIdx * 4.4;
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.72, rad, 5.0, 12), silverCrownMat);
        dome.position.y = ty;
        chryslerGroup.add(dome);
        const winRing = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 0.76, rad * 0.88, 1.35, 12, 1, true),
          archGlowMat,
        );
        winRing.position.y = ty + 0.5;
        chryslerGroup.add(winRing);
      }
      const cNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 1.1, 24, 8), silverCrownMat);
      cNeedle.position.y = 113;
      chryslerGroup.add(cNeedle);
      chryslerGroup.position.set(0, 0, -128);
      cg.add(chryslerGroup);
    }

    if (ch.hasTimesSquarePlaza) {
      // Iconic Times Square glowing red TKTS-inspired glass steps + plaza bollards!
      const tktsGroup = new THREE.Group();
      const tktsRedMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
      const tktsGlowMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
      disposables.push(tktsRedMat, tktsGlowMat);

      for (let step = 0; step < 7; step++) {
        const depth = 6.8 - step * 0.82;
        const riser = new THREE.Mesh(
          new THREE.BoxGeometry(8.8, 0.52, depth),
          step % 2 === 0 ? tktsRedMat : tktsGlowMat,
        );
        riser.position.set(0, 0.26 + step * 0.52, -3.4 + depth * 0.5);
        tktsGroup.add(riser);
      }
      // Sleek dark steel glass booth underneath + side railings
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 7.0), matSteelDark);
      sideL.position.set(-4.55, 1.9, 0);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 7.0), matSteelDark);
      sideR.position.set(4.55, 1.9, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.2, 0.2), matSteelDark);
      topBar.position.set(0, 4.1, -3.4);
      tktsGroup.add(sideL, sideR, topBar);

      // Warm plaza corner bollards around the pedestrian square
      const bollardGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.05, 8);
      const bollardGlowGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.18, 8);
      disposables.push(bollardGeo, bollardGlowGeo);
      for (const bxP of [-6.8, -3.4, 0, 3.4, 6.8]) {
        for (const bzP of [-6.2, 6.2]) {
          const bol = new THREE.Mesh(bollardGeo, matSteelDark);
          bol.position.set(bxP, 0.52, bzP);
          const cap = new THREE.Mesh(bollardGlowGeo, lampBulbMat);
          cap.position.set(bxP, 0.92, bzP);
          tktsGroup.add(bol, cap);
        }
      }
      tktsGroup.position.set(0, 0.22, 0);
      cg.add(tktsGroup);
    }

    if (ch.hasPaintSign) {
      const paintSign = new THREE.Mesh(sharedSignGeo, signMaterials[7]);
      paintSign.position.set(-256, 6.2, 242);
      cg.add(paintSign);
    }

    // POI Ground Rings
    for (const poi of ch.pois) {
      const isHouse = poi.id.startsWith('house_');
      const ringColor = isHouse
        ? poi.id === currentActiveHomeId
          ? 0x22c55e
          : 0xf59e0b
        : poi.color;
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.position.set(poi.x, getGroundHeight(poi.x, poi.z) + 0.04, poi.z);
      cg.add(ring);
      poiRings.push(ring);
      disposables.push(ringMat);
      if (isHouse) {
        housePoiRings.set(poi.id as HouseId, ring);
      }
    }

    group.add(cg);
  };

  // ==================== 5. STREAMING CONTROLLER & HOUSE SIGN UPDATER ====================
  const updateOwnedHouseVisuals = (activeHomeId: HouseId) => {
    currentActiveHomeId = activeHomeId;
    for (const [hid, signMesh] of houseSignMeshes.entries()) {
      signMesh.material = signMaterials[hid === activeHomeId ? 20 : 21];
    }
    for (const [hid, ringMesh] of housePoiRings.entries()) {
      const mat = ringMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(hid === activeHomeId ? 0x22c55e : 0xf59e0b);
    }
    for (const [hid, matMesh] of houseDoormats.entries()) {
      const mat = matMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(hid === activeHomeId ? 0x22c55e : 0xf59e0b);
    }
  };

  let lastChunkBuildMs = 0;

  const ensureChunkBounds = (ch: ChunkBlueprint) => {
    if (ch.hasParkCore) {
      ch.bounds.min.set(Math.min(ch.bounds.min.x, -150), -14, Math.min(ch.bounds.min.z, -490));
      ch.bounds.max.set(Math.max(ch.bounds.max.x, 280), 185, Math.max(ch.bounds.max.z, -150));
    }
    if (ch.hasBeachCore) {
      ch.bounds.min.set(Math.min(ch.bounds.min.x, -680), -14, Math.min(ch.bounds.min.z, 440));
      ch.bounds.max.set(Math.max(ch.bounds.max.x, 680), 185, Math.max(ch.bounds.max.z, 720));
    }
    if (ch.hasBrooklynBridge) {
      ch.bounds.min.set(Math.min(ch.bounds.min.x, 540), -14, Math.min(ch.bounds.min.z, -80));
      ch.bounds.max.set(Math.max(ch.bounds.max.x, 1080), 185, Math.max(ch.bounds.max.z, 240));
    }
    if (ch.hasStatueLiberty) {
      ch.bounds.min.set(Math.min(ch.bounds.min.x, -980), -14, Math.min(ch.bounds.min.z, 300));
      ch.bounds.max.set(Math.max(ch.bounds.max.x, -660), 185, Math.max(ch.bounds.max.z, 660));
    }
  };

  const ensureChunkCullableGroups = (ch: ChunkBlueprint): { obj: THREE.Object3D; sphere: THREE.Sphere }[] => {
    if (ch.cullableGroups) return ch.cullableGroups;
    const list: { obj: THREE.Object3D; sphere: THREE.Sphere }[] = [];
    if (!ch.group) {
      ch.cullableGroups = list;
      return list;
    }
    ch.group.updateMatrixWorld(true);
    const tmpBox = new THREE.Box3();
    for (let i = 0; i < ch.group.children.length; i++) {
      const child = ch.group.children[i];
      if (!(child instanceof THREE.Group)) continue;
      tmpBox.setFromObject(child);
      if (tmpBox.isEmpty()) continue;
      const sphere = new THREE.Sphere();
      tmpBox.getBoundingSphere(sphere);
      if (sphere.radius > 0.2 && sphere.radius < 120) {
        sphere.radius += 2.0;
        list.push({ obj: child, sphere });
      }
    }
    ch.cullableGroups = list;
    return list;
  };

  const updateViewCulling = (
    frustum: THREE.Frustum | null,
    px: number,
    pz: number,
    streamRadius: number,
  ) => {
    const hideLimit = streamRadius + 145;
    for (const ch of chunks.values()) {
      if (!ch.built || !ch.group) continue;
      const dist = Math.hypot(ch.centerX - px, ch.centerZ - pz);
      if (!frustum) {
        ch.group.visible = dist <= hideLimit;
        if (ch.cullableGroups) {
          for (let i = 0; i < ch.cullableGroups.length; i++) {
            ch.cullableGroups[i].obj.visible = true;
          }
        }
        continue;
      }
      const inRange =
        dist <= hideLimit ||
        ch.hasBeachCore ||
        ch.hasParkCore ||
        ch.hasBrooklynBridge ||
        ch.hasStatueLiberty;
      if (!inRange) {
        ch.group.visible = false;
        continue;
      }
      const visible = frustum.intersectsBox(ch.bounds);
      ch.group.visible = visible;
      if (visible) {
        const sub = ensureChunkCullableGroups(ch);
        for (let i = 0; i < sub.length; i++) {
          sub[i].obj.visible = frustum.intersectsSphere(sub[i].sphere);
        }
      }
    }
    outerBoroughs.updateVisibility(px, pz, streamRadius, frustum);
  };

  const updateStreaming = (
    px: number,
    pz: number,
    streamRadius: number,
    maxBuildsPerFrame = 1,
    forwardX = 0,
    forwardZ = 0,
    minIntervalMs = 0,
    manageVisibility = true,
  ) => {
    const buildLimit = streamRadius + 115;
    const hideLimit = streamRadius + 145;
    const fwdLen = Math.hypot(forwardX, forwardZ);
    const fx = fwdLen > 0.001 ? forwardX / fwdLen : 0;
    const fz = fwdLen > 0.001 ? forwardZ / fwdLen : 0;
    const unbuiltNear: { ch: ChunkBlueprint; score: number }[] = [];

    for (const ch of chunks.values()) {
      const dx = ch.centerX - px;
      const dz = ch.centerZ - pz;
      const dist = Math.hypot(dx, dz);
      if (dist <= buildLimit) {
        if (!ch.built) {
          // Prioritize chunks directly ahead of camera so the world streams seamlessly in view
          const align = fwdLen > 0.001 && dist > 1 ? (dx * fx + dz * fz) / dist : 0;
          unbuiltNear.push({ ch, score: dist - align * 92 });
        } else if (manageVisibility && ch.group) {
          ch.group.visible = true;
        }
      } else if (manageVisibility && dist > hideLimit && ch.built && ch.group) {
        ch.group.visible = false;
      }
    }

    if (unbuiltNear.length > 0) {
      const now = performance.now();
      if (minIntervalMs > 0 && now - lastChunkBuildMs < minIntervalMs) {
        return;
      }
      unbuiltNear.sort((a, b) => a.score - b.score);
      const count = Math.min(unbuiltNear.length, maxBuildsPerFrame);
      for (let i = 0; i < count; i++) {
        const ch = unbuiltNear[i].ch;
        buildChunk(ch);
        ensureChunkBounds(ch);
      }
      lastChunkBuildMs = now;
    }

    if (manageVisibility) {
      outerBoroughs.updateVisibility(px, pz, streamRadius);
    }
  };

  // Lazy startup: pre-build only the 2 immediate chunks at starter home; neighbors stream progressively over time
  const startHome = HOUSE_CATALOG.find((h) => h.id === initialActiveHomeId) ?? HOUSE_CATALOG[0];
  updateStreaming(startHome.x, startHome.doorZ, 125, 2, 0, 0, 0);

  const setAtmReady = (atmId: string, ready: boolean) => {
    const mesh = atmScreenMeshes.get(atmId);
    if (mesh) mesh.material = ready ? matAtmReady : matAtmCool;
  };

  const lampCandidates: { x: number; z: number; color: number; d2: number }[] = [];

  const getNearbyLamps = (
    px: number,
    pz: number,
    maxCount: number,
  ): { x: number; z: number; color: number }[] => {
    lampCandidates.length = 0;
    const maxD2 = 88 * 88;
    for (const ch of chunks.values()) {
      if (!ch.built || (ch.group && !ch.group.visible)) continue;
      const cdx = ch.centerX - px;
      const cdz = ch.centerZ - pz;
      if (cdx * cdx + cdz * cdz > 240 * 240) continue;
      for (let i = 0; i < ch.lampPositions.length; i++) {
        const lp = ch.lampPositions[i];
        const dx = lp.x - px;
        const dz = lp.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 <= maxD2) {
          lampCandidates.push({ x: lp.x, z: lp.z, color: 0xffbf66, d2 });
        }
      }
    }
    const outerLamps = outerBoroughs.lampLightPoints;
    for (let i = 0; i < outerLamps.length; i++) {
      const lp = outerLamps[i];
      const dx = lp.x - px;
      const dz = lp.z - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 <= maxD2) {
        lampCandidates.push({ x: lp.x, z: lp.z, color: lp.color, d2 });
      }
    }
    if (lampCandidates.length > maxCount) {
      lampCandidates.sort((a, b) => a.d2 - b.d2);
      lampCandidates.length = maxCount;
    }
    return lampCandidates;
  };

  return {
    group,
    colliders,
    poiRings,
    lampBulbMat,
    lampGlowMat,
    lampPoolMat,
    lampConeMat,
    disposables,
    getNearbyLamps,
    updateStreaming,
    updateViewCulling,
    updateOwnedHouseVisuals,
    setAtmReady,
    updateOcean,
  };
}
