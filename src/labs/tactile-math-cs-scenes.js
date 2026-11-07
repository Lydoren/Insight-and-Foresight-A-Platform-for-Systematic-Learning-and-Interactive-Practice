import {tactileMathCsDefinitions as definitions} from './tactile-math-cs-config.js';
let serial=0;
const f=n=>Number(n.toFixed(3));
export function newScene(type,p={},r={}){
 if(!definitions[type])return null;
 const isMath=definitions[type].subject==='math';
 const id='tactile-'+(++serial),c=isMath?'#42745a':'#437eb5',X=x=>420+x*85,Y=y=>245-y*47;
 const surface=isMath?['#fffdf2','#e8eee1','#a6baaa']:['#edf7fb','#bad4e6','#7cabc7'];
 const rail=isMath?['#eef3e6','#c3d5c4','#93a999']:['#f0f4ef','#bcc8c7','#738689'];
 const txt=(x,y,t)=>`<text x="${x}" y="${y}" fill="#193b3a" font-size="18" text-anchor="middle">${t}</text>`;
 const wire=(x,y,a,b)=>`<path d="M${x} ${y}L${a} ${b}" stroke="#a08043" stroke-width="5" fill="none"/><path d="M${x} ${y-1}L${a} ${b-1}" stroke="#f2deb0" stroke-width="1"/>`;
 const block=(x,y,w,h,label)=>`<g filter="url(#${id}-shadow)"><path d="M${x} ${y}l10 -9h${w}v${h}l-10 9Z" fill="#a5b4b3"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#${id}-porcelain)" stroke="#8d9c98"/><path d="M${x+5} ${y+5}h${w-10}" stroke="white" stroke-width="2"/>${txt(x+w/2,y+h/2+6,label)}</g>`;
 const ball=(x,y,label)=>`<circle cx="${x}" cy="${y}" r="12" fill="url(#${id}-ball)" filter="url(#${id}-shadow)"/>${txt(x,y-22,label)}`;
 let body='';
 const axes=()=>wire(100,245,755,245)+wire(420,410,420,55)+txt(770,249,'x')+txt(420,40,'y');
 if(type==='complex'){const rad=100+r.radius*40,angle=r.angle,target=(Number(p.angle)||0)*Math.PI/180,gx=420+rad*Math.cos(target),gy=245-rad*Math.sin(target),xx=420+rad*Math.cos(angle),yy=245-rad*Math.sin(angle),arc=Math.abs(angle)<.001?'':`<path d="M420 245L${420+rad*.45} 245A${rad*.45} ${rad*.45} 0 ${Math.abs(angle)>Math.PI?1:0} ${angle<0?1:0} ${420+rad*.45*Math.cos(angle)} ${245-rad*.45*Math.sin(angle)}Z" fill="#b8cc94" fill-opacity=".45" stroke="#72945d"/>`;body=`<circle cx="420" cy="245" r="${rad}" fill="#d5e8d9" fill-opacity=".18" stroke="#9b844f" stroke-width="9"/><circle cx="420" cy="245" r="${rad-4}" fill="none" stroke="#f3dfad" stroke-width="2"/>`+axes()+arc+`<path d="M420 245L${gx} ${gy}" stroke="#6b8d68" stroke-width="5" stroke-dasharray="8 7" opacity=".45"/><circle cx="${gx}" cy="${gy}" r="10" fill="none" stroke="#70916c" stroke-width="2"/><path d="M420 245L${xx} ${yy}" stroke="#204e3e" stroke-width="12" stroke-linecap="round"/><path d="M419 242L${xx-1} ${yy-3}" stroke="#9dbd82" stroke-width="3" stroke-linecap="round"/>`+ball(xx,yy,`z = ${f(r.x)} + ${f(r.y)}i`)+ball(420,245,'O')+txt(180,75,`|z| = ${f(r.modulus)}`)+txt(650,75,`θ = ${f(angle*180/Math.PI)}°`)+txt(gx,Math.max(28,gy-27),'目标');}

 if(type==='series'){const scale=170/Math.max(1,Math.abs(r.limit));body=wire(65,310,780,310);r.terms.forEach((v,i)=>{const h=Math.abs(v)*scale;body+=block(75+i*22,v>=0?310-h:310,17,Math.max(2,h),'');});body+=txt(420,75,`S${r.n} = ${f(r.sum)}；极限 = ${f(r.limit)}`);}
 if(type==='leastSquares'){
  const px=x=>420+x*95,py=y=>290-y*26;
  body=wire(140,290,710,290)+wire(420,430,420,70)+txt(730,295,'x')+txt(420,52,'y');
  for(const x of [-2,-1,1,2])body+=txt(px(x),315,x);
  for(const y of [-4,-2,2,4,6])body+=txt(398,py(y)+6,y);
  body+=wire(px(-2.5),py(-2.5*r.currentSlope+r.currentIntercept),px(2.5),py(2.5*r.currentSlope+r.currentIntercept));
  r.points.forEach(q=>{body+=`<path d="M${px(q.x)} ${py(q.y)}V${py(r.currentSlope*q.x+r.currentIntercept)}" stroke="#a27d43" stroke-dasharray="4 4"/>`+ball(px(q.x),py(q.y),'');});
  body+=txt(205,90,`残差平方和 ${f(r.sse)}`)+txt(615,90,`当前 y = ${f(r.currentSlope)}x + ${f(r.currentIntercept)}`);
 }
 if(type==='linearProgram'){const px=x=>140+x*120,py=y=>380-y*95;body=wire(140,380,700,380)+wire(140,380,140,55)+`<polygon points="${r.vertices.map(([x,y])=>`${px(x)},${py(y)}`).join(' ')}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="3"/>`;r.vertices.forEach(([x,y],i)=>body+=ball(px(x),py(y),`${x},${y}`));body+=ball(px(r.x),py(r.y),'当前顶点')+txt(620,75,`最大目标 ${f(r.optimum)}`);}
 if(type==='linkedList'){r.values.forEach((v,i)=>{const x=75+i*170;body+=block(x,230,110,75,v);if(i<r.values.length-1)body+=wire(x+110,268,x+170,268);});body+=txt(420,80,['创建待插入节点','先连接后继','准备改写前驱指针','插入完成'][r.phase]);if(r.phase<3){const nx=75+r.index*170;body+=block(nx,110,110,65,r.value);if(r.phase>=1&&r.index<3)body+=wire(nx+55,175,75+r.index*170+55,230);if(r.phase>=2){const px=r.index?75+(r.index-1)*170+110:40;body+=wire(px,268,nx,142);}body+=txt(420,390,r.phase===0?'新节点尚未接入链表':r.phase===1?'new.next 指向原后继':'即将把前驱 next（或 head）指向 new');}}
 if(type==='heap'){const pos=i=>{const l=Math.floor(Math.log2(i+1)),start=2**l-1;return[420+(i-start-(2**l-1)/2)*650/2**l,75+l*100];};r.values.forEach((v,i)=>{const[x,y]=pos(i);if(i){const[a,b]=pos((i-1)>>1);body+=wire(a,b+20,x,y);}body+=`<circle cx="${x}" cy="${y+22}" r="28" fill="url(#${id}-ball)" stroke="#bfcfc4" stroke-width="3" filter="url(#${id}-shadow)"/>`+txt(x,y+28,v);});}
 if(type==='instruction'){body=[0,1,2,3].map(i=>`<circle cx="${320+i*65}" cy="55" r="12" fill="${i===r.step?c:'#d6d8ce'}" stroke="#9b895f" stroke-width="3"/>`).join('')+block(70,170,150,180,'Memory')+block(325,85,190,75,r.phase)+block(330,245,180,100,`ACC ${r.acc}`)+`<path d="M610 200L745 250L610 330L635 265Z" fill="url(#${id}-porcelain)" stroke="#7e969c" stroke-width="3"/>`+txt(680,270,'ALU')+wire(220,250,330,250)+wire(510,295,625,295)+txt(145,140,`PC ${r.pc}`)+txt(680,370,`+ ${r.operand}`)+`<path d="${['M145 170V125H325','M325 125H515','M145 260H330','M510 295H625'][r.step]}" stroke="${c}" stroke-width="8" fill="none"/>`+txt(420,405,['PC定位存储器并取出ADD指令','识别ADD操作码','读取加数，ACC暂不改变','执行加法，写回ACC并推进PC'][r.step]);}
 if(type==='paging'){
  const rowY=77+r.page*20;
  body=block(40,85,210,70,`VA ${r.address}`)+block(40,220,95,65,`页 ${r.page}`)+block(145,220,115,65,`偏移 ${r.offset}`)+wire(145,155,145,205)+txt(430,50,'页号 → 页框');
  r.table.forEach((frame,page)=>{const y=68+page*20,active=page===r.page;body+=`<rect x="345" y="${y}" width="165" height="19" rx="2" fill="${active&&r.step>=1?'#9cb9d2':'#eeeee3'}" stroke="#b2b9b4"/>`+txt(380,y+15,page)+txt(468,y+15,r.step>=1||!active?frame:'?');});
  body+=`<path d="M40 252H20V315H300V${rowY}H345" fill="none" stroke="${r.step>=1?c:'#b9b9a5'}" stroke-width="4"/><path d="M510 ${rowY}H565V237H620" fill="none" stroke="${r.step>=2?c:'#b9b9a5'}" stroke-width="4"/><path d="M202 285V420H560V373H590M708 295V340" fill="none" stroke="${r.step>=3?c:'#b9b9a5'}" stroke-width="4"/>`;
  body+=block(620,180,175,115,r.step>=2?`页框 ${r.frame}`:'查找页表')+block(590,340,215,65,r.step>=3?`PA ${r.physical}`:'等待组合地址')+txt(150,360,'页大小 1024 B');
 }


 return `<svg class="lab-scene tactile-scene" viewBox="0 0 840 500" role="img" aria-label="${definitions[type].label}"><title>${definitions[type].label}</title><defs><linearGradient id="${id}-porcelain" x2=".3" y2="1"><stop stop-color="${surface[0]}"/><stop offset=".48" stop-color="${surface[1]}"/><stop offset="1" stop-color="${surface[2]}"/></linearGradient><radialGradient id="${id}-ball" cx=".3" cy=".25"><stop stop-color="#e9fff8"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="#183f39"/></radialGradient><linearGradient id="${id}-rail" x2="0" y2="1"><stop stop-color="${rail[0]}"/><stop offset=".36" stop-color="${rail[1]}"/><stop offset="1" stop-color="${rail[2]}"/></linearGradient><filter id="${id}-shadow" x="-50%" y="-50%" width="200%" height="220%"><feDropShadow dx="2" dy="5" stdDeviation="3" flood-opacity=".2"/></filter></defs><path d="M40 450L63 438H789L812 450V465H40Z" fill="url(#${id}-rail)" filter="url(#${id}-shadow)"/><path d="M56 451H796" stroke="#fafff6" stroke-width="2" opacity=".8"/><rect x="66" y="60" width="710" height="355" rx="8" fill="#def2e8" fill-opacity=".09" stroke="#b5c8be"/><path d="M70 68H768" stroke="white" stroke-width="3" opacity=".8"/>${body}</svg>`;
}
