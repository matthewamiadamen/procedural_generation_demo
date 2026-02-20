# 0. Table of contents

| | |
| - | - |
| 1. | Introduction	|
| 1.1 | Overview |
| 1.2 | Glossary |
| 2. | System Architecture |
| 3. | High-Level Design |
| 3.1 | Procedural Generation Techniques |
| 4. | Problems and Resolution |
| 5. | Installation Guide |

# 1. Introduction
## 1.1 Overview

We developed a browser-based 3D world that  can be explored infinitely, with an unlimited number of possible worlds that are procedurally generated based on a configurable seed value. It uses Simplex Noise and Fractal Brownian Motion to generate elevation, temperature and moisture maps for the terrain. These maps are merged and a set of rules are applied to create a varied 3D terrain environment with a range of biomes, including oceans, beaches, forests, tundra and mountains, all rendered using three.js. The terrain is dynamically generated in chunks around the player’s position, so the world can extend infinitely in any direction.

The system uses deterministic procedural generation, which means that given a certain seed, the same world, terrain, biome, and city layout will always be generated. Chunks are dynamically loaded and unloaded based on the player’s location to maintain performance and preserve the illusion of an infinite world. Cities are generated conditionally within valid biomes and flatten the terrain beneath them to form a structured collection of buildings. Collision detections and water checks are derived from the world data, allowing gameplay systems to check terrain height, blocked areas and biome conditions.

The player system integrates with the world module through interfaces for terrain height sampling, collision detection, and water detection. The third-person camera system follows the player’s character, keeping in sync with movement and directional changes. The character’s animation changes based on user input and environmental conditions (e.g. when swimming in water). Together these systems create an interactive experience of a mix of procedural world generation, physics simulation, and rendering all in a browser environment.

# 1.2 Glossary

* **Biome:** A particular type of environment in the world, determined by factors such as elevation, temperature and moisture. Each biome has a unique texture.
* **Procedural Generation:** Process of automatically generating terrain through mathematical algorithms.
* **Chunk:** A small part of the world map. The world is divided into chunks.
* **Seed:** The unique value used in the world generation algorithm. When a different seed is used a new world layout is generated.

# 2. System Architecture

The implemented system follows a modular, browser-based architecture built using TypeScript and three.js. It is a single-page web application that has a continuous real-time rendering loop based on WebGL. The system contains three main modules: Player and World, tied together by a bootstrapping module (main). Graphics rendering is handled by the third-party library three.js, which provides the ability to add terrain geometry, camera and lighting systems, and materials and textures. Additional third-party libraries include simplex-noise for deterministic noise generation and alea for deterministic seeded randomness.

The Main module controls system initialisation and management. It creates the scene, renderer, camera and lighting using three.js, as well as instantiating the World and Player modules. It manages the animation loop through `requestAnimationFrame` updating the player position each frame and triggering terrain chunk updates accordingly. The Main module acts as the integration layer, coordinating communication between systems without implementing gameplay logic.

The World module controls all procedural generation and environment management functionality. It is responsible for terrain generation using layered noise functions (Simplex Noise passed through Fractal Brownian Motion), biome classification based on elevation, temperature and moisture, and chunk-based loading and unloading of terrain around the player’s position. Along with managing city generation, it also handles environmental checks like water detection and height sampling, as well as terrain flattening for city areas and collision boundaries for buildings. In order to ensure scalability and performance while preserving the appearance of an infinite world, chunks are dynamically created and removed based on render distance.

The Player module deals with character movement, gravity and jumping physics simulation, animation handling, and a third-person camera system. It records keyboard and mouse input through browser event listeners and updates the player’s movement and animations accordingly. Instead of accessing world data structures directly, the Player module uses callback functions for terrain elevation, collision and water detection, reducing coupling between systems. The camera’s orientation is also tied to character rotation for a consistent third-person view.

Rendering and lighting are handled by three.js, which abstract away the WebGL and deals with the scene graph, meshes, materials, textures. Animation playback and camera projections. All these modules together make a modular and browser-optimised architecture in which procedural generation, player control, physics simulation and rendering all work together in a real-time loop.

# 3. High-Level Design

The system is designed as a dynamic real-time interactive environment. The application runs as a simulation loop where the user input is processed, the world state is updated, and the scene is rendered on every frame.

At runtime, the user interacts with the system through the keyboard and mouse. These events are processed by the browser and sent to the Player component. The Player translates input into movement vectors, camera rotation and animation updates. Before applying these updates, the Player queries the World component for terrain elevation, collision detection and water presence. This creates a directional flow of data: input -> player logic -> world queries -> valid movement.

The World component works as a procedural environment model rather than a static map. It does not hold a fully procedurally generated world in memory. Rather, it calculates terrain elevation and biome information mathematically using seeded noise algorithms. A chunk management system determines which parts of the terrain need to be generated based on the player’s position. As the player moves across chunk boundaries, terrain meshes are generated and added to the scene, and chunks far away are removed to simulate an infinite world with finite memory usage.

After the Player and World state have been updated for the current frame, the rendering phase is carried out using three.js. The scene graph, which includes terrain geometry, buildings, lighting and the animated player model, is re-rendered from the third-person camera POV. The camera position is synchronised with the player’s orientation, ensuring a consistent viewing angle. This loop of input handling, procedural computation physics validation, chunk management, and rendering completes the high-level design of the implemented system.

