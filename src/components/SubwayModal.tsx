import React from 'react';
import { TrainFront, X } from 'lucide-react';
import { SUBWAY_STATIONS } from '../game/city';

interface SubwayModalProps {
  playerX: number;
  playerZ: number;
  money: number;
  karma: number;
  onTravel: (stationId: string) => void;
  onClose: () => void;
}

export const SubwayModal: React.FC<SubwayModalProps> = ({
  playerX,
  playerZ,
  money,
  karma,
  onTravel,
  onClose,
}) => {
  const fare = karma <= -25 ? 19 : karma >= 50 ? 13 : 15;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subway-title"
    >
      <div className="ny-panel w-full max-w-md overflow-hidden">
        {/* Authentic NYC Subway Green Header */}
        <div className="px-5 py-3.5 bg-[#00933C] border-b-2 border-[#09090B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <TrainFront className="w-5 h-5 text-white shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="subway-title"
                className="font-display text-xl font-extrabold text-white leading-none"
              >
                METRÔ DE NOVA YORK
              </h2>
              <p className="text-xs text-white/90 mt-0.5 font-mono-nums">
                Passagem ${fare} · Saldo ${money}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar metrô"
            className="p-1.5 bg-[#09090B] text-white hover:text-[#FACC15] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2">
          {SUBWAY_STATIONS.map((st, idx) => {
            const isHere = Math.hypot(playerX - st.x, playerZ - st.z) < 12;
            const disabled = isHere || money < fare;
            return (
              <button
                key={st.id}
                type="button"
                disabled={disabled}
                onClick={() => onTravel(st.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 border-2 text-left transition-colors ${
                  isHere
                    ? 'bg-[#0E1B13] border-[#00933C] text-[#4ADE80] cursor-default'
                    : disabled
                      ? 'bg-[#0E0F12] border-[#27272A] text-[#52525B] cursor-not-allowed'
                      : 'bg-[#181A1F] hover:bg-[#23262E] border-[#09090B] hover:border-[#FACC15] text-[#F3EDE2] cursor-pointer'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="w-5 h-5 inline-flex items-center justify-center rounded-full bg-[#00933C] text-white font-display font-bold text-xs shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-semibold">{st.name}</span>
                </span>
                <span className="text-xs font-mono-nums font-semibold">
                  {isHere ? 'Aqui' : `$${fare}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
