import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

function makeModuleFloorTexture(repeatX = 12, repeatY = 8) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8d4d8';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      const tones = ['#cad6da', '#c3d0d5', '#cedae0', '#c6d2d7'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c) % tones.length];
          ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        }
      }
      ctx.strokeStyle = '#9fb0b8';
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
    { repeatX, repeatY },
  );
}

function makeWaterTileTexture(repeatX = 4, repeatY = 4) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#b9cfd6';
      ctx.fillRect(0, 0, w, h);
      const cols = 8;
      const rows = 8;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#bfd6de' : '#b2cad3';
          ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
        }
      }
      ctx.strokeStyle = '#8aa8b3';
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
    { repeatX, repeatY },
  );
}

function makeHallFloorTexture(repeatX = 8, repeatY = 7) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#0f1a24';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      ctx.strokeStyle = '#182a3a';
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
      ctx.strokeStyle = 'rgba(85, 224, 232, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.strokeRect(i * cw + 6, j * ch + 6, cw - 12, ch - 12);
        }
      }
    },
    { repeatX, repeatY },
  );
}

function makeSealedDoorPlaqueTexture(title, subtitle, accent = '#ff5a5a') {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#15222c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = accent;
    ctx.fillRect(16, 16, w - 32, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SEALED · LOCKED DOOR', w / 2, 37);
    ctx.fillStyle = '#edf7fb';
    ctx.font = '700 32px sans-serif';
    ctx.fillText(title, w / 2, 128, w - 48);
    ctx.fillStyle = '#ff9c9c';
    ctx.font = '600 26px sans-serif';
    ctx.fillText(subtitle, w / 2, 192, w - 48);
  });
}

function makeWaterGaugeTexture(zoneLabel, liters, maxLiters) {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    const ratio = Math.max(0, Math.min(1, liters / maxLiters));
    ctx.fillStyle = '#0c1c28';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c8db3';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    // Header
    ctx.fillStyle = '#143347';
    ctx.fillRect(14, 14, w - 28, 66);
    ctx.fillStyle = '#7be6ff';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WATER RESERVE', w / 2, 34);
    ctx.fillStyle = '#e4faff';
    ctx.font = '700 22px sans-serif';
    ctx.fillText(zoneLabel, w / 2, 62);

    // Vertical tank bar background
    const barX = 46;
    const barY = 98;
    const barW = 92;
    const barH = 300;
    ctx.fillStyle = '#07131c';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#4fbbe8';
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barW, barH);

    // Segmented glowing water fill
    const segs = 12;
    const litSegs = Math.round(ratio * segs);
    const segH = (barH - 16) / segs;
    for (let i = 0; i < segs; i++) {
      const sy = barY + barH - 8 - (i + 1) * segH + 3;
      const isLit = i < litSegs;
      ctx.fillStyle = !isLit ? '#122634' : i < 2 ? '#f0a642' : '#35c6ff';
      ctx.fillRect(barX + 8, sy, barW - 16, segH - 5);
    }

    // Graduation ticks & percent labels on right
    ctx.fillStyle = '#8cd6f0';
    ctx.font = '600 18px monospace';
    ctx.textAlign = 'left';
    for (const [pct, frac] of [
      ['100%', 0],
      ['75%', 0.25],
      ['50%', 0.5],
      ['25%', 0.75],
      ['0%', 1],
    ]) {
      const ty = barY + barH * frac;
      ctx.fillRect(barX + barW + 6, ty - 1, 14, 2);
      ctx.fillText(pct, barX + barW + 24, ty + 2);
    }

    // Digital liter readout footer
    ctx.fillStyle = '#122b3d';
    ctx.fillRect(16, 416, w - 32, 78);
    ctx.fillStyle = '#5ee8ff';
    ctx.font = '700 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${liters} L`, w / 2, 444);
    ctx.fillStyle = '#9fd7e8';
    ctx.font = '600 18px monospace';
    ctx.fillText(`MAX ${maxLiters} L · ${Math.round(ratio * 100)}%`, w / 2, 476);
  });
}

function makeTrionReserveGaugeTexture() {
  return makeCanvasTexture(256, 768, (ctx, w, h) => {
    ctx.fillStyle = '#091822';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#55e9ed';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = '#113040';
    ctx.fillRect(14, 14, w - 28, 86);
    ctx.fillStyle = '#6be3c5';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('設備三離子殘量', w / 2, 40);
    ctx.fillStyle = '#b4f8ff';
    ctx.font = '600 18px monospace';
    ctx.fillText('MODULE 07 TRION', w / 2, 74);

    // 14 vertical segmented energy bars
    const bx = 42;
    const by = 118;
    const bw = 110;
    const bh = 500;
    ctx.fillStyle = '#051018';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#3c8ea3';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    const segs = 14;
    const activeSegs = 11; // ~78%
    const stepH = (bh - 18) / segs;
    for (let i = 0; i < segs; i++) {
      const sy = by + bh - 9 - (i + 1) * stepH + 4;
      let fill = '#132733';
      if (i < activeSegs) {
        if (i < 2) fill = '#ff5e4d';
        else if (i < 4) fill = '#f2b144';
        else fill = '#4af0e0';
      }
      ctx.fillStyle = fill;
      ctx.fillRect(bx + 10, sy, bw - 20, stepH - 6);
    }

    // Scale labels
    ctx.fillStyle = '#9be8f2';
    ctx.font = '600 18px monospace';
    ctx.textAlign = 'left';
    for (const [label, frac] of [
      ['100', 0.02],
      ['75', 0.26],
      ['50', 0.5],
      ['25', 0.74],
      ['00', 0.98],
    ]) {
      const ty = by + bh * frac;
      ctx.fillRect(bx + bw + 6, ty - 1, 14, 2);
      ctx.fillText(`${label}%`, bx + bw + 24, ty + 2);
    }

    // Bottom readout + warning
    ctx.fillStyle = '#112938';
    ctx.fillRect(16, 636, w - 32, 114);
    ctx.fillStyle = '#5ef5dc';
    ctx.font = '700 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('78.4%', w / 2, 670);
    ctx.fillStyle = '#ff9c6e';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('歸零觸發警報・斷電斷水', w / 2, 718);
  });
}

function makePalmScannerTexture() {
  return makeCanvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#071722';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#55e9ed';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#6be3c5';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRION CHARGE PAD', w / 2, 34);

    // Concentric biometric rings
    const cx = w / 2;
    const cy = 166;
    for (const r of [84, 68, 52]) {
      ctx.strokeStyle = 'rgba(85, 233, 237, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stylized glowing cyan handprint
    ctx.fillStyle = '#5ff7ef';
    // Palm base
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20, 34, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    // 4 fingers
    const fingers = [
      { ox: -28, oy: -22, rw: 8, rh: 28, rot: -0.14 },
      { ox: -10, oy: -36, rw: 8.5, rh: 36, rot: -0.04 },
      { ox: 10, oy: -34, rw: 8.5, rh: 35, rot: 0.05 },
      { ox: 28, oy: -20, rw: 7.5, rh: 27, rot: 0.16 },
    ];
    for (const f of fingers) {
      ctx.save();
      ctx.translate(cx + f.ox, cy + f.oy);
      ctx.rotate(f.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, f.rw, f.rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Thumb
    ctx.save();
    ctx.translate(cx - 42, cy + 16);
    ctx.rotate(-0.62);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Scan lines across hand
    ctx.fillStyle = 'rgba(220, 255, 255, 0.72)';
    ctx.fillRect(34, cy - 2, w - 68, 4);

    ctx.fillStyle = '#b4f8ff';
    ctx.font = '700 20px sans-serif';
    ctx.fillText('掌紋三離子充能區', w / 2, 286);
  });
}

function makeLaptopScreenTexture(variant = 0) {
  return makeCanvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0c1f2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16384f';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#6be3c5';
    ctx.fillRect(0, 44, w, 3);

    const titles = [
      '共通課題  ·  遠征模擬測驗 Q-042',
      '特別課題  ·  戰鬥模擬 BATTLE SIM',
      '日程與三離子配分管理  ·  DAY 04',
      '共通課題  ·  近界環境應對演習',
      '特別課題  ·  小隊陣形戰術演習',
    ];
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(titles[variant % titles.length], 16, 24, w - 90);
    ctx.fillStyle = '#6be3c5';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('TRION', w - 16, 24);

    if (variant % 2 === 1) {
      // Battle Sim tactical grid
      ctx.fillStyle = '#091824';
      ctx.fillRect(18, 62, 290, 236);
      ctx.strokeStyle = 'rgba(107, 227, 197, 0.25)';
      ctx.lineWidth = 1;
      for (let gx = 18; gx <= 308; gx += 29) {
        ctx.beginPath();
        ctx.moveTo(gx, 62);
        ctx.lineTo(gx, 298);
        ctx.stroke();
      }
      for (let gy = 62; gy <= 298; gy += 29.5) {
        ctx.beginPath();
        ctx.moveTo(18, gy);
        ctx.lineTo(308, gy);
        ctx.stroke();
      }
      const units = [
        [90, 140, '#5ef2d6'],
        [135, 190, '#5ef2d6'],
        [185, 160, '#5ef2d6'],
        [240, 115, '#ff7373'],
        [262, 220, '#ff7373'],
      ];
      for (const [ux, uy, col] of units) {
        ctx.fillStyle = col;
        ctx.fillRect(ux - 8, uy - 8, 16, 16);
      }
      // Right panel
      ctx.fillStyle = '#122b3d';
      ctx.fillRect(324, 62, 170, 236);
      ctx.fillStyle = '#a4f2ff';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('TURN 08 / 12', 338, 92);
      ctx.fillStyle = '#6be3c5';
      ctx.font = '600 16px monospace';
      ctx.fillText('ALLY UNITS: 5', 338, 134);
      ctx.fillStyle = '#ff8b8b';
      ctx.fillText('ENEMY:      4', 338, 164);
      ctx.fillStyle = '#f2c86b';
      ctx.fillText('SCORE:   +280', 338, 206);
      ctx.fillStyle = '#6be3c5';
      ctx.fillRect(338, 246, 140, 32);
      ctx.fillStyle = '#071a24';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COMMIT MOVE', 408, 263);
    } else {
      // Quiz / Assignment lines
      ctx.fillStyle = '#122a3b';
      ctx.fillRect(18, 62, w - 36, 74);
      ctx.fillStyle = '#dcf8ff';
      ctx.font = '600 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Q42. 遠征艇能源下降至 25% 時，首要配給策略為何？', 30, 92, w - 64);
      ctx.fillStyle = '#8ad6e8';
      ctx.font = '600 15px monospace';
      ctx.fillText('PROGRESS: 42 / 100   ·   TIME LEFT: 01:42:18', 30, 120);

      for (let i = 0; i < 3; i++) {
        const y = 152 + i * 48;
        ctx.fillStyle = i === 1 ? '#1a4a5e' : '#102433';
        ctx.fillRect(18, y, w - 36, 38);
        ctx.strokeStyle = i === 1 ? '#6be3c5' : '#26465c';
        ctx.lineWidth = 2;
        ctx.strokeRect(18, y, w - 36, 38);
        ctx.fillStyle = '#dff8ff';
        ctx.font = '600 17px sans-serif';
        ctx.fillText(
          i === 0 ? '[A] 優先保留非必要娛樂系統' : i === 1 ? '[B] 確保生命維持與通訊終端充電' : '[C] 關閉獨立供電冷鏈設備',
          32,
          y + 20,
        );
      }
    }
  });
}

function makeDispenserLabelTexture(jpLabel, enLabel, accent = '#55e9ed') {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#142633';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = '#f2fcff';
    ctx.font = '700 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(jpLabel, w / 2, 52);
    ctx.fillStyle = accent;
    ctx.font = '700 22px monospace';
    ctx.fillText(`${enLabel} · 10/25/50g`, w / 2, 98);
  });
}

function makeScheduleBoardTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e8f0f2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#264152';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#1c3647';
    ctx.fillRect(24, 24, w - 48, 64);
    ctx.fillStyle = '#eefbff';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('遠征選拔・閉鎖環境試驗  MODULE 07  日程＆規定', 44, 56);

    const rows = [
      ['07:00 – 08:30', '起床・體溫檢查・早餐調理（旋鈕定量出料）', '#28596b'],
      ['09:00 – 12:00', '共通課題（三離子筆電測驗・全室無一般插座）', '#28596b'],
      ['13:00 – 17:00', '特別課題（戰鬥模擬演習 BATTLE SIM）', '#2a6b63'],
      ['21:00 – 22:00', '操作員專用夜間報告個室解鎖（個別回報）', '#943c3c'],
      ['23:00 熄燈', '膠囊床輪值：全體隊員 7 日內必睡滿 1 晚', '#3a4c6e'],
    ];
    rows.forEach(([time, desc, badgeCol], idx) => {
      const y = 114 + idx * 72;
      ctx.fillStyle = badgeCol;
      ctx.fillRect(42, y, 224, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(time, 154, y + 27);
      ctx.fillStyle = '#162a38';
      ctx.font = '700 26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(desc, 290, y + 27, w - 330);
    });
  });
}

