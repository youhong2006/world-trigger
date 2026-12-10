import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

function makeBriefingFloorTexture(base = '#152533', seam = '#0d1924', repeatX = 6, repeatY = 6) {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      ctx.strokeStyle = seam;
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
      ctx.strokeStyle = 'rgba(110, 200, 224, 0.11)';
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          ctx.strokeRect(i * cw + 5, j * ch + 5, cw - 10, ch - 10);
        }
      }
    },
    { repeatX, repeatY },
  );
}

function makeHoloWallScreenTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    // Dark slate-green tactical briefing screen (Ch. 41 & Tokyo Tower Museum plate)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#102422');
    grad.addColorStop(0.5, '#152f2c');
    grad.addColorStop(1, '#0d1f1d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle orbital coordinate grid
    ctx.strokeStyle = 'rgba(92, 214, 198, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 48; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, h - 36);
      ctx.stroke();
    }
    for (let y = 48; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(w - 32, y);
      ctx.stroke();
    }

    // Left-center orbital diagram
    const ox = w * 0.36;
    const oy = h * 0.54;
    for (const [rx, ry, rot] of [
      [82, 48, -0.2],
      [138, 76, 0.18],
      [196, 108, -0.14],
      [252, 138, 0.25],
    ]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(94, 232, 224, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Center Earth / Mikado sphere icon
    ctx.fillStyle = 'rgba(85, 233, 237, 0.3)';
    ctx.beginPath();
    ctx.arc(ox, oy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7bf5fa';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Right-hand planet nation telemetry table
    const tx = w * 0.68;
    ctx.fillStyle = 'rgba(18, 52, 50, 0.72)';
    ctx.fillRect(tx, 64, 290, 384);
    ctx.strokeStyle = 'rgba(92, 228, 222, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(tx, 64, 290, 384);

    ctx.fillStyle = '#8ef5ef';
    ctx.font = '700 18px monospace';
    ctx.fillText('NEIGHBORHOOD ORBITS', tx + 18, 98);

    const nations = [
      ['AFTOKRATOR', 'APPROACH: 382d', '#7af2ff'],
      ['GALOPOULA', 'APPROACH: 019d', '#58f0b8'],
      ['ARISTERA', 'APPROACH: 144d', '#ffae66'],
      ['CALVARIA', 'APPROACH: 268d', '#9e9eff'],
      ['LEOFORIO', 'APPROACH: 410d', '#b5f8ff'],
    ];
    ctx.font = '600 15px monospace';
    nations.forEach(([name, status, col], idx) => {
      const y = 148 + idx * 58;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(tx + 24, y - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d7faf7';
      ctx.fillText(name, tx + 42, y);
      ctx.fillStyle = 'rgba(155, 228, 222, 0.78)';
      ctx.font = '500 13px monospace';
      ctx.fillText(status, tx + 42, y + 20);
      ctx.font = '600 15px monospace';
    });

    // Header strip
    ctx.fillStyle = 'rgba(85, 233, 237, 0.16)';
    ctx.fillRect(28, 18, w - 56, 30);
    ctx.fillStyle = '#a4faf6';
    ctx.font = '700 16px monospace';
    ctx.fillText('BORDER HQ 20F // HOLO DISPLAY AUDITORIUM  ·  NEIGHBORHOOD ORBITAL TELEMETRY', 42, 38);
  });
}

function buildAuditoriumNSBank(ctx, { zDir }) {
  // 3 ascending tiers on North (zDir = -1) or South (zDir = +1) facing center pit
  const tierDepth = 2.2;
  const tierRise = 0.66;
  const startZ = zDir * 10.8;
  const seatYaw = zDir < 0 ? 0 : Math.PI;
  const stairXs = [-34.2, -17.8];
  const segments = [
    { xMin: -37.6, xMax: -35.4, benches: false },
    { xMin: -33.0, xMax: -19.0, benches: true },
    { xMin: -16.6, xMax: -14.4, benches: false },
  ];

  // Walkable stairs cutting upward through the 3 tiers
  for (const sx of stairXs) {
    ctx.stairs({
      x: sx,
      y0: 0,
      z: startZ,
      width: 2.2,
      rise: tierRise * 3,
      run: tierDepth * 3,
      dirX: 0,
      dirZ: zDir,
      color: '#2b4254',
      treadColor: '#4a6b82',
      stringerColor: '#365266',
      rails: false,
    });
  }

  for (let t = 0; t < 3; t++) {
    const topY = (t + 1) * tierRise;
    const zNear = startZ + zDir * (t * tierDepth);
    const zFar = startZ + zDir * ((t + 1) * tierDepth);
    const cz = (zNear + zFar) / 2;

    for (const seg of segments) {
      const cx = (seg.xMin + seg.xMax) / 2;
      const w = seg.xMax - seg.xMin;
      // Solid tiered terrace step
      ctx.box(cx, 0, cz, w, topY, tierDepth, '#243a4b', { solid: true, roughness: 0.62, metalness: 0.25 });
      // Crisp light edge nosing along pit-facing front of tier
      ctx.box(cx, topY - 0.03, zNear + zDir * 0.04, w, 0.04, 0.08, '#558099', { roughness: 0.4, metalness: 0.45 });

      // Continuous sleek blue-gray briefing desk ledge along the pit-facing edge of the tier
      const ledgeZ = zNear + zDir * 0.26;
      ctx.box(cx, topY, ledgeZ, w - 0.16, 0.72, 0.36, '#2d485c', { solid: true, roughness: 0.55, metalness: 0.32 });
      ctx.box(cx, topY + 0.72, ledgeZ, w - 0.1, 0.06, 0.44, '#446880', { roughness: 0.42, metalness: 0.42 });

      if (seg.benches) {
        // 3 wide blue-gray auditorium benches across the center section
        const seatZ = zNear + zDir * 1.32;
        for (const bx of [-30.2, -26.0, -21.8]) {
          ctx.seat(bx, topY, seatZ, seatYaw, {
            name: `${zDir < 0 ? '北側' : '南側'}第 ${t + 1} 階講堂席`,
            color: '#38566b',
            backColor: '#253c4d',
            width: 3.4,
            depth: 0.72,
            exitOffset: { x: 0, z: 0.68 },
          });
        }
      } else {
        // Side-wing compact blue-gray auditorium bench
        const seatZ = zNear + zDir * 1.32;
        ctx.box(cx, topY, seatZ, w - 0.36, 0.46, 0.68, '#38566b', { solid: true, roughness: 0.74 });
        ctx.box(cx, topY + 0.46, seatZ + zDir * 0.28, w - 0.36, 0.46, 0.16, '#253c4d', { roughness: 0.72 });
      }
    }
  }
}

function buildAuditoriumEastBank(ctx) {
  // 3 ascending tiers along the East edge (x in [-14.2, -8.6]), split symmetrically around the entry aisle z in [-2.7, 2.7]
  const tierDepth = 5.6 / 3;
  const tierRise = 0.66;
  const startX = -14.2;

  for (const sz of [-3.7, 3.7]) {
    ctx.stairs({
      x: startX,
      y0: 0,
      z: sz,
      width: 1.8,
      rise: tierRise * 3,
      run: 5.6,
      dirX: 1,
      dirZ: 0,
      color: '#2b4254',
      treadColor: '#4a6b82',
      stringerColor: '#365266',
      rails: false,
    });
  }

  for (const side of [-1, 1]) {
    const cz = side * 7.55;
    const bankD = 5.7; // spans z in [4.7, 10.4] and [-10.4, -4.7]
    for (let t = 0; t < 3; t++) {
      const topY = (t + 1) * tierRise;
      const xNear = startX + t * tierDepth;
      const xFar = startX + (t + 1) * tierDepth;
      const cx = (xNear + xFar) / 2;

      ctx.box(cx, 0, cz, tierDepth, topY, bankD, '#243a4b', { solid: true, roughness: 0.62, metalness: 0.25 });
      ctx.box(xNear + 0.04, topY - 0.03, cz, 0.08, 0.04, bankD, '#558099', { roughness: 0.4, metalness: 0.45 });

      // West-facing briefing ledge
      ctx.box(xNear + 0.24, topY, cz, 0.34, 0.72, bankD - 0.16, '#2d485c', { solid: true, roughness: 0.55, metalness: 0.32 });
      ctx.box(xNear + 0.24, topY + 0.72, cz, 0.42, 0.06, bankD - 0.1, '#446880', { roughness: 0.42, metalness: 0.42 });

      // Blue-gray auditorium bench facing west (-X, yaw = -Math.PI / 2)
      ctx.seat(xNear + 1.18, topY, cz, -Math.PI / 2, {
        name: `東側第 ${t + 1} 階講堂席`,
        color: '#38566b',
        backColor: '#253c4d',
        width: 4.5,
        depth: 0.68,
        exitOffset: { x: 0, z: 0.62 },
      });
    }
  }
}

function buildNeighborhoodHologram(ctx) {
  const px = -26;
  const pz = 0;

  // Glowing metallic projector plinth centered in auditorium pit (x = -26, y = 0..0.8, z = 0)
  const plinthMat = ctx.mat('#1f3545', { roughness: 0.38, metalness: 0.62 });
  const rimMat = ctx.mat('#395b70', { roughness: 0.32, metalness: 0.68 });
  const cyanGlowMat = ctx.mat('#58f0ff', { basic: true });

  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.4, 0.28, 8), plinthMat);
  baseStep.position.set(px, 0.14, pz);
  ctx.root.add(baseStep);

  const midStep = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 0.32, 8), rimMat);
  midStep.position.set(px, 0.44, pz);
  ctx.root.add(midStep);

  const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.2, 24), plinthMat);
  topDeck.position.set(px, 0.7, pz);
  ctx.root.add(topDeck);

  // Glowing optical emitter ring & lens at y = 0.8
  const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 12, 40), cyanGlowMat);
  emitterRing.rotation.x = Math.PI / 2;
  emitterRing.position.set(px, 0.82, pz);
  ctx.root.add(emitterRing);

  const emitterLens = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), ctx.mat('#84f7ff', { basic: true, transparent: true, opacity: 0.85 }));
  emitterLens.rotation.x = -Math.PI / 2;
  emitterLens.position.set(px, 0.815, pz);
  ctx.root.add(emitterLens);

  // Solid collision for plinth base
  ctx.collision.add({ x: px, y: 0, z: pz, w: 4.8, h: 0.85, d: 4.8 });

  // Soft cyan hologram illumination light
  const holoLight = new THREE.PointLight('#4de8ff', 1.9, 30, 1.5);
  holoLight.position.set(px, 4.1, pz);
  ctx.scene.add(holoLight);

  // Toggleable 3D Neighborhood Planetary Orbit Hologram Group
  const holoGroup = new THREE.Group();
  holoGroup.name = 'Neighborhood Planetary Orbit Hologram';
  holoGroup.position.set(px, 4.1, pz);
  ctx.root.add(holoGroup);

  // Upward translucent holographic projection cone from plinth (y = 0.8 -> 4.1 => local y = -3.3 -> 0)
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 1.25, 3.25, 28, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#4de8ff',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  beam.position.set(0, -1.65, 0);
  holoGroup.add(beam);

  // Glowing wireframe Earth / Mikado core
  const earthCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 24, 18),
    new THREE.MeshBasicMaterial({
      color: '#29c8e8',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  holoGroup.add(earthCore);

  const earthWire = new THREE.Mesh(
    new THREE.SphereGeometry(1.03, 18, 12),
    new THREE.MeshBasicMaterial({
      color: '#96f9ff',
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    }),
  );
  holoGroup.add(earthWire);

  const earthEquator = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.024, 8, 56),
    new THREE.MeshBasicMaterial({ color: '#b5fbff', transparent: true, opacity: 0.78, toneMapped: false }),
  );
  earthEquator.rotation.x = Math.PI / 2;
  holoGroup.add(earthEquator);

  // 4 Tilted Translucent Cyan Orbital Rings
  const orbitConfigs = [
    { radius: 2.35, tiltX: 0.24, tiltZ: -0.18, color: '#6ef2ff', opacity: 0.78 },
    { radius: 3.35, tiltX: -0.32, tiltZ: 0.22, color: '#47daf0', opacity: 0.72 },
    { radius: 4.38, tiltX: 0.19, tiltZ: 0.34, color: '#82f7ff', opacity: 0.68 },
    { radius: 5.45, tiltX: -0.26, tiltZ: -0.28, color: '#55e9ed', opacity: 0.64 },
  ];

  const orbitPlanes = orbitConfigs.map((cfg) => {
    const plane = new THREE.Group();
    plane.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    holoGroup.add(plane);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius, 0.032, 10, 84),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        toneMapped: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    plane.add(ring);
    return plane;
  });

  // 5 Glowing Orbiting Neighbor Planet Nations
  const nationConfigs = [
    { name: 'Aftokrator', orbitIdx: 3, radius: 5.45, size: 0.44, color: '#7cf4ff', ringColor: '#ffd97a', phase: 0.4, speed: 0.16 },
    { name: 'Galopoula', orbitIdx: 2, radius: 4.38, size: 0.31, color: '#58f0b8', ringColor: null, phase: 2.1, speed: 0.24 },
    { name: 'Aristera', orbitIdx: 1, radius: 3.35, size: 0.28, color: '#ffae66', ringColor: null, phase: 4.0, speed: 0.31 },
    { name: 'Calvaria', orbitIdx: 0, radius: 2.35, size: 0.23, color: '#9e9eff', ringColor: null, phase: 1.2, speed: 0.42 },
    { name: 'Leoforio', orbitIdx: 2, radius: 4.38, size: 0.29, color: '#bffaff', ringColor: '#76e8ff', phase: 5.15, speed: 0.21 },
  ];

  const orbiters = nationConfigs.map((n) => {
    const pivot = new THREE.Group();
    pivot.rotation.y = n.phase;
    orbitPlanes[n.orbitIdx].add(pivot);

    const nationGroup = new THREE.Group();
    nationGroup.position.set(n.radius, 0, 0);
    pivot.add(nationGroup);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(n.size, 18, 14),
      new THREE.MeshBasicMaterial({ color: n.color, transparent: true, opacity: 0.88, toneMapped: false }),
    );
    nationGroup.add(core);

    const wireShell = new THREE.Mesh(
      new THREE.SphereGeometry(n.size * 1.2, 12, 8),
      new THREE.MeshBasicMaterial({
        color: '#d8ffff',
        wireframe: true,
        transparent: true,
        opacity: 0.45,
        toneMapped: false,
      }),
    );
    nationGroup.add(wireShell);

    if (n.ringColor) {
      const satRing = new THREE.Mesh(
        new THREE.TorusGeometry(n.size * 1.65, 0.022, 8, 32),
        new THREE.MeshBasicMaterial({ color: n.ringColor, transparent: true, opacity: 0.82, toneMapped: false }),
      );
      satRing.rotation.set(Math.PI * 0.38, 0.2, 0);
      nationGroup.add(satRing);
    }

    return { pivot, mesh: nationGroup, phase: n.phase, speed: n.speed };
  });

  // Smooth slow orbital animation driven via ctx.updaters
  ctx.updaters.push((dt, elapsed) => {
    holoLight.intensity = holoGroup.visible ? 1.85 + Math.sin(elapsed * 2.0) * 0.2 : 0.25;
    if (!holoGroup.visible) return;
    earthCore.rotation.y += dt * 0.25;
    earthWire.rotation.y -= dt * 0.14;
    earthEquator.rotation.z = elapsed * 0.35;
    for (const orb of orbiters) {
      orb.pivot.rotation.y = orb.phase + elapsed * orb.speed;
      orb.mesh.rotation.y += dt * 0.55;
    }
  });

  ctx.projections.push({ id: 'neighborhood-holo', x: px, y: 0.8, z: pz, group: holoGroup });
  return holoGroup;
}

