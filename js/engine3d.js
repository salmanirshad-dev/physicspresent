import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Shared Physically-Based 3D Optical Laboratory Engine (WebGL2)
 * Uses a single shared WebGLRenderer to prevent WebGL context limits while
 * adapting render resolution, shadows, shader complexity, and frame pacing
 * to run smoothly on both high-end and low-end devices.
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
// ADAPTIVE QUALITY PROFILES & DEVICE CAPABILITY DETECTION
// ============================================================================
export const QUALITY_PROFILES = {
  low: {
    tier: 'low',
    label: 'Eco',
    maxDpr: 1.0,
    canvasDpr: 1.25,
    fpsCap: 30,
    shadows: false,
    shadowSize: 0,
    transmission: false,
    clearcoat: false,
    orbBasic: true,
    segScale: 0.55,
    anisotropy: 1
  },
  medium: {
    tier: 'medium',
    label: 'Balanced',
    maxDpr: 1.35,
    canvasDpr: 1.5,
    fpsCap: 60,
    shadows: true,
    shadowSize: 512,
    transmission: false,
    clearcoat: false,
    orbBasic: false,
    segScale: 0.78,
    anisotropy: 4
  },
  high: {
    tier: 'high',
    label: 'HD',
    maxDpr: 2.0,
    canvasDpr: 2.0,
    fpsCap: 60,
    shadows: true,
    shadowSize: 1024,
    transmission: true,
    clearcoat: true,
    orbBasic: false,
    segScale: 1.0,
    anisotropy: 8
  }
};

export function detectInitialTier() {
  try {
    const saved = localStorage.getItem('lasers_perf_mode');
    if (saved && QUALITY_PROFILES[saved]) return saved;
  } catch {
    // Ignore storage access restrictions
  }

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 'low';
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const isSmallViewport = window.innerWidth <= 768;

  if (saveData || cores <= 2 || mem <= 2) {
    return 'low';
  }
  if (cores <= 4 || mem <= 4 || (isCoarse && isSmallViewport)) {
    return 'medium';
  }
  return 'high';
}

// ============================================================================
// PROCEDURAL PBR TEXTURES & SHARED GEOMETRY / MATERIAL CACHES
// ============================================================================
let cachedBreadboardTextures = null;
let cachedGlowTexture = null;
let cachedBenchMaterials = null;
const unitSphereGeoCache = new Map();
const photonGeoCache = new Map();

function getUnitSphereGeo(tier = 'high') {
  if (unitSphereGeoCache.has(tier)) return unitSphereGeoCache.get(tier);
  const wSeg = tier === 'low' ? 10 : tier === 'medium' ? 14 : 18;
  const hSeg = tier === 'low' ? 8 : tier === 'medium' ? 10 : 14;
  const geo = new THREE.SphereGeometry(1, wSeg, hSeg);
  unitSphereGeoCache.set(tier, geo);
  return geo;
}

function getPhotonGeometries(length, amp, waves, tier = 'high') {
  const segMul = tier === 'low' ? 0.5 : tier === 'medium' ? 0.75 : 1;
  const key = `${length}|${amp}|${waves}|${segMul}`;
  if (photonGeoCache.has(key)) return photonGeoCache.get(key);

  const pts = [];
  const curvePts = Math.max(18, Math.round(36 * segMul));
  for (let i = 0; i <= curvePts; i++) {
    const u = i / curvePts;
    const x = (u - 0.5) * length;
    const env = Math.sin(u * Math.PI);
    const y = Math.sin(u * Math.PI * 2 * waves) * amp * env;
    const z = Math.cos(u * Math.PI * 2 * waves) * amp * 0.35 * env;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeSegs = Math.max(20, Math.round(44 * segMul));
  const radialSegs = tier === 'low' ? 6 : 8;
  const coneSegs = tier === 'low' ? 10 : 14;

  const tubeGeo = new THREE.TubeGeometry(curve, tubeSegs, 0.026, radialSegs, false);
  const coneGeo = new THREE.ConeGeometry(0.06, 0.16, coneSegs);
  const entry = { tubeGeo, coneGeo };
  photonGeoCache.set(key, entry);
  return entry;
}

export function getBreadboardTextures(anisotropy = 4) {
  if (cachedBreadboardTextures) {
    if (cachedBreadboardTextures.map.anisotropy !== anisotropy) {
      cachedBreadboardTextures.map.anisotropy = anisotropy;
      cachedBreadboardTextures.map.needsUpdate = true;
    }
    return cachedBreadboardTextures;
  }

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  cCtx.fillStyle = '#181d27';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = 22 + Math.floor(Math.random() * 8);
    cCtx.fillStyle = `rgba(${v + 8}, ${v + 12}, ${v + 20}, 0.22)`;
    cCtx.fillRect(0, y, size, 1);
  }

  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = (gx + 0.5) * step;
      const cy = (gy + 0.5) * step;

      cCtx.strokeStyle = 'rgba(180, 195, 220, 0.22)';
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      cCtx.stroke();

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
  map.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 4);

  cachedBreadboardTextures = { map, roughnessMap };
  return cachedBreadboardTextures;
}

