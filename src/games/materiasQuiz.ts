import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { createCanvasTexture, drawWrappedText } from '../ui/canvasTexture';
import { formatHintMask, requeueLater, shuffle, type QuizController } from './quizTypes';

interface MateriaDef {
  id: string;
  spanish: string;
  english: string;
  color: number;
}

const MATERIAS: MateriaDef[] = [
  { id: 'arqueologia', spanish: 'la arqueología', english: 'Archeology', color: 0xb45309 },
  { id: 'arte', spanish: 'el arte', english: 'Art', color: 0xe11d48 },
  { id: 'biologia', spanish: 'la biología', english: 'Biology', color: 0x16a34a },
  { id: 'ciencias', spanish: 'las ciencias', english: 'Sciences', color: 0x059669 },
  { id: 'computacion', spanish: 'la computación', english: 'Computer Science', color: 0x2563eb },
  { id: 'contabilidad', spanish: 'la contabilidad', english: 'Accounting', color: 0x475569 },
  { id: 'economia', spanish: 'la economía', english: 'Economics', color: 0x0f766e },
  { id: 'espanol', spanish: 'el español', english: 'Spanish', color: 0xdc2626 },
  { id: 'fisica', spanish: 'la física', english: 'Physics', color: 0x4f46e5 },
  { id: 'geografia', spanish: 'la geografía', english: 'Geography', color: 0x0284c7 },
  { id: 'historia', spanish: 'la historia', english: 'History', color: 0x92400e },
  { id: 'humanidades', spanish: 'las humanidades', english: 'Humanities', color: 0x9333ea },
  { id: 'ingles', spanish: 'el inglés', english: 'English', color: 0x1d4ed8 },
  { id: 'lenguas', spanish: 'las lenguas extranjeras', english: 'Foreign Languages', color: 0x7c3aed },
  { id: 'literatura', spanish: 'la literatura', english: 'Literature', color: 0xbe123c },
  { id: 'matematicas', spanish: 'las matemáticas', english: 'Mathematics', color: 0xd97706 },
  { id: 'musica', spanish: 'la música', english: 'Music', color: 0xdb2777 },
  { id: 'periodismo', spanish: 'el periodismo', english: 'Journalism', color: 0x334155 },
  { id: 'psicologia', spanish: 'la psicología', english: 'Psychology', color: 0x6d28d9 },
  { id: 'quimica', spanish: 'la química', english: 'Chemistry', color: 0x0891b2 },
  { id: 'sociologia', spanish: 'la sociología', english: 'Sociology', color: 0x65a30d },
];

// Scattered spots around the classroom (shelves, student table, floor rug/sides)
const SCATTER_SPOTS: Array<[number, number, number, number]> = [
  // Left shelf (y = 0.945)
  [-4.42, 0.945, -2.75, 1.4],
  [-4.42, 0.945, -2.15, 1.65],
  [-4.42, 0.945, -1.55, 1.5],
  [-4.42, 0.945, -0.95, 1.7],
  [-4.42, 0.945, -0.35, 1.45],
  [-4.42, 0.945, 0.35, 1.6],
  [-4.42, 0.945, 1.05, 1.5],
  // Right shelf (y = 0.945)
  [4.42, 0.945, -2.65, -1.5],
  [4.42, 0.945, -2.0, -1.7],
  [4.42, 0.945, -1.35, -1.45],
  [4.42, 0.945, -0.7, -1.6],
  [4.42, 0.945, -0.15, -1.5],
  // Student table (y = 0.765)
  [-2.75, 0.765, 0.65, 0.2],
  [-2.35, 0.765, 0.65, -0.15],
  [-1.95, 0.765, 0.68, 0.3],
  [-2.7, 0.765, 1.04, -0.25],
  [-2.25, 0.765, 1.04, 0.1],
  [-1.9, 0.765, 1.04, -0.1],
  // Front/side spots on low stools/floor
  [2.35, 0.02, 0.45, -0.35],
  [2.75, 0.02, 0.85, -0.6],
  [2.15, 0.02, 1.25, -0.2],
];

