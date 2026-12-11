import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { installCanvasDocument } from '../src/hq-test-helpers.js';
import { createHeadquarters } from '../src/headquarters.js';
import { buildExteriorRooftopDetails } from '../src/hq-exterior-details.js';
import { createHQPortals, HQ_PORTALS } from '../src/hq-portals.js';
import { createHQWorld, HQ_CITY_RETURN, HQ_ROOF_RETURN, HQ_WORLD_ENTRY } from '../src/hq-world.js';
import { createLandscape } from '../src/landscape.js';
import { BASE, CITY, createCollisionIndex, riverZ, groundHeight, terrainHeight, settlementDensity, inRiver, inCampus, ringDistance, seededRandom } from '../src/city-layout.js';
import { BATTLE_SPAWN, ARENA } from '../src/battle-session.js';
import { RANGE_SPAWN } from '../src/range-challenge.js';

// Node.js shim for GLTFExporter binary ArrayBuffer export
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        this.onloadend?.();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = 'data:application/octet-stream;base64,' + Buffer.from(buf).toString('base64');
        this.onloadend?.();
      });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const UNITY_ROOT = path.join(REPO_ROOT, 'unity');
const MODELS_DIR = path.join(UNITY_ROOT, 'Assets', 'Models');
const DATA_DIR = path.join(UNITY_ROOT, 'Assets', 'Resources', 'Data');

