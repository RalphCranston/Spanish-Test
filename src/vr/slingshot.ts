import * as THREE from 'three';
import { playChime } from '../audio/speech';

export interface ShootTarget {
  id: string;
  mesh: THREE.Object3D;
  onHit: (hitPoint: THREE.Vector3) => 'explode' | 'bounce' | 'ignore';
}

interface Projectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  bounced: boolean;
  age: number;
}

interface Shard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
}

const GRAVITY = -7.5;
const SHOT_SPEED = 14.5;
const SHARD_COLORS = [0xfbbf24, 0x38bdf8, 0x4ade80, 0xfb7185, 0xa78bfa, 0xf8fafc];

export interface SlingshotHandle {
  model: THREE.Group;
  setVisible: (visible: boolean) => void;
  attachToParent: (parent: THREE.Object3D, isDesktop: boolean) => void;
  aimDesktopAt: (worldPoint: THREE.Vector3) => void;
  updateVrArc: (origin: THREE.Vector3, dir: THREE.Vector3, show: boolean) => void;
  fireFromRay: (origin: THREE.Vector3, dir: THREE.Vector3) => void;
  spawnExplosion: (center: THREE.Vector3, colorHex?: number) => void;
  update: (dt: number, targets: ShootTarget[]) => void;
}

function buildSlingshotModel(): {
  group: THREE.Group;
  bandLeft: THREE.Mesh;
  bandRight: THREE.Mesh;
  pouchBall: THREE.Mesh;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });

  // Handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.13, 10), gripMat);
  handle.position.set(0, -0.06, 0);
  group.add(handle);

  // Left and right Y-fork prongs
  const leftFork = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.11, 8), woodMat);
  leftFork.position.set(-0.042, 0.045, 0);
  leftFork.rotation.z = 0.42;
  group.add(leftFork);

  const rightFork = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.11, 8), woodMat);
  rightFork.position.set(0.042, 0.045, 0);
  rightFork.rotation.z = -0.42;
  group.add(rightFork);

  // Rubber bands (stretched from fork tips to pouch)
  const bandLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6), bandMat);
  bandLeft.position.set(-0.036, 0.075, 0.045);
  bandLeft.rotation.x = Math.PI / 2;
  bandLeft.rotation.z = -0.32;
  group.add(bandLeft);

  const bandRight = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6), bandMat);
  bandRight.position.set(0.036, 0.075, 0.045);
  bandRight.rotation.x = Math.PI / 2;
  bandRight.rotation.z = 0.32;
  group.add(bandRight);

  // Loaded ammo ball in pouch
  const pouchBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.15 })
  );
  pouchBall.position.set(0, 0.082, 0.09);
  group.add(pouchBall);

  return { group, bandLeft, bandRight, pouchBall };
}

