import * as THREE from 'three';
import { HOUSE_CATALOG } from './catalog';
import { BoroughId } from './mapGeography';
import { createVehicleModel } from './models';
import { CityTextures } from './textures';
import { GraphicsTier, InteriorId, PrisonTaskId } from './types';

export interface ShopBrandTheme {
  name: string;
  subtitle: string;
  toast: string;
  counterLabel: string;
  wallColor: number;
  floorColor: number;
  counterColor: number;
  accentColors: number[];
  signBg: string;
  signFg: string;
  clerkName: string;
  clerkJacket: number;
  clerkCap: boolean;
}

const BURGER_BRANDS: Record<BoroughId, ShopBrandTheme> = {
  manhattan: {
    name: "MC'JUNIOR'S",
    subtitle: 'MANHATTAN · CLÁSSICO 24H',
    toast: "Entrou na Hamburgueria Mc'Junior's!",
    counterLabel: "[F] Balcão Mc'Junior's (Comer ou Trabalhar)",
    wallColor: 0x991b1b,
    floorColor: 0xffffff,
    counterColor: 0xfacc15,
    accentColors: [0xdc2626],
    signBg: '#991b1b',
    signFg: '#facc15',
    clerkName: 'Chefe Carlos',
    clerkJacket: 0xdc2626,
    clerkCap: true,
  },
  brooklyn: {
    name: "KING'S GRILL",
    subtitle: 'BROOKLYN · CHURRASCO & BURGERS',
    toast: "Entrou no King's Grill (Brooklyn)!",
    counterLabel: "[F] Balcão King's Grill (Comer ou Trabalhar)",
    wallColor: 0x7c2d12,
    floorColor: 0xfef3c7,
    counterColor: 0xf59e0b,
    accentColors: [0xb45309],
    signBg: '#451a03',
    signFg: '#fbbf24',
    clerkName: 'Chefe Devon',
    clerkJacket: 0xd97706,
    clerkCap: true,
  },
  queens: {
    name: 'QUEENS BITE',
    subtitle: 'FLUSHING · GRILL & NOODLE BURGER',
    toast: 'Entrou no Queens Bite (Flushing)!',
    counterLabel: '[F] Balcão Queens Bite (Comer ou Trabalhar)',
    wallColor: 0x14532d,
    floorColor: 0xecfdf5,
    counterColor: 0x4ade80,
    accentColors: [0x15803d],
    signBg: '#052e16',
    signFg: '#86efac',
    clerkName: 'Chefe Chen',
    clerkJacket: 0x16a34a,
    clerkCap: true,
  },
  bronx: {
    name: 'BRONX BURGER',
    subtitle: 'ESTÁDIO · SMASH & FRITAS',
    toast: 'Entrou no Bronx Burger!',
    counterLabel: '[F] Balcão Bronx Burger (Comer ou Trabalhar)',
    wallColor: 0x1e3a8a,
    floorColor: 0xe2e8f0,
    counterColor: 0xfacc15,
    accentColors: [0x1d4ed8],
    signBg: '#0f172a',
    signFg: '#fde047',
    clerkName: 'Chefe Hector',
    clerkJacket: 0x1e40af,
    clerkCap: true,
  },
  staten_island: {
    name: 'ISLAND GRILL',
    subtitle: 'STATEN ISLAND · SABOR DA COSTA',
    toast: 'Entrou no Island Grill (Staten Island)!',
    counterLabel: '[F] Balcão Island Grill (Comer ou Trabalhar)',
    wallColor: 0x9a3412,
    floorColor: 0xfef3c7,
    counterColor: 0x38bdf8,
    accentColors: [0x0284c7],
    signBg: '#0c4a6e',
    signFg: '#fde68a',
    clerkName: 'Chefe Marco',
    clerkJacket: 0xea580c,
    clerkCap: true,
  },
};

const CLOTHES_BRANDS: Record<BoroughId, ShopBrandTheme> = {
  manhattan: {
    name: '5TH AVE ATELIER',
    subtitle: 'MANHATTAN · ALTA MODA',
    toast: 'Entrou na 5th Ave Atelier (Manhattan)!',
    counterLabel: '[F] Provador 5th Ave Atelier',
    wallColor: 0x831843,
    floorColor: 0xfef2f2,
    counterColor: 0xf472b6,
    accentColors: [0x06b6d4, 0xf472b6, 0xfacc15, 0x22c55e, 0x3b82f6],
    signBg: '#500724',
    signFg: '#f9a8d4',
    clerkName: 'Vendedora Stella',
    clerkJacket: 0xec4899,
    clerkCap: false,
  },
  brooklyn: {
    name: 'BKLYN THREADS',
    subtitle: 'DUMBO · STREETWEAR & DENIM',
    toast: 'Entrou na Bklyn Threads (Brooklyn)!',
    counterLabel: '[F] Provador Bklyn Threads',
    wallColor: 0x0f4c5c,
    floorColor: 0xe0f2fe,
    counterColor: 0x22d3ee,
    accentColors: [0x0e7490, 0xf59e0b, 0x1e293b, 0x67e8f9, 0xbe123c],
    signBg: '#083344',
    signFg: '#67e8f9',
    clerkName: 'Vendedor Malik',
    clerkJacket: 0x0891b2,
    clerkCap: true,
  },
  queens: {
    name: 'QUEENS STYLE',
    subtitle: 'ASTORIA · TÊNIS & BOUTIQUE',
    toast: 'Entrou na Queens Style (Queens)!',
    counterLabel: '[F] Provador Queens Style',
    wallColor: 0x4a044e,
    floorColor: 0xfaf5ff,
    counterColor: 0xc084fc,
    accentColors: [0x9333ea, 0x4ade80, 0xf43f5e, 0xf8fafc, 0xa855f7],
    signBg: '#2e1065',
    signFg: '#e9d5ff',
    clerkName: 'Vendedora Maya',
    clerkJacket: 0x9333ea,
    clerkCap: false,
  },
  bronx: {
    name: 'BRONX KICKS',
    subtitle: 'GRAND CONCOURSE · MODA URBANA',
    toast: 'Entrou na Bronx Kicks (Bronx)!',
    counterLabel: '[F] Provador Bronx Kicks',
    wallColor: 0x1e1b4b,
    floorColor: 0xe2e8f0,
    counterColor: 0xfacc15,
    accentColors: [0xfacc15, 0x1d4ed8, 0xdc2626, 0x0f172a, 0x64748b],
    signBg: '#172554',
    signFg: '#fde047',
    clerkName: 'Vendedor Andre',
    clerkJacket: 0x4338ca,
    clerkCap: true,
  },
  staten_island: {
    name: 'SEASIDE MODA',
    subtitle: 'STATEN ISLAND · PRAIA & CASUAL',
    toast: 'Entrou na Seaside Moda (Staten Island)!',
    counterLabel: '[F] Provador Seaside Moda',
    wallColor: 0x0c4a6e,
    floorColor: 0xfef3c7,
    counterColor: 0x38bdf8,
    accentColors: [0x38bdf8, 0xfb923c, 0xfef08a, 0x14b8a6, 0xf472b6],
    signBg: '#082f49',
    signFg: '#7dd3fc',
    clerkName: 'Vendedora Clara',
    clerkJacket: 0x0284c7,
    clerkCap: false,
  },
};

