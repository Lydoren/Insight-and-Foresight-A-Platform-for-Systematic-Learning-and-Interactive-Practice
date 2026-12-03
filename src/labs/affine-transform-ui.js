import { esc, icon, link } from '../components/ui.js';
import { bindPlayback, playbackMarkup } from './playback.js';
import {
  affineCodingHref, affineDefaultConfig, affineOrders, affineTrace, readAffineConfig,
} from '../tools/affine-transform.js';

export const affineTransformDefinition = { label: '二维仿射变换回放', subject: 'cs' };

const operations = { scale: '缩放', rotate: '旋转', translate: '平移' };
const stepsTotal = affineDefaultConfig.order.length;
const firstOrder = 0;
const moveFirst = 4;
const labelOrder = order => order.map(key => operations[key]).join(' → ');
const labelPair = ([x,y]) => '(' + x + ', ' + y + ')';
const pairFields = [
  ['point','起始点',6], ['direction','方向',6], ['scale','缩放',3], ['translation','平移',6],
];
let mountCount = 0;

function pairInput(key, label, bound) {
  return '<fieldset class="affine-pair"><legend>'+label+'</legend><div>'
    +['x','y'].map((axis, index) => '<label><span>'+axis+'</span><input type="number" inputmode="numeric"'
      +' min="'+(-bound)+'" max="'+bound+'" step="1" data-affine-param="'+key+'" data-affine-axis="'+index
      +'" aria-label="'+label+' '+axis+'"></label>').join('')+'</div></fieldset>';
}

function parameters() {
  return '<details class="affine-parameters" open><summary>实验参数</summary><div class="affine-fields">'
    +pairFields.map(fields => pairInput(...fields)).join('')
    +'<label class="affine-select"><span>旋转</span><select data-affine-param="turn">'
    +[-1,0,1,2].map(turn => '<option value="'+turn+'">'+(90*turn)+'°</option>').join('')+'</select></label>'
    +'<label class="affine-select affine-order"><span>执行顺序</span><select data-affine-param="order">'
    +affineOrders.map((order,index) => '<option value="'+index+'">'+labelOrder(order)+'</option>').join('')
    +'</select></label><p data-affine-error role="status" class="affine-error"></p></div></details>';
}

export function affineTransformPage(back, related) {
  return '<article class="page affine-page" data-lab="affine2D">'
    +'<nav aria-label="实验导航" class="affine-page-nav">'+link('#/computer-visual','全部可视化实验','text-link')
    + back+'</nav><header class="affine-hero"><div><h1>二维仿射变换回放</h1>'
    +'<p>同样的三步，换个顺序会怎样？</p></div>'
    +'<img src="assets/affine-shiji-rotate.webp" alt="" width="720" height="480" fetchpriority="high"></header>'
    +'<div id="simulation-host"></div>'+related+'</article>';
}

function corners(frame) {
  const [[a,b],[c,d]] = frame.matrix;
  const [x,y] = frame.point;
  return [[x,y],[x+a,y+c],[x+a+b,y+c+d],[x+b,y+d]];
}

function gridLayout(frames) {
  const values = frames.flatMap(frame => [...corners(frame).flat(), ...frame.direction]);
  const radius = Math.max(4,...values.map(Math.abs));
  const unit = Math.min(30,122/(radius+1));
  const spacing = unit >= 22 ? 1 : unit >= 9 ? 2 : unit >= 4 ? 5 : 10;
  const x = value => 260 + value*unit;
  const y = value => 160 - value*unit;
  const lines = [];
  const minor = tick => Math.abs(tick) % (spacing*2) ? ' class="affine-minor-tick"' : '';
  for (let n=spacing;n*unit<=126;n+=spacing) {
    for (const tick of [-n,n]) lines.push('<path d="M34 '+y(tick)+'H486"/><text'+minor(tick)+' x="29" y="'+y(tick)+'">'+tick+'</text>');
  }
  for (let n=spacing;n*unit<=224;n+=spacing) {
    for (const tick of [-n,n]) lines.push('<path d="M'+x(tick)+' 28V288"/><text'+minor(tick)+' x="'+x(tick)+'" y="310">'+tick+'</text>');
  }
  return { x, y, lines:lines.join('') };
}

