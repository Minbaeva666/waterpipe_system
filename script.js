// script.js
import { svgMarkup } from './shapes.js';

(() => {
  'use strict';

  // ───────── helpers
  const NS   = 'http://www.w3.org/2000/svg';
  const clamp= (v,a,b)=>Math.max(a,Math.min(b,v));
  const ease = t => (t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2);
  const lerp  = (a,b,t)=>a+(b-a)*t;
  const PROFILE_META = {
  rund: { label: 'Rundprofil', img: './img/Rundprofil.png' },
  ei:   { label: 'Eiprofil',   img: './img/Eiprofil.png'   },
  maul: { label: 'Maulprofil', img: './img/Maulprofil.png' }
  };

  const ensureDefs = (svg) =>
    svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS,'defs'), svg.firstChild);

  // верх / низ bbox в системе координат viewBox
  const bottomYInViewBox = (svg,el)=>{
    const b=el.getBBox(), m=el.getCTM(), pt=svg.createSVGPoint();
    pt.x=b.x; pt.y=b.y+b.height;
    const p=m?pt.matrixTransform(m):pt;
    return p.y; 
  };
  const topYInViewBox = (svg,el)=>{
    const b=el.getBBox(), m=el.getCTM(), pt=svg.createSVGPoint();
    pt.x=b.x; pt.y=b.y;
    const p=m?pt.matrixTransform(m):pt;
    return p.y;
  };

  const wrapInGroup = (el,id)=>{
    if (!el) return null;
    if (el.parentNode && el.parentNode.tagName==='g' && el.parentNode.dataset.wrap==='1') return el.parentNode;
    const g=document.createElementNS(NS,'g');
    g.dataset.wrap='1'; if(id) g.id=id;
    el.parentNode.insertBefore(g,el);
    g.appendChild(el);
    g.setAttribute('transform','translate(0 0)');
    return g;
  };

  // ───────── mount
  const stage = document.getElementById('stage');
  if (!stage) return;
  stage.innerHTML = svgMarkup;
  const svg = stage.querySelector('svg');
  if (!svg) return;

  // размеры viewBox
  const [ , , VW, VH ] = (svg.getAttribute('viewBox') || '0 0 800 360').split(/\s+/).map(Number);
  const vw = (x) => (x/100)*VW;
  const vh = (y) => (y/100)*VH;

  // опорные узлы
  const upperElbow = svg.querySelector('#upper-elbow');
  const lowerElbow = svg.querySelector('#lower-elbow');
  const water1 = svg.querySelector('#first-water');
  const water2 = svg.querySelector('#second-water');
  const water3 = svg.querySelector('#third-water');
  const waterGroup = svg.querySelector('#water-group');
  const range     = document.getElementById('waterRange');
  const moveBtn   = document.getElementById('moveBtn');
  const pipeRange = document.getElementById('pipeRange'); 
  if (waterGroup && water1 && water2) {
    waterGroup.insertBefore(water2, water1); // порядок слоёв
  }

  // ─────────────────────────────────────────────────────
