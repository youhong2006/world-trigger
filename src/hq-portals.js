import * as THREE from 'three';

// These entrances connect the city exterior and the seamless interior hub.
export const HQ_PORTALS = Object.freeze({
  city: Object.freeze({
    world: 'city',
    x: 0,
    y: 0,
    z: 258,
    halfWidth: 8,
    height: 14,
    approach: 1,
    name: '進入 BORDER 基地',
  }),
  hq: Object.freeze({
    world: 'hq',
    x: 0,
    y: 0,
    z: 10,
    halfWidth: 6,
    height: 6.5,
    approach: -1,
    name: '返回三門市',
  }),
});
export const HQ_PORTAL_COOLDOWN = 1.2;

export function portalNear(position, world, radius = 2.8) {
  const portal = HQ_PORTALS[world];
  if (!portal || !position || ![position.x, position.y, position.z].every(Number.isFinite)) return false;
  return (
    Math.abs(position.x - portal.x) <= portal.halfWidth &&
    Math.abs(position.z - portal.z) <= radius &&
    position.y >= portal.y - 0.25 &&
    position.y < portal.y + 2.8
  );
}

function makePortalBanner(text, subtitle = '') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c2234';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#55e9ed';
  ctx.fillRect(0, 0, 1024, 10);
  ctx.fillRect(0, 182, 1024, 10);
  ctx.fillStyle = '#dcfbff';
  ctx.font = '700 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, subtitle ? 76 : 96, 980);
  if (subtitle) {
    ctx.fillStyle = '#6feef2';
    ctx.font = '600 32px sans-serif';
    ctx.fillText(subtitle, 512, 140, 960);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addVisual(scene, world) {
  if (!scene) return null;
  const spec = HQ_PORTALS[world];
  const root = new THREE.Group();
  root.name = world === 'city' ? 'BORDER city main gate portal' : 'BORDER hub return portal';
  scene.add(root);

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const armor = new THREE.MeshStandardMaterial({ color: '#8f9db3', roughness: 0.8, metalness: 0.18 });
  const trim = new THREE.MeshStandardMaterial({ color: '#26374a', roughness: 0.62, metalness: 0.35 });
  const darkFrame = new THREE.MeshStandardMaterial({ color: '#142636', roughness: 0.55, metalness: 0.4 });
  const plaza = new THREE.MeshStandardMaterial({ color: '#2f3d4b', roughness: 0.9 });
  const walkway = new THREE.MeshStandardMaterial({ color: '#465768', roughness: 0.86 });
  const glow = new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
  const pane = new THREE.MeshBasicMaterial({
    color: '#0d5670',
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const box = (x, y, z, w, h, d, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(w, h, d);
    root.add(mesh);
    return mesh;
  };

  if (world === 'city') {
    // Wide paved entry forecourt plaza replacing bare grass in front of the fortress wall.
    box(0, 0.02, 268, 76, 0.04, 36, plaza);
    box(0, 0.045, 268, 22, 0.03, 34, walkway);
    for (const side of [-1, 1]) {
      box(side * 9.2, 0.065, 268, 0.28, 0.03, 30, glow);
      // Flanking low architectural plaza plinths well outside the 16 m walk-through path
      box(side * 27, 0.05, 272, 16, 0.35, 1.4, trim);
      box(side * 27, 0.42, 272, 14, 0.08, 0.2, glow);
    }
    // Threshold trigger strip on the plaza floor
    box(0, 0.075, spec.z, 16.4, 0.03, 0.25, glow);

    // Monumental fortress gatehouse anchored cleanly into the sloped BORDER facade (z = 247.5..260).
    for (const side of [-1, 1]) {
      // Main armored gate pylons
      box(side * 14.5, 0, 253.2, 9.2, 24, 11.4, armor);
      // Inner recessed dark steel cheek walls
      box(side * 9.1, 0, 254.2, 1.8, 15, 9.2, darkFrame);
      // Outer angled-look stepped buttresses
      box(side * 20.8, 0, 252.2, 3.6, 17, 9.2, trim);
      box(side * 20.8, 17, 251.4, 3.2, 4, 7.6, armor);
      // Vertical cyan energy strips on inner jambs & outer pylon faces
      box(side * 8.15, 0.4, 258.5, 0.22, 13.8, 0.22, glow);
      box(side * 14.5, 2.0, 258.95, 0.45, 19.5, 0.14, glow);
    }
    // Massive overhanging armored header & projecting visor canopy
    box(0, 14.4, 254.0, 38.4, 8.2, 12.6, armor);
    box(0, 14.0, 255.2, 20.0, 0.9, 10.6, darkFrame);
    box(0, 22.6, 253.6, 40.4, 1.6, 13.4, trim);
    // Projecting front canopy lip & underside cyan accent bar
    box(0, 14.3, 259.6, 19.2, 0.26, 0.3, glow);
    box(0, 15.2, 260.4, 26.0, 4.4, 0.5, darkFrame);

    // Translucent cyan energy curtain inside the 16 m × 14 m opening
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 14.0), pane);
    curtain.position.set(0, 7.0, 255.2);
    root.add(curtain);
    for (const x of [-5.2, 0, 5.2]) box(x, 0.4, 255.3, 0.08, 13.4, 0.05, glow);

    const tex = makePortalBanner('BORDER 本部  /  正面大門入口', '走入光幕或按 F 進入基地設施中樞');
    if (tex) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 3.8), new THREE.MeshBasicMaterial({ map: tex }));
      label.position.set(0, 17.4, 260.75);
      root.add(label);
    }
    return root;
  }

  // Interior Hub South Return Portal (embedded at z = 11.75 inside Entry Lobby)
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

