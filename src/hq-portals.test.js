import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BASE, createCollisionIndex } from './city-layout.js';
import { createHeadquarters } from './headquarters.js';
import { installCanvasDocument } from './hq-test-helpers.js';
import { createHQPortals, HQ_PORTALS, portalNear } from './hq-portals.js';

function ready(portals, position = { x: 0, y: 0, z: 278 }, world = 'city') {
  portals.update(2, position, world, true);
}

test('city fortress has one solid tapered body and a continuous roof instead of occupied wings', () => {
  installCanvasDocument();
  const index = createCollisionIndex(),
    scene = new THREE.Scene(),
    volumes = [],
    boxes = [];
  const scale = BASE.scale,
    offset = { x: -23 * scale, z: BASE.z + 117 * scale };
  const convert = (v) => ({
    ...v,
    x: v.x * scale + offset.x,
    y: v.y * scale,
    z: v.z * scale + offset.z,
    w: v.w * scale,
    h: v.h * scale,
    d: v.d * scale,
    planes: v.planes?.map(([nx, ny, nz, a]) => [nx, ny, nz, a * scale + nx * offset.x + nz * offset.z]),
  });
  const result = createHeadquarters({
    scene,
    solidBody: true,
    solid(v) {
      volumes.push(v);
      index.add(convert(v));
    },
    box(x, y, z, w, h, d, color, solid = false) {
      boxes.push({ x, y, z, w, h, d });
      if (solid) index.add(convert({ x, y, z, w, h, d }));
      return new THREE.Object3D();
    },
    cylinder: () => new THREE.Object3D(),
  });
  assert.equal(result.solidBody, true);
  assert.equal(result.openRoof, false);
  assert.equal(result.occupiedWingDepth, 0);
  const body = volumes.find((v) => v.w === BASE.width && v.d === BASE.depth && v.h > BASE.height);
  assert.ok(body, 'full convex body exists');
  for (const [x, y, z] of [
    [0, 0, -150],
    [0, 100, -150],
    [43, 342, 198],
    [520, 200, -150],
    [0, 0, 249],
  ])
    assert.equal(index.canOccupy(x, z, y, 1.75, 0.3), false, `${x},${y},${z}`);
  for (const [x, z] of [
    [0, -150],
    [43, 198],
    [0, -440],
    [-520, -150],
  ])
    assert.ok(Math.abs(index.surfaceHeightAt(x, z, 350.1, 0.5) - 350) < 0.03, `roof at ${x},${z}`);
  assert.equal(index.canOccupy(0, 278, 0, 1.75, 0.3), true, 'street portal approach remains clear');
  assert.ok(
    boxes.some((b) => b.w > 60 && b.d > 40 && Math.abs(b.y - BASE.height) < 0.02),
    'single continuous roof patch',
  );
});

test('city landmark preserves the original open courtyard while its wings contain no accessible facilities', () => {
  installCanvasDocument();
  const index = createCollisionIndex(),
    scene = new THREE.Scene(),
    volumes = [],
    boxes = [];
  const scale = BASE.scale,
    offset = { x: -23 * scale, z: BASE.z + 117 * scale };
  const convert = (v) => ({
    ...v,
    x: v.x * scale + offset.x,
    y: v.y * scale,
    z: v.z * scale + offset.z,
    w: v.w * scale,
    h: v.h * scale,
    d: v.d * scale,
    planes: v.planes?.map(([nx, ny, nz, a]) => [nx, ny, nz, a * scale + nx * offset.x + nz * offset.z]),
  });
  const result = createHeadquarters({
    scene,
    landmarkOnly: true,
    solid(v) {
      volumes.push(v);
      index.add(convert(v));
    },
    box(x, y, z, w, h, d, color, solid = false) {
      boxes.push({ x, y, z, w, h, d });
      if (solid) index.add(convert({ x, y, z, w, h, d }));
      return new THREE.Object3D();
    },
    cylinder: () => new THREE.Object3D(),
  });
  assert.equal(result.openRoof, true);
  assert.equal(result.landmarkOnly, true);
  assert.equal(result.occupiedWingDepth, 0);
  for (const y of [0, 100, 340])
    assert.equal(index.canOccupy(0, -150, y, 1.75, 0.3), true, 'courtyard remains empty');
  assert.equal(
    index.segmentFraction({ x: 0, y: 400, z: -150 }, { x: 0, y: 1, z: -150 }, 0.1),
    1,
    'no roof over courtyard',
  );
  assert.ok(
    Math.abs(index.surfaceHeightAt(0, -150, 350.1, 0.5)) < 0.03,
    'courtyard ground remains at street grade',
  );
  for (const [x, z] of [
    [43, 198],
    [520, -150],
    [0, -440],
    [-520, -150],
  ]) {
    assert.equal(index.canOccupy(x, z, 100, 1.75, 0.3), false, 'wings do not expose empty rooms');
    assert.ok(
      Math.abs(index.surfaceHeightAt(x, z, 350.1, 0.5) - 350) < 0.03,
      'roof ring has no unused lift openings',
    );
  }
  assert.equal(index.canOccupy(0, 278, 0, 1.75, 0.3), true, 'portal approach clear');
  assert.ok(
    boxes.some((b) => Math.abs(b.w * scale - 928) < 0.1 && Math.abs(b.d * scale - 480) < 0.1),
    'original courtyard slab exists',
  );
});

