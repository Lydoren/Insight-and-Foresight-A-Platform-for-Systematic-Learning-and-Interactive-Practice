import {
  checkedStage, checkedStagePacket, checkedStagePixel, createStageFrame, inspectStagePixel, renderStageFrame,
  stageBoardNames, stageCenterPixel, stageHeight, stageModeNames, stagePanels, stageProjector, stageResult, stageWidth,
} from './model.mjs';

const headings = { edit:'场景编辑', view:'双视图', pixel:'像素证据', export:'离线交付' };
const limits = [['yaw','镜头水平',-45,45,1,'°'],['pitch','镜头俯仰',-26,26,1,'°'],
  ['front','紫色展板距离',2.2,5.4,.1,''],['frequency','棋盘格频率',2,12,1,'']];
const tonal = { front:'#bd8af2', back:'#74d1b0' };

const rangeHtml = ([id,label,min,max,step]) => '<label class="stage-range"><span>' + label + '</span>'
  + '<input name="' + id + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" aria-label="' + label + '">'
  + '<output data-stage-value="' + id + '"></output></label>';

const sectionTitle = id => '<h2 id="stage-' + id + '-title" tabindex="-1">' + headings[id] + '</h2>';

export function stageWorkspace({ deliverable = true } = {}) {
  return '<div class="render-stage-workspace"><section class="stage-card stage-edit" data-stage-section="edit" aria-labelledby="stage-edit-title">'
    + sectionTitle('edit') + '<form data-stage-scene>' + limits.map(rangeHtml).join('')
    + '<label class="stage-mode">显示模式<select name="mode">' + Object.entries(stageModeNames).map(([key,title]) =>
      '<option value="' + key + '">' + title + '</option>').join('') + '</select></label>'
    + '<label class="stage-checkbox"><input type="checkbox" name="backVisible"> 显示青色展板</label>'
    + '<button type="button" data-stage-reset>复位场景</button></form></section>'
    + '<section data-stage-section="view" aria-labelledby="stage-view-title">' + sectionTitle('view')
    + '<div class="stage-view-grid"><figure class="stage-card stage-figure"><figcaption><strong>三维观察</strong><span>拖动或用方向键旋转镜头</span></figcaption>'
    + '<canvas data-stage-orbit width="480" height="320" tabindex="0" aria-label="三维观察，方向键旋转镜头"></canvas></figure>'
    + '<figure class="stage-card stage-figure"><figcaption><strong>二维光栅输出</strong><span>96 × 64 像素</span></figcaption>'
    + '<div class="stage-raster-wrap"><canvas data-stage-raster width="96" height="64" tabindex="0" aria-label="二维光栅输出，点选或用方向键检查像素"></canvas>'
    + '<span class="stage-crosshair" data-stage-crosshair aria-hidden="true"></span></div></figure></div></section>'
    + '<section class="stage-card stage-pixel" data-stage-section="pixel" aria-labelledby="stage-pixel-title">' + sectionTitle('pixel')
    + '<div class="stage-pixel-grid"><div class="stage-location"><h3>像素坐标</h3><form data-stage-pixel-form novalidate>'
    + '<label>X<input name="x" type="number" min="0" max="95" step="1"></label>'
    + '<label>Y<input name="y" type="number" min="0" max="63" step="1"></label>'
    + '<button type="submit">检查像素</button></form><p data-stage-location></p></div>'
    + '<div class="stage-coverage"><h3>覆盖与深度</h3><div data-stage-coverage></div></div>'
    + '<div class="stage-result"><h3>判定结果</h3><div data-stage-result></div></div></div>'
    + '<p role="status" class="stage-status" data-stage-status></p></section>'
    + '<section class="stage-release" data-stage-section="export" aria-labelledby="stage-export-title">' + sectionTitle('export')
    + '<div class="stage-release-grid"><form data-stage-expect><label>预期可见展板<select name="expected"><option value="">仅跑固定验收</option>'
    + Object.entries(stageBoardNames).map(([key,title]) => '<option value="' + key + '">' + title + '</option>').join('')
    + '</select></label><button type="submit">核对当前像素</button></form>'
    + (deliverable ? '<button class="stage-primary" type="button" data-stage-download>下载可运行 ZIP</button>' : '')
    + '</div><p role="status" class="stage-status" data-stage-proof></p>'
    + (deliverable ? '<p>解压后运行 <code>npm run view</code> 打开本机工作台，<code>npm start</code> 输出像素证据及 PPM 图像，<code>npm test</code> 运行验收。</p>' : '')
    + '</section></div>';
}

