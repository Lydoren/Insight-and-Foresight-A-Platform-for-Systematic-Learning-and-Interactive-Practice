import { esc, icon, link } from '../components/ui.js';
import { spatialPreviewFrame, spatialPreviewGrid, spatialPreviewStages } from '../tools/spatial-series-preview.js';

const project = '#/computer-studio/project/render-stage';
const path = '#/computer/path/render-stage';
const asset = stage => 'assets/spatial-stage-' + stage + '.webp';
const pretty = number => Number(number.toFixed(2)).toString();
const faceNames = { teal:'青色面', amber:'琥珀面' };
const previewInstructions = {
  transform:'沿 X 轴平移三角形，看看哪些像素随顶点移动。',
  projection:'切换透视和正交投影，对照同一组顶点的屏幕落点。',
  clipping:'调节近面，查看交点怎样形成新的多边形。',
  raster:'换用另一处格内采样位置，核对边缘覆盖。',
  depth:'移动琥珀面，再点选两个面重叠的像素，比较深度。',
  texture:'保持像素不动，切换插值方法，核对纹理坐标和采样格。',
  lighting:'调节光线夹角，观察青色面变暗时覆盖是否变化。',
};

function stageLinks(step) {
  return link(step.experiment,icon('flask')+' 做实验','ss-gold')
    +link(step.lesson,icon('book')+' 学原理')+link(step.code,icon('code')+' 写代码');
}

export function spatialExperimentSeriesPage({ description, catalogue, steps }, requestedStage) {
  const initialStage=spatialPreviewStages.find(stage=>stage.id===requestedStage)?.id ?? 'projection';
  return `<div class="page visual-series-page spatial-series" data-experiment-series="spatial" data-ss-initial="${initialStage}">
    <header class="ss-hero">
      <picture><source media="(max-width:720px)" srcset="assets/spatial-series-stage-mobile.webp">
        <img src="assets/spatial-series-stage.webp" width="827" height="255" alt="" fetchpriority="high">
      </picture>
      <div><h1>二维／三维<span>空间实验</span></h1>
        <p>${esc(description)}</p><div class="ss-hero-actions">
          ${link(steps[0].experiment,icon('play')+' 开始实验','ss-gold')}
          ${link(project,icon('cube')+' 渲染实作','ss-quiet')}
        </div>
      </div>
    </header>
    <nav class="ss-stages" aria-label="渲染过程">
      ${spatialPreviewStages.map(stage=>`<button type="button" data-ss-stage="${stage.id}" aria-pressed="${stage.id===initialStage}"
          aria-controls="ss-current">
        <img src="${asset(stage.id)}" alt="" width="106" height="75"><span>${stage.title}</span>
      </button>`).join('')}
    </nav>
    <div class="ss-workspace">
      <section class="ss-views" aria-label="同一场景的空间和屏幕视图">
        <div class="ss-view"><h2>空间视图</h2><div data-ss-world></div>
          <label class="ss-orbit">旋转视角 <input data-ss-orbit type="range" min="-65" max="35" step="1" value="-35"></label>
        </div>
        <div class="ss-view"><h2>屏幕像素</h2><div data-ss-screen></div>
          <p class="ss-screen-help" id="ss-screen-help">点选像素查看它的读数。键盘可用方向键移动。</p>
        </div>
      </section>
      <section class="ss-detail" id="ss-current" aria-labelledby="ss-step-title">
        <h2 id="ss-step-title" tabindex="-1"></h2>
        <div class="ss-detail-body">
          <p data-ss-description></p>
          <div class="ss-controls" data-ss-control></div>
          <div class="ss-metrics" data-ss-metrics aria-live="polite"></div>
          <div class="ss-links" data-ss-links></div>
          <div class="ss-steppers">
            <button type="button" data-ss-move="-1">上一步</button>
            <button type="button" data-ss-play>播放流程</button>
            <button type="button" data-ss-move="1">下一步</button>
          </div>
        </div>
      </section>
    </div>
    <section class="ss-resources" aria-labelledby="ss-resource-heading">
      <h2 id="ss-resource-heading">${icon('cube')} 实验资源</h2>
      <ul role="list">${steps.map(step=>`<li data-series-step="${step.id}">
          <a data-series-experiment href="${esc(step.experiment)}"><img src="${asset(step.id)}" alt="" width="106" height="75" loading="lazy">
            <span>${esc(step.indexTitle ?? step.title)} ${icon('arrow')}</span></a>
        </li>`).join('')}
        <li class="ss-project-card"><a href="${project}"><img src="${asset('project')}" alt="" width="125" height="103" loading="lazy">
          <span>三维展台<br>渲染实作 ${icon('arrow')}</span></a></li>
      </ul>
      <nav class="ss-follow" aria-label="继续学习">
        ${link(path,'按目标学完整路线 '+icon('arrow'))}
        ${link(catalogue,'查看空间实验目录 '+icon('arrow'))}
      </nav>
    </section>
  </div>`;
}

