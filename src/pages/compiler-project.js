import { esc, icon, link } from '../components/ui.js';
import { projectIndex } from '../components/studio-project-index.js';
import { compilerCodingHref } from '../tools/coding-lab-bridge.js';
import { downloadCompilerProject } from '../tools/compiler-project-download.js';
import {
  compilerProjectHref, compilerProjectLimits, compilerReplayHref, decodeCompilerProjectState,
} from '../tools/compiler-project-state.js';
import { analyzeExpression, expressionCompilerCases } from '../tools/expression-compiler.js';
import {
  checkedCompilerExpectation, checkedCompilerSuite, compareCompilerCase, compilerCaseLimit,
  compilerCaseNameLimit, compilerResultTextLimit,
} from '../../assets/expression-cli/case-input.mjs';

const defaultCase = { id:'project-folding',label:'变量乘常量组',source:'x * (2 + 3)',bindings:'x=4',folded:true };
const projectCases = [defaultCase,...expressionCompilerCases];
const exampleChecks = [
  {name:'负号优先级',input:{source:'-(2 + 3) * 4',bindings:''},expect:{kind:'number',value:'-20'}},
  {name:'除零应报错',input:{source:'4 / (2 - 2)',bindings:''},expect:{kind:'diagnostic',value:'runtime'}},
];
const suiteKey = 'shiji-compiler-project-suite-v1';
const lessonHref = '#/learn/cs-compilers/cs-compilers-6';
const stages = [
  ['tokens', '源码分词', '分词', 'file'],
  ['tree', '语法树', '语法树', 'graph'],
  ['instructions', '栈指令', '栈指令', 'layers'],
  ['execute', '执行核对', '执行', 'play'],
];
const stageTitles = { tokens: '源码如何分词', tree: '运算如何分组', instructions: '对比栈指令', execute: '逐条核对执行' };
const phaseNames = { lex: '词法错误', parse: '语法错误', bindings: '绑定错误', runtime: '执行错误' };
const tokenNames = { number: '整数', name: '变量', operator: '运算符', lparen: '左括号', rparen: '右括号' };
const variants = [['raw', '原始指令'], ['folded', '常量折叠后']];

function numericText(value) {
  return Object.is(value, -0) ? '-0' : String(value);
}

function instructionText({ op, arg }) {
  return op + (arg === undefined ? '' : ' ' + numericText(arg));
}

