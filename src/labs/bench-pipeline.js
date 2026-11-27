import { benchScene, benchText } from './bench-scene.js';

const instruction = (id, label, { reads=[], writes=null, memory=false, branch=false } = {}) =>
  ({ id, label, reads, writes, memory, branch });
const arithmetic = [
  instruction('A','ADD r1',{reads:[2,3],writes:1}),
  instruction('B','LD r4',{reads:[1],writes:4,memory:true}),
  instruction('C','ADD r5',{reads:[4,6],writes:5}),
  instruction('D','XOR r7',{reads:[8,9],writes:7}),
];
const conditional = [
  instruction('L','LD r5',{reads:[1],writes:5,memory:true}),
  instruction('B','BEQ r5',{reads:[5],branch:true}),
  instruction('S','ST r8',{reads:[8],memory:true}),
  instruction('U','ADD r9',{reads:[10,11],writes:9}),
  instruction('T','XOR r3',{reads:[1,2],writes:3}),
  instruction('V','ADD r6',{reads:[7,8],writes:6}),
];
const independent = [
  instruction('A','LD r1',{reads:[2],writes:1,memory:true}),
  instruction('B','ADD r3',{reads:[4,5],writes:3}),
  instruction('C','XOR r6',{reads:[7,8],writes:6}),
  instruction('D','ADD r10',{reads:[11,12],writes:10}),
];

const scenarios = [
  ['dependency','计算 → 读取 → 使用'],
  ['taken','分支实际跳转'],
  ['notTaken','分支保持顺序'],
  ['singlePort','独立指令 · 共享端口'],
  ['dualPort','独立指令 · 分离端口'],
];

export const pipelineDefinition = {
  subject:'cs', label:'指令流水线', courseId:'cs-architecture', chapterId:'cs-architecture-5', instrument:true,
  fields:[['forward','转发（0 关闭，1 开启）',0,1,1,1,'']],
  select:['program','程序条件',scenarios,'dependency'],
  metrics:[['retired','已退休','条'],['stalls','累计停顿','拍'],['flushed','错误路径作废','条']],
  frameInterval:600,
  intro:'逐周期核对转发、停顿与分支冲刷。切换程序，观察同样的空槽由什么造成。',
  formula:'有转发时，消费者的 EX 须晚于前一条产生值的阶段。无转发时，消费者在 ID 等到 WB 同拍写入。',
  assumption:'顺序单发射，IF、ID、EX、MEM、WB 各一拍。译码后才能进 EX；无转发时允许 WB 前半拍写、ID 后半拍读。访存一拍。分支默认预测不跳，在 EX 结束时确定方向。仅共享端口示例限制同时取指与访存。此处只推演指令时序。',
  guide:'先对比开启和关闭转发时的末拍。再比较分支的跳转与顺序路径，最后对照单、双端口，找出停顿发生的周期。',
};

const stages = ['IF','ID','EX','MEM','WB'];
const empty = () => Object.fromEntries(stages.map(stage=>[stage,null]));

