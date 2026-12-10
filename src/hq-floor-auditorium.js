import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

// ============================================================================
// Procedural Shared Textures for 8F
// (Enlistment Ceremony Auditorium & PR Press Conference Hall)
// ============================================================================

function makeHoneyHardwoodTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Warm medium honey-brown gymnasium hardwood base (S1E17 / REBOOT)
      ctx.fillStyle = '#b98245';
      ctx.fillRect(0, 0, w, h);

      const plankRows = 16;
      const rowH = h / plankRows;
      const tones = ['#c48d4d', '#b87f42', '#cc9656', '#ae753a', '#c0884a', '#b37a3e'];

      for (let r = 0; r < plankRows; r++) {
        const y = r * rowH;
        const offset = (r * 137) % w;
        const segW = w / 2;
        for (let seg = -1; seg <= 2; seg++) {
          const x = seg * segW + offset - w;
          if (x + segW < 0 || x > w) continue;
          ctx.fillStyle = tones[(r * 3 + seg + 6) % tones.length];
          ctx.fillRect(x, y + 1, segW - 2, rowH - 2);

          // Subtle honey-oak wood grain streaks
          ctx.fillStyle = 'rgba(110, 62, 22, 0.13)';
          ctx.fillRect(x + 8, y + rowH * 0.28, segW - 18, 2);
          ctx.fillStyle = 'rgba(248, 214, 160, 0.14)';
          ctx.fillRect(x + 14, y + rowH * 0.66, segW - 28, 2);

          // Butt-end plank seam
          ctx.fillStyle = 'rgba(84, 48, 18, 0.34)';
          ctx.fillRect(x + segW - 2, y, 2, rowH);
        }
        // Horizontal plank joint
        ctx.fillStyle = 'rgba(84, 48, 18, 0.28)';
        ctx.fillRect(0, y, w, 1.5);
      }

      // Soft polished gymnasium lacquer sheen across planks
      const sheen = ctx.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(255, 240, 210, 0.08)');
      sheen.addColorStop(0.5, 'rgba(255, 240, 210, 0.0)');
      sheen.addColorStop(1, 'rgba(255, 240, 210, 0.07)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    },
    { repeatX: 6, repeatY: 8 },
  );
}

function makeKhakiVerticalPanelTexture() {
  return makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      // Light khaki / tan vertical stage facade paneling (#c7b999)
      ctx.fillStyle = '#c7b999';
      ctx.fillRect(0, 0, w, h);

      const slats = 16;
      const sw = w / slats;
      for (let i = 0; i < slats; i++) {
        const x = i * sw;
        ctx.fillStyle = i % 2 === 0 ? '#cbbd9d' : '#c2b392';
        ctx.fillRect(x + 1, 0, sw - 2, h);
        // Subtle vertical wood grain & bevel shadow
        ctx.fillStyle = 'rgba(255, 248, 232, 0.18)';
        ctx.fillRect(x + 2, 0, 3, h);
        ctx.fillStyle = 'rgba(92, 78, 54, 0.32)';
        ctx.fillRect(x, 0, 2, h);
      }

      // Clean base plinth band & top shadow under stage nosing
      ctx.fillStyle = 'rgba(84, 70, 48, 0.26)';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillStyle = '#8b7b5d';
      ctx.fillRect(0, h - 18, w, 18);
    },
    { repeatX: 6, repeatY: 1 },
  );
}

function makeCrimsonCurtainTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Deep crimson pleated stage velvet curtains (#7a1826 / #5e101c)
      ctx.fillStyle = '#6c1421';
      ctx.fillRect(0, 0, w, h);

      const pleats = 16;
      const pw = w / pleats;
      for (let i = 0; i < pleats; i++) {
        const x = i * pw;
        const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
        grad.addColorStop(0.0, '#440912');
        grad.addColorStop(0.24, '#7a1826');
        grad.addColorStop(0.5, '#962233');
        grad.addColorStop(0.76, '#65121f');
        grad.addColorStop(1.0, '#3e0810');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, pw + 0.5, h);
      }

      // Subtle vertical velvet lighting gradient (warmer mid-stage, richer bottom hem)
      const vGrad = ctx.createLinearGradient(0, 0, 0, h);
      vGrad.addColorStop(0, 'rgba(30, 4, 10, 0.25)');
      vGrad.addColorStop(0.45, 'rgba(255, 195, 190, 0.06)');
      vGrad.addColorStop(1, 'rgba(24, 3, 8, 0.38)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, w, h);
    },
    { repeatX: 4, repeatY: 1 },
  );
}

function makePentagonalBorderBannerTexture() {
  return makeCanvasTexture(512, 640, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // Outer pentagonal ceremonial banner silhouette (flat top, tapering bottom point)
    const drawPentagon = (inset) => {
      ctx.beginPath();
      ctx.moveTo(inset, inset);
      ctx.lineTo(w - inset, inset);
      ctx.lineTo(w - inset, h * 0.72 - inset * 0.4);
      ctx.lineTo(w / 2, h - inset * 1.15);
      ctx.lineTo(inset, h * 0.72 - inset * 0.4);
      ctx.closePath();
    };

    // Deep ceremonial navy-blue banner body
    drawPentagon(10);
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#132f5e');
    bgGrad.addColorStop(0.5, '#193b73');
    bgGrad.addColorStop(1, '#0e2347');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Thick metallic gold outer trim & refined inner gold pinstripe
    drawPentagon(14);
    ctx.strokeStyle = '#e5ba5c';
    ctx.lineWidth = 14;
    ctx.stroke();

    drawPentagon(32);
    ctx.strokeStyle = '#f6d98a';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Gold fringe along the lower V edges
    ctx.strokeStyle = '#d9a844';
    ctx.lineWidth = 3;
    for (let t = 0.06; t <= 0.94; t += 0.055) {
      const lx = 14 + (w / 2 - 14) * t;
      const ly = h * 0.72 + (h - 14 - h * 0.72) * t;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + 12);
      ctx.stroke();

      const rx = w - 14 - (w / 2 - 14) * t;
      ctx.beginPath();
      ctx.moveTo(rx, ly);
      ctx.lineTo(rx, ly + 12);
      ctx.stroke();
    }

    // Central BORDER diamond & ring emblem
    const cx = w / 2;
    const cy = h * 0.41;

    ctx.strokeStyle = '#e8c166';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 146, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#7cd7f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();

    // Diamond inner crest
    ctx.fillStyle = '#0e2449';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 118);
    ctx.lineTo(cx + 102, cy);
    ctx.lineTo(cx, cy + 118);
    ctx.lineTo(cx - 102, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f5d788';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Center ribbon bar with bold BORDER lettering
    ctx.fillStyle = '#091833';
    ctx.fillRect(cx - 178, cy - 38, 356, 76);
    ctx.strokeStyle = '#e8c166';
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 178, cy - 38, 356, 76);

    ctx.fillStyle = '#fff9e8';
    ctx.font = '700 62px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BORDER', cx, cy + 3);

    // Top & bottom ceremonial mottos
    ctx.fillStyle = '#f4d585';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('DEFENSE ORGANIZATION', cx, 82);
    ctx.font = '600 24px sans-serif';
    ctx.fillText('MIKADO CITY HQ', cx, h * 0.72);
    ctx.fillStyle = '#a9dcf0';
    ctx.font = '600 19px sans-serif';
    ctx.fillText('ENLISTMENT CEREMONY', cx, h * 0.79);
  });
}

function makeLouveredWoodWallTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Medium-dark brown horizontal louvered wood-slat acoustic paneling (S1E38)
      ctx.fillStyle = '#3c2618';
      ctx.fillRect(0, 0, w, h);

      const slats = 24;
      const sh = h / slats;
      for (let i = 0; i < slats; i++) {
        const y = i * sh;
        const grad = ctx.createLinearGradient(0, y, 0, y + sh);
        grad.addColorStop(0.0, '#784f32');
        grad.addColorStop(0.28, '#664128');
        grad.addColorStop(0.68, '#50321d');
        grad.addColorStop(0.84, '#24150c');
        grad.addColorStop(1.0, '#1c1009');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, w, sh);

        // Subtle fine horizontal wood grain across each louver slat
        ctx.fillStyle = 'rgba(230, 185, 138, 0.08)';
        ctx.fillRect(0, y + 3, w, 2);
      }

      // Subtle vertical architectural panel dividers
      ctx.fillStyle = 'rgba(26, 15, 9, 0.45)';
      ctx.fillRect(0, 0, 4, h);
      ctx.fillRect(w / 2 - 2, 0, 4, h);
    },
    { repeatX: 4, repeatY: 2 },
  );
}

function makePressWoodFloorTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      // Medium warm wood-strip floor for PR Press Conference Hall & Backstage
      ctx.fillStyle = '#8b5e38';
      ctx.fillRect(0, 0, w, h);

      const strips = 12;
      const sh = h / strips;
      const tones = ['#94663e', '#865a34', '#9c6d44', '#7e522e', '#8e6039'];
      for (let r = 0; r < strips; r++) {
        const y = r * sh;
        const shift = (r * 93) % w;
        const segW = w / 2;
        for (let s = -1; s <= 2; s++) {
          const x = s * segW + shift - w;
          if (x + segW < 0 || x > w) continue;
          ctx.fillStyle = tones[(r * 2 + s + 5) % tones.length];
          ctx.fillRect(x + 1, y + 1, segW - 2, sh - 2);
          ctx.fillStyle = 'rgba(54, 30, 14, 0.22)';
          ctx.fillRect(x + 10, y + sh * 0.45, segW - 20, 2);
        }
        ctx.fillStyle = 'rgba(42, 24, 10, 0.35)';
        ctx.fillRect(0, y, w, 2);
      }
    },
    { repeatX: 5, repeatY: 7 },
  );
}

function makeLightDrapesTexture() {
  return makeCanvasTexture(
    256,
    512,
    (ctx, w, h) => {
      // Light-brown pleated floor-length drapes (S1E38)
      ctx.fillStyle = '#bfa688';
      ctx.fillRect(0, 0, w, h);
      const folds = 10;
      const fw = w / folds;
      for (let i = 0; i < folds; i++) {
        const x = i * fw;
        const grad = ctx.createLinearGradient(x, 0, x + fw, 0);
        grad.addColorStop(0.0, '#8d755a');
        grad.addColorStop(0.3, '#cbb599');
        grad.addColorStop(0.55, '#d9c6ab');
        grad.addColorStop(0.85, '#9f876b');
        grad.addColorStop(1.0, '#846d53');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, fw + 0.5, h);
      }
      // Woven fabric texture hint
      ctx.fillStyle = 'rgba(90, 70, 48, 0.08)';
      for (let y = 0; y < h; y += 8) {
        ctx.fillRect(0, y, w, 1);
      }
    },
    { repeatX: 2, repeatY: 1 },
  );
}

function makeBinderBookcaseTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Tall gray-metal sliding glass-door bookcase stocked with reddish-brown & gray-green binders (S1E37)
    ctx.fillStyle = '#535e63';
    ctx.fillRect(0, 0, w, h);

    const shelves = 5;
    const shelfH = h / shelves;
    const binderPalette = ['#8c3c31', '#783228', '#687f74', '#586d63', '#964638', '#758c81'];

    for (let s = 0; s < shelves; s++) {
      const y0 = s * shelfH;
      // Recess shadow behind books
      ctx.fillStyle = '#384145';
      ctx.fillRect(10, y0 + 8, w - 20, shelfH - 18);

      // Neat row of archive binders
      let bx = 18;
      let idx = s * 7;
      while (bx < w - 34) {
        const bw = 20 + ((idx * 7) % 10);
        const bh = shelfH - 28 - ((idx * 5) % 10);
        const by = y0 + shelfH - 12 - bh;
        ctx.fillStyle = binderPalette[idx % binderPalette.length];
        ctx.fillRect(bx, by, bw - 2, bh);

        // Spine highlight & crisp white archive index tag
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(bx + 1, by, 3, bh);
        ctx.fillStyle = '#ece9df';
        ctx.fillRect(bx + 3, by + 12, bw - 8, 16);
        ctx.fillStyle = '#2d373b';
        ctx.fillRect(bx + 5, by + 18, bw - 12, 3);
        // Finger-pull ring hole on binder spine
        ctx.fillStyle = '#2a3033';
        ctx.beginPath();
        ctx.arc(bx + (bw - 2) / 2, by + bh - 14, 3.2, 0, Math.PI * 2);
        ctx.fill();

        bx += bw + 1;
        idx++;
      }

      // Metal shelf plate
      ctx.fillStyle = '#9aa5ab';
      ctx.fillRect(6, y0 + shelfH - 12, w - 12, 10);
      ctx.fillStyle = '#6c777d';
      ctx.fillRect(6, y0 + shelfH - 2, w - 12, 3);
    }
  });
}

function makePressNameplateTexture(leaderName, title) {
  return makeCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#152538';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9b15f';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#f8f3e6';
    ctx.font = '700 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(leaderName, w / 2, 38);
    ctx.fillStyle = '#e0b865';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(title, w / 2, 72);
  });
}

// ============================================================================
// 8F Builder: Enlistment Ceremony Auditorium & PR Press Conference Hall
// ============================================================================