function plotGraph(layout, frames, step, marker, previous) {
  const {x,y,lines} = layout;
  const {point, direction} = frames[step];
  const center = ([px,py])=>x(px)+','+y(py);
  const polygon = frame => corners(frame).map(center).join(' ');
  const tween = (attribute, before, after) => before===after ? '' : '<animate attributeName="'+attribute
    +'" from="'+before+'" to="'+after+'" dur="360ms" calcMode="spline" keyTimes="0;1" keySplines=".2 .75 .25 1"/>';
  const outlines = frames.slice(0,step).map(frame =>
    '<polygon class="affine-past-shape" points="'+polygon(frame)+'"/>').join('');
  const currentShape = polygon(frames[step]);
  const shape = '<polygon class="affine-active-shape" points="'+currentShape+'">'
    +(previous?tween('points',polygon(previous),currentShape):'')+'</polygon>';
  const trail = frames.slice(0,step+1).map(frame => center(frame.point)).join(' ');
  const [px,py] = point;
  const [dx,dy] = direction;
  const directionArrow = dx===0 && dy===0
    ? '<circle class="affine-zero-direction" cx="'+x(0)+'" cy="'+y(0)+'" r="6"/>'
    : '<path class="affine-direction" d="M'+center([0,0])+'L'+center(direction)+'" marker-end="url(#'+marker+')"/>';
  const pointLabelX = x(px) + (px < 0 ? -12 : 12);
  const directionLabelX = x(dx) + (dx < 0 ? -13 : 13);
  const aria = '第 '+step+' 步，点 P '+labelPair(point)+'，方向 v '+labelPair(direction);
  return '<svg viewBox="0 0 520 324" role="img" aria-label="'+esc(aria)+'"><defs>'
    +'<marker id="'+marker+'" viewBox="0 0 9 9" refX="8" refY="4.5" markerWidth="5" markerHeight="5" orient="auto">'
    +'<path d="M0 0L9 4.5L0 9Z" fill="#59e8f1"/></marker></defs><rect width="520" height="324" rx="15" fill="#0b2840"/>'
    +'<g class="affine-grid">'+lines+'</g><path class="affine-axes" d="M34 160H495 M260 287V26"/>'
    +'<path class="affine-axis-head" d="M495 160l-11 -5v10z M260 26l-5 11h10z"/>'
    +'<g class="affine-axis-labels"><text x="503" y="153">x</text><text x="271" y="26">y</text><text x="249" y="181">0</text></g>'
    +(step ? '<polyline class="affine-trail" points="'+trail+'"/>' : '') +outlines+shape
    + directionArrow+'<text class="affine-v-label" x="'+directionLabelX+'" y="'+(y(dy)+17)+'">v</text>'
    +'<circle class="affine-point" cx="'+x(px)+'" cy="'+y(py)+'" r="7">'
    +(previous?tween('cx',x(previous.point[0]),x(px))+tween('cy',y(previous.point[1]),y(py)):'')+'</circle>'
    +'<text class="affine-p-label" x="'+pointLabelX+'" y="'+(y(py)-10)+'">P</text></svg>';
}

export function affineTransformThumbnail() {
  const frames = affineTrace();
  return plotGraph(gridLayout(frames),frames,stepsTotal,'affine-thumb-arrow');
}

function matrixRows(matrix) {
  return matrix.map(row => '<tr>'+row.map(value => '<td>'+value+'</td>').join('')+'</tr>').join('');
}

function orderChoice(index) {
  return '<button type="button" data-affine-preset="'+index+'" aria-pressed="false">'
    +labelOrder(affineOrders[index])+'</button>';
}

function frameExplanation(frame, config) {
  if (frame.operation==='translate') return '平移 '+labelPair(config.translation)+'。方向的齐次分量为 0，平移项不改变它。';
  if (frame.operation==='scale') return '横纵分量分别乘 '+labelPair(config.scale)+'。比例为 0 时，该轴的分量压到 0。';
  if (frame.operation==='rotate') return '绕原点旋转 '+(config.turn*90)+'°。正角度按逆时针方向。';
  return '点的齐次分量是 1，方向的齐次分量是 0。选一步查看两者的变化。';
}

