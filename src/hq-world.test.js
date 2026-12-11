import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollisionIndex } from './city-layout.js';
import { createCharacterMotor } from './character-motor.js';
import { createDoorSystem } from './hq-systems.js';
import { HQ_ELEVATOR_FLOORS } from './hq-floor-kit.js';
import { RANGE_TARGET_MOUNTS } from './hq-floor-range.js';
import { createHQWorld, headquartersGroundHeight, HQ_WORLD_ENTRY, HQ_CITY_RETURN } from './hq-world.js';
import { installCanvasDocument } from './hq-test-helpers.js';

function fixture() {
  installCanvasDocument();
  const city = new THREE.Scene(),
    cityIndex = createCollisionIndex();
  cityIndex.add({ x: 0, y: 0, z: -150, w: 1248, h: 350, d: 800 });
  const world = createHQWorld();
  const collision = Object.fromEntries(
    ['canOccupy', 'surfaceHeightAt', 'segmentFraction'].map((key) => [
      key,
      (...args) => (world.active ? world.collisionProxy : cityIndex)[key](...args),
    ]),
  );
  const motor = createCharacterMotor({
    groundHeight: (x, z) => (world.active ? world.groundHeight(x, z) : 0),
    collision,
  });
  motor.teleport({ ...HQ_CITY_RETURN }, 0);
  return { world, motor, city, cityIndex };
}

test('multi-floor headquarters builds 14 isolated elevator floors with distinct scenes, collision indices, valid mapZones, and zero warnings', () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  let world, city, cityIndex;
  try {
    ({ world, city, cityIndex } = fixture());
    for (const floor of world.floorList) floor.update(0.016, 1.0);
  } finally {
    console.warn = origWarn;
  }
  assert.equal(warnings.length, 0, `expected zero Three.js/console warnings, got: ${warnings.join(' | ')}`);
  assert.equal(world.shell, null);
  assert.equal(world.headquarters, null);
  assert.equal(headquartersGroundHeight(0, 0), 0);
  assert.equal(world.interior.diagnostics.mode, 'elevator-floors');
  assert.equal(world.floorList.length, 14);
  assert.deepEqual(
    world.floorList.map((f) => f.id),
    HQ_ELEVATOR_FLOORS.map((f) => f.id),
  );
  const seenScenes = new Set([city]);
  const seenCollisions = new Set([cityIndex]);
  for (const floor of world.floorList) {
    assert.equal(seenScenes.has(floor.scene), false, `${floor.id} must own an isolated THREE.Scene`);
    assert.equal(
      seenCollisions.has(floor.collision),
      false,
      `${floor.id} must own an isolated collision index`,
    );
    seenScenes.add(floor.scene);
    seenCollisions.add(floor.collision);
    assert.equal(floor.scene.children.includes(floor.root), true);
    assert.equal(city.children.includes(floor.root), false);
    assert.ok(
      floor.objects.some((o) => o.kind === 'elevator'),
      `${floor.id} must have interactive elevator controls`,
    );
    assert.ok(floor.mapZones.length >= 1, `${floor.id} must expose mapZones for minimap`);
    for (const z of floor.mapZones) {
      assert.equal(typeof z.label, 'string', `${floor.id} mapZone must have string label`);
      assert.ok(z.label.length > 0, `${floor.id} mapZone label must be non-empty`);
      assert.ok(z.xMax > z.xMin && z.zMax > z.zMin, `${floor.id} mapZone ${z.label} has invalid bounds`);
    }
    for (const obj of floor.objects) {
      if (obj.type !== 'seat' && obj.type !== 'bed') continue;
      assert.ok(obj.seat, `${floor.id} ${obj.name} must define seat coordinates`);
      assert.ok(obj.exits?.length >= 1, `${floor.id} ${obj.name} must define exit coordinates`);
      assert.ok(
        Math.abs(obj.seat.y - obj.exits[0].y) <= 0.24,
        `${floor.id} ${obj.name} seat.y (${obj.seat.y}) must match floor exit.y (${obj.exits[0].y})`,
      );
      assert.ok(
        obj.exits.some((e) => floor.collision.canOccupy(e.x, e.z, e.y, 1.75, 0.3)),
        `${floor.id} ${obj.name} exit must be unobstructed`,
      );
    }
  }
  const rangeFloor = world.floors.get('7F');
  assert.equal(world.range.root.parent, rangeFloor.scene);
  assert.equal(world.lobbyScene, world.floors.get('1F').scene);
});

