import * as THREE from 'three';
import { GraphicsTier, OutfitItem, VehicleKind } from './types';

export interface CharacterRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  shirtMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  pantsMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  capMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  capGroup: THREE.Group;
  hairGroup: THREE.Group;
  headGroup: THREE.Group;
  phoneMesh: THREE.Group;
  jerseyBand: THREE.Mesh;
  pistolMesh: THREE.Group;
}

export interface VehicleRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  sirenRed?: THREE.Mesh;
  sirenBlue?: THREE.Mesh;
  headlightBeam?: THREE.SpotLight;
  paintMeshes: THREE.Mesh[];
  isTwoWheeler?: boolean;
  leanGroup?: THREE.Group;
  riderGroup?: THREE.Group;
}

export type HairStyle =
  | 'quiff'
  | 'long'
  | 'afro'
  | 'ponytail'
  | 'buzz'
  | 'mohawk'
  | 'bob'
  | 'dreads'
  | 'bald';
export type HatStyle =
  | 'none'
  | 'cap'
  | 'cap_back'
  | 'beanie'
  | 'fedora'
  | 'bandana'
  | 'bucket';
export type PropItem =
  | 'none'
  | 'coffee'
  | 'bouquet'
  | 'camera'
  | 'shopping_bag'
  | 'skate'
  | 'headphones';

function makeMat(
  color: number,
  _tier: GraphicsTier,
  _roughness = 0.65,
  _metalness = 0.1,
  emissive = 0x000000,
): THREE.MeshStandardMaterial | THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, emissive });
}

// ==================== SHARED ANATOMICAL GEOMETRY CACHES (PS2 / 60 FPS Optimized) ====================
interface SharedCharGeos {
  shadow: THREE.PlaneGeometry;
  pelvis: THREE.LatheGeometry;
  thigh: THREE.LatheGeometry;
  knee: THREE.SphereGeometry;
  calf: THREE.LatheGeometry;
  shoe: THREE.CapsuleGeometry;
  shoeHeel: THREE.SphereGeometry;
  shoeToe: THREE.SphereGeometry;
  shoeCollar: THREE.CylinderGeometry;
  sneakerSole: THREE.CapsuleGeometry;
  torsoCore: THREE.LatheGeometry;
  chestContour: THREE.SphereGeometry;
  jacketHem: THREE.TorusGeometry;
  jacketLapel: THREE.BoxGeometry;
  jacketZip: THREE.BoxGeometry;
  pocketFlap: THREE.BoxGeometry;
  shoulderCap: THREE.SphereGeometry;
  jerseyBand: THREE.CylinderGeometry;
  chestV: THREE.CylinderGeometry;
  upperArm: THREE.LatheGeometry;
  elbow: THREE.SphereGeometry;
  forearm: THREE.LatheGeometry;
  handPalm: THREE.CapsuleGeometry;
  handFingers: THREE.CapsuleGeometry;
  handThumb: THREE.CapsuleGeometry;
  watchBand: THREE.CylinderGeometry;
  watchFace: THREE.BoxGeometry;
  neck: THREE.LatheGeometry;
  head: THREE.SphereGeometry;
  jaw: THREE.SphereGeometry;
  nose: THREE.CapsuleGeometry;
  hairTop: THREE.SphereGeometry;
  hairBackCap: THREE.SphereGeometry;
  hairQuiff: THREE.CapsuleGeometry;
  hairSideLock: THREE.CapsuleGeometry;
  hairLongBack: THREE.CapsuleGeometry;
  hairAfro: THREE.SphereGeometry;
  hairPonytail: THREE.CapsuleGeometry;
  hairBand: THREE.TorusGeometry;
  capCrown: THREE.SphereGeometry;
  capButton: THREE.SphereGeometry;
  capVisor: THREE.CylinderGeometry;
  beanieDome: THREE.SphereGeometry;
  beanieCuff: THREE.TorusGeometry;
  beaniePom: THREE.SphereGeometry;
  fedoraCrown: THREE.CylinderGeometry;
  fedoraBand: THREE.CylinderGeometry;
  fedoraBrim: THREE.CylinderGeometry;
  badge: THREE.CylinderGeometry;
  backpack: THREE.CapsuleGeometry;
  backpackPouch: THREE.CapsuleGeometry;
  backpackStrap: THREE.BoxGeometry;
  briefcase: THREE.BoxGeometry;
  briefcaseHandle: THREE.TorusGeometry;
  briefcaseLatch: THREE.BoxGeometry;
  gunSlide: THREE.BoxGeometry;
  gunFrame: THREE.BoxGeometry;
  gunBarrel: THREE.CylinderGeometry;
  gunGrip: THREE.BoxGeometry;
  gunGuard: THREE.TorusGeometry;
  gunSight: THREE.BoxGeometry;
  collarRing: THREE.TorusGeometry;
  belt: THREE.CylinderGeometry;
  buckle: THREE.BoxGeometry;
  beltLoop: THREE.BoxGeometry;
  ear: THREE.SphereGeometry;
  sleeveCuff: THREE.CylinderGeometry;
  phoneBody: THREE.BoxGeometry;
  phoneScreen: THREE.PlaneGeometry;
  glassesLens: THREE.CapsuleGeometry;
  glassesBridge: THREE.BoxGeometry;
  glassesTemple: THREE.BoxGeometry;
  hairMohawk: THREE.BoxGeometry;
  hairBobSide: THREE.CapsuleGeometry;
  hairDread: THREE.CapsuleGeometry;
  bandanaBand: THREE.TorusGeometry;
  bandanaKnot: THREE.SphereGeometry;
  bucketBrim: THREE.CylinderGeometry;
  bucketCrown: THREE.CylinderGeometry;
  tieBody: THREE.BoxGeometry;
  tieKnot: THREE.BoxGeometry;
  scarfWrap: THREE.TorusGeometry;
  scarfTail: THREE.BoxGeometry;
  coffeeCup: THREE.CylinderGeometry;
  coffeeSleeve: THREE.CylinderGeometry;
  coffeeLid: THREE.CylinderGeometry;
  bouquetWrap: THREE.ConeGeometry;
  bouquetFlower: THREE.SphereGeometry;
  cameraBody: THREE.BoxGeometry;
  cameraLens: THREE.CylinderGeometry;
  shopBagBody: THREE.BoxGeometry;
  shopBagHandle: THREE.TorusGeometry;
  skateDeck: THREE.BoxGeometry;
  skateWheel: THREE.CylinderGeometry;
  hpBand: THREE.TorusGeometry;
  hpCup: THREE.CylinderGeometry;
}

function makeLathe(pts: [number, number][], segs: number): THREE.LatheGeometry {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segs);
  geo.computeVertexNormals();
  return geo;
}

