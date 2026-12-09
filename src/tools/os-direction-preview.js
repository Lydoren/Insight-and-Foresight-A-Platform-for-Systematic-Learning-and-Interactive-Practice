import { parseMemoryTrace, simulateVirtualMemory, virtualMemoryScenarios } from './virtual-memory.js';
import { reportSaveFrames } from './report-save-replay.js';
import { schedulingScenarios, simulateScheduling } from './cpu-scheduling.js';

export const osPreviewModes = [
  { id:'schedule', label:'任务调度', heading:'核对正在发生的事件',
    lesson:'#/learn/cs-os/cs-os-cpu-scheduling', lab:'#/experiments/scheduler/from/n-cs-os-cpu-scheduling', code:'#/code/scheduler-log-metrics' },
  { id:'memory', label:'内存地址', heading:'追踪一次地址转换',
    lesson:'#/learn/cs-memory/cs-memory-3', lab:'#/experiments/virtualMemoryTrace/from/n-cs-memory-3', code:'#/code/page-fault-counter' },
  { id:'io', label:'设备等待', heading:'核对阻塞、唤醒与调度',
    lesson:'#/learn/cs-io-systems/cs-io-systems-interrupt-to-ready', lab:'#/experiments/scheduler/from/n-cs-io-systems-interrupt-to-ready',
    code:'#/code/scheduler-log-metrics' },
  { id:'save', label:'写入边界', heading:'读到新版后，何时能确认',
    lesson:'#/learn/cs-file-systems/cs-file-systems-cache-and-flush', lab:'#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush',
    code:'#/code/report-save-recovery' },
];

const classroom = schedulingScenarios.find(scenario=>scenario.id==='classroom').tasks;
const ioTasks = schedulingScenarios.find(scenario=>scenario.id==='io').tasks;
const accesses = parseMemoryTrace(virtualMemoryScenarios.find(scenario=>scenario.id==='translation').trace).accesses;
export const defaultOsPreviewSettings = {
  scheduler:'round-robin', quantum:2, deviceDelay:5, tlbCapacity:2, replacement:'lru', method:'replace',
};

export function osTimeModel(id, settings = defaultOsPreviewSettings) {
  const chosen=osPreviewModes.find(mode=>mode.id===id) ?? osPreviewModes[0];
  if (chosen.id==='memory') {
    const frames=simulateVirtualMemory(accesses,{tlbCapacity:settings.tlbCapacity,policy:settings.replacement});
    return { chosen, frames, initial:1 };
  }
  if (chosen.id==='save') return { chosen, frames:reportSaveFrames(settings.method), initial:3 };
  const tasks=chosen.id==='io' ? ioTasks.map(task=>task.id==='A'
    ? { ...task, bursts:[task.bursts[0],settings.deviceDelay,task.bursts[2]] } : task) : classroom;
  const { frames,duration }=simulateScheduling(tasks,{mode:settings.scheduler, quantum:settings.quantum});
  return { chosen, frames, duration, initial:Math.min(1,frames.length-1) };
}