export function createHQPortals({ cityScene, interiorScene, onEnter = () => {}, onExit = () => {} } = {}) {
  const roots = { city: addVisual(cityScene, 'city'), hq: addVisual(interiorScene, 'hq') };
  let cooldown = HQ_PORTAL_COOLDOWN,
    previous = null,
    available = null,
    transfers = 0,
    pendingCross = null,
    enabledActive = false;
  function transfer(world) {
    if (cooldown > 0 || !HQ_PORTALS[world]) return false;
    cooldown = HQ_PORTAL_COOLDOWN;
    previous = null;
    available = null;
    pendingCross = null;
    transfers++;
    (world === 'city' ? onEnter : onExit)();
    return true;
  }
  return {
    roots,
    update(dt, position, world = 'city', enabled = true) {
      cooldown = Math.max(0, cooldown - Math.max(0, Number.isFinite(dt) ? dt : 0));
      const portal = HQ_PORTALS[world];
      available = null;
      enabledActive = enabled;
      if (!enabled || !portal || !position || ![position.x, position.y, position.z].every(Number.isFinite)) {
        previous = null;
        pendingCross = null;
        return null;
      }
      if (cooldown === 0 && portalNear(position, world))
        available = { ...portal, action: world === 'city' ? 'enter' : 'exit' };
      if (
        pendingCross?.world !== world ||
        (position.z - portal.z) * portal.approach > 0 ||
        Math.abs(position.x - portal.x) >= portal.halfWidth ||
        Math.abs(position.z - portal.z) > 12
      )
        pendingCross = null;
      if (
        cooldown === 0 &&
        pendingCross?.world === world &&
        position.y >= portal.y - 0.25 &&
        position.y < portal.y + portal.height - 0.25
      ) {
        transfer(world);
        return null;
      }
      if (previous?.world === world) {
        const a = (previous.position.z - portal.z) * portal.approach,
          b = (position.z - portal.z) * portal.approach;
        if (a > 0 && b <= 0) {
          const t = a / (a - b),
            x = previous.position.x + (position.x - previous.position.x) * t,
            y = previous.position.y + (position.y - previous.position.y) * t;
          if (
            Math.abs(x - portal.x) < portal.halfWidth - 0.25 &&
            y >= portal.y - 0.25 &&
            y < portal.y + portal.height - 0.25
          ) {
            if (cooldown === 0) {
              transfer(world);
              return null;
            }
            pendingCross = { world };
          }
        }
      }
      previous = { world, position: { ...position } };
      return available;
    },
    interact(position, world = 'city') {
      return enabledActive && portalNear(position, world) && transfer(world);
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
