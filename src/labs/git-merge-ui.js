import { esc, icon, link } from '../components/ui.js';
import { bindPlayback } from './playback.js';
import { checkGitMergeRelease, decodeGitMergeScenario, gitMergeOutcome, gitMergePlan, gitMergeScenarios } from '../tools/git-merge.js';
import { gitMergeCodingHref } from '../tools/coding-lab-bridge.js';

export const gitMergeDefinition = {
  label: '版本合并推演台',
  subject: 'cs',
  intro: '沿提交图找共同祖先，比较三份文件，再核对合并后的发布规则。',
};

const phases = ['辨认分支', '定位共同祖先', '对照三方文件', '查看合并结果'];
const sideLabels = {main:'采用 main',feature:'采用 feature'};
const choiceFor = (name, choices) => Object.hasOwn(choices,name) ? choices[name] : null;
const caseIcons = {contained:'check','fast-forward':'play',automatic:'graph',conflict:'alert'};

export function gitMergePage(back, related) {
  return '<div class="page gm-page" data-lab="gitMerge">'
    + '<header class="gm-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/build','‹ 开发与数据','text-link') + back
    + '</nav><h1>版本合并推演台</h1><p>沿提交图找共同祖先，再逐文件处理合并。</p></div>'
    + '<img src="assets/git-merge-observatory.webp" width="524" height="269" alt="" decoding="async"></header>'
    + '<section aria-label="版本合并实验"><div id="simulation-host"></div></section>'
    + related + '</div>';
}

export function gitMergeThumbnail() {
  return '<div class="gm-graph gm-thumbnail">'+commitGraph(gitMergePlan('conflict'),1,{})+'</div>';
}

function commitGraph(plan, step, final) {
  const { scenario, baseId } = plan;
  const diverged = scenario.commits.length === 3;
  const showMerge = step === 3 && final.commitId === 'M';
  const commits = showMerge ? [...scenario.commits,{id:'M',parents:final.parents}] : scenario.commits;
  const positions = {
    A:[65,118],
    B:diverged?[245,77]:[245,118],
    C:[245,164],
    M:[352,118],
  };
  const head = step === 3 ? final.commitId : scenario.main;
  const edges = commits.flatMap(({id,parents})=>parents.map(parent=>{
    const [x,y] = positions[parent];
    const [endX,endY] = positions[id];
    const middle = (x+endX)/2;
    const branch = id==='C'||parent==='C' ? 'feature' : 'main';
    return '<path class="gm-edge gm-'+branch+(id==='M'?' gm-edge-new':'')+'" d="M'+x+' '+y+'C'+middle+' '+y+' '
      +middle+' '+endY+' '+endX+' '+endY+'"/>';
  })).join('');
  const dots = commits.map(({id})=>{
    const [x,y] = positions[id];
    const main = id===head;
    const feature = id===scenario.feature;
    const classes = 'gm-node '+(feature&&!main?'gm-feature':'gm-main')+(id===baseId&&step>=1?' gm-base':'');
    return '<g class="'+classes+'" transform="translate('+x+' '+y+')">'
      + '<circle r="23"/><text y="1">'+id+'</text>'
      + (main?'<text class="gm-branch-label" y="-35">main</text>':'')
      + (feature?'<text class="gm-branch-label" y="48">feature</text>':'')
      + (id===baseId&&step>=1?'<text class="gm-base-label" x="1" y="-60">共同祖先</text>':'')
      + '</g>';
  }).join('');
  const base = step>=1 ? '，共同祖先 '+baseId : '';
  return '<svg viewBox="0 0 402 230" role="img" aria-label="main 指向 '+head+'，feature 指向 '
    + scenario.feature+base+'">'+edges+dots+'</svg>';
}

const valueMarkup = value => value == null
  ? '<span class="gm-absent">不存在</span>' : '<code>'+esc(value)+'</code>';