const POLICE_BRANDS: Record<BoroughId, ShopBrandTheme> = {
  manhattan: {
    name: 'NYPD · MIDTOWN',
    subtitle: '14th PRECINCT · MANHATTAN',
    toast: 'Entrou na Delegacia NYPD Midtown!',
    counterLabel: '[F] Falar com Oficial Ramirez / Turno NYPD',
    wallColor: 0x1e3a8a,
    floorColor: 0x334155,
    counterColor: 0x64748b,
    accentColors: [],
    signBg: '#0c2461',
    signFg: '#93c5fd',
    clerkName: 'Oficial Ramirez',
    clerkJacket: 0x1e3a8a,
    clerkCap: true,
  },
  brooklyn: {
    name: 'NYPD · 78th PCT',
    subtitle: 'DELEGACIA DO BROOKLYN',
    toast: 'Entrou na Delegacia NYPD 78th (Brooklyn)!',
    counterLabel: '[F] Falar com Sargento Brooks / Turno NYPD',
    wallColor: 0x1e3a8a,
    floorColor: 0x334155,
    counterColor: 0x38bdf8,
    accentColors: [],
    signBg: '#0f2942',
    signFg: '#67e8f9',
    clerkName: 'Sargento Brooks',
    clerkJacket: 0x1e3a8a,
    clerkCap: true,
  },
  queens: {
    name: 'NYPD · 114th PCT',
    subtitle: 'DELEGACIA DE QUEENS',
    toast: 'Entrou na Delegacia NYPD 114th (Queens)!',
    counterLabel: '[F] Falar com Oficial Park / Turno NYPD',
    wallColor: 0x1e3a8a,
    floorColor: 0x334155,
    counterColor: 0x4ade80,
    accentColors: [],
    signBg: '#0c2e2a',
    signFg: '#86efac',
    clerkName: 'Oficial Park',
    clerkJacket: 0x1e3a8a,
    clerkCap: true,
  },
  bronx: {
    name: 'NYPD · 44th PCT',
    subtitle: 'DELEGACIA DO BRONX',
    toast: 'Entrou na Delegacia NYPD 44th (Bronx)!',
    counterLabel: '[F] Falar com Detetive Diaz / Turno NYPD',
    wallColor: 0x1e3a8a,
    floorColor: 0x334155,
    counterColor: 0xfacc15,
    accentColors: [],
    signBg: '#172554',
    signFg: '#fde047',
    clerkName: 'Detetive Diaz',
    clerkJacket: 0x1e3a8a,
    clerkCap: true,
  },
  staten_island: {
    name: 'NYPD · POSTO SI',
    subtitle: 'POSTO COSTEIRO STATEN ISLAND',
    toast: 'Entrou no Posto Costeiro NYPD (Staten Island)!',
    counterLabel: '[F] Falar com Oficial Costa / Turno NYPD',
    wallColor: 0x1e3a8a,
    floorColor: 0x334155,
    counterColor: 0xfb923c,
    accentColors: [],
    signBg: '#1e293b',
    signFg: '#fdba74',
    clerkName: 'Oficial Costa',
    clerkJacket: 0x1e3a8a,
    clerkCap: true,
  },
};

export function getBoroughShopBrand(id: InteriorId, borough: BoroughId = 'manhattan'): ShopBrandTheme | null {
  if (id === 'burger') return BURGER_BRANDS[borough] ?? BURGER_BRANDS.manhattan;
  if (id === 'clothes') return CLOTHES_BRANDS[borough] ?? CLOTHES_BRANDS.manhattan;
  if (id === 'police_station') return POLICE_BRANDS[borough] ?? POLICE_BRANDS.manhattan;
  return null;
}

