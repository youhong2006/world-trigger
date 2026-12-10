import * as THREE from 'three';
import { createFloorContext, makeCanvasTexture, makePanelTexture } from './hq-floor-kit.js';

// ============================================================================
// Procedural Shared CanvasTextures (created once per floor build, <= 16 total)
// ============================================================================

function makeTiledFloorTexture({
  base = '#98a7ad',
  alt = '#8fa0a6',
  seam = '#63737a',
  repeatX = 6,
  repeatY = 8,
} = {}) {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 4;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          g.fillStyle = (r + c) % 2 === 0 ? base : alt;
          g.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        }
      }
      g.strokeStyle = seam;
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
      // Subtle technical alignment crosses at tile intersections
      g.fillStyle = 'rgba(255,255,255,0.16)';
      for (let i = 1; i < cols; i++) {
        for (let j = 1; j < rows; j++) {
          g.fillRect(i * cw - 5, j * ch - 1, 10, 2);
          g.fillRect(i * cw - 1, j * ch - 5, 2, 10);
        }
      }
    },
    { repeatX, repeatY },
  );
}

// Smooth pale mint-ice / cyan-white (#d8ecea) R&D lower wainscoting with recessed gray
// power outlets and dark technical cable runs (S1E64 reference).
function makeWainscotOutletTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#d8ecea';
      g.fillRect(0, 0, w, h);

      // Subtle vertical lab wall panel joints
      g.strokeStyle = '#b4ccca';
      g.lineWidth = 3;
      for (const x of [0, 170, 341, 512]) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      // Top shadow lip beneath dado rail
      g.fillStyle = 'rgba(72, 98, 114, 0.22)';
      g.fillRect(0, 0, w, 18);

      // Horizontal dark cable conduit tray near baseboard
      g.fillStyle = '#364148';
      g.fillRect(0, h - 76, w, 26);
      g.fillStyle = '#4e5d66';
      g.fillRect(0, h - 76, w, 4);
      g.fillStyle = '#242c32';
      g.fillRect(0, h - 42, w, 42);

      // Recessed gray power outlet plates & twin dark cable runs
      for (const ox of [85, 256, 426]) {
        // Vertical dark cable drop from outlet into baseboard conduit
        g.fillStyle = '#2d373d';
        g.fillRect(ox - 5, h - 185, 10, 112);
        g.fillStyle = '#4a5861';
        g.fillRect(ox - 2, h - 185, 3, 112);

        // Recessed outlet bezel
        g.fillStyle = '#9aa9ad';
        g.fillRect(ox - 26, h - 224, 52, 46);
        g.strokeStyle = '#6f7f85';
        g.lineWidth = 2;
        g.strokeRect(ox - 26, h - 224, 52, 46);

        // Inner plate + dual socket slots + status LED
        g.fillStyle = '#c4d2d4';
        g.fillRect(ox - 20, h - 218, 40, 34);
        g.fillStyle = '#2d373d';
        g.fillRect(ox - 14, h - 210, 4, 14);
        g.fillRect(ox - 6, h - 210, 4, 14);
        g.fillRect(ox + 4, h - 210, 4, 14);
        g.fillRect(ox + 12, h - 210, 4, 14);
        g.fillStyle = '#52c878';
        g.fillRect(ox - 4, h - 190, 8, 4);
      }
    },
    { repeatX: 6, repeatY: 1 },
  );
}

// Muted slate-blue / steel-blue (#59738c) upper lab wall panels (S1E64 reference).
function makeSlateUpperWallTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#59738c';
      g.fillRect(0, 0, w, h);

      // Subtle tonal panel variation
      const cols = 4;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        g.fillStyle = i % 2 === 0 ? '#5b7690' : '#567089';
        g.fillRect(i * cw + 2, 0, cw - 4, h);
      }

      // Crisp recessed vertical seams & upper cornice shadow band
      g.strokeStyle = '#40566b';
      g.lineWidth = 3;
      for (let i = 0; i <= cols; i++) {
        g.beginPath();
        g.moveTo(i * cw, 0);
        g.lineTo(i * cw, h);
        g.stroke();
      }
      g.fillStyle = '#475f75';
      g.fillRect(0, 0, w, 40);
      g.fillStyle = '#6f8aa3';
      g.fillRect(0, 40, w, 4);

      // Horizontal technical seam at mid-upper height
      g.strokeStyle = '#465d73';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, h * 0.56);
      g.lineTo(w, h * 0.56);
      g.stroke();
    },
    { repeatX: 5, repeatY: 1 },
  );
}

// Technical blueprint backdrop for prototype Attacker / Gunner / Sniper Trigger display cases.
function makeTriggerBlueprintTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#0d2230';
    g.fillRect(0, 0, w, h);

    // Fine blueprint grid
    g.strokeStyle = 'rgba(130, 224, 240, 0.16)';
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 24) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += 24) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Technical border & header
    g.strokeStyle = '#64dfea';
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#15384c';
    g.fillRect(12, 12, w - 24, 34);
    g.fillStyle = '#c9f8ff';
    g.font = '700 18px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('BORDER R&D  ·  PROTOTYPE TRIGGER SPEC', 22, 29);
    g.fillStyle = '#b9e84a';
    g.textAlign = 'right';
    g.fillText('MK-IV TRION CORE', w - 22, 29);

    // Schematic wireframe silhouettes & calibration callouts
    g.strokeStyle = '#7bf0f7';
    g.lineWidth = 2;
    // Core circuit circle
    g.beginPath();
    g.arc(94, 146, 48, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(94, 146, 26, 0, Math.PI * 2);
    g.stroke();
    // Weapon axis schematic
    g.strokeRect(172, 92, 210, 44);
    g.beginPath();
    g.moveTo(184, 114);
    g.lineTo(368, 114);
    g.stroke();
    // Energy output curve
    g.strokeStyle = '#b9e84a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(174, 212);
    for (let i = 0; i <= 14; i++) {
      const px = 174 + i * 21;
      const py = 192 - Math.sin(i * 0.65) * 20 - (i % 3) * 4;
      g.lineTo(px, py);
    }
    g.stroke();

    // Spec metrics
    g.fillStyle = '#9be5ef';
    g.font = '600 14px monospace';
    g.textAlign = 'left';
    g.fillText('SYNC: 99.4%', 396, 102);
    g.fillText('OUT : 8.7 TU', 396, 128);
    g.fillText('LOSS: 0.03%', 396, 154);
    g.fillStyle = '#b9e84a';
    g.fillText('STATUS: OK', 396, 198);
  });
}

// Multi-screen engineering diagnostic console display for Trigger R&D workstations.
function makeEngineeringScreenTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#0a1b24';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#153342';
    g.fillRect(0, 0, w, 34);
    g.fillStyle = '#b9e84a';
    g.fillRect(0, 34, w, 3);
    g.fillStyle = '#e6fbff';
    g.font = '700 17px monospace';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('R&D TELEMETRY  //  ENEDRAD-RAD & TRION MATRIX', 14, 17);

    // Left panel: bar diagnostics
    g.strokeStyle = '#2d5c6e';
    g.lineWidth = 2;
    g.strokeRect(14, 48, 224, 194);
    const bars = [0.76, 0.92, 0.64, 0.88, 0.54, 0.81, 0.95];
    bars.forEach((v, i) => {
      const bh = Math.round(v * 136);
      g.fillStyle = i % 2 === 0 ? '#55e9ed' : '#b9e84a';
      g.fillRect(28 + i * 28, 226 - bh, 18, bh);
    });

    // Right panel: Trion lattice & waveform
    g.strokeRect(252, 48, 246, 194);
    g.strokeStyle = 'rgba(185, 232, 74, 0.32)';
    for (let y = 76; y < 236; y += 26) {
      g.beginPath();
      g.moveTo(258, y);
      g.lineTo(492, y);
      g.stroke();
    }
    g.strokeStyle = '#c5e858';
    g.lineWidth = 2.5;
    g.beginPath();
    for (let x = 260; x <= 488; x += 6) {
      const t = (x - 260) * 0.08;
      const y = 144 + Math.sin(t) * 28 + Math.cos(t * 2.3) * 12;
      if (x === 260) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    g.fillStyle = '#9feef5';
    g.font = '600 14px monospace';
    g.fillText('RAD MEMORY BLOCK: LOCKED', 264, 70);
    g.fillText('TRION FLOW: STABLE 412 Hz', 264, 224);
  });
}

// Translucent chartreuse / yellow-green (#c5e858) backlit wall panel (S3E3 exact reference).
function makeChartreuseBacklitTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#d8f56e');
      grad.addColorStop(0.5, '#c5e858');
      grad.addColorStop(1, '#a9cf3e');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      // Subtle frosted vertical light flutes
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = x % 32 === 0 ? 'rgba(255, 255, 220, 0.18)' : 'rgba(65, 88, 22, 0.07)';
        g.fillRect(x, 0, 8, h);
      }

      // Dark-gray structural mullion grid across backlit glass
      g.fillStyle = '#333d42';
      g.fillRect(0, 0, w, 14);
      g.fillRect(0, h - 14, w, 14);
      g.fillRect(0, h * 0.5 - 6, w, 12);
      g.fillRect(0, 0, 12, h);
      g.fillRect(w * 0.5 - 6, 0, 12, h);
      g.fillRect(w - 12, 0, 12, h);

      // Soft inner glow border inside each pane
      g.strokeStyle = 'rgba(244, 255, 194, 0.55)';
      g.lineWidth = 4;
      g.strokeRect(18, 20, w * 0.5 - 30, h * 0.5 - 32);
      g.strokeRect(w * 0.5 + 12, 20, w * 0.5 - 30, h * 0.5 - 32);
      g.strokeRect(18, h * 0.5 + 12, w * 0.5 - 30, h * 0.5 - 32);
      g.strokeRect(w * 0.5 + 12, h * 0.5 + 12, w * 0.5 - 30, h * 0.5 - 32);
    },
    { repeatX: 2, repeatY: 1 },
  );
}

