import * as THREE from 'three';
import { createCollisionIndex } from './city-layout.js';

// The virtual arena is independent of the physical headquarters floor plan.
export const HQ_TRAINING_LAYOUT = Object.freeze({
  code: 'SIM-01',
  y: 1000,
  halfSize: 90,
  wallHeight: 36,
  platformHeight: 6,
  stairCenters: [-64, 64],
  stairSteps: 40,
  spawn: { x: 0, y: 1000, z: 30 },
});

function simulationMaterial(color) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    metalness: 0.08,
    emissive: color,
    emissiveIntensity: 0.09,
  });
  // World-aligned lines join across walls, steps and buildings. They are shaded
  // on the actual surfaces, so there is no second coplanar grid mesh to flicker.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hqGridColor = { value: new THREE.Color('#43ddf5') };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vHQGridWorld;\nvarying vec3 vHQGridNormal;',
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 hqGridVertex = vec4(transformed, 1.0);
        vec3 hqGridNormal = objectNormal;
        #ifdef USE_INSTANCING
          hqGridVertex = instanceMatrix * hqGridVertex;
          hqGridNormal = mat3(instanceMatrix) * hqGridNormal;
        #endif
        vHQGridWorld = (modelMatrix * hqGridVertex).xyz;
        vHQGridNormal = normalize(mat3(modelMatrix) * hqGridNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vHQGridWorld;\nvarying vec3 vHQGridNormal;\nuniform vec3 hqGridColor;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 hqP = vHQGridWorld - vec3(0.0, ${HQ_TRAINING_LAYOUT.y.toFixed(1)}, 0.0);
        vec3 hqN = abs(normalize(vHQGridNormal));
        vec2 hqUV = hqN.y > 0.5 ? hqP.xz : (hqN.x > 0.5 ? hqP.zy : hqP.xy);
        vec2 hqFineUV = hqUV / 2.0;
        vec2 hqFine = abs(fract(hqFineUV + 0.5) - 0.5) / max(fwidth(hqFineUV), vec2(0.0001));
        vec2 hqMajorUV = hqUV / 10.0;
        vec2 hqMajor = abs(fract(hqMajorUV + 0.5) - 0.5) / max(fwidth(hqMajorUV), vec2(0.0001));
        float hqGrid = max((1.0 - min(min(hqFine.x, hqFine.y), 1.0)) * 0.42,
                           (1.0 - min(min(hqMajor.x, hqMajor.y), 1.0)) * 0.76);
        diffuseColor.rgb = mix(diffuseColor.rgb, hqGridColor, hqGrid * 0.8);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hqGridColor * hqGrid * 0.65;',
      );
  };
  material.customProgramCacheKey = () => 'border-simulation-world-grid-v1';
  return material;
}

