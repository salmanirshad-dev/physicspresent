import {
  PALETTE,
  createOpticalBench,
  createVolumetricBeam,
  createLuminousOrb,
  createPhotonPacket3D,
  addStudioLighting
} from '../engine3d.js';

/**
 * Slides 5 – 7:
 *  - Slide 5: Active Medium Explorer (4 Distinct 3D Physical Hardware Heads)
 *  - Slide 6: Pumping Mechanisms (4 Distinct 3D Excitation Rigs + Energy Slider)
 *  - Slide 7: Metastable State (3D Three-Tier Glass Energy Reservoir & Phonon Coil)
 */

// ============================================================================
// SLIDE 5: ACTIVE MEDIUM EXPLORER (SOLID / GAS / SEMICONDUCTOR / DYE)
// ============================================================================
export function buildSlide5Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
  camera.position.set(1.1, 1.75, 5.6);
  const target = new THREE.Vector3(0.35, -0.05, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(10, 5, -1.6));

  const state = { med: 'solid', dyeNm: 590 };
  const hudEl = document.getElementById('hud-s5');

  // --- 1. SOLID-STATE RUBY CRYSTAL ---
  const solidGroup = new THREE.Group();
  scene.add(solidGroup);

  const rubyRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 2.9, 44),
    mats.rubyCrystal
  );
  rubyRod.rotation.z = Math.PI / 2;
  rubyRod.castShadow = true;
  solidGroup.add(rubyRod);

  // Machined Copper Cooling Cradle
  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.28, 1.1),
    mats.copper
  );
  cradle.position.y = -0.78;
  cradle.castShadow = true;
  solidGroup.add(cradle);

  // Internal 3D Crystal Lattice + Cr3+ Dopant Ions
  const crNodes = [];
  for (let ix = -3; ix <= 3; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const isCr = Math.abs(ix + iy + iz) % 3 === 0;
        if (isCr) {
          const orb = createLuminousOrb(0.055, PALETTE.crimson);
          orb.position.set(ix * 0.36, iy * 0.24, iz * 0.24);
          orb.userData.phase = ix + iy * 2 + iz;
          solidGroup.add(orb);
          crNodes.push(orb);
        } else {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.025, 10, 10),
            mats.machinedAluminum
          );
          dot.position.set(ix * 0.36, iy * 0.24, iz * 0.24);
          solidGroup.add(dot);
        }
      }
    }
  }
  const solidBeam = createVolumetricBeam({ length: 4.0, radius: 0.08, color: PALETTE.crimson });
  solidBeam.position.set(3.45, 0, 0);
  solidGroup.add(solidBeam);

  // --- 2. GAS (He-Ne) GLASS DISCHARGE TUBE ---
  const gasGroup = new THREE.Group();
  scene.add(gasGroup);

  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 3.4, 40),
    mats.opticalGlass
  );
  glassTube.rotation.z = Math.PI / 2;
  gasGroup.add(glassTube);

  // Inner Plasma Capillary Tube
  const capillary = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 3.3, 28),
    new THREE.MeshBasicMaterial({
      color: PALETTE.crimson,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  capillary.rotation.z = Math.PI / 2;
  gasGroup.add(capillary);

  // Anode & Cathode Stainless-Steel Collars
  [-1.55, 1.55].forEach((xPos) => {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.28, 32),
      mats.stainlessSteel
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = xPos;
    gasGroup.add(collar);
  });

  // Animated 3D Helium (Cyan) & Neon (Crimson) Gas Atoms
  const gasAtoms = Array.from({ length: 28 }, (_, i) => {
    const isNe = i % 4 === 0;
    const atom = createLuminousOrb(isNe ? 0.065 : 0.045, isNe ? PALETTE.crimson : PALETTE.cyan);
    atom.position.set(
      (Math.random() - 0.5) * 2.8,
      (Math.random() - 0.5) * 0.72,
      (Math.random() - 0.5) * 0.72
    );
    atom.userData.vel = new THREE.Vector3(
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 0.9,
      (Math.random() - 0.5) * 0.9
    );
    gasGroup.add(atom);
    return atom;
  });

  const gasBeam = createVolumetricBeam({ length: 3.8, radius: 0.065, color: PALETTE.crimson });
  gasBeam.position.set(3.55, 0, 0);
  gasGroup.add(gasBeam);

  // --- 3. SEMICONDUCTOR (GaAs P-N JUNCTION CHIP) ---
  const semiGroup = new THREE.Group();
  scene.add(semiGroup);

  // Gold-Plated Copper Submount Heatsink
  const submount = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.34, 1.8),
    mats.polishedBrass
  );
  submount.position.y = -0.92;
  submount.castShadow = true;
  semiGroup.add(submount);

  // n-type Bottom Layer (Cyan)
  const nLayer = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.44, 1.35),
    mats.glassShelfCyan
  );
  nLayer.position.y = -0.46;
  semiGroup.add(nLayer);

  // Active Quantum-Well Depletion Layer (Amber)
  const actLayer = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.24, 1.37),
    mats.glassShelfAmber
  );
  actLayer.position.y = -0.06;
  semiGroup.add(actLayer);

  // p-type Top Layer (Crimson)
  const pLayer = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.44, 1.35),
    mats.rubyCrystal
  );
  pLayer.position.y = 0.34;
  semiGroup.add(pLayer);

  // Top Gold Contact Stripe
  const contactStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.08, 0.42),
    mats.polishedBrass
  );
  contactStripe.position.y = 0.6;
  semiGroup.add(contactStripe);

  // Migrating 3D Holes (+) and Electrons (-)
  const carriers = Array.from({ length: 12 }, (_, i) => {
    const isHole = i < 6;
    const c = createLuminousOrb(0.055, isHole ? PALETTE.crimson : PALETTE.cyan);
    c.userData = { isHole, idx: i % 6 };
    semiGroup.add(c);
    return c;
  });

  // Elliptical Edge-Emitting Laser Fan Beam
  const fanGeo = new THREE.ConeGeometry(0.65, 3.6, 32, 1, true);
  fanGeo.rotateZ(Math.PI / 2);
  fanGeo.scale(1, 0.85, 0.35);
  const fanMat = new THREE.MeshBasicMaterial({
    color: PALETTE.crimson,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const fanBeam = new THREE.Mesh(fanGeo, fanMat);
  fanBeam.position.set(2.85, -0.06, 0);
  semiGroup.add(fanBeam);

  // --- 4. LIQUID / DYE TUNABLE CUVETTE ---
  const dyeGroup = new THREE.Group();
  scene.add(dyeGroup);

  const cuvetteOuter = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.65, 1.45),
    mats.opticalGlass
  );
  dyeGroup.add(cuvetteOuter);

  const dyeLiquidMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    transmission: 0.78,
    thickness: 1.2
  });
  const dyeLiquid = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.42, 1.25),
    dyeLiquidMat
  );
  dyeGroup.add(dyeLiquid);

  // Top & Bottom Stainless Fluid Nozzles
  [-0.98, 0.98].forEach((ny) => {
    const noz = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.36, 24),
      mats.stainlessSteel
    );
    noz.position.y = ny;
    dyeGroup.add(noz);
  });

  const dyeMolecules = Array.from({ length: 20 }, (_, i) => {
    const m = createLuminousOrb(0.055, PALETTE.amber);
    m.userData = {
      x: (Math.random() - 0.5) * 1.2,
      z: (Math.random() - 0.5) * 0.9,
      offset: i / 20
    };
    dyeGroup.add(m);
    return m;
  });

  const dyeBeam = createVolumetricBeam({ length: 4.1, radius: 0.09, color: PALETTE.amber });
  dyeBeam.position.set(2.9, 0, 0);
  dyeGroup.add(dyeBeam);

  // Wire Slide 5 Controls
  const specs = {
    solid: {
      name: 'Solid-State: Ruby & Nd:YAG',
      lambda: '694.3 nm / 1064 nm',
      desc: 'Ruby crystal doped with Cr³⁺ ions for high pulse power.',
      extra: 'Energy gap (E₂ − E₁) fixes the laser’s exact wavelength.',
      hud: 'RUBY CRYSTAL (Cr³⁺ : Al₂O₃) • 694.3 nm'
    },
    gas: {
      name: 'Gas: He-Ne & CO₂ Lasers',
      lambda: '632.8 nm / 10.6 μm',
      desc: 'Helium–Neon gas tube emitting a pure continuous red beam.',
      extra: 'Helium atoms collide and transfer energy directly to Neon.',
      hud: 'He-Ne PLASMA DISCHARGE TUBE • 632.8 nm'
    },
    semi: {
      name: 'Semiconductor: GaAs Diode',
      lambda: '650 nm – 1550 nm',
      desc: 'Tiny p-n junction chip; electrons & holes emit laser light.',
      extra: 'Over 50% efficient—used in fiber internet & pointers.',
      hud: 'GaAs P-N JUNCTION LASER DIODE • >50% EFFICIENCY'
    },
    dye: {
      name: 'Liquid / Organic Dye: Rhodamine 6G',
      lambda: '520 – 650 nm (Tunable)',
      desc: 'Flowing organic dye liquid with tunable output color.',
      extra: 'Drag the Tune λ slider to shift the beam color live.',
      hud: 'TUNABLE DYE CUVETTE • λ = 590 nm'
    }
  };

  function nmToHex(nm) {
    if (nm < 555) return PALETTE.emerald;
    if (nm < 605) return PALETTE.amber;
    return PALETTE.crimson;
  }

  const tabs = document.querySelectorAll('#s5-med-tabs .pill-btn');
  const dyeWrap = document.getElementById('s5-dye-wrap');
  const dyeSlider = document.getElementById('s5-dye-slider');
  const dyeVal = document.getElementById('s5-dye-val');

  function syncMedium() {
    solidGroup.visible = state.med === 'solid';
    gasGroup.visible = state.med === 'gas';
    semiGroup.visible = state.med === 'semi';
    dyeGroup.visible = state.med === 'dye';

    const sp = specs[state.med];
    document.getElementById('s5-spec-name').textContent = sp.name;
    document.getElementById('s5-spec-lambda').textContent = sp.lambda;
    document.getElementById('s5-spec-desc').textContent = sp.desc;
    document.getElementById('s5-spec-extra').textContent = sp.extra;
    dyeWrap.style.display = state.med === 'dye' ? 'flex' : 'none';
    if (hudEl) {
      hudEl.textContent = state.med === 'dye'
        ? `TUNABLE DYE CUVETTE • λ = ${state.dyeNm} nm`
        : sp.hud;
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.med = tab.dataset.med;
      tabs.forEach((b) => b.classList.remove('active'));
      tab.classList.add('active');
      syncMedium();
    });
  });

  dyeSlider.addEventListener('input', () => {
    state.dyeNm = Number(dyeSlider.value);
    dyeVal.textContent = state.dyeNm + 'nm';
    const col = nmToHex(state.dyeNm);
    dyeLiquidMat.color.set(col);
    dyeLiquidMat.emissive.set(col);
    dyeBeam.userData.setColor(col);
    dyeMolecules.forEach((m) => m.userData.setColor(col));
    if (hudEl) hudEl.textContent = `TUNABLE DYE CUVETTE • λ = ${state.dyeNm} nm`;
  });

  syncMedium();

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      if (solidGroup.visible) {
        solidBeam.userData.update(t, 1.0);
        crNodes.forEach((n) => n.scale.setScalar(0.8 + 0.35 * Math.sin(t * 4 + n.userData.phase)));
      }
      if (gasGroup.visible) {
        gasBeam.userData.update(t, 1.0);
        gasAtoms.forEach((a) => {
          a.position.addScaledVector(a.userData.vel, dt);
          if (Math.abs(a.position.x) > 1.38) a.userData.vel.x *= -1;
          if (Math.abs(a.position.y) > 0.42) a.userData.vel.y *= -1;
          if (Math.abs(a.position.z) > 0.42) a.userData.vel.z *= -1;
        });
      }
      if (semiGroup.visible) {
        carriers.forEach((c) => {
          const frac = (t * 0.75 + c.userData.idx / 6) % 1;
          const x = -0.82 + (c.userData.idx / 5) * 1.64;
          const y = c.userData.isHole ? 0.52 - frac * 0.58 : -0.62 + frac * 0.56;
          c.position.set(x, y, Math.sin(t * 2 + c.userData.idx) * 0.25);
        });
      }
      if (dyeGroup.visible) {
        dyeBeam.userData.update(t, 1.05);
        dyeMolecules.forEach((m) => {
          const u = (t * 0.42 + m.userData.offset) % 1;
          m.position.set(m.userData.x, -0.64 + u * 1.28, m.userData.z);
        });
      }
    }
  };
}

