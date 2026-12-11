import * as THREE from 'three';

function makeCanvasTexture(width, height, draw, { repeatX = 1, repeatY = 1 } = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
  }
  return texture;
}

/**
 * Authentic hexagonal BORDER emblem modeled directly after anime (S2E9 / S1E1) and official art:
 * double concentric circles, vertical-point hexagon, navy top DEFENSE ORGANIZATION cap,
 * central BORDER band with flanking navy blocks, and split lower half with MIKADO CITY on right.
 */
export function makeOfficialBorderEmblemTexture() {
  return makeCanvasTexture(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const navy = '#23346b';
    const white = '#dce4ef';

    // Outer double concentric rings
    g.strokeStyle = navy;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(cx, cy, 466, 0, Math.PI * 2);
    g.stroke();

    g.lineWidth = 11;
    g.beginPath();
    g.arc(cx, cy, 412, 0, Math.PI * 2);
    g.stroke();

    // Vertical-point hexagon outline (top & bottom vertices on centerline)
    const hexR = 396;
    const hexPts = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      hexPts.push([cx + Math.cos(a) * hexR, cy + Math.sin(a) * hexR]);
    }
    const drawPoly = (pts) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    };
    drawPoly(hexPts);
    g.strokeStyle = navy;
    g.lineWidth = 10;
    g.stroke();

    // Clip inner hexagon inset for crisp solid navy wedges
    const inR = 358;
    const inPts = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      inPts.push([cx + Math.cos(a) * inR, cy + Math.sin(a) * inR]);
    }

    const bandTop = cy - 72;
    const bandBot = cy + 72;
    g.save();
    drawPoly(inPts);
    g.clip();

    g.fillStyle = navy;
    g.fillRect(0, 0, w, h);

    // Subtle white diagonal chevron slits separating top DEFENSE ORGANIZATION triangle from upper corners
    g.strokeStyle = white;
    g.lineWidth = 18;
    g.beginPath();
    g.moveTo(cx - 240, bandTop - 16);
    g.lineTo(cx, cy - 170);
    g.lineTo(cx + 240, bandTop - 16);
    g.stroke();

    // Center horizontal clear band isolating BORDER wordmark
    g.clearRect(cx - 430, bandTop, 860, bandBot - bandTop);

    // Lower vertical centerline split dividing bottom half into left blank wedge + right MIKADO CITY wedge
    g.clearRect(cx - 12, bandBot - 2, 24, 410);
    g.restore();

    g.clearRect(cx - 404, bandTop + 4, 808, bandBot - bandTop - 8);

    // Solid navy flanking rectangular side bar blocks inside the inner circle
    g.fillStyle = navy;
    g.fillRect(cx - 386, bandTop + 14, 72, bandBot - bandTop - 28);
    g.fillRect(cx + 314, bandTop + 14, 72, bandBot - bandTop - 28);

    // Bold horizontal BORDER serif wordmark across center band
    g.fillStyle = navy;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 128px Georgia, "Times New Roman", serif';
    g.fillText('BORDER', cx, cy + 4, 590);

    // Upper DEFENSE / ORGANIZATION white lettering
    g.fillStyle = white;
    g.font = '700 34px Georgia, "Times New Roman", serif';
    g.fillText('DEFENSE', cx, cy - 270, 260);
    g.font = '700 30px Georgia, "Times New Roman", serif';
    g.fillText('ORGANIZATION', cx, cy - 228, 320);

    // Lower-right MIKADO / CITY white lettering (matching Border_s2e9.png & main01_640.png)
    g.textAlign = 'left';
    g.font = '700 40px Georgia, "Times New Roman", serif';
    g.fillText('MIKADO', cx + 38, cy + 138, 220);
    g.fillText('CITY', cx + 38, cy + 188, 180);
  });
}

/**
 * 1024x1024 anime architectural concrete cladding texture:
 * crisp cool off-white precast slabs, fine vertical & horizontal seams, subtle tonal shifts,
 * and manga crosshair (+) tie-point marks (Border_s2e9.png / BorderHQ_(anime).jpg / BorderHQ2.png).
 */
export function makeConcreteCladdingTexture() {
  return makeCanvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cdd6e3';
    g.fillRect(0, 0, w, h);

    const cols = 16;
    const rows = 10;
    const cw = w / cols;
    const ch = h / rows;

    for (let ix = 0; ix < cols; ix++) {
      for (let iy = 0; iy < rows; iy++) {
        const hash = ((ix * 37 + iy * 91) % 7) - 3;
        const r = 204 + hash * 2;
        const gr = 213 + hash * 2;
        const b = 226 + hash * 2;
        g.fillStyle = `rgb(${r},${gr},${b})`;
        g.fillRect(ix * cw + 1, iy * ch + 1, cw - 2, ch - 2);
      }
    }

    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(236, 243, 252, 0.16)');
    grad.addColorStop(0.55, 'rgba(205, 214, 227, 0.0)');
    grad.addColorStop(1, 'rgba(92, 108, 130, 0.18)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Fine vertical cladding seams + catchlight
    for (let i = 0; i <= cols; i++) {
      const x = Math.round(i * cw);
      g.fillStyle = i % 4 === 0 ? '#6e7e96' : '#8d9cb2';
      g.fillRect(x, 0, i % 4 === 0 ? 2 : 1, h);
      g.fillStyle = 'rgba(244, 249, 255, 0.35)';
      g.fillRect(x + (i % 4 === 0 ? 2 : 1), 0, 1, h);
    }

    // Fine horizontal course seams (major architectural band seams every few rows)
    for (let j = 0; j <= rows; j++) {
      const y = Math.round(j * ch);
      const major = j === 3 || j === 6 || j === 8;
      g.fillStyle = major ? '#66768e' : '#8d9cb2';
      g.fillRect(0, y, w, major ? 2 : 1);
      g.fillStyle = 'rgba(244, 249, 255, 0.32)';
      g.fillRect(0, y + (major ? 2 : 1), w, 1);
    }

    // Crisp manga-style (+) joint anchor crosshairs at major intersections
    g.fillStyle = '#5c6c84';
    for (let i = 1; i < cols; i++) {
      for (let j = 1; j < rows; j++) {
        const x = Math.round(i * cw);
        const y = Math.round(j * ch);
        g.fillRect(x - 3, y, 6, 1);
        g.fillRect(x, y - 3, 1, 6);
      }
    }
  });
}

