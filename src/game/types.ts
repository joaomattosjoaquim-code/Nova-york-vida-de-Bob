export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'BUSTED';

export type GraphicsTier = 'low' | 'medium' | 'high';

export type SubtitleSize = 'small' | 'medium' | 'large';

export type VisualFilter =
  | 'off'
  | 'cinema'
  | 'golden'
  | 'natural'
  | 'neon'
  | 'cold'
  | 'vintage';

export type InputMode = 'auto' | 'keyboard' | 'controller';

export type ControllerSpeakerMode = 'headset' | 'controller' | 'both';

export type ControllerAction =
  | 'interact'
  | 'sprint'
  | 'jump'
  | 'melee'
  | 'weaponToggle'
  | 'aim'
  | 'fire'
  | 'accelerate'
  | 'brake'
  | 'handbrake'
  | 'horn'
  | 'surrender'
  | 'garageOrRob'
  | 'talk'
  | 'map'
  | 'pause'
  | 'cameraToggle'
  | 'lookBehind';

export interface ControllerConfig {
  mode: InputMode;
  deadzone: number; // 0.05 to 0.35
  lookSensitivity: number; // 0.5 to 2.5
  invertY: boolean;
  vibration: boolean;
  swapSticks?: boolean;
  dpadMove?: boolean;
  invertMoveY?: boolean;
  speakerMode?: ControllerSpeakerMode;
  speakerDeviceId?: string;
  speakerVolume?: number; // 0 to 2 (dedicated police/alerts volume)
  vibrationStrength?: number; // 0.1 to 1.0 (weak to strong rumble)
  bindings: Record<ControllerAction, number>;
}

export interface GraphicsSettings {
  tier: GraphicsTier;
  resolutionScale: number; // 0.7 to 1.4
  showFps: boolean;
  soundEnabled: boolean;
  volume: number;
  freeLookCamera: boolean;
  subtitleSize: SubtitleSize;
  exposure: number; // 0.65 to 1.65 multiplier on scene tone-mapping exposure
  fpsLimit: number; // 0 = unlimited, or 30/60/90/120/144
  visualFilter?: VisualFilter;
  bloomEnabled?: boolean;
  viewOnlyCulling?: boolean;
  controller?: ControllerConfig;
}

export type VehicleKind =
  | 'taxi'
  | 'hatch'
  | 'sedan'
  | 'sports'
  | 'convertible'
  | 'suv'
  | 'muscle'
  | 'van'
  | 'bus'
  | 'police'
  | 'firetruck'
  | 'motorcycle'
  | 'scooter';

export interface VehicleCatalogItem {
  kind: VehicleKind;
  name: string;
  price: number;
  maxSpeed: number;
  accel: number;
  handling: number;
  colorHex: number;
  colorLabel: string;
  description: string;
}

export interface OutfitItem {
  id: string;
  name: string;
  price: number;
  jacketColor: number;
  shirtColor: number;
  pantsColor: number;
  capColor: number;
  hasCap: boolean;
  jerseyStripe?: boolean;
  description: string;
}

export type PlayerHairStyle =
  | 'quiff'
  | 'buzz'
  | 'bald'
  | 'mohawk'
  | 'bob'
  | 'dreads'
  | 'afro'
  | 'long'
  | 'ponytail';

export interface HaircutItem {
  id: PlayerHairStyle;
  name: string;
  price: number;
  description: string;
}

export interface HairColorItem {
  id: string;
  name: string;
  hex: number;
}

export interface GarageCar {
  id: string;
  kind: VehicleKind;
  name: string;
  colorHex: number;
  acquiredVia: 'roubado' | 'comprado' | 'inicial';
}

export type JobType =
  | 'delivery'
  | 'taxi'
  | 'cargo'
  | 'bus'
  | 'police_duty'
  | 'firefighter'
  | 'burger_shift'
  | 'paramedic'
  | 'security_vip'
  | 'tourist_guide'
  | 'trash_collector'
  | 'street_race';

