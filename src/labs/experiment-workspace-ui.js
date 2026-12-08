import { esc, icon } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { extensionDefinitions } from './extension-config.js';
import { compareExperimentReading, currentExperimentReading } from './experiment-evidence.js';

const metricsByLab = {
  derivative: [['secantSlope', '割线斜率'], ['tangentSlope', '切线斜率'], ['slopeError', '斜率误差']],
  vector: [['sum', '合向量'], ['magnitude', '合向量长度']],
  function: [['vertex', '顶点'], ['yIntercept', '纵截距']],
  matrix: [['determinant', '行列式'], ['area', '变换后面积']],
  binary: [['comparisons', '比较次数'], ['low', '左边界'], ['mid', '中点'], ['high', '右边界']],
  sort: [['comparisons', '比较次数'], ['swaps', '交换次数'], ['array', '当前数组']],
  motion: [['position', '当前位置', 'm'], ['velocity', '当前速度', 'm/s']],
  pendulum: [['period', '近似周期', 's'], ['angleDegrees', '近似摆角', '°']],
  circuit: [['equivalentResistance', '等效电阻', 'Ω'], ['totalCurrent', '总电流', 'A'], ['branchCurrents', '支路电流', 'A']],
  regression: [['slope', '斜率'], ['intercept', '截距'], ['rSquared', 'R²'], ['sumSquaredError', '残差平方和']],
  sampling: [['count', '观测数量'], ['mean', '样本均值'], ['sampleStdDev', '样本标准差'], ['populationStdDev', '总体口径标准差']],
};
const parameterNames = {
  a: 'a', b: 'b', c: 'c', d: 'd', h: 'Δx', ux: 'u 的横分量', uy: 'u 的纵分量',
  vx: 'v 的横分量', vy: 'v 的纵分量', array: '输入数组', target: '目标值', algorithm: '排序方法',
  initialVelocity: '初速度', acceleration: '加速度', time: '读数时刻', fraction: '时间比例', step: '算法步',
  length: '摆长', amplitudeDegrees: '初始摆角', resistance1: '电阻 R₁', resistance2: '电阻 R₂',
  voltage: '电源电压', connection: '电路连接方式', method: '计算方法', samples: '已应用的观测数据',
};
const formatter = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 6, useGrouping: false });

const control = (action, label, extra = '') =>
  '<button type="button" data-exp-evidence="' + action + '"' + extra + '>' + label + '</button>';

export function experimentEvidencePanel() {
  return '<section class="exp-evidence" aria-labelledby="exp-evidence-start"><div class="exp-evidence-top">'
    + '<h2 id="exp-evidence-start" tabindex="-1">' + icon('flask') + '预测与核对</h2>'
    + '<p>记下预测并记录 A。改动一个条件，再记录 B，比较读数差值。</p></div>'
    + '<div class="exp-evidence-form"><label for="exp-prediction">我的预测</label>'
    + '<textarea id="exp-prediction" data-exp-prediction maxlength="400" rows="2" placeholder="我只改变……，预计……会变为……"></textarea>'
    + '<div class="exp-evidence-actions">' + control('a', '记录读数 A') + control('b', '记录读数 B')
    + control('download', icon('download') + '导出对照', ' disabled')
    + control('clear', '清空对照', ' class="text-link" disabled') + '</div></div>'
    + '<p class="exp-evidence-status" role="status"></p><div data-exp-comparison></div></section>';
}

function format(value, unit = '', difference = false) {
  if (value == null) return '—';
  if (typeof value === 'number') {
    const displayed = unit === '%' ? value * 100 : value;
    const absolute = Math.abs(displayed);
    const display = absolute >= 1e7 || (absolute > 0 && absolute < 1e-4) ? displayed.toExponential(4) : formatter.format(displayed);
    return (difference && value > 0 ? '+' : '') + display
      + (unit === '%' ? (difference ? ' 个百分点' : '%') : unit ? ' ' + unit : '');
  }
  if (Array.isArray(value)) return value.map(part => format(part, unit)).join(' · ');
  return String(value);
}

function comparisonMarkup(type, a, b) {
  const config = extensionDefinitions[type];
  const { changed, frameKey, frameA, frameB, rows } = compareExperimentReading(a, b, config?.metrics ?? metricsByLab[type]);
  const fields = new Map([...(config?.fields ?? []), ...(config?.select ? [config.select] : [])]);
  const label = key => fields.get(key) ?? parameterNames[key] ?? key;
  const condition = changed.length ? '改动条件 · ' + changed.map(label).join('、') : '实验条件相同';
  const frame = frameKey ? ' · ' + (frameA === frameB ? '同一' : '不同') + (frameKey === 'step' ? '算法步' : '读数时刻') : '';
  const hint = frameA !== frameB ? '两次读数的时刻或步骤不同。回到同一位置再记录，有助于单独判断条件的影响。'
    : changed.length > 1 ? '这两次改变了多个条件。控制其他条件后再比较，可以判断单项因素的影响。'
    : changed.length === 1 ? '只记录到一项条件变化。核对观察值是否符合你的预测。'
    : '可以再改变一个条件，看看哪些读数随之改变。';
  return '<p class="exp-evidence-conditions"><strong>' + esc(condition + frame) + '</strong>。' + esc(hint) + '</p>'
    + '<div class="exp-evidence-table"><table><caption class="sr-only">两次实验读数对照</caption><thead><tr>'
    + '<th scope="col">指标</th><th scope="col">A</th><th scope="col">B</th><th scope="col">B − A</th></tr></thead><tbody>'
    + rows.map(({ label, unit, before, after, delta }) => '<tr><th scope="row">' + esc(label) + '</th><td>'
      + esc(format(before, unit)) + '</td><td>' + esc(format(after, unit)) + '</td><td>'
      + esc(format(delta, unit, true)) + '</td></tr>').join('') + '</tbody></table></div>';
}

