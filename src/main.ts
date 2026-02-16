import * as THREE from "three";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  HEIGHT_SCALE,
  SUBDIVISIONS_X,
  SUBDIVISIONS_Y,
  getElevation,
  getTemperature,
  getMoisture,
  getBiome,
  BIOME_COLORS
} from "./world";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec6cf);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(100, 200, 100);
scene.add(sun);

// places the world in the middle of the screen
const geometry = new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_HEIGHT, SUBDIVISIONS_X, SUBDIVISIONS_Y);

geometry.rotateX(-Math.PI / 2); // make horizontal
geometry.translate(WORLD_WIDTH / 2, 0, WORLD_HEIGHT / 2); // shift so bottom-left is (0,0)

// camera setup
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

camera.position.set(WORLD_WIDTH / 2, 150, WORLD_HEIGHT / 2);
camera.lookAt(WORLD_WIDTH / 2, 0, WORLD_HEIGHT / 2);

// camera controls
const controls = new PointerLockControls(camera, renderer.domElement);
scene.add(controls.object);

// click to lock mouse
document.addEventListener("click", () => controls.lock());

// movement
const keys: Record<string, boolean> = {};
document.addEventListener("keydown", e => keys[e.code] = true);
document.addEventListener("keyup", e => keys[e.code] = false);

const moveSpeed = 50;
const clock = new THREE.Clock();

const positions = geometry.attributes.position.array as Float32Array;
const colors: number[] = [];

for (let i = 0; i < positions.length; i += 3) {
  const worldX = positions[i];
  const worldY = positions[i + 2];

  const elevation = getElevation(worldX, worldY);
  const temperature = getTemperature(worldX, worldY, elevation);
  const moisture = getMoisture(worldX, worldY);
  const biome = getBiome(elevation, temperature, moisture);

  positions[i + 1] = elevation * HEIGHT_SCALE;

  const color = BIOME_COLORS[biome];
  colors.push(color.r, color.g, color.b);
}

geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
geometry.computeVertexNormals();

// terrain mesh
const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: false });
const terrain = new THREE.Mesh(geometry, material);
scene.add(terrain);


function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();

  if (controls.isLocked) {
    const direction = new THREE.Vector3();

    if (keys["KeyW"]) direction.z += 1;
    if (keys["KeyS"]) direction.z -= 1;
    if (keys["KeyA"]) direction.x -= 1;
    if (keys["KeyD"]) direction.x += 1;
    if (keys["Space"]) direction.y += 1;
    if (keys["ShiftLeft"]) direction.y -= 1;

    direction.normalize().multiplyScalar(moveSpeed * delta);

    controls.moveRight(direction.x);
    controls.moveForward(direction.z);
    camera.position.y += direction.y;
  }

  renderer.render(scene, camera);
}

animate();
