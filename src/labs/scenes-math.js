import {newScene} from './tactile-math-cs-scenes.js';
// Each view is paired with its own image reference in the preparation directory.
const G='#356953', B='#497cb2', A='#a97838', INK='#173f38';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v===null||!Number.isFinite(v)?'—':Math.abs(v)>1e5?Number(v).toExponential(2):String(Number(v.toFixed(3)));
let serial=0;
const text=(x,y,value,extra='')=>`<text x="${x}" y="${y}" ${extra}>${esc(value)}</text>`;
const line=(x,y,a,b,extra='')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" ${extra}/>`;
function frame(title,body) {
 const id='math-material-'+(++serial);
 return `<svg class="lab-scene math-scene" viewBox="0 0 840 550" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
   <linearGradient id="${id}-glass" x2="1" y2="1">
    <stop stop-color="#fffefa"/><stop offset=".55" stop-color="#f2f5e9"/><stop offset="1" stop-color="#e3ecdc"/>
   </linearGradient>
   <linearGradient id="${id}-edge" x2="0" y2="1">
    <stop stop-color="#ebf3e5"/><stop offset="1" stop-color="#a2b4a1"/>
   </linearGradient>
  </defs>
  <g aria-hidden="true">
   <ellipse cx="420" cy="529" rx="370" ry="10" fill="#314f40" opacity=".09"/>
   <rect x="23" y="22" width="794" height="499" rx="12" fill="url(#${id}-edge)" stroke="#aabaad"/>
   <rect x="23" y="16" width="794" height="496" rx="12" fill="url(#${id}-glass)" stroke="#c1ccba"/>
   <path d="M35 21H805" fill="none" stroke="#fffef8" stroke-width="2"/>
   <path d="M36 518H804" fill="none" stroke="#6d8978" opacity=".26"/>
  </g>
  <g fill="${INK}" font-family="NotoSC,sans-serif" font-size="18">${body}</g>
 </svg>`;
}

