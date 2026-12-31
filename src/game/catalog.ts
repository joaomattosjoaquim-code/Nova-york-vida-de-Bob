import {
  BurgerMenuItem,
  GunShopItem,
  HairColorItem,
  HaircutItem,
  HouseCatalogItem,
  JobType,
  OutfitItem,
  ShopGearItem,
  VehicleCatalogItem,
  VehicleKind,
} from './types';

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  {
    kind: 'scooter',
    name: 'Scooter Urbana NYC',
    price: 280,
    maxSpeed: 36,
    accel: 32,
    handling: 3.45,
    colorHex: 0x14b8a6,
    colorLabel: 'Turquesa Urbana',
    description: 'Moto ágil e econômica para cruzar becos, estacionamentos e avenidas.',
  },
  {
    kind: 'hatch',
    name: 'Cléo RS Hatch',
    price: 390,
    maxSpeed: 40,
    accel: 31,
    handling: 3.05,
    colorHex: 0x0ea5e9,
    colorLabel: 'Azul França',
    description: 'Hatch compacto esportivo ágil e ótimo para manobras rápidas no trânsito.',
  },
  {
    kind: 'sedan',
    name: 'Ornix LTZ Sedã',
    price: 450,
    maxSpeed: 39,
    accel: 28,
    handling: 2.65,
    colorHex: 0x3b82f6,
    colorLabel: 'Azul Metálico',
    description: 'Sedã compacto moderno e equilibrado, inspirado nos urbanos favoritos das ruas.',
  },
  {
    kind: 'motorcycle',
    name: 'Moto Liberty 900cc',
    price: 940,
    maxSpeed: 58,
    accel: 48,
    handling: 3.7,
    colorHex: 0xef4444,
    colorLabel: 'Vermelho Racing',
    description: 'Supermoto esportiva veloz que inclina nas curvas e despista viaturas!',
  },
  {
    kind: 'taxi',
    name: 'Metro Crown Táxi',
    price: 600,
    maxSpeed: 41,
    accel: 31,
    handling: 2.75,
    colorHex: 0xfacc15,
    colorLabel: 'Amarelo Táxi',
    description: 'Clássico sedã americano de Nova York. Dá bônus de +30% em corridas de táxi!',
  },
  {
    kind: 'convertible',
    name: 'Stallion Spider Conversível',
    price: 780,
    maxSpeed: 44,
    accel: 33,
    handling: 2.95,
    colorHex: 0xec4899,
    colorLabel: 'Rosa Vice City',
    description: 'Cupê conversível de capota aberta com frente longa e traseira marcante.',
  },
  {
    kind: 'van',
    name: 'Furgão Brooklyn',
    price: 850,
    maxSpeed: 35,
    accel: 24,
    handling: 2.25,
    colorHex: 0xe2e8f0,
    colorLabel: 'Branco Carga',
    description: 'Resistente contra batidas e ótimo para entregas de carga.',
  },
  {
    kind: 'suv',
    name: 'Roverton SUV V8',
    price: 1050,
    maxSpeed: 42,
    accel: 30,
    handling: 2.55,
    colorHex: 0x1e293b,
    colorLabel: 'Preto Executivo',
    description: 'SUV quadrado de luxo com presença forte que empurra carros menores.',
  },
  {
    kind: 'muscle',
    name: 'Stallion GT 5.0',
    price: 1320,
    maxSpeed: 49,
    accel: 40,
    handling: 2.85,
    colorHex: 0xf97316,
    colorLabel: 'Laranja GT',
    description: 'Fastback musculoso com capô longo, faixas duplas e lanternas triplas.',
  },
  {
    kind: 'bus',
    name: 'Ônibus Metropolitano',
    price: 1450,
    maxSpeed: 31,
    accel: 19,
    handling: 1.9,
    colorHex: 0xeab308,
    colorLabel: 'Amarelo NYC',
    description: 'Gigante urbano. Dá +30% de pagamento nas rotas de ônibus!',
  },
  {
    kind: 'sports',
    name: 'Veloce GT',
    price: 1750,
    maxSpeed: 56,
    accel: 44,
    handling: 3.15,
    colorHex: 0xef4444,
    colorLabel: 'Vermelho Corsa',
    description: 'Superesportivo baixo de aerofólio largo perfeito para despistar a NYPD.',
  },
  {
    kind: 'police',
    name: 'NYPD Interceptor',
    price: 2500,
    maxSpeed: 50,
    accel: 38,
    handling: 2.95,
    colorHex: 0x1e3a8a,
    colorLabel: 'Viatura Oficial',
    description: 'Viatura oficial com quebra-mato frontal, giroflex e chassi reforçado.',
  },
  {
    kind: 'firetruck',
    name: 'Caminhão Bombeiros FDNY',
    price: 2900,
    maxSpeed: 38,
    accel: 25,
    handling: 2.1,
    colorHex: 0xdc2626,
    colorLabel: 'Vermelho FDNY',
    description: 'Caminhão pesado equipado com escada e canhão de água.',
  },
];

