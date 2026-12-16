export const labEscape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function labNumber(value) {
  if (value===null) return '—';
  if (typeof value!=='number') return labEscape(value);
  const magnitude = Math.abs(value);
  return magnitude>1e6 || (magnitude>0 && magnitude<1e-4)
    ? value.toExponential(2) : Number(value.toFixed(4)).toString();
}

export function defaultParameters(config){return {...config.fixed,...Object.fromEntries(config.fields.map(([k,,,,,v])=>[k,v])),...(config.select?{[config.select[0]]:config.select[3]}:{})};}
