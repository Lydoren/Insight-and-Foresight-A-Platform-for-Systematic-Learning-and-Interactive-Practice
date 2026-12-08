import { icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { pcaCodingHref, pcaPresets, pcaReconstruction, pcaReplayHref } from '../tools/pca-reconstruction.js';
import { bindPlayback, playbackMarkup } from './playback.js';
import { pcaPlot } from './pca-reconstruction-plot.js';

const phases = ['原始', '中心化', '求主轴', '投影', '重建'];
const scenes = [
  ['calibration', '四点校准'],
  ['correlated', '斜向联动'],
  ['isotropic', '等方差'],
];
const rowLimit = 12;
const decimal = (value, places = 2) => Number(value.toFixed(places)).toString();
const pairText = pair => '(' + pair.map(value => decimal(value,3)).join(', ') + ')';
const controlButton = (name, value, label) =>
  '<button type="button" data-pca-' + name + '="' + value + '" aria-pressed="false">' + label + '</button>';

function actionMarkup() {
  return '<div class="pcaw-actions"><a class="pcaw-code" data-pca-code href="'
    + pcaCodingHref(pcaPresets.calibration,0) + '">' + icon('code') + '用这组读数写代码' + icon('arrow') + '</a>'
    + '<button type="button" data-pca-report>' + icon('download') + '下载报告</button></div>'
    + '<p class="pcaw-status" data-pca-report-status role="status"></p>';
}

export function pcaReconstructionPage(back, related) {
  return '<article class="page pcaw-page" data-lab="pca">'
    + '<nav class="pcaw-location" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/research', icon('flask') + '科研与数据实验', 'text-link')
    + '<span aria-hidden="true">›</span><span aria-current="page">主成分重建</span>' + back + '</nav>'
    + '<header class="pcaw-hero"><div class="pcaw-title"><h1>主成分投影与重建</h1>'
    + '<p>冻结训练方向，追踪每一条读数怎样投影与重建。</p></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/pca-shiji-workbench-mobile.webp">'
    + '<img src="assets/pca-shiji-workbench.webp" width="1280" height="427" alt="" fetchpriority="high"></picture>'
    + '<div class="pcaw-hero-actions">' + actionMarkup() + '</div></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function pcaReconstructionThumbnail() {
  return '<img class="pcaw-thumbnail" src="assets/pca-shiji-workbench-mobile.webp" width="130" height="75" alt="" loading="lazy">';
}

function metric(name, label) {
  return '<div><dt>' + label + '</dt><dd><output data-pca-' + name + '>—</output></dd></div>';
}

