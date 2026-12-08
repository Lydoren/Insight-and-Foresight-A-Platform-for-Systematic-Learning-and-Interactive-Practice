export const boundedBufferExercise = 'bounded-buffer-wakeup';
export const bufferActors = ['A','B','P','Q'];
const route = '#/experiments/boundedBuffer';
const modes = ['while','if'];

const emptyRace = [0,0,1,1,2,2,2,0,0,0,1,1,1];
const fullRace = [2,2,3,3,0,0,0,2,2,2,3,3,3];
export const boundedBufferPresets = [
  { id:'empty', label:'两人等一项', input:{capacity:1,initial:[],mode:'while',schedule:emptyRace} },
  { id:'full', label:'满队列等空位', input:{capacity:1,initial:[7],mode:'while',schedule:fullRace} },
  { id:'again', label:'第二次通知', input:{capacity:1,initial:[],mode:'while',schedule:[...emptyRace,2,2,2,1,1,1]} },
  { id:'fifo', label:'按顺序取', input:{capacity:3,initial:[4,6],mode:'while',schedule:[2,2,2,0,0,0,1,1,1,0,0,0]} },
];
const within = (value, min, max) => Number.isInteger(value) && value>=min && value<=max;

export function validBoundedBufferInput(input) {
  return Boolean(input && modes.includes(input.mode) && within(input.capacity,1,4)
    && Array.isArray(input.initial) && input.initial.length<=input.capacity
    && [...input.initial].every(value=>within(value,0,20))
    && Array.isArray(input.schedule) && input.schedule.length<=26
    && [...input.schedule].every(actor=>within(actor,0,3)));
}

const waitForLock=0, firstCheck=1, asleep=2, notified=3, resumed=4, releaseLock=5;

export function boundedBufferFrames(input) {
  if (!validBoundedBufferInput(input)) return [];
  const { capacity,initial,mode,schedule } = input;
  const buffer=[...initial], phases=bufferActors.map(()=>waitForLock);
  const consumed=[], faults=[];
  let owner=-1;
  let nextValue=Math.max(0,...initial)+1;

  function snapshot(step,event) {
    return { step,event, result:{
      buffer:[...buffer], consumed:consumed.slice(), faults:faults.slice(), owner, phases:[...phases],
    }};
  }

  function advance(actor,step) {
    const phase=phases[actor];
    if (phase===asleep) return { type:'sleeping',actor };
    if (phase===releaseLock) {
      owner=-1;
      phases[actor]=waitForLock;
      return { type:'release',actor };
    }
    if (phase===waitForLock || phase===notified) {
      if (owner!==-1) return { type:'busy',actor,owner };
      owner=actor;
      phases[actor]=phase===notified?resumed:firstCheck;
      return { type:phase===notified?'reacquire':'acquire',actor };
    }

    const taking=actor<2;
    const allowed=taking?buffer.length>0:buffer.length<capacity;
    const bypass=mode==='if' && phase===resumed;
    if (!allowed && !bypass) {
      owner=-1;
      phases[actor]=asleep;
      return { type:phase===resumed?'again':'wait',actor,taking };
    }
    phases[actor]=releaseLock;
    if (!allowed) {
      faults.push([step,actor]);
      return { type:'fault',actor,taking };
    }
    const value=taking?buffer.shift():nextValue++;
    if (taking) consumed.push([actor,value]);
    else buffer.push(value);
    const wakes=[];
    for (let other=0;other<phases.length;other++) {
      if ((other<2)!==taking && phases[other]===asleep) {
        phases[other]=notified;
        wakes.push(other);
      }
    }
    return { type:taking?'take':'put',actor,value,wakes,bypass };
  }

  const frames=[snapshot(0,{type:'start'})];
  for (const [index,actor] of schedule.entries()) {
    const step=index+1;
    frames.push(snapshot(step,advance(actor,step)));
  }
  return frames;
}

export function boundedBufferResult(input) {
  return boundedBufferFrames(input).at(-1)?.result ?? null;
}

function bufferToken(input,step) {
  if (!validBoundedBufferInput(input) || !within(step,0,input.schedule.length)) return null;
  const initial=input.initial.map(value=>value.toString(36)).join('') || 'z';
  return ['v1',input.mode[0],input.capacity,initial,input.schedule.join('') || 'z',step].join('.');
}

export function readBoundedBufferReplay(token) {
  if (typeof token!=='string') return null;
  const match=/^v1\.([wi])\.([1-4])\.([0-9a-k]{1,4}|z)\.([0-3]{1,26}|z)\.(\d{1,2})$/u.exec(token);
  if (!match) return null;
  const [,mode,capacity,initial,schedule,stepText]=match;
  const input={
    mode:mode==='w'?'while':'if', capacity:Number(capacity),
    initial:initial==='z'?[]:[...initial].map(value=>parseInt(value,36)),
    schedule:schedule==='z'?[]:[...schedule].map(Number),
  };
  const step=Number(stepText);
  return bufferToken(input,step)===token?{parameters:{input},step}:null;
}

export function boundedBufferReplayHref(input,step) {
  const token=bufferToken(input,step);
  return token?route+'/replay/'+token:'';
}

export function boundedBufferCodingHref(input,step) {
  const token=bufferToken(input,step);
  return '#/code/'+boundedBufferExercise+(token?'/trace/'+token:'');
}

export function boundedBufferCodingCase(token) {
  const state=readBoundedBufferReplay(token);
  if (!state) return null;
  const {input}=state.parameters;
  return { label:'同一份缓冲区调度', input, expected:boundedBufferResult(input),
    replay:{href:boundedBufferReplayHref(input,state.step),label:'回条件等待实验查看原步骤'},
    note:'调度数组中的 0、1、2、3 分别代表消费者 A、B 和生产者 P、Q。错误记录使用从 1 开始的步号。' };
}
