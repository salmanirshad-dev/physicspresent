import {
  PALETTE,
  QUALITY_PROFILES,
  createOpticalBench,
  createLuminousOrb,
  createPhotonPacket3D,
  addStudioLighting
} from '../engine3d.js';

/**
 * Slide 6 (formerly Slide 8):
 *  - Population Inversion Lab (3D Gain Chamber + 3D Extruded N1/N2 Bar Columns + Avalanche)
 */

// ============================================================================
// POPULATION INVERSION LAB (3D CHAMBER + 3D BAR COLUMNS)
// ============================================================================
export function buildSlide8Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 1.75, 6.7);
  const target = new THREE.Vector3(0.2, 0.0, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  scene.add(createOpticalBench(11, 5.2, -1.7, profile.anisotropy));

  const state = {
    scheme: '3level',
    pump: 32,
    inverted: false,
    nUpper: 0,
    nLower: 0,
    photons: [],
    flashTimer: 0,
    flashMsg: ''
  };
  const hudEl = document.getElementById('hud-s8');
  let lastHudText = '';
  let lastInverted = null;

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

  const atomCount = Math.max(12, Math.round(24 * segScale));
  const cols = 6;
  const rows = Math.ceil(atomCount / cols);
  const atoms = Array.from({ length: atomCount }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const orb = createLuminousOrb(0.10, PALETTE.cyan, profile);
    orb.position.set(-1.75 + col * 0.7, yLow + 0.18, -0.54 + (row / Math.max(1, rows - 1)) * 1.08);
    orb.userData.isUpper = false;
    chamberGroup.add(orb);
    return orb;
  });

  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(2.45, -1.52, 0);
  scene.add(gaugeGroup);

  const gaugeBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.5), mats.anodizedBlack);
  gaugeGroup.add(gaugeBase);

  const barGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.0, Math.max(14, Math.round(28 * segScale)));
  barGeo.translate(0, 0.5, 0);

  const barLowerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.cyan,
    emissive: 0x075985,
    emissiveIntensity: 0.65,
    roughness: 0.18
  });
  const barLower = new THREE.Mesh(barGeo, barLowerMat);
  barLower.position.set(-0.55, 0.08, 0);
  barLower.castShadow = true;
  gaugeGroup.add(barLower);

  const barUpperMat = new THREE.MeshStandardMaterial({
    color: PALETTE.crimson,
    emissive: 0x881337,
    emissiveIntensity: 0.75,
    roughness: 0.18
  });
  const barUpper = new THREE.Mesh(barGeo, barUpperMat);
  barUpper.position.set(0.55, 0.08, 0);
  barUpper.castShadow = true;
  gaugeGroup.add(barUpper);

  // Reusable pool of photon packet meshes (avoids allocations/leaks on repeated firing)
  const photonPool = [];
  function acquirePhoton() {
    if (photonPool.length > 0) {
      const mesh = photonPool.pop();
      mesh.visible = true;
      return mesh;
    }
    const mesh = createPhotonPacket3D(PALETTE.crimson, 0.95, 0.09, 2.5, profile.tier);
    chamberGroup.add(mesh);
    return mesh;
  }
  function releasePhoton(mesh) {
    mesh.visible = false;
    photonPool.push(mesh);
  }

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

    state.nUpper = nUpper;
    state.nLower = nLower;
    state.inverted = state.pump >= threshold;

    for (let i = 0; i < atoms.length; i++) {
      atoms[i].userData.isUpper = i < nUpper;
    }

    if (badge && badgeTxt) {
      badge.classList.toggle('inv-state', state.inverted);
      badge.classList.toggle('eq-state', !state.inverted);
      badgeTxt.textContent = state.inverted
        ? `POPULATION INVERSION ACHIEVED (${state.scheme === '3level' ? 'N₂ > N₁' : 'N₃ > N₂'})`
        : `THERMAL EQUILIBRIUM (${state.scheme === '3level' ? 'N₁ > N₂' : 'BELOW THRESHOLD'})`;
    }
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

  const avalancheOffsets = [[-0.35, 0.25], [0.35, -0.25], [0.22, 0.45], [-0.22, -0.45]];
  document.getElementById('s8-fire-btn').addEventListener('click', () => {
    const pMesh = acquirePhoton();
    pMesh.position.set(-2.35, 0.2, 0);
    state.photons.push({ mesh: pMesh, vx: 3.4, cloned: false });
  });

  computeInversion();

  return {
    scene,
    camera,
    target,
    lights,
    update(dt) {
      const { inverted, nUpper, nLower } = state;
      const atomAlpha = Math.min(1, dt * 6);

      for (let i = 0; i < atoms.length; i++) {
        const a = atoms[i];
        const ty = a.userData.isUpper ? yUp + 0.18 : yLow + 0.18;
        a.position.y += (ty - a.position.y) * atomAlpha;
        a.userData.setColor(a.userData.isUpper ? PALETTE.crimson : PALETTE.cyan);
      }

      const barAlpha = Math.min(1, dt * 7);
      const targetHLow = Math.max(0.15, (nLower / atoms.length) * 2.65);
      const targetHUp = Math.max(0.15, (nUpper / atoms.length) * 2.65);
      barLower.scale.y += (targetHLow - barLower.scale.y) * barAlpha;
      barUpper.scale.y += (targetHUp - barUpper.scale.y) * barAlpha;

      if (lastInverted !== inverted) {
        lastInverted = inverted;
        barUpperMat.color.set(inverted ? PALETTE.emerald : PALETTE.crimson);
        barUpperMat.emissive.set(inverted ? 0x065f46 : 0x881337);
      }

      for (let i = state.photons.length - 1; i >= 0; i--) {
        const ph = state.photons[i];
        ph.mesh.position.x += ph.vx * dt;

        if (!ph.cloned && ph.mesh.position.x > -0.35) {
          ph.cloned = true;
          if (!inverted) {
            releasePhoton(ph.mesh);
            state.photons.splice(i, 1);
            state.flashMsg = 'PHOTON ABSORBED (N₁ > N₂) — RAISE PUMPING POWER!';
            state.flashTimer = 2.2;
            continue;
          } else {
            state.flashMsg = 'STIMULATED PHOTON AVALANCHE! (NET OPTICAL GAIN)';
            state.flashTimer = 2.4;
            for (let k = 0; k < avalancheOffsets.length; k++) {
              const [dy, dz] = avalancheOffsets[k];
              const clone = acquirePhoton();
              clone.position.set(ph.mesh.position.x + 0.15, ph.mesh.position.y + dy, dz);
              state.photons.push({ mesh: clone, vx: 3.9, cloned: true });
            }
          }
        }

        if (ph.mesh.position.x > 2.45) {
          releasePhoton(ph.mesh);
          state.photons.splice(i, 1);
        }
      }

      if (hudEl) {
        let nextHud;
        if (state.flashTimer > 0) {
          state.flashTimer -= dt;
          nextHud = state.flashMsg;
        } else {
          const l1 = state.scheme === '3level' ? 'N₁' : 'N₂';
          const l2 = state.scheme === '3level' ? 'N₂' : 'N₃';
          nextHud = `${l1} = ${nLower}  •  ${l2} = ${nUpper}  •  ${inverted ? 'INVERSION READY' : 'ABSORPTION REGIME'}`;
        }
        if (nextHud !== lastHudText) {
          lastHudText = nextHud;
          hudEl.textContent = nextHud;
        }
      }
    }
  };
}
