import * as THREE from 'three';

export const HQ_HUB_ENTRY = Object.freeze({ x: 0, y: 0, z: 0 });
export const HQ_HUB_LOBBY = Object.freeze({ xMin: -12, xMax: 12, zMin: -6, zMax: 12, height: 8 });
export const HQ_HUB_CORRIDOR = Object.freeze({ xMin: -7, xMax: 7, zMin: -160, zMax: -6, height: 6.5 });

// Eight non-overlapping facilities directly connected to the central corridor spine.
// Every room has at least 6 m separation from adjacent rooms along Z to guarantee zero overlap.
export const HQ_HUB_FACILITIES = Object.freeze([
  Object.freeze({
    id: 'rank-hall',
    code: 'RNK-01',
    kind: 'rank',
    name: '個人排名戰大廳',
    subtitle: '含 SIM-01 虛擬訓練終端',
    side: 'left',
    door: Object.freeze({ x: -7, z: -26, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: -47, xMax: -7, zMin: -42, zMax: -12, height: 12 }),
    color: '#c95c6b',
  }),
  Object.freeze({
    id: 'lounge',
    code: 'LNG-01',
    kind: 'lounge',
    name: '隊員公共交誼廳',
    subtitle: '座椅休息與醫務終端',
    side: 'right',
    door: Object.freeze({ x: 7, z: -26, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: 7, xMax: 39, zMin: -40, zMax: -12, height: 6.5 }),
    color: '#5ca3b8',
  }),
  Object.freeze({
    id: 'research',
    code: 'LAB-01',
    kind: 'lab',
    name: '觸發器技術開發中心',
    subtitle: '裝備櫃與自由配裝終端',
    side: 'left',
    door: Object.freeze({ x: -7, z: -62, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: -47, xMax: -7, zMin: -78, zMax: -48, height: 7.5 }),
    color: '#4fc9d6',
  }),
  Object.freeze({
    id: 'mess',
    code: 'MES-01',
    kind: 'mess',
    name: '隊員中央食堂',
    subtitle: '供餐台、販賣機與餐桌',
    side: 'right',
    door: Object.freeze({ x: 7, z: -62, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: 7, xMax: 43, zMin: -78, zMax: -48, height: 7 }),
    color: '#7ab892',
  }),
  Object.freeze({
    id: 'briefing',
    code: 'BRF-01',
    kind: 'briefing',
    name: '立體投影戰術會議廳',
    subtitle: '戰術全息投影與作戰任務',
    side: 'left',
    door: Object.freeze({ x: -7, z: -102, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: -45, xMax: -7, zMin: -118, zMax: -86, height: 8 }),
    color: '#5a8fd6',
  }),
  Object.freeze({
    id: 'command',
    code: 'CMD-01',
    kind: 'command',
    name: '中央指揮中心',
    subtitle: '階梯席位與大型戰術螢幕',
    side: 'right',
    door: Object.freeze({ x: 7, z: -102, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: 7, xMax: 55, zMin: -120, zMax: -86, height: 12 }),
    color: '#48d4dd',
  }),
  Object.freeze({
    id: 'shooting-range',
    code: 'RNG-01',
    kind: 'range',
    name: '實體射擊訓練場',
    subtitle: '12 組實體靶標與射擊隔間',
    side: 'left',
    door: Object.freeze({ x: -7, z: -138, w: 6, h: 4.2, axis: Object.freeze({ x: 0, z: 1 }) }),
    bounds: Object.freeze({ xMin: -115, xMax: -7, zMin: -154, zMax: -124, height: 10 }),
    color: '#e595a4',
  }),
  Object.freeze({
    id: 'hangar',
    code: 'HGR-01',
    kind: 'hangar',
    name: '遠征艇機庫',
    subtitle: '中央整備平台與軌道大廳',
    side: 'north',
    door: Object.freeze({ x: 0, z: -160, w: 10, h: 6.2, axis: Object.freeze({ x: 1, z: 0 }) }),
    bounds: Object.freeze({ xMin: -55, xMax: 55, zMin: -240, zMax: -160, height: 18 }),
    color: '#b7ac5d',
  }),
]);

export function hubFacilityDestination(facility) {
  if (!facility) return { x: 0, y: 0, z: 0, name: '入口大廳', code: 'HUB', floor: '中樞層' };
  const d = facility.door;
  const cx = (facility.bounds.xMin + facility.bounds.xMax) / 2;
  const cz = (facility.bounds.zMin + facility.bounds.zMax) / 2;
  const x = facility.side === 'left' ? d.x - 4 : facility.side === 'right' ? d.x + 4 : cx;
  const z = facility.side === 'north' ? d.z - 6 : d.z;
  return {
    id: facility.id,
    code: facility.code,
    name: facility.name,
    subtitle: facility.subtitle,
    floor: '中樞層',
    side: facility.side,
    x,
    y: 0,
    z,
    door: d,
    center: { x: cx, z: cz },
  };
}

