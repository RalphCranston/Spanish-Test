import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { getProgress, recordPrepositionScore } from '../state/progress';
import { createCanvasTexture, drawWrappedText } from '../ui/canvasTexture';

type ZoneId =
  | 'encima'
  | 'debajo'
  | 'delante'
  | 'detras'
  | 'izquierda'
  | 'entre'
  | 'derecha'
  | 'lejos';

interface ZoneDef {
  id: ZoneId;
  pos: [number, number, number];
  size: [number, number, number];
  drop: [number, number, number];
  canonicalLabel: string;
}

interface PromptDef {
  spanish: string;
  english: string;
  accepted: ZoneId[];
}

interface MovableItemDef {
  id: 'libro' | 'mochila' | 'calculadora';
  spanish: string;
  spanishCap: string;
}

const ZONES: ZoneDef[] = [
  {
    id: 'encima',
    pos: [-0.6, 0.95, 0],
    size: [1.1, 0.3, 0.6],
    drop: [-0.6, 0.82, 0],
    canonicalLabel: 'encima de la mesa (on top of)',
  },
  {
    id: 'debajo',
    pos: [-0.6, 0.3, 0],
    size: [1.0, 0.5, 0.55],
    drop: [-0.6, 0.16, 0],
    canonicalLabel: 'debajo de la mesa (under)',
  },
  {
    id: 'delante',
    pos: [-0.6, 0.02, 0.75],
    size: [0.5, 0.03, 0.5],
    drop: [-0.6, 0.18, 0.75],
    canonicalLabel: 'delante de la mesa (in front of)',
  },
  {
    id: 'detras',
    pos: [-0.6, 0.02, -0.75],
    size: [0.5, 0.03, 0.5],
    drop: [-0.6, 0.18, -0.75],
    canonicalLabel: 'detrás de la mesa (behind)',
  },
  {
    id: 'izquierda',
    pos: [-1.55, 0.02, 0],
    size: [0.5, 0.03, 0.5],
    drop: [-1.55, 0.18, 0],
    canonicalLabel: 'a la izquierda de la mesa (to the left of)',
  },
  {
    id: 'entre',
    pos: [0, 0.02, 0],
    size: [0.5, 0.03, 0.5],
    drop: [0, 0.18, 0],
    canonicalLabel: 'entre la mesa y la silla (between)',
  },
  {
    id: 'derecha',
    pos: [1.35, 0.02, 0],
    size: [0.5, 0.03, 0.5],
    drop: [1.35, 0.18, 0],
    canonicalLabel: 'a la derecha de la silla (to the right of)',
  },
  {
    id: 'lejos',
    pos: [2.3, 0.02, -1.0],
    size: [0.5, 0.03, 0.5],
    drop: [2.3, 0.18, -1.0],
    canonicalLabel: 'lejos de la mesa (far from)',
  },
];

const PROMPTS: PromptDef[] = [
  { spanish: 'encima de la mesa', english: 'on top of the table', accepted: ['encima'] },
  { spanish: 'sobre la mesa', english: 'on the table', accepted: ['encima'] },
  { spanish: 'debajo de la mesa', english: 'under the table', accepted: ['debajo'] },
  { spanish: 'delante de la mesa', english: 'in front of the table', accepted: ['delante'] },
  { spanish: 'detrás de la mesa', english: 'behind the table', accepted: ['detras'] },
  { spanish: 'a la izquierda de la mesa', english: 'to the left of the table', accepted: ['izquierda'] },
  { spanish: 'entre la mesa y la silla', english: 'between the table and the chair', accepted: ['entre'] },
  { spanish: 'a la derecha de la silla', english: 'to the right of the chair', accepted: ['derecha'] },
  { spanish: 'al lado de la mesa', english: 'next to the table', accepted: ['izquierda', 'entre'] },
  { spanish: 'al lado de la silla', english: 'next to the chair', accepted: ['entre', 'derecha'] },
  { spanish: 'cerca de la silla', english: 'near the chair', accepted: ['entre', 'derecha'] },
  { spanish: 'lejos de la mesa', english: 'far from the table', accepted: ['lejos'] },
];

