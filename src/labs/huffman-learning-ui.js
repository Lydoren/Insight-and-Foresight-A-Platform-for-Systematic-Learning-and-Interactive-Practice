import { esc, icon, link } from '../components/ui.js';
import {
  buildHuffmanTree,decodeHuffman,encodeHuffman,huffmanBitPath,huffmanPresets,huffmanReplayHref,
  huffmanSymbolLabel,readHuffmanInput,traceHuffmanMerges,
} from '../tools/huffman-learning.js';
import { bindPlayback } from './playback.js';

const initialText='ABBCCDDDEEEEE';
const modeNames={text:'输入文本',frequency:'设置频数'};
const queueName=node=>node.children?node.id:huffmanSymbolLabel(node.id);
const safeSymbol=value=>esc(huffmanSymbolLabel(value));

export function huffmanLearningPage(back,related) {
  return '<article class="page huf-page" data-lab="huffmanBuild"><header class="huf-hero">'
    + '<div class="huf-hero-copy"><h1>霍夫曼树与压缩</h1><p>合并最轻的两项，沿 0 和 1 找回原文。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/huffman-shiji-mobile.webp">'
    + '<img src="assets/huffman-shiji.webp" width="846" height="201" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="huf-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/series/algorithms',icon('graph')+'算法可视化','text-link')+back
    + '</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function huffmanLearningThumbnail() {
  return '<img src="assets/huffman-shiji-mobile.webp" width="130" height="48" alt="" loading="lazy">';
}

function workspace() {
  return '<div class="huf-workspace"><section class="huf-setup" aria-label="符号输入">'
    + '<div class="huf-modes" role="group" aria-label="输入方式">'
    + Object.entries(modeNames).map(([id,label])=>'<button type="button" data-huf-mode="'+id+'">'+label+'</button>').join('')
    + '</div><form data-huf-setup><label class="huf-visually-hidden" for="huf-source">原始文本或符号频数</label>'
    + '<textarea id="huf-source" rows="1" maxlength="660" spellcheck="false" autocomplete="off" aria-describedby="huf-guide huf-error"></textarea>'
    + '<button type="submit" class="huf-primary">'+icon('play')+'构建编码</button></form>'
    + '<p id="huf-guide"></p><p id="huf-error" role="status"></p>'
    + '<div class="huf-presets" role="group" aria-label="例题">'
    + huffmanPresets.map(({id,label})=>'<button type="button" data-huf-example="'+id+'">'+label+'</button>').join('')
    + '</div></section><section class="huf-queue" aria-labelledby="huf-queue-title">'
    + '<h2 id="huf-queue-title">待合并队列</h2><ol aria-label="当前队列" data-huf-queue></ol><p data-huf-prediction role="status"></p></section>'
    + '<div class="huf-layout"><section class="huf-tree" aria-labelledby="huf-tree-title"><header><h2 id="huf-tree-title" tabindex="-1">'
    + icon('graph')+'编码树</h2><p data-huf-stage></p></header><div class="huf-plot">'
    + '<div class="huf-canvas" data-huf-canvas></div></div><p data-huf-frame-note></p></section>'
    + '<div class="huf-transport" role="group" aria-label="播放控制"><button type="button" data-playback="previous">上一步</button>'
    + '<button type="button" data-playback="next">下一步</button><button type="button" data-playback="play" class="huf-primary" aria-pressed="false">▶ 播放</button>'
    + '<label for="huf-progress"><span>步骤 <output data-playback-position></output></span>'
    + '<input id="huf-progress" type="range" min="0" value="0" data-playback-range></label></div>'
    + '<section class="huf-code-table" aria-labelledby="huf-code-title"><h2 id="huf-code-title">'+icon('layers')+'码表</h2>'
    + '<table><thead><tr><th scope="col">符号</th><th scope="col">频数</th><th scope="col">编码</th></tr></thead><tbody data-huf-codes></tbody></table>'
    + '<button type="button" data-huf-to-end>查看最终码表</button><p data-huf-table-note></p></section></div>'
    + '<div class="huf-codec" data-huf-codec hidden><section aria-labelledby="huf-encode-title"><h2 id="huf-encode-title">编码</h2>'
    + '<p data-huf-sample-label></p><pre data-huf-sample></pre>'
    + '<p>编码位流</p><pre data-huf-stream></pre><dl data-huf-cost></dl>'
    + '<p>位数比较按同一符号表计算有效载荷。文件另需码表或版本、填充等开销。</p></section>'
    + '<section aria-labelledby="huf-decode-title"><h2 id="huf-decode-title">译码与往返校验</h2>'
    + '<form data-huf-decode><label for="huf-decode-input">编辑 0 和 1，可加空格分段</label>'
    + '<textarea id="huf-decode-input" rows="3" maxlength="2880" spellcheck="false" autocomplete="off" inputmode="numeric"></textarea>'
    + '<div class="huf-decode-controls"><button type="submit" class="huf-primary">逐位译码</button>'
    + '<button type="button" data-huf-load>载入原位流</button><button type="button" data-huf-trim>删掉最后一位</button></div></form>'
    + '<p data-huf-decode-status role="status"></p><pre data-huf-recovered></pre>'
    + '<div class="huf-decoded-chunks" role="group" aria-label="完整码字，点选查看树路径" data-huf-chunks></div>'
    + '<p data-huf-chunk-detail></p><button type="button" data-huf-show-tree>查看编码树</button></section></div><nav class="huf-links" aria-label="复现与扩展">'
    + '<a href="#" data-huf-replay>打开当前帧</a><button type="button" data-huf-copy>复制当前帧链接</button>'
    + link('#/experiments/huffmanBuild/classic','旧版频数实验与记录','text-link')
    + '</nav><input data-huf-share aria-label="当前帧链接" readonly hidden><p data-huf-share-status role="status"></p></div>';
}

