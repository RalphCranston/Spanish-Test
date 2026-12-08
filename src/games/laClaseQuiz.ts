import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { createCanvasTexture } from '../ui/canvasTexture';
import type { ShootTarget } from '../vr/slingshot';
import { shuffle, type QuizController } from './quizTypes';

interface ClasePropDef {
  id: string;
  spanish: string;
  speak: string;
  build: () => THREE.Group;
}

function makePerson(shirtColor: number, hairColor: number, accessories?: 'glasses' | 'backpack' | 'notebook'): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.16), pantsMat);
  legs.position.y = 0.28;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.18), shirtMat);
  torso.position.y = 0.79;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), skinMat);
  head.position.y = 1.18;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 1.2;
  g.add(legs, torso, head, hair);

  if (accessories === 'glasses') {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.26, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    tie.position.set(0, 0.83, 0.1);
    const pointer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
    );
    pointer.position.set(0.24, 0.88, 0.12);
    pointer.rotation.x = 0.7;
    g.add(tie, pointer);
  } else if (accessories === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xea580c })
    );
    pack.position.set(0, 0.8, -0.14);
    g.add(pack);
  } else if (accessories === 'notebook') {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.26, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
    );
    arm.position.set(0.18, 0.78, 0.1);
    g.add(arm);
  }
  return g;
}

function makeDioramaBase(color = 0x86efac): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.04, 0.44),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  base.position.y = 0.02;
  g.add(base);
  return g;
}

