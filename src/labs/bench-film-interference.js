import { benchScene, benchText } from './bench-scene.js';

const reflectionInk='#35614c';
const cursorInk='#a1582b';
const grid='#d8d2c4';
const totalSteps=80;
const limits=[['200','0–200 nm'],['400','0–400 nm'],['600','0–600 nm'],['800','0–800 nm']];
const show=(value,digits=2)=>Number(value.toFixed(digits)).toString();

export const filmInterferenceDefinition={
  subject:'physics',
  label:'薄膜厚度与反射明暗',
  courseId:'physics-wave-optics',
  chapterId:'physics-wave-optics-fringe-measurement',
  instrument:true,
  intro:'逐点扫描薄膜厚度，比较光程和界面反射怎样一起决定明暗。',
  fields:[['wavelength','真空波长 λ',450,700,1,600,'nm'],['index','薄膜折射率 n',1,2,.01,1.5,'']],
  select:['limit','厚度范围',limits,'400'],
  presets:[['水膜 532 nm',{wavelength:532,index:1.33}],['无折射率差',{index:1}],['高折射率 600 nm',{wavelength:600,index:2}]],
  metrics:[['thickness','当前物理厚度','nm'],['reflectance','反射功率比例','%'],
    ['transmittance','透射功率比例','%'],['opticalCycles','往返相位（整周）','']],
  frameInterval:105,
  formula:'φ=4πnd/λ；r₀²=((n−1)/(n+1))²；R=P/[(1−r₀²)²+P]，其中 P=4r₀²sin²(φ/2)。',
  assumption:'空气–无吸收透明薄膜–空气，正常入射、均匀厚度和单色相干光。示意图将重叠光路横向错开显示。反射图按真实计算比例绘制；厚度扫点之间不做独立测量。',
  guide:'改变波长时检查暗谷间距，改变薄膜折射率时比较峰高。再令折射率为 1，观察界面消失后整条曲线。',
};

function bounded(value,min,max,fallback) {
  return Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : fallback;
}

function reflectionAt(thickness,wavelength,index,singleInterface) {
  const opticalCycles=2*index*thickness/wavelength;
  const sine=Math.sin(Math.PI*opticalCycles);
  const potential=Math.abs(sine)<1e-12 ? 0 : 4*singleInterface*sine**2;
  const reflectance=potential/((1-singleInterface)**2+potential);
  const transmittance=(1-singleInterface)**2/((1-singleInterface)**2+potential);
  return {thickness,opticalCycles,reflectance,transmittance};
}

export function filmInterference(parameters={},frame=0) {
  const wavelength=bounded(parameters.wavelength,450,700,600);
  const index=bounded(parameters.index,1,2,1.5);
  const limit=Number(limits.find(([value])=>value===parameters.limit)?.[0]||400);
  const step=Math.round(bounded(frame,0,totalSteps,0));
  const singleInterface=((index-1)/(index+1))**2;
  const period=wavelength/(2*index);
  const points=Array.from({length:step+1},(_,i)=>reflectionAt(i*limit/totalSteps,wavelength,index,singleInterface));
  const current=points.at(-1);
  const peakReflectance=4*singleInterface/(1+singleInterface)**2;
  const checks=[
    {label:'无吸收模型的 R+T', actual:current.reflectance+current.transmittance,expected:1,
      pass:Math.abs(current.reflectance+current.transmittance-1)<1e-12},
  ];
  const explanation=index===1 ? '薄膜与周围折射率相同，两个界面均不反射。'
    : '厚度 '+show(current.thickness)+' nm，反射 '+show(100*current.reflectance,3)+'%，相邻反射谷相距 '+show(period)+' nm。';
  return {wavelength,index,limit,step,totalSteps,points,...current,singleInterface,period,peakReflectance,checks,explanation};
}

function line(x1,y1,x2,y2,stroke,attributes='') {
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+attributes+'/>';
}