function makeElevenSquadMonitorTexture() {
  return makeCanvasTexture(1536, 768, (ctx, w, h) => {
    ctx.fillStyle = '#07111a';
    ctx.fillRect(0, 0, w, h);

    // Top master surveillance bar
    ctx.fillStyle = '#102233';
    ctx.fillRect(0, 0, w, 64);
    ctx.fillStyle = '#55e9ed';
    ctx.fillRect(0, 62, w, 4);
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 28px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('A級審核監控系統  ·  遠征選拔閉鎖環境試驗 11 番隊同步即時監控牆', 28, 32);
    ctx.fillStyle = '#ff6464';
    ctx.font = '700 24px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('● LIVE REC  ·  PHASE 1  ·  DAY 04  14:28', w - 28, 32);

    const squads = [
      { id: '01', name: '01 歌川隊', pts: '1420 PT', trion: 0.84, water: 0.81, col: '#5ee8d8' },
      { id: '02', name: '02 王子隊', pts: '1495 PT', trion: 0.79, water: 0.76, col: '#69c9ff' },
      { id: '03', name: '03 柿崎隊', pts: '1180 PT', trion: 0.73, water: 0.85, col: '#7cd992' },
      { id: '04', name: '04 北添隊', pts: '1265 PT', trion: 0.81, water: 0.78, col: '#f2c16b' },
      { id: '05', name: '05 來馬隊', pts: '1310 PT', trion: 0.86, water: 0.82, col: '#84b8ff' },
      { id: '06', name: '06 古寺隊', pts: '1540 PT', trion: 0.88, water: 0.79, col: '#6be3c5' },
      { id: '07', name: '07 諏訪隊', pts: '1475 PT', trion: 0.78, water: 0.82, col: '#55e9ed', active: true },
      { id: '08', name: '08 二宮隊', pts: '1560 PT', trion: 0.91, water: 0.88, col: '#79a8ff' },
      { id: '09', name: '09 水上隊', pts: '1625 PT', trion: 0.72, water: 0.74, col: '#b695ff' },
      { id: '10', name: '10 村上隊', pts: '1290 PT', trion: 0.8, water: 0.84, col: '#7bd6b2' },
      { id: '11', name: '11 若村隊', pts: '1095 PT', trion: 0.64, water: 0.71, col: '#ff9b73' },
    ];

    const cols = 4;
    const rows = 3;
    const pad = 16;
    const topY = 82;
    const cellW = (w - pad * (cols + 1)) / cols;
    const cellH = (h - topY - pad * (rows + 1)) / rows;

    squads.forEach((sq, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (cellW + pad);
      const y = topY + row * (cellH + pad);

      // Camera feed frame
      ctx.fillStyle = sq.active ? '#102b3b' : '#0b1824';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = sq.active ? '#55e9ed' : '#26465c';
      ctx.lineWidth = sq.active ? 4 : 2;
      ctx.strokeRect(x, y, cellW, cellH);

      // Feed header
      ctx.fillStyle = sq.active ? '#16455c' : '#122638';
      ctx.fillRect(x + 2, y + 2, cellW - 4, 34);
      ctx.fillStyle = '#eefbff';
      ctx.font = '700 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(sq.name, x + 12, y + 19);
      ctx.fillStyle = sq.col;
      ctx.font = '700 18px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(sq.pts, x + cellW - 12, y + 19);

      // Miniature sealed-module camera view (desks + central pillar + 5 squad dots)
      const vx = x + 12;
      const vy = y + 44;
      const vw = cellW - 24;
      const vh = cellH - 86;
      ctx.fillStyle = '#07131d';
      ctx.fillRect(vx, vy, vw, vh);
      ctx.strokeStyle = 'rgba(107, 227, 197, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx + 6, vy + 6, vw - 12, vh - 12);
      // Mini desks
      ctx.fillStyle = '#1b3547';
      for (let d = 0; d < 5; d++) {
        ctx.fillRect(vx + 18 + d * ((vw - 56) / 4), vy + 18 + (d % 2) * 34, 24, 14);
      }
      // Central pillar marker
      ctx.fillStyle = '#387e91';
      ctx.fillRect(vx + vw / 2 - 8, vy + vh / 2 - 8, 16, 16);
      // 5 squad member dots
      for (let m = 0; m < 5; m++) {
        const mx = vx + 28 + ((m * 63 + idx * 17) % (vw - 56));
        const my = vy + 24 + ((m * 37 + idx * 23) % (vh - 44));
        ctx.fillStyle = sq.col;
        ctx.beginPath();
        ctx.arc(mx, my, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff6b6b';
      ctx.font = '700 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`CAM-${sq.id}  REC`, vx + 8, vy + 16);

      // Bottom telemetry strip: Trion & Water mini bars
      const ty = y + cellH - 34;
      ctx.fillStyle = '#8cc7db';
      ctx.font = '600 13px monospace';
      ctx.fillText('TRN', x + 12, ty + 14);
      ctx.fillStyle = '#162b3b';
      ctx.fillRect(x + 44, ty + 7, 110, 14);
      ctx.fillStyle = sq.trion < 0.7 ? '#f2b144' : '#55e9ed';
      ctx.fillRect(x + 44, ty + 7, Math.round(110 * sq.trion), 14);

      ctx.fillStyle = '#8cc7db';
      ctx.fillText('H2O', x + 170, ty + 14);
      ctx.fillStyle = '#162b3b';
      ctx.fillRect(x + 202, ty + 7, 110, 14);
      ctx.fillStyle = '#47b8ff';
      ctx.fillRect(x + 202, ty + 7, Math.round(110 * sq.water), 14);
    });

    // Slot 12 (Bottom-Right): Overall Evaluation & Telemetry Summary
    const sx = pad + 3 * (cellW + pad);
    const sy = topY + 2 * (cellH + pad);
    ctx.fillStyle = '#0d2130';
    ctx.fillRect(sx, sy, cellW, cellH);
    ctx.strokeStyle = '#6be3c5';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx, sy, cellW, cellH);

    ctx.fillStyle = '#15384d';
    ctx.fillRect(sx + 2, sy + 2, cellW - 4, 34);
    ctx.fillStyle = '#6be3c5';
    ctx.font = '700 19px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('A級審核即時統計 · TELEMETRY', sx + 12, sy + 19);

    const leaders = [
      ['1ST  09 水上隊', '1625 PT', '#b695ff'],
      ['2ND  08 二宮隊', '1560 PT', '#79a8ff'],
      ['3RD  06 古寺隊', '1540 PT', '#6be3c5'],
      ['4TH  02 王子隊', '1495 PT', '#69c9ff'],
      ['5TH  07 諏訪隊', '1475 PT', '#55e9ed'],
    ];
    leaders.forEach(([nm, sc, col], idx) => {
      const ly = sy + 58 + idx * 27;
      ctx.fillStyle = '#ddf7ff';
      ctx.font = '600 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(nm, sx + 16, ly);
      ctx.fillStyle = col;
      ctx.font = '700 16px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(sc, sx + cellW - 16, ly);
    });
  });
}

function makeJudgeTerminalTexture(label) {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#091926';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4fc9e6';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#133147';
    ctx.fillRect(12, 12, w - 24, 42);
    ctx.fillStyle = '#e8fbff';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`A級審核終端 · ${label}`, 24, 33);

    const metrics = [
      ['課題達成度', 0.84, '#55e9ed'],
      ['部隊協調性', 0.78, '#6be3c5'],
      ['狀況判斷力', 0.89, '#7cb8ff'],
    ];
    metrics.forEach(([mLabel, val, col], idx) => {
      const y = 84 + idx * 52;
      ctx.fillStyle = '#b4e4f2';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(mLabel, 24, y);
      ctx.fillStyle = '#142c3d';
      ctx.fillRect(156, y - 12, 260, 24);
      ctx.fillStyle = col;
      ctx.fillRect(156, y - 12, Math.round(260 * val), 24);
      ctx.fillStyle = '#eefbff';
      ctx.font = '700 18px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(val * 100)}`, w - 24, y);
      ctx.textAlign = 'left';
    });
  });
}

function buildBed(ctx, { x, y = 0, z, w, d, yaw = 0, name, blanketColor = '#466a7d', exit }) {
  // Metal frame + mattress + pillow + blanket
  const solid = ctx.box(x, y, z, w, 0.34, d, '#889ba6', { solid: true, roughness: 0.45, metalness: 0.45 }).collider;
  ctx.box(x, y + 0.34, z, w - 0.08, 0.2, d - 0.08, '#eef4f7', { roughness: 0.82 });

  const alongX = w >= d;
  if (alongX) {
    // Pillow on west end, blanket covering east 68%
    ctx.box(x - w * 0.34, y + 0.54, z, w * 0.22, 0.14, d * 0.72, '#ffffff', { roughness: 0.88 });
    ctx.box(x + w * 0.14, y + 0.54, z, w * 0.68, 0.07, d - 0.04, blanketColor, { roughness: 0.86 });
    ctx.box(x - w / 2 + 0.04, y + 0.34, z, 0.08, 0.52, d, '#6c808c', { roughness: 0.48, metalness: 0.4 });
  } else {
    // Pillow on south/north end depending on yaw
    const headSign = Math.cos(yaw) >= 0 ? -1 : 1;
    ctx.box(x, y + 0.54, z + headSign * d * 0.34, w * 0.72, 0.14, d * 0.22, '#ffffff', { roughness: 0.88 });
    ctx.box(x, y + 0.54, z - headSign * d * 0.14, w - 0.04, 0.07, d * 0.68, blanketColor, { roughness: 0.86 });
    ctx.box(x, y + 0.34, z + headSign * (d / 2 - 0.04), w, 0.52, 0.08, '#6c808c', { roughness: 0.48, metalness: 0.4 });
  }

  const bedHeading = alongX ? -Math.PI / 2 : Math.cos(yaw) >= 0 ? Math.PI : 0;
  const record = {
    x,
    y: y + 0.6,
    z,
    name,
    type: 'bed',
    yaw: bedHeading,
    seat: { x, y, z },
    exits: [exit],
    solids: [solid],
  };
  ctx.objects.push(record);
  return record;
}

function buildWaterGauge(ctx, { x, y = 1.15, z, rotY = 0, label, liters, maxLiters = 500 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  ctx.root.add(g);

  ctx.box(0, 0, 0, 0.54, 1.12, 0.12, '#1d3240', { parent: g, roughness: 0.45, metalness: 0.45 });
  const tex = makeWaterGaugeTexture(label, liters, maxLiters);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.98),
    tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : ctx.mat('#35c6ff', { basic: true }),
  );
  screen.position.set(0, 0.56, 0.068);
  g.add(screen);
  // Top cyan status indicator bar
  ctx.box(0, 1.12, 0.02, 0.36, 0.04, 0.06, '#55e9ed', { parent: g, basic: true });
}

