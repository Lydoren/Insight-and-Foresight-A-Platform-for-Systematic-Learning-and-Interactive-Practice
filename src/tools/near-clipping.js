export const nearClipExercise = 'near-plane-clip';
const route = '#/experiments/nearClipping';
const labels = ['A', 'B', 'C'];
const choose = (near, vertices) => Object.freeze({ near, vertices: Object.freeze(vertices.map(Object.freeze)) });
export const nearClipPresets = Object.freeze([
  { id:'straddle', label:'穿过近面', input:choose(2,[[-3,-2,1],[4,-2,6],[-2,4,5]]) },
  { id:'inside', label:'完全可见', input:choose(2,[[-4,-3,3],[4,-1,6],[-2,4,5]]) },
  { id:'outside', label:'全部裁掉', input:choose(3,[[-3,-3,2],[4,-2,1],[-2,4,-1]]) },
  { id:'contact', label:'贴边成线', input:choose(2,[[-3,-2,2],[4,-1,2],[-2,4,0]]) },
]);
const ranges = [[-12,12],[-12,12],[-8,16]];
const within = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

export function validNearClipInput(input) {
  return Boolean(input && within(input.near,1,6) && Array.isArray(input.vertices) && input.vertices.length === 3
    && [...input.vertices].every(row => Array.isArray(row) && row.length === 3
      && ranges.every(([min,max],axis) => within(row[axis],min,max))));
}

const vertex = (label, numerator, denominator = 1, intersection = false) =>
  ({ label, numerator, denominator, intersection });

function crossing(start, end, near) {
  const dz = end.numerator[2] - start.numerator[2];
  const toward = near - start.numerator[2];
  const sign = Math.sign(dz);
  const numerator = start.numerator.map((position, i) =>
    sign * (position * (dz - toward) + end.numerator[i] * toward));
  return {
    point:vertex(start.label + end.label,numerator,Math.abs(dz),true),
    t:[toward * sign,Math.abs(dz)],
  };
}

function samePoint(a, b) {
  return a.numerator.every((value, axis) => value * b.denominator === b.numerator[axis] * a.denominator);
}

function crossesPlane(startDepth, endDepth, near) {
  return (startDepth - near) * (endDepth - near) < 0;
}

function hasArea([a,b,c]) {
  const u = b.map((value,axis) => value - a[axis]);
  const v = c.map((value,axis) => value - a[axis]);
  return u.some((_,axis) => {
    const j = (axis + 1) % 3;
    const k = (axis + 2) % 3;
    return u[j] * v[k] !== u[k] * v[j];
  });
}

function roundRatio(value, divisor) {
  const scaled = 1000 * Math.abs(value);
  const nearest = Math.floor((2 * scaled + divisor) / (2 * divisor));
  return nearest ? Math.sign(value) * nearest : 0;
}

export function nearClipCoordinates(point) {
  return point.numerator.map(value => value / point.denominator);
}

function resultFor(original, points) {
  const vertices = points.map(point => point.numerator.map(value => roundRatio(value,point.denominator)));
  const screen = points.map(({ numerator:[x,y,z] }) => [roundRatio(x,z),roundRatio(y,z)]);
  const triangles = hasArea(original) ? points.slice(2).map((_,index) => [0,index+1,index+2]) : [];
  return { vertices, screen, triangles };
}

export function nearClipFrames(input) {
  if (!validNearClipInput(input)) return [];
  const { near, vertices } = input;
  const original = vertices.map((point,index) => vertex(labels[index],[...point]));
  const frames = [{ step:0, kind:'start', points:[] }];
  const kept = [];

  for (let index=0; index<original.length; index++) {
    const start = original[index];
    const end = original[(index+1)%3];
    const startDepth = start.numerator[2];
    const endDepth = end.numerator[2];
    const intersection = crossesPlane(startDepth,endDepth,near) ? crossing(start,end,near) : null;
    const candidates = [intersection?.point, endDepth >= near ? end : null].filter(Boolean);
    const added = candidates.filter(candidate => {
      if (kept.some(point => samePoint(point,candidate))) return false;
      kept.push(candidate);
      return true;
    });
    frames.push({ step:index+1, kind:'edge', start, end, intersection, added, points:[...kept] });
  }
  frames.push({ step:4, kind:'result', points:[...kept], result:resultFor(vertices,kept) });
  return frames;
}

export function nearClipResult(input) {
  return nearClipFrames(input).at(-1)?.result ?? null;
}

function tokenFor(input,step) {
  if (!validNearClipInput(input) || !within(step,0,4)) return null;
  const encoded = input.vertices.flat().map(value => (value+12).toString(36)).join('');
  return 'v1.'+input.near+'.'+encoded+'.'+step;
}

export function readNearClipReplay(token) {
  if (typeof token !== 'string') return null;
  const match = /^v1\.([1-6])\.([0-9a-s]{9})\.([0-4])$/u.exec(token);
  if (!match) return null;
  const cells = [...match[2]].map(cell => parseInt(cell,36) - 12);
  const input = { near:Number(match[1]), vertices:[cells.slice(0,3),cells.slice(3,6),cells.slice(6,9)] };
  const step = Number(match[3]);
  return tokenFor(input,step) === token ? { parameters:{input},step } : null;
}

export function nearClipReplayHref(input,step) {
  const token = tokenFor(input,step);
  return token ? route+'/replay/'+token : '';
}

export function nearClipCodingHref(input,step) {
  const token = tokenFor(input,step);
  return '#/code/'+nearClipExercise+(token ? '/trace/'+token : '');
}

export function nearClipCodingCase(token) {
  const saved = readNearClipReplay(token);
  if (!saved) return null;
  const { input } = saved.parameters;
  return {
    label:'同一三角形的近裁剪',
    input,
    expected:nearClipResult(input),
    replay:{ href:nearClipReplayHref(input,saved.step), label:'返回近裁剪的原步骤' },
    note:'相机坐标与屏幕坐标均以千分单位整数表示。先用精确交点投影，再舍入两种坐标。',
  };
}
