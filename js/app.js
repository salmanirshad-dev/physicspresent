import { OpticalEngine3D } from './engine3d.js';
import {
  buildSlide1Scene,
  buildSlide2Scene,
  buildSlide3Scene,
  buildSlide4Scene
} from './scenes/scenes-core.js';
import { buildSlide7Scene } from './scenes/scenes-medium-pump.js';
import { buildSlide8Scene } from './scenes/scenes-gain-resonator.js';

/**
 * LASERS — Presentation Deck Controller, Lazy 3D Engine Orchestrator,
 * Laser Pointer Overlay & O(1) Incremental Rough Whiteboard Engine
 */

const COLORS = { crimson: '#FF2D55' };

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  const msg = document.getElementById('toast-msg');
  if (!toast || !msg) return;
  msg.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ============================================================================
// 1. INITIALIZE SHARED WEBGL2 ENGINE & REGISTER LAZY SCENES
// ============================================================================
const qualityLabelEl = document.getElementById('quality-label');
function updateQualityBadge(profile, mode) {
  if (!qualityLabelEl) return;
  qualityLabelEl.textContent = mode === 'auto' ? `Auto · ${profile.label}` : profile.label;
}

const engine3d = new OpticalEngine3D({
  onTierChange(profile, mode, isAutoStepDown) {
    updateQualityBadge(profile, mode);
    resizeLaserCanvas();
    const active = slides[currentIndex];
    if (active && active.type === 'whiteboard' && active.wbState) {
      active.wbState.redraw();
    }
    if (isAutoStepDown) {
      showToast(`Performance adjusted to ${profile.label} mode`);
    }
  }
});

updateQualityBadge(engine3d.profile, engine3d.qualityMode);

engine3d.registerScene(0, buildSlide1Scene);
engine3d.registerScene(1, buildSlide2Scene);
engine3d.registerScene(2, buildSlide3Scene);
engine3d.registerScene(3, buildSlide4Scene);
engine3d.registerScene(4, buildSlide7Scene);
engine3d.registerScene(5, buildSlide8Scene);

document.querySelectorAll('.hud-reset-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    engine3d.resetActiveCamera();
    showToast('3D Camera Reset');
  });
});

// ============================================================================
// 2. DECK MANAGEMENT (10 CORE SLIDES + DYNAMIC WHITEBOARD SLIDES)
// ============================================================================
const stageEl = document.getElementById('slide-stage');
const counterTextEl = document.getElementById('counter-text');
const progressFillEl = document.getElementById('progress-fill');
const overviewModal = document.getElementById('overview-modal');
const overviewGrid = document.getElementById('overview-grid');

const slides = [];
let currentIndex = 0;
let wbCounter = 0;

Array.from(stageEl.querySelectorAll('.slide[data-core-index]')).forEach((el) => {
  const coreIndex = Number(el.dataset.coreIndex);
  slides.push({
    id: 'core-' + coreIndex,
    type: 'core',
    coreIndex,
    title: el.dataset.title || `Slide ${coreIndex + 1}`,
    sub: el.dataset.sub || '',
    el,
    viewportEl: el.querySelector('.sim-3d-target')
  });
});

function updateDeckUI() {
  const total = slides.length;
  const curNum = String(currentIndex + 1).padStart(2, '0');
  const totNum = String(total).padStart(2, '0');
  counterTextEl.textContent = `${curNum} / ${totNum}`;
  progressFillEl.style.width = `${((currentIndex + 1) / total) * 100}%`;

  slides.forEach((s, idx) => {
    s.el.classList.remove('active', 'prev-out');
    if (idx === currentIndex) s.el.classList.add('active');
    else if (idx < currentIndex) s.el.classList.add('prev-out');
  });

  const active = slides[currentIndex];
  if (active && active.type === 'core' && active.viewportEl) {
    engine3d.attachToSlide(active.coreIndex, active.viewportEl);
    requestAnimationFrame(() => engine3d.resize());
  } else {
    engine3d.deactivate();
    if (active && active.type === 'whiteboard' && active.wbState) {
      requestAnimationFrame(() => active.wbState.redraw());
    }
  }
  syncLoopState();
}

