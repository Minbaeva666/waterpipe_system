export function createState(){
  let data = { level_pct: 0 };
  const get = ()=>data;
  const set = (patch)=>{ data = {...data, ...patch}; };
  return { get, set };
}
