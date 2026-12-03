export const diffuseLightingMaterials = Object.freeze({
  slate:Object.freeze([0.25,0.5,0.8]),
  white:Object.freeze([1,1,1]),
  amber:Object.freeze([0.8,0.45,0.15]),
});

const defaultConfig=Object.freeze({normalAngle:0,lightAngle:60,strength:100,material:'slate'});

function preset(id,label,lightAngle) {
  return Object.freeze({id,label,config:Object.freeze({...defaultConfig,lightAngle})});
}

export const diffuseLightingPresets = Object.freeze([
  preset('front','正对',0),
  preset('slanted','斜照',60),
  preset('grazing','掠射',90),
  preset('back','背光',120),
]);

const within=(value,minimum,maximum)=>Number.isFinite(value)&&value>=minimum&&value<=maximum;
const triple=(value,check)=>Array.isArray(value)&&value.length===3&&Array.from(value).every(check);

function unitVector(vector) {
  if(!triple(vector,Number.isFinite))return null;
  const maximum=Math.max(Math.abs(vector[0]),Math.abs(vector[1]),Math.abs(vector[2]));
  if(maximum===0)return null;
  const [x,y,z]=vector.map(component=>component/maximum);
  const length=Math.sqrt(x*x+y*y+z*z);
  return [x/length,y/length,z/length];
}

// W3C sRGB reference transfer function on the 0–1 linear-light interval.
function srgbByte(linear) {
  const encoded=linear<=0.0031308 ? 12.92*linear : 1.055*linear**(1/2.4)-0.055;
  return Math.floor(encoded*255+0.5);
}

export function shadeDiffuse(input) {
  const {normal,light,material,strength}=input??{};
  const n=unitVector(normal);
  const l=unitVector(light);
  if(!n||!l||!triple(material,value=>within(value,0,1))||!within(strength,0,1))return null;
  const dot=Math.max(-1,Math.min(1,n[0]*l[0]+n[1]*l[1]+n[2]*l[2]))||0;
  const cosine=Math.max(0,dot);
  const factor=cosine*strength;
  const linear=material.map(value=>value*factor||0);
  return {dot,cosine,linear,srgb:linear.map(srgbByte)};
}

export function diffuseResult(input) {
  const shading=shadeDiffuse(input);
  if(!shading)return null;
  return {linearMilli:shading.linear.map(value=>Math.floor(value*1000+0.5)),rgb:shading.srgb};
}

function readConfig(raw) {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const {normalAngle=defaultConfig.normalAngle,lightAngle=defaultConfig.lightAngle,
    strength=defaultConfig.strength,material=defaultConfig.material}=raw;
  if(!within(normalAngle,-90,90)||!within(lightAngle,-180,180)
    ||!Number.isInteger(strength)||!within(strength,0,100)
    ||typeof material!=='string'||!Object.hasOwn(diffuseLightingMaterials,material))return null;
  return {normalAngle:Math.round(normalAngle)||0,lightAngle:Math.round(lightAngle)||0,strength:strength||0,material};
}

function direction(angle) {
  if(angle===0)return [0,0,1];
  if(Math.abs(angle)===90)return [Math.sign(angle),0,0];
  if(Math.abs(angle)===180)return [0,0,-1];
  const radians=angle*Math.PI/180;
  return [Math.sin(radians),0,Math.cos(radians)];
}

export function diffuseLightingPlan(raw=defaultConfig) {
  const config=readConfig(raw);
  if(!config)return null;
  const {normalAngle,lightAngle,material,strength}=config;
  const turn=Math.abs(normalAngle-lightAngle);
  const input={
    normal:direction(normalAngle),light:direction(lightAngle),
    material:[...diffuseLightingMaterials[material]],strength:strength/100,
  };
  return {config,input,shading:shadeDiffuse(input),angle:Math.min(turn,360-turn)};
}

export function encodeDiffuseLightingConfig(raw=defaultConfig) {
  const config=readConfig(raw);
  if(!config)return null;
  const {normalAngle,lightAngle,strength,material}=config;
  return [normalAngle,lightAngle,strength,material].join('.');
}

export function decodeDiffuseLightingConfig(token) {
  if(typeof token!=='string')return null;
  const match=/^(-?\d{1,2})\.(-?\d{1,3})\.(\d{1,3})\.(slate|white|amber)$/u.exec(token);
  if(!match||match[0]!==token)return null;
  const [,normalAngle,lightAngle,strength,material]=match;
  const config=readConfig({normalAngle:Number(normalAngle),lightAngle:Number(lightAngle),strength:Number(strength),material});
  return config&&encodeDiffuseLightingConfig(config)===token?config:null;
}
