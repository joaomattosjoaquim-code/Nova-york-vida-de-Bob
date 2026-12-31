import React from 'react';
import { Eye, Home, MapPin, Play, SlidersHorizontal } from 'lucide-react';
import { GraphicsTier } from '../game/types';

interface PauseModalProps {
  money: number;
  districtName: string;
  tier: GraphicsTier;
  fps: number;
  freeLookCamera: boolean;
  onResume: () => void;
  onToggleFreeLook: () => void;
  onOpenExpandedMap: () => void;
  onOpenGraphics: () => void;
  onExitMenu: () => void;
}

const TIER_LABELS: Record<GraphicsTier, string> = {
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
};

export const PauseModal: React.FC<PauseModalProps> = ({
  money,
  districtName,
  tier,
  fps,
  freeLookCamera,
  onResume,
  onToggleFreeLook,
  onOpenExpandedMap,
  onOpenGraphics,
  onExitMenu,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060607]/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-nyc-title"
    >
      <div className="ny-panel w-full max-w-sm overflow-hidden">
        <div className="ny-checker-bar" aria-hidden="true" />
        <div className="p-6">
          <h2
            id="pause-nyc-title"
            className="font-display text-3xl font-extrabold text-[#F3EDE2] text-center tracking-wide"
          >
            PAUSA
          </h2>
          <p className="text-xs text-[#A1A1AA] text-center mt-1 mb-6 font-mono-nums">
            {districtName} <span aria-hidden="true">·</span> ${money.toLocaleString('pt-BR')} <span aria-hidden="true">·</span> {fps} FPS
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="ny-btn-cab w-full inline-flex items-center justify-between px-4 py-3 min-h-[46px] font-display text-lg font-bold tracking-wide cursor-pointer whitespace-nowrap"
            >
              <span>Retomar [Esc]</span>
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleFreeLook}
              className="ny-btn-ink w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 min-h-[44px] font-medium text-sm cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <span>Câmera Livre [L]</span>
              </span>
              <span
                className={`text-[11px] font-mono-nums font-bold ${
                  freeLookCamera ? 'text-[#4ADE80]' : 'text-[#A1A1AA]'
                }`}
              >
                {freeLookCamera ? 'Ativa' : 'Arrastar'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenGraphics}
              className="ny-btn-ink w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 min-h-[44px] font-medium text-sm cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                <span>Opções e Vídeo [F6]</span>
              </span>
              <span className="text-[11px] font-mono-nums font-bold text-[#FACC15]">
                {TIER_LABELS[tier]}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenExpandedMap}
              className="ny-btn-ink w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 min-h-[44px] font-medium text-sm cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                <span>Mapa e Cidade [Tab]</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onExitMenu}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-[#A1A1AA] hover:text-[#F3EDE2] hover:bg-[#1D1F24] border border-transparent hover:border-[#27272A] font-medium text-sm cursor-pointer whitespace-nowrap transition-colors"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Menu Principal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