function layout(tree) {
  const positions=new Map();
  let leaf=0;
  function place(node) {
    if (!node.children) {
      positions.set(node.id,leaf++);
      return positions.get(node.id);
    }
    const [a,b]=node.children.map(place);
    positions.set(node.id,(a+b)/2);
    return positions.get(node.id);
  }
  place(tree);
  return {positions,leaves:leaf};
}

function drawTree(canvas,frame,arrangement,pickedPath,motion) {
  const previous=new Map([...canvas.querySelectorAll('[data-huf-node]')].map(item=>[
    item.dataset.hufNode,{x:item.offsetLeft,y:item.offsetTop},
  ]));
  const {positions,leaves}=arrangement;
  const nodes=[],edges=[];
  let deepest=0;
  function walk(node,depth,parent,bit) {
    const x=leaves===1?50:8+84*positions.get(node.id)/(leaves-1);
    const y=depth*61+17;
    deepest=Math.max(deepest,depth);
    const current={node,x,y};
    nodes.push(current);
    if (parent) edges.push({parent,current,bit});
    node.children?.forEach((child,index)=>walk(child,depth+1,current,index));
  }
  for (const root of frame.forest) walk(root,0);
  const height=Math.max(223,deepest*61+78);
  const chosen=frame.phase==='select'?new Set(frame.merge.children.map(({id})=>id)):new Set();
  canvas.style.height=height+'px';
  canvas.style.minWidth=leaves>5 ? leaves*54+'px' : '';
  const paths=edges.map(({parent,current})=>{
    const {x,y}=current;
    const lit=pickedPath.includes(parent.node.id)&&pickedPath.includes(current.node.id);
    const merging=frame.phase==='merge'&&parent.node.id===frame.merge?.id;
    const middle=(parent.y+y)/2+22;
    return '<path d="M'+(parent.x*10)+' '+(parent.y+22)+' C'+(parent.x*10)+' '+middle+' '+(x*10)
      +' '+middle+' '+(x*10)+' '+(y+22)+'"'+(lit?' class="huf-lit-edge"':merging?' class="huf-merging-edge"':'')+'/>';
  }).join('');
  const bits=edges.map(({parent,current,bit})=>'<span class="huf-edge-bit" style="--huf-x:'
    +(parent.x+(current.x-parent.x)*.61)+'%;--huf-y:'+((parent.y+current.y)/2+18)+'px">'+bit+'</span>').join('');
  canvas.innerHTML='<svg viewBox="0 0 1000 '+height+'" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>'+bits
    +nodes.map(({node,x,y})=>'<div class="huf-node" data-huf-node="'+esc(node.id)+'" style="--huf-x:'+x+'%;--huf-y:'+y+'px"'
      +(chosen.has(node.id)||frame.merge?.id===node.id?' data-huf-selected':'')
      +(pickedPath.includes(node.id)?' data-huf-path-node':'')
      +' title="'+esc(queueName(node))+' · '+node.weight+'"><strong>'+ (node.children?node.weight:safeSymbol(node.id))+'</strong>'
      +(node.children?'':'<span>'+node.weight+'</span>')+'</div>').join('');
  if (!motion) return;
  for (const node of canvas.querySelectorAll('[data-huf-node]')) {
    const from=previous.get(node.dataset.hufNode);
    if (!from || from.x===node.offsetLeft && from.y===node.offsetTop) continue;
    node.animate([{transform:'translate(calc(-50% + '+(from.x-node.offsetLeft)+'px), '+(from.y-node.offsetTop)+'px)'},
      {transform:'translateX(-50%)'}],{duration:360,easing:'cubic-bezier(.2,.74,.28,1)'});
  }
}

