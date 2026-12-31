import React, { useState } from 'react';
import {
  Car,
  Check,
  Clock,
  Play,
  RotateCcw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  NEW_GAME_START_MONEY,
  SaveSlotId,
  SaveSlotSummary,
} from '../game/saveSlots';

interface SaveSlotsModalProps {
  slots: SaveSlotSummary[];
  mode: 'select' | 'new_game';
  onContinueSlot: (slotId: SaveSlotId) => void;
  onStartNewGame: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onClose: () => void;
}

function formatSavedTime(timestamp: number): string {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const mins = Math.floor(total / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${String(mins % 60).padStart(2, '0')}m`;
  return `${mins}min`;
}

function getAlignmentColor(alignment: SaveSlotSummary['alignment']): string {
  switch (alignment) {
    case 'Herói de NYC':
      return 'text-[#4ADE80]';
    case 'Cidadão':
      return 'text-[#60A5FA]';
    case 'Suspeito':
      return 'text-[#FACC15]';
    case 'Vilão':
      return 'text-[#FF5B6B]';
  }
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  slots,
  mode,
  onContinueSlot,
  onStartNewGame,
  onDeleteSlot,
  onClose,
}) => {
  const [confirmOverwriteId, setConfirmOverwriteId] = useState<SaveSlotId | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<SaveSlotId | null>(null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060607]/86 p-4 sm:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Slots de Salvamento"
    >
      <div className="ny-panel w-full max-w-4xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="ny-checker-bar shrink-0" aria-hidden="true" />
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b-2 border-[#09090B] bg-[#191B1F]">
          <div>
            <p className="text-xs font-semibold text-[#FACC15] mb-0.5">
              {mode === 'new_game' ? 'Novo Jogo' : 'Carregar ou Novo Jogo'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F3EDE2] leading-tight">
              Slots de Salvamento
            </h2>
            <p className="text-xs sm:text-sm text-[#B8B2A6] mt-0.5">
              Todo novo jogo começa com{' '}
              <span className="text-[#4ADE80] font-mono-nums font-bold">${NEW_GAME_START_MONEY}</span>.
              Slots já salvos mantêm seu dinheiro e progresso.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar slots"
            className="ny-btn-ink p-2 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Save Slots Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 overflow-y-auto">
          {slots.map((slot) => {
            const isOverwriting = confirmOverwriteId === slot.slotId;
            const isDeleting = confirmDeleteId === slot.slotId;

            return (
              <div
                key={slot.slotId}
                className={`flex flex-col justify-between border-2 p-5 min-h-[268px] ${
                  slot.empty
                    ? 'bg-[#0F1013] border-dashed border-[#3F3F46]'
                    : slot.isActive
                      ? 'bg-[#191B1F] border-[#FACC15] shadow-[4px_4px_0_#050506]'
                      : 'bg-[#17191D] border-[#09090B] shadow-[4px_4px_0_#050506]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 mb-3 border-b border-white/10">
                    <span className="font-display text-xl font-extrabold text-[#F3EDE2]">
                      Slot {slot.slotId}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        slot.empty ? 'text-[#71717A]' : getAlignmentColor(slot.alignment)
                      }`}
                    >
                      {slot.empty ? 'Vazio' : slot.alignment}
                    </span>
                  </div>

                  {slot.empty ? (
                    <div className="py-6 space-y-2">
                      <p className="font-display text-lg font-bold text-[#F3EDE2]">
                        Pronto para começar
                      </p>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">
                        Inicia no Capítulo 1 com{' '}
                        <span className="text-[#4ADE80] font-mono-nums font-bold">
                          ${NEW_GAME_START_MONEY}
                        </span>{' '}
                        no bolso, casa inicial e carro na garagem.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-[#A1A1AA]">Dinheiro</span>
                        <span className="font-display text-2xl font-extrabold text-[#4ADE80] tabular-nums">
                          ${slot.money.toLocaleString('pt-BR')}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-[#FACC15] font-semibold">
                          {slot.storyCompleted ? (
                            <>
                              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>História Concluída</span>
                            </>
                          ) : (
                            <span>
                              Cap. {slot.chapterNumber} · Missão {slot.chapterMissionNumber}/8 ({slot.storyChapterIndex + 1}/40)
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#F3EDE2] truncate">
                          {slot.missionTitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B8B2A6]">
                        <span className="inline-flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                          {slot.garageCount} {slot.garageCount === 1 ? 'carro' : 'carros'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-nums">
                          <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
                          {formatDuration(slot.elapsedSec)}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#71717A] font-mono-nums">
                        Salvo em {formatSavedTime(slot.updatedAt)}
                        {slot.completedMissionsCount > 0
                          ? ` · ${slot.completedMissionsCount} extras`
                          : ''}
                      </p>
                    </div>
                  )}
                </div>

                {/* Slot Actions */}
                <div className="mt-5 space-y-2">
                  {slot.empty ? (
                    <button
                      type="button"
                      onClick={() => onStartNewGame(slot.slotId)}
                      className="ny-btn-cab w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 font-display font-bold text-base cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Novo Jogo (${NEW_GAME_START_MONEY})</span>
                    </button>
                  ) : isOverwriting ? (
                    <div className="bg-[#231B0B] border-2 border-[#FACC15] p-2.5 space-y-2">
                      <p className="text-xs text-[#FEF08A] text-center font-medium">
                        Recomeçar Slot {slot.slotId} com ${NEW_GAME_START_MONEY}?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmOverwriteId(null);
                            onStartNewGame(slot.slotId);
                          }}
                          className="ny-btn-cab flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Confirmar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmOverwriteId(null)}
                          className="ny-btn-ink flex-1 py-1.5 px-2 text-xs font-medium cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : isDeleting ? (
                    <div className="bg-[#231013] border-2 border-[#E11D2E] p-2.5 space-y-2">
                      <p className="text-xs text-[#FECACA] text-center font-medium">
                        Apagar todo o progresso do Slot {slot.slotId}?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDeleteSlot(slot.slotId);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-[#E11D2E] hover:bg-[#F43F5E] border-2 border-[#09090B] text-white font-bold text-xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Apagar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="ny-btn-ink flex-1 py-1.5 px-2 text-xs font-medium cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onContinueSlot(slot.slotId)}
                        className="ny-btn-cab w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 font-display font-bold text-base cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Continuar (${slot.money.toLocaleString('pt-BR')})</span>
                      </button>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setConfirmOverwriteId(slot.slotId);
                          }}
                          className="ny-btn-ink flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                          <span>Novo (${NEW_GAME_START_MONEY})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmOverwriteId(null);
                            setConfirmDeleteId(slot.slotId);
                          }}
                          aria-label={`Apagar Slot ${slot.slotId}`}
                          className="ny-btn-ink inline-flex items-center justify-center py-2 px-2.5 text-[#A1A1AA] hover:text-[#FF5B6B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
