# 1.1 Overview

This project aims to develop a fully 3D, procedurally generated, browser-based world running on the Ancient Brain platform using JavaScript. The core objective is to create an infinite, dynamically generated world that provides unique terrain, biomes and structures with interactive elements each time it loads or expands.

The world will be built from public-domain 3D assets and generated using algorithmic placement rules. Supported biome types include forests, plains, tundra, jungles, mountains, and procedurally generated city regions containing buildings, parks, and suburban layouts. The world does not exist in full all at once - instead it generates terrain and objects incrementally as the player explores to support the “infinite world” requirement.

The user controls a customisable character in first- or third-person perspective and can interact with the environment through physics-based actions such as picking up, dropping, and throwing objects.

The final system runs entirely in a web browser, requires no installation, and integrates directly with Ancient Brain’s rendering and physics engines.

# 1.2 Business Context

N/A

# 1.3 Glossary

* **Procedural Generation:** Algorithmic creation of game content (terrain, objects, structures) rather than manual placement.
* **Biome:** A themed region type (e.g., forest, desert, tundra) with its own terrain features and object rules.
* **Chunk:** A discrete section of the world generated on demand to support an infinite environment.
* **Ancient Brain:** A JavaScript-based educational platform used to run interactive 3D simulations in the browser.
* **3D Asset:** A model or object imported into the world (e.g., tree, rock, character model).

# 2. General Description

## 2.1 Product / System Functions

The system will provide the following general functionality:
* **Infinite Procedural World Generation**
    * Terrain generated in chunks
    * Multiple biome types: forests, plains, tundra, jungles, mountains, desert
    * Procedurally generated city regions: buildings, parks, roads, suburbs
    * Asset placement based on biome rules and randomisation
* **Player Character System**
    * Customisable 3D avatar (colour, accessories, etc.)
    * First-person and third-person camera switching
    * Smooth character controller with movement, jumping, physics interactions
* **Environment Interaction**
    * Real-time physics simulation
    * Pick up, drop, and throw objects (e.g., ball)
* **Performance and Optimisation**
    * Efficient handling of infinite objects (object pooling, chunk loading/unloading)
    * Lightweight code compatible with browser execution
* **Interaction Feature Expansion**
    * Additional biomes
    * Dynamic events (weather, time of day)
    * More asset sets and interaction types

## 2.2 User Characteristics and Objectives

The users are general players accessing the world from a standard web browser. No technical expertise is required. Expected user goals include:
* Exploring an infinite, varied, and constantly changing 3D world
* Experiencing different terrains and structures
* Interacting physically with objects
* Customising their player character
* Enjoying smooth navigation in a visually rich game environment

## 2.3 Operational Scenarios

**Scenario 1 - Initial World Load**
1. User opens the world on Ancient Brain
2. The system generates initial chunks around the player
3. Terrain, biome, and object placement occurs using procedural rules
4. Player spawns in a randomised biome

**Scenario 2 - Player Exploration**
1. Player walks towards the edge of the current chunk
2. New chunks are generated in the direction of movement
3. Old chunks outside a radius are unloaded to maintain performance
4. Biome transitions occur based on a seed and noise functions

**Scenario 3 - Entering a City Biome**
1. Player enters an urban zone
2. The system generates roads, buildings, and parks
3. Buildings spawn with varied height, materials, and spacing
4. Player can enter open areas or walk between structures

**Scenario 4 - Object Interaction**
1. Player approaches a physics-emabled object
2. UI prompt appears (e.g., “Press E to pick up”)
3. Player picks up the object, carries it, and throws it
4. Object reacts realistically using simulated physics

**Scenario 5 - Character Customisation**
1. Before world start, player selects customisation options
2. Character mesh/materials update according in the scene
3. Player enters the world with the applied customisations

## 2.4 Constraints