function description(frame,plan,complete) {
  if (!plan.merges.length) return '只有一种符号，约定码字为 0。无需合并，每次出现仍占 1 位。';
  if (frame.phase==='ready') return '每种符号先生成一个叶子。相同权重时，比较子树中最小叶子的 Unicode 码点。';
  const [left,right]=frame.merge.children;
  if (frame.phase==='select') return '取出 '+queueName(left)+'（'+left.weight+'）和 '+queueName(right)+'（'+right.weight+'）。取出的第一项在左边记 0，第二项在右边记 1。';
  return '放回 '+frame.merge.id+'，权重 '+left.weight+' + '+right.weight+' = '+frame.merge.weight+'。'
    +(complete?'已得到根与完整码表。':'下一轮可再次选到这个节点。');
}

export function mountHuffmanLearning(host,{session,onSuspend}={}) {
  const restored=readHuffmanInput(session?.parameters?.mode,session?.parameters?.raw);
  let data=restored.error?readHuffmanInput('text',initialText):restored;
  let plan,frames,treeLayout,encoded,decoded,frameNumber,pickedPath,pickedChunk;
  let inputMode=data.mode;
  let predicted=new Set();
  const drafts={text:initialText,frequency:huffmanPresets[0].raw,[data.mode]:data.raw};
  host.innerHTML=workspace();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const source=q('#huf-source'), sourceError=q('#huf-error');
  const queue=q('[data-huf-queue]'), canvas=q('[data-huf-canvas]');
  const bitInput=q('#huf-decode-input'), replay=q('[data-huf-replay]');
  const abort=new AbortController(), events={signal:abort.signal};
  const isReduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || root.ownerDocument.body.classList.contains('reduce-motion');

  function makePlan() {
    plan=buildHuffmanTree(data.rows);
    frames=traceHuffmanMerges(plan);
    treeLayout=layout(plan.tree);
    encoded=encodeHuffman(plan,data.sample);
    bitInput.value=encoded.bits;
    decoded=decodeHuffman(plan,encoded.bits);
    pickedPath=[];
    pickedChunk=null;
    frameNumber=null;
    predicted.clear();
  }

  function setupInput() {
    source.value=drafts[inputMode];
    source.rows=inputMode==='frequency'?3:1;
    source.removeAttribute('aria-invalid');
    sourceError.textContent='';
    q('#huf-guide').textContent=inputMode==='text'?'最多 160 个字符，含空格。符号种类最多 10 种。'
      :'逐行输入符号和次数，例如 A:5。次数合计最多 160。';
    for (const button of root.querySelectorAll('[data-huf-mode]')) button.setAttribute('aria-pressed',String(button.dataset.hufMode===inputMode));
  }

  function showCodec() {
    q('[data-huf-sample-label]').textContent=data.mode==='text'?'原文':'由频数表展开的往返样例';
    q('[data-huf-sample]').textContent=data.sample;
    q('[data-huf-stream]').textContent=encoded.bits;
    q('[data-huf-cost]').innerHTML='<div><dt>前缀码</dt><dd>'+plan.payloadBits+' 位</dd></div>'
      +'<div><dt>定长编码</dt><dd>'+plan.fixedBits+' 位</dd></div>';
    const status=q('[data-huf-decode-status]');
    status.textContent=decoded
      ? decoded.error || (decoded.text===data.sample?'往返一致。已还原 '+Array.from(decoded.text).length+' 个符号。':'位流可译码，结果与原始样例不同。')
      :'位流已编辑。运行译码以检查结果。';
    status.dataset.hufTone=decoded?.error||decoded&&decoded.text!==data.sample?'warn':'ok';
    q('[data-huf-recovered]').textContent=decoded?.text || '暂无完整符号';
    q('[data-huf-chunks]').innerHTML=(decoded?.chunks??[]).map(({symbol,bits},index)=>
      '<button type="button" data-huf-chunk="'+index+'" aria-pressed="'+(index===pickedChunk)+'" aria-label="第 '+(index+1)
      +' 个码字 '+bits+'，符号 '+safeSymbol(symbol)+'"><strong>'+bits+'</strong><span>'+safeSymbol(symbol)+'</span></button>').join('');
    const current=decoded?.chunks[pickedChunk];
    q('[data-huf-chunk-detail]').textContent=current?'沿 '+current.bits.split('').join(' → ')+' 走到叶子 '+huffmanSymbolLabel(current.symbol)+'，然后回到根。'
      :decoded?.tail?'未译码的后缀 '+decoded.tail+'。':decoded?.chunks.length?'点选一个码字，在编码树上查看经过的边。':'';
  }

  function updatePrediction(frame,rankAllowed) {
    const expected=frame.forest.slice(0,2).map(node=>node.id);
    q('[data-huf-prediction]').textContent=!rankAllowed?'':predicted.size<2?'预测下一轮：选出将被合并的两项。'
      :expected.every(id=>predicted.has(id))?'选对了。选择“下一步”查看取出过程。':'核对队列前两项。遇到同权重，比较最小叶码点。';
  }

  function paint(step) {
    const frame=frames[step],complete=step===frames.length-1;
    if (step!==frameNumber) {
      predicted.clear();
      pickedPath=[];
      pickedChunk=null;
    }
    const runningTransition=Math.abs(step-(frameNumber??step))===1;
    frameNumber=step;
    root.dataset.hufStep=String(step);
    const canPredict=!complete&&frame.phase!=='select';
    const current=new Set(frame.phase==='select'?frame.merge.children.map(node=>node.id):[]);
    queue.innerHTML=frame.forest.map(node=>'<li><button type="button" data-huf-queue-node="'+esc(node.id)+'"'
      +(current.has(node.id)?' data-huf-selected':'')+' aria-pressed="false"'+(canPredict?'':' disabled')+'>'
      +esc(queueName(node))+' <strong>'+node.weight+'</strong></button></li>').join('');
    updatePrediction(frame,canPredict);
    drawTree(canvas,frame,treeLayout,pickedPath,runningTransition&&!isReduced());
    q('[data-huf-stage]').textContent=complete?'合并完成':'已合并 '+frame.finished+' / '+plan.merges.length+' 次';
    q('[data-huf-frame-note]').textContent=description(frame,plan,complete);
    q('[data-huf-codes]').innerHTML=plan.codes.map(({symbol,weight,bits})=>'<tr><th scope="row">'+safeSymbol(symbol)
      +'</th><td>'+weight+'</td><td>'+(complete?'<button type="button" data-huf-bits="'+bits+'" aria-label="查看符号 '+safeSymbol(symbol)
        +' 的路径 '+bits+'"><code>'+bits+'</code></button>':'—')+'</td></tr>').join('');
    q('[data-huf-to-end]').hidden=complete;
    q('[data-huf-table-note]').textContent=complete
      ? (plan.codes.length===1?'单符号码字为 0。':'合并权重之和 '+plan.accumulated.at(-1)+' 位，等于加权总码长。')
      : '合并完毕后，沿左 0、右 1 生成码字。';
    q('[data-huf-codec]').hidden=!complete;
    if (complete) showCodec();
    replay.href=huffmanReplayHref(data,step);
    q('[data-huf-share]').hidden=true;
    q('[data-huf-share-status]').textContent='';
  }

  makePlan();
  setupInput();
  const playback=bindPlayback(root,{getMax:()=>frames.length-1,initialStep:restored.error?1:session.step??0,
    interval:980,onFrame:paint});

  function apply(next) {
    data=next;
    inputMode=data.mode;
    drafts[inputMode]=data.raw;
    makePlan();
    setupInput();
    playback.seek(0);
  }

  function runDecode() {
    decoded=decodeHuffman(plan,bitInput.value);
    pickedChunk=null;
    pickedPath=decoded.tail?huffmanBitPath(plan.tree,decoded.tail):[];
    showCodec();
    drawTree(canvas,frames[frameNumber],treeLayout,pickedPath,false);
  }

  q('[data-huf-setup]').addEventListener('submit',event=>{
    event.preventDefault();
    drafts[inputMode]=source.value;
    const next=readHuffmanInput(inputMode,source.value);
    if (next.error) {
      source.setAttribute('aria-invalid','true');
      sourceError.textContent=next.error;
      source.focus();
    } else apply(next);
  },events);
  q('[data-huf-decode]').addEventListener('submit',event=>{event.preventDefault();runDecode();},events);
  bitInput.addEventListener('input',()=>{
    decoded=null;
    pickedChunk=null;
    pickedPath=[];
    showCodec();
    drawTree(canvas,frames[frameNumber],treeLayout,pickedPath,false);
  },events);
  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.hufMode && button.dataset.hufMode!==inputMode) {
      drafts[inputMode]=source.value;
      inputMode=button.dataset.hufMode;
      setupInput();
    } else if (button.dataset.hufExample) {
      const preset=huffmanPresets.find(item=>item.id===button.dataset.hufExample);
      apply(readHuffmanInput(preset.mode,preset.raw));
    } else if (button.dataset.hufQueueNode) {
      const id=button.dataset.hufQueueNode;
      if (predicted.has(id)) predicted.delete(id);
      else {
        if (predicted.size>=2) predicted.clear();
        predicted.add(id);
      }
      for (const item of queue.querySelectorAll('button')) item.setAttribute('aria-pressed',String(predicted.has(item.dataset.hufQueueNode)));
      updatePrediction(frames[frameNumber],true);
    } else if (button.hasAttribute('data-huf-to-end')) playback.seek(frames.length-1);
    else if (button.dataset.hufBits!==undefined || button.dataset.hufChunk!==undefined) {
      pickedChunk=button.dataset.hufChunk===undefined?null:Number(button.dataset.hufChunk);
      const bits=button.dataset.hufBits??decoded.chunks[pickedChunk].bits;
      pickedPath=huffmanBitPath(plan.tree,bits);
      drawTree(canvas,frames[frameNumber],treeLayout,pickedPath,false);
      for (const item of q('[data-huf-chunks]').querySelectorAll('button')) item.setAttribute('aria-pressed',String(Number(item.dataset.hufChunk)===pickedChunk));
      q('[data-huf-chunk-detail]').textContent='沿 '+bits.split('').join(' → ')+' 走到叶子 '+huffmanSymbolLabel(pickedPath.at(-1))+'，然后回到根。';
    } else if (button.hasAttribute('data-huf-load') || button.hasAttribute('data-huf-trim')) {
      bitInput.value=button.hasAttribute('data-huf-load')?encoded.bits:bitInput.value.trimEnd().slice(0,-1);
      runDecode();
    } else if (button.hasAttribute('data-huf-show-tree')) {
      q('#huf-tree-title').focus({preventScroll:true});
      q('#huf-tree-title').scrollIntoView({block:'center',behavior:isReduced()?'instant':'smooth'});
    } else if (button.hasAttribute('data-huf-copy')) {
      const href=replay.href;
      try {
        await navigator.clipboard.writeText(href);
        if (!abort.signal.aborted && href===replay.href) q('[data-huf-share-status]').textContent='已复制当前帧链接。';
      } catch {
        if (abort.signal.aborted || href!==replay.href) return;
        const field=q('[data-huf-share]');
        field.hidden=false;
        field.value=href;
        field.select();
        q('[data-huf-share-status]').textContent='已选中链接，可手动复制。';
      }
    }
  },events);
  return ()=>{
    onSuspend?.({parameters:{mode:data.mode,raw:data.raw},step:playback.state().step});
    playback.dispose();
    abort.abort();
    root.remove();
  };
}
