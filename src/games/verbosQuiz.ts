import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { ROOM_D } from '../scene/classroom';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import type { ShootTarget } from '../vr/slingshot';
import { shuffle, type QuizController } from './quizTypes';

interface VerbCardDef {
  id: string;
  spanish: string;
  speak: string;
  // Exact pixel box in public/assets/verb-cards.jpg (768x1024)
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

const ROW_Y: Array<[number, number]> = [
  [41, 150],
  [200, 151],
  [360, 150],
  [519, 151],
  [678, 151],
  [838, 150],
];

const COL_X_6: Array<[number, number]> = [
  [29, 109],
  [149, 109],
  [269, 110],
  [389, 110],
  [510, 109],
  [630, 109],
];

const COL_X_3: Array<[number, number]> = [
  [209, 109],
  [330, 109],
  [449, 110],
];

function box(row: number, col: number): { sx: number; sy: number; sw: number; sh: number } {
  const [sy, sh] = ROW_Y[row];
  const [sx, sw] = row === 5 ? COL_X_3[col] : COL_X_6[col];
  return { sx, sy, sw, sh };
}

// All 32 verbs from Vocabulario p. 76 mapped 1-to-1 to their illustrated flashcard
const VERB_CARDS: VerbCardDef[] = [
  { id: 'bailar', spanish: 'bailar', speak: 'bailar', ...box(0, 0) },
  { id: 'buscar', spanish: 'buscar', speak: 'buscar', ...box(0, 1) },
  { id: 'caminar', spanish: 'caminar', speak: 'caminar', ...box(0, 2) },
  { id: 'cantar', spanish: 'cantar', speak: 'cantar', ...box(0, 3) },
  { id: 'cenar', spanish: 'cenar', speak: 'cenar', ...box(0, 4) },
  { id: 'comprar', spanish: 'comprar', speak: 'comprar', ...box(0, 5) },

  { id: 'contestar', spanish: 'contestar', speak: 'contestar', ...box(1, 0) },
  { id: 'conversar', spanish: 'conversar', speak: 'conversar', ...box(1, 1) },
  { id: 'desayunar', spanish: 'desayunar', speak: 'desayunar', ...box(1, 2) },
  { id: 'descansar', spanish: 'descansar', speak: 'descansar', ...box(1, 3) },
  { id: 'desear', spanish: 'desear', speak: 'desear', ...box(1, 4) },
  { id: 'dibujar', spanish: 'dibujar', speak: 'dibujar', ...box(1, 5) },

  { id: 'ensenar', spanish: 'enseñar', speak: 'enseñar', ...box(2, 0) },
  { id: 'escuchar', spanish: 'escuchar la radio / música', speak: 'escuchar la radio, escuchar música', ...box(2, 1) },
  { id: 'esperar', spanish: 'esperar', speak: 'esperar', ...box(2, 2) },
  { id: 'estar', spanish: 'estar', speak: 'estar', ...box(2, 3) },
  { id: 'estudiar', spanish: 'estudiar', speak: 'estudiar', ...box(2, 4) },
  { id: 'explicar', spanish: 'explicar', speak: 'explicar', ...box(2, 5) },

  { id: 'gustar', spanish: 'gustar', speak: 'gustar', ...box(3, 0) },
  { id: 'hablar', spanish: 'hablar', speak: 'hablar', ...box(3, 1) },
  { id: 'llegar', spanish: 'llegar', speak: 'llegar', ...box(3, 2) },
  { id: 'llevar', spanish: 'llevar', speak: 'llevar', ...box(3, 3) },
  { id: 'mirar', spanish: 'mirar', speak: 'mirar', ...box(3, 4) },
  { id: 'necesitar', spanish: 'necesitar', speak: 'necesitar', ...box(3, 5) },

  { id: 'practicar', spanish: 'practicar', speak: 'practicar', ...box(4, 0) },
  { id: 'preguntar', spanish: 'preguntar', speak: 'preguntar', ...box(4, 1) },
  { id: 'preparar', spanish: 'preparar', speak: 'preparar', ...box(4, 2) },
  { id: 'regresar', spanish: 'regresar', speak: 'regresar', ...box(4, 3) },
  { id: 'terminar', spanish: 'terminar', speak: 'terminar', ...box(4, 4) },
  // Card (5, 0) = drinking water for "tomar"
  { id: 'tomar', spanish: 'tomar', speak: 'tomar', ...box(5, 0) },
  { id: 'trabajar', spanish: 'trabajar', speak: 'trabajar', ...box(5, 1) },
  { id: 'viajar', spanish: 'viajar', speak: 'viajar', ...box(5, 2) },
];

interface CardEntry {
  def: VerbCardDef;
  mesh: THREE.Mesh;
  alive: boolean;
}

export function createVerbosQuiz(
  hud: ChalkboardHudHandle,
  onComplete: () => void
): QuizController {
  const group = new THREE.Group();
  group.visible = false;

  const boardZ = -ROOM_D / 2 + 0.095;
  const cols = 8;
  const rows = 4;
  const colSpacing = 0.56;
  const rowSpacing = 0.49;
  const cardGeom = new THREE.BoxGeometry(0.36, 0.45, 0.025);

  const entries: CardEntry[] = VERB_CARDS.map((def) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const mesh = new THREE.Mesh(cardGeom, mat);
    group.add(mesh);
    return { def, mesh, alive: true };
  });

