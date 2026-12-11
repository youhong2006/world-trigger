import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture } from './hq-floor-kit.js';

const ROOF = {
  half: 32,
  parapetPos: 31.6,
  parapetThick: 0.8,
  parapetH: 1.25,
  fenceH: 1.55,
};

// Procedural 2048x768 panoramic Mikado City horizon, river, hills, clouds, and clear anime daylight sky.
function makeSkyPanoramaTexture() {
  return makeCanvasTexture(2048, 768, (g, w, h) => {
    // Clear anime blue sky gradient down to bright warm horizon haze
    const skyGrad = g.createLinearGradient(0, 0, 0, h * 0.68);
    skyGrad.addColorStop(0, '#3a8ad4');
    skyGrad.addColorStop(0.32, '#62afe8');
    skyGrad.addColorStop(0.68, '#9cd2f5');
    skyGrad.addColorStop(1, '#d8eefb');
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, w, h * 0.68);

    // Lower atmosphere & ground backdrop below the horizon line
    const groundGrad = g.createLinearGradient(0, h * 0.66, 0, h);
    groundGrad.addColorStop(0, '#b5cfe0');
    groundGrad.addColorStop(0.28, '#7f9aad');
    groundGrad.addColorStop(1, '#586d7d');
    g.fillStyle = groundGrad;
    g.fillRect(0, h * 0.66, w, h * 0.34);

    // Soft stylized anime cumulus cloud banks (seamlessly wrapping across x = 0 / w)
    const drawCloud = (cx, cy, rx, ry, alpha = 0.88) => {
      for (const shift of [-w, 0, w]) {
        const x = cx + shift;
        if (x + rx * 2 < 0 || x - rx * 2 > w) continue;
        // Soft sunlit top puffs
        g.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        const puffs = [
          [0, 0, rx, ry],
          [-rx * 0.65, ry * 0.22, rx * 0.7, ry * 0.72],
          [rx * 0.62, ry * 0.25, rx * 0.74, ry * 0.68],
          [-rx * 0.28, -ry * 0.35, rx * 0.56, ry * 0.62],
          [rx * 0.26, -ry * 0.28, rx * 0.52, ry * 0.58],
        ];
        for (const [ox, oy, prx, pry] of puffs) {
          g.beginPath();
          g.ellipse(x + ox, cy + oy, prx, pry, 0, 0, Math.PI * 2);
          g.fill();
        }
        // Cool sky-blue cloud underbelly shading
        g.fillStyle = `rgba(176, 212, 238, ${alpha * 0.45})`;
        g.beginPath();
        g.ellipse(x, cy + ry * 0.46, rx * 1.12, ry * 0.36, 0, 0, Math.PI * 2);
        g.fill();
      }
    };

    const clouds = [
      [140, 200, 115, 42, 0.85],
      [430, 145, 92, 34, 0.78],
      [710, 235, 130, 46, 0.86],
      [1040, 175, 108, 38, 0.82],
      [1350, 225, 140, 48, 0.88],
      [1690, 155, 98, 36, 0.8],
      [1940, 210, 122, 42, 0.84],
      [290, 315, 86, 26, 0.65],
      [910, 330, 96, 28, 0.62],
      [1540, 322, 105, 30, 0.66],
    ];
    for (const [cx, cy, rx, ry, a] of clouds) drawCloud(cx, cy, rx, ry, a);

    // Distant mountain / surrounding green-blue hills silhouette (seamless periodic wave)
    const horizonY = h * 0.64;
    g.fillStyle = '#7ea5be';
    g.beginPath();
    g.moveTo(0, horizonY + 40);
    for (let x = 0; x <= w; x += 16) {
      const t = (x / w) * Math.PI * 2;
      const ridge =
        Math.sin(t * 2 + 0.4) * 28 +
        Math.sin(t * 5 - 1.1) * 16 +
        Math.cos(t * 9 + 0.7) * 8;
      g.lineTo(x, horizonY - 26 - ridge);
    }
    g.lineTo(w, horizonY + 40);
    g.closePath();
    g.fill();

    // Nearer verdant foothills around Mikado City
    g.fillStyle = '#6f979e';
    g.beginPath();
    g.moveTo(0, horizonY + 44);
    for (let x = 0; x <= w; x += 16) {
      const t = (x / w) * Math.PI * 2;
      const hill = Math.sin(t * 3 - 0.8) * 15 + Math.cos(t * 7 + 1.3) * 9;
      g.lineTo(x, horizonY - 8 - hill);
    }
    g.lineTo(w, horizonY + 44);
    g.closePath();
    g.fill();

    // Shimmering Mikado River band winding through the distant city valley
    const riverGrad = g.createLinearGradient(0, horizonY + 10, 0, horizonY + 46);
    riverGrad.addColorStop(0, '#72b6df');
    riverGrad.addColorStop(0.5, '#a2dbf5');
    riverGrad.addColorStop(1, '#68a9d2');
    g.fillStyle = riverGrad;
    g.fillRect(0, horizonY + 14, w, 24);
    // Subtle sunlit water glints on Mikado River
    g.fillStyle = 'rgba(240, 252, 255, 0.55)';
    for (let x = 24; x < w; x += 64) {
      g.fillRect(x, horizonY + 20 + ((x * 7) % 10), 26, 2);
    }

    // Panoramic Mikado City skyline silhouettes (far mid-rise + nearer commercial & residential blocks)
    const layers = [
      { baseY: horizonY + 20, count: 96, minH: 14, maxH: 52, colors: ['#8aa6ba', '#7f9cb0', '#96b0c2'] },
      { baseY: horizonY + 46, count: 78, minH: 18, maxH: 76, colors: ['#6c8699', '#7791a4', '#607a8c', '#859dad'] },
    ];
    for (let l = 0; l < layers.length; l++) {
      const layer = layers[l];
      const step = w / layer.count;
      for (let i = 0; i < layer.count; i++) {
        // Deterministic pseudo-random skyline heights (seamless across wrap)
        const hSeed = Math.abs(Math.sin((i + 1) * 12.9898 + l * 78.233) * 43758.5453) % 1;
        const wSeed = Math.abs(Math.sin((i + 3) * 39.346 + l * 19.11) * 21345.123) % 1;
        // Cluster taller towers in downtown Mikado sectors
        const cluster = 0.65 + 0.55 * Math.max(0, Math.sin((i / layer.count) * Math.PI * 6));
        const bh = (layer.minH + hSeed * (layer.maxH - layer.minH)) * cluster;
        const bw = step * (0.72 + wSeed * 0.42);
        const bx = i * step;
        const by = layer.baseY - bh;
        g.fillStyle = layer.colors[i % layer.colors.length];
        g.fillRect(bx, by, bw, bh + 34);

        // Sunlit edge highlight & subtle window grid on nearer towers
        g.fillStyle = 'rgba(232, 245, 255, 0.25)';
        g.fillRect(bx, by, 2, bh);
        if (l === 1 && bh > 32) {
          g.fillStyle = 'rgba(215, 238, 252, 0.34)';
          for (let wy = by + 6; wy < layer.baseY - 4; wy += 7) {
            for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
              g.fillRect(wx, wy, 3, 3);
            }
          }
        }
        // Occasional rooftop antenna or water tank
        if (l === 1 && i % 9 === 0) {
          g.fillStyle = '#536c7d';
          g.fillRect(bx + bw * 0.45, by - 12, 2, 12);
        }
      }
    }

    // Forbidden Zone outer ring wall & green Tamakoma district treeline along lower foreground
    g.fillStyle = '#5f7e78';
    for (let x = 0; x < w; x += 18) {
      const r = 10 + ((x * 13) % 8);
      g.beginPath();
      g.arc(x, horizonY + 56, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#4c6170';
    g.fillRect(0, horizonY + 58, w, h - (horizonY + 58));
  });
}

