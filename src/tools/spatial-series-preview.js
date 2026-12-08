import { nearClipCoordinates, nearClipFrames } from './near-clipping.js';

export const spatialPreviewGrid = { columns: 18, rows: 12 };
export const spatialPreviewStages = [
  { id:'transform', title:'变换', parameter:'横向平移', defaultValue:0, min:-2, max:2, step:1, initialPixel:116 },
  { id:'projection', title:'投影', parameter:'投影方式', choices:['透视','正交'], defaultValue:0, initialPixel:116 },
  { id:'clipping', title:'裁剪', parameter:'近面深度', defaultValue:3, min:1, max:5, step:1, initialPixel:116 },
  { id:'raster', title:'覆盖', parameter:'格内采样位置', choices:['中心','左上 ¼ 格'], defaultValue:0, initialPixel:116 },
  { id:'depth', title:'深度', parameter:'琥珀面深度', defaultValue:4, min:2, max:7, step:.5, initialPixel:117 },
  { id:'texture', title:'纹理', parameter:'纹理插值', choices:['透视校正','屏幕线性'], defaultValue:0, initialPixel:117 },
  { id:'lighting', title:'光照', parameter:'光线与法线夹角', defaultValue:33, min:0, max:90, step:1, initialPixel:117, unit:'°' },
];

const source = [[-2,-1,2],[3,-1,5],[-1,3,4]];
const amberProject = [[-.24,-.52],[1.14,-.25],[.25,.63]];
const weightEpsilon = 1e-10;

function triangleWeights([a,b,c],[x,y]) {
  const denominator = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if (Math.abs(denominator) < weightEpsilon) return null;
  const first = ((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/denominator;
  const second = ((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/denominator;
  const weights = [first, second, 1-first-second];
  return weights.every(weight => weight >= -weightEpsilon) ? weights : null;
}

function project([x,y,z], orthographic) {
  return orthographic ? [x/4,y/4] : [x/z,y/z];
}

function average(weights, values) {
  return weights.reduce((sum,weight,i) => sum + weight*values[i],0);
}

function sampleForeground(vertices, screen, point, scene) {
  const { orthographic, translation, stage, value, brightness } = scene;
  for (let i=2; i<vertices.length; i++) {
    const ids = [0,i-1,i];
    const weights = triangleWeights(ids.map(id=>screen[id]),point);
    if (!weights) continue;
    const points = ids.map(id=>vertices[id]);
    const inverse = points.map(item=>1/item[2]);
    const reciprocalDepth = average(weights,inverse);
    const depth = orthographic ? average(weights,points.map(item=>item[2])) : 1/reciprocalDepth;
    const mappedWeights = orthographic || (stage==='texture' && value===1) ? weights
      : weights.map((weight,index)=>weight*inverse[index]/reciprocalDepth);
    const uv = [average(mappedWeights,points.map(item=>(item[0]+2-translation)/5)),
      average(mappedWeights,points.map(item=>(item[1]+1)/4))];
    const texel = uv.map(channel=>Math.min(5,Math.max(0,Math.floor(channel*6))));
    const light = brightness ?? 1;
    const base = stage==='texture' || stage==='lighting'
      ? (texel[0]+texel[1])%2===0 ? [43,218,199] : [18,92,113] : [36,174,176];
    const color = base.map(channel=>Math.round(channel*light));
    return { face:'teal', depth, color, uv, texel, weights };
  }
  return null;
}

export function spatialPreviewFrame(stage, value) {
  const config = spatialPreviewStages.find(item=>item.id===stage) ?? spatialPreviewStages[1];
  stage = config.id;
  const index = spatialPreviewStages.indexOf(config);
  if (!Number.isFinite(value)) value = config.defaultValue;
  value = config.choices
    ? Number(value===1)
    : Math.max(config.min,Math.min(config.max,Math.round(value/config.step)*config.step));
  const translation = stage==='transform' ? value : 0;
  const orthographic = stage==='projection' && value===1;
  const near = stage==='clipping' ? value : index<2 ? 1 : 3;
  const amberDepth = stage==='depth' ? value : 4;
  const vertices = source.map(([x,y,z])=>[x+translation,y,z]);
  const clip = nearClipFrames({ near, vertices }).at(-1);
  const kept = clip.points.map(nearClipCoordinates);
  const screen = kept.map(point=>project(point,orthographic));
  const amber = index>=4 ? amberProject.map(([x,y])=>[x*amberDepth,y*amberDepth,amberDepth]) : [];
  const brightness = stage==='lighting' ? Math.max(0,Math.cos(value*Math.PI/180)) : null;
  const scene = { stage,value,orthographic,translation,brightness };
  const { columns,rows } = spatialPreviewGrid;
  const offset = stage==='raster' && value===1 ? .25 : .5;
  const cells = Array.from({length:columns*rows},(_,i)=>{
    const point = [(i%columns+offset-columns/2)/6,(rows/2-Math.floor(i/columns)-offset)/6];
    const front = sampleForeground(kept,screen,point,scene);
    const back = amber.length && triangleWeights(amberProject,point)
      ? {face:'amber',depth:amberDepth,color:[194,125,54]} : null;
    const winner = front && (!back || front.depth<=back.depth) ? front : back;
    return {point,front,back,winner};
  });
  return {
    stage,value,near,vertices,kept,amber,screen,brightness,cells,
    covered:cells.filter(cell=>cell.winner).length,
    overlap:cells.filter(cell=>cell.front && cell.back).length,
  };
}
