const maxSymbols = 10;
const maxSample = 160;
const maxBits = maxSample*(maxSymbols-1);

export const huffmanPresets = Object.freeze([
  {id:'classic',label:'五符号例题',mode:'frequency',raw:'A:5\nB:9\nC:12\nD:13\nE:16'},
  {id:'ties',label:'相同频数',mode:'text',raw:'ABCDDCBA'},
  {id:'unicode',label:'中文与空格',mode:'text',raw:'拾迹 拾迹 看树'},
  {id:'single',label:'单一符号',mode:'text',raw:'AAAAAA'},
].map(Object.freeze));

const byCodePoint = (a,b) => a.symbol.codePointAt(0)-b.symbol.codePointAt(0);
const codePointIsValid = value => {
  const id = value.codePointAt(0);
  return id<0xd800 || id>0xdfff;
};

export function huffmanSymbolLabel(value) {
  if (value===' ') return '空格';
  if (value==='\n') return '换行';
  if (value==='\t') return '制表';
  if (/[\p{White_Space}\p{Cc}\p{Cf}]/u.test(value)) {
    return 'U+'+value.codePointAt(0).toString(16).toUpperCase().padStart(4,'0');
  }
  return value;
}

export function readHuffmanInput(mode,raw) {
  if (typeof raw!=='string' || raw.length>maxSample*4+20) return {error:'输入超过实验可处理的长度。'};
  if (mode==='frequency') {
    const parts=raw.trim().split(/\s*[,，、;；\n]\s*/u);
    if (parts.length>maxSymbols) return {error:'频数表最多容纳 10 种不同符号。'};
    const rows=[],seen=new Set();
    for (const part of parts) {
      const item=/^([^\s:=＝：])\s*[:=＝：]\s*([1-9]\d{0,2})$/u.exec(part);
      if (!item || !codePointIsValid(item[1]) || Number(item[2])>maxSample) {
        return {error:'请按“符号:次数”逐行填写，例如 A:5。次数须为 1 至 160 的整数。'};
      }
      const [,symbol,weight]=item;
      if (seen.has(symbol)) return {error:'频数表中的符号不能重复。'};
      seen.add(symbol);
      rows.push({symbol,weight:Number(weight)});
    }
    if (rows.reduce((sum,{weight})=>sum+weight,0)>maxSample) return {error:'所有符号的次数合计最多为 160。'};
    rows.sort(byCodePoint);
    return {mode,raw:rows.map(({symbol,weight})=>symbol+':'+weight).join('\n'),rows,
      sample:rows.map(({symbol,weight})=>symbol.repeat(weight)).join('')};
  }
  if (mode!=='text') return {error:'请选择文本或频数表。'};
  const text=Array.from(raw);
  if (!text.length || text.length>maxSample || !text.every(codePointIsValid)) {
    return {error:'请输入 1 至 160 个有效字符。空格也会计入。'};
  }
  const frequencies=new Map();
  for (const symbol of text) frequencies.set(symbol,(frequencies.get(symbol)??0)+1);
  if (frequencies.size>maxSymbols) return {error:'请将不同符号的种类缩减至 10 种以内。'};
  const rows=Array.from(frequencies,([symbol,weight])=>({symbol,weight})).sort(byCodePoint);
  return {mode,raw,rows,sample:raw};
}

function collectCodes(node,bits='') {
  if (!node.children) return [{symbol:node.id,bits:bits||'0',weight:node.weight}];
  const [left,right]=node.children;
  return [...collectCodes(left,bits+'0'),...collectCodes(right,bits+'1')];
}

