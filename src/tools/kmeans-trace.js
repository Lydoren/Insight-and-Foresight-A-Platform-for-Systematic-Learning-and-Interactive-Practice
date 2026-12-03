export const kmeansBounds = Object.freeze({ min: -18, max: 18, maxPoints: 24, maxIterations: 20 });

const defaultIterations = 12;
const idPattern = /^[A-Za-z][A-Za-z0-9_-]{0,7}$/u;

function dataset(label, coordinates, a2, b2, a3, b3) {
  const points = coordinates.map(([x, y], index) => Object.freeze({ id: String.fromCharCode(65 + index), x, y }));
  return Object.freeze({
    label,
    points: Object.freeze(points),
    starts: Object.freeze({
      2: Object.freeze({ a: Object.freeze(a2), b: Object.freeze(b2) }),
      3: Object.freeze({ a: Object.freeze(a3), b: Object.freeze(b3) }),
    }),
  });
}

const clearPoints = [
  [-8, -1], [-9, -2], [-7, -3], [-7, 1], [-9, 1], [-8, 0],
  [6, 3], [8, 3], [9, 2], [7, 5], [8, 5], [7, 2],
];

export const kmeansDatasets = Object.freeze({
  clear: dataset('两个清晰点群', clearPoints, ['A', 'G'], ['B', 'H'], ['A', 'G', 'J'], ['B', 'C', 'H']),
  starts: dataset('起点改变最终分组', [
    [-12, -1], [-12, 0], [-12, 1], [-5, -1], [-5, 0], [-5, 1], [5, -1], [5, 0], [5, 1],
  ], ['A', 'G'], ['A', 'D'], ['A', 'D', 'G'], ['A', 'B', 'G']),
  far: dataset('加入一个远点', [...clearPoints, [17, 14]],
    ['A', 'G'], ['B', 'H'], ['A', 'G', 'J'], ['B', 'H', 'M']),
  ties: dataset('等距与空簇', [
    [-6, 0], [-6, 0], [6, 0], [0, 0], [-3, 1], [4, -1], [6, 2],
  ], ['A', 'C'], ['A', 'B'], ['A', 'B', 'C'], ['A', 'C', 'D']),
});

function readPoints(raw, k) {
  if (!Array.isArray(raw) || raw.length < k || raw.length > kmeansBounds.maxPoints) return null;
  const points = [];
  const ids = new Set();
  const inRange = value => Number.isInteger(value) && value >= kmeansBounds.min && value <= kmeansBounds.max;
  for (const point of raw) {
    if (!point || typeof point !== 'object') return null;
    const { id, x, y } = point;
    if (typeof id !== 'string' || !idPattern.test(id) || ids.has(id) || !inRange(x) || !inRange(y)) return null;
    ids.add(id);
    points.push({ id, x: x || 0, y: y || 0 });
  }
  return points;
}

function compatibleSeeds(points, preferred, start) {
  const ids = points.map(point => point.id);
  const candidates = start === 'a' ? ids : [...ids].reverse();
  const available = new Set(ids);
  const reserved = new Set(preferred.filter(id => available.has(id)));
  return preferred.map(id => {
    if (available.has(id)) return id;
    const replacement = candidates.find(candidate => !reserved.has(candidate));
    reserved.add(replacement);
    return replacement;
  });
}

function normalizeKmeans(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const prototype = Object.getPrototypeOf(raw);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const { dataset = 'clear', k = 2, start = 'a', maxIterations = defaultIterations } = raw;
  if (typeof dataset !== 'string' || !Object.hasOwn(kmeansDatasets, dataset)) return null;
  if ((k !== 2 && k !== 3) || (start !== 'a' && start !== 'b')) return null;
  if (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > kmeansBounds.maxIterations) return null;

  const preset = kmeansDatasets[dataset];
  const points = readPoints(raw.points === undefined ? preset.points : raw.points, k);
  if (!points) return null;
  const given = raw.seedIds;
  const selection = given === undefined ? compatibleSeeds(points, preset.starts[k][start], start) : given;
  if (!Array.isArray(selection) || selection.length !== k) return null;
  const seedIds = [...selection];
  const ids = new Set(points.map(point => point.id));
  if (new Set(seedIds).size !== k || !seedIds.every(id => ids.has(id))) return null;
  return { dataset, k, start, points, seedIds, maxIterations };
}

function squaredRatio(point, center) {
  // Keep a centroid as (sumX/count, sumY/count) to compare squared distances exactly.
  const dx = point.x * center.count - center.sumX;
  const dy = point.y * center.count - center.sumY;
  return { numerator: dx * dx + dy * dy, denominator: center.count * center.count };
}

function compareSquared(a, b) {
  return a.numerator * b.denominator - b.numerator * a.denominator;
}

function measure(points, centers) {
  const distances = [];
  const ties = [];
  const nearest = [];
  for (const point of points) {
    const ratios = centers.map(center => squaredRatio(point, center));
    let winners = [0];
    for (let index = 1; index < ratios.length; index++) {
      const order = compareSquared(ratios[index], ratios[winners[0]]);
      if (order < 0) winners = [index];
      if (order === 0) winners.push(index);
    }
    nearest.push(winners[0]);
    ties.push(winners.length > 1 ? winners : []);
    distances.push(ratios.map(({ numerator, denominator }) => numerator / denominator));
  }
  return { distances, ties, nearest };
}

