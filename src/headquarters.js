import * as THREE from 'three';
import { fortressGeometry } from './hq-geometry.js';
import * as Layout from './hq-layout.js';
import { BASE } from './city-layout.js';
import {
  makeOfficialBorderEmblemTexture,
  makeConcreteCladdingTexture,
  makeCourtyardWallTexture,
  buildExteriorFacadeDetails,
  createInstanceCollector,
  addLatticeSpireInstances,
} from './hq-exterior-details.js';

/** The city landmark retains its open courtyard; explorable facilities belong to the independent world. */
export function createHeadquarters({ scene, box, cylinder, solid, solidBody = false, landmarkOnly = false }) {
  const { taperedVolume } = Layout;
  const center = { x: 23, z: -117 };
  const scale = BASE.scale,
    width = BASE.width,
    depth = BASE.depth,
    height = BASE.height;
  const roofY = height + BASE.floorHeight;
  const front = center.z + depth / 2,
    back = center.z - depth / 2;
  const left = center.x - width / 2,
    right = center.x + width / 2;
  const thickness = BASE.wallThickness,
    innerWidth = width - thickness * 2,
    innerDepth = depth - thickness * 2;
  const insetX = width * 0.04,
    insetZ = depth * 0.04;
  const outerSkin = 0.9 / scale,
    innerSkin = 0.6 / scale;
  const basementY = -(BASE.basementDepth ?? 12) / scale;
  const worldX = (x) => center.x + x / scale;
  const worldZ = (z) => center.z + (z + 150) / scale;

  const panelTexture = makeConcreteCladdingTexture();
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: panelTexture ? '#ffffff' : '#cdd6e3',
    map: panelTexture,
    roughness: 0.88,
    metalness: 0.08,
  });
  const interiorTexture = makeCourtyardWallTexture();
  const interiorMaterial = new THREE.MeshStandardMaterial({
    color: interiorTexture ? '#ffffff' : '#9aa7bc',
    map: interiorTexture,
    roughness: 0.9,
    metalness: 0.1,
  });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#78869a', roughness: 0.95 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: '#223041', roughness: 0.68, metalness: 0.28 });

  function slopeBox(
    x,
    y,
    z,
    w,
    h,
    d,
    tx = x,
    tz = z,
    tw = w,
    td = d,
    material = wallMaterial,
    innerFace = 2,
  ) {
    if (w <= 0 || h <= 0 || d <= 0 || tw <= 0 || td <= 0) return;
    const v = taperedVolume({ x, z, w, d, y, h, topX: tx, topZ: tz, topW: tw, topD: td });
    const mesh = new THREE.Mesh(fortressGeometry(v, innerFace), [
      material,
      material === darkMaterial ? material : interiorMaterial,
      material === darkMaterial ? material : roofMaterial,
    ]);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    solid?.(v);
    return mesh;
  }
  const xInsetAt = (y) => (insetX * Math.max(0, y)) / height;
  const zInsetAt = (y) => (insetZ * Math.max(0, y)) / height;

  if (landmarkOnly) {
    // Fill only the four occupied wings. The original open courtyard stays empty.
    const blocks = [
      [
        center.x,
        front - thickness / 2,
        width,
        thickness,
        center.x,
        front - insetZ - thickness / 2,
        width - insetX * 2,
        thickness,
      ],
      [
        center.x,
        back + thickness / 2,
        width,
        thickness,
        center.x,
        back + insetZ + thickness / 2,
        width - insetX * 2,
        thickness,
      ],
      [
        left + thickness / 2,
        center.z,
        thickness,
        innerDepth,
        left + insetX + thickness / 2,
        center.z,
        thickness,
        innerDepth - insetZ * 2,
      ],
      [
        right - thickness / 2,
        center.z,
        thickness,
        innerDepth,
        right - insetX - thickness / 2,
        center.z,
        thickness,
        innerDepth - insetZ * 2,
      ],
    ];
    for (const [x, z, w, d, topX, topZ, topW, topD] of blocks)
      solid?.(taperedVolume({ x, z, w, d, y: 0, h: roofY, topX, topZ, topW, topD }));
  }
  if (solidBody) {
    // One convex volume seals every city-side floor and the former courtyard.
    // Detailed rooms and their collision live exclusively in the separate HQ world.
    solid?.(
      taperedVolume({
        x: center.x,
        z: center.z,
        w: width,
        d: depth,
        y: basementY,
        h: roofY - basementY,
        topX: center.x,
        topZ: center.z,
        topW: width - insetX * 2,
        topD: depth - insetZ * 2,
      }),
    );
  }

  // In the interior world the front skins retain real door openings.
  // x0/x1 denote ground-level x coordinates; outer endpoints follow the tapered facade.
  function frontStrip(x0, x1, y0, y1, inner = false) {
    const atX = (x, y) =>
      x === left || x === left + thickness
        ? x + xInsetAt(y)
        : x === right || x === right - thickness
          ? x - xInsetAt(y)
          : x;
    const xa = atX(x0, y0),
      xb = atX(x1, y0),
      ta = atX(x0, y1),
      tb = atX(x1, y1);
    const skin = inner ? innerSkin : outerSkin;
    const z = inner ? front - thickness - innerSkin / 2 : front - outerSkin / 2;
    slopeBox(
      (xa + xb) / 2,
      y0,
      z - zInsetAt(y0),
      xb - xa,
      y1 - y0,
      skin,
      (ta + tb) / 2,
      z - zInsetAt(y1),
      tb - ta,
      skin,
      inner ? interiorMaterial : wallMaterial,
      inner ? 4 : 2,
    );
  }
  const gateL = worldX(-7),
    gateR = worldX(7),
    sideL = worldX(-13.3),
    sideR = worldX(-10.7);
  if (landmarkOnly) frontStrip(left + thickness, right - thickness, basementY, roofY, true);
  if (solidBody || landmarkOnly) frontStrip(left, right, basementY, roofY);
  else {
    frontStrip(left, right, basementY, 0);
    for (const [a, b] of [
      [left, sideL],
      [sideR, gateL],
      [gateR, right],
    ])
      frontStrip(a, b, 0, 3 / scale);
    frontStrip(left, gateL, 3 / scale, 18 / scale);
    frontStrip(gateR, right, 3 / scale, 18 / scale);
    frontStrip(left, right, 18 / scale, roofY);
    // The entry axis opens directly to the central courtyard as well as the front corridor.
    frontStrip(left + thickness, right - thickness, basementY, 0, true);
    frontStrip(left + thickness, gateL, 0, 18 / scale, true);
    frontStrip(gateR, right - thickness, 0, 18 / scale, true);
    frontStrip(left + thickness, right - thickness, 18 / scale, roofY, true);
  }

  function backInnerStrip(x0, x1, y0, y1) {
    const atX = (x, y) =>
      x === left + thickness ? x + xInsetAt(y) : x === right - thickness ? x - xInsetAt(y) : x;
    const a = atX(x0, y0),
      b = atX(x1, y0),
      ta = atX(x0, y1),
      tb = atX(x1, y1);
    const z = back + thickness + innerSkin / 2;
    slopeBox(
      (a + b) / 2,
      y0,
      z + zInsetAt(y0),
      b - a,
      y1 - y0,
      innerSkin,
      (ta + tb) / 2,
      z + zInsetAt(y1),
      tb - ta,
      innerSkin,
      interiorMaterial,
      2,
    );
  }
  function sideInnerStrip(sign, z0, z1, y0, y1) {
    const inward = sign < 0 ? 1 : -1,
      x = sign < 0 ? left : right;
    const atZ = (z, y) =>
      z === back + thickness ? z + zInsetAt(y) : z === front - thickness ? z - zInsetAt(y) : z;
    const a = atZ(z0, y0),
      b = atZ(z1, y0),
      ta = atZ(z0, y1),
      tb = atZ(z1, y1);
    slopeBox(
      x + inward * (thickness + innerSkin / 2 + xInsetAt(y0)),
      y0,
      (a + b) / 2,
      innerSkin,
      y1 - y0,
      b - a,
      x + inward * (thickness + innerSkin / 2 + xInsetAt(y1)),
      (ta + tb) / 2,
      innerSkin,
      tb - ta,
      interiorMaterial,
      sign < 0 ? 5 : 3,
    );
  }
  // Thin outer and courtyard skins leave every full-depth perimeter wing hollow and occupiable.
  for (const [y0, y1] of [
    [basementY, 0],
    [0, roofY],
  ]) {
    const h = y1 - y0,
      ix0 = xInsetAt(y0),
      ix1 = xInsetAt(y1),
      iz0 = zInsetAt(y0),
      iz1 = zInsetAt(y1);
    slopeBox(
      center.x,
      y0,
      back + outerSkin / 2 + iz0,
      width - ix0 * 2,
      h,
      outerSkin,
      center.x,
      back + outerSkin / 2 + iz1,
      width - ix1 * 2,
      outerSkin,
      wallMaterial,
      4,
    );
    if (!solidBody) {
      if (y0 < 0) backInnerStrip(left + thickness, right - thickness, y0, y1);
      else {
        backInnerStrip(left + thickness, worldX(-2.4), 0, 4 / scale);
        backInnerStrip(worldX(2.4), right - thickness, 0, 4 / scale);
        backInnerStrip(left + thickness, right - thickness, 4 / scale, y1);
      }
    }
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? left : right,
        inward = sign < 0 ? 1 : -1;
      slopeBox(
        x + inward * (outerSkin / 2 + ix0),
        y0,
        center.z,
        outerSkin,
        h,
        depth - iz0 * 2,
        x + inward * (outerSkin / 2 + ix1),
        center.z,
        outerSkin,
        depth - iz1 * 2,
        wallMaterial,
        sign < 0 ? 3 : 5,
      );
      if (!solidBody) {
        if (y0 < 0) sideInnerStrip(sign, back + thickness, front - thickness, y0, y1);
        else {
          sideInnerStrip(sign, back + thickness, center.z - 2.4 / scale, 0, 4 / scale);
          sideInnerStrip(sign, center.z + 2.4 / scale, front - thickness, 0, 4 / scale);
          sideInnerStrip(sign, back + thickness, front - thickness, 4 / scale, y1);
        }
      }
    }
  }

  for (const dx of [-2.62, 2.62])
    box(worldX(dx), 0, back + thickness + 0.035, 0.24 / scale, 4.35 / scale, 0.3 / scale, '#455b73', true);
  box(center.x, 4 / scale, back + thickness + 0.035, 5.5 / scale, 0.35 / scale, 0.3 / scale, '#455b73', true);
  for (const sign of [-1, 1]) {
    const x = (sign < 0 ? left + thickness : right - thickness) - sign * 0.035;
    for (const dz of [-2.62, 2.62])
      box(x, 0, center.z + dz / scale, 0.3 / scale, 4.35 / scale, 0.24 / scale, '#455b73', true);
    box(x, 4 / scale, center.z, 0.3 / scale, 0.35 / scale, 5.5 / scale, '#455b73', true);
  }
  // No raised stone plinth. The courtyard surface sits flush with the city datum.
  if (!solidBody) {
    const courtyard = box(
      center.x,
      -0.2 / scale,
      center.z,
      innerWidth,
      0.2 / scale,
      innerDepth,
      '#b1bdcb',
      true,
    );
    courtyard.name = 'BORDER ground-level courtyard';
  }
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(70 / scale, 65 / scale),
    new THREE.MeshStandardMaterial({
      color: '#a7b5c4',
      roughness: 1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(center.x, 0.006 / scale, worldZ(282.5));
  apron.receiveShadow = true;
  scene.add(apron);

  // A monumental, recessed angular gate frame based on the front-door reference.
  // Its moving double leaves belong to the shared interior door system at z247.5.
  function gateFramePiece(a0, a1, b0, b1, y0, y1) {
    const w0 = a1 - a0,
      w1 = b1 - b0;
    slopeBox(
      worldX((a0 + a1) / 2),
      y0 / scale,
      worldZ(250.65) - zInsetAt(y0 / scale),
      w0 / scale,
      (y1 - y0) / scale,
      1.2 / scale,
      worldX((b0 + b1) / 2),
      worldZ(250.65) - zInsetAt(y1 / scale),
      w1 / scale,
      1.2 / scale,
      darkMaterial,
    );
  }
  for (const sign of [-1, 1]) {
    const span = (a, b) => (sign < 0 ? [-b, -a] : [a, b]);
    let [a, b] = span(7, 9.5);
    gateFramePiece(a, b, a, b, 0, 8);
    const [c, d] = span(7, 13);
    gateFramePiece(a, b, c, d, 8, 18);
    const [e, f] = span(4.5, 13);
    gateFramePiece(c, d, e, f, 18, 24);
  }
  slopeBox(
    center.x,
    18 / scale,
    worldZ(250.4) - zInsetAt(18 / scale),
    14 / scale,
    6 / scale,
    1.3 / scale,
    center.x,
    worldZ(250.4) - zInsetAt(24 / scale),
    9 / scale,
    1.3 / scale,
    darkMaterial,
  );
  // Side access intercom and understated edge lights; no oversized neon billboard.
  box(worldX(-10), 0.95 / scale, worldZ(250.22), 0.26 / scale, 0.48 / scale, 0.12 / scale, '#263c4b', true);
  box(worldX(-10), 1.08 / scale, worldZ(250.3), 0.16 / scale, 0.12 / scale, 0.02 / scale, '#78c8d1');
  for (const x of [-9.3, 9.3])
    box(worldX(x), 0.12 / scale, worldZ(250.3), 0.06 / scale, 6.7 / scale, 0.025 / scale, '#728c9e');
  const gateLabel = document.createElement('canvas');
  gateLabel.width = 1024;
  gateLabel.height = 128;
  const gl = gateLabel.getContext('2d');
  gl.fillStyle = '#202b39';
  gl.fillRect(0, 0, 1024, 128);
  gl.fillStyle = '#c8d8e7';
  gl.textAlign = 'center';
  gl.font = '600 44px sans-serif';
  gl.fillText('BORDER  /  HEADQUARTERS', 512, 82);
  const gateTexture = new THREE.CanvasTexture(gateLabel);
  gateTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(13 / scale, 1.6 / scale),
    new THREE.MeshBasicMaterial({ map: gateTexture }),
  );
  label.position.set(center.x, 22 / scale, worldZ(251.12) - zInsetAt(22 / scale));
  scene.add(label);

  // Continuous roof ring, with physical openings for the shared stairs and elevator.
  const halfW = width / 2 - insetX,
    halfD = depth / 2 - insetZ;
  const roofRects = solidBody
    ? [{ x0: center.x - halfW, x1: center.x + halfW, z0: center.z - halfD, z1: center.z + halfD }]
    : [
        {
          x0: center.x - halfW,
          x1: center.x + halfW,
          z0: center.z + halfD - thickness,
          z1: center.z + halfD,
        },
        {
          x0: center.x - halfW,
          x1: center.x + halfW,
          z0: center.z - halfD,
          z1: center.z - halfD + thickness,
        },
        {
          x0: center.x - halfW,
          x1: center.x - halfW + thickness,
          z0: center.z - halfD + thickness,
          z1: center.z + halfD - thickness,
        },
        {
          x0: center.x + halfW - thickness,
          x1: center.x + halfW,
          z0: center.z - halfD + thickness,
          z1: center.z + halfD - thickness,
        },
      ];
  const coreDefinitions = Layout.HQ_CORES ?? [{ x: 43, z: 198 }];
  const holes =
    solidBody || landmarkOnly
      ? []
      : coreDefinitions.flatMap((core) => [
          { x0: worldX(core.x - 2), x1: worldX(core.x + 2), z0: worldZ(core.z - 2), z1: worldZ(core.z + 2) },
          { x0: worldX(core.x + 5), x1: worldX(core.x + 19), z0: worldZ(core.z - 6), z1: worldZ(core.z + 8) },
        ]);
  let pieces = roofRects;
  for (const hole of holes)
    pieces = pieces.flatMap((r) => {
      const a = Math.max(r.x0, hole.x0),
        b = Math.min(r.x1, hole.x1),
        c = Math.max(r.z0, hole.z0),
        d = Math.min(r.z1, hole.z1);
      if (a >= b || c >= d) return [r];
      return [
        { x0: r.x0, x1: a, z0: r.z0, z1: r.z1 },
        { x0: b, x1: r.x1, z0: r.z0, z1: r.z1 },
        { x0: a, x1: b, z0: r.z0, z1: c },
        { x0: a, x1: b, z0: d, z1: r.z1 },
      ].filter((v) => v.x1 - v.x0 > 1e-6 && v.z1 - v.z0 > 1e-6);
    });
  for (const r of pieces)
    box(
      (r.x0 + r.x1) / 2,
      roofY - 0.18 / scale,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      0.18 / scale,
      r.z1 - r.z0,
      '#74869d',
      true,
    );
  for (const sign of [-1, 1]) {
    box(
      center.x,
      roofY,
      center.z + sign * halfD,
      width - insetX * 2,
      1.2 / scale,
      0.25 / scale,
      '#c0cbdc',
      true,
    );
    box(
      center.x,
      roofY,
      center.z + sign * (halfD - thickness),
      innerWidth - insetX * 2,
      1.2 / scale,
      0.25 / scale,
      '#c0cbdc',
      true,
    );
    box(
      center.x + sign * halfW,
      roofY,
      center.z,
      0.25 / scale,
      1.2 / scale,
      depth - insetZ * 2,
      '#c0cbdc',
      true,
    );
    box(
      center.x + sign * (halfW - thickness),
      roofY,
      center.z,
      0.25 / scale,
      1.2 / scale,
      innerDepth - insetZ * 2,
      '#c0cbdc',
      true,
    );
  }

  const spireMaterials = {
    steelMat: new THREE.MeshStandardMaterial({ color: '#c4d0df', roughness: 0.52, metalness: 0.45 }),
    darkMat: new THREE.MeshStandardMaterial({ color: '#39495e', roughness: 0.62, metalness: 0.4 }),
    beaconMat: new THREE.MeshBasicMaterial({ color: '#e84a4a', toneMapped: false }),
  };
  const corbelMat = new THREE.MeshStandardMaterial({ color: '#b4c0d2', roughness: 0.86, metalness: 0.1 });
  const fluteMat = new THREE.MeshStandardMaterial({ color: '#33445c', roughness: 0.72, metalness: 0.22 });
  const winGlassMat = new THREE.MeshStandardMaterial({ color: '#243548', roughness: 0.55, metalness: 0.35 });
  const winBrowMat = new THREE.MeshStandardMaterial({ color: '#8d9cb4', roughness: 0.8, metalness: 0.15 });
  const spireBoxCollector = createInstanceCollector();
  const spireTipCollector = createInstanceCollector();
  const spireBeaconCollector = createInstanceCollector();
  const fluteCollector = createInstanceCollector();
  const spireCollectors = {
    boxCollector: spireBoxCollector,
    tipCollector: spireTipCollector,
    beaconCollector: spireBeaconCollector,
  };

  function tower(x, z, w = 4.2, h = 5.6) {
    const base = height * 0.85,
      d = 4.0,
      t = 0.08;
    const outX = x > center.x ? 1 : -1;
    const outZ = z > center.z ? 1 : -1;
    // Cantilevered square corner bastion shell (clean cool anime concrete matching Border_s2e9.png)
    for (const dx of [-w / 2, w / 2]) box(x + dx, base, z, t, h, d, '#cbd5e3', true);
    for (const dz of [-d / 2, d / 2]) box(x, base, z + dz, w, h, t, '#cbd5e3', true);
    box(x, base - 0.14, z, w + 0.18, 0.16, d + 0.18, '#a6b4c8', true);
    box(x, base + h, z, w, 0.06, d, '#5e6d84', true);
    for (const dz of [-d / 2, d / 2]) box(x, base + h, z + dz, w + 0.24, 0.42, 0.18, '#dce4f0', true);
    for (const dx of [-w / 2, w / 2]) box(x + dx, base + h, z, 0.18, 0.42, d + 0.24, '#dce4f0', true);

    // Sculpted curved corbel underside (5 crisp smooth tapered steps) flowing cleanly into fortress corner
    const supportHeight = 3.5;
    const corbelSteps = 5;
    for (let i = 0; i < corbelSteps; i++) {
      const t0 = i / corbelSteps,
        t1 = (i + 1) / corbelSteps;
      const w0 = 0.25 + (w * 0.88 - 0.25) * (1 - t0) ** 1.55;
      const w1 = 0.25 + (w * 0.88 - 0.25) * (1 - t1) ** 1.55;
      const d0 = 0.25 + (d * 0.88 - 0.25) * (1 - t0) ** 1.55;
      const d1 = 0.25 + (d * 0.88 - 0.25) * (1 - t1) ** 1.55;
      const m = slopeBox(
        x - outX * ((w - w1) * 0.34),
        base - 0.14 - supportHeight * t1,
        z - outZ * ((d - d1) * 0.34),
        w1,
        supportHeight / corbelSteps,
        d1,
        x - outX * ((w - w0) * 0.34),
        z - outZ * ((d - d0) * 0.34),
        w0,
        d0,
        corbelMat,
      );
      if (m) m.castShadow = false;
    }
    fluteCollector.add(
      'flute',
      fluteMat,
      x + outX * (w * 0.11),
      base - 1.9,
      z + outZ * (d * 0.11),
      1,
      1,
      1,
    );

    // 5 crisp recessed vertical slit windows near the top of BOTH outer faces (batched)
    const winY = base + h * 0.64;
    for (let i = 0; i < 5; i++) {
      const u = -w * 0.34 + i * (w * 0.17);
      spireBoxCollector.add('win-glass', winGlassMat, x + u, winY + 0.28, z + outZ * (d / 2 + 0.04), 0.2, 0.56, 0.05);
      spireBoxCollector.add('win-brow', winBrowMat, x + u, winY + 0.59, z + outZ * (d / 2 + 0.06), 0.24, 0.06, 0.08);
      const v = -d * 0.34 + i * (d * 0.17);
      spireBoxCollector.add('win-glass', winGlassMat, x + outX * (w / 2 + 0.04), winY + 0.28, z + v, 0.05, 0.56, 0.2);
      spireBoxCollector.add('win-brow', winBrowMat, x + outX * (w / 2 + 0.06), winY + 0.59, z + v, 0.08, 0.06, 0.24);
    }

    // 4 corner open-frame lattice/truss spire pylons on the tower roof (batched)
    const spireY = base + h + 0.42;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addLatticeSpireInstances(
          spireCollectors,
          x + sx * (w * 0.38),
          spireY,
          z + sz * (d * 0.38),
          sx === outX && sz === outZ ? 2.15 : 1.75,
          spireMaterials,
        );
      }
    }
  }
  tower(left + insetX, front - insetZ, 4.2, 5.7);
  tower(right - insetX, front - insetZ, 4.4, 6.0);
  tower(left + insetX, back + insetZ, 4.2, 5.6);
  tower(right - insetX, back + insetZ, 4.2, 5.5);

  // Iconic giant asymmetric cantilevered command/observation block on the South-West wall (BorderHQ_(anime).jpg)
  const controlBase = height * 0.7,
    controlTop = height * 1.15;
  const controlH = controlTop - controlBase;
  const controlX = worldX(-368),
    controlZ = front - zInsetAt(controlBase) + 1.05;
  const controlW = 13.8,
    controlD = 5.4;
  box(controlX, controlBase, controlZ, controlW, controlH, controlD, '#c8d2e0', true);
  box(controlX, controlTop, controlZ, controlW + 0.35, 0.32, controlD + 0.35, '#dce5f0', true);
  box(controlX, controlBase - 0.18, controlZ, controlW + 0.2, 0.18, controlD + 0.2, '#9daac0', true);
  slopeBox(
    controlX,
    controlBase - 2.35,
    controlZ - 0.55,
    controlW * 0.86,
    2.2,
    controlD * 0.56,
    controlX,
    controlZ,
    controlW * 0.98,
    controlD * 0.96,
    corbelMat,
  );
  box(controlX, height * 0.9, front - insetZ - 0.8, controlW * 0.85, 1.4, 3.2, '#99a8be', true);
  // 4 horizontal rows x 8 crisp recessed slit windows across front face + 4 rows x 5 on both sides (batched)
  for (let row = 0; row < 4; row++) {
    const wy = controlBase + 1.35 + row * ((controlH - 2.2) / 3.6);
    for (let col = 0; col < 8; col++) {
      const wx = controlX - controlW * 0.4 + col * ((controlW * 0.8) / 7);
      spireBoxCollector.add('win-glass', winGlassMat, wx, wy + 0.29, controlZ + controlD / 2 + 0.04, 0.44, 0.58, 0.06);
      spireBoxCollector.add('win-brow', winBrowMat, wx, wy + 0.62, controlZ + controlD / 2 + 0.06, 0.52, 0.08, 0.08);
    }
    for (const sx of [-1, 1]) {
      for (let col = 0; col < 5; col++) {
        const wz = controlZ - controlD * 0.34 + col * ((controlD * 0.68) / 4);
        spireBoxCollector.add(
          'win-glass',
          winGlassMat,
          controlX + sx * (controlW / 2 + 0.04),
          wy + 0.29,
          wz,
          0.06,
          0.58,
          0.38,
        );
      }
    }
  }
  // 4 corner lattice/truss spire pylons + central radome atop the giant cantilevered block (batched)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addLatticeSpireInstances(
        spireCollectors,
        controlX + sx * (controlW * 0.44),
        controlTop + 0.32,
        controlZ + sz * (controlD * 0.42),
        2.5,
        spireMaterials,
      );
    }
  }
  const cmdDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: '#dce5f0', roughness: 0.48 }),
  );
  cmdDome.position.set(controlX, controlTop + 0.32, controlZ);
  scene.add(cmdDome);

  spireBoxCollector.flush(scene, undefined, false);
  spireTipCollector.flush(scene, new THREE.CylinderGeometry(0.008, 0.036, 1, 6), false);
  spireBeaconCollector.flush(scene, new THREE.SphereGeometry(1, 6, 6), false);
  fluteCollector.flush(scene, new THREE.CylinderGeometry(0.24, 0.05, 3.6, 8), false);

  // Monumental exterior facade relief: stepped armored skirt, 45deg shoulder, upper cornice & expansion ribs
  buildExteriorFacadeDetails({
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
    landmarkOnly,
    solidBody,
  });

  // Official hexagonal BORDER emblems (Border_s2e9.png & BorderHQ_(anime).jpg)
  const emblemTexture = makeOfficialBorderEmblemTexture();
  const emblemMaterial = new THREE.MeshStandardMaterial({
    map: emblemTexture,
    transparent: true,
    roughness: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const emblemY = height * 0.59;
  const emblemSize = 11.8; // ~189 m diameter cleanly framed above stepped lower skirt & below cornice
  const slopeTiltZ = Math.atan(insetZ / height);
  const slopeTiltX = Math.atan(insetX / height);
  // South Front Emblem (right of gatehouse, balanced opposite the SW cantilevered command block)
  const frontEmblem = new THREE.Mesh(new THREE.PlaneGeometry(emblemSize, emblemSize), emblemMaterial);
  frontEmblem.position.set(worldX(220), emblemY, front + 0.12 - zInsetAt(emblemY));
  frontEmblem.rotation.x = -slopeTiltZ;
  scene.add(frontEmblem);
  // East End Wall Emblem (centered between SE & NE corner towers — iconic BorderHQ_(anime).jpg angle!)
  const eastEmblem = new THREE.Mesh(new THREE.PlaneGeometry(emblemSize, emblemSize), emblemMaterial);
  eastEmblem.position.set(right + 0.12 - xInsetAt(emblemY), emblemY, center.z);
  eastEmblem.rotation.order = 'YXZ';
  eastEmblem.rotation.y = Math.PI / 2;
  eastEmblem.rotation.x = -slopeTiltX;
  scene.add(eastEmblem);
  // West End Wall Emblem (symmetric on opposite shorter end wall)
  const westEmblem = new THREE.Mesh(new THREE.PlaneGeometry(emblemSize, emblemSize), emblemMaterial);
  westEmblem.position.set(left - 0.12 + xInsetAt(emblemY), emblemY, center.z);
  westEmblem.rotation.order = 'YXZ';
  westEmblem.rotation.y = -Math.PI / 2;
  westEmblem.rotation.x = -slopeTiltX;
  scene.add(westEmblem);

  return {
    name: landmarkOnly
      ? 'BORDER open-courtyard city landmark'
      : solidBody
        ? 'BORDER solid city landmark'
        : 'BORDER full-perimeter hollow fortress',
    landmarkOnly,
    solidBody,
    openRoof: !solidBody,
    courtyard: { width: innerWidth, depth: innerDepth },
    wallCount: 4,
    width,
    depth,
    height,
    towers: 4,
    emblems: 3,
    stoneFoundation: false,
    occupiedWingDepth: solidBody || landmarkOnly ? 0 : thickness * scale,
    basementDepth: -basementY * scale,
    gate: {
      x: 0,
      z: 247.5,
      width: 14,
      height: 18,
      groundY: 0,
      sideDoor: { x: -12, z: 249.4, width: 2.6, height: 3 },
    },
    shellThickness: { outer: 0.9, inner: 0.6 },
    previewPosition: new THREE.Vector3(100, 43, -7),
    previewLook: new THREE.Vector3(23, 12, -116),
  };
}
