import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

function makeWalnutTileTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#3a2d24';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      const tones = ['#3e3026', '#382b22', '#433429', '#352820'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c) % tones.length];
          ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
          // Subtle wood-tile grain lines
          ctx.strokeStyle = 'rgba(22, 14, 9, 0.28)';
          ctx.lineWidth = 1;
          for (let g = 8; g < ch - 6; g += 11) {
            ctx.beginPath();
            ctx.moveTo(c * cw + 4, r * ch + g);
            ctx.lineTo((c + 1) * cw - 4, r * ch + g);
            ctx.stroke();
          }
        }
      }
      ctx.strokeStyle = '#251c16';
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
    { repeatX: 7, repeatY: 6 },
  );
}

function makeWoodGrainTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b9824f';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(130, 82, 42, 0.22)' : 'rgba(218, 174, 122, 0.16)';
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = 'rgba(92, 56, 28, 0.4)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}

function makeCafeteriaMenuTexture() {
  return makeCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1e1612';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d99a4e';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);

    // Header
    ctx.fillStyle = '#fff5e4';
    ctx.font = '700 34px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER 中央食堂  ·  TODAY’S MENU', 34, 44);
    ctx.fillStyle = '#f2c16b';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OPEN 07:00 – 22:00', w - 34, 44);

    ctx.strokeStyle = 'rgba(242, 193, 107, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 74);
    ctx.lineTo(w - 30, 74);
    ctx.stroke();

    const items = [
      { tag: '推薦', name: 'A級套餐・烤麻糬烏龍麵＋可樂餅', price: '¥380' },
      { tag: '人氣', name: 'A級定食・生魚片蓋飯＋麻婆豆腐', price: '¥450' },
      { tag: '限定', name: 'A級隨興炒飯', price: '¥350' },
    ];
    items.forEach((item, idx) => {
      const y = 112 + idx * 48;
      ctx.fillStyle = idx === 0 ? '#c75938' : idx === 1 ? '#2d7a78' : '#b88332';
      ctx.fillRect(34, y - 16, 68, 32);
      ctx.fillStyle = '#fff8ee';
      ctx.font = '700 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.tag, 68, y + 1);

      ctx.fillStyle = '#fff4e0';
      ctx.font = '700 29px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, 118, y + 1);

      ctx.fillStyle = '#f6c978';
      ctx.font = '700 28px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.price, w - 36, y + 1);
    });
  });
}

function makeBRankMonitorTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#091824';
    ctx.fillRect(0, 0, w, h);

    // Top broadcast bar
    ctx.fillStyle = '#15344a';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#55e9ed';
    ctx.fillRect(0, 64, w, 4);
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE  ·  B級ランク戦（B-RANK WARS）', 28, 34);
    ctx.fillStyle = '#ff6b6b';
    ctx.textAlign = 'right';
    ctx.fillText('ROUND 4  ·  28:14', w - 28, 34);

    // Left tactical map display
    ctx.strokeStyle = '#2d6882';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 92, 540, 386);
    ctx.fillStyle = '#0d2536';
    ctx.fillRect(30, 94, 536, 382);
    ctx.strokeStyle = 'rgba(85, 233, 237, 0.25)';
    for (let x = 70; x < 560; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 94);
      ctx.lineTo(x, 476);
      ctx.stroke();
    }
    for (let y = 134; y < 470; y += 44) {
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(566, y);
      ctx.stroke();
    }
    // Simulated squad dots
    const markers = [
      { x: 168, y: 230, c: '#5ef2d6' },
      { x: 210, y: 268, c: '#5ef2d6' },
      { x: 382, y: 185, c: '#ffb85c' },
      { x: 422, y: 245, c: '#ffb85c' },
      { x: 310, y: 360, c: '#ff708d' },
      { x: 356, y: 390, c: '#ff708d' },
    ];
    for (const mk of markers) {
      ctx.fillStyle = mk.c;
      ctx.beginPath();
      ctx.arc(mk.x, mk.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#9be8f2';
    ctx.font = '600 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MAP: 市街地C  ·  WEATHER: CLEAR', 44, 120);

    // Right scoreboard
    const squads = [
      { name: '玉狛第2', pts: '4 PT', color: '#5ef2d6', alive: 3 },
      { name: '諏訪隊', pts: '2 PT', color: '#ffb85c', alive: 2 },
      { name: '荒船隊', pts: '2 PT', color: '#ff708d', alive: 2 },
    ];
    squads.forEach((sq, idx) => {
      const y = 104 + idx * 124;
      ctx.fillStyle = '#11293b';
      ctx.fillRect(596, y, 400, 104);
      ctx.fillStyle = sq.color;
      ctx.fillRect(596, y, 10, 104);
      ctx.fillStyle = '#ebfaff';
      ctx.font = '700 30px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(sq.name, 624, y + 38);
      ctx.fillStyle = sq.color;
      ctx.font = '700 32px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(sq.pts, 976, y + 38);
      // Trion bars
      for (let m = 0; m < 3; m++) {
        ctx.fillStyle = m < sq.alive ? sq.color : '#294050';
        ctx.fillRect(624 + m * 114, y + 68, 98, 16);
      }
    });
  });
}

function makeVendingFrontTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d7e2e8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d364d';
    ctx.fillRect(10, 12, w - 20, 48);
    ctx.fillStyle = '#6feef5';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER DRINK', w / 2, 36);

    // Illuminated showcase window
    ctx.fillStyle = '#f2fbff';
    ctx.fillRect(16, 72, w - 32, 236);
    const palette = ['#e85d5d', '#4eb8e5', '#6bc482', '#f2b84b', '#8d7ae6', '#f2824b'];
    for (let row = 0; row < 3; row++) {
      const ry = 88 + row * 74;
      for (let col = 0; col < 5; col++) {
        ctx.fillStyle = palette[(row * 5 + col) % palette.length];
        ctx.fillRect(28 + col * 41, ry, 28, 48);
      }
      ctx.fillStyle = '#365063';
      ctx.fillRect(20, ry + 54, w - 40, 8);
    }

    // Coin/button console
    ctx.fillStyle = '#223645';
    ctx.fillRect(16, 324, w - 32, 48);
    ctx.fillStyle = '#55e9ed';
    ctx.fillRect(28, 338, 72, 20);

    // Pickup chute
    ctx.fillStyle = '#14202b';
    ctx.fillRect(24, 392, w - 48, 86);
  });
}

function makeStrategyTableTopTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6aeaf2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 16; i++) {
      const p = (i * w) / 16;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1b5d70';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0e4759';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TACTICAL PROJECTION SURFACE', w / 2, 56);
    ctx.fillText('SQUAD STRATEGY TABLE', w / 2, h - 56);
  });
}

function makeOperatorScreenTexture(label) {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0a2230';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5eeaf5';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#153f54';
    ctx.fillRect(14, 14, w - 28, 36);
    ctx.fillStyle = '#9ef7ff';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 24, 32);

    ctx.strokeStyle = 'rgba(94, 234, 245, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 74; y < h - 24; y += 28) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(w - 22, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#5eeaf5';
    for (let i = 0; i < 6; i++) {
      const bh = 36 + ((i * 29) % 92);
      ctx.fillRect(36 + i * 74, h - 28 - bh, 42, bh);
    }
  });
}

function makeStrategyBoardTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#eaf1ee';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2c4a63';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#244057';
    ctx.fillRect(24, 24, w - 48, 62);
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SQUAD TACTICS BOARD  ·  部隊作戰會議板', 44, 55);

    // Tactical arrows & formation notes
    ctx.strokeStyle = '#2d6882';
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 118, 430, 336);
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.arc(170, 240, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b7bb9';
    ctx.beginPath();
    ctx.arc(330, 320, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(285, 210, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b7bb9';
    ctx.beginPath();
    ctx.moveTo(330, 320);
    ctx.lineTo(205, 255);
    ctx.stroke();

    ctx.fillStyle = '#213647';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('1. 前衛包夾與狙擊援護線', 520, 154);
    ctx.fillText('2. 緊急脫離後立即回報戰況', 520, 218);
    ctx.fillText('3. 主副手觸發器配置檢查', 520, 282);
    ctx.fillText('4. B級排名戰賽後檢討排程', 520, 346);
    ctx.fillStyle = '#4c736b';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('OPERATOR CHECKLIST  ·  TRION SYNC READY', 520, 424);
  });
}

