import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

export const RANGE_BOUNDS = Object.freeze({
  xMin: -68,
  xMax: 68,
  zMin: -142,
  zMax: 16,
  height: 26,
});

// Low-poly white faceted terrain grid spanning z ∈ [-142, -14], x ∈ [-68, 68].
const TERRAIN_X_MIN = -68;
const TERRAIN_X_MAX = 68;
const TERRAIN_Z_MIN = -142;
const TERRAIN_Z_MAX = -14;
const TERRAIN_COLS = 20;
const TERRAIN_ROWS = 20;
const TERRAIN_DX = (TERRAIN_X_MAX - TERRAIN_X_MIN) / TERRAIN_COLS;
const TERRAIN_DZ = (TERRAIN_Z_MAX - TERRAIN_Z_MIN) / TERRAIN_ROWS;

// Deterministic anisotropic ridge peaks producing crisp angular white hills
// separated by flat pale-ivory valleys, faithful to anime episode 17 / REBOOT ZONE 3.
// Peaks are sculpted so foreground ridges stay low (<= 1.0 m near firing line)
// and stepped hill terraces support all 12 sniper targets with unobstructed sightlines.
const TERRAIN_RIDGES = [
  // Tier 1 subtle stepped spurs supporting near targets (z ≈ -46)
  { cx: -31.5, cz: -46, rx: 12, rz: 10, h: 1.55, angle: 0.22 },
  { cx: -13.5, cz: -46, rx: 11, rz: 9.5, h: 1.35, angle: -0.18 },
  { cx: 13.5, cz: -46, rx: 11.5, rz: 9.5, h: 1.45, angle: 0.16 },
  { cx: 31.5, cz: -46, rx: 12, rz: 10, h: 1.6, angle: -0.24 },

  // Sculpted off-lane foreground & mid-field angular hills (between lanes and on flanks)
  { cx: -53, cz: -38, rx: 16, rz: 13, h: 4.1, angle: 0.34 },
  { cx: 52, cz: -40, rx: 17, rz: 14, h: 4.3, angle: -0.31 },
  { cx: 0, cz: -52, rx: 11, rz: 16, h: 3.3, angle: 0.12 },
  { cx: -46, cz: -62, rx: 14, rz: 15, h: 4.8, angle: -0.28 },
  { cx: 47, cz: -64, rx: 15, rz: 15, h: 4.6, angle: 0.26 },
  { cx: -22.5, cz: -64, rx: 9.5, rz: 13, h: 2.9, angle: 0.2 },
  { cx: 22.5, cz: -66, rx: 9.5, rz: 13, h: 3.0, angle: -0.22 },

  // Tier 2 stepped ridges supporting mid-distance targets (z ≈ -80)
  { cx: -31.5, cz: -80, rx: 13, rz: 11, h: 3.15, angle: -0.16 },
  { cx: -13.5, cz: -80, rx: 12, rz: 10.5, h: 2.85, angle: 0.19 },
  { cx: 13.5, cz: -80, rx: 12, rz: 10.5, h: 2.95, angle: -0.15 },
  { cx: 31.5, cz: -80, rx: 13, rz: 11, h: 3.25, angle: 0.21 },

  // Sweeping mid-far crystalline ridges between lanes & along outer walls
  { cx: -54, cz: -94, rx: 18, rz: 18, h: 6.4, angle: 0.28 },
  { cx: 54, cz: -96, rx: 18, rz: 17, h: 6.2, angle: -0.25 },
  { cx: 0, cz: -94, rx: 12, rz: 17, h: 4.9, angle: -0.14 },
  { cx: -22.5, cz: -98, rx: 10, rz: 14, h: 4.4, angle: 0.18 },
  { cx: 22.5, cz: -98, rx: 10, rz: 14, h: 4.5, angle: -0.19 },

  // Tier 3 elevated hill crests supporting long-range targets (z ≈ -114)
  { cx: -31.5, cz: -114, rx: 14, rz: 12, h: 4.9, angle: 0.14 },
  { cx: -13.5, cz: -114, rx: 13, rz: 11.5, h: 4.6, angle: -0.17 },
  { cx: 13.5, cz: -114, rx: 13, rz: 11.5, h: 4.75, angle: 0.15 },
  { cx: 31.5, cz: -114, rx: 14, rz: 12, h: 5.05, angle: -0.16 },

  // Dramatic tall far-range backdrop peaks (up to ~7.3 m) behind Tier 3
  { cx: -47.6, cz: -129.2, rx: 20, rz: 14, h: 7.45, angle: 0.22 },
  { cx: -13.6, cz: -129.2, rx: 22, rz: 13, h: 6.95, angle: -0.15 },
  { cx: 13.6, cz: -129.2, rx: 21, rz: 13, h: 7.25, angle: 0.18 },
  { cx: 47.6, cz: -129.2, rx: 20, rz: 14, h: 7.5, angle: -0.24 },
];