function buildWorkDesk(ctx, { x, y = 0, z, rotY = 0, deskIdx, variantIdx }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  ctx.root.add(g);

  // Clean cable-free desk (1.76 m wide x 0.82 m deep, height 0.76 m)
  ctx.box(0, 0.72, 0, 1.76, 0.06, 0.82, '#e6eef2', { parent: g, roughness: 0.46, metalness: 0.12 });
  ctx.box(0, 0.66, 0, 1.66, 0.06, 0.72, '#c5d2d9', { parent: g, roughness: 0.55 });
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.32, 0.32]) {
      ctx.box(lx, 0, lz, 0.06, 0.72, 0.06, '#677c8a', { parent: g, metalness: 0.5, roughness: 0.38 });
    }
  }
  // Modesty panel
  ctx.box(0, 0.24, -0.34, 1.54, 0.44, 0.04, '#d0dce2', { parent: g, roughness: 0.6 });

  // Solid desk collider aligned to world orientation
  const rotated = Math.abs(Math.sin(rotY)) > 0.5;
  ctx.collision.add({
    x,
    y,
    z,
    w: rotated ? 0.86 : 1.8,
    h: 0.85,
    d: rotated ? 1.8 : 0.86,
  });

  // Trion-powered laptop (centered slightly left on desk)
  const lx = -0.18;
  const lz = -0.02;
  ctx.box(lx, 0.78, lz + 0.08, 0.48, 0.025, 0.34, '#243542', { parent: g, roughness: 0.42, metalness: 0.42 });
  ctx.box(lx, 0.805, lz + 0.08, 0.42, 0.008, 0.18, '#16232e', { parent: g }); // keyboard
  // Hinged display lid tilted back slightly
  const lid = new THREE.Group();
  lid.position.set(lx, 0.8, lz - 0.08);
  lid.rotation.x = -0.22;
  g.add(lid);
  ctx.box(0, 0, 0, 0.48, 0.32, 0.024, '#1b2b38', { parent: lid, roughness: 0.4, metalness: 0.45 });
  const lapTex = makeLaptopScreenTexture(variantIdx);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.27),
    lapTex ? new THREE.MeshBasicMaterial({ map: lapTex, toneMapped: false }) : ctx.mat('#6be3c5', { basic: true }),
  );
  screenMesh.position.set(0, 0.16, 0.015);
  lid.add(screenMesh);

  // Dedicated vertical charging stand holding a battery communication terminal (right side of desk)
  const cx = 0.56;
  const cz = -0.12;
  // Base dock
  ctx.box(cx, 0.78, cz, 0.22, 0.04, 0.2, '#223847', { parent: g, roughness: 0.42, metalness: 0.5 });
  // Vertical charging cradle backplate
  ctx.box(cx, 0.82, cz - 0.06, 0.16, 0.24, 0.04, '#2d495c', { parent: g, roughness: 0.4, metalness: 0.48 });
  // Docked battery communication terminal handset
  ctx.box(cx, 0.84, cz - 0.01, 0.11, 0.22, 0.036, '#152430', { parent: g, roughness: 0.38, metalness: 0.42 });
  ctx.box(cx, 0.91, cz + 0.01, 0.086, 0.11, 0.008, '#5ef0e6', { parent: g, basic: true });
  // Charging LED bar on dock front
  ctx.box(cx, 0.8, cz + 0.095, 0.12, 0.016, 0.014, '#5af29b', { parent: g, basic: true });

  // Small notebook & pen on left corner
  ctx.box(-0.62, 0.78, 0.1, 0.22, 0.018, 0.28, '#f5f8fa', { parent: g });

  // Chair directly in front of desk (+Z in local desk space, facing -Z toward desk)
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const seatDist = 0.95;
  const sx = x + seatDist * sin;
  const sz = z + seatDist * cos;
  ctx.seat(sx, y, sz, rotY + Math.PI, {
    name: `個人作業席 #${deskIdx}（三離子筆電＆通訊充電座）`,
    color: '#345263',
    backColor: '#223845',
    width: 0.62,
    depth: 0.56,
    exitOffset: { x: 0, z: -0.95 },
  });
}

function buildRotaryDispenser(ctx, { x, y, z, rotY = 0, jpLabel, enLabel, powderColor = '#f7f5ee', accent = '#6be3c5' }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  ctx.root.add(g);

  // Wall mounting bracket
  ctx.box(0, 0, -0.02, 0.56, 0.96, 0.08, '#4a606e', { parent: g, roughness: 0.45, metalness: 0.45 });
  // Clear hopper casing
  ctx.box(0, 0.28, 0.16, 0.46, 0.58, 0.3, '#dff4fa', {
    parent: g,
    transparent: true,
    opacity: 0.34,
    roughness: 0.12,
    metalness: 0.1,
  });
  // Powder fill inside hopper
  ctx.box(0, 0.3, 0.16, 0.4, 0.42, 0.24, powderColor, { parent: g, roughness: 0.92 });
  // Top lid
  ctx.box(0, 0.86, 0.16, 0.5, 0.07, 0.34, '#243a4a', { parent: g, roughness: 0.45, metalness: 0.4 });
  // Lower quantitative rotary metering housing & chute
  ctx.box(0, 0.06, 0.15, 0.46, 0.22, 0.28, '#b8c8d1', { parent: g, roughness: 0.42, metalness: 0.38 });
  ctx.box(0, -0.04, 0.15, 0.16, 0.1, 0.16, '#7c8e99', { parent: g, roughness: 0.4, metalness: 0.5 });
  // Prominent rotary dial knob on front
  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.07, 16),
    ctx.mat('#203340', { roughness: 0.38, metalness: 0.52 }),
  );
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0, 0.17, 0.31);
  g.add(knob);
  ctx.box(0, 0.17, 0.345, 0.02, 0.055, 0.02, accent, { parent: g, basic: true });

  // Label plate on top/front
  const tex = makeDispenserLabelTexture(jpLabel, enLabel, accent);
  const labelMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.22),
    tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : ctx.mat(accent, { basic: true }),
  );
  labelMesh.position.set(0, 1.06, 0.06);
  g.add(labelMesh);
}

