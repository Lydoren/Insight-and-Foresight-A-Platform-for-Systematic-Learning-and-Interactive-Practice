import {checkedTopology,topologyLinks,topologyReport,topologyRouters,topologyStatuses,topologyTables} from './model.mjs';

const titles={edit:'编辑拓扑',flows:'逐流证据',export:'离线交付'};
const steps={local:'本地交付',forward:'转发',direct:'直连交付',...topologyStatuses};
const points={R1:[.15,.51],R2:[.49,.21],R3:[.49,.80],R4:[.84,.51]};
const routerOptions=topologyRouters.map(router=>'<option>'+router+'</option>').join('');
const tableOptions=Object.entries(topologyTables).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('');
const statusOptions=Object.entries(topologyStatuses).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('');
const title=id=>'<h2 id="topology-'+id+'-title" tabindex="-1">'+titles[id]+'</h2>';
const label=(text,control)=>'<label>'+text+control+'</label>';

export function topologyWorkspace({deliverable=true}={}){
  return '<div class="topology-project-workspace"><div class="topology-grid">'
    +'<section class="topology-card topology-editor" data-topology-section="edit" aria-labelledby="topology-edit-title">'+title('edit')
    +'<form data-topology-editor novalidate><div class="topology-configuration"><figure class="topology-map">'
    +'<canvas data-topology-map role="img" aria-label="R1 至 R4 的四节点拓扑"></canvas><figcaption>亮线为本流走过的链路；灰虚线表示关闭。</figcaption></figure>'
    +'<fieldset class="topology-switches"><legend>链路开关</legend>'+topologyLinks.map(key=>'<label><input type="checkbox" name="link" value="'+key+'">'+key+'</label>').join('')
    +'</fieldset></div><div class="topology-route-toolbar">'+label('编辑哪一版路由表','<select name="editing">'+tableOptions+'</select>')
    +'<button type="button" data-topology-route-add>添加路由</button></div>'
    +'<div class="topology-route-headers" aria-hidden="true"><span>路由器</span><span>目的前缀</span><span>下一跳</span><span></span></div><div data-topology-routes></div>'
    +'<button type="submit" class="topology-primary">应用拓扑并复跑</button></form><p class="topology-status" role="status" data-topology-editor-status></p></section>'
    +'<section class="topology-card topology-evidence" data-topology-section="flows" aria-labelledby="topology-flows-title">'+title('flows')
    +'<div data-topology-flow-tabs class="topology-flow-tabs" role="group" aria-label="选择测试流"></div>'
    +'<div data-topology-trace></div><details class="topology-flow-details"><summary>编辑当前测试流</summary>'
    +'<form data-topology-flow novalidate><div class="topology-flow-fields">'
    +label('测试流名称','<input name="label" maxlength="32">')
    +label('起点','<select name="start">'+routerOptions+'</select>')
    +label('静态路由表','<select name="table">'+tableOptions+'</select>')
    +label('目标文档地址','<input name="destination" maxlength="15">')
    +label('进入 TTL','<input name="ttl" type="number" min="1" max="32" step="1">')
    +label('预期状态','<select name="status">'+statusOptions+'</select>')
    +label('预期剩余 TTL','<input name="remaining" type="number" min="0" max="32" step="1">')
    +label('预期完整路径','<input name="path" placeholder="R1, R2, R4, 198.51.100.42" maxlength="240">')
    +'</div><div class="topology-actions"><button type="submit" class="topology-primary">应用测试流</button>'
    +'<button type="button" data-topology-flow-reset>撤销本次编辑</button>'
    +'<button type="button" data-topology-flow-remove>移除此流</button></div></form></details>'
    +'<div class="topology-actions topology-flow-controls"><button type="button" data-topology-flow-add>新增测试流</button>'
    +'<button type="button" data-topology-all>运行全部验收</button></div>'
    +'<p class="topology-status" role="status" data-topology-flow-status></p></section></div>'
    +'<section class="topology-export" data-topology-section="export" aria-labelledby="topology-export-title">'+title('export')
    +'<div class="topology-actions"><span data-topology-suite-total></span>'
    +(deliverable?'<button type="button" class="topology-primary" data-topology-download>下载可运行 ZIP</button>':'')+'</div>'
    +'<p class="topology-status" role="status" data-topology-release-status></p>'
    +(deliverable?'<p>解压后用 <code>npm test</code> 验收，<code>npm start</code> 查看报告，<code>npm run view</code> 打开本机预览。</p>':'')
    +'</section></div>';
}

