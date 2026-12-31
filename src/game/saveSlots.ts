import { STORY_CHAPTERS } from './story';
import { GarageCar, HouseId, PlayerHairStyle } from './types';

export type SaveSlotId = 1 | 2 | 3;

export const NEW_GAME_START_MONEY = 150;
export const SAVE_SLOT_IDS: SaveSlotId[] = [1, 2, 3];

const SLOTS_STORAGE_KEY = 'ny_bob_save_slots_v1';
const ACTIVE_SLOT_STORAGE_KEY = 'ny_bob_active_slot_v1';

// Legacy single-save keys (migrated once into Slot 1 if present)
const LEGACY_KEYS = {
  garage: 'ny_bob_garage_v2',
  money: 'ny_bob_money_v2',
  karma: 'ny_bob_karma_v2',
  outfits: 'ny_bob_outfits_v2',
  activeOutfit: 'ny_bob_active_outfit_v2',
  missions: 'ny_bob_missions_v1',
  gear: 'ny_bob_gear_v1',
  houses: 'ny_bob_houses_v1',
  activeHome: 'ny_bob_active_home_v1',
  pistol: 'ny_bob_pistol_v1',
  story: 'ny_bob_story_v1',
};

export interface SaveSlotData {
  slotId: SaveSlotId;
  money: number;
  karma: number;
  killsCount: number;
  activeOutfitId: string;
  ownedOutfits: string[];
  hairStyle?: PlayerHairStyle;
  hairColor?: number;
  completedMissions: string[];
  ownedHouses: HouseId[];
  activeHomeId: HouseId;
  hasPistol: boolean;
  armor: number;
  hasSprintBoots: boolean;
  hasPoliceScanner: boolean;
  garage: GarageCar[];
  story: {
    chapterIndex: number;
    stage: 0 | 1;
    completed: boolean;
    elapsedSec: number;
  };
  updatedAt: number;
}

export type SaveSlotsMap = Record<SaveSlotId, SaveSlotData | null>;

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  empty: boolean;
  isActive: boolean;
  money: number;
  karma: number;
  alignment: 'Vilão' | 'Suspeito' | 'Cidadão' | 'Herói de NYC';
  chapterNumber: number;
  chapterMissionNumber: number;
  missionTitle: string;
  storyChapterIndex: number;
  storyCompleted: boolean;
  completedMissionsCount: number;
  garageCount: number;
  elapsedSec: number;
  updatedAt: number;
}

export function getAlignmentForKarma(
  karma: number,
): 'Vilão' | 'Suspeito' | 'Cidadão' | 'Herói de NYC' {
  if (karma <= -25) return 'Vilão';
  if (karma < 10) return 'Suspeito';
  if (karma >= 50) return 'Herói de NYC';
  return 'Cidadão';
}

export function createStarterGarage(): GarageCar[] {
  return [
    {
      id: 'starter-sedan',
      kind: 'sedan',
      name: 'Liberty Sedã do Bob',
      colorHex: 0x3b82f6,
      acquiredVia: 'inicial',
    },
  ];
}

export function createDefaultSaveSlot(slotId: SaveSlotId): SaveSlotData {
  return {
    slotId,
    money: NEW_GAME_START_MONEY,
    karma: 20,
    killsCount: 0,
    activeOutfitId: 'bob_classic',
    ownedOutfits: ['bob_classic'],
    hairStyle: 'quiff',
    hairColor: 0x1c1613,
    completedMissions: [],
    ownedHouses: ['house_hudson'],
    activeHomeId: 'house_hudson',
    hasPistol: false,
    armor: 0,
    hasSprintBoots: false,
    hasPoliceScanner: false,
    garage: createStarterGarage(),
    story: {
      chapterIndex: 0,
      stage: 0,
      completed: false,
      elapsedSec: 0,
    },
    updatedAt: Date.now(),
  };
}

function emptyMap(): SaveSlotsMap {
  return { 1: null, 2: null, 3: null };
}

