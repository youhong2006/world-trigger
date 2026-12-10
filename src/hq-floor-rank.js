import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

// Exact active red booth pattern inspired by Episode 19 (個人牌位站室1.jpg)
const ACTIVE_BOOTHS_100 = new Set([105, 107, 110, 115, 118, 120, 121, 122, 124, 128, 131, 135, 142, 143, 145, 147, 150]);
const ACTIVE_BOOTHS_200 = new Set([201, 203, 204, 205, 208, 211, 216, 222, 224, 227, 228, 231, 236, 238, 245, 246, 247, 249]);
const ACTIVE_BOOTHS_300 = new Set([302, 304, 308, 309, 311, 315, 319, 321, 325, 326, 327, 331, 334, 336, 342, 344, 348]);

function makeAtriumFloorTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Light gray-blue glossy atrium tile floor (#9fb2bd) matching 個人牌位站室1-3
      ctx.fillStyle = '#9fb2bd';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = (i + j) % 2 === 0 ? '#a4b7c2' : '#9ab0bc';
          ctx.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
        }
      }
      ctx.strokeStyle = '#8498a5';
      ctx.lineWidth = 2;
      for (let i = 0; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cw, 0);
        ctx.lineTo(i * cw, h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * ch);
        ctx.lineTo(w, j * ch);
        ctx.stroke();
      }
    },
    { repeatX: 16, repeatY: 12 },
  );
}

function makeStatusBoardTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    // Silver-gray heavy metallic outer bezel matching 個人牌位站室1.jpg
    ctx.fillStyle = '#95a7b3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6f828f';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    const blocks = [
      { start: 101, active: ACTIVE_BOOTHS_100, y: 34, bh: 298 },
      { start: 201, active: ACTIVE_BOOTHS_200, y: 360, bh: 298 },
      { start: 301, active: ACTIVE_BOOTHS_300, y: 686, bh: 298 },
    ];

    for (const block of blocks) {
      // Dark recessed LED backing panel
      ctx.fillStyle = '#202b2a';
      ctx.fillRect(34, block.y, w - 68, block.bh);
      ctx.strokeStyle = '#536570';
      ctx.lineWidth = 4;
      ctx.strokeRect(34, block.y, w - 68, block.bh);

      const cols = 10;
      const rows = 5;
      const cellW = (w - 92) / cols;
      const cellH = (block.bh - 24) / rows;
      ctx.font = '900 34px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const num = block.start + r * 10 + c;
          const cx = 46 + (c + 0.5) * cellW;
          const cy = block.y + 14 + (r + 0.5) * cellH;
          const isActive = block.active.has(num);

          if (isActive) {
            ctx.save();
            ctx.shadowColor = '#ff1c24';
            ctx.shadowBlur = 16;
            ctx.fillStyle = '#ff292e';
            ctx.fillText(String(num), cx, cy);
            ctx.fillStyle = '#ff6a64';
            ctx.fillText(String(num), cx, cy);
            ctx.restore();
          } else {
            ctx.fillStyle = '#121a1b';
            ctx.fillText(String(num), cx, cy);
          }
        }
      }
    }
  });
}

function makeBroadcastScreenTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    // Silver-gray metallic surround bezel matching 個人牌位站室2.jpg (Ep 20)
    ctx.fillStyle = '#95a7b3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6e818e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // ── TOP TIER: Live Sunny Overpass City Battle Video Feed ──
    const topX = 34;
    const topY = 30;
    const topW = w - 68;
    const topH = 382;
    ctx.save();
    ctx.beginPath();
    ctx.rect(topX, topY, topW, topH);
    ctx.clip();

    // Bright anime sky gradient
    const sky = ctx.createLinearGradient(0, topY, 0, topY + topH);
    sky.addColorStop(0, '#80c6ed');
    sky.addColorStop(0.58, '#c6ebfa');
    sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(topX, topY, topW, topH);

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const [cx, cy, rx, ry] of [
      [220, 112, 110, 26],
      [480, 92, 145, 30],
      [760, 120, 125, 28],
      [620, 165, 95, 20],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flanking Mikado City street buildings
    const drawBuilding = (bx, by, bw, bh, body, win) => {
      ctx.fillStyle = body;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = win;
      for (let wy = by + 18; wy < by + bh - 16; wy += 24) {
        for (let wx = bx + 12; wx < bx + bw - 16; wx += 22) {
          ctx.fillRect(wx, wy, 12, 14);
        }
      }
    };
    drawBuilding(34, 60, 118, 352, '#c8d2dc', '#88a3b8');
    drawBuilding(152, 132, 92, 280, '#d5d8de', '#98aebf');
    drawBuilding(244, 198, 76, 214, '#c4ccd6', '#8ca4b5');
    drawBuilding(872, 66, 122, 346, '#c5cfd9', '#87a0b3');
    drawBuilding(772, 142, 100, 270, '#d6dae0', '#96aab8');
    drawBuilding(694, 206, 78, 206, '#c2ccd6', '#8da3b3');
    // Distant central cityscape towers
    drawBuilding(410, 258, 70, 154, '#b8cde0', '#8faec7');
    drawBuilding(504, 240, 88, 172, '#b2c7da', '#8baac4');

    // Street trees on left & right
    ctx.fillStyle = '#5da07c';
    for (const [tx, ty, tr] of [
      [148, 346, 52],
      [212, 368, 44],
      [810, 358, 50],
      [872, 344, 54],
    ]) {
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic pale turquoise Mikado pedestrian overpass bridge across center
    ctx.fillStyle = '#8ad0ce';
    ctx.fillRect(284, 252, 456, 24);
    ctx.fillStyle = '#a9e2e0';
    ctx.fillRect(284, 216, 456, 36);
    // Bridge guardrail pickets
    ctx.strokeStyle = '#69b0ae';
    ctx.lineWidth = 3;
    ctx.strokeRect(284, 216, 456, 36);
    for (let px = 300; px < 740; px += 18) {
      ctx.beginPath();
      ctx.moveTo(px, 216);
      ctx.lineTo(px, 252);
      ctx.stroke();
    }
    // Left & right angled overpass staircases
    ctx.fillStyle = '#7ec7c5';
    ctx.beginPath();
    ctx.moveTo(284, 216);
    ctx.lineTo(176, 412);
    ctx.lineTo(228, 412);
    ctx.lineTo(316, 268);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(740, 216);
    ctx.lineTo(848, 412);
    ctx.lineTo(796, 412);
    ctx.lineTo(708, 268);
    ctx.closePath();
    ctx.fill();

    // Small silhouette of fighter on top of the overpass & opponent below
    ctx.fillStyle = '#243544';
    ctx.fillRect(507, 198, 12, 24);
    ctx.beginPath();
    ctx.arc(513, 192, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(508, 354, 10, 26);
    ctx.beginPath();
    ctx.arc(513, 349, 5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle broadcast LIVE badge in top-left corner
    ctx.fillStyle = 'rgba(20, 32, 42, 0.72)';
    ctx.fillRect(topX + 18, topY + 16, 146, 36);
    ctx.fillStyle = '#ff363c';
    ctx.beginPath();
    ctx.arc(topX + 38, topY + 34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE 105', topX + 54, topY + 35);
    ctx.restore();

    // ── MIDDLE TIER: Dark Slate Scoreboard (緑川 / 空閑) ──
    const midY = 434;
    const midH = 330;
    ctx.fillStyle = '#222e2d';
    ctx.fillRect(34, midY, w - 68, midH);
    ctx.strokeStyle = '#536570';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, midY, w - 68, midH);

    // Bold glowing white fighter names matching Ep 20 screenshot
    ctx.save();
    ctx.shadowColor = 'rgba(235, 252, 255, 0.55)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f2fbff';
    ctx.font = '700 76px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('緑川', 96, midY + 106);
    ctx.fillText('空閑', 96, midY + 230);
    ctx.restore();

    // Clean match telemetry on right side of scoreboard
    ctx.fillStyle = '#73919c';
    ctx.font = '600 26px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('SOLO RANK MATCH  ·  BOOTH 105', w - 76, midY + 56);
    ctx.fillStyle = '#55e9ed';
    ctx.font = '700 44px monospace';
    ctx.fillText('ROUND 04', w - 76, midY + 114);
    ctx.fillStyle = '#b9d4de';
    ctx.font = '600 28px monospace';
    ctx.fillText('STAGE : OVERPASS CITY', w - 76, midY + 232);
    ctx.fillStyle = '#ff5757';
    ctx.fillText('STATUS : IN BATTLE', w - 76, midY + 278);

    // ── BOTTOM TIER: Mini Red/Black Status Strip ──
    const botY = 788;
    const botH = 202;
    ctx.fillStyle = '#1d2726';
    ctx.fillRect(34, botY, w - 68, botH);
    ctx.strokeStyle = '#536570';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, botY, w - 68, botH);

    ctx.font = '900 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const miniGroups = [
      { start: 101, active: ACTIVE_BOOTHS_100, ox: 52 },
      { start: 201, active: ACTIVE_BOOTHS_200, ox: 528 },
    ];
    for (const grp of miniGroups) {
      const cw = 44.5;
      const ch = 36;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 10; c++) {
          const num = grp.start + r * 10 + c;
          const nx = grp.ox + (c + 0.5) * cw;
          const ny = botY + 18 + (r + 0.5) * ch;
          if (grp.active.has(num)) {
            ctx.save();
            ctx.shadowColor = '#ff2228';
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#ff3036';
            ctx.fillText(String(num), nx, ny);
            ctx.restore();
          } else {
            ctx.fillStyle = '#111819';
            ctx.fillText(String(num), nx, ny);
          }
        }
      }
    }
  });
}

function makeBoothNumberTexture(numStr) {
  return makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1b2630';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = '#ff1c24';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff2d35';
    ctx.font = '900 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numStr, w / 2, h / 2 + 2);
    ctx.restore();
  });
}

