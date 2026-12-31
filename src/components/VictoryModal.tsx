import React from 'react';
import { Award, Clock, RotateCcw, Trophy } from 'lucide-react';
import { KarmaAlignment } from '../game/types';

interface VictoryModalProps {
  elapsedSec: number;
  money: number;
  karma: number;
  alignment: KarmaAlignment;
  completedMissionsCount: number;
  onContinueFreeRoam: () => void;
  onRestartStory: () => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  elapsedSec,
  money,
  karma,
  alignment,
  completedMissionsCount,
  onContinueFreeRoam,
  onRestartStory,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060607]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="ny-panel w-full max-w-lg overflow-hidden">
        <div className="ny-checker-bar" aria-hidden="true" />
        <div className="px-6 py-5 bg-[#191B1F] border-b-2 border-[#09090B] text-center space-y-1.5">
          <Trophy className="w-10 h-10 text-[#FACC15] mx-auto" aria-hidden="true" />
          <div className="text-xs font-semibold text-[#FACC15]">
            5 Capítulos · 40 Missões Concluídas
          </div>
          <h2
            id="victory-title"
            className="font-display text-4xl font-extrabold text-[#F3EDE2] tracking-wide"
          >
            JOGO ZERADO
          </h2>
          <p className="text-sm text-[#D6D0C4] leading-relaxed">
            Você derrotou o <span className="text-[#FACC15] font-semibold">Chefão Viktor</span>, escapou no jatinho privado e fechou todas as 40 missões de Nova York.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-[#0A0A0C] border-2 border-[#09090B]">
              <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Clock className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                <span>Tempo</span>
              </div>
              <div className="font-display text-2xl font-extrabold text-[#F3EDE2] mt-0.5 tabular-nums">
                {formatDuration(elapsedSec)}
              </div>
            </div>

            <div className="p-3.5 bg-[#0A0A0C] border-2 border-[#09090B]">
              <div className="text-xs text-[#A1A1AA]">Saldo Atual</div>
              <div className="font-display text-2xl font-extrabold text-[#4ADE80] mt-0.5 tabular-nums">
                ${money.toLocaleString('pt-BR')}
              </div>
            </div>

            <div className="p-3.5 bg-[#0A0A0C] border-2 border-[#09090B]">
              <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Award className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                <span>Reputação</span>
              </div>
              <div className="font-display text-xl font-bold text-[#60A5FA] mt-0.5">
                {alignment} ({karma})
              </div>
            </div>

            <div className="p-3.5 bg-[#0A0A0C] border-2 border-[#09090B]">
              <div className="text-xs text-[#A1A1AA]">Missões Feitas</div>
              <div className="font-display text-2xl font-extrabold text-[#FACC15] mt-0.5 tabular-nums">
                {completedMissionsCount + 40}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onContinueFreeRoam}
              className="ny-btn-cab flex-1 py-3 px-4 font-display font-bold text-base tracking-wide cursor-pointer whitespace-nowrap"
            >
              Continuar em Mundo Livre
            </button>
            <button
              type="button"
              onClick={onRestartStory}
              className="ny-btn-ink inline-flex items-center justify-center gap-1.5 py-3 px-4 font-semibold text-sm cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Recomeçar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