export const OUTFIT_CATALOG: OutfitItem[] = [
  {
    id: 'bob_classic',
    name: 'Camisa Vice Jogador #10',
    price: 0,
    jacketColor: 0x0ea5e9,
    shirtColor: 0xf8fafc,
    pantsColor: 0x1e293b,
    capColor: 0xf59e0b,
    hasCap: false,
    jerseyStripe: true,
    description: 'Estilo atlético clássico Vice City com camisa esportiva listrada.',
  },
  {
    id: 'vice_tropical',
    name: 'Camisa Havaiana Vice',
    price: 240,
    jacketColor: 0x06b6d4,
    shirtColor: 0xfef08a,
    pantsColor: 0x334155,
    capColor: 0xf43f5e,
    hasCap: false,
    description: 'Visual clássico de Miami e Vice City para passear na orla e na praia.',
  },
  {
    id: 'vice_suit',
    name: 'Terno Branco & Rosa',
    price: 420,
    jacketColor: 0xf8fafc,
    shirtColor: 0xf472b6,
    pantsColor: 0xe2e8f0,
    capColor: 0x18181b,
    hasCap: false,
    description: 'Terno elegante estilo Vice City para fechar negócios em Midtown.',
  },
  {
    id: 'mcbob_uniform',
    name: "Uniforme Mc'Junior's Burgers",
    price: 120,
    jacketColor: 0xdc2626,
    shirtColor: 0xfacc15,
    pantsColor: 0x18181b,
    capColor: 0xdc2626,
    hasCap: true,
    description: 'Uniforme vermelho e amarelo de atendente da hamburgueria.',
  },
  {
    id: 'nypd_uniform',
    name: 'Farda Oficial NYPD',
    price: 350,
    jacketColor: 0x1e3a8a,
    shirtColor: 0x1e40af,
    pantsColor: 0x0f172a,
    capColor: 0x1e3a8a,
    hasCap: true,
    description: 'Uniforme oficial da polícia de Nova York para patrulhar as ruas.',
  },
  {
    id: 'fdny_uniform',
    name: 'Uniforme Bombeiro FDNY',
    price: 350,
    jacketColor: 0x18181b,
    shirtColor: 0xfacc15,
    pantsColor: 0x27272a,
    capColor: 0xdc2626,
    hasCap: true,
    description: 'Roupa térmica com faixas refletivas e capacete vermelho FDNY.',
  },
  {
    id: 'soccer_brazil',
    name: 'Camisa Seleção 94',
    price: 300,
    jacketColor: 0xfacc15,
    shirtColor: 0x16a34a,
    pantsColor: 0x1d4ed8,
    capColor: 0x16a34a,
    hasCap: false,
    jerseyStripe: true,
    description: 'Camisa atlética amarela e verde de craque para correr no parque.',
  },
  {
    id: 'gold_hoodie',
    name: 'Jaqueta Dourada VIP',
    price: 750,
    jacketColor: 0xf59e0b,
    shirtColor: 0x111827,
    pantsColor: 0x1e293b,
    capColor: 0xfacc15,
    hasCap: true,
    description: 'Edição exclusiva da 5ª Avenida para quem venceu na cidade.',
  },
  {
    id: 'nyke_sport',
    name: 'Conjunto Esportivo NYKE',
    price: 280,
    jacketColor: 0x0f172a,
    shirtColor: 0x84cc16,
    pantsColor: 0x18181b,
    capColor: 0x0f172a,
    hasCap: true,
    jerseyStripe: true,
    description: 'Conjunto atlético oficial da marca NYKE com detalhe volt para correr por Manhattan.',
  },
];

