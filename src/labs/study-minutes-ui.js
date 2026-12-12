import { esc, icon, link } from '../components/ui.js';
import { studyMinutesCodingHref } from '../tools/coding-foundation-bridge.js';
import { encodeStudyMinutesConfig, studyMinutesPlan } from '../tools/study-minutes-trace.js';
import { bindPlayback } from './playback.js';

const lab = '#/experiments/studyMinutes';
const controlLesson = '#/learn/cs-programming/programming-control';
const nextProject = '#/learn/cs-cli-project/cs-cli-project-aggregate';
const languages = {pseudocode:'伪代码',javascript:'JavaScript',python:'Python'};
const fieldNames = {index:'下标',item:'当前用时',total:'合计',result:'返回值'};
const lineNames = {
  call:'接收输入',initTotal:'设置合计初值',initIndex:'从下标 0 开始',guard:'判断还有记录吗',read:'读取当前记录',
  reset:'把合计清零',checkMinimum:'比较最低用时',add:'更新合计',advance:'移动到下一项',return:'返回合计',
};
export const studyMinutesDefinition = {
  label:'第一段程序推演台',
  subject:'cs',
  intro:'逐行观察记录如何变成合计，再用 JavaScript 或 Python 复算同组输入。',
};

function codeLink() {
  return '<a class="study-trace-primary" data-sm-code href="#/code/study-minutes">' + icon('code') + '写代码复算</a>';
}

export function studyMinutesPage(back,related) {
  return '<div class="page study-trace-page" data-lab="studyMinutes"><header class="study-trace-hero"><div class="study-trace-copy">'
    + '<nav aria-label="实验位置">' + link('#/computer-visual/catalogue/start','‹ 计算机入门','text-link')
    + '<a class="text-link" data-return-typing href="#/computer-studio/typing">‹ 返回打字训练</a>' + back + '</nav>'
    + '<h1><span>第一段</span><wbr><span>程序推演台</span></h1><p>从一组学习记录开始，逐行看清变量怎样变化。</p><div class="study-trace-actions">'
    + codeLink() + link(controlLesson,icon('book')+'课堂讲解','study-trace-outline') + '</div></div>'
    + '<picture class="study-trace-hero-art"><source media="(max-width: 700px)" srcset="assets/study-minutes-shiji-mobile.webp" '
    + 'width="460" height="273"><img src="assets/study-minutes-shiji.webp" width="595" height="292" alt="拾迹按下单步键，指着一组学习用时" '
    + 'fetchpriority="high"></picture></header><section aria-label="学习用时推演"><div id="simulation-host"></div></section>'
    + related + '</div>';
}

export function studyMinutesThumbnail() {
  return '<img class="study-trace-thumb" src="assets/study-minutes-shiji.webp" alt="拾迹按下单步键" width="130" height="64" loading="lazy">';
}

function buttons(type,group,choices) {
  return '<div class="study-trace-buttons" role="group" aria-label="' + group + '">'
    + Object.entries(choices).map(([key,label])=>'<button type="button" data-sm-' + type + '="' + key
      + '" aria-pressed="false">' + label + '</button>').join('') + '</div>';
}

