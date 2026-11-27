import { benchScene, benchText } from './bench-scene.js';

const pageOptions = [8, 10, 12, 14, 16];
const layoutOptions = [['mixed', '时间交错'], ['ordered', '已经升序'], ['same', '时间全部相同']];
const recordsPerPage = 2;

export const externalMergeDefinition = {
  subject: 'cs',
  label: '外存归并排序',
  courseId: 'cs-db-internals',
  chapterId: 'cs-db-internals-join-plans',
  instrument: true,
  intro: '把日志分批读入缓冲，跟着有序段在内存和外存之间合并。',
  fields: [['buffers', '可用缓冲', 3, 6, 1, 3, '页'], ['pages', '输入页数', 8, 16, 2, 12, '页']],
  select: ['layout', '原始记录', layoutOptions, 'mixed'],
  presets: [
    ['三页缓冲', { buffers:3, pages:12, layout:'mixed' }],
    ['五页缓冲', { buffers:5, pages:12, layout:'mixed' }],
    ['全部同键', { buffers:3, pages:12, layout:'same' }],
  ],
  metrics: [['pass', '已进入轮次', ''], ['reads', '读取', '页'], ['writes', '写出', '页']],
  frameInterval: 165,
  formula: '初始段数为 ⌈N/B⌉。每轮至多 B−1 路归并，完整物化时，每轮共 2N 次页传输。',
  assumption: '每页固定两条记录。初始有序段和后续输出均按页对齐，每轮完整写出，包括末轮。计算题中的任意 N 页可用同一规则；本实验控件使用小型日志。图上的号是原记录身份。',
  guide: '固定三页缓冲的最终读写次数，再载入五页缓冲。找出少了一轮的位置。最后使用全同键条件，核对输出是否从早到晚保留原记录身份。',
};

const ordered = (a,b) => (a.key - b.key) || (a.id - b.id);
const chunks = (items,size) => Array.from({length:Math.ceil(items.length/size)},(_,i)=>items.slice(i*size,i*size+size));
const recordText = record => record.key + '·' + record.id;

function inputPages(count,layout) {
  const items = Array.from({length:count*recordsPerPage},(_,i)=>({
    id:i+1,
    key:layout==='same'?20:layout==='ordered'?10+Math.floor(i/2):10+((i*17+Math.floor(i/3)*7)%19),
  }));
  return chunks(items,recordsPerPage);
}

export function externalMerge(parameters = {}, frame = 0) {
  const bufferValue = Number(parameters.buffers);
  const buffers = [3,4,5,6].includes(bufferValue) ? bufferValue : 3;
  const pageValue = Number(parameters.pages);
  const pages = pageOptions.includes(pageValue) ? pageValue : 12;
  const layout = layoutOptions.some(([id])=>id===parameters.layout) ? parameters.layout : 'mixed';
  const input = inputPages(pages,layout);
  const snapshots = [];
  let reads = 0;
  let writes = 0;
  let pass = 0;
  let passRuns = 0;
  let completedRuns = 0;
  let loaded = [];
  let outgoing = [];
  let written = [];
  let selectedLane = -1;

  function capture(explanation,active) {
    snapshots.push({
      pass,reads,writes,passRuns,completedRuns,active,selectedLane,explanation,
      loaded:loaded.map(page=>page.slice()),
      outgoing:outgoing.slice(),
      outputTail:written.concat(outgoing).slice(-6),
      outputLength:written.length+outgoing.length,
    });
  }

  capture('原始日志有 '+pages+' 页。开始后先在有限缓冲中逐批写出有序段。','ready');
  pass = 1;
  const batches = chunks(input,buffers);
  passRuns = batches.length;
  let runs = batches.map((batch,index)=>{
    loaded=[];
    written=[];
    outgoing=[];
    for (const page of batch) {
      loaded.push(page);
      reads++;
      capture('把第 '+(index+1)+' 批的输入页读入缓冲。','read');
    }
    const sorted = chunks(batch.flat().sort(ordered),recordsPerPage);
    loaded=sorted.slice();
    capture('缓冲内按时间排序。同键使用先进入日志的记录。','sort');
    for (const page of sorted) {
      loaded.shift();
      written.push(...page);
      writes++;
      capture('将排好的一页写回外存，形成第 '+(index+1)+' 个有序段。','write');
    }
    completedRuns++;
    return sorted;
  });

  while (runs.length>1) {
    const groups = chunks(runs,buffers-1);
    pass++;
    passRuns = groups.length;
    completedRuns = 0;
    runs = groups.map((group,index)=>{
      loaded=group.map(()=>[]);
      written=[];
      outgoing=[];
      selectedLane=-1;
      const nextPage = group.map(()=>0);
      const output = [];

      function reload(lane) {
        if (nextPage[lane]===group[lane].length) return;
        loaded[lane]=group[lane][nextPage[lane]++].slice();
        reads++;
        selectedLane=lane;
        capture('读入第 '+(lane+1)+' 路的下一页，再比较各路首条记录。','read');
      }

      for (let lane=0;lane<group.length;lane++) reload(lane);
      for (;;) {
        let best = -1;
        for (let lane=0;lane<loaded.length;lane++) {
          if (loaded[lane].length && (best<0 || ordered(loaded[lane][0],loaded[best][0])<0)) best=lane;
        }
        if (best<0) break;
        const record = loaded[best].shift();
        selectedLane=best;
        outgoing.push(record);
        capture('从第 '+(best+1)+' 路取 '+recordText(record)+'，放入输出页。','move');
        if (outgoing.length===recordsPerPage) {
          output.push(outgoing);
          written.push(...outgoing);
          outgoing=[];
          writes++;
          capture('输出缓冲已满。写出一页，再继续合并。','write');
        }
        if (loaded[best].length===0) reload(best);
      }
      completedRuns++;
      capture('本轮已完成 '+(index+1)+' 个输出有序段。','run');
      return output;
    });
  }

  const sorted = runs[0].flat();
  loaded=[];
  selectedLane=-1;
  capture('末轮有序文件已经写出。按时间和记录身份核对是否完整、有序。','done');

  const totalSteps = snapshots.length - 1;
  const step = Number.isFinite(frame) ? Math.max(0,Math.min(totalSteps,Math.round(frame))) : 0;
  const state = snapshots[step];
  const completed = state.active==='done';
  const checks = completed ? [
    { label:'每条原始记录恰出现一次', actual:new Set(sorted.map(row=>row.id)).size, expected:input.flat().length, pass:new Set(sorted.map(row=>row.id)).size===input.flat().length },
    { label:'读写页数符合物化轮次', actual:reads+writes, expected:2*pages*pass, pass:reads+writes===2*pages*pass },
  ] : [];
  return { ...state,step,totalSteps,pages,buffers,checks,sorted:completed?sorted:[] };
}

