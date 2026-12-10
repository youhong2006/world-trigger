import * as THREE from 'three';
import { createFloorContext, makeBorderEmblemTexture, makeCanvasTexture } from './hq-floor-kit.js';

const HALL = {
  xMin: -48,
  xMax: 48,
  zMin: -120,
  zMax: 16,
  height: 24,
  width: 96,
  depth: 136,
};

const PLATFORM = {
  x: 0,
  z: -52,
  height: 3.0,
  rTop: 16.5,
  rBot: 19.5,
  stairHalfW: 4.08,
  stairStartZ: -32.2,
  stairRun: 6.2,
};

// Procedural 1024x1024 matte dark olive-tan metal floor plates + glowing pale-yellow Trion circuits.
function makeTrionFloorTextures() {
  const drawCircuits = (g, w, h, emissiveOnly) => {
    if (emissiveOnly) {
      g.fillStyle = '#000000';
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = '#49493b';
      g.fillRect(0, 0, w, h);

      // Subtle large metal plate variation & expansion joints (4x4 plates per tile)
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iy = 0; iy < rows; iy++) {
          const shade = ((ix * 7 + iy * 13) % 5) - 2;
          const r = 73 + shade * 2;
          const gr = 73 + shade * 2;
          const b = 59 + shade * 2;
          g.fillStyle = `rgb(${r},${gr},${b})`;
          g.fillRect(ix * cw + 2, iy * ch + 2, cw - 4, ch - 4);
        }
      }
      g.strokeStyle = '#33342a';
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
      // Fine secondary seams
      g.strokeStyle = 'rgba(42, 43, 35, 0.45)';
      g.lineWidth = 1.5;
      for (let i = 0; i < cols * 2; i++) {
        g.beginPath();
        g.moveTo((i * cw) / 2, 0);
        g.lineTo((i * cw) / 2, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, (i * ch) / 2);
        g.lineTo(w, (i * ch) / 2);
        g.stroke();
      }
    }

    // Orthogonal & 45-degree Trion circuit paths (tile-wrapping at edges for seamless repetition)
    const paths = [
      // Main cross-tile orthogonal bus lines
      [[0, 128], [168, 128], [216, 176], [392, 176], [440, 128], [720, 128], [768, 176], [928, 176], [976, 128], [1024, 128]],
      [[0, 640], [192, 640], [256, 576], [448, 576], [512, 640], [704, 640], [768, 704], [960, 704], [1024, 640]],
      [[256, 0], [256, 176], [312, 232], [312, 472], [256, 528], [256, 768], [320, 832], [320, 960], [256, 1024]],
      [[768, 0], [768, 224], [712, 280], [712, 512], [768, 568], [768, 864], [832, 928], [832, 960], [768, 1024]],
      // Secondary branches & rectangular circuit loops
      [[64, 128], [64, 384], [160, 384], [160, 256], [224, 256]],
      [[160, 384], [224, 448], [416, 448], [480, 384], [480, 240], [392, 240]],
      [[480, 384], [608, 384], [656, 336], [656, 192], [544, 192], [544, 320]],
      [[512, 640], [512, 832], [640, 832], [640, 704], [576, 704]],
      [[64, 640], [64, 896], [192, 896], [256, 832]],
      [[128, 896], [128, 976], [384, 976], [448, 912], [608, 912], [672, 976], [928, 976], [928, 800]],
      [[832, 176], [832, 416], [960, 416], [960, 544], [816, 544], [768, 496]],
      [[896, 416], [896, 288], [976, 288], [1024, 336]],
      [[0, 336], [64, 336]],
      // Fine parallel double traces
      [[336, 232], [336, 424], [408, 424]],
      [[544, 448], [664, 448], [712, 496]],
      [[384, 640], [384, 768], [464, 768], [464, 672]],
      [[848, 704], [848, 864], [912, 864]],
      // Additional geometric diagonals & stepped frames
      [[112, 496], [192, 496], [224, 528], [224, 608]],
      [[576, 64], [672, 64], [720, 112]],
      [[80, 56], [192, 56], [224, 88]],
      [[576, 512], [640, 576], [640, 640]],
    ];

    const boxes = [
      [104, 296, 36, 48],
      [416, 288, 40, 64],
      [560, 232, 64, 56],
      [864, 456, 64, 56],
      [104, 720, 88, 112],
      [408, 696, 36, 48],
      [544, 736, 64, 64],
      [864, 744, 36, 80],
    ];

    const pads = [
      [120, 180, 18, 18],
      [148, 180, 18, 18],
      [608, 304, 20, 20],
      [638, 304, 20, 20],
      [352, 512, 22, 16],
      [888, 608, 18, 24],
      [918, 608, 18, 24],
      [288, 896, 18, 18],
    ];

    const strokeAll = (style, lineWidth) => {
      g.strokeStyle = style;
      g.lineWidth = lineWidth;
      g.lineCap = 'square';
      g.lineJoin = 'miter';
      for (const pts of paths) {
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.stroke();
      }
      for (const [bx, by, bw, bh] of boxes) {
        g.strokeRect(bx, by, bw, bh);
      }
      for (const [px, py, pw, ph] of pads) {
        g.strokeRect(px, py, pw, ph);
      }
    };

    // Soft golden-yellow outer bloom
    strokeAll(emissiveOnly ? 'rgba(242, 233, 140, 0.34)' : 'rgba(232, 214, 108, 0.28)', 11);
    strokeAll(emissiveOnly ? 'rgba(242, 233, 140, 0.62)' : 'rgba(242, 233, 140, 0.55)', 5.5);
    // Crisp bright pale-yellow core
    strokeAll('#f2e98c', 2.8);
    strokeAll('#fffbd2', 1.2);
  };

  const map = makeCanvasTexture(1024, 1024, (g, w, h) => drawCircuits(g, w, h, false), {
    repeatX: 4,
    repeatY: 6,
  });
  const emissiveMap = makeCanvasTexture(1024, 1024, (g, w, h) => drawCircuits(g, w, h, true), {
    repeatX: 4,
    repeatY: 6,
  });
  return { map, emissiveMap };
}

// Procedural dark gridded armored ceiling texture.
function makeCeilingTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#20231c';
      g.fillRect(0, 0, w, h);

      // Large dark olive-charcoal armored grid coffers
      const cells = 4;
      const step = w / cells;
      for (let ix = 0; ix < cells; ix++) {
        for (let iy = 0; iy < cells; iy++) {
          const x = ix * step;
          const y = iy * step;
          g.fillStyle = (ix + iy) % 2 === 0 ? '#242820' : '#1f221b';
          g.fillRect(x + 6, y + 6, step - 12, step - 12);
          g.strokeStyle = '#33382d';
          g.lineWidth = 2;
          g.strokeRect(x + 12, y + 12, step - 24, step - 24);
        }
      }

      // Heavy structural ribs
      g.strokeStyle = '#131511';
      g.lineWidth = 7;
      for (let i = 0; i <= cells; i++) {
        g.beginPath();
        g.moveTo(i * step, 0);
        g.lineTo(i * step, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * step);
        g.lineTo(w, i * step);
        g.stroke();
      }

      // Geometric accent panel seams matching anime ceiling
      g.strokeStyle = '#3c4235';
      g.lineWidth = 2;
      g.strokeRect(step, step * 0.5, step * 2, step * 2.5);
      g.beginPath();
      g.moveTo(step * 2, 0);
      g.lineTo(step * 2, h);
      g.stroke();
    },
    { repeatX: 10, repeatY: 14 },
  );
}

