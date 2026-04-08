/* ==========================================================================
   BiddyUp — frame-mapped scroll hero
   Loads 121 JPGs of the mystery box animation and paints the current
   frame onto a canvas based on scroll position inside the hero section.
   ========================================================================== */

(function () {
  'use strict';

  // Respect prefers-reduced-motion.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Show the last frame as a static image and bail.
    renderStaticFallback();
    return;
  }

  const TOTAL_FRAMES = 121;
  const FRAME_PATH = (i) => `assets/hero-frames/frame-${String(i).padStart(3, '0')}.jpg`;

  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__canvas');
  if (!hero || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  const images = new Array(TOTAL_FRAMES);
  let loaded = 0;
  let currentFrame = 1;
  let needsRender = true;

  // ------------------------------------------------------------------
  // Load frames in controlled batches. All-at-once requests overwhelm
  // both dev servers (npx serve connection cap) AND mobile users on
  // slow networks. Batching keeps the request pipeline healthy.
  // ------------------------------------------------------------------
  const CONCURRENCY = 6;           // max parallel in-flight image requests
  const keyframes = [1, 30, 60, 90, 121];

  // Build load order: keyframes first, then everything else in order.
  const rest = [];
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    if (!keyframes.includes(i)) rest.push(i);
  }
  const loadQueue = [...keyframes, ...rest];
  let queueIndex = 0;
  let inFlight = 0;

  function loadOne(frameIdx) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        loaded++;
        needsRender = true;
        resolve();
      };
      img.onerror = () => {
        loaded++;                  // count errors too so we don't stall
        resolve();
      };
      img.src = FRAME_PATH(frameIdx);
      images[frameIdx - 1] = img;
    });
  }

  function pump() {
    while (inFlight < CONCURRENCY && queueIndex < loadQueue.length) {
      const idx = loadQueue[queueIndex++];
      inFlight++;
      loadOne(idx).then(() => {
        inFlight--;
        // Kick off rendering as soon as we have a few keyframes.
        if (loaded >= keyframes.length && !renderingStarted) {
          renderingStarted = true;
          scheduleRender();
        }
        pump();
      });
    }
  }

  let renderingStarted = false;
  pump();

  // ------------------------------------------------------------------
  // Canvas sizing with devicePixelRatio for crispness.
  // ------------------------------------------------------------------
  function sizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    needsRender = true;
  }

  // ------------------------------------------------------------------
  // Map scroll progress inside the hero section to a frame index.
  // The hero is 300vh tall and sticky, so the first 200vh of scroll
  // maps from frame 1 to frame 121, then the last 100vh holds on 121.
  // ------------------------------------------------------------------
  function updateFrameFromScroll() {
    const rect = hero.getBoundingClientRect();
    const viewportH = window.innerHeight;
    // How far the hero has scrolled past the top.
    const scrolled = Math.max(0, -rect.top);
    // Total scroll distance that drives the animation = hero height - 1 viewport.
    const animationDistance = hero.offsetHeight - viewportH;
    const progress = Math.max(0, Math.min(1, scrolled / animationDistance));
    // Bias the progress so the animation plays in the first 2/3 of scroll
    // and holds on the final frame for the last 1/3 (gives the user time
    // to read the hero copy after the unbox completes).
    const biased = Math.min(1, progress * 1.5);
    const frame = Math.round(biased * (TOTAL_FRAMES - 1)) + 1;
    if (frame !== currentFrame) {
      currentFrame = frame;
      needsRender = true;
    }
  }

  // ------------------------------------------------------------------
  // Draw the current frame, falling back to the nearest loaded one.
  // ------------------------------------------------------------------
  function render() {
    if (!needsRender) return;
    needsRender = false;
    const img = nearestLoaded(currentFrame);
    if (!img) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return;
    // Contain fit, center, transparent bg (we use object-fit:contain visually).
    const scale = Math.min(cw / iw, ch / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (cw - drawW) / 2;
    const dy = (ch - drawH) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx / (window.devicePixelRatio || 1), dy / (window.devicePixelRatio || 1), drawW / (window.devicePixelRatio || 1), drawH / (window.devicePixelRatio || 1));
  }

  function nearestLoaded(frame) {
    // Try the exact frame first.
    const target = images[frame - 1];
    if (target && target.complete && target.naturalWidth) return target;
    // Otherwise scan outward for any loaded neighbor.
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const lower = images[frame - 1 - offset];
      if (lower && lower.complete && lower.naturalWidth) return lower;
      const upper = images[frame - 1 + offset];
      if (upper && upper.complete && upper.naturalWidth) return upper;
    }
    return null;
  }

  // ------------------------------------------------------------------
  // rAF loop — cheap and smooth.
  // ------------------------------------------------------------------
  function scheduleRender() {
    function tick() {
      updateFrameFromScroll();
      render();
      requestAnimationFrame(tick);
    }
    sizeCanvas();
    requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------
  // Static fallback for reduced-motion users.
  // ------------------------------------------------------------------
  function renderStaticFallback() {
    const heroEl = document.querySelector('.hero');
    const canvasEl = document.querySelector('.hero__canvas');
    if (!heroEl || !canvasEl) return;
    // Replace the canvas with a single hero image.
    const img = document.createElement('img');
    img.src = FRAME_PATH(TOTAL_FRAMES);
    img.alt = '';
    img.className = 'hero__canvas';
    img.style.objectFit = 'contain';
    canvasEl.replaceWith(img);
  }

  // ------------------------------------------------------------------
  // Event wiring.
  // ------------------------------------------------------------------
  window.addEventListener('resize', () => {
    sizeCanvas();
  });

  // Size the canvas now; pump() will start rendering once keyframes land.
  sizeCanvas();
})();
