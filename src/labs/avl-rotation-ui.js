import { esc, icon, link } from '../components/ui.js';
import {
  avlInitialKeys, avlNodeReadings, avlPhaseNames, avlPresets, avlReplayHref, definitions,
  parseAvlSequence, traceAvlSequence,
} from './bench-avl.js';
import { bindPlayback } from './playback.js';

const rotationLabels = {none:'无需旋转',LL:'LL 单旋',RR:'RR 单旋',LR:'LR 双旋',RL:'RL 双旋'};
const equalKeys = (first,second) => first.length===second.length && first.every((key,index)=>key===second[index]);
const showBf = value => value > 0 ? '+' + value : String(value);

export function avlRotationPage(back,related) {
  return '<article class="page avl-page" data-lab="avlRotation">'
    + '<header class="avl-hero"><div class="avl-hero-copy"><h1>AVL 插入与旋转</h1><p>沿查找路径接入新键，再用旋转修复失衡。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/avl-rotation-shiji-mobile.webp">'
    + '<img src="assets/avl-rotation-shiji.webp" width="719" height="190" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="avl-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/series/algorithms',icon('graph') + '算法可视化','text-link') + back + '</nav>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function avlRotationThumbnail() {
  return '<img src="assets/avl-rotation-shiji-mobile.webp" width="130" height="58" alt="" loading="lazy">';
}

function workspace() {
  const {formula,sources} = definitions.avlRotation;
  return '<div class="avl-workspace"><section class="avl-setup" aria-label="配置插入序列">'
    + '<form data-avl-setup><label for="avl-sequence">插入序列</label><input id="avl-sequence" type="text" maxlength="120" '
    + 'spellcheck="false" autocomplete="off" aria-describedby="avl-input-guide avl-error">'
    + '<button type="submit" class="avl-primary">' + icon('play') + '生成轨迹</button>'
    + '<p id="avl-input-guide">最多 10 个整数，用逗号或空格分隔。</p>'
    + '<p id="avl-error" role="status"></p></form>'
    + '<div class="avl-presets" role="group" aria-label="旋转示例">'
    + avlPresets.map(({id,label})=>'<button type="button" data-avl-preset="' + id + '" aria-pressed="false">'
      + esc(rotationLabels[id.toUpperCase()] ?? label) + '</button>').join('') + '</div>'
    + '<ol class="avl-operations" aria-label="跳到指定键的插入过程" data-avl-operations></ol></section>'
    + '<div class="avl-layout"><section class="avl-tree" aria-labelledby="avl-tree-title"><header><h2 id="avl-tree-title">'
    + icon('graph') + 'AVL 树</h2><p data-avl-progress></p></header><div class="avl-tree-scroll" data-avl-tree-scroll>'
    + '<div class="avl-canvas" data-avl-canvas></div></div><p class="avl-path" data-avl-path></p></section>'
    + '<div class="avl-transport" role="group" aria-label="播放控制"><button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="next">下一步</button><button type="button" data-playback="play" class="avl-primary" aria-pressed="false">播放</button>'
    + '<label for="avl-position"><span>步骤 <output data-playback-position></output></span>'
    + '<input type="range" id="avl-position" min="0" max="0" value="0" data-playback-range></label></div>'
    + '<section class="avl-current" aria-labelledby="avl-current-title"><h2 id="avl-current-title" data-avl-phase></h2>'
    + '<p data-avl-explanation></p><p class="avl-transfer" data-avl-transfer hidden></p></section>'
    + '<section class="avl-invariants" aria-labelledby="avl-invariants-title"><header><h2 id="avl-invariants-title">'
    + icon('layers') + '不变量检查</h2><span data-avl-check-state></span></header><dl data-avl-invariants></dl>'
    + '<div class="avl-node-inspection" data-avl-reading></div></section></div>'
    + '<div class="avl-extras"><section class="avl-prediction" aria-labelledby="avl-prediction-title">'
    + '<h2 id="avl-prediction-title">预测这一轮的旋转</h2><label for="avl-guess" data-avl-question></label>'
    + '<select id="avl-guess"><option value="">选择旋转类型</option>'
    + Object.entries(rotationLabels).map(([id,label])=>'<option value="' + id + '">' + label + '</option>').join('')
    + '</select><p data-avl-guess-result></p></section>'
    + '<section class="avl-comparison" aria-labelledby="avl-comparison-title"><h2 id="avl-comparison-title">同一序列下的树高</h2>'
    + '<dl data-avl-comparison></dl><p>' + esc(formula) + '</p></section></div>'
    + '<nav class="avl-links" aria-label="复现与资料">' + link('#/experiments/avlRotation/replay/v1.30_10_20/0','打开当前帧','text-link')
    + '<button type="button" data-avl-copy>复制当前帧链接</button>'
    + link('#/experiments/avlRotation/classic','单次插入与实验记录','text-link')
    + '<a href="' + esc(sources[0].url) + '" target="_blank" rel="noopener">MIT AVL 树讲义</a></nav>'
    + '<input data-avl-replay-input aria-label="当前帧链接" readonly hidden><p data-avl-copy-status role="status"></p>'
    + '<p class="avl-visually-hidden" role="status" data-avl-announce></p></div>';
}