test('enter, elevator floor transfers, and exit move gameplay visuals without Euler flip and return beyond city portal', () => {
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
  assert.equal(world.floorId, '1F');
  assert.deepEqual(first.position, HQ_WORLD_ENTRY);
  assert.deepEqual(motor.state.position, HQ_WORLD_ENTRY);
  assert.equal(motor.grounded, true);
  assert.equal(avatar.parent, world.floors.get('1F').scene);
  assert.equal(gun.parent, world.floors.get('1F').scene);
  assert.equal(cityMesh.parent, city);
  assert.equal(light.parent, city);
  assert.deepEqual(avatar.getWorldPosition(new THREE.Vector3()).toArray(), [5, 3, 4]);
  assert.equal(world.enter({ motor, view: { yaw: 2 }, objects: [cityMesh] }), false);
  assert.equal(world.anchor.position.z, 258);
  assert.equal(world.anchor.yaw, 0.1);

  // Ride the elevator through every single floor and verify dynamic objects follow cleanly.
  for (const meta of HQ_ELEVATOR_FLOORS) {
    const arrival = world.goToFloor(meta.id, { motor });
    assert.ok(arrival, `goToFloor(${meta.id}) failed`);
    assert.equal(world.floorId, meta.id);
    assert.equal(world.scene, world.floors.get(meta.id).scene);
    assert.equal(avatar.parent, world.floors.get(meta.id).scene);
    assert.equal(gun.parent, world.floors.get(meta.id).scene);
    assert.equal(world.worldObjects.includes(world.floors.get(meta.id).root), true);
    assert.equal(world.worldObjects.includes(avatar), false);
    assert.equal(
      world.collisionProxy.canOccupy(arrival.position.x, arrival.position.z, arrival.position.y, 1.75, 0.38),
      true,
      `elevator arrival on ${meta.id} must be unobstructed`,
    );
  }

  // Return to 1F, face south toward exit portal, and exit back to Mikado City.
  world.goToFloor('1F', { motor });
  avatar.rotation.set(0, Math.PI, 0);
  avatar.updateMatrixWorld(true);
  const exit = world.exit({ motor });
  assert.equal(world.active, false);
  assert.deepEqual(exit, { position: HQ_CITY_RETURN, yaw: Math.PI, pitch: 0 });
  assert.deepEqual(motor.state.position, HQ_CITY_RETURN);
  assert.equal(avatar.parent, city);
  assert.equal(gun.parent, city);
  assert.equal(avatar.rotation.x, 0);
  assert.equal(avatar.rotation.z, 0);
  avatar.rotation.y = motor.state.heading;
  avatar.updateMatrixWorld(true);
  const facing = new THREE.Vector3(0, 0, -1).applyQuaternion(avatar.quaternion);
  assert.ok(facing.z > 0.99, `expected avatar to face +Z (south), got ${facing.toArray()}`);
  assert.equal(world.snapshot.transferredObjects, 0);
  assert.equal(world.exit({ motor }), false);
});

test('explicit return anchors are copied and 7F sniper range has clear sightlines to all 12 targets', () => {
  const { world, motor } = fixture();
  const returnPoint = { x: 12, y: 0, z: 286 };
  world.enter({ motor, returnPoint, returnView: { yaw: 1.2, pitch: -0.1 } });
  returnPoint.z = 0;

  // On 1F the 7F live range stays inactive.
  assert.equal(world.range.active, false);

  // Riding to 7F activates the physical sniper range with unobstructed sightlines from the booths.
  world.goToFloor('7F', { motor });
  assert.equal(world.range.active, true);
  assert.equal(world.range.targets.length, 12);
  for (const mount of RANGE_TARGET_MOUNTS) {
    const frac = world.collisionProxy.segmentFraction(
      { x: mount.x, y: 1.65, z: -9 },
      { x: mount.x, y: mount.y, z: mount.z + 0.5 },
    );
    assert.equal(frac, 1, `lane ${mount.lane} sightline blocked at fraction ${frac}`);
  }
  world.range.recordShot();
  assert.equal(world.range.snapshot.shots, 1);

  const exit = world.exit({ motor });
  assert.equal(world.range.active, false);
  assert.equal(exit.position.z, 286);
  assert.equal(exit.yaw, 1.2);
  assert.equal(exit.pitch, -0.1);
});