// Procedural wall texture: dark olive cross-braced vertical louver / bay windows with lower backlit strips.
function makeGalleryWallTextures(repeatX, repeatY) {
  const drawWall = (g, w, h, emissiveOnly) => {
    if (emissiveOnly) {
      g.fillStyle = '#000000';
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = '#32362c';
      g.fillRect(0, 0, w, h);
    }

    const bays = 4;
    const bw = w / bays;
    for (let i = 0; i < bays; i++) {
      const x = i * bw;
      const padX = 11;
      const bayW = bw - padX * 2;
      const bayTop = 26;
      const bayH = h - 52;

      if (!emissiveOnly) {
        // Recessed louver bay background with subtle warm-olive lower glow
        const grad = g.createLinearGradient(0, bayTop, 0, bayTop + bayH);
        grad.addColorStop(0, '#23271e');
        grad.addColorStop(0.62, '#2d3227');
        grad.addColorStop(1, '#4c513e');
        g.fillStyle = grad;
        g.fillRect(x + padX, bayTop, bayW, bayH);

        // Fine vertical louver ribs
        g.strokeStyle = 'rgba(20, 22, 18, 0.55)';
        g.lineWidth = 2;
        for (let lx = x + padX + 10; lx < x + padX + bayW; lx += 12) {
          g.beginPath();
          g.moveTo(lx, bayTop);
          g.lineTo(lx, bayTop + bayH);
          g.stroke();
        }

        // Cross-braced X framing (upper & lower bay panels)
        g.strokeStyle = '#3f4338';
        g.lineWidth = 7;
        g.strokeRect(x + padX, bayTop, bayW, bayH);
        const midY = bayTop + bayH * 0.5;
        g.beginPath();
        g.moveTo(x + padX, midY);
        g.lineTo(x + padX + bayW, midY);
        g.stroke();

        g.strokeStyle = '#373b30';
        g.lineWidth = 5;
        // Upper X-brace
        g.beginPath();
        g.moveTo(x + padX + 4, bayTop + 4);
        g.lineTo(x + padX + bayW - 4, midY - 4);
        g.moveTo(x + padX + bayW - 4, bayTop + 4);
        g.lineTo(x + padX + 4, midY - 4);
        // Lower X-brace
        g.moveTo(x + padX + 4, midY + 4);
        g.lineTo(x + padX + bayW - 4, bayTop + bayH - 4);
        g.moveTo(x + padX + bayW - 4, midY + 4);
        g.lineTo(x + padX + 4, bayTop + bayH - 4);
        g.stroke();

        // Dark vertical structural mullion edge shadow
        g.fillStyle = '#242820';
        g.fillRect(x, 0, 5, h);
      }

      // Subtle pale-cyan / warm-olive backlit strip along lower bay
      const stripY = bayTop + bayH - 22;
      const stripGrad = g.createLinearGradient(0, stripY - 12, 0, stripY + 18);
      if (emissiveOnly) {
        stripGrad.addColorStop(0, 'rgba(130, 175, 160, 0)');
        stripGrad.addColorStop(0.55, 'rgba(178, 206, 175, 0.42)');
        stripGrad.addColorStop(1, 'rgba(210, 214, 152, 0.22)');
      } else {
        stripGrad.addColorStop(0, 'rgba(160, 190, 170, 0)');
        stripGrad.addColorStop(0.55, 'rgba(195, 214, 182, 0.48)');
        stripGrad.addColorStop(1, 'rgba(218, 218, 162, 0.3)');
      }
      g.fillStyle = stripGrad;
      g.fillRect(x + padX + 4, stripY - 10, bayW - 8, 28);
    }

    if (!emissiveOnly) {
      // Horizontal floor/ceiling girder bands
      g.fillStyle = '#2a2e25';
      g.fillRect(0, 0, w, 20);
      g.fillRect(0, h - 22, w, 22);
      g.fillStyle = '#484d40';
      g.fillRect(0, 20, w, 4);
      g.fillRect(0, h - 25, w, 3);
    }
  };

  const map = makeCanvasTexture(512, 512, (g, w, h) => drawWall(g, w, h, false), { repeatX, repeatY });
  const emissiveMap = makeCanvasTexture(512, 512, (g, w, h) => drawWall(g, w, h, true), { repeatX, repeatY });
  return { map, emissiveMap };
}

// Diagonal brown-and-cream hazard striping matching 地下遠征艇室.jpg.
function makeHazardStripeTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#e6e2cf';
      g.fillRect(0, 0, w, h);

      // Diagonal dark-brown stripes (tile-seamless 45-degree stripes)
      g.fillStyle = '#5a3b28';
      const period = 128;
      const stripeW = 58;
      for (let offset = -h; offset < w + h; offset += period) {
        g.beginPath();
        g.moveTo(offset, h);
        g.lineTo(offset + stripeW, h);
        g.lineTo(offset + stripeW + h, 0);
        g.lineTo(offset + h, 0);
        g.closePath();
        g.fill();
      }

      // Subtle industrial shading gradient top-to-bottom & edge trim
      const shade = g.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, 'rgba(255, 252, 238, 0.14)');
      shade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(1, 'rgba(28, 22, 16, 0.22)');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);

      // Crisp cream-gray top and bottom coping seams
      g.fillStyle = '#d8d9cc';
      g.fillRect(0, 0, w, 18);
      g.fillRect(0, h - 18, w, 18);
      g.fillStyle = '#6f6e5f';
      g.fillRect(0, 18, w, 4);
      g.fillRect(0, h - 22, w, 4);
    },
    { repeatX: 1, repeatY: 1 },
  );
}

// Vertical-seam armored blast gate texture for the far north launch door.
function makeBlastGateTexture() {
  return makeCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#2d3128';
    g.fillRect(0, 0, w, h);

    // 8 tall vertical armored slats
    const cols = 8;
    const cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const grad = g.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
      grad.addColorStop(0, '#252921');
      grad.addColorStop(0.15, '#34392e');
      grad.addColorStop(0.85, '#2e3229');
      grad.addColorStop(1, '#20231c');
      g.fillStyle = grad;
      g.fillRect(i * cw, 0, cw, h);
    }

    // Crisp dark vertical seams & heavy center split
    g.strokeStyle = '#171914';
    g.lineWidth = 4;
    for (let i = 0; i <= cols; i++) {
      g.beginPath();
      g.moveTo(i * cw, 0);
      g.lineTo(i * cw, h);
      g.stroke();
    }
    g.fillStyle = '#121410';
    g.fillRect(w / 2 - 5, 0, 10, h);

    // Horizontal reinforcement ribs & lower hazard threshold band
    g.strokeStyle = '#1c1f19';
    g.lineWidth = 3;
    for (const fy of [0.22, 0.48, 0.74, 0.92]) {
      g.beginPath();
      g.moveTo(0, fy * h);
      g.lineTo(w, fy * h);
      g.stroke();
    }
  });
}

