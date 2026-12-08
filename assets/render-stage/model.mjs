import { triangleSample } from '../../src/tools/triangle-sample.js';

export const stageWidth = 96;
export const stageHeight = 64;
export const stageDefaults = Object.freeze({ yaw:0, pitch:12, front:2.8, frequency:6, mode:'texture', backVisible:true });
export const stageCenterPixel = Object.freeze({ x:48, y:32 });
export const stageModeNames = { texture:'彩色 · 透视正确', affine:'彩色 · 屏幕线性 UV', depth:'深度灰阶', coverage:'覆盖层数' };
export const stageBoardNames = { front:'紫色展板', back:'青色展板', none:'背景' };
const palette = { front:[[103,57,153],[197,140,253]], back:[[32,105,99],[116,226,186]] };
const panelIndices = [[0,1,2],[0,2,3]];
const uvCorners = [[0,0],[1,0],[1,1],[0,1]];
const targetDistance = 3.8;
const backDistance = 4.15;
const radians = degrees => degrees * Math.PI / 180;

function validNumber(value, min, max, label, integer = false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error(label + '需在 ' + min + ' 到 ' + max + ' 之间' + (integer ? '，并使用整数。' : '。'));
  }
  return value;
}

export function checkedStage(input = stageDefaults) {
  const { yaw, pitch, front, frequency, mode, backVisible } = input ?? {};
  if (typeof mode !== 'string' || !Object.hasOwn(stageModeNames, mode)) throw new Error('请选择可用的显示模式。');
  if (typeof backVisible !== 'boolean') throw new Error('请指定青色展板是否可见。');
  return {
    yaw:validNumber(yaw,-45,45,'水平角',true), pitch:validNumber(pitch,-26,26,'俯仰角',true),
    front:validNumber(front,2.2,5.4,'紫色展板距离'), frequency:validNumber(frequency,2,12,'棋盘格频率',true),
    mode, backVisible,
  };
}

export function checkedStagePixel(pixel = stageCenterPixel) {
  return { x:validNumber(pixel?.x,0,stageWidth-1,'X 坐标',true), y:validNumber(pixel?.y,0,stageHeight-1,'Y 坐标',true) };
}

export function checkedStagePacket(input) {
  const scene = checkedStage(input?.scene);
  const pixel = checkedStagePixel(input?.pixel);
  const expected = input?.expected ?? null;
  if (expected !== null && (typeof expected !== 'string' || !Object.hasOwn(stageBoardNames, expected))) {
    throw new Error('请选择预期可见展板或背景。');
  }
  return { scene, pixel, expected };
}

function panel(id, left, right, height, near, far) {
  return { id, vertices:[
    [left,height,near], [right,height,far], [right,-height,far], [left,-height,near],
  ] };
}

export function stagePanels(scene) {
  const panels = [panel('front',-1.32,.48,.79,scene.front-.30,scene.front+.36)];
  if (scene.backVisible) panels.push(panel('back',-.47,1.62,.83,backDistance+.34,backDistance-.39));
  return panels;
}

export function stageProjector(yaw, pitch, { width=stageWidth, height=stageHeight, focal=66, offset=targetDistance } = {}) {
  const a = radians(yaw), b = radians(pitch);
  const sinA = Math.sin(a), cosA = Math.cos(a), sinB = Math.sin(b), cosB = Math.cos(b);
  return ([x,y,z]) => {
    const relativeZ = z - targetDistance;
    const rotatedX = x * cosA + relativeZ * sinA;
    const rotatedZ = -x * sinA + relativeZ * cosA;
    const rotatedY = y * cosB - rotatedZ * sinB;
    const depth = y * sinB + rotatedZ * cosB + offset;
    if (depth <= .25) return null;
    return { x:width/2 + focal*rotatedX/depth, y:height/2 - focal*rotatedY/depth, depth, inverse:1/depth };
  };
}

function areas([a,b,c]) {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}

