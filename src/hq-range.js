import * as THREE from 'three';
import { RANGE_BOUNDS, RANGE_TARGET_MOUNTS } from './hq-floor-range.js';

function makeSilhouetteTargetTexture(numberLabel) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // Crisp off-white target board matching 2026 REBOOT exhibition sniper range
  ctx.fillStyle = '#f2f4ef';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#c83e48';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 368);
  // Stylized red human silhouette
  ctx.fillStyle = '#d13640';
  // Head
  ctx.beginPath();
  ctx.arc(128, 72, 28, 0, Math.PI * 2);
  ctx.fill();
  // Shoulders & torso
  ctx.beginPath();
  ctx.moveTo(64, 134);
  ctx.quadraticCurveTo(66, 108, 128, 108);
  ctx.quadraticCurveTo(190, 108, 192, 134);
  ctx.lineTo(182, 278);
  ctx.lineTo(74, 278);
  ctx.closePath();
  ctx.fill();
  // Lower legs silhouette
  ctx.fillRect(78, 278, 42, 74);
  ctx.fillRect(136, 278, 42, 74);
  // Concentric white & cyan bullseye rings on chest
  for (const [r, color, lw] of [
    [42, '#ffffff', 4],
    [28, '#ffffff', 4],
    [14, '#55e9ed', 5],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(128, 178, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#55e9ed';
  ctx.beginPath();
  ctx.arc(128, 178, 6, 0, Math.PI * 2);
  ctx.fill();
  // Target number header
  ctx.fillStyle = '#232b54';
  ctx.font = '700 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(numberLabel, 128, 36);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Physical shooting hall targets mounted on the white faceted hills inside 7F Sniper Range.
export function createHQRange({ scene, collision, storage, notify = () => {} }) {
  const root = new THREE.Group();
  root.name = 'BORDER 7F physical sniper range targets';
  scene.add(root);
  const targets = [],
    visuals = [],
    colliders = [];
  const backMat = new THREE.MeshStandardMaterial({ color: '#394657', roughness: 0.78 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b3545', roughness: 0.75, metalness: 0.35 });
  const energyMat = new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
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

  RANGE_TARGET_MOUNTS.forEach((mount, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const id = `LIVE-${num}`;
    const position = { x: mount.x, y: mount.y, z: mount.z };
    const t = { id, position, radius: 0.82, maxHealth: 32, health: 32, lane: mount.lane, distance: mount.distance };
    targets.push(t);

    const g = new THREE.Group();
    g.position.set(position.x, position.y, position.z);
    // Targets stand facing +Z toward the 12 firing booths along z = -9.
    const tex = makeSilhouetteTargetTexture(num);
    const faceMat = tex
      ? new THREE.MeshBasicMaterial({ map: tex })
      : new THREE.MeshStandardMaterial({ color: '#d13640', roughness: 0.7 });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.95, 0.12),
      [backMat, backMat, backMat, backMat, faceMat, backMat],
    );
    g.add(board);
    // Glowing cyan center target beacon ring on +Z front face
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.27, 24), energyMat);
    ring.position.set(0, 0.08, 0.068);
    g.add(ring);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), poleMat);
    pole.position.y = -1.95;
    g.add(pole);
    root.add(g);
    visuals.push(g);
    colliders.push(collision.add({ x: position.x, y: position.y - 0.98, z: position.z, w: 1.35, h: 1.95, d: 0.16 }));
  });

  function contains(p) {
    if (!p) return false;
    return (
      p.y >= -1.0 &&
      p.y <= RANGE_BOUNDS.height + 0.5 &&
      p.x >= RANGE_BOUNDS.xMin - 2 &&
      p.x <= RANGE_BOUNDS.xMax + 2 &&
      p.z >= RANGE_BOUNDS.zMin - 2 &&
      p.z <= RANGE_BOUNDS.zMax + 6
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
        notify(`7F 實體靶場全部擊破 · ${time.toFixed(1)}秒 · ${score}分，可在靶位終端重置`);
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
        floor: '7F',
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
