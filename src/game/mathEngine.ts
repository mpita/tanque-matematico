import { getFactMasteryLevel, PlayerProgress } from './storage';

export type DifficultyId = 'explorador' | 'aventurero' | 'maestro';
export type InputMode = 'targets' | 'keyboard';

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  ageLabel: string;
  description: string;
  choiceCount: number;
  defaultTables: number[];
  autoHintAfterMisses: number;
  questionsPerMission: number;
  starsPerCorrect: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  explorador: {
    id: 'explorador',
    name: 'Explorador',
    ageLabel: '7 – 8 años',
    description: '3 objetivos grandes, sin reloj y ayuda visual rápida.',
    choiceCount: 3,
    defaultTables: [1, 2, 3, 4, 5, 10],
    autoHintAfterMisses: 1,
    questionsPerMission: 8,
    starsPerCorrect: 1,
  },
  aventurero: {
    id: 'aventurero',
    name: 'Aventurero',
    ageLabel: '8 – 9 años',
    description: '4 objetivos en 3D y práctica inteligente de errores.',
    choiceCount: 4,
    defaultTables: [2, 3, 4, 5, 6, 7, 8, 9],
    autoHintAfterMisses: 2,
    questionsPerMission: 10,
    starsPerCorrect: 2,
  },
  maestro: {
    id: 'maestro',
    name: 'Maestro',
    ageLabel: '9 – 10 años',
    description: 'Retos rápidos, rachas turbo y modo teclado opcional.',
    choiceCount: 4,
    defaultTables: [3, 4, 5, 6, 7, 8, 9, 10],
    autoHintAfterMisses: 2,
    questionsPerMission: 12,
    starsPerCorrect: 3,
  },
};

export interface MathQuestion {
  id: string;
  a: number;
  b: number;
  answer: number;
  choices: number[];
  isReview: boolean;
}

export interface SpacedReviewItem {
  a: number;
  b: number;
  dueIn: number;
}

export function generateDistractors(a: number, b: number, count: number): number[] {
  const answer = a * b;
  const candidates = new Set<number>();

  // Pedagogically meaningful near-miss answers
  const nearOffsets = [
    a * (b + 1),
    a * Math.max(1, b - 1),
    (a + 1) * b,
    Math.max(1, a - 1) * b,
    a + b,
    answer + 1,
    answer - 1,
    answer + 2,
    answer - 2,
    answer + 10,
    answer - 10,
    answer + a,
    answer - a,
  ];

  for (const val of nearOffsets) {
    if (val > 0 && val !== answer && val <= Math.max(120, answer + 24)) {
      candidates.add(val);
    }
  }

  // Fallback nearby numbers if we still need more
  let step = 1;
  while (candidates.size < count + 2) {
    if (answer + step !== answer) candidates.add(answer + step);
    if (answer - step > 0 && answer - step !== answer) candidates.add(answer - step);
    step++;
  }

  const pool = Array.from(candidates);
  // Shuffle pool
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosen = pool.slice(0, count - 1);
  const allChoices = [...chosen, answer];

  // Shuffle final choices
  for (let i = allChoices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allChoices[i], allChoices[j]] = [allChoices[j], allChoices[i]];
  }

  return allChoices;
}

