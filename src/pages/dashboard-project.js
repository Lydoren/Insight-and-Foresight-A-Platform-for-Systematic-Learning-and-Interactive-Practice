import { esc, icon, link } from '../components/ui.js';
import { downloadDashboard } from '../tools/dashboard-project-download.js';
import { downloadBlob } from '../tools/stored-zip.js';
import {
  checkedDashboardExpectation, checkedDashboardFilters, dashboardByteLimit, dashboardCSV,
  dashboardDisplayNumber, dashboardView, readDashboardData, runDashboard, sampleDashboardCSV,
} from '../../assets/data-dashboard/model.mjs';

const key = 'shiji:data-dashboard:v1';
const sections = [['edit', '导入与编辑'], ['group', '分组核对'], ['export', '离线复现']];
const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits:4, useGrouping:false });
const format = value => value === null ? '—' : numberFormat.format(dashboardDisplayNumber(value));

export function dashboardProjectHero() {
  return '<div class="data-dashboard-opening"><header class="data-dashboard-hero">'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-dashboard-hero-mobile.jpg">'
    + '<img src="assets/studio-dashboard-hero.jpg" alt="拾迹用尺子核对木制柱状图，图中保留一个缺失位置" width="779" height="235" fetchpriority="high"></picture>'
    + '<div><h1>数据看板实作</h1><p><span class="data-dashboard-wide">让标题、图表和分母始终对得上</span>'
    + '<span class="data-dashboard-compact">把每个数字核对清楚</span></p></div></header>'
    + '<nav class="data-dashboard-nav" aria-label="数据看板工作区">'
    + sections.map(([id,label], index) => '<button type="button" data-dashboard-jump="' + id + '"'
      + (index === 0 ? ' aria-current="location"' : '') + '>' + label + '</button>').join('') + '</nav></div>';
}

function title(id, art, text) {
  return '<h2 id="dashboard-project-' + id + '-title" tabindex="-1">' + icon(art) + text + '</h2>';
}

export function dashboardProjectLayout() {
  return '<div class="data-dashboard-workspace"><div class="data-dashboard-grid">'
    + '<section class="data-dashboard-card data-dashboard-editor" data-dashboard-section="edit" aria-labelledby="dashboard-project-edit-title">'
    + title('edit', 'notes', '导入与编辑')
    + '<form data-dashboard-editor novalidate><label for="dashboard-project-input">CSV / TSV 数据</label>'
    + '<textarea id="dashboard-project-input" name="source" spellcheck="false" rows="8" aria-describedby="dashboard-project-help"></textarea>'
    + '<p id="dashboard-project-help">表头为日期、分组、数值。缺失数值留空，0 是有效值。</p>'
    + '<input type="file" data-dashboard-file accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" hidden>'
    + '<div class="data-dashboard-actions"><button type="submit" class="data-dashboard-primary">应用这份数据</button>'
    + '<button type="button" data-dashboard-choose>' + icon('file') + '选择 CSV/TSV</button>'
    + '<button type="button" data-dashboard-example>载入样例</button></div></form>'
    + '<p class="data-dashboard-status" role="status" data-dashboard-input-status></p></section>'
    + '<section class="data-dashboard-card data-dashboard-analysis" data-dashboard-section="group" aria-labelledby="dashboard-project-group-title">'
    + title('group', 'chart', '分组核对')
    + '<form class="data-dashboard-filters" data-dashboard-filter novalidate><label>分组<select name="group"></select></label>'
    + '<label>开始日期<input type="date" name="from"></label><label>结束日期<input type="date" name="to"></label>'
    + '<button type="button" data-dashboard-reset>清除筛选</button></form>'
    + '<p class="data-dashboard-status" role="status" data-dashboard-filter-status></p><div data-dashboard-view></div></section>'
    + '<details class="data-dashboard-card data-dashboard-records" data-dashboard-records><summary>查看当前记录 '
    + '<span data-dashboard-record-count></span></summary><div data-dashboard-rows></div>'
    + '<button type="button" data-dashboard-csv>' + icon('download') + '下载筛选 CSV</button></details></div>'
    + '<section class="data-dashboard-export" data-dashboard-section="export" aria-labelledby="dashboard-project-export-title"><header><div>'
    + title('export', 'code', '离线复现') + '<p>把原始数据、当前筛选和验收带到本机。解压后运行 <code>npm start</code> 和 <code>npm test</code>。</p></div>'
    + '<button type="button" class="data-dashboard-primary" data-dashboard-download>' + icon('download') + '下载 Node.js 项目 ZIP</button></header>'
    + '<details class="data-dashboard-expect"><summary>输入自己的验收预期</summary>'
    + '<form data-dashboard-expect novalidate><label class="data-dashboard-enabled"><input type="checkbox" name="enabled"> 使用自定预期</label>'
    + '<label>预期有效条数<input type="number" name="valid" min="0" max="600" step="1" disabled></label>'
    + '<label>预期均值<input type="text" name="mean" inputmode="decimal" maxlength="14" placeholder="无定义时写无" disabled></label>'
    + '<button type="submit">运行验收</button></form></details><p class="data-dashboard-status" role="status" data-dashboard-export-status></p>'
    + '<footer>' + link('#/project/dashboard', '返回数据看板工作簿 ' + icon('arrow'))
    + link('#/analysis', '打开数据分析工具 ' + icon('arrow')) + '</footer></section></div>';
}

