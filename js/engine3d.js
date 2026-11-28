import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Shared Physically-Based 3D Optical Laboratory Engine (WebGL2)
 * Uses a single shared WebGLRenderer to prevent Chrome WebGL context limits
 * while rendering 10 distinct, realistic PBR optical hardware scenes at 60fps.
 */

export const PALETTE = {
  crimson: 0xff2d55,
  crimsonHex: '#FF2D55',
  cyan: 0x0ea5e9,
  cyanHex: '#0EA5E9',
  emerald: 0x10b981,
  emeraldHex: '#10B981',
  amber: 0xf59e0b,
  amberHex: '#F59E0B',
  cobalt: 0x2563eb,
  white: 0xffffff
};

// ============================================================================
// PROCEDURAL PBR TEXTURES (Optical Breadboard, Brushed Metal, Soft Glow)
// ============================================================================
let cachedBreadboardTextures = null;
let cachedGlowTexture = null;

export function getBreadboardTextures() {
  if (cachedBreadboardTextures) return cachedBreadboardTextures;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  // Anodized machined dark slate base with subtle brushed grain
  cCtx.fillStyle = '#181d27';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = 22 + Math.floor(Math.random() * 8);
    cCtx.fillStyle = `rgba(${v + 8}, ${v + 12}, ${v + 20}, 0.22)`;
    cCtx.fillRect(0, y, size, 1);
  }

  // Precision M6 threaded optical breadboard holes (4x4 grid per tile)
  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = (gx + 0.5) * step;
      const cy = (gy + 0.5) * step;

      // Chamfered metallic bevel ring
      cCtx.strokeStyle = 'rgba(180, 195, 220, 0.22)';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      cCtx.stroke();

      // Dark tapped thread recess
      cCtx.fillStyle = '#07090d';
      cCtx.beginPath();
      cCtx.arc(cx, cy, 4.6, 0, Math.PI * 2);
      cCtx.fill();

      rCtx.fillStyle = '#f0f0f0';
      rCtx.beginPath();
      rCtx.arc(cx, cy, 5.2, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 4);

  cachedBreadboardTextures = { map, roughnessMap };
  return cachedBreadboardTextures;
}

export function getSoftGlowTexture() {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  cachedGlowTexture = new THREE.CanvasTexture(canvas);
  return cachedGlowTexture;
}

// ============================================================================
// REALISTIC PBR MATERIAL FACTORY
// ============================================================================
export function createMaterials() {
  return {
    anodizedBlack: new THREE.MeshStandardMaterial({
      color: 0x1a1f29,
      metalness: 0.85,
      roughness: 0.28
    }),
    machinedAluminum: new THREE.MeshStandardMaterial({
      color: 0xc8d1dc,
      metalness: 0.92,
      roughness: 0.20
    }),
    stainlessSteel: new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      metalness: 0.96,
      roughness: 0.14
    }),
    polishedBrass: new THREE.MeshStandardMaterial({
      color: 0xd4a442,
      metalness: 0.92,
      roughness: 0.18
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xc87544,
      metalness: 0.9,
      roughness: 0.22
    }),
    rubyCrystal: new THREE.MeshPhysicalMaterial({
      color: 0xff224e,
      emissive: 0x550618,
      emissiveIntensity: 0.45,
      metalness: 0.02,
      roughness: 0.06,
      transmission: 0.84,
      ior: 1.77,
      thickness: 1.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      attenuationColor: new THREE.Color(0xff1844),
      attenuationDistance: 1.4
    }),
    opticalGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      metalness: 0.0,
      roughness: 0.04,
      transmission: 0.92,
      ior: 1.52,
      thickness: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03
    }),
    dielectricMirrorFull: new THREE.MeshPhysicalMaterial({
      color: 0xbde8ff,
      metalness: 0.98,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      emissive: 0x0a3048,
      emissiveIntensity: 0.25
    }),
    dielectricMirrorPartial: new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      metalness: 0.25,
      roughness: 0.05,
      transmission: 0.62,
      ior: 1.65,
      thickness: 0.25,
      clearcoat: 1.0,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.18
    }),
    glassShelfCyan: new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x073b58,
      emissiveIntensity: 0.32,
      metalness: 0.1,
      roughness: 0.12,
      transmission: 0.72,
      thickness: 0.3,
      clearcoat: 0.9
    }),
    glassShelfEmerald: new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x064e3b,
      emissiveIntensity: 0.4,
      metalness: 0.1,
      roughness: 0.1,
      transmission: 0.72,
      thickness: 0.35,
      clearcoat: 1.0
    }),
    glassShelfAmber: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x5c3603,
      emissiveIntensity: 0.35,
      metalness: 0.1,
      roughness: 0.12,
      transmission: 0.72,
      thickness: 0.3,
      clearcoat: 0.9
    })
  };
}

