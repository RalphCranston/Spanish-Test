import * as THREE from 'three';
import { LOCUS_OBJECTS, type LocusObjectDef } from '../data/curriculum';
import { createCanvasTexture } from '../ui/canvasTexture';

export interface LocusInstance {
  def: LocusObjectDef;
  group: THREE.Group;
  anchorLocal: THREE.Vector3;
  ring: THREE.Mesh;
  baseEmissiveMeshes: Array<{ mesh: THREE.Mesh; baseColor: number }>;
}

export interface ClassroomHandle {
  root: THREE.Group;
  loci: Map<string, LocusInstance>;
  interactiveMeshes: THREE.Object3D[];
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  setHoveredLocus: (locusId: string | null) => void;
  markLocusFound: (locusId: string, found: boolean) => void;
  update: (elapsed: number) => void;
}

function tagLocus(obj: THREE.Object3D, locusId: string, interactiveMeshes: THREE.Object3D[], emissiveList: Array<{ mesh: THREE.Mesh; baseColor: number }>): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.userData.locusId = locusId;
      interactiveMeshes.push(m);
      const mat = m.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        emissiveList.push({ mesh: m, baseColor: mat.emissive.getHex() });
      }
    }
  });
}

export function buildClassroom(): ClassroomHandle {
  const root = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const loci = new Map<string, LocusInstance>();

  const W = 8.4;
  const D = 7.4;
  const H = 3.4;

  // Lighting: Quest-friendly hemisphere + directional sun (no heavy real-time shadow maps needed)
  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x94a3b8, 1.15);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff7ed, 1.25);
  sun.position.set(-4.5, 4.5, 2.2);
  root.add(sun);

  const fill = new THREE.DirectionalLight(0xe0f2fe, 0.45);
  fill.position.set(4, 2.8, 3.5);
  root.add(fill);

  // Floor (warm wood planks procedural texture)
  const floorTex = createCanvasTexture(
    { width: 512, height: 512, background: '#b47b48', radius: 0 },
    (ctx, w, h) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b97f4c' : '#ae7442';
        ctx.fillRect(0, (i * h) / 8, w, h / 8);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(0, (i * h) / 8, w, 3);
      }
    }
  );
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 })
  );
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);

  // Walls (warm cream stucco)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5ecd7, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });

  const makeWall = (w: number, h: number, x: number, y: number, z: number, rotY: number) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    wall.position.set(x, y, z);
    wall.rotation.y = rotY;
    root.add(wall);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.05), trimMat);
    trim.position.set(x, 0.07, z);
    trim.rotation.y = rotY;
    root.add(trim);
  };

  makeWall(W, H, 0, H / 2, -D / 2, 0); // front
  makeWall(W, H, 0, H / 2, D / 2, Math.PI); // back
  makeWall(D, H, -W / 2, H / 2, 0, Math.PI / 2); // left
  makeWall(D, H, W / 2, H / 2, 0, -Math.PI / 2); // right

  // Helper to register each locus
  const registerLocus = (
    id: string,
    buildFn: (group: THREE.Group) => THREE.Vector3,
    ringPos: THREE.Vector3,
    ringRadius = 0.35
  ) => {
    const def = LOCUS_OBJECTS.find((l) => l.id === id);
    if (!def) return;
    const group = new THREE.Group();
    const anchorLocal = buildFn(group);
    root.add(group);

    const emissiveList: Array<{ mesh: THREE.Mesh; baseColor: number }> = [];
    tagLocus(group, id, interactiveMeshes, emissiveList);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius * 0.78, ringRadius, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.32,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(ringPos);
    root.add(ring);

    loci.set(id, { def, group, anchorLocal, ring, baseEmissiveMeshes: emissiveList });
  };

  // 1. La pizarra (front wall chalkboard)
  registerLocus(
    'pizarra',
    (g) => {
      g.position.set(-0.6, 1.55, -D / 2 + 0.06);
      const boardTex = createCanvasTexture(
        { width: 1024, height: 512, background: '#14532d', borderColor: '#78350f', borderWidth: 18, radius: 8 },
        (ctx, w) => {
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 46px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('¡Bienvenidos a la clase de español!', w / 2, 85);

          ctx.fillStyle = '#fde68a';
          ctx.font = '600 30px system-ui, sans-serif';
          ctx.fillText('Method of Loci: Point & click any object in the room', w / 2, 150);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = '26px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('• Verbos -AR:  -o, -as, -a, -amos, -an', 70, 230);
          ctx.fillText('• SER:  soy, eres, es, somos, son', 70, 285);
          ctx.fillText('• La hora:  Es la una  |  Son las dos...', 70, 340);
          ctx.fillText('• Gustar:  Me gusta la música  |  Me gustan los libros', 70, 395);
          ctx.fillStyle = '#86efac';
          ctx.fillText('Tip: Use "Loci Quiz" on the HUD or Flashcard Board ->', 70, 455);
        }
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.55, 0.06),
        new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 })
      );
      g.add(board);

      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.05, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
      );
      tray.position.set(0, -0.79, 0.07);
      g.add(tray);

      return new THREE.Vector3(-0.6, 2.5, -D / 2 + 0.2);
    },
    new THREE.Vector3(-0.6, 0.015, -D / 2 + 0.3),
    0.5
  );

  // 2. El borrador (on chalkboard tray)
  registerLocus(
    'borrador',
    (g) => {
      g.position.set(-1.3, 0.82, -D / 2 + 0.14);
      const felt = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
      );
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.03, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
      );
      handle.position.y = 0.04;
      g.add(felt, handle);
      return new THREE.Vector3(-1.3, 1.15, -D / 2 + 0.25);
    },
    new THREE.Vector3(-1.3, 0.015, -D / 2 + 0.28),
    0.24
  );

  // 3. La tiza (chalk sticks beside eraser)
  registerLocus(
    'tiza',
    (g) => {
      g.position.set(-0.92, 0.81, -D / 2 + 0.14);
      const chalkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10), chalkMat);
      c1.rotation.z = Math.PI / 2;
      const c2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.11, 10),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.95 })
      );
      c2.rotation.z = Math.PI / 2;
      c2.rotation.y = 0.25;
      c2.position.set(0.02, 0.02, 0.03);
      g.add(c1, c2);
      return new THREE.Vector3(-0.92, 1.12, -D / 2 + 0.25);
    },
    new THREE.Vector3(-0.92, 0.015, -D / 2 + 0.28),
    0.22
  );

  // 4. El reloj (wall clock above chalkboard with live hands)
  let hourHand!: THREE.Mesh;
  let minuteHand!: THREE.Mesh;
  registerLocus(
    'reloj',
    (g) => {
      g.position.set(-0.6, 2.75, -D / 2 + 0.06);
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.06, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      rim.rotation.x = Math.PI / 2;
      g.add(rim);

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
            ctx.fillText(String(n), w / 2 + Math.cos(ang) * 92, h / 2 + Math.sin(ang) * 92);
          }
        }
      );
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.28, 28),
        new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 })
      );
      face.position.z = 0.032;
      g.add(face);

      hourHand = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.14, 0.01),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      hourHand.geometry.translate(0, 0.055, 0);
      hourHand.position.z = 0.04;
      g.add(hourHand);

      minuteHand = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.21, 0.01),
        new THREE.MeshStandardMaterial({ color: 0xdc2626 })
      );
      minuteHand.geometry.translate(0, 0.085, 0);
      minuteHand.position.z = 0.046;
      g.add(minuteHand);

      return new THREE.Vector3(-0.6, 2.35, -D / 2 + 0.25);
    },
    new THREE.Vector3(-0.6, 0.015, -D / 2 + 0.5),
    0.28
  );

  // 5. El mapa (left wall map)
  registerLocus(
    'mapa',
    (g) => {
      g.position.set(-W / 2 + 0.05, 1.7, -1.65);
      g.rotation.y = Math.PI / 2;
      const mapTex = createCanvasTexture(
        { width: 512, height: 384, background: '#bae6fd', borderColor: '#78350f', borderWidth: 16, radius: 6 },
        (ctx) => {
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.ellipse(150, 175, 75, 110, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.ellipse(340, 185, 90, 95, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 34px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('EL MAPA DEL MUNDO', 256, 52);
        }
      );
      const mapMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.0, 0.04),
        new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.7 })
      );
      g.add(mapMesh);
      return new THREE.Vector3(-W / 2 + 0.25, 2.35, -1.65);
    },
    new THREE.Vector3(-W / 2 + 0.45, 0.015, -1.65),
    0.34
  );

  // 6. El escritorio (teacher's desk front-left)
  registerLocus(
    'escritorio',
    (g) => {
      g.position.set(-1.7, 0, -2.15);
      const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.75), wood);
      top.position.y = 0.75;
      g.add(top);

      const drawerBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.65, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
      );
      drawerBox.position.set(0.42, 0.36, 0);
      g.add(drawerBox);

      for (const lx of [-0.6, 0.6]) {
        for (const lz of [-0.31, 0.31]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), wood);
          leg.position.set(lx, 0.36, lz);
          g.add(leg);
        }
      }
      return new THREE.Vector3(-1.7, 1.1, -2.15);
    },
    new THREE.Vector3(-1.7, 0.015, -2.15),
    0.55
  );

  // 7. La papelera (wastebasket next to teacher's desk)
  registerLocus(
    'papelera',
    (g) => {
      g.position.set(-2.6, 0, -2.15);
      const bin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.15, 0.42, 16),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 })
      );
      bin.position.y = 0.21;
      g.add(bin);
      const paperBall = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.08, 0),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
      );
      paperBall.position.set(0.02, 0.4, 0);
      g.add(paperBall);
      return new THREE.Vector3(-2.6, 0.75, -2.15);
    },
    new THREE.Vector3(-2.6, 0.015, -2.15),
    0.32
  );

  // 8. La mesa (study table center-left)
  registerLocus(
    'mesa',
    (g) => {
      g.position.set(-1.25, 0, 0.35);
      const tableMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.3, roughness: 0.5 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.9), tableMat);
      top.position.y = 0.75;
      g.add(top);

      for (const lx of [-0.66, 0.66]) {
        for (const lz of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.73, 10), legMat);
          leg.position.set(lx, 0.365, lz);
          g.add(leg);
        }
      }
      return new THREE.Vector3(-1.25, 1.05, 0.35);
    },
    new THREE.Vector3(-1.25, 0.015, 0.35),
    0.6
  );

  // 9. El libro (on top of the study table)
  registerLocus(
    'libro',
    (g) => {
      g.position.set(-1.55, 0.82, 0.25);
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.05, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 })
      );
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.035, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 })
      );
      pages.position.x = 0.015;
      g.add(cover, pages);
      return new THREE.Vector3(-1.55, 1.15, 0.25);
    },
    new THREE.Vector3(-1.55, 0.79, 0.25),
    0.25
  );

  // 10. La calculadora (on table)
  registerLocus(
    'calculadora',
    (g) => {
      g.position.set(-1.05, 0.8, 0.5);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.025, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.008, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.3 })
      );
      screen.position.set(0, 0.014, -0.055);
      g.add(body, screen);
      return new THREE.Vector3(-1.05, 1.12, 0.5);
    },
    new THREE.Vector3(-1.05, 0.79, 0.5),
    0.2
  );

  // 11. El papel (sheet on table)
  registerLocus(
    'papel',
    (g) => {
      g.position.set(-0.75, 0.79, 0.25);
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.008, 0.31),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
      );
      sheet.rotation.y = 0.12;
      g.add(sheet);
      return new THREE.Vector3(-0.75, 1.1, 0.25);
    },
    new THREE.Vector3(-0.75, 0.79, 0.25),
    0.22
  );

  // 12. La pluma (pen on top of the paper)
  registerLocus(
    'pluma',
    (g) => {
      g.position.set(-0.73, 0.805, 0.26);
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.19, 10),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.rotation.y = -0.35;
      g.add(barrel);
      return new THREE.Vector3(-0.73, 1.18, 0.26);
    },
    new THREE.Vector3(-0.73, 0.802, 0.26),
    0.16
  );

  // 13. La silla (chair in front of table)
  registerLocus(
    'silla',
    (g) => {
      g.position.set(-1.25, 0, 1.12);
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), seatMat);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.05), seatMat);
      back.position.set(0, 0.7, 0.21);
      g.add(seat, back);

      for (const lx of [-0.19, 0.19]) {
        for (const lz of [-0.19, 0.19]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), legMat);
          leg.position.set(lx, 0.22, lz);
          g.add(leg);
        }
      }
      return new THREE.Vector3(-1.25, 1.05, 1.12);
    },
    new THREE.Vector3(-1.25, 0.015, 1.12),
    0.38
  );

  // 14. La mochila (backpack next to the chair)
  registerLocus(
    'mochila',
    (g) => {
      g.position.set(-1.82, 0, 1.1);
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.44, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 })
      );
      bag.position.y = 0.22;
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 })
      );
      pocket.position.set(0, 0.16, 0.12);
      g.add(bag, pocket);
      return new THREE.Vector3(-1.82, 0.72, 1.1);
    },
    new THREE.Vector3(-1.82, 0.015, 1.1),
    0.32
  );

  // 15. La puerta (right wall classroom door)
  registerLocus(
    'puerta',
    (g) => {
      g.position.set(W / 2 - 0.05, 1.1, 1.2);
      g.rotation.y = -Math.PI / 2;
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 2.2, 0.07),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 })
      );
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
      );
      knob.position.set(0.38, -0.05, 0.06);
      g.add(door, knob);
      return new THREE.Vector3(W / 2 - 0.3, 1.9, 1.2);
    },
    new THREE.Vector3(W / 2 - 0.45, 0.015, 1.2),
    0.45
  );

  // 16. La ventana (left wall sunlit window)
  registerLocus(
    'ventana',
    (g) => {
      g.position.set(-W / 2 + 0.05, 1.75, 0.9);
      g.rotation.y = Math.PI / 2;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.25, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
      );
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.52, 1.07),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      glass.position.z = 0.035;
      const barV = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 1.1, 0.03),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      );
      barV.position.z = 0.04;
      const barH = new THREE.Mesh(
        new THREE.BoxGeometry(1.54, 0.04, 0.03),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc })
      );
      barH.position.z = 0.04;
      g.add(frame, glass, barV, barH);
      return new THREE.Vector3(-W / 2 + 0.28, 2.5, 0.9);
    },
    new THREE.Vector3(-W / 2 + 0.45, 0.015, 0.9),
    0.4
  );

  const foundSet = new Set<string>();
  let hoveredId: string | null = null;

  const refreshHighlight = (id: string) => {
    const inst = loci.get(id);
    if (!inst) return;
    const isHovered = hoveredId === id;
    const isFound = foundSet.has(id);

    const ringMat = inst.ring.material as THREE.MeshBasicMaterial;
    if (isHovered) {
      ringMat.color.setHex(0x38bdf8);
      ringMat.opacity = 0.92;
    } else if (isFound) {
      ringMat.color.setHex(0x22c55e);
      ringMat.opacity = 0.65;
    } else {
      ringMat.color.setHex(0xfbbf24);
      ringMat.opacity = 0.32;
    }

    for (const item of inst.baseEmissiveMeshes) {
      const mat = item.mesh.material as THREE.MeshStandardMaterial;
      if (isHovered) {
        mat.emissive.setHex(0x1d4ed8);
        mat.emissiveIntensity = 0.35;
      } else {
        mat.emissive.setHex(item.baseColor);
        mat.emissiveIntensity = 1;
      }
    }
  };

  return {
    root,
    loci,
    interactiveMeshes,
    roomBounds: {
      minX: -W / 2 + 0.65,
      maxX: W / 2 - 0.65,
      minZ: -D / 2 + 0.75,
      maxZ: D / 2 - 0.65,
    },
    setHoveredLocus(locusId: string | null) {
      if (hoveredId === locusId) return;
      const prev = hoveredId;
      hoveredId = locusId;
      if (prev) refreshHighlight(prev);
      if (locusId) refreshHighlight(locusId);
    },
    markLocusFound(locusId: string, found: boolean) {
      if (found) foundSet.add(locusId);
      else foundSet.delete(locusId);
      refreshHighlight(locusId);
    },
    update(_elapsed: number) {
      const now = new Date();
      const mins = now.getMinutes() + now.getSeconds() / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      if (hourHand && minuteHand) {
        hourHand.rotation.z = -(hrs / 12) * Math.PI * 2;
        minuteHand.rotation.z = -(mins / 60) * Math.PI * 2;
      }
    },
  };
}
