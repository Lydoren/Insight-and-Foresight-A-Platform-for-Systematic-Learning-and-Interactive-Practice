import { astarTrace, readAstarInput } from '../labs/astar-reopening.js';

export const traceModes = {
  search: { title:'查找首个位置', label:'有序数组', extraLabel:'目标值', example:['1, 3, 3, 5, 8, 9','3'], course:'cs-algorithms', chapter:'binary-search', names:['顺序查找','二分找左边界'] },
  sort: { title:'稳定排序', label:'待排序数组', example:['6, 3, 3, 1, 7, 4',''], course:'cs-algorithms', chapter:'algorithms-sort',
    companionChapters:['cs-algorithm-design-divide-and-merge'], names:['插入排序','自底向上归并'] },
  path: { title:'图上选路', label:'无向边与权重', example:['A-B:9, B-E:6, A-C:2, C-D:2, D-E:3',''], course:'cs-graphs', chapter:'cs-graphs-5',
    companionChapters:['cs-graphs-2','cs-graph-algorithms-route-network-audit'], names:['广度优先 · 按边数','Dijkstra · 按总权重'] },
  knapsack: {title:'背包取舍', label:'物品重量:价值', extraLabel:'容量', example:['2:3, 3:4, 4:6, 5:7','8'],
    course:'cs-algorithm-design', chapter:'cs-algorithm-design-knapsack-table',
    companionChapters:['cs-algorithm-design-enumeration-baseline','cs-algorithm-design-rolling-capacity','cs-algorithm-design-verify-and-report'],
    names:['枚举选法','动态规划']},
  astar: { title:'A* 寻路：重新展开结点', label:'校园地图', extraLabel:'B 的余程估计 h(B)', example:['campus','4'],
    course:'cs-ai-foundations', chapter:'cs-ai-foundations-heuristic-search',
    companionChapters:['cs-ai-foundations-state-space'], names:['永久关闭','允许重开'] },
};
export const traceNodes=['A','B','C','D','E'];

export function firstStableTie(values) {
  const seen = new Map();
  for (const [index, value] of values.entries()) {
    if (seen.has(value)) return { value, first: seen.get(value), second: index };
    seen.set(value, index);
  }
  return null;
}

export function knapsackCell(previous, item, capacity) {
  const remaining = capacity - item.weight;
  const keep = previous[capacity];
  const take = remaining < 0 ? null : item.value + previous[remaining];
  const choice = take === null || take < keep ? 'keep' : take > keep ? 'take' : 'tie';
  return { remaining, keep, take, choice };
}

function tokens(source) {
  if(typeof source!=='string'||source.length>170) throw new RangeError('输入过长。');
  const trimmed=source.trim();
  if (/[,，]\s*[,，]|^[,，]|[,，]$/.test(trimmed)) throw new RangeError('分隔符之间需要一项内容。');
  return trimmed.split(/[,，\s]+/).filter(Boolean);
}
function integer(source,min,max) {
  if(typeof source!=='string'||! /^-?\d{1,3}$/.test(source)||Number(source)<min||Number(source)>max) throw new RangeError('请输入 '+min+' 到 '+max+' 的整数。');
  return Number(source);
}
export function readTraceInput(mode, input, extra='') {
  if(!Object.hasOwn(traceModes,mode)) throw new RangeError('请选择一种算法。');
  if(mode==='astar') return readAstarInput(input,extra);
  const parts=tokens(input);
  if(mode==='path') {
    if(!parts.length||parts.length>10) throw new RangeError('请输入 1 至 10 条边，例如 A-B:5。');
    const edges=parts.map(token=>{
      const match=/^([A-E])-([A-E]):(\d{1,2})$/i.exec(token);
      if(!match||match[1].toUpperCase()===match[2].toUpperCase()) throw new RangeError('边格式为 A-B:5，节点为 A 至 E，权重为 0 至 99。');
      const [a,b]=[match[1].toUpperCase(),match[2].toUpperCase()].sort();
      return {a,b,weight:Number(match[3])};
    });
    if(new Set(edges.map(e=>e.a+e.b)).size!==edges.length) throw new RangeError('同一条无向边只填写一次。');
    return {edges,input:edges.map(e=>e.a+'-'+e.b+':'+e.weight).join(', '),extra:''};
  }
  if(mode==='knapsack') {
    if(!parts.length||parts.length>6) throw new RangeError('请输入 1 至 6 件物品，例如 2:3 表示重量 2、价值 3。');
    const items=parts.map((item,index)=>{
      const m=/^(\d{1,2}):(\d{1,2})$/.exec(item);
      if(!m) throw new RangeError('每件物品写成「重量:价值」。');
      return {weight:integer(m[1],1,12),value:integer(m[2],0,99),index};
    });
    const capacity=integer(extra,0,12);
    return {items,capacity,input:items.map(v=>v.weight+':'+v.value).join(', '),extra:String(capacity)};
  }
  if(parts.length>12) throw new RangeError('最多输入 12 个整数。');
  if(mode==='sort'&&!parts.length) throw new RangeError('排序至少需要一个整数。');
  const values=parts.map(i=>integer(i,-99,99));
  if(mode==='search'&&values.some((value,i)=>i>0&&value<values[i-1])) throw new RangeError('二分查找需要非递减数组。请检查原始顺序。');
  const target=mode==='search'?integer(extra,-99,99):null;
  return {values,target,input:values.join(', '),extra:target===null?'':String(target)};
}

