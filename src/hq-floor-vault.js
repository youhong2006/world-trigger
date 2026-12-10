import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture } from './hq-floor-kit.js';

const HALL = {
  xMin: -18,
  xMax: 18,
  zMin: -6,
  zMax: 28,
  height: 10.5,
};

const VAULT = {
  cx: 0,
  cz: -38,
  apothem: 23.1,
  circumR: 25.0,
  height: 20.0,
  deckY: 1.44,
};

// Procedural dark navy-gray industrial metal wall panel texture (#172433) with rivets & seams.
function makeNavyArmorWallTexture(repeatX = 6, repeatY = 2) {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#172433';
      g.fillRect(0, 0, w, h);

      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const shift = ((ix * 7 + iy * 11) % 3) - 1;
          g.fillStyle = `rgb(${23 + shift * 2},${36 + shift * 2},${51 + shift * 3})`;
          g.fillRect(ix * cw + 3, iy * ch + 3, cw - 6, ch - 6);

          // Industrial panel corner rivets
          g.fillStyle = '#293e54';
          const pad = 10;
          g.fillRect(ix * cw + pad, iy * ch + pad, 4, 4);
          g.fillRect((ix + 1) * cw - pad - 4, iy * ch + pad, 4, 4);
          g.fillRect(ix * cw + pad, (iy + 1) * ch - pad - 4, 4, 4);
          g.fillRect((ix + 1) * cw - pad - 4, (iy + 1) * ch - pad - 4, 4, 4);
        }
      }

      // Deep dark panel seams
      g.strokeStyle = '#0d1620';
      g.lineWidth = 4;
      for (let i = 0; i <= cols; i++) {
        g.beginPath();
        g.moveTo(i * cw, 0);
        g.lineTo(i * cw, h);
        g.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        g.beginPath();
        g.moveTo(0, j * ch);
        g.lineTo(w, j * ch);
        g.stroke();
      }

      // Subtle cool steel bevel catchlight
      g.strokeStyle = 'rgba(72, 114, 152, 0.22)';
      g.lineWidth = 1.5;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          g.strokeRect(i * cw + 5, j * ch + 5, cw - 10, ch - 10);
        }
      }
    },
    { repeatX, repeatY },
  );
}

// Dark industrial steel deck floor texture with fine plate grid & subtle yellow-green energy accents.
function makeVaultFloorTexture(repeatX = 6, repeatY = 8) {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#111c28';
      g.fillRect(0, 0, w, h);

      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          g.fillStyle = (ix + iy) % 2 === 0 ? '#13202e' : '#0f1a26';
          g.fillRect(ix * cw + 2, iy * ch + 2, cw - 4, ch - 4);
        }
      }

      g.strokeStyle = '#091018';
      g.lineWidth = 3;
      for (let i = 0; i <= cols; i++) {
        g.beginPath();
        g.moveTo(i * cw, 0);
        g.lineTo(i * cw, h);
        g.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        g.beginPath();
        g.moveTo(0, j * ch);
        g.lineTo(w, j * ch);
        g.stroke();
      }

      // Subtle anti-slip metallic tread dots
      g.fillStyle = 'rgba(65, 98, 128, 0.16)';
      for (let y = 16; y < h; y += 32) {
        for (let x = 16; x < w; x += 32) {
          g.fillRect(x, y, 5, 2);
        }
      }
    },
    { repeatX, repeatY },
  );
}

// Lower large blue-white tactical Mikado City & Gate-Guidance map screen (S2E1 exact reference).
function makeGateMapScreenTexture() {
  return makeCanvasTexture(1024, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#c8f2ff');
    bg.addColorStop(0.5, '#99e0fc');
    bg.addColorStop(1, '#6cc7f0');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Tactical grid lines
    g.strokeStyle = 'rgba(18, 92, 134, 0.25)';
    g.lineWidth = 1.2;
    for (let x = 32; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Mikado City road blocks & Forbidden Zone contour
    g.fillStyle = 'rgba(14, 78, 118, 0.16)';
    for (let i = 0; i < 42; i++) {
      const bx = 48 + ((i * 89) % (w - 140));
      const by = 68 + ((i * 53) % (h - 150));
      const bw = 28 + ((i * 19) % 46);
      const bh = 18 + ((i * 23) % 34);
      g.fillRect(bx, by, bw, bh);
    }

    // Winding Mikado River
    g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(0, h * 0.72);
    g.bezierCurveTo(w * 0.28, h * 0.62, w * 0.65, h * 0.85, w, h * 0.66);
    g.stroke();

    // Gate-Guidance Focal Beacon & Forbidden Zone concentric field centered on BORDER HQ
    const cx = w * 0.5;
    const cy = h * 0.48;
    for (const r of [56, 112, 174, 232]) {
      g.strokeStyle = r === 112 ? 'rgba(10, 68, 108, 0.65)' : 'rgba(16, 98, 144, 0.38)';
      g.lineWidth = r === 112 ? 3 : 1.6;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }

    // Dashed Forbidden Zone perimeter polygon
    g.strokeStyle = '#0b4d78';
    g.lineWidth = 2.6;
    g.setLineDash([10, 6]);
    g.beginPath();
    g.moveTo(cx - 148, cy - 86);
    g.lineTo(cx + 132, cy - 92);
    g.lineTo(cx + 168, cy + 52);
    g.lineTo(cx - 122, cy + 78);
    g.closePath();
    g.stroke();
    g.setLineDash([]);

    // Yellow-green Mother Trigger guidance vectors radiating from HQ node
    g.strokeStyle = 'rgba(128, 198, 22, 0.78)';
    g.lineWidth = 2.4;
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = (deg * Math.PI) / 180;
      g.beginPath();
      g.moveTo(cx + Math.cos(rad) * 24, cy + Math.sin(rad) * 24);
      g.lineTo(cx + Math.cos(rad) * 165, cy + Math.sin(rad) * 165);
      g.stroke();
    }

    // Center Mother Trigger diamond beacon
    g.fillStyle = '#0e5888';
    g.beginPath();
    g.moveTo(cx, cy - 22);
    g.lineTo(cx + 22, cy);
    g.lineTo(cx, cy + 22);
    g.lineTo(cx - 22, cy);
    g.closePath();
    g.fill();
    g.fillStyle = '#d4ff5c';
    g.beginPath();
    g.arc(cx, cy, 8, 0, Math.PI * 2);
    g.fill();

    // Header & status strip
    g.fillStyle = 'rgba(8, 52, 82, 0.85)';
    g.fillRect(18, 14, w - 36, 34);
    g.fillRect(18, h - 44, w - 36, 28);
    g.fillStyle = '#e5faff';
    g.font = '700 18px monospace';
    g.textAlign = 'left';
    g.fillText('B3 // GATE-GUIDANCE SYSTEM  ·  MIKADO CITY FORBIDDEN ZONE LOCK', 32, 37);
    g.fillStyle = '#c8f542';
    g.textAlign = 'right';
    g.fillText('MOTHER TRIGGER OUTPUT: 99.8% NOMINAL', w - 32, 37);

    g.fillStyle = '#b9f0ff';
    g.font = '600 15px monospace';
    g.textAlign = 'center';
    g.fillText('CONDUIT BUS A-H: SYNCHRONIZED  |  GATE BEACON FOCUS: ACTIVE  |  CLEARANCE: TOP SECRET', w / 2, h - 25);
  });
}

