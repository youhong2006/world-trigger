import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollisionIndex } from './city-layout.js';
import { createCharacterMotor } from './character-motor.js';
import { createDoorSystem } from './hq-systems.js';
import { HQ_HUB_FACILITIES, hubFacilityAt, hubFacilityDestination } from './hq-hub.js';
import { createHQWorld, headquartersGroundHeight, HQ_WORLD_ENTRY, HQ_CITY_RETURN } from './hq-world.js';
import { installCanvasDocument } from './hq-test-helpers.js';

function fixture() {
  installCanvasDocument();
  const city = new THREE.Scene(),
    cityIndex = createCollisionIndex();
  cityIndex.add({ x: 0, y: 0, z: -150, w: 1248, h: 350, d: 800 });
  const world = createHQWorld();
  const collision = Object.fromEntries(
    ['canOccupy', 'surfaceHeightAt'].map((key) => [
      key,
      (...args) => (world.active ? world.index : cityIndex)[key](...args),
    ]),
  );
  const motor = createCharacterMotor({
    groundHeight: (x, z) => (world.active ? world.groundHeight(x, z) : 0),
    collision,
  });
  motor.teleport({ ...HQ_CITY_RETURN }, 0);
  return { world, motor, city, cityIndex };
}

test('headquarters hub has its own scene, collision, 8 non-overlapping facilities and no exterior shell', () => {
  const { world, city, cityIndex } = fixture();
  assert.notEqual(world.scene, city);
  assert.notEqual(world.index, cityIndex);
  assert.equal(world.shell, null);
  assert.equal(world.headquarters, null);
  assert.equal(world.scene.children.includes(world.interior.root), true);
  assert.equal(city.children.includes(world.interior.root), false);
  assert.equal(headquartersGroundHeight(0, 0), 0);
  assert.equal(world.interior.facilities.length, 8);
  assert.deepEqual(
    world.interior.facilities.map((facility) => facility.id),
    HQ_HUB_FACILITIES.map((facility) => facility.id),
  );
  assert.equal(world.worldObjects.includes(world.interior.root), true);
  assert.equal(world.worldObjects.includes(world.range.root), true);
  // Guarantee no two facility room bounds overlap
  for (let i = 0; i < HQ_HUB_FACILITIES.length; i++) {
    for (let j = i + 1; j < HQ_HUB_FACILITIES.length; j++) {
      const a = HQ_HUB_FACILITIES[i].bounds;
      const b = HQ_HUB_FACILITIES[j].bounds;
      const overlapX = a.xMin < b.xMax && a.xMax > b.xMin;
      const overlapZ = a.zMin < b.zMax && a.zMax > b.zMin;
      assert.equal(
        overlapX && overlapZ,
        false,
        `${HQ_HUB_FACILITIES[i].code} overlaps ${HQ_HUB_FACILITIES[j].code}`,
      );
    }
  }
});

test('enter and exit transfer only gameplay visuals and return beyond the city portal', () => {
  const { world, motor, city } = fixture();
  const avatar = new THREE.Group(),
    gun = new THREE.Group(),
    cityMesh = new THREE.Group(),
    light = new THREE.PointLight();
  avatar.position.set(5, 3, 4);
  city.add(avatar, gun, cityMesh, light);
  motor.teleport({ x: 0, y: 0, z: 258 }, 0.1);
  const first = world.enter({ motor, view: { yaw: 0.1, pitch: 0.2 }, objects: [avatar, gun, light] });
  assert.equal(world.active, true);
  assert.deepEqual(first.position, HQ_WORLD_ENTRY);
  assert.deepEqual(motor.state.position, HQ_WORLD_ENTRY);
  assert.equal(motor.grounded, true);
  assert.equal(avatar.parent, world.scene);
  assert.equal(gun.parent, world.scene);
  assert.equal(cityMesh.parent, city);
  assert.equal(light.parent, city);
  assert.deepEqual(avatar.getWorldPosition(new THREE.Vector3()).toArray(), [5, 3, 4]);
  assert.equal(world.enter({ motor, view: { yaw: 2 }, objects: [cityMesh] }), false);
  assert.equal(world.anchor.position.z, 258);
  assert.equal(world.anchor.yaw, 0.1);
  assert.equal(cityMesh.parent, city);
  const exit = world.exit({ motor });
  assert.equal(world.active, false);
  assert.deepEqual(exit, { position: HQ_CITY_RETURN, yaw: Math.PI, pitch: 0 });
  assert.deepEqual(motor.state.position, HQ_CITY_RETURN);
  assert.equal(avatar.parent, city);
  assert.equal(gun.parent, city);
  assert.equal(world.snapshot.transferredObjects, 0);
  assert.equal(world.exit({ motor }), false);
  assert.equal(world.enter({ motor, objects: [avatar, gun] }) !== false, true);
  assert.equal(world.exit({ motor }) !== false, true);
  assert.equal(avatar.parent, city);
});

