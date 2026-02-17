import * as THREE from "three";
import { createNoise2D} from "simplex-noise";
import alea from "alea";

export type Noise2D = (x: number, y: number) => number;

    // Biome types
export type Biome =
  | "ocean" | "beach" | "desert" | "savanna" | "grassland"
  | "forest" | "rainforest" | "tundra" | "snow" | "mountain";

export class World {
    scene: THREE.Scene
    // seed for procedural generation
    seed: string;

    // noise functions for terrain
    elevationNoise2D: Noise2D;
    moistureNoise2D: Noise2D;
    temperatureNoise2D: Noise2D;

    // consts
    WORLD_WIDTH = 200;
    WORLD_HEIGHT = 200;
    HEIGHT_SCALE = 2;
    SUBDIVISIONS_X = this.WORLD_WIDTH * 2;
    SUBDIVISIONS_Y = this.WORLD_HEIGHT * 2;

    constructor(scene: THREE.Scene, seed: string) {
        this.scene = scene;
        this.seed = seed;

        // noise generators
        this.elevationNoise2D = createNoise2D(alea(seed + "-elevation"));
        this.moistureNoise2D = createNoise2D(alea(seed + "-moisture"));
        this.temperatureNoise2D = createNoise2D(alea(seed + "-temperature"));
        this.generateTerrain();
    }
    
    // normalise noise output from [-1, 1] to [0, 1]
    normalise(v: number) {
        return (v + 1) / 2;
    }

    addObject(object: THREE.Object3D) {
      this.scene.add(object);
    }

    removeObject(object: THREE.Object3D) {
      this.scene.remove(object);
    }

    getObject(name: string): THREE.Object3D | undefined {
      return this.scene.getObjectByName(name);
    }

    // Fractal Brownian Motion (makes terrain more natural)
    // https://thebookofshaders.com/13/
    fbm(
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
    getElevation(x: number, y: number): number {
      const base = this.fbm(x * 0.002, y * 0.002, 4, 2, 0.6, this.elevationNoise2D);
      const hills = this.fbm(x * 0.01, y * 0.01, 6, 2, 0.3, this.elevationNoise2D);
      return this.normalise(base * 0.7 + hills * 0.3);
    }

    // temperature based on latitude and elevation
    getTemperature(x: number, y: number, elevation: number): number {
      const latitude = y / this.WORLD_HEIGHT;
      const latTemp = 1 - Math.abs(latitude - 0.5) * 2;
      const noise = this.normalise(this.temperatureNoise2D(x * 0.05, y * 0.05));
      return Math.max(0, latTemp * 0.7 + noise * 0.3 - elevation * 0.6);
    }

    // moisture
    getMoisture(x: number, y: number): number {
      return this.normalise(this.moistureNoise2D(x * 0.05, y * 0.05));
    }

    // get biome based on elevation, temperature & moisture
    getBiome(e: number, t: number, m: number): Biome {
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
  BIOME_COLORS: Record<Biome, THREE.Color> = {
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

  // generates the terrain
  generateTerrain() {
    const geometry = new THREE.PlaneGeometry(
      this.WORLD_WIDTH,
      this.WORLD_HEIGHT,
      this.SUBDIVISIONS_X,
      this.SUBDIVISIONS_Y
    );
  
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(this.WORLD_WIDTH / 2, 0, this.WORLD_HEIGHT / 2);
  
    const positions = geometry.attributes.position.array as Float32Array;
    const colors: number[] = [];
  
    // terrain elevation + biome colouring
    for (let i = 0; i < positions.length; i += 3) {
      const worldX = positions[i];
      const worldY = positions[i + 2];

      const elevation = this.getElevation(worldX, worldY);
      const temperature = this.getTemperature(worldX, worldY, elevation);
      const moisture = this.getMoisture(worldX, worldY);
      const biome = this.getBiome(elevation, temperature, moisture);

      positions[i + 1] = elevation * this.HEIGHT_SCALE;

      const color = this.BIOME_COLORS[biome];
      colors.push(color.r, color.g, color.b);
    }

    geometry.setAttribute("color",
      new THREE.Float32BufferAttribute(colors, 3)
    );
    geometry.computeVertexNormals();
  
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: false,
    });
  
    const terrain = new THREE.Mesh(geometry, material);
    this.scene.add(terrain);
  }
}
