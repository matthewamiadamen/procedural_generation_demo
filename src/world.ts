import * as THREE from "three";
import { createNoise2D } from "simplex-noise";
import alea from "alea";

export type Noise2D = (x: number, z: number) => number;

// Biome types
export type Biome =
    | "ocean" | "beach" | "desert" | "savanna" | "grassland"
    | "forest" | "rainforest" | "tundra" | "snow" | "mountain";

export type City = {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    elevation: number;
};

export class World {
    scene: THREE.Scene;
    // seed for procedural generation
    seed: string;

    // noise functions for terrain
    elevationNoise2D: Noise2D;
    moistureNoise2D: Noise2D;
    temperatureNoise2D: Noise2D;

    HEIGHT_SCALE = 60;

    // number of geometry segments
    // making this higher gives smoother terrain
    // very big performance cost
    SUBDIVISIONS_X = 25;
    SUBDIVISIONS_Y = 25;

    SEA_LEVEL = 0.32;

    CHUNK_SIZE = 200;
    RENDER_DISTANCE = 2;

    // store active terrain chunks
    chunks = new Map<string, THREE.Mesh>();

    // store buildings
    buildings: {
        minX: number;
        maxX: number;
        minZ: number;
        maxZ: number;
    }[] = [];
    
    // store cities
    cities: City[] = [];

    // biome textures
    // TODO: fix type
    biomeTextures: Record<Biome, THREE.Texture> = {} as any;

    constructor(scene: THREE.Scene, seed: string) {
        this.scene = scene;
        this.seed = seed;

        // noise generators
        this.elevationNoise2D = createNoise2D(alea(seed + "-elevation"));
        this.moistureNoise2D = createNoise2D(alea(seed + "-moisture"));
        this.temperatureNoise2D = createNoise2D(alea(seed + "-temperature"));

        // Load textures (1:1 jpgs stored under assets/)
        const loader = new THREE.TextureLoader();
        const biomeNames: Biome[] = [
            "ocean", "beach", "desert", "savanna", "grassland",
            "forest", "rainforest", "tundra", "snow", "mountain"
        ];

        for (const biome of biomeNames) {
            const tex = loader.load(`assets/${biome}.jpg`);
            // repeat tiling
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            // fix colours
            tex.colorSpace = THREE.SRGBColorSpace;

            tex.repeat.set(10, 10);
            this.biomeTextures[biome] = tex;
        }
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

    // temperature based on large scale climate noise and elevation
    getTemperature(x: number, z: number, elevation: number): number {
        const noise = this.fbm(
            x * 0.0005,
            z * 0.0005,
            3,
            2,
            0.5,
            this.temperatureNoise2D
        );
        const temp = this.normalise(noise) - elevation * 0.3;

        return Math.max(0, temp);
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

    // get the real elevation of terrain
    // (for player-based mechanics)
    getRealElevation(x: number, z: number): number {
        const baseElevation = this.getElevation(x, z);

        // ocean
        if (baseElevation < this.SEA_LEVEL) {
            return this.SEA_LEVEL;
        }

        // flat city areas
        for (const c of this.cities) {
            if (
                x >= c.minX &&
                x <= c.maxX &&
                z >= c.minZ &&
                z <= c.maxZ
            ) {
                return c.elevation;
            }
        }

        return baseElevation;
    }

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
        const biomePerVertex: Biome[] = [];

        // terrain elevation + biome colouring
        for (let i = 0; i < positions.length; i += 3) {
            const worldX = positions[i];
            const worldZ = positions[i + 2];

            const elevation = this.getElevation(worldX, worldZ);
            const temperature = this.getTemperature(worldX, worldZ, elevation);
            const moisture = this.getMoisture(worldX, worldZ);
            const biome = this.getBiome(elevation, temperature, moisture);
            biomePerVertex.push(biome);

            const height = elevation < this.SEA_LEVEL ? this.SEA_LEVEL : elevation;
            positions[i + 1] = height * this.HEIGHT_SCALE;
        }

        geometry.computeVertexNormals();

        // assign materials per biome
        const materials: THREE.Material[] = [];
        const biomeMaterialMap = new Map<Biome, number>();

        const index = geometry.index!;
        const indices = index.array;

        for (let i = 0; i < indices.length; i += 3) {
            const a = indices[i];
            const biome = biomePerVertex[a];
            let matIndex = biomeMaterialMap.get(biome);
            if (matIndex === undefined) {
                // index will be the last item as we add it next
                matIndex = materials.length;
                materials.push(new THREE.MeshStandardMaterial({ map: this.biomeTextures[biome] }));
                biomeMaterialMap.set(biome, matIndex);
            }
            geometry.addGroup(i, 3, matIndex);
        }

        const terrain = new THREE.Mesh(geometry, materials);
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

        this.cities.push({
            minX: x - half,
            maxX: x + half,
            minZ: z - half,
            maxZ: z + half,
            elevation: this.getElevation(x, z),
        });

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

                    const width = blockSize * 0.8;
                    const depth = blockSize * 0.8;

                    const geometry = new THREE.BoxGeometry(
                        width,
                        height,
                        depth
                    );

                    const building = new THREE.Mesh(geometry, buildingMaterial);
                    building.position.set(worldX, groundY + height / 2, worldZ);
                    city.add(building);

                    const halfW = width / 2;
                    const halfD = depth / 2;

                    // save the building rectangle
                    this.buildings.push({
                        minX: worldX - halfW,
                        maxX: worldX + halfW,
                        minZ: worldZ - halfD,
                        maxZ: worldZ + halfD,
                    });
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

    isBlocked(worldX: number, worldZ: number): boolean {
        // buildings
        for (const b of this.buildings) {
            if (
                worldX >= b.minX &&
                worldX <= b.maxX &&
                worldZ >= b.minZ &&
                worldZ <= b.maxZ
            ) {
                return true;
            }
        }

        return false;
    }

    isInWater(worldX: number, worldZ: number): boolean {
        const elevation = this.getElevation(worldX, worldZ);
        return elevation < this.SEA_LEVEL;
    }

}
