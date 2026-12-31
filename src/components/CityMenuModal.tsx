import React, { useState } from 'react';
import {
  Briefcase,
  Car,
  Check,
  Crosshair,
  HeartHandshake,
  Home,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  BURGER_MENU,
  GUN_SHOP_CATALOG,
  HAIR_COLOR_CATALOG,
  HAIRCUT_CATALOG,
  HOUSE_CATALOG,
  JOBS_CATALOG,
  OUTFIT_CATALOG,
  SHOP_GEAR_CATALOG,
  VEHICLE_CATALOG,
} from '../game/catalog';
import {
  ActiveJob,
  BurgerMenuItem,
  CityMenuTab,
  GarageCar,
  GunShopItem,
  HaircutItem,
  HouseId,
  JobType,
  KarmaAlignment,
  OutfitItem,
  PlayerHairStyle,
  ShopGearItem,
  VehicleCatalogItem,
} from '../game/types';

export interface WorkshopVehicleInfo {
  name: string;
  hpPct: number;
  repairCost: number;
  paintCost: number;
  colorHex: number;
  isDamaged: boolean;
}

const PAINT_SWATCHES: { name: string; hex: number }[] = [
  { name: 'Amarelo Táxi', hex: 0xfacc15 },
  { name: 'Vermelho Fogo', hex: 0xdc2626 },
  { name: 'Azul Meia-Noite', hex: 0x1d4ed8 },
  { name: 'Preto Ônix', hex: 0x18181b },
  { name: 'Branco Pérola', hex: 0xf8fafc },
  { name: 'Verde Esmeralda', hex: 0x059669 },
  { name: 'Laranja Sunset', hex: 0xf97316 },
  { name: 'Roxo Neon', hex: 0x7c3aed },
];

interface CityMenuModalProps {
  initialTab: CityMenuTab;
  money: number;
  hp: number;
  maxHp: number;
  armor: number;
  hasPistol: boolean;
  hasSprintBoots: boolean;
  hasPoliceScanner: boolean;
  karma: number;
  alignment: KarmaAlignment;
  garage: GarageCar[];
  workshopCar?: WorkshopVehicleInfo | null;
  ownedOutfits: string[];
  activeOutfitId: string;
  activeHairStyle: PlayerHairStyle;
  activeHairColor: number;
  ownedHouses: HouseId[];
  activeHomeId: HouseId;
  activeJob: ActiveJob | null;
  onStartJob: (type: JobType) => void;
  onCancelJob: () => void;
  onDonateKarma: () => void;
  onSummonCar: (car: GarageCar) => void;
  onRepairCar?: () => void;
  onRepaintActiveCar?: (colorHex: number) => void;
  onRepaintGarageCar?: (carId: string, colorHex: number) => void;
  onBuyCar: (item: VehicleCatalogItem) => void;
  onBuyOrEquipOutfit: (item: OutfitItem) => void;
  onBuyOrEquipHaircut: (item: HaircutItem) => void;
  onSetHairColor: (hex: number, label: string) => void;
  onBuyBurgerItem: (item: BurgerMenuItem) => void;
  onBuyGearItem: (item: ShopGearItem) => void;
  onBuyHouse: (houseId: HouseId) => void;
  onSetActiveHome: (houseId: HouseId) => void;
  onGoHome: (houseId: HouseId) => void;
  onBuyGunItem: (item: GunShopItem) => void;
  onClose: () => void;
}



