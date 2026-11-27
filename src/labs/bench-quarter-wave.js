import { benchScene, benchText } from './bench-scene.js';

const feed = 50;
const designFrequency = 100;
const narrow = ['near', '65–135 MHz'];
const broad = ['wide', '50–200 MHz'];
const floorDb = -48;
const copper = '#9b5226';
const blue = '#3d628d';
const grid = '#d9cdbd';
const readable = value => Number(value.toFixed(3)).toString();

export const quarterWaveDefinition = {
  subject: 'physics',
  label: '四分之一波阻抗匹配',
  courseId: 'physics-transmission-lines',
  chapterId: 'physics-transmission-lines-matching-and-power',
  instrument: true,
  intro: '扫描反射功率，核对一段匹配线在设计频率附近如何减小回波。',
  fields: [['load', '负载阻抗 Rₗ', 25, 200, 5, 100, 'Ω'], ['match', '匹配段阻抗 Zₘ', 35, 120, .01, 70.71, 'Ω']],
  select: ['sweep', '扫频范围', [narrow, broad], 'near'],
  presets: [
    ['50 Ω 匹配段', {match: 50}],
    ['70.71 Ω 对照', {load: 100, match: 70.71}],
  ],
  metrics: [['frequency', '当前频率', 'MHz'], ['magnitude', '反射系数大小 |Γ|', ''],
    ['reflectedPower', '反射功率比例', '%'], ['powerDb', '反射功率读数', 'dB']],
  frameInterval: 115,
  formula: 'Zᵢₙ=(Rₗcosθ+jZₘsinθ)/(cosθ+j(Rₗ/Zₘ)sinθ)，Γ=(Zᵢₙ−50)/(Zᵢₙ+50)，θ=(π/2)f/100 MHz。',
  assumption: '馈线 50 Ω，中段均匀无损，线速不随频率变化，负载为纯电阻。设计频率 100 MHz、线速 2.0×10⁸ m/s 对应 0.50 m 匹配段。图仅显示 −48 dB 以上的动态范围；等于零的反射功率没有有限 dB 值。',
  guide: '先扫 70.71 Ω 匹配段，和直接接驳比较。再试 50 Ω 匹配段或改负载，检查谷底是否仍在 100 MHz，以及哪些频率的回波符合自定上限。',
};

