import React, { useState } from 'react';
import { FolderOpen, Play, SlidersHorizontal } from 'lucide-react';
import titleBackdrop from '../assets/images/nyc_title_backdrop_1797640368146.jpg';
import { SaveSlotSummary } from '../game/saveSlots';
import { GraphicsTier } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  currentTier: GraphicsTier;
  money: number;
  garageCount: number;
  continueSlot: SaveSlotSummary | null;
  onContinue: () => void;
  onOpenSlots: (mode: 'select' | 'new_game') => void;
  onOpenGraphics: () => void;
}

interface CityNewspaper {
  id: string;
  masthead: string;
  price: string;
  kicker: string;
  headline: string;
  subtitle: string;
  paperBg: string;
  dateLabel: string;
  stainPos: string;
}

const CITY_NEWSPAPERS: CityNewspaper[] = [
  {
    id: 'chronicle',
    masthead: 'THE NY CHRONICLE',
    price: '25¢',
    kicker: 'EXTRA · MANHATTAN',
    headline: 'Caos e brilho em Times Square',
    subtitle: 'Noite quente agita a avenida principal',
    paperBg: 'bg-[#DFCFA6]',
    dateLabel: 'OUT. 1987 · N° 42',
    stainPos: 'bottom-6 right-5',
  },
  {
    id: 'brooklyn',
    masthead: 'BROOKLYN DAILY',
    price: '15¢',
    kicker: 'PONTE & ORLA',
    headline: 'Fuga na Ponte do Brooklyn',
    subtitle: 'Táxis e sirenes cortam o pôr do sol',
    paperBg: 'bg-[#D5C295]',
    dateLabel: 'NOV. 1986 · ED. 19',
    stainPos: 'top-14 left-3',
  },
  {
    id: 'gazeta',
    masthead: 'GAZETA DA ILHA',
    price: '20¢',
    kicker: 'BAIRROS & RUAS',
    headline: 'Fatia por preço de banana',
    subtitle: 'Pizzaria do centro vira ponto da madrugada',
    paperBg: 'bg-[#CBB585]',
    dateLabel: 'DEZ. 1985 · N° 88',
    stainPos: 'bottom-12 left-6',
  },
];

const LEFT_COL_LINES = [
  'w-[88%]', 'w-full', 'w-[94%]', 'w-[97%]', 'w-[72%]',
  'w-[90%]', 'w-full', 'w-[92%]', 'w-[86%]', 'w-[60%]',
];

