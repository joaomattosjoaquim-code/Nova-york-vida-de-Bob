import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Compass,
  Flame,
  HeartHandshake,
  Home,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { HOUSE_CATALOG, JOBS_CATALOG } from '../game/catalog';
import {
  CHOP_SHOP_POS,
  CITY_POIS,
  getDistrictName,
} from '../game/city';
import {
  drawNycVectorMap,
  VECTOR_MAP_HALF,
} from '../game/nycVectorMap';
import {
  ActiveJob,
  HouseId,
  JobType,
  KarmaAlignment,
  MinimapBlip,
} from '../game/types';

export type MapHubTab = 'places' | 'jobs' | 'houses' | 'crime';

interface ExpandedMapModalProps {
  initialTab?: MapHubTab;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  gpsTargetLabel: string | null;
  money: number;
  karma: number;
  alignment: KarmaAlignment;
  ownedHouses: HouseId[];
  activeHomeId: HouseId;
  activeJob: ActiveJob | null;
  onSetGps: (x: number, z: number, label: string) => void;
  onClearGps: () => void;
  onStartJob: (type: JobType) => void;
  onCancelJob: () => void;
  onDonateKarma: () => void;
  onBuyHouse: (houseId: HouseId) => void;
  onSetActiveHome: (houseId: HouseId) => void;
  onGoHome: (houseId: HouseId) => void;
  onSpawnCashTruck: () => void;
  onGpsNearestAtm: () => void;
  onClose: () => void;
}

const SHOP_KINDS = new Set<MinimapBlip['kind']>([
  'burger',
  'clothes',
  'dealer',
  'market',
  'sports_shop',
  'gun_shop',
  'paint',
  'garage',
]);

const JOB_KINDS = new Set<MinimapBlip['kind']>([
  'job',
  'police_station',
  'fire_station',
]);

const FEATURED_PLACE_IDS: {
  id: string;
  category: string;
  accent: string;
}[] = [
  { id: 'bank', category: 'Banco NYC', accent: 'text-yellow-300' },
  { id: 'police_station', category: 'Polícia', accent: 'text-sky-300' },
  { id: 'fire_station', category: 'Bombeiros', accent: 'text-orange-300' },
  { id: 'dealer', category: 'Loja · Veículos', accent: 'text-[#FACC15]' },
  { id: 'garage', category: 'Garagem', accent: 'text-cyan-300' },
  { id: 'gun_shop', category: 'Loja · Armas', accent: 'text-red-300' },
  { id: 'market', category: 'Loja · 24H', accent: 'text-[#4ADE80]' },
  { id: 'burger', category: 'Loja · Lanches', accent: 'text-rose-300' },
  { id: 'clothes', category: 'Loja · Roupas', accent: 'text-pink-300' },
  { id: 'sports_shop', category: 'Loja · Tech', accent: 'text-sky-300' },
  { id: 'paint', category: 'Oficina', accent: 'text-purple-300' },
  { id: 'chop_shop', category: 'Crime · Desmanche', accent: 'text-orange-400' },
  { id: 'job_park', category: 'Lazer · Manhattan', accent: 'text-[#4ADE80]' },
  { id: 'beach', category: 'Lazer · Manhattan', accent: 'text-cyan-300' },
  { id: 'bk_dumbo', category: 'Bairro · Brooklyn', accent: 'text-cyan-300' },
  { id: 'bk_diner', category: 'Lanches · Brooklyn', accent: 'text-cyan-300' },
  { id: 'bk_burger', category: 'Burger · Brooklyn', accent: 'text-rose-300' },
  { id: 'bk_clothes', category: 'Roupas · Brooklyn', accent: 'text-pink-300' },
  { id: 'bk_police', category: 'Polícia · Brooklyn', accent: 'text-sky-300' },
  { id: 'bk_park', category: 'Parque · Brooklyn', accent: 'text-[#4ADE80]' },
  { id: 'bk_court', category: 'Lazer · Brooklyn', accent: 'text-cyan-300' },
  { id: 'bk_barclays', category: 'Arena · Brooklyn', accent: 'text-cyan-300' },
  { id: 'qn_laguardia', category: 'Aeroporto · Queens', accent: 'text-[#4ADE80]' },
  { id: 'qn_unisphere', category: 'Marco · Queens', accent: 'text-[#4ADE80]' },
  { id: 'qn_flushing', category: 'Bairro · Queens', accent: 'text-[#4ADE80]' },
  { id: 'qn_burger', category: 'Burger · Queens', accent: 'text-rose-300' },
  { id: 'qn_clothes', category: 'Roupas · Queens', accent: 'text-pink-300' },
  { id: 'qn_police', category: 'Polícia · Queens', accent: 'text-sky-300' },
  { id: 'qn_park', category: 'Parque · Queens', accent: 'text-[#4ADE80]' },
  { id: 'bx_stadium', category: 'Estádio · Bronx', accent: 'text-yellow-300' },
  { id: 'bx_arthur', category: 'Little Italy · Bronx', accent: 'text-yellow-300' },
  { id: 'bx_burger', category: 'Burger · Bronx', accent: 'text-rose-300' },
  { id: 'bx_clothes', category: 'Roupas · Bronx', accent: 'text-pink-300' },
  { id: 'bx_police', category: 'Polícia · Bronx', accent: 'text-sky-300' },
  { id: 'bx_park', category: 'Parque · Bronx', accent: 'text-[#4ADE80]' },
  { id: 'bx_zoo', category: 'Parque · Bronx', accent: 'text-yellow-300' },
  { id: 'bx_conservatory', category: 'Jardim · Bronx', accent: 'text-yellow-300' },
  { id: 'si_ferry', category: 'Terminal · Staten Island', accent: 'text-orange-300' },
  { id: 'si_lighthouse', category: 'Ilha · Staten Island', accent: 'text-orange-300' },
  { id: 'si_burger', category: 'Burger · Staten Island', accent: 'text-rose-300' },
  { id: 'si_clothes', category: 'Roupas · Staten Island', accent: 'text-pink-300' },
  { id: 'si_police', category: 'Polícia · Staten Island', accent: 'text-sky-300' },
  { id: 'si_park', category: 'Parque · Staten Island', accent: 'text-[#4ADE80]' },
];

