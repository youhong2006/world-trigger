import * as THREE from 'three';
import { createCollisionIndex } from './city-layout.js';

export const HQ_ELEVATOR_FLOORS = Object.freeze([
  Object.freeze({
    id: '1F',
    code: 'HUB-1F',
    name: '總部入口大廳',
    subtitle: '返回三門市出口 · 導覽與醫務',
    accent: '#55e9ed',
    bg: '#112233',
    fog: ['#152a3d', 95, 250],
  }),
  Object.freeze({
    id: '2F',
    code: 'RNK-2F',
    name: 'C 級個人排名戰大廳',
    subtitle: '三層挑空看板 · 轉播區 · SIM-01 虛擬訓練',
    accent: '#d94d5c',
    bg: '#1c2836',
    fog: ['#213040', 110, 260],
  }),
  Object.freeze({
    id: '3F',
    code: 'SPC-3F',
    name: '觀戰廳＆實況解說室＋訓練室',
    subtitle: 'B 級排名戰劇院觀戰席 · 實況解說包廂 · 標準／戰鬥訓練室',
    accent: '#59a6ff',
    bg: '#0b1422',
    fog: ['#0f1b2d', 95, 250],
  }),
  Object.freeze({
    id: '5F',
    code: 'OPS-5F',
    name: '交誼食堂＆部隊作戰室',
    subtitle: '隊員食堂 · 部隊作戰室 · 緊急脫離墊＆配裝',
    accent: '#6bc4a2',
    bg: '#162632',
    fog: ['#1c303e', 85, 210],
  }),
  Object.freeze({
    id: '6F',
    code: 'MED-6F',
    name: '醫務病房＆A 級豪華作戰室',
    subtitle: '本部住院病房 · A 級部隊作戰室（和室／茶水間）· 蘋果綠交誼區',
    accent: '#7cd96e',
    bg: '#1c2b26',
    fog: ['#233630', 95, 240],
  }),
  Object.freeze({
    id: '7F',
    code: 'RNG-7F',
    name: '大型實體射擊訓練場',
    subtitle: '白色幾何丘陵靶場 · 12 座下沉射擊位',
    accent: '#6b7bc7',
    bg: '#cedad0',
    fog: ['#d1ddd3', 150, 340],
  }),
  Object.freeze({
    id: '8F',
    code: 'AUD-8F',
    name: '入隊典禮大講堂＆記者會見場',
    subtitle: '蜂蜜木質大講堂＆五角隊旗舞台 · 廣報部木百葉記者會見場',
    accent: '#e0a958',
    bg: '#23201b',
    fog: ['#2c2822', 105, 260],
  }),
  Object.freeze({
    id: '12F',
    code: 'RND-12F',
    name: '觸發器開發室＆近界民訊問室',
    subtitle: '觸發器研發檢驗台＆黃綠隔間 · 近界民高背訊問室＆單面鏡觀察室',
    accent: '#b9e84a',
    bg: '#152028',
    fog: ['#1a2730', 90, 230],
  }),
  Object.freeze({
    id: '15F',
    code: 'SEL-15F',
    name: '遠征選拔閉鎖試驗艙＆監控廳',
    subtitle: '閉鎖環境試驗艙（五人工作廳／膠囊床／廚房／水回）· A 級 11 畫面監控大廳',
    accent: '#6be3c5',
    bg: '#141e26',
    fog: ['#192630', 90, 240],
  }),
  Object.freeze({
    id: '20F',
    code: 'BRF-20F',
    name: '幹部會議室＆立體投影廳',
    subtitle: '城戶幹部會議室 · 近界行星軌道投影',
    accent: '#4dc9e6',
    bg: '#0c1a27',
    fog: ['#102232', 95, 240],
  }),
  Object.freeze({
    id: '57F',
    code: 'CMD-57F',
    name: '司令本部（中央指揮室）',
    subtitle: '劇院階梯指揮台 · 巨型戰術主螢幕 · 作戰任務',
    accent: '#4ae6ee',
    bg: '#051018',
    fog: ['#071620', 80, 210],
  }),
  Object.freeze({
    id: 'RF',
    code: 'ROOF-RF',
    name: '總部頂樓迎擊觀景平台',
    subtitle: '裝甲混凝土天台 · 銀灰護欄＆狙擊掩體 · 三門市高空全景',
    accent: '#7cd6ff',
    bg: '#7fbce6',
    fog: ['#a8d6f0', 140, 420],
  }),
  Object.freeze({
    id: 'B2',
    code: 'HGR-B2',
    name: '地下遠征艇格納庫',
    subtitle: '發光迴路地板 · 八角整備台＆大型遠征艇',
    accent: '#e6d672',
    bg: '#191b16',
    fog: ['#1f221b', 120, 300],
  }),
  Object.freeze({
    id: 'B3',
    code: 'MTR-B3',
    name: '母觸發器安置室＆三離子制御室',
    subtitle: '最高機密地下最深層 · 母觸發器核心柱 · 門誘導雷達與黃綠發光柱',
    accent: '#c4f24b',
    bg: '#08111c',
    fog: ['#0c1726', 85, 230],
  }),
]);

