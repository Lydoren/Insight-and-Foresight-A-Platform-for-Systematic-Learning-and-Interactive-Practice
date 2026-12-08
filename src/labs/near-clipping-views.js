import { nearClipCoordinates, nearClipFrames, nearClipPresets } from '../tools/near-clipping.js';

const cyan = '#71e0ec';
const gold = '#ffce66';
const orange = '#fa9960';
const ink = '#0b2537';
const width = 420;
const height = 240;
const term = value => Number(value.toFixed(2));
const xy = ([x,y]) => term(x)+','+term(y);

function line(from,to,color,{width=1,dash=''}={}) {
  return '<polyline points="'+xy(from)+' '+xy(to)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"'
    +(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
}

function shape(points,tint,{dashed=false,fill='none'}={}) {
  if (points.length < 2) return '';
  const type = points.length === 2 ? 'polyline' : 'polygon';
  return '<'+type+' points="'+points.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+tint+'" stroke-width="2.3"'
    +(dashed?' stroke-dasharray="5 5"':'')+'/>';
}

function dot([x,y],label,color,{highlight=false}={}) {
  return '<circle cx="'+term(x)+'" cy="'+term(y)+'" r="'+(highlight?5.8:3.7)+'" fill="'+color+'" stroke="'+ink+'"/>'
    +(label?'<text x="'+term(x+7)+'" y="'+term(y-8)+'" fill="'+color+'">'+label+'</text>':'');
}

function svg(inner, label, viewBox) {
  return '<svg viewBox="'+viewBox+'" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid meet">'
    +'<g font-size="17" font-family="NotoSC,sans-serif" font-weight="700" stroke-linecap="round" stroke-linejoin="round">'
    +inner+'</g></svg>';
}

function orient(near, yaw, pitch) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  return ([x,y,z]) => {
    const depth=z-near;
    return [x*cy-depth*sy, -(y*cp-(x*sy+depth*cy)*sp)];
  };
}

export function nearClipSpatial(input, frame, view) {
  const { near, vertices } = input;
  const xLimit = Math.max(5,...vertices.map(([x]) => Math.abs(x)+.8));
  const yLimit = Math.max(4.5,...vertices.map(([,y]) => Math.abs(y)+.8));
  const low = Math.min(0,near-1,...vertices.map(([, ,z]) => z));
  const high = Math.max(near+1,...vertices.map(([, ,z]) => z));
  const raw = orient(near,view.yaw,view.pitch);
  const bounds = [-xLimit,xLimit].flatMap(x => [-yLimit,yLimit].flatMap(y => [low,high].map(z => raw([x,y,z]))));
  const xs=bounds.map(([x]) => x), ys=bounds.map(([,y]) => y);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
  const scale=Math.min((width-42)/(maxX-minX),(height-42)/(maxY-minY));
  const project=point => {
    const [x,y]=raw(point);
    return [width/2+(x-(maxX+minX)/2)*scale,height/2+(y-(maxY+minY)/2)*scale];
  };

  const plane = [[-xLimit,-yLimit,near],[xLimit,-yLimit,near],[xLimit,yLimit,near],[-xLimit,yLimit,near]].map(project);
  const grid = [-.66,-.33,0,.33,.66].flatMap(step => [
    line(project([xLimit*step,-yLimit,near]),project([xLimit*step,yLimit,near]),'#427a8e'),
    line(project([-xLimit,yLimit*step,near]),project([xLimit,yLimit*step,near]),'#427a8e'),
  ]).join('');
  const rail = [-xLimit,0,xLimit].map(x => line(project([x,-yLimit,low]),project([x,-yLimit,high]),'#294450',{dash:'3 4'})).join('');
  const ticks = [[xLimit,0,near],[0,yLimit,near],[0,0,high]].map(project);
  const axis = ticks.map((pos,index) => {
    return line(project([0,0,near]),pos,'#73a6b2',{dash:'2 4'})
      +'<text x="'+term(pos[0]+3)+'" y="'+term(pos[1]-3)+'" fill="#b0d4db">'+['x','y','z'][index]+'</text>';
  }).join('');
  const original = vertices.map(project);
  const kept = frame.points.map(point => project(nearClipCoordinates(point)));
  const active = frame.kind==='edge'
    ? line(project(nearClipCoordinates(frame.start)),project(nearClipCoordinates(frame.end)),'#fff2b1',{width:2,dash:'4 4'})
    : '';
  const marks = original.map((point,index) => dot(point,'ABC'[index],vertices[index][2]>=near?cyan:orange)).join('')
    +frame.points.map((point,index) => point.intersection ? dot(kept[index],point.label,gold,{highlight:true}) : '').join('');
  const plotted = [...plane,...original,...ticks];
  const left=Math.min(...plotted.map(([x]) => x))-15;
  const right=Math.max(...plotted.map(([x]) => x))+35;
  const top=Math.min(...plotted.map(([,y]) => y))-24;
  const bottom=Math.max(...plotted.map(([,y]) => y))+13;
  return svg(rail+shape(plane,cyan,{fill:'#47b9d739'})+grid+axis
    +shape(original,orange,{dashed:true,fill:'#fa996033'})+active+shape(kept,gold,{fill:'#ffce6658'})+marks,
  '三维剖视，青色网格为近面，橙色虚线为原三角形，金色为当前输出',
  [left,top,right-left,bottom-top].map(term).join(' '));
}

