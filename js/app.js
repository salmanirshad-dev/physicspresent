import { OpticalEngine3D } from './engine3d.js';
import {
  buildSlide1Scene,
  buildSlide2Scene,
  buildSlide3Scene,
  buildSlide4Scene
} from './scenes/scenes-core.js';
import {
  buildSlide5Scene,
  buildSlide6Scene,
  buildSlide7Scene
} from './scenes/scenes-medium-pump.js';
import {
  buildSlide8Scene,
  buildSlide9Scene,
  buildSlide10Scene
} from './scenes/scenes-gain-resonator.js';

/**
 * LASERS — Presentation Deck Controller, 3D Engine Orchestrator,
 * Laser Pointer Overlay & Interactive Rough Whiteboard Engine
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
// 1. INITIALIZE SHARED 3D WEBGL2 PBR ENGINE & ALL 10 SCENES
// ============================================================================
const engine3d = new OpticalEngine3D();
engine3d.registerScene(0, buildSlide1Scene);
engine3d.registerScene(1, buildSlide2Scene);
engine3d.registerScene(2, buildSlide3Scene);
engine3d.registerScene(3, buildSlide4Scene);
engine3d.registerScene(4, buildSlide5Scene);
engine3d.registerScene(5, buildSlide6Scene);
engine3d.registerScene(6, buildSlide7Scene);
engine3d.registerScene(7, buildSlide8Scene);
engine3d.registerScene(8, buildSlide9Scene);
engine3d.registerScene(9, buildSlide10Scene);

// Wire all "Reset View" 3D HUD buttons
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
  document.getElementById('counter-text').textContent = `${curNum} / ${totNum}`;
  document.getElementById('progress-fill').style.width = `${((currentIndex + 1) / total) * 100}%`;

  slides.forEach((s, idx) => {
    s.el.classList.remove('active', 'prev-out');
    if (idx === currentIndex) s.el.classList.add('active');
    else if (idx < currentIndex) s.el.classList.add('prev-out');
  });

  const active = slides[currentIndex];
  if (active && active.type === 'core' && active.viewportEl) {
    engine3d.attachToSlide(active.coreIndex, active.viewportEl);
    requestAnimationFrame(() => engine3d.resize());
  } else if (active && active.type === 'whiteboard' && active.wbState) {
    requestAnimationFrame(() => active.wbState.redraw());
  }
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
// 3. INTERACTIVE PURE WHITE PAGE (ROUGH USE WHITEBOARD)
// ============================================================================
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
  const ctx = canvas.getContext('2d');

  const wbState = {
    strokes: [],
    activeStroke: null,
    color: '#0F172A',
    size: 4.5,
    isEraser: false,
    showDots: false,
    isDrawing: false,
    redraw() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, rect.width, rect.height);

      if (wbState.showDots) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        const gap = 28;
        for (let x = gap; x < rect.width; x += gap) {
          for (let y = gap; y < rect.height; y += gap) {
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const allStrokes = wbState.activeStroke ? [...wbState.strokes, wbState.activeStroke] : wbState.strokes;
      for (const stroke of allStrokes) {
        if (!stroke.points.length) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke.eraser ? '#FFFFFF' : stroke.color;
        ctx.lineWidth = stroke.eraser ? stroke.size * 3.8 : stroke.size;
        ctx.beginPath();
        const pts = stroke.points;
        if (pts.length === 1) {
          ctx.arc(pts[0].x * rect.width, pts[0].y * rect.height, ctx.lineWidth / 2, 0, Math.PI * 2);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.fill();
        } else {
          ctx.moveTo(pts[0].x * rect.width, pts[0].y * rect.height);
          for (let i = 1; i < pts.length - 1; i++) {
            const xc = ((pts[i].x + pts[i + 1].x) / 2) * rect.width;
            const yc = ((pts[i].y + pts[i + 1].y) / 2) * rect.height;
            ctx.quadraticCurveTo(pts[i].x * rect.width, pts[i].y * rect.height, xc, yc);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x * rect.width, last.y * rect.height);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  };

  function getNormPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    wbState.isDrawing = true;
    wbState.activeStroke = {
      color: wbState.color,
      size: wbState.size,
      eraser: wbState.isEraser,
      points: [getNormPos(e)]
    };
    wbState.redraw();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!wbState.isDrawing || !wbState.activeStroke) return;
    wbState.activeStroke.points.push(getNormPos(e));
    wbState.redraw();
  });

  function finishStroke() {
    if (!wbState.isDrawing) return;
    wbState.isDrawing = false;
    if (wbState.activeStroke && wbState.activeStroke.points.length) {
      wbState.strokes.push(wbState.activeStroke);
    }
    wbState.activeStroke = null;
    wbState.redraw();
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
    wbState.redraw();
  });

  toolbar.querySelector('[data-action="undo"]').addEventListener('click', () => {
    wbState.strokes.pop();
    wbState.redraw();
  });

  toolbar.querySelector('[data-action="clear"]').addEventListener('click', () => {
    wbState.strokes = [];
    wbState.redraw();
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
// 4. LASER POINTER FULLSCREEN OVERLAY
// ============================================================================
const laserCanvas = document.getElementById('laser-overlay');
const laserCtx = laserCanvas.getContext('2d');
let laserEnabled = false;
let laserTrail = [];
let laserPos = { x: -100, y: -100 };

function resizeLaserCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  laserCanvas.width = Math.round(window.innerWidth * dpr);
  laserCanvas.height = Math.round(window.innerHeight * dpr);
  laserCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeLaserCanvas();

window.addEventListener('pointermove', (e) => {
  if (!laserEnabled) return;
  laserPos = { x: e.clientX, y: e.clientY };
  laserTrail.push({ x: e.clientX, y: e.clientY, born: performance.now() });
  if (laserTrail.length > 26) laserTrail.shift();
});

function renderLaserPointer(now) {
  laserCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (!laserEnabled) return;
  laserTrail = laserTrail.filter((pt) => now - pt.born < 240);

  if (laserTrail.length > 1) {
    for (let i = 1; i < laserTrail.length; i++) {
      const p0 = laserTrail[i - 1];
      const p1 = laserTrail[i];
      const life = 1 - (now - p1.born) / 240;
      laserCtx.save();
      laserCtx.strokeStyle = COLORS.crimson;
      laserCtx.globalAlpha = life * 0.55;
      laserCtx.lineWidth = Math.max(1.5, life * 7);
      laserCtx.lineCap = 'round';
      laserCtx.beginPath();
      laserCtx.moveTo(p0.x, p0.y);
      laserCtx.lineTo(p1.x, p1.y);
      laserCtx.stroke();
      laserCtx.restore();
    }
  }

  if (laserPos.x > -10) {
    const grad = laserCtx.createRadialGradient(laserPos.x, laserPos.y, 0, laserPos.x, laserPos.y, 24);
    grad.addColorStop(0, COLORS.crimson);
    grad.addColorStop(0.35, 'rgba(255,45,85,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    laserCtx.fillStyle = grad;
    laserCtx.beginPath();
    laserCtx.arc(laserPos.x, laserPos.y, 24, 0, Math.PI * 2);
    laserCtx.fill();

    laserCtx.fillStyle = '#FFFFFF';
    laserCtx.beginPath();
    laserCtx.arc(laserPos.x, laserPos.y, 3.5, 0, Math.PI * 2);
    laserCtx.fill();
  }
}

// ============================================================================
// 5. OVERVIEW MODAL, THEME, FULLSCREEN & KEYBOARD SHORTCUTS
// ============================================================================
const overviewModal = document.getElementById('overview-modal');
const overviewGrid = document.getElementById('overview-grid');

function openOverview() {
  overviewGrid.innerHTML = '';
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
    overviewGrid.appendChild(tile);
  });
  overviewModal.classList.add('open');
  overviewModal.setAttribute('aria-hidden', 'false');
}

function closeOverview() {
  overviewModal.classList.remove('open');
  overviewModal.setAttribute('aria-hidden', 'true');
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
  showToast(laserEnabled ? 'Laser Pointer ON' : 'Laser Pointer OFF');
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
document.getElementById('s10-open-wb').addEventListener('click', createWhiteboardSlide);
document.getElementById('s10-restart').addEventListener('click', () => goToSlide(0));
document.getElementById('btn-theme').addEventListener('click', toggleTheme);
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

window.addEventListener('resize', () => {
  resizeLaserCanvas();
  engine3d.resize();
  const active = slides[currentIndex];
  if (active && active.type === 'whiteboard' && active.wbState) active.wbState.redraw();
});

// ============================================================================
// 6. MASTER 60FPS ANIMATION LOOP
// ============================================================================
let lastTime = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  try {
    const active = slides[currentIndex];
    if (active && active.type === 'core') {
      engine3d.renderFrame(dt, elapsed);
    }
    renderLaserPointer(now);
  } catch (err) {
    console.error('Render frame warning:', err);
  }

  requestAnimationFrame(tick);
}

// Boot Presentation
updateDeckUI();
requestAnimationFrame(tick);