// Matte olive-gray / sage-metallic (#78827a) interrogation chamber armor wall with crisp
// vertical seams and signature diagonal / hexagonal branching armor seam lines (S1E64 & S2E8).
function makeInterrogationArmorWallTexture() {
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#78827a';
      g.fillRect(0, 0, w, h);

      // Subtle vertical matte metallic panel bands
      const cols = 4;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        g.fillStyle = i % 2 === 0 ? '#7a847c' : '#737d75';
        g.fillRect(i * cw + 2, 0, cw - 4, h);
      }

      // Dark beveled top/bottom architectural border frames
      g.fillStyle = '#3d4540';
      g.fillRect(0, 0, w, 24);
      g.fillRect(0, h - 30, w, 30);
      g.fillStyle = '#929d95';
      g.fillRect(0, 24, w, 3);
      g.fillRect(0, h - 33, w, 3);

      // Crisp vertical panel seams
      g.strokeStyle = '#48524c';
      g.lineWidth = 4;
      for (let i = 0; i <= cols; i++) {
        g.beginPath();
        g.moveTo(i * cw, 24);
        g.lineTo(i * cw, h - 30);
        g.stroke();
      }

      // Signature diagonal / hexagonal branching armor seam lines
      const drawBeveledSeam = (pts) => {
        // Highlight bevel
        g.strokeStyle = 'rgba(176, 188, 179, 0.42)';
        g.lineWidth = 6;
        g.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x + 2, y + 2) : g.lineTo(x + 2, y + 2)));
        g.stroke();
        // Recessed dark seam
        g.strokeStyle = '#3c4540';
        g.lineWidth = 4;
        g.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.stroke();
      };

      // Left-to-center diagonal chamfer branch
      drawBeveledSeam([
        [0, 148],
        [92, 148],
        [152, 224],
        [256, 224],
      ]);
      // Hexagonal armored facet junction on right half
      drawBeveledSeam([
        [256, 224],
        [318, 134],
        [424, 134],
        [486, 224],
        [424, 326],
        [318, 326],
        [256, 224],
      ]);
      // Lower branching seam to right edge & floor line
      drawBeveledSeam([
        [486, 224],
        [512, 224],
      ]);
      drawBeveledSeam([
        [152, 224],
        [92, 340],
        [0, 340],
      ]);
      drawBeveledSeam([
        [318, 326],
        [278, 482],
      ]);

      // Recessed corner fastener bolts
      g.fillStyle = '#47514b';
      for (let i = 0; i < cols; i++) {
        g.fillRect(i * cw + 12, 38, 6, 6);
        g.fillRect((i + 1) * cw - 18, 38, 6, 6);
        g.fillRect(i * cw + 12, h - 50, 6, 6);
        g.fillRect((i + 1) * cw - 18, h - 50, 6, 6);
      }
    },
    { repeatX: 3, repeatY: 1 },
  );
}

// Voice-stress waveform & interrogation surveillance screen for Observation Room.
function makeVoiceStressScreenTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#071117';
    g.fillRect(0, 0, w, h);

    // Header bar
    g.fillStyle = '#12222d';
    g.fillRect(0, 0, w, 36);
    g.fillStyle = '#e05353';
    g.beginPath();
    g.arc(22, 18, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e5f5fa';
    g.font = '700 16px monospace';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('REC  ·  VOICE-STRESS & TRION LOG [CHAMBER 12-W1]', 38, 18);

    // Waveform oscilloscope box
    g.strokeStyle = '#264657';
    g.lineWidth = 2;
    g.strokeRect(14, 48, 316, 118);
    g.strokeStyle = 'rgba(85, 210, 235, 0.2)';
    for (let y = 78; y < 164; y += 28) {
      g.beginPath();
      g.moveTo(16, y);
      g.lineTo(328, y);
      g.stroke();
    }
    // Primary audio waveform
    g.strokeStyle = '#62d9f0';
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 20; x <= 324; x += 4) {
      const k = (x - 20) * 0.14;
      const env = Math.sin(((x - 20) / 304) * Math.PI);
      const y = 107 + Math.sin(k * 2.1) * 34 * env + Math.cos(k * 5.2) * 11 * env;
      if (x === 20) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // Secondary Trion pulse trace
    g.strokeStyle = '#b9e84a';
    g.lineWidth = 1.8;
    g.beginPath();
    for (let x = 20; x <= 324; x += 6) {
      const y = 208 + Math.sin((x - 20) * 0.09) * 16 + ((x % 24 === 0) ? -14 : 0);
      if (x === 20) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.strokeStyle = '#264657';
    g.strokeRect(14, 176, 316, 66);

    // Right status & stress meter column
    g.strokeRect(342, 48, 156, 194);
    g.fillStyle = '#9fd3e6';
    g.font = '700 14px monospace';
    g.fillText('SUBJECT: N-04', 354, 70);
    g.fillText('ORIGIN : AFTO.', 354, 92);
    g.fillStyle = '#f0a65b';
    g.fillText('STRESS : LOW', 354, 118);

    // Audio level meters
    const levels = [0.62, 0.78, 0.44, 0.85, 0.56];
    levels.forEach((lv, i) => {
      const bh = Math.round(lv * 84);
      g.fillStyle = '#193240';
      g.fillRect(356 + i * 26, 140, 16, 86);
      g.fillStyle = lv > 0.75 ? '#e86858' : '#58d4e8';
      g.fillRect(356 + i * 26, 226 - bh, 16, bh);
    });
  });
}

// ============================================================================
// Sub-builders for Signature 12F Centerpieces
// ============================================================================

// Prototype Trigger Holographic Test Stand inside the S3E3 Chartreuse Backlit Cubicle.
function buildTriggerHoloTestStand(ctx, hx, hz) {
  const { box, mat, root, updaters, projections } = ctx;

  // Raised dark-metallic emitter plinth
  const baseCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.66, 0.34, 8),
    mat('#26313a', { roughness: 0.45, metalness: 0.52 }),
  );
  baseCyl.position.set(hx, 0.17, hz);
  root.add(baseCyl);
  ctx.collision.add({ x: hx, y: 0, z: hz, w: 3.1, h: 1.05, d: 3.1 });

  const upperDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.32, 0.62, 8),
    mat('#1c262e', { roughness: 0.42, metalness: 0.55 }),
  );
  upperDeck.position.set(hx, 0.65, hz);
  root.add(upperDeck);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.045, 10, 32),
    mat('#c5e858', { basic: true }),
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.set(hx, 0.97, hz);
  root.add(rimRing);

  const lensDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 0.04, 24),
    mat('#d8f878', { basic: true, transparent: true, opacity: 0.85 }),
  );
  lensDisk.position.set(hx, 0.97, hz);
  root.add(lensDisk);

  // Toggleable 3D Hologram Group
  const holoGroup = new THREE.Group();
  holoGroup.name = 'PrototypeTriggerHologram';
  holoGroup.position.set(hx, 2.25, hz);
  root.add(holoGroup);

  // Faint vertical projection beam cone
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.72, 1.32, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#c5e858',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  beam.position.set(0, -0.62, 0);
  holoGroup.add(beam);

  // Central holographic Trion core cube + outer wireframe octahedron
  const corePivot = new THREE.Group();
  holoGroup.add(corePivot);

  const innerCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.56),
    new THREE.MeshBasicMaterial({
      color: '#d8fb7a',
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    }),
  );
  corePivot.add(innerCore);

  const outerLattice = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.86, 1),
    new THREE.MeshBasicMaterial({
      color: '#6ff2f7',
      wireframe: true,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    }),
  );
  corePivot.add(outerLattice);

  // Two counter-rotating holographic Trigger calibration rings
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.028, 8, 48),
    new THREE.MeshBasicMaterial({ color: '#c5e858', transparent: true, opacity: 0.86, toneMapped: false }),
  );
  ringA.rotation.set(Math.PI * 0.36, 0.25, 0);
  holoGroup.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.022, 8, 48),
    new THREE.MeshBasicMaterial({ color: '#63edf5', transparent: true, opacity: 0.75, toneMapped: false }),
  );
  ringB.rotation.set(-Math.PI * 0.28, -0.4, 0.35);
  holoGroup.add(ringB);

  // Floating holographic prototype Trigger blade & cube projections orbiting core
  const holoBladeMat = new THREE.MeshBasicMaterial({
    color: '#c5e858',
    transparent: true,
    opacity: 0.65,
    toneMapped: false,
  });
  const orbiterGroup = new THREE.Group();
  holoGroup.add(orbiterGroup);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const node = new THREE.Mesh(
      i % 2 === 0 ? new THREE.BoxGeometry(0.12, 0.92, 0.06) : new THREE.BoxGeometry(0.24, 0.24, 0.24),
      holoBladeMat,
    );
    node.position.set(Math.cos(a) * 1.15, (i % 2 === 0 ? 0.14 : -0.14), Math.sin(a) * 1.15);
    node.rotation.y = -a;
    orbiterGroup.add(node);
  }

  // Subtle floor framing trim around emitter stand (cleanly above cubicle deck mat top y = 0.018)
  box(hx, 0.024, hz - 1.9, 3.6, 0.014, 0.08, '#c5e858', { basic: true });
  box(hx, 0.024, hz + 1.9, 3.6, 0.014, 0.08, '#c5e858', { basic: true });

  updaters.push((dt, elapsed) => {
    if (!holoGroup.visible) return;
    corePivot.rotation.y += dt * 0.85;
    corePivot.rotation.x = Math.sin(elapsed * 1.1) * 0.32;
    corePivot.position.y = Math.sin(elapsed * 2.1) * 0.08;
    ringA.rotation.z += dt * 0.55;
    ringB.rotation.z -= dt * 0.42;
    orbiterGroup.rotation.y -= dt * 0.48;
  });

  projections.push({ id: 'rnd-trigger-holo', x: hx, y: 1.0, z: hz, group: holoGroup });
  return holoGroup;
}

