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

    // TODO: probably don't need these any more?
    // world height is still used by some noise generation functions so they need to be reworked
    // consts
    // WORLD_WIDTH = 2000;
    WORLD_HEIGHT = 2000;

    HEIGHT_SCALE = 60;

    // number of geometry segments
    // making this higher gives smoother terrain
    // very big performance cost
    SUBDIVISIONS_X = 100;
    SUBDIVISIONS_Y = 100;

    SEA_LEVEL = 0.32;

    CHUNK_SIZE = 200;
    RENDER_DISTANCE = 2;

    // store active terrain chunks
    chunks = new Map<string, THREE.Mesh>();

    constructor(scene: THREE.Scene, seed: string) {
        this.scene = scene;
        this.seed = seed;

        // noise generators
        this.elevationNoise2D = createNoise2D(alea(seed + "-elevation"));
        this.moistureNoise2D = createNoise2D(alea(seed + "-moisture"));
        this.temperatureNoise2D = createNoise2D(alea(seed + "-temperature"));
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

    // create key for chunk map
    getChunkKey(cx: number, cz: number) {
        return `${cx},${cz}`;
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
    // TODO: because world is now inifite and chunk-based, this means land
    // further from 0,0 is very boring (mostly tundra, mountains and snow)
    // need to change how this calculates temp, maybe based on fake latitude lines or curves instead?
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
    generateChunk(cx: number, cz: number) {
        const key = this.getChunkKey(cx, cz);
        if (this.chunks.has(key)) return;  // chunk is already loaded

        const geometry = new THREE.PlaneGeometry(
            this.CHUNK_SIZE,
            this.CHUNK_SIZE,
            this.SUBDIVISIONS_X,
            this.SUBDIVISIONS_Y
        );

        geometry.rotateX(-Math.PI / 2);
        geometry.translate(
            cx * this.CHUNK_SIZE + this.CHUNK_SIZE / 2,
            0,
            cz * this.CHUNK_SIZE + this.CHUNK_SIZE / 2
        );

        const positions = geometry.attributes.position.array as Float32Array;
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

        geometry.setAttribute(
            "color",
            new THREE.Float32BufferAttribute(colors, 3)
        );
        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
            vertexColors: true,
        });

        const terrain = new THREE.Mesh(geometry, material);
        this.scene.add(terrain);
        this.chunks.set(key, terrain);

        // generate cities that are inside this chunk
        this.generateCitiesForChunk(cx, cz);
    }

    // flatten terrain under city
    flattenArea(centreX: number, centreZ: number, size: number) {
        const chunkX = Math.floor(centreX / this.CHUNK_SIZE);
        const chunkZ = Math.floor(centreZ / this.CHUNK_SIZE);
        const key = this.getChunkKey(chunkX, chunkZ);
        const chunk = this.chunks.get(key);
        if (!chunk) return;

        const geometry = chunk.geometry as THREE.PlaneGeometry;
        const pos = geometry.attributes.position.array as Float32Array;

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

        geometry.attributes.position.needsUpdate = true;
        geometry.computeVertexNormals();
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

    // generate cities that belong to this chunk
    generateCitiesForChunk(cx: number, cz: number) {
        const rng = alea(`${this.seed}-chunk-${cx}-${cz}`);

        // 10% chance this chunk attempts a city
        if (rng() < 0.1) {

            // place city in center of chunk
            const x = cx * this.CHUNK_SIZE + this.CHUNK_SIZE / 2;
            const z = cz * this.CHUNK_SIZE + this.CHUNK_SIZE / 2;

            // get terrain data at this position
            const elevation = this.getElevation(x, z);
            const temperature = this.getTemperature(x, z, elevation);
            const moisture = this.getMoisture(x, z);
            const biome = this.getBiome(elevation, temperature, moisture);

            // biomes where cities aren't allowed
            const invalidBiomes = new Set<Biome>([
                "ocean",
                "beach",
                "snow",
                "mountain"
            ]);

            // only add city if biome is valid
            if (!invalidBiomes.has(biome)) {
                this.addCity(x, z);
            }
        }
    }

    // update visible chunks based on player location
    updateChunks(playerX: number, playerZ: number) {
        const playerChunkX = Math.floor(playerX / this.CHUNK_SIZE);
        const playerChunkZ = Math.floor(playerZ / this.CHUNK_SIZE);

        const needed = new Set<string>();

        for (let dx = -this.RENDER_DISTANCE; dx <= this.RENDER_DISTANCE; dx++) {
            for (let dz = -this.RENDER_DISTANCE; dz <= this.RENDER_DISTANCE; dz++) {

                const cx = playerChunkX + dx;
                const cz = playerChunkZ + dz;
                const key = this.getChunkKey(cx, cz);

                needed.add(key);

                if (!this.chunks.has(key)) {
                    this.generateChunk(cx, cz);
                }
            }
        }

        for (const key of this.chunks.keys()) {
            if (!needed.has(key)) {
                const chunk = this.chunks.get(key);
                if (!chunk) continue;
                this.scene.remove(chunk);
                this.chunks.delete(key);
            }
        }
    }
}
