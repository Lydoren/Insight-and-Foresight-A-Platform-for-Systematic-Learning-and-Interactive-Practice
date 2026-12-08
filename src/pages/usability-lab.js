import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { readResearchExperimentReturn } from '../tools/computer-visual-route.js';
import {
  attemptOutcomes, emptyUsabilityStudy, exampleUsabilityStudy, maxUsabilityPacketBytes,
  maxUsabilityPairs, pairedUsabilityCodeInput, parseUsabilityStudy, summarizeUsabilityPairs, usabilityLabTitle, validateUsabilityPair,
} from '../tools/usability-study.js';

const storageKey = 'shiji-usability-study-v1';
const defaultReturn = '#/computer-visual/catalogue/research';
const fields = [
  ['task','共同任务','例如：让排序播放器停在第 3 步'],
  ['criterion','完成条件','例如：独立定位第 3 步，准确报出步数'],
  ['versionA','A 版改变前的设计','例如：进度只显示刻度'],
  ['versionB','B 版改变后的设计','例如：明确显示当前步数'],
  ['context','共同环境','记录设备、浏览器、输入方式和任务材料'],
];
const statusText = Object.fromEntries(attemptOutcomes);
const signed = n => n === null ? '—' : n > 0 ? '+' + n : String(n).replace('-', '−');

function readStudy() {
  try { return parseUsabilityStudy(localStorage.getItem(storageKey)); }
  catch { return null; }
}

function attemptFields(key) {
  return '<fieldset><legend>' + key.toUpperCase() + ' 版</legend><label>任务结果<select name="' + key + 'Outcome">'
    + attemptOutcomes.map(([id,label]) => '<option value="' + id + '">' + label + '</option>').join('')
    + '</select></label><label>用时（秒）<input name="' + key + 'Seconds" type="number" min="0.1" max="3600" step="0.1" required></label></fieldset>';
}

function steps() {
  return '<nav class="us-steps" aria-label="复测步骤"><ol>'
    + [['conditions','target','设置任务'],['entry','notes','录入观察'],['output','download','核对与导出']]
      .map(([id, symbol, label]) => '<li><button type="button" data-us-step="' + id + '">'
        + icon(symbol) + '<span>' + label + '</span>' + icon('arrow') + '</button></li>').join('')
    + '</ol></nav>';
}

export function usabilityLabPage(segments = []) {
  const back = esc(readResearchExperimentReturn(segments) || defaultReturn);
  return '<div class="page usability-lab" data-usability-lab><header class="us-hero">'
    + '<div><h1>' + usabilityLabTitle + '</h1><p>先定任务，再比较同一个人的两次结果。</p></div>'
    + '<picture><source media="(max-width: 760px)" srcset="assets/shiji-usability-hero-mobile.webp"><img src="assets/shiji-usability-hero.webp" width="748" height="259" alt="" fetchpriority="high"></picture></header>'
    + steps() + '<p class="us-status" role="status" data-us-status></p>'
    + '<details class="us-panel us-conditions" data-us-conditions hidden><summary>共同任务与实验条件</summary><form data-us-protocol>'
    + fields.map(([key,label,placeholder]) => '<label>' + label + '<input name="' + key + '" maxlength="180" placeholder="' + placeholder + '"></label>').join('')
    + '<button type="submit" class="button primary">保存任务</button></form></details>'
    + '<section class="us-panel us-entry" data-us-entry hidden><h2>录入一对观察</h2>'
    + '<form data-us-form><div class="us-entry-id"><label>匿名编号<input name="id" maxlength="10" pattern="[A-Za-z][A-Za-z0-9\\-]{0,9}" placeholder="P05" required></label>'
    + '<label>操作顺序<select name="order"><option value="AB">先 A 后 B</option><option value="BA">先 B 后 A</option></select></label></div>'
    + attemptFields('a') + attemptFields('b')
    + '<label class="us-entry-note">首次卡住的位置或环境差异<input name="note" maxlength="100" placeholder="使用匿名编号，不填写姓名或联系方式"></label>'
    + '<div class="us-actions"><button type="submit" class="button primary">保存这一对</button>'
    + '<button type="button" class="button secondary" data-us-cancel>返回观察表</button></div></form></section>'
    + '<div class="us-columns" data-us-results></div>'
    + '<section class="us-panel us-export" data-us-output tabindex="-1">'
    + '<h2>导出结果</h2><div class="us-actions">'
    + '<button type="button" class="button secondary" data-us-export="csv">原始记录 CSV</button>'
    + '<button type="button" class="button secondary" data-us-export="report">复测报告 Markdown</button>'
    + '<button type="button" class="button primary" data-us-export="json">完整复测 JSON</button>'
    + '<label class="us-import">导入并替换记录<input type="file" data-us-import accept=".json,application/json"></label></div></section>'
    + '<div class="us-footer">' + link(back, '返回复现实验目录', 'text-link')
    + link('#/learn/cs-hci-evaluation/cs-hci-evaluation-paired-retest', '学习配对复测方法', 'text-link')
    + '</div><details class="us-panel us-code"><summary>用代码独立重算</summary>'
    + '<p>将这份 JSON 放入代码工作台的自定义输入。输入采用微秒，每对都来自同一个人在 A、B 两版的独立完成记录。</p>'
    + '<label>匿名配对输入<textarea rows="6" readonly data-us-code-input></textarea></label>'
    + '<p data-us-no-code hidden>需有 1 至 30 对独立完成的记录，且 A 版不超过 1000 秒、B 版不超过 2000 秒。</p>'
    + '<div class="us-actions"><button class="button secondary" type="button" data-us-select-code>选择 JSON</button>'
    + link('#/code/paired-timing', '打开配对编程题', 'button primary') + '</div></details></div>';
}