/**
 * 1024x512 inner courtyard wall elevation texture:
 * architectural structural grid with multi-level dark observation gallery glazing & concrete spandrels.
 */
export function makeCourtyardWallTexture() {
  return makeCanvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = '#9aa7bc';
    g.fillRect(0, 0, w, h);

    const floors = 12;
    const fh = h / floors;
    const bays = 16;
    const bw = w / bays;

    for (let r = 0; r < floors; r++) {
      const y = r * fh;
      g.fillStyle = r % 3 === 0 ? '#7988a0' : '#a9b6ca';
      g.fillRect(0, y, w, fh * 0.44);
      g.fillStyle = '#253549';
      g.fillRect(0, y + fh * 0.44, w, fh * 0.4);
      g.fillStyle = r % 2 === 0 ? 'rgba(107, 178, 206, 0.24)' : 'rgba(170, 204, 224, 0.16)';
      g.fillRect(0, y + fh * 0.48, w, fh * 0.16);
      g.fillStyle = '#cbd5e4';
      g.fillRect(0, y + fh * 0.84, w, fh * 0.08);
      g.fillStyle = '#5f6f87';
      g.fillRect(0, y + fh * 0.92, w, fh * 0.08);
    }

    for (let c = 0; c <= bays; c++) {
      const x = c * bw;
      g.fillStyle = '#5b6c84';
      g.fillRect(x - 5, 0, 10, h);
      g.fillStyle = '#c4cfe0';
      g.fillRect(x - 3, 0, 6, h);
    }
  });
}

/** Armored rooftop concrete slab deck texture with expansion joints. */
export function makeRooftopDeckTexture(repeatX = 12, repeatY = 4) {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#9eaab8';
      g.fillRect(0, 0, w, h);
      const n = 4;
      const s = w / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const d = ((i * 5 + j * 13) % 5) - 2;
          const v = 158 + d * 4;
          g.fillStyle = `rgb(${v},${v + 7},${v + 16})`;
          g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
        }
      }
      g.strokeStyle = '#687688';
      g.lineWidth = 3;
      for (let k = 0; k <= n; k++) {
        g.beginPath();
        g.moveTo(k * s, 0);
        g.lineTo(k * s, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, k * s);
        g.lineTo(w, k * s);
        g.stroke();
      }
    },
    { repeatX, repeatY },
  );
}

/** Shared 512x512 Helipad & Emergency Bailout landing ring decal for the real 350 m exterior rooftop. */
export function makeExteriorHelipadTexture(padLabel = 'BORDER HQ · HELIPAD') {
  return makeCanvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.clearRect(0, 0, w, h);

    g.fillStyle = 'rgba(34, 48, 64, 0.72)';
    g.beginPath();
    g.arc(cx, cy, 241, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#e0b842';
    g.lineWidth = 9;
    g.setLineDash([21, 11]);
    g.beginPath();
    g.arc(cx, cy, 228, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    g.strokeStyle = '#eaf6ff';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, 194, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(56, 232, 198, 0.85)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, 172, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#eaf6ff';
    g.fillRect(cx - 59, cy - 82, 21, 164);
    g.fillRect(cx + 38, cy - 82, 21, 164);
    g.fillRect(cx - 54, cy - 11, 108, 22);

    g.fillStyle = '#e0b842';
    g.font = '700 21px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(padLabel, cx, cy + 129);
    g.fillStyle = '#38e8c6';
    g.font = '700 16px monospace';
    g.fillText('ROOFTOP INTERCEPT / BAILOUT', cx, cy - 129);
  });
}

/** Central open courtyard ground paving & geometric BORDER tactical plaza markings (y = 0). */
export function makeCourtyardGroundTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#8b99ac';
    g.fillRect(0, 0, w, h);

    g.strokeStyle = '#6f7e92';
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    g.strokeStyle = '#536275';
    g.lineWidth = 13;
    g.strokeRect(24, 22, w - 48, h - 44);
    g.strokeStyle = '#d4b44a';
    g.lineWidth = 2;
    g.setLineDash([9, 7]);
    g.strokeRect(24, 22, w - 48, h - 44);
    g.setLineDash([]);

    const cx = w / 2;
    const cy = h / 2;
    g.strokeStyle = '#5b6c82';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(24, cy);
    g.lineTo(w - 24, cy);
    g.moveTo(cx, 22);
    g.lineTo(cx, h - 22);
    g.stroke();

    g.fillStyle = '#6e7e94';
    g.beginPath();
    g.arc(cx, cy, 64, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#cbd6e6';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, 64, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#38e8c6';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, 49, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = '#24346a';
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const px = cx + Math.cos(a) * 36;
      const py = cy + Math.sin(a) * 36;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.stroke();
  });
}