let cachedCharGeos: SharedCharGeos | null = null;
function getCharGeos(): SharedCharGeos {
  if (cachedCharGeos) return cachedCharGeos;

  // Solid sturdy hips bridging full waist smoothly into both thick legs (no feminine flare!)
  const pelvis = makeLathe(
    [
      [0.02, -0.105],
      [0.155, -0.09],
      [0.208, -0.04],
      [0.21, 0.02],
      [0.204, 0.08],
      [0.2, 0.102],
    ],
    12,
  );
  pelvis.scale(1.14, 1.0, 0.74);

  // Full, solid, structured athletic torso (broad chest & shoulders, solid straight waist - NO pinched hourglass!)
  const torsoCore = makeLathe(
    [
      [0.2, 0.0],
      [0.208, 0.11],
      [0.224, 0.24],
      [0.242, 0.38],
      [0.252, 0.46],
      [0.236, 0.515],
      [0.168, 0.558],
      [0.098, 0.585],
    ],
    14,
  );
  torsoCore.scale(1.14, 1.0, 0.74);

  // Sturdy solid thigh (full quad tapering gently to knee)
  const thigh = makeLathe(
    [
      [0.086, -0.205],
      [0.096, -0.14],
      [0.108, -0.02],
      [0.118, 0.1],
      [0.118, 0.175],
      [0.092, 0.21],
    ],
    10,
  );
  thigh.scale(1.0, 1.0, 1.04);

  // Sturdy solid calf (no toothpick ankles!)
  const calf = makeLathe(
    [
      [0.072, -0.2],
      [0.076, -0.13],
      [0.09, -0.02],
      [0.094, 0.07],
      [0.088, 0.155],
      [0.082, 0.2],
    ],
    10,
  );
  calf.scale(1.0, 1.0, 1.04);

  // Solid sturdy upper arm (deltoid/bicep into elbow)
  const upperArm = makeLathe(
    [
      [0.07, -0.15],
      [0.078, -0.08],
      [0.088, 0.0],
      [0.094, 0.09],
      [0.09, 0.145],
      [0.06, 0.17],
    ],
    10,
  );

  // Solid forearm (no pencil wrists!)
  const forearm = makeLathe(
    [
      [0.056, -0.135],
      [0.062, -0.07],
      [0.072, 0.02],
      [0.076, 0.095],
      [0.068, 0.135],
    ],
    10,
  );

  // Strong, proportional neck joining shoulders solidly to the head
  const neck = makeLathe(
    [
      [0.106, -0.08],
      [0.092, -0.01],
      [0.088, 0.05],
      [0.092, 0.09],
    ],
    12,
  );

  const shoe = new THREE.CapsuleGeometry(0.082, 0.135, 4, 10);
  shoe.rotateX(Math.PI / 2);
  shoe.scale(1.06, 0.78, 1.0);

  const sneakerSole = new THREE.CapsuleGeometry(0.088, 0.145, 3, 10);
  sneakerSole.rotateX(Math.PI / 2);
  sneakerSole.scale(1.08, 0.34, 1.02);

  const handPalm = new THREE.CapsuleGeometry(0.052, 0.044, 3, 8);
  handPalm.scale(0.76, 1.0, 1.0);

  const handFingers = new THREE.CapsuleGeometry(0.03, 0.048, 3, 6);
  handFingers.rotateX(Math.PI / 2);
  handFingers.scale(0.95, 1.0, 0.92);

  const handThumb = new THREE.CapsuleGeometry(0.018, 0.032, 3, 5);

  const hairQuiff = new THREE.CapsuleGeometry(0.074, 0.13, 4, 10);
  hairQuiff.rotateZ(Math.PI / 2);

  const backpack = new THREE.CapsuleGeometry(0.145, 0.24, 4, 10);
  backpack.scale(1.2, 1.0, 0.65);

  const backpackPouch = new THREE.CapsuleGeometry(0.09, 0.11, 4, 8);
  backpackPouch.scale(1.22, 0.88, 0.5);

  const gunBarrel = new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8);
  gunBarrel.rotateX(Math.PI / 2);

  const glassesLens = new THREE.CapsuleGeometry(0.026, 0.044, 3, 8);
  glassesLens.rotateZ(Math.PI / 2);
  glassesLens.scale(1.0, 0.88, 0.45);

  const hairLongBack = new THREE.CapsuleGeometry(0.16, 0.2, 4, 10);
  hairLongBack.scale(1.12, 1.0, 0.52);

  cachedCharGeos = {
    shadow: new THREE.PlaneGeometry(1.3, 1.3),
    pelvis,
    thigh,
    knee: new THREE.SphereGeometry(0.084, 9, 7),
    calf,
    shoe,
    shoeHeel: new THREE.SphereGeometry(0.074, 8, 6),
    shoeToe: new THREE.SphereGeometry(0.076, 8, 6),
    shoeCollar: new THREE.CylinderGeometry(0.082, 0.088, 0.072, 10),
    sneakerSole,
    torsoCore,
    chestContour: new THREE.SphereGeometry(0.195, 12, 9),
    jacketHem: new THREE.TorusGeometry(0.202, 0.03, 7, 16),
    jacketLapel: new THREE.BoxGeometry(0.075, 0.24, 0.038),
    jacketZip: new THREE.BoxGeometry(0.02, 0.45, 0.026),
    pocketFlap: new THREE.BoxGeometry(0.105, 0.044, 0.028),
    shoulderCap: new THREE.SphereGeometry(0.108, 10, 8),
    jerseyBand: new THREE.CylinderGeometry(0.245, 0.226, 0.135, 14),
    chestV: new THREE.CylinderGeometry(0.098, 0.056, 0.31, 9),
    upperArm,
    elbow: new THREE.SphereGeometry(0.068, 8, 6),
    forearm,
    handPalm,
    handFingers,
    handThumb,
    watchBand: new THREE.CylinderGeometry(0.062, 0.062, 0.028, 10),
    watchFace: new THREE.BoxGeometry(0.036, 0.028, 0.024),
    neck,
    // Balanced friendly stylized human head (NOT tiny/creepy, NOT bobblehead!)
    head: new THREE.SphereGeometry(0.198, 20, 16),
    jaw: new THREE.SphereGeometry(0.15, 12, 8),
    nose: new THREE.CapsuleGeometry(0.022, 0.018, 4, 7),
    hairTop: new THREE.SphereGeometry(0.208, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairBackCap: new THREE.SphereGeometry(0.202, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairQuiff,
    hairSideLock: new THREE.CapsuleGeometry(0.042, 0.11, 3, 7),
    hairLongBack,
    hairAfro: new THREE.SphereGeometry(0.26, 14, 10),
    hairPonytail: new THREE.CapsuleGeometry(0.068, 0.2, 4, 8),
    hairBand: new THREE.TorusGeometry(0.054, 0.018, 5, 8),
    capCrown: new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capButton: new THREE.SphereGeometry(0.022, 7, 5),
    capVisor: new THREE.CylinderGeometry(0.178, 0.204, 0.03, 14, 1, false, -0.92, 1.84),
    beanieDome: new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    beanieCuff: new THREE.TorusGeometry(0.194, 0.036, 7, 16),
    beaniePom: new THREE.SphereGeometry(0.048, 8, 6),
    fedoraCrown: new THREE.CylinderGeometry(0.152, 0.184, 0.16, 16),
    fedoraBand: new THREE.CylinderGeometry(0.186, 0.188, 0.036, 16),
    fedoraBrim: new THREE.CylinderGeometry(0.295, 0.295, 0.024, 18),
    badge: new THREE.CylinderGeometry(0.048, 0.048, 0.022, 6),
    backpack,
    backpackPouch,
    backpackStrap: new THREE.BoxGeometry(0.05, 0.39, 0.03),
    briefcase: new THREE.BoxGeometry(0.09, 0.27, 0.36),
    briefcaseHandle: new THREE.TorusGeometry(0.052, 0.014, 5, 8, Math.PI),
    briefcaseLatch: new THREE.BoxGeometry(0.104, 0.034, 0.038),
    gunSlide: new THREE.BoxGeometry(0.056, 0.064, 0.28),
    gunFrame: new THREE.BoxGeometry(0.052, 0.04, 0.26),
    gunBarrel,
    gunGrip: new THREE.BoxGeometry(0.052, 0.15, 0.08),
    gunGuard: new THREE.TorusGeometry(0.032, 0.008, 5, 8, Math.PI * 1.15),
    gunSight: new THREE.BoxGeometry(0.016, 0.02, 0.018),
    collarRing: new THREE.TorusGeometry(0.122, 0.03, 7, 14),
    belt: new THREE.CylinderGeometry(0.208, 0.208, 0.05, 14),
    buckle: new THREE.BoxGeometry(0.072, 0.06, 0.038),
    beltLoop: new THREE.BoxGeometry(0.024, 0.066, 0.026),
    ear: new THREE.SphereGeometry(0.038, 8, 6),
    sleeveCuff: new THREE.CylinderGeometry(0.086, 0.08, 0.048, 10),
    phoneBody: new THREE.BoxGeometry(0.074, 0.136, 0.016),
    phoneScreen: new THREE.PlaneGeometry(0.062, 0.12),
    glassesLens,
    glassesBridge: new THREE.BoxGeometry(0.042, 0.014, 0.02),
    glassesTemple: new THREE.BoxGeometry(0.012, 0.014, 0.15),
    hairMohawk: new THREE.BoxGeometry(0.078, 0.115, 0.31),
    hairBobSide: new THREE.CapsuleGeometry(0.068, 0.17, 4, 8),
    hairDread: new THREE.CapsuleGeometry(0.032, 0.19, 3, 6),
    bandanaBand: new THREE.TorusGeometry(0.202, 0.028, 6, 16),
    bandanaKnot: new THREE.SphereGeometry(0.042, 6, 5),
    bucketBrim: new THREE.CylinderGeometry(0.215, 0.275, 0.07, 14, 1, true),
    bucketCrown: new THREE.CylinderGeometry(0.172, 0.206, 0.135, 14),
    tieBody: new THREE.BoxGeometry(0.056, 0.29, 0.018),
    tieKnot: new THREE.BoxGeometry(0.064, 0.052, 0.024),
    scarfWrap: new THREE.TorusGeometry(0.138, 0.042, 6, 14),
    scarfTail: new THREE.BoxGeometry(0.088, 0.24, 0.03),
    coffeeCup: new THREE.CylinderGeometry(0.046, 0.035, 0.13, 8),
    coffeeSleeve: new THREE.CylinderGeometry(0.044, 0.04, 0.052, 8),
    coffeeLid: new THREE.CylinderGeometry(0.05, 0.048, 0.02, 8),
    bouquetWrap: new THREE.ConeGeometry(0.1, 0.26, 8),
    bouquetFlower: new THREE.SphereGeometry(0.048, 6, 5),
    cameraBody: new THREE.BoxGeometry(0.13, 0.09, 0.062),
    cameraLens: new THREE.CylinderGeometry(0.032, 0.036, 0.058, 8),
    shopBagBody: new THREE.BoxGeometry(0.095, 0.26, 0.24),
    shopBagHandle: new THREE.TorusGeometry(0.045, 0.01, 4, 8, Math.PI),
    skateDeck: new THREE.BoxGeometry(0.17, 0.62, 0.028),
    skateWheel: new THREE.CylinderGeometry(0.03, 0.03, 0.034, 8),
    hpBand: new THREE.TorusGeometry(0.208, 0.018, 6, 16, Math.PI),
    hpCup: new THREE.CylinderGeometry(0.058, 0.058, 0.045, 10),
  };
  return cachedCharGeos;
}

// Sculpted GTA Vice City athletic / soccer-player character rig (shared geometries!)
export function createCharacterModel(
  shadowTex: THREE.Texture,
  faceTex: THREE.Texture,
  tier: GraphicsTier,
  options: {
    jacketColor: number;
    shirtColor: number;
    pantsColor: number;
    capColor: number;
    skinColor: number;
    hairColor?: number;
    hasCap: boolean;
    hairStyle?: HairStyle;
    hatStyle?: HatStyle;
    shorts?: boolean;
    hasBriefcase?: boolean;
    isCop?: boolean;
    jerseyStripe?: boolean;
    hasBackpack?: boolean;
    sunglasses?: boolean;
    hasTie?: boolean;
    tieColor?: number;
    hasScarf?: boolean;
    scarfColor?: number;
    propItem?: PropItem;
    bagColor?: number;
    scaleY?: number;
    scaleXZ?: number;
    detailed?: boolean;
  },
): CharacterRig {
  const g = getCharGeos();
  const detailed = Boolean(options.detailed);
  const root = new THREE.Group();

  const shadowMesh = new THREE.Mesh(
    g.shadow,
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.scale.setScalar(1.16);
  shadowMesh.position.y = 0.035;
  root.add(shadowMesh);

  const bodyScaleGroup = new THREE.Group();
  bodyScaleGroup.scale.set(
    options.scaleXZ ?? 1,
    options.scaleY ?? 1,
    options.scaleXZ ?? 1,
  );
  root.add(bodyScaleGroup);

  const torsoMat = makeMat(options.jacketColor, tier, 0.72, 0.08);
  const shirtMat = makeMat(options.shirtColor, tier, 0.84, 0.03);
  const pantsMat = makeMat(options.pantsColor, tier, 0.86, 0.04);
  const capMat = makeMat(options.capColor, tier, 0.74, 0.08);
  const skinMat = makeMat(options.skinColor, tier, 0.62, 0.02);
  const hairMat = makeMat(options.hairColor ?? 0x1c1613, tier, 0.68, 0.08);
  const shoeMat = makeMat(options.isCop ? 0x0f172a : 0xf8fafc, tier, 0.44, 0.12);
  const shoeAccentMat = makeMat(options.isCop ? 0x1e293b : options.jacketColor, tier, 0.56, 0.08);
  const soleMat = makeMat(0xf1f5f9, tier, 0.86, 0.02);
  const beltMat = makeMat(0x1f2937, tier, 0.42, 0.2);
  const buckleMat = makeMat(0xfacc15, tier, 0.24, 0.88);
  const metalTrimMat = makeMat(0xcbd5e1, tier, 0.25, 0.88);

  // Sturdy Solid Human Legs (full thighs, rounded knees, solid calves & chunky sneakers grounded at y=0)
  const makeLeg = (offsetX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 0.88, 0);

    const thigh = new THREE.Mesh(g.thigh, pantsMat);
    thigh.position.y = -0.2;
    thigh.castShadow = false;
    pivot.add(thigh);

    const knee = new THREE.Mesh(g.knee, options.shorts ? skinMat : pantsMat);
    knee.scale.set(0.98, 1.0, 1.02);
    knee.position.set(0, -0.4, 0.014);
    pivot.add(knee);

    const calf = new THREE.Mesh(g.calf, options.shorts ? skinMat : pantsMat);
    calf.position.set(0, -0.585, -0.004);
    calf.castShadow = false;
    pivot.add(calf);

    const ankleCollar = new THREE.Mesh(g.shoeCollar, shoeAccentMat);
    ankleCollar.position.set(0, -0.765, 0.0);
    pivot.add(ankleCollar);

    const shoe = new THREE.Mesh(g.shoe, shoeMat);
    shoe.position.set(0, -0.806, 0.058);
    pivot.add(shoe);

    if (detailed) {
      const heel = new THREE.Mesh(g.shoeHeel, shoeAccentMat);
      heel.scale.set(0.98, 0.82, 0.86);
      heel.position.set(0, -0.812, -0.03);
      const toeCap = new THREE.Mesh(g.shoeToe, soleMat);
      toeCap.scale.set(0.98, 0.58, 0.92);
      toeCap.position.set(0, -0.818, 0.14);
      pivot.add(heel, toeCap);
    }

    const sole = new THREE.Mesh(g.sneakerSole, soleMat);
    sole.position.set(0, -0.85, 0.064);
    pivot.add(sole);

    bodyScaleGroup.add(pivot);
    return pivot;
  };

  const leftLeg = makeLeg(-0.135);
  const rightLeg = makeLeg(0.135);

  // Solid Pelvis / Seat bridging waist cleanly into both legs
  const pelvis = new THREE.Mesh(g.pelvis, pantsMat);
  pelvis.position.set(0, 0.845, 0);
  bodyScaleGroup.add(pelvis);

  // Full, Structured Athletic Torso (straight solid waist -> broad chest -> sloped shoulders)
  const torsoCore = new THREE.Mesh(g.torsoCore, torsoMat);
  torsoCore.position.set(0, 0.93, 0);
  torsoCore.castShadow = false;
  bodyScaleGroup.add(torsoCore);

  // Subtle broad chest front volume
  const chestContour = new THREE.Mesh(g.chestContour, torsoMat);
  chestContour.scale.set(1.15, 0.65, 0.48);
  chestContour.position.set(0, 1.32, 0.095);
  bodyScaleGroup.add(chestContour);

  // Rounded jacket hem rib separating upper jacket & pants (hero detail)
  if (detailed) {
    const hem = new THREE.Mesh(g.jacketHem, capMat);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.15, 0.76, 0.85);
    hem.position.set(0, 0.955, 0);
    bodyScaleGroup.add(hem);
  }

  // Solid Belt + golden buckle (+ belt loops on hero)
  const belt = new THREE.Mesh(g.belt, beltMat);
  belt.scale.set(1.15, 1, 0.75);
  belt.position.set(0, 0.925, 0);
  const buckle = new THREE.Mesh(g.buckle, buckleMat);
  buckle.position.set(0, 0.925, 0.16);
  bodyScaleGroup.add(belt, buckle);
  if (detailed) {
    for (const lx of [-0.14, 0.14]) {
      const loop = new THREE.Mesh(g.beltLoop, pantsMat);
      loop.position.set(lx, 0.925, 0.128);
      bodyScaleGroup.add(loop);
    }
  }

  // Sturdy shirt/jacket collar ring framing the strong neck
  const collar = new THREE.Mesh(g.collarRing, shirtMat);
  collar.rotation.x = Math.PI / 2 + 0.1;
  collar.position.set(0, 1.485, 0.008);
  bodyScaleGroup.add(collar);

  // Soccer / Vice City chest stripe band
  const jerseyBand = new THREE.Mesh(g.jerseyBand, shirtMat);
  jerseyBand.scale.set(1.15, 1, 0.75);
  jerseyBand.position.set(0, 1.24, 0);
  jerseyBand.visible = Boolean(options.jerseyStripe);
  bodyScaleGroup.add(jerseyBand);

  const chestV = new THREE.Mesh(g.chestV, shirtMat);
  chestV.position.set(0, 1.35, 0.165);
  chestV.rotation.x = -0.1;
  bodyScaleGroup.add(chestV);

  // Layered jacket lapels, center zip trim & front pocket flaps (hero detail)
  if (detailed && !options.jerseyStripe) {
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(g.jacketLapel, torsoMat);
      lapel.position.set(side * 0.095, 1.36, 0.188);
      lapel.rotation.set(-0.08, side * -0.2, side * 0.24);
      bodyScaleGroup.add(lapel);

      const pocket = new THREE.Mesh(g.pocketFlap, beltMat);
      pocket.position.set(side * 0.15, 1.07, 0.155);
      pocket.rotation.y = side * -0.22;
      bodyScaleGroup.add(pocket);
    }
    const zip = new THREE.Mesh(g.jacketZip, metalTrimMat);
    zip.position.set(0, 1.16, 0.172);
    zip.rotation.x = -0.04;
    bodyScaleGroup.add(zip);
  }

  // Optional distinct necktie for executives, detectives & lawyers
  if (options.hasTie && !options.jerseyStripe) {
    const tieMat = makeMat(options.tieColor ?? 0xdc2626, tier, 0.55, 0.1);
    const knot = new THREE.Mesh(g.tieKnot, tieMat);
    knot.position.set(0, 1.445, 0.188);
    const tie = new THREE.Mesh(g.tieBody, tieMat);
    tie.position.set(0, 1.29, 0.194);
    tie.rotation.x = -0.08;
    bodyScaleGroup.add(knot, tie);
  }

  // Optional knit scarf draped around collar & chest
  if (options.hasScarf) {
    const scarfMat = makeMat(options.scarfColor ?? 0xe11d48, tier, 0.85, 0.02);
    const wrap = new THREE.Mesh(g.scarfWrap, scarfMat);
    wrap.rotation.x = Math.PI / 2 + 0.08;
    wrap.position.set(0, 1.495, 0.012);
    const tail = new THREE.Mesh(g.scarfTail, scarfMat);
    tail.position.set(0.082, 1.35, 0.195);
    tail.rotation.set(-0.08, 0, -0.08);
    bodyScaleGroup.add(wrap, tail);
  }

  // Broad Solid Shoulders + Sturdy Arms + Clean Sculpted Hands
  const makeArm = (offsetX: number, isLeft: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 1.4, 0);

    const shoulder = new THREE.Mesh(g.shoulderCap, torsoMat);
    shoulder.scale.set(1.06, 1.08, 0.98);
    shoulder.position.set(isLeft ? 0.015 : -0.015, -0.008, 0);
    pivot.add(shoulder);

    const upperArm = new THREE.Mesh(g.upperArm, torsoMat);
    upperArm.position.set(0, -0.15, 0);
    upperArm.castShadow = false;
    pivot.add(upperArm);

    const cuff = new THREE.Mesh(g.sleeveCuff, shirtMat);
    cuff.position.set(0, -0.275, 0.005);
    pivot.add(cuff);

    const elbow = new THREE.Mesh(g.elbow, skinMat);
    elbow.position.set(0, -0.3, 0.006);
    pivot.add(elbow);

    const forearm = new THREE.Mesh(g.forearm, skinMat);
    forearm.position.set(0, -0.425, 0.016);
    forearm.rotation.x = -0.06;
    pivot.add(forearm);

    if (detailed && isLeft && !options.isCop) {
      const watchBand = new THREE.Mesh(g.watchBand, beltMat);
      watchBand.position.set(0, -0.515, 0.022);
      const watchFace = new THREE.Mesh(g.watchFace, metalTrimMat);
      watchFace.position.set(0, -0.515, 0.075);
      pivot.add(watchBand, watchFace);
    }

    // Solid natural stylized hand (palm + compact thumb & fingers)
    const handPalm = new THREE.Mesh(g.handPalm, skinMat);
    handPalm.position.set(0, -0.57, 0.026);
    const handFingers = new THREE.Mesh(g.handFingers, skinMat);
    handFingers.position.set(0, -0.614, 0.036);
    const handThumb = new THREE.Mesh(g.handThumb, skinMat);
    handThumb.position.set(isLeft ? 0.036 : -0.036, -0.562, 0.062);
    handThumb.rotation.set(-0.4, 0, isLeft ? -0.3 : 0.3);
    pivot.add(handPalm, handFingers, handThumb);

    bodyScaleGroup.add(pivot);
    return pivot;
  };

  const leftArm = makeArm(-0.325, true);
  const rightArm = makeArm(0.325, false);

  // Detailed tactical 9mm pistol in right hand
  const pistolMesh = new THREE.Group();
  const gunSteelMat = makeMat(0x334155, tier, 0.28, 0.88);
  const gunPolymerMat = makeMat(0x0f172a, tier, 0.72, 0.15);
  const gunSlide = new THREE.Mesh(g.gunSlide, gunSteelMat);
  gunSlide.position.set(0, 0.04, 0.125);
  const gunGrip = new THREE.Mesh(g.gunGrip, gunPolymerMat);
  gunGrip.position.set(0, -0.072, 0.022);
  gunGrip.rotation.x = 0.22;
  pistolMesh.add(gunSlide, gunGrip);
  if (detailed) {
    const gunFrame = new THREE.Mesh(g.gunFrame, gunPolymerMat);
    gunFrame.position.set(0, -0.008, 0.118);
    const gunBarrel = new THREE.Mesh(g.gunBarrel, metalTrimMat);
    gunBarrel.position.set(0, 0.04, 0.265);
    const gunGuard = new THREE.Mesh(g.gunGuard, gunPolymerMat);
    gunGuard.rotation.set(0, Math.PI / 2, Math.PI * 0.92);
    gunGuard.position.set(0, -0.04, 0.09);
    const gunSight = new THREE.Mesh(g.gunSight, metalTrimMat);
    gunSight.position.set(0, 0.078, 0.245);
    pistolMesh.add(gunFrame, gunBarrel, gunGuard, gunSight);
  }
  pistolMesh.position.set(0, -0.578, 0.06);
  pistolMesh.visible = Boolean(options.isCop);
  rightArm.add(pistolMesh);

  // Compact glowing smartphone in right hand
  const phoneMesh = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    g.phoneBody,
    makeMat(0x0f172a, tier, 0.22, 0.65),
  );
  const phoneScreen = new THREE.Mesh(
    g.phoneScreen,
    new THREE.MeshBasicMaterial({ color: 0xbae6fd }),
  );
  phoneScreen.position.z = -0.009;
  phoneScreen.rotation.y = Math.PI;
  phoneMesh.add(phoneBody, phoneScreen);
  phoneMesh.position.set(0, -0.575, 0.092);
  phoneMesh.rotation.set(-0.35, 0, 0);
  phoneMesh.visible = false;
  rightArm.add(phoneMesh);

  if (options.hasBriefcase) {
    const leatherMat = makeMat(0x451a03, tier, 0.45, 0.12);
    const caseGroup = new THREE.Group();
    const caseMesh = new THREE.Mesh(g.briefcase, leatherMat);
    const handle = new THREE.Mesh(g.briefcaseHandle, beltMat);
    handle.position.set(0, 0.135, 0);
    handle.rotation.y = Math.PI / 2;
    const latchL = new THREE.Mesh(g.briefcaseLatch, buckleMat);
    latchL.position.set(0, 0.125, -0.095);
    const latchR = new THREE.Mesh(g.briefcaseLatch, buckleMat);
    latchR.position.set(0, 0.125, 0.095);
    caseGroup.add(caseMesh, handle, latchL, latchR);
    caseGroup.position.set(0, -0.71, 0.02);
    leftArm.add(caseGroup);
  }

  const propItem: PropItem = options.propItem ?? 'none';
  if (propItem === 'coffee') {
    const cupGroup = new THREE.Group();
    const cup = new THREE.Mesh(g.coffeeCup, makeMat(0xf8fafc, tier));
    const sleeve = new THREE.Mesh(g.coffeeSleeve, makeMat(0x92400e, tier));
    sleeve.position.y = -0.008;
    const lid = new THREE.Mesh(g.coffeeLid, makeMat(0x18181b, tier));
    lid.position.y = 0.072;
    cupGroup.add(cup, sleeve, lid);
    cupGroup.position.set(0, -0.58, 0.085);
    leftArm.add(cupGroup);
  } else if (propItem === 'bouquet') {
    const bGroup = new THREE.Group();
    const wrap = new THREE.Mesh(g.bouquetWrap, makeMat(0xd6cfc2, tier));
    wrap.rotation.x = Math.PI;
    wrap.position.y = -0.04;
    bGroup.add(wrap);
    const flowerColors = [0xf43f5e, 0xfacc15, 0xc084fc, 0xfb923c];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fl = new THREE.Mesh(g.bouquetFlower, makeMat(flowerColors[i], tier));
      fl.position.set(Math.cos(a) * 0.052, 0.1, Math.sin(a) * 0.052);
      bGroup.add(fl);
    }
    bGroup.position.set(0, -0.57, 0.1);
    bGroup.rotation.x = 0.55;
    leftArm.add(bGroup);
  } else if (propItem === 'camera') {
    const camGroup = new THREE.Group();
    const body = new THREE.Mesh(g.cameraBody, makeMat(0x18181b, tier));
    const lens = new THREE.Mesh(g.cameraLens, metalTrimMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.05);
    camGroup.add(body, lens);
    camGroup.position.set(0, 1.32, 0.22);
    bodyScaleGroup.add(camGroup);
  } else if (propItem === 'shopping_bag') {
    const bagGroup = new THREE.Group();
    const bagMat = makeMat(options.bagColor ?? 0xec4899, tier);
    const bag = new THREE.Mesh(g.shopBagBody, bagMat);
    const handle = new THREE.Mesh(g.shopBagHandle, makeMat(0xfef08a, tier));
    handle.position.y = 0.135;
    handle.rotation.y = Math.PI / 2;
    bagGroup.add(bag, handle);
    bagGroup.position.set(0, -0.71, 0.03);
    leftArm.add(bagGroup);
  } else if (propItem === 'skate') {
    const skateGroup = new THREE.Group();
    const deckMat = makeMat(options.bagColor ?? 0xf97316, tier);
    const wheelMat = makeMat(0xfef08a, tier);
    const deck = new THREE.Mesh(g.skateDeck, deckMat);
    skateGroup.add(deck);
    for (const wx of [-0.055, 0.055]) {
      for (const wy of [-0.18, 0.18]) {
        const wheel = new THREE.Mesh(g.skateWheel, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, wy, 0.034);
        skateGroup.add(wheel);
      }
    }
    skateGroup.position.set(-0.07, -0.45, 0.02);
    skateGroup.rotation.set(0.2, 0, 0.15);
    leftArm.add(skateGroup);
  }

  if (options.hasBackpack) {
    const packGroup = new THREE.Group();
    const packMain = new THREE.Mesh(g.backpack, capMat);
    packMain.position.set(0, 1.24, -0.2);
    packMain.castShadow = false;
    const packPouch = new THREE.Mesh(g.backpackPouch, beltMat);
    packPouch.position.set(0, 1.15, -0.29);
    packGroup.add(packMain, packPouch);
    if (detailed) {
      for (const sx of [-0.13, 0.13]) {
        const strap = new THREE.Mesh(g.backpackStrap, beltMat);
        strap.position.set(sx, 1.26, 0.145);
        strap.rotation.x = -0.1;
        packGroup.add(strap);
      }
    }
    bodyScaleGroup.add(packGroup);
  }

  // Strong Neck + Friendly Balanced Stylized Head (clean silhouette, NO creepy jaw/nose blobs!)
  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.set(0, 1.54, 0.004);
  bodyScaleGroup.add(neck);

  // Pivoted Head Group for natural looking-around / phone-tilt / chat nods
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.585, 0);
  bodyScaleGroup.add(headGroup);

  const headMat = new THREE.MeshLambertMaterial({ map: faceTex });
  const head = new THREE.Mesh(g.head, headMat);
  head.scale.set(0.95, 0.98, 0.96);
  head.position.set(0, 0.142, 0);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = false;
  headGroup.add(head);

  // Snug compact ears flanking the head
  const earL = new THREE.Mesh(g.ear, skinMat);
  earL.scale.set(0.62, 1.05, 0.72);
  earL.position.set(-0.186, 0.138, -0.01);
  const earR = new THREE.Mesh(g.ear, skinMat);
  earR.scale.set(0.62, 1.05, 0.72);
  earR.position.set(0.186, 0.138, -0.01);
  headGroup.add(earL, earR);

  // Subtle small natural nose
  const nose = new THREE.Mesh(g.nose, skinMat);
  nose.scale.set(0.88, 0.92, 0.85);
  nose.rotation.x = 0.2;
  nose.position.set(0, 0.128, 0.188);
  headGroup.add(nose);

  if (options.sunglasses) {
    const shadeMat = makeMat(0x0b0f19, tier, 0.12, 0.9);
    const lensL = new THREE.Mesh(g.glassesLens, shadeMat);
    lensL.position.set(-0.072, 0.15, 0.182);
    const lensR = new THREE.Mesh(g.glassesLens, shadeMat);
    lensR.position.set(0.072, 0.15, 0.182);
    const bridge = new THREE.Mesh(g.glassesBridge, shadeMat);
    bridge.position.set(0, 0.156, 0.186);
    headGroup.add(lensL, lensR, bridge);
    if (detailed) {
      const templeL = new THREE.Mesh(g.glassesTemple, shadeMat);
      templeL.position.set(-0.148, 0.152, 0.102);
      templeL.rotation.y = -0.22;
      const templeR = new THREE.Mesh(g.glassesTemple, shadeMat);
      templeR.position.set(0.148, 0.152, 0.102);
      templeR.rotation.y = 0.22;
      headGroup.add(templeL, templeR);
    }
  }

  const hatStyle: HatStyle = options.hatStyle ?? (options.hasCap ? 'cap' : 'none');
  const hairStyle: HairStyle = options.hairStyle ?? 'quiff';

  // Cleanly Fitted Hairstyles (quiff, long, afro, ponytail, buzz, mohawk, bob, dreads, bald)
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.165, 0);
  if (hairStyle === 'bald') {
    // Bare clean crown
  } else if (hairStyle === 'mohawk') {
    const crest = new THREE.Mesh(g.hairMohawk, hairMat);
    crest.position.set(0, 0.16, -0.01);
    crest.rotation.x = -0.14;
    hairGroup.add(crest);
  } else if (hairStyle === 'bob') {
    const top = new THREE.Mesh(g.hairTop, hairMat);
    top.scale.set(0.99, 1.0, 1.0);
    for (const sx of [-0.165, 0.165]) {
      const side = new THREE.Mesh(g.hairBobSide, hairMat);
      side.position.set(sx, -0.055, 0.015);
      hairGroup.add(side);
    }
    const backCap = new THREE.Mesh(g.hairBackCap, hairMat);
    backCap.scale.set(1.0, 1.05, 1.0);
    backCap.rotation.x = -Math.PI * 0.42;
    backCap.position.set(0, -0.02, -0.022);
    hairGroup.add(top, backCap);
  } else if (hairStyle === 'dreads') {
    const top = new THREE.Mesh(g.hairTop, hairMat);
    top.scale.set(0.97, 0.98, 0.98);
    hairGroup.add(top);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.65 + (i / 5) * Math.PI * 1.7;
      const d = new THREE.Mesh(g.hairDread, hairMat);
      d.position.set(Math.sin(a) * 0.185, -0.06, Math.cos(a) * 0.185);
      d.rotation.z = Math.sin(a) * -0.18;
      d.rotation.x = Math.cos(a) * 0.18;
      hairGroup.add(d);
    }
  } else if (hairStyle === 'afro') {
    const afro = new THREE.Mesh(g.hairAfro, hairMat);
    afro.position.set(0, 0.068, -0.018);
    afro.scale.set(1.02, 0.95, 1.0);
    hairGroup.add(afro);
  } else if (hairStyle === 'long') {
    const top = new THREE.Mesh(g.hairTop, hairMat);
    top.scale.set(0.96, 0.98, 0.98);
    const back = new THREE.Mesh(g.hairLongBack, hairMat);
    back.position.set(0, -0.115, -0.112);
    back.rotation.x = 0.1;
    for (const sx of [-0.162, 0.162]) {
      const lock = new THREE.Mesh(g.hairSideLock, hairMat);
      lock.position.set(sx, -0.072, 0.032);
      lock.rotation.z = sx > 0 ? 0.1 : -0.1;
      hairGroup.add(lock);
    }
    hairGroup.add(top, back);
  } else if (hairStyle === 'ponytail') {
    const top = new THREE.Mesh(g.hairTop, hairMat);
    top.scale.set(0.96, 0.98, 0.98);
    const backCap = new THREE.Mesh(g.hairBackCap, hairMat);
    backCap.scale.set(0.96, 0.98, 0.98);
    backCap.rotation.x = -Math.PI * 0.42;
    backCap.position.set(0, -0.01, -0.025);
    const band = new THREE.Mesh(g.hairBand, capMat);
    band.position.set(0, 0.024, -0.195);
    band.rotation.x = 0.35;
    const tail = new THREE.Mesh(g.hairPonytail, hairMat);
    tail.position.set(0, -0.065, -0.225);
    tail.rotation.x = 0.38;
    hairGroup.add(top, backCap, band, tail);
  } else if (hairStyle === 'buzz') {
    const top = new THREE.Mesh(g.hairTop, hairMat);
    top.scale.set(0.95, 0.86, 0.96);
    hairGroup.add(top);
  } else {
    const hairTop = new THREE.Mesh(g.hairTop, hairMat);
    hairTop.scale.set(0.96, 0.98, 0.98);
    const hairQuiff = new THREE.Mesh(g.hairQuiff, hairMat);
    hairQuiff.position.set(0, 0.132, 0.102);
    hairQuiff.rotation.set(-0.24, 0, -0.08);
    hairGroup.add(hairTop, hairQuiff);
    if (detailed) {
      const backCap = new THREE.Mesh(g.hairBackCap, hairMat);
      backCap.scale.set(0.96, 0.98, 0.98);
      backCap.rotation.x = -Math.PI * 0.38;
      backCap.position.set(0, -0.018, -0.018);
      hairGroup.add(backCap);
      for (const sx of [-0.155, 0.155]) {
        const side = new THREE.Mesh(g.hairSideLock, hairMat);
        side.scale.set(0.82, 0.72, 1.0);
        side.position.set(sx, 0.008, 0.016);
        hairGroup.add(side);
      }
    }
  }
  hairGroup.visible = hatStyle === 'none' || hatStyle === 'bandana';
  headGroup.add(hairGroup);

  // Cleanly Fitted Headgear (Cap, Backwards Cap, Beanie, Fedora, Bandana, Bucket Hat)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.19, 0);
  if (hatStyle === 'beanie') {
    const dome = new THREE.Mesh(g.beanieDome, capMat);
    dome.scale.set(0.96, 0.98, 0.98);
    const cuff = new THREE.Mesh(g.beanieCuff, makeMat(0x18181b, tier, 0.88, 0.04));
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.set(0.96, 0.98, 1.0);
    cuff.position.set(0, -0.018, 0);
    const pom = new THREE.Mesh(g.beaniePom, capMat);
    pom.position.set(0, 0.222, -0.018);
    capGroup.add(dome, cuff, pom);
  } else if (hatStyle === 'fedora') {
    const brim = new THREE.Mesh(g.fedoraBrim, capMat);
    brim.position.set(0, -0.008, 0);
    const crown = new THREE.Mesh(g.fedoraCrown, capMat);
    crown.position.set(0, 0.078, 0);
    const band = new THREE.Mesh(g.fedoraBand, beltMat);
    band.position.set(0, 0.024, 0);
    capGroup.add(brim, crown, band);
  } else if (hatStyle === 'bandana') {
    const band = new THREE.Mesh(g.bandanaBand, capMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.0, 0);
    const knot = new THREE.Mesh(g.bandanaKnot, capMat);
    knot.position.set(0, -0.01, -0.215);
    capGroup.add(band, knot);
  } else if (hatStyle === 'bucket') {
    const crown = new THREE.Mesh(g.bucketCrown, capMat);
    crown.position.set(0, 0.068, 0);
    const brim = new THREE.Mesh(g.bucketBrim, makeMat(options.capColor, tier));
    (brim.material as THREE.MeshLambertMaterial).side = THREE.DoubleSide;
    brim.position.set(0, -0.005, 0);
    capGroup.add(crown, brim);
  } else {
    const crown = new THREE.Mesh(g.capCrown, capMat);
    crown.scale.set(0.96, 0.98, 0.98);
    const visor = new THREE.Mesh(
      g.capVisor,
      makeMat(0x18181b, tier, 0.58, 0.12),
    );
    if (hatStyle === 'cap_back') {
      visor.position.set(0, 0.006, -0.118);
      visor.rotation.set(-0.08, Math.PI, 0);
    } else {
      visor.position.set(0, 0.006, 0.118);
      visor.rotation.x = 0.08;
    }
    capGroup.add(crown, visor);
    if (detailed) {
      const btn = new THREE.Mesh(g.capButton, makeMat(0x18181b, tier, 0.55, 0.1));
      btn.position.set(0, 0.212, 0);
      capGroup.add(btn);
    }
  }
  capGroup.visible = hatStyle !== 'none';
  headGroup.add(capGroup);

  // Over-ear DJ headphones resting on the head
  if (propItem === 'headphones') {
    const hpMat = makeMat(0x18181b, tier);
    const hpAccent = makeMat(0xfacc15, tier);
    const band = new THREE.Mesh(g.hpBand, hpMat);
    band.position.set(0, 0.175, 0);
    const cupL = new THREE.Mesh(g.hpCup, hpAccent);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.205, 0.145, 0);
    const cupR = new THREE.Mesh(g.hpCup, hpAccent);
    cupR.rotation.z = Math.PI / 2;
    cupR.position.set(0.205, 0.145, 0);
    headGroup.add(band, cupL, cupR);
  }

  if (options.isCop) {
    const badge = new THREE.Mesh(
      g.badge,
      makeMat(0xfacc15, tier, 0.22, 0.88),
    );
    badge.rotation.x = Math.PI / 2 - 0.1;
    badge.position.set(-0.135, 1.33, 0.19);
    bodyScaleGroup.add(badge);
  }

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    torsoMat,
    shirtMat,
    pantsMat,
    capMat,
    capGroup,
    hairGroup,
    headGroup,
    phoneMesh,
    jerseyBand,
    pistolMesh,
  };
}