export function pickNextQuestion(
  selectedTables: number[],
  difficulty: DifficultyId,
  progress: PlayerProgress,
  reviewQueue: SpacedReviewItem[],
  lastQuestion?: MathQuestion | null,
  maxFactor = 10
): { question: MathQuestion; nextReviewQueue: SpacedReviewItem[] } {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const tables = selectedTables.length > 0 ? selectedTables : config.defaultTables;

  // Decrement dueIn for review queue
  const decremented = reviewQueue.map((item) => ({ ...item, dueIn: item.dueIn - 1 }));
  const dueIndex = decremented.findIndex(
    (item) =>
      item.dueIn <= 0 &&
      (!lastQuestion || item.a !== lastQuestion.a || item.b !== lastQuestion.b)
  );

  if (dueIndex !== -1) {
    const dueItem = decremented[dueIndex];
    const remaining = decremented.filter((_, idx) => idx !== dueIndex);
    return {
      question: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        a: dueItem.a,
        b: dueItem.b,
        answer: dueItem.a * dueItem.b,
        choices: generateDistractors(dueItem.a, dueItem.b, config.choiceCount),
        isReview: true,
      },
      nextReviewQueue: remaining,
    };
  }

  // Build weighted candidate pool favoring less-mastered facts
  const weightedPool: Array<{ a: number; b: number; weight: number }> = [];
  for (const table of tables) {
    for (let factor = 1; factor <= maxFactor; factor++) {
      // Avoid immediate exact repeat
      if (lastQuestion && lastQuestion.a === table && lastQuestion.b === factor) {
        continue;
      }
      const mastery = getFactMasteryLevel(progress, table, factor);
      // Higher weight for unpracticed / struggling facts
      const weight = mastery === 1 ? 6 : mastery === 0 ? 4 : mastery === 2 ? 2 : 1;
      weightedPool.push({ a: table, b: factor, weight });
    }
  }

  const totalWeight = weightedPool.reduce((acc, item) => acc + item.weight, 0);
  let roll = Math.random() * totalWeight;
  let picked = weightedPool[0] ?? { a: tables[0], b: 2, weight: 1 };

  for (const candidate of weightedPool) {
    roll -= candidate.weight;
    if (roll <= 0) {
      picked = candidate;
      break;
    }
  }

  // Occasionally swap a & b in Aventurero/Maestro to reinforce commutative property (when multiple tables selected)
  let a = picked.a;
  let b = picked.b;
  if (tables.length > 1 && difficulty !== 'explorador' && Math.random() < 0.35) {
    [a, b] = [b, a];
  }

  return {
    question: {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      a,
      b,
      answer: a * b,
      choices: generateDistractors(a, b, config.choiceCount),
      isReview: false,
    },
    nextReviewQueue: decremented,
  };
}

export interface PedagogicalHint {
  repeatedAddition: string;
  strategyTip: string;
  commutativeText: string;
  groupsCount: number;
  itemsPerGroup: number;
}

export function buildPedagogicalHint(a: number, b: number): PedagogicalHint {
  const groupsCount = Math.min(a, b);
  const itemsPerGroup = Math.max(a, b);
  const repeatedAddition = Array.from({ length: groupsCount }, () => itemsPerGroup).join(' + ');

  let strategyTip = `Puedes sumar ${itemsPerGroup} exactamente ${groupsCount} veces, o contar los bloques por filas.`;

  if (a === 1 || b === 1) {
    strategyTip = '¡Truco del 1! Todo número multiplicado por 1 se queda igual.';
  } else if (a === 2 || b === 2) {
    const other = a === 2 ? b : a;
    strategyTip = `¡Truco del 2! Multiplicar por 2 es el doble: ${other} + ${other}.`;
  } else if (a === 4 || b === 4) {
    const other = a === 4 ? b : a;
    strategyTip = `¡Truco del 4! Haz el doble de ${other} (${other * 2}) y vuelve a doblarlo.`;
  } else if (a === 5 || b === 5) {
    strategyTip = '¡Truco del 5! Cuenta de 5 en 5: siempre termina en 0 o en 5.';
  } else if (a === 9 || b === 9) {
    const other = a === 9 ? b : a;
    strategyTip = `¡Truco del 9! Haz ${other} × 10 = ${other * 10} y réstale ${other}.`;
  } else if (a === 10 || b === 10) {
    const other = a === 10 ? b : a;
    strategyTip = `¡Truco del 10! Solo añade un 0 al final de ${other}.`;
  } else if (a === 3 || b === 3) {
    const other = a === 3 ? b : a;
    strategyTip = `¡Truco del 3! Haz el doble (${other * 2}) y súmale ${other} más.`;
  } else if (a === b) {
    strategyTip = `¡Cuadrado mágico! Forma un cuadrado exacto de ${a} filas por ${b} columnas.`;
  } else if (groupsCount > 5) {
    const splitA = 5;
    const splitB = groupsCount - 5;
    strategyTip = `¡Divide y vencerás! Haz (${splitA} × ${itemsPerGroup} = ${splitA * itemsPerGroup}) + (${splitB} × ${itemsPerGroup} = ${splitB * itemsPerGroup}).`;
  }

  return {
    repeatedAddition,
    strategyTip,
    commutativeText: a === b ? `${a} × ${b}` : `Recuerda: ${a} × ${b} da lo mismo que ${b} × ${a}`,
    groupsCount,
    itemsPerGroup,
  };
}
