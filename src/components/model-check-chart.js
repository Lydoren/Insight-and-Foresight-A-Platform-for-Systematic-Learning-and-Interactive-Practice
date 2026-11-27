import { esc } from './ui.js';

const num = value => String(Number(value.toPrecision(4)));
const palette = ['var(--model-ink)','#ad572f'];
const gridValues = (min,max) => Array.from({length:6},(_,index)=>min+(max-min)*index/5);

function axisBounds(values) {
  const low=Math.min(...values), high=Math.max(...values);
  const rough=(high-low||Math.max(1,Math.abs(high)*.06))/5;
  const power=10**Math.floor(Math.log10(rough));
  const tick=([1,2,2.5,5,10].find(v=>v*power>=rough)||10)*power;
  let start=Math.floor(low/tick)*tick;
  if (high>start+5*tick) start=Math.min(low,high-5*tick);
  return [start,start+5*tick];
}

export function modelChart(entry,round,models,evaluation) {
  const [start,end]=entry.range;
  const data=entry.categories;
  const samples = gridValues(start,end);
  const coordinates = data ? [0,1] : Array.from({length:65},(_,i)=>start+(end-start)*i/64);
  const shown = evaluation ? [...round.fit,...round.holdout] : round.fit;
  const [low,high]=axisBounds([...shown.map(p=>p.y),...models.flatMap(model=>(data?[0,1]:coordinates).map(model.predict))]);
  const px=x=>75+(x-start)/(end-start)*640;
  const py=y=>263-(y-low)/(high-low)*218;
  const horizontal=gridValues(low,high).map(tick=>'<path d="M75 '+py(tick)+'H715"/><text x="64" y="'+(py(tick)+6)+'" text-anchor="end">'+num(tick)+'</text>').join('');
  const vertical=(data?[0,1]:samples).map((tick,i)=>'<path d="M'+px(tick)+' 45V263"/><text x="'+px(tick)+'" y="291" text-anchor="middle">'+esc(data?.[i]||num(tick))+'</text>').join('');
  const divider=Math.max(...round.fit.map(p=>p.x));
  const shade=!data&&divider<end?'<rect x="'+px(divider)+'" y="45" width="'+(715-px(divider))+'" height="218" fill="url(#model-holdout-grid)"/>':'';
  const curves=models.map((model,i)=>{
    const path=data?[0,1].map(x=>'M'+px(x-.24)+','+py(model.predict(x))+'H'+px(x+.24)).join('')
      :coordinates.map((x,j)=>(j?'L':'M')+px(x)+','+py(model.predict(x))).join(' ');
    return '<path class="model-curve" d="'+path+'" fill="none" stroke="'+palette[i]+'" stroke-width="3.5" stroke-linecap="round"'+(i?' stroke-dasharray="10 4"':'')+'/>';
  }).join('');
  const observed=shown.map((row,i)=>{
    const jitter=data?((i%4)-1.5)*.055:0;
    const holdout=row.id.startsWith('holdout');
    return '<circle cx="'+px(row.x+jitter)+'" cy="'+py(row.y)+'" r="'+(holdout?6:5)+'" fill="'+(holdout?'#e4ac5e':'#294f44')
      +'" stroke="#fffdf5" stroke-width="2"><title>'+esc((holdout?'留出观测':'拟合观测')+' · '+(data?.[row.x]??row.x)+' / '+row.y)+' </title></circle>';
  }).join('');
  return '<svg class="model-chart" viewBox="0 0 752 326" role="img" aria-label="'+esc(entry.xLabel+' 与 '+entry.yLabel+(evaluation?' 的预测与留出观测':' 的拟合观测'))
    +'"><defs><pattern id="model-holdout-grid" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#8b977c"/></pattern></defs>'
    +shade+'<g class="model-chart-axis">'+horizontal+vertical+'</g><path d="M75 45V263H715" fill="none" stroke="#405f52" stroke-width="1.5"/>'
    +curves+observed+'<text x="75" y="27">'+esc(entry.yLabel)+'</text><text x="715" y="320" text-anchor="end">'+esc(entry.xLabel)+'</text></svg>';
}
