import { check, example, links, starters } from './coding-exercise-definition.js';

const region = (count, squaredError) => ({ count, squaredError });
const result = (denominator, border, interior, firstMismatch = null) => ({
  denominator, border: region(...border), interior: region(...interior), firstMismatch,
});
const input = (pixels, kernel, padding, candidate) => ({ pixels, kernel, padding, candidate });

export const filterReferenceAudit = {
  id: 'filter-reference-audit',
  title: '定位卷积图框与内部的误差',
  level: 'research',
  summary: '用独立灰度窗口核对另一个滤波实现，找出第一处差异并按图框与内部累计平方误差。',
  task: '实现图像滤波测试工具。为每个坐标重新计算期望分子，核对待测程序提供的分子，分别报告图框和内部的差异。',
  input: '输入含等尺寸矩阵 pixels 与 candidate、kernel 和 padding。pixels 是 8 位灰度原图，candidate 中每格是待测程序归一化前的分子。kernel 为 box 或 binomial，padding 为 zero 或 replicate。',
  output: '返回 denominator、border、interior、firstMismatch。两区各有 count（像素数）和 squaredError（分子差的平方和）。firstMismatch 是按行扫描的第一处不一致的零基 [行,列]，全部通过时为 null。',
  constraints: [
    '矩阵为 1～12 行、1～12 列。原始灰度为 0～255，待测分子为 −4096～8192 的整数。',
    'box 对每轴使用 [1,1,1]，共同分母 9。binomial 对每轴使用 [1,2,1]，共同分母 16。二维权重是两轴相应权重的乘积。',
    '核覆盖当前格上下左右各一格。zero 的越界样本为 0，replicate 把行、列各自限制在有效索引。',
    '首行、末行、首列、末列的格归 border，每格只记一次。剩余格归 interior，空区两项数字均为 0。',
  ],
  pseudocode: [
    '选用对应的一维权重。对每一格遍历 3×3 偏移，用边界规则读取灰度。',
    '每个灰度乘对应行与列权重的积，累加得到期望分子。将候选分子减去期望值后平方。',
    '按当前格是否接触图框累计计数和平方误差，首次发现分子不一致时记下坐标。',
  ],
  hints: [
    '保持整数，先核对分子。需要换回灰度均方误差时，再在报告中除以分母平方和本区像素数。',
    '只有一行或一列也沿正负偏移读取，越界按策略处理。每个像素在统计上只属于一个区域。',
  ],
  links: links('cs-image-verification', 'cs-image-verification-partitioned-error', 'n-cs-image-verification-partitioned-error', {
    lab: '#/experiments/imageConvolution/from/n-cs-image-verification-partitioned-error',
  }),
  starters: starters('const { pixels, kernel, padding, candidate } = input;',
    'pixels, kernel, padding, candidate = (input[k] for k in ("pixels", "kernel", "padding", "candidate"))'),
  cases: [
    example('常量图只在零填充边界出现差异',
      input([[9,9,9],[9,9,9],[9,9,9]], 'box', 'zero', [[81,81,81],[81,81,81],[81,81,81]]),
      result(9, [8,11016], [1,0], [0,0])),
    example('一行加权样本与复制边界',
      input([[2,4,6]], 'binomial', 'replicate', [[40,64,96]]),
      result(16, [3,64], [0,0], [0,2])),
    check('中点脉冲完整通过',
      input([[0,0,0],[0,16,0],[0,0,0]], 'binomial', 'zero', [[16,32,16],[32,64,32],[16,32,16]]),
      result(16, [8,0], [1,0])),
    check('两区分别累加并保留第一处差异',
      input([[0,0,0],[0,16,0],[0,0,0]], 'binomial', 'replicate', [[16,32,16],[32,60,36],[16,32,16]]),
      result(16, [8,16], [1,16], [1,1])),
    check('单个像素的零填充',
      input([[7]], 'box', 'zero', [[63]]),
      result(9, [1,3136], [0,0], [0,0])),
    check('单列与边缘复制保持三行次序',
      input([[1],[9],[4]], 'box', 'replicate', [[33],[42],[51]]),
      result(9, [3,0], [0,0])),
    check('候选负分子也按规定计入差异',
      input([[0,0],[0,0]], 'binomial', 'replicate', [[0,0],[-7,0]]),
      result(16, [4,49], [0,0], [1,0])),
  ],
};
