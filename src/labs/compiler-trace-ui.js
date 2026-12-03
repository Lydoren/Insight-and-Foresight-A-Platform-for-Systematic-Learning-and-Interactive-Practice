import { esc, icon, link } from '../components/ui.js';
import { analyzeExpression, expressionCompilerCases } from '../tools/expression-compiler.js';
import { compilerProjectHref, compilerProjectLimits } from '../tools/compiler-project-state.js';
import { compilerCodingCase, compilerCodingHref, storeCompilerCodingCase } from '../tools/coding-lab-bridge.js';
import { bindPlayback } from './playback.js';

export const compilerTraceDefinition = {label:'表达式编译推演台',subject:'cs'};
const phases = {lex:'词法', tree:'语法树', code:'栈指令', execute:'执行'};
const phaseKeys = Object.keys(phases);
const diagnostics = {lex:'词法错误',parse:'语法错误',bindings:'绑定错误',runtime:'运行错误'};
const tokenLabels = {number:'整数',name:'变量名',operator:'运算符',lparen:'左括号',rparen:'右括号'};
const opNotes = {
  PUSH:'把常数压入栈顶。', LOAD:'从变量绑定读取数值并压入栈顶。',
  ADD:'先弹出右值，再弹出左值，把左值加右值的结果压回栈。',
  SUB:'先弹出右值，再弹出左值，把左值减右值的结果压回栈。',
  MUL:'先弹出右值，再弹出左值，把乘积压回栈。',
  DIV:'先弹出右值，再弹出左值，把左值除以右值的结果压回栈。',
  NEG:'把栈顶数值变号。',
};
const entryCase = expressionCompilerCases[0];
const lessonEntries = {
  'cs-compilers-1':{phase:'lex',caseId:'variables'},
  'cs-compilers-2':{phase:'tree',caseId:'priority'},
  'cs-compilers-4':{phase:'code',caseId:'variables'},
  'cs-compilers-5':{phase:'code',caseId:'constant',folded:true},
  'cs-compilers-6':{phase:'execute',caseId:'constant'},
};