function workspace(embedded) {
  return '<div class="study-trace-workspace" data-sm-workspace>'
    + '<div class="study-trace-setup">' + buttons('task','统计要求',{total:'累计用时',filtered:'按门槛累计'})
    + '<div class="study-trace-input"><span data-sm-summary></span><details id="study-minutes-edit" data-sm-edit>'
    + '<summary>' + icon('settings') + '编辑记录</summary><form novalidate>'
    + '<label>分钟列表<textarea name="minutes" rows="2" maxlength="600" spellcheck="false"></textarea></label>'
    + '<p>用逗号或空格分隔整数，最多 60 项，每项 0 至 1440。留空表示没有记录。</p>'
    + '<label data-sm-minimum>最低用时（分钟）<input name="minimum" type="number" min="0" max="1440" step="1"></label>'
    + '<button type="submit" class="study-trace-primary">应用输入</button><p role="alert" data-sm-error></p></form></details></div>'
    + buttons('variant','程序版本',{correct:'正确程序',reset:'每轮清零'}) + '</div>'
    + '<div class="study-trace-panels"><section class="study-trace-code"><h2>' + icon('code') + '程序与当前行</h2>'
    + buttons('lang','示范代码语言',languages)
    + '<div class="study-trace-source" data-sm-source tabindex="0" aria-label="逐行示范代码"><ol data-sm-lines></ol></div>'
    + '<p class="study-trace-line-note" data-sm-next></p></section>'
    + '<section class="study-trace-state"><h2>' + icon('layers') + '变量与执行分支</h2>'
    + '<div class="study-trace-array"><strong>输入记录</strong><div class="study-trace-entries" data-sm-entries></div></div>'
    + '<dl class="study-trace-values" data-sm-variables>'
    + Object.entries(fieldNames).map(([id,label])=>'<div><dt>'+label+'</dt><dd data-sm-value="'+id+'"></dd></div>').join('')
    + '</dl><div class="study-trace-frame" data-sm-frame><strong data-sm-frame-title></strong><p data-sm-frame-note></p></div>'
    + '<div class="study-trace-branches" aria-label="最近的判断结果" data-sm-branches hidden><span data-sm-condition></span>'
    + '<svg viewBox="0 0 100 64" aria-hidden="true"><circle cx="8" cy="32" r="4"/>'
    + '<path d="M8,32H30Q38,32 38,23Q38,12 48,12H93" data-sm-path="true"/>'
    + '<path d="M8,32H30Q38,32 38,41Q38,52 48,52H93" data-sm-path="false"/></svg>'
    + '<div><strong data-sm-true></strong><strong data-sm-false></strong></div></div><p class="study-trace-compare" data-sm-compare hidden></p></section>'
    + '<div class="study-trace-play" role="group" aria-label="程序步进控制">'
    + '<div class="study-trace-actions"><button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" class="study-trace-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button></div>'
    + '<label class="study-trace-seek" for="study-minutes-progress"><span>步进 <output data-playback-position></output></span>'
    + '<input id="study-minutes-progress" type="range" min="0" value="0" step="1" data-playback-range></label>'
    + '<button type="button" data-playback="reset">回到开头</button></div></div>'
    + '<div class="study-trace-next"><p>轨迹来自示范程序。写好自己的函数后，可在代码工作台运行同一组测试。</p><nav aria-label="接着练习">'
    + (embedded ? codeLink() : '') + '<a data-sm-replay href="' + lab + '">复现当前步骤</a>'
    + link(nextProject,'继续做本机学习报告 ' + icon('arrow')) + '</nav></div></div>';
}

function explanation(frame,plan) {
  const {line,before,after,condition,operands} = frame;
  switch (line) {
    case 'call': return '传入 '+plan.config.minutes.length+' 条用时记录。接下来初始化函数内的变量。';
    case 'initTotal': return '将合计设为 0，空列表最后会返回这个初值。';
    case 'initIndex': return '第一条记录的下标是 0。读取记录之前，当前用时为空。';
    case 'guard': return operands[0]+' < '+operands[1]+' 为'+(condition?'真，读取当前记录。':'假，退出循环。');
    case 'read': return '读取第 '+(after.index+1)+' 条记录，当前用时为 '+after.item+' 分钟。';
    case 'reset': return '错误版本提前抹掉已累计的 '+before.total+' 分钟，合计现在是 0。';
    case 'checkMinimum': return operands[0]+' ≥ '+operands[1]+' 为'+(condition?'真，这条记录计入合计。':'假，跳过累加。');
    case 'add': return '合计 '+before.total+' + '+after.item+' → '+after.total+' 分钟。';
    case 'advance': return '下标从 '+before.index+' 移到 '+after.index+'，再回到循环判断。';
    case 'return': return '函数交回 '+after.result+' 分钟，执行结束。';
    default: return '';
  }
}

function parsedMinutes(value) {
  const raw = value.trim();
  if (!raw) return [];
  const items = raw.split(/\s*(?:[,，、]|\s+)\s*/u);
  if (items.some(item=>!/^\d{1,4}$/u.test(item))) return null;
  return items.map(Number);
}

