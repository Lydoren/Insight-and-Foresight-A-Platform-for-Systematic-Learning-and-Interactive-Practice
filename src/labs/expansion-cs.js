const recordsPerPage = 8;
const entriesPerLeaf = 24;
const navigationPages = 2;
const reductionInput = [2, 4, 1, 3, 5, 2, 4, 1, 6, 2, 3, 7, 1, 2, 4, 5];

export const csExpansionDefinitions = {
  queryPlan: {
    presets: [['命中集中', { distribution: 'clustered' }], ['命中分散', { distribution: 'scattered' }]],
    subject: 'cs',
    label: '索引扫描与全表扫描',
    intro: '比较相同查询的两条读取路径，观察命中位置如何改变回表页数。',
    courseId: 'cs-db-internals',
    chapterId: 'cs-db-internals-index-selectivity',
    fields: [
      ['pages', '表页数', 8, 64, 8, 32, '页'],
      ['selectivity', '命中比例', 0, 100, 5, 15, '%'],
    ],
    select: ['distribution', '命中位置', [['clustered', '连续聚集'], ['scattered', '分散到各页']], 'clustered'],
    formula: '全表读页 = 表页数。索引读页 = 2 个导航页 + 叶页数 + 不同命中数据页数。',
    assumption: '每数据页 8 条记录，按比例四舍五入得到命中条数。非覆盖索引的匹配项从叶页边界开始紧密排列，每叶页可装 24 项，零命中仍读 1 个叶页确认。聚集从首个数据页连续填入命中，分散按固定顺序尽量轮流覆盖不同页。冷缓存且每页读一次，图中步数表示模型读页次数，不表示真实耗时。',
    guide: '先预测同一选择率下两种分布的读页数，再切换分布并逐步播放。把命中比例调至 0% 和 100%，检查哪条路径读页较少以及为什么。',
    metrics: [['matches', '命中记录', '条'], ['scanRead', '全表已读', '页'], ['indexRead', '索引已读', '页'], ['dataPageCount', '索引需回表', '页']],
  },
  parallelReduction: {
    presets: [['单工人', { workers: 1 }], ['四名工人', { workers: 4 }], ['七项与两名工人', { exponent: 3, workers: 2, sizeMode: 'odd' }]],
    subject: 'cs',
    label: '并行树归约',
    intro: '逐轮合并相邻数值，观察落单项如何进入下一层，以及工人数怎样改变空闲槽。',
    courseId: 'cs-parallel',
    chapterId: 'cs-parallel-tree-reduction',
    fields: [
      ['exponent', '输入规模指数 k', 2, 4, 1, 3, ''],
      ['workers', '并行工人数', 1, 8, 1, 2, '个'],
    ],
    select: ['sizeMode', '输入长度', [['power', '完整输入（2ᵏ 项）'], ['odd', '少一项（2ᵏ−1 项）']], 'power'],
    formula: '对 n≥1，W=n−1，S=⌈log₂n⌉。总轮数 = Σ⌈该层对子数/P⌉，空闲槽 = 已过轮数×P−已完成加法数。',
    assumption: '每层从左至右两两相加，若落单就原值传入下一层。每个工人在一轮最多做一次加法，末项传递计为零次加法，整层完成才进入下一层。模型省略输入输出、通信和调度开销。',
    guide: '先用两名工人对照八项与七项，追踪橙色虚线传递的末项。保持七项并改成四名工人，比较轮数、已完成加法和累计空闲槽。',
    metrics: [['work', '总加法数', '次'], ['span', '关键路径', '层'], ['computed', '已完成加法', '次'], ['totalSteps', '排程轮数', '轮'], ['idleSlots', '累计空闲槽', '个']],
  },
};