function makeHoloGridTexture(repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 512);
  // Soft translucent cyan veil tint
  ctx.fillStyle = 'rgba(46, 186, 240, 0.16)';
  ctx.fillRect(0, 0, 512, 512);
  // Crisp fine cyan grid lines (8x8 per tile)
  ctx.strokeStyle = 'rgba(130, 240, 255, 0.72)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = i * 64;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  // Luminous major cyan grid lines (2x2 per tile)
  ctx.strokeStyle = 'rgba(204, 252, 255, 0.96)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 2; i++) {
    const p = i * 256;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createHQTraining({
  scene,
  getReturnScene = () => scene,
  worldObjects,
  motor,
  onTransition,
  notify,
  storage,
}) {
  const { y, halfSize, wallHeight, platformHeight, stairSteps } = HQ_TRAINING_LAYOUT;
  const root = new THREE.Group();
  root.name = 'SIM-01 模擬訓練空間';
  const virtualScene = new THREE.Scene();
  virtualScene.background = new THREE.Color('#4a7eb0');
  virtualScene.fog = new THREE.Fog('#6a9cc9', 120, 320);
  virtualScene.add(root);
  const initialScene = scene ?? getReturnScene();
  if (initialScene?.children) {
    for (const light of initialScene.children.filter((o) => o.isLight)) {
      const copy = light.clone();
      copy.castShadow = false;
      virtualScene.add(copy);
    }
  }
  // Keep the simulation crisp and bright like the anime's white-and-sky-blue hall.
  virtualScene.add(new THREE.HemisphereLight('#dff6ff', '#5c7896', 1.65));
  const fill = new THREE.DirectionalLight('#eef8ff', 1.55);
  fill.position.set(-45, y + 75, 35);
  fill.target.position.set(0, y, 0);
  virtualScene.add(fill, fill.target);

  let visualObjects = [];
  let returnScene = initialScene;
  root.visible = false;
  const index = createCollisionIndex(),
    targets = [],
    meshes = [];
  const batches = new Map(),
    geometry = new THREE.BoxGeometry(1, 1, 1);
  let boxCount = 0;
  let active = false,
    anchor = null,
    time = 0,
    hits = 0,
    shots = 0,
    finished = false,
    best = 0;
  try {
    best = Number(storage?.getItem('mikado-hq-training-best')) || 0;
  } catch {}
  function box(x, by, z, w, h, d, color, collide = true) {
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color).push({ x, y: by + h / 2, z, w, h, d });
    boxCount++;
    if (collide) return index.add({ x, y: by, z, w, h, d });
    return null;
  }
  function rail(x, by, z, w, d) {
    index.add({ x, y: by, z, w, h: 1.1, d });
    for (const height of [0.48, 1.04]) box(x, by + height, z, w, 0.045, d, '#d2dfe8', false);
    const alongX = w >= d,
      length = Math.max(w, d),
      count = Math.ceil(length / 2);
    for (let i = 0; i <= count; i++)
      box(
        x + (alongX ? (i / count - 0.5) * length : 0),
        by,
        z + (alongX ? 0 : (i / count - 0.5) * length),
        0.07,
        1.08,
        0.07,
        '#d2dfe8',
        false,
      );
  }
  function sign(text, x, sy, z, w = 16, h = 1.1, turn = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const context = canvas.getContext('2d');
    context.fillStyle = '#173a59';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = `600 ${Math.round(canvas.height * 0.6)}px sans-serif`;
    context.fillStyle = '#b6f6ff';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 22);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, sy, z);
    mesh.rotation.y = turn;
    root.add(mesh);
  }

  // Arena floor (cool sky-tinted concrete)
  box(0, y - 0.4, 0, 180, 0.4, 180, '#8ba9c4');

  // Towering white observation walls behind the stairs & flanks (訓練空間.jpg / 訓練空間2.jpg)
  for (const side of [-1, 1]) {
    // Crisp bright white/off-white enclosing walls
    box(side * halfSize, y, 0, 1.2, wallHeight, 181.2, '#dce5ec');
    box(0, y, side * halfSize, 181.2, wallHeight, 1.2, '#e4ecf1');

    // Architectural framing: horizontal cornice ledges & vertical expansion seam pilasters
    for (const ly of [12.5, 22.8, 33.8]) {
      box(0, y + ly, side * 89.2, 178, 0.34, 0.42, '#c0cfd9', false);
      box(side * 89.2, y + ly, 0, 0.42, 0.34, 178, '#c0cfd9', false);
    }
    for (let u = -80; u <= 80; u += 16) {
      box(u, y, side * 89.25, 0.48, wallHeight, 0.34, '#c4d2dc', false);
      box(side * 89.25, y, u, 0.34, wallHeight, 0.48, '#c4d2dc', false);
    }

    // Brick-red architectural base fascia continuing along side flank walls (matching 訓練空間.jpg)
    box(side * 89.15, y, 0, 0.28, 4.6, 120, '#8f4e56', false);
    box(side * 89.15, y + 4.6, 0, 0.34, 0.38, 120, '#d2dfe8', false);

    // Mid-level dark rectangular observation window bands along all four walls
    for (let u = -72; u <= 72; u += 24) {
      // North & south walls
      box(u, y + 15.8, side * 89.22, 8.2, 2.3, 0.24, '#1b2f43', false);
      for (const mx of [-2.1, 0, 2.1]) {
        box(u + mx, y + 15.8, side * 89.08, 0.22, 2.3, 0.14, '#e4ecf1', false);
      }
      // East & west walls
      box(side * 89.22, y + 15.8, u, 0.24, 2.3, 8.2, '#1b2f43', false);
      for (const mz of [-2.1, 0, 2.1]) {
        box(side * 89.08, y + 15.8, u + mz, 0.14, 2.3, 0.22, '#e4ecf1', false);
      }
    }

    // Iconic top-center projecting white observation gallery boxes above each grandstand & arena center
    // Features the anime's signature [square] [4-pane wide rectangle] [square] dark window array
    for (const gx of [-64, 0, 64]) {
      const boxZ = side * 88.45;
      const winZ = side * 87.52;
      const mullZ = side * 87.44;
      box(gx, y + 23.2, boxZ, 26, 12.2, 1.8, '#e8f0f5', false);
      box(gx, y + 23.0, boxZ, 26.6, 0.36, 2.0, '#c2d1dc', false);
      // Center wide 4-pane dark rectangular window
      box(gx, y + 29.2, winZ, 9.6, 3.2, 0.22, '#182b3d', false);
      for (const mx of [-2.4, 0, 2.4]) {
        box(gx + mx, y + 29.2, mullZ, 0.24, 3.2, 0.16, '#e8f0f5', false);
      }
      // Flanking dark square observation windows
      for (const sx of [-8.8, 8.8]) {
        box(gx + sx, y + 29.2, winZ, 2.4, 3.2, 0.22, '#182b3d', false);
      }
      // Balcony-level twin dark square observation ports directly behind the grandstand crest
      for (const px of [-6.8, 6.8]) {
        box(gx + px, y + platformHeight + 1.0, side * 89.2, 2.1, 2.2, 0.24, '#1b2f43', false);
      }
    }
  }

  // Opposing broad sky-blue stepped grandstands & observation terraces
  const rampSlopeLen = Math.hypot(30, platformHeight);
  const rampPitch = Math.atan2(platformHeight, 30);
  const sideRampMat = simulationMaterial('#d2dfe8');

  for (const side of [-1, 1]) {
    // Observation terrace structure + vivid sky-blue terrace surface
    box(0, y, side * 75, 178, platformHeight, 30, '#4a9ad4');
    box(side * 84, y + platformHeight - 0.28, 0, 10, 0.28, 120, '#4a9ad4');
    rail(side * 78.8, y + platformHeight, 0, 0.09, 119);

    // Dark brick-red base fascia (#8f4e56) & crisp pale-gray coping (#d2dfe8) underneath the observation terrace
    for (const [a, b] of [
      [-89, -75.2],
      [-52.8, 52.8],
      [75.2, 89],
    ]) {
      const cx = (a + b) / 2;
      const span = b - a;
      rail(cx, y + platformHeight, side * 60.15, span, 0.09);
      // Lower off-white concourse base wall
      box(cx, y, side * 59.86, span, 2.2, 0.22, '#d8e3eb', false);
      // Iconic dark brick-red base fascia band underneath the observation terrace
      box(cx, y + 2.2, side * 59.84, span, platformHeight - 2.78, 0.26, '#8f4e56', false);
      // Pale-gray architectural terrace lip coping
      box(cx, y + platformHeight - 0.58, side * 59.82, span, 0.58, 0.3, '#d2dfe8', false);
    }

    // Broad sky-blue stepped grandstands flanked by crisp pale-gray side ramp strips
    for (const x of HQ_TRAINING_LAYOUT.stairCenters) {
      for (let step = 0; step < stairSteps; step++) {
        const h = ((step + 1) * platformHeight) / stairSteps;
        const sz = side * (30 + ((step + 0.5) * 30) / stairSteps);
        const sd = 30 / stairSteps + 0.002;
        // Central vivid sky-blue steps (#4a9ad4)
        box(x, y, sz, 17.2, h, sd, '#4a9ad4');
        // Crisp pale-gray flanking side ramp strips (#d2dfe8), preserving full 22 m walkable stair width
        box(x - 9.8, y, sz, 2.4, h, sd, '#d2dfe8');
        box(x + 9.8, y, sz, 2.4, h, sd, '#d2dfe8');
      }
      // Smooth non-colliding pale-gray sloped ramp overlays on the side strips (matching 訓練空間.jpg)
      for (const offset of [-9.8, 9.8]) {
        const ramp = new THREE.Mesh(geometry, sideRampMat);
        ramp.scale.set(2.36, 0.14, rampSlopeLen);
        ramp.position.set(x + offset, y + platformHeight / 2 + 0.05, side * 45);
        ramp.rotation.x = side > 0 ? -rampPitch : rampPitch;
        root.add(ramp);
      }
      for (const edge of [x - 11.1, x + 11.1])
        for (let step = 0; step < 10; step++)
          rail(edge, y + (step * platformHeight) / 10, side * (30 + (step + 0.5) * 3), 0.08, 3);
    }

    // Lower concourse observation doorways beneath the brick-red fascia
    for (const x of [-30, 0, 30]) {
      box(x, y, side * 59.68, 4.2, 3.2, 0.32, '#1d364c');
      box(x, y + 3.2, side * 59.52, 5.0, 0.28, 0.44, '#d2dfe8');
      for (const dx of [-2.3, 2.3]) box(x + dx, y, side * 59.52, 0.26, 3.48, 0.44, '#d2dfe8');
    }
  }

  // Urban combat cover blocks (kept at exact coordinates for target sightline safety)
  for (const [x, z, w, h, d] of [
    [-32, 10, 18, 8, 14],
    [34, -6, 14, 12, 18],
  ]) {
    box(x, y, z, w, h, d, '#d8e3ec');
    for (let level = 0; level < h / 3; level++) {
      box(x, y + level * 3 + 2.1, z + d / 2 + 0.09, w - 1.4, 0.3, 0.16, '#4a9ad4');
      for (const dx of [-w * 0.3, 0, w * 0.3])
        box(x + dx, y + level * 3 + 0.8, z + d / 2 + 0.1, w * 0.19, 1.1, 0.16, '#1e3852');
    }
    box(x, y + h, z, w + 0.5, 0.22, d + 0.5, '#9ab6cc');
  }
  for (const [x, z] of [
    [-19, -10],
    [20, 19],
    [0, -8],
  ])
    box(x, y, z, 6, 1.05, 2, '#4a9ad4');

  sign('SIM-01　模擬訓練空間', 0, y + 12.6, -88.5, 30, 1.7);
  sign('觀察平台　← 西側樓梯　｜　東側樓梯 →', 0, y + 4.4, -59.42, 33, 1.1);
  sign('SIM-01 / RETURN TO HEADQUARTERS', 0, y + 4.4, 59.42, 34, 1.1, Math.PI);

  // Layered translucent cyan holographic grid veils spanning vertical partition frames
  // Kept purely non-colliding and well clear of the 6 target sightlines!
  const veilSpecs = [
    // Upper cross-arena translucent grid curtains (y from y+11.5 to y+35.5)
    { x: 0, cy: y + 23.5, z: -56, w: 176, h: 24, rotY: 0 },
    { x: 0, cy: y + 23.5, z: -20, w: 176, h: 24, rotY: 0 },
    { x: 0, cy: y + 23.5, z: 16, w: 176, h: 24, rotY: 0 },
    { x: -46, cy: y + 23.5, z: 0, w: 176, h: 24, rotY: Math.PI / 2 },
    { x: 46, cy: y + 23.5, z: 0, w: 176, h: 24, rotY: Math.PI / 2 },
    // Tall outer flank vertical holographic grid partitions outside target corridor (x = ±54)
    { x: -54, cy: y + 18.0, z: 0, w: 116, h: 34, rotY: Math.PI / 2 },
    { x: 54, cy: y + 18.0, z: 0, w: 116, h: 34, rotY: Math.PI / 2 },
  ];
  const veilEdgeMat = new THREE.MeshBasicMaterial({
    color: '#9bf6ff',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  for (const spec of veilSpecs) {
    const tex = makeHoloGridTexture(spec.w / 12, spec.h / 12);
    const veilMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: '#7ef0ff',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), veilMat);
    plane.name = 'SIM-01 holographic grid veil';
    plane.position.set(spec.x, spec.cy, spec.z);
    plane.rotation.y = spec.rotY;
    root.add(plane);

    // Crisp luminous bottom edge frame line on each vertical grid partition
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, 0.16), veilEdgeMat);
    edge.position.set(spec.x, spec.cy - spec.h / 2, spec.z);
    edge.rotation.y = spec.rotY;
    root.add(edge);
  }

  const matrix = new THREE.Matrix4();
  for (const [color, list] of batches) {
    const mesh = new THREE.InstancedMesh(geometry, simulationMaterial(color), list.length);
    mesh.name = 'SIM-01 gridded architecture';
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      matrix.makeScale(p.w, p.h, p.d);
      matrix.setPosition(p.x, p.y, p.z);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  for (let i = 0; i < 6; i++) {
    const t = {
      id: `HQ-${i + 1}`,
      position: { x: -45 + i * 18, y: y + 2 + (i % 3), z: -40 - (i % 2) * 12 },
      radius: 1.1,
      maxHealth: 32,
      health: 32,
    };
    targets.push(t);
    const g = new THREE.Group();
    g.position.copy(t.position);
    g.add(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.6), new THREE.MeshBasicMaterial({ color: '#36e8f6' })),
    );
    g.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.035, 6, 32),
        new THREE.MeshBasicMaterial({ color: '#66e8f9' }),
      ),
    );
    root.add(g);
    meshes.push(g);
  }
  const label = document.createElement('button');
  label.id = 'hq-training-exit';
  label.hidden = true;
  label.onclick = () => stop();
  document.body.append(label);
  function reset() {
    time = hits = shots = 0;
    finished = false;
    targets.forEach((t, i) => {
      t.health = t.maxHealth;
      meshes[i].visible = true;
    });
  }
  function start(view) {
    if (active) return;
    anchor = { position: { ...motor.position }, yaw: view.yaw, pitch: view.pitch };
    active = true;
    reset();
    returnScene = getReturnScene() ?? scene;
    const excluded = (typeof worldObjects === 'function' ? worldObjects() : worldObjects) ?? [];
    visualObjects = returnScene.children.filter((o) => !o.isLight && !excluded.includes(o));
    for (const o of visualObjects) virtualScene.add(o);
    root.visible = true;
    motor.teleport({ ...HQ_TRAINING_LAYOUT.spawn }, 0);
    onTransition(0, 0);
    label.hidden = false;
    notify('SIM-01 模擬訓練空間：擊破六靶 · F 返回基地 · R 重試');
  }
  function stop() {
    if (!active) return false;
    active = false;
    root.visible = false;
    label.hidden = true;
    const targetScene = getReturnScene() ?? returnScene ?? scene;
    for (const o of visualObjects) targetScene.add(o);
    visualObjects = [];
    motor.teleport(anchor.position, anchor.yaw);
    onTransition(anchor.yaw, anchor.pitch);
    notify('已返回基地訓練終端');
    return true;
  }
  return {
    scene: virtualScene,
    start,
    stop,
    index,
    y,
    targets,
    recordShot() {
      if (active && !finished) shots++;
    },
    hit(id, damage) {
      const t = targets.find((t) => t.id === id);
      if (!active || !t || t.health <= 0 || !(damage > 0)) return false;
      t.health = Math.max(0, t.health - damage);
      hits++;
      if (targets.every((t) => t.health <= 0)) {
        finished = true;
        const score = Math.max(0, Math.round(1000 - time * 5 + Math.min(1, hits / Math.max(1, shots)) * 300));
        best = Math.max(best, score);
        try {
          storage?.setItem('mikado-hq-training-best', String(best));
        } catch {}
        notify(`六靶擊破 · ${time.toFixed(1)} 秒 · ${score} 分 · F 返回／R 重試`);
      }
      return true;
    },
    retry() {
      if (!active) return;
      reset();
      motor.teleport({ ...HQ_TRAINING_LAYOUT.spawn }, 0);
      onTransition(0, 0);
    },
    update(dt) {
      if (!active) return;
      if (!finished) time += Math.max(0, dt);
      meshes.forEach((m, i) => {
        m.visible = targets[i].health > 0;
        m.rotation.y += dt * 0.5;
      });
      label.textContent = `SIM-01 模擬訓練空間 ｜ ${targets.filter((t) => t.health <= 0).length}/6 ｜ ${time.toFixed(1)} s ｜ F 返回基地`;
    },
    get active() {
      return active;
    },
    get snapshot() {
      return {
        active,
        code: HQ_TRAINING_LAYOUT.code,
        time,
        hits,
        shots,
        best,
        cleared: targets.filter((t) => t.health <= 0).length,
        finished,
        geometry: {
          boxes: boxCount,
          batches: batches.size,
          stairs: 4,
          steps: stairSteps * 4,
          platforms: 4,
          gridded: true,
        },
      };
    },
  };
}