const pathText=path=>path.join(' → ');
function mismatchText(mismatch){
  if(!mismatch)return '通过：路径、状态与剩余 TTL 均符合预期。';
  const value=item=>item===null?'（无此节点）':mismatch.field==='status'?topologyStatuses[item]:item;
  const label=mismatch.field==='path'?'路径第 '+(mismatch.index+1)+' 个节点':mismatch.field==='status'?'交付状态':'剩余 TTL';
  return '首处不同：'+label+'，预期 '+value(mismatch.expected)+'，实际 '+value(mismatch.actual)+'。';
}
function traceHtml({flow,actual,mismatch,passed}){
  const rows=actual.steps.map(step=>'<tr><th scope="row">'+step.at+'</th><td>'+ (step.prefix??'—')+'</td><td>'
    +(step.next==='direct'?'直连':step.next??'—')+'</td><td>'+step.enter+' → '+step.leave+'</td><td>'+steps[step.decision]+'</td></tr>').join('');
  return '<h3 data-topology-path>'+pathText(actual.path)+'</h3><dl class="topology-metrics">'
    +'<div><dt>进入 TTL</dt><dd>'+flow.ttl+'</dd></div><div><dt>剩余 TTL</dt><dd data-topology-remaining>'+actual.remaining+'</dd></div>'
    +'<div><dt>状态</dt><dd data-topology-result-status="'+actual.status+'">'+topologyStatuses[actual.status]+'</dd></div></dl>'
    +'<div class="topology-table" tabindex="0" role="region" aria-label="逐跳查表与 TTL 明细"><table><thead><tr>'
    +'<th scope="col">设备</th><th scope="col">最长前缀</th><th scope="col">下一跳</th><th scope="col">TTL</th><th scope="col">动作</th>'
    +'</tr></thead><tbody>'+rows+'</tbody></table></div>'
    +'<p class="topology-verdict" data-topology-verdict data-passed="'+passed+'">'+mismatchText(mismatch)+'</p>';
}

function drawMap(canvas,links,path){
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const density=Math.min(2,globalThis.devicePixelRatio||1);
  const width=rect.width,height=rect.height;
  canvas.width=Math.round(width*density);canvas.height=Math.round(height*density);
  const ctx=canvas.getContext('2d');
  ctx.scale(density,density);
  const position=id=>[points[id][0]*width,points[id][1]*height];
  const walked=new Set(path.slice(0,-1).flatMap((id,index)=>topologyRouters.includes(path[index+1])?[[id,path[index+1]].sort().join('–')]:[]));
  for(const [key,on] of Object.entries(links)){
    const [from,to]=key.split('–');
    const [x,y]=position(from),[endX,endY]=position(to);
    ctx.strokeStyle=!on?'#8c877b':walked.has(key)?'#187d6a':'#b37a38';
    ctx.lineWidth=walked.has(key)?4:2;
    ctx.setLineDash(!on?[5,4]:[]);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.font='700 15px system-ui,sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for(const id of topologyRouters){
    const [x,y]=position(id);
    const radius=23;
    ctx.fillStyle=path.includes(id)?'#d4e9df':'#fff2d8';
    ctx.strokeStyle='#185e57';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#183e37';ctx.fillText(id,x,y);
  }
}

