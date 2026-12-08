import {benchScene,benchText} from './bench-scene.js';

// Original, deterministic insertion traces. Heights count edges; null has -1.
const inputs={ll:[30,20],rr:[10,20],lr:[30,10],rl:[10,30],middle:[40,20,50,10,30],ascending:[1,2,3,4,5,6]};
const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
const height=node=>node?.height??-1;
const update=node=>{node.height=1+Math.max(height(node.left),height(node.right));return node;};
const balance=node=>height(node.left)-height(node.right);
const keysOf=node=>node?[...keysOf(node.left),node.key,...keysOf(node.right)]:[];
const clone=node=>node?{key:node.key,height:node.height,left:clone(node.left),right:clone(node.right)}:null;
function rotate(node,direction){
  const left=direction==='left',next=left?node.right:node.left,middle=left?next.left:next.right;
  if(left){node.right=middle;next.left=node;}else{node.left=middle;next.right=node;}
  update(node);update(next);return next;
}
function seedInsert(node,key,avl=true){
  if(!node)return {key,height:0,left:null,right:null};
  if(key===node.key)return node;
  if(key<node.key)node.left=seedInsert(node.left,key,avl);else node.right=seedInsert(node.right,key,avl);
  update(node);if(!avl)return node;
  if(balance(node)>1){if(balance(node.left)<0)node.left=rotate(node.left,'left');return rotate(node,'right');}
  if(balance(node)<-1){if(balance(node.right)>0)node.right=rotate(node.right,'right');return rotate(node,'left');}
  return node;
}
function inspect(node,low=-Infinity,high=Infinity){
  if(!node)return {height:-1,maxBalance:0,ordered:true,cacheCorrect:true,count:0};
  const left=inspect(node.left,low,node.key),right=inspect(node.right,node.key,high),actual=1+Math.max(left.height,right.height);
  return {height:actual,maxBalance:Math.max(Math.abs(left.height-right.height),left.maxBalance,right.maxBalance),
    ordered:left.ordered&&right.ordered&&node.key>low&&node.key<high,
    cacheCorrect:left.cacheCorrect&&right.cacheCorrect&&node.height===actual,count:1+left.count+right.count};
}

export const definitions={
  avlRotation:{
    subject:'cs',label:'AVL插入与旋转',courseId:'cs-trees',chapterId:'cs-trees-2',instrument:true,frameInterval:900,
    fields:[['key','新插入的键',1,70,1,20,'']],
    select:['scenario','初始插入序列',[
      ['lr','30 → 10'],['ll','30 → 20'],['rr','10 → 20'],['rl','10 → 30'],
      ['middle','40 → 20 → 50 → 10 → 30'],['ascending','1 → 2 → 3 → 4 → 5 → 6'],
    ],'lr'],
    presets:[['LL单旋',{scenario:'ll',key:10}],['RR单旋',{scenario:'rr',key:30}],
      ['LR双旋',{scenario:'lr',key:20}],['RL双旋',{scenario:'rl',key:20}],
      ['保住中间子树',{scenario:'middle',key:5}],['顺序插入对照',{scenario:'ascending',key:7}]],
    metrics:[['height','当前实际树高',''],['plainHeight','普通BST树高',''],['rotations','本次基本旋转','次'],['maxBalance','最大 |BF|','']],
    intro:'跟随新键查找位置、更新高度，再观察每一次单旋怎样连接子树。',
    formula:'h(空树)=−1；h(v)=1+max(h(left),h(right))；BF=h(left)−h(right)。先更新旧根，再更新新根。',
    assumption:'初始序列先分别构成AVL与普通BST，初始化旋转不计入本次读数。新键为1—70的整数；已有键不重复插入。本实验展示一次插入的比较、回溯和旋转，不模拟删除或数据库索引。图中h为缓存高度，BF按当前实际子树计算；回溯期间缓存可能暂未更新。',
    guide:'先用LR预设预测两次旋转方向，再单步核对。用“保住中间子树”跟踪键30最终接到哪里；把新键改成已有值，检查节点数不增加。顺序插入对照同时显示普通BST的高度。',
    sources:[{title:'MIT 6.006 · AVL Trees, Recitation 4',url:'https://courses.csail.mit.edu/6.006/spring11/rec/rec04.pdf'}],
  },
};