// Procedural zenith sky dome texture with clear blue gradient & warm solar halo.
function makeZenithSkyTexture() {
  return makeCanvasTexture(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a77c4');
    grad.addColorStop(0.45, '#4c99dd');
    grad.addColorStop(0.85, '#7ec0ee');
    grad.addColorStop(1, '#a9d7f5');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Subtle sunlit solar glow patch
    const sun = g.createRadialGradient(w * 0.72, h * 0.46, 6, w * 0.72, h * 0.46, 98);
    sun.addColorStop(0, 'rgba(255, 253, 235, 0.92)');
    sun.addColorStop(0.25, 'rgba(255, 246, 210, 0.42)');
    sun.addColorStop(1, 'rgba(255, 246, 210, 0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
  });
}

// Procedural 1024x1024 light-gray armored concrete rooftop deck with expansion joints.
function makeConcreteDeckTexture() {
  return makeCanvasTexture(
    1024,
    1024,
    (g, w, h) => {
      g.fillStyle = '#c1c8ce';
      g.fillRect(0, 0, w, h);

      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;

      // Subtle light-gray armored slab shade variations
      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const delta = ((ix * 5 + iy * 11) % 5) - 2;
          const v = 193 + delta * 3;
          g.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
          g.fillRect(ix * cw + 3, iy * ch + 3, cw - 6, ch - 6);

          // Corner drainage / tie-down anchor bolts
          g.fillStyle = '#8b959e';
          const pad = 16;
          g.fillRect(ix * cw + pad, iy * ch + pad, 6, 6);
          g.fillRect((ix + 1) * cw - pad - 6, iy * ch + pad, 6, 6);
          g.fillRect(ix * cw + pad, (iy + 1) * ch - pad - 6, 6, 6);
          g.fillRect((ix + 1) * cw - pad - 6, (iy + 1) * ch - pad - 6, 6, 6);
        }
      }

      // Crisp dark concrete expansion joints
      g.strokeStyle = '#7e8891';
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

      // Subtle bevel catchlight along joints
      g.strokeStyle = 'rgba(242, 248, 252, 0.35)';
      g.lineWidth = 2;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          g.strokeRect(i * cw + 5, j * ch + 5, cw - 10, ch - 10);
        }
      }
    },
    { repeatX: 4, repeatY: 4 },
  );
}

// Procedural horizontal-slat gray concrete parapet wall texture (S3E11 reference).
function makeParapetSlatTexture(repeatX = 12) {
  return makeCanvasTexture(
    512,
    256,
    (g, w, h) => {
      g.fillStyle = '#9aa3aa';
      g.fillRect(0, 0, w, h);

      // 6 horizontal concrete plank slats with recessed groove shadows
      const slats = 6;
      const sh = h / slats;
      for (let i = 0; i < slats; i++) {
        const y = i * sh;
        const grad = g.createLinearGradient(0, y, 0, y + sh);
        grad.addColorStop(0, '#aeb7be');
        grad.addColorStop(0.18, '#9ca6ad');
        grad.addColorStop(0.84, '#929ca3');
        grad.addColorStop(1, '#78828a');
        g.fillStyle = grad;
        g.fillRect(0, y, w, sh);

        // Deep horizontal concrete shadow groove
        g.fillStyle = '#5c656c';
        g.fillRect(0, y + sh - 4, w, 4);
        g.fillStyle = 'rgba(235, 242, 248, 0.32)';
        g.fillRect(0, y + 1, w, 2);
      }

      // Subtle vertical concrete form-joint seams
      g.strokeStyle = 'rgba(85, 93, 100, 0.45)';
      g.lineWidth = 2;
      for (const vx of [128, 256, 384]) {
        g.beginPath();
        g.moveTo(vx, 0);
        g.lineTo(vx, h);
        g.stroke();
      }
    },
    { repeatX, repeatY: 1 },
  );
}

