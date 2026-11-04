import { comparisons } from '../content/comparisons.js';
export function compareMethods(subject, parameter) {
  const config=comparisons[subject];
  if(!config||!Number.isInteger(parameter)||parameter<config.min||parameter>config.max)throw new RangeError('参数超出范围');
  const n=parameter;
  if(subject==='math'){
    const h=2/n,x=Array.from({length:n+1},(_,i)=>i*h),y=x.map(v=>v*v);
    const left=h*y.slice(0,-1).reduce((a,b)=>a+b,0),trap=left+h*(y[n]-y[0])/2;
    return {values:[left,trap],extra:[Math.abs(left-8/3),Math.abs(trap-8/3)],series:[x,y],note:'精确积分 = 8/3；采样点数分别为 '+n+' 与 '+(n+1)+'。'};
  }
  if(subject==='cs'){
    let lo=0,hi=n-1;const visited=[];
    while(lo<=hi){const mid=Math.floor((lo+hi)/2);visited.push(mid+1);if(mid+1===n)break;lo=mid+1;}
    return {values:[n,visited.length],extra:['无需有序','有序且可随机访问'],series:visited,note:'二分实际访问的元素：'+visited.join(' → ')+'。'};
  }
  if(subject==='physics'){
    const parallel=n/(n+1),measured=12*parallel/(1+parallel);
    return {values:[6,measured],extra:['0%',((6-measured)/6*100).toFixed(2)+'%'],series:[1,parallel],note:'下端并联等效电阻 = '+parallel.toFixed(4)+' kΩ；R并 = R表 / (1 + R表)。'};
  }
  const actual=[10,12,14+n,16,18],a=[actual[2],actual[3]],b=[(actual[0]+actual[1]+actual[2])/3,(actual[1]+actual[2]+actual[3])/3];
  const mae=pred=>pred.reduce((sum,v,i)=>sum+Math.abs(v-actual[i+3]),0)/2;
  return {values:[mae(a),mae(b)],extra:[a.join(' / '),b.map(v=>v.toFixed(2)).join(' / ')],series:[actual,a,b],note:'评价只使用第 4、5 日；所有预测均排除当天真实值。'};
}
