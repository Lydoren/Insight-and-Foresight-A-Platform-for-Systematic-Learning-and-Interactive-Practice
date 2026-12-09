import {batchDefaultScenario,checkedBatchScenario,previewBatch} from './model.mjs';

const name={edit:'配置批次',evidence:'事务证据',wal:'两连接可见性',export:'离线交付'};
const labels={ready:'开始外层事务',opened:'建立保存点',insufficient:'库存不足，未扣减',deducted:'已暂时扣库',recorded:'回执写入',duplicate:'回执编号重复',
  'item-restored':'回滚至保存点','item-released':'释放保存点',committed:'外层提交','rolled-back':'外层回滚'};
const title=id=>'<h2 id="batch-'+id+'-title" tabindex="-1">'+name[id]+'</h2>';
const format=value=>value??'—';
const inventoryLabels={nonNegative:'库存始终非负',conserved:'库存与回执守恒',distinct:'回执编号唯一',wholeRollback:'全撤恢复初始库存'};

export function batchWorkspace({deliverable=true}={}){
  return '<div class="batch-project-workspace"><div class="batch-grid">'
    +'<section class="batch-card batch-input" data-batch-section="edit" aria-labelledby="batch-edit-title">'+title('edit')
    +'<form data-batch-form novalidate><div class="batch-settings"><label>初始库存<input name="initial" type="number" min="0" max="1000" step="1"></label>'
    +'<label>策略<select name="policy" data-batch-policy><option value="continue">保留通过项</option><option value="all-or-nothing">全成或全撤</option></select></label></div>'
    +'<div class="batch-rows" data-batch-rows></div><div class="batch-actions"><button type="button" data-batch-add>＋ 添加领用项</button>'
    +'<button type="submit" data-batch-run class="batch-primary">运行批次</button><button type="button" data-batch-reset>载入样例</button></div></form>'
    +'<p class="batch-status" data-batch-input-status role="status"></p></section>'
    +'<section class="batch-card batch-evidence" data-batch-section="evidence" aria-labelledby="batch-evidence-title">'+title('evidence')
    +'<div data-batch-result></div></section></div>'
    +'<section class="batch-card batch-wal" aria-labelledby="batch-wal-title">'+title('wal')
    +'<p>浏览器推演快照。下载后用 Node SQLite 在同一 WAL 文件中开两连接实测。</p>'
    +'<div class="batch-wal-values" data-batch-wal></div></section>'
    +'<section class="batch-release" data-batch-section="export" aria-labelledby="batch-export-title">'+title('export')
    +'<form class="batch-fields" data-batch-proof-form novalidate>'
    +'<label>预期剩余库存（可留空）<input name="remaining" type="number" min="0" max="1000" step="1"></label>'
    +'<label>预期回执（按顺序以逗号分隔）<input name="ids" type="text" maxlength="160" placeholder="例如 A,C；无回执时留空"></label>'
    +'<button type="submit">核对批次</button>'
    +(deliverable?'<button type="button" class="batch-primary" data-batch-download>下载 Node SQLite 项目 ZIP</button>':'')+'</form>'
    +'<p class="batch-status" data-batch-proof role="status"></p>'
    +(deliverable?'<p>需要 Node.js 24 或以上。解压后 <code>npm start</code> 实跑、<code>npm test</code> 验收、<code>npm run view</code> 本机预览。</p>':'')+'</section></div>';
}

