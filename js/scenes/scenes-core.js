import {
  PALETTE,
  createOpticalBench,
  createMirrorAssembly,
  createVolumetricBeam,
  createLuminousOrb,
  createPhotonPacket3D,
  addStudioLighting,
  getSoftGlowTexture
} from '../engine3d.js';

/**
 * Slides 1 – 4:
 *  - Slide 1: Full-Bleed Cinematic 3D Optical Bench & Ruby Laser Cavity
 *  - Slide 2: Properties of Laser Light (3D Laser Head vs. 3D Glass Tungsten Bulb)
 *  - Slide 3: Light–Matter Interactions (3D Quantum Energy Manifold & Bohr Atom)
 *  - Slide 4: Main Components of a Laser (3D Interactive Cutaway Ruby Laser Rig)
 */

// ============================================================================
// SLIDE 1: HERO 3D OPTICAL CAVITY & RUBY LASER BENCH
// ============================================================================
export function buildSlide1Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.35, 6.2);
  const target = new THREE.Vector3(0, -0.15, 0);
  const lights = addStudioLighting(scene, isDark);

  const root = new THREE.Group();
  scene.add(root);

  // Precision Optical Breadboard Bench
  root.add(createOpticalBench(12, 6, -1.65));

  // Dual stainless-steel optical guide rails
  const railGeo = new THREE.CylinderGeometry(0.045, 0.045, 7.6, 20);
  railGeo.rotateZ(Math.PI / 2);
  [-0.58, 0.58].forEach((rz) => {
    const rail = new THREE.Mesh(railGeo, mats.stainlessSteel);
    rail.position.set(0, -1.32, rz);
    root.add(rail);
  });

  // Synthetic Ruby Crystal Rod (Cr3+ : Al2O3)
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 2.8, 40),
    mats.rubyCrystal
  );
  rod.rotation.z = Math.PI / 2;
  rod.castShadow = true;
  root.add(rod);

  // Machined Aluminum End-Clamps for the Ruby Rod
  [-1.38, 1.38].forEach((xPos) => {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.05, 16, 36),
      mats.machinedAluminum
    );
    collar.rotation.y = Math.PI / 2;
    collar.position.x = xPos;
    root.add(collar);
  });

  // Helical Quartz Xenon Flashlamp wrapped around Ruby Rod
  const helixPts = [];
  const turns = 5.5;
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const x = -1.25 + u * 2.5;
    const a = u * Math.PI * 2 * turns;
    helixPts.push(new THREE.Vector3(x, Math.cos(a) * 0.56, Math.sin(a) * 0.56));
  }
  const flashMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd175,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    transmission: 0.45,
    clearcoat: 1.0
  });
  const flashCoil = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 140, 0.048, 14, false),
    flashMat
  );
  root.add(flashCoil);

  // Kinematic Mirror Mounts M1 (100%) and M2 (~95%)
  const m1 = createMirrorAssembly({ radius: 0.68, isPartial: false, benchY: -1.65, mats });
  m1.position.x = -2.35;
  root.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.68, isPartial: true, benchY: -1.65, mats });
  m2.position.x = 2.35;
  root.add(m2);

  // Faceted BK7 Optical Glass Prism on the right catching the beam
  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.9, 3),
    mats.opticalGlass
  );
  prism.position.set(3.8, -0.05, 0.12);
  prism.rotation.y = 0.55;
  prism.castShadow = true;
  root.add(prism);

  // Volumetric Crimson Laser Beam slicing through the cavity & prism
  const beam = createVolumetricBeam({ length: 12.5, radius: 0.085, color: PALETTE.crimson });
  beam.position.set(1.2, 0, 0);
  root.add(beam);

  // Illuminated Optical Dust Motes floating in 3D space
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 11;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5.0;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xff6b88,
    size: 0.075,
    map: getSoftGlowTexture(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  root.add(dust);

  // Smooth Mouse Parallax
  let mx = 0, my = 0, smx = 0, smy = 0;
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  return {
    scene,
    camera,
    target,
    lights,
    enableOrbit: false,
    update(dt, t) {
      smx += (mx - smx) * Math.min(1, dt * 3.5);
      smy += (my - smy) * Math.min(1, dt * 3.5);

      camera.position.x = 0.4 + smx * 1.1 + Math.sin(t * 0.25) * 0.35;
      camera.position.y = 1.35 - smy * 0.55 + Math.cos(t * 0.22) * 0.14;
      camera.lookAt(target);

      prism.rotation.y = 0.55 + t * 0.28;
      flashMat.emissiveIntensity = 0.65 + 0.45 * Math.sin(t * 3.2);
      beam.userData.update(t, 1.0);
      lights.fill.intensity = 1.3 + 0.35 * Math.sin(t * 4.0);

      // Drift dust gently along beam
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        arr[i * 3] += dt * 0.22;
        if (arr[i * 3] > 5.5) arr[i * 3] = -5.5;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  };
}

// ============================================================================
// SLIDE 2: PROPERTIES OF LASER LIGHT (3D LASER HEAD VS. 3D TUNGSTEN BULB)
// ============================================================================
export function buildSlide2Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.3, 2.35, 6.6);
  const target = new THREE.Vector3(0, -0.1, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(10.5, 5.2, -1.55));

  const state = { mode: 'laser', prop: 'mono' };
  const hudLabel = document.getElementById('hud-s2');

  // --- LASER TRACK GROUP ---
  const laserGroup = new THREE.Group();
  scene.add(laserGroup);

  // Machined Laser Diode Housing
  const laserBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.38, 1.15, 32),
    mats.anodizedBlack
  );
  laserBody.rotation.z = Math.PI / 2;
  laserBody.position.set(-3.4, 0, 0);
  laserBody.castShadow = true;
  laserGroup.add(laserBody);

  const laserNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.28, 28),
    mats.machinedAluminum
  );
  laserNozzle.rotation.z = Math.PI / 2;
  laserNozzle.position.set(-2.72, 0, 0);
  laserGroup.add(laserNozzle);

  // Pedestal post for Laser Housing
  const laserPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 1.35, 20),
    mats.stainlessSteel
  );
  laserPost.position.set(-3.4, -0.82, 0);
  laserGroup.add(laserPost);

  // Volumetric Coherent Laser Beam
  const laserBeam = createVolumetricBeam({ length: 6.1, radius: 0.095, color: PALETTE.crimson });
  laserBeam.position.set(0.45, 0, 0);
  laserGroup.add(laserBeam);

  // 3 Phase-Locked 3D Sinusoidal Wave Ribbons along the Laser Beam
  const laserWaveLines = [];
  const laserWaveOffsets = [-0.22, 0, 0.22];
  laserWaveOffsets.forEach((zOff) => {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(96 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: PALETTE.crimson, transparent: true, opacity: 0.92 });
    const line = new THREE.Line(geo, mat);
    line.userData = { zOff };
    laserGroup.add(line);
    laserWaveLines.push(line);
  });

  // Coherence Phase-Lock Glass Planes (visible when prop === 'coherence')
  const phasePlanes = new THREE.Group();
  const planeMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.cyan,
    emissive: 0x075985,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.9), planeMat);
    p.rotation.y = Math.PI / 2;
    phasePlanes.add(p);
  }
  laserGroup.add(phasePlanes);

  // Directionality Collimation Rails (visible when prop === 'direction')
  const colliRails = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: PALETTE.emerald,
    emissive: PALETTE.emerald,
    emissiveIntensity: 1.2
  });
  [-0.24, 0.24].forEach((dy) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 6.0, 12), railMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(0.45, dy, 0);
    colliRails.add(r);
  });
  laserGroup.add(colliRails);

  // Detector Target Screen (Brushed Dark Metal Plate)
  const targetPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.2, 2.0),
    mats.anodizedBlack
  );
  targetPlate.position.set(3.55, 0, 0);
  targetPlate.receiveShadow = true;
  laserGroup.add(targetPlate);

  // Intense Focal Spot on Target Screen
  const focalSpot = createLuminousOrb(0.16, PALETTE.crimson);
  focalSpot.position.set(3.45, 0, 0);
  laserGroup.add(focalSpot);

  // --- ORDINARY LIGHT TRACK GROUP (3D TUNGSTEN BULB) ---
  const ordGroup = new THREE.Group();
  scene.add(ordGroup);

  // Brass Edison Screw Base
  const bulbBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.21, 0.42, 24),
    mats.polishedBrass
  );
  bulbBase.rotation.z = Math.PI / 2;
  bulbBase.position.set(-3.75, 0, 0);
  ordGroup.add(bulbBase);

  // Refractive Glass Bulb Envelope
  const bulbGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 32),
    mats.opticalGlass
  );
  bulbGlass.position.set(-3.2, 0, 0);
  ordGroup.add(bulbGlass);

  // Glowing Tungsten Filament Core
  const filament = createLuminousOrb(0.14, PALETTE.amber);
  filament.position.set(-3.2, 0, 0);
  ordGroup.add(filament);

  const bulbPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 1.3, 20),
    mats.stainlessSteel
  );
  bulbPost.position.set(-3.75, -0.85, 0);
  ordGroup.add(bulbPost);

  // Diverging Multi-Wavelength Random-Phase 3D Waves
  const ordSpecs = [
    { color: PALETTE.crimson, ay: 0.22, az: 0.14, freq: 5.5, phase: 0.4 },
    { color: PALETTE.amber, ay: 0.10, az: -0.18, freq: 7.2, phase: 2.1 },
    { color: PALETTE.emerald, ay: -0.02, az: 0.06, freq: 9.0, phase: 3.9 },
    { color: PALETTE.cyan, ay: -0.14, az: -0.12, freq: 10.8, phase: 1.3 },
    { color: PALETTE.cobalt, ay: -0.24, az: 0.16, freq: 12.4, phase: 5.0 }
  ];
  const ordLines = ordSpecs.map((spec) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(84 * 3), 3));
    const mat = new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    line.userData = spec;
    ordGroup.add(line);
    return line;
  });

  // Dim Wide Illumination Glow on Target Screen for Ordinary Light
  const ordTargetPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.2, 2.0),
    mats.anodizedBlack
  );
  ordTargetPlate.position.set(3.55, 0, 0);
  ordGroup.add(ordTargetPlate);

  const wideGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSoftGlowTexture(),
      color: PALETTE.amber,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  wideGlow.scale.set(2.4, 2.4, 1);
  wideGlow.position.set(3.42, 0, 0);
  ordGroup.add(wideGlow);

  // Wire Slide 2 Controls
  const modeBtns = document.querySelectorAll('#s2-mode-group .pill-btn');
  const focusBtns = document.querySelectorAll('#s2-focus-group .pill-btn');
  const propCards = document.querySelectorAll('#s2-prop-cards .feature-item');

  function syncUI() {
    laserGroup.visible = state.mode === 'laser' || state.mode === 'split';
    ordGroup.visible = state.mode === 'ordinary' || state.mode === 'split';

    if (state.mode === 'split') {
      laserGroup.position.set(0, 0, 1.15);
      ordGroup.position.set(0, 0, -1.15);
    } else {
      laserGroup.position.set(0, 0, 0);
      ordGroup.position.set(0, 0, 0);
    }

    phasePlanes.visible = state.prop === 'coherence';
    colliRails.visible = state.prop === 'direction';

    const labels = {
      mono: 'SINGLE WAVELENGTH λ = 632.8 nm (Δλ → 0)',
      coherence: 'PHASE LOCKED WAVEFRONTS (Δφ = 0)',
      direction: 'COLLIMATED BEAM (θ < 1 mrad)',
      intensity: 'EXTREME FOCAL POWER DENSITY (I ∝ |E|²)'
    };
    if (hudLabel) {
      hudLabel.textContent = state.mode === 'ordinary'
        ? 'ORDINARY THERMAL SOURCE • POLYCHROMATIC & DIVERGING'
        : labels[state.prop];
    }
  }

  function setProp(prop) {
    state.prop = prop;
    focusBtns.forEach((b) => b.classList.toggle('active', b.dataset.prop === prop));
    propCards.forEach((c) => {
      c.classList.remove('active-card', 'active-cyan', 'active-emerald', 'active-amber');
      if (c.dataset.prop === prop) {
        const cls = prop === 'coherence' ? 'active-cyan' : prop === 'direction' ? 'active-emerald' : prop === 'intensity' ? 'active-amber' : 'active-card';
        c.classList.add(cls);
      }
    });
    syncUI();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      syncUI();
    });
  });
  focusBtns.forEach((b) => b.addEventListener('click', () => setProp(b.dataset.prop)));
  propCards.forEach((c) => c.addEventListener('click', () => setProp(c.dataset.prop)));
  syncUI();

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      const intensityMult = state.prop === 'intensity' ? 1.55 : 1.0;
      laserBeam.userData.update(t, intensityMult);
      const spotScale = state.prop === 'intensity' ? 1.45 + Math.sin(t * 8) * 0.15 : 1.0;
      focalSpot.scale.setScalar(spotScale);

      // Update phase-locked 3D sine waves
      laserWaveLines.forEach((line) => {
        const arr = line.geometry.attributes.position.array;
        const zOff = line.userData.zOff;
        for (let i = 0; i < 96; i++) {
          const u = i / 95;
          arr[i * 3] = -2.55 + u * 6.0;
          arr[i * 3 + 1] = Math.sin(u * Math.PI * 10 - t * 7.0) * 0.2;
          arr[i * 3 + 2] = zOff;
        }
        line.geometry.attributes.position.needsUpdate = true;
      });

      // Move coherence wavefront planes in lockstep with crests
      if (phasePlanes.visible) {
        const shift = ((t * 7.0) % (Math.PI * 2)) / (Math.PI * 10);
        phasePlanes.children.forEach((pl, idx) => {
          const u = (shift + idx * 0.25) % 1;
          pl.position.set(-2.55 + u * 6.0, 0, 0);
        });
      }

      // Update diverging ordinary waves
      ordLines.forEach((line) => {
        const { ay, az, freq, phase } = line.userData;
        const arr = line.geometry.attributes.position.array;
        for (let i = 0; i < 84; i++) {
          const u = i / 83;
          const dist = u * 6.2;
          arr[i * 3] = -2.75 + dist;
          arr[i * 3 + 1] = Math.tan(ay) * dist * 0.72 + Math.sin(u * Math.PI * freq - t * 6.0 + phase) * 0.14;
          arr[i * 3 + 2] = Math.tan(az) * dist * 0.55;
        }
        line.geometry.attributes.position.needsUpdate = true;
      });
    }
  };
}

