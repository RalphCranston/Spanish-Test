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