function makeTrace(programKey, forward) {
  const branchProgram = programKey === 'taken' || programKey === 'notTaken';
  const rows = branchProgram ? conditional : programKey === 'dependency' ? arithmetic : independent;
  const linear = branchProgram ? rows.slice(0,4) : rows;
  const taken = programKey === 'taken';
  const shared = programKey === 'singlePort';
  let slots = empty(), waiting = false, pc = 0, stream = linear;
  let retired = 0, stalls = 0, flushed = 0;
  const trace = [{ slots, retired, stalls, flushed, stopped:null, clear:[], explanation:'从第 1 拍取入首条指令。' }];
  do {
    const wb = slots.MEM, mem = slots.EX;
    const ex = waiting ? null : slots.ID;
    const id = waiting ? slots.ID : slots.IF;
    // Check the newest active producer of every source. At this cycle's end
    // ALU EX and load MEM values are ready for the next EX when forwarding.
    const conflict = id?.reads.find(register => {
      const producer = [ex,mem].find(item=>item?.writes === register);
      return producer && (!forward || (producer === ex && producer.memory));
    });
    waiting = conflict !== undefined;
    const portBlocked = shared && mem?.memory && pc < stream.length;
    const next = waiting || portBlocked ? null : stream[pc++] ?? null;
    const redirect = taken && ex?.branch;
    const clear = redirect ? [id,next].filter(Boolean).map(item=>item.id) : [];
    slots = { IF:next, ID:id, EX:ex, MEM:mem, WB:wb };
    if (wb) retired++;
    if (redirect) {
      stream = rows.slice(4);
      pc = 0;
      flushed += clear.length;
      waiting = false;
    } else if (waiting || portBlocked) stalls++;
    const stopped = redirect ? 'redirect' : waiting ? 'data' : portBlocked ? 'port' : null;
    const explanation = redirect ? '分支在 EX 确定跳转，本拍作废 ' + clear.join('、') + '。下一拍从目标取指。'
      : waiting ? 'ID 等待 r' + conflict + '。冻结取指，在下一拍 EX 留空。'
      : portBlocked ? 'MEM 优先使用共享端口，IF 在下一拍重试。'
      : wb ? wb.id + ' 结束 WB。其余有效指令按阶段推进。' : '当前可进入的指令按阶段推进。';
    trace.push({ slots, retired, stalls, flushed, stopped, clear, explanation });
    if (redirect) slots = { ...slots, IF:null, ID:null };
  } while (pc < stream.length || ['IF','ID','EX','MEM'].some(stage=>slots[stage]));
  return { trace, rows };
}

export function pipelineCycle(parameters = {}, frame = 0) {
  const key = scenarios.find(([value])=>parameters.program===value)?.[0] || 'dependency';
  const forward = parameters.forward !== 0;
  const { trace,rows } = makeTrace(key,forward);
  const totalSteps = trace.length - 1;
  const step = Number.isFinite(frame) ? Math.max(0,Math.min(totalSteps,Math.round(frame))) : 0;
  return { step,totalSteps,rows,...trace[step] };
}

function present(_p, result) {
  const { slots, clear, stopped, rows } = result;
  const line = (x1,y1,x2,y2) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#c5cdc6"/>';
  const pill = (x,y,label,fill,animate=false) => '<g' + (animate ? ' class="pipeline-active-stage"' : '') + '>'
    + '<rect x="'+(x-23)+'" y="'+(y-23)+'" width="46" height="30" rx="5" fill="'+fill+'"/>'
    + benchText(x,y-2,label,'text-anchor="middle" font-size="15" font-weight="650"') + '</g>';
  const columns = stages.map((stage,i)=>[stage,454+i*64]);
  let drawing = benchText(343,47,'五级流水线','font-size="23" font-weight="650"');
  for (const [stage,x] of columns) drawing += pill(x,103,stage,'#d8e8f3');
  rows.forEach((row,i)=>{
    const y = 144+i*44;
    drawing += line(342,y+9,750,y+9) + benchText(344,y,row.id+' '+row.label,'font-size="15"');
    for (const [stage,x] of columns) {
      if (slots[stage]?.id !== row.id) continue;
      const disabled = clear.includes(row.id);
      const waiting = stopped==='data' && stage==='ID';
      drawing += pill(x,y,disabled?'作废':waiting?'等待':stage,disabled||waiting?'#f0d9bd':'#d9e9f4',true);
    }
  });
  if (stopped === 'port') drawing += benchText(348,432,'MEM 占用端口，IF 重试','font-size="17" fill="#7f4d23"');
  const summary = stages.filter(stage=>slots[stage]).map(stage=>stage+' '+slots[stage].id
    +(clear.includes(slots[stage].id)?' 作废':'')).join('，');
  return benchScene('pipelineCycle',{
    label:'流水线第 '+result.step+' 拍。'+summary+'。'+result.explanation,
    kicker:'当前周期', value:String(result.step), unit:'拍', detail:'已退休 '+result.retired+' 条', drawing,
  });
}
export const pipelineVisual = present;
