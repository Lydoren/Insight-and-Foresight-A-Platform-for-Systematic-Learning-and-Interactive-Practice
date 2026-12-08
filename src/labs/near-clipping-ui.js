import { icon, link } from '../components/ui.js';
import { experimentScene } from '../components/experiment-scene.js';
import { downloadText } from '../core/download.js';
import { bindPlayback, playbackMarkup } from './playback.js';
import {
  nearClipCodingHref, nearClipCoordinates, nearClipFrames, nearClipPresets, nearClipReplayHref, validNearClipInput,
} from '../tools/near-clipping.js';
import { nearClipScreen, nearClipSpatial } from './near-clipping-views.js';

export const nearClipDefinition = {
  subject:'cs', label:'近裁剪平面',
  intro:'逐边计算三角形与近面的交点，在三维剖视和二维屏幕上核对裁剪输出。',
};
const lesson = '#/learn/cs-graphics/cs-graphics-near-clipping';
const nextLab = '#/experiments/triangleRaster/from/n-cs-graphics-triangle-rasterization';
const initial = nearClipPresets[0].input;
const initialView = { yaw:-.73, pitch:.28 };
const limits = [[-12,12],[-12,12],[-8,16]];
let serial = 0;

export function nearClipPage(back,related,seriesBack) {
  return '<article class="page nc-page" data-lab="nearClipping"><nav class="nc-breadcrumb" aria-label="实验位置">'
    + (seriesBack || link('#/computer-visual/series/spatial',icon('route')+'二维／三维空间实验','text-link'))+back+'</nav>'
    + '<header class="nc-hero"><div class="nc-hero-copy"><h1>近裁剪平面</h1>'
    + '<p>三角形穿过近面时，会留下哪一部分？</p><div class="nc-actions">'
    + '<button type="button" class="nc-primary" data-nc-start>'+icon('play')+'开始实验</button>'
    + link(lesson,icon('book')+'实验原理','nc-lesson')+'</div></div>'
    + experimentScene('nearClipping')+'</header>'
    + '<div id="simulation-host"></div>'+related+'</article>';
}

export function nearClipThumbnail() {
  return '<img src="assets/series-clipping.webp" width="456" height="306" alt="" loading="lazy" decoding="async">';
}