export function mountExperimentWorkspace(root) {
  const type = root.dataset.lab;
  const input = root.querySelector('[data-exp-prediction]');
  const comparison = root.querySelector('[data-exp-comparison]');
  const status = root.querySelector('.exp-evidence-status');
  const empty = () => ({ version: 1, type, prediction: '', a: null, b: null });
  const savedKey = 'shiji:lab-comparison:v1:' + type;
  let draft = empty();

  const validRecord = record => record && record.type === type
    && typeof record.parameters === 'object' && record.parameters !== null
    && typeof record.result === 'object' && record.result !== null;

  const remember = () => {
    try {
      localStorage.setItem(savedKey, JSON.stringify(draft));
      return true;
    } catch {
      return false;
    }
  };

  const renderComparison = () => {
    if (!comparison) return;
    root.querySelector('[data-exp-evidence="download"]').disabled = !draft.a || !draft.b;
    root.querySelector('[data-exp-evidence="clear"]').disabled = !draft.a && !draft.b && !draft.prediction;
    comparison.innerHTML = draft.a && draft.b ? comparisonMarkup(type, draft.a, draft.b)
      : draft.a ? '<p>已记录 A。改变一个条件后记录 B。</p>' : '';
  };

  if (input) {
    try {
      const stored = JSON.parse(localStorage.getItem(savedKey));
      if (stored?.version === 1 && stored.type === type) {
        draft = { ...draft, prediction: typeof stored.prediction === 'string' ? stored.prediction.slice(0, 400) : '' };
        if (validRecord(stored.a)) draft.a = stored.a;
        if (draft.a && validRecord(stored.b)) draft.b = stored.b;
      }
    } catch {
      // The analysis remains usable if browser storage is disabled.
    }
    input.value = draft.prediction;
    renderComparison();
  }

  const editPrediction = event => {
    if (event.target !== input) return;
    draft.prediction = input.value;
    if (!remember()) status.textContent = '浏览器无法保存草稿，可在记录两次读数后导出对照。';
    root.querySelector('[data-exp-evidence="clear"]').disabled = !draft.a && !draft.prediction;
  };

  const destinations = {
    directory: '.exp-directory :is(select,input)',
    courses: '#exp-workspace-related', evidence: '#exp-evidence-start',
  };
  const click = event => {
    const jump = event.target.closest('[data-exp-jump]')?.dataset.expJump;
    if (jump && destinations[jump]) {
      const destination = [...root.querySelectorAll(destinations[jump])].find(node => node.getClientRects().length);
      destination?.focus({ preventScroll: true });
      destination?.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    const action = event.target.closest('[data-exp-evidence]')?.dataset.expEvidence;
    if (!input || !action) return;

    if (action === 'download') {
      status.textContent = downloadText(type + '-experiment-comparison.json',
        JSON.stringify({ ...draft, experiment: '#/experiments/' + type }, null, 2), 'application/json')
        ? '已导出预测、参数与两次模型读数。' : '浏览器无法下载，请重试。';
      return;
    }
    if (action === 'clear') {
      draft = empty();
      input.value = '';
      status.textContent = remember() ? '已清空本实验的对照。' : '已清空当前页面的对照。';
      renderComparison();
      return;
    }
    if (action === 'b' && !draft.a) {
      status.textContent = '请先记录读数 A。';
      return;
    }
    const reading = currentExperimentReading(root.querySelector('#simulation-host'));
    if (!reading) {
      status.textContent = '当前输入尚未应用。请先应用数据，再记录读数。';
      return;
    }
    if (action === 'a') draft.b = null;
    draft[action] = { ...reading, recordedAt: new Date().toISOString() };
    const saved = remember();
    status.textContent = '已记录读数 ' + action.toUpperCase() + (saved ? '。' : '。浏览器无法保留草稿，请导出备份。');
    renderComparison();
  };

  const current = root.querySelector('.exp-directory-stage[open] .exp-lab-option.active');
  const activeStage = current?.closest('.exp-directory-items');
  if (activeStage?.clientHeight) {
    const offset = current.getBoundingClientRect().top - activeStage.getBoundingClientRect().top;
    activeStage.scrollTop = Math.max(0, offset - activeStage.clientHeight / 2);
  }
  root.addEventListener('input', editPrediction);
  root.addEventListener('click', click);
  return () => {
    root.removeEventListener('input', editPrediction);
    root.removeEventListener('click', click);
  };
}
