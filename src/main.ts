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

// spawn in centre
const spawnX = 0;
const spawnZ = 0;
const spawnY = world.getElevation(spawnX, spawnZ) * world.HEIGHT_SCALE;

// position camera
camera.position.set(
  spawnX + 150,
  150,
  spawnZ + 250
);
camera.lookAt(spawnX, 0, spawnZ);

// creates the player
const player = new Player(scene, camera, spawnX, spawnZ);
player.mesh.position.y = spawnY + 4;

// load initial chunks around spawn
world.updateChunks(spawnX, spawnZ);

// animates the scene
function animate() {
  requestAnimationFrame(animate);
  // update player with delta time and terrain height
  player.update(
    0.016,
    (x, z) => world.getRealElevation(x, z) * world.HEIGHT_SCALE,
    (x, z) => world.isBlocked(x, z),
    (x, z) => world.isInWater(x, z)
  );

  // update chunks when player moves
  world.updateChunks(
    player.mesh.position.x,
    player.mesh.position.z
  );

  renderer.render(scene, camera);
}

animate();

// handle window resizing
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