// Upper center monitor: circular Gate-Guidance Radar sector sweep (S2E1 exact reference).
function makeRadarMonitorTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#0a2538';
    g.fillRect(0, 0, w, h);

    // Glowing blue CRT backdrop
    const grad = g.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, 160);
    grad.addColorStop(0, '#2a85b8');
    grad.addColorStop(0.6, '#134e73');
    grad.addColorStop(1, '#092233');
    g.fillStyle = grad;
    g.fillRect(8, 8, w - 16, h - 16);

    const cx = w / 2;
    const cy = h / 2 + 4;
    // Radar sweep sector wedge
    g.fillStyle = 'rgba(134, 240, 255, 0.34)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 98, -Math.PI * 0.62, -Math.PI * 0.16);
    g.closePath();
    g.fill();

    // Concentric radar rings
    for (const r of [26, 52, 78, 102]) {
      g.strokeStyle = r === 102 ? '#8cecff' : 'rgba(130, 232, 255, 0.55)';
      g.lineWidth = r === 102 ? 2.5 : 1.4;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    // Crosshair & bearing spokes
    g.strokeStyle = 'rgba(130, 232, 255, 0.42)';
    g.lineWidth = 1.2;
    for (let deg = 0; deg < 360; deg += 30) {
      const a = (deg * Math.PI) / 180;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
      g.stroke();
    }
    // Sweep arm & detected gate focus blips
    g.strokeStyle = '#d4ff66';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(-Math.PI * 0.16) * 102, cy + Math.sin(-Math.PI * 0.16) * 102);
    g.stroke();

    for (const [bx, by] of [
      [cx + 38, cy - 42],
      [cx - 56, cy - 18],
      [cx + 18, cy + 54],
    ]) {
      g.fillStyle = '#c8f542';
      g.beginPath();
      g.arc(bx, by, 5, 0, Math.PI * 2);
      g.fill();
    }

    // Side telemetry columns
    g.fillStyle = '#9ceeff';
    g.font = '700 14px monospace';
    g.textAlign = 'left';
    g.fillText('GATE RADAR', 18, 30);
    g.fillText('SEC: 01-08', 18, 52);
    g.fillText('LOCK: ON', 18, 74);
    g.fillStyle = '#c8f542';
    g.fillText('TRION: MAX', 18, 232);

    g.textAlign = 'right';
    g.fillStyle = '#9ceeff';
    g.fillText('RANGE 4.2km', w - 18, 30);
    g.fillText('SYNC 99.8%', w - 18, 52);
  });
}

// Upper flanking small glowing blue telemetry monitors (waveforms / conduit power bars).
function makeSubMonitorTexture(mode = 'bars') {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#0b293f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6ad9f7';
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);

    g.fillStyle = '#aef0ff';
    g.font = '700 18px monospace';
    g.textAlign = 'left';
    g.fillText(
      mode === 'bars' ? 'TRION CONDUIT FLUX // BUS A-D' : 'CORE CONTAINMENT // HARMONICS',
      24,
      38,
    );

    if (mode === 'bars') {
      const vals = [0.76, 0.84, 0.92, 0.88, 0.95, 0.79, 0.91, 0.85, 0.93, 0.82];
      for (let i = 0; i < vals.length; i++) {
        const bx = 28 + i * 46;
        const bh = vals[i] * 155;
        g.fillStyle = i % 3 === 0 ? '#c8f542' : '#58dcff';
        g.fillRect(bx, h - 28 - bh, 30, bh);
      }
    } else {
      // Twin glowing sinusoidal Trion harmonic waveforms
      for (const [col, amp, freq, phase] of [
        ['#5ce0ff', 44, 0.032, 0],
        ['#c8f542', 32, 0.055, 1.4],
      ]) {
        g.strokeStyle = col;
        g.lineWidth = 4;
        g.beginPath();
        for (let x = 24; x < w - 24; x += 6) {
          const y = h * 0.56 + Math.sin(x * freq + phase) * amp;
          if (x === 24) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(130, 226, 255, 0.35)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(20, h * 0.56);
      g.lineTo(w - 20, h * 0.56);
      g.stroke();
    }
  });
}

// Cross-mesh protective fan duct grille texture (S2E1 story_img_2.jpg).
function makeCrossMeshGrilleTexture() {
  return makeCanvasTexture(256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.clearRect(0, 0, w, h);

    g.save();
    g.beginPath();
    g.arc(cx, cy, 120, 0, Math.PI * 2);
    g.clip();

    // Diagonal cross-mesh lattice
    g.strokeStyle = 'rgba(78, 104, 128, 0.85)';
    g.lineWidth = 4;
    for (let d = -w; d <= w * 2; d += 22) {
      g.beginPath();
      g.moveTo(d, 0);
      g.lineTo(d + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(d, h);
      g.lineTo(d + h, 0);
      g.stroke();
    }

    // Concentric heavy ring guards
    g.strokeStyle = '#33485c';
    g.lineWidth = 6;
    for (const r of [42, 82, 116]) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  });
}

// Yellow-green Trion circuit glow texture for the signature stacked-glass pillars.
function makeTrionPillarGlassTexture() {
  return makeCanvasTexture(256, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#7eb826');
    grad.addColorStop(0.25, '#c8f542');
    grad.addColorStop(0.5, '#e8ff85');
    grad.addColorStop(0.75, '#c8f542');
    grad.addColorStop(1, '#7eb826');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Subtle geometric Trion circuit traces inside the glass
    g.strokeStyle = 'rgba(255, 255, 220, 0.65)';
    g.lineWidth = 3;
    for (let y = 24; y < h; y += 48) {
      g.beginPath();
      g.moveTo(16, y);
      g.lineTo(w * 0.35, y);
      g.lineTo(w * 0.45, y + 14);
      g.lineTo(w - 16, y + 14);
      g.stroke();
    }
    // Horizontal louver shadow bands
    g.fillStyle = 'rgba(18, 36, 26, 0.55)';
    for (let y = 0; y < h; y += 28) {
      g.fillRect(0, y, w, 5);
    }
  });
}

