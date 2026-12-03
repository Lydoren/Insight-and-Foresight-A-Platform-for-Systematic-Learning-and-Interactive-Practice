import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/storage.js';
import { depthBufferCodingHref } from '../tools/coding-lab-bridge.js';
import { depthBufferCases, depthBufferPlan, encodeDepthBufferConfig } from '../tools/depth-buffer.js';
import { bindPlayback } from './playback.js';
import { cameraCoordinates, orbitCamera, screenProjection } from './spatial-projection.js';

export const depthBufferDefinition = {
  label:'三维遮挡实验台',
  subject:'cs',
  intro:'旋转两张三角面，在二维缓冲里逐像素核对深度与绘制顺序。',
};

const rules={less:'严格小于',lequal:'小于或等于',off:'关闭深度测试'};
const gridSize=8;
const origin=[0,0,0];
const keys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End']);
const digits = value => Number(value.toFixed(2));

function number(depth) {
  return depth===null||depth===undefined?'—':String(digits(depth[0]/depth[1]));
}

function exact(depth) {
  if(!depth)return '—';
  if(depth[1]===1)return String(depth[0]);
  const quotient=depth[0]/depth[1];
  return depth.join('/')+(digits(quotient)===quotient?' = ':' ≈ ')+number(depth);
}

export function depthBufferPage(back,related) {
  return '<div class="page zb-page" data-lab="depthBuffer">'
    + '<header class="zb-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/spatial','‹ 二维／三维空间','text-link')+back
    + link('#/experiments/diffuseLighting','三维光照 ›','text-link')
    + '</nav><h1>三维遮挡实验台</h1><p>转动场景查看前后关系，再逐格核对深度。</p></div>'
    + '<img src="assets/depth-buffer-observatory.webp" width="422" height="213" alt="" decoding="async"></header>'
    + '<section aria-label="三维遮挡实验"><div id="simulation-host"></div></section>'+related+'</div>';
}

export function depthBufferThumbnail() {
  return '<div class="zb-thumbnail" role="img" aria-label="两张交叠的三角面">'
    + '<span></span><span></span></div>';
}

function diagram(plan,[px,py],yaw,visible) {
  const camera=orbitCamera(yaw,32,20);
  const top=Math.max(8,...plan.config.depths.flat());
  const project=([x,y,z])=>cameraCoordinates([x-4,y-4,(z-top/2)*.72],camera);
  const bounds=[0,8.6].flatMap(x=>[0,8.6].flatMap(y=>[0,top+.6].map(z=>project([x,y,z]))));
  const horizontal=bounds.map(point=>point[0]),vertical=bounds.map(point=>point[1]);
  const fitted=values=>[(Math.min(...values)+Math.max(...values))/2,Math.max(...values)-Math.min(...values)];
  const [middleX,spanX]=fitted(horizontal),[middleY,spanY]=fitted(vertical);
  const scale=Math.min(338/spanX,222/spanY);
  const view={width:422,height:292,focalLength:20*scale,distance:20,mode:'orthographic'};
  const cast=point=>{
    const [x,y,z]=project(point);
    return screenProjection([x-middleX,y-middleY,z],view);
  };
  const coords=point=>{
    const {x,y}=cast(point);
    return digits(x)+','+digits(y);
  };
  const line=(a,b,cls)=>'<path class="'+cls+'" d="M'+coords(a)+'L'+coords(b)+'"/>';
  const circle=(point,r,cls)=>{
    const [x,y]=coords(point).split(',');
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+cls+'"/>';
  };
  const label=(point,text,cls)=>{
    const {x,y}=cast(point);
    return '<text class="'+cls+'" x="'+digits(x)+'" y="'+digits(y-5)+'">'+text+'</text>';
  };
  const lattice=Array.from({length:9},(_,point)=>line([point,0,0],[point,8,0],'zb-space-grid')
    + line([0,point,0],[8,point,0],'zb-space-grid')).join('');
  const axes=[['X',[8.6,0,0]],['Y',[0,8.6,0]],['Z',[0,0,top+.6]]];
  const structure=axes.map(([name,end])=>line(origin,end,'zb-axis')+label(end,name,'zb-axis-label')).join('');
  const corners=[[0,0],[8,0],[8,8],[0,8]];
  const volume=corners.map(([x,y],index)=>{
    const next=corners[(index+1)%corners.length];
    return line([x,y,0],[x,y,top],'zb-volume')+line([x,y,top],[...next,top],'zb-volume');
  }).join('');
  const surfaces=plan.triangles.map(triangle=>({
    ...triangle,depth:triangle.vertices.reduce((sum,point)=>sum+project(point)[2],0),
  })).sort((a,b)=>b.depth-a.depth).map(({id,vertices})=>{
    const center=vertices[0].map((_,axis)=>vertices.reduce((sum,point)=>sum+point[axis],0)/3);
    return '<g class="zb-face zb-face-'+id+'"><polygon points="'+vertices.map(coords).join(' ')+'"/>'
      + vertices.map(point=>circle(point,3.6,'zb-vertex')).join('')+label(center,id,'zb-face-label')+'</g>';
  }).join('');
  const samples=plan.input.fragments.filter(part=>part.x===px&&part.y===py);
  const ray=line([px+.5,py+.5,0],[px+.5,py+.5,top],'zb-ray');
  const intersections=samples.map(sample=>circle([px+.5,py+.5,sample.depth[0]/sample.depth[1]],
    visible===sample.id?6:4,'zb-ray-point'+(visible===sample.id?' zb-ray-visible':''))).join('');
  return '<svg viewBox="0 0 422 292" role="img" aria-label="由实际顶点和深度生成的三维三角面，采样线穿过像素 '
    + px+'，'+py+'">'+lattice+volume+structure+surfaces+ray+intersections+'</svg>';
}

