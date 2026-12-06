export const pipelinePracticeExerciseId = 'audit-cpu-pipeline';
export const pipelineStages = ['IF','ID','EX','MEM','WB'];
export const pipelineKinds = ['alu','load','store','branch'];
export const pipelineMaxInstructions = 8;

const instruction = (kind, reads, write = null, target = null) => ({ kind,reads,write,target });
const dependencyProgram = [
  instruction('alu',[2,3],1),instruction('load',[1],4),instruction('alu',[4,6],5),instruction('alu',[8,9],7),
];
const branchPrefix = [instruction('load',[1],5),instruction('branch',[5]),
  instruction('store',[8]),instruction('alu',[10,11],9)];
const jumpProgram = [branchPrefix[0],instruction('branch',[5],null,4),...branchPrefix.slice(2),
  instruction('alu',[1,2],3),instruction('alu',[7,8],6)];
const independentProgram = [
  instruction('load',[2],1),instruction('alu',[4,5],3),instruction('alu',[7,8],6),instruction('alu',[11,12],10),
];

export const pipelinePracticePresets = [
  { id:'dependency',label:'读后即用',input:{ forward:true,singlePort:false,program:dependencyProgram } },
  { id:'taken',label:'分支跳转',input:{ forward:true,singlePort:false,program:jumpProgram } },
  { id:'notTaken',label:'分支不跳',input:{ forward:true,singlePort:false,program:branchPrefix } },
  { id:'singlePort',label:'共享端口',input:{ forward:true,singlePort:true,program:independentProgram } },
  { id:'dualPort',label:'分离端口',input:{ forward:true,singlePort:false,program:independentProgram } },
];

function isRegister(number) {
  return Number.isInteger(number) && number >= 0 && number <= 15;
}

function writesRegister(kind) {
  return kind === 'alu' || kind === 'load';
}

function accessesMemory(kind) {
  return kind === 'load' || kind === 'store';
}

export function validPipelineInput(input) {
  const { forward, singlePort, program } = input ?? {};
  if (typeof forward !== 'boolean' || typeof singlePort !== 'boolean' || !Array.isArray(program) ||
      program.length < 1 || program.length > pipelineMaxInstructions) return false;
  for (let index = 0; index < program.length; index++) {
    const { kind, reads, write, target } = program[index] ?? {};
    if (!pipelineKinds.includes(kind) || !Array.isArray(reads) || reads.length > 2 ||
        [...reads].some(read => !isRegister(read)) || (writesRegister(kind) ? !isRegister(write) : write !== null)) return false;
    if (target !== null && (kind !== 'branch' || !Number.isInteger(target) || target < index+2 || target >= program.length)) return false;
  }
  return true;
}

const blankSlots = () => Object.fromEntries(pipelineStages.map(stage => [stage,null]));

export function pipelinePracticeFrames(input) {
  if (!validPipelineInput(input)) return [];
  const { forward, singlePort, program } = input;
  let slots = blankSlots();
  let waiting = false;
  let pc = 0;
  let dataStalls = 0;
  let portStalls = 0;
  let flushed = 0;
  const completed = [];
  const frames = [];

  function snapshot(stopped = null, waitingRegister = null, clear = []) {
    frames.push({
      step:frames.length, slots, retired:completed.length, stalls:dataStalls+portStalls,
      flushed, dataStalls, portStalls, completed:[...completed], stopped, waitingRegister, clear,
    });
  }

  snapshot();
  while (pc < program.length || [slots.IF,slots.ID,slots.EX,slots.MEM].some(index => index !== null)) {
    const wb = slots.MEM;
    const mem = slots.EX;
    const ex = waiting ? null : slots.ID;
    const id = waiting ? slots.ID : slots.IF;
    const conflict = (program[id]?.reads ?? []).find(register => {
      const newest = [ex,mem].find(index => index !== null && program[index].write === register);
      return newest !== undefined && (!forward || (newest === ex && program[newest].kind === 'load'));
    });
    waiting = conflict !== undefined;
    const portBlocked = singlePort && mem !== null && accessesMemory(program[mem].kind) && pc < program.length;
    const fetched = !waiting && !portBlocked && pc < program.length ? pc++ : null;
    const jump = program[ex]?.target ?? null;
    slots = { IF:fetched,ID:id,EX:ex,MEM:mem,WB:wb };
    if (wb !== null) completed.push(wb);

    if (jump !== null) {
      const clear = [id,fetched].filter(index => index !== null);
      flushed += clear.length;
      snapshot('redirect',null,clear);
      slots = { ...slots,IF:null,ID:null };
      pc = jump;
      waiting = false;
    } else if (waiting) {
      dataStalls++;
      snapshot('data',conflict);
    } else if (portBlocked) {
      portStalls++;
      snapshot('port');
    } else {
      snapshot();
    }
  }
  return frames;
}

export function pipelinePracticeResult(input) {
  const last = pipelinePracticeFrames(input).at(-1);
  if (!last) return null;
  const { step:cycles, retired, stalls, flushed, dataStalls, portStalls, completed } = last;
  return { cycles,retired,stalls,flushed,dataStalls,portStalls,completed };
}

const hex = value => value === null || value === undefined ? 'g' : value.toString(16);

function encode(input, step) {
  const trace = pipelinePracticeFrames(input);
  if (!Number.isInteger(step) || step < 0 || step >= trace.length) return null;
  const { forward, singlePort, program } = input;
  const flags = Number(forward) + 2*Number(singlePort);
  const code = program.map(({ kind,reads,write,target }) =>
    pipelineKinds.indexOf(kind) + hex(reads[0]) + hex(reads[1]) + hex(write) + hex(target)).join('');
  return 'v1.' + flags + '.' + code + '.' + step;
}

export function readPipelinePracticeReplay(token) {
  const matched = typeof token === 'string' && /^v1\.([0-3])\.((?:[0-3][0-9a-g]{4}){1,8})\.(0|[1-9]\d?)$/u.exec(token);
  if (!matched || matched[0] !== token) return null;
  const flags = Number(matched[1]);
  const step = Number(matched[3]);
  const program = matched[2].match(/.{5}/gu).map(chunk => {
    const [kind, ...encoded] = chunk;
    const [first,second,write,target] = encoded.map(char => char === 'g' ? null : Number.parseInt(char,16));
    return { kind:pipelineKinds[Number(kind)],reads:[first,second].filter(read => read !== null),write,target };
  });
  const input = { forward:Boolean(flags & 1),singlePort:Boolean(flags & 2),program };
  return encode(input,step) === token ? { parameters:{ input },step } : null;
}

export function pipelinePracticeReplayHref(input, step) {
  const token = encode(input,step);
  return token ? '#/experiments/pipelineCycle/replay/' + token : null;
}

export function pipelinePracticeCodingHref(input, step) {
  const token = encode(input,step);
  return token ? '#/code/' + pipelinePracticeExerciseId + '/trace/' + token : null;
}

export function pipelinePracticeCodingCase(token) {
  const replay = readPipelinePracticeReplay(token);
  if (!replay) return null;
  const { input } = replay.parameters;
  return {
    label:'当前程序与流水线设置',input,expected:pipelinePracticeResult(input),
    replay:{ href:pipelinePracticeReplayHref(input,replay.step),label:'回流水线查看原来的周期' },
    note:'代码从第 0 拍算到最后一条指令完成。返回实验时恢复这份指令表、硬件设置和当前周期。',
  };
}
