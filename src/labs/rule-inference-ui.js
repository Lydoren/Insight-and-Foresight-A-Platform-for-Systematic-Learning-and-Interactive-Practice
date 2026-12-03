import { esc, icon, link } from '../components/ui.js';
import { bindPlayback } from './playback.js';
import { ruleFacts, ruleScenarios } from './rule-inference.js';

export const ruleInferenceDefinition = { label: '规则推理台', subject: 'cs' };
const labType = 'ruleInference';
const nodeMark = known => '<span class="ri-mark" aria-hidden="true">'+(known?'✓':'○')+'</span>';

export function ruleInferencePage(back, related) {
  return '<div class="page rule-inference-page" data-lab="ruleInference">'
    +'<header class="ri-hero"><div><h1>规则推理台</h1><p>从已知事实出发，逐条核对推理依据。</p></div>'
    +'<img src="assets/rule-inference-observatory.webp" width="1480" height="493" alt=""></header>'
    +'<div id="simulation-host"></div><nav class="ri-return" aria-label="返回学习入口">'
    +link('#/computer-visual',icon('flask')+' 全部可视化实验','text-link')+back+'</nav>'+related+'</div>';
}

export function ruleInferenceThumbnail() {
  return '<svg viewBox="0 0 180 110" role="img" aria-label="两个事实汇入同一条推理规则">'
    +'<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'
    +'<path d="M40 31C58 31 56 55 77 55M40 79C58 79 56 55 77 55m28 0h28m-6-6 6 6-6 6"/>'
    +'<rect x="15" y="19" width="25" height="24" rx="5"/><rect x="15" y="67" width="25" height="24" rx="5"/>'
    +'<rect x="77" y="41" width="28" height="28" rx="6"/><rect x="133" y="41" width="32" height="28" rx="6"/></g></svg>';
}

function factCard(fact, known) {
  return '<li class="ri-fact'+(known?' is-proven':'')+'" data-ri-fact="'+esc(fact)+'">'
    +nodeMark(known)+'<span>'+esc(ruleFacts[fact])+'</span><span class="sr-only">'+(known?'已证实':'待证')+'</span></li>';
}

function boardColumn(title, symbol, content, css) {
  return '<section class="ri-column '+css+'"><h3>'+icon(symbol)+esc(title)+'</h3><ul>'+content+'</ul></section>';
}

function boardMarkup(scenario, frame, selected) {
  const allConclusions = [...new Set([...scenario.rules.map(rule=>rule.conclusion),...(scenario.queries??[])])]
    .filter(fact=>!scenario.initial.includes(fact));
  const rules = scenario.rules.map(rule => {
    const applied=frame.derivations.some(item=>item.ruleId===rule.id);
    return '<li><button class="ri-rule-chip'+(applied?' is-applied':'')+'" type="button" data-ri-rule="'+rule.id+'"'
      +' aria-label="查看规则 '+rule.id+'，结论 '+esc(ruleFacts[rule.conclusion])+'" aria-pressed="'+(selected===rule.id)+'">'
      +rule.id+(applied?'<span class="sr-only">已应用</span>':'')+'</button></li>';
  }).join('');
  return '<svg data-ri-wires class="ri-wires" aria-hidden="true" focusable="false"></svg>'
    +boardColumn('已知事实','cube',scenario.initial.map(fact=>factCard(fact,true)).join(''),'ri-seeds')
    +boardColumn('规则','settings',rules,'ri-rules')
    +boardColumn('推导事实','graph',allConclusions.map(fact=>factCard(fact,frame.known.includes(fact))).join(''),'ri-conclusions');
}

function detailMarkup(rule, frame) {
  const fired = frame.derivations.some(entry=>entry.ruleId===rule.id);
  const enabled = rule.premises.every(fact=>frame.known.includes(fact));
  const conclusionKnown = frame.known.includes(rule.conclusion);
  const status = fired ? '已应用' : conclusionKnown ? '结论已证实' : enabled ? '可应用' : '等待前提';
  return '<div class="ri-rule-heading"><strong>'+rule.id+'</strong><span>'+status+'</span></div>'
    +'<ol class="ri-premises">'+rule.premises.map((fact,index)=>{
      const known=frame.known.includes(fact);
      return '<li>'+nodeMark(known)+'前提 '+(index+1)+'：'+esc(ruleFacts[fact])
        +'<span class="sr-only">'+(known?'已满足':'待证')+'</span></li>';
    }).join('')+'</ol><p class="ri-conclusion" data-proven="'+conclusionKnown+'"><strong>结论</strong> '
    +esc(ruleFacts[rule.conclusion])+'</p>';
}