export const HAIRCUT_CATALOG: HaircutItem[] = [
  {
    id: 'quiff',
    name: 'Topete Clássico Bob',
    price: 0,
    description: 'Visual original de Nova York com topete leve e bem alinhado.',
  },
  {
    id: 'buzz',
    name: 'Raspado Baixo',
    price: 35,
    description: 'Corte militar prático e moderno na máquina zero.',
  },
  {
    id: 'bald',
    name: 'Careca Total',
    price: 25,
    description: 'Visual limpo e ousado estilo durão de Brooklyn.',
  },
  {
    id: 'mohawk',
    name: 'Moicano Punk',
    price: 85,
    description: 'Crista marcada no topo para chamar atenção pelas avenidas.',
  },
  {
    id: 'afro',
    name: 'Black Power / Afro',
    price: 75,
    description: 'Volume clássico retrô cheio de atitude do Bronx.',
  },
  {
    id: 'dreads',
    name: 'Dreadlocks',
    price: 110,
    description: 'Dreads estilosos inspirados no estilo urbano de Nova York.',
  },
  {
    id: 'bob',
    name: 'Corte Tigela / Bob',
    price: 60,
    description: 'Corte médio arredondado bem retrô e estiloso.',
  },
  {
    id: 'long',
    name: 'Cabelo Longo',
    price: 90,
    description: 'Fios compridos caindo pelos ombros para um visual rock.',
  },
  {
    id: 'ponytail',
    name: 'Rabo de Cavalo',
    price: 65,
    description: 'Preso atrás com elástico — limpo e estiloso em perseguições.',
  },
];

export const HAIR_COLOR_CATALOG: HairColorItem[] = [
  { id: 'black', name: 'Preto', hex: 0x1c1613 },
  { id: 'brown', name: 'Castanho', hex: 0x5c3a21 },
  { id: 'blonde', name: 'Loiro', hex: 0xe6be63 },
  { id: 'ginger', name: 'Ruivo', hex: 0xb45309 },
  { id: 'platinum', name: 'Platinado', hex: 0xe2e8f0 },
  { id: 'red', name: 'Vermelho', hex: 0xdc2626 },
  { id: 'blue', name: 'Azul Neon', hex: 0x0284c7 },
  { id: 'purple', name: 'Roxo', hex: 0x7c3aed },
];

export const BURGER_MENU: BurgerMenuItem[] = [
  {
    id: 'cheeseburger',
    name: 'Bob Cheeseburger',
    price: 15,
    heal: 35,
    description: 'Pão brioche, carne grelhada e queijo derretido (+35 Saúde).',
  },
  {
    id: 'mega_combo',
    name: "Combo Mega Mc'Junior's",
    price: 32,
    heal: 75,
    description: 'Burger duplo, batata frita crocante e refrigerante gelado (+75 Saúde).',
  },
  {
    id: 'milkshake',
    name: 'Milkshake Baunilha NYC',
    price: 12,
    heal: 25,
    description: 'Sobremesa rápida para recuperar energia na hora (+25 Saúde).',
  },
];

export const SHOP_GEAR_CATALOG: ShopGearItem[] = [
  {
    id: 'energy_drink',
    store: 'market',
    name: 'Energético Liberty 24H',
    price: 22,
    effect: 'energy_heal',
    description: 'Recupera +45 de Saúde instantaneamente no mercado da esquina.',
  },
  {
    id: 'medkit',
    store: 'market',
    name: 'Kit Primeiros Socorros',
    price: 65,
    effect: 'heal_full',
    description: 'Restaura 100% da saúde do Bob na hora.',
  },
  {
    id: 'vest_light',
    store: 'market',
    name: 'Colete Urbano (+50)',
    price: 140,
    effect: 'armor_50',
    description: 'Protege o Bob contra ataques e brigas na rua (+50 Colete).',
  },
  {
    id: 'vest_heavy',
    store: 'sports_shop',
    name: 'Colete Esportivo NYKE Pró',
    price: 260,
    effect: 'armor_100',
    description: 'Blindagem máxima (+100 Colete) da linha tática NYKE para sobreviver a perseguições.',
  },
  {
    id: 'sprint_boots',
    store: 'sports_shop',
    name: 'Tênis Turbo NYKE Air',
    price: 320,
    effect: 'sprint_boots',
    description: 'Aumenta permanentemente a velocidade de corrida do Bob em +25%!',
  },
  {
    id: 'police_scanner',
    store: 'sports_shop',
    name: 'Rádio Scanner Anti-NYPD',
    price: 450,
    effect: 'police_scanner',
    description: 'Ajuda a despistar a polícia 45% mais rápido durante fugas!',
  },
];

