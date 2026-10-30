import { mountSimulation as mountClassic, miniSVG as classicMiniSVG } from './simulations.js';
import { mountScience, scienceMiniSVG } from './science.js';

export const labDefinitions = Object.freeze({
  derivative: { label: '割线与切线', subject: 'math' },
  vector: { label: '向量合成', subject: 'math' },
  function: { label: '二次函数', subject: 'math' },
  matrix: { label: '矩阵变换', subject: 'math' },
  binary: { label: '二分查找', subject: 'cs' },
  sort: { label: '排序比较', subject: 'cs' },
  motion: { label: '运动小车', subject: 'physics' },
  pendulum: { label: '单摆周期', subject: 'physics' },
  circuit: { label: '串并联电路', subject: 'physics' },
  regression: { label: '线性回归', subject: 'data' },
  sampling: { label: '样本统计', subject: 'data' },
});

const scienceTypes = new Set(['motion', 'pendulum', 'circuit', 'regression', 'sampling']);
export function mountSimulation(host, type, options = {}) {
  return scienceTypes.has(type) ? mountScience(host, type, options) : mountClassic(host, type, options);
}
export function miniSVG(type) {
  return scienceTypes.has(type) ? scienceMiniSVG(type) : classicMiniSVG(type);
}
