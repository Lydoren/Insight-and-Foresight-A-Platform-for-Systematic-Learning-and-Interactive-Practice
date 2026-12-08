export const gradientBacktrackExerciseId='gradient-backtrack-step';
const route='#/experiments/gradientBacktrack';
const rounds=7;
const maxTrials=24;
const armijo=.25;
const shrink=.5;

export const gradientPresets=Object.freeze([
  {id:'steep',label:'陡峭起点',point:Object.freeze([0,1]),kappa:8,initialStep:1},
  {id:'oscillate',label:'等值振荡',point:Object.freeze([0,1]),kappa:8,initialStep:.25},
  {id:'valley',label:'谷地收敛',point:Object.freeze([1.5,1]),kappa:8,initialStep:.125},
].map(Object.freeze));

const coordinates=point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite);
const rounded=value=>Math.floor(value*1e6+.5)/1e6 || 0;
const identical=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function gradientLoss([x,y],kappa) { return (x*x+kappa*y*y)/2; }

export function traceArmijo(input) {
  const {point,kappa,initialStep,armijo:c,shrink:ratio}=input??{};
  if (!coordinates(point)||!Number.isFinite(kappa)||kappa<=0||!Number.isFinite(initialStep)||initialStep<=0
      ||!Number.isFinite(c)||c<=0||c>=1||!Number.isFinite(ratio)||ratio<=0||ratio>=1) return null;
  const gradient=[point[0],kappa*point[1]];
  const normSquared=gradient[0]*gradient[0]+gradient[1]*gradient[1];
  const loss=gradientLoss(point,kappa);
  if (!Number.isFinite(normSquared)||!Number.isFinite(loss)) return null;
  let step=initialStep;
  const trials=[];
  if (normSquared>0) {
    for (let i=0;i<maxTrials;i++) {
      const next=point.map((value,index)=>value-step*gradient[index]);
      const candidateLoss=gradientLoss(next,kappa);
      const threshold=loss-c*step*normSquared;
      const accepted=Number.isFinite(candidateLoss)&&candidateLoss<=threshold;
      trials.push({step,next,loss:candidateLoss,threshold,accepted});
      if (accepted) break;
      step*=ratio;
    }
  }
  return {trials,gradient,normSquared,loss};
}

export function gradientBacktrackStep(input) {
  const run=traceArmijo(input);
  if (!run) return null;
  const last=run.trials.at(-1);
  const accepted=last?.accepted?last:null;
  return {
    step:accepted?rounded(accepted.step):last?null:0,
    next:(accepted?.next??input.point).map(rounded),
    loss:rounded(accepted?.loss??run.loss),
    rejected:run.trials.filter(trial=>!trial.accepted).map(trial=>rounded(trial.step)),
  };
}

export function gradientBacktrackConfig(point,kappa,initialStep) {
  if (!coordinates(point)||point.some(value=>value< -2||value>2||!Number.isInteger(value*4))
    ||!Number.isInteger(kappa)||kappa<1||kappa>12
    ||!Number.isFinite(initialStep)||initialStep<.0625||initialStep>2||!Number.isInteger(initialStep*16)) return null;
  return {point:[...point],kappa,initialStep};
}

const makeInput=(config,point)=>({point:[...point],kappa:config.kappa,initialStep:config.initialStep,armijo,shrink});

function takeFixed(point,{kappa,initialStep}) {
  const next=[point[0]*(1-initialStep),point[1]*(1-initialStep*kappa)];
  const beforeLoss=gradientLoss(point,kappa),loss=gradientLoss(next,kappa);
  const trend=identical(point,next)?'stationary':loss===beforeLoss?'same':loss<beforeLoss?'decrease':'increase';
  return {point,next,beforeLoss,loss,trend};
}