function sanitizeSlot(slotId: SaveSlotId, raw: unknown): SaveSlotData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SaveSlotData>;
  const money =
    typeof obj.money === 'number' && Number.isFinite(obj.money)
      ? Math.max(0, Math.floor(obj.money))
      : NEW_GAME_START_MONEY;
  const karma =
    typeof obj.karma === 'number' && Number.isFinite(obj.karma)
      ? Math.max(-100, Math.min(100, Math.floor(obj.karma)))
      : 20;
  const killsCount =
    typeof obj.killsCount === 'number' && Number.isFinite(obj.killsCount)
      ? Math.max(0, Math.floor(obj.killsCount))
      : 0;
  const ownedOutfits =
    Array.isArray(obj.ownedOutfits) && obj.ownedOutfits.length > 0
      ? obj.ownedOutfits.filter((o): o is string => typeof o === 'string')
      : ['bob_classic'];
  const activeOutfitId =
    typeof obj.activeOutfitId === 'string' && obj.activeOutfitId.length > 0
      ? obj.activeOutfitId
      : ownedOutfits[0];
  const completedMissions = Array.isArray(obj.completedMissions)
    ? obj.completedMissions.filter((m): m is string => typeof m === 'string')
    : [];
  const activeHomeId: HouseId =
    typeof obj.activeHomeId === 'string' && obj.activeHomeId.length > 0
      ? (obj.activeHomeId as HouseId)
      : 'house_hudson';
  const ownedHouses: HouseId[] =
    Array.isArray(obj.ownedHouses) && obj.ownedHouses.length > 0
      ? (obj.ownedHouses as HouseId[])
      : [activeHomeId];
  const garage =
    Array.isArray(obj.garage) && obj.garage.length > 0
      ? obj.garage
      : createStarterGarage();
  const maxChapter = Math.max(0, STORY_CHAPTERS.length - 1);
  const rawChapter =
    obj.story && typeof obj.story.chapterIndex === 'number'
      ? Math.floor(obj.story.chapterIndex)
      : 0;

  return {
    slotId,
    money,
    karma,
    killsCount,
    activeOutfitId,
    ownedOutfits: ownedOutfits.length > 0 ? ownedOutfits : ['bob_classic'],
    hairStyle:
      typeof obj.hairStyle === 'string' &&
      ['quiff', 'buzz', 'bald', 'mohawk', 'bob', 'dreads', 'afro', 'long', 'ponytail'].includes(
        obj.hairStyle,
      )
        ? (obj.hairStyle as PlayerHairStyle)
        : 'quiff',
    hairColor:
      typeof obj.hairColor === 'number' && Number.isFinite(obj.hairColor)
        ? obj.hairColor
        : 0x1c1613,
    completedMissions,
    ownedHouses,
    activeHomeId,
    hasPistol: Boolean(obj.hasPistol),
    armor:
      typeof obj.armor === 'number' && Number.isFinite(obj.armor)
        ? Math.max(0, Math.min(100, Math.floor(obj.armor)))
        : 0,
    hasSprintBoots: Boolean(obj.hasSprintBoots),
    hasPoliceScanner: Boolean(obj.hasPoliceScanner),
    garage,
    story: {
      chapterIndex: Math.max(0, Math.min(maxChapter, rawChapter)),
      stage: obj.story?.stage === 1 ? 1 : 0,
      completed: Boolean(obj.story?.completed),
      elapsedSec: Math.max(0, Number(obj.story?.elapsedSec) || 0),
    },
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

function tryMigrateLegacySave(): SaveSlotData | null {
  try {
    const hasLegacy =
      localStorage.getItem(LEGACY_KEYS.money) !== null ||
      localStorage.getItem(LEGACY_KEYS.story) !== null ||
      localStorage.getItem(LEGACY_KEYS.garage) !== null ||
      localStorage.getItem(LEGACY_KEYS.missions) !== null;
    if (!hasLegacy) return null;

    const base = createDefaultSaveSlot(1);
    const m = localStorage.getItem(LEGACY_KEYS.money);
    if (m !== null) {
      const parsed = parseInt(m, 10);
      if (Number.isFinite(parsed)) base.money = Math.max(0, parsed);
    }
    const k = localStorage.getItem(LEGACY_KEYS.karma);
    if (k !== null) {
      const parsed = parseInt(k, 10);
      if (Number.isFinite(parsed)) base.karma = Math.max(-100, Math.min(100, parsed));
    }
    const ao = localStorage.getItem(LEGACY_KEYS.activeOutfit);
    if (ao) base.activeOutfitId = ao;
    const oo = localStorage.getItem(LEGACY_KEYS.outfits);
    if (oo) {
      const parsed = JSON.parse(oo) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) base.ownedOutfits = parsed;
    }
    const cm = localStorage.getItem(LEGACY_KEYS.missions);
    if (cm) {
      const parsed = JSON.parse(cm) as string[];
      if (Array.isArray(parsed)) base.completedMissions = parsed;
    }
    const ah = localStorage.getItem(LEGACY_KEYS.activeHome) as HouseId | null;
    const hs = localStorage.getItem(LEGACY_KEYS.houses);
    if (ah) {
      base.activeHomeId = ah;
      base.ownedHouses = [ah];
    } else if (hs) {
      const parsed = JSON.parse(hs) as HouseId[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        base.activeHomeId = parsed[parsed.length - 1];
        base.ownedHouses = [base.activeHomeId];
      }
    }
    if (localStorage.getItem(LEGACY_KEYS.pistol) === '1') {
      base.hasPistol = true;
    }
    const stRaw = localStorage.getItem(LEGACY_KEYS.story);
    if (stRaw) {
      const st = JSON.parse(stRaw) as Partial<SaveSlotData['story']>;
      base.story = {
        chapterIndex: Math.max(
          0,
          Math.min(STORY_CHAPTERS.length - 1, Math.floor(Number(st.chapterIndex) || 0)),
        ),
        stage: st.stage === 1 ? 1 : 0,
        completed: Boolean(st.completed),
        elapsedSec: Math.max(0, Number(st.elapsedSec) || 0),
      };
    }
    const gearRaw = localStorage.getItem(LEGACY_KEYS.gear);
    if (gearRaw) {
      const g = JSON.parse(gearRaw) as {
        armor?: number;
        hasSprintBoots?: boolean;
        hasPoliceScanner?: boolean;
      };
      base.armor = Math.max(0, Math.min(100, Number(g.armor) || 0));
      base.hasSprintBoots = Boolean(g.hasSprintBoots);
      base.hasPoliceScanner = Boolean(g.hasPoliceScanner);
    }
    const gar = localStorage.getItem(LEGACY_KEYS.garage);
    if (gar) {
      const parsed = JSON.parse(gar) as GarageCar[];
      if (Array.isArray(parsed) && parsed.length > 0) base.garage = parsed;
    }
    base.updatedAt = Date.now();
    return base;
  } catch {
    return null;
  }
}