export function createLaClaseQuiz(
  hud: ChalkboardHudHandle,
  onComplete: () => void
): QuizController {
  const group = new THREE.Group();
  group.visible = false;

  const props: ClasePropDef[] = [
    // People (3)
    {
      id: 'profesor',
      spanish: 'el/la profesor(a)',
      speak: 'el profesor, la profesora',
      build: () => {
        const g = makePerson(0x1d4ed8, 0x451a03, 'glasses');
        g.position.set(-1.35, 0, -2.05);
        g.rotation.y = 0.3;
        return g;
      },
    },
    {
      id: 'estudiante',
      spanish: 'el/la estudiante',
      speak: 'el estudiante, la estudiante',
      build: () => {
        const g = makePerson(0x16a34a, 0x1e293b, 'backpack');
        g.position.set(-2.95, 0, 1.35);
        g.rotation.y = 0.8;
        return g;
      },
    },
    {
      id: 'companero',
      spanish: 'el/la compañero/a de clase',
      speak: 'el compañero de clase, la compañera de clase',
      build: () => {
        const g = makePerson(0xea580c, 0x92400e, 'notebook');
        g.position.set(-1.75, 0, 1.35);
        g.rotation.y = -0.3;
        return g;
      },
    },

    // Classroom Objects (16)
    {
      id: 'pizarra',
      spanish: 'la pizarra',
      speak: 'la pizarra',
      build: () => {
        // Mini rolling easel chalkboard on front-right so main command chalkboard stays intact
        const g = new THREE.Group();
        g.position.set(2.55, 0, -2.55);
        g.rotation.y = -0.4;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.72, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 })
        );
        board.position.y = 1.15;
        const standL = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 1.35, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        standL.position.set(-0.45, 0.68, 0);
        const standR = standL.clone();
        standR.position.x = 0.45;
        g.add(board, standL, standR);
        return g;
      },
    },
    {
      id: 'borrador',
      spanish: 'el borrador',
      speak: 'el borrador',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.1, 0.81, -3.96);
        const felt = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.06, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x334155 })
        );
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.035, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x92400e })
        );
        top.position.y = 0.045;
        g.add(felt, top);
        return g;
      },
    },
    {
      id: 'tiza',
      spanish: 'la tiza',
      speak: 'la tiza',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.1, 0.8, -3.96);
        const c1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        c1.rotation.z = Math.PI / 2;
        const c2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, 0.13, 10),
          new THREE.MeshStandardMaterial({ color: 0xfef08a })
        );
        c2.rotation.z = Math.PI / 2;
        c2.position.set(0.02, 0.025, 0.03);
        g.add(c1, c2);
        return g;
      },
    },
    {
      id: 'reloj',
      spanish: 'el reloj',
      speak: 'el reloj',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.95, 2.75, -4.04);
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        rim.rotation.x = Math.PI / 2;
        const face = new THREE.Mesh(
          new THREE.CircleGeometry(0.26, 24),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        face.position.z = 0.034;
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.01), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        h1.position.set(0, 0.05, 0.04);
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.01), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
        h2.position.set(0.06, 0, 0.045);
        g.add(rim, face, h1, h2);
        return g;
      },
    },
    {
      id: 'mapa',
      spanish: 'el mapa',
      speak: 'el mapa',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-4.74, 2.15, -0.8);
        g.rotation.y = Math.PI / 2;
        const mapTex = createCanvasTexture(
          { width: 384, height: 256, background: '#bae6fd', borderColor: '#78350f', borderWidth: 12, radius: 6 },
          (ctx) => {
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(110, 125, 55, 75, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.ellipse(260, 130, 70, 68, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        );
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.9, 0.04),
          new THREE.MeshStandardMaterial({ map: mapTex })
        );
        g.add(mesh);
        return g;
      },
    },
    {
      id: 'escritorio',
      spanish: 'el escritorio',
      speak: 'el escritorio',
      build: () => {
        const g = new THREE.Group();
        g.position.set(0, 0.79, -1.85);
        // Subtle glowing target pad over teacher's desk so shooting the desk explodes it without deleting the physical desk
        const blotter = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.03, 0.52),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
        );
        g.add(blotter);
        return g;
      },
    },
    {
      id: 'papelera',
      spanish: 'la papelera',
      speak: 'la papelera',
      build: () => {
        const g = new THREE.Group();
        g.position.set(0.95, 0, -1.85);
        const bin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.15, 0.44, 16),
          new THREE.MeshStandardMaterial({ color: 0x475569 })
        );
        bin.position.y = 0.22;
        const ball = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.08),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        ball.position.y = 0.42;
        g.add(bin, ball);
        return g;
      },
    },
    {
      id: 'mesa',
      spanish: 'la mesa',
      speak: 'la mesa',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.35, 0, 0.85);
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.06, 0.75),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
        );
        top.position.y = 0.72;
        g.add(top);
        for (const lx of [-0.55, 0.55]) {
          for (const lz of [-0.3, 0.3]) {
            const leg = new THREE.Mesh(
              new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8),
              new THREE.MeshStandardMaterial({ color: 0x334155 })
            );
            leg.position.set(lx, 0.35, lz);
            g.add(leg);
          }
        }
        return g;
      },
    },
    {
      id: 'libro',
      spanish: 'el libro',
      speak: 'el libro',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.65, 0.79, 0.8);
        const cover = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.05, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x2563eb })
        );
        const pages = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.035, 0.2),
          new THREE.MeshStandardMaterial({ color: 0xfef9c3 })
        );
        pages.position.x = 0.014;
        g.add(cover, pages);
        return g;
      },
    },
    {
      id: 'calculadora',
      spanish: 'la calculadora',
      speak: 'la calculadora',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.22, 0.77, 0.98);
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 0.03, 0.21),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        const screen = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.01, 0.055),
          new THREE.MeshStandardMaterial({ color: 0x86efac })
        );
        screen.position.set(0, 0.016, -0.055);
        g.add(body, screen);
        return g;
      },
    },
    {
      id: 'papel',
      spanish: 'el papel',
      speak: 'el papel',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.95, 0.76, 0.78);
        const sheet = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.012, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        g.add(sheet);
        return g;
      },
    },
    {
      id: 'pluma',
      spanish: 'la pluma',
      speak: 'la pluma',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.95, 0.78, 0.78);
        const pen = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.013, 0.2, 10),
          new THREE.MeshStandardMaterial({ color: 0xdc2626 })
        );
        pen.rotation.z = Math.PI / 2;
        pen.rotation.y = 0.4;
        g.add(pen);
        return g;
      },
    },
    {
      id: 'silla',
      spanish: 'la silla',
      speak: 'la silla',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.1, 0, -1.85);
        const mat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), mat);
        seat.position.y = 0.45;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.05), mat);
        back.position.set(0, 0.7, -0.21);
        g.add(seat, back);
        for (const lx of [-0.19, 0.19]) {
          for (const lz of [-0.19, 0.19]) {
            const leg = new THREE.Mesh(
              new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8),
              new THREE.MeshStandardMaterial({ color: 0x334155 })
            );
            leg.position.set(lx, 0.22, lz);
            g.add(leg);
          }
        }
        return g;
      },
    },
    {
      id: 'mochila',
      spanish: 'la mochila',
      speak: 'la mochila',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.58, 0, -1.75);
        const bag = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.44, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xea580c })
        );
        bag.position.y = 0.22;
        const pocket = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.2, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xc2410c })
        );
        pocket.position.set(0, 0.15, 0.12);
        g.add(bag, pocket);
        return g;
      },
    },
    {
      id: 'puerta',
      spanish: 'la puerta',
      speak: 'la puerta',
      build: () => {
        const g = new THREE.Group();
        g.position.set(4.76, 1.1, 1.65);
        g.rotation.y = -Math.PI / 2;
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(1.02, 2.2, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12 })
        );
        const knob = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
        );
        knob.position.set(0.38, -0.05, 0.05);
        g.add(door, knob);
        return g;
      },
    },
    {
      id: 'ventana',
      spanish: 'la ventana',
      speak: 'la ventana',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-4.76, 2.05, 2.55);
        g.rotation.y = Math.PI / 2;
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.15, 0.05),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        const glass = new THREE.Mesh(
          new THREE.PlaneGeometry(1.34, 0.98),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
        );
        glass.position.z = 0.03;
        g.add(frame, glass);
        return g;
      },
    },

    // Miniature Campus Dioramas (7) on left and right display shelves
    {
      id: 'biblioteca',
      spanish: 'la biblioteca',
      speak: 'la biblioteca',
      build: () => {
        const g = makeDioramaBase(0xd6d3d1);
        g.position.set(-4.42, 0.93, -2.6);
        g.rotation.y = Math.PI / 2;
        // 3 colorful bookshelves + tiny reading table
        for (let i = -1; i <= 1; i++) {
          const shelf = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.28, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x78350f })
          );
          shelf.position.set(i * 0.16, 0.18, -0.13);
          const books = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.18, 0.07),
            new THREE.MeshStandardMaterial({ color: i === 0 ? 0x2563eb : i < 0 ? 0xdc2626 : 0x16a34a })
          );
          books.position.set(i * 0.16, 0.19, -0.12);
          g.add(shelf, books);
        }
        const readTbl = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.08, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xd97706 })
        );
        readTbl.position.set(0, 0.08, 0.09);
        g.add(readTbl);
        return g;
      },
    },
    {
      id: 'cafeteria',
      spanish: 'la cafetería',
      speak: 'la cafetería',
      build: () => {
        const g = makeDioramaBase(0xfef3c7);
        g.position.set(-4.42, 0.93, -1.4);
        g.rotation.y = Math.PI / 2;
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.14, 0.1),
          new THREE.MeshStandardMaterial({ color: 0xea580c })
        );
        counter.position.set(0, 0.11, -0.12);
        g.add(counter);
        for (const tx of [-0.14, 0.14]) {
          const tbl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.09, 12),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
          );
          tbl.position.set(tx, 0.085, 0.09);
          g.add(tbl);
        }
        return g;
      },
    },
    {
      id: 'casa',
      spanish: 'la casa',
      speak: 'la casa',
      build: () => {
        const g = makeDioramaBase(0x4ade80);
        g.position.set(-4.42, 0.93, -0.2);
        g.rotation.y = Math.PI / 2;
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.22, 0.26),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
        );
        walls.position.y = 0.15;
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(0.26, 0.16, 4),
          new THREE.MeshStandardMaterial({ color: 0xdc2626 })
        );
        roof.position.y = 0.34;
        roof.rotation.y = Math.PI / 4;
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.12, 0.02),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        door.position.set(0, 0.1, 0.13);
        g.add(walls, roof, door);
        return g;
      },
    },
    {
      id: 'estadio',
      spanish: 'el estadio',
      speak: 'el estadio',
      build: () => {
        const g = makeDioramaBase(0x334155);
        g.position.set(-4.42, 0.93, 1.0);
        g.rotation.y = Math.PI / 2;
        const pitch = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.02, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x16a34a })
        );
        pitch.position.y = 0.05;
        const standMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
        const standN = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.07), standMat);
        standN.position.set(0, 0.11, -0.15);
        const standS = standN.clone();
        standS.position.z = 0.15;
        const light1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0.4 })
        );
        light1.position.set(-0.2, 0.16, -0.15);
        const light2 = light1.clone();
        light2.position.set(0.2, 0.16, 0.15);
        g.add(pitch, standN, standS, light1, light2);
        return g;
      },
    },
    {
      id: 'laboratorio',
      spanish: 'el laboratorio',
      speak: 'el laboratorio',
      build: () => {
        const g = makeDioramaBase(0xcbd5e1);
        g.position.set(4.42, 0.93, -2.5);
        g.rotation.y = -Math.PI / 2;
        const bench = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.12, 0.2),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        bench.position.y = 0.1;
        g.add(bench);
        const flaskColors = [0x22c55e, 0x38bdf8, 0xa855f7];
        flaskColors.forEach((c, i) => {
          const flask = new THREE.Mesh(
            new THREE.ConeGeometry(0.04, 0.12, 10),
            new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 })
          );
          flask.position.set((i - 1) * 0.12, 0.22, 0);
          g.add(flask);
        });
        return g;
      },
    },
    {
      id: 'libreria',
      spanish: 'la librería',
      speak: 'la librería',
      build: () => {
        const g = makeDioramaBase(0xfde68a);
        g.position.set(4.42, 0.93, -1.45);
        g.rotation.y = -Math.PI / 2;
        const shop = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.26, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x9a3412 })
        );
        shop.position.set(0, 0.17, -0.04);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.04, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xef4444 })
        );
        awning.position.set(0, 0.24, 0.1);
        awning.rotation.x = 0.3;
        const display = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.12, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
        );
        display.position.set(0, 0.14, 0.075);
        g.add(shop, awning, display);
        return g;
      },
    },
    {
      id: 'universidad',
      spanish: 'la universidad',
      speak: 'la universidad',
      build: () => {
        const g = makeDioramaBase(0x86efac);
        g.position.set(4.42, 0.93, -0.4);
        g.rotation.y = -Math.PI / 2;
        const hall = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.2, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xb91c1c })
        );
        hall.position.y = 0.14;
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.38, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        tower.position.set(0, 0.23, 0);
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.09, 0.12, 4),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
        );
        spire.position.set(0, 0.48, 0);
        spire.rotation.y = Math.PI / 4;
        for (const cx of [-0.14, 0.14]) {
          const col = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
          );
          col.position.set(cx, 0.14, 0.12);
          g.add(col);
        }
        g.add(hall, tower, spire);
        return g;
      },
    },
  ];

  interface PropEntry {
    def: ClasePropDef;
    mesh: THREE.Group;
    alive: boolean;
  }

  const entries: PropEntry[] = props.map((def) => {
    const mesh = def.build();
    group.add(mesh);
    return { def, mesh, alive: true };
  });

  let queue: PropEntry[] = [];
  let current: PropEntry | null = null;
  let active = false;

  const updateBanner = () => {
    if (!current) return;
    hud.setPrompt(
      `Dispara a: ${current.def.spanish}`,
      `Quiz 1: La Clase  ·  Remaining: ${queue.length + 1}/${entries.length}`
    );
  };

  const advance = () => {
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('la-clase');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 1 Passed!', 'All 26 classroom items & dioramas destroyed!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    updateBanner();
    speakSpanish(current.def.speak);
  };

  return {
    id: 'la-clase',
    group,
    start() {
      active = true;
      group.visible = true;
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
          id: `clase:${e.def.id}`,
          mesh: e.mesh,
          onHit: () => {
            if (!current) return 'bounce';
            if (e.def.id === current.def.id) {
              e.alive = false;
              e.mesh.visible = false;
              advance();
              return 'explode';
            }
            speakSpanish(e.def.speak);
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