test('player can walk smoothly out of the elevator on all 14 floors and traverse key interior features', () => {
  const { world, motor } = fixture();
  world.enter({ motor });

  function walkForward(yaw, steps = 120, doors = null) {
    for (let i = 0; i < steps; i++) {
      doors?.update(1 / 60, motor.position, () => null);
      motor.update(1 / 60, { forward: 1 }, yaw);
    }
  }

  for (const floor of world.floorList) {
    const arr = world.goToFloor(floor.id, { motor });
    const doors = createDoorSystem(floor.doors);
    for (let i = 0; i < 45; i++) doors.update(1 / 60, motor.position, () => null);
    walkForward(arr.yaw, 120, doors);
    const moved = Math.hypot(motor.position.x - arr.position.x, motor.position.z - arr.position.z);
    assert.ok(moved > 3.2, `failed to walk out of ${floor.id} elevator (moved ${moved.toFixed(2)} m)`);
  }

  // Chairs created via ctx.seat face forward (away from backrest) in avatar heading convention.
  const lobbyBench = world.floors.get('1F').objects.find((o) => o.name === '西側迎賓休憩長椅 A');
  assert.ok(lobbyBench, '1F lobby bench must exist');
  assert.ok(-Math.sin(lobbyBench.yaw) > 0.99, `west lobby bench must face +X (east), yaw=${lobbyBench.yaw}`);
  const cmdChair = world.floors.get('57F').objects.find((o) => o.name === '最高指揮官座席');
  assert.ok(cmdChair, '57F commander seat must exist');
  assert.ok(-Math.cos(cmdChair.yaw) < -0.99, `57F commander seat must face -Z (north toward screen), yaw=${cmdChair.yaw}`);

  // 3F B-Rank Spectator Hall + Standard / Combat Training Rooms.
  const f3 = world.floors.get('3F');
  assert.ok(f3.mapZones.some((z) => z.label.includes('觀戰')), '3F must have Spectator Hall zone');
  assert.ok(f3.objects.some((o) => o.kind === 'training'), '3F must expose training room terminal');

  // 6F Medical Ward + A-Rank Luxury Strategy Suite + Apple-Green Lounge.
  const f6 = world.floors.get('6F');
  assert.ok(f6.objects.filter((o) => o.type === 'bed').length >= 5, '6F must have 4 hospital beds + A-Rank Bailout mat');
  assert.ok(f6.mapZones.some((z) => z.label.includes('和室')), '6F must have A-Rank 4.5-tatami room zone');

  // 8F Enlistment Auditorium stage stairs climbable + Press Hall accessible.
  world.goToFloor('8F', { motor });
  motor.teleport({ x: 10.2, y: 0, z: -10.8 }, 0);
  walkForward(0, 180);
  assert.ok(motor.position.y >= 1.2, `expected to climb 8F stage stairs, y=${motor.position.y}`);

  // 12F Trigger R&D hologram + Interrogation Room & One-Way Glass collision.
  world.goToFloor('12F', { motor });
  assert.ok(
    world.interior.projections.some((p) => p.id === 'rnd-trigger-holo'),
    '12F must include toggleable rnd-trigger-holo projection',
  );
  const hyuseChair = world.floors.get('12F').objects.find((o) => o.type === 'seat' && o.name.includes('訊問椅'));
  assert.ok(hyuseChair, '12F must include iconic high-back interrogation chair');

  // 15F Sealed Selection Module capsule bed & 11-squad A-Rank Monitor Hall.
  const f15 = world.floors.get('15F');
  assert.ok(f15.objects.some((o) => o.type === 'bed' && o.name.includes('膠囊床')), '15F must include capsule bed');
  assert.ok(f15.mapZones.some((z) => z.label.includes('監控')), '15F must include A-Rank Monitor Hall zone');

  // 20F Holo Display Auditorium exposes toggleable Neighborhood hologram & animates cleanly.
  world.goToFloor('20F', { motor });
  const holo = world.interior.projections.find((p) => p.id === 'neighborhood-holo');
  assert.ok(holo, '20F must include neighborhood-holo projection');
  world.update(0.5, 1.0);

  // RF Rooftop perimeter concrete parapet prevents falling off all 4 edges.
  world.goToFloor('RF', { motor });
  for (const [start, yaw] of [
    [{ x: 0, y: 0, z: -27 }, 0],
    [{ x: 0, y: 0, z: 27 }, Math.PI],
    [{ x: 27, y: 0, z: 0 }, -Math.PI / 2],
    [{ x: -27, y: 0, z: 0 }, Math.PI / 2],
  ]) {
    motor.teleport(start, yaw);
    walkForward(yaw, 180);
    assert.ok(
      Math.abs(motor.position.x) < 32.5 && Math.abs(motor.position.z) < 32.5,
      `RF parapet failed to stop player at (${motor.position.x.toFixed(1)}, ${motor.position.z.toFixed(1)})`,
    );
  }

  // B2 Hangar includes the parked Away Ship on top of the central octagonal platform with walkable front stairs.
  world.goToFloor('B2', { motor });
  motor.teleport({ x: 0, y: 0, z: -31 }, 0);
  walkForward(0, 260);
  assert.ok(motor.position.y >= 2.8, `expected to climb B2 Away Ship platform stairs, y=${motor.position.y}`);

  // B3 Mother Trigger Vault blast door opens cleanly into the subterranean core chamber.
  world.goToFloor('B3', { motor });
  const doorsB3 = createDoorSystem(world.floors.get('B3').doors);
  const blastDoor = world.floors.get('B3').doors.find((d) => d.z < 5);
  assert.ok(blastDoor, 'B3 must include blast sliding door into Mother Trigger Vault');
  motor.teleport({ x: 0, y: 0, z: blastDoor.z + 2.4 }, 0);
  for (let i = 0; i < 60; i++) doorsB3.update(1 / 60, motor.position, () => null);
  walkForward(0, 150, doorsB3);
  assert.ok(motor.position.z < blastDoor.z - 2.0, `failed to enter B3 Mother Trigger Vault, z=${motor.position.z}`);
  world.update(0.5, 1.0);

  // 5F sliding doors open smoothly into both East Cafeteria and West Strategy Room.
  world.goToFloor('5F', { motor });
  const doors5 = createDoorSystem(world.floors.get('5F').doors);
  motor.teleport({ x: 5.2, y: 0, z: -2 }, -Math.PI / 2);
  for (let i = 0; i < 60; i++) doors5.update(1 / 60, motor.position, () => null);
  walkForward(-Math.PI / 2, 120, doors5);
  assert.ok(motor.position.x > 8.5, `failed to walk into 5F East Cafeteria, x=${motor.position.x}`);
});

