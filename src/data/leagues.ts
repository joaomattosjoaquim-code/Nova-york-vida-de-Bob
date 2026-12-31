import {
  Club,
  Fixture,
  FormationId,
  LeagueKey,
  LeagueStanding,
  Player,
  PlayerAttrs,
  Position,
} from '../types/game';

export const LEAGUES: Record<LeagueKey, { name: string; short: string; clubs: Club[] }> = {
  A: {
    name: 'Série A 2027',
    short: 'Série A',
    clubs: [
      { id: 'fla', name: 'Flamengo', code: 'FLA', stars: 5, ovr: 84, budget: 90, primary: '#D90429', secondary: '#111111', pattern: 'hoops' },
      { id: 'pal', name: 'Palmeiras', code: 'PAL', stars: 5, ovr: 83, budget: 85, primary: '#006437', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'spfc', name: 'São Paulo', code: 'SAO', stars: 4, ovr: 79, budget: 55, primary: '#FFFFFF', secondary: '#DC2626', pattern: 'hoops' },
      { id: 'cor', name: 'Corinthians', code: 'COR', stars: 4, ovr: 78, budget: 50, primary: '#F8FAFC', secondary: '#0F172A', pattern: 'solid' },
      { id: 'cam', name: 'Atlético-MG', code: 'CAM', stars: 4, ovr: 78, budget: 48, primary: '#111827', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'bot', name: 'Botafogo', code: 'BOT', stars: 4, ovr: 77, budget: 45, primary: '#18181B', secondary: '#F4F4F5', pattern: 'stripes' },
      { id: 'inter', name: 'Internacional', code: 'INT', stars: 4, ovr: 77, budget: 45, primary: '#E11D48', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'gre', name: 'Grêmio', code: 'GRE', stars: 4, ovr: 76, budget: 40, primary: '#0284C7', secondary: '#0F172A', pattern: 'stripes' },
      { id: 'flu', name: 'Fluminense', code: 'FLU', stars: 3, ovr: 75, budget: 35, primary: '#881337', secondary: '#15803D', pattern: 'stripes' },
      { id: 'san', name: 'Santos', code: 'SAN', stars: 3, ovr: 74, budget: 30, primary: '#F8FAFC', secondary: '#0F172A', pattern: 'solid' },
      { id: 'bah', name: 'Bahia', code: 'BAH', stars: 3, ovr: 74, budget: 32, primary: '#1D4ED8', secondary: '#DC2626', pattern: 'hoops' },
      { id: 'vas', name: 'Vasco', code: 'VAS', stars: 3, ovr: 73, budget: 28, primary: '#111827', secondary: '#FFFFFF', pattern: 'sash' },
      { id: 'cru', name: 'Cruzeiro', code: 'CRU', stars: 3, ovr: 75, budget: 34, primary: '#1D4ED8', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'cap', name: 'Athletico-PR', code: 'CAP', stars: 3, ovr: 74, budget: 30, primary: '#B91C1C', secondary: '#111827', pattern: 'sash' },
      { id: 'rbb', name: 'RB Bragantino', code: 'RBB', stars: 3, ovr: 73, budget: 36, primary: '#F1F5F9', secondary: '#E11D48', pattern: 'solid' },
      { id: 'for', name: 'Fortaleza', code: 'FOR', stars: 3, ovr: 73, budget: 28, primary: '#1E40AF', secondary: '#DC2626', pattern: 'hoops' },
      { id: 'vit', name: 'Vitória', code: 'VIT', stars: 2, ovr: 71, budget: 18, primary: '#DC2626', secondary: '#111111', pattern: 'hoops' },
      { id: 'juv', name: 'Juventude', code: 'JUV', stars: 2, ovr: 70, budget: 15, primary: '#16A34A', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'vil', name: 'Vila Nova', code: 'VIL', stars: 2, ovr: 69, budget: 12, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'nov', name: 'Novorizontino', code: 'NOV', stars: 2, ovr: 68, budget: 10, primary: '#FACC15', secondary: '#111827', pattern: 'stripes' },
    ],
  },
  B: {
    name: 'Série B 2027',
    short: 'Série B',
    clubs: [
      { id: 'cear', name: 'Ceará', code: 'CEA', stars: 3, ovr: 72, budget: 22, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'goi', name: 'Goiás', code: 'GOI', stars: 3, ovr: 71, budget: 20, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'spt', name: 'Sport', code: 'SPT', stars: 3, ovr: 71, budget: 18, primary: '#DC2626', secondary: '#111111', pattern: 'hoops' },
      { id: 'cri', name: 'Criciúma', code: 'CRI', stars: 2, ovr: 70, budget: 16, primary: '#FACC15', secondary: '#18181B', pattern: 'hoops' },
      { id: 'cui', name: 'Cuiabá', code: 'CUI', stars: 2, ovr: 69, budget: 15, primary: '#EAB308', secondary: '#15803D', pattern: 'solid' },
      { id: 'ava', name: 'Avaí', code: 'AVA', stars: 2, ovr: 69, budget: 14, primary: '#0284C7', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'gua', name: 'Guarani', code: 'GUA', stars: 2, ovr: 68, budget: 12, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'pon', name: 'Ponte Preta', code: 'PON', stars: 2, ovr: 68, budget: 12, primary: '#F8FAFC', secondary: '#111827', pattern: 'sash' },
      { id: 'crb', name: 'CRB', code: 'CRB', stars: 2, ovr: 67, budget: 11, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'hoops' },
      { id: 'ope', name: 'Operário-PR', code: 'OPE', stars: 2, ovr: 67, budget: 10, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'acg', name: 'Atlético-GO', code: 'ACG', stars: 2, ovr: 68, budget: 13, primary: '#DC2626', secondary: '#111827', pattern: 'hoops' },
      { id: 'bsp', name: 'Botafogo-SP', code: 'BSP', stars: 2, ovr: 66, budget: 9, primary: '#F8FAFC', secondary: '#DC2626', pattern: 'hoops' },
      { id: 'sbe', name: 'São Bernardo', code: 'SBE', stars: 2, ovr: 66, budget: 9, primary: '#FACC15', secondary: '#111827', pattern: 'solid' },
      { id: 'nau', name: 'Náutico', code: 'NAU', stars: 2, ovr: 65, budget: 8, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'rem', name: 'Remo', code: 'REM', stars: 2, ovr: 65, budget: 8, primary: '#1E3A8A', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'cha', name: 'Chapecoense', code: 'CHA', stars: 2, ovr: 66, budget: 10, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'mir', name: 'Mirassol', code: 'MIR', stars: 2, ovr: 69, budget: 14, primary: '#FACC15', secondary: '#15803D', pattern: 'solid' },
      { id: 'mar', name: 'Maringá', code: 'MAR', stars: 1, ovr: 64, budget: 6, primary: '#15803D', secondary: '#18181B', pattern: 'stripes' },
      { id: 'fer', name: 'Ferroviária', code: 'FER', stars: 1, ovr: 63, budget: 5, primary: '#7F1D1D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'ilr', name: 'Inter de Limeira', code: 'ILR', stars: 1, ovr: 62, budget: 5, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
    ],
  },
  C: {
    name: 'Série C 2027',
    short: 'Série C',
    clubs: [
      { id: 'fig', name: 'Figueirense', code: 'FIG', stars: 2, ovr: 65, budget: 7, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'pay', name: 'Paysandu', code: 'PAY', stars: 2, ovr: 65, budget: 7, primary: '#0EA5E9', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'lon', name: 'Londrina', code: 'LON', stars: 2, ovr: 64, budget: 6, primary: '#38BDF8', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'csa', name: 'CSA', code: 'CSA', stars: 2, ovr: 64, budget: 6, primary: '#1D4ED8', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'tom', name: 'Tombense', code: 'TOM', stars: 1, ovr: 62, budget: 4, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'ypir', name: 'Ypiranga-RS', code: 'YPI', stars: 1, ovr: 62, budget: 4, primary: '#FACC15', secondary: '#15803D', pattern: 'solid' },
      { id: 'conf', name: 'Confiança', code: 'CON', stars: 1, ovr: 61, budget: 3, primary: '#1D4ED8', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'bfpb', name: 'Botafogo-PB', code: 'BPB', stars: 1, ovr: 61, budget: 3, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'abc', name: 'ABC', code: 'ABC', stars: 1, ovr: 62, budget: 4, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'vol', name: 'Volta Redonda', code: 'VOL', stars: 1, ovr: 61, budget: 3, primary: '#FACC15', secondary: '#18181B', pattern: 'hoops' },
      { id: 'sam', name: 'Sampaio Corrêa', code: 'SAM', stars: 1, ovr: 60, budget: 3, primary: '#15803D', secondary: '#FACC15', pattern: 'stripes' },
      { id: 'man', name: 'Manaus', code: 'MAN', stars: 1, ovr: 60, budget: 3, primary: '#16A34A', secondary: '#18181B', pattern: 'solid' },
      { id: 'bru', name: 'Brusque', code: 'BRU', stars: 1, ovr: 62, budget: 4, primary: '#FACC15', secondary: '#15803D', pattern: 'hoops' },
      { id: 'itu', name: 'Ituano', code: 'ITU', stars: 1, ovr: 63, budget: 5, primary: '#DC2626', secondary: '#111827', pattern: 'hoops' },
      { id: 'ama', name: 'Amazonas', code: 'AMA', stars: 1, ovr: 61, budget: 3, primary: '#FACC15', secondary: '#18181B', pattern: 'solid' },
      { id: 'fec', name: 'Ferroviário', code: 'FEC', stars: 1, ovr: 60, budget: 2, primary: '#F8FAFC', secondary: '#DC2626', pattern: 'hoops' },
      { id: 'apa', name: 'Aparecidense', code: 'APA', stars: 1, ovr: 59, budget: 2, primary: '#1E40AF', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'sjr', name: 'São José-RS', code: 'SJR', stars: 1, ovr: 59, budget: 2, primary: '#1D4ED8', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'cax', name: 'Caxias', code: 'CAX', stars: 1, ovr: 60, budget: 3, primary: '#7F1D1D', secondary: '#1D4ED8', pattern: 'solid' },
      { id: 'noro', name: 'Noroeste', code: 'NOR', stars: 1, ovr: 58, budget: 2, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
    ],
  },
  D: {
    name: 'Série D 2027',
    short: 'Série D',
    clubs: [
      { id: 'por', name: 'Portuguesa', code: 'POR', stars: 1, ovr: 60, budget: 3, primary: '#DC2626', secondary: '#15803D', pattern: 'hoops' },
      { id: 'juvsp', name: 'Juventus-SP', code: 'JVS', stars: 1, ovr: 58, budget: 2, primary: '#7F1D1D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'bra', name: 'Brasiliense', code: 'BRA', stars: 1, ovr: 58, budget: 2, primary: '#FACC15', secondary: '#18181B', pattern: 'solid' },
      { id: 'asa', name: 'ASA', code: 'ASA', stars: 1, ovr: 57, budget: 1, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'cam', name: 'Campinense', code: 'CMP', stars: 1, ovr: 57, budget: 1, primary: '#DC2626', secondary: '#18181B', pattern: 'hoops' },
      { id: 'tre', name: 'Treze', code: 'TRE', stars: 1, ovr: 57, budget: 1, primary: '#18181B', secondary: '#FFFFFF', pattern: 'stripes' },
      { id: 'riv', name: 'River-PI', code: 'RIV', stars: 1, ovr: 56, budget: 1, primary: '#DC2626', secondary: '#18181B', pattern: 'hoops' },
      { id: 'alt', name: 'Altos', code: 'ALT', stars: 1, ovr: 56, budget: 1, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'imp', name: 'Imperatriz', code: 'IMP', stars: 1, ovr: 55, budget: 1, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'ser', name: 'Sergipe', code: 'SER', stars: 1, ovr: 56, budget: 1, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'ita', name: 'Itabaiana', code: 'ITA', stars: 1, ovr: 55, budget: 1, primary: '#1E40AF', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'lag', name: 'Lagarto', code: 'LAG', stars: 1, ovr: 54, budget: 1, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'cal', name: 'Caldense', code: 'CAL', stars: 1, ovr: 55, budget: 1, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'ube', name: 'Uberlândia', code: 'UBE', stars: 1, ovr: 55, budget: 1, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'amer', name: 'América-RN', code: 'ARN', stars: 1, ovr: 56, budget: 1, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'pot', name: 'Potiguar', code: 'POT', stars: 1, ovr: 54, budget: 1, primary: '#DC2626', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'glo', name: 'Globo', code: 'GLO', stars: 1, ovr: 53, budget: 1, primary: '#0284C7', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'sous', name: 'Sousa', code: 'SOU', stars: 1, ovr: 54, budget: 1, primary: '#15803D', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'csp', name: 'CSP', code: 'CSP', stars: 1, ovr: 53, budget: 1, primary: '#1D4ED8', secondary: '#FFFFFF', pattern: 'solid' },
      { id: 'nat', name: 'Nacional-AM', code: 'NAC', stars: 1, ovr: 54, budget: 1, primary: '#1E3A8A', secondary: '#FFFFFF', pattern: 'solid' },
    ],
  },
};

export function getAllClubs(): Club[] {
  return [...LEAGUES.A.clubs, ...LEAGUES.B.clubs, ...LEAGUES.C.clubs, ...LEAGUES.D.clubs];
}

export function findClub(id: string): Club {
  return getAllClubs().find((c) => c.id === id) || LEAGUES.A.clubs[0];
}

export function findClubLeague(id: string): LeagueKey {
  for (const k of ['A', 'B', 'C', 'D'] as LeagueKey[]) {
    if (LEAGUES[k].clubs.some((c) => c.id === id)) return k;
  }
  return 'A';
}

const FN = [
  'João', 'Pedro', 'Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Bruno', 'Felipe',
  'Gustavo', 'Thiago', 'André', 'Léo', 'Diego', 'Rodrigo', 'Marcos', 'Vitor',
  'Caio', 'Igor', 'Danilo', 'Alex', 'Carlos', 'Eduardo', 'Fernando', 'Henrique',
  'Kauã', 'Luan', 'Murilo', 'Nicolas', 'Otávio', 'Paulo', 'Yuri', 'Breno',
];
const LN = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
  'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Rocha', 'Almeida',
  'Nascimento', 'Araújo', 'Melo', 'Barbosa', 'Cardoso', 'Teixeira', 'Dias', 'Castro',
  'Campos', 'Moreira', 'Cunha', 'Vieira', 'Monteiro', 'Nunes', 'Mendes', 'Freitas',
];

const REAL_STARS: Record<string, { name: string; pos: Position; ovr: number; age: number }[]> = {
  fla: [
    { name: 'Rossi', pos: 'GOL', ovr: 80, age: 30 },
    { name: 'Wesley', pos: 'LD', ovr: 79, age: 23 },
    { name: 'Léo Ortiz', pos: 'ZAG', ovr: 82, age: 30 },
    { name: 'Léo Pereira', pos: 'ZAG', ovr: 81, age: 30 },
    { name: 'Ayrton Lucas', pos: 'LE', ovr: 79, age: 29 },
    { name: 'Pulgar', pos: 'VOL', ovr: 80, age: 32 },
    { name: 'De la Cruz', pos: 'MC', ovr: 83, age: 29 },
    { name: 'Gerson', pos: 'MC', ovr: 84, age: 29 },
    { name: 'Arrascaeta', pos: 'MEI', ovr: 86, age: 32 },
    { name: 'Bruno Henrique', pos: 'PE', ovr: 80, age: 35 },
    { name: 'Pedro', pos: 'ATA', ovr: 86, age: 29 },
  ],
  pal: [
    { name: 'Weverton', pos: 'GOL', ovr: 82, age: 38 },
    { name: 'Marcos Rocha', pos: 'LD', ovr: 77, age: 37 },
    { name: 'Gustavo Gómez', pos: 'ZAG', ovr: 84, age: 33 },
    { name: 'Murilo', pos: 'ZAG', ovr: 81, age: 29 },
    { name: 'Piquerez', pos: 'LE', ovr: 81, age: 28 },
    { name: 'Aníbal Moreno', pos: 'VOL', ovr: 80, age: 27 },
    { name: 'Richard Ríos', pos: 'MC', ovr: 81, age: 26 },
    { name: 'Raphael Veiga', pos: 'MEI', ovr: 84, age: 31 },
    { name: 'Estêvão', pos: 'PD', ovr: 84, age: 19 },
    { name: 'Maurício', pos: 'PE', ovr: 79, age: 25 },
    { name: 'Flaco López', pos: 'ATA', ovr: 80, age: 26 },
  ],
  spfc: [
    { name: 'Rafael', pos: 'GOL', ovr: 80, age: 36 },
    { name: 'Igor Vinícius', pos: 'LD', ovr: 76, age: 29 },
    { name: 'Arboleda', pos: 'ZAG', ovr: 80, age: 34 },
    { name: 'Alan Franco', pos: 'ZAG', ovr: 78, age: 29 },
    { name: 'Welington', pos: 'LE', ovr: 77, age: 25 },
    { name: 'Alisson', pos: 'VOL', ovr: 78, age: 33 },
    { name: 'Pablo Maia', pos: 'MC', ovr: 79, age: 24 },
    { name: 'Lucas Moura', pos: 'MEI', ovr: 83, age: 34 },
    { name: 'Luciano', pos: 'PD', ovr: 79, age: 33 },
    { name: 'Ferreirinha', pos: 'PE', ovr: 78, age: 28 },
    { name: 'Calleri', pos: 'ATA', ovr: 82, age: 33 },
  ],
  cor: [
    { name: 'Hugo Souza', pos: 'GOL', ovr: 79, age: 27 },
    { name: 'Matheuzinho', pos: 'LD', ovr: 76, age: 26 },
    { name: 'André Ramalho', pos: 'ZAG', ovr: 77, age: 34 },
    { name: 'Cacá', pos: 'ZAG', ovr: 75, age: 27 },
    { name: 'Bidu', pos: 'LE', ovr: 75, age: 27 },
    { name: 'Raniele', pos: 'VOL', ovr: 77, age: 29 },
    { name: 'André Carrillo', pos: 'MC', ovr: 78, age: 35 },
    { name: 'Rodrigo Garro', pos: 'MEI', ovr: 82, age: 28 },
    { name: 'Talles Magno', pos: 'PE', ovr: 76, age: 24 },
    { name: 'Memphis Depay', pos: 'ATA', ovr: 83, age: 32 },
    { name: 'Yuri Alberto', pos: 'ATA', ovr: 81, age: 25 },
  ],
  bot: [
    { name: 'John', pos: 'GOL', ovr: 80, age: 30 },
    { name: 'Vitinho', pos: 'LD', ovr: 78, age: 27 },
    { name: 'Bastos', pos: 'ZAG', ovr: 79, age: 35 },
    { name: 'Barboza', pos: 'ZAG', ovr: 78, age: 31 },
    { name: 'Alex Telles', pos: 'LE', ovr: 79, age: 33 },
    { name: 'Gregore', pos: 'VOL', ovr: 78, age: 32 },
    { name: 'Marlon Freitas', pos: 'MC', ovr: 79, age: 31 },
    { name: 'Savarino', pos: 'MEI', ovr: 80, age: 30 },
    { name: 'Luiz Henrique', pos: 'PD', ovr: 82, age: 25 },
    { name: 'Matheus Martins', pos: 'PE', ovr: 76, age: 23 },
    { name: 'Igor Jesus', pos: 'ATA', ovr: 81, age: 25 },
  ],
  cam: [
    { name: 'Everson', pos: 'GOL', ovr: 80, age: 36 },
    { name: 'Saravia', pos: 'LD', ovr: 76, age: 33 },
    { name: 'Lyanco', pos: 'ZAG', ovr: 78, age: 29 },
    { name: 'Junior Alonso', pos: 'ZAG', ovr: 79, age: 33 },
    { name: 'Guilherme Arana', pos: 'LE', ovr: 81, age: 29 },
    { name: 'Alan Franco', pos: 'VOL', ovr: 77, age: 28 },
    { name: 'Gustavo Scarpa', pos: 'MEI', ovr: 81, age: 32 },
    { name: 'Rubens', pos: 'MC', ovr: 75, age: 25 },
    { name: 'Paulinho', pos: 'PE', ovr: 81, age: 26 },
    { name: 'Deyverson', pos: 'ATA', ovr: 76, age: 35 },
    { name: 'Hulk', pos: 'ATA', ovr: 84, age: 40 },
  ],
};

let uidCounter = 1;
export function genId(prefix = 'p'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function randomName(): string {
  return `${FN[Math.floor(Math.random() * FN.length)]} ${LN[Math.floor(Math.random() * LN.length)]}`;
}

const clamp = (v: number, min = 40, max = 96) => Math.max(min, Math.min(max, Math.round(v)));

export function buildAttrs(pos: Position, ovr: number): PlayerAttrs {
  const jitter = () => Math.floor(Math.random() * 7) - 3;
  switch (pos) {
    case 'GOL':
      return { pac: clamp(ovr - 18 + jitter()), sho: clamp(ovr - 28 + jitter()), pas: clamp(ovr - 6 + jitter()), dri: clamp(ovr - 15 + jitter()), def: clamp(ovr + 3 + jitter()), phy: clamp(ovr + 2 + jitter()) };
    case 'ZAG':
      return { pac: clamp(ovr - 8 + jitter()), sho: clamp(ovr - 20 + jitter()), pas: clamp(ovr - 7 + jitter()), dri: clamp(ovr - 12 + jitter()), def: clamp(ovr + 5 + jitter()), phy: clamp(ovr + 5 + jitter()) };
    case 'LD':
    case 'LE':
      return { pac: clamp(ovr + 5 + jitter()), sho: clamp(ovr - 12 + jitter()), pas: clamp(ovr - 1 + jitter()), dri: clamp(ovr + 1 + jitter()), def: clamp(ovr + 1 + jitter()), phy: clamp(ovr - 2 + jitter()) };
    case 'VOL':
      return { pac: clamp(ovr - 3 + jitter()), sho: clamp(ovr - 8 + jitter()), pas: clamp(ovr + 2 + jitter()), dri: clamp(ovr - 2 + jitter()), def: clamp(ovr + 4 + jitter()), phy: clamp(ovr + 4 + jitter()) };
    case 'MC':
    case 'MEI':
      return { pac: clamp(ovr + jitter()), sho: clamp(ovr + 1 + jitter()), pas: clamp(ovr + 5 + jitter()), dri: clamp(ovr + 4 + jitter()), def: clamp(ovr - 8 + jitter()), phy: clamp(ovr - 4 + jitter()) };
    case 'PD':
    case 'PE':
      return { pac: clamp(ovr + 7 + jitter()), sho: clamp(ovr + 1 + jitter()), pas: clamp(ovr + 1 + jitter()), dri: clamp(ovr + 6 + jitter()), def: clamp(ovr - 22 + jitter()), phy: clamp(ovr - 7 + jitter()) };
    case 'ATA':
    default:
      return { pac: clamp(ovr + 4 + jitter()), sho: clamp(ovr + 6 + jitter()), pas: clamp(ovr - 4 + jitter()), dri: clamp(ovr + 3 + jitter()), def: clamp(ovr - 26 + jitter()), phy: clamp(ovr + 2 + jitter()) };
  }
}

export function calcOvrFromAttrs(pos: Position, a: PlayerAttrs): number {
  if (pos === 'GOL') return clamp(a.def * 0.45 + a.phy * 0.35 + a.pas * 0.2);
  if (pos === 'ZAG') return clamp(a.def * 0.45 + a.phy * 0.3 + a.pac * 0.15 + a.pas * 0.1);
  if (pos === 'LD' || pos === 'LE') return clamp(a.pac * 0.28 + a.def * 0.28 + a.pas * 0.22 + a.dri * 0.22);
  if (pos === 'VOL') return clamp(a.def * 0.32 + a.pas * 0.28 + a.phy * 0.22 + a.dri * 0.18);
  if (pos === 'MC' || pos === 'MEI') return clamp(a.pas * 0.32 + a.dri * 0.3 + a.sho * 0.2 + a.pac * 0.18);
  if (pos === 'PD' || pos === 'PE') return clamp(a.pac * 0.32 + a.dri * 0.32 + a.sho * 0.2 + a.pas * 0.16);
  return clamp(a.sho * 0.36 + a.pac * 0.26 + a.dri * 0.24 + a.phy * 0.14);
}

export function createPlayer(pos: Position, baseOvr: number, isYouth = false, customName?: string, customAge?: number): Player {
  const ovr = clamp(baseOvr, 48, 92);
  const age = customAge ?? (isYouth ? 16 + Math.floor(Math.random() * 3) : 19 + Math.floor(Math.random() * 14));
  const pot = isYouth ? clamp(ovr + 10 + Math.floor(Math.random() * 11), ovr + 4, 94) : clamp(ovr + (age < 24 ? 5 : 1), ovr, 94);
  const val = Number(Math.max(0.4, (ovr * ovr * 0.0045) * (age < 24 ? 1.3 : 1)).toFixed(1));
  return {
    id: genId('pl'),
    name: customName || randomName(),
    pos,
    ovr,
    pot,
    age,
    val,
    shirt: 1 + Math.floor(Math.random() * 98),
    attrs: buildAttrs(pos, ovr),
    goals: 0,
    assists: 0,
    matches: 0,
  };
}

export const FORMATION_SLOTS: Record<FormationId, { pos: Position; x: number; y: number; label: string }[]> = {
  '4-3-3': [
    { pos: 'GOL', x: 0.06, y: 0.50, label: 'GOL' },
    { pos: 'LD', x: 0.22, y: 0.84, label: 'LD' },
    { pos: 'ZAG', x: 0.19, y: 0.62, label: 'ZAG' },
    { pos: 'ZAG', x: 0.19, y: 0.38, label: 'ZAG' },
    { pos: 'LE', x: 0.22, y: 0.16, label: 'LE' },
    { pos: 'VOL', x: 0.38, y: 0.50, label: 'VOL' },
    { pos: 'MC', x: 0.45, y: 0.72, label: 'MC' },
    { pos: 'MEI', x: 0.48, y: 0.28, label: 'MEI' },
    { pos: 'PD', x: 0.72, y: 0.80, label: 'PD' },
    { pos: 'ATA', x: 0.78, y: 0.50, label: 'ATA' },
    { pos: 'PE', x: 0.72, y: 0.20, label: 'PE' },
  ],
  '4-4-2': [
    { pos: 'GOL', x: 0.06, y: 0.50, label: 'GOL' },
    { pos: 'LD', x: 0.22, y: 0.85, label: 'LD' },
    { pos: 'ZAG', x: 0.19, y: 0.62, label: 'ZAG' },
    { pos: 'ZAG', x: 0.19, y: 0.38, label: 'ZAG' },
    { pos: 'LE', x: 0.22, y: 0.15, label: 'LE' },
    { pos: 'PD', x: 0.48, y: 0.84, label: 'MD' },
    { pos: 'VOL', x: 0.42, y: 0.60, label: 'MC' },
    { pos: 'MC', x: 0.42, y: 0.40, label: 'MC' },
    { pos: 'PE', x: 0.48, y: 0.16, label: 'ME' },
    { pos: 'ATA', x: 0.75, y: 0.63, label: 'ATA' },
    { pos: 'ATA', x: 0.75, y: 0.37, label: 'ATA' },
  ],
  '4-2-3-1': [
    { pos: 'GOL', x: 0.06, y: 0.50, label: 'GOL' },
    { pos: 'LD', x: 0.21, y: 0.84, label: 'LD' },
    { pos: 'ZAG', x: 0.19, y: 0.62, label: 'ZAG' },
    { pos: 'ZAG', x: 0.19, y: 0.38, label: 'ZAG' },
    { pos: 'LE', x: 0.21, y: 0.16, label: 'LE' },
    { pos: 'VOL', x: 0.36, y: 0.63, label: 'VOL' },
    { pos: 'VOL', x: 0.36, y: 0.37, label: 'VOL' },
    { pos: 'PD', x: 0.60, y: 0.80, label: 'PD' },
    { pos: 'MEI', x: 0.58, y: 0.50, label: 'MEI' },
    { pos: 'PE', x: 0.60, y: 0.20, label: 'PE' },
    { pos: 'ATA', x: 0.80, y: 0.50, label: 'ATA' },
  ],
  '3-5-2': [
    { pos: 'GOL', x: 0.06, y: 0.50, label: 'GOL' },
    { pos: 'ZAG', x: 0.19, y: 0.73, label: 'ZAG' },
    { pos: 'ZAG', x: 0.18, y: 0.50, label: 'ZAG' },
    { pos: 'ZAG', x: 0.19, y: 0.27, label: 'ZAG' },
    { pos: 'LD', x: 0.46, y: 0.86, label: 'ALD' },
    { pos: 'VOL', x: 0.38, y: 0.60, label: 'VOL' },
    { pos: 'MEI', x: 0.54, y: 0.50, label: 'MEI' },
    { pos: 'MC', x: 0.38, y: 0.40, label: 'MC' },
    { pos: 'LE', x: 0.46, y: 0.14, label: 'ALE' },
    { pos: 'ATA', x: 0.76, y: 0.63, label: 'ATA' },
    { pos: 'ATA', x: 0.76, y: 0.37, label: 'ATA' },
  ],
};

export function createClubSquad(club: Club): Player[] {
  const stars = REAL_STARS[club.id];
  const squad: Player[] = [];
  if (stars) {
    stars.forEach((s, idx) => {
      const p = createPlayer(s.pos, s.ovr, false, s.name, s.age);
      p.shirt = idx + 1;
      squad.push(p);
    });
  } else {
    const templatePos: Position[] = ['GOL', 'LD', 'ZAG', 'ZAG', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'ATA', 'PE'];
    templatePos.forEach((pos, idx) => {
      const p = createPlayer(pos, club.ovr + Math.floor(Math.random() * 5) - 2, false);
      p.shirt = idx + 1;
      squad.push(p);
    });
  }

  const benchPos: Position[] = ['GOL', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'ATA', 'PE'];
  benchPos.forEach((pos, i) => {
    const p = createPlayer(pos, club.ovr - 4 + Math.floor(Math.random() * 4), false);
    p.shirt = 12 + i;
    squad.push(p);
  });
  return squad;
}

export function createYouthAcademy(count: number, scoutLevel: number): Player[] {
  const positions: Position[] = ['ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA', 'GOL'];
  const list: Player[] = [];
  for (let i = 0; i < count; i++) {
    const pos = positions[Math.floor(Math.random() * positions.length)];
    list.push(createPlayer(pos, 57 + scoutLevel * 3 + Math.floor(Math.random() * 6), true));
  }
  return list;
}

export function generateDoubleRoundRobin(clubs: Club[]): Fixture[][] {
  const ids = clubs.map((c) => c.id);
  // Shuffle order slightly
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const n = ids.length;
  const firstHalf: Fixture[][] = [];
  const rot = [...ids];

  for (let r = 0; r < n - 1; r++) {
    const round: Fixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = rot[i];
      const b = rot[n - 1 - i];
      if (r % 2 === 0) round.push({ homeId: a, awayId: b, played: false });
      else round.push({ homeId: b, awayId: a, played: false });
    }
    firstHalf.push(round);
    const last = rot.pop()!;
    rot.splice(1, 0, last);
  }

  const secondHalf: Fixture[][] = firstHalf.map((round) =>
    round.map((f) => ({ homeId: f.awayId, awayId: f.homeId, played: false }))
  );

  return [...firstHalf, ...secondHalf];
}

export function createInitialStandings(clubs: Club[]): LeagueStanding[] {
  return clubs.map((c) => ({
    clubId: c.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    pts: 0,
  }));
}

export function sortStandings(list: LeagueStanding[]): LeagueStanding[] {
  return [...list].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.won !== a.won) return b.won - a.won;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

export function applyMatchToStandings(standings: LeagueStanding[], homeId: string, awayId: string, hs: number, as: number): LeagueStanding[] {
  return standings.map((row) => {
    if (row.clubId !== homeId && row.clubId !== awayId) return row;
    const isHome = row.clubId === homeId;
    const gf = isHome ? hs : as;
    const ga = isHome ? as : hs;
    const won = gf > ga ? 1 : 0;
    const drawn = gf === ga ? 1 : 0;
    const lost = gf < ga ? 1 : 0;
    return {
      ...row,
      played: row.played + 1,
      won: row.won + won,
      drawn: row.drawn + drawn,
      lost: row.lost + lost,
      gf: row.gf + gf,
      ga: row.ga + ga,
      pts: row.pts + won * 3 + drawn,
    };
  });
}

export function simulateAiScore(homeOvr: number, awayOvr: number): { hs: number; as: number } {
  const diff = (homeOvr + 2 - awayOvr) / 14;
  const lambdaH = Math.max(0.35, 1.38 + diff * 0.55);
  const lambdaA = Math.max(0.30, 1.12 - diff * 0.45);
  const poisson = (lam: number) => {
    let L = Math.exp(-lam);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 7);
    return k - 1;
  };
  return { hs: poisson(lambdaH), as: poisson(lambdaA) };
}