// Iconic futuristic high-back ergonomic interrogation chair (S2E8 11262/story_img_4.jpg):
// Deep navy-blue (#1a2b4c) central spine & seat wrapped in thick beveled light silver-gray
// metallic wings (#b8c4cc). Backrest sits on West (-X) side; seat opens East (+X) toward table.
function buildHyuseInterrogationChair(ctx, cx, cz) {
  const { box, mat, root, collision, objects } = ctx;
  const g = new THREE.Group();
  g.name = 'NeighborInterrogationChair';
  g.position.set(cx, 0, cz);
  root.add(g);

  const navyMat = mat('#1a2b4c', { roughness: 0.62, metalness: 0.16 });
  const navyDeepMat = mat('#12203b', { roughness: 0.58, metalness: 0.22 });
  const wingSilverMat = mat('#b8c4cc', { roughness: 0.34, metalness: 0.58 });
  const wingTrimMat = mat('#8f9ca6', { roughness: 0.4, metalness: 0.52 });
  const frameDarkMat = mat('#2a333a', { roughness: 0.46, metalness: 0.55 });

  // Heavy floor-bolted pedestal & restraint base
  box(0, 0, 0, 0.94, 0.08, 0.94, frameDarkMat, { parent: g });
  box(0, 0.08, 0, 0.52, 0.32, 0.52, '#343e46', { parent: g, roughness: 0.44, metalness: 0.54 });
  // Angled metallic base cradle struts
  for (const sz of [-0.34, 0.34]) {
    box(0.06, 0.26, sz, 0.68, 0.14, 0.12, wingTrimMat, { parent: g });
  }

  // Seat base & contoured deep navy-blue cushion
  box(0.06, 0.4, 0, 0.84, 0.12, 0.82, frameDarkMat, { parent: g });
  box(0.08, 0.5, 0, 0.78, 0.14, 0.72, navyMat, { parent: g });
  // Front knee bolster cushion
  box(0.44, 0.46, 0, 0.14, 0.16, 0.7, navyDeepMat, { parent: g });

  // Central high ergonomic spine in deep navy-blue (#1a2b4c) rising behind seat (x = -0.28)
  box(-0.28, 0.56, 0, 0.22, 0.98, 0.46, navyMat, { parent: g, rotZ: 0.08 });
  // Sculpted upper headrest pad in navy blue
  box(-0.34, 1.48, 0, 0.2, 0.36, 0.38, navyDeepMat, { parent: g, rotZ: 0.04 });
  // Recessed central spine seam detail
  box(-0.16, 0.72, 0, 0.04, 0.72, 0.08, '#101b33', { parent: g, rotZ: 0.08 });

  // Thick beveled light silver-gray metallic wings (#b8c4cc) framing shoulders & headrest
  // Rear outer armored shell backing
  box(-0.42, 0.56, 0, 0.12, 1.24, 0.78, wingTrimMat, { parent: g, rotZ: 0.08 });
  // Top beveled silver crown hood over headrest
  box(-0.34, 1.82, 0, 0.34, 0.14, 0.66, wingSilverMat, { parent: g });
  for (const side of [-1, 1]) {
    // Upper headrest side wing blocks (thick beveled silver-gray)
    box(-0.28, 1.38, side * 0.36, 0.34, 0.48, 0.16, wingSilverMat, { parent: g, rotY: side * 0.22 });
    // Broad shoulder armor guard wings sweeping outward
    box(-0.24, 0.86, side * 0.44, 0.38, 0.56, 0.18, wingSilverMat, { parent: g, rotY: side * 0.18, rotZ: 0.06 });
    // Inner dark chamfered recess separating silver wing from navy spine
    box(-0.2, 0.92, side * 0.31, 0.14, 0.76, 0.06, frameDarkMat, { parent: g, rotZ: 0.06 });
    // Heavy sculpted metallic armrests with dark navy forearm pad & Trion restraint collar
    box(0.06, 0.52, side * 0.46, 0.76, 0.22, 0.16, wingTrimMat, { parent: g });
    box(0.1, 0.74, side * 0.46, 0.68, 0.06, 0.14, navyDeepMat, { parent: g });
    box(0.32, 0.78, side * 0.46, 0.12, 0.08, 0.16, '#4c6573', { parent: g, metalness: 0.65, roughness: 0.3 });
    box(0.32, 0.865, side * 0.46, 0.06, 0.02, 0.12, '#62d9f0', { parent: g, basic: true });
  }

  const solid = collision.add({ x: cx, y: 0, z: cz, w: 1.02, h: 1.9, d: 1.06 });

  // Custom seat registration:
  // Avatar heading convention: -Math.PI / 2 faces +X (East), looking directly out of the chair
  // away from the West backrest across the heavy interrogation table toward the interrogators.
  const seatRecord = {
    x: cx,
    y: 0.68,
    z: cz,
    name: '近界民高背訊問椅（修斯訊問席）',
    type: 'seat',
    yaw: -Math.PI / 2,
    seat: { x: cx + 0.06, y: 0, z: cz },
    exits: [
      { x: cx, y: 0, z: cz + 1.45 },
      { x: cx, y: 0, z: cz - 1.45 },
    ],
    solids: [solid],
  };
  objects.push(seatRecord);
  return seatRecord;
}

// ============================================================================
// Main Export: 12F — 觸發器開發室＆近界民訊問室
// ============================================================================