export function getSoftGlowTexture() {
  if (cachedGlowTexture) return cachedGlowTexture;
  const size = 96;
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
// REALISTIC PBR MATERIAL FACTORY (WITH ADAPTIVE GLASS / TRANSMISSION TIERING)
// ============================================================================
function applyGlassTier(mat, useTransmission, useClearcoat, fallbackOpacity, highTransmission) {
  const prevTx = mat.transmission || 0;
  const nextTx = useTransmission ? highTransmission : 0;
  mat.transmission = nextTx;
  mat.clearcoat = useClearcoat ? 1.0 : 0.0;
  if (useTransmission) {
    mat.transparent = false;
    mat.opacity = 1.0;
  } else {
    mat.transparent = true;
    mat.opacity = fallbackOpacity;
  }
  if ((prevTx > 0) !== (nextTx > 0)) {
    mat.needsUpdate = true;
  }
}

export function createMaterials(profile = QUALITY_PROFILES.high) {
  const useTx = profile.transmission;
  const useCc = profile.clearcoat;

  const rubyCrystal = new THREE.MeshPhysicalMaterial({
    color: 0xff224e,
    emissive: 0x550618,
    emissiveIntensity: 0.45,
    metalness: 0.05,
    roughness: 0.08,
    transmission: useTx ? 0.84 : 0,
    ior: 1.77,
    thickness: 1.4,
    clearcoat: useCc ? 1.0 : 0,
    clearcoatRoughness: 0.04,
    attenuationColor: new THREE.Color(0xff1844),
    attenuationDistance: 1.4,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.78
  });

  const opticalGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    metalness: 0.08,
    roughness: 0.06,
    transmission: useTx ? 0.92 : 0,
    ior: 1.52,
    thickness: 0.55,
    clearcoat: useCc ? 1.0 : 0,
    clearcoatRoughness: 0.03,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.34
  });

  const dielectricMirrorFull = new THREE.MeshPhysicalMaterial({
    color: 0xbde8ff,
    metalness: 0.98,
    roughness: 0.04,
    clearcoat: useCc ? 1.0 : 0,
    clearcoatRoughness: 0.02,
    emissive: 0x0a3048,
    emissiveIntensity: 0.25
  });

  const dielectricMirrorPartial = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    metalness: 0.28,
    roughness: 0.06,
    transmission: useTx ? 0.62 : 0,
    ior: 1.65,
    thickness: 0.25,
    clearcoat: useCc ? 1.0 : 0,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.62
  });

  const glassShelfCyan = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x073b58,
    emissiveIntensity: 0.32,
    metalness: 0.1,
    roughness: 0.12,
    transmission: useTx ? 0.72 : 0,
    thickness: 0.3,
    clearcoat: useCc ? 0.9 : 0,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.56
  });

  const glassShelfEmerald = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x064e3b,
    emissiveIntensity: 0.4,
    metalness: 0.1,
    roughness: 0.1,
    transmission: useTx ? 0.72 : 0,
    thickness: 0.35,
    clearcoat: useCc ? 1.0 : 0,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.58
  });

  const glassShelfAmber = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x5c3603,
    emissiveIntensity: 0.35,
    metalness: 0.1,
    roughness: 0.12,
    transmission: useTx ? 0.72 : 0,
    thickness: 0.3,
    clearcoat: useCc ? 0.9 : 0,
    transparent: !useTx,
    opacity: useTx ? 1.0 : 0.56
  });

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
    rubyCrystal,
    opticalGlass,
    dielectricMirrorFull,
    dielectricMirrorPartial,
    glassShelfCyan,
    glassShelfEmerald,
    glassShelfAmber
  };
}