// ============================================================================
// SLIDE 3: LIGHT–MATTER INTERACTIONS (3D QUANTUM ENERGY MANIFOLD)
// ============================================================================
export function buildSlide3Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.5, 6.2);
  const target = new THREE.Vector3(0, 0.05, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(9.5, 4.8, -1.75));

  const yE2 = 1.05;
  const yE1 = -0.85;

  // Sculpted Translucent Glass Energy Platforms (E1 & E2)
  const platGeo = new THREE.CylinderGeometry(1.55, 1.62, 0.11, 48);
  const platE1 = new THREE.Mesh(platGeo, mats.glassShelfCyan);
  platE1.position.y = yE1;
  scene.add(platE1);

  const platE2 = new THREE.Mesh(platGeo, mats.rubyCrystal);
  platE2.position.y = yE2;
  scene.add(platE2);

  // Titanium Corner Support Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.75, 16);
  [[-1.35, -0.8], [1.35, -0.8]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(pillarGeo, mats.stainlessSteel);
    col.position.set(px, -0.25, pz);
    scene.add(col);
  });

  // 3D Bohr Atom Assembly (Nucleus + Orbiting Valence Electron + Rings)
  const atomGroup = new THREE.Group();
  scene.add(atomGroup);

  const atomCore = createLuminousOrb(0.24, PALETTE.cyan);
  atomGroup.add(atomCore);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.65
  });
  const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.015, 12, 48), ringMat);
  orbit1.rotation.x = Math.PI / 3;
  atomGroup.add(orbit1);

  const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.015, 12, 48), ringMat);
  orbit2.rotation.y = Math.PI / 3;
  orbit2.rotation.x = -Math.PI / 4;
  atomGroup.add(orbit2);

  // 3D Photon Wavepackets
  const photonIn = createPhotonPacket3D(PALETTE.cyan, 1.25, 0.13, 3);
  scene.add(photonIn);

  const photonClone1 = createPhotonPacket3D(PALETTE.crimson, 1.25, 0.13, 3);
  scene.add(photonClone1);

  const photonClone2 = createPhotonPacket3D(PALETTE.crimson, 1.25, 0.13, 3);
  scene.add(photonClone2);

  const modes = ['absorption', 'spontaneous', 'stimulated'];
  const state = { mode: 'absorption', progress: 0, auto: true, spontYaw: 0.4, spontPitch: 0.35 };
  const hudEl = document.getElementById('hud-s3');

  const pills = document.querySelectorAll('#s3-mode-group .pill-btn');
  const cards = document.querySelectorAll('#s3-cards .feature-item');
  const autoBtn = document.getElementById('s3-auto');

  function setMode(m) {
    state.mode = m;
    state.progress = 0;
    state.spontYaw = (Math.random() - 0.5) * 1.4;
    state.spontPitch = (Math.random() - 0.5) * 1.0;

    pills.forEach((p) => {
      p.classList.remove('active', 'active-cyan', 'active-amber');
      if (p.dataset.qmode === m) {
        p.classList.add(m === 'absorption' ? 'active-cyan' : m === 'spontaneous' ? 'active-amber' : 'active');
      }
    });
    cards.forEach((c) => {
      c.classList.remove('active-card', 'active-cyan', 'active-amber');
      if (c.dataset.qmode === m) {
        c.classList.add(m === 'absorption' ? 'active-cyan' : m === 'spontaneous' ? 'active-amber' : 'active-card');
      }
    });
    if (hudEl) {
      hudEl.textContent = m === 'absorption'
        ? 'ABSORPTION: hν EXCITES ATOM E₁ → E₂'
        : m === 'spontaneous'
          ? 'SPONTANEOUS: RANDOM 3D PHOTON DECAY E₂ → E₁'
          : 'STIMULATED: 1 PHOTON → 2 COHERENT CLONES (2hν)';
    }
  }

  pills.forEach((p) => p.addEventListener('click', () => {
    state.auto = false;
    autoBtn.textContent = 'Auto Cycle: OFF';
    autoBtn.classList.remove('primary');
    setMode(p.dataset.qmode);
  }));
  cards.forEach((c) => c.addEventListener('click', () => {
    state.auto = false;
    autoBtn.textContent = 'Auto Cycle: OFF';
    autoBtn.classList.remove('primary');
    setMode(c.dataset.qmode);
  }));
  document.getElementById('s3-trigger').addEventListener('click', () => {
    state.progress = 0;
    state.spontYaw = (Math.random() - 0.5) * 1.5;
    state.spontPitch = (Math.random() - 0.5) * 1.1;
  });
  autoBtn.addEventListener('click', () => {
    state.auto = !state.auto;
    autoBtn.textContent = state.auto ? 'Auto Cycle: ON' : 'Auto Cycle: OFF';
    autoBtn.classList.toggle('primary', state.auto);
  });

  setMode('absorption');

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      state.progress += dt * 0.34;
      if (state.progress >= 1) {
        state.progress = 0;
        if (state.auto) {
          setMode(modes[(modes.indexOf(state.mode) + 1) % modes.length]);
        } else {
          state.spontYaw = (Math.random() - 0.5) * 1.5;
          state.spontPitch = (Math.random() - 0.5) * 1.1;
        }
      }

      orbit1.rotation.z = t * 2.4;
      orbit2.rotation.z = -t * 2.1;

      const p = state.progress;
      photonIn.visible = false;
      photonClone1.visible = false;
      photonClone2.visible = false;

      if (state.mode === 'absorption') {
        if (p < 0.44) {
          atomGroup.position.y = yE1 + 0.32;
          atomCore.userData.setColor(PALETTE.cyan);
          photonIn.visible = true;
          photonIn.userData.setColor(PALETTE.cyan);
          photonIn.rotation.set(0, 0, 0);
          photonIn.position.set(-4.2 + (p / 0.44) * 3.85, yE1 + 0.32, 0);
        } else {
          const jump = Math.min(1, (p - 0.44) / 0.25);
          const ease = 1 - Math.pow(1 - jump, 3);
          atomGroup.position.y = (yE1 + 0.32) + ((yE2 + 0.32) - (yE1 + 0.32)) * ease;
          atomCore.userData.setColor(PALETTE.crimson);
        }
      } else if (state.mode === 'spontaneous') {
        if (p < 0.35) {
          atomGroup.position.y = yE2 + 0.32;
          atomCore.userData.setColor(PALETTE.amber);
        } else {
          const drop = Math.min(1, (p - 0.35) / 0.24);
          const ease = 1 - Math.pow(1 - drop, 3);
          atomGroup.position.y = (yE2 + 0.32) + ((yE1 + 0.32) - (yE2 + 0.32)) * ease;
          atomCore.userData.setColor(PALETTE.cyan);

          const fly = (p - 0.38) / 0.62;
          if (fly > 0) {
            photonClone1.visible = true;
            photonClone1.userData.setColor(PALETTE.amber);
            const dist = fly * 4.4;
            const dx = Math.cos(state.spontPitch) * Math.cos(state.spontYaw);
            const dy = Math.sin(state.spontPitch);
            const dz = Math.cos(state.spontPitch) * Math.sin(state.spontYaw);
            photonClone1.position.set(dx * dist, 0.35 + dy * dist, dz * dist);
            photonClone1.rotation.set(0, -state.spontYaw, state.spontPitch);
          }
        }
      } else {
        if (p < 0.42) {
          atomGroup.position.y = yE2 + 0.32;
          atomCore.userData.setColor(PALETTE.crimson);
          photonIn.visible = true;
          photonIn.userData.setColor(PALETTE.crimson);
          photonIn.rotation.set(0, 0, 0);
          photonIn.position.set(-4.2 + (p / 0.42) * 3.85, yE2 + 0.32, 0);
        } else {
          const drop = Math.min(1, (p - 0.42) / 0.22);
          const ease = 1 - Math.pow(1 - drop, 3);
          atomGroup.position.y = (yE2 + 0.32) + ((yE1 + 0.32) - (yE2 + 0.32)) * ease;
          atomCore.userData.setColor(PALETTE.cyan);

          const fly = (p - 0.42) / 0.58;
          const x = 0.25 + fly * 4.3;
          photonClone1.visible = true;
          photonClone2.visible = true;
          photonClone1.userData.setColor(PALETTE.crimson);
          photonClone2.userData.setColor(PALETTE.crimson);
          photonClone1.rotation.set(0, 0, 0);
          photonClone2.rotation.set(0, 0, 0);
          photonClone1.position.set(x, yE2 + 0.56, 0);
          photonClone2.position.set(x, yE2 + 0.08, 0);
        }
      }
    }
  };
}