// Translucent silver-gray tubular mesh fence panel texture (S1E21 reference).
function makeWireMeshTexture(repeatX = 18) {
  return makeCanvasTexture(
    256,
    256,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(202, 216, 226, 0.72)';
      g.lineWidth = 2.5;
      const step = 32;
      for (let x = 0; x <= w; x += step) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      // Subtle diagonal security cross-wire
      g.strokeStyle = 'rgba(170, 188, 200, 0.32)';
      g.lineWidth = 1.5;
      for (let k = -h; k <= w + h; k += step * 2) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k + h, h);
        g.stroke();
      }
    },
    { repeatX, repeatY: 2 },
  );
}

// Helipad & Emergency Bailout Landing Ring decal texture.
function makeHelipadTexture() {
  return makeCanvasTexture(1024, 1024, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.clearRect(0, 0, w, h);

    // Subtle dark tarmac/armored pad circle
    g.fillStyle = 'rgba(72, 84, 94, 0.42)';
    g.beginPath();
    g.arc(cx, cy, 480, 0, Math.PI * 2);
    g.fill();

    // Outer dashed safety yellow ring
    g.strokeStyle = '#e5b93c';
    g.lineWidth = 18;
    g.setLineDash([42, 22]);
    g.beginPath();
    g.arc(cx, cy, 456, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    // Solid inner slate-white ring
    g.strokeStyle = '#dde6ec';
    g.lineWidth = 12;
    g.beginPath();
    g.arc(cx, cy, 386, 0, Math.PI * 2);
    g.stroke();

    // Secondary cyan tactical alignment ring
    g.strokeStyle = 'rgba(86, 198, 232, 0.75)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, 344, 0, Math.PI * 2);
    g.stroke();

    // Cardinal compass chevrons
    g.fillStyle = '#e5b93c';
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(cx, cy);
      g.rotate((i * Math.PI) / 2);
      g.fillRect(-16, -428, 32, 24);
      g.restore();
    }

    // Large crisp central H marking
    g.fillStyle = '#eef5f9';
    g.fillRect(cx - 120, cy - 165, 42, 330);
    g.fillRect(cx + 78, cy - 165, 42, 330);
    g.fillRect(cx - 110, cy - 22, 220, 44);

    // Tactical stencil lettering
    g.fillStyle = '#e5b93c';
    g.font = '700 44px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BORDER HQ · RF INTERCEPT PAD', cx, cy + 258);
    g.fillStyle = '#d4e9f5';
    g.font = '700 34px monospace';
    g.fillText('BAILOUT / AERIAL SECTOR 01', cx, cy - 256);
  });
}

// Louvered metal HVAC ventilation intake grill texture.
function makeLouverGrillTexture() {
  return makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#4e5b66';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2d3740';
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);

    // Horizontal intake louver slats
    for (let y = 20; y < h - 18; y += 16) {
      g.fillStyle = '#242d35';
      g.fillRect(16, y, w - 32, 7);
      g.fillStyle = '#73838f';
      g.fillRect(16, y + 7, w - 32, 4);
    }
    // Center vertical support mullion
    g.fillStyle = '#3d4852';
    g.fillRect(w / 2 - 5, 10, 10, h - 20);
  });
}

// Build one of the 4 iconic BORDER HQ rooftop corner watchtower / comms pylons.
function buildCornerWatchtower(ctx, x, z, animatedDishes, beacons) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  ctx.root.add(g);

  // Armored square base plinth (solid collider)
  ctx.box(x, 0, z, 4.4, 3.1, 4.4, '#8d98a1', { solid: true, roughness: 0.72, metalness: 0.25 });
  ctx.box(x, 2.35, z, 4.55, 0.45, 4.55, '#2b3d52', { roughness: 0.52, metalness: 0.45 });
  ctx.box(x, 3.1, z, 4.7, 0.26, 4.7, '#64707a', { solid: true, roughness: 0.6, metalness: 0.35 });

  // Maintenance access hatch door facing inward toward roof center
  const inX = -Math.sign(x);
  const inZ = -Math.sign(z);
  ctx.box(x + inX * 2.22, 0.1, z, 0.12, 2.0, 1.1, '#4c5964', { roughness: 0.55, metalness: 0.5 });
  ctx.box(x, 0.1, z + inZ * 2.22, 1.1, 2.0, 0.12, '#4c5964', { roughness: 0.55, metalness: 0.5 });

  const steelMat = ctx.mat('#b5c3cd', { roughness: 0.42, metalness: 0.58 });
  const darkSteelMat = ctx.mat('#3f4c57', { roughness: 0.5, metalness: 0.55 });
  const whiteMat = ctx.mat('#dce5eb', { roughness: 0.48, metalness: 0.28 });

  // Four tapered lattice legs rising from plinth (y=3.3) to mid-deck (y=9.6)
  const legOffsets = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 6.6, 8), steelMat);
    leg.position.set(lx * 1.15, 6.45, lz * 1.15);
    leg.rotation.z = lx * 0.085;
    leg.rotation.x = -lz * 0.085;
    g.add(leg);
  }
  // Horizontal lattice braces & X-ties at mid-levels
  for (const by of [5.2, 7.4, 9.5]) {
    const span = by === 5.2 ? 2.55 : by === 7.4 ? 2.15 : 1.75;
    for (const side of [-1, 1]) {
      const hBarX = new THREE.Mesh(ctx.cube, darkSteelMat);
      hBarX.position.set(0, by, side * (span / 2));
      hBarX.scale.set(span, 0.12, 0.12);
      g.add(hBarX);
      const hBarZ = new THREE.Mesh(ctx.cube, darkSteelMat);
      hBarZ.position.set(side * (span / 2), by, 0);
      hBarZ.scale.set(0.12, 0.12, span);
      g.add(hBarZ);
    }
  }

  // Elevated sensor & radar platform deck at y = 9.6
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.55, 0.42, 8), darkSteelMat);
  deck.position.set(0, 9.7, 0);
  g.add(deck);

  // Upper communications spire & dual microwave transceivers
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 5.8, 12), whiteMat);
  mast.position.set(0, 12.8, 0);
  g.add(mast);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.65, 12), darkSteelMat);
  collar.position.set(0, 12.1, 0);
  g.add(collar);

  // Rotating parabolic radar dish mounted on the mast
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 11.2, 0);
  g.add(dishPivot);

  const dishArm = new THREE.Mesh(ctx.cube, darkSteelMat);
  dishArm.position.set(0, 0, 0.55);
  dishArm.scale.set(0.16, 0.16, 1.1);
  dishPivot.add(dishArm);

  const dishBowl = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    ctx.mat('#e2ebf0', { roughness: 0.35, metalness: 0.4, doubleSide: true }),
  );
  dishBowl.rotation.x = Math.PI / 2;
  dishBowl.position.set(0, 0.1, 1.05);
  dishPivot.add(dishBowl);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.72, 8), darkSteelMat);
  feedHorn.rotation.x = Math.PI / 2;
  feedHorn.position.set(0, 0.1, 1.38);
  dishPivot.add(feedHorn);

  animatedDishes.push({ pivot: dishPivot, phase: (x * 0.13 + z * 0.17) });

  // Blinking red aviation beacon at spire tip (y = 15.85)
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff4242', toneMapped: false });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), beaconMat);
  beacon.position.set(0, 15.85, 0);
  g.add(beacon);

  const haloMat = new THREE.MeshBasicMaterial({
    color: '#ff6e5e',
    transparent: true,
    opacity: 0.42,
    toneMapped: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 12), haloMat);
  halo.position.set(0, 15.85, 0);
  g.add(halo);

  beacons.push({ mat: beaconMat, haloMat, phase: x > 0 ? 0 : Math.PI });
}