function options(kind,label,entries) {
  return '<div class="zb-option-group zb-'+kind+'-options" role="group" aria-label="'+label+'">'
    + entries.map(([id,text])=>'<button type="button" aria-pressed="false" data-zb-'+kind+'="'+id+'">'
      +esc(text)+'</button>').join('')+'</div>';
}

function controls() {
  return '<div class="zb-setup">'
    + options('scene','场景',Object.entries(depthBufferCases).map(([id,{label}])=>[id,label]))
    + options('rule','深度比较规则',Object.entries(rules))
    + '<button type="button" data-zb-order aria-pressed="false">'+icon('layers')
    + '<span>反转绘制顺序</span><strong data-zb-order-value></strong></button>'
    + '<details class="zb-vertex-edit" data-zb-edit><summary>'+icon('settings')+'调整顶点深度</summary>'
    + '<form novalidate data-zb-form><div class="zb-depth-fields">'
    + ['A','B'].map((id,triangle)=>'<fieldset><legend>三角面 '+id+'</legend><div>'
      + [1,2,3].map(index=>'<label>顶点 '+index+'<input type="number" name="z'+(triangle*3+index)
        +'" min="0" max="16" step="1"></label>').join('')+'</div></fieldset>').join('')
    + '</div><button type="submit">应用深度</button><p role="alert" data-zb-error hidden></p></form></details></div>';
}

function tileGrid() {
  const indices=Array.from({length:gridSize},(_,index)=>'<span>'+index+'</span>').join('');
  const cells=Array.from({length:gridSize*gridSize},(_,index)=>
    '<button type="button" data-zb-cell="'+index+'" tabindex="-1" aria-pressed="false">·</button>').join('');
  return '<div class="zb-pixel-layout"><div class="zb-x-scale" aria-hidden="true">'+indices+'</div>'
    + '<div class="zb-y-scale" aria-hidden="true">'+indices+'</div>'
    + '<div class="zb-cells" role="group" aria-label="8 行 8 列缓冲像素">'+cells+'</div></div>';
}

function playback() {
  return '<div class="zb-play" role="group" aria-label="光栅回放控制">'
    + '<button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button><div class="zb-play-track">'
    + '<label><span class="sr-only">回放进度</span><input type="range" data-playback-range min="0" value="0" step="1"></label>'
    + '<output data-playback-position></output></div></div>';
}