![Class Diagram](./class-diagram.png)

![Data Flow Diagram](./data-flow.png)

## 3.1 Procedural Generation Techniques

The values for terrain, temperature and moisture in the world are procedurally generated using Simplex Noise and Fractal Brownian Motion. Simplex Noise is a gradient-based noise function that produces smooth, continuous values across 2D space. It is well suited for terrain generation because it does not have any sharp discontinuities and creates natural-looking terrain.

Fractal Brownian Motion (FBM) improves the noise generated by Simplex by adding several “octaves” of noise at varying scales. The octaves add finer or coarser detail based on its frequency and amplitude. The FBM function we implemented in the system is as follows:
Octaves refer to the number of noise layers to combine. More octaves result in more detailed terrain.
Frequency controls the size of the features. Higher frequency results in smaller and more frequent changes.
Amplitude determines the height of each octave. Each octave multiplies the amplitude by the gain factor, reducing its effect with each layer.
Lacunarity increases the frequency of each octave, resulting in finer details on top of larger features.

Below is the implementation of Fractal Brownian Motion we used in the system (modified from "The Book of Shaders"):

```ts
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
```

# 4. Problems and Resolution

During development, a few issues came up, involving the procedural generation, player movement and interaction with the environment.

One of the first issues that came up was with the temperature noise generation for biome determination. At first, the `getTemperature` function relied on the height of the world (e.g. 2000 units) to calculate the temperature, so that regions close to the origin would be warmer and regions further away would be colder. However when the world was extended to be almost infinite, this resulted in regions far away from the origin being almost completely tundra, mountains and snow, a completely unnatural distribution of biomes. This issue was fixed by replacing the height calculation with a procedural noise map that uses Fractal Brownian Motion to produce a more natural temperature distribution over the terrain, ensuring all biomes could appear anywhere in the world.

Another problem that came up was the movement of the player character through buildings. In the early stages of development, the player character was able to move through the building meshes because the collision boundaries had not been set for the procedurally generated buildings. The problem was solved by implementing a collision system in the World module, where the boundaries of each building is stored. The Player module then checks these boundaries every frame to ensure that the player does not move into an occupied space.

Another significant issue was that the player could float or clip through terrain near cities. This was due to flattening of the terrain for city areas being purely visual and the Player module not taking this into account. To resolve this, a “real elevation” function was developed (`getRealElevation`), which takes into account both procedurally generated terrain and the flattened city areas. Ocean elevation was also taken into account afterwards when a swimming animation was added to the player model. The Player module now uses this function to properly place the player on both natural and altered terrain.

# 5. Installation Guide

* **Minimum required hardware:** Laptop/PC with a modern web browser.
* **Required software:** [nodejs](https://nodejs.org), [git](https://git-scm.com/)

Install [nodejs](https://nodejs.org/en/download) and [git](https://git-scm.com/install/).

Clone the project repository:
```bash
git clone https://gitlab.computing.dcu.ie/groultj2/2026-csc1049-jgroult-3d-world.git
```

Move into the code directory:
```bash
cd code
```

Install the dependencies with npm:
```bash
npm i
```

Build the project:
```bash
npm run build
```

Run it:
```bash
npm run preview
```

Open it in the browser at <http://localhost:4173/>

# References

* [1]: Simplex Noise <https://en.wikipedia.org/wiki/Simplex_noise>
* [2]: Fractal Brownian Motion: <https://en.wikipedia.org/wiki/Fractional_Brownian_motion> 
* [3]: Three.js: <https://threejs.org/>
* [4]: The Book of Shaders: Fractal Brownian Motion: <https://thebookofshaders.com/13/>
* [5]: Three.js Official Documentation (core rendering, scene/camera/mesh/light concepts)
<https://threejs.org/docs/>
* [6]: Three.js Manual (practical setup patterns for scenes, animation loops, assets)
<https://threejs.org/manual/>
* [7]: MDN: requestAnimationFrame (game/render loop design)
<https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame>
* [8]: MDN: Pointer Lock API (mouse-look camera controls)
<https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API>
* [9]: Three.js AnimationMixer (character animation playback/control)
<https://threejs.org/docs/#api/en/animation/AnimationMixer>
* [10]: Three.js GLTFLoader (loading .glb character/NPC models)
<https://threejs.org/docs/#examples/en/loaders/GLTFLoader>
* [11]: Simplex Noise npm package (procedural terrain noise)
<https://www.npmjs.com/package/simplex-noise>
* [12]: Alea seeded RNG npm package (deterministic world generation by seed)
<https://www.npmjs.com/package/alea>
* [13]: Red Blob Games: Introduction to A* (pathfinding reference for NPC movement theory)
<https://www.redblobgames.com/pathfinding/a-star/introduction.html>
* [11]: Reynolds, “Steering Behaviors For Autonomous Characters” (NPC local movement/turning ideas)
<https://www.red3d.com/cwr/steer/>
* [12]: MDN: KeyboardEvent.key (WASD / input mapping)
<https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key>
* [13]: MDN: Axis-Aligned Bounding Box collision basics (collision detection concept reference)
<https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection>
* [14]: Vitest Docs (automated testing approach used in your project)
<https://vitest.dev/>