test('entering HQ directly from the exterior 350 m rooftop lands on RF and exiting via RF returns to the real 350 m rooftop', async () => {
  const { HQ_ROOF_RETURN } = await import('./hq-world.js');
  const { world, motor, city } = fixture();
  const avatar = new THREE.Group();
  city.add(avatar);

  // Enter directly onto RF from the exterior rooftop elevator penthouse.
  const arr = world.enter({ motor, floorId: 'RF', objects: [avatar] });
  assert.ok(arr);
  assert.equal(world.active, true);
  assert.equal(world.floorId, 'RF');
  assert.equal(world.scene, world.roofScene);
  assert.equal(avatar.parent, world.roofScene);
  assert.equal(
    world.collisionProxy.canOccupy(arr.position.x, arr.position.z, arr.position.y, 1.75, 0.38),
    true,
    'RF rooftop entry arrival must be unobstructed',
  );
  // RF exterior rooftop transit portal area (x=13.5, z=21.5..22.5) must be unobstructed.
  assert.equal(world.collisionProxy.canOccupy(13.5, 21.5, 0, 1.75, 0.35), true, 'RF hqRoof portal approach must be clear');

  // Ride down to 1F via elevator and verify exiting through 1F still returns to ground plaza (y = 0).
  assert.ok(world.goToFloor('1F', { motor }));
  const groundExit = world.exit({ motor, returnPoint: HQ_CITY_RETURN, returnView: { yaw: Math.PI, pitch: 0 } });
  assert.deepEqual(groundExit.position, HQ_CITY_RETURN);
  assert.equal(avatar.parent, city);

  // Enter 1F -> ride elevator to RF -> exit to real exterior 350 m rooftop.
  assert.ok(world.enter({ motor, floorId: '1F', objects: [avatar] }));
  assert.ok(world.goToFloor('RF', { motor }));
  const roofExit = world.exit({
    motor,
    returnPoint: HQ_ROOF_RETURN,
    returnView: { yaw: Math.PI, pitch: -0.05 },
  });
  assert.equal(world.active, false);
  assert.deepEqual(roofExit.position, HQ_ROOF_RETURN);
  assert.equal(motor.state.position.y, 350);
  assert.equal(avatar.parent, city);
});
