import { esc, icon, link } from '../components/ui.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { downloadText } from '../core/download.js';
import { searchBenchmarkCodingHref } from '../tools/coding-lab-bridge.js';
import {
  decodeSearchEvidence, encodeSearchEvidence, prepareSearchBenchmark, readSearchBenchmarkConfig,
  searchBenchmarkChoices, searchBenchmarkDefault, searchBenchmarkRepeats, searchBenchmarkWarmupCount,
} from '../tools/search-benchmark.js';

export const searchBenchmarkDefinition = {
  label:'查找性能复现台', subject:'cs',
  intro:'先核对首个匹配的原始下标，再测量顺序查找、建索引与二分查询。',
};

const numberText=new Intl.NumberFormat('zh-CN').format;
const configFields=[
  ['size','数据条数',searchBenchmarkChoices.size],
  ['queries','每组查询',searchBenchmarkChoices.queries],
  ['distribution','数据分布',{duplicates:'多重复键',unique:'不重复键'}],
  ['targets','查询方式',{mixed:'命中和未命中',hit:'全部命中',miss:'全部未命中'}],
  ['seed','种子'],
  ['pairs','配对轮数',searchBenchmarkChoices.pairs],
];
const countsLegend={linear:'顺序查找',build:'构建索引',binary:'二分查询'};

export function searchBenchmarkPage(back,related) {
  return '<div class="page sb-page" data-lab="searchBenchmark">'
    + '<header class="sb-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/algorithm',icon('flask')+'可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span>算法研究</span>'+back+'</nav>'
    + '<h1>查找性能复现台</h1><p>先核对答案，再测量耗时。</p></div>'
    + exerciseSticker('timing','sb-mascot')+'</header>'
    + '<section aria-label="查找性能实验"><div id="simulation-host"></div></section>'+related+'</div>';
}

function bar(label,segments,max) {
  const total=segments.reduce((sum,[,value])=>sum+value,0);
  const labelFull=label+'，'+segments.map(([type,value])=>countsLegend[type]+' '+numberText(value)).join('，');
  const title=label==='建索引 + 二分'?'<span>建索引</span> <span>＋ 二分</span>':esc(label);
  return '<figure class="sb-bar" aria-label="'+esc(labelFull)+'"><figcaption>'+title+'</figcaption>'
    + '<div class="sb-bar-track" aria-hidden="true">'+segments.map(([type,value])=>
      '<i class="sb-segment sb-segment-'+type+'" style="--sb-width:'+(100*value/max)+'%"></i>').join('')
    + '</div><strong>'+numberText(total)+'</strong></figure>';
}

function legend() {
  return '<ul class="sb-legend" aria-label="对照图图例">'+Object.entries(countsLegend).map(([type,label])=>
    '<li><i class="sb-segment-'+type+'" aria-hidden="true"></i>'+label+'</li>').join('')+'</ul>';
}

function axis(max) {
  const midpoint=max>1?'<span>'+numberText(Math.round(max/2))+'</span>':'';
  return '<div class="sb-axis" aria-hidden="true"><span>0</span>'+midpoint+'<span>'
    +numberText(max)+'</span></div>';
}

export function searchBenchmarkThumbnail() {
  return '<div class="sb-thumbnail" aria-label="顺序查找和索引查询的分段比较" role="img">'
    + '<i class="sb-segment-linear"></i><div><i class="sb-segment-build"></i><i class="sb-segment-binary"></i></div></div>';
}

function fieldOptions(values) {
  const entries=Array.isArray(values)?values.map(value=>[value,value]):Object.entries(values);
  return entries.map(([value,title])=>'<option value="'+value+'">'+title+'</option>').join('');
}

