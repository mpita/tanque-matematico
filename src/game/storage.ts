import { TankAccessoryId, ThemeId } from '../data/themes';

export interface FactProgress {
  attempts: number;
  correct: number;
  streak: number;
  avgTimeMs: number;
  lastPracticed: number;
}

export interface PlayerProgress {
  playerName: string;
  totalStars: number;
  bestStreak: number;
  totalCorrect: number;
  totalAttempts: number;
  missionsCompleted: number;
  selectedTheme: ThemeId;
  selectedAccessory: TankAccessoryId;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  facts: Record<string, FactProgress>;
}

const STORAGE_KEY = 'tanque_matematico_3d_progress_v1';

export function getFactKey(a: number, b: number): string {
  return `${a}x${b}`;
}

export function getDefaultProgress(): PlayerProgress {
  return {
    playerName: 'Piloto',
    totalStars: 0,
    bestStreak: 0,
    totalCorrect: 0,
    totalAttempts: 0,
    missionsCompleted: 0,
    selectedTheme: 'bloques',
    selectedAccessory: 'none',
    soundEnabled: true,
    voiceEnabled: false,
    facts: {},
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...getDefaultProgress(),
      ...parsed,
      facts: parsed.facts ?? {},
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function recordFactAttempt(
  progress: PlayerProgress,
  a: number,
  b: number,
  isCorrect: boolean,
  responseTimeMs: number,
  currentStreak: number
): PlayerProgress {
  const key = getFactKey(a, b);
  const existing: FactProgress = progress.facts[key] ?? {
    attempts: 0,
    correct: 0,
    streak: 0,
    avgTimeMs: responseTimeMs,
    lastPracticed: Date.now(),
  };

  const newAttempts = existing.attempts + 1;
  const newCorrect = existing.correct + (isCorrect ? 1 : 0);
  const newStreak = isCorrect ? existing.streak + 1 : 0;
  const newAvgTime =
    existing.attempts === 0
      ? responseTimeMs
      : Math.round((existing.avgTimeMs * existing.attempts + responseTimeMs) / newAttempts);

  const updatedFacts: Record<string, FactProgress> = {
    ...progress.facts,
    [key]: {
      attempts: newAttempts,
      correct: newCorrect,
      streak: newStreak,
      avgTimeMs: newAvgTime,
      lastPracticed: Date.now(),
    },
  };

  const next: PlayerProgress = {
    ...progress,
    totalAttempts: progress.totalAttempts + 1,
    totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
    bestStreak: Math.max(progress.bestStreak, currentStreak),
    facts: updatedFacts,
  };

  saveProgress(next);
  return next;
}

/**
 * Mastery score from 0 to 3:
 * 0 = Not practiced
 * 1 = Learning (needs practice)
 * 2 = Getting strong
 * 3 = Mastered (Gold!)
 */
export function getFactMasteryLevel(progress: PlayerProgress, a: number, b: number): 0 | 1 | 2 | 3 {
  const stat = progress.facts[getFactKey(a, b)];
  if (!stat || stat.attempts === 0) return 0;
  const accuracy = stat.correct / stat.attempts;
  if (stat.streak >= 3 && accuracy >= 0.85) return 3;
  if (stat.correct >= 2 && accuracy >= 0.7) return 2;
  return 1;
}

export function getTableMasteryPercent(progress: PlayerProgress, table: number, maxFactor = 10): number {
  let score = 0;
  for (let i = 1; i <= maxFactor; i++) {
    const level = getFactMasteryLevel(progress, table, i);
    score += level / 3;
  }
  return Math.round((score / maxFactor) * 100);
}