function fileRows(plan, step, choices, applied) {
  return plan.rows.map(row=>{
    const { name, base, current, incoming, result, conflict } = row;
    const choice = choiceFor(name, choices);
    const selected = choice==='main' ? current : incoming;
    const compare = step>=2;
    const status = !compare ? ''
      : conflict ? (choice ? '已选择' : '待解决')
      : '可自动处理';
    return '<article class="gm-file'+(conflict&&compare?' gm-file-conflict':'')+'" aria-label="'+esc(name)+'">'
      + '<header><strong>'+esc(name)+'</strong>'+(status?'<span>'+status+'</span>':'')+'</header>'
      + '<dl><div><dt>共同版本</dt><dd>'+valueMarkup(base)+'</dd></div><div><dt>main</dt><dd>'
      + valueMarkup(current)+'</dd></div><div><dt>feature</dt><dd>'+valueMarkup(incoming)+'</dd></div></dl>'
      + (!compare?'':conflict?'<div class="gm-choices" role="group" aria-label="'+esc(name)+'的冲突处理">'
        + Object.entries(sideLabels).map(([side,label])=>'<button type="button" data-gm-choice="'+side
          +'" data-gm-name="'+esc(name)+'" aria-pressed="'+(choice===side)+'"'+(applied?' disabled':'')+'>'+label+'</button>').join('')
        + (choice?'<p>拟采用 '+valueMarkup(selected)+'</p>':'')+'</div>'
        : '<p class="gm-proposal">合并值 '+valueMarkup(result)+'</p>')+'</article>';
  }).join('');
}

function resultMarkup(plan, final) {
  const verbs = {
    contained:'main 已包含 feature，指针保持在 ',
    'fast-forward':'main 快进到 ',
    automatic:'生成双亲提交 ',
    conflict:'生成双亲提交 ',
  };
  const merge = plan.kind==='automatic'||plan.kind==='conflict';
  const text = verbs[plan.kind]+final.commitId+(merge?'，父提交为 '+final.parents.join('、'):'。');
  const files = Object.entries(final.files).map(([name,value])=>'<li>'+esc(name)+' '+valueMarkup(value)+'</li>').join('');
  const format=final.files['report-format.txt'];
  return '<h3 tabindex="-1">合并结果</h3><p>'+esc(text)+'</p><ul>'+files+'</ul>'
    + '<p class="gm-release" data-gm-release="'+(final.release.passed?'pass':'fail')+'">'
    + '<strong>'+(final.release.passed?'发布验收通过':'发布验收失败')+'</strong> '+esc(final.release.reason)+'</p>'
    + '<form class="gm-release-check" data-gm-check novalidate><h4>复跑发布边界</h4>'
    + '<label>报告格式<select name="format"><option value="csv"'+(format==='csv'?' selected':'')+'>CSV</option>'
    + '<option value="json"'+(format==='json'?' selected':'')+'>JSON</option></select></label>'
    + '<label>每页条数<input type="number" name="page-size" min="1" max="100" step="1" value="'
    + esc(final.files['page-size.txt'])+'"></label><button type="submit">运行验收</button>'
    + '<p data-gm-check-result role="status"></p></form>';
}

function toolbar() {
  return '<div class="gm-timeline" role="group" aria-label="提交图播放控制">'
    + '<button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button>'
    + '<output data-playback-position></output>'
    + '<label><span class="sr-only">推演进度</span><input type="range" data-playback-range min="0" value="0" step="1"></label></div>';
}

function workspace() {
  return '<div class="gm-workspace" data-gm-workspace>'
    + '<div class="gm-cases" aria-label="合并情境" role="group">'
    + Object.entries(gitMergeScenarios).map(([id,{label}])=>'<button type="button" data-gm-case="'+id
      +'" aria-pressed="false">'+icon(caseIcons[id])+esc(label)+'</button>').join('')
    + '</div><div class="gm-columns">'
    + '<section class="gm-panel"><h2>'+icon('graph')+'提交图</h2>'
    + '<div class="gm-graph"><div data-gm-graph></div>'+toolbar()+'</div>'
    + '<div class="gm-step" role="status"><strong data-gm-phase></strong><p data-gm-message></p></div></section>'
    + '<section class="gm-panel"><h2>'+icon('file')+'三方对照</h2>'
    + '<p class="gm-context" data-gm-description></p><div class="gm-files" data-gm-files></div>'
    + '<div class="gm-actions"><button type="button" data-gm-confirm>'+icon('graph')+'确认合并</button>'
    + '<a class="gm-code" data-gm-code>'+icon('code')+'写代码核对</a></div>'
    + '<div class="gm-result" data-gm-result hidden></div></section></div>'
    + '<p class="gm-note">每个 .txt 文件只存一个配置值。这里把文件作为最小处理单位，实际 Git 还会尝试合并同一文本文件的不同位置。</p></div>';
}

const defaultCase = chapterId => chapterId==='testing-merge-verification' ? 'automatic' : 'conflict';
const safeChoices = (plan, submitted) => Object.fromEntries(plan.rows.filter(row=>row.conflict
  && Object.hasOwn(sideLabels,choiceFor(row.name,submitted??{})))
  .map(row=>[row.name,submitted[row.name]]));