function nextCenters(points, centers, labels) {
  const groups = centers.map(() => ({ sumX: 0, sumY: 0, count: 0 }));
  points.forEach((point, index) => {
    const group = groups[labels[index]];
    group.sumX += point.x;
    group.sumY += point.y;
    group.count++;
  });
  return groups.map((group,index) => group.count ? group : centers[index]);
}

function sameCenter(a,b) {
  return a.sumX * b.count === b.sumX * a.count && a.sumY * b.count === b.sumY * a.count;
}

function displayCenters(centers) {
  return centers.map(({sumX,sumY,count}) => ({ x:sumX / count, y:sumY / count }));
}

function recordFrame(phase, iteration, centers, previousCenters, geometry, labels = null) {
  const counts = Array(centers.length).fill(0);
  const clusterErrors = labels ? Array(centers.length).fill(0) : null;
  const errors = labels ? labels.map((label, index) => {
    const error = geometry.distances[index][label];
    counts[label]++;
    clusterErrors[label] += error;
    return error;
  }) : null;
  return {
    phase,
    iteration,
    centers:displayCenters(centers),
    previousCenters:previousCenters ? displayCenters(previousCenters) : null,
    labels:labels ? [...labels] : null,
    distances:geometry.distances.map(row=>[...row]),
    ties:geometry.ties.map(row=>[...row]),
    errors,
    loss:errors ? errors.reduce((sum,error)=>sum + error,0) : null,
    clusterErrors,
    counts,
    empty:labels ? counts.flatMap((count,index)=>count === 0 ? [index] : []) : [],
  };
}

export function kmeansTrace(raw = {}) {
  const config = normalizeKmeans(raw);
  if (!config) return null;
  const { points, seedIds, maxIterations } = config;
  const byId = new Map(points.map(point=>[point.id,point]));
  let centers = seedIds.map(id=>{
    const {x,y} = byId.get(id);
    return { sumX:x, sumY:y, count:1 };
  });
  let geometry = measure(points,centers);
  const frames = [recordFrame('initial',0,centers,null,geometry)];
  let stop = 'max';
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    const labels = geometry.nearest;
    frames.push(recordFrame('assignment',iteration,centers,centers,geometry,labels));
    const previous = centers;
    centers = nextCenters(points,previous,labels);
    geometry = measure(points,centers);
    // Measure the movement's effect on the groups assigned in the previous phase.
    frames.push(recordFrame('update',iteration,centers,previous,geometry,labels));
    if (centers.every((center,index)=>sameCenter(center,previous[index]))) {
      stop = 'settled';
      break;
    }
  }
  const last = frames.at(-1);
  const summary = {
    centers:last.centers.map(center=>({...center})),
    labels:[...last.labels],
    loss:last.loss,
    clusterErrors:[...last.clusterErrors],
    counts:[...last.counts],
    empty:[...last.empty],
    iterations:last.iteration,
    stop,
  };
  return { config, points, frames, summary };
}

export const kmeansPlan = kmeansTrace;

export function compareKmeansStarts(raw = {}) {
  const config = normalizeKmeans(raw);
  if (!config) return null;
  const run = start=>kmeansTrace({ ...config, start, seedIds:start === config.start ? config.seedIds : undefined });
  const a = run('a');
  const b = run('b');
  return { a:a.summary, b:b.summary, plans:{ a, b } };
}

function replayFields(config) {
  const { dataset, k, start, maxIterations, points, seedIds } = config;
  const preset = kmeansDatasets[dataset];
  const fields = [1,dataset,k,start,maxIterations];
  const usesPreset = points.length === preset.points.length &&
    points.every((point,index)=>{
      const other = preset.points[index];
      return point.id === other.id && point.x === other.x && point.y === other.y;
    }) && seedIds.every((id,index)=>id===preset.starts[k][start][index]);
  if (!usesPreset) fields.push(points.map(({id,x,y})=>[id,x,y]),seedIds);
  return fields;
}

export function encodeKmeansConfig(raw) {
  const config = normalizeKmeans(raw);
  return config ? encodeURIComponent(JSON.stringify(replayFields(config))) : null;
}

export function decodeKmeansConfig(token) {
  if (typeof token !== 'string' || token.length > 2400) return null;
  try {
    const fields = JSON.parse(decodeURIComponent(token));
    if (!Array.isArray(fields) || (fields.length !== 5 && fields.length !== 7)) return null;
    const [version,dataset,k,start,maxIterations,coordinates,seedIds] = fields;
    if (version !== 1) return null;
    let points;
    if (fields.length === 7) {
      if (!Array.isArray(coordinates) || coordinates.length > kmeansBounds.maxPoints ||
        coordinates.some(point=>!Array.isArray(point) || point.length !== 3)) return null;
      points = coordinates.map(([id,x,y])=>({id,x,y}));
    }
    const config = normalizeKmeans({ dataset,k,start,maxIterations,points,seedIds });
    return config && encodeKmeansConfig(config) === token ? config : null;
  } catch {
    return null;
  }
}
