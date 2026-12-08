import * as THREE from 'three';

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LocomotionController {
  update: (dt: number, session: XRSession | null, camera: THREE.PerspectiveCamera) => void;
  getDesktopYaw: () => number;
  setDesktopYaw: (yaw: number) => void;
}

export function createLocomotion(
  rig: THREE.Group,
  camera: THREE.PerspectiveCamera,
  bounds: RoomBounds,
  domElement: HTMLElement
): LocomotionController {
  const keys = new Set<string>();
  let desktopYaw = 0;
  let desktopPitch = 0;
  let draggingLook = false;
  let lastX = 0;
  let lastY = 0;
  let snapCooldown = 0;

  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 2 || e.button === 1 || e.shiftKey) {
      draggingLook = true;
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  window.addEventListener('pointerup', () => {
    draggingLook = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!draggingLook) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    desktopYaw -= dx * 0.0045;
    desktopPitch = THREE.MathUtils.clamp(desktopPitch - dy * 0.0045, -1.1, 1.1);
  });

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  return {
    getDesktopYaw() {
      return rig.rotation.y + desktopYaw;
    },
    setDesktopYaw(yaw: number) {
      desktopYaw = yaw;
      desktopPitch = 0;
    },
    update(dt, session, activeCamera) {
      if (snapCooldown > 0) snapCooldown -= dt;

      let moveX = 0;
      let moveZ = 0;

      // Desktop keyboard controls
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('KeyQ')) desktopYaw += dt * 1.8;
      if (keys.has('KeyE')) desktopYaw -= dt * 1.8;

      if (!session) {
        camera.rotation.order = 'YXZ';
        camera.rotation.y = desktopYaw;
        camera.rotation.x = desktopPitch;
      } else {
        // Meta Quest 3 thumbsticks
        for (const source of session.inputSources) {
          const gp = source.gamepad;
          if (!gp || gp.axes.length < 4) continue;
          const ax = gp.axes[2] ?? 0;
          const ay = gp.axes[3] ?? 0;
          if (source.handedness === 'left') {
            if (Math.abs(ax) > 0.16) moveX += ax;
            if (Math.abs(ay) > 0.16) moveZ += ay;
          } else if (source.handedness === 'right') {
            if (Math.abs(ax) > 0.65 && snapCooldown <= 0) {
              rig.rotation.y -= Math.sign(ax) * THREE.MathUtils.degToRad(30);
              snapCooldown = 0.28;
            }
          }
        }
      }

      if (moveX !== 0 || moveZ !== 0) {
        activeCamera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
        forward.normalize();
        right.crossVectors(forward, up).normalize();

        const speed = 2.4 * dt;
        rig.position.addScaledVector(forward, -moveZ * speed);
        rig.position.addScaledVector(right, moveX * speed);

        rig.position.x = THREE.MathUtils.clamp(rig.position.x, bounds.minX, bounds.maxX);
        rig.position.z = THREE.MathUtils.clamp(rig.position.z, bounds.minZ, bounds.maxZ);
      }
    },
  };
}