function layoutTree(tree,ordered) {
  const nodes = [];
  const band = ordered.length<=3 ? 18 : Math.min(17,80/(ordered.length-1));
  const start = 50-band*(ordered.length-1)/2;
  function walk(node,depth=0,parent=null) {
    if (!node) return;
    const point={key:node.key,x:start+ordered.indexOf(node.key)*band,y:depth*70+38,parent};
    nodes.push(point);
    walk(node.left,depth+1,point);
    walk(node.right,depth+1,point);
  }
  walk(tree);
  return nodes;
}

function linkedPath(frame,parent,key) {
  if (!['compare','insert','height','imbalance'].includes(frame.phase)) return false;
  const previous = frame.path.indexOf(parent);
  if (previous<0) return false;
  return frame.path[previous+1]===key || (frame.inserted && previous===frame.path.length-1 && frame.key===key);
}

function updateTree(canvas,frame,readings,selected,motion) {
  const previous = new Map([...canvas.querySelectorAll('[data-avl-node]')].map(node=>[
    node.dataset.avlNode,{x:node.offsetLeft,y:node.offsetTop},
  ]));
  const focused = canvas.ownerDocument.activeElement?.dataset.avlNode;
  const nodes = layoutTree(frame.tree,frame.inorder);
  const sparse = nodes.length<=3;
  const center = sparse ? 27 : 22;
  const graphHeight = Math.max(2,frame.height)*70+126;
  canvas.toggleAttribute('data-avl-sparse',sparse);
  canvas.style.minWidth = nodes.length > 6 ? Math.max(0,nodes.length*43-42)+'px' : '';
  canvas.style.height = graphHeight+'px';
  if (!nodes.length) {
    canvas.innerHTML='<p class="avl-empty-tree">空树。下一步将接入第一个键。</p>';
    return;
  }
  const edges=nodes.filter(node=>node.parent).map(({parent,x,y,key})=>'<line x1="' + (parent.x*10) + '" y1="' + (parent.y+center)
    + '" x2="' + (x*10) + '" y2="' + (y+center) + '"' + (linkedPath(frame,parent.key,key)?' class="avl-path-edge"':'') + ' />').join('');
  const graphic = '<svg viewBox="0 0 1000 ' + graphHeight + '" preserveAspectRatio="none" aria-hidden="true">' + edges + '</svg>';
  const markup = nodes.map(({key,x,y})=>{
    const {cached,actual,bf} = readings.get(key);
    const active = frame.active.includes(key);
    return '<button type="button" class="avl-node" data-avl-node="' + key + '"'
      + ' style="--node-x:' + x + '%;--node-y:' + y + 'px"'
      + (active?' data-avl-active':'') + (Math.abs(bf)>1?' data-avl-tilt':'')
      + (frame.rotation?.middle.includes(key)?' data-avl-middle':'')
      + ' aria-pressed="' + (selected===key) + '" aria-label="检查键 ' + key + '，高度 ' + cached
      + '，平衡因子 ' + showBf(bf) + '"><strong>' + key + '</strong>'
      + (nodes.length<=6?'<span aria-hidden="true">h ' + cached + (cached!==actual?'*':'') + ' · BF ' + showBf(bf) + '</span>':'')
      + '</button>';
  }).join('');
  canvas.innerHTML=graphic+markup;
  for (const node of canvas.querySelectorAll('[data-avl-node]')) {
    if (node.dataset.avlNode===focused) node.focus({preventScroll:true});
    if (!motion) continue;
    const from = previous.get(node.dataset.avlNode);
    if (from && (from.x!==node.offsetLeft || from.y!==node.offsetTop)) {
      const dx=from.x-node.offsetLeft,dy=from.y-node.offsetTop;
      node.animate([{transform:'translate(calc(-50% + '+dx+'px), '+dy+'px)'},{transform:'translateX(-50%)'}],
        {duration:360,easing:'cubic-bezier(.2,.74,.28,1)'});
    } else if (!from && frame.phase==='insert') {
      node.animate([{opacity:0,transform:'translateX(-50%) scale(.8)'},{opacity:1,transform:'translateX(-50%) scale(1)'}],
        {duration:240,easing:'ease-out'});
    }
  }
}

