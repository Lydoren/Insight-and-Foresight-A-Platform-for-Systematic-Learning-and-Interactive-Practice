export const journalCommitExerciseId='journal-valid-prefix';
const routes={experiment:'#/experiments/journalCommit',code:'#/code/'+journalCommitExerciseId};
export const journalInitialState=Object.freeze({seat:1,queue:2});
const identifier=/^[A-Za-z][A-Za-z0-9_-]{0,31}$/u;
const sizes={BEGIN:2,SET:4,DEL:3,COMMIT:2};
const maxTransactions=4;
const maxOperations=4;

function validRecord(frame) {
  if (!Array.isArray(frame) || typeof frame[0]!=='string' || !Object.hasOwn(sizes,frame[0]) || frame.length!==sizes[frame[0]]
      || typeof frame[1]!=='string'||!identifier.test(frame[1])) return false;
  const op=frame[0];
  if (op==='SET'||op==='DEL') {
    if (typeof frame[2]!=='string'||!identifier.test(frame[2])) return false;
    if (op==='SET') return Number.isSafeInteger(frame[3]);
  }
  return true;
}

export function traceJournalRecovery(input) {
  if (typeof input?.log!=='string'||typeof input?.initial!=='object'||!input.initial||Array.isArray(input.initial)) return null;
  const {log,initial}=input;
  const state=new Map(Object.entries(initial));
  if ([...state].some(([key,value])=>!identifier.test(key)||!Number.isSafeInteger(value))) return null;
  const applied=new Map(),committed=[],duplicates=[],events=[];
  let active=null,offset=0,reason='end',issue='';
  while (offset<log.length) {
    const lineEnd=log.indexOf('\n',offset);
    if(lineEnd===-1) {
      reason='partial';
      issue='尾帧没有 LF，停止读取。';
      break;
    }
    let frame;
    try { frame=JSON.parse(log.slice(offset,lineEnd)); } catch { frame=null; }
    if(!validRecord(frame)) {
      reason='invalid';
      issue='完整行的 JSON 或字段不符合协议。';
      break;
    }
    const [op,id,key,value]=frame;
    let outcome='pending';
    if(op==='BEGIN') {
      if(active) {
        reason='invalid';
        issue='已有活跃事务，不能再次开始。';
        break;
      }
      active={id,operations:[]};
    } else if(active?.id!==id) {
      reason='invalid';
      issue='当前帧与活跃事务编号不匹配。';
      break;
    } else if(op==='COMMIT') {
      const sequence=JSON.stringify(active.operations);
      if(applied.has(id)) {
        if(applied.get(id)!==sequence) {
          reason='invalid';
          issue='同一编号的操作内容或顺序发生冲突。';
          break;
        }
        duplicates.push(id);
        outcome='duplicate';
      } else {
        for (const [action,name,count] of active.operations) {
          if(action==='SET') state.set(name,count);
          else state.delete(name);
        }
        applied.set(id,sequence);
        committed.push(id);
        outcome='committed';
      }
      active=null;
    } else {
      active.operations.push(op==='SET'?[op,key,value]:[op,key]);
    }
    events.push({op,id,offset,end:lineEnd+1,outcome});
    offset=lineEnd+1;
  }
  if(active && reason==='end') {
    reason='uncommitted';
    issue='活跃事务没有完整提交，丢弃其暂存操作。';
  }
  return {
    result:{state:Object.fromEntries(state),committed,duplicates,completeFrames:events.length,reason},
    events,validBytes:offset,tail:log.slice(offset),pendingId:active?.id??null,issue,
  };
}

export function journalValidPrefix(input) {
  return traceJournalRecovery(input)?.result??null;
}

export function validateJournalTransactions(transactions) {
  if (!Array.isArray(transactions)||transactions.length<1||transactions.length>maxTransactions) return null;
  const checked=[];
  for (const pair of transactions) {
    if(!Array.isArray(pair)||pair.length!==2||!validRecord(['BEGIN',pair[0]])
        ||!Array.isArray(pair[1])||pair[1].length>maxOperations) return null;
    const [id,operations]=pair;
    if(!operations.every(op=>Array.isArray(op)&&(op[0]==='SET'||op[0]==='DEL')&&validRecord([op[0],id,...op.slice(1)]))) return null;
    checked.push([id,operations.map(op=>[...op])]);
  }
  return checked;
}

export function parseJournalEditor(text) {
  if(typeof text!=='string'||text.length>1100||!text.trim()) return {error:'至少填写一笔事务。'};
  const lines=text.trim().split(/\r?\n/u);
  if(lines.length>maxTransactions) return {error:'一次可编辑最多四笔事务，每行一笔。'};
  const rows=[];
  for (const [index,line] of lines.entries()) {
    const match=/^\s*([A-Za-z][A-Za-z0-9_-]{0,31})\s*:\s*(.*?)\s*$/u.exec(line);
    if(!match) return {error:'第 '+(index+1)+' 行请以编号及冒号开头，例如 T1: seat=3, -queue。'};
    const [,id,body]=match;
    const operations=[];
    if(body) {
      for (const raw of body.split(',')) {
        const term=raw.trim();
        const deleted=/^-([A-Za-z][A-Za-z0-9_-]{0,31})$/u.exec(term);
        const written=/^([A-Za-z][A-Za-z0-9_-]{0,31})\s*=\s*(-?\d+)$/u.exec(term);
        if(deleted) operations.push(['DEL',deleted[1]]);
        else if(written && Number.isSafeInteger(Number(written[2]))) operations.push(['SET',written[1],Number(written[2])||0]);
        else return {error:'第 '+(index+1)+' 行含无效操作。用 key=整数 写入，或用 -key 移除。'};
      }
    }
    if (operations.length>maxOperations) return {error:'每笔事务最多四项操作。'};
    rows.push([id,operations]);
  }
  return {transactions:rows};
}

