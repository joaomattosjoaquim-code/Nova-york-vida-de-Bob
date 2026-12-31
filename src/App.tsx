import { useCallback, useEffect, useRef, useState } from 'react';
import { BurgerShiftModal } from './components/BurgerShiftModal';
import { BustedModal } from './components/BustedModal';
import { CityMenuModal, WorkshopVehicleInfo } from './components/CityMenuModal';
import { DialogueModal } from './components/DialogueModal';
import { ExpandedMapModal, MapHubTab } from './components/ExpandedMapModal';
import { GraphicsModal } from './components/GraphicsModal';
import { HudOverlay } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SubwayModal } from './components/SubwayModal';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { DEFAULT_CONTROLLER_CONFIG, normalizeControllerConfig } from './game/gamepad';
import {
  deleteSaveSlot,
  getPreferredContinueSlot,
  getSaveSlotSummaries,
  NEW_GAME_START_MONEY,
  SaveSlotId,
  SaveSlotSummary,
} from './game/saveSlots';
import {
  BurgerMenuItem,
  BustedInfo,
  CityMenuTab,
  DialogueSession,
  GameState,
  GarageCar,
  GraphicsSettings,
  GunShopItem,
  HaircutItem,
  HouseId,
  HudSnapshot,
  JobType,
  OutfitItem,
  PerformanceMetrics,
  PlayerHairStyle,
  ShopGearItem,
  VehicleCatalogItem,
} from './game/types';
import { WorldEngine } from './game/worldEngine';

const SETTINGS_KEY = 'ny_bob_graphics_v1';

const DEFAULT_SETTINGS: GraphicsSettings = {
  tier: 'medium', // Intel HD 620 / GT 730 default
  resolutionScale: 1.0,
  showFps: true,
  soundEnabled: true,
  volume: 0.45,
  freeLookCamera: false,
  subtitleSize: 'medium',
  exposure: 1.0,
  fpsLimit: 0,
  visualFilter: 'cinema',
  bloomEnabled: true,
  viewOnlyCulling: false,
  controller: DEFAULT_CONTROLLER_CONFIG,
};

