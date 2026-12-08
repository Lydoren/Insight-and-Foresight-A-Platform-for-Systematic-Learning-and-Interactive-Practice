export const perspectiveUvExerciseId='perspective-uv-sample';
export const uvScreenSize=Object.freeze([240,176]);
export const uvTextureSize=Object.freeze([8,8]);
export const uvScreenVertices=Object.freeze([[24,20],[208,44],[72,148]].map(Object.freeze));
export const uvVertices=Object.freeze([[0,0],[1,0],[0,1]].map(Object.freeze));
export const uvDefaultPixel=Object.freeze([94,90]);
export const uvDepthPresets=Object.freeze([
  {id:'flat',label:'等深',w:Object.freeze([1,1,1])},
  {id:'moderate',label:'中度倾斜',w:Object.freeze([1,2,4])},
  {id:'steep',label:'强倾斜',w:Object.freeze([1,3,6])},
].map(Object.freeze));
export const uvFrameCount=4;
const route='#/experiments/perspectiveUv';
const maxPerspectiveW=6;
const tolerance=1e-9;

const vector=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(Number.isFinite);
const roundSix=value=>Math.floor(value*1e6+.5)/1e6 || 0;
const sum=items=>items.reduce((total,value)=>total+value,0);

export function uvScreenWeights(pixel) {
  if (!vector(pixel,2) || pixel.some((value,i)=>!Number.isInteger(value)||value<0||value>=uvScreenSize[i])) return null;
  const [[ax,ay],[bx,by],[cx,cy]]=uvScreenVertices;
  const [x,y]=pixel;
  const denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/denominator;
  const b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/denominator;
  const c=1-a-b;
  if (Math.min(a,b,c)<-tolerance) return null;
  return [a,b,c].map(value=>Math.abs(value)<tolerance?0:value);
}

export function uvNearestTexel(uv,size) {
  return uv.map((coordinate,index)=>Math.min(size[index]-1,Math.max(0,Math.floor(coordinate*size[index]))));
}

export function interpolatePerspectiveUv(weights,w,uv=uvVertices) {
  const reciprocal=w.map(value=>1/value);
  const reweighted=weights.map((value,index)=>value*reciprocal[index]);
  const denominator=sum(reweighted);
  const contributions=uv.map(([u,v],index)=>[u*reweighted[index],v*reweighted[index]]);
  const numerator=[sum(contributions.map(([u])=>u)),sum(contributions.map(([,v])=>v))];
  const affineUv=[sum(uv.map(([u],index)=>weights[index]*u)),sum(uv.map(([,v],index)=>weights[index]*v))];
  const uniformDepth=w.every(value=>value===w[0]);
  return {
    reciprocal,reweighted,contributions,denominator,numerator,
    affineUv,perspectiveUv:uniformDepth?[...affineUv]:numerator.map(value=>value/denominator),
  };
}

export function evaluatePerspectiveUv(input) {
  const {weights,w,uv,size}=input??{};
  if (!vector(weights,3)||weights.some(value=>value<0)||Math.abs(sum(weights)-1)>tolerance
    || !vector(w,3)||w.some(value=>value<=0)||!Array.isArray(uv)||uv.length!==3||!uv.every(point=>vector(point,2))
    || !vector(size,2)||size.some(value=>!Number.isSafeInteger(value)||value<=0)) return null;
  const result=interpolatePerspectiveUv(weights,w,uv);
  if (!Number.isFinite(result.denominator)||result.denominator<=0
      || ![...result.affineUv,...result.perspectiveUv].every(Number.isFinite)) return null;
  return {
    affineUv:result.affineUv.map(roundSix),
    perspectiveUv:result.perspectiveUv.map(roundSix),
    texel:uvNearestTexel(result.perspectiveUv,size),
  };
}

export function uvExperimentConfig(w,pixel) {
  if (!vector(w,3)||w[0]!==1||w.some(value=>value<1||value>maxPerspectiveW||!Number.isInteger(value*2))) return null;
  const weights=uvScreenWeights(pixel);
  return weights?{w:[...w],weights,pixel:[...pixel]}:null;
}

export function uvSample(config) {
  return {weights:[...config.weights],w:[...config.w],uv:uvVertices.map(point=>[...point]),size:[...uvTextureSize]};
}

function tokenFor(config) {
  const valid=uvExperimentConfig(config?.w,config?.pixel);
  return valid?'v1.'+[valid.w[1]*2,valid.w[2]*2,...valid.pixel].join('.'):'';
}

export function readPerspectiveUvReplay(token) {
  if (typeof token!=='string'||!/^v1\.\d{1,2}\.\d{1,2}\.\d{1,3}\.\d{1,3}$/u.test(token)) return null;
  const [b,c,x,y]=token.slice(3).split('.').map(Number);
  const config=uvExperimentConfig([1,b/2,c/2],[x,y]);
  return config&&tokenFor(config)===token?config:null;
}

export function perspectiveUvReplayHref(config,step) {
  const token=tokenFor(config);
  return token&&Number.isInteger(step)&&step>=0&&step<uvFrameCount?route+'/replay/'+token+'/'+step:'';
}

export function perspectiveUvCodingHref(config,step) {
  const replay=perspectiveUvReplayHref(config,step);
  if (!replay) return '#/code/'+perspectiveUvExerciseId;
  const [,token,frame]=replay.split('/').slice(-3);
  return '#/code/'+perspectiveUvExerciseId+'/trace/'+token+'.'+frame;
}

export function perspectiveUvCodingCase(token) {
  const split=typeof token==='string'?token.lastIndexOf('.'):-1;
  if (split<0||!/^\.[0-3]$/u.test(token.slice(split))) return null;
  const config=readPerspectiveUvReplay(token.slice(0,split));
  if (!config) return null;
  const step=Number(token.slice(split+1));
  const input=uvSample(config);
  return {
    label:'同一个屏幕像素的插值样本',input,expected:evaluatePerspectiveUv(input),
    replay:{href:perspectiveUvReplayHref(config,step),label:'返回原像素与计算步骤'},
    note:'UV 输出保留六位小数。选纹理格时使用未舍入的透视 UV，格号从左上角零开始。',
  };
}

export function perspectiveUvEvidence(config,step) {
  const input=uvSample(config);
  const measures=interpolatePerspectiveUv(input.weights,input.w,input.uv);
  return {
    experiment:'perspectiveUv',version:1,pixel:[...config.pixel],screenVertices:uvScreenVertices,
    input,step,replay:perspectiveUvReplayHref(config,step),
    reciprocalW:measures.reciprocal,weightsOverW:measures.reweighted,
    numerator:measures.numerator,denominator:measures.denominator,
    result:{...evaluatePerspectiveUv(input),affineTexel:uvNearestTexel(measures.affineUv,input.size)},
  };
}

const shades=Object.freeze([[151,122,228],[89,221,209]].map(Object.freeze));
export function uvTextureColor(x,y) {
  return shades[(x+y)%2];
}