export function compilerTracePage(back, related) {
  return '<div class="page compiler-page" data-lab="compilerTrace">'
    + '<nav class="cp-crumb" aria-label="实验位置">' + link('#/computer-visual',icon('flask')+'可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span aria-current="page">表达式编译推演台</span>' + back + '</nav>'
    + '<header class="cp-hero"><div><h1><span>表达式编译</span><wbr>推演台</h1><p><span class="cp-wide-intro">从一个表达式，</span>看字符<span class="cp-wide-intro">如何</span>变成指令。</p></div>'
    + '<picture><source media="(max-width:600px)" srcset="assets/compiler-observatory-mobile.webp">'
    + '<img src="assets/compiler-observatory.webp" width="859" height="287" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>' + related + '</div>';
}

export function compilerTraceThumbnail() {
  return '<img class="cp-thumbnail" src="assets/compiler-observatory.webp" width="859" height="287" loading="lazy" alt="表达式语法树">';
}

const numberText = value => Object.is(value,-0) ? '−0' : String(value);
const sourceText = (text, marker) => !text ? '<span>尚未输入</span>' : !marker ? esc(text)
  : esc(text.slice(0,marker.start)) + '<mark>' + (esc(text.slice(marker.start,marker.end)) || '∣')
    + '</mark>' + esc(text.slice(marker.end));
const nodeName = node => node.kind === 'number' ? numberText(node.value) : node.kind === 'name' ? node.name : node.operator;
const childNodes = node => node.kind === 'binary' ? [node.left,node.right] : node.kind === 'unary' ? [node.operand] : [];
const instructionText = ({op,arg}) => op + (arg === undefined ? '' : ' ' + numberText(arg));

function editor() {
  return '<details class="cp-editor"><summary>' + icon('code') + '<span>表达式</span>'
    + '<code data-cp-preview></code></summary><form data-cp-form>'
    + '<label for="cp-example">案例</label><select id="cp-example">'
    + expressionCompilerCases.map(({id,label}) => '<option value="'+esc(id)+'">'+esc(label)+'</option>').join('')
    + '<option value="custom">自定义表达式</option></select>'
    + '<label for="cp-source">源表达式</label><textarea id="cp-source" rows="2" maxlength="'+compilerProjectLimits.source+'" spellcheck="false"></textarea>'
    + '<label for="cp-bindings">变量初值</label><textarea id="cp-bindings" rows="1" maxlength="'+compilerProjectLimits.bindings+'" spellcheck="false" placeholder="例 x=2, d=3"></textarea>'
    + '<button type="submit" class="cp-compile">' + icon('play') + '开始编译</button>'
    + '<label class="cp-fold"><input type="checkbox" id="cp-fold">使用常量折叠</label>'
    + '<p data-cp-edit-status role="status"></p></form></details>';
}

function presentation(onSave) {
  return '<div class="cp-board"><nav class="cp-phases" aria-label="编译阶段">'
    + Object.entries(phases).map(([id,label]) => '<button type="button" data-cp-phase="'+id+'">'+label+'</button>').join('')+'</nav>'
    + '<section class="cp-stage" aria-labelledby="cp-stage-heading"><div class="cp-stage-top"><h2 id="cp-stage-heading"></h2>'
    + '<div class="cp-source"><span>源码</span><code data-cp-source></code></div></div>'
    + '<p class="cp-diagnostic" data-cp-diagnostic role="status" hidden></p>'
    + '<div class="cp-playback" data-cp-playback hidden><div role="group" aria-label="推演播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">播放</button></div>'
    + '<label class="sr-only" for="cp-step">逐步进度</label><input id="cp-step" data-playback-range type="range" min="0" max="0" value="0">'
    + '<output data-playback-position for="cp-step"></output></div>'
    + '<div data-cp-panel></div><p class="cp-explanation" data-cp-explanation role="status"></p></section>'
    + '<section class="cp-compare"><h2>优化前后</h2><div data-cp-compare></div></section>'
    + '<section class="cp-extension"><h2>写一个栈机器</h2>'
    + '<p>用 JavaScript 或 Python 解释数值指令。先弹出右操作数，再弹出左操作数。</p>'
    + '<div data-cp-code-action></div>'
    + '<a class="text-link" data-cp-project href="'+compilerProjectHref()+'">用当前输入做编译器实作 '+icon('arrow')+'</a>'
    + (onSave ? '<button type="button" data-cp-save>保存推演记录</button><span role="status" data-cp-save-status></span>' : '')
    + '</section></div>';
}

function layoutTree(tree) {
  const items = [];
  let leaf = 0;
  let depth = 0;
  function place(node,level,parent) {
    const item = {node,index:items.length,x:0,y:34 + level*78,parent};
    items.push(item);
    depth = Math.max(depth,level);
    const children = childNodes(node).map(child => place(child,level+1,item));
    item.x = children.length ? children.reduce((sum,child)=>sum+child.x,0)/children.length : 48 + leaf++*82;
    return item;
  }
  place(tree,0,null);
  return {items,width:96+Math.max(0,leaf-1)*82,height:78+depth*78};
}

function treeChart(layout, selected) {
  const edges = layout.items.filter(item => item.parent).map(({x,y,parent}) => {
    const dx = x-parent.x, dy = y-parent.y;
    return '<span class="cp-edge" aria-hidden="true" style="--x:'+parent.x+'px;--y:'+parent.y+'px;--length:'
      + Math.hypot(dx,dy).toFixed(2)+'px;--angle:'+Math.atan2(dy,dx).toFixed(4)+'rad"></span>';
  }).join('');
  const nodes = layout.items.map(({node,index,x,y,parent}) => {
    const name = nodeName(node);
    const prefix = parent ? nodeName(parent.node)+' 的子节点 ' : '根节点 ';
    return '<button type="button" class="cp-node cp-node-'+node.kind+(index===0?' cp-node-root':'')
      +'" data-cp-node="'+index+'" aria-label="'+esc(prefix+name)+'" aria-pressed="'+(index===selected)+'"'
      +' title="'+esc(name)+'" style="--x:'+x+'px;--y:'+y+'px">'+esc(name)+'</button>';
  }).join('');
  return '<div class="cp-tree-scroll" tabindex="0" role="region" aria-label="可滚动的语法树"><div class="cp-tree-canvas" style="--tree-width:'
    +layout.width+'px;--tree-height:'+layout.height+'px">'+edges+nodes+'</div></div>';
}

function tokenChart(tokens, step) {
  const list = tokens.map((token,index) => '<li><button type="button" class="cp-token cp-token-'+token.kind
    +(index>=step?' cp-token-unread':'')+'" data-cp-token="'+index+'"'
    +(index===step-1?' aria-current="step"':'')+'><strong>'+esc(token.text)+'</strong><span>'+tokenLabels[token.kind]+'</span></button></li>').join('');
  return list ? '<ol class="cp-tokens" aria-label="源码中的标记">'+list+'</ol>' : '';
}

function instructionList(instructions, active, lastReachable) {
  return '<ol class="cp-instructions" aria-label="栈指令">'+instructions.map((item,index) => {
    const key = lastReachable === undefined ? 'data-cp-instruction' : 'data-cp-to-instruction';
    return '<li><button type="button" '+key+'="'+index+'" aria-pressed="'+(index===active)+'"'
      +(lastReachable!==undefined&&index>lastReachable?' disabled':'')+'>'
      + '<code>'+esc(instructionText(item))+'</code></button></li>';
  }).join('')+'</ol>';
}

function describeNode(node, report) {
  if (report.source === entryCase.source && node.kind === 'binary' && node.operator === '*') return '乘法先组成子树，再与 2 相加。';
  const arithmeticName = {'+':'加法','-':'减法','*':'乘法','/':'除法'};
  if (node.kind === 'binary') return '先求两个子树的值，再做'+arithmeticName[node.operator]+'。';
  if (node.kind === 'unary') return node.operator === '-' ? '先求子树的值，再将数值变号。' : '一元加号保留子树的数值。';
  if (node.kind === 'name') return '执行到这里时，从变量绑定读取 '+node.name+'。';
  return '这个节点提供常数 '+numberText(node.value)+'。';
}

function unavailable() {
  return '<p class="cp-empty">修正错误并重新编译后，可以继续这个阶段。</p>';
}

const scrollPosition = element => element && {scrollLeft:element.scrollLeft,scrollTop:element.scrollTop};

function revealSelection(box, selector, previous) {
  if (previous) {
    box.scrollLeft = previous.scrollLeft;
    box.scrollTop = previous.scrollTop;
  }
  const selected = box.querySelector(selector);
  if (!selected) return;
  const visible = box.getBoundingClientRect();
  const item = selected.getBoundingClientRect();
  if (item.left < visible.left || item.right > visible.right) {
    box.scrollLeft += (item.left+item.right-visible.left-visible.right)/2;
  }
  if (item.top < visible.top || item.bottom > visible.bottom) {
    box.scrollTop += (item.top+item.bottom-visible.top-visible.bottom)/2;
  }
}

export function mountCompilerTrace(host, {chapterId,session,onSave,onSuspend}={}) {
  const entry = lessonEntries[chapterId] ?? {phase:'tree',caseId:'priority'};
  const parameters = session?.parameters;
  let preset = expressionCompilerCases.find(item=>item.id===(parameters?.caseId ?? entry.caseId)) ?? entryCase;
  let source = typeof parameters?.source === 'string' ? parameters.source : preset.source;
  let bindingText = typeof parameters?.bindings === 'string' ? parameters.bindings : preset.bindings;
  let phase = phaseKeys.includes(parameters?.phase) ? parameters.phase : entry.phase;
  let folded = typeof parameters?.folded === 'boolean' ? parameters.folded : Boolean(entry.folded);
  let report = analyzeExpression(source,bindingText);
  let treeChoice = 0;
  let codeChoice = 0;
  let disposed = false;

  host.innerHTML = '<div class="cp-lab">' + editor() + presentation(onSave) + '</div>';
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const details = q('.cp-editor');
  const form = q('[data-cp-form]');
  const examples = q('#cp-example');
  const input = q('#cp-source');
  const bindings = q('#cp-bindings');
  const folding = q('#cp-fold');
  const status = q('[data-cp-edit-status]');
  const panel = q('[data-cp-panel]');
  const diagnosticNode = q('[data-cp-diagnostic]');
  const stageHeading = q('#cp-stage-heading');
  const sourceNode = q('[data-cp-source]');
  const explanation = q('[data-cp-explanation]');
  const comparison = q('[data-cp-compare]');
  const narrow = matchMedia('(max-width:780px)');
  const syncDetails = () => { details.open = !narrow.matches; };
  syncDetails();
  narrow.addEventListener('change',syncDetails);

  input.value = source;
  bindings.value = bindingText;
  folding.checked = folded;
  examples.value = parameters?.caseId === 'custom' ? 'custom' : preset.id;
  markEditorErrors();

  const activeVariant = () => report.variants?.[folded?'folded':'raw'];
  let activeTree = null;
  function refreshTree() {
    const tree = folded ? report.foldedAst : report.ast;
    activeTree = tree ? layoutTree(tree) : null;
    treeChoice = !folded && report.source===entryCase.source ? 2 : 0;
  }
  refreshTree();
  if (phase==='tree' && activeTree?.items[session?.selection]) treeChoice = session.selection;
  if (phase==='code' && activeVariant()?.instructions[session?.selection]) codeChoice = session.selection;

  function phaseLimit() {
    if (phase === 'lex') return report.tokens.length;
    if (phase === 'execute') return Math.max(0,(activeVariant()?.frames.length ?? 1)-1);
    return 0;
  }

  function diagnosticsFor(frame) {
    const item = report.diagnostic ?? frame?.diagnostic;
    diagnosticNode.hidden = !item;
    diagnosticNode.textContent = item ? diagnostics[item.phase] + ' · ' + item.message : '';
    if (item) {
      const where = item.phase==='bindings'?bindingText:source;
      const line = where.slice(0,item.start).split('\n');
      diagnosticNode.textContent += ' 第 '+line.length+' 行，第 '+(line.at(-1).length+1)+' 列。';
    }
    return item?.phase==='bindings'?null:item;
  }

  function renderPhase(step) {
    const variant = activeVariant();
    const frame = phase === 'execute' ? variant?.frames[step] : null;
    const issue = diagnosticsFor(frame);
    const currentInstruction = phase==='execute' ? frame?.index : codeChoice;
    const token = phase==='lex' ? report.tokens[step-1] : null;
    const marker = token ?? issue ?? (phase==='tree' ? activeTree?.items[treeChoice]?.node : variant?.instructions[currentInstruction]);
    stageHeading.textContent = phases[phase];
    sourceNode.innerHTML = sourceText(source,marker);
    q('[data-cp-preview]').textContent = source || '未输入';
    for (const button of root.querySelectorAll('[data-cp-phase]')) {
      if (button.dataset.cpPhase === phase) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    q('[data-cp-playback]').hidden = phaseLimit()===0;
    explanation.textContent = '';
    if (phase==='lex') {
      panel.innerHTML = tokenChart(report.tokens,step);
      explanation.textContent = token
        ? '标记 '+step+' / '+report.tokens.length+' · '+tokenLabels[token.kind]+' '+token.text
        : '逐步读取标记，观察连续数字和变量名怎样分组。';
    } else if (phase==='tree' && activeTree) {
      const previous = scrollPosition(panel.querySelector('.cp-tree-scroll'));
      panel.innerHTML = treeChart(activeTree,treeChoice);
      revealSelection(panel.querySelector('.cp-tree-scroll'),'[aria-pressed="true"]',previous);
      explanation.textContent = describeNode(activeTree.items[treeChoice].node,report);
    } else if (phase==='code' && variant) {
      panel.innerHTML = instructionList(variant.instructions,codeChoice);
      explanation.textContent = opNotes[variant.instructions[codeChoice]?.op] || '';
    } else if (phase==='execute' && variant) {
      const previous = scrollPosition(panel.querySelector('.cp-instructions'));
      const cells = frame.stack.map(value=>'<li>'+esc(numberText(value))+'</li>').join('');
      const done = frame.index===variant.instructions.length-1 && !frame.diagnostic;
      panel.innerHTML = '<div class="cp-execution">'+instructionList(variant.instructions,frame.index,variant.frames.length-2)
        +'<section class="cp-stack"><h3>数值栈</h3>'+(cells?'<ol aria-label="从栈底到栈顶">'+cells+'</ol>':'<p>空栈</p>')
        +(done?'<p class="cp-result" data-cp-result>结果 '+esc(numberText(variant.result))+'</p>':'')+'</section></div>';
      revealSelection(panel.querySelector('.cp-instructions'),'[aria-pressed="true"]',previous);
      explanation.textContent = report.diagnostic?.phase==='bindings' ? '修正变量初值并重新编译后再执行。'
        : frame.diagnostic ? '在这条指令停止。数值栈保留出错前的状态。'
        : frame.index<0?'从空栈开始，使用「下一步」执行第一条指令。':opNotes[variant.instructions[frame.index].op];
    } else {
      panel.innerHTML = unavailable();
    }
    updateComparison();
    updateCoding(phase==='execute' && step===phaseLimit() && step>0 && variant?.result!==null);
  }

  function updateComparison() {
    const {variants} = report;
    if (!variants) { comparison.textContent = '生成栈指令后可以对照两个版本。'; return; }
    const amount = (label,variant) => '<span>'+label+' <strong>'+variant.instructions.length+'</strong> 条指令</span>';
    comparison.innerHTML = amount('原版',variants.raw)+'<span aria-hidden="true">→</span>'+amount('折叠版',variants.folded);
  }

  function updateCoding(ready) {
    const state = { source, bindings:bindingText, folded };
    const codeHref = ready ? compilerCodingHref(state) : null;
    q('[data-cp-project]').href = compilerProjectHref(state);
    q('[data-cp-code-action]').innerHTML = codeHref
      ? link(codeHref,'用本次指令做编程练习 '+icon('arrow'),'cp-transfer')
      : link('#/code/expression-stack-machine','打开栈机器练习 '+icon('arrow'),'text-link');
  }

  const playback = bindPlayback(root,{getMax:phaseLimit, interval:850, initialStep:session?.step, onFrame:renderPhase});
  function markEditorErrors() {
    const failed = report.diagnostic?.phase;
    input.setAttribute('aria-invalid', String(failed==='lex'||failed==='parse'));
    bindings.setAttribute('aria-invalid', String(failed==='bindings'));
  }

  function compile(event) {
    event?.preventDefault();
    playback.pause();
    source = input.value;
    bindingText = bindings.value;
    report = analyzeExpression(source,bindingText);
    codeChoice = 0;
    refreshTree();
    const errorPhase = report.diagnostic?.phase;
    markEditorErrors();
    if (errorPhase==='lex') phase = 'lex';
    else if (errorPhase==='parse') phase = 'tree';
    status.textContent = report.diagnostic?.message || '已重新编译。';
    playback.reset();
  }

  function change(event) {
    if (event.target === examples) {
      const next = expressionCompilerCases.find(item=>item.id===examples.value);
      if (!next) { input.focus(); return; }
      preset = next;
      input.value = next.source;
      bindings.value = next.bindings;
      compile();
    } else if (event.target === folding) {
      playback.pause();
      folded = folding.checked;
      codeChoice = 0;
      refreshTree();
      playback.reset();
    }
  }
  function draft() {
    examples.value = 'custom';
    input.removeAttribute('aria-invalid');
    bindings.removeAttribute('aria-invalid');
    status.textContent = '点击「开始编译」应用修改。';
  }

  function saveSnapshot() {
    return {
      parameters:{caseId:expressionCompilerCases.find(item=>item.source===source&&item.bindings===bindingText)?.id ?? 'custom',
        source,bindings:bindingText,phase,folded},
      step:playback.state().step,
      selection:phase==='tree'?treeChoice:phase==='code'?codeChoice:undefined,
    };
  }

  async function click(event) {
    const target = event.target.closest('button,a');
    if (!target) return;
    if (target.dataset.cpPhase) {
      playback.pause();
      phase = target.dataset.cpPhase;
      playback.reset();
    } else if (target.dataset.cpToken !== undefined) {
      playback.seek(Number(target.dataset.cpToken)+1);
      q('[data-cp-token="'+target.dataset.cpToken+'"]')?.focus({preventScroll:true});
    } else if (target.dataset.cpNode !== undefined) {
      treeChoice = Number(target.dataset.cpNode);
      renderPhase(0);
      q('[data-cp-node="'+treeChoice+'"]')?.focus({preventScroll:true});
    } else if (target.dataset.cpInstruction !== undefined) {
      codeChoice = Number(target.dataset.cpInstruction);
      renderPhase(0);
      q('[data-cp-instruction="'+codeChoice+'"]')?.focus({preventScroll:true});
    } else if (target.dataset.cpToInstruction !== undefined) {
      const index = Number(target.dataset.cpToInstruction);
      playback.seek(index+1);
      q('[data-cp-to-instruction="'+index+'"]')?.focus({preventScroll:true});
    } else if (target.classList.contains('cp-transfer') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      const record = compilerCodingCase(target.getAttribute('href')?.split('/').at(-1));
      if (record) storeCompilerCodingCase({ input:record.input, expected:record.expected });
    } else if (target.hasAttribute('data-cp-save') && !target.disabled) {
      playback.pause();
      target.disabled = true;
      const saveStatus = q('[data-cp-save-status]');
      const snap = saveSnapshot();
      const variant = activeVariant();
      const frame = phase==='execute' ? variant?.frames[snap.step] : null;
      try {
        const saved = await onSave({type:'compilerTrace',parameters:snap.parameters,result:{step:snap.step,
          instructionCount:variant?.instructions.length ?? 0, diagnostic:report.diagnostic ?? frame?.diagnostic ?? null,
          ...(frame && frame.index===variant.instructions.length-1 && !frame.diagnostic ? {value:variant.result} : {})}});
        if (!disposed) saveStatus.textContent = saved===false?'保存失败。':'推演记录已保存。';
      } catch {
        if (!disposed) saveStatus.textContent = '保存失败。';
      } finally {
        if (!disposed) target.disabled = false;
      }
    }
  }

  form.addEventListener('submit',compile);
  form.addEventListener('change',change);
  input.addEventListener('input',draft);
  bindings.addEventListener('input',draft);
  root.addEventListener('click',click);
  return () => {
    onSuspend?.(saveSnapshot());
    disposed = true;
    playback.dispose();
    form.removeEventListener('submit',compile);
    form.removeEventListener('change',change);
    input.removeEventListener('input',draft);
    bindings.removeEventListener('input',draft);
    root.removeEventListener('click',click);
    narrow.removeEventListener('change',syncDetails);
  };
}
