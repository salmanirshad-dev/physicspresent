import {
  PALETTE,
  createOpticalBench,
  createMirrorAssembly,
  createVolumetricBeam,
  createLuminousOrb,
  createPhotonPacket3D,
  addStudioLighting
} from '../engine3d.js';

/**
 * Slides 8 – 10:
 *  - Slide 8: Population Inversion Lab (3D Gain Chamber + 3D Extruded N1/N2 Bar Columns + Avalanche)
 *  - Slide 9: Optical Resonator (3D Fabry-Pérot Cavity, Standing Wave Ribbon & Nodal Rings)
 *  - Slide 10: Complete Laser Action Cycle (Panoramic 4-Stage 3D Laser Bench Simulator)
 */

// ============================================================================
// SLIDE 8: POPULATION INVERSION LAB (3D CHAMBER + 3D BAR COLUMNS)
// ============================================================================
export function buildSlide8Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.75, 6.7);
  const target = new THREE.Vector3(0.2, 0.0, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(11, 5.2, -1.7));

  const state = { scheme: '3level', pump: 32, photons: [], flashTimer: 0, flashMsg: '' };
  const hudEl = document.getElementById('hud-s8');

  // --- LEFT: 3D OPTICAL GAIN CHAMBER ---
  const chamberGroup = new THREE.Group();
  chamberGroup.position.x = -1.25;
  scene.add(chamberGroup);

  const yUp = 0.92;
  const yLow = -0.92;
  const shelfGeo = new THREE.BoxGeometry(4.4, 0.08, 1.8);
  const upperShelf = new THREE.Mesh(shelfGeo, mats.rubyCrystal);
  upperShelf.position.y = yUp;
  chamberGroup.add(upperShelf);

  const lowerShelf = new THREE.Mesh(shelfGeo, mats.glassShelfCyan);
  lowerShelf.position.y = yLow;
  chamberGroup.add(lowerShelf);

  // 24 Glowing 3D Atoms inside Chamber
  const atoms = Array.from({ length: 24 }, (_, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const orb = createLuminousOrb(0.10, PALETTE.cyan);
    orb.position.set(-1.75 + col * 0.7, yLow + 0.18, -0.54 + row * 0.36);
    orb.userData = { isUpper: false };
    chamberGroup.add(orb);
    return orb;
  });

  // --- RIGHT: 3D EXTRUDED POPULATION BAR COLUMNS (N1 vs N2) ---
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(2.45, -1.52, 0);
  scene.add(gaugeGroup);

  // Glass pedestal base for gauges
  const gaugeBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.5), mats.anodizedBlack);
  gaugeGroup.add(gaugeBase);

  const barGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.0, 32);
  barGeo.translate(0, 0.5, 0); // Pivot from bottom!

  const barLowerMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.cyan,
    emissive: 0x075985,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const barLower = new THREE.Mesh(barGeo, barLowerMat);
  barLower.position.set(-0.55, 0.08, 0);
  barLower.castShadow = true;
  gaugeGroup.add(barLower);

  const barUpperMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.crimson,
    emissive: 0x881337,
    emissiveIntensity: 0.75,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const barUpper = new THREE.Mesh(barGeo, barUpperMat);
  barUpper.position.set(0.55, 0.08, 0);
  barUpper.castShadow = true;
  gaugeGroup.add(barUpper);

  // Wire Controls
  const schemeBtns = document.querySelectorAll('#s8-scheme-group .pill-btn');
  const slider = document.getElementById('s8-pump-slider');
  const valEl = document.getElementById('s8-pump-val');
  const badge = document.getElementById('s8-status-badge');
  const badgeTxt = document.getElementById('s8-status-text');

  function computeInversion() {
    const threshold = state.scheme === '3level' ? 52 : 18;
    const nUpper = state.scheme === '3level'
      ? Math.round((state.pump / 100) * atoms.length)
      : Math.min(atoms.length - 1, Math.round((state.pump / 100) * atoms.length * 0.9));
    const nLower = state.scheme === '3level'
      ? atoms.length - nUpper
      : Math.max(1, Math.round(atoms.length * 0.12));

    atoms.forEach((a, i) => { a.userData.isUpper = i < nUpper; });

    const inverted = state.pump >= threshold;
    if (badge && badgeTxt) {
      badge.classList.toggle('inv-state', inverted);
      badge.classList.toggle('eq-state', !inverted);
      badgeTxt.textContent = inverted
        ? `POPULATION INVERSION ACHIEVED (${state.scheme === '3level' ? 'N₂ > N₁' : 'N₃ > N₂'})`
        : `THERMAL EQUILIBRIUM (${state.scheme === '3level' ? 'N₁ > N₂' : 'BELOW THRESHOLD'})`;
    }
    return { inverted, nUpper, nLower };
  }

  schemeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.scheme = b.dataset.scheme;
      schemeBtns.forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      computeInversion();
    });
  });

  slider.addEventListener('input', () => {
    state.pump = Number(slider.value);
    valEl.textContent = state.pump + '%';
    computeInversion();
  });

  document.getElementById('s8-fire-btn').addEventListener('click', () => {
    const pMesh = createPhotonPacket3D(PALETTE.crimson, 0.95, 0.09, 2.5);
    pMesh.position.set(-2.35, 0.2, 0);
    chamberGroup.add(pMesh);
    state.photons.push({ mesh: pMesh, vx: 3.4, cloned: false });
  });

  computeInversion();

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      const { inverted, nUpper, nLower } = computeInversion();

      // Smoothly move atoms between E1 and E2
      atoms.forEach((a) => {
        const ty = a.userData.isUpper ? yUp + 0.18 : yLow + 0.18;
        a.position.y += (ty - a.position.y) * Math.min(1, dt * 6);
        a.userData.setColor(a.userData.isUpper ? PALETTE.crimson : PALETTE.cyan);
      });

      // Animate 3D Bar Heights
      const targetHLow = Math.max(0.15, (nLower / atoms.length) * 2.65);
      const targetHUp = Math.max(0.15, (nUpper / atoms.length) * 2.65);
      barLower.scale.y += (targetHLow - barLower.scale.y) * Math.min(1, dt * 7);
      barUpper.scale.y += (targetHUp - barUpper.scale.y) * Math.min(1, dt * 7);

      const upperCol = inverted ? PALETTE.emerald : PALETTE.crimson;
      barUpperMat.color.set(upperCol);
      barUpperMat.emissive.set(inverted ? 0x065f46 : 0x881337);

      // Update Trigger Photons & Stimulated Avalanche
      for (let i = state.photons.length - 1; i >= 0; i--) {
        const ph = state.photons[i];
        ph.mesh.position.x += ph.vx * dt;

        if (!ph.cloned && ph.mesh.position.x > -0.35) {
          ph.cloned = true;
          if (!inverted) {
            // Absorbed!
            chamberGroup.remove(ph.mesh);
            state.photons.splice(i, 1);
            state.flashMsg = 'PHOTON ABSORBED (N₁ > N₂) — RAISE PUMPING POWER!';
            state.flashTimer = 2.2;
            continue;
          } else {
            // Stimulated 3D Avalanche!
            state.flashMsg = 'STIMULATED PHOTON AVALANCHE! (NET OPTICAL GAIN)';
            state.flashTimer = 2.4;
            [[-0.35, 0.25], [0.35, -0.25], [0.22, 0.45], [-0.22, -0.45]].forEach(([dy, dz]) => {
              const clone = createPhotonPacket3D(PALETTE.crimson, 0.95, 0.09, 2.5);
              clone.position.set(ph.mesh.position.x + 0.15, ph.mesh.position.y + dy, dz);
              chamberGroup.add(clone);
              state.photons.push({ mesh: clone, vx: 3.9, cloned: true });
            });
          }
        }

        if (ph.mesh.position.x > 2.45) {
          chamberGroup.remove(ph.mesh);
          state.photons.splice(i, 1);
        }
      }

      if (state.flashTimer > 0) {
        state.flashTimer -= dt;
        if (hudEl) hudEl.textContent = state.flashMsg;
      } else if (hudEl) {
        const l1 = state.scheme === '3level' ? 'N₁' : 'N₂';
        const l2 = state.scheme === '3level' ? 'N₂' : 'N₃';
        hudEl.textContent = `${l1} = ${nLower}  •  ${l2} = ${nUpper}  •  ${inverted ? 'INVERSION READY' : 'ABSORPTION REGIME'}`;
      }
    }
  };
}