function workspace() {
  return '<div class="zb-workspace" data-zb-workspace>'+controls()+'<div class="zb-panels">'
    + '<section class="zb-panel zb-visual"><header><h2>'+icon('cube')+'三维场景</h2></header>'
    + '<div class="zb-world" data-zb-world></div><label class="zb-yaw">观察角度<input type="range" min="-180" max="180"'
    + ' step="1" value="38" data-zb-yaw><output data-zb-angle></output></label>'
    + '<p class="zb-rotation-note">旋转观察图。二维缓冲沿用固定正交相机。</p></section>'
    + '<section class="zb-panel zb-visual zb-grid-panel"><header><h2>'+icon('table')+'二维缓冲</h2>'
    + options('view','缓冲显示',[['color','颜色'],['depth','深度']])+'</header>'
    + '<div class="zb-pixel-panel">'+tileGrid()+'<aside class="zb-counts"><span class="zb-key-a">三角面 A</span>'
    + '<span class="zb-key-b">三角面 B</span><p data-zb-counts></p></aside></div></section></div>'
    + '<section class="zb-panel zb-probe"><header><h2>'+icon('notes')+'像素深度轨迹</h2><p data-zb-pixel></p></header>'
    + '<div class="zb-probe-data"><table><thead><tr><th scope="col">片元</th><th scope="col">候选深度</th>'
    + '<th scope="col">旧深度</th><th scope="col">测试结果</th></tr></thead><tbody data-zb-attempts></tbody></table>'
    + '<div class="zb-current" aria-live="polite"><strong>当前可见</strong><output data-zb-visible>—</output></div></div></section>'
    + playback()+'<p class="zb-frame" data-zb-frame></p>'
    + '<div class="zb-actions"><a data-zb-code>'+icon('code')+'写代码核对</a>'
    + '<button type="button" data-zb-export>'+icon('download')+'导出缓冲</button><a data-zb-replay>当前帧链接</a></div>'
    + '<p data-zb-status class="zb-status" role="status"></p>'
    + '<section class="zb-panel zb-comparison"><header><h2>'+icon('chart')+'绘制顺序对照</h2></header>'
    + '<p data-zb-comparison></p></section><p class="zb-scope">每格在中心采样。实验使用不透明的三角面和固定正交相机，未写入的深度显示为横线。</p></div>';
}

function attemptsMarkup(attempts,rule) {
  if(!attempts.length)return '<tr><td colspan="4">这一格尚未处理到片元。</td></tr>';
  return attempts.map(item=>{
    const result=rule==='off'?'覆盖颜色':item.tie?(item.passed?'等深通过':'等深拒绝')
      :item.passed?'通过':'拒绝';
    return '<tr><th scope="row">'+item.id+'</th><td>'+exact(item.depth)+'</td><td>'+exact(item.old?.depth)
      +'</td><td data-zb-passed="'+item.passed+'">'+result+'</td></tr>';
  }).join('');
}