// 1) Колено — squash (управление слайдером pipeRange)
// ─────────────────────────────────────────────────────
if (upperElbow && lowerElbow && (pipeRange || moveBtn)) {
  const baseY_up = bottomYInViewBox(svg, upperElbow);
  const baseY_lo = bottomYInViewBox(svg, lowerElbow);
  const upWrap   = wrapInGroup(upperElbow, 'upper-elbow-wrap');
  const loWrap   = wrapInGroup(lowerElbow, 'lower-elbow-wrap');

  // целевые высоты в координатах viewBox
  const UPPER_TARGET_H = vh(12);
  const LOWER_TARGET_H = vh(1.2);

  const upH0 = upperElbow.getBBox().height || 1;
  const loH0 = lowerElbow.getBBox().height || 1;

  const upSYmin = clamp(UPPER_TARGET_H / upH0, .05, 1);
  const loSYmin = clamp(LOWER_TARGET_H / loH0, .05, 1);

  let curSY_up=1, curSY_lo=1, squashOn=false, busy=false, rafId=0;

  const setSquash = (syUp, syLo) => {
    upWrap.setAttribute('transform', `translate(0 ${baseY_up}) scale(1 ${syUp}) translate(0 ${-baseY_up})`);
    loWrap.setAttribute('transform', `translate(0 ${baseY_lo}) scale(1 ${syLo}) translate(0 ${-baseY_lo})`);
    curSY_up = syUp; curSY_lo = syLo;
  };

  // непрерывное управление: t=0..1
  const setByT = (t) => {
    t = clamp(t, 0, 1);
    const syUp = lerp(1, upSYmin, t);
    const syLo = lerp(1, loSYmin, t);
    setSquash(syUp, syLo);
    squashOn = (t > 0.5);
  };

  // плавная анимация для кнопки (опционально оставим)
  const animate = (toOn, dur=800) => {
    if (busy) return; busy = true;
    if (rafId) cancelAnimationFrame(rafId);
    const fUp = curSY_up, fLo = curSY_lo;
    const tUp = toOn ? upSYmin : 1;
    const tLo = toOn ? loSYmin : 1;
    const t0  = performance.now();
    (function frame(t){
      const k = Math.min(1, (t - t0)/dur), e = ease(k);
      setSquash(fUp + (tUp - fUp)*e, fLo + (tLo - fLo)*e);
      if (k < 1) rafId = requestAnimationFrame(frame);
      else { squashOn = toOn; busy = false; rafId = 0; }
    })(t0);
  };

  // инициализация
  setSquash(1, 1);
  if (pipeRange) setByT((+pipeRange.value || 0) / 100);

  // bind: слайдер управляет положением колена
  pipeRange && pipeRange.addEventListener('input', e => {
    setByT((+e.target.value) / 100);
  });

  // кнопка — просто тумблер (по желанию)
  moveBtn && moveBtn.addEventListener('click', () => animate(!squashOn));
}


  // ─────────────────────────────────────────────────────
  // 2) Вода (viewBox-based)
  // ─────────────────────────────────────────────────────
  if (range && water1 && water2 && water3 && lowerElbow) {
    const w1 = wrapInGroup(water1, 'first-water-wrap');
    const w3 = wrapInGroup(water3, 'third-water-wrap');

    const w1Top0 = topYInViewBox(svg, water1);
    const w3Top0 = topYInViewBox(svg, water3);
    const loTopY = topYInViewBox(svg, lowerElbow); // уровень поверхности

    water2.setAttribute('display', 'none');

    const OVERLAP = vw(0.3);
    const w1Box = water1.getBBox();

    const SURF_Y  = loTopY;
    const ELB_BBX = lowerElbow.getBBox();
    const X_WALL  = ELB_BBX.x + ELB_BBX.width;

    const X_START = w1Box.x + w1Box.width - OVERLAP;

    const TONGUE_LEN   = Math.max(vw(8), Math.min(vw(14), X_WALL - X_START));
    const TONGUE_DROP  = vh(10);
    const TONGUE_THICK = (t)=> vh(Math.max(1.2, 2.2*t));

    function w2Path(t){
      if (t <= 0) return 'M0 0';
      t = clamp(t,0,1);

      const xTop = X_START + TONGUE_LEN * t;
      const xEnd = Math.min(xTop, X_WALL - vw(0.2));
      const yTop = SURF_Y;
      const yEnd = SURF_Y + TONGUE_DROP * t;

      const c1x = X_START + Math.max(vw(1.2), TONGUE_LEN*0.80*t);
      const c1y = yTop;
      const c2x = X_START + Math.max(vw(1.6), TONGUE_LEN*0.55*t);
      const c2y = yTop + Math.max(vh(1.2), vh(2)*t);

      const h = TONGUE_THICK(t);

      return [
        `M ${X_START} ${yTop}`,
        `C ${c1x} ${c1y} ${c2x} ${c2y} ${xEnd} ${yEnd}`,
        `L ${xEnd} ${yEnd + h}`,
        `L ${X_START} ${yTop + h}`,
        'Z'
      ].join(' ');
    }

    function moveWaterGroup(percent) {
      if (!waterGroup) return;
      const minY = 0;
      const maxY = -vh(6);   
      const dy = lerp(minY, maxY, clamp(percent/100,0,1));
      waterGroup.setAttribute("transform", `translate(0 ${dy})`);
    }

    const setW1 = (t)=> {
      const y = lerp(0, (SURF_Y - w1Top0), clamp(t,0,1));
      w1.setAttribute('transform', `translate(0 ${y})`);
    };
    function setW2(t){
      const tt = clamp(t,0,1);
      water2.setAttribute('display', tt>0 ? 'inline':'none');
      water2.setAttribute('d', w2Path(tt));
    }
    const setW3 = (t)=> {
      const y = lerp(0, (SURF_Y - w3Top0), clamp(t,0,1));
      w3.setAttribute('transform', `translate(0 ${y})`);
    };

    // фазы
    const A = 0.40, B = 0.60, C = 0.85;

    function setLevel(percent){
      const L = clamp(percent/100, 0, 1);

      const t1 = (L<=A)? (L/A) : 1;
      setW1(t1);

      if (L <= A) {
        water2.setAttribute('display','none');
        water2.setAttribute('d','M0 0');
      } else {
        water2.setAttribute('display','inline');
        const t2 = (L<B)? (L-A)/(B-A) : 0.9;
        setW2(t2);
      }

      const t3 = (L<=B)? 0 : (L<C ? (L-B)/(C-B) : 1);
      setW3(t3);

      const t4 = (L<=C)? 0 : (L-C)/(1-C);
      moveWaterGroup(t4*100);
    }

    setLevel(+range.value||0);
    range.addEventListener('input', e=>setLevel(+e.target.value));
  }

  //validate inputs
  const dia = document.getElementById('durchmesser');