export function mountAffineTransform(host,{session,onSuspend,onSave}={}) {
  let config = readAffineConfig(session?.parameters) ?? readAffineConfig(affineDefaultConfig);
  let frames = affineTrace(config);
  let layout = gridLayout(frames);
  let previous = null;
  const id = 'affine-'+(++mountCount);
  const steps = '<div class="affine-steps" role="group" aria-label="变换步骤">'+frames.map((_,index) =>
    '<button type="button" data-affine-step="'+index+'" aria-pressed="false"></button>').join('')+'</div>';
  host.innerHTML = '<section class="affine-workbench" data-affine-workbench aria-label="二维仿射变换实验">'
    +'<div class="affine-actions">'+orderChoice(firstOrder)+orderChoice(moveFirst)
    +'<a data-affine-code>'+icon('code')+'用这组数据写代码</a></div>'
    +'<div class="affine-station">'+parameters()
    +'<div class="affine-visual"><figure class="affine-plot"><div data-affine-plot></div>'
    +'<figcaption><span class="affine-point-key">点 P</span><span class="affine-vector-key">方向 v</span></figcaption></figure>'
    +steps+playbackMarkup(id)+'</div></div>'
    +'<div class="affine-readings"><section class="affine-card"><h3>当前点与方向</h3>'
    +'<dl aria-live="polite"><div><dt>点 P</dt><dd data-affine-point></dd></div><div><dt>方向 v</dt><dd data-affine-direction></dd></div></dl>'
    +'<p data-affine-explanation></p></section><section class="affine-card"><h3>累计齐次矩阵</h3>'
    +'<table class="affine-matrix" aria-label="当前三乘三齐次矩阵"><tbody data-affine-matrix></tbody></table></section></div>'
    +'<div class="affine-compare"><strong>比较最终落点</strong><span data-affine-compare="first"></span>'
    +'<span data-affine-compare="second"></span></div>'
    +'<details class="affine-note"><summary>保存实验记录</summary><label for="'+id+'-note">观察与解释</label>'
    +'<textarea id="'+id+'-note" maxlength="1200" data-affine-note></textarea>'
    +'<button type="button" class="button primary" data-affine-save>保存当前步骤</button>'
    +'<p role="status" data-affine-save-status></p></details></section>';

  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const inputs = Array.from(root.querySelectorAll('[data-affine-param]'));
  const sequence = Array.from(root.querySelectorAll('[data-affine-step]'));
  const choices = Array.from(root.querySelectorAll('[data-affine-preset]'));
  const note = q('[data-affine-note]');
  note.value = session?.observation ?? '';
  const error = q('[data-affine-error]');
  const saveStatus = q('[data-affine-save-status]');
  const codeLink = q('[data-affine-code]');
  const plot = q('[data-affine-plot]');
  const pointOutput = q('[data-affine-point]');
  const vectorOutput = q('[data-affine-direction]');
  const explanation = q('[data-affine-explanation]');
  const matrixOutput = q('[data-affine-matrix]');

  function sync() {
    const orderIndex = affineOrders.findIndex(order => order.every((operation,index) => operation === config.order[index]));
    for (const input of inputs) {
      const { affineParam:key, affineAxis:axis } = input.dataset;
      input.value = key==='order' ? orderIndex : axis===undefined ? config[key] : config[key][Number(axis)];
      input.removeAttribute('aria-invalid');
    }
    for (const button of choices) button.setAttribute('aria-pressed',String(Number(button.dataset.affinePreset)===orderIndex));
    for (const [index,button] of sequence.entries()) button.textContent = index===0?'起始':operations[config.order[index-1]];
    for (const [name,index] of [['first',firstOrder],['second',moveFirst]]) {
      const order = affineOrders[index];
      const final = affineTrace({...config,order}).at(-1);
      q('[data-affine-compare="'+name+'"]').textContent = labelOrder(order)+' '+labelPair(final.point);
    }
  }

  const playback = bindPlayback(root,{
    getMax:()=>stepsTotal, interval:850, initialStep:session?.step ?? 0,
    onFrame(step) {
      const frame = frames[step];
      root.dataset.affineFrame = step;
      const quiet = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        || host.ownerDocument.body.classList.contains('reduce-motion');
      plot.innerHTML = plotGraph(layout,frames,step,id+'-arrow',quiet?null:previous);
      previous = frame;
      pointOutput.textContent = labelPair(frame.point);
      vectorOutput.textContent = labelPair(frame.direction);
      explanation.textContent = frameExplanation(frame,config);
      matrixOutput.innerHTML = matrixRows(frame.matrix);
      codeLink.href = affineCodingHref(config,step);
      for (const [index,button] of sequence.entries()) button.setAttribute('aria-pressed',String(index===step));
    },
  });
  sync();
  playback.speed(session?.speed ?? 1);
  q('[data-playback-speed]').value = playback.state().speed;
  const snapshot = () => ({
    parameters:readAffineConfig(config), step:playback.state().step, speed:playback.state().speed, observation:note.value,
  });

  function apply(proposal, input) {
    const valid = readAffineConfig(proposal);
    if (!valid) {
      input.setAttribute('aria-invalid','true');
      error.textContent = '请输入 '+input.min+' 到 '+input.max+' 的整数。实验仍使用上次确认的数值。';
      return;
    }
    config = valid;
    frames = affineTrace(config);
    layout = gridLayout(frames);
    previous = null;
    error.textContent = '';
    saveStatus.textContent = '';
    sync();
    playback.seek(0);
  }

  function change(event) {
    const { affineParam:key, affineAxis:axis } = event.target.dataset;
    if (!key) return;
    const value = event.target.value;
    const number = value.trim() ? Number(value) : NaN;
    if (key==='order') apply({...config,order:affineOrders[number]},event.target);
    else if (axis===undefined) apply({...config,[key]:number},event.target);
    else {
      const pair = [...config[key]];
      pair[Number(axis)] = number;
      apply({...config,[key]:pair},event.target);
    }
  }

  function click(event) {
    const choice = event.target.closest('[data-affine-preset]');
    const jump = event.target.closest('[data-affine-step]');
    if (choice) apply({...config,order:affineOrders[Number(choice.dataset.affinePreset)]},choice);
    if (jump) playback.seek(Number(jump.dataset.affineStep));
    if (event.target.closest('[data-affine-save]')) {
      playback.pause();
      const record = snapshot();
      const {point,direction,matrix} = frames[record.step];
      const saved = onSave?.({type:'affine2D',parameters:{...record.parameters,step:record.step},
        result:{point,direction,matrix,observation:record.observation.trim()}});
      saveStatus.textContent = saved?'已保存当前步骤。':'当前无法保存实验记录。';
    }
  }
  root.addEventListener('change',change);
  root.addEventListener('click',click);
  return () => {
    onSuspend?.(snapshot());
    playback.dispose();
    root.removeEventListener('change',change);
    root.removeEventListener('click',click);
    root.remove();
  };
}