export function compilerProjectPage(token) {
  const restored = decodeCompilerProjectState(token);
  const initial = restored || defaultCase;
  const selected = projectCases.find(item => item.source === initial.source && item.bindings === initial.bindings);
  return `<div class="page compiler-project-page" data-computer-studio="project" data-studio-track="compiler" data-compiler-project
      data-compp-restored-folded="${initial.folded}">
    <div class="compiler-project-location"><nav class="compiler-project-crumbs" aria-label="当前位置">
      ${link('#/computer-studio/project', icon('home') + ' 项目开发')}${icon('arrow')}
      ${link(lessonHref, '编译原理')}
    </nav>${projectIndex('compiler')}</div>
    <header class="compiler-project-hero">
      <picture><source media="(max-width: 680px)" srcset="assets/compiler-acceptance-shiji-mobile.jpg" width="648" height="274">
        <img src="assets/compiler-acceptance-shiji.jpg" width="757" height="192" alt="" fetchpriority="high">
      </picture>
      <div class="compiler-project-intro">
        <h1><span>表达式</span><span>编译器实作</span></h1>
        <p>一行表达式，走完分词、语法树和栈执行。</p>
      </div>
    </header>
    <div class="compiler-project-grid">
      <nav class="compiler-project-stages" aria-label="编译步骤">
        <h2>编译步骤</h2>
        ${stages.map(([id, title, short, symbol]) => `<button type="button" data-compp-stage="${id}"
          aria-label="${title}" aria-controls="compp-visual-output" aria-pressed="${id === 'instructions'}">
          ${icon(symbol)}<span>${title}</span><span>${short}</span></button>`).join('')}
      </nav>
      <section class="compp-card compiler-project-editor" aria-labelledby="compp-input-title">
        <form data-compp-form>
          <h2 id="compp-input-title">${icon('code')} 输入表达式</h2>
          <label class="compiler-project-example" for="compp-example"><span>示例</span>
            <select id="compp-example" data-compp-example aria-label="示例表达式">
              <option value="">自定义表达式</option>
              ${projectCases.map(item => `<option value="${item.id}"${item === selected ? ' selected' : ''}>${esc(item.label)}</option>`).join('')}
            </select>
          </label>
          <label class="compiler-project-source" for="compp-source"><span>源代码</span>
            <textarea id="compp-source" data-compp-source rows="1" maxlength="${compilerProjectLimits.source}"
              autocapitalize="off" spellcheck="false" autocomplete="off">
${esc(initial.source)}</textarea>
          </label>
          <label class="compiler-project-bindings" for="compp-bindings"><span>变量绑定</span>
            <textarea id="compp-bindings" data-compp-bindings rows="1" maxlength="${compilerProjectLimits.bindings}"
              placeholder="x=2, y=3" autocapitalize="off" spellcheck="false" autocomplete="off">
${esc(initial.bindings)}</textarea>
          </label>
          <button type="submit" class="compp-primary compiler-project-run" data-compp-run>${icon('play')} 编译并执行</button>
        </form>
        <div class="compiler-project-diagnostic" data-compp-error hidden>
          <p data-compp-diagnostic role="alert"></p><button type="button" class="compp-secondary" data-compp-locate>定位错误</button>
        </div>
        <p class="compp-status" role="status" data-compp-edit-status>${token && !restored ? '这条实作链接无法恢复，已打开默认示例。' : ''}</p>
      </section>
      <section class="compp-card compiler-project-output" aria-labelledby="compp-view-title">
        <h2 id="compp-view-title" data-compp-view-title>对比栈指令</h2>
        <div id="compp-visual-output" data-compp-visual></div>
        <dl class="compiler-project-reading" aria-label="编译读数">
          <div class="compp-result"><dt>执行结果</dt><dd data-compp-result aria-live="polite"></dd></div>
          <div class="compp-count"><dt>指令条数</dt><dd><span data-compp-raw-count></span>${icon('arrow')}<span data-compp-folded-count></span></dd></div>
        </dl>
      </section>
      <section class="compp-card compiler-project-suite" aria-labelledby="compp-suite-title">
        <header><h2 id="compp-suite-title" tabindex="-1">${icon('notes')} 用例验收</h2>
          <button type="button" class="compp-primary" data-compp-suite-run>${icon('play')} 运行全部用例</button>
          <button type="button" class="compp-secondary" data-compp-download>${icon('download')} 下载项目 ZIP</button>
        </header>
        <form data-compp-suite-form novalidate>
          <label><span>用例名称</span><input name="name" maxlength="${compilerCaseNameLimit}" placeholder="如：括号优先级" required></label>
          <label><span>期望</span><select name="expect">
            <option value="number">数值</option>${Object.entries(phaseNames).map(([id,title])=>`<option value="${id}">${title}</option>`).join('')}
          </select></label>
          <label data-compp-suite-number><span>期望数值</span><input name="number" inputmode="decimal" maxlength="${compilerResultTextLimit}" placeholder="如：20"></label>
          <button type="submit" class="compp-primary" data-compp-suite-save>添加用例</button>
          <button type="button" class="compp-secondary" data-compp-suite-cancel hidden>取消编辑</button>
        </form>
        <p class="compp-suite-note">用例读取当前编辑框的表达式和变量绑定。请先手算期望，再比较两版指令。</p>
        <p class="compp-status" role="status" data-compp-suite-status></p>
        <table class="compp-suite-table"><thead><tr><th scope="col">用例</th><th scope="col">期望</th>
          <th scope="col">原始指令</th><th scope="col">折叠后</th><th scope="col">状态</th></tr></thead>
          <tbody data-compp-suite-cases></tbody></table>
      </section>
      <section class="compp-card compiler-project-acceptance" aria-labelledby="compp-delivery-title">
        <div class="compp-check-header">
          <h2 id="compp-delivery-title">${icon('check')} 交付验收</h2>
          <ul class="compp-checks" data-compp-checks></ul>
        </div>
        <nav class="compp-related" aria-label="同组输入与后续练习">
          <a data-compp-lab>${icon('flask')} 打开同组推演</a>
          <a data-compp-code>${icon('code')} 写栈机器代码</a>
          <a data-compp-share>${icon('bookmark')} 打开本次实作链接</a>
          <label class="compp-variant-choice">衔接指令
            <select data-compp-variant>
              <option value="folded"${initial.folded ? ' selected' : ''}>常量折叠后</option>
              <option value="raw"${initial.folded ? '' : ' selected'}>原始指令</option>
            </select>
          </label>
        </nav>
        <details open class="compp-local-run">
          <summary>在本机运行并扩展</summary>
          <p>解压项目，在该目录用 Node.js 运行。<code>case.json</code> 保存当前表达式，<code>fixtures/learner-cases.json</code> 保存你上方编写的用例。</p>
          <pre><code>node compile.mjs --file case.json
node --test</code></pre>
          <p>先让自写用例在本机通过，再按 README 修改运算规则并添加一条能检出回归的用例。</p>
        </details>
      </section>
    </div>
  </div>`;
}