  // Load verb-cards sprite sheet once and slice crisp per-card textures
  const img = new Image();
  img.src = './assets/verb-cards.jpg';
  img.onload = () => {
    entries.forEach(({ def, mesh }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 220;
      canvas.height = 300;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, def.sx, def.sy, def.sw, def.sh, 0, 0, canvas.width, canvas.height);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xffffff);
      mat.map = tex;
      mat.needsUpdate = true;
    });
  };

  const layoutRandomly = () => {
    const slots: Array<[number, number]> = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * colSpacing;
        const y = 2.55 - r * rowSpacing;
        slots.push([x, y]);
      }
    }
    const shuffledSlots = shuffle(slots);
    entries.forEach((e, idx) => {
      const [x, y] = shuffledSlots[idx];
      e.mesh.position.set(x, y, boardZ);
    });
  };

  let active = false;
  let queue: CardEntry[] = [];
  let current: CardEntry | null = null;

  const updateBanner = () => {
    if (!current) return;
    hud.setPrompt(
      `Dispara al verbo: ${current.def.spanish}`,
      `Quiz 3: Verbos  ·  Cards remaining: ${queue.length + 1}/${entries.length}`
    );
  };

  const advance = () => {
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('verbos');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 3 Passed!', 'All 32 verb flashcards destroyed!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    updateBanner();
    speakSpanish(current.def.speak);
  };

  return {
    id: 'verbos',
    group,
    start() {
      active = true;
      group.visible = true;
      layoutRandomly();
      for (const e of entries) {
        e.alive = true;
        e.mesh.visible = true;
      }
      queue = shuffle(entries);
      advance();
    },
    stop() {
      active = false;
      group.visible = false;
      current = null;
    },
    repeatPrompt() {
      if (current) speakSpanish(current.def.speak);
    },
    getShootTargets(): ShootTarget[] {
      if (!active) return [];
      return entries
        .filter((e) => e.alive)
        .map((e) => ({
          id: `verb:${e.def.id}`,
          mesh: e.mesh,
          onHit: () => {
            if (!current) return 'bounce';
            if (e.def.id === current.def.id) {
              e.alive = false;
              e.mesh.visible = false;
              advance();
              return 'explode';
            }
            speakSpanish(current.def.speak);
            return 'bounce';
          },
        }));
    },
    getClickTargets() {
      return [];
    },
    update() {},
  };
}
