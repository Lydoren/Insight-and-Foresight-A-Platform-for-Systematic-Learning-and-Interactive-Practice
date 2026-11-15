const calibration = [0.8,1.7,0.35,0.62,2.65,0.9,1.28,1.06,0.18,2.12,0.48,1.53,0.25,1.1,2.4,0.4,0.72,1.95,0.83,1.33];
const residuals = [0.25,-0.62,1.76,-0.38,-1.3,0.82,2.8,0.44,1.54,-0.92,0.36,1.25];
const center = x => 8.5 + 0.84 * x;

export const applicationDataDefinitions = {
  intervalCoverage: {
    subject:'data', label:'预测区间与覆盖率',
    intro:'用校准误差定下半宽，再用独立的模拟记录检验区间覆盖。',
    instrument:true,
    frameInterval:245,
    courseId:'data-prediction-intervals',
    chapterId:'data-prediction-intervals-finite-calibration',
    fields:[['level','目标覆盖',70,95,5,80,'%'],['size','校准记录',9,20,1,12,'条']],
    select:['scenario','测试场景',[['standard','条件相近'],['slower','新流程更慢']],'standard'],
    presets:[['常规条件',{level:80,size:12,scenario:'standard'}],['新流程更慢',{level:80,size:12,scenario:'slower'}],['小样本高目标',{level:95,size:9,scenario:'standard'}]],
    formula:'将 n 条绝对误差排序，取第 ⌈(n+1)·目标覆盖⌉ 项为 q，再将点预测向两侧各扩 q。',
    assumption:'点预测预先固定，校准误差与测试记录均是教学构造。新流程在每条测试记录增加 1.6 分钟，校准集保持不变。若校准与未来记录可交换，标准区间有边际覆盖保证。k>n 时标准构造无有限区间，界面不给出宽度与覆盖读数。',
    guide:'播放到测试结束，固定对照。切到新流程并回到对照步，比较相同半宽下区间外的记录。再选小样本高目标，检查所需的秩是否超出校准记录。',
    metrics:[['coverage','实测覆盖率','%'],['width','区间宽度','分钟'],['misses','区间外记录','条']],
  },
};

const limit = (value,min,max,fallback) => Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value))):fallback;
function intervalCoverage(parameters={}, frame=0) {
  const n=limit(parameters.size,9,20,12);
  const level=limit(parameters.level,70,95,80);
  const shift=parameters.scenario==='slower'?1.6:0;
  const scores=calibration.slice(0,n);
  const totalSteps=n+residuals.length;
  const step=limit(frame,0,totalSteps,0);
  const rank=Math.ceil((n+1)*level/100);
  const calibrated=step>=n;
  const displayed=scores.slice(0,step).sort((a,b)=>a-b);
  const q=calibrated && rank<=n ? displayed[rank-1] : null;
  const testing=residuals.slice(0,Math.max(0,step-n)).map((error,i)=>{
    const x=i+1,target=center(x)+error+shift;
    const within=q===null?null:Math.abs(error+shift)<=q;
    return {x,target,within};
  });
  const misses=q===null||!testing.length?null:testing.filter(test=>test.within===false).length;
  return {step,totalSteps,n,rank,displayed,q,calibrated,testing,misses,
    width:q===null?null:2*q,coverage:misses===null?null:1-misses/testing.length};
}

export const applicationDataModels = { intervalCoverage };

