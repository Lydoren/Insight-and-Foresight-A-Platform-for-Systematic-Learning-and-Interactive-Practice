import { defaultTlbCapacity, otherTlbCapacity, parseMemoryTrace, simulateVirtualMemory, tlbCapacities, virtualMemoryScenarios } from './virtual-memory.js';

export const pagingExerciseId = 'page-fault-counter';
const replayRoute = '#/experiments/virtualMemoryTrace/replay/';
const frameCounts = [2, 3, 4];
const policies = ['FIFO', 'LRU'];

function playbackConfig({ trace, frameCount, policy, tlbCapacity = defaultTlbCapacity, compareTlbCapacity = otherTlbCapacity(tlbCapacity) } = {}, step) {
  if (typeof trace !== 'string' || trace.length > 240 || !frameCounts.includes(frameCount)
      || !policies.includes(policy) || !Number.isInteger(step)) return null;
  if (!tlbCapacities.includes(tlbCapacity) || !tlbCapacities.includes(compareTlbCapacity) || tlbCapacity === compareTlbCapacity) return null;
  const { accesses, error } = parseMemoryTrace(trace);
  if (error || accesses.length === 0 || step < 0 || step > accesses.length) return null;

  const canonicalTrace = accesses.map(({op,address}) => op + address).join(' ');
  const scenario = virtualMemoryScenarios.find(item => item.trace === canonicalTrace)?.id ?? 'custom';
  const parameters = { scenario, trace: canonicalTrace, frameCount, policy };
  if (tlbCapacity !== defaultTlbCapacity || compareTlbCapacity !== otherTlbCapacity(defaultTlbCapacity)) {
    Object.assign(parameters, { tlbCapacity, compareTlbCapacity });
  }
  return { parameters, step, accesses };
}

function configToken({ parameters, step }) {
  const { scenario, trace, frameCount, policy, tlbCapacity, compareTlbCapacity } = parameters;
  const record = scenario === 'custom' ? 'custom.' + trace.toLowerCase().replaceAll(' ', '_') : scenario;
  const fields = [frameCount, policy.toLowerCase(), step];
  if (tlbCapacity !== undefined) fields.push('tlb' + tlbCapacity + 'c' + compareTlbCapacity);
  return [...fields, record].join('.');
}

function decodePagingConfig(token) {
  if (typeof token !== 'string' || token.length > 144) return null;
  const match = /^([2-4])\.(fifo|lru)\.(0|[1-9]\d?)\.(?:tlb([1-4])c([1-4])\.)?([a-z0-9_.]+)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, frameCount, policy, step, tlb, compare, record] = match;
  const trace = record.startsWith('custom.')
    ? record.slice(7).replaceAll('_', ' ')
    : virtualMemoryScenarios.find(item => item.id === record)?.trace;
  const config = playbackConfig({ trace, frameCount: Number(frameCount), policy: policy.toUpperCase(),
    tlbCapacity: tlb && Number(tlb), compareTlbCapacity: compare && Number(compare) }, Number(step));
  return config && configToken(config) === token ? config : null;
}

export function readPagingReplay(token) {
  const config = decodePagingConfig(token);
  return config ? { parameters: config.parameters, step: config.step } : null;
}

export function pagingCodingHref(parameters, step) {
  const config = playbackConfig(parameters ?? {}, step);
  return config ? '#/code/' + pagingExerciseId + '/trace/' + configToken(config) : null;
}

export function pagingReplayHref(parameters, step) {
  const config = playbackConfig(parameters ?? {}, step);
  return config ? replayRoute + configToken(config) : null;
}

export function pagingCodingCase(token) {
  const config = decodePagingConfig(token);
  if (!config) return null;
  const { accesses, parameters } = config;
  const { frameCount, policy } = parameters;
  const steps = simulateVirtualMemory(accesses, { frameCount, policy: 'FIFO' }).slice(1);
  const eligible = steps.filter(frame => frame.outcome === 'resident' || frame.outcome === 'fault');
  const note = '代码题用 FIFO 核对整条记录中的可访问页。写保护、未映射和地址越界的请求已排除。'
    + '返回实验会恢复' + (policy === 'LRU' ? '原先的 LRU 策略' : '原先的 FIFO 策略') + '和播放步。';
  return {
    input: { capacity: frameCount, pages: eligible.map(frame => frame.page) },
    expected: { faults: steps.at(-1).stats.faults, evicted: eligible.flatMap(frame => frame.evicted === null ? [] : [frame.evicted]) },
    replay: { href: replayRoute + token, label: '回虚拟内存实验查看离开时的步骤' },
    note,
  };
}
