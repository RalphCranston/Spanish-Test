const STORAGE_KEY = 'palacio-espanol-progress-v1';

export interface ProgressState {
  discoveredLoci: string[];
  masteredCards: string[];
  bestStreak: number;
  prepositionBest: number;
}

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { discoveredLoci: [], masteredCards: [], bestStreak: 0, prepositionBest: 0 };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      discoveredLoci: Array.isArray(parsed.discoveredLoci) ? parsed.discoveredLoci : [],
      masteredCards: Array.isArray(parsed.masteredCards) ? parsed.masteredCards : [],
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      prepositionBest: typeof parsed.prepositionBest === 'number' ? parsed.prepositionBest : 0,
    };
  } catch {
    return { discoveredLoci: [], masteredCards: [], bestStreak: 0, prepositionBest: 0 };
  }
}

let state: ProgressState = loadState();
const listeners = new Set<() => void>();

function saveState(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode storage errors
  }
  for (const fn of listeners) fn();
}

export function getProgress(): ProgressState {
  return state;
}

export function onProgressChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function markLocusDiscovered(locusId: string): void {
  if (!state.discoveredLoci.includes(locusId)) {
    state.discoveredLoci = [...state.discoveredLoci, locusId];
    saveState();
  }
}

export function setCardMastered(cardId: string, mastered: boolean): void {
  const has = state.masteredCards.includes(cardId);
  if (mastered && !has) {
    state.masteredCards = [...state.masteredCards, cardId];
    saveState();
  } else if (!mastered && has) {
    state.masteredCards = state.masteredCards.filter((id) => id !== cardId);
    saveState();
  }
}

export function recordStreak(streak: number): void {
  if (streak > state.bestStreak) {
    state.bestStreak = streak;
    saveState();
  }
}

export function recordPrepositionScore(score: number): void {
  if (score > state.prepositionBest) {
    state.prepositionBest = score;
    saveState();
  }
}