test('doorway transfers in both directions, with safe cooldown and independent world tracking', () => {
  let enter = 0,
    exit = 0;
  const portals = createHQPortals({ onEnter: () => enter++, onExit: () => exit++ });
  ready(portals);
  portals.update(0.1, { x: 0, y: 0, z: HQ_PORTALS.city.z - 1 }, 'city');
  assert.equal(enter, 1);
  portals.update(0.01, { x: 0, y: 0, z: 0 }, 'hq');
  assert.equal(exit, 0, 'arrival cannot bounce back');
  portals.update(2, { x: 0, y: 0, z: 0 }, 'hq');
  portals.update(0.01, { x: 0, y: 0, z: HQ_PORTALS.hq.z + 1 }, 'hq');
  assert.equal(exit, 1);
  portals.update(2, { x: 0, y: 0, z: 282 }, 'city');
  assert.equal(enter, 1);
  assert.equal(portals.snapshot.transfers, 2);
});

test('F interaction respects proximity, disabled gameplay and reset debounce', () => {
  let enters = 0;
  const portals = createHQPortals({ onEnter: () => enters++ });
  ready(portals);
  assert.equal(portals.interact({ x: 0, y: 0, z: HQ_PORTALS.city.z + 4 }, 'city'), false);
  assert.equal(portals.interact({ x: 0, y: 0, z: HQ_PORTALS.city.z + 2 }, 'city'), true);
  assert.equal(enters, 1);
  portals.reset();
  assert.equal(portals.interact({ x: 0, y: 0, z: HQ_PORTALS.city.z }, 'city'), false);
  portals.update(2, { x: 0, y: 0, z: HQ_PORTALS.city.z }, 'city', false);
  assert.equal(
    portals.interact({ x: 0, y: 0, z: HQ_PORTALS.city.z }, 'city'),
    false,
    'training or paused state cannot transfer',
  );
  portals.update(0.01, { x: 0, y: 0, z: HQ_PORTALS.city.z + 2 }, 'city', true);
  assert.equal(portals.snapshot.nearby.action, 'enter');
  assert.equal(portals.interact({ x: 0, y: 0, z: HQ_PORTALS.city.z + 2 }, 'city'), true);
});

test('swept doorway crossing handles high speed, but rejects side approaches and upper floors', () => {
  for (const [from, to, expected] of [
    [{ x: 0, y: 0, z: 278 }, { x: 0, y: 0, z: 250.5 }, 1],
    [{ x: 20, y: 0, z: 278 }, { x: 20, y: 0, z: 250.5 }, 0],
    [{ x: 0, y: 30, z: 278 }, { x: 0, y: 30, z: 250.5 }, 0],
  ]) {
    let enter = 0;
    const portals = createHQPortals({ onEnter: () => enter++ });
    ready(portals, from);
    portals.update(0.02, to, 'city');
    assert.equal(enter, expected);
  }
  let enter = 0;
  const portals = createHQPortals({ onEnter: () => enter++ });
  portals.update(0.1, { x: 0, y: 0, z: 278 }, 'city');
  portals.update(0.1, { x: 0, y: 0, z: 255 }, 'city');
  assert.equal(enter, 0);
  portals.update(2, { x: 0, y: 0, z: 251 }, 'city');
  assert.equal(enter, 1, 'fast initial crossing waits on the pad until debounce expires');
  assert.equal(portalNear({ x: 0, y: 0, z: HQ_PORTALS.city.z }, 'invalid'), false);
});