fs.mkdirSync(path.join(MODELS_DIR, 'City'), { recursive: true });
fs.mkdirSync(path.join(MODELS_DIR, 'HQ'), { recursive: true });
fs.mkdirSync(path.join(MODELS_DIR, 'Avatar'), { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

// Convert Three.js Right-Handed coordinates -> Unity Left-Handed (matching glTFast X-axis inversion!)
function toUnityVec(v) {
  return {
    x: Number((-(v?.x ?? 0)).toFixed(3)),
    y: Number((v?.y ?? 0).toFixed(3)),
    z: Number((v?.z ?? 0).toFixed(3)),
  };
}
function toUnityYawDeg(threeYawRad = 0) {
  // Three.js forward = (-sin(yaw), 0, -cos(yaw)); after X-mirror -> (+sin(yaw), 0, -cos(yaw))
  // Unity forward for yawDeg = (sin(rad), 0, cos(rad)) => rad = pi - threeYawRad
  const deg = ((Math.PI - threeYawRad) * 180) / Math.PI;
  return Number((((deg % 360) + 360) % 360).toFixed(1));
}

function normalizeSingle(geom, preserveIndex = false) {
  const g = !preserveIndex && geom.index ? geom.toNonIndexed() : geom.clone();
  if (!g.getAttribute('position')) return null;
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const count = g.getAttribute('position').count;
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  const keep = new Set(['position', 'normal', 'uv', 'color']);
  for (const name of Object.keys(g.attributes)) {
    if (!keep.has(name)) g.deleteAttribute(name);
  }
  g.clearGroups();
  return g;
}

function materialSignature(mat) {
  const name = mat?.name || '';
  const color = mat?.color ? mat.color.getHexString() : 'cccccc';
  const emissive = mat?.emissive ? mat.emissive.getHexString() : '000000';
  const r = Number((mat?.roughness ?? 0.85).toFixed(2));
  const m = Number((mat?.metalness ?? 0.1).toFixed(2));
  const op = Number((mat?.opacity ?? 1).toFixed(2));
  const tr = mat?.transparent ? 1 : 0;
  const basic = mat?.isMeshBasicMaterial ? 1 : 0;
  const vc = mat?.vertexColors ? 1 : 0;
  return `${name}|${color}|${emissive}|${r}|${m}|${op}|${tr}|${basic}|${vc}`;
}

function cloneCleanMaterial(mat, semanticName) {
  const color = mat?.color ? mat.color.clone() : new THREE.Color('#cccccc');
  const isBasic = !!mat?.isMeshBasicMaterial;
  const out = new THREE.MeshStandardMaterial({
    name: semanticName || mat?.name || `Mat_${color.getHexString()}`,
    color,
    roughness: isBasic ? 0.5 : (mat?.roughness ?? 0.85),
    metalness: isBasic ? 0.0 : (mat?.metalness ?? 0.12),
    transparent: !!mat?.transparent,
    opacity: mat?.opacity ?? 1,
    side: mat?.side ?? THREE.FrontSide,
    vertexColors: !!mat?.vertexColors,
  });
  if (isBasic && !mat?.transparent) {
    out.emissive.copy(color).multiplyScalar(0.45);
  } else if (mat?.emissive) {
    out.emissive.copy(mat.emissive);
    out.emissiveIntensity = mat.emissiveIntensity ?? 1;
  }
  return out;
}

/**
 * Converts a Three.js scene (including InstancedMeshes and multi-material meshes) into a clean,
 * material-batched export scene with zero mock CanvasTextures so glTFast imports 100% cleanly in Unity 6.
 */
function buildCleanExportScene(sourceRoot, name = 'ExportRoot', classifyMaterial = null) {
  sourceRoot.updateMatrixWorld(true);
  const buckets = new Map();
  const instMatrix = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();

  const pushGeom = (geom, mat, matrix, hasVertexColors) => {
    const clean = normalizeSingle(geom, true);
    if (!clean) return;
    clean.applyMatrix4(matrix);
    if (hasVertexColors && !clean.getAttribute('color')) {
      const c = new Float32Array(clean.getAttribute('position').count * 3).fill(1);
      clean.setAttribute('color', new THREE.BufferAttribute(c, 3));
    } else if (!hasVertexColors && clean.getAttribute('color')) {
      clean.deleteAttribute('color');
    }
    const semName = classifyMaterial ? classifyMaterial(mat) : mat?.name || '';
    const sig = `${semName}::${materialSignature(mat)}::vc${hasVertexColors ? 1 : 0}`;
    let bucket = buckets.get(sig);
    if (!bucket) {
      bucket = {
        mat: cloneCleanMaterial(mat, semName || `Mat_${buckets.size}`),
        geoms: [],
      };
      buckets.set(sig, bucket);
    }
    bucket.geoms.push(clean);
  };

  sourceRoot.traverse((obj) => {
    if (!obj.visible) return;
    if (obj.isInstancedMesh && obj.geometry) {
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const hasInstColor = !!obj.instanceColor;
      const tmpColor = new THREE.Color();
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, instMatrix);
        worldMat.multiplyMatrices(obj.matrixWorld, instMatrix);
        const g = obj.geometry.clone();
        if (hasInstColor) {
          obj.getColorAt(i, tmpColor);
          const posCount = g.getAttribute('position').count;
          const colors = new Float32Array(posCount * 3);
          for (let k = 0; k < posCount; k++) {
            colors[k * 3] = tmpColor.r;
            colors[k * 3 + 1] = tmpColor.g;
            colors[k * 3 + 2] = tmpColor.b;
          }
          g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        }
        const mCopy = hasInstColor ? mat.clone() : mat;
        if (hasInstColor) mCopy.vertexColors = true;
        pushGeom(g, mCopy, worldMat, !!mCopy?.vertexColors);
      }
      return;
    }
    if (obj.isMesh && obj.geometry) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      if (mats.length === 1 || !obj.geometry.groups?.length) {
        const m = mats[0];
        pushGeom(obj.geometry, m, obj.matrixWorld, !!m?.vertexColors && !!obj.geometry.getAttribute('color'));
      } else {
        const src = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
        const posAttr = src.getAttribute('position');
        const normAttr = src.getAttribute('normal');
        const uvAttr = src.getAttribute('uv');
        for (const grp of obj.geometry.groups) {
          const m = mats[grp.materialIndex] ?? mats[0];
          const sub = new THREE.BufferGeometry();
          const start = grp.start;
          const count = grp.count;
          sub.setAttribute('position', new THREE.BufferAttribute(posAttr.array.slice(start * 3, (start + count) * 3), 3));
          if (normAttr) sub.setAttribute('normal', new THREE.BufferAttribute(normAttr.array.slice(start * 3, (start + count) * 3), 3));
          if (uvAttr) sub.setAttribute('uv', new THREE.BufferAttribute(uvAttr.array.slice(start * 2, (start + count) * 2), 2));
          pushGeom(sub, m, obj.matrixWorld, false);
        }
      }
    }
  });

  const exportScene = new THREE.Scene();
  exportScene.name = name;
  let idx = 0;
  for (const [, bucket] of buckets) {
    if (!bucket.geoms.length) continue;
    let merged;
    if (bucket.geoms.length === 1) {
      merged = bucket.geoms[0];
    } else {
      const allIndexed = bucket.geoms.every((g) => !!g.index);
      const anyIndexed = bucket.geoms.some((g) => !!g.index);
      const ready = allIndexed || !anyIndexed
        ? bucket.geoms
        : bucket.geoms.map((g) => (g.index ? g.toNonIndexed() : g));
      merged = mergeGeometries(ready, false);
    }
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, bucket.mat);
    mesh.name = `${bucket.mat.name || 'Part'}_${idx++}`;
    exportScene.add(mesh);
  }
  return exportScene;
}

