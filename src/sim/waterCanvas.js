// src/sim/waterCanvas.js
'use strict';

export function init() {
  const cv  = document.getElementById('cv');
  const ctx = cv.getContext('2d');

  // ===== UI elements =====
  const elPipe  = document.getElementById('pipeRange');   // 0..100 — hump height
  const elAlpha = document.getElementById('alph');       // top channel slope (°), optional
  const elPour  = document.getElementById('pourLeft');    // BUTTON "Pour from left"

  // ===== discretization =====
  const N = 160;
  const PADX = 9, XMIN = PADX, XMAX = cv.width - PADX;
  const dx = (XMAX - XMIN) / (N - 1);
  const xs = new Float32Array(N);
  for (let i = 0; i < N; i++) xs[i] = XMIN + i * dx;

  // ===== geometry =====
  const r0 = 56;
  const baseCY0 = cv.height * 0.58;
  const xL = XMIN + 0.25 * (XMAX - XMIN);
  const xR = XMIN + 0.75 * (XMAX - XMIN);

  // Hump travel (as in the module)
  const LIFT_MAX = 140;
  let lift = ((Number(elPipe?.value ?? 0)|0) / 100) * LIFT_MAX;

  // Left upper trough (can be disabled if not needed)
  const LEFT_CHANNEL_ON  = true;
  const LEFT_CH_HEIGHT   = 150;
  const LEFT_CH_BLEND_PX = 100;

  // Hump shape (as in the module)
  let plateauFrac=0.10, shoulderMinPx=40, bellyDropK=0.01, bellyEdgeFrac=0.01;

  // ===== profile & water arrays =====
  const t   = new Float32Array(N); // roof
  const b   = new Float32Array(N); // bottom
  const cap = new Float32Array(N); // section height (capacity per cell)
  const w   = new Float32Array(N); // water (column thickness)


  let speed      = 80;  // spread/flow speed
  let addRate    = 800; // add rate (mouse and "pour from left"), px^2/s
  let addRadius  = 6;   // mouse add radius (in indices)
  let leakRate   = 500; // right leak rate, px^2/s
  let mergeSpeed = 50;  // left/right "merging" speed when hump is raised

  // ===== input (mouse / button) =====
  let isMouseDown   = false;
  let mouseX        = 0;
  let isPouringLeft = false;

  cv.addEventListener('mousedown', (e)=>{ isMouseDown = true; updateMouse(e); });
  cv.addEventListener('mouseup',   ()=>{ isMouseDown = false; });
  cv.addEventListener('mouseleave',()=>{ isMouseDown = false; });
  cv.addEventListener('mousemove', (e)=>{ updateMouse(e); });
  function updateMouse(e){
    // IMPORTANT: convert from CSS pixels to canvas pixels
    const rect = cv.getBoundingClientRect();
    const scaleX = cv.width / rect.width;
    mouseX = (e.clientX - rect.left) * scaleX;
  }

  elPour?.addEventListener('mousedown', ()=>{ isPouringLeft = true; });
  elPour?.addEventListener('mouseup',   ()=>{ isPouringLeft = false; });
  elPour?.addEventListener('mouseleave',()=>{ isPouringLeft = false; });

  // ===== utilities =====
  const rad = d => d*Math.PI/180;
  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const num = (v, fb=0)=>{ const n=Number(v); return Number.isFinite(n)?n:fb; };

  function baseCYAtX(x){
    const aDeg  = Number(elAlpha?.value ?? 0);
    const slope = Math.tan(rad(aDeg)) * 0.35;
    return baseCY0 + (x - XMIN) * slope;
  }
  function leftBottomY(x){ return baseCYAtX(x) + r0; }
  function leftTopY(x){    return leftBottomY(x) - LEFT_CH_HEIGHT; }

  function raisedCos(u){ u = clamp(u,0,1); return 0.5*(1 - Math.cos(Math.PI*u)); }
  function raisedCosPlateau(p,beta){
    if (p <= 0) return 0;
    if (p < beta)        return 0.5*(1 - Math.cos(Math.PI*(p/beta)));
    if (p <= 1 - beta)   return 1;
    if (p < 1)           return 0.5*(1 - Math.cos(Math.PI*((1-p)/beta)));
    return 0;
  }
  function centerY(x){
    const a = xL, bb = xR;
    if (x <= a || x >= bb) return baseCYAtX(x);
    const p = (x - a) / (bb - a);
    const W = bb - a;
    const beta = Math.max((1 - plateauFrac)*0.5, Math.max(0.04, shoulderMinPx / W));
    const hump01 = raisedCosPlateau(p, beta);

    const edge = Math.max(0.06, bellyEdgeFrac);
    let dip = 0;
    if (p < edge){
      const u = p/edge, bell = Math.exp(-0.5*Math.pow((u-0.80)/0.28,2));
      dip = Math.max(dip, bell*raisedCos(u));
    }
    if (p > 1 - edge){
      const u = (1-p)/edge, bell = Math.exp(-0.5*Math.pow((u-0.80)/0.28,2));
      dip = Math.max(dip, bell*raisedCos(u));
    }
    const dipPx = bellyDropK * lift * dip * Math.pow(1 - hump01, 0.9);
    return baseCYAtX(x) - lift*hump01 + dipPx;
  }

  // ===== profile geometry =====
  function updateGeometry(){
    const EPS = 1;
    const blendL0 = xL - LEFT_CH_BLEND_PX;
    for (let i = 0; i < N; i++){
      const x = xs[i];
      let topY, botY;

      if (LEFT_CHANNEL_ON && x < xL){
        const yTopRect = leftTopY(x);
        const yBotRect = leftBottomY(x);
        if (x <= blendL0){
          topY = yTopRect; botY = yBotRect;
        } else {
          const tBlend = (x - blendL0) / (xL - blendL0);
          const cy = centerY(x);
          const topPipe = cy - r0;
          const botPipe = cy + r0;
          topY = yTopRect * (1 - tBlend) + topPipe * tBlend;
          botY = yBotRect * (1 - tBlend) + botPipe * tBlend;
        }
      } else {
        const cy = centerY(x);
        topY = cy - r0; botY = cy + r0;
      }

      t[i] = topY;
      b[i] = (botY < topY + EPS) ? topY + EPS : botY;
      cap[i] = b[i] - t[i];

      if (w[i] > cap[i]) w[i] = cap[i];
      if (w[i] < 0)      w[i] = 0;
    }
  }

  // ===== find real crest (max roof in hump zone) =====
  function crestIndex(){
    let i0 = 0, ymax = -Infinity;
    for (let i = 0; i < N; i++){
      if (xs[i] >= xL && xs[i] <= xR){
        if (t[i] > ymax){ ymax = t[i]; i0 = i; }
      }
    }
    return i0;
  }

  function flow(dt){
    const f = speed * dt * 4;
    for(let i = 1; i < N-1; i++){
      const hL = b[i-1] - w[i-1], hC = b[i] - w[i], hR = b[i+1] - w[i+1];
      const gL = (hC - hL) / dx,   gR = (hR - hC) / dx;

      let fL = gL * f, fR = gR * f;
      if (fL > 0) fL = Math.min(fL, w[i-1], cap[i]   - w[i]);
      else        fL = -Math.min(-fL, w[i],   cap[i-1] - w[i-1]);

      if (fR > 0) fR = Math.min(fR, w[i],   cap[i+1] - w[i+1]);
      else        fR = -Math.min(-fR, w[i+1], cap[i]   - w[i]);

      w[i-1] -= fL; w[i] += fL - fR; w[i+1] += fR;
    }
    for (let i=0;i<N;i++) w[i] = Math.max(0, Math.min(cap[i], w[i]));
  }

  // ===== adaptive component equalization =====
  function getRegionStats(regionIndices) {
    if (regionIndices.length === 0) return { volume: 0, capacity: 0, targetLevel: 0 };
    let volume = 0, capacity = 0;
    for (const i of regionIndices) { volume += w[i]; capacity += cap[i]; }

    let minL = Math.min(...regionIndices.map(i => t[i]));
    let maxL = Math.max(...regionIndices.map(i => b[i]));
    const targetAir = capacity - volume;

    for (let iter = 0; iter < 15; iter++) {
      const tL = (minL + maxL) * 0.5;
      let capAtL = 0;
      for (const i of regionIndices) {
        if (tL > t[i]) capAtL += Math.min(tL - t[i], cap[i]);
      }
      if (capAtL < targetAir) minL = tL; else maxL = tL;
    }
    return { volume, capacity, targetLevel: maxL };
  }

  function levelComponent(indices, factor, stats = null) {
    if (indices.length < 2) return;
    const regionStats = stats || getRegionStats(indices);
    const targetLevel = regionStats.targetLevel;

    for (const i of indices) {
      const targetW = Math.max(0, Math.min(cap[i], b[i] - targetLevel));
      w[i] = w[i] * (1 - factor) + targetW * factor;
      w[i] = Math.max(0, Math.min(cap[i], w[i]));
    }
  }

  function equilibrium(dt) {
    // 1) find "islands" of water
    const vis = new Array(N).fill(false);
    const components = [];
    for (let i = 0; i < N; i++) {
      if (w[i] > 0.5 && !vis[i]) {
        const comp = [];
        const q = [i];
        vis[i] = true;
        while (q.length > 0) {
          const curr = q.shift();
          comp.push(curr);
          for (let di = -1; di <= 1; di += 2) {
            const ni = curr + di;
            if (ni >= 0 && ni < N && w[ni] > 0.5 && !vis[ni]) {
              // connected if free surface is above the "bridge"
              if (Math.min(b[curr] - w[curr], b[ni] - w[ni]) > Math.max(t[curr], t[ni])) {
                vis[ni] = true; q.push(ni);
              }
            }
          }
        }
        components.push(comp);
      }
    }

    const f_fast = Math.min(1, speed * dt * 0.1);

    // 2) process each island
    for (const comp of components) {
      if (comp.length < 2) continue;

      if (lift > 5) {
        const i0 = crestIndex();             // USE REAL CREST
        const leftRegion  = comp.filter(i => i <  i0);
        const rightRegion = comp.filter(i => i >= i0);

        if (leftRegion.length > 0 && rightRegion.length > 0) {
          const f_slow = f_fast * (mergeSpeed / 100.0);
          const leftStats  = getRegionStats(leftRegion);
          const rightStats = getRegionStats(rightRegion);
          const levelDifference = leftStats.targetLevel - rightStats.targetLevel;
          const flowBetween = levelDifference * (leftRegion.length * rightRegion.length) / comp.length * f_slow;

          leftStats.volume  -= flowBetween;
          rightStats.volume += flowBetween;

          levelComponent(leftRegion,  f_fast, leftStats);
          levelComponent(rightRegion, f_fast, rightStats);
        } else {
          levelComponent(comp, f_fast);
        }
      } else {
        levelComponent(comp, f_fast);
      }
    }
  }

  // ===== POUR FROM LEFT (from v6.html), restrict to left side up to the CREST =====
function pourLeft(dt){
  const vis = new Array(N).fill(false);
  const i0 = crestIndex();      // real crest
  const s  = 0;                 // leftmost index

  // 1) Try to find a "wet" component on the left (as before)
  const comp = [];
  if (w[s] >= 0.5) {
    const q = [s];
    vis[s] = true;
    while (q.length > 0) {
      const i = q.shift();
      if (i >= i0) continue; // only the left side up to the crest
      comp.push(i);
      for (let di = -1; di <= 1; di += 2) {
        const ni = i + di;
        if (ni < 0 || ni >= i0 || vis[ni] || w[ni] < 0.5) continue;
        const h1 = b[i] - w[i], h2 = b[ni] - w[ni];
        const threshold = Math.min(cap[i], cap[ni]) * (0.05 + 0.1 * (1 - lift / LIFT_MAX));
        const barrier   = Math.max(t[i], t[ni]);
        if (Math.abs(h1 - h2) < threshold && Math.min(h1, h2) > barrier) {
          vis[ni] = true; q.push(ni);
        }
      }
    }
  }

  // 2) FALLBACK: if the left side is dry, take the whole left basin up to the crest
  if (comp.length < 1) {
    for (let i = 0; i < i0; i++) comp.push(i);
    if (comp.length < 1) return; // just in case
  }

  // 3) Compute volume & capacity, add volume, distribute evenly across the component
  let vol = 0, totalCap = 0;
  for (const i of comp) { vol += w[i]; totalCap += cap[i]; }
  vol = Math.min(totalCap, vol + addRate * dt);

  // bisection for target level and set it
  let minL = +Infinity, maxL = -Infinity;
  for (const i of comp){ if (t[i] < minL) minL = t[i]; if (b[i] > maxL) maxL = b[i]; }
  const targetAir = totalCap - vol;
  for (let iter = 0; iter < 15; iter++) {
    const L = 0.5 * (minL + maxL);
    let capAtL = 0;
    for (const i of comp) if (L > t[i]) capAtL += Math.min(L - t[i], cap[i]);
    if (capAtL < targetAir) minL = L; else maxL = L;
  }
  const targetLevel = maxL;
  for (const i of comp) w[i] = Math.max(0, Math.min(cap[i], b[i] - targetLevel));
}


  // ===== RIGHT LEAK , operate strictly to the RIGHT of the CREST =====
  function leakRightV6(dt){
    if (leakRate <= 0) return;

    const vis = new Array(N).fill(false);
    let s = N - 1; // rightmost
    if (w[s] < 0.5) return;

    const i0 = crestIndex(); // REAL CREST

    const comp = [];
    const q = [s];
    vis[s] = true;

    while(q.length > 0) {
      const i = q.shift();
      if (i <= i0) continue; // right side only
      comp.push(i);

      for(let di = -1; di <= 1; di += 2) {
        const ni = i + di;
        if(ni <= i0 || ni >= N || vis[ni] || w[ni] < 0.5) continue;
        const h1 = b[i] - w[i], h2 = b[ni] - w[ni];
        const threshold = Math.min(cap[i], cap[ni]) * (0.05 + 0.1 * (1 - lift / LIFT_MAX));
        const barrier = Math.max(t[i], t[ni]);
        if(Math.abs(h1 - h2) < threshold && Math.min(h1, h2) > barrier) {
          vis[ni] = true; q.push(ni);
        }
      }
    }

    if (comp.length < 1) return;

    let vol = 0, totalCap = 0;
    for(const i of comp) { vol += w[i]; totalCap += cap[i]; }

    vol = Math.max(0, vol - leakRate * dt); // remove volume

    // bisection for target level and set it
    let minL = Math.min(...comp.map(i => t[i])), maxL = Math.max(...comp.map(i => b[i]));
    const targetAir = totalCap - vol;
    for(let iter = 0; iter < 15; iter++) {
      const tL = (minL + maxL) * 0.5;
      let capAtL = 0;
      for(const i of comp) {
        if(tL > t[i]) capAtL += Math.min(tL - t[i], cap[i]);
      }
      if(capAtL < targetAir) minL = tL; else maxL = tL;
    }
    for(const i of comp) {
      const tW = Math.max(0, Math.min(cap[i], b[i] - maxL));
      w[i] = tW;
    }
  }

  // ===== ADD WATER WITH MOUSE =====
  function addWater(dt){
    if (!isMouseDown) return;
    const i0 = Math.max(0, Math.min(N-1, Math.round((mouseX - XMIN)/dx)));
    const R = Math.max(1, Math.floor(addRadius / 2));
    const s2 = Math.max(1, R*R*0.6);
    for(let di=-R; di<=R; di++){
      const i = i0 + di;
      if (i<0 || i>=N) continue;
      const wg = Math.min(cap[i] * 0.5, addRate * dt * Math.exp(-(di*di)/s2));
      w[i] = Math.max(0, Math.min(cap[i], w[i] + wg));
    }
  }

  // ===== RENDERING =====
  function draw(){
    ctx.clearRect(0,0,cv.width,cv.height);

    // shell
    ctx.beginPath();
    for(let i=0;i<N;i++){ const y = b[i]; if(i===0) ctx.moveTo(xs[i], y); else ctx.lineTo(xs[i], y); }
    for(let i=N-1;i>=0;i--){ const y = t[i]; ctx.lineTo(xs[i], y); }
    ctx.closePath();
    ctx.fillStyle = '#f5f8fcff'; ctx.fill();
    ctx.strokeStyle = '#37393cff'; ctx.lineWidth = 2; ctx.stroke();

    // water
    ctx.beginPath();
    for(let i=0;i<N;i++){ const y = b[i] - w[i]; if(i===0) ctx.moveTo(xs[i], y); else ctx.lineTo(xs[i], y); }
    for(let i=N-1;i>=0;i--){ ctx.lineTo(xs[i], b[i]); }
    ctx.closePath();
    ctx.fillStyle = '#4ea2ff'; ctx.fill();

    // surface highlight
    ctx.beginPath();
    for(let i=0;i<N;i++){ const y = b[i] - w[i]; if(i===0) ctx.moveTo(xs[i], y); else ctx.lineTo(xs[i], y); }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // ===== geometry UI handlers =====
  const onPipeChange = () => {
    lift = ((Number(elPipe?.value ?? 0)|0) / 100) * LIFT_MAX;
    updateGeometry();
    // like in v6.html — quickly relax to equilibrium
    equilibrium(0.016);
    draw();
  };
  elPipe?.addEventListener('input', onPipeChange);

  elAlpha?.addEventListener('input', () => {
    updateGeometry();
    equilibrium(0.016);
    draw();
  });

  // ===== main loop =====
  let last = performance.now();
  function loop(now){
    let dt = (now - last)/1000; last = now;
    if (dt > 0.06) dt = 0.06;

    // mouse adding
    addWater(dt);

    // hold "Pour from left"
    if (isPouringLeft) pourLeft(dt);

    // right leak (if enabled)
    leakRightV6(dt);

    // local flows + smoothing/equalization
    for (let i=0;i<8;i++) flow(dt/8);
    equilibrium(dt);

    draw();
    requestAnimationFrame(loop);
  }

  // ===== init =====
  updateGeometry();
  for (let i=0;i<N;i++) w[i] = 0;
  draw();
  requestAnimationFrame(loop);

  // ===== API =====
  return {
    // parameter tuning from code/external UI
    setSpeed(v){ speed = num(v, speed); },
    setAddRate(v){ addRate = num(v, addRate); },
    setAddRadius(v){ addRadius = num(v, addRadius)|0; },
    setLeakRate(v){ leakRate = num(v, leakRate); },
    setMergeSpeed(v){ mergeSpeed = num(v, mergeSpeed); },

    getSnapshot(){
      const i0 = crestIndex();
      let VL=0, VR=0;
      for (let i=0;i<i0;i++)   VL += w[i];
      for (let i=i0;i<N;i++)   VR += w[i];
      return {
        liftPx: lift,
        capacityTotal: cap.reduce((s,c)=>s+c,0) * dx,
        volumeLeft: VL*dx,
        volumeRight: VR*dx,
        x0: XMIN, dx,
        b: Float32Array.from(b),
        surface: Float32Array.from(b, (bi, i) => bi - w[i]),
      };
    }
  };
}
