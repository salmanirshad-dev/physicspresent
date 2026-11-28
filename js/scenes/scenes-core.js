import {
  PALETTE,
  QUALITY_PROFILES,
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
export function buildSlide1Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high, registerGlassMaterial }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.35, 6.2);
  const target = new THREE.Vector3(0, -0.15, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  const root = new THREE.Group();
  scene.add(root);

  root.add(createOpticalBench(12, 6, -1.65, profile.anisotropy));

  const railGeo = new THREE.CylinderGeometry(0.045, 0.045, 7.6, Math.max(10, Math.round(18 * segScale)));
  railGeo.rotateZ(Math.PI / 2);
  [-0.58, 0.58].forEach((rz) => {
    const rail = new THREE.Mesh(railGeo, mats.stainlessSteel);
    rail.position.set(0, -1.32, rz);
    root.add(rail);
  });

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 2.8, Math.max(18, Math.round(36 * segScale))),
    mats.rubyCrystal
  );
  rod.rotation.z = Math.PI / 2;
  rod.castShadow = true;
  root.add(rod);

  const collarGeo = new THREE.TorusGeometry(
    0.39,
    0.05,
    Math.max(8, Math.round(14 * segScale)),
    Math.max(16, Math.round(32 * segScale))
  );
  [-1.38, 1.38].forEach((xPos) => {
    const collar = new THREE.Mesh(collarGeo, mats.machinedAluminum);
    collar.rotation.y = Math.PI / 2;
    collar.position.x = xPos;
    root.add(collar);
  });

  const helixPts = [];
  const turns = 5.5;
  const helixSteps = Math.max(56, Math.round(120 * segScale));
  for (let i = 0; i <= helixSteps; i++) {
    const u = i / helixSteps;
    const x = -1.25 + u * 2.5;
    const a = u * Math.PI * 2 * turns;
    helixPts.push(new THREE.Vector3(x, Math.cos(a) * 0.56, Math.sin(a) * 0.56));
  }
  const flashMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd175,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.14,
    transmission: profile.transmission ? 0.45 : 0,
    clearcoat: profile.clearcoat ? 1.0 : 0,
    transparent: !profile.transmission,
    opacity: profile.transmission ? 1.0 : 0.88
  });
  if (registerGlassMaterial) registerGlassMaterial(flashMat, 0.88, 0.45);

  const flashCoil = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(helixPts),
      helixSteps,
      0.048,
      profile.tier === 'low' ? 7 : 10,
      false
    ),
    flashMat
  );
  root.add(flashCoil);

  const m1 = createMirrorAssembly({ radius: 0.68, isPartial: false, benchY: -1.65, mats, segScale });
  m1.position.x = -2.35;
  root.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.68, isPartial: true, benchY: -1.65, mats, segScale });
  m2.position.x = 2.35;
  root.add(m2);

  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.9, 3),
    mats.opticalGlass
  );
  prism.position.set(3.8, -0.05, 0.12);
  prism.rotation.y = 0.55;
  prism.castShadow = true;
  root.add(prism);

  const beam = createVolumetricBeam({ length: 12.5, radius: 0.085, color: PALETTE.crimson, segScale });
  beam.position.set(1.2, 0, 0);
  root.add(beam);

  const dustCount = Math.max(48, Math.round(140 * segScale));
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

  let mx = 0, my = 0, smx = 0, smy = 0;
  let isActive = true;
  window.addEventListener('pointermove', (e) => {
    if (!isActive) return;
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  return {
    scene,
    camera,
    target,
    lights,
    enableOrbit: false,
    onActivate() { isActive = true; },
    onDeactivate() { isActive = false; },
    update(dt, t) {
      const lerpAlpha = Math.min(1, dt * 3.5);
      smx += (mx - smx) * lerpAlpha;
      smy += (my - smy) * lerpAlpha;

      camera.position.x = 0.4 + smx * 1.1 + Math.sin(t * 0.25) * 0.35;
      camera.position.y = 1.35 - smy * 0.55 + Math.cos(t * 0.22) * 0.14;
      camera.lookAt(target);

      prism.rotation.y = 0.55 + t * 0.28;
      flashMat.emissiveIntensity = 0.65 + 0.45 * Math.sin(t * 3.2);
      beam.userData.update(t, 1.0);
      lights.fill.intensity = 1.3 + 0.35 * Math.sin(t * 4.0);

      const arr = dustGeo.attributes.position.array;
      const dx = dt * 0.22;
      for (let i = 0; i < dustCount; i++) {
        arr[i * 3] += dx;
        if (arr[i * 3] > 5.5) arr[i * 3] = -5.5;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  };
}

// ============================================================================
// SLIDE 2: PROPERTIES OF LASER LIGHT (3D LASER HEAD VS. 3D TUNGSTEN BULB)
// ============================================================================
export function buildSlide2Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.3, 2.35, 6.6);
  const target = new THREE.Vector3(0, -0.1, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  scene.add(createOpticalBench(10.5, 5.2, -1.55, profile.anisotropy));

  const state = { mode: 'laser', prop: 'mono' };
  const hudLabel = document.getElementById('hud-s2');

  const laserGroup = new THREE.Group();
  scene.add(laserGroup);

  const laserBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.38, 1.15, Math.max(16, Math.round(28 * segScale))),
    mats.anodizedBlack
  );
  laserBody.rotation.z = Math.PI / 2;
  laserBody.position.set(-3.4, 0, 0);
  laserBody.castShadow = true;
  laserGroup.add(laserBody);

  const laserNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.28, Math.max(14, Math.round(24 * segScale))),
    mats.machinedAluminum
  );
  laserNozzle.rotation.z = Math.PI / 2;
  laserNozzle.position.set(-2.72, 0, 0);
  laserGroup.add(laserNozzle);

  const laserPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 1.35, Math.max(10, Math.round(18 * segScale))),
    mats.stainlessSteel
  );
  laserPost.position.set(-3.4, -0.82, 0);
  laserGroup.add(laserPost);

  const laserBeam = createVolumetricBeam({ length: 6.1, radius: 0.095, color: PALETTE.crimson, segScale });
  laserBeam.position.set(0.45, 0, 0);
  laserGroup.add(laserBeam);

  const laserWaveCount = Math.max(42, Math.round(96 * segScale));
  const laserWaveLines = [];
  const laserWaveMat = new THREE.LineBasicMaterial({ color: PALETTE.crimson, transparent: true, opacity: 0.92 });
  [-0.22, 0, 0.22].forEach((zOff) => {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(laserWaveCount * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const line = new THREE.Line(geo, laserWaveMat);
    line.userData = { zOff };
    laserGroup.add(line);
    laserWaveLines.push(line);
  });

  const phasePlanes = new THREE.Group();
  const planeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.cyan,
    emissive: 0x075985,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide
  });
  const planeGeo = new THREE.PlaneGeometry(0.02, 0.9);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(planeGeo, planeMat);
    p.rotation.y = Math.PI / 2;
    phasePlanes.add(p);
  }
  laserGroup.add(phasePlanes);

  const colliRails = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: PALETTE.emerald,
    emissive: PALETTE.emerald,
    emissiveIntensity: 1.2
  });
  const colliGeo = new THREE.CylinderGeometry(0.015, 0.015, 6.0, 8);
  [-0.24, 0.24].forEach((dy) => {
    const r = new THREE.Mesh(colliGeo, railMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(0.45, dy, 0);
    colliRails.add(r);
  });
  laserGroup.add(colliRails);

  const targetPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 2.0), mats.anodizedBlack);
  targetPlate.position.set(3.55, 0, 0);
  targetPlate.receiveShadow = true;
  laserGroup.add(targetPlate);

  const focalSpot = createLuminousOrb(0.16, PALETTE.crimson, profile);
  focalSpot.position.set(3.45, 0, 0);
  laserGroup.add(focalSpot);

  const ordGroup = new THREE.Group();
  scene.add(ordGroup);

  const bulbBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.21, 0.42, Math.max(12, Math.round(22 * segScale))),
    mats.polishedBrass
  );
  bulbBase.rotation.z = Math.PI / 2;
  bulbBase.position.set(-3.75, 0, 0);
  ordGroup.add(bulbBase);

  const bulbGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, Math.max(16, Math.round(28 * segScale)), Math.max(12, Math.round(22 * segScale))),
    mats.opticalGlass
  );
  bulbGlass.position.set(-3.2, 0, 0);
  ordGroup.add(bulbGlass);

  const filament = createLuminousOrb(0.14, PALETTE.amber, profile);
  filament.position.set(-3.2, 0, 0);
  ordGroup.add(filament);

  const bulbPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 1.3, Math.max(10, Math.round(18 * segScale))),
    mats.stainlessSteel
  );
  bulbPost.position.set(-3.75, -0.85, 0);
  ordGroup.add(bulbPost);

  const ordWaveCount = Math.max(36, Math.round(84 * segScale));
  const ordSpecs = [
    { color: PALETTE.crimson, ay: 0.22, az: 0.14, freq: 5.5, phase: 0.4 },
    { color: PALETTE.amber, ay: 0.10, az: -0.18, freq: 7.2, phase: 2.1 },
    { color: PALETTE.emerald, ay: -0.02, az: 0.06, freq: 9.0, phase: 3.9 },
    { color: PALETTE.cyan, ay: -0.14, az: -0.12, freq: 10.8, phase: 1.3 },
    { color: PALETTE.cobalt, ay: -0.24, az: 0.16, freq: 12.4, phase: 5.0 }
  ];
  const ordLines = ordSpecs.map((spec) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ordWaveCount * 3), 3));
    const mat = new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    line.userData = {
      ...spec,
      tanY: Math.tan(spec.ay) * 0.72,
      tanZ: Math.tan(spec.az) * 0.55
    };
    ordGroup.add(line);
    return line;
  });

  const ordTargetPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 2.0), mats.anodizedBlack);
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
      if (laserGroup.visible) {
        const intensityMult = state.prop === 'intensity' ? 1.55 : 1.0;
        laserBeam.userData.update(t, intensityMult);
        const spotScale = state.prop === 'intensity' ? 1.45 + Math.sin(t * 8) * 0.15 : 1.0;
        focalSpot.scale.setScalar(spotScale);

        const invMax = 1 / (laserWaveCount - 1);
        for (let l = 0; l < laserWaveLines.length; l++) {
          const line = laserWaveLines[l];
          const arr = line.geometry.attributes.position.array;
          const zOff = line.userData.zOff;
          for (let i = 0; i < laserWaveCount; i++) {
            const u = i * invMax;
            arr[i * 3] = -2.55 + u * 6.0;
            arr[i * 3 + 1] = Math.sin(u * Math.PI * 10 - t * 7.0) * 0.2;
            arr[i * 3 + 2] = zOff;
          }
          line.geometry.attributes.position.needsUpdate = true;
        }

        if (phasePlanes.visible) {
          const shift = ((t * 7.0) % (Math.PI * 2)) / (Math.PI * 10);
          for (let idx = 0; idx < phasePlanes.children.length; idx++) {
            const u = (shift + idx * 0.25) % 1;
            phasePlanes.children[idx].position.set(-2.55 + u * 6.0, 0, 0);
          }
        }
      }

      if (ordGroup.visible) {
        const invMaxOrd = 1 / (ordWaveCount - 1);
        for (let l = 0; l < ordLines.length; l++) {
          const line = ordLines[l];
          const { tanY, tanZ, freq, phase } = line.userData;
          const arr = line.geometry.attributes.position.array;
          for (let i = 0; i < ordWaveCount; i++) {
            const u = i * invMaxOrd;
            const dist = u * 6.2;
            arr[i * 3] = -2.75 + dist;
            arr[i * 3 + 1] = tanY * dist + Math.sin(u * Math.PI * freq - t * 6.0 + phase) * 0.14;
            arr[i * 3 + 2] = tanZ * dist;
          }
          line.geometry.attributes.position.needsUpdate = true;
        }
      }
    }
  };
}

