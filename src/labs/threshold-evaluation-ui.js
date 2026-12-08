import { esc, icon, link } from '../components/ui.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { downloadText } from '../core/download.js';
import { thresholdCodingHref } from '../tools/coding-lab-bridge.js';
import {
  encodeThresholdReplay, readThresholdConfig, recommendThreshold, summarizeThreshold, thresholdCases, thresholdDefault,
} from '../tools/threshold-evaluation.js';

export const thresholdEvaluationDefinition = {
  label:'分类阈值评估台', subject:'data',
  intro:'在验证集选定工单分数阈值，再在独立测试集核对误报、漏报与渠道差异。',
};

const groupNames={web:'网页',mail:'邮件'};
const kindNames={tp:'真正例',fn:'漏报',fp:'误报',tn:'真负例'};
const percent=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1}).format;
const rate=value=>value===null?'未定义':percent(value);
const splitName=split=>split==='test'?'独立测试集':'验证集';

export function thresholdEvaluationPage(back,related) {
  return '<div class="page te-page" data-lab="thresholdEvaluation">'
    + '<header class="te-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/build',icon('flask')+'可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span>模型评估</span>'+back+'</nav>'
    + '<h1>分类阈值评估台</h1><p>用验证集选择阈值，在独立测试集核对。</p></div>'
    + exerciseSticker('balance-threshold','te-mascot')+'</header>'
    + '<section aria-label="分类阈值评估实验"><div id="simulation-host"></div></section>'+related+'</div>';
}

export function thresholdEvaluationThumbnail() {
  return '<div class="te-thumbnail" role="img" aria-label="分类混淆矩阵">'
    + Object.keys(kindNames).map(kind=>'<i class="te-kind-'+kind+'"></i>').join('')+'</div>';
}

function controls() {
  return '<section class="te-card te-settings" aria-labelledby="te-settings-title"><h2 id="te-settings-title">阈值与代价</h2>'
    + '<form data-te-controls class="te-settings-body"><div class="te-range"><label for="te-threshold">阈值</label>'
    + '<output for="te-threshold" data-te-value></output><input id="te-threshold" type="range" min="0" max="100" step="1"></div>'
    + '<details open class="te-options"><summary>工单批次与代价</summary><div class="te-options-body">'
    + '<label for="te-case">工单批次<select id="te-case">'
    + Object.entries(thresholdCases).map(([id,item])=>'<option value="'+id+'">'+esc(item.label)+'</option>').join('')
    + '</select></label><div class="te-costs"><label for="te-fp">误报<input type="number" id="te-fp" min="0" max="20" step="1"></label>'
    + '<label for="te-fn">漏报<input type="number" id="te-fn" min="0" max="20" step="1"></label></div></div></details>'
    + '<div class="te-select-actions" data-te-validation-actions><button type="button" data-te-recommend>按代价选阈值</button>'
    + '<button type="button" class="te-primary" data-te-lock>锁定阈值并查看测试集</button></div>'
    + '<p data-te-settings-status role="status">分数大于或等于阈值时标记工单。</p></form></section>';
}

function cell(kind) {
  return '<td><button type="button" class="te-kind-'+kind+'" data-te-filter="'+kind+'" aria-pressed="false">'
    +kindNames[kind]+' <strong data-te-count="'+kind+'"></strong></button></td>';
}

function dashboard(canSave) {
  return '<div class="te-dashboard"><section class="te-card" aria-labelledby="te-plot-title"><h2 id="te-plot-title">分数与预测</h2>'
    + '<div class="te-plot-body"><div class="te-plot-legend"><span>虚线为阈值</span><span>线及右侧判为正例</span></div>'
    + '<div data-te-plot></div></div></section>'
    + '<div class="te-metrics"><section class="te-card" aria-labelledby="te-matrix-title"><h2 id="te-matrix-title">混淆矩阵</h2>'
    + '<div class="te-table-pad"><table class="te-matrix" data-te-matrix><thead><tr><td></td><th scope="col">预测正例</th>'
    + '<th scope="col">预测负例</th></tr></thead><tbody><tr><th scope="row">真实正例</th>'+cell('tp')+cell('fn')
    + '</tr><tr><th scope="row">真实负例</th>'+cell('fp')+cell('tn')+'</tr></tbody></table></div></section>'
    + '<section class="te-card" aria-labelledby="te-metric-title"><h2 id="te-metric-title">评估结果</h2>'
    + '<dl class="te-metric-values"><div><dt>精确率</dt><dd data-te-precision></dd></div>'
    + '<div><dt>召回率</dt><dd data-te-recall></dd></div><div class="te-total-cost"><dt>总代价</dt><dd data-te-cost></dd></div></dl>'
    + '</section></div><section class="te-card" aria-labelledby="te-group-title"><h2 id="te-group-title">分渠道</h2>'
    + '<div class="te-table-pad"><table class="te-net" data-te-net><thead><tr><th scope="col">渠道</th><th scope="col">样本</th>'
    + '<th scope="col">误报</th><th scope="col">漏报</th><th scope="col">精确率</th><th scope="col">召回率</th>'
    + '<th scope="col">代价</th></tr></thead><tbody></tbody></table>'
    + '<details class="te-group-breakdown"><summary>查看样本数、误报与漏报</summary><ul data-te-group-counts></ul></details>'
    + '</div></section>'
    + '<details class="te-card te-samples"><summary><span>逐条核对工单</span></summary><div class="te-table-pad">'
    + '<div class="te-sample-tools"><p data-te-filter-status></p><button type="button" data-te-clear hidden>显示全部</button></div>'
    + '<table data-te-samples><thead><tr><th scope="col">工单</th><th scope="col">渠道</th><th scope="col">分数</th>'
    + '<th scope="col">真实</th><th scope="col">结果</th></tr></thead><tbody></tbody></table></div></details>'
    + '<div class="te-actions"><button type="button" data-te-export>'+icon('download')+'导出评估记录</button>'
    + '<a class="button" data-te-code href="#/code/ticket-threshold-audit">'+icon('code')+'用这组样本写代码</a>'
    + '<button type="button" data-te-share>'+icon('route')+'复制复现链接</button>'
    + (canSave?'<button type="button" data-te-save>'+icon('save')+'保存实验记录</button>':'')
    + '<input data-te-share-field aria-label="当前评估复现链接" readonly hidden><p data-te-status role="status" hidden></p></div></div>';
}

