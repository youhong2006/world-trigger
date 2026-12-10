import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture } from './hq-floor-kit.js';

function makeHexCeilingTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#07131c';
      ctx.fillRect(0, 0, w, h);

      // Seamless pointy-top hexagonal honeycomb grid (8 cols x 10 rows wraps cleanly)
      const cols = 8;
      const rows = 10;
      const dx = w / cols;
      const dy = h / rows;
      const rx = dx * 0.5;
      const ry = dy * 0.66;

      const drawHex = (cx, cy, scale) => {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k - Math.PI / 2;
          const px = cx + Math.cos(a) * rx * scale;
          const py = cy + Math.sin(a) * ry * scale;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      for (let r = -1; r <= rows + 1; r++) {
        const offsetX = r % 2 !== 0 ? dx * 0.5 : 0;
        for (let c = -1; c <= cols + 1; c++) {
          const cx = c * dx + offsetX;
          const cy = r * dy;

          // Outer metallic teal honeycomb frame
          drawHex(cx, cy, 0.96);
          ctx.fillStyle = '#112936';
          ctx.fill();
          ctx.strokeStyle = '#1f4556';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Recessed inner dark hex cavity
          drawHex(cx, cy, 0.78);
          ctx.fillStyle = '#050f16';
          ctx.fill();
          ctx.strokeStyle = '#183a49';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Subtle cool specular catchlight on inner hex
          drawHex(cx, cy, 0.62);
          ctx.strokeStyle = 'rgba(72, 188, 212, 0.16)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    },
    { repeatX: 6, repeatY: 6 },
  );
}

function makeCommandFloorTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#142430';
      ctx.fillRect(0, 0, w, h);

      // Subtle dark-slate modular tile shading
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = (i + j) % 2 === 0 ? '#152734' : '#12212d';
          ctx.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
        }
      }

      // Crisp panel grid seams
      ctx.strokeStyle = '#0a1620';
      ctx.lineWidth = 3;
      for (let i = 0; i <= cols; i++) {
        const x = i * cw;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        const y = j * ch;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Subtle cool metallic bevel hairline along seams
      ctx.strokeStyle = 'rgba(98, 198, 218, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.strokeRect(i * cw + 4, j * ch + 4, cw - 8, ch - 8);
        }
      }
    },
    { repeatX: 7, repeatY: 7 },
  );
}

function makeTacticalScreenTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    // Luminous pale-cyan tactical screen glow matching 指揮室.jpg
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, w * 0.62);
    grad.addColorStop(0, '#dcffff');
    grad.addColorStop(0.5, '#b8ffff');
    grad.addColorStop(1, '#7cecf7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine Mikado City defense sector grid
    ctx.strokeStyle = 'rgba(18, 126, 148, 0.22)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Major sector lines
    ctx.strokeStyle = 'rgba(10, 102, 122, 0.34)';
    ctx.lineWidth = 1.8;
    for (let x = 128; x < w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, h - 28);
      ctx.stroke();
    }
    for (let y = 128; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();
    }

    // Mikado River contour across southern sector
    ctx.strokeStyle = 'rgba(20, 142, 166, 0.32)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(40, h * 0.78);
    ctx.bezierCurveTo(w * 0.3, h * 0.72, w * 0.64, h * 0.86, w - 40, h * 0.7);
    ctx.stroke();

    // Concentric radar range rings centered on BORDER HQ
    const cx = w * 0.5;
    const cy = h * 0.5;
    for (const r of [64, 126, 190, 248]) {
      ctx.strokeStyle = r === 126 ? 'rgba(8, 104, 128, 0.45)' : 'rgba(16, 128, 152, 0.28)';
      ctx.lineWidth = r === 126 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial bearing crosshairs
    ctx.strokeStyle = 'rgba(14, 114, 138, 0.24)';
    ctx.lineWidth = 1.2;
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * 28, cy + Math.sin(rad) * 28);
      ctx.lineTo(cx + Math.cos(rad) * 255, cy + Math.sin(rad) * 255);
      ctx.stroke();
    }

    // Forbidden Zone polygon overlay
    ctx.strokeStyle = 'rgba(12, 92, 118, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(cx - 140, cy - 82);
    ctx.lineTo(cx + 125, cy - 95);
    ctx.lineTo(cx + 165, cy + 56);
    ctx.lineTo(cx - 115, cy + 78);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // BORDER HQ center diamond emblem marker
    ctx.fillStyle = 'rgba(10, 96, 120, 0.22)';
    ctx.strokeStyle = '#0c6882';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 22);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle sector telemetry markers
    const beacons = [
      [cx - 165, cy - 62, 'SEC-W1'],
      [cx + 178, cy - 54, 'SEC-E2'],
      [cx - 98, cy + 108, 'SEC-S3'],
      [cx + 124, cy + 92, 'SEC-S4'],
    ];
    ctx.font = '700 13px monospace';
    ctx.fillStyle = 'rgba(8, 86, 108, 0.72)';
    ctx.textAlign = 'left';
    for (const [bx, by, code] of beacons) {
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(8, 92, 116, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillText(code, bx + 10, by + 4);
    }

    // Header & footer tactical telemetry bars
    ctx.fillStyle = 'rgba(12, 92, 114, 0.14)';
    ctx.fillRect(24, 16, w - 48, 28);
    ctx.fillRect(24, h - 42, w - 48, 24);
    ctx.fillStyle = 'rgba(8, 82, 104, 0.78)';
    ctx.font = '700 15px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('BORDER HQ // 57F OPERATIONS ROOM  ·  MIKADO CITY DEFENSE GRID', 38, 35);
    ctx.textAlign = 'right';
    ctx.fillText('GATE SENSOR: ACTIVE  |  TRION RADAR: NOMINAL', w - 38, 35);
    ctx.textAlign = 'center';
    ctx.font = '700 14px monospace';
    ctx.fillText('BORDER HQ CENTRAL NODE', cx, cy + 38);

    // Delicate scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
  });
}

