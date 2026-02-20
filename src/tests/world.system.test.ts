import { describe, expect, it, vi } from "vitest";

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");

  class MockTextureLoader {
    load() {
      return new actual.Texture();
    }
  }

  return {
    ...actual,
    TextureLoader: MockTextureLoader,
  };
});

import * as THREE from "three";
import { World } from "../world";

function citySignature(world: World) {
  return world.cities
    .map((c) => `${c.minX}:${c.maxX}:${c.minZ}:${c.maxZ}:${c.elevation.toFixed(6)}`)
    .sort();
}

describe("System tests (functional-spec aligned)", () => {
  it("Scenario 1/2: world chunk generation loads around player and keeps chunk budget while moving", () => {
    const world = new World(new THREE.Scene(), "sys-seed-1");

    world.updateChunks(0, 0);
    const expectedCount = (world.RENDER_DISTANCE * 2 + 1) ** 2;
    expect(world.chunks.size).toBe(expectedCount);

    const firstKeys = new Set(world.chunks.keys());
    world.updateChunks(world.CHUNK_SIZE * 5, 0);

    expect(world.chunks.size).toBe(expectedCount);
    const overlap = [...world.chunks.keys()].filter((k) => firstKeys.has(k)).length;
    expect(overlap).toBeLessThan(expectedCount);
  });

  it("FR9: same seed gives reproducible terrain values", () => {
    const sceneA = new THREE.Scene();
    const sceneB = new THREE.Scene();
    const a = new World(sceneA, "repeat-seed");
    const b = new World(sceneB, "repeat-seed");

    const points: Array<[number, number]> = [
      [0, 0],
      [150, 220],
      [-500, 1200],
      [999, -321],
    ];

    for (const [x, z] of points) {
      expect(a.getElevation(x, z)).toBeCloseTo(b.getElevation(x, z), 10);
      expect(a.getMoisture(x, z)).toBeCloseTo(b.getMoisture(x, z), 10);
      expect(a.getRealElevation(x, z)).toBeCloseTo(b.getRealElevation(x, z), 10);
    }
  });

  it("FR9: different seed changes terrain at least at one sampled point", () => {
    const a = new World(new THREE.Scene(), "seed-1");
    const b = new World(new THREE.Scene(), "seed-2");

    const points: Array<[number, number]> = [
      [80, 80],
      [350, -100],
      [900, 700],
      [-250, 123],
    ];

    const diffs = points.map(([x, z]) => Math.abs(a.getElevation(x, z) - b.getElevation(x, z)));
    expect(diffs.some((d) => d > 1e-6)).toBe(true);
  });

  it("Scenario 3: city placement is deterministic for same seed/chunks", () => {
    const a = new World(new THREE.Scene(), "city-seed");
    const b = new World(new THREE.Scene(), "city-seed");

    for (let cx = -2; cx <= 2; cx++) {
      for (let cz = -2; cz <= 2; cz++) {
        a.generateCitiesForChunk(cx, cz);
        b.generateCitiesForChunk(cx, cz);
      }
    }

    expect(citySignature(a)).toEqual(citySignature(b));
  });

  it("FR4: collision blocks inside generated building rectangles", () => {
    const world = new World(new THREE.Scene(), "city-collision-seed");

    for (let cx = -5; cx <= 5 && world.buildings.length === 0; cx++) {
      for (let cz = -5; cz <= 5 && world.buildings.length === 0; cz++) {
        world.generateCitiesForChunk(cx, cz);
      }
    }

    expect(world.buildings.length).toBeGreaterThan(0);
    const b = world.buildings[0];
    expect(world.isBlocked((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)).toBe(true);
  });

});