// Build sloped octagonal frustum with exact CylinderGeometry(rTop, rBot, h, 8) rotated PI/8 dimensions,
// cleanly notched on the south (+Z) face for the embedded white staircase (zero clipping).
function buildNotchedOctagonWalls(rTop, rBot, height, stairHalfW) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const pushQuad = (a, b, c, d, u0, u1) => {
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Angles for rotated octagon (flat cardinal faces at N, S, E, W)
  const vertsTop = [];
  const vertsBot = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const sx = Math.sin(ang);
    const cz = Math.cos(ang);
    vertsTop.push([rTop * sx, height, rTop * cz]);
    vertsBot.push([rBot * sx, 0, rBot * cz]);
  }

  // Face k goes from vertex k to vertex (k+1)%8 in CCW order looking from outside
  // Vertex 7 is (-sin22.5, cos22.5) and Vertex 0 is (+sin22.5, cos22.5) -> Face 7 is the flat SOUTH (+Z) face!
  const tileWorldLen = 5.4;
  for (let k = 0; k < 8; k++) {
    const kNext = (k + 1) % 8;
    const b0 = vertsBot[k];
    const b1 = vertsBot[kNext];
    const t0 = vertsTop[k];
    const t1 = vertsTop[kNext];
    const faceLen = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]);
    const uSpan = faceLen / tileWorldLen;

    if (k === 7) {
      // South face (+Z): b0.x < 0, b1.x > 0; split into left wing (b0.x .. -stairHalfW) and right wing (+stairHalfW .. b1.x)
      const zBot = b0[2];
      const zTop = t0[2];
      const leftLen = Math.max(0.1, -stairHalfW - b0[0]);
      const rightLen = Math.max(0.1, b1[0] - stairHalfW);
      pushQuad(
        b0,
        [-stairHalfW, 0, zBot],
        [-stairHalfW, height, zTop],
        t0,
        0,
        leftLen / tileWorldLen,
      );
      pushQuad(
        [stairHalfW, 0, zBot],
        b1,
        t1,
        [stairHalfW, height, zTop],
        0,
        rightLen / tileWorldLen,
      );
    } else {
      pushQuad(b0, b1, t1, t0, 0, uSpan);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Build flat octagonal top deck with clean rectangular stair cutout on the south edge.
function buildNotchedOctagonDeck(rTop, stairHalfW, recessDepth) {
  const shape = new THREE.Shape();
  // Shape lives in XY, then rotated -PI/2 around X so shape X -> world X and shape Y -> world -Z!
  // So world +Z (south) corresponds to shape -Y.
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    // world x = rTop * sin(ang), world z = rTop * cos(ang) => shape y = -world z
    pts.push([rTop * Math.sin(ang), -rTop * Math.cos(ang)]);
  }
  const southY = pts[0][1]; // negative (-15.244)
  const notchTopY = southY + recessDepth;

  // Start at right corner of notch on south edge, trace CCW around octagon back to left corner of notch
  shape.moveTo(stairHalfW, southY);
  for (let i = 0; i < 8; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.lineTo(-stairHalfW, southY);
  shape.lineTo(-stairHalfW, notchTopY);
  shape.lineTo(stairHalfW, notchTopY);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Build an octagonal ring (for top coping trim & recessed docking rings).
function buildOctagonRingGeometry(outerR, innerR, height = 0.08) {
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

// Detailed BORDER Trion Expedition Vessel (遠征艇) parked on the central octagonal platform.
function buildBorderAwayShip(ctx, baseX, baseY, baseZ) {
  const ship = new THREE.Group();
  ship.name = 'BORDER Away Ship';
  ship.position.set(baseX, baseY, baseZ);
  ctx.root.add(ship);

  const hullGunmetal = ctx.mat('#5d6970', { roughness: 0.44, metalness: 0.56 });
  const hullDark = ctx.mat('#2a363f', { roughness: 0.52, metalness: 0.62 });
  const hullLight = ctx.mat('#8b9aa3', { roughness: 0.38, metalness: 0.45 });
  const hullAccent = ctx.mat('#414f58', { roughness: 0.48, metalness: 0.54 });
  const deckSteel = ctx.mat('#353f46', { roughness: 0.65, metalness: 0.45 });
  const chromeMat = ctx.mat('#b7c7d1', { roughness: 0.25, metalness: 0.8 });
  const cyanGlow = ctx.mat('#55e9ed', { basic: true });
  const cyanEmissive = ctx.mat('#4fe2ea', {
    emissive: '#55e9ed',
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.2,
  });
  const amberStrobe = ctx.mat('#f6c95e', { basic: true });
  const redStrobe = ctx.mat('#ef5b5b', { basic: true });

  const addPart = (geo, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    ship.add(m);
    return m;
  };

  // --- 1. Faceted Armored Main Fuselage (~23.5 m long along Z, prow facing +Z toward stairs) ---
  // Custom faceted octagonal-bevel cross-section extruded along the main midbody (z: -9.5 to +6.5)
  const bodyProfile = new THREE.Shape();
  bodyProfile.moveTo(-2.3, 1.35);
  bodyProfile.lineTo(2.3, 1.35);
  bodyProfile.lineTo(3.35, 2.25);
  bodyProfile.lineTo(3.35, 3.65);
  bodyProfile.lineTo(2.45, 4.55);
  bodyProfile.lineTo(-2.45, 4.55);
  bodyProfile.lineTo(-3.35, 3.65);
  bodyProfile.lineTo(-3.35, 2.25);
  bodyProfile.closePath();

  const midBodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
    depth: 15.6,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.3,
    bevelSegments: 2,
  });
  midBodyGeo.translate(0, 0, -9.8);
  addPart(midBodyGeo, hullGunmetal, 0, 0, 0);

  // Dark armored lower ventral keel & undercarriage spine
  addPart(new THREE.BoxGeometry(4.4, 0.85, 16.4), hullDark, 0, 1.42, -1.8);
  addPart(new THREE.BoxGeometry(5.6, 0.55, 13.8), hullAccent, 0, 1.85, -2.0);

  // Off-white / light-slate upper dorsal armored carapace plates
  const carapaceShape = new THREE.Shape();
  carapaceShape.moveTo(-2.25, 4.45);
  carapaceShape.lineTo(2.25, 4.45);
  carapaceShape.lineTo(1.75, 5.2);
  carapaceShape.lineTo(-1.75, 5.2);
  carapaceShape.closePath();
  const carapaceGeo = new THREE.ExtrudeGeometry(carapaceShape, {
    depth: 14.4,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.22,
    bevelSegments: 2,
  });
  carapaceGeo.translate(0, 0, -9.4);
  addPart(carapaceGeo, hullLight, 0, 0, 0);

  // Armored panel rib bands wrapping around midbody
  for (const rz of [-7.6, -4.0, -0.4, 3.2]) {
    addPart(new THREE.BoxGeometry(7.02, 0.16, 0.26), hullDark, 0, 3.0, rz);
    addPart(new THREE.BoxGeometry(4.35, 0.14, 0.32), hullAccent, 0, 5.24, rz);
  }

  // --- 2. Sleek Sloped Armored Prow / Bow Nose (z: +5.8 to +11.6) ---
  // Tapered faceted bow core (rotated cylinder/frustum shaped to sleek wedge)
  const prowMain = new THREE.CylinderGeometry(1.1, 3.2, 5.6, 6);
  prowMain.rotateX(Math.PI / 2);
  prowMain.scale(1.06, 0.58, 1);
  addPart(prowMain, hullGunmetal, 0, 2.85, 8.6);

  // Upper sloped off-white nose hood
  addPart(new THREE.BoxGeometry(3.8, 0.52, 5.2), hullLight, 0, 4.18, 7.55, 0.24, 0, 0);
  addPart(new THREE.BoxGeometry(2.5, 0.42, 3.2), hullLight, 0, 3.32, 10.1, 0.3, 0, 0);
  // Bow tip bumper & cyan forward sensor slits
  addPart(new THREE.BoxGeometry(2.15, 0.62, 0.9), hullDark, 0, 2.75, 11.45, 0.18, 0, 0);
  addPart(new THREE.BoxGeometry(1.75, 0.12, 0.22), cyanGlow, 0, 2.95, 11.88);
  for (const side of [-1, 1]) {
    addPart(new THREE.BoxGeometry(0.18, 0.2, 3.4), cyanEmissive, side * 2.42, 3.1, 7.9, 0, side * -0.26, 0);
    // Angled bow cheek armor plates
    addPart(new THREE.BoxGeometry(0.55, 1.55, 5.4), hullAccent, side * 2.45, 2.75, 8.2, 0, side * -0.28, side * 0.12);
  }

  // --- 3. Elevated Bridge Superstructure & Glowing Cyan Panoramic Visor ---
  addPart(new THREE.BoxGeometry(3.75, 1.35, 5.8), hullGunmetal, 0, 5.65, 2.2);
  addPart(new THREE.BoxGeometry(3.25, 0.48, 5.2), hullLight, 0, 6.45, 1.8);
  // Sloped bridge brow visor hood
  addPart(new THREE.BoxGeometry(3.55, 0.28, 1.55), hullLight, 0, 6.22, 4.75, 0.25, 0, 0);
  // Recessed dark bridge frame
  addPart(new THREE.BoxGeometry(3.45, 0.82, 2.1), hullDark, 0, 5.68, 4.45);
  // Glowing cyan panoramic bridge visor (front + angled side windows)
  const visorFront = addPart(new THREE.BoxGeometry(2.95, 0.56, 0.14), cyanEmissive, 0, 5.68, 5.48, -0.18, 0, 0);
  for (const side of [-1, 1]) {
    addPart(new THREE.BoxGeometry(0.14, 0.52, 1.55), cyanEmissive, side * 1.72, 5.68, 4.42, 0, side * 0.15, 0);
    // Crisp dark mullions dividing the panoramic glass
    addPart(new THREE.BoxGeometry(0.09, 0.62, 0.18), hullDark, side * 0.85, 5.68, 5.52, -0.18, 0, 0);
  }

  // Dorsal command spine / armored ridge extending aft from bridge
  addPart(new THREE.BoxGeometry(1.65, 1.05, 8.8), hullAccent, 0, 5.72, -5.0);
  addPart(new THREE.BoxGeometry(1.15, 0.34, 8.2), hullLight, 0, 6.32, -5.1);
  // Glowing cyan Trion spine vents along the dorsal ridge
  for (const side of [-1, 1]) {
    addPart(new THREE.BoxGeometry(0.1, 0.14, 7.2), cyanEmissive, side * 0.86, 5.82, -5.0);
  }

  // Twin dorsal comms / Trion sensor masts + navigation strobes
  const mastBeacons = [];
  for (const side of [-1, 1]) {
    const mx = side * 0.92;
    addPart(new THREE.BoxGeometry(0.24, 0.55, 0.72), hullDark, mx, 6.72, 0.8);
    addPart(new THREE.CylinderGeometry(0.045, 0.085, 1.55, 10), chromeMat, mx, 7.45, 0.52, -0.22, 0, 0);
    addPart(new THREE.BoxGeometry(0.55, 0.08, 0.14), hullLight, mx, 7.65, 0.45);
    const beacon = addPart(
      new THREE.SphereGeometry(0.11, 10, 10),
      side < 0 ? redStrobe : cyanGlow,
      mx,
      8.18,
      0.34,
    );
    mastBeacons.push(beacon);
  }
  // Aft dorsal stabilizer fin
  addPart(new THREE.BoxGeometry(0.28, 1.55, 3.1), hullGunmetal, 0, 6.65, -8.4, -0.28, 0, 0);
  addPart(new THREE.BoxGeometry(0.32, 0.22, 2.8), hullLight, 0, 7.38, -8.65, -0.28, 0, 0);

  // --- 4. Circular BORDER Emblems on Both Flanks ---
  const emblemTex = makeBorderEmblemTexture();
  const emblemMat = emblemTex
    ? new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, toneMapped: false })
    : cyanGlow;
  for (const side of [-1, 1]) {
    // Raised armored circular bezel
    addPart(
      new THREE.CylinderGeometry(1.16, 1.22, 0.12, 28),
      hullDark,
      side * 3.38,
      3.1,
      1.1,
      0,
      0,
      Math.PI / 2,
    );
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.06, 32), emblemMat);
    disc.position.set(side * 3.47, 3.1, 1.1);
    disc.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    ship.add(disc);
  }

  // --- 5. Heavy Lateral Trion Propulsion Nacelles (Port & Starboard) ---
  const engineGlowMeshes = [visorFront];
  for (const side of [-1, 1]) {
    const nx = side * 4.85;
    const nz = -2.8;

    // Thick angled wing pylon connecting hull to nacelle
    addPart(new THREE.BoxGeometry(2.3, 0.72, 6.8), hullAccent, side * 3.85, 2.85, nz + 0.4, 0, 0, side * -0.14);
    addPart(new THREE.BoxGeometry(2.2, 0.24, 1.2), hullLight, side * 3.85, 3.12, nz + 3.65, 0, 0, side * -0.14);

    // Main faceted nacelle housing
    addPart(new THREE.BoxGeometry(2.25, 2.25, 11.4), hullGunmetal, nx, 2.85, nz);
    addPart(new THREE.BoxGeometry(1.85, 0.46, 10.6), hullLight, nx, 4.08, nz - 0.15);
    addPart(new THREE.BoxGeometry(2.42, 0.55, 9.6), hullDark, nx, 2.15, nz - 0.2);
    // Outer armored side winglet / heat sink fin
    addPart(new THREE.BoxGeometry(0.85, 0.24, 5.4), hullLight, nx + side * 1.25, 2.85, nz - 2.2, 0, 0, side * -0.25);
    // Lateral cyan Trion energy conduit strip along outer nacelle flank
    engineGlowMeshes.push(
      addPart(new THREE.BoxGeometry(0.1, 0.2, 8.2), cyanEmissive, nx + side * 1.15, 3.05, nz - 0.2),
    );

    // Forward glowing cyan Trion intake grid + dark horizontal louvers
    addPart(new THREE.BoxGeometry(1.95, 1.75, 0.55), hullDark, nx, 2.85, nz + 5.75);
    engineGlowMeshes.push(
      addPart(new THREE.BoxGeometry(1.58, 1.38, 0.12), cyanEmissive, nx, 2.85, nz + 5.95),
    );
    for (const ly of [-0.46, -0.15, 0.16, 0.47]) {
      addPart(new THREE.BoxGeometry(1.75, 0.09, 0.28), hullDark, nx, 2.85 + ly, nz + 6.02);
    }

    // Rear circular thruster nozzle bell on each nacelle + glowing cyan core ring
    const nozzleGeo = new THREE.CylinderGeometry(0.82, 1.02, 1.55, 24);
    nozzleGeo.rotateX(Math.PI / 2);
    addPart(nozzleGeo, hullDark, nx, 2.85, nz - 6.35);
    const nozzleRim = new THREE.TorusGeometry(0.86, 0.1, 12, 24);
    engineGlowMeshes.push(addPart(nozzleRim, cyanEmissive, nx, 2.85, nz - 7.05));
    engineGlowMeshes.push(
      addPart(new THREE.CircleGeometry(0.72, 24), cyanGlow, nx, 2.85, nz - 7.02, 0, Math.PI, 0),
    );
  }

  // Twin central rear main thruster nozzles on the stern (-Z)
  addPart(new THREE.BoxGeometry(4.8, 2.35, 1.5), hullDark, 0, 2.9, -10.55);
  for (const side of [-1, 1]) {
    const sternNozzle = new THREE.CylinderGeometry(0.78, 0.96, 1.45, 24);
    sternNozzle.rotateX(Math.PI / 2);
    addPart(sternNozzle, hullDark, side * 1.35, 2.85, -11.45);
    engineGlowMeshes.push(addPart(new THREE.TorusGeometry(0.8, 0.095, 12, 24), cyanEmissive, side * 1.35, 2.85, -12.12));
    engineGlowMeshes.push(
      addPart(new THREE.CircleGeometry(0.68, 24), cyanGlow, side * 1.35, 2.85, -12.08, 0, Math.PI, 0),
    );
  }

  // --- 6. Four Sturdy Angled Landing Gear Struts Anchored to the Octagonal Docking Ring ---
  const gearPositions = [
    [-3.4, 5.4],
    [3.4, 5.4],
    [-3.7, -5.8],
    [3.7, -5.8],
  ];
  for (const [gx, gz] of gearPositions) {
    const side = Math.sign(gx);
    // Heavy octagonal/square steel landing footpad resting flush on y = 0 (world y = 3.0)
    addPart(new THREE.BoxGeometry(1.55, 0.24, 1.95), hullDark, gx, 0.12, gz);
    addPart(new THREE.BoxGeometry(1.2, 0.18, 1.55), deckSteel, gx, 0.3, gz);
    // Corner amber clearance light on pad
    addPart(new THREE.BoxGeometry(0.24, 0.1, 0.24), amberStrobe, gx + side * 0.62, 0.26, gz + 0.72);
    // Main angled hydraulic shock strut rising into fuselage underside
    addPart(
      new THREE.CylinderGeometry(0.22, 0.28, 1.95, 12),
      hullAccent,
      gx - side * 0.42,
      1.15,
      gz,
      0,
      0,
      side * 0.42,
    );
    // Chrome inner hydraulic piston sleeve
    addPart(
      new THREE.CylinderGeometry(0.14, 0.14, 0.9, 10),
      chromeMat,
      gx - side * 0.26,
      0.85,
      gz,
      0,
      0,
      side * 0.42,
    );
    // Secondary diagonal torque brace
    addPart(
      new THREE.CylinderGeometry(0.1, 0.1, 1.75, 8),
      hullDark,
      gx - side * 0.72,
      1.12,
      gz - 0.55,
      0.35,
      0,
      side * 0.5,
    );
  }

  // --- 7. Extended Forward Boarding Ramp / Hatch Facing the Front Stairs ---
  // Slopes smoothly from forward ventral hatch (z = +8.8, y = 1.55) down to deck (z = +12.6, y = 0.04)
  const rampLen = 4.15;
  const rampPitch = Math.atan2(1.42, 3.85);
  addPart(new THREE.BoxGeometry(2.45, 0.18, rampLen), deckSteel, 0, 0.74, 10.65, rampPitch, 0, 0);
  // Anti-slip metal tread ribs across the boarding ramp
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const rz = 8.85 + t * 3.55;
    const ry = 1.46 - t * 1.32;
    addPart(new THREE.BoxGeometry(2.1, 0.05, 0.12), hullLight, 0, ry, rz, rampPitch, 0, 0);
  }
  // Glowing cyan guide rails flanking both edges of the boarding ramp
  for (const side of [-1, 1]) {
    addPart(new THREE.BoxGeometry(0.12, 0.22, rampLen), hullDark, side * 1.24, 0.88, 10.65, rampPitch, 0, 0);
    addPart(new THREE.BoxGeometry(0.06, 0.07, rampLen - 0.15), cyanGlow, side * 1.24, 1.02, 10.65, rampPitch, 0, 0);
    addPart(new THREE.BoxGeometry(0.08, 0.72, 0.08), hullLight, side * 1.24, 0.36, 12.55);
    addPart(new THREE.BoxGeometry(0.08, 0.72, 0.08), hullLight, side * 1.24, 1.15, 10.45);
    addPart(new THREE.BoxGeometry(0.06, 0.05, rampLen), cyanGlow, side * 1.24, 1.48, 10.65, rampPitch, 0, 0);
  }
  // Illuminated ventral boarding airlock doorway frame beneath the prow
  addPart(new THREE.BoxGeometry(2.75, 1.6, 0.35), hullDark, 0, 2.05, 8.65);
  addPart(new THREE.BoxGeometry(2.15, 1.25, 0.12), cyanEmissive, 0, 2.05, 8.84);

  // --- 8. Solid Collision Boxes for Hull, Nacelles, Landing Gear & Ramp ---
  // Leaves generous walkable perimeter deck all around the Away Ship on y = 3.0!
  ctx.collision.add({ x: baseX, y: baseY, z: baseZ - 1.2, w: 6.9, h: 7.4, d: 21.8 });
  ctx.collision.add({ x: baseX - 4.85, y: baseY, z: baseZ - 2.8, w: 2.55, h: 4.5, d: 13.0 });
  ctx.collision.add({ x: baseX + 4.85, y: baseY, z: baseZ - 2.8, w: 2.55, h: 4.5, d: 13.0 });
  // Forward landing gear pads & boarding ramp zone
  ctx.collision.add({ x: baseX - 3.4, y: baseY, z: baseZ + 5.4, w: 1.65, h: 2.2, d: 2.05 });
  ctx.collision.add({ x: baseX + 3.4, y: baseY, z: baseZ + 5.4, w: 1.65, h: 2.2, d: 2.05 });
  ctx.collision.add({ x: baseX, y: baseY, z: baseZ + 10.6, w: 2.7, h: 2.0, d: 3.9 });

  // Subtle standby Trion core pulsing animation
  ctx.updaters.push((_dt, elapsed) => {
    const pulse = 1.05 + 0.28 * Math.sin(elapsed * 2.4);
    cyanEmissive.emissiveIntensity = pulse;
    const blink = Math.sin(elapsed * 3.6) > 0.25 ? 1 : 0.35;
    for (const b of mastBeacons) b.scale.setScalar(0.85 + 0.25 * blink);
  });

  return ship;
}