export function buildRankFloor() {
  const ctx = createFloorContext({
    floorId: '2F',
    bg: '#1c2a38',
    fog: ['#233444', 110, 260],
    ambientColor: '#e0f2ff',
    ambientGround: '#3d5163',
    ambientIntensity: 1.75,
    keyColor: '#f5fbff',
    keyIntensity: 1.35,
    keyPos: [30, 82, 36],
    fillColor: '#98cbe6',
    fillIntensity: 0.72,
    fillPos: [-36, 56, -34],
  });

  const xMin = -32;
  const xMax = 32;
  const zMin = -26;
  const zMax = 20;
  const H = 15.5;
  const TIER_H = 4.2;
  const GALLERY_D = 6.0; // West [-32,-26], East [26,32], North [-26,-20]

  // Shared materials
  const floorTex = makeAtriumFloorTexture();
  const floorMat = floorTex
    ? ctx.mat('#ffffff', { map: floorTex, roughness: 0.44, metalness: 0.18 })
    : ctx.mat('#9fb2bd', { roughness: 0.46, metalness: 0.16 });

  const wallTex = makePanelTexture({
    base: '#314252',
    seam: '#22303c',
    cols: 8,
    rows: 4,
    bandY: null,
    rivets: false,
  });
  if (wallTex) {
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.wrapT = THREE.RepeatWrapping;
    wallTex.repeat.set(6, 3);
  }
  const wallMat = wallTex
    ? ctx.mat('#ffffff', { map: wallTex, roughness: 0.72, metalness: 0.24 })
    : ctx.mat('#314252', { roughness: 0.72, metalness: 0.24 });

  const beamColor = '#9ecae0';
  const beamDark = '#6b9ab3';
  const railColor = '#e3eef3';
  const deckColor = '#a6b8c2';

  // Helper: diagonal steel cross-brace strut between two 3D points (visual-only truss member)
  function addStrut(ax, ay, az, bx, by, bz, thick = 0.065, color = '#a3cee3') {
    const p1 = new THREE.Vector3(ax, ay, az);
    const p2 = new THREE.Vector3(bx, by, bz);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.05) return;
    const m = new THREE.Mesh(ctx.cube, ctx.mat(color, { roughness: 0.42, metalness: 0.48 }));
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.scale.set(thick, len, thick);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    ctx.root.add(m);
  }

  // Helper: X-braced rectangular steel frame in either XY plane (fixed Z) or ZY plane (fixed X)
  function addXBraceXY(x1, x2, y1, y2, z, thick = 0.06) {
    addStrut(x1, y1, z, x2, y2, z, thick);
    addStrut(x2, y1, z, x1, y2, z, thick);
  }

  // Cached booth number textures so repeated numbers reuse materials
  const boothNumMaterials = new Map();
  function boothNumberMat(label) {
    if (!boothNumMaterials.has(label)) {
      const tex = makeBoothNumberTexture(label);
      boothNumMaterials.set(
        label,
        tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : ctx.mat('#ff2d35', { basic: true }),
      );
    }
    return boothNumMaterials.get(label);
  }

  // Helper: recessed dark solo rank booth door with glowing red room number above
  function addBoothDoor(x, y, z, rotY, roomNumber) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    ctx.root.add(g);

    const frameMat = ctx.mat('#1a242e', { roughness: 0.58, metalness: 0.35 });
    const leafMat = ctx.mat('#253442', { roughness: 0.52, metalness: 0.38 });
    const trimMat = ctx.mat('#476072', { roughness: 0.5, metalness: 0.35 });

    // Outer recessed frame
    const surround = new THREE.Mesh(ctx.cube, frameMat);
    surround.position.set(0, 1.44, 0.08);
    surround.scale.set(1.94, 2.88, 0.16);
    g.add(surround);

    // Recessed door leaf
    const leaf = new THREE.Mesh(ctx.cube, leafMat);
    leaf.position.set(0, 1.35, 0.14);
    leaf.scale.set(1.52, 2.68, 0.08);
    g.add(leaf);

    // Subtle vertical center seam & handle accent
    const seam = new THREE.Mesh(ctx.cube, frameMat);
    seam.position.set(0, 1.35, 0.19);
    seam.scale.set(0.04, 2.6, 0.03);
    g.add(seam);

    const trim = new THREE.Mesh(ctx.cube, trimMat);
    trim.position.set(0.54, 1.18, 0.2);
    trim.scale.set(0.14, 0.36, 0.04);
    g.add(trim);

    // Glowing red digital room number plate above door (matching 個人牌位站室1-3)
    const numPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.48), boothNumberMat(String(roomNumber)));
    numPlate.position.set(0, 3.16, 0.19);
    g.add(numPlate);
  }

  // ── 1. Atrium Main Floor (64 m × 46 m) ─────────────────────────────────────
  ctx.box(0, -0.35, (zMin + zMax) / 2, xMax - xMin + 1.2, 0.35, zMax - zMin + 1.2, floorMat, { solid: true });
  // Subtle geometric floor framing lines guiding from elevator to central monolith
  ctx.box(0, 0.006, 7.2, 5.4, 0.012, 24.4, '#8fa4b2', { roughness: 0.42, metalness: 0.2 });
  for (const side of [-1, 1]) {
    ctx.box(side * 2.75, 0.008, 7.2, 0.12, 0.014, 24.4, '#c7dce8', { roughness: 0.38, metalness: 0.3 });
  }

  // ── 2. Outer Perimeter Walls (Deep Blue-Gray Metallic #314252) ─────────────
  // North wall (z = -26)
  ctx.box(0, 0, zMin - 0.35, xMax - xMin + 1.4, H, 0.7, wallMat, { solid: true });
  // West wall (x = -32) & East wall (x = +32)
  ctx.box(xMin - 0.35, 0, (zMin + zMax) / 2, 0.7, H, zMax - zMin + 1.4, wallMat, { solid: true });
  ctx.box(xMax + 0.35, 0, (zMin + zMax) / 2, 0.7, H, zMax - zMin + 1.4, wallMat, { solid: true });
  // South wall (z = 20) — leave center opening x ∈ [-2.3, 2.3], y ∈ [0, 4.1] for elevator bay!
  ctx.box(-17.15, 0, zMax + 0.35, 29.7, H, 0.7, wallMat, { solid: true });
  ctx.box(17.15, 0, zMax + 0.35, 29.7, H, 0.7, wallMat, { solid: true });
  ctx.box(0, 4.1, zMax + 0.35, 4.8, H - 4.1, 0.7, wallMat, { solid: true });

  // Pale cyan-blue horizontal structural bands on South wall tying the 3 tiers visually
  for (const ty of [TIER_H, TIER_H * 2, TIER_H * 3]) {
    ctx.box(0, ty - 0.44, zMax - 0.14, xMax - xMin, 0.48, 0.28, beamColor, { roughness: 0.48, metalness: 0.3 });
  }
  ctx.sign(
    0,
    5.45,
    zMax - 0.2,
    10.4,
    1.65,
    Math.PI,
    '2F  ·  C 級個人排名戰大廳',
    'SOLO RANK MATCH ATRIUM  ·  BOOTHS 101–350',
    '#e35c6b',
    '#142230',
  );
  ctx.emblem(0, 10.35, zMax - 0.2, 1.85, Math.PI);

  // ── 3. Upper Clerestory Frieze & Skylight Roof (y = 12.6 .. 15.5) ──────────
  ctx.box(0, H, (zMin + zMax) / 2, xMax - xMin + 1.4, 0.45, zMax - zMin + 1.4, '#5e7688', { solid: true });
  // Pale cyan-blue top cornice ring at y = 12.6
  ctx.box(0, 12.42, zMin + 0.22, xMax - xMin, 0.42, 0.44, beamColor, { roughness: 0.45, metalness: 0.3 });
  ctx.box(xMin + 0.22, 12.42, (zMin + zMax) / 2, 0.44, 0.42, zMax - zMin, beamColor, { roughness: 0.45, metalness: 0.3 });
  ctx.box(xMax - 0.22, 12.42, (zMin + zMax) / 2, 0.44, 0.42, zMax - zMin, beamColor, { roughness: 0.45, metalness: 0.3 });

  // Lighter blue-gray curved-feel clerestory wall frieze (y = 12.84 .. 15.4) matching top of 個人牌位站室1 & 3
  const friezeColor = '#8aa2b1';
  const friezeRib = '#627988';
  ctx.box(0, 12.84, zMin + 0.16, xMax - xMin, 2.58, 0.28, friezeColor, { roughness: 0.62, metalness: 0.16 });
  ctx.box(0, 12.84, zMax - 0.16, xMax - xMin, 2.58, 0.28, friezeColor, { roughness: 0.62, metalness: 0.16 });
  ctx.box(xMin + 0.16, 12.84, (zMin + zMax) / 2, 0.28, 2.58, zMax - zMin, friezeColor, { roughness: 0.62, metalness: 0.16 });
  ctx.box(xMax - 0.16, 12.84, (zMin + zMax) / 2, 0.28, 2.58, zMax - zMin, friezeColor, { roughness: 0.62, metalness: 0.16 });

  // Vertical clerestory frieze panel ribs every 4 m
  for (let rx = -28; rx <= 28; rx += 4) {
    ctx.box(rx, 12.84, zMin + 0.32, 0.14, 2.58, 0.12, friezeRib);
    ctx.box(rx, 12.84, zMax - 0.32, 0.14, 2.58, 0.12, friezeRib);
  }
  for (let rz = -22; rz <= 16; rz += 4) {
    ctx.box(xMin + 0.32, 12.84, rz, 0.12, 2.58, 0.14, friezeRib);
    ctx.box(xMax - 0.32, 12.84, rz, 0.12, 2.58, 0.14, friezeRib);
  }

  // Grand skylight grid & bright overhead light strips (visible at top of 個人牌位站室3.jpg)
  for (let cz = -20; cz <= 16; cz += 9) {
    ctx.box(0, H - 0.45, cz, xMax - xMin, 0.45, 0.65, '#728a9b', { roughness: 0.55, metalness: 0.25 });
    ctx.box(0, H - 0.08, cz + 4.5, xMax - xMin - 8, 0.07, 1.5, '#eef8ff', { basic: true });
  }
  for (const lx of [-18, -6, 6, 18]) {
    ctx.box(lx, H - 0.35, (zMin + zMax) / 2, 0.5, 0.35, zMax - zMin, '#728a9b', { roughness: 0.55, metalness: 0.25 });
    ctx.box(lx, H - 0.38, (zMin + zMax) / 2, 0.22, 0.06, zMax - zMin - 4, '#f0faff', { basic: true });
  }

  // ── 4. Three Perimeter Tiers (y = 0, 4.2, 8.4) + White Picket Railings ─────
  // Structural vertical columns along the inner gallery line (x = ±26.25, z = -20.25)
  const colMat = ctx.mat('#9db3c2', { roughness: 0.46, metalness: 0.32 });
  for (const side of [-1, 1]) {
    for (const cz of [-20.25, -10.5, 0, 10.5, 19.6]) {
      ctx.box(side * 26.25, 0, cz, 0.48, 12.6, 0.48, colMat, { solid: true });
      // Prominent silver-gray architectural rib along outer edge
      ctx.box(side * 25.98, 0, cz, 0.14, 12.6, 0.36, '#bfd2de', { roughness: 0.4, metalness: 0.35 });
    }
  }
  for (const cx of [-18, -9, 0, 9, 18]) {
    ctx.box(cx, 0, -20.25, 0.48, 12.6, 0.48, colMat, { solid: true });
  }

  // 2F (y = 4.2) and 3F (y = 8.4) walkable perimeter slabs & cyan fascia beams
  for (const tierY of [TIER_H, TIER_H * 2]) {
    const slabH = 0.36;
    // North gallery deck (x ∈ [-32, 32], z ∈ [-26, -20])
    ctx.box(0, tierY - slabH, -23, 64, slabH, GALLERY_D, deckColor, { solid: true, roughness: 0.55, metalness: 0.16 });
    // West gallery deck (x ∈ [-32, -26], z ∈ [-20, 20])
    ctx.box(-29, tierY - slabH, 0, GALLERY_D, slabH, 40, deckColor, { solid: true, roughness: 0.55, metalness: 0.16 });
    // East gallery deck (x ∈ [26, 32], z ∈ [-20, 20])
    ctx.box(29, tierY - slabH, 0, GALLERY_D, slabH, 40, deckColor, { solid: true, roughness: 0.55, metalness: 0.16 });

    // Iconic pale cyan-blue floor slab edge beams (#9ecae0) wrapping the entire atrium
    ctx.box(0, tierY - 0.46, -20.05, 52.6, 0.5, 0.3, beamColor, { roughness: 0.45, metalness: 0.28 });
    ctx.box(-26.05, tierY - 0.46, 0, 0.3, 0.5, 40.3, beamColor, { roughness: 0.45, metalness: 0.28 });
    ctx.box(26.05, tierY - 0.46, 0, 0.3, 0.5, 40.3, beamColor, { roughness: 0.45, metalness: 0.28 });

    // Subtle darker cyan underside shadow strip
    ctx.box(0, tierY - 0.52, -20.08, 52.4, 0.08, 0.22, beamDark);
    ctx.box(-26.08, tierY - 0.52, 0, 0.22, 0.08, 40.1, beamDark);
    ctx.box(26.08, tierY - 0.52, 0, 0.22, 0.08, 40.1, beamDark);

    // Continuous crisp white vertical-picket railings (keeping North Sky-Bridge openings at x ∈ [±14.2, ±16.6] clear!)
    ctx.railing(-26.15, -20.15, -26.15, 19.8, tierY, { height: 1.08, color: railColor, postStep: 0.48, solid: true });
    ctx.railing(26.15, -20.15, 26.15, 19.8, tierY, { height: 1.08, color: railColor, postStep: 0.48, solid: true });
    ctx.railing(-26.15, -20.15, -16.6, -20.15, tierY, { height: 1.08, color: railColor, postStep: 0.48, solid: true });
    ctx.railing(-14.2, -20.15, 14.2, -20.15, tierY, { height: 1.08, color: railColor, postStep: 0.48, solid: true });
    ctx.railing(16.6, -20.15, 26.15, -20.15, tierY, { height: 1.08, color: railColor, postStep: 0.48, solid: true });
  }

  // ── 5. Recessed Dark Booth Doors with Glowing Red Numbers (1F / 2F / 3F) ──
  const northBoothLayout = [
    [-24.0, 25],
    [-19.2, 26],
    [-14.4, 27],
    [-9.6, 28], // 128 / 228 / 328 right to the left of the central board!
    [-4.8, 22],
    [0.0, 23],
    [4.8, 24],
    [9.6, 29], // 129 / 229 / 329 right to the right of the central board!
    [14.4, 30],
    [19.2, 31],
    [24.0, 32],
  ];
  const sideBoothZs = [-16, -11, -6, -1, 4, 9, 14]; // 7 bays per side -> 131..137 on West, 138..144 on East

  for (let tier = 1; tier <= 3; tier++) {
    const ty = (tier - 1) * TIER_H;
    // North wall booths (rotY = 0 faces south into atrium)
    for (const [bx, suffix] of northBoothLayout) {
      addBoothDoor(bx, ty, zMin + 0.02, 0, tier * 100 + suffix);
    }
    // West wall booths (rotY = Math.PI / 2 faces east): 131..137, 231..237, 331..337
    sideBoothZs.forEach((bz, idx) => {
      addBoothDoor(xMin + 0.02, ty, bz, Math.PI / 2, tier * 100 + 31 + idx);
    });
    // East wall booths (rotY = -Math.PI / 2 faces west): 138..144, 238..244, 338..344
    sideBoothZs.forEach((bz, idx) => {
      addBoothDoor(xMax - 0.02, ty, bz, -Math.PI / 2, tier * 100 + 38 + idx);
    });
  }

  // ── 6. Iconic Central Monumental Structure (Double-Sided Tower) ────────────
  // Freestanding at x ∈ [-7.2, 7.2], z ∈ [-10.5, -5.5], height = 12.4 m
  const monoZ = -8.0;
  const monoW = 14.4;
  const monoH = 12.4;
  const monoD = 5.0;
  // Main solid structural housing in heavy silver-gray metallic frame
  ctx.box(0, 0, monoZ, monoW, monoH, monoD, '#879aa8', { solid: true, roughness: 0.5, metalness: 0.34 });
  // Top crown cap & darker recessed side panels
  ctx.box(0, monoH, monoZ, monoW + 0.45, 0.36, monoD + 0.45, '#768997', { roughness: 0.48, metalness: 0.36 });
  ctx.box(0, 0, monoZ, monoW + 0.36, 0.42, monoD + 0.36, '#5c6f7d', { roughness: 0.55, metalness: 0.32 });
  for (const side of [-1, 1]) {
    ctx.box(side * (monoW / 2 + 0.05), 0.5, monoZ, 0.14, monoH - 1.0, monoD - 0.9, '#394c5c', { roughness: 0.6, metalness: 0.28 });
    // Vertical pale cyan-blue side trim strips
    ctx.box(side * (monoW / 2 + 0.08), 0.4, monoZ - 1.8, 0.12, monoH - 0.8, 0.24, beamColor);
    ctx.box(side * (monoW / 2 + 0.08), 0.4, monoZ + 1.8, 0.12, monoH - 0.8, 0.24, beamColor);
  }

  // SOUTH FACE (z = -5.45, facing south toward entrance): 3-Block Red/Black 101–350 Solo Rank Status Board!
  const statusTex = makeStatusBoardTexture();
  if (statusTex) {
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(13.4, 11.4),
      new THREE.MeshBasicMaterial({ map: statusTex, toneMapped: false }),
    );
    board.position.set(0, 6.25, monoZ + monoD / 2 + 0.06);
    board.rotation.y = 0;
    ctx.root.add(board);
  }

  // NORTH FACE (z = -10.55, facing north toward spectator sofas): Ep 20 Dual-Tier Live Broadcast Screen (緑川 / 空閑)!
  const broadcastTex = makeBroadcastScreenTexture();
  if (broadcastTex) {
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(13.4, 11.4),
      new THREE.MeshBasicMaterial({ map: broadcastTex, toneMapped: false }),
    );
    screen.position.set(0, 6.25, monoZ - monoD / 2 - 0.06);
    screen.rotation.y = Math.PI;
    ctx.root.add(screen);
  }

  // ── 7. Northern Spectator Broadcast Court (3 Rows of Charcoal Leather Sofas) ─
  // Located north of the monolith (z ∈ [-19.5, -10.6]), facing SOUTH (+Z, yaw = 0) at the Broadcast Screen!
  ctx.box(0, 0.006, -15.3, 13.8, 0.014, 8.8, '#8397a4', { roughness: 0.65 });
  const sofaRowZs = [-13.4, -16.0, -18.6];
  const sofaCols = [-3.6, 0, 3.6];
  sofaRowZs.forEach((sz, rIdx) => {
    sofaCols.forEach((sx, cIdx) => {
      ctx.seat(sx, 0, sz, 0, {
        name: `轉播觀戰皮沙發 ${rIdx + 1}-${cIdx + 1}`,
        color: '#2d333b',
        backColor: '#21262d',
        width: 2.5,
        depth: 0.9,
        exitOffset: { x: 0, z: 1.22 },
      });
      // Dark maroon-brown side accent trim panels matching bottom corners of 個人牌位站室2.jpg
      for (const armSide of [-1, 1]) {
        ctx.box(sx + armSide * 1.28, 0, sz - 0.04, 0.08, 0.56, 0.86, '#4a262c', { roughness: 0.7 });
      }
    });
  });

  // ── 8. Symmetric Light Cyan-Blue Steel Switchback Staircases + X-Bracing ───
  // Both sides connect y = 0 -> 2.1 -> 4.2 (2F Gallery) -> 6.3 -> 8.4 (3F Gallery)
  for (const side of [-1, 1]) {
    const innerX = side * 9.8;
    const outerX = side * 14.2;
    const midCenterX = side * 8.8; // spans [7.8, 9.8] on right / [-9.8, -7.8] on left (w = 2.0)
    const upperCenterX = side * 15.4; // spans [14.2, 16.6] on right / [-16.6, -14.2] on left (w = 2.4)
    const frontZ = -7.8; // width 2.0 -> z ∈ [-8.8, -6.8]
    const backZ = -10.2; // width 2.0 -> z ∈ [-11.2, -9.2]
    const stairRun = 4.4; // 9 steps -> stepH = 0.2333 m <= 0.24 m, stepD = 0.489 m

    // Flight 1A: y = 0 -> 2.1 (climbs INWARD toward central monolith)
    ctx.stairs({
      x: outerX,
      y0: 0,
      z: frontZ,
      width: 2.0,
      rise: 2.1,
      run: stairRun,
      dirX: -side,
      dirZ: 0,
      color: '#8ec0da',
      treadColor: '#d0e2ec',
      stringerColor: '#76adc9',
      rails: true,
    });

    // Mid-Landing 1.5F (y = 2.1)
    ctx.box(midCenterX, 1.84, -9.0, 2.0, 0.26, 4.4, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(midCenterX, 2.09, -9.0, 1.94, 0.02, 4.34, '#c9dce6', { roughness: 0.55 });
    // Mid-Landing 1.5F Railings (keep outer edge at x = innerX open for Flight 1A & 1B)
    ctx.railing(side * 7.85, -6.85, side * 9.75, -6.85, 2.1, { height: 1.05, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 7.85, -11.15, side * 9.75, -11.15, 2.1, { height: 1.05, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 7.85, -11.15, side * 7.85, -6.85, 2.1, { height: 1.05, color: railColor, postStep: 0.45, solid: true });

    // Flight 1B: y = 2.1 -> 4.2 (climbs OUTWARD to 2F Upper Landing)
    ctx.stairs({
      x: innerX,
      y0: 2.1,
      z: backZ,
      width: 2.0,
      rise: 2.1,
      run: stairRun,
      dirX: side,
      dirZ: 0,
      color: '#8ec0da',
      treadColor: '#d0e2ec',
      stringerColor: '#76adc9',
      rails: true,
    });

    // 2F Upper Landing (y = 4.2) & 2F North Sky-Bridge connecting seamlessly into 2F North Gallery
    ctx.box(upperCenterX, 3.92, -9.1, 2.4, 0.28, 4.6, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(upperCenterX, 4.19, -9.1, 2.34, 0.02, 4.54, '#c9dce6', { roughness: 0.55 });
    ctx.railing(side * 16.52, -11.38, side * 16.52, -6.85, 4.2, { height: 1.08, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 16.52, -6.85, side * 14.25, -6.85, 4.2, { height: 1.08, color: railColor, postStep: 0.45, solid: true });

    ctx.box(upperCenterX, 3.92, -15.7, 2.4, 0.28, 8.6, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(upperCenterX, 4.19, -15.7, 2.34, 0.02, 8.56, '#c9dce6', { roughness: 0.55 });
    ctx.railing(side * 16.52, -20.1, side * 16.52, -11.38, 4.2, { height: 1.08, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 14.28, -20.1, side * 14.28, -11.38, 4.2, { height: 1.08, color: railColor, postStep: 0.45, solid: true });

    // Flight 2A: y = 4.2 -> 6.3 (climbs INWARD toward central monolith)
    ctx.stairs({
      x: outerX,
      y0: 4.2,
      z: frontZ,
      width: 2.0,
      rise: 2.1,
      run: stairRun,
      dirX: -side,
      dirZ: 0,
      color: '#8ec0da',
      treadColor: '#d0e2ec',
      stringerColor: '#76adc9',
      rails: true,
    });

    // Mid-Landing 2.5F (y = 6.3)
    ctx.box(midCenterX, 6.04, -9.0, 2.0, 0.26, 4.4, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(midCenterX, 6.29, -9.0, 1.94, 0.02, 4.34, '#c9dce6', { roughness: 0.55 });
    ctx.railing(side * 7.85, -6.85, side * 9.75, -6.85, 6.3, { height: 1.05, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 7.85, -11.15, side * 9.75, -11.15, 6.3, { height: 1.05, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 7.85, -11.15, side * 7.85, -6.85, 6.3, { height: 1.05, color: railColor, postStep: 0.45, solid: true });

    // Flight 2B: y = 6.3 -> 8.4 (climbs OUTWARD to 3F Upper Landing)
    ctx.stairs({
      x: innerX,
      y0: 6.3,
      z: backZ,
      width: 2.0,
      rise: 2.1,
      run: stairRun,
      dirX: side,
      dirZ: 0,
      color: '#8ec0da',
      treadColor: '#d0e2ec',
      stringerColor: '#76adc9',
      rails: true,
    });

    // 3F Upper Landing (y = 8.4) & 3F North Sky-Bridge connecting seamlessly into 3F North Gallery
    ctx.box(upperCenterX, 8.12, -9.1, 2.4, 0.28, 4.6, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(upperCenterX, 8.39, -9.1, 2.34, 0.02, 4.54, '#c9dce6', { roughness: 0.55 });
    ctx.railing(side * 16.52, -11.38, side * 16.52, -6.85, 8.4, { height: 1.08, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 16.52, -6.85, side * 14.28, -6.85, 8.4, { height: 1.08, color: railColor, postStep: 0.45, solid: true });
    // Guard the inner-south half of 3F landing (Flight 2B arrives on inner-north z ∈ [-11.2, -9.2])
    ctx.railing(side * 14.28, -9.05, side * 14.28, -6.85, 8.4, { height: 1.08, color: railColor, postStep: 0.45, solid: true });

    ctx.box(upperCenterX, 8.12, -15.7, 2.4, 0.28, 8.6, '#9ecae0', { solid: true, roughness: 0.5, metalness: 0.26 });
    ctx.box(upperCenterX, 8.39, -15.7, 2.34, 0.02, 8.56, '#c9dce6', { roughness: 0.55 });
    ctx.railing(side * 16.52, -20.1, side * 16.52, -11.38, 8.4, { height: 1.08, color: railColor, postStep: 0.45, solid: true });
    ctx.railing(side * 14.28, -20.1, side * 14.28, -11.38, 8.4, { height: 1.08, color: railColor, postStep: 0.45, solid: true });

    // Iconic Cyan-Blue Steel Truss Columns & X-Braced Cross-Struts Under Landings (matching 個人牌位站室1 & 2)
    // 1) Mid-Landing Truss Tower (x = 7.9 .. 9.7, directly flanking the central board!)
    for (const px of [side * 7.92, side * 9.68]) {
      for (const pz of [-6.95, -11.05]) {
        ctx.box(px, 0, pz, 0.16, 6.1, 0.16, '#87bbd6', { roughness: 0.44, metalness: 0.42 });
      }
    }
    // Visible X-bracing on both South (z = -6.95) and North (z = -11.05) faces of the Mid-Landing truss!
    for (const tz of [-6.95, -11.05]) {
      addXBraceXY(side * 7.92, side * 9.68, 0.15, 1.85, tz, 0.06);
      addXBraceXY(side * 7.92, side * 9.68, 2.15, 4.15, tz, 0.06);
      addXBraceXY(side * 7.92, side * 9.68, 4.2, 6.04, tz, 0.06);
    }

    // 2) Upper Landing & Sky-Bridge Truss Columns (keep ground-floor stair entry at z = -7.8 unobstructed!)
    ctx.box(side * 16.46, 0, -6.92, 0.18, 8.15, 0.18, '#87bbd6', { solid: true, roughness: 0.44, metalness: 0.42 });
    ctx.box(side * 16.46, 0, -11.28, 0.18, 8.15, 0.18, '#87bbd6', { solid: true, roughness: 0.44, metalness: 0.42 });
    ctx.box(side * 14.34, 0, -11.28, 0.18, 8.15, 0.18, '#87bbd6', { solid: true, roughness: 0.44, metalness: 0.42 });
    // X-bracing on the north face of the upper landing tower & mid-span sky-bridge support
    addXBraceXY(side * 14.34, side * 16.46, 0.15, 3.9, -11.28, 0.055);
    addXBraceXY(side * 14.34, side * 16.46, 4.25, 8.1, -11.28, 0.055);

    ctx.box(side * 16.46, 0, -15.7, 0.18, 8.15, 0.18, '#87bbd6', { solid: true, roughness: 0.44, metalness: 0.42 });
    ctx.box(side * 14.34, 0, -15.7, 0.18, 8.15, 0.18, '#87bbd6', { solid: true, roughness: 0.44, metalness: 0.42 });
    addXBraceXY(side * 14.34, side * 16.46, 0.15, 3.9, -15.7, 0.055);
    addXBraceXY(side * 14.34, side * 16.46, 4.25, 8.1, -15.7, 0.055);
  }

  // ── 9. Main BORDER Elevator Bay (Centered on South Wall z = 20, Facing North) ──
  const elevator = ctx.elevatorBay({ x: 0, y: 0, z: zMax, facingYaw: 0 });

  // ── 10. Interactive Terminals & Atrium Waiting Benches ─────────────────────
  // Two SIM-01 Solo Rank Simulation Training Terminals right beside the West & East 1F booths
  ctx.consoleDesk(-27.2, 0, -6.0, Math.PI / 2, {
    name: 'SIM-01 個人排名模擬訓練終端（西側隔間）',
    kind: 'training',
    color: '#1f3344',
    accent: '#e35c6b',
    text: '啟動 SIM-01 個人排名戰虛擬訓練空間，進入天藍色網格戰場進行模擬對戰與武器實測。',
  });
  ctx.sign(-27.2, 2.8, -6.0, 2.8, 0.65, Math.PI / 2, 'SIM-01 TRAINING', '個人排名模擬戰入口', '#e35c6b', '#142230');

  ctx.consoleDesk(27.2, 0, -6.0, -Math.PI / 2, {
    name: 'SIM-01 個人排名模擬訓練終端（東側隔間）',
    kind: 'training',
    color: '#1f3344',
    accent: '#e35c6b',
    text: '啟動 SIM-01 個人排名戰虛擬訓練空間，選擇單人排名模擬關卡進行實戰演練。',
  });
  ctx.sign(27.2, 2.8, -6.0, 2.8, 0.65, -Math.PI / 2, 'SIM-01 TRAINING', '個人排名模擬戰入口', '#e35c6b', '#142230');

  // Loadout & Directory terminals flanking the South elevator arrival plaza (facing south toward arrivals)
  ctx.consoleDesk(-6.4, 0, 14.2, 0, {
    name: '裝備配裝終端（個人排名戰專用）',
    kind: 'loadout',
    color: '#1e3242',
    accent: '#55e9ed',
    text: '檢視與切換主副手觸發器配置，在進入個人排名模擬戰前完成配裝調整。',
  });
  ctx.consoleDesk(6.4, 0, 14.2, 0, {
    name: '個人排名戰大廳導覽終端',
    kind: 'directory',
    color: '#1e3242',
    accent: '#9ecae0',
    text: '2F C 級個人排名戰大廳：正前方為 101–350 號三區紅黑狀態看板，看板背面設有實況轉播大螢幕與皮質觀戰席；左右雙側折返鋼梯可直上 2 樓與 3 樓訓練隔間廊道。',
  });

  // Flanking south atrium spectator waiting benches (well clear of central sightline & elevator)
  ctx.seat(-18.5, 0, 10.0, Math.PI / 2, {
    name: '西側中庭待機長椅',
    color: '#2e3c48',
    backColor: '#212d37',
    width: 2.8,
    depth: 0.85,
    exitOffset: { x: 0, z: 1.25 },
  });
  ctx.seat(18.5, 0, 10.0, -Math.PI / 2, {
    name: '東側中庭待機長椅',
    color: '#2e3c48',
    backColor: '#212d37',
    width: 2.8,
    depth: 0.85,
    exitOffset: { x: 0, z: 1.25 },
  });

  // ── 11. Map Zones & Finalize ───────────────────────────────────────────────
  ctx.addZone(-10, 10, 11, 20, '南側電梯到達區', '#3a788f');
  ctx.addZone(-25, 25, -11, 11, '中央排名戰挑空中庭', '#4f6d82');
  ctx.addZone(-7.5, 7.5, -10.8, -5.2, '中央看板＆轉播塔', '#b54a58');
  ctx.addZone(-10, 10, -20, -10.8, '北側實況轉播觀戰區', '#2f4556');
  ctx.addZone(-32, -26, -20, 20, '西側三層個人戰隔間', '#344c61');
  ctx.addZone(26, 32, -20, 20, '東側三層個人戰隔間', '#344c61');
  ctx.addZone(-32, 32, -26, -20, '北側三層個人戰隔間', '#344c61');

  const mapBounds = { xMin: -34, xMax: 34, zMin: -28, zMax: 26 };

  return ctx.finalize({
    spawn: elevator.spawn,
    extras: {
      elevatorSpawn: elevator.spawn,
      elevatorOutside: elevator.outside,
    },
    mapBounds,
  });
}