function summarizeTable(groups) {
  return '<div class="data-dashboard-table"><table><caption>分组对比表</caption><thead><tr>'
    + '<th scope="col">分组</th><th scope="col">记录</th><th scope="col">有效</th><th scope="col">缺失</th><th scope="col">均值</th>'
    + '</tr></thead><tbody>' + groups.map(group => '<tr><th scope="row">' + esc(group.name) + '</th><td>' + group.count + '</td>'
      + '<td>' + group.valid + '</td><td>' + group.missing + '</td><td>' + format(group.mean) + '</td></tr>').join('')
    + '</tbody></table></div>';
}

function renderChart(groups) {
  const values = groups.map(group => group.mean).filter(value => value !== null);
  if (!values.length) return '';
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values) || (min === 0 ? 1 : 0);
  const percent = value => 100 * (value - min) / (max - min);
  const origin = percent(0);
  return '<div class="data-dashboard-chart"><h4>分组均值</h4><ul>'
    + groups.map(group => {
      const value = group.mean;
      const position = value === null ? origin : percent(value);
      return '<li><strong>' + esc(group.name) + '</strong>'
        + '<span>' + (value === null ? '无有效数值' : format(value)) + ' · ' + group.valid + '/' + group.count + ' 有效</span>'
        + '<div class="data-dashboard-track" aria-hidden="true" style="--dash-origin:' + origin + '%"><i'
        + (value !== null && value < 0 ? ' data-negative' : '') + ' style="--dash-start:' + Math.min(origin, position)
        + '%;--dash-width:' + Math.abs(position - origin) + '%"></i></div></li>';
    }).join('') + '</ul><p class="data-dashboard-scale"><span>' + format(min) + '</span>'
    + (min < 0 && max > 0 ? '<span>包含 0 基线</span>' : '') + '<span>' + format(max) + '</span></p></div>';
}

function viewHtml(view) {
  const { totals, groups } = view;
  const empty = !totals.count ? '<p class="data-dashboard-empty">当前筛选没有记录。可以清除筛选或调整日期。</p>'
    : !totals.valid ? '<p class="data-dashboard-empty">当前记录的数值全部缺失，无法计算均值。</p>' : '';
  return '<h3 data-dashboard-title>' + esc(view.title) + '</h3><dl class="data-dashboard-totals">'
    + '<div><dt>记录</dt><dd data-dashboard-count>' + totals.count + '</dd></div>'
    + '<div><dt>有效</dt><dd data-dashboard-valid>' + totals.valid + '</dd></div>'
    + '<div><dt>均值</dt><dd data-dashboard-mean>' + format(totals.mean) + '</dd></div></dl>'
    + '<p class="data-dashboard-denominator" data-dashboard-denominator>均值分母 ' + totals.valid + '，缺失 ' + totals.missing + '。'
    + (totals.mean === null ? '' : ' 有效值合计 ' + format(totals.sum) + '。') + '</p>'
    + empty + renderChart(groups) + (groups.length ? summarizeTable(groups) : '');
}