// ============================================================================
// SLIDE 3: LIGHT–MATTER INTERACTIONS (3D QUANTUM ENERGY MANIFOLD)
// ============================================================================
export function buildSlide3Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.5, 6.2);
  const target = new THREE.Vector3(0, 0.05, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  scene.add(createOpticalBench(9.5, 4.8, -1.75, profile.anisotropy));

  const yE2 = 1.05;
  const yE1 = -0.85;

  const platGeo = new THREE.CylinderGeometry(1.55, 1.62, 0.11, Math.max(20, Math.round(42 * segScale)));
  const platE1 = new THREE.Mesh(platGeo, mats.glassShelfCyan);
  platE1.position.y = yE1;
  scene.add(platE1);

  const platE2 = new THREE.Mesh(platGeo, mats.rubyCrystal);
  platE2.position.y = yE2;
  scene.add(platE2);

  const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.75, Math.max(10, Math.round(14 * segScale)));
  [[-1.35, -0.8], [1.35, -0.8]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(pillarGeo, mats.stainlessSteel);
    col.position.set(px, -0.25, pz);
    scene.add(col);
  });

  const atomGroup = new THREE.Group();
  scene.add(atomGroup);

  const atomCore = createLuminousOrb(0.24, PALETTE.cyan, profile);
  atomGroup.add(atomCore);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.65
  });
  const orbitGeo = new THREE.TorusGeometry(0.52, 0.015, 8, Math.max(24, Math.round(44 * segScale)));
  const orbit1 = new THREE.Mesh(orbitGeo, ringMat);
  orbit1.rotation.x = Math.PI / 3;
  atomGroup.add(orbit1);

  const orbit2 = new THREE.Mesh(orbitGeo, ringMat);
  orbit2.rotation.y = Math.PI / 3;
  orbit2.rotation.x = -Math.PI / 4;
  atomGroup.add(orbit2);

  const photonIn = createPhotonPacket3D(PALETTE.cyan, 1.25, 0.13, 3, profile.tier);
  scene.add(photonIn);

  const photonClone1 = createPhotonPacket3D(PALETTE.crimson, 1.25, 0.13, 3, profile.tier);
  scene.add(photonClone1);

  const photonClone2 = createPhotonPacket3D(PALETTE.crimson, 1.25, 0.13, 3, profile.tier);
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
export function buildSlide4Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high, registerGlassMaterial }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
  camera.position.set(1.2, 1.9, 6.2);
  const target = new THREE.Vector3(0.2, -0.1, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  scene.add(createOpticalBench(11, 5.4, -1.65, profile.anisotropy));

  const railGeo = new THREE.CylinderGeometry(0.05, 0.05, 7.2, Math.max(10, Math.round(18 * segScale)));
  railGeo.rotateZ(Math.PI / 2);
  [-0.65, 0.65].forEach((rz) => {
    const r = new THREE.Mesh(railGeo, mats.stainlessSteel);
    r.position.set(0, -1.32, rz);
    scene.add(r);
  });

  const mediumGroup = new THREE.Group();
  scene.add(mediumGroup);

  const rubyRodMat = mats.rubyCrystal.clone();
  if (registerGlassMaterial) registerGlassMaterial(rubyRodMat, 0.78, 0.84);
  const rubyRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 2.75, Math.max(18, Math.round(38 * segScale))),
    rubyRodMat
  );
  rubyRod.rotation.z = Math.PI / 2;
  rubyRod.castShadow = true;
  mediumGroup.add(rubyRod);

  const ionCount = Math.max(10, Math.round(20 * segScale));
  const crIons = [];
  for (let i = 0; i < ionCount; i++) {
    const ion = createLuminousOrb(0.055, PALETTE.crimson, profile);
    ion.position.set(
      -1.15 + Math.random() * 2.3,
      (Math.random() - 0.5) * 0.45,
      (Math.random() - 0.5) * 0.45
    );
    ion.userData.phase = Math.random() * Math.PI * 2;
    mediumGroup.add(ion);
    crIons.push(ion);
  }

  const pumpGroup = new THREE.Group();
  scene.add(pumpGroup);

  const hPts = [];
  const helixSteps = Math.max(64, Math.round(135 * segScale));
  for (let i = 0; i <= helixSteps; i++) {
    const u = i / helixSteps;
    const x = -1.25 + u * 2.5;
    const a = u * Math.PI * 12;
    hPts.push(new THREE.Vector3(x, Math.cos(a) * 0.58, Math.sin(a) * 0.58));
  }
  const flashMat = new THREE.MeshStandardMaterial({
    color: 0xffe094,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
    roughness: 0.16
  });
  const flashTube = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(hPts),
      helixSteps,
      0.052,
      profile.tier === 'low' ? 7 : 10,
      false
    ),
    flashMat
  );
  pumpGroup.add(flashTube);

  const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.25, Math.max(10, Math.round(16 * segScale)));
  [-1.32, 1.32].forEach((ex) => {
    const cap = new THREE.Mesh(capGeo, mats.polishedBrass);
    cap.position.set(ex, 0.58, 0);
    pumpGroup.add(cap);
  });

  const housingMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    metalness: 0.88,
    roughness: 0.22,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.52
  });
  const reflector = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.84,
      0.84,
      2.9,
      Math.max(16, Math.round(32 * segScale)),
      1,
      true,
      Math.PI * 0.65,
      Math.PI * 1.15
    ),
    housingMat
  );
  reflector.rotation.z = Math.PI / 2;
  pumpGroup.add(reflector);

  const resonatorGroup = new THREE.Group();
  scene.add(resonatorGroup);

  const m1 = createMirrorAssembly({ radius: 0.72, isPartial: false, benchY: -1.65, mats, segScale });
  m1.position.x = -2.15;
  resonatorGroup.add(m1);

  const m2 = createMirrorAssembly({ radius: 0.72, isPartial: true, benchY: -1.65, mats, segScale });
  m2.position.x = 2.15;
  resonatorGroup.add(m2);

  const photonCount = Math.max(5, Math.round(10 * segScale));
  const cavityPhotons = Array.from({ length: photonCount }, (_, i) => {
    const orb = createLuminousOrb(0.048, PALETTE.white, profile);
    orb.position.set(-1.8 + (i / photonCount) * 3.6, (Math.random() - 0.5) * 0.26, (Math.random() - 0.5) * 0.26);
    orb.userData.dir = i % 2 === 0 ? 1 : -1;
    scene.add(orb);
    return orb;
  });

  const outBeam = createVolumetricBeam({ length: 4.4, radius: 0.085, color: PALETTE.crimson, segScale });
  outBeam.position.set(4.35, 0, 0);
  scene.add(outBeam);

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

    const rubyFocused = p === 'all' || p === 'medium';
    const baseRubyOpacity = rubyRodMat.transmission > 0 ? 1.0 : 0.78;
    rubyRodMat.opacity = rubyFocused ? baseRubyOpacity : 0.25;
    rubyRodMat.transparent = !rubyFocused || rubyRodMat.transmission === 0;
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
      if (state.desiredCam && controls) {
        const alpha = Math.min(1, dt * 4.5);
        camera.position.lerp(state.desiredCam, alpha);
        controls.target.lerp(state.desiredTarget, alpha);
        if (camera.position.distanceTo(state.desiredCam) < 0.05) {
          state.desiredCam = null;
        }
      }

      flashMat.emissiveIntensity = (state.part === 'pump' ? 1.6 : 0.9) + 0.4 * Math.sin(t * 5.0);
      outBeam.userData.update(t, 1.05);

      for (let i = 0; i < crIons.length; i++) {
        const ion = crIons[i];
        ion.scale.setScalar(0.8 + 0.35 * Math.sin(t * 4.5 + ion.userData.phase));
      }

      const step = dt * 4.2;
      for (let i = 0; i < cavityPhotons.length; i++) {
        const ph = cavityPhotons[i];
        ph.position.x += ph.userData.dir * step;
        if (ph.position.x > 2.02) { ph.position.x = 2.02; ph.userData.dir = -1; }
        if (ph.position.x < -2.02) { ph.position.x = -2.02; ph.userData.dir = 1; }
      }
    }
  };
}
