import { check, example, links, starters } from './coding-exercise-definition.js';

const cornerUv = [[0,0],[1,0],[0,1]];
const input = (weights, w, uv = cornerUv, size = [8,8]) => ({ weights, w, uv, size });
const output = (affineUv, perspectiveUv, texel) => ({ affineUv, perspectiveUv, texel });

export const perspectiveUvSample = {
  id: 'perspective-uv-sample',
  title: '复算透视 UV 与纹素坐标',
  level: 'algorithms',
  summary: '把三角形的屏幕权重和裁剪 w 变成正确的纹理坐标，查出最近读取的纹素。',
  task: '渲染工作台在选中的屏幕探针上显示两种插值。实现一个小函数，让同伴按相同顶点数据独立复算屏幕线性 UV、透视修正 UV 和最近纹素的编号。',
  input: '对象含 weights、w、uv、size。weights 和 w 按顶点顺序各给三个数，uv 为三个 [u,v] 数组，size 为纹理的 [宽,高]。u 向右，v 向下，纹素按零基 [列,行] 编号。',
  output: '返回 {affineUv,perspectiveUv,texel}。前两项各是 [u,v]，最后一项是透视 UV 在纹理中最近采样的 [列,行]。',
  constraints: [
    'weights 已从覆盖的三角形求得，每项非负，三项合计为 1。w 在 0.25 到 16 之间。UV 的每项在 −2 到 2 之间，纹理宽高均为 1～256 的整数。',
    '屏幕线性 UV 用原始权重加权。透视 UV 先将每个权重除以同一顶点的 w，再除以三个校正项的总和，最后用归一后的权重加权。',
    '计算纹素时使用尚未舍入的透视坐标。每轴先夹到 [0,1]，乘该轴纹理大小后向下取整，再限制到大小减一。',
    '输出的 UV 两轴各用 floor(x×1000000+0.5)/1000000 保留六位。取样完成后再舍入；texel 始终是整数。',
  ],
  pseudocode: [
    '用给定屏幕权重在三个顶点之间求 u 和 v 的加权和。',
    '将每项权重除以 w，并除以这三个值的和，然后再求一次加权 UV。',
    '用未舍入的透视 UV 查宽、高两轴的纹素位置，再按约定舍入显示值。',
  ],
  hints: [
    'u 对宽和列，v 对高和行。每轴单独限制，尤其是正好等于 1 时。',
    'w 相等时，两组显示坐标应该相同。校正后权重的和应仍为 1。',
    '双线性过滤是课程中的后续实验。此题按最近采样的整数编号判题。',
  ],
  links: links('cs-texture-mapping', 'cs-texture-mapping-perspective-interpolation', 'n-cs-texture-mapping-perspective-interpolation', {
    lab: '#/experiments/perspectiveUv/from/n-cs-texture-mapping-perspective-interpolation',
  }),
  starters: starters('const { weights, w, uv, size } = input;',
    'weights, w, uv, size = (input[key] for key in ("weights", "w", "uv", "size"))'),
  cases: [
    example('实验默认探针',
      input([0.25,0.25,0.5], [1,2,4]), output([0.25,0.5], [0.25,0.25], [2,2])),
    example('课内手算的 2/11 和 1/11',
      input([0.5,0.25,0.25], [1,2,4]), output([0.25,0.25], [0.181818,0.090909], [1,0])),
    check('同 w 与非正方形纹理',
      input([0.5,0.25,0.25], [3,3,3], cornerUv, [3,7]), output([0.25,0.25], [0.25,0.25], [0,1])),
    check('坐标正好为 1 时取最后一个纹素',
      input([0,1,0], [1,2,4], [[0,0],[1,1],[0,1]], [5,2]), output([1,1], [1,1], [4,1])),
    check('负 u 与大于 1 的 v 各自夹取',
      input([0.25,0.25,0.5], [1,2,4], [[-0.25,1.25],[-0.25,1.25],[-0.25,1.25]], [1,4]),
      output([-0.25,1.25], [-0.25,1.25], [0,3])),
    check('输出舍入前完成纹素定位',
      input([0,1,0], [1,1,1], [[0,0],[0.49999999,0.24999999],[0,1]]),
      output([0.5,0.25], [0.5,0.25], [3,1])),
    check('零权重的顶点不改变分母',
      input([0.5,0,0.5], [1,9,3], cornerUv, [5,8]), output([0,0.5], [0,0.25], [0,2])),
    check('同时重排所有顶点数据后结果一致',
      input([0.5,0.25,0.25], [4,1,2], [[0,1],[0,0],[1,0]]), output([0.25,0.5], [0.25,0.25], [2,2])),
  ],
};