function tableHtml(preview){
  const {result,frames,input,invariants}=preview;
  const duplicate=frames.find(frame=>frame.outcome==='duplicate');
  const shortage=frames.find(frame=>frame.outcome==='insufficient');
  const rollback=duplicate&&frames.find(frame=>frame.index===duplicate.index&&frame.phase==='rollback-item');
  const announced=duplicate?'重复编号 '+duplicate.request.id+'。扣库后库存曾为 '+duplicate.remaining+'，回到保存点后恢复为 '+rollback.remaining+'。'
    :shortage?'领用项 '+shortage.request.id+' 库存不足，条件扣减没有改变任何行。':'每项均通过。内层保存点释放后仍由外层决定提交。';
  const rows=input.requests.map((request,index)=>{
    const events=frames.filter(frame=>frame.index===index);
    const last=events.at(-1);
    const outcome=events.find(frame=>['duplicate','insufficient','recorded'].includes(frame.outcome));
    const before=events[0]?.remaining;
    return '<tr><th scope="row">'+request.id+' / '+request.quantity+'</th><td>'+(!last?'未运行':labels[outcome?.outcome]??'—')+'</td>'
      +'<td>'+format(before)+' → '+format(last?.remaining)+'</td>'
      +'<td>'+(!last?'首项失败后跳过':events.some(frame=>frame.phase==='rollback-item')?'回滚到保存点后释放':'保存点已释放')+'</td></tr>';
  }).join('');
  const trace=frames.map(frame=>'<tr><th scope="row">'+frame.step+'</th><td>'+ (frame.index===null?'外层':frame.request.id+' / '+frame.request.quantity)
    +'</td><td><code>'+frame.phase.toUpperCase()+'</code> · '+labels[frame.outcome]+'</td><td>'+frame.remaining+'</td></tr>').join('');
  return '<dl class="batch-metrics"><div><dt>剩余库存</dt><dd data-batch-stock>'+result.remaining+'</dd></div>'
    +'<div><dt>有效回执</dt><dd data-batch-receipts>'+(result.receipts.map(item=>item.id).join('、')||'无')+'</dd></div>'
    +'<div><dt>外层结果</dt><dd data-batch-outer data-outcome="'+result.status+'">'+(result.status==='committed'?'已提交':'已回滚')+'</dd></div></dl>'
    +'<p class="batch-notice" data-batch-notice>' + announced+'</p>'
    +(rows?'<div class="batch-table" tabindex="0" role="region" aria-label="领用项结果"><table><thead><tr>'
      +'<th scope="col">领用项</th><th scope="col">处理结果</th><th scope="col">项前 → 项后库存</th><th scope="col">保存点</th></tr></thead><tbody>'
      +rows+'</tbody></table></div>':'<p>空批次。外层仍可提交，无库存变化。</p>')
    +'<details><summary>查看逐步事务证据</summary><div class="batch-table" tabindex="0" role="region" aria-label="逐步事务证据">'
    +'<table><thead><tr><th scope="col">步</th><th scope="col">请求</th><th scope="col">动作</th><th scope="col">写者库存</th></tr></thead><tbody>'+trace+'</tbody></table></div></details>'
    +'<ul class="batch-invariants">'+Object.entries(invariants).map(([key,passed])=>
      '<li data-passed="'+passed+'">'+(passed?'通过':'需修正')+' · '+inventoryLabels[key]+'</li>').join('')+'</ul>';
}

function walHtml(preview){
  const visible=preview.visibility;
  const values=[
    ['旧读者开始',visible.oldBegin,'data-batch-wal-old-start'],
    ['RELEASE 后旧读者',visible.oldAfterRelease,'data-batch-wal-release'],
    ['外层结束前写者',visible.writerPending,'data-batch-wal-pending'],
    [(preview.result.status==='committed'?'COMMIT':'ROLLBACK')+' 后旧读者',visible.oldAfterFinish,'data-batch-wal-old-after'],
    ['重开读事务',visible.fresh,'data-batch-wal-fresh'],
  ];
  return values.map(([label,value,attr])=>'<div><strong>'+label+'</strong><span '+attr+'>'+format(value)+'</span></div>').join('');
}