function makeBrandSignTexture(title: string, subtitle: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fgHex;
  ctx.font = '900 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 52);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 21px sans-serif';
  ctx.fillText(subtitle, 256, 94);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HouseInteractiveSpot {
  id: 'sleep' | 'cook' | 'tv' | 'bathroom' | 'wardrobe';
  x: number;
  z: number;
  label: string;
}

export interface PrisonInteractiveSpot {
  id: PrisonTaskId;
  x: number;
  z: number;
  label: string;
  dirtMesh?: THREE.Mesh;
}

export interface InteriorBuildResult {
  group: THREE.Group;
  halfW: number;
  halfD: number;
  exitPos: { x: number; z: number };
  counterPos: { x: number; z: number; label: string };
  vaultPos?: { x: number; z: number; label: string };
  houseSpots?: HouseInteractiveSpot[];
  prisonSpots?: PrisonInteractiveSpot[];
  tvScreenMat?: THREE.MeshBasicMaterial;
  npcPos: { x: number; z: number };
  disposables: { dispose: () => void }[];
}

export function buildShopInterior(
  id: InteriorId,
  textures: CityTextures,
  tier: GraphicsTier,
  borough: BoroughId = 'manhattan',
): InteriorBuildResult {
  const brand = getBoroughShopBrand(id, borough);
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const isHouse = id.startsWith('house_');
  const isPrison = id === 'prison';
  const halfW =
    id === 'house_hudson'
      ? 9.5
      : id === 'house_brooklyn' || id === 'house_bk_brownstone' || id === 'house_bronx_loft'
        ? 13.0
        : id === 'house_manhattan' || id === 'house_queens_villa'
          ? 14.5
          : id === 'house_beach' || id === 'house_staten_cottage'
            ? 15.0
            : id === 'dealer'
              ? 13.5
              : isPrison
                ? 18
                : 11;
  const halfD =
    id === 'house_hudson'
      ? 8.0
      : id === 'house_brooklyn' || id === 'house_bk_brownstone' || id === 'house_bronx_loft'
        ? 10.5
        : id === 'house_manhattan' || id === 'house_queens_villa'
          ? 11.5
          : id === 'house_beach' || id === 'house_staten_cottage'
            ? 11.0
            : id === 'dealer'
              ? 10.5
              : isPrison
                ? 14
                : 9.5;

  const makeMat = (opts: THREE.MeshStandardMaterialParameters): THREE.Material => {
    const m = new THREE.MeshLambertMaterial({
      color: opts.color ?? 0xffffff,
      map: opts.map ?? null,
      emissive: opts.emissive ?? 0x000000,
    });
    disposables.push(m);
    return m;
  };

  const houseInfo = HOUSE_CATALOG.find((h) => h.id === id);

  // Floor
  const floorGeo = new THREE.PlaneGeometry(halfW * 2, halfD * 2);
  const floorColor =
    id === 'house_hudson'
      ? 0xd6a87c
      : id === 'house_brooklyn' || id === 'house_bk_brownstone'
        ? 0xc89b6e
        : id === 'house_manhattan' || id === 'house_bronx_loft'
          ? 0x7c4a2d
          : id === 'house_beach' || id === 'house_staten_cottage'
            ? 0xebd7b2
            : id === 'house_queens_villa'
              ? 0xd9e8d8
              : brand
                ? brand.floorColor
                : id === 'burger'
                  ? 0xffffff
                  : id === 'clothes'
                    ? 0xfef2f2
                : id === 'dealer'
                  ? 0x1e293b
                  : id === 'market'
                    ? 0xecfdf5
                    : id === 'sports_shop'
                      ? 0x0f172a
                      : id === 'gun_shop'
                        ? 0x27272a
                        : id === 'bank'
                          ? 0xe2e8f0
                          : id === 'garage'
                            ? 0x334155
                            : id === 'prison'
                              ? 0x64748b
                              : id === 'police_station'
                                ? 0x334155
                                : 0x3f3f46;

  const floorMat = makeMat({
    color: floorColor,
    map: id === 'burger' || id === 'market' ? textures.checkerFloor : undefined,
    roughness: id === 'dealer' || id === 'bank' || id === 'house_manhattan' ? 0.25 : 0.72,
    metalness: id === 'dealer' || id === 'bank' ? 0.3 : 0.04,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  disposables.push(floorGeo);

  // Walls
  const wallColor =
    id === 'house_hudson'
      ? 0xfef3c7
      : id === 'house_brooklyn'
        ? 0xdbeafe
        : id === 'house_manhattan'
          ? 0xf3e8d8
          : id === 'house_beach'
            ? 0xccfbf1
            : brand
              ? brand.wallColor
              : id === 'burger'
                ? 0x991b1b
                : id === 'clothes'
                  ? 0x831843
                : id === 'dealer'
                  ? 0x0f172a
                  : id === 'market'
                    ? 0x065f46
                    : id === 'sports_shop'
                      ? 0x1e1b4b
                      : id === 'gun_shop'
                        ? 0x18181b
                        : id === 'bank'
                          ? 0x1e293b
                          : id === 'garage'
                            ? 0x1e293b
                            : id === 'prison'
                              ? 0x475569
                              : id === 'police_station'
                                ? 0x1e3a8a
                                : 0x7f1d1d;
  const wallMat = makeMat({ color: wallColor, roughness: 0.78 });
  const wallH = id === 'house_manhattan' ? 6.8 : 6.2;

  const backWallGeo = new THREE.BoxGeometry(halfW * 2, wallH, 0.5);
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, wallH / 2, -halfD);
  group.add(backWall);

  const sideWallGeo = new THREE.BoxGeometry(0.5, wallH, halfD * 2);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-halfW, wallH / 2, 0);
  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(halfW, wallH / 2, 0);
  group.add(leftWall, rightWall);

  // South Exit Wall segments leaving an OPEN central doorway!
  const southSegGeo = new THREE.BoxGeometry(halfW - 2.4, wallH, 0.5);
  const southL = new THREE.Mesh(southSegGeo, wallMat);
  southL.position.set(-(halfW + 2.4) / 2, wallH / 2, halfD);
  const southR = new THREE.Mesh(southSegGeo, wallMat);
  southR.position.set((halfW + 2.4) / 2, wallH / 2, halfD);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 0.5), wallMat);
  lintel.position.set(0, wallH - 1.1, halfD);

  // Open swinging doors + glowing outdoor portal
  const openLeafGeo = new THREE.BoxGeometry(1.9, 3.8, 0.14);
  const openLeafMat = makeMat({
    color: isHouse ? 0x78350f : isPrison ? 0x334155 : 0x38bdf8,
    roughness: isHouse ? 0.65 : 0.18,
    emissive: isHouse ? 0x000000 : isPrison ? 0x000000 : 0x0ea5e9,
    emissiveIntensity: 0.25,
  });
  const leafL = new THREE.Mesh(openLeafGeo, openLeafMat);
  leafL.position.set(-2.35, 1.9, halfD - 0.85);
  leafL.rotation.y = Math.PI * 0.42;
  const leafR = new THREE.Mesh(openLeafGeo, openLeafMat);
  leafR.position.set(2.35, 1.9, halfD - 0.85);
  leafR.rotation.y = -Math.PI * 0.42;
  const openGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.9),
    new THREE.MeshBasicMaterial({
      color: isPrison ? 0xf97316 : 0x7dd3fc,
      side: THREE.DoubleSide,
    }),
  );
  openGlow.position.set(0, 1.95, halfD + 0.12);

  group.add(southL, southR, lintel, leafL, leafR, openGlow);
  disposables.push(backWallGeo, sideWallGeo, southSegGeo, openLeafGeo);

  const indoorLight = new THREE.PointLight(0xfff7ed, 2.6, 44, 1.15);
  indoorLight.position.set(0, 5.4, 0);
  group.add(indoorLight);

  let vaultPos: { x: number; z: number; label: string } | undefined;
  let houseSpots: HouseInteractiveSpot[] | undefined;
  let prisonSpots: PrisonInteractiveSpot[] | undefined;
  let tvScreenMat: THREE.MeshBasicMaterial | undefined;

  if (isHouse) {
    const woodMat = makeMat({ color: 0x92400e, roughness: 0.65 });
    const darkWoodMat = makeMat({ color: 0x451a03, roughness: 0.6 });
    const creamWallMat = makeMat({ color: 0xf8fafc, roughness: 0.8 });
    const cushionMat = makeMat({ color: 0xfacc15, roughness: 0.8 });
    const tileMat = makeMat({ color: 0xe2e8f0, roughness: 0.35 });
    const fridgeMat = makeMat({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.45 });
    const stoveMat = makeMat({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
    const blanketMat = makeMat({ color: houseInfo?.roofColor ?? 0x2563eb, roughness: 0.8 });
    const glassBoxMat = makeMat({ color: 0x7dd3fc, roughness: 0.15, transparent: true, opacity: 0.48 });

    const sofaColor =
      id === 'house_hudson'
        ? 0xdc2626
        : id === 'house_brooklyn'
          ? 0x1e3a8a
          : id === 'house_manhattan'
            ? 0x78350f
            : 0xf8fafc;
    const rugColor =
      id === 'house_hudson'
        ? 0x0ea5e9
        : id === 'house_brooklyn'
          ? 0x93c5fd
          : id === 'house_manhattan'
            ? 0x991b1b
            : 0x14b8a6;
    const sofaMat = makeMat({ color: sofaColor, roughness: 0.85 });
    const rugMat = makeMat({ color: rugColor, roughness: 0.92 });

    // Subtle divider walls scaled to each house's actual size
    const divBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, halfD * 0.42), creamWallMat);
    divBack.position.set(0, 1.9, -halfD * 0.76);
    const divLeft = new THREE.Mesh(new THREE.BoxGeometry(halfW * 0.46, 3.8, 0.35), creamWallMat);
    divLeft.position.set(-halfW * 0.75, 1.9, -0.6);
    const divRight = new THREE.Mesh(new THREE.BoxGeometry(halfW * 0.46, 3.8, 0.35), creamWallMat);
    divRight.position.set(halfW * 0.75, 1.9, -0.6);
    group.add(divBack, divLeft, divRight);

    // Coordinates anchored to room corners so smaller vs larger houses feel truly distinct
    const livX = -halfW * 0.56;
    const livZ = halfD * 0.38;
    const kitX = -halfW * 0.58;
    const kitZ = -halfD * 0.56;
    const bedX = halfW * 0.62;
    const bedZ = -halfD * 0.64;
    const bathX = halfW * 0.6;
    const bathZ = halfD * 0.46;

    // 1. LIVING ROOM (distinct rug, sofa, TV size per house)
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(halfW * 0.58, 0.05, halfD * 0.54),
      rugMat,
    );
    rug.position.set(livX, 0.03, livZ);

    const sofaW = id === 'house_hudson' ? 3.2 : id === 'house_brooklyn' ? 4.8 : 5.2;
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(sofaW, 0.72, 1.4), sofaMat);
    sofaBase.position.set(livX, 0.38, livZ - 2.0);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(sofaW, 0.9, 0.36), sofaMat);
    sofaBack.position.set(livX, 0.88, livZ - 2.55);
    group.add(rug, sofaBase, sofaBack);

    if (id !== 'house_hudson') {
      // L-shaped sectional wing for upgraded houses!
      const lWing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 2.8), sofaMat);
      lWing.position.set(livX - sofaW / 2 + 0.7, 0.38, livZ - 0.8);
      group.add(lWing);
    }

    const coffeeTbl = new THREE.Mesh(
      new THREE.BoxGeometry(id === 'house_hudson' ? 1.8 : 2.6, 0.46, 1.1),
      woodMat,
    );
    coffeeTbl.position.set(livX, 0.25, livZ);

    const tvW = id === 'house_hudson' ? 1.9 : id === 'house_brooklyn' ? 3.2 : 3.8;
    const tvH = id === 'house_hudson' ? 1.15 : 1.75;
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(tvW + 0.6, 0.7, 0.8), darkWoodMat);
    tvStand.position.set(livX, 0.35, halfD - 1.5);
    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(tvW, tvH, 0.18), stoveMat);
    tvFrame.position.set(livX, 0.7 + tvH / 2 + 0.1, halfD - 1.5);
    tvScreenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    disposables.push(tvScreenMat);
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(tvW - 0.22, tvH - 0.2), tvScreenMat);
    tvScreen.position.set(livX, 0.7 + tvH / 2 + 0.1, halfD - 1.61);
    tvScreen.rotation.y = Math.PI;
    group.add(coffeeTbl, tvStand, tvFrame, tvScreen);

    // 2. KITCHEN (upgraded per house tier)
    const kitchenTile = new THREE.Mesh(
      new THREE.PlaneGeometry(halfW * 0.85, halfD * 0.8),
      makeMat({ map: textures.checkerFloor, color: 0xffffff, roughness: 0.5 }),
    );
    kitchenTile.rotation.x = -Math.PI / 2;
    kitchenTile.position.set(kitX, 0.02, kitZ);

    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(id === 'house_hudson' ? 1.3 : 1.8, 3.2, 1.4),
      fridgeMat,
    );
    fridge.position.set(-halfW + 1.3, 1.6, -halfD + 1.2);
    const stove = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 1.3), stoveMat);
    stove.position.set(-halfW + 3.4, 0.58, -halfD + 1.1);
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.28, 0.24, 10),
      makeMat({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 }),
    );
    pan.position.set(-halfW + 3.4, 1.28, -halfD + 1.1);
    const counterK = new THREE.Mesh(
      new THREE.BoxGeometry(halfW * 0.38, 1.12, 1.3),
      id === 'house_manhattan' ? tileMat : creamWallMat,
    );
    counterK.position.set(-halfW + 6.4, 0.56, -halfD + 1.1);
    group.add(kitchenTile, fridge, stove, pan, counterK);

    if (id !== 'house_hudson') {
      const dinTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.88, 1.7), woodMat);
      dinTable.position.set(kitX + 0.5, 0.44, -halfD * 0.34);
      group.add(dinTable);
      for (const [cxOff, czOff] of [[-1.7, 0], [1.7, 0], [0, -1.2], [0, 1.2]]) {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.55), sofaMat);
        chair.position.set(kitX + 0.5 + cxOff, 0.45, -halfD * 0.34 + czOff);
        group.add(chair);
      }
    }

    // 3. BEDROOM (single in Hudson -> Queen + Gaming PC in Brooklyn -> King + Piano/Fireplace in Manhattan -> Beach Resort Suite)
    const bedW = id === 'house_hudson' ? 2.1 : 3.0;
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.5, 3.8), darkWoodMat);
    bedFrame.position.set(bedX + 1.0, 0.25, bedZ);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.2, 0.34, 3.5), creamWallMat);
    mattress.position.set(bedX + 1.0, 0.65, bedZ + 0.1);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.16, 0.38, 2.3), blanketMat);
    blanket.position.set(bedX + 1.0, 0.68, bedZ + 0.75);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(bedW * 0.7, 0.22, 0.65), cushionMat);
    pillow.position.set(bedX + 1.0, 0.9, bedZ - 1.2);
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.4, 2.8), darkWoodMat);
    wardrobe.position.set(halfW - 1.1, 1.7, -halfD * 0.25);
    group.add(bedFrame, mattress, blanket, pillow, wardrobe);

    // House-Unique Signature Furnishings!
    if (id === 'house_brooklyn') {
      // Twin stereo speakers + Gaming PC Desk setup!
      for (const sx of [-2.1, 2.1]) {
        const spk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.65, 0.55), stoveMat);
        spk.position.set(livX + sx, 0.85, halfD - 1.5);
        group.add(spk);
      }
      const pcDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 1.1), woodMat);
      pcDesk.position.set(halfW * 0.35, 0.44, -halfD + 1.2);
      const pcScreen = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.82, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      pcScreen.position.set(halfW * 0.35, 1.38, -halfD + 1.1);
      group.add(pcDesk, pcScreen);
    } else if (id === 'house_manhattan') {
      // Brick Fireplace + Glowing Fire + Upright Piano + Bookshelf!
      const brickMat = makeMat({ color: 0x7f1d1d, roughness: 0.85 });
      const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 3.0), brickMat);
      fireBox.position.set(-halfW + 0.65, 1.4, livZ);
      const fireGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.85, 1.6),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      fireGlow.position.set(-halfW + 1.05, 0.55, livZ);
      const piano = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 1.0), darkWoodMat);
      piano.position.set(halfW * 0.32, 0.75, -halfD + 1.1);
      const keys = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.4), creamWallMat);
      keys.position.set(halfW * 0.32, 0.95, -halfD + 1.55);
      group.add(fireBox, fireGlow, piano, keys);
    } else if (id === 'house_beach') {
      // Giant Panoramic Ocean-View Window Wall + Surfboard + Indoor Palm!
      const seaFrame = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.4, 0.25), woodMat);
      seaFrame.position.set(0, 3.1, -halfD + 0.35);
      const seaGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(9.8, 2.9),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }),
      );
      seaGlass.position.set(0, 3.1, -halfD + 0.5);
      const seaSun = new THREE.Mesh(
        new THREE.CircleGeometry(0.65, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      seaSun.position.set(2.4, 3.8, -halfD + 0.52);
      const surfboard = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 2.9, 0.12),
        makeMat({ color: 0xfacc15, roughness: 0.25 }),
      );
      surfboard.position.set(-halfW + 0.45, 2.5, livZ + 1.8);
      surfboard.rotation.z = 0.2;
      const palmPot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 8), woodMat);
      palmPot.position.set(livX + 3.4, 0.35, livZ - 2.0);
      const palmLeaves = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 1.8, 7),
        makeMat({ color: 0x16a34a, roughness: 0.75 }),
      );
      palmLeaves.position.set(livX + 3.4, 1.9, livZ - 2.0);
      group.add(seaFrame, seaGlass, seaSun, surfboard, palmPot, palmLeaves);
    }

    // 4. BATHROOM (bigger spa bath & tub in Brooklyn/Manhattan/Beach!)
    const bathTile = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 0.8, halfD * 0.82), tileMat);
    bathTile.rotation.x = -Math.PI / 2;
    bathTile.position.set(bathX, 0.02, bathZ);
    const toiletBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.62, 10), creamWallMat);
    toiletBowl.position.set(halfW - 2.2, 0.31, bathZ - 1.8);
    const sinkCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.0, id === 'house_manhattan' ? 2.8 : 1.8),
      woodMat,
    );
    sinkCab.position.set(halfW - 1.1, 0.5, bathZ + 0.4);
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.35, id === 'house_manhattan' ? 2.4 : 1.4),
      makeMat({ color: 0xbae6fd, roughness: 0.1, metalness: 0.85 }),
    );
    mirror.position.set(halfW - 0.55, 2.0, bathZ + 0.4);
    const showerTray = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), creamWallMat);
    showerTray.position.set(halfW - 2.1, 0.08, halfD - 2.1);
    const showerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 2.2), glassBoxMat);
    showerGlass.position.set(halfW - 3.2, 1.38, halfD - 2.1);
    group.add(bathTile, toiletBowl, sinkCab, mirror, showerTray, showerGlass);

    if (id !== 'house_hudson') {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 1.45), creamWallMat);
      tub.position.set(bathX - 1.2, 0.36, halfD - 1.6);
      const tubWater = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 1.15),
        makeMat({ color: 0x38bdf8, roughness: 0.1 }),
      );
      tubWater.rotation.x = -Math.PI / 2;
      tubWater.position.set(bathX - 1.2, 0.74, halfD - 1.6);
      group.add(tub, tubWater);
    }

    // Interactive House Rings placed cleanly in front of each house's furniture
    const houseRingGeo = new THREE.RingGeometry(1.0, 1.38, 22);
    houseRingGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    disposables.push(houseRingGeo, ringMat);

    houseSpots = [
      { id: 'tv', x: livX, z: livZ + 0.8, label: '[F] Sentar no Sofá & Assistir TV (+10 Saúde)' },
      { id: 'cook', x: -halfW + 3.8, z: -halfD + 3.2, label: '[F] Cozinhar no Fogão (+35 Saúde)' },
      { id: 'sleep', x: bedX - 1.2, z: bedZ + 0.4, label: '[F] Dormir na Cama (100% Saúde e Salvar)' },
      { id: 'wardrobe', x: halfW - 2.8, z: -halfD * 0.25, label: '[F] Abrir Guarda-Roupa (Trocar Roupa)' },
      { id: 'bathroom', x: bathX - 0.8, z: bathZ + 0.2, label: '[F] Usar Banheiro / Lavar Rosto (+15 Saúde)' },
    ];
    for (const hs of houseSpots) {
      const hr = new THREE.Mesh(houseRingGeo, ringMat);
      hr.position.set(hs.x, 0.06, hs.z);
      group.add(hr);
    }
  } else if (isPrison) {
    // PRISÃO DE NOVA YORK: Celas com grades de ferro, vaso sanitário, beliche, vassoura e guarda!
    const steelMat = makeMat({ color: 0x334155, roughness: 0.42, metalness: 0.72 });
    const stainlessMat = makeMat({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.8 });
    const bunkMat = makeMat({ color: 0x475569, roughness: 0.6, metalness: 0.4 });
    const mattressMat = makeMat({ color: 0xf1f5f9, roughness: 0.85 });
    const blanketMat = makeMat({ color: 0xf97316, roughness: 0.85 });
    const laundryBlueMat = makeMat({ color: 0x2563eb, roughness: 0.75 });
    const darkRubberMat = makeMat({ color: 0x1e293b, roughness: 0.92 });
    const dirtMat = makeMat({ color: 0x78350f, roughness: 0.95 });
    const tableTopMat = makeMat({ color: 0x94a3b8, roughness: 0.52, metalness: 0.25 });
    const cabinetMat = makeMat({ color: 0x64748b, roughness: 0.48, metalness: 0.55 });
    const warnAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const warnRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const burnerMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    disposables.push(warnAmberMat, warnRedMat, burnerMat);

    // Main Wall Sign
    const signGeo = new THREE.PlaneGeometry(13, 2.8);
    const signMat = new THREE.MeshBasicMaterial({ map: textures.shopSigns[22] });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(0, 4.9, -halfD + 0.35);
    group.add(sign);
    disposables.push(signGeo, signMat);

    // Security Iron Bars separating the inmate compound (z < 7.6) from the guard corridor (z > 8.0)
    const barGeo = new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8);
    for (let bx = -halfW + 0.8; bx <= halfW - 0.8; bx += 0.95) {
      const bar = new THREE.Mesh(barGeo, steelMat);
      bar.position.set(bx, 2.7, 7.6);
      group.add(bar);
    }
    const barRailTop = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.28, 0.28), steelMat);
    barRailTop.position.set(0, 5.2, 7.6);
    const barRailMid = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.2, 0.22), steelMat);
    barRailMid.position.set(0, 2.5, 7.6);
    group.add(barRailTop, barRailMid);
    disposables.push(barGeo);

    // Wing Floor Zone Strips for clear spatial orientation
    const kitchenTile = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 10.5), makeMat({ color: 0x334155, roughness: 0.7 }));
    kitchenTile.rotation.x = -Math.PI / 2;
    kitchenTile.position.set(-10.8, 0.02, -8.2);
    const gymMat = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 8.2), darkRubberMat);
    gymMat.rotation.x = -Math.PI / 2;
    gymMat.position.set(11.5, 0.02, 2.6);
    const laundryTile = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 7.5), makeMat({ color: 0x3f4c5e, roughness: 0.76 }));
    laundryTile.rotation.x = -Math.PI / 2;
    laundryTile.position.set(-12.2, 0.02, 2.8);
    group.add(kitchenTile, gymMat, laundryTile);

    // ---- 1. COZINHA DA PRISÃO (North-West) ----
    const kCounter = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.15, 1.5), stainlessMat);
    kCounter.position.set(-11.2, 0.57, -11.4);
    const kStove = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 1.4), steelMat);
    kStove.position.set(-14.2, 0.52, -9.2);
    const kHood = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.65, 1.8), stainlessMat);
    kHood.position.set(-14.2, 3.6, -9.2);
    const kPot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.52, 10), stainlessMat);
    kPot.position.set(-14.2, 1.32, -9.2);
    const freezerDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.25), stainlessMat);
    freezerDoor.position.set(-16.8, 1.9, -11.2);
    freezerDoor.rotation.y = Math.PI / 2;
    const freezerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.18), steelMat);
    freezerHandle.position.set(-16.6, 1.95, -10.3);
    for (const bz of [-9.55, -8.85]) {
      for (const bx of [-15.1, -14.2, -13.3]) {
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10), burnerMat);
        burner.position.set(bx, 1.08, bz);
        group.add(burner);
      }
    }
    const servingCounter = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 1.2), stainlessMat);
    servingCounter.position.set(-10.2, 0.55, -6.5);
    const trayGeo = new THREE.BoxGeometry(0.85, 0.08, 0.58);
    for (let ti = 0; ti < 4; ti++) {
      const tray = new THREE.Mesh(trayGeo, blanketMat);
      tray.position.set(-12.4 + ti * 1.45, 1.15, -6.5);
      group.add(tray);
    }
    group.add(kCounter, kStove, kHood, kPot, freezerDoor, freezerHandle, servingCounter);
    disposables.push(trayGeo);

    // ---- 2. REFEITÓRIO (Center) ----
    for (const tz of [-9.4, -6.0, -2.6]) {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 1.7), tableTopMat);
      tbl.position.set(0, 0.88, tz);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 1.4), steelMat);
      legL.position.set(-2.6, 0.44, tz);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 1.4), steelMat);
      legR.position.set(2.6, 0.44, tz);
      const benchN = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.5), bunkMat);
      benchN.position.set(0, 0.48, tz - 1.25);
      const benchS = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.5), bunkMat);
      benchS.position.set(0, 0.48, tz + 1.25);
      group.add(tbl, legL, legR, benchN, benchS);
    }
    // Wooden Broom & Mop Bucket beside Refectory
    const broomStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6),
      makeMat({ color: 0xd97706, roughness: 0.8 }),
    );
    broomStick.position.set(4.1, 1.1, -4.8);
    broomStick.rotation.z = 0.22;
    const broomHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.22), blanketMat);
    broomHead.position.set(3.85, 0.1, -4.8);
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.25, 0.52, 10),
      makeMat({ color: 0x38bdf8, roughness: 0.4 }),
    );
    bucket.position.set(4.7, 0.26, -4.2);
    const trashBin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.96, 10), cabinetMat);
    trashBin.position.set(4.8, 0.48, -6.2);
    group.add(broomStick, broomHead, bucket, trashBin);

    // ---- 3. ALA DE CELAS (North-East) ----
    const cellWinGlowMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const screenGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const screenBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const portholeMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8 });
    const bagRedMat = makeMat({ color: 0xb91c1c, roughness: 0.55 });
    const brickYardMat = makeMat({ color: 0x64748b, roughness: 0.92 });
    const hoopMat = makeMat({ color: 0xf97316, roughness: 0.45 });
    disposables.push(cellWinGlowMat, screenGreenMat, screenBlueMat, portholeMat);

    for (const cx of [9.4, 14.8]) {
      // Cell side partition bars + sliding top rail
      for (let dz = -13.2; dz <= -4.4; dz += 0.95) {
        const divBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 6), steelMat);
        divBar.position.set(cx - 2.6, 2.3, dz);
        group.add(divBar);
      }
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 0.24), steelMat);
      railTop.position.set(cx, 4.55, -4.4);
      group.add(railTop);
      // High barred daylight window
      const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), cellWinGlowMat);
      winGlow.position.set(cx, 3.85, -halfD + 0.36);
      group.add(winGlow);
      // Bunk bed + pillows
      for (const px of [cx - 1.4, cx + 1.4]) {
        for (const pz of [-12.6, -9.2]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 6), bunkMat);
          post.position.set(px, 1.25, pz);
          group.add(post);
        }
      }
      for (const by of [0.62, 1.95]) {
        const bunk = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 3.4), mattressMat);
        bunk.position.set(cx, by, -10.9);
        const cover = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 2.0), blanketMat);
        cover.position.set(cx, by + 0.04, -10.35);
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.72), mattressMat);
        pillow.position.set(cx, by + 0.14, -12.15);
        group.add(bunk, cover, pillow);
      }
      // Stainless cell toilet + sink combo
      const pToilet = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.62, 10), stainlessMat);
      pToilet.position.set(cx + 1.4, 0.31, -6.4);
      const pTank = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.36), stainlessMat);
      pTank.position.set(cx + 1.4, 0.68, -7.1);
      const pSink = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.56), stainlessMat);
      pSink.position.set(cx - 1.2, 0.96, -12.9);
      group.add(pToilet, pTank, pSink);
    }

    // ---- 4. LAVANDERIA (West) ----
    for (const wx of [-15.2, -12.6, -10.0]) {
      const washer = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.7), stainlessMat);
      washer.position.set(wx, 0.95, 0.8);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 14), steelMat);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(wx, 0.98, 1.68);
      const glassPor = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), portholeMat);
      glassPor.position.set(wx, 0.98, 1.76);
      group.add(washer, drum, glassPor);
    }
    const foldTbl = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 1.6), tableTopMat);
    foldTbl.position.set(-12.6, 0.45, 4.4);
    const basketOrange = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.85), blanketMat);
    basketOrange.position.set(-14.2, 1.22, 4.4);
    const basketBlue = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.85), laundryBlueMat);
    basketBlue.position.set(-11.0, 1.22, 4.4);
    const stackOrange = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.72), blanketMat);
    stackOrange.position.set(-12.6, 1.08, 4.4);
    const rollingCart = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 1.1), cabinetMat);
    rollingCart.position.set(-16.2, 0.42, 4.2);
    group.add(foldTbl, basketOrange, basketBlue, stackOrange, rollingCart);

    // ---- 5. PÁTIO / ACADEMIA (East) ----
    const benchBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 2.8), steelMat);
    benchBase.position.set(11.6, 0.28, 2.2);
    const benchPad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 2.6), darkRubberMat);
    benchPad.position.set(11.6, 0.62, 2.2);
    const barRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), stainlessMat);
    barRod.rotation.z = Math.PI / 2;
    barRod.position.set(11.6, 1.38, 1.4);
    for (const side of [-1.5, 1.5]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 12), steelMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(11.6 + side, 1.38, 1.4);
      const rackPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 0.16), steelMat);
      rackPost.position.set(11.6 + side * 0.62, 0.82, 1.4);
      group.add(plate, rackPost);
    }
    const pullUpFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), steelMat);
    pullUpFrame.position.set(15.2, 1.6, 1.8);
    const pullUpFrame2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), steelMat);
    pullUpFrame2.position.set(15.2, 1.6, 4.4);
    const pullUpBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), blanketMat);
    pullUpBar.rotation.x = Math.PI / 2;
    pullUpBar.position.set(15.2, 3.1, 3.1);
    // Heavy hanging red punching bag
    const bagChain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), steelMat);
    bagChain.position.set(8.6, 3.1, 2.2);
    const punchingBag = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 12), bagRedMat);
    punchingBag.position.set(8.6, 1.95, 2.2);
    // Yard Basketball Backboard + Rim mounted on East wall
    const hoopBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 2.6), mattressMat);
    hoopBoard.position.set(halfW - 0.5, 4.2, 3.1);
    const hoopRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 16), hoopMat);
    hoopRim.rotation.x = Math.PI / 2;
    hoopRim.position.set(halfW - 1.05, 3.55, 3.1);
    const yardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 8.2), brickYardMat);
    yardTrim.position.set(halfW - 0.18, 5.2, 3.1);
    group.add(
      benchBase,
      benchPad,
      barRod,
      pullUpFrame,
      pullUpFrame2,
      pullUpBar,
      bagChain,
      punchingBag,
      hoopBoard,
      hoopRim,
      yardTrim,
    );

    // ---- 6. PAINEL DE MANUTENÇÃO ELÉTRICA (Center-South near bars) ----
    const elecCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 0.8), cabinetMat);
    elecCab.position.set(-2.6, 1.3, 6.7);
    const lightAmber = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), warnAmberMat);
    lightAmber.position.set(-3.1, 2.1, 6.26);
    const lightRed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), warnRedMat);
    lightRed.position.set(-2.1, 2.1, 6.26);
    const lightGreen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), screenGreenMat);
    lightGreen.position.set(-2.6, 2.1, 6.26);
    const conduitL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), steelMat);
    conduitL.position.set(-3.3, 4.1, 6.8);
    const conduitR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), steelMat);
    conduitR.position.set(-1.9, 4.1, 6.8);
    const hazardStripe = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.42), warnAmberMat);
    hazardStripe.rotation.x = -Math.PI / 2;
    hazardStripe.position.set(-2.6, 0.03, 5.95);
    group.add(elecCab, lightAmber, lightRed, lightGreen, conduitL, conduitR, hazardStripe);

    // Guard Security Desk outside iron bars with dual glowing CCTV monitors!
    const guardDesk = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.05, 1.6), steelMat);
    guardDesk.position.set(0, 0.52, 9.6);
    const monFrameL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.12), darkRubberMat);
    monFrameL.position.set(-1.4, 1.45, 9.3);
    const monScrL = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.56), screenBlueMat);
    monScrL.position.set(-1.4, 1.45, 9.37);
    const monFrameR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.12), darkRubberMat);
    monFrameR.position.set(1.4, 1.45, 9.3);
    const monScrR = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.56), screenGreenMat);
    monScrR.position.set(1.4, 1.45, 9.37);
    const gateBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), warnRedMat);
    gateBeacon.position.set(0, 5.55, 7.6);
    group.add(guardDesk, monFrameL, monScrL, monFrameR, monScrR, gateBeacon);

    // 5 Interactive Prison Work Station Rings + Visible Dirt/Indicator Patches
    const pRingGeo = new THREE.RingGeometry(1.15, 1.55, 24);
    pRingGeo.rotateX(-Math.PI / 2);
    const pRingMat = new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide });
    const dirtGeo = new THREE.CircleGeometry(1.05, 12);
    dirtGeo.rotateX(-Math.PI / 2);
    disposables.push(pRingGeo, pRingMat, dirtGeo);

    const makeDirt = (x: number, z: number) => {
      const m = new THREE.Mesh(dirtGeo, dirtMat);
      m.position.set(x, 0.035, z);
      group.add(m);
      return m;
    };

    prisonSpots = [
      {
        id: 'kitchen_meal',
        x: -10.2,
        z: -4.6,
        label: '[F] Cozinha: Preparar Refeições dos Detentos',
      },
      {
        id: 'clean_cafeteria',
        x: 0.4,
        z: -4.8,
        label: '[F] Refeitório: Limpar Mesas e Chão',
        dirtMesh: makeDirt(0.4, -4.8),
      },
      {
        id: 'laundry_sort',
        x: -12.6,
        z: 2.8,
        label: '[F] Lavanderia: Separar e Dobrar Uniformes',
      },
      {
        id: 'gym_workout',
        x: 11.6,
        z: 4.4,
        label: '[F] Pátio / Academia: Cumprir Rotina Física',
      },
      {
        id: 'maintenance_panel',
        x: -2.6,
        z: 5.0,
        label: '[F] Manutenção: Revisar Painel Elétrico',
      },
    ];
    for (const ps of prisonSpots) {
      const r = new THREE.Mesh(pRingGeo, pRingMat);
      r.position.set(ps.x, 0.055, ps.z);
      group.add(r);
    }
  } else {
    // SHOP / INSTITUTION INTERIORS
    const signIdx =
      id === 'burger'
        ? 8
        : id === 'clothes'
          ? 2
          : id === 'dealer'
            ? 6
            : id === 'market'
              ? 12
              : id === 'sports_shop'
                ? 13
                : id === 'gun_shop'
                  ? 19
                  : id === 'bank'
                    ? 17
                    : id === 'garage'
                      ? 5
                      : id === 'police_station'
                        ? 9
                        : 10;
    const wallSignGeo = new THREE.PlaneGeometry(10, 2.5);
    const brandSignTex = brand
      ? makeBrandSignTexture(brand.name, brand.subtitle, brand.signBg, brand.signFg)
      : null;
    if (brandSignTex) disposables.push(brandSignTex);
    const wallSignMat = new THREE.MeshBasicMaterial({
      map: brandSignTex ?? textures.shopSigns[signIdx],
    });
    const wallSign = new THREE.Mesh(wallSignGeo, wallSignMat);
    wallSign.position.set(0, 4.3, -halfD + 0.3);
    group.add(wallSign);
    disposables.push(wallSignGeo, wallSignMat);

    // Counter
    const counterMat = makeMat({
      color: brand
        ? brand.counterColor
        : id === 'burger'
          ? 0xfacc15
          : id === 'clothes'
            ? 0xf472b6
            : id === 'market'
              ? 0x10b981
              : id === 'sports_shop'
                ? 0x38bdf8
                : id === 'gun_shop'
                  ? 0xb91c1c
                  : id === 'bank'
                    ? 0x92400e
                    : id === 'garage'
                      ? 0x0284c7
                      : 0x64748b,
      roughness: 0.45,
    });
    const counterGeo = new THREE.BoxGeometry(id === 'bank' ? 7.2 : 8.5, 1.25, 1.6);
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.position.set(id === 'bank' ? -2.2 : 0, 0.62, -4.5);
    group.add(counter);
    disposables.push(counterGeo);

    if (id === 'gun_shop') {
      // Strictly regulated Gun Shop display: ONLY 1 Pistol + 1 Bulletproof Vest!
      const steelMat = makeMat({ color: 0x1f2937, roughness: 0.35, metalness: 0.8 });
      const glassCaseMat = makeMat({ color: 0x93c5fd, roughness: 0.15, transparent: true, opacity: 0.38 });
      const vestMat = makeMat({ color: 0x1e3a8a, roughness: 0.8 });

      // Left showcase pedestal: 1 Tactical Pistol 9mm
      const pedL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.5), steelMat);
      pedL.position.set(-5.2, 0.55, 1.4);
      const caseL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 1.2), glassCaseMat);
      caseL.position.set(-5.2, 1.45, 1.4);
      const dispSlide = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.14), steelMat);
      dispSlide.position.set(-5.2, 1.38, 1.4);
      const dispGrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.13), steelMat);
      dispGrip.position.set(-5.42, 1.22, 1.4);
      group.add(pedL, caseL, dispSlide, dispGrip);

      // Right showcase pedestal: 1 Bulletproof Vest
      const pedR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.5), steelMat);
      pedR.position.set(5.2, 0.55, 1.4);
      const vestBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.45), vestMat);
      vestBody.position.set(5.2, 1.68, 1.4);
      const vestStrap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.48), steelMat);
      vestStrap.position.set(5.2, 1.55, 1.4);
      group.add(pedR, vestBody, vestStrap);
    } else if (id === 'burger') {
      const tableMat = makeMat({ color: 0xf8fafc, roughness: 0.4 });
      const seatMat = makeMat({ color: brand?.accentColors[0] ?? 0xdc2626, roughness: 0.5 });
      for (const tx of [-7, 7]) {
        for (const tz of [-1.5, 3.2]) {
          const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 10), tableMat);
          tbl.position.set(tx, 0.45, tz);
          const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.55, 8), seatMat);
          s1.position.set(tx - 1.5, 0.28, tz);
          const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.55, 8), seatMat);
          s2.position.set(tx + 1.5, 0.28, tz);
          group.add(tbl, s1, s2);
        }
      }
    } else if (id === 'clothes') {
      const rackColors = brand?.accentColors.length
        ? brand.accentColors
        : [0x06b6d4, 0xf472b6, 0xfacc15, 0x22c55e, 0x3b82f6];
      for (let i = 0; i < rackColors.length; i++) {
        const rx = -7 + i * 3.5;
        const stand = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.8, 0.7),
          makeMat({ color: rackColors[i], roughness: 0.6 }),
        );
        stand.position.set(rx, 0.9, 1.2);
        group.add(stand);
      }
    } else if (id === 'market') {
      const shelfMat = makeMat({ color: 0xe2e8f0, roughness: 0.5 });
      const prodColors = [0x22c55e, 0xef4444, 0x38bdf8, 0xfacc15];
      for (let i = 0; i < 4; i++) {
        const sx = -6.8 + i * 4.5;
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 4.2), shelfMat);
        shelf.position.set(sx, 1.1, 1.5);
        const topAccent = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 0.35, 4.2),
          makeMat({ color: prodColors[i], roughness: 0.5 }),
        );
        topAccent.position.set(sx, 2.3, 1.5);
        group.add(shelf, topAccent);
      }
    } else if (id === 'sports_shop') {
      const tableMat = makeMat({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
      const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (const tx of [-5.5, 5.5]) {
        const disp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 2.2), tableMat);
        disp.position.set(tx, 0.55, 1.5);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.2), screenMat);
        screen.position.set(tx, 1.65, 1.5);
        group.add(disp, screen);
      }
    } else if (id === 'dealer') {
      const plinthMat = makeMat({ color: 0x334155, roughness: 0.28, metalness: 0.65 });
      const plinthGeo = new THREE.CylinderGeometry(3.2, 3.45, 0.24, 20);
      const neonRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const neonRingGeo = new THREE.RingGeometry(3.2, 3.42, 24);
      neonRingGeo.rotateX(-Math.PI / 2);
      disposables.push(plinthGeo, neonRingMat, neonRingGeo);

      const showcaseSpecs: {
        kind: 'sports' | 'motorcycle' | 'convertible' | 'muscle';
        color: number;
        x: number;
        z: number;
        rotY: number;
      }[] = [
        { kind: 'sports', color: 0xef4444, x: -7.8, z: 2.2, rotY: 0.65 },
        { kind: 'convertible', color: 0xfacc15, x: 7.8, z: 2.2, rotY: -0.65 },
        { kind: 'motorcycle', color: 0x38bdf8, x: -7.8, z: -5.2, rotY: 0.9 },
        { kind: 'muscle', color: 0xf97316, x: 7.8, z: -5.2, rotY: -0.9 },
      ];

      for (const spec of showcaseSpecs) {
        const plinth = new THREE.Mesh(plinthGeo, plinthMat);
        plinth.position.set(spec.x, 0.12, spec.z);
        const neonRing = new THREE.Mesh(neonRingGeo, neonRingMat);
        neonRing.position.set(spec.x, 0.25, spec.z);
        const veh = createVehicleModel(spec.kind, spec.color, textures.contactShadow, tier, false);
        veh.root.position.set(spec.x, 0.24, spec.z);
        veh.root.rotation.y = spec.rotY;
        group.add(plinth, neonRing, veh.root);
      }

      // Luminous dealership showroom wall strip & central carpet aisle
      const carpetMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
      const aisle = new THREE.Mesh(new THREE.PlaneGeometry(3.8, halfD * 1.4), carpetMat);
      aisle.rotation.x = -Math.PI / 2;
      aisle.position.set(0, 0.02, 1.2);
      const wallNeon = new THREE.Mesh(new THREE.BoxGeometry(12, 0.22, 0.16), neonRingMat);
      wallNeon.position.set(0, 4.9, -halfD + 0.35);
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.16, 0.16),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      goldTrim.position.set(0, 5.25, -halfD + 0.35);
      group.add(aisle, wallNeon, goldTrim);
    } else if (id === 'bank') {
      const glassMat = makeMat({ color: 0xbae6fd, roughness: 0.15, metalness: 0.6 });
      const brassMat = makeMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
      const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.4, 0.14), glassMat);
      glassPanel.position.set(-2.2, 1.95, -4.0);
      group.add(glassPanel);
      for (const gx of [-5.2, -2.2, 0.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.22), brassMat);
        post.position.set(gx, 1.95, -4.0);
        group.add(post);
      }

      const steelMat = makeMat({ color: 0x475569, roughness: 0.3, metalness: 0.85 });
      const vaultFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, 2.2), steelMat);
      vaultFrame.position.set(6.6, 2.2, -7.8);
      const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.35, 18), steelMat);
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.rotation.z = 0.4;
      vaultDoor.position.set(5.4, 2.1, -6.55);
      const vaultWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 12), brassMat);
      vaultWheel.rotation.x = Math.PI / 2;
      vaultWheel.position.set(5.4, 2.1, -6.32);

      const goldMat = makeMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
      const cashMat = makeMat({ color: 0x22c55e, roughness: 0.65 });
      const lootTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.6), steelMat);
      lootTable.position.set(6.6, 0.45, -4.4);
      for (let g = 0; g < 3; g++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.38), goldMat);
        bar.position.set(5.8 + g * 0.75, 1.04, -4.5);
        const cash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.35), cashMat);
        cash.position.set(5.8 + g * 0.75, 1.02, -4.0);
        group.add(bar, cash);
      }

      for (const px of [-6.8, 2.4]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 8), brassMat);
        st.position.set(px, 0.52, 0.2);
        group.add(st);
      }

      group.add(vaultFrame, vaultDoor, vaultWheel, lootTable);

      const vaultRing = new THREE.Mesh(
        new THREE.RingGeometry(1.3, 1.75, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
      );
      vaultRing.rotation.x = -Math.PI / 2;
      vaultRing.position.set(6.6, 0.06, -2.6);
      group.add(vaultRing);
      vaultPos = { x: 6.6, z: -2.6, label: '[F] Roubar Cofre do Banco ($650–$950)' };
    } else if (id === 'garage') {
      const toolRedMat = makeMat({ color: 0xdc2626, roughness: 0.45, metalness: 0.4 });
      const tireMat = makeMat({ color: 0x18181b, roughness: 0.85 });
      const liftMat = makeMat({ color: 0x0284c7, roughness: 0.4, metalness: 0.5 });

      const toolbox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.35, 1.1), toolRedMat);
      toolbox.position.set(-7.5, 0.68, -7.8);
      group.add(toolbox);

      for (let t = 0; t < 4; t++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.18, 8, 14), tireMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(8.6, 0.22 + t * 0.36, -6.5);
        group.add(tire);
      }

      for (const lx of [-6.8, -3.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 0.35), liftMat);
        post.position.set(lx, 1.9, 1.2);
        group.add(post);
      }

      const bikeDisplay = createVehicleModel('motorcycle', 0x3b82f6, textures.contactShadow, tier, false);
      bikeDisplay.root.position.set(5.6, 0, 1.4);
      bikeDisplay.root.rotation.y = -0.5;
      group.add(bikeDisplay.root);
    } else if (id === 'police_station') {
      const deskMat = makeMat({ color: 0x475569, roughness: 0.7 });
      for (const dx of [-6.5, 6.5]) {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.6), deskMat);
        desk.position.set(dx, 0.45, 1.5);
        group.add(desk);
      }
    } else if (id === 'fire_station') {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 6.2, 10),
        makeMat({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }),
      );
      pole.position.set(-6.5, 3.1, -2.5);
      const truckModel = createVehicleModel('firetruck', 0xdc2626, textures.contactShadow, tier, false);
      truckModel.root.position.set(5.8, 0, 1.5);
      truckModel.root.rotation.y = -0.35;
      group.add(pole, truckModel.root);
    }
  }

  const ringGeo = new THREE.RingGeometry(1.3, 1.75, 24);
  ringGeo.rotateX(-Math.PI / 2);

  if (!isPrison) {
    const exitRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }),
    );
    exitRing.position.set(0, 0.05, halfD - 1.9);
    group.add(exitRing);
  }

  if (!isHouse) {
    const counterRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
    );
    counterRing.position.set(id === 'bank' ? -2.2 : 0, 0.05, isPrison ? 2.1 : -2.3);
    group.add(counterRing);
  }
  disposables.push(ringGeo);

  const counterLabel = brand
    ? brand.counterLabel
    : id === 'burger'
      ? "[F] Balcão Mc'Junior's (Comer ou Trabalhar)"
      : id === 'clothes'
        ? '[F] Provador / Comprar Roupas'
        : id === 'dealer'
          ? '[F] Vendedor / Comprar Carros e Motos'
          : id === 'market'
            ? '[F] Caixa do Mercado 24H (Colete e Saúde)'
            : id === 'sports_shop'
              ? '[F] Balcão Esportes & Tech (Tênis Turbo / Scanner)'
              : id === 'gun_shop'
                ? '[F] Loja de Armas (Pistola 9mm & Colete)'
                : id === 'bank'
                  ? '[F] Falar com Gerente Arthur (Banco / Assaltar)'
                  : id === 'garage'
                    ? '[F] Abrir Catálogo da Super Cars Zone'
                    : id === 'prison'
                      ? '[F] Falar com Guarda Johnson (Fiança $1.200)'
                      : id === 'police_station'
                        ? '[F] Falar com Oficial Ramirez / Turno NYPD'
                        : '[F] Falar com Capitão Torres / Turno Bombeiros';

  return {
    group,
    halfW,
    halfD,
    exitPos: { x: 0, z: halfD - 1.9 },
    counterPos: {
      x: id === 'bank' ? -2.2 : 0,
      z: isPrison ? 6.0 : -2.3,
      label: counterLabel,
    },
    vaultPos,
    houseSpots,
    prisonSpots,
    tvScreenMat,
    npcPos: isPrison ? { x: 0, z: 10.6 } : { x: id === 'bank' ? -2.2 : 0, z: -6.2 },
    disposables,
  };
}