function goToSlide(index) {
  const clamped = Math.max(0, Math.min(slides.length - 1, index));
  if (clamped === currentIndex && slides[clamped].el.classList.contains('active')) return;
  currentIndex = clamped;
  updateDeckUI();
}

function nextSlide() {
  if (currentIndex < slides.length - 1) goToSlide(currentIndex + 1);
}

function prevSlide() {
  if (currentIndex > 0) goToSlide(currentIndex - 1);
}

// ============================================================================
// 3. INTERACTIVE PURE WHITE PAGE (O(1) INCREMENTAL BACKING CANVAS)
// ============================================================================
function drawStrokeOnCtx(targetCtx, stroke, width, height) {
  const pts = stroke.points;
  if (!pts.length) return;
  targetCtx.save();
  targetCtx.lineCap = 'round';
  targetCtx.lineJoin = 'round';
  targetCtx.strokeStyle = stroke.eraser ? '#FFFFFF' : stroke.color;
  targetCtx.lineWidth = stroke.eraser ? stroke.size * 3.8 : stroke.size;
  targetCtx.beginPath();

  if (pts.length === 1) {
    targetCtx.arc(pts[0].x * width, pts[0].y * height, targetCtx.lineWidth / 2, 0, Math.PI * 2);
    targetCtx.fillStyle = targetCtx.strokeStyle;
    targetCtx.fill();
  } else {
    targetCtx.moveTo(pts[0].x * width, pts[0].y * height);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = ((pts[i].x + pts[i + 1].x) / 2) * width;
      const yc = ((pts[i].y + pts[i + 1].y) / 2) * height;
      targetCtx.quadraticCurveTo(pts[i].x * width, pts[i].y * height, xc, yc);
    }
    const last = pts[pts.length - 1];
    targetCtx.lineTo(last.x * width, last.y * height);
    targetCtx.stroke();
  }
  targetCtx.restore();
}

