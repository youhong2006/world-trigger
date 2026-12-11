import * as THREE from 'three';

// Bidirectional entrances connecting Mikado City (ground main gate + 350 m real rooftop penthouse)
// and the independent multi-floor BORDER Headquarters (1F lobby + RF rooftop platform).
export const HQ_PORTALS = Object.freeze({
  city: Object.freeze({
    world: 'city',
    x: 0,
    y: 0,
    z: 258,
    halfWidth: 8,
    height: 14,
    approach: 1,
    action: 'enter',
    name: '進入 BORDER 基地',
  }),
  cityRoof: Object.freeze({
    world: 'city',
    x: 0,
    y: 350,
    z: 138,
    halfWidth: 5.5,
    height: 6.5,
    approach: 1,
    action: 'enterRoof',
    name: '進入 BORDER 基地內部電梯（RF）',
  }),
  hq: Object.freeze({
    world: 'hq',
    x: 0,
    y: 0,
    z: 10,
    halfWidth: 6,
    height: 6.5,
    approach: -1,
    action: 'exit',
    name: '返回三門市',
  }),
  hqRoof: Object.freeze({
    world: 'hqRoof',
    x: 13.5,
    y: 0,
    z: 22.5,
    halfWidth: 3.4,
    height: 4.8,
    approach: -1,
    action: 'exitRoof',
    name: '前往外部基地真實頂樓（三門市 350 m）',
  }),
});
export const HQ_PORTAL_COOLDOWN = 1.2;

function portalKeysForWorld(world) {
  if (world === 'city') return ['city', 'cityRoof'];
  if (world === 'hq') return ['hq'];
  if (world === 'hqRoof') return ['hqRoof'];
  if (HQ_PORTALS[world]) return [world];
  return [];
}

function isNearSpec(position, portal, radius = 2.8) {
  if (!portal || !position || ![position.x, position.y, position.z].every(Number.isFinite)) return false;
  return (
    Math.abs(position.x - portal.x) <= portal.halfWidth &&
    Math.abs(position.z - portal.z) <= radius &&
    position.y >= portal.y - 0.35 &&
    position.y < portal.y + 3.0
  );
}

export function portalNear(position, world, radius = 2.8) {
  return portalKeysForWorld(world).some((key) => isNearSpec(position, HQ_PORTALS[key], radius));
}

function matchingPortalKey(position, world, radius = 2.8) {
  for (const key of portalKeysForWorld(world)) {
    if (isNearSpec(position, HQ_PORTALS[key], radius)) return key;
  }
  return null;
}

