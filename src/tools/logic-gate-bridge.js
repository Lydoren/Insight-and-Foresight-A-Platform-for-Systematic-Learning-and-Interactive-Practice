import { gates } from '../labs/logic-gate-model.js';

export const logicGateExerciseId = 'logic-gate-trace';
const gateTypes = ['AND', 'OR', 'XOR'];
const lastRow = 7;
const replayRoute = '#/experiments/gates/replay/';

export function logicGateRows(gate) {
  if (!gateTypes.includes(gate)) return [];
  return Array.from({ length: lastRow + 1 }, (_, step) => gates({gate},step));
}

export function readLogicGateReplay(token) {
  const match = typeof token === 'string' && /^(and|or|xor)\.([0-7])$/u.exec(token);
  if (!match || match[0] !== token) return null;
  return { parameters:{gate:match[1].toUpperCase()}, step:Number(match[2]) };
}

export function logicGateCodingHref(parameters, step) {
  const gate = parameters?.gate;
  if (!gateTypes.includes(gate) || !Number.isInteger(step) || step < 0 || step > lastRow) return null;
  return '#/code/' + logicGateExerciseId + '/trace/' + gate.toLowerCase() + '.' + step;
}

export function logicGateCodingCase(token) {
  const replay = readLogicGateReplay(token);
  if (!replay) return null;
  const { gate } = replay.parameters;
  const rows = logicGateRows(gate);
  return {
    input: {gate,inputs:rows.map(({a,b,c}) => [a,b,c])},
    expected: rows.map(({first,output}) => ({first,output})),
    replay: { href:replayRoute + token, label:'回真值表实验查看原选中行' },
    note: '练习核对该门型的全部八行，包含第一级和最终输出。返回实验会恢复原先选中的行。',
  };
}