// Inputs are unique symbols with positive integer weights. Ties use the lowest leaf code point.
export function buildHuffmanTree(rows) {
  const sorted=[...rows].sort(byCodePoint);
  const priority=(a,b)=>a.weight-b.weight || a.order-b.order;
  let queue=sorted.map(({symbol:id,weight},order)=>({id,weight,order})).sort(priority);
  const snapshots=[queue],merges=[],accumulated=[0];
  while (queue.length>1) {
    const [left,right,...remainder]=queue;
    const branch={id:'M'+(merges.length+1),weight:left.weight+right.weight,
      order:Math.min(left.order,right.order),children:[left,right]};
    merges.push(branch);
    accumulated.push(accumulated.at(-1)+branch.weight);
    queue=[...remainder,branch].sort(priority);
    snapshots.push(queue);
  }
  const tree=queue[0];
  const codes=collectCodes(tree).sort(byCodePoint);
  const total=tree.weight;
  const fixedWidth=Math.max(1,Math.ceil(Math.log2(codes.length)));
  const entropy=-sorted.reduce((sum,{weight})=>sum+weight/total*Math.log2(weight/total),0);
  return {tree,merges,snapshots,accumulated,codes,total,fixedWidth,entropy,
    payloadBits:codes.reduce((sum,{bits,weight})=>sum+bits.length*weight,0),
    fixedBits:fixedWidth*total};
}

export function traceHuffmanMerges(plan) {
  const frames=[{phase:'ready',finished:0,forest:plan.snapshots[0],merge:null}];
  for (const [i,merge] of plan.merges.entries()) {
    frames.push({phase:'select',finished:i,forest:plan.snapshots[i],merge},
      {phase:'merge',finished:i+1,forest:plan.snapshots[i+1],merge});
  }
  return frames;
}

export function encodeHuffman(plan,text) {
  const dictionary=new Map(plan.codes.map(({symbol,bits})=>[symbol,bits]));
  const chunks=[];
  for (const symbol of text) {
    const bits=dictionary.get(symbol);
    if (bits===undefined) return {error:'当前码表没有符号 '+huffmanSymbolLabel(symbol)+'。'};
    chunks.push({symbol,bits});
  }
  return {bits:chunks.map(chunk=>chunk.bits).join(''),chunks};
}

export function decodeHuffman(plan,raw) {
  if (typeof raw!=='string' || raw.length>maxBits*2) return {error:'位流长度超出实验范围。',text:'',chunks:[],tail:''};
  const bits=raw.replace(/\s+/gu,'');
  if (!/^[01]*$/u.test(bits) || bits.length>maxBits) return {error:'位流只接受 0、1 与分隔空白。',text:'',chunks:[],tail:''};
  const chunks=[];
  let text='',tail='',node=plan.tree,error='';
  for (const bit of bits) {
    tail+=bit;
    if (node.children) node=node.children[Number(bit)];
    else if (bit==='1') { error='单一符号的码字为 0，遇到了无法译码的 1。'; break; }
    if (node.children) continue;
    chunks.push({symbol:node.id,bits:tail});
    text+=node.id;
    tail='';
    node=plan.tree;
  }
  if (!error && tail) error='位流停在内部节点，最后一个码字还差几位。';
  return {text,chunks,tail,error};
}

export function huffmanBitPath(tree,bits) {
  const nodes=[tree.id];
  let node=tree;
  for (const bit of bits) {
    if (!node.children) break;
    node=node.children[Number(bit)];
    nodes.push(node.id);
  }
  return nodes;
}

function replayToken(mode,raw) {
  const bytes=new TextEncoder().encode(raw);
  const ascii=Array.from(bytes,byte=>String.fromCharCode(byte)).join('');
  return (mode==='text'?'v1.t.':'v1.f.')+btoa(ascii).replaceAll('+','-').replaceAll('/','_').replace(/=+$/u,'');
}

export function huffmanReplayHref(data,step) {
  return '#/experiments/huffmanBuild/replay/'+replayToken(data.mode,data.raw)+'/'+step;
}

export function readHuffmanReplay(token) {
  if (typeof token!=='string' || token.length>950 || !/^v1\.[tf]\.[a-z0-9_-]+$/iu.test(token)) return null;
  const mode=token[3]==='t'?'text':'frequency';
  try {
    const ascii=atob(token.slice(5).replaceAll('-','+').replaceAll('_','/'));
    const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(ascii,char=>char.charCodeAt(0)));
    const data=readHuffmanInput(mode,raw);
    return !data.error && replayToken(mode,data.raw)===token ? {mode,raw} : null;
  } catch {
    return null;
  }
}