// ============================================================================
// SLIDE 9: OPTICAL RESONATOR (3D FABRY-PÉROT CAVITY & STANDING WAVES)
// ============================================================================
export function buildSlide9Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
  camera.position.set(0.6, 1.8, 6.6);
  const target = new THREE.Vector3(0.3, -0.1, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(11.5, 5.2, -1.65));

  const m1X = -2.65;
  const m2X = 1.95;
  const cavLen = m2X - m1X;

  // Dual Stainless Optical Rails
  const railGeo = new THREE.CylinderGeometry(0.045, 0.045, 7.6, 20);
  railGeo.rotateZ(Math.PI / 2);
  [-0.72, 0.72].forEach((rz) => {
    const r = new THREE.Mesh(railGeo, mats.stainlessSteel);
    r.position.set(0, -1.32, rz);
    scene.add(r);
  });

  // Kinematic Mirror Assemblies M1 (100%) and M2 (~95%)
  const m1 = createMirrorAssembly({ radius: 0.85, isPartial: false, benchY: -1.65, mats });
  m1.position.x = m1X;
  scene.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.85, isPartial: true, benchY: -1.65, mats });
  m2.position.x = m2X;
  scene.add(m2);

  // Dynamic 3D Standing Wave Ribbon (Mesh + Glow)
  const waveSegs = 120;
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((waveSegs + 1) * 3), 3));
  const waveLine = new THREE.Line(
    waveGeo,
    new THREE.LineBasicMaterial({ color: PALETTE.crimson })
  );
  scene.add(waveLine);

  // Second orthogonal standing wave plane for rich 3D visual volume
  const waveGeoZ = new THREE.BufferGeometry();
  waveGeoZ.setAttribute('position', new THREE.BufferAttribute(new Float32Array((waveSegs + 1) * 3), 3));
  const waveLineZ = new THREE.Line(
    waveGeoZ,
    new THREE.LineBasicMaterial({ color: 0xff6b88, transparent: true, opacity: 0.75 })
  );
  scene.add(waveLineZ);

  // Nodal Emerald Rings along the Optical Axis
  const nodesGroup = new THREE.Group();
  scene.add(nodesGroup);

  // Axial Bouncing 3D Photons
  const axialPhotons = Array.from({ length: 12 }, (_, i) => {
    const p = createLuminousOrb(0.055, PALETTE.crimson);
    p.position.set(m1X + Math.random() * cavLen, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45);
    p.userData = { dir: i % 2 === 0 ? 1 : -1, speed: 3.2 + Math.random() * 1.2 };
    scene.add(p);
    return p;
  });

  // Off-Axis Stray Amber Photons Escaping Out the Sides
  const strayPhotons = Array.from({ length: 6 }, () => {
    const s = createLuminousOrb(0.05, PALETTE.amber);
    s.userData = {
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.8),
      vz: (Math.random() - 0.5) * 1.1
    };
    s.position.set(m1X + 0.8 + Math.random() * (cavLen - 1.6), 0, 0);
    scene.add(s);
    return s;
  });

  // Blazing Coherent Output Beam Exiting M2
  const outBeam = createVolumetricBeam({ length: 4.5, radius: 0.085, color: PALETTE.crimson });
  outBeam.position.set(m2X + 2.25, 0, 0);
  scene.add(outBeam);

  const state = { m: 6, showWave: true };
  const hudEl = document.getElementById('hud-s9');
  const slider = document.getElementById('s9-mode-slider');
  const valEl = document.getElementById('s9-mode-val');
  const waveBtn = document.getElementById('s9-wave-toggle');

  function rebuildNodes() {
    while (nodesGroup.children.length) nodesGroup.remove(nodesGroup.children[0]);
    const ringMat = new THREE.MeshStandardMaterial({
      color: PALETTE.emerald,
      emissive: PALETTE.emerald,
      emissiveIntensity: 1.5
    });
    for (let k = 0; k <= state.m; k++) {
      const nx = m1X + (k / state.m) * cavLen;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 12, 24), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = nx;
      nodesGroup.add(ring);
    }
    if (hudEl) {
      hudEl.textContent = `RESONANCE: L = ${state.m}(λ/2)  •  ${state.m + 1} NODES  •  ν = ${state.m}(c/2L)`;
    }
  }

  slider.addEventListener('input', () => {
    state.m = Number(slider.value);
    valEl.textContent = 'm = ' + state.m;
    rebuildNodes();
  });

  waveBtn.addEventListener('click', () => {
    state.showWave = !state.showWave;
    waveBtn.textContent = state.showWave ? 'Standing Wave: ON' : 'Standing Wave: OFF';
    waveBtn.classList.toggle('primary', state.showWave);
    waveLine.visible = state.showWave;
    waveLineZ.visible = state.showWave;
    nodesGroup.visible = state.showWave;
  });

  rebuildNodes();

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      outBeam.userData.update(t, 1.1);

      // Update 3D Standing Wave
      if (state.showWave) {
        const osc = Math.cos(t * 7.5);
        const amp = 0.56;
        const pY = waveGeo.attributes.position.array;
        const pZ = waveGeoZ.attributes.position.array;
        for (let i = 0; i <= waveSegs; i++) {
          const u = i / waveSegs;
          const x = m1X + u * cavLen;
          const val = Math.sin(u * Math.PI * state.m) * amp * osc;
          pY[i * 3] = x; pY[i * 3 + 1] = val; pY[i * 3 + 2] = 0;
          pZ[i * 3] = x; pZ[i * 3 + 1] = 0; pZ[i * 3 + 2] = val * 0.7;
        }
        waveGeo.attributes.position.needsUpdate = true;
        waveGeoZ.attributes.position.needsUpdate = true;
      }

      // Axial photons bounce repeatedly
      axialPhotons.forEach((ap) => {
        ap.position.x += ap.userData.dir * ap.userData.speed * dt;
        if (ap.position.x > m2X - 0.12) { ap.position.x = m2X - 0.12; ap.userData.dir = -1; }
        if (ap.position.x < m1X + 0.12) { ap.position.x = m1X + 0.12; ap.userData.dir = 1; }
      });

      // Off-axis stray photons escape out the sides
      strayPhotons.forEach((sp) => {
        sp.position.x += sp.userData.vx * dt;
        sp.position.y += sp.userData.vy * dt;
        sp.position.z += sp.userData.vz * dt;
        if (Math.abs(sp.position.y) > 1.75 || Math.abs(sp.position.z) > 1.75) {
          sp.position.set(m1X + 0.8 + Math.random() * (cavLen - 1.6), 0, 0);
        }
      });
    }
  };
}