function addSlopedBalustrade(ctx, { x, y0, z0, rise, run, thickness = 0.42, wallH = 1.18, color = '#2f4b56', capColor = '#466a78' }) {
  const slopeLen = Math.hypot(run, rise);
  const pitch = Math.atan2(rise, run);
  const midZ = z0 + run / 2;
  const midY = y0 + rise / 2;

  // Solid stepped underside core so player stays cleanly inside the stair lane
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const tMid = (t0 + t1) / 2;
    const segZ = z0 + run * tMid;
    const segD = run / segs + 0.04;
    const segTop = y0 + rise * tMid + wallH;
    ctx.box(x, y0, segZ, thickness, segTop - y0, segD, color, { solid: true, roughness: 0.48, metalness: 0.45 });
  }

  // Sculpted continuous sloped metallic side fascia and glowing bevel cap
  const fascia = new THREE.Mesh(ctx.cube, ctx.mat(color, { roughness: 0.44, metalness: 0.52 }));
  fascia.position.set(x, midY + wallH * 0.55, midZ);
  fascia.scale.set(thickness + 0.04, wallH * 0.92, slopeLen + 0.35);
  fascia.rotation.x = -pitch;
  ctx.root.add(fascia);

  const cap = new THREE.Mesh(ctx.cube, ctx.mat(capColor, { roughness: 0.36, metalness: 0.6 }));
  cap.position.set(x, midY + wallH + 0.02, midZ);
  cap.scale.set(thickness + 0.08, 0.09, slopeLen + 0.4);
  cap.rotation.x = -pitch;
  ctx.root.add(cap);
}