const emptyVisual = text => `<p class="compp-empty">${text}</p>`;
const sourceRange = (start, end) => `data-compp-range="${start},${end}"`;

function tokensView(model) {
  if (!model.tokens.length) return emptyVisual('这次输入还没有生成词法单元。');
  return '<p class="compp-view-note">选中词法单元可以定位源码。区间含起点，止于终点之前。</p><ol class="compp-token-strip">'
    + model.tokens.map(({ kind, text, start, end }) => `<li><button type="button" ${sourceRange(start, end)}>
      <code>${esc(text)}</code><span>${tokenNames[kind]}</span><small>[${start}, ${end})</small>
      </button></li>`).join('') + '</ol>';
}

function treeDrawing(tree) {
  const nodes = [], edges = [];
  let leaves = 0;
  let deepest = 0;
  function place(node, depth) {
    deepest = Math.max(deepest, depth);
    const children = node.kind === 'binary' ? [node.left, node.right] : node.kind === 'unary' ? [node.operand] : [];
    const placed = children.map(child => place(child, depth + 1));
    const x = placed.length ? (placed[0].x + placed.at(-1).x) / 2 : 66 + 112 * leaves++;
    const y = 32 + depth * 68;
    const label = node.kind === 'number' ? numericText(node.value) : node.name ?? node.operator;
    nodes.push({ x, y, label });
    for (const child of placed) edges.push(`<line x1="${x}" y1="${y}" x2="${child.x}" y2="${child.y}"/>`);
    return { x, y };
  }
  place(tree, 0);
  return `<svg class="compp-tree" width="${20 + 112 * leaves}" height="${64 + 68 * deepest}" role="img"
    aria-label="${esc('语法树，根节点 ' + nodes.at(-1).label + '，共 ' + nodes.length + ' 个节点')}">
    <g class="compp-tree-edges">${edges.join('')}</g>
    <g class="compp-tree-nodes">${nodes.map(({ x, y, label }) => `<g transform="translate(${x} ${y})">
      <title>${esc(label)}</title><rect x="-46" y="-17" width="92" height="34" rx="9"/>
      <text text-anchor="middle" dominant-baseline="central"${label.length > 11 ? ' textLength="83" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(label)}</text></g>`).join('')}</g></svg>`;
}

function treeView(model) {
  if (!model.ast) return emptyVisual('修正源码后，这里会出现运算符与操作数的关系。');
  return '<p class="compp-view-note">越靠近根的运算越晚求值。常量子树求值后，可用一个数值节点代替。</p>'
    + '<div class="compp-comparison">' + [['原始语法树', model.ast], ['折叠后的语法树', model.foldedAst]]
      .map(([title, tree]) => `<div class="compp-console"><h3>${title}</h3>
        <div class="compp-tree-scroll" tabindex="0" aria-label="${title}">${treeDrawing(tree)}</div></div>`).join('') + '</div>';
}

function instructionView(model) {
  if (!model.variants) return emptyVisual('修正源码后，这里会对照生成的两组指令。');
  return '<div class="compp-comparison">' + variants.map(([id, title]) => {
    const { instructions } = model.variants[id];
    return `<div class="compp-console"><h3>${title} <span>${instructions.length} 条</span></h3>
      <ol data-compp-${id}>${instructions.map((instruction, index) => {
        const { start, end, op, arg } = instruction;
        const highlight = id === 'folded' && op === 'PUSH' && model.folds.some(fold => fold.start === start && fold.end === end && Object.is(fold.value, arg));
        return `<li><button type="button" ${sourceRange(start, end)}${highlight ? ' class="compp-folded-value"' : ''}
          aria-label="第 ${index + 1} 条 ${esc(instructionText(instruction))}，定位源码">
          <span aria-hidden="true">${index + 1}</span><code>${esc(instructionText(instruction))}</code></button></li>`;
      }).join('')}</ol></div>`;
  }).join('') + '</div>';
}

function executeView(model, cursor) {
  if (!model.variants || model.diagnostic) return emptyVisual('通过分词、语法与绑定检查后，可以逐条执行。');
  const last = Math.max(...Object.values(model.variants).map(({ frames }) => frames.length - 1));
  return `<div class="compp-frames" role="group" aria-label="执行帧">
      <button type="button" class="compp-secondary" data-compp-move="-1"${cursor === 0 ? ' disabled' : ''}>上一步</button>
      <progress max="${Math.max(1, last)}" value="${cursor}" aria-label="当前执行进度"></progress>
      <span data-compp-frame role="status">${cursor} / ${last}</span>
      <button type="button" class="compp-secondary" data-compp-move="1"${cursor === last ? ' disabled' : ''}>下一步</button>
    </div><div class="compp-comparison">${variants.map(([id, title]) => {
      const { instructions, frames } = model.variants[id];
      const frame = frames[Math.min(cursor, frames.length - 1)];
      const attempted = frame.index >= 0 ? instructionText(instructions[frame.index]) : '准备执行';
      const done = cursor >= frames.length - 1 && !frame.diagnostic;
      return `<div class="compp-console compp-stack"><h3>${title}</h3><p><code>${esc(attempted)}</code>
        ${frame.diagnostic ? ' · 执行错误' : done ? ' · 已结束' : ''}</p>
        <ol aria-label="从栈底到栈顶">${frame.stack.map((value, i) => `<li><code>${esc(numericText(value))}</code>${i === frame.stack.length - 1 ? '<span>栈顶</span>' : ''}</li>`).join('')}</ol>
        ${frame.stack.length ? '' : '<p>空栈</p>'}</div>`;
    }).join('')}</div>`;
}

function selectInput(input, start, end) {
  input.focus();
  input.setSelectionRange(start, end);
}

function actionHref(anchor, href) {
  if (href) anchor.setAttribute('href', href);
  else anchor.removeAttribute('href');
  anchor.setAttribute('aria-disabled', String(!href));
}

function storedSuite() {
  try {
    const raw=globalThis.localStorage.getItem(suiteKey);
    return raw===null ? [...exampleChecks] : checkedCompilerSuite(JSON.parse(raw));
  } catch {return [...exampleChecks];}
}

function keepCompilerSuite(cases) {
  try {globalThis.localStorage.setItem(suiteKey,JSON.stringify(cases));return true;} catch {return false;}
}

function outcomeText(result) {
  if(!result)return '—';
  if(result.kind==='number')return result.value;
  return phaseNames[result.value] ?? '未取得结果';
}

export function mountCompilerProject(root, { signal } = {}) {
  const find = name => root.querySelector('[data-compp-' + name + ']');
  const source = find('source');
  const bindings = find('bindings');
  const example = find('example');
  const error = find('error');
  const editStatus = find('edit-status');
  const visual = find('visual');
  const stageButtons = Array.from(root.querySelectorAll('[data-compp-stage]'));
  const downloadButtons = Array.from(root.querySelectorAll('[data-compp-download]'));
  const share = find('share');
  const variant = find('variant');
  const suiteForm=find('suite-form');
  const suiteStatus=find('suite-status');
  const suiteRun=find('suite-run');
  const suiteSave=find('suite-save');
  const suiteCancel=find('suite-cancel');
  const name=suiteForm.elements.namedItem('name');
  const expect=suiteForm.elements.namedItem('expect');
  const number=suiteForm.elements.namedItem('number');
  let cases=storedSuite(), outcomes=[], editing=null;
  let folded = root.dataset.comppRestoredFolded === 'true';
  let stage = 'instructions', cursor = 0, diagnostic, model, current, downloading = false, dirty = false;
  const inputState = () => ({ source: source.value, bindings: bindings.value, folded });

  function renderSuiteFields() {
    find('suite-number').hidden=expect.value!=='number';
    suiteSave.textContent=editing===null?'添加用例':'更新用例';
    suiteSave.disabled=editing===null && cases.length>=compilerCaseLimit;
    suiteCancel.hidden=editing===null;
  }

  function renderSuite() {
    suiteRun.disabled=!cases.length;
    find('suite-cases').innerHTML=cases.map((entry,index)=>{
      const outcome=outcomes[index];
      const state=outcome ? outcome.passed?'passed':'failed' : 'waiting';
      const result=outcome ? outcome.passed?'通过':'待修改' : '待运行';
      return '<tr><th scope="row"><strong>'+esc(entry.name)+'</strong>'
        +'<p><code>'+esc(entry.input.source || '（空表达式）')+'</code>'
        +(entry.input.bindings?' · <code>'+esc(entry.input.bindings)+'</code>':'')+'</p>'
        +'<div class="compp-case-actions"><button type="button" data-compp-case-load="'+index+'" aria-label="编辑 '+esc(entry.name)+'">编辑</button>'
        +'<button type="button" data-compp-case-delete="'+index+'" aria-label="删除 '+esc(entry.name)+'">删除</button></div></th>'
        +'<td data-label="期望">'+esc(outcomeText(entry.expect))+'</td><td data-label="原始指令">'+esc(outcomeText(outcome?.raw))
        +'</td><td data-label="折叠后">'+esc(outcomeText(outcome?.folded))+'</td><td data-label="状态"><span data-compp-case-state="'
        +state+'">'+result+'</span></td></tr>';
    }).join('') || '<tr><td colspan="5">填写期望后添加第一条用例。</td></tr>';
    renderSuiteFields();
  }

  function resetSuiteEditor() {
    editing=null;
    suiteForm.reset();
    renderSuiteFields();
  }

  function savedSuite(verb) {
    outcomes=[];
    const saved=keepCompilerSuite(cases);
    resetSuiteEditor();
    renderSuite();
    suiteStatus.textContent=verb+'，已保存 '+cases.length+' / '+compilerCaseLimit+' 条。'
      +(saved?'':' 当前浏览器无法保存，仍可下载本次用例。');
  }

  function saveSuiteCase() {
    try {
      const value=expect.value==='number'?{kind:'number',value:number.value}:{kind:'diagnostic',value:expect.value};
      const item=checkedCompilerExpectation({name:name.value,input:inputState(),expect:value});
      const next=[...cases];
      if(editing===null)next.push(item);
      else next[editing]=item;
      cases=checkedCompilerSuite(next);
      savedSuite(editing===null?'已添加用例':'已更新用例');
      name.focus({preventScroll:true});
    } catch (cause) {suiteStatus.textContent=cause.message;}
  }

  function editSuiteCase(index) {
    const entry=cases[index];
    if(!entry)return;
    editing=index;
    source.value=entry.input.source;
    bindings.value=entry.input.bindings;
    name.value=entry.name;
    expect.value=entry.expect.kind==='number'?'number':entry.expect.value;
    number.value=entry.expect.kind==='number'?entry.expect.value:'';
    changeInput();
    compile();
    editStatus.textContent='正在编辑用例「'+entry.name+'」，修改后在验收区更新。';
    renderSuiteFields();
    source.focus();
  }

  function renderActions() {
    actionHref(find('lab'), dirty ? null : compilerReplayHref(current));
    actionHref(find('code'), dirty ? null : compilerCodingHref(current));
    actionHref(share, dirty ? null : compilerProjectHref(current));
    for (const button of downloadButtons) button.disabled = downloading || dirty;
  }

  function renderVisual() {
    for (const button of stageButtons) button.setAttribute('aria-pressed', String(button.dataset.comppStage === stage));
    find('view-title').textContent = stageTitles[stage];
    const views = { tokens: tokensView, tree: treeView, instructions: instructionView, execute: executeView };
    visual.innerHTML = views[stage](model, cursor);
  }

  function compile() {
    current = inputState();
    dirty = false;
    cursor = 0;
    model = analyzeExpression(current.source, current.bindings);
    const { raw, folded: optimized } = model.variants || {};
    diagnostic = model.diagnostic || raw?.diagnostic || optimized?.diagnostic;
    const matching = !diagnostic && typeof raw?.result === 'number' && Object.is(raw.result, optimized.result);
    error.hidden = !diagnostic;
    find('diagnostic').textContent = diagnostic
      ? `${phaseNames[diagnostic.phase]} [${diagnostic.start}, ${diagnostic.end}) ${diagnostic.message}` : '';
    find('raw-count').textContent = raw?.instructions.length ?? '—';
    find('folded-count').textContent = optimized?.instructions.length ?? '—';
    find('result').textContent = matching ? numericText(raw.result) : '—';
    const checks = [
      [Boolean(raw) && !diagnostic, '编译与执行通过', '编译与执行待核对'],
      [Boolean(raw) && optimized.instructions.length < raw.instructions.length, '指令条数减少', '无指令减少'],
      [matching, '两版结果一致', '两版结果待核对'],
    ];
    find('checks').innerHTML = checks.map(([pass, yes, no]) => `<li${pass ? ' class="compp-pass"' : ''}>
      ${icon(pass ? 'check' : 'minus')}${pass ? yes : no}</li>`).join('');
    renderVisual();
    renderActions();
  }

  function changeInput() {
    dirty = source.value !== current.source || bindings.value !== current.bindings;
    editStatus.textContent = dirty ? '输入已更改，重新编译后更新读数与链接。' : '';
    error.hidden = dirty || !diagnostic;
    const selected = projectCases.find(item => item.source === source.value && item.bindings === bindings.value);
    example.value = selected?.id ?? '';
    renderActions();
  }
  function on(type, handler) { root.addEventListener(type, handler, { signal }); }

  on('input', event => {
    if (event.target === source || event.target === bindings) changeInput();
  });
  on('change', event => {
    if (event.target===expect) {renderSuiteFields();return;}
    if (event.target === variant) {
      folded = variant.value === 'folded';
      if (!dirty) {
        current = inputState();
        renderActions();
      }
      return;
    }
    if (event.target !== example) return;
    const selected = projectCases.find(item => item.id === example.value);
    if (!selected) { source.focus(); return; }
    source.value = selected.source;
    bindings.value = selected.bindings;
    editStatus.textContent = '';
    compile();
  });
  on('submit', event => {
    if (event.target===suiteForm) {
      event.preventDefault();
      saveSuiteCase();
      return;
    }
    if (event.target !== find('form')) return;
    event.preventDefault();
    editStatus.textContent = '';
    compile();
  });
  on('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button===suiteRun) {
      outcomes=cases.map(entry=>compareCompilerCase(entry,analyzeExpression));
      renderSuite();
      suiteStatus.textContent=outcomes.filter(item=>item.passed).length+' / '+cases.length+' 条用例通过';
    } else if(button===suiteCancel) {
      resetSuiteEditor();
      suiteStatus.textContent='已退出用例编辑。';
      name.focus();
    } else if(button.hasAttribute('data-compp-case-load')) {
      editSuiteCase(Number(button.dataset.comppCaseLoad));
    } else if(button.hasAttribute('data-compp-case-delete')) {
      const index=Number(button.dataset.comppCaseDelete);
      if(cases[index]) {
        cases=cases.filter((_,position)=>position!==index);
        savedSuite('已删除用例');
        name.focus({preventScroll:true});
      }
    } else if (button.dataset.comppStage) {
      stage = button.dataset.comppStage;
      renderVisual();
    } else if (button.dataset.comppMove) {
      const direction = button.dataset.comppMove;
      cursor += Number(direction);
      renderVisual();
      const next = root.querySelector(`[data-compp-move="${direction}"]:not(:disabled)`);
      (next || root.querySelector('[data-compp-move]:not(:disabled)'))?.focus();
    } else if (button.hasAttribute('data-compp-locate') && diagnostic && !dirty) {
      selectInput(diagnostic.phase === 'bindings' ? bindings : source, diagnostic.start, diagnostic.end);
    } else if (button.dataset.comppRange) {
      if (dirty) find('run').focus();
      else selectInput(source, ...button.dataset.comppRange.split(',').map(Number));
    } else if (button.hasAttribute('data-compp-download') && !downloading && !dirty) {
      downloading = true;
      renderActions();
      const status = suiteStatus;
      status.textContent = '正在准备项目文件…';
      try {
        if (!await downloadCompilerProject(current,cases)) throw new Error('Archive not downloaded');
        status.textContent = '已生成项目 ZIP，解压后可运行随附测试。';
      } catch {
        status.textContent = '项目下载失败，请重试。';
      } finally {
        downloading = false;
        renderActions();
      }
    }
  });
  compile();
  renderSuite();
}