export function floorMeta(id) {
  return HQ_ELEVATOR_FLOORS.find((f) => f.id === id) ?? HQ_ELEVATOR_FLOORS[0];
}

export function makeCanvasTexture(width, height, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  return tex;
}

export function makeBorderEmblemTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const cx = w / 2,
      cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#182b3a';
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9fd3e6';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 224, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#53b8cf';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.stroke();
    // Inner diamond shield
    ctx.fillStyle = '#223d52';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 178);
    ctx.lineTo(cx + 150, cy);
    ctx.lineTo(cx, cy + 178);
    ctx.lineTo(cx - 150, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8adff0';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Center band
    ctx.fillStyle = '#0d1d29';
    ctx.fillRect(cx - 196, cy - 42, 392, 84);
    ctx.strokeStyle = '#6fe6f2';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 196, cy - 42, 392, 84);
    ctx.fillStyle = '#d7f9ff';
    ctx.font = '700 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER', cx, cy + 2);
    ctx.fillStyle = '#a4d9e8';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('DEFENSE ORGANIZATION', cx, cy - 86);
    ctx.fillText('MIKADO CITY', cx, cy + 86);
  });
}

export function makePanelTexture({
  base = '#c4d0cc',
  seam = '#9aa8a4',
  cols = 8,
  rows = 4,
  bandY = null,
  bandH = 0.08,
  bandColor = '#28365c',
  rivets = true,
} = {}) {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = seam;
    ctx.lineWidth = 2;
    for (let i = 0; i <= cols; i++) {
      const x = (i * w) / cols;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const y = (j * h) / rows;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    if (rivets) {
      ctx.fillStyle = seam;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x0 = (i * w) / cols + 7;
          const x1 = ((i + 1) * w) / cols - 7;
          const y0 = (j * h) / rows + 7;
          ctx.fillRect(x0, y0, 3, 3);
          ctx.fillRect(x1 - 3, y0, 3, 3);
        }
      }
    }
    if (bandY !== null) {
      ctx.fillStyle = bandColor;
      ctx.fillRect(0, bandY * h, w, bandH * h);
    }
  });
}

export function makeSignTexture(title, subtitle = '', accent = '#55e9ed', bg = '#0c2032') {
  return makeCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#ebfaff';
    ctx.font = '700 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, subtitle ? 102 : 128, w - 60);
    if (subtitle) {
      ctx.fillStyle = accent;
      ctx.font = '600 36px sans-serif';
      ctx.fillText(subtitle, w / 2, 184, w - 60);
    }
  });
}