export const HOUSE_CATALOG: HouseCatalogItem[] = [
  {
    id: 'house_hudson',
    name: 'Casinha do Bob',
    district: 'Vila Residencial Hudson',
    price: 0,
    x: -408,
    z: -24,
    doorZ: -19.2,
    wallColor: 0xfef3c7,
    roofColor: 0xb91c1c,
    description: 'Sua casinha aconchegante inicial na vila residencial, com garagem, quarto, banheiro, sala com TV e cozinha.',
  },
  {
    id: 'house_brooklyn',
    name: 'Casa Azul do Brooklyn',
    district: 'Vila Residencial Brooklyn',
    price: 1100,
    x: 360,
    z: 104,
    doorZ: 109.2,
    wallColor: 0xdbeafe,
    roofColor: 0x1e3a8a,
    description: 'Casa ampla na vila do Brooklyn com sofá em L, Smart TV 65", mesa de jantar, PC gamer, banheira e garagem.',
  },
  {
    id: 'house_manhattan',
    name: 'Sobrado do Parque',
    district: 'Vila Residencial Central Park',
    price: 1850,
    x: -280,
    z: -280,
    doorZ: -274.8,
    wallColor: 0xfed7aa,
    roofColor: 0x334155,
    description: 'Sobrado estilo Nova York com lareira acesa, telão de cinema, piano, bar americano e banheiro spa de mármore.',
  },
  {
    id: 'house_beach',
    name: 'Bangalô da Praia',
    district: 'Vila Residencial da Praia',
    price: 2400,
    x: 360,
    z: 408,
    doorZ: 413.2,
    wallColor: 0xd1fae5,
    roofColor: 0x92400e,
    description: 'Casa de praia espaçosa com janelão panorâmico para o mar, prancha na parede, bar tropical e suíte resort.',
  },
  {
    id: 'house_bk_brownstone',
    name: 'Brownstone DUMBO',
    district: 'Brooklyn · DUMBO',
    price: 1600,
    x: 1036,
    z: 136,
    doorZ: 112,
    wallColor: 0xd8a898,
    roofColor: 0x451a03,
    description: 'Clássica casa de tijolinho no Brooklyn com escada frontal, sofá em L, Smart TV e banheira moderna.',
  },
  {
    id: 'house_queens_villa',
    name: 'Vila do Parque Queens',
    district: 'Queens · Flushing Meadows',
    price: 1950,
    x: 1396,
    z: -268,
    doorZ: -242,
    wallColor: 0xbbf7d0,
    roofColor: 0x14532d,
    description: 'Casa elegante no coração do Queens perto da Unisphere e do aeroporto, com jardim amplo e suíte espaçosa.',
  },
  {
    id: 'house_bronx_loft',
    name: 'Loft Grand Concourse',
    district: 'Bronx · Grand Concourse',
    price: 1450,
    x: -76,
    z: -1165,
    doorZ: -1136,
    wallColor: 0xfde68a,
    roofColor: 0x423d13,
    description: 'Apartamento Art Déco estiloso no Bronx com vista para o metrô elevado e o estádio de beisebol.',
  },
  {
    id: 'house_staten_cottage',
    name: 'Casa da Costa SI',
    district: 'Staten Island · Costa',
    price: 1250,
    x: -1118,
    z: 388,
    doorZ: 368,
    wallColor: 0xbae6fd,
    roofColor: 0x1e3a8a,
    description: 'Refúgio costeiro tranquilo em Staten Island entre pinheiros, lago e brisa do mar perto do Farol.',
  },
];

export const GUN_SHOP_CATALOG: GunShopItem[] = [
  {
    id: 'pistol_9mm',
    name: 'Pistola Tática 9mm',
    price: 320,
    description: 'Única arma permitida na loja. Ideal para autodefesa ou deter ladrões de loja.',
  },
  {
    id: 'bulletproof_vest',
    name: 'Colete à Prova de Balas',
    price: 220,
    description: 'Blindagem corporal completa (+100 Colete) contra tiros e ataques.',
  },
];

export const NPC_TRAFFIC_COLORS: number[] = [
  0x3b82f6,
  0x94a3b8,
  0x10b981,
  0xd97706,
  0x6366f1,
  0xe11d48,
  0x475569,
  0xec4899,
  0x14b8a6,
];