function reading({ outcome, seconds }) {
  if (outcome === 'independent') return String(seconds);
  return '<span class="us-nontiming" title="' + esc(seconds === null ? statusText[outcome] : statusText[outcome] + '，' + seconds + ' 秒') + '">'
    + statusText[outcome] + '</span>';
}

function observations(study, example) {
  const body = study.rows.map(row => '<tr><th scope="row">'
    + (example ? esc(row.id) : '<button type="button" data-us-edit="' + esc(row.id) + '" aria-label="编辑 ' + esc(row.id) + '">' + esc(row.id) + '</button>')
    + '</th><td><span class="us-order" data-order="' + row.order + '">' + row.order[0] + ' → ' + row.order[1] + '</span></td>'
    + '<td>' + reading(row.a) + '</td><td>' + reading(row.b) + '</td></tr>'
    + (row.note ? '<tr class="us-note"><td colspan="4">' + esc(row.note) + '</td></tr>' : '')).join('');
  return '<section class="us-panel us-observations"><header><h2>观察记录</h2>'
    + '<button type="button" class="button secondary" data-us-mode>'
    + (example ? '开始自己的复测' : '查看教学样例') + '</button></header>'
    + '<p class="us-mode" data-us-label>' + (example ? '教学样例' : '我的本地记录') + '</p>'
    + (body ? '<table><thead><tr><th scope="col">编号</th><th scope="col">顺序</th><th scope="col">A（秒）</th>'
      + '<th scope="col">B（秒）</th></tr></thead><tbody>' + body + '</tbody></table>'
      : '<p class="us-empty">录入第一个匿名参与者在 A、B 两版的结果。</p>')
    + (example ? '' : '<button type="button" class="button secondary" data-us-step="entry">添加观察</button>') + '</section>';
}

function differencePlot(view) {
  const scale = Math.max(1, ...view.deltas.map(({ difference }) => Math.abs(difference)));
  const rows = view.deltas.map(({ id, order, difference }) => {
    const width = Math.abs(difference) / scale * 48;
    const left = difference <= 0 ? 50-width : 50;
    return '<li><span>' + esc(id) + '</span><span class="us-track" aria-hidden="true">'
      + '<i style="--left:' + left + '%;--length:' + width + '%" data-sign="' + Math.sign(difference) + '"></i></span>'
      + '<strong data-sign="' + Math.sign(difference) + '" title="' + order + '">' + signed(difference) + '</strong></li>';
  }).join('');
  return '<section class="us-plot"><h2>配对差异（B − A，秒）</h2>'
    + '<p class="us-plot-guide"><span>− B 更快</span><span>+ B 更慢</span></p>'
    + (rows ? '<ol class="us-bars">' + rows + '</ol><div class="us-axis"><span>' + signed(-scale) + '</span><span>0</span><span>' + signed(scale) + '</span></div>'
      : '<p>两版均独立完成后才计入差值。</p>')
    + '<dl><div><dt>差值中位数</dt><dd>' + signed(view.median) + ' 秒</dd></div>'
    + '<div><dt>纳入用时计算</dt><dd>' + view.count + ' / ' + view.pairs + ' 对</dd></div></dl>'
    + '<p>先 A 后 B ' + view.groups.AB.total + ' 对 · 先 B 后 A ' + view.groups.BA.total + ' 对</p>'
    + '<p>独立完成 A ' + view.a.independent + ' 次 · B ' + view.b.independent + ' 次</p>'
    + '<p>经提示完成或未完成的观察保留在左表及导出记录中。</p></section>';
}

