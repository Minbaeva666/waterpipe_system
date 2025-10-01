// src/ui/validation.js
export function initValidation() {
  const dia    = document.getElementById('durchmesser');
  const winkel = document.getElementById('winkel');
  const dn     = document.getElementById('dn');
  const laenge = document.getElementById('laenge');
  const profil = document.getElementById('profil');

  const mapping = [
    ['durchmesser', dia],
    ['winkel',      winkel],
    ['dn',          dn],
    ['laenge',      laenge],
    ['profil',      profil],
  ];
  const missing = mapping.filter(([,el]) => !el).map(([id]) => id);
  if (missing.length) {
    console.warn('validation.js: missing inputs in DOM:', missing.join(', '));
  }

function vDia() { // Durchmesser (mm)
  if (!dia) return;
  if (dia.value && (dia.value < 200 || dia.value > 800)) {
    dia.setCustomValidity('Durchmesser: 200–800 mm');
  } else dia.setCustomValidity('');
}
function vProfil() {
  if (!profil) return;
  profil.setCustomValidity(profil.value ? '' : 'Bitte Profil wählen.');
}
function vWinkel() { // Stellungswinkel 0–90
  if (!winkel) return;
  if (winkel.value && (winkel.value < 0 || winkel.value > 90)) {
    winkel.setCustomValidity('Stellungswinkel: 0–90°');
  } else winkel.setCustomValidity('');
}
function vDN() { // DN 200–2000
  if (!dn) return;
  if (dn.value && (dn.value < 200 || dn.value > 2000)) {
    dn.setCustomValidity('DN: 200–2000 mm');
  } else dn.setCustomValidity('');
}
function vL() { // Länge 100–10000
  if (!laenge) return;
  if (laenge.value && (laenge.value < 100 || laenge.value > 10000)) {
    laenge.setCustomValidity('Länge: 100–10000 m');
  } else laenge.setCustomValidity('');
}

const alpha = document.getElementById('alpha');
function vAlpha() { // Winkel ϑ 0–6
  if (!alpha) return;
  if (alpha.value && (alpha.value < 0 || alpha.value > 6)) {
    alpha.setCustomValidity('Winkel ϑ: 0–6°');
  } else alpha.setCustomValidity('');
}
const inputs = [dia, winkel, dn, laenge, profil, alpha].filter(Boolean);
inputs.forEach(inp => inp.addEventListener('input', () => {
  vDia(); vProfil(); vWinkel(); vDN(); vL(); vAlpha(); inp.reportValidity();
}));

}