// Build a signature S2E1 stacked-glass yellow-green Trion pillar.
function buildTrionGlassPillar(ctx, x, z, height, pillarTex, pulsingPillars, phase) {
  // Heavy dark navy-steel armored plinth base (solid collider)
  ctx.box(x, 0, z, 1.85, 0.85, 1.85, '#172534', { solid: true, roughness: 0.52, metalness: 0.48 });
  ctx.box(x, 0.85, z, 1.98, 0.14, 1.98, '#283d52', { roughness: 0.42, metalness: 0.55 });
  // Upper ceiling anchor cap
  ctx.box(x, height - 1.0, z, 1.92, 1.0, 1.92, '#172534', { roughness: 0.52, metalness: 0.48 });
  ctx.box(x, height - 1.14, z, 2.02, 0.14, 2.02, '#283d52', { roughness: 0.42, metalness: 0.55 });

  // Solid collision column matching the glass shaft
  ctx.collision.add({ x, y: 0.85, z, w: 1.72, h: height - 1.85, d: 1.72 });

  // 4 dark vertical structural corner clamping rails
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.78, 0.78]) {
      ctx.box(x + sx, 0.95, z + sz, 0.18, height - 2.05, 0.18, '#14212f', { roughness: 0.42, metalness: 0.62 });
    }
  }

  // Luminous inner yellow-green Trion core column
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#d4ff58',
    toneMapped: false,
  });
  if (pillarTex) coreMat.map = pillarTex;
  const innerCore = new THREE.Mesh(ctx.cube, coreMat);
  innerCore.position.set(x, 0.99 + (height - 2.13) / 2, z);
  innerCore.scale.set(1.18, height - 2.13, 1.18);
  ctx.root.add(innerCore);

  // 16 stacked horizontal glass-louver layers wrapping the core (iconic S2E1 silhouette)
  const layers = 16;
  const startY = 1.12;
  const spanY = height - 2.4;
  const stepY = spanY / layers;
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#c8f542',
    emissive: new THREE.Color('#a6e62e'),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.78,
  });
  const finMat = ctx.mat('#1d2e40', { roughness: 0.45, metalness: 0.6 });

  for (let i = 0; i < layers; i++) {
    const ly = startY + i * stepY;
    const slab = new THREE.Mesh(ctx.cube, glassMat);
    slab.position.set(x, ly + stepY * 0.42, z);
    slab.scale.set(1.56, stepY * 0.56, 1.56);
    ctx.root.add(slab);

    const spacer = new THREE.Mesh(ctx.cube, finMat);
    spacer.position.set(x, ly + stepY * 0.86, z);
    spacer.scale.set(1.64, 0.055, 1.64);
    ctx.root.add(spacer);
  }

  pulsingPillars.push({ coreMat, glassMat, phase });
}

// Build a high-mounted large circular cross-mesh industrial ventilation fan duct (S2E1).
function buildWallFanDuct(ctx, x, y, z, radius, facingSignX, grilleTex, spinningFans) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  ctx.root.add(g);

  // Heavy cylindrical duct collar jutting from the wall
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.06, 0.72, 24),
    ctx.mat('#233548', { roughness: 0.48, metalness: 0.58 }),
  );
  collar.rotation.z = Math.PI / 2;
  g.add(collar);

  // Dark recessed fan cavity
  const cavity = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, 0.12, 24),
    ctx.mat('#09111a', { roughness: 0.9, metalness: 0.2 }),
  );
  cavity.rotation.z = Math.PI / 2;
  cavity.position.x = facingSignX * 0.16;
  g.add(cavity);

  // Spinning 6-blade industrial rotor
  const rotor = new THREE.Group();
  rotor.position.x = facingSignX * 0.24;
  g.add(rotor);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.18, 12),
    ctx.mat('#3d5266', { metalness: 0.65, roughness: 0.35 }),
  );
  hub.rotation.z = Math.PI / 2;
  rotor.add(hub);
  const bladeMat = ctx.mat('#304457', { roughness: 0.42, metalness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    const blade = new THREE.Mesh(ctx.cube, bladeMat);
    blade.scale.set(0.05, radius * 0.76, radius * 0.22);
    blade.position.set(0, Math.cos(ang) * radius * 0.42, Math.sin(ang) * radius * 0.42);
    blade.rotation.x = ang;
    rotor.add(blade);
  }
  spinningFans.push({ rotor, speed: facingSignX * 2.1 });

  // Outer protective cross-mesh grille disc + 3D heavy cross bars
  const grilleMat = grilleTex
    ? new THREE.MeshBasicMaterial({ map: grilleTex, transparent: true, side: THREE.DoubleSide })
    : ctx.mat('#3a5066', { roughness: 0.5, metalness: 0.5 });
  const grille = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.94, 24), grilleMat);
  grille.rotation.y = facingSignX > 0 ? Math.PI / 2 : -Math.PI / 2;
  grille.position.x = facingSignX * 0.37;
  g.add(grille);

  for (const rotX of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(ctx.cube, ctx.mat('#2a3e52', { roughness: 0.45, metalness: 0.6 }));
    bar.position.x = facingSignX * 0.38;
    bar.scale.set(0.06, radius * 1.9, 0.08);
    bar.rotation.x = rotX;
    g.add(bar);
  }
}

// Build the S2E1 Recessed Illuminated Display Wall (lower large blue-white tactical map + 3 upper blue monitors + console desk).
function buildRecessedDisplayWall(ctx, wallX, centerZ, facingSignX, mapTex, radarTex, leftMonTex, rightMonTex) {
  const f = facingSignX; // +1 for West wall facing East, -1 for East wall facing West
  const rotY = f > 0 ? Math.PI / 2 : -Math.PI / 2;

  // Armored alcove frame surrounding the recessed display bay (z in [centerZ-5.5, centerZ+5.5])
  ctx.box(wallX + f * 0.32, 0, centerZ - 5.4, 0.72, 7.1, 0.75, '#121f2d', { solid: true, roughness: 0.5, metalness: 0.52 });
  ctx.box(wallX + f * 0.32, 0, centerZ + 5.4, 0.72, 7.1, 0.75, '#121f2d', { solid: true, roughness: 0.5, metalness: 0.52 });
  ctx.box(wallX + f * 0.35, 6.65, centerZ, 0.85, 0.65, 11.6, '#121f2d', { roughness: 0.5, metalness: 0.52 });
  ctx.box(wallX + f * 0.25, 0, centerZ, 0.65, 1.35, 10.6, '#101b27', { solid: true, roughness: 0.55, metalness: 0.48 });
  // Horizontal dark mullion divider separating lower map screen and upper 3 monitors
  ctx.box(wallX + f * 0.32, 4.6, centerZ, 0.65, 0.32, 10.6, '#0e1924', { roughness: 0.48, metalness: 0.55 });

  // Lower large blue-white tactical city/defense map screen (w = 9.8, h = 3.1)
  const mapMat = mapTex
    ? new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false })
    : ctx.mat('#a8e8ff', { basic: true });
  const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.1), mapMat);
  mapMesh.position.set(wallX + f * 0.16, 3.0, centerZ);
  mapMesh.rotation.y = rotY;
  ctx.root.add(mapMesh);

  // Horizontal row of 3 small glowing blue monitors above the map screen (center = circular radar sweep!)
  const upperSpecs = [
    { dz: -3.3, tex: leftMonTex },
    { dz: 0.0, tex: radarTex },
    { dz: 3.3, tex: rightMonTex },
  ];
  for (const u of upperSpecs) {
    // Monitor bezel
    ctx.box(wallX + f * 0.26, 5.05, centerZ + u.dz, 0.22, 1.38, 2.95, '#0b1622', { roughness: 0.42, metalness: 0.58 });
    const mMat = u.tex
      ? new THREE.MeshBasicMaterial({ map: u.tex, toneMapped: false })
      : ctx.mat('#68d8ff', { basic: true });
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 1.18), mMat);
    mon.position.set(wallX + f * 0.39, 5.74, centerZ + u.dz);
    mon.rotation.y = rotY;
    ctx.root.add(mon);
  }

  // Low dark operator control console desk positioned in front of the display wall
  const deskX = wallX + f * 3.1;
  ctx.box(deskX, 0, centerZ, 1.15, 0.88, 7.6, '#142231', { solid: true, roughness: 0.48, metalness: 0.48 });
  ctx.box(deskX, 0.88, centerZ, 1.28, 0.08, 7.75, '#0c1621', { roughness: 0.36, metalness: 0.58 });
  // Glowing cyan keyboard / telemetry status strips along the console desk top
  for (const dz of [-2.4, 0, 2.4]) {
    ctx.box(deskX - f * 0.1, 0.96, centerZ + dz, 0.55, 0.04, 1.65, '#4ed4f5', { basic: true });
  }
}