function traceInsertion(root,plain,key,startText){
  let rotations=0,comparisons=0,inserted=false,duplicate=false;
  const timeline=[],path=[],rotationLog=[];
  const emit=(phase,explanation,active=[],rotation=null)=>timeline.push({phase,explanation,active:[...active],rotation,
    tree:clone(root),plainTree:clone(plain),rotations,comparisons,inserted,duplicate,path:path.slice(),rotationLog:rotationLog.map(r=>({...r,middle:r.middle.slice()}))});
  const replace=(parent,side,node)=>{if(parent)parent[side]=node;else root=node;};
  const pivot=(node,parent,side,direction)=>{
    const promoted=direction==='left'?node.right:node.left,middle=keysOf(direction==='left'?promoted.left:promoted.right);
    const oldRoot=node.key,newRoot=promoted.key,before=clone(root),beforeHeight=node.height;
    const next=rotate(node,direction);replace(parent,side,next);rotations++;
    const rotation={direction,pivot:oldRoot,newRoot,middle,oldHeight:beforeHeight,demotedHeight:node.height,promotedHeight:next.height,before};
    rotationLog.push({direction,pivot:oldRoot,newRoot,middle});
    emit('rotate',`${direction==='left'?'左':'右'}旋${oldRoot}：${newRoot}成为子树新根；先把${oldRoot}的高度更新为${node.height}，再把${newRoot}更新为${next.height}。`+(middle.length?`中间子树[${middle.join(',')}]接到旧根的${direction==='left'?'右':'左'}侧。`:'中间子树为空。'),[oldRoot,newRoot,...middle],rotation);
    return next;
  };
  function insert(node,parent=null,side=null){
    if(!node){
      const leaf={key,height:0,left:null,right:null};replace(parent,side,leaf);plain=seedInsert(plain,key,false);inserted=true;
      emit('insert',`在空位置插入${key}，新叶高度为0；祖先的缓存高度要沿返回路径逐个更新。`,[key]);return leaf;
    }
    comparisons++;path.push(node.key);
    emit('compare',`比较${key}与${node.key}：`+(key===node.key?'键已存在，不新建节点。':key<node.key?'进入左子树。':'进入右子树。'),[node.key]);
    if(key===node.key){duplicate=true;emit('duplicate',`键${key}已存在，键集合保持不变，也不需要旋转。`,[node.key]);return node;}
    const child=key<node.key?'left':'right';insert(node[child],node,child);
    if(duplicate)return node;
    const previous=node.height;update(node);
    emit('height',`回溯到${node.key}：h由${previous}更新为${node.height}，左右缓存高度为${height(node.left)}与${height(node.right)}，BF=${balance(node)}。`,[node.key]);
    if(balance(node)>1){
      const double=balance(node.left)<0;
      emit('imbalance',`${node.key}左侧过高，${double?'左孩子向右偏，是LR：先左旋左孩子，再右旋当前根。':'是LL：对当前根右旋。'}`,[node.key,node.left.key]);
      if(double)pivot(node.left,node,'left','left');
      return pivot(node,parent,side,'right');
    }
    if(balance(node)<-1){
      const double=balance(node.right)>0;
      emit('imbalance',`${node.key}右侧过高，${double?'右孩子向左偏，是RL：先右旋右孩子，再左旋当前根。':'是RR：对当前根左旋。'}`,[node.key,node.right.key]);
      if(double)pivot(node.right,node,'right','right');
      return pivot(node,parent,side,'left');
    }
    return node;
  }
  emit('start',startText);
  insert(root);
  emit('complete',duplicate?`完成：${key}已存在，仍为${keysOf(root).length}个节点，本次不做旋转。`:`完成：中序[${keysOf(root).join(',')}]保留全部键；本次${rotations}次基本旋转，所有缓存高度与实际高度一致。`);
  return {root,plain,timeline};
}