const winkel = document.getElementById('winkel');
const dn = document.getElementById('dn');
const laenge = document.getElementById('laenge');
const profil = document.getElementById('profil');


function validateDia() {
  if (dia.value && (dia.value < 20 || dia.value > 100)) {
    dia.setCustomValidity("Диаметр должен быть от 20 до 100 см");
  } else {
    dia.setCustomValidity("");
  }
}
function validateProfil() {
  // value будет "" у первой disabled option ("Bitte wählen…")
  if (!profil.value) {
    profil.setCustomValidity('Bitte wählen Sie ein Profil aus.');
  } else {
    profil.setCustomValidity('');
  }
}

function validateWinkel() {
  if (winkel.value && (winkel.value < 0 || winkel.value > 5)) {
    winkel.setCustomValidity("Stellungswinkel должен быть 0–5°");
  } else {
    winkel.setCustomValidity("");
  }
}

function validateDN() {
  if (dn.value && dn.value <= 0) {
    dn.setCustomValidity("DN должен быть > 0");
  } else {
    dn.setCustomValidity("");
  }
}

function validateLaenge() {
  if (laenge.value && laenge.value <= 0) {
    laenge.setCustomValidity("Länge Kanal должен быть > 0");
  } else {
    laenge.setCustomValidity("");
  }
}

// Вешаем live-валидацию
[dia, winkel, dn, laenge, profil].forEach(inp => {
  inp.addEventListener('input', () => {
    validateDia();
    validateProfil();
    validateWinkel();
    validateDN();
    validateLaenge();
    inp.reportValidity();   // сразу показать браузерное сообщение
  });
});

  //results
   const form   = document.getElementById('params');

  const $ = (id)=>document.getElementById(id);

  // вывод
const out = {
  profil: $('res-profil'),
  r:      $('res-r'),
  A:      $('res-A'),
  L:      $('res-L'),
  V:      $('res-V'),
  status: $('res-status'),
  note:   $('res-note'),
  // NEW:
  H:      $('res-H'),
  h:      $('res-h'),
  Abogen: $('res-Abogen'),
};


  // utils
  const num   = (v)=> (isFinite(v) ? v : NaN);
  const fmt   = (v, d=3)=> isFinite(v) ? v.toFixed(d) : '—';

  // единицы
  const mm2m = (mm)=> mm/1000;
  const cm2m = (cm)=> cm/100;

  // площади
  function areaRund(r_m){ return Math.PI * r_m * r_m; }

function areaEi(r_m){
  if (!(r_m > 0)) return NaN;
  const pi = Math.PI;

  // константы из формулы
  const term1 = pi/8;                         // (1/2)*pi*(r/2)^2 -> (pi/8)*r^2
  const term2 = 9 * Math.atan(0.75);         // 9 * atan(3/4)
  const term3 = -1.5;                        // -3/2
  const term4 = (pi * 106.26) / 1440;        // pi*(r/2)^2*(106.26/360) -> (pi*106.26/1440)*r^2

  const coeff = term1 + term2 + term3 + term4;
  return (r_m * r_m) * coeff;                // м²
}

  // Maulprofil — тоже "folgt" в ТЗ → TODO
function areaMaul(r_m){
  if (!(r_m > 0)) return NaN;
  return 2.378 * r_m * r_m; // м²
}

function computeArea(profil, r_m){
  switch(profil){
    case 'rund': return { A: areaRund(r_m), note: '' };
    case 'ei':   return { A: areaEi(r_m),   note: '' };
    case 'maul': return { A: areaMaul(r_m), note: '' };
    default:     return { A: NaN, note: '' };
  }
}

  // пока нет формулы Minusvolumen → принимаем 0, но показываем пометку
  function getMinusVol(){ return 0; }

  // статус по углу и уровню (согласован с твоими фазами A,B,C)
  function statusFrom(angleDeg, levelPct){
    // пороги фаз из твоего кода: A=0.40, B=0.60, C=0.85
    const L = clamp(levelPct/100, 0, 1);
    const A = 0.40, B = 0.60, C = 0.85;

    if (angleDeg <= 0.05) {
      return 'Durchfluss (Drehbogen liegt)';
    }
    if (L < A)  return 'Einstau (Beginn Füllung)';
    if (L < B)  return 'Einstau (Zunahme, mit Zunge)';
    if (L < C)  return 'Annäherung an Vollstau';
    if (L < 1)  return 'Überlauf (nach Vollstau)';
    return 'Vollstau / konstanter Überlauf';
  }

  function readInputs(){
    const fd = new FormData(form);

    const L_m        = num(parseFloat(fd.get('laenge')));          // м
    const DN_mm      = num(parseFloat(fd.get('dn')));              // мм
    const profil     = (fd.get('profil') || '').trim(); // пусто, если не выбрано
    const alpha_deg  = num(parseFloat(fd.get('alpha')));           // °
    const dia_cm     = num(parseFloat(fd.get('durchmesser')));     // см
    const winkel_deg = num(parseFloat(fd.get('winkel')));          // °
    const level_pct  = num(parseFloat(range?.value ?? '0'));       // % слайдера

    return { L_m, DN_mm, profil, alpha_deg, dia_cm, winkel_deg, level_pct };
  }