export function createSlingshot(scene: THREE.Scene): SlingshotHandle {
  const { group: model, bandLeft, bandRight, pouchBall } = buildSlingshotModel();
  const projectiles: Projectile[] = [];
  const shards: Shard[] = [];

  const ballGeom = new THREE.SphereGeometry(0.042, 12, 12);
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const bounceBallMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    roughness: 0.4,
  });
  const shardGeom = new THREE.BoxGeometry(0.05, 0.05, 0.05);

  // Dotted aim preview (for VR / slingshot feedback)
  const arcDots: THREE.Mesh[] = [];
  const dotGeom = new THREE.SphereGeometry(0.012, 6, 6);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(dotGeom, dotMat);
    d.visible = false;
    scene.add(d);
    arcDots.push(d);
  }

  let recoilTimer = 0;
  let isDesktopMode = true;
  const tempBox = new THREE.Box3();
  const tempSphere = new THREE.Sphere();
  const boxCenter = new THREE.Vector3();
  const closestPt = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const spawnExplosion = (center: THREE.Vector3, colorHex?: number) => {
    for (let i = 0; i < 16; i++) {
      const c = colorHex ?? SHARD_COLORS[i % SHARD_COLORS.length];
      const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
      const m = new THREE.Mesh(shardGeom, mat);
      m.position.copy(center);
      const scale = 0.6 + Math.random() * 0.8;
      m.scale.setScalar(scale);
      scene.add(m);
      shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.5 + Math.random() * 3.8,
          (Math.random() - 0.5) * 4.5
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        age: 0,
        maxAge: 0.65 + Math.random() * 0.35,
      });
    }
  };

  return {
    model,
    setVisible(visible) {
      model.visible = visible;
      if (!visible) {
        for (const d of arcDots) d.visible = false;
      }
    },
    attachToParent(parent, isDesktop) {
      isDesktopMode = isDesktop;
      parent.add(model);
      if (isDesktop) {
        model.position.set(0.24, -0.2, -0.44);
        model.rotation.set(-0.08, 0.12, 0);
      } else {
        model.position.set(0, -0.02, -0.04);
        model.rotation.set(-0.35, 0, 0);
      }
    },
    aimDesktopAt(worldPoint) {
      if (!isDesktopMode || !model.parent) return;
      model.lookAt(worldPoint);
      model.rotateY(Math.PI);
    },
    updateVrArc(origin, dir, show) {
      for (let i = 0; i < arcDots.length; i++) {
        const dot = arcDots[i];
        if (!show) {
          dot.visible = false;
          continue;
        }
        const t = (i + 1) * 0.055;
        dot.position.set(
          origin.x + dir.x * SHOT_SPEED * t,
          origin.y + dir.y * SHOT_SPEED * t + 0.5 * GRAVITY * t * t,
          origin.z + dir.z * SHOT_SPEED * t
        );
        dot.visible = true;
      }
    },
    fireFromRay(origin, dir) {
      const normalized = dir.clone().normalize();
      const mesh = new THREE.Mesh(ballGeom, ballMat);
      mesh.position.copy(origin).addScaledVector(normalized, 0.12);
      scene.add(mesh);

      projectiles.push({
        mesh,
        pos: mesh.position.clone(),
        vel: normalized.multiplyScalar(SHOT_SPEED),
        bounced: false,
        age: 0,
      });

      recoilTimer = 0.16;
      pouchBall.visible = false;
      playChime('shoot');
    },
    spawnExplosion,
    update(dt, targets) {
      // Animate slingshot band snap-back
      if (recoilTimer > 0) {
        recoilTimer = Math.max(0, recoilTimer - dt);
        const snap = recoilTimer / 0.16;
        pouchBall.position.z = 0.09 * (1 - snap);
        bandLeft.scale.y = 0.4 + 0.6 * (1 - snap);
        bandRight.scale.y = 0.4 + 0.6 * (1 - snap);
        if (recoilTimer === 0) pouchBall.visible = true;
      }

      // Update projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.age += dt;
        p.vel.y += GRAVITY * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.mesh.position.copy(p.pos);

        let remove = p.age > 2.4;

        if (!remove && !p.bounced) {
          for (const target of targets) {
            if (!target.mesh.visible) continue;
            tempBox.setFromObject(target.mesh);
            tempBox.expandByScalar(0.05);
            tempSphere.set(p.pos, 0.05);

            if (tempBox.intersectsSphere(tempSphere)) {
              const result = target.onHit(p.pos.clone());
              if (result === 'explode') {
                spawnExplosion(p.pos);
                playChime('explode');
                remove = true;
                break;
              } else if (result === 'bounce') {
                tempBox.getCenter(boxCenter);
                tempBox.clampPoint(p.pos, closestPt);
                normal.subVectors(p.pos, closestPt);
                if (normal.lengthSq() < 1e-5) {
                  normal.subVectors(p.pos, boxCenter);
                }
                if (normal.lengthSq() < 1e-5) {
                  normal.set(0, 0, 1);
                }
                normal.normalize();
                p.vel.reflect(normal).multiplyScalar(0.5);
                p.vel.y = Math.max(p.vel.y, 2.2);
                p.bounced = true;
                p.mesh.material = bounceBallMat;
                playChime('bounce');
                break;
              }
            }
          }
        }

        // Room boundary bounce
        if (!remove) {
          if (p.pos.y <= 0.045) {
            p.pos.y = 0.045;
            p.vel.y = Math.abs(p.vel.y) * 0.45;
            p.vel.x *= 0.8;
            p.vel.z *= 0.8;
            if (!p.bounced) {
              p.bounced = true;
              playChime('bounce');
            }
          }
          if (Math.abs(p.pos.x) >= 4.75) {
            p.pos.x = Math.sign(p.pos.x) * 4.75;
            p.vel.x *= -0.5;
          }
          if (p.pos.z <= -4.05 || p.pos.z >= 4.05) {
            p.pos.z = THREE.MathUtils.clamp(p.pos.z, -4.05, 4.05);
            p.vel.z *= -0.5;
          }
        }

        if (remove) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      // Update explosion shards
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.age += dt;
        s.vel.y += GRAVITY * 1.15 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += s.rotVel.x * dt;
        s.mesh.rotation.y += s.rotVel.y * dt;
        s.mesh.rotation.z += s.rotVel.z * dt;
        const shrink = Math.max(0.01, 1 - s.age / s.maxAge);
        s.mesh.scale.setScalar(shrink);

        if (s.age >= s.maxAge) {
          scene.remove(s.mesh);
          (s.mesh.material as THREE.Material).dispose();
          shards.splice(i, 1);
        }
      }
    },
  };
}
