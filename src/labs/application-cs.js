const symbols = ['A', 'B', 'C', 'D', 'E'];
const framesPerMerge = 12;

export const applicationCsDefinitions = {
  huffmanBuild: {
    subject: 'cs',
    label: '霍夫曼树与压缩',
    intro: '播放四次合并，核对权重、编码树和由此得到的平均码长。',
    courseId: 'cs-information-coding',
    chapterId: 'cs-information-coding-huffman-merge',
    instrument: true,
    frameInterval: 95,
    fields: [
      ['aWeight', 'A 出现次数', 1, 32, 1, 5, '次'],
      ['bWeight', 'B 出现次数', 1, 32, 1, 9, '次'],
    ],
    presets: [
      ['原始频数', { aWeight: 5, bWeight: 9 }],
      ['频率接近', { aWeight: 15, bWeight: 14 }],
      ['A 频率更高', { aWeight: 32, bWeight: 3 }],
    ],
    metrics: [
      ['remaining', '队列节点数', '个'],
      ['entropy', '信息熵', '位/符号'],
      ['average', '已累积码长', '位/符号'],
    ],
    formula: '每次合并增加的加权总码长等于新节点权重。四次累积之和除以总频数，等于叶子深度的加权平均。',
    assumption: 'C、D、E 的频数分别为 12、13、16。权重相同的结点先选最小叶子字母靠前者。左边记 0、右边记 1。帧只刻画教学过程。平均码长只计算有效载荷。',
    guide: '先用原始频数，核对每次放回的新权重。再提高 A 的频数，比较最终码字长度，解释高频符号何时靠近根。',
  },
};

function boundedWeight(value, fallback) {
  return Number.isFinite(value) ? Math.min(32, Math.max(1, Math.round(value))) : fallback;
}

function collectCodes(node, bits = '') {
  if (!node.children) return [{ symbol: node.id, bits, weight: node.weight }];
  const [left, right] = node.children;
  return [...collectCodes(left, bits + '0'), ...collectCodes(right, bits + '1')];
}

function huffmanBuild(parameters = {}, frame = 0) {
  const weights = [boundedWeight(parameters.aWeight, 5), boundedWeight(parameters.bWeight, 9), 12, 13, 16];
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const entropy = -weights.reduce((sum, weight) => sum + weight / total * Math.log2(weight / total), 0);
  const leaves = symbols.map((id, order) => ({id, weight: weights[order], order}));
  const sort = list => list.sort((a, b) => a.weight - b.weight || a.order - b.order);
  let queue = sort([...leaves]);
  const snapshots = [queue];
  const merges = [];
  const accumulated = [0];
  while (queue.length > 1) {
    const [left, right, ...remainder] = queue;
    const branch = {
      id: 'M' + (merges.length + 1),
      weight: left.weight + right.weight,
      order: Math.min(left.order, right.order),
      children: [left,right],
    };
    merges.push(branch);
    accumulated.push(accumulated.at(-1) + branch.weight);
    queue = sort([...remainder,branch]);
    snapshots.push(queue);
  }
  const totalSteps = merges.length * framesPerMerge;
  const step = Number.isFinite(frame) ? Math.max(0, Math.min(totalSteps, Math.round(frame))) : 0;
  const finished = Math.floor(step / framesPerMerge);
  const active = merges[finished];
  const progress = (step % framesPerMerge) / framesPerMerge;
  const forest = snapshots[finished];
  const codes = active ? [] : collectCodes(forest[0]).sort((a,b) => a.symbol.localeCompare(b.symbol));
  return {
    step, totalSteps, finished, active, progress, forest, total, codes, entropy, merges,
    remaining: forest.length, average: accumulated[finished] / total, bitCount: accumulated[finished],
  };
}

export const applicationCsModels = { huffmanBuild };

// Chart scales keep symbols and branches in the same place while the queue collapses.
const colors = { panel:'#b99452', text:'#f4e5c6', inactive:'#92aab8', active:'#ffbb59', trace:'#6cdef4' };
let visualInstance = 0;
const leftTable = 22, rightTable = 503, treeLeft = 162, treeRight = 466;

