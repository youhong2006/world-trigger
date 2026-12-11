import { HQ_ELEVATOR_FLOORS } from './hq-floor-kit.js';
import { buildLobbyFloor } from './hq-floor-lobby.js';
import { buildRankFloor } from './hq-floor-rank.js';
import { buildSpectatorFloor } from './hq-floor-spectator.js';
import { buildOpsFloor } from './hq-floor-ops.js';
import { buildMedicalFloor } from './hq-floor-medical.js';
import { buildRangeFloor } from './hq-floor-range.js';
import { buildAuditoriumFloor } from './hq-floor-auditorium.js';
import { buildRndFloor } from './hq-floor-rnd.js';
import { buildSelectionFloor } from './hq-floor-selection.js';
import { buildBriefingFloor } from './hq-floor-briefing.js';
import { buildCommandFloor } from './hq-floor-command.js';
import { buildRoofFloor } from './hq-floor-roof.js';
import { buildHangarFloor } from './hq-floor-hangar.js';
import { buildVaultFloor } from './hq-floor-vault.js';
import { createHQRange } from './hq-range.js';

export const HQ_WORLD_ENTRY = Object.freeze({ x: 0, y: 0, z: 2 });
export const HQ_CITY_RETURN = Object.freeze({ x: 0, y: 0, z: 282 });
export const HQ_ROOF_RETURN = Object.freeze({ x: 0, y: 350, z: 147 });

// Default flat datum when queried outside a specific floor instance.
export function headquartersGroundHeight() {
  return 0;
}

/**
 * Multi-floor pocket-dimension BORDER Headquarters.
 * Each elevator floor owns its own dedicated 3D scene, lighting, fog, and collision index
 * so every facility preserves its authentic anime proportions with zero overlap.
 */
