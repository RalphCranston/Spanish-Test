import * as THREE from 'three';
import type { QuizId } from '../state/progress';
import type { ShootTarget } from '../vr/slingshot';

export interface QuizController {
  id: QuizId;
  group: THREE.Group;
  start: () => void;
  stop: () => void;
  getShootTargets: () => ShootTarget[];
  getClickTargets: () => THREE.Object3D[];
  handleClick?: (obj: THREE.Object3D) => void;
  repeatPrompt: () => void;
  showHint: () => void;
  update: (dt: number) => void;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const GLUE_WORDS = new Set([
  'to',
  'the',
  'a',
  'an',
  'of',
  'in',
  'on',
  'at',
  'is',
  'it',
  'my',
  'and',
  'or',
  'for',
  'by',
  'from',
]);

/**
 * Masks English hint words with first & last letters only, e.g.
 * "to buy" -> "to b_y", "the window" -> "the w____w".
 */
export function formatHintMask(english: string): string {
  return english
    .split(/\s+/)
    .map((token) => {
      const m = /^([^A-Za-z0-9]*)([A-Za-z0-9]+)([^A-Za-z0-9]*)$/.exec(token);
      if (!m) return token;
      const [, pre, core, post] = m;
      if (GLUE_WORDS.has(core.toLowerCase())) return token;
      if (core.length <= 1) return token;
      if (core.length === 2) return `${pre}${core[0]}_${post}`;
      return `${pre}${core[0]}${'_'.repeat(core.length - 2)}${core[core.length - 1]}${post}`;
    })
    .join(' ');
}

/** Re-inserts a hinted item later in the queue so it must be answered without a hint. */
export function requeueLater<T>(queue: T[], item: T): void {
  if (queue.length <= 1) {
    queue.push(item);
    return;
  }
  const minIdx = Math.min(2, queue.length);
  const idx = minIdx + Math.floor(Math.random() * (queue.length - minIdx + 1));
  queue.splice(idx, 0, item);
}