// [low, high) contains the indices still to inspect. When an equal element
// was found, high itself is the backup answer, outside that interval.
function excludedRanges(low, high, candidate, size) {
  if (low === high && candidate === null) return size ? [[0, size]] : [];
  const right = candidate === null ? high : high + 1;
  return [[0, low], [right, size]].filter(([from, to]) => from < to);
}

function searchTrace({ values, target }, binary) {
  const frames = [];
  const strategy = binary ? 'binary' : 'linear';
  let low = 0, high = values.length, reads = 0, candidate = null;
  function inspect(index) {
    const value = values[index];
    reads++;
    return { index, value, relation: value < target ? 'lt' : value === target ? 'eq' : 'gt' };
  }
  function emit(phase, message, read = null, answer = null) {
    const prior = frames.at(-1);
    const before = prior ? { low: prior.low, high: prior.high } : { low, high };
    const focus = read ? [read.index] : answer !== null && answer >= 0 ? [answer] : [];
    const result = answer === null ? null : answer < 0 ? '未找到' : '下标 ' + answer;
    frames.push({
      kind: 'array', strategy, phase, values, target, before, low, high, read, reads, candidate,
      excluded: excludedRanges(low, high, candidate, values.length),
      focus, message, result, answer, counts: [['比较次数', reads]],
    });
  }
  emit('start', values.length ? '先把整个数组作为候选区间。' : '数组为空，没有可读取的元素。');
  if (binary) {
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const read = inspect(mid);
      const prefix = '下标 ' + mid + ' 的值 ' + read.value;
      if (read.relation === 'lt') {
        low = mid + 1;
        emit('read', prefix + ' 小于 ' + target + '，排除它和左侧元素。', read);
      } else if (read.relation === 'eq') {
        candidate = mid;
        high = mid;
        emit('read', prefix + ' 等于目标，暂存这个下标，继续检查左侧。', read);
      } else {
        high = mid;
        emit('read', prefix + ' 大于 ' + target + '，排除它和右侧元素。', read);
      }
    }
    // Lower bound is an insertion position. A position equal to n must never
    // be dereferenced; otherwise the final equality test is one actual read.
    const check = low < values.length ? inspect(low) : null;
    const answer = check?.relation === 'eq' ? low : -1;
    const message = !check ? '左界等于数组长度，没有元素可核验，未找到。'
      : answer < 0 ? '核验下标 ' + low + '，读到 ' + check.value + '，与目标不等。'
      : '核验下标 ' + low + '，读到 ' + check.value + '，确认这是首个相等位置。';
    emit('finish', message, check, answer);
  } else {
    while (low < high) {
      const read = inspect(low);
      const prefix = '下标 ' + low + ' 的值 ' + read.value;
      if (read.relation === 'eq') {
        candidate = low;
        high = low;
        emit('read', prefix + ' 等于目标，前面都不相等，可以停止。', read);
      } else {
        low++;
        emit('read', prefix + ' 与目标不等，' + (low < high ? '继续顺序读取。' : '已读完整个数组。'), read);
      }
    }
    emit('finish', candidate === null ? '输入中找不到目标值。' : '首个相等元素在下标 ' + candidate + '。', null, candidate ?? -1);
  }
  return frames;
}

