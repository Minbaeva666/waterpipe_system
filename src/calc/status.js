import { clamp } from '../sim/easing.js';
import { PHASES } from '../shared/constants.js';

export function statusFrom(angleDeg, levelPct){
  const L = clamp(levelPct/100,0,1);
  const {A,B,C} = PHASES;
  if (angleDeg <= 0.05) return 'Durchfluss (Drehbogen liegt)';
  if (L < A)  return 'Einstau (Beginn Füllung)';
  if (L < B)  return 'Einstau (Zunahme, mit Zunge)';
  if (L < C)  return 'Annäherung an Vollstau';
  if (L < 1)  return 'Überlauf (nach Vollstau)';
  return 'Vollstau / konstanter Überlauf';
}
