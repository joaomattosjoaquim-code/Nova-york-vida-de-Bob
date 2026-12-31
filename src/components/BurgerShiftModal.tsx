import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, RotateCcw, UtensilsCrossed, X } from 'lucide-react';

interface BurgerShiftModalProps {
  onCompleteShift: (ordersServed: number) => void;
  onCancel: () => void;
}

type CounterFood = 'burger' | 'fries' | 'soda';

const FOOD_LABELS: Record<CounterFood, string> = {
  burger: 'Hambúrguer',
  fries: 'Batata Frita',
  soda: 'Refrigerante',
};

const SHIFT_ORDERS: {
  customer: string;
  needs: CounterFood[];
  quote: string;
}[] = [
  {
    customer: 'Mariana',
    needs: ['burger', 'soda'],
    quote: 'Oi! Quero 1 Hambúrguer e 1 Refrigerante bem gelado, por favor!',
  },
  {
    customer: 'Lucas',
    needs: ['burger', 'fries', 'soda'],
    quote: 'Manda o Combo Completo: Hambúrguer, Batata Frita e Refrigerante!',
  },
  {
    customer: 'Thiago',
    needs: ['fries', 'soda'],
    quote: 'Tô com pressa pro metrô — só uma Batata Frita e um Refrigerante!',
  },
  {
    customer: 'Carla',
    needs: ['burger', 'fries'],
    quote: 'Quero 1 Hambúrguer caprichado com Batata Frita crocante!',
  },
];

export const BurgerShiftModal: React.FC<BurgerShiftModalProps> = ({
  onCompleteShift,
  onCancel,
}) => {
  const [orderIdx, setOrderIdx] = useState(0);
  const [tray, setTray] = useState<CounterFood[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentOrder = SHIFT_ORDERS[orderIdx];

  const isMatch = useMemo(() => {
    if (!currentOrder) return false;
    if (tray.length !== currentOrder.needs.length) return false;
    const sortedTray = [...tray].sort();
    const sortedNeeds = [...currentOrder.needs].sort();
    return sortedTray.every((item, i) => item === sortedNeeds[i]);
  }, [tray, currentOrder]);

  const addItem = (item: CounterFood) => {
    if (tray.length >= 4) return;
    setFeedback(null);
    setTray((prev) => [...prev, item]);
  };

  const handleServe = () => {
    if (!isMatch) {
      setFeedback('Pedido errado! Confira os itens pedidos pelo cliente e tente de novo.');
      return;
    }
    if (orderIdx + 1 >= SHIFT_ORDERS.length) {
      onCompleteShift(SHIFT_ORDERS.length);
    } else {
      setOrderIdx((i) => i + 1);
      setTray([]);
      setFeedback('Cliente satisfeito! Próximo pedido na fila.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060607]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="burger-shift-title"
    >
      <div className="ny-panel w-full max-w-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#09090B] bg-[#B91C1C]">
          <div className="flex items-center gap-2.5">
            <UtensilsCrossed className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
            <div>
              <h2
                id="burger-shift-title"
                className="font-display text-xl font-extrabold text-white leading-none"
              >
                Mc&apos;Junior&apos;s · Balcão
              </h2>
              <p className="text-xs text-[#FEF08A] mt-0.5 font-mono-nums">
                Cliente {orderIdx + 1}/{SHIFT_ORDERS.length} · Pagamento: $220 + 20 Karma
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Sair do turno"
            className="p-1.5 bg-[#09090B] text-white hover:text-[#FACC15] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Customer Order Ticket */}
          <div className="p-4 bg-[#0A0A0C] border-2 border-[#09090B] space-y-2">
            <div className="font-display text-sm font-bold text-[#FACC15]">
              Comanda · {currentOrder.customer}
            </div>
            <p className="text-sm text-[#F3EDE2]">“{currentOrder.quote}”</p>
            <p className="text-xs text-[#B8B2A6] pt-1 border-t border-white/10">
              Itens: <strong className="text-[#F3EDE2]">{currentOrder.needs.map((n) => FOOD_LABELS[n]).join(' · ')}</strong>
            </p>
          </div>

          {/* Kitchen Buttons */}
          <div>
            <div className="text-xs text-[#A1A1AA] mb-2">
              Monte a bandeja do pedido:
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(['burger', 'fries', 'soda'] as CounterFood[]).map((food) => (
                <button
                  key={food}
                  type="button"
                  onClick={() => addItem(food)}
                  className="ny-btn-ink py-3 px-3 font-display font-bold text-base cursor-pointer"
                >
                  + {FOOD_LABELS[food]}
                </button>
              ))}
            </div>
          </div>

          {/* Current Tray */}
          <div className="p-3.5 bg-[#0A0A0C] border-2 border-[#09090B] flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-h-[24px] text-xs">
              <span className="text-[#A1A1AA]">Bandeja:</span>
              {tray.length === 0 ? (
                <span className="text-[#52525B]">Vazia</span>
              ) : (
                <span className="text-[#FACC15] font-semibold">
                  {tray.map((item) => FOOD_LABELS[item]).join(' · ')}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTray([])}
              className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F3EDE2] cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          </div>

          {feedback && (
            <div className="text-xs text-[#FACC15] flex items-center gap-1.5 font-medium">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="ny-btn-ink px-4 py-2.5 text-xs font-medium cursor-pointer"
            >
              Encerrar Turno
            </button>
            <button
              type="button"
              onClick={handleServe}
              className="ny-btn-cab inline-flex items-center gap-2 px-5 py-2.5 font-display font-bold text-base cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Entregar Pedido</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