export function applyOutfitToRig(rig: CharacterRig, outfit: OutfitItem): void {
  rig.torsoMat.color.setHex(outfit.jacketColor);
  rig.shirtMat.color.setHex(outfit.shirtColor);
  rig.pantsMat.color.setHex(outfit.pantsColor);
  rig.capMat.color.setHex(outfit.capColor);
  rig.capGroup.visible = outfit.hasCap;
  rig.hairGroup.visible = !outfit.hasCap;
  rig.jerseyBand.visible = Boolean(outfit.jerseyStripe);
}

// ==================== SHARED SCULPTED VEHICLE GEOMETRIES ====================
function createSculptedCarBody(
  kind: VehicleKind,
  bodyW: number,
  bodyLen: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const halfL = bodyLen / 2;

  if (kind === 'bus') {
    shape.moveTo(-halfL, 0.36);
    shape.lineTo(halfL - 0.15, 0.36);
    shape.quadraticCurveTo(halfL, 0.36, halfL, 0.55);
    shape.lineTo(halfL - 0.12, 2.35);
    shape.quadraticCurveTo(halfL - 0.15, 2.68, halfL - 0.4, 2.68);
    shape.lineTo(-halfL + 0.25, 2.68);
    shape.quadraticCurveTo(-halfL, 2.68, -halfL, 2.42);
    shape.closePath();
  } else if (kind === 'firetruck') {
    shape.moveTo(-halfL, 0.42);
    shape.lineTo(halfL, 0.42);
    shape.lineTo(halfL, 1.96);
    shape.lineTo(halfL - 0.4, 2.48);
    shape.lineTo(halfL - 1.9, 2.48);
    shape.lineTo(halfL - 2.05, 1.98);
    shape.lineTo(-halfL + 0.1, 1.98);
    shape.lineTo(-halfL, 1.82);
    shape.closePath();
  } else if (kind === 'van') {
    shape.moveTo(-halfL, 0.36);
    shape.lineTo(halfL, 0.36);
    shape.lineTo(halfL, 0.96);
    shape.lineTo(halfL - 0.45, 1.1);
    shape.lineTo(halfL - 0.85, 2.06);
    shape.lineTo(-halfL + 0.1, 2.06);
    shape.lineTo(-halfL, 1.92);
    shape.closePath();
  } else if (kind === 'suv') {
    // Boxy luxury Range Rover / Explorer-inspired upright SUV
    shape.moveTo(-halfL, 0.38);
    shape.lineTo(halfL, 0.38);
    shape.lineTo(halfL, 1.06);
    shape.lineTo(halfL - 0.14, 1.14);
    shape.lineTo(halfL - 1.05, 1.18);
    shape.lineTo(halfL - 1.48, 1.9);
    shape.lineTo(-halfL + 0.18, 1.9);
    shape.quadraticCurveTo(-halfL + 0.04, 1.88, -halfL, 1.66);
    shape.lineTo(-halfL, 1.06);
    shape.closePath();
  } else if (kind === 'hatch') {
    // Compact sporty Clio-inspired hatchback: short nose, rounded tall rear hatch
    shape.moveTo(-halfL, 0.34);
    shape.lineTo(halfL, 0.34);
    shape.lineTo(halfL, 0.78);
    shape.quadraticCurveTo(halfL - 0.1, 0.96, halfL - 0.82, 1.0);
    shape.lineTo(halfL - 1.38, 1.56);
    shape.lineTo(-halfL + 0.56, 1.56);
    shape.quadraticCurveTo(-halfL + 0.14, 1.52, -halfL + 0.05, 1.02);
    shape.lineTo(-halfL, 0.84);
    shape.closePath();
  } else if (kind === 'sedan') {
    // Modern compact Onix-inspired sedan: sloped nose, swept roofline, crisp short trunk
    shape.moveTo(-halfL, 0.34);
    shape.lineTo(halfL, 0.34);
    shape.lineTo(halfL, 0.8);
    shape.quadraticCurveTo(halfL - 0.08, 0.96, halfL - 0.96, 1.02);
    shape.lineTo(halfL - 1.56, 1.56);
    shape.lineTo(-halfL + 1.04, 1.56);
    shape.lineTo(-halfL + 0.42, 1.04);
    shape.lineTo(-halfL, 0.94);
    shape.closePath();
  } else if (kind === 'muscle') {
    // Mustang-inspired fastback: long aggressive hood, shark nose, continuous sloping tail
    shape.moveTo(-halfL, 0.32);
    shape.lineTo(halfL - 0.04, 0.32);
    shape.lineTo(halfL + 0.05, 0.78);
    shape.lineTo(halfL - 0.16, 0.94);
    shape.lineTo(halfL - 1.62, 1.04);
    shape.lineTo(halfL - 2.22, 1.46);
    shape.lineTo(-halfL + 1.42, 1.46);
    shape.lineTo(-halfL + 0.28, 1.04);
    shape.lineTo(-halfL, 0.98);
    shape.closePath();
  } else if (kind === 'convertible') {
    // Open-top Mustang-inspired spider: long hood, low beltline, sleek decklid
    shape.moveTo(-halfL, 0.32);
    shape.lineTo(halfL - 0.04, 0.32);
    shape.lineTo(halfL + 0.04, 0.78);
    shape.lineTo(halfL - 0.14, 0.92);
    shape.lineTo(halfL - 1.52, 1.02);
    shape.lineTo(-halfL + 0.16, 1.02);
    shape.lineTo(-halfL, 0.92);
    shape.closePath();
  } else if (kind === 'sports') {
    // Ultra-low wedge supercar: sculpted low nose, cab-forward dome, wide engine deck
    shape.moveTo(-halfL, 0.3);
    shape.lineTo(halfL, 0.3);
    shape.lineTo(halfL, 0.62);
    shape.quadraticCurveTo(halfL - 0.3, 0.8, halfL - 1.32, 0.88);
    shape.quadraticCurveTo(halfL - 1.78, 1.28, halfL - 2.25, 1.28);
    shape.lineTo(-halfL + 1.05, 1.28);
    shape.lineTo(-halfL + 0.18, 0.96);
    shape.lineTo(-halfL, 0.78);
    shape.closePath();
  } else {
    // Classic squared American three-box sedan (Crown Vic Taxi & NYPD Interceptor)
    shape.moveTo(-halfL, 0.34);
    shape.lineTo(halfL, 0.34);
    shape.lineTo(halfL, 0.92);
    shape.lineTo(halfL - 1.24, 1.04);
    shape.lineTo(halfL - 1.66, 1.62);
    shape.lineTo(-halfL + 1.08, 1.62);
    shape.lineTo(-halfL + 0.84, 1.06);
    shape.lineTo(-halfL, 1.0);
    shape.closePath();
  }

  const extrudeW = bodyW - 0.18;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeW,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -extrudeW / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const bodyGeoCache = new Map<string, THREE.BufferGeometry>();
function getCachedCarBodyGeo(
  kind: VehicleKind,
  bodyW: number,
  bodyLen: number,
): THREE.BufferGeometry {
  const key = `${kind}-${bodyW}-${bodyLen}`;
  let geo = bodyGeoCache.get(key);
  if (!geo) {
    geo = createSculptedCarBody(kind, bodyW, bodyLen);
    bodyGeoCache.set(key, geo);
  }
  return geo;
}

const wheelGeoCache = new Map<
  number,
  {
    tire: THREE.CylinderGeometry;
    rim: THREE.CylinderGeometry;
    hub: THREE.CylinderGeometry;
    spoke: THREE.BoxGeometry;
  }
>();
function getCachedWheelGeos(wheelR: number) {
  let entry = wheelGeoCache.get(wheelR);
  if (!entry) {
    const tire = new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 18);
    tire.rotateZ(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(wheelR * 0.6, wheelR * 0.6, 0.292, 16);
    rim.rotateZ(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(wheelR * 0.22, wheelR * 0.22, 0.312, 12);
    hub.rotateZ(Math.PI / 2);
    const spoke = new THREE.BoxGeometry(0.304, wheelR * 1.12, wheelR * 0.16);
    entry = { tire, rim, hub, spoke };
    wheelGeoCache.set(wheelR, entry);
  }
  return entry;
}

const bumperGeoCache = new Map<number, THREE.CapsuleGeometry>();
function getCachedBumperGeo(bodyW: number): THREE.CapsuleGeometry {
  let g = bumperGeoCache.get(bodyW);
  if (!g) {
    g = new THREE.CapsuleGeometry(0.11, bodyW - 0.1, 4, 10);
    g.rotateZ(Math.PI / 2);
    bumperGeoCache.set(bodyW, g);
  }
  return g;
}

const sharedLightGeo = new THREE.BoxGeometry(0.38, 0.145, 0.08);
const sharedSlimLightGeo = new THREE.BoxGeometry(0.46, 0.095, 0.08);
const sharedLightBezelGeo = new THREE.BoxGeometry(0.43, 0.19, 0.065);
const sharedSlimLightBezelGeo = new THREE.BoxGeometry(0.51, 0.14, 0.065);
const sharedTripleBarGeo = new THREE.BoxGeometry(0.08, 0.24, 0.08);
const sharedExhaustGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.22, 10);
sharedExhaustGeo.rotateX(Math.PI / 2);
const sharedArchGeo = new THREE.BoxGeometry(0.12, 0.26, 0.96);
const sharedMirrorGeo = new THREE.CapsuleGeometry(0.062, 0.1, 4, 8);
sharedMirrorGeo.rotateZ(Math.PI / 2);
const sharedShadowPlane = new THREE.PlaneGeometry(1, 1);
const sharedBikeForkGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8);
const sharedBikeExhaustGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.92, 10);
sharedBikeExhaustGeo.rotateX(Math.PI / 2);
const sharedBikeBarGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8);
sharedBikeBarGeo.rotateZ(Math.PI / 2);
const sharedBikeHelmetGeo = new THREE.SphereGeometry(0.165, 12, 10);
const sharedBikeVisorGeo = new THREE.BoxGeometry(0.22, 0.085, 0.12);
const sharedBikeArmGeo = new THREE.CapsuleGeometry(0.056, 0.4, 4, 8);
const sharedBikeThighGeo = new THREE.CapsuleGeometry(0.072, 0.24, 4, 8);
const sharedBikeShinGeo = new THREE.CapsuleGeometry(0.058, 0.27, 4, 8);
const sharedBikeBootGeo = new THREE.CapsuleGeometry(0.056, 0.12, 3, 7);
sharedBikeBootGeo.rotateX(Math.PI / 2);
const sharedBikeTorsoGeo = new THREE.CapsuleGeometry(0.17, 0.3, 5, 10);
sharedBikeTorsoGeo.scale(1.18, 1.0, 0.72);