// ============================================================================
// REUSABLE 3D OPTICAL LAB HARDWARE BUILDERS
// ============================================================================

/**
 * Machined anodized optical breadboard table with beveled aluminum trim.
 */
export function createOpticalBench(width = 11, depth = 5.4, y = -1.65) {
  const group = new THREE.Group();
  const tex = getBreadboardTextures();

  const topGeo = new THREE.BoxGeometry(width, 0.22, depth);
  const topMat = new THREE.MeshStandardMaterial({
    map: tex.map,
    roughnessMap: tex.roughnessMap,
    metalness: 0.68,
    roughness: 0.42
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = y;
  top.receiveShadow = true;
  group.add(top);

  // Subtle brushed aluminum perimeter bevel rail
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x6c7a8e,
    metalness: 0.85,
    roughness: 0.28
  });
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, 0.06), trimMat);
  frontTrim.position.set(0, y + 0.09, depth / 2 + 0.02);
  group.add(frontTrim);

  return group;
}

/**
 * Precision kinematic optical mirror mount (anodized aluminum ring, steel post,
 * micrometer thumbscrews, and coated dielectric optic).
 */
export function createMirrorAssembly({ radius = 0.72, isPartial = false, benchY = -1.65, mats }) {
  const group = new THREE.Group();

  // Outer anodized aluminum mount ring
  const housing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.08, 0.085, 24, 48),
    mats.anodizedBlack
  );
  housing.rotation.y = Math.PI / 2;
  housing.castShadow = true;
  group.add(housing);

  // Inner machined silver retaining bezel
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.01, 0.032, 16, 48),
    mats.machinedAluminum
  );
  bezel.rotation.y = Math.PI / 2;
  group.add(bezel);

  // Coated optical mirror disk
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.09, 48),
    isPartial ? mats.dielectricMirrorPartial : mats.dielectricMirrorFull
  );
  disk.rotation.z = Math.PI / 2;
  disk.castShadow = true;
  group.add(disk);

  // Brass micrometer fine-adjustment thumbscrews (top & back-corner)
  const screwGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.26, 18);
  const s1 = new THREE.Mesh(screwGeo, mats.polishedBrass);
  s1.rotation.z = Math.PI / 2;
  s1.position.set(isPartial ? 0.14 : -0.14, radius * 0.72, radius * 0.45);
  group.add(s1);

  const s2 = new THREE.Mesh(screwGeo, mats.polishedBrass);
  s2.rotation.z = Math.PI / 2;
  s2.position.set(isPartial ? 0.14 : -0.14, -radius * 0.65, -radius * 0.45);
  group.add(s2);

  // Stainless steel pedestal post down to optical bench
  const postHeight = Math.max(0.4, Math.abs(benchY) - radius - 0.05);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, postHeight, 24),
    mats.stainlessSteel
  );
  post.position.y = -(radius + 0.08 + postHeight / 2);
  post.castShadow = true;
  group.add(post);

  // Clamping base flange on the optical table
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.14, 32),
    mats.anodizedBlack
  );
  base.position.y = benchY + 0.18;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  return group;
}

