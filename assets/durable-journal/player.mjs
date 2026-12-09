import {checkedJournalScenario,journalDefault,journalModes,journalStates,journalTrial} from './model.mjs';

const sections={edit:'编辑事务',proof:'恢复证据',export:'下载实作'};
const title=id=>'<h2 id="journal-'+id+'-title" tabindex="-1">'+sections[id]+'</h2>';
const stateLabel={committed:'完整',duplicate:'重复',truncated:'尾部截断',corrupt:'校验或编号冲突'};

export function journalWorkspace({deliverable=true}={}){
  return '<div class="journal-workspace"><div class="journal-main-grid">'
    +'<section class="journal-card" data-journal-section="edit" aria-labelledby="journal-edit-title">'+title('edit')
    +'<form data-journal-editor novalidate><label>事务编号<input name="id" type="text" maxlength="24" autocomplete="off"></label>'
    +'<fieldset><legend>同一事务的记录操作</legend><div data-journal-operations></div>'
    +'<button type="button" data-journal-add>添加操作</button></fieldset>'
    +'<label>写入场景<select name="mode" data-journal-mode>'+Object.entries(journalModes)
      .map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></label>'
    +'<div class="journal-actions"><button class="journal-primary" data-journal-run type="submit">模拟写入并重放</button>'
    +'<button type="button" data-journal-reset>载入默认场景</button></div></form>'
    +'<p class="journal-status" data-journal-input-status role="status"></p></section>'
    +'<section class="journal-card journal-proof" data-journal-section="proof" aria-labelledby="journal-proof-title">'+title('proof')
    +'<p>这里模拟磁盘上留下的字节。完整帧通过校验后，同一事务的操作才一起生效。</p>'
    +'<div data-journal-evidence></div></section></div>'
    +'<section class="journal-release" data-journal-section="export" aria-labelledby="journal-export-title">'+title('export')
    +'<form data-journal-verify novalidate><label>预期恢复状态<select name="expected"><option value="">不设自定预期</option>'
    +Object.entries(journalStates).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></label>'
    +'<button type="submit">核对当前结果</button>'
    +(deliverable?'<button type="button" class="journal-primary" data-journal-download>下载可运行 ZIP</button>':'')+'</form>'
    +'<p class="journal-status" data-journal-verdict role="status"></p>'
    +(deliverable?'<p>解压后用 <code>npm start</code> 在临时文件复现，<code>npm test</code> 检查追加、同步、重开和损坏。'
      +'运行 <code>npm run view</code> 打开本机演示。</p>':'')+'</section></div>';
}

function evidenceHtml(report){
  const {status,fault,frames,visible,validBytes,totalBytes}=report;
  const end=frames.at(-1)?.to??0;
  const tape=frames.map(frame=>'<li data-frame-state="'+frame.state+'" style="--journal-span:'+Math.max(1,frame.to-frame.from)+'">'
    +'<strong>'+(frame.id?frame.id+' ':'')+stateLabel[frame.state]+'</strong><span>'+frame.from+'–'+frame.to+' B</span></li>').join('');
  const remainder=end<totalBytes?'<li data-frame-state="unchecked" style="--journal-span:'+(totalBytes-end)+'">'
    +'<strong>未检查后续</strong><span>'+end+'–'+totalBytes+' B</span></li>':'';
  const message=status==='clean'?'完整帧均通过恢复规则。同编号的相同操作不会重复应用。'
    :status==='truncated'?'尾帧不计入已提交记录。再次追加可以先从已验证边界截尾。'
      :'检测到完整性错误或冲突。恢复在该点停止，真实写者拒绝继续追加。';
  return '<h3>顺序日志</h3><ol class="journal-tape">'+tape+remainder+'</ol>'
    +'<div class="journal-byte-summary"><p>已验证边界 <strong data-journal-valid>'+validBytes+'</strong> B</p>'
    +'<p>当前字节数 <strong data-journal-total>'+totalBytes+'</strong> B</p></div>'
    +'<p class="journal-fault" data-journal-state>'+journalStates[status]+' · '+message+'</p>'
    +(fault?'<p class="journal-fault-detail">偏移 '+fault.offset+' B：'+fault.message+'（<code>'+fault.code+'</code>）</p>':'')
    +'<div class="journal-visible" data-journal-visible><h3>恢复后的记录</h3>'
    +(visible.length?'<table><thead><tr><th scope="col">记录键</th><th scope="col">值</th><th scope="col">最后更新事务</th></tr></thead><tbody>'
      +visible.map(row=>'<tr><th scope="row"><code>'+row.key+'</code></th><td>'+row.value+'</td><td>'+row.id+'</td></tr>').join('')
      +'</tbody></table>':'<p>没有已提交的记录。</p>')+'</div>';
}