// ============================================================================
// SLIDE 4: MAIN COMPONENTS OF A LASER (3D INTERACTIVE CUTAWAY RIG)
// ============================================================================
export function buildSlide4Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
  camera.position.set(1.2, 1.9, 6.2);
  const target = new THREE.Vector3(0.2, -0.1, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(11, 5.4, -1.65));

  // Precision Twin Optical Rails
  const railGeo = new THREE.CylinderGeometry(0.05, 0.05, 7.2, 20);
  railGeo.rotateZ(Math.PI / 2);
  [-0.65, 0.65].forEach((rz) => {
    const r = new THREE.Mesh(railGeo, mats.stainlessSteel);
    r.position.set(0, -1.32, rz);
    scene.add(r);
  });

  // 1. ACTIVE MEDIUM SUBSYSTEM
  const mediumGroup = new THREE.Group();
  scene.add(mediumGroup);

  const rubyRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 2.75, 42),
    mats.rubyCrystal.clone()
  );
  rubyRod.rotation.z = Math.PI / 2;
  rubyRod.castShadow = true;
  mediumGroup.add(rubyRod);

  const crIons = [];
  for (let i = 0; i < 20; i++) {
    const ion = createLuminousOrb(0.055, PALETTE.crimson);
    ion.position.set(
      -1.15 + Math.random() * 2.3,
      (Math.random() - 0.5) * 0.45,
      (Math.random() - 0.5) * 0.45
    );
    ion.userData.phase = Math.random() * Math.PI * 2;
    mediumGroup.add(ion);
    crIons.push(ion);
  }

  // 2. PUMPING SYSTEM SUBSYSTEM (Helical Xenon Flashlamp + Cutaway Gold Reflector)
  const pumpGroup = new THREE.Group();
  scene.add(pumpGroup);

  const hPts = [];
  for (let i = 0; i <= 150; i++) {
    const u = i / 150;
    const x = -1.25 + u * 2.5;
    const a = u * Math.PI * 12;
    hPts.push(new THREE.Vector3(x, Math.cos(a) * 0.58, Math.sin(a) * 0.58));
  }
  const flashMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe094,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const flashTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hPts), 150, 0.052, 14, false),
    flashMat
  );
  pumpGroup.add(flashTube);

  // Brass electrode terminals
  [-1.32, 1.32].forEach((ex) => {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.25, 18),
      mats.polishedBrass
    );
    cap.position.set(ex, 0.58, 0);
    pumpGroup.add(cap);
  });

  // Cutaway Half-Cylinder Gold-Plated Reflector Housing (behind the coil so front is open!)
  const housingMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a84e,
    metalness: 0.88,
    roughness: 0.22,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.52
  });
  const reflector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 2.9, 36, 1, true, Math.PI * 0.65, Math.PI * 1.15),
    housingMat
  );
  reflector.rotation.z = Math.PI / 2;
  pumpGroup.add(reflector);

  // 3. OPTICAL RESONATOR SUBSYSTEM (M1 100% & M2 ~95%)
  const resonatorGroup = new THREE.Group();
  scene.add(resonatorGroup);

  const m1 = createMirrorAssembly({ radius: 0.72, isPartial: false, benchY: -1.65, mats });
  m1.position.x = -2.15;
  resonatorGroup.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.72, isPartial: true, benchY: -1.65, mats });
  m2.position.x = 2.15;
  resonatorGroup.add(m2);

  // Bouncing Intracavity Photons
  const cavityPhotons = Array.from({ length: 10 }, (_, i) => {
    const orb = createLuminousOrb(0.048, PALETTE.white);
    orb.position.set(-1.8 + (i / 10) * 3.6, (Math.random() - 0.5) * 0.26, (Math.random() - 0.5) * 0.26);
    orb.userData.dir = i % 2 === 0 ? 1 : -1;
    scene.add(orb);
    return orb;
  });

  // Intense Coherent Output Beam exiting M2
  const outBeam = createVolumetricBeam({ length: 4.4, radius: 0.085, color: PALETTE.crimson });
  outBeam.position.set(4.35, 0, 0);
  scene.add(outBeam);

  // Interactive Focus Logic with Smooth Camera Transitions
  const state = { part: 'all', desiredCam: null, desiredTarget: null };
  const pills = document.querySelectorAll('#s4-part-pills .pill-btn');
  const cards = document.querySelectorAll('#s4-comp-cards .feature-item');
  const statusEl = document.getElementById('s4-status-label');
  const hudEl = document.getElementById('hud-s4');

  const focusPresets = {
    all: {
      label: '3D Assembly • Full System',
      cam: new THREE.Vector3(1.2, 1.9, 6.2),
      tgt: new THREE.Vector3(0.2, -0.1, 0)
    },
    medium: {
      label: 'Focus: Active Gain Medium (Ruby Rod)',
      cam: new THREE.Vector3(0.1, 1.0, 3.9),
      tgt: new THREE.Vector3(0, 0, 0)
    },
    pump: {
      label: 'Focus: Helical Xenon Flashlamp & Reflector',
      cam: new THREE.Vector3(-0.6, 2.2, 4.3),
      tgt: new THREE.Vector3(0, 0.15, 0)
    },
    resonator: {
      label: 'Focus: Optical Mirrors M₁ (100%) & M₂ (~95%)',
      cam: new THREE.Vector3(2.8, 1.4, 5.2),
      tgt: new THREE.Vector3(0.4, -0.1, 0)
    }
  };

  function setPart(p) {
    state.part = p;
    const preset = focusPresets[p];
    if (statusEl) statusEl.textContent = preset.label;
    if (hudEl) hudEl.textContent = preset.label.toUpperCase();
    state.desiredCam = preset.cam.clone();
    state.desiredTarget = preset.tgt.clone();

    pills.forEach((b) => {
      b.classList.remove('active', 'active-amber', 'active-cyan');
      if (b.dataset.part === p) {
        b.classList.add(p === 'pump' ? 'active-amber' : p === 'resonator' ? 'active-cyan' : 'active');
      }
    });
    cards.forEach((c) => {
      c.classList.remove('active-card', 'active-amber', 'active-cyan');
      if (c.dataset.part === p) {
        c.classList.add(p === 'pump' ? 'active-amber' : p === 'resonator' ? 'active-cyan' : 'active-card');
      }
    });

    // Visually emphasize selected subsystem
    rubyRod.material.opacity = (p === 'all' || p === 'medium') ? 1.0 : 0.25;
    rubyRod.material.transparent = p !== 'all' && p !== 'medium';
    flashMat.opacity = (p === 'all' || p === 'pump') ? 1.0 : 0.18;
    flashMat.transparent = p !== 'all' && p !== 'pump';
    housingMat.opacity = (p === 'all' || p === 'pump') ? 0.52 : 0.1;
  }

  pills.forEach((b) => b.addEventListener('click', () => setPart(b.dataset.part)));
  cards.forEach((c) => c.addEventListener('click', () => setPart(c.dataset.part)));

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t, controls) {
      // Smoothly glide camera on button click, then release for user orbit
      if (state.desiredCam && controls) {
        camera.position.lerp(state.desiredCam, Math.min(1, dt * 4.5));
        controls.target.lerp(state.desiredTarget, Math.min(1, dt * 4.5));
        if (camera.position.distanceTo(state.desiredCam) < 0.05) {
          state.desiredCam = null;
        }
      }

      flashMat.emissiveIntensity = (state.part === 'pump' ? 1.6 : 0.9) + 0.4 * Math.sin(t * 5.0);
      outBeam.userData.update(t, 1.05);

      crIons.forEach((ion) => {
        const s = 0.8 + 0.35 * Math.sin(t * 4.5 + ion.userData.phase);
        ion.scale.setScalar(s);
      });

      cavityPhotons.forEach((ph) => {
        ph.position.x += ph.userData.dir * dt * 4.2;
        if (ph.position.x > 2.02) { ph.position.x = 2.02; ph.userData.dir = -1; }
        if (ph.position.x < -2.02) { ph.position.x = -2.02; ph.userData.dir = 1; }
      });
    }
  };
}
