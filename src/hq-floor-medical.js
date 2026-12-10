import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

// Vertical-stitched bright apple-green / olive-green leather texture for lounge booths (S2E8)
function makeAppleGreenLeatherTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#74c251';
      ctx.fillRect(0, 0, w, h);
      const pleats = 8;
      const pw = w / pleats;
      for (let i = 0; i < pleats; i++) {
        const x = i * pw;
        const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
        grad.addColorStop(0.0, '#4f9637');
        grad.addColorStop(0.14, '#79c956');
        grad.addColorStop(0.5, '#89d666');
        grad.addColorStop(0.86, '#6bb84a');
        grad.addColorStop(1.0, '#498c32');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, pw, h);
        // Vertical stitch seam line
        ctx.strokeStyle = '#386e26';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 1.5, 0);
        ctx.lineTo(x + 1.5, h);
        ctx.stroke();
        // Subtle dashed stitch highlights along each channel
        ctx.fillStyle = 'rgba(225, 255, 210, 0.25)';
        for (let y = 10; y < h; y += 18) {
          ctx.fillRect(x + 6, y, 2, 8);
          ctx.fillRect(x + pw - 8, y, 2, 8);
        }
      }
      // Gentle horizontal sheen across upper leather roll
      const topSheen = ctx.createLinearGradient(0, 0, 0, h);
      topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      topSheen.addColorStop(0.25, 'rgba(255, 255, 255, 0.0)');
      topSheen.addColorStop(1, 'rgba(20, 48, 12, 0.16)');
      ctx.fillStyle = topSheen;
      ctx.fillRect(0, 0, w, h);
    },
    { repeatX: 2, repeatY: 1 },
  );
}

// Soft pale sage-green / mint-beige plastered hospital wall texture (S1E36-37)
function makeHospitalPlasterTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#cdd8cc';
      ctx.fillRect(0, 0, w, h);
      // Subtle lower tint variation
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#d3ded2');
      grad.addColorStop(0.65, '#c9d5c8');
      grad.addColorStop(1, '#c0cec0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Fine plaster vertical panel joints
      ctx.strokeStyle = 'rgba(130, 146, 130, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        const x = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      // Very gentle speckles for plastered matte surface
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      for (let y = 16; y < h; y += 32) {
        for (let x = 12; x < w; x += 48) {
          ctx.fillRect(x + ((y * 7) % 19), y, 6, 3);
        }
      }
    },
    { repeatX: 4, repeatY: 1 },
  );
}