// ============================================================================
// REUSABLE 3D OPTICAL LAB HARDWARE BUILDERS
// ============================================================================

/**
 * Machined anodized optical breadboard table with beveled aluminum trim.
 */
export function createOpticalBench(width = 11, depth = 5.4, y = -1.65, anisotropy = 4) {
  const group = new THREE.Group();
  const tex = getBreadboardTextures(anisotropy);

  if (!cachedBenchMaterials) {
    cachedBenchMaterials = {
      topMat: new THREE.MeshStandardMaterial({
        map: tex.map,
        roughnessMap: tex.roughnessMap,
        metalness: 0.68,
        roughness: 0.42
      }),
      trimMat: new THREE.MeshStandardMaterial({
        color: 0x6c7a8e,
        metalness: 0.85,
        roughness: 0.28
      })
    };
  }

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, depth), cachedBenchMaterials.topMat);
  top.position.y = y;
  top.receiveShadow = true;
  group.add(top);

  const frontTrim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, 0.07, 0.06),
    cachedBenchMaterials.trimMat
  );
  frontTrim.position.set(0, y + 0.09, depth / 2 + 0.02);
  group.add(frontTrim);

  return group;
}

/**
 * Precision kinematic optical mirror mount.
 */
export function createMirrorAssembly({
  radius = 0.72,
  isPartial = false,
  benchY = -1.65,
  mats,
  segScale = 1.0
}) {
  const group = new THREE.Group();
  const radialSegs = Math.max(20, Math.round(44 * segScale));
  const tubSegs = Math.max(10, Math.round(20 * segScale));

  const housing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.08, 0.085, tubSegs, radialSegs),
    mats.anodizedBlack
  );
  housing.rotation.y = Math.PI / 2;
  housing.castShadow = true;
  group.add(housing);

  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.01, 0.032, Math.max(8, Math.round(14 * segScale)), radialSegs),
    mats.machinedAluminum
  );
  bezel.rotation.y = Math.PI / 2;
  group.add(bezel);

  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.09, radialSegs),
    isPartial ? mats.dielectricMirrorPartial : mats.dielectricMirrorFull
  );
  disk.rotation.z = Math.PI / 2;
  disk.castShadow = true;
  group.add(disk);

  const screwSegs = Math.max(10, Math.round(16 * segScale));
  const screwGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.26, screwSegs);
  const s1 = new THREE.Mesh(screwGeo, mats.polishedBrass);
  s1.rotation.z = Math.PI / 2;
  s1.position.set(isPartial ? 0.14 : -0.14, radius * 0.72, radius * 0.45);
  group.add(s1);

  const s2 = new THREE.Mesh(screwGeo, mats.polishedBrass);
  s2.rotation.z = Math.PI / 2;
  s2.position.set(isPartial ? 0.14 : -0.14, -radius * 0.65, -radius * 0.45);
  group.add(s2);

  const postHeight = Math.max(0.4, Math.abs(benchY) - radius - 0.05);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, postHeight, Math.max(12, Math.round(20 * segScale))),
    mats.stainlessSteel
  );
  post.position.y = -(radius + 0.08 + postHeight / 2);
  post.castShadow = true;
  group.add(post);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.14, Math.max(16, Math.round(28 * segScale))),
    mats.anodizedBlack
  );
  base.position.y = benchY + 0.18;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  return group;
}

/**
 * Volumetric Fresnel Laser Beam (FrontSide to avoid 2x additive overdraw).
 */