export function buildRndFloor() {
  const ctx = createFloorContext({
    floorId: '12F',
    bg: '#152028',
    fog: ['#1a2730', 90, 230],
    ambientColor: '#d9eef5',
    ambientGround: '#2f3d44',
    ambientIntensity: 1.38,
    keyColor: '#f0f8ff',
    keyIntensity: 0.95,
    keyPos: [30, 48, 25],
    fillColor: '#84b8cc',
    fillIntensity: 0.55,
    fillPos: [-32, 34, -22],
  });

  const { box, mat, sign, emblem, consoleDesk, seat, slidingDoor, elevatorBay, addZone, updaters, root, scene } = ctx;

  // Wrapper around ctx.consoleDesk lifting the interaction anchor slightly above the 1.48 m
  // pedestal collider (to screen-top height) so selectInteractable rays are never self-occluded.
  function terminal(x, y, z, yaw, opts) {
    const rec = consoleDesk(x, y, z, yaw, opts);
    rec.y = y + 1.52;
    return rec;
  }

  // Shared procedural CanvasTextures (created once, reused everywhere)
  const metalFloorTex = makeTiledFloorTexture({
    base: '#9daeb5',
    alt: '#94a5ac',
    seam: '#6c7d85',
    repeatX: 6,
    repeatY: 10,
  });
  const corridorWallTex = makePanelTexture({
    base: '#cfd9de',
    seam: '#9eacb5',
    cols: 8,
    rows: 2,
    bandY: 0.68,
    bandH: 0.08,
    bandColor: '#243a4f',
    rivets: true,
  });
  const wainscotOutletTex = makeWainscotOutletTexture();
  const slateUpperWallTex = makeSlateUpperWallTexture();
  const triggerBlueprintTex = makeTriggerBlueprintTexture();
  const engineeringScreenTex = makeEngineeringScreenTexture();
  const chartreusePanelTex = makeChartreuseBacklitTexture();
  const interrogationWallTex = makeInterrogationArmorWallTexture();
  const voiceStressScreenTex = makeVoiceStressScreenTexture();

  // Shared materials derived from shared textures
  const corrFloorMat = metalFloorTex
    ? mat('#a8b6bd', { map: metalFloorTex, roughness: 0.64, metalness: 0.24 })
    : mat('#8a9aa3', { roughness: 0.64, metalness: 0.24 });
  const labFloorMat = metalFloorTex
    ? mat('#d2e0df', { map: metalFloorTex, roughness: 0.58, metalness: 0.16 })
    : mat('#c1d1d0', { roughness: 0.58, metalness: 0.16 });
  const darkFloorMat = metalFloorTex
    ? mat('#4b555a', { map: metalFloorTex, roughness: 0.72, metalness: 0.24 })
    : mat('#3b4348', { roughness: 0.72, metalness: 0.24 });
  const obsFloorMat = metalFloorTex
    ? mat('#333c42', { map: metalFloorTex, roughness: 0.78, metalness: 0.2 })
    : mat('#273036', { roughness: 0.78, metalness: 0.2 });

  const corridorWallMat = corridorWallTex
    ? mat('#ffffff', { map: corridorWallTex, roughness: 0.68, metalness: 0.22 })
    : mat('#cfd9de', { roughness: 0.68, metalness: 0.22 });
  const wainscotMat = wainscotOutletTex
    ? mat('#ffffff', { map: wainscotOutletTex, roughness: 0.54, metalness: 0.1 })
    : mat('#d8ecea', { roughness: 0.54, metalness: 0.1 });
  const slateUpperMat = slateUpperWallTex
    ? mat('#ffffff', { map: slateUpperWallTex, roughness: 0.68, metalness: 0.18 })
    : mat('#59738c', { roughness: 0.68, metalness: 0.18 });
  const chartreuseBacklitMat = chartreusePanelTex
    ? new THREE.MeshBasicMaterial({ map: chartreusePanelTex, toneMapped: false })
    : mat('#c5e858', { basic: true });
  const interrogationWallMat = interrogationWallTex
    ? mat('#ffffff', { map: interrogationWallTex, roughness: 0.76, metalness: 0.26 })
    : mat('#78827a', { roughness: 0.76, metalness: 0.26 });
  const obsWallMat = interrogationWallTex
    ? mat('#5f6b6e', { map: interrogationWallTex, roughness: 0.82, metalness: 0.2 })
    : mat('#3e484b', { roughness: 0.82, metalness: 0.2 });

  const blueprintMat = triggerBlueprintTex
    ? new THREE.MeshBasicMaterial({ map: triggerBlueprintTex, toneMapped: false })
    : mat('#2b8fa3', { basic: true });
  const engScreenMat = engineeringScreenTex
    ? new THREE.MeshBasicMaterial({ map: engineeringScreenTex, toneMapped: false })
    : mat('#55e9ed', { basic: true });
  const voiceScreenMat = voiceStressScreenTex
    ? new THREE.MeshBasicMaterial({ map: voiceStressScreenTex, toneMapped: false })
    : mat('#49b7cf', { basic: true });

  // =========================================================================
  // 1. CENTRAL SECURE METALLIC BORDER RESEARCH CORRIDOR
  //    x in [-7.5, 7.5], z in [-18, 22], H = 5.6 m
  //    South Elevator Bay at (0, 0, 22) facing North (-Z) with > 30 m walkout
  // =========================================================================
  const CORR_H = 5.6;
  const elev = elevatorBay({ x: 0, y: 0, z: 22, facingYaw: 0, cabColor: '#1f3342' });

  // Corridor Floor & Metallic Security Guide Strips (exact footprint x in [-7.5, 7.5], z in [-18, 22])
  box(0, -0.25, 2, 15.0, 0.25, 40.0, corrFloorMat, { solid: true });
  box(0, 0.004, 2, 4.4, 0.012, 36.4, '#8b9ca6', { roughness: 0.56, metalness: 0.26 });
  // Side framing dark trims (offset in X so no coplanar overlap with center runner)
  for (const gx of [-2.35, 2.35]) {
    box(gx, 0.004, 2, 0.16, 0.012, 36.4, '#243a4f', { roughness: 0.52 });
  }
  // Glowing sector guide strips branching East (chartreuse) and West (steel-blue / amber)
  box(4.85, 0.006, 1.0, 4.6, 0.012, 0.14, '#b9e84a', { basic: true });
  box(-4.85, 0.006, -6.0, 4.6, 0.012, 0.14, '#e07a5f', { basic: true });
  box(-4.85, 0.006, 9.0, 4.6, 0.012, 0.14, '#6cb4d4', { basic: true });

  // Corridor Ceiling, Structural Ribs & Linear Security Troffers
  box(0, CORR_H, 2, 15.0, 0.35, 40.0, '#bac7cf', { solid: true, roughness: 0.74, metalness: 0.2 });
  for (const lx of [-2.6, 2.6]) {
    box(lx, CORR_H - 0.1, 2, 0.52, 0.1, 36.4, '#253847', { roughness: 0.55 });
    box(lx, CORR_H - 0.12, 2, 0.3, 0.04, 35.8, '#e8f9ff', { basic: true });
  }
  for (let bz = -15; bz <= 18; bz += 5.5) {
    box(0, CORR_H - 0.22, bz, 14.6, 0.22, 0.32, '#415564', { roughness: 0.55, metalness: 0.32 });
  }

  // Corridor North End Wall (z = -18.18, inner face z = -18.0)
  box(0, 0, -18.18, 15.6, CORR_H, 0.36, corridorWallMat, { solid: true });
  box(0, 1.48, -17.96, 14.8, 0.36, 0.06, '#243a4f', { roughness: 0.5, metalness: 0.3 });
  box(0, 0, -17.95, 14.8, 0.22, 0.08, '#203140', { roughness: 0.6 });
  // Flanking color-coded wing accent bars on North wall
  box(4.8, 0.5, -17.95, 0.12, 4.4, 0.06, '#b9e84a', { basic: true });
  box(-4.8, 0.5, -17.95, 0.12, 4.4, 0.06, '#6cb4d4', { basic: true });
  emblem(0, 2.95, -17.91, 1.28, 0);
  sign(
    0,
    4.86,
    -17.91,
    8.6,
    0.96,
    0,
    'RND-12F  ·  觸發器開發室＆近界民訊問室',
    '← 西翼：近界民訊問室＆單面鏡觀察室   ｜   東翼：觸發器研究開發室 →',
    '#b9e84a',
    '#0d1f2b',
  );

  // Corridor North Security Directory Terminal (far north at z = -15.6, leaving > 30 m elevator walkout)
  terminal(0, 0, -15.6, 0, {
    name: '12F 研發訊問區導覽終端',
    kind: 'directory',
    color: '#1b2f3e',
    accent: '#b9e84a',
    text: '查閱 12F 觸發器研究開發室、黃綠背光研究隔間與近界民訊問設施配置。',
  });

  // Corridor South Wall flanking Elevator Bay (z = 22.18, cleanly outside elevator frame x in [-2.35, 2.35])
  box(-5.0, 0, 22.18, 5.2, CORR_H, 0.36, corridorWallMat, { solid: true });
  box(5.0, 0, 22.18, 5.2, CORR_H, 0.36, corridorWallMat, { solid: true });
  box(0, 4.12, 22.18, 4.8, CORR_H - 4.12, 0.36, corridorWallMat, { solid: true });
  for (const sx of [-5.0, 5.0]) {
    box(sx, 1.48, 21.96, 4.8, 0.36, 0.06, '#243a4f', { roughness: 0.5 });
    box(sx, 0, 21.95, 4.8, 0.22, 0.08, '#203140', { roughness: 0.6 });
  }

  // Corridor East Partition Wall (x = 7.5, thickness 0.36) with wide 3.8 m sliding door at z = 1.0
  // Opening: z in [-0.9, 2.9], y in [0, 3.3]
  box(7.5, 0, -9.45, 0.36, CORR_H, 17.1, corridorWallMat, { solid: true });
  box(7.5, 0, 12.45, 0.36, CORR_H, 19.1, corridorWallMat, { solid: true });
  box(7.5, 3.3, 1.0, 0.36, CORR_H - 3.3, 3.8, corridorWallMat, { solid: true });
  // East wall horizontal stripe & baseboard on corridor face (x = 7.28)
  box(7.28, 1.48, -9.45, 0.06, 0.36, 16.7, '#243a4f', { roughness: 0.5 });
  box(7.28, 1.48, 12.45, 0.06, 0.36, 18.7, '#243a4f', { roughness: 0.5 });
  box(7.28, 0, -9.45, 0.08, 0.22, 16.7, '#203140', { roughness: 0.6 });
  box(7.28, 0, 12.45, 0.08, 0.22, 18.7, '#203140', { roughness: 0.6 });
  // Heavy metallic door surround frame (cleanly outside z in [-0.9, 2.9])
  box(7.5, 3.28, 1.0, 0.56, 0.24, 4.32, '#1d303d', { roughness: 0.45, metalness: 0.48 });
  for (const dz of [-1.04, 3.04]) {
    box(7.5, 0, dz, 0.56, 3.52, 0.24, '#1d303d', { roughness: 0.45, metalness: 0.48 });
  }
  slidingDoor({
    x: 7.5,
    y: 0,
    z: 1.0,
    w: 3.8,
    h: 3.3,
    axis: { x: 0, z: 1 },
    name: '觸發器研究開發室自動門',
    color: '#2b4759',
    accent: '#b9e84a',
  });
  sign(
    7.24,
    4.22,
    1.0,
    5.2,
    0.92,
    -Math.PI / 2,
    '觸發器研究開發室',
    'TRIGGER R&D DEPARTMENT  ·  SECTOR 12-E',
    '#b9e84a',
    '#10222b',
  );

  // Corridor West Partition Wall (x = -7.5, thickness 0.36) with TWO separate sliding doors:
  //   Door W2 (Main Interrogation Chamber): z = -6.0, w = 3.2 (z in [-7.6, -4.4])
  //   Door W1 (Observation & Recording Room): z = 9.0, w = 3.2 (z in [7.4, 10.6])
  box(-7.5, 0, -12.8, 0.36, CORR_H, 10.4, corridorWallMat, { solid: true });
  box(-7.5, 0, 1.5, 0.36, CORR_H, 11.8, corridorWallMat, { solid: true });
  box(-7.5, 0, 16.3, 0.36, CORR_H, 11.4, corridorWallMat, { solid: true });
  box(-7.5, 3.2, -6.0, 0.36, CORR_H - 3.2, 3.2, corridorWallMat, { solid: true });
  box(-7.5, 3.2, 9.0, 0.36, CORR_H - 3.2, 3.2, corridorWallMat, { solid: true });
  // West wall stripes & baseboards on corridor face (x = -7.28)
  for (const [cz, len] of [
    [-12.8, 10.0],
    [1.5, 11.4],
    [16.3, 11.0],
  ]) {
    box(-7.28, 1.48, cz, 0.06, 0.36, len, '#243a4f', { roughness: 0.5 });
    box(-7.28, 0, cz, 0.08, 0.22, len, '#203140', { roughness: 0.6 });
  }
  // West Door Frames & Automatic Sliding Doors
  for (const [dz, doorName, doorCol, doorAccent, title, sub, bgHex] of [
    [
      -6.0,
      '近界民訊問室裝甲自動門',
      '#39443f',
      '#e07a5f',
      '近界民訊問室',
      'NEIGHBOR INTERROGATION  ·  CHAMBER 12-W1',
      '#1c2320',
    ],
    [
      9.0,
      '單面鏡觀察記錄室自動門',
      '#283b47',
      '#6cb4d4',
      '單面鏡觀察記錄室',
      'OBSERVATION & RECORDING  ·  ROOM 12-W2',
      '#121f29',
    ],
  ]) {
    box(-7.5, 3.18, dz, 0.56, 0.24, 3.72, '#1d2d36', { roughness: 0.45, metalness: 0.48 });
    for (const side of [-1, 1]) {
      box(-7.5, 0, dz + side * 1.74, 0.56, 3.42, 0.24, '#1d2d36', { roughness: 0.45, metalness: 0.48 });
    }
    slidingDoor({
      x: -7.5,
      y: 0,
      z: dz,
      w: 3.2,
      h: 3.2,
      axis: { x: 0, z: 1 },
      name: doorName,
      color: doorCol,
      accent: doorAccent,
    });
    sign(-7.24, 4.18, dz, 4.8, 0.9, Math.PI / 2, title, sub, doorAccent, bgHex);
  }

  // Rhythmic metallic vertical ribs along corridor side walls (clear of doorways)
  for (const rz of [-16.2, -10.4, -2.4, 5.2, 13.6, 19.6]) {
    box(7.24, 0, rz, 0.16, CORR_H, 0.26, '#9cb0bc', { roughness: 0.54, metalness: 0.34 });
    box(-7.24, 0, rz, 0.16, CORR_H, 0.26, '#9cb0bc', { roughness: 0.54, metalness: 0.34 });
  }

  // =========================================================================
  // 2. EAST WING — 觸發器研究開發室 (TRIGGER R&D DEPARTMENT)
  //    x in [7.5, 41.5], z in [-17.5, 19.5], H = 6.2 m
  //    Faithful to S1E64 (two-tone walls & Enedrad table) & S3E3 (chartreuse cubicle)
  // =========================================================================
  const RND_H = 6.2;
  const WAIN_H = 2.2;
  const UPPER_H = RND_H - WAIN_H;

  // Lab Floor & Ceiling (exact footprint x in [7.5, 41.5], z in [-17.5, 19.5])
  box(24.5, -0.25, 1.0, 34.0, 0.25, 37.0, labFloorMat, { solid: true });
  box(24.5, RND_H, 1.0, 34.0, 0.35, 37.0, '#d1dde0', { solid: true, roughness: 0.78 });
  // Closure above corridor height along x = 7.5 (y in [5.6, 6.2])
  box(7.5, CORR_H, 1.0, 0.36, RND_H - CORR_H, 37.0, slateUpperMat, { solid: true });

  // Signature Two-Tone Perimeter Walls:
  //   Lower wainscoting (y in [0, 2.2]): smooth pale mint-ice (#d8ecea) with power outlets & dark cables
  //   Horizontal metallic dado rail (y = 2.2)
  //   Upper wall (y in [2.2, 6.2]): muted slate-blue / steel-blue (#59738c)
  // North Wall (z = -17.68)
  box(24.5, 0, -17.68, 34.4, WAIN_H, 0.36, wainscotMat, { solid: true });
  box(24.5, WAIN_H, -17.68, 34.4, UPPER_H, 0.36, slateUpperMat, { solid: true });
  box(24.5, WAIN_H - 0.05, -17.46, 33.8, 0.11, 0.08, '#90a6b0', { roughness: 0.42, metalness: 0.45 });
  // South Wall (z = 19.68)
  box(24.5, 0, 19.68, 34.4, WAIN_H, 0.36, wainscotMat, { solid: true });
  box(24.5, WAIN_H, 19.68, 34.4, UPPER_H, 0.36, slateUpperMat, { solid: true });
  box(24.5, WAIN_H - 0.05, 19.46, 33.8, 0.11, 0.08, '#90a6b0', { roughness: 0.42, metalness: 0.45 });
  // East Wall (x = 41.68)
  box(41.68, 0, 1.0, 0.36, WAIN_H, 37.4, wainscotMat, { solid: true });
  box(41.68, WAIN_H, 1.0, 0.36, UPPER_H, 37.4, slateUpperMat, { solid: true });
  box(41.46, WAIN_H - 0.05, 1.0, 0.08, 0.11, 36.8, '#90a6b0', { roughness: 0.42, metalness: 0.45 });

  // Lab-side two-tone facing along West partition wall (x = 7.72, clear of corridor wall [7.32, 7.68] & door)
  for (const [cz, len] of [
    [-9.3, 16.4],
    [11.3, 16.4],
  ]) {
    box(7.72, 0, cz, 0.06, WAIN_H, len, wainscotMat);
    box(7.72, WAIN_H, cz, 0.06, UPPER_H, len, slateUpperMat);
    box(7.76, WAIN_H - 0.05, cz, 0.05, 0.11, len, '#90a6b0', { roughness: 0.42, metalness: 0.45 });
  }
  box(7.72, 3.35, 1.0, 0.06, RND_H - 3.35, 3.9, slateUpperMat);

  // Recessed Corner Pilasters & Rhythmic Wall Pilasters (S1E64 architectural signature)
  const pilasterMat = mat('#496178', { roughness: 0.58, metalness: 0.24 });
  const pilasterTrimMat = mat('#c2d9d7', { roughness: 0.52, metalness: 0.16 });
  for (const [px, pz] of [
    [8.02, -17.18],
    [41.18, -17.18],
    [8.02, 19.18],
    [41.18, 19.18],
  ]) {
    box(px, 0, pz, 0.62, WAIN_H, 0.62, pilasterTrimMat, { solid: true });
    box(px, WAIN_H, pz, 0.62, UPPER_H, 0.62, pilasterMat, { solid: true });
  }
  for (const px of [16.8, 24.0, 31.2]) {
    box(px, WAIN_H, -17.34, 0.44, UPPER_H, 0.28, pilasterMat);
    box(px, 0, -17.34, 0.44, WAIN_H, 0.28, pilasterTrimMat);
    box(px, WAIN_H, 19.34, 0.44, UPPER_H, 0.28, pilasterMat);
    box(px, 0, 19.34, 0.44, WAIN_H, 0.28, pilasterTrimMat);
  }
  for (const pz of [-9.5, -1.0]) {
    box(41.34, WAIN_H, pz, 0.28, UPPER_H, 0.44, pilasterMat);
    box(41.34, 0, pz, 0.28, WAIN_H, 0.44, pilasterTrimMat);
  }

  // Laboratory Ceiling Structural Beams & Bright Cool-White Troffer Grid
  for (const bx of [14.5, 22.5, 30.5, 38.0]) {
    box(bx, RND_H - 0.26, 1.0, 0.34, 0.26, 36.8, '#4a6073', { roughness: 0.6 });
  }
  for (const lx of [12.5, 19.5, 26.5]) {
    for (const lz of [-11.0, -3.5, 5.5, 13.5]) {
      box(lx, RND_H - 0.08, lz, 3.2, 0.08, 1.1, '#344757');
      box(lx, RND_H - 0.1, lz, 2.9, 0.04, 0.86, '#eefcff', { basic: true });
    }
  }

  // PointLight #1 (of <= 4): Clean cool-white lab light over central Enedrad examination bay
  const labMainLight = new THREE.PointLight('#e6f8ff', 1.15, 26, 1.5);
  labMainLight.position.set(20.5, 4.4, 1.0);
  scene.add(labMainLight);

  // --- 2A. Central Research Examination Table (艾涅多拉德／原型觸發器研究台) ---
  // Centered at (20.5, 1.0), directly visible walking through East R&D sliding door!
  const exX = 20.5;
  const exZ = 1.0;

  // Floor safety bay demarcation lines around examination table
  box(exX, 0.005, exZ - 2.35, 6.4, 0.01, 0.08, '#4d7382');
  box(exX, 0.005, exZ + 2.35, 6.4, 0.01, 0.08, '#4d7382');
  box(exX - 3.16, 0.005, exZ, 0.08, 0.01, 4.62, '#4d7382');
  box(exX + 3.16, 0.005, exZ, 0.08, 0.01, 4.62, '#4d7382');

  // Pedestal base & heavy steel lab legs
  box(exX, 0, exZ, 3.4, 0.72, 1.55, '#4c5c63', { solid: true, roughness: 0.5, metalness: 0.42 });
  for (const lx of [-1.85, 1.85]) {
    for (const lz of [-0.92, 0.92]) {
      box(exX + lx, 0, exZ + lz, 0.16, 0.84, 0.16, '#657880', { roughness: 0.44, metalness: 0.52 });
    }
  }
  // Brushed gray-green metal tabletop (#889e98)
  box(exX, 0.84, exZ, 4.5, 0.12, 2.34, '#889e98', { solid: true, roughness: 0.36, metalness: 0.54 });

  // Beveled raised stainless-steel rim (#b8c6c8) wrapping all 4 edges (S1E64 detail)
  const rimMat = mat('#b8c6c8', { roughness: 0.28, metalness: 0.68 });
  const rimBevelMat = mat('#9cb0b3', { roughness: 0.34, metalness: 0.6 });
  // North & South rim bars + angled inner bevel strips
  for (const side of [-1, 1]) {
    box(exX, 0.94, exZ + side * 1.15, 4.66, 0.085, 0.12, rimMat);
    box(exX, 0.96, exZ + side * 1.07, 4.44, 0.045, 0.06, rimBevelMat);
  }
  // West & East rim bars + inner bevels
  for (const side of [-1, 1]) {
    box(exX + side * 2.27, 0.94, exZ, 0.12, 0.085, 2.18, rimMat);
    box(exX + side * 2.19, 0.96, exZ, 0.06, 0.045, 2.08, rimBevelMat);
  }

  // Dark-gray central anti-static analysis mat (#2b3337) sitting cleanly above tabletop
  box(exX, 0.965, exZ, 3.68, 0.02, 1.72, '#2b3337', { roughness: 0.84, metalness: 0.08 });

  // Enedrad Rad-Cube / Prototype Trion Core Unit (west side of mat: x = 19.65, z = 1.0)
  box(19.65, 0.985, 1.0, 0.86, 0.1, 0.86, '#3b4852', { roughness: 0.45, metalness: 0.52 });
  box(19.65, 1.085, 1.0, 0.62, 0.06, 0.62, '#222d36', { roughness: 0.42, metalness: 0.5 });
  const radCoreMat = new THREE.MeshBasicMaterial({ color: '#9cf56e', toneMapped: false });
  const radCube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), radCoreMat);
  radCube.position.set(19.65, 1.38, 1.0);
  radCube.rotation.set(0.35, 0.65, 0.25);
  root.add(radCube);
  const radCage = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.54, 0.54),
    new THREE.MeshBasicMaterial({ color: '#55e9ed', wireframe: true, toneMapped: false }),
  );
  radCage.position.set(19.65, 1.38, 1.0);
  root.add(radCage);
  // Dark braided telemetry cables running from Rad cradle to diagnostic unit
  box(20.32, 0.99, 1.0, 0.54, 0.03, 0.06, '#1f262b');
  box(20.32, 0.99, 1.14, 0.54, 0.03, 0.05, '#2c3840');

  // Mini-Replica Telemetry Pod (east side of mat: x = 21.45, z = 0.86)
  box(21.45, 0.985, 0.86, 0.62, 0.08, 0.62, '#3d4c56', { metalness: 0.5, roughness: 0.42 });
  const replicaBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 16),
    mat('#e4edf0', { roughness: 0.28, metalness: 0.32 }),
  );
  replicaBody.scale.set(1.22, 0.82, 0.95);
  replicaBody.position.set(21.45, 1.24, 0.86);
  root.add(replicaBody);
  // Replica visor band + pulsing cyan optic eye
  const replicaEyeMat = new THREE.MeshBasicMaterial({ color: '#55e9ed', toneMapped: false });
  box(21.45, 1.2, 0.64, 0.28, 0.07, 0.04, '#182530');
  const replicaEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), replicaEyeMat);
  replicaEye.position.set(21.45, 1.24, 0.62);
  root.add(replicaEye);

  // Tabletop Diagnostic Oscilloscope & Prototype Trigger Sample Tray
  box(20.58, 0.985, 0.42, 0.58, 0.34, 0.32, '#243440', { roughness: 0.45, metalness: 0.45 });
  const miniScope = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), engScreenMat);
  miniScope.position.set(20.58, 1.16, 0.6);
  root.add(miniScope);
  box(20.68, 0.985, 1.48, 0.68, 0.04, 0.42, '#99acb0', { metalness: 0.58, roughness: 0.32 });
  box(20.52, 1.03, 1.48, 0.24, 0.04, 0.14, '#55e9ed', { basic: true });
  box(20.84, 1.03, 1.48, 0.22, 0.04, 0.12, '#b9e84a', { basic: true });

  // Overhead Articulated Lab Lamp & Diagnostic Boom above Examination Table
  box(exX, RND_H - 0.36, exZ, 3.8, 0.16, 0.72, '#3a4b57', { metalness: 0.5, roughness: 0.42 });
  for (const ax of [-1.2, 1.2]) {
    box(exX + ax, 4.35, exZ, 0.12, 1.5, 0.12, '#7d8e96', { metalness: 0.62, roughness: 0.35 });
    box(exX + ax * 0.85, 3.58, exZ, 0.1, 0.86, 0.1, '#a0b2ba', { metalness: 0.65, roughness: 0.3, rotZ: ax > 0 ? 0.22 : -0.22 });
  }
  // Sleek articulated surgical-lab light hood
  box(exX, 3.24, exZ, 3.2, 0.2, 1.12, '#d5e2e6', { roughness: 0.4, metalness: 0.35 });
  box(exX, 3.28, exZ, 3.36, 0.12, 0.88, '#394b57', { roughness: 0.45, metalness: 0.5 });
  const labLampGlowMat = new THREE.MeshBasicMaterial({ color: '#e8fbff', toneMapped: false });
  box(exX, 3.2, exZ, 2.86, 0.04, 0.82, labLampGlowMat);
  const scanRingMat = new THREE.MeshBasicMaterial({ color: '#b9e84a', toneMapped: false });
  box(exX, 3.17, exZ - 0.46, 2.94, 0.03, 0.05, scanRingMat);
  box(exX, 3.17, exZ + 0.46, 2.94, 0.03, 0.05, scanRingMat);

  // Subtle glow pulse animation for Rad-Cube, Mini-Replica eye, and overhead lab lamp
  updaters.push((dt, elapsed) => {
    radCube.rotation.y += dt * 0.62;
    radCage.rotation.y -= dt * 0.38;
    const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.4);
    radCoreMat.color.setRGB(0.61 * pulse, 0.96 * pulse, 0.43 * pulse);
    const eyePulse = 0.7 + 0.3 * Math.sin(elapsed * 3.1 + 0.8);
    replicaEyeMat.color.setRGB(0.33 * eyePulse, 0.91 * eyePulse, 0.93 * eyePulse);
    const ringPulse = 0.76 + 0.24 * Math.sin(elapsed * 1.9);
    scanRingMat.color.setRGB(0.73 * ringPulse, 0.91 * ringPulse, 0.29 * ringPulse);
    labMainLight.intensity = 1.08 + 0.12 * Math.sin(elapsed * 1.9);
  });

  // Interactive Terminals flanking Examination Bay (angled directly toward approaching visitors)
  terminal(16.2, 0, 4.4, -2.25, {
    name: '艾涅多拉德／原型觸發器解析終端',
    kind: 'briefing',
    color: '#223847',
    accent: '#b9e84a',
    text:
      '【12F 觸發器研究開發室 · 專案紀錄】\n' +
      '1. 艾涅多拉德（Enedrad）拉德記憶核心：持續監測穩定度與阿夫特克拉特爾情報萃取進度。\n' +
      '2. 原型觸發器傳導實驗：檢驗三離子輸出損耗、副觸發器並行切換延遲與新式護盾微調。\n' +
      '3. 迷你雷普利卡遙測單體：解析遠征航道紀錄與近界各國軌道干擾參數。',
  });

  terminal(16.2, 0, -2.4, -0.89, {
    name: '觸發器配裝校正台',
    kind: 'loadout',
    color: '#223847',
    accent: '#55e9ed',
    text: '連接 BORDER 研發部校正核心，即時調整主手與副手觸發器配置。',
  });

  // --- 2B. North Wall: Prototype Trigger Glass Display Cases, Adjustment Racks & Engineering Workstations ---
  const caseGlassMat = mat('#bcebf2', {
    transparent: true,
    opacity: 0.22,
    doubleSide: true,
    roughness: 0.14,
    metalness: 0.2,
  });
  const displaySpecs = [
    { x: 13.5, type: 'attacker', accent: '#55e9ed' },
    { x: 20.5, type: 'gunner', accent: '#b9e84a' },
    { x: 27.5, type: 'sniper', accent: '#6fa6ff' },
  ];
  for (const spec of displaySpecs) {
    // Wall-mounted metallic display case housing (z = -17.05)
    box(spec.x, 1.05, -17.08, 4.8, 2.75, 0.72, '#243542', { solid: true, roughness: 0.46, metalness: 0.46 });
    box(spec.x, 0, -17.08, 4.6, 1.05, 0.64, '#b8ccca', { solid: true, roughness: 0.52, metalness: 0.22 });
    // Blueprint schematic backing plane (cleanly offset in front of cabinet rear)
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(4.42, 2.2), blueprintMat);
    bp.position.set(spec.x, 2.42, -16.92);
    root.add(bp);
    // Illuminated interior top bar
    box(spec.x, 3.62, -16.84, 4.3, 0.06, 0.16, spec.accent, { basic: true });

    // 3D Prototype Trigger holder & weapon mockups mounted on brackets inside case (z = -16.76)
    if (spec.type === 'attacker') {
      // Kogetsu katana prototype + Scorpion emitter holder
      box(spec.x - 0.2, 2.72, -16.76, 2.65, 0.08, 0.08, '#d4e2e8', { metalness: 0.7, roughness: 0.25 });
      box(spec.x - 1.38, 2.72, -16.76, 0.52, 0.12, 0.12, '#1d2d3a');
      box(spec.x + 0.15, 2.02, -16.76, 1.55, 0.1, 0.06, '#55e9ed', { basic: true });
      box(spec.x - 0.85, 1.98, -16.76, 0.46, 0.18, 0.14, '#364a59', { metalness: 0.55 });
    } else if (spec.type === 'gunner') {
      // Assault rifle Asteroid mockup + twin handgun trigger frames
      box(spec.x - 0.15, 2.66, -16.76, 2.15, 0.26, 0.14, '#394b59', { metalness: 0.55, roughness: 0.38 });
      box(spec.x + 0.72, 2.72, -16.76, 0.82, 0.08, 0.08, '#95a8b5', { metalness: 0.72 });
      box(spec.x - 0.65, 1.92, -16.76, 0.62, 0.18, 0.1, '#4b6170');
      box(spec.x + 0.65, 1.92, -16.76, 0.62, 0.18, 0.1, '#4b6170');
      box(spec.x, 1.96, -16.76, 0.24, 0.24, 0.24, '#b9e84a', { basic: true });
    } else {
      // Egret / Lightning / Ibis long-barrel Sniper prototypes
      box(spec.x, 2.86, -16.76, 3.45, 0.1, 0.1, '#cad8e0', { metalness: 0.68, roughness: 0.3 });
      box(spec.x - 0.85, 2.82, -16.76, 0.92, 0.24, 0.14, '#2f4152', { metalness: 0.45 });
      box(spec.x + 0.1, 2.08, -16.76, 2.95, 0.14, 0.12, '#3d5163', { metalness: 0.55 });
      box(spec.x + 0.95, 2.1, -16.76, 1.2, 0.06, 0.06, '#6fa6ff', { basic: true });
    }

    // Front glass pane cleanly offset at z = -16.66 (zero Z-fighting with housing)
    box(spec.x, 1.18, -16.66, 4.52, 2.48, 0.04, caseGlassMat);
  }

  // Trigger Adjustment Racks & Black Trigger Research Station (NE corner of lab)
  for (let i = 0; i < 3; i++) {
    const rx = 33.4 + i * 2.15;
    box(rx, 0, -16.9, 1.72, 2.75, 0.88, '#283945', { solid: true, roughness: 0.48, metalness: 0.45 });
    for (let s = 0; s < 4; s++) {
      box(rx, 0.45 + s * 0.56, -16.43, 1.44, 0.12, 0.06, '#15222b');
      box(rx - 0.52, 0.48 + s * 0.56, -16.39, 0.22, 0.05, 0.03, s % 2 === 0 ? '#b9e84a' : '#55e9ed', { basic: true });
    }
  }
  terminal(36.2, 0, -12.6, -Math.PI / 4, {
    name: '黑觸發器研究解析終端',
    kind: 'briefing',
    color: '#1b2c38',
    accent: '#7fe8f5',
    text:
      '【機密等級 A · 黑觸發器研究檔案】\n' +
      '・風刃（Fujin）：高適性者多選型斬擊黑觸發器，已納入總部機動戰力常備管理。\n' +
      '・遊真之黑觸發器：具多重印記合成機制，三離子輸出結構異於 BORDER 現行規格。\n' +
      '・敵性黑觸發器對策：彙整奧爾加農、阿勒克托爾等近界高威脅構造反制數據。',
  });

  // Multi-Screen Engineering Workstations (2 long benches facing North at z = -10.4)
  for (const [wx, labelIdx] of [
    [14.2, 1],
    [23.2, 2],
  ]) {
    box(wx, 0, -10.4, 5.2, 0.78, 1.18, '#c6d6d6', { solid: true, roughness: 0.5, metalness: 0.2 });
    box(wx, 0.78, -10.4, 5.32, 0.06, 1.24, '#dce9e8', { roughness: 0.42, metalness: 0.25 });
    // Triple monitors facing South (+Z) toward seated engineers
    for (const mx of [-1.65, 0, 1.65]) {
      box(wx + mx, 0.84, -10.74, 0.12, 0.24, 0.1, '#263742');
      box(wx + mx, 1.06, -10.74, 1.26, 0.68, 0.08, '#1a2730', { roughness: 0.42, metalness: 0.5 });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.58), engScreenMat);
      scr.position.set(wx + mx, 1.4, -10.68);
      root.add(scr);
      box(wx + mx, 0.84, -10.16, 0.56, 0.03, 0.22, '#283640');
    }
    // Two engineering swivel chairs per desk facing North (-Z, yaw = Math.PI)
    for (const [ox, cIdx] of [
      [-1.3, 1],
      [1.3, 2],
    ]) {
      seat(wx + ox, 0, -8.85, Math.PI, {
        name: `研發工程師席 #${labelIdx}-${cIdx}`,
        color: '#2c4759',
        backColor: '#1d3240',
        width: 0.66,
        depth: 0.6,
        exitOffset: { x: 0, z: -1.1 },
      });
    }
  }

  // --- 2C. Southwest Lab Zone: Trion Capacitor Banks & Prototype Storage ---
  for (let i = 0; i < 3; i++) {
    const cx = 11.4 + i * 3.2;
    box(cx, 0, 18.45, 2.2, 2.6, 1.15, '#3b4e5c', { solid: true, roughness: 0.48, metalness: 0.46 });
    box(cx, 0.28, 17.85, 1.72, 2.0, 0.06, '#23323d');
    box(cx, 2.34, 17.85, 1.64, 0.08, 0.05, '#55e9ed', { basic: true });
  }
  // Auxiliary calibration bench along SW wall
  box(22.2, 0, 18.3, 4.4, 0.84, 1.2, '#8fa4a0', { solid: true, roughness: 0.45, metalness: 0.4 });
  box(22.2, 0.84, 18.3, 4.5, 0.06, 1.26, '#b8c6c8', { roughness: 0.35, metalness: 0.55 });
  box(21.4, 0.9, 18.3, 0.88, 0.38, 0.56, '#293945');
  box(23.1, 0.9, 18.3, 0.64, 0.28, 0.44, '#394f5c');

  // --- 2D. Southeast Sub-Zone: 黃綠背光研究隔間 (Chartreuse Backlit Research Cubicle, S3E3 Exact Reference) ---
  // Footprint: x in [27.5, 41.0], z in [4.5, 19.0], open 6.2 m walk-in portal along west side (z in [8.2, 14.4])
  const darkBeamMat = mat('#2e363c', { roughness: 0.48, metalness: 0.46 });
  const frostedLimeGlassMat = mat('#d6f772', {
    transparent: true,
    opacity: 0.3,
    doubleSide: true,
    roughness: 0.22,
    metalness: 0.1,
  });

  // Slightly darkened technical deck mat inside cubicle
  box(34.3, 0.006, 11.75, 13.0, 0.012, 14.0, '#343f45', { roughness: 0.72, metalness: 0.22 });

  // Heavy dark-gray structural beams & portal frame separating cubicle from main lab
  // West partition segments leaving wide open entrance z in [8.2, 14.4]
  box(27.5, 0, 6.35, 0.34, RND_H, 3.7, darkBeamMat, { solid: true });
  box(27.5, 0, 16.75, 0.34, RND_H, 4.7, darkBeamMat, { solid: true });
  box(27.5, 3.85, 11.3, 0.44, RND_H - 3.85, 6.3, darkBeamMat, { solid: true });
  // Angled chartreuse backlit accent insert on cubicle entrance bulkhead
  box(27.24, 4.2, 11.3, 0.08, 1.15, 5.6, chartreuseBacklitMat);

  // North cubicle dividing wall (z = 4.5, x in [27.5, 41.2]) with signature ANGLED chartreuse backlit panels
  box(34.35, 0, 4.5, 13.7, RND_H, 0.32, darkBeamMat, { solid: true });
  // Angled translucent chartreuse backlit wall bays leaning inward along the North & East cubicle walls (S3E3)
  for (const ax of [30.4, 34.4, 38.2]) {
    box(ax, 0.35, 4.94, 3.35, 3.9, 0.12, chartreuseBacklitMat, { rotX: 0.11 });
    box(ax, 0.35, 5.08, 3.25, 3.82, 0.04, frostedLimeGlassMat, { rotX: 0.11 });
    box(ax - 1.76, 0, 4.95, 0.22, 4.6, 0.38, darkBeamMat);
  }
  // Angled chartreuse backlit wall along East wall (x = 40.85, z in [6.0, 13.8])
  for (const az of [7.8, 11.4]) {
    box(40.82, 0.35, az, 0.12, 3.9, 3.25, chartreuseBacklitMat, { rotZ: 0.1 });
    box(40.66, 0.35, az, 0.04, 3.82, 3.16, frostedLimeGlassMat, { rotZ: 0.1 });
  }
  // Angled chartreuse backlit wall along South wall (z = 18.85, x in [29.4, 37.8])
  for (const ax of [31.2, 35.0]) {
    box(ax, 0.35, 18.88, 3.35, 3.9, 0.12, chartreuseBacklitMat, { rotX: -0.1 });
    box(ax, 0.35, 18.74, 3.25, 3.82, 0.04, frostedLimeGlassMat, { rotX: -0.1 });
  }

  // Signature S3E3 Oval Recessed Lights on the Right Wall Bay (SE corner panel, x = 40.95, z in [14.2, 18.4])
  box(40.98, 0, 16.3, 0.52, RND_H, 4.4, '#293137', { solid: true, roughness: 0.52, metalness: 0.45 });
  const ovalBezelGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.1, 20);
  const ovalGlowGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 20);
  const ovalBezelMat = mat('#1d2429', { roughness: 0.4, metalness: 0.55 });
  const ovalGlowMat = mat('#f3ffb8', { basic: true });
  for (const oz of [15.1, 16.3, 17.5]) {
    for (const oy of [1.75, 3.15]) {
      const bezel = new THREE.Mesh(ovalBezelGeo, ovalBezelMat);
      bezel.rotation.z = Math.PI / 2;
      bezel.scale.set(1.6, 1, 0.85);
      bezel.position.set(40.68, oy, oz);
      root.add(bezel);
      const lens = new THREE.Mesh(ovalGlowGeo, ovalGlowMat);
      lens.rotation.z = Math.PI / 2;
      lens.scale.set(1.55, 1, 0.8);
      lens.position.set(40.63, oy, oz);
      root.add(lens);
    }
  }

  // Overhead dark-gray structural ceiling beams inside cubicle
  for (const bz of [7.6, 11.4, 15.2]) {
    box(34.3, RND_H - 0.38, bz, 13.4, 0.38, 0.36, darkBeamMat);
  }

  // PointLight #2 (of <= 4): Signature chartreuse ambient glow inside S3E3 cubicle
  const cubicleLight = new THREE.PointLight('#c5e858', 1.15, 18, 1.6);
  cubicleLight.position.set(34.8, 3.7, 11.2);
  scene.add(cubicleLight);

  // Interactive Prototype Trigger Holographic Test Stand + Toggleable Hologram Console
  const rndHoloGroup = buildTriggerHoloTestStand(ctx, 34.6, 11.2);
  terminal(30.4, 0, 11.2, -Math.PI / 2, {
    name: '原型觸發器全息測試控台',
    kind: 'hologram',
    projection: rndHoloGroup,
    color: '#253138',
    accent: '#c5e858',
    text: '切換原型觸發器三離子構造全息測試投影（支援核心共振模擬）。',
  });

  // Cubicle Diagnostic Console Desk & Seats along South Wall
  box(34.2, 0, 17.55, 5.4, 0.78, 1.05, '#2b363d', { solid: true, roughness: 0.48, metalness: 0.44 });
  for (const mx of [32.4, 34.2, 36.0]) {
    box(mx, 0.78, 17.8, 1.24, 0.66, 0.08, '#172229');
    const cScr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.56), engScreenMat);
    cScr.position.set(mx, 1.12, 17.74);
    cScr.rotation.y = Math.PI;
    root.add(cScr);
  }
  seat(33.2, 0, 16.05, 0, {
    name: '研究隔間診斷席 #1',
    color: '#2b3f4a',
    backColor: '#1d2c36',
    width: 0.66,
    depth: 0.6,
    exitOffset: { x: 0, z: -1.1 },
  });
  seat(35.2, 0, 16.05, 0, {
    name: '研究隔間診斷席 #2',
    color: '#2b3f4a',
    backColor: '#1d2c36',
    width: 0.66,
    depth: 0.6,
    exitOffset: { x: 0, z: -1.1 },
  });

  // =========================================================================
  // 3. WEST WING — 近界民訊問室＆單面鏡觀察記錄室
  //    Main Interrogation Chamber: x in [-26.5, -7.5], z in [-15.5, 2.5], H = 4.8 m
  //    One-Way Mirror Observation Room: x in [-26.5, -7.5], z in [2.5, 16.5], H = 4.6 m
  //    Faithful to S1E64 & S2E8 (olive-gray branching armor walls, navy/silver high-back chair)
  // =========================================================================
  const INT_H = 4.8;
  const OBS_H = 4.6;

  // --- 3A. Main Interrogation Chamber (x in [-26.5, -7.5], z in [-15.5, 2.5]) ---
  box(-17.0, -0.25, -6.5, 19.0, 0.25, 18.0, darkFloorMat, { solid: true });
  box(-17.0, INT_H, -6.5, 19.0, 0.35, 18.0, '#2c3438', { solid: true, roughness: 0.82 });

  // Outer Armor Walls (matte olive-gray #78827a with diagonal/hexagonal branching seams)
  box(-17.0, 0, -15.68, 19.36, INT_H, 0.36, interrogationWallMat, { solid: true }); // North
  box(-26.68, 0, -6.5, 0.36, INT_H, 18.0, interrogationWallMat, { solid: true }); // West
  // East wall facing inside Interrogation Chamber (x = -7.72, cleanly around Door W2 z in [-7.6, -4.4])
  box(-7.72, 0, -11.55, 0.06, INT_H, 7.9, interrogationWallMat);
  box(-7.72, 0, -0.95, 0.06, INT_H, 6.9, interrogationWallMat);
  box(-7.72, 3.25, -6.0, 0.06, INT_H - 3.25, 3.3, interrogationWallMat);

  // Dark beveled structural corner columns & ceiling ribs (oppressive armored geometry)
  const armorFrameMat = mat('#363f3b', { roughness: 0.56, metalness: 0.42 });
  for (const [px, pz] of [
    [-26.22, -15.22],
    [-8.02, -15.22],
    [-26.22, 2.18],
    [-8.02, 2.18],
  ]) {
    box(px, 0, pz, 0.56, INT_H, 0.56, armorFrameMat, { solid: true });
  }
  for (const rx of [-22.5, -17.0, -11.5]) {
    box(rx, INT_H - 0.28, -6.5, 0.36, 0.28, 17.6, '#232b2e', { roughness: 0.62, metalness: 0.35 });
  }
  // Low-key dim perimeter security ceiling strips
  box(-24.6, INT_H - 0.08, -6.5, 0.16, 0.05, 14.0, '#6e90a3', { basic: true });
  box(-9.4, INT_H - 0.08, -6.5, 0.16, 0.05, 14.0, '#6e90a3', { basic: true });

  // Overhead Focused Spotlight Housing & Volumetric Cold Blue-Gray Light Cone over Table
  const spotX = -17.0;
  const spotZ = -6.0;
  box(spotX, INT_H - 0.48, spotZ, 1.45, 0.48, 2.2, '#1f282c', { roughness: 0.45, metalness: 0.55 });
  box(spotX, INT_H - 0.52, spotZ, 1.15, 0.06, 1.86, '#cde8f7', { basic: true });
  const spotCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 3.85, 3.85, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#a8d1e8',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  spotCone.position.set(spotX, 2.35, spotZ);
  root.add(spotCone);

  // PointLight #3 (of <= 4): Cold focused interrogation spotlight
  const interrogationSpotLight = new THREE.PointLight('#a8cee0', 1.45, 16, 1.8);
  interrogationSpotLight.position.set(spotX, 3.85, spotZ);
  scene.add(interrogationSpotLight);

  // Central Heavy Steel Interrogation Table (x = -17.0, z = -6.0; oriented N-S for side-profile observation!)
  box(spotX, 0, spotZ - 1.15, 1.12, 0.74, 0.24, '#242c30', { solid: true, metalness: 0.55, roughness: 0.42 });
  box(spotX, 0, spotZ + 1.15, 1.12, 0.74, 0.24, '#242c30', { solid: true, metalness: 0.55, roughness: 0.42 });
  box(spotX, 0.36, spotZ, 0.34, 0.22, 2.2, '#1d2428', { metalness: 0.52, roughness: 0.46 });
  box(spotX, 0.74, spotZ, 1.66, 0.1, 3.46, '#4c5659', { solid: true, roughness: 0.38, metalness: 0.58 });
  box(spotX, 0.84, spotZ, 1.54, 0.02, 3.34, '#5a666a', { roughness: 0.36, metalness: 0.52 });
  // Table props: restraint anchor bar, metal dossier folder, voice pickup unit & tumblers
  box(spotX - 0.62, 0.86, spotZ, 0.08, 0.06, 0.78, '#262f34', { metalness: 0.65 });
  box(spotX + 0.18, 0.86, spotZ - 0.55, 0.46, 0.03, 0.34, '#c7ccd0');
  box(spotX + 0.05, 0.86, spotZ + 0.42, 0.24, 0.06, 0.18, '#1b242a');
  box(spotX + 0.05, 0.92, spotZ + 0.42, 0.14, 0.015, 0.04, '#58c7db', { basic: true });

  // Iconic Futuristic High-Back Ergonomic Interrogation Chair (West side of table, facing East +X)
  buildHyuseInterrogationChair(ctx, -19.25, -6.0);

  // Two Interrogator Chairs (East side of table, facing West -X toward Hyuse's chair)
  seat(-14.75, 0, -6.95, -Math.PI / 2, {
    name: '訊問官座席 #1',
    color: '#2e3c45',
    backColor: '#1f2a30',
    width: 0.68,
    depth: 0.6,
    exitOffset: { x: 0, z: -1.1 },
  });
  seat(-14.75, 0, -5.05, -Math.PI / 2, {
    name: '訊問官座席 #2',
    color: '#2e3c45',
    backColor: '#1f2a30',
    width: 0.68,
    depth: 0.6,
    exitOffset: { x: 0, z: -1.1 },
  });

  // Interrogation Dossier & Recording Console along North wall
  terminal(-12.6, 0, -14.2, 0, {
    name: '近界民訊問檔案與供述紀錄終端',
    kind: 'briefing',
    color: '#253136',
    accent: '#e07a5f',
    text:
      '【BORDER 保安局 · 近界民訊問紀錄 12-W1】\n' +
      '・對象編號：N-04（阿夫特克拉特爾殘留近界民「修斯」）\n' +
      '・訊問重點：阿夫特克拉特爾主力觸發器情報、遠征艦隊配置與近界民三離子結構。\n' +
      '・安全協議：本室配備防彈裝甲壁板、三離子抑制栓與南側單面鏡即時錄音監控。',
  });

  // Corner overhead security camera housing facing interrogation table
  box(-25.4, 4.15, -14.6, 0.28, 0.22, 0.46, '#232c30', { rotY: -0.72, rotX: 0.35 });
  box(-25.25, 4.12, -14.42, 0.08, 0.08, 0.06, '#e04848', { basic: true });

  // --- 3B. Shared Partition Wall & Wide One-Way Mirror Observation Window (z = 2.5) ---
  // Spans x in [-26.5, -7.5]. Window aperture: x in [-22.5, -11.5] (11.0 m wide), y in [0.95, 3.35]
  box(-24.5, 0, 2.5, 4.0, INT_H, 0.36, armorFrameMat, { solid: true });
  box(-9.5, 0, 2.5, 4.0, INT_H, 0.36, armorFrameMat, { solid: true });
  box(-17.0, 0, 2.5, 11.0, 0.95, 0.36, armorFrameMat, { solid: true });
  box(-17.0, 3.35, 2.5, 11.0, INT_H - 3.35, 0.36, armorFrameMat, { solid: true });
  // Window sill & header dark steel frame
  box(-17.0, 0.92, 2.5, 11.2, 0.08, 0.46, '#232c30', { roughness: 0.42, metalness: 0.55 });
  box(-17.0, 3.32, 2.5, 11.2, 0.08, 0.46, '#232c30', { roughness: 0.42, metalness: 0.55 });
  // Structural vertical mullions across the 11 m window (clear of center sightline)
  for (const mx of [-22.46, -19.75, -14.25, -11.54]) {
    box(mx, 0.96, 2.5, 0.14, 2.38, 0.22, '#1f282d', { roughness: 0.45, metalness: 0.55 });
  }
  // Wide Tinted One-Way Observation Glass (semi-transparent opacity: 0.35 + SOLID collider!)
  const oneWayGlassMat = mat('#1a3342', {
    transparent: true,
    opacity: 0.35,
    doubleSide: true,
    roughness: 0.1,
    metalness: 0.52,
  });
  box(-17.0, 0.98, 2.5, 10.86, 2.34, 0.08, oneWayGlassMat, { solid: true });

  // --- 3C. Adjacent One-Way Mirror Observation & Recording Room (x in [-26.5, -7.5], z in [2.5, 16.5]) ---
  box(-17.0, -0.25, 9.5, 19.0, 0.25, 14.0, obsFloorMat, { solid: true });
  box(-17.0, OBS_H, 9.5, 19.0, 0.35, 14.0, '#1c2429', { solid: true, roughness: 0.85 });

  // Darkened perimeter walls of Observation Room
  box(-17.0, 0, 16.68, 19.36, OBS_H, 0.36, obsWallMat, { solid: true }); // South
  box(-26.68, 0, 9.5, 0.36, OBS_H, 14.0, obsWallMat, { solid: true }); // West
  // East wall facing inside Observation Room (x = -7.72, around Door W1 z in [7.4, 10.6])
  box(-7.72, 0, 4.95, 0.06, OBS_H, 4.9, obsWallMat);
  box(-7.72, 0, 13.55, 0.06, OBS_H, 5.9, obsWallMat);
  box(-7.72, 3.25, 9.0, 0.06, OBS_H - 3.25, 3.3, obsWallMat);

  // Subtle dim blue cove strips in Observation Room ceiling so room stays darkened
  box(-17.0, OBS_H - 0.08, 13.2, 12.0, 0.05, 0.14, '#4b7e99', { basic: true });

  // PointLight #4 (of <= 4): Low-key cold blue observation desk light
  const obsLight = new THREE.PointLight('#5d94b0', 0.9, 14, 1.8);
  obsLight.position.set(-17.0, 3.0, 5.2);
  scene.add(obsLight);

  // Red Blinking REC Indicator mounted prominently above the Observation Window (facing South +Z)
  box(-12.2, 3.68, 2.74, 2.25, 0.56, 0.14, '#141c21', { roughness: 0.45, metalness: 0.5 });
  const recLampMat = new THREE.MeshBasicMaterial({ color: '#ff3038', toneMapped: false });
  const recLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), recLampMat);
  recLamp.position.set(-12.92, 3.96, 2.84);
  root.add(recLamp);
  box(-11.95, 3.92, 2.845, 1.24, 0.12, 0.03, recLampMat);

  // Overhead Waveform / Voice-Stress Telemetry Monitor above center of Observation Window
  box(-17.4, 3.52, 2.74, 4.6, 0.92, 0.14, '#131d24', { roughness: 0.45, metalness: 0.48 });
  const topObsScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.36, 0.74), voiceScreenMat);
  topObsScreen.position.set(-17.4, 3.98, 2.84);
  root.add(topObsScreen);

  // Long Audio Monitoring & Recording Desk facing North (-Z) right below the One-Way Mirror
  box(-17.0, 0, 4.65, 8.8, 0.78, 1.12, '#1f282e', { solid: true, roughness: 0.5, metalness: 0.44 });
  box(-17.0, 0.78, 4.65, 8.92, 0.06, 1.18, '#2d3940', { roughness: 0.42, metalness: 0.46 });
  // Low-profile angled waveform / voice-stress recording screens (kept low so glass sightline stays clear!)
  for (const sx of [-19.8, -17.0, -14.2]) {
    box(sx, 0.84, 4.3, 1.95, 0.44, 0.08, '#141e24', { rotX: -0.42 });
    const dScr = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.36), voiceScreenMat);
    dScr.position.set(sx, 1.084, 4.355);
    dScr.rotation.x = -0.42;
    root.add(dScr);
  }
  // Audio mixing console fader bank + blinking desktop REC LED
  box(-17.0, 0.84, 4.92, 2.6, 0.05, 0.36, '#182127');
  for (let i = 0; i < 6; i++) {
    box(-18.0 + i * 0.4, 0.89, 4.92, 0.06, 0.04, 0.16, i % 2 === 0 ? '#5bcce0' : '#b9e84a', { basic: true });
  }
  const deskRecLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), recLampMat);
  deskRecLed.position.set(-15.35, 0.88, 4.92);
  root.add(deskRecLed);

  // Animate red blinking REC indicator (wall indicator + desktop LED)
  updaters.push((_dt, elapsed) => {
    const blinkOn = Math.sin(elapsed * 4.2) > -0.15;
    if (blinkOn) {
      recLampMat.color.setHex(0xff3038);
    } else {
      recLampMat.color.setHex(0x3a1216);
    }
  });

  // 3 Observation Seats facing North (-Z, yaw = Math.PI) toward desk & one-way observation window
  [-19.6, -17.0, -14.4].forEach((sx, idx) => {
    seat(sx, 0, 6.25, Math.PI, {
      name: `單面鏡觀察記錄席 #${idx + 1}`,
      color: '#253540',
      backColor: '#18242c',
      width: 0.68,
      depth: 0.6,
      exitOffset: { x: 0, z: -1.15 },
    });
  });

  // Audio Archive & Surveillance Server Racks along West Wall of Observation Room
  for (let i = 0; i < 4; i++) {
    const rz = 5.4 + i * 2.4;
    box(-25.85, 0, rz, 1.02, 2.8, 1.75, '#1d262b', { solid: true, roughness: 0.5, metalness: 0.45 });
    for (let led = 0; led < 3; led++) {
      box(-25.31, 1.0 + led * 0.55, rz - 0.4, 0.04, 0.06, 0.28, led === 0 ? '#55e9ed' : '#b9e84a', { basic: true });
    }
  }

  // Interactive Surveillance Log Terminal along South Wall of Observation Room (facing North -Z)
  terminal(-12.2, 0, 15.0, Math.PI, {
    name: '觀察室錄音與聲紋監控紀錄終端',
    kind: 'briefing',
    color: '#1b2830',
    accent: '#6cb4d4',
    text:
      '【12-W2 單面鏡觀察記錄室 · 監控紀錄】\n' +
      '・單面防彈隔音鏡：北側主訊問室無法透視本室，內部保持低照度冷光照明。\n' +
      '・聲紋壓力分析：即時記錄訊問對話波形、心率變化與三離子波動異常點。\n' +
      '・同步歸檔：所有錄音與影像檔案均加密上傳至 57F 司令本部保安資料庫。',
  });

  // =========================================================================
  // 4. MAP ZONES & FINALIZE
  // =========================================================================
  addZone(-7.5, 7.5, -18, 22, '12F 研發訊問走廊', '#2f4b5e');
  addZone(7.5, 41.5, -17.5, 19.5, '觸發器研究開發室', '#4b7385');
  addZone(27.5, 41.0, 4.5, 19.0, '黃綠背光研究隔間', '#7b9938');
  addZone(-26.5, -7.5, -15.5, 2.5, '近界民訊問室', '#5a665e');
  addZone(-26.5, -7.5, 2.5, 16.5, '單面鏡觀察記錄室', '#2c4452');

  const mapBounds = { xMin: -28.5, xMax: 43.5, zMin: -20, zMax: 28 };

  return ctx.finalize({
    spawn: elev.outside,
    mapBounds,
    extras: {
      elevatorSpawn: elev.spawn,
      elevatorOutside: elev.outside,
    },
  });
}