* Must run smoothly in a modern web browser
* Must run fully inside Ancient Brain’s JavaScript sandbox
* Limited to browser-based rendering
* Use lightweight 3D assets and efficient chunk management
* Avoid memory buildup from infinite-world generation

# 3. Functional Requirements

## Player Movement Using Keyboard (WASD Controls)

**Description:**
In the system the user will be able to move and walk at free within the 3D city hopefully using the wasd keys to move forwards, left right and backwards. We would like this movement ot feel smooth and continuous and be accurately reflected in the urban environment. Essentially the system has to support real time navigation in streets, parks, open spaces and between buildings.

**Criticality:**
Essential because without it the system cannot be explored and interacted with all interaction features depend on it

**Technical Issues:**
Movement will be synched with the physics of the world to ensure users don’t clip though objects of terrain, input latency will be minimised to ensure responsiveness. We will also calibrate the movement speed to suit the scale of the city and the camera orientation must sync correctly with movement direction

**Dependencies with Other Requirements:**
Depends on FR4 (Collision Detection) and FR3 (Camera System). Movement will respect physical boundaries and camera orientation.

## Player Jumping Mechanic

**Description:**
The system should allow the player to jump straight up using a chosen key (e.g., Spacebar). This will allow for transport over small obstacles like curbs, props, and environmental features. The jump will be a realistic arc affected with gravity and the user will land on the ground smoothy.

**Criticality:**
High. Jumping allows for more navigation flexibility and realisticness but is not as fundamental as movement itself.

**Technical Issues:**
Jumping needs good gravity physics and collision detection from take off to descent. Ideally no double jumping so we must  track grounded state. Slope inclination, step height, and landing detection will be precise to avoid glitches.

**Dependencies with Other Requirements:**
Depends on FR1 (Movement) and FR4 (Collision System).

## First-Person and Third-Person Camera Views

**Description:**
The system shall let the user swap from first-person to third-person perspectives while in gameplay. The first-person view places the camera at the character’s eye level, while the third-person view places it behind and above the character model. Switching shouldnt tamper with user gameplay.

**Criticality:**
High. Improves user experience and demonstrates good understanding of camera positioning.

**Technical Issues:**
Camera interpolation, colliding with geometry, and camera in with walls must be handled carefully. The transition must be visually smooth. Controls should adapt dynamically to the active camera mode.

**Dependencies with Other Requirements:**
Depends on FR1 (Movement) and FR4 (Collision).

## Collision Detection (User Cannot Walk Through Buildings)

**Description:**
The system shall prevent the player from walking through solid objects such as buildings, walls, props, and world boundaries. All static and dynamic objects must have collision boundaries that block player movement.

**Criticality:**
Essential. Without this, realism and interaction logic completely fails.

**Technical Issues:**
Accurate bounding volumes must be generated for low-poly and glTF models. Continuous collision detection must be used to avoid tunnelling at high movement speeds. Terrain collision and uneven ground must also be supported.

**Dependencies with Other Requirements:**
Directly affects FR1 (Movement), FR2 (Jumping), FR3 (Camera), and FR10 (NPC Physics).

## Procedurally Generated City Districts (CBD, Park, Roads, Industrial)

**Description:**
The system shall generate multiple distinct urban districts including a Central Business District (CBD), park/green area, road networks, and industrial zones. Each district must have visually and structurally unique characteristics such as layout, building types, density, and prop placement.

**Criticality:**
Essential. This is the core feature that distinguishes the system as a procedurally generated urban environment.

**Technical Issues:**
Procedural zoning rules, spatial partitioning, and district classification must be implemented. Transition boundaries between zones must be blended naturally to avoid visual discontinuities. Asset distribution rules must prevent repetitive layouts.

**Dependencies with Other Requirements:**
Supports FR6 (Day/Night), FR8 (NPC Pathing), and FR9 (Procedural Randomisation).

## Day and Night Cycle with Streetlights Activation

