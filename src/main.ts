import * as THREE from "three";
import { Player } from "./player";
import { Npc } from "./npc";
import { UI } from "./ui";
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
const seedParam = new URLSearchParams(window.location.search).get("seed");
const currentSeed = seedParam && seedParam.trim().length > 0 ? seedParam : "seed";
const world = new World(scene, currentSeed);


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

// NPC system (one NPC per active nearby city)
const npc = new Npc(scene);

new UI(currentSeed, (nextSeed) => {
  const url = new URL(window.location.href);
  url.searchParams.set("seed", nextSeed);
  window.location.href = url.toString();
});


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

  npc.update(0.016, world, player);

  renderer.render(scene, camera);
}

animate();

// handle window resizing
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
