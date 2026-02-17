import * as THREE from 'three';

export class Player {
  mesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  speed = 20;
  keys: Record<string, boolean> = {};

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, spawnX = 0, spawnZ = 0) {
    const geo = new THREE.BoxGeometry(4, 8, 4);
    const mat = new THREE.MeshStandardMaterial({ color: 0x00ffcc });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(spawnX, 10, spawnZ);
    scene.add(this.mesh);

    this.camera = camera;

    window.addEventListener('keydown', e => (this.keys[e.key.toLowerCase()] = true));
    window.addEventListener('keyup', e => (this.keys[e.key.toLowerCase()] = false));
  }

  update(delta: number, getHeight: (x: number, z: number) => number) {
    const dir = new THREE.Vector3();

    if (this.keys['w']) dir.z -= 1;
    if (this.keys['s']) dir.z += 1;
    if (this.keys['a']) dir.x -= 1;
    if (this.keys['d']) dir.x += 1;

    dir.normalize().multiplyScalar(this.speed * delta);
    this.mesh.position.add(dir);

    // stick to terrain
    const h = getHeight(this.mesh.position.x, this.mesh.position.z);
    this.mesh.position.y = h + 25;

    // simple 3rd‑person camera follow
    const offset = new THREE.Vector3(0, 20, 30);
    const camPos = this.mesh.position.clone().add(offset);
    this.camera.position.lerp(camPos, 0.1);
    this.camera.lookAt(this.mesh.position);
  }
}
