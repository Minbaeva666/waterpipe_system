export const mm2m = (mm)=> mm/1000;


export function areaRund(r){ return Math.PI*r*r; }
export function areaEi(r){
  if (!(r>0)) return NaN;
  const pi=Math.PI;
  const coeff = (pi/8) + (9*Math.atan(0.75)) - 1.5 + (pi*106.26/1440);
  return r*r*coeff;
}
export function areaMaul(r){ return (r>0) ? 2.378*r*r : NaN; }

export function areaByProfile(profile, r){
  switch(profile){
    case 'rund': return areaRund(r);
    case 'ei':   return areaEi(r);
    case 'maul': return areaMaul(r);
    default:     return NaN;
  }
}
