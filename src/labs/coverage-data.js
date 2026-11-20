const ordinary = [0, 2, 5, 8, 12, 16, 20, 23, 20, 15, 10, 7, 4, 2, 1, 0, 0, 0, 0, 0];
const review = [0, 0, 0, 0, 1, 2, 3, 4, 6, 9, 13, 17, 21, 20, 16, 11, 7, 4, 2, 1];
const sum = values => values.reduce((total, count) => total + count, 0);
const total = sum(ordinary) + sum(review);

export const coverageDataDefinitions = {
  reviewThreshold: {
    subject: 'data',
    label: '工单复核阈值与队列容量',
    intro: '调节入队阈值，核对人工队列是否超容量，以及会漏掉哪些应复核工单。',
    courseId: 'data-logistic',
    chapterId: 'data-logistic-queue-classifier',
    instrument: true,
    frameInterval: 80,
    fields: [
      ['threshold', '起始入队阈值', 0, 100, 5, 50, '分'],
      ['capacity', '复核容量', 20, total, 1, 110, '条'],
      ['missCost', '漏检成本', 1, 12, 1, 5, '单位'],
    ],
    presets: [
      ['优先召回', { threshold: 35, capacity: 170, missCost: 8 }],
      ['人力紧张', { threshold: 70, capacity: 55, missCost: 5 }],
    ],
    formula: '入队量 = 真阳性 + 假阳性。总成本 = 入队量 + 漏检条数 × 漏检成本。',
    assumption: '图中的分数和人工真值来自固定合成样本。各分箱左端包含、右端不包含，最高箱右端也不包含 100。阈值只能落在分箱边界，因此可按箱精确统计。分数无须等于真实概率。',
    guide: '按下播放扫描阈值。先找出不会超过人力容量的最低阈值，固定读数，再提高阈值观察漏检成本。最后比较所有可执行阈值的总成本。',
    metrics: [
      ['threshold', '当前阈值', '分'],
      ['queue', '实际入队量', '条'],
      ['overflow', '超过容量', '条'],
      ['missed', '漏检', '条'],
      ['cost', '总成本', '单位'],
    ],
  },
};

function bounded(value, fallback, minimum, maximum) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.round(value))) : fallback;
}

function reviewThreshold(parameters = {}, frame = 0) {
  const baselineBin = bounded(parameters.threshold / 5, 10, 0, 20);
  const totalSteps = Math.max(1, 20 - baselineBin);
  const step = bounded(frame, 0, 0, totalSteps);
  const capacity = bounded(parameters.capacity, 110, 20, total);
  const missCost = bounded(parameters.missCost, 5, 1, 12);
  const bin = Math.min(20, baselineBin + step);
  const threshold = bin * 5;
  const missed = sum(review.slice(0, bin));
  const queue = sum(ordinary.slice(bin)) + sum(review.slice(bin));
  return {
    step, totalSteps, threshold, queue, overflow: Math.max(0, queue - capacity), missed,
    cost: queue + missed * missCost, capacity,
  };
}

export const coverageDataModels = { reviewThreshold };

const xAt = index => 60 + 27 * index;
const baseY = 289;
let instance = 0;
function drawThreshold(_parameters, result) {
  const id = 'review-plot-' + ++instance;
  const thresholdX = xAt(result.threshold / 5);
  const bars = [ordinary, review].map((bins, group) => bins.map((count, index) => {
    const height = count * 9;
    const x = xAt(index) + 2 + group * 12;
    return `<rect x="${x}" y="${baseY - height}" width="11" height="${height}" rx="1" fill="url(#${id}-${group})"/>`;
  }).join('')).join('');
  const ticks = [0, 20, 40, 60, 80, 100].map(score => `<text x="${xAt(score / 5)}" y="319" text-anchor="middle">${score}</text>`).join('');
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 650 352" role="img"
    aria-label="工单分数分布。阈值 ${result.threshold} 分，入队 ${result.queue} 条，漏检 ${result.missed} 条。">
    <defs>
      <linearGradient id="${id}-wash" x1="0" y1="0" x2=".7" y2="1">
        <stop stop-color="#f5fbf4"/><stop offset="1" stop-color="#d8eee6"/>
      </linearGradient>
      <linearGradient id="${id}-0" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#3f9e91"/><stop offset="1" stop-color="#146d69"/>
      </linearGradient>
      <linearGradient id="${id}-1" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#eebc56"/><stop offset="1" stop-color="#ba721d"/>
      </linearGradient>
      <pattern id="${id}-grid" width="27" height="27" patternUnits="userSpaceOnUse">
        <path d="M27 0H0V27" fill="none" stroke="#629e96" stroke-opacity=".26" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="650" height="352" fill="url(#${id}-wash)"/>
    <rect x="60" y="58" width="540" height="231" fill="url(#${id}-grid)"/>
    <rect x="${thresholdX}" y="58" width="${600 - thresholdX}" height="231" fill="#d5bd5d" opacity=".23"/>
    ${bars}
    <path d="M60 58V289H600" fill="none" stroke="#2c655b" stroke-width="1.8"/>
    <line x1="${thresholdX}" y1="58" x2="${thresholdX}" y2="289" stroke="#214d35" stroke-width="3.3"/>
    <circle cx="${thresholdX}" cy="93" r="7" fill="#fafcf2" stroke="#214d35" stroke-width="3"/>
    <g fill="#214d42" font-size="15">
      <text x="60" y="41">分数分布</text>
      <circle cx="387" cy="36" r="5" fill="#146d69"/><text x="400" y="41">普通工单</text>
      <circle cx="501" cy="36" r="5" fill="#ba721d"/><text x="514" y="41">应复核工单</text>
      ${ticks}
    </g>
  </svg>`;
}

export const coverageDataVisuals = { reviewThreshold: drawThreshold };