function editor() {
  return '<form class="sb-settings" data-sb-form novalidate><details class="sb-inputs" open>'
    + '<summary><span>输入条件</span></summary><div class="sb-fields">'
    + configFields.map(([name,label,values])=>'<label for="sb-'+name+'">'+label
      +(values?'<select id="sb-'+name+'" name="'+name+'">'+fieldOptions(values)+'</select>'
      :'<input id="sb-seed" name="seed" type="number" min="0" max="999999" step="1" inputmode="numeric">')+'</label>').join('')
    + '</div></details><div class="sb-run-box"><button class="sb-primary" type="submit" data-sb-run>'
    + icon('play')+'开始配对计时</button><button type="button" data-sb-cancel hidden>停止本次计时</button>'
    + '<p data-sb-status role="status">浏览器会先核对两种方法返回的原始下标。</p></div></form>';
}

function dashboard(canSave) {
  return '<div class="sb-dashboard"><section class="sb-card sb-verify" aria-labelledby="sb-answer-heading">'
    + '<h2 id="sb-answer-heading">先核对答案</h2><strong data-sb-verify></strong>'
    + '<details class="sb-answer-preview"><summary>查看查询与原始下标</summary><div data-sb-answers></div></details></section>'
    + '<section class="sb-card" aria-labelledby="sb-count-heading"><h2 id="sb-count-heading">操作计数</h2><div class="sb-card-body">'
    + '<div data-sb-counts></div>'+legend()
    + '<p class="sb-explanation" data-sb-count-note></p></div></section>'
    + '<section class="sb-card" aria-labelledby="sb-timing-heading"><h2 id="sb-timing-heading">本机配对计时（微秒）</h2>'
    + '<div class="sb-card-body"><p data-sb-no-timing>开始计时后，这里显示顺序查找与建索引后查询的成对耗时。</p>'
    + '<div data-sb-measurements hidden><label class="sb-round-pick" for="sb-round">显示轮次<select id="sb-round"></select></label>'
    + '<div data-sb-timing-chart></div>'+legend()+'</div>'
    + '<p class="sb-explanation">预热 '+searchBenchmarkWarmupCount+' 次。每个计时片段重复 '
    + searchBenchmarkRepeats+' 次后折算到单次，AB 与 BA 交替。低于浏览器计时精度的差异可能显示为 0。</p></div></section>'
    + '<details class="sb-card sb-raw" open data-sb-evidence hidden><summary><span>原始数据记录</span></summary>'
    + '<div class="sb-card-body"><table data-sb-timing aria-label="各轮实测微秒">'
    + '<thead><tr><th scope="col">轮次</th><th scope="col">次序</th><th scope="col">顺序</th><th scope="col">建索引</th>'
    + '<th scope="col">二分</th></tr></thead><tbody></tbody></table></div></details>'
    + '<div class="sb-evidence-actions" data-sb-actions hidden>'
    + '<button type="button" data-sb-csv>'+icon('download')+'导出计时 CSV</button>'
    + '<button type="button" data-sb-json>'+icon('download')+'导出复现 JSON</button>'
    + '<a class="button" data-sb-code href="#/code/paired-timing">'+icon('code')+'用这组计时写代码</a>'
    + '<button type="button" data-sb-share>'+icon('route')+'复制复现链接</button>'
    + (canSave?'<button type="button" data-sb-save>'+icon('save')+'保存实验记录</button>':'')
    + '<input data-sb-share-field aria-label="本次复现链接" readonly hidden><p data-sb-action-status role="status" hidden></p>'
    + '</div></div>';
}

function csv(report,counts) {
  const {config,rounds}=report;
  const {size,queries,distribution,targets,seed,pairs}=config;
  return [
    'seed,records,queries,distribution,targets,pairs,repeats,round,order,linear_us,build_us,binary_us,linear_checks,build_checks,binary_checks',
    ...rounds.map(({order,linear,build,binary},index)=>[
      seed,size,queries,distribution,targets,pairs,searchBenchmarkRepeats,index+1,order,linear,build,binary,counts.linear,counts.build,counts.binary,
    ].join(',')),
  ].join('\r\n')+'\r\n';
}

