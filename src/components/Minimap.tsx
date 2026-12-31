import React, { useEffect, useRef } from 'react';
import { drawNycVectorMap } from '../game/nycVectorMap';
import { MinimapBlip } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  districtName: string;
  onExpandMap: () => void;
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

function drawMiniFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  petalColor: string,
  centerColor: string,
): void {
  const petalDist = 3.1 * scale;
  const petalRad = 1.95 * scale;
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * petalDist, cy + Math.sin(a) * petalDist, petalRad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 1.9 * scale, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
}

export const Minimap: React.FC<MinimapProps> = ({
  playerX,
  playerZ,
  playerYaw,
  blips,
  districtName,
  onExpandMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ playerX, playerZ, playerYaw, blips });
  const phaseRef = useRef(0);

  stateRef.current = { playerX, playerZ, playerYaw, blips };

  const renderMinimap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { playerX: px, playerZ: pz, playerYaw: yaw, blips: currentBlips } =
      stateRef.current;
    const blinkOn = phaseRef.current % 2 === 0;

    const size = 156;
    const half = size / 2;
    // Zoomed crisp 1:1 vector radar showing ~680m across centered accurately on the player!
    const scale = 0.23;
    const toCanvas = (wx: number, wz: number) => ({
      cx: half + (wx - px) * scale,
      cy: half + (wz - pz) * scale,
    });

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.clip();

    drawNycVectorMap(ctx, {
      toCanvas,
      scale,
      width: size,
      height: size,
      isFullAtlas: false,
    });

    ctx.save();
    ctx.translate(half, half);

    const ordered = [...currentBlips].sort((a, b) => {
      const weight = (k: MinimapBlip['kind']) =>
        k === 'story'
          ? 9
          : k === 'target_car' || k === 'bomb'
            ? 8
            : k === 'enemy' || k === 'ally'
              ? 7
              : k === 'cash_truck'
                ? 6
                : k === 'robber'
                  ? 5
                  : k === 'mission'
                    ? 4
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

    const clampRadius = half - 8;
    for (const b of ordered) {
      const bx = (b.x - px) * scale;
      const bz = (b.z - pz) * scale;
      const dist = Math.hypot(bx, bz);
      const drawX = dist > clampRadius ? (bx / dist) * clampRadius : bx;
      const drawZ = dist > clampRadius ? (bz / dist) * clampRadius : bz;

      if (b.kind === 'story') {
        if (blinkOn) {
          ctx.beginPath();
          ctx.arc(drawX, drawZ, 9.8, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }
        const r = blinkOn ? 6.6 : 5.0;
        ctx.beginPath();
        ctx.moveTo(drawX, drawZ - r);
        ctx.lineTo(drawX + r, drawZ);
        ctx.lineTo(drawX, drawZ + r);
        ctx.lineTo(drawX - r, drawZ);
        ctx.closePath();
        ctx.fillStyle = blinkOn ? '#FEF08A' : '#F59E0B';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#09090B';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'enemy') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, blinkOn ? 4.3 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#FEE2E2';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'target_car') {
        const s = blinkOn ? 5.2 : 4.2;
        ctx.fillStyle = blinkOn ? '#F97316' : '#EF4444';
        ctx.fillRect(drawX - s, drawZ - s * 0.75, s * 2, s * 1.5);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(drawX - s, drawZ - s * 0.75, s * 2, s * 1.5);
        continue;
      }

      if (b.kind === 'ally') {
        const r = 4.8;
        ctx.beginPath();
        ctx.moveTo(drawX, drawZ - r);
        ctx.lineTo(drawX + r, drawZ);
        ctx.lineTo(drawX, drawZ + r);
        ctx.lineTo(drawX - r, drawZ);
        ctx.closePath();
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'bomb') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, blinkOn ? 5.5 : 4.0, 0, Math.PI * 2);
        ctx.fillStyle = blinkOn ? '#DC2626' : '#F59E0B';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#FEF08A';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'mission') {
        if (blinkOn) {
          ctx.beginPath();
          ctx.arc(drawX, drawZ, 8.6, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        if (b.icon === 'flower') {
          drawMiniFlower(
            ctx,
            drawX,
            drawZ,
            blinkOn ? 1.15 : 0.9,
            blinkOn ? '#FB923C' : '#EA580C',
            '#FEF08A',
          );
        } else {
          const r = blinkOn ? 6.0 : 4.4;
          ctx.beginPath();
          ctx.moveTo(drawX, drawZ - r);
          ctx.lineTo(drawX + r, drawZ);
          ctx.lineTo(drawX, drawZ + r);
          ctx.lineTo(drawX - r, drawZ);
          ctx.closePath();
          ctx.fillStyle = blinkOn ? '#FDBA74' : '#EA580C';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        }
        continue;
      }

      if (b.kind === 'mission_giver') {
        if (b.icon === 'flower') {
          drawMiniFlower(ctx, drawX, drawZ, 0.82, '#F97316', '#FEF08A');
        } else {
          ctx.beginPath();
          ctx.arc(drawX, drawZ, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = '#F97316';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        }
        continue;
      }

      if (b.kind === 'police') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = blinkOn ? '#3B82F6' : '#EF4444';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'gps') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#06B6D4';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'bank') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = '#047857';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FACC15';
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', drawX, drawZ + 0.5);
        ctx.textBaseline = 'alphabetic';
        continue;
      }

      if (b.kind === 'subway') {
        ctx.fillStyle = '#065F46';
        ctx.fillRect(drawX - 3.2, drawZ - 3.2, 6.4, 6.4);
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(drawX - 3.2, drawZ - 3.2, 6.4, 6.4);
        continue;
      }

      if (JOB_KINDS.has(b.kind)) {
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(drawX - 3.6, drawZ - 3.6, 7.2, 7.2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#E0F2FE';
        ctx.strokeRect(drawX - 3.6, drawZ - 3.6, 7.2, 7.2);
        continue;
      }

      if (b.kind === 'robber') {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, blinkOn ? 5.2 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = blinkOn ? '#EF4444' : '#F59E0B';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'cash_truck') {
        ctx.fillStyle = blinkOn ? '#FACC15' : '#EF4444';
        ctx.fillRect(drawX - 4.6, drawZ - 3.6, 9.2, 7.2);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(drawX - 4.6, drawZ - 3.6, 9.2, 7.2);
        continue;
      }

      if (b.kind === 'chop_shop') {
        ctx.beginPath();
        ctx.moveTo(drawX, drawZ - 4.8);
        ctx.lineTo(drawX + 4.8, drawZ);
        ctx.lineTo(drawX, drawZ + 4.8);
        ctx.lineTo(drawX - 4.8, drawZ);
        ctx.closePath();
        ctx.fillStyle = '#F97316';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#09090B';
        ctx.stroke();
        continue;
      }

      if (b.kind === 'atm') {
        ctx.fillStyle = '#0891B2';
        ctx.fillRect(drawX - 2.6, drawZ - 2.6, 5.2, 5.2);
        ctx.strokeStyle = '#A5F3FC';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(drawX - 2.6, drawZ - 2.6, 5.2, 5.2);
        continue;
      }

      if (b.kind === 'house') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(drawX, drawZ - 4.4);
        ctx.lineTo(drawX + 4.4, drawZ - 0.5);
        ctx.lineTo(drawX + 3.2, drawZ - 0.5);
        ctx.lineTo(drawX + 3.2, drawZ + 4);
        ctx.lineTo(drawX - 3.2, drawZ + 4);
        ctx.lineTo(drawX - 3.2, drawZ - 0.5);
        ctx.lineTo(drawX - 4.4, drawZ - 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#09090B';
        ctx.stroke();
        continue;
      }

      if (SHOP_KINDS.has(b.kind)) {
        ctx.beginPath();
        ctx.arc(drawX, drawZ, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#22C55E';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#052E16';
        ctx.stroke();
      }
    }

    // Player heading arrow
    ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5.2);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-5, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    // Sharp North compass plate
    ctx.fillStyle = '#09090B';
    ctx.fillRect(half - 8, 2, 16, 13);
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', half, 11.5);
  };

  useEffect(() => {
    renderMinimap();
    const timer = window.setInterval(() => {
      phaseRef.current = (phaseRef.current + 1) % 2;
      renderMinimap();
    }, 280);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    renderMinimap();
  }, [playerX, playerZ, playerYaw, blips]);

  return (
    <div className="pointer-events-auto bg-[#09090B] border-2 border-[#09090B] shadow-[4px_4px_0_rgba(0,0,0,0.75)] w-[164px]">
      <button
        type="button"
        onClick={onExpandMap}
        title="Expandir Mapa Completo [Tab]"
        className="group relative block w-full overflow-hidden border border-[#FACC15]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <canvas
          ref={canvasRef}
          width={156}
          height={156}
          className="w-[158px] h-[158px] block"
        />
        <span className="absolute bottom-1.5 right-1.5 bg-[#09090B] border border-[#FACC15] px-1.5 py-0.5 text-[9px] font-mono-nums font-bold text-[#FACC15] group-hover:bg-[#FACC15] group-hover:text-[#09090B] transition-colors">
          TAB
        </span>
      </button>
      <div className="bg-[#121316] border-t-2 border-[#09090B] px-2 py-1 font-display text-xs font-bold tracking-wide text-[#F3EDE2] truncate text-center">
        {districtName}
      </div>
    </div>
  );
};