// Cached procedural automotive glass reflection sheen texture (sky gradient + soft diagonal glare)
let cachedCarGlassTex: THREE.CanvasTexture | null = null;
function getCarGlassTexture(): THREE.CanvasTexture {
  if (cachedCarGlassTex) return cachedCarGlassTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 128);
    base.addColorStop(0.0, '#8cc8f2');
    base.addColorStop(0.32, '#3d6385');
    base.addColorStop(0.68, '#1a2f44');
    base.addColorStop(1.0, '#0f1c2b');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle diagonal glass highlight streak
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-0.48);
    const sheen = ctx.createLinearGradient(-56, 0, 20, 0);
    sheen.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(0.45, 'rgba(224,242,254,0.34)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.48)');
    sheen.addColorStop(0.66, 'rgba(224,242,254,0.16)');
    sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-64, -100, 128, 200);
    ctx.restore();
  }
  cachedCarGlassTex = new THREE.CanvasTexture(c);
  return cachedCarGlassTex;
}

// Cached crisp NY-style golden license plate texture
let cachedPlateTex: THREE.CanvasTexture | null = null;
function getLicensePlateTexture(): THREE.CanvasTexture {
  if (cachedPlateTex) return cachedPlateTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 58);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEW YORK', 64, 16);
    ctx.font = '900 22px monospace';
    ctx.fillText('NYK·408', 64, 41);
  }
  cachedPlateTex = new THREE.CanvasTexture(c);
  return cachedPlateTex;
}

