export type ThemeId =
  | 'bloques'
  | 'champinon'
  | 'rayo'
  | 'parque'
  | 'galaxia'
  | 'arrecife';

export type TankAccessoryId = 'none' | 'star' | 'crown' | 'flag' | 'antenna' | 'halo';

export interface TankAccessory {
  id: TankAccessoryId;
  name: string;
  emoji: string;
  requiredStars: number;
}

export const TANK_ACCESSORIES: TankAccessory[] = [
  { id: 'none', name: 'Clásico', emoji: '🛡️', requiredStars: 0 },
  { id: 'flag', name: 'Bandera Turbo', emoji: '🚩', requiredStars: 10 },
  { id: 'star', name: 'Estrella Dorada', emoji: '⭐', requiredStars: 25 },
  { id: 'antenna', name: 'Antena Láser', emoji: '📡', requiredStars: 45 },
  { id: 'crown', name: 'Corona Real', emoji: '👑', requiredStars: 70 },
  { id: 'halo', name: 'Aro Cósmico', emoji: '✨', requiredStars: 100 },
];

export interface WorldTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  inspirationTag: string;
  emoji: string;
  badgeGradient: string;
  accentHex: string;
  cardBg: string;
  // 3D scene colors (numeric hex for Three.js)
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  groundColor: number;
  groundAccent: number;
  tankPrimary: number;
  tankSecondary: number;
  tankAccent: number;
  tankWheel: number;
  projectileColor: number;
  targetPrimary: number;
  targetSecondary: number;
  targetTextBg: string;
  targetTextColor: string;
  targetBorderColor: string;
  particleColors: number[];
  cheers: string[];
  projectileLabel: string;
}

