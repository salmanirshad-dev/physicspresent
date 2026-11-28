import {
  PALETTE,
  QUALITY_PROFILES,
  createOpticalBench,
  createLuminousOrb,
  addStudioLighting
} from '../engine3d.js';

/**
 * Slide 5 (formerly Slide 7):
 *  - Metastable State (3D Three-Tier Glass Energy Reservoir & Phonon Coil)
 */

// ============================================================================
// METASTABLE STATE (3D THREE-TIER ENERGY RESERVOIR)
// ============================================================================
export function buildSlide7Scene({ THREE, mats, isDark, profile = QUALITY_PROFILES.high }) {
  const segScale = profile.segScale;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  camera.position.set(1.1, 1.85, 6.4);
  const target = new THREE.Vector3(0, 0.1, 0);
  const lights = addStudioLighting(scene, isDark, profile);

  scene.add(createOpticalBench(10, 5.2, -1.7, profile.anisotropy));

  const yE3 = 1.45;
  const yE2 = 0.22;
  const yE1 = -1.15;

  const tierE3 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 1.5), mats.glassShelfAmber);
  tierE3.position.y = yE3;
  scene.add(tierE3);

  const metaShelfGroup = new THREE.Group();
  scene.add(metaShelfGroup);

  const tierE2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.75), mats.glassShelfEmerald);
  tierE2.position.y = yE2;
  metaShelfGroup.add(tierE2);

  const coilPts = [];
  const coilSteps = Math.max(28, Math.round(48 * segScale));
  for (let i = 0; i <= coilSteps; i++) {
    const u = i / coilSteps;
    const a = u * Math.PI * 6;
    coilPts.push(new THREE.Vector3(2.35 + Math.cos(a) * 0.16, yE3 - 0.1 - u * (yE3 - yE2 - 0.2), Math.sin(a) * 0.16));
  }
  const phononCoil = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), coilSteps, 0.028, 7, false),
    new THREE.MeshStandardMaterial({ color: PALETTE.amber, emissive: PALETTE.amber, emissiveIntensity: 1.5 })
  );
  metaShelfGroup.add(phononCoil);

  const tierE1 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.75), mats.glassShelfCyan);
  tierE1.position.y = yE1;
  scene.add(tierE1);

  // Shared halo geometry & material across all atoms
  const sharedHaloGeo = new THREE.TorusGeometry(0.18, 0.018, 8, Math.max(14, Math.round(24 * segScale)));
  const sharedHaloMat = new THREE.MeshBasicMaterial({ color: PALETTE.emerald, transparent: true, opacity: 0.9 });

  const atomCount = Math.max(10, Math.round(18 * segScale));
  const cols = Math.ceil(atomCount / 2);
  const atoms = Array.from({ length: atomCount }, (_, i) => {
    const orb = createLuminousOrb(0.105, PALETTE.cyan, profile);
    const halo = new THREE.Mesh(sharedHaloGeo, sharedHaloMat);
    halo.rotation.x = Math.PI / 2;
    halo.visible = false;
    orb.add(halo);

    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = -2.0 + col * (4.0 / Math.max(1, cols - 1));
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
  let lastHudText = '';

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
      const targetScale = state.hasMetastable ? 1.0 : 0.001;
      metaShelfGroup.scale.x += (targetScale - metaShelfGroup.scale.x) * Math.min(1, dt * 6);
      metaShelfGroup.visible = metaShelfGroup.scale.x > 0.02;

      let metaCount = 0;
      const groundAlpha = Math.min(1, dt * 8);

      for (let i = 0; i < atoms.length; i++) {
        const p = atoms[i];
        p.timer += dt;
        if (p.stage === 'ground') {
          p.orb.position.y += (yE1 + 0.16 - p.orb.position.y) * groundAlpha;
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
      }

      if (hudEl) {
        const txt = state.hasMetastable
          ? `METASTABLE RESERVOIR: ${metaCount} ATOMS TRAPPED IN E₂ (τ ≈ 10⁻³ s)`
          : 'NO METASTABLE SHELF: 0 ACCUMULATION — LASER CANNOT START';
        if (txt !== lastHudText) {
          lastHudText = txt;
          hudEl.textContent = txt;
        }
      }
    }
  };
}