const ITEMS: MovableItemDef[] = [
  { id: 'libro', spanish: 'el libro', spanishCap: 'El libro' },
  { id: 'mochila', spanish: 'la mochila', spanishCap: 'La mochila' },
  { id: 'calculadora', spanish: 'la calculadora', spanishCap: 'La calculadora' },
];

const ROUND_LENGTH = 10;
const START_POS = new THREE.Vector3(0, 1.0, 0.9);

export interface PrepositionGameHandle {
  group: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  handleAction: (action: string) => boolean;
  update: (dt: number) => void;
}

function buildReferenceTable(): THREE.Group {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.3, roughness: 0.5 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.7), topMat);
  top.position.y = 0.72;
  g.add(top);

  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.7, 10), legMat);
      leg.position.set(lx, 0.35, lz);
      g.add(leg);
    }
  }
  return g;
}

function buildReferenceChair(): THREE.Group {
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), seatMat);
  seat.position.y = 0.45;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.05), seatMat);
  back.position.set(0, 0.7, -0.21);
  g.add(seat, back);

  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.19, 0.19]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), legMat);
      leg.position.set(lx, 0.22, lz);
      g.add(leg);
    }
  }
  return g;
}

function buildFloatingLabel(text: string): THREE.Mesh {
  const tex = createCanvasTexture(
    { width: 256, height: 72, background: '#0f172a', borderColor: '#fbbf24', borderWidth: 4, radius: 14 },
    (ctx, w, h) => {
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2);
    }
  );
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.14),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
}

function buildItemMesh(id: MovableItemDef['id']): THREE.Group {
  const g = new THREE.Group();
  if (id === 'libro') {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 })
    );
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.036, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 })
    );
    pages.position.x = 0.014;
    g.add(cover, pages);
  } else if (id === 'mochila') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 })
    );
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.18, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 })
    );
    pocket.position.set(0, -0.05, 0.1);
    g.add(bag, pocket);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.03, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.01, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.3 })
    );
    screen.position.set(0, 0.016, -0.055);
    g.add(body, screen);
  }
  return g;
}

