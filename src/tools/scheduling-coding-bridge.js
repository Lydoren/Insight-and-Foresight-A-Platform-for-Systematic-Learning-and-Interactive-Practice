import { parseSchedulingWorkload, schedulingScenarios, simulateScheduling } from './cpu-scheduling.js';

export const schedulingExerciseId = 'scheduler-log-metrics';
const replayRoute = '#/experiments/scheduler/replay/';
const codeRoute = '#/code/' + schedulingExerciseId + '/trace/';
const modes = { fcfs: 'fcfs', rr: 'round-robin' };

export const schedulingWorkloadText = tasks =>
  tasks.map(({id,arrival,bursts}) => id + ' ' + arrival + ' ' + bursts.join('/')).join('\n');

export function schedulingLogCase(tasks, report) {
  return {
    input: {
      jobs: tasks.map(({id,arrival}) => ({id,arrival})),
      runs: report.timeline.filter(segment => segment.task !== null).map(({task,start,end}) => ({id:task,start,end})),
    },
    expected: report.summary.map(({id,response,turnaround,cpu}) => ({id,response,turnaround,cpu})),
  };
}

function schedulingConfig({workload, scenario, mode, quantum} = {}, step) {
  if (!Object.values(modes).includes(mode) || !Number.isInteger(quantum) || quantum < 1 || quantum > 6
      || !Number.isInteger(step) || step < 0) return null;
  const preset = schedulingScenarios.find(item => item.id === scenario);
  const source = workload ?? (preset && schedulingWorkloadText(preset.tasks));
  if (typeof source !== 'string' || source.length > 260) return null;
  const { tasks, error } = parseSchedulingWorkload(source);
  if (error) return null;
  const canonicalWorkload = schedulingWorkloadText(tasks);
  const matchingPreset = schedulingScenarios.find(item => schedulingWorkloadText(item.tasks) === canonicalWorkload);
  const report = simulateScheduling(tasks, {mode,quantum});
  if (step >= report.frames.length) return null;
  return {
    parameters: {scenario: matchingPreset?.id ?? 'custom', workload: canonicalWorkload, mode, quantum},
    step, tasks, report,
  };
}

function configToken({parameters, step, tasks}) {
  const { scenario, mode, quantum } = parameters;
  const record = scenario === 'custom'
    ? 'custom.' + tasks.map(({id,arrival,bursts}) => [id,arrival,...bursts].join('-')).join('_')
    : scenario;
  return [mode === 'round-robin' ? 'rr' : 'fcfs',quantum,step,record].join('.');
}

function decodeSchedulingConfig(token) {
  if (typeof token !== 'string' || token.length > 160) return null;
  const match = /^(rr|fcfs)\.([1-6])\.(0|[1-9]\d{0,2})\.([A-Za-z0-9_.-]+)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, mode, quantum, step, record] = match;
  const workload = record.startsWith('custom.') ? record.slice(7).split('_').map(task => {
    const [id,arrival,...bursts] = task.split('-');
    return id + ' ' + (arrival ?? '') + ' ' + bursts.join('/');
  }).join('\n') : null;
  const config = schedulingConfig({scenario:record,workload,mode:modes[mode],quantum:Number(quantum)},Number(step));
  return config && configToken(config) === token ? config : null;
}

export function readSchedulingReplay(token) {
  const config = decodeSchedulingConfig(token);
  return config ? {parameters:config.parameters,step:config.step} : null;
}

export function schedulingCodingHref(parameters, step) {
  const config = schedulingConfig(parameters ?? {},step);
  return config ? codeRoute + configToken(config) : null;
}

export function schedulingReplayHref(parameters, step) {
  const config = schedulingConfig(parameters ?? {},step);
  return config ? replayRoute + configToken(config) : null;
}

export function schedulingCodingCase(token) {
  const config = decodeSchedulingConfig(token);
  if (!config) return null;
  return {
    ...schedulingLogCase(config.tasks,config.report),
    replay: {href:replayRoute + token,label:'回调度实验查看离开时的事件'},
    note: '代码题核对完整调度日志，输入仅保留占用 CPU 的片段。返回实验会恢复离开时的设置和事件步骤。',
  };
}
