import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class Player {
  mesh: THREE.Group;
  camera: THREE.PerspectiveCamera;
  speed = 70;
  /** Scale of the character (1 = normal, 0.5 = half size) */
  scale = 0.5;
  keys: Record<string, boolean> = {};
  mixer: THREE.AnimationMixer | null = null;
  walkingAction: THREE.AnimationAction | null = null;
  walkingBackwardsAction: THREE.AnimationAction | null = null;
  walkingLeftAction: THREE.AnimationAction | null = null;
  walkingRightAction: THREE.AnimationAction | null = null;
  tposeAction: THREE.AnimationAction | null = null;
  jumpAction: THREE.AnimationAction | null = null;
  talkingAction: THREE.AnimationAction | null = null;
  magicAction: THREE.AnimationAction | null = null;
  currentAction: THREE.AnimationAction | null = null;

  isTalking = false;
  jumpVelocity = 5;
  isGrounded = true;
  gravity = -50;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spawnX = 0, spawnZ = 0) {
    // Temporary mesh until GLB loads
    const geo = new THREE.BoxGeometry(4, 8, 4);
    const mat = new THREE.MeshStandardMaterial({ color: 0x00ffcc });
    const tempMesh = new THREE.Mesh(geo, mat);
    tempMesh.position.set(spawnX, 10, spawnZ);
    scene.add(tempMesh);
    this.mesh = tempMesh as any;

    const loader = new GLTFLoader();
    loader.load(
      './finaluserchar.glb',
      (gltf) => {
        scene.remove(tempMesh);
        this.mesh = gltf.scene;
        this.mesh.scale.setScalar(this.scale);
        this.mesh.position.set(spawnX, 10, spawnZ);
        scene.add(this.mesh);
        this.mixer = new THREE.AnimationMixer(this.mesh);
        const clips = gltf.animations;
        if (clips[0]) this.jumpAction = this.mixer.clipAction(clips[0]);
        if (clips[1]) this.magicAction = this.mixer.clipAction(clips[1]);
        if (clips[2]) this.talkingAction = this.mixer.clipAction(clips[2]);
        if (clips[3]) this.tposeAction = this.mixer.clipAction(clips[3]);
        if (clips[4]) this.walkingAction = this.mixer.clipAction(clips[4]);
        if (clips[5]) this.walkingBackwardsAction = this.mixer.clipAction(clips[5]);
        if (clips[6]) this.walkingLeftAction = this.mixer.clipAction(clips[6]);
        if (clips[7]) this.walkingRightAction = this.mixer.clipAction(clips[7]);
      },
      undefined,
      (error) => {
        console.error('Error loading GLB model:', error);
      }
    );

    this.camera = camera;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (k === ' ' && this.isGrounded && this.jumpAction) {
        this.jumpVelocity = 18;
        this.isGrounded = false;
        this.jumpAction.setLoop(THREE.LoopOnce, 1);
        this.jumpAction.reset().play();
      }
      if (k === 'q' && this.talkingAction) {
        this.isTalking = true;
        if (this.currentAction && this.currentAction.isRunning()) this.currentAction.stop();
        this.talkingAction.setLoop(THREE.LoopRepeat, Infinity);
        this.talkingAction.reset().play();
        this.currentAction = this.talkingAction;
      }
      if (k === 'f' && this.magicAction) {
        this.magicAction.setLoop(THREE.LoopOnce, 1);
        this.magicAction.reset().play();
      }
    });
    window.addEventListener('keyup', (e) => (this.keys[e.key.toLowerCase()] = false));
  }

  update(delta: number, getHeight: (x: number, z: number) => number) {
    if (this.mixer) this.mixer.update(delta);

    const dir = new THREE.Vector3();
    let targetAction: THREE.AnimationAction | null = null;

    // Talking: stop only when user moves (WASD)
    if (this.isTalking && (this.keys['w'] || this.keys['a'] || this.keys['s'] || this.keys['d'])) {
      this.isTalking = false;
      if (this.talkingAction && this.talkingAction.isRunning()) this.talkingAction.stop();
      this.currentAction = null;
    }

    if (!this.isTalking) {
      if (this.keys['w']) {
        dir.z += 1;
        targetAction = this.walkingAction;
      }
      if (this.keys['s']) {
        dir.z -= 1;
        targetAction = this.walkingBackwardsAction;
      }
      if (this.keys['a']) {
        dir.x += 1;
        if (!targetAction) targetAction = this.walkingLeftAction;
      }
      if (this.keys['d']) {
        dir.x -= 1;
        if (!targetAction) targetAction = this.walkingRightAction;
      }
    }

    if (!this.isTalking) {
      dir.normalize().multiplyScalar(this.speed * delta);
      this.mesh.position.add(dir);
    }

    // Jump physics (after horizontal movement so getHeight uses new position)
    if (!this.isGrounded) {
      this.jumpVelocity += this.gravity * delta;
      this.mesh.position.y += this.jumpVelocity * delta;
      const groundY = getHeight(this.mesh.position.x, this.mesh.position.z) + 4;
      if (this.mesh.position.y <= groundY) {
        this.mesh.position.y = groundY;
        this.jumpVelocity = 0;
        this.isGrounded = true;
        if (this.jumpAction) this.jumpAction.stop();
      }
    } else {
      const h = getHeight(this.mesh.position.x, this.mesh.position.z);
      this.mesh.position.y = h + 4;
    }

    // Movement animations (only when not talking and not in air)
    if (!this.isTalking && this.isGrounded) {
      if (!targetAction) {
        if (this.currentAction && this.currentAction !== this.jumpAction && this.currentAction.isRunning()) {
          this.currentAction.setEffectiveTimeScale(0);
        }
      } else if (this.currentAction !== this.talkingAction) {
        targetAction.setEffectiveTimeScale(1);
        if (targetAction !== this.currentAction) {
          if (this.currentAction && this.currentAction.isRunning()) {
            this.currentAction.stop();
          }
          if (!targetAction.isRunning()) {
            targetAction.play();
          }
          this.currentAction = targetAction;
        }
      }
    }

    // simple 3rd‑person camera follow (flipped to other side)
    // Camera moves proportionally to character movement
    const offset = new THREE.Vector3(0, 10, -10);
    const camPos = this.mesh.position.clone().add(offset);
    const lerpSpeed = dir.length() > 0 ? 0.15 : 0.1; // Faster follow when moving
    this.camera.position.lerp(camPos, lerpSpeed);
    this.camera.lookAt(this.mesh.position);
  }
}