export function buildOpsFloor() {
  const ctx = createFloorContext({
    floorId: '5F',
    bg: '#162632',
    fog: ['#1c303e', 85, 210],
    ambientColor: '#e6f5fb',
    ambientGround: '#3d4c54',
    ambientIntensity: 1.65,
    keyColor: '#fff9ed',
    keyIntensity: 1.15,
    keyPos: [25, 35, 20],
    fillColor: '#98d6e8',
    fillIntensity: 0.65,
    fillPos: [-25, 25, -20],
  });

  const { box, mat, sign, emblem, consoleDesk, seat, slidingDoor, elevatorBay, addZone, objects, updaters, root, scene } = ctx;

  // =========================================================================
  // 1. CENTRAL BORDER MODULAR CORRIDOR (x in [-7, 7], z in [-14, 12], H = 5.6)
  //    Modeled on S3E2 11380/story_img_1.jpg
  // =========================================================================
  const CORR_H = 5.6;
  const corridorPanelTex = makePanelTexture({
    base: '#dfe6ea',
    seam: '#b3c1ca',
    cols: 8,
    rows: 2,
    bandY: 0.68,
    bandH: 0.07,
    bandColor: '#253d57',
    rivets: true,
  });
  const corridorWallMat = corridorPanelTex
    ? mat('#ffffff', { map: corridorPanelTex, roughness: 0.72, metalness: 0.16 })
    : mat('#dfe6ea', { roughness: 0.72, metalness: 0.16 });

  const elevator = elevatorBay({ x: 0, y: 0, z: 12, facingYaw: 0 });

  // Corridor floor & sleek walkway guides
  box(0, -0.25, -1, 14.3, 0.25, 26.3, '#80929f', { solid: true, roughness: 0.68, metalness: 0.18 });
  box(0, 0.004, -1, 5.4, 0.012, 24.4, '#95a7b4', { roughness: 0.62, metalness: 0.16 });
  for (const gx of [-2.85, 2.85]) {
    box(gx, 0.008, -1, 0.14, 0.012, 24.0, '#253d57', { roughness: 0.5 });
  }
  // Cross walkway guide leading toward East Cafeteria & West Strategy Room doors
  box(0, 0.006, -2, 13.6, 0.012, 3.8, '#8fa3b0', { roughness: 0.62 });
  for (const gz of [-3.95, -0.05]) {
    box(0, 0.009, gz, 13.4, 0.012, 0.1, '#4db9c9', { basic: true });
  }

  // Corridor ceiling & recessed linear ceiling lights
  box(0, CORR_H, -1, 14.3, 0.35, 26.3, '#cbd6dd', { solid: true, roughness: 0.78 });
  for (const lx of [-2.8, 0, 2.8]) {
    box(lx, CORR_H - 0.09, -1.2, 0.56, 0.09, 23.0, '#2b3e4d', { roughness: 0.6 });
    box(lx, CORR_H - 0.11, -1.2, 0.34, 0.04, 22.4, '#ecfbff', { basic: true });
  }
  for (let lz = -11.5; lz <= 9.5; lz += 4.2) {
    box(0, CORR_H - 0.14, lz, 13.4, 0.14, 0.22, '#9eb0bc', { roughness: 0.65 });
  }

  // Corridor North Wall (z = -14)
  box(0, 0, -14.15, 14.4, CORR_H, 0.3, corridorWallMat, { solid: true });
  box(0, 1.45, -13.97, 13.7, 0.36, 0.06, '#253d57', { roughness: 0.5, metalness: 0.25 });
  box(0, 0, -13.97, 13.7, 0.22, 0.08, '#2d4152', { roughness: 0.6 });
  emblem(0, 3.15, -13.92, 1.25, 0);
  sign(0, 4.92, -13.92, 7.6, 0.92, 0, 'OPS-5F  ·  交誼食堂＆部隊作戰室', '← 西側：部隊作戰室   ｜   東側：交誼食堂 →', '#6bc4a2', '#0d2233');

  // Corridor South Wall flanking the elevator bay (z = 12)
  box(-4.75, 0, 12.15, 4.8, CORR_H, 0.3, corridorWallMat, { solid: true });
  box(4.75, 0, 12.15, 4.8, CORR_H, 0.3, corridorWallMat, { solid: true });
  box(0, 4.1, 12.15, 4.8, CORR_H - 4.1, 0.3, corridorWallMat, { solid: true });
  for (const sx of [-4.75, 4.75]) {
    box(sx, 1.45, 11.97, 4.4, 0.36, 0.06, '#253d57', { roughness: 0.5, metalness: 0.25 });
    box(sx, 0, 11.97, 4.4, 0.22, 0.08, '#2d4152', { roughness: 0.6 });
  }

  // Corridor East & West Partition Walls (x = ±7) with wide sliding door openings at z = -2 (w = 3.6, h = 3.2)
  for (const side of [-1, 1]) {
    const wx = side * 7;
    const innerX = side * 6.82;
    // North of doorway: z in [-14, -3.8] => d = 10.2, cz = -8.9
    box(wx, 0, -8.9, 0.32, CORR_H, 10.2, corridorWallMat, { solid: true });
    // South of doorway: z in [-0.2, 12] => d = 12.2, cz = 5.9
    box(wx, 0, 5.9, 0.32, CORR_H, 12.2, corridorWallMat, { solid: true });
    // Header lintel above doorway: z in [-3.8, -0.2], y in [3.2, 5.6]
    box(wx, 3.2, -2, 0.32, CORR_H - 3.2, 3.6, corridorWallMat, { solid: true });

    // Continuous dark slate-blue horizontal shoulder stripe on corridor face
    box(innerX, 1.45, -8.9, 0.06, 0.36, 10.0, '#253d57', { roughness: 0.5, metalness: 0.25 });
    box(innerX, 1.45, 5.9, 0.06, 0.36, 11.8, '#253d57', { roughness: 0.5, metalness: 0.25 });
    // Baseboard trim
    box(innerX, 0, -8.9, 0.08, 0.22, 10.0, '#2d4152', { roughness: 0.6 });
    box(innerX, 0, 5.9, 0.08, 0.22, 11.8, '#2d4152', { roughness: 0.6 });

    // Modular vertical structural ribs along corridor walls
    for (const rz of [-12.5, -8.2, -4.05, 0.05, 4.4, 8.8]) {
      box(innerX, 0, rz, 0.16, CORR_H, 0.24, '#b8c7d1', { roughness: 0.6, metalness: 0.25 });
    }
    // Metallic door surround frame (sits outside [-3.8, -0.2] opening)
    box(wx, 3.16, -2, 0.42, 0.22, 4.1, '#1d3242', { roughness: 0.48, metalness: 0.42 });
    for (const dz of [-3.92, -0.08]) {
      box(wx, 0, dz, 0.42, 3.35, 0.22, '#1d3242', { roughness: 0.48, metalness: 0.42 });
    }
  }

  // East & West Automatic Sliding Doors
  slidingDoor({
    x: 7,
    y: 0,
    z: -2,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '隊員交誼食堂自動門',
    color: '#2c4659',
    accent: '#f2b866',
  });
  sign(6.78, 4.05, -2, 4.6, 0.92, -Math.PI / 2, '隊員交誼廳＆中央食堂', 'SQUAD LOUNGE & CAFETERIA', '#f2b866', '#211812');

  slidingDoor({
    x: -7,
    y: 0,
    z: -2,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '標準部隊作戰室自動門',
    color: '#244154',
    accent: '#6bc4a2',
  });
  sign(-6.78, 4.05, -2, 4.6, 0.92, Math.PI / 2, '標準部隊作戰室', 'SQUAD STRATEGY ROOM', '#6bc4a2', '#10242c');

  // =========================================================================
  // 2. EAST ROOM: SQUAD LOUNGE & CAFETERIA (x in [7, 37], z in [-14, 10], H = 6.0)
  //    Modeled on S1E39 4015/story_img_1.jpg & BBF
  // =========================================================================
  const EAST_H = 6.0;
  const walnutFloorTex = makeWalnutTileTexture();
  const walnutFloorMat = walnutFloorTex
    ? mat('#ffffff', { map: walnutFloorTex, roughness: 0.72, metalness: 0.08 })
    : mat('#3a2d24', { roughness: 0.72, metalness: 0.08 });
  const warmWallMat = mat('#efe7da', { roughness: 0.84, metalness: 0.04 });
  const woodTrimMat = mat('#825636', { roughness: 0.68, metalness: 0.08 });
  const woodSlatMat = mat('#9e6c45', { roughness: 0.7, metalness: 0.06 });
  const woodTableTex = makeWoodGrainTexture();
  const woodTableMat = woodTableTex
    ? mat('#ffffff', { map: woodTableTex, roughness: 0.56, metalness: 0.08 })
    : mat('#b9824f', { roughness: 0.56, metalness: 0.08 });

  // Floor & Ceiling
  box(22, -0.25, -2, 30.2, 0.25, 24.4, walnutFloorMat, { solid: true });
  box(22, EAST_H, -2, 30.4, 0.35, 24.4, '#e5dccb', { solid: true, roughness: 0.85 });
  // Closure above corridor ceiling (y in [5.6, 6.0]) along x = 7
  box(7, CORR_H, -2, 0.32, EAST_H - CORR_H, 24.2, warmWallMat, { solid: true });

  // East Room outer walls
  box(22, 0, -14.15, 30.4, EAST_H, 0.3, warmWallMat, { solid: true }); // North
  box(22, 0, 10.15, 30.4, EAST_H, 0.3, warmWallMat, { solid: true }); // South
  box(37.15, 0, -2, 0.3, EAST_H, 24.4, warmWallMat, { solid: true }); // East

  // Warm interior facing panels on the East Room side of x = 7 (around the doorway)
  box(7.19, 0, -8.9, 0.06, EAST_H, 10.0, warmWallMat);
  box(7.19, 0, 5.0, 0.06, EAST_H, 10.0, warmWallMat);
  box(7.19, 3.25, -2, 0.06, EAST_H - 3.25, 3.8, warmWallMat);

  // Warm wood-tone wainscoting & upper cornice around cafeteria walls
  box(22, 0, -13.95, 29.8, 1.05, 0.08, woodTrimMat);
  box(22, 5.45, -13.94, 29.8, 0.26, 0.1, woodTrimMat);
  box(22, 0, 9.95, 29.8, 1.05, 0.08, woodTrimMat);
  box(22, 5.45, 9.94, 29.8, 0.26, 0.1, woodTrimMat);
  box(36.95, 0, -2, 0.08, 1.05, 23.8, woodTrimMat);
  box(36.95, 5.45, -2, 0.1, 0.26, 23.8, woodTrimMat);
  box(7.24, 0, -8.9, 0.06, 1.05, 9.8, woodTrimMat);
  box(7.24, 0, 5.0, 0.06, 1.05, 9.8, woodTrimMat);

  // Vertical wood slat accent panels on north & south walls
  for (const sx of [9.6, 11.2, 29.4, 31.0]) {
    box(sx, 1.05, -13.92, 0.26, 4.4, 0.12, woodSlatMat);
  }
  // Frosted warm daylight windows along south wall
  for (const wx of [13.5, 20.5, 27.5]) {
    box(wx, 1.55, 9.93, 5.2, 3.3, 0.14, '#6b472d', { roughness: 0.65 });
    box(wx, 1.72, 9.89, 4.8, 2.96, 0.06, '#fff5df', { basic: true });
    for (const mx of [-1.2, 1.2]) {
      box(wx + mx, 1.72, 9.85, 0.08, 2.96, 0.08, '#6b472d');
    }
  }

  // Overhead warm wood ceiling beams & bright warm pendant/linear lights
  for (const bx of [13.5, 20.5, 27.5, 33.4]) {
    box(bx, EAST_H - 0.28, -2, 0.34, 0.28, 23.6, woodTrimMat);
  }
  for (const lx of [13.5, 20.5, 27.5]) {
    for (const lz of [-6.8, 2.4]) {
      // Pendant suspension stems & warm glowing fixture over each dining table
      for (const ox of [-0.75, 0.75]) {
        box(lx + ox, 4.88, lz, 0.04, 1.12, 0.04, '#362d28', { metalness: 0.5 });
      }
      box(lx, 4.78, lz, 2.1, 0.14, 0.42, '#47362b', { roughness: 0.55 });
      box(lx, 4.74, lz, 1.92, 0.05, 0.3, '#fff3d4', { basic: true });
    }
  }
  // Warm linear light strip above the cafeteria serving counter
  box(33.4, 4.92, -2.5, 0.52, 0.12, 16.4, '#47362b');
  box(33.4, 4.88, -2.5, 0.34, 0.05, 16.0, '#fff1cc', { basic: true });

  // Subtle warm local point lights to accentuate the warm cafeteria contrast
  const cafeLight1 = new THREE.PointLight('#ffebd0', 1.1, 28, 1.5);
  cafeLight1.position.set(17.5, 4.5, -2.2);
  const cafeLight2 = new THREE.PointLight('#ffebd0', 1.1, 28, 1.5);
  cafeLight2.position.set(30.5, 4.5, -2.2);
  scene.add(cafeLight1, cafeLight2);

  // Glowing B-Rank match monitor mounted on the north wall
  const bRankTex = makeBRankMonitorTexture();
  box(20.5, 1.65, -13.86, 7.6, 3.4, 0.22, '#17232d', { roughness: 0.45, metalness: 0.45 });
  const bRankScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.05),
    bRankTex ? new THREE.MeshBasicMaterial({ map: bRankTex, toneMapped: false }) : mat('#38c5d9', { basic: true }),
  );
  bRankScreen.position.set(20.5, 3.35, -13.73);
  root.add(bRankScreen);

  // 6 Square warm wood-grain dining tables + cream/beige molded dining chairs
  const tableXs = [13.5, 20.5, 27.5];
  const tableZs = [-6.8, 2.4];
  let tableIdx = 0;
  for (const tz of tableZs) {
    for (const tx of tableXs) {
      tableIdx++;
      // Pedestal & cross base
      box(tx, 0, tz, 0.92, 0.06, 0.16, '#2b3137', { metalness: 0.5, roughness: 0.45 });
      box(tx, 0, tz, 0.16, 0.06, 0.92, '#2b3137', { metalness: 0.5, roughness: 0.45 });
      box(tx, 0.06, tz, 0.18, 0.68, 0.18, '#2b3137', { metalness: 0.5, roughness: 0.45 });
      // Square warm wood-grain tabletop with solid collider
      box(tx, 0.72, tz, 1.88, 0.08, 1.88, woodTableMat, { solid: true });
      box(tx, 0.69, tz, 1.72, 0.03, 1.72, '#6d472a');

      // Small cafeteria props on tabletop (tray, mug, or B-Rank tablet like S1E39)
      if (tableIdx % 2 === 1) {
        box(tx - 0.35, 0.8, tz - 0.15, 0.44, 0.03, 0.32, '#d8d0c2');
        box(tx - 0.38, 0.83, tz - 0.15, 0.16, 0.09, 0.16, '#ebe7de');
        box(tx + 0.34, 0.8, tz + 0.22, 0.32, 0.025, 0.22, '#1d2d3a');
        box(tx + 0.34, 0.825, tz + 0.22, 0.26, 0.01, 0.16, '#62e5f5', { basic: true });
      } else {
        box(tx + 0.28, 0.8, tz - 0.22, 0.44, 0.03, 0.32, '#c86446');
        box(tx + 0.26, 0.83, tz - 0.22, 0.18, 0.08, 0.18, '#f0e9db');
        box(tx - 0.34, 0.8, tz + 0.26, 0.1, 0.11, 0.1, '#f4efe6');
      }

      // 4 Cream/beige molded dining chairs surrounding each table
      const chairPlacements = [
        { cx: tx, cz: tz - 1.38, yaw: 0 },
        { cx: tx, cz: tz + 1.38, yaw: Math.PI },
        { cx: tx - 1.38, cz: tz, yaw: Math.PI / 2 },
        { cx: tx + 1.38, cz: tz, yaw: -Math.PI / 2 },
      ];
      for (const ch of chairPlacements) {
        seat(ch.cx, 0, ch.cz, ch.yaw, {
          name: `食堂餐椅（第 ${tableIdx} 桌）`,
          color: '#efe5d2',
          backColor: '#e0d3ba',
          width: 0.58,
          depth: 0.54,
          exitOffset: { x: 0, z: -0.95 },
        });
      }
    }
  }

  // Long Cafeteria Serving Counter along Far East Wall (x = 33.4, z in [-11.5, 6.2])
  box(33.4, 0, -2.65, 1.32, 1.02, 17.7, '#754c2e', { solid: true, roughness: 0.65 });
  box(33.36, 1.02, -2.65, 1.48, 0.08, 17.9, '#f0e8da', { solid: true, roughness: 0.42 });
  // Stainless tray rail along front of counter
  box(32.52, 0.88, -2.65, 0.14, 0.06, 17.4, '#c4cfd6', { metalness: 0.72, roughness: 0.28 });
  // Clear glass sneeze guard above counter
  box(32.82, 1.1, -2.65, 0.06, 0.58, 16.8, '#d4f2f7', { transparent: true, opacity: 0.28, doubleSide: true });
  for (let pz = -10.8; pz <= 5.5; pz += 3.26) {
    box(32.82, 1.1, pz, 0.07, 0.6, 0.07, '#a7b5bf', { metalness: 0.65 });
  }

  // Kitchen back counter & stainless pass-through along east wall
  box(36.2, 0, -2.65, 1.4, 1.0, 17.6, '#b7c2c9', { solid: true, metalness: 0.45, roughness: 0.4 });
  box(36.4, 2.35, -2.65, 1.0, 0.42, 16.8, '#909da6', { metalness: 0.55, roughness: 0.35 });
  // Sample food trays displayed on serving counter
  for (const [fz, dishColor] of [
    [-8.8, '#e8c47a'],
    [-5.8, '#d96b4a'],
    [-0.2, '#f0d799'],
    [2.8, '#d45f50'],
  ]) {
    box(33.45, 1.1, fz, 0.52, 0.04, 0.38, '#2b333a');
    box(33.42, 1.14, fz - 0.06, 0.22, 0.1, 0.22, '#f5f1e8');
    box(33.42, 1.22, fz - 0.06, 0.16, 0.04, 0.16, dishColor);
  }

  // Glowing Menu Board displaying canonical BBF items above serving counter
  const menuTex = makeCafeteriaMenuTexture();
  box(36.84, 2.95, -2.65, 0.18, 2.45, 12.6, '#2b2019', { roughness: 0.5 });
  const menuMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 2.2),
    menuTex ? new THREE.MeshBasicMaterial({ map: menuTex, toneMapped: false }) : mat('#f2c16b', { basic: true }),
  );
  menuMesh.position.set(36.73, 4.18, -2.65);
  menuMesh.rotation.y = -Math.PI / 2;
  root.add(menuMesh);

  // Interactive 食堂供餐台 (kind: 'food')
  consoleDesk(32.15, 0, -2.0, -Math.PI / 2, {
    name: '食堂供餐台（BORDER 中央食堂）',
    kind: 'food',
    color: '#523724',
    accent: '#f5c26b',
    text: '招牌推薦：A級套餐（烤麻糬烏龍麵＋可樂餅）、A級定食（生魚片蓋飯＋麻婆豆腐）、A級隨興炒飯。',
  });

  // Interactive 自動販賣機 (kind: 'vending') along southeast wall
  const vendTex = makeVendingFrontTexture();
  for (const [vx, isPrimary] of [
    [34.6, true],
    [32.6, false],
  ]) {
    box(vx, 0, 9.25, 1.56, 2.22, 0.94, '#d3dee4', { solid: true, roughness: 0.45, metalness: 0.32 });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 2.08),
      vendTex ? new THREE.MeshBasicMaterial({ map: vendTex, toneMapped: false }) : mat('#55e9ed', { basic: true }),
    );
    face.position.set(vx, 1.12, 8.76);
    face.rotation.y = Math.PI;
    root.add(face);
    if (isPrimary) {
      box(vx, 2.22, 9.18, 1.48, 0.08, 0.12, '#55e9ed', { basic: true });
    }
  }
  objects.push({
    x: 34.6,
    y: 1.2,
    z: 8.3,
    name: '自動販賣機（飲品與點心補給）',
    type: 'terminal',
    kind: 'vending',
    text: 'BORDER 隊員交誼廳自動販賣機：提供冷熱飲品與能量點心補給。',
  });

  // =========================================================================
  // 3. WEST ROOM: STANDARD SQUAD STRATEGY ROOM (x in [-35, -7], z in [-14, 10], H = 5.6)
  //    Modeled on S1E39-40 Arafune/Suwa Strategy Rooms & Museum Panel
  // =========================================================================
  const WEST_H = 5.6;
  const strategyPanelTex = makePanelTexture({
    base: '#cbd8ce',
    seam: '#9cb0a3',
    bandY: 0.14,
    bandH: 0.06,
    bandColor: '#2c4a63',
  });
  const strategyWallMat = strategyPanelTex
    ? mat('#ffffff', { map: strategyPanelTex, roughness: 0.76, metalness: 0.12 })
    : mat('#cbd8ce', { roughness: 0.76, metalness: 0.12 });
  const columnMat = mat('#253c4a', { roughness: 0.52, metalness: 0.36 });

  // Floor & Ceiling
  box(-21, -0.25, -2, 28.2, 0.25, 24.4, '#566770', { solid: true, roughness: 0.74, metalness: 0.14 });
  box(-17.5, 0.005, -1.5, 9.6, 0.012, 9.2, '#3d515c', { roughness: 0.82 }); // Subtle strategy area rug
  box(-21, WEST_H, -2, 28.4, 0.35, 24.4, '#c7d4cd', { solid: true, roughness: 0.8 });

  // Outer walls
  box(-21, 0, -14.15, 28.4, WEST_H, 0.3, strategyWallMat, { solid: true }); // North
  box(-21, 0, 10.15, 28.4, WEST_H, 0.3, strategyWallMat, { solid: true }); // South
  box(-35.15, 0, -2, 0.3, WEST_H, 24.4, strategyWallMat, { solid: true }); // West

  // Sage-green modular interior panels on the West Room side of x = -7 (around the doorway)
  box(-7.19, 0, -8.9, 0.06, WEST_H, 10.0, strategyWallMat);
  box(-7.19, 0, 5.0, 0.06, WEST_H, 10.0, strategyWallMat);
  box(-7.19, 3.25, -2, 0.06, WEST_H - 3.25, 3.8, strategyWallMat);

  // Dark slate-blue upper architectural band & baseboard along strategy room walls
  box(-21, 4.5, -13.97, 27.8, 0.28, 0.06, '#2c4a63');
  box(-21, 4.5, 9.97, 27.8, 0.28, 0.06, '#2c4a63');
  box(-34.97, 4.5, -2, 0.06, 0.28, 23.8, '#2c4a63');
  box(-21, 0, -13.96, 27.8, 0.22, 0.08, columnMat);
  box(-21, 0, 9.96, 27.8, 0.22, 0.08, columnMat);
  box(-34.96, 0, -2, 0.08, 0.22, 23.8, columnMat);

  // Dark slate-teal vertical structural columns framing the walls
  for (const cx of [-34.78, -28.0, -21.0, -14.0, -7.35]) {
    box(cx, 0, -13.84, 0.42, WEST_H, 0.38, columnMat);
    box(cx, 0, 9.84, 0.42, WEST_H, 0.38, columnMat);
  }
  for (const cz of [-8.0, -2.0, 4.0]) {
    box(-34.84, 0, cz, 0.38, WEST_H, 0.42, columnMat);
  }

  // Recessed ceiling light panels in Strategy Room
  for (const lx of [-29.5, -21.5, -13.5]) {
    for (const lz of [-8.5, -1.5, 5.5]) {
      box(lx, WEST_H - 0.08, lz, 3.2, 0.08, 1.35, '#2b404d');
      box(lx, WEST_H - 0.1, lz, 2.9, 0.04, 1.08, '#e8fbff', { basic: true });
    }
  }

  // --- Central Strategy Area (x = -17.5, z = -1.5) ---
  const stratTopTex = makeStrategyTableTopTexture();
  // Pedestal base & dark-framed square strategy table
  box(-17.5, 0, -1.5, 2.6, 0.66, 2.6, '#1a2b38', { solid: true, metalness: 0.42, roughness: 0.5 });
  box(-17.5, 0.66, -1.5, 4.08, 0.14, 4.08, '#1e3342', { solid: true, metalness: 0.48, roughness: 0.42 });
  // Illuminated pale-cyan tabletop (#6aeaf2)
  const stratTopMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.64, 3.64),
    stratTopTex
      ? new THREE.MeshBasicMaterial({ map: stratTopTex, toneMapped: false })
      : mat('#6aeaf2', { basic: true }),
  );
  stratTopMesh.rotation.x = -Math.PI / 2;
  stratTopMesh.position.set(-17.5, 0.815, -1.5);
  root.add(stratTopMesh);
  // Glowing cyan under-lip accent around strategy table
  box(-17.5, 0.63, -1.5, 3.92, 0.04, 3.92, '#6aeaf2', { basic: true });

  // Strategy chairs around all four sides of the central strategy table
  const stratChairs = [
    { x: -18.5, z: -4.25, yaw: 0 },
    { x: -16.5, z: -4.25, yaw: 0 },
    { x: -18.5, z: 1.25, yaw: Math.PI },
    { x: -16.5, z: 1.25, yaw: Math.PI },
    { x: -20.25, z: -2.5, yaw: Math.PI / 2 },
    { x: -20.25, z: -0.5, yaw: Math.PI / 2 },
    { x: -14.75, z: -2.5, yaw: -Math.PI / 2 },
    { x: -14.75, z: -0.5, yaw: -Math.PI / 2 },
  ];
  stratChairs.forEach((ch, idx) => {
    seat(ch.x, 0, ch.z, ch.yaw, {
      name: `作戰會議椅 #${idx + 1}`,
      color: '#2c4657',
      backColor: '#1d313f',
      width: 0.64,
      depth: 0.58,
      exitOffset: { x: 0, z: -0.95 },
    });
  });

  // Bookshelves & Squad Gear Lockers along the North Wall (x in [-22, -9], z = -13.3)
  const binderPalette = ['#294c6b', '#4d786b', '#c75a4e', '#d6c7a1', '#356882'];
  for (const bx of [-20.4, -17.6]) {
    box(bx, 0, -13.42, 2.35, 2.42, 0.66, '#233846', { solid: true, roughness: 0.6, metalness: 0.28 });
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = 0.24 + shelf * 0.54;
      box(bx, sy, -13.36, 2.2, 0.05, 0.56, '#3b5463');
      for (let b = 0; b < 8; b++) {
        box(
          bx - 0.92 + b * 0.26,
          sy + 0.05,
          -13.28,
          0.19,
          0.34 + ((b + shelf) % 2) * 0.06,
          0.36,
          binderPalette[(b + shelf) % binderPalette.length],
        );
      }
    }
  }
  // Squad tactics whiteboard above bookshelves
  const boardTex = makeStrategyBoardTexture();
  box(-19.0, 2.68, -13.9, 5.2, 1.72, 0.12, '#243a49');
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.96, 1.54),
    boardTex ? new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }) : mat('#eaf1ee', { basic: true }),
  );
  boardMesh.position.set(-19.0, 3.54, -13.82);
  root.add(boardMesh);

  // Squad Gear Lockers (x in [-14.2, -9.4], z = -13.38)
  for (let i = 0; i < 4; i++) {
    const lx = -14.0 + i * 1.32;
    box(lx, 0, -13.42, 1.24, 2.48, 0.72, '#8fa69d', { solid: true, roughness: 0.52, metalness: 0.32 });
    box(lx, 0.08, -13.04, 1.12, 2.32, 0.04, '#a7bcb3', { roughness: 0.48, metalness: 0.3 });
    box(lx + 0.42, 1.15, -13.0, 0.05, 0.28, 0.06, '#233642', { metalness: 0.6 });
    box(lx, 2.1, -13.01, 0.66, 0.06, 0.04, '#243a47');
    box(lx, 1.98, -13.01, 0.66, 0.06, 0.04, '#243a47');
  }

  // --- Glass-Partitioned Operator Corner (SW corner: x in [-35, -25.5], z in [1.5, 10]) ---
  const glassMat = mat('#8ae2ee', { transparent: true, opacity: 0.24, doubleSide: true, roughness: 0.15, metalness: 0.1 });
  const frameMat = mat('#253c4a', { roughness: 0.45, metalness: 0.45 });

  // North partition wall of Operator Corner (z = 1.5, x in [-35, -25.5])
  box(-30.25, 0, 1.5, 9.5, 0.96, 0.16, frameMat, { solid: true });
  box(-30.25, 0.96, 1.5, 9.3, 2.6, 0.05, glassMat);
  box(-30.25, 3.56, 1.5, 9.6, 0.22, 0.18, frameMat, { solid: true });
  for (const mx of [-34.8, -31.8, -28.8, -25.5]) {
    box(mx, 0, 1.5, 0.16, 3.78, 0.18, frameMat, { solid: true });
  }

  // East partition wall of Operator Corner (x = -25.5, open doorway z in [2.0, 4.9])
  box(-25.5, 0, 7.45, 0.16, 0.96, 5.1, frameMat, { solid: true });
  box(-25.5, 0.96, 7.45, 0.05, 2.6, 4.95, glassMat);
  box(-25.5, 3.56, 5.75, 0.18, 0.22, 8.6, frameMat, { solid: true }); // Continuous top transom
  for (const mz of [4.95, 7.45, 9.9]) {
    box(-25.5, 0, mz, 0.18, 3.78, 0.16, frameMat, { solid: true });
  }
  sign(-25.35, 4.18, 3.45, 3.2, 0.72, Math.PI / 2, 'OPERATOR CORNER', '部隊操作員席', '#5eeaf5', '#102430');

  // Clean white/light-gray L-shaped Operator Desk
  box(-31.6, 0, 8.65, 4.2, 0.76, 1.05, '#dce5e9', { solid: true, roughness: 0.55, metalness: 0.18 });
  box(-33.85, 0, 6.75, 1.05, 0.76, 3.2, '#dce5e9', { solid: true, roughness: 0.55, metalness: 0.18 });
  box(-31.6, 0.76, 8.65, 4.26, 0.05, 1.12, '#eef4f7', { roughness: 0.4 });
  box(-33.85, 0.76, 6.75, 1.12, 0.05, 3.26, '#eef4f7', { roughness: 0.4 });

  // Triple Cyan Monitors + Keyboard on Operator Desk
  const opScreens = [
    { x: -32.75, z: 8.65, rotY: Math.PI + 0.36, label: 'TRION TELEMETRY' },
    { x: -31.6, z: 8.85, rotY: Math.PI, label: 'TACTICAL RADAR' },
    { x: -30.45, z: 8.65, rotY: Math.PI - 0.36, label: 'SQUAD COMMS' },
  ];
  for (const scr of opScreens) {
    const g = new THREE.Group();
    g.position.set(scr.x, 0.81, scr.z);
    g.rotation.y = scr.rotY;
    root.add(g);
    box(0, 0, 0, 0.12, 0.24, 0.1, '#263947', { parent: g });
    box(0, 0.22, -0.02, 1.02, 0.58, 0.06, '#182834', { parent: g });
    const tex = makeOperatorScreenTexture(scr.label);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.5),
      tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : mat('#5eeaf5', { basic: true }),
    );
    panel.position.set(0, 0.51, 0.02);
    g.add(panel);
  }
  // Keyboard & mouse pad
  box(-31.6, 0.81, 8.32, 0.62, 0.03, 0.24, '#243440');
  box(-31.1, 0.81, 8.32, 0.22, 0.02, 0.22, '#2d4657');
  // Operator swivel chair
  seat(-31.6, 0, 6.95, 0, {
    name: '操作員旋轉椅',
    color: '#294050',
    backColor: '#1b2c38',
    width: 0.68,
    depth: 0.62,
    exitOffset: { x: 0, z: -1.0 },
  });

  // --- Iconic Bailout Recovery Area (NW wall: x in [-35, -25.5], z in [-14, -5.5]) ---
  // Directly inspired by Arafune Squad Strategy Room S1E40
  box(-30.4, 0.006, -10.5, 8.4, 0.02, 6.4, '#243547', { roughness: 0.72 });
  box(-30.4, 0.012, -7.32, 8.4, 0.015, 0.1, '#4ff0ff', { basic: true });

  // Two dark navy-blue padded Bailout recovery mats/cots (#1d2d4a) on metallic bed frames
  for (const [cx, idx] of [
    [-32.4, 1],
    [-28.4, 2],
  ]) {
    // Brushed metallic bed frame + legs
    const frameRes = box(cx, 0.24, -10.75, 2.08, 0.12, 3.4, '#889aa6', { solid: true, metalness: 0.62, roughness: 0.34 });
    for (const lx of [-0.94, 0.94]) {
      for (const lz of [-1.54, 1.54]) {
        box(cx + lx, 0, -10.75 + lz, 0.1, 0.26, 0.1, '#6f818d', { metalness: 0.65, roughness: 0.35 });
      }
    }
    // Thick dark navy-blue padded Bailout cushion (#1d2d4a)
    const padRes = box(cx, 0.36, -10.75, 1.96, 0.26, 3.26, '#1d2d4a', { solid: true, roughness: 0.82, metalness: 0.06 });
    // Quilted recovery mat segment grooves
    for (const sz of [-11.55, -10.75, -9.95]) {
      box(cx, 0.615, sz, 1.94, 0.02, 0.04, '#132036');
    }
    // Head bolster cushion
    box(cx, 0.62, -12.02, 1.82, 0.15, 0.5, '#253a5e', { roughness: 0.8 });
    // Foot-end subtle cyan status indicator bar
    box(cx, 0.28, -9.03, 1.4, 0.04, 0.04, '#4ff0ff', { basic: true });
    // Keep cot label clean in scene hierarchy via subtle wall marker
    box(cx, 1.85, -13.92, 0.9, 0.06, 0.05, '#4ff0ff', { basic: true });
    ctx.objects.push({
      x: cx,
      y: 0.65,
      z: -10.75,
      name: `緊急脫離回收墊 #${idx}（Bailout Mat）`,
      type: 'bed',
      yaw: Math.PI,
      seat: { x: cx, y: 0, z: -10.75 },
      exits: [{ x: cx, y: 0, z: -8.25 }],
      solids: [frameRes.collider, padRes.collider].filter(Boolean),
    });
  }

  // Overhead Bailout duct vent panel & glowing cyan status strip
  box(-30.4, 2.75, -13.66, 7.2, 2.8, 0.62, '#1d2e3d', { solid: true, metalness: 0.45, roughness: 0.48 });
  // Louvered duct vents directly above both recovery cots
  for (const vx of [-32.4, -28.4]) {
    box(vx, 3.18, -13.33, 2.25, 1.45, 0.1, '#0f1c26', { roughness: 0.6 });
    for (let sl = 0; sl < 5; sl++) {
      box(vx, 3.3 + sl * 0.26, -13.27, 2.08, 0.08, 0.08, '#465d6e', { metalness: 0.5 });
    }
  }
  // Ceiling drop recovery chute hood directly above the two mats
  box(-30.4, 4.75, -10.75, 6.8, 0.85, 2.7, '#1d2e3d', { metalness: 0.45, roughness: 0.48 });
  for (const vx of [-32.4, -28.4]) {
    box(vx, 4.72, -10.75, 1.9, 0.05, 1.9, '#11212e');
    box(vx, 4.7, -10.75, 1.65, 0.04, 0.08, '#4ff0ff', { basic: true });
    box(vx, 4.7, -11.55, 1.65, 0.04, 0.08, '#4ff0ff', { basic: true });
    box(vx, 4.7, -9.95, 1.65, 0.04, 0.08, '#4ff0ff', { basic: true });
  }

  // Pulsing cyan status strip across the Bailout duct header
  const bailoutStripMat = new THREE.MeshBasicMaterial({ color: '#4ff0ff', toneMapped: false });
  const bailoutStrip = box(-30.4, 2.86, -13.32, 6.8, 0.12, 0.08, bailoutStripMat);
  sign(-30.4, 5.15, -13.32, 5.8, 0.68, 0, 'BAILOUT RECOVERY DUCT', '緊急脫離回收管道 · READY', '#4ff0ff', '#0d1d2b');

  updaters.push((_dt, elapsed) => {
    if (!bailoutStrip) return;
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 2.6);
    bailoutStripMat.color.setRGB(0.28 * pulse, 0.92 * pulse, 1.0 * pulse);
  });

  // --- Three Interactive Terminals in West Room ---
  consoleDesk(-11.2, 0, -11.6, 0, {
    name: '隊員裝備櫃／自由配裝終端',
    kind: 'loadout',
    color: '#213847',
    accent: '#6bc4a2',
    text: '開啟隊員裝備櫃與觸發器自由配裝系統，調整主副手配置。',
  });

  consoleDesk(-24.2, 0, -11.6, 0, {
    name: '醫務與戰鬥體狀態終端',
    kind: 'medical',
    color: '#1e3547',
    accent: '#55e9ed',
    text: '檢視緊急脫離回收狀態、三離子體完整度與醫療支援紀錄。',
  });

  consoleDesk(-17.5, 0, 8.2, Math.PI, {
    name: '單人作戰任務終端',
    kind: 'missions',
    color: '#1c3345',
    accent: '#62dcff',
    text: '檢視並接取部隊作戰室派發的單人防衛作戰任務。',
  });

  // =========================================================================
  // 4. MAP ZONES & FINALIZE
  // =========================================================================
  addZone(-7, 7, -14, 12, '中央模組走廊', '#39576b');
  addZone(7, 37, -14, 10, '交誼廳＆中央食堂', '#6e4e35');
  addZone(-35, -7, -14, 10, '標準部隊作戰室', '#3b5e54');
  addZone(-35, -25.5, 1.5, 10, '操作員隔間', '#2b5263');
  addZone(-35, -25.5, -14, -6, '緊急脫離回收區', '#25395c');

  const mapBounds = { xMin: -37, xMax: 39, zMin: -16, zMax: 18 };

  return ctx.finalize({
    spawn: elevator.spawn,
    extras: {
      elevatorSpawn: elevator.spawn,
      elevatorOutside: elevator.outside,
    },
    mapBounds,
  });
}