function plot(summary) {
  const {config,outcomes}=summary;
  const lanes=Object.keys(groupNames).flatMap(group=>[1,0].map(actual=>({
    label:groupNames[group]+'·'+(actual?'正例':'负例'),
    items:outcomes.filter(row=>row.group===group&&row.actual===actual),
  })));
  return '<div class="te-plot" role="img" aria-label="'+splitName(config.split)+'工单分数，阈值 '+config.threshold+'">'
    + '<div class="te-lane-labels">'+lanes.map(lane=>'<span>'+lane.label+'</span>').join('')+'</div>'
    + '<div class="te-plot-scale"><div class="te-series" style="--te-cut:'+config.threshold+'%">'
    + '<i class="te-positive-zone" aria-hidden="true"></i><i class="te-cutoff" aria-hidden="true"></i>'
    + lanes.map(lane=>'<div class="te-lane">'+lane.items.map(row=>
      '<span class="te-dot te-kind-'+row.kind+'" style="--te-score:'+row.score+'%" title="'
      +esc(row.id+'：'+row.score+'，'+kindNames[row.kind])+'"></span>').join('')+'</div>').join('')
    + '</div><div class="te-axis">'+[0,25,50,75,100].map(value=>'<span style="--te-tick:'+value+'%">'+value+'</span>').join('')+'</div></div></div>';
}

