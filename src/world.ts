import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import alea from "alea";

export type Noise2D = (x: number, y: number) => number;

// Biome types
export type Biome =
    | "ocean" | "beach" | "desert" | "savanna" | "grassland"
    | "forest" | "rainforest" | "tundra" | "snow" | "mountain";

export class World {
    scene: THREE.Scene;
    // seed for procedural generation
    seed: string;

    // noise functions for terrain
    elevationNoise2D: Noise2D;
    moistureNoise2D: Noise2D;
    temperatureNoise2D: Noise2D;

    // consts
    WORLD_WIDTH = 2000;
    WORLD_HEIGHT = 2000;

    HEIGHT_SCALE = 60;

    // number of geometry segments
    // making this higher gives smoother terrain
    // very big performance cost
    SUBDIVISIONS_X = this.WORLD_WIDTH / 2;
    SUBDIVISIONS_Y = this.WORLD_HEIGHT / 2;

    SEA_LEVEL = 0.32;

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
    // octaves: number of layers
    // lacunarity: frequency multiplier per octave 
    // gain: amplitude multiplier per octave
    // https://thebookofshaders.com/13/
    fbm(
        x: number,
        y: number,
        octaves = 5,
        lacunarity = 2,
        gain = 0.5,
        noiseFn: Noise2D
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
        const elevation = this.fbm(
            x * 0.0008,
            y * 0.0008,
            5,
            2,
            0.5,
            this.elevationNoise2D
        );
        return this.normalise(elevation);
    }

    // temperature based on latitude and elevation
    getTemperature(x: number, y: number, elevation: number): number {
        const latitude = y / this.WORLD_HEIGHT;
        const latTemp = 1 - Math.abs(latitude - 0.5) * 2;
        const noise = this.fbm(x * 0.005, y * 0.005, 3, 2, 0.5, this.temperatureNoise2D);
        return Math.max(0, latTemp * 0.7 + this.normalise(noise) * 0.3 - elevation * 0.3);
    }

    // moisture
    getMoisture(x: number, y: number): number {
        const noise = this.fbm(x * 0.005, y * 0.005, 3, 2, 0.5, this.moistureNoise2D);
        return this.normalise(noise);
    }

    // get biome based on elevation, temperature & moisture
    getBiome(e: number, t: number, m: number): Biome {
        if (e < this.SEA_LEVEL) return "ocean";
        if (e < this.SEA_LEVEL + 0.02) return "beach";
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

    // colours for testing
    // BIOME_COLORS: Record<Biome, THREE.Color> = {
    //     ocean: new THREE.Color(0x0000ff),      // blue
    //     beach: new THREE.Color(0xffff00),      // yellow
    //     desert: new THREE.Color(0xffa500),     // orange
    //     savanna: new THREE.Color(0x00ff00),    // lime green
    //     grassland: new THREE.Color(0x008000),  // green
    //     forest: new THREE.Color(0x006400),     // dark green
    //     rainforest: new THREE.Color(0x00ffff), // cyan
    //     tundra: new THREE.Color(0x800080),     // purple
    //     snow: new THREE.Color(0xffffff),       // white
    //     mountain: new THREE.Color(0xff0000),   // red
    // };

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

            const height = elevation < this.SEA_LEVEL ? this.SEA_LEVEL : elevation;

            positions[i + 1] = height * this.HEIGHT_SCALE;

            const color = this.BIOME_COLORS[biome];
            colors.push(color.r, color.g, color.b);
        }

        geometry.setAttribute(
            "color",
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
