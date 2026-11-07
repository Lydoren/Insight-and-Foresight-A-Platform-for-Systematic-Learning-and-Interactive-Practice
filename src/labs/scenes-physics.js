// Each scene follows its own physics reference; geometry and readouts come from the model.
// The surrounding page owns controls, playback, metrics and records. No panel backgrounds here.
const INK='#173f38', COPPER='#9a642e', BLUE='#3f77a0', TEAL='#2b8484', GRID='#d9ded7';
let sequence=0;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(value,digits=3)=>value==null?'未定义':Math.abs(value)<1e-10?'0':Number(value.toFixed(digits)).toString();
const text=(x,y,value,{size=18,color=INK,anchor='start',weight=400,mono=false,extra=''}={})=>`<text x="${x}" y="${y}" fill="${color}" font-family="${mono?'JetBrains,NotoSC,monospace':'NotoSC,sans-serif'}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${esc(value)}</text>`;
const line=(x1,y1,x2,y2,color=INK,width=1.5,extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const path=(d,color=COPPER,width=3,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot=(x,y,color=COPPER,r=5,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#f5f3ed" stroke-width="1.7" ${extra}/>`;
function arrow(x1,y1,x2,y2,color=COPPER,width=2.5,extra=''){
 const length=Math.hypot(x2-x1,y2-y1);if(length<.01)return '';
 const ux=(x2-x1)/length,uy=(y2-y1)/length,head=Math.min(11,length*.35),bx=x2-ux*head,by=y2-uy*head;
 return `<g ${extra}>${line(x1,y1,bx,by,color,width)}<path d="M${x2} ${y2}L${bx-uy*head*.42} ${by+ux*head*.42}L${bx+uy*head*.42} ${by-ux*head*.42}Z" fill="${color}"/></g>`;
}
function plot(box,xd,yd,xLabel,yLabel,{nx=4,ny=4,grid=true}={}){
 const [left,top,width,height]=box,X=x=>left+(x-xd[0])/(xd[1]-xd[0])*width,Y=y=>top+height-(y-yd[0])/(yd[1]-yd[0])*height;
 let markup='';
 for(let i=0;i<=nx;i++){const v=xd[0]+(xd[1]-xd[0])*i/nx,x=X(v);if(grid)markup+=line(x,top,x,top+height,GRID,1);markup+=line(x,top+height,x,top+height+6,INK,1)+text(x,top+height+26,n(v,2),{size:14,anchor:'middle',mono:true});}
 for(let i=0;i<=ny;i++){const v=yd[0]+(yd[1]-yd[0])*i/ny,y=Y(v);if(grid)markup+=line(left,y,left+width,y,GRID,1);markup+=line(left-6,y,left,y,INK,1)+text(left-12,y+5,n(v,3),{size:14,anchor:'end',mono:true});}
 markup+=line(left,top,left,top+height)+line(left,top+height,left+width,top+height);
 if(yd[0]<0&&yd[1]>0)markup+=line(left,Y(0),left+width,Y(0),'#90a49c',1);
 markup+=text(left,top-17,yLabel,{size:17})+text(left+width,top+height+53,xLabel,{size:17,anchor:'end'});
 return {X,Y,markup,left,top,width,height};
}
function curve(g,points,key='y',color=COPPER,width=3,extra=''){
 return path(points.map((p,i)=>`${i?'L':'M'}${g.X(p.x)} ${g.Y(p[key])}`).join(' '),color,width,extra);
}
const samples=(a,b,fn,count=160)=>Array.from({length:count+1},(_,i)=>{const x=a+(b-a)*i/count;return{x,y:fn(x)};});
const bound=(values,pad=.08)=>{let lo=Math.min(0,...values),hi=Math.max(0,...values);if(hi-lo<1e-8){lo-=1;hi+=1;}const gap=(hi-lo)*pad;return [lo-gap,hi+gap];};
function selected(g,x,y,color=COPPER){return line(g.X(x),g.top+g.height,g.X(x),g.Y(y),color,1,'stroke-dasharray="5 5"')+dot(g.X(x),g.Y(y),color,6,'data-selected-point="true"');}
function resistor(x,y,width,id,label){return line(x-25,y,x,y,COPPER,3)+line(x+width,y,x+width+25,y,COPPER,3)+`<rect x="${x}" y="${y-16}" width="${width}" height="32" rx="9" fill="url(#${id}-metal)" stroke="#87643c" stroke-width="1.5"/><path d="M${x+8} ${y-10}H${x+width-8}" stroke="#f7e3bd" stroke-width="2"/>`+text(x+width/2,y-35,label,{anchor:'middle',size:20});}
function springWire(x1,x2,y,id){let d=`M${x1} ${y}H${x1+18}`;const start=x1+18,end=x2-18,turns=14,unit=(end-start)/turns;for(let i=0;i<turns;i++)d+=` C${start+unit*i+unit*.2} ${y-25},${start+unit*i+unit*.5} ${y+25},${start+unit*(i+1)} ${y}`;return path(d+`H${x2}`,`url(#${id}-metal)`,6)+path(d+`H${x2}`,'#fff4d1',1.1,'opacity=".6"');}
function wrap(type,title,body,id){return `<svg class="lab-scene physics-scene" data-physics-scene="${type}" viewBox="0 0 900 520" width="900" height="520" style="display:block;width:100%;height:auto;overflow:visible" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title><defs><linearGradient id="${id}-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f0d5a4"/><stop offset=".22" stop-color="#c29a60"/><stop offset=".5" stop-color="#80562d"/><stop offset=".72" stop-color="#c99c62"/><stop offset="1" stop-color="#e9ca97"/></linearGradient><linearGradient id="${id}-turned"><stop stop-color="#795531"/><stop offset=".2" stop-color="#bf9556"/><stop offset=".43" stop-color="#f6dfae"/><stop offset=".62" stop-color="#c59a59"/><stop offset="1" stop-color="#6f492b"/></linearGradient><linearGradient id="${id}-stone" x2="0" y2="1"><stop stop-color="#fff9e7"/><stop offset=".51" stop-color="#e6d5b6"/><stop offset="1" stop-color="#beab8d"/></linearGradient><radialGradient id="${id}-sphere" cx="28%" cy="24%" r="75%"><stop stop-color="#fff8df"/><stop offset=".23" stop-color="#e9c785"/><stop offset=".60" stop-color="#b78039"/><stop offset=".85" stop-color="#75502f"/><stop offset="1" stop-color="#b98c54"/></radialGradient><linearGradient id="${id}-glass" x2="1" y2="1"><stop stop-color="#f8fcfc" stop-opacity=".08"/><stop offset=".5" stop-color="#b1d5da" stop-opacity=".22"/><stop offset="1" stop-color="#7fb5c1" stop-opacity=".35"/></linearGradient></defs>${body}</svg>`;}
function motionScene(p,r,id){
 const pos=t=>(p.initialPosition||0)+p.initialVelocity*t+.5*p.acceleration*t*t,vel=t=>p.initialVelocity+p.acceleration*t;
 const turning=p.acceleration?-p.initialVelocity/p.acceleration:0,range=bound([pos(0),pos(10),...(turning>0&&turning<10?[pos(turning)]:[])]),speedRange=bound([vel(0),vel(10)]),X=x=>55+(x-range[0])/(range[1]-range[0])*790,cx=X(r.position);
 let body=`<ellipse cx="450" cy="158" rx="391" ry="9" fill="#413d30" opacity=".10"/><rect x="55" y="138" width="790" height="13" rx="4" fill="url(#${id}-metal)" stroke="#a39172"/>`+line(60,140,840,140,'#eee6d1',2);
 for(let i=0;i<=5;i++){const val=range[0]+(range[1]-range[0])*i/5;body+=line(X(val),151,X(val),161)+text(X(val),181,n(val,1),{anchor:'middle',size:15,mono:true});}
 body+=`<g data-cart-position="${r.position}" transform="translate(${cx},0)"><ellipse cx="0" cy="148" rx="36" ry="5" fill="#3d382b" opacity=".18"/><rect x="-35" y="97" width="70" height="35" rx="4" fill="url(#${id}-metal)" stroke="#7a5c34"/><path d="M-26 103H26" stroke="#f7dfb6" stroke-width="2"/>${[-23,23].map(x=>`<circle cx="${x}" cy="136" r="10" fill="#3f4c43"/><circle cx="${x}" cy="136" r="4" fill="#c9c9ba"/>`).join('')}</g>`;
 const dir=r.velocity<0?-1:1,av=p.acceleration<0?-1:1;
 body+=arrow(cx,69,cx+dir*Math.min(90,Math.abs(r.velocity)*9),69,BLUE)+text(cx,48,'v = '+n(r.velocity)+' m/s',{anchor:'middle',color:BLUE,size:18});
 if(p.acceleration)body+=arrow(cx,207,cx+av*Math.min(65,Math.abs(p.acceleration)*28),207,COPPER);
 body+=text(845,211,'x = '+n(r.position)+' m',{anchor:'end',size:18});
 const g1=plot([65,280,340,170],[0,10],range,'时间 t / s','位置 x / m'),g2=plot([520,280,325,170],[0,10],speedRange,'时间 t / s','速度 v / (m/s)');
 body+=g1.markup+curve(g1,samples(0,10,pos))+selected(g1,p.time,r.position)+g2.markup+curve(g2,samples(0,10,vel),'y',TEAL)+selected(g2,p.time,r.velocity,TEAL);
 return body;
}
function pendulumScene(p,r,id){
 const period=r.period,angle=r.angleDegrees??p.amplitudeDegrees*Math.cos(2*Math.PI*p.time/period);
 const theta=angle*Math.PI/180,amp=p.amplitudeDegrees*Math.PI/180,L=Math.min(220,190*Math.sqrt(p.length));
 const cx=440,cy=45,x=cx+L*Math.sin(theta),y=cy+L*Math.cos(theta);
 // The translated group changes only the composition, not the pivot, arc or angle.
 const stand=`<g aria-hidden="true">
   <ellipse cx="221" cy="445" rx="180" ry="14" fill="#56452c" opacity=".13"/>
   <rect x="61" y="421" width="318" height="21" rx="10" fill="url(#${id}-stone)" stroke="#b5a17f"/>
   <path d="M74 425H365" stroke="#fff8e4" stroke-width="2"/>
   <ellipse cx="105" cy="416" rx="36" ry="8" fill="url(#${id}-metal)" stroke="#9c753b"/>
   <rect x="94" y="107" width="22" height="308" rx="7" fill="url(#${id}-turned)" stroke="#8e632f"/>
   <rect x="89" y="100" width="32" height="23" rx="5" fill="url(#${id}-metal)" stroke="#835a2e"/>
   <rect x="112" y="111" width="151" height="13" rx="5" fill="url(#${id}-metal)" stroke="#926b37"/>
   <path d="M122 113H258" stroke="#fff2ce" stroke-width="1.5"/>
  </g>`;
 const left=[cx-L*Math.sin(amp),cy+L*Math.cos(amp)],right=[cx+L*Math.sin(amp),cy+L*Math.cos(amp)];
 const dialRadius=95;
 const dialPoint=degrees=>[cx+dialRadius*Math.sin(degrees*Math.PI/180),cy+dialRadius*Math.cos(degrees*Math.PI/180)];
 let dial=path(`M${dialPoint(-30).join(' ')}A${dialRadius} ${dialRadius} 0 0 0 ${dialPoint(30).join(' ')}`,'#997f5c',1.3);
 for(let degrees=-30;degrees<=30;degrees+=10){
  const [outerX,outerY]=dialPoint(degrees),ratio=(dialRadius-7)/dialRadius;
  dial+=line(outerX,outerY,cx+(outerX-cx)*ratio,cy+(outerY-cy)*ratio,'#997f5c',1.2);
 }
 let swing=line(cx,cy,cx,cy+L+25,'#9d9f88',1.1,'stroke-dasharray="5 5"')+dial;
 swing+=path(`M${left[0]} ${left[1]}A${L} ${L} 0 0 0 ${right[0]} ${right[1]}`,'#ad9a7e',1.4,'stroke-dasharray="4 5"');
 swing+=line(cx,cy,x,y,'#54462e',2.2)
   +`<circle cx="${cx}" cy="${cy}" r="12" fill="url(#${id}-sphere)" stroke="#79532c"/><circle cx="${cx}" cy="${cy}" r="4" fill="#69502e"/>`
   +`<circle data-angle-degrees="${angle}" cx="${x}" cy="${y}" r="15" fill="url(#${id}-sphere)" stroke="#785128"/>`;
 const ar=60,ax=cx+ar*Math.sin(theta),ay=cy+ar*Math.cos(theta);
 if(Math.abs(angle)>.01)swing+=path(`M${cx} ${cy+ar}A${ar} ${ar} 0 0 ${angle>0?0:1} ${ax} ${ay}`,TEAL,1.5);
 const max=Math.max(p.amplitudeDegrees,1)*1.1;
 const g=plot([481,179,354,229],[0,10],[-max,max],'时间 t / s','摆角 θ / °',{nx:5,ny:2});
 const graph=g.markup+curve(g,samples(0,10,t=>p.amplitudeDegrees*Math.cos(2*Math.PI*t/period),300),'y',TEAL)+selected(g,p.time,angle,TEAL);
 return stand+`<g transform="translate(-210 72)">${swing}</g>`
   +text(160,76,'L = '+n(p.length)+' m',{color:COPPER})
   +text(160,376,'θ = '+n(angle)+'°',{color:TEAL})
   +text(225,478,'T ≈ '+n(period)+' s',{anchor:'middle'})
   +graph;
}
function circuitScene(p,r,id){
 const parallel=r.connection==='parallel',bodyY=parallel?400:365;
 let body='';
 if(!parallel){body+=path('M95 365V160H245M405 160H525M685 160H805V365H95',COPPER,4)+resistor(245,160,160,id,'R₁ = '+n(p.resistance1)+' Ω')+resistor(525,160,160,id,'R₂ = '+n(p.resistance2)+' Ω');body+=text(325,223,'U₁ = '+n(r.voltageDrops[0])+' V',{anchor:'middle'})+text(605,223,'U₂ = '+n(r.voltageDrops[1])+' V',{anchor:'middle'})+arrow(430,260,510,260,TEAL)+text(470,292,'I = '+n(r.totalCurrent)+' A',{anchor:'middle',color:TEAL});}
 else{body+=path('M95 400V250H180V130H340M520 130H710V250H805V400H95 M180 250V310H340M520 310H710V250',COPPER,4)+resistor(340,130,180,id,'R₁ = '+n(p.resistance1)+' Ω')+resistor(340,310,180,id,'R₂ = '+n(p.resistance2)+' Ω')+arrow(220,130,285,130,TEAL)+arrow(220,310,285,310,TEAL)+text(575,174,'I₁ = '+n(r.branchCurrents[0])+' A',{color:TEAL})+text(575,354,'I₂ = '+n(r.branchCurrents[1])+' A',{color:TEAL})+dot(180,250,COPPER,4)+dot(710,250,COPPER,4);}
 body+=`<rect x="390" y="${bodyY-24}" width="115" height="48" rx="5" fill="#445049" stroke="#263d33"/><rect x="394" y="${bodyY-21}" width="24" height="42" rx="3" fill="url(#${id}-metal)"/>`+text(426,bodyY+8,'+',{size:25,color:'#fbf3e5'})+text(482,bodyY+8,'−',{size:25,color:'#fbf3e5'})+text(447,bodyY+62,'U = '+n(p.voltage)+' V',{anchor:'middle',size:22});
 return body;
}
function rcScene(p,r,id){
 let body=path('M65 235V155H145M245 155H325V235M325 270V350H65V251',COPPER,3.4);
 body+=resistor(145,155,100,id,'R = '+n(p.resistance)+' kΩ');
 body+=line(43,235,87,235,COPPER,5)+line(52,251,78,251,COPPER,5)+text(33,224,'+',{size:22})+text(27,288,n(p.voltage)+' V',{size:20});
 body+=line(302,235,348,235,COPPER,7)+line(302,270,348,270,COPPER,7)+path('M325 205H405V305H325',COPPER,1.8)+`<circle cx="405" cy="255" r="25" fill="#f5f3ed" stroke="#917047" stroke-width="2"/>`+text(405,263,'V',{size:24,anchor:'middle'})+text(290,389,'C = '+n(p.capacitance)+' μF',{anchor:'middle',size:19})+arrow(267,135,312,135,TEAL);
 const duration=5*r.tau,g=plot([510,75,335,330],[0,duration],[0,p.voltage*1.1],'时间 t / s','电容电压 U꜀ / V',{nx:5,ny:3});
 body+=g.markup+curve(g,r.points,'y',TEAL)+selected(g,r.time,r.value,TEAL);
 const maxCurrent=p.voltage/(p.resistance*1000)*1000,iy=current=>g.top+g.height-current/(maxCurrent*1.1)*g.height;
 const currentPoints=samples(0,duration,t=>maxCurrent*Math.exp(-t/r.tau));
 body+=path(currentPoints.map((a,i)=>`${i?'L':'M'}${g.X(a.x)} ${iy(a.y)}`).join(' '),COPPER,2.7)+dot(g.X(r.time),iy(r.current),COPPER,5);
 for(let i=0;i<=3;i++){const v=maxCurrent*i/3;body+=text(862,iy(v)+5,n(v,2),{size:13,color:COPPER});}
 body+=text(845,32,'电流 I / mA',{anchor:'end',color:COPPER,size:16})+text(845,485,'τ = RC = '+n(r.tau)+' s',{anchor:'end',size:19});
 return body;
}
function resonanceScene(p,r,id){
 const cx=160,top=185;
 let body=line(65,405,265,405,'#8e968b',7)+`<rect x="110" y="${top}" width="100" height="70" rx="4" fill="url(#${id}-metal)" stroke="#906838"/>`+text(cx,229,'m',{anchor:'middle',size:25});
 // Spring and damper are drawn as the system definition; the sweep is not physical time.
 body+=`<g transform="translate(125 255) rotate(90)">${springWire(0,150,0,id)}</g>`+line(215,255,215,295,COPPER,3)+`<path d="M199 295V347H231V295" fill="none" stroke="#687a72" stroke-width="3"/>`+line(215,317,215,400,'#687a72',3)+line(202,317,228,317,'#687a72',3);
 body+=arrow(cx,165,cx,93,BLUE)+text(cx,66,'F₀ cos(2πft)',{anchor:'middle',size:20,color:BLUE})+text(87,343,'k',{size:21})+text(246,343,'c',{size:21});
 const ymax=Math.max(...r.points.map(a=>a.y))*1.12,g=plot([350,65,490,340],[0,3],[0,ymax],'频率比 r = f / fₙ','位移幅值 A / mm',{nx:6,ny:4});
 body+=g.markup+curve(g,r.points)+selected(g,r.ratio,r.amplitude);
 const peak=r.peakRatio,amp=p.force/Math.sqrt((1-peak*peak)**2+(2*p.damping*peak)**2);
 body+=dot(g.X(peak),g.Y(amp),TEAL,4)+text(840,490,'当前频率 '+n(r.frequency)+' Hz · 频率扫描',{anchor:'end',size:18})+text(65,464,'稳态响应',{size:18,color:COPPER});
 return body;
}
function wavesScene(p,r){
 const g=plot([65,80,780,340],[0,8],[-2.2,2.2],'位置 x / m','位移 y / m',{nx:8,ny:4,grid:false});
 let body=g.markup+curve(g,r.points,'a',TEAL,2.2,'stroke-dasharray="7 6"')+curve(g,r.points,'b',BLUE,2.2,'stroke-dasharray="5 5"')+curve(g,r.points,'y',COPPER,3.3);
 const at=r.points[Math.floor(r.points.length*.55)];
 body+=line(g.X(at.x),g.Y(0),g.X(at.x),g.Y(at.a),TEAL,2.8)+line(g.X(at.x),g.Y(at.a),g.X(at.x),g.Y(at.y),BLUE,2.8)+dot(g.X(at.x),g.Y(at.y),COPPER,5);
 body+=line(420,24,450,24,COPPER,3)+text(459,30,'合波',{size:16})+line(545,24,575,24,TEAL,2,'stroke-dasharray="5 4"')+text(585,30,'波 A',{size:16})+line(685,24,715,24,BLUE,2,'stroke-dasharray="5 4"')+text(725,30,'波 B',{size:16});
 body+=text(65,495,'y = yA + yB',{size:19,color:COPPER})+text(845,495,'相位差 '+n(p.phase)+'° · t = '+n(r.time)+' s',{anchor:'end',size:18});
 return body;
}
function springScene(p,r,id){
 const scale=1250,cx=540+r.position*scale;
 let body=line(55,185,845,185,'#8b9186',8)+line(55,178,845,178,'#d4d1bf',2)+`<rect x="65" y="76" width="20" height="105" fill="#8d968e" stroke="#65736a"/>`;
 body+=springWire(85,cx-38,130,id)+`<rect data-displacement="${r.position}" x="${cx-38}" y="91" width="76" height="82" rx="4" fill="url(#${id}-metal)" stroke="#805a32"/>`+text(cx,141,'m',{anchor:'middle',size:25});
 for(let i=-2;i<=2;i++){const val=i*.1,x=540+val*scale;body+=line(x,188,x,199)+text(x,223,n(val,2),{size:15,anchor:'middle',mono:true});}
 body+=text(845,248,'x / m',{anchor:'end',size:17});
 if(Math.abs(r.velocity)>1e-8)body+=arrow(cx,60,cx+Math.sign(r.velocity)*Math.min(90,Math.abs(r.velocity)*65),60,BLUE);
 body+=text(cx,37,'v = '+n(r.velocity)+' m/s',{anchor:'middle',color:BLUE,size:18});
 const duration=3*r.period,omega=2*Math.PI/r.period,g=plot([65,292,780,155],[0,duration],[0,r.energy*1.12],'时间 t / s','能量 / J',{nx:6,ny:2});
 const kinetic=t=>r.energy*Math.sin(omega*t)**2,potential=t=>r.energy*Math.cos(omega*t)**2;
 body+=g.markup+curve(g,samples(0,duration,kinetic,240),'y',BLUE,2.3)+curve(g,samples(0,duration,potential,240),'y',COPPER,2.3)+line(g.X(0),g.Y(r.energy),g.X(duration),g.Y(r.energy),TEAL,1.5,'stroke-dasharray="6 5"')+selected(g,r.time,r.kinetic,BLUE)+dot(g.X(r.time),g.Y(r.potential),COPPER,5);
 body+=text(430,266,'动能 K',{size:15,color:BLUE})+text(565,266,'势能 U',{size:15,color:COPPER})+text(705,266,'总能量 E',{size:15,color:TEAL});
 return body;
}
function buoyancyScene(p,r,id){
 const water=235,blockH=160,blockW=160,top=water-blockH*(1-r.fraction),center=top+blockH/2;
 let body=path('M180 70V435H720V70','#86a7ad',3)+line(180,70,235,42,'#a8bdba',1.3)+line(720,70,665,42,'#a8bdba',1.3)+line(235,42,665,42,'#b5c3bb',1.3);
 body+=`<path d="M183 ${water}H717V431H183Z" fill="url(#${id}-glass)"/>`+line(183,water,717,water,'#80aeb9',2);
 body+=`<rect data-immersed-fraction="${r.fraction}" x="360" y="${top}" width="${blockW}" height="${blockH}" rx="3" fill="url(#${id}-metal)" stroke="#a78a5e" stroke-width="1.5"/>`;
 if(r.fraction>0)body+=`<rect x="360" y="${water}" width="${blockW}" height="${blockH*r.fraction}" fill="#8cb5c3" opacity=".35"/>`;
 const forceScale=115/Math.max(r.force,r.weight,1),fy=115*r.force/Math.max(r.force,r.weight,1),gy=r.weight*forceScale;
 body+=arrow(440,center,440,center-fy,BLUE,3.3,'data-force="buoyancy"')+arrow(440,center,440,center+gy,COPPER,3.3,'data-force="weight"');
 body+=text(545,145,'F浮 = '+n(r.force)+' N',{color:BLUE,size:20})+text(545,390,'G = '+n(r.weight)+' N',{color:COPPER,size:20});
 body+=line(545,water,545,top+blockH,TEAL,1.3)+line(537,water,553,water,TEAL)+line(537,top+blockH,553,top+blockH,TEAL)+text(566,(water+top+blockH)/2+6,n(r.fraction*100)+'%',{color:TEAL,size:20});
 body+=text(165,water+6,'液面',{anchor:'end',size:17})+text(450,480,'浸入体积 '+n(p.volume*r.fraction,4)+' m³',{anchor:'middle',size:20});
 return body;
}
function inductionScene(p,r,id){
 const a=r.angle,tilt=Math.sin(a),span=85*tilt,cx=210,cy=235;
 let body='';for(let y=105;y<=365;y+=52)body+=arrow(50,y,380,y,'#7ca6b3',1.6);
 body+=text(58,65,'磁场 B →',{color:BLUE,size:19})+line(cx,60,cx,405,'#9ea79b',1.2,'stroke-dasharray="5 5"');
 // Front projection of a coil rotating about a vertical axis. Depth offsets are schematic.
 // Object-bounding-box gradients cannot paint the zero-width edge-on projection.
 const coilStroke=Math.abs(span)<1e-8?'#9d6234':`url(#${id}-metal)`;
 for(let i=0;i<4;i++){
  const d=i*4,turn=`M${cx-span+d} ${cy-115-d}L${cx+span+d} ${cy-90-d}V${cy+115-d}L${cx-span+d} ${cy+90-d}Z`;
  body+=path(turn,coilStroke,4)+path(turn,'#e8c48d',1,'opacity=".7"');
 }
 const nx=Math.cos(a),ny=-Math.sin(a);body+=arrow(cx,cy,cx+125*nx,cy+75*ny,TEAL,2.4)+text(cx+130*nx,cy+75*ny-10,'n',{color:TEAL,size:20});
 const px=180,py=452,ra=49;
 body+=arrow(px,py,px+ra+17,py,BLUE,1.7)+arrow(px,py,px+ra*Math.cos(a),py-ra*Math.sin(a),TEAL,1.8)+text(55,493,'俯视夹角 θ = '+n((a*180/Math.PI)%360)+'°',{size:17});
 const duration=2/p.frequency,fluxMax=p.field*(p.area??.04),g1=plot([505,65,330,145],[0,duration],[-fluxMax*1.08,fluxMax*1.08],'时间 t / s','每匝磁通量 Φ / Wb',{nx:4,ny:2});
 const g2=plot([505,323,330,140],[0,duration],[-r.peak*1.08,r.peak*1.08],'时间 t / s','电动势 ε / V',{nx:4,ny:2});
 body+=g1.markup+curve(g1,samples(0,duration,t=>fluxMax*Math.cos(2*Math.PI*p.frequency*t)),'y',TEAL,2.5)+selected(g1,r.time,r.flux,TEAL)+g2.markup+curve(g2,samples(0,duration,t=>r.peak*Math.sin(2*Math.PI*p.frequency*t)),'y',COPPER,2.5)+selected(g2,r.time,r.emf);
 return body;
}
function projectileScene(p,r,id){
 const usableW=750,usableH=355,scale=Math.min(usableW/(r.range*1.12),usableH/(r.height*1.2)),xMax=usableW/scale,yMax=usableH/scale;
 const g=plot([70,70,usableW,usableH],[0,xMax],[0,yMax],'水平距离 x / m','高度 y / m',{nx:5,ny:4,grid:false});
 let body=g.markup+curve(g,r.points,'y',COPPER,2.6,'stroke-dasharray="7 6"');
 body+=r.points.filter((_,i)=>i%10===0).map(a=>dot(g.X(a.x),g.Y(a.y),COPPER,3.5)).join('')+selected(g,r.position.x,r.position.y,TEAL);
 const angle=p.angle*Math.PI/180,vx=p.speed*Math.cos(angle),vy=p.speed*Math.sin(angle)-p.gravity*r.duration*p.fraction;
 body+=arrow(g.X(0),g.Y(0),g.X(0)+90*Math.cos(angle),g.Y(0)-90*Math.sin(angle),COPPER,3)+text(g.X(0)+105,g.Y(0)-55,'θ = '+n(p.angle)+'°',{color:COPPER,size:18});
 body+=arrow(g.X(r.position.x),g.Y(r.position.y),g.X(r.position.x)+Math.min(90,vx*3),g.Y(r.position.y),BLUE,2.2);
 if(Math.abs(vy)>1e-8)body+=arrow(g.X(r.position.x),g.Y(r.position.y),g.X(r.position.x),g.Y(r.position.y)-Math.max(-70,Math.min(70,vy*3)),TEAL,2.2);
 body+=text(845,22,'('+n(r.position.x)+', '+n(r.position.y)+') m',{anchor:'end',size:18})+arrow(825,105,825,174,INK,2)+text(810,96,'g = '+n(p.gravity),{anchor:'end',size:16});
 body+=text(70,505,'vₓ = '+n(vx)+' m/s',{color:BLUE,size:17})+text(845,505,'vᵧ = '+n(vy)+' m/s',{anchor:'end',color:TEAL,size:17});
 return body;
}
function lensScene(p,r,id){
 const v=r.imageDistance,cap=250,extent=Math.max(p.distance,p.focal*2,Math.min(Math.abs(v??0),cap))*1.15,s=370/extent,X=x=>450+x*s,axis=260;
 const imageHeight=v===null?null:-v/p.distance*5,heightExtent=Math.max(10,Math.min(Math.abs(imageHeight??5),40)),sy=150/heightExtent,Y=y=>axis-y*sy;
 const left=-extent,right=extent,object=-p.distance,clip=id+'-optical';
 let body=`<defs><clipPath id="${clip}"><rect x="65" y="65" width="770" height="390"/></clipPath></defs>`;
 body+=line(55,axis,845,axis,INK,1.3)+text(847,axis-13,'光轴',{anchor:'end',size:17});
 for(const mult of [-2,-1,1,2]){const x=X(mult*p.focal);body+=line(x,axis-6,x,axis+6)+text(x+16,axis+29,`${mult<0?'−':''}${Math.abs(mult)===2?'2':''}F`,{anchor:'start',size:16});}
 body+=`<path d="M450 80Q483 260 450 440Q417 260 450 80Z" fill="url(#${id}-glass)" stroke="#477b89" stroke-width="2"/>`+line(450,65,450,455,'#9aafa9',1,'stroke-dasharray="5 5"')+text(450,33,'凸透镜  f = '+n(p.focal)+' cm',{anchor:'middle',size:19});
 const ray=(a,b,color,dashed=false)=>line(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),color,2,dashed?'stroke-dasharray="5 5"':'');
 // First ray parallel to axis, second through the optical centre. Both obey the thin-lens equation.
 const rayParallel=x=>5-5*x/p.focal,rayCentre=x=>-5*x/p.distance;
 body+=`<g clip-path="url(#${clip})">`+ray([object,5],[0,5],COPPER)+ray([0,5],[right,rayParallel(right)],COPPER)+ray([object,5],[right,rayCentre(right)],BLUE);
 // A third incoming ray is chosen through (0,-3); its refracted slope follows the image point.
 const yh=-3,thirdSlope=v===null?-5/p.focal:(imageHeight-yh)/v;
 body+=ray([object,5],[0,yh],TEAL)+ray([0,yh],[right,yh+thirdSlope*right],TEAL);
 if(v!==null&&v<0)body+=ray([0,5],[Math.max(v,left),rayParallel(Math.max(v,left))],COPPER,true)+ray([0,0],[Math.max(v,left),rayCentre(Math.max(v,left))],BLUE,true)+ray([0,yh],[Math.max(v,left),yh+thirdSlope*Math.max(v,left)],TEAL,true);
 body+=arrow(X(object),Y(0),X(object),Y(5),COPPER,5,'data-optical-object="true"');
 if(v!==null&&Math.abs(v)<=extent&&Math.abs(imageHeight)<=heightExtent)body+=arrow(X(v),Y(0),X(v),Y(imageHeight),TEAL,5,'data-optical-image="true"');
 body+='</g>';
 body+=text(X(object),Y(5)-18,'物体 5 cm',{anchor:'middle',size:17,color:COPPER})+text(X(object),420,'u = '+n(p.distance)+' cm',{anchor:'middle',size:17});
 if(v===null)body+=text(790,455,'出射光平行，无有限像距',{anchor:'end',size:19,color:TEAL});
 else if(Math.abs(v)>extent||Math.abs(imageHeight)>heightExtent)body+=text(790,472,'像超出视野：v = '+n(v)+' cm',{anchor:'end',size:18,color:TEAL});
 else body+=r.real?text(X(v),Y(imageHeight)+29,'倒立实像',{anchor:'middle',size:17,color:TEAL}):text(845,70,'正立虚像 v = '+n(v)+' cm',{anchor:'end',size:17,color:TEAL});
 body+=text(450,502,'焦点位置 ±'+n(p.focal)+' cm · 二倍焦距 ±'+n(2*p.focal)+' cm',{anchor:'middle',size:17});
 return body;
}
function coolingScene(p,r,id){
 let body=`<path d="M80 200V415Q80 437 145 437Q210 437 210 415V200" fill="url(#${id}-glass)" stroke="#849b96" stroke-width="2"/><ellipse cx="145" cy="200" rx="65" ry="9" fill="none" stroke="#9dac9f"/><path d="M83 318H207V415Q145 446 83 415Z" fill="#bd8d54" opacity=".35"/><ellipse cx="145" cy="318" rx="62" ry="8" fill="#d5b17d" opacity=".55"/>`;
 body+=line(145,118,145,390,'#82978f',6)+`<rect x="92" y="86" width="106" height="53" rx="5" fill="url(#${id}-metal)" stroke="#7c6245"/><rect x="101" y="95" width="88" height="34" rx="2" fill="#d6e4de"/>`+text(145,119,n(r.temperature,2)+'°C',{anchor:'middle',mono:true,size:19})+text(145,480,'均匀温度模型',{anchor:'middle',size:17});
 const g=plot([320,65,525,350],[0,60],[0,Math.max(p.initial,p.ambient)+10],'时间 / min','温度 T / °C',{nx:6,ny:5});
 body+=g.markup+curve(g,r.points)+line(g.X(0),g.Y(p.ambient),g.X(60),g.Y(p.ambient),BLUE,1.6,'stroke-dasharray="6 5"')+selected(g,p.time,r.temperature);
 body+=text(g.X(Math.min(p.time+2,40)),g.Y(r.temperature)-17,'T = '+n(r.temperature)+'°C',{color:COPPER,size:18})+text(g.X(2),g.Y(p.ambient)+26,'环境 '+n(p.ambient)+'°C',{color:BLUE,size:16});
 return body;
}
const renderers={motion:motionScene,pendulum:pendulumScene,circuit:circuitScene,rc:rcScene,resonance:resonanceScene,waves:wavesScene,spring:springScene,buoyancy:buoyancyScene,induction:inductionScene,projectile:projectileScene,lens:lensScene,cooling:coolingScene};
const titles={motion:'运动小车与位置、速度曲线',pendulum:'单摆与近似摆角曲线',circuit:'理想串并联电阻电路',rc:'电容充电、电压与电流',resonance:'受迫振子的稳态频率响应',waves:'两列波及其逐点叠加',spring:'弹簧振动与能量守恒',buoyancy:'受控浸入体积与浮力',induction:'旋转线圈、磁通量与感应电动势',projectile:'等比例坐标中的抛体轨迹',lens:'薄凸透镜的近轴光线',cooling:'温度随时间指数衰减'};
export function physicsScene(type,p,r){
 if(!Object.hasOwn(renderers,type))return null;
 const id='physics-'+type+'-'+(++sequence);
  let body=renderers[type](p,r,id);
 // Apparatus-specific physical supports leave model curves and coordinates intact.
 const wood=(x,y,w)=>`<ellipse cx="${x+w/2}" cy="${y+18}" rx="${w*.47}" ry="11" fill="#58412e" opacity=".12"/><path d="M${x} ${y}h${w}l12 10H${x+12}Z" fill="#cca579"/><path d="M${x+12} ${y+10}h${w}v12H${x+12}Z" fill="#8e603c"/><path d="M${x+25} ${y+16}h${w-32}" stroke="#d4ad80" opacity=".6"/>`;
 const support={motion:()=>wood(45,147,800),spring:()=>wood(45,187,800),pendulum:()=>wood(55,444,320),circuit:()=>wood(70,430,750),rc:()=>wood(42,440,340),resonance:()=>wood(65,440,260),induction:()=>wood(55,402,320),lens:()=>wood(70,434,760),projectile:()=>wood(55,453,780),cooling:()=>wood(50,430,310),buoyancy:()=>`<ellipse cx="450" cy="438" rx="275" ry="14" fill="#576f69" opacity=".13"/><ellipse cx="450" cy="235" rx="267" ry="13" fill="#bbdbe0" opacity=".2"/><path d="M191 83V420" stroke="#fff" stroke-width="5" opacity=".75"/><path d="M708 85V420" stroke="#7e9e9c" stroke-width="5" opacity=".4"/>`,waves:()=>`<path d="M70 450H835L850 463H85Z" fill="#cbdde1" opacity=".5"/><path d="M85 463H850V472H85Z" fill="#839e9f" opacity=".35"/>`};
 body=(support[type]?.()??'')+body;
 return wrap(type,titles[type],body,id);
}
