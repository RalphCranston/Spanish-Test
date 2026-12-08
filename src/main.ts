import * as THREE from 'three';
import { DECKS, LOCUS_OBJECTS, type DeckId } from './data/curriculum';
import { buildClassroom } from './scene/classroom';
import { createLocusPanel, type GameMode } from './ui/locusPanel';
import { createFlashcardBoard } from './ui/flashcardBoard';
import { createPrepositionGame } from './games/prepositionGame';
import { createCanvasTexture } from './ui/canvasTexture';
import { setupXR } from './vr/xrSetup';
import { createLocomotion } from './vr/locomotion';
import { getProgress, onProgressChange } from './state/progress';

const xr = setupXR();
const classroom = buildClassroom();
const locusPanel = createLocusPanel();
const flashcardBoard = createFlashcardBoard();
const prepGame = createPrepositionGame();

xr.scene.add(classroom.root);
xr.scene.add(locusPanel.group);
xr.scene.add(locusPanel.quizBanner);
xr.scene.add(flashcardBoard.group);
xr.scene.add(prepGame.group);

// In-VR Mode Toggle button on the front wall next to the chalkboard
let vrQuizBtnTex: THREE.CanvasTexture | null = null;
const vrQuizBtnMat = new THREE.MeshBasicMaterial({ transparent: true });
const vrQuizBtn = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), vrQuizBtnMat);
vrQuizBtn.position.set(-2.75, 1.75, -3.62);
vrQuizBtn.userData.uiAction = 'toggle-quiz-mode';
xr.scene.add(vrQuizBtn);

const renderVrQuizBtn = (mode: GameMode) => {
  if (vrQuizBtnTex) vrQuizBtnTex.dispose();
  vrQuizBtnTex = createCanvasTexture(
    {
      width: 384,
      height: 112,
      background: mode === 'quiz' ? '#d97706' : '#1e293b',
      borderColor: '#fbbf24',
      borderWidth: 6,
      radius: 20,
    },
    (ctx, w, h) => {
      ctx.fillStyle = mode === 'quiz' ? '#0f172a' : '#f8fafc';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mode === 'quiz' ? '✓ Exit Loci Quiz' : '🎯 Start Loci Quiz', w / 2, h / 2);
    }
  );
  vrQuizBtnMat.map = vrQuizBtnTex;
  vrQuizBtnMat.needsUpdate = true;
};

const locomotion = createLocomotion(xr.rig, xr.camera, classroom.roomBounds, xr.renderer.domElement);

// Combined raycast target list
const getAllTargets = (): THREE.Object3D[] => {
  const targets: THREE.Object3D[] = [
    ...classroom.interactiveMeshes,
    ...flashcardBoard.interactiveMeshes,
    ...prepGame.interactiveMeshes,
    vrQuizBtn,
  ];
  if (locusPanel.group.visible) {
    targets.push(...locusPanel.interactiveMeshes);
  }
  return targets;
};

// Desktop HUD wiring
const btnExplore = document.getElementById('btn-mode-explore') as HTMLButtonElement;
const btnQuiz = document.getElementById('btn-mode-quiz') as HTMLButtonElement;
const btnSummon = document.getElementById('btn-summon-board') as HTMLButtonElement;
const btnGotoPrep = document.getElementById('btn-goto-prep') as HTMLButtonElement;
const deckSelect = document.getElementById('deck-select') as HTMLSelectElement;
const hudStats = document.getElementById('hud-stats') as HTMLDivElement;

for (const deck of DECKS) {
  const opt = document.createElement('option');
  opt.value = deck.id;
  opt.textContent = deck.title;
  deckSelect.appendChild(opt);
}

const syncModeUI = (mode: GameMode) => {
  locusPanel.setMode(mode);
  renderVrQuizBtn(mode);
  btnExplore.classList.toggle('active', mode === 'explore');
  btnQuiz.classList.toggle('active', mode === 'quiz');
  if (mode === 'explore') {
    for (const def of LOCUS_OBJECTS) classroom.markLocusFound(def.id, false);
  }
};

syncModeUI('explore');

