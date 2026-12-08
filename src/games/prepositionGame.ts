import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { shuffle, type QuizController } from './quizTypes';

type ZoneId =
  | 'encima'
  | 'debajo'
  | 'delante'
  | 'detras'
  | 'izquierda'
  | 'derecha'
  | 'entre'
  | 'en'
  | 'con'
  | 'sin'
  | 'cerca'
  | 'alli'
  | 'alla';

interface ZoneDef {
  id: ZoneId;
  pos: [number, number, number];
  size: [number, number, number];
  drop: [number, number, number];
  spanishFeedback: string;
}

interface PromptDef {
  spanish: string;
  accepted: ZoneId[];
}

// Teacher's desk (el escritorio) is at (0, 0, -1.85), top y = 0.785
const ZONES: ZoneDef[] = [
  {
    id: 'encima',
    pos: [0, 0.94, -1.85],
    size: [0.8, 0.24, 0.56],
    drop: [0, 0.815, -1.85],
    spanishFeedback: 'encima / sobre el escritorio',
  },
  {
    id: 'en',
    pos: [-0.42, 0.87, -1.68],
    size: [0.3, 0.16, 0.28],
    drop: [-0.42, 0.84, -1.68],
    spanishFeedback: 'en la caja',
  },
  {
    id: 'con',
    pos: [0.44, 0.87, -1.85],
    size: [0.3, 0.16, 0.34],
    drop: [0.42, 0.815, -1.85],
    spanishFeedback: 'con el lápiz',
  },
  {
    id: 'sin',
    pos: [-0.44, 0.87, -2.04],
    size: [0.3, 0.16, 0.28],
    drop: [-0.44, 0.815, -2.04],
    spanishFeedback: 'sin el lápiz',
  },
  {
    id: 'debajo',
    pos: [0, 0.3, -1.85],
    size: [0.85, 0.46, 0.54],
    drop: [0, 0.06, -1.85],
    spanishFeedback: 'debajo del escritorio',
  },
  {
    id: 'delante',
    pos: [0, 0.03, -1.05],
    size: [0.55, 0.04, 0.5],
    drop: [0, 0.06, -1.05],
    spanishFeedback: 'delante del escritorio',
  },
  {
    id: 'detras',
    pos: [0, 0.03, -2.65],
    size: [0.55, 0.04, 0.5],
    drop: [0, 0.06, -2.65],
    spanishFeedback: 'detrás del escritorio',
  },
  {
    id: 'izquierda',
    pos: [-1.18, 0.03, -1.85],
    size: [0.55, 0.04, 0.5],
    drop: [-1.18, 0.06, -1.85],
    spanishFeedback: 'a la izquierda del escritorio',
  },
  {
    id: 'entre',
    pos: [0.78, 0.03, -1.85],
    size: [0.45, 0.04, 0.48],
    drop: [0.78, 0.06, -1.85],
    spanishFeedback: 'entre el escritorio y la silla',
  },
  {
    id: 'derecha',
    pos: [1.95, 0.03, -1.85],
    size: [0.55, 0.04, 0.5],
    drop: [1.95, 0.06, -1.85],
    spanishFeedback: 'a la derecha de la silla',
  },
  {
    id: 'cerca',
    pos: [-1.05, 0.03, -1.05],
    size: [0.5, 0.04, 0.5],
    drop: [-1.05, 0.06, -1.05],
    spanishFeedback: 'cerca del escritorio',
  },
  {
    id: 'alli',
    pos: [2.15, 0.03, -0.75],
    size: [0.55, 0.04, 0.55],
    drop: [2.15, 0.06, -0.75],
    spanishFeedback: 'allí (medium distance)',
  },
  {
    id: 'alla',
    pos: [3.25, 0.03, 0.45],
    size: [0.6, 0.04, 0.6],
    drop: [3.25, 0.06, 0.45],
    spanishFeedback: 'allá / lejos del escritorio',
  },
];

// All 16 items from Preposiciones y adverbios (Vocabulario p. 76)
const PROMPTS: PromptDef[] = [
  { spanish: 'encima del escritorio', accepted: ['encima'] },
  { spanish: 'sobre el escritorio', accepted: ['encima'] },
  { spanish: 'debajo del escritorio', accepted: ['debajo'] },
  { spanish: 'delante del escritorio', accepted: ['delante'] },
  { spanish: 'detrás del escritorio', accepted: ['detras'] },
  { spanish: 'a la izquierda del escritorio', accepted: ['izquierda'] },
  { spanish: 'a la derecha de la silla', accepted: ['derecha'] },
  { spanish: 'entre el escritorio y la silla', accepted: ['entre'] },
  { spanish: 'al lado del escritorio', accepted: ['izquierda', 'entre'] },
  { spanish: 'en la caja del escritorio', accepted: ['en'] },
  { spanish: 'con el lápiz', accepted: ['con'] },
  { spanish: 'sin el lápiz', accepted: ['sin'] },
  { spanish: 'cerca del escritorio', accepted: ['cerca', 'delante', 'izquierda'] },
  { spanish: 'allí', accepted: ['alli'] },
  { spanish: 'allá', accepted: ['alla'] },
  { spanish: 'lejos del escritorio', accepted: ['alla'] },
];

const START_POS = new THREE.Vector3(0, 1.35, -1.15);