export function loadAllSaveSlots(): SaveSlotsMap {
  try {
    const raw = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (!raw) {
      const migrated = tryMigrateLegacySave();
      if (migrated) {
        const map: SaveSlotsMap = { 1: migrated, 2: null, 3: null };
        saveAllSlots(map);
        setActiveSlotId(1);
        return map;
      }
      return emptyMap();
    }
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    return {
      1: sanitizeSlot(1, parsed['1']),
      2: sanitizeSlot(2, parsed['2']),
      3: sanitizeSlot(3, parsed['3']),
    };
  } catch {
    return emptyMap();
  }
}

function saveAllSlots(map: SaveSlotsMap): void {
  try {
    localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getActiveSlotId(): SaveSlotId {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_STORAGE_KEY);
    const num = Number(raw);
    if (num === 1 || num === 2 || num === 3) return num;
  } catch {
    // ignore
  }
  return 1;
}

export function setActiveSlotId(slotId: SaveSlotId): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_STORAGE_KEY, String(slotId));
  } catch {
    // ignore
  }
}

export function loadSaveSlot(slotId: SaveSlotId): SaveSlotData | null {
  return loadAllSaveSlots()[slotId];
}

export function writeSaveSlot(data: SaveSlotData): void {
  const map = loadAllSaveSlots();
  map[data.slotId] = {
    ...data,
    updatedAt: Date.now(),
  };
  saveAllSlots(map);
}

export function createAndSaveNewSlot(slotId: SaveSlotId): SaveSlotData {
  const fresh = createDefaultSaveSlot(slotId);
  writeSaveSlot(fresh);
  setActiveSlotId(slotId);
  return fresh;
}

export function deleteSaveSlot(slotId: SaveSlotId): void {
  const map = loadAllSaveSlots();
  map[slotId] = null;
  saveAllSlots(map);
}

export function getSaveSlotSummaries(): SaveSlotSummary[] {
  const map = loadAllSaveSlots();
  const activeId = getActiveSlotId();
  return SAVE_SLOT_IDS.map((slotId) => {
    const data = map[slotId];
    if (!data) {
      return {
        slotId,
        empty: true,
        isActive: slotId === activeId,
        money: NEW_GAME_START_MONEY,
        karma: 20,
        alignment: 'Cidadão',
        chapterNumber: 1,
        chapterMissionNumber: 1,
        missionTitle: STORY_CHAPTERS[0]?.title ?? 'Dívida Cobrada',
        storyChapterIndex: 0,
        storyCompleted: false,
        completedMissionsCount: 0,
        garageCount: 1,
        elapsedSec: 0,
        updatedAt: 0,
      };
    }
    const ch =
      STORY_CHAPTERS[
        Math.max(0, Math.min(STORY_CHAPTERS.length - 1, data.story.chapterIndex))
      ] ?? STORY_CHAPTERS[0];
    return {
      slotId,
      empty: false,
      isActive: slotId === activeId,
      money: data.money,
      karma: data.karma,
      alignment: getAlignmentForKarma(data.karma),
      chapterNumber: ch.chapterNumber,
      chapterMissionNumber: ch.chapterMissionNumber,
      missionTitle: data.story.completed ? 'Campanha Concluída' : ch.title,
      storyChapterIndex: data.story.chapterIndex,
      storyCompleted: data.story.completed,
      completedMissionsCount: data.completedMissions.length,
      garageCount: data.garage.length,
      elapsedSec: data.story.elapsedSec,
      updatedAt: data.updatedAt,
    };
  });
}

export function hasAnySavedSlot(): boolean {
  const map = loadAllSaveSlots();
  return SAVE_SLOT_IDS.some((id) => map[id] !== null);
}

export function getPreferredContinueSlot(): SaveSlotSummary | null {
  const summaries = getSaveSlotSummaries().filter((s) => !s.empty);
  if (summaries.length === 0) return null;
  const active = summaries.find((s) => s.isActive);
  if (active) return active;
  return summaries.sort((a, b) => b.updatedAt - a.updatedAt)[0];
}