test('explicit return anchors are copied and shooting hall works inside RNG-01 only when enabled', () => {
  const { world, motor } = fixture();
  const returnPoint = { x: 12, y: 0, z: 286 };
  world.enter({ motor, returnPoint, returnView: { yaw: 1.2, pitch: -0.1 } });
  returnPoint.z = 0;
  const rangePoint = { x: -14, y: 0, z: -138 };
  world.range.update(0.1, rangePoint, true);
  assert.equal(world.range.active, true);
  world.range.recordShot();
  assert.equal(world.range.snapshot.shots, 1);
  const exit = world.exit({ motor });
  assert.equal(world.range.active, false);
  assert.equal(exit.position.z, 286);
  assert.equal(exit.yaw, 1.2);
  assert.equal(exit.pitch, -0.1);
});

test('player can seamlessly walk down the corridor and through every facility sliding door', () => {
  const { world, motor } = fixture();
  world.enter({ motor });
  const doors = createDoorSystem(world.interior.doors);
  function walkSegment(tx, tz, maxSteps = 2200) {
    for (let i = 0; i < maxSteps; i++) {
      const dx = tx - motor.position.x;
      const dz = tz - motor.position.z;
      if (Math.hypot(dx, dz) < 0.7) return true;
      const yaw = Math.atan2(-dx, -dz);
      doors.update(1 / 60, motor.position, () => null);
      motor.update(1 / 60, { forward: 1, sprint: true }, yaw);
    }
    return false;
  }
  for (const facility of HQ_HUB_FACILITIES) {
    const dest = hubFacilityDestination(facility);
    // Walk to corridor outside the doorway, pause briefly for automatic door, then enter room.
    const approachX = facility.side === 'left' ? -4 : facility.side === 'right' ? 4 : 0;
    const approachZ = facility.side === 'north' ? facility.door.z + 3 : facility.door.z;
    assert.equal(walkSegment(approachX, approachZ), true, `could not reach corridor outside ${facility.code}`);
    for (let t = 0; t < 40; t++) doors.update(1 / 60, motor.position, () => null);
    assert.equal(walkSegment(dest.x, dest.z), true, `could not walk through door into ${facility.code}`);
    assert.equal(hubFacilityAt(motor.position)?.id, facility.id, `not inside ${facility.code}`);
    assert.equal(walkSegment(0, approachZ), true, `could not walk back to corridor from ${facility.code}`);
  }
});

test('exiting headquarters while facing south preserves forward avatar orientation', () => {
  const { world, motor, city } = fixture();
  const avatarAnchor = new THREE.Group();
  city.add(avatarAnchor);
  world.enter({ motor, objects: [avatarAnchor] });
  // Turn around toward the south exit portal before walking out.
  avatarAnchor.rotation.set(0, Math.PI, 0);
  avatarAnchor.updateMatrixWorld(true);
  const exit = world.exit({ motor });
  assert.equal(exit.yaw, Math.PI);
  assert.equal(avatarAnchor.rotation.x, 0);
  assert.equal(avatarAnchor.rotation.z, 0);
  avatarAnchor.rotation.y = motor.state.heading;
  avatarAnchor.updateMatrixWorld(true);
  const facing = new THREE.Vector3(0, 0, -1).applyQuaternion(avatarAnchor.quaternion);
  assert.ok(facing.z > 0.99, `expected avatar to face +Z (south), got ${facing.toArray()}`);
});