export function mountSearchBenchmark(host,{session,onSuspend,onSave}={}) {
  const root=document.createElement('div');
  root.className='sb-workbench';
  root.innerHTML=editor()+dashboard(typeof onSave==='function');
  host.replaceChildren(root);
  const q=selector=>root.querySelector(selector);
  const form=q('[data-sb-form]');
  const status=q('[data-sb-status]');
  const actionStatus=q('[data-sb-action-status]');
  const runButton=q('[data-sb-run]');
  const cancelButton=q('[data-sb-cancel]');
  const position=q('#sb-round');
  const controller=new AbortController();
  const options={signal:controller.signal};
  const compact=globalThis.matchMedia('(max-width: 760px)').matches;
  let workload=prepareSearchBenchmark(searchBenchmarkDefault);
  let evidence=null;
  let measurement=session?.measurement??null;
  let worker=null;
  if (session?.parameters?.config) {
    try {
      workload=prepareSearchBenchmark(session.parameters.config);
      if (session.parameters.rounds) evidence=decodeSearchEvidence(encodeSearchEvidence(session.parameters));
    } catch {}
  }
  q('.sb-inputs').open=!compact;
  q('[data-sb-evidence]').open=!compact;
  for (const [name] of configFields) form.elements[name].value=workload.config[name];

  function showCounts() {
    const {config,counts,targets,expected}=workload;
    q('[data-sb-verify]').textContent=config.queries+' / '+config.queries;
    q('[data-sb-answers]').innerHTML='<p>前 8 项。下标从 0 开始，−1 表示未命中。</p><ul>'
      +targets.slice(0,8).map((target,index)=>'<li>'+target+' → '+expected[index]+'</li>').join('')+'</ul>';
    const max=Math.max(1,counts.linear,counts.build+counts.binary);
    q('[data-sb-counts]').innerHTML=bar('顺序查找',[['linear',counts.linear]],max)
      +bar('建索引 + 二分',[['build',counts.build],['binary',counts.binary]],max)+axis(max);
    q('[data-sb-count-note]').textContent='顺序 '+numberText(counts.linear)+' 次，构建 '+numberText(counts.build)
      +' 次，二分 '+numberText(counts.binary)+' 次。';
  }

  function showPairs() {
    if (!evidence) return;
    const {rounds}=evidence;
    const start=Number(position.value)||0;
    const max=Math.max(1,...rounds.flatMap(({linear,build,binary})=>[linear,build+binary]));
    q('[data-sb-timing-chart]').innerHTML=rounds.slice(start,start+2).map(({order,linear,build,binary},index)=>
      '<section class="sb-pair"><h3>第 '+(start+index+1)+' 轮 · '+order+'</h3><div>'
      +bar('顺序查找',[['linear',linear]],max)+bar('建索引 + 二分',[['build',build],['binary',binary]],max)
      +'</div></section>').join('')+axis(max);
  }

  function showEvidence() {
    const present=Boolean(evidence);
    q('[data-sb-no-timing]').hidden=present;
    q('[data-sb-measurements]').hidden=!present;
    q('[data-sb-evidence]').hidden=!present;
    q('[data-sb-actions]').hidden=!present;
    q('[data-sb-share-field]').hidden=true;
    actionStatus.hidden=true;
    if (!present) return;
    const {rounds}=evidence;
    position.innerHTML=rounds.filter((_,index)=>index%2===0).map((_,index)=>
      '<option value="'+(2*index)+'">'+(2*index+1)+'–'+(2*index+2)+' 轮</option>').join('');
    q('[data-sb-timing] tbody').innerHTML=rounds.map(({order,linear,build,binary},index)=>
      '<tr><th scope="row">'+(index+1)+'</th><td>'+order+'</td><td>'+linear+'</td><td>'+build+'</td><td>'+binary+'</td></tr>').join('');
    q('[data-sb-code]').href=searchBenchmarkCodingHref(evidence);
    showPairs();
  }
  showCounts();
  showEvidence();
  if (evidence) status.textContent='已打开原始计时记录。可用相同输入重新计时。';

  function stop() {
    worker?.terminate();
    worker=null;
    runButton.disabled=false;
    cancelButton.hidden=true;
  }

  function applyInput() {
    const config=readSearchBenchmarkConfig(Object.fromEntries(new FormData(form)));
    if (JSON.stringify(config)===JSON.stringify(workload.config)) return;
    const next=prepareSearchBenchmark(config);
    stop();
    workload=next;
    evidence=null;
    measurement=null;
    showCounts();
    showEvidence();
    status.textContent='输入已更新，两种方法的答案一致，可以开始计时。';
  }

  form.addEventListener('change',()=>{
    try { applyInput(); } catch (error) { status.textContent=error.message; }
  },options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (worker) return;
    try {
      applyInput();
      const running=new Worker(new URL('../tools/search-benchmark-worker.js',import.meta.url),{type:'module'});
      worker=running;
      runButton.disabled=true;
      cancelButton.hidden=false;
      status.textContent='正在核对、预热和交替计时。';
      running.addEventListener('message',({data})=>{
        if (running!==worker) return;
        stop();
        if (!data.evidence) {
          status.textContent=data.error||'未能完成计时。';
          return;
        }
        evidence=data.evidence;
        measurement={completedAt:new Date().toISOString(),browser:navigator.userAgent};
        showEvidence();
        status.textContent='已完成 '+evidence.rounds.length+' 轮配对计时。';
      },{once:true});
      running.addEventListener('error',()=>{
        if (running!==worker) return;
        stop();
        status.textContent='当前浏览器未完成计时，可重试。';
      },{once:true});
      running.postMessage(workload.config);
    } catch (error) {
      stop();
      q('.sb-inputs').open=true;
      status.textContent=error.message;
    }
  },options);
  cancelButton.addEventListener('click',()=>{
    stop();
    status.textContent=evidence?'已停止本次计时，上一组记录仍可核对。':'已停止本次计时。';
  },options);
  position.addEventListener('change',showPairs,options);

  function announce(message) {
    actionStatus.hidden=false;
    actionStatus.textContent=message;
  }
  const replayHref=()=> '#/experiments/searchBenchmark/replay/'+encodeSearchEvidence(evidence);
  q('[data-sb-csv]').addEventListener('click',()=>{
    announce(downloadText('拾迹-查找配对计时.csv',csv(evidence,workload.counts),'text/csv')
      ?'已导出各轮的原始计时。':'导出未完成，可重试。');
  },options);
  q('[data-sb-json]').addEventListener('click',()=>{
    const {values,targets,expected,counts}=workload;
    const packet={schema:'shiji-search-benchmark-v1',unit:'us',repeats:searchBenchmarkRepeats,warmups:searchBenchmarkWarmupCount,
      ...evidence,values,targets,expected,counts,measurement,replay:replayHref()};
    announce(downloadText('拾迹-查找复现记录.json',JSON.stringify(packet,null,2)+'\n','application/json')
      ?'已导出输入、预期答案、计数和计时。':'导出未完成，可重试。');
  },options);
  q('[data-sb-share]').addEventListener('click',async ()=>{
    const url=new URL(replayHref(),document.baseURI).href;
    const field=q('[data-sb-share-field]');
    try {
      await navigator.clipboard.writeText(url);
      field.hidden=true;
      announce('已复制复现链接。');
    } catch {
      field.value=url;
      field.hidden=false;
      field.select();
      announce('可以复制已选中的复现链接。');
    }
  },options);
  q('[data-sb-save]')?.addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try {
      if (await onSave({type:'searchBenchmark',parameters:evidence,result:{counts:workload.counts,measurement}})===false) throw new Error('保存失败');
      announce('已保存本次实测记录。');
    } catch {
      announce('当前浏览器未能保存。可导出复现 JSON。');
    } finally {
      button.disabled=false;
    }
  },options);
  return ()=>{
    stop();
    onSuspend?.({parameters:evidence??{config:workload.config},measurement});
    controller.abort();
    root.remove();
  };
}