export function getVehicleStats(kind: VehicleKind): {
  name: string;
  maxSpeed: number;
  accel: number;
  handling: number;
  maxHp: number;
} {
  switch (kind) {
    case 'taxi':
      return { name: 'Metro Crown Táxi', maxSpeed: 41, accel: 31, handling: 2.75, maxHp: 115 };
    case 'hatch':
      return { name: 'Cléo RS Hatch', maxSpeed: 40, accel: 31, handling: 3.05, maxHp: 100 };
    case 'sports':
      return { name: 'Veloce GT', maxSpeed: 56, accel: 44, handling: 3.15, maxHp: 95 };
    case 'convertible':
      return { name: 'Stallion Spider Conversível', maxSpeed: 44, accel: 33, handling: 2.95, maxHp: 100 };
    case 'suv':
      return { name: 'Roverton SUV V8', maxSpeed: 42, accel: 30, handling: 2.55, maxHp: 155 };
    case 'muscle':
      return { name: 'Stallion GT 5.0', maxSpeed: 49, accel: 40, handling: 2.85, maxHp: 125 };
    case 'bus':
      return { name: 'Ônibus Metropolitano', maxSpeed: 31, accel: 19, handling: 1.9, maxHp: 230 };
    case 'police':
      return { name: 'NYPD Interceptor', maxSpeed: 50, accel: 38, handling: 2.95, maxHp: 145 };
    case 'firetruck':
      return { name: 'Caminhão Bombeiros FDNY', maxSpeed: 38, accel: 25, handling: 2.1, maxHp: 260 };
    case 'van':
      return { name: 'Furgão Brooklyn', maxSpeed: 35, accel: 24, handling: 2.25, maxHp: 170 };
    case 'scooter':
      return { name: 'Scooter Urbana NYC', maxSpeed: 36, accel: 32, handling: 3.45, maxHp: 75 };
    case 'motorcycle':
      return { name: 'Moto Liberty 900cc', maxSpeed: 58, accel: 48, handling: 3.7, maxHp: 85 };
    default:
      return { name: 'Ornix LTZ Sedã', maxSpeed: 39, accel: 28, handling: 2.65, maxHp: 110 };
  }
}

export interface JobCatalogItem {
  type: JobType;
  title: string;
  payLabel: string;
  desc: string;
}

export const JOBS_CATALOG: JobCatalogItem[] = [
  {
    type: 'burger_shift',
    title: "Atendente do Mc'Junior's",
    payLabel: '$ 220 · +20 Karma',
    desc: 'Atenda clientes no balcão da hamburgueria montando hambúrguer, batata e refri.',
  },
  {
    type: 'police_duty',
    title: 'Policial da NYPD',
    payLabel: '$ 380 · +25 Karma',
    desc: 'Vista a farda oficial, dirija a viatura NYPD e intercepte carros suspeitos!',
  },
  {
    type: 'firefighter',
    title: 'Bombeiro FDNY',
    payLabel: '$ 420 · +28 Karma',
    desc: 'Dirija o caminhão vermelho até incêndios na cidade e apague o fogo com água!',
  },
  {
    type: 'delivery',
    title: 'Entregador Expresso',
    payLabel: '$ 240 · +18 Karma',
    desc: 'Busque encomendas em Midtown e entregue rápido no destino.',
  },
  {
    type: 'taxi',
    title: 'Motorista de Táxi NYC',
    payLabel: '$ 220 (+30% de Táxi) · +18 Karma',
    desc: 'Leve passageiros pelos bairros de Manhattan e ganhe gorjeta.',
  },
  {
    type: 'bus',
    title: 'Motorista de Ônibus',
    payLabel: '$ 360 (+30% de Ônibus) · +18 Karma',
    desc: 'Transporte passageiros pela avenida principal entre distritos.',
  },
  {
    type: 'cargo',
    title: 'Transporte de Carga',
    payLabel: '$ 420 · +18 Karma',
    desc: 'Rota longa entre a Praia de NYC, Wall Street e o Central Park.',
  },
  {
    type: 'paramedic',
    title: 'Paramédico FDNY',
    payLabel: '$ 340 · +26 Karma',
    desc: 'Atenda emergências médicas rápidas em Manhattan e leve o paciente ao hospital.',
  },
  {
    type: 'security_vip',
    title: 'Segurança VIP Midtown',
    payLabel: '$ 310 · +20 Karma',
    desc: 'Escolta executiva entre o Banco de Nova York e os prédios de Times Square.',
  },
  {
    type: 'tourist_guide',
    title: 'Guia Turístico NYC',
    payLabel: '$ 290 · +22 Karma',
    desc: 'Leve visitantes do Central Park até a Ponte do Brooklyn e a Praia.',
  },
  {
    type: 'trash_collector',
    title: 'Coletor Urbano NYC',
    payLabel: '$ 270 · +24 Karma',
    desc: 'Recolha reciclagem e limpe as calçadas movimentadas do SoHo até Midtown.',
  },
];
