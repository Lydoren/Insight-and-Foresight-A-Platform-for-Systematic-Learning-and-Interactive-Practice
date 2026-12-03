import { esc } from './ui.js';
import { designNumber } from '../tools/experiment-design.js';
import { euler } from '../labs/advanced-models.js';
import { quarterWaveMatch } from '../labs/bench-quarter-wave.js';
import { externalMerge } from '../labs/bench-external-merge.js';
import { priorShift } from '../labs/bench-prior-shift.js';

function graph({series, title, xTitle, yTitle, xRange, yMax, zone}) {
  const x = value=>49+(value-xRange[0])/(xRange[1]-xRange[0])*243;
  const y = value=>188-149*value/yMax;
  const ticks = Array.from({length:5},(_,i)=>i/4);
  const markings=ticks.map(f=>{
    const xTick=xRange[0]+f*(xRange[1]-xRange[0]);
    const yTick=f*yMax;
    return '<path class="design-plot-grid" d="M'+x(xTick)+' 39V188M49 '+y(yTick)+'H292"/><text x="'+x(xTick)+'" y="210" text-anchor="middle">'+designNumber(xTick,3)+'</text><text x="43" y="'+(y(yTick)+5)+'" text-anchor="end">'+designNumber(yTick,3)+'</text>';
  }).join('');
  const shade=zone?'<rect x="'+x(zone[0])+'" width="'+(x(zone[1])-x(zone[0]))+'" y="39" height="149" fill="var(--design-soft)"/>':'';
  const paths=series.map(({points},i)=>{
    const path=points.map(([a,b],j)=>(j?'L':'M')+x(a)+','+y(b)).join(' ');
    return '<path class="design-plot-trace line-'+i+'" d="'+path+'" fill="none" stroke-width="2.6" />';
  }).join('');
  return '<figure class="design-plot"><figcaption>'+esc(title)+'</figcaption><svg viewBox="0 0 320 240" role="img" aria-label="'+esc(title+'，横轴'+xTitle+'，纵轴'+yTitle)+'">'
    +shade+markings+'<path d="M49 39V188H292" fill="none" stroke="#3d5148" stroke-width="1.1"/>'+paths
    +'<text x="49" y="24">'+esc(yTitle)+'</text><text x="292" y="236" text-anchor="end">'+esc(xTitle)+'</text></svg>'
    +'<div class="design-plot-legend">'+series.map(({name},i)=>'<span><i class="line-'+i+'"></i>'+esc(name)+'</span>').join('')+'</div></figure>';
}

export function experimentDesignPlot(design, cell) {
  const p=cell.parameters;
  switch (design.id) {
    case 'math': {
      const {points}=euler(p,cell.launchStep);
      return graph({
        title:'同一时刻的解析解与近似解',xTitle:'时间（s）',yTitle:'数值',xRange:[0,4],yMax:1,
        series:[{name:'解析解',points:Array.from({length:41},(_,i)=>[i/10,Math.exp(-p.rate*i/10)])},
          {name:'欧拉近似',points:points.map(({x,y})=>[x,y])}],
      });
    }
    case 'cs': {
      const frames=[...new Set(Array.from({length:21},(_,i)=>Math.round(cell.launchStep*i/20)))];
      const readings=frames.map(step=>{const state=externalMerge(p,step);return [step,state.reads+state.writes];});
      return graph({title:'逐步累积的页传输',xTitle:'步骤',yTitle:'页次',xRange:[0,cell.launchStep],yMax:cell.readings[0],
        series:[{name:'读写合计',points:readings}]});
    }
    case 'physics': {
      const state=quarterWaveMatch(p,cell.launchStep);
      const points=state.measured.map(point=>[point.frequency,point.power*100]);
      const base=100*state.baseline;
      return graph({title:'扫频读数与判定频带',xTitle:'频率（MHz）',yTitle:'反射功率（%）',xRange:[state.low,state.high],
        yMax:Math.max(1, Math.ceil(Math.max(base,...points.map(point=>point[1])))),zone:[95,105],
        series:[{name:'匹配段',points},{name:'直接接驳',points:[[state.low,base],[state.high,base]]}]});
    }
    default: {
      const {trueAlerts,falseAlerts}=priorShift(p,cell.launchStep);
      const total=trueAlerts+falseAlerts;
      const fractions=total?[trueAlerts/total,falseAlerts/total]:[0,0];
      return '<figure class="design-plot design-alerts"><figcaption>按预警来源拆分</figcaption>'
        +'<div class="design-alert-bar" role="img" aria-label="'+esc('真预警 '+designNumber(trueAlerts)+' 条，假预警 '+designNumber(falseAlerts)+' 条')+'">'
        +fractions.map(percent=>'<span style="width:'+100*percent+'%"></span>').join('')+'</div>'
        +'<dl><div><dt>真预警</dt><dd>'+designNumber(trueAlerts)+' 条</dd></div><div><dt>假预警</dt><dd>'+designNumber(falseAlerts)+' 条</dd></div></dl>'
        +(!total?'<p>这组条件没有产生预警。</p>':'')+'</figure>';
    }
  }
}