function makePortalBanner(text, subtitle = '') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#101b29';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = '#6b8ba4';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 1016, 184);
  ctx.fillStyle = '#38e8c6';
  ctx.fillRect(4, 4, 1016, 10);
  ctx.fillRect(4, 178, 1016, 10);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, subtitle ? 76 : 96, 970);
  if (subtitle) {
    ctx.fillStyle = '#38e8c6';
    ctx.font = '600 30px sans-serif';
    ctx.fillText(subtitle, 512, 140, 960);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addVisual(scene, key, collision = null) {
  if (!scene) return null;
  const spec = HQ_PORTALS[key];
  const root = new THREE.Group();
  root.name =
    key === 'city'
      ? 'BORDER city main gate portal'
      : key === 'cityRoof'
        ? 'BORDER exterior rooftop elevator portal'
        : key === 'hqRoof'
          ? 'BORDER RF exterior rooftop transit portal'
          : 'BORDER hub return portal';
  scene.add(root);

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const concrete = new THREE.MeshStandardMaterial({ color: '#c4cedb', roughness: 0.82, metalness: 0.14 });
  const armor = new THREE.MeshStandardMaterial({ color: '#8f9eb3', roughness: 0.78, metalness: 0.2 });
  const trim = new THREE.MeshStandardMaterial({ color: '#26374a', roughness: 0.6, metalness: 0.36 });
  const darkFrame = new THREE.MeshStandardMaterial({ color: '#101b29', roughness: 0.52, metalness: 0.42 });
  const steel = new THREE.MeshStandardMaterial({ color: '#6b8ba4', roughness: 0.55, metalness: 0.4 });
  const plaza = new THREE.MeshStandardMaterial({ color: '#394756', roughness: 0.9 });
  const walkway = new THREE.MeshStandardMaterial({ color: '#536476', roughness: 0.86 });
  const glow = new THREE.MeshBasicMaterial({ color: '#38e8c6', toneMapped: false });
  const beaconRed = new THREE.MeshBasicMaterial({ color: '#e84a4a', toneMapped: false });
  const pane = new THREE.MeshBasicMaterial({
    color: '#1b6d72',
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const box = (x, y, z, w, h, d, material, solid = false) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(w, h, d);
    root.add(mesh);
    if (solid && collision) collision.add({ x, y, z, w, h, d });
    return mesh;
  };

  if (key === 'city') {
    // Wide paved entry forecourt plaza with expansion seams & tactical approach lanes
    box(0, 0.02, 269, 86, 0.04, 38, plaza);
    box(0, 0.045, 269, 22, 0.03, 36, walkway);
    for (const side of [-1, 1]) {
      box(side * 9.4, 0.065, 269, 0.24, 0.03, 32, glow);
      // Flanking armored security checkpoint pavilions well outside the 16 m walk-through path
      box(side * 27.5, 0, 272.5, 11.5, 5.2, 6.2, concrete, true);
      box(side * 27.5, 5.2, 272.5, 12.2, 0.45, 6.8, trim, true);
      box(side * 27.5, 2.2, 275.65, 8.6, 1.8, 0.14, darkFrame);
      box(side * 27.5, 4.3, 275.68, 9.2, 0.12, 0.12, glow);
      // Low architectural blast barriers flanking forecourt edges
      for (const bz of [264, 278, 284]) {
        box(side * 16.5, 0, bz, 2.4, 0.95, 0.75, trim, true);
        box(side * 16.5, 0.95, bz, 2.5, 0.1, 0.8, steel);
      }
      // Tall security floodlight pylons
      box(side * 20.5, 0, 282, 0.55, 11.5, 0.55, trim);
      box(side * 19.6, 11.3, 282, 2.4, 0.4, 0.7, steel);
      box(side * 19.0, 11.15, 282, 1.4, 0.12, 0.45, glow);
    }
    // Threshold trigger strip on the plaza floor
    box(0, 0.075, spec.z, 16.4, 0.03, 0.25, glow);

    // Monumental armored fortress gatehouse anchored cleanly into the sloped BORDER facade (z = 247.5..261)
    for (const side of [-1, 1]) {
      box(side * 14.8, 0, 253.2, 9.8, 25.5, 11.8, concrete);
      box(side * 9.1, 0, 254.2, 1.8, 15.2, 9.4, darkFrame);
      box(side * 21.4, 0, 252.0, 4.2, 18.0, 9.6, armor);
      box(side * 21.4, 18.0, 251.2, 3.6, 4.4, 8.0, concrete);
      box(side * 21.4, 22.4, 251.2, 3.8, 0.5, 8.2, trim);
      // Recessed vertical armor accent strips
      box(side * 8.15, 0.4, 258.5, 0.2, 13.8, 0.2, glow);
      box(side * 14.8, 2.4, 259.15, 0.36, 20.0, 0.14, steel);
      box(side * 14.8, 2.4, 259.22, 0.12, 19.2, 0.1, glow);
    }
    // Massive overhanging armored header & cantilevered visor canopy
    box(0, 14.4, 254.0, 39.6, 8.8, 13.0, concrete);
    box(0, 14.28, 254.0, 39.8, 0.24, 13.1, trim);
    box(0, 14.0, 255.2, 20.0, 0.9, 10.8, darkFrame);
    box(0, 23.2, 253.6, 41.6, 1.8, 13.8, trim);
    box(0, 25.0, 253.6, 36.0, 0.9, 11.6, armor);
    // Projecting front canopy lip & crisp tactical cyan accent bar
    box(0, 14.3, 259.8, 19.6, 0.22, 0.28, glow);
    box(0, 15.2, 260.6, 26.4, 4.5, 0.55, darkFrame);

    // Translucent tactical teal energy curtain inside the 16 m x 14 m opening
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 14.0), pane);
    curtain.position.set(0, 7.0, 255.2);
    root.add(curtain);
    for (const x of [-5.2, 0, 5.2]) box(x, 0.4, 255.3, 0.08, 13.4, 0.05, glow);

    const tex = makePortalBanner('BORDER 本部  /  正面大門入口', '走入光幕或按 F 進入基地 1F 大廳');
    if (tex) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(24.8, 3.8), new THREE.MeshBasicMaterial({ map: tex }));
      label.position.set(0, 17.45, 260.95);
      root.add(label);
    }
    return root;
  }

  if (key === 'cityRoof') {
    // Monumental Exterior Rooftop Main Elevator Penthouse at (x = 0, y = 350, z = 131), doorway facing South (+Z) at z = 138
    const Y = spec.y;
    const pz = spec.z - 7.0; // center of penthouse body at z = 131 (z = 124..138)
    // Solid armored side machinery wings & rear enclosure (doorway x in [-5.5, 5.5] at z = 138 stays open!)
    for (const side of [-1, 1]) {
      box(side * 9.2, Y, pz, 7.4, 10.4, 13.6, concrete, true);
      box(side * 9.2, Y + 7.2, pz, 7.6, 0.9, 13.8, trim);
      // Recessed side ventilation louvers
      box(side * 12.95, Y + 2.4, pz, 0.2, 4.2, 8.6, darkFrame);
      // Inner armored doorway jamb
      box(side * 5.7, Y, spec.z - 0.6, 0.8, 6.8, 1.4, darkFrame, true);
      box(side * 5.25, Y + 0.3, spec.z + 0.08, 0.16, 6.2, 0.12, glow);
    }
    // Rear solid shaft enclosure behind portal (z = 124.2..135.2, well behind portal z = 138)
    box(0, Y, pz - 1.4, 11.4, 10.4, 10.8, concrete, true);
    // Upper penthouse roof block & heavy overhanging parapet
    box(0, Y + 6.6, pz, 26.2, 3.8, 14.0, concrete, true);
    box(0, Y + 10.4, pz, 27.0, 0.65, 14.8, trim, true);
    // Cantilevered weather canopy shading the South rooftop elevator entrance
    box(0, Y + 6.6, spec.z + 2.2, 13.8, 0.6, 4.6, trim);
    box(0, Y + 6.52, spec.z + 4.45, 13.4, 0.14, 0.16, glow);
    // Threshold floor trigger strip & approach deck trim
    box(0, Y + 0.06, spec.z, 11.0, 0.04, 0.28, glow);
    // Penthouse rooftop telemetry mast & red aviation beacon
    box(0, Y + 11.05, pz, 5.2, 1.4, 4.4, armor);
    box(0, Y + 12.45, pz, 0.4, 8.5, 0.4, steel);
    box(0, Y + 17.5, pz, 3.2, 0.2, 0.25, steel);
    box(0, Y + 21.1, pz, 0.55, 0.55, 0.55, beaconRed);

    // Translucent tactical teal energy curtain inside the rooftop elevator doorway
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 6.4), pane);
    curtain.position.set(0, Y + 3.2, spec.z - 0.5);
    root.add(curtain);
    for (const x of [-3.2, 0, 3.2]) box(x, Y + 0.2, spec.z - 0.45, 0.08, 6.0, 0.06, glow);

    const tex = makePortalBanner('BORDER 本部  /  頂樓主電梯入口（RF）', '走入光幕或按 F 進入基地內部 14 層電梯');
    if (tex) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 2.35), new THREE.MeshBasicMaterial({ map: tex }));
      label.position.set(0, Y + 8.55, spec.z + 0.18);
      root.add(label);
    }
    return root;
  }

  if (key === 'hqRoof') {
    // Interior RF Exterior Rooftop Transit Airlock at (x = 13.5, y = 0, z = 22.5), facing North (-Z)
    const px = spec.x;
    const doorZ = spec.z + 1.0; // frame at z = 23.5, portal trigger plane at z = 22.5
    for (const side of [-1, 1]) {
      box(px + side * 3.5, 0, doorZ, 0.72, 4.8, 2.4, concrete, true);
      box(px + side * 3.1, 0.2, doorZ - 1.18, 0.14, 4.3, 0.1, glow);
    }
    box(px, 4.4, doorZ, 7.8, 0.72, 2.6, trim, true);
    box(px, 4.25, doorZ - 1.32, 6.8, 0.14, 0.14, glow);
    // Solid armored back enclosure behind airlock curtain (z = 24.8, solid so camera pulls in cleanly!)
    box(px, 0, doorZ + 1.25, 7.8, 5.1, 0.45, darkFrame, true);
    // Threshold floor light bar at z = 22.5
    box(px, 0.04, spec.z, 6.4, 0.03, 0.22, glow);

    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 4.3), pane);
    curtain.position.set(px, 2.15, doorZ - 0.6);
    root.add(curtain);
    for (const ox of [-2.0, 0, 2.0]) box(px + ox, 0.2, doorZ - 0.62, 0.06, 4.0, 0.05, glow);

    const tex = makePortalBanner('外部基地真實頂樓通道  ·  350 m', '走入光幕或按 F 前往三門市真實屋頂');
    if (tex) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.25), new THREE.MeshBasicMaterial({ map: tex }));
      label.position.set(px, 5.75, doorZ - 1.25);
      label.rotation.y = Math.PI;
      root.add(label);
    }
    return root;
  }

  // Interior 1F Lobby South Return Portal (embedded at z = 11.75 inside Entry Lobby)
  const doorZ = 11.75;
  for (const side of [-1, 1]) {
    box(side * 6.3, 0, doorZ, 0.75, 6.4, 0.65, darkFrame);
    box(side * 5.85, 0.2, doorZ - 0.36, 0.14, 6.0, 0.1, glow);
  }
  box(0, 6.1, doorZ, 13.4, 0.55, 0.7, darkFrame);
  box(0, 5.95, doorZ - 0.36, 11.8, 0.14, 0.1, glow);
  box(0, 0.04, spec.z, 11.4, 0.03, 0.18, glow);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 6.0), pane);
  curtain.position.set(0, 3.0, doorZ - 0.35);
  root.add(curtain);
  const tex = makePortalBanner('三門市  /  返回出口', '走入光帶或按 F 返回城市');
  if (tex) {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.55), new THREE.MeshBasicMaterial({ map: tex }));
    label.position.set(0, 7.05, doorZ - 0.38);
    label.rotation.y = Math.PI;
    root.add(label);
  }
  return root;
}