/**
 * Shared InstancedMesh batch collector supporting both simple TRS boxes and arbitrary Matrix4 transforms
 * so hundreds of architectural accents, lattice spire trusses, and rooftop turrets render in < 10 draw calls.
 */
export function createInstanceCollector() {
  const buckets = new Map();
  const dummy = new THREE.Object3D();
  const getBucket = (key, mat) => {
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, matrices: [] };
      buckets.set(key, bucket);
    }
    return bucket;
  };
  const add = (key, mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    getBucket(key, mat).matrices.push(dummy.matrix.clone());
  };
  const addMatrix = (key, mat, matrix) => {
    getBucket(key, mat).matrices.push(matrix.clone());
  };
  const flush = (parent, geom = new THREE.BoxGeometry(1, 1, 1), castShadow = false) => {
    const meshes = [];
    for (const [key, bucket] of buckets) {
      if (!bucket.matrices.length) continue;
      const im = new THREE.InstancedMesh(geom, bucket.mat, bucket.matrices.length);
      im.name = `hq-ext-inst-${key}`;
      bucket.matrices.forEach((m, idx) => im.setMatrixAt(idx, m));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = castShadow;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      parent.add(im);
      meshes.push(im);
    }
    return meshes;
  };
  return { add, addMatrix, flush };
}

/**
 * Adds a 4-corner open-frame lattice/truss spire pylon into shared InstancedMesh collectors
 * (d59287-38-400586-7.jpg). Zero individual mesh allocation per spire!
 */
export function addLatticeSpireInstances(
  { boxCollector, tipCollector, beaconCollector },
  x,
  y,
  z,
  heightUnits,
  materials,
) {
  const { steelMat, darkMat, beaconMat } = materials;
  const w0 = 0.22;
  const w1 = 0.08;
  const mastH = heightUnits * 0.72;
  const tipH = heightUnits * 0.28;
  const midOff = (w0 + w1) * 0.25;
  const tilt = Math.atan(((w0 - w1) * 0.5) / mastH);

  // 4 slender tapered corner truss legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      boxCollector.add(
        'spire-steel',
        steelMat,
        x + sx * midOff,
        y + mastH * 0.5,
        z + sz * midOff,
        0.032,
        mastH,
        0.032,
        -sz * tilt,
        0,
        sx * tilt,
      );
    }
  }
  // 4 horizontal ladder rungs around the tapered lattice mast
  const rungs = 4;
  for (let i = 1; i <= rungs; i++) {
    const t = i / (rungs + 0.5);
    const ry = y + mastH * t;
    const span = w0 + (w1 - w0) * t;
    boxCollector.add('spire-dark', darkMat, x, ry, z + span * 0.5, span, 0.025, 0.025);
    boxCollector.add('spire-dark', darkMat, x, ry, z - span * 0.5, span, 0.025, 0.025);
    boxCollector.add('spire-dark', darkMat, x + span * 0.5, ry, z, 0.025, 0.025, span);
    boxCollector.add('spire-dark', darkMat, x - span * 0.5, ry, z, 0.025, 0.025, span);
  }
  // Upper needle tip spire + red aviation warning beacon
  tipCollector.add('spire-tip', steelMat, x, y + mastH + tipH * 0.5, z, 1, tipH, 1);
  beaconCollector.add('spire-beacon', beaconMat, x, y + mastH + tipH + 0.03, z, 0.045, 0.045, 0.045);
}

/**
 * Adds anime-faithful exterior facade relief in baseGroup local units (where 1 unit = BASE.scale = 16 m):
 * - Lower stepped fortress skirt with 45-degree chamfered shoulder (射擊訓練室位置圖.jpg)
 * - Continuous cantilevered top cornice ledge below the roof parapet (Border_s2e9.png)
 * - Corner vertical bastion pilasters & periodic facade expansion ribs
 * - Ground-level ventilation louver banks & perimeter security bollards
 */
