import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

// ============================================================================
// Procedural Textures for 3F (Spectator Hall, Commentary Booth, Operator Booth,
// Standard Training Room, Combat Training Room)
// ============================================================================

function makeConcourseFloorTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#182433';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1b2838' : '#162130';
          ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        }
      }
      ctx.strokeStyle = '#0e1722';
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
      ctx.strokeStyle = 'rgba(89, 166, 255, 0.12)';
      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.strokeRect(c * cw + 6, r * ch + 6, cw - 12, ch - 12);
        }
      }
    },
    { repeatX: 6, repeatY: 6 },
  );
}

// Giant Frameless Multi-Split B-Rank Wars Broadcast Screen (S2E5 / S2E8 / S2E10)
function makeBRankBroadcastScreenTexture() {
  return makeCanvasTexture(2048, 1024, (ctx, w, h) => {
    // Deep broadcast slate backdrop
    ctx.fillStyle = '#07111e';
    ctx.fillRect(0, 0, w, h);

    // Top live broadcast header bar
    ctx.fillStyle = '#0c1c30';
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = '#3c8dff';
    ctx.fillRect(0, 70, w, 4);

    // LIVE badge
    ctx.fillStyle = '#e63956';
    ctx.fillRect(28, 18, 118, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('● LIVE', 87, 38);

    ctx.fillStyle = '#e5f3ff';
    ctx.font = '700 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BORDER B-RANK WARS  //  ROUND 8  ·  CITYSCAPE D (NIGHT)', 168, 38);

    ctx.fillStyle = '#79c2ff';
    ctx.font = '700 28px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('ELAPSED  34:18  ·  SURVIVORS 09 / 15', w - 34, 38);

    // ------------------------------------------------------------------
    // PANEL 1 (Left-Top): MAIN BATTLE FEED (x: 24..1220, y: 92..670)
    // ------------------------------------------------------------------
    const fx = 24,
      fy = 92,
      fw = 1196,
      fh = 578;
    const feedGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
    feedGrad.addColorStop(0, '#0d2238');
    feedGrad.addColorStop(0.55, '#143352');
    feedGrad.addColorStop(1, '#0b1826');
    ctx.fillStyle = feedGrad;
    ctx.fillRect(fx, fy, fw, fh);

    // Stylized cityscape night silhouette & trion grid in live feed
    ctx.strokeStyle = 'rgba(89, 186, 255, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = fx + 60; x < fx + fw; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, fy);
      ctx.lineTo(x, fy + fh);
      ctx.stroke();
    }
    for (let y = fy + 60; y < fy + fh; y += 64) {
      ctx.beginPath();
      ctx.moveTo(fx, y);
      ctx.lineTo(fx + fw, y);
      ctx.stroke();
    }
    // Buildings silhouette
    const bldgs = [
      [80, 290, 120, 288],
      [220, 210, 145, 368],
      [390, 320, 110, 258],
      [530, 175, 165, 403],
      [730, 255, 130, 323],
      [885, 195, 150, 383],
      [1055, 285, 125, 293],
    ];
    for (const [bx, by, bw, bh] of bldgs) {
      ctx.fillStyle = '#091421';
      ctx.fillRect(fx + bx, fy + by, bw, bh);
      ctx.strokeStyle = 'rgba(116, 206, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx + bx, fy + by, bw, bh);
    }
    // Trion clash effects (cyan Hound arcs & emerald Scorpion slash)
    ctx.strokeStyle = '#53f3ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx + 270, fy + 250);
    ctx.quadraticCurveTo(fx + 520, fy + 110, fx + 740, fy + 260);
    ctx.stroke();
    ctx.strokeStyle = '#5cff9d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(fx + 620, fy + 370);
    ctx.lineTo(fx + 810, fy + 215);
    ctx.stroke();
    ctx.strokeStyle = '#ff6495';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx + 960, fy + 205);
    ctx.lineTo(fx + 745, fy + 262);
    ctx.stroke();

    // Target reticle overlay in live feed
    ctx.strokeStyle = '#8ceeff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fx + 742, fy + 260, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fx + 678, fy + 260);
    ctx.lineTo(fx + 806, fy + 260);
    ctx.moveTo(fx + 742, fy + 196);
    ctx.lineTo(fx + 742, fy + 324);
    ctx.stroke();

    // Camera overlay tag
    ctx.fillStyle = 'rgba(7, 17, 30, 0.78)';
    ctx.fillRect(fx + 16, fy + 16, 360, 40);
    ctx.fillStyle = '#8ad4ff';
    ctx.font = '700 21px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CAM-02 // SECTOR C-4 AERIAL', fx + 30, fy + 37);

    ctx.strokeStyle = '#3b7bd6';
    ctx.lineWidth = 3;
    ctx.strokeRect(fx, fy, fw, fh);

    // ------------------------------------------------------------------
    // PANEL 2 (Right-Top): 4-SQUAD ISOMETRIC TACTICAL MAP (x: 1244..2024, y: 92..670)
    // ------------------------------------------------------------------
    const mx = 1244,
      my = 92,
      mw = 780,
      mh = 578;
    ctx.fillStyle = '#0a1829';
    ctx.fillRect(mx, my, mw, mh);

    // Isometric grid lines
    const mcx = mx + mw / 2;
    const mcy = my + mh / 2 + 22;
    ctx.strokeStyle = 'rgba(92, 182, 255, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(mcx - 280 + i * 28, mcy - 140 + i * 14);
      ctx.lineTo(mcx + i * 28, mcy + 140 + i * 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mcx + 280 - i * 28, mcy - 140 + i * 14);
      ctx.lineTo(mcx - i * 28, mcy + 140 + i * 14);
      ctx.stroke();
    }
    // Outer isometric diamond arena boundary
    ctx.strokeStyle = '#55b8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mcx, mcy - 210);
    ctx.lineTo(mcx + 330, mcy);
    ctx.lineTo(mcx, mcy + 210);
    ctx.lineTo(mcx - 330, mcy);
    ctx.closePath();
    ctx.stroke();

    // 4-Squad tactical markers
    const markers = [
      { x: mcx - 72, y: mcy - 34, c: '#54e8ff', label: 'TMK-1' },
      { x: mcx - 24, y: mcy - 76, c: '#54e8ff', label: 'TMK-2' },
      { x: mcx - 110, y: mcy + 16, c: '#54e8ff', label: 'TMK-4' },
      { x: mcx + 58, y: mcy - 44, c: '#ff5d8f', label: 'NNM-1' },
      { x: mcx + 124, y: mcy + 18, c: '#ff5d8f', label: 'NNM-2' },
      { x: mcx + 10, y: mcy + 88, c: '#ffd15c', label: 'YBA-1' },
      { x: mcx + 85, y: mcy + 102, c: '#ffd15c', label: 'YBA-2' },
      { x: mcx - 145, y: mcy + 84, c: '#65f59c', label: 'IKM-1' },
      { x: mcx - 56, y: mcy + 114, c: '#65f59c', label: 'IKM-3' },
    ];
    for (const mk of markers) {
      ctx.fillStyle = mk.c;
      ctx.beginPath();
      ctx.arc(mk.x, mk.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7f6ff';
      ctx.font = '700 16px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(mk.label, mk.x + 14, mk.y + 5);
    }

    ctx.fillStyle = 'rgba(7, 17, 30, 0.8)';
    ctx.fillRect(mx + 16, my + 16, 360, 38);
    ctx.fillStyle = '#8ad4ff';
    ctx.font = '700 20px monospace';
    ctx.fillText('TACTICAL RADAR // 4-SQUAD MAP', mx + 28, my + 36);
    ctx.strokeStyle = '#3b7bd6';
    ctx.lineWidth = 3;
    ctx.strokeRect(mx, my, mw, mh);

    // ------------------------------------------------------------------
    // PANEL 3 (Bottom): 4-SQUAD LIVE SCOREBOARD & SURVIVAL ROSTER
    // ------------------------------------------------------------------
    const squads = [
      {
        name: '玉狛第2（三雲隊）',
        color: '#4de5ff',
        pts: '5 PTS',
        members: [
          ['三雲 修', true],
          ['空閑 遊真', true],
          ['雨取 千佳', true],
          ['ヒュース', false],
        ],
      },
      {
        name: '二宮隊',
        color: '#ff5d8f',
        pts: '4 PTS',
        members: [
          ['二宮 匡貴', true],
          ['犬飼 澄晴', true],
          ['辻 新之助', false],
        ],
      },
      {
        name: '生駒隊',
        color: '#65f59c',
        pts: '3 PTS',
        members: [
          ['生駒 達人', true],
          ['水上 敏志', true],
          ['隠岐 孝二', false],
          ['南沢 海', false],
        ],
      },
      {
        name: '弓場隊',
        color: '#ffd15c',
        pts: '2 PTS',
        members: [
          ['弓場 拓磨', true],
          ['帯島 ユカリ', true],
          ['外岡 一斗', false],
        ],
      },
    ];

    const cardW = 482;
    const cardH = 310;
    const cardY = 690;
    squads.forEach((sq, idx) => {
      const cx = 24 + idx * (cardW + 24);
      ctx.fillStyle = '#0d1a2c';
      ctx.fillRect(cx, cardY, cardW, cardH);
      ctx.fillStyle = sq.color;
      ctx.fillRect(cx, cardY, cardW, 10);
      ctx.strokeStyle = 'rgba(110, 175, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, cardY, cardW, cardH);

      ctx.fillStyle = '#f2f9ff';
      ctx.font = '700 28px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(sq.name, cx + 20, cardY + 46);

      ctx.fillStyle = sq.color;
      ctx.font = '700 32px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(sq.pts, cx + cardW - 20, cardY + 46);

      sq.members.forEach(([mName, alive], mIdx) => {
        const myRow = cardY + 98 + mIdx * 50;
        ctx.fillStyle = alive ? 'rgba(65, 130, 210, 0.22)' : 'rgba(90, 40, 55, 0.25)';
        ctx.fillRect(cx + 18, myRow - 18, cardW - 36, 38);
        ctx.fillStyle = alive ? sq.color : '#6d4756';
        ctx.fillRect(cx + 18, myRow - 18, 8, 38);

        ctx.fillStyle = alive ? '#e8f5ff' : '#7f8c9c';
        ctx.font = '600 23px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(mName, cx + 38, myRow + 2);

        ctx.fillStyle = alive ? '#6bf5a8' : '#e05873';
        ctx.font = '700 19px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(alive ? 'ACTIVE' : 'BAIL OUT', cx + cardW - 32, myRow + 2);
      });
    });
  });
}