function settingsMarkup() {
  return '<details class="nc-editor"><summary>'+icon('table')+'输入三角形</summary>'
    + '<div class="nc-presets" role="group" aria-label="预设三角形">'
    + nearClipPresets.map(({ id,label }) => '<button type="button" data-nc-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><form data-nc-form novalidate><label class="nc-near">近面深度 <span>zₙ</span>'
    + '<input type="number" inputmode="numeric" step="1" min="1" max="6" data-nc-near></label>'
    + '<table><thead><tr><th scope="col">顶点</th><th scope="col">x</th><th scope="col">y</th><th scope="col">z</th></tr></thead>'
    + '<tbody data-nc-inputs></tbody></table>'
    + '<button type="submit" class="nc-primary" data-nc-apply>'+icon('check')+'应用修改</button>'
    + '<p data-nc-edit-status role="status"></p></form></details>';
}

function workbenchMarkup(id,canSave) {
  return '<div class="nc-workbench" data-nc-workbench><div class="nc-layout"><div class="nc-board">'
    + '<div class="nc-scenes"><section><h2 id="'+id+'-view" tabindex="-1">空间剖视</h2>'
    + '<div data-nc-spatial></div><div role="group" aria-label="转动空间视图" class="nc-orbit">'
    + '<button type="button" data-nc-rotate="left" aria-label="向左旋转三维视图">↶ 向左</button>'
    + '<button type="button" data-nc-rotate="reset">复位视角</button>'
    + '<button type="button" data-nc-rotate="right" aria-label="向右旋转三维视图">向右 ↷</button></div></section>'
    + '<section><h2>投影到屏幕</h2><div data-nc-screen></div>'
    + '<p class="nc-plot-key">青色网格表示近面，橙色虚线表示原三角形，金色表示已保留的部分。</p></section></div>'
    + playbackMarkup(id)
    + '<div class="nc-event"><strong>第 <span data-nc-current="0">0</span> 步</strong><p data-nc-event role="status"></p></div>'
    + '<section class="nc-output"><h2>保留顶点与面片</h2><div data-nc-result=""></div></section></div>'
    + settingsMarkup()+'</div>'
    + '<div class="nc-footer"><a data-nc-code class="nc-primary">'+icon('code')+'用代码复算'+icon('arrow')+'</a>'
    + '<a data-nc-replay class="text-link">'+icon('route')+'本步回放</a>'
    + '<button type="button" data-nc-download>'+icon('download')+'下载裁剪记录</button>'
    + link(nextLab,'接着做像素覆盖 '+icon('arrow'),'text-link')+'</div>'
    + '<p data-nc-download-status role="status"></p>'
    + (canSave?'<details class="nc-notes"><summary>记录你的观察</summary><label for="'+id+'-note">解释哪条边新产生了交点。</label>'
      + '<textarea id="'+id+'-note" maxlength="800" rows="2" data-nc-note></textarea>'
      + '<button type="button" data-nc-save>保存实验记录</button><p data-nc-save-status role="status"></p></details>':'')
    + '</div>';
}

function inputRows(vertices) {
  return vertices.map((values,index) => '<tr><th scope="row">'+'ABC'[index]+'</th>'+values.map((value,axis) => {
    const [min,max]=limits[axis];
    return '<td><input type="number" step="1" inputmode="numeric" min="'+min+'" max="'+max+'"'
      + ' data-nc-cell="'+index+':'+axis+'" aria-label="'+'ABC'[index]+' 点 '+'xyz'[axis]+'" value="'+value+'"></td>';
  }).join('')+'</tr>').join('');
}

function describeFrame(frame, near) {
  if (frame.kind==='start') return '把近面放在 z = '+near+'。沿 A→B、B→C、C→A 检查，只保留 z ≥ '+near+' 的部分。';
  if (frame.kind==='result') {
    const { vertices,triangles }=frame.result;
    if (!vertices.length) return '三角形完全在近面外，没有要投影的顶点。';
    if (!triangles.length) return '保留 '+vertices.length+' 个点。这组点不构成有面积的三角面。';
    return '输出 '+vertices.length+' 个顶点和 '+triangles.length+' 个三角面。投影时再计算 x/z 和 y/z。';
  }
  const { start,end,intersection,added }=frame;
  let message = start.label+' → '+end.label+'，两端深度为 '+start.numerator[2]+' 和 '+end.numerator[2]+'。';
  if (intersection) message+=' 这条边穿过近面，交点在 t = '+intersection.t.join('/')+' 处。';
  const output=added.map(point=>point.label);
  return message+(output.length?' 本步输出 '+output.join('、')+'。':' 本步没有新增顶点。');
}

function outputMarkup(frame) {
  if (!frame.points.length) return '<p>当前没有输出顶点。</p>';
  const decimal = value => String(Number(value.toFixed(3)));
  const coords = frame.points.map(nearClipCoordinates);
  const rows = coords.map(([x,y,z],index) => {
    const clip=frame.result?.vertices[index].map(value=>value/1000) ?? [x,y,z];
    const screen=frame.result?.screen[index].map(value=>value/1000) ?? [x/z,y/z];
    const pair = values => '('+values.map(decimal).join('，')+')';
    return '<tr><th scope="row">'+frame.points[index].label+'</th><td>'+pair(clip)+'</td><td>'+pair(screen)+'</td></tr>';
  });
  const fans = frame.result?.triangles.map(face=>face.map(index=>frame.points[index].label).join(' → ')) ?? [];
  const faces = frame.result ? (fans.length?'三角面 '+fans.join(' / '):'没有三角面') : '';
  return '<table><thead><tr><th scope="col">点</th><th scope="col">相机坐标</th><th scope="col">屏幕位置</th></tr></thead>'
    + '<tbody>'+rows.join('')+'</tbody></table>'+(faces?'<p>'+faces+'</p>':'');
}

export function mountNearClip(host,{ session,onSave,onSuspend }={}) {
  const page = host.closest('.nc-page');
  const id = 'near-clip-'+(++serial);
  const saved = session?.parameters?.input;
  let input = validNearClipInput(saved) ? saved : initial;
  let frames = nearClipFrames(input);
  let view = {...initialView};
  let saving = false;
  let disposed = false;
  host.innerHTML=workbenchMarkup(id,onSave);
  const root = host.firstElementChild;
  const q = selector=>root.querySelector(selector);
  const editor=q('.nc-editor');
  const form=q('[data-nc-form]');
  const current=q('[data-nc-current]');
  const note=q('[data-nc-note]');
  const status=q('[data-nc-edit-status]');
  const controls=q('.lab-timeline');
  controls.prepend(q('[data-playback="previous"]'),q('[data-playback="next"]'));
  q('[data-playback="reset"]').textContent='↺ 重置';
  editor.open = root.clientWidth > 750;
  if (note) note.value=session?.observation ?? '';

  function updateEditor() {
    q('[data-nc-near]').value=input.near;
    q('[data-nc-inputs]').innerHTML=inputRows(input.vertices);
  }
  function updatePresets() {
    for (const button of root.querySelectorAll('[data-nc-preset]')) {
      const { input:sample }=nearClipPresets.find(item=>item.id===button.dataset.ncPreset);
      button.setAttribute('aria-pressed',String(JSON.stringify(sample)===JSON.stringify(input)));
    }
  }
  function renderSpatial(frame) {
    q('[data-nc-spatial]').innerHTML=nearClipSpatial(input,frame,view);
  }
  function renderFrame(step) {
    const frame=frames[step];
    const output=q('[data-nc-result]');
    current.dataset.ncCurrent=String(step);
    current.textContent=String(step);
    renderSpatial(frame);
    q('[data-nc-screen]').innerHTML=nearClipScreen(frame,frames.at(-1));
    q('[data-nc-event]').textContent=describeFrame(frame,input.near);
    output.dataset.ncResult=frame.result?JSON.stringify(frame.result):'';
    output.innerHTML=outputMarkup(frame);
    q('[data-nc-replay]').href=nearClipReplayHref(input,step);
    q('[data-nc-code]').href=nearClipCodingHref(input,step);
  }

  updateEditor();
  updatePresets();
  const playback=bindPlayback(root,{ getMax:()=>frames.length-1,onFrame:renderFrame,interval:1150,
    initialStep:session?.step ?? (page?1:0) });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value=String(playback.state().speed);

  function changeInput(next) {
    input=next;
    frames=nearClipFrames(next);
    updatePresets();
    playback.seek(0);
  }

  form.addEventListener('input',()=>{ status.textContent='应用后开始用新坐标计算。'; });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const fields=[q('[data-nc-near]'),...q('[data-nc-inputs]').querySelectorAll('input')];
    const invalid=fields.find(field=>!/^[-+]?\d+$/u.test(field.value)
      || !Number.isInteger(field.valueAsNumber) || !field.checkValidity());
    if (invalid) {
      status.textContent='请输入 '+invalid.min+' 至 '+invalid.max+' 的整数。';
      invalid.focus();
      return;
    }
    const [near,...values]=fields.map(field=>field.valueAsNumber);
    changeInput({ near,vertices:[values.slice(0,3),values.slice(3,6),values.slice(6,9)] });
    status.textContent='已应用新坐标。';
  });

  const start=page?.querySelector('[data-nc-start]');
  const handleStart=()=>{
    q('.nc-board h2').focus({preventScroll:true});
    q('.nc-board').scrollIntoView({block:'start'});
    playback.play();
  };
  start?.addEventListener('click',handleStart);

  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const preset=nearClipPresets.find(item=>item.id===button.dataset.ncPreset);
    const rotate=button.dataset.ncRotate;
    if (preset) {
      changeInput(preset.input);
      updateEditor();
      status.textContent='已载入「'+preset.label+'」。';
    } else if (rotate) {
      if (rotate==='reset') view={...initialView};
      else view.yaw += rotate==='left' ? -.35 : .35;
      renderSpatial(frames[playback.state().step]);
    } else if (button.hasAttribute('data-nc-download')) {
      playback.pause();
      const step=playback.state().step;
      const document={ kind:'shiji-near-plane-clip',version:1,input,step,result:frames.at(-1).result };
      const downloaded=downloadText('近裁剪计算记录.json',JSON.stringify(document,null,2)+'\n','application/json');
      q('[data-nc-download-status]').textContent=downloaded?'已下载输入、结果和当前步。':'当前无法下载记录。';
    } else if (button.hasAttribute('data-nc-save') && onSave && !saving) {
      playback.pause();
      saving=true;
      button.disabled=true;
      const {step}=playback.state();
      const message=q('[data-nc-save-status]');
      try {
        const result=await onSave({type:'nearClipping',parameters:{input},
          result:{...frames.at(-1).result,step,observation:note.value.trim()}});
        if (!disposed) message.textContent=result===false?'保存失败，请下载记录。':'已保存这组裁剪和当前步骤。';
      } catch {
        if (!disposed) message.textContent='暂时无法保存。';
      } finally {
        saving=false;
        if (!disposed) button.disabled=false;
      }
    }
  });

  return ()=>{
    disposed=true;
    const {step,speed}=playback.state();
    onSuspend?.({parameters:{input},step,speed,observation:note?.value ?? ''});
    start?.removeEventListener('click',handleStart);
    playback.dispose();
    root.remove();
  };
}