export function buildExteriorFacadeDetails({
  scene,
  center,
  width,
  depth,
  height,
  roofY,
  insetX,
  insetZ,
  slopeBox,
  wallMaterial,
  landmarkOnly = false,
  solidBody = false,
}) {
  const root = new THREE.Group();
  root.name = 'BORDER exterior facade relief details';
  scene.add(root);

  const front = center.z + depth / 2;
  const back = center.z - depth / 2;
  const left = center.x - width / 2;
  const right = center.x + width / 2;
  const xInsetAt = (y) => (insetX * Math.max(0, y)) / height;
  const zInsetAt = (y) => (insetZ * Math.max(0, y)) / height;

  const trimMat = new THREE.MeshStandardMaterial({ color: '#8f9eb4', roughness: 0.85, metalness: 0.16 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: '#d7e0ec', roughness: 0.78, metalness: 0.12 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#394a5e', roughness: 0.58, metalness: 0.42 });
  const cyanMat = new THREE.MeshBasicMaterial({ color: '#38e8c6', toneMapped: false });

  // 1. Continuous cantilevered upper architectural cornice ledge wrapping all 4 top edges (Border_s2e9.png)
  const topW = width - insetX * 2;
  const topD = depth - insetZ * 2;
  const corniceH = 0.42;
  const corniceOut = 0.46;
  const cy = roofY - corniceH * 0.5;
  const collector = createInstanceCollector();

  for (const sign of [-1, 1]) {
    collector.add(
      'cornice',
      corniceMat,
      center.x,
      cy,
      center.z + sign * (topD / 2 + corniceOut * 0.45),
      topW + corniceOut * 2,
      corniceH,
      corniceOut * 1.1,
    );
    collector.add(
      'steel',
      steelMat,
      center.x,
      cy - corniceH * 0.62,
      center.z + sign * (topD / 2 + corniceOut * 0.2),
      topW + corniceOut * 1.6,
      0.1,
      corniceOut * 0.7,
    );
    collector.add(
      'cornice',
      corniceMat,
      center.x + sign * (topW / 2 + corniceOut * 0.45),
      cy,
      center.z,
      corniceOut * 1.1,
      corniceH,
      topD + corniceOut * 2,
    );
    collector.add(
      'steel',
      steelMat,
      center.x + sign * (topW / 2 + corniceOut * 0.2),
      cy - corniceH * 0.62,
      center.z,
      corniceOut * 0.7,
      0.1,
      topD + corniceOut * 1.6,
    );
  }

  // 2. Lower stepped armored fortress skirt & 45-degree chamfered shoulder (射擊訓練室位置圖.jpg)
  const skirtH = height * 0.19;
  const capH = height * 0.035;
  const skirtOut = 0.68;
  const gateClearHalf = 2.05;

  // Back (North) skirt full width
  slopeBox(
    center.x,
    0,
    back - skirtOut * 0.45,
    width + skirtOut * 1.6,
    skirtH,
    skirtOut,
    center.x,
    back + zInsetAt(skirtH) - skirtOut * 0.45,
    width - xInsetAt(skirtH) * 2 + skirtOut * 1.6,
    skirtOut,
    wallMaterial,
    4,
  );
  slopeBox(
    center.x,
    skirtH,
    back + zInsetAt(skirtH) - skirtOut * 0.45,
    width - xInsetAt(skirtH) * 2 + skirtOut * 1.6,
    capH,
    skirtOut,
    center.x,
    back + zInsetAt(skirtH + capH),
    width - xInsetAt(skirtH + capH) * 2 + 0.1,
    0.16,
    trimMat,
    4,
  );

  // Front (South) skirt split cleanly around the monumental main gatehouse
  const southSpan = width / 2 - gateClearHalf;
  for (const sign of [-1, 1]) {
    const x0 = center.x + sign * (gateClearHalf + southSpan / 2);
    const x1 = center.x + sign * (gateClearHalf + (southSpan - xInsetAt(skirtH)) / 2);
    const x2 = center.x + sign * (gateClearHalf + (southSpan - xInsetAt(skirtH + capH)) / 2);
    const w0 = southSpan + skirtOut * 0.8;
    const w1 = southSpan - xInsetAt(skirtH) + skirtOut * 0.8;
    const w2 = southSpan - xInsetAt(skirtH + capH) + 0.05;
    slopeBox(
      x0 + sign * skirtOut * 0.4,
      0,
      front + skirtOut * 0.45,
      w0,
      skirtH,
      skirtOut,
      x1 + sign * skirtOut * 0.4,
      front - zInsetAt(skirtH) + skirtOut * 0.45,
      w1,
      skirtOut,
      wallMaterial,
      2,
    );
    slopeBox(
      x1 + sign * skirtOut * 0.4,
      skirtH,
      front - zInsetAt(skirtH) + skirtOut * 0.45,
      w1,
      capH,
      skirtOut,
      x2,
      front - zInsetAt(skirtH + capH),
      w2,
      0.16,
      trimMat,
      2,
    );
  }

  // East & West side skirts
  for (const sign of [-1, 1]) {
    const xBase = (sign < 0 ? left : right) + sign * skirtOut * 0.45;
    const xTop = (sign < 0 ? left + xInsetAt(skirtH) : right - xInsetAt(skirtH)) + sign * skirtOut * 0.45;
    const xEnd = sign < 0 ? left + xInsetAt(skirtH + capH) : right - xInsetAt(skirtH + capH);
    slopeBox(
      xBase,
      0,
      center.z,
      skirtOut,
      skirtH,
      depth + skirtOut * 0.6,
      xTop,
      center.z,
      skirtOut,
      depth - zInsetAt(skirtH) * 2 + skirtOut * 0.6,
      wallMaterial,
      sign < 0 ? 3 : 5,
    );
    slopeBox(
      xTop,
      skirtH,
      center.z,
      skirtOut,
      capH,
      depth - zInsetAt(skirtH) * 2 + skirtOut * 0.6,
      xEnd,
      center.z,
      0.16,
      depth - zInsetAt(skirtH + capH) * 2 + 0.08,
      trimMat,
      sign < 0 ? 3 : 5,
    );
  }

  // 3. Corner armored vertical buttress pilasters (climbing flush along tapered fortress corners)
  const ribSlopeX = Math.atan(insetX / height);
  const ribSlopeZ = Math.atan(insetZ / height);
  const skirtTopY = skirtH + capH;
  const midY = (skirtTopY + height * 0.76) * 0.5;
  const ribH = height * 0.76 - skirtTopY;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = center.x + sx * (width / 2 - xInsetAt(midY) - 0.08);
      const cz = center.z + sz * (depth / 2 - zInsetAt(midY) - 0.08);
      collector.add('trim', trimMat, cx, midY, cz, 0.84, ribH, 0.84, -sz * ribSlopeZ, 0, sx * ribSlopeX);
    }
  }

  // 4. Periodic architectural vertical expansion ribs flush along sloped concrete walls above skirt shoulder
  const upperRibTop = roofY - corniceH;
  const ribMidY = (skirtTopY + upperRibTop) * 0.5;
  const fullRibH = upperRibTop - skirtTopY;
  for (let u = -30; u <= 30; u += 10) {
    if (Math.abs(u) < 4) continue;
    for (const sz of [-1, 1]) {
      if (sz > 0 && u > 5 && u < 22) continue;
      collector.add(
        'trim',
        trimMat,
        center.x + u,
        ribMidY,
        center.z + sz * (depth / 2 - zInsetAt(ribMidY) + 0.04),
        0.24,
        fullRibH,
        0.14,
        -sz * ribSlopeZ,
        0,
        0,
      );
    }
  }
  for (let v = -18; v <= 18; v += 9) {
    if (Math.abs(v) < 8) continue;
    for (const sx of [-1, 1]) {
      collector.add(
        'trim',
        trimMat,
        center.x + sx * (width / 2 - xInsetAt(ribMidY) + 0.04),
        ribMidY,
        center.z + v,
        0.14,
        fullRibH,
        0.24,
        0,
        0,
        sx * ribSlopeX,
      );
    }
  }

  // 5. Ground-level perimeter armored service bays, ventilation louvers & Forbidden Zone beacons
  if (landmarkOnly || solidBody) {
    for (const sz of [-1, 1]) {
      for (let u = -34; u <= 34; u += 8.5) {
        if (sz > 0 && Math.abs(u) < 6) continue;
        const zWall = center.z + sz * (depth / 2 + skirtOut * 0.92);
        collector.add('steel', steelMat, center.x + u, 0.55, zWall, 2.4, 0.82, 0.14);
        collector.add('trim', trimMat, center.x + u, 0.12, zWall + sz * 0.9, 0.32, 0.24, 0.32);
        collector.add('cyan', cyanMat, center.x + u, 0.22, zWall + sz * 0.9, 0.35, 0.03, 0.35);
      }
    }
    for (const sx of [-1, 1]) {
      for (let v = -20; v <= 20; v += 8) {
        const xWall = center.x + sx * (width / 2 + skirtOut * 0.92);
        collector.add('steel', steelMat, xWall, 0.55, center.z + v, 0.14, 0.82, 2.4);
        collector.add('trim', trimMat, xWall + sx * 0.9, 0.12, center.z + v, 0.32, 0.24, 0.32);
        collector.add('cyan', cyanMat, xWall + sx * 0.9, 0.22, center.z + v, 0.35, 0.03, 0.35);
      }
    }
  }

  collector.flush(root, undefined, false);
  return root;
}

