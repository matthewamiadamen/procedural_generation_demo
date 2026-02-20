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

describe("World unit tests", () => {
  it("normalise maps -1, 0, 1 into 0, 0.5, 1", () => {
    const world = new World(new THREE.Scene(), "seed-a");
    expect(world.normalise(-1)).toBeCloseTo(0, 8);
    expect(world.normalise(0)).toBeCloseTo(0.5, 8);
    expect(world.normalise(1)).toBeCloseTo(1, 8);
  });

  it("getChunkKey makes stable chunk keys", () => {
    const world = new World(new THREE.Scene(), "seed-a");
    expect(world.getChunkKey(2, -4)).toBe("2,-4");
  });

  it("getBiome returns expected biome buckets", () => {
    const world = new World(new THREE.Scene(), "seed-a");
    expect(world.getBiome(0.1, 0.5, 0.5)).toBe("ocean");
    expect(world.getBiome(0.5, 0.6, 0.1)).toBe("desert");
    expect(world.getBiome(0.65, 0.7, 0.7)).toBe("rainforest");
  });

  it("isBlocked returns true when point is inside a building bounds", () => {
    const world = new World(new THREE.Scene(), "seed-a");
    world.buildings.push({ minX: 10, maxX: 20, minZ: 30, maxZ: 40 });

    expect(world.isBlocked(15, 35)).toBe(true);
    expect(world.isBlocked(25, 35)).toBe(false);
  });

  it("isInWater follows sea level threshold", () => {
    const world = new World(new THREE.Scene(), "seed-a");
    world.getElevation = vi.fn().mockReturnValue(0.2);
    expect(world.isInWater(0, 0)).toBe(true);

    world.getElevation = vi.fn().mockReturnValue(0.8);
    expect(world.isInWater(0, 0)).toBe(false);
  });
});
