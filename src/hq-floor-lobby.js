import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

function makeLobbyFloorTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Polished dark slate architectural tiles with subtle specular variation
      ctx.fillStyle = '#1f2d3a';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const alt = (i + j) % 2 === 0;
          ctx.fillStyle = alt ? '#233342' : '#1d2b38';
          ctx.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
          // Subtle inner bevel highlight
          ctx.strokeStyle = 'rgba(130, 185, 205, 0.08)';
          ctx.lineWidth = 1;
          ctx.strokeRect(i * cw + 5, j * ch + 5, cw - 10, ch - 10);
        }
      }
      ctx.strokeStyle = '#121c25';
      ctx.lineWidth = 3;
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
    { repeatX: 11, repeatY: 9 },
  );
}

function makeSkyGalleryGlassTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9cd9f2');
    grad.addColorStop(0.45, '#c7eefb');
    grad.addColorStop(0.72, '#e2f7ff');
    grad.addColorStop(0.78, '#b5d6e4');
    grad.addColorStop(1, '#85adc0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle soft anime sky clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(w * 0.3, h * 0.28, 72, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.72, h * 0.42, 85, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faint distant Mikado City skyline silhouette near lower glass band
    ctx.fillStyle = 'rgba(72, 108, 128, 0.25)';
    const towers = [
      [10, 0.72, 34, 0.28],
      [52, 0.66, 28, 0.34],
      [88, 0.75, 42, 0.25],
      [140, 0.62, 36, 0.38],
      [186, 0.71, 56, 0.29],
    ];
    for (const [bx, by, bw, bh] of towers) {
      ctx.fillRect(bx, h * by, bw, h * bh);
    }

    // Diagonal glass reflection streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.18);
    ctx.lineTo(w, h * 0.04);
    ctx.moveTo(0, h * 0.56);
    ctx.lineTo(w, h * 0.38);
    ctx.stroke();

    // Horizontal architectural transom lines
    ctx.fillStyle = '#385266';
    for (const ry of [0.25, 0.5, 0.75]) {
      ctx.fillRect(0, h * ry - 4, w, 8);
    }
  });
}

function makeFloorDirectoryTexture() {
  return makeCanvasTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#0c1c2a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#55e9ed';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = '#153146';
    ctx.fillRect(20, 20, w - 40, 84);
    ctx.fillStyle = '#dffbff';
    ctx.font = '700 36px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER HEADQUARTERS  ·  全 14 層電梯總覽', 44, 62);

    const leftCol = [
      [' RF', '頂樓迎擊觀景平台', '#7cd6ff'],
      ['57F', '司令本部（中央指揮室）', '#4ae6ee'],
      ['20F', '幹部會議室＆立體投影廳', '#4dc9e6'],
      ['15F', '遠征選拔閉鎖試驗艙＆監控廳', '#6be3c5'],
      ['12F', '觸發器開發室＆近界民訊問室', '#b9e84a'],
      [' 8F', '入隊典禮大講堂＆記者會見場', '#e0a958'],
      [' 7F', '大型實體射擊訓練場', '#8697e8'],
    ];
    const rightCol = [
      [' 6F', '醫務病房＆A 級豪華作戰室', '#7cd96e'],
      [' 5F', '交誼食堂＆部隊作戰室', '#6bc4a2'],
      [' 3F', '觀戰廳＆實況解說室＋訓練室', '#59a6ff'],
      [' 2F', 'C 級個人排名戰大廳（SIM-01）', '#e36474'],
      [' 1F', '總部入口大廳（目前樓層）', '#55e9ed'],
      [' B2', '地下遠征艇格納庫', '#e6d672'],
      [' B3', '母觸發器安置室＆三離子制御室', '#c4f24b'],
    ];

    const colW = 468;
    const drawColumn = (rows, x0) => {
      rows.forEach(([floor, label, accent], idx) => {
        const y = 148 + idx * 68;
        const isCurrent = floor.trim() === '1F';
        ctx.fillStyle = isCurrent
          ? 'rgba(85, 233, 237, 0.2)'
          : idx % 2 === 0
            ? '#112636'
            : '#0e2130';
        ctx.fillRect(x0, y - 26, colW, 54);
        ctx.fillStyle = accent;
        ctx.fillRect(x0, y - 26, 8, 54);
        ctx.font = '700 24px monospace';
        ctx.fillText(floor, x0 + 18, y + 2);
        ctx.fillStyle = isCurrent ? '#ffffff' : '#cfe6f2';
        ctx.font = '600 21px sans-serif';
        ctx.fillText(label, x0 + 82, y + 2, colW - 94);
      });
    };

    drawColumn(leftCol, 34);
    drawColumn(rightCol, 522);
  });
}

function makeMedicalPanelTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0e2430';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5ee6b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Emerald-cyan medical cross
    ctx.fillStyle = '#5ee6b8';
    ctx.fillRect(w / 2 - 26, 92, 52, 168);
    ctx.fillRect(w / 2 - 84, 150, 168, 52);

    ctx.fillStyle = '#e4fff6';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MEDICAL BAY', w / 2, 336);
    ctx.fillStyle = '#8ef5d2';
    ctx.font = '600 28px sans-serif';
    ctx.fillText('醫務站 · 三離子體檢修', w / 2, 396);
    ctx.fillStyle = '#56b599';
    ctx.font = '500 22px monospace';
    ctx.fillText('STATUS: STANDBY / READY', w / 2, 446);
  });
}

function makePlazaMedallionTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(85, 233, 237, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 210, 230, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.stroke();

    // Inner compass ticks
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
      ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(20, 48, 66, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 132);
    ctx.lineTo(cx + 112, cy);
    ctx.lineTo(cx, cy + 132);
    ctx.lineTo(cx - 112, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(85, 233, 237, 0.65)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = 'rgba(190, 248, 255, 0.78)';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER', cx, cy);
  });
}

export function buildLobbyFloor() {
  const ctx = createFloorContext({
    floorId: '1F',
    bg: '#132536',
    fog: ['#182e42', 95, 240],
    ambientColor: '#e2f4ff',
    ambientGround: '#314657',
    ambientIntensity: 1.7,
    keyColor: '#f5fbff',
    keyIntensity: 1.3,
    keyPos: [28, 65, 36],
    fillColor: '#90d8f2',
    fillIntensity: 0.75,
    fillPos: [-34, 48, -32],
  });

  const H = 11.0;
  const xMin = -22;
  const xMax = 22;
  const zMin = -24;
  const zMax = 12.4;

  // Materials
  const floorTex = makeLobbyFloorTexture();
  const floorMat = floorTex
    ? ctx.mat('#ffffff', { map: floorTex, roughness: 0.42, metalness: 0.25 })
    : ctx.mat('#21303d', { roughness: 0.45, metalness: 0.25 });

  const wallPanelTex = makePanelTexture({
    base: '#c5d1ce',
    seam: '#93a3a0',
    cols: 8,
    rows: 4,
    bandY: 0.56,
    bandH: 0.1,
    bandColor: '#243559',
    rivets: true,
  });
  if (wallPanelTex) {
    wallPanelTex.wrapS = THREE.RepeatWrapping;
    wallPanelTex.wrapT = THREE.RepeatWrapping;
    wallPanelTex.repeat.set(4, 2);
  }
  const wallMat = wallPanelTex
    ? ctx.mat('#ffffff', { map: wallPanelTex, roughness: 0.68, metalness: 0.18 })
    : ctx.mat('#c5d1ce', { roughness: 0.68, metalness: 0.18 });

  const glassTex = makeSkyGalleryGlassTexture();
  const glassMat = glassTex
    ? ctx.mat('#ffffff', { map: glassTex, basic: true })
    : ctx.mat('#bae8f7', { basic: true });

  // ── 1. Polished Dark Slate Floor & Glowing Cyan Center Runway ──────────────
  ctx.box(0, -0.35, (zMin + zMax) / 2, xMax - xMin + 1.2, 0.35, zMax - zMin + 1.2, floorMat, { solid: true });

  // Central smooth slate walkway inlaid straight from return portal (z=10) to elevator bank (z=-23.5)
  ctx.box(0, 0.005, -6.5, 6.4, 0.015, 33.4, '#2a3d4f', { roughness: 0.32, metalness: 0.32 });
  // Glowing cyan runway rails flanking the central axis
  for (const side of [-1, 1]) {
    ctx.box(side * 3.15, 0.012, -6.5, 0.14, 0.016, 33.2, '#55e9ed', { basic: true });
    ctx.box(side * 3.55, 0.008, -6.5, 0.35, 0.014, 33.2, '#162532', { roughness: 0.5, metalness: 0.4 });
  }
  // Directional runway cross-bars leading north toward the elevators
  const pulseBars = [];
  for (const bz of [6, 0, -13, -18, -21.5]) {
    const barMat = new THREE.MeshBasicMaterial({ color: '#55e9ed', transparent: true, opacity: 0.8, toneMapped: false });
    const bar = ctx.box(0, 0.014, bz, 4.6, 0.012, 0.12, barMat);
    if (bar) pulseBars.push({ mat: barMat, phase: bz * 0.25 });
  }

  // Central inlaid BORDER plaza medallion flush with floor at (0, 0.02, -6.5)
  const medTex = makePlazaMedallionTexture();
  if (medTex) {
    const med = new THREE.Mesh(
      new THREE.CircleGeometry(3.0, 48),
      new THREE.MeshBasicMaterial({ map: medTex, transparent: true, toneMapped: false }),
    );
    med.rotation.x = -Math.PI / 2;
    med.position.set(0, 0.024, -6.5);
    ctx.root.add(med);
  }

  // ── 2. Ceiling, Coffered Ribs & Overhead Skylights ─────────────────────────
  ctx.box(0, H, (zMin + zMax) / 2, xMax - xMin + 1.2, 0.4, zMax - zMin + 1.2, '#1a2c3b', { solid: true });
  // Central skylight spine running north-south
  ctx.box(0, H - 0.06, -6.0, 7.6, 0.06, 33.6, '#d9f6ff', { basic: true });
  for (const side of [-1, 1]) {
    ctx.box(side * 4.2, H - 0.55, -6.0, 0.7, 0.55, 36.2, '#2d4558', { roughness: 0.5, metalness: 0.35 });
    ctx.box(side * 13.5, H - 0.06, -6.0, 4.8, 0.05, 31.0, '#c6ecfa', { basic: true });
  }
  // Transverse structural ceiling ribs aligned with east/west gallery columns
  const bayZs = [-20, -13, -6, 1, 8];
  for (const bz of bayZs) {
    ctx.box(0, H - 0.72, bz, xMax - xMin, 0.72, 0.85, '#334c60', { roughness: 0.52, metalness: 0.34 });
    ctx.box(0, H - 0.78, bz, 7.4, 0.08, 0.16, '#55e9ed', { basic: true });
  }

  // ── 3. South Wall Behind Return-to-City Portal (z = 12.4) ──────────────────
  // Keep x ∈ [-7, 7], z ∈ [8, 12] completely clear for hq-portals.js (door at z = 11.75, trigger at z = 10)
  ctx.box(0, 0, zMax + 0.3, xMax - xMin + 1.0, H, 0.6, wallMat, { solid: true });
  // Dark navy lower dado & flanking framing pillars well outside x ∈ [-7, 7]
  for (const side of [-1, 1]) {
    ctx.box(side * 14.8, 0, zMax - 0.08, 14.2, 1.45, 0.22, '#1e3042', { roughness: 0.55, metalness: 0.35 });
    ctx.box(side * 14.8, 5.9, zMax - 0.08, 14.2, 0.55, 0.18, '#243559', { roughness: 0.52, metalness: 0.35 });
    ctx.box(side * 7.8, 0, zMax - 0.28, 1.1, H, 0.7, '#30485c', { solid: true, roughness: 0.52, metalness: 0.35 });
    ctx.box(side * 15.2, 0, zMax - 0.28, 1.0, H, 0.65, '#30485c', { solid: true, roughness: 0.52, metalness: 0.35 });
  }
  // Upper transom beam over the south portal
  ctx.box(0, 8.2, zMax - 0.18, 15.0, 0.45, 0.35, '#25394d', { roughness: 0.5, metalness: 0.38 });
  ctx.box(0, 8.12, zMax - 0.34, 13.6, 0.1, 0.08, '#55e9ed', { basic: true });

  // ── 4. East & West Sky-Lit Glass Gallery Walls (S1E38 Aesthetic) ───────────
  for (const side of [-1, 1]) {
    const wx = side * xMax;
    const inward = -side;
    // Solid backing perimeter collider wall
    ctx.box(wx + side * 0.35, 0, (zMin + zMax) / 2, 0.7, H, zMax - zMin + 0.8, '#203344', { solid: true });

    // Lower solid dado plinth beneath the tall glass bays (y = 0 .. 1.65)
    ctx.box(wx + inward * 0.2, 0, (zMin + zMax) / 2, 0.42, 1.65, zMax - zMin, '#223548', { solid: true, roughness: 0.55, metalness: 0.32 });
    // Sill ledge & brushed metallic rail
    ctx.box(wx + inward * 0.34, 1.62, (zMin + zMax) / 2, 0.52, 0.12, zMax - zMin, '#88a8b8', { roughness: 0.4, metalness: 0.45 });
    // Upper cornice band above the glass (y = 9.45 .. H)
    ctx.box(wx + inward * 0.22, 9.45, (zMin + zMax) / 2, 0.48, H - 9.45, zMax - zMin, '#2c4356', { roughness: 0.55, metalness: 0.32 });
    ctx.box(wx + inward * 0.46, 9.4, (zMin + zMax) / 2, 0.08, 0.1, zMax - zMin, '#55e9ed', { basic: true });

    // Tall floor-to-ceiling sky-lit glass gallery panes between structural columns
    const paneCenters = [-16.5, -9.5, -2.5, 4.5];
    for (const pz of paneCenters) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7.7), glassMat);
      pane.position.set(wx + inward * 0.08, 5.55, pz);
      pane.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      ctx.root.add(pane);
      // Center vertical mullion dividing each bay into twin tall panes
      ctx.box(wx + inward * 0.14, 1.7, pz, 0.16, 7.75, 0.18, '#365064', { roughness: 0.48, metalness: 0.4 });
    }

    // Solid modular metallic corner bays near north (z = -24..-20) and south (z = 8..12.4)
    ctx.box(wx + inward * 0.16, 1.65, -22.0, 0.32, 7.8, 4.0, wallMat);
    ctx.box(wx + inward * 0.16, 1.65, 10.2, 0.32, 7.8, 4.4, wallMat);

    // Thick slate-teal architectural columns framing every gallery bay
    for (const cz of bayZs) {
      ctx.box(wx + inward * 0.65, 0, cz, 1.3, H, 1.15, '#324b5f', { solid: true, roughness: 0.54, metalness: 0.32 });
      // Inner chamfered accent rib & cyan vertical light strip
      ctx.box(wx + inward * 1.32, 0.3, cz, 0.12, H - 0.9, 0.52, '#49677d', { roughness: 0.45, metalness: 0.4 });
      ctx.box(wx + inward * 1.39, 1.8, cz, 0.05, 7.4, 0.08, '#55e9ed', { basic: true });
    }
  }

  // ── 5. North Wall & Main BORDER 3-Shaft Elevator Bank (z = -24) ────────────
  // Leave center opening x ∈ [-2.3, 2.3], y ∈ [0, 4.1] completely clear for the active elevator bay!
  ctx.box(-12.15, 0, zMin - 0.3, 19.7, H, 0.6, wallMat, { solid: true });
  ctx.box(12.15, 0, zMin - 0.3, 19.7, H, 0.6, wallMat, { solid: true });
  ctx.box(0, 4.1, zMin - 0.3, 4.8, H - 4.1, 0.6, wallMat, { solid: true });

  // Architectural dark-slate elevator bank surround panel spanning all 3 shafts (x ∈ [-11, 11])
  ctx.box(-6.65, 0, zMin + 0.06, 8.7, 4.5, 0.14, '#1b2e3f', { roughness: 0.5, metalness: 0.4 });
  ctx.box(6.65, 0, zMin + 0.06, 8.7, 4.5, 0.14, '#1b2e3f', { roughness: 0.5, metalness: 0.4 });
  ctx.box(0, 4.1, zMin + 0.08, 22.4, 0.5, 0.24, '#243a4f', { roughness: 0.48, metalness: 0.42 });
  ctx.box(0, 4.46, zMin + 0.2, 22.0, 0.09, 0.08, '#55e9ed', { basic: true });

  // Active central elevator bay (cab sits behind z = -24, opens south into lobby!)
  const elevator = ctx.elevatorBay({ x: 0, y: 0, z: zMin, facingYaw: Math.PI });

  // Flanking decorative closed elevator shafts at x = -7 and x = +7
  for (const [shaftX, code, label] of [
    [-7, 'SHAFT-01', 'A 級＆幹部專用（待機）'],
    [7, 'SHAFT-03', '訓練＆格納庫聯絡（待機）'],
  ]) {
    // Frame piers & header
    for (const s of [-1, 1]) {
      ctx.box(shaftX + s * 1.85, 0, zMin + 0.18, 0.68, 3.9, 0.36, '#182b3b', { roughness: 0.48, metalness: 0.45 });
      ctx.box(shaftX + s * 1.54, 0.2, zMin + 0.38, 0.08, 3.2, 0.05, '#3b7b8f', { basic: true });
    }
    ctx.box(shaftX, 3.0, zMin + 0.18, 4.38, 0.95, 0.36, '#142534', { roughness: 0.5, metalness: 0.42 });
    // Closed brushed-steel double doors with central seam
    ctx.box(shaftX - 0.76, 0, zMin + 0.08, 1.48, 3.0, 0.12, '#354f63', { roughness: 0.4, metalness: 0.52 });
    ctx.box(shaftX + 0.76, 0, zMin + 0.08, 1.48, 3.0, 0.12, '#354f63', { roughness: 0.4, metalness: 0.52 });
    ctx.box(shaftX, 0.1, zMin + 0.15, 0.04, 2.85, 0.04, '#101d28');
    // Illuminated shaft status sign (rotY = 0 faces +Z south into lobby)
    ctx.sign(shaftX, 3.48, zMin + 0.4, 3.4, 0.72, 0, `ELEVATOR · ${code}`, label, '#7fc2d4', '#0b1c2a');
    // Wall call-button plate
    ctx.box(shaftX + 1.9, 1.08, zMin + 0.38, 0.26, 0.48, 0.08, '#0f202e', { metalness: 0.5 });
    ctx.box(shaftX + 1.9, 1.24, zMin + 0.43, 0.1, 0.1, 0.03, '#4699ad', { basic: true });
  }

  // Tall sculptural framing pylons flanking the 3-shaft elevator bank at x = ±11.6
  for (const side of [-1, 1]) {
    ctx.box(side * 11.6, 0, zMin + 0.45, 1.2, H, 0.95, '#2b4254', { solid: true, roughness: 0.5, metalness: 0.36 });
    ctx.box(side * 11.6, 0.4, zMin + 0.95, 0.12, H - 1.2, 0.06, '#55e9ed', { basic: true });
  }

  // Large glowing circular BORDER emblem mounted high above the elevator bank
  ctx.box(0, 5.0, zMin + 0.14, 16.0, 5.2, 0.22, '#1a2e40', { roughness: 0.55, metalness: 0.35 });
  ctx.box(0, 7.55, zMin + 0.27, 15.2, 0.08, 0.06, '#55e9ed', { basic: true });
  ctx.emblem(0, 7.6, zMin + 0.34, 2.45, 0);
  // Flanking horizontal directional header signs on north upper wall
  ctx.sign(-16.6, 6.2, zMin + 0.15, 7.2, 1.5, 0, 'WEST WING  ·  接待導覽', 'FLOOR DIRECTORY & VISITOR DESK', '#55e9ed', '#0d2133');
  ctx.sign(16.6, 6.2, zMin + 0.15, 7.2, 1.5, 0, 'EAST WING  ·  醫務休憩', 'MEDICAL STATION & LOUNGE', '#5ee6b8', '#0d2133');

  // ── 6. West Wing: Reception Counter, Floor Directory & Waiting Lounge ──────
  // Keep x ∈ [-6, 6] 100% clear! All furniture stays at |x| >= 8.2.
  // Reception counter (L-shaped modern BORDER desk at x = -13.5..-10.8, z = -14..-6.5)
  ctx.box(-12.4, 0, -10.2, 1.15, 1.06, 7.6, '#d2dde2', { solid: true, roughness: 0.45, metalness: 0.25 });
  ctx.box(-11.82, 0.08, -10.2, 0.08, 0.16, 7.4, '#55e9ed', { basic: true });
  ctx.box(-12.4, 1.06, -10.2, 1.3, 0.08, 7.75, '#1e3345', { roughness: 0.38, metalness: 0.4 });
  // Return wings of reception desk
  ctx.box(-14.6, 0, -13.6, 3.6, 1.06, 0.9, '#23384a', { solid: true, roughness: 0.5, metalness: 0.35 });
  ctx.box(-14.6, 0, -6.8, 3.6, 1.06, 0.9, '#23384a', { solid: true, roughness: 0.5, metalness: 0.35 });
  // Desk dual-monitor operator stations behind the reception counter
  for (const mz of [-11.8, -8.6]) {
    ctx.box(-13.4, 0.9, mz, 0.35, 0.25, 0.9, '#172736');
    ctx.box(-13.3, 1.15, mz, 0.08, 0.46, 0.84, '#0c1b28');
    ctx.box(-13.24, 1.19, mz, 0.03, 0.38, 0.76, '#55e9ed', { basic: true });
  }
  // Free-standing illuminated BORDER Floor Directory display kiosk behind reception (facing east)
  ctx.box(-17.8, 0, -10.2, 0.55, 4.4, 6.2, '#162838', { solid: true, roughness: 0.48, metalness: 0.4 });
  const dirTex = makeFloorDirectoryTexture();
  if (dirTex) {
    const dirBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.5),
      new THREE.MeshBasicMaterial({ map: dirTex, toneMapped: false }),
    );
    dirBoard.position.set(-17.48, 2.35, -10.2);
    dirBoard.rotation.y = Math.PI / 2;
    ctx.root.add(dirBoard);
  }

  // Interactive consoles on West Wing (facing east toward central runway)
  ctx.consoleDesk(-9.0, 0, -10.8, Math.PI / 2, {
    name: '總部樓層導覽終端',
    kind: 'directory',
    color: '#1b3144',
    accent: '#55e9ed',
    text: 'BORDER 總部 1F 入口大廳。可搭乘正北方主電梯直達全 14 層設施：1F 大廳、2F C 級排名戰、3F B 級觀戰＆訓練室、5F 食堂＆作戰室、6F 醫務病房＆A 級作戰室、7F 大型射擊場、8F 入隊講堂＆記者會場、12F 開發室＆訊問室、15F 遠征閉鎖試驗艙＆監控廳、20F 幹部會議室、57F 司令本部、RF 頂樓、B2 格納庫、B3 母觸發器安置室。',
  });
  ctx.consoleDesk(-9.0, 0, -4.6, Math.PI / 2, {
    name: '入隊與設施指引終端',
    kind: 'guide',
    color: '#1b3144',
    accent: '#68e3f0',
    text: '歡迎來到 BORDER 本部。中央走廊正北為三道主電梯井；正南光幕可隨時返回三門市區。西側為綜合接待與樓層資訊區，東側設有醫務站、快速電梯呼叫終端與 1F 隊員休憩廳。',
  });

  // West Waiting Lounge (z = 1.5 .. 7.5, x = -17 .. -10)
  ctx.box(-13.6, 0.01, 4.4, 7.6, 0.015, 7.2, '#2a3d4d', { roughness: 0.78 });
  ctx.seat(-15.4, 0, 2.6, Math.PI / 2, {
    name: '西側迎賓休憩長椅 A',
    color: '#2e4557',
    backColor: '#1f3140',
    width: 2.6,
    depth: 0.82,
    exitOffset: { x: 0, z: 1.25 },
  });
  ctx.seat(-15.4, 0, 6.2, Math.PI / 2, {
    name: '西側迎賓休憩長椅 B',
    color: '#2e4557',
    backColor: '#1f3140',
    width: 2.6,
    depth: 0.82,
    exitOffset: { x: 0, z: 1.25 },
  });
  // Sleek low glass table between benches & central aisle
  ctx.box(-12.2, 0, 4.4, 1.35, 0.42, 2.6, '#1a2c3b', { solid: true, roughness: 0.45, metalness: 0.45 });
  ctx.box(-12.2, 0.42, 4.4, 1.42, 0.05, 2.68, '#7ad5e6', { transparent: true, opacity: 0.48, roughness: 0.15, metalness: 0.2 });

  // ── 7. East Wing: Medical Station, Elevator Express Terminal & 1F Kiosk ────
  // Medical triage alcove at x = 12.4..17.8, z = -14..-6.5
  ctx.box(12.4, 0, -10.2, 1.15, 1.06, 7.6, '#d8e6e4', { solid: true, roughness: 0.42, metalness: 0.22 });
  ctx.box(11.82, 0.08, -10.2, 0.08, 0.16, 7.4, '#5ee6b8', { basic: true });
  ctx.box(12.4, 1.06, -10.2, 1.3, 0.08, 7.75, '#1d363c', { roughness: 0.38, metalness: 0.38 });
  ctx.box(14.6, 0, -13.6, 3.6, 1.06, 0.9, '#223b42', { solid: true, roughness: 0.5, metalness: 0.32 });
  ctx.box(14.6, 0, -6.8, 3.6, 1.06, 0.9, '#223b42', { solid: true, roughness: 0.5, metalness: 0.32 });

  // Illuminated Medical Status Wall behind East triage counter (facing west)
  ctx.box(17.8, 0, -10.2, 0.55, 4.4, 5.2, '#132830', { solid: true, roughness: 0.48, metalness: 0.38 });
  const medPanelTex = makeMedicalPanelTexture();
  if (medPanelTex) {
    const medBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: medPanelTex, toneMapped: false }),
    );
    medBoard.position.set(17.48, 2.35, -10.2);
    medBoard.rotation.y = -Math.PI / 2;
    ctx.root.add(medBoard);
  }

  // Interactive consoles on East Wing (facing west toward central runway)
  ctx.consoleDesk(9.0, 0, -10.8, -Math.PI / 2, {
    name: '總部醫務與三離子檢修終端',
    kind: 'medical',
    color: '#1b353c',
    accent: '#5ee6b8',
    text: 'BORDER 1F 醫務站：可執行三離子體狀態檢查與緊急恢復作業。若剛完成模擬戰或出擊任務，建議在此整備後再返回市區。',
  });
  ctx.consoleDesk(9.0, 0, -4.6, -Math.PI / 2, {
    name: '主電梯快速調度終端',
    kind: 'elevator',
    color: '#1b3144',
    accent: '#55e9ed',
    text: '開啟 BORDER 總部垂直電梯樓層選單，直達全 14 層任務與訓練處室。',
  });

  // East Waiting Lounge (mirror of West Lounge)
  ctx.box(13.6, 0.01, 4.4, 7.6, 0.015, 7.2, '#2a3d4d', { roughness: 0.78 });
  ctx.seat(15.4, 0, 2.6, -Math.PI / 2, {
    name: '東側迎賓休憩長椅 A',
    color: '#2e4557',
    backColor: '#1f3140',
    width: 2.6,
    depth: 0.82,
    exitOffset: { x: 0, z: 1.25 },
  });
  ctx.seat(15.4, 0, 6.2, -Math.PI / 2, {
    name: '東側迎賓休憩長椅 B',
    color: '#2e4557',
    backColor: '#1f3140',
    width: 2.6,
    depth: 0.82,
    exitOffset: { x: 0, z: 1.25 },
  });
  ctx.box(12.2, 0, 4.4, 1.35, 0.42, 2.6, '#1a2c3b', { solid: true, roughness: 0.45, metalness: 0.45 });
  ctx.box(12.2, 0.42, 4.4, 1.42, 0.05, 2.68, '#7ad5e6', { transparent: true, opacity: 0.48, roughness: 0.15, metalness: 0.2 });

  // 1F Canon Rotating-Cube Convenience Kiosk Showcase (tucked cleanly in NE corner x = 16.5..20.5, z = -22..-17)
  ctx.box(18.6, 0, -21.2, 4.4, 2.6, 1.0, '#1e3446', { solid: true, roughness: 0.5, metalness: 0.35 });
  ctx.box(18.6, 0.8, -20.66, 3.8, 0.1, 0.12, '#ffd98a', { basic: true });
  ctx.box(18.6, 1.5, -20.66, 3.8, 0.1, 0.12, '#ffd98a', { basic: true });
  ctx.sign(18.6, 3.1, -20.65, 4.2, 0.78, 0, 'BORDER MART · 1F', '隊員補給便利商店', '#ffd98a', '#132433');
  ctx.objects.push({
    x: 18.6,
    y: 1.3,
    z: -20.1,
    name: 'BORDER MART 1F 隊員補給超商（點心／飲品）',
    type: 'terminal',
    kind: 'vending',
    text: '1F 旋轉方塊標誌便利商店：販售隊員常備飲品與點心。',
  });
  const cubeSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.65, 0.65),
    ctx.mat('#62eef2', { roughness: 0.25, metalness: 0.4, emissive: '#38c8d4', emissiveIntensity: 0.6 }),
  );
  cubeSign.position.set(16.0, 3.2, -20.4);
  ctx.root.add(cubeSign);

  // Architectural indoor planters framing the side aisles (well outside central x ∈ [-6, 6] & portal zone)
  for (const [px, pz] of [
    [-8.6, 8.6],
    [8.6, 8.6],
    [-14.5, -19.8],
    [14.5, -19.8],
  ]) {
    ctx.box(px, 0, pz, 1.45, 0.72, 1.45, '#2b4052', { solid: true, roughness: 0.52, metalness: 0.32 });
    ctx.box(px, 0.72, pz, 1.24, 0.08, 1.24, '#3a2f26');
    ctx.box(px, 0.8, pz, 0.24, 1.35, 0.24, '#5e4c3b');
    ctx.box(px, 1.8, pz, 1.15, 0.85, 1.15, '#3b7359', { roughness: 0.85 });
    ctx.box(px, 2.35, pz, 0.8, 0.55, 0.8, '#4a8a6a', { roughness: 0.85 });
  }

  // Gentle live lobby animations
  ctx.updaters.push((dt, elapsed) => {
    cubeSign.rotation.y += dt * 0.9;
    cubeSign.rotation.x = Math.sin(elapsed * 0.8) * 0.3;
    for (const item of pulseBars) {
      item.mat.opacity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 2.4 + item.phase));
    }
  });

  // ── 8. Map Zones & Finalize ────────────────────────────────────────────────
  ctx.addZone(-7, 7, 7, 12.4, '返回三門市門廊', '#48c8d8');
  ctx.addZone(-6, 6, -20, 7, '中央迎賓通道', '#2a4d63');
  ctx.addZone(-11, 11, -24, -19, '主電梯大廳', '#3b7f96');
  ctx.addZone(-22, -7, -20, 9, '西側接待＆導覽區', '#2b465c');
  ctx.addZone(7, 22, -20, 9, '東側醫務＆休憩區', '#2a524d');

  const mapBounds = { xMin: -24, xMax: 24, zMin: -30, zMax: 14 };

  return ctx.finalize({
    spawn: { x: 0, y: 0, z: 2, yaw: 0 },
    extras: {
      elevatorSpawn: elevator.spawn,
      elevatorOutside: elevator.outside,
    },
    mapBounds,
  });
}