// ============================================================================
// SLIDE 6: PUMPING MECHANISMS (4 REAL 3D EXCITATION RIGS)
// ============================================================================
export function buildSlide6Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.3, 1.65, 6.2);
  const target = new THREE.Vector3(0, 0.05, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(10, 5, -1.7));

  const state = { method: 'optical', power: 65 };
  const hudEl = document.getElementById('hud-s6');

  // Glass Energy Level Platforms (E1 Ground & E2 Excited)
  const yTop = 0.88;
  const yBot = -0.92;
  const shelfGeo = new THREE.BoxGeometry(5.6, 0.08, 1.7);
  const shelfTop = new THREE.Mesh(shelfGeo, mats.rubyCrystal);
  shelfTop.position.y = yTop;
  scene.add(shelfTop);

  const shelfBot = new THREE.Mesh(shelfGeo, mats.glassShelfCyan);
  shelfBot.position.y = yBot;
  scene.add(shelfBot);

  // 16 3D Atomic Orbs lifted from E1 to E2 by pumping
  const atoms = Array.from({ length: 16 }, (_, i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const orb = createLuminousOrb(0.11, PALETTE.cyan);
    orb.position.set(-2.25 + col * 0.64, yBot + 0.16, row === 0 ? -0.35 : 0.35);
    orb.userData = { seed: Math.random() * 10 };
    scene.add(orb);
    return orb;
  });

  // --- RIG 1: OPTICAL FLASHLAMP & PARABOLIC REFLECTOR ---
  const optGroup = new THREE.Group();
  scene.add(optGroup);

  const reflectorMat = mats.machinedAluminum.clone();
  reflectorMat.side = THREE.DoubleSide;
  const lampReflector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 4.6, 28, 1, true, 0, Math.PI),
    reflectorMat
  );
  lampReflector.rotation.z = Math.PI / 2;
  lampReflector.position.set(0, 1.95, 0);
  optGroup.add(lampReflector);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.5
  });
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.4, 24), lampMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 1.85, 0);
  optGroup.add(lampTube);

  const optPhotons = Array.from({ length: 6 }, (_, i) => {
    const p = createPhotonPacket3D(PALETTE.amber, 0.65, 0.07, 2);
    p.rotation.z = -Math.PI / 2;
    p.userData = { x: -1.8 + i * 0.72, offset: i * 0.19 };
    optGroup.add(p);
    return p;
  });

  // --- RIG 2: ELECTRICAL DISCHARGE ELECTRODES ---
  const disGroup = new THREE.Group();
  scene.add(disGroup);

  const cathode = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.0, 1.3), mats.machinedAluminum);
  cathode.position.set(-3.1, 0, 0);
  disGroup.add(cathode);

  const anode = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.0, 1.3), mats.copper);
  anode.position.set(3.1, 0, 0);
  disGroup.add(anode);

  const disElectrons = Array.from({ length: 12 }, (_, i) => {
    const e = createLuminousOrb(0.065, PALETTE.cyan);
    e.userData = { offset: i / 12, y: -0.45 + ((i * 37) % 100) / 100 * 0.9, z: (Math.random() - 0.5) * 0.7 };
    disGroup.add(e);
    return e;
  });

  // --- RIG 3: DIRECT ELECTRICAL INJECTION BUSBARS ---
  const injGroup = new THREE.Group();
  scene.add(injGroup);

  const busBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 0.5), mats.polishedBrass);
  busBar.position.set(0, -1.42, 0);
  injGroup.add(busBar);

  const injCarriers = Array.from({ length: 10 }, (_, i) => {
    const c = createLuminousOrb(0.065, PALETTE.crimson);
    c.userData = { x: -2.2 + i * 0.49, offset: i / 10 };
    injGroup.add(c);
    return c;
  });

  // --- RIG 4: CHEMICAL NOZZLE EXOTHERMIC PLUME ---
  const chemGroup = new THREE.Group();
  scene.add(chemGroup);

  [-3.0, 3.0].forEach((nx) => {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.65, 24), mats.stainlessSteel);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(nx, 0, 0);
    chemGroup.add(nozzle);
  });

  const chemOrbs = Array.from({ length: 14 }, (_, i) => {
    const c = createLuminousOrb(0.085, PALETTE.emerald);
    c.userData = { offset: i / 14, dir: i % 2 === 0 ? 1 : -1, phase: i * 1.1 };
    chemGroup.add(c);
    return c;
  });

  // Wire Controls
  const tabs = document.querySelectorAll('#s6-pump-tabs .pill-btn');
  const cards = document.querySelectorAll('#s6-method-cards .feature-item');
  const slider = document.getElementById('s6-power-slider');
  const valEl = document.getElementById('s6-power-val');

  function setPump(m) {
    state.method = m;
    const cls = m === 'optical' ? 'active-amber' : m === 'discharge' ? 'active-cyan' : m === 'chemical' ? 'active-emerald' : 'active';
    tabs.forEach((b) => {
      b.classList.remove('active', 'active-amber', 'active-cyan', 'active-emerald');
      if (b.dataset.pump === m) b.classList.add(cls);
    });
    cards.forEach((c) => {
      c.classList.remove('active-card', 'active-amber', 'active-cyan', 'active-emerald');
      if (c.dataset.pump === m) c.classList.add(m === 'injection' ? 'active-card' : cls);
    });
    optGroup.visible = m === 'optical';
    disGroup.visible = m === 'discharge';
    injGroup.visible = m === 'injection';
    chemGroup.visible = m === 'chemical';
  }

  tabs.forEach((b) => b.addEventListener('click', () => setPump(b.dataset.pump)));
  cards.forEach((c) => c.addEventListener('click', () => setPump(c.dataset.pump)));
  slider.addEventListener('input', () => {
    state.power = Number(slider.value);
    valEl.textContent = state.power + '%';
  });

  setPump('optical');

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      const pNorm = state.power / 100;
      const excitedCount = Math.round(atoms.length * pNorm);
      if (hudEl) {
        hudEl.textContent = `${state.method.toUpperCase()} PUMPING • EXCITED FRACTION: ${Math.round((excitedCount / atoms.length) * 100)}%`;
      }

      atoms.forEach((a, idx) => {
        const up = idx < excitedCount;
        const targetY = up ? yTop + 0.16 : yBot + 0.16;
        a.position.y += (targetY - a.position.y) * Math.min(1, dt * (3 + pNorm * 4));
        a.position.y += Math.sin(t * 3.5 + a.userData.seed) * 0.004;
        a.userData.setColor(a.position.y > 0.1 ? PALETTE.crimson : PALETTE.cyan);
      });

      if (optGroup.visible) {
        lampMat.emissiveIntensity = 0.5 + pNorm * 2.2 * (0.65 + 0.35 * Math.sin(t * 5));
        optPhotons.forEach((p) => {
          const u = (t * (0.7 + pNorm * 1.4) + p.userData.offset) % 1;
          p.position.set(p.userData.x, 1.65 - u * 2.5, 0);
          p.visible = pNorm > 0.06;
        });
      }
      if (disGroup.visible) {
        disElectrons.forEach((e) => {
          const u = (t * (0.6 + pNorm * 2.1) + e.userData.offset) % 1;
          e.position.set(-2.9 + u * 5.8, e.userData.y, e.userData.z);
          e.visible = pNorm > 0.06;
        });
      }
      if (injGroup.visible) {
        injCarriers.forEach((c) => {
          const u = (t * (0.6 + pNorm * 1.5) + c.userData.offset) % 1;
          c.position.set(c.userData.x, -1.35 + u * 2.25, 0);
          c.visible = pNorm > 0.06;
        });
      }
      if (chemGroup.visible) {
        chemOrbs.forEach((c) => {
          const u = (t * (0.5 + pNorm * 1.2) + c.userData.offset) % 1;
          const x = c.userData.dir * (-2.8 + u * 5.6);
          c.position.set(x, Math.sin(u * 8 + c.userData.phase) * 0.42, Math.cos(u * 6 + c.userData.phase) * 0.35);
          c.visible = pNorm > 0.06;
        });
      }
    }
  };
}

