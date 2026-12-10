import * as THREE from 'three';
import { HQ_HUB_FACILITIES } from './hq-hub.js';

const RANGE_ROOM = HQ_HUB_FACILITIES.find((f) => f.id === 'shooting-range');
const RANGE_BOUNDS = RANGE_ROOM.bounds;
const TARGET_DISTANCES = [-46, -71, -96];
const TARGET_LANES = [-148, -142, -136, -130];

// Physical shooting hall targets inside RNG-01 of the seamless corridor hub.
export function createHQRange({ scene, collision, storage, notify = () => {} }) {
  const root = new THREE.Group();
  root.name = 'BORDER physical shooting hall targets';
  scene.add(root);
  const targets = [],
    visuals = [],
    colliders = [];
  const paper = new THREE.MeshStandardMaterial({
    color: '#dce5df',
    emissive: '#607c87',
    emissiveIntensity: 0.2,
    roughness: 0.8,
  });
  const energy = new THREE.MeshBasicMaterial({ color: '#40deed' }),
    dark = new THREE.MeshStandardMaterial({ color: '#334b5c', roughness: 0.8 });
  let active = false,
    time = 0,
    hits = 0,
    shots = 0,
    started = false,
    finished = false,
    best = 0;
  try {
    best = Number(storage?.getItem('mikado-hq-live-range-best')) || 0;
  } catch {}

  let serial = 1;
  for (const x of TARGET_DISTANCES) {
    for (const z of TARGET_LANES) {
      const position = { x, y: 2.2, z };
      const id = `LIVE-${String(serial).padStart(2, '0')}`;
      const t = { id, position, radius: 0.72, maxHealth: 32, health: 32, lane: serial };
      serial++;
      targets.push(t);
      const g = new THREE.Group();
      g.position.set(position.x, position.y, position.z);
      // Face +X toward the firing stalls at x ≈ -16.
      g.rotation.y = Math.PI / 2;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.6, 0.12), paper);
      g.add(board);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 24), energy);
      ring.position.z = 0.068;
      g.add(ring);
      const core = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), energy);
      core.position.z = 0.07;
      g.add(core);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.14), dark);
      pole.position.y = -1.5;
      g.add(pole);
      root.add(g);
      visuals.push(g);
      colliders.push(collision.add({ x, y: 1.4, z, w: 0.16, h: 1.6, d: 1.25 }));
    }
  }

  function contains(p) {
    if (!p) return false;
    return (
      p.y >= -0.5 &&
      p.y <= RANGE_BOUNDS.height + 0.2 &&
      p.x >= RANGE_BOUNDS.xMin - 1 &&
      p.x <= RANGE_BOUNDS.xMax + 1 &&
      p.z >= RANGE_BOUNDS.zMin - 1 &&
      p.z <= RANGE_BOUNDS.zMax + 1
    );
  }

  function reset() {
    time = hits = shots = 0;
    started = finished = false;
    targets.forEach((t, i) => {
      t.health = t.maxHealth;
      colliders[i].enabled = true;
    });
  }

  return {
    root,
    targets,
    contains,
    reset,
    recordShot() {
      if (active && !finished) {
        started = true;
        shots++;
      }
    },
    hit(id, damage) {
      if (!Number.isFinite(damage) || damage <= 0) return false;
      const i = targets.findIndex((t) => t.id === id),
        t = targets[i];
      if (!t || t.health <= 0) return false;
      started = true;
      t.health = Math.max(0, t.health - damage);
      hits++;
      if (t.health === 0) colliders[i].enabled = false;
      if (targets.every((target) => target.health <= 0)) {
        finished = true;
        const score = Math.max(0, Math.round(targets.length * 100 - time * 2));
        best = Math.max(best, score);
        try {
          storage?.setItem('mikado-hq-live-range-best', String(best));
        } catch {}
        notify(`實體靶場全部擊破 · ${time.toFixed(1)}秒 · ${score}分，可在靶位終端重置`);
      }
      return true;
    },
    update(dt, position, enabled = true) {
      active = enabled && contains(position);
      if (active && started && !finished) time += Math.max(0, dt);
      root.visible = enabled;
      for (let i = 0; i < visuals.length; i++) visuals[i].visible = targets[i].health > 0;
    },
    get active() {
      return active;
    },
    get snapshot() {
      return {
        floor: '中樞層',
        active,
        time,
        hits,
        shots,
        finished,
        total: targets.length,
        cleared: targets.filter((t) => t.health <= 0).length,
        best,
      };
    },
  };
}