export function createFloorContext({
  floorId,
  groundHeight = () => 0,
  bg,
  fog,
  ambientColor = '#dff2ff',
  ambientGround = '#3b4e5c',
  ambientIntensity = 1.65,
  keyColor = '#f4fbff',
  keyIntensity = 1.25,
  keyPos = [40, 80, 50],
  fillColor = '#9bd4f0',
  fillIntensity = 0.65,
  fillPos = [-50, 60, -60],
} = {}) {
  const meta = floorMeta(floorId);
  const scene = new THREE.Scene();
  scene.name = `BORDER HQ Floor ${meta.id} - ${meta.name}`;
  scene.background = new THREE.Color(bg ?? meta.bg);
  const [fogColor, fogNear, fogFar] = fog ?? meta.fog;
  scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);

  const hemi = new THREE.HemisphereLight(ambientColor, ambientGround, ambientIntensity);
  const key = new THREE.DirectionalLight(keyColor, keyIntensity);
  key.position.set(...keyPos);
  key.castShadow = false;
  const fill = new THREE.DirectionalLight(fillColor, fillIntensity);
  fill.position.set(...fillPos);
  fill.castShadow = false;
  scene.add(hemi, key, fill);

  const root = new THREE.Group();
  root.name = `Floor ${meta.id} Architecture`;
  scene.add(root);

  const collision = createCollisionIndex({ groundHeight });
  const doors = [];
  const objects = [];
  const projections = [];
  const updaters = [];
  const mapZones = [];
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map();

  function mat(color, opts = {}) {
    if (opts.map || opts.emissiveMap) {
      const m = opts.basic
        ? new THREE.MeshBasicMaterial({
            color: color ?? '#ffffff',
            map: opts.map,
            transparent: !!opts.transparent,
            opacity: opts.opacity ?? 1,
            side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
            toneMapped: false,
          })
        : new THREE.MeshStandardMaterial({
            color: color ?? '#ffffff',
            map: opts.map,
            roughness: opts.roughness ?? 0.82,
            metalness: opts.metalness ?? 0.14,
            transparent: !!opts.transparent,
            opacity: opts.opacity ?? 1,
            side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
          });
      if (!opts.basic && opts.emissive) {
        m.emissive = new THREE.Color(opts.emissive);
        m.emissiveIntensity = opts.emissiveIntensity ?? 0.45;
      }
      if (!opts.basic && opts.emissiveMap) {
        m.emissiveMap = opts.emissiveMap;
        m.emissive = new THREE.Color(opts.emissive ?? '#ffffff');
        m.emissiveIntensity = opts.emissiveIntensity ?? 0.9;
      }
      return m;
    }
    const keyStr = [
      color,
      opts.roughness ?? 0.82,
      opts.metalness ?? 0.14,
      opts.emissive ?? '',
      opts.emissiveIntensity ?? 0.4,
      !!opts.basic,
      !!opts.transparent,
      opts.opacity ?? 1,
      !!opts.doubleSide,
    ].join('|');
    if (!materials.has(keyStr)) {
      if (opts.basic) {
        materials.set(
          keyStr,
          new THREE.MeshBasicMaterial({
            color,
            transparent: !!opts.transparent,
            opacity: opts.opacity ?? 1,
            side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
            toneMapped: false,
          }),
        );
      } else {
        const std = {
          color,
          roughness: opts.roughness ?? 0.82,
          metalness: opts.metalness ?? 0.14,
          transparent: !!opts.transparent,
          opacity: opts.opacity ?? 1,
          side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        };
        if (opts.emissive) {
          std.emissive = new THREE.Color(opts.emissive);
          std.emissiveIntensity = opts.emissiveIntensity ?? 0.4;
        }
        materials.set(keyStr, new THREE.MeshStandardMaterial(std));
      }
    }
    return materials.get(keyStr);
  }

  function box(x, y, z, w, h, d, colorOrMat, opts = {}) {
    if (w <= 0 || h <= 0 || d <= 0) return null;
    const material = typeof colorOrMat === 'string' ? mat(colorOrMat, opts) : colorOrMat;
    const m = new THREE.Mesh(cube, material);
    m.position.set(x, y + h / 2, z);
    m.scale.set(w, h, d);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotX) m.rotation.x = opts.rotX;
    if (opts.rotZ) m.rotation.z = opts.rotZ;
    (opts.parent ?? root).add(m);
    const collider = opts.solid ? collision.add({ x, y, z, w, h, d }) : null;
    return { mesh: m, collider };
  }

  function addZone(xMin, xMax, zMin, zMax, label, color = '#2a4759') {
    mapZones.push({ xMin, xMax, zMin, zMax, label, color });
  }

  function sign(x, y, z, w, h, rotY, title, subtitle = '', accent = meta.accent, bgHex = '#0d2133') {
    const tex = makeSignTexture(title, subtitle, accent, bgHex);
    const material = tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : mat(bgHex, { basic: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    root.add(m);
    return m;
  }

  function emblem(x, y, z, radius = 2.4, rotY = 0) {
    const tex = makeBorderEmblemTexture();
    const material = tex
      ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
      : mat('#48d4dd', { basic: true });
    const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), material);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    root.add(m);
    return m;
  }

  // Crisp anime-style vertical-picket metal railing with collision guard.
  function railing(x1, z1, x2, z2, y, { height = 1.08, color = '#d6e4eb', postStep = 1.1, solid = true } = {}) {
    const dx = x2 - x1,
      dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const cx = (x1 + x2) / 2,
      cz = (z1 + z2) / 2;
    const alongX = Math.abs(dx) >= Math.abs(dz);
    const rotY = Math.atan2(-dz, dx);
    const railMat = mat(color, { roughness: 0.45, metalness: 0.45 });
    // Top & bottom horizontal bars
    for (const ry of [height - 0.04, 0.14]) {
      const bar = new THREE.Mesh(cube, railMat);
      bar.position.set(cx, y + ry, cz);
      bar.scale.set(len, 0.055, 0.055);
      bar.rotation.y = rotY;
      root.add(bar);
    }
    // Vertical pickets
    const count = Math.max(2, Math.round(len / postStep));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const px = x1 + dx * t,
        pz = z1 + dz * t;
      const post = new THREE.Mesh(cube, railMat);
      post.position.set(px, y + height / 2, pz);
      post.scale.set(0.04, height, 0.04);
      root.add(post);
    }
    if (solid) {
      if (alongX && Math.abs(dz) < 0.05) collision.add({ x: cx, y, z: cz, w: len, h: height, d: 0.16 });
      else if (!alongX && Math.abs(dx) < 0.05) collision.add({ x: cx, y, z: cz, w: 0.16, h: height, d: len });
      else {
        const segs = Math.max(2, Math.ceil(len / 1.0));
        for (let i = 0; i < segs; i++) {
          const t = (i + 0.5) / segs;
          collision.add({ x: x1 + dx * t, y, z: z1 + dz * t, w: 0.25, h: height, d: 0.25 });
        }
      }
    }
  }

  // Physically walkable staircase (every riser <= 0.26 m so player walks smoothly without jumping).
  // dir = { x, z } unit vector pointing UP the stairs.
  function stairs({
    x,
    y0,
    z,
    width,
    rise,
    run,
    dirX = 0,
    dirZ = -1,
    color = '#8cb6cc',
    treadColor = '#c8dae3',
    stringerColor = '#6f9cb5',
    rails = false,
  }) {
    const steps = Math.max(2, Math.ceil(Math.abs(rise) / 0.24));
    const stepH = rise / steps;
    const stepD = run / steps;
    const alongZ = Math.abs(dirZ) >= Math.abs(dirX);
    for (let i = 0; i < steps; i++) {
      const topY = y0 + (i + 1) * stepH;
      const dist = (i + 0.5) * stepD;
      const sx = x + dirX * dist;
      const sz = z + dirZ * dist;
      const w = alongZ ? width : stepD + 0.04;
      const d = alongZ ? stepD + 0.04 : width;
      const slabH = Math.max(0.24, topY - y0 - 0.032);
      box(sx, topY - 0.032 - slabH, sz, w, slabH, d, color, { roughness: 0.72, metalness: 0.2 });
      box(sx, topY - 0.032, sz, w + 0.012, 0.032, d + 0.012, treadColor, { roughness: 0.65, metalness: 0.25 });
      collision.add({ x: sx, y: y0, z: sz, w, h: Math.max(0.28, topY - y0), d });
    }
    // Side stringer rails / visual balusters
    if (rails) {
      const perpX = -dirZ,
        perpZ = dirX;
      for (const side of [-1, 1]) {
        const ox = perpX * (width / 2 - 0.06) * side;
        const oz = perpZ * (width / 2 - 0.06) * side;
        const posts = Math.max(4, Math.ceil(steps / 2));
        for (let i = 0; i <= posts; i++) {
          const t = i / posts;
          const px = x + ox + dirX * run * t;
          const pz = z + oz + dirZ * run * t;
          const py = y0 + rise * t;
          box(px, py, pz, 0.05, 1.05, 0.05, '#dce8ee', { roughness: 0.45, metalness: 0.45 });
        }
        // Sloped handrail bar
        const midX = x + ox + dirX * (run / 2);
        const midZ = z + oz + dirZ * (run / 2);
        const midY = y0 + rise / 2 + 1.02;
        const slopeLen = Math.hypot(run, rise);
        const pitch = Math.atan2(rise, run);
        const bar = new THREE.Mesh(cube, mat(stringerColor, { roughness: 0.45, metalness: 0.45 }));
        bar.position.set(midX, midY, midZ);
        if (alongZ) {
          bar.scale.set(0.08, 0.07, slopeLen);
          bar.rotation.x = dirZ < 0 ? pitch : -pitch;
        } else {
          bar.scale.set(slopeLen, 0.07, 0.08);
          bar.rotation.z = dirX > 0 ? pitch : -pitch;
        }
        root.add(bar);
      }
    }
  }

  function consoleDesk(x, y, z, yaw, { name, kind, text, color = '#1e3547', accent = '#55e9ed', projection = null }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    root.add(g);
    const pedestal = new THREE.Mesh(cube, mat(color, { roughness: 0.55, metalness: 0.35 }));
    pedestal.position.set(0, 0.52, 0);
    pedestal.scale.set(1.28, 1.04, 0.68);
    g.add(pedestal);
    const bezel = new THREE.Mesh(cube, mat('#10202e', { roughness: 0.45, metalness: 0.5 }));
    bezel.position.set(0, 1.24, -0.04);
    bezel.rotation.x = -0.22;
    bezel.scale.set(1.22, 0.56, 0.09);
    g.add(bezel);
    const screen = new THREE.Mesh(cube, mat(accent, { basic: true }));
    screen.position.set(0, 1.24, 0.01);
    screen.rotation.x = -0.22;
    screen.scale.set(1.12, 0.46, 0.03);
    g.add(screen);
    collision.add({ x, y, z, w: 1.32, h: 1.48, d: 0.78 });
    const record = { x, y: y + 1.1, z, name, type: 'terminal', kind, text, projection };
    objects.push(record);
    return record;
  }

  // Chair group has backrest at local -Z and faces local +Z -> world (+sin(yaw), 0, +cos(yaw)).
  // Player avatar faces (-sin(heading), 0, -cos(heading)), so seated heading is yaw + Math.PI.
  function seat(x, y, z, yaw, { name = '座椅', color = '#2f4556', backColor = '#20313f', width = 1.6, depth = 0.78, exitOffset = { x: 0, z: 1.25 } } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    root.add(g);
    const plinth = new THREE.Mesh(cube, mat(backColor, { roughness: 0.62, metalness: 0.25 }));
    plinth.position.set(0, 0.08, 0);
    plinth.scale.set(Math.max(0.28, width - 0.1), 0.16, Math.max(0.28, depth - 0.1));
    g.add(plinth);
    const cushion = new THREE.Mesh(cube, mat(color, { roughness: 0.78 }));
    cushion.position.set(0, 0.32, 0);
    cushion.scale.set(width, 0.32, depth);
    g.add(cushion);
    const back = new THREE.Mesh(cube, mat(backColor, { roughness: 0.75 }));
    back.position.set(0, 0.72, -depth / 2 + 0.08);
    back.scale.set(width, 0.48, 0.16);
    g.add(back);
    const solid = collision.add({
      x,
      y,
      z,
      w: Math.abs(Math.sin(yaw)) > 0.5 ? depth : width,
      h: 0.92,
      d: Math.abs(Math.sin(yaw)) > 0.5 ? width : depth,
    });
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const ex = x + exitOffset.x * cos + exitOffset.z * sin;
    const ez = z - exitOffset.x * sin + exitOffset.z * cos;
    const seatHeading = Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI));
    const record = {
      x,
      y: y + 0.55,
      z,
      name,
      type: 'seat',
      yaw: seatHeading,
      seat: { x: x + sin * 0.08, y, z: z + cos * 0.08 },
      exits: [{ x: ex, y, z: ez }],
      solids: [solid],
    };
    objects.push(record);
    return record;
  }

  function slidingDoor({ x, y = 0, z, w = 3.2, h = 3.0, axis = { x: 1, z: 0 }, name = '滑動門', color = '#223d52', accent = '#55e9ed' }) {
    const isZ = Math.abs(axis.z) > 0.5;
    const leafW = w / 2 - 0.03;
    const thick = 0.18;
    const meshes = [];
    const solids = [];
    const doorMat = mat(color, { roughness: 0.52, metalness: 0.42 });
    const stripMat = mat(accent, { basic: true });
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const offset = side * (w / 4);
      const lx = x + axis.x * offset;
      const lz = z + axis.z * offset;
      const sx = isZ ? thick : leafW;
      const sz = isZ ? leafW : thick;
      const m = new THREE.Mesh(cube, doorMat);
      m.position.set(lx, y + h / 2, lz);
      m.scale.set(sx, h - 0.04, sz);
      root.add(m);
      const strip = new THREE.Mesh(cube, stripMat);
      strip.scale.set(isZ ? 1.15 : 0.05, 0.88, isZ ? 0.05 : 1.15);
      m.add(strip);
      meshes.push(m);
      solids.push(collision.add({ x: lx, y, z: lz, w: sx, h, d: sz }));
    }
    const doorRecord = {
      x,
      y,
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
    objects.push({ x, y: y + 1.5, z, name, type: 'door', door: doorRecord });
    return doorRecord;
  }

  // Standard walk-in BORDER elevator bay installed on every floor.
  // facingYaw = 0 means cab sits at +Z and faces -Z (into the floor).
  // facingYaw = Math.PI means cab sits at -Z and faces +Z (into the floor).
  function elevatorBay({ x = 0, y = 0, z = 0, facingYaw = 0, cabColor = '#203546' } = {}) {
    const dirX = -Math.sin(facingYaw);
    const dirZ = -Math.cos(facingYaw);
    const perpX = Math.cos(facingYaw);
    const perpZ = -Math.sin(facingYaw);
    const cabW = 4.6,
      cabD = 4.2,
      cabH = 3.5;
    // Cab center is behind the doorway by cabD/2
    const cx = x - dirX * (cabD / 2);
    const cz = z - dirZ * (cabD / 2);
    const isAlongZ = Math.abs(dirZ) >= Math.abs(dirX);
    const wBox = isAlongZ ? cabW : cabD;
    const dBox = isAlongZ ? cabD : cabW;

    // Floor & glowing backlit ceiling of cab (slightly raised 4mm metallic deck to avoid coplanar floor Z-fighting)
    box(cx - dirX * 0.08, y - 0.25, cz - dirZ * 0.08, isAlongZ ? cabW : cabD - 0.16, 0.254, isAlongZ ? cabD - 0.16 : cabW, '#1c2b38', { roughness: 0.65, metalness: 0.35 });
    collision.add({ x: cx, y: y - 0.25, z: cz, w: wBox, h: 0.25, d: dBox });
    box(cx, y + cabH, cz, wBox, 0.3, dBox, '#162533', { solid: true });
    box(cx, y + cabH - 0.04, cz, wBox - 0.9, 0.04, dBox - 0.9, '#c8f5fc', { basic: true });

    // Back wall of cab
    const bx = cx - dirX * (cabD / 2);
    const bz = cz - dirZ * (cabD / 2);
    box(bx, y, bz, isAlongZ ? cabW + 0.4 : 0.3, cabH, isAlongZ ? 0.3 : cabW + 0.4, cabColor, { solid: true, metalness: 0.4, roughness: 0.55 });
    // Mirror/cyan accent panel on cab back wall
    box(bx + dirX * 0.18, y + 1.0, bz + dirZ * 0.18, isAlongZ ? 2.8 : 0.05, 1.7, isAlongZ ? 0.05 : 2.8, '#395a70', { roughness: 0.25, metalness: 0.7 });

    // Left & right walls of cab
    for (const side of [-1, 1]) {
      const sx = cx + perpX * (cabW / 2) * side;
      const sz = cz + perpZ * (cabW / 2) * side;
      box(sx, y, sz, isAlongZ ? 0.3 : cabD, cabH, isAlongZ ? cabD : 0.3, cabColor, { solid: true, metalness: 0.38, roughness: 0.55 });
      // Handrail inside cab
      box(sx - perpX * 0.22 * side, y + 0.95, sz - perpZ * 0.22 * side, isAlongZ ? 0.06 : cabD - 0.8, 0.06, isAlongZ ? cabD - 0.8 : 0.06, '#a8c6d4', { metalness: 0.7, roughness: 0.3 });
    }

    // Outer metallic elevator frame flanking the doorway (ends cleanly at y = 3.0 beneath the header lintel)
    for (const side of [-1, 1]) {
      const fx = x + perpX * 1.95 * side;
      const fz = z + perpZ * 1.95 * side;
      box(fx, y, fz, isAlongZ ? 0.8 : 0.45, 3.0, isAlongZ ? 0.45 : 0.8, '#192d3d', { solid: true, metalness: 0.45 });
      box(fx + dirX * 0.25, y + 0.16, fz + dirZ * 0.25, isAlongZ ? 0.12 : 0.05, 2.68, isAlongZ ? 0.05 : 0.12, meta.accent, { basic: true });
    }
    // Header lintel & illuminated floor readout above elevator door
    box(x, y + 3.0, z, isAlongZ ? cabW + 0.6 : 0.5, 1.1, isAlongZ ? 0.5 : cabW + 0.6, '#152736', { solid: true });
    sign(
      x + dirX * 0.3,
      y + 3.55,
      z + dirZ * 0.3,
      3.8,
      0.85,
      facingYaw,
      `ELEVATOR  ·  ${meta.id}`,
      meta.name,
      meta.accent,
      '#0b1d2c',
    );

    const door = slidingDoor({
      x,
      y,
      z,
      w: 3.0,
      h: 3.0,
      axis: { x: perpX, z: perpZ },
      name: '電梯雙扇門',
      color: '#2a455a',
      accent: meta.accent,
    });

    // Inside elevator floor selector panel (right wall inside cab)
    const inPx = cx + perpX * (cabW / 2 - 0.24) + dirX * 0.6;
    const inPz = cz + perpZ * (cabW / 2 - 0.24) + dirZ * 0.6;
    box(inPx, y + 1.0, inPz, 0.12, 0.72, 0.42, '#0c1f2e', { metalness: 0.5 });
    box(inPx - perpX * 0.07, y + 1.12, inPz - perpZ * 0.07, 0.05, 0.48, 0.32, '#55e9ed', { basic: true });
    objects.push({
      x: inPx,
      y: y + 1.35,
      z: inPz,
      name: '電梯樓層選擇面板（前往其他樓層）',
      type: 'terminal',
      kind: 'elevator',
    });

    // Outside call/floor selector panel right next to elevator door
    const outPx = x + perpX * 2.0 + dirX * 0.32;
    const outPz = z + perpZ * 2.0 + dirZ * 0.32;
    box(outPx, y + 1.05, outPz, 0.36, 0.62, 0.12, '#0c1f2e', { metalness: 0.5 });
    box(outPx + dirX * 0.07, y + 1.15, outPz + dirZ * 0.07, 0.24, 0.4, 0.04, meta.accent, { basic: true });
    objects.push({
      x: outPx,
      y: y + 1.35,
      z: outPz,
      name: `BORDER 主電梯控制（目前 ${meta.id}）`,
      type: 'terminal',
      kind: 'elevator',
    });

    addZone(
      Math.min(cx - wBox / 2, x - 2),
      Math.max(cx + wBox / 2, x + 2),
      Math.min(cz - dBox / 2, z - 2),
      Math.max(cz + dBox / 2, z + 2),
      '電梯間',
      '#46b8c9',
    );

    return {
      spawn: { x: cx + dirX * 0.3, y, z: cz + dirZ * 0.3, yaw: facingYaw },
      outside: { x: x + dirX * 2.4, y, z: z + dirZ * 2.4, yaw: facingYaw },
      door,
    };
  }

  function batchStaticCubes() {
    const doorMeshes = new Set();
    for (const d of doors) {
      for (const m of d.meshes ?? []) doorMeshes.add(m);
    }
    const groups = new Map();
    for (const child of root.children) {
      if (
        !child.isMesh ||
        child.geometry !== cube ||
        child.children.length > 0 ||
        doorMeshes.has(child) ||
        Array.isArray(child.material)
      )
        continue;
      const list = groups.get(child.material);
      if (list) list.push(child);
      else groups.set(child.material, [child]);
    }
    for (const [material, list] of groups) {
      if (list.length < 2) continue;
      const inst = new THREE.InstancedMesh(cube, material, list.length);
      inst.frustumCulled = false;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        m.updateMatrix();
        inst.setMatrixAt(i, m.matrix);
        root.remove(m);
      }
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }
  }

  function finalize({ spawn, mapBounds, extras = {} }) {
    batchStaticCubes();
    return {
      id: meta.id,
      meta,
      scene,
      root,
      collision,
      groundHeight,
      doors,
      objects,
      projections,
      updaters,
      mapZones,
      mapBounds,
      spawn,
      ...extras,
      update(dt, elapsed) {
        for (const fn of updaters) fn(dt, elapsed);
      },
    };
  }

  return {
    meta,
    scene,
    root,
    collision,
    doors,
    objects,
    projections,
    updaters,
    mapZones,
    cube,
    mat,
    box,
    addZone,
    sign,
    emblem,
    railing,
    stairs,
    consoleDesk,
    seat,
    slidingDoor,
    elevatorBay,
    makeCanvasTexture,
    finalize,
  };
}