function resistance(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function reflectionAt(frequency, match, load) {
  const angle = Math.PI / 2 * frequency / designFrequency;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // Evaluate Γ using the numerator/denominator of Z_in directly; no tan singularity.
  const reMinus = (load - feed) * c;
  const imMinus = (match - feed * load / match) * s;
  const rePlus = (load + feed) * c;
  const imPlus = (match + feed * load / match) * s;
  const ratio = (reMinus ** 2 + imMinus ** 2) / (rePlus ** 2 + imPlus ** 2);
  const power = ratio <= 1e-28 ? 0 : ratio;
  return { frequency, power, db: power === 0 ? null : 10 * Math.log10(power) };
}

export function quarterWaveMatch(parameters = {}, frame = 0) {
  const load = resistance(parameters.load, 25, 200, 100);
  const match = resistance(parameters.match, 35, 120, 70.71);
  const [low, high] = parameters.sweep === 'wide' ? [50, 200] : [65, 135];
  const totalSteps = high - low;
  const step = Number.isFinite(frame) ? Math.max(0, Math.min(totalSteps, Math.round(frame))) : 0;
  const baseline = ((load - feed) / (load + feed)) ** 2;
  const baselineDb = baseline === 0 ? null : 10 * Math.log10(baseline);
  const measured = Array.from({ length: step + 1 }, (_, i) => reflectionAt(low + i, match, load));
  const current = measured.at(-1);
  const best = measured.reduce((a, b) => a.power <= b.power ? a : b);
  const checks = step === totalSteps ? [
    { label: '无损负载的反射功率介于 0 与 100%', actual: current.power * 100, expected: '0–100%',
      pass: current.power >= 0 && current.power <= 1 },
    { label: '100 MHz 入口阻抗 Zₘ²/Rₗ', actual: match ** 2 / load, expected: feed,
      pass: Math.abs(match ** 2 / load - feed) < .05 },
  ] : [];
  const explanation = '当前 ' + current.frequency + ' MHz，反射功率比例 '
    + (current.power === 0 ? '为 0' : '为 ' + (current.power * 100 >= .001 ? readable(current.power * 100) : (current.power * 100).toExponential(2)))
    + '%。已测频点最低反射出现在 ' + best.frequency + ' MHz。';
  return {
    load, match, low, high, step, totalSteps, measured, baseline, baselineDb,
    frequency: current.frequency, magnitude: Math.sqrt(current.power),
    reflectedPower: current.power, powerDb: current.db, checks, explanation,
  };
}

function line(x1, y1, x2, y2, stroke, tail = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" ' + tail + '/>';
}

export function quarterWaveVisual(_parameters, result) {
  const left = 372;
  const right = 738;
  const top = 222;
  const bottom = 403;
  const X = f => left + (f - result.low) / (result.high - result.low) * (right - left);
  const Y = db => top + (bottom - top) * Math.max(floorDb, db ?? floorDb) / floorDb;
  const label = (x, y, value, tail = '') => benchText(x, y, value, 'font-size="15" ' + tail);
  const diagram = [[left, left + 128, 27, '馈线 · 50 Ω'], [left + 128, left + 252, 20, '匹配段 · ' + readable(result.match) + ' Ω'],
    [left + 252, right, 15, '负载 · ' + readable(result.load) + ' Ω']].map(([from, to, half, caption]) =>
      '<rect x="' + from + '" y="' + (112 - half) + '" width="' + (to - from) + '" height="' + (2 * half) + '" fill="#d9c9b4" stroke="#836951" stroke-width="1.6"/>'
      + '<rect x="' + from + '" y="' + (119 - half) + '" width="' + (to - from) + '" height="' + (2 * half - 14)
        + '" fill="#f1e8d7" stroke="#c5ae99"/>'
      + label((from + to) / 2, 67, caption, 'text-anchor="middle" font-weight="600"')).join('')
    + line(left - 4, 112, right + 4, 112, '#b37241', 'stroke-width="9" stroke-linecap="round"')
    + line(left - 3, 110, right + 3, 110, '#e8b789', 'stroke-width="2"');
  const axes = [0,-12,-24,-36,floorDb].map(db =>
    line(left, Y(db), right, Y(db), grid) + label(left - 10, Y(db) + 5, db, 'text-anchor="end"')).join('')
    + [result.low, designFrequency, result.high].map(f =>
      line(X(f), top, X(f), bottom, f === designFrequency ? '#9a8268' : grid, f === designFrequency ? 'stroke-dasharray="4 5"' : '')
      + label(X(f), bottom + 22, f, 'text-anchor="middle"')).join('');
  const baseline = line(left, Y(result.baselineDb), X(result.frequency), Y(result.baselineDb), blue, 'stroke-width="2" stroke-dasharray="5 4"');
  const sweep = '<polyline points="' + result.measured.map(p => X(p.frequency) + ',' + Y(p.db)).join(' ')
    + '" fill="none" stroke="' + copper + '" stroke-width="3" stroke-linejoin="round"/>';
  const marker = '<circle cx="' + X(result.frequency) + '" cy="' + Y(result.powerDb)
    + '" r="6.5" fill="#ad652f" stroke="#f8eddb" stroke-width="2"/>';
  const legend = line(left, 457, left + 18, 457, blue, 'stroke-width="2" stroke-dasharray="5 4"')
    + label(left + 24, 462, '直接接驳')
    + line(left + 152, 457, left + 171, 457, copper, 'stroke-width="3"')
    + label(left + 178, 462, '加入匹配段')
    + label((left + right) / 2, bottom + 42, '频率 / MHz', 'text-anchor="middle"');
  const drawing = diagram + benchText(left, 194, '反射功率 / dB', 'font-size="18" font-weight="650"')
    + axes + baseline + sweep + marker + legend;
  return benchScene('quarterWaveMatch', {
    label: quarterWaveDefinition.label + '。' + result.explanation,
    kicker: '扫频读数',
    value: readable(result.frequency), unit: 'MHz',
    detail: result.powerDb === null ? '零反射' : readable(result.powerDb) + ' dB',
    drawing,
  });
}
