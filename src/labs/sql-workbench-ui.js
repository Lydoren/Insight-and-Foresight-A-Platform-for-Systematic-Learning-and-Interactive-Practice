import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { siteName } from '../core/brand.js';
import { sqlWorkbookDatasets, sqlWorkbookIndex, sqlWorkbookTasks } from '../content/sql-workbench.js';
import { createSqlWorkbenchRunner } from '../tools/sql-workbench-runner.js';

export const sqlWorkbenchDefinition = {label:'SQL 查询实作台',subject:'cs'};
const fallback = 'left-passed-audits';
const storageKey = 'zhiwei-sql-workbook-v1';
const sourceLimit = 8000;
const lessonTasks = {
  'database-keys':'ticket-priority',
  'database-query':'left-passed-audits',
  'cs-data-transfer':'inner-audit-rows',
  'data-grouping':'audit-counts',
  'cs-db-internals-index-selectivity':'indexed-audits',
  'cs-db-internals-join-plans':'indexed-audits',
  'cs-db-internals-inventory-plan-case':'indexed-audits',
  'data-pipeline-reproducible-release':'audit-counts',
};

export function sqlWorkbenchPage(back,related) {
  return '<div class="page sql-lab-page" data-lab="sqlWorkbench"><nav class="sw-crumb" aria-label="实验位置">'
    +link('#/computer-visual',icon('flask')+'可视化实验','text-link')
    +'<span aria-hidden="true">/</span><span aria-current="page">SQL 查询实作台</span>'+back+'</nav>'
    +'<header class="sql-hero"><div><h1><span>SQL 查询</span><wbr>实作台</h1><p><span class="sw-wide-intro">在浏览器运行查询，核对表中的每一行。</span>'
    +'<span class="sw-mobile-intro">运行 SQL 查询。</span></p></div>'
    +'<picture><source media="(max-width:600px)" srcset="assets/sql-observatory-mobile.webp">'
    +'<img src="assets/sql-observatory.webp" width="1009" height="262" alt="" fetchpriority="high"></picture></header>'
    +'<div id="simulation-host"></div>'+related+'</div>';
}

export function sqlWorkbenchThumbnail() {
  return '<img class="sw-thumb" src="assets/sql-observatory.webp" width="1009" height="262" alt="数据表之间的连接" loading="lazy">';
}

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return {
      drafts:stored?.drafts && typeof stored.drafts==='object' ? stored.drafts : {},
      passed:Array.isArray(stored?.passed) ? stored.passed.filter(id=>sqlWorkbookTasks.some(task=>task.id===id)) : [],
    };
  } catch {
    return {drafts:{},passed:[]};
  }
}

function outputCell(value) {
  if (value === null) return '<code class="sw-null">NULL</code>';
  if (value === '') return '<span class="sw-empty-string">空串</span>';
  return esc(value);
}

function dataTable(columns, rows, label) {
  if (!columns.length) return '';
  const cells = rows.map(row => '<tr>'+row.map(value=>'<td>'+outputCell(value)+'</td>').join('')+'</tr>').join('');
  return '<div class="sw-table-scroll" role="region" aria-label="'+esc(label)+'" tabindex="0"><table><thead><tr>'
    +columns.map(column=>'<th scope="col">'+esc(column)+'</th>').join('')+'</tr></thead><tbody>'+cells+'</tbody></table></div>';
}

const tokenPattern = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|[^'])*')|\b(SELECT|DISTINCT|FROM|AS|WITH|RECURSIVE|INNER|LEFT|OUTER|JOIN|ON|WHERE|GROUP|BY|ORDER|ASC|DESC|HAVING|UNION|ALL|IS|NOT|NULL|COUNT|SUM|CASE|WHEN|THEN|ELSE|END|AND|OR|LIMIT|OFFSET)\b/giu;
export function highlightSql(source) {
  let offset = 0;
  let html = '';
  for (const match of source.matchAll(tokenPattern)) {
    html += esc(source.slice(offset,match.index));
    const tone = match[1] ? 'comment' : match[2] ? 'text' : 'keyword';
    html += '<span class="sw-sql-'+tone+'">'+esc(match[0])+'</span>';
    offset = match.index+match[0].length;
  }
  return html+esc(source.slice(offset))+'\n';
}

function taskPicker() {
  const schema = sqlWorkbookDatasets.lesson.tables.map(({name,columns,rows}) =>
    '<details class="sw-schema-table"><summary>'+icon('table')+'<code>'+esc(name)+'</code></summary>'
    +dataTable(columns,rows,name+' 的初始数据')+'</details>').join('');
  return '<details class="sw-picker"><summary>'+icon('layers')+'<span>练习路线</span><strong data-sw-selection></strong></summary>'
    +'<nav aria-label="SQL 查询练习">'+sqlWorkbookTasks.map(task=>'<button type="button" data-sw-task="'+esc(task.id)+'">'
      +'<span>'+esc(task.label)+'</span><span data-sw-passed aria-label="核对通过" hidden>'+icon('check')+'</span>'+icon('arrow')+'</button>').join('')+'</nav>'
    +'<details class="sw-schema"><summary>查看表结构与数据</summary>'+schema+'</details></details>';
}