/**
 * Volumetric Fresnel Laser Beam (custom GLSL shader with hot white core,
 * glowing optical halo, and subtle travelling phase pulse).
 */
export function createVolumetricBeam({ length = 6, radius = 0.075, color = PALETTE.crimson }) {
  const group = new THREE.Group();

  // Hot coherent inner core
  const coreGeo = new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, length, 24, 1, true);
  coreGeo.rotateZ(Math.PI / 2);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  // Mid volumetric shader sheath
  const shaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uIntensity: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      void main() {
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.65);
        float pulse = 0.88 + 0.12 * sin(vUv.y * 42.0 - uTime * 10.0);
        float alpha = fresnel * 0.72 * pulse * uIntensity;
        gl_FragColor = vec4(uColor * (1.25 * uIntensity), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const midGeo = new THREE.CylinderGeometry(radius, radius, length, 28, 1, true);
  midGeo.rotateZ(Math.PI / 2);
  const mid = new THREE.Mesh(midGeo, shaderMat);
  group.add(mid);

  // Soft outer atmospheric bloom aura
  const outerGeo = new THREE.CylinderGeometry(radius * 2.5, radius * 2.5, length, 24, 1, true);
  outerGeo.rotateZ(Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  group.add(outer);

  group.userData = {
    shaderMat,
    outerMat,
    coreMat,
    setColor(hex) {
      shaderMat.uniforms.uColor.value.set(hex);
      outerMat.color.set(hex);
    },
    update(t, intensity = 1.0) {
      shaderMat.uniforms.uTime.value = t;
      shaderMat.uniforms.uIntensity.value = intensity;
      outerMat.opacity = 0.16 * intensity;
      coreMat.opacity = 0.95 * intensity;
    }
  };
  return group;
}

/**
 * Sculpted 3D Luminous Orb (Atom / Electron / Photon Core) with halo sprite
 */
export function createLuminousOrb(radius = 0.12, color = PALETTE.crimson) {
  const group = new THREE.Group();
  const sphereMat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.4,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 24), sphereMat);
  group.add(sphere);

  const spriteMat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture(),
    color,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(radius * 5.2, radius * 5.2, 1);
  group.add(sprite);

  group.userData = {
    sphereMat,
    spriteMat,
    setColor(hex) {
      sphereMat.color.set(hex);
      sphereMat.emissive.set(hex);
      spriteMat.color.set(hex);
    }
  };
  return group;
}

/**
 * 3D Sculpted Photon Wavepacket (glowing sinusoidal 3D tube + arrowhead cone)
 */
export function createPhotonPacket3D(color = PALETTE.crimson, length = 1.15, amp = 0.11, waves = 3) {
  const group = new THREE.Group();
  const pts = [];
  const segs = 40;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = (u - 0.5) * length;
    const env = Math.sin(u * Math.PI);
    const y = Math.sin(u * Math.PI * 2 * waves) * amp * env;
    const z = Math.cos(u * Math.PI * 2 * waves) * amp * 0.35 * env;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.026, 10, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 2.0,
    roughness: 0.15
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  group.add(tube);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.16, 16),
    tubeMat
  );
  head.rotation.z = -Math.PI / 2;
  head.position.x = length / 2 + 0.06;
  group.add(head);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSoftGlowTexture(),
      color,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glow.scale.set(length * 1.1, 0.55, 1);
  group.add(glow);

  group.userData = {
    setColor(hex) {
      tubeMat.color.set(hex);
      tubeMat.emissive.set(hex);
      glow.material.color.set(hex);
    }
  };
  return group;
}

/**
 * Create a clean studio 3-point lighting rig for any Three.js scene
 */
