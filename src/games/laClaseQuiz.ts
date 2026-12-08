import * as THREE from 'three';
import { playChime, speakSpanish } from '../audio/speech';
import { markQuizPassed } from '../state/progress';
import type { ChalkboardHudHandle } from '../ui/chalkboardHud';
import { createCanvasTexture } from '../ui/canvasTexture';
import type { ShootTarget } from '../vr/slingshot';
import { formatHintMask, requeueLater, shuffle, type QuizController } from './quizTypes';

interface ClasePropDef {
  id: string;
  spanish: string;
  english: string;
  speak: string;
  build: () => THREE.Group;
}

function makePerson(
  shirtColor: number,
  hairColor: number,
  accessories?: 'glasses' | 'backpack' | 'notebook'
): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });

  // Two distinct legs + shoes
  for (const lx of [-0.07, 0.07]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.54, 10), pantsMat);
    leg.position.set(lx, 0.3, 0);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.16), shoeMat);
    shoe.position.set(lx, 0.03, 0.03);
    g.add(leg, shoe);
  }

  // Torso + two arms
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.18), shirtMat);
  torso.position.y = 0.79;
  g.add(torso);
  for (const ax of [-0.21, 0.21]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.38, 8), shirtMat);
    sleeve.position.set(ax, 0.79, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    hand.position.set(ax, 0.58, 0);
    g.add(sleeve, hand);
  }

  // Head + face details
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 16), skinMat);
  head.position.y = 1.18;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.153, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 1.2;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const ex of [-0.05, 0.05]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
    eye.position.set(ex, 1.2, 0.135);
    g.add(eye);
  }
  g.add(head, hair);

  if (accessories === 'glasses') {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.26, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    tie.position.set(0, 0.83, 0.1);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const gx of [-0.05, 0.05]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 14), rimMat);
      frame.position.set(gx, 1.2, 0.145);
      g.add(frame);
    }
    const pointer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
    );
    pointer.position.set(0.24, 0.84, 0.14);
    pointer.rotation.x = 0.7;
    g.add(tie, pointer);
  } else if (accessories === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xea580c })
    );
    pack.position.set(0, 0.8, -0.15);
    g.add(pack);
  } else if (accessories === 'notebook') {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
    );
    book.position.set(0.2, 0.72, 0.12);
    book.rotation.y = -0.35;
    g.add(book);
  }
  return g;
}