**Description:**
The system shall implement a real-time day and night cycle where the sun position, ambient lighting, and sky colour change gradually over time. During nighttime, streetlights and building lights must activate automatically, and deactivate during daytime.

**Criticality:**
High. This strongly enhances realism, immersion, and technical complexity.

**Technical Issues:**
This will be implemented using a Directional Light to simulate the sun, whose rotation will change continuously over time. A Sky Shader or dynamic skybox will update based on sun angle. Streetlights will use Point Lights or Spot Lights whose intensity is controlled via time-based logic. Optimization is required since real-time lighting is expensive in browsers.

**Dependencies with Other Requirements:**
Interacts with FR5 (Districts), FR7 (Visual Feedback), and FR8 (NPC Behaviour).

## Physics-Based Object Interaction (Pick Up, Drop, Throw)

**Description:**
The system shall allow the player to interact with physics-enabled objects by picking them up, dropping them, and throwing them. Thrown objects must follow realistic motion based on applied force and gravity.

**Criticality:**
High. This is a major demonstration of physics integration.

**Technical Issues:**
Raycasting must detect interactable objects. A physics engine or simplified rigid body system must compute forces and collisions. Object handover between kinematic and dynamic states must be managed cleanly.

**Dependencies with Other Requirements:**
Depends on FR4 (Collision) and FR10 (Physics Engine).

## Non-Playable Characters (NPCs) with Path-Based Movement

**Description:**
The system shall include NPCs that move autonomously through the city using predefined or procedurally generated navigation paths. NPCs must remain on sidewalks, cross roads correctly, and avoid buildings and obstacles.

**Criticality:**
Medium–High. NPCs greatly increase realism but are not required for basic exploration.

**Technical Issues:**
Requires implementation of a simple pathfinding or waypoint system, potentially using baked navigation meshes or procedural splines. Collision avoidance and movement smoothing must be implemented.

**Dependencies with Other Requirements:**
Depends on FR5 (Districts), FR4 (Collision), and FR6 (Day/Night).

## Procedural Randomisation with Reproducible Seeds

**Description:**
The system shall support procedural randomisation via numerical seeds. Using the same seed must reproduce the same city layout exactly.

**Criticality:**
Medium. Important for debugging, testing, and demonstrations.

**Technical Issues:**
A deterministic pseudo-random generator must be used instead of Math.random(). All procedural systems must derive randomness from the same seed.

**Dependencies with Other Requirements:**
Directly affects FR5 (Districts), FR8 (NPCs), and FR6 (Lighting Timing).

## Physics System for Player and World Objects

**Description:**
The system shall simulate basic physics including gravity, friction, momentum, and collisions for all dynamic entities.

**Criticality:**
Essential.

**Technical Issues:**
Physics calculations must remain stable and efficient in the browser. Stacked objects, slopes, and resting states must be handled correctly.

**Dependencies with Other Requirements:**
Supports FR1, FR2, FR4, FR7, FR8.

## User Interface Prompts for Interaction

**Description:**
The system shall display on-screen prompts when the player is near an interactable object or NPC.

**Criticality:**
Medium.

**Technical Issues:**
Raycasting distance checks must be accurate. UI must remain readable under different lighting conditions.

**Dependencies with Other Requirements:**
Depends on FR7 (Object Interaction) and FR8 (NPCs).

## Performance Stability in Browser Execution

**Description:**
The system shall maintain a stable frame rate (≥ 30 FPS) during normal gameplay.

**Criticality:**
Essential.

**Technical Issues:**
Requires instanced meshes, LODs, frustum culling, and optimized lighting.

**Dependencies with Other Requirements:**
Affects all visual and physics systems.


# 4. System Architecture

Here is a high-level overview of the expected system architecture. This architecture details the distribution of the system's functionality between the major software modules, interdependencies among them, utilization of 3rd party or reused components, etc. The system architecture follows a modular, layered structure, ensuring easy scalability, maintainability and efficient browser-based performance. The application is created in the browser using JavaScript on the Ancient Brain platform, so the architecture model represents a single-page web application with a real-time 3D rendering loop running per frame. The system is divided into logical subsystems, each responsible for a specific domain of functionality. Each subsystem exposes to other subsystems a set of APIs based on well-defined data structures and event-based messages.