function rowsHtml(rows) {
  if (!rows.length) return '<p>当前筛选没有可展示的记录。</p>';
  return '<div class="data-dashboard-table data-dashboard-table-scroll"><table><caption class="sr-only">当前筛选记录</caption>'
    + '<thead><tr><th scope="col">日期</th><th scope="col">分组</th><th scope="col">数值</th></tr></thead><tbody>'
    + rows.map(row => '<tr><td>' + row.date + '</td><td>' + esc(row.group) + '</td>'
      + (row.value === null ? '<td class="data-dashboard-missing">缺失</td>' : '<td>' + esc(row.value) + '</td>') + '</tr>').join('')
    + '</tbody></table></div>';
}

function initialData() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const dataset = readDashboardData(saved.source);
    const filters = checkedDashboardFilters(saved.filters);
    if (filters.group && !dataset.groups.includes(filters.group)) filters.group = '';
    return { source:saved.source, dataset, filters, expectation:checkedDashboardExpectation(saved.expectation) };
  } catch {
    return { source:sampleDashboardCSV, dataset:readDashboardData(sampleDashboardCSV), filters:checkedDashboardFilters(), expectation:null };
  }
}

export function mountDashboardProject(root, signal) {
  const by = selector => root.querySelector(selector);
  const editor = by('[data-dashboard-editor]');
  const input = editor.elements.namedItem('source');
  const fileInput = by('[data-dashboard-file]');
  const filterForm = by('[data-dashboard-filter]');
  const group = filterForm.elements.namedItem('group');
  const from = filterForm.elements.namedItem('from');
  const to = filterForm.elements.namedItem('to');
  const probe = by('[data-dashboard-expect]');
  const enabled = probe.elements.namedItem('enabled');
  const expectedValid = probe.elements.namedItem('valid');
  const expectedMean = probe.elements.namedItem('mean');
  const inputStatus = by('[data-dashboard-input-status]');
  const filterStatus = by('[data-dashboard-filter-status]');
  const exportStatus = by('[data-dashboard-export-status]');
  const download = by('[data-dashboard-download]');
  let { source, dataset, filters, expectation } = initialData();
  let view;
  let stagedFile = null;
  let dirty = false;
  let fileVersion = 0;

  function persist() {
    try { localStorage.setItem(key, JSON.stringify({ source, filters, expectation })); return true; }
    catch { return false; }
  }

  function updateControls() {
    group.replaceChildren(new Option('全部分组',''), ...dataset.groups.map(name => new Option(name,name)));
    group.value = filters.group;
    from.value = filters.from;
    to.value = filters.to;
  }

  function showView(announce = false) {
    view = dashboardView(dataset, filters);
    by('[data-dashboard-view]').innerHTML = viewHtml(view);
    by('[data-dashboard-rows]').innerHTML = rowsHtml(view.rows);
    by('[data-dashboard-record-count]').textContent = '（' + view.totals.count + ' 条）';
    exportStatus.textContent = '';
    if (announce) filterStatus.textContent = view.title + '，' + view.totals.count + ' 条记录，' + view.totals.valid + ' 条有效。';
  }

  function updateExpectationControls() {
    expectedValid.disabled = expectedMean.disabled = !enabled.checked;
    exportStatus.textContent = '';
  }

  function readOptions() {
    if (dirty) throw new Error('请先应用正在编辑的数据，再核对或下载。');
    if (!enabled.checked) return { filters, expectation:null };
    const count = expectedValid.value.trim();
    const mean = expectedMean.value.trim();
    if (!/^\d{1,3}$/u.test(count)) throw new Error('请输入预期有效条数。');
    if (mean !== '无' && !/^[+-]?(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/u.test(mean)) throw new Error('请输入至多四位小数的预期均值，或填写“无”。');
    return { filters, expectation:checkedDashboardExpectation({ valid:Number(count), mean:mean === '无' ? null : Number(mean) }) };
  }

  input.value = source;
  by('[data-dashboard-records]').open = !globalThis.matchMedia('(max-width: 700px)').matches;
  updateControls();
  showView();
  if (expectation) {
    enabled.checked = true;
    expectedValid.value = expectation.valid;
    expectedMean.value = expectation.mean ?? '无';
    by('.data-dashboard-expect').open = true;
  }
  updateExpectationControls();

  input.addEventListener('input', () => {
    fileVersion += 1;
    stagedFile = null;
    dirty = true;
    inputStatus.textContent = '编辑内容尚未应用。当前看板继续使用上一份数据。';
  }, { signal });

  by('[data-dashboard-example]').addEventListener('click', () => {
    input.value = sampleDashboardCSV;
    input.dispatchEvent(new Event('input', { bubbles:true }));
    inputStatus.textContent = '已填入样例，应用后更新看板。';
    input.focus();
  }, { signal });

  by('[data-dashboard-choose]').addEventListener('click', () => fileInput.click(), { signal });
  fileInput.addEventListener('change', async () => {
    const version = ++fileVersion;
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    try {
      if (file.size > dashboardByteLimit) throw new Error('文件超过 128 KiB，请拆分后导入。');
      const bytes = await file.arrayBuffer();
      if (version !== fileVersion || signal?.aborted) return;
      let text;
      try { text = new TextDecoder('utf-8', { fatal:true, ignoreBOM:true }).decode(bytes); }
      catch { throw new Error('文件不是有效的 UTF-8 文本。请另存为 UTF-8 后导入。'); }
      input.value = text;
      stagedFile = { text, rendered:input.value };
      dirty = true;
      inputStatus.textContent = '已读取 ' + file.name + '。应用后更新看板。';
    } catch (error) {
      if (version === fileVersion && !signal?.aborted) inputStatus.textContent = error.message;
    }
  }, { signal });

  editor.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const candidate = stagedFile?.rendered === input.value ? stagedFile.text : input.value;
      dataset = readDashboardData(candidate);
      source = candidate;
      dirty = false;
      const resetGroup = filters.group && !dataset.groups.includes(filters.group);
      if (resetGroup) filters = { ...filters, group:'' };
      updateControls();
      showView(true);
      const saved = persist();
      inputStatus.textContent = '已应用 ' + dataset.rows.length + ' 条记录。' + (resetGroup ? '原分组已切回全部分组。' : '')
        + (saved ? '' : ' 当前浏览器无法保存，可下载留档。');
    } catch (error) { inputStatus.textContent = error.message + ' 当前看板继续使用上一份数据。'; }
  }, { signal });

  filterForm.addEventListener('change', () => {
    try {
      filters = checkedDashboardFilters({group:group.value,from:from.value,to:to.value});
      showView(true);
      persist();
    } catch (error) {
      updateControls();
      filterStatus.textContent = error.message + ' 已恢复上一次筛选。';
    }
  }, { signal });

  by('[data-dashboard-reset]').addEventListener('click', () => {
    filters = checkedDashboardFilters();
    updateControls();
    showView(true);
    persist();
  }, { signal });

  by('[data-dashboard-csv]').addEventListener('click', () => {
    downloadBlob(new Blob([dashboardCSV(view.rows)],{type:'text/csv;charset=utf-8'}),'数据看板-筛选记录.csv');
  }, { signal });

  enabled.addEventListener('change', updateExpectationControls, { signal });
  probe.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const options = readOptions();
      const report = runDashboard(source, options);
      expectation = options.expectation;
      persist();
      const actual = report.assertion?.actual;
      exportStatus.textContent = report.independent ? '独立核算与看板一致。' : '独立核算发现差异。';
      if (report.assertion) exportStatus.textContent += report.assertion.passed ? ' 自定验收通过。'
        : ' 自定验收未通过：有效 ' + actual.valid + ' 条，均值 ' + (actual.mean === null ? '无' : format(actual.mean)) + '。';
    } catch (error) { exportStatus.textContent = error.message; }
  }, { signal });

  download.addEventListener('click', async () => {
    try {
      const options = readOptions();
      download.disabled = true;
      exportStatus.textContent = '正在生成可独立运行的项目…';
      await downloadDashboard(source, options);
      if (!signal?.aborted) exportStatus.textContent = '已交给浏览器下载。解压后运行 npm start 或 npm test。';
    } catch (error) {
      if (!signal?.aborted) exportStatus.textContent = error.message;
    } finally {
      if (!signal?.aborted) download.disabled = false;
    }
  }, { signal });

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-dashboard-jump]');
    if (!button) return;
    const heading = by('#dashboard-project-' + button.dataset.dashboardJump + '-title');
    for (const item of root.querySelectorAll('[data-dashboard-jump]')) item.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    heading.focus({ preventScroll:true });
    heading.scrollIntoView({ block:'start' });
  }, { signal });
}
