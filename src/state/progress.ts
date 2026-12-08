const STORAGE_KEY = 'palacio-espanol-progress-v2';

export type QuizId =
  | 'la-clase'
  | 'las-materias'
  | 'verbos'
  | 'preposiciones'
  | 'dias';

export const ALL_QUIZ_IDS: QuizId[] = [
  'la-clase',
  'las-materias',
  'verbos',
  'preposiciones',
  'dias',
];

export interface ProgressState {
  passedQuizzes: Record<QuizId, boolean>;
}

function emptyPassed(): Record<QuizId, boolean> {
  return {
    'la-clase': false,
    'las-materias': false,
    verbos: false,
    preposiciones: false,
    dias: false,
  };
}

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { passedQuizzes: emptyPassed() };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const passed = emptyPassed();
    if (parsed.passedQuizzes) {
      for (const id of ALL_QUIZ_IDS) {
        if (parsed.passedQuizzes[id] === true) passed[id] = true;
      }
    }
    return { passedQuizzes: passed };
  } catch {
    return { passedQuizzes: emptyPassed() };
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

export function markQuizPassed(id: QuizId): void {
  if (!state.passedQuizzes[id]) {
    state = {
      passedQuizzes: {
        ...state.passedQuizzes,
        [id]: true,
      },
    };
    saveState();
  }
}

export function resetAllQuizzes(): void {
  state = { passedQuizzes: emptyPassed() };
  saveState();
}

export function getPassedCount(): number {
  return ALL_QUIZ_IDS.filter((id) => state.passedQuizzes[id]).length;
}