export function createPrepositionGame(): PrepositionGameHandle {
  const group = new THREE.Group();
  group.position.set(1.4, 0, 0.6);

  const interactiveMeshes: THREE.Object3D[] = [];

  // Reference furniture (visual only — NOT in interactiveMeshes)
  const table = buildReferenceTable();
  table.position.set(-0.6, 0, 0);
  group.add(table);

  const tableLabel = buildFloatingLabel('la mesa');
  tableLabel.position.set(-0.6, 1.24, 0);
  group.add(tableLabel);

  const chair = buildReferenceChair();
  chair.position.set(0.6, 0, 0);
  group.add(chair);

  const chairLabel = buildFloatingLabel('la silla');
  chairLabel.position.set(0.6, 1.12, 0);
  group.add(chairLabel);

  // Target zones
  const zoneById = new Map<ZoneId, { def: ZoneDef; mesh: THREE.Mesh }>();
  for (const z of ZONES) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(z.size[0], z.size[1], z.size[2]), mat);
    mesh.position.set(z.pos[0], z.pos[1], z.pos[2]);
    mesh.userData.uiAction = `prep-zone:${z.id}`;
    group.add(mesh);
    interactiveMeshes.push(mesh);
    zoneById.set(z.id, { def: z, mesh });
  }

  // Movable items (visual only — NOT in interactiveMeshes)
  const itemMeshes = new Map<MovableItemDef['id'], THREE.Group>();
  for (const item of ITEMS) {
    const m = buildItemMesh(item.id);
    m.visible = false;
    m.position.copy(START_POS);
    group.add(m);
    itemMeshes.set(item.id, m);
  }

  // Banner
  let bannerTex: THREE.CanvasTexture | null = null;
  const bannerMat = new THREE.MeshBasicMaterial({ transparent: true });
  const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.55), bannerMat);
  bannerMesh.position.set(0, 2.0, -1.1);
  group.add(bannerMesh);

  // 3D Buttons under banner
  const makeButton = (label: string, action: string, x: number, bg: string) => {
    const tex = createCanvasTexture(
      { width: 256, height: 84, background: bg, borderColor: '#f8fafc', borderWidth: 4, radius: 16 },
      (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h / 2);
      }
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.15),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.position.set(x, 1.6, -1.1);
    mesh.userData.uiAction = action;
    group.add(mesh);
    interactiveMeshes.push(mesh);
  };

  makeButton('▶ Empezar', 'prep-start', -0.56, '#15803d');
  makeButton('🔊 Escuchar', 'prep-listen', 0, '#0284c7');
  makeButton('💡 Pista', 'prep-hint', 0.56, '#b45309');

  // Round state
  let phase: 'idle' | 'playing' | 'done' = 'idle';
  let queue: PromptDef[] = [];
  let promptIndex = 0;
  let currentPrompt: PromptDef | null = null;
  let currentItem: MovableItemDef = ITEMS[0];
  let score = 0;
  let streak = 0;
  let missedCurrent = false;
  let feedback = '';
  let feedbackKind: 'neutral' | 'ok' | 'bad' = 'neutral';
  let advanceTimer = 0;

  // Item lerp animation state
  let animElapsed = 0;
  let animDuration = 0.35;
  let animActive = false;
  const animFrom = new THREE.Vector3();
  const animTo = new THREE.Vector3();
  let bobTime = 0;
  let itemAtStart = true;

  const setActiveItemVisibility = () => {
    for (const [id, mesh] of itemMeshes) {
      mesh.visible = phase === 'playing' && id === currentItem.id;
    }
  };

  const resetZoneColors = () => {
    for (const { mesh } of zoneById.values()) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0x38bdf8);
      mat.opacity = 0.18;
    }
  };

  const renderBanner = () => {
    if (bannerTex) bannerTex.dispose();
    const best = getProgress().prepositionBest;

    bannerTex = createCanvasTexture(
      { width: 960, height: 280, background: '#0f172a', borderColor: '#38bdf8', borderWidth: 8, radius: 22 },
      (ctx, w) => {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (phase === 'idle') {
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 38px system-ui, sans-serif';
          ctx.fillText('¿Dónde está? — Preposiciones', w / 2, 72);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = '28px system-ui, sans-serif';
          ctx.fillText('Press ▶ Empezar, then click where the item goes!', w / 2, 142);

          ctx.fillStyle = '#94a3b8';
          ctx.font = '24px system-ui, sans-serif';
          ctx.fillText(`Best Score: ${best}/${ROUND_LENGTH}`, w / 2, 212);
          return;
        }

        if (phase === 'done') {
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 46px system-ui, sans-serif';
          ctx.fillText(`¡Terminado! Score: ${score}/${ROUND_LENGTH}`, w / 2, 84);

          ctx.fillStyle = '#fde68a';
          ctx.font = '28px system-ui, sans-serif';
          ctx.fillText(`Best Score: ${best}/${ROUND_LENGTH}  ·  Press ▶ Empezar to play again`, w / 2, 168);
          return;
        }

        // Playing
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.fillText(
          `Question ${promptIndex + 1}/${ROUND_LENGTH}  ·  Score: ${score}  ·  Streak: ${streak}`,
          w / 2,
          42
        );

        const sentence = currentPrompt ? `Pon ${currentItem.spanish} ${currentPrompt.spanish}.` : '';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 38px system-ui, sans-serif';
        drawWrappedText(ctx, sentence, w / 2, 124, w - 70, 44, 2);

        if (feedback) {
          ctx.fillStyle =
            feedbackKind === 'ok' ? '#4ade80' : feedbackKind === 'bad' ? '#fca5a5' : '#fde68a';
          ctx.font = '600 26px system-ui, sans-serif';
          drawWrappedText(ctx, feedback, w / 2, 224, w - 70, 32, 2);
        }
      }
    );

    bannerMat.map = bannerTex;
    bannerMat.needsUpdate = true;
  };

  const spawnNextPrompt = () => {
    resetZoneColors();
    if (promptIndex >= queue.length) {
      phase = 'done';
      setActiveItemVisibility();
      recordPrepositionScore(score);
      playChime('correct');
      renderBanner();
      return;
    }

    currentPrompt = queue[promptIndex];
    currentItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    missedCurrent = false;
    feedback = '';
    feedbackKind = 'neutral';
    itemAtStart = true;
    animActive = false;

    setActiveItemVisibility();
    const mesh = itemMeshes.get(currentItem.id);
    if (mesh) mesh.position.copy(START_POS);

    renderBanner();
    speakSpanish(`Pon ${currentItem.spanish} ${currentPrompt.spanish}`);
  };

  const startRound = () => {
    const shuffled = [...PROMPTS].sort(() => Math.random() - 0.5);
    queue = shuffled.slice(0, ROUND_LENGTH);
    phase = 'playing';
    promptIndex = 0;
    score = 0;
    streak = 0;
    advanceTimer = 0;
    playChime('select');
    spawnNextPrompt();
  };

  const animateItemTo = (target: [number, number, number]) => {
    const mesh = itemMeshes.get(currentItem.id);
    if (!mesh) return;
    itemAtStart = false;
    animFrom.copy(mesh.position);
    animTo.set(target[0], target[1], target[2]);
    animElapsed = 0;
    animDuration = 0.35;
    animActive = true;
  };

  const handleZoneClick = (zoneId: ZoneId) => {
    if (phase !== 'playing' || !currentPrompt || advanceTimer > 0) return;
    const entry = zoneById.get(zoneId);
    if (!entry) return;

    animateItemTo(entry.def.drop);

    const isCorrect = currentPrompt.accepted.includes(zoneId);
    const mat = entry.mesh.material as THREE.MeshBasicMaterial;

    if (isCorrect) {
      mat.color.setHex(0x22c55e);
      mat.opacity = 0.45;
      if (!missedCurrent) score += 1;
      streak += 1;
      feedback = `✓ ¡Muy bien! = ${currentPrompt.english}`;
      feedbackKind = 'ok';
      playChime('correct');
      speakSpanish(`${currentItem.spanishCap} está ${currentPrompt.spanish}`);
      advanceTimer = 1.8;
      renderBanner();
    } else {
      mat.color.setHex(0xef4444);
      mat.opacity = 0.38;
      missedCurrent = true;
      streak = 0;
      feedback = `✕ Eso es ${entry.def.canonicalLabel}. Try again!`;
      feedbackKind = 'bad';
      playChime('wrong');
      renderBanner();
    }
  };

  renderBanner();

  return {
    group,
    interactiveMeshes,
    handleAction(action) {
      if (!action.startsWith('prep-')) return false;

      if (action === 'prep-start') {
        startRound();
        return true;
      }
      if (action === 'prep-listen') {
        if (phase === 'playing' && currentPrompt) {
          speakSpanish(`Pon ${currentItem.spanish} ${currentPrompt.spanish}`);
        } else {
          speakSpanish('¿Dónde está?');
        }
        return true;
      }
      if (action === 'prep-hint') {
        if (phase === 'playing' && currentPrompt && advanceTimer <= 0) {
          feedback = `💡 Hint: ${currentPrompt.english}`;
          feedbackKind = 'neutral';
          playChime('select');
          renderBanner();
        }
        return true;
      }
      if (action.startsWith('prep-zone:')) {
        const zoneId = action.slice('prep-zone:'.length) as ZoneId;
        handleZoneClick(zoneId);
        return true;
      }
      return false;
    },
    update(dt) {
      bobTime += dt;
      const activeMesh = phase === 'playing' ? itemMeshes.get(currentItem.id) : undefined;

      if (activeMesh) {
        if (animActive) {
          animElapsed += dt;
          const t = Math.min(1, animElapsed / animDuration);
          const smooth = t * (2 - t);
          activeMesh.position.lerpVectors(animFrom, animTo, smooth);
          if (t >= 1) animActive = false;
        } else if (itemAtStart) {
          activeMesh.position.y = START_POS.y + Math.sin(bobTime * 2.4) * 0.04;
          activeMesh.rotation.y = Math.sin(bobTime * 1.1) * 0.25;
        }
      }

      if (advanceTimer > 0) {
        advanceTimer -= dt;
        if (advanceTimer <= 0) {
          advanceTimer = 0;
          promptIndex += 1;
          spawnNextPrompt();
        }
      }
    },
  };
}