// Deep navy wall with uniform light-blue fine grid lines (S3E11 11421/story_img_4.jpg)
function makeCommentaryGridWallTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#152542';
      ctx.fillRect(0, 0, w, h);
      const step = 32;
      ctx.strokeStyle = 'rgba(116, 178, 240, 0.36)';
      ctx.lineWidth = 1.5;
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
      // Subtle major grid accent every 4 cells
      ctx.strokeStyle = 'rgba(145, 206, 255, 0.52)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= w; x += step * 4) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += step * 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    { repeatX: 3, repeatY: 2 },
  );
}

// Dark Operator Broadcast Booth Display (S3E4 11389/story_img_3.jpg):
// Left cyan unit list + Right 3-column magenta/pink agent status bars
function makeOperatorBroadcastDisplayTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#09101c';
    ctx.fillRect(0, 0, w, h);

    // Top telemetry header
    ctx.fillStyle = '#101d30';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#53e6ff';
    ctx.font = '700 20px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('OP-CAST CONSOLE // B-RANK MATCH TELEMETRY & TRION MONITOR', 20, 24);

    // Left column: Cyan unit list (x: 18..316)
    ctx.fillStyle = 'rgba(20, 56, 78, 0.55)';
    ctx.fillRect(18, 62, 298, 430);
    ctx.strokeStyle = '#4de8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 62, 298, 430);

    ctx.fillStyle = '#7bf3ff';
    ctx.font = '700 18px monospace';
    ctx.fillText('UNIT FEED SELECT', 34, 88);
    const units = [
      '01 // MIKUMO UNIT',
      '02 // NINOMIYA UNIT',
      '03 // IKOMA UNIT',
      '04 // YUBA UNIT',
      '05 // CAM DRONE-A',
      '06 // CAM DRONE-B',
      '07 // RADAR OVERLAY',
      '08 // AUDIO COMMENTARY',
    ];
    units.forEach((u, idx) => {
      const y = 126 + idx * 44;
      ctx.fillStyle = idx === 0 ? 'rgba(77, 232, 255, 0.28)' : 'rgba(77, 232, 255, 0.1)';
      ctx.fillRect(30, y - 15, 274, 32);
      ctx.fillStyle = '#52ecff';
      ctx.fillRect(30, y - 15, 6, 32);
      ctx.fillStyle = '#d6faff';
      ctx.font = '600 16px monospace';
      ctx.fillText(u, 46, y + 2);
    });

    // Right 3 columns: Magenta / Pink Agent Status Bars (x: 336..1006)
    const cols = [
      { title: 'TRION LEVEL', bars: [0.82, 0.94, 0.68, 0.45, 0.91, 0.77, 0.58] },
      { title: 'SHIELD / GUARD', bars: [0.64, 0.88, 0.72, 0.25, 0.85, 0.62, 0.49] },
      { title: 'OUTPUT LOAD', bars: [0.55, 0.79, 0.92, 0.38, 0.74, 0.81, 0.66] },
    ];
    cols.forEach((col, cIdx) => {
      const bx = 336 + cIdx * 226;
      const bw = 212;
      ctx.fillStyle = 'rgba(54, 16, 46, 0.55)';
      ctx.fillRect(bx, 62, bw, 430);
      ctx.strokeStyle = '#ff52b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 62, bw, 430);

      ctx.fillStyle = '#ff8ed4';
      ctx.font = '700 17px monospace';
      ctx.fillText(col.title, bx + 14, 88);

      col.bars.forEach((val, rIdx) => {
        const ry = 128 + rIdx * 50;
        ctx.fillStyle = 'rgba(255, 110, 195, 0.16)';
        ctx.fillRect(bx + 14, ry, bw - 28, 22);
        const grad = ctx.createLinearGradient(bx + 14, ry, bx + bw - 14, ry);
        grad.addColorStop(0, '#ff3ca6');
        grad.addColorStop(1, '#ff94d6');
        ctx.fillStyle = grad;
        ctx.fillRect(bx + 14, ry, Math.round((bw - 28) * val), 22);

        ctx.fillStyle = '#ffd9f0';
        ctx.font = '600 13px monospace';
        ctx.fillText(`AG-0${rIdx + 1}  ${Math.round(val * 100)}%`, bx + 16, ry - 8);
      });
    });
  });
}