export function createHQPortals({
  cityScene,
  interiorScene,
  roofScene,
  cityCollision = null,
  roofCollision = null,
  onEnter = () => {},
  onExit = () => {},
  onEnterRoof = () => {},
  onExitRoof = () => {},
} = {}) {
  const roots = {
    city: addVisual(cityScene, 'city', cityCollision),
    cityRoof: addVisual(cityScene, 'cityRoof', cityCollision),
    hq: addVisual(interiorScene, 'hq'),
    hqRoof: addVisual(roofScene, 'hqRoof', roofCollision),
  };
  let cooldown = HQ_PORTAL_COOLDOWN,
    previous = null,
    available = null,
    transfers = 0,
    pendingCross = null,
    enabledActive = false;

  function transfer(key) {
    if (cooldown > 0 || !HQ_PORTALS[key]) return false;
    cooldown = HQ_PORTAL_COOLDOWN;
    previous = null;
    available = null;
    pendingCross = null;
    transfers++;
    if (key === 'city') onEnter();
    else if (key === 'cityRoof') onEnterRoof();
    else if (key === 'hqRoof') onExitRoof();
    else onExit();
    return true;
  }

  return {
    roots,
    update(dt, position, world = 'city', enabled = true) {
      cooldown = Math.max(0, cooldown - Math.max(0, Number.isFinite(dt) ? dt : 0));
      const keys = portalKeysForWorld(world);
      available = null;
      enabledActive = enabled;
      if (!enabled || !keys.length || !position || ![position.x, position.y, position.z].every(Number.isFinite)) {
        previous = null;
        pendingCross = null;
        return null;
      }

      if (cooldown === 0) {
        const nearKey = matchingPortalKey(position, world);
        if (nearKey) {
          const portal = HQ_PORTALS[nearKey];
          available = { ...portal, portalKey: nearKey };
        }
      }

      if (pendingCross) {
        const pSpec = HQ_PORTALS[pendingCross.key];
        if (
          pendingCross.world !== world ||
          !pSpec ||
          (position.z - pSpec.z) * pSpec.approach > 0 ||
          Math.abs(position.x - pSpec.x) >= pSpec.halfWidth ||
          Math.abs(position.z - pSpec.z) > 12
        ) {
          pendingCross = null;
        } else if (
          cooldown === 0 &&
          position.y >= pSpec.y - 0.35 &&
          position.y < pSpec.y + pSpec.height - 0.25
        ) {
          transfer(pendingCross.key);
          return null;
        }
      }

      if (previous?.world === world) {
        for (const key of keys) {
          const portal = HQ_PORTALS[key];
          const a = (previous.position.z - portal.z) * portal.approach,
            b = (position.z - portal.z) * portal.approach;
          if (a > 0 && b <= 0) {
            const t = a / (a - b),
              x = previous.position.x + (position.x - previous.position.x) * t,
              y = previous.position.y + (position.y - previous.position.y) * t;
            if (
              Math.abs(x - portal.x) < portal.halfWidth - 0.25 &&
              y >= portal.y - 0.35 &&
              y < portal.y + portal.height - 0.25
            ) {
              if (cooldown === 0) {
                transfer(key);
                return null;
              }
              pendingCross = { world, key };
              break;
            }
          }
        }
      }

      previous = { world, position: { ...position } };
      return available;
    },
    interact(position, world = 'city') {
      if (!enabledActive) return false;
      const key = matchingPortalKey(position, world);
      return !!key && transfer(key);
    },
    reset() {
      cooldown = HQ_PORTAL_COOLDOWN;
      previous = null;
      available = null;
      pendingCross = null;
      enabledActive = false;
    },
    get snapshot() {
      return { cooldown, nearby: available ? { ...available } : null, transfers };
    },
  };
}