function row(label,value,tone='ok') {
  return '<div data-avl-tone="' + tone + '"><dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>';
}

export function mountAvlRotation(host,{session,onSuspend}={}) {
  const restored=traceAvlSequence(session?.parameters?.keys);
  let trace=restored ?? traceAvlSequence(avlInitialKeys);
  let readings = new Map();
  let inspected = null;
  let lastFrame = null;
  const guesses = new Map();
  host.innerHTML=workspace();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const sequence=q('#avl-sequence');
  const error=q('#avl-error');
  const canvas=q('[data-avl-canvas]');
  const operations=q('[data-avl-operations]');
  const guess=q('#avl-guess');
  const shareLink=q('.avl-links a');
  const shareInput=q('[data-avl-replay-input]');
  const shareStatus=q('[data-avl-copy-status]');
  const cleanups=new AbortController();
  const events={signal:cleanups.signal};
  const matchReduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || root.ownerDocument.body.classList.contains('reduce-motion');

  function setup() {
    sequence.value=trace.keys.join(', ');
    sequence.removeAttribute('aria-invalid');
    error.textContent='';
    operations.innerHTML=trace.operations.map(({key,start},index)=>'<li><button type="button" data-avl-insertion="' + start
      + '" aria-label="第 ' + (index+1) + ' 个键 ' + key + '">' + key + '</button></li>').join('');
    for (const button of root.querySelectorAll('[data-avl-preset]')) {
      button.setAttribute('aria-pressed',String(equalKeys(trace.keys,avlPresets.find(({id})=>id===button.dataset.avlPreset).keys)));
    }
  }

  function paintReading(frame) {
    const key = readings.has(inspected) ? inspected : frame.active[0] ?? frame.tree?.key;
    const reading=readings.get(key);
    for (const node of canvas.querySelectorAll('[data-avl-node]')) node.setAttribute('aria-pressed',String(Number(node.dataset.avlNode)===key));
    q('[data-avl-reading]').innerHTML = reading
      ? '<p><strong>键 ' + key + '</strong> · 左高 ' + reading.left + ' · 右高 ' + reading.right + '</p>'
        + '<p>缓存 h ' + reading.cached + ' · 实际 h ' + reading.actual + ' · BF ' + showBf(reading.bf) + '</p>'
      : '<p>树为空。插入后可点任意节点核对高度。</p>';
  }

  function paint(frameNumber) {
    const frame=trace.frames[frameNumber];
    const {index,key,phase}=frame;
    const operation=trace.operations[index];
    const completed=phase==='complete';
    const healthy=frame.cacheCorrect && frame.maxBalance<=1;
    const manual=Math.abs(frame.step-(lastFrame?.step??frame.step))===1;
    readings=avlNodeReadings(frame.tree);
    const selection=readings.has(inspected)?inspected:frame.active[0]??frame.tree?.key;
    updateTree(canvas,frame,readings,selection,manual&&!matchReduced());
    paintReading(frame);
    q('[data-avl-progress]').textContent='插入 ' + key + ' · 第 ' + (index+1) + ' / ' + trace.keys.length + ' 个键';
    q('[data-avl-path]').textContent=frame.path.length?'本轮搜索路径 ' + frame.path.join(' → '):'尚未比较节点';
    q('[data-avl-phase]').textContent=avlPhaseNames[phase];
    q('[data-avl-explanation]').textContent=frame.explanation;
    const transfer=q('[data-avl-transfer]');
    transfer.hidden=!frame.rotation;
    if (frame.rotation) {
      const {direction,pivot,newRoot,middle}=frame.rotation;
      const side=direction==='left'?'右':'左';
      transfer.textContent=pivot + ' → ' + newRoot + ' 成为子树根 · '
        + (middle.length?'中间子树 ' + middle.join('、') + ' 接到旧根' + side + '侧':'中间子树为空');
    }
    q('[data-avl-check-state]').textContent=healthy?'当前成立':'调整中';
    q('[data-avl-check-state]').dataset.avlTone=healthy?'ok':'warn';
    q('[data-avl-invariants]').innerHTML=row('中序有序',frame.inorder.length?frame.inorder.join(' < '):'空树',frame.ordered?'ok':'warn')
      + row('键集合完整',frame.keysPreserved?'已接入 ' + frame.nodeCount + ' 个不同键':'集合不一致',frame.keysPreserved?'ok':'warn')
      + row('最大 |BF|',frame.maxBalance+(frame.maxBalance<=1?' ≤ 1':' > 1'),frame.maxBalance<=1?'ok':'warn')
      + row('缓存高度',frame.cacheCorrect?'与重算一致':'等待回溯更新',frame.cacheCorrect?'ok':'warn');
    q('[data-avl-comparison]').innerHTML=row('AVL 高度',String(frame.height))
      + row('普通 BST 高度',String(frame.plainHeight)) + row('本序列旋转',frame.totalRotations + ' 次');
    for (const [i,item] of [...operations.children].entries()) {
      const button=item.firstElementChild;
      if (i===index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      item.toggleAttribute('data-avl-done',i<index || (i===index&&completed));
    }
    const savedGuess=guesses.get(index);
    q('[data-avl-question]').textContent='键 ' + key + ' 接入后需要怎样调整？';
    guess.value=savedGuess??'';
    guess.disabled=phase!=='start';
    q('[data-avl-guess-result]').textContent=completed
      ? (savedGuess ? (savedGuess===operation.rotationCase?'预测正确。':'回看失衡检查和旋转记录。') : '') + ' 本轮结果是' + rotationLabels[operation.rotationCase] + '。'
      : phase==='start'?'在播放前选一个判断，走到本轮末帧再核对。':'继续播放，到本轮末帧查看结果。';
    shareLink.setAttribute('href',avlReplayHref(trace.keys,frame.step));
    shareInput.hidden=true;
    shareStatus.textContent='';
    lastFrame=frame;
  }

  setup();
  const playback=bindPlayback(root,{
    getMax:()=>trace.frames.length-1,
    initialStep:restored?session.step??0:trace.operations.at(-1).start,
    interval:820,onFrame:paint,
  });

  function apply(next,toLast) {
    trace=traceAvlSequence(next);
    guesses.clear();
    lastFrame=null;
    inspected=null;
    setup();
    playback.seek(toLast?trace.operations.at(-1).start:0);
    q('[data-avl-announce]').textContent='已生成 ' + next.length + ' 个键的插入轨迹。';
  }

  q('[data-avl-setup]').addEventListener('submit',event=>{
    event.preventDefault();
    const result=parseAvlSequence(sequence.value);
    if (result.error) {
      sequence.setAttribute('aria-invalid','true');
      error.textContent=result.error;
      sequence.focus();
      return;
    }
    apply(result.keys,false);
  },events);
  guess.addEventListener('change',()=>{
    if (lastFrame.phase!=='start') return;
    if (guess.value) guesses.set(lastFrame.index,guess.value);
    else guesses.delete(lastFrame.index);
  },events);
  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const preset=avlPresets.find(({id})=>id===button.dataset.avlPreset);
    if (preset) apply(preset.keys,true);
    else if (button.dataset.avlInsertion!==undefined) playback.seek(Number(button.dataset.avlInsertion));
    else if (button.dataset.avlNode!==undefined) {
      inspected=Number(button.dataset.avlNode);
      paintReading(lastFrame);
    } else if (button.hasAttribute('data-avl-copy')) {
      const href=shareLink.href;
      try {
        await navigator.clipboard.writeText(href);
        if (shareLink.href===href && !cleanups.signal.aborted) shareStatus.textContent='已复制当前帧链接。';
      } catch {
        if (shareLink.href!==href || cleanups.signal.aborted) return;
        shareInput.hidden=false;
        shareInput.value=href;
        shareInput.select();
        shareStatus.textContent='已选中链接，可手动复制。';
      }
    }
  },events);
  return ()=>{
    onSuspend?.({parameters:{keys:trace.keys.slice()},step:playback.state().step});
    playback.dispose();
    cleanups.abort();
    root.remove();
  };
}