export function buildAuditoriumFloor() {
  const ctx = createFloorContext({
    floorId: '8F',
    bg: '#23201b',
    fog: ['#2c2822', 105, 260],
    ambientColor: '#f5efe4',
    ambientGround: '#4a4035',
    ambientIntensity: 1.55,
    keyColor: '#fff6e6',
    keyIntensity: 1.25,
    keyPos: [18, 42, 24],
    fillColor: '#cde2f2',
    fillIntensity: 0.6,
    fillPos: [-28, 30, -18],
  });

  const { box, mat, sign, stairs, consoleDesk, seat, slidingDoor, elevatorBay, addZone, objects, updaters, root, scene } = ctx;

  // -------------------------------------------------------------------------
  // Shared Geometries & Shared Materials (created ONCE outside loops)
  // -------------------------------------------------------------------------
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
  const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
  const centerCourtRingGeo = new THREE.RingGeometry(2.42, 2.56, 48);
  const nameplatePlaneGeo = new THREE.PlaneGeometry(0.92, 0.34);

  const honeyFloorTex = makeHoneyHardwoodTexture();
  const honeyFloorMat = honeyFloorTex
    ? mat('#ffffff', { map: honeyFloorTex, roughness: 0.42, metalness: 0.08 })
    : mat('#b98245', { roughness: 0.42, metalness: 0.08 });
  const stageDeckMat = honeyFloorTex
    ? mat('#e6d1b8', { map: honeyFloorTex, roughness: 0.46, metalness: 0.08 })
    : mat('#ae783e', { roughness: 0.46, metalness: 0.08 });

  const audWallTex = makePanelTexture({
    base: '#d4dcd9',
    seam: '#b4c0bc',
    cols: 8,
    rows: 4,
    rivets: false,
  });
  const audWallMat = audWallTex
    ? mat('#ffffff', { map: audWallTex, roughness: 0.78, metalness: 0.06 })
    : mat('#d4dcd9', { roughness: 0.78, metalness: 0.06 });

  const khakiPanelTex = makeKhakiVerticalPanelTexture();
  const khakiPanelMat = khakiPanelTex
    ? mat('#ffffff', { map: khakiPanelTex, roughness: 0.7, metalness: 0.06 })
    : mat('#c7b999', { roughness: 0.7, metalness: 0.06 });

  const crimsonTex = makeCrimsonCurtainTexture();
  const crimsonMat = crimsonTex
    ? mat('#ffffff', { map: crimsonTex, roughness: 0.88, metalness: 0.04 })
    : mat('#7a1826', { roughness: 0.88, metalness: 0.04 });

  const louveredWoodTex = makeLouveredWoodWallTexture();
  const louveredWoodMat = louveredWoodTex
    ? mat('#ffffff', { map: louveredWoodTex, roughness: 0.68, metalness: 0.08 })
    : mat('#5b3a24', { roughness: 0.68, metalness: 0.08 });

  const pressFloorTex = makePressWoodFloorTexture();
  const pressFloorMat = pressFloorTex
    ? mat('#ffffff', { map: pressFloorTex, roughness: 0.56, metalness: 0.08 })
    : mat('#8b5e38', { roughness: 0.56, metalness: 0.08 });

  const drapesTex = makeLightDrapesTexture();
  const drapesMat = drapesTex
    ? mat('#ffffff', { map: drapesTex, roughness: 0.86, metalness: 0.02 })
    : mat('#c2a98b', { roughness: 0.86, metalness: 0.02 });

  const binderTex = makeBinderBookcaseTexture();
  const binderMat = binderTex
    ? mat('#ffffff', { map: binderTex, roughness: 0.62, metalness: 0.06 })
    : mat('#687f74', { roughness: 0.62, metalness: 0.06 });

  const navyFasciaMat = mat('#1c2d4a', { roughness: 0.56, metalness: 0.24 });
  const pillarMat = mat('#cbd5d2', { roughness: 0.74, metalness: 0.1 });
  const prosceniumMat = mat('#b2834b', { roughness: 0.58, metalness: 0.12 });
  const prosceniumTrimMat = mat('#8d6232', { roughness: 0.52, metalness: 0.16 });
  const courtLineMat = mat('#f2eee3', { roughness: 0.45, metalness: 0.04 });
  const pressOffWhiteMat = mat('#efeae0', { roughness: 0.84, metalness: 0.04 });
  const darkWoodMat = mat('#422a1b', { roughness: 0.62, metalness: 0.1 });
  const lightWoodMat = mat('#c89c68', { roughness: 0.56, metalness: 0.08 });
  const brassMat = mat('#d6ae55', { roughness: 0.28, metalness: 0.78 });
  const darkMetalMat = mat('#22282e', { roughness: 0.44, metalness: 0.62 });
  const silverMetalMat = mat('#cfd7de', { roughness: 0.26, metalness: 0.8 });
  const cabinetGrayMat = mat('#89949b', { roughness: 0.44, metalness: 0.48 });
  const glassSlidingMat = mat('#cde6ec', { transparent: true, opacity: 0.26, roughness: 0.14, metalness: 0.12 });

  // Helper for lightweight shared-geometry cylinders & spheres
  function addCyl(x, y, z, rTop, rBot, h, material, { parent = root, rotX = 0, rotY = 0, rotZ = 0 } = {}) {
    const m = new THREE.Mesh(cylGeo, material);
    m.position.set(x, y, z);
    m.scale.set((rTop + rBot) * 0.5, h, (rTop + rBot) * 0.5);
    if (rotX) m.rotation.x = rotX;
    if (rotY) m.rotation.y = rotY;
    if (rotZ) m.rotation.z = rotZ;
    parent.add(m);
    return m;
  }

  function addSphere(x, y, z, radius, material, { parent = root } = {}) {
    const m = new THREE.Mesh(sphereGeo, material);
    m.position.set(x, y, z);
    m.scale.set(radius, radius, radius);
    parent.add(m);
    return m;
  }

  // =========================================================================
  // 1. SOUTH ELEVATOR BAY & CEREMONIAL FOYER
  //    x in [-15, 15], z in [14, 24], H = 5.8 m
  //    Unobstructed >= 6 m straight north (-Z) walk-out into Auditorium
  // =========================================================================
  const FOYER_H = 5.8;
  const AUD_H = 11.4;
  const STAGE_H = 1.26; // 6 steps in ctx.stairs -> riser = 0.21 m (<= 0.22 m)
  const PRESS_H = 6.2;

  const elev = elevatorBay({ x: 0, y: 0, z: 24, facingYaw: 0 });

  // Foyer floor (terrazzo stone) & ceiling (top at y = 0.0, cleanly abutting Auditorium at z = 14.0)
  box(0, -0.25, 19.08, 30.32, 0.25, 10.16, '#8f9896', { solid: true, roughness: 0.58, metalness: 0.12 });
  box(0, FOYER_H, 19.08, 30.32, 0.32, 10.16, '#d3dbd8', { solid: true, roughness: 0.8 });

  // Foyer ceremonial carpet / inlaid pathway strips (offset >= 0.015 m to avoid Z-fighting)
  box(0, 0.016, 18.8, 5.2, 0.008, 9.2, '#7d2230', { roughness: 0.88 });
  for (const gx of [-2.72, 2.72]) {
    box(gx, 0.016, 18.8, 0.18, 0.008, 9.2, '#d6ae55', { roughness: 0.45, metalness: 0.35 });
  }
  // East path inlay from center foyer toward Press Conference Hall sliding door (z = 16.5)
  box(8.8, 0.016, 16.5, 11.8, 0.008, 3.0, '#7c5739', { roughness: 0.72 });
  // Brass threshold strip between Foyer (z = 14) and Auditorium hardwood floor
  box(0, 0.016, 14.0, 29.6, 0.01, 0.14, brassMat);

  // Foyer recessed linear ceiling lights
  for (const lz of [16.5, 20.8]) {
    box(0, FOYER_H - 0.08, lz, 24.0, 0.08, 0.64, '#243447', { roughness: 0.55 });
    box(0, FOYER_H - 0.11, lz, 23.4, 0.04, 0.38, '#fff7e6', { basic: true });
  }

  // Foyer South Wall (z = 24.16) cleanly flanking elevator frame & lintel with zero overlap
  // Elevator side jambs span x in [-2.35, 2.35], y in [0, 4.1]; lintel spans x in [-2.6, 2.6], y in [3.0, 4.1]
  box(-8.84, 0, 24.16, 12.96, 3.0, 0.32, audWallMat, { solid: true });
  box(8.84, 0, 24.16, 12.96, 3.0, 0.32, audWallMat, { solid: true });
  box(-8.97, 3.0, 24.16, 12.7, 1.1, 0.32, audWallMat, { solid: true });
  box(8.97, 3.0, 24.16, 12.7, 1.1, 0.32, audWallMat, { solid: true });
  box(0, 4.1, 24.16, 30.64, FOYER_H - 4.1, 0.32, audWallMat, { solid: true });
  // Navy horizontal baseboard & waist band on South Foyer wall
  for (const sx of [-8.84, 8.84]) {
    box(sx, 0, 23.96, 12.4, 0.24, 0.06, navyFasciaMat);
    box(sx, 2.55, 23.96, 12.4, 0.22, 0.06, navyFasciaMat);
  }

  // Foyer-to-Auditorium grand open ceremonial archway at z = 14.0
  // Wide 14 m completely unobstructed center opening (x in [-7.0, 7.0], y in [0, 5.2])
  for (const side of [-1, 1]) {
    // Flanking decorative screen walls (x in [±7.6, ±14.9], leaving full open center!)
    box(side * 11.25, 0, 14.0, 7.3, 5.4, 0.32, audWallMat, { solid: true });
    box(side * 11.25, 0, 14.2, 7.0, 0.24, 0.06, navyFasciaMat);
    // Grand archway framing pilasters at x = ±7.3
    box(side * 7.3, 0, 14.0, 0.62, 5.4, 0.68, pillarMat, { solid: true });
    box(side * 7.3, 0, 14.0, 0.72, 0.32, 0.76, navyFasciaMat);
  }
  sign(
    0,
    4.92,
    14.34,
    8.2,
    0.96,
    0,
    'AUD-8F  ·  入隊典禮大講堂',
    'ENLISTMENT CEREMONY AUDITORIUM  ·  直行進入大講堂  ｜  右側前往記者會見場 →',
    '#e0a958',
    '#16243a',
  );

  // Ceremonial Recruit Check-in Terminal (West side of South Foyer)
  consoleDesk(-7.6, 0, 18.6, 0.35, {
    name: '新進隊員入隊報到終端（C級登錄處）',
    kind: 'briefing',
    color: '#20324a',
    accent: '#e0a958',
    text: '【BORDER 入隊典禮報到櫃檯】\n歡迎來到 BORDER 總部 8F 入隊典禮大講堂！\n・新進 C 級訓練生請確認隊員編號、領取訓練用觸發器並依序由中央走道入座。\n・典禮流程：城戶司令致詞 → 忍田本部長訓示 → 三離子適性登錄與分發說明。',
  });
  // Decorative ceremonial stanchion posts beside check-in area
  for (const sx of [-10.2, -5.0]) {
    addCyl(sx, 0.48, 19.2, 0.04, 0.04, 0.96, brassMat);
    addCyl(sx, 0.04, 19.2, 0.16, 0.18, 0.08, darkMetalMat);
  }

  // West Wall spanning both Auditorium & Foyer (x = -15.16, inner face at -15.0)
  box(-15.16, 0, -7.08, 0.32, AUD_H, 42.32, audWallMat, { solid: true }); // Auditorium West
  box(-15.16, 0, 19.08, 0.32, FOYER_H, 10.16, audWallMat, { solid: true }); // Foyer West
  box(-14.96, 0, 19.08, 0.06, 0.24, 9.8, navyFasciaMat);

  // East Partition Wall separating Auditorium/Foyer (x <= 15.0) from East Wing Press Hall (x >= 15.32)
  // Wide automatic slidingDoor opening at z = 16.5 (w = 3.8 m => z in [14.6, 18.4], h = 3.4 m)
  box(15.16, 0, -6.7, 0.32, AUD_H, 42.6, audWallMat, { solid: true }); // z in [-28.0, 14.6]
  box(15.16, 0, 21.36, 0.32, PRESS_H, 5.92, audWallMat, { solid: true }); // z in [18.4, 24.32]
  box(15.16, 3.4, 16.5, 0.32, PRESS_H - 3.4, 3.8, audWallMat, { solid: true }); // Header over door

  // Decorative dark-wood & brass surround framing the East Wing sliding door (outside [14.6, 18.4])
  box(15.16, 3.38, 16.5, 0.48, 0.24, 4.32, darkWoodMat);
  for (const dz of [14.48, 18.52]) {
    box(15.16, 0, dz, 0.48, 3.55, 0.24, darkWoodMat);
  }
  slidingDoor({
    x: 15.16,
    y: 0,
    z: 16.5,
    w: 3.8,
    h: 3.4,
    axis: { x: 0, z: 1 },
    name: '廣報部記者會見場自動門',
    color: '#4f3523',
    accent: '#e0a958',
  });
  sign(
    14.96,
    4.32,
    16.5,
    5.2,
    0.92,
    -Math.PI / 2,
    '廣報部記者會見場＆後台',
    'PR PRESS CONFERENCE HALL & BACKSTAGE',
    '#e0a958',
    '#241810',
  );

  // =========================================================================
  // 2. CENTER & WEST: ENLISTMENT CEREMONY AUDITORIUM (入隊典禮大講堂)
  //    x in [-15, 15], z in [-28, 14], H = 11.4 m
  //    Faithful to S1E17 (3924/story_img_1.jpg) & 2026 REBOOT Exhibition
  // =========================================================================

  // Warm medium honey-brown polished gymnasium hardwood floor (top at y = 0.0)
  box(0, -0.25, -7.08, 30.32, 0.25, 42.16, honeyFloorMat, { solid: true });

  // Crisp white/off-white rectangular gymnasium court lines (offset y = 0.016 >= 0.015 m, non-overlapping!)
  const COURT_Y = 0.016;
  const COURT_H = 0.006;
  // North & South baselines (z = -15.2 and z = 11.8)
  box(0, COURT_Y, -15.2, 22.8, COURT_H, 0.12, courtLineMat);
  box(0, COURT_Y, 11.8, 22.8, COURT_H, 0.12, courtLineMat);
  // West & East sidelines (stopped cleanly inside baselines: z in [-15.13, 11.73])
  box(-11.4, COURT_Y, -1.7, 0.12, COURT_H, 26.86, courtLineMat);
  box(11.4, COURT_Y, -1.7, 0.12, COURT_H, 26.86, courtLineMat);
  // Center court dividing line (split around center ring so zero coplanar overlap)
  box(-6.94, COURT_Y, -1.7, 8.76, COURT_H, 0.1, courtLineMat);
  box(6.94, COURT_Y, -1.7, 8.76, COURT_H, 0.1, courtLineMat);
  // Center court circle ring (y = 0.019)
  const courtRing = new THREE.Mesh(centerCourtRingGeo, courtLineMat);
  courtRing.rotation.x = -Math.PI / 2;
  courtRing.position.set(0, 0.019, -1.7);
  root.add(courtRing);
  // Inner court key lines (North & South half-court rectangular boxes, non-overlapping)
  for (const kz of [-10.2, 6.8]) {
    box(0, COURT_Y, kz, 6.4, COURT_H, 0.09, courtLineMat);
  }
  for (const side of [-1, 1]) {
    box(side * 3.16, COURT_Y, -12.7, 0.09, COURT_H, 4.86, courtLineMat);
    box(side * 3.16, COURT_Y, 9.3, 0.09, COURT_H, 4.86, courtLineMat);
  }

  // Auditorium North Wall behind stage (z = -28.16) & South Upper Wall above foyer (z = 14.16)
  box(0, 0, -28.16, 30.64, AUD_H, 0.32, audWallMat, { solid: true });
  box(0, 5.4, 14.16, 30.32, AUD_H - 5.4, 0.32, audWallMat, { solid: true });

  // Auditorium Ceiling, Structural Roof Trusses & High-Bay Warm Gymnasium Lighting
  box(0, AUD_H, -7.0, 30.64, 0.36, 42.64, '#cfd8d5', { solid: true, roughness: 0.84 });
  for (let bz = -24.0; bz <= 10.0; bz += 6.8) {
    box(0, AUD_H - 0.56, bz, 29.8, 0.56, 0.42, '#8b999c', { roughness: 0.62, metalness: 0.25 });
  }
  for (const lz of [-20.6, -13.8, -7.0, -0.2, 6.6]) {
    for (const lx of [-7.2, 0, 7.2]) {
      box(lx, AUD_H - 0.16, lz, 3.2, 0.14, 1.15, '#2b3a4a', { roughness: 0.5 });
      box(lx, AUD_H - 0.2, lz, 2.9, 0.05, 0.92, '#fff8e8', { basic: true });
    }
  }

  // Left & Right Upper Recessed 2nd-Floor Balcony Overhangs with Deep Navy Horizontal Fascia (#1c2d4a)
  for (const side of [-1, 1]) {
    // Overhanging 2nd-floor balcony slab (x in [±12.4, ±15.0], z in [-16.6, 13.8])
    box(side * 13.7, 5.38, -1.4, 2.6, 0.3, 30.4, '#c7d1ce', { roughness: 0.78 });
    // Signature deep navy horizontal fascia band (#1c2d4a)
    box(side * 12.34, 5.36, -1.4, 0.14, 1.02, 30.4, navyFasciaMat);
    // Clean upper & lower light silver trim moldings on navy fascia
    box(side * 12.24, 5.38, -1.4, 0.05, 0.08, 30.4, '#dde6e9');
    box(side * 12.24, 6.3, -1.4, 0.05, 0.08, 30.4, '#dde6e9');
    // Balcony safety railing bars & posts above fascia (y = 6.38..7.16)
    box(side * 12.34, 7.12, -1.4, 0.06, 0.06, 30.4, '#d8e3e8', { metalness: 0.45, roughness: 0.4 });
    box(side * 12.34, 6.76, -1.4, 0.05, 0.05, 30.4, '#b8c8d0', { metalness: 0.45, roughness: 0.4 });
    for (let pz = -16.0; pz <= 13.2; pz += 3.65) {
      box(side * 12.34, 6.38, pz, 0.05, 0.78, 0.05, '#d8e3e8', { metalness: 0.45 });
    }

    // Stout square structural pillars supporting the 2nd-floor balcony overhangs (x = ±12.82)
    for (const pz of [-14.8, -8.2, -1.6, 5.0, 11.6]) {
      box(side * 12.82, 0, pz, 0.94, 0.34, 0.94, navyFasciaMat, { solid: true });
      box(side * 12.82, 0.34, pz, 0.84, 4.84, 0.84, pillarMat, { solid: true });
      box(side * 12.82, 5.18, pz, 0.94, 0.2, 0.94, '#b5c2be');
    }

    // Lower wall dark-navy baseboard under balcony
    box(side * 14.96, 0, -1.4, 0.06, 0.24, 30.2, navyFasciaMat);

    // High clerestory daylight windows recessed in the upper 2nd-floor gallery walls
    for (const wz of [-12.2, -5.0, 2.2, 9.4]) {
      box(side * 14.92, 7.45, wz, 0.1, 2.7, 5.2, navyFasciaMat);
      box(side * 14.84, 7.6, wz, 0.05, 2.4, 4.9, '#eff7fa', { basic: true });
      // Mullions
      for (const mo of [-1.2, 1.2]) {
        box(side * 14.79, 7.6, wz + mo, 0.06, 2.4, 0.08, navyFasciaMat);
      }
    }
  }

  // Matching South Rear 2nd-Floor Balcony Fascia wrapping above the Foyer opening (x in [-12.26, 12.26])
  box(0, 5.36, 13.86, 24.52, 1.02, 0.16, navyFasciaMat);
  box(0, 5.38, 13.75, 24.52, 0.08, 0.05, '#dde6e9');
  box(0, 6.3, 13.75, 24.52, 0.08, 0.05, '#dde6e9');
  box(0, 7.12, 13.86, 24.52, 0.06, 0.06, '#d8e3e8', { metalness: 0.45 });

  // -------------------------------------------------------------------------
  // RAISED MAIN STAGE (North End: z in [-28, -17.0], y = 0 -> STAGE_H = 1.26)
  // -------------------------------------------------------------------------
  // Stage solid deck platform
  box(0, 0, -22.5, 30.0, STAGE_H, 11.0, stageDeckMat, { solid: true });

  // Stage front facade clad in light khaki/tan vertical paneling (#c7b999), cleanly proud of z = -17.0
  // Runs across left & center (x in [-14.95, 8.95]) leaving x in [9.0, 11.4] for the right-side ramp/stairs
  box(-3.0, 0, -16.95, 23.9, STAGE_H - 0.06, 0.08, khakiPanelMat);
  box(13.2, 0, -16.95, 3.5, STAGE_H - 0.06, 0.08, khakiPanelMat);
  // Crisp dark-walnut top stage edge nosing
  box(-3.0, STAGE_H - 0.06, -16.93, 23.94, 0.08, 0.14, darkWoodMat);
  box(13.2, STAGE_H - 0.06, -16.93, 3.54, 0.08, 0.14, darkWoodMat);

  // Wide Golden-Brown Proscenium Pilasters & Header Valance framing the stage opening
  for (const side of [-1, 1]) {
    box(side * 13.65, 0, -17.3, 2.6, AUD_H, 1.1, prosceniumMat, { solid: true });
    // Architectural fluted relief strips on proscenium front
    box(side * 12.6, 0, -16.72, 0.24, AUD_H, 0.08, prosceniumTrimMat);
    box(side * 14.55, 0, -16.72, 0.24, AUD_H, 0.08, prosceniumTrimMat);
  }
  // Overhead golden-brown proscenium arch beam (y = 8.8..11.4, x in [-12.35, 12.35])
  box(0, 8.8, -17.3, 24.7, AUD_H - 8.8, 1.1, prosceniumMat);
  box(0, 8.76, -16.72, 24.7, 0.18, 0.12, prosceniumTrimMat);

  // Walkable Accessible Ramp / Gentle Stepped Stairs on Right Side of Stage
  // x = 10.2 (width 2.4 => x in [9.0, 11.4]), z from -11.6 north (-Z) to -17.0 (run = 5.4 m)
  // rise = 1.26 m => 6 steps with riser = 0.21 m (<= 0.22 m) and tread = 0.90 m!
  stairs({
    x: 10.2,
    y0: 0,
    z: -11.6,
    width: 2.4,
    rise: STAGE_H,
    run: 5.4,
    dirX: 0,
    dirZ: -1,
    color: '#c7b999',
    treadColor: '#d9c5a0',
    stringerColor: '#b2834b',
    rails: true,
  });

  // Floor-to-Ceiling Deep Crimson Pleated Stage Curtains (#7a1826 / #5e101c)
  // Full backdrop curtain behind stage (z = -26.85)
  box(0, STAGE_H, -26.85, 26.2, 8.2, 0.22, crimsonMat);
  // Proscenium side curtain wings (tucked outside stage ramp landing at x = ±12.25)
  for (const side of [-1, 1]) {
    box(side * 12.25, STAGE_H, -18.3, 1.15, 7.6, 0.3, crimsonMat, { solid: true });
    box(side * 12.35, STAGE_H, -22.6, 1.25, 7.8, 0.28, crimsonMat, { solid: true });
  }
  // Overhead pleated crimson stage valance just behind proscenium arch
  box(0, 7.65, -18.05, 24.5, 1.25, 0.26, crimsonMat);

  // Giant Pentagonal Gold-Trimmed Deep-Blue BORDER Emblem Banner (Center Backdrop)
  const bannerTex = makePentagonalBorderBannerTexture();
  const bannerMat = bannerTex
    ? new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, alphaTest: 0.08, toneMapped: false })
    : mat('#163669', { basic: true });
  const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 6.0), bannerMat);
  bannerMesh.position.set(0, 5.75, -26.42); // 0.32 m proud of crimson backdrop at -26.85
  root.add(bannerMesh);
  // Gilded crossbar & twin rigging cables supporting banner
  addCyl(0, 8.78, -26.46, 0.06, 0.06, 5.3, brassMat, { rotZ: Math.PI / 2 });
  for (const bx of [-2.4, 2.4]) {
    addSphere(bx - Math.sign(bx) * 0.28, 8.78, -26.46, 0.1, brassMat);
    addCyl(bx, 9.95, -26.46, 0.02, 0.02, 2.35, darkMetalMat);
  }

  // Light-Brown Rectangular Wooden Lectern / Speech Podium (Center Stage, directly below banner)
  const lectX = 0;
  const lectZ = -19.8;
  box(lectX, STAGE_H, lectZ, 1.32, 1.12, 0.72, lightWoodMat, { solid: true });
  box(lectX, STAGE_H + 1.12, lectZ, 1.44, 0.1, 0.84, '#b5844e', { solid: true });
  // Front recessed decorative molding & golden BORDER plaque on lectern
  box(lectX, STAGE_H + 0.16, lectZ + 0.37, 1.06, 0.82, 0.03, '#b5844e');
  box(lectX, STAGE_H + 0.68, lectZ + 0.39, 0.42, 0.26, 0.03, brassMat);
  // Ceremonial manuscript sheet & twin stage gooseneck microphones on lectern
  box(lectX, STAGE_H + 1.23, lectZ - 0.04, 0.42, 0.02, 0.3, '#f5f2e8');
  for (const mx of [-0.36, 0.36]) {
    addCyl(lectX + mx, STAGE_H + 1.36, lectZ + 0.2, 0.015, 0.015, 0.32, darkMetalMat, { rotX: -0.25 });
    addSphere(lectX + mx, STAGE_H + 1.51, lectZ + 0.15, 0.032, silverMetalMat);
  }
  objects.push({
    x: lectX,
    y: STAGE_H + 1.2,
    z: lectZ - 0.75,
    name: '入隊典禮演講台（城戶司令＆忍田本部長致詞）',
    type: 'terminal',
    kind: 'briefing',
    text: '【BORDER 入隊典禮主講台】\n城戶正宗司令訓示：\n「諸位自今日起正式成為防衛機關 BORDER 的一員。守護三門市的和平與市民性命，不允許任何猶豫與退縮——以絕對的實力面對來自近界的威脅。」\n\n忍田真史本部長致詞：\n「請牢記身邊的戰友與身上的觸發器。由 C 級訓練開始累積經驗，期待各位在各部隊發光發熱。」',
  });

  // Auditorium Audience Ceremony Seating Rows (Left & Right of Wide 5.2 m Central Aisle)
  // 5 neat rows (z = -7.0, -4.0, -1.0, 2.0, 5.0), 3.0 m row pitch -> effortless walking & clean seat exits
  // Right block stops at x = 8.5, leaving x in [8.5, 12.2] clear straight to the stage ramp at x = 10.2!
  const audRowZs = [-7.0, -4.0, -1.0, 2.0, 5.0];
  const audBenchXs = [-7.4, -4.5, 4.5, 7.4];
  audRowZs.forEach((rz, rowIdx) => {
    audBenchXs.forEach((bx, colIdx) => {
      const sideLabel = bx < 0 ? '西側' : '東側';
      seat(bx, 0, rz, Math.PI, {
        name: `入隊典禮觀眾席（第 ${rowIdx + 1} 排・${sideLabel} #${(colIdx % 2) + 1}）`,
        color: '#2e4561',
        backColor: '#1f3147',
        width: 2.2,
        depth: 0.66,
        exitOffset: { x: 0, z: 1.15 },
      });
    });
  });

  // Stage Lighting & Ceremony AV Control Console (Auditorium rear-west gallery corner)
  consoleDesk(-10.2, 0, 10.6, Math.PI, {
    name: '大講堂舞台燈光與典禮總控台',
    kind: 'guide',
    color: '#1e3045',
    accent: '#e0a958',
    text: '控制 8F 入隊典禮大講堂主舞台聚光燈、深紅電動布幕、音響系統與樓層導覽。',
  });

  // =========================================================================
  // 3. EAST WING: PR PRESS CONFERENCE HALL & BACKSTAGE (廣報部記者會見場＆後台)
  //    x in [15.32, 39.0], z in [-14, 21], H = 6.2 m
  //    Faithful to S1E37 (4005/story_img_3.jpg) & S1E38 (4012/story_img_1-2.jpg)
  // =========================================================================

  // Floor & Ceiling (cleanly abutting Foyer at x = 15.16)
  box(27.16, -0.25, 3.5, 24.0, 0.25, 35.32, pressFloorMat, { solid: true });
  box(27.16, PRESS_H, 3.5, 24.32, 0.34, 35.32, '#e8e2d5', { solid: true, roughness: 0.86 });

  // Outer Perimeter Walls of East Wing (smooth off-white upper/base walls + dark baseboards)
  box(39.16, 0, 3.5, 0.32, PRESS_H, 35.32, pressOffWhiteMat, { solid: true }); // East
  box(27.16, 0, -14.16, 24.32, PRESS_H, 0.32, pressOffWhiteMat, { solid: true }); // North (Backstage)
  box(27.16, 0, 21.16, 24.32, PRESS_H, 0.32, pressOffWhiteMat, { solid: true }); // South

  // Interior East-side cladding of Partition Wall (x = 15.38, proud of 15.32, clearing sliding door z in [14.6, 18.4])
  box(15.38, 0, 0.2, 0.06, PRESS_H, 28.4, pressOffWhiteMat); // z in [-14.0, 14.4]
  box(15.38, 0, 19.75, 0.06, PRESS_H, 2.46, pressOffWhiteMat); // z in [18.52, 20.98]
  box(15.38, 3.58, 16.5, 0.06, PRESS_H - 3.58, 4.1, pressOffWhiteMat); // Above door

  // Signature Medium-Dark Brown Horizontal Louvered Wood-Slat Acoustic Paneling (S1E38)
  // West wall of Press Hall (z in [-4.5, 13.8])
  box(15.46, 0.24, 4.65, 0.08, 4.7, 18.3, louveredWoodMat);
  // South wall of Press Hall (x in [16.0, 38.4])
  box(27.2, 0.24, 20.94, 22.4, 4.7, 0.08, louveredWoodMat);
  // East wall north section (between backstage partition z = -4.8 and double doors z = 1.4)
  box(38.94, 0.24, -1.7, 0.08, 4.7, 6.2, louveredWoodMat);

  // Dark wood baseboards & upper crown molding around Press Hall & Backstage
  box(15.46, 0, 0.2, 0.08, 0.24, 28.2, darkWoodMat);
  box(15.46, 0, 19.75, 0.08, 0.24, 2.4, darkWoodMat);
  box(27.2, 0, 20.94, 23.4, 0.24, 0.08, darkWoodMat);
  box(27.2, 0, -13.94, 23.4, 0.24, 0.08, darkWoodMat);
  box(38.94, 0, -9.5, 0.08, 0.24, 8.8, darkWoodMat);
  box(38.94, 0, -1.7, 0.08, 0.24, 6.2, darkWoodMat);

  // Ceiling warm timber beams & linear warm-white broadcast fixtures in Press Hall
  for (const bz of [-2.0, 4.0, 10.0, 16.0]) {
    box(27.16, PRESS_H - 0.26, bz, 23.4, 0.26, 0.32, darkWoodMat);
  }
  for (const lz of [0.8, 7.0, 13.2]) {
    for (const lx of [21.5, 32.5]) {
      box(lx, PRESS_H - 0.1, lz, 6.4, 0.08, 0.56, '#36261c');
      box(lx, PRESS_H - 0.13, lz, 6.0, 0.04, 0.36, '#fff4dc', { basic: true });
    }
  }
  // Backstage ceiling light strips
  for (const lx of [22.0, 32.0]) {
    box(lx, PRESS_H - 0.1, -9.5, 5.4, 0.08, 0.5, '#3b4247');
    box(lx, PRESS_H - 0.13, -9.5, 5.0, 0.04, 0.32, '#f5fbff', { basic: true });
  }

  // Partition Wall separating Press Hall (z >= -4.85) from Backstage Reception Alcove (z <= -5.15)
  // Two wide walkable passages: West (x in [16.8, 19.6], w = 2.8) & East (x in [33.8, 37.2], w = 3.4)
  box(16.06, 0, -5.0, 1.48, PRESS_H, 0.3, pressOffWhiteMat, { solid: true });
  box(26.7, 0, -5.0, 14.2, PRESS_H, 0.3, pressOffWhiteMat, { solid: true });
  box(38.1, 0, -5.0, 1.8, PRESS_H, 0.3, pressOffWhiteMat, { solid: true });
  box(18.2, 3.2, -5.0, 2.8, PRESS_H - 3.2, 0.3, pressOffWhiteMat, { solid: true });
  box(35.5, 3.2, -5.0, 3.4, PRESS_H - 3.2, 0.3, pressOffWhiteMat, { solid: true });
  // Dark wood passage trim frames
  for (const [px, pw] of [
    [18.2, 2.8],
    [35.5, 3.4],
  ]) {
    box(px, 3.16, -5.0, pw + 0.32, 0.18, 0.38, darkWoodMat);
    box(px - pw / 2 - 0.08, 0, -5.0, 0.16, 3.3, 0.38, darkWoodMat);
    box(px + pw / 2 + 0.08, 0, -5.0, 0.16, 3.3, 0.38, darkWoodMat);
  }
  // Louvered wood-slat acoustic focal backdrop behind Leadership Panel (z = -4.80, proud of -4.85)
  box(26.7, 0.24, -4.8, 13.6, 4.9, 0.08, louveredWoodMat);
  box(26.7, 0, -4.8, 13.6, 0.24, 0.08, darkWoodMat);
  sign(
    26.7,
    4.18,
    -4.72,
    7.4,
    0.96,
    0,
    'BORDER 廣報部  ·  記者會見場',
    'PUBLIC RELATIONS PRESS CONFERENCE HALL',
    '#e0b45c',
    '#1f1610',
  );

  // Signature Heavy Dark-Brown Framed Double Louvered Wood Doors with Brass Kick/Push Plates (S1E38)
  // Positioned prominently on the East Wall near the front dais (x = 38.86, z = 3.2)
  const dblZ = 3.2;
  box(38.86, 3.06, dblZ, 0.28, 0.24, 3.44, darkWoodMat); // Heavy dark-brown header casing
  box(38.86, 0, dblZ - 1.62, 0.28, 3.3, 0.22, darkWoodMat); // North jamb
  box(38.86, 0, dblZ + 1.62, 0.28, 3.3, 0.22, darkWoodMat); // South jamb
  for (const leafSide of [-1, 1]) {
    const lz = dblZ + leafSide * 0.76;
    // Louvered wood door leaf
    box(38.88, 0.02, lz, 0.1, 3.02, 1.46, louveredWoodMat);
    // Solid dark-brown center stile & bottom/top rails framing each leaf
    box(38.83, 0.02, lz - leafSide * 0.67, 0.06, 3.02, 0.12, darkWoodMat);
    box(38.83, 0.02, lz, 0.06, 0.2, 1.46, darkWoodMat);
    box(38.83, 2.86, lz, 0.06, 0.18, 1.46, darkWoodMat);
    // Square brass kick/push plate on the lower inner edge of each leaf
    box(38.79, 0.16, dblZ + leafSide * 0.34, 0.03, 0.5, 0.5, brassMat);
    // Vertical brass push handle at mid-height
    addCyl(38.75, 1.24, dblZ + leafSide * 0.2, 0.022, 0.022, 0.42, brassMat);
  }

  // Light-Brown Pleated Floor-Length Drapes along East Wall south of the double doors (S1E38)
  for (const dz of [7.6, 12.2, 16.8]) {
    // Tall soft-lit press window bay recessed behind drapes
    box(38.94, 0.85, dz, 0.08, 4.4, 3.2, '#f4ecd8', { basic: true });
    // Continuous curtain rail overhead
    box(38.78, 5.42, dz, 0.14, 0.14, 4.3, darkWoodMat);
    // Left & right pleated floor-length drapes framing each window bay
    box(38.76, 0.02, dz - 1.55, 0.18, 5.4, 1.15, drapesMat);
    box(38.76, 0.02, dz + 1.55, 0.18, 5.4, 1.15, drapesMat);
  }

  // Low Walnut Press Dais (single 0.16 m step — effortlessly walkable without jumping!)
  const DAIS_H = 0.16;
  box(26.8, 0, -0.8, 15.8, DAIS_H, 6.2, '#5a3b25', { solid: true, roughness: 0.62 });
  box(26.8, DAIS_H - 0.04, 2.34, 15.84, 0.05, 0.08, brassMat); // Subtle brass edge trim

  // Dark-Brown Wooden Press Podium with 4 Black/Silver Reporter Microphone Stands (S1E38)
  const podX = 21.6;
  const podZ = 0.95;
  box(podX, DAIS_H, podZ, 1.22, 1.14, 0.68, darkWoodMat, { solid: true });
  box(podX, DAIS_H + 1.14, podZ, 1.34, 0.09, 0.78, '#5a3a25', { solid: true });
  box(podX, DAIS_H + 0.72, podZ + 0.36, 0.48, 0.24, 0.03, brassMat); // Front BORDER press emblem plate
  box(podX, DAIS_H + 1.24, podZ - 0.05, 0.38, 0.02, 0.26, '#f6f2e9'); // Press statement sheet

  // 4 Black/Silver Reporter Microphone Stands across front of press podium
  const micOffsets = [
    { dx: -0.44, dz: 0.48, floorStand: true, tiltZ: 0.12 },
    { dx: -0.15, dz: 0.22, floorStand: false, tiltZ: 0.04 },
    { dx: 0.15, dz: 0.22, floorStand: false, tiltZ: -0.04 },
    { dx: 0.44, dz: 0.48, floorStand: true, tiltZ: -0.12 },
  ];
  for (const mc of micOffsets) {
    const mx = podX + mc.dx;
    const mz = podZ + mc.dz;
    if (mc.floorStand) {
      // Heavy circular base & tall black floor boom stand in front of podium
      addCyl(mx, DAIS_H + 0.03, mz, 0.14, 0.16, 0.06, darkMetalMat);
      addCyl(mx, DAIS_H + 0.72, mz, 0.018, 0.022, 1.38, darkMetalMat);
      // Angled boom neck + gleaming silver reporter microphone capsule
      addCyl(mx, DAIS_H + 1.44, mz - 0.12, 0.014, 0.014, 0.34, darkMetalMat, { rotX: 0.95, rotZ: mc.tiltZ });
      addSphere(mx, DAIS_H + 1.52, mz - 0.24, 0.036, silverMetalMat);
    } else {
      // Podium-mounted black gooseneck stem + silver capsule
      addCyl(mx, DAIS_H + 1.26, mz, 0.04, 0.045, 0.04, darkMetalMat);
      addCyl(mx, DAIS_H + 1.41, mz - 0.04, 0.013, 0.013, 0.3, darkMetalMat, { rotX: -0.28, rotZ: mc.tiltZ });
      addSphere(mx, DAIS_H + 1.54, mz - 0.09, 0.033, silverMetalMat);
    }
  }
  objects.push({
    x: podX,
    y: DAIS_H + 1.2,
    z: podZ + 0.95,
    name: '廣報部記者會見主講台（四麥克風發布席）',
    type: 'terminal',
    kind: 'briefing',
    text: '【BORDER 廣報部緊急記者會見】\n根付榮藏 廣報對策室長開場：\n「感謝各位媒體代表蒞臨 BORDER 本部記者會見場。針對日前阿夫特克拉托爾大規模侵攻之市街防衛與市民避難狀況，以下由城戶司令與忍田本部長向社會大眾說明。」\n\n城戶正宗 司令答詢：\n「本次作戰已成功擊退敵軍主力並確保門誘導核心安全。關於三雲修隊員之表現與後續奪還遠征計畫，廣報部將依規定期發布正式公報。」',
  });

  // Light-Brown Wood-Top Long Leadership Panel Table with Dark Metal Legs (城戶 / 忍田 / 根付)
  const tblX = 28.8;
  const tblZ = -0.25;
  box(tblX, DAIS_H + 0.74, tblZ, 8.2, 0.08, 1.12, lightWoodMat, { solid: true });
  box(tblX, DAIS_H + 0.16, tblZ + 0.42, 7.8, 0.58, 0.06, '#a97d4d', { solid: true }); // Front modesty panel
  for (const lx of [-3.85, -1.25, 1.25, 3.85]) {
    for (const lz of [-0.46, 0.46]) {
      box(tblX + lx, DAIS_H, tblZ + lz, 0.07, 0.74, 0.07, darkMetalMat);
    }
  }

  // Leadership Q&A Seats (facing South +Z toward Press Audience: yaw = 0!) + Nameplates + Water & Mics
  const leaders = [
    { x: 26.0, name: '忍田 真史', role: 'BORDER 本部長' },
    { x: 28.8, name: '城戶 正宗', role: 'BORDER 司令' },
    { x: 31.6, name: '根付 榮藏', role: '廣報對策室長' },
  ];
  for (const ld of leaders) {
    // Slanted dark nameplate stand + crisp CanvasTexture nameplate facing South (+Z)
    box(ld.x, DAIS_H + 0.82, tblZ + 0.34, 0.96, 0.36, 0.08, '#1b2633');
    const npTex = makePressNameplateTexture(ld.name, ld.role);
    const npMat = npTex
      ? new THREE.MeshBasicMaterial({ map: npTex, toneMapped: false })
      : mat('#152538', { basic: true });
    const npMesh = new THREE.Mesh(nameplatePlaneGeo, npMat);
    npMesh.position.set(ld.x, DAIS_H + 1.0, tblZ + 0.395); // +0.015 m proud of stand face
    root.add(npMesh);

    // Tabletop conference microphone & glass of water
    addCyl(ld.x - 0.56, DAIS_H + 0.96, tblZ + 0.06, 0.012, 0.012, 0.28, darkMetalMat, { rotX: -0.3 });
    addSphere(ld.x - 0.56, DAIS_H + 1.09, tblZ + 0.01, 0.025, silverMetalMat);
    addCyl(ld.x + 0.62, DAIS_H + 0.89, tblZ - 0.14, 0.04, 0.036, 0.13, glassSlidingMat);

    // Leadership Q&A Seat behind panel table (yaw = 0 -> faces South +Z; exit behind chair at z - 1.15)
    seat(ld.x, DAIS_H, tblZ - 1.3, 0, {
      name: `記者會見上層部席（${ld.name}・${ld.role}）`,
      color: '#342c27',
      backColor: '#231d19',
      width: 0.78,
      depth: 0.66,
      exitOffset: { x: 0, z: -1.15 },
    });
  }

  // Front Media Seating Rows (facing North -Z toward Dais: yaw = Math.PI!)
  // 3 rows (z = 6.0, 8.6, 11.2), wide center aisle x in [25.6, 28.4], clear south walkway z in [14.8, 20.8]
  const pressRowZs = [6.0, 8.6, 11.2];
  const pressColXs = [20.4, 23.8, 30.2, 33.6];
  pressRowZs.forEach((rz, rowIdx) => {
    pressColXs.forEach((cx, colIdx) => {
      seat(cx, 0, rz, Math.PI, {
        name: `媒體記者座席（第 ${rowIdx + 1} 排 #${colIdx + 1}）`,
        color: '#4f3b2c',
        backColor: '#3a2a1e',
        width: 2.15,
        depth: 0.64,
        exitOffset: { x: 0, z: 1.05 },
      });
    });
  });

  // 4 Detailed Press Video Cameras on Tripods with Animated Flashing Tally LEDs
  const tallyMaterials = [
    new THREE.MeshBasicMaterial({ color: '#ff2b3a', toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: '#ff2b3a', toneMapped: false }),
  ];
  const cameraPositions = [
    { x: 19.6, z: 13.8, yaw: -0.22 },
    { x: 24.2, z: 13.8, yaw: -0.08 },
    { x: 29.8, z: 13.8, yaw: 0.08 },
    { x: 34.4, z: 13.8, yaw: 0.22 },
  ];
  cameraPositions.forEach((cam, idx) => {
    const g = new THREE.Group();
    g.position.set(cam.x, 0, cam.z);
    g.rotation.y = cam.yaw;
    root.add(g);

    // Three angled black metal tripod legs
    addCyl(-0.2, 0.64, 0.16, 0.02, 0.018, 1.34, darkMetalMat, { parent: g, rotZ: -0.26, rotX: -0.2 });
    addCyl(0.2, 0.64, 0.16, 0.02, 0.018, 1.34, darkMetalMat, { parent: g, rotZ: 0.26, rotX: -0.2 });
    addCyl(0, 0.64, -0.24, 0.02, 0.018, 1.34, darkMetalMat, { parent: g, rotX: 0.32 });
    // Pan-tilt tripod head & broadcast ENG camera body
    box(0, 1.24, 0, 0.18, 0.12, 0.22, '#2d343b', { parent: g });
    box(0, 1.36, 0.02, 0.24, 0.24, 0.56, '#191d22', { parent: g });
    // Telephoto broadcast lens barrel + matte-box lens hood aimed North (-Z)
    addCyl(0, 1.48, -0.36, 0.075, 0.065, 0.26, '#282f36', { parent: g, rotX: Math.PI / 2 });
    box(0, 1.39, -0.5, 0.2, 0.18, 0.09, '#121518', { parent: g });
    // Side operator preview LCD monitor
    box(-0.18, 1.4, 0.08, 0.04, 0.14, 0.2, '#62d7f0', { parent: g, basic: true });
    // Flashing red broadcast tally LED on top front of camera
    addSphere(0, 1.63, -0.24, 0.036, tallyMaterials[idx % 2], { parent: g });

    // Solid collider around tripod footprint
    ctx.collision.add({ x: cam.x, y: 0, z: cam.z, w: 0.72, h: 1.65, d: 0.72 });
  });

  // Animate press camera tally LEDs cleanly (2 alternating broadcast pulse phases)
  updaters.push((_dt, elapsed) => {
    const p0 = 0.28 + 0.72 * Math.max(0, Math.sin(elapsed * 4.2));
    const p1 = 0.28 + 0.72 * Math.max(0, Math.sin(elapsed * 4.2 + Math.PI * 0.85));
    tallyMaterials[0].color.setRGB(p0, 0.12 * p0, 0.16 * p0);
    tallyMaterials[1].color.setRGB(p1, 0.12 * p1, 0.16 * p1);
  });

  // -------------------------------------------------------------------------
  // BACKSTAGE RECEPTION ALCOVE (廣報部後台接待區: x in [15.32, 39], z in [-14, -5])
  // Inspired by S1E37 (4005/story_img_3.jpg)
  // -------------------------------------------------------------------------

  // Tall Gray-Metal Sliding Glass-Door Bookcases stocked with reddish-brown & gray-green binders
  const binderPlaneGeo = new THREE.PlaneGeometry(2.6, 2.42);
  for (const bx of [20.2, 23.6, 27.0]) {
    // Gray-metal tall bookcase cabinet body (solid)
    box(bx, 0, -13.38, 2.84, 2.68, 0.72, cabinetGrayMat, { solid: true });
    // Recessed binder shelf display plane (offset +0.02 m proud of cabinet front at -13.02)
    const shelvesMesh = new THREE.Mesh(binderPlaneGeo, binderMat);
    shelvesMesh.position.set(bx, 1.35, -13.0);
    root.add(shelvesMesh);
    // Twin offset sliding glass doors with slim dark-gray pull handles (separated by 0.03 m, zero Z-fighting)
    box(bx - 0.65, 0.12, -12.96, 1.32, 2.44, 0.025, glassSlidingMat);
    box(bx + 0.65, 0.12, -12.92, 1.32, 2.44, 0.025, glassSlidingMat);
    box(bx - 0.08, 1.15, -12.94, 0.05, 0.34, 0.04, '#4c565c');
    box(bx + 0.08, 1.15, -12.9, 0.05, 0.34, 0.04, '#4c565c');
  }

  // Backstage Refreshments Counter (West wall of Backstage Alcove, kind: 'drink')
  box(16.25, 0, -9.5, 1.12, 0.94, 4.6, darkWoodMat, { solid: true });
  box(16.28, 0.94, -9.5, 1.24, 0.08, 4.74, '#efe9dc', { solid: true, roughness: 0.4 });
  // Coffee server carafe, chilled tea dispenser & cup stack
  addCyl(16.32, 1.18, -10.5, 0.14, 0.16, 0.32, silverMetalMat);
  addCyl(16.32, 1.16, -9.5, 0.13, 0.13, 0.28, '#382a22');
  box(16.35, 1.02, -8.5, 0.42, 0.03, 0.56, '#c5b8a4');
  for (const cz of [-8.66, -8.36]) {
    addCyl(16.35, 1.1, cz, 0.045, 0.038, 0.12, '#f5f2ea');
  }
  objects.push({
    x: 17.25,
    y: 1.1,
    z: -9.5,
    name: '廣報部後台茶水補給吧（記者與長官休憩飲品）',
    type: 'terminal',
    kind: 'drink',
    text: '提供礦泉水、熱綠茶與現沖罐裝咖啡供記者會見貴賓及廣報人員自由取用。',
  });

  // Backstage PR Dossier Terminal (kind: 'briefing')
  consoleDesk(31.6, 0, -11.6, 0, {
    name: '廣報部新聞公報與機密卷宗終端',
    kind: 'briefing',
    color: '#2c3a45',
    accent: '#e0a958',
    text: '【BORDER 廣報對策室・新聞卷宗系統】\n・檔案 #PR-042：大規模侵攻後記者會見標準答詢稿（城戶司令核定）\n・檔案 #PR-048：近界民襲擊公眾避難宣導簡報與媒體管控準則\n・檔案 #PR-055：入隊典禮媒體採訪通行證與攝影機位配置圖',
  });

  // Backstage VIP Waiting Seats & Low Wood Coffee Table
  box(24.0, 0, -10.35, 2.0, 0.44, 0.84, lightWoodMat, { solid: true });
  box(24.0, 0.45, -10.35, 0.46, 0.03, 0.32, '#e8e2d5'); // Press kit folder on coffee table
  for (const sx of [22.6, 25.4]) {
    seat(sx, 0, -7.6, Math.PI, {
      name: '廣報部後台貴賓接待椅',
      color: '#5a4332',
      backColor: '#423023',
      width: 1.65,
      depth: 0.72,
      exitOffset: { x: 0, z: 1.05 },
    });
  }

  // =========================================================================
  // 4. LOCAL ACCENT LIGHTING (3 PointLights <= 4 budget)
  // =========================================================================
  const stageWarmLight = new THREE.PointLight('#ffe8c4', 1.4, 34, 1.5);
  stageWarmLight.position.set(0, 7.2, -20.5);
  const audCenterLight = new THREE.PointLight('#fff4de', 0.9, 36, 1.5);
  audCenterLight.position.set(0, 8.2, 1.5);
  const pressHallLight = new THREE.PointLight('#ffe5c2', 1.3, 30, 1.5);
  pressHallLight.position.set(27.0, 5.1, 3.0);
  scene.add(stageWarmLight, audCenterLight, pressHallLight);

  // =========================================================================
  // 5. MAP ZONES & FINALIZE
  // =========================================================================
  addZone(-15, 15, 14, 24, '典禮玄關大廳', '#5a6b75');
  addZone(-15, 15, -17, 14, '入隊典禮大講堂', '#a67b44');
  addZone(-15, 15, -28, -17, '典禮主舞台', '#7a2532');
  addZone(15, 39, -5, 21, '廣報部記者會見場', '#6e4c35');
  addZone(15, 39, -14, -5, '廣報部後台接待區', '#596b64');

  const mapBounds = { xMin: -17, xMax: 41, zMin: -30, zMax: 30 };

  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: {
      elevatorSpawn: elev.spawn,
      elevatorOutside: elev.outside,
    },
  });
}