function workspace() {
  return '<div class="sw-board"><section class="sw-task" aria-labelledby="sw-task-title"><h2 id="sw-task-title"></h2>'
    +'<p data-sw-description></p><details class="sw-requirements"><summary>输出要求</summary><p data-sw-expected></p></details>'
    +'<div class="sw-editor" aria-label="SQL 编辑器"><pre aria-hidden="true" data-sw-lines>1</pre>'
    +'<div class="sw-editor-pane"><pre aria-hidden="true" data-sw-highlight></pre>'
    +'<label for="sw-sql" class="sr-only">输入 SQL</label><textarea id="sw-sql" rows="6" wrap="off" maxlength="'+sourceLimit+'" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea></div></div>'
    +'<div class="sw-actions" role="group" aria-label="执行命令">'
    +'<button type="button" data-sw-run="query">'+icon('play')+'运行查询</button>'
    +'<button type="button" data-sw-run="check">'+icon('check')+'核对答案</button>'
    +'<button type="button" data-sw-run="plan">'+icon('layers')+'查询计划</button>'
    +'<button type="button" data-sw-stop hidden>取消查询</button></div>'
    +'<label class="sw-index"><input id="sw-index" type="checkbox">为本次运行启用复合索引</label>'
    +'<p data-sw-status role="status"></p></section>'
    +'<section class="sql-result" aria-labelledby="sql-result-heading"><div class="sql-result-heading"><h2 id="sql-result-heading">'+icon('table')
    +'查询结果</h2><p data-sw-meta></p></div><div data-sw-result></div></section>'
    +'<section class="sql-result sw-plan" aria-labelledby="sw-plan-heading" data-sw-plan-section hidden><h2 id="sw-plan-heading">SQLite 查询计划</h2>'
    +'<div data-sw-plan></div><p>切换索引，再运行同一条查询，比较 SCAN 或 SEARCH 和返回行。计划显示访问策略。</p></section>'
    +'<section class="sw-export"><h2>保存与复跑</h2><button type="button" data-sw-download>'+icon('download')+'下载查询与建表数据</button>'
    +'<details class="sw-reference"><summary>查看参考查询</summary><pre data-sw-reference></pre>'
    +'<button type="button" data-sw-copy-reference>载入参考查询</button></details>'
    +'<p>浏览器用一份新的内存教学库执行单条只读 SQL。草稿和核对进度保存在当前浏览器。</p></section></div>';
}