function frameStats(current,input,key){
  const stats=inspect(current.tree),ordinary=inspect(current.plainTree),inorder=keysOf(current.tree);
  const expected=[...new Set(input.concat(current.inserted?[key]:[]))].sort((a,b)=>a-b);
  return {stats,ordinary,inorder,expected};
}

export function avlRotation(parameters={},progress=0){
  const scenario=Object.hasOwn(inputs,parameters.scenario)?parameters.scenario:'lr';
  const key=Math.round(bounded(parameters.key,1,70,20)),input=inputs[scenario].slice();
  let root=null,plain=null;for(const value of input){root=seedInsert(root,value);plain=seedInsert(plain,value,false);}
  const {timeline}=traceInsertion(root,plain,key,`初始序列[${input.join(',')}]已构成合法AVL树。准备插入${key}；先预测查找路径和是否需要旋转。`);
  const totalSteps=timeline.length-1,step=Math.round(bounded(progress,0,totalSteps,0)),current=timeline[step];
  const {stats,ordinary,inorder,expected}=frameStats(current,input,key);
  const checks=[
    {label:'整个子树保持左小右大',actual:Number(stats.ordered),expected:1,pass:stats.ordered},
    {label:'键集合未丢失或重复',actual:inorder.join(','),expected:expected.join(','),pass:inorder.join(',')===expected.join(',')},
  ];
  if(current.phase==='complete')checks.push(
    {label:'所有节点的 |BF| ≤ 1',actual:stats.maxBalance,expected:'≤ 1',pass:stats.maxBalance<=1},
    {label:'缓存高度与独立重算一致',actual:Number(stats.cacheCorrect),expected:1,pass:stats.cacheCorrect},
  );
  return {...current,scenario,key,input,step,totalSteps,inorder,height:stats.height,plainHeight:ordinary.height,
    maxBalance:stats.maxBalance,cacheCorrect:stats.cacheCorrect,nodeCount:stats.count,rootKey:current.tree.key,checks};
}

export const avlPresets = Object.freeze(definitions.avlRotation.presets.map(([label,{scenario,key}]) =>
  Object.freeze({ id:scenario,label,keys:Object.freeze([...inputs[scenario],key]) })));
export const avlInitialKeys = avlPresets.find(({id})=>id==='lr').keys;
const maxKeys = 10;

export function parseAvlSequence(text) {
  if (typeof text !== 'string' || text.length > 120) return { error:'请输入最多 10 个整数。' };
  const values = text.normalize('NFKC').replaceAll('−','-').trim().split(/\s*[,、]\s*|\s+/u);
  if (values.length > maxKeys) return { error:'最多可以输入 10 个键。' };
  if (values.some(value=>!/^[+-]?\d{1,3}$/u.test(value))) {
    return { error:'请输入 −999 到 999 的整数，键之间用逗号或空格分隔，例如 30, 10, 20。' };
  }
  return { keys:values.map(value=>Number(value)||0) };
}

export function avlReplayHref(keys,step) {
  return '#/experiments/avlRotation/replay/v1.' + keys.join('_') + '/' + step;
}

export function readAvlReplay(token) {
  if (typeof token !== 'string' || !/^v1\.-?\d{1,3}(?:_-?\d{1,3}){0,9}$/u.test(token)) return null;
  const {keys} = parseAvlSequence(token.slice(3).replaceAll('_',','));
  return token === 'v1.'+keys.join('_') ? {keys} : null;
}

