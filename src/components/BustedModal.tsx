import React from 'react';
import { BustedInfo } from '../game/types';

interface BustedModalProps {
  info: BustedInfo;
  onContinue: () => void;
}

export const BustedModal: React.FC<BustedModalProps> = ({ info, onContinue }) => {
  const isArrest = info.reason === 'arrested';
  const isSurrender = info.reason === 'surrendered';
  const goesToPrison = Boolean(info.goesToPrison);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060607]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="busted-title"
    >
      <div className="ny-panel w-full max-w-md overflow-hidden text-center">
        <div
          className={`h-2 w-full ${
            isSurrender ? 'bg-[#2563EB]' : 'bg-[#E11D2E]'
          }`}
          aria-hidden="true"
        />
        <div className="p-6 sm:p-8">
          <p
            className={`text-xs font-semibold mb-1 ${
              isSurrender ? 'text-[#60A5FA]' : 'text-[#FF5B6B]'
            }`}
          >
            {isSurrender
              ? 'NYPD · Rendição Voluntária (+5 Karma)'
              : isArrest
                ? 'NYPD · Encaminhado à Prisão'
                : 'Hospital Bellevue NYC'}
          </p>
          <h2
            id="busted-title"
            className="font-display text-4xl font-extrabold text-[#F3EDE2] mb-2 tracking-wide"
          >
            {isSurrender
              ? 'VOCÊ SE ENTREGOU'
              : isArrest
                ? 'PRESO'
                : 'FORA DE COMBATE'}
          </h2>
          <p className="text-sm text-[#D6D0C4] leading-relaxed mb-6">
            {goesToPrison
              ? isSurrender
                ? 'Bob levantou as mãos e foi levado para a Prisão Estadual de Nova York. Cumpra as 5 tarefas das alas ou pague $1.200 de fiança.'
                : 'As viaturas da NYPD cercaram o Bob! Na Prisão Estadual, cumpra as 5 tarefas das alas ou pague $1.200 de fiança para sair antes.'
              : isSurrender
                ? 'Bob levantou as mãos e cooperou com a NYPD. A multa foi reduzida pela metade e suas estrelas foram zeradas.'
                : isArrest
                  ? 'As viaturas da NYPD cercaram o Bob. Você pagou a fiança na delegacia e suas estrelas foram limpas.'
                  : 'O impacto foi pesado demais e Bob precisou de atendimento médico em Midtown.'}
          </p>

          <div className="p-4 bg-[#0A0A0C] border-2 border-[#09090B] mb-6 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#A1A1AA]">
                {isSurrender
                  ? 'Multa reduzida (rendição):'
                  : isArrest
                    ? 'Apreensão / Multa NYPD:'
                    : 'Despesa médica (Bellevue):'}
              </span>
              <span className="font-mono-nums font-bold text-[#FF5B6B]">
                {info.fineAmount > 0
                  ? `-$${info.fineAmount.toLocaleString('pt-BR')}`
                  : '$0'}
              </span>
            </div>
            {goesToPrison && (
              <div className="flex items-center justify-between pt-2.5 border-t border-[#27272A]">
                <span className="text-[#A1A1AA]">Regime de soltura:</span>
                <span className="font-mono-nums font-bold text-[#FACC15]">
                  5 tarefas ou $1.200
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="ny-btn-cab w-full py-3 px-6 min-h-[46px] font-display text-lg font-bold tracking-wide cursor-pointer whitespace-nowrap"
          >
            {goesToPrison ? 'Ir para a Prisão' : 'Continuar em Midtown'}
          </button>
        </div>
      </div>
    </div>
  );
};