export function mountTopologyWorkspace(root,{data,active,signal,save,deliver}={}){
  const by=selector=>root.querySelector(selector);
  const editor=by('[data-topology-editor]'),flowForm=by('[data-topology-flow]');
  const routeList=by('[data-topology-routes]'),tabs=by('[data-topology-flow-tabs]');
  const flowStatus=by('[data-topology-flow-status]'),editorStatus=by('[data-topology-editor-status]');
  const release=by('[data-topology-release-status]'),map=by('[data-topology-map]');
  const download=by('[data-topology-download]'),routeAdd=by('[data-topology-route-add]');
  let current=checkedTopology(data);
  let activeId=current.flows.some(flow=>flow.id===active)?active:current.flows[0].id;
  let table='primary',draft=structuredClone(current.routes),topologyDirty=false,flowDirty=false;
  let report=topologyReport(current);
  const chosen=()=>report.flows.find(result=>result.flow.id===activeId);
  const formValue=name=>flowForm.elements.namedItem(name);
  function remember(){save?.({data:current,active:activeId});}

  function readRoutes(){
    draft[table]=[...routeList.children].map(row=>({
      at:row.querySelector('[name=routeAt]').value,
      prefix:row.querySelector('[name=routePrefix]').value,
      next:row.querySelector('[name=routeNext]').value,
    }));
  }
  function drawRoutes(focus){
    routeList.replaceChildren();
    for(const [index,item] of draft[table].entries()){
      const row=root.ownerDocument.createElement('div');
      row.className='topology-route-row';
      row.innerHTML='<select name="routeAt" aria-label="第 '+(index+1)+' 条路由器">'+routerOptions+'</select>'
        +'<input name="routePrefix" aria-label="第 '+(index+1)+' 条目的前缀" maxlength="18" placeholder="198.51.100.0/24">'
        +'<select name="routeNext" aria-label="第 '+(index+1)+' 条下一跳">'+routerOptions+'<option value="direct">直连</option></select>'
        +'<button type="button" data-topology-route-remove="'+index+'" aria-label="移除第 '+(index+1)+' 条路由">×</button>';
      row.querySelector('[name=routeAt]').value=item.at;
      row.querySelector('[name=routePrefix]').value=item.prefix;
      row.querySelector('[name=routeNext]').value=item.next;
      routeList.append(row);
    }
    routeAdd.disabled=draft[table].length>=24;
    if(focus)routeList.lastElementChild?.querySelector('input')?.focus();
  }
  function drawFlow(){
    const {flow}=chosen();
    for(const key of ['label','start','table','destination','ttl'])formValue(key).value=flow[key];
    formValue('status').value=flow.expected.status;
    formValue('remaining').value=flow.expected.remaining;
    formValue('path').value=pathText(flow.expected.path);
    by('[data-topology-flow-remove]').disabled=current.flows.length<=1;
    flowDirty=false;
  }
  function graph(){drawMap(map,current.links,chosen().actual.path);}
  function refresh(){
    report=topologyReport(current);
    tabs.replaceChildren(...report.flows.map(result=>{
      const button=root.ownerDocument.createElement('button');
      button.type='button';
      button.dataset.topologySelect=result.flow.id;
      button.dataset.passed=String(result.passed);
      button.setAttribute('aria-pressed',String(activeId===result.flow.id));
      button.textContent=result.flow.label;
      return button;
    }));
    by('[data-topology-flow-add]').disabled=current.flows.length>=12;
    by('[data-topology-trace]').innerHTML=traceHtml(chosen());
    by('[data-topology-suite-total]').textContent=report.passed+' / '+report.total+' 条测试流通过';
    graph();
  }
  function routeChanged(){
    topologyDirty=true;
    editorStatus.textContent='正在编辑。应用后更新全套测试流。';
  }

  for(const input of editor.querySelectorAll('[name=link]'))input.checked=current.links[input.value];
  drawRoutes();
  refresh();
  drawFlow();
  const observer=new ResizeObserver(graph);
  observer.observe(map);
  signal?.addEventListener('abort',()=>observer.disconnect(),{once:true});

  editor.addEventListener('input',event=>{if(event.target.name!=='editing')routeChanged();},{signal});
  editor.elements.namedItem('editing').addEventListener('change',event=>{
    readRoutes();
    table=event.target.value;
    drawRoutes();
  },{signal});
  routeAdd.addEventListener('click',()=>{
    readRoutes();
    if(draft[table].length>=24)return;
    draft[table].push({at:'R1',prefix:'',next:'R2'});
    drawRoutes(true);
    routeChanged();
  },{signal});
  routeList.addEventListener('click',event=>{
    const action=event.target.closest('[data-topology-route-remove]');
    if(!action)return;
    readRoutes();
    draft[table].splice(Number(action.dataset.topologyRouteRemove),1);
    drawRoutes();
    routeChanged();
    routeAdd.focus();
  },{signal});
  editor.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      readRoutes();
      const links=Object.fromEntries([...editor.querySelectorAll('[name=link]')].map(input=>[input.value,input.checked]));
      current=checkedTopology({...current,links,routes:draft});
      draft=structuredClone(current.routes);
      topologyDirty=false;
      refresh();
      editorStatus.textContent='已应用当前拓扑。'+report.passed+' / '+report.total+' 条测试流通过。';
      release.textContent='';
      remember();
    }catch(error){editorStatus.textContent=error.message;}
  },{signal});
  tabs.addEventListener('click',event=>{
    const button=event.target.closest('[data-topology-select]');
    if(!button)return;
    if(flowDirty){flowStatus.textContent='请先应用当前测试流或撤销编辑。';return;}
    activeId=button.dataset.topologySelect;
    refresh();
    drawFlow();
    tabs.querySelector('[aria-pressed=true]').focus();
    flowStatus.textContent='';
    remember();
  },{signal});
  flowForm.addEventListener('input',()=>{
    flowDirty=true;
    flowStatus.textContent='测试流正在编辑，应用后重新核对。';
  },{signal});
  by('[data-topology-flow-reset]').addEventListener('click',()=>{
    drawFlow();
    flowStatus.textContent='已恢复当前测试流。';
  },{signal});
  by('[data-topology-flow-add]').addEventListener('click',()=>{
    if(flowDirty){flowStatus.textContent='请先应用当前测试流或撤销编辑。';return;}
    if(current.flows.length>=12)return;
    const id=Array.from({length:12},(_,index)=>'F'+(index+1)).find(key=>!current.flows.some(flow=>flow.id===key));
    current=checkedTopology({...current,flows:[...current.flows,{...chosen().flow,id,label:'测试流 '+id}]});
    activeId=id;
    refresh();
    drawFlow();
    by('.topology-flow-details').open=true;
    formValue('label').focus();
    flowStatus.textContent='已复制当前参数为 '+id+'，可以编辑后应用。';
    remember();
  },{signal});
  by('[data-topology-flow-remove]').addEventListener('click',()=>{
    if(current.flows.length<=1)return;
    current=checkedTopology({...current,flows:current.flows.filter(flow=>flow.id!==activeId)});
    activeId=current.flows[0].id;
    refresh();
    drawFlow();
    flowStatus.textContent='已移除该测试流。';
    tabs.querySelector('[aria-pressed=true]').focus();
    remember();
  },{signal});
  flowForm.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      const expectedPath=formValue('path').value.trim().split(/[\s,，→]+|->/u).filter(Boolean);
      const replacement={id:activeId,label:formValue('label').value,start:formValue('start').value,table:formValue('table').value,
        destination:formValue('destination').value,ttl:formValue('ttl').valueAsNumber,
        expected:{path:expectedPath,status:formValue('status').value,remaining:formValue('remaining').valueAsNumber}};
      current=checkedTopology({...current,flows:current.flows.map(flow=>flow.id===activeId?replacement:flow)});
      refresh();
      drawFlow();
      flowStatus.textContent=mismatchText(chosen().mismatch);
      release.textContent='';
      remember();
    }catch(error){flowStatus.textContent=error.message;}
  },{signal});
  by('[data-topology-all]').addEventListener('click',()=>{
    if(topologyDirty||flowDirty){flowStatus.textContent='请先应用正在编辑的设置。';return;}
    refresh();
    const failed=report.flows.find(result=>!result.passed);
    if(failed){
      activeId=failed.flow.id;
      refresh();
      drawFlow();
    }
    flowStatus.textContent=report.passed+' / '+report.total+' 条通过。'+(failed?mismatchText(failed.mismatch):'');
  },{signal});
  download?.addEventListener('click',async()=>{
    try{
      if(!deliver)return;
      if(topologyDirty||flowDirty)throw new Error('请先应用拓扑或正在编辑的测试流。');
      download.disabled=true;
      release.textContent='正在打包离线验收…';
      await deliver(current);
      if(!signal?.aborted)release.textContent='文件已交给浏览器下载。';
    }catch(error){if(!signal?.aborted)release.textContent=error.message;}
    finally{if(!signal?.aborted)download.disabled=false;}
  },{signal});
}