export function traceAvlSequence(keys) {
  if (!Array.isArray(keys) || !keys.length || keys.length > maxKeys
      || keys.some(key=>!Number.isInteger(key)||Math.abs(key)>999)) return null;
  const frames=[],operations=[];
  let root=null,plain=null,totalRotations=0;
  for (const [index,key] of keys.entries()) {
    const operation = { key,start:frames.length };
    const attempt = traceInsertion(root,plain,key,
      index === 0 ? `树是空的。准备插入第一个键 ${key}。` : `准备插入键 ${key}。先预测查找位置与旋转类型。`);
    const previousInput = keys.slice(0,index);
    for (const current of attempt.timeline) {
      const {stats,ordinary,inorder,expected}=frameStats(current,previousInput,key);
      frames.push({
        ...current,key,index,step:frames.length,inorder,height:stats.height,plainHeight:ordinary.height,
        nodeCount:stats.count,totalRotations:totalRotations+current.rotations,
        ordered:stats.ordered,expected,keysPreserved:inorder.join(',')===expected.join(','),
        maxBalance:stats.maxBalance,cacheCorrect:stats.cacheCorrect,
      });
    }
    const final = frames.at(-1);
    const directions = final.rotationLog.map(({direction})=>direction);
    operation.rotationCase = directions.length===0 ? 'none'
      : directions.length===1 ? (directions[0]==='right'?'LL':'RR')
      : directions[0]==='left'?'LR':'RL';
    operation.end = final.step;
    operations.push(operation);
    root = attempt.root;
    plain = attempt.plain;
    totalRotations = final.totalRotations;
  }
  return {keys:[...keys],frames,operations};
}

// Recompute actual heights once for the node readouts; the cached value may be stale.
export function avlNodeReadings(tree) {
  const readings = new Map();
  function visit(node) {
    if (!node) return -1;
    const left=visit(node.left),right=visit(node.right),actual=1+Math.max(left,right);
    readings.set(node.key,{ key:node.key, cached:node.height, actual, left, right, bf:left-right });
    return actual;
  }
  visit(tree);
  return readings;
}