function rawTerrainY(x, z) {
  if (z >= -20) return 0;
  let h = 0;
  for (let i = 0; i < TERRAIN_RIDGES.length; i++) {
    const r = TERRAIN_RIDGES[i];
    const dx = x - r.cx;
    const dz = z - r.cz;
    const cos = Math.cos(r.angle);
    const sin = Math.sin(r.angle);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const dist = Math.hypot(lx / r.rx, lz / r.rz);
    if (dist < 1) {
      const candidate = r.h * Math.pow(1 - dist, 0.92);
      if (candidate > h) h = candidate;
    }
  }
  // Smooth apron toward firing line so terrain stays <= 1.0 m for z > -26 and 0 at z >= -20.
  if (z > -28) {
    const t = Math.max(0, Math.min(1, (-20 - z) / 8));
    h *= t;
  }
  if (z > -26) h = Math.min(h, 0.85);
  // Gently taper to floor at the far perimeter edges so terrain meets walls cleanly.
  const wallFadeX = Math.max(0, Math.min(1, (68 - Math.abs(x)) / 3.5));
  const wallFadeZ = Math.max(0, Math.min(1, (z - TERRAIN_Z_MIN) / 3.5));
  return h * Math.min(wallFadeX, wallFadeZ);
}

// Precompute exact grid vertex heights so visual triangles and ground/target math match 1:1.
const TERRAIN_HEIGHTS = new Float32Array((TERRAIN_ROWS + 1) * (TERRAIN_COLS + 1));
for (let iz = 0; iz <= TERRAIN_ROWS; iz++) {
  const z = TERRAIN_Z_MIN + iz * TERRAIN_DZ;
  for (let ix = 0; ix <= TERRAIN_COLS; ix++) {
    const x = TERRAIN_X_MIN + ix * TERRAIN_DX;
    TERRAIN_HEIGHTS[iz * (TERRAIN_COLS + 1) + ix] = rawTerrainY(x, z);
  }
}

function vertexHeight(ix, iz) {
  return TERRAIN_HEIGHTS[iz * (TERRAIN_COLS + 1) + ix];
}

// Exact barycentric height lookup on the faceted triangulated mesh.
function terrainHeightAt(x, z) {
  if (z >= TERRAIN_Z_MAX || z < TERRAIN_Z_MIN || x < TERRAIN_X_MIN || x > TERRAIN_X_MAX) return 0;
  const fx = (x - TERRAIN_X_MIN) / TERRAIN_DX;
  const fz = (z - TERRAIN_Z_MIN) / TERRAIN_DZ;
  const ix = Math.max(0, Math.min(TERRAIN_COLS - 1, Math.floor(fx)));
  const iz = Math.max(0, Math.min(TERRAIN_ROWS - 1, Math.floor(fz)));
  const u = Math.max(0, Math.min(1, fx - ix));
  const v = Math.max(0, Math.min(1, fz - iz));
  const h00 = vertexHeight(ix, iz);
  const h10 = vertexHeight(ix + 1, iz);
  const h01 = vertexHeight(ix, iz + 1);
  const h11 = vertexHeight(ix + 1, iz + 1);
  if ((ix + iz) % 2 === 0) {
    // Diagonal v00 -> v11
    if (u >= v) return h00 + u * (h10 - h00) + v * (h11 - h10);
    return h00 + v * (h01 - h00) + u * (h11 - h01);
  }
  // Diagonal v10 -> v01
  if (u + v <= 1) return h00 + u * (h10 - h00) + v * (h01 - h00);
  return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
}

function rangeGroundHeight(x, z) {
  return z < TERRAIN_Z_MAX ? terrainHeightAt(x, z) : 0;
}

// 12 firing booths spaced 9 m apart from x = -49.5 to +49.5.
const BOOTH_CENTERS = Array.from({ length: 12 }, (_, i) => -49.5 + i * 9);

const TARGET_TIERS = [
  { z: -46, distance: 35 },
  { z: -80, distance: 70 },
  { z: -114, distance: 105 },
];

