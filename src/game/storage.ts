import { TANK_ACCESSORIES, WORLD_THEMES, type TankAccessoryId, type ThemeId } from '../data/themes.ts';

export interface FactProgress {
  attempts: number;
  correct: number;
  streak: number;
  avgTimeMs: number;
  lastPracticed: number;
}

export interface PlayerProgress {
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
    const progress = getDefaultProgress();
    if (!raw || raw.length > 32768) return progress;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return progress;

    const count = (n: unknown) =>
      typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e9 ? n : 0;
    progress.totalAttempts = count(data.totalAttempts);
    progress.totalCorrect = Math.min(progress.totalAttempts, count(data.totalCorrect));
    progress.totalStars = count(data.totalStars);
    progress.bestStreak = Math.min(progress.totalCorrect, count(data.bestStreak));
    progress.missionsCompleted = count(data.missionsCompleted);
    progress.soundEnabled = data.soundEnabled !== false;
    progress.voiceEnabled = data.voiceEnabled === true;
    progress.selectedTheme = WORLD_THEMES.find(t => t.id === data.selectedTheme)?.id ?? 'bloques';
    progress.selectedAccessory = TANK_ACCESSORIES.find(acc =>
      acc.id === data.selectedAccessory && acc.requiredStars <= progress.totalStars
    )?.id ?? 'none';

    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        const key = getFactKey(a, b);
        const fact = data.facts?.[key];
        const attempts = count(fact?.attempts);
        if (!attempts) continue;
        const correct = Math.min(attempts, count(fact.correct));
        progress.facts[key] = {
          attempts, correct, streak: Math.min(correct, count(fact.streak)),
          avgTimeMs: count(fact.avgTimeMs),
          lastPracticed: Number.isSafeInteger(fact.lastPracticed) && fact.lastPracticed > 0
            ? fact.lastPracticed : 0,
        };
      }
    }
    return progress;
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
  currentStreak: number,
  assisted = false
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
  const newStreak = isCorrect && !assisted ? existing.streak + 1 : 0;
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