const escapeSpreadsheetText = text => /^[=+\-@\t\r]/u.test(text) ? "'" + text : text;
const csvCell = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
function asCsv(study) {
  const rows = study.rows.map(({ id, order, a, b, note }) => [
    id, order, statusText[a.outcome], a.seconds, statusText[b.outcome], b.seconds,
    a.outcome === 'independent' && b.outcome === 'independent' ? Math.round((b.seconds-a.seconds)*10)/10 : '', escapeSpreadsheetText(note ?? ''),
  ]);
  return '\uFEFF' + [['编号','顺序','A 结果','A 秒数','B 结果','B 秒数','B - A 秒数','首次障碍或环境差异'], ...rows]
    .map(row => row.map(csvCell).join(',')).join('\r\n');
}

function reportText(study, example) {
  const view = summarizeUsabilityPairs(study.rows);
  return ['# 可用性配对复测', example ? '数据来源：教学样例。' : '数据来源：自行录入的匿名记录。',
    '## 复测条件', ...fields.map(([key,label]) => '- ' + label + '：' + (study[key] || '未填写')),
    '## 观察结果', '- 记录 ' + view.pairs + ' 对，其中 ' + view.count + ' 对均独立完成。',
    '- 全部配对耗时差中位数（B − A）：' + signed(view.median) + ' 秒。',
    ...['AB','BA'].map(order => '- ' + order + ' 顺序：共 ' + view.groups[order].total + ' 对，纳入用时 '
      + view.groups[order].count + ' 对，差值中位数 ' + signed(view.groups[order].median) + ' 秒。'),
    ...attemptOutcomes.map(([id,label]) => '- ' + label + '：A ' + view.a[id] + ' 次，B ' + view.b[id] + ' 次。'),
    '## 复核范围', '结合两种顺序的提交量、独立完成比例和失败原因解释差值。随报告提供 JSON 原始记录。',
  ].join('\n\n') + '\n';
}

