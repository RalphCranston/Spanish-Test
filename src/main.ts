import * as THREE from 'three';
import { buildClassroom } from './scene/classroom';
import { createChalkboardHud, QUIZ_LIST } from './ui/chalkboardHud';
import { setupXR } from './vr/xrSetup';
import { createLocomotion } from './vr/locomotion';
import { createSlingshot, type ShootTarget } from './vr/slingshot';
import { createLaClaseQuiz } from './games/laClaseQuiz';
import { createMateriasQuiz } from './games/materiasQuiz';
import { createVerbosQuiz } from './games/verbosQuiz';
import { createPrepositionQuiz } from './games/prepositionGame';
import { createDiasQuiz } from './games/diasQuiz';
import type { QuizController } from './games/quizTypes';
import { getPassedCount, getProgress, onProgressChange, type QuizId } from './state/progress';

const xr = setupXR();
const classroom = buildClassroom();
xr.scene.add(classroom.root);

const slingshot = createSlingshot(xr.scene);
slingshot.attachToParent(xr.camera, true);

let activeQuiz: QuizController | null = null;

const returnToMenu = () => {
  if (activeQuiz) {
    activeQuiz.stop();
    activeQuiz = null;
  }
  classroom.setDecorVisible(true);
  hud.setMenuMode(true);
  hud.refreshTally();
  syncDesktopHudButtons();
};

const hud = createChalkboardHud(
  (id) => startQuiz(id),
  returnToMenu,
  () => activeQuiz?.repeatPrompt(),
  () => activeQuiz?.showHint()
);
xr.scene.add(hud.group);

const quizzes = new Map<QuizId, QuizController>();
const registerQuiz = (q: QuizController) => {
  quizzes.set(q.id, q);
  xr.scene.add(q.group);
};

registerQuiz(createLaClaseQuiz(hud, returnToMenu));
registerQuiz(createMateriasQuiz(hud, classroom.deskTopCenter, xr.camera, returnToMenu));
registerQuiz(createVerbosQuiz(hud, returnToMenu));
registerQuiz(createPrepositionQuiz(hud, returnToMenu));
registerQuiz(createDiasQuiz(hud, returnToMenu));

function startQuiz(id: QuizId): void {
  if (activeQuiz) activeQuiz.stop();
  const next = quizzes.get(id) ?? null;
  activeQuiz = next;
  if (!next) {
    returnToMenu();
    return;
  }
  classroom.setDecorVisible(id !== 'la-clase');
  hud.setMenuMode(false);
  next.start();
  syncDesktopHudButtons();
}

function isSlingshotActive(): boolean {
  if (!activeQuiz) return true; // Menu uses slingshot!
  return activeQuiz.id === 'la-clase' || activeQuiz.id === 'verbos' || activeQuiz.id === 'dias';
}

const locomotion = createLocomotion(xr.rig, xr.camera, classroom.roomBounds, xr.renderer.domElement);

// Desktop HUD wiring
const hudButtonsWrap = document.getElementById('hud-quiz-buttons') as HTMLDivElement;
const hudStats = document.getElementById('hud-stats') as HTMLDivElement;
const btnMenuHud = document.getElementById('btn-menu-hud') as HTMLButtonElement;
const btnRepeatHud = document.getElementById('btn-repeat-hud') as HTMLButtonElement;
const btnHintHud = document.getElementById('btn-hint-hud') as HTMLButtonElement;

const quizBtnById = new Map<QuizId, HTMLButtonElement>();
for (const meta of QUIZ_LIST) {
  const btn = document.createElement('button');
  btn.className = 'hud-btn';
  btn.textContent = `${meta.num}. ${meta.title}`;
  btn.addEventListener('click', () => startQuiz(meta.id));
  hudButtonsWrap.appendChild(btn);
  quizBtnById.set(meta.id, btn);
}

btnMenuHud.addEventListener('click', returnToMenu);
btnRepeatHud.addEventListener('click', () => activeQuiz?.repeatPrompt());
btnHintHud.addEventListener('click', () => activeQuiz?.showHint());

function syncDesktopHudButtons(): void {
  const p = getProgress();
  const passed = getPassedCount();
  for (const meta of QUIZ_LIST) {
    const btn = quizBtnById.get(meta.id);
    if (!btn) continue;
    const isPassed = p.passedQuizzes[meta.id];
    const isActive = activeQuiz?.id === meta.id;
    btn.textContent = `${isPassed ? '✓ ' : ''}${meta.num}. ${meta.title}`;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('passed', isPassed && !isActive);
  }
  hudStats.textContent = `Chalkboard Tally: ${passed}/5 passed`;
}

