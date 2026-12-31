import React, { useEffect, useRef, useState } from 'react';
import { Banknote, Scale, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { getConnectedGamepad } from '../game/gamepad';
import { CityMenuTab, DialogueSession, JobType } from '../game/types';

interface DialogueModalProps {
  session: DialogueSession;
  onNextLine: () => void;
  onContinueChat?: () => void;
  onAcceptMission: (
    jobType: JobType,
    missionId: string,
    opts?: {
      missionIcon?: 'flower';
      fixedPickup?: { x: number; z: number; label: string };
      fixedTarget?: { x: number; z: number; label: string };
      customTitle?: string;
      customReward?: number;
    },
  ) => void;
  onOpenShop: (tab: CityMenuTab) => void;
  onBankRob: () => void;
  onPayPrisonBail: () => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  session,
  onNextLine,
  onContinueChat,
  onAcceptMission,
  onOpenShop,
  onBankRob,
  onPayPrisonBail,
  onClose,
}) => {
  const isLastLine = session.lineIndex >= session.lines.length - 1;
  const hasExtraLines = (session.extraLines?.length ?? 0) > 0;
  const currentText = session.lines[session.lineIndex] ?? '';
  const [padConnected, setPadConnected] = useState(false);

  const actionRef = useRef({ onAdvance: () => {}, onClose });
  actionRef.current = {
    onClose,
    onAdvance: () => {
      if (!isLastLine) {
        onNextLine();
        return;
      }
      if (session.missionOffer) {
        onAcceptMission(session.missionOffer.jobType, session.missionOffer.id, {
          missionIcon: session.missionOffer.missionIcon,
          fixedPickup: session.missionOffer.fixedPickup,
          fixedTarget: session.missionOffer.fixedTarget,
          customTitle: session.missionOffer.title,
          customReward: session.missionOffer.reward,
        });
        return;
      }
      if (hasExtraLines && onContinueChat) {
        onContinueChat();
        return;
      }
      if (session.shopAction) {
        onOpenShop(session.shopAction.tab);
        return;
      }
      if (session.prisonBailAction) {
        onPayPrisonBail();
        return;
      }
      if (session.bankRobAction) {
        onBankRob();
        return;
      }
      onClose();
    },
  };

  useEffect(() => {
    let rafId = 0;
    let prevCross = true; // wait for release if X was held when opening
    let prevCircle = true;
    let prevSquare = true;
    const poll = () => {
      const pad = getConnectedGamepad();
      setPadConnected(Boolean(pad));
      if (pad) {
        const cross = Boolean(pad.buttons[0]?.pressed || (pad.buttons[0]?.value ?? 0) > 0.5);
        const circle = Boolean(pad.buttons[1]?.pressed || (pad.buttons[1]?.value ?? 0) > 0.5);
        const square = Boolean(pad.buttons[2]?.pressed || (pad.buttons[2]?.value ?? 0) > 0.5);
        if ((cross && !prevCross) || (square && !prevSquare)) {
          actionRef.current.onAdvance();
        } else if (circle && !prevCircle) {
          actionRef.current.onClose();
        }
        prevCross = cross;
        prevCircle = circle;
        prevSquare = square;
      } else {
        prevCross = false;
        prevCircle = false;
        prevSquare = false;
      }
      rafId = window.requestAnimationFrame(poll);
    };
    rafId = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialogue-speaker"
    >
      <div className="ny-panel w-full max-w-2xl overflow-hidden">
        <div className="ny-checker-bar !h-[4px]" aria-hidden="true" />
        <div className="px-5 py-3 bg-[#191B1F] border-b-2 border-[#09090B] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3
              id="dialogue-speaker"
              className="font-display text-xl font-extrabold text-[#FACC15] leading-none truncate"
            >
              {session.speakerName}
            </h3>
            <p className="text-xs text-[#B8B2A6] mt-0.5 truncate">{session.speakerRole}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar diálogo"
            className="ny-btn-ink p-1.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <p className="text-sm sm:text-base text-[#F3EDE2] leading-relaxed">
            “{currentText}”
          </p>

          {isLastLine && session.missionOffer && (
            <div className="p-3.5 bg-[#0F1B14] border-2 border-[#00933C] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#4ADE80] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Missão: {session.missionOffer.title}</span>
                </div>
                <p className="text-xs text-[#D6D0C4] mt-0.5">
                  {session.missionOffer.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onAcceptMission(
                    session.missionOffer!.jobType,
                    session.missionOffer!.id,
                    {
                      missionIcon: session.missionOffer!.missionIcon,
                      fixedPickup: session.missionOffer!.fixedPickup,
                      fixedTarget: session.missionOffer!.fixedTarget,
                      customTitle: session.missionOffer!.title,
                      customReward: session.missionOffer!.reward,
                    },
                  )
                }
                className="px-4 py-2 bg-[#00933C] hover:bg-[#16A34A] border-2 border-[#09090B] text-white font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Aceitar (+${session.missionOffer.reward}){padConnected ? ' [✕]' : ''}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {isLastLine && session.bankRobAction && (
              <button
                type="button"
                onClick={onBankRob}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E11D2E] hover:bg-[#F43F5E] border-2 border-[#09090B] text-white font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                <Banknote className="w-4 h-4" aria-hidden="true" />
                <span>{session.bankRobAction.label}</span>
              </button>
            )}

            {isLastLine && session.prisonBailAction && (
              <button
                type="button"
                onClick={onPayPrisonBail}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00933C] hover:bg-[#16A34A] border-2 border-[#09090B] text-white font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-4 h-4" aria-hidden="true" />
                <span>{session.prisonBailAction.label}</span>
              </button>
            )}

            {isLastLine && session.shopAction && (
              <button
                type="button"
                onClick={() => onOpenShop(session.shopAction!.tab)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#3B82F6] border-2 border-[#09090B] text-white font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>{session.shopAction.label}</span>
              </button>
            )}

            {!isLastLine ? (
              <button
                type="button"
                onClick={onNextLine}
                className="ny-btn-cab px-5 py-2 font-display font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Continuar Fala{padConnected ? ' [✕]' : ''}
              </button>
            ) : (
              <>
                {hasExtraLines && onContinueChat && (
                  <button
                    type="button"
                    onClick={onContinueChat}
                    className="ny-btn-cab px-4 py-2 font-display font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Continuar Conversa{padConnected && !session.missionOffer ? ' [✕]' : ''}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="ny-btn-ink px-4 py-2 font-medium text-xs cursor-pointer whitespace-nowrap"
                >
                  Encerrar{padConnected ? ' [○]' : ''}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