function createWhiteboardSlide() {
  wbCounter += 1;
  const wbId = 'wb-' + Date.now() + '-' + wbCounter;
  const section = document.createElement('section');
  section.className = 'slide slide-whiteboard';
  section.dataset.wbId = wbId;

  section.innerHTML = `
    <canvas class="wb-canvas"></canvas>
    <div class="wb-toolbar" role="toolbar" aria-label="Whiteboard drawing tools">
      <span class="wb-badge">Rough Page #${wbCounter}</span>
      <div class="wb-sep"></div>
      <button class="wb-swatch active" data-color="#0F172A" style="background:#0F172A;" title="Black Ink"></button>
      <button class="wb-swatch" data-color="#FF2D55" style="background:#FF2D55;" title="Ruby Crimson"></button>
      <button class="wb-swatch" data-color="#0EA5E9" style="background:#0EA5E9;" title="Optical Blue"></button>
      <button class="wb-swatch" data-color="#10B981" style="background:#10B981;" title="Emerald Green"></button>
      <div class="wb-sep"></div>
      <button class="wb-btn" data-size="2.2" title="Fine Pen">Fine</button>
      <button class="wb-btn active" data-size="4.5" title="Medium Pen">Med</button>
      <button class="wb-btn" data-size="9" title="Bold Marker">Bold</button>
      <div class="wb-sep"></div>
      <button class="wb-btn" data-action="eraser">Eraser</button>
      <button class="wb-btn" data-action="grid">Dot Grid</button>
      <button class="wb-btn" data-action="undo">Undo</button>
      <button class="wb-btn" data-action="clear">Clear</button>
      <div class="wb-sep"></div>
      <button class="wb-btn danger" data-action="remove">Remove Page</button>
    </div>
  `;

  stageEl.appendChild(section);
  const canvas = section.querySelector('.wb-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  // Offscreen backing canvas caches background + dot grid + committed strokes
  const committedCanvas = document.createElement('canvas');
  const committedCtx = committedCanvas.getContext('2d', { alpha: false });

  let cachedRect = { width: 0, height: 0, left: 0, top: 0 };
  let drawRafPending = false;

  const wbState = {
    strokes: [],
    activeStroke: null,
    color: '#0F172A',
    size: 4.5,
    isEraser: false,
    showDots: false,
    isDrawing: false,
    ensureMetrics(forceRebuild = false) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      cachedRect = rect;
      const dpr = engine3d.getCanvasDpr();
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH || forceRebuild) {
        canvas.width = targetW;
        canvas.height = targetH;
        committedCanvas.width = targetW;
        committedCanvas.height = targetH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        committedCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return true;
      }
      return false;
    },
    rebuildCommitted() {
      if (!cachedRect.width || !cachedRect.height) return;
      const { width, height } = cachedRect;
      committedCtx.fillStyle = '#FFFFFF';
      committedCtx.fillRect(0, 0, width, height);

      if (wbState.showDots) {
        committedCtx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        const gap = 28;
        committedCtx.beginPath();
        for (let x = gap; x < width; x += gap) {
          for (let y = gap; y < height; y += gap) {
            committedCtx.moveTo(x + 1.15, y);
            committedCtx.arc(x, y, 1.15, 0, Math.PI * 2);
          }
        }
        committedCtx.fill();
      }

      for (let i = 0; i < wbState.strokes.length; i++) {
        drawStrokeOnCtx(committedCtx, wbState.strokes[i], width, height);
      }
    },
    compositeFrame() {
      if (!cachedRect.width || !cachedRect.height) return;
      ctx.drawImage(committedCanvas, 0, 0, cachedRect.width, cachedRect.height);
      if (wbState.activeStroke) {
        drawStrokeOnCtx(ctx, wbState.activeStroke, cachedRect.width, cachedRect.height);
      }
    },
    scheduleFrame() {
      if (drawRafPending) return;
      drawRafPending = true;
      requestAnimationFrame(() => {
        drawRafPending = false;
        wbState.compositeFrame();
      });
    },
    redraw() {
      const sizeChanged = wbState.ensureMetrics(false);
      if (sizeChanged || !committedCanvas.width) {
        wbState.rebuildCommitted();
      }
      wbState.compositeFrame();
    }
  };

  function getNormPos(e) {
    if (!cachedRect.width) cachedRect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - cachedRect.left) / cachedRect.width,
      y: (e.clientY - cachedRect.top) / cachedRect.height
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    wbState.ensureMetrics(false);
    wbState.isDrawing = true;
    wbState.activeStroke = {
      color: wbState.color,
      size: wbState.size,
      eraser: wbState.isEraser,
      points: [getNormPos(e)]
    };
    wbState.compositeFrame();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!wbState.isDrawing || !wbState.activeStroke) return;
    wbState.activeStroke.points.push(getNormPos(e));
    wbState.scheduleFrame();
  });

  function finishStroke() {
    if (!wbState.isDrawing) return;
    wbState.isDrawing = false;
    if (wbState.activeStroke && wbState.activeStroke.points.length) {
      wbState.strokes.push(wbState.activeStroke);
      drawStrokeOnCtx(committedCtx, wbState.activeStroke, cachedRect.width, cachedRect.height);
    }
    wbState.activeStroke = null;
    wbState.compositeFrame();
  }

  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);

  const toolbar = section.querySelector('.wb-toolbar');
  const swatches = toolbar.querySelectorAll('.wb-swatch');
  const sizeBtns = toolbar.querySelectorAll('[data-size]');
  const eraserBtn = toolbar.querySelector('[data-action="eraser"]');
  const gridBtn = toolbar.querySelector('[data-action="grid"]');

  swatches.forEach((btn) => {
    btn.addEventListener('click', () => {
      wbState.color = btn.dataset.color;
      wbState.isEraser = false;
      eraserBtn.classList.remove('active');
      swatches.forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wbState.size = Number(btn.dataset.size);
      sizeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  eraserBtn.addEventListener('click', () => {
    wbState.isEraser = !wbState.isEraser;
    eraserBtn.classList.toggle('active', wbState.isEraser);
  });

  gridBtn.addEventListener('click', () => {
    wbState.showDots = !wbState.showDots;
    gridBtn.classList.toggle('active', wbState.showDots);
    wbState.rebuildCommitted();
    wbState.compositeFrame();
  });

  toolbar.querySelector('[data-action="undo"]').addEventListener('click', () => {
    wbState.strokes.pop();
    wbState.rebuildCommitted();
    wbState.compositeFrame();
  });

  toolbar.querySelector('[data-action="clear"]').addEventListener('click', () => {
    wbState.strokes = [];
    wbState.rebuildCommitted();
    wbState.compositeFrame();
    showToast('Whiteboard cleared');
  });

  toolbar.querySelector('[data-action="remove"]').addEventListener('click', () => {
    const idx = slides.findIndex((s) => s.id === wbId);
    if (idx !== -1) {
      slides[idx].el.remove();
      slides.splice(idx, 1);
      currentIndex = Math.max(0, Math.min(currentIndex, slides.length - 1));
      updateDeckUI();
      showToast('White page removed');
    }
  });

  const slideObj = {
    id: wbId,
    type: 'whiteboard',
    title: `White Page #${wbCounter}`,
    sub: 'Interactive Rough Whiteboard',
    el: section,
    wbState
  };

  const insertAt = currentIndex + 1;
  slides.splice(insertAt, 0, slideObj);
  goToSlide(insertAt);
  setTimeout(() => wbState.redraw(), 60);
  showToast(`Inserted White Page #${wbCounter}`);
}

// ============================================================================
// 4. LASER POINTER FULLSCREEN OVERLAY (PRE-RENDERED GLOW + IDLE ZERO-CLEAR)
// ============================================================================
const laserCanvas = document.getElementById('laser-overlay');
const laserCtx = laserCanvas.getContext('2d');
let laserEnabled = false;
let laserTrail = [];
let laserPos = { x: -100, y: -100 };

// Pre-render radial laser glow once onto a tiny offscreen canvas
const laserGlowSprite = document.createElement('canvas');
laserGlowSprite.width = 48;
laserGlowSprite.height = 48;
{
  const gCtx = laserGlowSprite.getContext('2d');
  const grad = gCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
  grad.addColorStop(0, COLORS.crimson);
  grad.addColorStop(0.35, 'rgba(255,45,85,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 48, 48);
}

function resizeLaserCanvas() {
  const dpr = engine3d.getCanvasDpr();
  laserCanvas.width = Math.round(window.innerWidth * dpr);
  laserCanvas.height = Math.round(window.innerHeight * dpr);
  laserCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeLaserCanvas();

window.addEventListener('pointermove', (e) => {
  if (!laserEnabled) return;
  laserPos.x = e.clientX;
  laserPos.y = e.clientY;
  laserTrail.push({ x: e.clientX, y: e.clientY, born: performance.now() });
  if (laserTrail.length > 26) laserTrail.shift();
}, { passive: true });

function renderLaserPointer(now) {
  if (!laserEnabled) return;
  laserCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  while (laserTrail.length && now - laserTrail[0].born >= 240) {
    laserTrail.shift();
  }

  if (laserTrail.length > 1) {
    laserCtx.strokeStyle = COLORS.crimson;
    laserCtx.lineCap = 'round';
    for (let i = 1; i < laserTrail.length; i++) {
      const p0 = laserTrail[i - 1];
      const p1 = laserTrail[i];
      const life = 1 - (now - p1.born) / 240;
      laserCtx.globalAlpha = life * 0.55;
      laserCtx.lineWidth = Math.max(1.5, life * 7);
      laserCtx.beginPath();
      laserCtx.moveTo(p0.x, p0.y);
      laserCtx.lineTo(p1.x, p1.y);
      laserCtx.stroke();
    }
    laserCtx.globalAlpha = 1;
  }

  if (laserPos.x > -10) {
    laserCtx.drawImage(laserGlowSprite, laserPos.x - 24, laserPos.y - 24, 48, 48);
    laserCtx.fillStyle = '#FFFFFF';
    laserCtx.beginPath();
    laserCtx.arc(laserPos.x, laserPos.y, 3.5, 0, Math.PI * 2);
    laserCtx.fill();
  }
}

// ============================================================================
// 5. OVERVIEW MODAL, THEME, QUALITY MODE, FULLSCREEN & KEYBOARD SHORTCUTS
// ============================================================================
function openOverview() {
  overviewGrid.innerHTML = '';
  const frag = document.createDocumentFragment();
  slides.forEach((s, idx) => {
    const tile = document.createElement('button');
    tile.className = 'overview-tile' + (idx === currentIndex ? ' current' : '') + (s.type === 'whiteboard' ? ' wb-tile' : '');
    tile.innerHTML = `
      <span class="overview-num">SLIDE ${String(idx + 1).padStart(2, '0')}</span>
      <span class="overview-name">${s.title}</span>
      <span class="overview-sub">${s.sub}</span>
    `;
    tile.addEventListener('click', () => {
      goToSlide(idx);
      closeOverview();
    });
    frag.appendChild(tile);
  });
  overviewGrid.appendChild(frag);
  overviewModal.classList.add('open');
  overviewModal.setAttribute('aria-hidden', 'false');
  syncLoopState();
}

function closeOverview() {
  overviewModal.classList.remove('open');
  overviewModal.setAttribute('aria-hidden', 'true');
  syncLoopState();
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  html.setAttribute('data-theme', next);
  document.getElementById('icon-sun').style.display = next === 'dark' ? 'block' : 'none';
  document.getElementById('icon-moon').style.display = next === 'light' ? 'block' : 'none';
  engine3d.setTheme(next === 'dark');
  showToast(next === 'dark' ? 'OLED Dark Mode' : 'Clean Light Mode (Projector)');
}

function toggleLaser() {
  laserEnabled = !laserEnabled;
  document.body.classList.toggle('laser-active', laserEnabled);
  document.getElementById('btn-laser').classList.toggle('dock-active-crimson', laserEnabled);
  laserTrail = [];
  if (!laserEnabled) {
    laserCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
  syncLoopState();
  showToast(laserEnabled ? 'Laser Pointer ON' : 'Laser Pointer OFF');
}

const QUALITY_CYCLE = ['auto', 'low', 'medium', 'high'];
function cycleQualityMode() {
  const idx = QUALITY_CYCLE.indexOf(engine3d.qualityMode);
  const nextMode = QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length];
  engine3d.setQualityMode(nextMode);
  updateQualityBadge(engine3d.profile, nextMode);
  showToast(
    nextMode === 'auto'
      ? `Graphics: Auto (${engine3d.profile.label})`
      : `Graphics: ${engine3d.profile.label} Mode`
  );
}

function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  } catch {
    showToast('Fullscreen unavailable');
  }
}

document.getElementById('btn-begin').addEventListener('click', nextSlide);
document.getElementById('btn-prev').addEventListener('click', prevSlide);
document.getElementById('btn-next').addEventListener('click', nextSlide);
document.getElementById('btn-counter').addEventListener('click', openOverview);
document.getElementById('btn-close-overview').addEventListener('click', closeOverview);
overviewModal.addEventListener('click', (e) => { if (e.target === overviewModal) closeOverview(); });
document.getElementById('btn-add-wb').addEventListener('click', createWhiteboardSlide);
document.getElementById('btn-end-wb').addEventListener('click', createWhiteboardSlide);
document.getElementById('btn-end-restart').addEventListener('click', () => goToSlide(0));
document.getElementById('btn-theme').addEventListener('click', toggleTheme);
const qualityBtn = document.getElementById('btn-quality');
if (qualityBtn) qualityBtn.addEventListener('click', cycleQualityMode);
document.getElementById('btn-laser').addEventListener('click', toggleLaser);
document.getElementById('btn-fs').addEventListener('click', toggleFullscreen);

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (overviewModal.classList.contains('open')) {
    if (e.key === 'Escape') closeOverview();
    return;
  }
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    e.preventDefault();
    nextSlide();
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    prevSlide();
  } else if (e.key.toLowerCase() === 'f') {
    toggleFullscreen();
  } else if (e.key.toLowerCase() === 'l') {
    toggleLaser();
  } else if (e.key.toLowerCase() === 't') {
    toggleTheme();
  } else if (e.key.toLowerCase() === 'q') {
    cycleQualityMode();
  } else if (e.key.toLowerCase() === 'w') {
    createWhiteboardSlide();
  } else if (e.key.toLowerCase() === 'o') {
    openOverview();
  } else if (e.key.toLowerCase() === 'r') {
    engine3d.resetActiveCamera();
    showToast('3D Camera Reset');
  } else if (e.key === 'Escape' && laserEnabled) {
    toggleLaser();
  }
});