// Build an octagonal ring geometry (used for the central Mother Trigger pedestal trim & floor power rings).
function buildOctagonRingGeometry(outerR, innerR, height = 0.06) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const x = outerR * Math.sin(ang);
    const y = -outerR * Math.cos(ang);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const x = innerR * Math.sin(ang);
    const y = -innerR * Math.cos(ang);
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildVaultFloor() {
  const ctx = createFloorContext({
    floorId: 'B3',
    bg: '#08111c',
    fog: ['#0c1726', 85, 230],
    ambientColor: '#567a99',
    ambientGround: '#0d1928',
    ambientIntensity: 1.15,
    keyColor: '#9ed8f2',
    keyIntensity: 1.05,
    keyPos: [0, 18, 12],
    fillColor: '#7cb856',
    fillIntensity: 0.58,
    fillPos: [0, 14, -38],
  });

  const spinningFans = [];
  const pulsingPillars = [];
  const coreRings = [];
  const floatingShards = [];

  // Dedicated dramatic subterranean point lights
  const hallPillarLight = new THREE.PointLight('#c8f542', 1.8, 34, 1.5);
  hallPillarLight.position.set(0, 5.2, 11.0);
  ctx.scene.add(hallPillarLight);

  const displayBounceLight = new THREE.PointLight('#52d2ff', 1.5, 24, 1.5);
  displayBounceLight.position.set(-12.5, 4.0, 11.0);
  ctx.scene.add(displayBounceLight);

  const vaultCoreLight = new THREE.PointLight('#c8f542', 3.4, 48, 1.35);
  vaultCoreLight.position.set(0, 9.2, VAULT.cz);
  ctx.scene.add(vaultCoreLight);

  const vaultCyanLight = new THREE.PointLight('#4ef0ff', 2.0, 42, 1.4);
  vaultCyanLight.position.set(0, 13.5, VAULT.cz);
  ctx.scene.add(vaultCyanLight);

  // Shared procedural textures
  const wallTexHall = makeNavyArmorWallTexture(7, 2);
  const wallTexVault = makeNavyArmorWallTexture(5, 4);
  const floorTex = makeVaultFloorTexture(6, 8);
  const mapScreenTex = makeGateMapScreenTexture();
  const radarMonTex = makeRadarMonitorTexture();
  const barsMonTex = makeSubMonitorTexture('bars');
  const waveMonTex = makeSubMonitorTexture('wave');
  const grilleTex = makeCrossMeshGrilleTexture();
  const pillarTex = makeTrionPillarGlassTexture();

  // =========================================================================
  // 1. SOUTH ELEVATOR BAY (z = 28, facing -Z into Control Hall)
  // =========================================================================
  const elev = ctx.elevatorBay({ x: 0, y: 0, z: 28, facingYaw: 0, cabColor: '#162433' });

  // =========================================================================
  // 2. ZONE 1: UNDERGROUND TRION MACHINERY & GATE-GUIDANCE CONTROL HALL
  //    (x in [-18, 18], z in [-6, 28], H = 10.5 m)
  // =========================================================================
  const H = HALL.height;

  // Main industrial steel deck floor covering Control Hall, Airlock, and Mother Trigger Vault
  ctx.box(0, -0.5, -18, 56, 0.5, 102, '#111c28', {
    map: floorTex,
    solid: true,
    roughness: 0.42,
    metalness: 0.46,
  });

  // Control Hall ceiling & heavy overhead industrial girder ribs
  ctx.box(0, H, 11, 36.8, 0.5, 34.8, '#0c1621', { solid: true, roughness: 0.65, metalness: 0.48 });
  for (let gz = -2; gz <= 24; gz += 6.5) {
    ctx.box(0, H - 0.85, gz, 35.8, 0.85, 0.85, '#132130', { roughness: 0.52, metalness: 0.55 });
  }
  // Overhead twin metal cable trays running north-south along the ceiling
  for (const tx of [-8.8, 8.8]) {
    ctx.box(tx, H - 1.35, 11, 1.35, 0.16, 33.0, '#1e3042', { roughness: 0.5, metalness: 0.6 });
    ctx.box(tx, H - 1.18, 11, 0.35, 0.14, 33.0, '#c8f542', { basic: true });
  }

  // Side armored walls (#172433) of Control Hall
  ctx.box(-18.4, 0, 11, 0.8, H, 34.8, '#172433', { map: wallTexHall, solid: true, roughness: 0.58, metalness: 0.45 });
  ctx.box(18.4, 0, 11, 0.8, H, 34.8, '#172433', { map: wallTexHall, solid: true, roughness: 0.58, metalness: 0.45 });

  // South wall split around central elevator bay (x in [-2.3, 2.3], y in [0, 3.6])
  ctx.box(-10.45, 0, 28.4, 15.9, H, 0.8, '#172433', { map: wallTexHall, solid: true, roughness: 0.58, metalness: 0.45 });
  ctx.box(10.45, 0, 28.4, 15.9, H, 0.8, '#172433', { map: wallTexHall, solid: true, roughness: 0.58, metalness: 0.45 });
  ctx.box(0, 3.6, 28.4, 5.2, H - 3.6, 0.8, '#172433', { solid: true, roughness: 0.58, metalness: 0.45 });

  // Structural wall pilasters, exposed metallic conduit pipes, and square junction boxes (S2E1 exact reference)
  const pipeMat = ctx.mat('#3a5064', { roughness: 0.36, metalness: 0.68 });
  const darkPipeMat = ctx.mat('#243647', { roughness: 0.44, metalness: 0.62 });
  for (const side of [-1, 1]) {
    const wx = side * 17.75;
    // Vertical wall structural columns
    for (const pz of [-4.5, 4.0, 18.0, 26.5]) {
      ctx.box(wx, 0, pz, 0.9, H, 0.95, '#13202e', { solid: true, roughness: 0.52, metalness: 0.52 });
    }
    // Exposed horizontal metallic conduit pipes running along upper & mid walls (skipping display bay mid-section)
    for (const py of [8.6, 9.15, 9.65]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 33.4, 10), pipeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(side * 17.45, py, 11.0);
      ctx.root.add(pipe);
    }
    for (const segZ of [-0.5, 22.5]) {
      for (const py of [2.1, 2.65, 3.2]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9.2, 10), darkPipeMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(side * 17.48, py, segZ);
        ctx.root.add(pipe);
      }
      // Vertical riser pipes & square industrial junction boxes
      for (const vz of [segZ - 2.6, segZ + 2.6]) {
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, H - 1.2, 10), pipeMat);
        riser.position.set(side * 17.52, H / 2, vz);
        ctx.root.add(riser);

        ctx.box(side * 17.42, 1.4, vz, 0.48, 0.78, 0.72, '#1f3142', { roughness: 0.48, metalness: 0.55 });
        ctx.box(side * 17.16, 1.88, vz, 0.05, 0.1, 0.24, '#c8f542', { basic: true });
      }
    }

    // High-mounted large circular cross-mesh ventilation fan ducts (6 ducts total, clear of displays)
    buildWallFanDuct(ctx, side * 17.65, 6.4, -0.5, 1.75, -side, grilleTex, spinningFans);
    buildWallFanDuct(ctx, side * 17.65, 6.4, 22.0, 1.75, -side, grilleTex, spinningFans);
    buildWallFanDuct(ctx, side * 17.65, 8.35, 11.0, 1.35, -side, grilleTex, spinningFans);
  }

  // Recessed Illuminated Display Walls on West & East bays (z = 11.0)
  buildRecessedDisplayWall(ctx, -17.85, 11.0, 1, mapScreenTex, radarMonTex, barsMonTex, waveMonTex);
  buildRecessedDisplayWall(ctx, 17.85, 11.0, -1, mapScreenTex, radarMonTex, waveMonTex, barsMonTex);

  // Interactive Consoles & Operator Chairs in front of West & East Display Walls
  ctx.consoleDesk(-12.6, 0, 11.0, Math.PI / 2, {
    name: '門誘導系統雷達監控台',
    kind: 'radar',
    text: '即時監測三門市警戒區門誘導信標、母觸發器場域覆蓋率與近界民空間異常。',
    color: '#152536',
    accent: '#5ce0ff',
  });
  ctx.consoleDesk(12.6, 0, 11.0, -Math.PI / 2, {
    name: '地下三離子機電制御終端',
    kind: 'briefing',
    text: '查閱 B3 地下三離子發光柱體、導管迴路與母觸發器供電負載簡報。',
    color: '#152536',
    accent: '#c8f542',
  });
  ctx.seat(-10.8, 0, 11.0, -Math.PI / 2, {
    name: '門誘導管制席（西）',
    color: '#1c2f42',
    backColor: '#101d2b',
    width: 1.0,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.25 },
  });
  ctx.seat(10.8, 0, 11.0, Math.PI / 2, {
    name: '三離子機電監視席（東）',
    color: '#1c2f42',
    backColor: '#101d2b',
    width: 1.0,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.25 },
  });

  // Signature Stacked-Glass Yellow-Green Trion Pillars flanking the main walkway (6 iconic pillars)
  const pillarZs = [20.5, 11.0, 1.5];
  for (let i = 0; i < pillarZs.length; i++) {
    const pz = pillarZs[i];
    buildTrionGlassPillar(ctx, -5.8, pz, H, pillarTex, pulsingPillars, i * 0.9);
    buildTrionGlassPillar(ctx, 5.8, pz, H, pillarTex, pulsingPillars, i * 0.9 + 1.5);
  }

  // Recessed glowing yellow-green floor Trion power channels running straight from elevator into the Vault
  for (const gx of [-1.85, 1.85]) {
    ctx.box(gx, 0.005, 6.0, 0.18, 0.014, 41.0, '#c8f542', { basic: true });
    ctx.box(gx, 0.003, 6.0, 0.34, 0.008, 41.0, '#2a4224', { roughness: 0.45, metalness: 0.5 });
  }
  // Cross-channel branches linking the floor conduits to each stacked-glass Trion pillar
  for (const pz of pillarZs) {
    ctx.box(0, 0.004, pz, 11.6, 0.012, 0.16, '#a8db32', { basic: true });
  }

  // =========================================================================
  // 3. ARMORED BULKHEAD, HEAVY SLIDING BLAST DOOR & AIRLOCK (z = -6 to -14.5)
  // =========================================================================
  // North Control Hall Bulkhead at z = -6.0 (doorway opening x in [-2.5, 2.5], y in [0, 4.0])
  ctx.box(-10.55, 0, -6.0, 15.9, H, 1.0, '#142130', { map: wallTexHall, solid: true, roughness: 0.54, metalness: 0.5 });
  ctx.box(10.55, 0, -6.0, 15.9, H, 1.0, '#142130', { map: wallTexHall, solid: true, roughness: 0.54, metalness: 0.5 });
  ctx.box(0, 4.0, -6.0, 5.4, H - 4.0, 1.0, '#142130', { solid: true, roughness: 0.54, metalness: 0.5 });

  // Heavy armored doorway jambs flanking the blast door
  for (const side of [-1, 1]) {
    ctx.box(side * 2.8, 0, -6.0, 0.65, 4.6, 1.45, '#1d2f42', { solid: true, roughness: 0.46, metalness: 0.58 });
    ctx.box(side * 2.46, 0.15, -5.25, 0.12, 3.85, 0.08, '#c8f542', { basic: true });
    ctx.box(side * 2.46, 0.15, -6.75, 0.12, 3.85, 0.08, '#c8f542', { basic: true });
  }

  // Heavy Armored Sliding Blast Door connecting Control Hall -> Mother Trigger Vault
  ctx.slidingDoor({
    x: 0,
    y: 0,
    z: -6.0,
    w: 4.8,
    h: 4.0,
    axis: { x: 1, z: 0 },
    name: '母觸發器安置室・最高機密裝甲閘門',
    color: '#1b2d3f',
    accent: '#c8f542',
  });

  // Top-Secret Vault Signage above both faces of the blast door
  ctx.sign(
    0,
    5.2,
    -5.44,
    6.4,
    1.05,
    0,
    'TOP SECRET  ·  MOTHER TRIGGER VAULT',
    '最高機密・母觸發器安置圓廳  |  B3 最深層機密區畫',
    '#c8f542',
    '#0d1a26',
  );
  ctx.emblem(0, 7.65, -5.42, 1.15, 0);

  // Armored Airlock Transition Corridor (x in [-5.6, 5.6], z in [-14.9, -6.0], H = 7.8 m)
  const H_LOCK = 7.8;
  ctx.box(-5.6, 0, -10.5, 0.8, H_LOCK, 9.2, '#13202e', { solid: true, roughness: 0.55, metalness: 0.5 });
  ctx.box(5.6, 0, -10.5, 0.8, H_LOCK, 9.2, '#13202e', { solid: true, roughness: 0.55, metalness: 0.5 });
  ctx.box(0, H_LOCK, -10.5, 12.0, 0.6, 9.2, '#0d1722', { solid: true, roughness: 0.6, metalness: 0.5 });
  for (const lz of [-8.2, -10.8, -13.4]) {
    ctx.box(0, H_LOCK - 0.5, lz, 10.6, 0.5, 0.55, '#1c2f42', { roughness: 0.48, metalness: 0.58 });
    for (const side of [-1, 1]) {
      ctx.box(side * 5.05, 0, lz, 0.5, H_LOCK, 0.55, '#1c2f42', { roughness: 0.48, metalness: 0.58 });
      ctx.box(side * 4.78, 1.2, lz, 0.06, 2.2, 0.14, '#c8f542', { basic: true });
    }
  }

  // =========================================================================
  // 4. ZONE 2: MONUMENTAL MOTHER TRIGGER VAULT (CENTERED AT x=0, z=-38)
  // =========================================================================
  const VCZ = VAULT.cz; // -38
  const VH = VAULT.height; // 20.0
  const AP = VAULT.apothem; // 23.1
  const CR = VAULT.circumR; // 25.0
  const SIDE_LEN = 2 * CR * Math.sin(Math.PI / 8); // ~19.13 m

  // Vault domed/octagonal ceiling slab at y = 20
  const vaultCeil = new THREE.Mesh(
    new THREE.CylinderGeometry(CR + 1.2, CR + 1.2, 0.8, 8),
    ctx.mat('#0a131d', { roughness: 0.65, metalness: 0.48 }),
  );
  vaultCeil.rotation.y = Math.PI / 8;
  vaultCeil.position.set(0, VH + 0.4, VCZ);
  ctx.root.add(vaultCeil);

  // 8 Monumental Octagonal Armored Walls + Ribbed Wall Buttresses
  const vaultWallMat = wallTexVault
    ? ctx.mat('#ffffff', { map: wallTexVault, roughness: 0.55, metalness: 0.48 })
    : ctx.mat('#12202e', { roughness: 0.55, metalness: 0.48 });

  // Cardinal flat walls with exact axis-aligned solid colliders
  // North face (z = VCZ - AP = -61.1)
  ctx.box(0, 0, VCZ - AP - 0.5, SIDE_LEN + 1.6, VH, 1.0, vaultWallMat, { solid: true });
  // East & West faces (x = ±AP = ±23.1)
  ctx.box(-AP - 0.5, 0, VCZ, 1.0, VH, SIDE_LEN + 1.6, vaultWallMat, { solid: true });
  ctx.box(AP + 0.5, 0, VCZ, 1.0, VH, SIDE_LEN + 1.6, vaultWallMat, { solid: true });
  // South face (z = VCZ + AP = -14.9) split cleanly around airlock opening (x in [-5.4, 5.4], y in [0, 7.8])
  ctx.box(-8.0, 0, VCZ + AP + 0.5, 5.2, VH, 1.0, vaultWallMat, { solid: true });
  ctx.box(8.0, 0, VCZ + AP + 0.5, 5.2, VH, 1.0, vaultWallMat, { solid: true });
  ctx.box(0, H_LOCK, VCZ + AP + 0.5, 11.4, VH - H_LOCK, 1.0, vaultWallMat, { solid: true });

  // 4 Diagonal Octagonal Walls (NE, NW, SE, SW) + stepped AABB solid colliders tightly sealing the corners
  const diagAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  for (const ang of diagAngles) {
    const nx = Math.sin(ang);
    const nz = Math.cos(ang);
    const wx = nx * (AP + 0.5);
    const wz = VCZ + nz * (AP + 0.5);
    const wallMesh = new THREE.Mesh(ctx.cube, vaultWallMat);
    wallMesh.position.set(wx, VH / 2, wz);
    wallMesh.scale.set(SIDE_LEN + 1.6, VH, 1.0);
    wallMesh.rotation.y = ang;
    ctx.root.add(wallMesh);

    // Stepped axis-aligned solid collider segments along diagonal face
    const tx = Math.cos(ang);
    const tz = -Math.sin(ang);
    const segs = 9;
    for (let s = 0; s < segs; s++) {
      const u = ((s + 0.5) / segs - 0.5) * (SIDE_LEN + 0.6);
      ctx.collision.add({
        x: wx + tx * u,
        y: 0,
        z: wz + tz * u,
        w: 2.2,
        h: VH,
        d: 2.2,
      });
    }
  }

  // 8 Monumental Ribbed Navy-Armor Corner Buttresses + Vertical Energy Conduits & Overhead Arch Beams
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const bx = Math.sin(ang) * (CR - 1.5);
    const bz = VCZ + Math.cos(ang) * (CR - 1.5);

    const buttress = new THREE.Group();
    buttress.position.set(bx, 0, bz);
    buttress.rotation.y = ang;
    ctx.root.add(buttress);

    // Heavy lower armored rib shaft
    const shaft = new THREE.Mesh(ctx.cube, ctx.mat('#152536', { roughness: 0.48, metalness: 0.55 }));
    shaft.position.set(0, VH / 2, 0);
    shaft.scale.set(2.2, VH, 2.6);
    buttress.add(shaft);

    // Glowing vertical yellow-green Trion conduit inlay facing inward toward the core
    const strip = new THREE.Mesh(ctx.cube, ctx.mat('#c8f542', { basic: true }));
    strip.position.set(0, VH * 0.5, -1.34);
    strip.scale.set(0.24, VH - 2.2, 0.08);
    buttress.add(strip);

    // Upper angled ceiling haunch sweeping inward toward the overhead energy ring
    const haunch = new THREE.Mesh(ctx.cube, ctx.mat('#1b2e42', { roughness: 0.45, metalness: 0.58 }));
    haunch.position.set(0, VH - 3.2, -3.4);
    haunch.scale.set(1.5, 1.4, 7.6);
    haunch.rotation.x = 0.45;
    buttress.add(haunch);

    // Radial glowing yellow-green floor power channel converging from wall buttress -> central pedestal
    const chanLen = 12.6;
    const midR = 11.0 + chanLen / 2;
    const chan = new THREE.Mesh(ctx.cube, ctx.mat('#c8f542', { basic: true }));
    chan.position.set(Math.sin(ang) * midR, 0.012, VCZ + Math.cos(ang) * midR);
    chan.scale.set(0.26, 0.018, chanLen);
    chan.rotation.y = ang;
    ctx.root.add(chan);

    const chanFrame = new THREE.Mesh(ctx.cube, ctx.mat('#1f3445', { roughness: 0.5, metalness: 0.5 }));
    chanFrame.position.set(Math.sin(ang) * midR, 0.005, VCZ + Math.cos(ang) * midR);
    chanFrame.scale.set(0.56, 0.01, chanLen);
    chanFrame.rotation.y = ang;
    ctx.root.add(chanFrame);
  }

  // Overhead Concentric Energy Conduit Rings suspended in the upper vault (y = 14.8 and y = 17.6)
  for (const [ry, rad, col] of [
    [14.8, 16.5, '#1c3145'],
    [17.6, 11.2, '#182b3d'],
  ]) {
    const ringGeo = new THREE.TorusGeometry(rad, 0.58, 10, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, ctx.mat(col, { roughness: 0.44, metalness: 0.6 }));
    ringMesh.position.set(0, ry, VCZ);
    ctx.root.add(ringMesh);

    const glowGeo = new THREE.TorusGeometry(rad - 0.55, 0.09, 8, 32);
    glowGeo.rotateX(Math.PI / 2);
    const glowRing = new THREE.Mesh(glowGeo, ctx.mat(ry === 14.8 ? '#c8f542' : '#4ef0ff', { basic: true }));
    glowRing.position.set(0, ry, VCZ);
    ctx.root.add(glowRing);
  }

  // Concentric glowing floor energy rings encircling the central Mother Trigger pedestal
  for (const [rOut, rIn, col] of [
    [14.2, 13.85, '#c8f542'],
    [18.8, 18.55, '#4ef0ff'],
  ]) {
    const floorRing = new THREE.Mesh(buildOctagonRingGeometry(rOut, rIn, 0.02), ctx.mat(col, { basic: true }));
    floorRing.position.set(0, 0.008, VCZ);
    ctx.root.add(floorRing);
  }

  // =========================================================================
  // 5. CENTRAL MOTHER TRIGGER CORE ASSEMBLY & WALKABLE INSPECTION DECK
  // =========================================================================
  const DY = VAULT.deckY; // 1.44 m (6 risers x 0.24 m)

  // Raised Octagonal Inspection Platform (y = 0..1.44)
  // Visual octagonal slab (outer radius 11.6 m, apothem 10.72 m)
  const deckGeo = new THREE.CylinderGeometry(11.6, 12.1, DY, 8);
  deckGeo.rotateY(Math.PI / 8);
  const deckMesh = new THREE.Mesh(deckGeo, ctx.mat('#182a3b', { roughness: 0.48, metalness: 0.5 }));
  deckMesh.position.set(0, DY / 2, VCZ);
  ctx.root.add(deckMesh);

  // Glowing yellow-green rim accent around the octagonal deck edge
  const deckRim = new THREE.Mesh(buildOctagonRingGeometry(11.55, 11.2, 0.05), ctx.mat('#c8f542', { basic: true }));
  deckRim.position.set(0, DY, VCZ);
  ctx.root.add(deckRim);

  // Axis-aligned solid walkable deck colliders forming an octagonal footprint (top cleanly at y = 1.44)
  ctx.box(0, 0, VCZ, 21.2, DY, 9.2, '#182a3b', { solid: true, roughness: 0.5, metalness: 0.5 });
  ctx.box(0, 0, VCZ, 9.2, DY, 21.2, '#182a3b', { solid: true, roughness: 0.5, metalness: 0.5 });
  ctx.box(0, 0, VCZ, 15.8, DY, 15.8, '#182a3b', { solid: true, roughness: 0.5, metalness: 0.5 });

  // Walkable South Inspection Bridge & Stairs climbing north (-Z) from z=-23.6 (y=0) to z=-27.2 (y=1.44)
  ctx.stairs({
    x: 0,
    y0: 0,
    z: -23.6,
    width: 4.4,
    rise: DY,
    run: 3.6,
    dirX: 0,
    dirZ: -1,
    color: '#1b2d3f',
    treadColor: '#365266',
    stringerColor: '#4a6b80',
    rails: true,
  });

  // Outer Octagonal Deck Safety Railings (leaving South stair opening x in [-2.25, 2.25] at z = -27.4 open!)
  const R_RAIL = 11.15;
  const octPts = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    octPts.push([Math.sin(ang) * R_RAIL, VCZ + Math.cos(ang) * R_RAIL]);
  }
  for (let i = 0; i < 8; i++) {
    const [x1, z1] = octPts[i];
    const [x2, z2] = octPts[(i + 1) % 8];
    if (i === 7) {
      // South face (+Z): split cleanly around the 4.5 m stair landing
      ctx.railing(x1, z1, -2.3, z1, DY, { height: 1.06, color: '#9bc4d6', postStep: 1.3, solid: true });
      ctx.railing(2.3, z2, x2, z2, DY, { height: 1.06, color: '#9bc4d6', postStep: 1.3, solid: true });
    } else {
      ctx.railing(x1, z1, x2, z2, DY, { height: 1.06, color: '#9bc4d6', postStep: 1.4, solid: true });
    }
  }

  // Inner Containment Safety Railing encircling the central Mother Trigger Core plinth (radius 5.7 m)
  const R_INNER_RAIL = 5.75;
  for (let i = 0; i < 8; i++) {
    const a1 = (i * Math.PI) / 4 + Math.PI / 8;
    const a2 = ((i + 1) * Math.PI) / 4 + Math.PI / 8;
    ctx.railing(
      Math.sin(a1) * R_INNER_RAIL,
      VCZ + Math.cos(a1) * R_INNER_RAIL,
      Math.sin(a2) * R_INNER_RAIL,
      VCZ + Math.cos(a2) * R_INNER_RAIL,
      DY,
      { height: 1.04, color: '#c8f542', postStep: 1.2, solid: true },
    );
  }

  // Multi-Tier Central Mother Trigger Containment Plinth (y = DY..3.0, solid collider)
  const plinthBot = new THREE.Mesh(
    new THREE.CylinderGeometry(4.7, 5.2, 1.3, 8),
    ctx.mat('#132231', { roughness: 0.45, metalness: 0.58 }),
  );
  plinthBot.rotation.y = Math.PI / 8;
  plinthBot.position.set(0, DY + 0.65, VCZ);
  ctx.root.add(plinthBot);

  const plinthTop = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 4.3, 0.75, 8),
    ctx.mat('#1d3347', { roughness: 0.38, metalness: 0.62 }),
  );
  plinthTop.rotation.y = Math.PI / 8;
  plinthTop.position.set(0, DY + 1.65, VCZ);
  ctx.root.add(plinthTop);

  // Glowing yellow-green radiator collar ring on the containment plinth
  const plinthGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(4.35, 4.35, 0.24, 16),
    ctx.mat('#c8f542', { basic: true }),
  );
  plinthGlow.position.set(0, DY + 1.22, VCZ);
  ctx.root.add(plinthGlow);

  // Solid collision block protecting the core plinth center
  ctx.collision.add({ x: 0, y: DY, z: VCZ, w: 8.6, h: 16.0, d: 8.6 });

  // Four Vertical Containment Pylons clamping the Mother Trigger Core from Plinth -> Ceiling Crown
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.sin(ang) * 4.35;
    const pz = VCZ + Math.cos(ang) * 4.35;
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    pylon.rotation.y = ang;
    ctx.root.add(pylon);

    const col = new THREE.Mesh(ctx.cube, ctx.mat('#182a3b', { roughness: 0.42, metalness: 0.6 }));
    col.position.set(0, 9.8, 0);
    col.scale.set(0.82, 14.8, 1.15);
    pylon.add(col);

    // Inner glowing cyan/chartreuse stabilizer fins along each pylon
    const fin = new THREE.Mesh(ctx.cube, ctx.mat('#62f0ff', { basic: true }));
    fin.position.set(0, 9.8, -0.62);
    fin.scale.set(0.16, 12.6, 0.12);
    pylon.add(fin);

    // Lower & upper clamp jaws hugging the core
    for (const cy of [3.9, 15.6]) {
      const jaw = new THREE.Mesh(ctx.cube, ctx.mat('#274057', { roughness: 0.38, metalness: 0.65 }));
      jaw.position.set(0, cy, -1.25);
      jaw.scale.set(0.68, 0.55, 1.8);
      pylon.add(jaw);
    }
  }

  // Overhead Mother Trigger Ceiling Energy Collector Crown (y = 16.4..20.0)
  const crownTop = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 3.8, 2.2, 8),
    ctx.mat('#142333', { roughness: 0.45, metalness: 0.6 }),
  );
  crownTop.rotation.y = Math.PI / 8;
  crownTop.position.set(0, 18.9, VCZ);
  ctx.root.add(crownTop);
  const crownGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 2.6, 1.1, 8),
    ctx.mat('#4ef0ff', { basic: true }),
  );
  crownGlow.rotation.y = Math.PI / 8;
  crownGlow.position.set(0, 17.3, VCZ);
  ctx.root.add(crownGlow);

  // Towering Crystalline Mother Trigger Core Column (y = 3.2..16.8)
  const coreHeartMat = new THREE.MeshBasicMaterial({
    color: '#eeff94',
    toneMapped: false,
  });
  const coreHeart = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 13.6, 8), coreHeartMat);
  coreHeart.position.set(0, 10.0, VCZ);
  ctx.root.add(coreHeart);

  const coreSheathMat = new THREE.MeshStandardMaterial({
    color: '#7ef7c4',
    emissive: new THREE.Color('#c8f542'),
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.62,
  });
  const coreSheath = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 12.8, 8), coreSheathMat);
  coreSheath.position.set(0, 10.0, VCZ);
  ctx.root.add(coreSheath);

  // Floating Octahedral Crystalline Trion Shards orbiting inside the containment field
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#baff70',
    emissive: new THREE.Color('#c8f542'),
    emissiveIntensity: 1.1,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 6; i++) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), shardMat);
    shard.scale.set(0.7, 1.75, 0.7);
    const ang = (i / 6) * Math.PI * 2;
    const baseY = 6.2 + (i % 3) * 3.6;
    shard.position.set(Math.cos(ang) * 2.45, baseY, VCZ + Math.sin(ang) * 2.45);
    ctx.root.add(shard);
    floatingShards.push({ mesh: shard, angle: ang, radius: 2.45, baseY, speed: i % 2 === 0 ? 0.65 : -0.52 });
  }

  // Three Counter-Rotating Translucent Cyan / Yellow-Green Energy Rings encircling the Mother Trigger Core
  const ringConfigs = [
    { r: 3.1, tube: 0.13, y: 10.0, color: '#4ef0ff', tiltX: 0.42, tiltZ: 0.18, speedY: 0.75, bobAmp: 0.45 },
    { r: 3.85, tube: 0.15, y: 10.0, color: '#c8f542', tiltX: -0.36, tiltZ: 0.34, speedY: -0.58, bobAmp: 0.55 },
    { r: 4.55, tube: 0.11, y: 10.0, color: '#68f2d8', tiltX: 0.18, tiltZ: -0.45, speedY: 0.42, bobAmp: 0.35 },
  ];
  for (let i = 0; i < ringConfigs.length; i++) {
    const rc = ringConfigs[i];
    const rMat = new THREE.MeshBasicMaterial({
      color: rc.color,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(rc.r, rc.tube, 12, 48), rMat);
    torus.position.set(0, rc.y, VCZ);
    torus.rotation.set(Math.PI / 2 + rc.tiltX, 0, rc.tiltZ);
    ctx.root.add(torus);
    coreRings.push({ mesh: torus, cfg: rc, phase: i * 2.1 });
  }

  // =========================================================================
  // 6. VAULT GATE-GUIDANCE MONITORING CONSOLES & SEATS
  // =========================================================================
  // Primary Mother Trigger Core inspection terminal on the elevated south overlook deck
  ctx.consoleDesk(0, DY, -30.5, 0, {
    name: '母觸發器核心狀態終端',
    kind: 'briefing',
    text: '【最高機密】BORDER 總部最深層 B3：安置支撐全基地機能與三門市「門誘導系統」之母觸發器核心。',
    color: '#142536',
    accent: '#c8f542',
  });

  // West & East main vault floor Gate-Guidance calibration consoles
  ctx.consoleDesk(-15.2, 0, VCZ, Math.PI / 2, {
    name: '門誘導座標校準台（西）',
    kind: 'radar',
    text: '校準母觸發器對三門市警戒區之近界民「門」誘導座標，避免民眾居住區出現未預期空間裂縫。',
    color: '#142536',
    accent: '#4ef0ff',
  });
  ctx.consoleDesk(15.2, 0, VCZ, -Math.PI / 2, {
    name: '最高機密：三離子供給紀錄（東）',
    kind: 'briefing',
    text: '檢視母觸發器向 B2 遠征艇格納庫、防衛網與全總部各樓層輸出之三離子能源曲線。',
    color: '#142536',
    accent: '#c8f542',
  });

  // Observation seats flanking the vault inspection consoles
  ctx.seat(-13.4, 0, VCZ, -Math.PI / 2, {
    name: '門誘導監視員席（西）',
    color: '#1c2f42',
    backColor: '#101d2b',
    width: 0.96,
    depth: 0.76,
    exitOffset: { x: 0, z: -1.2 },
  });
  ctx.seat(13.4, 0, VCZ, Math.PI / 2, {
    name: '母觸發器整備監視席（東）',
    color: '#1c2f42',
    backColor: '#101d2b',
    width: 0.96,
    depth: 0.76,
    exitOffset: { x: 0, z: -1.2 },
  });

  // =========================================================================
  // 7. ANIMATION UPDATERS (CORE RINGS, SHARDS, PILLAR GLOW, FAN DUCTS)
  // =========================================================================
  ctx.updaters.push((dt, elapsed) => {
    // Smoothly counter-rotate & hover Mother Trigger energy rings
    for (const r of coreRings) {
      r.mesh.rotation.z += dt * r.cfg.speedY;
      r.mesh.rotation.y += dt * r.cfg.speedY * 0.45;
      r.mesh.position.y = r.cfg.y + Math.sin(elapsed * 1.15 + r.phase) * r.cfg.bobAmp;
    }

    // Orbit floating crystalline shards around the core column
    for (const s of floatingShards) {
      s.angle += dt * s.speed;
      s.mesh.position.x = Math.cos(s.angle) * s.radius;
      s.mesh.position.z = VCZ + Math.sin(s.angle) * s.radius;
      s.mesh.position.y = s.baseY + Math.sin(elapsed * 1.6 + s.angle) * 0.35;
      s.mesh.rotation.y += dt * 1.2;
    }

    // Rotate central crystalline sheath & gently breathe core energy lights
    coreSheath.rotation.y += dt * 0.25;
    const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.8);
    coreSheathMat.emissiveIntensity = 0.8 + breath * 0.45;
    vaultCoreLight.intensity = 3.1 + breath * 0.75;
    vaultCyanLight.intensity = 1.8 + (1 - breath) * 0.5;

    // Gentle living Trion pulse across the 6 stacked-glass yellow-green pillars
    for (const p of pulsingPillars) {
      const w = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + p.phase);
      p.glassMat.emissiveIntensity = 0.72 + w * 0.38;
    }

    // Spin all high-mounted industrial cross-mesh ventilation fans
    for (const f of spinningFans) {
      f.rotor.rotation.x += dt * f.speed;
    }
  });

  // =========================================================================
  // 8. MAP ZONES & FINALIZATION
  // =========================================================================
  ctx.addZone(-18, 18, -6, 28, 'B3 地下三離子機電制御室', '#1e3a4d');
  ctx.addZone(-17.8, -11.5, 5, 17, '門誘導雷達顯示牆（西）', '#2e7d99');
  ctx.addZone(11.5, 17.8, 5, 17, '三離子機電顯示牆（東）', '#2e7d99');
  ctx.addZone(-5.6, 5.6, -15, -6, '最高機密氣密閘門通道', '#3d5e48');
  ctx.addZone(-23.5, 23.5, -61.5, -14.5, '母觸發器安置圓廳', '#234a3a');
  ctx.addZone(-11.5, 11.5, -49.5, -26.5, '母觸發器核心基座', '#6ea832');

  const mapBounds = { xMin: -28, xMax: 28, zMin: -66, zMax: 35 };
  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: { elevatorSpawn: elev.spawn, elevatorOutside: elev.outside },
  });
}
