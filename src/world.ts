import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import alea from "alea";

// seed for procedural generation
const seed = "seed";

// noise functions for terrain
const elevationNoise2D = createNoise2D(alea(seed + "-elevation"));
const moistureNoise2D = createNoise2D(alea(seed + "-moisture"));
const temperatureNoise2D = createNoise2D(alea(seed + "-temperature"));

// normalise noise output from [-1, 1] to [0, 1]
const normalise = (v: number) => (v + 1) / 2;

// consts
const WORLD_WIDTH = 200;
const WORLD_HEIGHT = 200;
const HEIGHT_SCALE = 2;
const CITY_RADIUS = 15;
const CITY_COUNT = 5;


// Fractal Brownian Motion (makes terrain more natural)
// https://thebookofshaders.com/13/
function fbm(
  x: number,
  y: number,
  octaves = 5,
  lacunarity = 2,
  gain = 0.5,
  noiseFn: (x: number, y: number) => number
): number {
  let amplitude = 1;
  let frequency = 1;
  let sum = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noiseFn(x * frequency, y * frequency);
    amplitude *= gain;
    frequency *= lacunarity;
  }
  return sum;
}

// elevation
function getElevation(x: number, y: number): number {
  const base = fbm(x * 0.002, y * 0.002, 4, 2, 0.6, elevationNoise2D);
  const hills = fbm(x * 0.01, y * 0.01, 6, 2, 0.3, elevationNoise2D);
  return normalise(base * 0.7 + hills * 0.3);
}

// temperature based on latitude and elevation
function getTemperature(x: number, y: number, elevation: number): number {
  const latitude = y / WORLD_HEIGHT;
  const latTemp = 1 - Math.abs(latitude - 0.5) * 2;
  const noise = normalise(temperatureNoise2D(x * 0.05, y * 0.05));
  return Math.max(0, latTemp * 0.7 + noise * 0.3 - elevation * 0.6);
}

// moisture
function getMoisture(x: number, y: number): number {
  return normalise(moistureNoise2D(x * 0.05, y * 0.05));
}

// Biome types
type Biome =
  | "ocean" | "beach" | "desert" | "savanna" | "grassland"
  | "forest" | "rainforest" | "tundra" | "snow" | "mountain";

// get biome based on elevation, temperature & moisture
function getBiome(e: number, t: number, m: number): Biome {
  if (e < 0.3) return "ocean";
  if (e < 0.33) return "beach";
  if (e > 0.8) return t < 0.3 ? "snow" : "mountain";
  if (t < 0.2) return "tundra";
  if (m < 0.2) return t > 0.5 ? "desert" : "grassland";
  if (m < 0.4) return "savanna";
  if (m < 0.6) return "forest";
  return "rainforest";
}

// colour map for each biome
const BIOME_COLORS: Record<Biome, THREE.Color> = {
  ocean: new THREE.Color(0x1e3f66),
  beach: new THREE.Color(0xf2d16b),
  desert: new THREE.Color(0xedc9af),
  savanna: new THREE.Color(0xc9d29b),
  grassland: new THREE.Color(0x7ec850),
  forest: new THREE.Color(0x2e6b3f),
  rainforest: new THREE.Color(0x1f4f2e),
  tundra: new THREE.Color(0xb8c1c6),
  snow: new THREE.Color(0xffffff),
  mountain: new THREE.Color(0x888888),
};

// determines how suitable a location is for a city
function citySuitability(e: number, t: number, m: number, biome: Biome): number {
  if (["ocean", "beach", "mountain", "snow"].includes(biome)) return 0;
  const flatness = 1 - Math.abs(e - 0.4) / 0.4;
  const tempScore = 1 - Math.abs(t - 0.5) * 2;
  const moistureScore = 1 - Math.abs(m - 0.5) * 2;
  return Math.max(0, flatness * 0.5 + tempScore * 0.25 + moistureScore * 0.25);
}

// three.js stuff
// TODO: probably move to another file
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec6cf);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(100, 200, 100);
scene.add(sun);

// places the world in the middle of the screen
const geometry = new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_HEIGHT, WORLD_WIDTH - 1, WORLD_HEIGHT - 1);
geometry.rotateX(-Math.PI / 2); // make horizontal
geometry.translate(WORLD_WIDTH / 2, 0, WORLD_HEIGHT / 2); // shift so bottom-left is (0,0)

// set camera directly above center
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(WORLD_WIDTH / 2, 150, WORLD_HEIGHT / 2);
camera.lookAt(WORLD_WIDTH / 2, 0, WORLD_HEIGHT / 2);

const positions = geometry.attributes.position.array as Float32Array;
const colors: number[] = [];
const elevationMap: number[][] = [];

// fill terrain based on biomes
for (let z = 0; z < WORLD_HEIGHT; z++) {
  elevationMap[z] = [];
  for (let x = 0; x < WORLD_WIDTH; x++) {
    const i = x + z * WORLD_WIDTH;
    const idx = i * 3;

    const elevation = getElevation(x, z);
    const temperature = getTemperature(x, z, elevation);
    const moisture = getMoisture(x, z);
    const biome = getBiome(elevation, temperature, moisture);

    positions[idx + 1] = elevation * HEIGHT_SCALE;
    elevationMap[z][x] = elevation;

    const color = BIOME_COLORS[biome];
    colors.push(color.r, color.g, color.b);
  }
}

geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
geometry.computeVertexNormals();

// terrain mesh
const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: false });
const terrain = new THREE.Mesh(geometry, material);
scene.add(terrain);

// determine city positions
// TODO: change this to be another biome type
// this will make cities consistent and interestingly shaped
const cityPositions: { x: number; y: number; z: number }[] = [];

for (let n = 0; n < CITY_COUNT; n++) {
  let placed = false;
  while (!placed) {
    const x = Math.floor(Math.random() * WORLD_WIDTH);
    const z = Math.floor(Math.random() * WORLD_HEIGHT);

    const elevation = elevationMap[z][x];
    const temperature = getTemperature(x, z, elevation);
    const moisture = getMoisture(x, z);
    const biome = getBiome(elevation, temperature, moisture);

    const suitability = citySuitability(elevation, temperature, moisture, biome);
    if (Math.random() < suitability) {
      cityPositions.push({ x, y: elevation * HEIGHT_SCALE, z });
      placed = true;
    }
  }
}

// colour city areas red
for (const pos of cityPositions) {
  for (let dz = -CITY_RADIUS; dz <= CITY_RADIUS; dz++) {
    for (let dx = -CITY_RADIUS; dx <= CITY_RADIUS; dx++) {
      const cx = pos.x + dx;
      const cz = pos.z + dz;
      if (cx < 0 || cx >= WORLD_WIDTH || cz < 0 || cz >= WORLD_HEIGHT) continue;
      const i = cx + cz * WORLD_WIDTH;
      const idx = i * 3;
      colors[idx + 0] = 1; // red
      colors[idx + 1] = 0; // green
      colors[idx + 2] = 0; // blue
    }
  }
}

geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
geometry.attributes.color.needsUpdate = true;

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();