// Touch Swipe Navigation (disabled on Whiteboard & inside 3D Orbit Viewports)
let touchStartX = 0;
let touchStartY = 0;
let touchOn3D = false;
stageEl.addEventListener('touchstart', (e) => {
  if (slides[currentIndex] && slides[currentIndex].type === 'whiteboard') return;
  touchOn3D = Boolean(e.target && e.target.closest && e.target.closest('.sim-canvas-wrap'));
  if (e.touches.length === 1) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }
}, { passive: true });

stageEl.addEventListener('touchend', (e) => {
  if (touchOn3D || (slides[currentIndex] && slides[currentIndex].type === 'whiteboard')) return;
  if (!e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    if (dx < 0) nextSlide();
    else prevSlide();
  }
}, { passive: true });

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeLaserCanvas();
    engine3d.resize();
    const active = slides[currentIndex];
    if (active && active.type === 'whiteboard' && active.wbState) active.wbState.redraw();
  }, 80);
}, { passive: true });

// ============================================================================
// 6. ADAPTIVE & VISIBILITY-AWARE ANIMATION LOOP
// ============================================================================
let rafId = null;
let lastRenderTime = performance.now();

function shouldRunLoop() {
  if (document.hidden) return false;
  if (overviewModal.classList.contains('open')) return false;
  const active = slides[currentIndex];
  return Boolean((active && active.type === 'core' && active.viewportEl) || laserEnabled);
}

function syncLoopState() {
  if (shouldRunLoop()) {
    if (rafId === null) {
      lastRenderTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  } else if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function tick(now) {
  if (!shouldRunLoop()) {
    rafId = null;
    return;
  }

  const fpsCap = engine3d.profile.fpsCap;
  if (fpsCap < 60 && now - lastRenderTime < 1000 / fpsCap - 1.5) {
    rafId = requestAnimationFrame(tick);
    return;
  }

  const dt = Math.min(0.05, Math.max(0.001, (now - lastRenderTime) / 1000));
  lastRenderTime = now;
  const elapsed = now / 1000;

  try {
    const active = slides[currentIndex];
    if (active && active.type === 'core') {
      engine3d.renderFrame(dt, elapsed);
    }
    if (laserEnabled) {
      renderLaserPointer(now);
    }
  } catch (err) {
    console.error('Render frame warning:', err);
  }

  rafId = requestAnimationFrame(tick);
}

document.addEventListener('visibilitychange', syncLoopState);

// Boot Presentation
updateDeckUI();
