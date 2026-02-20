import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class Player {
  mesh: THREE.Group;
  camera: THREE.PerspectiveCamera;
  speed = 130;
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
  swimAction: THREE.AnimationAction | null = null;
  currentAction: THREE.AnimationAction | null = null;

  isTalking = false;
  jumpVelocity = 50;
  isGrounded = true;
  gravity = -50;
  private readonly LAND_HEIGHT_OFFSET = 4;
  private readonly SWIM_HEIGHT_OFFSET = 2;

  // 3rd person camera orbit state
  // camYaw is the single source of truth for BOTH camera position and character facing.
  // Moving the mouse left/right spins camYaw which simultaneously rotates the character
  // AND moves the camera, so the camera is always locked directly behind the character's head.
  private camYaw = 0;       // horizontal angle (radians)
  private camPitch = 0.3;   // vertical angle (radians, clamped)
  private camDistance = 20; // zoom distance
  private readonly CAM_HEIGHT_OFFSET = 10;
  private readonly MIN_PITCH = -0.1;
  private readonly MAX_PITCH = Math.PI / 2.5;
  private readonly MIN_DIST = 5;
  private readonly MAX_DIST = 50;
  private readonly COLLISION_RADIUS = 1.5;
  private mouseMoved = false; // true for the frame when mouse rotated

  private isPositionBlocked(
    x: number,
    z: number,
    isBlocked: (x: number, z: number) => boolean
  ): boolean {
    const r = this.COLLISION_RADIUS;
    return (
      isBlocked(x, z) ||
      isBlocked(x + r, z) ||
      isBlocked(x - r, z) ||
      isBlocked(x, z + r) ||
      isBlocked(x, z - r)
    );
  }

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
      './models/finaldraftusercharacter.glb',
      (gltf) => {
        scene.remove(tempMesh);
        this.mesh = gltf.scene;
        this.mesh.scale.setScalar(this.scale);
        this.mesh.position.set(spawnX, 10, spawnZ);
        scene.add(this.mesh);
        this.mixer = new THREE.AnimationMixer(this.mesh);
        const clips = gltf.animations;
        // Animation order: jump, magic, swim, talk, tpose, walk, walk back, walk left, walk right.
        if (clips[0]) this.jumpAction = this.mixer.clipAction(clips[0]);
        if (clips[1]) this.magicAction = this.mixer.clipAction(clips[1]);
        if (clips[2]) this.swimAction = this.mixer.clipAction(clips[2]);
        if (clips[3]) this.talkingAction = this.mixer.clipAction(clips[3]);
        if (clips[4]) this.tposeAction = this.mixer.clipAction(clips[4]);
        if (clips[5]) this.walkingAction = this.mixer.clipAction(clips[5]);
        if (clips[6]) this.walkingBackwardsAction = this.mixer.clipAction(clips[6]);
        if (clips[7]) this.walkingLeftAction = this.mixer.clipAction(clips[7]);
        if (clips[8]) this.walkingRightAction = this.mixer.clipAction(clips[8]);
      },
      undefined,
      (error) => {
        console.error('Error loading GLB model:', error);
      }
    );

    this.camera = camera;

    // ── Mouse look ──────────────────────────────────────────────────────────
    document.addEventListener('click', () => {
      document.body.requestPointerLock();
    });

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== document.body) return;
      const sensitivity = 0.002;
      // Horizontal mouse delta spins camYaw — this simultaneously rotates the
      // character mesh AND repositions the camera behind it (see update()).
      this.camYaw   -= e.movementX * sensitivity;
      this.camPitch -= e.movementY * sensitivity;
      this.camPitch  = Math.max(this.MIN_PITCH, Math.min(this.MAX_PITCH, this.camPitch));
      this.mouseMoved = true;
    });

    // Scroll to zoom
    document.addEventListener('wheel', (e) => {
      this.camDistance += e.deltaY * 0.05;
      this.camDistance = Math.max(this.MIN_DIST, Math.min(this.MAX_DIST, this.camDistance));
    });
    // ────────────────────────────────────────────────────────────────────────

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (k === ' ' && this.isGrounded && this.jumpAction) {
        this.jumpVelocity = 18;
        this.isGrounded = false;
        this.jumpAction.setLoop(THREE.LoopOnce, 1);
        this.jumpAction.reset().play();
      }
      if (k === 't' && this.talkingAction) {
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

  update(
    delta: number,
    getHeight: (x: number, z: number) => number,
    isBlocked: (x: number, z: number) => boolean,
    isInWater: (x: number, z: number) => boolean
  ) {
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
      // Derive camera-relative forward and right vectors from camYaw.
      // This means W always moves the character in the direction the camera (and character) is facing.
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right   = new THREE.Vector3( Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

      if (this.keys['w']) {
        dir.addScaledVector(forward, 1);
        targetAction = this.walkingAction;
      }
      if (this.keys['s']) {
        dir.addScaledVector(forward, -1);
        targetAction = this.walkingBackwardsAction;
      }
      if (this.keys['a']) {
        dir.addScaledVector(right, -1);
        if (!targetAction) targetAction = this.walkingLeftAction;
      }
      if (this.keys['d']) {
        dir.addScaledVector(right, 1);
        if (!targetAction) targetAction = this.walkingRightAction;
      }
    }

    if (!this.isTalking) {
      dir.normalize().multiplyScalar(this.speed * delta);

      const targetX = this.mesh.position.x + dir.x;
      const targetZ = this.mesh.position.z + dir.z;

      if (!this.isPositionBlocked(targetX, targetZ, isBlocked)) {
        this.mesh.position.x = targetX;
        this.mesh.position.z = targetZ;
      } else {
        const canMoveX = !this.isPositionBlocked(targetX, this.mesh.position.z, isBlocked);
        const canMoveZ = !this.isPositionBlocked(this.mesh.position.x, targetZ, isBlocked);

        if (canMoveX) this.mesh.position.x = targetX;
        if (canMoveZ) this.mesh.position.z = targetZ;
      }
    }

    // ── Character mesh rotation — always matches camera facing direction ─────
    // +PI because the GLB's model forward is typically -Z while camYaw=0
    // points the camera along +Z (behind the character).
    this.mesh.rotation.y = this.camYaw + Math.PI;
    // ────────────────────────────────────────────────────────────────────────

    const inWaterNow = isInWater(this.mesh.position.x, this.mesh.position.z);
    const surfaceOffset = inWaterNow ? this.SWIM_HEIGHT_OFFSET : this.LAND_HEIGHT_OFFSET;

    // Jump physics
    if (!this.isGrounded) {
      this.jumpVelocity += this.gravity * delta;
      this.mesh.position.y += this.jumpVelocity * delta;
      const groundY = getHeight(this.mesh.position.x, this.mesh.position.z) + surfaceOffset;
      if (this.mesh.position.y <= groundY) {
        this.mesh.position.y = groundY;
        this.jumpVelocity = 0;
        this.isGrounded = true;
        if (this.jumpAction) this.jumpAction.stop();
      }
    } else {
      const h = getHeight(this.mesh.position.x, this.mesh.position.z);
      this.mesh.position.y = h + surfaceOffset;
    }

    // Movement animations (only when not talking and not in air)
    if (!this.isTalking && this.isGrounded) {
      const inWater = isInWater(this.mesh.position.x, this.mesh.position.z);
      if (inWater && this.swimAction) {
        this.swimAction.setLoop(THREE.LoopRepeat, Infinity);
        if (this.currentAction && this.currentAction !== this.swimAction && this.currentAction.isRunning()) {
          this.currentAction.stop();
        }
        if (!this.swimAction.isRunning()) {
          this.swimAction.reset().play();
        }
        this.currentAction = this.swimAction;
      } else if (!targetAction) {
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

    // ── 3rd person camera — always directly behind the character ─────────────
    // Because camYaw drives both the character's rotation.y and the camera offset,
    // the camera is mathematically guaranteed to always sit behind the character's head.
    const sinYaw   = Math.sin(this.camYaw);
    const cosYaw   = Math.cos(this.camYaw);
    const sinPitch = Math.sin(this.camPitch);
    const cosPitch = Math.cos(this.camPitch);

    // The offset vector points in the SAME direction as camYaw (+Z behind character)
    const offsetX = this.camDistance * cosPitch * sinYaw;
    const offsetY = this.camDistance * sinPitch + this.CAM_HEIGHT_OFFSET;
    const offsetZ = this.camDistance * cosPitch * cosYaw;

    const lookTarget = this.mesh.position.clone();
    lookTarget.y += this.CAM_HEIGHT_OFFSET * 0.5;

    const desiredCamPos = new THREE.Vector3(
      this.mesh.position.x + offsetX,
      this.mesh.position.y + offsetY,
      this.mesh.position.z + offsetZ,
    );

    const isMoving = dir.length() > 0;

    // Snap camera instantly when mouse is actively rotating so character spin
    // and camera are always in perfect sync. Smooth lerp when idle/walking only.
    const lerpFactor = this.mouseMoved ? 1.0 : (isMoving ? 0.25 : 0.12);
    this.camera.position.lerp(desiredCamPos, lerpFactor);
    this.mouseMoved = false; // consume the flag each frame
    this.camera.lookAt(lookTarget);
    // ────────────────────────────────────────────────────────────────────────
  }
}