export function addStudioLighting(scene, isDark = true) {
  const hemi = new THREE.HemisphereLight(
    isDark ? 0xdbeafe : 0xffffff,
    isDark ? 0x0f172a : 0x94a3b8,
    isDark ? 0.55 : 0.95
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, isDark ? 2.1 : 2.5);
  key.position.set(5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 25;
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x38bdf8, isDark ? 1.15 : 0.8);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const fill = new THREE.PointLight(0xff2d55, isDark ? 1.4 : 0.9, 14);
  fill.position.set(0, 1.2, 2.8);
  scene.add(fill);

  return { hemi, key, rim, fill };
}

// ============================================================================
// MASTER SHARED WEBGL2 ENGINE CONTROLLER
// ============================================================================
export class OpticalEngine3D {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Procedural Studio HDRI Environment for realistic metallic & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.materials = createMaterials();
    this.scenes = new Map();
    this.activeSlideIndex = -1;
    this.activeContainer = null;
    this.controls = null;
    this.isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  }

  registerScene(slideIndex, factoryFn) {
    const entry = factoryFn({
      THREE,
      mats: this.materials,
      envTexture: this.envTexture,
      isDark: this.isDark
    });
    entry.scene.environment = this.envTexture;
    entry.defaultPos = entry.camera.position.clone();
    entry.defaultTarget = (entry.target || new THREE.Vector3(0, 0, 0)).clone();
    this.scenes.set(slideIndex, entry);
  }

  attachToSlide(slideIndex, containerEl) {
    if (!containerEl) return;
    const entry = this.scenes.get(slideIndex);
    if (!entry) return;

    this.activeSlideIndex = slideIndex;
    this.activeContainer = containerEl;

    if (this.renderer.domElement.parentElement !== containerEl) {
      containerEl.prepend(this.renderer.domElement);
    }

    if (this.controls) {
      this.controls.dispose();
      this.controls = null;
    }

    if (entry.enableOrbit !== false) {
      this.controls = new OrbitControls(entry.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.065;
      this.controls.enablePan = false;
      this.controls.minDistance = entry.minDistance || 3.2;
      this.controls.maxDistance = entry.maxDistance || 14;
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minPolarAngle = 0.22;
      this.controls.target.copy(entry.defaultTarget);
      this.controls.update();
    }

    this.resize();
  }

  resetActiveCamera() {
    const entry = this.scenes.get(this.activeSlideIndex);
    if (!entry) return;
    entry.camera.position.copy(entry.defaultPos);
    if (this.controls) {
      this.controls.target.copy(entry.defaultTarget);
      this.controls.update();
    } else {
      entry.camera.lookAt(entry.defaultTarget);
    }
  }

  setTheme(isDark) {
    this.isDark = isDark;
    this.renderer.toneMappingExposure = isDark ? 1.18 : 1.06;
    for (const entry of this.scenes.values()) {
      if (entry.onThemeChange) entry.onThemeChange(isDark);
      if (entry.lights) {
        entry.lights.hemi.intensity = isDark ? 0.55 : 1.0;
        entry.lights.key.intensity = isDark ? 2.1 : 2.55;
      }
    }
  }

  resize() {
    if (!this.activeContainer) return;
    const rect = this.activeContainer.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const entry = this.scenes.get(this.activeSlideIndex);
    if (!entry) return;

    entry.camera.aspect = rect.width / rect.height;
    entry.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height, false);
  }

  renderFrame(dt, elapsed) {
    const entry = this.scenes.get(this.activeSlideIndex);
    if (!entry || !this.activeContainer) return;
    const rect = this.activeContainer.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    // Keep aspect ratio synced if panel resized
    if (Math.abs(entry.camera.aspect - rect.width / rect.height) > 0.01) {
      this.resize();
    }

    if (entry.update) {
      entry.update(dt, elapsed, this.controls);
    }
    if (this.controls) {
      this.controls.update();
    }
    this.renderer.render(entry.scene, entry.camera);
  }
}
