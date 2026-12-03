import test from 'node:test';
import assert from 'node:assert/strict';
import { units as mathUnits } from '../src/content/core-gap-math.js';
import { units as physicsUnits } from '../src/content/core-gap-physics.js';
import { conjugateGradient, conjugateGradientVisual } from '../src/labs/bench-conjugate-gradient.js';
import { filmInterference, filmInterferenceVisual } from '../src/labs/bench-film-interference.js';

const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,a+' != '+b);
const dot=([x,y],[X,Y])=>x*X+y*Y;
const choices=({questions})=>questions.map(q=>q.choices[q.answer]);

test('数学新增题用方向内积、累计概率和区域质量独立验算',()=>{
  const [cg,markov,measure]=[
    'math-numerical-linear-sequential-and-sparse-updates','math-markov-first-passage-time','math-measure-convergence-theorems',
  ].map(chapterId=>mathUnits.find(unit=>unit.chapterId===chapterId));
  const apply=([x,y])=>[3*x,6*y];
  const direction=[1,1];
  near(dot(direction,direction)/dot(direction,apply(direction)),2/9);
  near(dot([2,1],[2*2,-8]),0);
  assert.notEqual(dot([2,1],[2,-1]),0);
  assert.deepEqual(choices(cg),['2/9','(2,−1)','1/16']);
  let currentA=1,currentB=0,success=0,waiting=0;
  for(let i=0;i<100;i++){
    success+=currentA*.25+currentB*.5;
    waiting+=currentA+currentB;
    [currentA,currentB]=[currentB*.25,currentA*.5];
  }
  near(success,4/7);
  near(waiting,12/7);
  near(Array.from({length:70},(_,i)=>(1/3)*.5**i).reduce((a,b)=>a+b,0),2/3);
  near(Array.from({length:100},(_,i)=>.75**i).reduce((a,b)=>a+b,0),4);
  assert.deepEqual(choices(markov),['2/3','4','1/2']);
  for(const n of [1,8,64,512]){
    near(n*n*(1/(n*n)),1);
    near(Math.sqrt(n)/n,1/Math.sqrt(n));
    assert.ok(1.5-1.5/n**(2/3)>=-1e-12);
  }
  assert.deepEqual(choices(measure),['g=x⁻¹ᐟ³','1','4/n']);
});

test('物理新增题由光学边界、像面单位与逐次控制更新独立验算',()=>{
  const [film,diffraction,control]=[
    'physics-wave-optics-fringe-measurement','physics-wave-optics-single-slit','physics-feedback-design-actuator-limits',
  ].map(chapterId=>physicsUnits.find(unit=>unit.chapterId===chapterId));
  const matrixPower=(n,phase)=>{
    const s=Math.sin(phase), c=Math.cos(phase);
    return (s*(1/n-n))**2/(4*c*c+(s*(1/n+n))**2);
  };
  near(matrixPower(2,Math.PI/2),.36);
  near(matrixPower(1.5,Math.PI/2),25/169);
  near(matrixPower(1.33,Math.PI/2),.07711257030552097);
  assert.deepEqual(choices(film),['90 nm','36%','200 nm']);
  near(1.22*600e-9/.006*1e6,122);
  near(1/(2*200)*1000,2.5);
  assert.deepEqual(choices(diffraction),['122 μrad','角不变，半径加倍','2.5 μm']);
  const sample=(e,I,gain)=>I+e*gain;
  near(sample(.4,.7,.5)+.4,1.3);
  near(sample(-.2,1.5,.5)-.2,1.2);
  assert.deepEqual(choices(control),['0.7','1.4','不能，还要观察内部积分或原始指令']);
});

test('共轭梯度方向按 A 内积正交，工具手算一致且历史不提前出现',()=>{
  const rotation=Math.PI/6;
  const c=Math.cos(rotation), s=Math.sin(rotation);
  const Adot=(k,[x,y])=>[(k*c*c+s*s)*x+(k-1)*s*c*y,(k-1)*s*c*x+(k*s*s+c*c)*y];
  for (const k of [1,2,12,36,100]) for(const x1 of [-4,0,3.8]) for(const x2 of [-3.9,0,2.8]){
    const params={condition:k,x1,x2};
    const state=conjugateGradient(params,2);
    assert.equal(state.cg.length,3);
    assert.equal(state.sd.length,3);
    const d0=state.cg[0].direction,d1=state.cg[1].direction;
    near(dot(d0,Adot(k,d1)),0,1e-6);
    near(state.cgEnergy,0,1e-22);
    assert.ok(state.cgResidual<=1e-10*(state.cg[0].residual||1));
    const energy=values=>values.map(f=>dot(f.point,Adot(k,f.point))/2);
    for(const values of [state.cg,state.sd]) {
      const direct=energy(values);
      direct.forEach((value,i)=>{
        near(values[i].energy,value);
        if(i>0) assert.ok(value<=direct[i-1]+1e-12);
      });
    }
    assert.deepEqual(conjugateGradient(params,1).cg,state.cg.slice(0,2));
    assert.deepEqual(conjugateGradient(params,1).sd,state.sd.slice(0,2));
  }
  const circle=conjugateGradient({condition:1},1);
  near(circle.sdEnergy,0,1e-24);
  assert.ok(conjugateGradient({condition:36},2).sdEnergy>.1);
});

test('薄膜逐点扫厚度，使用独立传输矩阵预测反射读数',()=>{
  for(const index of [1,1.15,1.33,1.5,1.91,2]) for(const wavelength of [450,532,600,700]) {
    const params={index,wavelength,limit:'400'};
    const mid=filmInterference(params,32), full=filmInterference(params,80);
    assert.deepEqual(mid.points,full.points.slice(0,33));
    for(const row of full.points) {
      const phase=2*Math.PI*index*row.thickness/wavelength;
      const real=2*Math.cos(phase);
      const imaginary=Math.sin(phase)*(index+1/index);
      const numerator=Math.sin(phase)*(1/index-index);
      near(row.reflectance,numerator*numerator/(real*real+imaginary*imaginary),1e-12);
      near(row.reflectance+row.transmittance,1);
      assert.ok(row.reflectance>=0&&row.reflectance<=.36);
    }
  }
  near(filmInterference({},20).thickness,100);
  near(filmInterference({},20).reflectance,25/169);
  assert.equal(filmInterference({},40).reflectance,0);
  near(filmInterference({index:1.33,wavelength:532},20).reflectance,.07711257030552097);
  assert.ok(filmInterference({index:1},80).points.every(p=>p.reflectance===0));
});

test('新实验在桌面与窄屏都以模型真实读数绘图，初始值和极端输入均可渲染',()=>{
  const previous=globalThis.matchMedia;
  try{
    for(const compact of [false,true]){
      globalThis.matchMedia=()=>({matches:compact});
      for(const frame of [-5,0,4,18,80,Infinity,NaN]){
        const cg=conjugateGradient({condition:100,x1:4,x2:-4},frame);
        const fi=filmInterference({index:2,wavelength:700,limit:'800'},frame);
        const math=conjugateGradientVisual({},cg);
        const physics=filmInterferenceVisual({},fi);
        assert.match(math,/bench-conjugateGradient\.jpg/);
        assert.match(physics,/bench-filmInterference\.jpg/);
        for(const svg of [math,physics]){
          assert.match(svg,compact?/viewBox="0 0 464 580"/:/viewBox="0 0 800 480"/);
          assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
        }
      }
    }
  }finally{globalThis.matchMedia=previous;}
});