function positions(tree){
  const ordered=keysOf(tree),gap=ordered.length<=3?118:Math.min(64,360/(ordered.length-1));
  const start=558-gap*(ordered.length-1)/2,depthGap=inspect(tree).height<=2?78:56,nodes=[];
  function walk(node,depth=0){
    if(!node)return;
    nodes.push({node,x:start+ordered.indexOf(node.key)*gap,y:138+depth*depthGap});
    walk(node.left,depth+1);walk(node.right,depth+1);
  }
  walk(tree);return nodes;
}
export const avlPhaseNames={start:'预测插入位置',compare:'沿搜索路径比较',insert:'接入新叶',height:'向上更新高度',imbalance:'检查失衡方向',rotate:'连接旋转后的子树',duplicate:'已有键保持不变',complete:'核对整棵树'};
let sceneSerial=0;
function avlScene(_parameters,r){
  const nodes=positions(r.tree),lookup=new Map(nodes.map(node=>[node.node.key,node])),radius=nodes.length<=3?26:19;
  const id='avl-bench-'+(++sceneSerial),marker=id+'-arrow',rotationMarker=id+'-turn';
  const defs=`<defs><radialGradient id="${id}-node" cx=".3" cy=".2" r=".85"><stop stop-color="#f4f9fc"/><stop offset="1" stop-color="#bfd2df"/></radialGradient><marker id="${marker}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#607f93"/></marker><marker id="${rotationMarker}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#af813e"/></marker></defs>`;
  const edges=nodes.flatMap(parent=>[parent.node.left,parent.node.right].filter(Boolean).map(child=>{
    const point=lookup.get(child.key),dx=point.x-parent.x,dy=point.y-parent.y,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
    const active=['compare','insert','height','imbalance'].includes(r.phase)
      &&r.path.some((key,index)=>key===parent.node.key&&r.path[index+1]===child.key);
    return `<line x1="${parent.x+ux*radius}" y1="${parent.y+uy*radius}" x2="${point.x-ux*(radius+3)}" y2="${point.y-uy*(radius+3)}" stroke="${active?'#b18a4a':'#69869a'}" stroke-width="${active?3:2}" marker-end="url(#${marker})"/>`;
  })).join('');
  let turn='';
  if(r.rotation){
    const before=positions(r.rotation.before).find(node=>node.node.key===r.rotation.pivot),after=lookup.get(r.rotation.newRoot);
    turn=`<path d="M${before.x} ${before.y-radius-7} Q${(before.x+after.x)/2} ${Math.min(before.y,after.y)-65} ${after.x} ${after.y-radius-7}" fill="none" stroke="#af813e" stroke-width="2.5" stroke-dasharray="5 4" marker-end="url(#${rotationMarker})"/>`;
  }
  const circles=nodes.map(({node,x,y})=>{
    const actual=inspect(node),bf=inspect(node.left).height-inspect(node.right).height,stale=actual.height!==node.height;
    const active=r.active.includes(node.key),middle=r.rotation?.middle.includes(node.key),unbalanced=Math.abs(bf)>1;
    return `<g data-avl-key="${node.key}"><circle cx="${x}" cy="${y}" r="${radius}" fill="${unbalanced?'#f4e1c6':'url(#'+id+'-node)'}" stroke="${middle?'#a27c37':active?'#2d6085':'#526f82'}" stroke-width="${active?3:2}"/>`
      +benchText(x,y+7,node.key,`text-anchor="middle" font-size="${nodes.length<=3?23:18}" font-weight="650"`)
      +benchText(x,y+radius+20,'h'+node.height+(stale?'*':'')+' / '+(bf>0?'+':'')+bf,`text-anchor="middle" font-size="14" fill="${stale||unbalanced?'#965f2e':'#426278'}"`)
      +'</g>';
  }).join('');
  const path=r.path.length?r.path.join(' → '):'尚未比较';
  const action=r.rotation?(r.rotation.direction==='left'?'左旋':'右旋')+r.rotation.pivot+' → 新根'+r.rotation.newRoot
    :r.phase==='complete'?'全部节点已核对':r.phase==='duplicate'?'不增加节点，不旋转':'h为缓存高度，*表示等待回溯';
  const caption=r.rotation?.middle.length?'中间子树 ['+r.rotation.middle.join(',')+'] 接回旧根'+(r.rotation.direction==='left'?'右侧':'左侧'):'高度按边数计算；空树为 −1';
  const drawing=defs+benchText(342,46,avlPhaseNames[r.phase],'font-size="21" font-weight="600"')
    +benchText(342,78,'插入 '+r.key+'  ·  路径 '+path,'font-size="14" fill="#5b7280"')
    +benchText(773,78,'节点：h / BF','font-size="13" text-anchor="end" fill="#5b7280"')
    +edges+turn+circles
    +`<line x1="342" y1="351" x2="773" y2="351" stroke="#d2d8d7"/>`
    +benchText(342,377,action,'font-size="17" font-weight="600" fill="#335f80"')
    +benchText(342,403,'AVL高 '+r.height+'  /  普通BST高 '+r.plainHeight+'  ·  本次旋转 '+r.rotations,'font-size="15" fill="#526a75"')
    +benchText(342,429,caption,'font-size="14" fill="#687972"');
  const label=`AVL插入第${r.step}/${r.totalSteps}步，${avlPhaseNames[r.phase]}，新键${r.key}，根${r.rootKey}，实际树高${r.height}，普通BST高${r.plainHeight}，本次旋转${r.rotations}。中序${r.inorder.join('、')}。${r.explanation}`;
  return benchScene('avlRotation',{label,kicker:'当前根键',value:String(r.rootKey),detail:'第 '+r.step+' / '+r.totalSteps+' 步',drawing});
}

export const models={avlRotation};
export const visuals={avlRotation:avlScene};