export function mountSqlWorkbench(host,{chapterId,session,onSuspend}={}) {
  const runner = createSqlWorkbenchRunner();
  let progress = readProgress();
  let task = sqlWorkbookTasks.find(item=>item.id===(session?.parameters?.task??lessonTasks[chapterId]??fallback)) ?? sqlWorkbookTasks[0];
  let gate = 0;
  let disposed = false;
  let showingPlan = false;

  host.innerHTML = '<div class="sw-lab">'+taskPicker()+workspace()+'</div>';
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const picker = q('.sw-picker');
  const editor = q('#sw-sql');
  const index = q('#sw-index');
  const highlighted = q('[data-sw-highlight]');
  const lines = q('[data-sw-lines]');
  const status = q('[data-sw-status]');
  const results = q('[data-sw-result]');
  const narrow = matchMedia('(max-width:780px)');
  const syncDetails = () => { picker.open = !narrow.matches; };
  syncDetails();
  narrow.addEventListener('change',syncDetails);

  function writeProgress({source,passed=false}={}) {
    const latest = readProgress();
    const drafts = {...progress.drafts,...latest.drafts};
    if (source !== undefined) drafts[task.id] = source;
    const completed = new Set([...progress.passed,...latest.passed]);
    if (passed) completed.add(task.id);
    progress = {drafts,passed:[...completed]};
    try { localStorage.setItem(storageKey,JSON.stringify(progress)); } catch { /* keep progress for this mount */ }
  }

  function renderTasks() {
    for (const button of root.querySelectorAll('[data-sw-task]')) {
      const id = button.dataset.swTask;
      if (id===task.id) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.querySelector('[data-sw-passed]').hidden = !progress.passed.includes(id);
    }
    q('[data-sw-selection]').textContent = task.label;
  }

  function updateScroll() {
    highlighted.scrollTop = editor.scrollTop;
    highlighted.scrollLeft = editor.scrollLeft;
    lines.scrollTop = editor.scrollTop;
  }

  function renderSource() {
    highlighted.innerHTML = highlightSql(editor.value);
    lines.textContent = editor.value.split('\n').map((_,i)=>i+1).join('\n')+'\n';
    updateScroll();
  }

  function clearResult(message) {
    status.textContent = message;
    delete status.dataset.state;
    q('[data-sw-meta]').textContent = '';
    results.innerHTML = '';
    q('[data-sw-plan-section]').hidden = true;
  }

  function busy(value) {
    for (const button of root.querySelectorAll('[data-sw-run]')) button.disabled = value;
    q('[data-sw-stop]').hidden = !value;
    root.toggleAttribute('data-sw-busy',value);
  }

  function syncTask({indexed}={}) {
    showingPlan = false;
    renderTasks();
    q('#sw-task-title').textContent = task.title;
    q('[data-sw-description]').textContent = task.description;
    q('[data-sw-expected]').textContent = task.expectation;
    q('[data-sw-reference]').textContent = task.answer;
    q('.sw-reference').open = false;
    const remembered = progress.drafts[task.id];
    editor.value = typeof remembered==='string' && remembered.length<=sourceLimit ? remembered : task.starter;
    index.checked = typeof indexed==='boolean' ? indexed : Boolean(task.requiresIndex);
    renderSource();
    clearResult('运行当前查询，查看教学数据中的结果。');
  }

  function cancel() {
    gate++;
    runner.stop();
    busy(false);
  }

  async function run(action) {
    const requestId = ++gate;
    busy(true);
    clearResult('SQLite 正在执行…');
    const result = await runner.run({action,sql:editor.value,taskId:task.id,indexed:index.checked});
    if (disposed || gate!==requestId) return;
    busy(false);
    if (!result.ok) {
      status.dataset.state = 'error';
      status.textContent = result.error;
      return;
    }
    q('[data-sw-meta]').textContent = result.rows.length+' 行'+(result.truncated?'（已截断）':'')+' · SQLite '+result.version;
    results.innerHTML = dataTable(result.columns,result.rows,'SQL 查询结果')
      +(result.rows.length ? '' : '<p>查询完成，返回 0 行。</p>');
    if (result.plan) {
      q('[data-sw-plan]').innerHTML = dataTable(result.plan.columns,result.plan.rows,'SQLite 查询计划');
      q('[data-sw-plan-section]').hidden = false;
      showingPlan = true;
    } else {
      showingPlan = false;
    }
    if (result.check) {
      status.dataset.state = result.check.passed ? 'passed' : 'retry';
      status.textContent = result.check.message;
      if (result.check.passed) { writeProgress({passed:true}); renderTasks(); }
    } else {
      status.textContent = '';
    }
  }

  function choose(next) {
    cancel();
    task = next;
    syncTask();
    run('query');
    if (narrow.matches) { picker.open = false; picker.querySelector(':scope > summary').focus(); }
  }

  function rememberDraft() {
    cancel();
    writeProgress({source:editor.value});
    renderSource();
    clearResult('查询已修改。运行后查看新结果。');
  }

  function onKey(event) {
    if (event.key==='Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!root.hasAttribute('data-sw-busy')) run('query');
    }
  }

  function change(event) {
    if (event.target===index) {
      cancel();
      run(showingPlan?'plan':'query');
    }
  }

  function click(event) {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.dataset.swTask) choose(sqlWorkbookTasks.find(item=>item.id===control.dataset.swTask));
    else if (control.dataset.swRun) run(control.dataset.swRun);
    else if (control.hasAttribute('data-sw-stop')) {
      cancel();
      clearResult('已取消。可以修改并再次运行查询。');
    } else if (control.hasAttribute('data-sw-copy-reference')) {
      editor.value = task.answer;
      rememberDraft();
      editor.focus();
    } else if (control.hasAttribute('data-sw-download')) {
      const sql = '-- ' + siteName + ' SQLite 实作\n-- '+task.title+'\n\n'
        +sqlWorkbookDatasets.lesson.setup.trim()+'\n\n'+(index.checked?sqlWorkbookIndex.sql.trim()+'\n\n':'')
        +'-- 当前查询\n'+editor.value.trimEnd()+'\n';
      status.textContent = downloadText(siteName + '-'+task.id+'.sql',sql)
        ? '已下载建表数据与当前查询。' : '无法下载查询，请检查浏览器设置。';
    }
  }

  root.addEventListener('click',click);
  root.addEventListener('change',change);
  editor.addEventListener('input',rememberDraft);
  editor.addEventListener('scroll',updateScroll);
  editor.addEventListener('keydown',onKey);
  syncTask({indexed:session?.parameters?.indexed});
  run('query');

  return () => {
    onSuspend?.({parameters:{task:task.id,indexed:index.checked}});
    disposed = true;
    runner.dispose();
    narrow.removeEventListener('change',syncDetails);
    root.removeEventListener('click',click);
    root.removeEventListener('change',change);
    editor.removeEventListener('input',rememberDraft);
    editor.removeEventListener('scroll',updateScroll);
    editor.removeEventListener('keydown',onKey);
  };
}
