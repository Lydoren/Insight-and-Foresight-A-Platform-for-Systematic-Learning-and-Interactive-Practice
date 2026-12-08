import { check, example, links, starters } from './coding-exercise-definition.js';

const input = (point, kappa, initialStep, armijo = 0.25, shrink = 0.5) => ({ point, kappa, initialStep, armijo, shrink });
const output = (step, next, loss, rejected = []) => ({ step, next, loss, rejected });
const round = value => Math.floor(value * 1e6 + 0.5) / 1e6;
const exhausted = Array.from({ length: 24 }, (_, attempt) => round(16 * 0.9 ** attempt));

export const gradientBacktrackStep = {
  id: 'gradient-backtrack-step',
  title: '用回溯准则接受一次梯度更新',
  level: 'algorithms',
  summary: '固定起点和梯度，比较实际目标值与预计降幅，记录被拒绝的步长和最终结果。',
  task: '实现一次梯度下降的回溯搜索。优化器需要返回首个可用步长以及下一点，方便同伴从同一个起点重放全部试探。',
  input: '对象含 point:[x,y]、kappa、initialStep、armijo、shrink。目标为 f(x,y)=(x²+kappa·y²)/2，梯度为 [x,kappa·y]。initialStep 是第一个候选步长，armijo 是要求达到的一阶降幅比例，shrink 是试探失败后的缩放比例。',
  output: '返回 {step,next,loss,rejected}。step 为接受的步长，next 为下一点，loss 为其目标值，rejected 为按顺序被拒绝的步长数组。',
  constraints: [
    '两个坐标为 −16 至 16 的有限数，kappa 为 1 至 64。initialStep 为 1/64 至 16，armijo 为 0.05 至 0.95，shrink 为 0.1 至 0.9。',
    '从同一出发点和同一梯度试探，至多进行 24 次。候选的实际目标值不超过 f(起点)−armijo×t×梯度平方和时接受。',
    '梯度为零时直接返回 step=0、next=起点、loss=0、rejected=[]。试探耗尽且均被拒绝时返回 step=null，保留起点与起点目标值，并返回 24 个已拒绝步长。',
    '使用未舍入的值计算与判定。返回的数值用 floor(value×10⁶+0.5)/10⁶ 保留六位。',
  ],
  pseudocode: [
    '计算一次起点的目标、梯度和梯度平方和。若梯度为零，返回当前结果。',
    '从初始步长开始试探。每次由同一个起点走 t 步，重新计算候选目标和允许上限。',
    '达到接受条件时返回。否则记录步长后缩小，直到 24 次试探用完。',
  ],
  hints: [
    '每次试探都从同一起点出发，拒绝时只改变步长。等于上限的候选也视为通过。',
    '可以先打印前四次的候选目标和允许上限，核对后再返回需要的字段。',
  ],
  links: links('math-gradient-methods', 'math-gradient-methods-backtracking', 'n-math-gradient-methods-backtracking', {
    lab: '#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking',
  }),
  starters: starters('const { point, kappa, initialStep, armijo, shrink } = input;',
    'point, kappa, initial_step, armijo, shrink = (input[key] for key in ("point", "kappa", "initialStep", "armijo", "shrink"))'),
  cases: [
    example('实验默认起点拒绝前三个步长', input([0,1],8,1), output(0.125,[0,0],0,[1,0.5,0.25])),
    example('一次更新同时处理两个方向', input([1,1],2,0.25), output(0.25,[0.75,0.5],0.53125)),
    check('候选恰等于允许上限时接受', input([1,0],4,1,0.5), output(1,[0,0],0)),
    check('梯度为零时无需搜索', input([0,0],5,2), output(0,[0,0],0)),
    check('拒绝后保持原点，最后才舍入', input([1,1],8,0.5), output(0.125,[0.875,0],0.382813,[0.5,0.25])),
    check('四分之一缩放跳过中间步长', input([0,1],8,1,0.25,0.25), output(0.0625,[0,0.5],1,[1,0.25])),
    check('更高降幅要求需要更小步长',
      input([0,1],4,1,0.9), output(0.03125,[0,0.875],1.53125,[1,0.5,0.25,0.125,0.0625])),
    check('耗尽预算时保留起点和损失', input([0,1],64,16,0.95,0.9), output(null,[0,1],32,exhausted)),
  ],
};