function text(x,y,value,style='') {
  return '<text x="'+x+'" y="'+y+'" fill="'+colors.text+'" font-size="15" '+style+'>'+value+'</text>';
}
const middle = 'text-anchor="middle"';
const end = 'text-anchor="end"';
const emphasis = 'font-weight="700"';
function line(x1,y1,x2,y2,color,extra='') {
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" '+extra+'/>';
}

function diagramLayout(plan) {
  const layout = new Map();
  let nextLeaf = 0;
  function place(node,depth) {
    if (!node.children) {
      const x = treeLeft + (treeRight-treeLeft)*nextLeaf/(symbols.length-1);
      nextLeaf++;
      layout.set(node.id,{x,y:298,node});
      return x;
    }
    const x = (place(node.children[0],depth+1) + place(node.children[1],depth+1))/2;
    layout.set(node.id,{x,y:66+depth*54,node});
    return x;
  }
  place(plan,0);
  return layout;
}

function branchPath(parent, child) {
  const mid = (parent.y+child.y)/2;
  return 'M'+child.x+' '+child.y+' C'+child.x+' '+mid+' '+parent.x+' '+mid+' '+parent.x+' '+parent.y;
}

function edge(parent,child,binary,kind,id,progress) {
  const ghost=kind==='future', active=kind==='joining';
  const color=active?colors.active:colors.trace;
  const curve=branchPath(parent,child);
  const base='<path d="'+curve+'" fill="none" stroke="'+color+'" stroke-width="'+(ghost?'1':'2')+'" stroke-opacity="'+(ghost?'.18':'.94')+'"/>';
  const animated=active?'<path d="'+curve+'" pathLength="1" stroke="#ffe6a6" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="'+progress+' 1" filter="url(#'+id+'-light)"/>':'';
  if(ghost) return base;
  const xx = parent.x+(child.x-parent.x)*.49 + (binary?6:-6);
  const yy = (child.y+parent.y)/2 + 7;
  return base+animated+text(xx,yy,binary,middle+' paint-order="stroke" stroke="#102743" stroke-width="4"');
}

function dial(point, kind, id) {
  if (kind==='future') return '';
  const active=kind==='joining', terminal=Boolean(point.node.children);
  const radius=terminal?21:22;
  const stroke=active?colors.active:colors.panel;
  const fill=active?'#684a2e':'url(#'+id+'-dial)';
  return '<g><circle cx="'+point.x+'" cy="'+point.y+'" r="'+(radius+3)+'" fill="#0b192d" stroke="'+stroke
    +'" stroke-width=".8" opacity=".85"/><circle cx="'+point.x+'" cy="'+point.y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke
    +'" stroke-width="'+(active?2.4:1.7)+'"/>'
    +(terminal ? text(point.x,point.y+6,point.node.weight,middle+' font-size="18" '+emphasis)
      : text(point.x,point.y-2,point.node.id,middle+' '+emphasis)
       +text(point.x,point.y+14,point.node.weight,middle))+'</g>';
}

function frame(id) {
  return '<defs><linearGradient id="'+id+'-brass" x2="0" y2="1"><stop stop-color="#f1cf82"/><stop offset=".18" stop-color="#987341"/><stop offset=".52" stop-color="#c3a068"/><stop offset=".82" stop-color="#76512c"/><stop offset="1" stop-color="#ebc176"/></linearGradient>'
    +'<radialGradient id="'+id+'-blue" cx=".33" cy=".27" r=".87"><stop stop-color="#203e62"/><stop offset=".64" stop-color="#12304d"/><stop offset="1" stop-color="#0c2035"/></radialGradient>'
    +'<radialGradient id="'+id+'-dial" cx=".35" cy=".24" r=".80"><stop stop-color="#366785"/><stop offset="1" stop-color="#14304c"/></radialGradient>'
    +'<pattern id="'+id+'-grain" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M1 2H2 M6 6H7 M3 8H4" stroke="#8aafba" stroke-opacity=".12" stroke-width=".6"/></pattern>'
    +'<filter id="'+id+'-light" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="1.45"/></filter></defs>'
    +'<rect x="6" y="6" width="668" height="344" rx="22" fill="url(#'+id+'-brass)" stroke="#513f25" stroke-width="1.7"/>'
    +'<rect x="11" y="11" width="658" height="334" rx="18" fill="#987642" stroke="#f2cf82"/>'
    +'<rect x="15" y="15" width="650" height="326" rx="15" fill="url(#'+id+'-blue)" stroke="#213241" stroke-width="2"/>'
    +'<rect x="16" y="16" width="648" height="324" rx="14" fill="url(#'+id+'-grain)"/>'
    +[[16,16],[664,16],[16,340],[664,340]].map(([x,y]) =>
      '<circle cx="'+x+'" cy="'+y+'" r="5.6" fill="url(#'+id+'-brass)" stroke="#d5ab5b"/>'
      +line(x-2,y+2,x+2,y-2,'#78552f','stroke-width="1"')).join('');
}