function workspace(id, embedded, saveEnabled) {
  return '<div class="pcaw-workspace" data-pca-workspace>'
    + (embedded ? '<div class="pcaw-embedded-actions">' + actionMarkup() + '</div>' : '')
    + '<div class="pcaw-toolbar">'
    + '<div class="pcaw-leading"><div class="pcaw-scenes" role="group" aria-label="训练样例">'
    + scenes.map(([key,label]) => controlButton('preset',key,label)).join('') + '</div>'
    + '<button class="pcaw-edit" type="button" data-pca-edit>' + icon('notes') + '编辑读数</button></div>'
    + '<div role="group" aria-label="保留维数">' + controlButton('components',1,'保留一维')
    + controlButton('components',2,'保留二维') + '</div>'
    + '<div role="group" aria-label="协方差分母"><span aria-hidden="true">分母</span>'
    + controlButton('ddof',0,'n') + controlButton('ddof',1,'n−1') + '</div></div>'
    + '<div class="pcaw-layout"><section class="pcaw-board" aria-labelledby="' + id + '-board" data-pca-current="0">'
    + '<h2 id="' + id + '-board">' + icon('chart') + '投影工作台</h2>'
    + '<div class="pcaw-visual"><div class="pcaw-plot" data-pca-chart></div>'
    + '<ul class="pcaw-legend" aria-label="图例">'
    + '<li><span class="pcaw-key sample"></span>训练读数</li>'
    + '<li><span class="pcaw-key probe"></span>新记录</li>'
    + '<li><span class="pcaw-key retained"></span>第一主轴</li>'
    + '<li><span class="pcaw-key second" data-pca-legend-second></span><span data-pca-second-text>第二主轴</span></li>'
    + '<li><span class="pcaw-key rebuilt"></span>重建点</li>'
    + '<li><span class="pcaw-key residual"></span>重建残差</li></ul></div>'
    + '<ol class="pcaw-phases" aria-label="投影步骤">'
    + phases.map((phase,step) => '<li><button type="button" data-pca-phase="' + step + '">' + phase + '</button></li>').join('')
    + '</ol>' + playbackMarkup(id,{ extraSettings:'', settingsLabel:'设置' })
    + '<p class="pcaw-frame" data-pca-frame role="status"></p></section>'
    + '<aside class="pcaw-console" aria-labelledby="' + id + '-console">'
    + '<h2 id="' + id + '-console">' + icon('notes') + '读数控制台</h2>'
    + '<form data-pca-readings novalidate>'
    + '<table><caption>训练读数（x、y 为整数）</caption><thead><tr><th scope="col">序号</th><th scope="col">x</th>'
    + '<th scope="col">y</th><th scope="col"><span class="pcaw-sr">移除</span></th></tr></thead><tbody data-pca-rows></tbody></table>'
    + '<button type="button" data-pca-row-add>' + icon('plus') + '添加训练读数</button>'
    + '<fieldset><legend>新记录（独立评估）</legend><div data-pca-probe></div></fieldset>'
    + '<button class="pcaw-apply" type="submit">应用读数</button><p class="pcaw-edit-status" data-pca-edit-status role="status"></p>'
    + '</form><dl class="pcaw-metrics">'
    + metric('variance','保留方差') + metric('mse','训练均方误差') + metric('probe-error','新记录平方误差')
    + '</dl><dl class="pcaw-matrix" data-pca-statistics></dl></aside></div>'
    + '<section class="pcaw-method"><h3>如何对照读数</h3>'
    + '<p>协方差分母决定方差的数值尺度。训练均方误差始终把每条训练记录的平方残差相加，再除以训练记录数。'
    + '新记录只沿训练得到的主轴投影，实际重建读数要再加回训练均值。</p>'
    + '<div><a class="text-link" data-pca-replay>' + icon('route') + '本步回放</a>'
    + link('#/experiments/pca/classic',icon('wave') + '旧版点云模式','text-link') + '</div></section>'
    + (saveEnabled ? '<section class="pcaw-observation"><label for="' + id + '-note">记录你的观察</label>'
      + '<p>把一维切换为二维，哪部分误差消失了？</p><textarea id="' + id
      + '-note" data-pca-note rows="2" maxlength="800"></textarea>'
      + '<button type="button" data-pca-save>保存实验记录</button><p data-pca-save-status role="status"></p></section>' : '')
    + '</div>';
}

function numberField(value, label) {
  return '<input type="number" inputmode="numeric" min="-30" max="30" step="1" aria-label="' + label
    + '" value="' + (Number.isInteger(value) ? value : '') + '" required>';
}

function phaseText(step, input, result) {
  const {mean,axes,eigenvalues,probe} = result;
  return [
    '场上有 ' + input.points.length + ' 条青色训练记录和一条紫色新记录。只有青色记录参与拟合。',
    '每条记录减去训练均值 ' + pairText(mean) + '，把均值移到原点。',
    eigenvalues[0] === eigenvalues[1] ? '两轴方差相同，实验取 x 轴为第一主轴。'
      : '第一主轴 ' + pairText(axes[0]) + ' 对应最大的方差 ' + decimal(eigenvalues[0],3) + '。',
    '新记录的投影得分为 ' + probe.scores.map(score => decimal(score,3)).join('、') + '。',
    '加回训练均值，新记录重建为 ' + pairText(probe.reconstructed)
      + '，平方误差为 ' + decimal(probe.squaredError,3) + '。',
  ][step];
}

function renderPlot(chart, input, result, step, moved) {
  const positions = new Map();
  if (moved) {
    for (const point of chart.querySelectorAll('[data-pca-point]')) {
      positions.set(point.dataset.pcaPoint,[point.dataset.pcaX,point.dataset.pcaY]);
    }
  }
  chart.innerHTML = pcaPlot(input,result,step);
  if (!positions.size) return;
  for (const point of chart.querySelectorAll('[data-pca-point]')) {
    const previous = positions.get(point.dataset.pcaPoint);
    if (previous) {
      point.animate?.([
        { transform:'translate(' + previous[0] + 'px, ' + previous[1] + 'px)' },
        { transform:'translate(' + point.dataset.pcaX + 'px, ' + point.dataset.pcaY + 'px)' },
      ], { duration:340, easing:'cubic-bezier(.2,.76,.36,1)' });
    }
  }
}