// Bedside Trion & Heart-Rate Vital Monitor display texture
function makeVitalMonitorTexture(patientLabel) {
  return makeCanvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#09161d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#336270';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    // Header
    ctx.fillStyle = '#132a36';
    ctx.fillRect(10, 10, w - 20, 42);
    ctx.fillStyle = '#a4f5d2';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BORDER MEDICAL  ·  ${patientLabel}`, 20, 31);
    ctx.fillStyle = '#6feef5';
    ctx.textAlign = 'right';
    ctx.fillText('STABLE', w - 22, 31);

    // Faint grid
    ctx.strokeStyle = 'rgba(110, 220, 200, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 20; x < w - 140; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x, h - 16);
      ctx.stroke();
    }
    for (let y = 68; y < h - 16; y += 28) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 140, y);
      ctx.stroke();
    }

    // Green ECG Heart-Rate wave
    ctx.strokeStyle = '#5ef28e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 128);
    const ecg = [
      [60, 128],
      [74, 118],
      [88, 128],
      [98, 138],
      [110, 76],
      [122, 152],
      [134, 128],
      [164, 120],
      [182, 128],
      [226, 128],
      [240, 118],
      [254, 128],
      [264, 138],
      [276, 78],
      [288, 152],
      [300, 128],
      [330, 120],
      [356, 128],
    ];
    for (const [px, py] of ecg) ctx.lineTo(px, py);
    ctx.stroke();

    // Cyan Trion Flow wave
    ctx.strokeStyle = '#55e9ed';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = 18; x <= 356; x += 8) {
      const y = 236 + Math.sin(x * 0.06) * 20 + Math.cos(x * 0.13) * 8;
      if (x === 18) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Right numeric readouts
    ctx.fillStyle = '#0f232e';
    ctx.fillRect(374, 62, 124, 112);
    ctx.fillRect(374, 186, 124, 116);

    ctx.fillStyle = '#8ef5aa';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HR (BPM)', 386, 86);
    ctx.font = '700 48px sans-serif';
    ctx.fillText('68', 386, 138);

    ctx.fillStyle = '#6feef5';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('TRION %', 386, 210);
    ctx.font = '700 44px sans-serif';
    ctx.fillText('94%', 386, 264);
  });
}

// Floor-to-ceiling slate-gray open bookshelves stocked with red/purple/white/gray binders (S2E10)
function makeARankBookshelfTexture() {
  return makeCanvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#384652';
    ctx.fillRect(0, 0, w, h);
    const shelves = 6;
    const sh = h / shelves;
    const binderColors = [
      '#c74646',
      '#d9534f',
      '#6d4e8a',
      '#805da3',
      '#e9eef2',
      '#d4dde3',
      '#7f8f9c',
      '#647482',
      '#b83f48',
      '#f0f4f7',
    ];
    for (let r = 0; r < shelves; r++) {
      const y0 = r * sh;
      // Recessed back cavity
      ctx.fillStyle = '#26313b';
      ctx.fillRect(14, y0 + 10, w - 28, sh - 22);
      // Binders standing neatly across shelf
      let x = 22;
      let idx = r * 7;
      while (x < w - 34) {
        const bw = 20 + ((idx * 13) % 16);
        const bh = sh - 40 - ((idx * 11) % 24);
        if (x + bw > w - 22) break;
        const col = binderColors[idx % binderColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(x, y0 + sh - 16 - bh, bw - 3, bh);
        // Spine label strip
        ctx.fillStyle = col === '#e9eef2' || col === '#f0f4f7' ? '#4a5c6b' : 'rgba(255,255,255,0.75)';
        ctx.fillRect(x + 3, y0 + sh - 16 - bh + 18, bw - 9, 14);
        // Bottom pull ring
        ctx.fillStyle = 'rgba(20, 30, 38, 0.45)';
        ctx.fillRect(x + Math.floor((bw - 7) / 2), y0 + sh - 34, 5, 5);
        x += bw + (idx % 6 === 0 ? 12 : 2);
        idx++;
      }
      // Thick slate-gray shelf board
      ctx.fillStyle = '#536370';
      ctx.fillRect(0, y0 + sh - 14, w, 14);
      ctx.fillStyle = '#6c7d8c';
      ctx.fillRect(0, y0 + sh - 14, w, 3);
    }
    // Side vertical frame edges
    ctx.fillStyle = '#4c5c69';
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.fillRect(0, 0, w, 12);
  });
}

// Large Isometric City-Map Tactical Display Screen texture (S2E10 11269/story_img_3.jpg)
function makeIsometricCityMapTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0c1f2e';
    ctx.fillRect(0, 0, w, h);

    // Top tactical header
    ctx.fillStyle = '#15344a';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#7cd96e';
    ctx.fillRect(0, 52, w, 4);
    ctx.fillStyle = '#ebfcff';
    ctx.font = '700 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('A-RANK TACTICAL PROJECTION  ·  MIKADO CITY ISOMETRIC MAP', 26, 27);
    ctx.fillStyle = '#8ef5a8';
    ctx.font = '600 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SECTOR A-01  ·  LIVE SYNC', w - 26, 27);

    // Isometric road grid across main map area
    const cx = 420;
    const cy = 285;
    ctx.strokeStyle = 'rgba(105, 220, 232, 0.25)';
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 38 - 260, cy + i * 19 + 130);
      ctx.lineTo(cx + i * 38 + 260, cy + i * 19 - 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + i * 38 - 260, cy - i * 19 - 130);
      ctx.lineTo(cx + i * 38 + 260, cy - i * 19 + 130);
      ctx.stroke();
    }

    // Draw isometric city blocks (extruded diamond prisms)
    const drawIsoBlock = (gx, gy, bh, topCol, leftCol, rightCol) => {
      const sx = cx + (gx - gy) * 38;
      const sy = cy + (gx + gy) * 19;
      const dx = 28;
      const dy = 14;
      // Left face
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(sx - dx, sy - bh);
      ctx.lineTo(sx, sy + dy - bh);
      ctx.lineTo(sx, sy + dy);
      ctx.lineTo(sx - dx, sy);
      ctx.closePath();
      ctx.fill();
      // Right face
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(sx + dx, sy - bh);
      ctx.lineTo(sx, sy + dy - bh);
      ctx.lineTo(sx, sy + dy);
      ctx.lineTo(sx + dx, sy);
      ctx.closePath();
      ctx.fill();
      // Top face
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(sx, sy - dy - bh);
      ctx.lineTo(sx + dx, sy - bh);
      ctx.lineTo(sx, sy + dy - bh);
      ctx.lineTo(sx - dx, sy - bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(170, 245, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    const blocks = [
      [-4, -2, 30],
      [-3, -3, 44],
      [-2, -2, 26],
      [-1, -3, 38],
      [1, -3, 50],
      [2, -2, 32],
      [3, -1, 28],
      [-4, 0, 34],
      [-2, 0, 48],
      [-1, -1, 62],
      [1, -1, 40],
      [3, 1, 36],
      [-3, 2, 26],
      [-1, 2, 32],
      [0, 1, 56],
      [2, 2, 42],
      [1, 3, 28],
      [-2, 3, 24],
    ];
    for (const [gx, gy, bh] of blocks) {
      const isHQ = gx === 0 && gy === 1;
      drawIsoBlock(
        gx,
        gy,
        bh,
        isHQ ? '#72f2c4' : '#3a7c96',
        isHQ ? '#2d9c7a' : '#204b61',
        isHQ ? '#44bd98' : '#2a5f78',
      );
    }

    // Tactical engagement path & squad pins
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(260, 320);
    ctx.lineTo(385, 240);
    ctx.lineTo(505, 210);
    ctx.stroke();

    const pins = [
      { x: 260, y: 320, c: '#7cd96e' },
      { x: 385, y: 240, c: '#55e9ed' },
      { x: 505, y: 210, c: '#ff7070' },
      { x: 420, y: 292, c: '#ffdf6b' },
    ];
    for (const p of pins) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right tactical sidebar
    ctx.fillStyle = 'rgba(13, 34, 50, 0.92)';
    ctx.fillRect(740, 74, 260, 412);
    ctx.strokeStyle = '#48a8bd';
    ctx.lineWidth = 2;
    ctx.strokeRect(740, 74, 260, 412);
    ctx.fillStyle = '#9ef7ff';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('A-RANK SQUAD BRIEF', 760, 108);

    const rows = [
      ['A-01 太刀川隊', '#ff857a'],
      ['A-02 冬島隊', '#7ac8ff'],
      ['A-03 風間隊', '#7cd96e'],
      ['A-05 嵐山隊', '#ffcf6b'],
      ['A-06 加古隊', '#d28aff'],
      ['A-07 三輪隊', '#6ce8e2'],
    ];
    rows.forEach(([label, col], i) => {
      const ry = 152 + i * 52;
      ctx.fillStyle = '#153447';
      ctx.fillRect(758, ry - 18, 224, 38);
      ctx.fillStyle = col;
      ctx.fillRect(758, ry - 18, 8, 38);
      ctx.fillStyle = '#e8fbff';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(label, 778, ry + 2);
    });
  });
}

// 4.5-Tatami flooring texture with woven rush grain and dark green brocade borders (heri)
function makeTatamiTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9bb377';
    ctx.fillRect(0, 0, w, h);

    // Classic 4.5-tatami spiral layout (4 full mats around 1 center half-mat)
    const u = w / 3;
    const mats = [
      { x: 0, y: 0, mw: u * 2, mh: u, horiz: true },
      { x: u * 2, y: 0, mw: u, mh: u * 2, horiz: false },
      { x: u, y: u * 2, mw: u * 2, mh: u, horiz: true },
      { x: 0, y: u, mw: u, mh: u * 2, horiz: false },
      { x: u, y: u, mw: u, mh: u, horiz: true },
    ];
    for (const m of mats) {
      ctx.fillStyle = m.horiz ? '#a4ba80' : '#96ad72';
      ctx.fillRect(m.x, m.y, m.mw, m.mh);
      // Woven igusa reed lines
      ctx.strokeStyle = 'rgba(72, 92, 48, 0.24)';
      ctx.lineWidth = 1.5;
      if (m.horiz) {
        for (let y = m.y + 4; y < m.y + m.mh; y += 6) {
          ctx.beginPath();
          ctx.moveTo(m.x, y);
          ctx.lineTo(m.x + m.mw, y);
          ctx.stroke();
        }
      } else {
        for (let x = m.x + 4; x < m.x + m.mw; x += 6) {
          ctx.beginPath();
          ctx.moveTo(x, m.y);
          ctx.lineTo(x, m.y + m.mh);
          ctx.stroke();
        }
      }
      // Dark brocade border (heri)
      ctx.strokeStyle = '#2c4232';
      ctx.lineWidth = 8;
      ctx.strokeRect(m.x + 4, m.y + 4, m.mw - 8, m.mh - 8);
    }
  });
}

// Retro CRT game screen texture for Tachikawa Squad / Kunichika Yuu easter egg
function makeRetroGameScreenTexture() {
  return makeCanvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#141136';
    ctx.fillRect(0, 0, w, h);
    // Starfield
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i++) {
      ctx.fillRect((i * 47) % w, (i * 29) % h, 2, 2);
    }
    // Retro HUD
    ctx.fillStyle = '#5ef2ff';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('1P  98400', 12, 22);
    ctx.fillStyle = '#ffdf5e';
    ctx.textAlign = 'right';
    ctx.fillText('STAGE 07', w - 12, 22);
    // Pixel boss & ship
    ctx.fillStyle = '#ff5978';
    ctx.fillRect(92, 46, 72, 26);
    ctx.fillStyle = '#ffcf5c';
    ctx.fillRect(108, 54, 14, 10);
    ctx.fillRect(134, 54, 14, 10);
    // Lasers
    ctx.fillStyle = '#6cf7ff';
    ctx.fillRect(126, 86, 4, 44);
    ctx.fillStyle = '#7dff8e';
    ctx.fillRect(114, 146, 28, 14);
    ctx.fillRect(122, 136, 12, 10);
    // CRT scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
  });
}

// Drink vending machine front texture
function makeVendingTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dce5e2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#244034';
    ctx.fillRect(10, 12, w - 20, 48);
    ctx.fillStyle = '#8ef582';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER REFRESH', w / 2, 36);

    ctx.fillStyle = '#f3fbf8';
    ctx.fillRect(16, 72, w - 32, 236);
    const cols = ['#7cc957', '#4eb8e5', '#f2b84b', '#e8685d', '#6cc7a6'];
    for (let r = 0; r < 3; r++) {
      const ry = 88 + r * 74;
      for (let c = 0; c < 5; c++) {
        ctx.fillStyle = cols[(r * 5 + c) % cols.length];
        ctx.fillRect(28 + c * 41, ry, 28, 48);
      }
      ctx.fillStyle = '#334d44';
      ctx.fillRect(20, ry + 54, w - 40, 8);
    }
    ctx.fillStyle = '#223632';
    ctx.fillRect(16, 324, w - 32, 48);
    ctx.fillStyle = '#7cd96e';
    ctx.fillRect(28, 338, 72, 20);
    ctx.fillStyle = '#14201e';
    ctx.fillRect(24, 392, w - 48, 86);
  });
}

// Operator mini-screen texture
function makeOpMonitorTexture(title, accent = '#55e9ed') {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0b1e2b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#153447';
    ctx.fillRect(14, 14, w - 28, 38);
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 24, 33);
    ctx.strokeStyle = 'rgba(120, 230, 240, 0.3)';
    ctx.lineWidth = 2;
    for (let y = 76; y < h - 22; y += 28) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(w - 22, y);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    for (let i = 0; i < 7; i++) {
      const bh = 32 + ((i * 37) % 100);
      ctx.fillRect(32 + i * 64, h - 26 - bh, 38, bh);
    }
  });
}

// Kitchenette ceramic wall tile texture
function makeKitchenTileTexture() {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e8f0ec';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c2d1ca';
      ctx.lineWidth = 2;
      const step = 32;
      for (let x = 0; x <= w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    { repeatX: 6, repeatY: 2 },
  );
}

export function buildMedicalFloor() {
  const ctx = createFloorContext({
    floorId: '6F',
    bg: '#1c2b26',
    fog: ['#233630', 95, 240],
    ambientColor: '#f2faf6',
    ambientGround: '#4a5a53',
    ambientIntensity: 1.75,
    keyColor: '#fffdf7',
    keyIntensity: 1.25,
    keyPos: [20, 42, 24],
    fillColor: '#bde8dc',
    fillIntensity: 0.72,
    fillPos: [-28, 30, -18],
  });

  const {
    box,
    mat,
    sign,
    emblem,
    consoleDesk,
    seat,
    slidingDoor,
    elevatorBay,
    addZone,
    objects,
    updaters,
    collision,
    root,
    scene,
    cube,
  } = ctx;

  // =========================================================================
  // 1. CENTRAL CONCOURSE & APPLE-GREEN LOUNGE BOOTHS
  //    x in [-9, 9], z in [-14, 22], H = 5.4
  // =========================================================================
  const CONC_H = 5.4;
  const elev = elevatorBay({ x: 0, y: 0, z: 22, facingYaw: 0 });

  const concWallTex = makePanelTexture({
    base: '#e2eae6',
    seam: '#b6c5be',
    cols: 8,
    rows: 2,
    bandY: 0.72,
    bandH: 0.06,
    bandColor: '#2d4659',
    rivets: false,
  });
  const concWallMat = concWallTex
    ? mat('#ffffff', { map: concWallTex, roughness: 0.72, metalness: 0.12 })
    : mat('#e2eae6', { roughness: 0.72, metalness: 0.12 });

  // Concourse floor & walkway guides (wide clear central aisle from elevator northward)
  box(0, -0.25, 4, 18.4, 0.25, 36.4, '#9eb0a9', { solid: true, roughness: 0.65, metalness: 0.12 });
  box(0, 0.004, 4, 5.4, 0.012, 34.4, '#c3d1cb', { roughness: 0.58 });
  for (const gx of [-2.75, 2.75]) {
    box(gx, 0.008, 4, 0.12, 0.012, 34.0, '#64b046', { roughness: 0.5 });
  }
  // Cross walkway guide at z = -2 linking West Medical Ward & East A-Rank Strategy Suite
  box(0, 0.006, -2, 17.6, 0.012, 4.2, '#b9cac3', { roughness: 0.58 });
  for (const gz of [-4.15, 0.15]) {
    box(0, 0.009, gz, 17.4, 0.012, 0.1, '#7cd96e', { basic: true });
  }

  // Concourse ceiling & bright recessed architectural lighting
  box(0, CONC_H, 4, 18.4, 0.35, 36.4, '#dde6e2', { solid: true, roughness: 0.8 });
  for (const lx of [-4.5, 0, 4.5]) {
    box(lx, CONC_H - 0.09, 3.8, 0.72, 0.09, 32.0, '#364a46', { roughness: 0.55 });
    box(lx, CONC_H - 0.11, 3.8, 0.46, 0.04, 31.4, '#f4fff9', { basic: true });
  }
  for (let lz = -11; lz <= 18; lz += 5.8) {
    box(0, CONC_H - 0.14, lz, 17.6, 0.14, 0.24, '#b0c2ba', { roughness: 0.65 });
  }

  // Concourse North Wall (z = -14)
  box(0, 0, -14.15, 18.4, CONC_H, 0.3, concWallMat, { solid: true });
  box(0, 1.32, -13.97, 17.6, 0.28, 0.06, '#2d4659');
  box(0, 0, -13.97, 17.6, 0.2, 0.08, '#364d47');
  emblem(0, 3.1, -13.92, 1.25, 0);
  sign(
    0,
    4.78,
    -13.92,
    9.2,
    0.92,
    0,
    'MED-6F  ·  醫務病房＆A 級豪華作戰室',
    '← 西側：大型醫務室＆住院病房   ｜   東側：A 級部隊豪華作戰室 →',
    '#7cd96e',
    '#102422',
  );

  // Concourse South Wall flanking the elevator bay (z = 22)
  box(-5.75, 0, 22.15, 6.8, CONC_H, 0.3, concWallMat, { solid: true });
  box(5.75, 0, 22.15, 6.8, CONC_H, 0.3, concWallMat, { solid: true });
  box(0, 4.1, 22.15, 5.2, CONC_H - 4.1, 0.3, concWallMat, { solid: true });
  for (const sx of [-5.75, 5.75]) {
    box(sx, 1.32, 21.97, 6.4, 0.28, 0.06, '#2d4659');
    box(sx, 0, 21.97, 6.4, 0.2, 0.08, '#364d47');
  }

  // Concourse East & West Partition Walls (x = ±9) with doorways centered at z = -2
  // West Medical Ward Door opening: w = 3.2 (z in [-3.6, -0.4]), h = 3.0
  box(-9, 0, -8.8, 0.32, CONC_H, 10.4, concWallMat, { solid: true }); // z in [-14, -3.6]
  box(-9, 0, 10.8, 0.32, CONC_H, 22.4, concWallMat, { solid: true }); // z in [-0.4, 22]
  box(-9, 3.0, -2, 0.32, CONC_H - 3.0, 3.2, concWallMat, { solid: true });
  // East A-Rank Strategy Suite Door opening: w = 3.6 (z in [-3.8, -0.2]), h = 3.2
  box(9, 0, -8.9, 0.32, CONC_H, 10.2, concWallMat, { solid: true }); // z in [-14, -3.8]
  box(9, 0, 10.9, 0.32, CONC_H, 22.2, concWallMat, { solid: true }); // z in [-0.2, 22]
  box(9, 3.2, -2, 0.32, CONC_H - 3.2, 3.6, concWallMat, { solid: true });

  // Horizontal stripe & structural ribs along concourse side walls
  for (const side of [-1, 1]) {
    const innerX = side * 8.82;
    box(innerX, 1.32, -8.9, 0.06, 0.28, 9.8, '#2d4659');
    box(innerX, 1.32, 10.9, 0.06, 0.28, 21.6, '#2d4659');
    box(innerX, 0, -8.9, 0.08, 0.2, 9.8, '#364d47');
    box(innerX, 0, 10.9, 0.08, 0.2, 21.6, '#364d47');
    for (const rz of [-12.5, -6.5, 2.5, 8.5, 14.5, 20.0]) {
      box(innerX, 0, rz, 0.16, CONC_H, 0.24, '#bfd0c8', { roughness: 0.6 });
    }
  }

  // --- Signature Pale Sage-Gray Sliding Medical Ward Door (x = -9, z = -2) ---
  // Off-white frame (#eef1ea), thin vertical frosted glass slit & vertical metallic pull bar
  box(-9, 3.02, -2, 0.44, 0.24, 3.68, '#eef1ea', { roughness: 0.55 });
  for (const dz of [-3.72, -0.28]) {
    box(-9, 0, dz, 0.44, 3.22, 0.24, '#eef1ea', { roughness: 0.55 });
  }
  const wardDoor = slidingDoor({
    x: -9,
    y: 0,
    z: -2,
    w: 3.2,
    h: 3.0,
    axis: { x: 0, z: 1 },
    name: '本部住院病房＆醫務室滑門',
    color: '#b4c2b4',
    accent: '#dce8e1',
  });
  // Enhance each ward door leaf with signature thin vertical frosted glass slit & vertical metallic pull bar
  const slitFrameMat = mat('#778578', { roughness: 0.5, metalness: 0.35 });
  const frostedSlitMat = mat('#e5f4f0', { basic: true });
  const pullBarMat = mat('#cfd9d7', { roughness: 0.25, metalness: 0.8 });
  wardDoor.meshes.forEach((leafMesh, idx) => {
    const innerEdge = idx === 0 ? 0.28 : -0.28;
    const handlePos = idx === 0 ? 0.12 : -0.12;
    // Thin vertical frosted glass window slit framed in thin gray
    const slitFrame = new THREE.Mesh(cube, slitFrameMat);
    slitFrame.position.set(0, 0.06, innerEdge);
    slitFrame.scale.set(1.08, 0.72, 0.14);
    leafMesh.add(slitFrame);
    const slitGlass = new THREE.Mesh(cube, frostedSlitMat);
    slitGlass.position.set(0, 0.06, innerEdge);
    slitGlass.scale.set(1.16, 0.66, 0.09);
    leafMesh.add(slitGlass);
    // Vertical metallic pull bar on both faces of door leaf
    for (const faceX of [-0.72, 0.72]) {
      const pullBar = new THREE.Mesh(cube, pullBarMat);
      pullBar.position.set(faceX, -0.05, handlePos);
      pullBar.scale.set(0.18, 0.24, 0.035);
      leafMesh.add(pullBar);
    }
  });
  // Off-white wall intercom & call panel right beside the ward door (corridor & ward faces)
  for (const ix of [-8.8, -9.2]) {
    box(ix, 1.24, 0.18, 0.08, 0.44, 0.3, '#edf0e8', { roughness: 0.55 });
    box(ix + (ix > -9 ? 0.045 : -0.045), 1.48, 0.18, 0.02, 0.12, 0.2, '#3d4a44');
    box(ix + (ix > -9 ? 0.045 : -0.045), 1.32, 0.22, 0.02, 0.05, 0.05, '#72e887', { basic: true });
  }
  sign(-8.78, 4.02, -2, 4.8, 0.88, Math.PI / 2, '大型醫務室＆本部住院病房', 'BORDER MEDICAL WARD', '#8ee6a8', '#152b22');

  // --- East A-Rank Luxury Strategy Suite Sliding Door (x = 9, z = -2) ---
  box(9, 3.18, -2, 0.44, 0.24, 4.12, '#1f3347', { roughness: 0.45, metalness: 0.4 });
  for (const dz of [-3.92, -0.08]) {
    box(9, 0, dz, 0.44, 3.38, 0.24, '#1f3347', { roughness: 0.45, metalness: 0.4 });
  }
  slidingDoor({
    x: 9,
    y: 0,
    z: -2,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: 'A 級部隊豪華作戰室自動門',
    color: '#253c52',
    accent: '#7cd96e',
  });
  sign(8.78, 4.08, -2, 4.8, 0.88, -Math.PI / 2, 'A 級部隊豪華作戰室', 'A-RANK STRATEGY SUITE', '#7cd96e', '#132433');

  // --- Apple-Green Lounge Booths & Frosted Pale-Cyan Backlit Slatted Glass Partitions ---
  const appleLeatherTex = makeAppleGreenLeatherTexture();
  const appleLeatherMat = appleLeatherTex
    ? mat('#ffffff', { map: appleLeatherTex, roughness: 0.56, metalness: 0.06 })
    : mat('#7cc957', { roughness: 0.56, metalness: 0.06 });
  const darkWoodMat = mat('#4e3222', { roughness: 0.58, metalness: 0.08 });
  const boothBaseMat = mat('#362217', { roughness: 0.65 });
  const cyanSlatMat = mat('#b8f0ec', { basic: true });
  const cyanFrostMat = mat('#b8f0ec', { transparent: true, opacity: 0.52, roughness: 0.2, doubleSide: true });
  const slatFrameMat = mat('#334d54', { roughness: 0.45, metalness: 0.42 });

  // Helper: frosted pale-cyan backlit slatted glass accent partition (S3E3 11383/story_img_1.jpg)
  function cyanSlattedPartition(x, z, w, d, h = 2.65, slats = 7) {
    box(x, 0, z, w, 0.16, d, slatFrameMat, { solid: true });
    box(x, h - 0.14, z, w, 0.14, d, slatFrameMat);
    const alongZ = d > w;
    box(x, 0.16, z, alongZ ? 0.05 : w - 0.12, h - 0.3, alongZ ? d - 0.12 : 0.05, cyanFrostMat);
    for (let i = 0; i < slats; i++) {
      const t = (i + 0.5) / slats - 0.5;
      if (alongZ) {
        box(x, 0.22, z + t * (d - 0.22), 0.1, h - 0.42, 0.06, slatFrameMat);
        box(x, 0.26, z + t * (d - 0.22) + (d / slats) * 0.42, 0.03, h - 0.5, 0.14, cyanSlatMat);
      } else {
        box(x + t * (w - 0.22), 0.22, z, 0.06, h - 0.42, 0.1, slatFrameMat);
        box(x + t * (w - 0.22) + (w / slats) * 0.42, 0.26, z, 0.14, h - 0.5, 0.03, cyanSlatMat);
      }
    }
    collision.add({ x, y: 0, z, w: Math.max(w, 0.16), h, d: Math.max(d, 0.16) });
  }

  // Helper: Apple-Green Lounge Booth Pair (2 vertical-stitched apple-green sofas + dark-brown wood table + low wood/glass dividers)
  function appleGreenBoothPair(cx, cz, aisleDir, labelPrefix) {
    // Low wood + frosted glass privacy dividers framing north & south ends of the booth pair
    for (const dz of [-2.35, 2.35]) {
      box(cx, 0, cz + dz, 3.6, 1.18, 0.16, darkWoodMat, { solid: true });
      box(cx, 1.18, cz + dz, 3.5, 0.46, 0.05, cyanFrostMat);
      box(cx, 1.64, cz + dz, 3.64, 0.06, 0.14, '#5a3b28');
    }
    // Dark-brown wooden lounge table in center
    box(cx, 0, cz, 1.5, 0.08, 0.56, '#2b221e', { metalness: 0.45 });
    box(cx, 0.08, cz, 0.22, 0.64, 0.22, '#2b221e', { metalness: 0.45 });
    box(cx, 0.72, cz, 2.6, 0.09, 1.18, darkWoodMat, { solid: true });
    // Small drink cups / tablet props on wood table
    box(cx - 0.52, 0.81, cz - 0.18, 0.12, 0.12, 0.12, '#f2f6f2');
    box(cx + 0.48, 0.81, cz + 0.16, 0.34, 0.025, 0.24, '#1f2e38');
    box(cx + 0.48, 0.836, cz + 0.16, 0.28, 0.01, 0.18, '#7cf0e4', { basic: true });

    // North & South Apple-Green vertical-stitched leather bench sofas facing the table
    for (const [sz, yaw, suffix] of [
      [cz - 1.58, 0, '北側卡座'],
      [cz + 1.58, Math.PI, '南側卡座'],
    ]) {
      const g = new THREE.Group();
      g.position.set(cx, 0, sz);
      g.rotation.y = yaw;
      root.add(g);
      // Dark wood base plinth
      box(0, 0, 0, 2.95, 0.2, 0.84, boothBaseMat, { parent: g });
      // Apple-green stitched leather seat cushion
      box(0, 0.2, 0.04, 2.9, 0.28, 0.78, appleLeatherMat, { parent: g });
      // Tall apple-green stitched leather backrest
      box(0, 0.46, -0.34, 2.9, 0.74, 0.22, appleLeatherMat, { parent: g });
      // Rolled olive-green top bolster
      box(0, 1.18, -0.34, 2.92, 0.1, 0.24, '#64b046', { parent: g, roughness: 0.55 });
      const benchSolid = collision.add({ x: cx, y: 0, z: sz, w: 2.96, h: 1.25, d: 0.88 });
      // Interactive seat with exit pointing cleanly into the central concourse aisle
      const exitX = cx + aisleDir * 2.15;
      const seatHeading = Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI));
      objects.push({
        x: cx,
        y: 0.62,
        z: sz,
        name: `蘋果綠皮質交誼卡座（${labelPrefix}${suffix}）`,
        type: 'seat',
        yaw: seatHeading,
        seat: { x: cx, y: 0, z: sz + Math.cos(yaw) * 0.08 },
        exits: [{ x: exitX, y: 0, z: sz }],
        solids: [benchSolid],
      });
    }
  }

  // Four Apple-Green Booth Pairs flanking the central concourse (leaving x in [-3.4, 3.4] completely open)
  appleGreenBoothPair(-6.2, 8.0, 1, '西一區');
  appleGreenBoothPair(6.2, 8.0, -1, '東一區');
  appleGreenBoothPair(-6.2, -9.2, 1, '西二區');
  appleGreenBoothPair(6.2, -9.2, -1, '東二區');

  // Frosted pale-cyan backlit slatted glass accent partitions along corridor edges (S3E3)
  cyanSlattedPartition(-3.75, 4.1, 0.2, 2.2, 2.6, 5);
  cyanSlattedPartition(3.75, 4.1, 0.2, 2.2, 2.6, 5);
  cyanSlattedPartition(-3.75, 11.9, 0.2, 2.2, 2.6, 5);
  cyanSlattedPartition(3.75, 11.9, 0.2, 2.2, 2.6, 5);
  cyanSlattedPartition(-3.75, -5.8, 0.2, 1.8, 2.6, 4);
  cyanSlattedPartition(3.75, -5.8, 0.2, 1.8, 2.6, 4);
  // Decorative backlit cyan slatted feature panels flanking the elevator corridor entrance
  cyanSlattedPartition(-7.4, 17.6, 2.6, 0.22, 3.2, 6);
  cyanSlattedPartition(7.4, 17.6, 2.6, 0.22, 3.2, 6);

  // Drink Vending Machine (kind: 'vending') in South-East concourse alcove
  const vendTex = makeVendingTexture();
  box(8.18, 0, 15.0, 0.96, 2.24, 1.56, '#d4e0dc', { solid: true, roughness: 0.45, metalness: 0.28 });
  const vendFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 2.08),
    vendTex ? new THREE.MeshBasicMaterial({ map: vendTex, toneMapped: false }) : mat('#7cd96e', { basic: true }),
  );
  vendFace.position.set(7.68, 1.12, 15.0);
  vendFace.rotation.y = -Math.PI / 2;
  root.add(vendFace);
  box(8.1, 2.24, 15.0, 0.14, 0.08, 1.48, '#7cd96e', { basic: true });
  objects.push({
    x: 7.2,
    y: 1.2,
    z: 15.0,
    name: '交誼區自動販賣機（飲品補給）',
    type: 'terminal',
    kind: 'vending',
    text: '6F 蘋果綠交誼區自動販賣機：提供礦泉水、綠茶與罐裝咖啡。',
  });

  // Floor directory console opposite the vending machine
  consoleDesk(-7.6, 0, 15.0, Math.PI / 2, {
    name: '6F 樓層導覽終端（醫務病房／A 級作戰室）',
    kind: 'directory',
    color: '#233834',
    accent: '#7cd96e',
    text: '6F 配置：西側為大型醫務室與本部住院病房，東側為 A 級部隊豪華作戰室（含 4.5 疊和室與茶水間），中央為蘋果綠交誼卡座區。',
  });

  // =========================================================================
  // 2. WEST WING: LARGE MEDICAL WARD & HOSPITAL ROOMS
  //    x in [-37, -9], z in [-14, 14], H = 4.8 (S1E36-37)
  // =========================================================================
  const MED_H = 4.8;
  const plasterTex = makeHospitalPlasterTexture();
  const medWallMat = plasterTex
    ? mat('#ffffff', { map: plasterTex, roughness: 0.86, metalness: 0.02 })
    : mat('#cdd8cc', { roughness: 0.86, metalness: 0.02 });
  const chairRailMat = mat('#586356', { roughness: 0.62, metalness: 0.12 });
  const medBaseboardMat = mat('#6b7769', { roughness: 0.68 });

  // Floor & bright hospital ceiling
  box(-23, -0.25, 0, 28.4, 0.25, 28.4, '#d3dcd4', { solid: true, roughness: 0.64, metalness: 0.05 });
  box(-23, 0.004, 0, 26.8, 0.01, 4.6, '#c4d2c7', { roughness: 0.58 }); // Central hospital aisle stripe
  box(-23, MED_H, 0, 28.4, 0.35, 28.4, '#eff4ee', { solid: true, roughness: 0.86 });
  // Closure above medical ward ceiling along x = -9
  box(-9, MED_H, 0, 0.32, CONC_H - MED_H, 28.4, concWallMat, { solid: true });

  // Bright neutral-warm hospital ceiling light panels
  for (const lx of [-31.5, -24.5, -17.5, -12.0]) {
    for (const lz of [-8.8, 0, 8.8]) {
      box(lx, MED_H - 0.07, lz, 3.0, 0.07, 1.1, '#cfd9d0');
      box(lx, MED_H - 0.09, lz, 2.78, 0.03, 0.9, '#fffef7', { basic: true });
    }
  }
  const medLight1 = new THREE.PointLight('#fffaf0', 1.05, 30, 1.4);
  medLight1.position.set(-18, 4.1, 0);
  const medLight2 = new THREE.PointLight('#f7fff9', 1.05, 30, 1.4);
  medLight2.position.set(-31, 4.1, 0);
  scene.add(medLight1, medLight2);

  // Outer Medical Ward walls
  box(-23, 0, -14.15, 28.4, MED_H, 0.3, medWallMat, { solid: true }); // North
  box(-23, 0, 14.15, 28.4, MED_H, 0.3, medWallMat, { solid: true }); // South
  box(-37.15, 0, 0, 0.3, MED_H, 28.4, medWallMat, { solid: true }); // West

  // Soft pale sage-green plaster inner skin on the ward face of x = -9 (around ward doorway)
  box(-9.19, 0, -8.8, 0.06, MED_H, 10.4, medWallMat);
  box(-9.19, 0, 6.8, 0.06, MED_H, 14.4, medWallMat);
  box(-9.19, 3.05, -2, 0.06, MED_H - 3.05, 3.6, medWallMat);

  // Continuous dark olive-gray horizontal chair rail (#586356) at mid-height (y = 1.08) & baseboard
  // North wall (skipping recessed sink alcove x in [-17.2, -12.6])
  box(-27.1, 1.08, -13.96, 19.6, 0.13, 0.07, chairRailMat);
  box(-10.85, 1.08, -13.96, 3.3, 0.13, 0.07, chairRailMat);
  box(-27.1, 0, -13.96, 19.6, 0.16, 0.06, medBaseboardMat);
  box(-10.85, 0, -13.96, 3.3, 0.16, 0.06, medBaseboardMat);
  // South wall
  box(-23, 1.08, 13.96, 27.6, 0.13, 0.07, chairRailMat);
  box(-23, 0, 13.96, 27.6, 0.16, 0.06, medBaseboardMat);
  // West wall
  box(-36.96, 1.08, 0, 0.07, 0.13, 27.6, chairRailMat);
  box(-36.96, 0, 0, 0.06, 0.16, 27.6, medBaseboardMat);
  // East wall (ward interior side around doorway)
  box(-9.24, 1.08, -8.8, 0.07, 0.13, 10.2, chairRailMat);
  box(-9.24, 1.08, 6.8, 0.07, 0.13, 14.0, chairRailMat);
  box(-9.24, 0, -8.8, 0.06, 0.16, 10.2, medBaseboardMat);
  box(-9.24, 0, 6.8, 0.06, 0.16, 14.0, medBaseboardMat);

  // Frosted bright daylight hospital windows along West wall
  for (const wz of [-8.0, 0, 8.0]) {
    box(-36.92, 1.48, wz, 0.14, 2.55, 5.4, '#e6ece4');
    box(-36.88, 1.6, wz, 0.05, 2.3, 5.1, '#f4fcf7', { basic: true });
    for (const mz of [-1.7, 0, 1.7]) {
      box(-36.84, 1.6, wz + mz, 0.06, 2.3, 0.07, '#a5b5a8');
    }
  }

  // --- Recessed Sink Alcove (x in [-17.2, -12.6], z in [-14.0, -12.2], facing south) ---
  // Directly modeled on S1E37 4005/story_img_1.jpg
  box(-17.3, 0, -13.1, 0.34, MED_H, 1.9, medWallMat, { solid: true });
  box(-12.5, 0, -13.1, 0.34, MED_H, 1.9, medWallMat, { solid: true });
  box(-14.9, 3.2, -13.1, 5.1, MED_H - 3.2, 1.9, medWallMat); // Recessed alcove soffit
  // Dark-brown double-door under-sink cabinet (#4a3224) with horizontal silver handles
  box(-14.9, 0, -13.38, 4.2, 0.84, 0.92, '#4a3224', { solid: true, roughness: 0.62 });
  box(-14.9, 0.06, -12.9, 0.04, 0.72, 0.04, '#2a1b12'); // Center double-door seam
  box(-15.95, 0.06, -12.9, 0.03, 0.72, 0.03, '#2a1b12');
  box(-13.85, 0.06, -12.9, 0.03, 0.72, 0.03, '#2a1b12');
  for (const hx of [-15.35, -14.45, -16.45, -13.35]) {
    box(hx, 0.62, -12.88, 0.34, 0.045, 0.05, '#d5dfe5', { metalness: 0.82, roughness: 0.22 });
  }
  // Off-white countertop + square white basin + chrome faucet + white rinse cup
  box(-14.9, 0.84, -13.34, 4.32, 0.08, 1.02, '#eef2ec', { solid: true, roughness: 0.35 });
  // Square white ceramic basin
  box(-14.9, 0.9, -13.32, 1.06, 0.14, 0.76, '#fbfdfa', { roughness: 0.25 });
  box(-14.9, 0.98, -13.3, 0.82, 0.08, 0.56, '#dce6e3', { roughness: 0.3 });
  // Chrome faucet & lever
  box(-14.9, 0.94, -13.74, 0.09, 0.28, 0.09, '#d8e3e8', { metalness: 0.88, roughness: 0.18 });
  box(-14.9, 1.18, -13.56, 0.06, 0.06, 0.32, '#d8e3e8', { metalness: 0.88, roughness: 0.18 });
  box(-14.78, 1.08, -13.72, 0.14, 0.04, 0.06, '#d8e3e8', { metalness: 0.88, roughness: 0.18 });
  // White rinse cup on counter right next to basin + soap dispenser
  box(-14.08, 0.92, -13.26, 0.11, 0.14, 0.11, '#f8faf8', { roughness: 0.32 });
  box(-15.72, 0.92, -13.42, 0.11, 0.18, 0.11, '#b8e0d4', { roughness: 0.35 });
  // Large rectangular frosted mirror above basin
  box(-14.9, 1.38, -13.9, 3.6, 1.24, 0.08, '#95a39c', { roughness: 0.45 });
  box(-14.9, 1.44, -13.85, 3.44, 1.12, 0.03, '#d6e4e6', { roughness: 0.18, metalness: 0.65 });
  // Horizontal fluorescent fixture above mirror with signature brown end-caps (#5a3b28)
  box(-14.9, 2.74, -13.82, 2.4, 0.12, 0.16, '#f8fff8', { basic: true });
  box(-16.16, 2.72, -13.82, 0.16, 0.16, 0.2, '#5a3b28', { roughness: 0.6 });
  box(-13.64, 2.72, -13.82, 0.16, 0.16, 0.2, '#5a3b28', { roughness: 0.6 });

  // --- 4 Interactive Hospital Beds with Vital Monitors, Privacy Curtain Tracks, IV Stands & Visitor Chairs ---
  const vitalLedMats = [];
  function hospitalBedBay({ bx, bz, headDirZ, bayLabel, addVisitorChair = true }) {
    // headDirZ = -1 means headboard is on north side (patient faces south, yaw = 0)
    // headDirZ = +1 means headboard is on south side (patient faces north, yaw = Math.PI)
    const yaw = headDirZ < 0 ? 0 : Math.PI;
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.rotation.y = yaw;
    root.add(g);

    // Crisp white / cool light-gray steel medical bed frame & legs
    for (const lx of [-0.74, 0.74]) {
      for (const lz of [-1.22, 1.22]) {
        box(lx, 0, lz, 0.09, 0.46, 0.09, '#c6d1ce', { parent: g, metalness: 0.45, roughness: 0.38 });
      }
    }
    box(0, 0.4, 0, 1.68, 0.12, 2.7, '#dfe7e5', { parent: g, metalness: 0.35, roughness: 0.45 });
    // Headboard & footboard
    box(0, 0.48, -1.32, 1.72, 0.72, 0.09, '#d1dcd9', { parent: g, roughness: 0.5 });
    box(0, 0.48, 1.32, 1.72, 0.48, 0.09, '#d1dcd9', { parent: g, roughness: 0.5 });
    // Side safety rails
    for (const sx of [-0.84, 0.84]) {
      box(sx, 0.68, -0.32, 0.05, 0.26, 1.25, '#c4d0cd', { parent: g, metalness: 0.55, roughness: 0.32 });
    }
    // Crisp white mattress & sheet
    box(0, 0.52, 0, 1.56, 0.22, 2.52, '#f5f8f6', { parent: g, roughness: 0.85 });
    // White hospital pillow
    box(0, 0.74, -0.88, 0.94, 0.14, 0.52, '#ffffff', { parent: g, roughness: 0.9 });
    // Folded pale blue-green hospital blanket (#8cc4bc) across lower half of bed
    box(0, 0.73, 0.42, 1.58, 0.09, 1.52, '#8cc4bc', { parent: g, roughness: 0.88 });
    box(0, 0.78, -0.26, 1.58, 0.06, 0.26, '#e8f3f0', { parent: g, roughness: 0.85 });

    // Solid collider for the bed + interactive type: 'bed'
    const bedSolid = collision.add({ x: bx, y: 0, z: bz, w: 1.74, h: 1.05, d: 2.74 });
    const exitX = bx + 1.55;
    const bedHeading = Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI));
    objects.push({
      x: bx,
      y: 0.74,
      z: bz,
      name: `住院病床（${bayLabel}）`,
      type: 'bed',
      yaw: bedHeading,
      seat: { x: bx, y: 0, z: bz },
      exits: [{ x: exitX, y: 0, z: bz }],
      solids: [bedSolid],
    });

    // Bedside nightstand & Trion / Heart-Rate Vital Monitor (left of headboard)
    const monX = bx - 1.48;
    const monZ = bz + headDirZ * 0.92;
    box(monX, 0, monZ, 0.72, 0.76, 0.64, '#dce4df', { solid: true, roughness: 0.58 });
    box(monX, 0.76, monZ, 0.76, 0.04, 0.68, '#eef2ee');
    // Monitor chassis & glowing vital screen
    const monG = new THREE.Group();
    monG.position.set(monX, 0.82, monZ);
    monG.rotation.y = yaw + 0.22;
    root.add(monG);
    box(0, 0, 0, 0.1, 0.28, 0.08, '#465458', { parent: monG });
    box(0, 0.26, 0, 0.68, 0.46, 0.14, '#243238', { parent: monG, roughness: 0.45 });
    const vitTex = makeVitalMonitorTexture(bayLabel);
    const vitScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.38),
      vitTex ? new THREE.MeshBasicMaterial({ map: vitTex, toneMapped: false }) : mat('#5ef28e', { basic: true }),
    );
    vitScreen.position.set(0, 0.49, 0.08);
    monG.add(vitScreen);
    const ledMat = new THREE.MeshBasicMaterial({ color: '#5ef28e', toneMapped: false });
    vitalLedMats.push(ledMat);
    box(0.24, 0.29, 0.08, 0.045, 0.045, 0.02, ledMat, { parent: monG });

    // IV Drip Stand (right of headboard)
    const ivX = bx + 1.24;
    const ivZ = bz + headDirZ * 1.1;
    box(ivX, 0, ivZ, 0.42, 0.04, 0.08, '#9aa8a6', { metalness: 0.65 });
    box(ivX, 0, ivZ, 0.08, 0.04, 0.42, '#9aa8a6', { metalness: 0.65 });
    box(ivX, 0.04, ivZ, 0.04, 2.08, 0.04, '#cbd6d4', { metalness: 0.8, roughness: 0.22 });
    box(ivX, 2.08, ivZ, 0.34, 0.03, 0.03, '#cbd6d4', { metalness: 0.8 });
    box(ivX - 0.12, 1.72, ivZ, 0.12, 0.28, 0.08, '#b4f0f5', { transparent: true, opacity: 0.72 });

    // Overhead Privacy Curtain Track (U-rail suspended from ceiling + tucked side curtains)
    const trackY = 3.05;
    for (const sx of [-2.05, 2.05]) {
      box(bx + sx, trackY, bz, 0.04, 0.05, 3.6, '#b8c4c0', { metalness: 0.65 });
      for (const rz of [-1.6, 1.6]) {
        box(bx + sx, trackY + 0.05, bz + rz, 0.03, MED_H - trackY - 0.05, 0.03, '#b8c4c0', { metalness: 0.65 });
      }
      // Tucked pale-mint privacy curtain gathered neatly near the headboard side
      box(bx + sx, 0.52, bz + headDirZ * 1.25, 0.08, trackY - 0.54, 1.05, '#d5e6dc', { roughness: 0.92 });
    }
    box(bx, trackY, bz - headDirZ * 1.8, 4.14, 0.05, 0.04, '#b8c4c0', { metalness: 0.65 });

    // Visitor Folding Chair placed cleanly on east side of bed, facing west (-PI/2) toward patient
    if (addVisitorChair) {
      seat(bx + 1.56, 0, bz - headDirZ * 0.95, -Math.PI / 2, {
        name: `探病摺疊椅（${bayLabel}）`,
        color: '#6b827a',
        backColor: '#566b64',
        width: 0.56,
        depth: 0.52,
        exitOffset: { x: 0, z: -0.95 },
      });
    }
  }

  hospitalBedBay({ bx: -22.2, bz: -10.8, headDirZ: -1, bayLabel: '1號病床', addVisitorChair: true });
  hospitalBedBay({ bx: -30.6, bz: -10.8, headDirZ: -1, bayLabel: '2號病床', addVisitorChair: false });
  hospitalBedBay({ bx: -22.2, bz: 10.8, headDirZ: 1, bayLabel: '3號病床', addVisitorChair: true });
  hospitalBedBay({ bx: -30.6, bz: 10.8, headDirZ: 1, bayLabel: '4號病床', addVisitorChair: false });

  // Medical Supplies Cabinet & Interactive Medical Terminal (kind: 'medical')
  for (const cz of [4.2, 6.2]) {
    box(-10.1, 0, cz, 0.78, 2.28, 1.72, '#e2ebe6', { solid: true, roughness: 0.5 });
    box(-10.5, 1.15, cz, 0.04, 0.95, 1.52, '#bce0dc', { transparent: true, opacity: 0.42, doubleSide: true });
    box(-10.5, 0.08, cz, 0.04, 0.96, 1.52, '#cfdcd5');
  }
  consoleDesk(-12.8, 0, 10.8, Math.PI, {
    name: '本部醫務診斷＆三離子修復終端',
    kind: 'medical',
    color: '#344c47',
    accent: '#7cd96e',
    text: '檢視隊員三離子體完整度、住院觀察紀錄與醫療恢復支援狀態。',
  });
  // Secondary nurse station desk on far West wall
  box(-34.6, 0, 0, 1.35, 0.92, 5.2, '#e4ece7', { solid: true, roughness: 0.52 });
  box(-34.56, 0.92, 0, 1.48, 0.07, 5.36, '#f4f8f5');
  consoleDesk(-33.1, 0, 0, Math.PI / 2, {
    name: '護理站病歷＆三離子監測終端',
    kind: 'medical',
    color: '#2e4542',
    accent: '#55e9ed',
    text: '即時監控本部 1–4 號住院病床之心率與三離子回復曲線。',
  });

  // =========================================================================
  // 3. EAST WING: A-RANK LUXURY STRATEGY SUITE
  //    x in [9, 39], z in [-16, 16], H = 5.4 (S2E10, S3E3, Vol.12-15)
  // =========================================================================
  const ARANK_H = 5.4;
  const mintWallMat = mat('#c8dbd2', { roughness: 0.76, metalness: 0.08 });
  const pilasterMat = mat('#a6bab1', { roughness: 0.65, metalness: 0.14 });
  const slateTrimMat = mat('#263b54', { roughness: 0.48, metalness: 0.3 });

  // Main Hall floor (x in [9, 27], z in [-16, 16])
  box(18, -0.25, 0, 18.4, 0.25, 32.4, '#475756', { solid: true, roughness: 0.68, metalness: 0.14 });
  box(18.2, 0.005, -2.0, 9.8, 0.012, 8.2, '#273d47', { roughness: 0.85 }); // Luxury meeting area rug
  // 4.5-Tatami Side Room floor (x in [27, 39], z in [-16, 0])
  const tatamiTex = makeTatamiTexture();
  const tatamiFloorMat = tatamiTex
    ? mat('#ffffff', { map: tatamiTex, roughness: 0.86, metalness: 0.02 })
    : mat('#9ab074', { roughness: 0.86 });
  box(33, -0.25, -8, 12.2, 0.25, 16.4, tatamiFloorMat, { solid: true });
  // Kitchenette / Pantry floor (x in [27, 39], z in [0, 16])
  box(33, -0.25, 8, 12.2, 0.25, 16.4, '#cfd9d4', { solid: true, roughness: 0.55, metalness: 0.08 });

  // Outer perimeter walls of East Wing
  box(24, 0, -16.15, 30.4, ARANK_H, 0.3, mintWallMat, { solid: true }); // North
  box(24, 0, 16.15, 30.4, ARANK_H, 0.3, mintWallMat, { solid: true }); // South
  box(39.15, 0, 0, 0.3, ARANK_H, 32.4, mintWallMat, { solid: true }); // East
  // Closure wall extensions along x = 9 for z in [-16, -14] and z in [14, 16] (Wait: concourse goes to z=-14..22, so close z in [-16,-14])
  box(9, 0, -15, 0.32, ARANK_H, 2.2, mintWallMat, { solid: true });
  // Mint interior face on East Wing side of x = 9 (around doorway)
  box(9.19, 0, -9.9, 0.06, ARANK_H, 12.2, mintWallMat);
  box(9.19, 0, 7.9, 0.06, ARANK_H, 16.2, mintWallMat);
  box(9.19, 3.24, -2, 0.06, ARANK_H - 3.24, 3.8, mintWallMat);

  // Continuous top dark slate-blue horizontal trim band (#263b54) & vertical pilasters (S2E10)
  box(18, 4.62, -15.96, 17.8, 0.34, 0.08, slateTrimMat);
  box(18, 4.62, 15.96, 17.8, 0.34, 0.08, slateTrimMat);
  box(9.25, 4.62, 0, 0.08, 0.34, 31.6, slateTrimMat);
  for (const px of [11.0, 16.8, 22.4, 26.7]) {
    box(px, 0, -15.9, 0.36, ARANK_H, 0.24, pilasterMat);
    box(px, 0, 15.9, 0.36, ARANK_H, 0.24, pilasterMat);
  }

  // Stepped Recessed Coffered Ceiling across A-Rank Strategy Suite (S2E10 11269/story_img_2.jpg)
  box(24, ARANK_H, 0, 30.4, 0.35, 32.4, '#d3e0da', { solid: true, roughness: 0.8 });
  // Stepped coffer grid beams (two-tier stepped drop soffits)
  for (const bx of [13.5, 18.5, 23.5, 27.0, 33.0]) {
    box(bx, ARANK_H - 0.22, 0, 0.56, 0.22, 31.6, '#b7c9c0');
    box(bx, ARANK_H - 0.34, 0, 0.34, 0.14, 31.6, '#9eb2a9');
  }
  for (const bz of [-11.5, -5.5, 0.5, 6.5, 12.5]) {
    box(24, ARANK_H - 0.22, bz, 29.6, 0.22, 0.56, '#b7c9c0');
    box(24, ARANK_H - 0.34, bz, 29.6, 0.14, 0.34, '#9eb2a9');
  }
  // Glowing recessed coffer light panels inside each stepped bay
  for (const lx of [16.0, 21.0, 30.0, 36.0]) {
    for (const lz of [-8.5, -2.5, 3.5, 9.5]) {
      box(lx, ARANK_H - 0.08, lz, 3.1, 0.05, 3.2, '#f3fffb', { basic: true });
    }
  }
  const aRankLight1 = new THREE.PointLight('#eefaf6', 1.0, 32, 1.4);
  aRankLight1.position.set(18, 4.4, -2);
  const aRankLight2 = new THREE.PointLight('#fff6e5', 0.85, 24, 1.5);
  aRankLight2.position.set(33, 4.0, -8);
  scene.add(aRankLight1, aRankLight2);

  // --- Deep Navy-Blue White-Framed Grid Accent Wall Panel (North-East Main Hall Wall, S3E3) ---
  // x in [17.4, 26.2], z = -15.88
  box(21.8, 0.25, -15.88, 8.8, 4.25, 0.12, '#182947', { roughness: 0.62, metalness: 0.18 });
  // Crisp white grid bars framing the deep navy-blue accent wall
  for (let gx = 17.4; gx <= 26.21; gx += 1.76) {
    box(gx, 0.25, -15.81, 0.09, 4.25, 0.05, '#e8eff5');
  }
  for (let gy = 0.25; gy <= 4.51; gy += 1.06) {
    box(21.8, gy, -15.81, 8.88, 0.09, 0.05, '#e8eff5');
  }

  // --- Large Isometric City-Map Tactical Display Screen mounted over Navy Grid Accent Wall (S2E10) ---
  const isoMapTex = makeIsometricCityMapTexture();
  box(21.8, 1.28, -15.72, 6.8, 3.16, 0.18, '#132133', { roughness: 0.42, metalness: 0.45 });
  const isoMapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(6.46, 2.86),
    isoMapTex ? new THREE.MeshBasicMaterial({ map: isoMapTex, toneMapped: false }) : mat('#55e9ed', { basic: true }),
  );
  isoMapScreen.position.set(21.8, 2.86, -15.61);
  root.add(isoMapScreen);

  // --- Built-in Floor-to-Ceiling Slate-Gray Open Bookshelves with Colorful Binders (S2E10) ---
  const bookshelfTex = makeARankBookshelfTexture();
  const bookshelfMat = bookshelfTex
    ? new THREE.MeshStandardMaterial({ map: bookshelfTex, roughness: 0.72, metalness: 0.14 })
    : mat('#475663', { roughness: 0.72 });
  for (const [bx, bz, rotY] of [
    [13.6, -15.42, 0],
    [15.9, -15.42, 0],
    [12.2, 15.42, Math.PI],
    [14.5, 15.42, Math.PI],
  ]) {
    box(bx, 0, bz, 2.18, 4.5, 0.68, '#475663', { solid: true, roughness: 0.62, metalness: 0.22 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 4.34), bookshelfMat);
    face.position.set(bx, 2.24, bz + (rotY === 0 ? 0.35 : -0.35));
    face.rotation.y = rotY;
    root.add(face);
  }

  // --- Main Strategy Conference Table + Wind-Squad (風間隊) Style Long Sofa ---
  const confX = 18.2;
  const confZ = -2.0;
  // Sleek executive conference table
  for (const lx of [-2.1, 2.1]) {
    box(confX + lx, 0, confZ, 0.24, 0.74, 1.45, '#253542', { metalness: 0.45, roughness: 0.45 });
  }
  box(confX, 0.74, confZ, 5.6, 0.1, 2.1, '#5d4332', { solid: true, roughness: 0.48, metalness: 0.1 });
  box(confX, 0.842, confZ, 4.2, 0.015, 0.56, '#58e2ec', { basic: true });
  // Strategy tablets & milk cup on conference table
  box(confX - 1.4, 0.845, confZ - 0.52, 0.36, 0.025, 0.26, '#1c2b36');
  box(confX + 1.5, 0.845, confZ + 0.52, 0.12, 0.15, 0.12, '#f8fbff');

  // 風間隊 Style Comfortable Long Sofa beside the conference table (south side, z = 0.28)
  const sofaG = new THREE.Group();
  sofaG.position.set(confX, 0, confZ + 2.28);
  sofaG.rotation.y = Math.PI;
  root.add(sofaG);
  box(0, 0, 0, 5.1, 0.18, 0.96, '#23323d', { parent: sofaG });
  box(0, 0.18, 0.04, 4.7, 0.3, 0.88, '#36566b', { parent: sofaG, roughness: 0.84 });
  box(0, 0.46, -0.36, 4.7, 0.62, 0.22, '#2a4659', { parent: sofaG, roughness: 0.85 });
  for (const ax of [-2.42, 2.42]) {
    box(ax, 0.18, 0, 0.24, 0.58, 0.96, '#2a4659', { parent: sofaG, roughness: 0.82 });
  }
  const sofaSolid = collision.add({ x: confX, y: 0, z: confZ + 2.28, w: 5.14, h: 1.08, d: 1.0 });
  objects.push({
    x: confX,
    y: 0.58,
    z: confZ + 2.28,
    name: '風間隊式長沙發（作戰會議席）',
    type: 'seat',
    yaw: 0,
    seat: { x: confX, y: 0, z: confZ + 2.2 },
    exits: [{ x: confX, y: 0, z: confZ + 3.45 }],
    solids: [sofaSolid],
  });

  // 3 Ergonomic strategy chairs on the north side of the conference table
  for (const [ox, idx] of [
    [-1.7, 1],
    [0, 2],
    [1.7, 3],
  ]) {
    seat(confX + ox, 0, confZ - 1.82, 0, {
      name: `A 級作戰會議椅 #${idx}`,
      color: '#2c475c',
      backColor: '#1c3142',
      width: 0.68,
      depth: 0.6,
      exitOffset: { x: 0, z: -1.0 },
    });
  }

  // --- Operator Multi-Monitor Desk (SW corner of East Wing: x in [10.4, 15.8], z in [6.5, 13.0]) ---
  box(12.2, 0, 11.4, 3.6, 0.76, 1.0, '#dce5e8', { solid: true, roughness: 0.5 });
  box(10.6, 0, 9.5, 1.0, 0.76, 3.2, '#dce5e8', { solid: true, roughness: 0.5 });
  box(12.2, 0.76, 11.4, 3.68, 0.05, 1.08, '#eef4f7');
  box(10.6, 0.76, 9.5, 1.08, 0.05, 3.28, '#eef4f7');
  const aRankScreens = [
    { x: 11.2, z: 11.45, rotY: Math.PI + 0.3, title: 'A-RANK RADAR' },
    { x: 12.25, z: 11.6, rotY: Math.PI, title: 'CITY MAP LINK' },
    { x: 13.3, z: 11.45, rotY: Math.PI - 0.3, title: 'SQUAD TRION' },
  ];
  for (const scr of aRankScreens) {
    const sg = new THREE.Group();
    sg.position.set(scr.x, 0.81, scr.z);
    sg.rotation.y = scr.rotY;
    root.add(sg);
    box(0, 0, 0, 0.1, 0.24, 0.08, '#233544', { parent: sg });
    box(0, 0.22, -0.02, 0.96, 0.54, 0.06, '#152430', { parent: sg });
    const stex = makeOpMonitorTexture(scr.title, '#7cd96e');
    const sp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.46),
      stex ? new THREE.MeshBasicMaterial({ map: stex, toneMapped: false }) : mat('#7cd96e', { basic: true }),
    );
    sp.position.set(0, 0.49, 0.02);
    sg.add(sp);
  }
  seat(12.4, 0, 9.6, 0, {
    name: 'A 級操作員多螢幕工作椅',
    color: '#284052',
    backColor: '#1b2e3d',
    width: 0.68,
    depth: 0.62,
    exitOffset: { x: 1.05, z: 0 },
  });

  // Loadout terminal in Main Hall
  consoleDesk(12.0, 0, -11.4, 0, {
    name: 'A 級作戰室觸發器配裝終端',
    kind: 'loadout',
    color: '#203647',
    accent: '#7cd96e',
    text: '檢視並調整 A 級部隊規格主副手觸發器配置。',
  });

  // --- Bailout Recovery Mat Alcove (South-East Main Hall: x in [18.5, 25.5], z in [10.4, 15.6]) ---
  box(21.8, 0.008, 12.8, 6.2, 0.02, 4.6, '#213344', { roughness: 0.72 });
  box(21.8, 0.015, 10.52, 6.2, 0.015, 0.09, '#55e9ed', { basic: true });
  // Padded dark navy-blue Bailout recovery mat (interactive bed!)
  box(21.8, 0.2, 13.0, 2.8, 0.14, 1.9, '#889aa6', { metalness: 0.6, roughness: 0.34 });
  box(21.8, 0.34, 13.0, 2.66, 0.24, 1.76, '#1d2d4a', { roughness: 0.82 });
  box(20.72, 0.58, 13.0, 0.44, 0.13, 1.62, '#273c61', { roughness: 0.8 });
  const bailoutSolid = collision.add({ x: 21.8, y: 0, z: 13.0, w: 2.84, h: 0.72, d: 1.94 });
  objects.push({
    x: 21.8,
    y: 0.6,
    z: 13.0,
    name: 'A 級作戰室緊急脫離回收墊（Bailout Mat）',
    type: 'bed',
    yaw: -Math.PI / 2,
    seat: { x: 21.8, y: 0, z: 13.0 },
    exits: [{ x: 21.8, y: 0, z: 11.4 }],
    solids: [bailoutSolid],
  });
  // Overhead Bailout recovery duct chute
  box(21.8, 3.65, 15.48, 5.2, 1.7, 0.62, '#1d2e3d', { metalness: 0.45 });
  const aRankBailoutMat = new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
  box(21.8, 3.75, 15.14, 4.8, 0.1, 0.08, aRankBailoutMat);
  sign(21.8, 4.42, 15.14, 4.6, 0.62, Math.PI, 'BAILOUT RECOVERY', '緊急脫離回收墊', '#55e9ed', '#0f1f2d');

  // --- Interior Partition Wall Separating Main Hall (x < 27) from 4.5-Tatami Room & Kitchenette (x > 27) ---
  // Partition runs at x = 27:
  //   - z in [-16, -9.8]: solid wall (len 6.2, cz = -12.9)
  //   - z in [-9.8, -6.4]: OPEN shoji doorway into 4.5-Tatami Room (w = 3.4, h = 2.8)
  //   - z in [-6.4, 4.4]: solid wall (len 10.8, cz = -1.0)
  //   - z in [4.4, 7.8]: OPEN doorway into Kitchenette / Pantry (w = 3.4, h = 2.8)
  //   - z in [7.8, 16]: solid wall (len 8.2, cz = 11.9)
  box(27, 0, -12.9, 0.28, ARANK_H, 6.2, mintWallMat, { solid: true });
  box(27, 2.8, -8.1, 0.28, ARANK_H - 2.8, 3.4, mintWallMat, { solid: true });
  box(27, 0, -1.0, 0.28, ARANK_H, 10.8, mintWallMat, { solid: true });
  box(27, 2.8, 6.1, 0.28, ARANK_H - 2.8, 3.4, mintWallMat, { solid: true });
  box(27, 0, 11.9, 0.28, ARANK_H, 8.2, mintWallMat, { solid: true });
  // Wall separating 4.5-Tatami Side Room (z < 0) from Kitchenette (z > 0) at z = 0, x in [27, 39]
  box(33, 0, 0, 12.2, ARANK_H, 0.28, mintWallMat, { solid: true });

  // Wooden shoji door trim around Tatami Room entrance (x = 27, z = -8.1)
  box(27, 2.74, -8.1, 0.36, 0.14, 3.6, '#7a5233');
  for (const sz of [-9.76, -6.44]) {
    box(27, 0, sz, 0.36, 2.82, 0.14, '#7a5233');
  }
  sign(26.82, 3.45, -8.1, 3.6, 0.68, -Math.PI / 2, '4.5 疊獨立和室', 'A-RANK TATAMI ROOM', '#e8c47a', '#241b12');

  // Trim & sign for Kitchenette entrance (x = 27, z = 6.1)
  box(27, 2.74, 6.1, 0.36, 0.14, 3.6, '#2b4459');
  for (const sz of [4.44, 7.76]) {
    box(27, 0, sz, 0.36, 2.82, 0.14, '#2b4459');
  }
  sign(26.82, 3.45, 6.1, 3.6, 0.68, -Math.PI / 2, '茶水間＆專屬廚房', 'A-RANK KITCHENETTE', '#7cd96e', '#142621');

  // --- ZONE B: A-Rank Exclusive 4.5-Tatami Side Room (x in [27, 39], z in [-16, 0]) ---
  // Warm Japanese wood wainscot & shoji lattice accents inside the tatami room
  const warmWoodMat = mat('#8a5d3b', { roughness: 0.65 });
  box(33, 0, -0.18, 11.6, 0.16, 0.08, warmWoodMat);
  box(33, 0, -15.92, 11.6, 0.16, 0.08, warmWoodMat);
  box(38.92, 0, -8, 0.08, 0.16, 15.6, warmWoodMat);
  // Decorative backlit shoji screen panels along East wall of Tatami Room
  for (const sz of [-10.5, -5.5]) {
    box(38.9, 0.45, sz, 0.1, 2.6, 3.4, '#7d5434');
    box(38.86, 0.56, sz, 0.04, 2.38, 3.16, '#fff8e6', { basic: true });
    for (let gy = 1.05; gy <= 2.55; gy += 0.5) {
      box(38.83, gy, sz, 0.04, 0.04, 3.18, '#7d5434');
    }
    for (let gz = -1.0; gz <= 1.0; gz += 0.66) {
      box(38.83, 0.56, sz + gz, 0.04, 2.38, 0.04, '#7d5434');
    }
  }

  // Low Wooden Kotatsu / Chabudai Table (x = 32.8, z = -7.8)
  // Cozy kotatsu quilt skirt + warm wooden tabletop
  box(32.8, 0.02, -7.8, 2.38, 0.36, 2.38, '#b85c42', { roughness: 0.92 });
  box(32.8, 0.38, -7.8, 2.16, 0.09, 2.16, '#9c683c', { solid: true, roughness: 0.48 });
  // Tea tray, teapot, cups & tangerine bowl on kotatsu
  box(32.8, 0.47, -7.8, 0.64, 0.03, 0.48, '#382418');
  box(32.68, 0.5, -7.82, 0.18, 0.15, 0.18, '#2d453a');
  box(32.95, 0.5, -7.72, 0.1, 0.09, 0.1, '#ebe6da');
  box(33.35, 0.47, -7.42, 0.32, 0.08, 0.32, '#e39434'); // Mikan bowl

  // Exactly 4 Zabuton / Floor Chairs (三輪隊 easter egg: 5-person squad with only 4 chairs!)
  const zabutonPlacements = [
    { x: 32.8, z: -9.55, yaw: 0, exit: { x: 0, z: -0.9 }, label: '和室座椅子 #1' },
    { x: 32.8, z: -6.05, yaw: Math.PI, exit: { x: 0, z: -0.9 }, label: '和室座椅子 #2' },
    { x: 31.05, z: -7.8, yaw: Math.PI / 2, exit: { x: 0, z: -0.9 }, label: '和室座椅子 #3' },
    { x: 34.55, z: -7.8, yaw: -Math.PI / 2, exit: { x: 0, z: -0.9 }, label: '和室座椅子 #4（三輪隊 5 人僅 4 椅彩蛋）' },
  ];
  for (const zb of zabutonPlacements) {
    const zg = new THREE.Group();
    zg.position.set(zb.x, 0, zb.z);
    zg.rotation.y = zb.yaw;
    root.add(zg);
    // Low zabuton seat pad & angled floor chair backrest
    box(0, 0, 0, 0.66, 0.11, 0.66, '#39574a', { parent: zg, roughness: 0.88 });
    box(0, 0.1, -0.28, 0.64, 0.48, 0.1, '#2b4439', { parent: zg, roughness: 0.85, rotX: -0.18 });
    const zbSolid = collision.add({ x: zb.x, y: 0, z: zb.z, w: 0.68, h: 0.55, d: 0.68 });
    const sin = Math.sin(zb.yaw);
    const cos = Math.cos(zb.yaw);
    const ex = zb.x + zb.exit.x * cos + zb.exit.z * sin;
    const ez = zb.z - zb.exit.x * sin + zb.exit.z * cos;
    const zbHeading = Math.atan2(Math.sin(zb.yaw + Math.PI), Math.cos(zb.yaw + Math.PI));
    objects.push({
      x: zb.x,
      y: 0.35,
      z: zb.z,
      name: zb.label,
      type: 'seat',
      yaw: zbHeading,
      seat: { x: zb.x + sin * 0.06, y: 0, z: zb.z + cos * 0.06 },
      exits: [{ x: ex, y: 0, z: ez }],
      solids: [zbSolid],
    });
  }

  // Game-Console & CRT Shelf Corner (太刀川隊・國近柚宇 easter egg, North-East corner x = 36.2, z = -14.6)
  box(36.2, 0, -14.9, 3.0, 0.72, 0.96, '#573c28', { solid: true, roughness: 0.6 });
  // Vintage CRT TV chassis + glowing retro game screen
  box(36.2, 0.72, -14.95, 1.05, 0.82, 0.72, '#343b42', { roughness: 0.52 });
  const crtTex = makeRetroGameScreenTexture();
  const crtMat = crtTex
    ? new THREE.MeshBasicMaterial({ map: crtTex, toneMapped: false })
    : new THREE.MeshBasicMaterial({ color: '#5ef2ff', toneMapped: false });
  const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), crtMat);
  crtScreen.position.set(36.2, 1.14, -14.57);
  root.add(crtScreen);
  // Stacked game consoles, cartridges & controllers beside CRT
  box(35.15, 0.72, -14.88, 0.52, 0.14, 0.42, '#222830');
  box(35.15, 0.86, -14.88, 0.44, 0.1, 0.36, '#d9dfe6');
  box(37.2, 0.72, -14.88, 0.48, 0.12, 0.38, '#2b3e5c');
  // Game cartridge boxes stacked on lower shelf & floor
  const cartColors = ['#e85d5d', '#4eb8e5', '#f2c14b', '#7cd96e', '#9c6de6'];
  for (let i = 0; i < 5; i++) {
    box(35.2 + i * 0.48, 0.18, -14.55, 0.36, 0.24, 0.08, cartColors[i]);
  }
  // Two gamepads on tatami floor in front of CRT
  box(35.8, 0.02, -13.65, 0.24, 0.05, 0.14, '#242c34');
  box(36.5, 0.02, -13.55, 0.24, 0.05, 0.14, '#d8e0e6');
  objects.push({
    x: 36.2,
    y: 1.05,
    z: -14.1,
    name: '太刀川隊・國近柚宇的遊戲主機＆CRT 電視區',
    type: 'terminal',
    kind: 'info',
    text: '【A 級第 1 位・太刀川隊作戰室彩蛋】\n操作員國近柚宇在 4.5 疊和室擺滿了各世代遊戲主機與卡帶，太刀川、出水與唯我常在作戰空檔窩在此徹夜對戰。',
  });

  // Subtle info plaque for Tatami Room squad easter eggs
  sign(
    31.0,
    2.45,
    -15.9,
    4.6,
    0.82,
    0,
    'A 級和室休憩角 · 彩蛋空間',
    '三輪隊 4 張和室椅 · 太刀川隊國近遊戲機台 · 加古隊暖桌',
    '#f2c978',
    '#231b13',
  );

  // --- ZONE C: A-Rank Exclusive Kitchenette / Pantry (x in [27, 39], z in [0, 16]) ---
  const tileTex = makeKitchenTileTexture();
  const tileMat = tileTex
    ? mat('#ffffff', { map: tileTex, roughness: 0.45, metalness: 0.08 })
    : mat('#e8f0ec', { roughness: 0.45 });
  // Ceramic tile backsplash along East & North kitchenette walls
  box(38.94, 0.96, 8, 0.06, 1.55, 15.2, tileMat);
  box(33, 0.96, 0.18, 11.4, 1.55, 0.06, tileMat);

  // Countertop along East wall (x = 37.9, z in [1.2, 12.2])
  box(37.9, 0, 6.7, 1.4, 0.92, 11.0, '#4f3829', { solid: true, roughness: 0.62 });
  box(37.86, 0.92, 6.7, 1.52, 0.08, 11.16, '#f2f6f3', { solid: true, roughness: 0.32 });
  // Stainless sink & faucet (z = 3.2)
  box(37.85, 0.98, 3.2, 0.84, 0.06, 1.12, '#bcc8ce', { metalness: 0.72, roughness: 0.28 });
  box(38.35, 1.0, 3.2, 0.08, 0.34, 0.08, '#d4dfe5', { metalness: 0.85, roughness: 0.2 });
  box(38.18, 1.3, 3.2, 0.32, 0.05, 0.05, '#d4dfe5', { metalness: 0.85, roughness: 0.2 });

  // 加古隊 Fried-Rice Wok Station (z = 8.4): dual stove, cast-iron wok, golden fried rice & range hood!
  box(37.85, 1.0, 8.4, 0.92, 0.08, 1.65, '#262d33', { metalness: 0.6, roughness: 0.35 });
  // Dual gas burner grates
  for (const bz of [7.98, 8.82]) {
    box(37.85, 1.08, bz, 0.42, 0.04, 0.42, '#181d22');
  }
  // Cast-iron fried-rice wok + handle + golden fried rice mound (加古隊彩蛋)
  const wok = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.16, 0.16, 18),
    mat('#262b30', { roughness: 0.42, metalness: 0.68 }),
  );
  wok.position.set(37.84, 1.18, 8.82);
  root.add(wok);
  box(37.4, 1.24, 8.82, 0.36, 0.04, 0.05, '#6e4528'); // Wooden wok handle
  const friedRice = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10),
    mat('#f0c85a', { roughness: 0.78 }),
  );
  friedRice.scale.set(1, 0.42, 1);
  friedRice.position.set(37.84, 1.21, 8.82);
  root.add(friedRice);
  // Overhead stainless range hood above the wok station
  box(37.9, 2.55, 8.4, 1.32, 0.42, 2.1, '#adb9c0', { metalness: 0.68, roughness: 0.3 });
  box(38.25, 2.97, 8.4, 0.56, 2.4, 0.72, '#92a0a8', { metalness: 0.6 });
  // Coffee maker & kettle on counter (z = 11.1)
  box(37.9, 1.0, 11.1, 0.42, 0.48, 0.36, '#232c33', { metalness: 0.45 });
  box(37.82, 1.0, 11.7, 0.24, 0.32, 0.24, '#d8e3e6', { metalness: 0.72 });

  // Refrigerator Stocked with Milk (風間隊 easter egg, x = 35.8, z = 14.9, facing north)
  box(35.8, 0, 15.1, 1.88, 2.48, 1.12, '#dfe8ec', { solid: true, roughness: 0.36, metalness: 0.32 });
  // Illuminated glass-front chiller showcase on upper fridge door visibly stocked with milk cartons!
  box(35.8, 0.96, 14.52, 1.66, 1.38, 0.06, '#1c2b35');
  box(35.8, 1.02, 14.53, 1.54, 1.24, 0.04, '#e6f8ff', { basic: true });
  for (let row = 0; row < 3; row++) {
    const my = 1.06 + row * 0.41;
    box(35.8, my, 14.48, 1.54, 0.03, 0.14, '#7d95a6');
    for (let col = 0; col < 6; col++) {
      const mx = 35.16 + col * 0.255;
      // Crisp white-and-blue BORDER milk cartons (風間隊最愛鮮奶)
      box(mx, my + 0.03, 14.48, 0.15, 0.26, 0.12, '#ffffff');
      box(mx, my + 0.21, 14.48, 0.152, 0.08, 0.125, '#2b78c9');
    }
  }
  // Frosted glass door pane & brushed steel handles
  box(35.8, 0.98, 14.38, 1.62, 1.32, 0.03, '#c8f0fa', { transparent: true, opacity: 0.28, doubleSide: true });
  box(34.96, 1.15, 14.35, 0.05, 0.85, 0.06, '#9cb0bc', { metalness: 0.8 });
  box(36.64, 1.15, 14.35, 0.05, 0.85, 0.06, '#9cb0bc', { metalness: 0.8 });
  sign(35.8, 2.92, 14.52, 2.6, 0.56, Math.PI, 'KAZAMA MILK STOCK', '風間隊常備鮮奶冷藏庫', '#6cd4ff', '#132436');
  objects.push({
    x: 35.8,
    y: 1.25,
    z: 14.0,
    name: '風間隊常備鮮奶冷藏庫（飲品領取）',
    type: 'terminal',
    kind: 'drink',
    text: '【A 級第 3 位・風間隊彩蛋】冷藏庫內滿滿一排冰鎮鮮奶，為風間蒼也隊長最喜愛的常備飲品。',
  });

  // Interactive Food / Pantry Console (kind: 'food')
  consoleDesk(31.2, 0, 14.2, Math.PI, {
    name: 'A 級茶水間＆加古特製炒飯調理台',
    kind: 'food',
    color: '#2e453e',
    accent: '#7cd96e',
    text: 'A 級作戰室專屬廚房與茶水間：備有加古隊特製炒飯、風間隊常備冷藏鮮奶與熱茶點心。',
  });

  // Small Pantry Cafe Bar Table + 2 Stools
  box(32.2, 0, 5.8, 0.18, 0.84, 0.18, '#2d373d', { metalness: 0.5 });
  box(32.2, 0.84, 5.8, 1.6, 0.08, 1.6, '#d9e3de', { solid: true, roughness: 0.42 });
  seat(32.2, 0, 4.35, 0, {
    name: '茶水間吧檯椅 #1',
    color: '#64b046',
    backColor: '#4c8f35',
    width: 0.56,
    depth: 0.52,
    exitOffset: { x: 0, z: -0.95 },
  });
  seat(32.2, 0, 7.25, Math.PI, {
    name: '茶水間吧檯椅 #2',
    color: '#64b046',
    backColor: '#4c8f35',
    width: 0.56,
    depth: 0.52,
    exitOffset: { x: 0, z: -0.95 },
  });

  // =========================================================================
  // 4. ANIMATIONS (Vital Monitor Heartbeat LED & Bailout Status Strip)
  // =========================================================================
  updaters.push((_dt, elapsed) => {
    const beat = 0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(elapsed * 3.8)), 4);
    for (const m of vitalLedMats) {
      m.color.setRGB(0.25 * beat, 0.95 * beat, 0.48 * beat);
    }
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 2.4);
    aRankBailoutMat.color.setRGB(0.32 * pulse, 0.92 * pulse, 0.96 * pulse);
  });

  // =========================================================================
  // 5. MAP ZONES & FINALIZE
  // =========================================================================
  addZone(-9, 9, -14, 22, '蘋果綠隊員交誼卡座區', '#559648');
  addZone(-37, -9, -14, 14, '大型醫務室＆本部住院病房', '#6e9480');
  addZone(9, 27, -16, 16, 'A 級部隊豪華作戰室', '#35665e');
  addZone(27, 39, -16, 0, 'A 級 4.5 疊獨立和室', '#7e8f58');
  addZone(27, 39, 0, 16, 'A 級茶水間＆專屬廚房', '#4e7d6e');

  const mapBounds = { xMin: -39, xMax: 41, zMin: -18, zMax: 28 };

  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: {
      elevatorSpawn: elev.spawn,
      elevatorOutside: elev.outside,
    },
  });
}