export function hubFacilityAt(position) {
  if (!position) return null;
  for (const f of HQ_HUB_FACILITIES) {
    const b = f.bounds;
    if (position.x >= b.xMin && position.x <= b.xMax && position.z >= b.zMin && position.z <= b.zMax)
      return f;
  }
  return null;
}

export function isHubInterior(x, y, z) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return false;
  if (y < -2 || y > 22) return false;
  if (x >= HQ_HUB_LOBBY.xMin - 1 && x <= HQ_HUB_LOBBY.xMax + 1 && z >= HQ_HUB_LOBBY.zMin - 1 && z <= HQ_HUB_LOBBY.zMax + 1)
    return true;
  if (x >= HQ_HUB_CORRIDOR.xMin - 1 && x <= HQ_HUB_CORRIDOR.xMax + 1 && z >= HQ_HUB_CORRIDOR.zMin - 1 && z <= HQ_HUB_CORRIDOR.zMax + 1)
    return true;
  return !!hubFacilityAt({ x, y, z });
}

export function hubRouteStep(from, destination) {
  if (!from || !destination) return { point: { x: 0, y: 0, z: 0 }, label: '前往目標', vertical: false };
  const current = hubFacilityAt(from);
  const target = HQ_HUB_FACILITIES.find((f) => f.id === destination.id) ?? hubFacilityAt(destination);
  if (current && (!target || current.id !== target.id)) {
    const d = current.door;
    const corridorPoint = {
      x: current.side === 'left' ? -3 : current.side === 'right' ? 3 : 0,
      y: 0,
      z: current.side === 'north' ? d.z + 4 : d.z,
    };
    if (Math.hypot(from.x - corridorPoint.x, from.z - corridorPoint.z) > 2.4) {
      return { point: corridorPoint, label: `離開 ${current.name} 回到主走廊`, vertical: false };
    }
  }
  if (target && (!current || current.id !== target.id)) {
    const d = target.door;
    const approach = {
      x: target.side === 'left' ? -3.5 : target.side === 'right' ? 3.5 : 0,
      y: 0,
      z: target.side === 'north' ? d.z + 4 : d.z,
    };
    if (Math.hypot(from.x - approach.x, from.z - approach.z) > 3.2 && Math.abs(from.x) <= 13) {
      return { point: approach, label: `沿主走廊前往 ${target.code} ${target.name}`, vertical: false };
    }
  }
  return {
    point: { x: destination.x, y: destination.y ?? 0, z: destination.z },
    label: `進入 ${destination.name}`,
    vertical: false,
  };
}

