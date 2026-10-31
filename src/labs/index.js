import { mountSimulation as mountClassic, miniSVG as classicMiniSVG } from './simulations.js';
import { mountScience, scienceMiniSVG } from './science.js';
import { mountExtension, extensionMiniSVG } from './extension.js';
import { mountAdvanced, advancedMiniSVG } from './advanced.js';
import { advancedDefinitions } from './advanced-config.js';
import { extensionDefinitions } from './extension-config.js';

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
  ...Object.fromEntries(Object.entries(advancedDefinitions).map(([key,value])=>[key,{label:value.label,subject:value.subject}])),
  ...Object.fromEntries(Object.entries(extensionDefinitions).map(([key,value])=>[key,{label:value.label,subject:value.subject}])),
});

const scienceTypes = new Set(['motion', 'pendulum', 'circuit', 'regression', 'sampling']);
export function mountSimulation(host, type, options = {}) {
  if (Object.hasOwn(advancedDefinitions,type)) return mountAdvanced(host,type,options);
  if (Object.hasOwn(extensionDefinitions,type)) return mountExtension(host,type,options);
  const wrapped = { ...options, onSave: typeof options.onSave === 'function' ? record => options.onSave({ ...record, result: { ...record.result, observation: host.querySelector('[data-existing-observation]')?.value.trim() || '' } }) : undefined };
  const cleanup = scienceTypes.has(type) ? mountScience(host, type, wrapped) : mountClassic(host, type, wrapped);
  const guide = {derivative:'先预测 Δx 接近 0 时割线斜率的变化，再调节参数验证。哪些条件下不能直接把平均变化率当作瞬时变化率？',vector:'先估计合向量的方向，再改变一个分量。试着找出两个非零向量相加等于零的条件。',function:'保持 a 不变，只改变 b；顶点的横坐标和图像的对称性怎样变化？',matrix:'比较单位矩阵、旋转矩阵与行列式为零的矩阵，观察面积与维度是否保持。',binary:'寻找一个数组中不存在的数，记录左右边界如何越过；为什么必须先排序？',sort:'分别记录冒泡与选择排序的比较过程，区分“比较次数”与“交换次数”。',motion:'把加速度设为负值，找出速度变为零的时刻；位置在此之后会如何变化？',pendulum:'把摆长增为四倍，周期是否也是四倍？再观察大摆角时近似条件的提示。',circuit:'保持电源电压不变，对比串联与并联；解释每个电阻上的电压、电流为什么不同。',regression:'保持多数数据不变，移动一个点；比较斜率和 R²，讨论高 R² 能否证明因果关系。',sampling:'加入一个特别大的观测值，比较均值、样本标准差与总体口径标准差。'}[type];
  const observation = document.createElement('section'); observation.className='lab-observation lab-existing-observation';
  const label=document.createElement('label');label.textContent='观察与解释';label.htmlFor='existing-observation-'+type;
  const prompt=document.createElement('p');prompt.textContent=guide||'比较两组参数，解释结果的差异。';
  const input=document.createElement('textarea');input.id=label.htmlFor;input.dataset.existingObservation='';input.maxLength=800;input.placeholder='记录观察后，点击上方“保存实验记录”一同保存。';
  observation.append(label,prompt,input);host.append(observation);
  return ()=>{cleanup?.();observation.remove();};
}
export function miniSVG(type) {
  if (Object.hasOwn(advancedDefinitions,type)) return advancedMiniSVG(type);
  if (Object.hasOwn(extensionDefinitions,type)) return extensionMiniSVG(type);
  return scienceTypes.has(type) ? scienceMiniSVG(type) : classicMiniSVG(type);
}
