import { esc } from '../components/ui.js';

const display = value => String(Number(value.toFixed(4)));

function clippedLine([a,b,c], [left,right,bottom,top]) {
  const points = [];
  const take = (x,y) => {
    if (x < left-1e-8 || x > right+1e-8 || y < bottom-1e-8 || y > top+1e-8) return;
    if (!points.some(([u,v]) => Math.abs(x-u)<1e-8 && Math.abs(y-v)<1e-8)) points.push([x,y]);
  };
  if (b) {
    take(left,(c-a*left)/b);
    take(right,(c-a*right)/b);
  }
  if (a) {
    take((c-b*bottom)/a,bottom);
    take((c-b*top)/a,top);
  }
  return points.slice(0,2);
}

export function eliminationLines(rows, outcomes, zoom) {
  const colors = ['#7be7eb','#ffc75d'];
  const [a,b,c] = rows[0];
  const [d,e,f] = rows[1];
  const determinant = a*e-b*d;
  const exact = determinant ? [(c*e-b*f)/determinant,(a*f-c*d)/determinant] : null;
  const marks = outcomes.flatMap(({ result },index) => result.status === 'unique'
    ? [{ point:result.solution.map(value=>value/1000), color:colors[index], index }] : []);
  const allPoints = [...marks.map(item=>item.point), ...(exact ? [exact] : [])];
  const extent = Math.min(40, Math.max(3,...allPoints.flatMap(point=>point.map(value=>Math.abs(value)*1.2))));
  const center = zoom && exact ? exact : [0,0];
  const radius = zoom && exact ? Math.max(.025,...marks.map(({ point }) =>
    1.45*Math.max(Math.abs(point[0]-exact[0]),Math.abs(point[1]-exact[1])))) : extent;
  const [left,right,bottom,top] = [center[0]-radius,center[0]+radius,center[1]-radius,center[1]+radius];
  const box = [left,right,bottom,top];
  const X = value => 48+448*(value-left)/(right-left);
  const Y = value => 197-169*(value-bottom)/(top-bottom);
  const coord = value=>Number(value.toFixed(3));
  const x = value=>coord(X(value));
  const y = value=>coord(Y(value));
  const line = (x1,y1,x2,y2,stroke,width=1) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2
    +'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const points = (start,end) => Array.from({length:5},(_,index)=>start+(end-start)*index/4);
  const vertical=points(left,right), horizontal=points(bottom,top);
  const grid = vertical.map(value => line(x(value),28,x(value),197,'#365966')
    + '<text x="'+x(value)+'" y="218" text-anchor="middle">'+display(value)+'</text>').join('')
    + horizontal.map(value => line(48,y(value),496,y(value),'#365966')
      + '<text x="43" y="'+(y(value)+4)+'" text-anchor="end">'+display(value)+'</text>').join('');
  const curves=rows.map((row,index) => {
    const ends=clippedLine(row,box);
    if (ends.length<2) return '';
    return line(x(ends[0][0]),y(ends[0][1]),x(ends[1][0]),y(ends[1][1]),colors[index],index===0?4:2);
  }).join('');
  const inView = ([u,v]) => u>=left && u<=right && v>=bottom && v<=top;
  const marker = exact && inView(exact)
    ? '<circle cx="'+x(exact[0])+'" cy="'+y(exact[1])+'" r="7" stroke="#fff8df" stroke-width="2" fill="none"/>'
    : '';
  const observations=marks.filter(({ point })=>inView(point)).map(({ point:[u,v],color,index }) =>
    index===0 ? '<path d="M '+x(u)+' '+(y(v)-5)+' l 5 5 -5 5 -5 -5 Z" fill="'+color+'" stroke="#092032"/>'
      : '<circle cx="'+x(u)+'" cy="'+y(v)+'" r="4.8" fill="'+color+'" stroke="#092032"/>').join('');
  const legend = '<p class="ge-plot-legend"><span>青线为原方程一，金线为原方程二。</span>'
    + '<span>空心圈为原方程交点，菱形和实心圆分别是两种策略的解。</span></p>';
  const summary = exact
    ? '原方程的交点约为 ('+display(exact[0])+'，'+display(exact[1])+')。'
    : '原方程没有唯一交点。两线平行、重合，或有一式不构成直线。';
  return '<svg role="img" aria-label="'+esc(summary)+'" viewBox="0 0 520 233" class="ge-line-plot">'
    +'<rect x="0" y="0" width="520" height="233" rx="12" fill="#073440"/>'
    +'<g fill="#cde9e6" font-size="13" font-family="NotoSC,sans-serif">'+grid
    +'<text x="505" y="213">x₁</text><text x="36" y="17">x₂</text></g>'
    +curves+marker+observations+'</svg>'+legend+'<p class="ge-plot-summary">'+esc(summary)+'</p>';
}
