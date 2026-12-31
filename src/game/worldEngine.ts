import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cityAudio } from './audio';
import {
  DEFAULT_CONTROLLER_CONFIG,
  detectGamepadInfo,
  normalizeControllerConfig,
  sampleGamepad,
  triggerGamepadRumble,
} from './gamepad';
import { PostFxPipeline } from './postFx';
import { STORY_CHAPTERS, StoryChapter, StoryCutsceneShot, StoryPropKind } from './story';
import {
  createAndSaveNewSlot,
  createStarterGarage,
  getActiveSlotId,
  loadAllSaveSlots,
  loadSaveSlot,
  NEW_GAME_START_MONEY,
  SaveSlotData,
  SaveSlotId,
  setActiveSlotId,
  writeSaveSlot,
} from './saveSlots';
import {
  BURGER_MENU,
  getVehicleStats,
  GUN_SHOP_CATALOG,
  HAIRCUT_CATALOG,
  HOUSE_CATALOG,
  NPC_TRAFFIC_COLORS,
  OUTFIT_CATALOG,
  SHOP_GEAR_CATALOG,
} from './catalog';
import {
  ATM_SPOTS,
  BLOCK_PITCH,
  BROOKLYN_BRIDGE_HALF_W,
  BROOKLYN_BRIDGE_MID_X,
  BROOKLYN_BRIDGE_START_X,
  BROOKLYN_BRIDGE_Z,
  buildNewYorkCity,
  BuildingCollider,
  BUS_STOP_SPOTS,
  CHOP_SHOP_POS,
  CITY_POIS,
  CityBuildResult,
  getDistrictName,
  getGroundHeight,
  isInsideCentralPark,
  NEWSSTAND_SPOTS,
  PARK_BRIDGE_HALF_SPAN,
  PARK_BRIDGE_HALF_W,
  PARK_FENCE_MAX_X,
  PARK_FENCE_MAX_Z,
  PARK_FENCE_MIN_X,
  PARK_FENCE_MIN_Z,
  PARK_LAKE_CX,
  PARK_LAKE_CZ,
  PARK_LAKE_RADIUS,
  PARKING_SPOTS,
  ROAD_COORDS,
  SHORE_MARGIN,
  SPEED_RADAR_SPOTS,
  SUBWAY_STATIONS,
  WORLD_HALF,
} from './city';
import {
  BROOKLYN_QUEENS_CONNECTOR,
  DRIVABLE_BRIDGES,
  getBridgeAt,
  getOuterBoroughId,
  isInsidePlayableRect,
  PLAYABLE_BOROUGH_BOUNDS,
} from './mapGeography';
import { buildShopInterior, getBoroughShopBrand, InteriorBuildResult } from './interiors';
import {
  applyOutfitToRig,
  CharacterRig,
  createCharacterModel,
  createVehicleModel,
  HairStyle,
  HatStyle,
  PropItem,
  VehicleRig,
} from './models';
import {
  CityTextures,
  createCityTextures,
  disposeCityTextures,
  setTextureFilterQuality,
  updateClockAdTexture,
} from './textures';
import {
  ActiveJob,
  BurgerMenuItem,
  BustedInfo,
  CityMenuTab,
  CutsceneSnapshot,
  DialogueSession,
  GarageCar,
  GraphicsSettings,
  GraphicsTier,
  GunShopItem,
  HaircutItem,
  HouseId,
  HudSnapshot,
  InteriorId,
  JobType,
  KarmaAlignment,
  MinimapBlip,
  NpcPersonality,
  OutfitItem,
  PerformanceMetrics,
  PlayerHairStyle,
  PrisonTaskId,
  ProfileBanner,
  ShopGearItem,
  StoryLiveStatus,
  StoryProgressSnapshot,
  StreetChatChoice,
  SubtitleMessage,
  VehicleCatalogItem,
  VehicleKind,
} from './types';

interface WorldVehicle {
  id: string;
  kind: VehicleKind;
  name: string;
  colorHex: number;
  rig: VehicleRig;
  simpleLod?: boolean;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  maxSpeed: number;
  accel: number;
  handling: number;
  role: 'traffic' | 'police' | 'player_owned' | 'suspect' | 'parked' | 'cash_truck' | 'story_enemy' | 'story_ally' | 'story_racer' | 'story_target';
  aiDirX: number;
  aiDirZ: number;
  aiTurnCooldown: number;
  stolenByPlayer: boolean;
  coastTimer?: number;
  coastYawRate?: number;
  cruiseSpeed?: number;
  honkCooldown?: number;
}

interface WorldNpc {
  id: string;
  name: string;
  role: 'citizen' | 'cop' | 'mission' | 'interior_clerk' | 'robber' | 'mission_enemy' | 'mission_ally';
  personality: NpcPersonality;
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  walkPhase: number;
  aiState: 'wander' | 'flee' | 'hostile' | 'stationary';
  aiTimer: number;
  attackCooldown: number;
  hitCooldown: number;
  jacketColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  capColor: number;
  faceIdx: number;
  hasCap: boolean;
  hairStyle: HairStyle;
  hatStyle: HatStyle;
  shorts: boolean;
  hasBriefcase: boolean;
  hasBackpack: boolean;
  jerseyStripe: boolean;
  scaleY: number;
  scaleXZ: number;
  missionId?: string;
  robberTargetShop?: string;
  robberTimer?: number;
  walkZone?: 'sidewalk' | 'park' | 'fair' | 'beach';
  walkAxis?: 'x' | 'z';
  walkLane?: number;
  walkDir?: 1 | -1;
  sunglasses?: boolean;
  hasTie?: boolean;
  tieColor?: number;
  hasScarf?: boolean;
  scarfColor?: number;
  propItem?: PropItem;
  bagColor?: number;
  idleBehavior?: 'none' | 'phone' | 'look_street';
  idleTimer?: number;
  idlePhase?: number;
  idleFaceYaw?: number;
  chatting?: boolean;
  reactionPose?: 'neutral' | 'scared' | 'wave' | 'talk';
  storyDamage?: number;
  isBoss?: boolean;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  colorHex: number;
  gravity: number;
  size: number;
}

export interface WorldCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMetricsUpdate: (metrics: PerformanceMetrics) => void;
  onBusted: (info: BustedInfo) => void;
  onOpenCityMenu: (tab: CityMenuTab) => void;
  onOpenDialogue: (session: DialogueSession) => void;
  onStartBurgerShift: () => void;
  onOpenSubway: () => void;
  onVictory?: () => void;
  onWebglContextLost?: (reason: string) => void;
  onToggleFreeLook?: (enabled: boolean) => void;
  onCycleQualityTier?: (tier: GraphicsTier) => void;
  onTogglePause?: () => void;
  onToggleExpandedMap?: () => void;
}

// Legacy single-save keys are migrated into Slot 1 inside ./saveSlots.ts

// 5 minutes Day (300s) + 3 minutes Night (180s) = 480s full cycle
const DAY_DURATION = 300;
const NIGHT_DURATION = 180;
const CYCLE_DURATION = DAY_DURATION + NIGHT_DURATION;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
// GTA Classic / PS2 atmospheric palette: warm late-afternoon amber-orange haze & urban blue night
const _dayZenith = new THREE.Color(0x28568e);
const _sunsetZenith = new THREE.Color(0x2a2440);
const _nightZenith = new THREE.Color(0x060b18);
const _dayHorizon = new THREE.Color(0xf0d2a8);
const _sunsetHorizon = new THREE.Color(0xe88b45);
const _nightHorizon = new THREE.Color(0x13264a);
const _tmpZenith = new THREE.Color();
const _tmpHorizon = new THREE.Color();
const _hemiSkyBlue = new THREE.Color(0x9fc2e8);

const STRANGER_REACTIONS: Record<NpcPersonality, string[]> = {
  friendly: [
    'Olá! Você é novo por aqui? Quer ser meu amigo? Nova York é enorme!',
    'Ei, gostei do seu estilo! Se precisar saber onde fica algum lugar, pode perguntar!',
  ],
  hurried: [
    'Ah, quem é você?! Sai daqui, estou super atrasado para uma reunião!',
    'Ei, eu não te conheço! Não me atrapalha no caminho não!',
  ],
  athlete: [
    'E aí! Nunca te vi treinando por aqui, bora correr no Central Park?',
    'Ei desconhecido, tá afim de apostar uma corrida até a ponte?',
  ],
  tough: [
    'Quem é você, rapaz?! Sai daqui antes que eu perca a paciência!',
    'Não te conheço e não quero papo! Se encostar em mim eu chamo a polícia!',
  ],
  timid: [
    'Ai! Quem é você?! Por favor, não chega perto ou eu vou chamar a polícia!',
    'Desculpa, eu não conheço você... só quero ir para casa em paz!',
  ],
  beachgoer: [
    'Opa! Quer ser meu amigo? A Praia de Coney hoje tá perfeita para curtir o sol!',
    'Ei, você também veio ver a Estátua da Liberdade daqui da praia?',
  ],
};

const STREET_CONTINUE_LINES: Record<NpcPersonality, string[]> = {
  friendly: [
    'Se você quiser viajar rápido pela cidade, procura as placas de Metrô ou pontos de ônibus!',
    'Já passou na Times Square hoje? Os telões de LED gigantes estão brilhando muito!',
    'Dica de amigo: se comprar outra casa pela cidade, ela vira a Sua Casa atual na hora.',
    'O pessoal da Feirinha do Central Park e do Brooklyn sempre tem missões pagando bem!',
  ],
  hurried: [
    'Olha a hora no relógio digital da esquina! Wall Street não para nem por um segundo!',
    'Se quiser falar comigo, seja rápido — tenho uma entrega em Midtown agora!',
    'Todo mundo em Nova York anda rápido assim mesmo, pega um táxi se estiver com pressa!',
    'Vai por mim: evita arrumar confusão na frente dos prédios cheios de testemunhas.',
  ],
  athlete: [
    'Eu corro da 5ª Avenida até a Fonte Bethesda todo santo dia para manter o fôlego!',
    'Na loja Esportes & Tech vendem um Tênis Turbo que deixa sua corrida bem mais rápida.',
    'Cuidado nos cruzamentos! Os táxis amarelos passam rasgando nas avenidas.',
    'Bora treinar lá na praia depois? O calçadão é ótimo para fazer cardio!',
  ],
  tough: [
    'Escuta aqui: se a NYPD estiver atrás de você, entra numa rua escondida ou pinta o carro na Pay & Spray.',
    'Falaram que tem gente tentando assaltar o Banco de Nova York lá em Downtown...',
    'Se quer respeito em Nova York, trabalha duro ou compra uma moto pesada na concessionária.',
    'Já falei bastante por hoje, segue o teu rumo que eu sigo o meu.',
  ],
  timid: [
    'Você parece gente boa agora que conversamos... mas toma cuidado à noite na cidade!',
    'Às vezes uns ladrões raros tentam assaltar lojas, ainda bem que a polícia anda armada!',
    'Eu prefiro ficar andando sempre pela calçada longe das ruas movimentadas.',
    'Se precisar de ajuda com direções, aperta [2], [3] ou [4] que eu marco no seu mapa!',
  ],
  beachgoer: [
    'Olha o som das ondas! À noite a Estátua da Liberdade iluminada fica um espetáculo.',
    'Tio Marco ali no quiosque da praia sempre precisa de alguém para levar carga até o parque!',
    'Tem até um Bangalô à venda na vila residencial daqui da praia — é lindo por dentro!',
    'Toma uma água de coco imaginária e aproveita a brisa do mar antes de voltar pro trânsito!',
  ],
};

function isSoftwareGlContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(gl.getParameter(gl.RENDERER) || '');
    const unmasked = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const gpu = `${renderer} ${unmasked}`;
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(gpu);
  } catch {
    return false;
  }
}

function createSafeWebGLRenderer(preferAntialias: boolean): THREE.WebGLRenderer {
  const attempts: THREE.WebGLRendererParameters[] = [
    {
      antialias: preferAntialias,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'default',
      preserveDrawingBuffer: false,
      failIfMajorPerformanceCaveat: false,
    },
    {
      antialias: false,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
      failIfMajorPerformanceCaveat: false,
    },
  ];

  let lastErr: unknown = null;
  for (const params of attempts) {
    try {
      const r = new THREE.WebGLRenderer(params);
      const gl = r.getContext();
      if (gl && !gl.isContextLost()) {
        return r;
      }
      r.dispose();
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    lastErr instanceof Error
      ? `Contexto WebGL indisponível: ${lastErr.message}`
      : 'Contexto WebGL indisponível ou bloqueado pelo navegador nesta aba.',
  );
}

export function getKarmaAlignment(karma: number): KarmaAlignment {
  if (karma <= -25) return 'Vilão';
  if (karma < 10) return 'Suspeito';
  if (karma >= 50) return 'Herói de NYC';
  return 'Cidadão';
}

export class WorldEngine {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private settings: GraphicsSettings;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: CityTextures;
  private envTexture: THREE.Texture | null = null;

  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private postFx: PostFxPipeline | null = null;
  private volumetricGroup: THREE.Group;
  private volumetricUniforms: {
    uColor: { value: THREE.Color };
    uOpacity: { value: number };
    uTime: { value: number };
  };
  private currentShadowRes = 2048;
  private currentShadowHalf = 54;
  private lastTwilight = 0;
  private cityBuild: CityBuildResult | null = null;
  private colliders: BuildingCollider[] = [];

  // Enterable Shop Interiors, Houses, Prison & Bank Cooldown
  private currentInterior: InteriorId | null = null;
  private interiorBuild: InteriorBuildResult | null = null;
  private interiorClerk: WorldNpc | null = null;
  private outdoorSave = { x: HOUSE_CATALOG[0].x, z: HOUSE_CATALOG[0].doorZ + 4, yaw: 0 };
  private bankRobCooldown = 0;
  private atmCooldowns = new Map<string, number>();
  private shopRobCooldowns = new Map<string, number>();
  private cashTruckSpawnTimer = 22;
  private cashTruckVehicle: WorldVehicle | null = null;
  private raceWaypoints: { x: number; z: number; label: string }[] = [];
  private raceStageIndex = 0;

  private bobRig: CharacterRig;
  private bobX = HOUSE_CATALOG[0].x;
  private bobZ = HOUSE_CATALOG[0].doorZ + 4;
  private bobYaw = 0;
  private bobWalkPhase = 0;
  private bobPunchTimer = 0;
  private bobHp = 100;
  private bobMaxHp = 100;
  private bobDamageCooldown = 0;
  private bobOutOfCombatTimer = 0;
  private bobAirY = 0;
  private bobVelY = 0;
  private bobBailTimer = 0;
  private bobBailDuration = 0;
  private bobBailVx = 0;
  private bobBailVz = 0;
  private bobBailDustTimer = 0;
  private vehBodyPitch = 0;
  private vehBodyRoll = 0;
  private armor = 0;
  private hasPistol = false;
  private pistolEquipped = false;
  private pistolCooldown = 0;
  private isRightMouseAiming = false;
  private aimToggle = false;
  private aimOnTarget = false;
  private aimDistanceM: number | null = null;
  private aimHitmarker = 0;
  private aimSpread = 0;
  private aimShotHoldTimer = 0;
  private bulletTracers: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
  private hasSprintBoots = false;
  private hasPoliceScanner = false;

  // Houses, Prison & Rare Store Robbers
  private ownedHouses: HouseId[] = ['house_hudson'];
  private activeHomeId: HouseId = 'house_hudson';
  private prisonTasksDone: PrisonTaskId[] = [];
  private robberSpawnTimer = 28;
  private activeRobberLabel: string | null = null;
  private lastBustedReason: BustedInfo['reason'] | null = null;
  private radarCooldowns: Record<string, number> = {};

  private activeVehicle: WorldVehicle | null = null;
  private lastDrivenVehicle: WorldVehicle | null = null;
  private vehicles: WorldVehicle[] = [];
  private targetTrafficCount = 12 + Math.floor(Math.random() * 4);
  private npcs: WorldNpc[] = [];
  private entitySeq = 1;

  // Economy, Karma, Outfits, Garage, Missions, GPS & Jobs
  private activeSlotId: SaveSlotId = 1;
  private hasActiveSlotLoaded = false;
  private money = NEW_GAME_START_MONEY;
  private karma = 20;
  private killsCount = 0;
  private goodBehaviorTimer = 0;
  private ownedOutfits: string[] = ['bob_classic'];
  private activeOutfitId = 'bob_classic';
  private activeHairStyle: PlayerHairStyle = 'quiff';
  private activeHairColor = 0x1c1613;
  private garage: GarageCar[] = [];
  private completedMissions: string[] = [];
  private activeJob: ActiveJob | null = null;
  private jobBeacon: THREE.Mesh;
  private gpsWaypoint: { x: number; z: number; label: string } | null = null;
  private gpsBeacon: THREE.Mesh;
  // Main 40-mission 5-chapter story campaign state & golden beacon
  private storyChapterIndex = 0;
  private storyStage: 0 | 1 = 0;
  private storyCompleted = false;
  private storyElapsedSec = 0;
  private storyBeacon: THREE.Mesh;
  private storyRing: THREE.Mesh;
  private storyFollowupLine: { speaker: string; text: string; tone: SubtitleMessage['tone']; delay: number } | null = null;
  // Live spawned entities for the currently active story mission
  private storyTimeLeft = 0;
  private storySurviveLeft = 0;
  private storyWave = 1;
  private storyTotalWaves = 1;
  private storyKills = 0;
  private storyKillsGoal = 0;
  private storyTargetVehicle: WorldVehicle | null = null;
  private storyEscortCars: WorldVehicle[] = [];
  private storyEnemyIds: Set<string> = new Set();
  private storyAllyNpc: WorldNpc | null = null;
  private storyProps: {
    id: string;
    x: number;
    z: number;
    mesh: THREE.Object3D;
    done: boolean;
    bombTimer?: number;
    label: string;
    kind: StoryPropKind | 'briefcase';
    hp?: number;
    maxHp?: number;
    rotor?: THREE.Object3D;
  }[] = [];
  private storyRocketMode = false;
  private storyWeaponBackup: boolean | null = null;
  private storyRaceCheckpoint = 0;
  private storyRaceRivalProgress: number[] = [];
  private storyRaceRivalWp: number[] = [];
  private storyRaceGate: THREE.Group | null = null;
  private storyRaceGateIsFinish = false;
  private storyRaceFinishLine: THREE.Group | null = null;
  private storyRaceCheckpointGates: THREE.Group[] = [];
  private storyTargetCarHp = 100;
  private storyTargetCarMaxHp = 100;
  private storyCarCrashWarn = 0;
  private storyPropCollected = false;
  private storyAlerted = false;
  private driveByCooldown = 0;
  private storyLiveHint: StoryLiveStatus | undefined = undefined;
  private storyEnemyAnchor = { x: 0, z: 0 };
  private fireHazardGroup: THREE.Group;
  private suspectVehicle: WorldVehicle | null = null;
  private waterSprayCooldown = 0;

  // Police Chase, Evasion (Line of Sight) & Surrender
  private wantedStars = 0;
  private policeDispatchTimer = 0;
  private policeInSight = false;
  private lastKnownPlayerPos = { x: 0, z: 22 };
  private evadeTimer = 0;
  private arrestProgress = 0;
  private trafficRecycleTimer = 0;
  private speedBlockerCooldown = 10.0;
  private highSpeedDuration = 0;
  private lastDangerPos = { x: 0, z: 0 };
  private lastDangerTimer = 0;

  // GTA-style Live Subtitles, Street Chat & 15s Criminal Profile Evolution Banner
  private subtitle: SubtitleMessage | null = null;
  private streetChatTarget: StreetChatChoice | null = null;
  private streetChatTimer = 0;
  private profileBanner: ProfileBanner | null = null;
  private activeCutscene: {
    title: string;
    chapterLabel?: string;
    objectiveHint?: string;
    reward?: number;
    difficulty?: number;
    shots: {
      speaker: string;
      text: string;
      tone: SubtitleMessage['tone'];
      focusX: number;
      focusY: number;
      focusZ: number;
      startYaw: number;
      endYaw: number;
      dist: number;
      height: number;
      duration: number;
    }[];
    shotIndex: number;
    shotElapsed: number;
    totalElapsed: number;
    totalDuration: number;
  } | null = null;

  // Day/Night Sky System (5 min day, 3 min night) — starts in golden late afternoon matching cover art
  private cycleTime = 256;
  private lastClockAdUpdate = -10;
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunGlow: { value: number };
    uStarAmount: { value: number };
    uCloudDetail: { value: number };
    uTime: { value: number };
  };
  private sunDiscMesh!: THREE.Mesh;
  private moonDiscMesh!: THREE.Mesh;
  private missionMarkers: THREE.Mesh[] = [];

  // Ambient & High-Speed Particles
  private ambientTimer = 0;
  private particles: ParticleSlot[] = [];
  private particleInstanced!: THREE.InstancedMesh;
  private speedStreaksMesh!: THREE.InstancedMesh;
  private speedStreaks: { ox: number; oy: number; oz: number; speed: number; len: number }[] = [];

  // Camera orbit
  private camYaw = Math.PI;
  private camPitch = 0.22;
  private camDistScale = 1.0;
  private manualCamHoldTimer = 0;
  private isDraggingCam = false;
  private mouseDownX = 0;
  private mouseDownY = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private lastFreeMouseX: number | null = null;
  private lastFreeMouseY: number | null = null;
  private mouseViewportX = 0.5;
  private pointerOverCanvas = false;
  private dragMoved = false;

  // PS4 DualShock 4 / Web Gamepad API input state
  private gamepadPrevButtons: boolean[] = [];
  private gamepadConnectedNotified = false;
  private gamepadMoveX = 0;
  private gamepadMoveY = 0;
  private gamepadLookX = 0;
  private gamepadLookY = 0;
  private gamepadGas = 0;
  private gamepadBrake = 0;
  private gamepadSprint = false;
  private gamepadHandbrake = false;
  private gamepadJump = false;
  private gamepadAiming = false;
  private gamepadFireHeld = false;
  private gamepadComboPrev = false;
  private gamepadActive = false;
  private nightLampLights: THREE.PointLight[] = [];
  private nightLampTimer = 0;
  private shadowUpdateTimer = 0;
  private lastShadowAnchorX = -99999;
  private lastShadowAnchorZ = -99999;
  private drsScale = 1.0;
  private drsCheckTimer = 0;
  private colliderGrid = new Map<number, number[]>();
  private colliderMarks = new Int32Array(0);
  private colliderQueryId = 0;

  // Loop
  private titleOrbitMode = true;
  private paused = false;
  private busted = false;
  private contextLost = false;
  private contextLostTimer: number | null = null;
  private destroyed = false;
  private frameId: number | null = null;
  private lastNow = performance.now();
  private elapsed = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;

  // Perf monitor
  private frameTimes = new Float32Array(30);
  private ftIdx = 0;
  private ftFilled = 0;
  private lastHudSync = 0;
  private streamTickTimer = 0;
  private camForwardTmp = new THREE.Vector3();
  private cullFrustum = new THREE.Frustum();
  private cullProjScreenMatrix = new THREE.Matrix4();
  private cullSphere = new THREE.Sphere();
  private lastViewOnlyCulling = false;
  private fireCulledByView = false;
  private lastBoroughBanner: string = 'manhattan';
  private borderBlurAlpha = 0;
  private borderReturnLabel: string | null = null;
  private borderReturnPhase: 'idle' | 'out' | 'in' = 'idle';
  private borderReturnCooldown = 0;
  private borderReturnDest: { x: number; z: number; yaw: number; label: string } | null = null;

  private keys = new Set<string>();

  constructor(
    container: HTMLElement,
    settings: GraphicsSettings,
    callbacks: WorldCallbacks,
  ) {
    this.container = container;
    this.settings = { ...settings };
    this.callbacks = callbacks;

    this.loadPersistence();

    this.container.replaceChildren();
    this.renderer = createSafeWebGLRenderer(false);
    this.isSoftwareGl = isSoftwareGlContext(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.tier !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';
    this.renderer.domElement.style.userSelect = 'none';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.draggable = false;
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.scene = new THREE.Scene();
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.scene.environment = this.envTexture;
      this.scene.environmentIntensity = 0.34;
    } catch {
      this.envTexture = null;
    }

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.4,
      460,
    );

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.62);
    this.scene.add(this.hemiLight);

    // Warm key directional sunlight with deep, soft, texel-snapped shadows
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.65);
    this.sunLight.position.set(80, 140, 60);
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 12;
    this.sunLight.shadow.camera.far = 260;
    const d = 52;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Lightweight volumetric light shafts (god-rays) with animated procedural fBM shimmer
    this.volumetricGroup = new THREE.Group();
    this.volumetricUniforms = {
      uColor: { value: new THREE.Color(0xffdfa6) },
      uOpacity: { value: 0.08 },
      uTime: { value: 0.0 },
    };
    const shaftGeo = new THREE.PlaneGeometry(18, 72);
    const shaftMat = new THREE.ShaderMaterial({
      uniforms: this.volumetricUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        void main() {
          float edge = sin(vUv.x * 3.14159265);
          edge = edge * edge * edge;
          float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float dust = 0.72 + 0.28 * vnoise(vec2(vUv.x * 4.5, vUv.y * 6.5 - uTime * 0.22));
          float alpha = edge * vert * dust * uOpacity;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `,
    });
    const shaftOffsets: [number, number, number, number][] = [
      [-28, 22, -26, 0.24],
      [18, 26, -34, -0.18],
      [0, 28, -8, 0.08],
      [-12, 24, 22, 0.42],
      [34, 21, 14, -0.35],
    ];
    for (const [sx, sy, sz, rotY] of shaftOffsets) {
      const m = new THREE.Mesh(shaftGeo, shaftMat);
      m.position.set(sx, sy, sz);
      m.rotation.y = rotY;
      m.rotation.z = -0.32;
      m.frustumCulled = false;
      this.volumetricGroup.add(m);
    }
    this.scene.add(this.volumetricGroup);

    // Subtle cool sky rim/fill light (no shadows) for crisp 3D depth without washing out shadows
    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.22);
    this.rimLight.position.set(-70, 55, -80);
    this.scene.add(this.rimLight);

    // Dynamic recycled pool of real PointLights (hidden in daytime so PBR shaders skip their loops!)
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight(0xffbf66, 0, 38, 1.45);
      pl.visible = false;
      this.scene.add(pl);
      this.nightLampLights.push(pl);
    }

    this.textures = createCityTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    // Job beacon
    const beaconGeo = new THREE.CylinderGeometry(2.4, 2.4, 58, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.jobBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.jobBeacon.visible = false;
    this.scene.add(this.jobBeacon);

    // GPS Waypoint beacon (cyan) when asking NPC for directions
    const gpsMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.gpsBeacon = new THREE.Mesh(beaconGeo, gpsMat);
    this.gpsBeacon.visible = false;
    this.scene.add(this.gpsBeacon);

    // Golden Story Campaign Beacon & Ground Ring
    const storyMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.storyBeacon = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 74, 14, 1, true), storyMat);
    this.storyBeacon.visible = false;
    this.scene.add(this.storyBeacon);

    const storyRingGeo = new THREE.RingGeometry(2.8, 3.9, 28);
    storyRingGeo.rotateX(-Math.PI / 2);
    const storyRingMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.storyRing = new THREE.Mesh(storyRingGeo, storyRingMat);
    this.storyRing.visible = false;
    this.scene.add(this.storyRing);

    // 3D Fire Hazard Group for Firefighter Job
    this.fireHazardGroup = new THREE.Group();
    const flameMat1 = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.1 + (i % 2) * 0.4, 3.6 + (i % 3) * 0.9, 7),
        i % 2 === 0 ? flameMat1 : flameMat2,
      );
      cone.position.set(
        Math.cos(i * 1.3) * 1.4,
        1.8,
        Math.sin(i * 1.3) * 1.4,
      );
      this.fireHazardGroup.add(cone);
    }
    this.fireHazardGroup.visible = false;
    this.scene.add(this.fireHazardGroup);

    this.initSkySystem();
    this.initParticlePool();

    this.bobRig = this.buildBobRig(settings.tier);
    this.bobRig.root.position.set(this.bobX, getGroundHeight(this.bobX, this.bobZ), this.bobZ);
    this.scene.add(this.bobRig.root);

    this.applyGraphicsSettings(settings, true);
    this.spawnInitialTrafficAndStarterCar();
    this.spawnMissionGivers();
    this.rebalanceNpcs();
    this.updateDayNightCycle(0);

    this.bindEvents();
    this.resize();
    this.syncHud();

    this.lastNow = performance.now();
    this.scheduleNextTick();
  }

  private ensureEnvTexture(): THREE.Texture | null {
    return null;
  }

  private buildBobRig(tier: GraphicsSettings['tier']): CharacterRig {
    const outfit =
      OUTFIT_CATALOG.find((o) => o.id === this.activeOutfitId) ??
      OUTFIT_CATALOG[0];
    const rig = createCharacterModel(
      this.textures.contactShadow,
      this.textures.bobFace,
      tier,
      {
        jacketColor: outfit.jacketColor,
        shirtColor: outfit.shirtColor,
        pantsColor: outfit.pantsColor,
        capColor: outfit.capColor,
        skinColor: 0xe5ae87,
        hairColor: this.activeHairColor,
        hairStyle: this.activeHairStyle as HairStyle,
        hasCap: outfit.hasCap,
        jerseyStripe: outfit.jerseyStripe,
        detailed: true,
      },
    );
    rig.pistolMesh.visible = this.pistolEquipped;
    return rig;
  }

  private applySaveSlotData(data: SaveSlotData): void {
    this.money = Math.max(0, Math.floor(data.money));
    this.karma = THREE.MathUtils.clamp(Math.floor(data.karma), -100, 100);
    this.killsCount = Math.max(0, Math.floor(data.killsCount || 0));
    this.ownedOutfits =
      Array.isArray(data.ownedOutfits) && data.ownedOutfits.length > 0
        ? [...data.ownedOutfits]
        : ['bob_classic'];
    this.activeOutfitId =
      data.activeOutfitId && this.ownedOutfits.includes(data.activeOutfitId)
        ? data.activeOutfitId
        : this.ownedOutfits[0];
    this.activeHairStyle =
      data.hairStyle && HAIRCUT_CATALOG.some((h) => h.id === data.hairStyle)
        ? data.hairStyle
        : 'quiff';
    this.activeHairColor =
      typeof data.hairColor === 'number' && Number.isFinite(data.hairColor)
        ? data.hairColor
        : 0x1c1613;
    this.completedMissions = Array.isArray(data.completedMissions)
      ? [...data.completedMissions]
      : [];
    const resolvedHome = HOUSE_CATALOG.some((h) => h.id === data.activeHomeId)
      ? data.activeHomeId
      : 'house_hudson';
    this.activeHomeId = resolvedHome;
    this.ownedHouses = [resolvedHome];
    this.hasPistol = Boolean(data.hasPistol);
    this.armor = Math.max(0, Math.min(100, Math.floor(data.armor || 0)));
    this.hasSprintBoots = Boolean(data.hasSprintBoots);
    this.hasPoliceScanner = Boolean(data.hasPoliceScanner);
    this.garage =
      Array.isArray(data.garage) && data.garage.length > 0
        ? data.garage.map((c) => ({ ...c }))
        : createStarterGarage();
    this.storyChapterIndex = Math.max(
      0,
      Math.min(STORY_CHAPTERS.length - 1, Math.floor(data.story?.chapterIndex ?? 0)),
    );
    // Always resume safely at mission beacon (stage 0) on load so no mission entities are missing
    this.storyStage = 0;
    this.storyCompleted = Boolean(data.story?.completed);
    this.storyElapsedSec = Math.max(0, Number(data.story?.elapsedSec) || 0);
  }

  private loadPersistence(): void {
    try {
      // Triggers one-time migration from legacy single-save keys into Slot 1
      const slots = loadAllSaveSlots();
      const preferredId = getActiveSlotId();
      const chosen = slots[preferredId] ?? slots[1] ?? slots[2] ?? slots[3];
      if (chosen) {
        this.activeSlotId = chosen.slotId;
        this.hasActiveSlotLoaded = true;
        this.applySaveSlotData(chosen);
        return;
      }
    } catch {
      // ignore storage errors
    }
    this.hasActiveSlotLoaded = false;
    this.money = NEW_GAME_START_MONEY;
    this.garage = createStarterGarage();
  }

  private savePersistence(): void {
    if (!this.hasActiveSlotLoaded) return;
    try {
      writeSaveSlot({
        slotId: this.activeSlotId,
        money: this.money,
        karma: this.karma,
        killsCount: this.killsCount,
        activeOutfitId: this.activeOutfitId,
        ownedOutfits: this.ownedOutfits,
        hairStyle: this.activeHairStyle,
        hairColor: this.activeHairColor,
        completedMissions: this.completedMissions,
        ownedHouses: this.ownedHouses,
        activeHomeId: this.activeHomeId,
        hasPistol: this.hasPistol,
        armor: this.armor,
        hasSprintBoots: this.hasSprintBoots,
        hasPoliceScanner: this.hasPoliceScanner,
        garage: this.garage,
        story: {
          chapterIndex: this.storyChapterIndex,
          stage: this.storyStage,
          completed: this.storyCompleted,
          elapsedSec: Math.round(this.storyElapsedSec),
        },
        updatedAt: Date.now(),
      });
    } catch {
      // ignore
    }
  }

  private initParticlePool(): void {
    const count = 140;
    const geo = new THREE.SphereGeometry(0.24, 5, 4);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    this.particleInstanced = new THREE.InstancedMesh(geo, mat, count);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        colorHex: 0xffffff,
        gravity: 7.5,
        size: 1.0,
      });
      _dummy.position.set(0, -999, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      this.particleInstanced.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleInstanced);

    // Subtle 3D High-Speed Wind Streak Pool (light & tasteful, only at high speed)
    const streakCount = 20;
    const streakGeo = new THREE.BoxGeometry(0.025, 0.025, 1.0);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    this.speedStreaksMesh = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    this.speedStreaksMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.speedStreaksMesh.frustumCulled = false;
    this.speedStreaksMesh.visible = false;
    this.speedStreaks = [];
    for (let i = 0; i < streakCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.speedStreaks.push({
        ox: side * (3.2 + Math.random() * 8.5),
        oy: 0.8 + Math.random() * 4.0,
        oz: (Math.random() - 0.5) * 42,
        speed: 1.05 + Math.random() * 0.45,
        len: 1.6 + Math.random() * 2.4,
      });
      _dummy.position.set(0, -999, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.speedStreaksMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.speedStreaksMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.speedStreaksMesh);
  }

  private initSkySystem(): void {
    this.skyUniforms = {
      uZenith: { value: new THREE.Color(0x0284c7) },
      uHorizon: { value: new THREE.Color(0xbae6fd) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
      uSunGlow: { value: 0.45 },
      uStarAmount: { value: 0.0 },
      uCloudDetail: { value: this.settings.tier === 'high' ? 1.0 : this.settings.tier === 'medium' ? 0.35 : 0.0 },
      uTime: { value: 0.0 },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform float uSunGlow;
        uniform float uStarAmount;
        uniform float uCloudDetail;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float hash2(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash2(i);
          float b = hash2(i + vec2(1.0, 0.0));
          float c = hash2(i + vec2(0.0, 1.0));
          float d = hash2(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 4; i++) {
            v += amp * noise2(p);
            p = rot * p * 2.02;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Rayleigh atmospheric gradient + horizon atmospheric haze
          vec3 sky = mix(uHorizon, uZenith, pow(max(h, 0.0001), 0.48));
          float horizonHaze = exp(-h * 9.5);
          sky = mix(sky, uHorizon * 1.06, horizonHaze * 0.42);

          // Solar & lunar Mie scattering halo
          vec3 sunDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sunDir), 0.0001);
          sky += vec3(1.0, 0.78, 0.45) * pow(sunDot, 6.0) * uSunGlow * 0.72;
          sky += vec3(1.0, 0.94, 0.82) * pow(sunDot, 48.0) * uSunGlow * 0.9;

          // Quality-scaled drifting clouds (0 octaves on low, 1 lookup on medium, dual 4-octave FBM on high)
          if (uCloudDetail > 0.05 && h > 0.025) {
            vec2 uvCloud = dir.xz / (h + 0.16);
            float n1;
            float n2;
            if (uCloudDetail < 0.6) {
              n1 = noise2(uvCloud * 1.35 + vec2(uTime * 0.012, uTime * 0.004));
              n2 = n1;
            } else {
              n1 = fbm(uvCloud * 1.35 + vec2(uTime * 0.012, uTime * 0.004));
              n2 = fbm(uvCloud * 2.7 - vec2(uTime * 0.008, -uTime * 0.006));
            }
            float density = smoothstep(0.47, 0.78, n1 * 0.72 + n2 * 0.28);
            float horizonFade = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.75, 0.98, h) * 0.3);
            density *= horizonFade;

            float shade = smoothstep(0.35, 0.85, n2);
            vec3 cloudLit = mix(vec3(0.96, 0.98, 1.0), vec3(1.0, 0.82, 0.62), uSunGlow * 0.45);
            vec3 cloudShadow = mix(uHorizon * 0.75, vec3(0.58, 0.66, 0.78), 0.55);
            vec3 cloudCol = mix(cloudShadow, cloudLit, shade + pow(sunDot, 4.0) * 0.35);
            cloudCol = mix(cloudCol, vec3(0.14, 0.18, 0.28), uStarAmount * 0.75);
            sky = mix(sky, cloudCol, density * (0.68 - uStarAmount * 0.35));
          }

          // Night sky stars + soft Milky Way band
          if (uStarAmount > 0.01 && h > 0.04) {
            float bandCoord = dir.x * 0.65 - dir.z * 0.55 + dir.y * 0.2;
            float band = exp(-(bandCoord * bandCoord) * 6.5);
            sky += vec3(0.09, 0.13, 0.24) * band * uStarAmount * smoothstep(0.04, 0.4, h);

            vec3 cell = floor(dir * 185.0);
            float n = hash(cell);
            if (n > 0.9915) {
              float mag = smoothstep(0.9915, 0.999, n);
              float twinkle = 0.6 + 0.4 * sin(uTime * 2.8 + n * 140.0);
              vec3 starTint = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.94, 0.82), fract(n * 73.0));
              sky += starTint * uStarAmount * twinkle * (0.45 + 0.85 * mag) * smoothstep(0.04, 0.25, h);
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    this.sunDiscMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false }),
    );
    this.scene.add(this.sunDiscMesh);

    this.moonDiscMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1, 18),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false }),
    );
    this.scene.add(this.moonDiscMesh);
  }

  private getSkyRadius(): number {
    if (this.settings.tier === 'low') return 195;
    if (this.settings.tier === 'medium') return 265;
    return 350;
  }

  private getStreamRadius(): number {
    if (this.settings.tier === 'low') return 82;
    if (this.settings.tier === 'medium') return 112;
    return 150;
  }

  private getEntityCullDist(): number {
    if (this.settings.tier === 'low') return 56;
    if (this.settings.tier === 'medium') return 78;
    return 112;
  }

  private getStreamCooldownMs(): number {
    if (this.settings.tier === 'low') return 150;
    if (this.settings.tier === 'medium') return 100;
    return 70;
  }

  private applyViewOnlyCulling(): void {
    const enabled = Boolean(this.settings.viewOnlyCulling);
    if (this.currentInterior !== null) {
      this.lastViewOnlyCulling = enabled;
      return;
    }
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    if (!enabled) {
      if (this.lastViewOnlyCulling) {
        this.lastViewOnlyCulling = false;
        this.cityBuild?.updateViewCulling(null, px, pz, this.getStreamRadius());
        if (this.cityBuild) {
          for (let i = 0; i < this.cityBuild.poiRings.length; i++) {
            this.cityBuild.poiRings[i].visible = true;
          }
        }
        const cullDist = this.getEntityCullDist();
        const vehCullDist = cullDist + 45;
        for (let i = 0; i < this.missionMarkers.length; i++) {
          const m = this.missionMarkers[i];
          m.visible = Math.hypot(m.position.x - px, m.position.z - pz) < cullDist;
        }
        for (let i = 0; i < this.vehicles.length; i++) {
          const v = this.vehicles[i];
          v.rig.root.visible =
            v === this.activeVehicle ||
            v.role === 'police' ||
            v.role === 'suspect' ||
            v.role === 'cash_truck' ||
            Math.hypot(v.x - px, v.z - pz) < vehCullDist;
        }
        for (let i = 0; i < this.npcs.length; i++) {
          const n = this.npcs[i];
          n.rig.root.visible =
            n.role === 'robber' ||
            n.role === 'cop' ||
            n.role === 'mission_enemy' ||
            n.role === 'mission_ally' ||
            Math.hypot(n.x - px, n.z - pz) < cullDist;
        }
        if (this.fireCulledByView) {
          this.fireHazardGroup.visible = true;
          this.fireCulledByView = false;
        }
      }
      return;
    }

    this.lastViewOnlyCulling = true;
    this.camera.updateMatrixWorld();
    this.cullProjScreenMatrix.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    );
    this.cullFrustum.setFromProjectionMatrix(this.cullProjScreenMatrix);

    // 1. Cull city chunks, non-instanced chunk prop groups, outer boroughs & bridges
    this.cityBuild?.updateViewCulling(this.cullFrustum, px, pz, this.getStreamRadius());

    // 2. Cull mission markers & POI rings outside the camera view cone
    for (let i = 0; i < this.missionMarkers.length; i++) {
      const m = this.missionMarkers[i];
      if (!m.visible) continue;
      this.cullSphere.center.copy(m.position);
      this.cullSphere.radius = 3.5;
      if (!this.cullFrustum.intersectsSphere(this.cullSphere)) {
        m.visible = false;
      }
    }
    if (this.cityBuild) {
      for (let i = 0; i < this.cityBuild.poiRings.length; i++) {
        const r = this.cityBuild.poiRings[i];
        this.cullSphere.center.copy(r.position);
        this.cullSphere.radius = 4.5;
        r.visible = this.cullFrustum.intersectsSphere(this.cullSphere);
      }
    }

    // 3. Cull vehicles outside camera view (never hide the car Bob is currently driving)
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || !v.rig.root.visible) continue;
      this.cullSphere.center.set(v.x, 1.5, v.z);
      this.cullSphere.radius = 5.4;
      if (!this.cullFrustum.intersectsSphere(this.cullSphere)) {
        v.rig.root.visible = false;
      }
    }

    // 4. Cull NPCs outside camera view
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (!n.rig.root.visible) continue;
      this.cullSphere.center.set(n.x, 1.1, n.z);
      this.cullSphere.radius = 2.0;
      if (!this.cullFrustum.intersectsSphere(this.cullSphere)) {
        n.rig.root.visible = false;
      }
    }

    // 5. Cull active fire hazard group if outside view, restoring it as soon as it re-enters view
    if (this.fireHazardGroup.visible || this.fireCulledByView) {
      if (this.activeJob?.type === 'firefighter' && this.activeJob.stage === 'extinguish') {
        this.cullSphere.center.copy(this.fireHazardGroup.position);
        this.cullSphere.radius = 8.0;
        const inView = this.cullFrustum.intersectsSphere(this.cullSphere);
        this.fireHazardGroup.visible = inView;
        this.fireCulledByView = !inView;
      } else {
        this.fireCulledByView = false;
      }
    }
  }

  private releasePointerLock(): void {
    this.lastFreeMouseX = null;
    this.lastFreeMouseY = null;
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // ignore pointer lock exit errors in restricted iframes
    }
  }

  public applyGraphicsSettings(next: GraphicsSettings, forceRebuild = false): void {
    const tierChanged = next.tier !== this.settings.tier || forceRebuild;
    this.settings = { ...next };
    if (!next.freeLookCamera) {
      this.releasePointerLock();
    }
    cityAudio.configure(next.soundEnabled, next.volume);
    const ctrlCfg = normalizeControllerConfig(next.controller);
    cityAudio.configureControllerSpeaker(
      ctrlCfg.speakerMode ?? 'both',
      ctrlCfg.speakerDeviceId ?? '',
      ctrlCfg.speakerVolume ?? 1.25,
    );
    const expScale = Math.max(0.55, Math.min(1.85, next.exposure ?? 1.0));
    const baseExp = this.getTimeOfDayInfo().isNight ? 1.04 : 1.02;
    this.renderer.toneMappingExposure = baseExp * expScale;

    const skyColor = 0xe88b45;
    if (!(this.scene.background instanceof THREE.Color)) {
      this.scene.background = new THREE.Color(skyColor);
    }

    this.skyUniforms.uCloudDetail.value =
      next.tier === 'high' ? 0.45 : next.tier === 'medium' ? 0.2 : 0.0;

    // Modern procedural PBR environment reflections, soft shadows (PCFSoftShadowMap), and Color Grade PostFx
    const enableRichGpu = !this.isSoftwareGl && next.tier !== 'low';
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = enableRichGpu ? 0.36 : 0.22;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = enableRichGpu;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.sunLight.castShadow = enableRichGpu;
    if (enableRichGpu) {
      const sRes = next.tier === 'high' ? 1024 : 512;
      const sHalf = next.tier === 'high' ? 52 : 38;
      this.currentShadowRes = sRes;
      this.currentShadowHalf = sHalf;
      this.sunLight.shadow.mapSize.set(sRes, sRes);
      this.sunLight.shadow.camera.left = -sHalf;
      this.sunLight.shadow.camera.right = sHalf;
      this.sunLight.shadow.camera.top = sHalf;
      this.sunLight.shadow.camera.bottom = -sHalf;
      this.sunLight.shadow.camera.updateProjectionMatrix();
      this.sunLight.shadow.radius = 2.6;
      this.renderer.shadowMap.needsUpdate = true;
      if (this.bobRig?.root) {
        this.bobRig.root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.castShadow = true;
        });
      }
    }

    // Scale volumetric light shaft overdraw by quality tier (0 on low, 3 on medium, 5 on high)
    this.volumetricGroup.visible = next.tier !== 'low' && this.currentInterior === null;
    for (let i = 0; i < this.volumetricGroup.children.length; i++) {
      this.volumetricGroup.children[i].visible = next.tier === 'high' ? true : i < 3;
    }

    const activeFilter = next.visualFilter ?? 'cinema';
    const wantPostFx = enableRichGpu && (activeFilter !== 'off' || Boolean(next.bloomEnabled));
    const wantHalfFloat = next.tier === 'high';
    if (wantPostFx) {
      if (this.postFx && this.postFx.useHalfFloat !== wantHalfFloat) {
        this.postFx.dispose();
        this.postFx = null;
      }
      if (!this.postFx) {
        const w = Math.max(1, this.container.clientWidth);
        const h = Math.max(1, this.container.clientHeight);
        this.postFx = new PostFxPipeline(
          this.renderer,
          this.scene,
          this.camera,
          w,
          h,
          wantHalfFloat,
        );
      }
      this.postFx.setFilter(activeFilter, Boolean(next.bloomEnabled));
    } else if (this.postFx) {
      this.postFx.dispose();
      this.postFx = null;
    }

    if (next.tier === 'low') {
      this.scene.fog = new THREE.FogExp2(skyColor, 0.01);
      this.camera.far = 250;
      this.rimLight.intensity = 0.24;
    } else if (next.tier === 'medium') {
      this.scene.fog = new THREE.FogExp2(skyColor, 0.0068);
      this.camera.far = 310;
      this.rimLight.intensity = 0.3;
    } else {
      this.scene.fog = new THREE.FogExp2(skyColor, 0.0046);
      this.camera.far = 400;
      this.rimLight.intensity = 0.34;
    }

    setTextureFilterQuality(
      this.textures,
      next.tier,
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    this.camera.updateProjectionMatrix();
    this.resize();

    const skyR = this.getSkyRadius();
    this.skyDome.scale.setScalar(skyR);
    this.sunDiscMesh.scale.setScalar(skyR * 0.055);
    this.moonDiscMesh.scale.setScalar(skyR * 0.036);

    if (tierChanged) {
      if (this.cityBuild) {
        this.scene.remove(this.cityBuild.group);
        this.cityBuild.disposables.forEach((d) => d.dispose());
      }
      this.cityBuild = buildNewYorkCity(this.textures, next.tier, this.activeHomeId);
      this.cityBuild.group.visible = this.currentInterior === null;
      this.scene.add(this.cityBuild.group);
      this.colliders = this.cityBuild.colliders;
      this.rebuildColliderGrid();
      const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
      const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
      this.cityBuild.updateStreaming(px, pz, this.getStreamRadius(), 2, 0, 0, 0);

      const bobPos = this.bobRig
        ? this.bobRig.root.position.clone()
        : new THREE.Vector3(this.bobX, 0, this.bobZ);
      const bobVis = this.bobRig ? this.bobRig.root.visible : true;
      if (this.bobRig) this.scene.remove(this.bobRig.root);
      this.bobRig = this.buildBobRig(next.tier);
      this.bobRig.root.position.copy(bobPos);
      this.bobRig.root.visible = bobVis;
      this.scene.add(this.bobRig.root);

      for (const v of this.vehicles) {
        this.scene.remove(v.rig.root);
        v.rig = createVehicleModel(
          v.kind,
          v.colorHex,
          this.textures.contactShadow,
          next.tier,
          v === this.activeVehicle,
          this.textures.lightGlow,
          Boolean(v.simpleLod && v !== this.activeVehicle),
        );
        if (v.rig.riderGroup) {
          v.rig.riderGroup.visible =
            v !== this.activeVehicle && (v.role === 'traffic' || v.role === 'suspect');
        }
        v.rig.root.position.set(v.x, 0, v.z);
        v.rig.root.rotation.y = v.yaw;
        v.rig.root.visible = this.currentInterior === null;
        this.scene.add(v.rig.root);
      }

      for (const npc of this.npcs) {
        this.scene.remove(npc.rig.root);
        npc.rig = createCharacterModel(
          this.textures.contactShadow,
          npc.role === 'cop'
            ? this.textures.copFace
            : this.textures.npcFaces[npc.faceIdx % this.textures.npcFaces.length],
          next.tier,
          {
            jacketColor: npc.jacketColor,
            shirtColor: npc.role === 'cop' ? 0x1e40af : 0xf8fafc,
            pantsColor: npc.pantsColor,
            capColor: npc.role === 'cop' ? 0x1e3a8a : npc.capColor,
            skinColor: npc.skinColor,
            hairColor: npc.hairColor,
            hasCap: npc.hasCap,
            hairStyle: npc.hairStyle,
            hatStyle: npc.hatStyle,
            shorts: npc.shorts,
            hasBriefcase: npc.hasBriefcase,
            isCop: npc.role === 'cop',
            hasBackpack: npc.hasBackpack,
            jerseyStripe: npc.jerseyStripe,
            sunglasses: npc.sunglasses,
            hasTie: npc.hasTie,
            tieColor: npc.tieColor,
            hasScarf: npc.hasScarf,
            scarfColor: npc.scarfColor,
            propItem: npc.propItem,
            bagColor: npc.bagColor,
            scaleY: npc.scaleY,
            scaleXZ: npc.scaleXZ,
          },
        );
        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        npc.rig.root.visible = this.currentInterior === null;
        this.scene.add(npc.rig.root);
      }

      this.rebalanceTrafficCount();
      this.rebalanceNpcs();
    }

    this.resize();
  }

  private getTargetTrafficCount(): number {
    return this.targetTrafficCount;
  }

  private getTargetNpcCount(): number {
    if (this.settings.tier === 'low') return 10;
    if (this.settings.tier === 'medium') return 16;
    return 24;
  }

  private spawnInitialTrafficAndStarterCar(): void {
    // Park Bob's starter car, a sport motorcycle & city vehicles neatly inside paved parking lots (never on roads!)
    const fallbackColors = [0x3b82f6, 0xef4444, 0xec4899, 0x14b8a6, 0xf97316, 0x1e293b, 0x94a3b8, 0xfacc15];
    PARKING_SPOTS.forEach((spot, idx) => {
      const kind: VehicleKind = spot.preferKind ?? 'sedan';
      const color =
        kind === 'taxi'
          ? 0xfacc15
          : kind === 'motorcycle'
            ? 0xef4444
            : kind === 'scooter'
              ? 0x14b8a6
              : idx === 0
                ? 0x3b82f6
                : fallbackColors[idx % fallbackColors.length];
      const role: WorldVehicle['role'] = idx <= 1 ? 'player_owned' : 'parked';
      const v = this.spawnVehicle(kind, color, spot.x, spot.z, spot.yaw, role);
      v.rig.root.position.set(spot.x, getGroundHeight(spot.x, spot.z), spot.z);
    });

    this.rebalanceTrafficCount();
  }

  private spawnMissionGivers(): void {
    for (const m of this.missionMarkers) {
      this.scene.remove(m);
    }
    this.missionMarkers = [];

    const givers: {
      id: string;
      name: string;
      x: number;
      z: number;
      jacket: number;
      pants: number;
      hasCap: boolean;
      isCop?: boolean;
      jersey?: boolean;
      shorts?: boolean;
      hasBriefcase?: boolean;
      hasBackpack?: boolean;
      sunglasses?: boolean;
      hasTie?: boolean;
      tieColor?: number;
      hasScarf?: boolean;
      scarfColor?: number;
      propItem?: PropItem;
      bagColor?: number;
      faceIdx: number;
      skinColor: number;
      hairColor: number;
      hairStyle: HairStyle;
      hatStyle?: HatStyle;
      capColor?: number;
    }[] = [
      {
        id: 'mission_carlos',
        name: 'Chefe Carlos',
        x: 134,
        z: -126,
        jacket: 0xdc2626,
        pants: 0x18181b,
        hasCap: true,
        hatStyle: 'cap_back',
        propItem: 'coffee',
        faceIdx: 1,
        skinColor: 0x8d5534,
        hairColor: 0x1c1917,
        hairStyle: 'buzz',
        capColor: 0xb91c1c,
      },
      {
        id: 'mission_ramirez',
        name: 'Oficial Ramirez',
        x: -250,
        z: -126,
        jacket: 0x1e3a8a,
        pants: 0x0f172a,
        hasCap: true,
        isCop: true,
        sunglasses: true,
        faceIdx: 0,
        skinColor: 0xdfaa84,
        hairColor: 0x18181b,
        hairStyle: 'buzz',
      },
      {
        id: 'mission_torres',
        name: 'Capitão Torres',
        x: 262,
        z: -126,
        jacket: 0x18181b,
        pants: 0x27272a,
        hasCap: true,
        hasTie: true,
        tieColor: 0xf59e0b,
        propItem: 'coffee',
        sunglasses: true,
        faceIdx: 7,
        skinColor: 0xb97a57,
        hairColor: 0x3f2e21,
        hairStyle: 'quiff',
        capColor: 0x1e293b,
      },
      {
        id: 'mission_stella',
        name: 'Stella (Complexo de Lojas)',
        x: 134,
        z: 118,
        jacket: 0xec4899,
        pants: 0x1e293b,
        hasCap: false,
        hasScarf: true,
        scarfColor: 0xfef08a,
        propItem: 'shopping_bag',
        bagColor: 0xf43f5e,
        faceIdx: 6,
        skinColor: 0xf5d2b8,
        hairColor: 0x3b1e08,
        hairStyle: 'bob',
      },
      {
        id: 'mission_marco',
        name: 'Tio Marco (Praia)',
        x: 10,
        z: 554,
        jacket: 0x06b6d4,
        pants: 0xfef08a,
        hasCap: true,
        hatStyle: 'bucket',
        capColor: 0xfef3c7,
        shorts: true,
        sunglasses: true,
        propItem: 'coffee',
        jersey: true,
        faceIdx: 0,
        skinColor: 0xd69872,
        hairColor: 0x4b5563,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_rosa',
        name: 'Dona Rosa (Feirinha)',
        x: -12,
        z: -214,
        jacket: 0xf59e0b,
        pants: 0x1e293b,
        hasCap: false,
        hasScarf: true,
        scarfColor: 0xbe123c,
        propItem: 'bouquet',
        faceIdx: 10,
        skinColor: 0xe5b999,
        hairColor: 0xd4d4d8,
        hairStyle: 'ponytail',
      },
      {
        id: 'mission_maicon',
        name: 'Maicon (DUMBO · Brooklyn)',
        x: 1085,
        z: 92,
        jacket: 0x10b981,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'cap_back',
        jersey: true,
        propItem: 'skate',
        faceIdx: 5,
        skinColor: 0x6f3e22,
        hairColor: 0x1c1917,
        hairStyle: 'dreads',
        capColor: 0x059669,
      },
      {
        id: 'mission_kiko',
        name: 'DJ Kiko (Times Square)',
        x: -44,
        z: -22,
        jacket: 0xa855f7,
        pants: 0x0f172a,
        hasCap: false,
        sunglasses: true,
        propItem: 'headphones',
        faceIdx: 3,
        skinColor: 0xc88a65,
        hairColor: 0x18181b,
        hairStyle: 'mohawk',
        capColor: 0x7e22ce,
      },
      {
        id: 'mission_morales',
        name: 'Detetive Morales (Wall St)',
        x: -48,
        z: 274,
        jacket: 0x475569,
        pants: 0x0f172a,
        hasCap: true,
        hatStyle: 'fedora',
        capColor: 0x1e293b,
        hasTie: true,
        tieColor: 0x991b1b,
        hasBriefcase: true,
        faceIdx: 7,
        skinColor: 0xb97a57,
        hairColor: 0x1c1917,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_helena',
        name: 'Dra. Helena (Brooklyn Park)',
        x: 1138,
        z: 345,
        jacket: 0xf8fafc,
        pants: 0x334155,
        hasCap: false,
        hasScarf: true,
        scarfColor: 0x0284c7,
        propItem: 'coffee',
        faceIdx: 11,
        skinColor: 0xebc3a6,
        hairColor: 0x1c1613,
        hairStyle: 'bob',
      },
      {
        id: 'mission_vittorio',
        name: 'Sr. Vittorio (Downtown)',
        x: 44,
        z: 336,
        jacket: 0xb91c1c,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'fedora',
        capColor: 0x1f2937,
        hasTie: true,
        tieColor: 0xfacc15,
        hasBriefcase: true,
        sunglasses: true,
        faceIdx: 1,
        skinColor: 0x8d5534,
        hairColor: 0x52525b,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_blake',
        name: 'Sargento Blake (Acesso Brooklyn)',
        x: 688,
        z: 38,
        jacket: 0x1e3a8a,
        pants: 0x0f172a,
        hasCap: true,
        isCop: true,
        faceIdx: 0,
        skinColor: 0xdfaa84,
        hairColor: 0x1c1917,
        hairStyle: 'buzz',
      },
      {
        id: 'mission_luigi',
        name: 'Chef Luigi (Diner Brooklyn)',
        x: 1265,
        z: 272,
        jacket: 0xf8fafc,
        pants: 0x18181b,
        hasCap: true,
        hatStyle: 'beanie',
        capColor: 0x991b1b,
        hasScarf: true,
        scarfColor: 0xdc2626,
        propItem: 'coffee',
        faceIdx: 1,
        skinColor: 0x8d5534,
        hairColor: 0x18181b,
        hairStyle: 'bald',
      },
      {
        id: 'mission_leo',
        name: 'Fotógrafo Leo (Central Park)',
        x: 20,
        z: -313,
        jacket: 0x0284c7,
        pants: 0x334155,
        hasCap: true,
        hatStyle: 'bucket',
        capColor: 0x334155,
        hasBackpack: true,
        propItem: 'camera',
        jersey: true,
        faceIdx: 4,
        skinColor: 0xebb896,
        hairColor: 0x92400e,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_tony',
        name: 'Mestre Tony (Oficina Bronx)',
        x: -248,
        z: -1180,
        jacket: 0xf97316,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'bandana',
        capColor: 0xc2410c,
        hasBackpack: true,
        faceIdx: 0,
        skinColor: 0xd69872,
        hairColor: 0x27272a,
        hairStyle: 'bald',
      },
      {
        id: 'mission_maya',
        name: 'Repórter Maya (Grand Concourse)',
        x: -36,
        z: -1085,
        jacket: 0x14b8a6,
        pants: 0x0f172a,
        hasCap: false,
        hasTie: true,
        tieColor: 0x0f172a,
        propItem: 'camera',
        faceIdx: 6,
        skinColor: 0x8d5534,
        hairColor: 0x18181b,
        hairStyle: 'long',
      },
      {
        id: 'mission_big_ed',
        name: 'Técnico Big Ed (Estádio Bronx)',
        x: 78,
        z: -1205,
        jacket: 0xeab308,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'cap',
        capColor: 0x1e3a8a,
        jersey: true,
        propItem: 'coffee',
        faceIdx: 1,
        skinColor: 0x8d5534,
        hairColor: 0x18181b,
        hairStyle: 'buzz',
      },
      {
        id: 'mission_diego',
        name: 'Piloto Marcos (LaGuardia)',
        x: 1185,
        z: -455,
        jacket: 0x2563eb,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'cap',
        capColor: 0x1d4ed8,
        hasBriefcase: true,
        sunglasses: true,
        faceIdx: 1,
        skinColor: 0xc88a65,
        hairColor: 0x1c1917,
        hairStyle: 'buzz',
      },
      {
        id: 'mission_nina',
        name: 'Nina (Unisphere · Queens)',
        x: 1098,
        z: -245,
        jacket: 0xf43f5e,
        pants: 0x1f2937,
        hasCap: false,
        hasScarf: true,
        scarfColor: 0x1e293b,
        propItem: 'shopping_bag',
        bagColor: 0xfacc15,
        faceIdx: 11,
        skinColor: 0xf0c2a0,
        hairColor: 0x5c2d16,
        hairStyle: 'ponytail',
      },
      {
        id: 'mission_guto',
        name: 'Mecânico Guto (Queens Plaza)',
        x: 1320,
        z: -215,
        jacket: 0x16a34a,
        pants: 0x18181b,
        hasCap: true,
        hatStyle: 'bandana',
        capColor: 0x15803d,
        propItem: 'coffee',
        faceIdx: 0,
        skinColor: 0xd69872,
        hairColor: 0x1c1917,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_pedro',
        name: 'Faroleiro Pedro (Staten Island)',
        x: -1195,
        z: 445,
        jacket: 0xea580c,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'bucket',
        capColor: 0xfef3c7,
        propItem: 'coffee',
        faceIdx: 10,
        skinColor: 0xdfaa84,
        hairColor: 0x71717a,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_sam',
        name: 'Surfista Sam (Praia Oeste)',
        x: -318,
        z: 548,
        jacket: 0xfacc15,
        pants: 0x0284c7,
        hasCap: true,
        hatStyle: 'bucket',
        capColor: 0x0ea5e9,
        shorts: true,
        sunglasses: true,
        propItem: 'skate',
        jersey: true,
        faceIdx: 4,
        skinColor: 0xe6b58f,
        hairColor: 0xa16207,
        hairStyle: 'dreads',
      },
      {
        id: 'mission_clara_si',
        name: 'Clara (Harbor Café · Staten Island)',
        x: -1028,
        z: 274,
        jacket: 0x0ea5e9,
        pants: 0x1e293b,
        hasCap: false,
        hasScarf: true,
        scarfColor: 0xfb923c,
        propItem: 'coffee',
        faceIdx: 6,
        skinColor: 0xf0c2a0,
        hairColor: 0x3b1e08,
        hairStyle: 'bob',
      },
      {
        id: 'mission_mateus_si',
        name: 'Guarda Mateus (Silver Lake · SI)',
        x: -1248,
        z: 336,
        jacket: 0x15803d,
        pants: 0x1e293b,
        hasCap: true,
        hatStyle: 'cap',
        capColor: 0x14532d,
        propItem: 'camera',
        faceIdx: 2,
        skinColor: 0xd69872,
        hairColor: 0x1c1917,
        hairStyle: 'buzz',
      },
      {
        id: 'mission_wei_qn',
        name: 'Chef Wei (Flushing · Queens)',
        x: 1296,
        z: -268,
        jacket: 0xdc2626,
        pants: 0x18181b,
        hasCap: true,
        hatStyle: 'beanie',
        capColor: 0x7f1d1d,
        propItem: 'coffee',
        faceIdx: 1,
        skinColor: 0xe5b999,
        hairColor: 0x18181b,
        hairStyle: 'quiff',
      },
      {
        id: 'mission_sofia_qn',
        name: 'Corretora Sofia (LIC · Queens)',
        x: 1022,
        z: -260,
        jacket: 0x16a34a,
        pants: 0x0f172a,
        hasCap: false,
        hasBriefcase: true,
        sunglasses: true,
        faceIdx: 11,
        skinColor: 0xebc3a6,
        hairColor: 0x451a03,
        hairStyle: 'long',
      },
    ];

    const markerGeo = new THREE.OctahedronGeometry(0.45, 0);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    for (const g of givers) {
      const safe = this.resolveCollisions(g.x, g.z, 0.75);
      const gx = safe.x;
      const gz = safe.z;
      const npc = this.spawnCustomNpc({
        name: g.name,
        role: 'mission',
        personality: 'friendly',
        x: gx,
        z: gz,
        jacketColor: g.jacket,
        pantsColor: g.pants,
        skinColor: g.skinColor,
        hairColor: g.hairColor,
        hairStyle: g.hairStyle,
        hatStyle: g.hatStyle,
        capColor: g.capColor,
        faceIdx: g.faceIdx,
        hasCap: g.hasCap,
        isCop: g.isCop,
        jerseyStripe: g.jersey,
        shorts: g.shorts,
        hasBriefcase: g.hasBriefcase,
        hasBackpack: g.hasBackpack,
        sunglasses: g.sunglasses,
        hasTie: g.hasTie,
        tieColor: g.tieColor,
        hasScarf: g.hasScarf,
        scarfColor: g.scarfColor,
        propItem: g.propItem,
        bagColor: g.bagColor,
        missionId: g.id,
      });
      npc.aiState = 'stationary';

      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(gx, getGroundHeight(gx, gz) + 2.6, gz);
      this.scene.add(marker);
      this.missionMarkers.push(marker);
    }
  }

  private rebalanceTrafficCount(): void {
    const target = this.getTargetTrafficCount();
    let currentTraffic = this.vehicles.filter((v) => v.role === 'traffic').length;
    const kinds: VehicleKind[] = [
      'taxi',
      'taxi',
      'hatch',
      'hatch',
      'sedan',
      'sedan',
      'convertible',
      'suv',
      'muscle',
      'van',
      'sports',
      'motorcycle',
      'scooter',
      'bus',
    ];

    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    const validXRoads = ROAD_COORDS.filter((r) => r >= -576 && r <= 576);
    const validZRoads = ROAD_COORDS.filter((r) => r >= -576 && r <= 448);
    while (currentTraffic < target) {
      let spot =
        currentTraffic % 3 !== 0
          ? this.findNearbyTrafficLaneSpot(px, pz, 48, 175)
          : null;
      if (!spot) {
        let x = 0;
        let z = 0;
        let alongX = true;
        let dir = 1;
        for (let tries = 0; tries < 20; tries++) {
          alongX = Math.random() > 0.5;
          const roadCoord = alongX
            ? validZRoads[Math.floor(Math.random() * validZRoads.length)]
            : validXRoads[Math.floor(Math.random() * validXRoads.length)];
          const posAlong = alongX
            ? (Math.random() - 0.5) * 1120
            : -560 + Math.random() * 990;
          dir = Math.random() > 0.5 ? 1 : -1;
          const laneOffset = dir * 4.5;
          x = alongX ? posAlong : roadCoord + laneOffset;
          z = alongX ? roadCoord - laneOffset : posAlong;
          if (
            Math.abs(x) <= 582 &&
            z >= -582 &&
            z <= 452 &&
            !isInsideCentralPark(x, z, 10) &&
            !this.isPointBlocked(x, z, 2.2)
          ) {
            break;
          }
        }
        if (
          Math.abs(x) > 582 ||
          z < -582 ||
          z > 452 ||
          isInsideCentralPark(x, z, 8) ||
          this.isPointBlocked(x, z, 2.2)
        ) {
          x = -64 - 4.5;
          z = -250;
          alongX = false;
          dir = 1;
        }
        spot = { x, z, alongX, dir };
      }

      const yaw = spot.alongX
        ? spot.dir > 0
          ? Math.PI / 2
          : -Math.PI / 2
        : spot.dir > 0
          ? 0
          : Math.PI;

      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const color =
        kind === 'taxi' || kind === 'bus'
          ? 0xfacc15
          : NPC_TRAFFIC_COLORS[Math.floor(Math.random() * NPC_TRAFFIC_COLORS.length)];

      const v = this.spawnVehicle(kind, color, spot.x, spot.z, yaw, 'traffic');
      v.aiDirX = spot.alongX ? spot.dir : 0;
      v.aiDirZ = spot.alongX ? 0 : spot.dir;
      const baseCruise =
        kind === 'bus' ? 9.5 + Math.random() * 3.5 : kind === 'sports' ? 14 + Math.random() * 5 : 11 + Math.random() * 6;
      v.cruiseSpeed = baseCruise;
      v.speed = baseCruise;
      v.honkCooldown = 4 + Math.random() * 4;
      currentTraffic++;
    }

    for (let i = this.vehicles.length - 1; i >= 0 && currentTraffic > target; i--) {
      const v = this.vehicles[i];
      if (v.role === 'traffic' && v !== this.activeVehicle) {
        this.scene.remove(v.rig.root);
        this.vehicles.splice(i, 1);
        currentTraffic--;
      }
    }
  }

  private rebalanceNpcs(): void {
    const target = this.getTargetNpcCount();
    let citizens = this.npcs.filter((n) => n.role === 'citizen').length;

    const jackets = [
      0x059669, 0xdc2626, 0x7c3aed, 0xd97706, 0x0284c7, 0xdb2777, 0x475569,
      0x14b8a6, 0xf97316, 0xf8fafc, 0x1d4ed8, 0xbe123c, 0x4f46e5, 0x65a30d,
      0x0f766e, 0xb45309, 0x9333ea, 0xe11d48, 0x334155, 0x2563eb, 0x16a34a,
      0xf59e0b, 0xec4899, 0x18181b,
    ];
    const pants = [
      0x1e293b, 0x334155, 0x18181b, 0x451a03, 0x1d4ed8,
      0x3f3f46, 0x1e3a8a, 0x57534e, 0x78350f, 0x0f172a,
    ];
    const skins = [
      0xe5ae87, 0xd69872, 0x8d5534, 0xf2c5a5, 0xc88a65,
      0x6b3e26, 0xf5d0b5, 0xa86c49,
    ];
    const hairs = [
      0x1c1613, 0x451a03, 0x92400e, 0xd97706, 0x27272a,
      0x7c2d12, 0xf59e0b, 0x52525b, 0x9ca3af,
    ];
    const personalities: NpcPersonality[] = [
      'hurried',
      'tough',
      'timid',
      'friendly',
      'athlete',
    ];
    const firstNames = [
      'Lucas Silva', 'Mariana Costa', 'Bruno Souza', 'Carla Dias', 'Pedro Alves', 'Júlia Melo',
      'Caio Mendes', 'Sofia Rocha', 'Rafael Lima', 'Camila Prado', 'Thiago Neri', 'Amanda Luz',
      'Gabriel Reis', 'Beatriz Moraes', 'Felipe Barros', 'Larissa Teixeira', 'Mateus Pinto', 'Fernanda Azevedo',
      'André Campos', 'Lívia Duarte', 'Gustavo Ribeiro', 'Isabela Freitas', 'Rodrigo Tavares', 'Letícia Nunes',
      'Daniel Gomes', 'Vitória Ramos', 'Henrique Castro', 'Natália Borges', 'Vitor Hugo', 'Clara Vieira',
      'Kevin Carter', 'Ashley Brooks', 'Marcus Cole', 'Elena Cruz', 'Noah Parker', 'Chloe Hayes',
      'Renato Farias', 'Patrícia Lopes', 'Eduardo Braga', 'Bárbara Salles', 'Igor Santana', 'Mirela Cunha',
      'Leandro Pires', 'Tatiane Viana', 'Samuel Ortiz', 'Denise Rocha', 'Wallace Santos', 'Yasmin Moura',
      'Dante Moretti', 'Rafaela Cardoso', 'Vinícius Andrade', 'Sabrina Martins',
    ];

    const usedNames = new Set(this.npcs.filter((n) => n.role === 'citizen').map((n) => n.name));
    const pickUniqueName = (idx: number): string => {
      const available = firstNames.filter((name) => !usedNames.has(name));
      const picked =
        available.length > 0
          ? available[Math.floor(Math.random() * available.length)]
          : firstNames[idx % firstNames.length];
      usedNames.add(picked);
      return picked;
    };

    const hairStyles: HairStyle[] = [
      'quiff', 'long', 'afro', 'ponytail', 'buzz', 'mohawk', 'bob', 'dreads', 'bald',
    ];
    const hatPool: HatStyle[] = [
      'none', 'none', 'cap', 'cap_back', 'beanie', 'fedora', 'bandana', 'bucket',
    ];
    const capPalette = [
      0xdc2626, 0x1e3a8a, 0x059669, 0xd97706, 0x18181b, 0x7c3aed, 0x0284c7, 0xbe123c, 0xf59e0b,
    ];
    const accessoryPalette = [
      0xdc2626, 0xfacc15, 0x0284c7, 0x10b981, 0x9333ea, 0xf43f5e, 0x1e293b, 0xf97316, 0xf8fafc,
    ];
    const bagPalette = [
      0xf43f5e, 0xfacc15, 0x3b82f6, 0x10b981, 0xa855f7, 0xf97316, 0xf8fafc, 0x18181b,
    ];

    while (citizens < target) {
      let x = 0;
      let z = 0;
      let personality = personalities[citizens % personalities.length];
      let jacketColor = jackets[Math.floor(Math.random() * jackets.length)];
      let pantsColor = pants[Math.floor(Math.random() * pants.length)];
      let hatStyle: HatStyle = hatPool[Math.floor(Math.random() * hatPool.length)];
      let hairStyle: HairStyle = hairStyles[Math.floor(Math.random() * hairStyles.length)];
      let capColor = capPalette[Math.floor(Math.random() * capPalette.length)];
      let shorts = Math.random() > 0.78;
      let hasBriefcase = false;
      let hasCap = hatStyle !== 'none';
      let hasBackpack = Math.random() > 0.76;
      let jerseyStripe = Math.random() > 0.72;
      let hasTie = false;
      let tieColor = accessoryPalette[Math.floor(Math.random() * accessoryPalette.length)];
      let hasScarf = false;
      let scarfColor = accessoryPalette[Math.floor(Math.random() * accessoryPalette.length)];
      let propItem: PropItem = 'none';
      let bagColor = bagPalette[Math.floor(Math.random() * bagPalette.length)];
      let sunglasses = Math.random() > 0.72;

      const pickCitySidewalkPoint = (midtownOnly: boolean): [number, number] => {
        for (let tries = 0; tries < 24; tries++) {
          const ix = midtownOnly
            ? 3 + Math.floor(Math.random() * 3) // blocks -128, 0, +128
            : Math.floor(Math.random() * 9);
          const iz = midtownOnly
            ? 3 + Math.floor(Math.random() * 3)
            : Math.floor(Math.random() * 8); // exclude beach row (iz === 8)
          const isParkBlock = (ix === 4 || ix === 5) && (iz === 1 || iz === 2);
          if (isParkBlock) continue;
          const bx = (ix - 4) * BLOCK_PITCH;
          const bz = (iz - 4) * BLOCK_PITCH;
          const axis = Math.random() > 0.5 ? 'x' : 'z';
          const side = Math.random() > 0.5 ? 1 : -1;
          const along = (Math.random() - 0.5) * 68; // safely inside block span, never in intersection!
          const px = axis === 'x' ? bx + along : bx + side * 47.2;
          const pz = axis === 'x' ? bz + side * 47.2 : bz + along;
          if (!isInsideCentralPark(px, pz, 8)) return [px, pz];
        }
        return [-47.2, 18];
      };

      if (citizens < 5) {
        // Beachgoers on Coney Beach in summer shorts, bucket/bandana hats & vibrant tops
        x = (Math.random() - 0.5) * 320;
        z = 548 + Math.random() * 38;
        personality = 'beachgoer';
        const beachHats: HatStyle[] = ['bucket', 'bandana', 'cap_back', 'none', 'cap'];
        hatStyle = beachHats[citizens % beachHats.length];
        hasCap = hatStyle !== 'none';
        hairStyle = (['dreads', 'afro', 'long', 'quiff', 'ponytail'] as HairStyle[])[citizens % 5];
        shorts = true;
        sunglasses = citizens % 3 !== 2;
        jacketColor = [0x06b6d4, 0xfacc15, 0xf43f5e, 0x10b981, 0xf97316][citizens % 5];
        propItem = (['skate', 'camera', 'coffee', 'headphones', 'none'] as PropItem[])[citizens % 5];
        hasBackpack = citizens === 1;
      } else if (citizens < 9) {
        // Visitors & vendors at Feirinha do Central Park (bouquets, shopping bags, cameras, scarves)
        x = (Math.random() - 0.5) * 58;
        z = -223 + (Math.random() - 0.5) * 18;
        personality = 'friendly';
        const fairHats: HatStyle[] = ['fedora', 'bucket', 'bandana', 'none'];
        hatStyle = fairHats[(citizens - 5) % fairHats.length];
        hasCap = hatStyle !== 'none';
        hairStyle = (['bob', 'afro', 'long', 'bald'] as HairStyle[])[(citizens - 5) % 4];
        propItem = (['bouquet', 'camera', 'shopping_bag', 'coffee'] as PropItem[])[(citizens - 5) % 4];
        hasScarf = citizens % 2 === 0;
        hasBackpack = citizens % 3 === 1;
      } else if (citizens < 14) {
        // Central Park runners, skaters, photographers & florists (never in the lake or fountain!)
        let px = 12;
        let pz = -320;
        for (let tries = 0; tries < 24; tries++) {
          const cx =
            PARK_FENCE_MIN_X + 7 + Math.random() * (PARK_FENCE_MAX_X - PARK_FENCE_MIN_X - 14);
          const cz =
            PARK_FENCE_MIN_Z + 7 + Math.random() * (PARK_FENCE_MAX_Z - PARK_FENCE_MIN_Z - 14);
          const inLake = Math.hypot(cx - PARK_LAKE_CX, cz - PARK_LAKE_CZ) < PARK_LAKE_RADIUS + 6;
          const inFountain = Math.hypot(cx, cz + 256) < 16;
          const inFair = Math.abs(cx) < 42 && cz > -238;
          if (!inLake && !inFountain && !inFair) {
            px = cx;
            pz = cz;
            break;
          }
        }
        x = px;
        z = pz;
        const parkIdx = citizens - 9;
        personality = parkIdx < 3 ? 'athlete' : 'friendly';
        jerseyStripe = parkIdx < 3;
        shorts = parkIdx < 3;
        const parkHats: HatStyle[] = ['cap', 'cap_back', 'none', 'beanie', 'bucket'];
        hatStyle = parkHats[parkIdx % parkHats.length];
        hasCap = hatStyle !== 'none';
        hairStyle = (['ponytail', 'dreads', 'mohawk', 'bob', 'afro'] as HairStyle[])[parkIdx % 5];
        propItem = (['headphones', 'skate', 'bouquet', 'camera', 'coffee'] as PropItem[])[parkIdx % 5];
        hasBackpack = parkIdx === 3;
        hasScarf = parkIdx === 2;
      } else if (citizens < 20) {
        // Midtown Executives strictly on raised block sidewalks (ties, fedoras, briefcases, coffee)
        [x, z] = pickCitySidewalkPoint(true);
        const execIdx = citizens - 14;
        personality = 'hurried';
        jacketColor = [0x1e293b, 0x334155, 0x27272a, 0x312e81, 0x3f3f46, 0x172554][execIdx % 6];
        pantsColor = 0x0f172a;
        hatStyle = execIdx % 3 === 0 ? 'fedora' : 'none';
        hasCap = hatStyle !== 'none';
        hairStyle = (['quiff', 'bob', 'buzz', 'bald', 'ponytail', 'long'] as HairStyle[])[execIdx % 6];
        hasTie = execIdx % 2 === 0;
        hasScarf = execIdx % 2 === 1;
        hasBriefcase = execIdx < 4;
        propItem = execIdx >= 3 ? 'coffee' : 'none';
        hasBackpack = false;
        shorts = false;
        jerseyStripe = false;
        sunglasses = execIdx % 2 === 0;
      } else {
        // Varied City Sidewalk Pedestrians with distinct archetypes (skater, shopper, tourist, worker, artist)
        [x, z] = pickCitySidewalkPoint(false);
        const arch = citizens % 5;
        if (arch === 0) {
          // Shopper with scarf & colorful bag
          hatStyle = Math.random() > 0.65 ? 'beanie' : 'none';
          hasCap = hatStyle !== 'none';
          hairStyle = Math.random() > 0.5 ? 'bob' : 'long';
          hasScarf = true;
          hasBackpack = false;
          propItem = 'shopping_bag';
          shorts = false;
          jerseyStripe = false;
        } else if (arch === 1) {
          // Street skater / DJ with headphones or skateboard
          const streetHats: HatStyle[] = ['cap_back', 'beanie', 'none'];
          hatStyle = streetHats[Math.floor(Math.random() * streetHats.length)];
          hasCap = hatStyle !== 'none';
          hairStyle = (['mohawk', 'dreads', 'afro'] as HairStyle[])[citizens % 3];
          propItem = Math.random() > 0.45 ? 'skate' : 'headphones';
          sunglasses = Math.random() > 0.4;
          jerseyStripe = true;
        } else if (arch === 2) {
          // Tourist with bucket hat, backpack & camera
          hatStyle = 'bucket';
          hasCap = true;
          hasBackpack = true;
          propItem = 'camera';
          shorts = true;
          sunglasses = true;
        } else if (arch === 3) {
          // Worker / cyclist with bandana & coffee
          hatStyle = 'bandana';
          hasCap = true;
          hairStyle = Math.random() > 0.5 ? 'bald' : 'buzz';
          propItem = 'coffee';
          hasBriefcase = false;
        } else {
          // Romantic / bohemian with bouquet or coffee & scarf
          hatStyle = Math.random() > 0.55 ? 'fedora' : 'none';
          hasCap = hatStyle !== 'none';
          hasScarf = true;
          propItem = Math.random() > 0.5 ? 'bouquet' : 'coffee';
          hairStyle = (['afro', 'ponytail', 'quiff', 'long'] as HairStyle[])[citizens % 4];
        }
      }

      const walkZone: WorldNpc['walkZone'] =
        citizens < 5
          ? 'beach'
          : citizens < 9
            ? 'fair'
            : citizens < 14
              ? 'park'
              : 'sidewalk';

      const npc = this.spawnCustomNpc({
        name: pickUniqueName(citizens),
        role: 'citizen',
        personality,
        x,
        z,
        jacketColor,
        pantsColor,
        skinColor: skins[Math.floor(Math.random() * skins.length)],
        hairColor: hairs[Math.floor(Math.random() * hairs.length)],
        capColor,
        hasCap,
        hairStyle,
        hatStyle,
        shorts,
        hasBriefcase,
        hasBackpack,
        jerseyStripe,
        sunglasses,
        hasTie,
        tieColor,
        hasScarf,
        scarfColor,
        propItem,
        bagColor,
        scaleY: 0.9 + Math.random() * 0.2,
        scaleXZ: 0.92 + Math.random() * 0.16,
      });
      npc.walkZone = walkZone;
      npc.idlePhase = Math.random() * Math.PI * 2;
      npc.chatting = false;
      npc.reactionPose = 'neutral';
      const idleRoll = Math.random();
      if (walkZone === 'sidewalk') {
        const nearX = ROAD_COORDS.reduce((best, r) =>
          Math.abs(r - x) < Math.abs(best - x) ? r : best,
        );
        const nearZ = ROAD_COORDS.reduce((best, r) =>
          Math.abs(r - z) < Math.abs(best - z) ? r : best,
        );
        if (Math.abs(x - nearX) <= Math.abs(z - nearZ)) {
          npc.walkAxis = 'z';
          const side = x >= nearX ? 1 : -1;
          npc.walkLane = nearX + side * 16.8;
          npc.x = npc.walkLane;
          npc.idleFaceYaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        } else {
          npc.walkAxis = 'x';
          const side = z >= nearZ ? 1 : -1;
          npc.walkLane = nearZ + side * 16.8;
          npc.z = npc.walkLane;
          npc.idleFaceYaw = side > 0 ? Math.PI : 0;
        }
        npc.walkDir = Math.random() > 0.5 ? 1 : -1;
        if (idleRoll < 0.22 && personality !== 'athlete') {
          npc.idleBehavior = 'phone';
          npc.idleTimer = 14 + Math.random() * 18;
          npc.yaw = Math.random() * Math.PI * 2;
        } else if (idleRoll < 0.42 && personality !== 'athlete') {
          npc.idleBehavior = 'look_street';
          npc.idleTimer = 14 + Math.random() * 18;
          npc.yaw = npc.idleFaceYaw;
        } else {
          npc.idleBehavior = 'none';
          npc.idleTimer = 10 + Math.random() * 14;
          npc.yaw =
            npc.walkAxis === 'x'
              ? npc.walkDir > 0
                ? Math.PI / 2
                : -Math.PI / 2
              : npc.walkDir > 0
                ? 0
                : Math.PI;
        }
        npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
        npc.rig.root.rotation.y = npc.yaw;
      } else {
        if (idleRoll < 0.26 && personality !== 'athlete') {
          npc.idleBehavior = 'phone';
          npc.idleTimer = 12 + Math.random() * 16;
        } else if (idleRoll < 0.40 && personality !== 'athlete') {
          npc.idleBehavior = 'look_street';
          npc.idleTimer = 12 + Math.random() * 16;
          npc.idleFaceYaw = npc.yaw;
        } else {
          npc.idleBehavior = 'none';
          npc.idleTimer = 12 + Math.random() * 16;
        }
      }
      citizens++;
    }

    for (let i = this.npcs.length - 1; i >= 0 && citizens > target; i--) {
      if (this.npcs[i].role === 'citizen') {
        this.scene.remove(this.npcs[i].rig.root);
        this.npcs.splice(i, 1);
        citizens--;
      }
    }
  }

  private spawnCustomNpc(opts: {
    name: string;
    role: WorldNpc['role'];
    personality: NpcPersonality;
    x: number;
    z: number;
    jacketColor: number;
    pantsColor: number;
    skinColor: number;
    hairColor: number;
    capColor?: number;
    hasCap: boolean;
    hairStyle?: HairStyle;
    hatStyle?: HatStyle;
    shorts?: boolean;
    hasBriefcase?: boolean;
    isCop?: boolean;
    hasBackpack?: boolean;
    jerseyStripe?: boolean;
    sunglasses?: boolean;
    hasTie?: boolean;
    tieColor?: number;
    hasScarf?: boolean;
    scarfColor?: number;
    propItem?: PropItem;
    bagColor?: number;
    scaleY?: number;
    scaleXZ?: number;
    missionId?: string;
    faceIdx?: number;
  }): WorldNpc {
    const faceIdx =
      opts.faceIdx !== undefined && opts.faceIdx >= 0 && opts.faceIdx < this.textures.npcFaces.length
        ? opts.faceIdx
        : Math.floor(Math.random() * this.textures.npcFaces.length);
    const hairStyle: HairStyle = opts.hairStyle ?? 'quiff';
    const hatStyle: HatStyle = opts.hatStyle ?? (opts.hasCap ? 'cap' : 'none');
    const capColor = opts.isCop ? 0x1e3a8a : opts.capColor ?? 0xd97706;
    const rig = createCharacterModel(
      this.textures.contactShadow,
      opts.isCop ? this.textures.copFace : this.textures.npcFaces[faceIdx],
      this.settings.tier,
      {
        jacketColor: opts.jacketColor,
        shirtColor: opts.isCop ? 0x1e40af : 0xf8fafc,
        pantsColor: opts.pantsColor,
        capColor,
        skinColor: opts.skinColor,
        hairColor: opts.hairColor,
        hasCap: opts.hasCap,
        hairStyle,
        hatStyle,
        shorts: Boolean(opts.shorts),
        hasBriefcase: Boolean(opts.hasBriefcase),
        isCop: opts.isCop,
        hasBackpack: opts.hasBackpack,
        jerseyStripe: opts.jerseyStripe,
        sunglasses: opts.sunglasses,
        hasTie: opts.hasTie,
        tieColor: opts.tieColor,
        hasScarf: opts.hasScarf,
        scarfColor: opts.scarfColor,
        propItem: opts.propItem,
        bagColor: opts.bagColor,
        scaleY: opts.scaleY ?? 1,
        scaleXZ: opts.scaleXZ ?? 1,
      },
    );

    const yaw = Math.random() * Math.PI * 2;
    rig.root.position.set(
      opts.x,
      opts.role === 'interior_clerk' ? 0 : getGroundHeight(opts.x, opts.z),
      opts.z,
    );
    rig.root.rotation.y = yaw;
    rig.root.visible =
      opts.role === 'interior_clerk'
        ? true
        : this.currentInterior === null;

    if (opts.role !== 'interior_clerk') {
      this.scene.add(rig.root);
    }

    const npc: WorldNpc = {
      id: `npc-${this.entitySeq++}`,
      name: opts.name,
      role: opts.role,
      personality: opts.personality,
      rig,
      x: opts.x,
      z: opts.z,
      yaw,
      hp: opts.isCop ? 95 : 65,
      maxHp: opts.isCop ? 95 : 65,
      walkPhase: Math.random() * 6,
      aiState:
        opts.role === 'mission' || opts.role === 'interior_clerk'
          ? 'stationary'
          : opts.role === 'cop'
            ? 'hostile'
            : 'wander',
      aiTimer: 1 + Math.random() * 3,
      attackCooldown: 0,
      hitCooldown: 0,
      jacketColor: opts.jacketColor,
      pantsColor: opts.pantsColor,
      skinColor: opts.skinColor,
      hairColor: opts.hairColor,
      capColor,
      faceIdx,
      hasCap: opts.hasCap,
      hairStyle,
      hatStyle,
      shorts: Boolean(opts.shorts),
      hasBriefcase: Boolean(opts.hasBriefcase),
      hasBackpack: Boolean(opts.hasBackpack),
      jerseyStripe: Boolean(opts.jerseyStripe),
      sunglasses: Boolean(opts.sunglasses),
      hasTie: Boolean(opts.hasTie),
      tieColor: opts.tieColor,
      hasScarf: Boolean(opts.hasScarf),
      scarfColor: opts.scarfColor,
      propItem: opts.propItem ?? 'none',
      bagColor: opts.bagColor,
      scaleY: opts.scaleY ?? 1,
      scaleXZ: opts.scaleXZ ?? 1,
      missionId: opts.missionId,
      idleBehavior: 'none',
      idleTimer: 10 + Math.random() * 14,
      idlePhase: Math.random() * Math.PI * 2,
      chatting: false,
      reactionPose: 'neutral',
    };

    if (opts.role !== 'interior_clerk') {
      this.npcs.push(npc);
    }
    return npc;
  }

  private spawnVehicle(
    kind: VehicleKind,
    colorHex: number,
    x: number,
    z: number,
    yaw: number,
    role: WorldVehicle['role'],
  ): WorldVehicle {
    // Guarantee mission, target, enemy, ally, and parked cars never spawn inside a building!
    if (
      role === 'story_target' ||
      role === 'story_enemy' ||
      role === 'story_ally' ||
      role === 'story_racer' ||
      role === 'suspect' ||
      role === 'police' ||
      role === 'traffic'
    ) {
      const safe = this.findClearSpawnPoint(x, z, kind === 'bus' || kind === 'firetruck' ? 2.6 : 2.1, true);
      x = safe.x;
      z = safe.z;
    }
    const stats = getVehicleStats(kind);
    // ~40% of standard civilian traffic cars use a lighter 2-door flat-glass build for FPS & variety
    const simpleEligible =
      role === 'traffic' &&
      (kind === 'sedan' ||
        kind === 'hatch' ||
        kind === 'taxi' ||
        kind === 'muscle' ||
        kind === 'suv');
    const simpleLod = simpleEligible && this.entitySeq % 5 < 2;
    const rig = createVehicleModel(
      kind,
      colorHex,
      this.textures.contactShadow,
      this.settings.tier,
      false,
      this.textures.lightGlow,
      simpleLod,
    );
    if (rig.riderGroup) {
      rig.riderGroup.visible = role === 'traffic' || role === 'suspect';
    }
    rig.root.position.set(x, getGroundHeight(x, z), z);
    rig.root.rotation.y = yaw;
    rig.root.visible = this.currentInterior === null;
    this.scene.add(rig.root);

    const v: WorldVehicle = {
      id: `veh-${this.entitySeq++}`,
      kind,
      name: stats.name,
      colorHex,
      rig,
      simpleLod,
      x,
      z,
      yaw,
      speed: 0,
      steerAngle: 0,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      maxSpeed: stats.maxSpeed,
      accel: stats.accel,
      handling: stats.handling,
      role,
      aiDirX: 0,
      aiDirZ: 1,
      aiTurnCooldown: 2,
      stolenByPlayer: role === 'player_owned',
      cruiseSpeed: role === 'traffic' ? 13 : role === 'cash_truck' ? 12 : 16,
      honkCooldown: 3.5,
    };
    this.vehicles.push(v);
    return v;
  }

  // ==================== ENTERABLE INTERIORS ====================
  private enterInterior(id: InteriorId, silent = false): void {
    if (this.activeVehicle) this.exitCurrentVehicle();
    if (!this.currentInterior && !silent) {
      this.outdoorSave = { x: this.bobX, z: this.bobZ, yaw: this.bobYaw };
    } else if (id.startsWith('house_')) {
      const home = HOUSE_CATALOG.find((h) => h.id === id) ?? HOUSE_CATALOG[0];
      this.outdoorSave = { x: home.x, z: home.doorZ + 4, yaw: 0 };
    }
    this.currentInterior = id;
    this.streetChatTarget = null;

    if (this.cityBuild) this.cityBuild.group.visible = false;
    for (const pl of this.nightLampLights) {
      pl.intensity = 0;
      pl.visible = false;
    }
    this.volumetricGroup.visible = false;
    this.skyDome.visible = false;
    this.sunDiscMesh.visible = false;
    this.moonDiscMesh.visible = false;
    for (const m of this.missionMarkers) m.visible = false;
    for (const v of this.vehicles) v.rig.root.visible = false;
    for (const n of this.npcs) n.rig.root.visible = false;
    this.jobBeacon.visible = false;
    this.gpsBeacon.visible = false;
    this.storyBeacon.visible = false;
    this.storyRing.visible = false;
    this.fireHazardGroup.visible = false;
    this.particleInstanced.visible = false;
    this.speedStreaksMesh.visible = false;
    this.scene.background = new THREE.Color(id.startsWith('house_') ? 0x1e293b : 0x0b0f18);

    if (this.interiorBuild) {
      this.scene.remove(this.interiorBuild.group);
      this.interiorBuild.disposables.forEach((d) => d.dispose());
    }
    const brandBorough = getOuterBoroughId(this.outdoorSave.x, this.outdoorSave.z);
    const shopBrand = getBoroughShopBrand(id, brandBorough);
    this.interiorBuild = buildShopInterior(id, this.textures, this.settings.tier, brandBorough);
    this.scene.add(this.interiorBuild.group);

    if (id === 'prison') {
      this.prisonTasksDone = [];
      this.pistolEquipped = false;
      this.bobRig.pistolMesh.visible = false;
    }

    const clerkMeta: Partial<
      Record<
        InteriorId,
        { name: string; jacket: number; cap: boolean; cop?: boolean; missionId?: string }
      >
    > = {
      burger: {
        name: shopBrand?.clerkName ?? 'Chefe Carlos',
        jacket: shopBrand?.clerkJacket ?? 0xdc2626,
        cap: shopBrand?.clerkCap ?? true,
        missionId: brandBorough === 'manhattan' ? 'mission_carlos' : undefined,
      },
      clothes: {
        name: shopBrand?.clerkName ?? 'Vendedora Stella',
        jacket: shopBrand?.clerkJacket ?? 0xec4899,
        cap: shopBrand?.clerkCap ?? false,
        missionId: brandBorough === 'manhattan' ? 'mission_stella' : undefined,
      },
      dealer: { name: 'Vendedor Rick', jacket: 0xfacc15, cap: false },
      market: { name: 'Atendente Júnior', jacket: 0x10b981, cap: true },
      sports_shop: { name: 'Vendedora Bia', jacket: 0x38bdf8, cap: false },
      gun_shop: { name: 'Atendente Max', jacket: 0x7f1d1d, cap: true },
      bank: { name: 'Gerente Arthur', jacket: 0x1e293b, cap: false },
      garage: { name: 'Mecânico Leo', jacket: 0x0284c7, cap: true },
      prison: { name: 'Guarda Johnson', jacket: 0x1e3a8a, cap: true, cop: true },
      police_station: {
        name: shopBrand?.clerkName ?? 'Oficial Ramirez',
        jacket: shopBrand?.clerkJacket ?? 0x1e3a8a,
        cap: true,
        cop: true,
        missionId: brandBorough === 'manhattan' ? 'mission_ramirez' : undefined,
      },
      fire_station: { name: 'Capitão Torres', jacket: 0x18181b, cap: true, missionId: 'mission_torres' },
    };
    const meta = clerkMeta[id];
    if (meta) {
      this.interiorClerk = this.spawnCustomNpc({
        name: meta.name,
        role: 'interior_clerk',
        personality: 'friendly',
        x: this.interiorBuild.npcPos.x,
        z: this.interiorBuild.npcPos.z,
        jacketColor: meta.jacket,
        pantsColor: 0x1e293b,
        skinColor: 0xd69872,
        hairColor: 0x1c1613,
        hasCap: meta.cap,
        isCop: meta.cop,
        missionId: meta.missionId,
      });
      this.interiorClerk.rig.root.rotation.y = id === 'prison' ? Math.PI : 0;
      this.interiorBuild.group.add(this.interiorClerk.rig.root);
    } else {
      this.interiorClerk = null;
    }

    if (id === 'prison') {
      this.bobX = 0;
      this.bobZ = -0.8;
      this.bobYaw = 0;
      this.camYaw = Math.PI;
    } else {
      this.bobX = 0;
      this.bobZ = id.startsWith('house_') ? 4.4 : 5.2;
      this.bobYaw = Math.PI;
      this.camYaw = 0;
    }
    this.bobRig.root.scale.setScalar(1);
    this.bobRig.root.position.set(this.bobX, 0, this.bobZ);
    this.bobRig.root.rotation.y = this.bobYaw;

    if (!silent) {
      cityAudio.playCarEnter();
      const houseEntry = HOUSE_CATALOG.find((h) => h.id === id);
      const names: Partial<Record<InteriorId, string>> = {
        burger: shopBrand?.toast ?? "Entrou na Hamburgueria Mc'Junior's!",
        clothes: shopBrand?.toast ?? 'Entrou na Loja de Roupas 5ª Av!',
        dealer: 'Entrou na Concessionária NYC!',
        market: 'Entrou no Mercado 24H NYC!',
        sports_shop: 'Entrou na Loja Esportes & Tech!',
        gun_shop: 'Entrou na Loja de Armas NYC (Pistola & Colete)!',
        bank: 'Entrou no Banco de Nova York!',
        garage: 'Entrou na Super Cars Zone!',
        prison: 'Você foi levado para a Prisão de Nova York!',
        police_station: shopBrand?.toast ?? 'Entrou na Delegacia NYPD!',
        fire_station: 'Entrou no Corpo de Bombeiros FDNY!',
      };
      this.showToast(houseEntry ? `Entrou em casa: ${houseEntry.name}!` : names[id] ?? 'Entrou no local.');
    }
    this.syncHud();
  }

  public exitInterior(): void {
    if (!this.currentInterior) return;
    if (this.currentInterior === 'prison' && this.prisonTasksDone.length < 5) {
      this.showToast('Cumpra as 5 missões da prisão ou pague $1.200 de fiança ao Guarda!');
      return;
    }
    if (this.interiorBuild) {
      this.scene.remove(this.interiorBuild.group);
      this.interiorBuild.disposables.forEach((d) => d.dispose());
      this.interiorBuild = null;
    }
    this.interiorClerk = null;
    this.currentInterior = null;

    if (this.cityBuild) this.cityBuild.group.visible = true;
    this.volumetricGroup.visible = this.settings.tier !== 'low';
    this.skyDome.visible = true;
    this.sunDiscMesh.visible = true;
    this.moonDiscMesh.visible = true;
    for (const m of this.missionMarkers) m.visible = true;
    for (const v of this.vehicles) v.rig.root.visible = true;
    for (const n of this.npcs) n.rig.root.visible = true;
    if (this.activeJob) {
      this.updateJobBeacon();
      if (this.activeJob.type === 'firefighter') {
        this.fireHazardGroup.visible = true;
      }
    }
    if (this.gpsWaypoint) this.gpsBeacon.visible = true;
    if (!this.storyCompleted) {
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
    }
    this.particleInstanced.visible = true;
    this.updateDayNightCycle(0);

    this.bobX = this.outdoorSave.x;
    this.bobZ = this.outdoorSave.z;
    this.bobYaw = this.outdoorSave.yaw;
    this.camYaw = this.bobYaw + Math.PI;
    this.bobRig.root.scale.setScalar(1);
    this.bobRig.root.position.set(this.bobX, getGroundHeight(this.bobX, this.bobZ), this.bobZ);
    this.bobRig.root.rotation.y = this.bobYaw;
    this.cityBuild?.updateStreaming(this.bobX, this.bobZ, this.getStreamRadius(), 2, 0, 0, 0);

    cityAudio.playCarEnter();
    this.showToast('Saiu pela porta para as ruas de Nova York.');
    this.syncHud();
  }

  // ==================== PUBLIC ACTIONS ====================
  public getActiveSlotId(): SaveSlotId {
    return this.activeSlotId;
  }

  public selectSaveSlot(slotId: SaveSlotId, isNewGame: boolean): void {
    // Clear any transient states from a prior session/slot
    if (this.currentInterior) this.exitInterior();
    if (this.activeVehicle) this.exitCurrentVehicle();
    this.clearStoryEntities();
    this.activeJob = null;
    this.gpsWaypoint = null;
    this.wantedStars = 0;
    this.policeDispatchTimer = 0;
    this.policeInSight = false;
    this.evadeTimer = 0;
    this.prisonTasksDone = [];
    this.activeCutscene = null;
    this.storyFollowupLine = null;
    this.storyLiveHint = undefined;
    this.bobHp = 100;
    this.bobMaxHp = 100;
    this.pistolEquipped = false;
    this.busted = false;

    const existing = !isNewGame ? loadSaveSlot(slotId) : null;
    const startingFresh = isNewGame || !existing;
    const slotData = startingFresh ? createAndSaveNewSlot(slotId) : existing;

    this.activeSlotId = slotId;
    this.hasActiveSlotLoaded = true;
    setActiveSlotId(slotId);
    this.applySaveSlotData(slotData);
    if (startingFresh) {
      this.targetTrafficCount = 12 + Math.floor(Math.random() * 4);
      this.rebalanceTrafficCount();
    }

    // Rebuild Bob's rig so outfit matches the selected slot immediately
    const bobVis = this.bobRig ? this.bobRig.root.visible : true;
    if (this.bobRig) this.scene.remove(this.bobRig.root);
    this.bobRig = this.buildBobRig(this.settings.tier);
    this.bobRig.root.visible = bobVis;
    this.bobRig.pistolMesh.visible = false;
    this.scene.add(this.bobRig.root);

    this.savePersistence();
    this.startGame(
      startingFresh
        ? {
            isNewGame: true,
            slotId,
          }
        : {
            isNewGame: false,
            slotId,
          },
    );
  }

  public startGame(slotCtx?: { isNewGame: boolean; slotId: SaveSlotId }): void {
    cityAudio.unlock();
    if (!this.hasActiveSlotLoaded) {
      const slotData = createAndSaveNewSlot(this.activeSlotId);
      this.hasActiveSlotLoaded = true;
      this.applySaveSlotData(slotData);
      slotCtx = { isNewGame: true, slotId: this.activeSlotId };
    }
    this.titleOrbitMode = false;
    this.paused = false;
    this.busted = false;
    const home = HOUSE_CATALOG.find((h) => h.id === this.activeHomeId) ?? HOUSE_CATALOG[0];
    this.outdoorSave = { x: home.x, z: home.doorZ + 4, yaw: 0 };
    this.cityBuild?.updateStreaming(home.x, home.doorZ, this.getStreamRadius(), 2, 0, 0, 0);
    this.enterInterior(home.id, true);
    this.syncHud();
  }

  public returnToTitle(): void {
    this.savePersistence();
    this.clearStoryEntities();
    this.activeCutscene = null;
    if (this.currentInterior) this.exitInterior();
    this.titleOrbitMode = true;
    this.paused = false;
    this.keys.clear();
    this.isDraggingCam = false;
    this.releasePointerLock();
  }

  public restartStory(): void {
    this.clearStoryEntities();
    this.storyChapterIndex = 0;
    this.storyStage = 0;
    this.storyCompleted = false;
    this.storyElapsedSec = 0;
    this.storyFollowupLine = null;
    this.storyLiveHint = undefined;
    this.savePersistence();
    if (!this.currentInterior) {
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
    }
    this.showToast('Campanha reiniciada! Vá até o farol dourado da Missão 1.');
    const ch = STORY_CHAPTERS[0];
    this.showSubtitle('Bob', ch.shortObjectiveStart, 'neutral', 6);
    this.syncHud();
  }

  private clearStoryEntities(): void {
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      if (this.npcs[i].role === 'mission_enemy' || this.npcs[i].role === 'mission_ally') {
        this.scene.remove(this.npcs[i].rig.root);
        this.npcs.splice(i, 1);
      }
    }
    this.storyEnemyIds.clear();
    this.storyAllyNpc = null;

    const removeCar = (veh: WorldVehicle | null) => {
      if (!veh) return;
      if (this.activeVehicle === veh) return;
      this.scene.remove(veh.rig.root);
      const idx = this.vehicles.indexOf(veh);
      if (idx >= 0) this.vehicles.splice(idx, 1);
    };
    if (this.storyTargetVehicle && (this.storyTargetVehicle.role === 'story_enemy' || this.storyTargetVehicle.role === 'story_ally' || this.storyTargetVehicle.role === 'story_target')) {
      removeCar(this.storyTargetVehicle);
    }
    this.storyTargetVehicle = null;
    for (const ec of this.storyEscortCars) removeCar(ec);
    this.storyEscortCars = [];

    for (const p of this.storyProps) {
      this.scene.remove(p.mesh);
    }
    this.storyProps = [];
    this.storyTimeLeft = 0;
    this.storySurviveLeft = 0;
    this.storyWave = 1;
    this.storyTotalWaves = 1;
    this.storyKills = 0;
    this.storyKillsGoal = 0;
    this.storyRocketMode = false;
    this.storyPropCollected = false;
    this.storyAlerted = false;
    this.storyRaceCheckpoint = 0;
    this.storyRaceRivalProgress = [];
    this.storyRaceRivalWp = [];
    if (this.storyRaceGate) {
      this.scene.remove(this.storyRaceGate);
      this.storyRaceGate = null;
    }
    if (this.storyRaceFinishLine) {
      this.scene.remove(this.storyRaceFinishLine);
      this.storyRaceFinishLine = null;
    }
    for (const g of this.storyRaceCheckpointGates) {
      this.scene.remove(g);
    }
    this.storyRaceCheckpointGates = [];
    this.storyRaceGateIsFinish = false;
    this.storyLiveHint = undefined;
    if (this.storyWeaponBackup !== null) {
      this.hasPistol = this.storyWeaponBackup;
      this.storyWeaponBackup = null;
    }
  }

  private createRaceGateMesh(isFinish: boolean): THREE.Group {
    const group = new THREE.Group();
    const accent = 0xfacc15; // Always vivid yellow so finish line and checkpoints pop clearly!
    const pillarMat = new THREE.MeshBasicMaterial({
      color: accent,
      fog: false,
    });
    const darkMat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      fog: false,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      fog: false,
    });

    const halfSpan = 10.2;
    const pillarH = isFinish ? 12.5 : 10.5;
    const pillarGeo = new THREE.BoxGeometry(1.3, pillarH, 1.3);
    const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
    leftPillar.position.set(-halfSpan, pillarH / 2, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
    rightPillar.position.set(halfSpan, pillarH / 2, 0);
    group.add(leftPillar, rightPillar);

    // Overhead banner: bold yellow/black checkered arch on finish line, solid bright yellow stripe on checkpoints
    const totalW = halfSpan * 2 + 1.3;
    const segCount = 12;
    const segW = totalW / segCount;
    const segGeo = new THREE.BoxGeometry(segW, 1.25, 1.35);
    for (let i = 0; i < segCount; i++) {
      const sx = -totalW / 2 + segW * (i + 0.5);
      const topTile = new THREE.Mesh(
        segGeo,
        isFinish ? (i % 2 === 0 ? pillarMat : darkMat) : (i % 2 === 0 ? glowMat : pillarMat),
      );
      topTile.position.set(sx, pillarH - 0.62, 0);
      const botTile = new THREE.Mesh(
        segGeo,
        isFinish ? (i % 2 === 1 ? pillarMat : darkMat) : darkMat,
      );
      botTile.position.set(sx, pillarH - 1.88, 0);
      group.add(topTile, botTile);
    }

    // Floating rotating yellow diamond above the arch so it is visible across the entire city
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(isFinish ? 2.4 : 1.9, 0),
      new THREE.MeshBasicMaterial({ color: accent, fog: false }),
    );
    diamond.position.set(0, pillarH + 3.4, 0);
    diamond.name = 'raceGateDiamond';
    group.add(diamond);

    // Thick glowing painted yellow line across the entire road surface
    const stripGeo = new THREE.PlaneGeometry(totalW, isFinish ? 3.8 : 2.5);
    const stripMat = new THREE.MeshBasicMaterial({
      color: isFinish ? 0xfacc15 : 0xfde047,
      transparent: true,
      opacity: isFinish ? 0.94 : 0.78,
      side: THREE.DoubleSide,
      fog: false,
    });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.24;
    group.add(strip);

    // Wide pulsing ground ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(8.6, 10.6, 36),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: isFinish ? 0.85 : 0.68,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22;
    ring.name = 'raceGateRing';
    group.add(ring);

    return group;
  }

  private ensureRaceFinishLine(ch: StoryChapter): void {
    const wps = ch.extraTargets ?? [ch.finish];
    const finishPt = ch.finish;
    const prevPt = wps.length >= 2 ? wps[wps.length - 2] : ch.start;
    if (!this.storyRaceFinishLine) {
      this.storyRaceFinishLine = this.createRaceGateMesh(true);
      this.scene.add(this.storyRaceFinishLine);
    }
    this.storyRaceFinishLine.visible = true;
    const gy = getGroundHeight(finishPt.x, finishPt.z);
    this.storyRaceFinishLine.position.set(finishPt.x, gy, finishPt.z);
    const approachYaw = Math.atan2(finishPt.x - prevPt.x, finishPt.z - prevPt.z);
    this.storyRaceFinishLine.rotation.y = approachYaw;
    const diamond = this.storyRaceFinishLine.getObjectByName('raceGateDiamond');
    if (diamond) {
      diamond.rotation.y = this.elapsed * 2.4;
      diamond.position.y = 15.9 + Math.sin(this.elapsed * 3.6) * 0.7;
    }
    const ring = this.storyRaceFinishLine.getObjectByName('raceGateRing');
    if (ring) {
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.09;
      ring.scale.set(pulse, pulse, 1);
    }
  }

  private updateRaceGate(
    x: number,
    z: number,
    fromX: number,
    fromZ: number,
    isFinish: boolean,
  ): void {
    if (!this.storyRaceGate || this.storyRaceGateIsFinish !== isFinish) {
      if (this.storyRaceGate) {
        this.scene.remove(this.storyRaceGate);
      }
      this.storyRaceGate = this.createRaceGateMesh(isFinish);
      this.storyRaceGateIsFinish = isFinish;
      this.scene.add(this.storyRaceGate);
    }
    this.storyRaceGate.visible = true;
    const gy = getGroundHeight(x, z);
    this.storyRaceGate.position.set(x, gy, z);
    const approachYaw = Math.atan2(x - fromX, z - fromZ);
    this.storyRaceGate.rotation.y = approachYaw;
    const diamond = this.storyRaceGate.getObjectByName('raceGateDiamond');
    if (diamond) {
      diamond.rotation.y = this.elapsed * 2.6;
      diamond.position.y = 14.7 + Math.sin(this.elapsed * 3.8) * 0.65;
    }
    const ring = this.storyRaceGate.getObjectByName('raceGateRing');
    if (ring) {
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.08;
      ring.scale.set(pulse, pulse, 1);
    }
  }

  private spawnStoryEnemy(
    x: number,
    z: number,
    hp: number,
    damage: number,
    isBoss = false,
    bossName?: string,
  ): WorldNpc {
    const safe = this.findClearSpawnPoint(x, z, 0.9, false);
    const npc = this.spawnCustomNpc({
      name: isBoss ? (bossName ?? 'Chefe Rival') : 'Capanga Rival',
      role: 'mission_enemy',
      personality: 'tough',
      x: safe.x,
      z: safe.z,
      jacketColor: isBoss ? 0x7f1d1d : 0x1f2937,
      pantsColor: 0x090d16,
      skinColor: isBoss ? 0xc88a65 : 0xd69872,
      hairColor: 0x18181b,
      capColor: isBoss ? 0xfacc15 : 0x991b1b,
      hasCap: !isBoss,
      hatStyle: isBoss ? 'fedora' : Math.random() > 0.5 ? 'beanie' : 'none',
      sunglasses: true,
      jerseyStripe: isBoss,
      scaleY: isBoss ? 1.18 : 1.0 + Math.random() * 0.08,
      scaleXZ: isBoss ? 1.2 : 1.02,
    });
    npc.hp = Math.round(hp * 0.85);
    npc.maxHp = npc.hp;
    npc.aiState = 'hostile';
    npc.storyDamage = Math.min(9, Math.max(4, Math.round(damage * 0.55)));
    npc.isBoss = isBoss;
    npc.rig.pistolMesh.visible = true;
    npc.attackCooldown = 1.4 + Math.random() * 0.9;
    this.storyEnemyIds.add(npc.id);
    return npc;
  }

  private spawnStoryProp(
    kind: StoryPropKind | 'briefcase',
    x: number,
    z: number,
    label: string,
    hp = 100,
  ): void {
    const safeProp = this.findClearSpawnPoint(x, z, 1.4, false);
    x = safeProp.x;
    z = safeProp.z;
    const group = new THREE.Group();
    const gy = getGroundHeight(x, z);
    let rotor: THREE.Object3D | undefined;

    if (kind === 'briefcase') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.65, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25, emissive: 0xb45309, emissiveIntensity: 0.45 }),
      );
      box.position.y = 1.45;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      group.add(box, ring);
    } else if (kind === 'vault') {
      const safe = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.8, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 }),
      );
      safe.position.y = 0.9;
      const gold = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.35, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2, emissive: 0x92400e, emissiveIntensity: 0.5 }),
      );
      gold.position.y = 2.05;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.8, 2.3, 24),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      group.add(safe, gold, ring);
    } else if (kind === 'bomb_car') {
      const carRig = createVehicleModel('muscle', 0x7f1d1d, this.textures.contactShadow, this.settings.tier, false);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      );
      beacon.position.y = 2.15;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.1, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      group.add(carRig.root, beacon, ring);
    } else if (kind === 'antenna') {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 11, 8),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.35 }),
      );
      pole.position.y = 5.5;
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      );
      dish.position.y = 11.4;
      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 2.8, 24),
        new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.18;
      group.add(pole, dish, baseRing);
    } else if (kind === 'computer') {
      const rack = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 2.4, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.4 }),
      );
      rack.position.y = 1.2;
      const scr = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.55, 1.16),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      scr.position.y = 1.55;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 2.0, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      group.add(rack, scr, ring);
    } else if (kind === 'heli') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.1, 6.2),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.25 }),
      );
      body.position.y = 2.1;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.1, 2.0),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      glass.position.set(0, 2.25, 2.5);
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.7, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.4 }),
      );
      tail.position.set(0, 2.2, -5.0);
      const rotorGrp = new THREE.Group();
      rotorGrp.position.y = 3.55;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.12, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 10.5), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      rotorGrp.add(b1, b2);
      rotor = rotorGrp;
      group.add(body, glass, tail, rotorGrp);
    } else if (kind === 'boat') {
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.1, 8.2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 }),
      );
      hull.position.y = 0.6;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.8, 3.0),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.3 }),
      );
      trim.position.set(0, 1.35, -0.5);
      group.add(hull, trim);
    } else if (kind === 'yacht') {
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 3.2, 24),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.15 }),
      );
      hull.position.y = 1.4;
      const deck2 = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 2.8, 13.5),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }),
      );
      deck2.position.set(0, 4.1, -1.8);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(7.0, 0.28, 14.0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      );
      glow.position.set(0, 3.1, -1.8);
      group.add(hull, deck2, glow);
    } else if (kind === 'plane') {
      const fuselage = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.0, 15.5, 12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.22 }),
      );
      fuselage.rotation.x = Math.PI / 2;
      fuselage.position.y = 2.1;
      const wings = new THREE.Mesh(
        new THREE.BoxGeometry(16.5, 0.25, 3.0),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5, roughness: 0.3 }),
      );
      wings.position.set(0, 1.85, -0.5);
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 3.6, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.35 }),
      );
      fin.position.set(0, 3.6, -6.2);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(6.5, 7.6, 30),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.22;
      group.add(fuselage, wings, fin, ring);
    } else if (kind === 'tank') {
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.6, 6.2),
        new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65, metalness: 0.35 }),
      );
      hull.position.y = 0.9;
      const turret = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.1, 2.6),
        new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.55, metalness: 0.4 }),
      );
      turret.position.y = 2.1;
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 }),
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 2.2, 2.9);
      group.add(hull, turret, barrel);
    }

    group.position.set(x, gy, z);
    this.scene.add(group);
    this.storyProps.push({
      id: `sprop-${this.entitySeq++}`,
      x,
      z,
      mesh: group,
      done: false,
      label,
      kind,
      hp,
      maxHp: hp,
      rotor,
    });
  }

  private getCurrentStorySnapshot(px: number, pz: number): StoryProgressSnapshot {
    const ch = STORY_CHAPTERS[Math.min(this.storyChapterIndex, STORY_CHAPTERS.length - 1)];
    let tx = ch.start.x;
    let tz = ch.start.z;
    let tLabel = ch.start.label;

    if (this.storyStage === 1) {
      if (ch.type === 'race') {
        const wps = ch.extraTargets ?? [ch.finish];
        const curWp = wps[Math.min(this.storyRaceCheckpoint, wps.length - 1)];
        tx = curWp.x;
        tz = curWp.z;
        tLabel = curWp.label;
      } else if (ch.type === 'wanted_escape') {
        tx = ch.finish.x;
        tz = ch.finish.z;
        tLabel = ch.finish.label;
      } else if (this.storyTargetVehicle && (ch.type === 'chase_destroy' || ch.type === 'escort' || ch.type === 'steal_deliver') && this.activeVehicle !== this.storyTargetVehicle) {
        tx = this.storyTargetVehicle.x;
        tz = this.storyTargetVehicle.z;
        tLabel = ch.finish.label;
      } else {
        const nextProp = this.storyProps.find((p) => !p.done && (p.kind === 'briefcase' || p.kind === 'vault' || p.kind === 'bomb_car' || p.kind === 'antenna' || p.kind === 'computer'));
        if (nextProp) {
          tx = nextProp.x;
          tz = nextProp.z;
          tLabel = nextProp.label;
        } else {
          tx = ch.finish.x;
          tz = ch.finish.z;
          tLabel = ch.finish.label;
        }
      }
    }

    const dist = this.storyCompleted ? 0 : Math.round(Math.hypot(tx - px, tz - pz));
    return {
      chapterIndex: this.storyCompleted ? STORY_CHAPTERS.length : this.storyChapterIndex,
      totalChapters: STORY_CHAPTERS.length,
      chapterNumber: ch.chapterNumber,
      chapterMissionNumber: ch.chapterMissionNumber,
      difficulty: ch.difficulty,
      stage: this.storyStage,
      completed: this.storyCompleted,
      act: ch.act,
      title: this.storyCompleted ? 'Nova York Dominada!' : ch.title,
      objective: this.storyCompleted
        ? 'Todas as 40 missões concluídas · Mundo livre!'
        : this.storyStage === 0
          ? ch.shortObjectiveStart
          : ch.shortObjectiveEnd,
      targetX: tx,
      targetZ: tz,
      targetLabel: tLabel,
      reward: ch.reward,
      distanceM: dist,
      elapsedSec: Math.round(this.storyElapsedSec),
      live: this.storyStage === 1 && !this.storyCompleted ? this.storyLiveHint : undefined,
    };
  }

  private launchMissionCutscene(
    ch: StoryChapter,
    shotsSpec?: StoryCutsceneShot[],
  ): void {
    const rawShots: StoryCutsceneShot[] = shotsSpec ?? ch.cutsceneShots ?? [
      {
        focus: 'player',
        speaker: ch.start.speaker,
        text: ch.start.lines[0] ?? ch.shortObjectiveEnd,
        tone: ch.start.tone,
        dist: 10,
        height: 3.6,
        duration: 3.0,
      },
    ];
    const baseYaw = this.camYaw;
    const builtShots = rawShots.map((s, idx) => {
      let fx = this.activeVehicle ? this.activeVehicle.x : this.bobX;
      let fz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
      if (s.focus === 'start') {
        fx = ch.start.x;
        fz = ch.start.z;
      } else if (s.focus === 'finish') {
        fx = ch.finish.x;
        fz = ch.finish.z;
      } else if (s.focus === 'enemy') {
        if (this.storyTargetVehicle && (ch.type === 'chase_destroy' || ch.type === 'escort')) {
          fx = this.storyTargetVehicle.x;
          fz = this.storyTargetVehicle.z;
        } else {
          const alive = this.npcs.find((n) => n.role === 'mission_enemy');
          if (alive) {
            fx = alive.x;
            fz = alive.z;
          } else {
            fx = this.storyEnemyAnchor.x || ch.start.x;
            fz = this.storyEnemyAnchor.z || ch.start.z;
          }
        }
      }
      const sweep = s.sweep ?? 1.05;
      const offsetYaw = baseYaw + idx * 1.15;
      return {
        speaker: s.speaker,
        text: s.text,
        tone: s.tone,
        focusX: fx,
        focusY: getGroundHeight(fx, fz) + 1.9,
        focusZ: fz,
        startYaw: offsetYaw - sweep * 0.45,
        endYaw: offsetYaw + sweep * 0.55,
        dist: s.dist,
        height: s.height,
        duration: s.duration,
      };
    });
    const totalDuration = builtShots.reduce((acc, s) => acc + s.duration, 0);
    this.activeCutscene = {
      title: ch.title,
      chapterLabel: `${ch.act} · MISSÃO ${ch.chapterMissionNumber}/8`,
      objectiveHint: ch.shortObjectiveEnd,
      reward: ch.reward,
      difficulty: ch.difficulty,
      shots: builtShots,
      shotIndex: 0,
      shotElapsed: 0,
      totalElapsed: 0,
      totalDuration,
    };
    this.keys.clear();
  }

  private startStoryMission(ch: StoryChapter): void {
    this.clearStoryEntities();
    this.storyStage = 1;
    this.storyTimeLeft = ch.timeLimit ?? 0;
    this.storySurviveLeft = ch.surviveSec ?? 0;
    this.storyTotalWaves = ch.waves ?? 1;
    this.storyWave = 1;
    this.storyKills = 0;
    this.storyKillsGoal = 0;
    this.storyRocketMode = Boolean(ch.rocketMode);
    this.storyEnemyAnchor = { x: ch.start.x, z: ch.start.z };

    // Handle weapons: strip in "Traição" or lend pistol for action missions so every fight is playable!
    if (ch.stripWeapons) {
      this.storyWeaponBackup = this.hasPistol;
      this.hasPistol = false;
      this.pistolEquipped = false;
      this.bobRig.pistolMesh.visible = false;
      if (this.activeVehicle) this.exitCurrentVehicle();
    } else if (
      ch.type === 'eliminate' ||
      ch.type === 'waves' ||
      ch.type === 'survive' ||
      ch.type === 'rescue' ||
      ch.type === 'plant_bombs' ||
      ch.rocketMode ||
      (ch.enemyCount ?? 0) > 0
    ) {
      if (!this.hasPistol) {
        this.hasPistol = true;
      }
      this.pistolEquipped = true;
      this.bobRig.pistolMesh.visible = true;
    }

    if (ch.wantedStars) {
      this.wantedStars = Math.max(this.wantedStars, ch.wantedStars);
      this.policeDispatchTimer = 0.5;
      this.evadeTimer = 0;
      cityAudio.playWantedUp();
    }

    // Spawn landmark props (heli / boat / yacht / plane / tank)
    if (ch.propKind === 'heli' || ch.propKind === 'boat' || ch.propKind === 'yacht' || ch.propKind === 'plane' || ch.propKind === 'tank') {
      const px = ch.propKind === 'plane' || ch.propKind === 'yacht' ? ch.finish.x : ch.start.x;
      const pz = ch.propKind === 'plane' || ch.propKind === 'yacht' ? ch.finish.z : ch.start.z;
      this.spawnStoryProp(ch.propKind, px, pz, ch.title);
    }

    const eHp = ch.enemyHp ?? 85;
    const eDmg = ch.enemyDamage ?? 10;

    if (ch.type === 'eliminate' || ch.type === 'waves' || ch.type === 'survive') {
      const cnt = ch.enemyCount ?? 4;
      this.storyKillsGoal = ch.type === 'waves' ? cnt * this.storyTotalWaves : cnt + (ch.hasBoss ? 1 : 0);
      for (let i = 0; i < cnt; i++) {
        const ang = (i / Math.max(1, cnt)) * Math.PI * 2;
        const rad = 10 + (i % 2) * 5;
        this.spawnStoryEnemy(ch.start.x + Math.cos(ang) * rad, ch.start.z + Math.sin(ang) * rad, eHp, eDmg, false);
      }
      if (ch.hasBoss) {
        const boss = this.spawnStoryEnemy(ch.start.x + 12, ch.start.z - 6, ch.bossHp ?? 350, eDmg + 3, true, ch.bossName);
        this.storyEnemyAnchor = { x: boss.x, z: boss.z };
      }
    } else if (ch.type === 'steal_deliver') {
      if (ch.propKind === 'boat') {
        this.storyTargetVehicle = null;
        this.storyPropCollected = false;
      } else {
        const veh = this.spawnVehicle(
          ch.vehicleKind ?? 'sports',
          ch.vehicleColor ?? 0x3b82f6,
          ch.start.x,
          ch.start.z,
          0,
          'story_target',
        );
        this.storyTargetVehicle = veh;
        this.storyTargetCarHp = veh.maxHp;
        this.storyTargetCarMaxHp = veh.maxHp;
      }
      for (let i = 0; i < (ch.enemyCount ?? 0); i++) {
        const ang = (i / Math.max(1, ch.enemyCount ?? 1)) * Math.PI * 2;
        this.spawnStoryEnemy(ch.start.x + Math.cos(ang) * 9, ch.start.z + Math.sin(ang) * 9, eHp, eDmg, false);
      }
    } else if (ch.type === 'chase_destroy') {
      const targetVeh = this.spawnVehicle(
        ch.enemyVehicleKind ?? 'sports',
        ch.enemyVehicleColor ?? 0xef4444,
        ch.start.x + 20,
        ch.start.z,
        Math.PI / 2,
        'story_enemy',
      );
      const tHp = ch.enemyVehicleHp ?? 180;
      targetVeh.hp = tHp;
      targetVeh.maxHp = tHp;
      targetVeh.speed = 18;
      targetVeh.aiDirX = 1;
      targetVeh.aiDirZ = 0;
      this.storyTargetVehicle = targetVeh;
      this.storyTargetCarHp = tHp;
      this.storyTargetCarMaxHp = tHp;
      for (let i = 0; i < (ch.escortCount ?? 0); i++) {
        const ec = this.spawnVehicle('suv', 0x1e293b, targetVeh.x - 10 - i * 10, targetVeh.z + (i % 2 === 0 ? 5 : -5), Math.PI / 2, 'story_enemy');
        ec.hp = 120;
        ec.maxHp = 120;
        this.storyEscortCars.push(ec);
      }
    } else if (ch.type === 'race') {
      const wps = ch.extraTargets ?? [ch.finish];
      const wp0 = wps[0];
      const startYaw = Math.atan2(wp0.x - ch.start.x, wp0.z - ch.start.z);
      const rightX = Math.cos(startYaw);
      const rightZ = -Math.sin(startYaw);
      const fwdX = Math.sin(startYaw);
      const fwdZ = Math.cos(startYaw);
      // Offset grid slightly ahead of the finish line so player faces straight down the avenue toward CP 1
      const gridCenterX = ch.start.x + fwdX * 14;
      const gridCenterZ = ch.start.z + fwdZ * 14;

      const playerSpawnX = gridCenterX - rightX * 3.8;
      const playerSpawnZ = gridCenterZ - rightZ * 3.8;
      if (this.activeVehicle && this.activeVehicle.kind === 'sports') {
        this.activeVehicle.x = playerSpawnX;
        this.activeVehicle.z = playerSpawnZ;
        this.activeVehicle.yaw = startYaw;
        this.activeVehicle.speed = 0;
        this.activeVehicle.rig.root.position.set(playerSpawnX, getGroundHeight(playerSpawnX, playerSpawnZ), playerSpawnZ);
        this.activeVehicle.rig.root.rotation.y = startYaw;
      } else {
        if (this.activeVehicle) this.exitCurrentVehicle();
        const playerCar = this.spawnVehicle(ch.vehicleKind ?? 'sports', ch.vehicleColor ?? 0xfacc15, playerSpawnX, playerSpawnZ, startYaw, 'player_owned');
        this.enterVehicle(playerCar, false);
      }
      this.bobX = playerSpawnX;
      this.bobZ = playerSpawnZ;
      this.bobYaw = startYaw;
      this.camYaw = startYaw + Math.PI;

      const rivalColors = [0xef4444, 0x3b82f6, 0x22c55e];
      this.storyRaceCheckpoint = 0;
      this.storyRaceRivalProgress = [0, 0, 0];
      this.storyRaceRivalWp = [0, 0, 0];
      const offsets = [
        { side: 3.8, back: 0 },
        { side: -3.8, back: -7.5 },
        { side: 3.8, back: -7.5 },
      ];
      for (let i = 0; i < 3; i++) {
        const rx = gridCenterX + rightX * offsets[i].side + fwdX * offsets[i].back;
        const rz = gridCenterZ + rightZ * offsets[i].side + fwdZ * offsets[i].back;
        const rc = this.spawnVehicle('sports', rivalColors[i], rx, rz, startYaw, 'story_racer');
        rc.speed = 0;
        this.storyEscortCars.push(rc);
      }
      this.storyEnemyAnchor = { x: this.storyEscortCars[0].x, z: this.storyEscortCars[0].z };

      // Spawn ALL yellow checkpoint arches AND the giant yellow Finish Line immediately when the race starts!
      for (const old of this.storyRaceCheckpointGates) this.scene.remove(old);
      this.storyRaceCheckpointGates = [];
      for (let wi = 0; wi < wps.length; wi++) {
        const isLast = wi === wps.length - 1;
        const gate = this.createRaceGateMesh(isLast);
        const wp = wps[wi];
        const prev = wi > 0 ? wps[wi - 1] : ch.start;
        gate.position.set(wp.x, getGroundHeight(wp.x, wp.z), wp.z);
        gate.rotation.y = Math.atan2(wp.x - prev.x, wp.z - prev.z);
        gate.visible = true;
        this.scene.add(gate);
        this.storyRaceCheckpointGates.push(gate);
      }
      this.ensureRaceFinishLine(ch);
      const gy0 = getGroundHeight(wp0.x, wp0.z);
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
      this.storyBeacon.position.set(wp0.x, gy0 + 37, wp0.z);
      this.storyRing.position.set(wp0.x, gy0 + 0.18, wp0.z);
      this.storyLiveHint = {
        label: wp0.label,
        racePos: 1,
      };
    } else if (ch.type === 'stealth_pickup') {
      this.spawnStoryProp(ch.propKind === 'vault' ? 'vault' : 'briefcase', ch.start.x, ch.start.z, ch.start.label);
      const cnt = ch.enemyCount ?? 4;
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2;
        this.spawnStoryEnemy(ch.start.x + Math.cos(ang) * 14, ch.start.z + Math.sin(ang) * 14, eHp, eDmg, false);
      }
    } else if (ch.type === 'plant_bombs') {
      const pts = ch.extraTargets ?? [{ x: ch.start.x, z: ch.start.z, label: 'Alvo 1' }];
      const pKind = ch.propKind === 'computer' ? 'computer' : 'bomb_car';
      for (const pt of pts) {
        this.spawnStoryProp(pKind, pt.x, pt.z, pt.label, 90);
      }
      for (let i = 0; i < (ch.enemyCount ?? 3); i++) {
        const ang = (i / Math.max(1, ch.enemyCount ?? 1)) * Math.PI * 2;
        this.spawnStoryEnemy(ch.start.x + Math.cos(ang) * 15, ch.start.z + Math.sin(ang) * 15, eHp, eDmg, false);
      }
    } else if (ch.type === 'escort') {
      const bossCar = this.spawnVehicle(ch.vehicleKind ?? 'sedan', ch.vehicleColor ?? 0x0f172a, ch.start.x + 8, ch.start.z, Math.PI / 2, 'story_ally');
      bossCar.hp = 240;
      bossCar.maxHp = 240;
      bossCar.speed = 13.5;
      this.storyTargetVehicle = bossCar;
      this.storyTargetCarHp = 240;
      this.storyTargetCarMaxHp = 240;
      for (let i = 0; i < (ch.escortCount ?? 2); i++) {
        const atk = this.spawnVehicle(ch.enemyVehicleKind ?? 'muscle', ch.enemyVehicleColor ?? 0xdc2626, ch.start.x - 18 - i * 12, ch.start.z + (i % 2 === 0 ? 6 : -6), Math.PI / 2, 'story_enemy');
        atk.hp = ch.enemyVehicleHp ?? 130;
        atk.maxHp = atk.hp;
        this.storyEscortCars.push(atk);
      }
    } else if (ch.type === 'collect_multi') {
      const pts = ch.extraTargets ?? [{ x: ch.start.x, z: ch.start.z, label: 'Alvo 1' }];
      const pKind = ch.propKind === 'antenna' ? 'antenna' : 'briefcase';
      for (const pt of pts) {
        this.spawnStoryProp(pKind, pt.x, pt.z, pt.label, 80);
      }
      for (let i = 0; i < (ch.enemyCount ?? 0); i++) {
        const pt = pts[i % pts.length];
        this.spawnStoryEnemy(pt.x + 7, pt.z + 4, eHp, eDmg, false);
      }
    } else if (ch.type === 'rescue') {
      const safeAlly = this.findClearSpawnPoint(ch.start.x, ch.start.z, 0.9, false);
      const ally = this.spawnCustomNpc({
        name: 'Parceiro',
        role: 'mission_ally',
        personality: 'friendly',
        x: safeAlly.x,
        z: safeAlly.z,
        jacketColor: 0x0ea5e9,
        pantsColor: 0x1e293b,
        skinColor: 0xd69872,
        hairColor: 0x1c1613,
        hasCap: false,
      });
      ally.aiState = 'stationary';
      this.storyAllyNpc = ally;
      for (let i = 0; i < (ch.enemyCount ?? 4); i++) {
        const ang = (i / Math.max(1, ch.enemyCount ?? 1)) * Math.PI * 2;
        this.spawnStoryEnemy(ch.start.x + Math.cos(ang) * 11, ch.start.z + Math.sin(ang) * 11, eHp, eDmg, false);
      }
    } else if (ch.type === 'wanted_escape') {
      if (ch.propKind === 'vault') {
        // The robbery completes during the ambush scene — burst golden cash particles and immediately point player to escape!
        this.spawnParticleBurst(ch.start.x, getGroundHeight(ch.start.x, ch.start.z) + 1.8, ch.start.z, 0xfbbf24, 20, 8);
        this.storyPropCollected = true;
      }
      if (ch.vehicleKind) {
        const getaway = this.spawnVehicle(ch.vehicleKind, ch.vehicleColor ?? 0x22c55e, ch.start.x + 5, ch.start.z, 0, 'story_target');
        this.storyTargetVehicle = getaway;
      }
      for (let i = 0; i < (ch.enemyCount ?? 0); i++) {
        this.spawnStoryEnemy(ch.start.x + (i - 1.5) * 8, ch.start.z + 10, eHp, eDmg, false);
      }
      const gyF = getGroundHeight(ch.finish.x, ch.finish.z);
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
      this.storyBeacon.position.set(ch.finish.x, gyF + 37, ch.finish.z);
      this.storyRing.position.set(ch.finish.x, gyF + 0.18, ch.finish.z);
    }

    cityAudio.playCash();
    this.showToast(`Missão ${ch.id}/${STORY_CHAPTERS.length}: ${ch.title}!`);
    this.launchMissionCutscene(ch);
    this.savePersistence();
    this.syncHud();
  }

  private failCurrentStoryMission(reason: string): void {
    const ch = STORY_CHAPTERS[this.storyChapterIndex];
    this.clearStoryEntities();
    this.storyStage = 0;
    this.wantedStars = 0;
    this.policeDispatchTimer = 0;
    const penalty =
      this.money > 0
        ? Math.min(this.money, Math.min(400, Math.max(50, Math.round(this.money * 0.15))))
        : 0;
    this.money = Math.max(0, this.money - penalty);
    cityAudio.playKarmaDown();
    const penaltyText = penalty > 0 ? ` (-$${penalty})` : '';
    this.showToast(`Missão falhou (${reason})${penaltyText}! Volte ao farol dourado para tentar novamente.`);
    if (ch) {
      this.showSubtitle(
        'Falha na Missão',
        `${ch.title}: ${reason}${penalty > 0 ? ` · Custo do fracasso: -$${penalty}` : ''}. Tente novamente!`,
        'hostile',
        5.5,
      );
    }
    this.savePersistence();
    this.syncHud();
  }

  private completeCurrentStoryMission(ch: StoryChapter): void {
    this.clearStoryEntities();
    this.money += ch.reward;
    this.changeKarma(ch.karmaReward);
    cityAudio.playCash();
    cityAudio.playPoliceEvaded();
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    this.spawnParticleBurst(px, getGroundHeight(px, pz) + 2.4, pz, 0xfbbf24, 24, 10);

    if (this.storyChapterIndex >= STORY_CHAPTERS.length - 1) {
      this.storyCompleted = true;
      this.storyBeacon.visible = false;
      this.storyRing.visible = false;
      this.savePersistence();
      this.showToast(`JOGO ZERADO! +$${ch.reward.toLocaleString('pt-BR')}!`);
      this.syncHud();
      this.callbacks.onVictory?.();
    } else {
      this.storyChapterIndex += 1;
      this.storyStage = 0;
      const nextCh = STORY_CHAPTERS[this.storyChapterIndex];
      this.savePersistence();
      this.showToast(`Missão ${ch.id} completa (+$${ch.reward})! Próxima: ${nextCh.title}`);
      this.launchMissionCutscene(ch, [
        {
          focus: 'player',
          speaker: ch.finish.speaker,
          text: ch.finish.lines[0] ?? `Excelente! +$${ch.reward}`,
          tone: 'friendly',
          dist: 11.5,
          height: 4.5,
          duration: 3.1,
          sweep: 1.15,
        },
        {
          focus: 'player',
          speaker: 'Próxima Missão',
          text: `${nextCh.act} · ${nextCh.title}: ${nextCh.shortObjectiveStart}`,
          tone: 'neutral',
          dist: 14.5,
          height: 6.2,
          duration: 2.6,
          sweep: 0.9,
        },
      ]);
      this.syncHud();
    }
  }

  private fireVehicleWeapon(): void {
    if (!this.activeVehicle || this.driveByCooldown > 0 || this.currentInterior) return;
    const v = this.activeVehicle;
    this.driveByCooldown = this.storyRocketMode ? 0.55 : 0.24;
    const fx = Math.sin(v.yaw);
    const fz = Math.cos(v.yaw);
    const muzzleX = v.x + fx * 2.8;
    const muzzleZ = v.z + fz * 2.8;
    cityAudio.playGunshot();
    this.spawnParticleBurst(muzzleX, 1.5, muzzleZ, this.storyRocketMode ? 0xf97316 : 0xfef08a, this.storyRocketMode ? 8 : 3, 4.5);

    const range = this.storyRocketMode ? 65 : 45;
    const dmg = this.storyRocketMode ? 95 : 28;
    let hitAny = false;

    for (const veh of [this.storyTargetVehicle, ...this.storyEscortCars]) {
      if (!veh || veh === this.activeVehicle || veh.role === 'story_ally' || veh.role === 'story_racer') continue;
      const toX = veh.x - v.x;
      const toZ = veh.z - v.z;
      const along = toX * fx + toZ * fz;
      const perp = Math.abs(toX * fz - toZ * fx);
      if (along > 1 && along < range && perp < (this.storyRocketMode ? 5.5 : 3.2)) {
        veh.hp -= dmg;
        hitAny = true;
        this.spawnParticleBurst(veh.x, 1.6, veh.z, 0xf97316, 10, 6);
        if (veh.hp <= 0) {
          this.handleStoryVehicleDestroyed(veh);
        }
      }
    }

    // Also hit mission destructible props (antennas, bomb cars, computers)
    for (const prop of this.storyProps) {
      if (prop.done || (prop.kind !== 'antenna' && prop.kind !== 'bomb_car' && prop.kind !== 'computer')) continue;
      const toX = prop.x - v.x;
      const toZ = prop.z - v.z;
      const along = toX * fx + toZ * fz;
      const perp = Math.abs(toX * fz - toZ * fx);
      if (along > 1 && along < range && perp < (this.storyRocketMode ? 6.0 : 3.8)) {
        prop.hp = (prop.hp ?? 90) - dmg;
        hitAny = true;
        this.spawnParticleBurst(prop.x, 2.5, prop.z, 0xf97316, 12, 7);
        if (prop.hp <= 0) {
          prop.done = true;
          this.scene.remove(prop.mesh);
          cityAudio.playCrash(1.6, 'wall');
          this.spawnParticleBurst(prop.x, 2.8, prop.z, 0xef4444, 24, 11);
          this.showToast(`${prop.label} destruído!`);
        }
      }
    }

    // Also hit mission enemies in front of vehicle
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (npc.role !== 'mission_enemy') continue;
      const toX = npc.x - v.x;
      const toZ = npc.z - v.z;
      const along = toX * fx + toZ * fz;
      const perp = Math.abs(toX * fz - toZ * fx);
      if (along > 1 && along < range && perp < (this.storyRocketMode ? 4.5 : 2.5)) {
        this.damageNpc(i, dmg, fx, fz, true);
        hitAny = true;
        break;
      }
    }

    if (hitAny && this.storyRocketMode) {
      cityAudio.playCrash(1.4, 'wall');
    }
  }

  private handleStoryVehicleDestroyed(veh: WorldVehicle): void {
    this.spawnParticleBurst(veh.x, 1.8, veh.z, 0xf97316, 28, 12);
    this.spawnParticleBurst(veh.x, 2.2, veh.z, 0xfef08a, 14, 8);
    cityAudio.playCrash(1.8, 'wall');
    this.scene.remove(veh.rig.root);
    const idx = this.vehicles.indexOf(veh);
    if (idx >= 0) this.vehicles.splice(idx, 1);

    const eIdx = this.storyEscortCars.indexOf(veh);
    if (eIdx >= 0) this.storyEscortCars.splice(eIdx, 1);

    if (this.storyTargetVehicle === veh) {
      this.storyTargetVehicle = null;
      const ch = STORY_CHAPTERS[this.storyChapterIndex];
      if (ch && ch.type === 'chase_destroy') {
        if (ch.propKind === 'briefcase' || ch.propKind === 'cash_truck') {
          this.spawnStoryProp('briefcase', veh.x, veh.z, 'Maleta / Dinheiro');
          this.showToast('Veículo destruído! Pegue a maleta no chão!');
        } else {
          this.completeCurrentStoryMission(ch);
        }
      }
    } else {
      this.showToast('Veículo escolta inimigo destruído!');
    }
  }

  private updateStory(dt: number): void {
    if (this.storyCompleted) {
      this.storyBeacon.visible = false;
      this.storyRing.visible = false;
      return;
    }

    this.storyElapsedSec += dt;
    if (this.driveByCooldown > 0) this.driveByCooldown = Math.max(0, this.driveByCooldown - dt);
    if (this.storyCarCrashWarn > 0) this.storyCarCrashWarn = Math.max(0, this.storyCarCrashWarn - dt);

    if (this.storyFollowupLine) {
      this.storyFollowupLine.delay -= dt;
      if (this.storyFollowupLine.delay <= 0) {
        const line = this.storyFollowupLine;
        this.storyFollowupLine = null;
        this.showSubtitle(line.speaker, line.text, line.tone, 7.5);
      }
    }

    if (this.currentInterior) {
      this.storyBeacon.visible = false;
      this.storyRing.visible = false;
      return;
    }

    const ch = STORY_CHAPTERS[this.storyChapterIndex];
    if (!ch) return;

    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    // Spin floating props / heli rotors / ticking bombs
    for (const p of this.storyProps) {
      if (p.done) continue;
      if (p.rotor) p.rotor.rotation.y += dt * 16;
      if (p.kind === 'briefcase') {
        p.mesh.rotation.y += dt * 2.2;
      }
      if (p.bombTimer !== undefined) {
        p.bombTimer -= dt;
        if (Math.random() < 0.35) {
          this.spawnParticleBurst(p.x, getGroundHeight(p.x, p.z) + 2.1, p.z, 0xf97316, 2, 3.5);
        }
        if (p.bombTimer <= 0) {
          p.done = true;
          this.scene.remove(p.mesh);
          cityAudio.playCrash(2.0, 'wall');
          this.spawnParticleBurst(p.x, getGroundHeight(p.x, p.z) + 2.0, p.z, 0xef4444, 34, 14);
          this.spawnParticleBurst(p.x, getGroundHeight(p.x, p.z) + 2.5, p.z, 0xfde047, 16, 9);
          if (Math.hypot(px - p.x, pz - p.z) < 7.5) {
            this.applyDamageToBob(12, 'citizen');
          }
          this.showToast(`BOOM! ${p.label} explodiu!`);
        }
      }
    }

    if (this.storyStage === 0) {
      const target = ch.start;
      const groundY = getGroundHeight(target.x, target.z);
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
      this.storyBeacon.position.set(target.x, groundY + 37, target.z);
      const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.14;
      this.storyRing.position.set(target.x, groundY + 0.18, target.z);
      this.storyRing.scale.set(pulse, 1, pulse);
      this.storyLiveHint = undefined;

      if (Math.hypot(px - target.x, pz - target.z) <= target.radius) {
        this.startStoryMission(ch);
      }
      return;
    }

    // ==================== STAGE 1: ACTIVE MISSION LOGIC ====================
    if (this.activeCutscene) return; // Hold timers while cutscene plays!

    if (this.storyTimeLeft > 0) {
      this.storyTimeLeft -= dt;
      if (this.storyTimeLeft <= 0) {
        this.failCurrentStoryMission('tempo esgotado');
        return;
      }
    }

    const showBeaconAt = (bx: number, bz: number) => {
      const gy = getGroundHeight(bx, bz);
      this.storyBeacon.visible = true;
      this.storyRing.visible = true;
      this.storyBeacon.position.set(bx, gy + 37, bz);
      const pulse = 1 + Math.sin(this.elapsed * 4.8) * 0.16;
      this.storyRing.position.set(bx, gy + 0.18, bz);
      this.storyRing.scale.set(pulse, 1, pulse);
    };

    if (ch.type === 'eliminate') {
      const aliveEnemies = this.npcs.filter((n) => n.role === 'mission_enemy');
      const boss = aliveEnemies.find((n) => n.isBoss);
      if (aliveEnemies.length === 0) {
        this.completeCurrentStoryMission(ch);
        return;
      }
      const nearest = aliveEnemies.reduce((b, n) =>
        Math.hypot(n.x - px, n.z - pz) < Math.hypot(b.x - px, b.z - pz) ? n : b,
      );
      showBeaconAt(nearest.x, nearest.z);
      this.storyLiveHint = {
        label: 'Inimigos',
        current: Math.max(0, this.storyKillsGoal - aliveEnemies.length),
        goal: this.storyKillsGoal,
        targetHpPct: boss ? (boss.hp / boss.maxHp) * 100 : undefined,
        targetLabel: boss ? boss.name : undefined,
      };
      return;
    }

    if (ch.type === 'waves') {
      const aliveEnemies = this.npcs.filter((n) => n.role === 'mission_enemy');
      if (aliveEnemies.length === 0) {
        if (this.storyWave < this.storyTotalWaves) {
          this.storyWave += 1;
          const cnt = ch.enemyCount ?? 4;
          for (let i = 0; i < cnt; i++) {
            const ang = (i / cnt) * Math.PI * 2 + this.storyWave;
            this.spawnStoryEnemy(
              ch.start.x + Math.cos(ang) * 20,
              ch.start.z + Math.sin(ang) * 20,
              (ch.enemyHp ?? 90) + this.storyWave * 12,
              ch.enemyDamage ?? 10,
              false,
            );
          }
          cityAudio.playWantedUp();
          this.showToast(`Onda ${this.storyWave}/${this.storyTotalWaves} chegando!!`);
        } else {
          this.completeCurrentStoryMission(ch);
          return;
        }
      }
      showBeaconAt(ch.start.x, ch.start.z);
      this.storyLiveHint = {
        label: `Onda ${this.storyWave}/${this.storyTotalWaves}`,
        current: this.storyKills,
        goal: this.storyKillsGoal,
      };
      return;
    }

    if (ch.type === 'survive') {
      this.storySurviveLeft = Math.max(0, this.storySurviveLeft - dt);
      const aliveEnemies = this.npcs.filter((n) => n.role === 'mission_enemy');
      if (aliveEnemies.length < 3 && this.storySurviveLeft > 12) {
        const ang = Math.random() * Math.PI * 2;
        this.spawnStoryEnemy(px + Math.cos(ang) * 24, pz + Math.sin(ang) * 24, ch.enemyHp ?? 110, ch.enemyDamage ?? 12, false);
      }
      showBeaconAt(ch.start.x, ch.start.z);
      this.storyLiveHint = {
        label: 'Sobreviva!',
        timeLeft: this.storySurviveLeft,
      };
      if (this.storySurviveLeft <= 0) {
        this.completeCurrentStoryMission(ch);
      }
      return;
    }

    if (ch.type === 'steal_deliver') {
      if (ch.propKind === 'boat' && !this.storyTargetVehicle) {
        if (!this.storyPropCollected) {
          showBeaconAt(ch.start.x, ch.start.z);
          this.storyLiveHint = {
            label: 'Chegue até a lancha no píer!',
            timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
          };
          if (Math.hypot(px - ch.start.x, pz - ch.start.z) <= ch.start.radius + 3) {
            this.storyPropCollected = true;
            cityAudio.playCarEnter();
            this.showToast('Você embarcou! Siga até o iate na costa leste!');
          }
          return;
        }
        showBeaconAt(ch.finish.x, ch.finish.z);
        this.storyLiveHint = {
          label: 'Vá até o iate do Chefão',
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        };
        if (Math.hypot(px - ch.finish.x, pz - ch.finish.z) <= ch.finish.radius + 4) {
          this.completeCurrentStoryMission(ch);
        }
        return;
      }
      const targetCar = this.storyTargetVehicle;
      if (targetCar && this.activeVehicle !== targetCar) {
        showBeaconAt(targetCar.x, targetCar.z);
        this.storyLiveHint = {
          label: 'Entre no veículo alvo!',
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        };
      } else {
        showBeaconAt(ch.finish.x, ch.finish.z);
        if (ch.noCrash && this.activeVehicle && this.activeVehicle.hp < this.storyTargetCarHp - 18) {
          this.storyTargetCarHp = this.activeVehicle.hp;
          if (this.storyCarCrashWarn <= 0) {
            this.storyCarCrashWarn = 2.0;
            this.showToast('Cuidado! Não bata o carro da missão!');
          }
          if (this.activeVehicle.hp < this.activeVehicle.maxHp * 0.45) {
            this.failCurrentStoryMission('carro muito batido');
            return;
          }
        }
        this.storyLiveHint = {
          label: ch.noCrash ? 'Leve sem bater!' : 'Leve até o destino',
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
          targetHpPct: this.activeVehicle ? (this.activeVehicle.hp / this.activeVehicle.maxHp) * 100 : undefined,
          targetLabel: ch.noCrash ? 'Integridade do Carro' : undefined,
        };
        if (Math.hypot(px - ch.finish.x, pz - ch.finish.z) <= ch.finish.radius + 3) {
          this.completeCurrentStoryMission(ch);
        }
      }
      return;
    }

    if (ch.type === 'chase_destroy') {
      const ev = this.storyTargetVehicle;
      if (!ev) {
        // Vehicle destroyed — check if a briefcase/money drop remains
        const drop = this.storyProps.find((p) => !p.done && p.kind === 'briefcase');
        if (drop) {
          showBeaconAt(drop.x, drop.z);
          this.storyLiveHint = { label: 'Pegue a maleta!' };
          if (Math.hypot(px - drop.x, pz - drop.z) < 6.5) {
            drop.done = true;
            this.scene.remove(drop.mesh);
            if (ch.wantedStars) {
              this.wantedStars = Math.max(this.wantedStars, ch.wantedStars);
              this.showToast('Dinheiro pego! Agora fuja da SWAT!');
            }
            this.completeCurrentStoryMission(ch);
          }
        }
        return;
      }

      // Move evasive enemy car along Manhattan avenues
      ev.speed = THREE.MathUtils.lerp(ev.speed, 19.5, dt * 1.5);
      let nx = ev.x + Math.sin(ev.yaw) * ev.speed * dt;
      let nz = ev.z + Math.cos(ev.yaw) * ev.speed * dt;
      const lim = WORLD_HALF - 45;
      if (Math.abs(nx) > lim || Math.abs(nz) > lim || isInsideCentralPark(nx, nz, 8)) {
        ev.yaw += Math.PI * 0.55;
        nx = ev.x;
        nz = ev.z;
      }
      const col = this.resolveCollisions(nx, nz, 2.0);
      if (col.hit) ev.yaw += Math.PI * 0.65;
      ev.x = col.x;
      ev.z = col.z;
      ev.rig.root.position.set(ev.x, getGroundHeight(ev.x, ev.z), ev.z);
      ev.rig.root.rotation.y = ev.yaw;
      for (const w of ev.rig.wheels) w.rotation.x += ev.speed * dt * 2.0;

      // Move escort cars following target car
      for (let i = 0; i < this.storyEscortCars.length; i++) {
        const ec = this.storyEscortCars[i];
        const ex = ev.x - Math.sin(ev.yaw) * (10 + i * 7);
        const ez = ev.z - Math.cos(ev.yaw) * (10 + i * 7);
        const edx = ex - ec.x;
        const edz = ez - ec.z;
        ec.yaw = Math.atan2(edx, edz);
        ec.x += Math.sin(ec.yaw) * 18 * dt;
        ec.z += Math.cos(ec.yaw) * 18 * dt;
        ec.rig.root.position.set(ec.x, getGroundHeight(ec.x, ec.z), ec.z);
        ec.rig.root.rotation.y = ec.yaw;
      }

      // Ramming collision damage against enemy vehicle!
      if (this.activeVehicle && Math.hypot(this.activeVehicle.x - ev.x, this.activeVehicle.z - ev.z) < 4.8 && Math.abs(this.activeVehicle.speed) > 7) {
        const ramDmg = Math.max(18, Math.abs(this.activeVehicle.speed) * 1.55);
        ev.hp -= ramDmg;
        this.activeVehicle.speed *= 0.65;
        cityAudio.playCrash(1.3, 'car');
        this.spawnParticleBurst(ev.x, 1.5, ev.z, 0xf97316, 12, 6);
        if (ev.hp <= 0) {
          this.handleStoryVehicleDestroyed(ev);
          return;
        }
      }

      showBeaconAt(ev.x, ev.z);
      this.storyLiveHint = {
        label: 'Destrua o alvo! ([Espaço] atira)',
        timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        targetHpPct: (ev.hp / ev.maxHp) * 100,
        targetLabel: 'Blindagem do Carro Inimigo',
      };
      return;
    }

    if (ch.type === 'race') {
      const wps = ch.extraTargets ?? [ch.finish];
      const curIdx = Math.min(this.storyRaceCheckpoint, wps.length - 1);
      const curWp = wps[curIdx];
      const isFinal = curIdx === wps.length - 1;
      showBeaconAt(curWp.x, curWp.z);
      this.ensureRaceFinishLine(ch);

      // Animate all remaining yellow arches so the entire track & finish line stay vivid from frame 1!
      for (let gi = 0; gi < this.storyRaceCheckpointGates.length; gi++) {
        const g = this.storyRaceCheckpointGates[gi];
        g.visible = gi >= this.storyRaceCheckpoint && gi < wps.length - 1;
        if (!g.visible) continue;
        const dMesh = g.getObjectByName('raceGateDiamond');
        if (dMesh) {
          dMesh.rotation.y = this.elapsed * 2.6 + gi * 0.6;
          dMesh.position.y = 13.9 + Math.sin(this.elapsed * 3.8 + gi) * 0.6;
        }
        const rMesh = g.getObjectByName('raceGateRing');
        if (rMesh) {
          const pulse = 1 + Math.sin(this.elapsed * 4.5 + gi) * 0.08;
          rMesh.scale.set(pulse, pulse, 1);
        }
      }
      if (this.storyRaceGate) this.storyRaceGate.visible = false;

      // Drive 3 real rival sports cars smoothly along the avenue (accelerating naturally from 0)
      for (let i = 0; i < this.storyEscortCars.length; i++) {
        const rc = this.storyEscortCars[i];
        const rWpIdx = Math.min(this.storyRaceRivalWp[i] ?? 0, wps.length - 1);
        const rTarget = wps[rWpIdx];
        const dx = rTarget.x - rc.x;
        const dz = rTarget.z - rc.z;
        const d = Math.hypot(dx, dz);
        rc.yaw = Math.atan2(dx, dz);
        const topSpd = 17.5 + i * 1.4;
        const accelRate = 7.5 + i * 0.6;
        rc.speed = Math.min(topSpd, rc.speed + accelRate * dt);
        const rSpd = rc.speed;
        rc.x += Math.sin(rc.yaw) * rSpd * dt;
        rc.z += Math.cos(rc.yaw) * rSpd * dt;
        rc.rig.root.position.set(rc.x, getGroundHeight(rc.x, rc.z), rc.z);
        rc.rig.root.rotation.y = rc.yaw;
        for (const w of rc.rig.wheels) w.rotation.x += rSpd * dt * 2.0;
        this.storyRaceRivalProgress[i] = rWpIdx * 2000 - d;
        if (d < 16 || (rTarget.z < ch.start.z && rc.z <= rTarget.z)) {
          this.storyRaceRivalWp[i] = rWpIdx + 1;
          if (this.storyRaceRivalWp[i] >= wps.length) {
            this.failCurrentStoryMission('um rival cruzou a Linha de Chegada primeiro');
            return;
          }
        }
      }

      const pDist = Math.hypot(px - curWp.x, pz - curWp.z);
      const playerScore = this.storyRaceCheckpoint * 2000 - pDist;
      const pos = 1 + this.storyRaceRivalProgress.filter((rs) => rs > playerScore).length;

      // Overshoot-proof crossing: triggers when near the arch OR passing north of the line on the same avenue!
      const isNorthStraight = Math.abs(ch.finish.x - ch.start.x) < 12 && ch.finish.z < ch.start.z;
      const passedLine = isNorthStraight && Math.abs(px - curWp.x) < 34 && pz <= curWp.z + 10;
      const crossedFinishEarly =
        isNorthStraight && Math.abs(px - ch.finish.x) < 34 && pz <= ch.finish.z + 10;

      if (crossedFinishEarly) {
        this.spawnParticleBurst(ch.finish.x, 2.4, ch.finish.z, 0xfacc15, 28, 10);
        this.completeCurrentStoryMission(ch);
        return;
      }

      if (pDist < (isFinal ? 28 : 26) || passedLine) {
        this.storyRaceCheckpoint += 1;
        cityAudio.playCash();
        this.spawnParticleBurst(curWp.x, 2.2, curWp.z, 0xfacc15, 22, 8);
        if (this.storyRaceCheckpoint >= wps.length) {
          this.completeCurrentStoryMission(ch);
          return;
        }
        const nextWp = wps[this.storyRaceCheckpoint];
        this.showToast(
          this.storyRaceCheckpoint === wps.length - 1
            ? 'Última reta! Cruze a Linha de Chegada amarela!'
            : `Checkpoint ${this.storyRaceCheckpoint}/${wps.length}! Siga em frente!`,
        );
      }

      const liveWp = wps[Math.min(this.storyRaceCheckpoint, wps.length - 1)];
      this.storyLiveHint = {
        label: liveWp.label,
        racePos: pos,
      };
      return;
    }

    if (ch.type === 'stealth_pickup') {
      const prop = this.storyProps.find((p) => p.kind === 'briefcase' || p.kind === 'vault');
      if (!this.storyPropCollected && prop && !prop.done) {
        showBeaconAt(prop.x, prop.z);
        this.storyLiveHint = { label: 'Pegue o objetivo!' };
        if (Math.hypot(px - prop.x, pz - prop.z) < 5.5) {
          prop.done = true;
          this.storyPropCollected = true;
          this.scene.remove(prop.mesh);
          cityAudio.playCash();
          this.showToast('Objetivo coletado! Agora fuja até o ponto final!');
        }
      } else {
        showBeaconAt(ch.finish.x, ch.finish.z);
        this.storyLiveHint = {
          label: 'Fuja até a saída!',
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        };
        if (Math.hypot(px - ch.finish.x, pz - ch.finish.z) <= ch.finish.radius + 3) {
          this.completeCurrentStoryMission(ch);
        }
      }
      return;
    }

    if (ch.type === 'plant_bombs') {
      const targets = this.storyProps.filter((p) => p.kind === 'bomb_car' || p.kind === 'computer');
      const remaining = targets.filter((p) => !p.done);
      if (remaining.length === 0) {
        this.completeCurrentStoryMission(ch);
        return;
      }
      const next = remaining.reduce((b, p) =>
        Math.hypot(p.x - px, p.z - pz) < Math.hypot(b.x - px, b.z - pz) ? p : b,
      );
      showBeaconAt(next.x, next.z);
      this.storyLiveHint = {
        label: next.bombTimer !== undefined ? 'AFASTE-SE! BOMBA ARMADA!' : 'Plante [F] / Atire',
        current: targets.length - remaining.length,
        goal: targets.length,
        timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
      };
      return;
    }

    if (ch.type === 'escort') {
      const bossCar = this.storyTargetVehicle;
      if (!bossCar) {
        this.failCurrentStoryMission('o carro do chefe foi destruído');
        return;
      }
      const dx = ch.finish.x - bossCar.x;
      const dz = ch.finish.z - bossCar.z;
      const d = Math.hypot(dx, dz);
      bossCar.yaw = Math.atan2(dx, dz);
      bossCar.x += Math.sin(bossCar.yaw) * 11.5 * dt;
      bossCar.z += Math.cos(bossCar.yaw) * 11.5 * dt;
      bossCar.rig.root.position.set(bossCar.x, getGroundHeight(bossCar.x, bossCar.z), bossCar.z);
      bossCar.rig.root.rotation.y = bossCar.yaw;
      for (const w of bossCar.rig.wheels) w.rotation.x += 11.5 * dt * 2.0;

      for (const atk of this.storyEscortCars) {
        const adx = bossCar.x - atk.x;
        const adz = bossCar.z - atk.z;
        const ad = Math.hypot(adx, adz);
        atk.yaw = Math.atan2(adx, adz);
        if (ad > 6.5) {
          atk.x += Math.sin(atk.yaw) * 15 * dt;
          atk.z += Math.cos(atk.yaw) * 15 * dt;
        } else {
          bossCar.hp -= 10 * dt;
          if (Math.random() < 0.08) {
            this.spawnParticleBurst(bossCar.x, 1.6, bossCar.z, 0xf97316, 4, 4);
          }
        }
        atk.rig.root.position.set(atk.x, getGroundHeight(atk.x, atk.z), atk.z);
        atk.rig.root.rotation.y = atk.yaw;
        if (this.activeVehicle && Math.hypot(this.activeVehicle.x - atk.x, this.activeVehicle.z - atk.z) < 4.8 && Math.abs(this.activeVehicle.speed) > 7) {
          atk.hp -= Math.max(25, Math.abs(this.activeVehicle.speed) * 1.8);
          this.activeVehicle.speed *= 0.72;
          cityAudio.playCrash(1.2, 'car');
          if (atk.hp <= 0) this.handleStoryVehicleDestroyed(atk);
        }
      }

      if (bossCar.hp <= 0) {
        this.failCurrentStoryMission('o carro do chefe foi destruído');
        return;
      }
      if (d < 16) {
        this.completeCurrentStoryMission(ch);
        return;
      }
      showBeaconAt(bossCar.x, bossCar.z);
      this.storyLiveHint = {
        label: 'Proteja o Chefe!',
        targetHpPct: (bossCar.hp / bossCar.maxHp) * 100,
        targetLabel: 'Carro do Chefe',
      };
      return;
    }

    if (ch.type === 'collect_multi') {
      const items = this.storyProps.filter((p) => p.kind === 'briefcase' || p.kind === 'antenna');
      const rem = items.filter((p) => !p.done);
      if (rem.length === 0) {
        this.completeCurrentStoryMission(ch);
        return;
      }
      const next = rem.reduce((b, p) =>
        Math.hypot(p.x - px, p.z - pz) < Math.hypot(b.x - px, b.z - pz) ? p : b,
      );
      showBeaconAt(next.x, next.z);
      for (const p of rem) {
        if (Math.hypot(px - p.x, pz - p.z) < 8.5) {
          p.done = true;
          this.scene.remove(p.mesh);
          cityAudio.playCash();
          this.spawnParticleBurst(p.x, 2.0, p.z, p.kind === 'antenna' ? 0xef4444 : 0xfacc15, 16, 7);
          this.showToast(`${p.label} concluído!`);
        }
      }
      this.storyLiveHint = {
        label: items[0]?.kind === 'antenna' ? 'Antenas' : 'Objetivos',
        current: items.length - rem.length,
        goal: items.length,
        timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
      };
      return;
    }

    if (ch.type === 'rescue') {
      const ally = this.storyAllyNpc;
      if (ally && ally.aiState === 'stationary') {
        const guards = this.npcs.filter((n) => n.role === 'mission_enemy');
        if (guards.length === 0 && Math.hypot(px - ally.x, pz - ally.z) < 8) {
          ally.aiState = 'wander';
          this.showToast('Parceiro salvo! Leve-o de volta para o abrigo!');
        }
        showBeaconAt(ally.x, ally.z);
        this.storyLiveHint = {
          label: guards.length > 0 ? 'Derrote os guardas' : 'Chegue perto do Parceiro',
          current: Math.max(0, (ch.enemyCount ?? 4) - guards.length),
          goal: ch.enemyCount ?? 4,
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        };
      } else {
        if (ally) {
          ally.x = THREE.MathUtils.lerp(ally.x, px - 2.2, dt * 3.5);
          ally.z = THREE.MathUtils.lerp(ally.z, pz - 2.2, dt * 3.5);
          ally.rig.root.position.set(ally.x, getGroundHeight(ally.x, ally.z), ally.z);
          ally.rig.root.visible = !this.activeVehicle;
        }
        showBeaconAt(ch.finish.x, ch.finish.z);
        this.storyLiveHint = {
          label: 'Leve o Parceiro ao abrigo',
          timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
        };
        if (Math.hypot(px - ch.finish.x, pz - ch.finish.z) <= ch.finish.radius + 3) {
          this.completeCurrentStoryMission(ch);
        }
      }
      return;
    }

    if (ch.type === 'wanted_escape') {
      showBeaconAt(ch.finish.x, ch.finish.z);
      const distFromStart = Math.hypot(px - ch.start.x, pz - ch.start.z);
      const distToFinish = Math.hypot(px - ch.finish.x, pz - ch.finish.z);
      this.storyLiveHint = {
        label: this.wantedStars > 0 ? `Fuja p/ ${ch.finish.label} (${this.wantedStars}★)` : `Vá p/ ${ch.finish.label}`,
        timeLeft: this.storyTimeLeft > 0 ? this.storyTimeLeft : undefined,
      };
      const reachedHideout = distToFinish <= ch.finish.radius + 8;
      const evadedFarAway =
        !ch.stripWeapons &&
        this.wantedStars === 0 &&
        this.policeDispatchTimer <= 0 &&
        distFromStart > 140;
      if (reachedHideout || evadedFarAway) {
        this.wantedStars = 0;
        this.policeDispatchTimer = 0;
        this.completeCurrentStoryMission(ch);
      }
    }
  }

  private triggerCutscene(opts: {
    title: string;
    speaker: string;
    text: string;
    tone?: SubtitleMessage['tone'];
    focusX: number;
    focusY?: number;
    focusZ: number;
    duration?: number;
    dist?: number;
    height?: number;
    sweep?: number;
  }): void {
    const baseYaw = this.camYaw;
    const sweep = opts.sweep ?? 0.95;
    const duration = opts.duration ?? 3.4;
    this.activeCutscene = {
      title: opts.title,
      shots: [
        {
          speaker: opts.speaker,
          text: opts.text,
          tone: opts.tone ?? 'neutral',
          focusX: opts.focusX,
          focusY: opts.focusY ?? getGroundHeight(opts.focusX, opts.focusZ) + 1.8,
          focusZ: opts.focusZ,
          startYaw: baseYaw - sweep * 0.45,
          endYaw: baseYaw + sweep * 0.55,
          dist: opts.dist ?? 9.5,
          height: opts.height ?? 3.6,
          duration,
        },
      ],
      shotIndex: 0,
      shotElapsed: 0,
      totalElapsed: 0,
      totalDuration: duration,
    };
    this.keys.clear();
  }

  public skipCutscene(): void {
    if (!this.activeCutscene) return;
    this.activeCutscene = null;
    this.syncHud();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.keys.clear();
    this.isDraggingCam = false;
    if (paused) {
      this.releasePointerLock();
      cityAudio.stopEngine();
    } else {
      this.lastFreeMouseX = null;
      this.lastFreeMouseY = null;
    }
  }

  public startJob(
    type: JobType,
    missionId?: string,
    opts?: {
      missionIcon?: 'flower';
      fixedPickup?: { x: number; z: number; label: string };
      fixedTarget?: { x: number; z: number; label: string };
      customTitle?: string;
      customReward?: number;
    },
  ): void {
    if (this.currentInterior) {
      this.exitInterior();
    }

    if (this.suspectVehicle) {
      this.scene.remove(this.suspectVehicle.rig.root);
      const idx = this.vehicles.indexOf(this.suspectVehicle);
      if (idx >= 0) this.vehicles.splice(idx, 1);
      this.suspectVehicle = null;
    }
    this.fireHazardGroup.visible = false;
    this.raceWaypoints = [];
    this.raceStageIndex = 0;

    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    if (type === 'street_race') {
      if (!this.activeVehicle) {
        const racer = this.spawnVehicle('sports', 0xef4444, px + 3.2, pz + 2.4, 0, 'player_owned');
        this.enterVehicle(racer, false);
      }
      this.raceWaypoints = [
        { x: -64, z: -64, label: 'Checkpoint 1 · Midtown Norte' },
        { x: -64, z: -320, label: 'Checkpoint 2 · Borda do Central Park' },
        { x: 192, z: 192, label: 'Checkpoint 3 · Wall Street' },
        { x: 320, z: 64, label: 'Linha de Chegada · Brooklyn' },
      ];
      this.raceStageIndex = 0;
      const first = this.raceWaypoints[0];
      this.activeJob = {
        type: 'street_race',
        title: 'Corrida Clandestina NYC',
        stage: 'pickup',
        targetX: first.x,
        targetZ: first.z,
        targetLabel: first.label,
        reward: 680,
        timeLeft: 135,
        progress: 0,
        goal: this.raceWaypoints.length,
      };
      if (missionId) this.markMissionDone(missionId);
      this.updateJobBeacon();
      cityAudio.playHorn();
      this.showSubtitle(
        'Organizador da Racha',
        'Largada liberada! Passe pelos 4 checkpoints rápido para faturar $680!',
        'hostile',
        5.0,
      );
      this.showToast('Corrida Clandestina iniciada! Siga para o Checkpoint 1!');
      this.triggerCutscene({
        title: 'Corrida Clandestina NYC',
        speaker: 'Organizador da Racha',
        text: 'Largada liberada! Passe pelos 4 checkpoints rápido para faturar $680!',
        tone: 'hostile',
        focusX: this.activeVehicle ? this.activeVehicle.x : px,
        focusZ: this.activeVehicle ? this.activeVehicle.z : pz,
        duration: 3.6,
        dist: 10.5,
        height: 3.2,
      });
      this.syncHud();
      return;
    }

    if (type === 'burger_shift') {
      this.equipTempOrOwnedOutfit('mcbob_uniform');
      this.activeJob = {
        type: 'burger_shift',
        title: "Atendente Mc'Junior's",
        stage: 'counter',
        targetX: 128,
        targetZ: -132,
        targetLabel: "Balcão Mc'Junior's",
        reward: 220,
        timeLeft: 120,
        progress: 0,
        goal: 4,
      };
      this.callbacks.onStartBurgerShift();
      this.syncHud();
      return;
    }

    if (type === 'police_duty') {
      if (this.karma <= -25) {
        this.showToast('A NYPD não contrata Vilões! Melhore seu Karma primeiro.');
        return;
      }
      this.equipTempOrOwnedOutfit('nypd_uniform');
      this.pistolEquipped = true;
      this.bobRig.pistolMesh.visible = true;
      if (this.activeVehicle) this.exitCurrentVehicle();
      const cruiser = this.spawnVehicle('police', 0xf8fafc, -250, -110, 0, 'player_owned');
      this.enterVehicle(cruiser, false);

      const spot = this.pickFarRoadSpot(cruiser.x, cruiser.z, 190, 340);
      const suspect = this.spawnVehicle('sports', 0x18181b, spot.x, spot.z, 0, 'suspect');
      suspect.speed = 19;
      suspect.aiDirX = 1;
      suspect.aiDirZ = 0;
      this.suspectVehicle = suspect;

      this.activeJob = {
        type: 'police_duty',
        title: 'Policial NYPD · Perseguição',
        stage: 'intercept',
        targetX: suspect.x,
        targetZ: suspect.z,
        targetLabel: getDistrictName(suspect.x, suspect.z),
        reward: 380,
        timeLeft: 110,
      };
      this.updateJobBeacon();
      this.showSubtitle(
        'Rádio NYPD',
        'Oficial Bob em serviço! Pistola NYPD liberada ([X]). Intercepte o carro suspeito ou prenda ladrões de loja!',
        'police',
        5.0,
      );
      if (missionId) this.markMissionDone(missionId);
      this.triggerCutscene({
        title: 'Turno NYPD · Perseguição',
        speaker: 'Rádio NYPD',
        text: 'Oficial Bob em serviço! Intercepte o esportivo preto pelas avenidas!',
        tone: 'police',
        focusX: cruiser.x,
        focusZ: cruiser.z,
        duration: 3.6,
        dist: 10.8,
        height: 3.6,
      });
      this.syncHud();
      return;
    }

    if (type === 'firefighter') {
      this.equipTempOrOwnedOutfit('fdny_uniform');
      if (this.activeVehicle) this.exitCurrentVehicle();
      const truck = this.spawnVehicle('firetruck', 0xdc2626, 250, -110, 0, 'player_owned');
      this.enterVehicle(truck, false);

      const spot = this.pickFarRoadSpot(truck.x, truck.z, 170, 340);
      this.fireHazardGroup.position.set(spot.x, 0, spot.z);
      this.fireHazardGroup.visible = true;

      this.activeJob = {
        type: 'firefighter',
        title: 'Bombeiro FDNY · Incêndio',
        stage: 'extinguish',
        targetX: spot.x,
        targetZ: spot.z,
        targetLabel: getDistrictName(spot.x, spot.z),
        reward: 420,
        timeLeft: 115,
        progress: 0,
        goal: 100,
      };
      this.updateJobBeacon();
      this.showSubtitle(
        'Central FDNY',
        'Bombeiro Bob, corra até o incêndio e segure Espaço ou Clique para jogar água!',
        'neutral',
        5,
      );
      if (missionId) this.markMissionDone(missionId);
      this.triggerCutscene({
        title: 'Emergência FDNY',
        speaker: 'Central FDNY',
        text: 'Bombeiro Bob, corra até o incêndio e use o jato de água!',
        tone: 'neutral',
        focusX: truck.x,
        focusZ: truck.z,
        duration: 3.6,
        dist: 12.2,
        height: 4.0,
      });
      this.syncHud();
      return;
    }

    if (opts?.fixedPickup && opts?.fixedTarget) {
      const fp = opts.fixedPickup;
      this.activeJob = {
        type,
        title: opts.customTitle ?? 'Missão em Nova York',
        stage: 'pickup',
        targetX: fp.x,
        targetZ: fp.z,
        targetLabel: fp.label,
        reward: opts.customReward ?? 320,
        timeLeft: 165,
        missionIcon: opts.missionIcon,
        nextTarget: opts.fixedTarget,
      };
      if (missionId) this.markMissionDone(missionId);
      this.updateJobBeacon();
      this.showToast(`Missão aceita! Primeiro passe em: ${fp.label}`);
      this.triggerCutscene({
        title: this.activeJob.title,
        speaker: 'Nova Missão',
        text: `Primeiro objetivo: siga até ${fp.label}.`,
        tone: 'friendly',
        focusX: px,
        focusZ: pz,
        duration: 3.4,
        dist: 9.0,
        height: 3.5,
      });
      this.syncHud();
      return;
    }

    if (opts?.fixedTarget) {
      const ft = opts.fixedTarget;
      this.activeJob = {
        type,
        title:
          opts.customTitle ??
          (opts.missionIcon === 'flower'
            ? 'Entregar Flores em Manhattan'
            : 'Missão em Nova York'),
        stage: 'dropoff',
        targetX: ft.x,
        targetZ: ft.z,
        targetLabel: ft.label,
        reward: opts.customReward ?? (opts.missionIcon === 'flower' ? 280 : 260),
        timeLeft: 135,
        missionIcon: opts.missionIcon,
      };
      if (missionId) this.markMissionDone(missionId);
      this.updateJobBeacon();
      this.showToast(
        opts.missionIcon === 'flower'
          ? `Flores pegas! Entregue em ${ft.label} (flor piscando no mapa)!`
          : `Missão aceita: vá até ${ft.label}!`,
      );
      this.triggerCutscene({
        title: this.activeJob.title,
        speaker: 'Nova Missão',
        text: `Leve até ${ft.label} para receber $${this.activeJob.reward}!`,
        tone: 'friendly',
        focusX: px,
        focusZ: pz,
        duration: 3.4,
        dist: 9.0,
        height: 3.5,
      });
      this.syncHud();
      return;
    }

    if (type === 'paramedic') {
      this.equipTempOrOwnedOutfit('fdny_uniform');
    } else if (type === 'security_vip') {
      this.equipTempOrOwnedOutfit('vice_suit');
    }

    const spot = this.pickFarRoadSpot(px, pz, 210);
    const reward =
      type === 'delivery'
        ? 240
        : type === 'taxi'
          ? 220
          : type === 'bus'
            ? 360
            : type === 'paramedic'
              ? 340
              : type === 'security_vip'
                ? 310
                : type === 'tourist_guide'
                  ? 290
                  : type === 'trash_collector'
                    ? 270
                    : 420;
    const title =
      type === 'delivery'
        ? 'Entregador Expresso'
        : type === 'taxi'
          ? 'Motorista de Táxi'
          : type === 'bus'
            ? 'Motorista de Ônibus'
            : type === 'paramedic'
              ? 'Paramédico FDNY'
              : type === 'security_vip'
                ? 'Segurança VIP Midtown'
                : type === 'tourist_guide'
                  ? 'Guia Turístico NYC'
                  : type === 'trash_collector'
                    ? 'Coletor Urbano NYC'
                    : 'Transporte de Carga';

    const stageLabel =
      type === 'paramedic'
        ? 'Emergência · ' + getDistrictName(spot.x, spot.z)
        : type === 'security_vip'
          ? 'VIP · ' + getDistrictName(spot.x, spot.z)
          : getDistrictName(spot.x, spot.z);

    this.activeJob = {
      type,
      title,
      stage: 'pickup',
      targetX: spot.x,
      targetZ: spot.z,
      targetLabel: stageLabel,
      reward,
      timeLeft: type === 'cargo' || type === 'bus' || type === 'tourist_guide' ? 110 : 90,
    };

    if (missionId) this.markMissionDone(missionId);
    this.updateJobBeacon();
    this.showToast(`Trabalho iniciado: vá até ${this.activeJob.targetLabel}!`);
    this.triggerCutscene({
      title: this.activeJob.title,
      speaker: 'Missão Iniciada',
      text: `Siga até ${this.activeJob.targetLabel} para ganhar $${this.activeJob.reward}!`,
      tone: 'friendly',
      focusX: px,
      focusZ: pz,
      duration: 3.2,
      dist: 9.2,
      height: 3.4,
    });
    this.syncHud();
  }

  private equipTempOrOwnedOutfit(outfitId: string): void {
    const outfit = OUTFIT_CATALOG.find((o) => o.id === outfitId);
    if (!outfit) return;
    if (!this.ownedOutfits.includes(outfitId)) {
      this.ownedOutfits.push(outfitId);
    }
    this.activeOutfitId = outfitId;
    applyOutfitToRig(this.bobRig, outfit);
    this.savePersistence();
  }

  private markMissionDone(id: string): void {
    if (!this.completedMissions.includes(id)) {
      this.completedMissions.push(id);
      this.savePersistence();
    }
  }

  public completeBurgerShift(ordersServed: number): void {
    const payout = ordersServed * 55;
    const karmaGain = ordersServed * 5;
    this.money += payout;
    this.changeKarma(karmaGain);
    this.activeJob = null;
    this.markMissionDone('mission_carlos');
    this.savePersistence();
    cityAudio.playCash();
    this.showSubtitle(
      'Chefe Carlos',
      `Mandou muito bem no balcão, Bob! Toma seus $${payout}.`,
      'friendly',
      4.5,
    );
    this.syncHud();
  }

  public buyBurgerItem(item: BurgerMenuItem): boolean {
    const price = this.getAdjustedPrice(item.price);
    if (this.money < price) {
      this.showToast(`Dinheiro insuficiente ($${price})!`);
      return false;
    }
    this.money -= price;
    this.bobHp = Math.min(this.bobMaxHp, this.bobHp + item.heal);
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Bob comeu ${item.name}! Saúde: ${this.bobHp}/${this.bobMaxHp}`);
    this.syncHud();
    return true;
  }

  public buyGearItem(item: ShopGearItem): boolean {
    if (item.effect === 'sprint_boots' && this.hasSprintBoots) {
      this.showToast('Você já está usando o Tênis Turbo NYC!');
      return false;
    }
    if (item.effect === 'police_scanner' && this.hasPoliceScanner) {
      this.showToast('Você já possui o Rádio Scanner Anti-NYPD!');
      return false;
    }
    const price = this.getAdjustedPrice(item.price);
    if (this.money < price) {
      this.showToast(`Dinheiro insuficiente ($${price})!`);
      return false;
    }
    this.money -= price;
    if (item.effect === 'energy_heal') {
      this.bobHp = Math.min(this.bobMaxHp, this.bobHp + 45);
    } else if (item.effect === 'heal_full') {
      this.bobHp = this.bobMaxHp;
    } else if (item.effect === 'armor_50') {
      this.armor = Math.min(100, this.armor + 50);
    } else if (item.effect === 'armor_100') {
      this.armor = 100;
    } else if (item.effect === 'sprint_boots') {
      this.hasSprintBoots = true;
    } else if (item.effect === 'police_scanner') {
      this.hasPoliceScanner = true;
    }
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Comprou ${item.name}!`);
    this.syncHud();
    return true;
  }

  public cancelJob(): void {
    this.activeJob = null;
    this.jobBeacon.visible = false;
    this.fireHazardGroup.visible = false;
    if (this.suspectVehicle) {
      this.scene.remove(this.suspectVehicle.rig.root);
      const idx = this.vehicles.indexOf(this.suspectVehicle);
      if (idx >= 0) this.vehicles.splice(idx, 1);
      this.suspectVehicle = null;
    }
    this.raceWaypoints = [];
    this.raceStageIndex = 0;
    this.showToast('Trabalho cancelado.');
    this.syncHud();
  }

  public donateForKarma(): boolean {
    if (this.money < 100) {
      this.showToast('Doação comunitária custa $100.');
      return false;
    }
    this.money -= 100;
    this.changeKarma(18);
    this.savePersistence();
    cityAudio.playPoliceEvaded();
    this.showToast('Você doou $100 para a comunidade! (+18 Karma)');
    this.syncHud();
    return true;
  }

  public buyOrEquipOutfit(item: OutfitItem): boolean {
    const owned = this.ownedOutfits.includes(item.id);
    if (!owned) {
      const price = this.getAdjustedPrice(item.price);
      if (this.money < price) {
        this.showToast('Dinheiro insuficiente para comprar esta roupa.');
        return false;
      }
      this.money -= price;
      this.ownedOutfits.push(item.id);
    }
    this.activeOutfitId = item.id;
    applyOutfitToRig(this.bobRig, item);
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Bob vestiu: ${item.name}!`);
    this.syncHud();
    return true;
  }

  private rebuildBobRigInPlace(): void {
    const prevRoot = this.bobRig?.root;
    const prevPos = prevRoot ? prevRoot.position.clone() : null;
    const prevRotY = prevRoot ? prevRoot.rotation.y : 0;
    const prevVis = prevRoot ? prevRoot.visible : true;
    const prevPistol = this.pistolEquipped;
    if (prevRoot) this.scene.remove(prevRoot);
    this.bobRig = this.buildBobRig(this.settings.tier);
    if (prevPos) this.bobRig.root.position.copy(prevPos);
    this.bobRig.root.rotation.y = prevRotY;
    this.bobRig.root.visible = prevVis;
    this.bobRig.pistolMesh.visible = prevPistol;
    this.scene.add(this.bobRig.root);
  }

  public buyOrEquipHaircut(item: HaircutItem): boolean {
    if (this.activeHairStyle === item.id) return true;
    const price = item.price > 0 ? this.getAdjustedPrice(item.price) : 0;
    if (price > 0 && this.money < price) {
      this.showToast('Dinheiro insuficiente para este corte de cabelo.');
      return false;
    }
    this.money -= price;
    this.activeHairStyle = item.id;
    this.rebuildBobRigInPlace();
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Novo corte de cabelo: ${item.name}!`);
    this.syncHud();
    return true;
  }

  public setPlayerHairColor(hex: number, label: string): void {
    this.activeHairColor = hex;
    this.rebuildBobRigInPlace();
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Cor do cabelo alterada para ${label}!`);
    this.syncHud();
  }

  public buyVehicle(item: VehicleCatalogItem): boolean {
    const price = this.getAdjustedPrice(item.price);
    if (this.money < price) {
      this.showToast('Dinheiro insuficiente! Trabalhe na cidade.');
      return false;
    }
    this.money -= price;
    const saved: GarageCar = {
      id: `car-${Date.now()}`,
      kind: item.kind,
      name: item.name,
      colorHex: item.colorHex,
      acquiredVia: 'comprado',
    };
    this.garage.push(saved);
    this.savePersistence();
    cityAudio.playCash();
    if (this.currentInterior) this.exitInterior();
    this.spawnSavedCarNearBob(saved);
    this.showToast(`${item.name} comprado e entregue!`);
    this.syncHud();
    return true;
  }

  public summonGarageCar(car: GarageCar): void {
    if (this.currentInterior) this.exitInterior();
    this.spawnSavedCarNearBob(car);
    this.showToast(`${car.name} retirado da garagem!`);
    this.syncHud();
  }

  public getWorkshopVehicleInfo(): {
    name: string;
    hpPct: number;
    repairCost: number;
    paintCost: number;
    colorHex: number;
    isDamaged: boolean;
  } | null {
    const v =
      this.activeVehicle ??
      (this.lastDrivenVehicle && this.vehicles.includes(this.lastDrivenVehicle)
        ? this.lastDrivenVehicle
        : null);
    if (!v) return null;
    const hpPct = Math.max(0, Math.min(100, Math.round((v.hp / v.maxHp) * 100)));
    const damageRatio = 1 - hpPct / 100;
    const repairCost =
      hpPct >= 100 ? 0 : this.getAdjustedPrice(Math.round(60 + damageRatio * 140));
    const paintCost = this.getAdjustedPrice(120);
    return {
      name: v.name,
      hpPct,
      repairCost,
      paintCost,
      colorHex: v.colorHex,
      isDamaged: hpPct < 100,
    };
  }

  public repairWorkshopVehicle(): boolean {
    const v =
      this.activeVehicle ??
      (this.lastDrivenVehicle && this.vehicles.includes(this.lastDrivenVehicle)
        ? this.lastDrivenVehicle
        : null);
    if (!v) {
      this.showToast('Entre ou estacione um carro para consertar na Super Cars Zone!');
      return false;
    }
    if (v.hp >= v.maxHp) {
      this.showToast(`${v.name} já está com 100% de integridade!`);
      return false;
    }
    const damageRatio = 1 - Math.max(0, v.hp / v.maxHp);
    const cost = this.getAdjustedPrice(Math.round(60 + damageRatio * 140));
    if (this.money < cost) {
      this.showToast(`Conserto custa $${cost}! Dinheiro insuficiente.`);
      return false;
    }
    this.money -= cost;
    v.hp = v.maxHp;
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`${v.name} consertado 100%! (-$${cost})`);
    this.syncHud();
    return true;
  }

  public repaintWorkshopVehicle(colorHex: number): boolean {
    const v =
      this.activeVehicle ??
      (this.lastDrivenVehicle && this.vehicles.includes(this.lastDrivenVehicle)
        ? this.lastDrivenVehicle
        : null);
    if (!v) {
      this.showToast('Entre ou retire um carro para pintar na Super Cars Zone!');
      return false;
    }
    const cost = this.getAdjustedPrice(120);
    if (this.money < cost) {
      this.showToast(`Pintura custa $${cost}! Dinheiro insuficiente.`);
      return false;
    }
    this.money -= cost;
    v.colorHex = colorHex;
    v.rig.paintMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;
      if (mat && mat.color) mat.color.setHex(colorHex);
    });
    // Also update matching saved car in garage if it exists
    const matching = this.garage.find((c) => c.kind === v.kind && c.name === v.name);
    if (matching) matching.colorHex = colorHex;
    if (this.wantedStars > 0) {
      this.wantedStars = 0;
      this.policeDispatchTimer = 0;
      this.policeInSight = false;
      this.evadeTimer = 0;
      this.arrestProgress = 0;
    }
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`${v.name} pintado com nova cor! (-$${cost})`);
    this.syncHud();
    return true;
  }

  public repaintGarageCar(carId: string, colorHex: number): boolean {
    const car = this.garage.find((c) => c.id === carId);
    if (!car) return false;
    const cost = this.getAdjustedPrice(120);
    if (this.money < cost) {
      this.showToast(`Pintura custa $${cost}! Dinheiro insuficiente.`);
      return false;
    }
    this.money -= cost;
    car.colorHex = colorHex;
    const live = this.vehicles.find(
      (v) => v.role === 'player_owned' && v.kind === car.kind && v.name === car.name,
    );
    if (live) {
      live.colorHex = colorHex;
      live.rig.paintMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;
        if (mat && mat.color) mat.color.setHex(colorHex);
      });
    }
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`${car.name} repintado na garagem! (-$${cost})`);
    this.syncHud();
    return true;
  }

  public buyGunShopItem(item: GunShopItem): boolean {
    if (item.id === 'pistol_9mm' && this.hasPistol) {
      this.showToast('Você já possui a Pistola Tática 9mm!');
      return false;
    }
    if (item.id === 'bulletproof_vest' && this.armor >= 100) {
      this.showToast('Seu Colete à Prova de Balas já está em 100%!');
      return false;
    }
    const price = this.getAdjustedPrice(item.price);
    if (this.money < price) {
      this.showToast(`Dinheiro insuficiente ($${price})!`);
      return false;
    }
    this.money -= price;
    if (item.id === 'pistol_9mm') {
      this.hasPistol = true;
      this.pistolEquipped = true;
      this.bobRig.pistolMesh.visible = true;
      this.showToast('Pistola 9mm comprada e equipada! Aperte [X] para guardar/sacar e Clique para atirar.');
    } else {
      this.armor = 100;
      this.showToast('Colete à Prova de Balas equipado (100% Blindagem)!');
    }
    this.savePersistence();
    cityAudio.playCash();
    this.syncHud();
    return true;
  }

  public buyHouse(houseId: HouseId): boolean {
    const house = HOUSE_CATALOG.find((h) => h.id === houseId);
    if (!house) return false;
    if (houseId === this.activeHomeId) {
      this.showToast(`${house.name} já é a Sua Casa!`);
      return true;
    }
    const price = house.price === 0 ? 0 : this.getAdjustedPrice(house.price);
    if (this.money < price) {
      this.showToast(`Dinheiro insuficiente ($${price}) para comprar ${house.name}!`);
      return false;
    }
    this.money -= price;
    this.ownedHouses = [houseId];
    this.activeHomeId = houseId;
    this.cityBuild?.updateOwnedHouseVisuals(houseId);
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(
      `Agora ${house.name} é a SUA CASA! A casa anterior voltou para Casa à Venda.`,
    );
    this.syncHud();
    return true;
  }

  public setActiveHome(houseId: HouseId): void {
    const house = HOUSE_CATALOG.find((h) => h.id === houseId);
    if (!house) return;
    if (house.price > 0 && houseId !== this.activeHomeId) {
      this.buyHouse(houseId);
      return;
    }
    this.ownedHouses = [houseId];
    this.activeHomeId = houseId;
    this.cityBuild?.updateOwnedHouseVisuals(houseId);
    this.savePersistence();
    this.showToast(`${house.name} agora é a Sua Casa!`);
    this.syncHud();
  }

  public fastTravelHome(houseId: HouseId): void {
    if (houseId !== this.activeHomeId) return;
    const house = HOUSE_CATALOG.find((h) => h.id === houseId);
    if (!house) return;
    this.activeHomeId = houseId;
    this.outdoorSave = { x: house.x, z: house.doorZ + 4, yaw: 0 };
    this.cityBuild?.updateStreaming(house.x, house.doorZ, this.getStreamRadius(), 2, 0, 0, 0);
    this.savePersistence();
    this.enterInterior(house.id);
  }

  public togglePistol(): void {
    if (this.currentInterior === 'prison') {
      this.showToast('Armas não são permitidas dentro da prisão!');
      return;
    }
    const canCarry = this.hasPistol || this.activeJob?.type === 'police_duty';
    if (!canCarry) {
      this.showToast('Compre a Pistola 9mm na Loja de Armas ou trabalhe como Policial!');
      return;
    }
    this.pistolEquipped = !this.pistolEquipped;
    if (!this.pistolEquipped) {
      this.aimToggle = false;
      this.isRightMouseAiming = false;
      this.aimOnTarget = false;
      this.aimDistanceM = null;
    }
    this.bobRig.pistolMesh.visible = this.pistolEquipped;
    this.showToast(
      this.pistolEquipped
        ? 'Pistola 9mm equipada! [Dir.]/[V] Mirar · [Esq.]/[K] Atirar · [X] Guardar.'
        : 'Pistola guardada no coldre.',
    );
    this.syncHud();
  }

  public payPrisonBail(): boolean {
    if (this.currentInterior !== 'prison') return false;
    if (this.money < 1200) {
      this.showToast('Você precisa de $1.200 para pagar a fiança! Cumpra as 5 missões da prisão.');
      return false;
    }
    this.money -= 1200;
    this.savePersistence();
    cityAudio.playCash();
    this.releaseFromPrison('Você pagou $1.200 de fiança e foi liberado da Penitenciária de NYC!');
    return true;
  }

  private releaseFromPrison(message: string): void {
    this.prisonTasksDone = [];
    this.wantedStars = 0;
    this.bobHp = this.bobMaxHp;
    this.outdoorSave = { x: -250, z: -126, yaw: 0 };
    if (this.interiorBuild) {
      this.scene.remove(this.interiorBuild.group);
      this.interiorBuild.disposables.forEach((d) => d.dispose());
      this.interiorBuild = null;
    }
    this.interiorClerk = null;
    this.currentInterior = null;

    if (this.cityBuild) this.cityBuild.group.visible = true;
    this.volumetricGroup.visible = this.settings.tier !== 'low';
    this.skyDome.visible = true;
    this.sunDiscMesh.visible = true;
    this.moonDiscMesh.visible = true;
    for (const m of this.missionMarkers) m.visible = true;
    for (const v of this.vehicles) v.rig.root.visible = true;
    for (const n of this.npcs) n.rig.root.visible = true;
    if (this.activeJob) {
      this.updateJobBeacon();
      if (this.activeJob.type === 'firefighter') {
        this.fireHazardGroup.visible = true;
      }
    }
    if (this.gpsWaypoint) this.gpsBeacon.visible = true;
    this.particleInstanced.visible = true;
    this.updateDayNightCycle(0);

    this.bobX = this.outdoorSave.x;
    this.bobZ = this.outdoorSave.z;
    this.bobYaw = this.outdoorSave.yaw;
    this.camYaw = this.bobYaw + Math.PI;
    this.bobRig.root.position.set(this.bobX, getGroundHeight(this.bobX, this.bobZ), this.bobZ);
    this.bobRig.root.rotation.y = this.bobYaw;
    this.cityBuild?.updateStreaming(this.bobX, this.bobZ, this.getStreamRadius(), 2, 0, 0, 0);

    cityAudio.playPoliceEvaded();
    this.showSubtitle('Guarda Johnson', message, 'police', 5.0);
    this.showToast(message);
    this.syncHud();
  }

  public surrenderToPolice(): void {
    if (this.wantedStars === 0 || this.busted) return;
    if (this.currentInterior) this.exitInterior();
    if (this.activeVehicle) this.exitCurrentVehicle();

    this.busted = true;
    this.paused = true;
    this.releasePointerLock();
    this.lastBustedReason = 'surrendered';
    const fineAmount =
      this.money > 0
        ? Math.min(this.money, Math.min(250, Math.max(40, Math.round(this.money * 0.1))))
        : 0;
    this.money = Math.max(0, this.money - fineAmount);
    this.changeKarma(5);
    this.savePersistence();
    cityAudio.playPoliceEvaded();
    this.callbacks.onBusted({
      reason: 'surrendered',
      fineAmount,
      lostStars: this.wantedStars,
      goesToPrison: true,
    });
  }

  // Interactive multi-turn street NPC conversation options
  public handleStreetChatOption(
    option: 'greet' | 'continue' | 'ask_beach' | 'ask_park' | 'ask_market' | 'close',
  ): void {
    const target = this.streetChatTarget;
    if (!target) return;
    const npc = this.npcs.find((n) => n.id === target.npcId);
    const alignment = getKarmaAlignment(this.karma);
    const speakerLabel = `${target.npcName} · ${alignment}`;

    if (option === 'close') {
      if (npc) {
        npc.chatting = false;
        npc.reactionPose = 'neutral';
        npc.aiTimer = 2.0;
      }
      this.streetChatTarget = null;
      const byeLine =
        alignment === 'Vilão'
          ? 'Finalmente! Vai embora e não me arruma problema...'
          : alignment === 'Herói de NYC'
            ? 'Foi uma honra falar com você, Herói! Bom trabalho em Nova York!'
            : alignment === 'Suspeito'
              ? 'Tá bom, segue seu caminho aí... tô de olho.'
              : 'Valeu pelo papo! Bom passeio por Nova York.';
      this.showSubtitle(
        target.npcName,
        byeLine,
        alignment === 'Vilão' ? 'hostile' : alignment === 'Herói de NYC' ? 'friendly' : 'neutral',
        3.4,
      );
      this.syncHud();
      return;
    }

    target.turnCount += 1;
    target.lastTopic = option;
    this.streetChatTimer = 18;
    if (npc) {
      npc.chatting = true;
      npc.idleBehavior = 'none';
      npc.rig.phoneMesh.visible = false;
      npc.yaw = Math.atan2(this.bobX - npc.x, this.bobZ - npc.z);
    }

    if (option === 'greet') {
      if (alignment === 'Vilão') {
        const scaredLine =
          target.personality === 'tough'
            ? 'Sei muito bem da sua fama, criminoso! Passa longe daqui!'
            : 'Ai, não! Você é aquele vilão da cidade! Socorro, vou chamar a polícia!';
        this.showSubtitle(speakerLabel, scaredLine, 'hostile', 5.2);
        if (npc) {
          npc.chatting = false;
          npc.reactionPose = 'scared';
          npc.aiState = 'flee';
          npc.aiTimer = 5.0;
        }
        if (this.wantedStars === 0 && target.personality === 'timid' && Math.random() < 0.25) {
          this.addWantedStars(1);
        }
        this.streetChatTarget = null;
      } else if (alignment === 'Herói de NYC') {
        if (npc) npc.reactionPose = 'wave';
        const heroLines = [
          'Uau! Você é o Herói de Nova York mesmo! Obrigado por proteger nosso bairro!',
          'Incrível falar com você pessoalmente! Toda a cidade admira o que você faz!',
        ];
        this.showSubtitle(
          speakerLabel,
          heroLines[Math.floor(Math.random() * heroLines.length)],
          'friendly',
          5.5,
        );
      } else if (alignment === 'Suspeito') {
        if (npc) npc.reactionPose = 'talk';
        const susLines = [
          'Hm... você tem uma cara meio suspeita, rapaz. O que você quer exatamente?',
          'Não quero confusão, tá? Fala rápido o que precisa e segue seu caminho.',
        ];
        this.showSubtitle(
          speakerLabel,
          susLines[Math.floor(Math.random() * susLines.length)],
          'neutral',
          5.2,
        );
      } else {
        if (npc) npc.reactionPose = 'talk';
        const pool = STRANGER_REACTIONS[target.personality];
        const line = pool[Math.floor(Math.random() * pool.length)];
        const tone: SubtitleMessage['tone'] =
          target.personality === 'tough' || target.personality === 'hurried'
            ? 'hostile'
            : 'friendly';
        this.showSubtitle(speakerLabel, line, tone, 5.5);
      }
    } else if (option === 'continue') {
      if (npc) {
        npc.reactionPose =
          alignment === 'Herói de NYC'
            ? 'wave'
            : alignment === 'Vilão'
              ? 'scared'
              : 'talk';
      }
      if (alignment === 'Herói de NYC') {
        const heroMore = [
          'Se precisar de qualquer informação, Nova York inteira está do seu lado!',
          'Os comerciantes vivem comentando que ficou bem mais seguro andar por aqui!',
          'Pode contar com a gente, Herói! A Times Square brilha mais com você na cidade.',
        ];
        this.showSubtitle(
          speakerLabel,
          heroMore[(target.turnCount - 1) % heroMore.length],
          'friendly',
          5.5,
        );
      } else if (alignment === 'Suspeito') {
        this.showSubtitle(
          speakerLabel,
          'Ouvi dizer que a polícia anda patrulhando mais depois das últimas confusões... toma cuidado.',
          'neutral',
          5.5,
        );
      } else {
        const pool = STREET_CONTINUE_LINES[target.personality];
        const line = pool[(target.turnCount - 1) % pool.length];
        const tone: SubtitleMessage['tone'] =
          target.personality === 'tough' && target.turnCount % 2 === 1
            ? 'neutral'
            : 'friendly';
        this.showSubtitle(speakerLabel, line, tone, 5.8);
      }
    } else if (option === 'ask_beach') {
      if (npc) npc.reactionPose = 'talk';
      this.setGpsWaypoint(0, 562, 'Praia de Coney');
      this.showSubtitle(
        speakerLabel,
        alignment === 'Suspeito'
          ? 'A praia fica no extremo Sul... marquei no mapa, só não arruma confusão lá.'
          : 'A Praia e o Calçadão ficam lá no extremo Sul! Marquei o pino azul no seu mapa.',
        'friendly',
        5.5,
      );
    } else if (option === 'ask_park') {
      if (npc) npc.reactionPose = 'talk';
      this.setGpsWaypoint(0, -256, 'Central Park');
      this.showSubtitle(
        speakerLabel,
        alignment === 'Herói de NYC'
          ? 'Para você, qualquer coisa! O Central Park fica ao Norte — já pus no seu GPS!'
          : 'O Central Park fica subindo para o Norte de Midtown! Coloquei no seu GPS.',
        'friendly',
        5.5,
      );
    } else if (option === 'ask_market') {
      if (npc) npc.reactionPose = 'talk';
      this.setGpsWaypoint(-128, 124, 'Mercado 24H');
      this.showSubtitle(
        speakerLabel,
        alignment === 'Suspeito'
          ? 'O Mercado 24H fica a Sudoeste... espero que você só vá fazer compras.'
          : 'O Mercado 24H fica descendo para Sudoeste, ao lado do Banco de Nova York! Já marquei no mapa.',
        alignment === 'Suspeito' ? 'neutral' : 'friendly',
        5.5,
      );
    }
    this.syncHud();
  }

  public setCustomGps(x: number, z: number, label: string): void {
    this.setGpsWaypoint(x, z, label);
    this.showToast(`GPS marcado para ${label}!`);
    this.syncHud();
  }

  public clearGps(): void {
    this.gpsWaypoint = null;
    this.gpsBeacon.visible = false;
    this.syncHud();
  }

  public travelBySubway(stationId: string): void {
    const target = SUBWAY_STATIONS.find((s) => s.id === stationId);
    if (!target) return;
    const fare = this.getAdjustedPrice(15);
    if (this.money < fare) {
      this.showToast(`Passagem de metrô custa $${fare}!`);
      return;
    }
    this.money -= fare;
    if (this.activeVehicle) this.exitCurrentVehicle();
    if (this.currentInterior) this.exitInterior();
    this.bobX = target.x + 3.2;
    this.bobZ = target.z + 2.5;
    this.bobRig.root.position.set(
      this.bobX,
      getGroundHeight(this.bobX, this.bobZ),
      this.bobZ,
    );
    this.cityBuild?.updateStreaming(this.bobX, this.bobZ, this.getStreamRadius(), 2, 0, 0, 0);
    this.savePersistence();
    cityAudio.playCarEnter();
    this.showToast(`Você desembarcou no Metrô ${target.name} (-$${fare})`);
    this.syncHud();
  }

  private setGpsWaypoint(x: number, z: number, label: string): void {
    this.gpsWaypoint = { x, z, label };
    this.gpsBeacon.position.set(x, 29, z);
    this.gpsBeacon.visible = this.currentInterior === null;
  }

  private showSubtitle(
    speaker: string,
    text: string,
    tone: SubtitleMessage['tone'] = 'neutral',
    duration = 15,
  ): void {
    this.subtitle = { speaker, text, tone, timeLeft: Math.max(duration, 15) };
  }

  private getAdjustedPrice(basePrice: number): number {
    if (this.karma <= -25) return Math.round(basePrice * 1.25);
    if (this.karma >= 50) return Math.round(basePrice * 0.85);
    return basePrice;
  }

  private spawnSavedCarNearBob(car: GarageCar): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    if (this.activeVehicle) this.exitCurrentVehicle();
    const spawnX = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, px + 4.5));
    const spawnZ = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, pz + 4.5));
    const v = this.spawnVehicle(
      car.kind,
      car.colorHex,
      spawnX,
      spawnZ,
      0,
      'player_owned',
    );
    this.enterVehicle(v, false);
  }

  public recoverFromBusted(): void {
    const wentToPrison =
      this.lastBustedReason === 'arrested' || this.lastBustedReason === 'surrendered';
    this.lastBustedReason = null;
    this.busted = false;
    this.paused = false;
    this.wantedStars = 0;
    this.policeDispatchTimer = 0;
    this.policeInSight = false;
    this.evadeTimer = 0;
    this.arrestProgress = 0;
    this.bobHp = this.bobMaxHp;

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      if (this.vehicles[i].role === 'police' && this.vehicles[i] !== this.activeVehicle) {
        this.scene.remove(this.vehicles[i].rig.root);
        this.vehicles.splice(i, 1);
      }
    }
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      if (this.npcs[i].role === 'cop') {
        this.scene.remove(this.npcs[i].rig.root);
        this.npcs.splice(i, 1);
      }
    }

    if (this.activeVehicle) this.exitCurrentVehicle();
    if (!wentToPrison && this.storyStage === 1) {
      this.failCurrentStoryMission('você foi derrubado');
    }
    if (wentToPrison) {
      this.enterInterior('prison', true);
      this.showSubtitle(
        'Guarda Johnson',
        'Bem-vindo à Penitenciária Estadual de NYC! Trabalhe na cozinha, refeitório, lavanderia, academia e elétrica (5 tarefas) — ou pague $1.200 de fiança!',
        'police',
        6.5,
      );
      this.syncHud();
      return;
    }

    if (this.currentInterior) this.exitInterior();
    const home = HOUSE_CATALOG.find((h) => h.id === this.activeHomeId) ?? HOUSE_CATALOG[0];
    this.bobX = home.x;
    this.bobZ = home.doorZ + 4;
    this.bobRig.root.position.set(this.bobX, getGroundHeight(this.bobX, this.bobZ), this.bobZ);
    this.bobRig.root.visible = true;
    this.showToast(`Bob recebeu alta médica e voltou para perto de ${home.name}.`);
    this.syncHud();
  }

  public getGarage(): GarageCar[] {
    return this.garage;
  }

  public getOwnedOutfits(): string[] {
    return this.ownedOutfits;
  }

  public getActiveOutfitId(): string {
    return this.activeOutfitId;
  }

  public getActiveHairStyle(): PlayerHairStyle {
    return this.activeHairStyle;
  }

  public getActiveHairColor(): number {
    return this.activeHairColor;
  }

  public getOwnedHouses(): HouseId[] {
    return this.ownedHouses;
  }

  public getActiveHomeId(): HouseId {
    return this.activeHomeId;
  }

  public hasOwnedPistol(): boolean {
    return this.hasPistol;
  }

  // ==================== INPUT & EVENTS ====================
  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (e.code === 'F6') {
      e.preventDefault();
      const order: GraphicsTier[] = ['low', 'medium', 'high'];
      const curIdx = order.indexOf(this.settings.tier);
      const nextTier = order[(curIdx + 1) % order.length];
      const nextSettings: GraphicsSettings = {
        ...this.settings,
        tier: nextTier,
        resolutionScale: 1.0,
      };
      this.applyGraphicsSettings(nextSettings);
      this.callbacks.onCycleQualityTier?.(nextTier);
      const label =
        nextTier === 'low'
          ? 'Qualidade: BAIXO (Sem partículas · Neblina curta · Máx. FPS)'
          : nextTier === 'medium'
            ? 'Qualidade: MÉDIO (Equilibrado · Era PS2)'
            : 'Qualidade: ALTO (Maior visão · Fumaça e faíscas)';
      this.showToast(label);
      return;
    }
    if (this.titleOrbitMode || this.paused || this.busted) return;

    if (this.activeCutscene) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.skipCutscene();
      }
      return;
    }

    if (this.streetChatTarget) {
      if (e.code === 'Digit1') {
        e.preventDefault();
        this.handleStreetChatOption(
          this.streetChatTarget.turnCount > 0 ? 'continue' : 'greet',
        );
        return;
      } else if (e.code === 'Digit2') {
        e.preventDefault();
        this.handleStreetChatOption('ask_beach');
        return;
      } else if (e.code === 'Digit3') {
        e.preventDefault();
        this.handleStreetChatOption('ask_park');
        return;
      } else if (e.code === 'Digit4') {
        e.preventDefault();
        this.handleStreetChatOption('ask_market');
        return;
      } else if (e.code === 'Digit5') {
        e.preventDefault();
        this.handleStreetChatOption('close');
        return;
      }
    }

    if (e.code === 'KeyF' || e.code === 'KeyE') {
      e.preventDefault();
      this.handleContextAction();
    } else if (e.code === 'KeyX' && !this.activeVehicle) {
      e.preventDefault();
      this.togglePistol();
    } else if (e.code === 'KeyT' && !this.activeVehicle) {
      e.preventDefault();
      this.tryTalkToNearestNpc();
    } else if (e.code === 'KeyR' && this.wantedStars > 0) {
      e.preventDefault();
      this.surrenderToPolice();
    } else if (e.code === 'KeyG') {
      e.preventDefault();
      if (
        this.currentInterior &&
        (this.currentInterior === 'market' ||
          this.currentInterior === 'burger' ||
          this.currentInterior === 'clothes' ||
          this.currentInterior === 'sports_shop') &&
        this.interiorBuild &&
        Math.hypot(
          this.bobX - this.interiorBuild.counterPos.x,
          this.bobZ - this.interiorBuild.counterPos.z,
        ) < 5.2
      ) {
        this.robCurrentShopCounter();
      } else {
        this.trySaveCurrentCarToGarage();
      }
    } else if (e.code === 'KeyV' && !this.activeVehicle && !this.currentInterior) {
      e.preventDefault();
      if (this.pistolEquipped) {
        this.aimToggle = !this.aimToggle;
        this.showToast(
          this.aimToggle
            ? 'Mira ativada! Mova o mouse e clique esquerdo para atirar.'
            : 'Mira desativada.',
        );
      } else {
        this.performBobPunch();
      }
    } else if (e.code === 'KeyK' && !this.activeVehicle) {
      e.preventDefault();
      if (this.pistolEquipped && !this.currentInterior) {
        this.firePistol();
      } else {
        this.performBobPunch();
      }
    } else if (e.code === 'KeyL') {
      e.preventDefault();
      const next = !this.settings.freeLookCamera;
      this.settings = { ...this.settings, freeLookCamera: next };
      if (!next) {
        this.releasePointerLock();
      } else {
        this.lastFreeMouseX = null;
        this.lastFreeMouseY = null;
      }
      this.callbacks.onToggleFreeLook?.(next);
      this.showToast(
        next
          ? 'Câmera Livre ATIVADA: mexa o mouse para olhar p/ cima e para os lados sem segurar botão (L desativa).'
          : 'Câmera Livre DESATIVADA: arraste com botão esquerdo ou direito para girar (L ativa).',
      );
    } else if (e.code === 'KeyZ') {
      e.preventDefault();
      this.camPitch = this.camPitch < -0.15 ? 0.22 : -0.52;
      this.manualCamHoldTimer = 3.5;
    } else if (e.code === 'KeyH' && this.activeVehicle) {
      cityAudio.playHorn();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    cityAudio.unlock();
    if (e.button === 0 || e.button === 2) {
      this.isDraggingCam = true;
      this.mouseDownX = e.clientX;
      this.mouseDownY = e.clientY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.dragMoved = false;
      if (
        e.button === 2 &&
        this.pistolEquipped &&
        !this.activeVehicle &&
        !this.currentInterior &&
        !this.titleOrbitMode &&
        !this.paused &&
        !this.busted
      ) {
        this.isRightMouseAiming = true;
      }

      if (
        this.settings.freeLookCamera &&
        !this.titleOrbitMode &&
        !this.paused &&
        !this.busted &&
        document.pointerLockElement !== this.renderer.domElement
      ) {
        try {
          const maybePromise = this.renderer.domElement.requestPointerLock?.() as
            | Promise<void>
            | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // ignore if pointer lock is blocked by browser/iframe
        }
      }
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.titleOrbitMode || this.paused || this.busted) return;

    const pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (pointerLocked) {
      const dx = THREE.MathUtils.clamp(e.movementX || 0, -90, 90);
      const dy = THREE.MathUtils.clamp(e.movementY || 0, -90, 90);
      this.camYaw -= dx * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, -0.78, 0.92);
      this.manualCamHoldTimer = 3.2;
      return;
    }

    if (this.settings.freeLookCamera && !this.isDraggingCam) {
      this.mouseViewportX = e.clientX / Math.max(1, window.innerWidth);
      if (this.lastFreeMouseX !== null && this.lastFreeMouseY !== null) {
        const dx = THREE.MathUtils.clamp(e.clientX - this.lastFreeMouseX, -65, 65);
        const dy = THREE.MathUtils.clamp(e.clientY - this.lastFreeMouseY, -65, 65);
        this.camYaw -= dx * 0.0055;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0046, -0.78, 0.92);
        this.manualCamHoldTimer = 3.2;
      }
      this.lastFreeMouseX = e.clientX;
      this.lastFreeMouseY = e.clientY;
      return;
    }

    if (!this.isDraggingCam) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    if (Math.hypot(e.clientX - this.mouseDownX, e.clientY - this.mouseDownY) > 6) {
      this.dragMoved = true;
    }
    this.camYaw -= dx * 0.006;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0048, -0.78, 0.92);
    this.manualCamHoldTimer = 3.2;
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.isRightMouseAiming = false;
    }
    if (
      e.button === 0 &&
      !this.dragMoved &&
      !this.titleOrbitMode &&
      !this.paused &&
      !this.busted
    ) {
      if (this.activeJob?.type === 'firefighter' && this.activeVehicle?.kind === 'firetruck') {
        this.trySprayFireWater();
      } else if (this.activeVehicle) {
        this.fireVehicleWeapon();
      } else {
        if (this.pistolEquipped && !this.currentInterior) {
          this.firePistol();
        } else {
          this.performBobPunch();
        }
      }
    }
    this.isDraggingCam = false;
  };

  private onCanvasContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onCanvasWheel = (e: WheelEvent): void => {
    if (this.titleOrbitMode || this.paused) return;
    e.preventDefault();
    this.camDistScale = THREE.MathUtils.clamp(
      this.camDistScale + Math.sign(e.deltaY) * 0.08,
      0.58,
      1.55,
    );
  };

  private onCanvasEnter = (): void => {
    this.pointerOverCanvas = true;
    this.lastFreeMouseX = null;
    this.lastFreeMouseY = null;
  };

  private onCanvasLeave = (): void => {
    this.pointerOverCanvas = false;
    this.lastFreeMouseX = null;
    this.lastFreeMouseY = null;
  };

  private onResize = (): void => {
    this.resize();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onCanvasContextMenu);
    this.renderer.domElement.addEventListener('wheel', this.onCanvasWheel, { passive: false });
    this.renderer.domElement.addEventListener('mouseenter', this.onCanvasEnter);
    this.renderer.domElement.addEventListener('mouseleave', this.onCanvasLeave);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  public resize(): void {
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    const baseRatio =
      this.settings.tier === 'low'
        ? 0.62
        : this.settings.tier === 'medium'
          ? 0.78
          : Math.min(window.devicePixelRatio || 1, 1.05);
    const pixelRatio = this.isSoftwareGl
      ? 0.8
      : Math.max(
          0.5,
          Math.min(1.1, baseRatio * this.settings.resolutionScale * this.drsScale),
        );

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(w, h, false);
    if (this.postFx) {
      this.postFx.resize(w, h, pixelRatio);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = null;
    }
    if (this.contextLostTimer !== null) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    this.releasePointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onCanvasContextMenu);
    this.renderer.domElement.removeEventListener('wheel', this.onCanvasWheel);
    this.renderer.domElement.removeEventListener('mouseenter', this.onCanvasEnter);
    this.renderer.domElement.removeEventListener('mouseleave', this.onCanvasLeave);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    if (this.cityBuild) {
      this.scene.remove(this.cityBuild.group);
      this.cityBuild.disposables.forEach((d) => d.dispose());
      this.cityBuild = null;
    }
    if (this.interiorBuild) {
      this.scene.remove(this.interiorBuild.group);
      this.interiorBuild.disposables.forEach((d) => d.dispose());
      this.interiorBuild = null;
    }
    if (this.postFx) {
      this.postFx.dispose();
      this.postFx = null;
    }
    if (this.envTexture) {
      this.envTexture.dispose();
      this.envTexture = null;
    }
    this.volumetricGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (obj.material instanceof THREE.Material) obj.material.dispose();
      }
    });
    disposeCityTextures(this.textures);
    const gl = this.renderer.getContext();
    this.renderer.dispose();
    if (gl && !gl.isContextLost()) {
      try {
        this.renderer.forceContextLoss();
      } catch {
        // ignore if browser already released the context
      }
    }
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    if (this.contextLostTimer === null) {
      this.contextLostTimer = window.setTimeout(() => {
        this.contextLostTimer = null;
        if (this.contextLost && !this.destroyed) {
          this.callbacks.onWebglContextLost?.(
            'O navegador perdeu ou bloqueou o contexto gráfico WebGL.',
          );
        }
      }, 2400);
    }
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    if (this.contextLostTimer !== null) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    this.lastNow = performance.now();
  };

  // ==================== DIALOGUE, MISSIONS & CONTEXT ACTIONS ====================
  private openDialogueForNpc(npc: WorldNpc): void {
    if (npc.role === 'citizen') {
      // Stop the NPC in place, put away phone, face Bob, and react to his criminal profile!
      if (this.streetChatTarget && this.streetChatTarget.npcId !== npc.id) {
        const prev = this.npcs.find((n) => n.id === this.streetChatTarget!.npcId);
        if (prev) {
          prev.chatting = false;
          prev.reactionPose = 'neutral';
        }
      }
      npc.chatting = true;
      npc.idleBehavior = 'none';
      npc.rig.phoneMesh.visible = false;
      npc.rig.headGroup.rotation.set(0, 0, 0);
      npc.yaw = Math.atan2(this.bobX - npc.x, this.bobZ - npc.z);
      npc.rig.root.rotation.y = npc.yaw;

      const alignment = getKarmaAlignment(this.karma);
      npc.reactionPose =
        alignment === 'Vilão'
          ? npc.personality === 'tough'
            ? 'talk'
            : 'scared'
          : alignment === 'Herói de NYC'
            ? 'wave'
            : 'talk';

      this.streetChatTarget = {
        npcId: npc.id,
        npcName: npc.name,
        personality: npc.personality,
        turnCount: 0,
      };
      this.streetChatTimer = 18;

      const introLine =
        alignment === 'Vilão'
          ? npc.personality === 'tough'
            ? 'Ei! Eu te conheço das notícias... fica esperto comigo!'
            : 'Ai, meu Deus! É você, aquele encrenqueiro?! Por favor, não faz nada!'
          : alignment === 'Suspeito'
            ? 'Hm... eu já te vi por aí meio suspeito. O que você quer?'
            : alignment === 'Herói de NYC'
              ? 'Oi! Você é o Herói de Nova York! Em que posso ajudar você hoje?'
              : 'Opa! Parei aqui pra falar com você. O que manda?';
      const tone: SubtitleMessage['tone'] =
        alignment === 'Vilão'
          ? 'hostile'
          : alignment === 'Herói de NYC'
            ? 'friendly'
            : 'neutral';
      this.showSubtitle(`${npc.name} (${alignment})`, introLine, tone, 5.5);
      this.syncHud();
      return;
    }

    this.setPaused(true);

    if (npc.missionId === 'mission_carlos') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Chefe Carlos',
        speakerRole: "Gerente do Mc'Junior's Burgers",
        lines: [
          "Bem-vindo ao Mc'Junior's! A chapa tá pegando fogo hoje em Midtown.",
          'Você pode comprar um lanche pra recuperar sua saúde ou vestir o avental e trabalhar no balcão comigo!',
        ],
        extraLines: [
          'Nosso hambúrguer duplo é o mais famoso da 42nd Street — recupera quase toda a energia na hora!',
          'Dica de amigo: vários motoristas de táxi passam por aqui antes de começar o turno em Midtown.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_carlos',
          title: "Turno no Balcão Mc'Junior's",
          description: 'Atenda 4 clientes no balcão da hamburgueria para ganhar $220 e +20 Karma!',
          jobType: 'burger_shift',
          reward: 220,
          karmaGain: 20,
        },
        shopAction: { label: "Abrir Cardápio Mc'Junior's", tab: 'burger' },
      });
      return;
    }

    if (npc.missionId === 'mission_ramirez') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Oficial Ramirez',
        speakerRole: 'Delegacia NYPD · Manhattan',
        lines: [
          'Bom dia, Bob. Precisamos de reforço nas avenidas — um esportivo preto fugiu da blitz!',
          this.karma <= -25
            ? 'Sua ficha tá marcada como Vilão! Trabalhe honestamente antes de pedir distintivo.'
            : 'Se aceitar o turno de Policial, vista a farda, pegue a viatura e intercepte o suspeito!',
        ],
        extraLines: [
          'Quando você veste a farda da NYPD, recebe automaticamente acesso à pistola oficial ([X]) durante o serviço.',
          'Se ouvir pelo rádio sobre assaltos raros em lojas, vá até lá prender o ladrão que pagamos $250 de recompensa!',
        ],
        lineIndex: 0,
        missionOffer:
          this.karma > -25
            ? {
                id: 'mission_ramirez',
                title: 'Trabalhar de Policial NYPD',
                description: 'Vista a farda, dirija a viatura e intercepte o carro suspeito ($380 · +25 Karma).',
                jobType: 'police_duty',
                reward: 380,
                karmaGain: 25,
              }
            : undefined,
      });
      return;
    }

    if (npc.missionId === 'mission_torres') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Capitão Torres',
        speakerRole: 'Corpo de Bombeiros FDNY',
        lines: [
          'Alerta de emergência em Nova York! Um foco de incêndio começou na avenida!',
          'Vista o uniforme FDNY, pegue o caminhão vermelho e use o jato de água [Espaço / Clique] para apagar o fogo!',
        ],
        extraLines: [
          'O caminhão FDNY é super resistente contra batidas e atravessa o trânsito pesado sem perder o embalo.',
          'Também temos vagas de Paramédico FDNY no menu da cidade [M] se você quiser dirigir rotas médicas rápidas!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_torres',
          title: 'Trabalhar de Bombeiro FDNY',
          description: 'Dirija o caminhão de bombeiros até o incêndio e apague as chamas ($420 · +28 Karma).',
          jobType: 'firefighter',
          reward: 420,
          karmaGain: 28,
        },
      });
      return;
    }

    if (npc.missionId === 'mission_stella') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Stella',
        speakerRole: 'Estilista · Loja da 5ª Avenida',
        lines: [
          'Oi Bob! Temos roupas estilo Vice City, camisas de jogador de futebol e ternos novos!',
          'Se quiser ganhar uma grana rápida, também preciso de entrega expressa pela cidade.',
        ],
        extraLines: [
          'O Terno Branco & Rosa é o favorito dos seguranças VIP de Midtown e fica incrível dirigindo conversível!',
          'Se seu Karma subir para Herói de NYC, todas as roupas aqui da loja ficam com 15% de desconto.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_stella',
          title: 'Entrega VIP da 5ª Avenida',
          description: 'Leve as caixas da coleção nova até o cliente em Manhattan ($240 · +18 Karma).',
          jobType: 'delivery',
          reward: 240,
          karmaGain: 18,
        },
        shopAction: { label: 'Provar & Comprar Roupas', tab: 'clothes' },
      });
      return;
    }

    if (npc.missionId === 'mission_marco') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Tio Marco',
        speakerRole: 'Quiosque da Praia de NYC',
        lines: [
          'Olha só a vista da Estátua da Liberdade e do mar aqui da Praia de Coney!',
          'Preciso levar umas caixas frescas da praia até o pessoal perto do Central Park. Topa o serviço?',
        ],
        extraLines: [
          'Aqui na praia sempre tem carros conversíveis, motos e scooters estacionados no estacionamento sul.',
          'À noite o reflexo da lua na baía e os holofotes da Estátua da Liberdade deixam esse calçadão lindo!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_marco',
          title: 'Rota Praia -> Central Park',
          description: 'Transporte suprimentos da orla sul até Manhattan ($420 · +20 Karma).',
          jobType: 'cargo',
          reward: 420,
          karmaGain: 20,
        },
      });
      return;
    }

    if (npc.missionId === 'mission_rosa') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Dona Rosa',
        speakerRole: 'Feirinha do Central Park',
        lines: [
          'Bem-vindo à Feirinha do Central Park, Bob! Hoje temos frutas, artesanato e lindos buquês de flores frescas.',
          'Tenho uma encomenda urgente de flores para entregar lá em Manhattan. Pode levar este buquê pra mim?',
        ],
        extraLines: [
          'Quando você aceita minha missão, o ícone de flor fica piscando no mapa lá em Manhattan pra não errar!',
          'O Central Park também é o melhor lugar de Nova York para despistar a polícia entre as árvores.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_rosa',
          title: 'Entregar Flores em Manhattan',
          description: 'Leve o buquê da Feirinha direto para a cliente em Manhattan ($280 · +20 Karma).',
          jobType: 'delivery',
          reward: 280,
          karmaGain: 20,
          missionIcon: 'flower',
          fixedTarget: {
            x: -208,
            z: 48,
            label: 'Manhattan · Cliente das Flores',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_maicon') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Maicon',
        speakerRole: 'Vila Residencial Brooklyn · Esquina',
        lines: [
          'Fala Bob! Chegou na nossa vila do Brooklyn? Tô precisando muito de uma mãozinha estilo GTA!',
          'Preciso que você dê um pulo em Midtown para pegar uma caixa de discos raros e traga aqui para minha esquina antes que fechem!',
        ],
        extraLines: [
          'Tem uma casa azul linda à venda bem aqui na nossa vila do Brooklyn — se comprar, ela vira a Sua Casa na hora!',
          'De moto você cruza a Ponte do Brooklyn e chega em Midtown em menos de 20 segundos!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_maicon',
          title: 'Encomenda do Maicon (Brooklyn)',
          description: 'Pegue a caixa em Midtown e entregue para o Maicon no Brooklyn ($340 · +22 Karma).',
          jobType: 'delivery',
          reward: 340,
          karmaGain: 22,
          fixedPickup: {
            x: 18,
            z: -48,
            label: 'Midtown · Loja de Vinil',
          },
          fixedTarget: {
            x: 326,
            z: 146,
            label: 'Brooklyn · Esquina do Maicon',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_kiko') {
      this.callbacks.onOpenDialogue({
        speakerName: 'DJ Kiko',
        speakerRole: 'Times Square · Estúdio Móvel',
        lines: [
          'E aí Bob! O som vai rolar solto hoje no calçadão da Praia de Coney!',
          'Leva essas caixas de som e equipamentos daqui da Times Square até a praia pra gente começar o show!',
        ],
        extraLines: [
          'Olha quantos telões de LED gigantes acenderam aqui na Times Square hoje — parece cinema a céu aberto!',
          'Se quiser cortar caminho até a praia a pé, tem uma estação de metrô bem ali na esquina.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_kiko',
          title: 'Equipamento de Som · Praia',
          description: 'Leve o som do DJ Kiko da Times Square até a Praia de Coney ($310 · +18 Karma).',
          jobType: 'cargo',
          reward: 310,
          karmaGain: 18,
          fixedTarget: {
            x: 18,
            z: 544,
            label: 'Praia de Coney · Calçadão',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_morales') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Detetive Morales',
        speakerRole: 'Wall Street · Operação Secreta',
        lines: [
          'Ei Bob, aqui é assunto sigiloso. Um informante deixou uma maleta com provas lá no Píer Oeste.',
          'Passe no píer discretamente, pegue a maleta e leve direto para a Delegacia NYPD!',
        ],
        extraLines: [
          'A polícia demora um pouco mais para chegar quando um alarme toca no Banco, então muita gente tenta a sorte — mas eu tô de olho!',
          'Se encontrar um ladrão assaltando loja por Wall Street, você pode ajudar a NYPD prendendo ele com [F].',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_morales',
          title: 'Maleta do Píer -> NYPD',
          description: 'Recolha as provas no Píer Oeste e entregue na Delegacia NYPD ($390 · +25 Karma).',
          jobType: 'delivery',
          reward: 390,
          karmaGain: 25,
          fixedPickup: {
            x: -586,
            z: 0,
            label: 'Píer Oeste do Rio Hudson',
          },
          fixedTarget: {
            x: -250,
            z: -124,
            label: 'Delegacia NYPD',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_helena') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Dra. Helena',
        speakerRole: 'Clínica Midtown East',
        lines: [
          'Bob, que bom te ver! Estamos precisando de suprimentos médicos que ficaram numa farmácia do Brooklyn.',
          'Você pode buscar lá e entregar na entrada sul do Central Park?',
        ],
        extraLines: [
          "Lembre-se: você pode recuperar saúde dormindo na cama da Sua Casa, cozinhando ou comprando lanches no Mc'Junior's.",
          'Se quiser fazer plantão como Paramédico FDNY, basta abrir o menu de Empregos [M]!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_helena',
          title: 'Suprimentos Médicos · Park',
          description: 'Busque os suprimentos no Brooklyn e entregue no Central Park ($360 · +26 Karma).',
          jobType: 'delivery',
          reward: 360,
          karmaGain: 26,
          fixedPickup: {
            x: 320,
            z: 64,
            label: 'Brooklyn · Farmácia Central',
          },
          fixedTarget: {
            x: -48,
            z: -196,
            label: 'Central Park · Entrada Sul',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_vittorio') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Sr. Vittorio',
        speakerRole: 'Pizzaria Tradicional · Downtown',
        lines: [
          'Mamma mia, Bob! Acabou de sair uma fornada especial de pizzas para uma festa na Vila Hudson!',
          'Acelera até lá antes que a pizza esfrie que eu te pago um ótimo bônus!',
        ],
        extraLines: [
          'Minha receita veio direto da Itália há 40 anos — melhor pizza ao sul da Canal Street!',
          'A Vila Residencial Hudson é super tranquila e tem a Casinha do Bob bem na esquina.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_vittorio',
          title: 'Pizza Quente · Vila Hudson',
          description: 'Entregue as pizzas de Downtown direto na Vila Residencial Hudson ($290 · +18 Karma).',
          jobType: 'delivery',
          reward: 290,
          karmaGain: 18,
          fixedTarget: {
            x: -394,
            z: -12,
            label: 'Vila Residencial Hudson',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_blake') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Sargento Blake',
        speakerRole: 'Ponte do Brooklyn · Controle de Tráfego',
        lines: [
          'Parado aí, Bob! Precisamos de um motorista confiável para levar os relatórios de pedágio da Ponte do Brooklyn até a Delegacia!',
          'Os arcos da ponte estão movimentados hoje — topa essa corrida oficial?',
        ],
        extraLines: [
          'Daqui da ponte dá pra ver os maiores arranha-céus de Manhattan cheios de outdoors gigantes!',
          'Se algum dia você cair na prisão, pode cumprir as 5 tarefas das alas de trabalho ou pagar $1.200 de fiança.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_blake',
          title: 'Patrulha Ponte do Brooklyn',
          description: 'Pegue os relatórios na Ponte do Brooklyn e leve até a Delegacia NYPD ($360 · +24 Karma).',
          jobType: 'delivery',
          reward: 360,
          karmaGain: 24,
          fixedPickup: {
            x: 480,
            z: 128,
            label: 'Cabeceira da Ponte do Brooklyn',
          },
          fixedTarget: {
            x: -250,
            z: -124,
            label: 'Delegacia NYPD',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_luigi') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Chef Luigi',
        speakerRole: 'Bistrô Gourmet · SoHo',
        lines: [
          'Ciao, Bob! Preparamos um banquete VIP para os apresentadores dos estúdios da Times Square!',
          'Pega as caixas quentinhas aqui no SoHo e entrega direto lá na Times Square!',
        ],
        extraLines: [
          'As ruas do SoHo são cheias de galerias, prédios tijolinhos e muita gente passeando na calçada.',
          'Se quiser ganhar mais dinheiro entre entregas, experimente ser Guia Turístico ou Segurança VIP no menu [M]!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_luigi',
          title: 'Delivery Gourmet SoHo',
          description: 'Pegue o pedido no SoHo e entregue na Times Square ($300 · +20 Karma).',
          jobType: 'delivery',
          reward: 300,
          karmaGain: 20,
          fixedPickup: {
            x: -172,
            z: 236,
            label: 'Bistrô do Luigi · SoHo',
          },
          fixedTarget: {
            x: -42,
            z: 18,
            label: 'Times Square · Estúdio',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_leo') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Fotógrafo Leo',
        speakerRole: 'Central Park · Revista NYC',
        lines: [
          'E aí Bob! Tô fechando uma matéria sobre os pontos turísticos de Nova York — do Central Park até o mar!',
          'Pode levar meu equipamento fotográfico da Fonte Bethesda até o Calçadão da Praia de Coney?',
        ],
        extraLines: [
          'Já tirou foto perto do Empire State e da Chrysler iluminados à noite? Ficam surreais!',
          'Você pode abrir o mapa expandido apertando [Tab] ou [N] para traçar rotas com o GPS azul.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_leo',
          title: 'Álbum de Fotos NYC',
          description: 'Leve o equipamento da Fonte Bethesda até a Praia de Coney ($330 · +22 Karma).',
          jobType: 'tourist_guide',
          reward: 330,
          karmaGain: 22,
          fixedPickup: {
            x: 0,
            z: -256,
            label: 'Fonte Bethesda · Central Park',
          },
          fixedTarget: {
            x: 18,
            z: 544,
            label: 'Praia de Coney · Calçadão',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_tony') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Mestre Tony',
        speakerRole: 'Oficina Pay & Spray · West Side',
        lines: [
          'Fala piloto! Tô precisando buscar umas peças de motor turbo lá na Concessionária NYC pra Oficina Oeste.',
          'Se trouxer as peças rápido aqui pra oficina, o pagamento cai na hora!',
        ],
        extraLines: [
          'Quando a polícia estiver te procurando, entra dirigindo na Pay & Spray aqui ao lado para repintar o carro e despistar a NYPD!',
          'E na Super Cars Zone dá pra guardar até 14 carros e motos que você pegar pela cidade.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_tony',
          title: 'Peças Turbo Pay & Spray',
          description: 'Busque peças na Concessionária NYC e traga para a Oficina Pay & Spray ($350 · +20 Karma).',
          jobType: 'cargo',
          reward: 350,
          karmaGain: 20,
          fixedPickup: {
            x: 128,
            z: -4,
            label: 'Concessionária NYC',
          },
          fixedTarget: {
            x: -256,
            z: 256,
            label: 'Oficina Pay & Spray',
          },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_maya') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Repórter Maya',
        speakerRole: 'Harlem Norte · Jornal NYC',
        lines: [
          'E aí, Bob! Aqui em Harlem Norte temos uma pauta urgente sobre os novos prédios iluminados de Nova York.',
          'Pode levar minhas fotos até a Times Square antes do fechamento da edição?',
        ],
        extraLines: [
          'A avenida costeira norte agora dá a volta inteira pela ilha com vista para o mar!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_maya',
          title: 'Edição Harlem → Times Sq',
          description: 'Leve as fotos de Harlem Norte até a Times Square ($380 · +24 Karma).',
          jobType: 'delivery',
          reward: 380,
          karmaGain: 24,
          fixedPickup: { x: -24, z: -560, label: 'Harlem Norte · Estúdio' },
          fixedTarget: { x: 0, z: 22, label: 'Times Square · Redação' },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_diego') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Estivador Diego',
        speakerRole: 'Orla Hudson Oeste · Docas',
        lines: [
          'Opa, motorista! Chegou uma carga importante aqui na Orla Hudson Oeste.',
          'Consegue levar até o Banco de Nova York em Midtown sem arranhar o veículo?',
        ],
        extraLines: [
          'A orla oeste agora tem calçadão inteiro e guarda-corpo beirando o oceano.',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_diego',
          title: 'Carga das Docas Hudson',
          description: 'Transporte a encomenda da Orla Hudson Oeste até o Banco NY ($420 · +22 Karma).',
          jobType: 'cargo',
          reward: 420,
          karmaGain: 22,
          fixedPickup: { x: -558, z: 92, label: 'Orla Hudson Oeste · Docas' },
          fixedTarget: { x: 0, z: 132, label: 'Banco de Nova York' },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_nina') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Nina',
        speakerRole: 'Midtown Leste · Acesso Ponte',
        lines: [
          'Ei Bob! Os convidados VIP de Midtown Leste precisam pegar a nova curva da Ponte do Brooklyn!',
          'Dá uma carona rápida daqui até a entrada da ponte?',
        ],
        extraLines: [
          'Agora todas as ruas laterais fazem curva para entrar direto pela boca principal da ponte!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_nina',
          title: 'Expresso Curva da Ponte',
          description: 'Leve a encomenda VIP de Midtown Leste até a Praça da Ponte do Brooklyn ($390 · +22 Karma).',
          jobType: 'taxi',
          reward: 390,
          karmaGain: 22,
          fixedPickup: { x: 552, z: -158, label: 'Midtown Leste · Avenida' },
          fixedTarget: { x: 662, z: 64, label: 'Praça da Ponte do Brooklyn' },
        },
      });
      return;
    }

    if (npc.missionId === 'mission_sam') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Surfista Sam',
        speakerRole: 'Praia de Coney Oeste',
        lines: [
          'Aloha, Bob! O campeonato da praia precisa de umas pranchas extras trazidas do Central Park.',
          'Bora nessa travessia da orla oeste até o calçadão sul?',
        ],
        extraLines: [
          'Dá pra ver a Estátua da Liberdade iluminada direto daqui quando o sol começa a cair!',
        ],
        lineIndex: 0,
        missionOffer: {
          id: 'mission_sam',
          title: 'Travessia Coney Oeste',
          description: 'Busque o material no Central Park e entregue na Praia Oeste ($410 · +25 Karma).',
          jobType: 'tourist_guide',
          reward: 410,
          karmaGain: 25,
          fixedPickup: { x: 0, z: -214, label: 'Feirinha do Central Park' },
          fixedTarget: { x: -318, z: 548, label: 'Praia de Coney Oeste' },
        },
      });
      return;
    }

    if (this.currentInterior === 'dealer') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Vendedor Rick',
        speakerRole: 'Concessionária NYC',
        lines: [
          'Quer um superesportivo, uma Moto 900cc, uma Scooter ou um conversível estilo Vice City?',
          'Aqui na loja você escolhe o veículo e sai acelerando na avenida!',
        ],
        extraLines: [
          'A Moto Liberty 900cc é disparada o veículo mais ágil para cortar o trânsito de Manhattan!',
          'Todo veículo comprado aqui vai direto para a sua Super Cars Zone para retirar quando quiser.',
        ],
        lineIndex: 0,
        shopAction: { label: 'Ver Catálogo de Carros e Motos', tab: 'dealer' },
      });
      return;
    }

    if (this.currentInterior === 'market') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Atendente Júnior',
        speakerRole: 'Mercado 24H NYC',
        lines: [
          'Bem-vindo ao Mercado 24H! Temos energéticos, kits médicos e colete à prova de balas!',
          'Dá uma olhada no que temos disponível na prateleira.',
        ],
        extraLines: [
          'Ficamos abertos 24 horas por dia — até de madrugada você consegue se curar aqui!',
          'O Kit Primeiros Socorros enche 100% da saúde na hora se estiver saindo de uma perseguição.',
        ],
        lineIndex: 0,
        shopAction: { label: 'Abrir Prateleira do Mercado', tab: 'market' },
      });
      return;
    }

    if (this.currentInterior === 'sports_shop') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Vendedora Bia',
        speakerRole: 'Loja Esportes & Tech',
        lines: [
          'Olá! Aqui você encontra o Tênis Turbo para correr mais rápido e o Rádio Scanner Anti-NYPD!',
          'Quer dar uma olhada nos equipamentos?',
        ],
        extraLines: [
          'O Rádio Scanner acelera em +45% a chance de despistar a polícia assim que você sai da linha de visão!',
          'E o Tênis Turbo é ótimo para correr pelo Central Park ou escapar a pé pelas calçadas.',
        ],
        lineIndex: 0,
        shopAction: { label: 'Ver Equipamentos & Tech', tab: 'sports_shop' },
      });
      return;
    }

    if (this.currentInterior === 'gun_shop') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Atendente Max',
        speakerRole: 'Loja de Armas NYC · Venda Regulada',
        lines: [
          'Aqui seguimos a lei de Nova York à risca: vendemos NO MÁXIMO uma Pistola Tática 9mm e um Colete à Prova de Balas.',
          'Use com responsabilidade para se defender ou ajudar a polícia contra ladrões de loja!',
        ],
        extraLines: [
          'Aperte [X] para sacar ou guardar a Pistola 9mm no coldre sem assustar os pedestres.',
          'Cuidado para não atirar perto de testemunhas inocentes ou a NYPD vai atrás de você!',
        ],
        lineIndex: 0,
        shopAction: { label: 'Ver Pistola 9mm & Colete', tab: 'gun_shop' },
      });
      return;
    }

    if (this.currentInterior === 'prison') {
      const doneCount = this.prisonTasksDone.length;
      this.callbacks.onOpenDialogue({
        speakerName: 'Guarda Johnson',
        speakerRole: 'Prisão Estadual de Nova York',
        lines: [
          `Você está cumprindo pena na Penitenciária Estadual de NYC, Bob. Missões concluídas: ${doneCount}/5.`,
          doneCount >= 5
            ? 'Você já cumpriu todo o trabalho! Já pode sair livre.'
            : 'Trabalhe na cozinha, limpe o refeitório, dobre roupas na lavanderia, treine na academia e conserte o painel elétrico — OU pague $1.200 de fiança agora.',
        ],
        extraLines: [
          'Ande até os círculos laranjas marcados nas alas da prisão e aperte [F] para concluir cada tarefa.',
          'Assim que sair pela frente da Delegacia, sua ficha de procurado estará zerada!',
        ],
        lineIndex: 0,
        prisonBailAction:
          this.money >= 1200
            ? { label: 'Pagar Fiança ($1.200) e Sair Agora' }
            : undefined,
      });
      return;
    }

    if (this.currentInterior === 'bank') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Gerente Arthur',
        speakerRole: 'Banco de Nova York · Cofre Central',
        lines: [
          `Bem-vindo ao Banco de Nova York, Bob! Seu saldo atual guardado é de $${this.money.toLocaleString('pt-BR')}.`,
          this.bankRobCooldown > 0
            ? `A segurança do cofre foi reforçada agora! Aguarde ${Math.ceil(this.bankRobCooldown)}s para outra ação.`
            : 'O cofre principal ali à direita está carregado de barras de ouro... só não tente nenhuma loucura!',
        ],
        extraLines: [
          'Nosso sistema de alarme é silencioso nos primeiros segundos — as viaturas levam cerca de 13 segundos para cercar o quarteirão.',
          'Mas se você preza pelo seu Karma de Cidadão ou Herói, melhor trabalhar honestamente!',
        ],
        lineIndex: 0,
        bankRobAction:
          this.bankRobCooldown <= 0
            ? { label: 'Assaltar o Banco Agora! (+$650 a $950)' }
            : undefined,
      });
      return;
    }

    if (this.currentInterior === 'garage') {
      this.callbacks.onOpenDialogue({
        speakerName: 'Mecânico Leo',
        speakerRole: 'Super Cars Zone · Oficina & Estacionamento',
        lines: [
          'Fala, Bob! A porta da garagem está sempre aberta para você.',
          'Você pode abrir o catálogo aqui para retirar carros ou motos salvos, e usar o estacionamento lá fora!',
        ],
        extraLines: [
          'Qualquer carro ou moto que você dirigir até a vaga daqui e apertar [G] fica salvo para sempre.',
          'Se perder seu veículo na cidade, volta aqui ou abre o menu [M] -> Garagem para chamar de volta!',
        ],
        lineIndex: 0,
        shopAction: { label: 'Abrir Super Cars Zone', tab: 'garage' },
      });
      return;
    }

    this.setPaused(false);
  }

  public performBankRobbery(): void {
    if (this.bankRobCooldown > 0) {
      this.showToast(`Cofre trancado pela polícia! Aguarde ${Math.ceil(this.bankRobCooldown)}s.`);
      return;
    }
    const loot = 650 + Math.floor(Math.random() * 301);
    this.money += loot;
    this.bankRobCooldown = 90;
    this.changeKarma(-30);
    this.wantedStars = Math.max(this.wantedStars, 3);
    this.policeDispatchTimer = 13.0;
    this.evadeTimer = 0;

    cityAudio.playCash();
    cityAudio.playWantedUp();
    this.savePersistence();

    const align = getKarmaAlignment(this.karma);
    this.profileBanner = {
      title: `ASSALTO AO BANCO DE NYC! (+$${loot})`,
      detail: 'Alarme acionado! Viaturas chegam em ~13s — fuja pela porta aberta antes do cerco!',
      alignment: align,
      kind: 'crime',
      timeLeft: 4.5,
    };
    this.showSubtitle(
      'Rádio NYPD',
      'Código 10-90 no Banco de Nova York! Viaturas a caminho (13s) — corra pelas ruas!',
      'police',
      5.8,
    );
    this.showToast(`Cofre arrombado (+$${loot})! Viaturas chegam em 13s!`);
    this.syncHud();
  }

  public spawnCashTruckEvent(): void {
    if (this.cashTruckVehicle && this.vehicles.includes(this.cashTruckVehicle)) {
      this.setCustomGps(
        this.cashTruckVehicle.x,
        this.cashTruckVehicle.z,
        'Carro-Forte de Dinheiro',
      );
      this.showSubtitle(
        'Informante',
        'O Carro-Forte já está circulando! Marquei no GPS — pare ele e aperte [F] para saquear!',
        'hostile',
        5.5,
      );
      this.syncHud();
      return;
    }
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    const spot = this.pickFarRoadSpot(px, pz, 120, 220);
    const truck = this.spawnVehicle('van', 0x1e293b, spot.x, spot.z, 0, 'cash_truck');
    truck.name = 'Carro-Forte de Dinheiro';
    truck.speed = 11.5;
    truck.maxSpeed = 13.5;
    truck.aiDirX = Math.random() > 0.5 ? 1 : -1;
    truck.aiDirZ = 0;
    // Gold stripe highlight on roof so player spots it from blocks away
    const goldBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.22, 4.2),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    );
    goldBar.position.set(0, 2.38, 0);
    truck.rig.root.add(goldBar);
    this.cashTruckVehicle = truck;
    this.cashTruckSpawnTimer = 65;

    this.setCustomGps(truck.x, truck.z, 'Carro-Forte de Dinheiro');
    cityAudio.playWantedUp();
    this.showSubtitle(
      'Rádio Clandestino',
      'Carro-Forte cheio de malotes avistado em Nova York! Intercepte e aperte [F] perto dele!',
      'hostile',
      6.0,
    );
    this.showToast('Evento: Carro-Forte nas ruas! Intercepte para faturar até $950!');
    this.syncHud();
  }

  public gpsNearestReadyAtm(): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    let best = ATM_SPOTS[0];
    let bestDist = Infinity;
    for (const atm of ATM_SPOTS) {
      if ((this.atmCooldowns.get(atm.id) ?? 0) > 0) continue;
      const d = Math.hypot(atm.x - px, atm.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = atm;
      }
    }
    this.setCustomGps(best.x, best.z, best.label);
    this.showToast(`GPS traçado para: ${best.label}!`);
    this.syncHud();
  }

  public crackAtm(atmId: string): void {
    const cd = this.atmCooldowns.get(atmId) ?? 0;
    if (cd > 0) {
      this.showToast(`Caixa eletrônico vazio/bloqueado! Aguarde ${Math.ceil(cd)}s.`);
      return;
    }
    const atm = ATM_SPOTS.find((a) => a.id === atmId);
    if (!atm) return;

    const loot = 180 + Math.floor(Math.random() * 161);
    this.money += loot;
    this.atmCooldowns.set(atmId, 90);
    this.cityBuild?.setAtmReady(atmId, false);
    this.changeKarma(-12);

    const stars = Math.random() < 0.45 ? 2 : 1;
    this.wantedStars = Math.max(this.wantedStars, stars);
    this.policeDispatchTimer = Math.max(this.policeDispatchTimer, 9.0);
    this.evadeTimer = 0;

    cityAudio.playCash();
    cityAudio.playWantedUp();
    this.spawnParticleBurst(atm.x, 1.5, atm.z, 0x22c55e, 14, 4.8);
    this.spawnParticleBurst(atm.x, 1.4, atm.z, 0xfacc15, 8, 3.6);
    this.savePersistence();

    const align = getKarmaAlignment(this.karma);
    this.profileBanner = {
      title: `CAIXA ELETRÔNICO ARROMBADO! (+$${loot})`,
      detail: 'Notas voando pelo ar! Polícia foi alertada e chega em ~9s — saia do quarteirão!',
      alignment: align,
      kind: 'crime',
      timeLeft: 4.5,
    };
    this.showSubtitle(
      'Rádio NYPD',
      'Alerta de arrombamento de ATM! Viaturas a caminho — suspeito ainda no local.',
      'police',
      5.2,
    );
    this.showToast(`ATM arrombado! +$${loot} (-12 Karma)`);
    this.syncHud();
  }

  public robCurrentShopCounter(): void {
    const shop = this.currentInterior;
    if (
      !shop ||
      (shop !== 'market' && shop !== 'burger' && shop !== 'clothes' && shop !== 'sports_shop')
    ) {
      return;
    }
    const cd = this.shopRobCooldowns.get(shop) ?? 0;
    if (cd > 0) {
      this.showToast(`O caixa desta loja já foi assaltado! Aguarde ${Math.ceil(cd)}s.`);
      return;
    }
    const loot = 320 + Math.floor(Math.random() * 201);
    this.money += loot;
    this.shopRobCooldowns.set(shop, 75);
    this.changeKarma(-20);
    this.wantedStars = Math.max(this.wantedStars, 2);
    this.policeDispatchTimer = Math.max(this.policeDispatchTimer, 12.0);
    this.evadeTimer = 0;

    cityAudio.playCash();
    cityAudio.playWantedUp();
    if (this.interiorBuild) {
      this.spawnParticleBurst(
        this.interiorBuild.counterPos.x,
        1.5,
        this.interiorBuild.counterPos.z,
        0x22c55e,
        16,
        4.4,
      );
      this.spawnParticleBurst(
        this.interiorBuild.counterPos.x,
        1.4,
        this.interiorBuild.counterPos.z,
        0xfacc15,
        10,
        3.2,
      );
    }
    this.savePersistence();

    const align = getKarmaAlignment(this.karma);
    this.profileBanner = {
      title: `ASSALTO AO CAIXA! (+$${loot})`,
      detail: 'Você levou o dinheiro da registradora! Fuja pela porta antes da NYPD cercar (12s)!',
      alignment: align,
      kind: 'crime',
      timeLeft: 4.5,
    };
    this.showSubtitle(
      'Atendente Assustado',
      'Leva tudo, cara!! Só não me machuca — o alarme silencioso já disparou!',
      'hostile',
      5.5,
    );
    this.showToast(`Caixa assaltado! +$${loot} (-20 Karma) · Polícia em 12s!`);
    this.syncHud();
  }

  public sellCarAtChopShop(): void {
    const v = this.activeVehicle;
    if (!v) return;
    const baseByKind: Record<VehicleKind, number> = {
      scooter: 190,
      motorcycle: 260,
      hatch: 280,
      taxi: 300,
      sedan: 320,
      van: 360,
      suv: 430,
      bus: 460,
      muscle: 480,
      convertible: 540,
      police: 540,
      firetruck: 560,
      sports: 620,
    };
    const stolenBonus = v.stolenByPlayer ? 150 : 0;
    const payout = (baseByKind[v.kind] ?? 300) + stolenBonus;
    const soldName = v.name;
    const vx = v.x;
    const vz = v.z;

    this.exitCurrentVehicle();
    const idx = this.vehicles.indexOf(v);
    if (idx >= 0) this.vehicles.splice(idx, 1);
    this.scene.remove(v.rig.root);

    this.money += payout;
    this.changeKarma(-15);
    if (Math.random() < 0.45 && this.wantedStars === 0) {
      this.wantedStars = 1;
      this.policeDispatchTimer = 11.0;
    }

    cityAudio.playCash();
    cityAudio.playCrash(0.45, 'car');
    this.spawnParticleBurst(vx, 1.3, vz, 0x94a3b8, 16, 4.5);
    this.spawnParticleBurst(vx, 1.5, vz, 0xf97316, 12, 5.2);
    this.spawnParticleBurst(vx, 1.7, vz, 0x22c55e, 14, 4.2);
    this.savePersistence();

    const align = getKarmaAlignment(this.karma);
    this.profileBanner = {
      title: `VEÍCULO DESMANCHADO! (+$${payout})`,
      detail: `${soldName} virou peças no Desmanche Clandestino${stolenBonus ? ' (+$150 bônus roubado!)' : ''}.`,
      alignment: align,
      kind: 'crime',
      timeLeft: 4.5,
    };
    this.showSubtitle(
      'Mecânico do Desmanche',
      `Beleza pura! Desmontamos o ${soldName} em tempo recorde. Aqui está seus $${payout}.`,
      'friendly',
      5.2,
    );
    this.showToast(`Desmanche concluído! ${soldName} vendido por $${payout}!`);
    this.syncHud();
  }

  public lootCashTruck(): void {
    const truck = this.cashTruckVehicle;
    if (!truck) return;
    const tx = truck.x;
    const tz = truck.z;
    const loot = 750 + Math.floor(Math.random() * 201);

    const idx = this.vehicles.indexOf(truck);
    if (idx >= 0) this.vehicles.splice(idx, 1);
    this.scene.remove(truck.rig.root);
    this.cashTruckVehicle = null;
    this.cashTruckSpawnTimer = 60 + Math.random() * 20;

    this.money += loot;
    this.changeKarma(-28);
    this.wantedStars = Math.max(this.wantedStars, 3);
    this.policeDispatchTimer = Math.max(this.policeDispatchTimer, 11.0);
    this.evadeTimer = 0;

    cityAudio.playCash();
    cityAudio.playWantedUp();
    this.spawnParticleBurst(tx, 1.8, tz, 0x22c55e, 24, 6.2);
    this.spawnParticleBurst(tx, 2.0, tz, 0xfacc15, 18, 5.4);
    this.savePersistence();

    const align = getKarmaAlignment(this.karma);
    this.profileBanner = {
      title: `CARRO-FORTE SAQUEADO! (+$${loot})`,
      detail: 'Golpe cinematográfico nas ruas de Nova York! NYPD em alerta máximo (11s para correr)!',
      alignment: align,
      kind: 'crime',
      timeLeft: 4.5,
    };
    this.showSubtitle(
      'Rádio NYPD',
      'URGENTE: Carro-Forte roubado! 3 estrelas de procura — fechem as avenidas!',
      'police',
      5.8,
    );
    this.showToast(`Carro-Forte saqueado! +$${loot} (-28 Karma)!`);
    this.syncHud();
  }

  private updateCashTruck(dt: number): void {
    if (this.cashTruckVehicle) {
      if (!this.vehicles.includes(this.cashTruckVehicle)) {
        this.cashTruckVehicle = null;
      }
      return;
    }
    this.cashTruckSpawnTimer -= dt;
    if (this.cashTruckSpawnTimer <= 0) {
      this.cashTruckSpawnTimer = 65 + Math.random() * 25;
      const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
      const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
      const spot = this.pickFarRoadSpot(px, pz, 140, 260);
      const truck = this.spawnVehicle('van', 0x1e293b, spot.x, spot.z, 0, 'cash_truck');
      truck.name = 'Carro-Forte de Dinheiro';
      truck.speed = 11.5;
      truck.maxSpeed = 13.5;
      truck.aiDirX = Math.random() > 0.5 ? 1 : -1;
      truck.aiDirZ = 0;
      const goldBar = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.22, 4.2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      goldBar.position.set(0, 2.38, 0);
      truck.rig.root.add(goldBar);
      this.cashTruckVehicle = truck;
      this.showToast('Um Carro-Forte cheio de dinheiro apareceu em Nova York!');
    }
  }

  private tryTalkToNearestNpc(): void {
    if (this.currentInterior && this.interiorClerk) {
      if (Math.hypot(this.bobX - this.interiorClerk.x, this.bobZ - this.interiorClerk.z) < 6) {
        this.openDialogueForNpc(this.interiorClerk);
        return;
      }
    }
    const npc = this.findNearestNpc(this.bobX, this.bobZ, 4.8);
    if (npc) {
      this.openDialogueForNpc(npc);
    } else {
      this.showToast('Chegue perto de alguém para conversar!');
    }
  }

  // ==================== COMBAT, GUNPLAY, KARMA & CONTEXT ACTIONS ====================
  private isAimingNow(): boolean {
    return (
      !this.currentInterior &&
      !this.activeVehicle &&
      !this.activeCutscene &&
      !this.paused &&
      !this.busted &&
      this.pistolEquipped &&
      (this.isRightMouseAiming || this.aimToggle || this.gamepadAiming)
    );
  }

  private getCenterAimHit(maxRange: number): {
    kind: 'none' | 'npc' | 'prop' | 'vehicle';
    npcIdx?: number;
    prop?: WorldEngine['storyProps'][number];
    veh?: WorldVehicle;
    dist: number;
    hitPoint: THREE.Vector3;
    headshot?: boolean;
    dir: THREE.Vector3;
  } {
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    dir.normalize();

    // Only consider targets strictly in front of Bob (not behind the camera)
    const bobPos = new THREE.Vector3(this.bobX, getGroundHeight(this.bobX, this.bobZ) + 1.35, this.bobZ);
    const minAlong = Math.max(0.5, origin.distanceTo(bobPos) - 1.2);

    let bestDist = maxRange;
    let result: {
      kind: 'none' | 'npc' | 'prop' | 'vehicle';
      npcIdx?: number;
      prop?: WorldEngine['storyProps'][number];
      veh?: WorldVehicle;
      dist: number;
      hitPoint: THREE.Vector3;
      headshot?: boolean;
      dir: THREE.Vector3;
    } = {
      kind: 'none',
      dist: maxRange,
      hitPoint: origin.clone().addScaledVector(dir, maxRange),
      dir,
    };

    // 1. Test shootable NPCs (with headshot zone near top of head!)
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.role === 'mission' || npc.role === 'mission_ally') continue;
      const gy = getGroundHeight(npc.x, npc.z);
      const center = new THREE.Vector3(npc.x, gy + 1.15, npc.z);
      const toC = center.clone().sub(origin);
      const along = toC.dot(dir);
      if (along < minAlong || along >= bestDist) continue;
      const closest = origin.clone().addScaledVector(dir, along);
      const horizErr = Math.hypot(closest.x - npc.x, closest.z - npc.z);
      const vertErr = closest.y - gy;
      const hitRadius = this.isAimingNow() ? 0.92 : 1.18;
      if (horizErr <= hitRadius && vertErr >= 0.05 && vertErr <= 2.35) {
        bestDist = along;
        const isHead = vertErr >= 1.55 && horizErr <= 0.58;
        result = {
          kind: 'npc',
          npcIdx: i,
          dist: along,
          hitPoint: closest,
          headshot: isHead,
          dir,
        };
      }
    }

    // 2. Test destructible mission props (antennas, bomb cars, computers)
    for (const prop of this.storyProps) {
      if (prop.done || (prop.kind !== 'antenna' && prop.kind !== 'bomb_car' && prop.kind !== 'computer')) continue;
      const gy = getGroundHeight(prop.x, prop.z);
      const py = prop.kind === 'antenna' ? gy + 5.0 : gy + 1.3;
      const center = new THREE.Vector3(prop.x, py, prop.z);
      const toC = center.clone().sub(origin);
      const along = toC.dot(dir);
      if (along < minAlong || along >= bestDist) continue;
      const closest = origin.clone().addScaledVector(dir, along);
      const horizErr = Math.hypot(closest.x - prop.x, closest.z - prop.z);
      const maxH = prop.kind === 'antenna' ? 12 : 3.2;
      const rad = prop.kind === 'antenna' ? 2.4 : 3.0;
      if (horizErr <= rad && closest.y >= gy && closest.y <= gy + maxH) {
        bestDist = along;
        result = {
          kind: 'prop',
          prop,
          dist: along,
          hitPoint: closest,
          dir,
        };
      }
    }

    // 3. Test hostile story vehicles
    for (const veh of [this.storyTargetVehicle, ...this.storyEscortCars]) {
      if (!veh || veh.role !== 'story_enemy') continue;
      const gy = getGroundHeight(veh.x, veh.z);
      const center = new THREE.Vector3(veh.x, gy + 1.2, veh.z);
      const toC = center.clone().sub(origin);
      const along = toC.dot(dir);
      if (along < minAlong || along >= bestDist) continue;
      const closest = origin.clone().addScaledVector(dir, along);
      const horizErr = Math.hypot(closest.x - veh.x, closest.z - veh.z);
      if (horizErr <= 3.1 && closest.y >= gy && closest.y <= gy + 2.8) {
        bestDist = along;
        result = {
          kind: 'vehicle',
          veh,
          dist: along,
          hitPoint: closest,
          dir,
        };
      }
    }

    return result;
  }

  private spawnBulletTracer(start: THREE.Vector3, end: THREE.Vector3, isRocket = false): void {
    const delta = end.clone().sub(start);
    const len = Math.max(0.5, delta.length());
    const geo = new THREE.CylinderGeometry(isRocket ? 0.08 : 0.028, isRocket ? 0.08 : 0.022, len, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: isRocket ? 0xf97316 : 0xfef08a,
      transparent: true,
      opacity: 0.92,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).addScaledVector(delta, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    this.scene.add(mesh);
    this.bulletTracers.push({ mesh, life: 0.09, maxLife: 0.09 });
  }

  private firePistol(): void {
    if (this.pistolCooldown > 0 || this.currentInterior || this.activeVehicle) return;
    const isAiming = this.isAimingNow();
    this.pistolCooldown = isAiming ? 0.24 : 0.28;
    this.bobPunchTimer = 0.16;
    this.aimShotHoldTimer = 0.8;
    this.aimSpread = Math.min(1, this.aimSpread + (isAiming ? 0.42 : 0.65));
    // Subtle crisp recoil kick upward
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - (isAiming ? 0.011 : 0.016), -0.78, 0.92);
    this.lastDangerPos.x = this.bobX;
    this.lastDangerPos.z = this.bobZ;
    this.lastDangerTimer = 3.8;
    cityAudio.playGunshot();
    const ctrlCfg = this.getControllerConfig();
    if (this.gamepadActive && ctrlCfg.vibration) {
      triggerGamepadRumble(75, 0.35, 0.65, true, ctrlCfg.vibrationStrength ?? 0.8);
    }

    const maxRange = isAiming ? 72 : 52;
    const hit = this.getCenterAimHit(maxRange);

    // Snap Bob to face the exact target / aim direction
    const flatDirX = hit.dir.x;
    const flatDirZ = hit.dir.z;
    if (Math.hypot(flatDirX, flatDirZ) > 0.01) {
      this.bobYaw = Math.atan2(flatDirX, flatDirZ);
    }

    const gy = getGroundHeight(this.bobX, this.bobZ);
    const muzzle = new THREE.Vector3(
      this.bobX + Math.sin(this.bobYaw) * 0.95 + Math.cos(this.bobYaw) * 0.34,
      gy + 1.48,
      this.bobZ + Math.cos(this.bobYaw) * 0.95 - Math.sin(this.bobYaw) * 0.34,
    );

    this.spawnParticleBurst(muzzle.x, muzzle.y, muzzle.z, 0xfef08a, 5, 3.0);
    this.spawnBulletTracer(muzzle, hit.hitPoint, this.storyRocketMode);

    if (hit.kind === 'npc' && hit.npcIdx !== undefined) {
      const dmg = this.storyRocketMode ? 120 : hit.headshot ? 85 : 52;
      this.aimHitmarker = 1.0;
      this.spawnParticleBurst(hit.hitPoint.x, hit.hitPoint.y, hit.hitPoint.z, hit.headshot ? 0xfacc15 : 0xef4444, hit.headshot ? 12 : 7, 5.5);
      this.damageNpc(hit.npcIdx, dmg, flatDirX, flatDirZ, true);
      if (hit.headshot) {
        this.showToast('Tiro na cabeça!');
      }
    } else if (hit.kind === 'prop' && hit.prop) {
      const prop = hit.prop;
      this.aimHitmarker = 1.0;
      prop.hp = (prop.hp ?? 90) - (this.storyRocketMode ? 95 : 38);
      this.spawnParticleBurst(hit.hitPoint.x, hit.hitPoint.y, hit.hitPoint.z, 0xf97316, 12, 6);
      if (prop.hp <= 0) {
        prop.done = true;
        this.scene.remove(prop.mesh);
        cityAudio.playCrash(1.6, 'wall');
        this.spawnParticleBurst(prop.x, 2.6, prop.z, 0xef4444, 24, 11);
        this.showToast(`${prop.label} destruído!`);
      }
    } else if (hit.kind === 'vehicle' && hit.veh) {
      const veh = hit.veh;
      this.aimHitmarker = 1.0;
      veh.hp -= this.storyRocketMode ? 95 : 36;
      this.spawnParticleBurst(hit.hitPoint.x, hit.hitPoint.y, hit.hitPoint.z, 0xf97316, 10, 5);
      if (veh.hp <= 0) this.handleStoryVehicleDestroyed(veh);
    } else {
      // Impact sparks on thin miss surface
      this.spawnParticleBurst(hit.hitPoint.x, hit.hitPoint.y, hit.hitPoint.z, 0xe2e8f0, 3, 2.5);
      if (this.hasWitnessOrCopNearby(this.bobX, this.bobZ, 18, 32) && this.wantedStars === 0 && !this.activeRobberLabel && this.activeJob?.type !== 'police_duty' && this.storyStage !== 1) {
        this.addWantedStars(1);
        this.showSubtitle('Testemunha', 'Alguém disparou uma arma na rua!! Chamem a polícia!', 'hostile', 3.8);
      }
    }
  }

  private performBobPunch(): void {
    if (this.bobPunchTimer > 0) return;
    this.bobPunchTimer = 0.28;
    cityAudio.playPunch();

    if (this.currentInterior) return;

    const hitX = this.bobX + Math.sin(this.bobYaw) * 1.4;
    const hitZ = this.bobZ + Math.cos(this.bobYaw) * 1.4;

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (npc.role === 'mission') continue;
      if (Math.hypot(npc.x - hitX, npc.z - hitZ) < 2.2) {
        this.damageNpc(i, 34, Math.sin(this.bobYaw), Math.cos(this.bobYaw));
        break;
      }
    }
  }

  private defeatRobber(idx: number, byPlayer: boolean): void {
    const npc = this.npcs[idx];
    this.scene.remove(npc.rig.root);
    this.npcs.splice(idx, 1);
    this.activeRobberLabel = null;
    if (byPlayer) {
      this.money += 250;
      this.changeKarma(22);
      this.savePersistence();
      cityAudio.playCash();
      this.showToast('Ladrão de loja detido! +$250 e +22 Karma!');
      this.showSubtitle(
        'Rádio NYPD',
        'Excelente trabalho, Bob! Ladrão de loja neutralizado com segurança!',
        'police',
        4.5,
      );
    } else {
      this.showSubtitle(
        'Policial NYPD',
        'Ladrão abatido pela polícia! Comércio de Nova York protegido.',
        'police',
        4.2,
      );
    }
  }

  private damageNpc(
    idx: number,
    amount: number,
    dirX: number,
    dirZ: number,
    byPlayer = true,
  ): void {
    const npc = this.npcs[idx];
    npc.hp -= amount;
    npc.hitCooldown = 0.25;
    npc.x += dirX * 1.1;
    npc.z += dirZ * 1.1;
    cityAudio.playHitNpc();
    this.spawnParticleBurst(npc.x, 1.2, npc.z, 0xf87171, 5);

    if (npc.role === 'robber') {
      if (npc.hp <= 0) {
        this.defeatRobber(idx, byPlayer);
      } else {
        npc.aiState = 'hostile';
      }
      return;
    }

    if (npc.role === 'mission_enemy') {
      if (npc.hp <= 0) {
        this.scene.remove(npc.rig.root);
        this.npcs.splice(idx, 1);
        this.storyEnemyIds.delete(npc.id);
        this.storyKills += 1;
        this.killsCount += 1;
        this.money += npc.isBoss ? 500 : 60;
        this.spawnParticleBurst(npc.x, 1.4, npc.z, npc.isBoss ? 0xfbbf24 : 0xef4444, npc.isBoss ? 22 : 10, 7);
        if (npc.isBoss) {
          cityAudio.playCash();
          this.showToast(`${npc.name} derrotado!!`);
        }
      }
      return;
    }

    if (npc.role === 'mission_ally') return;

    if (npc.hp <= 0) {
      this.scene.remove(npc.rig.root);
      this.npcs.splice(idx, 1);
      this.killsCount += 1;
      this.money += 25 + Math.floor(Math.random() * 35);

      if (npc.role === 'cop') {
        this.changeKarma(-35);
        this.addWantedStars(2);
        this.showSubtitle('Rádio NYPD', 'Um policial foi atacado! Reforços a caminho!', 'police', 4);
      } else {
        this.changeKarma(-24);
        const reportChance = this.hasWitnessOrCopNearby(npc.x, npc.z, 28, 50) ? 0.58 : 0.14;
        if (Math.random() < reportChance) {
          this.addWantedStars(1);
          this.showSubtitle('Testemunha', 'Socorro! Chamem a polícia!', 'hostile', 4);
        }
      }
      this.savePersistence();
      this.rebalanceNpcs();
    } else if (npc.role === 'citizen') {
      this.changeKarma(-6);
      const fightChance =
        npc.personality === 'tough'
          ? 0.88
          : npc.personality === 'timid'
            ? 0.1
            : 0.5;
      npc.aiState = Math.random() < fightChance ? 'hostile' : 'flee';
      npc.aiTimer = 8;
      this.showSubtitle(
        npc.name,
        npc.aiState === 'hostile'
          ? 'Você tá maluco?! Vai levar o troco agora!'
          : 'Ai! Sai de perto de mim!',
        'hostile',
        3.5,
      );
      if (
        this.wantedStars === 0 &&
        npc.personality !== 'tough' &&
        this.hasWitnessOrCopNearby(npc.x, npc.z, 24, 42) &&
        Math.random() < 0.24
      ) {
        this.addWantedStars(1);
      }
    }
  }

  private hasWitnessOrCopNearby(
    x: number,
    z: number,
    witnessRadius: number,
    copRadius: number,
  ): boolean {
    for (const v of this.vehicles) {
      if (v.role === 'police' && Math.hypot(v.x - x, v.z - z) < copRadius) {
        return true;
      }
    }
    let witnesses = 0;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (n.role === 'cop' && d < copRadius) return true;
      if (n.role === 'citizen' && d < witnessRadius && n.aiState !== 'flee') {
        witnesses++;
        if (witnesses >= 1) return true;
      }
    }
    return false;
  }

  private changeKarma(delta: number): void {
    const prevRank = getKarmaAlignment(this.karma);
    this.karma = THREE.MathUtils.clamp(this.karma + delta, -100, 100);
    const nextRank = getKarmaAlignment(this.karma);

    if (nextRank !== prevRank) {
      if (delta < 0) {
        cityAudio.playKarmaDown();
        const detail =
          nextRank === 'Vilão'
            ? 'Cidadãos têm medo de você e lojas cobram mais caro. Trabalhe para recuperar sua fama!'
            : 'Alguns moradores estão desconfiados. Evite confusões ou faça um trabalho honesto.';
        this.profileBanner = {
          title: `Perfil Criminal Subiu: ${nextRank}`,
          detail,
          alignment: nextRank,
          kind: 'crime',
          timeLeft: 4.5,
        };
      } else {
        cityAudio.playPoliceEvaded();
        const detail =
          nextRank === 'Herói de NYC'
            ? 'Nova York admira você! Lojas dão 15% de desconto e trabalhos pagam bônus!'
            : 'Sua reputação nas ruas de Nova York melhorou!';
        this.profileBanner = {
          title: `Perfil Evoluiu: ${nextRank}`,
          detail,
          alignment: nextRank,
          kind: 'good',
          timeLeft: 4.5,
        };
      }
    }
    this.savePersistence();
  }

  private handleContextAction(): void {
    if (this.currentInterior && this.interiorBuild) {
      if (
        this.currentInterior !== 'prison' &&
        Math.hypot(
          this.bobX - this.interiorBuild.exitPos.x,
          this.bobZ - this.interiorBuild.exitPos.z,
        ) < 3.4
      ) {
        this.exitInterior();
        return;
      }
      if (this.interiorBuild.houseSpots) {
        const hs = this.interiorBuild.houseSpots.find(
          (spot) => Math.hypot(this.bobX - spot.x, this.bobZ - spot.z) < 3.2,
        );
        if (hs) {
          if (hs.id === 'tv') {
            this.bobHp = Math.min(this.bobMaxHp, this.bobHp + 10);
            cityAudio.playCleanTask();
            this.showToast('Bob sentou no sofá e assistiu TV! (+10 Saúde)');
          } else if (hs.id === 'cook') {
            this.bobHp = Math.min(this.bobMaxHp, this.bobHp + 35);
            cityAudio.playCash();
            this.showToast('Bob preparou um rango caprichado no fogão! (+35 Saúde)');
          } else if (hs.id === 'sleep') {
            this.bobHp = this.bobMaxHp;
            this.savePersistence();
            cityAudio.playPoliceEvaded();
            this.showToast('Bob descansou na cama! Saúde 100% e progresso salvo!');
          } else if (hs.id === 'bathroom') {
            this.bobHp = Math.min(this.bobMaxHp, this.bobHp + 15);
            cityAudio.playCleanTask();
            this.showToast('Bob usou o banheiro e lavou o rosto! (+15 Saúde)');
          } else if (hs.id === 'wardrobe') {
            this.setPaused(true);
            this.callbacks.onOpenCityMenu('clothes');
          }
          this.syncHud();
          return;
        }
      }
      if (this.interiorBuild.prisonSpots && this.currentInterior === 'prison') {
        const ps = this.interiorBuild.prisonSpots.find(
          (spot) =>
            !this.prisonTasksDone.includes(spot.id) &&
            Math.hypot(this.bobX - spot.x, this.bobZ - spot.z) < 3.2,
        );
        if (ps) {
          this.prisonTasksDone.push(ps.id);
          if (ps.dirtMesh) ps.dirtMesh.visible = false;
          cityAudio.playCleanTask();
          if (this.prisonTasksDone.length >= 5) {
            this.releaseFromPrison('Todas as 5 missões da prisão concluídas! Bob está livre!');
          } else {
            this.showToast(`Missão da prisão concluída (${this.prisonTasksDone.length}/5)!`);
            this.syncHud();
          }
          return;
        }
      }
      if (
        this.interiorBuild.vaultPos &&
        Math.hypot(
          this.bobX - this.interiorBuild.vaultPos.x,
          this.bobZ - this.interiorBuild.vaultPos.z,
        ) < 3.8
      ) {
        this.performBankRobbery();
        return;
      }
      if (
        Math.hypot(
          this.bobX - this.interiorBuild.counterPos.x,
          this.bobZ - this.interiorBuild.counterPos.z,
        ) < 4.2
      ) {
        if (this.interiorClerk) {
          this.openDialogueForNpc(this.interiorClerk);
        }
        return;
      }
      return;
    }

    if (this.activeVehicle) {
      const paintPoi = CITY_POIS.find((p) => p.id === 'paint')!;
      if (Math.hypot(this.activeVehicle.x - paintPoi.x, this.activeVehicle.z - paintPoi.z) < 12) {
        this.usePaintShop();
        return;
      }
      if (
        Math.hypot(
          this.activeVehicle.x - CHOP_SHOP_POS.x,
          this.activeVehicle.z - CHOP_SHOP_POS.z,
        ) < 14
      ) {
        this.sellCarAtChopShop();
        return;
      }
      this.exitCurrentVehicle();
      return;
    }

    // Loot roaming armored cash truck on foot
    if (
      this.cashTruckVehicle &&
      Math.hypot(
        this.bobX - this.cashTruckVehicle.x,
        this.bobZ - this.cashTruckVehicle.z,
      ) < 6.8
    ) {
      this.lootCashTruck();
      return;
    }

    // Crack nearby ATM
    const nearAtm = ATM_SPOTS.find(
      (a) => Math.hypot(this.bobX - a.x, this.bobZ - a.z) < 3.6,
    );
    if (nearAtm) {
      this.crackAtm(nearAtm.id);
      return;
    }

    // Arrest active store robber on foot
    const nearRobberIdx = this.npcs.findIndex(
      (n) => n.role === 'robber' && Math.hypot(this.bobX - n.x, this.bobZ - n.z) < 4.0,
    );
    if (nearRobberIdx >= 0) {
      this.defeatRobber(nearRobberIdx, true);
      this.syncHud();
      return;
    }

    // Plant bomb on active mission targets (bomb_car / computer)
    const nearBombProp = this.storyProps.find(
      (p) => !p.done && p.bombTimer === undefined && (p.kind === 'bomb_car' || p.kind === 'computer') && Math.hypot(this.bobX - p.x, this.bobZ - p.z) < 7.0,
    );
    if (nearBombProp) {
      nearBombProp.bombTimer = 2.6;
      cityAudio.playWantedUp();
      this.showToast(`Bomba armada em ${nearBombProp.label}! AFASTE-SE (3s)!`);
      return;
    }

    const priorityTarget =
      this.storyTargetVehicle &&
      Math.hypot(this.bobX - this.storyTargetVehicle.x, this.bobZ - this.storyTargetVehicle.z) < 6.8
        ? this.storyTargetVehicle
        : null;
    const nearestCar = priorityTarget ?? this.findNearestVehicle(this.bobX, this.bobZ, 5.8);
    if (nearestCar) {
      this.enterVehicle(nearestCar, true);
      return;
    }

    const nearMission = this.findNearestNpc(this.bobX, this.bobZ, 4.4, true);
    if (nearMission) {
      this.openDialogueForNpc(nearMission);
      return;
    }

    const nearSubway = SUBWAY_STATIONS.find(
      (s) => Math.hypot(this.bobX - s.x, this.bobZ - s.z) < 5.0,
    );
    if (nearSubway) {
      this.setPaused(true);
      this.callbacks.onOpenSubway();
      return;
    }

    const nearNewsstand = NEWSSTAND_SPOTS.find(
      (n) => Math.hypot(this.bobX - n.x, this.bobZ - n.z) < 4.2,
    );
    if (nearNewsstand) {
      if (this.money < 5) {
        this.showToast('O jornal custa $5!');
        return;
      }
      this.money -= 5;
      this.changeKarma(2);
      const headlines = [
        'Jornal de NYC: Feirinha do Central Park bombando com flores frescas da Dona Rosa!',
        `Gazeta de Manhattan: Bob está conhecido nas ruas como ${getKarmaAlignment(this.karma)}!`,
        'Diário da Cidade: Metrô de Nova York operando em todas as estações por $15!',
        'Times Square Hoje: Nova Loja de Armas vendendo Pistola 9mm e Colete sob licença!',
      ];
      const msg = headlines[Math.floor(Math.random() * headlines.length)];
      this.showSubtitle('Jornal de Nova York', msg, 'friendly', 5.2);
      cityAudio.playCash();
      this.syncHud();
      return;
    }

    const nearBusStop = BUS_STOP_SPOTS.find(
      (b) => Math.hypot(this.bobX - b.x, this.bobZ - b.z) < 4.5,
    );
    if (nearBusStop) {
      const fare = this.getAdjustedPrice(10);
      if (this.money < fare) {
        this.showToast(`Passagem de ônibus custa $${fare}!`);
        return;
      }
      const idx = BUS_STOP_SPOTS.indexOf(nearBusStop);
      const nextStop = BUS_STOP_SPOTS[(idx + 1) % BUS_STOP_SPOTS.length];
      this.money -= fare;
      this.bobX = nextStop.x + (nextStop.x > 0 ? -2.2 : 2.2);
      this.bobZ = nextStop.z;
      this.bobRig.root.position.set(
        this.bobX,
        getGroundHeight(this.bobX, this.bobZ),
        this.bobZ,
      );
      this.savePersistence();
      cityAudio.playCarEnter();
      this.showToast(`Ônibus NYC: você chegou em ${nextStop.label} (-$${fare})`);
      this.syncHud();
      return;
    }

    const poi = this.findNearbyPoi(this.bobX, this.bobZ, 9.5);
    if (poi) {
      if (poi.interiorId) {
        if (poi.id.startsWith('house_') && poi.interiorId !== this.activeHomeId) {
          this.setPaused(true);
          this.callbacks.onOpenCityMenu('houses');
          return;
        }
        this.enterInterior(poi.interiorId);
      } else if (poi.id === 'garage') {
        this.callbacks.onOpenCityMenu('garage');
      } else if (poi.id.startsWith('job_')) {
        this.callbacks.onOpenCityMenu('jobs');
      } else if (poi.id === 'paint') {
        this.showToast('Traga um carro até a oficina!');
      } else if (poi.id === 'beach') {
        this.showToast('Você está na Praia & Calçadão Coney de Nova York!');
      }
    }
  }

  private enterVehicle(v: WorldVehicle, canTriggerCrime: boolean): void {
    this.activeVehicle = v;
    this.lastDrivenVehicle = v;
    this.aimToggle = false;
    this.isRightMouseAiming = false;
    this.aimOnTarget = false;
    this.aimDistanceM = null;
    // Always clear jump/bail-out/pose state so Bob never stays frozen or floating
    this.bobAirY = 0;
    this.bobVelY = 0;
    this.bobBailTimer = 0;
    this.bobBailVx = 0;
    this.bobBailVz = 0;
    this.bobX = v.x;
    this.bobZ = v.z;
    this.bobYaw = v.yaw;
    v.coastTimer = 0;
    v.coastYawRate = 0;
    const isBike = v.kind === 'motorcycle' || v.kind === 'scooter';
    this.bobRig.root.scale.setScalar(isBike ? (v.kind === 'scooter' ? 0.78 : 0.8) : 1);
    this.bobRig.root.rotation.order = isBike ? 'YXZ' : 'XYZ';
    this.bobRig.root.rotation.set(0, v.yaw, 0);
    this.bobRig.root.position.set(v.x, getGroundHeight(v.x, v.z), v.z);
    this.bobRig.leftArm.rotation.x = 0;
    this.bobRig.rightArm.rotation.x = 0;
    this.bobRig.leftLeg.rotation.x = 0;
    this.bobRig.rightLeg.rotation.x = 0;
    this.bobRig.root.visible = isBike;
    this.streetChatTarget = null;

    if (this.settings.tier !== 'low' && v.rig.paintMeshes.length > 0 && !v.rig.root.userData.heroGlow) {
      this.scene.remove(v.rig.root);
      v.rig = createVehicleModel(
        v.kind,
        v.colorHex,
        this.textures.contactShadow,
        this.settings.tier,
        true,
        this.textures.lightGlow,
      );
      v.rig.root.userData.heroGlow = true;
      v.rig.root.position.set(v.x, getGroundHeight(v.x, v.z), v.z);
      v.rig.root.rotation.y = v.yaw;
      this.scene.add(v.rig.root);
    }
    if (v.rig.riderGroup) {
      v.rig.riderGroup.visible = false;
    }
    if (this.sunLight.castShadow) {
      v.rig.root.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh &&
          !Array.isArray(obj.material) &&
          !obj.material.transparent
        ) {
          obj.castShadow = true;
        }
      });
    }

    cityAudio.playCarEnter();

    if (canTriggerCrime && !v.stolenByPlayer && v.role !== 'player_owned') {
      v.stolenByPlayer = true;
      const oldRole = v.role;
      v.role = 'player_owned';
      this.changeKarma(oldRole === 'police' ? -15 : -8);

      if (oldRole === 'police') {
        this.addWantedStars(2);
        this.showSubtitle('Rádio NYPD', 'Viatura da polícia roubada em Manhattan!!', 'police', 3.8);
      } else if (this.hasWitnessOrCopNearby(v.x, v.z, 24, 45) && Math.random() < 0.45) {
        this.addWantedStars(1);
        this.showSubtitle('Testemunha', `Ei! Ele acabou de roubar um ${v.name}!`, 'hostile', 3.8);
      } else {
        this.showToast(`Você pegou ${v.name} sem ninguém perceber!`);
      }
    } else {
      this.showToast(isBike ? `Pilotando ${v.name}` : `Dirigindo ${v.name}`);
    }

    this.syncHud();
  }

  private exitCurrentVehicle(): void {
    const v = this.activeVehicle;
    if (!v) return;
    const exitSpeed = v.speed;
    const absSpeed = Math.abs(exitSpeed);
    const exitYaw = v.yaw;
    const fwdX = Math.sin(exitYaw);
    const fwdZ = Math.cos(exitYaw);
    let sideX = Math.cos(exitYaw) * 2.15;
    let sideZ = -Math.sin(exitYaw) * 2.15;

    // Pick a clear side exit if the primary door is blocked by a wall
    const tryPrimary = this.resolveCollisions(v.x + sideX, v.z + sideZ, 0.7);
    if (tryPrimary.hit) {
      sideX = -sideX;
      sideZ = -sideZ;
    }

    this.bobX = v.x + sideX;
    this.bobZ = v.z + sideZ;
    this.bobYaw = exitYaw;
    const safeDoor = this.resolveCollisions(this.bobX, this.bobZ, 0.7);
    this.bobX = safeDoor.x;
    this.bobZ = safeDoor.z;

    this.bobAirY = 0;
    this.bobVelY = 0;
    this.bobRig.root.position.set(this.bobX, getGroundHeight(this.bobX, this.bobZ), this.bobZ);
    this.bobRig.root.scale.setScalar(1);
    this.bobRig.root.rotation.order = 'XYZ';
    this.bobRig.root.rotation.set(0, this.bobYaw, 0);
    this.bobRig.leftArm.rotation.x = 0;
    this.bobRig.rightArm.rotation.x = 0;
    this.bobRig.leftLeg.rotation.x = 0;
    this.bobRig.rightLeg.rotation.x = 0;
    this.bobRig.root.visible = true;
    if (v.rig.leanGroup) v.rig.leanGroup.rotation.z = 0;
    this.activeVehicle = null;
    cityAudio.playCarEnter();

    if (absSpeed > 4.5 && !this.currentInterior) {
      // Real GTA bail-out physics: car keeps rolling on its momentum while Bob tumbles & slides out!
      const speedNorm = Math.min(1, absSpeed / 36);
      v.speed = exitSpeed * 0.95;
      v.coastTimer = Math.min(6.5, 1.4 + absSpeed * 0.22);
      v.coastYawRate = (Math.random() - 0.5) * 0.24 * (exitSpeed / 28);

      const sideSign = sideX * Math.cos(exitYaw) - sideZ * Math.sin(exitYaw) >= 0 ? 1 : -1;
      const pushSideX = Math.cos(exitYaw) * sideSign;
      const pushSideZ = -Math.sin(exitYaw) * sideSign;
      this.bobBailVx = fwdX * exitSpeed * 0.62 + pushSideX * (2.6 + speedNorm * 2.4);
      this.bobBailVz = fwdZ * exitSpeed * 0.62 + pushSideZ * (2.6 + speedNorm * 2.4);
      this.bobBailDuration = Math.min(1.2, 0.42 + absSpeed * 0.022);
      this.bobBailTimer = this.bobBailDuration;
      this.bobBailDustTimer = 0;
      this.bobVelY = Math.min(4.2, 1.6 + absSpeed * 0.08);
      this.bobAirY = Math.max(this.bobAirY, 0.12);
      this.spawnParticleBurst(this.bobX, 0.5, this.bobZ, 0xd6d3d1, 8);
      cityAudio.playCrash(speedNorm * 0.55, 'car');

      const ctrlCfg = this.getControllerConfig();
      if (this.gamepadActive && ctrlCfg.vibration) {
        triggerGamepadRumble(
          Math.round(140 + speedNorm * 160),
          0.35 + speedNorm * 0.55,
          0.2 + speedNorm * 0.4,
          true,
          ctrlCfg.vibrationStrength ?? 0.8,
        );
      }

      if (absSpeed > 25) {
        const bailDmg = Math.min(10, Math.round((absSpeed - 23) * 0.45));
        if (bailDmg > 0) this.applyDamageToBob(bailDmg, 'citizen');
        this.showToast('Você pulou do carro em alta velocidade!');
      } else {
        this.showToast('Pulou do carro em movimento!');
      }
    } else {
      v.speed *= 0.28;
      v.coastTimer = absSpeed > 0.6 ? 1.1 : 0;
      v.coastYawRate = 0;
      this.bobBailTimer = 0;
      this.bobBailVx = 0;
      this.bobBailVz = 0;
    }
    this.syncHud();
  }

  public trySaveCurrentCarToGarage(): void {
    const v = this.activeVehicle;
    if (!v) {
      this.showToast('Entre em um carro para guardar na garagem.');
      return;
    }
    const garagePoi = CITY_POIS.find((p) => p.id === 'garage')!;
    if (Math.hypot(v.x - garagePoi.x, v.z - garagePoi.z) > 42) {
      this.showToast('Leve o carro até o estacionamento da Super Cars Zone!');
      return;
    }
    if (this.garage.length >= 14) {
      this.showToast('Garagem cheia (máximo 14 carros).');
      return;
    }
    this.garage.push({
      id: `saved-${Date.now()}`,
      kind: v.kind,
      name: v.name,
      colorHex: v.colorHex,
      acquiredVia: 'roubado',
    });
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`${v.name} salvo na sua garagem para sempre!`);
    this.syncHud();
  }

  private usePaintShop(): void {
    if (!this.activeVehicle) return;
    const damageRatio = 1 - Math.max(0, Math.min(1, this.activeVehicle.hp / this.activeVehicle.maxHp));
    const repairFee = Math.round(damageRatio * 140);
    const cost = this.getAdjustedPrice(120 + repairFee);
    if (this.money < cost) {
      this.showToast(`Oficina (conserto + pintura) custa $${cost}! Trabalhe na cidade.`);
      return;
    }
    this.money -= cost;
    this.activeVehicle.hp = this.activeVehicle.maxHp;
    this.wantedStars = 0;
    this.policeDispatchTimer = 0;
    this.policeInSight = false;
    this.evadeTimer = 0;
    this.arrestProgress = 0;

    if (
      this.activeVehicle.kind !== 'taxi' &&
      this.activeVehicle.kind !== 'police' &&
      this.activeVehicle.kind !== 'bus' &&
      this.activeVehicle.kind !== 'firetruck'
    ) {
      const nextColor =
        NPC_TRAFFIC_COLORS[Math.floor(Math.random() * NPC_TRAFFIC_COLORS.length)];
      this.activeVehicle.colorHex = nextColor;
      this.activeVehicle.rig.paintMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && mat.color) mat.color.setHex(nextColor);
      });
    }

    this.savePersistence();
    cityAudio.playPoliceEvaded();
    this.showToast(
      repairFee > 10
        ? `Carro consertado, repintado e polícia despistada! (-$${cost})`
        : `Carro repintado e polícia despistada! (-$${cost})`,
    );
    this.syncHud();
  }

  // ==================== LOOP ====================
  private scheduleNextTick(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.destroyed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        this.frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed || this.contextLost) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.destroyed) return;
    if (this.contextLost) {
      this.scheduleNextTick();
      return;
    }
    const now = performance.now();
    const limit = this.settings.fpsLimit ?? 0;
    if (limit > 0 && !this.titleOrbitMode) {
      const targetMs = 1000 / limit;
      if (now - this.lastNow < targetMs - 1.5) {
        this.scheduleNextTick();
        return;
      }
    }
    const rawDt = Math.max(0.001, (now - this.lastNow) / 1000);
    this.lastNow = now;
    const dt = Math.min(rawDt, 0.05);

    this.frameTimes[this.ftIdx] = rawDt * 1000;
    this.ftIdx = (this.ftIdx + 1) % this.frameTimes.length;
    if (this.ftFilled < this.frameTimes.length) this.ftFilled++;

    if (this.titleOrbitMode) {
      // Static photo backdrop covers the title screen — skip hidden 3D frame render to keep GPU cool
      if (now - this.lastHudSync >= 400) {
        this.lastHudSync = now;
        this.syncMetrics();
      }
      this.scheduleNextTick();
      return;
    }

    // Poll PS4 / Gamepad even while paused so Options can both pause and resume seamlessly
    this.pollGamepad();

    if (!this.paused && !this.busted) {
      this.elapsed += dt;
      this.updateGameplay(dt);
      this.updateBoroughBorderReturn(dt);
    }

    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      this.contextLost = true;
      this.scheduleNextTick();
      return;
    }
    this.applyViewOnlyCulling();
    if (this.postFx && this.postFx.isActive() && !this.isSoftwareGl && this.settings.tier !== 'low') {
      const tod = this.getTimeOfDayInfo();
      this.postFx.updateFrame(
        this.elapsed,
        tod.isNight,
        tod.isNight ? 0 : this.lastTwilight,
        this.renderer.toneMappingExposure,
      );
      this.postFx.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Automatic dynamic resolution scaling (smoothly protects FPS on weaker GPUs)
    if (!this.isSoftwareGl && !this.paused && !this.busted && this.ftFilled >= 20) {
      this.drsCheckTimer += rawDt;
      if (this.drsCheckTimer >= 1.25) {
        this.drsCheckTimer = 0;
        let ftSum = 0;
        for (let i = 0; i < this.ftFilled; i++) ftSum += this.frameTimes[i];
        const avgFps = 1000 / Math.max(1, ftSum / this.ftFilled);
        let nextDrs = this.drsScale;
        if (avgFps < 44 && this.drsScale > 0.62) {
          nextDrs = Math.max(0.62, this.drsScale - 0.08);
        } else if (avgFps > 57 && this.drsScale < 1.0) {
          nextDrs = Math.min(1.0, this.drsScale + 0.04);
        }
        if (Math.abs(nextDrs - this.drsScale) > 0.001) {
          this.drsScale = nextDrs;
          this.resize();
        }
      }
    }

    if (now - this.lastHudSync >= 140) {
      this.lastHudSync = now;
      this.syncHud();
      this.syncMetrics();
    }

    this.scheduleNextTick();
  }

  private updateDayNightCycle(dt: number): void {
    this.cycleTime = (this.cycleTime + dt) % CYCLE_DURATION;
    if (this.currentInterior) return;

    const isDay = this.cycleTime < DAY_DURATION;
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    let sunElev = 0;
    let sunAzim = 0;
    let twilight = 0;
    let nightAmount = 0;

    if (isDay) {
      const p = this.cycleTime / DAY_DURATION; // 0..1 over 5 mins
      sunAzim = (p - 0.5) * Math.PI * 0.95;
      sunElev = Math.sin(p * Math.PI); // 0 at dawn/dusk, 1 at noon
      const edge = Math.min(p, 1 - p);
      // Generous GTA San Andreas warm late-afternoon / sunset orange window
      twilight = edge < 0.28 ? 1 - edge / 0.28 : 0;
      nightAmount = 0;
    } else {
      const p = (this.cycleTime - DAY_DURATION) / NIGHT_DURATION; // 0..1 over 3 mins
      sunAzim = (p - 0.5) * Math.PI * 0.95;
      sunElev = 0;
      const edge = Math.min(p, 1 - p);
      twilight = edge < 0.16 ? (1 - edge / 0.16) * 0.78 : 0;
      nightAmount = edge < 0.16 ? edge / 0.16 : 1;
    }

    _tmpZenith.copy(_dayZenith);
    _tmpHorizon.copy(_dayHorizon);
    if (nightAmount > 0) {
      _tmpZenith.lerp(_nightZenith, nightAmount);
      _tmpHorizon.lerp(_nightHorizon, nightAmount);
    }
    if (twilight > 0) {
      _tmpZenith.lerp(_sunsetZenith, twilight * 0.72);
      _tmpHorizon.lerp(_sunsetHorizon, twilight * 0.88);
    }

    this.skyUniforms.uZenith.value.copy(_tmpZenith);
    this.skyUniforms.uHorizon.value.copy(_tmpHorizon);
    this.skyUniforms.uStarAmount.value = Math.max(0, nightAmount - twilight * 0.5);
    this.skyUniforms.uSunGlow.value = isDay ? 0.3 + twilight * 0.58 : twilight * 0.35;
    this.skyUniforms.uTime.value = this.elapsed;

    // Position sun & moon smoothly inside camera far plane
    const skyRadius = this.getSkyRadius();
    const sunY = Math.max(
      -skyRadius * 0.16,
      Math.sin((isDay ? this.cycleTime / DAY_DURATION : 0) * Math.PI) * skyRadius * 0.64,
    );
    const sunX = Math.sin(sunAzim) * skyRadius * 0.68;
    const sunZ = -Math.cos(sunAzim) * skyRadius * 0.62;

    this.skyDome.position.set(px, 0, pz);

    if (isDay) {
      this.sunDiscMesh.visible = true;
      this.moonDiscMesh.visible = false;
      this.sunDiscMesh.position.set(px + sunX, sunY + 25, pz + sunZ);
      this.sunDiscMesh.lookAt(px, 10, pz);
      this.skyUniforms.uSunDir.value.set(sunX, Math.max(40, sunY + 25), sunZ).normalize();
    } else {
      const np = (this.cycleTime - DAY_DURATION) / NIGHT_DURATION;
      const moonY = Math.sin(np * Math.PI) * skyRadius * 0.58 + 25;
      const moonX = Math.sin((np - 0.5) * Math.PI * 0.9) * skyRadius * 0.66;
      const moonZ = -Math.cos((np - 0.5) * Math.PI * 0.9) * skyRadius * 0.62;
      this.sunDiscMesh.visible = false;
      this.moonDiscMesh.visible = true;
      this.moonDiscMesh.position.set(px + moonX, moonY, pz + moonZ);
      this.moonDiscMesh.lookAt(px, 10, pz);
      this.skyUniforms.uSunDir.value.set(moonX, moonY, moonZ).normalize();
    }

    // Match scene fog & lighting smoothly without per-frame Color allocations
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_tmpHorizon);
    } else {
      this.scene.background = _tmpHorizon.clone();
    }
    if (this.scene.fog) {
      this.scene.fog.color.copy(_tmpHorizon);
    }

    this.lastTwilight = twilight;
    this.scene.environmentIntensity = !this.isSoftwareGl && this.settings.tier !== 'low'
      ? isDay
        ? 0.36
        : 0.24
      : 0.2;
    if (isDay) {
      // Classic PS2 calibrated lighting: warm directional sun + soft hemisphere + cool rim (no shadow maps)
      const sunInt = 1.05 + sunElev * 0.35 - twilight * 0.18;
      this.sunLight.intensity = sunInt;
      this.sunLight.color.setHex(twilight > 0.2 ? 0xf6a965 : 0xffe4b5);
      this.hemiLight.intensity = 0.78 + sunElev * 0.14;
      this.hemiLight.color.copy(_tmpZenith).lerp(_hemiSkyBlue, 0.36);
      this.hemiLight.groundColor.setHex(twilight > 0.2 ? 0x453028 : 0x383e48);
      this.rimLight.color.setHex(twilight > 0.2 ? 0xd4956a : 0x9ec0e6);
      this.rimLight.intensity = 0.28;
      this.renderer.toneMappingExposure = 1.02 * Math.max(0.55, Math.min(1.85, this.settings.exposure ?? 1.0));
      if (this.cityBuild) {
        this.cityBuild.lampBulbMat.color.setHex(twilight > 0.16 ? 0xffcb5c : 0xfef3c7);
        this.cityBuild.lampGlowMat.opacity = 0.06 + twilight * 0.42;
        this.cityBuild.lampGlowMat.color.setHex(twilight > 0.16 ? 0xffb74d : 0xffe8a3);
      }
    } else {
      this.sunLight.intensity = 0.58;
      this.sunLight.color.setHex(0x88b4ea);
      this.hemiLight.intensity = 0.68;
      this.hemiLight.color.setHex(0x4573bf);
      this.hemiLight.groundColor.setHex(0x282d3d);
      this.rimLight.color.setHex(0x6db2ff);
      this.rimLight.intensity = 0.36;
      this.renderer.toneMappingExposure = 1.08 * Math.max(0.55, Math.min(1.85, this.settings.exposure ?? 1.0));
      if (this.cityBuild) {
        this.cityBuild.lampBulbMat.color.setHex(0xffd268);
        this.cityBuild.lampGlowMat.opacity = 0.58;
        this.cityBuild.lampGlowMat.color.setHex(0xffc46b);
      }
    }

    // Reposition dynamic pool of real streetlamp PointLights around the player at twilight/night
    this.nightLampTimer -= dt;
    if (this.nightLampTimer <= 0) {
      this.nightLampTimer = 0.35;
      const lampStrength = !isDay ? 26 : twilight > 0.14 ? (twilight - 0.14) * 26 : 0;
      const maxLights =
        this.settings.tier === 'low'
          ? 0
          : this.settings.tier === 'medium'
            ? 4
            : this.nightLampLights.length;
      if (lampStrength > 0.2 && maxLights > 0 && this.cityBuild) {
        const nearby = this.cityBuild.getNearbyLamps(px, pz, maxLights);
        for (let i = 0; i < this.nightLampLights.length; i++) {
          const pl = this.nightLampLights[i];
          if (i < nearby.length) {
            pl.position.set(nearby[i].x, 6.2, nearby[i].z);
            pl.color.setHex(nearby[i].color);
            pl.intensity = lampStrength;
            pl.visible = true;
          } else {
            pl.intensity = 0;
            pl.visible = false;
          }
        }
      } else {
        for (let i = 0; i < this.nightLampLights.length; i++) {
          const pl = this.nightLampLights[i];
          if (pl.visible) {
            pl.intensity = 0;
            pl.visible = false;
          }
        }
      }
    }

    // Animate ocean waves, glints, and shoreline lapping foam smoothly every frame
    this.cityBuild?.updateOcean(this.elapsed, !isDay, isDay ? twilight : 0);

    // Snap directional shadow camera to shadow texels & throttle shadow-map refreshes (~28 Hz)
    const lightDirX = (sunX / skyRadius) * 140;
    const lightDirZ = (sunZ / skyRadius) * 140;
    const lightY = isDay ? Math.max(62, 108 * Math.max(0.42, sunElev)) : 86;
    const snap = this.sunLight.castShadow
      ? (this.currentShadowHalf * 2) / Math.max(256, this.currentShadowRes)
      : 0;
    const anchorX = snap > 0 ? Math.round(px / snap) * snap : px;
    const anchorZ = snap > 0 ? Math.round(pz / snap) * snap : pz;
    this.sunLight.position.set(anchorX + lightDirX * 0.62, lightY, anchorZ + lightDirZ * 0.62);
    this.sunLight.target.position.set(anchorX, 0, anchorZ);
    this.sunLight.target.updateMatrixWorld();
    this.rimLight.position.set(px - lightDirX * 0.55, 58, pz - lightDirZ * 0.55);

    if (this.sunLight.castShadow) {
      this.shadowUpdateTimer += dt;
      const movedAnchor =
        Math.abs(anchorX - this.lastShadowAnchorX) > snap * 0.5 ||
        Math.abs(anchorZ - this.lastShadowAnchorZ) > snap * 0.5;
      if (movedAnchor || this.shadowUpdateTimer >= 0.048) {
        this.shadowUpdateTimer = 0;
        this.lastShadowAnchorX = anchorX;
        this.lastShadowAnchorZ = anchorZ;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    // Track & tint volumetric god-ray light shafts aligned with the sun/moon
    if (this.volumetricGroup.visible) {
      this.volumetricGroup.position.set(px, 0, pz);
      this.volumetricGroup.rotation.y = Math.atan2(lightDirX, lightDirZ);
      this.volumetricUniforms.uTime.value = this.elapsed;
      if (isDay) {
        this.volumetricUniforms.uColor.value.setHex(twilight > 0.2 ? 0xfca55c : 0xffebc2);
        this.volumetricUniforms.uOpacity.value = 0.042 + twilight * 0.055;
      } else {
        this.volumetricUniforms.uColor.value.setHex(0x88b4ea);
        this.volumetricUniforms.uOpacity.value = 0.026;
      }
    }

    // Update live NYC Digital Street Clock & Climate Plaques once per second
    if (this.elapsed - this.lastClockAdUpdate >= 1.2 || this.lastClockAdUpdate < 0) {
      this.lastClockAdUpdate = this.elapsed;
      const info = this.getTimeOfDayInfo();
      const timeOnly = info.label.split('·')[1]?.trim() ?? '12:00';
      let weatherLabel = 'Ensolarado';
      let tempC = 25;
      if (info.isNight) {
        weatherLabel = 'Noite Clara';
        tempC = 17;
      } else if (this.cycleTime < 45) {
        weatherLabel = 'Amanhecer';
        tempC = 19;
      } else if (this.cycleTime > 245) {
        weatherLabel = 'Entardecer';
        tempC = 21;
      } else if (this.cycleTime > 120 && this.cycleTime < 210) {
        weatherLabel = 'Céu Aberto';
        tempC = 26;
      }
      updateClockAdTexture(
        this.textures.clockAdTexture,
        timeOnly,
        weatherLabel,
        `${tempC}°C · Vento 11km/h`,
        info.isNight,
      );
    }
  }

  private getTimeOfDayInfo(): { label: string; isNight: boolean } {
    const isDay = this.cycleTime < DAY_DURATION;
    let totalMinutes: number;
    if (isDay) {
      // 0..300s -> 06:00 to 18:00 (12h)
      totalMinutes = 6 * 60 + Math.floor((this.cycleTime / DAY_DURATION) * 12 * 60);
    } else {
      // 300..480s -> 18:00 to 06:00 (12h)
      const np = (this.cycleTime - DAY_DURATION) / NIGHT_DURATION;
      totalMinutes = (18 * 60 + Math.floor(np * 12 * 60)) % (24 * 60);
    }
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    const period = !isDay
      ? 'Noite'
      : this.cycleTime < 30
        ? 'Amanhecer'
        : this.cycleTime > 268
          ? 'Pôr do Sol'
          : 'Dia';
    return { label: `${period} · ${hh}:${mm}`, isNight: !isDay };
  }

  private updateGameplay(dt: number): void {
    this.updateDayNightCycle(dt);

    if (this.bankRobCooldown > 0) {
      this.bankRobCooldown = Math.max(0, this.bankRobCooldown - dt);
    }

    // Tick ATM cooldowns and restore emerald screen when ready again
    for (const [atmId, secs] of this.atmCooldowns) {
      const next = secs - dt;
      if (next <= 0) {
        this.atmCooldowns.delete(atmId);
        this.cityBuild?.setAtmReady(atmId, true);
      } else {
        this.atmCooldowns.set(atmId, next);
      }
    }

    // Tick store register robbery cooldowns
    for (const [shopId, secs] of this.shopRobCooldowns) {
      const next = secs - dt;
      if (next <= 0) this.shopRobCooldowns.delete(shopId);
      else this.shopRobCooldowns.set(shopId, next);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    if (this.profileBanner) {
      this.profileBanner.timeLeft -= dt;
      if (this.profileBanner.timeLeft <= 0) this.profileBanner = null;
    }

    if (this.subtitle) {
      this.subtitle.timeLeft -= dt;
      if (this.subtitle.timeLeft <= 0) this.subtitle = null;
    }

    if (this.activeCutscene) {
      const cs = this.activeCutscene;
      cs.shotElapsed += dt;
      cs.totalElapsed += dt;
      const curShot = cs.shots[cs.shotIndex];
      if (!curShot || cs.shotElapsed >= curShot.duration) {
        if (cs.shotIndex + 1 < cs.shots.length) {
          cs.shotIndex += 1;
          cs.shotElapsed = 0;
        } else {
          this.activeCutscene = null;
        }
      }
    }

    if (this.streetChatTarget) {
      this.streetChatTimer -= dt;
      const chatNpc = this.npcs.find((n) => n.id === this.streetChatTarget!.npcId);
      const px0 = this.activeVehicle ? this.activeVehicle.x : this.bobX;
      const pz0 = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
      if (
        this.streetChatTimer <= 0 ||
        !chatNpc ||
        Math.hypot(px0 - chatNpc.x, pz0 - chatNpc.z) > 9.5
      ) {
        if (chatNpc) {
          chatNpc.chatting = false;
          chatNpc.reactionPose = 'neutral';
        }
        this.streetChatTarget = null;
      }
    }

    if (this.waterSprayCooldown > 0) this.waterSprayCooldown -= dt;
    if (this.pistolCooldown > 0) this.pistolCooldown = Math.max(0, this.pistolCooldown - dt);
    if (this.aimHitmarker > 0) this.aimHitmarker = Math.max(0, this.aimHitmarker - dt * 5.2);
    if (this.aimSpread > 0) this.aimSpread = Math.max(0, this.aimSpread - dt * 3.8);
    if (this.aimShotHoldTimer > 0) this.aimShotHoldTimer = Math.max(0, this.aimShotHoldTimer - dt);

    // Fade & remove fast 3D bullet tracer beams
    for (let i = this.bulletTracers.length - 1; i >= 0; i--) {
      const tr = this.bulletTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.mesh);
        tr.mesh.geometry.dispose();
        (tr.mesh.material as THREE.Material).dispose();
        this.bulletTracers.splice(i, 1);
      } else {
        (tr.mesh.material as THREE.MeshBasicMaterial).opacity = (tr.life / tr.maxLife) * 0.92;
      }
    }

    // Live target-lock check under center crosshair dot ("ponto de mira")
    if (this.pistolEquipped && !this.currentInterior && !this.activeVehicle && !this.activeCutscene) {
      const aimProbe = this.getCenterAimHit(this.isAimingNow() ? 72 : 52);
      this.aimOnTarget = aimProbe.kind !== 'none';
      this.aimDistanceM = aimProbe.kind !== 'none' ? Math.round(aimProbe.dist) : null;
    } else {
      this.aimOnTarget = false;
      this.aimDistanceM = null;
    }

    if (this.currentInterior) {
      if (this.interiorBuild?.tvScreenMat) {
        this.interiorBuild.tvScreenMat.color.setHSL((this.elapsed * 0.16) % 1, 0.72, 0.65);
      }
      this.updateBobInsideInterior(dt);
      this.updateCamera(dt);
      cityAudio.updateEngineAndSiren(dt, false, 0, 0);
      return;
    }

    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    const streamR = this.getStreamRadius();
    const cullDist = this.getEntityCullDist();

    // Throttled progressive chunk streaming (~9 Hz) prioritized ahead of the camera
    this.streamTickTimer += dt;
    if (this.streamTickTimer >= 0.11) {
      this.streamTickTimer = 0;
      this.camera.getWorldDirection(this.camForwardTmp);
      this.cityBuild?.updateStreaming(
        px,
        pz,
        streamR,
        1,
        this.camForwardTmp.x,
        this.camForwardTmp.z,
        this.getStreamCooldownMs(),
        !this.settings.viewOnlyCulling,
      );
    }

    // Spin & cull 3D floating mission markers
    for (let i = 0; i < this.missionMarkers.length; i++) {
      const m = this.missionMarkers[i];
      const vis = Math.hypot(m.position.x - px, m.position.z - pz) < cullDist;
      m.visible = vis;
      if (vis) {
        m.rotation.y += dt * 2.2;
        const baseY = getGroundHeight(m.position.x, m.position.z);
        m.position.y = baseY + 2.6 + Math.sin(this.elapsed * 3.4 + i) * 0.2;
      }
    }

    // Clear GPS waypoint once arrived
    if (this.gpsWaypoint) {
      if (Math.hypot(px - this.gpsWaypoint.x, pz - this.gpsWaypoint.z) < 15) {
        this.showToast(`Você chegou em: ${this.gpsWaypoint.label}!`);
        this.gpsWaypoint = null;
        this.gpsBeacon.visible = false;
      }
    }

    // Tick 7-chapter story campaign beacon & arrival
    this.updateStory(dt);

    if (this.wantedStars === 0 && this.karma < 20) {
      this.goodBehaviorTimer += dt;
      if (this.goodBehaviorTimer >= 12) {
        this.goodBehaviorTimer = 0;
        this.changeKarma(2);
      }
    } else {
      this.goodBehaviorTimer = 0;
    }

    if (this.cityBuild) {
      for (const r of this.cityBuild.poiRings) {
        if (Math.hypot(r.position.x - px, r.position.z - pz) < cullDist) {
          r.rotation.z += dt * 0.8;
        }
      }
    }

    if (this.activeCutscene) {
      // Keep Bob framed & calm during mission cutscenes
      this.bobRig.leftLeg.rotation.x *= 0.85;
      this.bobRig.rightLeg.rotation.x *= 0.85;
      this.bobRig.leftArm.rotation.x *= 0.85;
      if (!this.pistolEquipped) this.bobRig.rightArm.rotation.x *= 0.85;
    } else if (this.activeVehicle) {
      this.updatePlayerDriving(dt, this.activeVehicle);
      const vehActionHeld = this.keys.has('Space') || this.gamepadJump;
      if (
        this.activeJob?.type === 'firefighter' &&
        this.activeVehicle.kind === 'firetruck' &&
        vehActionHeld
      ) {
        this.trySprayFireWater();
      } else if (
        vehActionHeld &&
        (this.storyRocketMode || this.storyStage === 1) &&
        this.storyTargetVehicle !== null &&
        this.storyTargetVehicle.role === 'story_enemy'
      ) {
        this.fireVehicleWeapon();
      }
    } else {
      this.updateBobOnFoot(dt);
    }

    if (this.bobDamageCooldown > 0) this.bobDamageCooldown = Math.max(0, this.bobDamageCooldown - dt);
    if (this.lastDangerTimer > 0) this.lastDangerTimer = Math.max(0, this.lastDangerTimer - dt);
    this.bobOutOfCombatTimer += dt;
    if (
      !this.busted &&
      this.bobOutOfCombatTimer >= 5.5 &&
      this.bobHp > 0 &&
      this.bobHp < this.bobMaxHp * 0.7
    ) {
      this.bobHp = Math.min(this.bobMaxHp * 0.7, this.bobHp + dt * 3.0);
    }

    this.updateStoreRobbers(dt);
    this.updateCashTruck(dt);
    this.updateNpcs(dt);
    this.updateTrafficAndPolice(dt);
    // Ambient floating screen particles removed for cleaner visuals & extra FPS
    this.updateParticles(dt);
    this.updateActiveJob(dt);
    this.updateCamera(dt);

    const speedKmh = this.activeVehicle
      ? Math.round(Math.abs(this.activeVehicle.speed) * 3.1)
      : 0;
    cityAudio.updateEngineAndSiren(
      dt,
      !!this.activeVehicle,
      speedKmh,
      this.policeDispatchTimer > 0 ? 0 : this.wantedStars,
      Boolean(this.activeVehicle?.rig.isTwoWheeler),
    );
  }

  private updateStoreRobbers(dt: number): void {
    const activeRobber = this.npcs.find((n) => n.role === 'robber');
    if (activeRobber) {
      this.activeRobberLabel = activeRobber.robberTargetShop ?? 'Loja em Nova York';
      return;
    }
    this.activeRobberLabel = null;
    this.robberSpawnTimer -= dt;
    if (this.robberSpawnTimer > 0) return;

    // Rare occurrences: next robbery in 58s to 90s
    this.robberSpawnTimer = 58 + Math.random() * 32;
    const storePois = CITY_POIS.filter((p) =>
      ['burger', 'market', 'clothes', 'sports_shop', 'gun_shop', 'bank'].includes(p.id),
    );
    if (storePois.length === 0) return;
    const targetShop = storePois[Math.floor(Math.random() * storePois.length)];

    const rx = targetShop.x + (Math.random() > 0.5 ? 5 : -5);
    const rz = targetShop.z + 6;
    const robber = this.spawnCustomNpc({
      name: 'Ladrão de Loja',
      role: 'robber',
      personality: 'tough',
      x: rx,
      z: rz,
      jacketColor: 0x18181b,
      pantsColor: 0x27272a,
      skinColor: 0xd69872,
      hairColor: 0x18181b,
      hasCap: true,
      hasBackpack: true,
    });
    robber.hp = 95;
    robber.maxHp = 95;
    robber.rig.pistolMesh.visible = true;
    robber.aiState = 'hostile';
    robber.robberTargetShop = targetShop.label;
    robber.robberTimer = 80;
    this.activeRobberLabel = targetShop.label;

    // Dispatch 2 armed NYPD cops nearby to intercept & shoot the robber!
    const existingCops = this.npcs.filter((n) => n.role === 'cop').length;
    const toSpawn = Math.max(1, 2 - existingCops);
    for (let c = 0; c < toSpawn; c++) {
      const angle = c * 2.4 + Math.random();
      this.spawnCustomNpc({
        name: 'Policial NYPD',
        role: 'cop',
        personality: 'tough',
        x: rx + Math.cos(angle) * 28,
        z: rz + Math.sin(angle) * 28,
        jacketColor: 0x1e3a8a,
        pantsColor: 0x0f172a,
        skinColor: 0xdfaa84,
        hairColor: 0x18181b,
        hasCap: true,
        isCop: true,
      });
    }

    this.showToast(`Assalto em ${targetShop.label}!`);
  }

  private updateAmbientParticles(dt: number): void {
    if (this.settings.tier === 'low') return;
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    this.ambientTimer += dt;
    const interval = this.settings.tier === 'medium' ? 0.16 : 0.1;
    if (this.ambientTimer < interval) return;
    this.ambientTimer = 0;

    // 0. Rich drifting volumetric sunlit dust motes / urban mist wisps everywhere
    const isNight = this.getTimeOfDayInfo().isNight;
    const moteCount = this.settings.tier === 'high' ? 2 : 1;
    for (let mi = 0; mi < moteCount; mi++) {
      this.spawnParticleBurst(
        px + (Math.random() - 0.5) * 34,
        1.4 + Math.random() * 6.5,
        pz + (Math.random() - 0.5) * 34,
        isNight ? 0x93c5fd : this.lastTwilight > 0.2 ? 0xfdba74 : 0xfef3c7,
        1,
        1.5,
        { gravity: -0.22, size: isNight ? 0.42 : 0.36, lifeMin: 1.5, lifeSpan: 1.2, vyBase: 0.28 },
      );
    }
    if ((isNight || this.lastTwilight > 0.22) && Math.random() < 0.45) {
      // Soft atmospheric street steam / haze wisp rising from avenue grates
      this.spawnParticleBurst(
        px + (Math.random() - 0.5) * 28,
        0.35,
        pz + (Math.random() - 0.5) * 28,
        isNight ? 0x94a3b8 : 0xe2e8f0,
        1,
        0.8,
        { gravity: -0.75, size: 1.15, lifeMin: 1.1, lifeSpan: 0.9, vyBase: 0.65 },
      );
    }

    // 1. Central Park Bethesda Fountain spray if within 130m
    if (Math.hypot(px - 0, pz + 256) < 130) {
      this.spawnParticleBurst(0, 4.9, -256, 0xbae6fd, 3, 2.5, { gravity: 4.5, size: 0.85 });
    }

    // 2. Central Park falling sunlit leaves
    if (px > -90 && px < 210 && pz > -470 && pz < -170) {
      this.spawnParticleBurst(
        px + (Math.random() - 0.5) * 32,
        8 + Math.random() * 5,
        pz + (Math.random() - 0.5) * 32,
        Math.random() > 0.4 ? 0x4ade80 : 0xfacc15,
        2,
        1.5,
        { gravity: 1.1, size: 0.65, lifeMin: 1.2, lifeSpan: 0.9, vyBase: -0.4 },
      );
    }

    // 3. Coney Beach ocean seafoam spray along surf
    if (pz > 460) {
      this.spawnParticleBurst(
        px + (Math.random() - 0.5) * 52,
        0.4,
        631 + Math.random() * 9,
        0xe0f2fe,
        3,
        1.9,
        { gravity: 1.8, size: 0.95, vyBase: 1.0 },
      );
    }

    // 4. NYC Street Steam Vents in Midtown & Wall Street
    if (Math.hypot(px - 42, pz - 42) < 105) {
      this.spawnParticleBurst(42, 0.25, 42, 0xe2e8f0, 2, 1.4, {
        gravity: -1.6,
        size: 1.25,
        lifeMin: 0.85,
        lifeSpan: 0.55,
      });
    }
    if (Math.hypot(px + 42, pz - 34) < 105) {
      this.spawnParticleBurst(-42, 0.25, 34, 0xe2e8f0, 2, 1.4, {
        gravity: -1.6,
        size: 1.25,
        lifeMin: 0.85,
        lifeSpan: 0.55,
      });
    }
    if (Math.hypot(px - 36, pz - 172) < 105) {
      this.spawnParticleBurst(36, 0.25, 172, 0xe2e8f0, 2, 1.4, {
        gravity: -1.6,
        size: 1.25,
        lifeMin: 0.85,
        lifeSpan: 0.55,
      });
    }
  }

  private updateBobInsideInterior(dt: number): void {
    if (!this.interiorBuild) return;
    let moveFwd = 0;
    let moveSide = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveSide -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveSide += 1;

    if (this.keys.has('KeyQ')) this.camYaw += dt * 1.8;
    if (this.keys.has('KeyC')) this.camYaw -= dt * 1.8;

    if (Math.abs(this.gamepadMoveY) > 0.01) {
      moveFwd = Math.max(-1, Math.min(1, moveFwd + this.gamepadMoveY));
    }
    if (Math.abs(this.gamepadMoveX) > 0.01) {
      moveSide = Math.max(-1, Math.min(1, moveSide + this.gamepadMoveX));
    }

    const moveMag = Math.min(1, Math.hypot(moveFwd, moveSide));
    const moving = moveMag > 0.08;
    if (moving) {
      const sprinting =
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.gamepadSprint;
      const speed = (sprinting ? 7.6 : 5.8) * (moveMag > 0.85 ? 1 : moveMag);
      const camForwardX = -Math.sin(this.camYaw);
      const camForwardZ = -Math.cos(this.camYaw);
      const camRightX = Math.cos(this.camYaw);
      const camRightZ = -Math.sin(this.camYaw);

      let dx = camForwardX * moveFwd + camRightX * moveSide;
      let dz = camForwardZ * moveFwd + camRightZ * moveSide;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      dx /= len;
      dz /= len;

      const minZ =
        this.currentInterior?.startsWith('house_') || this.currentInterior === 'prison'
          ? -this.interiorBuild.halfD + 1.4
          : -3.2;
      const maxZ =
        this.currentInterior === 'prison' ? 6.5 : this.interiorBuild.halfD - 1.2;

      this.bobX = THREE.MathUtils.clamp(
        this.bobX + dx * speed * dt,
        -this.interiorBuild.halfW + 1.2,
        this.interiorBuild.halfW - 1.2,
      );
      this.bobZ = THREE.MathUtils.clamp(this.bobZ + dz * speed * dt, minZ, maxZ);

      const targetYaw = Math.atan2(dx, dz);
      this.bobYaw = this.lerpAngle(this.bobYaw, targetYaw, 1 - Math.exp(-14 * dt));
      this.bobWalkPhase += dt * 9;
      const swing = Math.sin(this.bobWalkPhase) * 0.6;
      this.bobRig.leftLeg.rotation.x = swing;
      this.bobRig.rightLeg.rotation.x = -swing;
      this.bobRig.leftArm.rotation.x = -swing * 0.7;
      this.bobRig.rightArm.rotation.x = swing * 0.7;
    } else {
      this.bobRig.leftLeg.rotation.x *= 0.82;
      this.bobRig.rightLeg.rotation.x *= 0.82;
      this.bobRig.leftArm.rotation.x *= 0.82;
      this.bobRig.rightArm.rotation.x *= 0.82;
    }

    this.bobRig.root.position.set(this.bobX, 0, this.bobZ);
    this.bobRig.root.rotation.y = this.bobYaw;
  }

  private getControllerConfig() {
    return this.settings.controller
      ? normalizeControllerConfig(this.settings.controller)
      : DEFAULT_CONTROLLER_CONFIG;
  }

  private pollGamepad(): void {
    const cfg = this.getControllerConfig();
    if (cfg.mode === 'keyboard') {
      this.gamepadActive = false;
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadLookX = 0;
      this.gamepadLookY = 0;
      this.gamepadGas = 0;
      this.gamepadBrake = 0;
      this.gamepadSprint = false;
      this.gamepadHandbrake = false;
      this.gamepadJump = false;
      this.gamepadAiming = false;
      this.gamepadFireHeld = false;
      this.gamepadComboPrev = false;
      this.gamepadPrevButtons = [];
      return;
    }

    const sample = sampleGamepad(cfg, this.gamepadPrevButtons);
    this.gamepadPrevButtons = sample.nextPrevButtons;

    if (!sample.connected) {
      this.gamepadActive = false;
      this.gamepadConnectedNotified = false;
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadLookX = 0;
      this.gamepadLookY = 0;
      this.gamepadGas = 0;
      this.gamepadBrake = 0;
      this.gamepadSprint = false;
      this.gamepadHandbrake = false;
      this.gamepadJump = false;
      this.gamepadAiming = false;
      this.gamepadFireHeld = false;
      return;
    }

    this.gamepadActive = true;
    if (!this.gamepadConnectedNotified) {
      this.gamepadConnectedNotified = true;
      const info = detectGamepadInfo();
      this.showToast(
        info.isPs4
          ? 'Controle PS4 conectado! Padrão GTA V ativo (Options pausa · Touchpad mapa).'
          : `Controle conectado (${info.name})! Padrão GTA V ativo.`,
      );
      triggerGamepadRumble(110, 0.2, 0.45, cfg.vibration, cfg.vibrationStrength ?? 0.8);
    }

    if (sample.pressed.pause) {
      cityAudio.unlock();
      if (this.activeCutscene) {
        this.skipCutscene();
        triggerGamepadRumble(60, 0.12, 0.25, cfg.vibration, cfg.vibrationStrength ?? 0.8);
      } else {
        this.callbacks.onTogglePause?.();
      }
      return;
    }

    if (this.busted) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadLookX = 0;
      this.gamepadLookY = 0;
      this.gamepadGas = 0;
      this.gamepadBrake = 0;
      this.gamepadSprint = false;
      this.gamepadHandbrake = false;
      this.gamepadJump = false;
      this.gamepadAiming = false;
      this.gamepadFireHeld = false;
      return;
    }

    if (sample.pressed.map || sample.mapFallbackPressed) {
      cityAudio.unlock();
      this.callbacks.onToggleExpandedMap?.();
      return;
    }

    if (this.activeCutscene) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadLookX = 0;
      this.gamepadLookY = 0;
      this.gamepadGas = 0;
      this.gamepadBrake = 0;
      this.gamepadSprint = false;
      this.gamepadHandbrake = false;
      this.gamepadJump = false;
      this.gamepadAiming = false;
      this.gamepadFireHeld = false;
      this.gamepadComboPrev = false;
      if (
        sample.pressed.sprint ||
        sample.pressed.jump ||
        sample.pressed.melee ||
        sample.pressed.interact ||
        sample.pressed.talk
      ) {
        cityAudio.unlock();
        this.skipCutscene();
        triggerGamepadRumble(60, 0.12, 0.25, cfg.vibration, cfg.vibrationStrength ?? 0.8);
      }
      return;
    }

    if (this.paused) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadLookX = 0;
      this.gamepadLookY = 0;
      this.gamepadGas = 0;
      this.gamepadBrake = 0;
      this.gamepadSprint = false;
      this.gamepadHandbrake = false;
      this.gamepadJump = false;
      this.gamepadAiming = false;
      this.gamepadFireHeld = false;
      this.gamepadComboPrev = false;
      return;
    }

    this.gamepadMoveX = sample.moveX;
    this.gamepadMoveY = sample.moveY;
    this.gamepadLookX = sample.lookX;
    this.gamepadLookY = sample.lookY;
    this.gamepadGas = sample.value.accelerate;
    this.gamepadBrake = sample.value.brake;
    this.gamepadSprint = sample.held.sprint;
    this.gamepadHandbrake = sample.held.handbrake;
    this.gamepadJump = sample.held.jump;
    this.gamepadAiming = sample.held.aim;
    this.gamepadFireHeld = sample.held.fire;

    const anyPressed = Object.values(sample.pressed).some(Boolean);
    if (anyPressed) cityAudio.unlock();

    if (sample.pressed.interact) {
      this.handleContextAction();
    }

    if (sample.pressed.weaponToggle) {
      if (!this.activeVehicle) {
        this.togglePistol();
      } else {
        cityAudio.playHorn();
      }
    }

    if (sample.pressed.melee) {
      if (!this.activeVehicle) {
        this.performBobPunch();
      } else {
        this.camPitch = this.camPitch < -0.15 ? 0.22 : -0.52;
        this.manualCamHoldTimer = 3.5;
      }
    }

    if (sample.pressed.talk && !this.activeVehicle) {
      this.tryTalkToNearestNpc();
    }

    if (sample.pressed.surrender && this.wantedStars > 0) {
      this.surrenderToPolice();
    }

    if (sample.pressed.garageOrRob) {
      if (
        this.currentInterior &&
        (this.currentInterior === 'market' ||
          this.currentInterior === 'burger' ||
          this.currentInterior === 'clothes' ||
          this.currentInterior === 'sports_shop') &&
        this.interiorBuild &&
        Math.hypot(
          this.bobX - this.interiorBuild.counterPos.x,
          this.bobZ - this.interiorBuild.counterPos.z,
        ) < 5.2
      ) {
        this.robCurrentShopCounter();
      } else {
        this.trySaveCurrentCarToGarage();
      }
    }

    if (sample.pressed.horn && this.activeVehicle) {
      cityAudio.playHorn();
    }

    if (sample.pressed.cameraToggle) {
      this.camPitch = this.camPitch < -0.15 ? 0.22 : -0.52;
      this.manualCamHoldTimer = 3.5;
    }

    if (sample.pressed.lookBehind) {
      const targetYaw = this.activeVehicle
        ? this.activeVehicle.yaw + Math.PI
        : this.bobYaw + Math.PI;
      this.camYaw = targetYaw;
      this.camPitch = this.activeVehicle ? 0.26 : 0.22;
      this.manualCamHoldTimer = 1.6;
    }

    const comboDown = this.gamepadAiming && this.gamepadFireHeld;
    const comboPressed = comboDown && !this.gamepadComboPrev;
    this.gamepadComboPrev = comboDown;

    if (!this.activeVehicle) {
      if (this.pistolEquipped && !this.currentInterior) {
        if (this.gamepadFireHeld) {
          this.firePistol();
        }
      } else if (comboPressed) {
        // L2 + R2 combo throws a punch when unarmed (or indoors) on foot
        this.performBobPunch();
      }
    }
  }

  private updateBobOnFoot(dt: number): void {
    if (this.bobBailTimer > 0 && !this.currentInterior) {
      this.bobBailTimer = Math.max(0, this.bobBailTimer - dt);
      const nx = this.bobX + this.bobBailVx * dt;
      const nz = this.bobZ + this.bobBailVz * dt;
      const resolved = this.resolveCollisions(nx, nz, 0.7);
      if (resolved.hit) {
        this.bobBailVx *= -0.25;
        this.bobBailVz *= -0.25;
        cityAudio.playHitNpc();
      }
      this.bobX = resolved.x;
      this.bobZ = resolved.z;

      const drag = Math.exp(-3.1 * dt);
      this.bobBailVx *= drag;
      this.bobBailVz *= drag;

      if (this.bobAirY > 0 || this.bobVelY > 0) {
        this.bobVelY -= 21.0 * dt;
        this.bobAirY = Math.max(0, this.bobAirY + this.bobVelY * dt);
        if (this.bobAirY <= 0) {
          this.bobVelY = 0;
          this.spawnParticleBurst(this.bobX, 0.25, this.bobZ, 0xd6d3d1, 5);
        }
      }

      const progress = 1 - this.bobBailTimer / Math.max(0.01, this.bobBailDuration);
      const rollAngle = Math.sin(progress * Math.PI) * Math.PI * 2.0 * (this.bobBailDuration > 0.75 ? 1.5 : 1.0);
      if (Math.hypot(this.bobBailVx, this.bobBailVz) > 0.6) {
        this.bobYaw = Math.atan2(this.bobBailVx, this.bobBailVz);
      }

      this.bobBailDustTimer -= dt;
      if (this.bobBailDustTimer <= 0 && this.bobAirY <= 0.12 && Math.hypot(this.bobBailVx, this.bobBailVz) > 2.2) {
        this.bobBailDustTimer = 0.09;
        this.spawnParticleBurst(this.bobX, 0.18, this.bobZ, 0xcbd5e1, 2);
      }

      // Tuck limbs into a realistic shoulder tumble while rolling across the road
      this.bobRig.leftArm.rotation.x = -1.2;
      this.bobRig.rightArm.rotation.x = -1.1;
      this.bobRig.leftLeg.rotation.x = 0.9;
      this.bobRig.rightLeg.rotation.x = 0.75;
      this.bobRig.root.position.set(
        this.bobX,
        getGroundHeight(this.bobX, this.bobZ) + this.bobAirY + (progress < 0.85 ? 0.32 : 0),
        this.bobZ,
      );
      this.bobRig.root.rotation.set(rollAngle, this.bobYaw, Math.sin(progress * Math.PI) * 0.45);

      if (this.bobBailTimer <= 0) {
        this.bobBailVx = 0;
        this.bobBailVz = 0;
        this.bobRig.root.rotation.set(0, this.bobYaw, 0);
        this.bobRig.leftArm.rotation.x = 0;
        this.bobRig.rightArm.rotation.x = 0;
        this.bobRig.leftLeg.rotation.x = 0;
        this.bobRig.rightLeg.rotation.x = 0;
      }
      this.checkBoroughArrivalBanner(this.bobX, this.bobZ);
      return;
    }

    let moveFwd = 0;
    let moveSide = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveSide -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveSide += 1;

    if (Math.abs(this.gamepadMoveY) > 0.01) moveFwd = Math.max(-1, Math.min(1, moveFwd + this.gamepadMoveY));
    if (Math.abs(this.gamepadMoveX) > 0.01) moveSide = Math.max(-1, Math.min(1, moveSide + this.gamepadMoveX));

    if (this.keys.has('KeyQ')) this.camYaw += dt * 1.8;
    if (this.keys.has('KeyC')) this.camYaw -= dt * 1.8;

    const moveMag = Math.min(1, Math.hypot(moveFwd, moveSide));
    const moving = moveMag > 0.08;
    if (moving) {
      const sprinting =
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.gamepadSprint;
      const sprintSpeed = this.hasSprintBoots ? 14.5 : 11.5;
      const speed = (sprinting ? sprintSpeed : 6.8) * (moveMag > 0.85 ? 1 : moveMag);

      const camForwardX = -Math.sin(this.camYaw);
      const camForwardZ = -Math.cos(this.camYaw);
      const camRightX = Math.cos(this.camYaw);
      const camRightZ = -Math.sin(this.camYaw);

      let dx = camForwardX * moveFwd + camRightX * moveSide;
      let dz = camForwardZ * moveFwd + camRightZ * moveSide;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      dx /= len;
      dz /= len;

      this.bobX += dx * speed * dt;
      this.bobZ += dz * speed * dt;
      const resolved = this.resolveCollisions(this.bobX, this.bobZ, 0.7);
      this.bobX = resolved.x;
      this.bobZ = resolved.z;

      const targetYaw = Math.atan2(dx, dz);
      this.bobYaw = this.lerpAngle(this.bobYaw, targetYaw, 1 - Math.exp(-14 * dt));

      this.bobWalkPhase += dt * (sprinting ? 15 : 10);
      const swing = Math.sin(this.bobWalkPhase) * 0.65;
      this.bobRig.leftLeg.rotation.x = swing;
      this.bobRig.rightLeg.rotation.x = -swing;
      this.bobRig.leftArm.rotation.x = -swing * 0.75;
      if (this.bobPunchTimer <= 0) {
        this.bobRig.rightArm.rotation.x = swing * 0.75;
      }
    } else {
      this.bobRig.leftLeg.rotation.x *= 0.82;
      this.bobRig.rightLeg.rotation.x *= 0.82;
      this.bobRig.leftArm.rotation.x *= 0.82;
      if (this.bobPunchTimer <= 0) {
        this.bobRig.rightArm.rotation.x *= 0.82;
      }
    }

    if (this.isAimingNow() || (this.pistolEquipped && this.aimShotHoldTimer > 0)) {
      const aimDirYaw = this.camYaw + Math.PI;
      this.bobYaw = this.lerpAngle(this.bobYaw, aimDirYaw, 1 - Math.exp(-18 * dt));
      if (this.bobPunchTimer <= 0) {
        this.bobRig.rightArm.rotation.x = -1.48;
      }
    }

    if (this.bobPunchTimer > 0) {
      this.bobPunchTimer = Math.max(0, this.bobPunchTimer - dt);
      const p = Math.sin((this.bobPunchTimer / 0.28) * Math.PI);
      this.bobRig.rightArm.rotation.x = this.pistolEquipped ? -1.48 - p * 0.28 : -p * 1.65;
    }

    if ((this.keys.has('Space') || this.gamepadJump) && this.bobAirY <= 0.01 && !this.currentInterior) {
      this.bobVelY = 7.4;
    }
    if (this.bobAirY > 0 || this.bobVelY > 0) {
      this.bobVelY -= 20.5 * dt;
      this.bobAirY = Math.max(0, this.bobAirY + this.bobVelY * dt);
      if (this.bobAirY <= 0) {
        this.bobVelY = 0;
      }
    }

    const walkBob =
      moving && this.bobAirY <= 0.01 ? Math.abs(Math.sin(this.bobWalkPhase)) * 0.08 : 0;

    this.bobRig.root.position.set(
      this.bobX,
      (this.currentInterior ? 0 : getGroundHeight(this.bobX, this.bobZ)) +
        this.bobAirY +
        walkBob,
      this.bobZ,
    );
    this.bobRig.root.rotation.y = this.bobYaw;

    // Crossing any bridge now takes you straight into the new borough (no teleport home!)
    if (!this.currentInterior) {
      this.checkBoroughArrivalBanner(this.bobX, this.bobZ);
    }
  }

  private checkBoroughArrivalBanner(x: number, z: number): void {
    const b = getOuterBoroughId(x, z);
    if (b === this.lastBoroughBanner) return;
    // Ignore flicker while mid-span on a bridge
    if (getBridgeAt(x, z)) return;
    this.lastBoroughBanner = b;
    const msg: Record<string, string> = {
      manhattan: 'Manhattan · Centro, Central Park & Wall St',
      brooklyn: 'Bem-vindo ao Brooklyn! · DUMBO, Brownstones & Quadra',
      queens: 'Bem-vindo ao Queens! · Aeroporto LaGuardia & Unisphere',
      bronx: 'Bem-vindo ao Bronx! · Estádio de Beisebol & Grand Concourse',
      staten_island: 'Staten Island · Ilha tranquila & Farol da Costa',
    };
    this.showToast(msg[b] ?? 'Nova York');
    cityAudio.playCleanTask();
  }

  private applyDamageToBob(dmg: number, source: 'cop' | 'citizen'): void {
    // Brief hit-grace window prevents stacked same-frame hits from melting Bob instantly
    if (this.bobDamageCooldown > 0) return;
    this.bobDamageCooldown = source === 'cop' ? 0.55 : 0.65;
    this.bobOutOfCombatTimer = 0;

    let rem = Math.max(1, Math.round(dmg));
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, rem);
      this.armor -= absorbed;
      rem -= absorbed;
    }
    this.bobHp = Math.max(0, this.bobHp - rem);
    cityAudio.playHitNpc();
    if (this.bobHp <= 0) {
      this.triggerBusted(source === 'cop' ? 'arrested' : 'knocked_out');
    }
  }

  private updateNpcs(dt: number): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    const cullDist = this.getEntityCullDist();
    const activeRobberIdx = this.npcs.findIndex((n) => n.role === 'robber');
    const activeRobber = activeRobberIdx >= 0 ? this.npcs[activeRobberIdx] : null;

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (npc.hitCooldown > 0) npc.hitCooldown -= dt;
      if (npc.attackCooldown > 0) npc.attackCooldown -= dt;

      const dx = px - npc.x;
      const dz = pz - npc.z;
      const distToPlayer = Math.hypot(dx, dz);

      const shouldShow =
        this.currentInterior === null &&
        (distToPlayer < cullDist || npc.role === 'robber' || npc.role === 'cop' || npc.role === 'mission_enemy' || npc.role === 'mission_ally');
      npc.rig.root.visible = shouldShow;

      if (npc.role === 'mission_ally') {
        if (!this.currentInterior && this.isPointBlocked(npc.x, npc.z, 0.55)) {
          const safe = this.findClearSpawnPoint(npc.x, npc.z, 0.9, false);
          npc.x = safe.x;
          npc.z = safe.z;
          npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
        }
        continue;
      }

      if (npc.role === 'mission_enemy') {
        // Safety eject if an enemy ever ends up stuck inside a building collider
        if (!this.currentInterior && this.isPointBlocked(npc.x, npc.z, 0.55)) {
          const safe = this.findClearSpawnPoint(npc.x, npc.z, 0.9, false);
          npc.x = safe.x;
          npc.z = safe.z;
        }
        if (this.activeVehicle && distToPlayer < 2.6 && Math.abs(this.activeVehicle.speed) > 9) {
          this.damageNpc(i, 999, Math.sin(this.activeVehicle.yaw), Math.cos(this.activeVehicle.yaw));
          continue;
        }
        npc.yaw = Math.atan2(dx, dz);
        const moveSpd = distToPlayer > 14 ? (npc.isBoss ? 4.2 : 4.5) : distToPlayer > 7 ? 2.2 : 0.4;
        if (!this.activeCutscene && distToPlayer > 7) {
          const nx = npc.x + Math.sin(npc.yaw) * moveSpd * dt;
          const nz = npc.z + Math.cos(npc.yaw) * moveSpd * dt;
          const er = this.resolveCollisions(nx, nz, 0.55);
          npc.x = er.x;
          npc.z = er.z;
          npc.walkPhase += dt * moveSpd * 2.2;
          const sw = Math.sin(npc.walkPhase) * 0.5;
          npc.rig.leftLeg.rotation.x = sw;
          npc.rig.rightLeg.rotation.x = -sw;
          npc.rig.leftArm.rotation.x = -sw * 0.5;
        }
        if (!this.activeCutscene && distToPlayer < 28 && npc.attackCooldown <= 0) {
          npc.attackCooldown = npc.isBoss ? 1.75 : 2.15 + Math.random() * 0.45;
          npc.rig.rightArm.rotation.x = -1.48;
          cityAudio.playGunshot();
          this.spawnParticleBurst(npc.x + Math.sin(npc.yaw) * 1.1, 1.4, npc.z + Math.cos(npc.yaw) * 1.1, 0xfef08a, 3, 2.2);
          // Realistic enemy accuracy so gunfights feel thrilling instead of aimbot melt!
          const hitChance = this.gamepadSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 0.45 : 0.58;
          if (Math.random() < hitChance) {
            if (!this.activeVehicle) {
              this.applyDamageToBob(npc.storyDamage ?? 5, 'citizen');
              if (this.busted) return;
            } else if (this.activeVehicle.hp > 0) {
              this.activeVehicle.hp = Math.max(0, this.activeVehicle.hp - Math.min(3, npc.storyDamage ?? 3));
            }
          }
        }
        npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        continue;
      }

      if (npc.role === 'mission') {
        if (shouldShow && distToPlayer < 12) {
          npc.yaw = Math.atan2(dx, dz);
          npc.rig.root.rotation.y = npc.yaw;
          npc.rig.headGroup.rotation.x = Math.sin(this.elapsed * 2.1 + (npc.idlePhase ?? 0)) * 0.06;
          npc.rig.headGroup.rotation.y = Math.sin(this.elapsed * 1.3 + (npc.idlePhase ?? 0)) * 0.1;
        } else {
          npc.rig.headGroup.rotation.set(0, 0, 0);
        }
        continue;
      }

      if (!shouldShow && npc.role === 'citizen') continue;

      if (this.activeVehicle && distToPlayer < 2.2 && Math.abs(this.activeVehicle.speed) > 9) {
        this.damageNpc(i, 999, Math.sin(this.activeVehicle.yaw), Math.cos(this.activeVehicle.yaw));
        continue;
      }

      if (npc.role === 'robber') {
        npc.robberTimer = (npc.robberTimer ?? 60) - dt;
        if (npc.robberTimer <= 0 && distToPlayer > 60) {
          this.scene.remove(npc.rig.root);
          this.npcs.splice(i, 1);
          this.activeRobberLabel = null;
          continue;
        }
        let nearestCop: WorldNpc | null = null;
        let nearestCopD = 60;
        for (const other of this.npcs) {
          if (other.role === 'cop') {
            const cd = Math.hypot(other.x - npc.x, other.z - npc.z);
            if (cd < nearestCopD) {
              nearestCopD = cd;
              nearestCop = other;
            }
          }
        }
        const engagePlayer =
          !this.activeVehicle &&
          distToPlayer < 26 &&
          (this.pistolEquipped || this.activeJob?.type === 'police_duty' || !nearestCop);
        const tgtX = nearestCop && nearestCopD <= distToPlayer ? nearestCop.x : engagePlayer ? px : npc.x + Math.sin(npc.yaw) * 6;
        const tgtZ = nearestCop && nearestCopD <= distToPlayer ? nearestCop.z : engagePlayer ? pz : npc.z + Math.cos(npc.yaw) * 6;
        const rdx = tgtX - npc.x;
        const rdz = tgtZ - npc.z;
        const rdist = Math.hypot(rdx, rdz);
        const moveSpd = rdist > 10 ? 5.2 : 2.6;
        npc.yaw = Math.atan2(rdx, rdz);
        if ((nearestCop || engagePlayer) && rdist < 24 && npc.attackCooldown <= 0) {
          npc.attackCooldown = 2.1;
          npc.rig.rightArm.rotation.x = -1.45;
          cityAudio.playGunshot();
          this.spawnParticleBurst(
            npc.x + Math.sin(npc.yaw) * 1.1,
            1.35,
            npc.z + Math.cos(npc.yaw) * 1.1,
            0xf97316,
            3,
            2,
          );
          if (nearestCop && nearestCopD <= distToPlayer) {
            nearestCop.hp -= 10;
          } else if (!this.activeVehicle && distToPlayer < 24 && Math.random() < 0.55) {
            this.applyDamageToBob(5, 'citizen');
            if (this.busted) return;
          }
        }
        const nx = npc.x + Math.sin(npc.yaw + (rdist < 10 ? 0.8 : 0)) * moveSpd * dt;
        const nz = npc.z + Math.cos(npc.yaw + (rdist < 10 ? 0.8 : 0)) * moveSpd * dt;
        const rres = this.resolveCollisions(nx, nz, 0.55);
        npc.x = rres.x;
        npc.z = rres.z;
        npc.walkPhase += dt * moveSpd * 2.1;
        const swing = Math.sin(npc.walkPhase) * 0.5;
        npc.rig.leftLeg.rotation.x = swing;
        npc.rig.rightLeg.rotation.x = -swing;
        npc.rig.leftArm.rotation.x = -swing * 0.6;
        npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        continue;
      }

      if (npc.role === 'cop') {
        if (activeRobber && Math.hypot(activeRobber.x - npc.x, activeRobber.z - npc.z) < 95) {
          const rdx = activeRobber.x - npc.x;
          const rdz = activeRobber.z - npc.z;
          const rdist = Math.hypot(rdx, rdz);
          npc.yaw = Math.atan2(rdx, rdz);
          const chaseSpd = rdist > 11 ? 6.8 : 2.2;
          const nx = npc.x + Math.sin(npc.yaw) * chaseSpd * dt;
          const nz = npc.z + Math.cos(npc.yaw) * chaseSpd * dt;
          const res = this.resolveCollisions(nx, nz, 0.55);
          npc.x = res.x;
          npc.z = res.z;
          npc.walkPhase += dt * chaseSpd * 2.2;
          const swing = Math.sin(npc.walkPhase) * 0.55;
          npc.rig.leftLeg.rotation.x = swing;
          npc.rig.rightLeg.rotation.x = -swing;
          npc.rig.leftArm.rotation.x = -swing * 0.6;
          if (rdist < 26 && npc.attackCooldown <= 0) {
            npc.attackCooldown = 0.95;
            npc.rig.rightArm.rotation.x = -1.5;
            cityAudio.playGunshot();
            this.spawnParticleBurst(
              npc.x + Math.sin(npc.yaw) * 1.1,
              1.35,
              npc.z + Math.cos(npc.yaw) * 1.1,
              0xfef08a,
              3,
              2.2,
            );
            this.damageNpc(activeRobberIdx, 26, Math.sin(npc.yaw), Math.cos(npc.yaw), false);
          }
          npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
          npc.rig.root.rotation.y = npc.yaw;
          continue;
        }
        if (this.wantedStars === 0 || distToPlayer > 95) {
          if (distToPlayer > 70) {
            this.scene.remove(npc.rig.root);
            this.npcs.splice(i, 1);
            continue;
          }
          npc.aiState = 'wander';
        } else {
          npc.aiState = 'hostile';
        }
      } else if (npc.aiState !== 'wander') {
        npc.aiTimer -= dt;
        if (npc.aiTimer <= 0) npc.aiState = 'wander';
      } else if (!npc.chatting && this.karma <= -25 && distToPlayer < 12 && !this.activeVehicle) {
        npc.idleBehavior = 'none';
        npc.rig.phoneMesh.visible = false;
        npc.aiState = 'flee';
        npc.aiTimer = 3.5;
      }

      // 1) Citizen stopped to chat with Bob — face him & react to criminal profile!
      if (npc.role === 'citizen' && npc.chatting && npc.aiState === 'wander') {
        npc.yaw = Math.atan2(dx, dz);
        npc.rig.root.rotation.y = npc.yaw;
        npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
        npc.rig.phoneMesh.visible = false;
        npc.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.leftLeg.rotation.x, 0, 0.2);
        npc.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.rightLeg.rotation.x, 0, 0.2);
        const phase = this.elapsed + (npc.idlePhase ?? 0);
        if (npc.reactionPose === 'wave') {
          npc.rig.rightArm.rotation.x = -2.35;
          npc.rig.rightArm.rotation.z = -0.35 + Math.sin(phase * 7.5) * 0.28;
          npc.rig.leftArm.rotation.x = THREE.MathUtils.lerp(npc.rig.leftArm.rotation.x, 0, 0.2);
          npc.rig.headGroup.rotation.set(Math.sin(phase * 2.5) * 0.06, Math.sin(phase * 1.8) * 0.12, 0);
        } else if (npc.reactionPose === 'scared') {
          npc.rig.leftArm.rotation.x = -1.55 + Math.sin(phase * 9) * 0.08;
          npc.rig.rightArm.rotation.x = -1.55 - Math.sin(phase * 9) * 0.08;
          npc.rig.rightArm.rotation.z = -0.18;
          npc.rig.headGroup.rotation.set(-0.12, Math.sin(phase * 6.5) * 0.24, 0);
        } else {
          npc.rig.leftArm.rotation.x = -0.28 + Math.sin(phase * 2.8) * 0.16;
          npc.rig.rightArm.rotation.x = -0.42 + Math.cos(phase * 3.1) * 0.22;
          npc.rig.rightArm.rotation.z = -0.06;
          npc.rig.headGroup.rotation.set(Math.sin(phase * 3.2) * 0.08, Math.sin(phase * 1.6) * 0.12, 0);
        }
        continue;
      }

      // 2) Occasional natural idle transitions for wandering citizens (check phone or look both ways!)
      if (npc.role === 'citizen' && npc.aiState === 'wander' && npc.personality !== 'athlete') {
        npc.idleTimer = (npc.idleTimer ?? 12) - dt;
        if (npc.idleTimer <= 0) {
          if (npc.idleBehavior && npc.idleBehavior !== 'none') {
            npc.idleBehavior = 'none';
            npc.idleTimer = 11 + Math.random() * 14;
            npc.rig.phoneMesh.visible = false;
            npc.rig.headGroup.rotation.set(0, 0, 0);
            npc.rig.rightArm.rotation.z = 0;
          } else {
            const pick = Math.random();
            if (pick < 0.42) {
              npc.idleBehavior = 'phone';
              npc.idleTimer = 8 + Math.random() * 11;
            } else if (pick < 0.78) {
              npc.idleBehavior = 'look_street';
              npc.idleTimer = 7 + Math.random() * 9;
              if (npc.idleFaceYaw !== undefined) npc.yaw = npc.idleFaceYaw;
            } else {
              npc.idleTimer = 9 + Math.random() * 10;
            }
          }
        }

        if (npc.idleBehavior === 'phone') {
          const phase = this.elapsed + (npc.idlePhase ?? 0);
          npc.rig.phoneMesh.visible = true;
          npc.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.leftLeg.rotation.x, 0, 0.2);
          npc.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.rightLeg.rotation.x, 0, 0.2);
          npc.rig.leftArm.rotation.x = THREE.MathUtils.lerp(npc.rig.leftArm.rotation.x, -0.32, 0.15);
          npc.rig.rightArm.rotation.x = -1.16 + Math.sin(phase * 1.9) * 0.04;
          npc.rig.rightArm.rotation.z = -0.22;
          npc.rig.headGroup.rotation.set(
            0.48 + Math.sin(phase * 1.4) * 0.045,
            Math.sin(phase * 0.65) * 0.09,
            0,
          );
          npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
          npc.rig.root.rotation.y = npc.yaw;
          continue;
        }

        if (npc.idleBehavior === 'look_street') {
          const phase = this.elapsed + (npc.idlePhase ?? 0);
          npc.rig.phoneMesh.visible = false;
          if (npc.idleFaceYaw !== undefined) {
            npc.yaw = npc.idleFaceYaw;
          }
          npc.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.leftLeg.rotation.x, 0, 0.2);
          npc.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(npc.rig.rightLeg.rotation.x, 0, 0.2);
          npc.rig.leftArm.rotation.x = THREE.MathUtils.lerp(npc.rig.leftArm.rotation.x, 0.05 * Math.sin(phase), 0.12);
          npc.rig.rightArm.rotation.x = THREE.MathUtils.lerp(npc.rig.rightArm.rotation.x, -0.05 * Math.sin(phase), 0.12);
          npc.rig.rightArm.rotation.z = THREE.MathUtils.lerp(npc.rig.rightArm.rotation.z, 0, 0.2);
          // Smooth head sweep left & right checking both lanes of traffic
          npc.rig.headGroup.rotation.set(0.04, Math.sin(phase * 1.15) * 0.88, 0);
          npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
          npc.rig.root.rotation.y = npc.yaw;
          continue;
        }
      }

      // Reset idle props/rotations when actively walking, fleeing or fighting
      if (npc.rig.phoneMesh.visible) npc.rig.phoneMesh.visible = false;
      npc.rig.rightArm.rotation.z = THREE.MathUtils.lerp(npc.rig.rightArm.rotation.z, 0, 0.2);
      npc.rig.headGroup.rotation.x = THREE.MathUtils.lerp(npc.rig.headGroup.rotation.x, 0, 0.15);
      npc.rig.headGroup.rotation.y = THREE.MathUtils.lerp(npc.rig.headGroup.rotation.y, 0, 0.15);

      let moveSpeed =
        npc.personality === 'athlete'
          ? 4.8
          : npc.personality === 'hurried'
            ? 3.7
            : npc.personality === 'beachgoer'
              ? 1.9
              : 2.5;

      if (npc.aiState === 'flee') {
        moveSpeed = 6.2;
        npc.yaw = Math.atan2(-dx, -dz);
      } else if (npc.aiState === 'hostile') {
        moveSpeed = npc.role === 'cop' ? 6.2 : 5.4;
        npc.yaw = Math.atan2(dx, dz);

        if (
          npc.role === 'cop' &&
          this.wantedStars >= 2 &&
          !this.activeVehicle &&
          distToPlayer >= 2.2 &&
          distToPlayer < 22 &&
          npc.attackCooldown <= 0
        ) {
          npc.attackCooldown = 1.95;
          npc.rig.rightArm.rotation.x = -1.5;
          cityAudio.playGunshot();
          this.spawnParticleBurst(
            npc.x + Math.sin(npc.yaw) * 1.1,
            1.35,
            npc.z + Math.cos(npc.yaw) * 1.1,
            0xfef08a,
            3,
            2,
          );
          if (Math.random() < 0.52) {
            this.applyDamageToBob(5, 'cop');
            if (this.busted) return;
          }
        } else if (!this.activeVehicle && distToPlayer < 1.85 && npc.attackCooldown <= 0) {
          npc.attackCooldown = 1.45;
          npc.rig.rightArm.rotation.x = -1.4;
          const dmg = npc.role === 'cop' ? 6 : 4;
          this.applyDamageToBob(dmg, npc.role === 'cop' ? 'cop' : 'citizen');
          if (this.busted) return;
        }
      } else if (npc.walkZone === 'sidewalk' && npc.walkAxis && npc.walkLane !== undefined) {
        const dir = npc.walkDir ?? 1;
        npc.aiTimer -= dt;
        const alongCoord = npc.walkAxis === 'x' ? npc.x : npc.z;
        const nearestCornerRoad = ROAD_COORDS.reduce((best, r) =>
          Math.abs(r - alongCoord) < Math.abs(best - alongCoord) ? r : best,
        );
        const cornerTarget = nearestCornerRoad - dir * 16.8;
        if (Math.abs(alongCoord - cornerTarget) < 1.2 && npc.aiTimer <= 0) {
          // Turn 90 deg at block corner to stay strictly on raised sidewalks!
          npc.aiTimer = 3.2;
          const prevLane = npc.walkLane;
          npc.walkAxis = npc.walkAxis === 'x' ? 'z' : 'x';
          npc.walkLane = cornerTarget;
          const blockCenterOffset = prevLane - nearestCornerRoad;
          npc.walkDir =
            Math.random() > 0.35
              ? blockCenterOffset > 0
                ? -1
                : 1
              : Math.random() > 0.5
                ? 1
                : -1;
        }
        // Keep inside island sidewalk bounds
        if (Math.abs(alongCoord) > WORLD_HALF - 46) {
          npc.walkDir = alongCoord > 0 ? -1 : 1;
        }
        const curDir = npc.walkDir ?? 1;
        npc.yaw =
          npc.walkAxis === 'x'
            ? curDir > 0
              ? Math.PI / 2
              : -Math.PI / 2
            : curDir > 0
              ? 0
              : Math.PI;
      } else {
        npc.aiTimer -= dt;
        if (npc.aiTimer <= 0) {
          npc.yaw += (Math.random() - 0.5) * 1.9;
          npc.aiTimer = 2.5 + Math.random() * 3.5;
        }
      }

      // Smart NPC awareness: react to nearby gunshots/danger and dodge approaching vehicles!
      let dodgingCar = false;
      if (npc.role === 'citizen' && this.lastDangerTimer > 0) {
        const ddx = npc.x - this.lastDangerPos.x;
        const ddz = npc.z - this.lastDangerPos.z;
        if (Math.hypot(ddx, ddz) < 22) {
          npc.aiState = 'flee';
          npc.idleBehavior = 'none';
          npc.rig.phoneMesh.visible = false;
          npc.yaw = Math.atan2(ddx, ddz);
          moveSpeed = 6.2;
        }
      }
      if (npc.role === 'citizen' && npc.aiState === 'wander' && !this.currentInterior) {
        for (let vi = 0; vi < this.vehicles.length; vi++) {
          const car = this.vehicles[vi];
          if (Math.abs(car.speed) < 3.2) continue;
          const vdx = npc.x - car.x;
          const vdz = npc.z - car.z;
          const vd2 = vdx * vdx + vdz * vdz;
          if (vd2 > 225) continue; // > 15m
          const dirSign = car.speed >= 0 ? 1 : -1;
          const cfX = Math.sin(car.yaw) * dirSign;
          const cfZ = Math.cos(car.yaw) * dirSign;
          const crX = Math.cos(car.yaw);
          const crZ = -Math.sin(car.yaw);
          const fwdProj = vdx * cfX + vdz * cfZ;
          const latProj = vdx * crX + vdz * crZ;
          if (fwdProj > 0.5 && fwdProj < 14.5 && Math.abs(latProj) < 3.6) {
            const side = latProj >= 0 ? 1 : -1;
            npc.yaw = Math.atan2(crX * side + cfX * 0.25, crZ * side + cfZ * 0.25);
            moveSpeed = fwdProj < 7.5 ? 5.8 : 4.4;
            dodgingCar = true;
            break;
          }
        }
      }

      let nx = npc.x + Math.sin(npc.yaw) * moveSpeed * dt;
      let nz = npc.z + Math.cos(npc.yaw) * moveSpeed * dt;
      if (!dodgingCar && npc.aiState === 'wander' && npc.walkZone === 'sidewalk' && npc.walkLane !== undefined) {
        if (npc.walkAxis === 'x') {
          nz = THREE.MathUtils.lerp(nz, npc.walkLane, 0.22);
        } else {
          nx = THREE.MathUtils.lerp(nx, npc.walkLane, 0.22);
        }
        // Keep city pedestrians off the beach sand
        if (nz > 456) {
          npc.walkDir = -1;
          nz = 455;
        }
      } else if (npc.aiState === 'wander' && npc.walkZone === 'fair') {
        if (nx < -33 || nx > 33) npc.yaw = -npc.yaw;
        if (nz < -234 || nz > -211) npc.yaw = Math.PI - npc.yaw;
      } else if (npc.aiState === 'wander' && npc.walkZone === 'park') {
        if (nx < PARK_FENCE_MIN_X + 4 || nx > PARK_FENCE_MAX_X - 4) npc.yaw = -npc.yaw;
        if (nz < PARK_FENCE_MIN_Z + 4 || nz > PARK_FENCE_MAX_Z - 4) npc.yaw = Math.PI - npc.yaw;
      } else if (npc.aiState === 'wander' && npc.walkZone === 'beach') {
        if (nx < -650 || nx > 650) npc.yaw = -npc.yaw;
        if (nz < 492 || nz > 590) npc.yaw = Math.PI - npc.yaw;
      }

      const res = this.resolveCollisions(nx, nz, 0.55);
      if (res.hit && npc.aiState === 'wander') {
        if (npc.walkZone === 'sidewalk' && !dodgingCar) {
          npc.walkDir = ((npc.walkDir ?? 1) * -1) as 1 | -1;
        } else {
          // Smart tangent steer: pick left or right side that is actually clear of walls
          const leftYaw = npc.yaw + Math.PI * 0.5;
          const rightYaw = npc.yaw - Math.PI * 0.5;
          const leftClear = !this.isPointBlocked(npc.x + Math.sin(leftYaw) * 2.2, npc.z + Math.cos(leftYaw) * 2.2, 0.55);
          const rightClear = !this.isPointBlocked(npc.x + Math.sin(rightYaw) * 2.2, npc.z + Math.cos(rightYaw) * 2.2, 0.55);
          if (leftClear && !rightClear) npc.yaw = leftYaw;
          else if (rightClear && !leftClear) npc.yaw = rightYaw;
          else npc.yaw += (Math.random() > 0.5 ? 1 : -1) * Math.PI * 0.65;
        }
      }
      npc.x = res.x;
      npc.z = res.z;

      npc.walkPhase += dt * moveSpeed * 2.2;
      const swing = Math.sin(npc.walkPhase) * 0.55;
      npc.rig.leftLeg.rotation.x = swing;
      npc.rig.rightLeg.rotation.x = -swing;
      npc.rig.leftArm.rotation.x = -swing * 0.6;
      if (npc.attackCooldown < 0.7) {
        npc.rig.rightArm.rotation.x = swing * 0.6;
      }

      npc.rig.root.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
      npc.rig.root.rotation.y = npc.yaw;
    }
  }

  private updatePlayerDriving(dt: number, v: WorldVehicle): void {
    const kbGas =
      this.keys.has('KeyW') || this.keys.has('ArrowUp')
        ? 1
        : this.keys.has('KeyS') || this.keys.has('ArrowDown')
          ? -1
          : 0;
    const padGas = this.gamepadGas - this.gamepadBrake;
    const gas = kbGas !== 0 ? kbGas : padGas;
    const kbSteer =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const steerInput = THREE.MathUtils.clamp(kbSteer - this.gamepadMoveX, -1, 1);
    const handbrake = this.keys.has('Space') || this.gamepadHandbrake;

    if (gas > 0.04) v.speed += v.accel * gas * dt;
    else if (gas < -0.04) v.speed += v.accel * 0.85 * gas * dt;
    else v.speed *= Math.exp(-1.9 * dt);

    if (handbrake && this.activeJob?.type !== 'firefighter') {
      v.speed *= Math.exp(-4.2 * dt);
    }

    v.speed = THREE.MathUtils.clamp(v.speed, -v.maxSpeed * 0.42, v.maxSpeed);

    const speedRatio = Math.min(1, Math.abs(v.speed) / 9);
    const turnDir = v.speed >= -0.2 ? 1 : -1;
    const driftBoost = handbrake && Math.abs(v.speed) > 10 ? 1.32 : 1.0;
    v.yaw += steerInput * v.handling * driftBoost * speedRatio * turnDir * dt;
    v.steerAngle = THREE.MathUtils.lerp(
      v.steerAngle,
      steerInput * 0.45,
      1 - Math.exp(-12 * dt),
    );

    const nextX = v.x + Math.sin(v.yaw) * v.speed * dt;
    const nextZ = v.z + Math.cos(v.yaw) * v.speed * dt;

    const col = this.resolveCollisions(
      nextX,
      nextZ,
      v.rig.isTwoWheeler ? 0.95 : v.kind === 'bus' || v.kind === 'firetruck' ? 2.3 : 1.8,
    );
    if (col.hit && Math.abs(v.speed) > 6.0) {
      const absHit = Math.abs(v.speed);
      const impact = Math.min(0.65, absHit / 42);
      cityAudio.playCrash(Math.min(0.75, absHit / 42), 'wall');
      const ctrlCfg = this.getControllerConfig();
      if (this.gamepadActive && ctrlCfg.vibration && absHit > 9) {
        triggerGamepadRumble(110, impact * 0.65, impact * 0.35, true, ctrlCfg.vibrationStrength ?? 0.8);
      }
      if (absHit > 16) {
        const wallDmg = Math.max(1, Math.round((absHit - 14) * 0.14));
        v.hp = Math.max(0, v.hp - wallDmg);
        v.speed *= -0.14;
        this.spawnParticleBurst(v.x, 0.7, v.z, 0xfbbf24, 5);
        if (v.hp <= 0) {
          this.triggerBusted('knocked_out');
          return;
        }
      } else {
        v.speed *= 0.62;
      }
    }
    v.x = col.x;
    v.z = col.z;

    // Subtle, clean tire drift wisp & faint high-speed trail (kept light & tasteful!)
    const absSpd = Math.abs(v.speed);
    const fx = Math.sin(v.yaw);
    const fz = Math.cos(v.yaw);
    const rx = Math.cos(v.yaw);
    const rz = -Math.sin(v.yaw);
    const onSand = v.z > 518;
    const isDrifting =
      absSpd > 12 &&
      (handbrake || (Math.abs(steerInput) > 0 && absSpd > (v.rig.isTwoWheeler ? 22 : 26)));

    if (isDrifting && Math.random() < 0.28) {
      const rearDist = v.rig.isTwoWheeler ? 0.9 : 1.85;
      const sideOff = v.rig.isTwoWheeler ? 0 : (Math.random() > 0.5 ? 0.8 : -0.8);
      this.spawnParticleBurst(
        v.x - fx * rearDist + rx * sideOff,
        0.18,
        v.z - fz * rearDist + rz * sideOff,
        onSand ? 0xe9cfa0 : 0xdbe4ee,
        1,
        1.1,
        { gravity: -0.6, size: 0.72, lifeMin: 0.26, lifeSpan: 0.18, vyBase: 0.35 },
      );
    } else if (absSpd > 26 && Math.random() < 0.16) {
      const rearDist = v.rig.isTwoWheeler ? 0.95 : 2.15;
      const sideOff = v.rig.isTwoWheeler ? 0 : (Math.random() > 0.5 ? 0.72 : -0.72);
      this.spawnParticleBurst(
        v.x - fx * rearDist + rx * sideOff,
        0.2,
        v.z - fz * rearDist + rz * sideOff,
        onSand ? 0xe9cfa0 : 0xcbd5e1,
        1,
        0.7,
        { gravity: -0.4, size: 0.45, lifeMin: 0.18, lifeSpan: 0.14, vyBase: 0.2 },
      );
    }

    for (const p of v.rig.frontSteerPivots) p.rotation.y = v.steerAngle;
    for (const w of v.rig.wheels) w.rotation.x += v.speed * dt * 2.1;

    if (!this.isDraggingCam && this.manualCamHoldTimer <= 0) {
      const targetCamYaw = v.yaw + Math.PI;
      this.camYaw = this.lerpAngle(this.camYaw, targetCamYaw, 1 - Math.exp(-3.6 * dt));
    }

    const groundY = getGroundHeight(v.x, v.z);
    // Smooth bridge pitch so cars & motorcycles climb up and over the curved Central Park arch
    const sampleDist = v.rig.isTwoWheeler ? 0.9 : 1.5;
    const hFront = getGroundHeight(v.x + fx * sampleDist, v.z + fz * sampleDist);
    const hBack = getGroundHeight(v.x - fx * sampleDist, v.z - fz * sampleDist);
    const slopePitch = Math.atan2(hFront - hBack, sampleDist * 2);

    // Realistic suspension physics: nose lifts on gas, dives on brake, body rolls smoothly in corners!
    const targetSuspPitch =
      gas > 0 ? -0.042 : gas < 0 || handbrake ? 0.055 : 0;
    const targetSuspRoll = v.rig.isTwoWheeler
      ? 0
      : -steerInput * speedRatio * (handbrake ? 0.11 : 0.072);
    this.vehBodyPitch = THREE.MathUtils.lerp(this.vehBodyPitch, targetSuspPitch, 1 - Math.exp(-8 * dt));
    this.vehBodyRoll = THREE.MathUtils.lerp(this.vehBodyRoll, targetSuspRoll, 1 - Math.exp(-9 * dt));

    v.rig.root.position.set(v.x, groundY, v.z);
    v.rig.root.rotation.order = 'YXZ';
    v.rig.root.rotation.set(-slopePitch + this.vehBodyPitch, v.yaw, this.vehBodyRoll);

    // Motorcycle / Scooter lean & visible Bob rider pose!
    if (v.rig.isTwoWheeler && v.rig.leanGroup) {
      const targetLean = steerInput * speedRatio * -0.34;
      v.rig.leanGroup.rotation.z = THREE.MathUtils.lerp(
        v.rig.leanGroup.rotation.z,
        targetLean,
        1 - Math.exp(-10 * dt),
      );
      const isScooter = v.kind === 'scooter';
      this.bobRig.root.visible = true;
      this.bobRig.root.scale.setScalar(isScooter ? 0.78 : 0.8);
      this.bobRig.root.position.set(
        v.x - Math.sin(v.yaw) * (isScooter ? 0.2 : 0.24),
        groundY + (isScooter ? 0.02 : 0.05),
        v.z - Math.cos(v.yaw) * (isScooter ? 0.2 : 0.24),
      );
      this.bobRig.root.rotation.order = 'YXZ';
      this.bobRig.root.rotation.set(
        isScooter ? 0.12 : 0.24,
        v.yaw,
        v.rig.leanGroup.rotation.z * 0.82,
      );
      this.bobRig.leftArm.rotation.x = isScooter ? -0.95 : -1.12;
      this.bobRig.rightArm.rotation.x = isScooter ? -0.95 : -1.12;
      this.bobRig.leftLeg.rotation.x = isScooter ? -0.82 : -0.96;
      this.bobRig.rightLeg.rotation.x = isScooter ? -0.82 : -0.96;
    }

    this.bobX = v.x;
    this.bobZ = v.z;

    // Bridges now carry vehicles directly into Brooklyn, Queens, Bronx, and Staten Island!
    this.checkBoroughArrivalBanner(v.x, v.z);

    // Highway Speed Radars: pass at >= 85 km/h to get flashed & fined $150!
    const speedKmhNow = Math.round(Math.abs(v.speed) * 3.1);
    if (speedKmhNow >= 85) {
      for (const r of SPEED_RADAR_SPOTS) {
        const readyAt = this.radarCooldowns[r.id] ?? 0;
        if (this.elapsed < readyAt) continue;
        const alongDist = r.axis === 'ns' ? Math.abs(v.z - r.z) : Math.abs(v.x - r.x);
        const crossDist = r.axis === 'ns' ? Math.abs(v.x - r.x) : Math.abs(v.z - r.z);
        if (alongDist < 7.5 && crossDist < 12.8 && speedKmhNow >= r.minSpeedKmh) {
          this.radarCooldowns[r.id] = this.elapsed + 12;
          const fine = r.fine;
          this.money = Math.max(0, this.money - fine);
          this.savePersistence();
          cityAudio.playKarmaDown();
          this.spawnParticleBurst(v.x, 2.2, v.z, 0xef4444, 12, 4.5, { gravity: 0, size: 0.55 });
          this.showToast(`${r.label} · ${speedKmhNow} km/h! Multa de -$${fine}!`);
          this.syncHud();
          break;
        }
      }
    }
  }

  private findNearbyTrafficLaneSpot(
    px: number,
    pz: number,
    minDist: number,
    maxDist: number,
    fwdX = 0,
    fwdZ = 0,
    biasAhead = false,
  ): { x: number; z: number; alongX: boolean; dir: number } | null {
    const validXRoads = ROAD_COORDS.filter((r) => r >= -576 && r <= 576);
    const validZRoads = ROAD_COORDS.filter((r) => r >= -576 && r <= 448);
    const hasFwd = Math.hypot(fwdX, fwdZ) > 0.1;
    for (let tries = 0; tries < 24; tries++) {
      const alongX = Math.random() > 0.5;
      const center = alongX ? pz : px;
      const pool = alongX ? validZRoads : validXRoads;
      const nearRoads = pool.filter((rc) => Math.abs(rc - center) <= maxDist + 20);
      if (nearRoads.length === 0) continue;
      const roadCoord = nearRoads[Math.floor(Math.random() * nearRoads.length)];
      const baseAlong = alongX ? px : pz;
      const sign =
        biasAhead && hasFwd && Math.random() < 0.72
          ? Math.sign(alongX ? fwdX : fwdZ) || (Math.random() > 0.5 ? 1 : -1)
          : Math.random() > 0.5
            ? 1
            : -1;
      const offsetAlong = sign * (minDist * 0.45 + Math.random() * (maxDist - minDist * 0.45));
      const posAlong = alongX
        ? THREE.MathUtils.clamp(baseAlong + offsetAlong, -572, 572)
        : THREE.MathUtils.clamp(baseAlong + offsetAlong, -572, 444);
      const dir = Math.random() > 0.5 ? 1 : -1;
      const laneOffset = dir * 4.5;
      const x = alongX ? posAlong : roadCoord + laneOffset;
      const z = alongX ? roadCoord - laneOffset : posAlong;

      if (Math.abs(x) > 580 || z < -580 || z > 452) continue;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < minDist || dist > maxDist) continue;
      if (isInsideCentralPark(x, z, 10)) continue;
      if (this.isPointBlocked(x, z, 2.2)) continue;
      if (this.vehicles.some((other) => Math.hypot(other.x - x, other.z - z) < 12)) continue;
      return { x, z, alongX, dir };
    }
    return null;
  }

  private tryPlaceSpeedBlocker(playerVeh: WorldVehicle, vehCullDist: number): boolean {
    const px = playerVeh.x;
    const pz = playerVeh.z;
    const fwdX = Math.sin(playerVeh.yaw);
    const fwdZ = Math.cos(playerVeh.yaw);
    const rightX = Math.cos(playerVeh.yaw);
    const rightZ = -Math.sin(playerVeh.yaw);

    // Don't stack if another vehicle is already close ahead in the player's lane
    const alreadyAhead = this.vehicles.some((other) => {
      if (other === playerVeh || other.role === 'police') return false;
      const dx = other.x - px;
      const dz = other.z - pz;
      const fwdProj = dx * fwdX + dz * fwdZ;
      const latProj = Math.abs(dx * rightX + dz * rightZ);
      return fwdProj > 18 && fwdProj < 75 && latProj < 5.5;
    });
    if (alreadyAhead) return false;

    // Recycle a distant or behind-the-player traffic car (never pops out in front of view)
    let candidate: WorldVehicle | null = null;
    let bestScore = -Infinity;
    for (const v of this.vehicles) {
      if (v.role !== 'traffic' || v === playerVeh || v.stolenByPlayer) continue;
      if ((v.coastTimer ?? 0) > 0) continue;
      const dx = v.x - px;
      const dz = v.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 58) continue;
      const fwdProj = dx * fwdX + dz * fwdZ;
      if (fwdProj > 20 && dist < vehCullDist) continue;
      const score = dist + (fwdProj < 0 ? 90 : 0);
      if (score > bestScore) {
        bestScore = score;
        candidate = v;
      }
    }
    if (!candidate) return false;

    // Plenty of reaction room (~2.0-2.5s at high speed) while staying inside visible range
    const aheadDist = Math.min(
      Math.max(70, vehCullDist - 12),
      Math.max(64, playerVeh.speed * 2.15),
    );
    const latOffsets = [
      (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
      0,
      2.8,
      -2.8,
    ];

    for (const lat of latOffsets) {
      const tx = px + fwdX * aheadDist + rightX * lat;
      const tz = pz + fwdZ * aheadDist + rightZ * lat;
      if (Math.abs(tx) > 578 || tz < -578 || tz > 450) continue;
      if (isInsideCentralPark(tx, tz, 8)) continue;
      if (this.isPointBlocked(tx, tz, 2.3)) continue;
      if (
        this.vehicles.some(
          (other) => other !== candidate && Math.hypot(other.x - tx, other.z - tz) < 11,
        )
      ) {
        continue;
      }

      const crossing = Math.random() < 0.32;
      let aiDirX = fwdX;
      let aiDirZ = fwdZ;
      if (crossing) {
        const side = Math.random() > 0.5 ? 1 : -1;
        aiDirX = rightX * side;
        aiDirZ = rightZ * side;
      }
      // Snap direction gently onto nearest cardinal axis so traffic resumes smoothly on the road grid
      if (Math.abs(aiDirX) >= Math.abs(aiDirZ)) {
        aiDirX = Math.sign(aiDirX) || 1;
        aiDirZ = 0;
      } else {
        aiDirX = 0;
        aiDirZ = Math.sign(aiDirZ) || 1;
      }

      candidate.x = tx;
      candidate.z = tz;
      candidate.aiDirX = aiDirX;
      candidate.aiDirZ = aiDirZ;
      candidate.yaw = Math.atan2(aiDirX, aiDirZ);
      candidate.speed = crossing ? 8 + Math.random() * 2.5 : 9 + Math.random() * 3.5;
      candidate.aiTurnCooldown = 5.0;
      candidate.rig.root.position.set(tx, getGroundHeight(tx, tz), tz);
      candidate.rig.root.rotation.y = candidate.yaw;
      candidate.rig.root.visible = true;
      return true;
    }

    return false;
  }

  private updateTrafficAndPolice(dt: number): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    // Delayed NYPD Dispatch
    if (this.wantedStars > 0) {
      if (this.policeDispatchTimer > 0) {
        this.policeDispatchTimer = Math.max(0, this.policeDispatchTimer - dt);
        if (this.policeDispatchTimer === 0) {
          this.lastKnownPlayerPos = { x: px, z: pz };
          this.showSubtitle(
            'Rádio NYPD',
            'Viaturas entraram no bairro! Fuja para longe da visão ou aperte [R] para se entregar.',
            'police',
            4.5,
          );
        }
      } else {
        const desiredCops = Math.min(3, this.wantedStars);
        const currentCops = this.vehicles.filter((v) => v.role === 'police').length;
        if (currentCops < desiredCops) {
          const spot = this.pickFarRoadSpot(px, pz, 220, 310);
          const cruiser = this.spawnVehicle('police', 0xf8fafc, spot.x, spot.z, 0, 'police');
          cruiser.speed = 19;
        }
      }
    }

    const vehCullDist = this.getEntityCullDist() + 45;
    let nearestCopDist = Infinity;

    // Recycle distant traffic cars around the player to keep streets lively with zero lag
    this.trafficRecycleTimer -= dt;
    if (!this.currentInterior && this.trafficRecycleTimer <= 0) {
      this.trafficRecycleTimer = 0.45;
      const recycleDist = vehCullDist + 65;
      const fwdX = this.activeVehicle ? Math.sin(this.activeVehicle.yaw) : Math.sin(this.bobYaw);
      const fwdZ = this.activeVehicle ? Math.cos(this.activeVehicle.yaw) : Math.cos(this.bobYaw);
      const drivingFast = !!this.activeVehicle && Math.abs(this.activeVehicle.speed) > 16;
      let recycled = 0;

      for (let i = 0; i < this.vehicles.length && recycled < 3; i++) {
        const v = this.vehicles[i];
        if (v.role !== 'traffic' || v === this.activeVehicle || v.stolenByPlayer) continue;
        if ((v.coastTimer ?? 0) > 0) continue;
        const dist = Math.hypot(v.x - px, v.z - pz);
        if (dist <= recycleDist) continue;

        const spot = this.findNearbyTrafficLaneSpot(
          px,
          pz,
          drivingFast ? 82 : 68,
          vehCullDist + 22,
          fwdX,
          fwdZ,
          drivingFast,
        );
        if (!spot) break;

        v.x = spot.x;
        v.z = spot.z;
        v.aiDirX = spot.alongX ? spot.dir : 0;
        v.aiDirZ = spot.alongX ? 0 : spot.dir;
        v.yaw = Math.atan2(v.aiDirX, v.aiDirZ);
        v.speed = 11 + Math.random() * 8;
        v.aiTurnCooldown = 2.5 + Math.random() * 3.0;
        recycled++;
      }
    }

    // Occasional dodgeable traffic car ahead when driving at sustained high speed
    this.speedBlockerCooldown = Math.max(0, this.speedBlockerCooldown - dt);
    if (this.activeVehicle && !this.currentInterior && !this.activeCutscene) {
      const spd = this.activeVehicle.speed;
      const fastThreshold = Math.max(25, this.activeVehicle.maxSpeed * 0.64);
      if (spd >= fastThreshold) {
        this.highSpeedDuration += dt;
      } else {
        this.highSpeedDuration = Math.max(0, this.highSpeedDuration - dt * 1.4);
      }

      if (this.highSpeedDuration >= 2.2 && this.speedBlockerCooldown <= 0) {
        const placed = this.tryPlaceSpeedBlocker(this.activeVehicle, vehCullDist);
        if (placed) {
          this.highSpeedDuration = 0;
          this.speedBlockerCooldown = 14 + Math.random() * 14;
        } else {
          this.speedBlockerCooldown = 2.2;
        }
      }
    } else {
      this.highSpeedDuration = 0;
    }

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const vDist = Math.hypot(v.x - px, v.z - pz);
      v.rig.root.visible =
        this.currentInterior === null &&
        (v === this.activeVehicle ||
          v.role === 'police' ||
          v.role === 'suspect' ||
          v.role === 'cash_truck' ||
          vDist < vehCullDist);

      if ((v.kind === 'police' || v.kind === 'firetruck') && v.rig.sirenRed && v.rig.sirenBlue) {
        const flash = Math.floor(this.elapsed * 9) % 2 === 0;
        v.rig.sirenRed.visible = flash || v.role === 'player_owned';
        v.rig.sirenBlue.visible = !flash || v.role === 'player_owned';
      }

      if (v === this.activeVehicle) continue;

      if (
        !this.currentInterior &&
        (v.role === 'story_target' ||
          v.role === 'story_enemy' ||
          v.role === 'story_ally' ||
          v.role === 'story_racer' ||
          v.role === 'suspect' ||
          v.role === 'cash_truck') &&
        this.isPointBlocked(v.x, v.z, 1.6)
      ) {
        const safe = this.findClearSpawnPoint(v.x, v.z, 2.2, true);
        v.x = safe.x;
        v.z = safe.z;
      }

      if ((v.coastTimer ?? 0) > 0) {
        v.coastTimer = Math.max(0, (v.coastTimer ?? 0) - dt);
        v.yaw += (v.coastYawRate ?? 0) * dt * Math.min(1, Math.abs(v.speed) / 8);
        const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
        const col = this.resolveCollisions(
          nx,
          nz,
          v.rig.isTwoWheeler ? 0.95 : v.kind === 'bus' || v.kind === 'firetruck' ? 2.3 : 1.8,
        );
        if (col.hit && Math.abs(v.speed) > 3.2) {
          cityAudio.playCrash(Math.min(1, Math.abs(v.speed) / 34), 'wall');
          this.spawnParticleBurst(col.x, 0.65, col.z, 0xfbbf24, 6);
          v.speed *= -0.22;
          v.coastYawRate = 0;
          v.coastTimer = Math.min(v.coastTimer, 0.45);
        } else if (col.hit) {
          v.speed = 0;
          v.coastTimer = 0;
        }
        v.x = col.x;
        v.z = col.z;
        v.speed *= Math.exp(-1.12 * dt);
        if (Math.abs(v.speed) < 0.35 || v.coastTimer <= 0) {
          v.speed = v.role === 'traffic' && !v.stolenByPlayer ? 10 : 0;
          if (v.role === 'traffic' && !v.stolenByPlayer) {
            v.aiDirX = Math.abs(Math.sin(v.yaw)) >= Math.abs(Math.cos(v.yaw)) ? Math.sign(Math.sin(v.yaw)) || 1 : 0;
            v.aiDirZ = v.aiDirX === 0 ? Math.sign(Math.cos(v.yaw)) || 1 : 0;
          }
          v.coastTimer = 0;
          v.coastYawRate = 0;
        }
      } else if (v.role === 'traffic' || v.role === 'suspect' || v.role === 'cash_truck') {
        const minRoadX = -576;
        const maxRoadX = 576;
        const minRoadZ = -576;
        const maxRoadZ = 448; // Strictly north of the beach!
        v.aiTurnCooldown -= dt;
        v.honkCooldown = Math.max(0, (v.honkCooldown ?? 0) - dt);

        if (v.aiTurnCooldown <= 0) {
          const nearGridX = ROAD_COORDS.some((rc) => rc >= minRoadX && rc <= maxRoadX && Math.abs(v.x - rc) < 4.5);
          const nearGridZ = ROAD_COORDS.some((rc) => rc >= minRoadZ && rc <= maxRoadZ && Math.abs(v.z - rc) < 4.5);
          if (nearGridX && nearGridZ && Math.random() < 0.45) {
            if (v.aiDirX !== 0) {
              v.aiDirX = 0;
              if (v.z <= minRoadZ + 12) v.aiDirZ = 1;
              else if (v.z >= maxRoadZ - 12) v.aiDirZ = -1;
              else v.aiDirZ = Math.random() > 0.5 ? 1 : -1;
            } else {
              v.aiDirZ = 0;
              if (v.x <= minRoadX + 12) v.aiDirX = 1;
              else if (v.x >= maxRoadX - 12) v.aiDirX = -1;
              else v.aiDirX = Math.random() > 0.5 ? 1 : -1;
            }
            v.aiTurnCooldown = 3.2;
          }
        }

        // Smooth edge/beach turns instead of teleporting!
        if (v.x >= maxRoadX - 2 && v.aiDirX > 0) {
          v.aiDirX = 0;
          v.aiDirZ = v.z >= maxRoadZ - 20 ? -1 : v.z <= minRoadZ + 20 ? 1 : Math.random() > 0.5 ? 1 : -1;
          v.aiTurnCooldown = 3.6;
        } else if (v.x <= minRoadX + 2 && v.aiDirX < 0) {
          v.aiDirX = 0;
          v.aiDirZ = v.z >= maxRoadZ - 20 ? -1 : v.z <= minRoadZ + 20 ? 1 : Math.random() > 0.5 ? 1 : -1;
          v.aiTurnCooldown = 3.6;
        } else if (v.z <= minRoadZ + 2 && v.aiDirZ < 0) {
          v.aiDirZ = 0;
          v.aiDirX = v.x >= maxRoadX - 20 ? -1 : v.x <= minRoadX + 20 ? 1 : Math.random() > 0.5 ? 1 : -1;
          v.aiTurnCooldown = 3.6;
        } else if (v.z >= maxRoadZ - 2 && v.aiDirZ > 0) {
          v.aiDirZ = 0;
          v.aiDirX = v.x >= maxRoadX - 20 ? -1 : v.x <= minRoadX + 20 ? 1 : Math.random() > 0.5 ? 1 : -1;
          v.aiTurnCooldown = 3.6;
        }

        // Smart driver look-ahead: brake smoothly for vehicles & pedestrians ahead!
        const baseCruise =
          v.cruiseSpeed ?? (v.role === 'suspect' ? 18 : v.role === 'cash_truck' ? 12 : 13);
        let desiredSpeed = baseCruise;
        if (vDist <= vehCullDist && !this.currentInterior) {
          const fwdX = Math.sin(v.yaw);
          const fwdZ = Math.cos(v.yaw);
          const rightX = Math.cos(v.yaw);
          const rightZ = -Math.sin(v.yaw);
          let blockedByPlayerCar = false;

          // Check vehicles ahead in the same lane
          for (let oi = 0; oi < this.vehicles.length; oi++) {
            const other = this.vehicles[oi];
            if (other === v) continue;
            const odx = other.x - v.x;
            const odz = other.z - v.z;
            const d2 = odx * odx + odz * odz;
            if (d2 > 360) continue; // > ~19m
            const fwdProj = odx * fwdX + odz * fwdZ;
            const latProj = Math.abs(odx * rightX + odz * rightZ);
            if (fwdProj > 2.2 && fwdProj < 18.5 && latProj < 3.1) {
              const gapFactor = Math.max(0, (fwdProj - 6.8) / 11.7);
              desiredSpeed = Math.min(desiredSpeed, baseCruise * gapFactor);
              if (other === this.activeVehicle && fwdProj < 11.5) {
                blockedByPlayerCar = true;
              }
            }
          }

          // Yield for Bob on foot crossing right in front of the car
          if (!this.activeVehicle && v.role === 'traffic') {
            const bdx = this.bobX - v.x;
            const bdz = this.bobZ - v.z;
            const bFwd = bdx * fwdX + bdz * fwdZ;
            const bLat = Math.abs(bdx * rightX + bdz * rightZ);
            if (bFwd > 1.8 && bFwd < 15.5 && bLat < 2.8) {
              const gapFactor = Math.max(0, (bFwd - 5.2) / 10.3);
              desiredSpeed = Math.min(desiredSpeed, baseCruise * gapFactor);
              if (bFwd < 9.5 && (v.honkCooldown ?? 0) <= 0 && vDist < 36) {
                cityAudio.playHorn();
                v.honkCooldown = 6.5;
              }
            }
          }

          // Yield for wandering pedestrians crossing ahead
          if (v.role === 'traffic' && desiredSpeed > 2.5) {
            for (let ni = 0; ni < this.npcs.length; ni++) {
              const npc = this.npcs[ni];
              const ndx = npc.x - v.x;
              const ndz = npc.z - v.z;
              if (ndx * ndx + ndz * ndz > 225) continue;
              const nFwd = ndx * fwdX + ndz * fwdZ;
              const nLat = Math.abs(ndx * rightX + ndz * rightZ);
              if (nFwd > 1.8 && nFwd < 13.5 && nLat < 2.4) {
                desiredSpeed = Math.min(desiredSpeed, Math.max(0, (nFwd - 4.5) * 0.8));
                break;
              }
            }
          }

          if (blockedByPlayerCar && v.role === 'traffic' && (v.honkCooldown ?? 0) <= 0 && vDist < 42) {
            cityAudio.playHorn();
            v.honkCooldown = 7.0;
          }
        }
        v.speed = THREE.MathUtils.lerp(
          v.speed,
          desiredSpeed,
          1 - Math.exp(-(desiredSpeed < v.speed ? 5.2 : 2.6) * dt),
        );

        const targetYaw = Math.atan2(v.aiDirX, v.aiDirZ);
        v.yaw = this.lerpAngle(v.yaw, targetYaw, 1 - Math.exp(-5.4 * dt));
        let nx = v.x + Math.sin(v.yaw) * v.speed * dt;
        let nz = v.z + Math.cos(v.yaw) * v.speed * dt;

        // Strictly prevent ALL traffic/suspect vehicles from driving into Central Park!
        if (isInsideCentralPark(nx, nz, 5)) {
          if (v.aiDirX !== 0) {
            v.aiDirX = 0;
            v.aiDirZ = nz < -320 ? -1 : 1;
          } else {
            v.aiDirZ = 0;
            v.aiDirX = nx < 64 ? -1 : 1;
          }
          v.yaw = Math.atan2(v.aiDirX, v.aiDirZ);
          v.aiTurnCooldown = 2.6;
          nx = v.x;
          nz = v.z;
          if (isInsideCentralPark(nx, nz, 0)) {
            if (nx < 64) nx = -68.5;
            else nx = 196.5;
          }
        }

        // Hard soft-clamp backup (never teleports across the island or enters the beach!)
        if (nx > maxRoadX + 8) {
          nx = maxRoadX + 8;
          v.aiDirX = -1;
          v.aiDirZ = 0;
        } else if (nx < minRoadX - 8) {
          nx = minRoadX - 8;
          v.aiDirX = 1;
          v.aiDirZ = 0;
        }
        if (nz < minRoadZ - 8) {
          nz = minRoadZ - 8;
          v.aiDirX = 0;
          v.aiDirZ = 1;
        } else if (nz > maxRoadZ + 8) {
          nz = maxRoadZ + 8;
          v.aiDirX = 0;
          v.aiDirZ = -1;
        }

        if (vDist <= vehCullDist || v.role === 'suspect') {
          const col = this.resolveCollisions(nx, nz, 1.8);
          if (col.hit) {
            v.aiDirX = -v.aiDirX;
            v.aiDirZ = -v.aiDirZ;
            v.aiTurnCooldown = 2.0;
          }
          v.x = col.x;
          v.z = col.z;
        } else {
          v.x = nx;
          v.z = nz;
        }
      } else if (v.role === 'police') {
        const dx = px - v.x;
        const dz = pz - v.z;
        const dist = Math.hypot(dx, dz);
        nearestCopDist = Math.min(nearestCopDist, dist);

        if (this.wantedStars === 0) {
          if (dist > 130) {
            this.scene.remove(v.rig.root);
            this.vehicles.splice(i, 1);
            continue;
          }
          v.speed *= Math.exp(-2 * dt);
        } else {
          // True Line-of-Sight: Cops only know Bob's live position if within 85m!
          const seesPlayer = dist < 85;
          if (seesPlayer) {
            this.lastKnownPlayerPos = { x: px, z: pz };
          }
          const goalX = seesPlayer ? px : this.lastKnownPlayerPos.x;
          const goalZ = seesPlayer ? pz : this.lastKnownPlayerPos.z;
          const gdx = goalX - v.x;
          const gdz = goalZ - v.z;
          const goalDist = Math.hypot(gdx, gdz);

          const targetYaw =
            goalDist > 6 ? Math.atan2(gdx, gdz) : v.yaw + dt * 0.4;
          v.yaw = this.lerpAngle(v.yaw, targetYaw, 1 - Math.exp(-3.2 * dt));
          const chaseSpeed =
            dist < 14
              ? 4
              : seesPlayer
                ? Math.min(v.maxSpeed * 0.78, 22 + this.wantedStars * 3.4)
                : 16;
          v.speed = THREE.MathUtils.lerp(v.speed, chaseSpeed, 1 - Math.exp(-2.8 * dt));
          const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
          const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
          const col = this.resolveCollisions(nx, nz, 1.8);
          if (col.hit) v.yaw += 0.9 * dt * 6;
          v.x = col.x;
          v.z = col.z;

          const currentFootCops = this.npcs.filter((n) => n.role === 'cop').length;
          if (dist < 24 && currentFootCops < Math.min(3, this.wantedStars)) {
            this.spawnCustomNpc({
              name: 'Policial NYPD',
              role: 'cop',
              personality: 'tough',
              x: v.x + Math.cos(v.yaw) * 2.4,
              z: v.z - Math.sin(v.yaw) * 2.4,
              jacketColor: 0x1e3a8a,
              pantsColor: 0x0f172a,
              skinColor: 0xdfaa84,
              hairColor: 0x18181b,
              hasCap: true,
              isCop: true,
            });
          }
        }
      }

      if (this.activeVehicle) {
        const dx = this.activeVehicle.x - v.x;
        const dz = this.activeVehicle.z - v.z;
        const d = Math.hypot(dx, dz);
        if (d < 3.4 && d > 0.01) {
          const push = (3.4 - d) * 0.55;
          const nx = dx / d;
          const nz = dz / d;
          this.activeVehicle.x += nx * push;
          this.activeVehicle.z += nz * push;
          v.x -= nx * push;
          v.z -= nz * push;

          const pvx = Math.sin(this.activeVehicle.yaw) * this.activeVehicle.speed;
          const pvz = Math.cos(this.activeVehicle.yaw) * this.activeVehicle.speed;
          const tvx = Math.sin(v.yaw) * v.speed;
          const tvz = Math.cos(v.yaw) * v.speed;
          const relSpeed = Math.abs((pvx - tvx) * nx + (pvz - tvz) * nz);

          if (relSpeed > 6.5) {
            cityAudio.playCrash(Math.min(0.7, relSpeed / 38), 'car');
            const ctrlCfg = this.getControllerConfig();
            if (this.gamepadActive && ctrlCfg.vibration && relSpeed > 10) {
              const hit = Math.min(0.65, relSpeed / 36);
              triggerGamepadRumble(110, hit * 0.6, hit * 0.35, true, ctrlCfg.vibrationStrength ?? 0.8);
            }
          }
          if (relSpeed > 15) {
            this.spawnParticleBurst(
              (this.activeVehicle.x + v.x) / 2,
              0.7,
              (this.activeVehicle.z + v.z) / 2,
              0xfbbf24,
              4,
            );
            this.activeVehicle.speed *= 0.82;
            if (v.role === 'suspect') {
              v.hp -= 38;
              v.speed *= 0.35;
              if (v.hp <= 0) {
                this.finishPoliceDutySuccess();
              }
            } else if (v.role === 'police' && this.wantedStars < 2) {
              this.addWantedStars(1);
            }
          }
        }
      }

      if (v.rig.root.visible) {
        v.rig.root.position.set(v.x, getGroundHeight(v.x, v.z), v.z);
        v.rig.root.rotation.y = v.yaw;
        if (v.rig.isTwoWheeler && v.rig.leanGroup) {
          const turnLean = (v.role === 'traffic' || v.role === 'suspect') ? Math.sin(this.elapsed * 1.4 + i) * 0.04 : 0;
          v.rig.leanGroup.rotation.z = turnLean;
        }
        for (const w of v.rig.wheels) w.rotation.x += v.speed * dt * 2.0;
      }
    }

    // Evasion logic: out of sight (> 85m) cools down the chase!
    if (this.wantedStars > 0 && this.policeDispatchTimer <= 0) {
      this.policeInSight = nearestCopDist < 85;
      if (!this.policeInSight) {
        const inPark = px > -80 && px < 200 && pz > -460 && pz < -180;
        const scannerBonus = this.hasPoliceScanner ? 1.45 : 1.0;
        const parkBonus = inPark ? 1.5 : 1.0;
        this.evadeTimer += dt * scannerBonus * parkBonus;
        this.arrestProgress = Math.max(0, this.arrestProgress - dt * 1.5);
        if (this.evadeTimer >= 5.5) {
          this.wantedStars = 0;
          this.evadeTimer = 0;
          this.policeInSight = false;
          cityAudio.playPoliceEvaded();
          this.showSubtitle('Bob', 'Despistei a polícia! Tudo limpo agora.', 'friendly', 4);
          this.showToast('Você despistou a NYPD!');
        }
      } else {
        this.evadeTimer = Math.max(0, this.evadeTimer - dt * 0.7);
        const playerSpeed = this.activeVehicle ? Math.abs(this.activeVehicle.speed) : 5;
        if (nearestCopDist < 8.5 && playerSpeed < 4.5) {
          this.arrestProgress += dt;
          if (this.arrestProgress >= 4.2) {
            this.triggerBusted('arrested');
          }
        } else {
          this.arrestProgress = Math.max(0, this.arrestProgress - dt * 1.2);
        }
      }
    } else {
      this.policeInSight = false;
    }
  }

  private trySprayFireWater(): void {
    if (this.waterSprayCooldown > 0 || !this.activeJob || this.activeJob.type !== 'firefighter') return;
    this.waterSprayCooldown = 0.08;

    const sx = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const sz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    const syaw = this.activeVehicle ? this.activeVehicle.yaw : this.bobYaw;

    this.spawnParticleBurst(
      sx + Math.sin(syaw) * 3.8,
      2.1,
      sz + Math.cos(syaw) * 3.8,
      0x38bdf8,
      4,
    );

    const dist = Math.hypot(sx - this.activeJob.targetX, sz - this.activeJob.targetZ);
    if (dist < 22) {
      this.activeJob.progress = Math.min(100, (this.activeJob.progress ?? 0) + 9);
      this.fireHazardGroup.scale.setScalar(Math.max(0.25, 1 - (this.activeJob.progress / 120)));
      if (this.activeJob.progress >= 100) {
        this.fireHazardGroup.visible = false;
        this.fireHazardGroup.scale.setScalar(1);
        this.money += this.activeJob.reward;
        this.changeKarma(28);
        this.savePersistence();
        cityAudio.playCash();
        this.showToast(`Incêndio apagado! +$${this.activeJob.reward} e +28 Karma!`);
        this.triggerCutscene({
          title: 'Incêndio Controlado!',
          speaker: 'Central FDNY',
          text: `Excelente trabalho, Bombeiro Bob! Recompensa de $${this.activeJob.reward}!`,
          tone: 'friendly',
          focusX: this.activeJob.targetX,
          focusZ: this.activeJob.targetZ,
          duration: 3.3,
          dist: 12,
          height: 4.4,
        });
        this.activeJob = null;
        this.jobBeacon.visible = false;
      }
    }
  }

  private finishPoliceDutySuccess(): void {
    if (!this.activeJob || this.activeJob.type !== 'police_duty') return;
    if (this.suspectVehicle) {
      this.scene.remove(this.suspectVehicle.rig.root);
      const idx = this.vehicles.indexOf(this.suspectVehicle);
      if (idx >= 0) this.vehicles.splice(idx, 1);
      this.suspectVehicle = null;
    }
    this.money += this.activeJob.reward;
    this.changeKarma(25);
    this.savePersistence();
    cityAudio.playCash();
    this.showToast(`Suspeito detido pela NYPD! +$${this.activeJob.reward} e +25 Karma!`);
    this.triggerCutscene({
      title: 'Suspeito Detido!',
      speaker: 'Rádio NYPD',
      text: `Mandou bem, Oficial Bob! +$${this.activeJob.reward} na conta!`,
      tone: 'police',
      focusX: this.activeVehicle ? this.activeVehicle.x : this.bobX,
      focusZ: this.activeVehicle ? this.activeVehicle.z : this.bobZ,
      duration: 3.2,
      dist: 10.5,
      height: 3.8,
    });
    this.activeJob = null;
    this.jobBeacon.visible = false;
  }

  private updateActiveJob(dt: number): void {
    if (!this.activeJob) return;

    this.activeJob.timeLeft = Math.max(0, this.activeJob.timeLeft - dt);
    if (this.activeJob.timeLeft <= 0) {
      const penalty = this.money > 0 ? Math.min(this.money, 45) : 0;
      this.money = Math.max(0, this.money - penalty);
      this.savePersistence();
      cityAudio.playKarmaDown();
      this.showToast(
        penalty > 0
          ? `Tempo esgotado no trabalho! Multa de atraso: -$${penalty}`
          : 'Tempo esgotado no trabalho!',
      );
      this.cancelJob();
      return;
    }

    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    if (this.activeJob.type === 'police_duty' && this.suspectVehicle) {
      this.activeJob.targetX = this.suspectVehicle.x;
      this.activeJob.targetZ = this.suspectVehicle.z;
      this.activeJob.targetLabel = getDistrictName(this.suspectVehicle.x, this.suspectVehicle.z);
      this.jobBeacon.position.set(this.suspectVehicle.x, 29, this.suspectVehicle.z);
      return;
    }

    if (this.activeJob.type === 'firefighter') {
      if (Math.random() < 0.35) {
        this.spawnParticleBurst(
          this.activeJob.targetX + (Math.random() - 0.5) * 2,
          2.6,
          this.activeJob.targetZ + (Math.random() - 0.5) * 2,
          0xf97316,
          1,
        );
      }
      return;
    }

    if (this.activeJob.type === 'burger_shift') return;

    if (this.activeJob.type === 'street_race') {
      const dist = Math.hypot(px - this.activeJob.targetX, pz - this.activeJob.targetZ);
      if (dist < 14.5) {
        this.spawnParticleBurst(px, 1.8, pz, 0xfacc15, 14, 5.0);
        this.raceStageIndex += 1;
        if (this.raceStageIndex < this.raceWaypoints.length) {
          const next = this.raceWaypoints[this.raceStageIndex];
          this.activeJob.targetX = next.x;
          this.activeJob.targetZ = next.z;
          this.activeJob.targetLabel = next.label;
          this.activeJob.progress = this.raceStageIndex;
          this.activeJob.timeLeft += 18;
          this.updateJobBeacon();
          cityAudio.playCash();
          this.showToast(`Checkpoint ${this.raceStageIndex}/${this.raceWaypoints.length}! Vai para ${next.label}!`);
        } else {
          const payout = this.activeJob.reward;
          this.money += payout;
          this.changeKarma(-8);
          this.savePersistence();
          cityAudio.playCash();
          cityAudio.playPoliceEvaded();
          this.showToast(`Corrida Clandestina vencida! +$${payout}!`);
          this.triggerCutscene({
            title: 'Vitória na Corrida!',
            speaker: 'Organizador da Racha',
            text: `Rei das ruas de NYC! Aqui estão seus $${payout}!`,
            tone: 'friendly',
            focusX: px,
            focusZ: pz,
            duration: 3.3,
            dist: 11,
            height: 3.4,
          });
          this.activeJob = null;
          this.raceWaypoints = [];
          this.raceStageIndex = 0;
          this.jobBeacon.visible = false;
        }
      }
      return;
    }

    const dist = Math.hypot(px - this.activeJob.targetX, pz - this.activeJob.targetZ);
    if (dist < 10.5) {
      if (this.activeJob.stage === 'pickup') {
        const nt = this.activeJob.nextTarget;
        const dest = nt ?? this.pickFarRoadSpot(px, pz, 230);
        this.activeJob.stage = 'dropoff';
        this.activeJob.targetX = dest.x;
        this.activeJob.targetZ = dest.z;
        this.activeJob.targetLabel = nt ? nt.label : getDistrictName(dest.x, dest.z);
        this.activeJob.nextTarget = undefined;
        this.activeJob.timeLeft += 45;
        this.updateJobBeacon();
        cityAudio.playCash();
        this.showToast(`Coletado! Agora entregue em ${this.activeJob.targetLabel}.`);
      } else {
        let payout = this.activeJob.reward;
        if (this.activeJob.type === 'taxi' && this.activeVehicle?.kind === 'taxi') {
          payout = Math.round(payout * 1.3);
        } else if (this.activeJob.type === 'bus' && this.activeVehicle?.kind === 'bus') {
          payout = Math.round(payout * 1.3);
        }
        if (this.karma >= 50) payout = Math.round(payout * 1.15);

        const karmaGain =
          this.activeJob.type === 'paramedic'
            ? 26
            : this.activeJob.type === 'trash_collector'
              ? 24
              : this.activeJob.type === 'tourist_guide'
                ? 22
                : this.activeJob.type === 'security_vip'
                  ? 20
                  : 18;
        this.money += payout;
        this.changeKarma(karmaGain);
        this.savePersistence();
        cityAudio.playCash();
        this.showToast(
          `Trabalho concluído! +$${payout} e +${karmaGain} Karma!`,
        );
        this.triggerCutscene({
          title: `${this.activeJob.title} Concluído!`,
          speaker: 'Missão Completa',
          text: `Recompensa paga: +$${payout} e +${karmaGain} Karma!`,
          tone: 'friendly',
          focusX: px,
          focusZ: pz,
          duration: 3.2,
          dist: 9.8,
          height: 3.8,
        });
        this.activeJob = null;
        this.jobBeacon.visible = false;
      }
    }
  }

  private updateJobBeacon(): void {
    if (!this.activeJob) {
      this.jobBeacon.visible = false;
      return;
    }
    this.jobBeacon.visible = true;
    this.jobBeacon.position.set(this.activeJob.targetX, 29, this.activeJob.targetZ);
    const mat = this.jobBeacon.material as THREE.MeshBasicMaterial;
    const hex =
      this.activeJob.missionIcon === 'flower'
        ? 0xf97316
        : this.activeJob.type === 'firefighter'
          ? 0xf97316
          : this.activeJob.type === 'police_duty'
            ? 0x3b82f6
            : this.activeJob.stage === 'pickup'
              ? 0x22c55e
              : 0xfacc15;
    mat.color.setHex(hex);
  }

  private triggerBusted(reason: 'arrested' | 'knocked_out'): void {
    this.busted = true;
    this.paused = true;
    this.releasePointerLock();
    this.lastBustedReason = reason;
    const fineAmount =
      reason === 'arrested'
        ? this.money > 0
          ? Math.min(
              this.money,
              Math.min(600, Math.max(80, Math.round(this.money * 0.2)) + this.wantedStars * 50),
            )
          : 0
        : this.money > 0
          ? Math.min(this.money, Math.min(750, Math.max(100, Math.round(this.money * 0.25))))
          : 0;
    this.money = Math.max(0, this.money - fineAmount);
    this.savePersistence();
    cityAudio.playBusted();
    this.callbacks.onBusted({
      reason,
      fineAmount,
      lostStars: this.wantedStars,
      goesToPrison: reason === 'arrested',
    });
  }

  private addWantedStars(amount: number): void {
    const prev = this.wantedStars;
    this.wantedStars = Math.min(5, this.wantedStars + amount);
    this.evadeTimer = 0;

    if (prev === 0 && this.wantedStars > 0) {
      const hasCruisers = this.vehicles.some((v) => v.role === 'police');
      if (!hasCruisers) {
        this.policeDispatchTimer = this.wantedStars >= 3 ? 6.5 : 8.0;
        this.showSubtitle(
          'Rádio NYPD',
          'Alerta na central! Viaturas despachadas, a caminho da ocorrência!',
          'police',
          4.2,
        );
      }
      if (!this.profileBanner && this.wantedStars >= 2) {
        const align = getKarmaAlignment(this.karma);
        this.profileBanner = {
          title: `Alerta Policial (${this.wantedStars} Estrelas)`,
          detail: 'Seu perfil está sendo monitorado pela NYPD. Despiste ou aperte [R] para se entregar.',
          alignment: align,
          kind: 'crime',
          timeLeft: 4.5,
        };
      }
    }
    if (this.wantedStars > prev) cityAudio.playWantedUp();
  }

  private resolveCollisions(
    x: number,
    z: number,
    radius: number,
  ): { x: number; z: number; hit: boolean } {
    let hit = false;
    const limit = WORLD_HALF + SHORE_MARGIN - 5.5;
    const southLimit = WORLD_HALF + 52;
    let rx = x;
    let rz = z;

    const inManhattan = (px: number, pz: number) =>
      px >= -limit && px <= limit && pz >= -limit && pz <= southLimit;

    const inOuterPlayable = (px: number, pz: number) => {
      if (isInsidePlayableRect(px, pz, BROOKLYN_QUEENS_CONNECTOR)) return true;
      for (const rect of Object.values(PLAYABLE_BOROUGH_BOUNDS)) {
        if (isInsidePlayableRect(px, pz, rect, -6)) return true;
      }
      return false;
    };

    const bridgeHere = getBridgeAt(rx, rz);

    if (bridgeHere) {
      // Keep strictly between bridge guardrails while crossing
      const maxRail = Math.max(1.2, bridgeHere.halfW - 1.15 - Math.min(radius, 1.55));
      if (bridgeHere.axis === 'ew') {
        if (rz > bridgeHere.center + maxRail) {
          rz = bridgeHere.center + maxRail;
          hit = true;
        } else if (rz < bridgeHere.center - maxRail) {
          rz = bridgeHere.center - maxRail;
          hit = true;
        }
      } else {
        if (rx > bridgeHere.center + maxRail) {
          rx = bridgeHere.center + maxRail;
          hit = true;
        } else if (rx < bridgeHere.center - maxRail) {
          rx = bridgeHere.center - maxRail;
          hit = true;
        }
      }
    } else if (!inManhattan(rx, rz) && !inOuterPlayable(rx, rz)) {
      // Clamp smoothly to the shoreline of whichever borough the player/vehicle belongs to
      const b = getOuterBoroughId(rx, rz);
      if (b === 'manhattan') {
        // Allow gliding smoothly off the curved coastal apron onto any drivable bridge mouth (zero snap or side-wall snag!)
        let nearBridgeMouth = false;
        for (const br of DRIVABLE_BRIDGES) {
          if (br.axis === 'ew') {
            const onSide =
              (br.maxCoord > 0 && rx > limit - 10 && rx <= br.maxCoord) ||
              (br.minCoord < 0 && rx < -limit + 10 && rx >= br.minCoord);
            if (onSide && Math.abs(rz - br.center) <= br.halfW + 3.5) {
              nearBridgeMouth = true;
              break;
            }
          } else if (rz < -limit + 10 && rz >= br.minCoord && Math.abs(rx - br.center) <= br.halfW + 3.5) {
            nearBridgeMouth = true;
            break;
          }
        }
        if (!nearBridgeMouth) {
          if (rx < -limit) { rx = -limit; hit = true; }
          if (rx > limit) { rx = limit; hit = true; }
          if (rz < -limit) { rz = -limit; hit = true; }
          if (rz > southLimit) { rz = southLimit; hit = true; }
        }
      } else {
        const rect = PLAYABLE_BOROUGH_BOUNDS[b];
        const pad = 6;
        if (rx < rect.minX + pad) { rx = rect.minX + pad; hit = true; }
        if (rx > rect.maxX - pad) { rx = rect.maxX - pad; hit = true; }
        if (rz < rect.minZ + pad) { rz = rect.minZ + pad; hit = true; }
        if (rz > rect.maxZ - pad) { rz = rect.maxZ - pad; hit = true; }
      }
    }

    if (this.colliderGrid.size > 0) {
      const stamp = ++this.colliderQueryId;
      if (stamp > 2000000000) {
        this.colliderMarks.fill(0);
        this.colliderQueryId = 1;
      }
      const pad = radius + 0.5;
      const minCx = Math.floor((rx - pad) / 64);
      const maxCx = Math.floor((rx + pad) / 64);
      const minCz = Math.floor((rz - pad) / 64);
      const maxCz = Math.floor((rz + pad) / 64);
      const rSq = radius * radius;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const row = (cx + 512) * 1024;
        for (let cz = minCz; cz <= maxCz; cz++) {
          const bucket = this.colliderGrid.get(row + cz + 512);
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) {
            const idx = bucket[j];
            if (this.colliderMarks[idx] === stamp) continue;
            this.colliderMarks[idx] = stamp;
            const b = this.colliders[idx];
            const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
            const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
            const dx = rx - closestX;
            const dz = rz - closestZ;
            const distSq = dx * dx + dz * dz;
            if (distSq < rSq) {
              hit = true;
              const dist = Math.sqrt(distSq);
              if (dist > 0.0001) {
                const push = radius - dist;
                rx += (dx / dist) * push;
                rz += (dz / dist) * push;
              } else {
                const dLeft = Math.abs(rx - b.minX);
                const dRight = Math.abs(b.maxX - rx);
                const dTop = Math.abs(rz - b.minZ);
                const dBot = Math.abs(b.maxZ - rz);
                const minD = Math.min(dLeft, dRight, dTop, dBot);
                if (minD === dLeft) rx = b.minX - radius - 0.1;
                else if (minD === dRight) rx = b.maxX + radius + 0.1;
                else if (minD === dTop) rz = b.minZ - radius - 0.1;
                else rz = b.maxZ + radius + 0.1;
              }
            }
          }
        }
      }
    } else {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (Math.abs(rx - (b.minX + b.maxX) * 0.5) > 55) continue;
        if (Math.abs(rz - (b.minZ + b.maxZ) * 0.5) > 55) continue;

        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          hit = true;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            const dLeft = Math.abs(rx - b.minX);
            const dRight = Math.abs(b.maxX - rx);
            const dTop = Math.abs(rz - b.minZ);
            const dBot = Math.abs(b.maxZ - rz);
            const minD = Math.min(dLeft, dRight, dTop, dBot);
            if (minD === dLeft) rx = b.minX - radius - 0.1;
            else if (minD === dRight) rx = b.maxX + radius + 0.1;
            else if (minD === dTop) rz = b.minZ - radius - 0.1;
            else rz = b.maxZ + radius + 0.1;
          }
        }
      }
    }
    // Central Park Lake water boundary & curved Bow Bridge railings physics!
    const ldx = rx - PARK_LAKE_CX;
    const ldz = rz - PARK_LAKE_CZ;
    const ldist = Math.hypot(ldx, ldz);
    const onBridgeX = Math.abs(ldx) <= PARK_BRIDGE_HALF_SPAN - 0.2;
    const onBridgeZ = Math.abs(ldz) <= PARK_BRIDGE_HALF_W - 0.1;

    if (onBridgeX && onBridgeZ) {
      // Keep pedestrians, cars & bikes inside the bridge iron side railings
      const maxRailOffset = Math.max(0.6, PARK_BRIDGE_HALF_W - 0.22 - Math.min(radius, 1.55));
      if (ldz > maxRailOffset) {
        rz = PARK_LAKE_CZ + maxRailOffset;
        hit = true;
      } else if (ldz < -maxRailOffset) {
        rz = PARK_LAKE_CZ - maxRailOffset;
        hit = true;
      }
    } else if (ldist < PARK_LAKE_RADIUS + radius * 0.65) {
      // Prevent walking or driving straight across the Central Park lake water
      const pushR = PARK_LAKE_RADIUS + radius * 0.65;
      if (ldist > 0.001) {
        rx = PARK_LAKE_CX + (ldx / ldist) * pushR;
        rz = PARK_LAKE_CZ + (ldz / ldist) * pushR;
      } else {
        rz = PARK_LAKE_CZ + pushR;
      }
      hit = true;
    }

    return { x: rx, z: rz, hit };
  }

  private rebuildColliderGrid(): void {
    this.colliderGrid.clear();
    const list = this.colliders;
    this.colliderMarks = new Int32Array(list.length);
    this.colliderQueryId = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const minCx = Math.floor(b.minX / 64);
      const maxCx = Math.floor(b.maxX / 64);
      const minCz = Math.floor(b.minZ / 64);
      const maxCz = Math.floor(b.maxZ / 64);
      for (let cx = minCx; cx <= maxCx; cx++) {
        const row = (cx + 512) * 1024;
        for (let cz = minCz; cz <= maxCz; cz++) {
          const key = row + cz + 512;
          let bucket = this.colliderGrid.get(key);
          if (!bucket) {
            bucket = [];
            this.colliderGrid.set(key, bucket);
          }
          bucket.push(i);
        }
      }
    }
  }

  private isPointBlocked(x: number, z: number, radius: number): boolean {
    if (this.colliderGrid.size > 0) {
      const minCx = Math.floor((x - radius) / 64);
      const maxCx = Math.floor((x + radius) / 64);
      const minCz = Math.floor((z - radius) / 64);
      const maxCz = Math.floor((z + radius) / 64);
      for (let cx = minCx; cx <= maxCx; cx++) {
        const row = (cx + 512) * 1024;
        for (let cz = minCz; cz <= maxCz; cz++) {
          const bucket = this.colliderGrid.get(row + cz + 512);
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) {
            const b = this.colliders[bucket[j]];
            if (
              x > b.minX - radius &&
              x < b.maxX + radius &&
              z > b.minZ - radius &&
              z < b.maxZ + radius
            ) {
              return true;
            }
          }
        }
      }
    } else {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (
          x > b.minX - radius &&
          x < b.maxX + radius &&
          z > b.minZ - radius &&
          z < b.maxZ + radius
        ) {
          return true;
        }
      }
    }
    const ldist = Math.hypot(x - PARK_LAKE_CX, z - PARK_LAKE_CZ);
    const onBridgeX = Math.abs(x - PARK_LAKE_CX) <= PARK_BRIDGE_HALF_SPAN - 0.2;
    const onBridgeZ = Math.abs(z - PARK_LAKE_CZ) <= PARK_BRIDGE_HALF_W - 0.1;
    if (!onBridgeX && !onBridgeZ && ldist < PARK_LAKE_RADIUS + radius) {
      return true;
    }
    return false;
  }

  private findClearSpawnPoint(
    x: number,
    z: number,
    radius: number,
    preferRoad = false,
  ): { x: number; z: number } {
    if (!this.isPointBlocked(x, z, radius)) {
      return { x, z };
    }
    // Spiral outward to find nearest open street/sidewalk/plaza point
    for (const ring of [5, 10, 15, 22, 30, 40, 52]) {
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const tx = x + Math.cos(ang) * ring;
        const tz = z + Math.sin(ang) * ring;
        if (!this.isPointBlocked(tx, tz, radius)) {
          return { x: tx, z: tz };
        }
      }
    }
    // Guaranteed fallback: snap to nearest clear Manhattan avenue/street coordinate (excluding beach rows!)
    if (preferRoad || Math.abs(x) < WORLD_HALF + 20) {
      const validX = ROAD_COORDS.filter((r) => r >= -576 && r <= 576);
      const validZ = ROAD_COORDS.filter((r) => r >= -576 && r <= 448);
      const roadX = validX.reduce((best, r) =>
        Math.abs(r - x) < Math.abs(best - x) ? r : best,
      );
      const roadZ = validZ.reduce((best, r) =>
        Math.abs(r - z) < Math.abs(best - z) ? r : best,
      );
      if (z <= 454 && !this.isPointBlocked(roadX, z, radius)) return { x: roadX, z };
      if (!this.isPointBlocked(x, roadZ, radius)) return { x, z: roadZ };
      if (!this.isPointBlocked(roadX, roadZ, radius)) return { x: roadX, z: roadZ };
    }
    const ej = this.resolveCollisions(x, z, radius + 0.5);
    return { x: ej.x, z: ej.z };
  }

  private updateCamera(dt: number): void {
    if (this.activeCutscene && !this.currentInterior) {
      const cs = this.activeCutscene;
      const shot = cs.shots[cs.shotIndex] ?? cs.shots[0];
      const rawT = Math.min(1, cs.shotElapsed / Math.max(0.1, shot.duration));
      const t = rawT * rawT * (3 - 2 * rawT); // smoothstep cinematic ease
      const yaw = THREE.MathUtils.lerp(shot.startYaw, shot.endYaw, t);
      const dist = shot.dist * (1.08 - t * 0.16);
      const gy = getGroundHeight(shot.focusX, shot.focusZ);
      const cx = shot.focusX + Math.sin(yaw) * dist;
      const cz = shot.focusZ + Math.cos(yaw) * dist;
      const cy = Math.max(gy + 1.4, shot.focusY + shot.height - t * 1.1);
      _v1.set(cx, cy, cz);
      _v2.set(shot.focusX, shot.focusY, shot.focusZ);
      if (Math.abs(this.camera.fov - 48) > 0.25) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 48, 1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }
      // Snappy cut on new shot, smooth dolly inside shot
      const lerpK = cs.shotElapsed < 0.08 ? 0.85 : 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(_v1, lerpK);
      this.camera.lookAt(_v2);
      return;
    }

    if (this.manualCamHoldTimer > 0) {
      this.manualCamHoldTimer = Math.max(0, this.manualCamHoldTimer - dt);
    }

    if (this.keys.has('PageUp')) {
      this.camPitch = Math.max(-0.78, this.camPitch - dt * 1.15);
      this.manualCamHoldTimer = 3.2;
    }
    if (this.keys.has('PageDown')) {
      this.camPitch = Math.min(0.92, this.camPitch + dt * 1.15);
      this.manualCamHoldTimer = 3.2;
    }

    // PS4 right analog stick camera look
    if (Math.abs(this.gamepadLookX) > 0.01 || Math.abs(this.gamepadLookY) > 0.01) {
      const sens = this.getControllerConfig().lookSensitivity;
      const aimFactor = this.isAimingNow() ? 0.58 : 1.0;
      this.camYaw -= this.gamepadLookX * 2.15 * sens * aimFactor * dt;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + this.gamepadLookY * 1.55 * sens * aimFactor * dt,
        -0.78,
        0.92,
      );
      this.manualCamHoldTimer = 2.6;
    }
    if (
      this.settings.freeLookCamera &&
      document.pointerLockElement !== this.renderer.domElement &&
      this.pointerOverCanvas &&
      !this.titleOrbitMode &&
      !this.paused &&
      !this.busted
    ) {
      if (this.mouseViewportX < 0.08) {
        this.camYaw += dt * 1.75;
        this.manualCamHoldTimer = 3.2;
      } else if (this.mouseViewportX > 0.92) {
        this.camYaw -= dt * 1.75;
        this.manualCamHoldTimer = 3.2;
      }
    }

    const tx = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const tz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    const isAiming = this.isAimingNow();
    const pistolReady = !this.activeVehicle && !this.currentInterior && this.pistolEquipped;
    const targetY = this.activeVehicle ? 1.4 : isAiming ? 1.62 : 1.55;
    const groundY = this.currentInterior ? 0 : getGroundHeight(tx, tz);

    const speedRatio = this.activeVehicle
      ? Math.min(1, Math.abs(this.activeVehicle.speed) / 48)
      : 0;
    const isBike = Boolean(this.activeVehicle?.rig.isTwoWheeler);
    const dist =
      (this.currentInterior
        ? 5.4
        : this.activeVehicle
          ? 10.2 + speedRatio * 3.8
          : isAiming
            ? 3.7
            : pistolReady
              ? 5.5
              : 6.6) * (isAiming ? 1.0 : this.camDistScale);

    const targetFov = this.activeVehicle
      ? 62 + speedRatio * (isBike ? 21 : 17)
      : isAiming
        ? 44
        : pistolReady
          ? 54
          : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.25) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-8 * dt));
      this.camera.updateProjectionMatrix();
    }

    const horiz = Math.cos(this.camPitch) * dist;
    const rawCamY = targetY + Math.sin(this.camPitch) * dist + (isAiming ? 0.52 : 1.35);
    const camY = Math.max(groundY + 0.65, rawCamY);
    const lookUpLift = Math.max(0, -this.camPitch) * (dist * (isAiming ? 2.4 : 1.95));

    // Over-the-shoulder right offset so Bob's head never blocks the center crosshair dot!
    const shoulderOffset = isAiming ? 0.78 : pistolReady ? 0.36 : 0;
    const rightX = Math.cos(this.camYaw) * shoulderOffset;
    const rightZ = -Math.sin(this.camYaw) * shoulderOffset;

    // Subtle high-speed rumble on cars & motorcycles at top speed
    const rumbleAmt =
      this.activeVehicle && Math.abs(this.activeVehicle.speed) > 30
        ? Math.min(0.08, (Math.abs(this.activeVehicle.speed) - 30) * 0.0032)
        : 0;
    const rumbleX = rumbleAmt > 0 ? Math.sin(this.elapsed * 44) * rumbleAmt : 0;
    const rumbleY = rumbleAmt > 0 ? Math.cos(this.elapsed * 58) * rumbleAmt : 0;

    _v1.set(
      tx + rightX + Math.sin(this.camYaw) * horiz + rumbleX,
      camY + rumbleY,
      tz + rightZ + Math.cos(this.camYaw) * horiz,
    );
    _v2.set(tx + rightX * 0.85, targetY + lookUpLift, tz + rightZ * 0.85);

    const k = 1 - Math.exp(-(isAiming ? 15 : 10) * dt);
    this.camera.position.lerp(_v1, k);
    this.camera.lookAt(_v2);

    // Ambient floating speed streaks disabled for cleaner visuals & extra FPS
    if (this.speedStreaksMesh.visible) {
      this.speedStreaksMesh.visible = false;
    }
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    spread = 6,
    opts?: {
      gravity?: number;
      size?: number;
      lifeMin?: number;
      lifeSpan?: number;
      vyBase?: number;
    },
  ): void {
    // Low preset disables smoke/spark particles completely for 60 FPS on Intel UHD 620 / GT 730
    if (this.settings.tier === 'low') return;
    const effectiveCount =
      this.settings.tier === 'medium' ? Math.max(1, Math.ceil(count * 0.5)) : count;
    const cap = this.settings.tier === 'medium' ? 48 : 130;
    let active = 0;
    for (const p of this.particles) if (p.active) active++;

    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < effectiveCount; i++) {
      if (active >= cap) break;
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.colorHex = colorHex;
        p.vx = (Math.random() - 0.5) * spread;
        p.vy = (opts?.vyBase ?? 1.2) + Math.random() * (spread * 0.45);
        p.vz = (Math.random() - 0.5) * spread;
        p.maxLife = (opts?.lifeMin ?? 0.45) + Math.random() * (opts?.lifeSpan ?? 0.35);
        p.life = p.maxLife;
        p.gravity = opts?.gravity ?? 7.5;
        p.size = opts?.size ?? 1.0;
        this.particleInstanced.setColorAt(i, _color.setHex(colorHex));
        spawned++;
        active++;
      }
    }
    if (spawned > 0 && this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= p.gravity * dt;

      const lifeT = p.life / p.maxLife;
      const scale = p.gravity < 0 ? p.size * (1.25 - lifeT * 0.55) * Math.min(1, lifeT * 2.5) : p.size * lifeT;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  // ==================== HELPERS & HUD SYNC ====================
  private findNearestVehicle(x: number, z: number, maxDist: number): WorldVehicle | null {
    let best: WorldVehicle | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private findNearestNpc(
    x: number,
    z: number,
    maxDist: number,
    missionOnly = false,
  ): WorldNpc | null {
    let best: WorldNpc | null = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      if (missionOnly && n.role !== 'mission') continue;
      if (n.role === 'cop') continue;
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  private findNearbyPoi(x: number, z: number, maxDist: number) {
    for (const p of CITY_POIS) {
      if (Math.hypot(p.x - x, p.z - z) < maxDist) return p;
    }
    return null;
  }

  private pickFarRoadSpot(
    fromX: number,
    fromZ: number,
    minDist: number,
    maxDist = 520,
  ): { x: number; z: number } {
    const validX = ROAD_COORDS.filter((r) => r >= -576 && r <= 576);
    const validZ = ROAD_COORDS.filter((r) => r >= -576 && r <= 448);
    for (let attempt = 0; attempt < 28; attempt++) {
      const rx = validX[Math.floor(Math.random() * validX.length)];
      const rz = validZ[Math.floor(Math.random() * validZ.length)];
      if (isInsideCentralPark(rx, rz, 6)) continue;
      const d = Math.hypot(rx - fromX, rz - fromZ);
      if (d >= minDist && d <= maxDist) return { x: rx, z: rz };
    }
    return { x: 192, z: -192 };
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.8;
  }

  private syncHud(): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;

    let nearbyPrompt: string | null = null;
    let nearbyActionType: HudSnapshot['nearbyActionType'] = null;
    let canSaveCurrentCar = false;

    const garagePoi = CITY_POIS.find((p) => p.id === 'garage')!;
    const paintPoi = CITY_POIS.find((p) => p.id === 'paint')!;

    if (this.currentInterior && this.interiorBuild) {
      const nearHouseSpot = this.interiorBuild.houseSpots?.find(
        (spot) => Math.hypot(px - spot.x, pz - spot.z) < 3.2,
      );
      const nearPrisonSpot =
        this.currentInterior === 'prison'
          ? this.interiorBuild.prisonSpots?.find(
              (spot) =>
                !this.prisonTasksDone.includes(spot.id) &&
                Math.hypot(px - spot.x, pz - spot.z) < 3.2,
            )
          : undefined;

      if (
        this.currentInterior !== 'prison' &&
        Math.hypot(
          px - this.interiorBuild.exitPos.x,
          pz - this.interiorBuild.exitPos.z,
        ) < 3.4
      ) {
        nearbyPrompt = '[F] Sair pela Porta para Nova York';
        nearbyActionType = 'exit_interior';
      } else if (nearPrisonSpot) {
        nearbyPrompt = nearPrisonSpot.label;
        nearbyActionType = 'prison_task';
      } else if (nearHouseSpot) {
        nearbyPrompt = nearHouseSpot.label;
        nearbyActionType = 'house_prop';
      } else if (
        this.interiorBuild.vaultPos &&
        Math.hypot(
          px - this.interiorBuild.vaultPos.x,
          pz - this.interiorBuild.vaultPos.z,
        ) < 3.8
      ) {
        nearbyPrompt =
          this.bankRobCooldown > 0
            ? `Cofre trancado (${Math.ceil(this.bankRobCooldown)}s)`
            : this.interiorBuild.vaultPos.label;
        nearbyActionType = 'bank_vault';
      } else if (
        !this.currentInterior.startsWith('house_') &&
        Math.hypot(
          px - this.interiorBuild.counterPos.x,
          pz - this.interiorBuild.counterPos.z,
        ) < 4.5
      ) {
        const isRobbable =
          this.currentInterior === 'market' ||
          this.currentInterior === 'burger' ||
          this.currentInterior === 'clothes' ||
          this.currentInterior === 'sports_shop';
        if (isRobbable) {
          const cd = this.shopRobCooldowns.get(this.currentInterior) ?? 0;
          nearbyPrompt =
            cd > 0
              ? `${this.interiorBuild.counterPos.label} · Caixa (${Math.ceil(cd)}s)`
              : `${this.interiorBuild.counterPos.label} · [G] Assaltar Caixa`;
          nearbyActionType = 'rob_register';
        } else {
          nearbyPrompt = this.interiorBuild.counterPos.label;
          nearbyActionType = 'work_counter';
        }
      }
    } else if (this.activeVehicle) {
      if (
        this.activeJob?.type === 'firefighter' &&
        this.activeVehicle.kind === 'firetruck' &&
        Math.hypot(px - this.activeJob.targetX, pz - this.activeJob.targetZ) < 22
      ) {
        nearbyPrompt = '[Espaço / Clique] Lançar Jato de Água!';
        nearbyActionType = 'spray_water';
      } else if (Math.hypot(px - garagePoi.x, pz - garagePoi.z) < 42) {
        canSaveCurrentCar = true;
        nearbyPrompt = '[G] Guardar este veículo na Super Cars Zone';
        nearbyActionType = 'save_garage';
      } else if (Math.hypot(px - paintPoi.x, pz - paintPoi.z) < 12) {
        nearbyPrompt = `[F] Pintar e Limpar Polícia ($${this.getAdjustedPrice(120)})`;
        nearbyActionType = 'paint_shop';
      } else if (Math.hypot(px - CHOP_SHOP_POS.x, pz - CHOP_SHOP_POS.z) < 14) {
        const stolenTag = this.activeVehicle.stolenByPlayer ? ' (+$150 roubado)' : '';
        nearbyPrompt = `[F] Desmanchar ${this.activeVehicle.name}${stolenTag}`;
        nearbyActionType = 'chop_shop';
      }
    } else {
      const nearCashTruck =
        this.cashTruckVehicle &&
        Math.hypot(px - this.cashTruckVehicle.x, pz - this.cashTruckVehicle.z) < 6.8;
      const nearAtm = ATM_SPOTS.find((a) => Math.hypot(px - a.x, pz - a.z) < 3.6);
      const nearRobber = this.npcs.find(
        (n) => n.role === 'robber' && Math.hypot(px - n.x, pz - n.z) < 4.0,
      );
      const nearCar = this.findNearestVehicle(px, pz, 5.0);
      const nearMission = this.findNearestNpc(px, pz, 4.4, true);
      const nearCitizen = this.findNearestNpc(px, pz, 4.4, false);

      const nearSubway = SUBWAY_STATIONS.find((s) => Math.hypot(px - s.x, pz - s.z) < 5.0);
      const nearNewsstand = NEWSSTAND_SPOTS.find((n) => Math.hypot(px - n.x, pz - n.z) < 4.2);
      const nearBusStop = BUS_STOP_SPOTS.find((b) => Math.hypot(px - b.x, pz - b.z) < 4.5);

      if (nearCashTruck) {
        nearbyPrompt = '[F] Assaltar Carro-Forte (+$750–$950)';
        nearbyActionType = 'loot_truck';
      } else if (nearAtm) {
        const cd = this.atmCooldowns.get(nearAtm.id) ?? 0;
        nearbyPrompt =
          cd > 0
            ? `ATM bloqueado (${Math.ceil(cd)}s)`
            : '[F] Arrombar Caixa Eletrônico (+$180–$340)';
        nearbyActionType = 'atm';
      } else if (nearRobber) {
        nearbyPrompt = '[F] Prender Ladrão de Loja (+$250)';
        nearbyActionType = 'arrest_robber';
      } else if (nearCar) {
        nearbyPrompt =
          nearCar.role === 'player_owned'
            ? `[F] Subir/Entrar em ${nearCar.name}`
            : `[F] Roubar ${nearCar.name}`;
        nearbyActionType = 'enter_car';
      } else if (nearMission) {
        nearbyPrompt = `[F / T] Falar com ${nearMission.name}`;
        nearbyActionType = 'talk_npc';
      } else if (nearSubway) {
        nearbyPrompt = `[F] Metrô ${nearSubway.name} ($${this.getAdjustedPrice(15)})`;
        nearbyActionType = 'subway';
      } else if (nearNewsstand) {
        nearbyPrompt = `[F] Ler Jornal na ${nearNewsstand.label} ($5)`;
        nearbyActionType = 'newsstand';
      } else if (nearBusStop) {
        nearbyPrompt = `[F] Pegar Ônibus em ${nearBusStop.label} ($${this.getAdjustedPrice(10)})`;
        nearbyActionType = 'bus_stop';
      } else {
        const poi = this.findNearbyPoi(px, pz, 9.5);
        if (poi) {
          if (poi.interiorId) {
            if (poi.id.startsWith('house_')) {
              const isMine = poi.interiorId === this.activeHomeId;
              nearbyPrompt = isMine
                ? `[F] Entrar na Sua Casa (${poi.label})`
                : `[F] Comprar ${poi.label} (Casa à Venda)`;
              nearbyActionType = 'house';
            } else {
              nearbyPrompt = `[F] Entrar pela Porta Aberta: ${poi.label}`;
              nearbyActionType =
                poi.interiorId === 'burger'
                  ? 'burger_shop'
                  : poi.interiorId === 'clothes'
                    ? 'clothes_shop'
                    : poi.interiorId === 'dealer'
                      ? 'dealer'
                      : poi.interiorId === 'market'
                        ? 'market_shop'
                        : poi.interiorId === 'sports_shop'
                          ? 'sports_shop'
                          : poi.interiorId === 'gun_shop'
                            ? 'gun_shop'
                            : poi.interiorId === 'bank'
                              ? 'bank'
                              : poi.interiorId === 'garage'
                                ? 'save_garage'
                                : poi.interiorId === 'police_station'
                                  ? 'police_station'
                                  : 'fire_station';
            }
          } else if (poi.id.startsWith('job_')) {
            nearbyPrompt = '[F] Pegar Emprego na Cidade';
            nearbyActionType = 'job_board';
          } else if (poi.id === 'paint') {
            nearbyPrompt = 'Oficina Pay & Spray (Traga um veículo)';
          } else if (poi.id === 'beach') {
            nearbyPrompt = 'Praia & Calçadão Coney de NYC';
          }
        } else if (nearCitizen) {
          nearbyPrompt = `[T] Falar com ${nearCitizen.name} (Desconhecido)`;
          nearbyActionType = 'talk_npc';
        }
      }
    }

    const blips: MinimapBlip[] = [];
    for (const poi of CITY_POIS) {
      if (poi.id === 'beach') continue;
      blips.push({
        x: poi.x,
        z: poi.z,
        label: poi.id.startsWith('house_')
          ? poi.interiorId === this.activeHomeId
            ? `${poi.label} (Sua Casa)`
            : `${poi.label} (À Venda)`
          : poi.label,
        kind:
          poi.id === 'garage'
            ? 'garage'
            : poi.id === 'dealer'
              ? 'dealer'
              : poi.interiorId === 'clothes'
                ? 'clothes'
                : poi.interiorId === 'burger'
                  ? 'burger'
                  : poi.id === 'market'
                    ? 'market'
                    : poi.id === 'sports_shop'
                      ? 'sports_shop'
                      : poi.id === 'gun_shop'
                        ? 'gun_shop'
                        : poi.id.startsWith('house_')
                          ? 'house'
                          : poi.id === 'bank'
                            ? 'bank'
                            : poi.interiorId === 'police_station'
                              ? 'police_station'
                              : poi.id === 'fire_station'
                                ? 'fire_station'
                                : poi.id === 'paint'
                                  ? 'paint'
                                  : poi.id === 'chop_shop'
                                    ? 'chop_shop'
                                    : 'job',
      });
    }
    for (const atm of ATM_SPOTS) {
      if ((this.atmCooldowns.get(atm.id) ?? 0) <= 0) {
        blips.push({ x: atm.x, z: atm.z, kind: 'atm', label: atm.label });
      }
    }
    if (this.cashTruckVehicle) {
      blips.push({
        x: this.cashTruckVehicle.x,
        z: this.cashTruckVehicle.z,
        kind: 'cash_truck',
        label: 'Carro-Forte de Dinheiro!',
      });
    }
    for (const sub of SUBWAY_STATIONS) {
      blips.push({ x: sub.x, z: sub.z, kind: 'subway', label: `Metrô ${sub.name}` });
    }
    for (const n of this.npcs) {
      if (n.role === 'robber') {
        blips.push({
          x: n.x,
          z: n.z,
          kind: 'robber',
          label: `Ladrão (${n.robberTargetShop ?? 'Loja'})`,
        });
      }
    }
    if (!this.activeJob) {
      for (const npc of this.npcs) {
        if (
          npc.role === 'mission' &&
          npc.missionId &&
          (npc.missionId === 'mission_rosa' ||
            npc.missionId === 'mission_marco' ||
            npc.missionId === 'mission_maicon' ||
            npc.missionId === 'mission_blake' ||
            npc.missionId === 'mission_luigi' ||
            npc.missionId === 'mission_leo' ||
            npc.missionId === 'mission_tony' ||
            npc.missionId === 'mission_maya' ||
            npc.missionId === 'mission_diego' ||
            npc.missionId === 'mission_nina' ||
            npc.missionId === 'mission_sam')
        ) {
          blips.push({
            x: npc.x,
            z: npc.z,
            kind: 'mission_giver',
            icon: npc.missionId === 'mission_rosa' ? 'flower' : undefined,
            label: npc.name,
          });
        }
      }
    }
    if (this.activeJob) {
      blips.push({
        x: this.activeJob.targetX,
        z: this.activeJob.targetZ,
        kind: 'mission',
        icon: this.activeJob.missionIcon,
        label: this.activeJob.targetLabel,
      });
    }
    if (!this.storyCompleted) {
      const snap = this.getCurrentStorySnapshot(px, pz);
      blips.push({
        x: snap.targetX,
        z: snap.targetZ,
        kind: 'story',
        label: `História · ${snap.targetLabel}`,
      });
      for (const n of this.npcs) {
        if (n.role === 'mission_enemy') {
          blips.push({ x: n.x, z: n.z, kind: 'enemy', label: n.name });
        } else if (n.role === 'mission_ally') {
          blips.push({ x: n.x, z: n.z, kind: 'ally', label: 'Parceiro' });
        }
      }
      if (this.storyTargetVehicle) {
        blips.push({
          x: this.storyTargetVehicle.x,
          z: this.storyTargetVehicle.z,
          kind: this.storyTargetVehicle.role === 'story_ally' ? 'ally' : 'target_car',
          label: this.storyTargetVehicle.role === 'story_ally' ? 'Chefe' : 'Alvo',
        });
      }
      for (const ec of this.storyEscortCars) {
        blips.push({ x: ec.x, z: ec.z, kind: ec.role === 'story_racer' ? 'enemy' : 'target_car', label: ec.role === 'story_racer' ? 'Rival' : undefined });
      }
      if (this.storyStage === 1) {
        const activeCh = STORY_CHAPTERS[Math.min(this.storyChapterIndex, STORY_CHAPTERS.length - 1)];
        if (activeCh.type === 'race') {
          const wps = activeCh.extraTargets ?? [activeCh.finish];
          for (let wi = this.storyRaceCheckpoint + 1; wi < wps.length; wi++) {
            blips.push({
              x: wps[wi].x,
              z: wps[wi].z,
              kind: wi === wps.length - 1 ? 'mission' : 'gps',
              label: wps[wi].label,
            });
          }
        }
      }
      for (const p of this.storyProps) {
        if (!p.done && (p.kind === 'bomb_car' || p.kind === 'antenna' || p.kind === 'computer' || p.kind === 'briefcase' || p.kind === 'vault')) {
          blips.push({ x: p.x, z: p.z, kind: 'bomb', label: p.label });
        }
      }
    }
    if (this.gpsWaypoint) {
      blips.push({
        x: this.gpsWaypoint.x,
        z: this.gpsWaypoint.z,
        kind: 'gps',
      });
    }
    if (this.wantedStars > 0) {
      for (const v of this.vehicles) {
        if (v.role === 'police') blips.push({ x: v.x, z: v.z, kind: 'police' });
      }
      for (const n of this.npcs) {
        if (n.role === 'cop') blips.push({ x: n.x, z: n.z, kind: 'police' });
      }
    }

    const houseTitle = this.currentInterior
      ? HOUSE_CATALOG.find((h) => h.id === this.currentInterior)?.name
      : undefined;
    const districtLabel = this.currentInterior
      ? houseTitle
        ? `Casa · ${houseTitle}`
        : (
            {
              burger: "Interior · Mc'Junior's Burgers",
              clothes: 'Interior · Loja de Roupas 5ª Av',
              dealer: 'Interior · Concessionária NYC',
              market: 'Interior · Mercado 24H NYC',
              sports_shop: 'Interior · Esportes & Tech',
              gun_shop: 'Interior · Loja de Armas NYC',
              bank: 'Interior · Banco de Nova York',
              garage: 'Interior · Super Cars Zone',
              prison: 'Prisão Estadual de Nova York',
              police_station: 'Interior · Delegacia NYPD',
              fire_station: 'Interior · Bombeiros FDNY',
            } as Partial<Record<InteriorId, string>>
          )[this.currentInterior] ?? 'Interior de NYC'
      : getDistrictName(px, pz);

    const timeInfo = this.getTimeOfDayInfo();

    this.callbacks.onHudUpdate({
      money: this.money,
      hp: this.bobHp,
      maxHp: this.bobMaxHp,
      armor: this.armor,
      hasPistol: this.hasPistol || this.activeJob?.type === 'police_duty',
      pistolEquipped: this.pistolEquipped,
      hasSprintBoots: this.hasSprintBoots,
      hasPoliceScanner: this.hasPoliceScanner,
      ownedHouses: [...this.ownedHouses],
      activeHomeId: this.activeHomeId,
      prisonTasksDone: [...this.prisonTasksDone],
      activeRobberLabel: this.activeRobberLabel,
      wantedStars: this.wantedStars,
      policeDispatchEta: Math.ceil(this.policeDispatchTimer),
      policeInSight: this.policeInSight,
      evadeProgress: Math.min(1, this.evadeTimer / 5.5),
      karma: this.karma,
      alignment: getKarmaAlignment(this.karma),
      killsCount: this.killsCount,
      inVehicle: !!this.activeVehicle,
      currentInterior: this.currentInterior,
      vehicleName: this.activeVehicle?.name ?? 'A Pé',
      vehicleKind: this.activeVehicle?.kind ?? null,
      vehicleHp: this.activeVehicle
        ? Math.round((this.activeVehicle.hp / this.activeVehicle.maxHp) * 100)
        : 100,
      speedKmh: this.activeVehicle
        ? Math.round(Math.abs(this.activeVehicle.speed) * 3.1)
        : 0,
      canSaveCurrentCar,
      nearbyPrompt,
      nearbyActionType,
      activeJob: this.activeJob ? { ...this.activeJob } : null,
      gpsTargetLabel: this.gpsWaypoint?.label ?? null,
      districtName: districtLabel,
      timeOfDayLabel: timeInfo.label,
      isNight: timeInfo.isNight,
      playerX: this.currentInterior ? this.outdoorSave.x : px,
      playerZ: this.currentInterior ? this.outdoorSave.z : pz,
      playerYaw: this.activeVehicle ? this.activeVehicle.yaw : this.bobYaw,
      blips,
      toastMessage: this.toastMessage,
      profileBanner: this.profileBanner ? { ...this.profileBanner } : null,
      subtitle: this.subtitle ? { ...this.subtitle } : null,
      streetChatTarget: this.streetChatTarget ? { ...this.streetChatTarget } : null,
      completedMissions: [...this.completedMissions],
      story: this.getCurrentStorySnapshot(
        this.currentInterior ? this.outdoorSave.x : px,
        this.currentInterior ? this.outdoorSave.z : pz,
      ),
      cutscene: this.activeCutscene
        ? (() => {
            const shot = this.activeCutscene.shots[this.activeCutscene.shotIndex] ?? this.activeCutscene.shots[0];
            return {
              title: this.activeCutscene.title,
              chapterLabel: this.activeCutscene.chapterLabel,
              speaker: shot.speaker,
              text: shot.text,
              tone: shot.tone,
              shotIndex: this.activeCutscene.shotIndex,
              shotCount: this.activeCutscene.shots.length,
              progress: Math.min(1, this.activeCutscene.totalElapsed / Math.max(0.1, this.activeCutscene.totalDuration)),
              objectiveHint: this.activeCutscene.objectiveHint,
              reward: this.activeCutscene.reward,
              difficulty: this.activeCutscene.difficulty,
            };
          })()
        : null,
      isAiming: this.isAimingNow(),
      aimOnTarget: this.aimOnTarget,
      aimHitmarker: this.aimHitmarker,
      aimSpread: this.aimSpread,
      aimDistanceM: this.aimDistanceM,
      borderBlurAlpha: this.borderBlurAlpha,
      borderReturnLabel: this.borderReturnLabel,
    });
  }

  private updateBoroughBorderReturn(dt: number): void {
    if (this.borderReturnCooldown > 0) this.borderReturnCooldown -= dt;

    if (this.borderReturnPhase === 'out') {
      this.borderBlurAlpha = Math.min(1, this.borderBlurAlpha + dt * 2.5);
      if (this.borderBlurAlpha >= 1 && this.borderReturnDest) {
        const dest = this.borderReturnDest;
        const gy = getGroundHeight(dest.x, dest.z);
        if (this.activeVehicle) {
          this.activeVehicle.x = dest.x;
          this.activeVehicle.z = dest.z;
          this.activeVehicle.yaw = dest.yaw;
          this.activeVehicle.speed = Math.min(6, Math.abs(this.activeVehicle.speed) * 0.25);
          this.activeVehicle.rig.root.position.set(dest.x, gy, dest.z);
          this.activeVehicle.rig.root.rotation.y = dest.yaw;
          this.bobX = dest.x;
          this.bobZ = dest.z;
          this.bobYaw = dest.yaw;
        } else {
          this.bobX = dest.x;
          this.bobZ = dest.z;
          this.bobYaw = dest.yaw;
          this.bobRig.root.position.set(dest.x, gy, dest.z);
          this.bobRig.root.rotation.y = dest.yaw;
        }
        this.borderReturnPhase = 'in';
        this.borderReturnCooldown = 2.6;
        this.cityBuild?.updateStreaming(dest.x, dest.z, this.getStreamRadius(), 2, 0, 0, 0);
      }
      return;
    }

    if (this.borderReturnPhase === 'in') {
      this.borderBlurAlpha = Math.max(0, this.borderBlurAlpha - dt * 1.9);
      if (this.borderBlurAlpha <= 0.01) {
        this.borderBlurAlpha = 0;
        this.borderReturnPhase = 'idle';
        this.borderReturnLabel = null;
        this.borderReturnDest = null;
      }
      return;
    }

    if (this.currentInterior || this.borderReturnCooldown > 0 || this.activeCutscene) return;
    const px = this.activeVehicle ? this.activeVehicle.x : this.bobX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.bobZ;
    if (getBridgeAt(px, pz) || isInsidePlayableRect(px, pz, BROOKLYN_QUEENS_CONNECTOR, 8)) return;

    const entrances: Record<Exclude<ReturnType<typeof getOuterBoroughId>, 'manhattan'>, { x: number; z: number; yaw: number; label: string }> = {
      brooklyn: { x: 992, z: 64, yaw: Math.PI / 2, label: 'Brooklyn' },
      queens: { x: 992, z: -384, yaw: Math.PI / 2, label: 'Queens' },
      bronx: { x: 0, z: -992, yaw: Math.PI, label: 'Bronx' },
      staten_island: { x: -992, z: 320, yaw: -Math.PI / 2, label: 'Staten Island' },
    };

    const bid = getOuterBoroughId(px, pz);
    if (bid === 'manhattan') return;
    const rect = PLAYABLE_BOROUGH_BOUNDS[bid];
    if (!isInsidePlayableRect(px, pz, rect, 2)) return;

    const edgePad = 11;
    const nearEast = px > rect.maxX - edgePad;
    const nearWest = px < rect.minX + edgePad && bid !== 'brooklyn' && bid !== 'queens';
    const nearNorth = pz < rect.minZ + edgePad && bid !== 'brooklyn' && bid !== 'queens';
    const nearSouth = pz > rect.maxZ - edgePad && bid !== 'bronx';
    // Also trigger if hugging the extreme ocean edge opposite the Manhattan bridge mouth
    const hitHardEdge =
      (bid === 'brooklyn' && (nearEast || pz > rect.maxZ - edgePad)) ||
      (bid === 'queens' && (nearEast || pz < rect.minZ + edgePad)) ||
      (bid === 'bronx' && (px < rect.minX + edgePad || px > rect.maxX - edgePad || pz < rect.minZ + edgePad)) ||
      (bid === 'staten_island' && (px < rect.minX + edgePad || pz < rect.minZ + edgePad || pz > rect.maxZ - edgePad));
    void nearWest;
    void nearNorth;
    void nearSouth;

    if (hitHardEdge) {
      this.borderReturnDest = entrances[bid];
      this.borderReturnLabel = `Limite de ${entrances[bid].label} · Voltando à entrada`;
      this.borderReturnPhase = 'out';
    }
  }

  private syncMetrics(): void {
    let sum = 0;
    for (let i = 0; i < this.ftFilled; i++) sum += this.frameTimes[i];
    const avgMs = this.ftFilled > 0 ? sum / this.ftFilled : 16.6;
    const info = this.renderer.info.render;

    this.callbacks.onMetricsUpdate({
      fps: Math.min(240, Math.round(1000 / Math.max(1, avgMs))),
      frameTimeMs: Math.round(avgMs * 10) / 10,
      drawCalls: info.calls,
      triangles: info.triangles,
      activeScale: Math.round(this.renderer.getPixelRatio() * 100),
    });
  }
}

export { BURGER_MENU, SHOP_GEAR_CATALOG };