// ============================================================================
// SLIDE 7: METASTABLE STATE (3D THREE-TIER ENERGY RESERVOIR)
// ============================================================================
export function buildSlide7Scene({ THREE, mats, isDark }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(1.1, 1.85, 6.4);
  const target = new THREE.Vector3(0, 0.1, 0);
  const lights = addStudioLighting(scene, isDark);

  scene.add(createOpticalBench(10, 5.2, -1.7));

  const yE3 = 1.45;
  const yE2 = 0.22;
  const yE1 = -1.15;

  // Tier E3 (Short-Lived Amber Glass Platform)
  const tierE3 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 1.5), mats.glassShelfAmber);
  tierE3.position.y = yE3;
  scene.add(tierE3);

  // Tier E2 (Emerald Metastable Reservoir Shelf with Containment Rim)
  const metaShelfGroup = new THREE.Group();
  scene.add(metaShelfGroup);

  const tierE2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.75), mats.glassShelfEmerald);
  tierE2.position.y = yE2;
  metaShelfGroup.add(tierE2);

  // Glowing 3D Helical Phonon/Heat Decay Coil connecting E3 → E2
  const coilPts = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const a = u * Math.PI * 6;
    coilPts.push(new THREE.Vector3(2.35 + Math.cos(a) * 0.16, yE3 - 0.1 - u * (yE3 - yE2 - 0.2), Math.sin(a) * 0.16));
  }
  const phononCoil = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 56, 0.028, 10, false),
    new THREE.MeshStandardMaterial({ color: PALETTE.amber, emissive: PALETTE.amber, emissiveIntensity: 1.5 })
  );
  metaShelfGroup.add(phononCoil);

  // Tier E1 (Ground Cyan Platform)
  const tierE1 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.75), mats.glassShelfCyan);
  tierE1.position.y = yE1;
  scene.add(tierE1);

  // 18 Luminous 3D Atoms + Metastable Halo Rings
  const atoms = Array.from({ length: 18 }, (_, i) => {
    const orb = createLuminousOrb(0.105, PALETTE.cyan);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.018, 10, 28),
      new THREE.MeshBasicMaterial({ color: PALETTE.emerald, transparent: true, opacity: 0.9 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.visible = false;
    orb.add(halo);

    const col = i % 9;
    const row = Math.floor(i / 9);
    const x = -2.0 + col * 0.5;
    const z = row === 0 ? -0.35 : 0.35;
    orb.position.set(x, yE1 + 0.16, z);
    scene.add(orb);

    return {
      orb,
      halo,
      stage: 'ground',
      timer: Math.random() * 1.6,
      waitMax: 3.4 + Math.random() * 2.0
    };
  });

  const state = { hasMetastable: true };
  const hudEl = document.getElementById('hud-s7');
  const btns = document.querySelectorAll('#s7-toggle-group .pill-btn');

  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.hasMetastable = btn.dataset.meta === 'on';
      btns.forEach((b) => b.classList.remove('active-emerald', 'active'));
      btn.classList.add(state.hasMetastable ? 'active-emerald' : 'active');
    });
  });

  return {
    scene,
    camera,
    target,
    lights,
    update(dt, t) {
      // Smoothly show/retract Metastable Reservoir Shelf
      const targetScale = state.hasMetastable ? 1.0 : 0.001;
      metaShelfGroup.scale.x += (targetScale - metaShelfGroup.scale.x) * Math.min(1, dt * 6);
      metaShelfGroup.visible = metaShelfGroup.scale.x > 0.02;

      let metaCount = 0;

      atoms.forEach((p) => {
        p.timer += dt;
        if (p.stage === 'ground') {
          p.orb.position.y += (yE1 + 0.16 - p.orb.position.y) * Math.min(1, dt * 8);
          p.halo.visible = false;
          p.orb.userData.setColor(PALETTE.cyan);
          if (p.timer > 0.65) { p.stage = 'pumping'; p.timer = 0; }
        } else if (p.stage === 'pumping') {
          p.orb.position.y += dt * 3.1;
          p.orb.userData.setColor(PALETTE.amber);
          if (p.orb.position.y >= yE3 + 0.16) {
            p.orb.position.y = yE3 + 0.16;
            p.stage = 'e3';
            p.timer = 0;
          }
        } else if (p.stage === 'e3') {
          if (p.timer > 0.18) {
            p.stage = state.hasMetastable ? 'cascade' : 'decay';
            p.timer = 0;
          }
        } else if (p.stage === 'cascade') {
          p.orb.position.y -= dt * 3.4;
          if (p.orb.position.y <= yE2 + 0.16) {
            p.orb.position.y = yE2 + 0.16;
            p.stage = 'meta';
            p.timer = 0;
          }
        } else if (p.stage === 'meta') {
          metaCount++;
          p.orb.userData.setColor(PALETTE.emerald);
          p.halo.visible = true;
          p.halo.rotation.z = t * 2.2;
          if (!state.hasMetastable || p.timer > p.waitMax) {
            p.stage = 'decay';
            p.timer = 0;
          }
        } else if (p.stage === 'decay') {
          p.halo.visible = false;
          p.orb.position.y -= dt * 3.4;
          p.orb.userData.setColor(PALETTE.crimson);
          if (p.orb.position.y <= yE1 + 0.16) {
            p.orb.position.y = yE1 + 0.16;
            p.stage = 'ground';
            p.timer = 0;
          }
        }
      });

      if (hudEl) {
        hudEl.textContent = state.hasMetastable
          ? `METASTABLE RESERVOIR: ${metaCount} ATOMS TRAPPED IN E₂ (τ ≈ 10⁻³ s)`
          : 'NO METASTABLE SHELF: 0 ACCUMULATION — LASER CANNOT START';
      }
    }
  };
}