// ============================================================================
// SLIDE 10: COMPLETE LASER ACTION CYCLE (PANORAMIC 4-STAGE 3D SIMULATOR)
// ============================================================================
export function buildSlide10Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 60);
  camera.position.set(0.6, 1.55, 6.4);
  const target = new THREE.Vector3(0.45, -0.05, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(12, 5.2, -1.55));

  const m1X = -2.75;
  const m2X = 1.65;

  // Twin Top & Bottom Xenon Flashlamp Tubes
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe094,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.0
  });
  [-0.78, 0.78].forEach((ly) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 3.6, 24), lampMat);
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(-0.55, ly, 0);
    scene.add(lamp);
  });

  // Central Active Gain Medium Rod
  const gainMat = mats.rubyCrystal.clone();
  const gainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 40), gainMat);
  gainRod.rotation.z = Math.PI / 2;
  gainRod.position.x = -0.55;
  scene.add(gainRod);

  // Mirrors M1 (100%) and M2 (~95%)
  const m1 = createMirrorAssembly({ radius: 0.72, isPartial: false, benchY: -1.55, mats });
  m1.position.x = m1X;
  scene.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.72, isPartial: true, benchY: -1.55, mats });
  m2.position.x = m2X;
  scene.add(m2);

  // Target Optical Prism on Right catching Final Beam
  const targetPrism = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.85, 3), mats.opticalGlass);
  targetPrism.position.set(4.1, 0, 0);
  scene.add(targetPrism);

  // 22 Internal 3D Active Atoms
  const atoms = Array.from({ length: 22 }, (_, i) => {
    const orb = createLuminousOrb(0.06, PALETTE.crimson);
    orb.position.set(-2.15 + (i % 11) * 0.32, i < 11 ? 0.18 : -0.18, (Math.random() - 0.5) * 0.32);
    orb.userData = { phase: Math.random() * Math.PI * 2 };
    scene.add(orb);
    return orb;
  });

  // Intracavity Standing Wave Line (Stage 4)
  const wSegs = 90;
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((wSegs + 1) * 3), 3));
  const wLine = new THREE.Line(wGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
  scene.add(wLine);

  // Blazing Volumetric Output Beam (Stage 4)
  const outBeam = createVolumetricBeam({ length: 4.5, radius: 0.095, color: PALETTE.crimson });
  outBeam.position.set(m2X + 2.25, 0, 0);
  scene.add(outBeam);

  const state = { stage: 4, continuous: true };
  const hudEl = document.getElementById('hud-s10');
  const stageBtns = document.querySelectorAll('#s10-stage-pills .pill-btn');
  const fireBtn = document.getElementById('s10-fire-toggle');

  const stageLabels = {
    1: 'STAGE 1: EXTERNAL PUMPING EXCITES GROUND ATOMS UPWARD',
    2: 'STAGE 2: ATOMS ACCUMULATE IN METASTABLE RESERVOIR (τ ≈ 10⁻³ s)',
    3: 'STAGE 3: POPULATION INVERSION ACHIEVED (N₂ > N₁) — READY FOR GAIN',
    4: 'STAGE 4: RESONATOR AMPLIFICATION → COHERENT MONOCHROMATIC LASER BEAM'
  };

  function setStage(s) {
    state.stage = s;
    stageBtns.forEach((b) => {
      b.classList.remove('active', 'active-amber', 'active-emerald', 'active-cyan');
      if (Number(b.dataset.stage) === s) {
        b.classList.add(s === 1 ? 'active-amber' : s === 2 ? 'active-emerald' : s === 3 ? 'active-cyan' : 'active');
      }
    });
    if (hudEl) hudEl.textContent = stageLabels[s];
  }

  stageBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.continuous = false;
      fireBtn.textContent = 'Fire Laser: MANUAL';
      fireBtn.classList.remove('primary');
      setStage(Number(b.dataset.stage));
    });
  });

  fireBtn.addEventListener('click', () => {
    state.continuous = !state.continuous;
    fireBtn.textContent = state.continuous ? 'Fire Laser: CONTINUOUS' : 'Fire Laser: MANUAL';
    fireBtn.classList.toggle('primary', state.continuous);
    if (state.continuous) setStage(4);
  });

  setStage(4);

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      targetPrism.rotation.y = t * 0.4;
      lampMat.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(t * 4.2));

      atoms.forEach((a, idx) => {
        let col = PALETTE.cyan;
        if (state.stage === 1) col = idx % 3 === 0 ? PALETTE.amber : PALETTE.cyan;
        else if (state.stage === 2) col = idx % 2 === 0 ? PALETTE.emerald : PALETTE.amber;
        else if (state.stage >= 3) col = idx < 18 ? PALETTE.crimson : PALETTE.emerald;
        a.userData.setColor(col);
        const pulse = state.stage >= 3 ? 0.9 + 0.3 * Math.sin(t * 6 + a.userData.phase) : 0.85;
        a.scale.setScalar(pulse);
      });

      const firing = state.stage === 4;
      outBeam.visible = firing;
      wLine.visible = firing;

      if (firing) {
        outBeam.userData.update(t, 1.15);
        const arr = wGeo.attributes.position.array;
        const osc = Math.cos(t * 9.0);
        for (let i = 0; i <= wSegs; i++) {
          const u = i / wSegs;
          arr[i * 3] = m1X + u * (m2X - m1X);
          arr[i * 3 + 1] = Math.sin(u * Math.PI * 8) * 0.28 * osc;
          arr[i * 3 + 2] = 0;
        }
        wGeo.attributes.position.needsUpdate = true;
      }
    }
  };
}