function outcomeMarkup(frame) {
  const facts = values => values.map(value=>esc(ruleFacts[value])).join('、');
  const conflicts = frame.conflicts.map(pair=>'<li>'+facts(pair)+'</li>').join('');
  return '<div class="ri-state-row is-proven">'+nodeMark(true)+'<p><strong>已证实</strong> '+facts(frame.known)+'</p></div>'
    +'<div class="ri-state-row">'+nodeMark(false)+'<p><strong>待证</strong> '+(facts(frame.unproven)||'无')+'</p></div>'
    +(conflicts?'<div class="ri-conflicts"><strong>证据冲突</strong><ul>'+conflicts+'</ul></div>':'');
}

function logMarkup(scenario, frame) {
  const initial = scenario.initial.map(fact=>esc(ruleFacts[fact])).join('、');
  return '<ol class="ri-log-list"><li>载入已知事实：'+initial+'。</li>'
    +frame.derivations.map(({ruleId,conclusion})=>'<li>应用 <b>'+ruleId+'</b>，推出<strong> '+esc(ruleFacts[conclusion])+'</strong>。</li>').join('')+'</ol>'
    +(frame.halted?'<p class="ri-halt">已停止。当前规则无法继续添加新事实。</p>':'');
}

function wireMarkup(board, scenario, frame, selected) {
  const svg = board.querySelector('[data-ri-wires]');
  const box = board.getBoundingClientRect();
  if (!svg || !box.width || !box.height) return;
  const nodes = new Map([...board.querySelectorAll('[data-ri-rule],[data-ri-fact]')]
    .map(node=>[node.dataset.riFact??node.dataset.riRule,node.getBoundingClientRect()]));
  function wire(from, to, tone, offset=0) {
    const a = nodes.get(from), b = nodes.get(to);
    if (!a || !b) return '';
    const rightward = a.left < b.left;
    const x = (rightward?a.right:a.left)-box.left;
    const endX = (rightward?b.left:b.right)-box.left;
    const y = a.top-box.top+a.height/2+offset;
    const endY = b.top-box.top+b.height/2+offset;
    const middle = (x+endX)/2;
    const arrow = tone==='is-result'?' marker-end="url(#ri-proof-arrow)"':'';
    return '<path class="'+tone+'"'+arrow+' d="M'+x+' '+y+' C'+middle+' '+y+' '+middle+' '+endY+' '+endX+' '+endY+'"/>';
  }
  svg.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
  svg.innerHTML = '<defs><marker id="ri-proof-arrow" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="8" refY="5" orient="auto"><path d="M1 1 9 5 1 9" fill="none" stroke="#ffd755" stroke-width="2"/></marker></defs>'
    +scenario.rules.map(rule=>{
    const active=rule.id===selected;
    return rule.premises.map(fact=>wire(fact,rule.id,active&&frame.known.includes(fact)?'is-ready':'',scenario.initial.includes(fact)?0:-9)).join('')
      +wire(rule.id,rule.conclusion,active&&frame.known.includes(rule.conclusion)?'is-result':'',8);
  }).join('');
}

const controls = '<div class="ri-timeline" role="group" aria-label="推理播放控制">'
  +'<label class="sr-only" for="ri-progress">推理进度</label><input id="ri-progress" data-playback-range type="range" min="0" max="2" value="0" step="1">'
  +'<output for="ri-progress" data-playback-position>0 / 2</output>'
  +'<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
  +'<button type="button" data-playback="next">下一步</button><button type="button" data-playback="reset">重置</button></div>';

