import { gradientLoss } from './gradient-backtrack.js';

export const gradientChartWidth=540;
export const gradientChartHeight=316;
export const initialTerrainView=Object.freeze({yaw:-.72,pitch:.55});
const contour={middleX:270,middleY:152,scale:62,minX:43,maxX:497,minY:18,maxY:285};
const colors={fixed:'#ffce6c',adaptive:'#63eefa',trial:'#f2b3ff',axis:'#c3dde9',grid:'#18495f'};
const stationary=[0,0];
const terrainBound=2.1;

function contourPosition([x,y]) {
  return [contour.middleX+x*contour.scale,contour.middleY-y*contour.scale];
}

export function gradientPointAt([x,y]) {
  const world=[(x-contour.middleX)/contour.scale,(contour.middleY-y)/contour.scale];
  if (world.some(value=>Math.abs(value)>2.125)) return null;
  return world.map(value=>Math.max(-2,Math.min(2,Math.round(value*4)/4))||0);
}

function line(context,points,color,width=1,dash=[]) {
  if (points.length<2) return;
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.strokeStyle=color;
  context.lineWidth=width;
  context.setLineDash(dash);
  context.stroke();
  context.setLineDash([]);
}

function marker(context,[x,y],color,size=4,fill=true) {
  context.beginPath();
  context.arc(x,y,size,0,Math.PI*2);
  context.fillStyle=fill?color:'#09283a';
  context.fill();
  context.strokeStyle=color;
  context.lineWidth=1.7;
  context.stroke();
}

function text(context,value,x,y,color=colors.axis) {
  context.fillStyle=color;
  context.font='15px NotoSC, sans-serif';
  context.fillText(value,x,y);
}

function clipFrom(a,b,minX,maxX,minY,maxY) {
  const [dx,dy]=b.map((value,index)=>value-a[index]);
  const xFactor=dx>0?(maxX-a[0])/dx:dx<0?(minX-a[0])/dx:1;
  const yFactor=dy>0?(maxY-a[1])/dy:dy<0?(minY-a[1])/dy:1;
  const ratio=Math.min(1,xFactor,yFactor);
  return a.map((value,index)=>value+ratio*(b[index]-value));
}

function outsideContour([x,y]) {
  return x<contour.minX||x>contour.maxX||y<contour.minY||y>contour.maxY;
}

function contourCandidate(a,b) {
  return clipFrom(a,b,contour.minX+5,contour.maxX-5,contour.minY+5,contour.maxY-5);
}

function cross(context,[x,y],color) {
  line(context,[[x-4,y-4],[x+4,y+4]],color,2.2);
  line(context,[[x-4,y+4],[x+4,y-4]],color,2.2);
}

export function drawGradientContours(canvas,kappa,frame) {
  const context=canvas.getContext('2d');
  if(!context) return;
  const {minX,maxX,minY,maxY,middleX,middleY}=contour;
  context.clearRect(0,0,canvas.width,canvas.height);
  context.save();
  context.beginPath();
  context.rect(minX,minY,maxX-minX,maxY-minY);
  context.clip();
  for(let x=-4;x<=4;x+=1) {
    const [u]=contourPosition([x,0]);
    line(context,[[u,minY],[u,maxY]],colors.grid);
  }
  for(let y=-3;y<=3;y+=1) {
    const [,v]=contourPosition([0,y]);
    line(context,[[minX,v],[maxX,v]],colors.grid);
  }
  const levels=[12,8,5,3,2,1,.5,.25,.125];
  for (const [index,loss] of levels.entries()) {
    const points=Array.from({length:81},(_,i)=>{
      const angle=2*Math.PI*i/80;
      return contourPosition([Math.sqrt(2*loss)*Math.cos(angle),Math.sqrt(2*loss/kappa)*Math.sin(angle)]);
    });
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.fillStyle=index%2===0?'#5330a033':'#773bd62e';
    context.fill();
    line(context,points,index===levels.length-1?'#d591ff':'#9769eb',1.28);
  }
  line(context,[[minX,middleY],[maxX,middleY]],colors.axis,1,[5,5]);
  line(context,[[middleX,minY],[middleX,maxY]],colors.axis,1,[5,5]);
  const fixed=frame.fixedPath.map(contourPosition);
  const adaptive=frame.adaptivePath.map(contourPosition);
  line(context,fixed,colors.fixed,2.5);
  line(context,adaptive,colors.adaptive,2.9);
  for(const point of fixed) if(!outsideContour(point)) marker(context,point,colors.fixed,3.2);
  for(const point of adaptive) if(!outsideContour(point)) marker(context,point,colors.adaptive,3.8);
  const fixedPoint=fixed.at(-1);
  if(outsideContour(fixedPoint)) {
    const anchor=outsideContour(fixed.at(-2)??fixedPoint)?contourPosition(stationary):fixed.at(-2);
    marker(context,contourCandidate(anchor,fixedPoint),colors.fixed,5.1,false);
  }
  if (frame.trial && !frame.trial.accepted) {
    const start=contourPosition(frame.input.point);
    const probe=contourCandidate(start,contourPosition(frame.trial.next));
    line(context,[start,probe],colors.trial,2,[5,4]);
    cross(context,probe,colors.trial);
  }
  marker(context,adaptive.at(-1),colors.adaptive,7,false);
  context.restore();
  for (const tick of [-3,-2,-1,0,1,2,3]) {
    const [x]=contourPosition([tick,0]);
    text(context,String(tick),x-5,306);
  }
  for (const tick of [-2,-1,1,2]) {
    const [,y]=contourPosition([0,tick]);
    text(context,String(tick),minX-27,y+4);
  }
  text(context,'x',maxX+13,middleY+4);
  text(context,'y',middleX+8,minY+9);
}

