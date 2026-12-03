import { benchScene, benchText } from './bench-scene.js';

const gasConstant=8.314462618;
const copper='#a05a27', blue='#355b93', pale='#fff9ef', grid='#dfd5c8';
const steps=64;
const textNumber=value=>String(Number(value.toPrecision(4)));

export const pistonProcessesDefinition = {
  subject:'physics', label:'等温与绝热膨胀',
  courseId:'physics-thermodynamics',chapterId:'physics-thermodynamics-heat-capacity-adiabatic',instrument:true,
  intro:'同样推开两只活塞，观察有热浴和隔热时压强、温度、体积功的变化。',
  fields:[['ratio','目标膨胀比',1,4,.1,2,'倍'],['pressure','初始压强',60,250,5,100,'kPa'],
    ['volume','初始体积',1,4,.1,2,'L'],['temperature','初始温度',260,360,5,300,'K'],['gamma','绝热指数 γ',1.1,1.7,.01,1.4,'']],
  presets:[['两倍体积',{ratio:2,gamma:1.4}],['四倍体积',{ratio:4,gamma:1.4}],['等体积',{ratio:1}]],
  metrics:[['volume','当前体积','L'],['isoWork','等温做功','J'],['adiWork','绝热做功','J'],['adiTemperature','绝热温度','K']],
  formula:'p等温=p₀/r；p绝热=p₀r⁻ᵞ；W等温=p₀V₀ln r；W绝热=p₀V₀(1−r¹⁻ᵞ)/(γ−1)。',
  assumption:'同初态下的两条可逆准静态理想气体路径，γ 恒定。气体对外做功为正，1 kPa·L=1 J。物质的量由 p₀V₀/(RT₀) 决定。等温与绝热膨胀到相同体积时，终压及终温一般不同。',
  guide:'先扫到两倍体积，比较两条线下的面积。再把绝热指数调大，查看隔热侧的温降和功。目标仍等于初始体积时，两边都没有做功。',
  frameInterval:60,
};

function clip(value,min,max,defaultValue) {
  return Number.isFinite(value)?Math.max(min,Math.min(max,value)):defaultValue;
}

export function pistonProcesses(parameters={},frame=0) {
  const ratio=clip(parameters.ratio,1,4,2);
  const pressure=clip(parameters.pressure,60,250,100);
  const initialVolume=clip(parameters.volume,1,4,2);
  const temperature=clip(parameters.temperature,260,360,300);
  const gamma=clip(parameters.gamma,1.1,1.7,1.4);
  const step=Number.isFinite(frame)?Math.max(0,Math.min(steps,Math.round(frame))):0;
  const volumeAt=position=>initialVolume*(1+(ratio-1)*position/steps);
  const path=Array.from({length:step+1},(_,j)=>{
    const volume=volumeAt(j);
    const scale=volume/initialVolume;
    return {volume,isoPressure:pressure/scale,adiPressure:pressure*scale**(-gamma)};
  });
  const state=path.at(-1);
  const scale=state.volume/initialVolume;
  const log=Math.log(scale),energyScale=pressure*initialVolume;
  const isoWork=energyScale*log;
  const adiWork=-energyScale*Math.expm1((1-gamma)*log)/(gamma-1);
  const adiTemperature=temperature*Math.exp((1-gamma)*log);
  const moles=energyScale/(gasConstant*temperature);
  const cv=gasConstant/(gamma-1);
  const energyBalance=moles*cv*(adiTemperature-temperature)+adiWork;
  const checks=[
    {label:'绝热内能变化与做功之和',actual:energyBalance,expected:'0 J',pass:Math.abs(energyBalance)<1e-9},
    {label:'相同体积下等温功不小于绝热功',actual:isoWork-adiWork,expected:'≥ 0 J',pass:isoWork-adiWork>=-1e-9},
  ];
  const explanation='当前体积 '+textNumber(state.volume)+' L。等温一侧通过热浴获得 '+textNumber(isoWork)
    +' J；隔热一侧降至 '+textNumber(adiTemperature)+' K，气体做功 '+textNumber(adiWork)+' J。';
  return {...state,step,totalSteps:steps,path,initialVolume,finalVolume:initialVolume*ratio,pressure,
    isoTemperature:temperature,adiTemperature,isoWork,adiWork,moles,energyBalance,checks,explanation};
}

export function pistonProcessesVisual(_parameters,result) {
  const extent=Math.max(result.finalVolume,result.initialVolume*1.25);
  const px=v=>382+372*v/extent;
  const ymax=result.pressure*1.05;
  const py=p=>328-247*p/ymax;
  const xTicks=[0,result.initialVolume,result.finalVolume]
    .filter((v,index,all)=>all.indexOf(v)===index)
    .map(v=>'<path d="M'+px(v)+' 81V328" stroke="'+grid+'" />'+benchText(px(v),350,textNumber(v),'font-size="15" text-anchor="middle"')).join('');
  const yTicks=[0,result.pressure/2,result.pressure].map(p=>'<path d="M382 '+py(p)+'H754" stroke="'+grid+'"/>'
    +benchText(377,py(p)+5,textNumber(p),'font-size="15" text-anchor="end"')).join('');
  const pathFor=(key,color,dash,opacity)=>{
    const coords=result.path.map(({volume,[key]:pressure},i)=>(i?'L':'M')+px(volume).toFixed(2)+','+py(pressure).toFixed(2)).join(' ');
    const lastX=px(result.volume),lastY=py(result[key]);
    const area=coords+' L'+lastX+',328 L'+px(result.initialVolume)+',328 Z';
    return '<path d="'+area+'" fill="'+color+'" opacity="'+opacity+'"/>'
      +'<path d="'+coords+'" fill="none" stroke="'+color+'" stroke-width="3.5" '+dash+'/>'
      +'<circle cx="'+lastX+'" cy="'+lastY+'" r="6" stroke="'+pale+'" stroke-width="2" fill="'+color+'"/>';
  };
  const line=(x,y,stroke,dash)=>'<path d="M'+x+' '+(y-5)+' h20" stroke="'+stroke+'" stroke-width="3" '+dash+'/>';
  const band=(y,name,work,temperature,ink,dash)=>'<rect x="335" y="'+(y-24)+'" width="443" height="34" rx="6" fill="'+ink+'" opacity=".10"/>'
    +line(348,y,ink,dash)+benchText(375,y,name,'fill="'+ink+'" font-weight="650"')
    +benchText(500,y,'W '+textNumber(work)+' J','fill="#493d31" font-size="16"')
    +benchText(658,y,'T '+textNumber(temperature)+' K','fill="#493d31" font-size="16"');
  const dashed='stroke-dasharray="6 4"';
  const drawing='<rect x="324" y="26" width="462" height="436" rx="9" fill="'+pale+'"/>'
    +benchText(348,54,'压强–体积与边界功','fill="#675541" font-size="21" font-weight="650"')
    +benchText(386,75,'压强（kPa）','font-size="15"')
    +xTicks+yTicks+'<path d="M382 81V328H754" fill="none" stroke="#8d7967" stroke-width="1.4"/>'
    +pathFor('isoPressure',copper,'',.20)+pathFor('adiPressure',blue,dashed,.23)
    +benchText(754,372,'体积（L）','font-size="15" text-anchor="end"')
    +band(409,'等温',result.isoWork,result.isoTemperature,copper,'')
    +band(449,'绝热',result.adiWork,result.adiTemperature,blue,dashed);
  return benchScene('pistonProcesses',{label:result.explanation,kicker:'共用体积',value:textNumber(result.volume),unit:'L',detail:'可逆准静态',drawing});
}