function frequencyRows(layout, result) {
  const selected = new Set(result.active?.children.map(node=>node.id) || []);
  return '<rect x="'+leftTable+'" y="35" width="104" height="185" rx="8" fill="#11283e" fill-opacity=".62" stroke="#7792a3" stroke-opacity=".8"/>'
    +text(leftTable+11,60,'符号频数',emphasis)
    +line(leftTable+10,70,leftTable+94,70,'#708a9c','stroke-opacity=".6"')
    +symbols.map((symbol,i)=>{
      const y = 90 + i*26;
      return (selected.has(symbol)?'<rect x="'+(leftTable+4)+'" y="'+(y-18)+'" width="96" height="24" rx="3" fill="#71522d"/>':'')
        +text(leftTable+16,y,symbol,emphasis)
        +text(leftTable+87,y,layout.get(symbol).node.weight,end);
    }).join('');
}

function ledger(result) {
  const top=35;
  const wraps='<rect x="'+rightTable+'" y="'+top+'" width="155" height="286" rx="8" fill="#11283e" fill-opacity=".67" stroke="#7e96a6" stroke-opacity=".8"/>';
  const steps=result.merges.slice(0,result.finished+(result.active?1:0)).map((merged,i)=>{
    const y=89+i*30, highlighted=merged===result.active;
    const [a,b] = merged.children;
    const row = a.weight+' + '+b.weight+' → '+merged.weight;
    return (highlighted?'<rect x="'+(rightTable + 5)+'" y="'+(y-17)+'" width="145" height="25" rx="3" fill="#79562c"/>':'')
      +text(rightTable+11,y,row,highlighted?emphasis:'')
      +line(rightTable+10,y+8,rightTable+145,y+8,'#87a0ab','stroke-opacity=".24"');
  }).join('');
  const codeRows=result.codes.map((item,i)=> {
    const y=230+i*18;
    return text(rightTable+14,y,item.symbol,emphasis)+text(rightTable+137,y,item.bits,end+' font-family="monospace"');
  }).join('');
  return wraps+text(rightTable+11,61,'合并记录',emphasis)+steps
    +(result.codes.length?text(rightTable+11,210,'码表',emphasis)+codeRows:'');
}

function huffmanVisual(_parameters, result) {
  const id='huffman-'+(++visualInstance);
  const layout=diagramLayout(result.merges.at(-1));
  const complete = new Set(result.merges.slice(0,result.finished).map(merge=>merge.id));
  const current = new Set(result.active?.children.map(node=>node.id) || []);
  const all = Array.from(layout.values());
  const paths = all.flatMap(point => (point.node.children||[]).map((child,index)=>{
    const kind=complete.has(point.node.id)?'complete':point.node===result.active?'joining':'future';
    return edge(point,layout.get(child.id),index,kind,id,result.progress);
  })).join('');
  const nodes=all.map(point=>{
    const kind = point.node===result.active||current.has(point.node.id)?'joining':!point.node.children||complete.has(point.node.id)?'complete':'future';
    return dial(point,kind,id);
  }).join('');
  const note = result.active ? '正在合并 '+result.active.children.map(node=>node.weight).join(' 和 ')+'，得到 '+result.active.weight
    : '合并结束，平均码长 '+result.average.toFixed(4)+' 位';
  const count=Boolean(result.active)?'第 '+(result.finished+1)+' / '+result.merges.length+' 次合并':'四次合并完成';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 680 357" role="img" aria-label="霍夫曼树。'+note+'。">'
    +frame(id)+frequencyRows(layout,result)+ledger(result)+paths+nodes
    +text((treeLeft+treeRight)/2,333,count,middle+' '+emphasis)+'</svg>';
}

export const applicationCsVisuals = { huffmanBuild: huffmanVisual };