const MAP_SIZE = 540;

function drawFlowerIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  petalColor: string,
  centerColor: string,
): void {
  const petalDist = 4.2 * scale;
  const petalRad = 2.7 * scale;
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * petalDist, cy + Math.sin(a) * petalDist, petalRad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 2.6 * scale, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
}

export const ExpandedMapModal: React.FC<ExpandedMapModalProps> = ({
  initialTab = 'places',
  playerX,
  playerZ,
  playerYaw,
  blips,
  gpsTargetLabel,
  money,
  karma,
  alignment,
  ownedHouses,
  activeHomeId,
  activeJob,
  onSetGps,
  onClearGps,
  onStartJob,
  onCancelJob,
  onDonateKarma,
  onBuyHouse,
  onSetActiveHome,
  onGoHome,
  onSpawnCashTruck,
  onGpsNearestAtm,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<MapHubTab>(initialTab);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const stateRef = useRef({ playerX, playerZ, playerYaw, blips });
  const phaseRef = useRef(0);

  stateRef.current = { playerX, playerZ, playerYaw, blips };

  const adjustPrice = (base: number) => {
    if (karma <= -25) return Math.round(base * 1.25);
    if (karma >= 50) return Math.round(base * 0.85);
    return base;
  };

  const WORLD_SPAN = VECTOR_MAP_HALF * 2;
  const MAP_SCALE = MAP_SIZE / WORLD_SPAN;

  const worldToCanvas = (wx: number, wz: number) => ({
    cx: ((wx + VECTOR_MAP_HALF) / WORLD_SPAN) * MAP_SIZE,
    cy: ((wz + VECTOR_MAP_HALF) / WORLD_SPAN) * MAP_SIZE,
  });

  const canvasToWorld = (cx: number, cy: number) => ({
    wx: Math.round((cx / MAP_SIZE) * WORLD_SPAN - VECTOR_MAP_HALF),
    wz: Math.round((cy / MAP_SIZE) * WORLD_SPAN - VECTOR_MAP_HALF),
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const { playerX: px, playerZ: pz, playerYaw: yaw, blips: currentBlips } =
        stateRef.current;
      const blinkOn = phaseRef.current % 2 === 0;

      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Crisp 100% vector NYC atlas styled directly after the user's colored reference map — EXACT 1:1 world alignment!
      drawNycVectorMap(ctx, {
        toCanvas: worldToCanvas,
        scale: MAP_SCALE,
        width: MAP_SIZE,
        height: MAP_SIZE,
        isFullAtlas: true,
      });

      const ordered = [...currentBlips].sort((a, b) => {
        const weight = (k: MinimapBlip['kind']) =>
          k === 'story'
            ? 8
            : k === 'cash_truck'
              ? 7
              : k === 'robber'
                ? 6
                : k === 'mission'
                  ? 5
                  : k === 'police'
                    ? 4
                    : k === 'gps'
                      ? 3
                      : k === 'mission_giver' || k === 'house' || k === 'chop_shop'
                        ? 2
                        : JOB_KINDS.has(k) || k === 'atm'
                          ? 1
                          : 0;
        return weight(a.kind) - weight(b.kind);
      });

      for (const b of ordered) {
        const { cx, cy } = worldToCanvas(b.x, b.z);

        if (b.kind === 'story') {
          if (blinkOn) {
            ctx.beginPath();
            ctx.arc(cx, cy, 15, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.95)';
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
          const r = blinkOn ? 9 : 7;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.fillStyle = blinkOn ? '#FEF08A' : '#F59E0B';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          if (b.label) {
            ctx.fillStyle = '#FEF08A';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.label, cx, cy - 18);
          }
          continue;
        }

        if (b.kind === 'mission') {
          if (blinkOn) {
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          if (b.icon === 'flower') {
            drawFlowerIcon(
              ctx,
              cx,
              cy,
              blinkOn ? 1.45 : 1.15,
              blinkOn ? '#FB923C' : '#EA580C',
              '#FEF08A',
            );
          } else {
            const r = blinkOn ? 8 : 6;
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx, cy + r);
            ctx.lineTo(cx - r, cy);
            ctx.closePath();
            ctx.fillStyle = blinkOn ? '#FDBA74' : '#EA580C';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
          }
          if (b.label) {
            ctx.fillStyle = '#FED7AA';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.label, cx, cy - 16);
          }
          continue;
        }

        if (b.kind === 'mission_giver') {
          if (b.icon === 'flower') {
            drawFlowerIcon(ctx, cx, cy, 1.05, '#F97316', '#FEF08A');
          } else {
            ctx.beginPath();
            ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#F97316';
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          continue;
        }

        if (b.kind === 'police') {
          ctx.beginPath();
          ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = blinkOn ? '#3B82F6' : '#EF4444';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          continue;
        }

        if (b.kind === 'gps') {
          ctx.beginPath();
          ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = '#06B6D4';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          continue;
        }

        if (b.kind === 'bank') {
          ctx.beginPath();
          ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = '#047857';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#FACC15';
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 8.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', cx, cy + 0.5);
          ctx.textBaseline = 'alphabetic';
          continue;
        }

        if (b.kind === 'subway') {
          ctx.fillStyle = '#065F46';
          ctx.fillRect(cx - 5.5, cy - 5.5, 11, 11);
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 5.5, cy - 5.5, 11, 11);
          ctx.fillStyle = '#ECFDF5';
          ctx.font = 'bold 8px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('M', cx, cy + 3);
          continue;
        }

        if (JOB_KINDS.has(b.kind)) {
          ctx.fillStyle = '#3B82F6';
          ctx.fillRect(cx - 4.5, cy - 4.5, 9, 9);
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#E0F2FE';
          ctx.strokeRect(cx - 4.5, cy - 4.5, 9, 9);
          continue;
        }

        if (b.kind === 'robber') {
          ctx.beginPath();
          ctx.arc(cx, cy, blinkOn ? 7 : 5, 0, Math.PI * 2);
          ctx.fillStyle = blinkOn ? '#EF4444' : '#F59E0B';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          continue;
        }

        if (b.kind === 'cash_truck') {
          ctx.fillStyle = blinkOn ? '#FACC15' : '#EF4444';
          ctx.fillRect(cx - 7, cy - 5, 14, 10);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#FFFFFF';
          ctx.strokeRect(cx - 7, cy - 5, 14, 10);
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 7.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', cx, cy + 0.5);
          ctx.textBaseline = 'alphabetic';
          continue;
        }

        if (b.kind === 'chop_shop') {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 6.5);
          ctx.lineTo(cx + 6.5, cy);
          ctx.lineTo(cx, cy + 6.5);
          ctx.lineTo(cx - 6.5, cy);
          ctx.closePath();
          ctx.fillStyle = '#F97316';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#0F172A';
          ctx.stroke();
          continue;
        }

        if (b.kind === 'atm') {
          ctx.fillStyle = '#0891B2';
          ctx.fillRect(cx - 4, cy - 4, 8, 8);
          ctx.strokeStyle = '#A5F3FC';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 4, cy - 4, 8, 8);
          continue;
        }

        if (b.kind === 'house') {
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 5.5);
          ctx.lineTo(cx + 5.5, cy - 0.5);
          ctx.lineTo(cx + 4, cy - 0.5);
          ctx.lineTo(cx + 4, cy + 5);
          ctx.lineTo(cx - 4, cy + 5);
          ctx.lineTo(cx - 4, cy - 0.5);
          ctx.lineTo(cx - 5.5, cy - 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = '#0F172A';
          ctx.stroke();
          continue;
        }

        if (SHOP_KINDS.has(b.kind)) {
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#22C55E';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = '#052E16';
          ctx.stroke();
        }
      }

      const bobP = worldToCanvas(px, pz);
      ctx.save();
      ctx.translate(bobP.cx, bobP.cy);
      ctx.rotate(-yaw + Math.PI);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();
      ctx.restore();
    };

    draw();
    const timer = window.setInterval(() => {
      phaseRef.current = (phaseRef.current + 1) % 2;
      draw();
    }, 260);
    return () => window.clearInterval(timer);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * MAP_SIZE;
    const cy = ((e.clientY - rect.top) / rect.height) * MAP_SIZE;
    const { wx, wz } = canvasToWorld(cx, cy);
    const distName = getDistrictName(wx, wz);
    onSetGps(wx, wz, distName);
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * MAP_SIZE;
    const cy = ((e.clientY - rect.top) / rect.height) * MAP_SIZE;
    let found: string | null = null;
    for (const b of blips) {
      const p = worldToCanvas(b.x, b.z);
      if (Math.hypot(p.cx - cx, p.cy - cy) < 13 && b.label) {
        found = b.label;
        break;
      }
    }
    setHoveredLabel(found);
  };

  const activeHouseObj = HOUSE_CATALOG.find((h) => h.id === activeHomeId) ?? HOUSE_CATALOG[0];

  const featuredPlaces = FEATURED_PLACE_IDS.map((meta) => {
    const poi = CITY_POIS.find((p) => p.id === meta.id);
    if (!poi) return null;
    return {
      ...poi,
      category: meta.category,
      accent: meta.accent,
      district: getDistrictName(poi.x, poi.z),
    };
  }).filter((p): p is NonNullable<typeof p> => p !== null);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060607]/88 p-3 sm:p-5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expanded-map-title"
    >
      <div className="ny-panel w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="ny-checker-bar shrink-0" aria-hidden="true" />
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b-2 border-[#09090B] bg-[#191B1F]">
          <div className="flex items-center gap-3 min-w-0">
            <MapPin className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="expanded-map-title"
                className="font-display text-xl sm:text-2xl font-extrabold text-[#F3EDE2] leading-none truncate"
              >
                Mapa e Central de Nova York
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="font-mono-nums text-[#4ADE80] font-bold">
                  ${money.toLocaleString('pt-BR')}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    alignment === 'Vilão'
                      ? 'text-[#FF5B6B] font-medium'
                      : alignment === 'Herói de NYC'
                        ? 'text-[#60A5FA] font-medium'
                        : 'text-[#4ADE80] font-medium'
                  }
                >
                  {alignment} ({karma > 0 ? `+${karma}` : karma})
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#D6D0C4]">
                  Sua Casa: <strong className="text-[#FACC15]">{activeHouseObj.name}</strong>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-[11px] text-[#A1A1AA]">
              <kbd className="ny-keycap mr-1">Tab</kbd> ou <kbd className="ny-keycap mx-1">Esc</kbd>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar mapa"
              className="ny-btn-ink p-2 min-w-[38px] min-h-[38px] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left: Interactive NYC Map + Complete Legends */}
          <div className="lg:col-span-6 p-4 sm:p-5 border-b-2 lg:border-b-0 lg:border-r-2 border-[#09090B] flex flex-col justify-between gap-3 overflow-y-auto bg-[#0F1013]">
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-full max-w-[460px] flex items-center justify-between text-xs min-h-[26px]">
                <span className="text-[#A1A1AA]">
                  {hoveredLabel ? (
                    <span className="text-[#FACC15] font-semibold">{hoveredLabel}</span>
                  ) : (
                    'Clique no mapa para marcar o GPS'
                  )}
                </span>
                {gpsTargetLabel && (
                  <button
                    type="button"
                    onClick={onClearGps}
                    className="ny-btn-ink inline-flex items-center gap-1.5 px-2.5 py-1 text-[#FACC15] cursor-pointer text-[11px] font-semibold shrink-0"
                  >
                    <Compass className="w-3 h-3" aria-hidden="true" />
                    <span>Limpar GPS ({gpsTargetLabel})</span>
                  </button>
                )}
              </div>

              <canvas
                ref={canvasRef}
                width={MAP_SIZE}
                height={MAP_SIZE}
                onClick={handleCanvasClick}
                onMouseMove={handleCanvasMove}
                onMouseLeave={() => setHoveredLabel(null)}
                className="w-full max-w-[460px] aspect-square border-2 border-[#09090B] shadow-[4px_4px_0_#050506] cursor-crosshair block"
              />
            </div>

            {/* Complete Map Legends */}
            <div className="w-full max-w-[460px] mx-auto bg-[#16181C] border-2 border-[#09090B] p-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#D6D0C4] uppercase tracking-wider">
                Legenda do Mapa
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2 text-xs text-[#E5DFD2]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rotate-45 bg-yellow-300 border border-white inline-block shrink-0" />
                  <span className="text-amber-200 font-semibold">História</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rotate-45 bg-orange-400 inline-block shrink-0" />
                  <span>Missão</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-blue-500 border border-sky-100 inline-block shrink-0" />
                  <span>Emprego</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-700 border border-yellow-400 text-[8px] font-bold text-yellow-200 inline-flex items-center justify-center shrink-0">
                    $
                  </span>
                  <span>Banco NYC</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-amber-400 inline-block shrink-0" />
                  <span>Casa</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shrink-0" />
                  <span>Loja</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex shrink-0">
                    <span className="w-1.5 h-2.5 rounded-l-full bg-blue-500 inline-block" />
                    <span className="w-1.5 h-2.5 rounded-r-full bg-red-500 inline-block" />
                  </span>
                  <span>Polícia</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-emerald-800 border border-emerald-400 text-[8px] font-bold text-emerald-100 inline-flex items-center justify-center shrink-0">
                    M
                  </span>
                  <span>Metrô</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 border border-white inline-block shrink-0" />
                  <span>Ladrão</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-2.5 bg-yellow-400 border border-white inline-block shrink-0" />
                  <span>Carro-Forte</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rotate-45 bg-orange-500 border border-slate-950 inline-block shrink-0" />
                  <span>Desmanche</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-cyan-600 border border-cyan-200 inline-block shrink-0" />
                  <span>ATM ($)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: City Administration Tabs (Lugares, Empregos, Casas) */}
          <div className="lg:col-span-6 flex flex-col min-h-0 overflow-hidden bg-[#131417]">
            <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-5 py-3 border-b-2 border-[#09090B] bg-[#0F1013]">
              <button
                type="button"
                onClick={() => setTab('places')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'places'
                    ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B]'
                    : 'text-[#D6D0C4] hover:bg-slate-800'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lugares da Cidade</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('jobs')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'jobs'
                    ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B]'
                    : 'text-[#D6D0C4] hover:bg-slate-800'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Empregos</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('houses')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'houses'
                    ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B]'
                    : 'text-[#D6D0C4] hover:bg-slate-800'
                }`}
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Casas</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('crime')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'crime'
                    ? 'bg-red-500 text-white'
                    : 'text-red-300 hover:bg-slate-800'
                }`}
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Crime &amp; Ação</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {tab === 'places' && (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#A1A1AA]">
                    Escolha um ponto de Nova York para traçar a rota no GPS imediatamente.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {featuredPlaces.map((place) => (
                      <div
                        key={place.id}
                        className="p-3 rounded-[2px] bg-[#17191D] border border-[#09090B] hover:border-[#2D2F36] flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className={`text-[10px] font-semibold uppercase tracking-wide ${place.accent}`}>
                            {place.category}
                          </div>
                          <div className="text-sm font-semibold text-[#F3EDE2] truncate mt-0.5">
                            {place.label}
                          </div>
                          <div className="text-[11px] text-[#A1A1AA] truncate">
                            {place.district}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSetGps(place.x, place.z, place.label);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-[2px] bg-cyan-500/18 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Ir (GPS)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'jobs' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#F3EDE2]">
                        {karma <= -25
                          ? 'Reputação baixa — faça trabalhos ou doação!'
                          : 'Empregos de Nova York'}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                        Escolha um trabalho para iniciar a rota agora mesmo.
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={money < 100}
                      onClick={onDonateKarma}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[2px] text-xs font-semibold whitespace-nowrap ${
                        money >= 100
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Doar $100 (+18 Karma)</span>
                    </button>
                  </div>

                  {activeJob && (
                    <div className="p-3.5 rounded-[2px] bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#4ADE80]">
                          Emprego ativo: {activeJob.title}
                        </div>
                        <div className="text-[11px] text-[#D6D0C4] mt-0.5">
                          {activeJob.targetLabel} · {Math.ceil(activeJob.timeLeft)}s
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onCancelJob}
                        className="px-3 py-1.5 rounded-[2px] bg-slate-900 hover:bg-slate-800 border border-[#2D2F36] text-xs font-medium text-red-300 cursor-pointer whitespace-nowrap"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {JOBS_CATALOG.map((j) => {
                      const lockedCop = j.type === 'police_duty' && karma <= -25;
                      return (
                        <div
                          key={j.type}
                          className="p-3.5 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="text-[11px] font-mono-nums text-[#4ADE80] font-semibold">
                              {j.payLabel}
                            </div>
                            <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                              {j.title}
                            </h3>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                              {j.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={lockedCop}
                            onClick={() => {
                              onStartJob(j.type);
                              onClose();
                            }}
                            className={`w-full py-2 px-3 rounded-[2px] font-semibold text-xs transition-colors whitespace-nowrap ${
                              lockedCop
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'ny-btn-cab cursor-pointer'
                            }`}
                          >
                            {lockedCop ? 'Bloqueado (Vilão)' : 'Aceitar Trabalho'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'houses' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-[#09090B]">
                    <div className="text-xs font-semibold text-[#F3EDE2]">
                      Administração de Residências
                    </div>
                    <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                      Você sempre mantém 1 casa ativa (<strong className="text-[#4ADE80]">Sua Casa</strong>).
                      Ao comprar outra, a nova passa a ser <strong className="text-[#4ADE80]">Sua Casa</strong> e a anterior fica <strong className="text-[#FACC15]">à venda</strong>.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {HOUSE_CATALOG.map((house) => {
                      const isActive = activeHomeId === house.id;
                      const price = house.price === 0 ? 0 : adjustPrice(house.price);
                      const canAfford = isActive || money >= price;

                      return (
                        <div
                          key={house.id}
                          className={`p-3.5 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-3 ${
                            isActive ? 'border-emerald-400/75' : 'border-[#09090B]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-3.5 h-3.5 rounded-sm border border-white/25 inline-block shrink-0"
                                  style={{
                                    backgroundColor: `#${house.wallColor
                                      .toString(16)
                                      .padStart(6, '0')}`,
                                  }}
                                />
                                <h4 className="font-display text-sm font-bold text-[#F3EDE2]">
                                  {house.name}
                                </h4>
                              </div>
                              <span
                                className={`font-mono-nums text-xs font-bold ${
                                  isActive ? 'text-[#4ADE80]' : 'text-[#FACC15]'
                                }`}
                              >
                                {isActive
                                  ? 'Sua Casa'
                                  : `Casa à Venda · $ ${price.toLocaleString('pt-BR')}`}
                              </span>
                            </div>

                            <div className="text-[11px] text-sky-300/90 mt-0.5">
                              {house.district}
                            </div>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                              {house.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isActive ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onGoHome(house.id);
                                  onClose();
                                }}
                                className="flex-1 py-2 px-3 rounded-[2px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                              >
                                Entrar na Sua Casa
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => {
                                  if (ownedHouses.includes(house.id) && house.price === 0) {
                                    onSetActiveHome(house.id);
                                  } else {
                                    onBuyHouse(house.id);
                                  }
                                }}
                                className={`flex-1 py-2 px-3 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                                  canAfford
                                    ? 'ny-btn-cab cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {price === 0
                                  ? 'Mudar para Sua Casa ($0)'
                                  : canAfford
                                    ? `Comprar ($ ${price.toLocaleString('pt-BR')})`
                                    : 'Dinheiro Insuficiente'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                onSetGps(house.x, house.doorZ, house.name);
                                onClose();
                              }}
                              className="px-3 py-2 rounded-[2px] bg-slate-800 hover:bg-slate-700 border border-[#2D2F36] text-cyan-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              GPS
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'crime' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-[2px] bg-red-500/10 border border-red-500/35">
                    <div className="text-xs font-semibold text-red-200">
                      Operações Clandestinas &amp; Ação em Nova York
                    </div>
                    <p className="text-[11px] text-[#D6D0C4] mt-0.5 leading-relaxed">
                      Cada golpe rende dinheiro rápido com efeitos e sirenes, mas baixa seu Karma e alerta a NYPD com tempo de fuga antes do cerco.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-yellow-500/40 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-yellow-300 font-semibold">
                          $750 – $950 · 3 Estrelas
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Saque ao Carro-Forte
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          Um blindado cheio de malotes circula pelas avenidas. Intercepte, chegue perto e aperte [F] para explodir os cofres!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSpawnCashTruck();
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        Localizar / Ativar Carro-Forte
                      </button>
                    </div>

                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-orange-500/40 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-orange-300 font-semibold">
                          $680 · 4 Checkpoints
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Corrida Clandestina
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          Racha noturno/diurno de alta velocidade atravessando Midtown, borda do Central Park, Wall St e Brooklyn!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onStartJob('street_race');
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        Iniciar Racha Agora
                      </button>
                    </div>

                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-[#2D2F36] flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-orange-300 font-semibold">
                          $190 – $770 · Bônus Roubado
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Desmanche Clandestino
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          Leve qualquer carro ou moto (roubado dá +$150 bônus!) até a garagem de neon ao sul da loja de Esportes e aperte [F].
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSetGps(CHOP_SHOP_POS.x, CHOP_SHOP_POS.z, CHOP_SHOP_POS.label);
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-slate-800 hover:bg-slate-700 border border-orange-400/50 text-orange-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        Marcar GPS do Desmanche
                      </button>
                    </div>

                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-[#2D2F36] flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-cyan-300 font-semibold">
                          $180 – $340 · 1–2 Estrelas
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Arrombar Caixa Eletrônico (ATM)
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          8 caixas espalhados nas calçadas com tela verde. Chegue perto a pé e aperte [F] para soltar chuva de notas!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onGpsNearestAtm();
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        GPS p/ ATM Mais Próximo
                      </button>
                    </div>

                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-red-500/35 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-red-300 font-semibold">
                          $320 – $520 · Tecla [G]
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Assaltar Caixa das Lojas
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          Entre no Mercado 24H, Mc&apos;Junior&apos;s, Roupas ou Esportes, vá até o balcão e pressione [G] para render o caixa.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const market = CITY_POIS.find((p) => p.id === 'market');
                          if (market) onSetGps(market.x, market.z, market.label);
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-slate-800 hover:bg-slate-700 border border-red-400/50 text-red-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        GPS p/ Mercado 24H
                      </button>
                    </div>

                    <div className="p-3.5 rounded-[2px] bg-[#17191D] border border-emerald-500/35 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-nums text-[#4ADE80] font-semibold">
                          $650 – $950 · Grande Golpe
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#F3EDE2] mt-0.5">
                          Cofre do Banco de Nova York
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1">
                          Entre no Banco em Wall Street, vá ao cofre no fundo e aperte [F]. Fuja em até 13s antes do cerco da NYPD!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const bank = CITY_POIS.find((p) => p.id === 'bank');
                          if (bank) onSetGps(bank.x, bank.z, bank.label);
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-[2px] bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
                      >
                        Marcar GPS do Banco
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