interface BookEntry {
  def: MateriaDef;
  mesh: THREE.Group;
  hitMesh: THREE.Mesh;
  homePos: THREE.Vector3;
  homeRotY: number;
  placed: boolean;
  shakeTimer: number;
  returnTimer: number;
}

const BOOK_THICKNESS = 0.026;

function makeBook(def: MateriaDef): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const g = new THREE.Group();
  const spineHex = `#${def.color.toString(16).padStart(6, '0')}`;

  const coverTex = createCanvasTexture(
    {
      width: 256,
      height: 320,
      background: spineHex,
      borderColor: '#fef3c7',
      borderWidth: 8,
      radius: 12,
    },
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawWrappedText(ctx, def.english, w / 2, h / 2, w - 36, 40, 3);
    }
  );

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, BOOK_THICKNESS * 0.82, 0.31),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 })
  );
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, BOOK_THICKNESS, 0.32),
    [
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.7 }),
    ]
  );
  pages.position.x = 0.008;
  g.add(pages, cover);

  return { group: g, hitMesh: cover };
}

export function createMateriasQuiz(
  hud: ChalkboardHudHandle,
  deskTopCenter: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  onComplete: () => void
): QuizController {
  const group = new THREE.Group();
  group.visible = false;

  const entries: BookEntry[] = MATERIAS.map((def, i) => {
    const { group: mesh, hitMesh } = makeBook(def);
    const spot = SCATTER_SPOTS[i % SCATTER_SPOTS.length];
    const homePos = new THREE.Vector3(spot[0], spot[1], spot[2]);
    mesh.position.copy(homePos);
    mesh.rotation.y = spot[3];
    hitMesh.userData.materiaId = def.id;
    group.add(mesh);
    return {
      def,
      mesh,
      hitMesh,
      homePos,
      homeRotY: spot[3],
      placed: false,
      shakeTimer: 0,
      returnTimer: 0,
    };
  });

  // Glowing stack drop zone on teacher's desk
  const stackTarget = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.42),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    })
  );
  stackTarget.position.set(deskTopCenter.x, deskTopCenter.y + 0.07, deskTopCenter.z);
  stackTarget.userData.stackDrop = true;
  stackTarget.visible = false;
  group.add(stackTarget);

  let active = false;
  let queue: BookEntry[] = [];
  let currentTarget: BookEntry | null = null;
  let heldBook: BookEntry | null = null;
  let placedCount = 0;
  let usedHint = false;

  const promptFor = (entry: BookEntry): string => {
    const subjectOnly = entry.def.spanish.replace(/^(el|la|los|las)\s+/i, '');
    return placedCount === 0
      ? `Pon el libro de ${subjectOnly} en mi escritorio.`
      : `Pon el libro de ${subjectOnly} encima de ese.`;
  };

  const updateBanner = (hintLine?: string) => {
    if (!currentTarget) return;
    const line = promptFor(currentTarget);
    const sub =
      hintLine ??
      (heldBook
        ? `Holding: ${heldBook.def.english} — Click the glowing pad on the teacher's desk!`
        : `Quiz 2: Las Materias  ·  Stacked: ${placedCount}/${entries.length}`);
    hud.setPrompt(line, sub);
  };

  const advance = () => {
    usedHint = false;
    heldBook = null;
    stackTarget.visible = false;
    currentTarget = queue.shift() ?? null;
    if (!currentTarget) {
      markQuizPassed('las-materias');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 2 Passed!', 'All 21 subject books stacked on the desk!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    if (currentTarget.returnTimer > 0) {
      currentTarget.returnTimer = 0;
      currentTarget.placed = false;
      currentTarget.mesh.position.copy(currentTarget.homePos);
      currentTarget.mesh.rotation.set(0, currentTarget.homeRotY, 0);
    }
    updateBanner();
    speakSpanish(promptFor(currentTarget), `mat:${currentTarget.def.id}`);
  };

  const tempPos = new THREE.Vector3();
  const tempDir = new THREE.Vector3();

  return {
    id: 'las-materias',
    group,
    start() {
      active = true;
      group.visible = true;
      placedCount = 0;
      heldBook = null;
      usedHint = false;
      const shuffledSpots = shuffle(SCATTER_SPOTS);
      entries.forEach((e, idx) => {
        const s = shuffledSpots[idx];
        e.homePos.set(s[0], s[1], s[2]);
        e.homeRotY = s[3];
        e.mesh.position.copy(e.homePos);
        e.mesh.rotation.set(0, e.homeRotY, 0);
        e.placed = false;
        e.shakeTimer = 0;
        e.returnTimer = 0;
      });
      queue = shuffle(entries);
      advance();
    },
    stop() {
      active = false;
      group.visible = false;
      heldBook = null;
      currentTarget = null;
      stackTarget.visible = false;
    },
    repeatPrompt() {
      if (currentTarget) speakSpanish(promptFor(currentTarget), `mat:${currentTarget.def.id}`);
    },
    showHint() {
      if (!active || !currentTarget) return;
      usedHint = true;
      playChime('select');
      updateBanner(`💡 Hint: ${formatHintMask(currentTarget.def.english)}  (Answer without hint later to keep stacked!)`);
    },
    getShootTargets() {
      return [];
    },
    getClickTargets() {
      if (!active) return [];
      const targets: THREE.Object3D[] = entries
        .filter((e) => !e.placed && e !== heldBook)
        .map((e) => e.hitMesh);
      if (heldBook) targets.push(stackTarget);
      return targets;
    },
    handleClick(obj) {
      if (!active || !currentTarget) return;

      if (obj.userData.stackDrop && heldBook) {
        heldBook.mesh.position.set(
          deskTopCenter.x + (Math.random() - 0.5) * 0.015,
          deskTopCenter.y + BOOK_THICKNESS * 0.5 + placedCount * BOOK_THICKNESS,
          deskTopCenter.z + (Math.random() - 0.5) * 0.015
        );
        heldBook.mesh.rotation.set(0, (Math.random() - 0.5) * 0.14, 0);
        heldBook.placed = true;
        if (usedHint) {
          heldBook.returnTimer = 1.1;
          requeueLater(queue, heldBook);
        } else {
          placedCount += 1;
        }
        playChime('place');
        advance();
        return;
      }

      const matId = obj.userData.materiaId as string | undefined;
      if (!matId || heldBook) return;

      const clicked = entries.find((e) => e.def.id === matId);
      if (!clicked || clicked.placed) return;

      if (clicked.def.id === currentTarget.def.id) {
        heldBook = clicked;
        playChime('pickup');
        stackTarget.position.y = deskTopCenter.y + placedCount * BOOK_THICKNESS + 0.07;
        stackTarget.visible = true;
        updateBanner();
      } else {
        clicked.shakeTimer = 0.45;
        playChime('wrong');
        speakSpanish(promptFor(currentTarget), `mat:${currentTarget.def.id}`);
      }
    },
    update(dt) {
      if (!active) return;

      // Float held book smoothly in front of camera
      if (heldBook) {
        camera.getWorldPosition(tempPos);
        camera.getWorldDirection(tempDir);
        const holdPos = tempPos.addScaledVector(tempDir, 0.72);
        holdPos.y -= 0.14;
        heldBook.mesh.position.lerp(holdPos, Math.min(1, dt * 14));
        heldBook.mesh.lookAt(camera.getWorldPosition(new THREE.Vector3()));
        heldBook.mesh.rotateX(0.45);
      }

      // Wrong-pick shake animation + hinted book return to shelf
      for (const e of entries) {
        if (e.shakeTimer > 0) {
          e.shakeTimer = Math.max(0, e.shakeTimer - dt);
          e.mesh.position.x = e.homePos.x + Math.sin(e.shakeTimer * 40) * 0.035;
          if (e.shakeTimer === 0) {
            e.mesh.position.x = e.homePos.x;
          }
        }
        if (e.returnTimer > 0) {
          e.returnTimer -= dt;
          if (e.returnTimer <= 0) {
            e.returnTimer = 0;
            e.placed = false;
            e.mesh.position.copy(e.homePos);
            e.mesh.rotation.set(0, e.homeRotY, 0);
          }
        }
      }
    },
  };
}
