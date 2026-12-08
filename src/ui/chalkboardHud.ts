import * as THREE from 'three';
import { ROOM_D } from '../scene/classroom';
import {
  ALL_QUIZ_IDS,
  getPassedCount,
  getProgress,
  resetAllQuizzes,
  type QuizId,
} from '../state/progress';
import { playChime } from '../audio/speech';
import { createCanvasTexture, drawRoundedRect, drawWrappedText } from './canvasTexture';
import type { ShootTarget } from '../vr/slingshot';

export interface QuizMeta {
  id: QuizId;
  num: string;
  title: string;
  subtitle: string;
}

export const QUIZ_LIST: QuizMeta[] = [
  { id: 'la-clase', num: '1', title: 'La Clase', subtitle: 'Slingshot room & dioramas' },
  { id: 'las-materias', num: '2', title: 'Las Materias', subtitle: 'Stack English books on desk' },
  { id: 'verbos', num: '3', title: 'Verbos', subtitle: 'Slingshot flashcards on board' },
  { id: 'preposiciones', num: '4', title: 'Preposiciones', subtitle: 'Place items around desk' },
  { id: 'dias', num: '5', title: 'Los Días', subtitle: 'Slingshot days on board' },
];

export interface ChalkboardHudHandle {
  group: THREE.Group;
  setMenuMode: (isMenu: boolean) => void;
  setPrompt: (headline: string, subline?: string) => void;
  refreshTally: () => void;
  getShootTargets: () => ShootTarget[];
  getClickTargets: () => THREE.Object3D[];
}