export function mountStudyMinutes(host,{chapterId,session,onSuspend}={}) {
  const page = host.closest('.study-trace-page');
  host.innerHTML = workspace(!page);
  const scope = page || host;
  const q = selector => host.querySelector(selector);
  const langButtons = [...host.querySelectorAll('[data-sm-lang]')];
  const form = q('[data-sm-edit] form');
  const edit = q('[data-sm-edit]');
  const section = q('[data-sm-workspace]');
  const list = q('[data-sm-lines]');
  const entryBar = q('[data-sm-entries]');
  const frameArea = q('[data-sm-frame]');
  const compare = q('[data-sm-compare]');
  const branches = q('[data-sm-branches]');
  const replay = q('[data-sm-replay]');
  const code = scope.querySelector('[data-sm-code]');
  const reasons = {
    true:q('[data-sm-true]'), false:q('[data-sm-false]'),
  };
  const initial = session?.parameters || (chapterId==='programming-errors' ? {variant:'reset'} : undefined);
  let plan = studyMinutesPlan(initial) ?? studyMinutesPlan();
  let language = Object.hasOwn(languages,session?.language) ? session.language : 'pseudocode';
  let minimum = plan.config.task==='filtered' ? plan.config.minimum : (session?.minimum??25);
  let reference = plan.result;
  let token = '';
  let step = 0;

  function prepare() {
    const {config} = plan;
    reference = config.variant==='reset' ? studyMinutesPlan({...config,variant:'correct'}).result : plan.result;
    form.elements.minutes.value = config.minutes.join(', ');
    form.elements.minimum.value = minimum;
    q('[data-sm-minimum]').hidden = config.task!=='filtered';
    q('[data-sm-summary]').innerHTML = (config.minutes.length
      ? config.minutes.slice(0,4).map(value=>'<span>'+value+'</span>').join(' ') : '空列表')
      + (config.minutes.length > 4 ? ' 共 '+config.minutes.length+' 条' : '')
      + (config.task==='filtered' ? ' 最低 '+config.minimum+' 分钟' : '');
    q('[data-sm-error]').textContent='';
    for (const type of ['task','variant']) {
      for (const button of host.querySelectorAll('[data-sm-'+type+']')) {
        button.setAttribute('aria-pressed',String(button.getAttribute('data-sm-'+type)===config[type]));
      }
    }
    entryBar.innerHTML = config.minutes.map((value,index)=>'<button type="button" data-sm-entry="'+index+'"'
      + ' aria-label="第 '+(index+1)+' 条记录，'+value+' 分钟" aria-pressed="false">'+value+'</button>').join('')
      || '<span>暂无记录</span>';
    code.href = studyMinutesCodingHref(config);
    token = encodeStudyMinutesConfig(config);
    renderCode();
  }

  function renderCode() {
    const rows = plan.lines.filter(line=>line[language]);
    list.dataset.smLanguage=language;
    list.innerHTML = rows.map((line,index)=>'<li data-sm-line="'+line.id+'"><span aria-hidden="true">'+(index+1)+'</span><code>'
      +esc(line[language])+'</code></li>').join('');
    for (const button of langButtons) button.setAttribute('aria-pressed',String(button.dataset.smLang===language));
  }

  function paint(nextStep) {
    step = nextStep;
    const frame = plan.frames[step];
    const active = frame.line==='guard'||frame.line==='advance' ? frame.before.index : frame.after.index;
    section.dataset.smStep=String(step);
    replay.href = lab+'/replay/'+token+'/'+step;
    frameArea.dataset.smFrame=frame.line;
    const activeRow = list.querySelector('[data-sm-line="'+frame.line+'"]');
    list.querySelector('[aria-current="step"]')?.removeAttribute('aria-current');
    activeRow?.setAttribute('aria-current','step');
    for (const [key,value] of Object.entries(frame.after)) {
      const output = q('[data-sm-value="'+key+'"]');
      output.textContent = value ?? (key==='result' ? '未返回' : '—');
      output.parentElement.toggleAttribute('data-sm-changed',value!==frame.before[key]);
    }
    const visibleEntry = active!==null && (frame.line!=='guard'||frame.condition);
    for (const button of entryBar.querySelectorAll('[data-sm-entry]')) {
      button.setAttribute('aria-pressed',String(Boolean(visibleEntry && Number(button.dataset.smEntry)===active)));
    }
    const selected = entryBar.querySelector('[aria-pressed="true"]');
    if (selected && selected.offsetLeft+selected.offsetWidth>entryBar.scrollLeft+entryBar.clientWidth) {
      entryBar.scrollLeft=selected.offsetLeft;
    } else if (selected && selected.offsetLeft<entryBar.scrollLeft) {
      entryBar.scrollLeft=selected.offsetLeft;
    }
    q('[data-sm-frame-title]').textContent = lineNames[frame.line];
    q('[data-sm-frame-note]').textContent = explanation(frame,plan);
    q('[data-sm-next]').textContent = frame.next ? '下一行 · '+lineNames[frame.next] : '已执行到返回';
    let decision = step;
    while (decision>=0 && plan.frames[decision].condition===null) decision--;
    branches.hidden=decision<0;
    if (!branches.hidden) {
      const {line,condition} = plan.frames[decision];
      const guard = line==='guard';
      const when = decision===step ? '' : '上次判断 · ';
      q('[data-sm-condition]').textContent = when+(guard ? '还有记录吗？' : '达到最低用时吗？');
      reasons.true.textContent = guard ? '循环继续' : '计入合计';
      reasons.false.textContent = guard ? '返回结果' : '跳过累加';
      branches.dataset.smChoice=String(condition);
      reasons.true.toggleAttribute('data-sm-chosen',condition);
      reasons.false.toggleAttribute('data-sm-chosen',!condition);
    }
    compare.hidden = plan.config.variant!=='reset' || frame.line!=='return';
    compare.textContent = compare.hidden ? '' : '当前返回 '+plan.result+' 分钟。正确版本返回 '+reference+' 分钟。';
  }

  prepare();
  const player = bindPlayback(q('.study-trace-play'),{
    getMax:()=>plan.frames.length-1,
    initialStep:session?.step===Number.MAX_SAFE_INTEGER ? 0 : (session?.step??0),
    interval:540,
    onFrame:paint,
  });

  function change(config) {
    const next = studyMinutesPlan(config);
    if (!next) return false;
    plan=next;
    if (plan.config.task==='filtered') minimum=plan.config.minimum;
    prepare();
    player.reset();
    return true;
  }

  function submit(event) {
    event.preventDefault();
    const minutes = parsedMinutes(form.elements.minutes.value);
    const lower = plan.config.task==='filtered' ? form.elements.minimum.valueAsNumber : 0;
    if (!minutes || !change({...plan.config,minutes,minimum:lower})) {
      q('[data-sm-error]').textContent = '请检查分钟列表和最低用时。允许范围为 0 到 1440 的整数，最多 60 条记录。';
      return;
    }
    edit.open=false;
    edit.querySelector('summary').focus();
  }

  function click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const {smTask,smVariant,smLang,smEntry} = button.dataset;
    if (smTask && smTask!==plan.config.task) change({...plan.config,task:smTask,minimum});
    if (smVariant && smVariant!==plan.config.variant) change({...plan.config,variant:smVariant});
    if (smLang && language!==smLang) {
      language=smLang;
      renderCode();
      paint(step);
    }
    if (smEntry!==undefined) {
      const index = plan.frames.findIndex(frame=>frame.line==='read' && frame.after.index===Number(smEntry));
      if (index>=0) player.seek(index);
    }
  }
  function editOpened() {
    if (edit.open) player.pause();
  }
  host.addEventListener('click',click);
  form.addEventListener('submit',submit);
  edit.addEventListener('toggle',editOpened);
  return ()=>{
    onSuspend?.({parameters:plan.config,step,language,minimum});
    player.dispose();
    host.removeEventListener('click',click);
    form.removeEventListener('submit',submit);
    edit.removeEventListener('toggle',editOpened);
  };
}