// Build a heavy rooftop HVAC / industrial ventilation unit with spinning exhaust fan blades.
function buildHvacUnit(ctx, x, z, w, h, d, louverTex, spinningFans) {
  // Concrete equipment pad
  ctx.box(x, 0, z, w + 0.8, 0.18, d + 0.8, '#8f99a1', { solid: true, roughness: 0.85, metalness: 0.12 });
  // Main painted galvanized steel cabinet
  ctx.box(x, 0.18, z, w, h, d, '#7e8c96', { solid: true, roughness: 0.55, metalness: 0.45 });
  // Top dark weather cap & accent band
  ctx.box(x, 0.18 + h, z, w + 0.16, 0.14, d + 0.16, '#48545e', { roughness: 0.48, metalness: 0.52 });
  ctx.box(x, 0.18 + h * 0.72, z, w + 0.05, 0.16, d + 0.05, '#2b3d52', { roughness: 0.5, metalness: 0.45 });

  // Louvered intake grills on the long faces
  const louverMat = louverTex
    ? ctx.mat('#ffffff', { map: louverTex, roughness: 0.58, metalness: 0.42 })
    : ctx.mat('#3a454f', { roughness: 0.6, metalness: 0.4 });
  for (const side of [-1, 1]) {
    const grill = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.74, h * 0.56), louverMat);
    grill.position.set(x + side * (w / 2 + 0.03), 0.18 + h * 0.44, z);
    grill.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    ctx.root.add(grill);
  }

  // Twin top cylindrical exhaust shrouds with spinning fan rotors
  const fanCount = d >= 6 ? 2 : 1;
  for (let i = 0; i < fanCount; i++) {
    const fz = fanCount === 2 ? z + (i === 0 ? -d * 0.24 : d * 0.24) : z;
    const fy = 0.18 + h + 0.14;
    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.12, 0.42, 20),
      ctx.mat('#414d57', { roughness: 0.5, metalness: 0.55 }),
    );
    shroud.position.set(x, fy + 0.21, fz);
    ctx.root.add(shroud);

    const cavity = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.06, 20),
      ctx.mat('#1b232a', { roughness: 0.9, metalness: 0.2 }),
    );
    cavity.position.set(x, fy + 0.36, fz);
    ctx.root.add(cavity);

    const rotor = new THREE.Group();
    rotor.position.set(x, fy + 0.4, fz);
    ctx.root.add(rotor);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 12), ctx.mat('#9aa8b2', { metalness: 0.65 }));
    rotor.add(hub);
    const bladeMat = ctx.mat('#6c7c88', { roughness: 0.42, metalness: 0.58 });
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(ctx.cube, bladeMat);
      blade.scale.set(0.84, 0.035, 0.24);
      blade.rotation.y = (b * Math.PI) / 2;
      blade.position.set(Math.cos((b * Math.PI) / 2) * 0.42, 0, -Math.sin((b * Math.PI) / 2) * 0.42);
      rotor.add(blade);
    }
    spinningFans.push({ rotor, speed: (i % 2 === 0 ? 1 : -1) * 2.8 });
  }
}