// Standard Training Room Upper Square-Grid Metal Wall (S1E17 + 2026 REBOOT)
function makeStandardUpperGridTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#dfe7e6';
      ctx.fillRect(0, 0, w, h);
      const step = 64;
      ctx.strokeStyle = '#9eadaf';
      ctx.lineWidth = 2;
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
      // Subtle recessed horizontal groove line
      ctx.fillStyle = '#b4c2c4';
      ctx.fillRect(0, h * 0.48, w, 8);
      ctx.fillStyle = '#8b9ba0';
      ctx.fillRect(0, h * 0.48, w, 2);
    },
    { repeatX: 5, repeatY: 2 },
  );
}

// Standard Training Room Sparring Floor Markings
function makeStandardArenaFloorTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#c6d2cf';
    ctx.fillRect(0, 0, w, h);
    // Subtle tile grid
    ctx.strokeStyle = 'rgba(110, 128, 128, 0.25)';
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
    // Outer sparring court border
    ctx.strokeStyle = '#2d3f59';
    ctx.lineWidth = 10;
    ctx.strokeRect(110, 110, w - 220, h - 220);

    // Inner sparring mat fill
    ctx.fillStyle = 'rgba(176, 194, 192, 0.55)';
    ctx.fillRect(145, 145, w - 290, h - 290);
    ctx.strokeStyle = '#f2f7f6';
    ctx.lineWidth = 6;
    ctx.strokeRect(145, 145, w - 290, h - 290);

    // Center duel circle & starting lines
    ctx.strokeStyle = '#334c6b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 160, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(145, h / 2);
    ctx.lineTo(w - 145, h / 2);
    ctx.stroke();

    // Challenger marks A / B
    ctx.fillStyle = '#2b4263';
    ctx.fillRect(w / 2 - 48, 280, 96, 12);
    ctx.fillRect(w / 2 - 48, h - 292, 96, 12);

    ctx.fillStyle = 'rgba(42, 62, 90, 0.45)';
    ctx.font = '700 44px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SIM-01 // STANDARD SPARRING DECK', w / 2, 72);
  });
}

// Combat Training Room Dark Charcoal Concrete + Neon-Green 3D Grid (2026 REBOOT)
function makeCombatNeonGridTexture({ repeatX = 5, repeatY = 3, withDiagonals = true } = {}) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#181e23';
      ctx.fillRect(0, 0, w, h);
      // Concrete subtle panel patches
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1b2228' : '#161c21';
          ctx.fillRect(c * 128 + 3, r * 128 + 3, 122, 122);
        }
      }
      // Subtle glow pass for neon green lines
      ctx.strokeStyle = 'rgba(69, 255, 130, 0.24)';
      ctx.lineWidth = 6;
      for (let i = 0; i <= 4; i++) {
        const p = i * 128;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
      // Crisp neon-green (#45ff82) geometric grid
      ctx.strokeStyle = '#45ff82';
      ctx.lineWidth = 2.2;
      for (let i = 0; i <= 4; i++) {
        const p = i * 128;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
      if (withDiagonals) {
        ctx.strokeStyle = 'rgba(69, 255, 130, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, h);
        ctx.moveTo(w, 0);
        ctx.lineTo(0, h);
        ctx.stroke();
      }
    },
    { repeatX, repeatY },
  );
}

// ============================================================================
// Detailed Prop Builders for 3F
// ============================================================================

// Detailed commentary headset with earcups, headband, and thin boom microphone
function addCommentaryHeadset(ctx, x, y, z, yaw, primaryColor, accentColor) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  ctx.root.add(g);

  const shellMat = ctx.mat(primaryColor, { roughness: 0.42, metalness: 0.35 });
  const padMat = ctx.mat('#18202c', { roughness: 0.85, metalness: 0.05 });
  const boomMat = ctx.mat(accentColor, { roughness: 0.35, metalness: 0.65 });

  // Headband resting slightly tilted on the desk
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 22, Math.PI * 1.1), shellMat);
  band.rotation.x = Math.PI / 2 - 0.22;
  band.position.set(0, 0.055, -0.02);
  g.add(band);

  // Left & Right earcups
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.042, 16), shellMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.105, 0.048, 0.035);
    g.add(cup);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 16), padMat);
    pad.rotation.z = Math.PI / 2;
    pad.position.set(side * 0.082, 0.048, 0.035);
    g.add(pad);
  }

  // Thin boom microphone arm curving forward from left earcup
  const boom1 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8), boomMat);
  boom1.rotation.x = Math.PI / 2;
  boom1.rotation.z = 0.25;
  boom1.position.set(-0.088, 0.044, 0.105);
  g.add(boom1);

  const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), padMat);
  micTip.position.set(-0.068, 0.044, 0.172);
  g.add(micTip);
}

// Small dual battle monitor on commentary desk
function addDeskMonitor(ctx, x, y, z, yaw, accent = '#59a6ff') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  ctx.root.add(g);

  const base = new THREE.Mesh(ctx.cube, ctx.mat('#1a2230', { roughness: 0.45, metalness: 0.5 }));
  base.position.set(0, 0.02, 0);
  base.scale.set(0.28, 0.04, 0.22);
  g.add(base);

  const neck = new THREE.Mesh(ctx.cube, ctx.mat('#253042', { roughness: 0.45, metalness: 0.5 }));
  neck.position.set(0, 0.16, -0.04);
  neck.scale.set(0.06, 0.24, 0.06);
  g.add(neck);

  const frame = new THREE.Mesh(ctx.cube, ctx.mat('#131b26', { roughness: 0.4, metalness: 0.5 }));
  frame.position.set(0, 0.34, 0);
  frame.rotation.x = -0.18;
  frame.scale.set(0.76, 0.44, 0.045);
  g.add(frame);

  const screen = new THREE.Mesh(ctx.cube, ctx.mat(accent, { basic: true }));
  screen.position.set(0, 0.34, 0.026);
  screen.rotation.x = -0.18;
  screen.scale.set(0.7, 0.38, 0.012);
  g.add(screen);
}

// ============================================================================
// Main Builder: 3F B-Rank Wars Spectator Hall & Training Rooms
// ============================================================================

