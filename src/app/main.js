// src/app/main.js
import { init as initWaterCanvas } from '../sim/waterCanvas.js';
import { initBindings } from '../ui/bindings.js';
import { updateOutputs } from '../ui/outputs.js';
import { initValidation } from '../ui/validation.js';


document.addEventListener('DOMContentLoaded', () => {
  const water = initWaterCanvas();

  const bindings = initBindings({
    getWaterSnapshot: () => water.getSnapshot()
  });

  const pipeRange  = document.getElementById('pipeRange');
  const waterRange = document.getElementById('waterRange');
  const form       = document.getElementById('params');

  initValidation();

  // collect current UI state + water snapshot (for bindings)
  function collectFormState(){
    return {
      laenge:      Number(document.getElementById('laenge')?.value || 0),
      dn:          Number(document.getElementById('dn')?.value || 0),
      profil:      String(document.getElementById('profil')?.value || ''),
      alpha:       Number(document.getElementById('alpha')?.value || 0),
      durchmesser: Number(document.getElementById('durchmesser')?.value || 0),
      winkel:      Number(document.getElementById('winkel')?.value || 0),
      pipePct:     Number(pipeRange?.value || 0),
      waterPct:    Number(waterRange?.value || 0),
      snapshot:    water.getSnapshot(),
    };
  }

  // Mapping to the legacy model specifically for outputs.js
  function toOutputsModel(st){
    return {
      // outputs.js expectations:
      DN_mm:           st.dn,                 // mm
      L_m:             st.laenge,             // m
      profil:          st.profil,
      level_pct:       st.waterPct,           // %
      durchmesser_mm:  st.durchmesser,        // mm
      winkel_deg:      st.winkel,             // °
      // you can pass the rest if needed:
      alpha_deg:       st.alpha,
      // the water snapshot can be useful if you decide to use it in outputs:
      snapshot:        st.snapshot
    };
  }

  const rebake = () => {
    const st = collectFormState();
    // 1) calculations/outputs — pass the legacy model
    updateOutputs(toOutputsModel(st));
    // 2) 3D/frames — pass the current UI state + snapshot
    bindings.update(st);
  };

  pipeRange?.addEventListener('input', () => {
    water.setLiftPercent?.(Number(pipeRange.value));
    rebake();
  });

  waterRange?.addEventListener('input', () => {
    water.setWaterPercent?.(Number(waterRange.value));
    rebake();
  });

  form?.addEventListener('input', rebake);
  rebake(); // first compute
});