export type HouseId =
  | 'house_hudson'
  | 'house_brooklyn'
  | 'house_manhattan'
  | 'house_beach'
  | 'house_bk_brownstone'
  | 'house_queens_villa'
  | 'house_bronx_loft'
  | 'house_staten_cottage';

export interface HouseCatalogItem {
  id: HouseId;
  name: string;
  district: string;
  price: number;
  x: number;
  z: number;
  doorZ: number;
  wallColor: number;
  roofColor: number;
  description: string;
}

export interface GunShopItem {
  id: 'pistol_9mm' | 'bulletproof_vest';
  name: string;
  price: number;
  description: string;
}

export type PrisonTaskId =
  | 'kitchen_meal'
  | 'clean_cafeteria'
  | 'laundry_sort'
  | 'gym_workout'
  | 'maintenance_panel';

export type InteriorId =
  | 'burger'
  | 'clothes'
  | 'dealer'
  | 'police_station'
  | 'fire_station'
  | 'market'
  | 'sports_shop'
  | 'bank'
  | 'garage'
  | 'gun_shop'
  | 'prison'
  | HouseId;

export type CityMenuTab =
  | 'jobs'
  | 'houses'
  | 'gun_shop'
  | 'burger'
  | 'clothes'
  | 'market'
  | 'sports_shop'
  | 'garage'
  | 'dealer';

export interface ActiveJob {
  type: JobType;
  title: string;
  stage: 'pickup' | 'dropoff' | 'extinguish' | 'intercept' | 'counter';
  targetX: number;
  targetZ: number;
  targetLabel: string;
  reward: number;
  timeLeft: number;
  progress?: number;
  goal?: number;
  missionIcon?: 'flower';
  nextTarget?: { x: number; z: number; label: string };
}

export interface BurgerMenuItem {
  id: string;
  name: string;
  price: number;
  heal: number;
  description: string;
}

export interface ShopGearItem {
  id: string;
  store: 'market' | 'sports_shop';
  name: string;
  price: number;
  effect: 'heal_full' | 'armor_50' | 'armor_100' | 'energy_heal' | 'sprint_boots' | 'police_scanner';
  description: string;
}

export interface SubtitleMessage {
  speaker: string;
  text: string;
  tone: 'neutral' | 'friendly' | 'hostile' | 'police';
  timeLeft: number;
}

export interface CutsceneSnapshot {
  title: string;
  chapterLabel?: string;
  speaker: string;
  text: string;
  tone: SubtitleMessage['tone'];
  shotIndex?: number;
  shotCount?: number;
  progress?: number;
  objectiveHint?: string;
  reward?: number;
  difficulty?: number;
}

export interface StreetChatChoice {
  npcId: string;
  npcName: string;
  personality: NpcPersonality;
  turnCount: number;
  lastTopic?: string;
}

export interface DialogueSession {
  speakerName: string;
  speakerRole: string;
  lines: string[];
  extraLines?: string[];
  lineIndex: number;
  missionOffer?: {
    id: string;
    title: string;
    description: string;
    jobType: JobType;
    reward: number;
    karmaGain: number;
    missionIcon?: 'flower';
    fixedPickup?: { x: number; z: number; label: string };
    fixedTarget?: { x: number; z: number; label: string };
  };
  shopAction?: {
    label: string;
    tab: CityMenuTab;
  };
  bankRobAction?: {
    label: string;
  };
  prisonBailAction?: {
    label: string;
  };
}

export interface SubwayStationInfo {
  id: string;
  name: string;
  x: number;
  z: number;
}

export type KarmaAlignment = 'Vilão' | 'Suspeito' | 'Cidadão' | 'Herói de NYC';

export type NpcPersonality =
  | 'friendly'
  | 'hurried'
  | 'athlete'
  | 'tough'
  | 'timid'
  | 'beachgoer';

