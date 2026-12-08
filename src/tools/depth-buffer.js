import { triangleSample } from './triangle-sample.js';

const grid = 8;
const maxDepthTerm = 1000000;
const maxFragments = 512;
const rules = ['less','lequal','off'];
const orders = ['AB','BA'];
const corners = [[1,1],[7,1],[1,7]];
const fragmentId = /^[A-Za-z][A-Za-z0-9_-]{0,11}$/u;

function preset(label, first, second) {
  return Object.freeze({label,depths:Object.freeze([Object.freeze(first),Object.freeze(second)])});
}

export const depthBufferCases = Object.freeze({
  layers:preset('前后叠放',[2,2,2],[6,6,6]),
  cross:preset('深度交叉',[2,8,2],[8,2,8]),
  ties:preset('等深平局',[4,4,4],[4,4,4]),
});

function integer(value, lower, upper) {
  return Number.isInteger(value) && value >= lower && value <= upper;
}

function fraction(numerator, denominator) {
  if(numerator===0)return [0,1];
  let common = numerator;
  let tail = denominator;
  while (tail !== 0) {
    [common,tail] = [tail,common % tail];
  }
  return [numerator/common,denominator/common];
}

const copyPixel = pixel => pixel===null ? null : {
  id:pixel.id,depth:pixel.depth===null?null:[...pixel.depth],
};

function validFragment(raw,width,height) {
  const {x,y,id,depth}=raw??{};
  return integer(x,0,width-1) && integer(y,0,height-1)
    && typeof id==='string' && fragmentId.exec(id)?.[0]===id
    && Array.isArray(depth) && depth.length===2
    && integer(depth[0],0,maxDepthTerm) && integer(depth[1],1,maxDepthTerm);
}

export function replayDepthBuffer(input) {
  const {width,height,rule,fragments}=input??{};
  if (!integer(width,1,16) || !integer(height,1,16) || !rules.includes(rule)
      || !Array.isArray(fragments) || fragments.length>maxFragments) return null;
  const pixels=Array(width*height).fill(null);
  const attempts=[];
  let passed=0;
  for (const raw of fragments) {
    if (!validFragment(raw,width,height)) return null;
    const {x,y,id}=raw;
    const depth=fraction(...raw.depth);
    const index=y*width+x;
    const old=pixels[index];
    // Each factor is bounded by 10^6, so both products and their difference are exact integers.
    const comparison=old?.depth ? depth[0]*old.depth[1]-old.depth[0]*depth[1] : null;
    const tie=comparison===0;
    const accepts=rule==='off' || comparison===null || comparison<0 || (tie && rule==='lequal');
    if (accepts) {
      pixels[index]={id,depth:rule==='off'?null:depth};
      passed++;
    }
    attempts.push({
      x,y,id,depth:[...depth],old:copyPixel(old),after:copyPixel(pixels[index]),passed:accepts,tie,
    });
  }
  return {pixels,passed,rejected:fragments.length-passed,attempts};
}

function readConfig(raw) {
  const {scene,rule,order,depths}=raw??{};
  if (typeof scene!=='string' || !Object.hasOwn(depthBufferCases,scene)
      || !rules.includes(rule) || !orders.includes(order)) return null;
  const values=depths===undefined?depthBufferCases[scene].depths:depths;
  if (!Array.isArray(values)||values.length!==2||!Array.from(values).every(triangle=>
    Array.isArray(triangle)&&triangle.length===3&&Array.from(triangle).every(z=>integer(z,0,16)))) return null;
  return {scene,rule,order,depths:values.map(triangle=>triangle.map(z=>z||0))};
}

function fragmentsInRow({id,vertices},y) {
  const inRow=[];
  for(let x=0;x<grid;x++) {
    const {covered,signed,area}=triangleSample(vertices,[x+.5,y+.5],'top-left');
    if(!covered)continue;
    // Integer vertices and half-integer pixel centres yield exact doubled edge values.
    const numerator=signed.reduce((sum,value,i)=>sum+(2*value)*vertices[i][2],0);
    inRow.push({x,y,id,depth:fraction(numerator,2*area)});
  }
  return inRow;
}

export function depthBufferPlan(raw) {
  const config=readConfig(raw);
  if(!config)return null;
  const triangles=['A','B'].map((id,i)=>({
    id,vertices:corners.map(([x,y],j)=>[x,y,config.depths[i][j]]),
  }));
  const rows=Array.from(config.order,id=>{
    const triangle=triangles[id==='A'?0:1];
    return Array.from({length:grid},(_,row)=>({id,row,fragments:fragmentsInRow(triangle,row)}));
  }).flat();
  const input={width:grid,height:grid,rule:config.rule,fragments:rows.flatMap(row=>row.fragments)};
  const {pixels,passed,rejected,attempts}=replayDepthBuffer(input);
  const buffer=Array(grid*grid).fill(null);
  const frames=[];
  let count=0;
  let writes=0;
  const capture=(id,row)=>frames.push({
    id,row,count,pixels:buffer.map(copyPixel),passed:writes,rejected:count-writes,
  });
  capture(null,null);
  for(const {id,row,fragments} of rows) {
    for(let offset=0;offset<fragments.length;offset++) {
      const {x,y,after,passed:written}=attempts[count++];
      buffer[y*grid+x]=after;
      if(written)writes++;
    }
    capture(id,row);
  }
  return {config,input,triangles,frames,attempts,result:{pixels,passed,rejected}};
}

export function encodeDepthBufferConfig(raw) {
  const config=readConfig(raw);
  if(!config)return null;
  const {scene,rule,order,depths}=config;
  const suffix=depths.flat().join('-');
  const baseline=depthBufferCases[scene].depths.flat().join('-');
  return [scene,rule,order].join('.')+(suffix===baseline?'':'.'+suffix);
}

export function decodeDepthBufferConfig(token) {
  if(typeof token!=='string')return null;
  const match=/^(layers|cross|ties)\.(less|lequal|off)\.(AB|BA)(?:\.([0-9]{1,2}(?:-[0-9]{1,2}){5}))?$/u.exec(token);
  if(!match||match[0]!==token)return null;
  const [,scene,rule,order,suffix]=match;
  const values=suffix?.split('-').map(Number);
  const config=readConfig({scene,rule,order,depths:values&&[values.slice(0,3),values.slice(3)]});
  return config&&encodeDepthBufferConfig(config)===token?config:null;
}

export const depthBufferExerciseId = 'depth-buffer-replay';

export function depthBufferCodingHref(config) {
  const token = encodeDepthBufferConfig(config);
  return token ? '#/code/' + depthBufferExerciseId + '/trace/' + token : null;
}