function sortTrace({values}, merge) {
  const list=values.map((value,index)=>({value,index}));
  let reads=0,writes=0;
  const frames=[];
  const emit=(message,focus=[],buffer,result=null)=>frames.push({kind:'array',values:list.slice(),focus,buffer:buffer?.slice(),message,result,counts:[['比较次数',reads],['写入次数',writes]]});
  emit('小标号是原来的位置。等值元素在结束时应保持原来的先后。');
  if(merge){
    for(let width=1;width<list.length;width*=2){
      for(let begin=0;begin<list.length;begin+=2*width){
        const mid=Math.min(begin+width,list.length),end=Math.min(mid+width,list.length);
        if(mid===end)continue;
        let left=begin,right=mid;
        const buffer=[];
        while(left<mid||right<end){
          if(left<mid&&right<end)reads++;
          const source=right>=end||(left<mid&&list[left].value<=list[right].value)?left++:right++;
          buffer.push(list[source]);
          writes++;
          emit('把 '+list[source].value+' 写入临时区。同值先取左段。',[source],buffer);
        }
        for(let i=0;i<buffer.length;i++)list[begin+i]=buffer[i];
        writes+=buffer.length;
        emit('把这段有序结果写回原数组。',Array.from({length:buffer.length},(_,i)=>begin+i));
      }
    }
  }else{
    for(let i=1;i<list.length;i++){
      let at=i;
      while(at>0){
        reads++;
        if(list[at-1].value<=list[at].value){
          emit('左边已不大于当前值，当前位置可以保留。',[at-1,at]);
          break;
        }
        [list[at-1],list[at]]=[list[at],list[at-1]];
        writes+=2;
        emit('左边较大，交换两项，让当前元素继续向左。',[at-1,at]);
        at--;
      }
    }
  }
  emit('排序完成。核对等值元素的小标号。',[],null,'排序完成');
  return frames;
}

function pathTrace({ edges }, weighted) {
  const source = 'A', target = 'E', strategy = weighted ? 'dijkstra' : 'bfs';
  const distances = { [source]: 0 }, previous = {}, settled = [], frontier = [source], frames = [];
  let inspected = 0;
  const byDistance = (a, b) => distances[a] - distances[b] || a.localeCompare(b);
  function emit(phase, message, { active = null, edge = null, edgeCheck = null, change = null,
    result = null, path = [], cost = null } = {}) {
    const prior = frames.at(-1);
    const before = {
      frontier: prior ? prior.frontier.slice() : [],
      distances: { ...prior?.distances },
      previous: { ...prior?.previous },
    };
    frames.push({
      kind: 'graph', strategy, phase, source, target, edges, active, edge, edgeCheck, change, before,
      settled: settled.slice(), frontier: frontier.slice(), distances: { ...distances }, previous: { ...previous },
      unit: weighted ? '权重' : '边数', message, result, path, cost,
      counts: [['展开节点', settled.length], ['扫描边次', inspected]],
    });
  }
  emit('start', '从 A 出发，目标为 E。' + (weighted ? '优先取总权重最小的节点，同权时按字母顺序。' : '按输入的边顺序发现邻居，先入先出。'));
  while (frontier.length) {
    const node = frontier.shift();
    settled.push(node);
    emit('expand', '展开 ' + node + '。', { active: node });
    if (node === target) {
      const path = [node];
      while (previous[path[0]]) path.unshift(previous[path[0]]);
      const cost = path.slice(1).reduce((sum, next, i) =>
        sum + edges.find(e => (e.a === next && e.b === path[i]) || (e.b === next && e.a === path[i])).weight, 0);
      const result = path.join(' → ') + '，' + (path.length - 1) + ' 条边，权重 ' + cost;
      emit('finish', '到达 E，沿来路回溯。', { active: node, result, path, cost });
      return frames;
    }
    for (const edge of edges.filter(e => e.a === node || e.b === node)) {
      const next = edge.a === node ? edge.b : edge.a;
      inspected++;
      const stepCost = weighted ? edge.weight : 1;
      const candidate = distances[node] + stepCost;
      const oldDistance = distances[next] ?? null;
      let change;
      if (settled.includes(next)) change = 'settled';
      else if (oldDistance === null) change = 'discover';
      else if (candidate < oldDistance) change = 'decrease';
      else change = candidate === oldDistance ? 'tie' : 'worse';
      const improved = change === 'discover' || change === 'decrease';
      const edgeCheck = { next, base: distances[node], stepCost, candidate, oldDistance, improved };
      if (improved) {
        distances[next] = candidate;
        previous[next] = node;
        if (change === 'discover') frontier.push(next);
        // Decrease an existing key in place. The emitted order is exactly the
        // order used for the next extraction, with no stale duplicate entries.
        if (weighted) frontier.sort(byDistance);
      }
      const notice = {
        discover: '首次发现，加入待展开队列。',
        decrease: '总权重更小，更新前驱并重新排序。',
        tie: '代价相同，沿用先前的路线。',
        settled: '该节点已展开，保留原记录。',
        worse: '新路线代价更高，保留原记录。',
      }[change];
      emit('edge', node + ' → ' + next + '，' + notice, { active: node, edge, edgeCheck, change });
    }
  }
  emit('finish', '待展开节点已用尽，A 与 E 不连通。', { result: '目标不可达' });
  return frames;
}