export function buildRoofFloor() {
  const ctx = createFloorContext({
    floorId: 'RF',
    bg: '#7fbce6',
    fog: ['#a8d6f0', 140, 420],
    ambientColor: '#dff3ff',
    ambientGround: '#8b9eab',
    ambientIntensity: 1.55,
    keyColor: '#fff6e0',
    keyIntensity: 1.85,
    keyPos: [65, 110, 45],
    fillColor: '#98d2f5',
    fillIntensity: 0.72,
    fillPos: [-70, 55, -60],
  });

  const animatedDishes = [];
  const beacons = [];
  const spinningFans = [];
  const padLights = [];

  // =========================================================================
  // 1. PROCEDURAL SKY DOME & PANORAMIC MIKADO CITY HORIZON BACKDROP
  // =========================================================================
  const panoramaTex = makeSkyPanoramaTexture();
  const panoramaMat = panoramaTex
    ? new THREE.MeshBasicMaterial({ map: panoramaTex, side: THREE.BackSide, fog: false, toneMapped: false })
    : new THREE.MeshBasicMaterial({ color: '#7fbce6', side: THREE.BackSide, fog: false, toneMapped: false });
  const skylineCylinder = new THREE.Mesh(new THREE.CylinderGeometry(230, 230, 210, 48, 1, true), panoramaMat);
  skylineCylinder.position.set(0, 24, 0);
  ctx.root.add(skylineCylinder);

  const zenithTex = makeZenithSkyTexture();
  const zenithMat = zenithTex
    ? new THREE.MeshBasicMaterial({ map: zenithTex, side: THREE.BackSide, fog: false, toneMapped: false })
    : new THREE.MeshBasicMaterial({ color: '#4c99dd', side: THREE.BackSide, fog: false, toneMapped: false });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    zenithMat,
  );
  skyDome.position.set(0, 12, 0);
  ctx.root.add(skyDome);

  // Distant ground skirt far below the tower roof so peering over the railing never reveals an empty void
  const belowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(235, 48),
    new THREE.MeshBasicMaterial({ color: '#566c7c', fog: false }),
  );
  belowDisc.rotation.x = -Math.PI / 2;
  belowDisc.position.set(0, -48, 0);
  ctx.root.add(belowDisc);

  // Subtle upper exterior fascia of BORDER HQ descending below the rooftop slab
  ctx.box(0, -36, 0, 65.2, 35.4, 65.2, '#7d8a94', { roughness: 0.78, metalness: 0.2 });

  // =========================================================================
  // 2. EXPANSIVE ARMORED CONCRETE ROOFTOP DECK (x, z in [-32, 32])
  // =========================================================================
  const deckTex = makeConcreteDeckTexture();
  ctx.box(0, -0.6, 0, 64, 0.6, 64, '#c1c8ce', {
    map: deckTex,
    solid: true,
    roughness: 0.84,
    metalness: 0.12,
  });

  // Safety perimeter setback stripes (yellow & slate gray inset ~2.4 m inside parapet)
  for (const side of [-1, 1]) {
    ctx.box(0, 0.004, side * 29.3, 58.8, 0.012, 0.24, '#e0b63e', { roughness: 0.75 });
    ctx.box(side * 29.3, 0.004, 0, 0.24, 0.012, 58.8, '#e0b63e', { roughness: 0.75 });
  }

  // Central walkway guide strips from South Penthouse (z=22) to Helipad & North Observation Deck
  for (const gx of [-2.0, 2.0]) {
    ctx.box(gx, 0.004, 15.0, 0.16, 0.012, 13.5, '#d6b244', { roughness: 0.75 });
  }

  // Helipad / Emergency Bailout Landing Ring at (0, 0.012, -2)
  const helipadTex = makeHelipadTexture();
  const helipadMat = helipadTex
    ? new THREE.MeshBasicMaterial({ map: helipadTex, transparent: true, toneMapped: false })
    : ctx.mat('#768590', { roughness: 0.8 });
  const helipadMesh = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 19.6), helipadMat);
  helipadMesh.rotation.x = -Math.PI / 2;
  helipadMesh.position.set(0, 0.015, -2);
  ctx.root.add(helipadMesh);

  // Flush-mount amber perimeter landing lights around the helipad ring
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const lx = Math.cos(ang) * 9.6;
    const lz = -2 + Math.sin(ang) * 9.6;
    ctx.box(lx, 0.0, lz, 0.34, 0.07, 0.34, '#3a4650', { roughness: 0.5, metalness: 0.5 });
    const lMat = new THREE.MeshBasicMaterial({ color: '#ffd15c', toneMapped: false });
    const lamp = new THREE.Mesh(ctx.cube, lMat);
    lamp.position.set(lx, 0.08, lz);
    lamp.scale.set(0.22, 0.04, 0.22);
    ctx.root.add(lamp);
    padLights.push({ mat: lMat, phase: (i / 12) * Math.PI * 2 });
  }

  // =========================================================================
  // 3. SIGNATURE PERIMETER PARAPET & SILVER-GRAY SAFETY FENCE (S1E21 / S3E11)
  // =========================================================================
  const parapetTexLong = makeParapetSlatTexture(16);
  const wireMeshTex = makeWireMeshTexture(28);
  const meshMat = wireMeshTex
    ? new THREE.MeshBasicMaterial({
        map: wireMeshTex,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    : ctx.mat('#c6d4de', { transparent: true, opacity: 0.25, doubleSide: true });

  const P = ROOF.parapetPos; // 31.6
  const PH = ROOF.parapetH; // 1.25
  const FH = ROOF.fenceH; // 1.55

  // 4 continuous solid concrete horizontal-slat parapet walls sealing all 4 edges completely
  // North (z = -31.6) & South (z = +31.6)
  for (const side of [-1, 1]) {
    ctx.box(0, 0, side * P, 64.0, PH, ROOF.parapetThick, '#9aa3aa', {
      map: parapetTexLong,
      solid: true,
      roughness: 0.82,
      metalness: 0.14,
    });
    // Concrete coping cap along parapet top
    ctx.box(0, PH, side * P, 64.2, 0.12, ROOF.parapetThick + 0.12, '#bcc5cc', { roughness: 0.72, metalness: 0.18 });
    // Tubular silver-gray metal safety railing mounted atop the parapet (solid collider blocks jumping over too)
    ctx.railing(-P, side * P, P, side * P, PH + 0.12, {
      height: FH,
      color: '#cfdbe3',
      postStep: 1.6,
      solid: true,
    });
    // Mid horizontal tubular reinforcement bar & wire mesh infill panel
    ctx.box(0, PH + 0.12 + FH * 0.52, side * P, 63.2, 0.055, 0.055, '#c4d2dc', { roughness: 0.4, metalness: 0.55 });
    const wire = new THREE.Mesh(new THREE.PlaneGeometry(63.2, FH - 0.14), meshMat);
    wire.position.set(0, PH + 0.12 + FH * 0.5, side * P);
    ctx.root.add(wire);

    // East (x = +31.6) & West (x = -31.6)
    ctx.box(side * P, 0, 0, ROOF.parapetThick, PH, 64.0, '#9aa3aa', {
      map: parapetTexLong,
      solid: true,
      roughness: 0.82,
      metalness: 0.14,
    });
    ctx.box(side * P, PH, 0, ROOF.parapetThick + 0.12, 0.12, 64.2, '#bcc5cc', { roughness: 0.72, metalness: 0.18 });
    ctx.railing(side * P, -P, side * P, P, PH + 0.12, {
      height: FH,
      color: '#cfdbe3',
      postStep: 1.6,
      solid: true,
    });
    ctx.box(side * P, PH + 0.12 + FH * 0.52, 0, 0.055, 0.055, 63.2, '#c4d2dc', { roughness: 0.4, metalness: 0.55 });
    const wireEW = new THREE.Mesh(new THREE.PlaneGeometry(63.2, FH - 0.14), meshMat);
    wireEW.position.set(side * P, PH + 0.12 + FH * 0.5, 0);
    wireEW.rotation.y = Math.PI / 2;
    ctx.root.add(wireEW);
  }

  // Heavy dark-gray structural parapet posts + tall vertical fence stanchions spaced every 4 m (S3E11 + S1E21)
  for (let coord = -28; coord <= 28; coord += 4) {
    for (const side of [-1, 1]) {
      // North/South structural posts
      ctx.box(coord, 0, side * P, 0.56, PH + 0.22, 0.94, '#505b64', { roughness: 0.65, metalness: 0.35 });
      ctx.box(coord, PH + 0.22, side * P, 0.14, FH + 0.05, 0.14, '#8d9da8', { roughness: 0.4, metalness: 0.6 });
      // Angled inward security overhang arm at top of fence stanchion
      const armNS = new THREE.Mesh(ctx.cube, ctx.mat('#b9c8d2', { roughness: 0.4, metalness: 0.6 }));
      armNS.position.set(coord, PH + FH + 0.26, side * (P - 0.18));
      armNS.scale.set(0.08, 0.48, 0.08);
      armNS.rotation.x = side * 0.65;
      ctx.root.add(armNS);

      // East/West structural posts
      ctx.box(side * P, 0, coord, 0.94, PH + 0.22, 0.56, '#505b64', { roughness: 0.65, metalness: 0.35 });
      ctx.box(side * P, PH + 0.22, coord, 0.14, FH + 0.05, 0.14, '#8d9da8', { roughness: 0.4, metalness: 0.6 });
      const armEW = new THREE.Mesh(ctx.cube, ctx.mat('#b9c8d2', { roughness: 0.4, metalness: 0.6 }));
      armEW.position.set(side * (P - 0.18), PH + FH + 0.26, coord);
      armEW.scale.set(0.08, 0.48, 0.08);
      armEW.rotation.z = -side * 0.65;
      ctx.root.add(armEW);
    }
  }

  // =========================================================================
  // 4. ROOFTOP ELEVATOR PENTHOUSE ON SOUTH SIDE (z = 24, facing -Z)
  // =========================================================================
  const elev = ctx.elevatorBay({ x: 0, y: 0, z: 24, facingYaw: 0 });

  const louverTex = makeLouverGrillTexture();
  const pentLouverMat = louverTex
    ? ctx.mat('#ffffff', { map: louverTex, roughness: 0.6, metalness: 0.38 })
    : ctx.mat('#3d4b57', { roughness: 0.6, metalness: 0.4 });

  // Armored penthouse side machinery wings flanking the elevator cab (clear of cab x in [-2.4, 2.4])
  for (const side of [-1, 1]) {
    ctx.box(side * 4.45, 0, 26.3, 3.9, 5.2, 5.4, '#b5c0c7', { solid: true, roughness: 0.72, metalness: 0.2 });
    // Navy horizontal architectural accent stripe matching BORDER facade
    ctx.box(side * 4.45, 3.65, 26.3, 4.02, 0.58, 5.52, '#24384e', { roughness: 0.52, metalness: 0.4 });
    // Louvered rooftop shaft vent on outer flank
    const pGrill = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), pentLouverMat);
    pGrill.position.set(side * 6.42, 2.0, 26.3);
    pGrill.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    ctx.root.add(pGrill);
  }
  // Rear enclosure behind elevator cab (z = 28.65)
  ctx.box(0, 0, 28.75, 5.4, 5.2, 0.6, '#aebac2', { solid: true, roughness: 0.72, metalness: 0.2 });
  // Upper penthouse roof block & overhanging sun canopy above elevator doorway (y = 4.1..5.4)
  ctx.box(0, 4.1, 26.3, 13.0, 1.1, 5.5, '#adb9c1', { solid: true, roughness: 0.72, metalness: 0.2 });
  ctx.box(0, 5.2, 26.3, 13.5, 0.36, 5.9, '#5e6b75', { roughness: 0.58, metalness: 0.38 });
  // Cantilevered weather canopy shading the elevator entrance
  ctx.box(0, 4.25, 22.8, 6.4, 0.28, 2.2, '#445564', { roughness: 0.5, metalness: 0.45 });
  ctx.box(0, 4.2, 21.76, 6.2, 0.08, 0.08, '#7cd6ff', { basic: true });

  // Rooftop penthouse signage & circular BORDER crest facing north (-Z) onto the open deck
  ctx.sign(
    0,
    4.85,
    23.52,
    6.8,
    0.95,
    Math.PI,
    'BORDER HQ  ·  ROOFTOP RF',
    '總部頂樓迎擊觀景平台  |  MIKADO CITY OVERLOOK',
    '#7cd6ff',
    '#14293d',
  );
  ctx.emblem(0, 6.55, 23.55, 1.1, Math.PI);
  // Subtle rooftop mechanical beacon mast on top of the penthouse
  ctx.box(0, 5.56, 26.4, 2.6, 0.5, 2.2, '#73818c', { roughness: 0.6, metalness: 0.35 });

  // =========================================================================
  // 5. FOUR CORNER WATCHTOWER / COMMUNICATIONS PYLONS
  // =========================================================================
  for (const cx of [-27.6, 27.6]) {
    for (const cz of [-27.6, 27.6]) {
      buildCornerWatchtower(ctx, cx, cz, animatedDishes, beacons);
    }
  }

  // =========================================================================
  // 6. ELEVATED NORTH SNIPER DEFENSE COVER & OBSERVATION DECK (y = 1.44 m)
  // =========================================================================
  const DECK_Y = 1.44; // 6 risers x 0.24 m = 1.44 m (smoothly walkable)
  // Raised armored observation deck platform (x in [-13.2, 13.2], z in [-28.0, -19.2])
  ctx.box(0, 0, -23.6, 26.4, DECK_Y, 8.8, '#95a1ab', { solid: true, roughness: 0.74, metalness: 0.22 });
  // Crisp deck surface plate & safety yellow edge trim
  ctx.box(0, DECK_Y - 0.04, -23.6, 26.2, 0.05, 8.6, '#b8c3cb', { roughness: 0.78, metalness: 0.16 });
  ctx.box(0, DECK_Y - 0.02, -19.28, 26.4, 0.04, 0.18, '#e0b63e', { roughness: 0.7 });

  // Twin symmetrical walkable staircases climbing north (-Z) from z=-15.6 to z=-19.2
  for (const sx of [-7.6, 7.6]) {
    ctx.stairs({
      x: sx,
      y0: 0,
      z: -15.6,
      width: 3.2,
      rise: DECK_Y,
      run: 3.6,
      dirX: 0,
      dirZ: -1,
      color: '#8896a1',
      treadColor: '#c8d3db',
      stringerColor: '#5c6b78',
      rails: true,
    });
  }

  // Front fascia parapet along south edge of observation deck (leaving stair openings x in [-9.3, -5.9] and [5.9, 9.3])
  ctx.railing(-5.8, -19.3, 5.8, -19.3, DECK_Y, { height: 1.08, color: '#d0dce4', postStep: 1.4, solid: true });
  ctx.railing(-13.1, -19.3, -9.4, -19.3, DECK_Y, { height: 1.08, color: '#d0dce4', postStep: 1.4, solid: true });
  ctx.railing(9.4, -19.3, 13.1, -19.3, DECK_Y, { height: 1.08, color: '#d0dce4', postStep: 1.4, solid: true });
  // East & West side safety railings on the observation deck
  ctx.railing(-13.1, -27.9, -13.1, -19.3, DECK_Y, { height: 1.08, color: '#d0dce4', postStep: 1.4, solid: true });
  ctx.railing(13.1, -27.9, 13.1, -19.3, DECK_Y, { height: 1.08, color: '#d0dce4', postStep: 1.4, solid: true });

  // North Tactical Sniper Ballistic Cover Wall along z = -27.6 with embrasure firing ports
  const coverSegments = [
    [-10.6, 4.6],
    [-4.6, 4.0],
    [4.6, 4.0],
    [10.6, 4.6],
  ];
  for (const [cx, cw] of coverSegments) {
    // Low armored concrete sniper chest-cover with chamfered top bipod rest
    ctx.box(cx, DECK_Y, -27.55, cw, 1.02, 0.65, '#687580', { solid: true, roughness: 0.65, metalness: 0.35 });
    ctx.box(cx, DECK_Y + 1.02, -27.55, cw + 0.1, 0.1, 0.76, '#394652', { roughness: 0.45, metalness: 0.55 });
    ctx.box(cx, DECK_Y + 0.72, -27.2, cw - 0.3, 0.08, 0.06, '#e0b63e', { roughness: 0.7 });
  }
  // Center low panoramic overlook rail between the sniper cover blocks (x in [-2.6, 2.6])
  ctx.railing(-2.6, -27.6, 2.6, -27.6, DECK_Y, { height: 1.06, color: '#d0dce4', postStep: 1.3, solid: true });
  // Side ballistic cheek shields between embrasures
  for (const bx of [-7.5, 7.5]) {
    ctx.box(bx, DECK_Y, -27.55, 1.5, 0.68, 0.58, '#5a6772', { solid: true, roughness: 0.65, metalness: 0.35 });
    ctx.box(bx, DECK_Y + 0.68, -27.55, 1.58, 0.08, 0.66, '#7cd6ff', { roughness: 0.4, metalness: 0.45 });
  }

  // Twin Mounted Optical Spotting Scopes on the North Observation Deck facing Mikado City
  for (const sx of [-4.2, 4.2]) {
    ctx.box(sx, DECK_Y, -26.55, 0.22, 1.18, 0.22, '#43505c', { solid: true, roughness: 0.45, metalness: 0.6 });
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.85, 14),
      ctx.mat('#d2dce3', { roughness: 0.32, metalness: 0.65 }),
    );
    barrel.rotation.x = Math.PI / 2 - 0.12;
    barrel.position.set(sx, DECK_Y + 1.3, -26.75);
    ctx.root.add(barrel);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 14),
      ctx.mat('#62e2ff', { basic: true }),
    );
    lens.position.set(sx, DECK_Y + 1.25, -27.18);
    lens.rotation.y = Math.PI;
    ctx.root.add(lens);
  }

  // Interactive Tactical Consoles on the North Observation Deck
  ctx.consoleDesk(0, DECK_Y, -25.6, 0, {
    name: '三門市高空迎擊雷達終端',
    kind: 'radar',
    text: '由總部 RF 頂樓即時監控三門市全景、警戒區高空視野與近界民空襲航跡。',
    color: '#293e50',
    accent: '#7cd6ff',
  });
  ctx.consoleDesk(-10.8, DECK_Y, -24.2, Math.PI / 2, {
    name: '屋頂狙擊防線作戰簡報終端',
    kind: 'briefing',
    text: '查閱 BORDER 總部頂樓迎擊陣地配置、四角瞭望通信塔狀態與遠距離狙擊火力覆蓋範圍。',
    color: '#293e50',
    accent: '#7cd6ff',
  });

  // Observation benches on the elevated north deck
  ctx.seat(-10.2, DECK_Y, -21.2, Math.PI, {
    name: '北側觀景長椅（西）',
    color: '#4a6275',
    backColor: '#2d3f4f',
    width: 2.2,
    depth: 0.76,
    exitOffset: { x: 0, z: -1.15 },
  });
  ctx.seat(10.2, DECK_Y, -21.2, Math.PI, {
    name: '北側觀景長椅（東）',
    color: '#4a6275',
    backColor: '#2d3f4f',
    width: 2.2,
    depth: 0.76,
    exitOffset: { x: 0, z: -1.15 },
  });

  // =========================================================================
  // 7. HEAVY HVAC / ROOFTOP VENTILATION UNITS & TACTICAL COVER (EAST & WEST)
  // =========================================================================
  // West Mechanical Bay
  buildHvacUnit(ctx, -23.5, -5.5, 4.6, 2.7, 7.8, louverTex, spinningFans);
  buildHvacUnit(ctx, -23.5, 6.2, 4.6, 2.5, 6.4, louverTex, spinningFans);
  // Galvanized steel overhead duct bridge connecting West HVAC units
  ctx.box(-23.5, 1.5, 0.7, 1.5, 1.1, 4.8, '#9aa8b3', { roughness: 0.45, metalness: 0.55 });

  // East Mechanical Bay
  buildHvacUnit(ctx, 23.5, -5.5, 4.6, 2.7, 7.8, louverTex, spinningFans);
  buildHvacUnit(ctx, 23.5, 6.2, 4.6, 2.5, 6.4, louverTex, spinningFans);
  ctx.box(23.5, 1.5, 0.7, 1.5, 1.1, 4.8, '#9aa8b3', { roughness: 0.45, metalness: 0.55 });

  // Freestanding armored sniper intercept cover barriers flanking the central deck
  for (const side of [-1, 1]) {
    ctx.box(side * 15.2, 0, -10.5, 3.6, 1.12, 0.65, '#6c7a85', { solid: true, roughness: 0.68, metalness: 0.32 });
    ctx.box(side * 15.2, 1.12, -10.5, 3.7, 0.09, 0.74, '#394754', { roughness: 0.48, metalness: 0.5 });
    ctx.box(side * 15.2, 0, 5.5, 3.6, 1.12, 0.65, '#6c7a85', { solid: true, roughness: 0.68, metalness: 0.32 });
    ctx.box(side * 15.2, 1.12, 5.5, 3.7, 0.09, 0.74, '#394754', { roughness: 0.48, metalness: 0.5 });
  }

  // =========================================================================
  // 8. MAIN DECK INTERACTIVE CONSOLES & OBSERVATION BENCHES
  // =========================================================================
  ctx.consoleDesk(-6.8, 0, 18.6, 0.35, {
    name: '屋頂防空與緊急脫離簡報台',
    kind: 'briefing',
    text: '檢視 RF 頂樓緊急脫離回收起降區與 BORDER 總部外圍護網安全狀態。',
    color: '#25394a',
    accent: '#7cd6ff',
  });
  ctx.consoleDesk(13.6, 0, -2.0, -Math.PI / 2, {
    name: '東側起降坪雷達管制終端',
    kind: 'radar',
    text: '監控三門市東側上空三離子反應與直升機／緊急脫離回收引導信標。',
    color: '#25394a',
    accent: '#7cd6ff',
  });

  // Main deck resting & sightseeing benches
  ctx.seat(-12.2, 0, 13.8, Math.PI * 0.85, {
    name: '西側露台休憩長椅',
    color: '#4a6275',
    backColor: '#2d3f4f',
    width: 2.2,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.2 },
  });
  ctx.seat(12.2, 0, 13.8, -Math.PI * 0.85, {
    name: '東側露台休憩長椅',
    color: '#4a6275',
    backColor: '#2d3f4f',
    width: 2.2,
    depth: 0.78,
    exitOffset: { x: 0, z: -1.2 },
  });

  // =========================================================================
  // 9. ANIMATION UPDATERS (RADAR DISHES, AVIATION BEACONS, HVAC FANS, PAD LIGHTS)
  // =========================================================================
  ctx.updaters.push((dt, elapsed) => {
    for (const d of animatedDishes) {
      d.pivot.rotation.y = Math.sin(elapsed * 0.45 + d.phase) * 0.85 + d.phase;
    }
    for (const b of beacons) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + b.phase);
      const bright = pulse > 0.65 ? 1.0 : 0.28;
      b.mat.color.setRGB(bright, bright * 0.24, bright * 0.22);
      b.haloMat.opacity = pulse > 0.65 ? 0.55 : 0.12;
    }
    for (const f of spinningFans) {
      f.rotor.rotation.y += dt * f.speed;
    }
    for (const pl of padLights) {
      const wave = 0.65 + 0.35 * Math.sin(elapsed * 2.4 - pl.phase);
      pl.mat.color.setRGB(wave, wave * 0.82, wave * 0.36);
    }
  });

  // Tactical floor guide strip linking RF elevator exit (x=0, z=20) to Exterior 350 m Rooftop Portal (x=13.5, z=22.5)
  ctx.box(6.75, 0.006, 19.6, 13.8, 0.012, 0.24, '#38e8c6', { basic: true });
  ctx.box(13.5, 0.006, 20.9, 0.24, 0.012, 2.8, '#38e8c6', { basic: true });

  // =========================================================================
  // 10. MAP ZONES & FINALIZATION
  // =========================================================================
  ctx.addZone(-32, 32, -32, 32, 'RF 總部頂樓迎擊平台', '#4f8db5');
  ctx.addZone(-13.5, 13.5, -28.2, -15.4, '北側狙擊掩體＆觀景台', '#5ea6d4');
  ctx.addZone(-10.5, 10.5, -12.5, 8.5, '緊急脫離＆直升機起降環', '#73b4d6');
  ctx.addZone(9.5, 17.5, 20.5, 25.5, '外部真實頂樓通道', '#38e8c6');
  ctx.addZone(-28.5, -17.5, -12, 14, '西側空調機電區', '#4a6b82');
  ctx.addZone(17.5, 28.5, -12, 14, '東側空調機電區', '#4a6b82');

  const mapBounds = { xMin: -34, xMax: 34, zMin: -34, zMax: 34 };
  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: { elevatorSpawn: elev.spawn, elevatorOutside: elev.outside },
  });
}
