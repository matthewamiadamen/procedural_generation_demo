import * as THREE from "three";
import { Player } from "./player";
import { World } from "./world";

// three.js stuff
//creates the scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec6cf);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(100, 200, 100);
scene.add(sun);

// create the world geometry
const world = new World(scene, "seed");


// set camera at an angle so elevation is visible
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(
  world.WORLD_WIDTH / 2 + 150, // move out on X
  150,                   // raise camera up
  world.WORLD_HEIGHT / 2 + 250 // move further back on Z
);
camera.lookAt(world.WORLD_WIDTH / 2, 0, world.WORLD_HEIGHT / 2);

// creates the player
const centerX = world.WORLD_WIDTH / 2;
const centerZ = world.WORLD_HEIGHT / 2;
const centerY = world.getElevation(centerX, centerZ) * world.HEIGHT_SCALE;
const player = new Player(scene, camera, centerX, centerZ);
player.mesh.position.y = centerY + 4


// animates the scene
function animate() {
  requestAnimationFrame(animate);
  // update player with delta time and terrain height
  player.update(0.016,(x, z) => world.getElevation(x, z) * world.HEIGHT_SCALE);
  renderer.render(scene, camera);
}

animate();