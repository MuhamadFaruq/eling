export type AdaptiveTier = 'Low' | 'Medium' | 'High';

export interface AdaptiveHistoryEntry {
  step: number;
  questionId: string;
  tier: AdaptiveTier;
  weight: number;
  skillCategory: string;
  correct: boolean;
  answer: string;
}

export interface AdaptiveSessionState {
  currentTier: AdaptiveTier;
  currentQuestionId: string | null;
  limit: number;
  history: AdaptiveHistoryEntry[];
  finished: boolean;
}

export function difficultyToTier(difficulty?: string | null): AdaptiveTier {
  const norm = String(difficulty || '').trim().toLowerCase();
  if (norm === 'beginner' || norm === 'low' || norm === 'easy') return 'Low';
  if (norm === 'advanced' || norm === 'high' || norm === 'hard') return 'High';
  return 'Medium';
}

export function tierToWeight(tier: AdaptiveTier): number {
  if (tier === 'High') return 30;
  if (tier === 'Medium') return 20;
  return 10;
}

export function computeNextTier(currentTier: AdaptiveTier, isCorrect: boolean): AdaptiveTier {
  if (isCorrect) {
    if (currentTier === 'Low') return 'Medium';
    return 'High';
  }
  if (currentTier === 'High') return 'Medium';
  return 'Low';
}

function seededPick<T>(arr: T[], seed: number): T {
  const idx = Math.abs(seed) % arr.length;
  return arr[idx];
}

/**
 * Picks the next unasked question matching `targetTier`, with graceful fallback
 * to nearest tiers if the target tier pool is exhausted.
 */
export function pickNextAdaptiveQuestion(
  allQuestions: any[],
  targetTier: AdaptiveTier,
  askedIds: Set<string>,
  seed: number
): any | null {
  const remaining = allQuestions.filter((q) => !askedIds.has(String(q.id)));
  if (remaining.length === 0) return null;

  const fallbackOrder: Record<AdaptiveTier, AdaptiveTier[]> = {
    High: ['High', 'Medium', 'Low'],
    Medium: ['Medium', 'High', 'Low'],
    Low: ['Low', 'Medium', 'High'],
  };

  for (const tier of fallbackOrder[targetTier]) {
    const candidates = remaining.filter((q) => difficultyToTier(q.difficulty) === tier);
    if (candidates.length > 0) {
      return seededPick(candidates, seed + askedIds.size * 37);
    }
  }
  return remaining[0];
}

export function sanitizeAdaptiveQuestion(q: any, shuffleOptions: boolean, seed: number) {
  let options: string[] = [];
  if (Array.isArray(q.options)) {
    options = [...q.options];
  } else if (typeof q.options_json === 'string') {
    try {
      const parsed = JSON.parse(q.options_json);
      if (Array.isArray(parsed)) options = parsed.map(String);
    } catch {
      options = [];
    }
  }
  if (shuffleOptions && options.length > 1) {
    let state = (seed + Number(q.id || 1) * 17) >>> 0 || 1;
    for (let i = options.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = state % (i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
  }
  const tier = difficultyToTier(q.difficulty);
  return {
    id: String(q.id),
    questionOrder: Number(q.question_order || 1),
    questionType: String(q.question_type || 'Multiple Choice'),
    skillCategory: String(q.skill_category || 'Grammar'),
    difficulty: String(q.difficulty || 'Intermediate'),
    adaptiveTier: tier,
    weight: tierToWeight(tier),
    prompt: String(q.prompt || ''),
    options,
  };
}

export function summarizeAdaptiveHistory(history: AdaptiveHistoryEntry[]) {
  const tiers: Record<AdaptiveTier, { asked: number; correct: number }> = {
    Low: { asked: 0, correct: 0 },
    Medium: { asked: 0, correct: 0 },
    High: { asked: 0, correct: 0 },
  };
  let weightedEarned = 0;
  let weightedPossible = 0;
  const skillBreakdown: Record<string, { earned: number; possible: number }> = {};

  for (const h of history) {
    tiers[h.tier].asked += 1;
    if (h.correct) tiers[h.tier].correct += 1;
    weightedPossible += h.weight;
    if (h.correct) weightedEarned += h.weight;

    const sk = h.skillCategory || 'Grammar';
    if (!skillBreakdown[sk]) skillBreakdown[sk] = { earned: 0, possible: 0 };
    skillBreakdown[sk].possible += h.weight;
    if (h.correct) skillBreakdown[sk].earned += h.weight;
  }

  // Fair adaptive score: weighted points earned vs maximum possible points for the number of items
  // capped against max High ceiling so High-tier mastery outscores Low-tier memorization
  const maxHighBenchmark = Math.max(1, history.length * 30);
  const rawPct = weightedPossible > 0 ? (weightedEarned / weightedPossible) * 100 : 0;
  const highAdjustedPct = (weightedEarned / maxHighBenchmark) * 100;
  // Blend 50% accuracy-weighted + 50% tier-difficulty ceiling so High-tier answers always score significantly higher
  const score100 =
    history.length > 0 ? Math.min(100, Math.round(0.5 * rawPct + 0.5 * highAdjustedPct)) : 0;

  let abilityLevel: 'High (Advanced)' | 'Medium (Intermediate)' | 'Low (Foundation)' =
    'Medium (Intermediate)';
  if (score100 >= 75 || (tiers.High.asked > 0 && tiers.High.correct / tiers.High.asked >= 0.6)) {
    abilityLevel = 'High (Advanced)';
  } else if (score100 < 45) {
    abilityLevel = 'Low (Foundation)';
  }

  return {
    tiers,
    weightedEarned,
    weightedPossible,
    score100,
    abilityLevel,
    skillBreakdown,
    path: history.map((h) => ({
      step: h.step,
      tier: h.tier,
      correct: h.correct,
      weight: h.weight,
    })),
  };
}