test('bidirectional exterior 350 m rooftop <-> interior RF portals work via walk-through and F-key without cross-altitude false triggers', () => {
  let enterRoof = 0,
    exitRoof = 0,
    enterGround = 0;
  const portals = createHQPortals({
    onEnter: () => enterGround++,
    onEnterRoof: () => enterRoof++,
    onExitRoof: () => exitRoof++,
  });

  // Standing below the rooftop penthouse at street grade (y = 0) must never trigger cityRoof (y = 350).
  portals.update(2, { x: 0, y: 0, z: 144 }, 'city', true);
  portals.update(0.05, { x: 0, y: 0, z: 136 }, 'city', true);
  assert.equal(enterRoof, 0);
  assert.equal(enterGround, 0);
  assert.equal(portalNear({ x: 0, y: 0, z: HQ_PORTALS.cityRoof.z }, 'city'), false);

  // Walking north into the exterior rooftop penthouse doorway at y = 350 enters HQ RF.
  portals.update(2, { x: 0, y: 350, z: 145 }, 'city', true);
  assert.equal(portalNear({ x: 0, y: 350, z: HQ_PORTALS.cityRoof.z + 1.5 }, 'city'), true);
  portals.update(0.05, { x: 0, y: 350, z: HQ_PORTALS.cityRoof.z - 0.5 }, 'city', true);
  assert.equal(enterRoof, 1);

  // Inside RF, walking south across hqRoof (x=13.5, z=22.5) exits back onto the real exterior 350 m rooftop.
  portals.update(2, { x: 13.5, y: 0, z: 19.5 }, 'hqRoof', true);
  portals.update(0.05, { x: 13.5, y: 0, z: HQ_PORTALS.hqRoof.z + 0.6 }, 'hqRoof', true);
  assert.equal(exitRoof, 1);

  // F-key interaction also triggers both rooftop portals cleanly after cooldown.
  portals.update(2, { x: 0, y: 350, z: HQ_PORTALS.cityRoof.z + 1.5 }, 'city', true);
  assert.equal(portals.snapshot.nearby?.action, 'enterRoof');
  assert.equal(portals.interact({ x: 0, y: 350, z: HQ_PORTALS.cityRoof.z + 1.5 }, 'city'), true);
  assert.equal(enterRoof, 2);

  portals.update(2, { x: 13.5, y: 0, z: HQ_PORTALS.hqRoof.z - 1.2 }, 'hqRoof', true);
  assert.equal(portals.snapshot.nearby?.action, 'exitRoof');
  assert.equal(portals.interact({ x: 13.5, y: 0, z: HQ_PORTALS.hqRoof.z - 1.2 }, 'hqRoof'), true);
  assert.equal(exitRoof, 2);
});

test('real 350 m exterior rooftop details and elevator penthouse keep arrival, probes, and open courtyard unobstructed with zero warnings', async () => {
  installCanvasDocument();
  const { buildExteriorRooftopDetails } = await import('./hq-exterior-details.js');
  const { HQ_ROOF_RETURN } = await import('./hq-world.js');
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  const index = createCollisionIndex();
  const scene = new THREE.Scene();
  const scale = BASE.scale,
    offset = { x: -23 * scale, z: BASE.z + 117 * scale };
  const convert = (v) => ({
    ...v,
    x: v.x * scale + offset.x,
    y: v.y * scale,
    z: v.z * scale + offset.z,
    w: v.w * scale,
    h: v.h * scale,
    d: v.d * scale,
    planes: v.planes?.map(([nx, ny, nz, a]) => [nx, ny, nz, a * scale + nx * offset.x + nz * offset.z]),
  });
  let hq;
  try {
    hq = createHeadquarters({
      scene,
      landmarkOnly: true,
      solid(v) {
        index.add(convert(v));
      },
      box(x, y, z, w, h, d, color, solid = false) {
        if (solid) index.add(convert({ x, y, z, w, h, d }));
        return new THREE.Object3D();
      },
      cylinder: () => new THREE.Object3D(),
    });
    buildExteriorRooftopDetails({ scene, collision: index });
    createHQPortals({ cityScene: scene, cityCollision: index });
  } finally {
    console.warn = origWarn;
  }
  assert.equal(warnings.length, 0, `expected zero console warnings, got: ${warnings.join(' | ')}`);
  assert.equal(hq.emblems, 3, 'three official hexagonal BORDER emblems (South, East, West)');

  // Rooftop arrival & walkway to elevator penthouse doorway must remain completely clear at y = 350.
  assert.ok(Math.abs(index.surfaceHeightAt(HQ_ROOF_RETURN.x, HQ_ROOF_RETURN.z, 350.5, 0.5) - 350) < 0.05);
  for (const z of [147, 143, 139, 138]) {
    assert.equal(index.canOccupy(0, z, 350, 1.75, 0.35), true, `rooftop arrival path z=${z} must be clear`);
  }
  // All 4 standard rooftop wing probes stay flat at 350 m.
  for (const [x, z] of [
    [43, 198],
    [520, -150],
    [0, -440],
    [-520, -150],
  ]) {
    assert.ok(Math.abs(index.surfaceHeightAt(x, z, 350.1, 0.5) - 350) < 0.05, `probe (${x},${z}) must remain 350m`);
  }
  // Central open courtyard remains completely open all the way down to street level.
  assert.equal(index.canOccupy(0, -150, 0, 1.75, 0.35), true);
  assert.equal(index.canOccupy(0, -150, 340, 1.75, 0.35), true);
  assert.equal(index.segmentFraction({ x: 0, y: 400, z: -150 }, { x: 0, y: 1, z: -150 }, 0.1), 1);
});