let cachedGlassMat: THREE.MeshPhongMaterial | null = null;
let cachedClearGlassMat: THREE.MeshPhongMaterial | null = null;
let cachedChromeMat: THREE.MeshPhongMaterial | null = null;
let cachedPlateMat: THREE.MeshBasicMaterial | null = null;
let cachedAmberMat: THREE.MeshBasicMaterial | null = null;
let cachedSimpleGlassMat: THREE.MeshLambertMaterial | null = null;
const sharedPlateGeo = new THREE.PlaneGeometry(0.46, 0.21);
const sharedHandleGeo = new THREE.BoxGeometry(0.045, 0.045, 0.2);
const sharedWiperGeo = new THREE.BoxGeometry(0.44, 0.025, 0.03);
const sharedBrakeDiscGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12);
sharedBrakeDiscGeo.rotateZ(Math.PI / 2);

function getSharedCarMaterials() {
  if (!cachedGlassMat) {
    const tex = getCarGlassTexture();
    cachedGlassMat = new THREE.MeshPhongMaterial({
      map: tex,
      color: 0xc2d8ee,
      emissive: 0x0e1d2e,
      specular: 0xf0f9ff,
      shininess: 165,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
  }
  if (!cachedClearGlassMat) {
    const tex = getCarGlassTexture();
    cachedClearGlassMat = new THREE.MeshPhongMaterial({
      map: tex,
      color: 0xbae6fd,
      emissive: 0x0a1622,
      specular: 0xffffff,
      shininess: 190,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }
  if (!cachedChromeMat) {
    cachedChromeMat = new THREE.MeshPhongMaterial({
      color: 0xe2e8f0,
      specular: 0xffffff,
      shininess: 160,
    });
  }
  if (!cachedPlateMat) {
    cachedPlateMat = new THREE.MeshBasicMaterial({ map: getLicensePlateTexture() });
  }
  if (!cachedAmberMat) {
    cachedAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  }
  if (!cachedSimpleGlassMat) {
    cachedSimpleGlassMat = new THREE.MeshLambertMaterial({
      color: 0x334155,
      emissive: 0x0f172a,
      side: THREE.DoubleSide,
    });
  }
  return {
    glassMat: cachedGlassMat,
    clearGlassMat: cachedClearGlassMat,
    simpleGlassMat: cachedSimpleGlassMat,
    chromeMat: cachedChromeMat,
    plateMat: cachedPlateMat,
    amberMat: cachedAmberMat,
  };
}

/** Places a flush sloped front/rear glass window + dark rubber molding along segment (z1,y1)->(z2,y2). */
function addSlopedWindow(
  parent: THREE.Group,
  z1: number,
  y1: number,
  z2: number,
  y2: number,
  width: number,
  glassMat: THREE.Material,
  frameMat: THREE.Material,
  isFront: boolean,
  addWipers = false,
  simple = false,
) {
  const dz = z2 - z1;
  const dy = y2 - y1;
  const len = Math.hypot(dz, dy);
  if (len < 0.08) return;
  const mz = (z1 + z2) * 0.5;
  const my = (y1 + y2) * 0.5;
  // Outward normal pointing forward (+Z) for front windshield, backward (-Z) for rear window
  let nz = isFront ? dy : -dy;
  let ny = isFront ? -dz : dz;
  const nl = Math.hypot(nz, ny) || 1;
  nz /= nl;
  ny /= nl;
  if (ny < 0) {
    nz = -nz;
    ny = -ny;
  }
  // Ensure front normal points toward +Z and rear toward -Z
  if (isFront && nz < 0) {
    nz = -nz;
    ny = -ny;
  }
  if (!isFront && nz > 0) {
    nz = -nz;
    ny = -ny;
  }

  const g = new THREE.Group();
  g.position.set(0, my + ny * 0.072, mz + nz * 0.072);
  // Local +Y aligns with segment (dz, dy), local +Z aligns with outward normal
  const segDir = new THREE.Vector3(0, dy / len, dz / len).normalize();
  const nrmDir = new THREE.Vector3(0, ny, nz).normalize();
  const rightDir = new THREE.Vector3().crossVectors(segDir, nrmDir).normalize();
  const basis = new THREE.Matrix4().makeBasis(rightDir, segDir, nrmDir);
  g.quaternion.setFromRotationMatrix(basis);

  if (!simple) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, len * 0.94, 0.032),
      frameMat,
    );
    g.add(frame);
  }
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.04, len * 0.86),
    glassMat,
  );
  pane.position.z = simple ? 0.012 : 0.022;
  g.add(pane);

  if (addWipers && !simple) {
    for (const wx of [-width * 0.22, width * 0.18]) {
      const wiper = new THREE.Mesh(sharedWiperGeo, frameMat);
      wiper.position.set(wx, -len * 0.36, 0.034);
      wiper.rotation.z = -0.14;
      g.add(wiper);
    }
  }
  parent.add(g);
}