function updateResults(){
  if (!form) return;

  const v = readInputs();
  const r_m = isFinite(v.DN_mm) ? mm2m(v.DN_mm)/2 : NaN;

  // Если профиль не выбран — ничего не считаем (как мы делали ранее)
  if (!v.profil) {
    out.profil.textContent = '—';
    out.r.textContent      = isFinite(r_m) ? fmt(r_m, 4) : '—';
    out.A.textContent      = '—';
    out.L.textContent      = fmt(v.L_m, 3);
    out.V.textContent      = '—';
      // новые поля
    const H_m0 = isFinite(v.DN_mm) ? mm2m(v.DN_mm) : NaN;
    out.H && (out.H.textContent = isFinite(H_m0) ? fmt(H_m0, 3) : '—');
    out.h && (out.h.textContent = '—');
    const d_m0 = isFinite(v.dia_cm) ? cm2m(v.dia_cm) : NaN;
    $('res-Abogen') && ($('res-Abogen').textContent = isFinite(d_m0) ? fmt(Math.PI * (d_m0/2)**2, 4) : '—');
    out.status.textContent = statusFrom(v.winkel_deg || 0, v.level_pct || 0);
    out.note.textContent   = 'Bitte Profil wählen, um Fläche A und Volumen V zu berechnen.';
    // если у тебя в объекте out осталась "minus" — очищаем
    out.minus && (out.minus.textContent = '—');
    return;
  }

  // Площадь сечения выбранного профиля
  const { A, note } = computeArea(v.profil, r_m);

  // NEW: Объём без Minusvolumen
  const V = (isFinite(v.L_m) && isFinite(A)) ? v.L_m * A : NaN;

  // NEW: Высота профиля H и текущий уровень h
  // По ТЗ: для Rund и Maul высота профиля = DN; для Ei временно возьмём 2r.
  const H_m = (v.profil === 'rund' || v.profil === 'maul')
    ? (isFinite(v.DN_mm) ? mm2m(v.DN_mm) : NaN)
    : (isFinite(r_m) ? 2*r_m : NaN);

  const h_m = (isFinite(H_m) && isFinite(v.level_pct)) ? (H_m * v.level_pct/100) : NaN;

  // NEW: A_bogen — площадь проходного сечения поворотного колена
  const d_m = isFinite(v.dia_cm) ? cm2m(v.dia_cm) : NaN;
  const A_bogen = isFinite(d_m) ? Math.PI * (d_m/2)**2 : NaN;

  // Картинка + подпись профиля (PROFILE_META у тебя уже есть)
  const meta = PROFILE_META[v.profil];
  if (meta) {
    out.profil.innerHTML = `
      <div class="profil-view">
        <img src="${meta.img}" alt="${meta.label}" class="profil-img">
        <span>${meta.label}</span>
      </div>`;
  } else {
    out.profil.textContent = v.profil;
  }

  // Вывод чисел
  out.r.textContent      = fmt(r_m, 4);
  out.A.textContent      = fmt(A, 4);
  out.L.textContent      = fmt(v.L_m, 3);
  out.V.textContent      = fmt(V, 3);

  // NEW: H, h, A_bogen
  $('res-H')  && ($('res-H').textContent  = isFinite(H_m) ? fmt(H_m, 3) : '—');
  $('res-h')  && ($('res-h').textContent  = isFinite(h_m) ? fmt(h_m, 3) : '—');
  $('res-Abogen') && ($('res-Abogen').textContent = isFinite(A_bogen) ? fmt(A_bogen, 4) : '—');

  // Статус/заметки
  out.status.textContent = statusFrom(v.winkel_deg || 0, v.level_pct || 0);
  out.note.textContent   = note || '';

  // Если у тебя ещё остался out.minus — заполни прочерком
  out.minus && (out.minus.textContent = '—');
}


  // события: при изменении любого поля и слайдера — пересчёт
  if (form){
    form.addEventListener('input', updateResults);
    form.addEventListener('change', updateResults);
  }
  if (range){
    range.addEventListener('input', updateResults);
    range.addEventListener('change', updateResults);
  }

  // первый расчёт при загрузке
  updateResults();
})();