let serial = 0;
export function mountPcaReconstruction(host, { session, onSuspend, onSave } = {}) {
  const original = session?.parameters?.input;
  let result = pcaReconstruction(original);
  let input = structuredClone(result ? original : pcaPresets.calibration);
  result ??= pcaReconstruction(input);
  let step = 0;
  let shownStep;
  let preset = Object.keys(pcaPresets).find(key => {
    const entry = pcaPresets[key];
    return JSON.stringify(entry.points) === JSON.stringify(input.points) && entry.probe.every((value,i)=>value===input.probe[i]);
  });
  let saving = false;
  let disposed = false;
  const page = host.closest('.pcaw-page');
  host.innerHTML = workspace('pcaw-' + (++serial),!page,onSave);
  const root = host.firstElementChild;
  const actions = page ?? root;
  const q = selector => root.querySelector(selector);
  const chart = q('[data-pca-chart]');
  const rows = q('[data-pca-rows]');
  const form = q('[data-pca-readings]');
  const probeFields = q('[data-pca-probe]');
  const formStatus = q('[data-pca-edit-status]');
  const note = q('[data-pca-note]');
  const code = actions.querySelector('[data-pca-code]');
  const report = actions.querySelector('[data-pca-report]');
  const reportStatus = actions.querySelector('[data-pca-report-status]');
  if (note) note.value = session?.observation ?? '';

  function drawRows(points) {
    rows.innerHTML = points.map(([x,y], index) => '<tr data-pca-row><th scope="row">' + (index+1)
      + '</th><td>' + numberField(x,'训练 ' + (index+1) + ' x') + '</td><td>'
      + numberField(y,'训练 ' + (index+1) + ' y') + '</td><td><button type="button" data-pca-row-remove="' + index
      + '" aria-label="移除第 ' + (index+1) + ' 条训练记录"' + (points.length<=2?' disabled':'')
      + '>' + icon('minus') + '</button></td></tr>').join('');
    q('[data-pca-row-add]').disabled = points.length >= rowLimit;
  }

  const readPair = element => [...element.querySelectorAll('input')].map(field=>field.valueAsNumber);
  const readRows = () => [...rows.querySelectorAll('[data-pca-row]')].map(readPair);
  function syncDraft() {
    drawRows(input.points);
    probeFields.innerHTML = '<label>x' + numberField(input.probe[0],'新记录 x') + '</label><label>y'
      + numberField(input.probe[1],'新记录 y') + '</label>';
    formStatus.textContent = '';
  }

  function render(frame) {
    step = frame;
    const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const animate = (shownStep === 0 && step === 1 || shownStep === 1 && step === 0)
      && !media?.matches && !document.body.classList.contains('reduce-motion');
    renderPlot(chart,input,result,step,animate);
    shownStep = step;
    q('[data-pca-current]').dataset.pcaCurrent = String(step);
    for (const button of root.querySelectorAll('[data-pca-phase]')) {
      if (Number(button.dataset.pcaPhase) === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    for (const [key,value] of [['preset',preset],['components',input.components],['ddof',input.ddof]]) {
      for (const button of root.querySelectorAll('[data-pca-' + key + ']')) {
        button.setAttribute('aria-pressed',String(button.getAttribute('data-pca-' + key) === String(value)));
      }
    }
    const axis2 = q('[data-pca-legend-second]');
    axis2.toggleAttribute('data-discarded',input.components===1);
    q('[data-pca-second-text]').textContent = input.components===1 ? '第二主轴（舍去）' : '第二主轴（保留）';
    q('[data-pca-frame]').textContent = phaseText(step,input,result);
    q('[data-pca-variance]').textContent = step < 2 ? '—' : result.varianceRatio === null
      ? '无总方差' : (100 * result.varianceRatio).toFixed(1).replace(/\.0$/u,'') + '%';
    q('[data-pca-mse]').textContent = step === 4 ? result.trainMse.toFixed(2) : '—';
    q('[data-pca-probe-error]').textContent = step === 4 ? result.probe.squaredError.toFixed(2) : '—';
    q('[data-pca-statistics]').innerHTML = (step >= 1 ? '<div><dt>训练均值</dt><dd>' + pairText(result.mean) + '</dd></div>' : '')
      + (step >= 2 ? '<div><dt>协方差矩阵</dt><dd>' + result.covariance.map(pairText).join(' / ')
        + '</dd></div><div><dt>主轴方差</dt><dd>' + pairText(result.eigenvalues) + '</dd></div>' : '')
      + (step === 4 ? '<div><dt>新记录重建</dt><dd data-pca-rebuilt>' + pairText(result.probe.reconstructed) + '</dd></div>' : '');
    code.href = pcaCodingHref(input,step);
    q('[data-pca-replay]').href = pcaReplayHref(input,step);
  }

  syncDraft();
  const playback = bindPlayback(root,{ getMax:()=>phases.length-1,onFrame:render,interval:1080,initialStep:session?.step });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value = String(playback.state().speed);

  function apply(next, nextPreset, frame) {
    const updated = pcaReconstruction(next);
    if (!updated) {
      formStatus.textContent = '训练读数应有 2 到 12 条。每个 x 和 y 都要填 −30 至 30 的整数。';
      formStatus.dataset.error = 'true';
      return false;
    }
    input = next;
    result = updated;
    preset = nextPreset;
    reportStatus.textContent = '';
    playback.seek(frame);
    return true;
  }

  function applyDraft(event) {
    event.preventDefault();
    const next = { ...input, points:readRows(), probe:readPair(probeFields) };
    if (apply(next,undefined,0)) {
      formStatus.textContent = '已应用读数，回到原始步骤。';
      delete formStatus.dataset.error;
    }
  }

  function markDraft() {
    formStatus.textContent = '读数有改动。应用后再计算和交给代码练习。';
    delete formStatus.dataset.error;
  }

  async function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const { pcaPreset, pcaPhase, pcaComponents, pcaDdof, pcaRowRemove } = button.dataset;
    if (pcaPreset) {
      if (apply(structuredClone(pcaPresets[pcaPreset]),pcaPreset,0)) syncDraft();
    } else if (pcaPhase !== undefined) {
      playback.seek(Number(pcaPhase));
    } else if (pcaComponents !== undefined || pcaDdof !== undefined) {
      const next = pcaComponents !== undefined ? { ...input, components:Number(pcaComponents) }
        : { ...input, ddof:Number(pcaDdof) };
      apply(next,preset,step);
    } else if (pcaRowRemove !== undefined) {
      const points = readRows();
      const index = Number(pcaRowRemove);
      if (points.length > 2) {
        points.splice(index,1);
        drawRows(points);
        rows.querySelectorAll('[data-pca-row]')[Math.min(index,points.length-1)].querySelector('input').focus();
        markDraft();
      }
    } else if (button.hasAttribute('data-pca-row-add')) {
      const points = readRows();
      if (points.length < rowLimit) {
        drawRows([...points,[0,0]]);
        rows.lastElementChild.querySelector('input').focus();
        markDraft();
      }
    } else if (button.hasAttribute('data-pca-edit')) {
      rows.querySelector('input').focus();
    } else if (button === report) {
      playback.pause();
      const payload = { format:'shiji-pca-reconstruction',version:1,input,step,result };
      const downloaded = downloadText('主成分投影与重建.json',JSON.stringify(payload,null,2)+'\n','application/json');
      reportStatus.textContent = downloaded ? '已导出训练读数、主轴、重建结果和回放步骤。' : '当前浏览器无法下载报告。';
    } else if (button.hasAttribute('data-pca-save') && !saving) {
      playback.pause();
      saving = true;
      button.disabled = true;
      const output = { ...result, step, explained:result.varianceRatio, observation:note.value.trim() };
      const status = q('[data-pca-save-status]');
      try {
        const saved = await onSave({ type:'pca',parameters:{ input },result:output });
        if (!disposed) status.textContent = saved===false ? '保存失败，请下载报告。' : '已保存当前输入、进度和观察。';
      } catch {
        if (!disposed) status.textContent = '保存失败，请稍后再试。';
      } finally {
        saving = false;
        if (!disposed) button.disabled = false;
      }
    }
  }

  form.addEventListener('submit',applyDraft);
  form.addEventListener('input',markDraft);
  actions.addEventListener('click',handleClick);
  return () => {
    if (disposed) return;
    disposed = true;
    onSuspend?.({parameters:{ input },step,speed:playback.state().speed,observation:note?.value ?? ''});
    playback.dispose();
    form.removeEventListener('submit',applyDraft);
    form.removeEventListener('input',markDraft);
    actions.removeEventListener('click',handleClick);
    root.remove();
  };
}