Major Architectural Layers

*   Input & Interaction Layer
*   Player & Camera Control Layer
*   Procedural Generation Layer
*   Physics & Collision Layer
*   Rendering & Lighting Layer
*   Asset Management Layer
*   NPC & AI Behaviour Layer
*   User Interface Layer

## 4.1 Input & Interaction Layer

This layer captures all user inputs from the keyboard and mouse in the browser. It monitors the pressed keyboard buttons (e.g. W, A, S, D for navigation) and mouse movements to control their in-browser representation of the camera, the Spacebar to jump and mouse interaction triggers for picking up or throwing objects, as well as camera switching between first-person and third-person modes. It serves as the system entry point, forwarding processed input signals to the Player & Camera Control Layer. This layer is fully custom-built (no 3rd party libraries) using JavaScript event listeners.

## 4.2 Player & Camera Control Layer

This layer manages all logic related to player movement, orientation, and camera positioning. It receives processed input from the Input Layer and applies it to the player’s transform in the 3D world. It controls walking, running, jumping, and directional movement.

The camera system is managed within this layer and supports both first-person and third-person views. The layer is responsible for synchronizing the camera position with the player model, handling smooth transitions between camera modes, and preventing visual clipping through buildings or terrain.

This module directly depends on the Physics & Collision Layer to ensure physically valid movement.

## 4.3 Procedural Generation Layer

The Procedural Generation Layer is the core architectural component responsible for creating the urban world structure at runtime. This layer generates: Road networks, City blocks, Building plot placement, District zoning (CBD, parks, industrial zones, residential areas), Object and prop distribution

This layer uses deterministic pseudo-random number generators to ensure that the same input seed produces the same city layout. The output of this layer is a structured world data representation, which is passed to the Asset Management and Rendering layers for visual instantiation.

## 4.4 Physics & Collision Layer

This layer manages all physical simulation aspects of the system, including gravity, collision detection, velocity, momentum, and ground detection. It ensures that:
The player cannot walk through buildings, Objects interact realistically with the environment, Thrown objects follow correct physical trajectories, NPCs remain grounded and follow walkable paths.

This layer is tightly integrated with both the Player Control and NPC Systems. Depending on Ancient Brain capabilities, this layer may be implemented either using a lightweight custom physics system or through integration with a simplified third-party physics utility.

## 4.5 Rendering & Lighting Layer (3rd Party Component)

This layer is responsible for drawing all visible elements of the 3D urban environment to the screen. It uses a third-party WebGL-based rendering engine (such as Three.js or Babylon.js), which is considered a reused architectural component.

This layer is responsible for: Scene creation, Camera rendering, Dynamic lighting, Shadows, Sky rendering, Day and night cycle simulation, Streetlight activation at night

The day/night system is implemented by dynamically rotating a directional light that simulates the sun, while point lights represent streetlights and building illumination. This layer also applies fog, tone mapping, and environmental lighting where required.

## 4.6 Asset Management Layer

This layer is responsible for loading, managing, and disposing of all 3D assets used in the system. Assets include: Building models, Road segments, Trees, Street furniture, Props, Character models

All assets are stored in glTF / GLB format to ensure high performance in web environments. This layer handles: Asynchronous loading, Memory cleanup, Model reuse, Level-of-detail (LOD) handling, Asset instancing for performance

This layer directly supports the Procedural Generation and Rendering layers.

## 4.7 NPC & AI Behaviour Layer

This layer manages Non-Playable Character (NPC) behaviour and movement. NPCs navigate the city using predefined or procedurally generated paths that align with sidewalks, crossings, and roads. This module is responsible for: NPC spawning, Path-following logic, Obstacle avoidance, Behaviour changes based on time of day, NPCs interact with the Physics & Collision Layer to remain physically valid within the world.