function makeDioramaBase(color = 0x86efac): THREE.Group {
  const g = new THREE.Group();
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.035, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
  );
  trim.position.y = 0.017;
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.02, 0.44),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  top.position.y = 0.038;
  g.add(trim, top);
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
      english: 'the teacher',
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
      english: 'the student',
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
      english: 'the classmate',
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
      english: 'the blackboard',
      speak: 'la pizarra',
      build: () => {
        const g = new THREE.Group();
        g.position.set(2.55, 0, -2.55);
        g.rotation.y = -0.4;
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.12, 0.78, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        frame.position.y = 1.15;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(1.02, 0.68, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 })
        );
        board.position.y = 1.15;
        const standL = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 1.4, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        standL.position.set(-0.46, 0.7, 0);
        const standR = standL.clone();
        standR.position.x = 0.46;
        g.add(frame, board, standL, standR);
        return g;
      },
    },
    {
      id: 'borrador',
      spanish: 'el borrador',
      english: 'the eraser',
      speak: 'el borrador',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.1, 0.81, -3.96);
        const felt = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.055, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 })
        );
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.035, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
        );
        top.position.y = 0.045;
        g.add(felt, top);
        return g;
      },
    },
    {
      id: 'tiza',
      spanish: 'la tiza',
      english: 'the chalk',
      speak: 'la tiza',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.1, 0.8, -3.96);
        const c1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.017, 0.017, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
        );
        c1.rotation.z = Math.PI / 2;
        const c2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.017, 0.017, 0.13, 10),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.95 })
        );
        c2.rotation.z = Math.PI / 2;
        c2.position.set(0.02, 0.028, 0.028);
        const c3 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.017, 0.017, 0.12, 10),
          new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.95 })
        );
        c3.rotation.z = Math.PI / 2;
        c3.rotation.y = 0.25;
        c3.position.set(-0.02, 0.005, 0.04);
        g.add(c1, c2, c3);
        return g;
      },
    },
    {
      id: 'reloj',
      spanish: 'el reloj',
      english: 'the clock',
      speak: 'el reloj',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.95, 2.75, -4.04);
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.06, 28),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
        );
        rim.rotation.x = Math.PI / 2;
        const faceTex = createCanvasTexture(
          { width: 256, height: 256, background: '#ffffff', radius: 128 },
          (ctx, w, h) => {
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 26px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let n = 1; n <= 12; n++) {
              const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
              ctx.fillText(String(n), w / 2 + Math.cos(ang) * 90, h / 2 + Math.sin(ang) * 90);
            }
          }
        );
        const face = new THREE.Mesh(
          new THREE.CircleGeometry(0.28, 28),
          new THREE.MeshBasicMaterial({ map: faceTex })
        );
        face.position.z = 0.034;
        const h1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.02, 0.14, 0.01),
          new THREE.MeshBasicMaterial({ color: 0x0f172a })
        );
        h1.position.set(0, 0.05, 0.04);
        const h2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.015, 0.01),
          new THREE.MeshBasicMaterial({ color: 0xdc2626 })
        );
        h2.position.set(0.06, 0, 0.045);
        g.add(rim, face, h1, h2);
        return g;
      },
    },
    {
      id: 'mapa',
      spanish: 'el mapa',
      english: 'the map',
      speak: 'el mapa',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-4.74, 2.15, -0.8);
        g.rotation.y = Math.PI / 2;
        const mapTex = createCanvasTexture(
          { width: 384, height: 256, background: '#93c5fd', borderColor: '#78350f', borderWidth: 14, radius: 6 },
          (ctx) => {
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(95, 95, 42, 52, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(130, 178, 26, 42, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.ellipse(260, 118, 72, 62, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#86efac';
            ctx.beginPath();
            ctx.ellipse(315, 190, 26, 20, 0, 0, Math.PI * 2);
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
      english: 'the desk',
      speak: 'el escritorio',
      build: () => {
        const g = new THREE.Group();
        g.position.set(0, 0.79, -1.85);
        const blotter = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.025, 0.52),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
        );
        const nameplate = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.07, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
        );
        nameplate.position.set(0, 0.045, -0.2);
        g.add(blotter, nameplate);
        return g;
      },
    },
    {
      id: 'papelera',
      spanish: 'la papelera',
      english: 'the wastebasket',
      speak: 'la papelera',
      build: () => {
        const g = new THREE.Group();
        g.position.set(0.95, 0, -1.85);
        const binMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.44, 18), binMat);
        bin.position.y = 0.22;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.21, 0.015, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x334155 })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.44;
        g.add(bin, rim);
        const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
        for (const [px, py, pz] of [
          [-0.04, 0.43, 0.03],
          [0.05, 0.45, -0.02],
          [0, 0.41, -0.05],
        ]) {
          const ball = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065), paperMat);
          ball.position.set(px, py, pz);
          g.add(ball);
        }
        return g;
      },
    },
    {
      id: 'mesa',
      spanish: 'la mesa',
      english: 'the table',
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
      english: 'the book',
      speak: 'el libro',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.65, 0.79, 0.8);
        const coverMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
        const bottomCover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.014, 0.23), coverMat);
        bottomCover.position.y = -0.022;
        const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.014, 0.23), coverMat);
        topCover.position.y = 0.022;
        const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.23, 10), coverMat);
        spine.rotation.x = Math.PI / 2;
        spine.position.x = -0.15;
        const pages = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.036, 0.21),
          new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 })
        );
        const ribbon = new THREE.Mesh(
          new THREE.BoxGeometry(0.02, 0.008, 0.09),
          new THREE.MeshStandardMaterial({ color: 0xdc2626 })
        );
        ribbon.position.set(0.05, 0, 0.13);
        g.add(bottomCover, topCover, spine, pages, ribbon);
        return g;
      },
    },
    {
      id: 'calculadora',
      spanish: 'la calculadora',
      english: 'the calculator',
      speak: 'la calculadora',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-2.22, 0.77, 0.98);
        const calcTex = createCanvasTexture(
          { width: 192, height: 256, background: '#1e293b', borderColor: '#475569', borderWidth: 6, radius: 14 },
          (ctx) => {
            // LCD Screen
            ctx.fillStyle = '#a7f3d0';
            ctx.fillRect(20, 20, 152, 54);
            ctx.fillStyle = '#064e3b';
            ctx.font = 'bold 28px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('1234.5', 162, 56);
            // Buttons
            const btnColors = ['#475569', '#475569', '#475569', '#f59e0b'];
            for (let r = 0; r < 4; r++) {
              for (let c = 0; c < 4; c++) {
                ctx.fillStyle = r === 3 && c === 3 ? '#22c55e' : btnColors[c];
                ctx.fillRect(20 + c * 39, 92 + r * 36, 32, 28);
              }
            }
          }
        );
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.028, 0.22),
          [
            new THREE.MeshStandardMaterial({ color: 0x1e293b }),
            new THREE.MeshStandardMaterial({ color: 0x1e293b }),
            new THREE.MeshStandardMaterial({ map: calcTex }),
            new THREE.MeshStandardMaterial({ color: 0x1e293b }),
            new THREE.MeshStandardMaterial({ color: 0x1e293b }),
            new THREE.MeshStandardMaterial({ color: 0x1e293b }),
          ]
        );
        g.add(body);
        return g;
      },
    },
    {
      id: 'papel',
      spanish: 'el papel',
      english: 'the paper',
      speak: 'el papel',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.95, 0.76, 0.78);
        const paperTex = createCanvasTexture(
          { width: 256, height: 320, background: '#ffffff', radius: 2 },
          (ctx, w, h) => {
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 2;
            for (let y = 44; y < h - 16; y += 22) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(w, y);
              ctx.stroke();
            }
            ctx.strokeStyle = '#fca5a5';
            ctx.beginPath();
            ctx.moveTo(42, 0);
            ctx.lineTo(42, h);
            ctx.stroke();
          }
        );
        const sheet = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.012, 0.32),
          new THREE.MeshStandardMaterial({ map: paperTex })
        );
        g.add(sheet);
        return g;
      },
    },
    {
      id: 'pluma',
      spanish: 'la pluma',
      english: 'the pen',
      speak: 'la pluma',
      build: () => {
        const g = new THREE.Group();
        g.position.set(-1.95, 0.78, 0.78);
        g.rotation.y = 0.4;
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.013, 0.17, 12),
          new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
        );
        barrel.rotation.z = Math.PI / 2;
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.013, 0.04, 12),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
        );
        tip.rotation.z = -Math.PI / 2;
        tip.position.x = 0.105;
        const clip = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.005, 0.006),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
        );
        clip.position.set(-0.04, 0.015, 0);
        g.add(barrel, tip, clip);
        return g;
      },
    },
    {
      id: 'silla',
      spanish: 'la silla',
      english: 'the chair',
      speak: 'la silla',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.1, 0, -1.85);
        const mat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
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
      english: 'the backpack',
      speak: 'la mochila',
      build: () => {
        const g = new THREE.Group();
        g.position.set(1.62, 0, -1.75);
        g.rotation.y = -0.35;
        const mainMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 });
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
        const zipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 });

        // Main lower body + rounded dome top
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.18), mainMat);
        body.position.y = 0.18;
        const dome = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.18, 16, 1, false, 0, Math.PI),
          mainMat
        );
        dome.rotation.x = Math.PI / 2;
        dome.rotation.z = -Math.PI / 2;
        dome.position.y = 0.34;
        // Top carry loop
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), strapMat);
        loop.position.set(0, 0.5, -0.02);
        // Front zippered pocket
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.065), darkMat);
        pocket.position.set(0, 0.13, 0.11);
        const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.01), zipMat);
        zipper.position.set(0, 0.21, 0.144);
        // Shoulder straps on back
        for (const sx of [-0.09, 0.09]) {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.03), strapMat);
          strap.position.set(sx, 0.23, -0.105);
          strap.rotation.x = 0.1;
          g.add(strap);
        }
        // Side mesh pocket with blue water bottle!
        const sidePocket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.1), strapMat);
        sidePocket.position.set(0.175, 0.11, 0);
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.17, 10),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
        );
        bottle.position.set(0.185, 0.19, 0);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        cap.position.set(0.185, 0.285, 0);

        g.add(body, dome, loop, pocket, zipper, sidePocket, bottle, cap);
        return g;
      },
    },
    {
      id: 'puerta',
      spanish: 'la puerta',
      english: 'the door',
      speak: 'la puerta',
      build: () => {
        const g = new THREE.Group();
        g.position.set(4.76, 1.1, 1.65);
        g.rotation.y = -Math.PI / 2;
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(1.02, 2.2, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 })
        );
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.12, 2.26, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x451a03 })
        );
        const knob = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
        );
        knob.position.set(0.38, -0.05, 0.05);
        g.add(frame, door, knob);
        return g;
      },
    },
    {
      id: 'ventana',
      spanish: 'la ventana',
      english: 'the window',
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
        const barV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.03), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        barV.position.z = 0.035;
        const barH = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        barH.position.z = 0.035;
        g.add(frame, glass, barV, barH);
        return g;
      },
    },

    // Detailed Miniature Campus Dioramas (7)
    {
      id: 'biblioteca',
      spanish: 'la biblioteca',
      english: 'the library',
      speak: 'la biblioteca',
      build: () => {
        const g = makeDioramaBase(0xd6d3d1);
        g.position.set(-4.42, 0.93, -2.6);
        g.rotation.y = Math.PI / 2;
        const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
        const colors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed];
        for (let i = -1; i <= 1; i++) {
          const bx = i * 0.18;
          const caseBack = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.07), wood);
          caseBack.position.set(bx, 0.19, -0.14);
          g.add(caseBack);
          for (let row = 0; row < 3; row++) {
            for (let b = 0; b < 4; b++) {
              const book = new THREE.Mesh(
                new THREE.BoxGeometry(0.025, 0.065, 0.055),
                new THREE.MeshStandardMaterial({ color: colors[(row + b + i + 3) % colors.length] })
              );
              book.position.set(bx - 0.045 + b * 0.03, 0.095 + row * 0.09, -0.125);
              g.add(book);
            }
          }
        }
        // Reading table + classic green banker's lamp
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.14), wood);
        tbl.position.set(0, 0.085, 0.09);
        const lampShade = new THREE.Mesh(
          new THREE.ConeGeometry(0.03, 0.035, 8),
          new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x16a34a, emissiveIntensity: 0.3 })
        );
        lampShade.position.set(0.07, 0.175, 0.09);
        const openBook = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.015, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xfef9c3 })
        );
        openBook.position.set(-0.04, 0.135, 0.09);
        g.add(tbl, lampShade, openBook);
        return g;
      },
    },
    {
      id: 'cafeteria',
      spanish: 'la cafetería',
      english: 'the cafeteria',
      speak: 'la cafetería',
      build: () => {
        const floorTex = createCanvasTexture({ width: 128, height: 128, background: '#ffffff', radius: 0 }, (ctx) => {
          ctx.fillStyle = '#cbd5e1';
          for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
              if ((x + y) % 2 === 0) ctx.fillRect(x * 16, y * 16, 16, 16);
            }
          }
        });
        const g = makeDioramaBase(0xffffff);
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.008, 0.42),
          new THREE.MeshStandardMaterial({ map: floorTex })
        );
        tile.position.y = 0.05;
        g.add(tile);
        g.position.set(-4.42, 0.93, -1.4);
        g.rotation.y = Math.PI / 2;
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.12, 0.1),
          new THREE.MeshStandardMaterial({ color: 0xea580c })
        );
        counter.position.set(0, 0.11, -0.13);
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.06, 0.01),
          new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 })
        );
        guard.position.set(0, 0.2, -0.09);
        g.add(counter, guard);
        for (const tx of [-0.15, 0.15]) {
          const tblTop = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.085, 0.02, 14),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc })
          );
          tblTop.position.set(tx, 0.13, 0.1);
          const tblPed = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.025, 0.08, 8),
            new THREE.MeshStandardMaterial({ color: 0x334155 })
          );
          tblPed.position.set(tx, 0.09, 0.1);
          const plate = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.02, 0.01, 10),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
          );
          plate.position.set(tx, 0.145, 0.1);
          g.add(tblTop, tblPed, plate);
        }
        return g;
      },
    },
    {
      id: 'casa',
      spanish: 'la casa',
      english: 'the house',
      speak: 'la casa',
      build: () => {
        const g = makeDioramaBase(0x4ade80);
        g.position.set(-4.42, 0.93, -0.2);
        g.rotation.y = Math.PI / 2;
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.2, 0.24),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
        );
        walls.position.y = 0.15;
        // Gabled roof (prism built with 4-sided cone rotated + stretched)
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(0.25, 0.15, 4),
          new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 })
        );
        roof.position.y = 0.32;
        roof.rotation.y = Math.PI / 4;
        const chimney = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.12, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12 })
        );
        chimney.position.set(0.09, 0.34, -0.05);
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.12, 0.02),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        door.position.set(0, 0.11, 0.125);
        const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.3 });
        for (const wx of [-0.09, 0.09]) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), winMat);
          w.position.set(wx, 0.17, 0.125);
          g.add(w);
        }
        const bush = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0x15803d })
        );
        bush.position.set(-0.21, 0.08, 0.1);
        g.add(walls, roof, chimney, door, bush);
        return g;
      },
    },
    {
      id: 'estadio',
      spanish: 'el estadio',
      english: 'the stadium',
      speak: 'el estadio',
      build: () => {
        const g = makeDioramaBase(0x334155);
        g.position.set(-4.42, 0.93, 1.0);
        g.rotation.y = Math.PI / 2;

        // Painted green soccer pitch
        const pitchTex = createCanvasTexture({ width: 256, height: 192, background: '#16a34a', radius: 0 }, (ctx, w, h) => {
          ctx.fillStyle = '#15803d';
          for (let i = 0; i < 8; i += 2) ctx.fillRect((i * w) / 8, 0, w / 8, h);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 10, w - 20, h - 20);
          ctx.beginPath();
          ctx.moveTo(w / 2, 10);
          ctx.lineTo(w / 2, h - 10);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeRect(10, h / 2 - 36, 30, 72);
          ctx.strokeRect(w - 40, h / 2 - 36, 30, 72);
        });
        const pitch = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.015, 0.26),
          new THREE.MeshStandardMaterial({ map: pitchTex })
        );
        pitch.position.y = 0.055;
        g.add(pitch);

        // Two white soccer goals
        const goalMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (const gx of [-0.18, 0.18]) {
          const goal = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 0.09), goalMat);
          goal.position.set(gx, 0.08, 0);
          g.add(goal);
        }

        // Tiered stands with speckled crowd texture around all 4 sides
        const crowdTex = createCanvasTexture({ width: 128, height: 64, background: '#64748b', radius: 0 }, (ctx) => {
          const dots = ['#ef4444', '#3b82f6', '#fbbf24', '#ffffff', '#22c55e'];
          for (let y = 6; y < 60; y += 10) {
            for (let x = 6; x < 124; x += 8) {
              ctx.fillStyle = dots[(x + y) % dots.length];
              ctx.fillRect(x, y, 4, 5);
            }
          }
        });
        const standMat = new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.7 });
        const standN = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.075), standMat);
        standN.position.set(0, 0.11, -0.17);
        const standS = standN.clone();
        standS.position.z = 0.17;
        const standW = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.28), standMat);
        standW.position.set(-0.23, 0.11, 0);
        const standE = standW.clone();
        standE.position.x = 0.23;
        g.add(standN, standS, standW, standE);

        // 4 corner floodlight towers
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
        const headMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0.7 });
        for (const [lx, lz] of [
          [-0.24, -0.18],
          [0.24, -0.18],
          [-0.24, 0.18],
          [0.24, 0.18],
        ]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.28, 6), poleMat);
          pole.position.set(lx, 0.19, lz);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.02), headMat);
          head.position.set(lx, 0.33, lz);
          head.lookAt(0, 0.05, 0);
          g.add(pole, head);
        }
        return g;
      },
    },
    {
      id: 'laboratorio',
      spanish: 'el laboratorio',
      english: 'the laboratory',
      speak: 'el laboratorio',
      build: () => {
        const g = makeDioramaBase(0xe2e8f0);
        g.position.set(4.42, 0.93, -2.5);
        g.rotation.y = -Math.PI / 2;

        const bench = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.12, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
        );
        bench.position.set(0, 0.11, -0.02);
        g.add(bench);

        // Mini microscope on left of bench
        const scopeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.3 });
        const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.08), scopeMat);
        scopeBase.position.set(-0.15, 0.18, 0);
        const scopeArm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.02), scopeMat);
        scopeArm.position.set(-0.17, 0.24, -0.02);
        const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 8), scopeMat);
        scopeTube.position.set(-0.15, 0.27, 0.01);
        scopeTube.rotation.x = 0.35;
        g.add(scopeBase, scopeArm, scopeTube);

        // Conical flasks with colored glowing liquids
        const liquids = [0x22c55e, 0x38bdf8, 0xa855f7];
        liquids.forEach((c, i) => {
          const fx = 0.01 + i * 0.08;
          const flaskBody = new THREE.Mesh(
            new THREE.ConeGeometry(0.035, 0.075, 12),
            new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })
          );
          flaskBody.position.set(fx, 0.21, 0.02);
          const flaskNeck = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.035, 10),
            new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 })
          );
          flaskNeck.position.set(fx, 0.255, 0.02);
          g.add(flaskBody, flaskNeck);
        });

        // Test tube rack at back-right
        const rack = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.03, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x92400e })
        );
        rack.position.set(0.09, 0.185, -0.08);
        g.add(rack);
        for (let t = 0; t < 4; t++) {
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8),
            new THREE.MeshStandardMaterial({ color: t % 2 === 0 ? 0xf43f5e : 0xfacc15, emissive: t % 2 === 0 ? 0xf43f5e : 0xfacc15, emissiveIntensity: 0.3 })
          );
          tube.position.set(0.045 + t * 0.03, 0.22, -0.08);
          g.add(tube);
        }
        return g;
      },
    },
    {
      id: 'libreria',
      spanish: 'la librería',
      english: 'the bookstore',
      speak: 'la librería',
      build: () => {
        const g = makeDioramaBase(0xfde68a);
        g.position.set(4.42, 0.93, -1.45);
        g.rotation.y = -Math.PI / 2;
        const shop = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.28, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 })
        );
        shop.position.set(0, 0.19, -0.03);
        const awningTex = createCanvasTexture({ width: 128, height: 64, background: '#ffffff', radius: 0 }, (ctx) => {
          ctx.fillStyle = '#dc2626';
          for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 16, 64);
        });
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.035, 0.15),
          new THREE.MeshStandardMaterial({ map: awningTex })
        );
        awning.position.set(0, 0.26, 0.12);
        awning.rotation.x = 0.32;
        const windowBg = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.14, 0.03),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.45 })
        );
        windowBg.position.set(-0.06, 0.15, 0.085);
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.18, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x451a03 })
        );
        door.position.set(0.14, 0.14, 0.085);
        // Tiny books displayed in the storefront window
        for (const [bx, c] of [
          [-0.12, 0x2563eb],
          [-0.06, 0x16a34a],
          [0, 0xdc2626],
        ] as Array<[number, number]>) {
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(0.04, 0.06, 0.02),
            new THREE.MeshStandardMaterial({ color: c })
          );
          bk.position.set(bx, 0.14, 0.105);
          g.add(bk);
        }
        g.add(shop, awning, windowBg, door);
        return g;
      },
    },
    {
      id: 'universidad',
      spanish: 'la universidad',
      english: 'the university',
      speak: 'la universidad',
      build: () => {
        const g = makeDioramaBase(0x86efac);
        g.position.set(4.42, 0.93, -0.4);
        g.rotation.y = -Math.PI / 2;
        const hall = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.2, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 })
        );
        hall.position.y = 0.15;
        const steps = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.04, 0.1),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
        );
        steps.position.set(0, 0.065, 0.14);
        const pediment = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.09, 4),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        pediment.position.set(0, 0.27, 0.06);
        pediment.rotation.y = Math.PI / 4;
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.36, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc })
        );
        tower.position.set(0, 0.28, -0.02);
        const dial = new THREE.Mesh(
          new THREE.CircleGeometry(0.036, 12),
          new THREE.MeshBasicMaterial({ color: 0x0f172a })
        );
        dial.position.set(0, 0.38, 0.042);
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.085, 0.14, 4),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.4 })
        );
        spire.position.set(0, 0.52, -0.02);
        spire.rotation.y = Math.PI / 4;
        for (const cx of [-0.15, -0.05, 0.05, 0.15]) {
          const col = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.02, 0.2, 10),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
          );
          col.position.set(cx, 0.15, 0.12);
          g.add(col);
        }
        g.add(hall, steps, pediment, tower, dial, spire);
        return g;
      },
    },
  ];

  interface PropEntry {
    def: ClasePropDef;
    mesh: THREE.Group;
    alive: boolean;
    respawnTimer: number;
  }

  const entries: PropEntry[] = props.map((def) => {
    const mesh = def.build();
    group.add(mesh);
    return { def, mesh, alive: true, respawnTimer: 0 };
  });

  let queue: PropEntry[] = [];
  let current: PropEntry | null = null;
  let active = false;
  let usedHint = false;
  let masteredCount = 0;

  const updateBanner = (hintLine?: string) => {
    if (!current) return;
    const sub =
      hintLine ?? `Quiz 1: La Clase  ·  Cleared: ${masteredCount}/${entries.length}`;
    hud.setPrompt(`Dispara a: ${current.def.spanish}`, sub);
  };

  const advance = () => {
    usedHint = false;
    current = queue.shift() ?? null;
    if (!current) {
      markQuizPassed('la-clase');
      playChime('victory');
      hud.refreshTally();
      hud.setPrompt('¡Excelente! Quiz 1 Passed!', 'All 26 classroom items & dioramas mastered!');
      setTimeout(() => {
        if (active) onComplete();
      }, 2200);
      return;
    }
    // Ensure respawned prop is visible if it was waiting on timer
    if (current.respawnTimer > 0) {
      current.respawnTimer = 0;
      current.mesh.visible = true;
      current.mesh.scale.setScalar(1);
    }
    updateBanner();
    speakSpanish(current.def.speak, `clase:${current.def.id}`);
  };

  return {
    id: 'la-clase',
    group,
    start() {
      active = true;
      group.visible = true;
      masteredCount = 0;
      usedHint = false;
      for (const e of entries) {
        e.alive = true;
        e.respawnTimer = 0;
        e.mesh.visible = true;
        e.mesh.scale.setScalar(1);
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
      if (current) speakSpanish(current.def.speak, `clase:${current.def.id}`);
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
          id: `clase:${e.def.id}`,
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
                masteredCount += 1;
              }
              advance();
              return 'explode';
            }
            speakSpanish(current.def.speak, `clase:${current.def.id}`);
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
            e.mesh.scale.setScalar(1);
          }
        }
      }
    },
  };
}