// Assign every single firing booth (#1..#12) its own dedicated target downrange across
// staggered 35 m / 70 m / 105 m depth tiers so no near target ever blocks a far target.
const TARGET_TIER_BY_BOOTH = [
  TARGET_TIERS[2], // Booth 01 (-49.5)
  TARGET_TIERS[0], // Booth 02 (-40.5)
  TARGET_TIERS[1], // Booth 03 (-31.5)
  TARGET_TIERS[2], // Booth 04 (-22.5)
  TARGET_TIERS[0], // Booth 05 (-13.5)
  TARGET_TIERS[1], // Booth 06 (-4.5)
  TARGET_TIERS[1], // Booth 07 (+4.5)
  TARGET_TIERS[0], // Booth 08 (+13.5)
  TARGET_TIERS[2], // Booth 09 (+22.5)
  TARGET_TIERS[1], // Booth 10 (+31.5)
  TARGET_TIERS[0], // Booth 11 (+40.5)
  TARGET_TIERS[2], // Booth 12 (+49.5)
];

export const RANGE_TARGET_MOUNTS = Object.freeze(
  BOOTH_CENTERS.map((x, idx) => {
    const tier = TARGET_TIER_BY_BOOTH[idx];
    const groundY = terrainHeightAt(x, tier.z);
    return Object.freeze({
      x,
      y: Number((groundY + 1.95).toFixed(2)),
      z: tier.z,
      lane: idx + 1,
      distance: tier.distance,
    });
  }),
);

function makeBoothNumberTexture(numStr) {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#313d66';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dce5ec';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#eef5fa';
    ctx.font = '700 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numStr, w / 2, h / 2 + 2);
  });
}

function makeBoothScreenTexture(boothLabel) {
  return makeCanvasTexture(256, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(98, 224, 240, 0.24)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(185, 248, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // Reticle crosshairs
    const cx = w * 0.36;
    const cy = h * 0.54;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy);
    ctx.lineTo(cx + 42, cy);
    ctx.moveTo(cx, cy - 42);
    ctx.lineTo(cx, cy + 42);
    ctx.stroke();
    // Telemetry readouts
    ctx.fillStyle = 'rgba(220, 252, 255, 0.92)';
    ctx.font = '700 22px monospace';
    ctx.fillText(`BAY ${boothLabel}`, w * 0.57, 42);
    ctx.font = '600 15px monospace';
    ctx.fillText('RNG 35/70/105', w * 0.56, 78);
    ctx.fillText('WIND  0.0 m/s', w * 0.56, 106);
    ctx.fillText('TRION  READY', w * 0.56, 134);
  });
}

function makeWallPanelMaterial(ctx, repeatX) {
  const tex = makePanelTexture({
    base: '#d5e0d5',
    seam: '#b5c2b6',
    cols: 16,
    rows: 2,
    bandY: 0.56,
    bandH: 0.045,
    bandColor: '#2c3963',
    rivets: false,
  });
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX, 1);
  }
  return ctx.mat('#d5e0d5', {
    map: tex,
    roughness: 0.84,
    metalness: 0.08,
  });
}

function makeDeckPanelMaterial(ctx, base, seam, repeatX, repeatY, roughness = 0.42, metalness = 0.3) {
  const tex = makePanelTexture({
    base,
    seam,
    cols: 6,
    rows: 4,
    bandY: null,
    rivets: false,
  });
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return ctx.mat(base, { map: tex, roughness, metalness });
}