function makeSignTexture(title, subtitle = '', accent = '#55e9ed', bg = '#0c2032') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 242, 1024, 14);
  ctx.fillStyle = '#e8fbff';
  ctx.font = '700 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, subtitle ? 104 : 128, 960);
  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '500 38px sans-serif';
    ctx.fillText(subtitle, 512, 184, 960);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRankBoardTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14171e';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#c83e4d';
  ctx.fillRect(0, 0, 1024, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BORDER  SOLO RANKING  /  個人排名戰看板', 512, 36);
  const cols = 4,
    rows = 5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 36 + c * 244,
        y = 94 + r * 78;
      ctx.fillStyle = r % 2 === 0 ? '#1f2530' : '#262d3a';
      ctx.fillRect(x, y, 224, 62);
      ctx.fillStyle = '#c83e4d';
      ctx.fillRect(x, y, 54, 62);
      ctx.fillStyle = '#fff';
      ctx.font = '700 28px monospace';
      ctx.fillText(String(r * cols + c + 1).padStart(2, '0'), x + 27, y + 32);
      ctx.fillStyle = '#8de8f2';
      ctx.font = '600 22px monospace';
      ctx.fillText(`RANK-${String(101 + r * cols + c)}`, x + 138, y + 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTacticalScreenTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#071b2a';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(72, 212, 221, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#48d4dd';
  ctx.lineWidth = 3;
  for (const r of [70, 140, 210]) {
    ctx.beginPath();
    ctx.arc(512, 266, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#9cf5fc';
  ctx.font = '700 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIKADO CITY DEFENSE MONITOR  ·  BORDER COMMAND', 512, 46);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHQHub({ scene, collision }) {
  const root = new THREE.Group();
  root.name = 'BORDER pocket-dimension corridor hub';
  scene.add(root);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map();
  const mat = (color, opts = {}) => {
    const key = `${color}|${opts.roughness ?? 0.85}|${opts.metalness ?? 0.1}|${opts.emissive ?? ''}|${opts.basic ?? false}`;
    if (!materials.has(key)) {
      const stdOpts = {
        color,
        roughness: opts.roughness ?? 0.85,
        metalness: opts.metalness ?? 0.12,
      };
      if (opts.emissive) {
        stdOpts.emissive = new THREE.Color(opts.emissive);
        stdOpts.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
      }
      materials.set(
        key,
        opts.basic ? new THREE.MeshBasicMaterial({ color, toneMapped: false }) : new THREE.MeshStandardMaterial(stdOpts),
      );
    }
    return materials.get(key);
  };

  const doors = [];
  const objects = [];
  const projections = [];

  function box(x, y, z, w, h, d, color, { solid = false, basic = false, roughness, metalness, emissive, parent = root } = {}) {
    if (w <= 0 || h <= 0 || d <= 0) return null;
    const mesh = new THREE.Mesh(cube, mat(color, { basic, roughness, metalness, emissive }));
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = !basic;
    parent.add(mesh);
    const collider = solid ? collision.add({ x, y, z, w, h, d }) : null;
    return { mesh, collider };
  }

  function addSign(x, y, z, w, h, rotY, title, subtitle = '', accent = '#55e9ed') {
    const tex = makeSignTexture(title, subtitle, accent);
    const material = tex
      ? new THREE.MeshBasicMaterial({ map: tex })
      : mat('#16384d', { basic: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    root.add(mesh);
    return mesh;
  }

  function addConsole(x, y, z, yaw, { name, kind, text, color = '#213a4e', accent = '#55e9ed', projection = null }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    root.add(g);
    const base = new THREE.Mesh(cube, mat(color, { roughness: 0.6, metalness: 0.35 }));
    base.position.set(0, 0.55, 0);
    base.scale.set(1.3, 1.1, 0.72);
    g.add(base);
    const screen = new THREE.Mesh(cube, mat(accent, { basic: true }));
    screen.position.set(0, 1.25, -0.06);
    screen.scale.set(1.16, 0.52, 0.08);
    g.add(screen);
    collision.add({ x, y, z, w: 1.35, h: 1.45, d: 0.8 });
    const record = { x, y: y + 1.1, z, name, type: 'terminal', kind, text, projection };
    objects.push(record);
    return record;
  }

  function addSeat(x, y, z, yaw, { name = '座椅', color = '#324d63', width = 1.6, depth = 0.75, exitOffset = { x: 0, z: 1.25 } } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    root.add(g);
    const seatMesh = new THREE.Mesh(cube, mat(color, { roughness: 0.8 }));
    seatMesh.position.set(0, 0.24, 0);
    seatMesh.scale.set(width, 0.48, depth);
    g.add(seatMesh);
    const back = new THREE.Mesh(cube, mat('#24384a', { roughness: 0.8 }));
    back.position.set(0, 0.68, -depth / 2 + 0.09);
    back.scale.set(width, 0.45, 0.16);
    g.add(back);
    const solid = collision.add({
      x,
      y,
      z,
      w: Math.abs(Math.sin(yaw)) > 0.5 ? depth : width,
      h: 0.9,
      d: Math.abs(Math.sin(yaw)) > 0.5 ? width : depth,
    });
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const ex = x + exitOffset.x * cos + exitOffset.z * sin;
    const ez = z - exitOffset.x * sin + exitOffset.z * cos;
    const record = {
      x,
      y: y + 0.55,
      z,
      name,
      type: 'seat',
      yaw,
      seat: { x, y, z },
      exits: [{ x: ex, y, z: ez }],
      solids: [solid],
    };
    objects.push(record);
    return record;
  }

  function addSlidingDoor({ x, z, w, h, axis, name }) {
    const isZAxis = Math.abs(axis.z) > 0.5;
    const leafW = w / 2 - 0.04;
    const thick = 0.22;
    const meshes = [];
    const solids = [];
    const doorMat = mat('#203d52', { roughness: 0.55, metalness: 0.4 });
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const offset = side * (w / 4);
      const lx = x + axis.x * offset;
      const lz = z + axis.z * offset;
      const sx = isZAxis ? thick : leafW;
      const sz = isZAxis ? leafW : thick;
      const mesh = new THREE.Mesh(cube, doorMat);
      mesh.position.set(lx, h / 2, lz);
      mesh.scale.set(sx, h - 0.06, sz);
      root.add(mesh);
      // Cyan edge trim on door leaf
      const strip = new THREE.Mesh(cube, mat('#55e9ed', { basic: true }));
      strip.position.set(0, 0, 0);
      strip.scale.set(isZAxis ? 1.1 : 0.06, 0.85, isZAxis ? 0.06 : 1.1);
      mesh.add(strip);
      meshes.push(mesh);
      solids.push(collision.add({ x: lx, y: 0, z: lz, w: sx, h, d: sz }));
    }
    const doorRecord = {
      x,
      y: 0,
      z,
      w,
      h,
      leafAxis: axis,
      automatic: true,
      access: true,
      progress: 0,
      hold: 0,
      manual: 0,
      meshes,
      solids,
    };
    doors.push(doorRecord);
    objects.push({ x, y: 1.5, z, name: `${name} 滑動門`, type: 'door', door: doorRecord });
    return doorRecord;
  }

  // Helper: build a wall along Z (at fixed X) split cleanly around a list of doorway openings [{z, w, h}].
  function buildSegmentedZWall(wallX, zMin, zMax, wallHeight, thick, color, openings = []) {
    const sorted = [...openings].sort((a, b) => a.z - b.z);
    let cursor = zMin;
    for (const op of sorted) {
      const start = op.z - op.w / 2;
      const end = op.z + op.w / 2;
      if (start > cursor + 0.05) {
        box(wallX, 0, (cursor + start) / 2, thick, wallHeight, start - cursor, color, { solid: true });
      }
      if (wallHeight > op.h + 0.05) {
        box(wallX, op.h, op.z, thick, wallHeight - op.h, op.w, color, { solid: true });
      }
      cursor = Math.max(cursor, end);
    }
    if (zMax > cursor + 0.05) {
      box(wallX, 0, (cursor + zMax) / 2, thick, wallHeight, zMax - cursor, color, { solid: true });
    }
  }

  // Helper: build a wall along X (at fixed Z) split cleanly around openings [{x, w, h}].
  function buildSegmentedXWall(wallZ, xMin, xMax, wallHeight, thick, color, openings = []) {
    const sorted = [...openings].sort((a, b) => a.x - b.x);
    let cursor = xMin;
    for (const op of sorted) {
      const start = op.x - op.w / 2;
      const end = op.x + op.w / 2;
      if (start > cursor + 0.05) {
        box((cursor + start) / 2, 0, wallZ, start - cursor, wallHeight, thick, color, { solid: true });
      }
      if (wallHeight > op.h + 0.05) {
        box(op.x, op.h, wallZ, op.w, wallHeight - op.h, thick, color, { solid: true });
      }
      cursor = Math.max(cursor, end);
    }
    if (xMax > cursor + 0.05) {
      box((cursor + xMax) / 2, 0, wallZ, xMax - cursor, wallHeight, thick, color, { solid: true });
    }
  }

  const T = 0.6; // Wall thickness

  // ---------------------------------------------------------------------------
  // 1. ENTRY LOBBY (x: -12..12, z: -6..12, h: 8)
  // ---------------------------------------------------------------------------
  box(0, -0.3, 3, 24, 0.3, 18, '#283c4c', { solid: true, roughness: 0.78 }); // Floor
  box(0, HQ_HUB_LOBBY.height, 3, 24, 0.4, 18, '#172938', { solid: true }); // Ceiling
  // South wall behind return portal (solid at z = 12.3)
  box(0, 0, 12.3, 24.6, HQ_HUB_LOBBY.height, T, '#1e3547', { solid: true });
  // East & West lobby walls
  box(-12.3, 0, 3, T, HQ_HUB_LOBBY.height, 18.6, '#233c50', { solid: true });
  box(12.3, 0, 3, T, HQ_HUB_LOBBY.height, 18.6, '#233c50', { solid: true });
  // North lobby wall connecting cleanly to main corridor opening (x: -7..7, h: 6.5)
  buildSegmentedXWall(-6, -12, 12, HQ_HUB_LOBBY.height, T, '#1f3649', [{ x: 0, w: 14, h: HQ_HUB_CORRIDOR.height }]);
  // Lobby visual accents & reception directory console
  box(0, 0.015, 2, 1.8, 0.02, 16, '#39bfd0', { basic: true });
  box(0, HQ_HUB_LOBBY.height - 0.08, 3, 10, 0.08, 1.2, '#b6f3fa', { basic: true });
  addSign(0, 7.1, -5.65, 11, 1.6, 0, 'BORDER 內部設施中樞', '沿中央走廊直達各處室  ·  無須轉乘電梯', '#55e9ed');
  addConsole(-6.5, 0, 4, Math.PI * 0.25, {
    name: '中樞總覽導覽終端',
    kind: 'directory',
  });
  addConsole(6.5, 0, 4, -Math.PI * 0.25, {
    name: '基地操作指南終端',
    kind: 'guide',
  });

  // ---------------------------------------------------------------------------
  // 2. MAIN CORRIDOR SPINE (x: -7..7, z: -160..-6, h: 6.5)
  // ---------------------------------------------------------------------------
  const corrLen = HQ_HUB_CORRIDOR.zMax - HQ_HUB_CORRIDOR.zMin;
  const corrMidZ = (HQ_HUB_CORRIDOR.zMin + HQ_HUB_CORRIDOR.zMax) / 2;
  box(0, -0.3, corrMidZ, 14, 0.3, corrLen, '#253847', { solid: true, roughness: 0.78 }); // Floor
  box(0, HQ_HUB_CORRIDOR.height, corrMidZ, 14, 0.4, corrLen, '#162836', { solid: true }); // Ceiling
  // Center glowing cyan floor strip & ceiling light bars every 14 m
  box(0, 0.015, corrMidZ, 0.35, 0.02, corrLen - 2, '#4ee3ef', { basic: true });
  for (let z = -14; z >= -154; z -= 14) {
    box(0, HQ_HUB_CORRIDOR.height - 0.06, z, 6.2, 0.06, 0.45, '#b8f3fa', { basic: true });
    // Wall accent ribs outside doorways
    box(-6.88, 0.25, z, 0.14, 0.12, 2.2, '#4ee3ef', { basic: true });
    box(6.88, 0.25, z, 0.14, 0.12, 2.2, '#4ee3ef', { basic: true });
  }
  const leftOpenings = HQ_HUB_FACILITIES.filter((f) => f.side === 'left').map((f) => f.door);
  const rightOpenings = HQ_HUB_FACILITIES.filter((f) => f.side === 'right').map((f) => f.door);
  const northOpenings = HQ_HUB_FACILITIES.filter((f) => f.side === 'north').map((f) => f.door);
  buildSegmentedZWall(-7, HQ_HUB_CORRIDOR.zMin, HQ_HUB_CORRIDOR.zMax, HQ_HUB_CORRIDOR.height, T, '#203749', leftOpenings);
  buildSegmentedZWall(7, HQ_HUB_CORRIDOR.zMin, HQ_HUB_CORRIDOR.zMax, HQ_HUB_CORRIDOR.height, T, '#203749', rightOpenings);
  buildSegmentedXWall(HQ_HUB_CORRIDOR.zMin, -7, 7, HQ_HUB_CORRIDOR.height, T, '#1c3244', northOpenings);

  // ---------------------------------------------------------------------------
  // 3. EIGHT DEDICATED FACILITY ROOMS (Seamless direct connection via doors)
  // ---------------------------------------------------------------------------
  for (const f of HQ_HUB_FACILITIES) {
    const b = f.bounds;
    const rw = b.xMax - b.xMin;
    const rd = b.zMax - b.zMin;
    const cx = (b.xMin + b.xMax) / 2;
    const cz = (b.zMin + b.zMax) / 2;
    const isHangar = f.kind === 'hangar';
    const isCommand = f.kind === 'command';
    const floorColor = isHangar ? '#3a3f38' : isCommand ? '#162432' : f.kind === 'range' ? '#2c3540' : '#2c4152';
    const wallColor = isHangar ? '#454b41' : isCommand ? '#152534' : f.kind === 'rank' ? '#242a38' : '#243c4e';
    const ceilColor = isHangar ? '#2d332c' : '#152635';

    // Room floor & ceiling (inset slightly from corridor wall centerline so zero overlap)
    box(cx, -0.3, cz, rw, 0.3, rd, floorColor, { solid: true, roughness: 0.82 });
    box(cx, b.height, cz, rw, 0.4, rd, ceilColor, { solid: true });

    // Room perimeter walls (skipping the corridor-shared wall segment which already exists!)
    if (f.side === 'left') {
      // Far west wall, north wall, south wall
      box(b.xMin - T / 2, 0, cz, T, b.height, rd + T, wallColor, { solid: true });
      box(cx, 0, b.zMin - T / 2, rw, b.height, T, wallColor, { solid: true });
      box(cx, 0, b.zMax + T / 2, rw, b.height, T, wallColor, { solid: true });
      // Upper bulkhead above corridor height on east side (between corridor ceiling and room ceiling)
      if (b.height > HQ_HUB_CORRIDOR.height + 0.1) {
        box(b.xMax, HQ_HUB_CORRIDOR.height, cz, T, b.height - HQ_HUB_CORRIDOR.height, rd, wallColor, { solid: true });
      }
      // Corridor-side signboard above door
      addSign(-6.64, 5.2, f.door.z, 6.4, 1.35, Math.PI / 2, `${f.code}  ${f.name}`, f.subtitle, f.color);
    } else if (f.side === 'right') {
      // Far east wall, north wall, south wall
      box(b.xMax + T / 2, 0, cz, T, b.height, rd + T, wallColor, { solid: true });
      box(cx, 0, b.zMin - T / 2, rw, b.height, T, wallColor, { solid: true });
      box(cx, 0, b.zMax + T / 2, rw, b.height, T, wallColor, { solid: true });
      if (b.height > HQ_HUB_CORRIDOR.height + 0.1) {
        box(b.xMin, HQ_HUB_CORRIDOR.height, cz, T, b.height - HQ_HUB_CORRIDOR.height, rd, wallColor, { solid: true });
      }
      addSign(6.64, 5.2, f.door.z, 6.4, 1.35, -Math.PI / 2, `${f.code}  ${f.name}`, f.subtitle, f.color);
    } else if (f.side === 'north') {
      // Hangar: west wall, east wall, far north wall, and south wings left/right of corridor
      box(b.xMin - T / 2, 0, cz, T, b.height, rd + T, wallColor, { solid: true });
      box(b.xMax + T / 2, 0, cz, T, b.height, rd + T, wallColor, { solid: true });
      box(cx, 0, b.zMin - T / 2, rw + T, b.height, T, wallColor, { solid: true });
      // South hangar walls flanking the corridor opening (x: -55..-7 and x: 7..55)
      box((-55 - 7) / 2, 0, b.zMax, 48, b.height, T, wallColor, { solid: true });
      box((7 + 55) / 2, 0, b.zMax, 48, b.height, T, wallColor, { solid: true });
      // Upper south wall above corridor roof
      box(0, HQ_HUB_CORRIDOR.height, b.zMax, 14, b.height - HQ_HUB_CORRIDOR.height, T, wallColor, { solid: true });
      // Corridor-side signboard above hangar gate (facing south down corridor)
      addSign(0, 5.55, -159.6, 8.8, 1.35, 0, `${f.code}  ${f.name}`, f.subtitle, f.color);
    }

    // Room ceiling light strips
    const lightCount = isHangar ? 4 : 2;
    for (let i = 0; i < lightCount; i++) {
      const lx = b.xMin + ((i + 0.5) / lightCount) * rw;
      box(lx, b.height - 0.1, cz, Math.min(rw / lightCount - 4, 10), 0.1, Math.min(rd - 6, 14), isHangar ? '#eef2d0' : '#c4f1fa', { basic: true });
    }

    // Sliding door connecting corridor <-> room
    addSlidingDoor({ ...f.door, name: `${f.code} ${f.name}` });

    // --- Facility-specific interior furnishings & interactables ---
    if (f.id === 'rank-hall') {
      // Large iconic red-black ranking status board on far west wall
      const tex = makeRankBoardTexture();
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(20, 8.4),
        tex ? new THREE.MeshBasicMaterial({ map: tex }) : mat('#c83e4d', { basic: true }),
      );
      board.position.set(b.xMin + 0.45, 5.8, cz);
      board.rotation.y = Math.PI / 2;
      root.add(board);
      // Red/cyan floor guide lanes
      box(cx, 0.015, cz, rw - 6, 0.02, 0.4, '#c83e4d', { basic: true });
      // Two SIM-01 Virtual Training Terminals
      addConsole(-38, 0, -21, Math.PI / 2, {
        name: 'SIM-01 模擬訓練終端 A',
        kind: 'training',
      });
      addConsole(-38, 0, -33, Math.PI / 2, {
        name: 'SIM-01 模擬訓練終端 B',
        kind: 'training',
      });
      // Spectator benches
      addSeat(-22, 0, -16, 0, { name: '排名大廳長椅', width: 3.4, exitOffset: { x: 0, z: -1.4 } });
      addSeat(-22, 0, -38, Math.PI, { name: '排名大廳長椅', width: 3.4, exitOffset: { x: 0, z: -1.4 } });
    } else if (f.id === 'lounge') {
      // Sofa clusters & coffee tables
      for (const z of [-19, -33]) {
        box(23, 0, z, 3.2, 0.55, 1.5, '#3b566a', { solid: true });
        addSeat(23, 0, z - 2.3, 0, { name: '交誼廳沙發', color: '#39627a', width: 3.2, exitOffset: { x: 0, z: 1.3 } });
        addSeat(23, 0, z + 2.3, Math.PI, { name: '交誼廳沙發', color: '#39627a', width: 3.2, exitOffset: { x: 0, z: 1.3 } });
      }
      addConsole(35, 0, -21, -Math.PI / 2, { name: '醫務與戰鬥體狀態終端', kind: 'medical' });
      addConsole(35, 0, -31, -Math.PI / 2, { name: '設施導覽終端', kind: 'directory' });
    } else if (f.id === 'research') {
      // Tech workbenches & glowing cyan Trion test pillars
      for (const z of [-54, -72]) {
        box(-26, 0, z, 12, 0.95, 1.8, '#2b475c', { solid: true });
        box(-26, 0.96, z, 11.4, 0.06, 0.25, '#55e9ed', { basic: true });
      }
      for (const [px, pz] of [[-40, -54], [-40, -72]]) {
        box(px, 0, pz, 1.8, 6.2, 1.8, '#1a384c', { solid: true });
        box(px, 0.8, pz, 1.9, 4.6, 0.3, '#55e9ed', { basic: true });
      }
      // Toggleable research hologram
      const holo = new THREE.Group();
      holo.position.set(-28, 1.8, -63);
      const holoMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.4, 1),
        new THREE.MeshBasicMaterial({ color: '#55e9ed', wireframe: true }),
      );
      holo.add(holoMesh);
      root.add(holo);
      projections.push({ id: 'research-holo', group: holo });
      addConsole(-18, 0, -63, Math.PI / 2, { name: '裝備櫃／自由配裝終端', kind: 'armory' });
      addConsole(-34, 0, -63, Math.PI / 2, {
        name: '觸發器立體投影控制',
        kind: 'hologram',
        projection: holo,
      });
    } else if (f.id === 'mess') {
      // Serving counter along east wall
      box(39, 0, -63, 2.2, 1.05, 18, '#3d5866', { solid: true });
      addConsole(36.8, 0, -58, -Math.PI / 2, { name: '食堂供餐台', kind: 'food' });
      addConsole(36.8, 0, -68, -Math.PI / 2, { name: '自動販賣機', kind: 'drink' });
      // Dining tables & benches
      for (const tx of [16, 26]) {
        for (const tz of [-56, -70]) {
          box(tx, 0, tz, 4.4, 0.78, 1.6, '#506b7a', { solid: true });
          addSeat(tx, 0, tz - 1.5, 0, { name: '食堂長椅', color: '#395564', width: 3.8, exitOffset: { x: 0, z: -1.2 } });
          addSeat(tx, 0, tz + 1.5, Math.PI, { name: '食堂長椅', color: '#395564', width: 3.8, exitOffset: { x: 0, z: -1.2 } });
        }
      }
    } else if (f.id === 'briefing') {
      // Central tactical conference table + toggleable cyan hologram
      box(-27, 0, -102, 10, 0.85, 5.2, '#243c4e', { solid: true });
      const holo = new THREE.Group();
      holo.position.set(-27, 1.65, -102);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.0, 0.06, 12, 36),
        new THREE.MeshBasicMaterial({ color: '#55e9ed' }),
      );
      ring.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.2, 1.6),
        new THREE.MeshBasicMaterial({ color: '#55e9ed', wireframe: true }),
      );
      holo.add(ring, core);
      root.add(holo);
      projections.push({ id: 'briefing-holo', group: holo });
      addConsole(-18, 0, -96, Math.PI / 2, { name: '單人作戰任務終端', kind: 'mission' });
      addConsole(-18, 0, -108, Math.PI / 2, {
        name: '戰術投影開關',
        kind: 'hologram',
        projection: holo,
      });
      for (const sx of [-24, -30]) {
        addSeat(sx, 0, -97.6, Math.PI, { name: '會議席', width: 1.8, exitOffset: { x: 0, z: -1.2 } });
        addSeat(sx, 0, -106.4, 0, { name: '會議席', width: 1.8, exitOffset: { x: 0, z: -1.2 } });
      }
    } else if (f.id === 'command') {
      // Giant cyan tactical main screen on far east wall
      const tex = makeTacticalScreenTexture();
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 9.2),
        tex ? new THREE.MeshBasicMaterial({ map: tex }) : mat('#48d4dd', { basic: true }),
      );
      screen.position.set(b.xMax - 0.45, 6.2, cz);
      screen.rotation.y = -Math.PI / 2;
      root.add(screen);
      // 3 theater-style operator console rows (gentle walkable step-downs or flat aisles with tiered desks)
      for (const [idx, dx] of [20, 30, 40].entries()) {
        const zSpan = 20 - idx * 2;
        box(dx, 0, cz - zSpan / 2 - 1.5, 1.8, 1.0, 4.5, '#1e3547', { solid: true });
        box(dx, 0, cz + zSpan / 2 + 1.5, 1.8, 1.0, 4.5, '#1e3547', { solid: true });
        box(dx, 1.02, cz - zSpan / 2 - 1.5, 0.25, 0.35, 4.0, '#48d4dd', { basic: true });
        box(dx, 1.02, cz + zSpan / 2 + 1.5, 0.25, 0.35, 4.0, '#48d4dd', { basic: true });
      }
      addConsole(26, 0, -102, -Math.PI / 2, { name: '中央指揮作戰終端', kind: 'mission' });
      addConsole(44, 0, -102, -Math.PI / 2, { name: '三門市防禦監控終端', kind: 'radar' });
    } else if (f.id === 'shooting-range') {
      // Firing line barrier (low waist counter at x = -18, leaving clear central doorway entry)
      for (const lz of [-148, -142, -136, -130]) {
        box(-18, 0, lz, 0.9, 1.0, 4.2, '#3a4c5e', { solid: true });
        // Lane divider pillars between stalls
        box(-18, 0, lz - 3, 2.2, 2.8, 0.18, '#283948', { solid: true });
      }
      // Range distance floor lines (30m, 55m, 80m from firing line)
      for (const rx of [-46, -71, -96]) {
        box(rx, 0.015, cz, 0.25, 0.02, rd - 2, '#e595a4', { basic: true });
      }
      // Side-mounted range control terminal (clear of muzzle line)
      addConsole(-13, 0, -126.5, 0, { name: '靶位控制與計分終端', kind: 'range' });
    } else if (f.id === 'hangar') {
      // Signature olive-grey & pale-yellow away-ship hangar
      // Yellow guide tracks across hangar floor
      for (const gx of [-22, 22]) {
        box(gx, 0.02, cz, 0.6, 0.02, rd - 10, '#d8cc74', { basic: true });
      }
      box(0, 0.02, cz, 44, 0.02, 0.6, '#d8cc74', { basic: true });
      // Central raised maintenance docking platform (reachable via gentle south ramp/steps)
      box(0, 0, -206, 36, 1.2, 46, '#333931', { solid: true });
      box(0, 1.21, -206, 34, 0.04, 44, '#4e564a');
      // Yellow hazard perimeter strips on platform
      box(0, 1.23, -183.4, 35, 0.04, 0.6, '#e2d268', { basic: true });
      box(0, 1.23, -228.6, 35, 0.04, 0.6, '#e2d268', { basic: true });
      // Walkable wide stairs up to platform (4 steps of 0.3 m each, within CHARACTER.stepHeight = 0.38 m!)
      for (let s = 0; s < 4; s++) {
        box(0, 0, -182.2 + s * 0.7, 10, 1.2 - (s + 1) * 0.24, 0.72, '#4a5246', { solid: true });
      }
      // Stylized away-ship hull silhouette resting on central cradle
      box(0, 1.2, -208, 12, 4.2, 28, '#5a6357', { solid: true, roughness: 0.65, metalness: 0.35 });
      box(0, 5.4, -206, 8, 2.2, 16, '#475045', { solid: true });
      box(0, 3.4, -193.9, 6, 1.2, 0.3, '#55e9ed', { basic: true });
      // Flanking support pylons
      for (const px of [-38, 38]) {
        for (const pz of [-178, -206, -228]) {
          box(px, 0, pz, 2.4, 17.5, 2.4, '#2f352e', { solid: true });
          box(px, 12, pz, 2.6, 0.5, 2.6, '#d8cc74', { basic: true });
        }
      }
      addConsole(-12, 0, -172, 0, {
        name: '遠征艇機庫整備資訊終端',
        kind: 'info',
        text: 'HGR-01 遠征艇機庫 · 目前為可探索整備場景，中央平台停放遠征艇本體模型。',
      });
    }
  }

  return {
    root,
    objects,
    doors,
    lifts: [],
    liftDoors: [],
    projections,
    facilities: HQ_HUB_FACILITIES,
    updateVisibility() {},
    get diagnostics() {
      return {
        mode: 'corridor-hub',
        facilities: HQ_HUB_FACILITIES.length,
        doors: doors.length,
        objects: objects.length,
      };
    },
  };
}
