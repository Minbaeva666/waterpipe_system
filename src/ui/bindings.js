// src/ui/bindings.js
'use strict';

/**
 *
 * @param {Object} deps
 * @param {Function} deps.getWaterSnapshot  // () => { liftPx, ... }  
 * @returns {{ update(formState?: any): void }}
 */
export function initBindings({ getWaterSnapshot } = {}) {
  // --- DOM
  const img       = document.getElementById('pipeFrame');
  const pipeRange = document.getElementById('pipeRange');
  const moveBtn   = document.getElementById('moveBtn');

  const FRAME_DIR = './frame/';  
  const EXT       = 'png';       
  const FIRST     = 0;         
  const LAST      = 90;

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const lerp  = (a, b, t) => a + (b - a) * t;

  function frameUrl(i) { return `${FRAME_DIR}${i}.${EXT}`; }

  const cache = new Map();
  function preloadAround(idx) {
    [idx - 1, idx + 1].forEach(j => {
      if (j < Math.min(FIRST, LAST) || j > Math.max(FIRST, LAST)) return;
      const u = frameUrl(j);
      if (!cache.has(u)) { const im = new Image(); im.src = u; cache.set(u, im); }
    });
  }

function showFrameByT(t) {
  const idx = Math.round(lerp(FIRST, LAST, clamp(t, 0, 1)));
  if (!img) return;
  const url = frameUrl(idx);
  if (img.dataset.src !== url) {
    img.dataset.src = url;
    requestAnimationFrame(() => {
      img.src = url;
      img.style.transform = 'none';
      img.style.rotate = '0deg';
    });
    preloadAround(idx);
  } else {
    img.style.transform = 'none';
    img.style.rotate = '0deg';
  }
}

  const startT = pipeRange ? (+pipeRange.value || 0) / 100 : 0;
  showFrameByT(startT);

  pipeRange?.addEventListener('input', () => {
    const t = (+pipeRange.value || 0) / 100;
    showFrameByT(t);
  });

  let anim = null;
  moveBtn?.addEventListener('click', () => {
    if (!pipeRange) return;

    if (anim?.raf) {          
      cancelAnimationFrame(anim.raf);
      anim = null;
      return;
    }


    const t0 = (+pipeRange.value || 0) / 100;
    const target = t0 < 0.5 ? 1 : 0;
    const duration = 800; // мс
    const tStart = performance.now();

    anim = { raf: 0 };
    const ease = (x) => x<0.5 ? 2*x*x : 1 - Math.pow(-2*x+2, 2)/2;

    const tick = (now) => {
      const p = clamp((now - tStart) / duration, 0, 1);
      const t = lerp(t0, target, ease(p));
      pipeRange.value = String(Math.round(t * 100));
      pipeRange.dispatchEvent(new Event('input', { bubbles: true }));

      showFrameByT(t);
      if (p < 1) { anim.raf = requestAnimationFrame(tick); }
      else       { anim = null; }
    };

    anim.raf = requestAnimationFrame(tick);
  });

  function update(formState) {
    if (formState && typeof formState.pipePct === 'number') {
      showFrameByT(clamp(formState.pipePct / 100, 0, 1));
      return;
    }
    if (pipeRange) {
      const t = (+pipeRange.value || 0) / 100;
      showFrameByT(t);
    } else if (getWaterSnapshot) {
      const snap = getWaterSnapshot();
      if (snap && typeof snap.liftPx === 'number') {
      }
    }
  }

  return { update };
}
