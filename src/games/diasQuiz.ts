import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { ROOM_D } from '../scene/classroom';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { createCanvasTexture, drawWrappedText } from '../ui/canvasTexture';
import type { ShootTarget } from '../vr/slingshot';
import { shuffle, type QuizController } from './quizTypes';

interface DiaItem {
  id: string;
  spanish: string;
  english: string;
}

// All 11 items under "Los días de la semana" (Vocabulario p. 76)
const DIAS_ITEMS: DiaItem[] = [
  { id: 'cuando', spanish: '¿Cuándo?', english: 'When?' },
  { id: 'quedia', spanish: '¿Qué día es hoy?', english: 'What day is it?' },
  { id: 'hoyes', spanish: 'Hoy es...', english: 'Today is...' },
  { id: 'semana', spanish: 'la semana', english: 'week' },
  { id: 'lunes', spanish: 'lunes', english: 'Monday' },
  { id: 'martes', spanish: 'martes', english: 'Tuesday' },
  { id: 'miercoles', spanish: 'miércoles', english: 'Wednesday' },
  { id: 'jueves', spanish: 'jueves', english: 'Thursday' },
  { id: 'viernes', spanish: 'viernes', english: 'Friday' },
  { id: 'sabado', spanish: 'sábado', english: 'Saturday' },
  { id: 'domingo', spanish: 'domingo', english: 'Sunday' },
];

interface TileEntry {
  def: DiaItem;
  mesh: THREE.Mesh;
  alive: boolean;
}

export function createDiasQuiz(
  hud: ChalkboardHudHandle,
  onComplete: () => void
): QuizController {
  const group = new THREE.Group();
  group.visible = false;

  const boardZ = -ROOM_D / 2 + 0.1;

  const entries: TileEntry[] = DIAS_ITEMS.map((def) => {
    const tex = createCanvasTexture(
      {
        width: 320,
        height: 128,
        background: '#1e293b',
        borderColor: '#38bdf8',
        borderWidth: 6,
        radius: 18,
      },
      (ctx, w, h) => {
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 40px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawWrappedText(ctx, def.english, w / 2, h / 2, w - 36, 44, 2);
      }
    );
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.4, 0.03),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    group.add(mesh);
    return { def, mesh, alive: true };
  });

  // 4-4-3 layout on chalkboard
  const slots: Array<[number, number]> = [
    [-1.62, 2.38],
    [-0.54, 2.38],
    [0.54, 2.38],
    [1.62, 2.38],
    [-1.62, 1.82],
    [-0.54, 1.82],
    [0.54, 1.82],
    [1.62, 1.82],
    [-1.08, 1.26],
    [0, 1.26],
    [1.08, 1.26],
  ];

  let active = false;
  let queue: TileEntry[] = [];
  let current: TileEntry | null = null;

  const updateBanner = () => {
    if (!current) return;
    hud.setPrompt(
      `Dispara a: ${current.def.spanish}`,
      `Quiz 5: Los Días de la Semana  ·  Remaining: ${queue.length + 1}/${entries.length}`
    );
  };

  const advance = () => {
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('dias');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 5 Passed!', 'All 11 days & time phrases cleared!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    updateBanner();
    speakSpanish(current.def.spanish);
  };

  return {
    id: 'dias',
    group,
    start() {
      active = true;
      group.visible = true;
      const shuffledSlots = shuffle(slots);
      entries.forEach((e, idx) => {
        e.alive = true;
        e.mesh.visible = true;
        const [x, y] = shuffledSlots[idx];
        e.mesh.position.set(x, y, boardZ);
      });
      queue = shuffle(entries);
      advance();
    },
    stop() {
      active = false;
      group.visible = false;
      current = null;
    },
    repeatPrompt() {
      if (current) speakSpanish(current.def.spanish);
    },
    getShootTargets(): ShootTarget[] {
      if (!active) return [];
      return entries
        .filter((e) => e.alive)
        .map((e) => ({
          id: `dia:${e.def.id}`,
          mesh: e.mesh,
          onHit: () => {
            if (!current) return 'bounce';
            if (e.def.id === current.def.id) {
              e.alive = false;
              e.mesh.visible = false;
              advance();
              return 'explode';
            }
            speakSpanish(current.def.spanish);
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