export function traceGradientBacktrack(config) {
  const valid=gradientBacktrackConfig(config?.point,config?.kappa,config?.initialStep);
  if (!valid) return [];
  const {point,kappa}=valid;
  let fixedPoint=point,adaptivePoint=point;
  let fixedPath=[point],adaptivePath=[point];
  const beginning=makeInput(valid,point);
  const initialLoss=gradientLoss(point,kappa);
  const frames=[{step:0,round:0,trialNumber:0,input:beginning,trial:null,fixedPath,adaptivePath,
    fixed:{point,next:point,beforeLoss:initialLoss,loss:initialLoss,trend:'ready'},run:traceArmijo(beginning)}];
  for (let round=1;round<=rounds;round++) {
    const fixed=takeFixed(fixedPoint,valid);
    const input=makeInput(valid,adaptivePoint);
    const run=traceArmijo(input);
    if (!run.trials.length&&fixed.trend==='stationary') break;
    fixedPath=[...fixedPath,fixed.next];
    if (!run.trials.length) {
      frames.push({step:frames.length,round,trialNumber:0,input,trial:null,fixedPath,adaptivePath,fixed,run});
    } else {
      for (const [index,trial] of run.trials.entries()) {
        if (trial.accepted) adaptivePath=[...adaptivePath,trial.next];
        frames.push({step:frames.length,round,trialNumber:index+1,input,trial,fixedPath,adaptivePath,fixed,run});
      }
    }
    adaptivePoint=adaptivePath.at(-1);
    fixedPoint=fixed.next;
    if (run.trials.length&&!run.trials.at(-1).accepted) break;
  }
  return frames;
}

function tokenFor(value) {
  const config=gradientBacktrackConfig(value?.point,value?.kappa,value?.initialStep);
  if (!config) return '';
  return 'v1.'+[config.kappa,config.initialStep*16,...config.point.map(item=>item*4+8)].join('.');
}

export function readGradientBacktrackReplay(token) {
  if (typeof token!=='string'||!/^v1\.\d{1,2}\.\d{1,2}\.\d{1,2}\.\d{1,2}$/u.test(token)) return null;
  const [kappa,step,x,y]=token.slice(3).split('.').map(Number);
  const result=gradientBacktrackConfig([(x-8)/4,(y-8)/4],kappa,step/16);
  return result&&tokenFor(result)===token?result:null;
}

function frameFor(config,step) {
  return Number.isInteger(step)&&step>=0?traceGradientBacktrack(config)[step]??null:null;
}

export function gradientBacktrackReplayHref(config,step) {
  const token=tokenFor(config);
  return token&&frameFor(config,step)?route+'/replay/'+token+'/'+step:'';
}

export function gradientBacktrackCodingHref(config,step) {
  const href=gradientBacktrackReplayHref(config,step);
  const [,token,frame]=href.split('/').slice(-3);
  return '#/code/'+gradientBacktrackExerciseId+(token?'/trace/'+token+'.'+frame:'');
}

export function gradientBacktrackCodingCase(token) {
  const split=typeof token==='string'?token.lastIndexOf('.'):-1;
  if (split<0||!/^\.(0|[1-9]\d{0,2})$/u.test(token.slice(split))) return null;
  const config=readGradientBacktrackReplay(token.slice(0,split));
  const step=Number(token.slice(split+1));
  const frame=config?frameFor(config,step):null;
  if (!frame) return null;
  return {label:'同一轮的回溯输入',input:frame.input,expected:gradientBacktrackStep(frame.input),
    replay:{href:gradientBacktrackReplayHref(config,step),label:'返回原轮次与试探'},
    note:'逐次比较未舍入的候选损失与接受阈值。输出时再保留六位小数。'};
}

export function gradientBacktrackEvidence(config,step) {
  const frame=frameFor(config,step);
  if (!frame) return null;
  const currentTrials=frame.run.trials.slice(0,frame.trialNumber);
  return {experiment:'gradientBacktrack',version:1,config,step,round:frame.round,
    input:frame.input,replay:gradientBacktrackReplayHref(config,step),
    loss:frame.run.loss,gradient:frame.run.gradient,trials:currentTrials,
    fixed:frame.fixed,fixedPath:frame.fixedPath,adaptivePath:frame.adaptivePath};
}
