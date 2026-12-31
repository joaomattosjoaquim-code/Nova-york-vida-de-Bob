import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="ny-btn-ink w-full inline-flex items-center justify-between px-5 py-3 min-h-[46px] font-display font-bold text-base tracking-wide text-[#FACC15] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <span>Instalar App</span>
        <Download className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="ny-btn-ink w-full inline-flex items-center justify-between px-5 py-3 min-h-[46px] font-display font-bold text-base tracking-wide text-[#FACC15] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <span>Instalar App</span>
          <Download className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="ny-panel w-full max-w-sm overflow-hidden text-left">
              <div className="ny-checker-bar" aria-hidden="true" />
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-lg font-bold text-[#F3EDE2]">
                    Instalar no iPhone / iPad
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Fechar"
                    className="p-1 text-[#A1A1AA] hover:text-[#F3EDE2] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-[#D6D0C4] leading-relaxed">
                  1. Toque em <strong className="text-[#FACC15]">Compartilhar</strong> na barra do Safari.
                  <br />
                  2. Escolha <strong className="text-[#FACC15]">Adicionar à Tela de Início</strong>.
                </p>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