export function mountUsabilityLab(main) {
  const root = main.querySelector('[data-usability-lab]');
  if (!root) return () => {};
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const protocolPanel = root.querySelector('[data-us-conditions]');
  const protocol = root.querySelector('[data-us-protocol]');
  const entry = root.querySelector('[data-us-entry]');
  const form = root.querySelector('[data-us-form]');
  const output = root.querySelector('[data-us-output]');
  const results = root.querySelector('[data-us-results]');
  const status = root.querySelector('[data-us-status]');
  const codeInput = root.querySelector('[data-us-code-input]');
  const noCode = root.querySelector('[data-us-no-code]');
  const selectCode = root.querySelector('[data-us-select-code]');
  let study = readStudy();
  let showExample = !study;
  let example = exampleUsabilityStudy();
  let editing;
  let fileRevision = 0;
  const current = () => showExample ? example : study;
  const message = text => { status.textContent = text; };
  function store() {
    try { localStorage.setItem(storageKey, JSON.stringify(study)); return true; }
    catch { return false; }
  }
  function draw() {
    const active = current();
    results.innerHTML = observations(active, showExample) + differencePlot(summarizeUsabilityPairs(active.rows));
    const sample = pairedUsabilityCodeInput(active.rows);
    codeInput.value = sample ? JSON.stringify(sample,null,2) : '';
    noCode.hidden = Boolean(sample);
    codeInput.parentElement.hidden = !sample;
    selectCode.disabled = !sample;
    for (const [key] of fields) protocol.elements[key].value = active[key];
    protocol.querySelector('button').textContent = showExample ? '用此任务开始自己的复测' : '保存任务';
  }
  function showEntry(id) {
    if (showExample) {
      showExample = false;
      study ??= emptyUsabilityStudy();
      draw();
    }
    if (!id && study.rows.length >= maxUsabilityPairs) {
      message('最多保留 ' + maxUsabilityPairs + ' 对观察。编辑现有记录或导出后开始另一组。');
      return;
    }
    editing = id;
    form.reset();
    const row = study.rows.find(item => item.id === id);
    if (row) {
      form.elements.id.value = row.id;
      form.elements.order.value = row.order;
      form.elements.note.value = row.note || '';
      for (const key of ['a','b']) {
        form.elements[key+'Outcome'].value = row[key].outcome;
        form.elements[key+'Seconds'].value = row[key].seconds ?? '';
      }
    }
    for (const key of ['a','b']) form.elements[key+'Seconds'].required = form.elements[key+'Outcome'].value !== 'incomplete';
    entry.hidden = false;
    form.elements.id.focus();
  }
  const returnToRows = () => results.querySelector('[data-us-step="entry"],[data-us-mode]')?.focus();
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { usStep, usMode, usEdit, usExport, usCancel } = button.dataset;
    if (button === selectCode) {
      codeInput.focus();
      codeInput.select();
    } else if (usStep === 'conditions') {
      protocolPanel.hidden = false;
      protocolPanel.open = true;
      protocol.elements.task.focus();
    } else if (usStep === 'entry' || usEdit) showEntry(usEdit);
    else if (usStep === 'output') output.focus();
    else if (usMode !== undefined) {
      showExample = !showExample;
      study ??= emptyUsabilityStudy();
      protocolPanel.hidden = true;
      entry.hidden = true;
      draw();
      results.querySelector('[data-us-mode]')?.focus();
    } else if (usCancel !== undefined) {
      entry.hidden = true;
      returnToRows();
    } else if (usExport) {
      const active = current();
      const text = usExport === 'csv' ? asCsv(active) : usExport === 'json' ? JSON.stringify({ ...active, dataOrigin:showExample ? 'example' : 'observed' }, null, 2)
        : reportText(active, showExample);
      const suffix = usExport === 'report' ? 'md' : usExport;
      const kind = usExport === 'csv' ? 'text/csv' : usExport === 'json' ? 'application/json' : 'text/markdown';
      message(downloadText('可用性复测-' + (showExample ? '样例' : '记录') + '.' + suffix, text, kind)
        ? '已导出当前' + (showExample ? '教学样例。' : '复测记录。') : '浏览器未能下载文件。');
    }
  }, { signal });

  root.addEventListener('change', async event => {
    const control = event.target;
    if (control.matches('[data-us-import]')) {
      const request = ++fileRevision;
      const file = control.files?.[0];
      if (!file) return;
      try {
        const imported = file.size <= maxUsabilityPacketBytes ? parseUsabilityStudy(await file.text()) : null;
        if (signal.aborted || request !== fileRevision) return;
        if (imported?.dataOrigin === 'example') {
          example = imported;
          showExample = true;
          entry.hidden = true;
          draw();
          message('已打开教学样例。现有本地观察仍可继续填写。');
        } else if (imported) {
          study = imported;
          showExample = false;
          entry.hidden = true;
          draw();
          message(store() ? '已导入并保存本地复测记录。' : '已导入当前页面，可导出以保留记录。');
        } else message('导入失败。请选择本站导出的有效 JSON，检查重复编号、结果与秒数。');
      } catch {
        if (!signal.aborted && request === fileRevision) message('此文件无法读取，请重新选择。');
      } finally {
        if (!signal.aborted && request === fileRevision) control.value = '';
      }
    } else if (control.form === form) {
      for (const key of ['a','b']) form.elements[key+'Seconds'].required = form.elements[key+'Outcome'].value !== 'incomplete';
    }
  }, { signal });

  protocol.addEventListener('submit', event => {
    event.preventDefault();
    study ??= emptyUsabilityStudy();
    for (const [key] of fields) study[key] = protocol.elements[key].value.trim();
    showExample = false;
    draw();
    message(store() ? '任务与实验条件已保存。' : '已更新任务，可导出以保留记录。');
  }, { signal });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const readAttempt = key => ({
      outcome: data.get(key+'Outcome'),
      seconds: data.get(key+'Seconds') === '' ? null : Number(data.get(key+'Seconds')),
    });
    const row = validateUsabilityPair({ id:data.get('id'), order:data.get('order'), a:readAttempt('a'), b:readAttempt('b'), note:data.get('note') });
    if (!row || study.rows.some(item => item.id === row.id && item.id !== editing)) {
      message('请核对匿名编号是否重复，或已完成的观察是否填写了有效秒数。');
      return;
    }
    const index = study.rows.findIndex(item => item.id === editing);
    if (index >= 0) study.rows[index] = row;
    else study.rows.push(row);
    entry.hidden = true;
    draw();
    message(store() ? '已保存 ' + row.id + '，差异图已更新。' : '已添加观察，可导出以保留记录。');
    returnToRows();
  }, { signal });
  draw();
  return () => lifecycle.abort();
}