export interface ProfileBanner {
  title: string;
  detail: string;
  alignment: KarmaAlignment;
  kind: 'crime' | 'good';
  timeLeft: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind:
    | 'police'
    | 'job'
    | 'garage'
    | 'dealer'
    | 'paint'
    | 'clothes'
    | 'burger'
    | 'police_station'
    | 'fire_station'
    | 'market'
    | 'sports_shop'
    | 'gun_shop'
    | 'bank'
    | 'pizza'
    | 'cafe'
    | 'house'
    | 'robber'
    | 'gps'
    | 'mission'
    | 'mission_giver'
    | 'subway'
    | 'atm'
    | 'chop_shop'
    | 'cash_truck'
    | 'story'
    | 'enemy'
    | 'target_car'
    | 'ally'
    | 'bomb';
  icon?: 'flower';
  label?: string;
}

export interface StoryLiveStatus {
  label: string;
  current?: number;
  goal?: number;
  timeLeft?: number;
  targetHpPct?: number;
  targetLabel?: string;
  wave?: number;
  totalWaves?: number;
  racePos?: number;
}

export interface StoryProgressSnapshot {
  chapterIndex: number; // 0..39 (or 40 when done)
  totalChapters: number;
  chapterNumber: number; // 1..5
  chapterMissionNumber: number; // 1..8
  difficulty: number; // 1..5
  stage: 0 | 1; // 0 = reach start / trigger, 1 = active mission objective
  completed: boolean;
  act: string;
  title: string;
  objective: string;
  targetX: number;
  targetZ: number;
  targetLabel: string;
  reward: number;
  distanceM: number;
  elapsedSec: number;
  live?: StoryLiveStatus;
}

export interface HudSnapshot {
  money: number;
  hp: number;
  maxHp: number;
  armor: number;
  hasPistol: boolean;
  pistolEquipped: boolean;
  hasSprintBoots: boolean;
  hasPoliceScanner: boolean;
  ownedHouses: HouseId[];
  activeHomeId: HouseId;
  prisonTasksDone: PrisonTaskId[];
  activeRobberLabel: string | null;
  wantedStars: number;
  policeDispatchEta: number;
  policeInSight: boolean;
  evadeProgress: number;
  karma: number;
  alignment: KarmaAlignment;
  killsCount: number;
  inVehicle: boolean;
  currentInterior: InteriorId | null;
  vehicleName: string;
  vehicleKind: VehicleKind | null;
  vehicleHp: number;
  speedKmh: number;
  canSaveCurrentCar: boolean;
  nearbyPrompt: string | null;
  nearbyActionType:
    | 'enter_car'
    | 'save_garage'
    | 'paint_shop'
    | 'dealer'
    | 'clothes_shop'
    | 'burger_shop'
    | 'market_shop'
    | 'sports_shop'
    | 'gun_shop'
    | 'house'
    | 'bank'
    | 'bank_vault'
    | 'police_station'
    | 'fire_station'
    | 'job_board'
    | 'talk_npc'
    | 'arrest_robber'
    | 'prison_task'
    | 'house_prop'
    | 'exit_interior'
    | 'work_counter'
    | 'spray_water'
    | 'newsstand'
    | 'bus_stop'
    | 'subway'
    | 'pizza_stand'
    | 'cafe_stand'
    | 'atm'
    | 'chop_shop'
    | 'rob_register'
    | 'loot_truck'
    | null;
  activeJob: ActiveJob | null;
  gpsTargetLabel: string | null;
  districtName: string;
  timeOfDayLabel: string;
  isNight: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  toastMessage: string | null;
  profileBanner: ProfileBanner | null;
  subtitle: SubtitleMessage | null;
  streetChatTarget: StreetChatChoice | null;
  completedMissions: string[];
  story: StoryProgressSnapshot;
  cutscene: CutsceneSnapshot | null;
  isAiming?: boolean;
  aimOnTarget?: boolean;
  aimHitmarker?: number;
  aimSpread?: number;
  aimDistanceM?: number | null;
  borderBlurAlpha?: number;
  borderReturnLabel?: string | null;
}

export interface PerformanceMetrics {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  activeScale: number;
}

export interface BustedInfo {
  reason: 'arrested' | 'knocked_out' | 'surrendered';
  fineAmount: number;
  lostStars: number;
  goesToPrison?: boolean;
}