function plot(xmin,xmax,ymin,ymax,{square=false,xlabel='x',ylabel='y',left=58,right=802,top=30,bottom=442}={}){
 if(square){const scale=Math.min((right-left)/(xmax-xmin),(bottom-top)/(ymax-ymin)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2; xmin=cx-(right-left)/scale/2;xmax=cx+(right-left)/scale/2;ymin=cy-(bottom-top)/scale/2;ymax=cy+(bottom-top)/scale/2;}
 const X=x=>left+(x-xmin)/(xmax-xmin)*(right-left),Y=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top),id='math-scene-'+(++serial);
 const nice=span=>{const raw=span/7,p=10**Math.floor(Math.log10(raw)),m=raw/p;return(m>5?10:m>2?5:m>1?2:1)*p;};
 const sx=nice(xmax-xmin),sy=nice(ymax-ymin);let grid='';
 for(let x=Math.ceil(xmin/sx)*sx;x<xmax+sx*.001;x+=sx)grid+=line(X(x),top,X(x),bottom,'stroke="#d5dfd7" stroke-width=".8"')+text(X(x),bottom+29,fmt(x),'text-anchor="middle" fill="#63776c" font-size="15"');
 for(let y=Math.ceil(ymin/sy)*sy;y<ymax+sy*.001;y+=sy)grid+=line(left,Y(y),right,Y(y),'stroke="#d5dfd7" stroke-width=".8"')+text(left-12,Y(y)+5,fmt(y),'text-anchor="end" fill="#63776c" font-size="15"');
 const xAxis=Y(Math.max(ymin,Math.min(ymax,0))),yAxis=X(Math.max(xmin,Math.min(xmax,0)));
 grid+=line(left,xAxis,right+7,xAxis,'stroke="#60786c" stroke-width="1.3"')+line(yAxis,bottom,yAxis,top-8,'stroke="#60786c" stroke-width="1.3"')+text(right,492,xlabel,'text-anchor="end" font-size="17"')+text(left,20,ylabel,'font-size="17"');
 const materials=[[G,'#ebfff3','#59967d','#1e5340'],[B,'#f2fbff','#6e9dc7','#2b5583'],[A,'#fff8d9','#d4a14d','#755020']];
 const beadDefs=materials.map(([,light,mid,dark],i)=>`<radialGradient id="${id}-bead-${i}" cx="28%" cy="23%" r="74%"><stop stop-color="${light}"/><stop offset=".40" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`).join('');
 const clip=`<defs><clipPath id="${id}"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath>${beadDefs}</defs>`;
 const path=(points,color=G,extra='')=>`<polyline points="${points.map(p=>[X(p.x??p[0])+1,Y(p.y??p[1])+2].join(',')).join(' ')}" fill="none" stroke="#647567" stroke-opacity=".22" stroke-width="6" stroke-linejoin="round"/><polyline points="${points.map(p=>[X(p.x??p[0]),Y(p.y??p[1])].join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const curve=(fn,color=G,extra='')=>path(Array.from({length:241},(_,i)=>{const x=xmin+(xmax-xmin)*i/240;return{x,y:fn(x)};}),color,extra);
 const dot=(x,y,color=G,size=6)=>{
  const index=materials.findIndex(([key])=>key===color),px=X(x),py=Y(y);
  const fill=index<0?color:`url(#${id}-bead-${index})`;
  return `<ellipse cx="${px+1}" cy="${py+size*.78}" rx="${size*.92}" ry="${size*.25}" fill="#293f36" opacity=".19"/><circle cx="${px}" cy="${py}" r="${size}" fill="${fill}" stroke="${color}" stroke-width=".8"/>`;
 };
 const arrow=(a,b,color)=>{const x=X(a[0]),y=Y(a[1]),u=X(b[0]),v=Y(b[1]),angle=Math.atan2(v-y,u-x),w=12;return Math.hypot(u-x,v-y)<1?dot(b[0],b[1],color):line(x,y,u,v,`stroke="${color}" stroke-width="6"`)+line(x-1,y-1,u-1,v-1,`stroke="#e0eed9" stroke-width="1.2" opacity=".65"`)+`<path d="M${u} ${v}L${u-w*Math.cos(angle-.42)} ${v-w*Math.sin(angle-.42)}L${u-w*.7*Math.cos(angle)} ${v-w*.7*Math.sin(angle)}L${u-w*Math.cos(angle+.42)} ${v-w*Math.sin(angle+.42)}Z" fill="${color}"/>`;};
 return {X,Y,grid,clip,curve,path,dot,arrow,wrap:body=>clip+grid+`<g clip-path="url(#${id})">${body}</g>`};
}
export function mathScene(type,p,r){
 if(type==='derivative'){const a=1,h=p.h,g=plot(-1.2,3.2,-1,8,{ylabel:'f(x) = x²'}),q=[1+h,(1+h)**2],s=2+h;return frame('割线斜率、切线极限与两点间距',g.wrap(g.curve(x=>x*x)+g.curve(x=>2*x-1,A,'stroke-dasharray="7 6"')+(h?g.curve(x=>s*(x-1)+1,B):'')+g.dot(1,1,A,8)+g.dot(...q,A,8)+line(g.X(1),g.Y(1),g.X(q[0]),g.Y(1),'stroke="#62796b" stroke-dasharray="4 4"')+line(g.X(q[0]),g.Y(1),g.X(q[0]),g.Y(q[1]),'stroke="#62796b" stroke-dasharray="4 4"'))+text(g.X(1)-15,g.Y(1)+48,'A (1, 1)','text-anchor="end"')+text(g.X(q[0])+12,g.Y(q[1])-15,`B (${fmt(q[0])}, ${fmt(q[1])})`,'fill="'+B+'"')+text(565,50,h?`割线斜率 ${fmt(s)}`:'h = 0 · 显示切线极限','fill="'+B+'"')+text(565,80,'切线斜率 2','fill="'+A+'"'));}
 if(type==='function'){const {a,b,c}=p,g=plot(-4,4,-12,12,{ylabel:'f(x)'}),v=r.vertex;return frame('二次函数的开口、顶点与纵轴交点',g.wrap(g.curve(x=>a*x*x+b*x+c)+g.dot(0,c,B)+(v?g.dot(...v):''))+text(260,20,`f(x) = ${fmt(a)}x² + ${fmt(b)}x + ${fmt(c)}`,'fill="'+G+'"')+text(600,20,v?`顶点 (${v.map(fmt).join(', ')})`:'a = 0 · '+r.kind)+(v&&v[1]>-11&&v[1]<11?text(g.X(v[0])+14,g.Y(v[1])+28,'顶点','fill="'+G+'"'):''));}
 if(type==='matrix'){const points=r.transformed,xs=points.map(q=>q[0]),ys=points.map(q=>q[1]),g=plot(Math.min(-.5,...xs)-.3,Math.max(1.5,...xs)+.5,Math.min(-.5,...ys)-.3,Math.max(1.5,...ys)+.3,{square:true});const polygon=(list,c,dash=false)=>`<polygon points="${list.map(q=>[g.X(q[0]),g.Y(q[1])].join(',')).join(' ')}" fill="${c}" fill-opacity=".09" stroke="${c}" stroke-width="2.5" ${dash?'stroke-dasharray="7 5"':''}/>`;return frame('单位正方形与矩阵变换后的图形，坐标等比例',g.wrap(polygon(r.original,B,true)+polygon(points,G)+g.arrow([0,0],points[1],G)+g.arrow([0,0],points[3],G)+points.map(q=>g.dot(...q,G,5)).join(''))+text(80,50,`M = [ ${fmt(p.a)}  ${fmt(p.b)} ; ${fmt(p.c)}  ${fmt(p.d)} ]`)+points.map((q,i)=>text(g.X(q[0])+12,g.Y(q[1])+(i===0?27:-15),`P${i} (${q.map(fmt).join(', ')})`)).join(''));}
 if(type==='vector'||type==='projection'){
 const pts=type==='vector'?[[0,0],[r.ux,r.uy],[r.vx,r.vy],[r.x,r.y]]:[[0,0],[r.x,r.y],[r.px,r.py]],xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),g=plot(Math.min(-1,...xs)-.4,Math.max(1,...xs)+.8,Math.min(-1,...ys)-.5,Math.max(1,...ys)+.8,{square:true});
 if(type==='vector'){const u=[r.ux,r.uy],v=[r.vx,r.vy],sum=[r.x,r.y],start=[u[0]*r.phase,u[1]*r.phase],end=[start[0]+v[0],start[1]+v[1]],shape=`<polygon points="${[[0,0],u,sum,v].map(q=>[g.X(q[0]),g.Y(q[1])].join(',')).join(' ')}" fill="${G}" fill-opacity=".05"/>`;return frame('两个向量首尾相接，坐标等比例',g.wrap(shape+g.path([v,sum],B,'stroke-dasharray="6 6" opacity=".5"')+g.path([[0,0],v],B,'stroke-dasharray="6 6" opacity=".4"')+g.arrow([0,0],u,G)+g.arrow(start,end,B)+`<g opacity="${.35+.65*r.phase}">${g.arrow([0,0],sum,A)}</g>`+g.dot(...u,G)+g.dot(...sum,A))+text(g.X(u[0])-10,g.Y(u[1])+48,`u = (${u.join(', ')})`,'fill="'+G+'" text-anchor="end"')+text(g.X(end[0])+12,g.Y(end[1])+25,`v = (${v.join(', ')})`,'fill="'+B+'"')+text(g.X(sum[0])-10,g.Y(sum[1])-24,`u + v = (${sum.join(', ')})`,'fill="'+A+'" text-anchor="end"'));}
 const end=[r.x-r.rx*r.phase,r.y-r.ry*r.phase];return frame('向量沿指定方向的投影及垂直残差',g.wrap(g.path([[-8*r.dx,-8*r.dy],[8*r.dx,8*r.dy]],'#b2bfb6')+g.arrow([0,0],[r.x,r.y],B)+g.arrow([0,0],[r.px,r.py],G)+g.path([[r.x,r.y],[r.px,r.py]],A,'stroke-dasharray="6 5"')+g.dot(...end,A))+text(g.X(r.x)+12,g.Y(r.y)-15,`v = (${fmt(r.x)}, ${fmt(r.y)})`,'fill="'+B+'"')+text(g.X(r.px)+15,g.Y(r.py)+25,'proj(v)','fill="'+G+'"'));}
 if(type==='taylor'){const g=plot(-4,4,-2,2,{xlabel:'x / rad',ylabel:'函数值'});return frame('正弦与局部泰勒多项式比较',g.wrap(g.path(r.points.map(q=>[q.x,q.exact]),B,'stroke-dasharray="7 5"')+g.path(r.points)+line(g.X(p.x),30,g.X(p.x),442,`stroke="${A}" stroke-dasharray="4 4"`)+g.dot(p.x,r.value,G))+text(76,59,`${p.order} 阶多项式`,'fill="'+G+'"')+text(76,87,'sin x','fill="'+B+'"'));}
 if(type==='bisection'){const g=plot(0,3,-p.target,9-p.target,{ylabel:'f(x) = x² − '+fmt(p.target)});return frame('二分求根区间与当前中点',g.wrap(g.curve(x=>x*x-p.target)+line(g.X(r.a),30,g.X(r.a),442,`stroke="${B}" stroke-dasharray="5 5"`)+line(g.X(r.b),30,g.X(r.b),442,`stroke="${B}" stroke-dasharray="5 5"`)+g.dot(r.mid,r.value,A))+[r.a,r.b].map((v,i)=>`<g><rect x="${g.X(v)-10}" y="420" width="20" height="25" rx="3" fill="${i?B:A}" stroke="#786846"/><rect x="${g.X(v)-6}" y="414" width="12" height="8" rx="2" fill="#b9a472"/><path d="M${g.X(v)-5} 425h10" stroke="#fff8db"/></g>`).join('')+text(90,60,`第 ${r.step} 步 · [${fmt(r.a)}, ${fmt(r.b)}]`)+text(90,91,`m = ${fmt(r.mid)}`,'fill="'+A+'"'));}
 if(type==='trig'){const g=plot(0,4,-3.3,3.3,{left:290,right:802,xlabel:'时间 / s',ylabel:'数值'}),cx=135,cy=240,rad=85,theta=2*Math.PI*r.frequency*r.time+r.phase,xx=cx+rad*Math.cos(theta),yy=cy-rad*Math.sin(theta);return frame('圆周相位投影到正弦信号',`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="#e4efe0" fill-opacity=".25" stroke="#9e8551" stroke-width="7"/>${line(30,cy,240,cy,'stroke="#c9d3c8"')}${line(cx,135,cx,345,'stroke="#c9d3c8"')}${line(cx,cy,xx,yy,`stroke="${G}" stroke-width="3"`)}<circle cx="${xx}" cy="${yy}" r="7" fill="${G}"/>${text(135,375,'相位','text-anchor="middle"')}${g.wrap(g.path(r.points)+g.dot(r.time,r.value,A)+line(g.X(r.time),30,g.X(r.time),442,`stroke="${A}" stroke-dasharray="4 5"`))}`);}
 if(type==='euler'){const g=plot(0,4,0,1.1,{xlabel:'时间 / s',ylabel:'y'});return frame('欧拉折线与连续精确解',g.wrap(g.curve(x=>Math.exp(-p.rate*x),B,'stroke-dasharray="7 5"')+g.path(r.points)+r.points.map(q=>g.dot(q.x,q.y,G,5)).join('')+line(g.X(r.time),g.Y(r.value),g.X(r.time),g.Y(r.exact),`stroke="${A}" stroke-width="3"`))+text(440,65,'实线：欧拉近似','fill="'+G+'"')+text(440,94,'虚线：精确解','fill="'+B+'"'));}
 if(type==='bernoulli'){const g=plot(0,100,0,1,{left:340,right:790,xlabel:'试验次数',ylabel:'累计频率'});return frame('累计频率与理论概率',`<path d="M80 130V410Q80 440 170 440T260 410V130" fill="#dbe9df" fill-opacity=".25" stroke="#849b8b" stroke-width="3"/><ellipse cx="170" cy="130" rx="90" ry="12" fill="none" stroke="#a28a51" stroke-width="6"/>${Array.from({length:r.trials},(_,i)=>`<circle cx="${94+i%10*17}" cy="${414-Math.floor(i/10)*22}" r="8" fill="${i<r.hits?G:'#e5ddca'}" stroke="#b4bda9"/><circle cx="${91+i%10*17}" cy="${411-Math.floor(i/10)*22}" r="2" fill="white"/>`).join('')}${text(170,100,`成功 ${r.hits} / ${r.trials}`,'text-anchor="middle"')}`+g.wrap(line(g.X(0),g.Y(r.probability),g.X(100),g.Y(r.probability),`stroke="${A}" stroke-width="2" stroke-dasharray="7 5"`)+g.path(r.history)+r.history.slice(-1).map(q=>g.dot(q.x,q.y,G)).join(''))+text(510,65,`理论概率 ${fmt(r.probability)}`,'fill="'+A+'"')+(!r.trials?text(420,235,'播放后逐次记录结果','text-anchor="middle"'):''));}
 if(type==='integral'){const g=plot(0,p.upper,0,p.upper**2*1.12,{xlabel:'x',ylabel:'f(x) = x²'});return frame('矩形近似面积与精确曲线',g.wrap(r.rectangles.map(q=>`<rect x="${g.X(q.x)}" y="${g.Y(q.height)}" width="${g.X(q.width)-g.X(0)}" height="${g.Y(0)-g.Y(q.height)}" fill="${G}" fill-opacity=".23" stroke="${G}" stroke-opacity=".65"/><path d="M${g.X(q.x)+2} ${g.Y(q.height)+2}h${Math.max(0,g.X(q.width)-g.X(0)-4)}" stroke="#f8fff6" stroke-width="2"/><path d="M${g.X(q.x)+g.X(q.width)-g.X(0)} ${g.Y(q.height)}l3 -3v${g.Y(0)-g.Y(q.height)}l-3 3" fill="#37614b" fill-opacity=".25"/>`).join('')+g.curve(x=>x*x))+text(88,65,`${r.count} 个矩形 · Δx = ${fmt(p.upper/r.count)}`));}
 if(type==='descent'){const xs=r.points.map(q=>q.x),lo=Math.min(-1,...xs)-1,hi=Math.max(4,...xs)+1,g=plot(lo,hi,0,Math.max((lo-3)**2,(hi-3)**2)*1.04,{ylabel:'f(x) = (x − 3)²'});return frame('梯度下降的真实迭代位置',g.wrap(g.curve(x=>(x-3)**2)+g.path(r.points,A,'stroke-dasharray="4 4"')+r.points.map((q,i)=>g.dot(q.x,q.y,i===r.points.length-1?G:A,i===r.points.length-1?8:4)).join(''))+text(470,60,`学习率 ${fmt(p.rate)} · ${p.steps} 次迭代`)+text(470,89,`当前位置 ${fmt(r.x)}`,'fill="'+G+'"'));}
 return ['complex','series','leastSquares','linearProgram'].includes(type)?newScene(type,p,r):null;
}
