import React, { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { Club, LeagueKey } from '../types/game';
import { LEAGUES } from '../data/leagues';
import { ClubCrest } from './ClubCrest';
import { sound } from '../engine/sound';

interface ClubSelectViewProps {
  title: string;
  subtitle: string;
  onSelect: (club: Club, leagueKey: LeagueKey) => void;
  onBack: () => void;
}

export const ClubSelectView: React.FC<ClubSelectViewProps> = ({
  title,
  subtitle,
  onSelect,
  onBack,
}) => {
  const [league, setLeague] = useState<LeagueKey>('A');
  const [query, setQuery] = useState('');

  const clubs = LEAGUES[league].clubs.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-[#080C12]">
      <header className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#0E1520] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => {
              sound.click();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-200 hover:border-[#00E676] transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-white uppercase tracking-wide truncate">
              {title}
            </h1>
            <p className="text-xs text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="relative hidden sm:block w-60">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar clube..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#141D2B] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00E676]"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Division Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#101722] border border-white/10 rounded-lg">
              {(['A', 'B', 'C', 'D'] as LeagueKey[]).map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    sound.click();
                    setLeague(k);
                  }}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                    league === k
                      ? 'bg-[#00E676] text-[#07120B]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {LEAGUES[k].name}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400">
              {clubs.length} clubes disponíveis · Temporada 2027
            </div>
          </div>

          {/* Club Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
            {clubs.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  sound.click();
                  onSelect(c, league);
                }}
                className="group text-left bg-[#101722] border border-white/10 hover:border-[#00E676] rounded-xl p-4 transition-all hover:-translate-y-0.5 flex flex-col items-center text-center"
              >
                <ClubCrest club={c} size={48} className="mb-2.5 group-hover:scale-105 transition-transform" />
                <div className="font-bold text-sm text-white truncate w-full">{c.name}</div>
                <div className="text-xs text-[#F5B700] tracking-wider my-1">
                  {'★'.repeat(c.stars)}
                  <span className="text-slate-600">{'★'.repeat(5 - c.stars)}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  OVR {c.ovr} · R$ {c.budget}M
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
