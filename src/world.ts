import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import alea from "alea";

export type Noise2D = (x: number, z: number) => number;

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

    // store terrain geometry so we can modify it
    terrainGeometry!: THREE.PlaneGeometry;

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
        z: number,
        octaves = 5,
        lacunarity = 2,
        gain = 0.5,
        noiseFn: Noise2D
    ): number {
        let amplitude = 1;
        let frequency = 1;
        let sum = 0;

        for (let i = 0; i < octaves; i++) {
            sum += amplitude * noiseFn(x * frequency, z * frequency);
            amplitude *= gain;
            frequency *= lacunarity;
        }

        return sum;
    }

    // elevation
    getElevation(x: number, z: number): number {
        const elevation = this.fbm(
            x * 0.0008,
            z * 0.0008,
            5,
            2,
            0.5,
            this.elevationNoise2D
        );
        return this.normalise(elevation);
    }

    // temperature based on latitude and elevation
    getTemperature(x: number, z: number, elevation: number): number {
        const latitude = z / this.WORLD_HEIGHT;
        const latTemp = 1 - Math.abs(latitude - 0.5) * 2;
        const noise = this.fbm(x * 0.005, z * 0.005, 3, 2, 0.5, this.temperatureNoise2D);
        return Math.max(0, latTemp * 0.7 + this.normalise(noise) * 0.3 - elevation * 0.3);
    }

    // moisture
    getMoisture(x: number, z: number): number {
        const noise = this.fbm(x * 0.005, z * 0.005, 3, 2, 0.5, this.moistureNoise2D);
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
        this.terrainGeometry = new THREE.PlaneGeometry(
            this.WORLD_WIDTH,
            this.WORLD_HEIGHT,
            this.SUBDIVISIONS_X,
            this.SUBDIVISIONS_Y
        );

        this.terrainGeometry.rotateX(-Math.PI / 2);
        this.terrainGeometry.translate(this.WORLD_WIDTH / 2, 0, this.WORLD_HEIGHT / 2);

        const positions = this.terrainGeometry.attributes.position.array as Float32Array;
        const colors: number[] = [];

        // terrain elevation + biome colouring
        for (let i = 0; i < positions.length; i += 3) {
            const worldX = positions[i];
            const worldZ = positions[i + 2];

            const elevation = this.getElevation(worldX, worldZ);
            const temperature = this.getTemperature(worldX, worldZ, elevation);
            const moisture = this.getMoisture(worldX, worldZ);
            const biome = this.getBiome(elevation, temperature, moisture);

            const height = elevation < this.SEA_LEVEL ? this.SEA_LEVEL : elevation;

            positions[i + 1] = height * this.HEIGHT_SCALE;

            const color = this.BIOME_COLORS[biome];
            colors.push(color.r, color.g, color.b);
        }

        this.terrainGeometry.setAttribute(
            "color",
            new THREE.Float32BufferAttribute(colors, 3)
        );
        this.terrainGeometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
            vertexColors: true,
            flatShading: false,
        });

        const terrain = new THREE.Mesh(this.terrainGeometry, material);
        this.scene.add(terrain);

        this.generateCities(5);
    }

    // flatten terrain under city
    flattenArea(centreX: number, centreZ: number, size: number) {
        const pos = this.terrainGeometry.attributes.position.array as Float32Array;
        const half = size / 2;
        const minX = centreX - half;
        const maxX = centreX + half;
        const minZ = centreZ - half;
        const maxZ = centreZ + half;

        const flatY = this.getElevation(centreX, centreZ) * this.HEIGHT_SCALE;

        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i];
            const z = pos[i + 2];

            if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
                pos[i + 1] = flatY;
            }
        }

        this.terrainGeometry.attributes.position.needsUpdate = true;
        this.terrainGeometry.computeVertexNormals();
    }

    // get candidate locations for cities
    getCityCandidates(sampleCount = 50): { x: number; z: number }[] {
        const rng = alea(`${this.seed}-cities`);
        const invalid = new Set<Biome>(["ocean", "beach", "snow", "mountain"]);
        const candidates: { x: number; z: number }[] = [];

        for (let i = 0; i < sampleCount; i++) {
            const x = rng() * this.WORLD_WIDTH;
            const z = rng() * this.WORLD_HEIGHT;

            const e = this.getElevation(x, z);
            const t = this.getTemperature(x, z, e);
            const m = this.getMoisture(x, z);
            const biome = this.getBiome(e, t, m);

            if (!invalid.has(biome)) {
                candidates.push({ x, z });
            }
        }

        return candidates;
    }

    // add a single city at (x, z) deterministically
    addCity(x: number, z: number, citySize = 120, blockSize = 6) {

        this.flattenArea(x, z, citySize);

        const city = new THREE.Group();
        city.name = `city-${x}-${z}`;

        const rng = alea(`${this.seed}-city-${x}-${z}`);

        const roadEvery = 4; // make every 4th block a road
        const half = citySize / 2;
        const blocks = citySize / blockSize;

        const groundY = this.getElevation(x, z) * this.HEIGHT_SCALE;

        const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
        const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0x999999 });

        for (let gx = 0; gx < blocks; gx++) {
            for (let gz = 0; gz < blocks; gz++) {

                const worldX = (((x - half) + (gx * blockSize)) + (blockSize / 2));
                const worldZ = (((z - half) + (gz * blockSize)) + (blockSize / 2));

                const isRoad = gx % roadEvery === 0 || gz % roadEvery === 0;

                if (isRoad) {
                    // roads
                    const geometry = new THREE.PlaneGeometry(blockSize, blockSize);
                    geometry.rotateX(-Math.PI / 2);

                    const road = new THREE.Mesh(geometry, roadMaterial);
                    road.position.set(worldX, groundY + 0.05, worldZ);

                    city.add(road);
                } else {
                    // buildings
                    const height = 6 + rng() * 25;

                    const geometry = new THREE.BoxGeometry(
                        blockSize * 0.8,
                        height,
                        blockSize * 0.8
                    );

                    const building = new THREE.Mesh(geometry, buildingMaterial);
                    building.position.set(worldX, groundY + height / 2, worldZ);

                    city.add(building);
                }
            }
        }

        this.scene.add(city);
    }

    // generate a few large deterministic cities
    generateCities(cityCount = 3) {
        const candidates = this.getCityCandidates(cityCount * 3);

        // create deterministic placements
        candidates.sort((a, b) =>
            a.x === b.x ? a.z - b.z : a.x - b.x
        );

        for (let i = 0; i < Math.min(cityCount, candidates.length); i++) {
            this.addCity(candidates[i].x, candidates[i].z);
        }
    }
}
