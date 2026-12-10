import * as THREE from 'three';
import { createCollisionIndex } from './city-layout.js';
import { createHQHub, HQ_HUB_ENTRY } from './hq-hub.js';
import { createHQRange } from './hq-range.js';

export const HQ_WORLD_ENTRY = Object.freeze({ ...HQ_HUB_ENTRY });
export const HQ_CITY_RETURN = Object.freeze({ x: 0, y: 0, z: 282 });

// Flat floor datum for the pocket-dimension corridor hub.
export function headquartersGroundHeight() {
  return 0;
}

/** A clean, independent pocket-dimension corridor hub. No giant exterior shell is built here. */
export function createHQWorld({ storage, notify = () => {} } = {}) {
  const scene = new THREE.Scene();
  scene.name = 'BORDER pocket-dimension headquarters hub';
  scene.background = new THREE.Color('#0c1e2e');
  scene.fog = new THREE.Fog('#102538', 180, 420);
  const index = createCollisionIndex({ groundHeight: headquartersGroundHeight });

  const ambient = new THREE.HemisphereLight('#dff3ff', '#3b5163', 1.85);
  const key = new THREE.DirectionalLight('#f4fbff', 1.35);
  key.position.set(60, 120, 80);
  key.castShadow = false;
  const fill = new THREE.DirectionalLight('#9ed9f5', 0.7);
  fill.position.set(-80, 90, -140);
  fill.castShadow = false;
  scene.add(ambient, key, fill);

  const interior = createHQHub({ scene, collision: index });
  const range = createHQRange({ scene, collision: index, storage, notify });
  range.update(0, HQ_WORLD_ENTRY, false);
  const worldObjects = Object.freeze(scene.children.filter((object) => !object.isLight));
  const ownObjects = new Set(scene.children);
  let active = false,
    anchor = null,
    returnPoint = { ...HQ_CITY_RETURN },
    returnView = { yaw: Math.PI, pitch: 0 };
  let moved = [];

  function enter({ motor, view = {}, objects = [], returnPoint: point, returnView: facing } = {}) {
    if (active || !motor) return false;
    anchor = { position: { ...motor.position }, yaw: view.yaw ?? 0, pitch: view.pitch ?? 0 };
    returnPoint = { ...(point ?? HQ_CITY_RETURN) };
    returnView = { yaw: facing?.yaw ?? Math.PI, pitch: facing?.pitch ?? 0 };
    moved = [];
    for (const object of new Set(objects)) {
      if (
        !object?.isObject3D ||
        object.isLight ||
        ownObjects.has(object) ||
        !object.parent ||
        object.parent === scene
      )
        continue;
      moved.push({ object, parent: object.parent });
      scene.add(object);
    }
    active = true;
    interior.updateVisibility(HQ_WORLD_ENTRY, true);
    motor.teleport({ ...HQ_WORLD_ENTRY }, 0);
    range.update(0, motor.position, true);
    return { position: { ...HQ_WORLD_ENTRY }, yaw: 0, pitch: 0 };
  }

  function exit({ motor } = {}) {
    if (!active || !motor) return false;
    range.update(0, motor.position, false);
    interior.updateVisibility(motor.position, false);
    for (const { object, parent } of moved) {
      // A simulation must restore dynamic objects before leaving this world;
      // add safely reparents them without decomposing Euler rotations.
      parent.add(object);
    }
    moved = [];
    active = false;
    motor.teleport({ ...returnPoint }, returnView.yaw);
    return { position: { ...returnPoint }, ...returnView };
  }

  return {
    scene,
    index,
    interior,
    range,
    shell: null,
    headquarters: null,
    worldObjects,
    groundHeight: headquartersGroundHeight,
    enter,
    exit,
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
        entry: { ...HQ_WORLD_ENTRY },
        returnPoint: { ...returnPoint },
        transferredObjects: moved.length,
        interior: interior.diagnostics,
      };
    },
  };
}
