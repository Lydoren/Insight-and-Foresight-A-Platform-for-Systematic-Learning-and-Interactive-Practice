const thresholds = Object.freeze({ '0.01': 2.326347874, '0.05': 1.644853627, '0.10': 1.281551566 });
const grade = Object.freeze({ A: 3, B: 2, C: 1, D: 0, E: 0, F: 0, G: 0, H: 0 });
const rankings = Object.freeze({
  a: Object.freeze(['A', 'D', 'B', 'C', 'E', 'F', 'G', 'H']),
  b: Object.freeze(['C', 'A', 'D', 'B', 'E', 'F', 'G', 'H']),
});
const ideal = Object.keys(grade);
const countRelevant = ideal.filter(id => grade[id] > 0).length;

export const dataExpansionDefinitions = {
  designPower: {
    presets: [['零效应', { effect: 0 }], ['中等效应', { effect: 0.4 }]],
    subject: 'data',
    label: '显著性与功效',
    intro: '逐步增加独立观测，观察零效应与真实效应的分布怎样分开。',
    courseId: 'data-experiment-design',
    chapterId: 'data-experiment-design-power-curve',
    fields: [
      ['sampleSize', '目标样本数', 10, 100, 5, 50, '条'],
      ['effect', '效应 δ/σ', 0, 1, 0.05, 0.4, ''],
    ],
    select: ['alpha', '显著性水平', [['0.01', '1%'], ['0.05', '5%'], ['0.10', '10%']], '0.05'],
    formula: '功效 = 1−Φ(z₁₋α − (δ/σ)√n)',
    assumption: '已知总体标准差的独立正态观测，采用一样本上尾 z 检验。每一步增加 5 条设计样本，从 5 条算到目标样本数。阴影是理论尾面积。',
    guide: '固定 α 和真实效应，把样本数从 25 增到 100。哪条曲线移动？真实效应为零时，两个尾面积有什么关系？',
    metrics: [['sampleSize', '当前样本数', '条'], ['falseAlarm', '假阳性率 α', '%'], ['power', '检验功效', '%']],
  },
  rankingMetrics: {
    presets: [['读排序 A', { scheme: 'a' }], ['读排序 B', { scheme: 'b' }]],
    subject: 'data',
    label: 'Top-K 排序评估',
    intro: '逐个揭示排序位置，在同一候选集比较查准率、召回率和折扣增益。',
    courseId: 'data-recommendation',
    chapterId: 'data-recommendation-graded-ranking',
    fields: [['limit', '最多展示 K 项', 1, 8, 1, 5, '项']],
    select: ['scheme', '查看哪组的读数', [['a', '排序 A'], ['b', '排序 B']], 'a'],
    formula: 'P@k=命中/k，R@k=命中/3，NDCG@k=DCG@k/IDCG@k',
    assumption: '两个排序包含同一组八条候选，其中三条相关，等级为 3、2、1。时间轴逐步纳入一位。NDCG 使用同一评价集合的理想顺序和指数增益。',
    guide: '逐步加入第 1 至 K 位。找出两个排序命中数相同而 NDCG 不同的位置，解释前排高相关项的作用。',
    metrics: [['precision', '当前查准率', '%'], ['recall', '当前召回率', '%'], ['ndcg', '当前 NDCG', '']],
  },
};

function limit(value, minimum, maximum, fallback) {
  const number = Number(value);
  return value != null && Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
}

// Normal density and a polynomial approximation of its upper tail.
const density = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function upperTail(z) {
  if (z === 0) return 0.5;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const coefficient = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const positiveTail = density(z) * coefficient;
  return z < 0 ? 1 - positiveTail : positiveTail;
}

function designPower(parameters, frame = 0) {
  const target = Math.round(limit(parameters.sampleSize, 10, 100, 50) / 5) * 5;
  const effect = limit(parameters.effect, 0, 1, 0.4);
  const alpha = Object.hasOwn(thresholds, parameters.alpha) ? parameters.alpha : '0.05';
  const cutoff = thresholds[alpha];
  const totalSteps = target / 5 - 1;
  const step = Math.round(limit(frame, 0, totalSteps, 0));
  const sampleSize = 5 + step * 5;
  const shift = effect * Math.sqrt(sampleSize);
  const falseAlarm = Number(alpha);
  const power = effect === 0 ? falseAlarm : upperTail(cutoff - shift);
  return { sampleSize, target, effect, cutoff, shift, falseAlarm, power, step, totalSteps };
}

function dcg(order, count) {
  return order.slice(0, count).reduce((sum, id, i) => sum + (2 ** grade[id] - 1) / Math.log2(i + 2), 0);
}

function rankingMetrics(parameters, frame = 0) {
  const totalSteps = Math.round(limit(parameters.limit, 1, ideal.length, 5));
  const step = Math.round(limit(frame, 0, totalSteps, 0));
  const scheme = Object.hasOwn(rankings, parameters.scheme) ? parameters.scheme : 'a';
  const hits = rankings[scheme].slice(0, step).filter(id => grade[id] > 0).length;
  return {
    scheme, hits, step, totalSteps,
    precision: step ? hits / step : null,
    recall: hits / countRelevant,
    ndcg: step ? dcg(rankings[scheme], step) / dcg(ideal, step) : null,
  };
}

export const dataExpansionModels = { designPower, rankingMetrics };

