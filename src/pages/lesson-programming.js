import { button, esc, icon, link } from '../components/ui.js';
import { bindCodePaint } from '../components/code-paint.js';
import { programmingTasks } from '../content/programming-practice.js';
import { introTopic } from '../content/introductory-path.js';
import { programmingFrames } from '../tools/programming-frames.js';
import { bindCodingEditorTyping } from '../tools/coding-editor-typing.js';
import { runLearnerCode } from '../tools/code-runner.js';

const limit = 12000;
const names = { javascript:'JavaScript', python:'Python' };
const btn = (name, text, extra='') => `<button type="button" data-pp-${name} ${extra}>${text}</button>`;
const show = value => JSON.stringify(value);
const example = (label, name) => `<div><span>${label}</span><strong data-pp-${name}></strong></div>`;

export function renderProgramming({chapter,course,key,chapters,index,nextCourse}, state, goalReturn) {
  const task = programmingTasks[chapter.id];
  if (!task) return '';
  const next = chapters[index+1];
  const onward = next ? ['#/learn/'+course.id+'/'+next.id,'下一节 · '+(introTopic(next.id) || next.title)]
    : goalReturn ? [goalReturn.hash,'回到目标路线']
    : nextCourse ? ['#/learn/'+nextCourse.id+'/'+nextCourse.chapterId,'下一课 · '+nextCourse.title]
    : ['#/computer','回到课程路线'];
  return `<section class="pp-panel" data-programming="${esc(chapter.id)}" data-shiji="programming"
    data-key="${esc(key)}" data-completed="${state.completed.includes(key)}" data-solved="false" data-running="false"
    aria-labelledby="pp-heading">
    <div class="pp-head"><h2 id="pp-heading">${icon('code')}${esc(task.title)}</h2>
      ${btn('reset',icon('refresh')+'重练')}</div>
    <div class="pp-reset" hidden>
      <span>恢复当前语言的初始代码？会清除这份修改，保留学习进度。</span>
      ${btn('cancel','取消')}${btn('confirm','恢复初始代码')}
    </div>
    <p class="pp-goal"><strong data-pp-start></strong> ${esc(task.goal)}</p>
    <div class="pp-desk">
      <div class="pp-work">
        <div class="pp-editor">
          <div class="pp-tools" role="group" aria-label="编程语言">
            ${Object.entries(names).map(([id,name])=>btn('lang="'+id+'"',name)).join('')}
            ${btn('focus','定位改动行')}
          </div>
          <div class="pp-body">
            <div class="pp-band" aria-hidden="true"></div>
            <pre class="pp-lines" aria-hidden="true"></pre>
            <div class="pp-surface">
              <div class="pp-paint" aria-hidden="true"><pre></pre></div>
              <textarea id="pp-source" wrap="off" dir="ltr" rows="2" maxlength="${limit}"
                spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"
                aria-describedby="pp-help" aria-label="编辑程序"></textarea>
            </div>
          </div>
        </div>
        <div class="pp-actions">
          ${btn('run',icon('play')+'运行代码')}${btn('stop','停止运行','hidden')}
          ${btn('check',icon('check')+'核对 4 组')}
        </div>
      </div>
      <div class="pp-trace" role="group" aria-label="参考步骤">
        <div class="pp-trace-head"><h3>目标推演</h3><span data-pp-step></span></div>
        <div class="pp-model" aria-live="polite" aria-atomic="true"></div>
        <div class="pp-pager"><div class="pp-dots" role="group" aria-label="选择步骤"></div>
          ${btn('next','下一步'+icon('arrow'))}</div>
      </div>
    </div>
    <div class="pp-cases" role="group" aria-label="切换测试输入">
      ${task.cases.map((c,i)=>btn('case="'+i+'"',esc(c.label))).join('')}
    </div>
    <div class="pp-values">${example('输入','input')}${example('实际','actual')}${example('目标','target')}</div>
    <div class="pp-response">
      <span data-pp-feedback role="status" aria-live="polite"></span>
      ${btn('edit','回到代码','hidden')}
    </div>
    <details class="pp-console" hidden><summary>查看程序输出</summary><pre></pre></details>
    <div class="pp-success" hidden><span data-pp-record></span>${link(onward[0],esc(onward[1])+icon('arrow'))}</div>
    <details class="pp-guide">
      <summary data-pp-hint>查看提示</summary>
      <p data-pp-tip></p>
      <details><summary>对照参考写法</summary><pre data-pp-answer></pre></details>
      <p id="pp-help">编辑框里可以改整段代码。按 Ctrl 或 ⌘ 加回车运行当前输入。核对时会测试全部四组输入。目标推演展示解题思路，实际结果由你的程序计算。</p>
      <p data-pp-draft></p>
    </details>
  </section>`;
}