const ink='#255247', teal='#237663', amber='#a74825', grid='#9bb4a1';
const px=x=>61+x*41;
const py=y=>233-(y-5)*9.6;
const sx=x=>64+x*174;
let instance=0;
const label=(x,y,t,attrs='')=>'<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="14" '+attrs+'>'+t+'</text>';
const line=(x1,y1,x2,y2,attrs='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
const centerText='text-anchor="middle"';
const fixed=n=>n.toFixed(2);

function plot(r) {
  const rows=[6,10,14,18,22,26].map(t=>line(61,py(t),594,py(t),'stroke="'+grid+'" opacity=".5"')
      +label(52,py(t)+4,t,'text-anchor="end"')).join('');
  const columns=[0,2,4,6,8,10,12].map(x=>line(px(x),31,px(x),226,'stroke="'+grid+'" opacity=".31"')
      +label(px(x),248,x,centerText)).join('');
  const ribbon=r.q===null?'':'<path d="M'+px(0)+' '+py(center(0)+r.q)+'L'+px(13)+' '+py(center(13)+r.q)
      +'L'+px(13)+' '+py(center(13)-r.q)+'L'+px(0)+' '+py(center(0)-r.q)+'Z" fill="#79c7a0" opacity=".53"/>';
  const dots=r.testing.map(({x,target,within},i)=>{
    const posX=px(x), posY=py(target), color=within===null?'#777968':within?teal:amber;
    const active=i===r.testing.length-1;
    return (active?'<circle cx="'+posX+'" cy="'+posY+'" r="9.5" fill="none" stroke="'+color+'" stroke-width="1.4"/>':'')
      +(within===false?'<path d="M'+posX+' '+(posY-5)+'l5 5-5 5-5-5Z" fill="'+color+'"/>'
        :'<circle cx="'+posX+'" cy="'+posY+'" r="4.7" fill="'+color+'" stroke="#f8fae9"/>');
  }).join('');
  return rows+columns+ribbon+line(61,31,61,226,'stroke="'+ink+'"')+line(61,226,594,226,'stroke="'+ink+'"')
    +line(61,py(center(0)),594,py(center(13)),'stroke="'+ink+'" stroke-width="2.7"')+dots
    +label(61,28,'用时（分钟）','font-weight="700"')+label(593,248,'顺序','text-anchor="end"')
    +'<circle cx="383" cy="23" r="4" fill="'+teal+'"/>'+label(392,28,'区间内')
    +'<path d="M474 18l5 5-5 5-5-5Z" fill="'+amber+'"/>'+label(483,28,'区间外');
}

function scores(r) {
  const marks=r.displayed.map((value,i)=>{
    const over=r.q!==null && value>r.q;
    const y=309-(i%3)*5;
    return '<circle cx="'+sx(value)+'" cy="'+y+'" r="4" fill="'+(over?amber:teal)+'" stroke="#fff4dc" stroke-width=".8"/>';
  }).join('');
  const ticks=[0,0.5,1,1.5,2,2.5,3].map(value=>line(sx(value),316,sx(value),320,'stroke="'+ink+'"')+label(sx(value),338,value,centerText)).join('');
  const status=!r.calibrated?'已校准 '+r.displayed.length+' / '+r.n+' 条':r.q===null
    ?'第 '+r.rank+' 秩，无法给出有限区间':'第 '+r.rank+' 秩 · 半宽 '+fixed(r.q);
  return label(62,279,'校准误差（分钟）','font-weight="700"')+label(589,279,status,'text-anchor="end" font-weight="700"')
    +line(64,316,586,316,'stroke="'+ink+'"')+ticks
    +(r.q===null?'':line(sx(r.q),288,sx(r.q),318,'stroke="'+amber+'" stroke-width="2.2"'))+marks;
}

function visual(_p,r) {
  const id='coverage-'+(++instance);
  const caption=r.calibrated?(r.q===null?'无法给出有限区间':'半宽 '+fixed(r.q)+' 分钟'):'正在校准';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 352" role="img" aria-label="'+caption
    +'，正在核对 '+r.testing.length+' 条，'+(r.misses===null?'暂无覆盖结果':'区间外 '+r.misses+' 条')+'">'
    +'<defs><linearGradient id="'+id+'-paper" x2="1" y2="1"><stop stop-color="#fffae9"/><stop offset="1" stop-color="#e0eedf"/></linearGradient>'
    +'<linearGradient id="'+id+'-gold" x2="1" y2="1"><stop stop-color="#c4954d"/><stop offset=".3" stop-color="#72512e"/><stop offset=".72" stop-color="#dfc182"/><stop offset="1" stop-color="#9e7039"/></linearGradient></defs>'
    +'<rect x="4" y="4" width="632" height="344" rx="13" fill="url(#'+id+'-gold)"/><rect x="9" y="9" width="622" height="334" rx="10" fill="url(#'+id+'-paper)" stroke="#ad8856"/>'
    +[20,620].flatMap(x=>[20,332].map(y=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#ab8249" stroke="#826134"/>')).join('')
    +plot(r)+line(57,257,591,257,'stroke="#c5cfb4"')+scores(r)+'</svg>';
}

export const applicationDataVisuals={intervalCoverage:visual};