function spatialWorld(frame, angle) {
  const radians=angle*Math.PI/180;
  const sin=Math.sin(radians);
  const cos=Math.cos(radians);
  const camera=([x,y,z])=>[132+(x*cos-z*sin)*23,143-y*26-(x*sin+z*cos)*12];
  const pairs=points=>points.map(point=>camera(point).map(pretty).join(',')).join(' ');
  const line=(start,end,style)=>'<polyline class="'+style+'" points="'+pairs([start,end])+'"/>';
  const polygon=(points,style)=>'<polygon class="'+style+'" points="'+pairs(points)+'"/>';
  const plane=depth=>[[-2.1,-1.6,depth],[2.1,-1.6,depth],[2.1,2.2,depth],[-2.1,2.2,depth]];
  const floor=Array.from({length:9},(_,i)=>line([-4,-1.7,i],[4,-1.7,i],'ss-world-grid')
    +line([i-4,-1.7,0],[i-4,-1.7,8],'ss-world-grid')).join('');
  const origin=[0,0,0];
  const window=plane(frame.near);
  const rays=window.map(point=>line(origin,point,'ss-world-ray')).join('');
  const clipped=frame.stage==='clipping' || frame.vertices.some(vertex=>vertex[2]<frame.near);
  return '<svg viewBox="0 0 330 194" role="img" aria-label="空间三角形、相机和近面">'
    +floor+polygon(window,'ss-world-plane')+rays
    +(frame.amber.length?polygon(frame.amber,'ss-world-amber'):'')
    +(clipped?polygon(frame.vertices,'ss-world-source'):'')
    +(frame.kept.length>2?polygon(frame.kept,'ss-world-face'):'')
    +frame.kept.map(point=>{
      const [x,y]=camera(point).map(pretty);
      return '<circle class="ss-world-vertex" cx="'+x+'" cy="'+y+'" r="3.4"/>';
    }).join('')
    +'<circle class="ss-world-camera" cx="132" cy="143" r="6"/><text x="113" y="166">相机</text>'
    +(frame.stage==='clipping'?'<text x="237" y="34">近面 '+frame.near+'</text>':'')+'</svg>';
}

function pixelGrid(frame, selected) {
  const { columns,rows } = spatialPreviewGrid;
  return '<svg viewBox="0 0 '+columns+' '+rows+'" role="group" aria-label="屏幕像素" aria-describedby="ss-screen-help">'
    + frame.cells.map(({ winner },i)=>{
      const label = '行 '+(Math.floor(i/columns)+1)+'，列 '+(i%columns+1)+'，'+(winner?faceNames[winner.face]:'背景');
      const fill=winner?'rgb('+winner.color.join(',')+')':'#092739';
      return '<rect data-ss-pixel="'+i+'" role="button" tabindex="'+(i===selected?0:-1)+'" aria-pressed="'+(i===selected)
        +'" aria-label="'+label+'" fill="'+fill+'" x="'+(i%columns)+'" y="'+Math.floor(i/columns)+'" width="1" height="1"/>';
    }).join('')+'</svg>';
}

function readouts(frame, selected) {
  const { stage, cells,covered, kept, overlap, brightness } = frame;
  const { front,back,winner } = cells[selected];
  const {columns} = spatialPreviewGrid;
  const sampleLabel = '第 '+(Math.floor(selected/columns)+1)+' 行，第 '+(selected%columns+1)+' 列';
  const choices = {
    transform:'顶点 A 横坐标 '+frame.vertices[0][0],
    projection:'投影覆盖 '+covered+' 格',
    clipping: kept.length+' 个保留顶点',
    raster:'覆盖 '+covered+' 个采样点',
    depth: overlap+' 个像素同时被两面覆盖',
    texture: front?'UV（'+front.uv.map(pretty).join('，')+'） · 纹理格（'+front.texel.join('，')+'）':'该像素未覆盖青色面',
    lighting:brightness===null?'':'青色面亮度系数 '+pretty(brightness),
  };
  const details = stage==='depth'
    ? '青色 '+(front?pretty(front.depth):'未覆盖')+' · 琥珀 '+(back?pretty(back.depth):'未覆盖')
    : winner ? faceNames[winner.face]+' · 深度 '+pretty(winner.depth) : '没有面覆盖';
  return '<strong>'+choices[stage]+'</strong><span>'+sampleLabel+'</span><span>'+details
    +(stage==='depth'&&winner?' · 保留'+faceNames[winner.face]:'')+'</span>';
}

