import { benchScene, benchText } from './bench-scene.js';
import { pipelinePracticeFrames, pipelinePracticePresets, pipelineStages } from '../tools/pipeline-practice.js';

const arithmetic = [['A','ADD r1'],['B','LD r4'],['C','ADD r5'],['D','XOR r7']];
const conditional = [['L','LD r5'],['B','BEQ r5'],['S','ST r8'],['U','ADD r9'],['T','XOR r3'],['V','ADD r6']];
const independent = [['A','LD r1'],['B','ADD r3'],['C','XOR r6'],['D','ADD r10']];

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

export function pipelineCycle(parameters = {}, frame = 0) {
  const [defaultPreset,jumping] = pipelinePracticePresets;
  const { id,input } = pipelinePracticePresets.find(preset => parameters.program === preset.id) ?? defaultPreset;
  const branch = id === 'taken' || id === 'notTaken';
  const names = branch ? conditional : id === 'dependency' ? arithmetic : independent;
  const definitions = branch ? jumping.input.program : input.program;
  const rows = names.map(([id,label],index) => {
    const { reads,write,kind } = definitions[index];
    return { id,label,reads,writes:write,memory:kind === 'load' || kind === 'store',branch:kind === 'branch' };
  });
  const trace = pipelinePracticeFrames({ ...input,forward:parameters.forward !== 0 });
  const totalSteps = trace.length - 1;
  const step = Number.isFinite(frame) ? Math.max(0,Math.min(totalSteps,Math.round(frame))) : 0;
  const { slots:indices,retired,stalls,flushed,stopped,waitingRegister,clear:discarded } = trace[step];
  const slots = Object.fromEntries(pipelineStages.map(stage => [stage,rows[indices[stage]] ?? null]));
  const clear = discarded.map(index => rows[index].id);
  const explanation = step === 0 ? '从第 1 拍取入首条指令。'
    : stopped === 'redirect' ? '分支在 EX 确定跳转，本拍作废 ' + clear.join('、') + '。下一拍从目标取指。'
    : stopped === 'data' ? 'ID 等待 r' + waitingRegister + '。冻结取指，在下一拍 EX 留空。'
    : stopped === 'port' ? 'MEM 优先使用共享端口，IF 在下一拍重试。'
    : slots.WB ? slots.WB.id + ' 结束 WB。其余有效指令按阶段推进。' : '当前可进入的指令按阶段推进。';
  return { step,totalSteps,rows,slots,retired,stalls,flushed,stopped,clear,explanation };
}

function present(_p, result) {
  const { slots, clear, stopped, rows } = result;
  const line = (x1,y1,x2,y2) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#c5cdc6"/>';
  const pill = (x,y,label,fill,animate=false) => '<g' + (animate ? ' class="pipeline-active-stage"' : '') + '>'
    + '<rect x="'+(x-23)+'" y="'+(y-23)+'" width="46" height="30" rx="5" fill="'+fill+'"/>'
    + benchText(x,y-2,label,'text-anchor="middle" font-size="15" font-weight="650"') + '</g>';
  const columns = pipelineStages.map((stage,i)=>[stage,454+i*64]);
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
  const summary = pipelineStages.filter(stage=>slots[stage]).map(stage=>stage+' '+slots[stage].id
    +(clear.includes(slots[stage].id)?' 作废':'')).join('，');
  return benchScene('pipelineCycle',{
    label:'流水线第 '+result.step+' 拍。'+summary+'。'+result.explanation,
    kicker:'当前周期', value:String(result.step), unit:'拍', detail:'已退休 '+result.retired+' 条', drawing,
  });
}
export const pipelineVisual = present;