function buildFacetedTerrain(root) {
  const triCount = TERRAIN_COLS * TERRAIN_ROWS * 2;
  const positions = new Float32Array(triCount * 3 * 3);
  const edgePositions = [];
  const edgeKeys = new Set();

  let ptr = 0;
  function pushVertex(ix, iz) {
    positions[ptr++] = TERRAIN_X_MIN + ix * TERRAIN_DX;
    positions[ptr++] = vertexHeight(ix, iz);
    positions[ptr++] = TERRAIN_Z_MIN + iz * TERRAIN_DZ;
  }

  function pushEdge(ax, az, bx, bz) {
    const k1 = `${ax},${az}:${bx},${bz}`;
    const k2 = `${bx},${bz}:${ax},${az}`;
    if (edgeKeys.has(k1) || edgeKeys.has(k2)) return;
    edgeKeys.add(k1);
    edgePositions.push(
      TERRAIN_X_MIN + ax * TERRAIN_DX,
      vertexHeight(ax, az) + 0.015,
      TERRAIN_Z_MIN + az * TERRAIN_DZ,
      TERRAIN_X_MIN + bx * TERRAIN_DX,
      vertexHeight(bx, bz) + 0.015,
      TERRAIN_Z_MIN + bz * TERRAIN_DZ,
    );
  }

  for (let iz = 0; iz < TERRAIN_ROWS; iz++) {
    for (let ix = 0; ix < TERRAIN_COLS; ix++) {
      if ((ix + iz) % 2 === 0) {
        // Triangle 1: (0,0) -> (0,1) -> (1,1) (+Y normal)
        pushVertex(ix, iz);
        pushVertex(ix, iz + 1);
        pushVertex(ix + 1, iz + 1);
        // Triangle 2: (0,0) -> (1,1) -> (1,0) (+Y normal)
        pushVertex(ix, iz);
        pushVertex(ix + 1, iz + 1);
        pushVertex(ix + 1, iz);

        pushEdge(ix, iz, ix, iz + 1);
        pushEdge(ix, iz + 1, ix + 1, iz + 1);
        pushEdge(ix + 1, iz + 1, ix + 1, iz);
        pushEdge(ix + 1, iz, ix, iz);
        pushEdge(ix, iz, ix + 1, iz + 1);
      } else {
        // Triangle 1: (0,0) -> (0,1) -> (1,0) (+Y normal)
        pushVertex(ix, iz);
        pushVertex(ix, iz + 1);
        pushVertex(ix + 1, iz);
        // Triangle 2: (1,0) -> (0,1) -> (1,1) (+Y normal)
        pushVertex(ix + 1, iz);
        pushVertex(ix, iz + 1);
        pushVertex(ix + 1, iz + 1);

        pushEdge(ix, iz, ix, iz + 1);
        pushEdge(ix, iz + 1, ix + 1, iz + 1);
        pushEdge(ix + 1, iz + 1, ix + 1, iz);
        pushEdge(ix + 1, iz, ix, iz);
        pushEdge(ix + 1, iz, ix, iz + 1);
      }
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: '#e8ebe4',
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.name = '7F Faceted White Hill Terrain';
  root.add(terrainMesh);

  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  const wireMat = new THREE.LineBasicMaterial({
    color: '#9aa59c',
    transparent: true,
    opacity: 0.72,
  });
  const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
  wireMesh.name = '7F Terrain Facet Creases';
  root.add(wireMesh);
}

export function buildRangeFloor() {
  const ctx = createFloorContext({
    floorId: '7F',
    groundHeight: rangeGroundHeight,
    bg: '#cedad0',
    fog: ['#d1ddd3', 150, 340],
    ambientColor: '#f3f9f5',
    ambientGround: '#889990',
    ambientIntensity: 1.75,
    keyColor: '#ffffff',
    keyIntensity: 1.15,
    keyPos: [20, 60, 30],
    fillColor: '#d7e6f0',
    fillIntensity: 0.75,
    fillPos: [-40, 50, -80],
  });

  const { root, box, cube, mat } = ctx;
  const { xMin, xMax, zMin, zMax, height } = RANGE_BOUNDS;
  const hallW = xMax - xMin; // 136 m
  const hallD = zMax - zMin; // 158 m
  const hallCenterZ = (zMin + zMax) / 2; // -63 m

  // 1. Base Floor Slabs (firing deck + under-terrain foundation)
  const firingDeckMat = makeDeckPanelMaterial(ctx, '#bec8cf', '#9aa6af', 14, 3, 0.38, 0.3);
  box(0, -0.35, -5.5, hallW, 0.35, 17, firingDeckMat, { solid: true });
  // Foundation beneath the faceted white hill terrain
  box(0, -0.4, -78, hallW, 0.4, 128, '#e3e7df', { solid: true, roughness: 0.9, metalness: 0.04 });

  // 2. Colossal Pale Sage-Green Modular Walls with Continuous Deep Navy-Purple Band
  const wallNS = makeWallPanelMaterial(ctx, 3.0);
  const wallEW = makeWallPanelMaterial(ctx, 3.5);
  const plainWallMat = mat('#d5e0d5', { roughness: 0.84, metalness: 0.08 });

  // North far wall (z = -142)
  box(0, 0, zMin - 0.5, hallW + 2, height, 1.0, wallNS, { solid: true });
  // West & East side walls (x = ±68)
  box(xMin - 0.5, 0, hallCenterZ, 1.0, height, hallD + 2, wallEW, { solid: true });
  box(xMax + 0.5, 0, hallCenterZ, 1.0, height, hallD + 2, wallEW, { solid: true });

  // South wall (z = +16) split cleanly around the elevator bay opening (x ∈ [-2.3, +2.3], y ∈ [1.6, 5.2])
  const sideWingW = xMax - 2.3; // 65.7 m
  box(-(2.3 + sideWingW / 2), 0, zMax + 0.5, sideWingW, height, 1.0, wallNS, { solid: true });
  box(2.3 + sideWingW / 2, 0, zMax + 0.5, sideWingW, height, 1.0, wallNS, { solid: true });
  // Lower infill beneath elevator cab threshold & upper wall above elevator lintel
  box(0, 0, zMax + 0.5, 4.6, 1.6, 1.0, plainWallMat, { solid: true });
  box(0, 5.2, zMax + 0.5, 4.6, height - 5.2, 1.0, plainWallMat, { solid: true });

  // Iconic continuous 3D deep navy-purple horizontal trim band around all 4 walls
  // Aligned with makePanelTexture bandY=0.56, bandH=0.045 -> y ∈ [10.27, 11.44] on 26 m wall.
  const bandY = 10.27;
  const bandH = 1.17;
  const bandColor = '#2c3963';
  const bandTrim = '#aebdb1';
  // North band
  box(0, bandY, zMin + 0.07, hallW, bandH, 0.14, bandColor, { roughness: 0.58, metalness: 0.22 });
  box(0, bandY + bandH, zMin + 0.08, hallW, 0.07, 0.16, bandTrim, { roughness: 0.6 });
  box(0, bandY - 0.07, zMin + 0.08, hallW, 0.07, 0.16, bandTrim, { roughness: 0.6 });
  // South band (continuous across elevator upper wall)
  box(0, bandY, zMax - 0.07, hallW, bandH, 0.14, bandColor, { roughness: 0.58, metalness: 0.22 });
  box(0, bandY + bandH, zMax - 0.08, hallW, 0.07, 0.16, bandTrim, { roughness: 0.6 });
  box(0, bandY - 0.07, zMax - 0.08, hallW, 0.07, 0.16, bandTrim, { roughness: 0.6 });
  // West & East bands
  for (const side of [-1, 1]) {
    const wx = side * (xMax - 0.07);
    const tx = side * (xMax - 0.08);
    box(wx, bandY, hallCenterZ, 0.14, bandH, hallD, bandColor, { roughness: 0.58, metalness: 0.22 });
    box(tx, bandY + bandH, hallCenterZ, 0.16, 0.07, hallD, bandTrim, { roughness: 0.6 });
    box(tx, bandY - 0.07, hallCenterZ, 0.16, 0.07, hallD, bandTrim, { roughness: 0.6 });
  }

  // Subtle vertical structural pilasters & range distance markers along East & West walls
  for (const tier of TARGET_TIERS) {
    for (const side of [-1, 1]) {
      box(side * (xMax - 0.22), 0, tier.z, 0.44, height, 0.65, '#c2cfc3', { roughness: 0.8 });
      ctx.sign(
        side * (xMax - 0.46),
        bandY + bandH + 1.45,
        tier.z,
        4.2,
        1.15,
        side < 0 ? Math.PI / 2 : -Math.PI / 2,
        `${tier.distance}M LINE`,
        `TARGET TIER`,
        '#6b7bc7',
        '#1c2745',
      );
    }
  }

  // Far north wall range banner & BORDER emblem high above the hills
  ctx.sign(
    0,
    bandY + bandH + 3.2,
    zMin + 0.18,
    24,
    3.6,
    0,
    'BORDER  7F  SNIPER & LIVE FIRE RANGE',
    'LARGE PHYSICAL TERRAIN SIMULATOR  ·  12 FIRING BAYS',
    '#7c8ee0',
    '#1b2542',
  );
  ctx.emblem(-18, bandY + bandH + 3.2, zMin + 0.2, 2.2, 0);
  ctx.emblem(18, bandY + bandH + 3.2, zMin + 0.2, 2.2, 0);

  // 3. Angled Dark Slate-Gray Upper Ceiling Frieze & Luminous Ceiling Skylight Bays (y = 26 m)
  box(0, height, hallCenterZ, hallW + 2, 0.6, hallD + 2, '#cbd6cd', { solid: true, roughness: 0.85 });

  // Angled charcoal-slate perimeter soffit/frieze framing the 26 m ceiling
  const friezeColor = '#46515c';
  const friezeW = 3.4;
  // North & South angled friezes
  box(0, height - 2.35, zMin + 1.15, hallW, 0.45, friezeW, friezeColor, { rotX: 0.62, roughness: 0.72, metalness: 0.2 });
  box(0, height - 2.35, zMax - 1.15, hallW, 0.45, friezeW, friezeColor, { rotX: -0.62, roughness: 0.72, metalness: 0.2 });
  // West & East angled friezes
  box(xMin + 1.15, height - 2.35, hallCenterZ, friezeW, 0.45, hallD, friezeColor, { rotZ: -0.62, roughness: 0.72, metalness: 0.2 });
  box(xMax - 1.15, height - 2.35, hallCenterZ, friezeW, 0.45, hallD, friezeColor, { rotZ: 0.62, roughness: 0.72, metalness: 0.2 });

  // Transverse roof beams & bright luminous fluorescent skylight bays
  for (let z = -126; z <= 6; z += 22) {
    box(0, height - 0.85, z, hallW - 4, 0.85, 0.9, '#6c7a7a', { roughness: 0.68, metalness: 0.25 });
  }
  const lightBayXs = [-40, 0, 40];
  for (let z = -115; z <= -5; z += 22) {
    for (const lx of lightBayXs) {
      box(lx, height - 0.36, z, 24, 0.32, 9.2, '#53606a', { roughness: 0.65, metalness: 0.22 });
      box(lx, height - 0.4, z, 22.4, 0.08, 7.6, '#f6fcf8', { basic: true });
    }
  }

  // 4. Rear Elevated Silver-Gray Promenade (y = 1.6, z ∈ [3, 16]), Elevator & Wide Stairs
  const promenadeMat = makeDeckPanelMaterial(ctx, '#c1cbd2', '#9aa6b0', 14, 3, 0.34, 0.34);
  box(0, 0, 9.5, hallW, 1.6, 13, promenadeMat, { solid: true });
  // Crisp silver-white front nosing trim along promenade edge (z = 3.0)
  box(0, 1.54, 3.04, hallW, 0.08, 0.14, '#e4edf2', { roughness: 0.38, metalness: 0.35 });

  // Walk-in BORDER elevator centered on south wall overlooking the full 150 m white range
  const elevator = ctx.elevatorBay({ x: 0, y: 1.6, z: 16, facingYaw: 0 });

  // Continuous sweeping silver-gray stairs descending from promenade (y = 1.6, z = 3.0) to firing deck (y = 0, z = 0.0)
  ctx.stairs({
    x: 0,
    y0: 0,
    z: 0.0,
    width: 112,
    rise: 1.6,
    run: 3.0,
    dirX: 0,
    dirZ: 1,
    color: '#a7b3bc',
    treadColor: '#d7e0e6',
    stringerColor: '#788692',
    rails: false,
  });

  // Outer promenade corner guardrails & sleek cheek piers flanking the grand staircase
  for (const side of [-1, 1]) {
    box(side * 56.45, 0, 1.5, 0.9, 1.72, 3.2, '#2a335c', { solid: true, roughness: 0.6, metalness: 0.24 });
    box(side * 56.45, 1.72, 1.5, 1.0, 0.07, 3.3, '#e6edf2', { roughness: 0.45, metalness: 0.2 });
    ctx.railing(side * 56.9, 3.1, side * 67.6, 3.1, 1.6, { height: 1.06, color: '#dce6ec' });
  }

  // Observation benches along rear south wall (well clear of the central elevator apron)
  for (const sx of [-24, -16, 16, 24]) {
    ctx.seat(sx, 1.6, 14.3, Math.PI, {
      name: '觀景廊道座椅',
      color: '#344169',
      backColor: '#242d4d',
      width: 2.8,
      depth: 0.78,
      exitOffset: { x: 0, z: 1.3 },
    });
  }

  // 5. 12 Iconic Deep-Indigo White-Rimmed U-Shaped Sunken Shooting Booths (z ∈ [-13, -6])
  const indigoBody = '#232b54';
  const indigoTopInlay = '#343e6b';
  const whiteCap = '#e6edf2';
  const seamSilver = '#a9b8c4';

  // Continuous solid low front firing-line barrier along z = -13.2 (height = 1.05 m)
  // Players shoot cleanly over it from y = 1.65 m without falling off; Grasshopper jumps still clear it.
  box(0, 0, -13.2, hallW, 0.97, 0.76, indigoBody, { solid: true, roughness: 0.62, metalness: 0.2 });
  box(0, 0.97, -13.2, hallW, 0.08, 0.9, whiteCap, { solid: true, roughness: 0.45, metalness: 0.16 });
  box(0, 1.045, -13.2, hallW - 0.6, 0.015, 0.46, indigoTopInlay, { roughness: 0.58, metalness: 0.18 });

  // 13 thick U-shaped divider piers separating the 12 booths (x = -54, -45, ..., +54)
  for (let k = 0; k <= BOOTH_CENTERS.length; k++) {
    const dx = -54 + k * 9;
    // Core indigo waist wall (z = -13.2 to -6.0, length 7.2 m)
    box(dx, 0, -9.6, 1.24, 0.97, 7.2, indigoBody, { solid: true, roughness: 0.62, metalness: 0.2 });
    // Crisp white architectural capping trim
    box(dx, 0.97, -9.6, 1.38, 0.08, 7.34, whiteCap, { solid: true, roughness: 0.45, metalness: 0.16 });
    // Recessed dark-indigo center strip along the top cap (reproduces anime double white border)
    box(dx, 1.045, -9.6, 0.84, 0.016, 6.84, indigoTopInlay, { roughness: 0.58, metalness: 0.18 });
    // Crisp white vertical rear corner edge accents & mid-pier metallic architectural seam
    box(dx - 0.62, 0, -6.02, 0.08, 0.98, 0.1, whiteCap, { roughness: 0.45 });
    box(dx + 0.62, 0, -6.02, 0.08, 0.98, 0.1, whiteCap, { roughness: 0.45 });
    box(dx, 0, -9.6, 1.28, 0.97, 0.07, seamSilver, { roughness: 0.4, metalness: 0.45 });
  }

  // Outer wing curb markers framing the 12-booth array cleanly
  for (const side of [-1, 1]) {
    box(side * 61.3, 0, -9.6, 13.4, 0.02, 7.0, '#aeb9c2', { roughness: 0.55, metalness: 0.25 });
  }

  // Inner sunken-look dark-blue floor pads, booth numbers, and right-front angled personal display screens
  const frameWhiteMat = mat('#e8eff4', { roughness: 0.42, metalness: 0.18 });
  const stanchionMat = mat('#222a40', { roughness: 0.5, metalness: 0.45 });
  const moduleDarkMat = mat('#1d2438', { roughness: 0.48, metalness: 0.4 });

  for (let i = 0; i < BOOTH_CENTERS.length; i++) {
    const bx = BOOTH_CENTERS[i];
    const boothLabel = String(i + 1).padStart(2, '0');

    // Decorative walkable recessed indigo floor pad inside booth (y = 0 walkable, non-solid rims)
    box(bx, 0.002, -9.45, 7.45, 0.014, 6.5, '#e2eaf0', { roughness: 0.52, metalness: 0.18 });
    box(bx, 0.008, -9.45, 6.95, 0.016, 6.0, '#2f3766', { roughness: 0.68, metalness: 0.14 });
    box(bx, 0.014, -9.45, 5.75, 0.014, 4.7, '#252c54', { roughness: 0.72, metalness: 0.12 });
    // Crisp white inner sunken rim accent lines
    box(bx, 0.022, -6.55, 6.95, 0.012, 0.1, '#dbe4ec', { roughness: 0.5 });
    box(bx, 0.022, -12.35, 6.95, 0.012, 0.1, '#dbe4ec', { roughness: 0.5 });

    // Booth number floor plaque behind entrance (z = -5.2)
    const numTex = makeBoothNumberTexture(boothLabel);
    const numMat = numTex
      ? new THREE.MeshBasicMaterial({ map: numTex, toneMapped: false })
      : mat('#313d66', { basic: true });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), numMat);
    plaque.position.set(bx, 0.022, -5.15);
    plaque.rotation.x = -Math.PI / 2;
    root.add(plaque);

    // Personal shooting display screen mounted on the RIGHT-FRONT corner of each booth divider
    // Positioned at x = bx + 4.5 (on top of the right divider pier) & non-solid so it NEVER blocks gun muzzles!
    const screenGroup = new THREE.Group();
    screenGroup.position.set(bx + 4.5, 1.05, -12.88);
    screenGroup.rotation.y = -0.32;
    root.add(screenGroup);

    const foot = new THREE.Mesh(cube, stanchionMat);
    foot.position.set(0, 0.02, 0);
    foot.scale.set(0.22, 0.04, 0.22);
    screenGroup.add(foot);

    const post = new THREE.Mesh(cube, stanchionMat);
    post.position.set(0, 0.19, 0);
    post.scale.set(0.065, 0.34, 0.065);
    screenGroup.add(post);

    const head = new THREE.Group();
    head.position.set(0, 0.62, 0);
    head.rotation.x = -0.14;
    screenGroup.add(head);

    // Open-center crisp white architectural monitor frame (top, bottom, left, right rails)
    const fw = 0.92;
    const fh = 0.6;
    const bt = 0.055;
    const fd = 0.045;
    const topBar = new THREE.Mesh(cube, frameWhiteMat);
    topBar.position.set(0, fh / 2 - bt / 2, 0);
    topBar.scale.set(fw, bt, fd);
    head.add(topBar);

    const botBar = new THREE.Mesh(cube, frameWhiteMat);
    botBar.position.set(0, -fh / 2 + bt / 2, 0);
    botBar.scale.set(fw, bt, fd);
    head.add(botBar);

    const leftBar = new THREE.Mesh(cube, frameWhiteMat);
    leftBar.position.set(-fw / 2 + bt / 2, 0, 0);
    leftBar.scale.set(bt, fh - bt * 2, fd);
    head.add(leftBar);

    const rightBar = new THREE.Mesh(cube, frameWhiteMat);
    rightBar.position.set(fw / 2 - bt / 2, 0, 0);
    rightBar.scale.set(bt, fh - bt * 2, fd);
    head.add(rightBar);

    // Dark side control pod clipped to right edge of monitor frame (visible in anime shot)
    const pod = new THREE.Mesh(cube, moduleDarkMat);
    pod.position.set(fw / 2 - 0.08, -0.08, 0.01);
    pod.scale.set(0.16, 0.26, 0.065);
    head.add(pod);

    // Transparent cyan-tinted personal shooting display pane
    const scrTex = makeBoothScreenTexture(boothLabel);
    const scrMat = scrTex
      ? new THREE.MeshBasicMaterial({
          map: scrTex,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        })
      : mat('#7ce8f5', { basic: true, transparent: true, opacity: 0.36, doubleSide: true });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(fw - bt * 2, fh - bt * 2), scrMat);
    head.add(glass);
  }

  // 6. Pure-White Low-Poly Faceted Geometric Hill Terrain (z ∈ [-142, -14])
  buildFacetedTerrain(root);

  // Sleek low-profile metallic target mount sockets anchored cleanly into the white hills
  for (const mount of RANGE_TARGET_MOUNTS) {
    const gy = terrainHeightAt(mount.x, mount.z);
    box(mount.x, gy - 0.14, mount.z, 1.45, 0.22, 0.85, '#3b4754', { roughness: 0.55, metalness: 0.4 });
    box(mount.x, gy + 0.06, mount.z, 1.12, 0.05, 0.42, '#6b7bc7', { basic: true });
  }

  // 7. Interactive Terminals on the Firing Deck (z = -2, x = ±14, facing +Z toward stairs)
  ctx.consoleDesk(-14, 0, -2, 0, {
    name: '射擊靶位控制與計分終端',
    kind: 'range',
    color: '#232c52',
    accent: '#6b7bc7',
    text: '7F 大型實體射擊訓練場靶位控制系統：重置 12 組白色丘陵靶位並檢視紀錄。',
  });
  ctx.consoleDesk(14, 0, -2, 0, {
    name: '裝備櫃／自由配裝終端',
    kind: 'loadout',
    color: '#232c52',
    accent: '#55e9ed',
    text: '7F 訓練場裝備配裝終端：切換閃電、白鷺、朱鷺等狙擊與射擊觸發器配置。',
  });

  // 8. Map Zones & Map Bounds
  ctx.addZone(-68, 68, 3, 16, '高架銀灰觀景廊道', '#7c8b99');
  ctx.addZone(-68, 68, -6, 3, '射擊準備甲板＆終端區', '#5b6c82');
  ctx.addZone(-56, 56, -13.5, -6, '12 座下沉式射擊位', '#2e3a6e');
  ctx.addZone(-68, 68, -62, -14, '白色幾何丘陵靶場（近距 35m）', '#aebbb0');
  ctx.addZone(-68, 68, -98, -62, '白色幾何丘陵靶場（中距 70m）', '#9fb0a4');
  ctx.addZone(-68, 68, -142, -98, '白色幾何丘陵靶場（遠距 105m）', '#8ea396');

  const mapBounds = { xMin: -70, xMax: 70, zMin: -144, zMax: 22 };

  return ctx.finalize({
    spawn: elevator.spawn,
    extras: {
      elevatorSpawn: elevator.spawn,
      elevatorOutside: elevator.outside,
      targetMounts: RANGE_TARGET_MOUNTS,
      bounds: RANGE_BOUNDS,
    },
    mapBounds,
  });
}