syncDesktopHudButtons();
onProgressChange(() => {
  hud.refreshTally();
  syncDesktopHudButtons();
});

// VR session attach/detach slingshot
xr.renderer.xr.addEventListener('sessionstart', () => {
  slingshot.attachToParent(xr.controllers[1].controller, false);
});
xr.renderer.xr.addEventListener('sessionend', () => {
  slingshot.attachToParent(xr.camera, true);
  slingshot.updateVrArc(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), false);
});

const getShootTargets = (): ShootTarget[] => {
  const list = [...hud.getShootTargets()];
  if (activeQuiz) list.push(...activeQuiz.getShootTargets());
  return list;
};

const getClickTargets = (): THREE.Object3D[] => {
  const list = [...hud.getClickTargets()];
  if (activeQuiz) list.push(...activeQuiz.getClickTargets());
  return list;
};

const handleDirectClick = (obj: THREE.Object3D): void => {
  const onTrigger = obj.userData.onTrigger as (() => void) | undefined;
  if (onTrigger) {
    onTrigger();
    return;
  }
  activeQuiz?.handleClick?.(obj);
};

// VR Controller select events
const ctrlOrigin = new THREE.Vector3();
const ctrlDir = new THREE.Vector3();
const ctrlQuat = new THREE.Quaternion();

xr.controllers.forEach((ctrlHandle, idx) => {
  ctrlHandle.controller.addEventListener('selectstart', () => {
    const slingMode = isSlingshotActive();
    if (slingMode && idx === 1) {
      ctrlHandle.controller.getWorldPosition(ctrlOrigin);
      ctrlHandle.controller.getWorldQuaternion(ctrlQuat);
      ctrlDir.set(0, 0, -1).applyQuaternion(ctrlQuat).normalize();
      slingshot.fireFromRay(ctrlOrigin, ctrlDir);
      return;
    }

    const hit = xr.raycastController(ctrlHandle.controller, getClickTargets());
    if (hit) handleDirectClick(hit.object);
  });
});

// Desktop mouse interaction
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
  xr.raycaster.setFromCamera(mouseNdc, xr.camera);

  if (isSlingshotActive()) {
    const origin = new THREE.Vector3();
    slingshot.model.getWorldPosition(origin);
    const targetPoint = xr.raycaster.ray.origin
      .clone()
      .addScaledVector(xr.raycaster.ray.direction, 6.0);
    const shotDir = targetPoint.sub(origin).normalize();
    slingshot.fireFromRay(origin, shotDir);
  } else {
    const hit = xr.raycastMouse(mouseNdc, getClickTargets());
    if (hit) handleDirectClick(hit.object);
  }
});

// Animation Loop
let lastTime = performance.now();
const aimTarget = new THREE.Vector3();

xr.renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const session = xr.renderer.xr.getSession();
  const slingMode = isSlingshotActive();
  slingshot.setVisible(slingMode);

  locomotion.update(dt, session, xr.camera);
  classroom.update(now / 1000);
  activeQuiz?.update(dt);
  slingshot.update(dt, getShootTargets());

  if (session) {
    if (!slingMode) {
      slingshot.updateVrArc(ctrlOrigin, ctrlDir, false);
    }
    xr.controllers.forEach((ctrlHandle, idx) => {
      ctrlHandle.line.visible = !slingMode || idx === 0;
      if (slingMode && idx === 1) {
        ctrlHandle.controller.getWorldPosition(ctrlOrigin);
        ctrlHandle.controller.getWorldQuaternion(ctrlQuat);
        ctrlDir.set(0, 0, -1).applyQuaternion(ctrlQuat).normalize();
        slingshot.updateVrArc(ctrlOrigin, ctrlDir, true);
        ctrlHandle.dot.visible = false;
      } else {
        const hit = xr.raycastController(ctrlHandle.controller, getClickTargets());
        if (hit) {
          ctrlHandle.dot.position.copy(hit.point);
          ctrlHandle.dot.visible = true;
        } else {
          ctrlHandle.dot.visible = false;
        }
      }
    });
  } else {
    for (const c of xr.controllers) c.dot.visible = false;
    slingshot.updateVrArc(ctrlOrigin, ctrlDir, false);
    if (slingMode) {
      xr.raycaster.setFromCamera(mouseNdc, xr.camera);
      aimTarget.copy(xr.raycaster.ray.origin).addScaledVector(xr.raycaster.ray.direction, 6);
      slingshot.aimDesktopAt(aimTarget);
      xr.renderer.domElement.style.cursor = 'crosshair';
    } else {
      const hit = xr.raycastMouse(mouseNdc, getClickTargets());
      xr.renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
    }
  }

  xr.renderer.render(xr.scene, xr.camera);
});