function arrow(x1,y1,x2,y2,stroke,width=2.6) {
  const angle=Math.atan2(y2-y1,x2-x1);
  const wing=offset=>[x2-10*Math.cos(angle+offset),y2-10*Math.sin(angle+offset)].join(',');
  return line(x1,y1,x2,y2,stroke,'stroke-width="'+width+'" stroke-linecap="round"')
    +'<path fill="'+stroke+'" d="M'+x2+','+y2+' L'+wing(.45)+' '+wing(-.45)+' Z"/>';
}

function beamColor(wavelength) {
  const hue=wavelength<=500 ? 250-(wavelength-450)*1.46
    : wavelength<=580 ? 177-(wavelength-500)*1.61 : 48-(wavelength-580)*.4;
  return 'hsl('+hue+' 58% 37%)';
}

export function filmInterferenceVisual(_parameters,r) {
  const left=378,right=742;
  const label=(x,y,value,attr='')=>benchText(x,y,value,'font-size="16" '+attr);
  const depth=25+r.thickness/r.limit*42;
  const filmTop=111,filmBottom=filmTop+depth;
  const beam=beamColor(r.wavelength);
  const ray=r.index===1 || r.thickness===0 ? arrow(left+92,51,left+92,filmBottom+20,beam)
    : arrow(left+36,66,left+92,filmTop,beam)
    +arrow(left+92,filmTop,left+140,66,cursorInk)
    +arrow(left+92,filmTop,left+127,filmBottom,beam)
    +arrow(left+127,filmBottom,left+162,filmTop,beam)
    +arrow(left+162,filmTop,left+209,66,cursorInk)
    +label(left+145,76,'R₁','font-weight="650"')+label(left+214,76,'R₂','font-weight="650"');
  const film='<rect x="'+left+'" y="'+filmTop+'" width="'+(right-left)+'" height="'+depth
    +'" rx="2" fill="#bed7c488" stroke="#709385"/>'
    +label(right-9,filmTop-12,'空气','text-anchor="end"')
    +label(right-9,filmTop+Math.min(depth-4,27),r.thickness===0?'扫厚度起点：0 nm':'薄膜 n='+show(r.index),'text-anchor="end" font-weight="650"')
    +label(right-9,filmBottom+20,'空气','text-anchor="end"');
  const top=243,bottom=409;
  const X=d=>left+(right-left)*d/r.limit;
  const Y=ratio=>bottom-(bottom-top)*ratio/.4;
  const axes=[0,.1,.2,.3,.4].map(v=>line(left,Y(v),right,Y(v),grid)
    +label(left-10,Y(v)+5,show(v*100),'text-anchor="end"')).join('')
    +[0,.25,.5,.75,1].map(f=>line(X(f*r.limit),top,X(f*r.limit),bottom,grid)
      +label(X(f*r.limit),bottom+25,show(f*r.limit),'text-anchor="middle"')).join('');
  const curve='<polyline fill="none" stroke="'+reflectionInk+'" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="'
    +r.points.map(p=>X(p.thickness)+','+Y(p.reflectance)).join(' ')+'"/>';
  const x=X(r.thickness),y=Y(r.reflectance);
  const cursor=line(x,top,x,bottom,cursorInk,'stroke-width="2" stroke-dasharray="4 4"')
    +'<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+cursorInk+'" opacity=".2"/>'
    +'<circle cx="'+x+'" cy="'+y+'" r="5.6" fill="'+cursorInk+'" stroke="#f7f1e6" stroke-width="2"/>';
  const drawing=benchText(left,35,'薄膜截面与相邻反射光','font-size="19" font-weight="650"')+film+ray
    +benchText(left,226,'反射功率 / %','font-size="19" font-weight="650"')+axes+curve+cursor
    +label(right,464,'厚度 / nm','text-anchor="end"');
  return benchScene('filmInterference',{label:'薄膜截面和反射读数随扫描厚度的变化。'+r.explanation,
    kicker:'当前厚度',value:show(r.thickness),unit:'nm',detail:'反射 '+show(100*r.reflectance,3)+'%',drawing});
}