function loadSettings(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      controller: normalizeControllerConfig(parsed.controller),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const INITIAL_HUD: HudSnapshot = {
  money: NEW_GAME_START_MONEY,
  hp: 100,
  maxHp: 100,
  armor: 0,
  hasPistol: false,
  pistolEquipped: false,
  hasSprintBoots: false,
  hasPoliceScanner: false,
  ownedHouses: ['house_hudson'],
  activeHomeId: 'house_hudson',
  prisonTasksDone: [],
  activeRobberLabel: null,
  wantedStars: 0,
  policeDispatchEta: 0,
  policeInSight: false,
  evadeProgress: 0,
  karma: 20,
  alignment: 'Cidadão',
  killsCount: 0,
  inVehicle: false,
  currentInterior: null,
  vehicleName: 'A Pé',
  vehicleKind: null,
  vehicleHp: 100,
  speedKmh: 0,
  canSaveCurrentCar: false,
  nearbyPrompt: null,
  nearbyActionType: null,
  activeJob: null,
  gpsTargetLabel: null,
  districtName: 'Times Square · Midtown',
  timeOfDayLabel: 'Dia · 09:45',
  isNight: false,
  playerX: 0,
  playerZ: 22,
  playerYaw: Math.PI,
  blips: [],
  toastMessage: null,
  profileBanner: null,
  subtitle: null,
  streetChatTarget: null,
  completedMissions: [],
  story: {
    chapterIndex: 0,
    totalChapters: 40,
    chapterNumber: 1,
    chapterMissionNumber: 1,
    difficulty: 1,
    stage: 0,
    completed: false,
    act: 'CAP. 1 · PERIFERIA',
    title: 'Dívida Cobrada',
    objective: 'Vá até o beco marcado perto de Midtown',
    targetX: -64,
    targetZ: 36,
    targetLabel: 'Beco da Times Square',
    reward: 500,
    distanceM: 0,
    elapsedSec: 0,
  },
  cutscene: null,
};

const INITIAL_METRICS: PerformanceMetrics = {
  fps: 60,
  frameTimeMs: 16.6,
  drawCalls: 0,
  triangles: 0,
  activeScale: 100,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [settings, setSettings] = useState<GraphicsSettings>(loadSettings);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const [cityMenuTab, setCityMenuTab] = useState<CityMenuTab | null>(null);
  const [dialogue, setDialogue] = useState<DialogueSession | null>(null);
  const [burgerShiftOpen, setBurgerShiftOpen] = useState(false);
  const [expandedMapOpen, setExpandedMapOpen] = useState(false);
  const [expandedMapTab, setExpandedMapTab] = useState<MapHubTab>('places');
  const [subwayOpen, setSubwayOpen] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [metrics, setMetrics] = useState<PerformanceMetrics>(INITIAL_METRICS);
  const [garage, setGarage] = useState<GarageCar[]>([]);
  const [workshopCar, setWorkshopCar] = useState<WorkshopVehicleInfo | null>(null);
  const [ownedOutfits, setOwnedOutfits] = useState<string[]>(['bob_classic']);
  const [activeOutfitId, setActiveOutfitId] = useState<string>('bob_classic');
  const [activeHairStyle, setActiveHairStyle] = useState<PlayerHairStyle>('quiff');
  const [activeHairColor, setActiveHairColor] = useState<number>(0x1c1613);
  const [ownedHouses, setOwnedHouses] = useState<HouseId[]>(['house_hudson']);
  const [activeHomeId, setActiveHomeId] = useState<HouseId>('house_hudson');
  const [bustedInfo, setBustedInfo] = useState<BustedInfo | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [webglRetryKey, setWebglRetryKey] = useState(0);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() =>
    getSaveSlotSummaries(),
  );
  const [slotsModalMode, setSlotsModalMode] = useState<'select' | 'new_game' | null>(null);
  const pauseToggleRef = useRef<() => void>(() => {});
  const mapToggleRef = useRef<() => void>(() => {});

  const refreshSaveSlots = useCallback(() => {
    setSaveSlots(getSaveSlotSummaries());
  }, []);

  const handleSettingsChange = useCallback((next: GraphicsSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.applyGraphicsSettings(next);
  }, []);

  const syncInventoryFromEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setGarage([...eng.getGarage()]);
    setWorkshopCar(eng.getWorkshopVehicleInfo());
    setOwnedOutfits([...eng.getOwnedOutfits()]);
    setActiveOutfitId(eng.getActiveOutfitId());
    setActiveHairStyle(eng.getActiveHairStyle());
    setActiveHairColor(eng.getActiveHairColor());
    setOwnedHouses([...eng.getOwnedHouses()]);
    setActiveHomeId(eng.getActiveHomeId());
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: WorldEngine;
    try {
      engine = new WorldEngine(container, settings, {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onMetricsUpdate: (m) => setMetrics(m),
        onBusted: (info) => {
          setBustedInfo(info);
          setCityMenuTab(null);
          setDialogue(null);
          setBurgerShiftOpen(false);
          setExpandedMapOpen(false);
          setSubwayOpen(false);
          setGraphicsOpen(false);
          setGameState('BUSTED');
        },
        onOpenCityMenu: (tab) => {
          engine.setPaused(true);
          setGarage([...engine.getGarage()]);
          setOwnedOutfits([...engine.getOwnedOutfits()]);
          setActiveOutfitId(engine.getActiveOutfitId());
          setActiveHairStyle(engine.getActiveHairStyle());
          setActiveHairColor(engine.getActiveHairColor());
          setOwnedHouses([...engine.getOwnedHouses()]);
          setActiveHomeId(engine.getActiveHomeId());
          setCityMenuTab(tab);
        },
        onOpenDialogue: (session) => {
          setDialogue(session);
        },
        onStartBurgerShift: () => {
          engine.setPaused(true);
          setBurgerShiftOpen(true);
        },
        onOpenSubway: () => {
          engine.setPaused(true);
          setSubwayOpen(true);
        },
        onVictory: () => {
          engine.setPaused(true);
          setVictoryOpen(true);
        },
        onWebglContextLost: (reason) => {
          setWebglError(reason);
        },
        onToggleFreeLook: (enabled) => {
          setSettings((prev) => {
            const next = { ...prev, freeLookCamera: enabled };
            try {
              localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
            } catch {
              // ignore storage errors
            }
            return next;
          });
        },
        onCycleQualityTier: (tier) => {
          setSettings((prev) => {
            const next = { ...prev, tier, resolutionScale: 1.0 };
            try {
              localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
            } catch {
              // ignore storage errors
            }
            return next;
          });
        },
        onTogglePause: () => {
          pauseToggleRef.current();
        },
        onToggleExpandedMap: () => {
          mapToggleRef.current();
        },
      });
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? err.message
          : 'Erro ao iniciar o motor 3D WebGL neste navegador.',
      );
      return;
    }

    setWebglError(null);
    engineRef.current = engine;
    syncInventoryFromEngine();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglRetryKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (slotsModalMode) {
          setSlotsModalMode(null);
          return;
        }
        if (expandedMapOpen) {
          setExpandedMapOpen(false);
          if (gameState === 'PLAYING' && !cityMenuTab && !graphicsOpen) {
            engineRef.current?.setPaused(false);
          }
          return;
        }
        if (subwayOpen) {
          setSubwayOpen(false);
          if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          return;
        }
        if (dialogue) {
          setDialogue(null);
          if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          return;
        }
        if (burgerShiftOpen) {
          setBurgerShiftOpen(false);
          engineRef.current?.cancelJob();
          if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          return;
        }
        if (graphicsOpen) {
          setGraphicsOpen(false);
          if (gameState === 'PLAYING' && !cityMenuTab) {
            engineRef.current?.setPaused(false);
          }
          return;
        }
        if (cityMenuTab) {
          setCityMenuTab(null);
          if (gameState === 'PLAYING') {
            engineRef.current?.setPaused(false);
          }
          return;
        }
        if (gameState === 'PLAYING') {
          engineRef.current?.setPaused(true);
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          engineRef.current?.setPaused(false);
          setGameState('PLAYING');
        }
      } else if (
        (e.code === 'Tab' || e.code === 'KeyN') &&
        gameState === 'PLAYING' &&
        !dialogue &&
        !burgerShiftOpen &&
        !subwayOpen &&
        !cityMenuTab &&
        !graphicsOpen
      ) {
        e.preventDefault();
        setExpandedMapOpen((prev) => {
          const next = !prev;
          if (next) {
            syncInventoryFromEngine();
            setExpandedMapTab('places');
          }
          engineRef.current?.setPaused(next);
          return next;
        });
      } else if (
        e.code === 'KeyM' &&
        gameState === 'PLAYING' &&
        !dialogue &&
        !burgerShiftOpen &&
        !subwayOpen &&
        !cityMenuTab &&
        !graphicsOpen
      ) {
        e.preventDefault();
        setExpandedMapOpen((prev) => {
          const next = !prev;
          if (next) {
            syncInventoryFromEngine();
            setExpandedMapTab('jobs');
          }
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    graphicsOpen,
    cityMenuTab,
    dialogue,
    burgerShiftOpen,
    expandedMapOpen,
    subwayOpen,
    slotsModalMode,
    syncInventoryFromEngine,
  ]);

  // Keep latest PS4 Options / Touchpad callbacks accessible without recreating WorldEngine
  useEffect(() => {
    pauseToggleRef.current = () => {
      if (slotsModalMode) {
        setSlotsModalMode(null);
        return;
      }
      if (expandedMapOpen) {
        setExpandedMapOpen(false);
        if (gameState === 'PLAYING' && !cityMenuTab && !graphicsOpen) {
          engineRef.current?.setPaused(false);
        }
        return;
      }
      if (subwayOpen) {
        setSubwayOpen(false);
        if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
        return;
      }
      if (dialogue) {
        setDialogue(null);
        if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
        return;
      }
      if (burgerShiftOpen) {
        setBurgerShiftOpen(false);
        engineRef.current?.cancelJob();
        if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
        return;
      }
      if (graphicsOpen) {
        setGraphicsOpen(false);
        if (gameState === 'PLAYING' && !cityMenuTab) {
          engineRef.current?.setPaused(false);
        }
        return;
      }
      if (cityMenuTab) {
        setCityMenuTab(null);
        if (gameState === 'PLAYING') {
          engineRef.current?.setPaused(false);
        }
        return;
      }
      if (gameState === 'PLAYING') {
        engineRef.current?.setPaused(true);
        setGameState('PAUSED');
      } else if (gameState === 'PAUSED') {
        engineRef.current?.setPaused(false);
        setGameState('PLAYING');
      }
    };

    mapToggleRef.current = () => {
      if (
        gameState !== 'PLAYING' ||
        dialogue ||
        burgerShiftOpen ||
        subwayOpen ||
        cityMenuTab ||
        graphicsOpen
      ) {
        return;
      }
      setExpandedMapOpen((prev) => {
        const next = !prev;
        if (next) {
          syncInventoryFromEngine();
          setExpandedMapTab('places');
        }
        engineRef.current?.setPaused(next);
        return next;
      });
    };
  }, [
    gameState,
    graphicsOpen,
    cityMenuTab,
    dialogue,
    burgerShiftOpen,
    expandedMapOpen,
    subwayOpen,
    slotsModalMode,
    syncInventoryFromEngine,
  ]);

  const handleContinuePreferred = useCallback(() => {
    const preferred = getPreferredContinueSlot();
    if (!preferred) {
      refreshSaveSlots();
      setSlotsModalMode('new_game');
      return;
    }
    engineRef.current?.selectSaveSlot(preferred.slotId, false);
    syncInventoryFromEngine();
    refreshSaveSlots();
    setSlotsModalMode(null);
    setGameState('PLAYING');
  }, [refreshSaveSlots, syncInventoryFromEngine]);

  const handleContinueSlot = useCallback(
    (slotId: SaveSlotId) => {
      engineRef.current?.selectSaveSlot(slotId, false);
      syncInventoryFromEngine();
      refreshSaveSlots();
      setSlotsModalMode(null);
      setGameState('PLAYING');
    },
    [refreshSaveSlots, syncInventoryFromEngine],
  );

  const handleStartNewGameSlot = useCallback(
    (slotId: SaveSlotId) => {
      engineRef.current?.selectSaveSlot(slotId, true);
      syncInventoryFromEngine();
      refreshSaveSlots();
      setSlotsModalMode(null);
      setGameState('PLAYING');
    },
    [refreshSaveSlots, syncInventoryFromEngine],
  );

  const handleDeleteSlot = useCallback(
    (slotId: SaveSlotId) => {
      deleteSaveSlot(slotId);
      refreshSaveSlots();
    },
    [refreshSaveSlots],
  );

  const handleOpenGraphics = useCallback(() => {
    if (gameState === 'PLAYING') {
      engineRef.current?.setPaused(true);
    }
    setGraphicsOpen(true);
  }, [gameState]);

  const handleCloseGraphics = useCallback(() => {
    setGraphicsOpen(false);
    if (gameState === 'PLAYING' && !cityMenuTab && !dialogue && !burgerShiftOpen) {
      engineRef.current?.setPaused(false);
    }
  }, [gameState, cityMenuTab, dialogue, burgerShiftOpen]);

  const handleOpenCityMenu = useCallback(
    (tab: CityMenuTab) => {
      if (gameState === 'PLAYING') {
        engineRef.current?.setPaused(true);
      }
      syncInventoryFromEngine();
      setCityMenuTab(tab);
    },
    [gameState, syncInventoryFromEngine],
  );

  const handleCloseCityMenu = useCallback(() => {
    setCityMenuTab(null);
    if (gameState === 'PLAYING' && !burgerShiftOpen) {
      engineRef.current?.setPaused(false);
    }
  }, [gameState, burgerShiftOpen]);

  const handleResume = useCallback(() => {
    if (gameState !== 'PAUSED') return;
    engineRef.current?.setPaused(false);
    setGameState('PLAYING');
  }, [gameState]);

  const handleStartJob = useCallback(
    (
      type: JobType,
      missionId?: string,
      opts?: {
        missionIcon?: 'flower';
        fixedPickup?: { x: number; z: number; label: string };
        fixedTarget?: { x: number; z: number; label: string };
        customTitle?: string;
        customReward?: number;
      },
    ) => {
      engineRef.current?.startJob(type, missionId, opts);
    },
    [],
  );

  const handleOpenExpandedMap = useCallback(
    (tab: MapHubTab = 'places') => {
      if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return;
      if (gameState === 'PAUSED') setGameState('PLAYING');
      syncInventoryFromEngine();
      setExpandedMapTab(tab);
      engineRef.current?.setPaused(true);
      setExpandedMapOpen(true);
    },
    [gameState, syncInventoryFromEngine],
  );

  const handleCancelJob = useCallback(() => {
    engineRef.current?.cancelJob();
  }, []);

  const handleDonateKarma = useCallback(() => {
    engineRef.current?.donateForKarma();
  }, []);

  const handleSummonCar = useCallback((car: GarageCar) => {
    engineRef.current?.summonGarageCar(car);
  }, []);

  const handleRepairCar = useCallback(() => {
    engineRef.current?.repairWorkshopVehicle();
    syncInventoryFromEngine();
  }, [syncInventoryFromEngine]);

  const handleRepaintActiveCar = useCallback(
    (colorHex: number) => {
      engineRef.current?.repaintWorkshopVehicle(colorHex);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleRepaintGarageCar = useCallback(
    (carId: string, colorHex: number) => {
      engineRef.current?.repaintGarageCar(carId, colorHex);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleBuyCar = useCallback(
    (item: VehicleCatalogItem) => {
      engineRef.current?.buyVehicle(item);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleBuyOrEquipOutfit = useCallback(
    (item: OutfitItem) => {
      engineRef.current?.buyOrEquipOutfit(item);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleBuyOrEquipHaircut = useCallback(
    (item: HaircutItem) => {
      engineRef.current?.buyOrEquipHaircut(item);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleSetHairColor = useCallback(
    (hex: number, label: string) => {
      engineRef.current?.setPlayerHairColor(hex, label);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleBuyBurgerItem = useCallback((item: BurgerMenuItem) => {
    engineRef.current?.buyBurgerItem(item);
  }, []);

  const handleBuyGearItem = useCallback((item: ShopGearItem) => {
    engineRef.current?.buyGearItem(item);
  }, []);

  const handleBuyHouse = useCallback(
    (houseId: HouseId) => {
      engineRef.current?.buyHouse(houseId);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleSetActiveHome = useCallback(
    (houseId: HouseId) => {
      engineRef.current?.setActiveHome(houseId);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleGoHome = useCallback(
    (houseId: HouseId) => {
      engineRef.current?.fastTravelHome(houseId);
      syncInventoryFromEngine();
    },
    [syncInventoryFromEngine],
  );

  const handleBuyGunItem = useCallback((item: GunShopItem) => {
    engineRef.current?.buyGunShopItem(item);
  }, []);

  const handleTogglePistol = useCallback(() => {
    engineRef.current?.togglePistol();
  }, []);

  const handlePayPrisonBail = useCallback(() => {
    engineRef.current?.payPrisonBail();
  }, []);

  const handleSurrender = useCallback(() => {
    engineRef.current?.surrenderToPolice();
  }, []);

  const handleStreetChatOption = useCallback(
    (
      option: 'greet' | 'continue' | 'ask_beach' | 'ask_park' | 'ask_market' | 'close',
    ) => {
      engineRef.current?.handleStreetChatOption(option);
    },
    [],
  );

  const handleRecoverBusted = useCallback(() => {
    setBustedInfo(null);
    setGameState('PLAYING');
    engineRef.current?.recoverFromBusted();
  }, []);

  return (
    <main className="relative w-screen h-screen bg-[#090C12] overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#080B12]/95 p-6">
          <div className="max-w-md w-full bg-[#101622] border border-red-500/40 rounded-xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-slate-100">
              WebGL Indisponível no Momento
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              O navegador bloqueou ou perdeu o contexto 3D ({webglError}).
              Tente reabrir a renderização abaixo ou recarregue a página.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => setWebglRetryKey((k) => k + 1)}
                className="flex-1 py-3 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
              >
                Tentar Novamente
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                Recarregar Jogo
              </button>
            </div>
          </div>
        </div>
      )}

      {!webglError && gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 z-30">
          <TitleScreen
            currentTier={settings.tier}
            money={hud.money}
            garageCount={garage.length}
            continueSlot={
              saveSlots.find((s) => !s.empty && s.isActive) ??
              saveSlots.filter((s) => !s.empty).sort((a, b) => b.updatedAt - a.updatedAt)[0] ??
              null
            }
            onContinue={handleContinuePreferred}
            onOpenSlots={(mode) => {
              refreshSaveSlots();
              setSlotsModalMode(mode);
            }}
            onOpenGraphics={handleOpenGraphics}
          />
        </div>
      )}

      {!webglError && gameState === 'TITLE_MENU' && slotsModalMode && (
        <SaveSlotsModal
          slots={saveSlots}
          mode={slotsModalMode}
          onContinueSlot={handleContinueSlot}
          onStartNewGame={handleStartNewGameSlot}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setSlotsModalMode(null)}
        />
      )}

      {gameState === 'PLAYING' && (
        <HudOverlay
          hud={hud}
          metrics={metrics}
          showFps={settings.showFps}
          subtitleSize={settings.subtitleSize ?? 'medium'}
          onSurrender={handleSurrender}
          onTogglePistol={handleTogglePistol}
          onPayPrisonBail={handlePayPrisonBail}
          onExpandMap={() => handleOpenExpandedMap('places')}
          onStreetChatOption={handleStreetChatOption}
          onSkipCutscene={() => engineRef.current?.skipCutscene()}
        />
      )}

      {expandedMapOpen && (
        <ExpandedMapModal
          initialTab={expandedMapTab}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerYaw={hud.playerYaw}
          blips={hud.blips}
          gpsTargetLabel={hud.gpsTargetLabel}
          money={hud.money}
          karma={hud.karma}
          alignment={hud.alignment}
          ownedHouses={ownedHouses}
          activeHomeId={activeHomeId}
          activeJob={hud.activeJob}
          onSetGps={(x, z, label) => {
            engineRef.current?.setCustomGps(x, z, label);
          }}
          onClearGps={() => {
            engineRef.current?.clearGps();
          }}
          onStartJob={(type) => handleStartJob(type)}
          onCancelJob={handleCancelJob}
          onDonateKarma={handleDonateKarma}
          onBuyHouse={handleBuyHouse}
          onSetActiveHome={handleSetActiveHome}
          onGoHome={handleGoHome}
          onSpawnCashTruck={() => {
            engineRef.current?.spawnCashTruckEvent();
          }}
          onGpsNearestAtm={() => {
            engineRef.current?.gpsNearestReadyAtm();
          }}
          onClose={() => {
            setExpandedMapOpen(false);
            if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          }}
        />
      )}

      {subwayOpen && (
        <SubwayModal
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          money={hud.money}
          karma={hud.karma}
          onTravel={(stationId) => {
            setSubwayOpen(false);
            engineRef.current?.travelBySubway(stationId);
            if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          }}
          onClose={() => {
            setSubwayOpen(false);
            if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          }}
        />
      )}

      {dialogue && (
        <DialogueModal
          session={dialogue}
          onNextLine={() =>
            setDialogue((prev) =>
              prev ? { ...prev, lineIndex: prev.lineIndex + 1 } : null,
            )
          }
          onContinueChat={() =>
            setDialogue((prev) => {
              if (!prev || !prev.extraLines || prev.extraLines.length === 0) {
                return prev;
              }
              const [nextExtra, ...restExtra] = prev.extraLines;
              return {
                ...prev,
                lines: [...prev.lines, nextExtra],
                extraLines: restExtra,
                lineIndex: prev.lines.length,
              };
            })
          }
          onAcceptMission={(jobType, missionId, opts) => {
            setDialogue(null);
            engineRef.current?.setPaused(false);
            handleStartJob(jobType, missionId, opts);
          }}
          onOpenShop={(tab) => {
            setDialogue(null);
            handleOpenCityMenu(tab);
          }}
          onBankRob={() => {
            setDialogue(null);
            engineRef.current?.setPaused(false);
            engineRef.current?.performBankRobbery();
          }}
          onPayPrisonBail={() => {
            const paid = engineRef.current?.payPrisonBail();
            if (paid) {
              setDialogue(null);
              if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
            }
          }}
          onClose={() => {
            setDialogue(null);
            if (gameState === 'PLAYING') engineRef.current?.setPaused(false);
          }}
        />
      )}

      {burgerShiftOpen && (
        <BurgerShiftModal
          onCompleteShift={(count) => {
            setBurgerShiftOpen(false);
            engineRef.current?.completeBurgerShift(count);
            engineRef.current?.setPaused(false);
          }}
          onCancel={() => {
            setBurgerShiftOpen(false);
            engineRef.current?.cancelJob();
            engineRef.current?.setPaused(false);
          }}
        />
      )}

      {cityMenuTab && (
        <CityMenuModal
          initialTab={cityMenuTab}
          money={hud.money}
          hp={hud.hp}
          maxHp={hud.maxHp}
          armor={hud.armor}
          hasPistol={hud.hasPistol}
          hasSprintBoots={hud.hasSprintBoots}
          hasPoliceScanner={hud.hasPoliceScanner}
          karma={hud.karma}
          alignment={hud.alignment}
          garage={garage}
          workshopCar={workshopCar}
          ownedOutfits={ownedOutfits}
          activeOutfitId={activeOutfitId}
          activeHairStyle={activeHairStyle}
          activeHairColor={activeHairColor}
          ownedHouses={ownedHouses}
          activeHomeId={activeHomeId}
          activeJob={hud.activeJob}
          onStartJob={(type) => handleStartJob(type)}
          onCancelJob={handleCancelJob}
          onDonateKarma={handleDonateKarma}
          onSummonCar={handleSummonCar}
          onRepairCar={handleRepairCar}
          onRepaintActiveCar={handleRepaintActiveCar}
          onRepaintGarageCar={handleRepaintGarageCar}
          onBuyCar={handleBuyCar}
          onBuyOrEquipOutfit={handleBuyOrEquipOutfit}
          onBuyOrEquipHaircut={handleBuyOrEquipHaircut}
          onSetHairColor={handleSetHairColor}
          onBuyBurgerItem={handleBuyBurgerItem}
          onBuyGearItem={handleBuyGearItem}
          onBuyHouse={handleBuyHouse}
          onSetActiveHome={handleSetActiveHome}
          onGoHome={handleGoHome}
          onBuyGunItem={handleBuyGunItem}
          onClose={handleCloseCityMenu}
        />
      )}

      {gameState === 'PAUSED' &&
        !graphicsOpen &&
        !cityMenuTab &&
        !dialogue &&
        !burgerShiftOpen &&
        !expandedMapOpen &&
        !subwayOpen && (
        <PauseModal
          money={hud.money}
          districtName={hud.districtName}
          tier={settings.tier}
          fps={metrics.fps}
          freeLookCamera={settings.freeLookCamera}
          onResume={handleResume}
          onToggleFreeLook={() =>
            handleSettingsChange({
              ...settings,
              freeLookCamera: !settings.freeLookCamera,
            })
          }
          onOpenExpandedMap={() => handleOpenExpandedMap('places')}
          onOpenGraphics={handleOpenGraphics}
          onExitMenu={() => {
            engineRef.current?.returnToTitle();
            refreshSaveSlots();
            setGameState('TITLE_MENU');
          }}
        />
      )}

      {gameState === 'BUSTED' && bustedInfo && (
        <BustedModal info={bustedInfo} onContinue={handleRecoverBusted} />
      )}

      {graphicsOpen && (
        <GraphicsModal
          settings={settings}
          metrics={metrics}
          onChange={handleSettingsChange}
          onClose={handleCloseGraphics}
        />
      )}

      {victoryOpen && (
        <VictoryModal
          elapsedSec={hud.story.elapsedSec}
          money={hud.money}
          karma={hud.karma}
          alignment={hud.alignment}
          completedMissionsCount={hud.completedMissions.length}
          onContinueFreeRoam={() => {
            setVictoryOpen(false);
            engineRef.current?.setPaused(false);
          }}
          onRestartStory={() => {
            engineRef.current?.restartStory();
            setVictoryOpen(false);
            engineRef.current?.setPaused(false);
          }}
        />
      )}
    </main>
  );
}