function boundedInteger(value, min, max, fallback) {
  const number = value == null || value === '' ? NaN : Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

function queryPlan(parameters = {}, frame = 0) {
  const pages = 8 * Math.round(boundedInteger(parameters.pages, 8, 64, 32) / 8);
  const selectivity = boundedInteger(parameters.selectivity, 0, 100, 15);
  const matches = Math.round(pages * recordsPerPage * selectivity / 100);
  const distribution = parameters.distribution === 'scattered' ? 'scattered' : 'clustered';
  const dataPageCount = distribution === 'scattered' ? Math.min(pages, matches) : Math.ceil(matches / recordsPerPage);
  const stride = pages / 2 + 1;
  const dataPages = Array.from({ length: dataPageCount }, (_, index) =>
    distribution === 'scattered' ? (index * stride) % pages : index);
  const leafPages = Math.max(1, Math.ceil(matches / entriesPerLeaf));
  const indexPages = navigationPages + leafPages;
  const scanCost = pages;
  const indexCost = indexPages + dataPageCount;
  const totalSteps = Math.max(scanCost, indexCost);
  const step = boundedInteger(frame, 0, totalSteps, 0);
  return {
    step, totalSteps, matches, selectivity, distribution, pages, dataPages, dataPageCount,
    leafPages, indexPages, scanCost, indexCost,
    scanRead: Math.min(step, scanCost),
    indexRead: Math.min(step, indexCost),
    tableReadsByIndex: Math.max(0, Math.min(step - indexPages, dataPageCount)),
  };
}

function reductionPlan(values, workers) {
  const levels = [values.slice()];
  const rounds = [];
  while (levels.at(-1).length > 1) {
    const level = levels.length;
    const previous = levels.at(-1);
    const pairCount = Math.floor(previous.length / 2);
    const carryIndex = previous.length % 2 === 1 ? pairCount : null;
    const row = Array.from({ length: pairCount }, (_, index) =>
      previous[2 * index] + previous[2 * index + 1]);
    if (carryIndex !== null) row.push(previous.at(-1));
    levels.push(row);
    for (let first = 0; first < pairCount; first += workers) {
      const count = Math.min(workers, pairCount - first);
      rounds.push({ level, first, count, carryIndex: first + count === pairCount ? carryIndex : null });
    }
  }
  return {
    levels, rounds,
    work: Math.max(0, values.length - 1),
    span: levels.length - 1,
    sum: levels.at(-1)[0] ?? 0,
  };
}

function parallelReduction(parameters = {}, frame = 0) {
  const exponent = boundedInteger(parameters.exponent, 2, 4, 3);
  const workers = boundedInteger(parameters.workers, 1, 8, 2);
  const input = reductionInput.slice(0, 2 ** exponent - (parameters.sizeMode === 'odd' ? 1 : 0));
  const { levels, rounds, work, span, sum } = reductionPlan(input, workers);
  const totalSteps = rounds.length;
  const step = boundedInteger(frame, 0, totalSteps, 0);
  const visibleCounts = [input.length, ...Array(span).fill(0)];
  let computed = 0;
  for (const round of rounds.slice(0, step)) {
    visibleCounts[round.level] += round.count + (round.carryIndex === null ? 0 : 1);
    computed += round.count;
  }
  return {
    step, totalSteps, levels, workers, visibleCounts, computed, work, span, sum,
    activeRound: rounds[step - 1] ?? null,
    idleSlots: step * workers - computed,
  };
}

export const csExpansionModels = { queryPlan, parallelReduction };

function plot(label, content) {
  return '<svg viewBox="0 0 640 300" class="advanced-svg expansion-lab-plot" role="img" aria-label="' + label + '">'
    + '<rect width="640" height="300" rx="12" fill="#f8f9f7"/>'
    + '<g fill="#22394e" font-family="system-ui,sans-serif" font-size="17">' + content + '</g></svg>';
}

function queryVisual(_parameters, result) {
  const matchedPages = new Set(result.dataPages);
  const indexedPages = new Set(result.dataPages.slice(0, result.tableReadsByIndex));
  const shownPages = [0, 1, 2, null, result.pages - 1];
  const stack = shownPages.map((page, index) => {
    const y = 60 + index * 34;
    if (page === null) {
      return '<rect x="41" y="' + y + '" width="138" height="34" fill="#edf2f8" stroke="#7b98b8"/>'
        + '<text x="110" y="' + (y + 23) + '" text-anchor="middle">⋮</text>';
    }
    const wasRead = page < result.scanRead;
    const indexRead = indexedPages.has(page);
    const fill = indexRead ? '#2f65a0' : wasRead ? '#c9def3' : '#edf2f8';
    const mark = matchedPages.has(page)
      ? '<circle cx="160" cy="' + (y + 17) + '" r="4" fill="' + (indexRead ? '#fff' : '#245990') + '"/>'
      : '';
    return '<rect x="41" y="' + y + '" width="138" height="34" fill="' + fill + '" stroke="#7b98b8"/>'
      + '<text x="110" y="' + (y + 23) + '" text-anchor="middle"' + (indexRead ? ' fill="#fff"' : '') + '>页 ' + (page + 1) + '</text>' + mark;
  }).join('');

  const scale = 283 / Math.max(result.scanCost, result.indexCost);
  const bar = (label, current, total, y, color) =>
    '<text x="229" y="' + (y - 12) + '" font-weight="650">' + label + '</text>'
    + '<rect x="229" y="' + y + '" width="' + (total * scale) + '" height="28" rx="3" fill="#d9e5f4"/>'
    + '<rect x="229" y="' + y + '" width="' + (current * scale) + '" height="28" rx="3" fill="' + color + '"/>'
    + '<text x="614" y="' + (y + 21) + '" text-anchor="end">' + current + ' / ' + total + ' 页</text>';

  return plot('数据表 ' + result.pages + ' 页。全表扫描已读 ' + result.scanRead + '，共 ' + result.scanCost
    + ' 页；索引扫描已读 ' + result.indexRead + '，共 ' + result.indexCost + ' 页。'
    + '索引需要回读 ' + result.dataPageCount + ' 个不同数据页。',
    '<text x="41" y="38" font-weight="650">数据页（' + result.pages + ' 页）</text>' + stack
    + bar('全表扫描', result.scanRead, result.scanCost, 97, '#719dd1')
    + bar('索引扫描', result.indexRead, result.indexCost, 178, '#2f65a0')
    + '<text x="229" y="241" font-size="16">导航 2 · 叶页 ' + result.leafPages + ' · 回表 ' + result.dataPageCount + '</text>'
    + '<circle cx="47" cy="264" r="4" fill="#245990"/><text x="60" y="270" font-size="15">有命中记录</text>'
    + '<text x="229" y="269" font-size="15">实色表示已读页，浅色表示预计总量</text>');
}

export function reductionFrameStatus(result) {
  const { activeRound } = result;
  if (!activeRound) return '等待第一轮计算';
  const carried = activeRound.carryIndex !== null
    ? ' · 传递 ' + result.levels[activeRound.level][activeRound.carryIndex] : '';
  return '相加 ' + activeRound.count + ' 对 · 空闲 ' + (result.workers - activeRound.count) + ' 个'
    + carried + (result.step === result.totalSteps ? ' · 和 ' + result.sum : '');
}

function reductionVisual(_parameters, result) {
  const x = (level, index) => 69 + (index + 0.5) * 544 / result.levels[level].length;
  const y = level => 41 + level * (207 / result.span);
  const wasComputed = (level, index) => index < result.visibleCounts[level];
  const isActive = (level, index) => result.activeRound?.level === level
    && index >= result.activeRound.first && index < result.activeRound.first + result.activeRound.count;
  const lines = [];
  const nodes = [];
  for (const [level, row] of result.levels.entries()) {
    const width = row.length > 8 ? 25 : row.length > 4 ? 41 : 62;
    nodes.push('<text x="14" y="' + (y(level) + 5) + '" font-size="15">'
      + (level === 0 ? '输入' : '第 ' + level + ' 层') + '</text>');
    for (const [index, value] of row.entries()) {
      const cx = x(level, index);
      const cy = y(level);
      const ready = wasComputed(level, index);
      const active = isActive(level, index);
      const childCount = level > 0 ? Math.min(2, result.levels[level - 1].length - 2 * index) : 0;
      const carry = childCount === 1;
      const carryActive = carry && result.activeRound?.level === level && result.activeRound.carryIndex === index;
      if (level > 0) {
        for (let child = 2 * index; child < 2 * index + childCount; child++) {
          const stroke = carry ? (ready ? '#b45309' : '#cbb69b') : (ready ? '#416f9f' : '#a4b7ca');
          lines.push('<path d="M' + x(level - 1, child) + ' ' + (y(level - 1) + 13)
            + ' L' + cx + ' ' + (cy - 13) + '" fill="none" stroke="' + stroke
            + '" stroke-width="' + (active || carryActive ? 2.8 : 1.4) + '"'
            + (carry ? ' stroke-dasharray="5 4"' : '') + '/>');
        }
      }
      const fill = carryActive ? '#9a420b' : active ? '#2f65a0' : ready && carry ? '#ffedd1' : ready ? '#dceafa' : '#f7f9fb';
      const border = ready && carry ? '#b45309' : ready ? '#4676a6' : '#a4b7ca';
      nodes.push('<rect x="' + (cx - width / 2) + '" y="' + (cy - 13) + '" width="' + width
        + '" height="26" rx="5" fill="' + fill + '" stroke="' + border + '"/>'
        + '<text x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" font-size="16"'
        + (active || carryActive ? ' fill="#fff"' : '') + '>' + (ready ? value : '·') + '</text>');
    }
  }

  const status = reductionFrameStatus(result);
  return plot('并行树归约第 ' + result.step + ' 轮，共 ' + result.totalSteps + ' 轮。已完成 ' + result.computed
    + ' 次加法。' + status + '。',
    lines.join('') + nodes.join('')
    + '<g class="reduction-frame-readings"><text x="18" y="284" font-weight="650">第 ' + result.step + ' / ' + result.totalSteps + ' 轮</text>'
    + '<text x="618" y="284" text-anchor="end">' + status + '</text></g>');
}

export const csExpansionVisuals = { queryPlan: queryVisual, parallelReduction: reductionVisual };
