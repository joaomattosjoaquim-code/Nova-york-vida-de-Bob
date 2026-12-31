import { ManagerSave, PlayerCareerSave, TrophyRecord } from '../types/game';

const KEYS = {
  MANAGER: 'fc26_manager_save_v2',
  CAREER: 'fc26_player_career_v2',
  TROPHIES: 'fc26_trophies_v2',
};

export const Storage = {
  loadManager(): ManagerSave | null {
    try {
      const raw = localStorage.getItem(KEYS.MANAGER);
      return raw ? (JSON.parse(raw) as ManagerSave) : null;
    } catch {
      return null;
    }
  },
  saveManager(save: ManagerSave | null) {
    try {
      if (!save) localStorage.removeItem(KEYS.MANAGER);
      else localStorage.setItem(KEYS.MANAGER, JSON.stringify(save));
    } catch {
      // ignore quota errors
    }
  },
  loadCareer(): PlayerCareerSave | null {
    try {
      const raw = localStorage.getItem(KEYS.CAREER);
      return raw ? (JSON.parse(raw) as PlayerCareerSave) : null;
    } catch {
      return null;
    }
  },
  saveCareer(save: PlayerCareerSave | null) {
    try {
      if (!save) localStorage.removeItem(KEYS.CAREER);
      else localStorage.setItem(KEYS.CAREER, JSON.stringify(save));
    } catch {
      // ignore
    }
  },
  loadTrophies(): TrophyRecord[] {
    try {
      const raw = localStorage.getItem(KEYS.TROPHIES);
      return raw ? (JSON.parse(raw) as TrophyRecord[]) : [];
    } catch {
      return [];
    }
  },
  addTrophy(t: TrophyRecord) {
    const list = Storage.loadTrophies();
    list.unshift(t);
    try {
      localStorage.setItem(KEYS.TROPHIES, JSON.stringify(list));
    } catch {
      // ignore
    }
    return list;
  },
};