btnExplore.addEventListener('click', () => syncModeUI('explore'));
btnQuiz.addEventListener('click', () => syncModeUI('quiz'));
btnSummon.addEventListener('click', () => {
  flashcardBoard.summonInFrontOf(xr.rig.position, locomotion.getDesktopYaw());
});
btnGotoPrep.addEventListener('click', () => {
  xr.rig.position.set(1.4, 0, 2.3);
  xr.rig.rotation.y = 0;
  locomotion.setDesktopYaw(0);
});
deckSelect.addEventListener('change', () => {
  flashcardBoard.setDeck(deckSelect.value as DeckId);
});

const refreshStats = () => {
  const p = getProgress();
  hudStats.textContent = `Loci discovered: ${p.discoveredLoci.length}/${LOCUS_OBJECTS.length} · Cards mastered: ${p.masteredCards.length} · Best quiz streak: ${p.bestStreak} · ¿Dónde está? best: ${p.prepositionBest}/10`;
};
refreshStats();
onProgressChange(refreshStats);

// Unified interaction handler (VR trigger & desktop click)
const handleHit = (hit: THREE.Intersection | null) => {
  if (!hit) return;
  const obj = hit.object;

  const uiAction = obj.userData.uiAction as string | undefined;
  if (uiAction) {
    if (uiAction === 'toggle-quiz-mode') {
      syncModeUI(locusPanel.getMode() === 'explore' ? 'quiz' : 'explore');
      return;
    }
    if (prepGame.handleAction(uiAction)) {
      return;
    }
    if (flashcardBoard.handleAction(uiAction)) {
      deckSelect.value = flashcardBoard.getDeckId();
      return;
    }
    locusPanel.handleButtonAction(uiAction);
    return;
  }

  const locusId = obj.userData.locusId as string | undefined;
  if (locusId) {
    const inst = classroom.loci.get(locusId);
    if (inst) {
      locusPanel.handleLocusSelected(inst.def, inst.anchorLocal, classroom.markLocusFound);
    }
  }
};

// VR Controller select events
for (const ctrlHandle of xr.controllers) {
  ctrlHandle.controller.addEventListener('selectstart', () => {
    const hit = xr.raycastController(ctrlHandle.controller, getAllTargets());
    handleHit(hit);
  });
}

// Desktop pointer hover & click
const mouseNdc = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

xr.renderer.domElement.addEventListener('pointermove', (e) => {
  if (xr.renderer.xr.isPresenting) return;
  mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

xr.renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

xr.renderer.domElement.addEventListener('pointerup', (e) => {
  if (xr.renderer.xr.isPresenting || e.button !== 0) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;
  mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  const hit = xr.raycastMouse(mouseNdc, getAllTargets());
  handleHit(hit);
});

// Animation Loop
let lastTime = performance.now();
const camWorldPos = new THREE.Vector3();

xr.renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const session = xr.renderer.xr.getSession();
  locomotion.update(dt, session, xr.camera);

  classroom.update(now / 1000);
  flashcardBoard.update(dt);
  prepGame.update(dt);

  xr.camera.getWorldPosition(camWorldPos);
  locusPanel.update(camWorldPos);

  const targets = getAllTargets();
  let hoveredLocus: string | null = null;

  if (session) {
    for (const ctrlHandle of xr.controllers) {
      const hit = xr.raycastController(ctrlHandle.controller, targets);
      if (hit) {
        ctrlHandle.dot.position.copy(hit.point);
        ctrlHandle.dot.visible = true;
        const lid = hit.object.userData.locusId as string | undefined;
        if (lid) hoveredLocus = lid;
      } else {
        ctrlHandle.dot.visible = false;
      }
    }
  } else {
    for (const ctrlHandle of xr.controllers) ctrlHandle.dot.visible = false;
    const hit = xr.raycastMouse(mouseNdc, targets);
    if (hit) {
      const lid = hit.object.userData.locusId as string | undefined;
      if (lid) hoveredLocus = lid;
      xr.renderer.domElement.style.cursor = 'pointer';
    } else {
      xr.renderer.domElement.style.cursor = 'default';
    }
  }

  classroom.setHoveredLocus(hoveredLocus);
  xr.renderer.render(xr.scene, xr.camera);
});