export function mountDepthBuffer(host,{chapterId,session,onSuspend}={}) {
  host.innerHTML=workspace();
  const query=selector=>host.querySelector(selector);
  const all=selector=>Array.from(host.querySelectorAll(selector));
  const lessonDefault=chapterId==='cs-graphics-exhibit-visibility-case'?'layers':'cross';
  let plan=depthBufferPlan(session?.parameters)??depthBufferPlan({scene:lessonDefault,rule:'less',order:'AB'});
  let step=plan.frames.length-1;
  let pixel=Number.isInteger(session?.pixel)&&session.pixel>=0&&session.pixel<64?session.pixel:10;
  let view=session?.view==='depth'?'depth':'color';
  let opposite,drag=null;
  const world=query('[data-zb-world]');
  const pixelPanel=query('.zb-grid-panel');
  const yawInput=query('[data-zb-yaw]');
  const angle=query('[data-zb-angle]');
  const cells=all('[data-zb-cell]');
  const counts=query('[data-zb-counts]');
  const attemptList=query('[data-zb-attempts]');
  const locationText=query('[data-zb-pixel]');
  const visibleOutput=query('[data-zb-visible]');
  const order=query('[data-zb-order]');
  const orderValue=query('[data-zb-order-value]');
  const sceneButtons=all('[data-zb-scene]');
  const ruleButtons=all('[data-zb-rule]');
  const viewButtons=all('[data-zb-view]');
  const comparison=query('[data-zb-comparison]');
  const form=query('[data-zb-form]');
  const edit=query('[data-zb-edit]');
  const error=query('[data-zb-error]');
  const fields=Array.from(form.querySelectorAll('input'));
  const code=query('[data-zb-code]');
  const replay=query('[data-zb-replay]');
  const position=query('[data-playback-position]');
  const frameText=query('[data-zb-frame]');
  const status=query('[data-zb-status]');

  if(Number.isFinite(session?.yaw))yawInput.value=session.yaw;
  function drawWorld() {
    const yaw=yawInput.valueAsNumber;
    angle.textContent=yaw+'°';
    world.innerHTML=diagram(plan,[pixel%gridSize,Math.floor(pixel/gridSize)],yaw,plan.frames[step].pixels[pixel]?.id);
  }

  function paint() {
    const frame=plan.frames[step];
    const active=frame.pixels[pixel];
    const [x,y]=[pixel%gridSize,Math.floor(pixel/gridSize)];
    pixelPanel.dataset.zbMode=view;
    for(const [index,button] of cells.entries()) {
      const sample=frame.pixels[index];
      const column=index%gridSize,row=Math.floor(index/gridSize);
      button.tabIndex=index===pixel?0:-1;
      button.setAttribute('aria-pressed',String(index===pixel));
      button.setAttribute('aria-label','像素 '+column+'，'+row+'。'+(sample?'可见 '+sample.id+'，深度 '+number(sample.depth):'空'));
      button.dataset.zbOwner=sample?.id??'empty';
      button.dataset.zbHasDepth=String(Boolean(sample?.depth));
      button.dataset.zbScan=String(frame.row===row&&step<plan.frames.length-1);
      if(sample?.depth)button.style.setProperty('--zb-depth-light', (39-20*sample.depth[0]/sample.depth[1]/16)+'%');
      button.textContent=view==='depth'?number(sample?.depth):sample?.id??'·';
    }
    for(const button of viewButtons)button.setAttribute('aria-pressed',String(button.dataset.zbView===view));
    const selected=plan.attempts.slice(0,frame.count).filter(candidate=>candidate.x===x&&candidate.y===y);
    attemptList.innerHTML=attemptsMarkup(selected,plan.config.rule);
    visibleOutput.textContent=active?.id??'空';
    visibleOutput.dataset.zbOwner=active?.id??'empty';
    locationText.textContent='像素 ('+x+', '+y+') · 中心 ('+(x+.5)+', '+(y+.5)+')';
    const totals=frame.pixels.reduce((count,entry)=>{
      if(entry)count[entry.id]++;
      return count;
    },{A:0,B:0});
    counts.textContent='A '+totals.A+' 格 · B '+totals.B+' 格';
    frameText.textContent=frame.id
      ? frame.id+' 第 '+frame.row+' 行 · 通过 '+frame.passed+' · 拒绝 '+frame.rejected
      : '缓冲已清空，开始扫描第一张三角面。';
    replay.href='#/experiments/depthBuffer/replay/'+encodeDepthBufferConfig(plan.config)+'/'+step;
    status.textContent='';
    drawWorld();
  }

  function prepare(resetFields) {
    opposite=depthBufferPlan({...plan.config,order:plan.config.order==='AB'?'BA':'AB'});
    const diff=plan.result.pixels.filter((tile,index)=>(tile?.id??null)!==(opposite.result.pixels[index]?.id??null)).length;
    orderValue.textContent=plan.config.order.split('').join(' → ');
    order.setAttribute('aria-pressed',String(plan.config.order==='BA'));
    for(const button of sceneButtons)button.setAttribute('aria-pressed',String(button.dataset.zbScene===plan.config.scene));
    for(const button of ruleButtons)button.setAttribute('aria-pressed',String(button.dataset.zbRule===plan.config.rule));
    if(resetFields)fields.forEach((field,index)=>{field.value=plan.config.depths[Math.floor(index/3)][index%3];});
    error.hidden=true;
    code.href=depthBufferCodingHref(plan.config);
    comparison.textContent='反转后，最终有 '+diff+' 格的可见三角面改变。'
      +'当前顺序通过 '+plan.result.passed+' 次，反向通过 '+opposite.result.passed+' 次。';
  }
  prepare(true);

  const player=bindPlayback(query('.zb-play'),{
    getMax:()=>plan.frames.length-1,
    initialStep:session?.step??step, interval:310,
    onFrame:index=>{step=index;paint();},
    onState:state=>{position.textContent='第 '+state.step+' / '+state.total+' 步';},
  });

  function change(next,refreshFields) {
    plan=next;
    prepare(refreshFields);
    player.seek(step);
  }

  function selectPixel(index,focus=false) {
    pixel=index;
    paint();
    if(focus)cells[pixel].focus({preventScroll:true});
  }

  function handleClick(event) {
    const scene=event.target.closest('[data-zb-scene]')?.dataset.zbScene;
    if(scene)change(depthBufferPlan({scene,rule:plan.config.rule,order:plan.config.order}),true);
    const rule=event.target.closest('[data-zb-rule]')?.dataset.zbRule;
    if(rule)change(depthBufferPlan({...plan.config,rule}),false);
    if(event.target.closest('[data-zb-order]'))change(opposite,false);
    const mode=event.target.closest('[data-zb-view]')?.dataset.zbView;
    if(mode) {view=mode;paint();}
    const cell=event.target.closest('[data-zb-cell]');
    if(cell)selectPixel(Number(cell.dataset.zbCell));
    if(event.target.closest('[data-zb-export]')) {
      const {width,height}=plan.input;
      const payload={config:plan.config,width,height,step,...plan.frames[step]};
      const saved=downloadText('depth-buffer-'+encodeDepthBufferConfig(plan.config)+'-step-'+step+'.json',
        JSON.stringify(payload,null,2)+'\n','application/json;charset=utf-8');
      status.textContent=saved?'已导出当前缓冲。':'导出未完成，请重试。';
    }
  }

  function handleKey(event) {
    if(!event.target.closest('[data-zb-cell]')||!keys.has(event.key))return;
    event.preventDefault();
    const [x,y]=[pixel%gridSize,Math.floor(pixel/gridSize)];
    const movement={ArrowLeft:[Math.max(0,x-1),y],ArrowRight:[Math.min(7,x+1),y],
      ArrowUp:[x,Math.max(0,y-1)],ArrowDown:[x,Math.min(7,y+1)],Home:[0,y],End:[7,y]};
    const [nextX,nextY]=movement[event.key];
    selectPixel(nextY*gridSize+nextX,true);
  }

  function applyFields(event) {
    event.preventDefault();
    const values=fields.map(field=>field.valueAsNumber);
    const next=depthBufferPlan({...plan.config,depths:[values.slice(0,3),values.slice(3)]});
    if(!next) {
      error.textContent='六个顶点的深度都需要是 0 到 16 的整数。';
      error.hidden=false;
      fields.find((_,index)=>!Number.isInteger(values[index])||values[index]<0||values[index]>16)?.focus();
      return;
    }
    change(next,true);
    edit.open=false;
    edit.querySelector('summary').focus();
  }

  function startDrag(event) {
    if(event.button!==0)return;
    drag={id:event.pointerId,start:event.clientX,yaw:yawInput.valueAsNumber};
    world.setPointerCapture(event.pointerId);
  }
  function moveDrag(event) {
    if(drag?.id!==event.pointerId)return;
    const value=drag.yaw+(event.clientX-drag.start)*.65;
    yawInput.value=Math.max(-180,Math.min(180,Math.round(value)));
    drawWorld();
  }
  function endDrag(event) {if(drag?.id===event.pointerId)drag=null;}

  host.addEventListener('click',handleClick);
  host.addEventListener('keydown',handleKey);
  form.addEventListener('submit',applyFields);
  yawInput.addEventListener('input',drawWorld);
  world.addEventListener('pointerdown',startDrag);
  world.addEventListener('pointermove',moveDrag);
  world.addEventListener('pointerup',endDrag);
  world.addEventListener('pointercancel',endDrag);
  return ()=>{
    onSuspend?.({parameters:plan.config,step,pixel,view,yaw:yawInput.valueAsNumber});
    host.removeEventListener('click',handleClick);
    host.removeEventListener('keydown',handleKey);
    form.removeEventListener('submit',applyFields);
    yawInput.removeEventListener('input',drawWorld);
    world.removeEventListener('pointerdown',startDrag);
    world.removeEventListener('pointermove',moveDrag);
    world.removeEventListener('pointerup',endDrag);
    world.removeEventListener('pointercancel',endDrag);
    player.dispose();
  };
}