function designPowerPlot(_parameters, result) {
  const { shift, cutoff, sampleSize, falseAlarm, power } = result;
  const min = -4;
  const max = Math.max(5, Math.ceil(shift) + 4);
  const x = z => 56 + (z - min) * 544 / (max - min);
  const y = value => 238 - value * 390;
  function points(mean, from = min) {
    return Array.from({ length: 97 }, (_, index) => {
      const z = from + (max - from) * index / 96;
      return x(z).toFixed(2) + ',' + y(density(z - mean)).toFixed(2);
    }).join(' ');
  }
  const grid = Array.from({ length: max - min + 1 }, (_, i) => i + min)
    .filter(z => (max <= 7 || z % 2 === 0))
    .map(z => '<path d="M'+x(z)+' 72V238" stroke="#d4e3db" stroke-dasharray="3 5"/><text x="'+x(z)+'" y="261" text-anchor="middle">'+z+'</text>').join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 300" role="img" aria-label="样本量 '
    + sampleSize + '，假阳性率 '+(100*falseAlarm)+'%，功效 '+(100*power).toFixed(1)+'%">'
    + '<title>零效应、真实效应与上尾拒绝区</title>'
    + '<g fill="#365750" font-size="16"><text x="56" y="29">Z 的概率密度</text>'
    + '<path d="M212 23h24" stroke="#315d53" stroke-width="3"/><text x="245" y="29">零效应</text>'
    + '<path d="M348 23h24" stroke="#318b81" stroke-width="3"/><text x="381" y="29">真实效应</text>'
    + '<rect x="510" y="15" width="18" height="16" rx="3" fill="#70bca6" opacity=".6"/><text x="536" y="29">功效</text>'
    + grid + '<path d="M56 72V238H604" stroke="#78968a" stroke-width="1.5" fill="none"/>'
    + '<path d="M51 82H56" stroke="#78968a"/><text x="43" y="88" text-anchor="end">0.4</text>'
    + '<polygon points="'+x(cutoff)+',238 '+points(shift,cutoff)+' '+x(max)+',238" fill="#70bca6" opacity=".45"/>'
    + '<polygon points="'+x(cutoff)+',238 '+points(0,cutoff)+' '+x(max)+',238" fill="#456c62" opacity=".48"/>'
    + '<polyline points="'+points(0)+'" stroke="#315d53" stroke-width="3" fill="none"/>'
    + '<polyline points="'+points(shift)+'" stroke="#318b81" stroke-width="3" fill="none"/>'
    + '<path d="M'+x(cutoff)+' 72V238" stroke="#455f57" stroke-width="2" stroke-dasharray="7 4"/>'
    + '<text x="'+(x(cutoff)+9)+'" y="65">拒绝阈值 '+cutoff.toFixed(2)+'</text>'
    + '<text x="328" y="289" text-anchor="middle">标准化统计量 Z</text></g></svg>';
}

function rankingPlot(_parameters, result) {
  const left = 123;
  const tile = 49;
  const gap = 12;
  const rows = Object.entries(rankings).map(([scheme, order], row) => {
    const y = 87 + row * 88;
    const selected = result.scheme === scheme;
    const cells = order.map((id, index) => {
      const x = left + index * (tile + gap);
      const active = index < result.step;
      const inLimit = index < result.totalSteps;
      const fill = active && grade[id] ? '#2d7469' : inLimit ? '#e1ede6' : '#efefeb';
      const ink = active && grade[id] ? '#fff' : '#365750';
      return '<g fill="'+ink+'" text-anchor="middle"><rect x="'+x+'" y="'+y+'" width="'+tile+'" height="60" rx="7" fill="'+fill+'" stroke="'+(active ? '#568f83' : '#c9d7ce')+'"/>'
        + '<text x="'+(x+tile/2)+'" y="'+(y+24)+'" font-size="18" font-weight="650">'+id+'</text>'
        + '<text x="'+(x+tile/2)+'" y="'+(y+46)+'" font-size="15">级 '+grade[id]+'</text></g>';
    }).join('');
    return '<text x="25" y="'+(y+36)+'" font-size="19" font-weight="'+(selected?'700':'450')+'" fill="#365750">排序 '+scheme.toUpperCase()+'</text>'+cells;
  }).join('');
  const ranks = ideal.map((_, i) => '<text x="'+(left+i*(tile+gap)+tile/2)+'" y="72" text-anchor="middle">'+(i+1)+'</text>').join('');
  const end = left + (result.totalSteps-1)*(tile+gap) + tile;
  const gradeList = Object.entries(rankings).map(([scheme, ids])=>scheme.toUpperCase()+' 的等级为 '+ids.map(id=>grade[id]).join('、')).join('。');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 300" role="img" aria-label="已纳入 '+result.step+' 位，目标前 '+result.totalSteps+' 位。'+gradeList+'">'
    + '<title>同一候选集合的两种排序</title><g fill="#365750" font-size="16">'
    + '<path d="M'+left+' 48V39H'+end+'V48" stroke="#438b7e" stroke-width="2" fill="none"/>'
    + '<text x="'+((left+end)/2)+'" y="31" text-anchor="middle">目标前 '+result.totalSteps+' 位</text>'
    + ranks+rows+'<rect x="124" y="260" width="16" height="16" rx="3" fill="#2d7469"/><text x="148" y="274">已纳入且相关</text>'
    + '<rect x="296" y="260" width="16" height="16" rx="3" fill="#efefeb" stroke="#c9d7ce"/><text x="320" y="274">超出 K</text>'
    + '<text x="595" y="274" text-anchor="end">已纳入 '+result.step+' 位</text></g></svg>';
}

export const dataExpansionVisuals = { designPower: designPowerPlot, rankingMetrics: rankingPlot };
