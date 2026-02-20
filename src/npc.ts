import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { City, World } from "./world";
import { Player } from "./player";

type NpcAgent = {
  mesh: THREE.Group;
  mixer: THREE.AnimationMixer;
  walkAction: THREE.AnimationAction | null;
  direction: THREE.Vector3;
  idleTime: number;
};

export class Npc {
  private template: THREE.Group | null = null;
  private clip: THREE.AnimationClip | null = null;
  private readonly agents = new Map<string, NpcAgent>();

  scale = 5;
  speed = 10;
  private readonly BLOCK_SIZE = 6;
  private readonly ROAD_EVERY = 4;
  private readonly OUTSIDE_MARGIN = 10;
  private readonly TALK_DISTANCE = 12;
  private readonly SUMMON_REACH_DISTANCE = 4;
  private readonly ACTIVATE_DISTANCE = 260;

  constructor(private scene: THREE.Scene) {
    const loader = new GLTFLoader();
    loader.load(
      "./models/realtruenpc.glb",
      (gltf) => {
        this.template = gltf.scene;
        this.template.scale.setScalar(this.scale);
        const walkLike = gltf.animations.find((clip) => {
          const name = clip.name.toLowerCase();
          return name.includes("walk") || name.includes("run");
        });
        this.clip = walkLike ?? gltf.animations[0] ?? null;
      },
      undefined,
      (error) => {
        console.error("Error loading NPC GLB model:", error);
      }
    );
  }

  update(delta: number, world: World, player: Player) {
    if (!this.template) return;

    const activeKeys = new Set<string>();

    for (const city of world.cities) {
      const key = this.cityKey(city);
      const center = this.cityCenter(city);
      const distToPlayer = center.distanceTo(player.mesh.position);

      if (distToPlayer <= this.ACTIVATE_DISTANCE) {
        activeKeys.add(key);
        if (!this.agents.has(key)) {
          this.spawnForCity(city, world);
        }
      }
    }

    for (const [key, agent] of this.agents) {
      if (!activeKeys.has(key)) {
        this.scene.remove(agent.mesh);
        this.agents.delete(key);
      }
    }

    for (const city of world.cities) {
      const key = this.cityKey(city);
      const agent = this.agents.get(key);
      if (!agent) continue;
      this.updateAgent(agent, city, delta, world, player);
    }
  }

  private updateAgent(
    agent: NpcAgent,
    city: City,
    delta: number,
    world: World,
    player: Player
  ) {
    const toPlayer = new THREE.Vector3().subVectors(player.mesh.position, agent.mesh.position);
    const playerDistance = toPlayer.length();
    const playerInCity = this.isInsideCity(player.mesh.position.x, player.mesh.position.z, city);
    const playerCloseAndTalking = player.isTalking && playerDistance <= this.TALK_DISTANCE;

    // Summon mode: if player talks while in this city, NPC comes to the player using grid movement.
    if (player.isTalking && playerInCity) {
      if (playerDistance <= this.SUMMON_REACH_DISTANCE) {
        if (agent.walkAction) agent.walkAction.paused = true;
        this.faceDirection(agent.mesh, toPlayer);
        agent.mixer.update(delta);
        return;
      }

      const moved = this.stepTowardPlayerGrid(agent, city, world, player.mesh.position, delta);
      if (agent.walkAction) agent.walkAction.paused = !moved;
      agent.mixer.update(delta);
      return;
    }

    if (playerCloseAndTalking) {
      if (agent.walkAction) agent.walkAction.paused = true;
      this.faceDirection(agent.mesh, toPlayer);
      agent.mixer.update(delta);
      return;
    }

    if (agent.idleTime > 0) {
      agent.idleTime -= delta;
      agent.mixer.update(delta);
      return;
    }

    if (Math.random() < 0.0025) {
      agent.idleTime = 0.4 + Math.random() * 1.2;
      agent.mixer.update(delta);
      return;
    }

    const left = new THREE.Vector3(-agent.direction.z, 0, agent.direction.x);
    const right = new THREE.Vector3(agent.direction.z, 0, -agent.direction.x);
    const probe = this.BLOCK_SIZE * 0.9;

    const aheadProbe = agent.mesh.position.clone().addScaledVector(agent.direction, probe);
    const leftProbe = agent.mesh.position.clone().addScaledVector(left, this.BLOCK_SIZE * 1.1);
    const rightProbe = agent.mesh.position.clone().addScaledVector(right, this.BLOCK_SIZE * 1.1);

    const canAhead = this.canWalkAt(aheadProbe.x, aheadProbe.z, city, world);
    const canLeft = this.canWalkAt(leftProbe.x, leftProbe.z, city, world);
    const canRight = this.canWalkAt(rightProbe.x, rightProbe.z, city, world);

    if (!canAhead) {
      if (canLeft || canRight) {
        const chooseLeft = canLeft && (!canRight || Math.random() < 0.5);
        agent.direction.copy(chooseLeft ? left : right).normalize();
      } else {
        agent.direction.multiplyScalar(-1);
      }
    } else if ((canLeft || canRight) && Math.random() < 0.18) {
      const chooseLeft = canLeft && (!canRight || Math.random() < 0.5);
      agent.direction.copy(chooseLeft ? left : right).normalize();
    }

    const move = agent.direction.clone().multiplyScalar(this.speed * delta);
    const next = agent.mesh.position.clone().add(move);

    if (!this.canWalkAt(next.x, next.z, city, world)) {
      agent.direction.multiplyScalar(-1);
      if (agent.walkAction) agent.walkAction.paused = false;
      agent.mixer.update(delta);
      return;
    }

    agent.mesh.position.x = next.x;
    agent.mesh.position.z = next.z;
    agent.mesh.position.y = world.getRealElevation(next.x, next.z) * world.HEIGHT_SCALE + 1;
    this.faceDirection(agent.mesh, agent.direction);
    if (agent.walkAction) agent.walkAction.paused = false;
    agent.mixer.update(delta);
  }