export function buildSpectatorFloor() {
  const ctx = createFloorContext({
    floorId: '3F',
    bg: '#0b1422',
    fog: ['#0f1b2d', 95, 250],
    ambientColor: '#bed9f5',
    ambientGround: '#1b2638',
    ambientIntensity: 1.5,
    keyColor: '#e2f1ff',
    keyIntensity: 1.15,
    keyPos: [15, 42, 22],
    fillColor: '#6da8f0',
    fillIntensity: 0.65,
    fillPos: [-28, 28, -24],
  });

  const H_HALL = 12.6;
  const H_FOYER = 8.4;
  const H_TRAIN = 10.0;

  // =========================================================================
  // 1. CENTRAL SOUTH FOYER & ELEVATOR CONCOURSE (x in [-16, 16], z in [12, 24])
  // =========================================================================
  const concourseTex = makeConcourseFloorTexture();
  ctx.box(0, -0.35, 18, 32, 0.35, 12, '#182433', { map: concourseTex, solid: true, roughness: 0.46, metalness: 0.32 });
  // Foyer ceiling at H_FOYER = 8.4m
  ctx.box(0, H_FOYER, 18, 32.6, 0.45, 12.6, '#101a29', { solid: true, roughness: 0.68 });

  // Recessed cool-blue overhead light strips in concourse
  for (const lz of [14.5, 18.0, 21.5]) {
    ctx.box(0, H_FOYER - 0.04, lz, 14.0, 0.05, 0.55, '#9ed0ff', { basic: true });
  }
  // Directional floor guide lines from elevator bay to theater & side training wings
  ctx.box(0, 0.006, 18.0, 0.16, 0.012, 11.4, '#59a6ff', { basic: true });
  ctx.box(0, 0.006, 18.0, 30.8, 0.012, 0.14, '#59a6ff', { basic: true });

  // South perimeter wall of foyer (z = 24.25), split cleanly around elevator bay (x in [-2.35, 2.35], y in [0, 3.6])
  const foyerWallTex = makePanelTexture({
    base: '#203147',
    seam: '#132030',
    cols: 8,
    rows: 3,
    bandY: 0.72,
    bandH: 0.08,
    bandColor: '#13233b',
  });
  ctx.box(-9.3, 0, 24.25, 13.8, H_FOYER, 0.5, '#203147', { map: foyerWallTex, solid: true, roughness: 0.58 });
  ctx.box(9.3, 0, 24.25, 13.8, H_FOYER, 0.5, '#203147', { map: foyerWallTex, solid: true, roughness: 0.58 });
  ctx.box(0, 3.6, 24.25, 5.2, H_FOYER - 3.6, 0.5, '#203147', { solid: true, roughness: 0.58 });

  const elev = ctx.elevatorBay({ x: 0, y: 0, z: 24, facingYaw: 0 });

  // Concourse overhead directional banner facing entering player (+Z face)
  ctx.sign(0, 6.2, 12.28, 10.4, 1.15, 0, '3F B 級排名戰觀戰廳 ＆ 實況解說室', 'SPECTATOR THEATER  ·  LIVE BROADCAST  ·  TRAINING BAYS', '#59a6ff', '#0b182a');

  // West & East Foyer Partition Walls with Sliding Doors to Training Rooms (z = 18.0)
  for (const side of [-1, 1]) {
    const wx = side * 16.0;
    // South of door (z in [19.8, 24.2]) & North of door (z in [12.0, 16.2])
    ctx.box(wx, 0, 22.0, 0.5, H_FOYER, 4.4, '#1c2b3e', { solid: true, roughness: 0.56 });
    ctx.box(wx, 0, 14.1, 0.5, H_FOYER, 4.2, '#1c2b3e', { solid: true, roughness: 0.56 });
    ctx.box(wx, 3.2, 18.0, 0.5, H_FOYER - 3.2, 3.6, '#1c2b3e', { solid: true, roughness: 0.56 });
    // Door jamb frames & accent lights
    const doorAccent = side < 0 ? '#7ec4ff' : '#45ff82';
    for (const jz of [16.05, 19.95]) {
      ctx.box(wx, 0, jz, 0.66, 3.45, 0.28, '#101b29', { solid: true, roughness: 0.45, metalness: 0.5 });
      ctx.box(wx - side * 0.34, 0.2, jz, 0.05, 2.95, 0.08, doorAccent, { basic: true });
    }
    ctx.box(wx, 3.22, 18.0, 0.7, 0.32, 4.2, '#101b29', { roughness: 0.45, metalness: 0.5 });
  }

  ctx.slidingDoor({
    x: -16.0,
    y: 0,
    z: 18.0,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '標準室內訓練室自動門',
    color: '#34495e',
    accent: '#7ec4ff',
  });
  ctx.sign(-15.68, 4.3, 18.0, 4.6, 0.9, Math.PI / 2, '標準室內訓練室', '←  SIM-01 STANDARD TRAINING', '#7ec4ff', '#0d1d30');

  ctx.slidingDoor({
    x: 16.0,
    y: 0,
    z: 18.0,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '戰鬥訓練室自動門',
    color: '#1b2b27',
    accent: '#45ff82',
  });
  ctx.sign(15.68, 4.3, 18.0, 4.6, 0.9, -Math.PI / 2, '戰鬥訓練室', 'COMBAT TRAINING BAY  →', '#45ff82', '#0b1e16');

  // =========================================================================
  // 2. CENTER / NORTH: B-RANK WARS SPECTATOR THEATER HALL
  //    (x in [-16, 16], z in [-25, 12], ceiling H_HALL = 12.6m)
  // =========================================================================
  const theaterFloorTex = makeConcourseFloorTexture();
  ctx.box(0, -0.35, -6.5, 32, 0.35, 37, '#121c2a', { map: theaterFloorTex, solid: true, roughness: 0.54, metalness: 0.24 });
  ctx.box(0, H_HALL, -6.5, 32.8, 0.5, 37.8, '#0b131f', { solid: true, roughness: 0.72 });

  // Outer perimeter walls of Spectator Hall
  ctx.box(0, 0, -25.3, 32.8, H_HALL, 0.6, '#0d1726', { solid: true, roughness: 0.64 });
  ctx.box(-16.3, 0, -6.5, 0.6, H_HALL, 38.0, '#121f33', { solid: true, roughness: 0.62 });
  ctx.box(16.3, 0, -6.5, 0.6, H_HALL, 38.0, '#121f33', { solid: true, roughness: 0.62 });
  // Upper bulkhead closing H_FOYER..H_HALL at z = 12.0
  ctx.box(0, H_FOYER, 12.0, 32.4, H_HALL - H_FOYER, 0.45, '#111d2e', { solid: true, roughness: 0.64 });

  // Acoustic dark-navy vertical wall ribs & subtle cool-blue vertical light coves on East & West theater walls
  for (const side of [-1, 1]) {
    const wx = side * 15.88;
    for (let rz = -22; rz <= 10; rz += 4.0) {
      ctx.box(wx, 0, rz, 0.42, H_HALL, 0.58, '#1a2c47', { solid: true, roughness: 0.55, metalness: 0.3 });
      ctx.box(wx - side * 0.23, 0.6, rz, 0.05, H_HALL - 1.4, 0.08, '#3f84e5', { basic: true });
    }
  }
  // Overhead theater ceiling transverse trusses & recessed cool-blue cove strips
  for (let tz = -20; tz <= 8; tz += 5.6) {
    ctx.box(0, H_HALL - 0.5, tz, 31.6, 0.5, 0.65, '#0e1929', { roughness: 0.6, metalness: 0.35 });
    ctx.box(0, H_HALL - 0.54, tz, 24.0, 0.05, 0.14, '#59a6ff', { basic: true });
  }

  // -------------------------------------------------------------------------
  // 2A. GIANT FRAMELESS MULTI-SPLIT LIVE BROADCAST SCREEN (North Wall)
  // -------------------------------------------------------------------------
  const screenTex = makeBRankBroadcastScreenTexture();
  const screenMat = screenTex
    ? new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
    : ctx.mat('#1a4a8a', { basic: true });
  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(25.2, 10.6), screenMat);
  mainScreen.position.set(0, 6.25, -24.82);
  ctx.root.add(mainScreen);

  // Thin flush recessed backing & animated live accent strips framing top/bottom
  ctx.box(0, 0.8, -24.94, 25.6, 10.9, 0.16, '#070e18', { roughness: 0.5, metalness: 0.4 });
  const livePulseMat = new THREE.MeshBasicMaterial({ color: '#59a6ff', toneMapped: false });
  ctx.box(0, 11.62, -24.8, 25.4, 0.12, 0.08, livePulseMat);
  ctx.box(0, 0.85, -24.8, 25.4, 0.12, 0.08, livePulseMat);

  // Red LIVE tally indicator beacon on top-left corner of giant screen
  const recBeaconMat = new THREE.MeshBasicMaterial({ color: '#ff385c', toneMapped: false });
  ctx.box(-11.8, 11.15, -24.72, 0.42, 0.24, 0.1, recBeaconMat);

  // Soft cool-blue screen wash illuminating the theater front
  const screenLight = new THREE.PointLight('#529cff', 2.4, 42, 1.4);
  screenLight.position.set(0, 6.8, -19.0);
  ctx.scene.add(screenLight);

  // -------------------------------------------------------------------------
  // 2B. TIERED THEATER ROWS, WALKABLE STEPPED SIDE AISLES & BLUE BENCH SEATS
  //     6 tiers rising from North (z = -5.6, y = 0.42) to South (z = +7.6, y = 2.52)
  //     Center Vomitory Passage (x in [-2.6, 2.6], y = 0) stays 100% open & flat!
  // -------------------------------------------------------------------------
  const numTiers = 6;
  const tierDepth = 2.2;
  const tierRise = 0.42; // 6 * 0.42 = 2.52m; 11 steps => riser = 0.229m (<= 0.24m)
  const startZ = -5.6;
  const totalRise = numTiers * tierRise; // 2.52m
  const totalRun = numTiers * tierDepth; // 13.2m (z = -5.6 .. +7.6)

  // Walkable stepped side aisles (West x = -13.6, East x = +13.6, width 2.4m) with handrails
  for (const side of [-1, 1]) {
    const ax = side * 13.6;
    ctx.stairs({
      x: ax,
      y0: 0,
      z: startZ,
      width: 2.4,
      rise: totalRise,
      run: totalRun,
      dirX: 0,
      dirZ: 1,
      color: '#1b283a',
      treadColor: '#364d6b',
      stringerColor: '#5c738f',
      rails: true,
    });

    // Upper Rear Gallery Deck at South top of tiers (z in [7.6, 10.6], y = 2.52)
    ctx.box(side * 9.0, 0, 9.1, 12.0, totalRise, 3.0, '#172334', { solid: true, roughness: 0.65 });
    ctx.box(side * 9.0, totalRise - 0.03, 7.64, 12.0, 0.04, 0.08, '#5a82b5', { roughness: 0.42 });

    // South railing overlooking the foyer (leaving the foyer stair landing x in [±12.4, ±14.8] open!)
    ctx.railing(side * 3.0, 10.52, side * 12.2, 10.52, totalRise, { height: 1.05, color: '#9eb6cf', postStep: 1.15 });
    // Inner railing along central vomitory drop-off
    ctx.railing(side * 3.05, 7.65, side * 3.05, 10.52, totalRise, { height: 1.05, color: '#9eb6cf', postStep: 1.0 });

    // Foyer-side walkable staircase descending from Upper Rear Gallery (z = 10.6, y = 2.52) to Foyer (z = 14.4, y = 0)
    ctx.stairs({
      x: ax,
      y0: 0,
      z: 14.4,
      width: 2.4,
      rise: totalRise,
      run: 3.8,
      dirX: 0,
      dirZ: -1,
      color: '#1b283a',
      treadColor: '#364d6b',
      stringerColor: '#5c738f',
      rails: true,
    });

    // Center vomitory low guard parapet framing the flat center passage (x = ±2.82)
    for (let t = 0; t < numTiers; t++) {
      const topY = (t + 1) * tierRise;
      const zNear = startZ + t * tierDepth;
      const cz = zNear + tierDepth / 2;
      ctx.box(side * 2.9, 0, cz, 0.24, topY + 0.92, tierDepth, '#192638', { solid: true, roughness: 0.58 });
      ctx.box(side * 2.9, topY + 0.92, cz, 0.3, 0.08, tierDepth, '#697685', { roughness: 0.42, metalness: 0.35 });
    }
  }

  // Build all 6 tiered seating decks & signature matte medium-dark blue benches + slate-gray dividers
  for (let t = 0; t < numTiers; t++) {
    const topY = (t + 1) * tierRise;
    const zNear = startZ + t * tierDepth;
    const cz = zNear + tierDepth / 2;
    const seatZ = zNear + 1.42;

    for (const side of [-1, 1]) {
      // Tier concrete/carpet terrace block spanning x in [3.0, 12.4] (or [-12.4, -3.0])
      const bankCenterX = side * 7.7;
      const bankW = 9.4;
      ctx.box(bankCenterX, 0, cz, bankW, topY, tierDepth, '#162233', { solid: true, roughness: 0.72 });
      // Subtle step-edge safety illumination strip along the front edge of each tier
      ctx.box(bankCenterX, topY - 0.025, zNear + 0.05, bankW - 0.2, 0.03, 0.07, '#4a8fe0', { basic: true });

      // Two wide matte medium-dark blue (#294a7a / #223e68) high-back cushioned bench seats per tier
      const benchXs = [side * 5.45, side * 9.95];
      benchXs.forEach((bx, bIdx) => {
        ctx.seat(bx, topY, seatZ, Math.PI, {
          name: `B 級觀戰席（${side < 0 ? '西' : '東'}區第 ${t + 1} 排 ${bIdx + 1}）`,
          color: '#294a7a',
          backColor: '#223e68',
          width: 3.7,
          depth: 0.78,
          exitOffset: { x: 0, z: 0.76 },
        });
        // Signature tall high-back cushion extension + soft cool-blue top highlight edge
        ctx.box(bx, topY + 0.92, seatZ + 0.3, 3.7, 0.34, 0.16, '#223e68', { roughness: 0.76 });
        ctx.box(bx, topY + 1.25, seatZ + 0.29, 3.68, 0.05, 0.14, '#4776b3', { roughness: 0.52 });
      });

      // Signature horizontal slate-gray (#697685) armrest / divider ledges between & flanking seats
      const dividerXs = [side * 3.38, side * 7.7, side * 12.02];
      for (const dx of dividerXs) {
        ctx.box(dx, topY, seatZ + 0.04, 0.28, 0.56, 0.86, '#586473', { roughness: 0.52, metalness: 0.25 });
        ctx.box(dx, topY + 0.56, seatZ + 0.04, 0.34, 0.07, 0.92, '#697685', { roughness: 0.42, metalness: 0.32 });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2C. 實況解說席 (LIVE COMMENTARY BOOTH — Front-Left Lower Plaza)
  //     Deep navy wall with uniform light-blue fine grid lines (S3E11),
  //     dark-gray commentary desk, dual small battle monitors, & magenta/
  //     purple-blue/navy headsets with thin boom microphones.
  // -------------------------------------------------------------------------
  const commDaisY = 0.38;
  // Raised commentary platform (x in [-12.2, -3.2], z in [-15.2, -10.4])
  ctx.box(-7.7, 0, -12.8, 9.0, commDaisY, 4.8, '#1a2738', { solid: true, roughness: 0.62 });
  ctx.box(-7.7, commDaisY - 0.03, -10.42, 9.0, 0.04, 0.08, '#59a6ff', { basic: true });

  // Walkable 2-step entry onto commentary dais on South edge (riser = 0.19m <= 0.24m)
  ctx.stairs({
    x: -7.7,
    y0: 0,
    z: -9.3,
    width: 2.8,
    rise: commDaisY,
    run: 1.1,
    dirX: 0,
    dirZ: -1,
    color: '#203044',
    treadColor: '#3d587a',
    rails: false,
  });

  // Signature deep navy wall with uniform light-blue fine grid lines behind/beside commentary booth
  const gridWallTex = makeCommentaryGridWallTexture();
  ctx.box(-12.05, commDaisY, -12.8, 0.28, 3.5, 4.6, '#152542', { map: gridWallTex, solid: true, roughness: 0.55 });
  ctx.box(-9.8, commDaisY, -10.55, 4.6, 1.35, 0.22, '#152542', { map: gridWallTex, solid: true, roughness: 0.55 });
  ctx.box(-5.2, commDaisY, -10.55, 3.6, 1.35, 0.22, '#152542', { map: gridWallTex, solid: true, roughness: 0.55 });
  // Overhead broadcast booth soffit & sign
  ctx.box(-7.7, commDaisY + 3.45, -12.8, 9.1, 0.28, 4.6, '#111d30', { roughness: 0.55 });
  ctx.box(-7.7, commDaisY + 3.41, -13.1, 7.2, 0.05, 0.28, '#bce0ff', { basic: true });
  ctx.sign(-7.7, commDaisY + 3.9, -10.5, 6.2, 0.72, 0, '實況解說席  //  LIVE COMMENTARY', 'MC 武富櫻子 · 解說 太刀川慶 · 嵐山准', '#75b8ff', '#101f38');

  // Long dark-gray commentary desk facing North (-Z) toward the giant screen
  ctx.box(-7.7, commDaisY, -14.1, 6.8, 0.78, 0.96, '#2b3440', { solid: true, roughness: 0.45, metalness: 0.32 });
  ctx.box(-7.7, commDaisY + 0.78, -14.1, 7.0, 0.07, 1.06, '#3c4757', { roughness: 0.36, metalness: 0.38 });
  ctx.box(-7.7, commDaisY + 0.58, -14.6, 6.4, 0.07, 0.06, '#59a6ff', { basic: true });

  // Dual small battle monitors on the commentary desk
  addDeskMonitor(ctx, -9.2, commDaisY + 0.85, -14.32, 0.16, '#55d8ff');
  addDeskMonitor(ctx, -6.2, commDaisY + 0.85, -14.32, -0.16, '#62c4ff');

  // Detailed magenta / purple-blue / navy headsets with thin boom microphones resting on desk
  addCommentaryHeadset(ctx, -10.1, commDaisY + 0.85, -13.9, 0.25, '#c9388e', '#e0d6e6'); // 武富櫻子 magenta headset
  addCommentaryHeadset(ctx, -7.7, commDaisY + 0.85, -13.88, -0.1, '#4c5bb8', '#cfd8ea'); // 太刀川 purple-blue headset
  addCommentaryHeadset(ctx, -5.3, commDaisY + 0.85, -13.92, -0.32, '#223d73', '#c8d6e8'); // 嵐山 navy headset

  // Three interactive commentator seats (facing North -Z, yaw = Math.PI)
  const commentators = [
    { x: -9.8, name: '實況司儀席（武富櫻子）', color: '#3b3763', backColor: '#282547' },
    { x: -7.7, name: '實況解說席（太刀川慶）', color: '#294a7a', backColor: '#1f375c' },
    { x: -5.6, name: '實況解說席（嵐山准）', color: '#2b476e', backColor: '#1d324f' },
  ];
  for (const c of commentators) {
    ctx.seat(c.x, commDaisY, -12.65, Math.PI, {
      name: c.name,
      color: c.color,
      backColor: c.backColor,
      width: 1.05,
      depth: 0.76,
      exitOffset: { x: 0, z: -1.1 },
    });
  }

  // -------------------------------------------------------------------------
  // 2D. 操作員實況轉播控台包廂 (DARK OPERATOR BROADCAST BOOTH — Front-Right)
  //     Enclosed dark slate-charcoal booth with slanted wide tactical display
  //     (left cyan unit list, right 3-column magenta/pink agent status bars,
  //     overhead sub-monitor) casting cyan/magenta screen glow (S3E4).
  // -------------------------------------------------------------------------
  const opX = 8.4;
  const opZ = -13.0;
  const opW = 9.2; // x in [3.8, 13.0]
  const opD = 5.6; // z in [-15.8, -10.2]
  const opH = 3.8;

  // Dark charcoal floor mat & ceiling roof of enclosed booth
  ctx.box(opX, 0.01, opZ, opW, 0.04, opD, '#0e131c', { roughness: 0.72 });
  ctx.box(opX, opH, opZ, opW + 0.4, 0.32, opD + 0.4, '#101620', { solid: true, roughness: 0.65 });

  // West & East enclosed walls of booth
  ctx.box(opX - opW / 2, 0, opZ, 0.28, opH, opD, '#141c28', { solid: true, roughness: 0.62 });
  ctx.box(opX + opW / 2, 0, opZ, 0.28, opH, opD, '#141c28', { solid: true, roughness: 0.62 });
  // North wall: dark lower bulkhead + panoramic tinted broadcast observation window facing main screen
  ctx.box(opX, 0, opZ - opD / 2, opW, 1.15, 0.28, '#141c28', { solid: true, roughness: 0.62 });
  ctx.box(opX, 3.25, opZ - opD / 2, opW, opH - 3.25, 0.28, '#141c28', { solid: true, roughness: 0.62 });
  ctx.box(opX, 1.15, opZ - opD / 2, opW - 0.5, 2.1, 0.08, '#4688b8', { transparent: true, opacity: 0.22, roughness: 0.15 });
  // South entry wall split around wide 2.6m open doorway (x in [7.1, 9.7]) so player walks right inside
  ctx.box(5.45, 0, opZ + opD / 2, 3.3, opH, 0.28, '#141c28', { solid: true, roughness: 0.62 });
  ctx.box(11.35, 0, opZ + opD / 2, 3.3, opH, 0.28, '#141c28', { solid: true, roughness: 0.62 });
  ctx.box(opX, 2.95, opZ + opD / 2, 2.8, opH - 2.95, 0.28, '#141c28', { solid: true, roughness: 0.62 });
  ctx.sign(opX, 3.45, opZ + opD / 2 + 0.2, 6.2, 0.68, 0, '操作員轉播控台包廂', 'OPERATOR BROADCAST BOOTH  ·  TELEMETRY', '#ff64c4', '#120d1f');

  // Slanted Wide Tactical Operator Display inside booth (facing South toward operator)
  const opScreenTex = makeOperatorBroadcastDisplayTexture();
  const opScreenMat = opScreenTex
    ? new THREE.MeshBasicMaterial({ map: opScreenTex, toneMapped: false })
    : ctx.mat('#3ac8ff', { basic: true });
  // Console pedestal along North interior of booth
  ctx.box(opX, 0, -14.7, 6.6, 0.86, 1.15, '#19212e', { solid: true, roughness: 0.48, metalness: 0.42 });
  const slantedBezel = new THREE.Mesh(ctx.cube, ctx.mat('#0e141f', { roughness: 0.4, metalness: 0.5 }));
  slantedBezel.position.set(opX, 1.38, -14.65);
  slantedBezel.rotation.x = -0.34;
  slantedBezel.scale.set(5.4, 1.68, 0.12);
  ctx.root.add(slantedBezel);

  const slantedDisplay = new THREE.Mesh(new THREE.PlaneGeometry(5.15, 1.52), opScreenMat);
  slantedDisplay.position.set(opX, 1.4, -14.57);
  slantedDisplay.rotation.x = -0.34;
  ctx.root.add(slantedDisplay);

  // Overhead Sub-Monitor suspended above slanted tactical display
  const subBezel = new THREE.Mesh(ctx.cube, ctx.mat('#0e141f', { roughness: 0.4, metalness: 0.5 }));
  subBezel.position.set(opX, 2.95, -14.55);
  subBezel.rotation.x = 0.24;
  subBezel.scale.set(3.4, 0.92, 0.1);
  ctx.root.add(subBezel);

  const subScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 0.76), opScreenMat);
  subScreen.position.set(opX, 2.94, -14.48);
  subScreen.rotation.x = 0.24;
  ctx.root.add(subScreen);

  // Cyan & Magenta screen glow lights inside dark operator booth
  const opCyanLight = new THREE.PointLight('#4de8ff', 1.4, 12, 1.6);
  opCyanLight.position.set(opX - 1.6, 2.1, -13.4);
  ctx.scene.add(opCyanLight);
  const opMagentaLight = new THREE.PointLight('#ff4fb8', 1.4, 12, 1.6);
  opMagentaLight.position.set(opX + 1.6, 2.1, -13.4);
  ctx.scene.add(opMagentaLight);

  // Operator seat & interactive broadcast telemetry terminal
  ctx.seat(opX - 1.1, 0, -12.8, Math.PI, {
    name: '轉播操作員座席',
    color: '#233247',
    backColor: '#162030',
    width: 1.05,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.1 },
  });
  ctx.consoleDesk(opX + 2.35, 0, -12.6, -Math.PI / 2, {
    name: '排名戰實況轉播控制台',
    kind: 'info',
    text: 'B 級排名戰實況轉播系統運作中：主視角無人機、戰術等角地圖、四隊三離子殘量與即時解說音軌同步輸出。',
    color: '#182232',
    accent: '#ff5ec0',
  });

  // =========================================================================
  // 3. WEST WING: 標準室內訓練室 (STANDARD TRAINING ROOM)
  //    x in [-44, -16], z in [4, 30], H = 10.0m
  //    Kazama vs Osamu (S1E17) & 2026 REBOOT exhibition fidelity
  // =========================================================================
  const stdFloorTex = makeStandardArenaFloorTexture();
  ctx.box(-30, -0.35, 17, 28, 0.35, 26, '#c6d2cf', { map: stdFloorTex, solid: true, roughness: 0.56, metalness: 0.12 });
  ctx.box(-30, H_TRAIN, 17, 28.6, 0.5, 26.6, '#d6dfde', { solid: true, roughness: 0.7 });

  // Clean pale lower walls (y = 0..3.45) + light gray-white square-grid metal upper walls (y = 3.45..10.0)
  const stdUpperTex = makeStandardUpperGridTexture();
  // North wall (z = 3.75), South wall (z = 30.25), West wall (x = -44.25)
  ctx.box(-30, 0, 3.75, 28.6, 3.45, 0.5, '#d0dad6', { solid: true, roughness: 0.62 });
  ctx.box(-30, 3.45, 3.75, 28.6, H_TRAIN - 3.45, 0.5, '#dfe7e6', { map: stdUpperTex, solid: true, roughness: 0.52, metalness: 0.22 });

  ctx.box(-30, 0, 30.25, 28.6, 3.45, 0.5, '#d0dad6', { solid: true, roughness: 0.62 });
  ctx.box(-30, 3.45, 30.25, 28.6, H_TRAIN - 3.45, 0.5, '#dfe7e6', { map: stdUpperTex, solid: true, roughness: 0.52, metalness: 0.22 });

  ctx.box(-44.25, 0, 17, 0.5, 3.45, 27.0, '#d0dad6', { solid: true, roughness: 0.62 });
  ctx.box(-44.25, 3.45, 17, 0.5, H_TRAIN - 3.45, 27.0, '#dfe7e6', { map: stdUpperTex, solid: true, roughness: 0.52, metalness: 0.22 });

  // East wall extensions beyond foyer (z in [4, 12] and [24, 30], plus y in [H_FOYER, H_TRAIN])
  ctx.box(-16.0, 0, 8.0, 0.5, H_TRAIN, 8.2, '#d0dad6', { solid: true, roughness: 0.6 });
  ctx.box(-16.0, 0, 27.0, 0.5, H_TRAIN, 6.2, '#d0dad6', { solid: true, roughness: 0.6 });
  ctx.box(-16.0, H_FOYER, 18.0, 0.5, H_TRAIN - H_FOYER, 12.2, '#dfe7e6', { map: stdUpperTex, solid: true, roughness: 0.52 });

  // Multi-band deep navy-gray horizontal wainscoting / baseboards along West, North, South walls
  const addWainscotBands = (x, z, w, d) => {
    ctx.box(x, 0, z, w, 0.34, d, '#1c283b', { roughness: 0.55, metalness: 0.28 });
    ctx.box(x, 0.46, z, w, 0.22, d, '#2a3b54', { roughness: 0.55, metalness: 0.28 });
    ctx.box(x, 3.16, z, w, 0.3, d, '#223147', { roughness: 0.52, metalness: 0.32 });
  };
  addWainscotBands(-30, 4.04, 27.6, 0.08);
  addWainscotBands(-30, 29.96, 27.6, 0.08);
  addWainscotBands(-43.96, 17, 0.08, 25.8);

  // Horizontal recessed grooves & frosted strip light windows on upper walls
  for (const lz of [8.5, 17.0, 25.5]) {
    // West wall frosted strip light windows
    ctx.box(-43.92, 6.2, lz, 0.14, 1.35, 6.2, '#eefaff', { basic: true });
    ctx.box(-43.88, 6.1, lz, 0.18, 0.12, 6.4, '#6b7d87', { roughness: 0.45, metalness: 0.45 });
    ctx.box(-43.88, 7.55, lz, 0.18, 0.12, 6.4, '#6b7d87', { roughness: 0.45, metalness: 0.45 });
  }
  for (const lx of [-37.0, -23.0]) {
    // North & South upper frosted light strips
    ctx.box(lx, 6.2, 4.08, 8.4, 1.35, 0.14, '#eefaff', { basic: true });
    ctx.box(lx, 6.2, 29.92, 8.4, 1.35, 0.14, '#eefaff', { basic: true });
    // Overhead bright clinical light panels
    ctx.box(lx, H_TRAIN - 0.05, 17, 4.2, 0.06, 18.0, '#f2fbff', { basic: true });
  }

  // Bright neutral-cool indoor training room lighting
  const stdLight = new THREE.PointLight('#eef8ff', 2.2, 42, 1.4);
  stdLight.position.set(-30, 8.2, 17);
  ctx.scene.add(stdLight);

  ctx.sign(-43.82, 4.6, 17.0, 8.6, 1.1, Math.PI / 2, '標準室內訓練室  //  SIM-01', 'SINGLE DUEL & BASIC TRIGGER PRACTICE ARENA', '#5298e8', '#152538');

  // Interactive SIM-01 Training Terminal (kind: 'training')
  ctx.consoleDesk(-20.2, 0, 12.2, 0.35, {
    name: 'SIM-01 標準模擬戰訓練終端',
    kind: 'training',
    text: '啟動標準室內訓練室模擬戰系統（支援單挑對練與基礎觸發器操作演練）。',
    color: '#25394f',
    accent: '#75c4ff',
  });

  // Perimeter weapon/practice benches along South wall (well clear of central duel mat)
  for (const rx of [-36.5, -24.5]) {
    ctx.box(rx, 0, 28.4, 4.4, 0.72, 0.9, '#33465c', { solid: true, roughness: 0.55, metalness: 0.35 });
    ctx.box(rx, 0.72, 28.4, 4.5, 0.08, 0.98, '#90a3b0', { roughness: 0.42, metalness: 0.42 });
  }

  // =========================================================================
  // 4. EAST WING: 戰鬥訓練室 (COMBAT TRAINING ROOM)
  //    x in [16, 44], z in [4, 30], H = 10.0m
  //    Dark charcoal concrete + neon-green (#45ff82) 3D geometric grid lines
  // =========================================================================
  const combatFloorTex = makeCombatNeonGridTexture({ repeatX: 6, repeatY: 6, withDiagonals: false });
  const combatWallTex = makeCombatNeonGridTexture({ repeatX: 6, repeatY: 3, withDiagonals: true });

  ctx.box(30, -0.35, 17, 28, 0.35, 26, '#181e23', { map: combatFloorTex, solid: true, roughness: 0.52, metalness: 0.32 });
  ctx.box(30, H_TRAIN, 17, 28.6, 0.5, 26.6, '#12171b', { solid: true, roughness: 0.72 });

  // Outer perimeter charcoal concrete walls with neon-green geometric grid
  ctx.box(30, 0, 3.75, 28.6, H_TRAIN, 0.5, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });
  ctx.box(30, 0, 30.25, 28.6, H_TRAIN, 0.5, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });
  ctx.box(44.25, 0, 17, 0.5, H_TRAIN, 27.0, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });
  // West wall extensions beyond foyer
  ctx.box(16.0, 0, 8.0, 0.5, H_TRAIN, 8.2, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });
  ctx.box(16.0, 0, 27.0, 0.5, H_TRAIN, 6.2, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });
  ctx.box(16.0, H_FOYER, 18.0, 0.5, H_TRAIN - H_FOYER, 12.2, '#1b2228', { map: combatWallTex, solid: true, roughness: 0.58 });

  // 3D Neon-Green (#45ff82) Structural Geometric Ribs & Overhead Grid Bars
  const neonGreenMat = new THREE.MeshBasicMaterial({ color: '#45ff82', toneMapped: false });
  for (let gx = 20; gx <= 40; gx += 5.0) {
    // Ceiling transverse neon bars
    ctx.box(gx, H_TRAIN - 0.14, 17, 0.1, 0.1, 25.4, neonGreenMat);
    // North & South vertical neon wall ribs
    ctx.box(gx, 0.2, 4.06, 0.1, H_TRAIN - 0.4, 0.1, neonGreenMat);
    ctx.box(gx, 0.2, 29.94, 0.1, H_TRAIN - 0.4, 0.1, neonGreenMat);
  }
  for (let gz = 8; gz <= 26; gz += 6.0) {
    // Ceiling longitudinal neon bars
    ctx.box(30, H_TRAIN - 0.14, gz, 27.4, 0.1, 0.1, neonGreenMat);
    // East wall vertical neon ribs
    ctx.box(43.94, 0.2, gz, 0.1, H_TRAIN - 0.4, 0.1, neonGreenMat);
  }
  // Horizontal mid-height neon belt around the Combat Training Room
  ctx.box(30, 3.6, 4.06, 27.6, 0.08, 0.08, neonGreenMat);
  ctx.box(30, 3.6, 29.94, 27.6, 0.08, 0.08, neonGreenMat);
  ctx.box(43.94, 3.6, 17, 0.08, 0.08, 25.6, neonGreenMat);

  // High-contrast cool & neon-green combat room lighting
  const combatGreenLight = new THREE.PointLight('#45ff82', 1.85, 38, 1.5);
  combatGreenLight.position.set(30, 7.6, 17);
  ctx.scene.add(combatGreenLight);
  const combatCoolLight = new THREE.PointLight('#9ce6ff', 1.35, 34, 1.5);
  combatCoolLight.position.set(24, 8.2, 17);
  ctx.scene.add(combatCoolLight);

  ctx.sign(43.82, 5.4, 17.0, 9.2, 1.15, -Math.PI / 2, '戰鬥訓練室  //  COMBAT BAY', 'HIGH-INTENSITY NEIGHBOR & CLOSE-QUARTERS SIMULATION', '#45ff82', '#0b1912');

  // Tactical Geometric Cover Blocks with glowing neon-green trim (leaving wide clear walkways!)
  const coverBlocks = [
    { x: 25.5, z: 11.2, w: 3.2, h: 1.85, d: 1.4 },
    { x: 25.5, z: 22.8, w: 3.2, h: 1.85, d: 1.4 },
    { x: 34.8, z: 11.2, w: 3.2, h: 2.3, d: 1.6 },
    { x: 34.8, z: 22.8, w: 3.2, h: 2.3, d: 1.6 },
    { x: 30.2, z: 17.0, w: 2.2, h: 1.35, d: 2.2 },
    { x: 39.2, z: 17.0, w: 1.8, h: 2.6, d: 4.4 },
  ];
  for (const cb of coverBlocks) {
    ctx.box(cb.x, 0, cb.z, cb.w, cb.h, cb.d, '#20282f', { solid: true, roughness: 0.52, metalness: 0.42 });
    // Glowing neon-green top perimeter outline strips
    ctx.box(cb.x, cb.h + 0.01, cb.z - cb.d / 2 + 0.04, cb.w, 0.05, 0.06, neonGreenMat);
    ctx.box(cb.x, cb.h + 0.01, cb.z + cb.d / 2 - 0.04, cb.w, 0.05, 0.06, neonGreenMat);
    ctx.box(cb.x - cb.w / 2 + 0.04, cb.h + 0.01, cb.z, 0.06, 0.05, cb.d, neonGreenMat);
    ctx.box(cb.x + cb.w / 2 - 0.04, cb.h + 0.01, cb.z, 0.06, 0.05, cb.d, neonGreenMat);
  }

  // Interactive Combat Simulation Terminal (kind: 'training')
  ctx.consoleDesk(20.2, 0, 12.2, -0.35, {
    name: '高強度戰鬥訓練模擬終端',
    kind: 'training',
    text: '啟動戰鬥訓練室高強度近戰與對近界民實戰模擬程序。',
    color: '#192420',
    accent: '#45ff82',
  });

  // =========================================================================
  // 5. LIVE SCREEN PULSE & INDICATOR ANIMATION
  // =========================================================================
  ctx.updaters.push((_dt, elapsed) => {
    const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.4);
    livePulseMat.color.setRGB(0.32 * pulse, 0.64 * pulse, 1.0 * pulse);
    const recBlink = Math.sin(elapsed * 4.2) > -0.25 ? 1.0 : 0.25;
    recBeaconMat.color.setRGB(1.0 * recBlink, 0.2 * recBlink, 0.34 * recBlink);

    screenLight.intensity = 2.25 + 0.25 * Math.sin(elapsed * 1.8);
    opCyanLight.intensity = 1.3 + 0.2 * Math.sin(elapsed * 2.7);
    opMagentaLight.intensity = 1.3 + 0.2 * Math.cos(elapsed * 2.3);

    const gridPulse = 0.82 + 0.18 * Math.sin(elapsed * 2.1);
    neonGreenMat.color.setRGB(0.27 * gridPulse, 1.0 * gridPulse, 0.51 * gridPulse);
  });

  // =========================================================================
  // 6. MAP ZONES & FINALIZE
  // =========================================================================
  ctx.addZone(-16, 16, 12, 24, '3F 中央大廳', '#233c59');
  ctx.addZone(-16, 16, -25, 12, 'B 級排名戰觀戰廳', '#1d375c');
  ctx.addZone(-12.2, -3.2, -15.2, -10.4, '實況解說席', '#2f568c');
  ctx.addZone(3.8, 13.0, -15.8, -10.2, '操作員轉播包廂', '#4a2b5c');
  ctx.addZone(-44, -16, 4, 30, '標準室內訓練室', '#607a78');
  ctx.addZone(16, 44, 4, 30, '戰鬥訓練室', '#1c4230');

  const mapBounds = { xMin: -46, xMax: 46, zMin: -27, zMax: 32 };
  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: {
      elevatorSpawn: elev.spawn,
      elevatorOutside: elev.outside,
    },
  });
}