/** Places matching left & right flush polygonal side glass windows + B-pillar + dark seal + chrome sill trim. */
function addSideWindows(
  parent: THREE.Group,
  halfW: number,
  pts: readonly (readonly [number, number])[],
  glassMat: THREE.Material,
  frameMat: THREE.Material,
  chromeMat: THREE.Material,
  pillarZ: number | null,
  pillarZ2: number | null = null,
  simple = false,
) {
  if (pts.length < 3) return;
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const paneGeo = new THREE.ShapeGeometry(shape);
  // Normalize UVs smoothly so sky-reflection gradient spans vertically across every side window
  const pos = paneGeo.attributes.position;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    if (vx < minX) minX = vx;
    if (vx > maxX) maxX = vx;
    if (vy < minY) minY = vy;
    if (vy > maxY) maxY = vy;
  }
  if (!simple) {
    const uvArr = new Float32Array(pos.count * 2);
    const spanX = Math.max(0.01, maxX - minX);
    const spanY = Math.max(0.01, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      uvArr[i * 2] = (pos.getX(i) - minX) / spanX;
      uvArr[i * 2 + 1] = (pos.getY(i) - minY) / spanY;
    }
    paneGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  }

  // Rotate so 2D +X maps to car +Z (same convention as ExtrudeGeometry body!)
  paneGeo.rotateY(-Math.PI / 2);

  // Dark rubber gasket backing slightly wider around sill
  const minZ = minX;
  const maxZ = maxX;
  const sillLen = Math.max(0.2, maxZ - minZ);
  const sillMidZ = (minZ + maxZ) * 0.5;
  const winH = maxY - minY;
  const sillY = minY;

  const midZ = (minZ + maxZ) * 0.5;
  const midY = (minY + maxY) * 0.5;
  const frameGeo = simple ? null : paneGeo.clone();
  if (frameGeo) {
    frameGeo.translate(0, -midY, -midZ);
    frameGeo.scale(1, 1.06, 1.025);
    frameGeo.translate(0, midY, midZ);
  }

  for (const side of [-1, 1]) {
    const sx = side * (halfW + 0.016);
    if (frameGeo) {
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.x = sx;
      parent.add(frameMesh);
    }

    const glassMesh = new THREE.Mesh(paneGeo, glassMat);
    glassMesh.position.x = sx + side * 0.008;
    parent.add(glassMesh);

    if (!simple) {
      // Chrome bottom window beltline trim strip
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.036, sillLen + 0.04),
        chromeMat,
      );
      sill.position.set(sx + side * 0.009, sillY, sillMidZ);
      parent.add(sill);

      // Vertical B/C window pillars dividing front & rear doors cleanly
      if (pillarZ !== null) {
        const p1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, winH + 0.03, 0.11),
          frameMat,
        );
        p1.position.set(sx + side * 0.01, minY + winH * 0.5, pillarZ);
        parent.add(p1);
      }
      if (pillarZ2 !== null) {
        const p2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, winH + 0.03, 0.11),
          frameMat,
        );
        p2.position.set(sx + side * 0.01, minY + winH * 0.5, pillarZ2);
        parent.add(p2);
      }
    }
  }
}