export function mountBatchWorkspace(root,{scenario,signal,save,deliver}={}){
  const by=selector=>root.querySelector(selector);
  const form=by('[data-batch-form]'), rows=by('[data-batch-rows]'),add=by('[data-batch-add]');
  const proofForm=by('[data-batch-proof-form]'),proof=by('[data-batch-proof]'),status=by('[data-batch-input-status]');
  const download=by('[data-batch-download]');
  let current=checkedBatchScenario(scenario),dirty=false;

  function readRows(){
    return [...rows.children].map(row=>({id:row.querySelector('[name=id]').value,quantity:row.querySelector('[name=quantity]').valueAsNumber}));
  }
  function drawRows(items,focus){
    rows.replaceChildren();
    for(const [index,item] of items.entries()){
      const row=root.ownerDocument.createElement('div');
      row.className='batch-request-row';
      row.innerHTML='<label>编号 '+(index+1)+'<input name="id" type="text" maxlength="16" autocomplete="off"></label>'
        +'<label>领用数量<input name="quantity" type="number" min="1" max="1000" step="1"></label>'
        +'<button type="button" data-batch-remove="'+index+'" aria-label="移除第 '+(index+1)+' 项">×</button>';
      row.querySelector('[name=id]').value=item.id;
      row.querySelector('[name=quantity]').value=Number.isFinite(item.quantity)?item.quantity:'';
      rows.append(row);
    }
    if(!items.length){
      const note=root.ownerDocument.createElement('p');
      note.textContent='没有领用项，可以添加记录。';
      note.className='batch-empty';
      rows.before(note);
      note.dataset.batchEmpty='';
    }
    for(const note of form.querySelectorAll('[data-batch-empty]')){
      if(items.length||note!==rows.previousElementSibling)note.remove();
    }
    add.disabled=items.length>=8;
    if(Number.isInteger(focus))rows.children[focus]?.querySelector('[name=id]').focus();
  }
  function draw(){
    const result=previewBatch(current);
    by('[data-batch-result]').innerHTML=tableHtml(result);
    by('[data-batch-wal]').innerHTML=walHtml(result);
    proof.textContent='';
  }
  function fields(){
    form.elements.namedItem('initial').value=current.input.initial;
    form.elements.namedItem('policy').value=current.input.policy;
    proofForm.elements.namedItem('remaining').value=current.expected?.remaining??'';
    proofForm.elements.namedItem('ids').value=current.expected?.ids.join(',')??'';
    drawRows(current.input.requests);
  }
  function changed(){dirty=true;status.textContent='编辑尚未运行。右侧保留上一次批次证据。';}
  function desired(){
    const inventory=proofForm.elements.namedItem('remaining');
    const ids=proofForm.elements.namedItem('ids').value.trim().split(/[,，\s]+/u).filter(Boolean);
    if(inventory.value.trim()===''&&ids.length===0)return null;
    return {remaining:inventory.valueAsNumber,ids};
  }
  function applied(){
    if(dirty)throw new Error('请先运行正在编辑的批次。');
    return checkedBatchScenario({...current,expected:desired()});
  }
  fields();
  draw();
  form.addEventListener('input',changed,{signal});
  add.addEventListener('click',()=>{
    const items=readRows();
    if(items.length>=8)return;
    items.push({id:'',quantity:1});
    drawRows(items,items.length-1);
    changed();
  },{signal});
  rows.addEventListener('click',event=>{
    const button=event.target.closest('[data-batch-remove]');
    if(!button)return;
    const items=readRows(),index=Number(button.dataset.batchRemove);
    items.splice(index,1);
    drawRows(items,Math.min(index,items.length-1));
    if(!items.length)add.focus();
    changed();
  },{signal});
  by('[data-batch-reset]').addEventListener('click',()=>{
    current=checkedBatchScenario(batchDefaultScenario);
    dirty=false;fields();draw();save?.(current);
    status.textContent='已载入默认批次。';
  },{signal});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      current=checkedBatchScenario({input:{initial:form.elements.namedItem('initial').valueAsNumber,
        policy:form.elements.namedItem('policy').value,requests:readRows()},expected:current.expected});
      dirty=false;draw();save?.(current);
      status.textContent='已运行浏览器推演。';
    }catch(error){status.textContent=error.message;}
  },{signal});
  proofForm.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      current=applied();save?.(current);
      const result=previewBatch(current);
      proof.textContent=Object.values(result.invariants).every(Boolean)?'四项批次不变量通过。':'批次不变量出现差异。';
      if(result.assertion)proof.textContent+=result.assertion.passed?' 自定验收通过。'
        :' 自定验收未通过：实际库存 '+result.result.remaining+'，回执 '+(result.result.receipts.map(item=>item.id).join('、')||'无')+'。';
    }catch(error){proof.textContent=error.message;}
  },{signal});
  download?.addEventListener('click',async()=>{
    try{
      current=applied();save?.(current);
      download.disabled=true;
      proof.textContent='正在打包 Node SQLite 项目…';
      await deliver(current);
      if(!signal?.aborted)proof.textContent='已交给浏览器下载。';
    }catch(error){if(!signal?.aborted)proof.textContent=error.message;}
    finally{if(!signal?.aborted)download.disabled=false;}
  },{signal});
}