const RIGHT_COL_LINES = [
  'w-[96%]', 'w-[84%]', 'w-full', 'w-[91%]', 'w-[68%]',
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onContinue,
  onOpenSlots,
  onOpenGraphics,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [frontPaperIdx, setFrontPaperIdx] = useState(0);

  const cycleNewspaper = () => {
    setFrontPaperIdx((prev) => (prev + 1) % CITY_NEWSPAPERS.length);
  };

  return (
    <div className="relative w-full h-full overflow-hidden pointer-events-auto bg-[#0A0A0C] flex flex-col justify-between">
      {/* Static New York Sunset Backdrop */}
      {!imgFailed ? (
        <img
          src={titleBackdrop}
          alt="Avenida de Nova York ao pôr do sol com o Empire State e táxis amarelos"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center select-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#1B1712] via-[#2A1D12] to-[#0B0C10]"
        />
      )}

      {/* Asymmetric left-weighted scrim so the right avenue stays bright and readable */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#09090B]/92 via-[#09090B]/55 to-[#09090B]/18"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-[#09090B]/45"
      />

      {/* Top thin NYC taxi checkered trim strip */}
      <div aria-hidden="true" className="relative z-10 w-full ny-checker-bar shrink-0" />

      {/* Main Asymmetric Poster & Game Box Cover Lockup */}
      <div className="relative z-10 flex-1 flex items-center justify-between gap-10 px-7 sm:px-14 lg:px-20">
        <div className="flex flex-col items-start max-w-xl">
          <p className="text-xs sm:text-sm font-semibold text-[#F3EDE2]/85 tracking-wide mb-2 ny-text-shadow-hard">
            Manhattan &amp; Brooklyn <span aria-hidden="true" className="text-[#FACC15] mx-1.5">/</span> Mundo Aberto 3D
          </p>

          <h1 className="font-display font-extrabold leading-[0.88] text-[#F3EDE2] select-none">
            <span className="block text-[3.6rem] sm:text-[5.2rem] md:text-[6.2rem] tracking-tight ny-text-stroke">
              NOVA YORK
            </span>
            <span className="inline-block mt-2 px-3 py-1 bg-[#FACC15] text-[#0A0A0C] border-2 border-[#09090B] shadow-[5px_5px_0_#09090B] text-[1.75rem] sm:text-[2.4rem] md:text-[2.75rem] tracking-wide -rotate-[1deg]">
              VIDA DE BOB
            </span>
          </h1>

          {/* Stacked sharp street-sign menu buttons */}
          <div className="mt-9 flex flex-col items-stretch gap-3 w-full max-w-[272px]">
            <button
              type="button"
              onClick={onContinue}
              className="ny-btn-cab w-full inline-flex items-center justify-between px-5 py-3.5 min-h-[50px] font-display font-bold text-xl tracking-wide cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3EDE2]"
            >
              <span>Continuar</span>
              <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSlots('new_game')}
              className="ny-btn-ink w-full inline-flex items-center justify-between px-5 py-3 min-h-[48px] font-display font-bold text-lg tracking-wide cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <span>Novo Jogo</span>
              <FolderOpen className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenGraphics}
              className="ny-btn-ink w-full inline-flex items-center justify-between px-5 py-3 min-h-[48px] font-display font-bold text-lg tracking-wide cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <span>Opções</span>
              <SlidersHorizontal className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
            </button>

            <PWAInstallButton />
          </div>
        </div>

        {/* Stacked Vintage New York Newspapers (pure CSS aged newsprint, click to flip) */}
        <div className="hidden lg:flex items-center justify-center shrink-0 pr-2 xl:pr-6">
          <button
            type="button"
            onClick={cycleNewspaper}
            title="Clique para trocar de jornal"
            aria-label="Trocar jornal da cidade"
            className="relative w-[320px] xl:w-[360px] h-[395px] xl:h-[425px] cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] group"
          >
            {CITY_NEWSPAPERS.map((paper, idx) => {
              const offset = (idx - frontPaperIdx + CITY_NEWSPAPERS.length) % CITY_NEWSPAPERS.length;
              const isFront = offset === 0;
              const layerClass =
                offset === 0
                  ? 'z-30 rotate-[-2deg] translate-x-0 translate-y-0 group-hover:rotate-[-0.8deg] group-hover:-translate-y-1 shadow-[10px_14px_0_rgba(9,9,11,0.82)]'
                  : offset === 1
                    ? 'z-20 rotate-[5deg] translate-x-5 translate-y-3 shadow-[8px_10px_0_rgba(9,9,11,0.68)]'
                    : 'z-10 rotate-[-6.5deg] -translate-x-5 translate-y-5 shadow-[6px_8px_0_rgba(9,9,11,0.58)]';

              return (
                <article
                  key={paper.id}
                  aria-hidden={!isFront}
                  className={`absolute inset-0 font-serif ${paper.paperBg} text-[#2A2218] border border-[#4A3B28]/90 px-5 py-4 flex flex-col justify-between overflow-hidden transition-transform duration-200 ${layerClass}`}
                >
                  {/* Aged yellowed edge vignette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,246,214,0.2)_0%,rgba(110,76,34,0.34)_100%)]"
                  />
                  {/* Subtle center horizontal fold crease */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 top-[52%] h-[2px] bg-[#3E2E1C]/22 shadow-[0_1px_0_rgba(255,248,220,0.38)]"
                  />
                  {/* Subtle vintage vertical fold crease */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 left-[50%] w-[1px] bg-[#3E2E1C]/12"
                  />
                  {/* Faint aged foxing/coffee ring mark */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute ${paper.stainPos} w-20 h-20 rounded-full border-2 border-[#7A5226]/14 bg-[#7A5226]/6 blur-[1px]`}
                  />
                  {/* Fine vintage paper fiber lines */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-20 bg-[repeating-linear-gradient(0deg,transparent,transparent_3px,rgba(72,54,32,0.16)_4px)]"
                  />

                  <div className="relative z-10">
                    {/* Aged top hairline & edition info */}
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-[#4E3F2C] uppercase border-b border-[#3A2D1E]/75 pb-1">
                      <span>{paper.dateLabel}</span>
                      <span>{paper.price}</span>
                    </div>

                    {/* Broadsheet Masthead */}
                    <div className="py-2 border-b-[3px] border-double border-[#2F2418]/85 text-center">
                      <h2 className="text-[1.45rem] xl:text-[1.64rem] font-black tracking-tight leading-none text-[#231B12] opacity-95">
                        {paper.masthead}
                      </h2>
                    </div>

                    {/* Catchy Kicker, Headline & Subtitle only */}
                    <div className="mt-3">
                      <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#8C2D19]/90">
                        {paper.kicker}
                      </p>
                      <h3 className="mt-1 text-[1.52rem] xl:text-[1.68rem] font-black leading-[1.04] tracking-tight text-[#1E170F]">
                        {paper.headline}
                      </h3>
                      <p className="mt-1.5 text-[12px] italic font-medium leading-snug text-[#463827]">
                        {paper.subtitle}
                      </p>
                    </div>

                    {/* Faux-printed vintage newspaper columns (pretend body text + halftone box) */}
                    <div className="mt-3.5 pt-3 border-t border-[#3A2D1E]/65 grid grid-cols-5 gap-3">
                      <div className="col-span-3 pr-2.5 border-r border-[#3A2D1E]/35 flex flex-col gap-[6px]">
                        {LEFT_COL_LINES.map((widthClass, lineIdx) => (
                          <div
                            key={lineIdx}
                            className={`h-[4px] ${widthClass} bg-[#3A2E20]/50 ${lineIdx === 5 ? 'mt-1.5' : ''}`}
                          />
                        ))}
                      </div>
                      <div className="col-span-2 flex flex-col gap-2">
                        {/* Vintage halftone-lined photo placeholder block */}
                        <div className="w-full h-[54px] border border-[#3A2E20]/65 bg-[#4A3B28]/20 bg-[repeating-linear-gradient(-45deg,rgba(42,32,20,0.28),rgba(42,32,20,0.28)_2px,transparent_2px,transparent_5px)]" />
                        <div className="flex flex-col gap-[5px]">
                          {RIGHT_COL_LINES.map((widthClass, lineIdx) => (
                            <div
                              key={lineIdx}
                              className={`h-[4px] ${widthClass} bg-[#3A2E20]/45`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Aged bottom rule & counter */}
                  <div className="relative z-10 pt-2 border-t border-[#3A2D1E]/60 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-[#564530]">
                    <span>Nova York</span>
                    <span>
                      {idx + 1}/{CITY_NEWSPAPERS.length} · Virar →
                    </span>
                  </div>
                </article>
              );
            })}
          </button>
        </div>
      </div>

      {/* Crisp bottom controls strip framed by hairline rule */}
      <div className="relative z-10 w-full px-6 sm:px-14 lg:px-20 py-4 border-t border-white/15 bg-[#09090B]/78 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#E5DFD2]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">WASD</kbd>
            <span>Mover / Dirigir</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">F</kbd>
            <span>Interagir</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">X</kbd>
            <span>Pistola</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">Tab</kbd>
            <span>Mapa</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">F6</kbd>
            <span>Qualidade</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="ny-keycap">Esc</kbd>
            <span>Pausa</span>
          </span>
        </div>
      </div>
    </div>
  );
};