export function buildBriefingFloor() {
  const ctx = createFloorContext({
    floorId: '20F',
    bg: '#0c1a27',
    fog: ['#102232', 95, 240],
    ambientColor: '#b7e3f5',
    ambientGround: '#1a2f3d',
    ambientIntensity: 1.45,
    keyColor: '#ddf6ff',
    keyIntensity: 1.15,
    keyPos: [20, 40, 20],
    fillColor: '#69c4de',
    fillIntensity: 0.7,
    fillPos: [-30, 30, -20],
  });

  const H_VEST = 7;
  const H_EXEC = 9;
  const H_HOLO = 11;

  // =========================================================================
  // 1. CENTRAL SLEEK BORDER VESTIBULE (x in [-8, 8], z in [-12, 12], H = 7m)
  // =========================================================================
  const vestFloorTex = makeBriefingFloorTexture('#1a2c3b', '#10202d', 4, 5);
  ctx.box(0, -0.35, 0, 16, 0.35, 24, '#1a2c3b', { map: vestFloorTex, solid: true, roughness: 0.42, metalness: 0.36 });
  ctx.box(0, H_VEST, 0, 16.4, 0.45, 24.4, '#112230', { solid: true, roughness: 0.65 });

  // Recessed ceiling light panels in vestibule
  for (const lz of [-6.5, 0, 6.5]) {
    ctx.box(0, H_VEST - 0.04, lz, 9.5, 0.05, 1.35, '#bdf4ff', { basic: true });
  }
  // Subtle directional floor guide strips leading East & West from elevator
  ctx.box(0, 0.006, 0, 14.8, 0.014, 0.14, '#4dc9e6', { basic: true });
  ctx.box(0, 0.006, 4.8, 0.14, 0.014, 9.6, '#4dc9e6', { basic: true });

  // North vestibule feature wall (z = -12.25) with modular BORDER paneling & emblem
  const vestPanelTex = makePanelTexture({
    base: '#203747',
    seam: '#132431',
    cols: 6,
    rows: 3,
    bandY: 0.74,
    bandH: 0.07,
    bandColor: '#122230',
  });
  ctx.box(0, 0, -12.25, 16.6, H_VEST, 0.5, '#203747', { map: vestPanelTex, solid: true, roughness: 0.58, metalness: 0.32 });
  ctx.emblem(0, 3.65, -11.94, 1.45, 0);
  ctx.sign(0, 5.75, -11.94, 7.6, 0.95, 0, '20F 幹部決策與戰術簡報層', 'EXECUTIVE MEETING ROOM  ·  HOLO DISPLAY AUDITORIUM', '#4dc9e6', '#0d2030');

  // South vestibule wall split around elevator bay (x in [-2.3, 2.3], y in [0, 3.6])
  ctx.box(-5.3, 0, 12.25, 6.0, H_VEST, 0.5, '#1d3242', { solid: true, roughness: 0.6 });
  ctx.box(5.3, 0, 12.25, 6.0, H_VEST, 0.5, '#1d3242', { solid: true, roughness: 0.6 });
  ctx.box(0, 3.6, 12.25, 5.0, H_VEST - 3.6, 0.5, '#1d3242', { solid: true, roughness: 0.6 });

  const elevator = ctx.elevatorBay({ x: 0, y: 0, z: 12, facingYaw: 0 });

  // Partition walls & automatic sliding doors connecting East Wing (x = 8) & West Wing (x = -8)
  for (const side of [-1, 1]) {
    const wx = side * 8.0;
    // Solid wall north & south of the 3.6 m wide sliding doorway (z in [-1.8, 1.8])
    ctx.box(wx, 0, -6.9, 0.48, H_VEST, 10.2, '#1a3040', { solid: true, roughness: 0.56, metalness: 0.34 });
    ctx.box(wx, 0, 6.9, 0.48, H_VEST, 10.2, '#1a3040', { solid: true, roughness: 0.56, metalness: 0.34 });
    ctx.box(wx, 3.2, 0, 0.48, H_VEST - 3.2, 3.6, '#1a3040', { solid: true, roughness: 0.56, metalness: 0.34 });

    // Metallic doorway portal trim & glowing cyan accent jambs
    for (const jz of [-1.95, 1.95]) {
      ctx.box(wx, 0, jz, 0.64, 3.45, 0.3, '#10212e', { solid: true, roughness: 0.45, metalness: 0.5 });
      ctx.box(wx - side * 0.33, 0.25, jz, 0.05, 2.95, 0.08, '#55e9ed', { basic: true });
    }
    ctx.box(wx, 3.22, 0, 0.68, 0.35, 4.2, '#10212e', { roughness: 0.45, metalness: 0.5 });
  }

  ctx.slidingDoor({
    x: 8.0,
    y: 0,
    z: 0,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '幹部會議室自動門',
    color: '#1d3647',
    accent: '#55e9ed',
  });
  ctx.sign(7.68, 4.25, 0, 4.4, 0.9, -Math.PI / 2, '幹部會議室', 'EXECUTIVE MEETING ROOM  →', '#55e9ed', '#0d2030');

  ctx.slidingDoor({
    x: -8.0,
    y: 0,
    z: 0,
    w: 3.6,
    h: 3.2,
    axis: { x: 0, z: 1 },
    name: '立體投影大會議廳自動門',
    color: '#1d3647',
    accent: '#4dc9e6',
  });
  ctx.sign(-7.68, 4.25, 0, 4.4, 0.9, Math.PI / 2, '立體投影大會議廳', '←  HOLO DISPLAY AUDITORIUM', '#4dc9e6', '#0d2030');

  // =========================================================================
  // 2. EAST WING: EXECUTIVE MEETING ROOM (x in [8, 38], z in [-14, 14], H = 9m)
  //    Exact replica of S1E16 (3920/story_img_2.jpg & story_img_3.jpg)
  // =========================================================================
  const execFloorTex = makeBriefingFloorTexture('#142430', '#0c1821', 7, 6);
  ctx.box(23, -0.35, 0, 30, 0.35, 28, '#142430', { map: execFloorTex, solid: true, roughness: 0.38, metalness: 0.38 });
  ctx.box(23, H_EXEC, 0, 30.6, 0.5, 28.6, '#0f1f2b', { solid: true, roughness: 0.65 });

  // Outer perimeter walls of Executive Meeting Room (#182d3a dark slate-teal formal chamber)
  ctx.box(23, 0, -14.3, 30.6, H_EXEC, 0.6, '#182d3a', { solid: true, roughness: 0.62, metalness: 0.28 });
  ctx.box(23, 0, 14.3, 30.6, H_EXEC, 0.6, '#182d3a', { solid: true, roughness: 0.62, metalness: 0.28 });
  ctx.box(38.3, 0, 0, 0.6, H_EXEC, 29.2, '#152835', { solid: true, roughness: 0.62, metalness: 0.3 });
  // Close East Wing west wall extensions beyond the vestibule (z in [-14,-12], [12,14], and y in [7,9])
  ctx.box(8.0, 0, -13.0, 0.48, H_EXEC, 2.2, '#182d3a', { solid: true, roughness: 0.62 });
  ctx.box(8.0, 0, 13.0, 0.48, H_EXEC, 2.2, '#182d3a', { solid: true, roughness: 0.62 });
  ctx.box(8.0, H_VEST, 0, 0.48, H_EXEC - H_VEST, 28.4, '#182d3a', { solid: true, roughness: 0.62 });

  // Symmetrical recessed vertical wall coffers & angled light panels along North & South walls
  for (const side of [-1, 1]) {
    const wz = side * 13.85;
    // Lower dark dado rail & baseboard
    ctx.box(23, 0, wz, 29.2, 1.05, 0.35, '#11222e', { roughness: 0.55, metalness: 0.38 });
    ctx.box(23, 1.05, wz - side * 0.08, 29.2, 0.14, 0.42, '#284557', { roughness: 0.42, metalness: 0.5 });

    // Vertical pilasters creating deep recessed vertical wall coffers
    for (let px = 11.2; px <= 35.2; px += 3.4) {
      ctx.box(px, 0, wz - side * 0.16, 0.72, H_EXEC, 0.68, '#1e3645', { solid: true, roughness: 0.54, metalness: 0.36 });
      // Dark recessed inner coffer shadow panel between pilasters
      if (px + 3.4 <= 35.6) {
        const bx = px + 1.7;
        ctx.box(bx, 1.2, wz + side * 0.08, 2.55, 6.2, 0.14, '#10212c', { roughness: 0.68, metalness: 0.25 });
        // Angled upper cornice light panel glowing cool cyan-white
        const panel = new THREE.Mesh(ctx.cube, ctx.mat('#a8f0fa', { basic: true }));
        panel.position.set(bx, 8.15, wz - side * 0.38);
        panel.scale.set(2.35, 0.72, 0.1);
        panel.rotation.x = side * 0.48;
        ctx.root.add(panel);
      }
    }
  }

  // Ceiling transverse ribs & parallel recessed light coves above the long conference table
  for (let rx = 12; rx <= 34; rx += 5.5) {
    ctx.box(rx, H_EXEC - 0.45, 0, 0.65, 0.45, 27.6, '#11222f', { roughness: 0.6, metalness: 0.38 });
  }
  for (const lz of [-2.8, 2.8]) {
    ctx.box(23, H_EXEC - 0.06, lz, 18.5, 0.06, 0.42, '#b6f2fa', { basic: true });
  }

  // Far East Head (x = 34..38): wide central dark structural pillar + prominent circular BORDER emblem
  ctx.box(35.8, 0, 0, 3.2, H_EXEC, 5.6, '#122431', { solid: true, roughness: 0.52, metalness: 0.44 });
  for (const side of [-1, 1]) {
    ctx.box(35.2, 0, side * 3.05, 2.2, H_EXEC, 0.55, '#1a3242', { solid: true, roughness: 0.48, metalness: 0.46 });
    ctx.box(34.18, 0.35, side * 2.86, 0.08, H_EXEC - 0.7, 0.08, '#4dd8e6', { basic: true });
  }

  // Circular 3D medallion backing + glowing cyan rim + BORDER emblem facing west (-X) down the table
  const execEmblemBack = new THREE.Mesh(
    new THREE.CylinderGeometry(2.28, 2.28, 0.14, 36),
    ctx.mat('#0e1f2b', { roughness: 0.42, metalness: 0.58 }),
  );
  execEmblemBack.rotation.z = Math.PI / 2;
  execEmblemBack.position.set(34.14, 5.15, 0);
  ctx.root.add(execEmblemBack);

  const execEmblemRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.24, 0.055, 12, 48),
    ctx.mat('#55e9ed', { basic: true }),
  );
  execEmblemRing.rotation.y = Math.PI / 2;
  execEmblemRing.position.set(34.07, 5.15, 0);
  ctx.root.add(execEmblemRing);

  ctx.emblem(34.05, 5.15, 0, 2.12, -Math.PI / 2);

  // Commander Kido's tall angular dark-navy executive chair directly beneath the BORDER emblem
  ctx.seat(32.55, 0, 0, -Math.PI / 2, {
    name: '城戶司令座席',
    color: '#17283b',
    backColor: '#0e1b29',
    width: 1.18,
    depth: 0.86,
    exitOffset: { x: 1.25, z: 0 },
  });
  // Sculptural tall angular wingback crown & armrests matching S1E16 story_img_3.jpg
  ctx.box(32.92, 0.92, 0, 0.18, 0.92, 1.06, '#0d1a27', { roughness: 0.48, metalness: 0.42 });
  ctx.box(32.86, 1.84, 0, 0.22, 0.22, 0.76, '#233b50', { roughness: 0.4, metalness: 0.5 });
  for (const armZ of [-0.56, 0.56]) {
    ctx.box(32.55, 0.48, armZ, 0.78, 0.22, 0.14, '#152536', { roughness: 0.48, metalness: 0.42 });
  }

  // Ultra-Long Dark-Gray Rectangular Conference Table (length = 16 m, width = 3.8 m)
  // Centered at (23, 0) -> x in [15, 31], z in [-1.9, 1.9], tabletop at y = 0.82
  ctx.box(23, 0.74, 0, 16.0, 0.1, 3.8, '#24313b', { solid: true, roughness: 0.3, metalness: 0.52 });
  ctx.box(23, 0.62, 0, 15.6, 0.12, 3.4, '#15222c', { roughness: 0.45, metalness: 0.45 });
  // Three heavy beveled pedestals supporting the 16 m table
  for (const px of [17.4, 23.0, 28.6]) {
    ctx.box(px, 0, 0, 2.2, 0.64, 1.75, '#121f29', { solid: true, roughness: 0.48, metalness: 0.45 });
  }

  // Signature Recessed Glowing Cyan Rectangular Light Border (#55e9ed) inset near tabletop edge
  const stripY = 0.842;
  ctx.box(23, stripY, -1.58, 15.38, 0.014, 0.09, '#55e9ed', { basic: true });
  ctx.box(23, stripY, 1.58, 15.38, 0.014, 0.09, '#55e9ed', { basic: true });
  ctx.box(15.35, stripY, 0, 0.09, 0.014, 3.24, '#55e9ed', { basic: true });
  ctx.box(30.65, stripY, 0, 0.09, 0.014, 3.24, '#55e9ed', { basic: true });

  // Soft cool cyan light glow radiating from the conference table border
  const tableGlow = new THREE.PointLight('#55e9ed', 1.15, 24, 1.6);
  tableGlow.position.set(23, 2.2, 0);
  ctx.scene.add(tableGlow);

  // 6 Flanking Executive Seats along North & South sides of the 16 m conference table
  const execSeatXs = [16.5, 19.1, 21.7, 24.3, 26.9, 29.5];
  execSeatXs.forEach((sx, idx) => {
    // North side seat facing south (+Z) toward table
    ctx.seat(sx, 0, -2.82, 0, {
      name: `幹部會議席（北 ${idx + 1}）`,
      color: '#1f3445',
      backColor: '#13222f',
      width: 0.94,
      depth: 0.78,
      exitOffset: { x: 0, z: -1.18 },
    });
    // South side seat facing north (-Z) toward table
    ctx.seat(sx, 0, 2.82, Math.PI, {
      name: `幹部會議席（南 ${idx + 1}）`,
      color: '#1f3445',
      backColor: '#13222f',
      width: 0.94,
      depth: 0.78,
      exitOffset: { x: 0, z: -1.18 },
    });
    // Subtle dark tabletop briefing console pads in front of each executive
    ctx.box(sx, 0.84, -1.25, 0.62, 0.03, 0.36, '#101d27', { roughness: 0.38, metalness: 0.55 });
    ctx.box(sx, 0.84, 1.25, 0.62, 0.03, 0.36, '#101d27', { roughness: 0.38, metalness: 0.55 });
  });

  // Interactive Executive Meeting Operations Terminal (kind: 'missions')
  ctx.consoleDesk(11.4, 0, -4.6, 0.45, {
    name: '幹部會議作戰終端',
    kind: 'missions',
    text: '查閱幹部會議核定之緊急作戰指派與單人防衛任務。',
    color: '#193040',
    accent: '#55e9ed',
  });

  // =========================================================================
  // 3. WEST WING: HOLO DISPLAY AUDITORIUM (x in [-44, -8], z in [-18, 18], H = 11m)
  //    Ch. 41 & Tokyo Tower Museum background plate
  // =========================================================================
  const holoFloorTex = makeBriefingFloorTexture('#152533', '#0d1924', 8, 8);
  ctx.box(-26, -0.35, 0, 36, 0.35, 36, '#152533', { map: holoFloorTex, solid: true, roughness: 0.44, metalness: 0.32 });
  ctx.box(-26, H_HOLO, 0, 36.6, 0.5, 36.6, '#0f1e2a', { solid: true, roughness: 0.66 });

  // Circular recessed ceiling halo ring centered directly above the hologram pit
  const ceilingHalo = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.14, 12, 64),
    ctx.mat('#9ef2ff', { basic: true }),
  );
  ceilingHalo.rotation.x = Math.PI / 2;
  ceilingHalo.position.set(-26, H_HOLO - 0.08, 0);
  ctx.root.add(ceilingHalo);

  // Auditorium perimeter walls
  ctx.box(-26, 0, -18.3, 36.6, H_HOLO, 0.6, '#1b3040', { solid: true, roughness: 0.62, metalness: 0.28 });
  ctx.box(-26, 0, 18.3, 36.6, H_HOLO, 0.6, '#1b3040', { solid: true, roughness: 0.62, metalness: 0.28 });
  ctx.box(-44.3, 0, 0, 0.6, H_HOLO, 37.2, '#182c3b', { solid: true, roughness: 0.62, metalness: 0.3 });
  // Close West Wing east wall extensions beyond vestibule (z in [-18,-12], [12,18], and y in [7,11])
  ctx.box(-8.0, 0, -15.0, 0.48, H_HOLO, 6.2, '#1b3040', { solid: true, roughness: 0.62 });
  ctx.box(-8.0, 0, 15.0, 0.48, H_HOLO, 6.2, '#1b3040', { solid: true, roughness: 0.62 });
  ctx.box(-8.0, H_VEST, 0, 0.48, H_HOLO - H_VEST, 36.4, '#1b3040', { solid: true, roughness: 0.62 });

  // Far West Wall (x = -44.0): Large Dark Slate-Green Tactical Screen + Tall Vertical Daylight Windows
  const wallScreenTex = makeHoloWallScreenTexture();
  const wallScreenMat = wallScreenTex
    ? new THREE.MeshBasicMaterial({ map: wallScreenTex, toneMapped: false })
    : ctx.mat('#15332f', { basic: true });
  const wallScreen = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 6.8), wallScreenMat);
  wallScreen.position.set(-43.82, 5.4, 0);
  wallScreen.rotation.y = Math.PI / 2;
  ctx.root.add(wallScreen);
  // Crisp slate bezel framing the dark slate-green screen
  ctx.box(-43.92, 1.85, 0, 0.24, 0.25, 14.5, '#0f202c', { roughness: 0.45, metalness: 0.5 });
  ctx.box(-43.92, 8.8, 0, 0.24, 0.25, 14.5, '#0f202c', { roughness: 0.45, metalness: 0.5 });
  for (const bz of [-7.15, 7.15]) {
    ctx.box(-43.92, 1.85, bz, 0.24, 7.2, 0.28, '#0f202c', { roughness: 0.45, metalness: 0.5 });
  }

  // Tall vertical windows along far west wall flanking the screen with soft daylight panels
  const windowZs = [-15.2, -12.4, -9.6, 9.6, 12.4, 15.2];
  for (const wz of windowZs) {
    // Soft cool daylight luminous window pane
    ctx.box(-43.9, 1.6, wz, 0.14, 7.8, 2.05, '#c2ecf7', { basic: true });
    // Horizontal transoms & vertical mullions
    ctx.box(-43.78, 4.1, wz, 0.2, 0.16, 2.15, '#1b3242', { roughness: 0.48, metalness: 0.45 });
    ctx.box(-43.78, 6.7, wz, 0.2, 0.16, 2.15, '#1b3242', { roughness: 0.48, metalness: 0.45 });
    ctx.box(-43.76, 1.5, wz - 1.12, 0.28, 8.0, 0.22, '#142634', { roughness: 0.5, metalness: 0.45 });
    ctx.box(-43.76, 1.5, wz + 1.12, 0.28, 8.0, 0.22, '#142634', { roughness: 0.5, metalness: 0.45 });
  }

  // Dramatic 3-sided tiered blue-gray auditorium seating (North, South, and East edges facing center pit)
  buildAuditoriumNSBank(ctx, { zDir: -1 });
  buildAuditoriumNSBank(ctx, { zDir: 1 });
  buildAuditoriumEastBank(ctx);

  // Central glowing metallic projector plinth & toggleable 3D Neighborhood Planetary Orbit Hologram
  const holoGroup = buildNeighborhoodHologram(ctx);

  // Interactive Terminals in the Holo Display Auditorium
  ctx.consoleDesk(-20.8, 0, 2.45, 2.4, {
    name: '近界行星軌道全息投影控制終端',
    kind: 'hologram',
    projection: holoGroup,
    text: '切換近界行星軌道三維全息投影（顯示アフトクラトル、ガロプラ等近界國家軌道）。',
    color: '#193242',
    accent: '#4dc9e6',
  });

  ctx.consoleDesk(-20.8, 0, -2.45, 0.74, {
    name: '設施導覽終端',
    kind: 'directory',
    text: '查閱 BORDER 總部全設施平面圖、電梯樓層與各處室位置。',
    color: '#193242',
    accent: '#55e9ed',
  });

  // Map zones & bounds
  ctx.addZone(-8, 8, -12, 12, '20F 中央門廳', '#23475c');
  ctx.addZone(8, 38, -14, 14, '幹部會議室', '#1c3b4d');
  ctx.addZone(-44, -8, -18, 18, '立體投影大會議廳', '#1e4659');
  ctx.addZone(-30, -22, -4, 4, '近界行星全息投影台', '#3ba8bf');

  const mapBounds = { xMin: -46, xMax: 40, zMin: -20, zMax: 18 };
  return ctx.finalize({
    spawn: elevator.spawn,
    extras: { elevatorSpawn: elevator.spawn, elevatorOutside: elevator.outside },
    mapBounds,
  });
}