export const CityMenuModal: React.FC<CityMenuModalProps> = ({
  initialTab,
  money,
  hp,
  maxHp,
  armor,
  hasPistol,
  hasSprintBoots,
  hasPoliceScanner,
  karma,
  alignment,
  garage,
  workshopCar,
  ownedOutfits,
  activeOutfitId,
  activeHairStyle,
  activeHairColor,
  ownedHouses,
  activeHomeId,
  activeJob,
  onStartJob,
  onCancelJob,
  onDonateKarma,
  onSummonCar,
  onRepairCar,
  onRepaintActiveCar,
  onRepaintGarageCar,
  onBuyCar,
  onBuyOrEquipOutfit,
  onBuyOrEquipHaircut,
  onSetHairColor,
  onBuyBurgerItem,
  onBuyGearItem,
  onBuyHouse,
  onSetActiveHome,
  onGoHome,
  onBuyGunItem,
  onClose,
}) => {
  const [tab, setTab] = useState<CityMenuTab>(initialTab);
  const [styleSubTab, setStyleSubTab] = useState<'outfits' | 'hair'>('outfits');

  const adjustPrice = (base: number) => {
    if (karma <= -25) return Math.round(base * 1.25);
    if (karma >= 50) return Math.round(base * 0.85);
    return base;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060607]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-menu-title"
    >
      <div className="ny-panel w-full max-w-4xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="ny-checker-bar shrink-0" aria-hidden="true" />
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#09090B] bg-[#191B1F]">
          <div>
            <h2
              id="city-menu-title"
              className="font-display text-2xl font-extrabold text-[#F3EDE2] leading-tight"
            >
              Cidade de Nova York
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5 flex flex-wrap items-center gap-2.5">
              <span>
                Dinheiro:{' '}
                <strong className="font-mono-nums text-[#4ADE80]">
                  ${money.toLocaleString('pt-BR')}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Reputação:{' '}
                <strong
                  className={
                    alignment === 'Vilão'
                      ? 'text-[#FF5B6B]'
                      : alignment === 'Herói de NYC'
                        ? 'text-[#60A5FA]'
                        : 'text-[#4ADE80]'
                  }
                >
                  {alignment} ({karma > 0 ? `+${karma}` : karma})
                </strong>
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="ny-btn-ink p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 py-3 border-b-2 border-[#09090B] bg-[#0F1013]">
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'jobs'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Empregos</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('houses')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'houses'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Casas · Sua Casa</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('gun_shop')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'gun_shop'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span>Loja de Armas</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('burger')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'burger'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Hamburgueria</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('clothes')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'clothes'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Shirt className="w-4 h-4" />
            <span>Roupas &amp; Cabelo</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('market')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'market'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Mercado 24H</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('sports_shop')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'sports_shop'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Esportes &amp; Tech</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('garage')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'garage'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Garagem ({garage.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('dealer')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'dealer'
                ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B] font-semibold'
                : 'text-[#D6D0C4] hover:bg-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Carros ({VEHICLE_CATALOG.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {tab === 'jobs' && (
            <>
              <div className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#F3EDE2]">
                    {karma <= -25
                      ? 'Você está marcado como Vilão em Nova York!'
                      : 'Reputação e Ação Comunitária'}
                  </div>
                  <div className="text-xs text-[#A1A1AA] mt-0.5">
                    Trabalhe como Policial, Bombeiro, Atendente do Mc&apos;Junior&apos;s ou Motorista
                    para ganhar dinheiro e recuperar sua reputação.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={money < 100}
                  onClick={onDonateKarma}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] text-xs font-semibold whitespace-nowrap ${
                    money >= 100
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <HeartHandshake className="w-4 h-4" />
                  <span>Doar $100 (+18 Karma)</span>
                </button>
              </div>

              {activeJob && (
                <div className="p-4 rounded-[2px] bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#4ADE80]">
                      Emprego atual: {activeJob.title}
                    </div>
                    <div className="text-xs text-[#D6D0C4] mt-0.5">
                      Destino: {activeJob.targetLabel} · Restam{' '}
                      {Math.ceil(activeJob.timeLeft)}s
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelJob}
                    className="px-4 py-2 rounded-[2px] bg-slate-900 hover:bg-slate-800 border border-[#2D2F36] text-xs font-medium text-red-300 cursor-pointer whitespace-nowrap"
                  >
                    Cancelar Trabalho
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {JOBS_CATALOG.map((j) => {
                  const lockedCop = j.type === 'police_duty' && karma <= -25;
                  return (
                    <div
                      key={j.type}
                      className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs font-mono-nums text-[#4ADE80] mb-1">
                          {j.payLabel}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#F3EDE2] mb-2">
                          {j.title}
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed mb-4">
                          {j.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={lockedCop}
                        onClick={() => {
                          onStartJob(j.type);
                          onClose();
                        }}
                        className={`w-full py-2.5 px-4 rounded-[2px] font-semibold text-xs transition-colors whitespace-nowrap ${
                          lockedCop
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'ny-btn-cab cursor-pointer'
                        }`}
                      >
                        {lockedCop ? 'Bloqueado (Vilão)' : 'Aceitar Trabalho'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'houses' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#F3EDE2]">
                    Imobiliária de Nova York · Sua Casa Atual
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Você possui sempre 1 residência ativa (<strong className="text-[#4ADE80]">Sua Casa</strong>).
                    Ao comprar outra casa, a nova passa a ser <strong className="text-[#4ADE80]">Sua Casa</strong> e a antiga volta para{' '}
                    <strong className="text-[#FACC15]">Casa à Venda</strong>!
                  </p>
                </div>
                <span className="text-xs font-mono-nums text-[#4ADE80] bg-slate-900 border border-[#09090B] rounded-[2px] px-3 py-2">
                  Sua Casa:{' '}
                  <strong>
                    {HOUSE_CATALOG.find((h) => h.id === activeHomeId)?.name ?? 'Casinha do Bob'}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {HOUSE_CATALOG.map((house) => {
                  const isActive = activeHomeId === house.id;
                  const price = house.price === 0 ? 0 : adjustPrice(house.price);
                  const canAfford = isActive || money >= price;

                  return (
                    <div
                      key={house.id}
                      className={`p-4 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-3 ${
                        isActive ? 'border-emerald-400/75' : 'border-[#09090B]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/25 inline-block shrink-0"
                              style={{
                                backgroundColor: `#${house.wallColor
                                  .toString(16)
                                  .padStart(6, '0')}`,
                              }}
                            />
                            <h4 className="font-display text-base font-semibold text-[#F3EDE2]">
                              {house.name}
                            </h4>
                          </div>
                          <span
                            className={`font-mono-nums text-xs font-bold ${
                              isActive ? 'text-[#4ADE80]' : 'text-[#FACC15]'
                            }`}
                          >
                            {isActive
                              ? 'Sua Casa'
                              : `Casa à Venda · $ ${price.toLocaleString('pt-BR')}`}
                          </span>
                        </div>

                        <div className="text-[11px] text-sky-300/90 mb-1.5">
                          {house.district}
                        </div>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">
                          {house.description}
                        </p>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => {
                            onGoHome(house.id);
                            onClose();
                          }}
                          className="w-full py-2.5 px-3 rounded-[2px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                        >
                          Entrar na Sua Casa
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            if (ownedHouses.includes(house.id) && house.price === 0) {
                              onSetActiveHome(house.id);
                            } else {
                              onBuyHouse(house.id);
                            }
                          }}
                          className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'ny-btn-cab cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {price === 0
                            ? 'Mudar para Sua Casa ($0)'
                            : canAfford
                              ? `Comprar Como Sua Casa ($ ${price.toLocaleString('pt-BR')})`
                              : 'Dinheiro Insuficiente'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'gun_shop' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[2px] bg-[#1A1016] border border-red-500/35 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#F3EDE2]">
                    Loja de Armas de NYC · Venda Regulada
                  </h3>
                  <p className="text-xs text-[#D6D0C4] mt-0.5">
                    Pela lei da cidade, vendemos no máximo 1 Pistola 9mm e 1 Colete à Prova de
                    Balas. Aperte <strong className="text-[#FACC15]">X</strong> para sacar ou
                    guardar a pistola e clique para atirar.
                  </p>
                </div>
                <div className="text-xs font-mono-nums text-[#D6D0C4] bg-slate-900 border border-[#09090B] rounded-[2px] px-3 py-2">
                  Pistola:{' '}
                  <strong className={hasPistol ? 'text-[#4ADE80]' : 'text-[#A1A1AA]'}>
                    {hasPistol ? 'Sim' : 'Não'}
                  </strong>{' '}
                  · Colete: <strong className="text-sky-400">{armor}/100</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GUN_SHOP_CATALOG.map((item) => {
                  const price = adjustPrice(item.price);
                  const alreadyOwned =
                    (item.id === 'pistol_9mm' && hasPistol) ||
                    (item.id === 'bulletproof_vest' && armor >= 100);
                  const canAfford = !alreadyOwned && money >= price;

                  return (
                    <div
                      key={item.id}
                      className={`p-5 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-4 ${
                        alreadyOwned ? 'border-emerald-500/50' : 'border-[#09090B]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h4 className="font-display text-base font-semibold text-[#F3EDE2]">
                            {item.name}
                          </h4>
                          <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                            {alreadyOwned ? 'Adquirido' : `$ ${price}`}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford || alreadyOwned}
                        onClick={() => onBuyGunItem(item)}
                        className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                          alreadyOwned
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-[#4ADE80] cursor-default'
                            : canAfford
                              ? 'ny-btn-cab cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {alreadyOwned ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>
                              {item.id === 'pistol_9mm'
                                ? 'Já Adquirida (Use [X])'
                                : 'Colete 100% Equipado'}
                            </span>
                          </>
                        ) : canAfford ? (
                          <span>Comprar ($ {price})</span>
                        ) : (
                          <span>Sem Dinheiro</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'burger' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[2px] bg-[#2A0E12]/60 border border-red-500/40 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#F3EDE2]">
                    Mc&apos;Junior&apos;s Burgers · Balcão de Atendimento
                  </h3>
                  <p className="text-xs text-[#D6D0C4] mt-0.5">
                    Compre lanches para recuperar a saúde do Bob ou trabalhe montando
                    pedidos no balcão!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartJob('burger_shift');
                  }}
                  className="px-4 py-2.5 rounded-[2px] ny-btn-cab font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  Trabalhar no Balcão ($220)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {BURGER_MENU.map((item) => {
                  const price = adjustPrice(item.price);
                  const canAfford = money >= price;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <h4 className="font-display text-sm font-semibold text-[#F3EDE2]">
                            {item.name}
                          </h4>
                          <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                            $ {price}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyBurgerItem(item)}
                        className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                          canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? `Comer (+${item.heal} HP)` : 'Sem Dinheiro'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'clothes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[#27272A]">
                <button
                  type="button"
                  onClick={() => setStyleSubTab('outfits')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-[2px] text-xs font-semibold cursor-pointer transition-colors ${
                    styleSubTab === 'outfits'
                      ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B]'
                      : 'bg-[#17191D] text-[#D6D0C4] border border-[#27272A] hover:bg-slate-800'
                  }`}
                >
                  <Shirt className="w-3.5 h-3.5" />
                  <span>Roupas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStyleSubTab('hair')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-[2px] text-xs font-semibold cursor-pointer transition-colors ${
                    styleSubTab === 'hair'
                      ? 'bg-[#FACC15] text-[#09090B] border-2 border-[#09090B]'
                      : 'bg-[#17191D] text-[#D6D0C4] border border-[#27272A] hover:bg-slate-800'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Barbearia &amp; Cortes de Cabelo</span>
                </button>
              </div>

              {styleSubTab === 'outfits' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {OUTFIT_CATALOG.map((item) => {
                    const owned = ownedOutfits.includes(item.id);
                    const equipped = activeOutfitId === item.id;
                    const price = adjustPrice(item.price);
                    const canAfford = owned || money >= price;

                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-3 ${
                          equipped ? 'border-pink-400/70' : 'border-[#09090B]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-4 h-4 rounded-sm border border-white/20 inline-block"
                                style={{
                                  backgroundColor: `#${item.jacketColor
                                    .toString(16)
                                    .padStart(6, '0')}`,
                                }}
                              />
                              <span
                                className="w-4 h-4 rounded-sm border border-white/20 inline-block"
                                style={{
                                  backgroundColor: `#${item.shirtColor
                                    .toString(16)
                                    .padStart(6, '0')}`,
                                }}
                              />
                            </div>
                            <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                              {owned ? 'Adquirido' : `$ ${price}`}
                            </span>
                          </div>

                          <h3 className="font-display text-base font-semibold text-[#F3EDE2] mb-1">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#A1A1AA] leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!canAfford || equipped}
                          onClick={() => onBuyOrEquipOutfit(item)}
                          className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                            equipped
                              ? 'bg-pink-500/20 border border-pink-400/60 text-pink-200 cursor-default'
                              : canAfford
                                ? 'ny-btn-cab cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Vestido Agora'
                            : owned
                              ? 'Vestir Roupa'
                              : `Comprar ($${price})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#F3EDE2]">
                        Cor do Cabelo (Grátis)
                      </h3>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        Escolha uma cor e qualquer um dos 9 cortes 3D para o Bob.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {HAIR_COLOR_CATALOG.map((col) => {
                        const selected = activeHairColor === col.hex;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            title={col.name}
                            onClick={() => onSetHairColor(col.hex, col.name)}
                            className={`w-7 h-7 rounded-sm border-2 transition-transform cursor-pointer ${
                              selected
                                ? 'border-[#FACC15] scale-110'
                                : 'border-[#09090B] hover:scale-110'
                            }`}
                            style={{
                              backgroundColor: `#${col.hex.toString(16).padStart(6, '0')}`,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {HAIRCUT_CATALOG.map((item) => {
                      const equipped = activeHairStyle === item.id;
                      const price = item.price > 0 ? adjustPrice(item.price) : 0;
                      const canAfford = equipped || money >= price;
                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-3 ${
                            equipped ? 'border-amber-400/80' : 'border-[#09090B]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span
                                className="w-4 h-4 rounded-full border border-white/25 inline-block"
                                style={{
                                  backgroundColor: `#${activeHairColor
                                    .toString(16)
                                    .padStart(6, '0')}`,
                                }}
                              />
                              <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                                {price === 0 ? 'Grátis' : `$ ${price}`}
                              </span>
                            </div>
                            <h3 className="font-display text-base font-semibold text-[#F3EDE2] mb-1">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#A1A1AA] leading-relaxed">
                              {item.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford || equipped}
                            onClick={() => onBuyOrEquipHaircut(item)}
                            className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                              equipped
                                ? 'bg-amber-500/20 border border-amber-400/60 text-amber-200 cursor-default'
                                : canAfford
                                  ? 'ny-btn-cab cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {equipped
                              ? 'Corte Atual'
                              : price === 0
                                ? 'Usar Grátis'
                                : `Cortar ($${price})`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {(tab === 'market' || tab === 'sports_shop') && (
            <div className="space-y-4">
              <div className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#F3EDE2]">
                    {tab === 'market'
                      ? 'Mercado 24H NYC · Saúde & Proteção Rápida'
                      : 'Loja Esportes & Tech · Equipamentos Avançados'}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    {tab === 'market'
                      ? 'Compre energéticos, kits médicos e colete urbano para resistir às ruas de Nova York.'
                      : 'Equipe Bob com colete tático, Tênis Turbo (+25% corrida) e Scanner Anti-NYPD para despistar viaturas!'}
                  </p>
                </div>
                <div className="text-xs font-mono-nums text-[#D6D0C4] bg-slate-900 border border-[#09090B] rounded-[2px] px-3 py-2">
                  Saúde: <strong className="text-[#4ADE80]">{hp}/{maxHp}</strong> ·
                  Colete: <strong className="text-sky-400">{armor}/100</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {SHOP_GEAR_CATALOG.filter((item) => item.store === tab).map((item) => {
                  const price = adjustPrice(item.price);
                  const alreadyOwned =
                    (item.effect === 'sprint_boots' && hasSprintBoots) ||
                    (item.effect === 'police_scanner' && hasPoliceScanner);
                  const canAfford = !alreadyOwned && money >= price;

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-[2px] bg-[#17191D] border flex flex-col justify-between gap-3 ${
                        alreadyOwned ? 'border-sky-500/50' : 'border-[#09090B]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <h4 className="font-display text-sm font-semibold text-[#F3EDE2]">
                            {item.name}
                          </h4>
                          <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                            {alreadyOwned ? 'Equipado' : `$ ${price}`}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford || alreadyOwned}
                        onClick={() => onBuyGearItem(item)}
                        className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                          alreadyOwned
                            ? 'bg-sky-500/20 border border-sky-400/50 text-sky-200 cursor-default'
                            : canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {alreadyOwned
                          ? 'Já Equipado'
                          : canAfford
                            ? `Comprar ($${price})`
                            : 'Sem Dinheiro'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'garage' && (
            <>
              <p className="text-xs text-[#A1A1AA]">
                Dica: Roube qualquer carro na rua, dirija até o marcador azul da
                Super Cars Zone e aperte <strong>G</strong> para salvar o carro aqui para sempre.
              </p>

              {workshopCar && (
                <div className="p-4 rounded-[2px] bg-[#101216] border-2 border-[#09090B] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-nums uppercase tracking-wider text-[#FACC15]">
                        Oficina · Conserto &amp; Pintura
                      </div>
                      <div className="font-semibold text-sm text-[#F3EDE2] mt-0.5 flex items-center gap-2">
                        <span
                          className="inline-block w-3 h-3 border border-[#09090B]"
                          style={{
                            backgroundColor: `#${workshopCar.colorHex.toString(16).padStart(6, '0')}`,
                          }}
                        />
                        {workshopCar.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-mono-nums font-bold ${
                          workshopCar.hpPct >= 75
                            ? 'text-emerald-400'
                            : workshopCar.hpPct >= 40
                              ? 'text-[#FACC15]'
                              : 'text-[#FF5B6B]'
                        }`}
                      >
                        Integridade: {workshopCar.hpPct}%
                      </span>
                      <button
                        type="button"
                        disabled={!workshopCar.isDamaged || money < workshopCar.repairCost}
                        onClick={() => onRepairCar?.()}
                        className={`px-3.5 py-2 rounded-[2px] text-xs font-bold whitespace-nowrap ${
                          !workshopCar.isDamaged
                            ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                            : money >= workshopCar.repairCost
                              ? 'bg-[#FACC15] hover:bg-[#FDE047] text-[#09090B] cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {!workshopCar.isDamaged
                          ? 'Sem Dano'
                          : `Consertar (-$${workshopCar.repairCost})`}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#27272A]">
                    <span className="text-[11px] text-[#A1A1AA] mr-1">
                      Pintar (-${workshopCar.paintCost}):
                    </span>
                    {PAINT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={`${swatch.name} (-$${workshopCar.paintCost})`}
                        disabled={money < workshopCar.paintCost}
                        onClick={() => onRepaintActiveCar?.(swatch.hex)}
                        className={`w-6 h-6 border-2 transition-transform ${
                          workshopCar.colorHex === swatch.hex
                            ? 'border-[#FACC15] scale-110'
                            : 'border-[#09090B] hover:scale-110'
                        } ${money < workshopCar.paintCost ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                        style={{
                          backgroundColor: `#${swatch.hex.toString(16).padStart(6, '0')}`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {garage.map((car) => {
                  const paintPrice = adjustPrice(120);
                  return (
                    <div
                      key={car.id}
                      className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-sm text-[#F3EDE2] flex items-center gap-2">
                            <span
                              className="inline-block w-3 h-3 border border-[#09090B] shrink-0"
                              style={{
                                backgroundColor: `#${car.colorHex.toString(16).padStart(6, '0')}`,
                              }}
                            />
                            {car.name}
                          </div>
                          <div className="text-xs text-[#A1A1AA] mt-0.5 capitalize">
                            Origem: {car.acquiredVia}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSummonCar(car);
                            onClose();
                          }}
                          className="px-4 py-2 rounded-[2px] bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Retirar Carro
                        </button>
                      </div>
                      {onRepaintGarageCar && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#27272A]">
                          <span className="text-[10px] text-[#A1A1AA] mr-1">
                            Pintar (-${paintPrice}):
                          </span>
                          {PAINT_SWATCHES.map((swatch) => (
                            <button
                              key={swatch.hex}
                              type="button"
                              title={`Pintar de ${swatch.name} (-$${paintPrice})`}
                              disabled={money < paintPrice}
                              onClick={() => onRepaintGarageCar(car.id, swatch.hex)}
                              className={`w-4 h-4 border ${
                                car.colorHex === swatch.hex
                                  ? 'border-[#FACC15]'
                                  : 'border-[#09090B]'
                              } ${money < paintPrice ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:scale-110 transition-transform'}`}
                              style={{
                                backgroundColor: `#${swatch.hex.toString(16).padStart(6, '0')}`,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'dealer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {VEHICLE_CATALOG.map((item) => {
                const price = adjustPrice(item.price);
                const canAfford = money >= price;
                return (
                  <div
                    key={item.kind}
                    className="p-4 rounded-[2px] bg-[#17191D] border border-[#09090B] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-display text-sm font-semibold text-[#F3EDE2]">
                          {item.name}
                        </h3>
                        <span className="font-mono-nums text-xs font-bold text-[#FACC15]">
                          $ {price.toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A1A1AA] mb-2">
                        {item.colorLabel} · {Math.round(item.maxSpeed * 3.1)} km/h
                      </div>
                      <p className="text-xs text-[#D6D0C4] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        onBuyCar(item);
                        onClose();
                      }}
                      className={`w-full py-2.5 px-4 rounded-[2px] text-xs font-semibold transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'ny-btn-cab cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Comprar e Dirigir' : 'Dinheiro Insuficiente'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