## 4.8 User Interface Layer

The User Interface Layer is responsible for all on-screen prompts and information displays. This includes:
Interaction prompts, Camera mode indicators, Seed display, Instructions and controls

This layer is built using standard HTML and CSS overlaid on top of the WebGL-rendered canvas and communicates with the main engine via JavaScript events.

## 4.9 Third-Party & Reused Components

The following reused or third-party components are expected within the system architecture:

* Ancient Brain Platform – execution and hosting environment
* Three.js or Babylon.js – 3D rendering and WebGL abstraction
* glTF Model Format – asset storage and interchange
* Blender (Offline Tool) – model preparation and export

Procedural generation logic, game logic, physics handling, and interaction systems will be implemented  in JavaScript.

## 4.10 Architectural Summary

The overall system architecture is modular, layered, and browser-optimised. Each subsystem performs a clearly defined function and communicates with other subsystems through structured data flows. This separation of concerns allows: Easier debugging and testing, Independent development of features, Performance optimisation at the module level, Future expansion into non-procedural real-world environments

This architecture supports both the short-term goal of a procedurally generated city and the long-term extensibility of the project into other 3D world representations.

# 5. High-Level Design

The high-level design of the system describes how the major functional components of the procedurally generated 3D urban environment interact at runtime. The system follows a layered modular architecture organised around a central real-time simulation loop. Each major subsystem operates independently but communicates through shared data structures and controlled interfaces.

At startup, the system initialises the Rendering & Lighting Layer, followed by the Asset Management Layer, which asynchronously loads all required 3D resources. Once core assets are available, control is transferred to the Procedural Generation Layer, which generates the city layout using deterministic seeded randomisation. This layer outputs a world definition consisting of road networks, district definitions, building plots, and object placement rules.

The generated world description is then passed into the Rendering Layer, which instantiates visible meshes into the scene. Simultaneously, the Physics & Collision Layer registers all collidable objects and world bounds. Once the simulated city is fully created, the Player & Camera Control Layer and NPC & AI Behaviour Layer begin execution.

During runtime, all user input is first captured by the Input & Interaction Layer, which forwards commands to the Player Controller and Interaction Systems. Player movement, jumping, and camera switching are processed by the Player & Camera Control Layer and validated through the Physics System. In parallel, NPCs continuously follow pathing rules generated from the sidewalk and road data.

The Rendering & Lighting Layer continuously redraws the scene using the current world state and supports the day/night lighting system, dynamically activating streetlights and updating sky conditions. The User Interface Layer overlays real-time feedback such as interaction prompts, instructions, and system status information.

Although the system runs entirely locally in the browser via Ancient Brain, it exists within a wider execution environment consisting of:
* The user (player)
* The web browser
* Ancient Brain platform runtime
* Optional web storage or backend APIs (for seeds or analytics)
* This high-level design ensures that:
* Procedural generation is decoupled from rendering
* Player logic is isolated from physics
Visual systems are separated from gameplay logic. The architecture remains scalable and extensible

The following Data Flow Diagram will now show the relationship between some of the main parts and external systems in the world 

![Data Flow Diagram](./images/data_flow.png)

# 6. Preliminary Schedule

![Schedule](./images/schedule.png)

# 7. Appendices
 
https://github.com/madjin/awesome-cc0?tab=readme-ov-file#3d-models - Public Domain 3D Models

https://www.researchgate.net/publication/379229247_An_Overview_of_Procedurally_Generating_Virtual_Environments - Overview of Procedurally Generating Environments

https://ancientbrain.com/world.php?world=7944725461 - Example of an “infinite world” running on Ancient Brain

https://dev.to/chintanonweb/optimize-like-a-pro-javascript-memory-techniques-for-large-projects-j22 - Optimising memory usage in JavaScript
