import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';

export interface XRControllerHandle {
  controller: THREE.XRTargetRaySpace;
  line: THREE.Line;
  dot: THREE.Mesh;
}

export interface XRSetupHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: THREE.Group;
  controllers: XRControllerHandle[];
  raycaster: THREE.Raycaster;
  raycastController: (ctrl: THREE.XRTargetRaySpace, targets: THREE.Object3D[]) => THREE.Intersection | null;
  raycastMouse: (ndc: THREE.Vector2, targets: THREE.Object3D[]) => THREE.Intersection | null;
}

export function setupXR(): XRSetupHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const vrButton = VRButton.createButton(renderer);
  document.body.appendChild(vrButton);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbae6fd);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 50);
  camera.position.set(0, 1.6, 0);

  const rig = new THREE.Group();
  rig.position.set(0.35, 0, 2.35);
  rig.add(camera);
  scene.add(rig);

  // Build 2 Quest 3 controllers with laser pointer rays
  const controllers: XRControllerHandle[] = [0, 1].map((idx) => {
    const controller = renderer.xr.getController(idx);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -5),
    ]);
    const line = new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
    );
    controller.add(line);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    dot.visible = false;
    scene.add(dot);

    rig.add(controller);
    return { controller, line, dot };
  });

  const raycaster = new THREE.Raycaster();
  const tempMatrix = new THREE.Matrix4();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return {
    renderer,
    scene,
    camera,
    rig,
    controllers,
    raycaster,
    raycastController(ctrl, targets) {
      tempMatrix.identity().extractRotation(ctrl.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
      const hits = raycaster.intersectObjects(targets, false);
      return hits[0] ?? null;
    },
    raycastMouse(ndc, targets) {
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(targets, false);
      return hits[0] ?? null;
    },
  };
}