export function createChalkboardHud(
  onStartQuiz: (id: QuizId) => void,
  onReturnMenu: () => void,
  onRepeatPrompt: () => void,
  onHint: () => void
): ChalkboardHudHandle {
  const group = new THREE.Group();
  const boardZ = -ROOM_D / 2 + 0.09;

  // Top Header Bar (always visible above chalkboard: shows Quiz Tally + Repeat / Menu buttons)
  let headerTex: THREE.CanvasTexture | null = null;
  const headerMat = new THREE.MeshBasicMaterial({ transparent: true });
  const headerMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.56), headerMat);
  headerMesh.position.set(0, 3.24, boardZ);
  group.add(headerMesh);

  // Tally Strip directly below header when in menu, or compact status on header
  let menuTitleTex: THREE.CanvasTexture | null = null;
  const menuTitleMat = new THREE.MeshBasicMaterial({ transparent: true });
  const menuTitleMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.48), menuTitleMat);
  menuTitleMesh.position.set(0, 2.55, boardZ);
  group.add(menuTitleMesh);

  // Utility buttons flanking header
  const makeSideBtn = (
    label: string,
    action: string,
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    onTrigger: () => void
  ) => {
    const tex = createCanvasTexture(
      { width: 256, height: 96, background: bg, borderColor: '#fde68a', borderWidth: 5, radius: 16 },
      (ctx, cw, ch) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cw / 2, ch / 2);
      }
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.position.set(x, y, boardZ + 0.01);
    mesh.userData.uiAction = action;
    mesh.userData.onTrigger = onTrigger;
    group.add(mesh);
    return mesh;
  };

  const btnRepeat = makeSideBtn('🔊 Repetir', 'hud-repeat', -2.18, 3.38, 0.78, 0.24, '#0284c7', onRepeatPrompt);
  const btnHint = makeSideBtn('💡 Pista', 'hud-hint', -2.18, 3.08, 0.78, 0.24, '#7c3aed', onHint);
  const btnMenu = makeSideBtn('↩ Menú', 'hud-menu', 2.18, 3.24, 0.78, 0.28, '#b45309', onReturnMenu);

  // Menu Quiz Buttons (5 cards on chalkboard + Reset Tally)
  const menuGroup = new THREE.Group();
  group.add(menuGroup);

  const menuCardMeshes: Array<{ id: QuizId; mesh: THREE.Mesh; tex: THREE.CanvasTexture | null }> = [];
  const positions: Array<[number, number]> = [
    [-1.45, 1.9],
    [0, 1.9],
    [1.45, 1.9],
    [-0.75, 1.18],
    [0.75, 1.18],
  ];

  QUIZ_LIST.forEach((meta, idx) => {
    const mat = new THREE.MeshBasicMaterial({ transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.56), mat);
    mesh.position.set(positions[idx][0], positions[idx][1], boardZ + 0.01);
    mesh.userData.uiAction = `quiz-select:${meta.id}`;
    mesh.userData.onTrigger = () => {
      playChime('select');
      onStartQuiz(meta.id);
    };
    menuGroup.add(mesh);
    menuCardMeshes.push({ id: meta.id, mesh, tex: null });
  });

  const resetTex = createCanvasTexture(
    { width: 256, height: 76, background: '#334155', borderColor: '#94a3b8', borderWidth: 4, radius: 14 },
    (ctx, cw, ch) => {
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↺ Reset Tally', cw / 2, ch / 2);
    }
  );
  const btnReset = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.22),
    new THREE.MeshBasicMaterial({ map: resetTex, transparent: true })
  );
  btnReset.position.set(1.88, 0.96, boardZ + 0.01);
  btnReset.userData.uiAction = 'hud-reset-tally';
  btnReset.userData.onTrigger = () => {
    resetAllQuizzes();
    playChime('select');
    refreshTally();
  };
  menuGroup.add(btnReset);

  let isMenuMode = true;
  let currentHeadline = '¡Elige un examen! Shoot or click a quiz below';
  let currentSubline = 'Pass all 5 quizzes to master your Spanish test!';

  const renderHeader = () => {
    if (headerTex) headerTex.dispose();
    const passed = getPassedCount();
    const total = ALL_QUIZ_IDS.length;
    const allDone = passed === total;

    headerTex = createCanvasTexture(
      {
        width: 1024,
        height: 176,
        background: allDone ? '#14532d' : '#0f172a',
        borderColor: allDone ? '#4ade80' : '#fbbf24',
        borderWidth: 6,
        radius: 20,
      },
      (ctx, w) => {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = allDone ? '#86efac' : '#fde68a';
        ctx.font = 'bold 40px system-ui, sans-serif';
        drawWrappedText(ctx, currentHeadline, w / 2, 64, w - 50, 42, 2);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 25px system-ui, sans-serif';
        const footerText = currentSubline
          ? `${currentSubline}   ·   Tally: ${passed}/${total}`
          : `Quizzes Passed: ${passed}/${total}`;
        ctx.fillText(footerText, w / 2, 138);
      }
    );
    headerMat.map = headerTex;
    headerMat.needsUpdate = true;
  };

  const refreshTally = () => {
    const progress = getProgress();
    const passed = getPassedCount();

    if (menuTitleTex) menuTitleTex.dispose();
    menuTitleTex = createCanvasTexture(
      { width: 1024, height: 112, background: '#14532d', radius: 12 },
      (ctx, w) => {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText(
          passed === 5
            ? '🏆 ¡FELICIDADES! ALL 5 QUIZZES PASSED! (5/5)'
            : `CHALKBOARD TALLY: ${passed} / 5 PASSED  —  Shoot a Quiz to Start!`,
          w / 2,
          36
        );

        // 5 mini checkboxes
        const startX = 112;
        const step = 200;
        QUIZ_LIST.forEach((q, i) => {
          const ok = progress.passedQuizzes[q.id];
          ctx.fillStyle = ok ? '#4ade80' : '#e2e8f0';
          ctx.font = 'bold 24px system-ui, sans-serif';
          ctx.fillText(`${ok ? '☑' : '☐'} ${q.num}. ${q.title}`, startX + i * step, 84);
        });
      }
    );
    menuTitleMat.map = menuTitleTex;
    menuTitleMat.needsUpdate = true;

    menuCardMeshes.forEach((entry, idx) => {
      const meta = QUIZ_LIST[idx];
      const ok = progress.passedQuizzes[meta.id];
      if (entry.tex) entry.tex.dispose();
      entry.tex = createCanvasTexture(
        {
          width: 448,
          height: 192,
          background: ok ? '#14532d' : '#1e293b',
          borderColor: ok ? '#4ade80' : '#38bdf8',
          borderWidth: 8,
          radius: 22,
        },
        (ctx, w) => {
          drawRoundedRect(ctx, 20, 18, 128, 34, 10);
          ctx.fillStyle = ok ? '#16a34a' : '#0284c7';
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ok ? '✓ PASSED' : `QUIZ ${meta.num}`, 84, 36);

          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 38px system-ui, sans-serif';
          ctx.fillText(meta.title, w / 2, 98);

          ctx.fillStyle = '#cbd5e1';
          ctx.font = '24px system-ui, sans-serif';
          ctx.fillText(meta.subtitle, w / 2, 150);
        }
      );
      const mat = entry.mesh.material as THREE.MeshBasicMaterial;
      mat.map = entry.tex;
      mat.needsUpdate = true;
    });

    renderHeader();
  };

  refreshTally();

  const setMenuMode = (menu: boolean) => {
    isMenuMode = menu;
    menuGroup.visible = menu;
    menuTitleMesh.visible = menu;
    btnRepeat.visible = !menu;
    btnHint.visible = !menu;
    btnMenu.visible = !menu;
    if (menu) {
      currentHeadline = '¡Elige un examen! Shoot a quiz on the board';
      currentSubline = 'Pass all 5 quizzes to master your Spanish test!';
      renderHeader();
    }
  };

  setMenuMode(true);

  return {
    group,
    setMenuMode,
    setPrompt(headline, subline = '') {
      currentHeadline = headline;
      currentSubline = subline;
      renderHeader();
    },
    refreshTally,
    getShootTargets() {
      const targets: ShootTarget[] = [];
      if (isMenuMode) {
        for (const entry of menuCardMeshes) {
          targets.push({
            id: `menu:${entry.id}`,
            mesh: entry.mesh,
            onHit: () => {
              (entry.mesh.userData.onTrigger as () => void)();
              return 'explode';
            },
          });
        }
        targets.push({
          id: 'menu:reset',
          mesh: btnReset,
          onHit: () => {
            (btnReset.userData.onTrigger as () => void)();
            return 'explode';
          },
        });
      } else {
        targets.push(
          {
            id: 'hud:repeat',
            mesh: btnRepeat,
            onHit: () => {
              (btnRepeat.userData.onTrigger as () => void)();
              return 'explode';
            },
          },
          {
            id: 'hud:hint',
            mesh: btnHint,
            onHit: () => {
              (btnHint.userData.onTrigger as () => void)();
              return 'explode';
            },
          },
          {
            id: 'hud:menu',
            mesh: btnMenu,
            onHit: () => {
              (btnMenu.userData.onTrigger as () => void)();
              return 'explode';
            },
          }
        );
      }
      return targets;
    },
    getClickTargets() {
      if (isMenuMode) {
        return [...menuCardMeshes.map((m) => m.mesh), btnReset];
      }
      return [btnRepeat, btnHint, btnMenu];
    },
  };
}
