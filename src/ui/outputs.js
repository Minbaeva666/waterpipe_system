// src/ui/outputs.js
import { PROFILE_META } from '../shared/constants.js';
import { mm2m, areaByProfile } from '../calc/areas.js';
import { statusFrom } from '../calc/status.js';
import { createProfileView } from '../ui/templates.js';

const $ = id => document.getElementById(id);
const fmt = (v, d=3) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const toNum = v => {
  const x = Number(v);
  return Number.isFinite(x) ? x : NaN;
};

const setText = (el, value) => { if (el) el.textContent = value; };
const replaceWithNode = (el, node) => { if (el && node) { el.replaceChildren(node); } };
const clear = (el) => { if (el) el.replaceChildren(); };

export function updateOutputs(model){
  const out = {
    profil:  $('res-profil'),
    r:       $('res-r'),
    A:       $('res-A'),
    L:       $('res-L'),
    V:       $('res-V'),
    status:  $('res-status'),
    note:    $('res-note'),    
    H:       $('res-H'),
    h:       $('res-h'),
    Abogen:  $('res-Abogen'),
  };

  const r_m = Number.isFinite(model.DN_mm) ? mm2m(model.DN_mm)/2 : NaN;
  const H_m = (model.profil === 'rund' || model.profil === 'maul')
    ? (Number.isFinite(model.DN_mm) ? mm2m(model.DN_mm) : NaN)
    : (Number.isFinite(r_m) ? 2 * r_m : NaN);

  const h_m = (Number.isFinite(H_m) && Number.isFinite(model.level_pct))
    ? (H_m * model.level_pct / 100)
    : NaN;

  const A = areaByProfile(model.profil, r_m);
  const V = (Number.isFinite(model.L_m) && Number.isFinite(A)) ? model.L_m * A : NaN;

  const durchmesser_mm = toNum(model.durchmesser_mm);
  const d_m = Number.isFinite(durchmesser_mm) ? mm2m(durchmesser_mm) : NaN;
  const A_bogen = Number.isFinite(d_m) ? Math.PI * (d_m / 2) ** 2 : NaN;

  const meta = PROFILE_META[model.profil];
  if (meta && meta.img) {
    replaceWithNode(out.profil, createProfileView(meta));
  } else if (out.profil) {
    clear(out.profil);
    setText(out.profil, model.profil || '—');
  }

  setText(out.r,      fmt(r_m, 4));
  setText(out.A,      fmt(A, 4));
  setText(out.L,      fmt(model.L_m, 3));
  setText(out.V,      fmt(V, 3));
  setText(out.H,      fmt(H_m, 3));
  setText(out.h,      fmt(h_m, 3));
  setText(out.Abogen, fmt(A_bogen, 4));

  setText(out.status, statusFrom(model.winkel_deg || 0, model.level_pct || 0));

  setText(out.note, '');
}