export function mountGitMerge(host, {chapterId,session,onSuspend} = {}) {
  host.innerHTML=workspace();
  const query = selector=>host.querySelector(selector);
  const cases = Array.from(host.querySelectorAll('[data-gm-case]'));
  const files = query('[data-gm-files]');
  const graph = query('[data-gm-graph]');
  const confirm = query('[data-gm-confirm]');
  const result = query('[data-gm-result]');
  const code = query('[data-gm-code]');
  const description = query('[data-gm-description]');
  const position = query('[data-playback-position]');
  const phase = query('[data-gm-phase]');
  const message = query('[data-gm-message]');

  let id = decodeGitMergeScenario(session?.parameters?.scenario)??defaultCase(chapterId);
  let plan = gitMergePlan(id);
  let choices = safeChoices(plan,session?.parameters?.choices);
  let applied = session?.parameters?.applied===true && gitMergeOutcome(plan,choices).unresolved.length===0;
  let step = 0;

  function render(frame) {
    step=frame;
    const final=gitMergeOutcome(plan,choices);
    for(const button of cases)button.setAttribute('aria-pressed',String(button.dataset.gmCase===id));
    description.textContent=plan.scenario.description;
    graph.innerHTML=commitGraph(plan,step,final);
    files.innerHTML=fileRows(plan,step,choices,applied);
    code.href=gitMergeCodingHref(id);
    confirm.disabled=step<2||applied||final.unresolved.length>0;
    phase.textContent=phases[step];
    message.textContent=[
      '找出 main 和 feature 当前指向哪个提交。',
      '共同祖先是提交 '+plan.baseId+'，用它分清各侧做了什么改动。',
      final.unresolved.length?'比较每个文件，决定冲突时采用哪一侧。':'核对合并值，再确认合并。',
      '查看分支指向与发布验收，核对两项是否都符合预期。',
    ][step];
    result.hidden=step!==3;
    result.innerHTML=step===3?resultMarkup(plan,final):'';
  }

  const player=bindPlayback(query('.gm-graph'),{
    getMax:()=>applied?3:2, onFrame:render, interval:1100,
    initialStep:session?.step??0,
    onState:state=>{position.textContent='第 '+(state.step+1)+' / 4 步';},
  });

  function handleClick(event) {
    const scenario = event.target.closest('[data-gm-case]');
    if(scenario&&scenario.dataset.gmCase!==id) {
      id=scenario.dataset.gmCase;
      plan=gitMergePlan(id);
      choices={};
      applied=false;
      player.seek(0);
    }
    const choice = event.target.closest('[data-gm-choice]');
    if(choice&&step===2&&!applied) {
      const {gmName,gmChoice} = choice.dataset;
      choices={...choices,[gmName]:gmChoice};
      render(step);
      [...files.querySelectorAll('[data-gm-choice]')].find(button=>
        button.dataset.gmName===gmName&&button.dataset.gmChoice===gmChoice)?.focus({preventScroll:true});
    }
    if(event.target.closest('[data-gm-confirm]')&&!confirm.disabled) {
      applied=true;
      player.seek(3);
      const heading=result.querySelector('h3');
      heading.scrollIntoView({block:'nearest'});
      heading.focus({preventScroll:true});
    }
  }

  function handleCheck(event) {
    if(!event.target.matches('[data-gm-check]'))return;
    event.preventDefault();
    const fields=new FormData(event.target);
    const review=checkGitMergeRelease({
      'page-size.txt':fields.get('page-size'),
      'report-format.txt':fields.get('format'),
    });
    const output=event.target.querySelector('[data-gm-check-result]');
    output.className='gm-release';
    output.dataset.gmCheckStatus=review.passed?'pass':'fail';
    output.textContent=(review.passed?'通过：':'失败：')+review.reason;
  }

  function clearCheck(event) {
    const output=event.target.closest('[data-gm-check]')?.querySelector('[data-gm-check-result]');
    if(output)output.textContent='';
  }

  host.addEventListener('click',handleClick);
  host.addEventListener('submit',handleCheck);
  host.addEventListener('input',clearCheck);
  return ()=>{
    onSuspend?.({parameters:{scenario:id,choices,applied},step});
    host.removeEventListener('click',handleClick);
    host.removeEventListener('submit',handleCheck);
    host.removeEventListener('input',clearCheck);
    player.dispose();
  };
}
