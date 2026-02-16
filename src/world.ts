import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import alea from "alea";

// consts
const seed = "seed";

export const WORLD_WIDTH = 200;
export const WORLD_HEIGHT = 200;
export const HEIGHT_SCALE = 2;

export const SUBDIVISIONS_X = WORLD_WIDTH * 2;
export const SUBDIVISIONS_Y = WORLD_HEIGHT * 2;

// noise functions for terrain
const elevationNoise2D = createNoise2D(alea(seed + "-elevation"));
const moistureNoise2D = createNoise2D(alea(seed + "-moisture"));
const temperatureNoise2D = createNoise2D(alea(seed + "-temperature"));

// normalise noise output from [-1, 1] to [0, 1]
const normalise = (v: number) => (v + 1) / 2;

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
export function getElevation(x: number, y: number): number {
  const base = fbm(x * 0.002, y * 0.002, 4, 2, 0.6, elevationNoise2D);
  const hills = fbm(x * 0.01, y * 0.01, 6, 2, 0.3, elevationNoise2D);
  return normalise(base * 0.7 + hills * 0.3);
}

// temperature based on latitude and elevation
export function getTemperature(x: number, y: number, elevation: number): number {
  const latitude = y / WORLD_HEIGHT;
  const latTemp = 1 - Math.abs(latitude - 0.5) * 2;
  const noise = normalise(temperatureNoise2D(x * 0.05, y * 0.05));
  return Math.max(0, latTemp * 0.7 + noise * 0.3 - elevation * 0.6);
}

// moisture
export function getMoisture(x: number, y: number): number {
  return normalise(moistureNoise2D(x * 0.05, y * 0.05));
}

// Biome types
export type Biome =
  | "ocean" | "beach" | "desert" | "savanna" | "grassland"
  | "forest" | "rainforest" | "tundra" | "snow" | "mountain";

// get biome based on elevation, temperature & moisture
export function getBiome(e: number, t: number, m: number): Biome {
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
export const BIOME_COLORS: Record<Biome, THREE.Color> = {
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