export function createVolumetricBeam({
  length = 6,
  radius = 0.075,
  color = PALETTE.crimson,
  segScale = 1.0
}) {
  const group = new THREE.Group();
  const segs = Math.max(12, Math.round(24 * segScale));

  const coreGeo = new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, length, segs, 1, true);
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
    depthWrite: false
  });

  const midGeo = new THREE.CylinderGeometry(radius, radius, length, segs, 1, true);
  midGeo.rotateZ(Math.PI / 2);
  const mid = new THREE.Mesh(midGeo, shaderMat);
  group.add(mid);

  const outerGeo = new THREE.CylinderGeometry(radius * 2.5, radius * 2.5, length, segs, 1, true);
  outerGeo.rotateZ(Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  group.add(outer);

  let lastColor = color;
  group.userData = {
    shaderMat,
    outerMat,
    coreMat,
    setColor(hex) {
      if (lastColor === hex) return;
      lastColor = hex;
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
 * Sculpted 3D Luminous Orb (shared unit SphereGeometry + lightweight material)
 */
export function createLuminousOrb(radius = 0.12, color = PALETTE.crimson, profile = QUALITY_PROFILES.high) {
  const group = new THREE.Group();
  const sphereMat = profile.orbBasic
    ? new THREE.MeshBasicMaterial({ color })
    : new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.4,
        roughness: 0.18,
        metalness: 0.08
      });

  const sphere = new THREE.Mesh(getUnitSphereGeo(profile.tier), sphereMat);
  sphere.scale.setScalar(radius);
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

  let lastColor = color;
  group.userData = {
    sphereMat,
    spriteMat,
    setColor(hex) {
      if (lastColor === hex) return;
      lastColor = hex;
      sphereMat.color.set(hex);
      if (sphereMat.emissive) sphereMat.emissive.set(hex);
      spriteMat.color.set(hex);
    }
  };
  return group;
}

/**
 * 3D Sculpted Photon Wavepacket (cached TubeGeometry & ConeGeometry)
 */
export function createPhotonPacket3D(
  color = PALETTE.crimson,
  length = 1.15,
  amp = 0.11,
  waves = 3,
  tier = 'high'
) {
  const group = new THREE.Group();
  const { tubeGeo, coneGeo } = getPhotonGeometries(length, amp, waves, tier);

  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 2.0,
    roughness: 0.15
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  group.add(tube);

  const head = new THREE.Mesh(coneGeo, tubeMat);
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

  let lastColor = color;
  group.userData = {
    setColor(hex) {
      if (lastColor === hex) return;
      lastColor = hex;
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
export function addStudioLighting(scene, isDark = true, profile = QUALITY_PROFILES.high) {
  const hemi = new THREE.HemisphereLight(
    isDark ? 0xdbeafe : 0xffffff,
    isDark ? 0x0f172a : 0x94a3b8,
    isDark ? 0.55 : 0.95
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, isDark ? 2.1 : 2.5);
  key.position.set(5, 8, 6);
  key.castShadow = profile.shadows;
  if (profile.shadowSize > 0) {
    key.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
  }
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
// MASTER SHARED WEBGL2 ENGINE CONTROLLER (LAZY SCENES + ADAPTIVE PERFORMANCE)
// ============================================================================
export class OpticalEngine3D {
  constructor({ onTierChange } = {}) {
    this.qualityMode = 'auto';
    try {
      const saved = localStorage.getItem('lasers_perf_mode');
      if (saved && (saved === 'auto' || QUALITY_PROFILES[saved])) {
        this.qualityMode = saved;
      }
    } catch {
      // Ignore storage errors
    }

    let initialTier = this.qualityMode === 'auto' ? detectInitialTier() : this.qualityMode;

    this.renderer = new THREE.WebGLRenderer({
      antialias: initialTier !== 'low',
      alpha: true,
      powerPreference: initialTier === 'low' ? 'low-power' : 'high-performance'
    });

    // Detect software WebGL rasterizers and force Eco tier
    if (this.qualityMode === 'auto') {
      try {
        const gl = this.renderer.getContext();
        const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(gpuName)) {
            initialTier = 'low';
          }
        }
      } catch {
        // Ignore debug info failure
      }
    }

    this.profile = QUALITY_PROFILES[initialTier];
    this.onTierChange = onTierChange || null;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.profile.maxDpr));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = this.profile.shadows;
    this.renderer.shadowMap.type =
      initialTier === 'medium' ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Procedural Studio HDRI Environment (disposes helper scene immediately)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.materials = createMaterials(this.profile);
    this.extraGlassMaterials = [];
    this.sceneRecords = new Map();
    this.activeSlideIndex = -1;
    this.activeContainer = null;
    this.controls = null;
    this.isDark = document.documentElement.getAttribute('data-theme') !== 'light';

    // Cached viewport dimensions updated via ResizeObserver (avoids per-frame layout reads)
    this.cachedWidth = 0;
    this.cachedHeight = 0;
    this.resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            if (entry.target === this.activeContainer) {
              this.applyResize(entry.contentRect.width, entry.contentRect.height);
            }
          }
        })
      : null;

    // Adaptive FPS monitor (steps down Auto tier if device sustains slow frames)
    this.frameTimeEma = 16.6;
    this.slowFrameStreak = 0;
    this.autoDowngraded = false;

    this.applyDomQualityClass();
  }

  getCanvasDpr() {
    return Math.min(window.devicePixelRatio || 1, this.profile.canvasDpr);
  }

  applyDomQualityClass() {
    const html = document.documentElement;
    html.classList.remove('perf-low', 'perf-medium', 'perf-high');
    html.classList.add(`perf-${this.profile.tier}`);
  }

  registerGlassMaterial(mat, fallbackOpacity = 0.65, highTransmission = 0.65) {
    this.extraGlassMaterials.push({ mat, fallbackOpacity, highTransmission });
  }

  setQualityMode(mode) {
    this.qualityMode = mode;
    try {
      localStorage.setItem('lasers_perf_mode', mode);
    } catch {
      // Ignore storage errors
    }
    this.slowFrameStreak = 0;
    this.frameTimeEma = 16.6;
    const nextTier = mode === 'auto' ? detectInitialTier() : mode;
    this.applyTier(nextTier, false);
  }

  applyTier(tier, isAutoStepDown = false) {
    const nextProfile = QUALITY_PROFILES[tier] || QUALITY_PROFILES.medium;
    const changed = nextProfile.tier !== this.profile.tier;
    this.profile = nextProfile;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, nextProfile.maxDpr));
    this.renderer.shadowMap.enabled = nextProfile.shadows;
    this.renderer.shadowMap.type =
      nextProfile.tier === 'medium' ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.needsUpdate = true;

    // Update shared physical glass materials in-place
    const tx = nextProfile.transmission;
    const cc = nextProfile.clearcoat;
    applyGlassTier(this.materials.rubyCrystal, tx, cc, 0.78, 0.84);
    applyGlassTier(this.materials.opticalGlass, tx, cc, 0.34, 0.92);
    applyGlassTier(this.materials.dielectricMirrorPartial, tx, cc, 0.62, 0.62);
    applyGlassTier(this.materials.glassShelfCyan, tx, cc, 0.56, 0.72);
    applyGlassTier(this.materials.glassShelfEmerald, tx, cc, 0.58, 0.72);
    applyGlassTier(this.materials.glassShelfAmber, tx, cc, 0.56, 0.72);
    this.materials.dielectricMirrorFull.clearcoat = cc ? 1.0 : 0.0;

    for (const item of this.extraGlassMaterials) {
      applyGlassTier(item.mat, tx, cc, item.fallbackOpacity, item.highTransmission);
    }

    getBreadboardTextures(nextProfile.anisotropy);

    for (const rec of this.sceneRecords.values()) {
      if (rec.built && rec.entry.lights) {
        rec.entry.lights.key.castShadow = nextProfile.shadows;
      }
    }

    this.applyDomQualityClass();
    this.resize();

    if (changed && this.onTierChange) {
      this.onTierChange(this.profile, this.qualityMode, isAutoStepDown);
    }
  }

  registerScene(slideIndex, factoryFn) {
    this.sceneRecords.set(slideIndex, {
      factoryFn,
      built: false,
      entry: null
    });
  }

  ensureScene(slideIndex) {
    const rec = this.sceneRecords.get(slideIndex);
    if (!rec) return null;
    if (!rec.built) {
      const entry = rec.factoryFn({
        THREE,
        mats: this.materials,
        envTexture: this.envTexture,
        isDark: this.isDark,
        profile: this.profile,
        registerGlassMaterial: (mat, fallbackOpacity, highTx) =>
          this.registerGlassMaterial(mat, fallbackOpacity, highTx)
      });
      entry.scene.environment = this.envTexture;
      entry.defaultPos = entry.camera.position.clone();
      entry.defaultTarget = (entry.target || new THREE.Vector3(0, 0, 0)).clone();
      rec.entry = entry;
      rec.built = true;
    }
    return rec.entry;
  }

  attachToSlide(slideIndex, containerEl) {
    if (!containerEl) return;

    if (this.activeSlideIndex !== slideIndex && this.activeSlideIndex >= 0) {
      const prevRec = this.sceneRecords.get(this.activeSlideIndex);
      if (prevRec && prevRec.built && prevRec.entry.onDeactivate) {
        prevRec.entry.onDeactivate();
      }
    }

    const entry = this.ensureScene(slideIndex);
    if (!entry) return;

    this.activeSlideIndex = slideIndex;
    if (this.activeContainer && this.resizeObserver && this.activeContainer !== containerEl) {
      this.resizeObserver.unobserve(this.activeContainer);
    }
    this.activeContainer = containerEl;
    if (this.resizeObserver) {
      this.resizeObserver.observe(containerEl);
    }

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
      this.controls.dampingFactor = 0.075;
      this.controls.enablePan = false;
      this.controls.minDistance = entry.minDistance || 3.2;
      this.controls.maxDistance = entry.maxDistance || 14;
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minPolarAngle = 0.22;
      this.controls.target.copy(entry.defaultTarget);
      this.controls.update();
    }

    if (entry.onActivate) entry.onActivate();
    this.resize();
  }

  deactivate() {
    if (this.activeSlideIndex >= 0) {
      const prevRec = this.sceneRecords.get(this.activeSlideIndex);
      if (prevRec && prevRec.built && prevRec.entry.onDeactivate) {
        prevRec.entry.onDeactivate();
      }
    }
  }

  resetActiveCamera() {
    const rec = this.sceneRecords.get(this.activeSlideIndex);
    if (!rec || !rec.built) return;
    const entry = rec.entry;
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
    for (const rec of this.sceneRecords.values()) {
      if (!rec.built) continue;
      const entry = rec.entry;
      if (entry.onThemeChange) entry.onThemeChange(isDark);
      if (entry.lights) {
        entry.lights.hemi.intensity = isDark ? 0.55 : 1.0;
        entry.lights.key.intensity = isDark ? 2.1 : 2.55;
      }
    }
  }

  applyResize(width, height) {
    if (width < 10 || height < 10) return;
    if (Math.abs(width - this.cachedWidth) < 0.5 && Math.abs(height - this.cachedHeight) < 0.5) {
      return;
    }
    this.cachedWidth = width;
    this.cachedHeight = height;

    const rec = this.sceneRecords.get(this.activeSlideIndex);
    if (!rec || !rec.built) return;
    const entry = rec.entry;
    entry.camera.aspect = width / height;
    entry.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  resize() {
    if (!this.activeContainer) return;
    const rect = this.activeContainer.getBoundingClientRect();
    this.cachedWidth = 0; // Force aspect/size sync on explicit resize
    this.applyResize(rect.width, rect.height);
  }

  renderFrame(dt, elapsed) {
    const rec = this.sceneRecords.get(this.activeSlideIndex);
    if (!rec || !rec.built || !this.activeContainer) return;
    if (this.cachedWidth < 10 || this.cachedHeight < 10) return;

    const entry = rec.entry;
    const frameStart = performance.now();

    if (entry.update) {
      entry.update(dt, elapsed, this.controls);
    }
    if (this.controls) {
      this.controls.update();
    }
    this.renderer.render(entry.scene, entry.camera);

    // Lightweight adaptive frame-time monitor in Auto mode
    if (this.qualityMode === 'auto' && this.profile.tier !== 'low') {
      const renderMs = performance.now() - frameStart;
      this.frameTimeEma = this.frameTimeEma * 0.9 + renderMs * 0.1;
      if (this.frameTimeEma > 14 || dt > 0.036) {
        this.slowFrameStreak++;
        if (this.slowFrameStreak >= 45) {
          this.slowFrameStreak = 0;
          this.frameTimeEma = 12;
          const nextTier = this.profile.tier === 'high' ? 'medium' : 'low';
          this.autoDowngraded = true;
          this.applyTier(nextTier, true);
        }
      } else {
        this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
      }
    }
  }
}