function terrainProjection(kappa,{yaw,pitch}) {
  const cosYaw=Math.cos(yaw),sinYaw=Math.sin(yaw),cosPitch=Math.cos(pitch),sinPitch=Math.sin(pitch);
  function project([x,y,z=gradientLoss([x,y],kappa)*.97/(1+kappa)]) {
    const horizontal=x*cosYaw-y*sinYaw;
    const depth=x*sinYaw+y*cosYaw;
    const scale=1/(1+(depth*cosPitch+z*sinPitch)*.072);
    return [horizontal*scale,(depth*sinPitch-z*cosPitch)*scale];
  }
  const views=[];
  for(let j=-6;j<=6;j++) for(let i=-6;i<=6;i++) views.push(project([i*.35,j*.35]));
  for (const x of [-terrainBound,terrainBound]) for (const y of [-terrainBound,terrainBound]) views.push(project([x,y,0]));
  views.push(project([-terrainBound,-terrainBound,2.2]));
  const xs=views.map(([x])=>x),ys=views.map(([,y])=>y);
  const [minX,maxX,minY,maxY]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
  const scale=Math.min((gradientChartWidth-32)/(maxX-minX),(gradientChartHeight-29)/(maxY-minY));
  return point=>{
    const [x,y]=project(point);
    return [gradientChartWidth/2+(x-(minX+maxX)/2)*scale,gradientChartHeight/2+(y-(minY+maxY)/2)*scale];
  };
}

function sampledLine(a,b,project) {
  return Array.from({length:22},(_,index)=>{
    const t=index/21;
    return project(a.map((value,axis)=>value+(b[axis]-value)*t));
  });
}

function insideTerrain([x,y]) {
  return Math.max(Math.abs(x),Math.abs(y))<=terrainBound;
}

export function drawGradientTerrain(canvas,kappa,frame,view) {
  const context=canvas.getContext('2d');
  if(!context) return;
  context.clearRect(0,0,canvas.width,canvas.height);
  const project=terrainProjection(kappa,view);
  const bound=terrainBound;
  const ground=[[-bound,-bound,0],[bound,-bound,0],[bound,bound,0],[-bound,bound,0],[-bound,-bound,0]];
  line(context,ground.map(project),'#3a7f9a',1.1);
  for (let i=-6;i<=6;i++) {
    const angle=i*.35;
    line(context,[[angle,-bound,0],[angle,bound,0]].map(project),colors.grid);
    line(context,[[-bound,angle,0],[bound,angle,0]].map(project),colors.grid);
  }
  const mesh=[['#68d2ee',0],['#a08dfb',1]];
  for (const [color,axis] of mesh) {
    for(let axisIndex=-6;axisIndex<=6;axisIndex++) {
      const position=axisIndex*.35;
      const ends=axis===0?[[position,-bound],[position,bound]]:[[-bound,position],[bound,position]];
      line(context,sampledLine(...ends,project),color,axisIndex===0?1.75:.95);
    }
  }
  for (const [path,color] of [[frame.fixedPath,colors.fixed],[frame.adaptivePath,colors.adaptive]]) {
    for (const [i,point] of path.entries()) {
      if(!insideTerrain(point)) continue;
      marker(context,project(point),color,3.8);
      if(i && insideTerrain(path[i-1])) line(context,sampledLine(path[i-1],point,project),color,2.7);
    }
  }
  if(!insideTerrain(frame.fixed.next)) {
    const start=insideTerrain(frame.fixed.point)?frame.fixed.point:stationary;
    const target=clipFrom(start,frame.fixed.next,-bound,bound,-bound,bound);
    if (start===frame.fixed.point) line(context,sampledLine(start,target,project),colors.fixed,2.6);
    marker(context,project(target),colors.fixed,5.5,false);
  }
  if(frame.trial&&!frame.trial.accepted) {
    const from=frame.input.point;
    const target=clipFrom(from,frame.trial.next,-bound,bound,-bound,bound);
    line(context,sampledLine(from,target,project),colors.trial,2,[5,4]);
    cross(context,project(target),colors.trial);
  }
  marker(context,project(frame.adaptivePath.at(-1)),colors.adaptive,7,false);
  const base=project([-bound,-bound,0]);
  const f=project([-bound,-bound,2.2]);
  line(context,[base,f],colors.axis,1.2,[4,4]);
  text(context,'f',f[0]+7,f[1]+9);
}