export function formatJournalEditor(transactions) {
  return transactions.map(([id,operations])=>id+': '+operations.map(([op,key,value])=>op==='DEL'?'-'+key:key+'='+value).join(', ')).join('\n');
}

export function traceJournalCommit(transactions) {
  const config=validateJournalTransactions(transactions);
  if(!config) return [];
  let buffer='',durable=0,records=[];
  const clock=[];
  function mark(phase,transaction,record=null,start=durable) {
    clock.push({step:clock.length,phase,transaction,record,buffer,durable,cutMin:start,cutMax:durable,records});
  }
  function append(frame) {
    const from=buffer.length,text=JSON.stringify(frame)+'\n';
    buffer+=text;
    const record={frame,from,to:buffer.length,text};
    records=[...records,record];
    return record;
  }
  function flush(phase,id) {
    const before=durable;
    durable=buffer.length;
    mark(phase,id,null,before);
  }
  mark('start',null);
  for (const [id,operations] of config) {
    mark('begin',id,append(['BEGIN',id]));
    for (const [op,...parameters] of operations) mark('operation',id,append([op,id,...parameters]));
    flush('payload-sync',id);
    mark('commit-buffer',id,append(['COMMIT',id]));
    flush('commit-sync',id);
  }
  return clock;
}

const first=['T1',[['SET','seat',3],['DEL','queue']]];
const second=['T2',[['SET','seat',5]]];
const presets=[
  {id:'complete',label:'完整提交',transactions:[first]},
  {id:'buffer',label:'仅缓冲提交',transactions:[first]},
  {id:'tail',label:'下一帧截断',transactions:[first,second]},
  {id:'duplicate',label:'重复事务',transactions:[first,second,first]},
];
export const journalPresets=Object.freeze(presets.map(({id,label})=>Object.freeze({id,label})));

export function journalPreset(id) {
  const entry=presets.find(item=>item.id===id);
  if(!entry) return null;
  const transactions=validateJournalTransactions(entry.transactions);
  const frames=traceJournalCommit(transactions);
  const last=frames.at(-1);
  if (id==='buffer') return {transactions,step:last.step-1,cut:frames[last.step-1].durable};
  if (id==='tail') {
    const flush=frames.findLast(frame=>frame.phase==='payload-sync');
    const record=flush.records.at(-1);
    return {transactions,step:flush.step,cut:record.from+Math.min(8,record.text.length-1)};
  }
  return {transactions,step:last.step,cut:last.durable};
}

function observation(transactions,step,cut) {
  const valid=validateJournalTransactions(transactions);
  const frames=valid?traceJournalCommit(valid):[];
  const frame=Number.isInteger(step)&&step>=0?frames[step]:null;
  if(!frame||!Number.isInteger(cut)||cut<frame.cutMin||cut>frame.cutMax) return null;
  return {valid,frame,input:{initial:{...journalInitialState},log:frame.buffer.slice(0,cut)},cut};
}

function encode(transactions,step,cut) {
  const state=observation(transactions,step,cut);
  if(!state) return '';
  const serial=JSON.stringify(state.valid);
  return 'v1.'+btoa(serial).replaceAll('+','-').replaceAll('/','_').replace(/=+$/u,'')+'.'+step+'.'+cut;
}

export function readJournalCommitReplay(token) {
  if(typeof token!=='string'||token.length>1600||!/^v1\.[a-zA-Z0-9_-]+\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,3})$/u.test(token)) return null;
  const [,stored,frame,bytes]=token.split('.');
  try {
    const transactions=JSON.parse(atob(stored.replaceAll('-','+').replaceAll('_','/')));
    const step=Number(frame),cut=Number(bytes);
    return encode(transactions,step,cut)===token?{parameters:{transactions,cut},step}:null;
  } catch {
    return null;
  }
}

export function journalCommitReplayHref(transactions,step,cut) {
  const token=encode(transactions,step,cut);
  return token?routes.experiment+'/replay/'+token:'';
}

export function journalCommitCodingHref(transactions,step,cut) {
  const token=encode(transactions,step,cut);
  return routes.code+(token?'/trace/'+token:'');
}

export function journalCommitCodingCase(token) {
  const replay=readJournalCommitReplay(token);
  if(!replay) return null;
  const {transactions,cut}=replay.parameters;
  const {step}=replay;
  const {input}=observation(transactions,step,cut);
  return {label:'同一次中断的落盘字节',input,expected:journalValidPrefix(input),
    replay:{href:journalCommitReplayHref(transactions,step,cut),label:'返回同一断点与恢复状态'},
    note:'当前样本包含原始 LF。只有完整且符合协议的提交才能改变恢复状态。'};
}

export function journalCommitEvidence(transactions,step,cut) {
  const state=observation(transactions,step,cut);
  if(!state) return null;
  const recovery=traceJournalRecovery(state.input);
  const {frame,input}=state;
  return {experiment:'journalCommit',version:1,transactions:state.valid,step,phase:frame.phase,
    cut,priorDurableBytes:frame.cutMin,bufferBytes:frame.buffer.length,input,
    replay:journalCommitReplayHref(transactions,step,cut),recovery};
}
