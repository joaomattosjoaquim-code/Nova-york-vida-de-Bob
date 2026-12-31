import * as THREE from 'three';
import {
  BROOKLYN_QUEENS_CONNECTOR,
  BoroughId,
  DRIVABLE_BRIDGES,
  DrivableBridgeDef,
  getAnyBridgeDeckHeight,
  PLAYABLE_BOROUGH_BOUNDS,
} from './mapGeography';
import { CityTextures } from './textures';
import type { BuildingCollider } from './city';

export interface OuterBoroughBuildResult {
  group: THREE.Group;
  colliders: BuildingCollider[];
  disposables: { dispose: () => void }[];
  lampLightPoints: { x: number; z: number; color: number }[];
  /** Toggles each outer borough hub & its bridge visibility smoothly based on player position and optional view frustum. */
  updateVisibility: (px: number, pz: number, viewRadius: number, frustum?: THREE.Frustum | null) => void;
  /** Runs lightweight ambient animations (rotating radar, lighthouse beam, ferry bob, circling jet). */
  update: (timeSec: number, isNight: boolean, twilight?: number) => void;
}

export function buildOuterBoroughs(textures: CityTextures): OuterBoroughBuildResult {
  const group = new THREE.Group();
  const colliders: BuildingCollider[] = [];
  const disposables: { dispose: () => void }[] = [];

  const lambertCache = new Map<string, THREE.MeshLambertMaterial>();
  const basicCache = new Map<string, THREE.MeshBasicMaterial>();
  const boxGeoCache = new Map<string, THREE.BoxGeometry>();

  const mkMat = (color: number, doubleSide = false): THREE.MeshLambertMaterial => {
    const key = `${color}_${doubleSide ? 1 : 0}`;
    let m = lambertCache.get(key);
    if (!m) {
      m = new THREE.MeshLambertMaterial({
        color,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      });
      lambertCache.set(key, m);
      disposables.push(m);
    }
    return m;
  };

  const mkTexMat = (map: THREE.Texture, color = 0xffffff, doubleSide = false): THREE.MeshLambertMaterial => {
    const m = new THREE.MeshLambertMaterial({
      map,
      color,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    disposables.push(m);
    return m;
  };

  const mkBasic = (color: number, opacity = 1): THREE.MeshBasicMaterial => {
    const key = `${color}_${opacity.toFixed(2)}`;
    let m = basicCache.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
        depthWrite: opacity === 1,
      });
      basicCache.set(key, m);
      disposables.push(m);
    }
    return m;
  };

  const getBoxGeo = (w: number, h: number, d: number): THREE.BoxGeometry => {
    const key = `${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let g = boxGeoCache.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d);
      boxGeoCache.set(key, g);
      disposables.push(g);
    }
    return g;
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const addBox = (
    parent: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = false,
  ) => {
    const mesh = new THREE.Mesh(getBoxGeo(w, h, d), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    if (collide) {
      colliders.push({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
      });
    }
    return mesh;
  };

  // Shared repeating sidewalk & grass materials using Manhattan's crisp procedural tiles!
  const matAsphalt = mkMat(0x232832);
  const matSidewalkPlain = mkMat(0xbec0ba);
  const sidewalkTileTex = textures.sidewalkTile.clone();
  sidewalkTileTex.wrapS = THREE.RepeatWrapping;
  sidewalkTileTex.wrapT = THREE.RepeatWrapping;
  sidewalkTileTex.repeat.set(3, 3);
  sidewalkTileTex.needsUpdate = true;
  disposables.push(sidewalkTileTex);
  const matSidewalkTiled = mkTexMat(sidewalkTileTex, 0xd8d7d0);

  const grassTileTex = textures.lawnGrassTile.clone();
  grassTileTex.wrapS = THREE.RepeatWrapping;
  grassTileTex.wrapT = THREE.RepeatWrapping;
  grassTileTex.repeat.set(4, 4);
  grassTileTex.needsUpdate = true;
  disposables.push(grassTileTex);
  const matGrass = mkTexMat(grassTileTex, 0xffffff);

  const matLaneYellow = mkBasic(0xfacc15);
  const matLaneWhite = mkBasic(0xf1f5f9);
  const matSteel = mkMat(0x475569);
  const matIron = mkMat(0x1f2937);
  const matConcrete = mkMat(0x94a3b8);
  const matStone = mkMat(0xcbd5e1);
  const matGlass = mkMat(0x38bdf8);
  const matGlassSoft = mkMat(0x7dd3fc);
  const matGlassDark = mkMat(0x1e3a5f);
  const matCream = mkMat(0xe8e0cd);
  const matWood = mkMat(0x7c5338);
  const matRoofDark = mkMat(0x2b313c);
  const matRedBrick = mkMat(0x944032);
  const matBrownstone = mkMat(0x8a4b38);
  const matTerracotta = mkMat(0xb35b3d);
  const matCopper = mkMat(0x8c5538);
  const matBronze = mkMat(0x5c422c);
  const matBrass = mkMat(0xb8860b);
  const matSilver = mkMat(0xcbd5e1);
  const matTealAccent = mkMat(0x0d9488);
  const matGoldTrim = mkMat(0xd4a017);
  const matNavy = mkMat(0x1e3a8a);
  const matLampBulb = mkBasic(0xfff3c4);
  const matBulbAmber = mkBasic(0xffcb6b);
  const matBulbTeal = mkBasic(0x99f6e4);
  const matBulbGold = mkBasic(0xfff099);
  const matWindowWarm = mkBasic(0xfde68a, 0.72);
  const matRedBeacon = mkBasic(0xef4444);
  const matBlueBeacon = mkBasic(0x38bdf8);
  const matGreenBeacon = mkBasic(0x22c55e);

  // Textured facades reused from Manhattan so outer boroughs look equally crisp & detailed!
  const matFacadeGlass = mkTexMat(textures.facadeGlass, 0xffffff);
  const matFacadeModern = mkTexMat(textures.facadeModern, 0xffffff);
  const matFacadeWarm = mkTexMat(textures.facadeWarm, 0xffffff);
  const matFacadeBrick = mkTexMat(textures.facadeBrick, 0xffffff);
  const matFacadeArtDeco = mkTexMat(textures.facadeArtDeco, 0xffffff);
  const matFacadeAptWarm = mkTexMat(textures.facadeApartment, 0xead8c8);
  const matFacadeAptCool = mkTexMat(textures.facadeApartment, 0xd4dde5);
  const matFacadeAptOlive = mkTexMat(textures.facadeApartment, 0xdfd8b8);
  const matFacadeBrownA = mkTexMat(textures.facadeBrownstone, 0xe8d0c0);
  const matFacadeBrownB = mkTexMat(textures.facadeBrownstone, 0xd8a898);
  const matFacadeBrownC = mkTexMat(textures.facadeBrownstone, 0xcab090);
  const matFacadeShop = mkTexMat(textures.facadeShop, 0xffffff);
  const matFacadeHouseCream = mkTexMat(textures.facadeHouse, 0xfef3c7);
  const matFacadeHouseBlue = mkTexMat(textures.facadeHouse, 0xbae6fd);
  const matFacadeHouseSage = mkTexMat(textures.facadeHouse, 0xbbf7d0);
  const matFacadeHouseCoral = mkTexMat(textures.facadeHouse, 0xfed7aa);
  const matFacadeHouseWhite = mkTexMat(textures.facadeHouse, 0xf8fafc);

  const makeRadialPoolTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0.0, 'rgba(255,244,210,0.92)');
      g.addColorStop(0.28, 'rgba(255,205,120,0.52)');
      g.addColorStop(0.62, 'rgba(255,165,65,0.18)');
      g.addColorStop(1.0, 'rgba(255,130,30,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c);
    disposables.push(t);
    return t;
  };
  const makeConeTex = () => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 96;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 96);
      g.addColorStop(0.0, 'rgba(255,238,185,0.55)');
      g.addColorStop(0.35, 'rgba(255,205,125,0.22)');
      g.addColorStop(0.75, 'rgba(255,175,90,0.05)');
      g.addColorStop(1.0, 'rgba(255,155,60,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 96);
    }
    const t = new THREE.CanvasTexture(c);
    disposables.push(t);
    return t;
  };
  const outerPoolTex = makeRadialPoolTex();
  const outerConeTex = makeConeTex();

  const matLampGlow = new THREE.MeshBasicMaterial({
    map: outerPoolTex,
    color: 0xffd27a,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const matGlowTeal = new THREE.MeshBasicMaterial({
    map: outerPoolTex,
    color: 0x5eead4,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const matGlowAmber = new THREE.MeshBasicMaterial({
    map: outerPoolTex,
    color: 0xffbe55,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const matConeWarm = new THREE.MeshBasicMaterial({
    map: outerConeTex,
    color: 0xffc978,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const matConeTeal = new THREE.MeshBasicMaterial({
    map: outerConeTex,
    color: 0x5eead4,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  disposables.push(matLampGlow, matGlowTeal, matGlowAmber, matConeWarm, matConeTeal);

  // Helper: creates crisp readable signage plates
  const makeSignMat = (title: string, subtitle: string, bgHex: string, fgHex: string, w = 512, h = 128) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = fgHex;
      ctx.lineWidth = Math.max(4, Math.round(h * 0.06));
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = fgHex;
      ctx.font = `900 ${Math.round(h * (subtitle ? 0.39 : 0.46))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, subtitle ? h * 0.41 : h * 0.52);
      if (subtitle) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${Math.round(h * 0.175)}px sans-serif`;
        ctx.fillText(subtitle, w / 2, h * 0.77);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    disposables.push(mat);
    return mat;
  };

  // ==================== REUSABLE DETAILED NYC PROPS ====================
  const sharedTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 6));
  const sharedCrownGeoA = trackGeo(new THREE.DodecahedronGeometry(2.3, 0));
  const sharedCrownGeoB = trackGeo(new THREE.DodecahedronGeometry(1.7, 0));
  const sharedPineGeoA = trackGeo(new THREE.ConeGeometry(3.2, 7.6, 7));
  const sharedPineGeoB = trackGeo(new THREE.ConeGeometry(2.3, 6.2, 7));
  const sharedTrunkMat = mkMat(0x5c4033);
  const sharedBulbGeo = trackGeo(new THREE.SphereGeometry(0.42, 6, 6));
  const sharedHaloGeo = trackGeo(new THREE.PlaneGeometry(15.5, 15.5));
  const sharedConeGeo = trackGeo(new THREE.CylinderGeometry(0.45, 4.9, 5.7, 8, 1, true));
  const sharedTankGeo = trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 3.2, 8));
  const sharedTankRoofGeo = trackGeo(new THREE.ConeGeometry(2.25, 1.5, 8));

  const addTree = (parent: THREE.Group, x: number, z: number, crownColor = 0x3b8a47, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const trunk = new THREE.Mesh(sharedTrunkGeo, sharedTrunkMat);
    trunk.position.y = 1.8;
    const crownA = new THREE.Mesh(sharedCrownGeoA, mkMat(crownColor));
    crownA.position.y = 4.6;
    const crownB = new THREE.Mesh(sharedCrownGeoB, mkMat(crownColor));
    crownB.position.set(0.95, 5.5, 0.45);
    g.add(trunk, crownA, crownB);
    parent.add(g);
  };

  const addPine = (parent: THREE.Group, x: number, z: number, color = 0x285a3a, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const trunk = new THREE.Mesh(sharedTrunkGeo, sharedTrunkMat);
    trunk.position.y = 1.8;
    const c1 = new THREE.Mesh(sharedPineGeoA, mkMat(color));
    c1.position.y = 5.4;
    const c2 = new THREE.Mesh(sharedPineGeoB, mkMat(color));
    c2.position.y = 8.4;
    g.add(trunk, c1, c2);
    parent.add(g);
  };

  type LampStyle = 'brooklyn' | 'queens' | 'bronx' | 'staten';
  const sharedLanternCapGeo = trackGeo(new THREE.ConeGeometry(0.62, 0.42, 6));
  const sharedDecoCollarGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.56, 0.45, 8));
  const sharedGlobeSmallGeo = trackGeo(new THREE.SphereGeometry(0.32, 6, 6));
  const sharedStringBulbGeo = trackGeo(new THREE.SphereGeometry(0.18, 5, 5));

  const nightHaloMeshes: THREE.Mesh[] = [];
  const lampLightPoints: { x: number; z: number; color: number }[] = [];
  const addLamp = (
    parent: THREE.Group,
    x: number,
    z: number,
    armDirX = 0,
    armDirZ = 0,
    height = 6.2,
    style: LampStyle = 'brooklyn',
  ) => {
    const dirX = armDirX === 0 && armDirZ === 0 ? 0 : armDirX;
    const dirZ = armDirZ;

    if (style === 'queens') {
      // Modern brushed-silver dual-arc LED lamp with glowing teal-white bars
      addBox(parent, 0.55, 0.75, 0.55, x, 0.37, z, matSteel);
      addBox(parent, 0.36, 0.25, 0.36, x, 0.85, z, matTealAccent);
      addBox(parent, 0.24, height - 0.6, 0.24, x, 0.8 + (height - 0.6) * 0.5, z, matSilver);
      const ax = dirX !== 0 || dirZ !== 0 ? dirX : 1;
      const az = dirZ;
      for (const s of [-1, 1]) {
        const sx = x + ax * s * 0.85;
        const sz = z + az * s * 0.85;
        addBox(parent, Math.abs(ax) * 1.15 + 0.14, 0.14, Math.abs(az) * 1.15 + 0.14, x + ax * s * 0.48, height + 0.2, z + az * s * 0.48, matSilver);
        addBox(parent, Math.abs(ax) * 0.72 + 0.26, 0.12, Math.abs(az) * 0.72 + 0.26, sx, height + 0.08, sz, matBulbTeal);
      }
      const halo = new THREE.Mesh(sharedHaloGeo, matGlowTeal);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x + dirX * 0.8, 0.24, z + dirZ * 0.8);
      const cone = new THREE.Mesh(sharedConeGeo, matConeTeal);
      cone.position.set(x + dirX * 0.8, 3.1, z + dirZ * 0.8);
      parent.add(halo, cone);
      nightHaloMeshes.push(halo, cone);
      lampLightPoints.push({ x: x + dirX * 0.8, z: z + dirZ * 0.8, color: 0x5eead4 });
      return;
    }

    if (style === 'bronx') {
      // Art-Deco tall steel pillar with stepped gold crown & twin frosted globes
      addBox(parent, 0.82, 0.72, 0.82, x, 0.36, z, matStone);
      addBox(parent, 0.56, 0.5, 0.56, x, 0.92, z, matIron);
      addBox(parent, 0.62, 0.18, 0.62, x, 1.24, z, matGoldTrim);
      addBox(parent, 0.34, height - 1.1, 0.34, x, 1.25 + (height - 1.1) * 0.5, z, matIron);
      const collar = new THREE.Mesh(sharedDecoCollarGeo, matGoldTrim);
      collar.position.set(x, height - 0.1, z);
      parent.add(collar);
      const px = dirX !== 0 ? 0 : 1;
      const pz = dirX !== 0 ? 1 : 0;
      addBox(parent, px * 2.1 + 0.2, 0.2, pz * 2.1 + 0.2, x, height - 0.2, z, matGoldTrim);
      for (const s of [-0.95, 0.95]) {
        const g = new THREE.Mesh(sharedGlobeSmallGeo, matBulbGold);
        g.position.set(x + px * s, height + 0.18, z + pz * s);
        parent.add(g);
      }
      const finial = new THREE.Mesh(sharedLanternCapGeo, matGoldTrim);
      finial.scale.set(0.45, 1.4, 0.45);
      finial.position.set(x, height + 0.48, z);
      parent.add(finial);
      const halo = new THREE.Mesh(sharedHaloGeo, matLampGlow);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x, 0.24, z);
      const cone = new THREE.Mesh(sharedConeGeo, matConeWarm);
      cone.position.set(x, 3.1, z);
      parent.add(halo, cone);
      nightHaloMeshes.push(halo, cone);
      lampLightPoints.push({ x, z, color: 0xffcc66 });
      return;
    }

    if (style === 'staten') {
      // Nautical harbor weathered-wood post with brass straps & hooded coastal lantern
      addBox(parent, 0.68, 0.55, 0.68, x, 0.27, z, matStone);
      addBox(parent, 0.34, height - 0.4, 0.34, x, 0.5 + (height - 0.4) * 0.5, z, matWood);
      addBox(parent, 0.42, 0.16, 0.42, x, 1.4, z, matBrass);
      addBox(parent, 0.42, 0.16, 0.42, x, height - 0.7, z, matBrass);
      const bx = x + dirX * 1.15;
      const bz = z + dirZ * 1.15;
      if (dirX !== 0 || dirZ !== 0) {
        addBox(parent, Math.abs(dirX) * 1.35 + 0.18, 0.18, Math.abs(dirZ) * 1.35 + 0.18, x + dirX * 0.58, height - 0.35, z + dirZ * 0.58, matBrass);
      }
      const hood = new THREE.Mesh(sharedLanternCapGeo, matBrass);
      hood.position.set(bx, height - 0.5, bz);
      parent.add(hood);
      const bulb = new THREE.Mesh(sharedBulbGeo, matBulbAmber);
      bulb.scale.setScalar(0.85);
      bulb.position.set(bx, height - 0.85, bz);
      parent.add(bulb);
      const halo = new THREE.Mesh(sharedHaloGeo, matGlowAmber);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(bx, 0.24, bz);
      const cone = new THREE.Mesh(sharedConeGeo, matConeWarm);
      cone.position.set(bx, 3.1, bz);
      parent.add(halo, cone);
      nightHaloMeshes.push(halo, cone);
      lampLightPoints.push({ x: bx, z: bz, color: 0xffb74d });
      return;
    }

    // Default 'brooklyn': curved bronze gooseneck heritage lamp + copper hood + amber acorn globe
    addBox(parent, 0.72, 0.68, 0.72, x, 0.34, z, matStone);
    const collar = new THREE.Mesh(sharedDecoCollarGeo, matBronze);
    collar.position.set(x, 0.88, z);
    parent.add(collar);
    addBox(parent, 0.28, height - 0.8, 0.28, x, 0.85 + (height - 0.8) * 0.5, z, matBronze);
    const bx = x + dirX * 1.35;
    const bz = z + dirZ * 1.35;
    if (dirX !== 0 || dirZ !== 0) {
      // Stepped gooseneck arch
      addBox(parent, Math.abs(dirX) * 0.75 + 0.18, 0.18, Math.abs(dirZ) * 0.75 + 0.18, x + dirX * 0.32, height + 0.05, z + dirZ * 0.32, matBronze);
      addBox(parent, Math.abs(dirX) * 0.85 + 0.16, 0.16, Math.abs(dirZ) * 0.85 + 0.16, x + dirX * 0.95, height + 0.22, z + dirZ * 0.95, matBronze);
      addBox(parent, 0.14, 0.38, 0.14, bx, height + 0.0, bz, matBronze);
    }
    const cap = new THREE.Mesh(sharedLanternCapGeo, matCopper);
    cap.position.set(bx, height - 0.18, bz);
    parent.add(cap);
    const bulb = new THREE.Mesh(sharedBulbGeo, matBulbAmber);
    bulb.position.set(bx, height - 0.52, bz);
    parent.add(bulb);
    const halo = new THREE.Mesh(sharedHaloGeo, matGlowAmber);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(bx, 0.24, bz);
    const cone = new THREE.Mesh(sharedConeGeo, matConeWarm);
    cone.position.set(bx, 3.1, bz);
    parent.add(halo, cone);
    nightHaloMeshes.push(halo, cone);
    lampLightPoints.push({ x: bx, z: bz, color: 0xffb74d });
  };

  const addBench = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = rotY;
    addBox(g, 3.0, 0.16, 0.75, 0, 0.52, 0, matWood);
    addBox(g, 3.0, 0.55, 0.14, 0, 0.88, -0.32, matWood);
    addBox(g, 0.18, 0.52, 0.68, -1.2, 0.26, 0, matIron);
    addBox(g, 0.18, 0.52, 0.68, 1.2, 0.26, 0, matIron);
    parent.add(g);
  };

  const addWaterTower = (parent: THREE.Group, x: number, roofY: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, roofY, z);
    for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      addBox(g, 0.26, 3.4, 0.26, lx, 1.7, lz, matIron);
    }
    const tank = new THREE.Mesh(sharedTankGeo, matWood);
    tank.position.y = 4.9;
    const roof = new THREE.Mesh(sharedTankRoofGeo, matSteel);
    roof.position.y = 7.25;
    g.add(tank, roof);
    parent.add(g);
  };

  const addCrosswalk = (parent: THREE.Group, x: number, z: number, alongX: boolean, roadWidth = 24) => {
    const stripes = 6;
    const step = roadWidth / (stripes + 1);
    for (let i = 1; i <= stripes; i++) {
      const offset = -roadWidth * 0.5 + i * step;
      if (alongX) {
        addBox(parent, 3.6, 0.04, 1.4, x, 0.14, z + offset, matLaneWhite);
      } else {
        addBox(parent, 1.4, 0.04, 3.6, x + offset, 0.14, z, matLaneWhite);
      }
    }
  };

  const addPatioTable = (parent: THREE.Group, x: number, z: number, umbrellaColor: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    addBox(g, 1.8, 0.14, 1.8, 0, 0.9, 0, matCream);
    addBox(g, 0.18, 0.9, 0.18, 0, 0.45, 0, matIron);
    addBox(g, 0.1, 2.5, 0.1, 0, 1.35, 0, matIron);
    const umb = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 0.85, 8)), mkMat(umbrellaColor));
    umb.position.y = 2.65;
    g.add(umb);
    for (const [cx, cz] of [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
      addBox(g, 0.55, 0.5, 0.55, cx, 0.25, cz, matIron);
    }
    parent.add(g);
  };

  const addDetailedBuilding = (
    parent: THREE.Group,
    opts: {
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      facadeMat: THREE.Material;
      corniceMat?: THREE.Material;
      hasWaterTower?: boolean;
      hasAcUnits?: boolean;
      hasFireEscape?: boolean;
      hasSkylight?: boolean;
      signTitle?: string;
      signSub?: string;
      signBg?: string;
      signFg?: string;
      signFace?: 'n' | 's' | 'e' | 'w';
      awningColor?: number;
      billboardIdx?: number;
      setbackTop?: boolean;
    },
  ) => {
    const {
      x,
      z,
      w,
      h,
      d,
      facadeMat,
      corniceMat = matCream,
      hasWaterTower,
      hasAcUnits,
      hasFireEscape,
      hasSkylight,
      signTitle,
      signSub,
      signBg = '#1e293b',
      signFg = '#facc15',
      signFace = 's',
      awningColor,
      billboardIdx,
      setbackTop,
    } = opts;

    // Ground-floor stone base plinth + textured body
    addBox(parent, w + 0.9, 1.5, d + 0.9, x, 0.75, z, matStone);
    addBox(parent, w, h, d, x, h * 0.5, z, facadeMat, true);

    // Sparse horizontal belt-course ledges on taller buildings
    if (h >= 20) {
      addBox(parent, w + 0.5, 0.46, d + 0.5, x, 5.2, z, corniceMat);
    }
    for (let ly = 18; ly < h - 4; ly += 16) {
      addBox(parent, w + 0.42, 0.36, d + 0.42, x, ly, z, matStone);
    }

    // Single cornice parapet + roof deck
    addBox(parent, w + 1.25, 0.95, d + 1.25, x, h + 0.45, z, corniceMat);
    addBox(parent, w - 1.2, 0.55, d - 1.2, x, h + 0.95, z, matRoofDark);

    // Ground-floor framed lobby/storefront glowing band on signFace
    const sfMat = awningColor !== undefined ? mkMat(awningColor) : matGlassDark;
    if (signFace === 's') {
      addBox(parent, Math.min(w - 5, 16), 3.2, 0.35, x, 2.35, z + d * 0.5 + 0.08, matWindowWarm);
      addBox(parent, Math.min(w - 4, 17.2), 0.45, 0.55, x, 4.05, z + d * 0.5 + 0.15, sfMat);
    } else if (signFace === 'n') {
      addBox(parent, Math.min(w - 5, 16), 3.2, 0.35, x, 2.35, z - d * 0.5 - 0.08, matWindowWarm);
      addBox(parent, Math.min(w - 4, 17.2), 0.45, 0.55, x, 4.05, z - d * 0.5 - 0.15, sfMat);
    } else if (signFace === 'e') {
      addBox(parent, 0.35, 3.2, Math.min(d - 5, 16), x + w * 0.5 + 0.08, 2.35, z, matWindowWarm);
      addBox(parent, 0.55, 0.45, Math.min(d - 4, 17.2), x + w * 0.5 + 0.15, 4.05, z, sfMat);
    } else {
      addBox(parent, 0.35, 3.2, Math.min(d - 5, 16), x - w * 0.5 - 0.08, 2.35, z, matWindowWarm);
      addBox(parent, 0.55, 0.45, Math.min(d - 4, 17.2), x - w * 0.5 - 0.15, 4.05, z, sfMat);
    }

    if (setbackTop && h >= 22) {
      const sh = h * 0.32;
      addBox(parent, w * 0.66, sh, d * 0.66, x, h + sh * 0.5 + 0.6, z, facadeMat);
      addBox(parent, w * 0.69, 0.9, d * 0.69, x, h + sh + 0.8, z, corniceMat);
      // Penthouse crown finial or antenna spire
      addBox(parent, w * 0.28, 3.2, d * 0.28, x, h + sh + 2.6, z, matIron);
      addBox(parent, 0.4, 5.5, 0.4, x, h + sh + 6.4, z, matSteel);
    } else {
      // Stairwell/elevator bulkhead housing gives real NYC skyline silhouette
      addBox(parent, Math.min(8, w * 0.22), 3.4, Math.min(6, d * 0.22), x + w * 0.2, h + 2.8, z + d * 0.18, matConcrete);
    }

    if (hasSkylight) {
      addBox(parent, Math.min(12, w * 0.38), 1.4, Math.min(9, d * 0.32), x - w * 0.12, h + 1.9, z - d * 0.12, matGlassSoft);
      addBox(parent, Math.min(12.6, w * 0.4), 0.35, Math.min(9.6, d * 0.34), x - w * 0.12, h + 1.3, z - d * 0.12, matIron);
    }

    if (hasWaterTower) {
      addWaterTower(parent, x - w * 0.22, h + 1.2, z + d * 0.16);
    }
    if (hasAcUnits) {
      addBox(parent, 3.2, 1.8, 2.4, x + w * 0.22, h + 2.1, z - d * 0.18, matSteel);
      addBox(parent, 2.4, 1.4, 2.0, x + w * 0.06, h + 1.9, z - d * 0.25, matConcrete);
    }

    // Classic wrought-iron zigzag fire escape landings on brick/residential faces
    if (hasFireEscape && h >= 18) {
      const fzOff = signFace === 's' ? d * 0.5 + 0.9 : signFace === 'n' ? -d * 0.5 - 0.9 : 0;
      const fxOff = signFace === 'e' ? w * 0.5 + 0.9 : signFace === 'w' ? -w * 0.5 - 0.9 : 0;
      const isZ = signFace === 's' || signFace === 'n';
      for (let fy = 9; fy < h - 3; fy += 5.4) {
        addBox(parent, isZ ? 8.2 : 1.7, 0.24, isZ ? 1.7 : 8.2, x + fxOff + (isZ ? w * 0.22 : 0), fy, z + fzOff + (isZ ? 0 : d * 0.22), matIron);
        addBox(parent, isZ ? 8.2 : 0.18, 0.85, isZ ? 0.18 : 8.2, x + fxOff + (isZ ? w * 0.22 : 0) + (signFace === 'e' ? 0.8 : signFace === 'w' ? -0.8 : 0), fy + 0.48, z + fzOff + (isZ ? 0 : d * 0.22) + (signFace === 's' ? 0.8 : signFace === 'n' ? -0.8 : 0), matIron);
      }
    }

    if (awningColor !== undefined) {
      const aMat = mkMat(awningColor);
      if (signFace === 's') {
        addBox(parent, w - 2.4, 0.45, 2.9, x, 4.35, z + d * 0.5 + 1.35, aMat);
        addBox(parent, w - 2.4, 0.35, 0.2, x, 4.1, z + d * 0.5 + 2.75, matCream);
      }
      if (signFace === 'n') {
        addBox(parent, w - 2.4, 0.45, 2.9, x, 4.35, z - d * 0.5 - 1.35, aMat);
        addBox(parent, w - 2.4, 0.35, 0.2, x, 4.1, z - d * 0.5 - 2.75, matCream);
      }
      if (signFace === 'e') {
        addBox(parent, 2.9, 0.45, d - 2.4, x + w * 0.5 + 1.35, 4.35, z, aMat);
        addBox(parent, 0.2, 0.35, d - 2.4, x + w * 0.5 + 2.75, 4.1, z, matCream);
      }
      if (signFace === 'w') {
        addBox(parent, 2.9, 0.45, d - 2.4, x - w * 0.5 - 1.35, 4.35, z, aMat);
        addBox(parent, 0.2, 0.35, d - 2.4, x - w * 0.5 - 2.75, 4.1, z, matCream);
      }
    }

    if (signTitle) {
      const sW = Math.min(20, (signFace === 'n' || signFace === 's' ? w : d) * 0.78);
      const sH = sW * 0.26;
      const signMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(sW, sH)),
        makeSignMat(signTitle, signSub ?? '', signBg, signFg),
      );
      if (signFace === 's') signMesh.position.set(x, 6.25, z + d * 0.5 + 0.38);
      if (signFace === 'n') {
        signMesh.position.set(x, 6.25, z - d * 0.5 - 0.38);
        signMesh.rotation.y = Math.PI;
      }
      if (signFace === 'e') {
        signMesh.position.set(x + w * 0.5 + 0.38, 6.25, z);
        signMesh.rotation.y = Math.PI / 2;
      }
      if (signFace === 'w') {
        signMesh.position.set(x - w * 0.5 - 0.38, 6.25, z);
        signMesh.rotation.y = -Math.PI / 2;
      }
      parent.add(signMesh);
    }

    if (billboardIdx !== undefined && textures.billboards.length > 0) {
      const bTex = textures.billboards[billboardIdx % textures.billboards.length];
      const bMat = new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide });
      disposables.push(bMat);
      const bW = Math.min(18, (signFace === 'n' || signFace === 's' ? w : d) * 0.7);
      const bMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bW, bW * 0.5)), bMat);
      const by = Math.max(12.5, h * 0.68);
      if (signFace === 's') bMesh.position.set(x, by, z + d * 0.5 + 0.42);
      if (signFace === 'n') {
        bMesh.position.set(x, by, z - d * 0.5 - 0.42);
        bMesh.rotation.y = Math.PI;
      }
      if (signFace === 'e') {
        bMesh.position.set(x + w * 0.5 + 0.42, by, z);
        bMesh.rotation.y = Math.PI / 2;
      }
      if (signFace === 'w') {
        bMesh.position.set(x - w * 0.5 - 0.42, by, z);
        bMesh.rotation.y = -Math.PI / 2;
      }
      parent.add(bMesh);
    }
  };

  // Architectural helper: charming coastal cottage with covered porch, pillars, trim, lit windows & chimney
  const addSlopedCottage = (
    parent: THREE.Group,
    hx: number,
    hz: number,
    wallMat: THREE.Material,
    roofHex: number,
    withFence = false,
  ) => {
    const rMat = mkMat(roofHex);
    addBox(parent, 22.8, 0.85, 17.8, hx, 0.42, hz, matStone);
    addBox(parent, 22, 9.2, 17, hx, 4.6, hz, wallMat, true);
    // Corner white trim boards
    for (const sx of [-10.9, 10.9]) {
      for (const sz of [-8.4, 8.4]) {
        addBox(parent, 0.75, 9.4, 0.75, hx + sx, 4.7, hz + sz, matCream);
      }
    }
    // Covered wooden front porch with columns + overhang roof + railing
    addBox(parent, 22.8, 0.85, 5.4, hx, 0.42, hz + 10.9, matWood);
    addBox(parent, 23.2, 0.6, 5.8, hx, 5.3, hz + 10.9, rMat);
    for (const px of [-10.2, -3.6, 3.6, 10.2]) {
      addBox(parent, 0.55, 4.8, 0.55, hx + px, 2.8, hz + 13.1, matCream);
    }
    addBox(parent, 6.2, 0.85, 0.28, hx - 6.9, 1.35, hz + 13.2, matCream);
    addBox(parent, 6.2, 0.85, 0.28, hx + 6.9, 1.35, hz + 13.2, matCream);
    // Front door & warm framed windows
    addBox(parent, 2.6, 4.4, 0.28, hx, 2.6, hz + 8.6, mkMat(roofHex));
    for (const wx of [-6.4, 6.4]) {
      addBox(parent, 3.4, 2.4, 0.28, hx + wx, 3.0, hz + 8.6, matCream);
      addBox(parent, 2.6, 1.7, 0.34, hx + wx, 3.0, hz + 8.62, matWindowWarm);
      addBox(parent, 3.4, 2.2, 0.28, hx + wx, 6.9, hz + 8.6, matCream);
      addBox(parent, 2.6, 1.5, 0.34, hx + wx, 6.9, hz + 8.62, matWindowWarm);
    }
    // Pitched hip roof + white fascia + brick chimney with cap
    addBox(parent, 23.4, 0.6, 18.4, hx, 9.4, hz, matCream);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16.6, 6.0, 4)), rMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(hx, 12.6, hz);
    parent.add(roof);
    addBox(parent, 2.0, 4.2, 2.0, hx + 5.8, 13.2, hz - 2.6, matRedBrick);
    addBox(parent, 2.5, 0.45, 2.5, hx + 5.8, 15.4, hz - 2.6, matStone);
    if (withFence) {
      addBox(parent, 26, 1.15, 0.35, hx, 0.6, hz + 15.2, matCream);
    }
  };

  // Architectural helper: park gazebo with octagonal steps, columns & finial
  const addGazebo = (parent: THREE.Group, x: number, z: number, roofHex = 0x334155) => {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.8, 0.9, 8)), matCream);
    base.position.set(x, 0.45, z);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.4, 4.2, 8)), mkMat(roofHex));
    roof.position.set(x, 6.8, z);
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 6, 6)), matGoldTrim);
    finial.position.set(x, 9.1, z);
    parent.add(base, roof, finial);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addBox(parent, 0.48, 4.8, 0.48, x + Math.cos(a) * 5.8, 2.8, z + Math.sin(a) * 5.8, matCream);
    }
    const gBulb = new THREE.Mesh(sharedGlobeSmallGeo, matBulbGold);
    gBulb.position.set(x, 4.5, z);
    parent.add(gBulb);
  };

  // Architectural helper: decorative borough entrance / district arch
  const addBannerArch = (
    parent: THREE.Group,
    x: number,
    z: number,
    span: number,
    rotY: number,
    trimMat: THREE.Material,
    title: string,
    sub: string,
    bgHex: string,
    fgHex: string,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    for (const s of [-1, 1]) {
      addBox(g, 2.4, 1.4, 2.4, s * span * 0.5, 0.7, 0, matStone);
      addBox(g, 1.6, 12.6, 1.6, s * span * 0.5, 6.8, 0, trimMat);
      addBox(g, 2.2, 0.9, 2.2, s * span * 0.5, 13.4, 0, matCream);
    }
    addBox(g, span + 2.8, 1.5, 2.0, 0, 12.6, 0, trimMat);
    const signF = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(Math.min(span - 2, 24), 4.2)),
      makeSignMat(title, sub, bgHex, fgHex),
    );
    signF.position.set(0, 12.8, 1.12);
    const signB = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(Math.min(span - 2, 24), 4.2)),
      makeSignMat(title, sub, bgHex, fgHex),
    );
    signB.position.set(0, 12.8, -1.12);
    signB.rotation.y = Math.PI;
    g.add(signF, signB);
    parent.add(g);
  };

  // Decorative festoon string lights strung between twin poles across lively plazas
  const addStringLightSpan = (
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    bulbColor = 0xffcb6b,
  ) => {
    addBox(parent, 0.3, 6.2, 0.3, x1, 3.1, z1, matIron);
    addBox(parent, 0.3, 6.2, 0.3, x2, 3.1, z2, matIron);
    const bMat = mkBasic(bulbColor);
    const count = 7;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const dip = Math.sin(t * Math.PI) * 1.1;
      const bulb = new THREE.Mesh(sharedStringBulbGeo, bMat);
      bulb.position.set(x1 + (x2 - x1) * t, 5.95 - dip, z1 + (z2 - z1) * t);
      parent.add(bulb);
    }
  };

  const addFlowerBed = (parent: THREE.Group, x: number, z: number, w: number, d: number, color: number) => {
    addBox(parent, w + 0.8, 0.45, d + 0.8, x, 0.22, z, matStone);
    addBox(parent, w, 0.55, d, x, 0.28, z, mkMat(0x2f6e3a));
    const fMat = mkMat(color);
    for (let fx = -w * 0.35; fx <= w * 0.35; fx += 2.2) {
      for (let fz = -d * 0.3; fz <= d * 0.3; fz += 2.2) {
        addBox(parent, 0.9, 0.42, 0.9, x + fx, 0.65, z + fz, fMat);
      }
    }
  };

  const addCommercialJet = (parent: THREE.Group, scale = 1): THREE.Group => {
    const jet = new THREE.Group();
    const fusMat = mkMat(0xf8fafc);
    const blueMat = mkMat(0x1d4ed8);
    const redStripe = mkMat(0xdc2626);
    const fus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.3, 30, 12)), fusMat);
    fus.rotation.z = Math.PI / 2;
    jet.add(fus);
    // Tapered nose cone & tail cone
    const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.3, 7.5, 12)), fusMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 18.7;
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.3, 8.2, 12)), fusMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -19.1;
    jet.add(nose, tail);
    // Airline stripe + cockpit windshield
    addBox(jet, 31, 0.45, 4.7, 0, 0.1, 0, redStripe);
    addBox(jet, 2.6, 0.9, 2.6, 16.2, 1.35, 0, matGlassDark);
    // Swept main wings + winglets + twin jet engines
    addBox(jet, 7.8, 0.65, 36, -0.8, -0.65, 0, fusMat);
    addBox(jet, 2.8, 3.0, 0.45, -1.5, 1.0, 18, blueMat);
    addBox(jet, 2.8, 3.0, 0.45, -1.5, 1.0, -18, blueMat);
    for (const side of [-1, 1]) {
      const eng = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.0, 5.2, 10)), matSteel);
      eng.rotation.z = Math.PI / 2;
      eng.position.set(1.2, -1.7, side * 8.2);
      jet.add(eng);
    }
    // Tail fin & horizontal stabilizers
    addBox(jet, 6.2, 8.2, 0.75, -16.8, 4.2, 0, blueMat);
    addBox(jet, 4.2, 0.5, 13.5, -17.2, 0.9, 0, fusMat);
    // Landing gear struts
    for (const [gx, gz] of [[11, 0], [-2.5, -4], [-2.5, 4]]) {
      addBox(jet, 0.45, 2.2, 0.45, gx, -2.5, gz, matIron);
      addBox(jet, 0.9, 0.9, 0.9, gx, -3.5, gz, matIron);
    }
    jet.scale.setScalar(scale);
    parent.add(jet);
    return jet;
  };

  // ==================== 1. BUILD THE 4 DRIVABLE BRIDGES (+ WELCOME ARCHES) ====================
  const buildBridgeSpan = (br: DrivableBridgeDef) => {
    const bg = new THREE.Group();
    const len = br.maxCoord - br.minCoord;
    const segs = 14;
    const accentMat = mkMat(br.accentColor);

    for (let i = 0; i < segs; i++) {
      const c0 = br.minCoord + (i / segs) * len;
      const c1 = br.minCoord + ((i + 1) / segs) * len;
      const cm = (c0 + c1) * 0.5;
      const segLen = Math.abs(c1 - c0) + 0.4;
      const y0 = getAnyBridgeDeckHeight(br.axis === 'ew' ? c0 : br.center, br.axis === 'ew' ? br.center : c0) ?? 0;
      const y1 = getAnyBridgeDeckHeight(br.axis === 'ew' ? c1 : br.center, br.axis === 'ew' ? br.center : c1) ?? 0;
      const ym = (y0 + y1) * 0.5;
      const slope = Math.atan2(y1 - y0, c1 - c0);

      const segGroup = new THREE.Group();
      if (br.axis === 'ew') {
        segGroup.position.set(cm, ym, br.center);
        segGroup.rotation.z = slope;
        const deck = new THREE.Mesh(getBoxGeo(segLen, 0.85, br.halfW * 2 + 1.2), matAsphalt);
        deck.position.y = -0.38;
        segGroup.add(deck);
        for (const side of [-1, 1]) {
          addBox(segGroup, segLen, 1.35, 0.65, 0, 0.62, side * (br.halfW + 0.35), matSteel);
          addBox(segGroup, segLen, 0.25, 0.8, 0, 1.3, side * (br.halfW + 0.35), accentMat);
        }
        if (i % 2 === 0) addBox(segGroup, segLen * 0.5, 0.08, 0.35, 0, 0.07, 0, matLaneYellow);
      } else {
        segGroup.position.set(br.center, ym, cm);
        segGroup.rotation.x = -slope;
        const deck = new THREE.Mesh(getBoxGeo(br.halfW * 2 + 1.2, 0.85, segLen), matAsphalt);
        deck.position.y = -0.38;
        segGroup.add(deck);
        for (const side of [-1, 1]) {
          addBox(segGroup, 0.65, 1.35, segLen, side * (br.halfW + 0.35), 0.62, 0, matSteel);
          addBox(segGroup, 0.8, 0.25, segLen, side * (br.halfW + 0.35), 1.3, 0, accentMat);
        }
        if (i % 2 === 0) addBox(segGroup, 0.35, 0.08, segLen * 0.5, 0, 0.07, 0, matLaneYellow);
      }
      bg.add(segGroup);
    }

    for (const frac of [0.28, 0.72]) {
      const tc = br.minCoord + frac * len;
      const ty = getAnyBridgeDeckHeight(br.axis === 'ew' ? tc : br.center, br.axis === 'ew' ? br.center : tc) ?? 3;
      const tower = new THREE.Group();
      if (br.axis === 'ew') {
        tower.position.set(tc, ty, br.center);
        for (const s of [-1, 1]) {
          addBox(tower, 3.6, 26, 2.4, 0, 12, s * (br.halfW + 1.2), matSteel);
          const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 8, 6)), matLampBulb);
          bulb.position.set(0, 25.5, s * (br.halfW + 1.2));
          tower.add(bulb);
        }
        addBox(tower, 3.2, 2.6, br.halfW * 2 + 2.8, 0, 20.5, 0, accentMat);
      } else {
        tower.position.set(br.center, ty, tc);
        for (const s of [-1, 1]) {
          addBox(tower, 2.4, 26, 3.6, s * (br.halfW + 1.2), 12, 0, matSteel);
          const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 8, 6)), matLampBulb);
          bulb.position.set(s * (br.halfW + 1.2), 25.5, 0);
          tower.add(bulb);
        }
        addBox(tower, br.halfW * 2 + 2.8, 2.6, 3.2, 0, 20.5, 0, accentMat);
      }
      bg.add(tower);
    }

    if (br.axis === 'ew') {
      colliders.push(
        { minX: br.minCoord + 10, maxX: br.maxCoord - 10, minZ: br.center - br.halfW - 1.5, maxZ: br.center - br.halfW + 0.1 },
        { minX: br.minCoord + 10, maxX: br.maxCoord - 10, minZ: br.center + br.halfW - 0.1, maxZ: br.center + br.halfW + 1.5 },
      );
    } else {
      colliders.push(
        { minX: br.center - br.halfW - 1.5, maxX: br.center - br.halfW + 0.1, minZ: br.minCoord + 10, maxZ: br.maxCoord - 10 },
        { minX: br.center + br.halfW - 0.1, maxX: br.center + br.halfW + 1.5, minZ: br.minCoord + 10, maxZ: br.maxCoord - 10 },
      );
    }

    group.add(bg);
    return bg;
  };

  const bridgeGroups: Record<string, THREE.Group> = {};
  for (const br of DRIVABLE_BRIDGES) {
    if (br.id === 'brooklyn_bridge') {
      const ext = new THREE.Group();
      addBox(ext, 84, 0.7, br.halfW * 2 + 2, 922, -0.22, br.center, matAsphalt);
      const signMat = makeSignMat('BROOKLYN', 'DUMBO · BROWNSTONES · ARENA', '#0f4c5c', '#67e8f9');
      const arch = new THREE.Group();
      arch.position.set(954, 0, br.center);
      addBox(arch, 1.3, 8.4, 1.3, 0, 4.2, -br.halfW - 0.6, matIron);
      addBox(arch, 1.3, 8.4, 1.3, 0, 4.2, br.halfW + 0.6, matIron);
      const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(17, 4.2)), signMat);
      signMesh.rotation.y = -Math.PI / 2;
      signMesh.position.set(0, 7.8, 0);
      arch.add(signMesh);
      ext.add(arch);
      group.add(ext);
      bridgeGroups[br.id] = ext;
    } else {
      const bg = buildBridgeSpan(br);
      const labelShort =
        br.targetBorough === 'queens' ? 'QUEENS' : br.targetBorough === 'bronx' ? 'BRONX' : 'STATEN ISLAND';
      const subShort =
        br.targetBorough === 'queens'
          ? 'LAGUARDIA · UNISPHERE · FLUSHING'
          : br.targetBorough === 'bronx'
            ? 'ESTÁDIO · ARTHUR AVE · CONCOURSE'
            : 'FERRY · VILA COSTEIRA · FAROL';
      const bgHex =
        br.targetBorough === 'queens' ? '#14532d' : br.targetBorough === 'bronx' ? '#423d13' : '#6c2f14';
      const fgHex =
        br.targetBorough === 'queens' ? '#86efac' : br.targetBorough === 'bronx' ? '#fde047' : '#fdba74';
      const signMat = makeSignMat(labelShort, subShort, bgHex, fgHex);
      const arch = new THREE.Group();
      if (br.axis === 'ew') {
        const ax = br.targetBorough === 'queens' ? 956 : -956;
        arch.position.set(ax, 0, br.center);
        addBox(arch, 1.3, 8.4, 1.3, 0, 4.2, -br.halfW - 0.6, matIron);
        addBox(arch, 1.3, 8.4, 1.3, 0, 4.2, br.halfW + 0.6, matIron);
        const sMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(17, 4.2)), signMat);
        sMesh.rotation.y = br.targetBorough === 'queens' ? -Math.PI / 2 : Math.PI / 2;
        sMesh.position.set(0, 7.8, 0);
        arch.add(sMesh);
      } else {
        arch.position.set(br.center, 0, -956);
        addBox(arch, 1.3, 8.4, 1.3, -br.halfW - 0.6, 4.2, 0, matIron);
        addBox(arch, 1.3, 8.4, 1.3, br.halfW + 0.6, 4.2, 0, matIron);
        const sMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(17, 4.2)), signMat);
        sMesh.position.set(0, 7.8, 0);
        arch.add(sMesh);
      }
      bg.add(arch);
      // Wide flush curved approach apron + lane dashes on Manhattan's coastal road side (ZERO side-snap or blocking curbs!)
      const apronGroup = new THREE.Group();
      const dashMat = mkBasic(0xfacc15);
      if (br.axis === 'ew') {
        const edgeX = br.targetBorough === 'queens' ? 720 : -720;
        const dir = br.targetBorough === 'queens' ? 1 : -1;
        for (const side of [-1, 1]) {
          const pts = [
            new THREE.Vector3(edgeX - dir * 4, 0.08, br.center + side * 52),
            new THREE.Vector3(edgeX - dir * 2, 0.08, br.center + side * 30),
            new THREE.Vector3(edgeX + dir * 2, 0.08, br.center + side * 14),
            new THREE.Vector3(edgeX + dir * 10, 0.08, br.center + side * 6),
            new THREE.Vector3(edgeX + dir * 18, 0.08, br.center + side * 3.2),
          ];
          const curve = new THREE.CatmullRomCurve3(pts);
          for (let d = 0; d < 9; d++) {
            const u = d / 8;
            const pt = curve.getPoint(u);
            const tan = curve.getTangent(u);
            const dash = new THREE.Mesh(getBoxGeo(3.1, 0.08, 0.34), dashMat);
            dash.position.set(pt.x, pt.y + 0.02, pt.z);
            dash.rotation.y = Math.atan2(-tan.z, tan.x);
            apronGroup.add(dash);
          }
        }
      } else {
        const edgeZ = -720;
        for (const side of [-1, 1]) {
          const pts = [
            new THREE.Vector3(br.center + side * 52, 0.08, edgeZ + 4),
            new THREE.Vector3(br.center + side * 30, 0.08, edgeZ + 2),
            new THREE.Vector3(br.center + side * 14, 0.08, edgeZ - 2),
            new THREE.Vector3(br.center + side * 6, 0.08, edgeZ - 10),
            new THREE.Vector3(br.center + side * 3.2, 0.08, edgeZ - 18),
          ];
          const curve = new THREE.CatmullRomCurve3(pts);
          for (let d = 0; d < 9; d++) {
            const u = d / 8;
            const pt = curve.getPoint(u);
            const tan = curve.getTangent(u);
            const dash = new THREE.Mesh(getBoxGeo(3.1, 0.08, 0.34), dashMat);
            dash.position.set(pt.x, pt.y + 0.02, pt.z);
            dash.rotation.y = Math.atan2(-tan.z, tan.x);
            apronGroup.add(dash);
          }
        }
      }
      bg.add(apronGroup);
      bridgeGroups[br.id] = bg;
    }
  }

  // Reusable helpers for outer-borough Police Precincts, Rival Burger Chains, Clothing Brands, Mini Cruisers, Parks & House Signs
  const policeBeacons: THREE.Mesh[] = [];
  const addPoliceCruiserProp = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0.12, z);
    cg.rotation.y = rotY;
    addBox(cg, 2.1, 0.85, 4.4, 0, 0.6, 0, matNavy);
    addBox(cg, 1.9, 0.72, 2.4, 0, 1.32, -0.2, mkMat(0xf8fafc));
    addBox(cg, 1.85, 0.55, 1.5, 0, 1.28, -0.2, matGlassSoft);
    const redB = new THREE.Mesh(getBoxGeo(0.55, 0.25, 0.42), matRedBeacon);
    redB.position.set(-0.4, 1.78, -0.2);
    const blueB = new THREE.Mesh(getBoxGeo(0.55, 0.25, 0.42), matBlueBeacon);
    blueB.position.set(0.4, 1.78, -0.2);
    cg.add(redB, blueB);
    policeBeacons.push(redB, blueB);
    parent.add(cg);
  };
  const addPolicePrecinct = (
    parent: THREE.Group,
    x: number,
    z: number,
    title: string,
    sub: string,
    face: 'n' | 's' | 'e' | 'w',
  ) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    addBox(pg, 30, 14, 24, 0, 7, 0, matCream, true);
    addBox(pg, 31.2, 2.2, 25.2, 0, 14.5, 0, matNavy);
    addBox(pg, 30.8, 2.8, 24.8, 0, 1.4, 0, matStone);
    const bRed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.7, 8, 6)), matRedBeacon);
    bRed.position.set(-5, 16.5, 0);
    const bBlue = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.7, 8, 6)), matBlueBeacon);
    bBlue.position.set(5, 16.5, 0);
    pg.add(bRed, bBlue);
    policeBeacons.push(bRed, bBlue);
    const sMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 4.6)),
      makeSignMat(title, sub, '#0c2461', '#93c5fd'),
    );
    if (face === 's') { sMesh.position.set(0, 10.2, 12.2); }
    else if (face === 'n') { sMesh.position.set(0, 10.2, -12.2); sMesh.rotation.y = Math.PI; }
    else if (face === 'w') { sMesh.position.set(-15.2, 10.2, 0); sMesh.rotation.y = -Math.PI / 2; }
    else { sMesh.position.set(15.2, 10.2, 0); sMesh.rotation.y = Math.PI / 2; }
    pg.add(sMesh);
    parent.add(pg);
    colliders.push({ minX: x - 15.5, maxX: x + 15.5, minZ: z - 12.5, maxZ: z + 12.5 });
  };
  const addStorefrontBadge = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    title: string,
    sub: string,
    bgHex: string,
    fgHex: string,
    awningHex: number,
    face: 'n' | 's' | 'e' | 'w',
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    if (face === 'n') sg.rotation.y = Math.PI;
    else if (face === 'w') sg.rotation.y = -Math.PI / 2;
    else if (face === 'e') sg.rotation.y = Math.PI / 2;
    addBox(sg, 14, 0.55, 3.6, 0, -2.4, 1.8, mkMat(awningHex));
    const sm = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(15, 3.2)),
      makeSignMat(title, sub, bgHex, fgHex),
    );
    sm.position.set(0, 0.2, 0.45);
    sg.add(sm);
    parent.add(sg);
  };
  const addForSaleBadge = (parent: THREE.Group, x: number, z: number, label: string, price: string) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    addBox(fg, 0.35, 3.6, 0.35, 0, 1.8, 0, matCream);
    const sm = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.8, 2.2)),
      makeSignMat('À VENDA · ' + price, label, '#78350f', '#fef08a'),
    );
    sm.position.set(0, 3.4, 0.24);
    fg.add(sm);
    const smBack = sm.clone();
    smBack.position.set(0, 3.4, -0.24);
    smBack.rotation.y = Math.PI;
    fg.add(smBack);
    parent.add(fg);
  };
  const addMiniPondPark = (
    parent: THREE.Group,
    px: number,
    pz: number,
    pw: number,
    pd: number,
    parkName: string,
    flowerHexA: number,
    flowerHexB: number,
  ) => {
    addBox(parent, pw, 0.14, pd, px, 0.06, pz, matGrass);
    const pond = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(Math.min(pw, pd) * 0.28, Math.min(pw, pd) * 0.28, 0.24, 18)),
      mkMat(0x0ea5e9),
    );
    pond.position.set(px, 0.09, pz);
    parent.add(pond);
    // Cute wooden arched footbridge across the pond
    addBox(parent, Math.min(pw, pd) * 0.62, 0.42, 4.2, px, 0.55, pz, matWood);
    addBox(parent, Math.min(pw, pd) * 0.62, 0.8, 0.32, px, 1.0, pz - 1.9, matCream);
    addBox(parent, Math.min(pw, pd) * 0.62, 0.8, 0.32, px, 1.0, pz + 1.9, matCream);
    addFlowerBed(parent, px - pw * 0.3, pz, 8, Math.min(12, pd * 0.35), flowerHexA);
    addFlowerBed(parent, px + pw * 0.3, pz, 8, Math.min(12, pd * 0.35), flowerHexB);
    addBench(parent, px - pw * 0.2, pz + pd * 0.32, 0);
    addBench(parent, px + pw * 0.2, pz - pd * 0.32, Math.PI);
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(14, 2.8)),
      makeSignMat(parkName, 'PARQUE DE NOVA YORK', '#14532d', '#bbf7d0'),
    );
    signBoard.position.set(px, 3.6, pz - pd * 0.45);
    parent.add(signBoard);
    addBox(parent, 0.35, 3.6, 0.35, px - 6.4, 1.8, pz - pd * 0.45, matWood);
    addBox(parent, 0.35, 3.6, 0.35, px + 6.4, 1.8, pz - pd * 0.45, matWood);
  };

  // Brooklyn ↔ Queens paved border avenue (x=1200, z=-165..-95)
  const connectorGroup = new THREE.Group();
  const cW = BROOKLYN_QUEENS_CONNECTOR.maxX - BROOKLYN_QUEENS_CONNECTOR.minX;
  const cD = BROOKLYN_QUEENS_CONNECTOR.maxZ - BROOKLYN_QUEENS_CONNECTOR.minZ;
  const cX = (BROOKLYN_QUEENS_CONNECTOR.minX + BROOKLYN_QUEENS_CONNECTOR.maxX) * 0.5;
  const cZ = (BROOKLYN_QUEENS_CONNECTOR.minZ + BROOKLYN_QUEENS_CONNECTOR.maxZ) * 0.5;
  addBox(connectorGroup, cW, 0.25, cD, cX, 0.0, cZ, matAsphalt);
  addBox(connectorGroup, 0.5, 0.08, cD - 4, cX, 0.14, cZ, matLaneYellow);
  addLamp(connectorGroup, cX - 13, -130, 1, 0);
  addLamp(connectorGroup, cX + 13, -130, -1, 0);
  group.add(connectorGroup);

  // ==================== 2. BROOKLYN (DUMBO, Brownstones, Bedford Ave, Barclays Arena, Court & Park) ====================
  const brooklynGroup = new THREE.Group();
  const bkLights: THREE.Mesh[] = [];
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.brooklyn;
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;

    // Raised textured sidewalks across Brooklyn
    addBox(brooklynGroup, w, 0.5, d, cx, -0.15, cz, matSidewalkTiled);
    // Main E-W & N-S avenues + perimeter promenade
    addBox(brooklynGroup, w - 6, 0.16, 26, cx, 0.05, 64, matAsphalt);
    addBox(brooklynGroup, w - 12, 0.16, 24, cx, 0.05, 290, matAsphalt);
    addBox(brooklynGroup, 26, 0.16, d - 6, 1200, 0.05, cz, matAsphalt);
    addBox(brooklynGroup, 22, 0.16, d - 16, 1370, 0.05, cz, matAsphalt);
    // Road stripes
    for (let x = r.minX + 20; x < r.maxX - 16; x += 22) {
      addBox(brooklynGroup, 9, 0.05, 0.42, x, 0.14, 64, matLaneYellow);
      addBox(brooklynGroup, 9, 0.05, 0.42, x, 0.14, 290, matLaneYellow);
    }
    for (let z = r.minZ + 18; z < r.maxZ - 16; z += 22) {
      addBox(brooklynGroup, 0.42, 0.05, 9, 1200, 0.14, z, matLaneYellow);
      addBox(brooklynGroup, 0.42, 0.05, 9, 1370, 0.14, z, matLaneYellow);
    }
    addCrosswalk(brooklynGroup, 1184, 64, true, 24);
    addCrosswalk(brooklynGroup, 1216, 64, true, 24);
    addCrosswalk(brooklynGroup, 1200, 48, false, 24);
    addCrosswalk(brooklynGroup, 1200, 80, false, 24);
    addCrosswalk(brooklynGroup, 1200, 276, false, 22);
    addCrosswalk(brooklynGroup, 1200, 304, false, 22);
    addCrosswalk(brooklynGroup, 1356, 64, true, 24);
    addCrosswalk(brooklynGroup, 1384, 64, true, 24);

    // DUMBO Waterfront Park Promenade & wooden piers overlooking Manhattan!
    addBox(brooklynGroup, 24, 0.16, d - 16, r.minX + 12, 0.09, cz, matWood);
    for (let lz = -70; lz <= 420; lz += 58) {
      addLamp(brooklynGroup, r.minX + 20, lz, -1, 0, 5.8, 'brooklyn');
      if (lz % 116 === 0 && Math.abs(lz - 64) > 25) {
        addBench(brooklynGroup, r.minX + 10, lz, Math.PI / 2);
      }
    }
    // Small waterfront lookout deck on west side
    addBox(brooklynGroup, 26, 0.65, 34, r.minX - 10, 0.12, 185, matWood);
    addBench(brooklynGroup, r.minX - 16, 178, Math.PI / 2);
    addBench(brooklynGroup, r.minX - 16, 192, Math.PI / 2);

    // --- DUMBO Brick Lofts & Creative District (North-West Brooklyn) ---
    addDetailedBuilding(brooklynGroup, {
      x: 1055, z: -26, w: 68, h: 28, d: 52,
      facadeMat: matFacadeBrick, corniceMat: matIron,
      hasWaterTower: true, hasAcUnits: true,
      signTitle: 'DUMBO LOFTS', signSub: 'ESTÚDIOS & GALERIAS',
      signBg: '#451a03', signFg: '#fde68a', signFace: 's',
      awningColor: 0x0f766e, billboardIdx: 12,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1138, z: -28, w: 54, h: 22, d: 48,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'EMPIRE STORES', signSub: 'CAFÉ & MERCADO',
      signBg: '#1c1917', signFg: '#facc15', signFace: 's',
      awningColor: 0x991b1b,
    });
    // Classic Brooklyn Brownstone Rowhouses (textured facades + stoops + iron railings!)
    const brMats = [matFacadeBrownA, matFacadeBrownB, matFacadeBrownC, matFacadeBrownA, matFacadeBrownB, matFacadeBrownC, matFacadeBrownA];
    for (let i = 0; i < 7; i++) {
      const hx = 1012 + i * 24;
      const bh = 18 + (i % 3) * 2.8;
      addBox(brooklynGroup, 22.8, bh, 32, hx, bh * 0.5, 136, brMats[i], true);
      addBox(brooklynGroup, 23.6, 1.5, 33, hx, bh + 0.7, 136, i % 2 === 0 ? matCream : matStone);
      // Brownstone front stoop + wrought-iron railing
      addBox(brooklynGroup, 7.6, 2.1, 6.2, hx, 1.05, 117.2, matStone);
      addBox(brooklynGroup, 0.3, 2.6, 6.2, hx - 3.7, 1.6, 117.2, matIron);
      addBox(brooklynGroup, 0.3, 2.6, 6.2, hx + 3.7, 1.6, 117.2, matIron);
      if (i === 1 || i === 4) addWaterTower(brooklynGroup, hx, bh + 1.1, 140);
    }

    // Second dense row of Williamsburg/Bedford apartment & retail buildings (North-East Brooklyn)
    addDetailedBuilding(brooklynGroup, {
      x: 1285, z: -26, w: 66, h: 36, d: 52,
      facadeMat: matFacadeAptCool, corniceMat: matCream,
      hasWaterTower: true, setbackTop: true,
      signTitle: 'BEDFORD AVE', signSub: 'MODA & VINIL',
      signBg: '#1e1b4b', signFg: '#f472b6', signFace: 's',
      awningColor: 0x1d4ed8, billboardIdx: 11,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1435, z: -22, w: 58, h: 42, d: 56,
      facadeMat: matFacadeGlass, corniceMat: matSteel,
      hasAcUnits: true, setbackTop: true,
      signTitle: 'WILLIAMS TOWER', signSub: 'BROOKLYN NORTH',
      signBg: '#0f172a', signFg: '#38bdf8', signFace: 'w',
      billboardIdx: 7,
    });

    // --- Bedford Ave bustling shops + Bklyn Diner + Café Patio (South of z=64, around z=155..255) ---
    addDetailedBuilding(brooklynGroup, {
      x: 1272, z: 168, w: 52, h: 14, d: 42,
      facadeMat: matFacadeShop, corniceMat: matCream,
      signTitle: 'BKLYN DINER', signSub: 'PIZZA & HAMBÚRGUER 24H',
      signBg: '#0f766e', signFg: '#fef08a', signFace: 's',
      awningColor: 0x0d9488,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1326, z: 168, w: 42, h: 20, d: 42,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      signTitle: 'BEDFORD PIZZA', signSub: 'FATIA QUENTE $5',
      signBg: '#7f1d1d', signFg: '#facc15', signFace: 's',
      awningColor: 0xdc2626, billboardIdx: 8,
    });
    // Outdoor diner patio with umbrellas!
    addPatioTable(brooklynGroup, 1254, 206, 0x0d9488);
    addPatioTable(brooklynGroup, 1272, 206, 0xf59e0b);
    addPatioTable(brooklynGroup, 1290, 206, 0xdc2626);
    addPatioTable(brooklynGroup, 1308, 206, 0x0d9488);

    // Tall modern Downtown Brooklyn towers (East edge x=1432)
    addDetailedBuilding(brooklynGroup, {
      x: 1432, z: 162, w: 56, h: 52, d: 62,
      facadeMat: matFacadeArtDeco, corniceMat: matCream,
      hasAcUnits: true, setbackTop: true,
      signTitle: 'METROTECH', signSub: 'BROOKLYN CENTER',
      signBg: '#0c4a6e', signFg: '#fef08a', signFace: 'w',
      billboardIdx: 3,
    });

    // --- Barclays-style Copper Ribbed Arena (cleanly centered inside block x:1224..1346, z:324..444 — ZERO overlap with x=1370 road!) ---
    const arenaX = 1288;
    const arenaZ = 382;
    const arenaPlinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(52, 56, 1.4, 24)), matSidewalkPlain);
    arenaPlinth.position.set(arenaX, 0.7, arenaZ);
    brooklynGroup.add(arenaPlinth);
    const arenaBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(46, 41, 24, 24)), matCopper);
    arenaBody.position.set(arenaX, 13, arenaZ);
    brooklynGroup.add(arenaBody);
    // Steel rust ribs wrapping the iconic bowl silhouette
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rib = new THREE.Mesh(getBoxGeo(1.8, 25, 2.2), matIron);
      rib.position.set(arenaX + Math.cos(ang) * 44, 13, arenaZ + Math.sin(ang) * 44);
      rib.rotation.y = -ang;
      brooklynGroup.add(rib);
    }
    const arenaRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(43, 47, 3.2, 24)), matIron);
    arenaRoof.position.set(arenaX, 26.2, arenaZ);
    brooklynGroup.add(arenaRoof);
    const arenaGlow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(45.5, 1.2, 6, 32)), mkBasic(0x38bdf8));
    arenaGlow.rotation.x = Math.PI / 2;
    arenaGlow.position.set(arenaX, 19.5, arenaZ);
    brooklynGroup.add(arenaGlow);
    bkLights.push(arenaGlow);
    const arenaSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(30, 6.2)),
      makeSignMat('BROOKLYN ARENA', 'BASQUETE & GRANDES SHOWS', '#0f172a', '#38bdf8'),
    );
    arenaSign.position.set(arenaX - 45, 12.5, arenaZ);
    arenaSign.rotation.y = -Math.PI / 2;
    brooklynGroup.add(arenaSign);
    colliders.push({ minX: arenaX - 42, maxX: arenaX + 42, minZ: arenaZ - 42, maxZ: arenaZ + 42 });

    // East Brooklyn Heights residential block (fills east of x=1370 cleanly!)
    addDetailedBuilding(brooklynGroup, {
      x: 1432, z: 356, w: 54, h: 30, d: 46,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'PARK SLOPE', signSub: 'RESIDÊNCIAS',
      signBg: '#0f4c5c', signFg: '#fef08a', signFace: 'w',
      awningColor: 0x0e7490,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1432, z: 416, w: 54, h: 24, d: 42,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      signTitle: 'BROOKLYN LOFT', signSub: 'ESTÚDIOS & CAFÉ',
      signBg: '#1c1917', signFg: '#67e8f9', signFace: 'w',
      awningColor: 0x0284c7,
    });

    // --- Lush Prospect-style Mini Park (Fountain, Gazebo, Curved Lawn & Trees) ---
    addBox(brooklynGroup, 126, 0.14, 96, 1085, 0.05, 224, matGrass);
    // Circular stone fountain plaza
    const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13, 14, 0.6, 18)), matStone);
    fBase.position.set(1085, 0.35, 224);
    const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.5, 10.5, 0.72, 18)), mkMat(0x0ea5e9));
    fWater.position.set(1085, 0.38, 224);
    const fSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 2.2, 5.2, 10)), matCream);
    fSpire.position.set(1085, 2.8, 224);
    brooklynGroup.add(fBase, fWater, fSpire);
    addFlowerBed(brooklynGroup, 1044, 224, 16, 8, 0xf43f5e);
    addFlowerBed(brooklynGroup, 1126, 224, 16, 8, 0xfacc15);
    addBench(brooklynGroup, 1068, 224, Math.PI / 2);
    addBench(brooklynGroup, 1102, 224, -Math.PI / 2);
    for (const [tx, tz] of [
      [1035, 192], [1072, 190], [1128, 194], [1036, 256], [1125, 256],
      [992, 112], [992, 325], [1172, 196], [1172, 252],
    ]) {
      addTree(brooklynGroup, tx, tz, tx % 2 === 0 ? 0x3f8f4e : 0x2f7a3e, 1.15);
    }

    // --- Detailed Iconic Brooklyn Street Basketball Court (x=1090, z=365) ---
    const court = new THREE.Group();
    addBox(court, 72, 0.14, 48, 1090, 0.08, 365, matStone);
    addBox(court, 64, 0.16, 40, 1090, 0.1, 365, mkMat(0x1f6b7a));
    addBox(court, 14, 0.18, 15, 1065, 0.11, 365, mkMat(0xea580c));
    addBox(court, 14, 0.18, 15, 1115, 0.11, 365, mkMat(0xea580c));
    addBox(court, 0.6, 0.18, 40, 1090, 0.12, 365, matLaneWhite);
    const centerRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.5, 5.1, 20)), matLaneWhite);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(1090, 0.19, 365);
    court.add(centerRing);
    for (const hx of [1060, 1120]) {
      const dir = hx < 1090 ? 1 : -1;
      addBox(court, 0.65, 4.8, 0.65, hx, 2.4, 365, matIron);
      addBox(court, 1.4, 0.35, 0.35, hx + dir * 0.7, 4.1, 365, matIron);
      addBox(court, 0.3, 2.3, 3.6, hx + dir * 1.4, 4.1, 365, matCream);
      addBox(court, 1.1, 0.16, 1.1, hx + dir * 1.9, 3.35, 365, mkMat(0xf97316));
    }
    // Spectators bleachers along south edge
    for (let s = 0; s < 3; s++) {
      addBox(court, 38, 0.7, 1.8, 1090, 0.5 + s * 0.85, 392 + s * 1.9, matSteel);
    }
    // Chain-link fence corner posts
    for (const [fx, fz] of [[1055, 342], [1090, 342], [1125, 342], [1055, 388], [1125, 388]]) {
      addBox(court, 0.35, 5.2, 0.35, fx, 2.6, fz, matSteel);
    }
    brooklynGroup.add(court);

    // Rival Burger Chain (King's Grill), New Clothing Brand (Bklyn Threads), NYPD 78th Precinct & House For Sale sign!
    addStorefrontBadge(brooklynGroup, 1272, 6.2, 189.2, "KING'S GRILL", 'HAMBÚRGUER · ENTRE [F]', '#7f1d1d', '#fef08a', 0xdc2626, 's');
    addStorefrontBadge(brooklynGroup, 1285, 6.2, 0.4, 'BKLYN THREADS', 'MODA BROOKLYN · [F]', '#500724', '#f9a8d4', 0xdb2777, 's');
    addPolicePrecinct(brooklynGroup, 1435, 102, 'NYPD 78th', 'BROOKLYN · [F]', 'w');
    addPoliceCruiserProp(brooklynGroup, 1408, 102, Math.PI / 2);
    addForSaleBadge(brooklynGroup, 1036, 110, 'BROWNSTONE DUMBO', '$1.600');
    // Expanded Prospect Park footbridge & park sign!
    addBox(brooklynGroup, 28, 0.46, 4.6, 1085, 0.72, 224, matWood);
    addBox(brooklynGroup, 28, 0.75, 0.3, 1085, 1.2, 222, matCream);
    addBox(brooklynGroup, 28, 0.75, 0.3, 1085, 1.2, 226, matCream);
    const bkParkSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(18, 3.2)),
      makeSignMat('PROSPECT PARK', 'BROOKLYN · ÁREA VERDE', '#14532d', '#bbf7d0'),
    );
    bkParkSign.position.set(1085, 4.0, 178);
    brooklynGroup.add(bkParkSign);

    // Extra dense Brooklyn blocks: DUMBO Market, Bedford Vinyl, Cobble Hill, Gowanus Gallery & Gazebo!
    addDetailedBuilding(brooklynGroup, {
      x: 1055, z: -84, w: 68, h: 18, d: 34,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasFireEscape: true, hasSkylight: true,
      signTitle: 'DUMBO MARKET', signSub: 'FEIRA & ARTESANATO',
      signBg: '#451a03', signFg: '#fde68a', signFace: 's',
      awningColor: 0xb45309,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1288, z: 112, w: 66, h: 18, d: 32,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      hasFireEscape: true,
      signTitle: 'WILLIAMSBURG VINIL', signSub: 'DISCOS & BRECHÓ',
      signBg: '#312e81', signFg: '#f472b6', signFace: 's',
      awningColor: 0x4f46e5,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1432, z: 242, w: 54, h: 28, d: 44,
      facadeMat: matFacadeBrownB, corniceMat: matCream,
      hasWaterTower: true, hasFireEscape: true,
      signTitle: 'COBBLE HILL', signSub: 'RESIDÊNCIAS BROOKLYN',
      signBg: '#1c1917', signFg: '#fde047', signFace: 'w',
      awningColor: 0x0f766e,
    });
    addDetailedBuilding(brooklynGroup, {
      x: 1090, z: 432, w: 82, h: 14, d: 28,
      facadeMat: matFacadeBrick, corniceMat: matIron,
      hasSkylight: true,
      signTitle: 'GOWANUS GALLERY', signSub: 'ARTE & MÚSICA AO VIVO',
      signBg: '#0f172a', signFg: '#fb923c', signFace: 'n',
      awningColor: 0xea580c,
    });
    // Parkside Gazebo & welcoming Brooklyn Arch + festive cafe string lights!
    addGazebo(brooklynGroup, 1085, 256, 0x0f766e);
    addBannerArch(brooklynGroup, 1010, 64, 30, Math.PI / 2, matBronze, 'BROOKLYN', 'DUMBO & BEDFORD AVE', '#451a03', '#fde68a');
    addStringLightSpan(brooklynGroup, 1252, 200, 1310, 200, 0xffcb6b);
    addStringLightSpan(brooklynGroup, 1252, 214, 1310, 214, 0xffcb6b);

    // Brooklyn heritage bronze gooseneck streetlamps along ALL avenues
    for (let x = 995; x <= 1455; x += 64) {
      addLamp(brooklynGroup, x, 48, 0, 1, 6.2, 'brooklyn');
      addLamp(brooklynGroup, x, 80, 0, -1, 6.2, 'brooklyn');
      addLamp(brooklynGroup, x, 274, 0, 1, 6.2, 'brooklyn');
    }
    for (let z = -60; z <= 420; z += 76) {
      if (Math.abs(z - 64) < 22 || Math.abs(z - 290) < 22) continue;
      addLamp(brooklynGroup, 1184, z, 1, 0, 6.2, 'brooklyn');
      addLamp(brooklynGroup, 1216, z, -1, 0, 6.2, 'brooklyn');
    }
  }
  group.add(brooklynGroup);

  // ==================== 3. QUEENS (LIC Skyline, Full LaGuardia Airport, Unisphere, Flushing & Soccer!) ====================
  const queensGroup = new THREE.Group();
  let lgaRadarDish: THREE.Group | null = null;
  let circlingJetPivot: THREE.Group | null = null;
  const qnBeacons: THREE.Mesh[] = [];
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.queens;
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;

    // Lush Queens base lawn + proper paved avenues & sidewalks
    addBox(queensGroup, w, 0.5, d, cx, -0.15, cz, matGrass);
    addBox(queensGroup, w - 6, 0.16, 26, cx, 0.05, -384, matAsphalt);
    addBox(queensGroup, 26, 0.16, d - 6, 1200, 0.05, cz, matAsphalt);
    addBox(queensGroup, w - 16, 0.16, 22, cx, 0.05, -210, matAsphalt);
    // Sidewalk corridors lining Queens boulevards
    addBox(queensGroup, w - 10, 0.14, 14, cx, 0.06, -364, matSidewalkTiled);
    addBox(queensGroup, w - 10, 0.14, 14, cx, 0.06, -404, matSidewalkTiled);
    addBox(queensGroup, 14, 0.14, d - 16, 1220, 0.06, cz, matSidewalkTiled);
    for (let x = r.minX + 18; x < r.maxX - 16; x += 22) {
      addBox(queensGroup, 9, 0.05, 0.42, x, 0.14, -384, matLaneYellow);
      addBox(queensGroup, 9, 0.05, 0.42, x, 0.14, -210, matLaneYellow);
    }
    for (let z = r.minZ + 18; z < r.maxZ - 16; z += 22) {
      addBox(queensGroup, 0.42, 0.05, 9, 1200, 0.14, z, matLaneYellow);
    }
    addCrosswalk(queensGroup, 1184, -384, true, 24);
    addCrosswalk(queensGroup, 1216, -384, true, 24);
    addCrosswalk(queensGroup, 1200, -226, false, 20);

    // --- Long Island City (LIC) Waterfront Modern Glass Skyline (West Queens!) ---
    addDetailedBuilding(queensGroup, {
      x: 998, z: -318, w: 46, h: 48, d: 44,
      facadeMat: matFacadeModern, corniceMat: matSteel,
      hasAcUnits: true, setbackTop: true,
      signTitle: 'LIC TOWER', signSub: 'LONG ISLAND CITY',
      signBg: '#0c4a6e', signFg: '#7dd3fc', signFace: 'e',
      billboardIdx: 9,
    });
    addDetailedBuilding(queensGroup, {
      x: 998, z: -252, w: 44, h: 36, d: 44,
      facadeMat: matFacadeGlass, corniceMat: matCream,
      hasAcUnits: true,
      signTitle: 'QUEENS PLAZA', signSub: 'RESIDÊNCIAS',
      signBg: '#064e3b', signFg: '#6ee7b7', signFace: 'e',
    });

    // --- FULL REAL LAGUARDIA AIRPORT (North Queens!) ---
    addBox(queensGroup, 500, 0.18, 210, 1252, 0.06, -568, matConcrete);
    // Main asphalt runway + yellow taxiway + white threshold piano keys!
    addBox(queensGroup, 470, 0.22, 42, 1252, 0.09, -605, matAsphalt);
    addBox(queensGroup, 420, 0.12, 8, 1252, 0.12, -565, mkMat(0x3f4754));
    for (let rx = 1045; rx <= 1465; rx += 32) {
      addBox(queensGroup, 16, 0.05, 1.5, rx, 0.21, -605, matLaneWhite);
    }
    for (let py = -621; py <= -589; py += 5.5) {
      addBox(queensGroup, 16, 0.06, 2.5, 1032, 0.22, py, matLaneWhite);
      addBox(queensGroup, 16, 0.06, 2.5, 1472, 0.22, py, matLaneWhite);
    }
    // Glowing runway edge beacons
    for (let lx = 1040; lx <= 1465; lx += 42) {
      for (const lz of [-627, -583]) {
        const edgeLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 6, 6)), lx < 1090 ? matGreenBeacon : lx > 1420 ? matRedBeacon : matBlueBeacon);
        edgeLight.position.set(lx, 0.85, lz);
        queensGroup.add(edgeLight);
      }
    }
    // Modern Multi-Wing Terminal + Curved Overhanging Roof + 3 Boarding Jetbridges!
    addBox(queensGroup, 152, 14, 34, 1138, 7, -492, matFacadeModern, true);
    addBox(queensGroup, 160, 2.4, 44, 1138, 15.2, -492, matCream);
    addBox(queensGroup, 162, 1.2, 46, 1138, 16.5, -492, mkMat(0x16a34a));
    const lgaSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(38, 6.5)),
      makeSignMat('LAGUARDIA · LGA', 'AEROPORTO DE QUEENS', '#14532d', '#bbf7d0'),
    );
    lgaSign.position.set(1138, 20.5, -470);
    queensGroup.add(lgaSign);
    for (const jx of [1092, 1138, 1184]) {
      addBox(queensGroup, 4.8, 4.6, 28, jx, 5.2, -522, matSteel);
      addBox(queensGroup, 6.5, 5.2, 6.5, jx, 5.2, -536, matGlassSoft);
    }
    // Tall Iconic Flared Control Tower + Rotating Radar Dish!
    addBox(queensGroup, 9.5, 34, 9.5, 1255, 17, -490, matCream, true);
    const towerDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.5, 6.8, 8.2, 12)), matGlass);
    towerDeck.position.set(1255, 37.5, -490);
    queensGroup.add(towerDeck);
    addBox(queensGroup, 19, 1.6, 19, 1255, 42.2, -490, matIron);
    const topBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 8, 6)), matRedBeacon);
    topBeacon.position.set(1255, 45.2, -490);
    queensGroup.add(topBeacon);
    qnBeacons.push(topBeacon);

    lgaRadarDish = new THREE.Group();
    lgaRadarDish.position.set(1255, 43.2, -490);
    addBox(lgaRadarDish, 1.4, 2.2, 1.4, 0, 1.1, 0, matSteel);
    addBox(lgaRadarDish, 10.5, 1.6, 0.9, 0, 2.4, 0, mkMat(0xf8fafc));
    queensGroup.add(lgaRadarDish);

    // Arched Airport Hangar + Fuel Tanks (East Tarmac)
    const hangarBase = addBox(queensGroup, 62, 16, 48, 1412, 8, -495, matConcrete, true);
    void hangarBase;
    const hangarRoof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(24, 24, 62, 12, 1, false, 0, Math.PI)),
      matSteel,
    );
    hangarRoof.rotation.z = Math.PI / 2;
    hangarRoof.rotation.y = Math.PI / 2;
    hangarRoof.position.set(1412, 16, -495);
    queensGroup.add(hangarRoof);
    addBox(queensGroup, 42, 12, 1.2, 1412, 6, -519.2, matIron);
    for (const fx of [1338, 1356]) {
      const fTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.2, 6.2, 12, 12)), matCream);
      fTank.position.set(fx, 6, -492);
      queensGroup.add(fTank);
    }

    // 2 Parked Multi-Part Commercial Jets!
    const jetA = addCommercialJet(queensGroup, 1.0);
    jetA.position.set(1135, 3.8, -558);
    jetA.rotation.y = Math.PI * 0.08;
    const jetB = addCommercialJet(queensGroup, 0.92);
    jetB.position.set(1345, 3.5, -556);
    jetB.rotation.y = -Math.PI * 0.14;

    // 1 Animated Commercial Jet circling gracefully high over LaGuardia!
    circlingJetPivot = new THREE.Group();
    circlingJetPivot.position.set(1250, 76, -540);
    const skyJet = addCommercialJet(circlingJetPivot, 0.85);
    skyJet.position.set(165, 0, 0);
    skyJet.rotation.y = Math.PI * 0.5;
    skyJet.rotation.z = 0.22;
    queensGroup.add(circlingJetPivot);

    // --- Flushing Meadows Unisphere Plaza + World's Fair Twin Towers ---
    const uX = 1102;
    const uZ = -290;
    const plaza = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(33, 35, 0.28, 24)), matSidewalkPlain);
    plaza.position.set(uX, 0.08, uZ);
    queensGroup.add(plaza);
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(23, 23, 0.4, 24)), mkMat(0x0ea5e9));
    pool.position.set(uX, 0.14, uZ);
    queensGroup.add(pool);
    const globeMat = mkMat(0xe2e8f0);
    const ringGeo = trackGeo(new THREE.TorusGeometry(13, 0.65, 8, 28));
    for (const rotY of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      const ring = new THREE.Mesh(ringGeo, globeMat);
      ring.position.set(uX, 16.5, uZ);
      ring.rotation.y = rotY;
      queensGroup.add(ring);
    }
    const eqRing = new THREE.Mesh(ringGeo, globeMat);
    eqRing.position.set(uX, 16.5, uZ);
    eqRing.rotation.x = Math.PI / 2;
    queensGroup.add(eqRing);
    // Angled tripod pedestal legs
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(getBoxGeo(1.8, 7.2, 1.8), matSteel);
      leg.position.set(uX + Math.cos(a) * 4.2, 3.2, uZ + Math.sin(a) * 4.2);
      queensGroup.add(leg);
    }
    // Iconic World's Fair Twin Observation Towers flanking the globe
    for (const [tx, th] of [[1046, 36], [1058, 26]]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 2.2, th, 10)), matCream);
      col.position.set(tx, th * 0.5, -335);
      const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 6.2, 2.4, 14)), mkMat(0xf1f5f9));
      saucer.position.set(tx, th + 1.0, -335);
      queensGroup.add(col, saucer);
    }

    // --- Flushing / Astoria Bustling Retail & Apartment Strip (East Queens) ---
    addDetailedBuilding(queensGroup, {
      x: 1290, z: -315, w: 62, h: 28, d: 46,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'FLUSHING MARKET', signSub: 'RESTAURANTES & LOJAS',
      signBg: '#991b1b', signFg: '#fef08a', signFace: 's',
      awningColor: 0xdc2626, billboardIdx: 10,
    });
    addDetailedBuilding(queensGroup, {
      x: 1368, z: -315, w: 58, h: 22, d: 46,
      facadeMat: matFacadeShop, corniceMat: matCream,
      signTitle: 'ASTORIA BAKERY', signSub: 'DOCES & CAFÉ GREGO',
      signBg: '#1e3a8a', signFg: '#fef08a', signFace: 's',
      awningColor: 0x0284c7,
    });
    addDetailedBuilding(queensGroup, {
      x: 1456, z: -315, w: 62, h: 38, d: 52,
      facadeMat: matFacadeWarm, corniceMat: matCream,
      hasAcUnits: true, setbackTop: true,
      signTitle: 'HOTEL QUEENS', signSub: 'AEROPORTO · 24H',
      signBg: '#064e3b', signFg: '#facc15', signFace: 'w',
      billboardIdx: 1,
    });
    // Patio tables cleanly in front of Flushing Market (away from Vila do Parque Queens!)
    addPatioTable(queensGroup, 1268, -274, 0x0284c7);
    addPatioTable(queensGroup, 1290, -274, 0x16a34a);
    addPatioTable(queensGroup, 1312, -274, 0xf59e0b);

    // Queens Soccer Field cleanly INSIDE the South-East block (x:1400..1464, z:-192..-158 — ZERO road overlap!)
    const sfX = 1432;
    const sfZ = -175;
    addBox(queensGroup, 64, 0.14, 34, sfX, 0.09, sfZ, mkMat(0x2e7d32));
    addBox(queensGroup, 0.5, 0.18, 32, sfX, 0.12, sfZ, matLaneWhite);
    for (const gx of [sfX - 30, sfX + 30]) {
      addBox(queensGroup, 0.45, 3.6, 0.45, gx, 1.8, sfZ - 5, matLaneWhite);
      addBox(queensGroup, 0.45, 3.6, 0.45, gx, 1.8, sfZ + 5, matLaneWhite);
      addBox(queensGroup, 0.45, 0.45, 10.5, gx, 3.6, sfZ, matLaneWhite);
    }

    // --- Dense Queens Neighborhoods, Rival Brands, NYPD 114th Precinct, Corona Park & Purchasable Villa ---
    addStorefrontBadge(queensGroup, 1290, 6.2, -291.2, 'QUEENS BITE', 'HAMBÚRGUER · ENTRE [F]', '#991b1b', '#fef08a', 0xdc2626, 's');
    addStorefrontBadge(queensGroup, 1368, 6.2, -291.2, 'QUEENS STYLE', 'ROUPAS & TÊNIS · [F]', '#4a044e', '#f5d0fe', 0xc026d3, 's');
    addPolicePrecinct(queensGroup, 1054, -172, 'NYPD 114th', 'QUEENS · [F]', 'n');
    addPoliceCruiserProp(queensGroup, 1054, -192, Math.PI / 2);

    // South Queens brick apartment & retail blocks (fills out Queens so ZERO bare green fields remain!)
    addDetailedBuilding(queensGroup, {
      x: 1126, z: -172, w: 58, h: 24, d: 34,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'SUNNYSIDE LOFTS', signSub: 'RESIDÊNCIAS QUEENS',
      signBg: '#14532d', signFg: '#fde047', signFace: 'n',
      awningColor: 0x16a34a,
    });
    addDetailedBuilding(queensGroup, {
      x: 1268, z: -172, w: 54, h: 26, d: 34,
      facadeMat: matFacadeBrownB, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'WOODSIDE PLAZA', signSub: 'MERCADO & CAFÉ',
      signBg: '#0c4a6e', signFg: '#fef08a', signFace: 'n',
      awningColor: 0x0284c7,
    });
    addDetailedBuilding(queensGroup, {
      x: 1336, z: -172, w: 52, h: 20, d: 34,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      signTitle: 'JACKSON HEIGHTS', signSub: 'LOJAS & PADARIA',
      signBg: '#78350f', signFg: '#fef08a', signFace: 'n',
      awningColor: 0xd97706,
    });
    // LaGuardia Boulevard terminal hotels & rental buildings
    addDetailedBuilding(queensGroup, {
      x: 1032, z: -432, w: 54, h: 24, d: 36,
      facadeMat: matFacadeModern, corniceMat: matSteel,
      signTitle: 'LGA CAR RENTAL', signSub: 'QUEENS BOULEVARD',
      signBg: '#0f172a', signFg: '#38bdf8', signFace: 's',
      awningColor: 0x0284c7,
    });
    addDetailedBuilding(queensGroup, {
      x: 1345, z: -432, w: 58, h: 26, d: 36,
      facadeMat: matFacadeWarm, corniceMat: matCream,
      signTitle: 'AIRPORT INN', signSub: 'HOSPEDAGEM 24H',
      signBg: '#064e3b', signFg: '#fde68a', signFace: 's',
      awningColor: 0x15803d,
    });
    addDetailedBuilding(queensGroup, {
      x: 1445, z: -432, w: 54, h: 20, d: 36,
      facadeMat: matFacadeShop, corniceMat: matCream,
      signTitle: 'QUEENS AUTO', signSub: 'ESTACIONAMENTO',
      signBg: '#1c1917', signFg: '#facc15', signFace: 's',
      awningColor: 0xeab308,
    });

    // Purchasable House: Vila do Parque Queens (house_queens_villa x:1396, z:-268, doorZ:-242)
    addBox(queensGroup, 26, 10.5, 19, 1396, 5.25, -268, matFacadeHouseCream, true);
    const qRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(19, 6.2, 4)), mkMat(0x166534));
    qRoof.rotation.y = Math.PI / 4;
    qRoof.position.set(1396, 13.4, -268);
    queensGroup.add(qRoof);
    addBox(queensGroup, 26.8, 0.9, 5.2, 1396, 0.45, -256.2, matWood);
    addForSaleBadge(queensGroup, 1396, -245, 'VILA DO PARQUE', '$1.950');

    // Flushing Meadows Corona Park plaque facing north toward Queens Blvd (-384)
    const qnParkSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 3.6)),
      makeSignMat('FLUSHING MEADOWS', 'CORONA PARK · QUEENS', '#14532d', '#bbf7d0'),
    );
    qnParkSign.position.set(1102, 4.2, -338);
    qnParkSign.rotation.y = Math.PI;
    queensGroup.add(qnParkSign);
    addFlowerBed(queensGroup, 1068, -244, 18, 9, 0x4ade80);
    addFlowerBed(queensGroup, 1136, -244, 18, 9, 0xfacc15);
    addBench(queensGroup, 1062, -290, Math.PI / 2);
    addBench(queensGroup, 1142, -290, -Math.PI / 2);

    // Extra dense Queens blocks filling LIC, Corona, Flushing & East Queens cleanly
    addDetailedBuilding(queensGroup, {
      x: 998, z: -176, w: 40, h: 30, d: 34,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasFireEscape: true, hasWaterTower: true,
      signTitle: 'LONG ISLAND LOFT', signSub: 'APARTAMENTOS LIC',
      signBg: '#064e3b', signFg: '#99f6e4', signFace: 'e',
      awningColor: 0x0d9488,
    });
    addDetailedBuilding(queensGroup, {
      x: 1244, z: -252, w: 32, h: 16, d: 26,
      facadeMat: matFacadeShop, corniceMat: matCream,
      hasSkylight: true,
      signTitle: 'CORONA DINER', signSub: 'CAFÉ & DOCES',
      signBg: '#1e3a8a', signFg: '#fde68a', signFace: 's',
      awningColor: 0x0284c7,
    });
    addDetailedBuilding(queensGroup, {
      x: 1344, z: -252, w: 32, h: 18, d: 26,
      facadeMat: matFacadeWarm, corniceMat: matCream,
      signTitle: 'FLUSHING TEA', signSub: 'BOBA & RAMEN',
      signBg: '#7f1d1d', signFg: '#fef08a', signFace: 's',
      awningColor: 0xdc2626,
    });
    addDetailedBuilding(queensGroup, {
      x: 1468, z: -252, w: 42, h: 22, d: 34,
      facadeMat: matFacadeModern, corniceMat: matSteel,
      hasAcUnits: true,
      signTitle: 'QUEENS CINEMA', signSub: 'FILMES 24H',
      signBg: '#0f172a', signFg: '#5eead4', signFace: 'w',
      awningColor: 0x0f766e,
    });
    addGazebo(queensGroup, 1038, -290, 0x0d9488);
    addBannerArch(queensGroup, 1012, -384, 30, Math.PI / 2, matTealAccent, 'QUEENS', 'LIC · FLUSHING & LGA', '#064e3b', '#99f6e4');
    addStringLightSpan(queensGroup, 1264, -276, 1322, -276, 0x99f6e4);

    // Lush Flushing Meadows trees & sleek modern teal-silver Queens streetlamps
    for (const [tx, tz] of [
      [1045, -242], [1152, -238], [1052, -342], [1154, -342],
      [1246, -248], [1282, -248], [1448, -252], [1022, -432],
      [1235, -348], [1465, -382], [1478, -210], [1022, -200],
    ]) {
      addTree(queensGroup, tx, tz, 0x469c4b, 1.2);
    }
    for (let x = 995; x <= 1465; x += 66) {
      addLamp(queensGroup, x, -366, 0, -1, 6.4, 'queens');
      addLamp(queensGroup, x, -402, 0, 1, 6.4, 'queens');
      addLamp(queensGroup, x, -224, 0, 1, 6.0, 'queens');
    }
    for (let z = -440; z <= -170; z += 70) {
      if (Math.abs(z - -384) < 22 || Math.abs(z - -210) < 22) continue;
      addLamp(queensGroup, 1184, z, 1, 0, 6.2, 'queens');
      addLamp(queensGroup, 1216, z, -1, 0, 6.2, 'queens');
    }
  }
  group.add(queensGroup);

  // ==================== 4. BRONX (Grand Concourse, Elevated Subway, Stadium, Arthur Ave & Zoo!) ====================
  const bronxGroup = new THREE.Group();
  const bxLights: THREE.Mesh[] = [];
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.bronx;
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;

    // Ground sidewalk base + Grand Concourse divided boulevard
    addBox(bronxGroup, w, 0.5, d, cx, -0.15, cz, matSidewalkTiled);
    addBox(bronxGroup, 46, 0.16, d - 6, 0, 0.05, cz, matAsphalt);
    // Lush planted Grand Concourse center median!
    addBox(bronxGroup, 7.2, 0.28, d - 120, 0, 0.1, cz, matGrass);
    addBox(bronxGroup, w - 14, 0.16, 26, cx, 0.05, -1100, matAsphalt);
    addBox(bronxGroup, w - 14, 0.16, 24, cx, 0.05, -1320, matAsphalt);
    for (let z = r.minZ + 18; z < r.maxZ - 16; z += 22) {
      addBox(bronxGroup, 0.42, 0.05, 9, -13, 0.14, z, matLaneYellow);
      addBox(bronxGroup, 0.42, 0.05, 9, 13, 0.14, z, matLaneYellow);
    }
    for (let x = r.minX + 18; x < r.maxX - 18; x += 22) {
      addBox(bronxGroup, 9, 0.05, 0.42, x, 0.14, -1100, matLaneYellow);
      addBox(bronxGroup, 9, 0.05, 0.42, x, 0.14, -1320, matLaneYellow);
    }
    addCrosswalk(bronxGroup, -13, -1084, false, 20);
    addCrosswalk(bronxGroup, 13, -1084, false, 20);
    addCrosswalk(bronxGroup, -13, -1304, false, 20);
    addCrosswalk(bronxGroup, 13, -1304, false, 20);

    // --- Iconic Elevated Subway Viaduct ("The El") over West/Central Cross Ave! ---
    const elZ = -1100;
    addBox(bronxGroup, 355, 1.8, 12.5, -170, 12.2, elZ, matIron);
    addBox(bronxGroup, 355, 0.6, 13.8, -170, 13.2, elZ, matSteel);
    for (let sx = -325; sx <= -18; sx += 44) {
      addBox(bronxGroup, 1.6, 11.8, 1.6, sx, 5.9, elZ - 5.2, matSteel);
      addBox(bronxGroup, 1.6, 11.8, 1.6, sx, 5.9, elZ + 5.2, matSteel);
      addBox(bronxGroup, 1.4, 1.2, 12, sx, 11.2, elZ, matIron);
    }
    // Classic Elevated Green Station Canopy + Silver NYC Subway Car parked on the tracks!
    addBox(bronxGroup, 62, 0.7, 17, -145, 13.4, elZ, matConcrete);
    addBox(bronxGroup, 60, 0.8, 16, -145, 18.2, elZ, mkMat(0x065f46));
    addBox(bronxGroup, 42, 4.2, 4.6, -155, 15.6, elZ - 2.6, matConcrete);
    addBox(bronxGroup, 42, 0.85, 4.8, -155, 15.4, elZ - 2.6, matNavy);
    addBox(bronxGroup, 36, 1.3, 4.9, -155, 16.5, elZ - 2.6, matGlassSoft);

    // --- Grand Concourse Historic Art Deco Apartment Palaces ---
    addDetailedBuilding(bronxGroup, {
      x: -76, z: -1026, w: 66, h: 38, d: 52,
      facadeMat: matFacadeArtDeco, corniceMat: matCream,
      hasWaterTower: true, setbackTop: true,
      signTitle: 'GRAND CONCOURSE', signSub: 'APARTAMENTOS ART DÉCO',
      signBg: '#423d13', signFg: '#fde047', signFace: 'e',
      billboardIdx: 15,
    });
    addDetailedBuilding(bronxGroup, {
      x: 78, z: -1026, w: 68, h: 34, d: 52,
      facadeMat: matFacadeAptOlive, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'BRONX ZOO', signSub: 'ENTRADA NORTE · PARQUE',
      signBg: '#14532d', signFg: '#fef08a', signFace: 'w',
    });

    // --- Bronx Zoo Decorative Archway Gate Plaza (East South Bronx) ---
    const zooX = 212;
    const zooZ = -1028;
    addBox(bronxGroup, 84, 0.14, 62, zooX, 0.08, zooZ, matGrass);
    addBox(bronxGroup, 4.5, 14, 4.5, zooX - 18, 7, zooZ, matStone);
    addBox(bronxGroup, 4.5, 14, 4.5, zooX + 18, 7, zooZ, matStone);
    addBox(bronxGroup, 44, 3.6, 4.8, zooX, 13.8, zooZ, matIron);
    const zooSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(34, 6.2)),
      makeSignMat('BRONX ZOO', 'PARQUE ECOLÓGICO DE NYC', '#14532d', '#fde047'),
    );
    zooSign.position.set(zooX, 13.8, zooZ + 2.6);
    bronxGroup.add(zooSign);
    addFlowerBed(bronxGroup, zooX - 28, zooZ - 12, 16, 10, 0xf97316);
    addFlowerBed(bronxGroup, zooX + 28, zooZ - 12, 16, 10, 0xa855f7);
    addTree(bronxGroup, zooX - 28, zooZ + 12, 0x3b8a47, 1.3);
    addTree(bronxGroup, zooX + 28, zooZ + 12, 0x2f7a3e, 1.25);

    // --- DETAILED YANKEE-STYLE BRONX BASEBALL STADIUM (East Bronx: x=208, z=-1215) ---
    const stadX = 208;
    const stadZ = -1215;
    const bowlOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 80, 28, 28, 1, true)), mkMat(0xd6d1c4, true));
    bowlOuter.position.set(stadX, 14, stadZ);
    bronxGroup.add(bowlOuter);
    // Exterior colonnade stone pilasters around stadium perimeter
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pil = new THREE.Mesh(getBoxGeo(3.2, 26, 3.2), matStone);
      pil.position.set(stadX + Math.cos(a) * 84.5, 13, stadZ + Math.sin(a) * 84.5);
      bronxGroup.add(pil);
    }
    const navyRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(85, 3.8, 8, 28)), matNavy);
    navyRim.position.set(stadX, 27.5, stadZ);
    navyRim.rotation.x = Math.PI / 2;
    bronxGroup.add(navyRim);
    // Lush green field + clay diamond + 4 crisp base plates + yellow foul poles!
    const field = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(78, 28)), mkMat(0x2e7d32));
    field.rotation.x = -Math.PI / 2;
    field.position.set(stadX, 0.25, stadZ);
    bronxGroup.add(field);
    const diamond = new THREE.Mesh(getBoxGeo(32, 0.14, 32), mkMat(0xc28e5c));
    diamond.rotation.y = Math.PI / 4;
    diamond.position.set(stadX, 0.32, stadZ + 12);
    bronxGroup.add(diamond);
    for (const [bx, bz] of [[0, -18], [0, 18], [-18, 0], [18, 0]]) {
      addBox(bronxGroup, 2.2, 0.22, 2.2, stadX + bx, 0.42, stadZ + 12 + bz, matLaneWhite);
    }
    for (const fp of [-1, 1]) {
      addBox(bronxGroup, 0.85, 22, 0.85, stadX + fp * 54, 11, stadZ - 46, matLaneYellow);
    }
    // 4 tall stadium floodlight towers + glowing banks
    for (const [fx, fz] of [
      [stadX - 66, stadZ - 64],
      [stadX + 66, stadZ - 64],
      [stadX - 66, stadZ + 64],
      [stadX + 66, stadZ + 64],
    ]) {
      addBox(bronxGroup, 2.4, 46, 2.4, fx, 23, fz, matSteel);
      const bank = addBox(bronxGroup, 11, 5.2, 2.0, fx, 46, fz, matLampBulb);
      bxLights.push(bank);
    }
    const stadiumSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(46, 8.2)),
      makeSignMat('BRONX STADIUM', 'HOME 4  ·  GUEST 2  ·  INNING 7', '#0f172a', '#facc15'),
    );
    stadiumSign.position.set(stadX - 88, 20, stadZ);
    stadiumSign.rotation.y = -Math.PI / 2;
    bronxGroup.add(stadiumSign);
    colliders.push({ minX: stadX - 72, maxX: stadX + 72, minZ: stadZ - 72, maxZ: stadZ + 72 });

    // --- Arthur Avenue · Little Italy Bustling Market Strip (West Bronx!) ---
    addDetailedBuilding(bronxGroup, {
      x: -292, z: -1198, w: 60, h: 24, d: 44,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'ARTHUR AVE PIZZA', signSub: 'LITTLE ITALY · BRONX',
      signBg: '#14532d', signFg: '#fef08a', signFace: 'e',
      awningColor: 0xdc2626, billboardIdx: 8,
    });
    addDetailedBuilding(bronxGroup, {
      x: -292, z: -1258, w: 56, h: 28, d: 44,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      signTitle: 'BRONX DELI', signSub: 'MASSAS & ESPRESSO',
      signBg: '#7f1d1d', signFg: '#fef08a', signFace: 'e',
      awningColor: 0x16a34a,
    });
    addDetailedBuilding(bronxGroup, {
      x: -175, z: -1205, w: 54, h: 16, d: 44,
      facadeMat: matFacadeShop, corniceMat: matSteel,
      signTitle: 'OFICINA DO TONY', signSub: 'MECÂNICA & CUSTOM',
      signBg: '#1c1917', signFg: '#f97316', signFace: 'w',
      awningColor: 0xea580c,
    });
    addPatioTable(bronxGroup, -242, -1236, 0x16a34a);
    addPatioTable(bronxGroup, -224, -1236, 0xdc2626);

    // --- Bronx Botanical Garden & Enid Haupt Victorian Glasshouse Conservatory (cleanly clear of z=-1320 road!) ---
    const gx = -212;
    const gz = -1388;
    addBox(bronxGroup, 192, 0.14, 96, gx, 0.08, gz, matGrass);
    addBox(bronxGroup, 86, 13, 44, gx, 6.5, gz, matCream, true);
    addBox(bronxGroup, 88, 1.4, 46, gx, 13.5, gz, matGlassSoft);
    // Central grand Victorian dome + twin glass wing domes!
    const mainDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(23, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      matGlassSoft,
    );
    mainDome.position.set(gx, 13.5, gz);
    bronxGroup.add(mainDome);
    for (const wx of [gx - 38, gx + 38]) {
      const wingDome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
        matGlassSoft,
      );
      wingDome.position.set(wx, 12.5, gz);
      bronxGroup.add(wingDome);
    }
    const gSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(34, 6.0)),
      makeSignMat('JARDIM BOTÂNICO', 'CONSERVATÓRIO DO BRONX', '#064e3b', '#bbf7d0'),
    );
    gSign.position.set(gx, 10.5, gz + 23);
    bronxGroup.add(gSign);
    addFlowerBed(bronxGroup, gx - 58, gz + 32, 24, 10, 0xf472b6);
    addFlowerBed(bronxGroup, gx + 58, gz + 32, 24, 10, 0xfacc15);
    addFlowerBed(bronxGroup, gx, gz + 36, 30, 8, 0xa855f7);

    // Rival Burger (Bronx Burger), Urban Clothing Brand (Bronx Kicks), NYPD 44th Precinct, Crotona Park & Purchasable Loft!
    addStorefrontBadge(bronxGroup, -76, 6.2, -1051.2, 'BRONX BURGER', 'HAMBÚRGUER · [F]', '#7f1d1d', '#fde047', 0xdc2626, 'n');
    addStorefrontBadge(bronxGroup, 78, 6.2, -1051.2, 'BRONX KICKS', 'MODA URBANA · [F]', '#4c1d95', '#fde047', 0x7c3aed, 'n');
    addPolicePrecinct(bronxGroup, 116, -1352, 'NYPD 44th', 'BRONX · [F]', 's');
    addPoliceCruiserProp(bronxGroup, 116, -1336, Math.PI / 2);
    // Real Loft building matching house_bronx_loft (x:-76, z:-1165, doorZ:-1136)
    addDetailedBuilding(bronxGroup, {
      x: -76, z: -1168, w: 46, h: 24, d: 34,
      facadeMat: matFacadeBrownA, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'LOFT CONCOURSE', signSub: 'APARTAMENTO À VENDA',
      signBg: '#78350f', signFg: '#fef08a', signFace: 's',
      awningColor: 0xd97706,
    });
    addForSaleBadge(bronxGroup, -76, -1138, 'LOFT CONCOURSE', '$1.450');
    // Lush Crotona / Pelham Park cleanly clear of z=-1320 road!
    addMiniPondPark(bronxGroup, 260, -1386, 128, 72, 'CROTONA PARK', 0xfacc15, 0xf97316);

    // Extra dense Bronx neighborhoods filling Fordham, Mott Haven, Belmont, Stadium East & North Concourse!
    addDetailedBuilding(bronxGroup, {
      x: -172, z: -1026, w: 66, h: 30, d: 52,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasFireEscape: true, hasWaterTower: true,
      signTitle: 'FORDHAM TOWERS', signSub: 'APARTAMENTOS BRONX',
      signBg: '#423d13', signFg: '#fde047', signFace: 's',
      awningColor: 0x854d0e,
    });
    addDetailedBuilding(bronxGroup, {
      x: -258, z: -1026, w: 62, h: 24, d: 50,
      facadeMat: matFacadeArtDeco, corniceMat: matGoldTrim,
      hasSkylight: true,
      signTitle: 'BRONX MUSIC HALL', signSub: 'SHOWS & HIP-HOP',
      signBg: '#1c1917', signFg: '#facc15', signFace: 's',
      awningColor: 0xd97706, billboardIdx: 13,
    });
    addDetailedBuilding(bronxGroup, {
      x: -336, z: -1026, w: 54, h: 28, d: 50,
      facadeMat: matFacadeBrownA, corniceMat: matCream,
      hasFireEscape: true,
      signTitle: 'MOTT HAVEN', signSub: 'ESTÚDIOS & CAFÉ',
      signBg: '#7f1d1d', signFg: '#fef08a', signFace: 'e',
      awningColor: 0x991b1b,
    });
    addDetailedBuilding(bronxGroup, {
      x: 326, z: -1026, w: 62, h: 18, d: 48,
      facadeMat: matFacadeShop, corniceMat: matCream,
      hasSkylight: true,
      signTitle: 'ZOO CAFÉ & GIFT', signSub: 'LEMBRANÇAS DO BRONX',
      signBg: '#14532d', signFg: '#fde047', signFace: 'w',
      awningColor: 0x15803d,
    });
    addDetailedBuilding(bronxGroup, {
      x: -172, z: -1268, w: 58, h: 26, d: 40,
      facadeMat: matFacadeAptOlive, corniceMat: matCream,
      hasFireEscape: true, hasWaterTower: true,
      signTitle: 'TREMONT ARMS', signSub: 'RESIDÊNCIAS',
      signBg: '#1c1917', signFg: '#fde047', signFace: 's',
      awningColor: 0x365314,
    });
    addDetailedBuilding(bronxGroup, {
      x: -292, z: -1146, w: 58, h: 22, d: 34,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasFireEscape: true,
      signTitle: 'BELMONT MARKET', signSub: 'QUEIJOS & MASSAS',
      signBg: '#14532d', signFg: '#fef08a', signFace: 'e',
      awningColor: 0x16a34a,
    });
    addDetailedBuilding(bronxGroup, {
      x: 342, z: -1168, w: 46, h: 18, d: 40,
      facadeMat: matFacadeModern, corniceMat: matCream,
      signTitle: 'STADIUM FAN SHOP', signSub: 'BONÉS & CAMISAS',
      signBg: '#0f172a', signFg: '#facc15', signFace: 'w',
      awningColor: 0x1e3a8a,
    });
    addDetailedBuilding(bronxGroup, {
      x: 342, z: -1262, w: 46, h: 22, d: 40,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      hasFireEscape: true,
      signTitle: 'RIVER AVE DINER', signSub: 'CHURRASCO 24H',
      signBg: '#7f1d1d', signFg: '#fef08a', signFace: 'w',
      awningColor: 0xdc2626,
    });
    addDetailedBuilding(bronxGroup, {
      x: -348, z: -1388, w: 46, h: 22, d: 52,
      facadeMat: matFacadeAptWarm, corniceMat: matCream,
      hasWaterTower: true,
      signTitle: 'RIVERDALE LOFTS', signSub: 'BRONX NORTE',
      signBg: '#064e3b', signFg: '#bbf7d0', signFace: 'e',
      awningColor: 0x059669,
    });
    addDetailedBuilding(bronxGroup, {
      x: -68, z: -1388, w: 54, h: 28, d: 48,
      facadeMat: matFacadeArtDeco, corniceMat: matGoldTrim,
      hasWaterTower: true, setbackTop: true,
      signTitle: 'PELHAM BAY ARMS', signSub: 'GRAND CONCOURSE',
      signBg: '#423d13', signFg: '#fde047', signFace: 'e',
      awningColor: 0xa16207,
    });
    // Welcome Art-Deco Arch on Grand Concourse & Arthur Ave warm string lights!
    addBannerArch(bronxGroup, 0, -982, 50, 0, matGoldTrim, 'THE BRONX', 'GRAND CONCOURSE · NYC', '#1e293b', '#facc15');
    addStringLightSpan(bronxGroup, -260, -1218, -206, -1218, 0xfff099);
    addStringLightSpan(bronxGroup, -260, -1248, -206, -1248, 0xfff099);

    // Grand Concourse median trees & iconic Art-Deco gold-crown double-globe lamps!
    for (let tz = -1005; tz >= -1410; tz -= 56) {
      addTree(bronxGroup, 0, tz, 0x4f7d3a, 1.15);
      addLamp(bronxGroup, -26, tz, 1, 0, 6.8, 'bronx');
      addLamp(bronxGroup, 26, tz, -1, 0, 6.8, 'bronx');
    }
    for (let bx = -330; bx <= 330; bx += 78) {
      if (Math.abs(bx) < 35) continue;
      addLamp(bronxGroup, bx, -1304, 0, -1, 6.5, 'bronx');
      if (bx > 30) addLamp(bronxGroup, bx, -1084, 0, -1, 6.5, 'bronx');
    }
    for (const [tx, tz] of [
      [-105, -1355], [-295, -1350], [-295, -1418], [-115, -1415],
      [182, -1340], [312, -1340], [322, -1410],
    ]) {
      addTree(bronxGroup, tx, tz, 0x3b7a38, 1.25);
    }
  }
  group.add(bronxGroup);

  // ==================== 5. STATEN ISLAND (Peaceful, Real Coastal Harbor Town + Ferry + Lighthouse!) ====================
  const statenGroup = new THREE.Group();
  let lighthouseBeamPivot: THREE.Group | null = null;
  let ferryBoat: THREE.Group | null = null;
  {
    const r = PLAYABLE_BOROUGH_BOUNDS.staten_island;
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const cx = (r.minX + r.maxX) * 0.5;
    const cz = (r.minZ + r.maxZ) * 0.5;

    // Lush rolling coastal grass + calm road loop
    addBox(statenGroup, w, 0.5, d, cx, -0.15, cz, matGrass);
    addBox(statenGroup, w - 26, 0.16, 20, cx, 0.05, 320, matAsphalt);
    addBox(statenGroup, 20, 0.16, d - 60, -1180, 0.05, 365, matAsphalt);
    addBox(statenGroup, 250, 0.16, 16, -1115, 0.05, 515, matAsphalt);
    for (let x = -1385; x <= -980; x += 26) {
      addBox(statenGroup, 8, 0.05, 0.36, x, 0.14, 320, matLaneYellow);
    }
    for (let z = 180; z <= 555; z += 26) {
      addBox(statenGroup, 0.36, 0.05, 8, -1180, 0.14, z, matLaneYellow);
    }

    // --- Staten Island Ferry Terminal + Iconic Orange/White Ferry Boat! ---
    const fX = -982;
    const fZ = 515;
    addBox(statenGroup, 44, 13, 54, fX, 6.5, fZ, mkMat(0x528268), true);
    addBox(statenGroup, 48, 2.2, 58, fX, 13.8, fZ, matCream);
    const ferrySign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(34, 6.2)),
      makeSignMat('STATEN ISLAND FERRY', 'BALSA PARA MANHATTAN', '#14532d', '#fef08a'),
    );
    ferrySign.position.set(fX - 22.5, 9.5, fZ);
    ferrySign.rotation.y = -Math.PI / 2;
    statenGroup.add(ferrySign);
    // Wooden pier jutting out east into New York Harbor
    addBox(statenGroup, 72, 1.0, 26, r.maxX + 26, 0.25, fZ, matWood);
    for (let px = r.maxX - 4; px <= r.maxX + 56; px += 18) {
      addBox(statenGroup, 1.4, 3.2, 1.4, px, -1.0, fZ - 11.5, matWood);
      addBox(statenGroup, 1.4, 3.2, 1.4, px, -1.0, fZ + 11.5, matWood);
    }
    // Iconic Multi-Deck Orange & White Staten Island Ferry Boat gently bobbing!
    ferryBoat = new THREE.Group();
    ferryBoat.position.set(r.maxX + 42, 0.8, fZ + 28);
    addBox(ferryBoat, 44, 4.2, 15, 0, 1.2, 0, mkMat(0xea580c));
    addBox(ferryBoat, 38, 3.4, 14, 0, 4.9, 0, matCream);
    addBox(ferryBoat, 32, 3.0, 12.5, 0, 7.9, 0, matGlassSoft);
    addBox(ferryBoat, 28, 2.2, 10, 0, 10.4, 0, mkMat(0xf97316));
    addBox(ferryBoat, 10, 3.6, 6, 0, 12.6, 0, matCream);
    statenGroup.add(ferryBoat);

    // --- Historic Striped Lighthouse + Rotating Warm Beam + Keeper's Cottage ---
    const lx = -1288;
    const lz = 492;
    addBox(statenGroup, 36, 0.6, 36, lx, 0.15, lz, matConcrete);
    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.0 - s * 0.32, 4.5 - s * 0.32, 5.0, 12)),
        s % 2 === 0 ? matCream : mkMat(0xdc2626),
      );
      seg.position.set(lx, 2.5 + s * 5.0, lz);
      statenGroup.add(seg);
    }
    const gallery = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 12)), matIron);
    gallery.position.set(lx, 30.2, lz);
    statenGroup.add(gallery);
    addBox(statenGroup, 6.0, 4.2, 6.0, lx, 32.5, lz, mkBasic(0xfef08a));
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.6, 4.4, 12)), mkMat(0x991b1b));
    cap.position.set(lx, 36.8, lz);
    statenGroup.add(cap);
    colliders.push({ minX: lx - 5.2, maxX: lx + 5.2, minZ: lz - 5.2, maxZ: lz + 5.2 });

    // Rotating translucent lighthouse light beam
    lighthouseBeamPivot = new THREE.Group();
    lighthouseBeamPivot.position.set(lx, 32.6, lz);
    const beamGeo = trackGeo(new THREE.ConeGeometry(12, 68, 12, 1, true));
    const beamMat = mkBasic(0xfef08a, 0.2);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 34;
    lighthouseBeamPivot.add(beam);
    statenGroup.add(lighthouseBeamPivot);

    // Keeper's cottage + white picket fence next to lighthouse
    addBox(statenGroup, 22, 9.5, 16, lx + 24, 4.75, lz + 6, matFacadeHouseWhite, true);
    const kRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 5.5, 4)), mkMat(0x991b1b));
    kRoof.rotation.y = Math.PI / 4;
    kRoof.position.set(lx + 24, 12.2, lz + 6);
    statenGroup.add(kRoof);
    addBox(statenGroup, 42, 1.4, 0.5, lx + 12, 0.7, lz + 22, matCream);

    // --- Snug Harbor Village Green, White Gazebo & Coastal Shops ---
    const gx = -1115;
    const gz = 235;
    addBox(statenGroup, 72, 0.14, 62, gx, 0.08, gz, matSidewalkPlain);
    // White octagonal town gazebo
    const gazBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 9.0, 1.0, 8)), matCream);
    gazBase.position.set(gx, 0.5, gz);
    const gazRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9.6, 4.8, 8)), mkMat(0x334155));
    gazRoof.position.set(gx, 7.2, gz);
    statenGroup.add(gazBase, gazRoof);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addBox(statenGroup, 0.55, 5.2, 0.55, gx + Math.cos(a) * 6.8, 3.0, gz + Math.sin(a) * 6.8, matCream);
    }
    addFlowerBed(statenGroup, gx - 22, gz, 10, 22, 0xfb923c);
    addFlowerBed(statenGroup, gx + 22, gz, 10, 22, 0x38bdf8);

    // Harbor Café & Island Deli
    addDetailedBuilding(statenGroup, {
      x: -1028, z: 235, w: 34, h: 12, d: 28,
      facadeMat: matFacadeShop, corniceMat: matCream,
      signTitle: 'HARBOR CAFÉ', signSub: 'COSTA DE STATEN ISLAND',
      signBg: '#0c4a6e', signFg: '#fef08a', signFace: 's',
      awningColor: 0x0284c7,
    });
    addDetailedBuilding(statenGroup, {
      x: -1258, z: 228, w: 34, h: 11, d: 26,
      facadeMat: matFacadeShop, corniceMat: matCream,
      signTitle: 'ISLAND DELI', signSub: 'PADARIA & MERCADO',
      signBg: '#7c2d12', signFg: '#fde68a', signFace: 's',
      awningColor: 0xea580c,
    });
    addPatioTable(statenGroup, -1028, 258, 0x0284c7);

    // 8 Cozy Coastal Cottages upgraded with porches, columns, trim, lit windows & brick chimneys!
    const houseDefs: [number, number, THREE.Material, number][] = [
      [-1335, 198, matFacadeHouseCream, 0x7c4a32],
      [-1260, 178, matFacadeHouseBlue, 0x334155],
      [-1035, 178, matFacadeHouseSage, 0x5c4033],
      [-1338, 265, matFacadeHouseCoral, 0x6e473b],
      [-1052, 382, matFacadeHouseBlue, 0x334155],
      [-1118, 388, matFacadeHouseCream, 0x7c4a32],
      [-1255, 386, matFacadeHouseSage, 0x5c4033],
      [-1338, 386, matFacadeHouseWhite, 0x475569],
    ];
    for (const [hx, hz, hMat, rCol] of houseDefs) {
      addSlopedCottage(statenGroup, hx, hz, hMat, rCol, true);
    }

    // --- Staten Island Rival Burger, Clothing Brand, NYPD Posto Costeiro, Harbor Market, Silver Lake & Clove Lakes! ---
    addStorefrontBadge(statenGroup, -1028, 5.2, 249.6, 'ISLAND GRILL', 'HAMBÚRGUER · [F]', '#991b1b', '#fde68a', 0xdc2626, 's');
    addStorefrontBadge(statenGroup, -1258, 5.0, 241.6, 'SEASIDE MODA', 'ROUPAS · [F]', '#0c4a6e', '#7dd3fc', 0x0284c7, 's');
    addPolicePrecinct(statenGroup, -1042, 434, 'NYPD POSTO SI', 'COSTEIRO · [F]', 's');
    addPoliceCruiserProp(statenGroup, -1042, 456, Math.PI / 2);
    addForSaleBadge(statenGroup, -1118, 366, 'CASA DA COSTA', '$1.250');

    // Harbor Community Mall & Market Plaza (North Staten Island) + Boardwalk Ice Cream
    addDetailedBuilding(statenGroup, {
      x: -1125, z: 168, w: 68, h: 16, d: 28,
      facadeMat: matFacadeShop, corniceMat: matCream,
      hasSkylight: true,
      signTitle: 'HARBOR MALL', signSub: 'LOJAS & CAFÉS DE STATEN ISLAND',
      signBg: '#7c2d12', signFg: '#fef08a', signFace: 's',
      awningColor: 0xea580c,
    });
    addDetailedBuilding(statenGroup, {
      x: -982, z: 235, w: 28, h: 11, d: 24,
      facadeMat: matFacadeHouseCream, corniceMat: matCream,
      signTitle: 'COAST ICE CREAM', signSub: 'SORVETES & WAFFLE',
      signBg: '#0c4a6e', signFg: '#fde68a', signFace: 'w',
      awningColor: 0x38bdf8,
    });
    // South Shore Coastal Village (St. George Town Hall, Mariners Tavern, Art Gallery & Overlook Gazebo)
    addDetailedBuilding(statenGroup, {
      x: -1078, z: 562, w: 54, h: 18, d: 28,
      facadeMat: matFacadeArtDeco, corniceMat: matCream,
      hasSkylight: true,
      signTitle: 'ST. GEORGE HALL', signSub: 'PREFEITURA COSTEIRA',
      signBg: '#1e3a8a', signFg: '#fef08a', signFace: 'n',
      awningColor: 0x1d4ed8,
    });
    addDetailedBuilding(statenGroup, {
      x: -1228, z: 552, w: 42, h: 13, d: 26,
      facadeMat: matFacadeBrick, corniceMat: matCream,
      signTitle: 'MARINERS TAVERN', signSub: 'FRUTOS DO MAR',
      signBg: '#7c2d12', signFg: '#fde68a', signFace: 'n',
      awningColor: 0xb45309,
    });
    addDetailedBuilding(statenGroup, {
      x: -1335, z: 552, w: 38, h: 12, d: 24,
      facadeMat: matFacadeHouseWhite, corniceMat: matCream,
      hasSkylight: true,
      signTitle: 'HARBOR GALLERY', signSub: 'ARTE MARÍTIMA',
      signBg: '#0f172a', signFg: '#7dd3fc', signFace: 'n',
      awningColor: 0x0284c7,
    });
    addGazebo(statenGroup, -1358, 492, 0x991b1b);
    addBannerArch(statenGroup, -1018, 320, 26, Math.PI / 2, matBrass, 'STATEN ISLAND', 'PORTO & FAROL HISTÓRICO', '#0c4a6e', '#fef08a');
    addStringLightSpan(statenGroup, -982, 368, -982, 428, 0xffcb6b);

    // Scenic Silver Lake Park (cleanly west of x=-1180 road!)
    addMiniPondPark(statenGroup, -1248, 352, 82, 34, 'SILVER LAKE PARK', 0x38bdf8, 0xfb923c);
    // Clove Lakes Park cleanly EAST of x=-1180 road (x:-1152..-1084, z:445..481 — ZERO road overlap!)
    addMiniPondPark(statenGroup, -1118, 463, 68, 36, 'CLOVE LAKES', 0x4ade80, 0xfacc15);

    // Extra South-West coastal cottages filling out Staten Island nicely!
    addSlopedCottage(statenGroup, -1338, 442, matFacadeHouseCream, 0x334155, true);
    addSlopedCottage(statenGroup, -1256, 442, matFacadeHouseBlue, 0x7c4a32, true);

    // Colorful Waterfront Pier Market along East Coast overlooking New York Harbor!
    addBox(statenGroup, 26, 0.28, 86, -968, 0.12, 398, matWood);
    for (let mz = 368; mz <= 428; mz += 20) {
      addBox(statenGroup, 6.2, 4.2, 6.8, -968, 2.1, mz, mkMat(mz % 40 === 8 ? 0xea580c : 0x0284c7));
      addBox(statenGroup, 7.2, 0.6, 7.8, -968, 4.4, mz, matCream);
      addPatioTable(statenGroup, -982, mz, mz % 40 === 8 ? 0xf59e0b : 0x38bdf8);
    }

    // Lush Staten Island pine & oak groves + nautical wood-and-brass harbor lanterns
    for (const [tx, tz] of [
      [-1005, 165], [-1082, 165], [-1168, 162], [-1368, 175], [-1372, 240],
      [-1368, 305], [-1372, 435], [-1365, 535], [-1285, 565], [-1155, 558],
      [-1055, 565], [-1002, 430], [-1315, 348], [-1212, 290], [-1075, 292],
      [-1195, 538], [-1235, 538], [-1335, 520],
    ]) {
      if ((Math.abs(tx) + Math.abs(tz)) % 2 === 0) {
        addPine(statenGroup, tx, tz, 0x285a3a, 1.15);
      } else {
        addTree(statenGroup, tx, tz, 0x3b8a47, 1.05);
      }
    }
    for (let x = -1345; x <= -1005; x += 68) {
      addLamp(statenGroup, x, 307, 0, 1, 5.6, 'staten');
    }
    for (let z = 195; z <= 525; z += 74) {
      if (Math.abs(z - 320) < 22) continue;
      addLamp(statenGroup, -1167, z, -1, 0, 5.6, 'staten');
    }
    for (let x = -1210; x <= -1010; x += 66) {
      addLamp(statenGroup, x, 504, 0, 1, 5.6, 'staten');
    }
  }
  group.add(statenGroup);

  // Visible 3D interactive street props (ATMs, Bus Stops & Newsstands) matching city.ts coords so every [F] prompt has a real model!
  const addAtmModel = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = rotY;
    addBox(g, 1.3, 2.35, 0.95, 0, 1.18, 0, matIron);
    addBox(g, 1.4, 0.35, 1.05, 0, 2.35, 0, mkBasic(0x06b6d4));
    addBox(g, 0.95, 0.65, 0.12, 0, 1.45, 0.46, mkBasic(0x22c55e));
    addBox(g, 0.85, 0.25, 0.16, 0, 0.95, 0.46, matSteel);
    parent.add(g);
  };
  const addBusStopModel = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = rotY;
    addBox(g, 4.4, 0.22, 1.9, 0, 2.85, 0, matNavy);
    addBox(g, 4.2, 2.6, 0.16, 0, 1.4, -0.78, matGlassSoft);
    addBox(g, 0.22, 2.8, 0.22, -2.0, 1.4, 0.78, matIron);
    addBox(g, 0.22, 2.8, 0.22, 2.0, 1.4, 0.78, matIron);
    addBox(g, 2.8, 0.2, 0.65, 0, 0.55, -0.25, matWood);
    addBox(g, 0.16, 3.2, 0.16, 2.5, 1.6, 0.5, matSteel);
    addBox(g, 0.75, 0.75, 0.14, 2.5, 3.1, 0.5, mkBasic(0x38bdf8));
    parent.add(g);
  };
  const addNewsstandModel = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = rotY;
    addBox(g, 3.8, 2.55, 2.2, 0, 1.28, 0, mkMat(0x065f46));
    addBox(g, 4.2, 0.35, 2.8, 0, 2.7, 0.2, mkMat(0xfacc15));
    addBox(g, 3.2, 1.1, 0.14, 0, 1.45, 1.12, matGlassSoft);
    parent.add(g);
  };

  // Brooklyn interactive street props
  addNewsstandModel(brooklynGroup, 1185, 80, 0);
  addBusStopModel(brooklynGroup, 1020, 80, 0);
  addBusStopModel(brooklynGroup, 1245, 306, 0);
  addAtmModel(brooklynGroup, 1248, 196, 0);
  addAtmModel(brooklynGroup, 1262, 382, -Math.PI / 2);

  // Queens interactive street props
  addNewsstandModel(queensGroup, 1280, -286, 0);
  addBusStopModel(queensGroup, 1138, -400, 0);
  addBusStopModel(queensGroup, 1184, -290, -Math.PI / 2);
  addAtmModel(queensGroup, 1110, -468, 0);
  addAtmModel(queensGroup, 1320, -286, 0);

  // Bronx interactive street props
  addNewsstandModel(bronxGroup, -46, -1080, Math.PI / 2);
  addBusStopModel(bronxGroup, 30, -1200, -Math.PI / 2);
  addBusStopModel(bronxGroup, -140, -1116, 0);
  addAtmModel(bronxGroup, 114, -1218, -Math.PI / 2);
  addAtmModel(bronxGroup, -256, -1204, Math.PI / 2);

  // Staten Island interactive street props
  addNewsstandModel(statenGroup, -1042, 262, 0);
  addBusStopModel(statenGroup, -1012, 500, -Math.PI / 2);
  addAtmModel(statenGroup, -1014, 254, 0);

  // ==================== SCENIC NON-PLAYABLE BACKDROP PAST BOROUGH LIMITS ====================
  // Renders rich continued neighborhoods, avenue extensions, skylines & wooded hills beyond the
  // soft-blur return borders using just 2 instanced draw calls per borough (zero colliders, 60 FPS!).
  const scenicBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const scenicTreeGeo = trackGeo(new THREE.ConeGeometry(1, 1, 6));
  const scenicBldgMat = mkMat(0xffffff);
  const scenicTreeMat = mkMat(0xffffff);
  const dummyObj = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  const populateScenicBackdrop = (
    parent: THREE.Group,
    bldgList: { x: number; z: number; w: number; h: number; d: number; c: number }[],
    treeList: { x: number; z: number; r: number; h: number; c: number }[],
  ) => {
    if (bldgList.length > 0) {
      const inst = new THREE.InstancedMesh(scenicBoxGeo, scenicBldgMat, bldgList.length);
      for (let i = 0; i < bldgList.length; i++) {
        const b = bldgList[i];
        dummyObj.position.set(b.x, b.h * 0.5 - 0.1, b.z);
        dummyObj.rotation.set(0, 0, 0);
        dummyObj.scale.set(b.w, b.h, b.d);
        dummyObj.updateMatrix();
        inst.setMatrixAt(i, dummyObj.matrix);
        tmpCol.setHex(b.c);
        inst.setColorAt(i, tmpCol);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      parent.add(inst);
    }
    if (treeList.length > 0) {
      const tInst = new THREE.InstancedMesh(scenicTreeGeo, scenicTreeMat, treeList.length);
      for (let i = 0; i < treeList.length; i++) {
        const t = treeList[i];
        dummyObj.position.set(t.x, t.h * 0.5 + 0.5, t.z);
        dummyObj.rotation.set(0, (i * 1.1) % Math.PI, 0);
        dummyObj.scale.set(t.r, t.h, t.r);
        dummyObj.updateMatrix();
        tInst.setMatrixAt(i, dummyObj.matrix);
        tmpCol.setHex(t.c);
        tInst.setColorAt(i, tmpCol);
      }
      tInst.instanceMatrix.needsUpdate = true;
      if (tInst.instanceColor) tInst.instanceColor.needsUpdate = true;
      parent.add(tInst);
    }
  };

  let sSeed = 4242;
  const sRand = () => {
    sSeed = (sSeed * 1664525 + 1013904223) >>> 0;
    return sSeed / 4294967296;
  };

  // Brooklyn scenic outer continuation (east & south: brownstone blocks, Coney-style towers & trees)
  {
    const bs: { x: number; z: number; w: number; h: number; d: number; c: number }[] = [];
    const ts: { x: number; z: number; r: number; h: number; c: number }[] = [];
    const bCols = [0x92400e, 0x78716c, 0x475569, 0x7c2d12, 0x64748b, 0xb45309];
    const tCols = [0x2e7d32, 0x388e3c, 0x1b5e20];
    // East strip past x=1480
    for (let z = -60; z <= 560; z += 44) {
      for (let d = 0; d < 2; d++) {
        bs.push({ x: 1525 + d * 48 + sRand() * 10, z: z + (sRand() - 0.5) * 10, w: 28 + sRand() * 14, h: 16 + sRand() * (d === 1 ? 38 : 22), d: 28 + sRand() * 12, c: bCols[Math.floor(sRand() * bCols.length)] });
      }
      ts.push({ x: 1502, z: z + 18, r: 5 + sRand() * 3, h: 11 + sRand() * 5, c: tCols[Math.floor(sRand() * tCols.length)] });
    }
    // South strip past z=460
    for (let x = 960; x <= 1480; x += 48) {
      for (let d = 0; d < 2; d++) {
        bs.push({ x: x + (sRand() - 0.5) * 12, z: 505 + d * 48, w: 30 + sRand() * 14, h: 14 + sRand() * (d === 1 ? 42 : 20), d: 26 + sRand() * 14, c: bCols[Math.floor(sRand() * bCols.length)] });
      }
      ts.push({ x: x + 22, z: 484, r: 5 + sRand() * 3, h: 10 + sRand() * 4, c: tCols[Math.floor(sRand() * tCols.length)] });
    }
    // Visual extension roads out of Brooklyn limits
    addBox(brooklynGroup, 120, 0.14, 24, 1540, 0.04, 64, matAsphalt);
    addBox(brooklynGroup, 120, 0.14, 24, 1540, 0.04, 290, matAsphalt);
    addBox(brooklynGroup, 24, 0.14, 120, 1200, 0.04, 520, matAsphalt);
    populateScenicBackdrop(brooklynGroup, bs, ts);
  }

  // Queens scenic outer continuation (east & north: Astoria/Flushing avenues, hangars, low-rises & trees)
  {
    const bs: { x: number; z: number; w: number; h: number; d: number; c: number }[] = [];
    const ts: { x: number; z: number; r: number; h: number; c: number }[] = [];
    const bCols = [0x94a3b8, 0x64748b, 0x475569, 0x854d0e, 0x71717a, 0x0f766e];
    const tCols = [0x2e7d32, 0x43a047, 0x166534];
    for (let z = -680; z <= -120; z += 48) {
      for (let d = 0; d < 2; d++) {
        bs.push({ x: 1558 + d * 52, z: z + (sRand() - 0.5) * 12, w: 30 + sRand() * 16, h: 14 + sRand() * (d === 1 ? 36 : 20), d: 28 + sRand() * 14, c: bCols[Math.floor(sRand() * bCols.length)] });
      }
      ts.push({ x: 1532, z: z + 20, r: 5 + sRand() * 3, h: 11 + sRand() * 5, c: tCols[Math.floor(sRand() * tCols.length)] });
    }
    for (let x = 970; x <= 1520; x += 54) {
      ts.push({ x: x + (sRand() - 0.5) * 12, z: -718 - sRand() * 20, r: 7 + sRand() * 4, h: 13 + sRand() * 6, c: tCols[Math.floor(sRand() * tCols.length)] });
      if (x % 108 === 0) {
        bs.push({ x, z: -746, w: 38, h: 12 + sRand() * 16, d: 26, c: 0x64748b });
      }
    }
    addBox(queensGroup, 120, 0.14, 24, 1570, 0.04, -384, matAsphalt);
    addBox(queensGroup, 120, 0.14, 24, 1570, 0.04, -210, matAsphalt);
    populateScenicBackdrop(queensGroup, bs, ts);
  }

  // Bronx scenic outer continuation (north, west & east: Grand Concourse extension, hills & apartments)
  {
    const bs: { x: number; z: number; w: number; h: number; d: number; c: number }[] = [];
    const ts: { x: number; z: number; r: number; h: number; c: number }[] = [];
    const bCols = [0x78350f, 0x57534e, 0x6b7280, 0x9a3412, 0x475569];
    const tCols = [0x3f6212, 0x4d7c0f, 0x166534];
    for (let x = -430; x <= 430; x += 48) {
      for (let d = 0; d < 2; d++) {
        bs.push({ x: x + (sRand() - 0.5) * 10, z: -1505 - d * 54, w: 30 + sRand() * 16, h: 18 + sRand() * (d === 1 ? 38 : 24), d: 28 + sRand() * 14, c: bCols[Math.floor(sRand() * bCols.length)] });
      }
      ts.push({ x: x + 22, z: -1476, r: 6 + sRand() * 3, h: 12 + sRand() * 5, c: tCols[Math.floor(sRand() * tCols.length)] });
    }
    for (let z = -1460; z <= -960; z += 52) {
      bs.push({ x: -438 - sRand() * 14, z, w: 30 + sRand() * 14, h: 16 + sRand() * 26, d: 30 + sRand() * 12, c: bCols[Math.floor(sRand() * bCols.length)] });
      bs.push({ x: 438 + sRand() * 14, z, w: 30 + sRand() * 14, h: 16 + sRand() * 26, d: 30 + sRand() * 12, c: bCols[Math.floor(sRand() * bCols.length)] });
      ts.push({ x: -412, z: z + 20, r: 5 + sRand() * 3, h: 12, c: tCols[0] });
      ts.push({ x: 412, z: z + 20, r: 5 + sRand() * 3, h: 12, c: tCols[1] });
    }
    addBox(bronxGroup, 26, 0.14, 140, 0, 0.04, -1520, matAsphalt);
    addBox(bronxGroup, 110, 0.14, 22, -445, 0.04, -1100, matAsphalt);
    addBox(bronxGroup, 110, 0.14, 22, 445, 0.04, -1100, matAsphalt);
    populateScenicBackdrop(bronxGroup, bs, ts);
  }

  // Staten Island scenic outer continuation (west, north & south: coastal wooded hills & cottages)
  {
    const bs: { x: number; z: number; w: number; h: number; d: number; c: number }[] = [];
    const ts: { x: number; z: number; r: number; h: number; c: number }[] = [];
    const cCols = [0xc2410c, 0xd97706, 0x9a3412, 0xe7e5e4, 0x78716c];
    const tCols = [0x15803d, 0x2e7d32, 0x3f6212];
    for (let z = 120; z <= 640; z += 42) {
      ts.push({ x: -1445 - sRand() * 18, z: z + (sRand() - 0.5) * 10, r: 8 + sRand() * 5, h: 14 + sRand() * 8, c: tCols[Math.floor(sRand() * tCols.length)] });
      ts.push({ x: -1495 - sRand() * 26, z: z + 18, r: 10 + sRand() * 6, h: 18 + sRand() * 8, c: tCols[Math.floor(sRand() * tCols.length)] });
      if (Math.abs(z - 320) > 36 && sRand() > 0.35) {
        bs.push({ x: -1462, z, w: 18 + sRand() * 10, h: 8 + sRand() * 8, d: 18 + sRand() * 10, c: cCols[Math.floor(sRand() * cCols.length)] });
      }
    }
    for (let x = -1420; x <= -980; x += 46) {
      ts.push({ x: x + (sRand() - 0.5) * 12, z: 650 + sRand() * 24, r: 9 + sRand() * 5, h: 16 + sRand() * 6, c: tCols[Math.floor(sRand() * tCols.length)] });
      ts.push({ x: x + (sRand() - 0.5) * 12, z: 102 - sRand() * 18, r: 8 + sRand() * 4, h: 14 + sRand() * 6, c: tCols[Math.floor(sRand() * tCols.length)] });
      if (sRand() > 0.45) {
        bs.push({ x, z: 676, w: 18 + sRand() * 10, h: 9 + sRand() * 9, d: 16 + sRand() * 8, c: cCols[Math.floor(sRand() * cCols.length)] });
      }
    }
    addBox(statenGroup, 110, 0.14, 20, -1465, 0.04, 320, matAsphalt);
    populateScenicBackdrop(statenGroup, bs, ts);
  }

  const hubEntries: { id: BoroughId; group: THREE.Group; cx: number; cz: number; halfSpan: number }[] = [
    { id: 'brooklyn', group: brooklynGroup, cx: 1215, cz: 175, halfSpan: 360 },
    { id: 'queens', group: queensGroup, cx: 1230, cz: -420, halfSpan: 390 },
    { id: 'bronx', group: bronxGroup, cx: 0, cz: -1200, halfSpan: 460 },
    { id: 'staten_island', group: statenGroup, cx: -1180, cz: 370, halfSpan: 350 },
  ];

  const cullSphereTmp = new THREE.Sphere();

  const updateVisibility = (
    px: number,
    pz: number,
    viewRadius: number,
    frustum?: THREE.Frustum | null,
  ) => {
    const pad = viewRadius + 260;
    for (const hub of hubEntries) {
      let vis = Math.hypot(px - hub.cx, pz - hub.cz) <= hub.halfSpan + pad;
      if (vis && frustum) {
        cullSphereTmp.center.set(hub.cx, 35, hub.cz);
        cullSphereTmp.radius = hub.halfSpan * 1.35 + 40;
        vis = frustum.intersectsSphere(cullSphereTmp);
      }
      hub.group.visible = vis;
    }
    let connVis = px > 680 && pz > -340 && pz < 180;
    if (connVis && frustum) {
      cullSphereTmp.center.set(1080, 12, -80);
      cullSphereTmp.radius = 320;
      connVis = frustum.intersectsSphere(cullSphereTmp);
    }
    connectorGroup.visible = connVis;
    for (const br of DRIVABLE_BRIDGES) {
      const bg = bridgeGroups[br.id];
      if (!bg) continue;
      const mx = br.axis === 'ew' ? (br.minCoord + br.maxCoord) * 0.5 : br.center;
      const mz = br.axis === 'ew' ? br.center : (br.minCoord + br.maxCoord) * 0.5;
      let vis = Math.hypot(px - mx, pz - mz) <= 220 + pad;
      if (vis && frustum) {
        cullSphereTmp.center.set(mx, 22, mz);
        cullSphereTmp.radius = Math.max(180, Math.abs(br.maxCoord - br.minCoord) * 0.6 + 60);
        vis = frustum.intersectsSphere(cullSphereTmp);
      }
      bg.visible = vis;
    }
  };

  const update = (timeSec: number, isNight: boolean, twilight = 0) => {
    // Only animate visible outer boroughs — zero wasted CPU/GPU when in Midtown!
    if (queensGroup.visible) {
      if (lgaRadarDish) lgaRadarDish.rotation.y = timeSec * 1.4;
      if (circlingJetPivot) circlingJetPivot.rotation.y = timeSec * 0.24;
      const pulse = Math.sin(timeSec * 3.8) > 0;
      for (const b of qnBeacons) b.visible = pulse;
    }
    if (statenGroup.visible) {
      if (lighthouseBeamPivot) {
        lighthouseBeamPivot.rotation.y = timeSec * 0.85;
        lighthouseBeamPivot.visible = isNight || Math.sin(timeSec * 0.5) > -1;
      }
      if (ferryBoat) {
        ferryBoat.position.y = 0.78 + Math.sin(timeSec * 1.15) * 0.28;
        ferryBoat.rotation.z = Math.sin(timeSec * 0.9) * 0.02;
      }
    }
    const showHalos = isNight || twilight > 0.14;
    if (showHalos) {
      const k = isNight ? 1 : Math.min(1, twilight * 1.15);
      matLampGlow.opacity = 0.56 * k;
      matGlowTeal.opacity = 0.52 * k;
      matGlowAmber.opacity = 0.58 * k;
      matConeWarm.opacity = 0.14 * k;
      matConeTeal.opacity = 0.12 * k;
    }
    if (brooklynGroup.visible || queensGroup.visible || bronxGroup.visible || statenGroup.visible) {
      for (const h of nightHaloMeshes) h.visible = showHalos;
      for (const b of bkLights) b.visible = showHalos || Math.sin(timeSec * 2.0) > -0.8;
      for (const b of bxLights) b.visible = showHalos || Math.sin(timeSec * 1.6) > -0.6;
      // Alternating flashing red/blue NYPD precinct & cruiser beacons!
      const redPhase = Math.sin(timeSec * 7.5) > 0;
      for (let i = 0; i < policeBeacons.length; i++) {
        policeBeacons[i].visible = i % 2 === 0 ? redPhase : !redPhase;
      }
    }
  };

  updateVisibility(-408, -24, 150);

  return { group, colliders, disposables, lampLightPoints, updateVisibility, update };
}