async function writeGlb(scene, outPath) {
  const exporter = new GLTFExporter();
  const ab = await exporter.parseAsync(scene, { binary: true, onlyVisible: true });
  const buf = Buffer.from(ab);
  fs.writeFileSync(outPath, buf);
  const kb = (buf.length / 1024).toFixed(1);
  console.log(`  -> ${path.relative(REPO_ROOT, outPath)} (${kb} KB)`);
  return buf.length;
}

async function main() {
  installCanvasDocument();
  let totalBytes = 0;

  console.log('1) Copying character avatar model to unity/Assets/Models/Avatar/ ...');
  const avatarSrc = path.join(REPO_ROOT, 'public', 'models', 'avatar');
  for (const file of ['adult-explorer.glb', 'ATTRIBUTION.md', 'LICENSE.txt', 'SOURCE-METADATA.json']) {
    const srcFile = path.join(avatarSrc, file);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(MODELS_DIR, 'Avatar', file));
    }
  }

  console.log('2) Exporting Mikado City terrain, river, bridges & surrounding urban districts ...');
  {
    const cityScene = new THREE.Scene();
    createLandscape(cityScene);
    // Add compact, authentic Mikado City surrounding blocks (buildings + Forbidden Zone ring + bridges)
    const rand = seededRandom();
    const blockMat = new THREE.MeshStandardMaterial({ name: 'MAT_CITY_BUILDINGS', color: '#dde2e8', roughness: 0.9, vertexColors: true });
    const roofMat = new THREE.MeshStandardMaterial({ name: 'MAT_CITY_ROOFS', color: '#7a8a9d', roughness: 0.85, vertexColors: true });
    const bridgeMat = new THREE.MeshStandardMaterial({ name: 'MAT_CITY_BRIDGES', color: '#c8c8bc', roughness: 0.88 });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const buildings = [];
    const roofs = [];
    const palette = ['#e6e4dc', '#d8dde3', '#e2dcd0', '#cfd7df', '#ebe7dd'];
    const roofPalette = ['#5f6f80', '#7e6158', '#4f6478', '#68737d', '#86705c'];
    for (let x = -2200; x <= 2200; x += 68) {
      for (let z = -1900; z <= 2000; z += 68) {
        if (inCampus(x, z) || inRiver(x, z) || ringDistance(x, z) < 28) continue;
        if (Math.abs(x) < 700 && z > -640 && z < 340) continue; // Keep HQ campus & forecourt clear
        if (settlementDensity(x, z) < 0.16) continue;
        const jitterX = (rand() - 0.5) * 18;
        const jitterZ = (rand() - 0.5) * 18;
        const bx = x + jitterX;
        const bz = z + jitterZ;
        if (inRiver(bx, bz) || inCampus(bx, bz)) continue;
        const y = terrainHeight(bx, bz);
        const w = 14 + rand() * 20;
        const d = 14 + rand() * 20;
        const downtown = Math.hypot(bx, bz - 500) < 950;
        const h = downtown ? 12 + rand() * 34 : 7 + rand() * 14;
        buildings.push({ x: bx, y: y + h * 0.5, z: bz, w, h, d, color: palette[Math.floor(rand() * palette.length)] });
        roofs.push({ x: bx, y: y + h + 0.45, z: bz, w: w + 0.6, h: 0.9, d: d + 0.6, color: roofPalette[Math.floor(rand() * roofPalette.length)] });
      }
    }
    const buildInst = (list, mat) => {
      const im = new THREE.InstancedMesh(unitBox, mat, list.length);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      list.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        col.set(b.color);
        im.setColorAt(i, col);
      });
      im.instanceMatrix.needsUpdate = true;
      cityScene.add(im);
    };
    buildInst(buildings, blockMat);
    buildInst(roofs, roofMat);
    // Bridges across Mikado River
    for (const bx of CITY.bridges) {
      const m = new THREE.Mesh(unitBox, bridgeMat);
      m.position.set(bx, 3.2, riverZ(bx));
      m.scale.set(22, 1.4, CITY.riverWidth + 32);
      cityScene.add(m);
    }
    // Forbidden Zone plaza slab around BORDER HQ
    const plaza = new THREE.Mesh(
      unitBox,
      new THREE.MeshStandardMaterial({ name: 'MAT_FORBIDDEN_ZONE', color: '#c3b48b', roughness: 0.94 }),
    );
    plaza.position.set(0, -0.05, -150);
    plaza.scale.set(CITY.campus.maxX - CITY.campus.minX, 0.1, CITY.campus.maxZ - CITY.campus.minZ);
    cityScene.add(plaza);

    const cleanCity = buildCleanExportScene(cityScene, 'MikadoCityTerrain');
    totalBytes += await writeGlb(cleanCity, path.join(MODELS_DIR, 'City', 'MikadoTerrain.glb'));
  }

  console.log('3) Exporting V1.0.9 Anime-Polished BORDER HQ Exterior + Real 350m Rooftop + Portals ...');
  {
    const hqExtScene = new THREE.Scene();
    const baseGroup = new THREE.Group();
    const baseScale = BASE.scale;
    baseGroup.scale.setScalar(baseScale);
    baseGroup.position.set(-23 * baseScale, 0, -150 + 117 * baseScale);
    hqExtScene.add(baseGroup);

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const matCache = new Map();
    const getMat = (color) => {
      if (!matCache.has(color)) matCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
      return matCache.get(color);
    };
    createHeadquarters({
      scene: baseGroup,
      landmarkOnly: true,
      solid() {},
      box(x, y, z, w, h, d, color) {
        const mesh = new THREE.Mesh(unitBox, getMat(color));
        mesh.position.set(x, y + h / 2, z);
        mesh.scale.set(w, h, d);
        baseGroup.add(mesh);
        return mesh;
      },
      cylinder(x, y, z, r, h, color, segments = 8) {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), getMat(color));
        mesh.position.set(x, y + h / 2, z);
        baseGroup.add(mesh);
        return mesh;
      },
    });
    buildExteriorRooftopDetails({ scene: hqExtScene, collision: createCollisionIndex() });
    createHQPortals({ cityScene: hqExtScene });

    // Tag key textured materials semantically so Unity automatically binds exported high-res PNG textures!
    hqExtScene.traverse((obj) => {
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.transparent && m.polygonOffset && m.map) {
          m.name = m.isMeshBasicMaterial ? 'MAT_BORDER_HELIPAD' : 'MAT_BORDER_EMBLEM';
        } else if (m.map && m.roughness === 0.88 && !m.polygonOffset) {
          m.name = 'MAT_BORDER_CONCRETE';
        } else if (m.map && m.roughness === 0.9) {
          m.name = 'MAT_BORDER_COURTYARD';
        } else if (m.map && m.polygonOffset && m.roughness === 0.88) {
          m.name = 'MAT_BORDER_ROOFDECK';
        } else if (m.map && m.polygonOffset && m.roughness === 0.95) {
          m.name = 'MAT_BORDER_COURTGROUND';
        } else if (m.color && m.color.getHexString() === '38e8c6') {
          m.name = 'MAT_TRION_CYAN';
        }
      }
    });

    const cleanExt = buildCleanExportScene(hqExtScene, 'BorderHQ_Exterior');
    totalBytes += await writeGlb(cleanExt, path.join(MODELS_DIR, 'City', 'BorderHQ_Exterior.glb'));
  }

  console.log('4) Exporting ALL 14 isolated BORDER HQ Floors + hq_manifest.json ...');
  const hqWorld = createHQWorld();
  createHQPortals({ interiorScene: hqWorld.lobbyScene, roofScene: hqWorld.roofScene });

  const floorsManifest = [];
  for (const floor of hqWorld.floorList) {
    const cleanFloor = buildCleanExportScene(floor.root, `HQ_Floor_${floor.id}`);
    // Also include portal visuals added directly onto 1F lobbyScene / RF roofScene
    for (const child of floor.scene.children) {
      if (child !== floor.root && !child.isLight) {
        const extra = buildCleanExportScene(child, child.name || 'Extra');
        for (const m of [...extra.children]) cleanFloor.add(m);
      }
    }
    const glbFile = `Floor_${floor.id}.glb`;
    totalBytes += await writeGlb(cleanFloor, path.join(MODELS_DIR, 'HQ', glbFile));

    const mapB = floor.mapBounds ?? { xMin: -40, xMax: 40, zMin: -40, zMax: 40 };
    floorsManifest.push({
      id: floor.id,
      name: floor.meta.name,
      subtitle: floor.meta.subtitle,
      glbResourcePath: `Assets/Models/HQ/${glbFile}`,
      sceneName: `HQ_${floor.id}`,
      spawn: toUnityVec(floor.spawn),
      elevatorSpawn: toUnityVec(floor.elevatorSpawn ?? floor.spawn),
      elevatorOutside: toUnityVec(floor.elevatorOutside ?? floor.spawn),
      spawnYawDeg: toUnityYawDeg(floor.spawn?.yaw ?? 0),
      mapXMin: -mapB.xMax,
      mapXMax: -mapB.xMin,
      mapZMin: mapB.zMin,
      mapZMax: mapB.zMax,
      mapZones: (floor.mapZones ?? []).map((z) => ({
        xMin: Number((-z.xMax).toFixed(2)),
        xMax: Number((-z.xMin).toFixed(2)),
        zMin: Number(z.zMin.toFixed(2)),
        zMax: Number(z.zMax.toFixed(2)),
        label: z.label ?? z.name ?? '',
        color: z.color ?? '#4f8db5',
      })),
      interactables: (floor.objects ?? []).map((o, idx) => ({
        id: o.id ?? `${floor.id}_obj_${idx}`,
        name: o.name ?? '互動設備',
        type: o.type ?? 'console',
        kind: o.kind ?? 'console',
        text: o.text ?? '',
        position: toUnityVec(o.seat ?? o.position ?? o),
        yawDeg: toUnityYawDeg(o.yaw ?? 0),
        exitPosition: toUnityVec(o.exits?.[0] ?? o.position ?? o),
      })),
      doors: (floor.doors ?? []).map((d) => ({
        name: d.name ?? '滑門',
        position: toUnityVec({ x: d.x ?? 0, y: d.y ?? 0, z: d.z ?? 0 }),
        width: Number((d.width ?? 2.6).toFixed(2)),
        height: Number((d.height ?? 3.2).toFixed(2)),
        alongX: d.axis === 'x' || !d.axis,
      })),
    });
  }

  const residentialZ = Math.round((riverZ(-1008) + 200 - 72) / 144) * 144 + 72;
  const manifest = {
    version: '1.0.9',
    coordinateSystem: 'unity-left-handed',
    cityGroundReturn: toUnityVec(HQ_CITY_RETURN),
    cityRoofReturn: toUnityVec(HQ_ROOF_RETURN),
    hq1FEntry: toUnityVec(HQ_WORLD_ENTRY),
    cityMainGatePortal: toUnityVec(HQ_PORTALS.city),
    cityRoofPortal: toUnityVec(HQ_PORTALS.cityRoof),
    hq1FExitPortal: toUnityVec(HQ_PORTALS.hq),
    hqRFRoofPortal: toUnityVec(HQ_PORTALS.hqRoof),
    battleSpawn: toUnityVec({ x: BATTLE_SPAWN.x, y: groundHeight(BATTLE_SPAWN.x, BATTLE_SPAWN.z), z: BATTLE_SPAWN.z }),
    rangeSpawn: toUnityVec({ x: RANGE_SPAWN.x, y: groundHeight(RANGE_SPAWN.x, RANGE_SPAWN.z), z: RANGE_SPAWN.z }),
    battleArenaCenter: toUnityVec({ x: ARENA.x, y: 0, z: ARENA.z }),
    battleArenaRadius: ARENA.radius,
    destinations: [
      {
        name: '住宅街',
        subtitle: '街道與屋頂機動',
        spawn: toUnityVec({ x: -1070, y: groundHeight(-1070, residentialZ), z: residentialZ }),
        yawDeg: toUnityYawDeg(Math.PI / 2),
        previewPosition: toUnityVec({ x: -950, y: 42, z: riverZ(-1008) + 280 }),
        previewLook: toUnityVec({ x: -1070, y: 7, z: riverZ(-1008) + 170 }),
      },
      {
        name: 'BORDER 本部',
        subtitle: '可進入基地・全 14 層與 350m 頂樓',
        spawn: toUnityVec({ x: 0, y: groundHeight(0, 282), z: 282 }),
        yawDeg: toUnityYawDeg(0),
        previewPosition: toUnityVec({ x: 1180, y: 560, z: 880 }),
        previewLook: toUnityVec({ x: 0, y: 175, z: -150 }),
      },
      {
        name: '河川敷',
        subtitle: '開闊地帶練習',
        spawn: toUnityVec({ x: 0, y: groundHeight(0, riverZ(0) - 105), z: riverZ(0) - 105 }),
        yawDeg: toUnityYawDeg(Math.PI),
        previewPosition: toUnityVec({ x: 320, y: 230, z: riverZ(0) + 430 }),
        previewLook: toUnityVec({ x: 0, y: 0, z: riverZ(0) }),
      },
      {
        name: '山丘公園',
        subtitle: '高低差與視野',
        spawn: toUnityVec({ x: CITY.lookout.x, y: groundHeight(CITY.lookout.x, CITY.lookout.z), z: CITY.lookout.z }),
        yawDeg: toUnityYawDeg(-1.88),
        previewPosition: toUnityVec({ x: -2520, y: 380, z: 650 }),
        previewLook: toUnityVec({ x: -2000, y: 30, z: 120 }),
      },
    ],
    floors: floorsManifest,
  };

  const manifestPath = path.join(DATA_DIR, 'hq_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`  -> ${path.relative(REPO_ROOT, manifestPath)} (${floorsManifest.length} floors)`);
  console.log(`TOTAL EXPORTED GLB SIZE: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