export function createHQWorld({ storage, notify = () => {} } = {}) {
  const floorList = [
    buildLobbyFloor(),
    buildRankFloor(),
    buildSpectatorFloor(),
    buildOpsFloor(),
    buildMedicalFloor(),
    buildRangeFloor(),
    buildAuditoriumFloor(),
    buildRndFloor(),
    buildSelectionFloor(),
    buildBriefingFloor(),
    buildCommandFloor(),
    buildRoofFloor(),
    buildHangarFloor(),
    buildVaultFloor(),
  ];
  const floors = new Map(floorList.map((f) => [f.id, f]));
  const lobbyFloor = floors.get('1F');
  const rangeFloor = floors.get('7F');
  const roofFloor = floors.get('RF');

  const range = createHQRange({
    scene: rangeFloor.scene,
    collision: rangeFloor.collision,
    storage,
    notify,
  });
  range.update(0, HQ_WORLD_ENTRY, false);

  const ownObjectsByFloor = new Map(
    floorList.map((f) => [f.id, new Set(f.scene.children)]),
  );

  let active = false,
    currentFloorId = '1F',
    anchor = null,
    returnPoint = { ...HQ_CITY_RETURN },
    returnView = { yaw: Math.PI, pitch: 0 };
  let moved = [];

  const currentFloor = () => floors.get(currentFloorId) ?? lobbyFloor;

  // Dynamic proxy exposing the currently active floor's collision index to long-lived callers.
  const collisionProxy = {
    canOccupy: (...args) => currentFloor().collision.canOccupy(...args),
    blocked: (...args) => currentFloor().collision.blocked(...args),
    blockedAt: (...args) => currentFloor().collision.blockedAt(...args),
    surfaceHeightAt: (...args) => currentFloor().collision.surfaceHeightAt(...args),
    segmentFraction: (...args) => currentFloor().collision.segmentFraction(...args),
    hasObstacle: (...args) => currentFloor().collision.hasObstacle(...args),
    overlapsBox: (...args) => currentFloor().collision.overlapsBox(...args),
    add: (...args) => currentFloor().collision.add(...args),
  };

  // Dynamic interior adapter consumed by createHQController.
  const interior = {
    floors,
    floorList,
    floorMetas: HQ_ELEVATOR_FLOORS,
    lifts: [],
    liftDoors: [],
    updateVisibility() {},
    get floorId() {
      return currentFloorId;
    },
    get current() {
      return currentFloor();
    },
    get root() {
      return currentFloor().root;
    },
    get doors() {
      return currentFloor().doors;
    },
    get objects() {
      return currentFloor().objects;
    },
    get projections() {
      return currentFloor().projections;
    },
    get mapZones() {
      return currentFloor().mapZones;
    },
    get mapBounds() {
      return currentFloor().mapBounds;
    },
    get facilities() {
      return HQ_ELEVATOR_FLOORS;
    },
    get diagnostics() {
      const f = currentFloor();
      return {
        mode: 'elevator-floors',
        floorId: f.id,
        floorName: f.meta.name,
        floorCount: floorList.length,
        doors: f.doors.length,
        objects: f.objects.length,
      };
    },
  };

  function openFloorElevatorDoor(floor) {
    const elevDoor = floor.doors.find((d) => d.name === '電梯雙扇門') ?? floor.doors[0];
    if (elevDoor) {
      elevDoor.hold = 2.6;
      elevDoor.progress = 1;
    }
  }

  function enter({ motor, view = {}, objects = [], returnPoint: point, returnView: facing, floorId = '1F' } = {}) {
    if (active || !motor) return false;
    const target = floors.get(floorId) ?? lobbyFloor;
    anchor = { position: { ...motor.position }, yaw: view.yaw ?? 0, pitch: view.pitch ?? 0 };
    returnPoint = { ...(point ?? HQ_CITY_RETURN) };
    returnView = { yaw: facing?.yaw ?? Math.PI, pitch: facing?.pitch ?? 0 };
    currentFloorId = target.id;
    const targetScene = target.scene;
    const ownSet = ownObjectsByFloor.get(target.id);
    moved = [];
    for (const object of new Set(objects)) {
      if (
        !object?.isObject3D ||
        object.isLight ||
        ownSet.has(object) ||
        !object.parent ||
        object.parent === targetScene
      )
        continue;
      moved.push({ object, parent: object.parent });
      targetScene.add(object);
    }
    active = true;
    let arrivalPos;
    let arrivalYaw = 0;
    if (target.id === '1F') {
      arrivalPos = { ...HQ_WORLD_ENTRY };
    } else {
      const dest = target.elevatorOutside ?? target.elevatorSpawn ?? target.spawn;
      arrivalPos = { x: dest.x, y: dest.y, z: dest.z };
      arrivalYaw = dest.yaw ?? 0;
      openFloorElevatorDoor(target);
    }
    motor.teleport(arrivalPos, arrivalYaw);
    range.update(0, motor.position, currentFloorId === '7F');
    return { position: arrivalPos, yaw: arrivalYaw, pitch: 0, floorId: target.id, meta: target.meta };
  }

  function goToFloor(floorId, { motor, useOutside = false } = {}) {
    if (!active || !motor) return false;
    const target = floors.get(floorId);
    if (!target) return false;
    if (floorId !== currentFloorId) {
      for (const { object } of moved) {
        // Use .add() so Three.js never decomposes Euler rotations across floor transfers.
        target.scene.add(object);
      }
      currentFloorId = floorId;
    }
    const dest = useOutside
      ? (target.elevatorOutside ?? target.spawn)
      : (target.elevatorSpawn ?? target.spawn);
    openFloorElevatorDoor(target);
    motor.teleport({ x: dest.x, y: dest.y, z: dest.z }, dest.yaw ?? 0);
    range.update(0, motor.position, currentFloorId === '7F');
    return {
      position: { x: dest.x, y: dest.y, z: dest.z },
      yaw: dest.yaw ?? 0,
      pitch: 0,
      floorId: target.id,
      meta: target.meta,
    };
  }

  function exit({ motor, returnPoint: overridePoint, returnView: overrideView } = {}) {
    if (!active || !motor) return false;
    range.update(0, motor.position, false);
    for (const { object, parent } of moved) {
      parent.add(object);
    }
    moved = [];
    active = false;
    currentFloorId = '1F';
    const dest = { ...(overridePoint ?? returnPoint) };
    const facing = { yaw: overrideView?.yaw ?? returnView.yaw, pitch: overrideView?.pitch ?? returnView.pitch };
    motor.teleport(dest, facing.yaw);
    return { position: dest, ...facing };
  }

  function update(dt, elapsed = 0) {
    if (!active) return;
    currentFloor().update(dt, elapsed);
  }

  return {
    floors,
    floorList,
    lobbyScene: lobbyFloor.scene,
    roofScene: roofFloor.scene,
    roofCollision: roofFloor.collision,
    interior,
    range,
    shell: null,
    headquarters: null,
    collisionProxy,
    enter,
    goToFloor,
    exit,
    update,
    groundHeight: (x, z) => currentFloor().groundHeight(x, z),
    get scene() {
      return currentFloor().scene;
    },
    get index() {
      return currentFloor().collision;
    },
    get currentFloor() {
      return currentFloor();
    },
    get floorId() {
      return currentFloorId;
    },
    get worldObjects() {
      return Array.from(ownObjectsByFloor.get(currentFloorId) ?? []).filter((o) => !o.isLight);
    },
    get active() {
      return active;
    },
    get anchor() {
      return anchor ? { ...anchor, position: { ...anchor.position } } : null;
    },
    get snapshot() {
      return {
        active,
        world: active ? 'border' : 'city',
        floorId: currentFloorId,
        floorName: currentFloor().meta.name,
        floors: HQ_ELEVATOR_FLOORS.map((f) => f.id),
        entry: { ...HQ_WORLD_ENTRY },
        returnPoint: { ...returnPoint },
        transferredObjects: moved.length,
        interior: interior.diagnostics,
      };
    },
  };
}
