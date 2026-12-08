export const calculusModes = [
  { id:'slope', title:'变化率', heading:'核对割线与切线', parameter:'间距 Δx', min:.25, max:2, step:.25, initial:1.5, lesson:'#/learn/math-calculus/derivative', exercise:'#/experiments/derivative' },
  { id:'approximation', title:'局部近似', heading:'检查切线近似的误差', parameter:'间距 Δx', min:.25, max:2, step:.25, initial:1.5, lesson:'#/learn/math-local-approximation/math-local-approximation-quadratic-correction', exercise:'#/experiments/taylor' },
  { id:'integral', title:'积分累积', heading:'累加矩形的面积', parameter:'等分数量', min:2, max:12, step:1, initial:4, lesson:'#/learn/math-numerical/numerical-integral', exercise:'#/experiments/integral/from/x-numerical-integral' },
  { id:'gradient', title:'下降方向', heading:'检验一步是否降低目标', parameter:'步长 t', min:.0625, max:.5, step:.0625, initial:.125,
    lesson:'#/learn/math-gradient-methods/math-gradient-methods-backtracking', exercise:'#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking',
    code:'#/code/gradient-backtrack-step' },
];
export const square = x => x*x;
export const quadraticLoss = (x,y) => (x*x+8*y*y)/2;

const bounded = (value, min, max, initial) =>
  Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : initial;

export function calculusPreview(mode, x, value) {
  const settings = calculusModes.find(item=>item.id===mode) ?? calculusModes[0];
  const start = bounded(x,-2,2,1);
  const parameter = bounded(value,settings.min,settings.max,settings.initial);
  const result = { mode:settings.id, start, parameter };
  if (settings.id==='gradient') {
    const point = [start,1];
    const next = [start*(1-parameter),1-8*parameter];
    return { ...result, point, next, gradient:[start,8],
      before:quadraticLoss(...point), after:quadraticLoss(...next) };
  }
  if (settings.id==='integral') {
    const count=Math.round(parameter);
    const end=start+1.5;
    const width=(end-start)/count;
    const rectangles=Array.from({length:count},(_,index)=>{
      const left=start+index*width;
      return { left, right:left+width, height:square(left+width/2) };
    });
    const estimate=rectangles.reduce((sum,item)=>sum+(item.right-item.left)*item.height,0);
    const exact=(end**3-start**3)/3;
    return { ...result, end, rectangles, estimate, exact, error:Math.abs(exact-estimate) };
  }
  const end=start+parameter;
  const tangent=2*start;
  const secant=(square(end)-square(start))/parameter;
  const linear=square(start)+tangent*parameter;
  return { ...result, end, tangent, secant, linear, actual:square(end),
    error:Math.abs(square(end)-linear) };
}
