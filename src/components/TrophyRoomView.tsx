import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { TrophyRecord } from '../types/game';
import { SoccerTrophySvg } from './ClubCrest';
import { sound } from '../engine/sound';

interface TrophyRoomViewProps {
  trophies: TrophyRecord[];
  onBack: () => void;
}

export const TrophyRoomView: React.FC<TrophyRoomViewProps> = ({ trophies, onBack }) => {
  return (
    <div className="flex flex-col h-full bg-[#080C12]">
      <header className="flex items-center gap-4 px-5 py-3.5 bg-[#0E1520] border-b border-white/10 shrink-0">
        <button
          onClick={() => {
            sound.click();
            onBack();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-200 hover:border-[#00E676] transition whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Menu Principal
        </button>
        <div>
          <h1 className="font-display font-extrabold text-xl sm:text-2xl text-white uppercase tracking-wide">
            Sala de Troféus
          </h1>
          <p className="text-xs text-slate-400">
            {trophies.length} {trophies.length === 1 ? 'conquista registrada' : 'conquistas registradas'}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-8">
        <div className="max-w-4xl mx-auto">
          {trophies.length === 0 ? (
            <div className="bg-[#101722] border border-white/10 rounded-xl p-10 text-center">
              <div className="flex justify-center mb-4 opacity-50">
                <SoccerTrophySvg size={72} />
              </div>
              <h2 className="font-display font-bold text-2xl text-white mb-1">
                Galeria Vazia
              </h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Vença o campeonato no Modo Técnico, conquiste títulos na Carreira Jogador ou ganhe taças na Partida Rápida para exibir suas conquistas aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {trophies.map((t) => (
                <div
                  key={t.id}
                  className="bg-[#101722] border border-white/10 rounded-xl p-5 flex flex-col items-center text-center"
                >
                  <SoccerTrophySvg size={64} className="mb-3" />
                  <div className="font-mono-num text-xs font-bold text-[#F5B700] mb-1">
                    {t.year} · {t.mode}
                  </div>
                  <h3 className="font-display font-extrabold text-xl text-white leading-tight">
                    {t.competition}
                  </h3>
                  <div className="text-sm font-semibold text-[#00E676] mt-1">{t.clubName}</div>
                  <div className="text-xs text-slate-400 mt-1.5">{t.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