export const WORLD_THEMES: WorldTheme[] = [
  {
    id: 'bloques',
    name: 'Reino de Bloques',
    subtitle: 'Tanque voxel de esmeralda y diamante',
    inspirationTag: 'Estilo Bloques / Voxel',
    emoji: '🟩',
    badgeGradient: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
    accentHex: '#22c55e',
    cardBg: 'linear-gradient(160deg, #dcfce7 0%, #bbf7d0 100%)',
    skyTop: '#38bdf8',
    skyBottom: '#bae6fd',
    fogColor: 0xbae6fd,
    groundColor: 0x4ade80,
    groundAccent: 0x22c55e,
    tankPrimary: 0x10b981,
    tankSecondary: 0x78350f,
    tankAccent: 0x38bdf8,
    tankWheel: 0x334155,
    projectileColor: 0x38bdf8,
    targetPrimary: 0x22d3ee,
    targetSecondary: 0xfacc15,
    targetTextBg: '#0f172a',
    targetTextColor: '#67e8f9',
    targetBorderColor: '#38bdf8',
    particleColors: [0x22c55e, 0x38bdf8, 0xfacc15, 0x4ade80, 0xffffff],
    cheers: ['¡Bloque maestro!', '¡Pico de diamante!', '¡Construcción perfecta!', '¡Nivel épico!'],
    projectileLabel: 'Cubo de Diamante',
  },
  {
    id: 'champinon',
    name: 'Pista Champiñón',
    subtitle: 'Tanque-kart veloz entre cajas doradas',
    inspirationTag: 'Estilo Kart / Plataformas',
    emoji: '🍄',
    badgeGradient: 'linear-gradient(135deg, #ef4444 0%, #2563eb 100%)',
    accentHex: '#ef4444',
    cardBg: 'linear-gradient(160deg, #fee2e2 0%, #fef08a 100%)',
    skyTop: '#2563eb',
    skyBottom: '#93c5fd',
    fogColor: 0x93c5fd,
    groundColor: 0x22c55e,
    groundAccent: 0x16a34a,
    tankPrimary: 0xef4444,
    tankSecondary: 0x2563eb,
    tankAccent: 0xfacc15,
    tankWheel: 0x1e293b,
    projectileColor: 0xf97316,
    targetPrimary: 0xfacc15,
    targetSecondary: 0xd97706,
    targetTextBg: '#fef08a',
    targetTextColor: '#7c2d12',
    targetBorderColor: '#d97706',
    particleColors: [0xfacc15, 0xef4444, 0x3b82f6, 0x22c55e, 0xffffff],
    cheers: ['¡Súper turbo!', '¡Monedas al máximo!', '¡Wahoo, genial!', '¡Campeón de la pista!'],
    projectileLabel: 'Estrella Turbo',
  },
  {
    id: 'rayo',
    name: 'Arena Rayo',
    subtitle: 'Tanque eléctrico con chispas de campeón',
    inspirationTag: 'Estilo Criaturas / Rayo',
    emoji: '⚡',
    badgeGradient: 'linear-gradient(135deg, #facc15 0%, #ef4444 100%)',
    accentHex: '#eab308',
    cardBg: 'linear-gradient(160deg, #fef9c3 0%, #fecaca 100%)',
    skyTop: '#0284c7',
    skyBottom: '#e0f2fe',
    fogColor: 0xdbeafe,
    groundColor: 0xfde68a,
    groundAccent: 0xf59e0b,
    tankPrimary: 0xfacc15,
    tankSecondary: 0xef4444,
    tankAccent: 0x1e293b,
    tankWheel: 0x1e293b,
    projectileColor: 0xfef08a,
    targetPrimary: 0xef4444,
    targetSecondary: 0xffffff,
    targetTextBg: '#ffffff',
    targetTextColor: '#dc2626',
    targetBorderColor: '#1e293b',
    particleColors: [0xfacc15, 0xfef08a, 0xef4444, 0x38bdf8, 0xffffff],
    cheers: ['¡Impactrueno exacto!', '¡Súper efectivo!', '¡Atrapa esa tabla!', '¡Maestro eléctrico!'],
    projectileLabel: 'Rayo Relámpago',
  },
  {
    id: 'parque',
    name: 'Parque Perruno',
    subtitle: 'Tanque juguetón con globos y pompas',
    inspirationTag: 'Estilo Caricatura Familiar',
    emoji: '🐶',
    badgeGradient: 'linear-gradient(135deg, #60a5fa 0%, #fb923c 100%)',
    accentHex: '#3b82f6',
    cardBg: 'linear-gradient(160deg, #dbeafe 0%, #ffedd5 100%)',
    skyTop: '#38bdf8',
    skyBottom: '#fef3c7',
    fogColor: 0xe0f2fe,
    groundColor: 0x86efac,
    groundAccent: 0x4ade80,
    tankPrimary: 0x60a5fa,
    tankSecondary: 0xfb923c,
    tankAccent: 0xfef08a,
    tankWheel: 0x475569,
    projectileColor: 0xf472b6,
    targetPrimary: 0xfb7185,
    targetSecondary: 0xa78bfa,
    targetTextBg: '#fffbeb',
    targetTextColor: '#1d4ed8',
    targetBorderColor: '#fb923c',
    particleColors: [0x60a5fa, 0xfb923c, 0xf472b6, 0xfacc15, 0x4ade80],
    cheers: ['¡Qué divertido!', '¡Burbujas brillantes!', '¡Eres increíble!', '¡A jugar otra vez!'],
    projectileLabel: 'Pintura Arcoíris',
  },
  {
    id: 'galaxia',
    name: 'Turbo Galaxia',
    subtitle: 'Tanque espacial neón con anillos de poder',
    inspirationTag: 'Estilo Espacio / Turbo Héroes',
    emoji: '🚀',
    badgeGradient: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
    accentHex: '#8b5cf6',
    cardBg: 'linear-gradient(160deg, #e0e7ff 0%, #fce7f3 100%)',
    skyTop: '#0f172a',
    skyBottom: '#312e81',
    fogColor: 0x1e1b4b,
    groundColor: 0x312e81,
    groundAccent: 0x6366f1,
    tankPrimary: 0x3b82f6,
    tankSecondary: 0xec4899,
    tankAccent: 0x22d3ee,
    tankWheel: 0x0f172a,
    projectileColor: 0x22d3ee,
    targetPrimary: 0xa855f7,
    targetSecondary: 0x22d3ee,
    targetTextBg: '#0f172a',
    targetTextColor: '#fde047',
    targetBorderColor: '#22d3ee',
    particleColors: [0x22d3ee, 0xfacc15, 0xec4899, 0xa855f7, 0xffffff],
    cheers: ['¡Velocidad luz!', '¡Anillos dorados!', '¡Disparo cósmico!', '¡Héroe galáctico!'],
    projectileLabel: 'Plasma Estelar',
  },
  {
    id: 'arrecife',
    name: 'Arrecife Burbuja',
    subtitle: 'Tanque submarino entre corales y cofres',
    inspirationTag: 'Estilo Aventura Marina',
    emoji: '🫧',
    badgeGradient: 'linear-gradient(135deg, #06b6d4 0%, #facc15 100%)',
    accentHex: '#06b6d4',
    cardBg: 'linear-gradient(160deg, #cffafe 0%, #fef9c3 100%)',
    skyTop: '#0284c7',
    skyBottom: '#67e8f9',
    fogColor: 0x22d3ee,
    groundColor: 0xfde047,
    groundAccent: 0xf59e0b,
    tankPrimary: 0xfacc15,
    tankSecondary: 0x06b6d4,
    tankAccent: 0xf97316,
    tankWheel: 0x0e7490,
    projectileColor: 0xa5f3fc,
    targetPrimary: 0x38bdf8,
    targetSecondary: 0xf472b6,
    targetTextBg: '#ecfeff',
    targetTextColor: '#0e7490',
    targetBorderColor: '#06b6d4',
    particleColors: [0xa5f3fc, 0xfacc15, 0xf472b6, 0x34d399, 0xffffff],
    cheers: ['¡Tesoro encontrado!', '¡Ola matemática!', '¡Capitán brillante!', '¡Burbujas de oro!'],
    projectileLabel: 'Super Burbuja',
  },
];

export function getThemeById(id: ThemeId): WorldTheme {
  return WORLD_THEMES.find((t) => t.id === id) ?? WORLD_THEMES[0];
}
