import * as THREE from 'three';
import { LOCUS_OBJECTS, type LocusObjectDef } from '../data/curriculum';
import { playChime, speakSpanish } from '../audio/speech';
import { markLocusDiscovered, recordStreak } from '../state/progress';
import { createCanvasTexture, drawRoundedRect, drawWrappedText } from './canvasTexture';

export type GameMode = 'explore' | 'quiz';

export interface LocusPanelHandle {
  group: THREE.Group;
  quizBanner: THREE.Mesh;
  interactiveMeshes: THREE.Object3D[];
  showLocus: (def: LocusObjectDef, anchorWorld: THREE.Vector3) => void;
  hideLocus: () => void;
  setMode: (mode: GameMode) => void;
  getMode: () => GameMode;
  handleLocusSelected: (def: LocusObjectDef, anchorWorld: THREE.Vector3, onMarkFound: (id: string, found: boolean) => void) => void;
  handleButtonAction: (action: string) => void;
  update: (cameraWorldPos: THREE.Vector3) => void;
}

function genderColors(gender: LocusObjectDef['gender']): { badge: string; label: string; border: string } {
  if (gender === 'm') return { badge: '#2563eb', label: 'MASCULINO (el)', border: '#60a5fa' };
  if (gender === 'f') return { badge: '#e11d48', label: 'FEMENINO (la)', border: '#fb7185' };
  return { badge: '#7c3aed', label: 'MASC / FEM', border: '#a78bfa' };
}

export function createLocusPanel(): LocusPanelHandle {
  const group = new THREE.Group();
  group.visible = false;

  const interactiveMeshes: THREE.Object3D[] = [];
  let currentDef: LocusObjectDef | null = null;
  let currentTex: THREE.CanvasTexture | null = null;

  const cardMat = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide });
  const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.66), cardMat);
  group.add(cardMesh);

  // Listen & Close hit buttons attached below the floating card
  const makeBtn = (label: string, action: string, x: number, bg: string) => {
    const tex = createCanvasTexture(
      { width: 256, height: 84, background: bg, borderColor: '#f8fafc', borderWidth: 4, radius: 18 },
      (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h / 2);
      }
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.14),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.position.set(x, -0.43, 0.01);
    mesh.userData.uiAction = action;
    group.add(mesh);
    interactiveMeshes.push(mesh);
  };

  makeBtn('🔊 Listen', 'locus-speak', -0.24, '#0284c7');
  makeBtn('✕ Close', 'locus-close', 0.24, '#475569');

  // Quiz mode banner (mounted above chalkboard)
  let quizTex: THREE.CanvasTexture | null = null;
  const quizMat = new THREE.MeshBasicMaterial({ transparent: true });
  const quizBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.56), quizMat);
  quizBanner.position.set(-0.6, 2.7, -3.15);
  quizBanner.visible = false;

  let mode: GameMode = 'explore';
  let quizQueue: LocusObjectDef[] = [];
  let quizTarget: LocusObjectDef | null = null;
  let quizScore = 0;
  let quizStreak = 0;
  let quizFeedback = '';

  const renderCard = (def: LocusObjectDef) => {
    const colors = genderColors(def.gender);
    if (currentTex) currentTex.dispose();
    currentTex = createCanvasTexture(
      { width: 768, height: 432, background: '#0f172a', borderColor: colors.border, borderWidth: 8, radius: 28 },
      (ctx, w, h) => {
        drawRoundedRect(ctx, 28, 24, 240, 44, 14);
        ctx.fillStyle = colors.badge;
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(colors.label, 148, 47);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 58px system-ui, sans-serif';
        ctx.fillText(def.spanish, w / 2, 138);

        ctx.fillStyle = '#fde68a';
        ctx.font = '600 40px system-ui, sans-serif';
        ctx.fillText(def.english, w / 2, 224);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '26px system-ui, sans-serif';
        drawWrappedText(ctx, def.hint, w / 2, h - 86, w - 80, 34, 2);
      }
    );
    cardMat.map = currentTex;
    cardMat.needsUpdate = true;
  };

  const renderQuizBanner = () => {
    if (quizTex) quizTex.dispose();
    const prompt = quizTarget
      ? `Encuentra: "${quizTarget.spanish}" (${quizTarget.english})`
      : '¡Excelente! You found all 16 objects!';
    quizTex = createCanvasTexture(
      { width: 1024, height: 240, background: '#1e1b4b', borderColor: '#fbbf24', borderWidth: 8, radius: 24 },
      (ctx, w) => {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`LOCI QUIZ  ·  Score: ${quizScore}/${LOCUS_OBJECTS.length}  ·  Streak: ${quizStreak}`, w / 2, 46);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px system-ui, sans-serif';
        ctx.fillText(prompt, w / 2, 122);

        if (quizFeedback) {
          ctx.fillStyle = quizFeedback.startsWith('✓') ? '#4ade80' : '#fca5a5';
          ctx.font = '600 28px system-ui, sans-serif';
          ctx.fillText(quizFeedback, w / 2, 190);
        }
      }
    );
    quizMat.map = quizTex;
    quizMat.needsUpdate = true;
  };

  const nextQuizQuestion = () => {
    if (quizQueue.length === 0) {
      quizTarget = null;
      quizFeedback = '✓ ¡Completado! Switch to Explore or restart Quiz.';
      renderQuizBanner();
      return;
    }
    quizTarget = quizQueue.shift() ?? null;
    if (quizTarget) speakSpanish(quizTarget.spanish);
    renderQuizBanner();
  };

  const startQuiz = () => {
    quizQueue = [...LOCUS_OBJECTS].sort(() => Math.random() - 0.5);
    quizScore = 0;
    quizStreak = 0;
    quizFeedback = 'Point and click the matching object in the room!';
    nextQuizQuestion();
  };

  return {
    group,
    quizBanner,
    interactiveMeshes,
    showLocus(def, anchorWorld) {
      currentDef = def;
      renderCard(def);
      group.position.copy(anchorWorld);
      group.visible = true;
    },
    hideLocus() {
      group.visible = false;
      currentDef = null;
    },
    setMode(nextMode) {
      mode = nextMode;
      if (mode === 'quiz') {
        group.visible = false;
        quizBanner.visible = true;
        startQuiz();
      } else {
        quizBanner.visible = false;
      }
    },
    getMode() {
      return mode;
    },
    handleLocusSelected(def, anchorWorld, onMarkFound) {
      markLocusDiscovered(def.id);

      if (mode === 'explore') {
        playChime('select');
        this.showLocus(def, anchorWorld);
        speakSpanish(def.spanish);
        return;
      }

      // Quiz mode
      if (!quizTarget) return;
      if (def.id === quizTarget.id) {
        quizScore += 1;
        quizStreak += 1;
        recordStreak(quizStreak);
        quizFeedback = `✓ ¡Muy bien! ${def.spanish} = ${def.english}`;
        playChime('correct');
        onMarkFound(def.id, true);
        nextQuizQuestion();
      } else {
        quizStreak = 0;
        quizFeedback = `✕ That was ${def.spanish} (${def.english}). Try again!`;
        playChime('wrong');
        speakSpanish(def.spanish);
        renderQuizBanner();
      }
    },
    handleButtonAction(action) {
      if (action === 'locus-speak' && currentDef) {
        speakSpanish(currentDef.spanish);
      } else if (action === 'locus-close') {
        this.hideLocus();
      }
    },
    update(cameraWorldPos) {
      if (group.visible) {
        group.lookAt(cameraWorldPos.x, group.position.y, cameraWorldPos.z);
      }
    },
  };
}