function knapsackTrace({items,capacity}, dynamic) {
  const frames=[];
  let checked=0,best=0,bestIndexes=[];
  const emit=(message, fields={}, result=null)=>frames.push({
    kind:dynamic?'dp':'subsets',items,capacity,best,bestIndexes:bestIndexes.slice(),message,result,...fields,
    counts:[[dynamic?'更新格数':'枚举选法',checked]],
  });
  if(dynamic){
    let dp=Array.from({length:capacity+1},()=>({value:0,indexes:[]}));
    emit('未取任何物品时，每个容量的最大价值都是 0。',{row:dp.map(v=>v.value),index:-1});
    for(const item of items){
      const previous=dp;
      const priorValues=previous.map(entry=>entry.value);
      dp=previous.map((entry,weight)=>{
        checked++;
        const cell=knapsackCell(priorValues,item,weight);
        return cell.choice==='take'?{value:cell.take,indexes:[...previous[cell.remaining].indexes,item.index]}:entry;
      });
      best=dp[capacity].value;
      bestIndexes=dp[capacity].indexes;
      emit('考虑物品 '+(item.index+1)+'。每格引用上一行，当前物品至多取一次。',{row:dp.map(v=>v.value),previous:previous.map(v=>v.value),index:item.index});
    }
  }else{
    emit('每件物品对应一个取或不取的选择。',{indices:[],weight:0,value:0});
    for(let code=0;code<2**items.length;code++){
      const subset=items.filter(item=>code&(1<<item.index));
      const weight=subset.reduce((sum,item)=>sum+item.weight,0), value=subset.reduce((sum,item)=>sum+item.value,0);
      const indices=subset.map(item=>item.index);
      checked++;
      if(weight<=capacity&&value>best){best=value;bestIndexes=indices;}
      emit(weight>capacity?'这组选法超出容量。':'这组重量在容量内，与已有最优值核对。',{indices,weight,value});
    }
  }
  const selected=items.filter(item=>bestIndexes.includes(item.index));
  const fields=dynamic?{row:frames.at(-1).row,previous:frames.at(-1).previous,index:items.length-1}:{indices:bestIndexes,weight:selected.reduce((sum,item)=>sum+item.weight,0),value:best};
  emit('扫描结束。容量 '+capacity+' 的最大价值是 '+best+'。',fields,'最大价值 '+best);
  return frames;
}

export function algorithmTraces(mode, input) {
  const run={search:searchTrace,sort:sortTrace,path:pathTrace,knapsack:knapsackTrace,astar:astarTrace}[mode];
  if(typeof run!=='function'||!Object.hasOwn(traceModes,mode))throw new RangeError('未知算法实验');
  return [run(input,false),run(input,true)];
}
export function traceLink(mode,input,step,inspectedCapacity) {
  const data = [input.input,input.extra,step];
  if(mode==='knapsack'&&Number.isInteger(inspectedCapacity)&&inspectedCapacity>=0&&inspectedCapacity<=input.capacity&&inspectedCapacity!==input.capacity) data.push(inspectedCapacity);
  return '#/algorithm-workbench/'+mode+'/'+encodeURIComponent(JSON.stringify(data));
}
export function readTraceLink(mode,token) {
  if(typeof token!=='string'||token.length>900)return null;
  try{
    const data=JSON.parse(decodeURIComponent(token));
    if(!Array.isArray(data)||data.length<3||data.length>4||typeof data[0]!=='string'||typeof data[1]!=='string'||!Number.isInteger(data[2])||data[2]<0||data[2]>300)return null;
    const input=readTraceInput(mode,data[0],data[1]);
    const record={input,step:data[2]};
    if(data.length===4){
      if(mode!=='knapsack'||!Number.isInteger(data[3])||data[3]<0||data[3]>input.capacity)return null;
      record.inspectedCapacity=data[3];
    }
    return record;
  }catch{return null;}
}
