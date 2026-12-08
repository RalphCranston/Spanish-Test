import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { ROOM_D } from '../scene/classroom';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { createCanvasTexture, drawWrappedText } from '../ui/canvasTexture';
import type { ShootTarget } from '../vr/slingshot';
import { formatHintMask, requeueLater, shuffle, type QuizController } from './quizTypes';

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
  respawnTimer: number;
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
    return { def, mesh, alive: true, respawnTimer: 0 };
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
  let usedHint = false;
  let clearedCount = 0;

  const updateBanner = (hintLine?: string) => {
    if (!current) return;
    const sub =
      hintLine ?? `Quiz 5: Los Días de la Semana  ·  Cleared: ${clearedCount}/${entries.length}`;
    hud.setPrompt(`Dispara a: ${current.def.spanish}`, sub);
  };

  const advance = () => {
    usedHint = false;
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('dias');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 5 Passed!', 'All 11 days & time phrases mastered!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    if (current.respawnTimer > 0) {
      current.respawnTimer = 0;
      current.mesh.visible = true;
    }
    updateBanner();
    speakSpanish(current.def.spanish, `dia:${current.def.id}`);
  };

  return {
    id: 'dias',
    group,
    start() {
      active = true;
      group.visible = true;
      clearedCount = 0;
      usedHint = false;
      const shuffledSlots = shuffle(slots);
      entries.forEach((e, idx) => {
        e.alive = true;
        e.respawnTimer = 0;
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
      if (current) speakSpanish(current.def.spanish, `dia:${current.def.id}`);
    },
    showHint() {
      if (!active || !current) return;
      usedHint = true;
      playChime('select');
      updateBanner(`💡 Hint: ${formatHintMask(current.def.english)}  (Answer without hint later to clear!)`);
    },
    getShootTargets(): ShootTarget[] {
      if (!active) return [];
      return entries
        .filter((e) => e.alive && e.mesh.visible)
        .map((e) => ({
          id: `dia:${e.def.id}`,
          mesh: e.mesh,
          onHit: () => {
            if (!current) return 'bounce';
            if (e.def.id === current.def.id) {
              e.mesh.visible = false;
              if (usedHint) {
                e.respawnTimer = 1.6;
                requeueLater(queue, e);
              } else {
                e.alive = false;
                clearedCount += 1;
              }
              advance();
              return 'explode';
            }
            speakSpanish(current.def.spanish, `dia:${current.def.id}`);
            return 'bounce';
          },
        }));
    },
    getClickTargets() {
      return [];
    },
    update(dt) {
      if (!active) return;
      for (const e of entries) {
        if (e.respawnTimer > 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.respawnTimer = 0;
            e.mesh.visible = true;
          }
        }
      }
    },
  };
}