  private stepTowardPlayerGrid(
    agent: NpcAgent,
    city: City,
    world: World,
    target: THREE.Vector3,
    delta: number
  ): boolean {
    const dx = target.x - agent.mesh.position.x;
    const dz = target.z - agent.mesh.position.z;

    const primaryX = Math.abs(dx) >= Math.abs(dz);
    const axisChoices: THREE.Vector3[] = primaryX
      ? [new THREE.Vector3(Math.sign(dx) || 1, 0, 0), new THREE.Vector3(0, 0, Math.sign(dz) || 1)]
      : [new THREE.Vector3(0, 0, Math.sign(dz) || 1), new THREE.Vector3(Math.sign(dx) || 1, 0, 0)];

    for (const axisDir of axisChoices) {
      const step = axisDir.clone().multiplyScalar(this.speed * delta);
      const nextX = agent.mesh.position.x + step.x;
      const nextZ = agent.mesh.position.z + step.z;

      if (!this.canWalkAt(nextX, nextZ, city, world)) continue;

      agent.mesh.position.x = nextX;
      agent.mesh.position.z = nextZ;
      agent.mesh.position.y = world.getRealElevation(nextX, nextZ) * world.HEIGHT_SCALE + 1;
      agent.direction.copy(axisDir).normalize();
      this.faceDirection(agent.mesh, axisDir);
      return true;
    }

    return false;
  }

  private spawnForCity(city: City, world: World) {
    if (!this.template) return;

    const spawn = this.pickSpawn(city, world);
    const mesh = clone(this.template) as THREE.Group;
    mesh.position.set(spawn.x, spawn.y, spawn.z);
    this.scene.add(mesh);

    const mixer = new THREE.AnimationMixer(mesh);
    const walkAction = this.clip ? mixer.clipAction(this.clip) : null;
    if (walkAction) {
      walkAction.setLoop(THREE.LoopRepeat, Infinity);
      walkAction.enabled = true;
      walkAction.timeScale = 1;
      walkAction.paused = false;
      walkAction.play();
    }

    const direction = Math.random() < 0.5
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 0, 1);

    this.agents.set(this.cityKey(city), {
      mesh,
      mixer,
      walkAction,
      direction,
      idleTime: 0,
    });
  }

  private pickSpawn(city: City, world: World) {
    const center = this.cityCenter(city);
    const localCenterX = center.x - city.minX;
    const localCenterZ = center.z - city.minZ;
    const gx = Math.floor(localCenterX / this.BLOCK_SIZE);
    const gz = Math.floor(localCenterZ / this.BLOCK_SIZE);

    const snapToRoad = (g: number) => Math.round(g / this.ROAD_EVERY) * this.ROAD_EVERY;
    const rgx = snapToRoad(gx);
    const rgz = snapToRoad(gz);

    const maxIndexX = Math.max(0, Math.floor((city.maxX - city.minX) / this.BLOCK_SIZE) - 1);
    const maxIndexZ = Math.max(0, Math.floor((city.maxZ - city.minZ) / this.BLOCK_SIZE) - 1);

    const finalGX = Math.max(0, Math.min(maxIndexX, rgx));
    const finalGZ = Math.max(0, Math.min(maxIndexZ, rgz));

    const x = city.minX + (finalGX + 0.5) * this.BLOCK_SIZE;
    const z = city.minZ + (finalGZ + 0.5) * this.BLOCK_SIZE;
    const y = world.getRealElevation(x, z) * world.HEIGHT_SCALE + 1;

    return { x, y, z };
  }

  private cityCenter(city: City) {
    return new THREE.Vector3((city.minX + city.maxX) / 2, 0, (city.minZ + city.maxZ) / 2);
  }

  private cityKey(city: City) {
    return `${city.minX},${city.minZ},${city.maxX},${city.maxZ}`;
  }

  private isInsideCity(x: number, z: number, city: City) {
    return x >= city.minX && x <= city.maxX && z >= city.minZ && z <= city.maxZ;
  }

  private canWalkAt(x: number, z: number, city: City, world: World) {
    const inExpanded =
      x >= city.minX - this.OUTSIDE_MARGIN &&
      x <= city.maxX + this.OUTSIDE_MARGIN &&
      z >= city.minZ - this.OUTSIDE_MARGIN &&
      z <= city.maxZ + this.OUTSIDE_MARGIN;

    if (!inExpanded) return false;

    const inCity =
      x >= city.minX &&
      x <= city.maxX &&
      z >= city.minZ &&
      z <= city.maxZ;

    const onRoad = inCity && this.isRoadCell(x, z, city);
    const onOutsideRing = !inCity;

    if (!(onRoad || onOutsideRing)) return false;
    if (world.isBlocked(x, z)) return false;
    if (world.isInWater(x, z)) return false;

    return true;
  }

  private isRoadCell(x: number, z: number, city: City) {
    const localX = x - city.minX;
    const localZ = z - city.minZ;
    if (localX < 0 || localZ < 0) return false;

    const gx = Math.floor(localX / this.BLOCK_SIZE);
    const gz = Math.floor(localZ / this.BLOCK_SIZE);
    return gx % this.ROAD_EVERY === 0 || gz % this.ROAD_EVERY === 0;
  }

  private faceDirection(mesh: THREE.Group, direction: THREE.Vector3) {
    const flat = direction.clone();
    flat.y = 0;
    if (flat.lengthSq() < 1e-6) return;
    flat.normalize();
    mesh.rotation.y = Math.atan2(flat.x, flat.z);
  }
}