function strokeLine(ctx, a, b) {
  if (!a || !b) return;
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.stroke();
}

function coloredBoard(ctx, project, panel, frequency) {
  const polygon = points => {
    if (points.some(point => !point)) return false;
    ctx.beginPath();
    ctx.moveTo(points[0].x,points[0].y);
    for (const point of points.slice(1)) ctx.lineTo(point.x,point.y);
    ctx.closePath();
    return true;
  };
  const [tl,tr,,bl] = panel.vertices;
  const world = (u,v) => tl.map((value,axis) => value + u*(tr[axis]-value) + v*(bl[axis]-value));
  ctx.strokeStyle = tonal[panel.id];
  ctx.lineWidth = 1.35;
  for (let r=0;r<frequency;r+=1) {
    for (let c=0;c<frequency;c+=1) {
      const vertices = [[c,r],[c+1,r],[c+1,r+1],[c,r+1]].map(([u,v]) => project(world(u/frequency,v/frequency)));
      if (!polygon(vertices)) continue;
      ctx.globalAlpha = (r+c)%2 ? .34 : .14;
      ctx.fillStyle = tonal[panel.id];
      ctx.fill();
      ctx.globalAlpha = .5;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2.5;
  if (polygon(panel.vertices.map(project))) ctx.stroke();
  ctx.setLineDash([5,4]);
  strokeLine(ctx,project(panel.vertices[0]),project(panel.vertices[2]));
  ctx.setLineDash([]);
  const title = project(world(.06,.14));
  if (title) {
    ctx.fillStyle = panel.id === 'front' ? '#f0dfff' : '#d7fff0';
    ctx.font = '700 16px system-ui,sans-serif';
    ctx.fillText(panel.id === 'front' ? 'A' : 'B',title.x,title.y);
  }
}

function drawOrbit(canvas,scene) {
  const ctx = canvas.getContext('2d');
  const {width,height} = canvas;
  const gradient = ctx.createLinearGradient(0,0,0,height);
  gradient.addColorStop(0,'#12142a');
  gradient.addColorStop(1,'#1d1533');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,width,height);
  const project = stageProjector(scene.yaw + 23,scene.pitch + 3,{ width,height,focal:329,offset:5.1 });
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#544471';
  for (let step=-3;step<=3;step+=.5) {
    strokeLine(ctx,project([step,-.89,1.1]),project([step,-.89,6.1]));
    strokeLine(ctx,project([-3.2,-.89,step+3.6]),project([3.2,-.89,step+3.6]));
  }
  const panels = stagePanels(scene).sort((a,b) =>
    (project(b.vertices[0])?.depth ?? 0) - (project(a.vertices[0])?.depth ?? 0));
  for (const panel of panels) coloredBoard(ctx,project,panel,scene.frequency);
  ctx.font = '700 13px system-ui,sans-serif';
  for (const [offset,label,color] of [[[29,0],'X','#ee97a9'],[[0,-28],'Y','#99e6b9'],[[-13,15],'Z','#a9beff']]) {
    const origin={x:54,y:264};
    const endpoint={x:origin.x+offset[0],y:origin.y+offset[1]};
    ctx.strokeStyle=ctx.fillStyle=color;
    ctx.lineWidth=2;
    strokeLine(ctx,origin,endpoint);
    ctx.fillText(label,endpoint.x+4,endpoint.y-3);
  }
}

export function mountStageWorkspace(root, { packet, signal, save, deliver } = {}) {
  const field = selector => root.querySelector(selector);
  const form = field('[data-stage-scene]');
  const selection = field('[data-stage-pixel-form]');
  const proofForm = field('[data-stage-expect]');
  const expectedControl = proofForm.elements.namedItem('expected');
  const orbit = field('[data-stage-orbit]');
  const raster = field('[data-stage-raster]');
  const cross = field('[data-stage-crosshair]');
  const status = field('[data-stage-status]');
  const proof = field('[data-stage-proof]');
  const download = field('[data-stage-download]');
  const context = raster.getContext('2d');
  const initial = checkedStagePacket(packet);
  let { scene,pixel,expected } = initial;
  let frame;
  let queued = 0;
  let drag = null;

  function current() { return { scene,pixel,expected }; }
  function persist() { save?.(current()); }

  const digits = number => number.toFixed(4);
  const pair = values => '(' + values.map(digits).join(', ') + ')';
  function evidence() {
    const sample = inspectStagePixel(frame,pixel);
    selection.elements.namedItem('x').value = pixel.x;
    selection.elements.namedItem('y').value = pixel.y;
    cross.style.setProperty('--stage-x',100 * sample.center[0]/stageWidth + '%');
    cross.style.setProperty('--stage-y',100 * sample.center[1]/stageHeight + '%');
    field('[data-stage-location]').textContent = '采样中心 (' + sample.center.join(', ') + ')';
    const cover = field('[data-stage-coverage]');
    cover.innerHTML = '<table><thead><tr><th scope="col">片元</th><th scope="col">相机 Z</th><th scope="col">深度结果</th></tr></thead><tbody>'
      + (sample.fragments.length ? sample.fragments.map(fragment => '<tr><th scope="row"><span class="stage-board" data-board="'
        + fragment.board + '"></span>' + fragment.triangle + '</th><td>' + digits(fragment.depth) + '</td><td>'
        + (fragment === sample.winner ? '最近' : '被遮挡') + '</td></tr>').join('')
        : '<tr><td colspan="3">像素中心没有被展板覆盖。</td></tr>') + '</tbody></table>';
    const color = '#' + sample.color.map(channel => channel.toString(16).padStart(2,'0')).join('');
    const winner = sample.winner;
    const result = field('[data-stage-result]');
    result.dataset.winner = winner?.board ?? 'none';
    result.innerHTML = '<p><strong>' + stageBoardNames[winner?.board ?? 'none'] + '</strong>'
      + ' <span class="stage-color-chip" style="--stage-color:' + color + '"></span> <code>' + color + '</code></p>'
      + (winner ? '<dl><div><dt>透视正确 UV</dt><dd>' + pair(winner.uv) + '</dd></div>'
        + '<div><dt>屏幕线性 UV</dt><dd>' + pair(winner.affine) + '</dd></div>'
        + '<div><dt>三角形重心权重</dt><dd>' + pair(winner.weights) + '</dd></div></dl>'
        : '<p>没有片元写入该像素。</p>');
  }

  function updateControls() {
    for (const [id,,, , ,suffix] of limits) {
      form.elements.namedItem(id).value = scene[id];
      field('[data-stage-value="' + id + '"]').textContent = (id === 'front' ? scene.front.toFixed(1) : scene[id]) + suffix;
    }
    form.elements.namedItem('mode').value = scene.mode;
    form.elements.namedItem('backVisible').checked = scene.backVisible;
    expectedControl.value = expected ?? '';
  }

  function draw() {
    queued = 0;
    frame = createStageFrame(scene);
    const rgba = context.createImageData(stageWidth,stageHeight);
    rgba.data.set(renderStageFrame(frame));
    context.putImageData(rgba,0,0);
    drawOrbit(orbit,scene);
    evidence();
  }

  function schedule() {
    if (!queued) queued = requestAnimationFrame(draw);
  }

  function changePixel(next) {
    pixel = checkedStagePixel(next);
    if (queued) { cancelAnimationFrame(queued); draw(); }
    else evidence();
    const sample = inspectStagePixel(frame,pixel);
    status.textContent = '像素 (' + pixel.x + ', ' + pixel.y + ')，' + sample.fragments.length + ' 个片元，' + stageBoardNames[sample.winner?.board ?? 'none'] + '。';
    proof.textContent = '';
    persist();
  }

  function changeScene(next) {
    scene = checkedStage(next);
    updateControls();
    status.textContent = '';
    proof.textContent = '';
    schedule();
    persist();
  }

  function changedControl() {
    const fields = form.elements;
    changeScene({ yaw:Number(fields.namedItem('yaw').value), pitch:Number(fields.namedItem('pitch').value),
      front:Number(fields.namedItem('front').value), frequency:Number(fields.namedItem('frequency').value),
      mode:fields.namedItem('mode').value, backVisible:fields.namedItem('backVisible').checked });
  }

  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const directions = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
  function rotate(yaw,pitch) {
    changeScene({ ...scene,yaw:clamp(Math.round(yaw),-45,45),pitch:clamp(Math.round(pitch),-26,26) });
  }

  form.addEventListener('input',changedControl,{signal});
  form.addEventListener('submit',event=>event.preventDefault(),{signal});
  field('[data-stage-reset]').addEventListener('click',() => {
    pixel = checkedStagePixel();
    changeScene(checkedStage());
  },{signal});
  orbit.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x:event.clientX,y:event.clientY,yaw:scene.yaw,pitch:scene.pitch };
    orbit.setPointerCapture(event.pointerId);
  },{signal});
  orbit.addEventListener('pointermove',event => {
    if (!drag || !event.isPrimary) return;
    rotate(drag.yaw+(event.clientX-drag.x)*.37,drag.pitch+(event.clientY-drag.y)*.3);
  },{signal});
  orbit.addEventListener('lostpointercapture',() => { drag=null; },{signal});
  orbit.addEventListener('keydown',event => {
    const delta = directions[event.key];
    if (!delta) return;
    event.preventDefault();
    rotate(scene.yaw+delta[0]*3,scene.pitch+delta[1]*3);
  },{signal});
  raster.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    const bounds = raster.getBoundingClientRect();
    changePixel({ x:clamp(Math.floor(stageWidth*(event.clientX-bounds.left)/bounds.width),0,stageWidth-1),
      y:clamp(Math.floor(stageHeight*(event.clientY-bounds.top)/bounds.height),0,stageHeight-1) });
  },{signal});
  raster.addEventListener('keydown',event => {
    const delta = directions[event.key];
    if (!delta) return;
    event.preventDefault();
    changePixel({x:clamp(pixel.x+delta[0],0,stageWidth-1),y:clamp(pixel.y+delta[1],0,stageHeight-1)});
  },{signal});
  selection.addEventListener('submit',event => {
    event.preventDefault();
    try { changePixel({x:selection.elements.namedItem('x').valueAsNumber,y:selection.elements.namedItem('y').valueAsNumber}); }
    catch (error) { status.textContent = error.message; }
  },{signal});
  expectedControl.addEventListener('change',() => {
    expected = expectedControl.value || null;
    proof.textContent = '';
    persist();
  },{signal});
  proofForm.addEventListener('submit',event => {
    event.preventDefault();
    const front = stageResult({ pixel:stageCenterPixel });
    const rear = stageResult({ scene:{...checkedStage(),front:4.4},pixel:stageCenterPixel });
    const corner = stageResult({ pixel:{x:0,y:0} });
    const fixed = front.actual === 'front' && front.sample.fragments.length === 2 && rear.actual === 'back' && corner.actual === 'none';
    const tested = stageResult(current());
    proof.textContent = fixed ? '三项固定验收通过。' : '固定验收发现差异。';
    if (tested.expected) proof.textContent += tested.passed ? ' 自定验收通过。'
      : ' 自定验收未通过：预期' + stageBoardNames[tested.expected] + '，实际' + stageBoardNames[tested.actual] + '。';
  },{signal});
  download?.addEventListener('click',async () => {
    if (!deliver) return;
    download.disabled=true;
    proof.textContent='正在制作离线项目…';
    try {
      await deliver(current());
      if (!signal?.aborted) proof.textContent='项目已交给浏览器下载。';
    } catch {
      if (!signal?.aborted) proof.textContent='下载失败。请确认页面资源已加载后重试。';
    } finally {
      if (!signal?.aborted) download.disabled=false;
    }
  },{signal});
  signal?.addEventListener('abort',()=>cancelAnimationFrame(queued),{once:true});
  updateControls();
  draw();
}