// Keep practice drafts separate from the coding workspace and from progress.
// An unavailable browser store should never prevent editing or running code.
function readDraft(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    return typeof value?.language==='string' && Object.hasOwn(names,value.language) && ['javascript','python'].every(lang =>
      typeof value[lang]==='string' && value[lang].length<=limit) ? value : null;
  } catch { return null; }
}

function resultText(result) {
  if (!result) return '—';
  if (!result.ok) return '未返回';
  const text = show(result.value);
  return text.length > 110 ? text.slice(0,108)+'…' : text;
}

function explainError(result) {
  const position = result.line ? '第 '+result.line+' 行' : '程序';
  if (result.kind==='compile') return position+'有语法错误。检查括号、引号、冒号和缩进。'+result.error;
  if (result.kind==='runtime') return position+'运行出错。检查变量名、类型和返回值。'+result.error;
  if (result.kind==='input') return '请先写好 solve(input) 函数，再运行。';
  return result.error;
}

export function mountProgramming(main) {
  const panel = main.querySelector('[data-programming]');
  if (!panel) return;
  const {programming:id,key} = panel.dataset;
  const task = programmingTasks[id];
  const find = selector => panel.querySelector(selector);
  const control = name => find('[data-pp-'+name+']');
  const source = find('#pp-source');
  const confirmation = find('.pp-reset');
  const success = find('.pp-success');
  const examples = [...panel.querySelectorAll('[data-pp-case]')];
  const controller = new AbortController();
  const {signal} = controller;
  const storageKey = 'shiji:programming:1:'+id;
  const draft = readDraft(storageKey) ?? {
    language:'javascript', javascript:task.languages.javascript.starter, python:task.languages.python.starter,
  };
  const snippet = () => task.languages[draft.language];
  let selected = 0;
  let step = 0;
  let frames;
  let job;
  let results = [];
  let line = 1;
  let verified = false;
  const paint = bindCodePaint({source, gutter:find('.pp-lines'), paint:find('.pp-paint'), print:find('.pp-paint pre'), signal});
  bindCodingEditorTyping(source,{language:()=>draft.language,signal});
  const draftNote = '两种语言分别保留草稿，关闭本标签页后清除。';
  control('draft').textContent = draftNote;

  function save() {
    draft[draft.language] = source.value;
    try {
      sessionStorage.setItem(storageKey,JSON.stringify(draft));
      control('draft').textContent = draftNote;
    } catch {
      control('draft').textContent = '浏览器无法保存草稿。离开本课前请复制代码。';
    }
  }

  function markLine() {
    const y = line-1;
    const style = getComputedStyle(source);
    const height = parseFloat(style.lineHeight);
    const top = parseFloat(style.paddingTop)+y*height-source.scrollTop;
    find('.pp-band').style.top = top+'px';
  }

  function displaySource() {
    source.value = draft[draft.language];
    source.setAttribute('aria-label',names[draft.language]+' 代码编辑区');
    const count = source.value.split('\n').length;
    line = Math.min(count,snippet().focus);
    panel.dataset.language = draft.language;
    panel.classList.toggle('pp-short',count<=4);
    panel.style.setProperty('--pp-rows',Math.min(10,Math.max(5,count)));
    for (const el of panel.querySelectorAll('[data-pp-lang]')) {
      el.setAttribute('aria-pressed',String(el.dataset.ppLang===draft.language));
    }
    control('focus').textContent = '第 '+snippet().focus+' 行';
    control('tip').textContent = task.hint[draft.language];
    control('answer').textContent = snippet().solution;
    find('.pp-guide details').open = false;
    paint(draft.language);
    source.scrollLeft = 0;
    source.scrollTop = Math.max(0,(line-3)*parseFloat(getComputedStyle(source).lineHeight));
    markLine();
  }

  function focusLine(at=snippet().focus) {
    const lines = source.value.split('\n');
    const index = Math.min(lines.length,at)-1;
    const start = lines.slice(0,index).reduce((sum,row)=>sum+row.length+1,0);
    source.focus({preventScroll:true});
    source.setSelectionRange(start+lines[index].search(/\S|$/u),start+lines[index].length);
    line = index+1;
    source.scrollTop = Math.max(0,(line-3)*parseFloat(getComputedStyle(source).lineHeight));
    markLine();
    source.scrollIntoView({block:'center',behavior:'instant'});
  }

  function displayFrame(reset=false) {
    if (reset) {
      frames = programmingFrames(id,task.cases[selected].input);
      step = 0;
      find('.pp-dots').innerHTML = frames.map((_,i)=>
        btn('frame="'+i+'"','','aria-label="查看第 '+(i+1)+' 步"')).join('');
    }
    const {value,note,expression} = frames[step];
    control('step').textContent = (step+1)+' / '+frames.length;
    find('.pp-model').innerHTML = (expression ? '<span>'+esc(expression)+'</span>' : '')
      + '<b class="pp-gem"><strong class="pp-crystal'+(show(value).length>6?' is-wide':'')+'">'+esc(show(value))+'</strong></b>'
      + '<p>'+esc(note)+'</p>';
    for (const el of panel.querySelectorAll('[data-pp-frame]')) {
      el.setAttribute('aria-pressed',String(Number(el.dataset.ppFrame)===step));
    }
    control('next').innerHTML = step+1===frames.length ? '重播'+icon('refresh') : '下一步'+icon('arrow');
  }

  function tell(message,kind='ready') {
    control('feedback').textContent = message;
    panel.dataset.state = kind;
    const edit = control('edit');
    edit.hidden = kind!=='fail';
    if (!edit.hidden) {
      const reported = results[selected]?.line;
      const target = Number.isInteger(reported) && reported>0 ? reported : snippet().focus;
      edit.dataset.ppEdit = Math.min(target,source.value.split('\n').length);
      edit.textContent = '回到第 '+edit.dataset.ppEdit+' 行';
    }
  }

  function showSuccess() {
    success.hidden = !verified;
    panel.dataset.solved = String(verified);
    control('record').innerHTML = !verified ? '' : panel.dataset.completed==='true'
      ? icon('check')+' 已完成本节'
      : button('complete',icon('check')+' 记录本节完成','', 'data-key="'+esc(key)+'"');
  }

  function showResult() {
    const sample = task.cases[selected];
    const result = results[selected];
    const original = source.value===snippet().starter;
    control('start').textContent = original ? '先运行，再修正第 '+snippet().focus+' 行。' : '';
    control('input').textContent = show(sample.input);
    control('actual').textContent = resultText(result);
    control('target').textContent = show(sample.expected);
    const consoleBox = find('.pp-console');
    consoleBox.hidden = !result?.log.length;
    consoleBox.querySelector('pre').textContent = result?.log.join('\n') || '';
    examples.forEach((el,i)=>{
      const item = results[i];
      const state = item ? item.pass ? 'pass' : 'fail' : 'new';
      el.dataset.result = state;
      el.setAttribute('aria-pressed',String(i===selected));
      el.setAttribute('aria-label',task.cases[i].label+'，'+({pass:'通过',fail:'未通过',new:'未运行'})[state]);
    });
    showSuccess();
    if (verified) return tell('4 组输入全部通过。'+sample.why,'pass');
    if (!result) return tell(original
      ? '先运行初始代码，再改第 '+snippet().focus+' 行，对照实际结果和目标。'
      : '代码已修改，运行当前一组或核对全部 4 组。');
    if (!result.ok) return tell(explainError(result),'fail');
    const count = results.filter(r=>r?.pass).length;
    const prefix = results.filter(Boolean).length===examples.length ? count+' / 4 通过。' : '';
    tell(prefix+(result.pass ? '这组正确。'+sample.why+' 再核对全部 4 组。'
      : '这组还没通过。'+sample.why+' '+task.hint[draft.language]),result.pass?'pass':'fail');
  }

  function clearResults() {
    results = [];
    verified = false;
    showResult();
  }

  function busy(active) {
    panel.dataset.running = String(active);
    control('run').hidden = active;
    control('stop').hidden = !active;
    source.readOnly = active;
    for (const el of panel.querySelectorAll('[data-pp-lang],[data-pp-check],[data-pp-case],[data-pp-reset],[data-pp-focus]')) {
      el.disabled = active;
    }
  }

  async function run(all) {
    if (job || signal.aborted) return;
    confirmation.hidden = true;
    const current = new AbortController();
    job = current;
    const {language} = draft;
    const code = source.value;
    const group = all ? examples.map((_,i)=>i) : [selected];
    if (all) clearResults();
    busy(true);
    try {
      for (const i of group) {
        tell(names[language]+' 正在运行「'+task.cases[i].label+'」'+(all?' '+(i+1)+' / 4':'')+'…');
        const result = await runLearnerCode({language, source:code, input:task.cases[i].input},{signal:current.signal});
        if (current.signal.aborted || signal.aborted || current!==job) return;
        const pass = result.ok && show(result.value)===show(task.cases[i].expected);
        results[i] = {...result, pass};
        if (!result.ok && result.kind!=='runtime') break;
      }
      const failed = results.findIndex(r=>r && !r.pass);
      if (all && failed>=0 && failed!==selected) {
        selected = failed;
        displayFrame(true);
      }
      verified = (all || verified) && failed<0 && results.filter(r=>r?.pass).length===examples.length;
      showResult();
      const output = verified ? success : find('.pp-response');
      output.scrollIntoView({block:'nearest',behavior:'instant'});
    } catch {
      clearResults();
      tell('这次没有取得运行结果，请重试。','fail');
    } finally {
      if (job===current) {
        job = null;
        busy(false);
      }
    }
  }

  function stop() {
    if (!job) return;
    job.abort();
    job = null;
    busy(false);
    clearResults();
    tell('已停止运行，代码仍保留。');
  }

  panel.addEventListener('click',event=>{
    const el = event.target.closest('button');
    if (!el || el.disabled) return;
    const data = el.dataset;
    if ('ppStop' in data) return stop();
    if ('ppNext' in data || 'ppFrame' in data) {
      step = 'ppFrame' in data ? Number(data.ppFrame) : (step+1)%frames.length;
      return displayFrame();
    }
    if (job) return;
    if ('ppFocus' in data) return focusLine();
    if ('ppEdit' in data) return focusLine(Number(data.ppEdit));
    if ('ppRun' in data || 'ppCheck' in data) return void run('ppCheck' in data);
    if ('ppCase' in data) {
      selected = Number(data.ppCase);
      displayFrame(true);
      return showResult();
    }
    if ('ppLang' in data && data.ppLang!==draft.language) {
      draft.language = data.ppLang;
      confirmation.hidden = true;
      displaySource();
      save();
      return clearResults();
    }
    if ('ppReset' in data || 'ppConfirm' in data) {
      if ('ppReset' in data && source.value!==snippet().starter) {
        confirmation.hidden = false;
        return control('cancel').focus({preventScroll:true});
      }
      confirmation.hidden = true;
      draft[draft.language] = snippet().starter;
      selected = 0;
      displaySource();
      save();
      displayFrame(true);
      clearResults();
      control('reset').focus({preventScroll:true});
    }
    if ('ppCancel' in data) {
      confirmation.hidden = true;
      control('reset').focus({preventScroll:true});
    }
  },{signal});

  source.addEventListener('keydown',event=>{
    if (event.key!=='Enter' || (!event.metaKey && !event.ctrlKey) || event.isComposing || event.keyCode===229) return;
    event.preventDefault();
    void run(false);
  },{signal});
  source.addEventListener('input',()=>{
    confirmation.hidden = true;
    save();
    clearResults();
    paint(draft.language);
  },{signal});
  source.addEventListener('scroll',markLine,{signal});
  function caret() {
    if (document.activeElement!==source) return;
    line = source.value.slice(0,source.selectionStart).split('\n').length;
    markLine();
  }
  document.addEventListener('selectionchange',caret,{signal});
  window.addEventListener('resize',markLine,{signal});
  displaySource();
  displayFrame(true);
  showResult();
  return {
    restore(root) {
      const fresh = root.querySelector('[data-programming]');
      if (fresh?.dataset.key!==key) return false;
      panel.dataset.completed = fresh.dataset.completed;
      success.querySelector('a').replaceWith(fresh.querySelector('.pp-success a'));
      fresh.replaceWith(panel);
      showSuccess();
      return true;
    },
    dispose() {
      controller.abort();
      job?.abort();
    },
  };
}