export function mountRuleInference(host, { onSave, onSuspend, session } = {}) {
  let scenario = ruleScenarios.find(item=>item.id===session?.parameters?.scenario)??ruleScenarios[0];
  let frame = scenario.frames[0];
  let selected = scenario.rules[0].id;
  let disposed = false;
  host.innerHTML = '<section class="ri-lab" aria-label="规则推理实验">'
    +'<div class="ri-tabs" role="group" aria-label="推理情境">'
    +ruleScenarios.map(item=>'<button type="button" data-ri-case="'+item.id+'" aria-pressed="false">'+item.title+'</button>').join('')+'</div>'
    +'<div class="ri-workarea"><div class="ri-board" data-ri-board></div><section class="ri-detail" aria-label="当前规则">'
    +'<h3>'+icon('notes')+'当前规则</h3><div data-ri-detail></div></section></div>'+controls
    +'<div class="ri-reads"><section class="ri-card"><h3>'+icon('notes')+'推导日志</h3><div data-ri-log></div></section>'
    +'<section class="ri-card"><h3>'+icon('layers')+'状态</h3><div data-ri-outcome></div></section></div>'
    +'<section class="ri-notes ri-card"><h3>观察与解释</h3><p data-ri-prompt></p><label class="sr-only" for="ri-note">记录观察</label>'
    +'<textarea id="ri-note" maxlength="1200" placeholder="记录前提、规则及结论如何变化…"></textarea>'
    +(onSave?'<div><button type="button" data-ri-save>保存实验记录</button><span role="status" data-ri-save-status></span></div>':'')+'</section></section>';
  const root = host.querySelector('.ri-lab');
  const q = selector => root.querySelector(selector);
  const board = q('[data-ri-board]');
  const note = q('#ri-note');
  note.value=typeof session?.observation==='string'?session.observation:'';
  const redrawWires = () => wireMarkup(board, scenario, frame, selected);
  function draw(activeId) {
    selected = activeId;
    board.innerHTML = boardMarkup(scenario,frame,selected);
    q('[data-ri-detail]').innerHTML = detailMarkup(scenario.rules.find(rule=>rule.id===selected),frame);
    redrawWires();
  }
  const playback = bindPlayback(root, {
    getMax:()=>scenario.frames.length-1,
    initialStep:session?.step,
    interval:720,
    onState(timeline) {
      q('[data-playback="play"]').disabled=timeline.total===0;
      q('[data-playback-range]').disabled=timeline.total===0;
    },
    onFrame(step) {
      frame=scenario.frames[step];
      draw(frame.firing?.ruleId??frame.nextRule??scenario.rules[0].id);
      q('[data-ri-log]').innerHTML=logMarkup(scenario,frame);
      q('[data-ri-outcome]').innerHTML=outcomeMarkup(frame);
      q('[data-ri-prompt]').textContent=scenario.observation;
      for(const control of root.querySelectorAll('[data-ri-case]')) {
        control.setAttribute('aria-pressed',String(control.dataset.riCase===scenario.id));
      }
    },
  });
  const sizeObserver = globalThis.ResizeObserver ? new ResizeObserver(redrawWires) : null;
  sizeObserver?.observe(board);
  async function click(event) {
    const choice = event.target.closest('[data-ri-case]');
    if (choice) {
      const next = ruleScenarios.find(item=>item.id===choice.dataset.riCase);
      if (next===scenario) return;
      scenario=next;
      playback.reset();
      return;
    }
    const rule = event.target.closest('[data-ri-rule]');
    if (rule) {
      playback.pause();
      draw(rule.dataset.riRule);
      q('[data-ri-rule="'+selected+'"]').focus({preventScroll:true});
      return;
    }
    const save = event.target.closest('[data-ri-save]');
    if (!save || save.disabled) return;
    playback.pause();
    save.disabled=true;
    const status = q('[data-ri-save-status]');
    try {
      const saved = await onSave({type:labType, parameters:{scenario:scenario.id},result:{...frame,observation:note.value.trim()}});
      if (!disposed) status.textContent=saved===false?'保存未成功，可稍后重试。':'已保存当前推导及观察。';
    } catch {
      if (!disposed) status.textContent='保存未成功，可稍后重试。';
    } finally {
      if (!disposed) save.disabled=false;
    }
  }
  root.addEventListener('click',click);
  return () => {
    onSuspend?.({parameters:{scenario:scenario.id},step:frame.step,observation:note.value});
    disposed=true;
    playback.dispose();
    sizeObserver?.disconnect();
    root.removeEventListener('click',click);
  };
}