export function createPrepositionQuiz(
  hud: ChalkboardHudHandle,
  onComplete: () => void
): QuizController {
  const group = new THREE.Group();
  group.visible = false;

  // Reference chair beside desk for 'entre' & 'a la derecha de'
  const chair = new THREE.Group();
  chair.position.set(1.32, 0, -1.85);
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), chairMat);
  seat.position.y = 0.45;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.05), chairMat);
  back.position.set(0, 0.68, -0.2);
  chair.add(seat, back);
  for (const lx of [-0.18, 0.18]) {
    for (const lz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      leg.position.set(lx, 0.22, lz);
      chair.add(leg);
    }
  }
  group.add(chair);

  // Open box on desk front-left for 'en la caja'
  const boxGroup = new THREE.Group();
  boxGroup.position.set(-0.42, 0.79, -1.68);
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
  const boxFloor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.24), boxMat);
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.015), boxMat);
  wallN.position.set(0, 0.04, -0.11);
  const wallS = wallN.clone();
  wallS.position.z = 0.11;
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.08, 0.24), boxMat);
  wallW.position.set(-0.13, 0.04, 0);
  const wallE = wallW.clone();
  wallE.position.x = 0.13;
  boxGroup.add(boxFloor, wallN, wallS, wallW, wallE);
  group.add(boxGroup);

  // Yellow pencil on desk right side for 'con / sin el lápiz'
  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  pencil.position.set(0.54, 0.805, -1.85);
  pencil.rotation.z = Math.PI / 2;
  pencil.rotation.y = 0.3;
  group.add(pencil);

  // Movable book item
  const book = new THREE.Group();
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.045, 0.19),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 })
  );
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.032, 0.17),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3 })
  );
  pages.position.x = 0.012;
  book.add(cover, pages);
  book.position.copy(START_POS);
  group.add(book);

  // Target zones
  const zoneById = new Map<ZoneId, { def: ZoneDef; mesh: THREE.Mesh }>();
  const clickTargets: THREE.Object3D[] = [];
  for (const z of ZONES) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(z.size[0], z.size[1], z.size[2]), mat);
    mesh.position.set(z.pos[0], z.pos[1], z.pos[2]);
    mesh.userData.prepZoneId = z.id;
    group.add(mesh);
    clickTargets.push(mesh);
    zoneById.set(z.id, { def: z, mesh });
  }

  let active = false;
  let queue: PromptDef[] = [];
  let current: PromptDef | null = null;
  let advanceTimer = 0;
  let bobTime = 0;
  let animActive = false;
  let animElapsed = 0;
  let bookAtStart = true;
  const animFrom = new THREE.Vector3();
  const animTo = new THREE.Vector3();

  const resetZoneColors = () => {
    for (const { mesh } of zoneById.values()) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0x38bdf8);
      mat.opacity = 0.22;
    }
  };

  const promptSentence = (p: PromptDef) => `Pon el libro ${p.spanish}.`;

  const spawnNext = () => {
    resetZoneColors();
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('preposiciones');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 4 Passed!', 'All 16 prepositions & adverbs mastered!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    bookAtStart = true;
    animActive = false;
    book.position.copy(START_POS);
    hud.setPrompt(
      promptSentence(current),
      `Quiz 4: Preposiciones  ·  Remaining: ${queue.length + 1}/${PROMPTS.length}  ·  Click the space around the desk!`
    );
    speakSpanish(promptSentence(current));
  };

  return {
    id: 'preposiciones',
    group,
    start() {
      active = true;
      group.visible = true;
      advanceTimer = 0;
      queue = shuffle(PROMPTS);
      spawnNext();
    },
    stop() {
      active = false;
      group.visible = false;
      current = null;
      advanceTimer = 0;
    },
    repeatPrompt() {
      if (current) speakSpanish(promptSentence(current));
    },
    getShootTargets() {
      return [];
    },
    getClickTargets() {
      return active ? clickTargets : [];
    },
    handleClick(obj) {
      if (!active || !current || advanceTimer > 0) return;
      const zoneId = obj.userData.prepZoneId as ZoneId | undefined;
      if (!zoneId) return;
      const entry = zoneById.get(zoneId);
      if (!entry) return;

      bookAtStart = false;
      animFrom.copy(book.position);
      animTo.set(entry.def.drop[0], entry.def.drop[1], entry.def.drop[2]);
      animElapsed = 0;
      animActive = true;

      const mat = entry.mesh.material as THREE.MeshBasicMaterial;
      if (current.accepted.includes(zoneId)) {
        mat.color.setHex(0x22c55e);
        mat.opacity = 0.5;
        playChime('correct');
        hud.setPrompt(
          `✓ ¡Muy bien! El libro está ${current.spanish}.`,
          `Quiz 4: Preposiciones  ·  Remaining: ${queue.length}/${PROMPTS.length}`
        );
        speakSpanish(`El libro está ${current.spanish}`);
        advanceTimer = 1.65;
      } else {
        mat.color.setHex(0xef4444);
        mat.opacity = 0.42;
        playChime('wrong');
        hud.setPrompt(
          promptSentence(current),
          `✕ Eso es ${entry.def.spanishFeedback}. Try again!`
        );
      }
    },
    update(dt) {
      if (!active) return;
      bobTime += dt;

      if (animActive) {
        animElapsed += dt;
        const t = Math.min(1, animElapsed / 0.32);
        const smooth = t * (2 - t);
        book.position.lerpVectors(animFrom, animTo, smooth);
        if (t >= 1) animActive = false;
      } else if (bookAtStart) {
        book.position.y = START_POS.y + Math.sin(bobTime * 2.5) * 0.04;
        book.rotation.y = Math.sin(bobTime * 1.1) * 0.25;
      }

      if (advanceTimer > 0) {
        advanceTimer -= dt;
        if (advanceTimer <= 0) {
          advanceTimer = 0;
          spawnNext();
        }
      }
    },
  };
}