export function mountJournalWorkspace(root,{scenario,signal,save,deliver}={}){
  const by=selector=>root.querySelector(selector);
  const form=by('[data-journal-editor]'),verify=by('[data-journal-verify]');
  const operations=by('[data-journal-operations]'),add=by('[data-journal-add]');
  const evidence=by('[data-journal-evidence]'),inputStatus=by('[data-journal-input-status]');
  const verdict=by('[data-journal-verdict]'),expected=verify.elements.namedItem('expected');
  const download=by('[data-journal-download]');
  let current=checkedJournalScenario(scenario), dirty=false;

  function readRows(){
    return [...operations.children].map(row=>[
      row.querySelector('select').value,row.querySelector('[name=key]').value,row.querySelector('[name=value]').value,
    ]);
  }
  function actionChoice(row){
    row.querySelector('[name=value]').disabled=row.querySelector('select').value==='DEL';
  }
  function drawRows(rows,focus){
    operations.replaceChildren();
    for(const [index,values] of rows.entries()){
      const row=root.ownerDocument.createElement('div');
      row.className='journal-operation';
      row.innerHTML='<label>操作 '+(index+1)+'<select><option value="SET">SET 设值</option><option value="DEL">DEL 删除</option></select></label>'
        +'<label>记录键<input name="key" type="text" maxlength="32" autocomplete="off"></label>'
        +'<label>记录值<input name="value" type="number" min="-999999" max="999999" step="1"></label>'
        +'<button type="button" data-journal-remove="'+index+'" aria-label="移除操作 '+(index+1)+'">移除</button>';
      row.querySelector('select').value=values[0];
      row.querySelector('[name=key]').value=values[1]??'';
      row.querySelector('[name=value]').value=values[2]??'';
      row.querySelector('[data-journal-remove]').disabled=rows.length===1;
      actionChoice(row);
      operations.append(row);
    }
    add.disabled=rows.length>=16;
    if(Number.isInteger(focus))operations.children[focus]?.querySelector('[name=key]').focus();
  }
  function setFields(){
    form.elements.namedItem('id').value=current.transaction.id;
    form.elements.namedItem('mode').value=current.mode;
    expected.value=current.expected??'';
    drawRows(current.transaction.ops);
  }
  function show(){
    const report=journalTrial(current);
    evidence.dataset.status=report.recovered.status;
    evidence.innerHTML=evidenceHtml(report.recovered);
    verdict.textContent='';
  }
  function changed(){
    dirty=true;
    inputStatus.textContent='修改尚未运行，右侧保留上一次恢复证据。';
  }
  function snapshot(){
    if(dirty)throw new Error('请先模拟写入并重放，更新恢复证据。');
    return checkedJournalScenario({...current,expected:expected.value||null});
  }
  setFields();
  show();
  form.addEventListener('input',changed,{signal});
  operations.addEventListener('change',event=>{
    if(event.target.matches('select'))actionChoice(event.target.closest('.journal-operation'));
  },{signal});
  add.addEventListener('click',()=>{
    const rows=readRows();
    if(rows.length>=16)return;
    rows.push(['SET','','']);
    drawRows(rows,rows.length-1);
    changed();
  },{signal});
  operations.addEventListener('click',event=>{
    const button=event.target.closest('[data-journal-remove]');
    if(!button||button.disabled)return;
    const rows=readRows(),index=Number(button.dataset.journalRemove);
    rows.splice(index,1);
    drawRows(rows,Math.min(index,rows.length-1));
    changed();
  },{signal});
  by('[data-journal-reset]').addEventListener('click',()=>{
    current=checkedJournalScenario(journalDefault);
    dirty=false;
    setFields();
    show();
    inputStatus.textContent='已加载默认尾帧截断示例。';
    save?.(current);
  },{signal});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      const ops=readRows().map(([op,key,value])=>op==='DEL'?['DEL',key]:['SET',key,value.trim()===''?NaN:Number(value)]);
      current=checkedJournalScenario({transaction:{id:form.elements.namedItem('id').value,ops},
        mode:form.elements.namedItem('mode').value,expected:expected.value||null});
      dirty=false;
      show();
      inputStatus.textContent='模拟重放完成。';
      save?.(current);
    }catch(error){inputStatus.textContent=error.message;}
  },{signal});
  expected.addEventListener('change',()=>{verdict.textContent='';},{signal});
  verify.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      current=snapshot();
      const report=journalTrial(current);
      save?.(current);
      verdict.textContent=report.passed===null?'当前恢复状态：'+journalStates[report.recovered.status]+'。'
        :report.passed?'恢复状态符合自定预期。':'自定验收未通过：预期'+journalStates[current.expected]+'，实际'+journalStates[report.recovered.status]+'。';
    }catch(error){verdict.textContent=error.message;}
  },{signal});
  download?.addEventListener('click',async()=>{
    try{
      current=snapshot();
      save?.(current);
      download.disabled=true;
      verdict.textContent='正在打包本机实作…';
      await deliver(current);
      if(!signal?.aborted)verdict.textContent='文件已交给浏览器下载。';
    }catch(error){if(!signal?.aborted)verdict.textContent=error.message;}
    finally{if(!signal?.aborted)download.disabled=false;}
  },{signal});
}