function parameter(config,value) {
  const field = config.choices
    ? '<select data-ss-parameter>'+config.choices.map((choice,i)=>'<option value="'+i+'"'+(i===value?' selected':'')+'>'+choice+'</option>').join('')+'</select>'
    : '<input data-ss-parameter type="range" min="'+config.min+'" max="'+config.max+'" step="'+config.step+'" value="'+value+'">';
  return '<label><span>'+config.parameter+'</span>'+field+'</label><output data-ss-value>'
    +(config.choices?'':value+(config.unit??''))+'</output>';
}

export function mountSpatialExperimentSeries(root, steps) {
  const find=selector=>root.querySelector(selector);
  const tabs=[...root.querySelectorAll('[data-ss-stage]')];
  const heading=find('#ss-step-title');
  const control=find('[data-ss-control]');
  const metrics=find('[data-ss-metrics]');
  const world=find('[data-ss-world]');
  const screen=find('[data-ss-screen]');
  const play=find('[data-ss-play]');
  const controller=new AbortController();
  const {signal}=controller;
  let stage=spatialPreviewStages.findIndex(item=>item.id===root.dataset.ssInitial);
  let angle=-35;
  let frame;
  let selected;
  let timer=null;

  function stop() {
    if (timer!==null) clearInterval(timer);
    timer=null;
    play.textContent='播放流程';
  }
  function update(value) {
    frame=spatialPreviewFrame(spatialPreviewStages[stage].id,value);
    world.innerHTML=spatialWorld(frame,angle);
    screen.innerHTML=pixelGrid(frame,selected);
    metrics.innerHTML=readouts(frame,selected);
  }
  function show(index) {
    stage=index;
    const config=spatialPreviewStages[stage];
    const step=steps[stage];
    selected=config.initialPixel;
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.ssStage===config.id));
    heading.textContent=step.title;
    find('[data-ss-description]').textContent=previewInstructions[config.id];
    find('[data-ss-links]').innerHTML=stageLinks(step);
    control.innerHTML=parameter(config,config.defaultValue);
    find('[data-ss-move="-1"]').disabled=stage===0;
    find('[data-ss-move="1"]').disabled=stage===spatialPreviewStages.length-1;
    update(config.defaultValue);
  }
  function pick(index,focus=false) {
    if (!Number.isInteger(index) || index<0 || index>=frame.cells.length) return;
    const previous=screen.querySelector('[tabindex="0"]');
    previous?.setAttribute('tabindex','-1');
    previous?.setAttribute('aria-pressed','false');
    selected=index;
    const current=screen.querySelector('[data-ss-pixel="'+index+'"]');
    current.setAttribute('aria-pressed','true');
    current.setAttribute('tabindex','0');
    if (focus) current.focus({preventScroll:true});
    metrics.innerHTML=readouts(frame,selected);
  }
  function jump(id,focus=false) {
    const index=spatialPreviewStages.findIndex(item=>item.id===id);
    if (index===-1) return;
    stop();
    show(index);
    if (focus) tabs[index].focus();
  }
  root.addEventListener('spatial-series-jump',event=>jump(event.detail,true),{signal});
  root.addEventListener('click',event=>{
    const tab=event.target.closest('[data-ss-stage]');
    if (tab) jump(tab.dataset.ssStage);
    const move=event.target.closest('[data-ss-move]');
    if (move && !move.disabled) {
      stop();
      show(stage+Number(move.dataset.ssMove));
      if (move.disabled) heading.focus({preventScroll:true});
    }
    const pixel=event.target.closest('[data-ss-pixel]');
    if (pixel) pick(Number(pixel.dataset.ssPixel),true);
    if (event.target.closest('[data-ss-play]')) {
      if (timer!==null) { stop(); return; }
      show(0);
      play.textContent='暂停流程';
      timer=setInterval(()=>{
        show(stage+1);
        if (stage===spatialPreviewStages.length-1) stop();
      },2200);
    }
  },{signal});
  root.addEventListener('input',event=>{
    const el=event.target;
    if (el.matches('[data-ss-orbit]')) {
      angle=Number(el.value);
      world.innerHTML=spatialWorld(frame,angle);
    }
    if (el.matches('[data-ss-parameter]')) {
      stop();
      update(Number(el.value));
      const config=spatialPreviewStages[stage];
      find('[data-ss-value]').textContent=config.choices?'':frame.value+(config.unit??'');
    }
  },{signal});
  screen.addEventListener('keydown',event=>{
    const pixel=event.target.closest('[data-ss-pixel]');
    if (!pixel) return;
    const { columns }=spatialPreviewGrid;
    const offsets={ ArrowUp:-columns, ArrowDown:columns, ArrowLeft:-1, ArrowRight:1, Enter:0, ' ':0 };
    if (!Object.hasOwn(offsets,event.key)) return;
    event.preventDefault();
    const col=selected%columns;
    if (event.key==='ArrowLeft'&&col===0 || event.key==='ArrowRight'&&col===columns-1) return;
    pick(selected+offsets[event.key],true);
  },{signal});
  show(stage);
  return () => { stop(); controller.abort(); };
}