/**
 * Populates the REAL exterior BORDER HQ 350 m rooftop & central courtyard (in true world meters)
 * when running in Mikado City (`landmarkOnly: true`).
 * All repetitive geometry (railings, anti-air turrets, HVAC shrouds, radomes, cover bunkers)
 * is fully InstancedMesh-batched to add only ~12 draw calls total.
 */
export function buildExteriorRooftopDetails({ scene, collision }) {
  const root = new THREE.Group();
  root.name = 'BORDER real exterior rooftop details (350 m)';
  scene.add(root);

  const Y = 350;
  const OUT_X = 574.08;
  const IN_X = 414.08;
  const OUT_Z_S = 218;
  const IN_Z_S = 58;
  const OUT_Z_N = -518;
  const IN_Z_N = -358;

  const collector = createInstanceCollector();
  const cylCollector = createInstanceCollector();
  const domeCollector = createInstanceCollector();
  const addSolid = (x, y, z, w, h, d) => {
    collision?.add({ x, y, z, w, h, d });
  };

  // Shared materials
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c4cedb', roughness: 0.82, metalness: 0.14 });
  const armorDarkMat = new THREE.MeshStandardMaterial({ color: '#2b3b4e', roughness: 0.58, metalness: 0.42 });
  const armorMidMat = new THREE.MeshStandardMaterial({ color: '#6b7b90', roughness: 0.68, metalness: 0.3 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#ced9e4', roughness: 0.42, metalness: 0.58 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#ddb43e', roughness: 0.72, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1b3146', roughness: 0.3, metalness: 0.65 });
  const cyanMat = new THREE.MeshBasicMaterial({ color: '#38e8c6', toneMapped: false });
  const amberMat = new THREE.MeshBasicMaterial({ color: '#ffd15c', toneMapped: false });
  const redMat = new THREE.MeshBasicMaterial({ color: '#e84a4a', toneMapped: false });
  const radomeMat = new THREE.MeshStandardMaterial({ color: '#dde5ef', roughness: 0.5, metalness: 0.12 });

  // -------------------------------------------------------------------------
  // 1. ARMORED ROOF DECK PAVING OVERLAYS & TACTICAL PROMENADE STRIPES
  // -------------------------------------------------------------------------
  const deckTexS = makeRooftopDeckTexture(16, 4);
  const deckMat = new THREE.MeshStandardMaterial({
    color: '#b4c0cf',
    map: deckTexS ?? null,
    roughness: 0.88,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const addDeckPatch = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), deckMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, Y + 0.03, z);
    m.receiveShadow = true;
    root.add(m);
  };
  addDeckPatch(0, 138, 1136, 152); // South wing
  addDeckPatch(0, -438, 1136, 152); // North wing
  addDeckPatch(-494, -150, 152, 412); // West wing
  addDeckPatch(494, -150, 152, 412); // East wing

  // Yellow perimeter safety setback lines (inset 4 m inside all outer & inner parapets)
  for (const z of [OUT_Z_S - 4, IN_Z_S + 4, OUT_Z_N + 4, IN_Z_N - 4]) {
    collector.add('yellow', yellowMat, 0, Y + 0.05, z, OUT_X * 2 - 14, 0.04, 0.45);
  }
  for (const x of [-OUT_X + 4, OUT_X - 4]) {
    collector.add('yellow', yellowMat, x, Y + 0.05, -150, 0.45, 0.04, 728);
  }
  for (const x of [-IN_X - 4, IN_X + 4]) {
    collector.add('yellow', yellowMat, x, Y + 0.05, -150, 0.45, 0.04, 408);
  }

  // Segmented South rooftop central tactical walkway
  for (const gx of [-4.2, 4.2]) {
    collector.add('yellow', yellowMat, gx, Y + 0.05, 98, 0.35, 0.04, 48);
    collector.add('yellow', yellowMat, gx, Y + 0.05, 148, 0.35, 0.04, 18);
    collector.add('yellow', yellowMat, gx, Y + 0.05, 205.5, 0.35, 0.04, 13);
  }

  // -------------------------------------------------------------------------
  // 2. HELIPADS & EMERGENCY BAILOUT LANDING RINGS (shared 512px texture!)
  // -------------------------------------------------------------------------
  const sharedPadTex = makeExteriorHelipadTexture('BORDER HQ · HELIPAD');
  const sharedPadMat = sharedPadTex
    ? new THREE.MeshBasicMaterial({ map: sharedPadTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    : armorDarkMat;
  const helipadSpecs = [
    { x: 0, z: 178, size: 38 },
    { x: -160, z: -438, size: 34 },
    { x: 160, z: -438, size: 34 },
  ];
  for (const pad of helipadSpecs) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pad.size, pad.size), sharedPadMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pad.x, Y + 0.07, pad.z);
    root.add(mesh);

    const rad = pad.size * 0.48;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lx = pad.x + Math.cos(a) * rad;
      const lz = pad.z + Math.sin(a) * rad;
      collector.add('armorDark', armorDarkMat, lx, Y + 0.08, lz, 0.55, 0.16, 0.55);
      collector.add('amber', amberMat, lx, Y + 0.18, lz, 0.32, 0.06, 0.32);
    }
  }

  // -------------------------------------------------------------------------
  // 3. SILVER-GRAY TUBULAR SAFETY RAILINGS & PARAPET POSTS (S1E21 reference)
  // -------------------------------------------------------------------------
  const railBaseY = Y + 1.2;
  const railH = 1.6;
  const addFenceRunX = (xMin, xMax, z) => {
    const len = xMax - xMin;
    const mid = (xMin + xMax) / 2;
    collector.add('rail', railMat, mid, railBaseY + railH, z, len, 0.1, 0.1);
    collector.add('rail', railMat, mid, railBaseY + railH * 0.52, z, len, 0.08, 0.08);
    collector.add('concrete', concreteMat, mid, railBaseY + 0.05, z, len, 0.12, 0.55);
    for (let x = xMin; x <= xMax + 0.1; x += 14) {
      collector.add('armorDark', armorDarkMat, x, Y + 0.65, z, 0.48, 1.3, 0.68);
      collector.add('rail', railMat, x, railBaseY + railH * 0.5, z, 0.12, railH, 0.12);
    }
  };
  const addFenceRunZ = (zMin, zMax, x) => {
    const len = zMax - zMin;
    const mid = (zMin + zMax) / 2;
    collector.add('rail', railMat, x, railBaseY + railH, mid, 0.1, 0.1, len);
    collector.add('rail', railMat, x, railBaseY + railH * 0.52, mid, 0.08, 0.08, len);
    collector.add('concrete', concreteMat, x, railBaseY + 0.05, mid, 0.55, 0.12, len);
    for (let z = zMin; z <= zMax + 0.1; z += 14) {
      collector.add('armorDark', armorDarkMat, x, Y + 0.65, z, 0.68, 1.3, 0.48);
      collector.add('rail', railMat, x, railBaseY + railH * 0.5, z, 0.12, railH, 0.12);
    }
  };
  addFenceRunX(-536, 536, OUT_Z_S);
  addFenceRunX(-536, 536, OUT_Z_N);
  addFenceRunZ(-480, 180, -OUT_X);
  addFenceRunZ(-480, 180, OUT_X);
  addFenceRunX(-IN_X, IN_X, IN_Z_S);
  addFenceRunX(-IN_X, IN_X, IN_Z_N);
  addFenceRunZ(IN_Z_N, IN_Z_S, -IN_X);
  addFenceRunZ(IN_Z_N, IN_Z_S, IN_X);

  // -------------------------------------------------------------------------
  // 4. TEN ANTI-AIR TRION DEFENSE CANNON TURRET EMPLACEMENTS (BBF p.204 / S1E23)
  //    Fully InstancedMesh-batched via Matrix4 composition!
  // -------------------------------------------------------------------------
  const turrets = [
    { x: -165, z: 192, yaw: Math.PI },
    { x: 165, z: 192, yaw: Math.PI },
    { x: -370, z: 192, yaw: Math.PI * 0.92 },
    { x: 370, z: 192, yaw: -Math.PI * 0.92 },
    { x: -275, z: -492, yaw: 0 },
    { x: 275, z: -492, yaw: 0 },
    { x: -544, z: -60, yaw: Math.PI / 2 },
    { x: 544, z: -60, yaw: -Math.PI / 2 },
    { x: -544, z: -240, yaw: Math.PI / 2 },
    { x: 544, z: -240, yaw: -Math.PI / 2 },
  ];
  const mBase = new THREE.Matrix4();
  const mPivot = new THREE.Matrix4();
  const mLocal = new THREE.Matrix4();
  const mWorld = new THREE.Matrix4();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3();
  const qRot = new THREE.Quaternion();
  const qZero = new THREE.Quaternion();
  const qBarrelElev = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, 0));

  const pushLocalBox = (parentMat, key, mat, lx, ly, lz, w, h, d) => {
    mLocal.compose(vPos.set(lx, ly, lz), qZero, vScale.set(w, h, d));
    mWorld.multiplyMatrices(parentMat, mLocal);
    collector.addMatrix(key, mat, mWorld);
  };

  for (const t of turrets) {
    collector.add('armorMid', armorMidMat, t.x, Y + 1.2, t.z, 10.5, 2.4, 10.5);
    collector.add('armorDark', armorDarkMat, t.x, Y + 2.55, t.z, 11.2, 0.35, 11.2);
    addSolid(t.x, Y, t.z, 10.8, 2.75, 10.8);

    qRot.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.yaw);
    mBase.compose(vPos.set(t.x, Y + 2.75, t.z), qRot, vScale.set(1, 1, 1));

    pushLocalBox(mBase, 'concrete', concreteMat, 0, 1.6, 0, 6.8, 3.2, 7.6);
    pushLocalBox(mBase, 'armorDark', armorDarkMat, 0, 1.7, 0.4, 7.3, 1.4, 5.2);
    pushLocalBox(mBase, 'armorMid', armorMidMat, 2.1, 3.7, 0.6, 2.2, 1.1, 2.0);
    pushLocalBox(mBase, 'cyan', cyanMat, 2.1, 3.75, -0.42, 1.5, 0.45, 0.14);

    // Twin elevated rail/trion cannon barrels aimed skyward (~24 degrees)
    for (const bx of [-1.45, 1.45]) {
      mLocal.compose(vPos.set(bx, 2.15, -2.4), qBarrelElev, vScale.set(1, 1, 1));
      mPivot.multiplyMatrices(mBase, mLocal);
      pushLocalBox(mPivot, 'armorDark', armorDarkMat, 0, 0, -1.6, 1.1, 1.15, 3.6);
      pushLocalBox(mPivot, 'armorMid', armorMidMat, 0, 0, -7.2, 0.68, 0.72, 10.2);
      pushLocalBox(mPivot, 'armorDark', armorDarkMat, 0, 0, -12.2, 0.86, 0.88, 1.1);
      pushLocalBox(mPivot, 'cyan', cyanMat, 0, 0.42, -7.0, 0.14, 0.22, 9.4);
    }

    // Yellow hazard blast-zone corners on deck around emplacement
    for (const sx of [-1, 1]) {
      collector.add('yellow', yellowMat, t.x, Y + 0.06, t.z + sx * 6.8, 13.6, 0.04, 0.36);
      collector.add('yellow', yellowMat, t.x + sx * 6.8, Y + 0.06, t.z, 0.36, 0.04, 13.6);
    }
  }

  // -------------------------------------------------------------------------
  // 5. SNIPER BALLISTIC COVER BUNKERS & COURTYARD OVERLOOK DECKS
  // -------------------------------------------------------------------------
  const sniperLines = [
    { x: -64, z: 207, w: 28, d: 1.4 },
    { x: 64, z: 207, w: 28, d: 1.4 },
    { x: 0, z: 72, w: 36, d: 1.4 },
    { x: -95, z: 72, w: 24, d: 1.4 },
    { x: 95, z: 72, w: 24, d: 1.4 },
    { x: -75, z: -506, w: 28, d: 1.4 },
    { x: 75, z: -506, w: 28, d: 1.4 },
  ];
  for (const s of sniperLines) {
    collector.add('armorMid', armorMidMat, s.x, Y + 0.65, s.z, s.w, 1.3, s.d);
    collector.add('armorDark', armorDarkMat, s.x, Y + 1.36, s.z, s.w + 0.3, 0.16, s.d + 0.2);
    collector.add('yellow', yellowMat, s.x, Y + 0.95, s.z, s.w - 1.2, 0.14, s.d + 0.06);
    addSolid(s.x, Y, s.z, s.w, 1.45, s.d);
  }

  // -------------------------------------------------------------------------
  // 6. TACTICAL TRION RADAR RADOMES (Instanced Icosahedron)
  // -------------------------------------------------------------------------
  const radomes = [
    { x: -245, z: 112, r: 9.5 },
    { x: 245, z: 112, r: 9.5 },
    { x: -320, z: -420, r: 9.5 },
    { x: 320, z: -420, r: 9.5 },
  ];
  for (const rd of radomes) {
    collector.add('concrete', concreteMat, rd.x, Y + 2.6, rd.z, rd.r * 1.7, 5.2, rd.r * 1.7);
    collector.add('armorDark', armorDarkMat, rd.x, Y + 5.4, rd.z, rd.r * 1.82, 0.5, rd.r * 1.82);
    collector.add('cyan', cyanMat, rd.x, Y + 4.4, rd.z, rd.r * 1.74, 0.18, rd.r * 1.74);
    addSolid(rd.x, Y, rd.z, rd.r * 1.75, 5.6, rd.r * 1.75);
    domeCollector.add('radome', radomeMat, rd.x, Y + 5.4 + rd.r * 0.72, rd.z, rd.r, rd.r, rd.r);
    collector.add('red', redMat, rd.x, Y + 5.4 + rd.r * 1.74, rd.z, 0.65, 0.65, 0.65);
  }

  // -------------------------------------------------------------------------
  // 7. HEAVY INDUSTRIAL HVAC CHILLER BAYS, DUCTS & SKYLIGHT LOUVER STRIPS
  // -------------------------------------------------------------------------
  const hvacBays = [
    { x: -120, z: 122, w: 34, h: 4.8, d: 18 },
    { x: 120, z: 122, w: 34, h: 4.8, d: 18 },
    { x: -340, z: 118, w: 36, h: 5.2, d: 20 },
    { x: 340, z: 118, w: 36, h: 5.2, d: 20 },
    { x: -72, z: -415, w: 32, h: 4.8, d: 18 },
    { x: 72, z: -415, w: 32, h: 4.8, d: 18 },
    { x: -482, z: -48, w: 24, h: 4.8, d: 38 },
    { x: -482, z: -252, w: 24, h: 4.8, d: 38 },
    { x: 482, z: -48, w: 24, h: 4.8, d: 38 },
    { x: 482, z: -252, w: 24, h: 4.8, d: 38 },
  ];
  for (const hvac of hvacBays) {
    collector.add('concrete', concreteMat, hvac.x, Y + 0.35, hvac.z, hvac.w + 2.4, 0.7, hvac.d + 2.4);
    collector.add('armorMid', armorMidMat, hvac.x, Y + 0.7 + hvac.h / 2, hvac.z, hvac.w, hvac.h, hvac.d);
    collector.add('armorDark', armorDarkMat, hvac.x, Y + 0.7 + hvac.h + 0.25, hvac.z, hvac.w + 0.8, 0.5, hvac.d + 0.8);
    collector.add('glass', glassMat, hvac.x, Y + 0.7 + hvac.h * 0.5, hvac.z, hvac.w + 0.22, hvac.h * 0.5, hvac.d * 0.72);
    collector.add('glass', glassMat, hvac.x, Y + 0.7 + hvac.h * 0.5, hvac.z, hvac.w * 0.72, hvac.h * 0.5, hvac.d + 0.22);
    addSolid(hvac.x, Y, hvac.z, hvac.w + 2.4, hvac.h + 1.2, hvac.d + 2.4);

    const alongX = hvac.w >= hvac.d;
    for (const off of [-0.28, 0, 0.28]) {
      cylCollector.add(
        'hvac-shroud',
        armorDarkMat,
        hvac.x + (alongX ? hvac.w * off : 0),
        Y + 0.7 + hvac.h + 0.95,
        hvac.z + (alongX ? 0 : hvac.d * off),
        1,
        1,
        1,
      );
    }
  }

  const skylightStrips = [
    { x: -452, z: -150, w: 18, d: 110 },
    { x: 452, z: -150, w: 18, d: 110 },
    { x: -240, z: 164, w: 68, d: 16 },
    { x: 240, z: 164, w: 68, d: 16 },
    { x: -420, z: -438, w: 72, d: 18 },
    { x: 420, z: -438, w: 72, d: 18 },
  ];
  for (const sk of skylightStrips) {
    collector.add('armorDark', armorDarkMat, sk.x, Y + 0.45, sk.z, sk.w, 0.9, sk.d);
    collector.add('glass', glassMat, sk.x, Y + 0.92, sk.z, sk.w - 1.4, 0.14, sk.d - 1.4);
    collector.add('cyan', cyanMat, sk.x, Y + 0.98, sk.z, sk.w - 2.0, 0.05, 0.32);
    addSolid(sk.x, Y, sk.z, sk.w, 1.0, sk.d);
  }

  // -------------------------------------------------------------------------
  // 8. CENTRAL COURTYARD GROUND PAVING DECAL (350 m below at y = 0.04)
  // -------------------------------------------------------------------------
  const courtTex = makeCourtyardGroundTexture();
  if (courtTex) {
    const courtPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(820, 410),
      new THREE.MeshStandardMaterial({
        map: courtTex,
        roughness: 0.95,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    courtPlane.rotation.x = -Math.PI / 2;
    courtPlane.position.set(0, 0.04, -150);
    courtPlane.receiveShadow = true;
    root.add(courtPlane);
  }

  collector.flush(root, undefined, false);
  cylCollector.flush(root, new THREE.CylinderGeometry(2.6, 2.8, 1.1, 10), false);
  domeCollector.flush(root, new THREE.IcosahedronGeometry(1, 2), false);
  return root;
}