export function createStageFrame(input) {
  const scene = checkedStage(input);
  const project = stageProjector(scene.yaw,scene.pitch);
  const triangles = [];
  for (const panel of stagePanels(scene)) {
    const vertices = panel.vertices.map((point,index) => ({ ...project(point), uv:uvCorners[index] }));
    for (const [index, corners] of panelIndices.entries()) {
      const selected = corners.map(corner => vertices[corner]);
      const area = areas(selected);
      if (!Number.isFinite(area) || Math.abs(area) < 1e-9) continue;
      if (area < 0) [selected[1], selected[2]] = [selected[2], selected[1]];
      const coordinates = selected.map(vertex => [vertex.x,vertex.y]);
      const xs = selected.map(vertex => vertex.x), ys = selected.map(vertex => vertex.y);
      triangles.push({ id: (panel.id === 'front' ? 'A' : 'B') + (index+1), board:panel.id,
        selected, coordinates, bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)] });
    }
  }
  return { scene, triangles };
}

function checker(board, uv, frequency) {
  return palette[board][uv.reduce((sum, coordinate) =>
    sum + Math.max(0,Math.min(frequency-1,Math.floor(coordinate*frequency))),0)%2];
}

export function stageFragment(triangle, center, frequency) {
  const [x,y] = center;
  const [left,top,right,bottom] = triangle.bounds;
  if (x < left || x > right || y < top || y > bottom) return null;
  const sample = triangleSample(triangle.coordinates,center,'top-left');
  if (!sample.covered) return null;
  const vertices = triangle.selected;
  const weights = sample.weights;
  const inverse = vertices.reduce((sum,vertex,index) => sum + weights[index]*vertex.inverse,0);
  const uv = [0,1].map(axis => vertices.reduce((sum,vertex,index) => sum + weights[index]*vertex.uv[axis]*vertex.inverse,0)/inverse);
  const affine = [0,1].map(axis => vertices.reduce((sum,vertex,index) => sum + weights[index]*vertex.uv[axis],0));
  return { board:triangle.board, triangle:triangle.id, depth:1/inverse, uv, affine, weights,
    rgb:checker(triangle.board,uv,frequency), affineRGB:checker(triangle.board,affine,frequency) };
}

function samplePixel(frame,x,y) {
  const center = [x+.5,y+.5];
  const fragments = [];
  let winner = null;
  for (const triangle of frame.triangles) {
    const fragment = stageFragment(triangle,center,frame.scene.frequency);
    if (!fragment) continue;
    fragments.push(fragment);
    if (!winner || fragment.depth < winner.depth) winner = fragment;
  }
  return { x,y,center,fragments,winner };
}

function outputColor(sample,mode) {
  if (!sample.winner) return [17,16,33];
  if (mode === 'depth') {
    const luminance = Math.round(250-Math.max(0,Math.min(1,(sample.winner.depth-1.2)/6))*215);
    return [luminance,luminance,luminance];
  }
  if (mode === 'coverage') return sample.fragments.length === 1 ? [117,137,199] : [245,181,80];
  return mode === 'affine' ? sample.winner.affineRGB : sample.winner.rgb;
}

export function inspectStagePixel(frame,input) {
  const {x,y}=checkedStagePixel(input);
  const sample=samplePixel(frame,x,y);
  return { ...sample, color:outputColor(sample,frame.scene.mode) };
}

export function renderStageFrame(frame) {
  const rgba = new Uint8ClampedArray(stageWidth*stageHeight*4);
  for (let y=0;y<stageHeight;y+=1) {
    for (let x=0;x<stageWidth;x+=1) {
      const offset = (y*stageWidth+x)*4;
      rgba.set(outputColor(samplePixel(frame,x,y),frame.scene.mode),offset);
      rgba[offset+3]=255;
    }
  }
  return rgba;
}

export function stageResult(input) {
  const { scene,pixel,expected } = checkedStagePacket(input);
  const frame = createStageFrame(scene);
  const sample = inspectStagePixel(frame,pixel);
  const actual = sample.winner?.board ?? 'none';
  return { scene,pixel,expected,actual,passed:expected === null ? null : expected === actual,sample };
}