export function buildSelectionFloor() {
  const ctx = createFloorContext({
    floorId: '15F',
    bg: '#141e26',
    fog: ['#192630', 90, 240],
    ambientColor: '#dff2f8',
    ambientGround: '#2f424e',
    ambientIntensity: 1.55,
    keyColor: '#f5fbff',
    keyIntensity: 1.15,
    keyPos: [20, 42, 24],
    fillColor: '#8ad4e6',
    fillIntensity: 0.65,
    fillPos: [-42, 28, -10],
  });

  const { box, mat, sign, emblem, consoleDesk, seat, slidingDoor, stairs, railing, elevatorBay, addZone, objects, updaters, root, scene } = ctx;

  // =========================================================================
  // 1. CENTRAL ELEVATOR CONCOURSE (x in [-7, 7], z in [8, 24], H = 5.4)
  // =========================================================================
  const H_CONC = 5.4;
  const concPanelTex = makePanelTexture({
    base: '#d8e3e8',
    seam: '#aabbc4',
    cols: 8,
    rows: 2,
    bandY: 0.68,
    bandH: 0.07,
    bandColor: '#223a4d',
    rivets: true,
  });
  const concWallMat = concPanelTex
    ? mat('#ffffff', { map: concPanelTex, roughness: 0.72, metalness: 0.16 })
    : mat('#d8e3e8', { roughness: 0.72, metalness: 0.16 });

  const elev = elevatorBay({ x: 0, y: 0, z: 24, facingYaw: 0 });

  // Concourse floor & walkway strips
  box(0, -0.25, 16, 14.4, 0.25, 16.4, '#6e818e', { solid: true, roughness: 0.66, metalness: 0.18 });
  box(0, 0.005, 16, 4.4, 0.012, 15.2, '#869aa8', { roughness: 0.62 });
  box(0, 0.006, 16, 13.6, 0.012, 3.6, '#8498a6', { roughness: 0.62 });
  for (const gz of [14.2, 17.8]) {
    box(0, 0.01, gz, 13.4, 0.012, 0.1, '#6be3c5', { basic: true });
  }

  // Concourse ceiling & linear recessed fixtures
  box(0, H_CONC, 16, 14.4, 0.35, 16.4, '#c2cfd6', { solid: true, roughness: 0.78 });
  for (const lx of [-3.2, 0, 3.2]) {
    box(lx, H_CONC - 0.08, 16, 0.46, 0.08, 13.4, '#243847');
    box(lx, H_CONC - 0.1, 16, 0.28, 0.04, 13.0, '#ebfbff', { basic: true });
  }

  // Concourse North Wall (z = 8)
  box(0, 0, 7.85, 14.4, H_CONC, 0.3, concWallMat, { solid: true });
  box(0, 1.4, 8.03, 13.8, 0.34, 0.06, '#223a4d');
  emblem(0, 2.85, 8.08, 1.15, 0);
  sign(
    0,
    4.58,
    8.08,
    8.6,
    1.0,
    0,
    'SEL-15F  ·  遠征選拔閉鎖環境試驗設施',
    '← 西側：閉鎖環境試驗艙 MODULE 07   ｜   東側：A級審核官監控大廳 →',
    '#6be3c5',
    '#0d2130',
  );

  // Concourse South Wall flanking elevator bay (z = 24)
  box(-4.75, 0, 24.15, 4.8, H_CONC, 0.3, concWallMat, { solid: true });
  box(4.75, 0, 24.15, 4.8, H_CONC, 0.3, concWallMat, { solid: true });
  box(0, 4.1, 24.15, 4.8, H_CONC - 4.1, 0.3, concWallMat, { solid: true });

  // Concourse West Partition Wall (x = -7) with MODULE 07 Airlock Sliding Door at z = 16 (w = 3.4, h = 3.1)
  box(-7, 0, 11.15, 0.34, H_CONC, 6.3, concWallMat, { solid: true });
  box(-7, 0, 20.85, 0.34, H_CONC, 6.3, concWallMat, { solid: true });
  box(-7, 3.1, 16, 0.34, H_CONC - 3.1, 3.4, concWallMat, { solid: true });
  // Heavy airlock frame around MODULE 07 entry
  for (const jz of [14.15, 17.85]) {
    box(-7, 0, jz, 0.56, 3.35, 0.3, '#1a2c38', { solid: true, metalness: 0.5, roughness: 0.42 });
    box(-6.7, 0.3, jz, 0.05, 2.75, 0.08, '#6be3c5', { basic: true });
  }
  box(-7, 3.12, 16, 0.58, 0.32, 4.0, '#1a2c38', { metalness: 0.5, roughness: 0.42 });
  slidingDoor({
    x: -7,
    y: 0,
    z: 16,
    w: 3.4,
    h: 3.1,
    axis: { x: 0, z: 1 },
    name: '閉鎖環境試驗艙 MODULE 07 氣密滑門',
    color: '#253c4c',
    accent: '#6be3c5',
  });
  sign(
    -6.72,
    4.18,
    16,
    5.2,
    0.96,
    Math.PI / 2,
    'MODULE 07  ·  閉鎖環境試驗艙',
    'AWAY MISSION TEST MODULE（諏訪 7 番隊標準規格）',
    '#6be3c5',
    '#0e222b',
  );

  // Concourse East Partition Wall (x = 7) with A-Rank Monitor Hall Door at z = 16 (w = 3.6, h = 3.2)
  box(7, 0, 11.1, 0.34, H_CONC, 6.2, concWallMat, { solid: true });
  box(7, 0, 20.9, 0.34, H_CONC, 6.2, concWallMat, { solid: true });
  box(7, 3.2, 16, 0.34, H_CONC - 3.2, 3.6, concWallMat, { solid: true });
  for (const jz of [14.05, 17.95]) {
    box(7, 0, jz, 0.54, 3.45, 0.28, '#132230', { solid: true, metalness: 0.5, roughness: 0.42 });
    box(6.7, 0.3, jz, 0.05, 2.85, 0.08, '#55e9ed', { basic: true });
  }
  box(7, 3.22, 16, 0.56, 0.32, 4.2, '#132230', { metalness: 0.5, roughness: 0.42 });
  slidingDoor({
    x: 7,
    y: 0,
    z: 16,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: 'A級審核官監控大廳自動門',
    color: '#1b3042',
    accent: '#55e9ed',
  });
  sign(
    6.72,
    4.22,
    16,
    5.2,
    0.96,
    -Math.PI / 2,
    'A級審核官監控大廳',
    'A-RANK REVIEW MONITOR HALL · 11 番隊同步監控',
    '#55e9ed',
    '#0b1a29',
  );

  // Concourse Info & Directory Terminals (kept clear of center x in [-2.5, 2.5])
  consoleDesk(-4.3, 0, 9.2, 0, {
    name: '15F 遠征選拔試驗導覽終端',
    kind: 'info',
    color: '#1d3444',
    accent: '#6be3c5',
    text: '【遠征選拔試驗・第一階段（閉鎖環境試驗）】\n西側為模擬遠征艇居住空間之標準試驗艙（MODULE 07），內含入口封閉室、單人／雙人寢室、附殘水量儀表之水回區、無一般插座之五人主工作廳、內嵌膠囊床、掌紋三離子充能柱與廚房食糧庫；東側為 A 級隊員與上層部專用之 11 番隊同步監控審核大廳。',
  });
  consoleDesk(4.3, 0, 9.2, 0, {
    name: 'BORDER 總部設施導覽',
    kind: 'directory',
    color: '#1d3444',
    accent: '#55e9ed',
    text: '查閱 BORDER 總部全樓層電梯與處室位置。',
  });

  // =========================================================================
  // 2. WEST WING: 閉鎖環境試驗艙 MODULE 07 (x in [-56, -7], H = 4.2)
  //    Manga Vol. 24-28 (Ch. 207-252) authentic sequential floor plan
  // =========================================================================
  const H_MOD = 4.2;
  const modWallTex = makePanelTexture({
    base: '#e5edf0',
    seam: '#c2cfd6',
    cols: 8,
    rows: 2,
    bandY: 0.88,
    bandH: 0.06,
    bandColor: '#486875',
    rivets: false,
  });
  const modWallMat = modWallTex
    ? mat('#ffffff', { map: modWallTex, roughness: 0.78, metalness: 0.08 })
    : mat('#e5edf0', { roughness: 0.78, metalness: 0.08 });
  const modFloorTex = makeModuleFloorTexture(14, 9);
  const modFloorMat = modFloorTex
    ? mat('#ffffff', { map: modFloorTex, roughness: 0.68, metalness: 0.1 })
    : mat('#c8d4d8', { roughness: 0.68, metalness: 0.1 });
  const waterFloorTex = makeWaterTileTexture(4, 5);
  const waterFloorMat = waterFloorTex
    ? mat('#ffffff', { map: waterFloorTex, roughness: 0.56, metalness: 0.12 })
    : mat('#b9cfd6', { roughness: 0.56, metalness: 0.12 });
  const trimMat = mat('#36505e', { roughness: 0.52, metalness: 0.3 });

  // Continuous Module 07 Floor & Ceiling
  // Corridor + Bedrooms + Water zone footprint: x in [-37, -7], z in [7.5, 25.0]
  box(-22, -0.25, 16.25, 30.4, 0.25, 17.9, modFloorMat, { solid: true });
  box(-22, H_MOD, 16.25, 30.4, 0.3, 17.9, '#d6e1e6', { solid: true, roughness: 0.82 });
  // Main Work Room + Kitchen & Pantry footprint: x in [-56, -37], z in [-8.0, 26.0]
  box(-46.5, -0.25, 9.0, 19.4, 0.25, 34.4, modFloorMat, { solid: true });
  box(-46.5, H_MOD, 9.0, 19.4, 0.3, 34.4, '#d6e1e6', { solid: true, roughness: 0.82 });

  // Clean clinical overhead linear LED light strips along corridor & rooms
  for (let lx = -9.5; lx >= -34.5; lx -= 5.0) {
    box(lx, H_MOD - 0.06, 16.0, 3.4, 0.05, 0.42, '#f2fdff', { basic: true });
  }
  for (const lx of [-51.5, -46.5, -41.5]) {
    for (const lz of [9.5, 15.5, 21.5]) {
      box(lx, H_MOD - 0.06, lz, 3.2, 0.05, 0.86, '#f4fdff', { basic: true });
    }
  }
  for (const lx of [-51.5, -45.5, -39.5]) {
    box(lx, H_MOD - 0.06, -1.5, 3.4, 0.05, 0.72, '#f4fdff', { basic: true });
  }

  // Soft clinical interior point lights inside Module 07
  const modLight1 = new THREE.PointLight('#eefaff', 0.9, 26, 1.5);
  modLight1.position.set(-21, 3.5, 16);
  const modLight2 = new THREE.PointLight('#eefaff', 1.0, 30, 1.4);
  modLight2.position.set(-46.5, 3.6, 15.5);
  const modLight3 = new THREE.PointLight('#f5fcff', 0.85, 24, 1.5);
  modLight3.position.set(-48.5, 3.5, -1.5);
  scene.add(modLight1, modLight2, modLight3);

  // Module 07 Outer Perimeter Walls (x in [-37, -7], z in [7.5, 25.0])
  box(-22, 0, 7.35, 30.4, H_MOD, 0.3, modWallMat, { solid: true }); // North outer wall of bedrooms/water
  box(-22, 0, 25.15, 30.4, H_MOD, 0.3, modWallMat, { solid: true }); // South outer wall of twin/water
  // West/North/South outer walls of Main Work Room + Kitchen/Pantry (x in [-56, -37], z in [-8, 26])
  box(-56.15, 0, 9.0, 0.3, H_MOD, 34.4, modWallMat, { solid: true }); // Far West wall
  box(-46.5, 0, -8.15, 19.4, H_MOD, 0.3, modWallMat, { solid: true }); // Far North wall (Kitchen/Pantry)
  box(-46.5, 0, 26.15, 19.4, H_MOD, 0.3, modWallMat, { solid: true }); // Far South wall (Work Room)
  // East wall of Kitchen/Pantry (x = -37, z in [-8, 7.5]) and short South step (x = -37, z in [25, 26])
  box(-37.0, 0, -0.25, 0.28, H_MOD, 15.8, modWallMat, { solid: true });
  box(-37.0, 0, 25.5, 0.28, H_MOD, 1.2, modWallMat, { solid: true });

  // -------------------------------------------------------------------------
  // 2.1 ENTRY CORRIDOR (x in [-16, -7], z in [14.3, 17.7])
  //     Left & Right sealed doors: Operator Night Report Room (21:00) & Logistics Room
  // -------------------------------------------------------------------------
  // North corridor wall (z = 14.3, x in [-16, -7])
  box(-11.5, 0, 14.18, 9.0, H_MOD, 0.24, modWallMat, { solid: true });
  // South corridor wall (z = 17.7, x in [-16, -7]) with recessed frosted window view into Operator Room
  box(-8.5, 0, 17.82, 3.0, H_MOD, 0.24, modWallMat, { solid: true });
  box(-14.5, 0, 17.82, 3.0, H_MOD, 0.24, modWallMat, { solid: true });
  box(-11.5, 0, 17.82, 3.0, 1.35, 0.24, modWallMat, { solid: true });
  box(-11.5, 2.35, 17.82, 3.0, H_MOD - 2.35, 0.24, modWallMat, { solid: true });
  // Sealed partition closure separating Operator/Logistics alcoves from Section 2 at x = -16
  box(-16.0, 0, 10.9, 0.24, H_MOD, 6.8, modWallMat, { solid: true });
  box(-16.0, 0, 21.35, 0.24, H_MOD, 7.3, modWallMat, { solid: true });

  // SOUTH SEALED DOOR: 操作員專用夜間報告個室（21:00 解鎖）
  // Non-opening sealed door leaf + frosted glass window peeking at desk & glowing laptop inside
  box(-11.5, 0, 17.74, 1.85, 2.55, 0.14, '#8fa3ad', { roughness: 0.5, metalness: 0.25 });
  box(-11.5, 2.55, 17.72, 2.15, 0.16, 0.22, trimMat);
  for (const jx of [-12.5, -10.5]) {
    box(jx, 0, 17.72, 0.16, 2.65, 0.22, trimMat);
  }
  // Frosted glass window inset in upper door panel + interior vignette behind it
  box(-11.5, 1.48, 17.76, 1.05, 0.78, 0.05, '#c6eef7', { transparent: true, opacity: 0.42, doubleSide: true });
  // Visible Operator Room interior hint behind frosted window (desk + glowing laptop + warm ceiling strip)
  box(-11.5, 0, 21.2, 5.2, H_MOD, 0.24, '#cad7dc');
  box(-11.5, 0, 19.8, 1.5, 0.76, 0.75, '#dce5e9');
  box(-11.5, 0.76, 19.8, 0.46, 0.3, 0.32, '#1f3340');
  box(-11.5, 0.9, 19.62, 0.4, 0.22, 0.03, '#6be3c5', { basic: true });
  box(-11.5, 3.6, 19.6, 1.8, 0.05, 0.3, '#fff0cc', { basic: true });

  // Red Lock Indicator LED + Plaque for Operator Night Report Room
  const lockLedMat1 = new THREE.MeshBasicMaterial({ color: '#ff4848', toneMapped: false });
  box(-10.15, 1.38, 17.66, 0.22, 0.36, 0.08, '#16242e');
  box(-10.15, 1.48, 17.61, 0.12, 0.1, 0.04, lockLedMat1);
  const opPlaqueTex = makeSealedDoorPlaqueTexture('操作員專用夜間報告個室', '21:00 解鎖 · LOCKED', '#ff5a5a');
  const opPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.72),
    opPlaqueTex ? new THREE.MeshBasicMaterial({ map: opPlaqueTex, toneMapped: false }) : mat('#ff5a5a', { basic: true }),
  );
  opPlaque.position.set(-9.4, 2.08, 17.64);
  opPlaque.rotation.y = Math.PI;
  root.add(opPlaque);
  objects.push({
    x: -11.5,
    y: 1.35,
    z: 17.2,
    name: '操作員專用夜間報告個室（21:00 解鎖）',
    type: 'terminal',
    kind: 'info',
    text: '目前為上鎖狀態（僅每日 21:00 針對操作員解鎖）。透過霧面玻璃可見內部配有三離子供電筆記型電腦，以及操作員專用的獨立衛浴與夜間回報空間。',
  });

  // NORTH SEALED DOOR: 後勤機密檢修室（封閉）
  box(-11.5, 0, 14.32, 1.9, 2.55, 0.14, '#7d909b', { roughness: 0.52, metalness: 0.32 });
  box(-11.5, 2.55, 14.34, 2.2, 0.16, 0.22, trimMat);
  for (const jx of [-12.52, -10.48]) {
    box(jx, 0, 14.34, 0.16, 2.65, 0.22, trimMat);
  }
  // Caution band across sealed logistics door
  box(-11.5, 1.28, 14.4, 1.72, 0.12, 0.03, '#c94949');
  const lockLedMat2 = new THREE.MeshBasicMaterial({ color: '#ff4848', toneMapped: false });
  box(-12.85, 1.38, 14.36, 0.22, 0.36, 0.08, '#16242e');
  box(-12.85, 1.48, 14.41, 0.12, 0.1, 0.04, lockLedMat2);
  const logPlaqueTex = makeSealedDoorPlaqueTexture('後勤機密檢修室', '封閉管制 · RESTRICTED', '#e06348');
  const logPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.72),
    logPlaqueTex ? new THREE.MeshBasicMaterial({ map: logPlaqueTex, toneMapped: false }) : mat('#e06348', { basic: true }),
  );
  logPlaque.position.set(-9.4, 2.08, 14.36);
  root.add(logPlaque);
  objects.push({
    x: -11.5,
    y: 1.35,
    z: 14.8,
    name: '後勤機密檢修室（封閉）',
    type: 'terminal',
    kind: 'info',
    text: '閉鎖環境試驗艙外圍檢修與評審攝影維護通道，試驗期間全面封閉上鎖。',
  });

  // Entry corridor directional sign
  sign(-7.22, 3.55, 16, 3.1, 0.62, -Math.PI / 2, 'MODULE 07 內部動線', '← 寢室區 · 水回區 · 主工作廳＆廚房', '#6be3c5', '#0e222b');

  // -------------------------------------------------------------------------
  // 2.2 MID SLEEPING QUARTERS (x in [-26, -16])
  //     North: Single Room (1 bed) | South: Twin Room (2 beds)
  // -------------------------------------------------------------------------
  // Partition wall between Bedrooms and Water Zone at x = -26
  box(-26.0, 0, 10.9, 0.24, H_MOD, 6.8, modWallMat, { solid: true });
  box(-26.0, 0, 21.35, 0.24, H_MOD, 7.3, modWallMat, { solid: true });

  // North corridor wall (z = 14.3) with 3.0 m doorway (x in [-22.5, -19.5]) into Single Room
  box(-24.25, 0, 14.18, 3.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-17.75, 0, 14.18, 3.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-21.0, 2.85, 14.18, 3.0, H_MOD - 2.85, 0.24, modWallMat, { solid: true });
  sign(-21.0, 3.35, 14.34, 2.8, 0.56, 0, '單人寢室', 'SINGLE ROOM (1 BED)', '#6be3c5', '#132833');

  // Single Room furnishings (x in [-26, -16], z in [7.5, 14.3])
  buildBed(ctx, {
    x: -23.5,
    y: 0,
    z: 9.2,
    w: 2.2,
    d: 1.18,
    yaw: Math.PI / 2,
    name: '單人房標準床鋪（休息）',
    blanketColor: '#4c7587',
    exit: { x: -23.5, y: 0, z: 10.75 },
  });
  // Bedside nightstand & warm desk lamp
  box(-21.6, 0, 8.25, 0.68, 0.58, 0.58, '#c8d5dc', { solid: true, roughness: 0.6 });
  box(-21.6, 0.58, 8.25, 0.12, 0.24, 0.12, '#4a606e');
  box(-21.6, 0.82, 8.25, 0.34, 0.22, 0.34, '#fff2cf', { basic: true });
  // Wardrobe / Personal Locker on east wall
  box(-16.75, 0, 9.4, 0.92, 2.28, 1.85, '#9cb0ba', { solid: true, roughness: 0.52, metalness: 0.28 });
  box(-17.22, 1.15, 9.0, 0.04, 0.26, 0.05, '#2b404d');
  box(-17.22, 1.15, 9.8, 0.04, 0.26, 0.05, '#2b404d');
  // Small shelf & stool
  box(-19.2, 0, 8.15, 1.8, 1.05, 0.52, '#d1dce2', { solid: true, roughness: 0.6 });

  // South corridor wall (z = 17.7) with 3.0 m doorway (x in [-22.5, -19.5]) into Twin Room
  box(-24.25, 0, 17.82, 3.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-17.75, 0, 17.82, 3.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-21.0, 2.85, 17.82, 3.0, H_MOD - 2.85, 0.24, modWallMat, { solid: true });
  sign(-21.0, 3.35, 17.66, 2.8, 0.56, Math.PI, '雙人寢室', 'TWIN ROOM (2 BEDS)', '#6be3c5', '#132833');

  // Twin Room furnishings (x in [-26, -16], z in [17.7, 25.0])
  buildBed(ctx, {
    x: -24.3,
    y: 0,
    z: 22.8,
    w: 1.18,
    d: 2.2,
    yaw: Math.PI,
    name: '雙人房西側床鋪（休息）',
    blanketColor: '#4a786e',
    exit: { x: -22.9, y: 0, z: 22.8 },
  });
  buildBed(ctx, {
    x: -17.7,
    y: 0,
    z: 22.8,
    w: 1.18,
    d: 2.2,
    yaw: Math.PI,
    name: '雙人房東側床鋪（休息）',
    blanketColor: '#566d8c',
    exit: { x: -19.1, y: 0, z: 22.8 },
  });
  // Central compact shelving & dual bedside lamps between the two beds
  box(-21.0, 0, 24.15, 2.2, 1.22, 0.64, '#cdd8de', { solid: true, roughness: 0.62 });
  for (const lx of [-21.65, -20.35]) {
    box(lx, 1.22, 24.15, 0.1, 0.2, 0.1, '#485d6b');
    box(lx, 1.42, 24.15, 0.28, 0.2, 0.28, '#fff1cc', { basic: true });
  }
  // Two personal storage lockers along north-side flanks inside Twin Room
  box(-24.8, 0, 19.2, 1.1, 2.18, 0.72, '#9cb0ba', { solid: true, roughness: 0.52, metalness: 0.26 });
  box(-17.2, 0, 19.2, 1.1, 2.18, 0.72, '#9cb0ba', { solid: true, roughness: 0.52, metalness: 0.26 });

  // -------------------------------------------------------------------------
  // 2.3 SANITARY & WATER RESERVE SECTION (x in [-37, -26])
  //     North: Toilet + Washbasin | South: Changing Room + Shower
  //     Signature Vertical Water Reserve Gauge beside EVERY water-zone doorway!
  // -------------------------------------------------------------------------
  // Waterproof floor overlays in water-zone cubicles
  box(-31.5, 0.006, 10.9, 10.8, 0.012, 6.4, waterFloorMat);
  box(-31.5, 0.006, 21.35, 10.8, 0.012, 7.0, waterFloorMat);

  // Center dividers separating Toilet/Washbasin (North) and Changing/Shower (South) at x = -31.5
  box(-31.5, 0, 10.9, 0.22, H_MOD, 6.8, modWallMat, { solid: true });
  box(-31.5, 0, 21.35, 0.22, H_MOD, 7.3, modWallMat, { solid: true });

  // North corridor wall (z = 14.3, x in [-37, -26]):
  // Toilet doorway x in [-30.1, -27.5] (2.6 m wide); Washbasin doorway x in [-35.6, -32.8] (2.8 m wide)
  box(-26.75, 0, 14.18, 1.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-31.45, 0, 14.18, 2.7, H_MOD, 0.24, modWallMat, { solid: true });
  box(-36.3, 0, 14.18, 1.4, H_MOD, 0.24, modWallMat, { solid: true });
  box(-28.8, 2.75, 14.18, 2.6, H_MOD - 2.75, 0.24, modWallMat, { solid: true });
  box(-34.2, 2.75, 14.18, 2.8, H_MOD - 2.75, 0.24, modWallMat, { solid: true });

  sign(-28.8, 3.3, 14.34, 2.4, 0.5, 0, '獨立廁所', 'TOILET', '#47b8ff', '#102433');
  sign(-34.2, 3.3, 14.34, 2.4, 0.5, 0, '洗手台區', 'WASHBASIN', '#47b8ff', '#102433');

  // Vertical Water Reserve Gauges beside North water-zone doorways (facing South into corridor)
  buildWaterGauge(ctx, { x: -26.85, y: 1.05, z: 14.34, rotY: 0, label: '廁所供水', liters: 418, maxLiters: 500 });
  buildWaterGauge(ctx, { x: -32.15, y: 1.05, z: 14.34, rotY: 0, label: '洗手台水箱', liters: 386, maxLiters: 500 });

  // Toilet Cubicle interior (x in [-31.5, -26.0], z in [7.5, 14.3])
  box(-28.8, 0, 8.2, 0.62, 0.88, 0.34, '#f2f7fa', { solid: true, roughness: 0.28 }); // flush cistern
  box(-28.8, 0, 8.72, 0.54, 0.44, 0.68, '#ffffff', { solid: true, roughness: 0.25 }); // toilet bowl
  box(-28.8, 0.44, 8.72, 0.52, 0.05, 0.62, '#dbe6ec'); // seat lid
  box(-28.05, 0.82, 8.5, 0.14, 0.22, 0.16, '#dce5ea'); // paper dispenser
  box(-27.2, 1.05, 7.62, 0.45, 0.32, 0.06, '#39576b'); // flush control panel

  // Washbasin Alcove interior (x in [-37.0, -31.5], z in [7.5, 14.3])
  box(-34.25, 0, 8.2, 4.4, 0.84, 0.92, '#d2dfe6', { solid: true, roughness: 0.42 });
  for (const bx of [-35.2, -33.3]) {
    box(bx, 0.84, 8.24, 0.92, 0.08, 0.62, '#ffffff', { roughness: 0.22 }); // sink rim
    box(bx, 0.86, 8.24, 0.72, 0.06, 0.44, '#c7e3f0', { roughness: 0.15 }); // basin
    box(bx, 0.92, 7.9, 0.07, 0.26, 0.18, '#b8c8d2', { metalness: 0.75, roughness: 0.2 }); // faucet
  }
  // Wide mirror + overhead strip light
  box(-34.25, 1.32, 7.56, 4.0, 1.18, 0.06, '#9fc4d6', { roughness: 0.12, metalness: 0.82 });
  box(-34.25, 2.58, 7.64, 3.8, 0.1, 0.14, '#f0fdff', { basic: true });

  // South corridor wall (z = 17.7, x in [-37, -26]):
  // Changing Room doorway x in [-30.1, -27.5] (2.6 m wide); Shower Room doorway x in [-35.6, -33.0] (2.6 m wide)
  box(-26.75, 0, 17.82, 1.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-31.55, 0, 17.82, 2.9, H_MOD, 0.24, modWallMat, { solid: true });
  box(-36.3, 0, 17.82, 1.4, H_MOD, 0.24, modWallMat, { solid: true });
  box(-28.8, 2.75, 17.82, 2.6, H_MOD - 2.75, 0.24, modWallMat, { solid: true });
  box(-34.3, 2.75, 17.82, 2.6, H_MOD - 2.75, 0.24, modWallMat, { solid: true });

  sign(-28.8, 3.3, 17.66, 2.4, 0.5, Math.PI, '更衣室', 'CHANGING ROOM', '#47b8ff', '#102433');
  sign(-34.3, 3.3, 17.66, 2.4, 0.5, Math.PI, '淋浴間', 'SHOWER ROOM', '#47b8ff', '#102433');

  // Vertical Water Reserve Gauges beside South water-zone doorways (facing North into corridor)
  buildWaterGauge(ctx, { x: -26.85, y: 1.05, z: 17.66, rotY: Math.PI, label: '更衣・洗滌水', liters: 405, maxLiters: 500 });
  buildWaterGauge(ctx, { x: -32.25, y: 1.05, z: 17.66, rotY: Math.PI, label: '淋浴殘水量', liters: 342, maxLiters: 500 });

  // Changing Room interior (x in [-31.5, -26.0], z in [17.7, 25.0])
  box(-28.8, 0, 24.3, 2.6, 0.46, 0.62, '#c8d6dd', { solid: true, roughness: 0.65 }); // bench
  box(-26.6, 0, 22.8, 0.72, 1.68, 1.8, '#b5c7d0', { solid: true, roughness: 0.55 }); // bath baskets shelf
  box(-30.7, 0, 23.6, 0.62, 0.58, 0.62, '#9eb5c2', { solid: true, roughness: 0.72 }); // laundry basket

  // Shower Room interior (x in [-37.0, -31.5], z in [17.7, 25.0])
  // Frosted shower privacy screen + chrome fixture + drain grate
  box(-34.2, 0, 21.8, 2.6, 2.25, 0.08, '#c6eef7', { transparent: true, opacity: 0.34, doubleSide: true });
  box(-34.2, 0.015, 23.6, 0.44, 0.02, 0.44, '#6b7e8a', { metalness: 0.68, roughness: 0.35 }); // floor drain
  box(-34.2, 1.05, 24.85, 0.08, 1.25, 0.08, '#c4d4de', { metalness: 0.78, roughness: 0.22 }); // shower rail
  box(-34.2, 2.25, 24.55, 0.22, 0.08, 0.42, '#c4d4de', { metalness: 0.78, roughness: 0.22 }); // shower head
  box(-33.4, 1.15, 24.82, 0.48, 0.14, 0.22, '#dce8ee'); // soap caddy

  // -------------------------------------------------------------------------
  // 2.4 INNERMOST MAIN WORK ROOM (仕事部屋: x in [-56, -37], z in [5.0, 26.0])
  //     5 cable-free work desks (trion laptops + battery communicator stands),
  //     recessed Capsule Bed, and Central Pillar Trion Charge Panel + Gauge
  // -------------------------------------------------------------------------
  // Partition wall at x = -37 separating Water Zone from Main Work Room (open 3.4 m portal z in [14.3, 17.7])
  box(-37.0, 0, 9.65, 0.26, H_MOD, 9.3, modWallMat, { solid: true });
  box(-37.0, 0, 21.85, 0.26, H_MOD, 8.3, modWallMat, { solid: true });
  box(-37.0, 3.0, 16.0, 0.26, H_MOD - 3.0, 3.4, modWallMat, { solid: true });
  sign(-36.82, 3.55, 16.0, 3.6, 0.66, Math.PI / 2, '主工作廳（仕事部屋）', 'MAIN WORK ROOM · 5 席作業區＆膠囊床', '#6be3c5', '#0e222b');

  // --- Central Structural Pillar with Palm-Print Trion Charge Panel & Vertical Trion Reserve Gauge ---
  const PX = -46.5;
  const PZ = 15.5;
  box(PX, 0, PZ, 1.64, H_MOD, 1.64, '#cedbe0', { solid: true, roughness: 0.56, metalness: 0.22 });
  box(PX, 0, PZ, 1.72, 0.22, 1.72, '#304957');
  box(PX, H_MOD - 0.22, PZ, 1.72, 0.22, 1.72, '#304957');

  // East face of central pillar (+X, facing entering players):
  // Left half: Palm-Print Trion Charge Pad | Right half: Tall Vertical Trion Reserve Gauge
  const palmTex = makePalmScannerTexture();
  const palmPadMat = palmTex
    ? new THREE.MeshBasicMaterial({ map: palmTex, toneMapped: false })
    : new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
  box(PX + 0.84, 0.92, PZ - 0.34, 0.08, 0.86, 0.66, '#152936');
  const palmPadMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.74), palmPadMat);
  palmPadMesh.position.set(PX + 0.89, 1.35, PZ - 0.34);
  palmPadMesh.rotation.y = Math.PI / 2;
  root.add(palmPadMesh);

  // Pulsing cyan frame halo around palm scanner
  const palmHaloMat = new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
  box(PX + 0.86, 0.9, PZ - 0.34, 0.04, 0.04, 0.68, palmHaloMat);
  box(PX + 0.86, 1.78, PZ - 0.34, 0.04, 0.04, 0.68, palmHaloMat);

  // Tall Vertical Trion Reserve Gauge right beside the palm pad
  const trionGaugeTex = makeTrionReserveGaugeTexture();
  box(PX + 0.84, 0.68, PZ + 0.36, 0.08, 2.26, 0.64, '#112430');
  const trionGaugeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 2.12),
    trionGaugeTex ? new THREE.MeshBasicMaterial({ map: trionGaugeTex, toneMapped: false }) : mat('#4af0e0', { basic: true }),
  );
  trionGaugeMesh.position.set(PX + 0.89, 1.81, PZ + 0.36);
  trionGaugeMesh.rotation.y = Math.PI / 2;
  root.add(trionGaugeMesh);

  // Repeat Trion Reserve Gauge on West face (-X) so all 5 work desks can monitor trion levels
  const trionGaugeWest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 2.12),
    trionGaugeTex ? new THREE.MeshBasicMaterial({ map: trionGaugeTex, toneMapped: false }) : mat('#4af0e0', { basic: true }),
  );
  trionGaugeWest.position.set(PX - 0.85, 1.81, PZ);
  trionGaugeWest.rotation.y = -Math.PI / 2;
  root.add(trionGaugeWest);

  // Interactive console on East side of Central Trion Pillar
  objects.push({
    x: PX + 1.15,
    y: 1.35,
    z: PZ,
    name: '掌紋三離子充能面板＆設備三離子殘量條',
    type: 'terminal',
    kind: 'info',
    text: '【閉鎖環境試驗艙・三離子供給系統】\n目前設備三離子殘量：78.4%。全艙不設一般交流電源插座，5 台筆記型電腦、通訊終端立座、空調照明、水回與廚具皆需隊員以掌紋向此充能柱注入三離子（僅獨立供電電冰箱例外）。\n警告：殘量歸零將即刻觸發警報並切斷全艙電力與供水！',
  });

  // --- 5 Individual Cable-Free Work Desks ---
  // 3 desks along West wall (facing West toward clean outlet-free wall, chairs on East side)
  buildWorkDesk(ctx, { x: -54.8, y: 0, z: 9.8, rotY: Math.PI / 2, deskIdx: 1, variantIdx: 0 });
  buildWorkDesk(ctx, { x: -54.8, y: 0, z: 15.5, rotY: Math.PI / 2, deskIdx: 2, variantIdx: 1 });
  buildWorkDesk(ctx, { x: -54.8, y: 0, z: 21.2, rotY: Math.PI / 2, deskIdx: 3, variantIdx: 2 });
  // 2 desks along South wall (facing South toward clean outlet-free wall, chairs on North side)
  buildWorkDesk(ctx, { x: -49.2, y: 0, z: 24.8, rotY: Math.PI, deskIdx: 4, variantIdx: 3 });
  buildWorkDesk(ctx, { x: -43.4, y: 0, z: 24.8, rotY: Math.PI, deskIdx: 5, variantIdx: 4 });

  // Schedule & Rules Wall Board on North-East side of Main Work Room
  const schedTex = makeScheduleBoardTexture();
  box(-37.24, 1.5, 9.8, 0.12, 1.9, 3.8, '#264152');
  const schedMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.62, 1.72),
    schedTex ? new THREE.MeshBasicMaterial({ map: schedTex, toneMapped: false }) : mat('#e8f0f2', { basic: true }),
  );
  schedMesh.position.set(-37.32, 2.45, 9.8);
  schedMesh.rotation.y = -Math.PI / 2;
  root.add(schedMesh);

  // --- Built-in Narrow Capsule Bed（內嵌膠囊床）recessed into East wall (z in [19.8, 23.2]) ---
  const CAP_X = -37.85;
  const CAP_Z = 21.5;
  // Recessed outer module cabinet shell (lower storage drawers + upper hood + side bulkheads)
  const capSolid = box(CAP_X, 0, CAP_Z, 1.38, 0.56, 2.95, '#bccad2', { solid: true, roughness: 0.52, metalness: 0.22 }).collider;
  box(CAP_X, 2.02, CAP_Z, 1.44, 0.72, 3.04, '#b8c7d0', { solid: true, roughness: 0.54, metalness: 0.22 });
  box(CAP_X, 0.56, CAP_Z - 1.44, 1.44, 1.46, 0.18, '#a7b8c2', { solid: true, roughness: 0.55 });
  box(CAP_X, 0.56, CAP_Z + 1.44, 1.44, 1.46, 0.18, '#a7b8c2', { solid: true, roughness: 0.55 });
  // Dark interior cozy acoustic lining
  box(-37.22, 0.56, CAP_Z, 0.1, 1.46, 2.74, '#cfdbe0', { roughness: 0.8 });
  // Glowing interior ceiling LED strip inside capsule
  box(CAP_X + 0.08, 1.98, CAP_Z, 0.34, 0.04, 2.15, '#e2fcff', { basic: true });
  // Narrow mattress, pillow, and folded slate-teal blanket
  box(CAP_X + 0.04, 0.56, CAP_Z, 1.12, 0.18, 2.66, '#f2f7fa', { roughness: 0.85 });
  box(CAP_X + 0.04, 0.74, CAP_Z - 0.96, 0.88, 0.14, 0.46, '#ffffff', { roughness: 0.88 });
  box(CAP_X + 0.04, 0.74, CAP_Z + 0.28, 1.06, 0.07, 1.72, '#41697a', { roughness: 0.86 });
  // Sliding privacy curtain rail & partially drawn side curtains
  box(CAP_X - 0.66, 1.96, CAP_Z, 0.06, 0.06, 2.78, '#385263', { metalness: 0.55 });
  box(CAP_X - 0.66, 0.64, CAP_Z - 1.1, 0.05, 1.32, 0.52, '#7c99a8', { roughness: 0.88 });
  box(CAP_X - 0.66, 0.64, CAP_Z + 1.1, 0.05, 1.32, 0.52, '#7c99a8', { roughness: 0.88 });
  // Small interior clock/light control panel
  box(-37.28, 1.15, CAP_Z - 0.85, 0.05, 0.24, 0.32, '#1a2e3b');
  box(-37.31, 1.22, CAP_Z - 0.85, 0.02, 0.09, 0.2, '#6be3c5', { basic: true });
  // Capsule Bed header plaque
  sign(CAP_X - 0.74, 2.42, CAP_Z, 2.6, 0.46, -Math.PI / 2, '膠囊床（遠征艇艙鋪模擬）', '規定：7 日內每人至少睡滿 1 晚', '#6be3c5', '#122633');
  objects.push({
    x: CAP_X - 0.55,
    y: 0.95,
    z: CAP_Z,
    name: '膠囊床（遠征艇艙鋪模擬·7日必睡1晚）',
    type: 'bed',
    yaw: Math.PI / 2,
    seat: { x: CAP_X - 0.15, y: 0, z: CAP_Z },
    exits: [{ x: CAP_X - 1.55, y: 0, z: CAP_Z }],
    solids: [capSolid],
  });

  // -------------------------------------------------------------------------
  // 2.5 KITCHEN & PANTRY (廚房＆食糧庫區: x in [-56, -37], z in [-8.0, 5.0])
  //     Trion appliances, Rotary Dial Quantitative Dispensers (FLOUR/SUGAR/SALT),
  //     Independently-Powered Large Refrigerator, Rear Pantry shelving
  // -------------------------------------------------------------------------
  // Partition wall between Main Work Room & Kitchen at z = 5.0 with wide 6.0 m open archway (x in [-49.5, -43.5])
  box(-52.75, 0, 5.0, 6.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-40.25, 0, 5.0, 6.5, H_MOD, 0.24, modWallMat, { solid: true });
  box(-46.5, 3.05, 5.0, 6.0, H_MOD - 3.05, 0.24, modWallMat, { solid: true });
  sign(-46.5, 3.58, 5.16, 4.4, 0.62, 0, '廚房＆食糧庫區', 'KITCHEN & PANTRY · 三離子調理＆獨立供電冰箱', '#6be3c5', '#0e222b');

  // Stainless / light-gray kitchen counter along West wall (x = -55.2, z in [-5.8, 3.8])
  box(-55.2, 0, -1.0, 1.32, 0.92, 9.6, '#c7d3da', { solid: true, roughness: 0.45, metalness: 0.28 });
  box(-55.2, 0.92, -1.0, 1.4, 0.06, 9.68, '#dfe8ed', { roughness: 0.34, metalness: 0.42 });

  // Kitchen Appliances on counter (from South to North along x = -55.1):
  // 1) Trion-powered induction stove (z = 2.4)
  box(-55.1, 0.98, 2.4, 0.78, 0.05, 1.18, '#1a2730', { roughness: 0.25, metalness: 0.5 });
  for (const sz of [2.1, 2.7]) {
    const burner = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 24), mat('#55e9ed', { basic: true }));
    burner.rotation.x = Math.PI / 2;
    burner.position.set(-55.05, 1.035, sz);
    root.add(burner);
  }
  // Cooking pot sitting on front burner
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.15, 0.16, 18),
    mat('#b5c4cd', { roughness: 0.28, metalness: 0.72 }),
  );
  pot.position.set(-55.05, 1.11, 2.7);
  root.add(pot);

  // 2) Microwave / Oven (z = 0.6)
  box(-55.22, 0.98, 0.6, 0.62, 0.46, 0.78, '#e8eff2', { roughness: 0.42, metalness: 0.25 });
  box(-54.89, 1.04, 0.68, 0.04, 0.32, 0.48, '#1c2b36', { roughness: 0.2, metalness: 0.5 });
  box(-54.89, 1.24, 0.32, 0.04, 0.12, 0.14, '#55e9ed', { basic: true });

  // 3) Toaster (z = -0.55)
  box(-55.12, 0.98, -0.55, 0.32, 0.26, 0.42, '#d5e0e6', { roughness: 0.32, metalness: 0.55 });
  box(-55.12, 1.24, -0.55, 0.16, 0.03, 0.3, '#26343e');

  // 4) Rice Cooker（電鍋）(z = -1.6)
  const riceCooker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.32, 20),
    mat('#eef4f7', { roughness: 0.38, metalness: 0.18 }),
  );
  riceCooker.position.set(-55.12, 1.14, -1.6);
  root.add(riceCooker);
  box(-54.89, 1.1, -1.6, 0.04, 0.08, 0.16, '#5af29b', { basic: true });

  // 5) Bread Maker（麵包機）(z = -2.65)
  box(-55.15, 0.98, -2.65, 0.42, 0.44, 0.46, '#edf3f7', { roughness: 0.4, metalness: 0.2 });
  box(-55.15, 1.42, -2.65, 0.3, 0.04, 0.28, '#293e4c');
  box(-54.93, 1.24, -2.65, 0.03, 0.12, 0.22, '#6be3c5', { basic: true });

  // 6) Kitchen Sink (z = -4.4)
  box(-55.15, 0.96, -4.4, 0.84, 0.05, 1.25, '#aebfc9', { roughness: 0.25, metalness: 0.72 });
  box(-55.45, 1.0, -4.4, 0.08, 0.34, 0.08, '#c6d4dc', { metalness: 0.78, roughness: 0.2 });
  box(-55.3, 1.32, -4.4, 0.26, 0.06, 0.06, '#c6d4dc', { metalness: 0.78, roughness: 0.2 });
  buildWaterGauge(ctx, { x: -55.88, y: 1.55, z: -4.4, rotY: Math.PI / 2, label: '廚房調理用水', liters: 432, maxLiters: 500 });

  // --- Signature Manga Detail: Wall-Mounted Rotary Dial Quantitative Dispensers ---
  // Mounted along West kitchen wall above counter (FLOUR / SUGAR / SALT)
  buildRotaryDispenser(ctx, {
    x: -55.86,
    y: 1.68,
    z: -1.85,
    rotY: Math.PI / 2,
    jpLabel: '麵粉',
    enLabel: 'FLOUR',
    powderColor: '#faf6eb',
    accent: '#f5d27a',
  });
  buildRotaryDispenser(ctx, {
    x: -55.86,
    y: 1.68,
    z: -0.65,
    rotY: Math.PI / 2,
    jpLabel: '砂糖',
    enLabel: 'SUGAR',
    powderColor: '#ffffff',
    accent: '#7cd9ff',
  });
  buildRotaryDispenser(ctx, {
    x: -55.86,
    y: 1.68,
    z: 0.55,
    rotY: Math.PI / 2,
    jpLabel: '鹽',
    enLabel: 'SALT',
    powderColor: '#eef4f7',
    accent: '#6be3c5',
  });

  // Central Kitchen Prep Island (x = -49.5, z = -1.2)
  box(-49.5, 0, -1.2, 1.35, 0.9, 4.2, '#cfdbe2', { solid: true, roughness: 0.48, metalness: 0.2 });
  box(-49.5, 0.9, -1.2, 1.46, 0.06, 4.32, '#e8f0f4', { roughness: 0.36, metalness: 0.35 });
  // Cutting board & ration prep tray on island
  box(-49.5, 0.96, -0.4, 0.58, 0.03, 0.42, '#d8c5a0');
  box(-49.5, 0.96, -2.0, 0.62, 0.04, 0.44, '#364d5c');

  // --- Large Standalone Independently-Powered Refrigerator（獨立供電大型電冰箱）---
  const FX = -45.2;
  const FZ = -7.2;
  box(FX, 0, FZ, 1.56, 2.38, 1.08, '#dde6eb', { solid: true, roughness: 0.32, metalness: 0.48 });
  // Split double doors & vertical chrome handles
  box(FX - 0.39, 0.14, FZ + 0.55, 0.72, 2.12, 0.05, '#ebf2f5', { roughness: 0.28, metalness: 0.45 });
  box(FX + 0.39, 0.14, FZ + 0.55, 0.72, 2.12, 0.05, '#ebf2f5', { roughness: 0.28, metalness: 0.45 });
  box(FX - 0.08, 0.85, FZ + 0.6, 0.04, 0.92, 0.06, '#90a4b0', { metalness: 0.8, roughness: 0.2 });
  box(FX + 0.08, 0.85, FZ + 0.6, 0.04, 0.92, 0.06, '#90a4b0', { metalness: 0.8, roughness: 0.2 });
  // Glowing GREEN Independent-Power Status LED & Header Badge
  const fridgeLedMat = new THREE.MeshBasicMaterial({ color: '#45f57a', toneMapped: false });
  box(FX, 2.16, FZ + 0.58, 0.42, 0.12, 0.04, '#13281d');
  box(FX - 0.12, 2.19, FZ + 0.6, 0.12, 0.06, 0.03, fridgeLedMat);
  sign(FX, 2.82, FZ + 0.56, 2.4, 0.52, 0, '獨立供電大型電冰箱', 'INDEPENDENT POWER · 非三離子供電', '#45f57a', '#10261b');

  // Interactive Kitchen Food Console (kind: 'food')
  consoleDesk(-45.2, 0, -4.4, 0, {
    name: '試驗艙廚房＆食糧調理台（獨立供電冰箱／定量出料）',
    kind: 'food',
    color: '#2b4757',
    accent: '#6be3c5',
    text: '使用三離子廚具與麵粉／砂糖／鹽旋鈕定量出料機調理配給餐點；大型電冰箱採獨立電源以保存生鮮食材。',
  });

  // --- Rear Pantry（食糧庫: x in [-42.0, -37.0], z in [-8.0, 5.0]) ---
  // Partition wall at x = -42.0 with wide 3.0 m open doorway (z in [-3.2, -0.2])
  box(-42.0, 0, -5.6, 0.22, H_MOD, 4.8, modWallMat, { solid: true });
  box(-42.0, 0, 2.4, 0.22, H_MOD, 5.2, modWallMat, { solid: true });
  box(-42.0, 2.85, -1.7, 0.22, H_MOD - 2.85, 3.0, modWallMat, { solid: true });
  sign(-42.16, 3.38, -1.7, 2.4, 0.52, -Math.PI / 2, '食糧庫', 'RATION PANTRY', '#e8c468', '#1f2419');

  // Multi-tier Pantry Racks along East wall (x = -37.8) & North wall (z = -7.3) stocked with rations & cans
  const crateColors = ['#c9a46c', '#9eb592', '#d48d55', '#7ea1b5', '#c9786b'];
  const sharedCanGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12);
  for (const rz of [-4.8, -1.6, 1.6]) {
    box(-37.85, 0, rz, 1.05, 2.45, 2.6, '#5c707d', { solid: true, roughness: 0.55, metalness: 0.35 });
    for (let s = 0; s < 4; s++) {
      const sy = 0.24 + s * 0.56;
      box(-37.85, sy, rz, 0.98, 0.05, 2.5, '#899da8');
      for (let k = 0; k < 4; k++) {
        const cz = rz - 0.92 + k * 0.62;
        if ((s + k) % 2 === 0) {
          // Ration cardboard box
          box(-37.88, sy + 0.05, cz, 0.54, 0.36, 0.48, crateColors[(s + k) % crateColors.length], { roughness: 0.85 });
        } else {
          // Stacked canned goods (shared geometry)
          for (const ox of [-0.12, 0.12]) {
            const can = new THREE.Mesh(
              sharedCanGeo,
              mat(crateColors[(s * 2 + k + 1) % crateColors.length], { roughness: 0.4, metalness: 0.45 }),
            );
            can.position.set(-37.88 + ox, sy + 0.16, cz);
            root.add(can);
          }
        }
      }
    }
  }
  // North pantry shelf (x = -39.8, z = -7.35)
  box(-39.8, 0, -7.35, 2.8, 2.2, 0.96, '#5c707d', { solid: true, roughness: 0.55, metalness: 0.35 });
  for (let s = 0; s < 3; s++) {
    const sy = 0.28 + s * 0.62;
    box(-39.8, sy, -7.35, 2.66, 0.05, 0.88, '#899da8');
    for (let k = 0; k < 4; k++) {
      box(-40.75 + k * 0.64, sy + 0.05, -7.32, 0.52, 0.38, 0.54, crateColors[(s + k + 2) % crateColors.length]);
    }
  }

  // =========================================================================
  // 3. EAST WING: A 級審核官監控大廳 (x in [7, 41], z in [-4, 24], H = 8.4)
  //    Dark surveillance hall, 11-Squad Simultaneous Live Monitor Wall,
  //    Tiered A-Rank Judge Review Tables, and Adjacent Evaluator Lounge
  // =========================================================================
  const H_HALL = 8.4;
  const hallFloorTex = makeHallFloorTexture(9, 7);
  const hallFloorMat = hallFloorTex
    ? mat('#ffffff', { map: hallFloorTex, roughness: 0.48, metalness: 0.3 })
    : mat('#0f1a24', { roughness: 0.48, metalness: 0.3 });
  const hallWallMat = mat('#121d28', { roughness: 0.65, metalness: 0.24 });
  const hallPillarMat = mat('#1a2a38', { roughness: 0.52, metalness: 0.38 });

  // Floor & Ceiling
  box(24, -0.25, 10, 34.4, 0.25, 28.4, hallFloorMat, { solid: true });
  box(24, H_HALL, 10, 34.6, 0.4, 28.6, '#0c151e', { solid: true, roughness: 0.72 });

  // Outer perimeter walls
  box(24, 0, -4.18, 34.6, H_HALL, 0.36, hallWallMat, { solid: true }); // North wall (behind 11-screen monitor)
  box(24, 0, 24.18, 34.6, H_HALL, 0.36, hallWallMat, { solid: true }); // South wall
  box(41.18, 0, 10, 0.36, H_HALL, 28.8, hallWallMat, { solid: true }); // East wall
  // Close West wall of Monitor Hall north of concourse (z in [-4, 8]) & above concourse ceiling (y in [5.4, 8.4])
  box(7.0, 0, 2.0, 0.34, H_HALL, 12.2, hallWallMat, { solid: true });
  box(7.0, H_CONC, 16.0, 0.34, H_HALL - H_CONC, 16.4, hallWallMat, { solid: true });

  // Architectural dark slate vertical wall ribs & subtle low-glare ceiling baffles
  for (const px of [10.5, 17.0, 24.0, 31.0, 37.5]) {
    box(px, 0, 23.82, 0.55, H_HALL, 0.46, hallPillarMat);
    box(px, H_HALL - 0.36, 10, 0.42, 0.36, 27.6, '#13212e');
  }
  for (const pz of [0.5, 6.5, 12.5, 18.5]) {
    box(40.82, 0, pz, 0.46, H_HALL, 0.55, hallPillarMat);
  }
  // Low-glare cool cyan ceiling cove strips
  for (const lz of [2.5, 10.5, 19.0]) {
    box(24, H_HALL - 0.08, lz, 26.0, 0.05, 0.24, '#62d9eb', { basic: true });
  }

  // Subtle ambient screen glow light inside the dark surveillance hall
  const hallGlow = new THREE.PointLight('#4ccbe6', 1.35, 34, 1.5);
  hallGlow.position.set(24, 4.4, 1.5);
  const loungeLight = new THREE.PointLight('#b4dcf0', 0.75, 24, 1.6);
  loungeLight.position.set(24, 5.2, 20.0);
  scene.add(hallGlow, loungeLight);

  // --- Full-Width North Wall: Iconic 11-Squad Simultaneous Live Monitor Wall ---
  const MON_X = 24.0;
  const MON_Z = -3.65;
  // Heavy dark surveillance chassis bezel
  box(MON_X, 1.35, MON_Z, 26.8, 6.1, 0.38, '#0b141c', { solid: true, roughness: 0.42, metalness: 0.55 });
  box(MON_X, 7.45, MON_Z + 0.04, 26.8, 0.14, 0.44, '#55e9ed', { basic: true });
  box(MON_X, 1.25, MON_Z + 0.04, 26.8, 0.12, 0.44, '#2d5c73');

  const monitorTex = makeElevenSquadMonitorTexture();
  const monitorScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(25.6, 5.65),
    monitorTex ? new THREE.MeshBasicMaterial({ map: monitorTex, toneMapped: false }) : mat('#206b82', { basic: true }),
  );
  monitorScreen.position.set(MON_X, 4.4, MON_Z + 0.22);
  root.add(monitorScreen);

  // Animated blinking telemetry LED array along bottom of the 11-Squad Monitor Wall
  const telemetryLeds = [];
  for (let i = 0; i < 11; i++) {
    const lx = MON_X - 11.0 + i * 2.2;
    const ledMat = new THREE.MeshBasicMaterial({
      color: i === 6 ? '#55e9ed' : i === 10 ? '#ff9b54' : '#58f0b8',
      toneMapped: false,
    });
    box(lx, 1.1, MON_Z + 0.22, 0.52, 0.09, 0.06, ledMat);
    telemetryLeds.push({ mat: ledMat, phase: i * 0.58, base: i === 6 ? [0.33, 0.91, 0.93] : i === 10 ? [1.0, 0.6, 0.33] : [0.34, 0.94, 0.72] });
  }

  // --- Tiered Stepped A-Rank Judge Review Tables ---
  // Tier 0 (y = 0.0, front desks at z = 2.8, chairs at z = 4.0)
  // Tier 1 (y = 0.72, z in [6.4, 10.4], desks at z = 7.2, chairs at z = 8.4)
  // Tier 2 (y = 1.44, z in [10.4, 14.4], desks at z = 11.2, chairs at z = 12.4)
  // Wide ground-level aisles on West (x in [7.3, 12.0]) and East (x in [36.0, 40.7])
  // Walkable stairs (risers = 0.24 m) climbing UP (+Z) along central aisle (x = 24.0, w = 2.8)
  // AND walkable rear stairs climbing UP (-Z) from South promenade (z = 16.8 -> 14.4, x = 24.0, w = 2.8)!

  // Tier 1 & Tier 2 stepped platforms (split left/right of central 2.8 m stair aisle x in [22.6, 25.4])
  for (const [cx, pw] of [
    [17.3, 10.6], // x in [12.0, 22.6]
    [30.7, 10.6], // x in [25.4, 36.0]
  ]) {
    // Tier 1 deck (y = 0..0.72, z in [6.4, 10.4])
    box(cx, 0, 8.4, pw, 0.72, 4.0, '#182836', { solid: true, roughness: 0.62, metalness: 0.28 });
    box(cx, 0.7, 6.44, pw, 0.04, 0.08, '#55e9ed', { basic: true });
    // Tier 2 deck (y = 0..1.44, z in [10.4, 14.4])
    box(cx, 0, 12.4, pw, 1.44, 4.0, '#1c2f40', { solid: true, roughness: 0.62, metalness: 0.28 });
    box(cx, 1.42, 10.44, pw, 0.04, 0.08, '#55e9ed', { basic: true });
  }
  // Landing bridges across x in [22.6, 25.4] at top of each stair flight
  box(24.0, 0, 9.2, 2.8, 0.72, 2.4, '#182836', { solid: true, roughness: 0.62 });
  box(24.0, 0, 13.0, 2.8, 1.44, 2.8, '#1c2f40', { solid: true, roughness: 0.62 });

  // Central front stairs: Ground (z = 5.2, y = 0) -> Tier 1 (z = 8.0, y = 0.72) [3 steps x 0.24 m]
  stairs({
    x: 24.0,
    y0: 0,
    z: 5.2,
    width: 2.8,
    rise: 0.72,
    run: 2.8,
    dirX: 0,
    dirZ: 1,
    color: '#203647',
    treadColor: '#3d617a',
    stringerColor: '#2d4a5e',
    rails: false,
  });
  // Central mid stairs: Tier 1 (z = 10.0, y = 0.72) -> Tier 2 (z = 11.6, y = 1.44) [3 steps x 0.24 m]
  stairs({
    x: 24.0,
    y0: 0.72,
    z: 9.6,
    width: 2.8,
    rise: 0.72,
    run: 2.0,
    dirX: 0,
    dirZ: 1,
    color: '#203647',
    treadColor: '#3d617a',
    stringerColor: '#2d4a5e',
    rails: false,
  });
  // Rear grand stairs from South promenade (z = 16.8, y = 0) UP (-Z) onto Tier 2 (z = 14.4, y = 1.44) [6 steps x 0.24 m]
  stairs({
    x: 24.0,
    y0: 0,
    z: 16.8,
    width: 2.8,
    rise: 1.44,
    run: 2.4,
    dirX: 0,
    dirZ: -1,
    color: '#203647',
    treadColor: '#3d617a',
    stringerColor: '#2d4a5e',
    rails: false,
  });

  // Protective low railings along rear & outer edges of elevated Tier 2
  railing(12.1, 14.3, 22.5, 14.3, 1.44, { height: 0.96, color: '#6b94ad' });
  railing(25.5, 14.3, 35.9, 14.3, 1.44, { height: 0.96, color: '#6b94ad' });
  railing(12.1, 10.5, 12.1, 14.3, 1.44, { height: 0.96, color: '#6b94ad' });
  railing(35.9, 10.5, 35.9, 14.3, 1.44, { height: 0.96, color: '#6b94ad' });

  // Helper to place a long A-Rank Judge Review Desk bank with glowing scoring terminals & interactive seats
  function buildJudgeBank({ xCenter, y, zDesk, zSeat, width, squads }) {
    // Desk pedestal & matte dark slate tabletop
    box(xCenter, y, zDesk, width, 0.74, 0.86, '#1a2c3b', { solid: true, roughness: 0.48, metalness: 0.38 });
    box(xCenter, y + 0.74, zDesk, width + 0.08, 0.06, 0.94, '#263e52', { roughness: 0.38, metalness: 0.45 });
    box(xCenter, y + 0.72, zDesk - 0.44, width, 0.04, 0.04, '#4fc9e6', { basic: true });

    const count = squads.length;
    const step = width / count;
    squads.forEach((sqName, idx) => {
      const sx = xCenter - width / 2 + (idx + 0.5) * step;
      // Tilted judge scoring monitor on desk
      box(sx, y + 0.8, zDesk - 0.14, 0.14, 0.16, 0.1, '#12202b');
      const scrGroup = new THREE.Group();
      scrGroup.position.set(sx, y + 1.08, zDesk - 0.12);
      scrGroup.rotation.x = -0.18;
      root.add(scrGroup);
      box(0, -0.18, 0, 0.92, 0.48, 0.05, '#0f1d28', { parent: scrGroup });
      const jTex = makeJudgeTerminalTexture(sqName);
      const jScr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.4),
        jTex ? new THREE.MeshBasicMaterial({ map: jTex, toneMapped: false }) : mat('#4fc9e6', { basic: true }),
      );
      jScr.position.set(0, 0.06, 0.032);
      scrGroup.add(jScr);

      // Keyboard pad
      box(sx, y + 0.8, zDesk + 0.18, 0.46, 0.025, 0.18, '#13222e');

      // Interactive A-Rank judge seat facing North (-Z, yaw = Math.PI)
      seat(sx, y, zSeat, Math.PI, {
        name: `A級審核席（${sqName}）`,
        color: '#243c4f',
        backColor: '#162736',
        width: 0.72,
        depth: 0.62,
        exitOffset: { x: 0, z: -0.95 },
      });
    });
  }

  // Tier 0 (Front Row): 太刀川隊 / 風間隊 / 冬島隊 / 嵐山隊
  buildJudgeBank({ xCenter: 17.3, y: 0, zDesk: 2.6, zSeat: 3.85, width: 8.8, squads: ['太刀川隊・太刀川', '太刀川隊・出水', '風間隊・風間'] });
  buildJudgeBank({ xCenter: 30.7, y: 0, zDesk: 2.6, zSeat: 3.85, width: 8.8, squads: ['冬島隊・當真', '嵐山隊・嵐山', '嵐山隊・木虎'] });

  // Tier 1 (Middle Elevated Row): 三輪隊 / 加古隊 / 草壁隊 / 片桐隊
  buildJudgeBank({ xCenter: 17.3, y: 0.72, zDesk: 7.3, zSeat: 8.55, width: 8.8, squads: ['三輪隊・三輪', '三輪隊・米屋', '加古隊・加古'] });
  buildJudgeBank({ xCenter: 30.7, y: 0.72, zDesk: 7.3, zSeat: 8.55, width: 8.8, squads: ['草壁隊・綠川', '草壁隊・佐伯', '片桐隊・片桐'] });

  // Tier 2 (Upper Command Row): 上層部總審核席（城戶／忍田／澤村／根付）
  buildJudgeBank({ xCenter: 17.3, y: 1.44, zDesk: 11.3, zSeat: 12.55, width: 8.8, squads: ['上層部・忍田本部長', '上層部・澤村'] });
  buildJudgeBank({ xCenter: 30.7, y: 1.44, zDesk: 11.3, zSeat: 12.55, width: 8.8, squads: ['上層部・城戶司令', '上層部・根付'] });

  // Interactive A-Rank Scoring Overview Console near West entry aisle
  consoleDesk(9.8, 0, 12.2, 0.52, {
    name: 'A級審核評分彙整終端',
    kind: 'info',
    color: '#172a3a',
    accent: '#55e9ed',
    text: '【A級隊員＆上層部審核大廳】\n透過北側 11 番隊同步即時監控牆（01 歌川隊～11 若村隊），審核官即時記錄各隊之共通課題成績、戰鬥模擬表現、三離子調度與團隊協調性評分。',
  });

  // --- Adjacent A-Rank Evaluator Lounge Sofa & Coffee Table Area (South Promenade, z in [18.2, 23.0]) ---
  for (const [lx, label] of [
    [15.8, '西側討論區'],
    [32.2, '東側討論區'],
  ]) {
    // Subtle dark carpet mat
    box(lx, 0.006, 20.6, 7.6, 0.012, 4.6, '#1a2c3b', { roughness: 0.88 });
    // Low smoked-glass coffee table
    box(lx, 0, 20.6, 2.6, 0.44, 1.25, '#1b2c38', { solid: true, roughness: 0.4, metalness: 0.45 });
    box(lx, 0.44, 20.6, 2.48, 0.04, 1.14, '#5faac4', { transparent: true, opacity: 0.35, roughness: 0.1 });
    // Coffee mugs & A-Rank scoring tablets on coffee table
    box(lx - 0.65, 0.48, 20.5, 0.34, 0.025, 0.24, '#11202c');
    box(lx - 0.65, 0.505, 20.5, 0.28, 0.01, 0.18, '#55e9ed', { basic: true });
    box(lx + 0.55, 0.48, 20.72, 0.12, 0.12, 0.12, '#e8eef2');
    box(lx + 0.78, 0.48, 20.56, 0.12, 0.12, 0.12, '#d9e3e8');

    // Facing wide leather sofas (South sofa facing North toward table & screens; North sofa facing South toward table)
    seat(lx, 0, 22.25, Math.PI, {
      name: `A級審核官討論沙發（${label}・南）`,
      color: '#2b4254',
      backColor: '#1d2f3d',
      width: 3.4,
      depth: 0.86,
      exitOffset: { x: 2.35, z: 0 },
    });
    seat(lx, 0, 18.95, 0, {
      name: `A級審核官討論沙發（${label}・北）`,
      color: '#2b4254',
      backColor: '#1d2f3d',
      width: 3.4,
      depth: 0.86,
      exitOffset: { x: -2.35, z: 0 },
    });
  }

  // Refreshment coffee bar along East wall of Monitor Hall (x = 40.0, z = 18.5)
  box(40.1, 0, 18.5, 1.15, 0.96, 3.8, '#203342', { solid: true, roughness: 0.5, metalness: 0.32 });
  box(40.1, 0.96, 18.5, 1.24, 0.06, 3.9, '#395569', { roughness: 0.35, metalness: 0.45 });
  box(40.2, 1.02, 17.6, 0.48, 0.54, 0.56, '#152430', { roughness: 0.38, metalness: 0.5 }); // espresso machine
  box(39.94, 1.36, 17.6, 0.04, 0.12, 0.18, '#6be3c5', { basic: true });
  objects.push({
    x: 39.2,
    y: 1.15,
    z: 18.5,
    name: 'A級審核室咖啡＆飲品補給台',
    type: 'terminal',
    kind: 'drink',
    text: '審核官專用飲品與咖啡補給吧台。',
  });

  // =========================================================================
  // 4. SUBTLE LIVE ANIMATIONS (ctx.updaters)
  //    Pulsing Trion Palm-Scanner Pad & Blinking Surveillance Telemetry LEDs
  // =========================================================================
  updaters.push((_dt, elapsed) => {
    // Gentle biometric pulse on Central Pillar Trion Palm-Scanner
    const palmPulse = 0.72 + 0.28 * Math.sin(elapsed * 2.8);
    palmHaloMat.color.setRGB(0.28 * palmPulse, 0.92 * palmPulse, 0.94 * palmPulse);
    palmPadMat.color.setRGB(0.82 + 0.18 * palmPulse, 0.92 + 0.08 * palmPulse, 1.0);

    // Subtle heartbeat on sealed door lock LEDs
    const lockPulse = 0.65 + 0.35 * Math.sin(elapsed * 2.2);
    lockLedMat1.color.setRGB(1.0 * lockPulse, 0.24 * lockPulse, 0.24 * lockPulse);
    lockLedMat2.color.setRGB(1.0 * lockPulse, 0.24 * lockPulse, 0.24 * lockPulse);

    // Independent-power refrigerator green LED gentle breathe
    const fridgePulse = 0.8 + 0.2 * Math.sin(elapsed * 1.6);
    fridgeLedMat.color.setRGB(0.26 * fridgePulse, 0.96 * fridgePulse, 0.48 * fridgePulse);

    // Blinking / rippling telemetry LEDs beneath the 11-Squad Monitor Wall
    for (const led of telemetryLeds) {
      const wave = 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(elapsed * 3.4 + led.phase));
      led.mat.color.setRGB(led.base[0] * wave, led.base[1] * wave, led.base[2] * wave);
    }
  });

  // =========================================================================
  // 5. MAP ZONES & FINALIZE
  // =========================================================================
  addZone(-7, 7, 8, 24, '15F 電梯前廳', '#3b6478');
  addZone(-16, -7, 14.3, 17.7, '試驗艙入口走廊', '#4f7a7a');
  addZone(-26, -16, 7.5, 14.3, '試驗艙單人房', '#58827a');
  addZone(-26, -16, 17.7, 25.0, '試驗艙雙人房', '#58827a');
  addZone(-37, -26, 7.5, 25.0, '水回區（廁所／淋浴／更衣）', '#3e7a94');
  addZone(-56, -37, 5.0, 26.0, '主工作廳（仕事部屋＆膠囊床）', '#4f8f82');
  addZone(-56, -42, -8.0, 5.0, '試驗艙廚房', '#6e8c78');
  addZone(-42, -37, -8.0, 5.0, '食糧庫', '#7a7d5c');
  addZone(7, 41, -4.0, 24.0, 'A級審核官監控大廳', '#1e354d');
  addZone(12, 36, 17.5, 23.5, 'A級審核官討論沙發區', '#29455e');

  const mapBounds = { xMin: -58, xMax: 43, zMin: -10, zMax: 30 };

  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: {
      elevatorSpawn: elev.spawn,
      elevatorOutside: elev.outside,
    },
  });
}