const ink = '#315e84';
const accent = '#557fa2';
const muted = '#6c8290';
const parchment = '#f5f1e9';

function pageRow(records,x,y,{highlight=-1,max=2,cell=58}={}) {
  return Array.from({length:max},(_,i)=>{
    const record=records[i];
    const style = record
      ? (i===highlight?'#b4cfe1':'#dfebf2')
      : parchment;
    const bx=x+i*cell;
    return '<rect x="'+bx+'" y="'+y+'" width="'+(cell-3)+'" height="31" rx="4" fill="'+style+'" stroke="'+(record?accent:'#b0bfca')+'"/>'
      + (record?benchText(bx+(cell-3)/2,y+22,recordText(record),'text-anchor="middle" font-size="17" font-weight="620"'):'');
  }).join('');
}

export function externalMergeVisual(_parameters,model) {
  const {step,pass,reads,writes,passRuns,completedRuns,active,loaded,outgoing,selectedLane,outputTail,outputLength,buffers} = model;
  const moving = active==='move';
  const heading = benchText(352,49,pass<2?'分批读入与页缓冲':'多路归并缓冲','font-size="23" font-weight="660"');
  const current = benchText(759,49,'读 '+reads+' 页 · 写 '+writes+' 页','text-anchor="end" font-size="17" font-weight="620"');
  let panel = heading + current + '<path d="M352 65H760" stroke="#becbd4"/>';
  for (let lane=0;lane<buffers;lane++) {
    const y=78+lane*40;
    const isOutput = pass>1&&lane===buffers-1;
    const items = isOutput ? outgoing : (loaded[lane] || []);
    const title = isOutput ? '输出页' : (pass<2?'缓冲页 ':'输入带 ')+(lane+1);
    panel += benchText(352,y+22,title,'font-size="17"')
      + pageRow(items,445,y,{highlight:selectedLane===lane && active==='read'?0:-1})
      + benchText(582,y+22,items.length+' / '+recordsPerPage,'font-size="16" fill="'+muted+'"');
  }
  const transferY = moving ? 94+selectedLane*40 : 100;
  const route = 'M612 '+transferY+' H643 V318 H590';
  panel += '<path d="'+route+'" fill="none" stroke="'+ink+'" stroke-width="'+(moving?4:2.2)
    +'" stroke-linejoin="round" '+(moving?'':'stroke-dasharray="4 6" opacity=".55"')+'/>'
    + '<path d="M599 311L588 318L599 325" fill="none" stroke="'+ink+'" stroke-width="2.3"/>';
  if (moving && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    panel += '<circle r="6.5" fill="#e3a758" stroke="#fff8eb" stroke-width="1.6"><animateMotion path="'+route+'" dur=".14s" fill="freeze"/></circle>';
  }
  panel += benchText(352,344,'当前输出的末尾记录','font-size="18" font-weight="650"')
    + benchText(759,344,outputLength+' 条','font-size="17" text-anchor="end"');
  panel += pageRow(outputTail,352,357,{max:6,cell:68,highlight:moving?outputTail.length-1:-1});
  const report = active==='done'?'完整有序文件已写出':(step?'本轮生成 '+completedRuns+' / '+passRuns+' 个有序段':'等待读取第 1 页');
  panel += '<path d="M351 409H758" stroke="#c4cfd7"/>'
    + benchText(352,438,report,'font-size="17" font-weight="600"');
  return benchScene('externalMerge',{
    label:'外存归并排序，第 '+step+' 步。已读 '+reads+' 页，已写 '+writes+' 页。'+model.explanation,
    kicker:'外存页传输',
    value:String(reads+writes),
    unit:'次',
    detail:pass?'第 '+pass+' 轮':'准备',
    drawing:panel,
  });
}