export function buildCommandFloor() {
  const ctx = createFloorContext({
    floorId: '57F',
    bg: '#051018',
    fog: ['#071620', 80, 210],
    ambientColor: '#5db9c9',
    ambientGround: '#0a1c26',
    ambientIntensity: 1.05,
    keyColor: '#88f2ff',
    keyIntensity: 1.2,
    keyPos: [0, 14, -26],
    fillColor: '#2c6878',
    fillIntensity: 0.7,
    fillPos: [0, 18, 22],
  });

  const H = 19;

  // Soft cyan bounce light in front of the massive tactical display screen
  const screenBounceLight = new THREE.PointLight('#52ebff', 2.4, 55, 1.4);
  screenBounceLight.position.set(0, 9.2, -23.0);
  ctx.scene.add(screenBounceLight);

  const daisRimLight = new THREE.PointLight('#4dd4e8', 1.1, 34, 1.6);
  daisRimLight.position.set(0, 7.8, 3.5);
  ctx.scene.add(daisRimLight);

  // =========================================================================
  // 1. CAVERNOUS OPERATIONS HALL SHELL (x in [-28, 28], z in [-30, 26], H=19m)
  // =========================================================================
  const floorTex = makeCommandFloorTexture();
  ctx.box(0, -0.4, -2, 56, 0.4, 56, '#142430', {
    map: floorTex,
    solid: true,
    roughness: 0.35,
    metalness: 0.45,
  });

  // Procedural hexagonal honeycomb recessed metallic ceiling
  const hexTex = makeHexCeilingTexture();
  ctx.box(0, H, -2, 56.8, 0.5, 56.8, '#0b1c26', {
    map: hexTex,
    solid: true,
    roughness: 0.55,
    metalness: 0.5,
  });

  // Ceiling perimeter beams & architectural acoustic baffles
  for (const x of [-26.2, 26.2]) {
    ctx.box(x, H - 1.1, -2, 2.2, 1.1, 56, '#0b1822', { roughness: 0.6, metalness: 0.45 });
  }
  for (const z of [-24, -12, 0, 12, 22]) {
    ctx.box(0, H - 0.55, z, 54, 0.55, 0.9, '#0d1d28', { roughness: 0.58, metalness: 0.48 });
  }

  // Armored perimeter walls (#0f202b)
  ctx.box(-28.4, 0, -2, 0.8, H, 56.8, '#0f202b', { solid: true, roughness: 0.72, metalness: 0.35 });
  ctx.box(28.4, 0, -2, 0.8, H, 56.8, '#0f202b', { solid: true, roughness: 0.72, metalness: 0.35 });
  ctx.box(0, 0, -30.4, 57.6, H, 0.8, '#0d1c27', { solid: true, roughness: 0.74, metalness: 0.35 });

  // South wall split around central elevator bay (x in [-2.3, 2.3], y in [0, 3.6])
  ctx.box(-15.35, 0, 26.4, 26.1, H, 0.8, '#0f202b', { solid: true, roughness: 0.72, metalness: 0.35 });
  ctx.box(15.35, 0, 26.4, 26.1, H, 0.8, '#0f202b', { solid: true, roughness: 0.72, metalness: 0.35 });
  ctx.box(0, 3.6, 26.4, 5.2, H - 3.6, 0.8, '#0f202b', { solid: true, roughness: 0.72, metalness: 0.35 });

  // Heavy angled vertical structural rib buttresses along left (x=-27) & right (x=+27) walls
  const ribZs = [-25, -18, -11, -4, 3, 10, 17, 23];
  for (const side of [-1, 1]) {
    const rx = side * 27.0;
    // Horizontal recessed mid-wall armor band tying ribs together (like 指揮室.jpg)
    ctx.box(side * 27.6, 9.6, -2, 0.7, 1.15, 55.2, '#0a1620', { roughness: 0.65, metalness: 0.45 });
    ctx.box(side * 27.55, 10.75, -2, 0.85, 0.22, 55.2, '#1c3747', { roughness: 0.48, metalness: 0.55 });
    ctx.box(side * 27.6, 0, -2, 0.75, 1.1, 55.2, '#132735', { roughness: 0.6, metalness: 0.42 });

    for (const rz of ribZs) {
      // Lower vertical buttress shaft
      ctx.box(rx, 0, rz, 1.8, 11.4, 1.7, '#122633', { solid: true, roughness: 0.58, metalness: 0.45 });
      // Angled inward upper knee chamfer
      const knee = new THREE.Mesh(ctx.cube, ctx.mat('#152c3b', { roughness: 0.54, metalness: 0.48 }));
      knee.position.set(rx - side * 0.45, 13.4, rz);
      knee.scale.set(1.75, 4.4, 1.65);
      knee.rotation.z = side * 0.24;
      ctx.root.add(knee);
      // Upper crown merging into ceiling
      ctx.box(rx - side * 0.9, 15.2, rz, 1.85, 3.8, 1.65, '#112330', { roughness: 0.58, metalness: 0.45 });
      // Subtle vertical bevel edge highlight
      ctx.box(rx - side * 0.92, 1.2, rz, 0.08, 9.6, 0.28, '#234a5c', { roughness: 0.35, metalness: 0.6 });
    }
  }

  // Rear structural pilasters flanking the south wall
  for (const sx of [-19, -11, 11, 19]) {
    ctx.box(sx, 0, 25.3, 1.6, H, 1.6, '#122633', { solid: true, roughness: 0.58, metalness: 0.45 });
  }

  // =========================================================================
  // 2. MASSIVE FRAMELESS GLOWING PALE-CYAN TACTICAL SCREEN (z = -29.2)
  // =========================================================================
  const screenTex = makeTacticalScreenTexture();
  const screenMat = screenTex
    ? new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
    : ctx.mat('#b8ffff', { basic: true });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 13.5), screenMat);
  screenMesh.position.set(0, 8.75, -29.2);
  ctx.root.add(screenMesh);

  // Dark angled architectural cowling framing the massive display (matching 指揮室.jpg)
  // Bottom recessed cowling sill (y = 0..2.0)
  ctx.box(0, 0, -29.25, 36.4, 1.75, 1.7, '#0d1d28', { solid: true, roughness: 0.55, metalness: 0.45 });
  const lowerLip = new THREE.Mesh(ctx.cube, ctx.mat('#183342', { roughness: 0.42, metalness: 0.55 }));
  lowerLip.position.set(0, 1.9, -28.95);
  lowerLip.scale.set(31.2, 0.35, 1.2);
  lowerLip.rotation.x = 0.24;
  ctx.root.add(lowerLip);

  // Top overhanging angled canopy cowling (y = 15.5..19.0)
  ctx.box(0, 16.0, -28.8, 38.0, 3.0, 2.6, '#0c1b25', { roughness: 0.58, metalness: 0.45 });
  const upperHood = new THREE.Mesh(ctx.cube, ctx.mat('#142a38', { roughness: 0.45, metalness: 0.52 }));
  upperHood.position.set(0, 15.85, -28.0);
  upperHood.scale.set(32.8, 0.85, 2.6);
  upperHood.rotation.x = -0.32;
  ctx.root.add(upperHood);

  // Left & Right chamfered architectural screen cheeks
  for (const side of [-1, 1]) {
    ctx.box(side * 17.6, 0, -29.1, 4.4, H, 1.9, '#0d1e29', { solid: true, roughness: 0.58, metalness: 0.45 });
    const cheek = new THREE.Mesh(ctx.cube, ctx.mat('#152d3b', { roughness: 0.45, metalness: 0.52 }));
    cheek.position.set(side * 15.55, 8.75, -28.55);
    cheek.scale.set(1.2, 14.4, 1.75);
    cheek.rotation.y = side * 0.36;
    ctx.root.add(cheek);
    // Subtle cyan reflection strip along inner cowling cheek
    ctx.box(side * 15.12, 2.05, -29.12, 0.1, 13.4, 0.08, '#85f3ff', { basic: true });
  }
  ctx.box(0, 1.98, -29.12, 30.2, 0.08, 0.08, '#85f3ff', { basic: true });
  ctx.box(0, 15.48, -29.12, 30.2, 0.08, 0.08, '#85f3ff', { basic: true });

  // =========================================================================
  // 3. MULTI-TIERED STEPPED COMMAND ISLAND (x = 0, z in [-16, 10])
  // =========================================================================
  // 3a. Wrap-around 4-tier stepped base (y = 0 -> 0.96, 0.24 m per step: smoothly walkable from any side)
  const baseSteps = [
    { y0: 0.0, y1: 0.24, w: 26.8, d: 29.6, cz: -1.6 },
    { y0: 0.24, y1: 0.48, w: 25.0, d: 27.8, cz: -1.6 },
    { y0: 0.48, y1: 0.72, w: 23.2, d: 26.0, cz: -1.6 },
    { y0: 0.72, y1: 0.96, w: 21.4, d: 24.2, cz: -1.6 },
  ];
  for (const s of baseSteps) {
    ctx.box(0, s.y0, s.cz, s.w, s.y1 - s.y0, s.d, '#1b313e', { solid: true, roughness: 0.46, metalness: 0.45 });
    // Crisp metallic step nosing highlight
    ctx.box(0, s.y1 - 0.025, s.cz - s.d / 2 + 0.03, s.w, 0.028, 0.06, '#396274', { roughness: 0.32, metalness: 0.6 });
    ctx.box(0, s.y1 - 0.025, s.cz + s.d / 2 - 0.03, s.w, 0.028, 0.06, '#396274', { roughness: 0.32, metalness: 0.6 });
    ctx.box(-s.w / 2 + 0.03, s.y1 - 0.025, s.cz, 0.06, 0.028, s.d, '#396274', { roughness: 0.32, metalness: 0.6 });
    ctx.box(s.w / 2 - 0.03, s.y1 - 0.025, s.cz, 0.06, 0.028, s.d, '#396274', { roughness: 0.32, metalness: 0.6 });
  }

  const Y_BASE = 0.96;
  const Y_MID = 2.6;
  const Y_TOP = 4.2;

  // 3b. Lower Front Octagonal Operator Pit (z in [-15, -7], deck at y = 0.96 -> 1.0)
  ctx.box(0, Y_BASE, -10.7, 13.8, 0.04, 6.8, '#172b38', { solid: true, roughness: 0.42, metalness: 0.48 });
  const Y_PIT = 1.0;

  // Iconic dark-navy rimmed octagonal horseshoe console parapet around the lower pit
  // Front wall (z = -13.6)
  ctx.box(0, Y_PIT, -13.5, 9.2, 0.86, 0.56, '#294654', { solid: true, roughness: 0.45, metalness: 0.48 });
  ctx.box(0, Y_PIT + 0.86, -13.5, 9.4, 0.22, 0.66, '#0d1f36', { solid: true, roughness: 0.35, metalness: 0.55 });
  // Angled octagonal front-left & front-right chamfer walls (visual + collision)
  for (const side of [-1, 1]) {
    const chx = side * 5.65;
    const chz = -12.35;
    const lowerChamfer = new THREE.Mesh(ctx.cube, ctx.mat('#294654', { roughness: 0.45, metalness: 0.48 }));
    lowerChamfer.position.set(chx, Y_PIT + 0.43, chz);
    lowerChamfer.scale.set(0.56, 0.86, 3.15);
    lowerChamfer.rotation.y = side * 0.78;
    ctx.root.add(lowerChamfer);

    const navyRim = new THREE.Mesh(ctx.cube, ctx.mat('#0d1f36', { roughness: 0.35, metalness: 0.55 }));
    navyRim.position.set(chx, Y_PIT + 0.97, chz);
    navyRim.scale.set(0.66, 0.22, 3.25);
    navyRim.rotation.y = side * 0.78;
    ctx.root.add(navyRim);

    ctx.collision.add({ x: chx, y: Y_PIT, z: chz, w: 1.5, h: 1.08, d: 1.5 });

    // Side parapet arms returning south to z = -7.6 (leaving wide rear entrance x in [-2.6, 2.6] open)
    ctx.box(side * 6.55, Y_PIT, -9.55, 0.56, 0.86, 3.8, '#294654', { solid: true, roughness: 0.45, metalness: 0.48 });
    ctx.box(side * 6.55, Y_PIT + 0.86, -9.55, 0.66, 0.22, 3.9, '#0d1f36', { solid: true, roughness: 0.35, metalness: 0.55 });

    // Rear-return wings flanking the pit doorway
    ctx.box(side * 4.65, Y_PIT, -7.85, 3.4, 0.86, 0.48, '#233d4a', { solid: true, roughness: 0.48, metalness: 0.45 });
    ctx.box(side * 4.65, Y_PIT + 0.86, -7.85, 3.5, 0.18, 0.56, '#0d1f36', { roughness: 0.35, metalness: 0.55 });
  }

  // 3 Angled Operator Consoles & High-Back Operator Chairs inside the Lower Pit
  // Center front interactive mission terminal (single-player mission assignment)
  ctx.consoleDesk(0, Y_PIT, -12.35, 0, {
    name: '單人作戰任務指派終端',
    kind: 'missions',
    text: '從司令本部直接調度三門市緊急出擊與個人作戰任務。',
    color: '#1b3444',
    accent: '#62f2ff',
  });
  ctx.seat(0, Y_PIT, -10.75, Math.PI, {
    name: '前排中央操作員席',
    color: '#203747',
    backColor: '#12222e',
    width: 0.96,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.25 },
  });

  // Left & Right angled operator pods inside the horseshoe
  for (const side of [-1, 1]) {
    const yawDesk = -side * 0.38;
    const dx = side * 3.75;
    const dz = -11.45;
    const pod = new THREE.Group();
    pod.position.set(dx, Y_PIT, dz);
    pod.rotation.y = yawDesk;
    ctx.root.add(pod);

    const deskBody = new THREE.Mesh(ctx.cube, ctx.mat('#1d3645', { roughness: 0.5, metalness: 0.42 }));
    deskBody.position.set(0, 0.48, 0);
    deskBody.scale.set(2.2, 0.96, 0.85);
    pod.add(deskBody);

    const deskTop = new THREE.Mesh(ctx.cube, ctx.mat('#102330', { roughness: 0.38, metalness: 0.55 }));
    deskTop.position.set(0, 0.99, 0.05);
    deskTop.scale.set(2.26, 0.06, 0.92);
    pod.add(deskTop);

    for (const mx of [-0.54, 0.54]) {
      const bezel = new THREE.Mesh(ctx.cube, ctx.mat('#0d1c28', { roughness: 0.4, metalness: 0.5 }));
      bezel.position.set(mx, 1.24, -0.14);
      bezel.rotation.x = -0.26;
      bezel.scale.set(0.92, 0.46, 0.08);
      pod.add(bezel);
      const glow = new THREE.Mesh(ctx.cube, ctx.mat('#5ef0ff', { basic: true }));
      glow.position.set(mx, 1.24, -0.09);
      glow.rotation.x = -0.26;
      glow.scale.set(0.82, 0.36, 0.03);
      pod.add(glow);
    }
    ctx.collision.add({ x: dx, y: Y_PIT, z: dz, w: 2.1, h: 1.45, d: 1.1 });

    ctx.seat(side * 3.2, Y_PIT, -10.1, Math.PI + yawDesk, {
      name: side < 0 ? '前排左側通訊操作席' : '前排右側雷達操作席',
      color: '#203747',
      backColor: '#12222e',
      width: 0.92,
      depth: 0.76,
      exitOffset: { x: 0, z: -1.2 },
    });
  }

  // 3c. Parallel Angled Steel Balustrade Staircases (y = 0.96 -> 2.60 -> 4.20)
  // Flight A: Lower deck (y=0.96) -> Mid tier (y=2.60), z = -7.4 -> -4.0, at x = -6.6 and x = +6.6
  for (const sx of [-6.6, 6.6]) {
    ctx.stairs({
      x: sx,
      y0: Y_BASE,
      z: -7.4,
      width: 2.3,
      rise: Y_MID - Y_BASE,
      run: 3.4,
      dirX: 0,
      dirZ: 1,
      color: '#1f3643',
      treadColor: '#375866',
      stringerColor: '#2f4b56',
      rails: false,
    });
    // Iconic thick sloped metallic balustrade walls flanking each flight
    addSlopedBalustrade(ctx, { x: sx - 1.38, y0: Y_BASE, z0: -7.4, rise: Y_MID - Y_BASE, run: 3.4 });
    addSlopedBalustrade(ctx, { x: sx + 1.38, y0: Y_BASE, z0: -7.4, rise: Y_MID - Y_BASE, run: 3.4 });
  }

  // Central auxiliary front stair between the lower pit exit and mid-tier front fascia (for easy center climb too!)
  ctx.stairs({
    x: 0,
    y0: Y_BASE,
    z: -7.2,
    width: 2.4,
    rise: Y_MID - Y_BASE,
    run: 3.2,
    dirX: 0,
    dirZ: 1,
    color: '#1f3643',
    treadColor: '#375866',
    stringerColor: '#2f4b56',
    rails: false,
  });

  // 3d. Mid-Tier Operator Deck (y = 2.6, z in [-4.0, 2.2])
  // Solid deck platform rising cleanly from Y_BASE to Y_MID
  ctx.box(0, Y_BASE, -0.9, 19.2, Y_MID - Y_BASE, 6.2, '#1d3442', { solid: true, roughness: 0.45, metalness: 0.45 });
  // Front-tier armored fascia panels flanking the central stair
  for (const side of [-1, 1]) {
    ctx.box(side * 3.25, Y_MID, -3.85, 3.7, 1.05, 0.36, '#274351', { solid: true, roughness: 0.44, metalness: 0.5 });
    ctx.box(side * 3.25, Y_MID + 1.05, -3.85, 3.75, 0.12, 0.42, '#416878', { roughness: 0.32, metalness: 0.6 });
  }

  // Mid-Tier Individual High-Partition Operator Desk Booths (4 booths facing north toward giant screen)
  const midBoothXs = [-3.9, -2.05, 2.05, 3.9];
  for (let i = 0; i < midBoothXs.length; i++) {
    const bx = midBoothXs[i];
    // High angular partition side walls framing each desk booth (matching 指揮室.jpg)
    ctx.box(bx - 0.86, Y_MID, -2.55, 0.18, 1.32, 1.95, '#26414f', { solid: true, roughness: 0.46, metalness: 0.48 });
    ctx.box(bx + 0.86, Y_MID, -2.55, 0.18, 1.32, 1.95, '#26414f', { solid: true, roughness: 0.46, metalness: 0.48 });
    // Desk body & angled tactical monitors
    ctx.box(bx, Y_MID, -3.05, 1.54, 0.92, 0.88, '#1a303e', { solid: true, roughness: 0.48, metalness: 0.44 });
    ctx.box(bx, Y_MID + 0.92, -3.02, 1.56, 0.06, 0.92, '#0e1e29', { roughness: 0.38, metalness: 0.55 });
    // Angled monitor bezel + pale-cyan glow facing +Z (toward seated operator)
    const mon = new THREE.Mesh(ctx.cube, ctx.mat('#0c1b26', { roughness: 0.4, metalness: 0.55 }));
    mon.position.set(bx, Y_MID + 1.18, -3.22);
    mon.rotation.x = -0.25;
    mon.scale.set(1.26, 0.44, 0.08);
    ctx.root.add(mon);
    const monGlow = new THREE.Mesh(ctx.cube, ctx.mat('#62ecfa', { basic: true }));
    monGlow.position.set(bx, Y_MID + 1.18, -3.17);
    monGlow.rotation.x = -0.25;
    monGlow.scale.set(1.14, 0.34, 0.03);
    ctx.root.add(monGlow);

    // High-back angular operator chair facing north (-Z)
    ctx.seat(bx, Y_MID, -1.75, Math.PI, {
      name: `中層戰術管制席 ${i + 1}`,
      color: '#1f3646',
      backColor: '#12222d',
      width: 0.88,
      depth: 0.74,
      exitOffset: { x: 0, z: -1.15 },
    });
  }

  // Outer low guard walls on the mid-tier side wings (x = ±9.4, z = -3.8..0.8)
  for (const side of [-1, 1]) {
    ctx.box(side * 9.4, Y_MID, -1.5, 0.36, 1.05, 4.6, '#284452', { solid: true, roughness: 0.45, metalness: 0.48 });
    ctx.box(side * 9.4, Y_MID + 1.05, -1.5, 0.42, 0.1, 4.7, '#41697a', { roughness: 0.35, metalness: 0.58 });
  }

  // Flight B: Mid tier (y=2.60) -> Top commander platform (y=4.20), z = 0.8 -> 4.0, at x = -6.6 and x = +6.6
  for (const sx of [-6.6, 6.6]) {
    ctx.stairs({
      x: sx,
      y0: Y_MID,
      z: 0.8,
      width: 2.3,
      rise: Y_TOP - Y_MID,
      run: 3.2,
      dirX: 0,
      dirZ: 1,
      color: '#1f3643',
      treadColor: '#375866',
      stringerColor: '#2f4b56',
      rails: false,
    });
    // Iconic thick sloped metallic balustrades continuing the dramatic parallel rhythm
    addSlopedBalustrade(ctx, { x: sx - 1.38, y0: Y_MID, z0: 0.8, rise: Y_TOP - Y_MID, run: 3.2 });
    addSlopedBalustrade(ctx, { x: sx + 1.38, y0: Y_MID, z0: 0.8, rise: Y_TOP - Y_MID, run: 3.2 });
  }

  // 3e. Top Commander Platform (y = 4.2, z in [3.0, 9.0])
  // Solid substructure supporting the elevated command deck
  ctx.box(0, Y_BASE, 6.5, 19.2, Y_TOP - Y_BASE, 5.0, '#1a2f3c', { solid: true, roughness: 0.46, metalness: 0.45 });
  ctx.box(0, Y_BASE, 3.5, 10.2, Y_TOP - Y_BASE, 1.2, '#1a2f3c', { solid: true, roughness: 0.46, metalness: 0.45 });

  // Front armored overlook parapet along z = 3.05 (x in [-5.1, 5.1])
  ctx.box(0, Y_TOP, 3.05, 10.2, 1.02, 0.38, '#284452', { solid: true, roughness: 0.44, metalness: 0.5 });
  ctx.box(0, Y_TOP + 1.02, 3.05, 10.3, 0.12, 0.46, '#487487', { roughness: 0.32, metalness: 0.6 });
  ctx.box(0, Y_TOP + 0.72, 2.84, 9.8, 0.06, 0.05, '#55e9ed', { basic: true });

  // Side & rear protective parapets around the top commander deck
  for (const side of [-1, 1]) {
    ctx.box(side * 9.4, Y_TOP, 6.5, 0.36, 1.08, 5.0, '#284452', { solid: true, roughness: 0.45, metalness: 0.48 });
    ctx.box(side * 9.4, Y_TOP + 1.08, 6.5, 0.42, 0.1, 5.1, '#446d7e', { roughness: 0.34, metalness: 0.58 });
  }
  ctx.box(0, Y_TOP, 8.85, 19.0, 1.12, 0.38, '#233b48', { solid: true, roughness: 0.46, metalness: 0.48 });
  ctx.box(0, Y_TOP + 1.12, 8.85, 19.1, 0.1, 0.44, '#416878', { roughness: 0.35, metalness: 0.58 });

  // Supreme Commander Console & High-Back Commander Chair overlooking the hall
  ctx.box(0, Y_TOP, 4.45, 3.8, 1.0, 0.95, '#172b38', { solid: true, roughness: 0.44, metalness: 0.5 });
  ctx.box(0, Y_TOP + 1.0, 4.45, 3.9, 0.08, 1.02, '#0c1b27', { roughness: 0.32, metalness: 0.62 });
  for (const cx of [-1.15, 0, 1.15]) {
    const cBezel = new THREE.Mesh(ctx.cube, ctx.mat('#0a1824', { roughness: 0.38, metalness: 0.55 }));
    cBezel.position.set(cx, Y_TOP + 1.28, 4.24);
    cBezel.rotation.x = -0.28;
    cBezel.scale.set(1.02, 0.46, 0.08);
    ctx.root.add(cBezel);
    const cGlow = new THREE.Mesh(ctx.cube, ctx.mat('#6cf4ff', { basic: true }));
    cGlow.position.set(cx, Y_TOP + 1.28, 4.29);
    cGlow.rotation.x = -0.28;
    cGlow.scale.set(0.92, 0.36, 0.03);
    ctx.root.add(cGlow);
  }

  ctx.seat(0, Y_TOP, 6.25, Math.PI, {
    name: '最高指揮官座席',
    color: '#1b3140',
    backColor: '#0e1d29',
    width: 1.18,
    depth: 0.84,
    exitOffset: { x: 0, z: -1.25 },
  });
  // Sculptural tall command-chair headrest crown (non-colliding visual detail)
  ctx.box(0, Y_TOP + 0.92, 6.62, 0.78, 0.52, 0.14, '#0f202c', { roughness: 0.5, metalness: 0.42 });
  ctx.box(0, Y_TOP + 1.44, 6.62, 0.58, 0.18, 0.14, '#2d5061', { roughness: 0.4, metalness: 0.52 });

  // Interactive Mikado City Defense Radar Terminal on the commander platform
  ctx.consoleDesk(-3.4, Y_TOP, 4.55, 0.25, {
    name: '三門市防禦雷達終端',
    kind: 'radar',
    text: '監控三門市警戒區域、近界民門出現座標與全城三離子反應。',
    color: '#183040',
    accent: '#4ae6ee',
  });

  // Secondary tactical status terminal on the east flank of the commander platform
  ctx.consoleDesk(3.4, Y_TOP, 4.55, -0.25, {
    name: '設施導覽終端（司令台）',
    kind: 'directory',
    text: '開啟 BORDER 總部各樓層與戰術設施導覽。',
    color: '#183040',
    accent: '#55e9ed',
  });

  // =========================================================================
  // 4. ICONIC TALL STRUCTURAL PILLAR + CIRCULAR BORDER EMBLEM (x=-9.5, z=11.5)
  // =========================================================================
  ctx.box(-9.5, 0, 11.5, 3.1, H, 3.1, '#142735', { solid: true, roughness: 0.54, metalness: 0.46 });
  // Vertical armored chamfer flutes on pillar
  for (const ox of [-1.25, 1.25]) {
    ctx.box(-9.5 + ox, 0, 9.92, 0.52, H, 0.24, '#1b3445', { roughness: 0.46, metalness: 0.52 });
    ctx.box(-9.5 + ox, 0, 13.08, 0.52, H, 0.24, '#1b3445', { roughness: 0.46, metalness: 0.52 });
  }
  ctx.box(-9.5, 0.4, 9.9, 0.12, H - 0.8, 0.08, '#28566b', { roughness: 0.35, metalness: 0.6 });

  // Circular 3D metallic medallion backing + glowing cyan rim behind the iconic BORDER emblem
  const emblemBack = new THREE.Mesh(
    new THREE.CylinderGeometry(2.36, 2.36, 0.16, 36),
    ctx.mat('#102330', { roughness: 0.42, metalness: 0.58 }),
  );
  emblemBack.rotation.x = Math.PI / 2;
  emblemBack.position.set(-9.5, 6.8, 9.9);
  ctx.root.add(emblemBack);

  const emblemRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.34, 0.065, 12, 48),
    ctx.mat('#5ef2ff', { basic: true }),
  );
  emblemRing.position.set(-9.5, 6.8, 9.83);
  ctx.root.add(emblemRing);

  // North/front-facing circular BORDER emblem matching 指揮室.jpg (CircleGeometry faces +Z at rotY=0, so Math.PI faces -Z/north)
  ctx.emblem(-9.5, 6.8, 9.8, 2.2, Math.PI);
  // Twin emblem on south face of pillar so players emerging from elevator immediately see BORDER crest
  ctx.emblem(-9.5, 6.8, 13.12, 2.0, 0);

  // =========================================================================
  // 5. ELEVATOR BAY & FLOOR ENTRYWAY (z = 26, facing north into hall)
  // =========================================================================
  const elevator = ctx.elevatorBay({ x: 0, y: 0, z: 26, facingYaw: 0 });

  // Entryway floor guide strips leading north from elevator to command island
  for (const gx of [-1.75, 1.75]) {
    ctx.box(gx, 0.005, 18.6, 0.12, 0.015, 11.4, '#36a8bc', { basic: true });
  }

  // Entry-level Facility Directory Terminal near the elevator bay
  ctx.consoleDesk(-5.0, 0, 21.8, 0.32, {
    name: '設施導覽終端',
    kind: 'directory',
    text: '查閱 BORDER 總部全設施平面圖、電梯樓層與各處室位置。',
    color: '#193142',
    accent: '#55e9ed',
  });

  // Subtle living ambient pulse on screen bounce light & emblem glow
  ctx.updaters.push((_dt, elapsed) => {
    screenBounceLight.intensity = 2.28 + Math.sin(elapsed * 1.35) * 0.22;
  });

  // Map zones & bounds
  ctx.addZone(-28, 28, -30, 26, '57F 中央指揮室', '#132d3b');
  ctx.addZone(-15, 15, -29.5, -24.5, '巨型戰術主螢幕區', '#2e9eb3');
  ctx.addZone(-7.2, 7.2, -14.5, -7.2, '前排八角操作席', '#1f5366');
  ctx.addZone(-9.6, 9.6, -4.0, 2.6, '中層戰術管制席', '#255f73');
  ctx.addZone(-9.6, 9.6, 2.8, 9.2, '最高總指揮台', '#31768c');

  const mapBounds = { xMin: -30, xMax: 30, zMin: -32, zMax: 32 };
  return ctx.finalize({
    spawn: elevator.spawn,
    extras: { elevatorSpawn: elevator.spawn, elevatorOutside: elevator.outside },
    mapBounds,
  });
}