export function mountThresholdEvaluation(host,{session,onSuspend,onSave}={}) {
  const root=document.createElement('div');
  root.className='te-workbench';
  root.innerHTML='<nav class="te-stages" aria-label="评估步骤"><button type="button" data-te-edit>验证集</button>'
    + '<button type="button" data-te-test-tab>独立测试集</button></nav><div class="te-workspace">'
    +controls()+dashboard(typeof onSave==='function')+'</div>';
  host.replaceChildren(root);
  const q=selector=>root.querySelector(selector);
  const controller=new AbortController();
  const options={signal:controller.signal};
  const settings=q('[data-te-controls]');
  const settingsStatus=q('[data-te-settings-status]');
  const range=q('#te-threshold');
  const fields={caseId:q('#te-case'),threshold:range,fpCost:q('#te-fp'),fnCost:q('#te-fn')};
  const buttons=[...root.querySelectorAll('[data-te-filter]')];
  let config=thresholdDefault;
  let filter='';
  let summary;
  try { if(session?.parameters) config=readThresholdConfig(session.parameters); } catch {}
  q('.te-options').open=!globalThis.matchMedia('(max-width: 760px)').matches;

  function showSamples() {
    const rows=filter?summary.outcomes.filter(row=>row.kind===filter):summary.outcomes;
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.teFilter===filter));
    q('[data-te-clear]').hidden=!filter;
    q('[data-te-filter-status]').textContent=(filter?kindNames[filter]:'全部工单')+' · '+rows.length+' 条';
    q('[data-te-samples] tbody').innerHTML=rows.map(({id,group,score,actual,kind})=>
      '<tr><th scope="row">'+esc(id)+'</th><td>'+groupNames[group]+'</td><td>'+score+'</td><td>'
      +(actual?'正例':'负例')+'</td><td class="te-kind-'+kind+'">'+kindNames[kind]+'</td></tr>').join('');
  }

  function show(message) {
    summary=summarizeThreshold(config);
    const locked=config.split==='test';
    root.dataset.teSplit=config.split;
    for (const [name,field] of Object.entries(fields)) {
      if (field.value!==String(config[name])) field.value=config[name];
      field.disabled=locked;
    }
    q('[data-te-edit]').setAttribute('aria-pressed',String(!locked));
    q('[data-te-test-tab]').setAttribute('aria-pressed',String(locked));
    q('[data-te-test-tab]').disabled=!locked;
    q('[data-te-validation-actions]').hidden=locked;
    settingsStatus.textContent=message || (locked?'阈值与代价已锁定。若依据本批结果改阈值，正式检验要另留一批数据。':'分数大于或等于阈值时标记工单。');
    q('[data-te-value]').textContent=config.threshold;
    q('[data-te-plot]').innerHTML=plot(summary);
    for (const kind of Object.keys(kindNames)) q('[data-te-count="'+kind+'"]').textContent=summary.overall[kind];
    q('[data-te-precision]').textContent=rate(summary.overall.precision);
    q('[data-te-recall]').textContent=rate(summary.overall.recall);
    q('[data-te-cost]').textContent=summary.overall.cost;
    q('[data-te-net] tbody').innerHTML=summary.groups.map(item=>'<tr><th scope="row">'+groupNames[item.group]+'</th><td>'
      +(item.tp+item.fp+item.tn+item.fn)+'</td><td>'+item.fp+'</td><td>'+item.fn+'</td><td>'+rate(item.precision)
      +'</td><td>'+rate(item.recall)+'</td><td>'+item.cost+'</td></tr>').join('');
    q('[data-te-group-counts]').innerHTML=summary.groups.map(item=>'<li>'+groupNames[item.group]+' · '
      +(item.tp+item.fp+item.tn+item.fn)+' 条，误报 '+item.fp+'，漏报 '+item.fn+'</li>').join('');
    q('[data-te-code]').href=thresholdCodingHref(config);
    q('[data-te-share-field]').hidden=true;
    q('[data-te-status]').hidden=true;
    showSamples();
  }
  show();

  function currentSettings() {
    return readThresholdConfig({...Object.fromEntries(Object.entries(fields).map(([name,field])=>[name,field.value])),split:'validation'});
  }

  function update(action) {
    if(config.split==='test')return;
    try {
      const current=currentSettings();
      const next=action(current);
      config=next.config;
      show(next.message);
    } catch (error) {
      settingsStatus.textContent=error.message;
    }
  }

  settings.addEventListener('submit',event=>event.preventDefault(),options);
  settings.addEventListener('input',()=>update(current=>({config:current})),options);
  q('[data-te-recommend]').addEventListener('click',()=>update(current=>{
    const {threshold,cost}=recommendThreshold(current);
    return {config:{...current,threshold},message:'验证集最低代价为 '+cost+'，建议阈值 '+threshold+'。'};
  }),options);
  q('[data-te-lock]').addEventListener('click',()=>{
    update(current=>{
      filter='';
      return {config:{...current,split:'test'}};
    });
    if(config.split==='test')q('[data-te-test-tab]').focus({preventScroll:true});
  },options);
  q('[data-te-edit]').addEventListener('click',()=>{
    if(config.split==='validation')return;
    filter='';
    config={...config,split:'validation'};
    show();
  },options);
  for (const button of buttons) button.addEventListener('click',()=>{
    filter=filter===button.dataset.teFilter?'':button.dataset.teFilter;
    q('.te-samples').open=true;
    showSamples();
  },options);
  q('[data-te-clear]').addEventListener('click',()=>{
    filter='';
    showSamples();
  },options);

  function announce(message) {
    const status=q('[data-te-status]');
    status.hidden=false;
    status.textContent=message;
  }
  const replayHref=()=> '#/experiments/thresholdEvaluation/replay/'+encodeThresholdReplay(config);
  q('[data-te-export]').addEventListener('click',()=>{
    const validation=config.split==='test'?summarizeThreshold({...config,split:'validation'}):summary;
    const packet={schema:'shiji-ticket-threshold-v1',source:'synthetic',config,validationIds:validation.rows.map(row=>row.id),
      overall:summary.overall,groups:summary.groups,outcomes:summary.outcomes,replay:replayHref()};
    announce(downloadText('拾迹-分类阈值评估.json',JSON.stringify(packet,null,2)+'\n','application/json')
      ?'已导出阈值、样本和分组结果。':'导出未完成，可重试。');
  },options);
  q('[data-te-share]').addEventListener('click',async ()=>{
    const href=new URL(replayHref(),document.baseURI).href;
    const field=q('[data-te-share-field]');
    try {
      await navigator.clipboard.writeText(href);
      field.hidden=true;
      announce('已复制评估复现链接。');
    } catch {
      field.value=href;
      field.hidden=false;
      field.select();
      announce('可以复制已选中的复现链接。');
    }
  },options);
  q('[data-te-save]')?.addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try {
      if(await onSave({type:'thresholdEvaluation',parameters:config,result:{overall:summary.overall,groups:summary.groups}})===false) throw new Error();
      announce('已保存当前数据、阈值与分组结果。');
    } catch {
      announce('当前浏览器未能保存。可导出评估记录。');
    } finally {
      button.disabled=false;
    }
  },options);
  return ()=>{
    onSuspend?.({parameters:config});
    controller.abort();
    root.remove();
  };
}
