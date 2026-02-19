# Copilot Instructions for 3D World

## Project shape and runtime flow
- App code lives in `src/`; treat it as the working directory for installs and dev runs.
- Boot sequence: `src/main.ts` creates scene/renderer/lights, constructs `World`, then constructs `Player`, then runs the animation loop.
- Frame loop uses a fixed delta (`0.016`) and calls:
  1) `player.update(...)` with terrain height callback from `World`
  2) `world.updateChunks(...)` based on player position
  3) `renderer.render(...)`

## Core architecture (read these first)
- `src/world.ts`: procedural terrain + biomes + chunk streaming + city/building generation.
- `src/player.ts`: GLB character loading, animation state switching, input handling, jump physics, and 3rd-person camera orbit.
- `src/main.ts`: integration boundary between `World` and `Player`.

## World generation conventions
- Keep procedural output deterministic by deriving all RNG/noise from `seed` (`alea` + `simplex-noise`).
- Terrain elevation is noise-based and normalized; ocean is clamped to `SEA_LEVEL`.
- Chunk lifecycle is managed by `updateChunks(...)` and `chunks: Map<string, THREE.Mesh>`.
- City placement is chunk-seeded (`seed-chunk-cx-cz`) and city content is city-seeded (`seed-city-x-z`).
- City flattening/elevation logic affects gameplay height via `getRealElevation(...)` (used by player movement callback).

## Player/camera/input conventions
- Character is loaded from `src/finaluserchar.glb`; keep fallback temp mesh behavior intact for load latency.
- Camera yaw (`camYaw`) is the source of truth for both camera position and character facing.
- Inputs currently mapped in `Player`:
  - Move: `W/A/S/D`
  - Jump: `Space`
  - Talk loop: `Q` (stops on movement)
  - Magic: `F`
- Pointer lock is requested on document click; mouse movement should only rotate camera when pointer lock is active.

## Assets and paths
- Biome textures are loaded with `assets/<biome>.jpg` from `src/assets/`.
- Keep asset paths compatible with Vite’s browser runtime (relative URLs from `src/`).
- `GLTFLoader` import path uses `three/examples/jsm/...`; preserve this import style.

## Developer workflow (non-obvious)
- There are no `npm` scripts in `src/package.json`; use direct commands from `README.md`:
  - `cd src`
  - `npm i`
  - `npx vite`
- If you add scripts, keep existing direct-command workflow valid unless explicitly migrating docs.

## Change guidance for agents
- Prefer small edits in `World` constants (`CHUNK_SIZE`, `RENDER_DISTANCE`, subdivisions, scales) before algorithm rewrites.
- When changing movement/collision, integrate with `World` APIs (`getRealElevation`, `isBlocked`) instead of duplicating terrain checks.
- Preserve strict TypeScript compatibility in `src/tsconfig.json` and existing class-based structure.