// Models shared by the experiment views and the computing showcase.
export const textSamples = {
  mixed: 'A汉😀',
  accent: 'ée\u0301',
  ascii: 'cat.txt',
};

export const textBytesDefinition = {
  subject:'cs', label:'文本怎样变成字节',
  courseId:'cs-information-coding', chapterId:'cs-information-coding-symbols-and-bits', instrument:true,
  intro:'逐个码点写入 UTF-8 字节，观察同样长度的文字占用多少空间。',
  fields:[],
  select:['sample','示例文字',[['mixed','A、汉、😀'],['accent','é 与 e + 组合重音'],['ascii','cat.txt']],'mixed'],
  presets:[['混合文字',{sample:'mixed'}],['对比重音',{sample:'accent'}],['文件名',{sample:'ascii'}]],
  metrics:[['count','已编码码点','个'],['byteCount','已写入','字节'],['currentWidth','当前码点占用','字节']],
  formula:'UTF-8 把每个 Unicode 标量写成 1 至 4 个字节。连续字节依次存放。',
  assumption:'示例保持原始码点顺序，不自动做 Unicode 规范化，不写入字节顺序标记。“é”也可以由 e 后接组合重音呈现，字形相近时字节仍可能不同。',
  guide:'先预测 A、汉、😀 各占几个字节。再切换重音示例，比较两个相近字形的编码并检查还原。',
  frameInterval:720,
};

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal:true });

export function toHex(value, width=2) {
  return value.toString(16).toUpperCase().padStart(width, '0');
}

function clampFrame(frame, total) {
  return Number.isFinite(frame) ? Math.min(total, Math.max(0, Math.round(frame))) : 0;
}

export function textBytes(parameters={}, frame=0) {
  const key=Object.hasOwn(textSamples,parameters.sample) ? parameters.sample : 'mixed';
  const text=textSamples[key];
  const scalars=Array.from(text);
  const step=clampFrame(frame,scalars.length);
  const groups=[];
  const bytes=[];
  for(const [position, character] of scalars.entries()) {
    if(position>=step) break;
    const encoded=Array.from(encoder.encode(character));
    groups.push({character,codePoint:character.codePointAt(0),start:bytes.length,bytes:encoded});
    bytes.push(...encoded);
  }
  const active=groups.at(-1)??null;
  const completed=step===scalars.length;
  const roundTrip=completed ? decoder.decode(Uint8Array.from(bytes))===text : null;
  const explanation=active
    ? (active.character==='\u0301'?'组合重音':active.character)+' 的码点是 U+'+toHex(active.codePoint,4)+'。写入 '
      + active.bytes.map(byte=>toHex(byte)).join(' ')+'，本批次累计 '+bytes.length+' 字节。'
    : '先读示例文字。前进一步，写入第一个 Unicode 码点的 UTF-8 字节。';
  return {
    text,scalars,groups,active,bytes,step,totalSteps:scalars.length,count:groups.length,byteCount:bytes.length,
    currentWidth:active?.bytes.length??null,roundTrip,
    checks:completed?[{label:'按原编码解码',pass:roundTrip,actual:decoder.decode(Uint8Array.from(bytes)),expected:text}]:[],
    explanation,
  };
}

export const addressWorkloads={
  sequential:[0,1,2,3,4,5,6,7],
  reuse:[4,5,4,5,4,5,4,5],
  stride:[0,16,0,16,0,16,0,16],
};

export const cacheAddressDefinition = {
  subject:'cs', label:'地址如何找到缓存',
  courseId:'cs-memory', chapterId:'cs-memory-4', instrument:true,
  intro:'拆开读地址的标签、行索引和偏移，逐步观察缓存命中和替换。',
  fields:[['linePower','行内偏移位数',1,3,1,2,'位']],
  select:['workload','访问顺序',[['sequential','读取相邻地址'],['reuse','重复访问 4 和 5'],['stride','交替读取 0 和 16']],'sequential'],
  presets:[['四字节行冲突',{linePower:2,workload:'stride'}],['八字节行对照',{linePower:3,workload:'stride'}]],
  metrics:[['hits','命中','次'],['misses','未命中','次'],['hitRate','命中率','%'],['lineBytes','每行容量','字节']],
  formula:'块号 = ⌊地址 ÷ 每行字节⌋。行索引 = 块号 mod 4。标签 = ⌊块号 ÷ 4⌋。偏移 = 地址 mod 每行字节。',
  assumption:'固定 4 行，初始为空。每行字节数随偏移位数改变。模型只读，不计算写回、替换耗时或多级缓存。',
  guide:'交替访问地址 0 和 16。先用四字节行，解释为何两块不断替换。再改成八字节行，核对它们对应的行。',
  frameInterval:660,
};
const rowCount=4;
const cacheLineSizes=[2,4,8];

function readAddresses(sequence, lineBytes, step) {
  const rows=Array(rowCount).fill(null);
  const history=[];
  for (const address of sequence.slice(0,step)) {
    const block=Math.floor(address/lineBytes);
    const row=block%rowCount;
    const offset=address%lineBytes;
    const tag=Math.floor(block/rowCount);
    const previous=rows[row];
    const hit=previous?.tag===tag;
    const outcome=hit?'hit':previous===null?'fill':'replace';
    rows[row]={tag,start:block*lineBytes};
    history.push({address,row,offset,tag,start:rows[row].start,hit,outcome});
  }
  return {rows,history};
}

export function directCacheTrace(input) {
  const { lineBytes, addresses } = input ?? {};
  if (!cacheLineSizes.includes(lineBytes) || !Array.isArray(addresses) || addresses.length > 64) return null;
  const sequence = Array.from(addresses, address => Object.is(address, -0) ? 0 : address);
  if (sequence.some(address => !Number.isInteger(address) || address < 0 || address > 63)) return null;
  const { rows, history } = readAddresses(sequence, lineBytes, sequence.length);
  const hits = history.filter(entry => entry.hit).length;
  return {
    accesses: history.map(({ tag, row, offset, outcome }) => ({ tag, row, offset, outcome })),
    rows: rows.map(record => record?.tag ?? null),
    hits,
    misses: history.length - hits,
  };
}

export function cacheAddress(parameters={}, frame=0) {
  const key=Object.hasOwn(addressWorkloads,parameters.workload)?parameters.workload:'sequential';
  const addresses=addressWorkloads[key];
  const lineBytes=cacheLineSizes.includes(parameters.lineBytes)?parameters.lineBytes
    :2**([1,2,3].includes(parameters.linePower)?parameters.linePower:2);
  const step=clampFrame(frame,addresses.length);
  const {rows,history}=readAddresses(addresses,lineBytes,step);
  const active=history.at(-1)??null;
  const hits=history.filter(entry=>entry.hit).length;
  const misses=history.length-hits;
  const explanation=active
    ? '地址 '+active.address+' 选择第 '+active.row+' 行，标签为 '+active.tag+'，行内偏移为 '+active.offset+'。'
      + ({hit:'行内标签相同，命中。',fill:'这一行为空，调入所在数据块。',replace:'行内标签不同，替换旧块。'}[active.outcome])
    : '四个缓存行都为空。前进一步，拆分第一个访问地址。';
  return {
    active,addresses,rows,history,lineBytes,step,totalSteps:addresses.length,hits,misses,
    hitRate:step?hits/step:null,offsetBits:Math.log2(lineBytes),explanation,
    checks:step?[{label:'已执行访问',actual:hits+misses,expected:step,pass:hits+misses===step}]:[],
  };
}
