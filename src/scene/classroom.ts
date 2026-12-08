import * as THREE from 'three';
import { createCanvasTexture } from '../ui/canvasTexture';

export interface ClassroomShell {
  root: THREE.Group;
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  deskTopCenter: THREE.Vector3;
  decorGroup: THREE.Group;
  setDecorVisible: (visible: boolean) => void;
  update: (elapsed: number) => void;
}

export const ROOM_W = 9.6;
export const ROOM_D = 8.2;
export const ROOM_H = 3.6;

export function buildClassroom(): ClassroomShell {
  const root = new THREE.Group();
  const decorGroup = new THREE.Group();
  root.add(decorGroup);

  // Quest-friendly bright classroom lighting
  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x94a3b8, 1.2);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff7ed, 1.25);
  sun.position.set(-4.5, 4.8, 2.5);
  root.add(sun);

  const fill = new THREE.DirectionalLight(0xe0f2fe, 0.45);
  fill.position.set(4.0, 3.0, 3.5);
  root.add(fill);

  // Wood plank floor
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
  floorTex.repeat.set(5, 4);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_W, ROOM_D),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 })
  );
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_W, ROOM_D),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM_H;
  root.add(ceiling);

  // Walls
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

  makeWall(ROOM_W, ROOM_H, 0, ROOM_H / 2, -ROOM_D / 2, 0);
  makeWall(ROOM_W, ROOM_H, 0, ROOM_H / 2, ROOM_D / 2, Math.PI);
  makeWall(ROOM_D, ROOM_H, -ROOM_W / 2, ROOM_H / 2, 0, Math.PI / 2);
  makeWall(ROOM_D, ROOM_H, ROOM_W / 2, ROOM_H / 2, 0, -Math.PI / 2);

  // Chalkboard frame (permanent structural board at front wall)
  const boardBacking = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 2.15, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 })
  );
  boardBacking.position.set(0, 1.82, -ROOM_D / 2 + 0.04);
  root.add(boardBacking);

  const frameBorderMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(4.94, 0.09, 0.1), frameBorderMat);
  topTrim.position.set(0, 2.91, -ROOM_D / 2 + 0.06);
  const botTray = new THREE.Mesh(new THREE.BoxGeometry(4.94, 0.08, 0.18), frameBorderMat);
  botTray.position.set(0, 0.74, -ROOM_D / 2 + 0.09);
  root.add(topTrim, botTray);

  // Diorama & book display shelves along left and right walls
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const leftShelf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 4.8), shelfMat);
  leftShelf.position.set(-ROOM_W / 2 + 0.36, 0.9, -0.8);
  const leftSupport1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.08), shelfMat);
  leftSupport1.position.set(-ROOM_W / 2 + 0.34, 0.44, -2.9);
  const leftSupport2 = leftSupport1.clone();
  leftSupport2.position.z = 1.3;
  root.add(leftShelf, leftSupport1, leftSupport2);

  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 3.2), shelfMat);
  rightShelf.position.set(ROOM_W / 2 - 0.36, 0.9, -1.5);
  const rightSupport1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.08), shelfMat);
  rightSupport1.position.set(ROOM_W / 2 - 0.34, 0.44, -2.9);
  const rightSupport2 = rightSupport1.clone();
  rightSupport2.position.z = -0.1;
  root.add(rightShelf, rightSupport1, rightSupport2);

  // Teacher's desk (el escritorio) at front-center, used in Quiz 2 & Quiz 4
  const deskWood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 0, -1.85);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.76), deskWood);
  deskTop.position.y = 0.75;
  const deskDrawer = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.66, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
  );
  deskDrawer.position.set(0.43, 0.36, 0);
  deskGroup.add(deskTop, deskDrawer);
  for (const lx of [-0.6, 0.6]) {
    for (const lz of [-0.31, 0.31]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), deskWood);
      leg.position.set(lx, 0.36, lz);
      deskGroup.add(leg);
    }
  }
  root.add(deskGroup);

  // Decorative classroom details (hidden during Quiz 1 so destructible objects replace them cleanly)
  const decorClock = new THREE.Group();
  decorClock.position.set(-2.95, 2.75, -ROOM_D / 2 + 0.05);
  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  clockFace.position.z = 0.028;
  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.12, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  hourHand.geometry.translate(0, 0.045, 0);
  hourHand.position.z = 0.034;
  const minuteHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.18, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  minuteHand.geometry.translate(0, 0.07, 0);
  minuteHand.position.z = 0.038;
  decorClock.add(clockRim, clockFace, hourHand, minuteHand);
  decorGroup.add(decorClock);

  // Decorative window on left wall
  const decorWin = new THREE.Group();
  decorWin.position.set(-ROOM_W / 2 + 0.04, 2.05, 2.55);
  decorWin.rotation.y = Math.PI / 2;
  const winFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.15, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.34, 0.98),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  winGlass.position.z = 0.03;
  decorWin.add(winFrame, winGlass);
  decorGroup.add(decorWin);

  // Decorative door on right wall
  const decorDoor = new THREE.Group();
  decorDoor.position.set(ROOM_W / 2 - 0.04, 1.1, 1.65);
  decorDoor.rotation.y = -Math.PI / 2;
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 2.2, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 })
  );
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.3 })
  );
  knob.position.set(0.38, -0.05, 0.05);
  decorDoor.add(doorMesh, knob);
  decorGroup.add(decorDoor);

  // Student desk & chair on back-left for ambiance + book placement
  const studentTable = new THREE.Group();
  studentTable.position.set(-2.35, 0, 0.85);
  const stTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.06, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
  );
  stTop.position.y = 0.72;
  studentTable.add(stTop);
  for (const lx of [-0.55, 0.55]) {
    for (const lz of [-0.3, 0.3]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      leg.position.set(lx, 0.35, lz);
      studentTable.add(leg);
    }
  }
  decorGroup.add(studentTable);

  return {
    root,
    decorGroup,
    deskTopCenter: new THREE.Vector3(0, 0.785, -1.85),
    roomBounds: {
      minX: -ROOM_W / 2 + 0.85,
      maxX: ROOM_W / 2 - 0.85,
      minZ: -ROOM_D / 2 + 0.9,
      maxZ: ROOM_D / 2 - 0.65,
    },
    setDecorVisible(visible) {
      decorGroup.visible = visible;
    },
    update() {
      const now = new Date();
      const mins = now.getMinutes() + now.getSeconds() / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      hourHand.rotation.z = -(hrs / 12) * Math.PI * 2;
      minuteHand.rotation.z = -(mins / 60) * Math.PI * 2;
    },
  };
}