export function createVehicleModel(
  kind: VehicleKind,
  primaryColor: number,
  shadowTex: THREE.Texture,
  tier: GraphicsTier,
  isPlayerOrHero = false,
  glowTex?: THREE.Texture,
  simpleLod = false,
): VehicleRig {
  const root = new THREE.Group();
  const paintMeshes: THREE.Mesh[] = [];
  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  if (kind === 'motorcycle' || kind === 'scooter') {
    const isScooter = kind === 'scooter';
    const leanGroup = new THREE.Group();
    leanGroup.scale.setScalar(isScooter ? 0.85 : 0.89);
    root.add(leanGroup);

    const shadow = new THREE.Mesh(
      sharedShadowPlane,
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.scale.set(1.28, 2.75, 1);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.035;
    root.add(shadow);

    const bikePaintMat = makeMat(primaryColor, tier);
    const frameMat = makeMat(0x18181b, tier, 0.6, 0.4);
    const chromeMat = makeMat(0xcbd5e1, tier, 0.18, 0.92);
    const seatMat = makeMat(0x1e293b, tier, 0.85, 0.05);
    const tireMat = makeMat(0x111827, tier, 0.88, 0.08);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const wheelR = isScooter ? 0.28 : 0.34;
    const tireW = isScooter ? 0.16 : 0.19;
    const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, tireW, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, tireW + 0.02, 12);
    rimGeo.rotateZ(Math.PI / 2);

    const zFront = isScooter ? 0.72 : 0.86;
    const zRear = isScooter ? -0.68 : -0.82;

    // Rear wheel
    const rearTire = new THREE.Mesh(tireGeo, tireMat);
    rearTire.add(new THREE.Mesh(rimGeo, chromeMat));
    rearTire.position.set(0, wheelR, zRear);
    leanGroup.add(rearTire);
    wheels.push(rearTire);

    // Chassis / Engine block / Step-through
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, isScooter ? 0.26 : 0.36, 1.15),
      frameMat,
    );
    chassis.position.set(0, wheelR + 0.16, 0);
    leanGroup.add(chassis);

    // Chrome exhaust pipe
    const exhaust = new THREE.Mesh(sharedBikeExhaustGeo, chromeMat);
    exhaust.position.set(0.22, wheelR + 0.05, -0.45);
    leanGroup.add(exhaust);

    // Seat
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, isScooter ? 0.68 : 0.58),
      seatMat,
    );
    seat.position.set(0, isScooter ? 0.76 : 0.84, -0.25);
    leanGroup.add(seat);

    if (isScooter) {
      // Rear painted body shell
      const rearBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.36, 0.78),
        bikePaintMat,
      );
      rearBody.position.set(0, 0.58, -0.35);
      leanGroup.add(rearBody);
      paintMeshes.push(rearBody);
    } else {
      // Sportbike fuel tank + rear tail fairing
      const tank = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.32, 0.62),
        bikePaintMat,
      );
      tank.position.set(0, 0.94, 0.24);
      tank.rotation.x = -0.14;
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.22, 0.62),
        bikePaintMat,
      );
      tail.position.set(0, 0.88, -0.68);
      tail.rotation.x = 0.22;
      leanGroup.add(tank, tail);
      paintMeshes.push(tank, tail);
    }

    // Taillight
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), tlMat);
    tl.position.set(0, isScooter ? 0.72 : 0.94, zRear - 0.12);
    leanGroup.add(tl);

    // Front steering assembly (forks, wheel, handlebars, cowl, headlight)
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0, wheelR, zFront);

    const frontTire = new THREE.Mesh(tireGeo, tireMat);
    frontTire.add(new THREE.Mesh(rimGeo, chromeMat));
    steerPivot.add(frontTire);
    wheels.push(frontTire);

    for (const fx of [-0.11, 0.11]) {
      const fork = new THREE.Mesh(sharedBikeForkGeo, chromeMat);
      fork.position.set(fx, 0.34, -0.06);
      fork.rotation.x = -0.24;
      steerPivot.add(fork);
    }

    const frontCowl = new THREE.Mesh(
      new THREE.BoxGeometry(isScooter ? 0.42 : 0.36, isScooter ? 0.56 : 0.34, 0.34),
      bikePaintMat,
    );
    frontCowl.position.set(0, isScooter ? 0.46 : 0.6, -0.04);
    steerPivot.add(frontCowl);
    paintMeshes.push(frontCowl);

    const handlebar = new THREE.Mesh(sharedBikeBarGeo, chromeMat);
    handlebar.position.set(0, 0.76, -0.14);
    steerPivot.add(handlebar);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.08), hlMat);
    hl.position.set(0, isScooter ? 0.62 : 0.64, 0.13);
    steerPivot.add(hl);

    leanGroup.add(steerPivot);
    frontSteerPivots.push(steerPivot);

    // Seated NPC Rider with Helmet & Visor (visible when driven in traffic!)
    const riderGroup = new THREE.Group();
    const jacketColors = [0x1e293b, 0x7c2d12, 0x0f766e, 0x312e81, 0x991b1b];
    const jacketColor = jacketColors[Math.abs(primaryColor) % jacketColors.length];
    const rJacketMat = makeMat(jacketColor, tier, 0.72, 0.12);
    const rPantsMat = makeMat(0x1e293b, tier, 0.85, 0.05);
    const rHelmetMat = makeMat(isScooter ? 0xf8fafc : primaryColor, tier, 0.2, 0.45);
    const rVisorMat = makeMat(0x090d16, tier, 0.1, 0.85);
    const rBootMat = makeMat(0x0f172a, tier, 0.8, 0.1);

    const riderHipY = isScooter ? 0.76 : 0.81;
    riderGroup.position.set(0, riderHipY, isScooter ? -0.22 : -0.24);
    riderGroup.scale.setScalar(isScooter ? 0.86 : 0.88);

    // Upper body leaning forward toward handlebars
    const torsoPivot = new THREE.Group();
    torsoPivot.rotation.x = isScooter ? 0.16 : 0.36;
    const torso = new THREE.Mesh(sharedBikeTorsoGeo, rJacketMat);
    torso.position.set(0, 0.28, 0);
    torsoPivot.add(torso);

    const helmet = new THREE.Mesh(sharedBikeHelmetGeo, rHelmetMat);
    helmet.position.set(0, 0.72, 0.04);
    const visor = new THREE.Mesh(sharedBikeVisorGeo, rVisorMat);
    visor.position.set(0, 0.71, 0.16);
    torsoPivot.add(helmet, visor);

    for (const sx of [-0.25, 0.25]) {
      const arm = new THREE.Mesh(sharedBikeArmGeo, rJacketMat);
      arm.position.set(sx, 0.38, 0.25);
      arm.rotation.x = -1.12;
      arm.rotation.z = sx > 0 ? 0.12 : -0.12;
      torsoPivot.add(arm);
    }
    riderGroup.add(torsoPivot);

    // Bent legs straddling the bike frame
    for (const sx of [-0.2, 0.2]) {
      const thigh = new THREE.Mesh(sharedBikeThighGeo, rPantsMat);
      thigh.position.set(sx, -0.06, 0.14);
      thigh.rotation.x = -1.05;
      const shin = new THREE.Mesh(sharedBikeShinGeo, rPantsMat);
      shin.position.set(sx, -0.3, 0.24);
      shin.rotation.x = 0.25;
      const boot = new THREE.Mesh(sharedBikeBootGeo, rBootMat);
      boot.position.set(sx, -0.49, 0.26);
      riderGroup.add(thigh, shin, boot);
    }

    riderGroup.visible = false;
    leanGroup.add(riderGroup);

    if (glowTex && isPlayerOrHero && tier !== 'low') {
      const hlGlowMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const hlGlow = new THREE.Sprite(hlGlowMat);
      hlGlow.position.set(0, 0.86, isScooter ? 0.92 : 1.05);
      hlGlow.scale.set(1.35, 1.35, 1);
      leanGroup.add(hlGlow);
    }

    return {
      root,
      wheels,
      frontSteerPivots,
      paintMeshes,
      isTwoWheeler: true,
      leanGroup,
      riderGroup,
    };
  }

  const isBus = kind === 'bus';
  const isFire = kind === 'firetruck';
  const isVan = kind === 'van';
  const isSuv = kind === 'suv';
  const isSports = kind === 'sports';
  const isMuscle = kind === 'muscle';
  const isConvertible = kind === 'convertible';
  const isHatch = kind === 'hatch';
  const isSedan = kind === 'sedan';
  const isTaxi = kind === 'taxi';
  const isPolice = kind === 'police';
  const bodyLen = isBus
    ? 7.8
    : isFire
      ? 7.1
      : isVan
        ? 5.1
        : isSuv
          ? 4.95
          : isTaxi || isPolice
            ? 4.85
            : isMuscle
              ? 4.82
              : isConvertible
                ? 4.76
                : isSports
                  ? 4.68
                  : isHatch
                    ? 4.05
                    : 4.55;
  const bodyW =
    isBus || isFire
      ? 2.38
      : isSuv
        ? 2.16
        : isVan
          ? 2.14
          : isSports
            ? 2.12
            : isMuscle
              ? 2.08
              : isConvertible
                ? 2.06
                : isTaxi || isPolice
                  ? 2.04
                  : isHatch
                    ? 1.92
                    : 1.98;

  // Contact shadow
  const shadow = new THREE.Mesh(
    sharedShadowPlane,
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.scale.set(bodyW + 1.15, bodyLen + 1.15, 1);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  root.add(shadow);

  const paintColor =
    kind === 'taxi' || kind === 'bus'
      ? 0xfacc15
      : kind === 'police'
        ? 0xf8fafc
        : kind === 'firetruck'
          ? 0xdc2626
          : primaryColor;

  const useSimple = simpleLod && !isPlayerOrHero;
  const sharedMats = getSharedCarMaterials();
  // Lightweight flat Lambert paint & simple glass for budget 2-door traffic cars; glossy clearcoat otherwise
  const bodyMat = useSimple
    ? new THREE.MeshLambertMaterial({ color: paintColor })
    : new THREE.MeshPhongMaterial({
        color: paintColor,
        specular: 0x64748b,
        shininess: 98,
      });
  const darkTrimMat = makeMat(0x111827, tier, 0.72, 0.18);
  const glassMat = useSimple ? sharedMats.simpleGlassMat : sharedMats.glassMat;
  const clearGlassMat = useSimple ? sharedMats.simpleGlassMat : sharedMats.clearGlassMat;
  const bumperMat = useSimple
    ? new THREE.MeshLambertMaterial({ color: 0x64748b })
    : new THREE.MeshPhongMaterial({
        color: 0x94a3b8,
        specular: 0xe2e8f0,
        shininess: 120,
      });
  const chromeMat = sharedMats.chromeMat;
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const halfL = bodyLen / 2;
  const halfW = bodyW / 2;

  // 1. Sculpted beveled chassis
  const bodyGeo = getCachedCarBodyGeo(kind, bodyW, bodyLen);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = false;
  root.add(bodyMesh);
  paintMeshes.push(bodyMesh);

  // Subtle dark lower rocker skirts grounding the car visually onto the road
  const skirtLen = bodyLen * 0.56;
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.085, skirtLen),
      darkTrimMat,
    );
    skirt.position.set(side * (halfW - 0.02), 0.34, 0);
    root.add(skirt);
  }

  // 2. Real Glossy Tinted Glass Windshields, Rear Glass & Shaped Side Windows
  if (isConvertible) {
    // Open-top spider: raked clear glass windshield in silver A-pillar frame + full interior cockpit!
    addSlopedWindow(
      root,
      0.72,
      1.03,
      0.34,
      1.46,
      bodyW * 0.84,
      clearGlassMat,
      chromeMat,
      true,
      true,
    );
    // Interior tub, dashboard, steering wheel, center console, leather seats & roll hoops
    const tub = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.78, 0.14, 1.85),
      darkTrimMat,
    );
    tub.position.set(0, 1.0, -0.32);
    root.add(tub);

    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.78, 0.22, 0.42),
      darkTrimMat,
    );
    dash.position.set(0, 1.08, 0.56);
    root.add(dash);

    const wheelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 6, 14),
      darkTrimMat,
    );
    wheelRing.position.set(-0.42, 1.18, 0.34);
    wheelRing.rotation.x = -0.38;
    root.add(wheelRing);

    const seatMat = makeMat(0x7c2d12, tier, 0.8, 0);
    for (const sx of [-0.42, 0.42]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.48), seatMat);
      seat.position.set(sx, 1.06, -0.4);
      root.add(seat);
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.16), seatMat);
      headrest.position.set(sx, 1.32, -0.52);
      root.add(headrest);
      const hoop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), chromeMat);
      hoop.position.set(sx, 1.24, -0.76);
      root.add(hoop);
    }
  } else if (isBus) {
    addSlopedWindow(root, halfL - 0.02, 1.3, halfL - 0.12, 2.38, bodyW * 0.9, glassMat, darkTrimMat, true, true);
    addSlopedWindow(root, -halfL + 0.02, 1.55, -halfL + 0.02, 2.38, bodyW * 0.84, glassMat, darkTrimMat, false, false);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.35, 1.48],
        [halfL - 0.25, 1.48],
        [halfL - 0.25, 2.36],
        [-halfL + 0.35, 2.36],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      -1.3,
      1.3,
    );
    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.24, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    destSign.position.set(0, 2.52, halfL + 0.02);
    root.add(destSign);
  } else if (isFire) {
    addSlopedWindow(root, halfL - 0.04, 1.56, halfL - 0.4, 2.44, bodyW * 0.88, glassMat, darkTrimMat, true, true);
    addSideWindows(
      root,
      halfW,
      [
        [halfL - 1.85, 1.6],
        [halfL - 0.28, 1.6],
        [halfL - 0.45, 2.38],
        [halfL - 1.85, 2.38],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      halfL - 1.15,
    );
    const sideCompartment = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.04, 0.78, 3.2),
      bumperMat,
    );
    sideCompartment.position.set(0, 1.12, -1.1);
    root.add(sideCompartment);

    const ladder = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.18, 4.6),
      chromeMat,
    );
    ladder.position.set(0, 2.26, -0.8);
    root.add(ladder);
  } else if (isVan) {
    addSlopedWindow(root, halfL - 0.45, 1.14, halfL - 0.85, 2.04, bodyW * 0.84, glassMat, darkTrimMat, true, true);
    addSideWindows(
      root,
      halfW,
      [
        [halfL - 1.95, 1.24],
        [halfL - 0.56, 1.24],
        [halfL - 0.92, 1.96],
        [halfL - 1.95, 1.96],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      null,
    );
  } else if (isSuv) {
    addSlopedWindow(root, halfL - 1.05, 1.22, halfL - 1.48, 1.92, bodyW * 0.84, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.04, 1.28, -halfL + 0.18, 1.9, bodyW * 0.84, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.28, 1.24],
        [halfL - 1.12, 1.24],
        [halfL - 1.5, 1.84],
        [-halfL + 0.24, 1.84],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      useSimple ? null : -0.05,
      useSimple ? null : -1.2,
      useSimple,
    );
  } else if (isHatch) {
    addSlopedWindow(root, halfL - 0.82, 1.04, halfL - 1.38, 1.58, bodyW * 0.82, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.08, 1.06, -halfL + 0.56, 1.56, bodyW * 0.8, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.28, 1.06],
        [halfL - 0.88, 1.06],
        [halfL - 1.42, 1.5],
        [-halfL + 0.58, 1.5],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      useSimple ? null : -0.25,
      null,
      useSimple,
    );
  } else if (isSedan) {
    addSlopedWindow(root, halfL - 0.96, 1.05, halfL - 1.56, 1.58, bodyW * 0.82, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.44, 1.06, -halfL + 1.04, 1.56, bodyW * 0.8, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.58, 1.08],
        [halfL - 1.04, 1.08],
        [halfL - 1.58, 1.5],
        [-halfL + 1.06, 1.5],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      useSimple ? null : -0.22,
      null,
      useSimple,
    );
  } else if (isMuscle) {
    addSlopedWindow(root, halfL - 1.62, 1.08, halfL - 2.22, 1.48, bodyW * 0.82, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.34, 1.08, -halfL + 1.42, 1.46, bodyW * 0.8, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.65, 1.08],
        [halfL - 1.68, 1.08],
        [halfL - 2.22, 1.4],
        [-halfL + 1.4, 1.4],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      useSimple ? null : -0.55,
      null,
      useSimple,
    );
  } else if (isSports) {
    addSlopedWindow(root, halfL - 1.32, 0.92, halfL - 2.22, 1.3, bodyW * 0.8, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.28, 0.98, -halfL + 1.05, 1.28, bodyW * 0.78, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.8, 0.98],
        [halfL - 1.36, 0.94],
        [halfL - 2.18, 1.23],
        [-halfL + 1.15, 1.23],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      null,
      null,
      useSimple,
    );
  } else {
    // Classic squared American three-box sedan (Crown Vic Taxi & NYPD Interceptor)
    addSlopedWindow(root, halfL - 1.24, 1.08, halfL - 1.66, 1.64, bodyW * 0.84, glassMat, darkTrimMat, true, !useSimple, useSimple);
    addSlopedWindow(root, -halfL + 0.84, 1.08, -halfL + 1.08, 1.62, bodyW * 0.82, glassMat, darkTrimMat, false, false, useSimple);
    addSideWindows(
      root,
      halfW,
      [
        [-halfL + 0.9, 1.1],
        [halfL - 1.3, 1.1],
        [halfL - 1.68, 1.56],
        [-halfL + 1.12, 1.56],
      ],
      glassMat,
      darkTrimMat,
      chromeMat,
      useSimple ? null : -0.18,
      null,
      useSimple,
    );
  }

  // Crisp door handles along both flanks (simpleLod traffic cars always use clean 2-door handles)
  if (!isBus && !isFire && !isVan) {
    const handleY = isSports ? 0.8 : isSuv ? 1.14 : 0.94;
    const handleZs =
      useSimple || isSports || isMuscle || isConvertible ? [-0.24] : [0.05, -0.92];
    for (const side of [-1, 1]) {
      for (const hz of handleZs) {
        const handle = new THREE.Mesh(sharedHandleGeo, chromeMat);
        handle.position.set(side * (halfW + 0.02), handleY, hz);
        root.add(handle);
      }
    }
  }

  // 3. Bumpers, License Plates & Painted Side Mirrors with Stalks
  const bumperGeo = getCachedBumperGeo(bodyW);
  const bumperFinish = isMuscle || isSports || isHatch || isSedan ? darkTrimMat : bumperMat;

  const frontBumper = new THREE.Mesh(bumperGeo, bumperFinish);
  frontBumper.position.set(0, 0.41, halfL + 0.06);
  root.add(frontBumper);

  const rearBumper = new THREE.Mesh(bumperGeo, bumperFinish);
  rearBumper.position.set(0, 0.41, -halfL - 0.06);
  root.add(rearBumper);

  if (!useSimple) {
    // NY front & rear license plates
    const plateFront = new THREE.Mesh(sharedPlateGeo, sharedMats.plateMat);
    plateFront.position.set(0, 0.43, halfL + 0.175);
    root.add(plateFront);
    const plateRear = new THREE.Mesh(sharedPlateGeo, sharedMats.plateMat);
    plateRear.position.set(0, 0.44, -halfL - 0.175);
    plateRear.rotation.y = Math.PI;
    root.add(plateRear);

    const mirrorY = isSports ? 0.94 : isSuv ? 1.24 : 1.05;
    const mirrorZ = isMuscle ? 0.25 : isSports ? 0.58 : 0.54;
    for (const side of [-1, 1]) {
      const stalk = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.04, 0.05),
        darkTrimMat,
      );
      stalk.position.set(side * (halfW + 0.04), mirrorY - 0.02, mirrorZ);
      const cap = new THREE.Mesh(sharedMirrorGeo, bodyMat);
      cap.position.set(side * (halfW + 0.11), mirrorY, mirrorZ);
      root.add(stalk, cap);
    }
  }

  // 4. Lights (tailored per vehicle silhouette)
  const hlY = isBus || isFire ? 0.72 : isSuv ? 0.84 : isSports ? 0.52 : 0.66;
  const tlY = isBus || isFire ? 0.76 : isSuv ? 0.96 : isSports ? 0.66 : isHatch ? 0.9 : 0.74;
  const lightGeoHL = isSports || isMuscle || isSedan || isHatch || isConvertible ? sharedSlimLightGeo : sharedLightGeo;
  const frontZ = bodyLen / 2 + 0.07;
  const rearZ = -bodyLen / 2 - 0.07;

  const bezelGeoHL = isSports || isMuscle || isSedan || isHatch || isConvertible ? sharedSlimLightBezelGeo : sharedLightBezelGeo;
  const useBezel = isPlayerOrHero || tier === 'high';
  for (const sx of [-bodyW * 0.34, bodyW * 0.34]) {
    if (useBezel) {
      const bezel = new THREE.Mesh(bezelGeoHL, darkTrimMat);
      bezel.position.set(sx, hlY, frontZ - 0.015);
      root.add(bezel);
    }
    const hl = new THREE.Mesh(lightGeoHL, headlightMat);
    hl.position.set(sx, hlY, frontZ);
    root.add(hl);
  }

  if (isMuscle || isConvertible) {
    // Iconic Mustang-inspired triple vertical bar taillights on dark rear panel
    const tailPanel = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.84, 0.3, 0.06),
      darkTrimMat,
    );
    tailPanel.position.set(0, tlY, -bodyLen / 2 - 0.04);
    root.add(tailPanel);

    for (const side of [-1, 1]) {
      for (let b = 0; b < 3; b++) {
        const bar = new THREE.Mesh(sharedTripleBarGeo, taillightMat);
        bar.position.set(side * (bodyW * 0.22 + b * 0.13), tlY, rearZ);
        root.add(bar);
      }
    }
  } else if (isSports) {
    // Full-width supercar LED rear light strip
    const tailBar = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.86, 0.08, 0.08),
      taillightMat,
    );
    tailBar.position.set(0, tlY, rearZ);
    root.add(tailBar);
  } else {
    for (const sx of [-bodyW * 0.34, bodyW * 0.34]) {
      const tl = new THREE.Mesh(
        isSedan ? sharedSlimLightGeo : sharedLightGeo,
        taillightMat,
      );
      tl.position.set(sx, tlY, rearZ);
      root.add(tl);
    }
  }

  // 5. Archetype Unique Real-World-Inspired Details
  let sirenRed: THREE.Mesh | undefined;
  let sirenBlue: THREE.Mesh | undefined;
  const stripeMat = makeMat(0xf8fafc, tier, 0.38, 0.2);

  if (isTaxi) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.2, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    sign.position.set(0, 1.76, -0.15);
    root.add(sign);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.03, 0.12, 2.35),
      darkTrimMat,
    );
    stripe.position.set(0, 0.72, 0);
    root.add(stripe);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.08), chromeMat);
    grille.position.set(0, 0.64, frontZ);
    root.add(grille);
  } else if (isHatch) {
    // Cléo RS sporty compact hatchback details: black lower grille, roof spoiler, dark pillars
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.08), darkTrimMat);
    grille.position.set(0, 0.5, frontZ);
    root.add(grille);

    const upperBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.08), chromeMat);
    upperBar.position.set(0, 0.68, frontZ);
    root.add(upperBar);

    const roofSpoiler = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.74, 0.07, 0.26),
      darkTrimMat,
    );
    roofSpoiler.position.set(0, 1.6, -bodyLen / 2 + 0.32);
    roofSpoiler.rotation.x = 0.18;
    root.add(roofSpoiler);

    const exhaust = new THREE.Mesh(sharedExhaustGeo, chromeMat);
    exhaust.position.set(0.45, 0.34, rearZ);
    root.add(exhaust);
  } else if (isSedan) {
    // Ornix LTZ modern compact sedan: wide hexagonal lower grille + chrome bar + rear diffuser
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.08), darkTrimMat);
    grille.position.set(0, 0.52, frontZ);
    root.add(grille);

    const chromeLip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.09), chromeMat);
    chromeLip.position.set(0, 0.66, frontZ);
    root.add(chromeLip);

    const rearTrim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.08), darkTrimMat);
    rearTrim.position.set(0, 0.44, rearZ);
    root.add(rearTrim);
  } else if (isMuscle) {
    // Stallion GT 5.0 (Mustang fastback-inspired): recessed grille, splitter, dual stripes, scoop, ducktail, quad exhaust
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.26, 0.09), darkTrimMat);
    grille.position.set(0, 0.62, frontZ);
    root.add(grille);

    const ponyBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), chromeMat);
    ponyBar.position.set(0, 0.62, frontZ + 0.01);
    root.add(ponyBar);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.96, 0.07, 0.22), darkTrimMat);
    splitter.position.set(0, 0.32, frontZ + 0.02);
    root.add(splitter);

    // Dual hood racing stripes
    for (const sx of [-0.19, 0.19]) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.04, 1.56),
        stripeMat,
      );
      stripe.position.set(sx, 1.02, bodyLen / 2 - 0.96);
      stripe.rotation.x = 0.06;
      root.add(stripe);
    }

    const scoop = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.72),
      darkTrimMat,
    );
    scoop.position.set(0, 1.06, 1.16);
    root.add(scoop);

    const ducktail = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.84, 0.14, 0.24),
      darkTrimMat,
    );
    ducktail.position.set(0, 1.08, -bodyLen / 2 + 0.12);
    ducktail.rotation.x = -0.35;
    root.add(ducktail);

    for (const ex of [-0.56, -0.4, 0.4, 0.56]) {
      const tip = new THREE.Mesh(sharedExhaustGeo, chromeMat);
      tip.position.set(ex, 0.33, rearZ);
      root.add(tip);
    }
  } else if (isConvertible) {
    // Stallion Spider open-top front grille, splitter & twin exhaust
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.09), darkTrimMat);
    grille.position.set(0, 0.6, frontZ);
    root.add(grille);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.94, 0.06, 0.2), darkTrimMat);
    splitter.position.set(0, 0.32, frontZ + 0.02);
    root.add(splitter);

    for (const ex of [-0.48, 0.48]) {
      const tip = new THREE.Mesh(sharedExhaustGeo, chromeMat);
      tip.position.set(ex, 0.33, rearZ);
      root.add(tip);
    }
  } else if (isSports) {
    // Veloce GT supercar: wide front intake, side vents, big GT rear wing, rear diffuser & quad exhaust
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 0.09), darkTrimMat);
    intake.position.set(0, 0.44, frontZ);
    root.add(intake);

    for (const side of [-1, 1]) {
      const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.72), darkTrimMat);
      sideVent.position.set(side * (bodyW / 2 - 0.02), 0.72, -0.45);
      root.add(sideVent);
    }

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.96, 0.07, 0.34),
      darkTrimMat,
    );
    wing.position.set(0, 1.18, -bodyLen / 2 + 0.22);
    root.add(wing);

    for (const sx of [-0.52, 0.52]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.16), darkTrimMat);
      strut.position.set(sx, 1.02, -bodyLen / 2 + 0.24);
      root.add(strut);
    }

    for (const ex of [-0.42, -0.28, 0.28, 0.42]) {
      const tip = new THREE.Mesh(sharedExhaustGeo, chromeMat);
      tip.position.set(ex, 0.34, rearZ);
      root.add(tip);
    }
  } else if (isSuv) {
    // Roverton boxy luxury SUV: chrome grille, silver roof rails, black wheel-arch cladding, tailgate lip
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.32, 0.09), chromeMat);
    grille.position.set(0, 0.84, frontZ);
    root.add(grille);

    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.12), chromeMat);
    skid.position.set(0, 0.42, frontZ);
    root.add(skid);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.55), chromeMat);
      rail.position.set(side * (bodyW * 0.36), 1.97, -0.45);
      root.add(rail);

      for (const wz of [bodyLen * 0.32, -bodyLen * 0.32]) {
        const arch = new THREE.Mesh(sharedArchGeo, darkTrimMat);
        arch.position.set(side * (bodyW / 2 - 0.04), 0.72, wz);
        root.add(arch);
      }
    }

    const tailLip = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.82, 0.08, 0.22), darkTrimMat);
    tailLip.position.set(0, 1.92, -bodyLen / 2 + 0.16);
    root.add(tailLip);
  } else if (isPolice || isFire) {
    if (isPolice) {
      const blueBody = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.02, 0.52, 1.65),
        makeMat(0x1e3a8a, tier, 0.35, 0.45),
      );
      blueBody.position.set(0, 1.24, -0.2);
      root.add(blueBody);

      // Heavy-duty NYPD front push bumper (bullbar)
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 0.14), darkTrimMat);
      pushBar.position.set(0, 0.62, frontZ + 0.12);
      root.add(pushBar);
    }

    const barY = isFire ? 2.58 : 1.74;
    const barZ = isFire ? bodyLen / 2 - 1.1 : -0.15;

    const barBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.1, 0.26),
      darkTrimMat,
    );
    barBase.position.set(0, barY, barZ);
    root.add(barBase);

    sirenRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    sirenRed.position.set(-0.32, barY + 0.04, barZ);
    root.add(sirenRed);

    sirenBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.24),
      new THREE.MeshBasicMaterial({ color: isFire ? 0xf8fafc : 0x3b82f6 }),
    );
    sirenBlue.position.set(0.32, barY + 0.04, barZ);
    root.add(sirenBlue);
  }

  // 6. Cached Smooth Tires & Multi-Spoke Alloy Rims
  const wheelR = isBus || isFire ? 0.48 : isSuv ? 0.42 : isHatch ? 0.33 : 0.36;
  const { tire: wheelGeo, rim: rimGeo, hub: hubGeo, spoke: spokeGeo } = getCachedWheelGeos(wheelR);
  const wheelMat = makeMat(0x18181b, tier, 0.9, 0.06);
  const dishMat = makeMat(0x1f2937, tier, 0.48, 0.52);
  const rimMat = chromeMat;

  const zFront = bodyLen * 0.32;
  const zRear = -bodyLen * 0.32;
  const xWheel = bodyW * 0.49;

  const wheelPositions: [number, number, boolean][] = [
    [-xWheel, zFront, true],
    [xWheel, zFront, true],
    [-xWheel, zRear, false],
    [xWheel, zRear, false],
  ];

  for (const [wx, wz, isFront] of wheelPositions) {
    const tire = new THREE.Mesh(wheelGeo, wheelMat);
    if (isPlayerOrHero || tier === 'high') {
      const dish = new THREE.Mesh(rimGeo, dishMat);
      const disc = new THREE.Mesh(sharedBrakeDiscGeo, bumperMat);
      const hub = new THREE.Mesh(hubGeo, rimMat);
      tire.add(dish, disc, hub);
      for (let s = 0; s < 2; s++) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.rotation.x = (s * Math.PI) / 2;
        tire.add(spoke);
      }
    } else {
      const rim = new THREE.Mesh(rimGeo, rimMat);
      tire.add(rim);
    }
    wheels.push(tire);

    if (isFront) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, wheelR, wz);
      steerPivot.add(tire);
      root.add(steerPivot);
      frontSteerPivots.push(steerPivot);
    } else {
      tire.position.set(wx, wheelR, wz);
      root.add(tire);
    }
  }

  if (glowTex && isPlayerOrHero && tier !== 'low') {
    const hlGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const tlGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff4d4d,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const sx of [-bodyW * 0.34, bodyW * 0.34]) {
      const hg = new THREE.Sprite(hlGlowMat);
      hg.position.set(sx, hlY, frontZ + 0.14);
      hg.scale.set(1.45, 1.45, 1);
      root.add(hg);
      const tg = new THREE.Sprite(tlGlowMat);
      tg.position.set(sx, tlY, rearZ - 0.14);
      tg.scale.set(1.25, 1.25, 1);
      root.add(tg);
    }
  }

  return {
    root,
    wheels,
    frontSteerPivots,
    sirenRed,
    sirenBlue,
    paintMeshes,
  };
}