export function buildHangarFloor() {
  const ctx = createFloorContext({
    floorId: 'B2',
    bg: '#191b16',
    fog: ['#1f221b', 110, 290],
    ambientColor: '#d9d8ba',
    ambientGround: '#2f3228',
    ambientIntensity: 1.55,
    keyColor: '#f5ecc9',
    keyIntensity: 1.25,
    keyPos: [0, 55, -20],
    fillColor: '#8ba8a4',
    fillIntensity: 0.6,
    fillPos: [-45, 30, -90],
  });

  // Focused non-shadow accent lights for Away Ship metallic highlights & hangar atmosphere
  const shipKey = new THREE.PointLight('#f7f0cf', 1.4, 72, 1.4);
  shipKey.position.set(0, 18.5, -50);
  ctx.scene.add(shipKey);
  const thrusterFill = new THREE.PointLight('#6ceef5', 0.9, 36, 1.5);
  thrusterFill.position.set(0, 6.5, -66);
  ctx.scene.add(thrusterFill);

  const hallCenterZ = (HALL.zMin + HALL.zMax) / 2; // -52

  // =========================================================================
  // 1. SIGNATURE GLOWING PALE-YELLOW GEOMETRIC TRION-CIRCUIT FLOOR & TRACKS
  // =========================================================================
  const floorTextures = makeTrionFloorTextures();
  const floorMat = floorTextures.map
    ? ctx.mat('#ffffff', {
        map: floorTextures.map,
        emissiveMap: floorTextures.emissiveMap,
        emissive: '#f5eb8e',
        emissiveIntensity: 1.05,
        roughness: 0.72,
        metalness: 0.22,
      })
    : ctx.mat('#49493b', { roughness: 0.74, metalness: 0.22 });

  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.depth), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, hallCenterZ);
  ctx.root.add(floorMesh);

  // Dual sets of recessed dark-charcoal parallel tracks down the entire hangar
  const trackTrenchMat = ctx.mat('#1b1d17', { roughness: 0.85, metalness: 0.25 });
  const trackRailMat = ctx.mat('#3a3e34', { roughness: 0.42, metalness: 0.68 });
  const trackCurbMat = ctx.mat('#5d5f50', { roughness: 0.65, metalness: 0.3 });

  for (const tx of [-31.0, -10.5, 10.5, 31.0]) {
    const trackLen = HALL.depth - 2.0; // z = -119 .. +15
    ctx.box(tx, 0, hallCenterZ, 1.18, 0.02, trackLen, trackTrenchMat);
    ctx.box(tx - 0.34, 0.01, hallCenterZ, 0.14, 0.055, trackLen, trackRailMat);
    ctx.box(tx + 0.34, 0.01, hallCenterZ, 0.14, 0.055, trackLen, trackRailMat);
    ctx.box(tx - 0.62, 0, hallCenterZ, 0.1, 0.03, trackLen, trackCurbMat);
    ctx.box(tx + 0.62, 0, hallCenterZ, 0.1, 0.03, trackLen, trackCurbMat);
  }

  // =========================================================================
  // 2. DARK GRIDDED ARMORED CEILING, TRUSSES & INDUSTRIAL LIGHT STRIPS
  // =========================================================================
  const ceilingTex = makeCeilingTexture();
  const ceilingMat = ceilingTex
    ? ctx.mat('#ffffff', { map: ceilingTex, roughness: 0.82, metalness: 0.3 })
    : ctx.mat('#21241d', { roughness: 0.82, metalness: 0.3 });

  const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.depth), ceilingMat);
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, HALL.height, hallCenterZ);
  ctx.root.add(ceilingMesh);

  // Dark perimeter ceiling chamfer coves & transverse armored structural beams
  const beamMat = ctx.mat('#1f221b', { roughness: 0.78, metalness: 0.38 });
  const lightStripMat = ctx.mat('#f4edd0', { basic: true });

  // Angled upper wall-to-ceiling coves along west & east
  for (const side of [-1, 1]) {
    ctx.box(side * 46.2, 21.4, hallCenterZ, 3.8, 2.6, HALL.depth, beamMat);
    ctx.box(side * 44.0, 22.8, hallCenterZ, 3.0, 1.2, HALL.depth, beamMat);
  }
  // Transverse structural ceiling girders
  for (const bz of [-106, -84, -62, -42, -20, 2]) {
    ctx.box(0, 22.6, bz, HALL.width - 4, 1.4, 1.6, beamMat);
  }
  // Recessed warm-white industrial ceiling light strips
  for (const lx of [-28, -14, 14, 28]) {
    for (const lz of [-95, -73, -52, -31, -9]) {
      ctx.box(lx, 23.62, lz, 1.1, 0.16, 12.5, '#171914');
      ctx.box(lx, 23.56, lz, 0.55, 0.08, 11.4, lightStripMat);
    }
  }
  // Central overhead ceiling light frame directly illuminating the Away Ship
  for (const ox of [-6.5, 6.5]) {
    ctx.box(ox, 23.58, -52, 0.75, 0.1, 18.0, lightStripMat);
  }
  for (const oz of [-61, -43]) {
    ctx.box(0, 23.58, oz, 13.5, 0.1, 0.75, lightStripMat);
  }

  // =========================================================================
  // 3. OUTER PERIMETER WALLS & THREE-TIER INSPECTION GALLERIES (y=4.5, 9, 13.5)
  // =========================================================================
  const sideWallTex = makeGalleryWallTextures(14, 4);
  const sideWallMat = sideWallTex.map
    ? ctx.mat('#ffffff', {
        map: sideWallTex.map,
        emissiveMap: sideWallTex.emissiveMap,
        emissive: '#c8d9b8',
        emissiveIntensity: 0.45,
        roughness: 0.78,
        metalness: 0.28,
      })
    : ctx.mat('#32362c', { roughness: 0.78, metalness: 0.28 });

  const endWallTex = makeGalleryWallTextures(4, 4);
  const endWallMat = endWallTex.map
    ? ctx.mat('#ffffff', {
        map: endWallTex.map,
        emissiveMap: endWallTex.emissiveMap,
        emissive: '#c8d9b8',
        emissiveIntensity: 0.42,
        roughness: 0.78,
        metalness: 0.28,
      })
    : ctx.mat('#32362c', { roughness: 0.78, metalness: 0.28 });

  const frameDarkMat = ctx.mat('#2b2f26', { roughness: 0.72, metalness: 0.35 });
  const wallTrimMat = ctx.mat('#3f4338', { roughness: 0.7, metalness: 0.3 });

  // Solid boundary shells (West & East)
  ctx.box(HALL.xMin - 0.5, 0, hallCenterZ, 1.0, HALL.height, HALL.depth, frameDarkMat, { solid: true });
  ctx.box(HALL.xMax + 0.5, 0, hallCenterZ, 1.0, HALL.height, HALL.depth, frameDarkMat, { solid: true });

  // Textured inner side walls (y = 0..18) + upper dark frieze (y = 18..24)
  for (const side of [-1, 1]) {
    const wx = side * 47.92;
    const wallPlane = new THREE.Mesh(new THREE.PlaneGeometry(HALL.depth, 18.0), sideWallMat);
    wallPlane.position.set(wx, 9.0, hallCenterZ);
    wallPlane.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    ctx.root.add(wallPlane);
    ctx.box(side * 47.65, 18.0, hallCenterZ, 0.7, 6.0, HALL.depth, frameDarkMat);

    // Structural vertical pilasters along side walls every 16 m
    for (let pz = -112; pz <= 8; pz += 16) {
      ctx.box(side * 47.55, 0, pz, 0.85, 21.5, 0.9, frameDarkMat);
    }

    // Ground-floor recessed double industrial doors (matching 地下遠征艇室.jpg bottom-left)
    for (const dz of [-82, -46, -14]) {
      ctx.box(side * 47.72, 0, dz, 0.4, 3.4, 3.4, '#24271f');
      ctx.box(side * 47.56, 0.05, dz - 0.76, 0.16, 3.1, 1.42, '#413e33');
      ctx.box(side * 47.56, 0.05, dz + 0.76, 0.16, 3.1, 1.42, '#413e33');
      ctx.box(side * 47.52, 3.25, dz, 0.25, 0.25, 3.5, '#595d4f');
    }
  }

  // Solid North boundary wall (z = -120)
  ctx.box(0, 0, HALL.zMin - 0.5, HALL.width + 2, HALL.height, 1.0, frameDarkMat, { solid: true });

  // Textured North flanking walls (left & right of the central 24 m blast gate)
  for (const side of [-1, 1]) {
    const flankW = 35.5;
    const fx = side * (12.5 + flankW / 2); // ±30.25
    const northPlane = new THREE.Mesh(new THREE.PlaneGeometry(flankW, 18.0), endWallMat);
    northPlane.position.set(fx, 9.0, HALL.zMin + 0.08);
    ctx.root.add(northPlane);
    ctx.box(fx, 18.0, HALL.zMin + 0.35, flankW, 6.0, 0.7, frameDarkMat);
  }

  // Solid South boundary wall (z = +16) split cleanly around the central elevator doorway
  ctx.box(-25.2, 0, HALL.zMax + 0.4, 45.6, HALL.height, 0.8, frameDarkMat, { solid: true });
  ctx.box(25.2, 0, HALL.zMax + 0.4, 45.6, HALL.height, 0.8, frameDarkMat, { solid: true });
  ctx.box(0, 4.05, HALL.zMax + 0.4, 5.2, HALL.height - 4.05, 0.8, frameDarkMat, { solid: true });

  for (const side of [-1, 1]) {
    const southFlankW = 45.0;
    const sx = side * (2.5 + southFlankW / 2);
    const southPlane = new THREE.Mesh(new THREE.PlaneGeometry(southFlankW, 18.0), endWallMat);
    southPlane.position.set(sx, 9.0, HALL.zMax - 0.06);
    southPlane.rotation.y = Math.PI;
    ctx.root.add(southPlane);
    ctx.box(sx, 18.0, HALL.zMax - 0.3, southFlankW, 6.0, 0.6, frameDarkMat);
  }

  // Three continuous tiers of steel inspection walkways (y = 4.5, 9.0, 13.5) with crisp white-gray picket railings
  const deckSlabMat = ctx.mat('#2d3128', { roughness: 0.7, metalness: 0.45 });
  const fasciaMat = ctx.mat('#c6ccc1', { roughness: 0.55, metalness: 0.3 });
  const tierHeights = [4.5, 9.0, 13.5];

  for (const ty of tierHeights) {
    const isWalkableTier = ty === 4.5;

    // West gallery (x = -48 .. -43.5, z = -119.5 .. 15.5)
    ctx.box(-45.75, ty - 0.28, hallCenterZ, 4.5, 0.28, HALL.depth - 1.0, deckSlabMat, { solid: isWalkableTier });
    ctx.box(-43.52, ty - 0.24, hallCenterZ, 0.14, 0.24, HALL.depth - 1.0, fasciaMat);

    // East gallery (x = 43.5 .. 48, z = -119.5 .. 15.5)
    ctx.box(45.75, ty - 0.28, hallCenterZ, 4.5, 0.28, HALL.depth - 1.0, deckSlabMat, { solid: isWalkableTier });
    ctx.box(43.52, ty - 0.24, hallCenterZ, 0.14, 0.24, HALL.depth - 1.0, fasciaMat);

    // Underside corbel support brackets along both side walls
    for (const side of [-1, 1]) {
      for (let kz = -112; kz <= 10; kz += 8) {
        ctx.box(side * 45.7, ty - 0.65, kz, 4.2, 0.38, 0.26, wallTrimMat);
      }
    }

    // West railing: leave opening at z ∈ [-11.45, -8.2] on Tier 1 for the walkable access stairs landing
    if (isWalkableTier) {
      ctx.railing(-43.56, -115.6, -43.56, -11.45, ty, { height: 1.08, color: '#dce2d9', postStep: 0.98, solid: true });
      ctx.railing(-43.56, -8.2, -43.56, 15.2, ty, { height: 1.08, color: '#dce2d9', postStep: 0.98, solid: true });
    } else {
      ctx.railing(-43.56, -115.6, -43.56, 15.2, ty, { height: 1.08, color: '#dce2d9', postStep: 1.05, solid: false });
    }
    // East railing
    ctx.railing(43.56, -115.6, 43.56, 15.2, ty, {
      height: 1.08,
      color: '#dce2d9',
      postStep: 1.05,
      solid: isWalkableTier,
    });

    // North flanking inspection walkways (left & right of the central 24 m blast gate)
    for (const side of [-1, 1]) {
      if (isWalkableTier) {
        // Tier 1 (y = 4.5) cleanly flanks the 6.2 m-tall twin tunnel portals at x = ±29 (x ∈ [±23.8, ±34.2])
        const segOuterX = side * 38.9; // spans ±34.3 .. ±43.5 (width 9.2)
        const segInnerX = side * 18.25; // spans ±12.8 .. ±23.7 (width 10.9)
        ctx.box(segOuterX, ty - 0.28, -117.6, 9.2, 0.28, 4.2, deckSlabMat, { solid: true });
        ctx.box(segOuterX, ty - 0.24, -115.52, 9.2, 0.24, 0.14, fasciaMat);
        ctx.railing(side * 43.5, -115.56, side * 34.4, -115.56, ty, {
          height: 1.08,
          color: '#dce2d9',
          postStep: 0.95,
          solid: true,
        });

        ctx.box(segInnerX, ty - 0.28, -117.6, 10.9, 0.28, 4.2, deckSlabMat, { solid: false });
        ctx.box(segInnerX, ty - 0.24, -115.52, 10.9, 0.24, 0.14, fasciaMat);
        ctx.railing(side * 23.6, -115.56, side * 12.8, -115.56, ty, {
          height: 1.08,
          color: '#dce2d9',
          postStep: 0.95,
          solid: false,
        });
      } else {
        // Tiers 2 & 3 (y = 9.0, 13.5) run continuously above the twin tunnel portals
        const northSegW = 30.8; // ±12.8 .. ±43.6
        const nx = side * 28.2;
        ctx.box(nx, ty - 0.28, -117.6, northSegW, 0.28, 4.2, deckSlabMat);
        ctx.box(nx, ty - 0.24, -115.52, northSegW, 0.24, 0.14, fasciaMat);
        ctx.railing(side * 43.56, -115.56, side * 12.8, -115.56, ty, {
          height: 1.08,
          color: '#dce2d9',
          postStep: 1.05,
          solid: false,
        });
      }
    }
  }

  // Walkable access stairs on west side (x = -42, rising y: 0 -> 4.5) to climb onto 1st-tier inspection gallery!
  ctx.stairs({
    x: -42.0,
    y0: 0,
    z: 1.0,
    width: 2.4,
    rise: 4.5,
    run: 9.2,
    dirZ: -1,
    color: '#494e43',
    treadColor: '#8d9387',
    stringerColor: '#c8cfc3',
    rails: true,
  });
  // Top landing slab seamlessly bridging stairs (z = -8.2) to the West Tier-1 gallery (x = -43.5)
  ctx.box(-42.0, 4.22, -9.8, 3.05, 0.28, 3.3, deckSlabMat, { solid: true });
  ctx.box(-40.5, 4.26, -9.8, 0.12, 0.24, 3.3, fasciaMat);
  ctx.box(-42.0, 4.26, -11.42, 3.05, 0.24, 0.12, fasciaMat);
  // Support columns under the landing
  ctx.box(-40.65, 0, -11.25, 0.28, 4.22, 0.28, frameDarkMat, { solid: true });
  ctx.box(-40.65, 0, -8.35, 0.28, 4.22, 0.28, frameDarkMat, { solid: true });
  // Protective railings on the exposed east & north edges of the landing
  ctx.railing(-40.54, -11.4, -40.54, -8.25, 4.5, { height: 1.08, color: '#dce2d9', postStep: 0.9, solid: true });
  ctx.railing(-43.54, -11.4, -40.54, -11.4, 4.5, { height: 1.08, color: '#dce2d9', postStep: 0.9, solid: true });
  // Directional sign by the gallery stair entrance
  ctx.sign(-42.0, 2.8, 1.4, 2.8, 0.65, 0, 'GALLERY ACCESS · 1F', '檢修廊道登梯（俯瞰遠征艇）', '#e6d672', '#1d2119');

  // =========================================================================
  // 4. CENTRAL SLOPED OCTAGONAL DOCKING PLATFORM (x=0, z=-52, y=0..3.0)
  // =========================================================================
  const platGroup = new THREE.Group();
  platGroup.name = 'Octagonal Docking Platform';
  platGroup.position.set(PLATFORM.x, 0, PLATFORM.z);
  ctx.root.add(platGroup);

  const hazardTex = makeHazardStripeTexture();
  const hazardMat = hazardTex
    ? ctx.mat('#ffffff', { map: hazardTex, roughness: 0.68, metalness: 0.15 })
    : ctx.mat('#b59f82', { roughness: 0.68, metalness: 0.15 });
  const deckDarkMat = ctx.mat('#3b3c32', { roughness: 0.72, metalness: 0.34 });
  const deckTrimMat = ctx.mat('#d6d9ce', { roughness: 0.56, metalness: 0.22 });
  const ringDarkMat = ctx.mat('#272922', { roughness: 0.65, metalness: 0.48 });
  const ringRimMat = ctx.mat('#626557', { roughness: 0.55, metalness: 0.4 });

  // Sloped octagonal frustum walls (R_top=16.5, R_bot=19.5, h=3.0, flat cardinal faces, notched for front stairs)
  const frustumMesh = new THREE.Mesh(
    buildNotchedOctagonWalls(PLATFORM.rTop, PLATFORM.rBot, PLATFORM.height, PLATFORM.stairHalfW),
    hazardMat,
  );
  platGroup.add(frustumMesh);

  // Flat octagonal top deck at y = 3.0 with clean rectangular notch for the embedded staircase
  const southApothemTop = PLATFORM.rTop * Math.cos(Math.PI / 8); // 15.244
  const stairTopLocalZ = PLATFORM.stairStartZ - PLATFORM.stairRun - PLATFORM.z; // -38.4 - (-52) = +13.6
  const notchDepth = southApothemTop - stairTopLocalZ; // 1.644 m
  const deckMesh = new THREE.Mesh(
    buildNotchedOctagonDeck(PLATFORM.rTop, PLATFORM.stairHalfW, notchDepth),
    deckDarkMat,
  );
  deckMesh.position.y = PLATFORM.height;
  platGroup.add(deckMesh);

  // Crisp cream-gray perimeter coping rim around the octagonal top & base (excluding the stair notch on south edge)
  const topCopingGeo = buildOctagonRingGeometry(PLATFORM.rTop + 0.12, PLATFORM.rTop - 0.52, 0.1);
  // Mask out coping across the stair opening by building 7 clean segments + 2 south flanks
  const addOctagonTrimSegments = (radius, yBase, thickness, height, material, skipStair) => {
    const verts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      verts.push([radius * Math.sin(ang), radius * Math.cos(ang)]);
    }
    for (let k = 0; k < 8; k++) {
      const p0 = verts[k];
      const p1 = verts[(k + 1) % 8];
      const addBar = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const cx = (x0 + x1) / 2;
        const cz = (z0 + z1) / 2;
        const rotY = Math.atan2(-(z1 - z0), x1 - x0);
        const bar = new THREE.Mesh(ctx.cube, material);
        bar.position.set(cx, yBase + height / 2, cz);
        bar.scale.set(len + 0.15, height, thickness);
        bar.rotation.y = rotY;
        platGroup.add(bar);
      };
      if (skipStair && k === 7) {
        addBar(p0[0], p0[1], -PLATFORM.stairHalfW, p0[1]);
        addBar(PLATFORM.stairHalfW, p1[1], p1[0], p1[1]);
      } else {
        addBar(p0[0], p0[1], p1[0], p1[1]);
      }
    }
  };
  topCopingGeo.dispose();
  addOctagonTrimSegments(PLATFORM.rTop - 0.18, PLATFORM.height - 0.02, 0.58, 0.12, deckTrimMat, true);
  addOctagonTrimSegments(PLATFORM.rBot + 0.08, 0.0, 0.45, 0.16, deckTrimMat, true);

  // Recessed double octagonal metallic docking rings on top deck (y = 3.0)
  const outerRingMesh = new THREE.Mesh(buildOctagonRingGeometry(9.4, 8.15, 0.07), ringRimMat);
  outerRingMesh.position.y = PLATFORM.height + 0.01;
  platGroup.add(outerRingMesh);

  const outerRingWell = new THREE.Mesh(buildOctagonRingGeometry(8.15, 4.85, 0.03), ringDarkMat);
  outerRingWell.position.y = PLATFORM.height + 0.005;
  platGroup.add(outerRingWell);

  const innerRingMesh = new THREE.Mesh(buildOctagonRingGeometry(4.85, 3.85, 0.08), ringRimMat);
  innerRingMesh.position.y = PLATFORM.height + 0.01;
  platGroup.add(innerRingMesh);

  // Subtle glowing docking lock ring inset
  const lockGlowMesh = new THREE.Mesh(
    buildOctagonRingGeometry(3.85, 3.65, 0.03),
    ctx.mat('#d9ce78', { basic: true }),
  );
  lockGlowMesh.position.y = PLATFORM.height + 0.015;
  platGroup.add(lockGlowMesh);

  // Radial panel seam channels connecting the docking ring to the octagonal deck rim (matching 地下遠征艇室.jpg)
  for (const ang of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const spoke = new THREE.Mesh(ctx.cube, ringRimMat);
    const rMid = 12.1;
    spoke.position.set(Math.sin(ang) * rMid, PLATFORM.height + 0.02, Math.cos(ang) * rMid);
    spoke.scale.set(0.42, 0.04, 5.6);
    spoke.rotation.y = ang;
    platGroup.add(spoke);
  }

  // Circular inspection hatches on the west deck & recessed utility grate on the east deck (matching 地下遠征艇室.jpg)
  const hatchDarkMat = ctx.mat('#1d1f1a', { roughness: 0.78, metalness: 0.45 });
  for (const [hx, hz, hr] of [
    [-11.2, -3.5, 1.05],
    [-11.2, 0.2, 1.05],
    [-10.8, 3.9, 1.05],
  ]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(hr + 0.16, hr + 0.2, 0.08, 24), ringRimMat);
    collar.position.set(hx, PLATFORM.height + 0.04, hz);
    platGroup.add(collar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.09, 24), hatchDarkMat);
    lid.position.set(hx, PLATFORM.height + 0.045, hz);
    platGroup.add(lid);
  }
  // Southwest square service hatch
  ctx.box(-9.2, PLATFORM.height, PLATFORM.z + 9.2, 2.2, 0.06, 2.2, ringRimMat);
  ctx.box(-9.2, PLATFORM.height + 0.01, PLATFORM.z + 9.2, 1.75, 0.06, 1.75, hatchDarkMat);
  // East recessed rectangular deck bay / grate
  ctx.box(10.8, PLATFORM.height, PLATFORM.z + 1.5, 2.8, 0.07, 6.2, ringRimMat);
  ctx.box(10.8, PLATFORM.height + 0.01, PLATFORM.z + 1.5, 2.3, 0.07, 5.6, hatchDarkMat);

  // Amber & cyan perimeter deck lights at all 8 octagonal corners
  const deckAmberMat = ctx.mat('#f2c866', { basic: true });
  const deckCyanMat = ctx.mat('#55e9ed', { basic: true });
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + Math.PI / 8;
    const lx = (PLATFORM.rTop - 0.85) * Math.sin(ang);
    const lz = (PLATFORM.rTop - 0.85) * Math.cos(ang);
    const housing = new THREE.Mesh(ctx.cube, ringDarkMat);
    housing.position.set(lx, PLATFORM.height + 0.09, lz);
    housing.scale.set(0.55, 0.18, 0.55);
    housing.rotation.y = ang;
    platGroup.add(housing);
    const lamp = new THREE.Mesh(ctx.cube, i % 2 === 0 ? deckAmberMat : deckCyanMat);
    lamp.position.set(lx, PLATFORM.height + 0.18, lz);
    lamp.scale.set(0.36, 0.06, 0.36);
    lamp.rotation.y = ang;
    platGroup.add(lamp);
  }

  // Wide walkable white front staircase ascending cleanly from y = 0 to y = 3.0
  ctx.stairs({
    x: 0,
    y0: 0,
    z: PLATFORM.stairStartZ,
    width: 8.0,
    rise: PLATFORM.height,
    run: PLATFORM.stairRun,
    dirZ: -1,
    color: '#d5d9d0',
    treadColor: '#e8eae3',
    stringerColor: '#bfc5b8',
    rails: false,
  });

  // Crisp off-white concrete cheek walls framing both sides of the white front staircase (matching 地下遠征艇室.jpg)
  for (const side of [-1, 1]) {
    const cx = side * 4.18;
    // Lower sloped stringer cheek along the stairs
    const cheek = new THREE.Mesh(ctx.cube, deckTrimMat);
    const slopeLen = Math.hypot(PLATFORM.stairRun, PLATFORM.height);
    const pitch = Math.atan2(PLATFORM.height, PLATFORM.stairRun);
    cheek.position.set(cx, PLATFORM.height * 0.5 + 0.16, PLATFORM.stairStartZ - PLATFORM.stairRun * 0.5);
    cheek.scale.set(0.32, 0.38, slopeLen + 0.35);
    cheek.rotation.x = pitch;
    ctx.root.add(cheek);
    // Solid backing cheek wall filling triangle under stringer into the platform
    ctx.box(cx, 0, -35.8, 0.32, 2.2, 5.2, '#b8bdb2');
    ctx.box(cx, 0, -37.5, 0.34, 3.06, 2.0, deckTrimMat);
  }

  // Solid walkable collision for the flat octagonal top deck at y = 3.0 (notched cleanly around the stairs!)
  const diag = Math.SQRT1_2;
  const topApothem = 15.22;
  const octagonTopPlanes = [
    [diag, 0, diag, topApothem + diag * PLATFORM.z],
    [-diag, 0, diag, topApothem + diag * PLATFORM.z],
    [diag, 0, -diag, topApothem - diag * PLATFORM.z],
    [-diag, 0, -diag, topApothem - diag * PLATFORM.z],
  ];
  // Main octagonal deck north of the stair top (z ∈ [-67.22, -38.35], x ∈ [-15.22, 15.22], top = 3.0)
  const mainMinZ = PLATFORM.z - topApothem; // -67.22
  const mainMaxZ = -38.35;
  ctx.collision.add({
    x: 0,
    y: 0,
    z: (mainMinZ + mainMaxZ) / 2,
    w: topApothem * 2,
    h: PLATFORM.height,
    d: mainMaxZ - mainMinZ,
    planes: octagonTopPlanes,
  });
  // Front-left & front-right deck wings flanking the stair recess (|x| ∈ [4.32, 15.22], z ∈ [-38.4, -36.78], top = 3.0)
  const wingMinX = 4.32;
  const wingMaxX = topApothem;
  const wingW = wingMaxX - wingMinX;
  const wingMinZ = -38.4;
  const wingMaxZ = PLATFORM.z + topApothem; // -36.78
  for (const side of [-1, 1]) {
    ctx.collision.add({
      x: side * (wingMinX + wingW / 2),
      y: 0,
      z: (wingMinZ + wingMaxZ) / 2,
      w: wingW,
      h: PLATFORM.height,
      d: wingMaxZ - wingMinZ,
      planes: octagonTopPlanes,
    });
  }
  // Lower octagonal skirt collision (y = 0..2.45) so floor-level players don't clip into the sloped hazard walls
  const botApothem = 17.85;
  const octagonBotPlanes = [
    [diag, 0, diag, botApothem + diag * PLATFORM.z],
    [-diag, 0, diag, botApothem + diag * PLATFORM.z],
    [diag, 0, -diag, botApothem - diag * PLATFORM.z],
    [-diag, 0, -diag, botApothem - diag * PLATFORM.z],
  ];
  const skirtBackMinZ = PLATFORM.z - botApothem;
  ctx.collision.add({
    x: 0,
    y: 0,
    z: (skirtBackMinZ + mainMaxZ) / 2,
    w: botApothem * 2,
    h: 2.45,
    d: mainMaxZ - skirtBackMinZ,
    planes: octagonBotPlanes,
  });
  for (const side of [-1, 1]) {
    const sw = botApothem - 4.35;
    const sMaxZ = PLATFORM.z + botApothem;
    ctx.collision.add({
      x: side * (4.35 + sw / 2),
      y: 0,
      z: (mainMaxZ + sMaxZ) / 2,
      w: sw,
      h: 2.45,
      d: sMaxZ - mainMaxZ,
      planes: octagonBotPlanes,
    });
  }

  // =========================================================================
  // 5. LARGE DETAILED BORDER AWAY SHIP (遠征艇) ON THE OCTAGONAL PLATFORM
  // =========================================================================
  buildBorderAwayShip(ctx, 0, PLATFORM.height, -53.0);

  // =========================================================================
  // 6. FAR NORTH WALL: TOWERING BLAST GATE & TWIN ARCHED TUNNEL PORTALS
  // =========================================================================
  const blastTex = makeBlastGateTexture();
  const blastMat = blastTex
    ? ctx.mat('#ffffff', { map: blastTex, roughness: 0.68, metalness: 0.45 })
    : ctx.mat('#2b2f26', { roughness: 0.68, metalness: 0.45 });

  // Central towering vertical-seam dark armored blast gate (24 m wide x 22 m high at z = -119.2)
  const gatePlane = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 22.0), blastMat);
  gatePlane.position.set(0, 11.0, -119.15);
  ctx.root.add(gatePlane);
  // Heavy recessed blast frame pilasters & overhead lintel
  ctx.box(-12.6, 0, -118.8, 1.4, 24.0, 1.8, frameDarkMat, { solid: true });
  ctx.box(12.6, 0, -118.8, 1.4, 24.0, 1.8, frameDarkMat, { solid: true });
  ctx.box(0, 22.0, -118.8, 26.8, 2.0, 1.8, frameDarkMat);
  // Overhead warning beacons above the launch gate
  for (const bx of [-9.0, -3.5, 3.5, 9.0]) {
    ctx.box(bx, 22.15, -117.8, 0.9, 0.32, 0.32, '#1d1f19');
    ctx.box(bx, 22.2, -117.64, 0.68, 0.18, 0.12, '#f0ba4a', { basic: true });
  }
  ctx.sign(0, 19.6, -118.9, 11.0, 1.55, 0, 'LAUNCH GATE  ·  SECTOR B2', '遠征艇出擊裝甲大門', '#e6d672', '#171a14');

  // Symmetrical twin dark rectangular arched tunnel portals / service alcoves at x = ±29
  const hoodMat = ctx.mat('#262a21', { roughness: 0.72, metalness: 0.42 });
  const hoodRibMat = ctx.mat('#1d2019', { roughness: 0.75, metalness: 0.48 });
  const alcoveInteriorMat = ctx.mat('#11130e', { roughness: 0.92, metalness: 0.15 });

  for (const side of [-1, 1]) {
    const px = side * 29.0;
    const zFront = -111.6;
    const zBack = -119.4;
    const depth = zFront - zBack; // 7.8 m
    const zMid = (zFront + zBack) / 2; // -115.5
    const outerW = 10.2;
    const innerW = 6.6;
    const wallT = (outerW - innerW) / 2; // 1.8 m
    const archH = 4.7;
    const hoodH = 6.2;

    // Left & right thick armored portal piers (solid)
    ctx.box(px - (innerW + wallT) / 2, 0, zMid, wallT, hoodH, depth, hoodMat, { solid: true });
    ctx.box(px + (innerW + wallT) / 2, 0, zMid, wallT, hoodH, depth, hoodMat, { solid: true });
    // Overhead armored canopy roof & sloped eaves
    ctx.box(px, archH, zMid, outerW + 0.5, hoodH - archH, depth + 0.3, hoodMat, { solid: true });
    ctx.box(px, hoodH, zMid, outerW + 0.8, 0.25, depth + 0.5, '#3b4034');
    // Exterior vertical reinforcement ribs on the canopy hood sides
    for (let rz = zBack + 0.8; rz <= zFront - 0.5; rz += 1.4) {
      ctx.box(px - outerW / 2 - 0.08, 0, rz, 0.18, hoodH, 0.24, hoodRibMat);
      ctx.box(px + outerW / 2 + 0.08, 0, rz, 0.18, hoodH, 0.24, hoodRibMat);
    }
    // Chamfered inner portal arch corners (matching 地下遠征艇室.jpg!)
    for (const cSide of [-1, 1]) {
      const chamfer = new THREE.Mesh(ctx.cube, hoodRibMat);
      chamfer.position.set(px + cSide * (innerW / 2 - 0.35), archH - 0.35, zMid);
      chamfer.scale.set(1.1, 0.45, depth - 0.1);
      chamfer.rotation.z = cSide * (Math.PI / 4);
      ctx.root.add(chamfer);
    }
    // Dark recessed tunnel shutter at the back of the alcove (solid)
    ctx.box(px, 0, zBack + 0.35, innerW, archH, 0.5, alcoveInteriorMat, { solid: true });
    // Subtle amber portal status light over arch mouth
    ctx.box(px, archH + 0.35, zFront + 0.18, 2.2, 0.16, 0.1, '#d9b85b', { basic: true });
  }

  // =========================================================================
  // 7. ELEVATOR BAY, CONSOLES, MAP ZONES & FINALIZE
  // =========================================================================
  const elevator = ctx.elevatorBay({
    x: 0,
    y: 0,
    z: 15,
    facingYaw: 0,
    cabColor: '#283028',
  });

  // Hangar Maintenance & Base Directory Terminals near south-left floor (x = -12, z = 4)
  ctx.box(-12.0, 0, 5.2, 5.6, 0.14, 2.8, '#2b2f26');
  ctx.consoleDesk(-13.3, 0, 4.0, 0.32, {
    name: '遠征艇機庫整備終端',
    kind: 'inventory',
    text: 'B2 地下遠征艇格納庫整備終端：可檢視遠征艇出擊整備參數並調整隊員觸發器與裝備配置。',
    color: '#2b3228',
    accent: '#e6d672',
  });
  ctx.consoleDesk(-10.7, 0, 4.0, 0.22, {
    name: '基地導覽終端',
    kind: 'directory',
    text: 'BORDER 總部 B2 地下遠征艇格納庫：中央八角整備台停放大型遠征艇，可沿正面白色階梯登台近距離巡視；西側設有登梯通往第一層檢修廊道俯瞰全廳。',
    color: '#2b3228',
    accent: '#55e9ed',
  });
  ctx.sign(-12.0, 2.35, 5.95, 4.2, 0.72, 0.25, 'HANGAR CONSOLES', '遠征艇整備 · 基地導覽', '#e6d672', '#191d16');

  // Register minimap / floor zones
  ctx.addZone(-48, 48, -120, 16, '地下遠征艇格納庫', '#383d2e');
  ctx.addZone(-16, 16, -68, -36, '八角整備台・大型遠征艇', '#6e5c3a');
  ctx.addZone(-48, -43, -118, 14, '西側三層檢修廊道', '#4c5243');
  ctx.addZone(43, 48, -118, 14, '東側三層檢修廊道', '#4c5243');
  ctx.addZone(-13, 13, -120, -112, '遠征艇出擊裝甲大門', '#2b3026');
  ctx.addZone(-16, -8, 1, 7, '整備與導覽終端區', '#4a5c4a');

  const mapBounds = { xMin: -50, xMax: 50, zMin: -122, zMax: 22 };

  return ctx.finalize({
    spawn: elevator.spawn,
    extras: {
      elevatorSpawn: elevator.spawn,
      elevatorOutside: elevator.outside,
    },
    mapBounds,
  });
}