function perspective(point) {
  const [x,y,z] = point.numerator;
  return [x/z,y/z];
}

export function nearClipScreen(frame, resultFrame) {
  const active = frame.points.map(perspective);
  const full = resultFrame.points.map(perspective);
  const extent = Math.ceil(Math.max(1,...full.flatMap(([x,y]) => [Math.abs(x),Math.abs(y)])) * 1.15 * 2)/2;
  const x0=width/2, y0=height/2;
  const radius=95;
  const project=([x,y]) => [x0+x*radius/extent,y0-y*radius/extent];
  const values=[-extent,-extent/2,0,extent/2,extent];
  const grid = values.flatMap(value => {
    const vertical=line(project([value,-extent]),project([value,extent]),value===0?cyan:'#355c71');
    const horizontal=line(project([-extent,value]),project([extent,value]),value===0?cyan:'#355c71');
    return [vertical,horizontal];
  }).join('')+'<text x="'+(x0+radius+8)+'" y="'+(y0+5)+'" fill="'+cyan+'">x/z</text>'
    +'<text x="'+(x0+6)+'" y="'+(y0-radius+3)+'" fill="'+cyan+'">y/z</text>'
    +'<text x="'+(x0+radius-9)+'" y="'+(y0+radius+18)+'" fill="#b8d8e4">'+term(extent)+'</text>';
  const points = active.map(project);
  const fan = frame.result?.triangles.length===2 ? line(points[0],points[2],gold,{dash:'4 4',width:1.5}) : '';
  const marks = frame.points.map((point,index) => dot(points[index],point.label,gold)).join('');
  const empty = points.length ? '' : '<text x="'+x0+'" y="'+(y0+29)+'" text-anchor="middle" fill="#d5edf3">当前没有输出顶点</text>';
  return svg(grid+shape(points,gold,{fill:'#ffce6650'})+fan+marks+empty,'裁剪后顶点的屏幕投影','74 12 272 224');
}

export function nearClipLessonPreview() {
  const input = nearClipPresets[0].input;
  const frames = nearClipFrames(input);
  const captions = ['原三角形','新交点 AB、顶点 B','保留顶点 C','新交点 CA'];
  return '<section class="lesson-near-example" aria-labelledby="lesson-near-example-title">'
    + '<h2 id="lesson-near-example-title">先裁剪，再投影</h2>'
    + '<p>先保留 z ≥ 2 的部分。四个顶点就绪后，再分别计算 x/z 和 y/z。</p><ol>'
    + frames.slice(0,4).map((frame,index) => '<li><figure>'
      + nearClipSpatial(input,frame,{yaw:-.73,pitch:.28})+'<figcaption>'+captions[index]+'</figcaption></figure></li>').join('')
    + '</ol></section>';
}
