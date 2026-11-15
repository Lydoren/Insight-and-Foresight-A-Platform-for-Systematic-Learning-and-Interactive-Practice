const stations = [
  { id:'A', x:1.6, y:2.2, value:23.5 }, { id:'B', x:3.3, y:1.4, value:25.2 },
  { id:'C', x:7.1, y:2.0, value:27.0 }, { id:'D', x:8.4, y:4.0, value:29.7 },
  { id:'E', x:5.7, y:4.6, value:28.1 }, { id:'F', x:2.3, y:5.0, value:25.5 },
  { id:'G', x:3.6, y:7.7, value:28.0 }, { id:'H', x:7.9, y:7.9, value:33.0 },
  { id:'I', x:1.1, y:8.2, value:24.4 },
];
const framesPerStation = 4;

export const methodsDataDefinitions = {
  spatialInterpolation: {
    subject:'data',
    label:'空间插值与测点检验',
    intro:'逐站隐藏一条温度记录，用邻近站点预测并核对误差。',
    courseId:'data-spatial-modeling',
    chapterId:'data-spatial-modeling-weighted-interpolation',
    instrument:true,
    frameInterval:155,
    fields:[['power','距离幂次',1,4,1,2,''],['neighbors','邻点数',1,8,1,4,'站']],
    presets:[['只用最近站',{power:2,neighbors:1}],['四站加权',{power:2,neighbors:4}],['更平缓的权重',{power:1,neighbors:8}]],
    formula:'权重 wᵢ=dᵢ⁻ᵖ。预测为 ΣwᵢTᵢ/Σwᵢ。有训练测点与目标重合时，直接使用实测。',
    guide:'先切换到只用最近站，观察预测在哪些位置跳变。再用四站加权，并在相同的留出测点比较预测误差。',
    assumption:'九个测点都是模拟记录。地图边长为 1 km，计算在平面直线距离下进行。每轮只屏蔽一个测点，地图和预测均用剩余有效点，色标固定。地图是插值估计，覆盖较稀的区域需补测。',
    metrics:[['actual','当前站实测','°C'],['predicted','当前站预测','°C'],['meanError','平均绝对误差','°C']],
  },
};

function nearest(x,y,training,count) {
  return training.map(station => ({ station, distance:Math.hypot(station.x-x,station.y-y) }))
    .sort((a,b)=>a.distance-b.distance).slice(0,count);
}

function interpolate(x,y,training,power,count) {
  const closest=nearest(x,y,training,count);
  if(closest[0].distance === 0) return {value:closest[0].station.value,weights:[{...closest[0],share:1}]};
  const raw=closest.map(point=>point.distance**(-power));
  const sum=raw.reduce((a,b)=>a+b,0);
  const weights=closest.map((point,index)=>({...point,share:raw[index]/sum}));
  return {value:weights.reduce((total,point)=>total+point.share*point.station.value,0),weights};
}

function integer(value, low, high, fallback) {
  return Number.isFinite(value)?Math.max(low,Math.min(high,Math.round(value))):fallback;
}

function spatialInterpolation(params = {}, frame = 0) {
  const power=integer(params.power,1,4,2);
  const count=integer(params.neighbors,1,stations.length-1,4);
  const totalSteps=stations.length*framesPerStation;
  const step=integer(frame,0,totalSteps,0);
  const selected=stations[Math.min(stations.length-1,Math.floor(step/framesPerStation))];
  const results=stations.map(station=>{
    const training=stations.filter(other=>other.id!==station.id);
    const test=interpolate(station.x,station.y,training,power,count);
    return { id:station.id, actual:station.value, predicted:test.value, error:test.value-station.value };
  });
  const training=stations.filter(other=>other.id!==selected.id);
  const weights=interpolate(selected.x,selected.y,training,power,count).weights;
  const meanError=results.reduce((sum,record)=>sum+Math.abs(record.error),0)/results.length;
  const result=results.find(point=>point.id===selected.id);
  return { step,totalSteps, power,count, selected,training,weights,results,meanError,...result };
}

export const methodsDataModels = { spatialInterpolation };

const left=54, top=49, size=255, right=left+size;
const tx=x=>left+size*x/10, ty=y=>top+size*(1-y/10);
const gradient=[[22,[14,71,90]],[26,[38,141,126]],[30,[160,191,105]],[34,[242,177,62]]];
const tiles=18;
const temperature=value=>value.toFixed(2);
const words=(x,y,label,attributes='')=>'<text x="'+x+'" y="'+y+'" fill="#fff3d0" font-size="14" '+attributes+'>'+label+'</text>';
const stroke=(x1,y1,x2,y2,attrs)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
let panelId = 0;
let cachedMap;

function fillFor(value) {
  const index=Math.max(1,gradient.findIndex(stop=>value<=stop[0]));
  const [low,a]=value>=34?gradient[2]:gradient[index-1];
  const [high,b]=value>=34?gradient[3]:gradient[index];
  const t=Math.min(1,Math.max(0,(value-low)/(high-low)));
  return 'rgb('+a.map((channel,i)=>Math.round(channel+t*(b[i]-channel))).join(' ')+')';
}

function mapTiles(result) {
  const key=[result.selected.id,result.count,result.power].join('/');
  if (cachedMap?.key===key) return cachedMap.markup;
  const tileSize=size/tiles;
  const markup=Array.from({length:tiles*tiles},(_,i)=>{
    const col=i%tiles, row=Math.floor(i/tiles);
    const quantized=interpolate((col+.5)*10/tiles,10-(row+.5)*10/tiles,result.training,result.power,result.count).value;
    return '<rect x="'+(left+col*tileSize).toFixed(2)+'" y="'+(top+row*tileSize).toFixed(2)
      +'" width="'+(tileSize+.13).toFixed(2)+'" height="'+(tileSize+.13).toFixed(2)+'" fill="'+fillFor(quantized)+'"/>';
  }).join('');
  cachedMap={key,markup};
  return markup;
}

function drawMap(result) {
  const posX=tx(result.selected.x), posY=ty(result.selected.y);
  const fraction=(result.step % framesPerStation)/framesPerStation;
  const grid=[0,2,4,6,8,10].map(n=>
    stroke(tx(n),top,tx(n),top+size,'stroke="#eef7d6" opacity=".17"')
    +stroke(left,ty(n),right,ty(n),'stroke="#eef7d6" opacity=".17"')
    +words(tx(n),top+size+19,n*100,'text-anchor="middle"')
    +words(left-8,ty(n)+5,n*100,'text-anchor="end"')).join('');
  const footprints='<path d="M72 283 C133 214 126 169 228 97L280 68 M74 108L134 117L192 155L295 154 M119 282L145 245L283 240" fill="none" stroke="#e6f1c8" stroke-width="2" opacity=".42"/>'
    +'<g fill="none" stroke="#f6f3ce" opacity=".35"><rect x="104" y="87" width="24" height="24"/><rect x="142" y="125" width="25" height="18"/><rect x="207" y="158" width="54" height="27"/><rect x="178" y="243" width="30" height="19"/></g>';
  const rays=result.weights.map(({station,share})=>stroke(posX,posY,tx(station.x),ty(station.y),
    'stroke="#fff4ce" stroke-width="'+(1.1+share*2)+'" stroke-dasharray="5 4" opacity=".85"')).join('');
  const points=result.training.map(station=>(
    '<circle cx="'+tx(station.x)+'" cy="'+ty(station.y)+'" r="4.3" fill="#fff5d5" stroke="#123c36" stroke-width="1.6"/>'+
    words(tx(station.x)+7,ty(station.y)+4,station.id,'font-weight="700" paint-order="stroke" stroke="#2a4c3c" stroke-width="3"')
  )).join('');
  return mapTiles(result)+grid+footprints+rays+points
    +'<circle cx="'+posX+'" cy="'+posY+'" r="'+(9+fraction*8)+'" stroke="#ffe7a0" opacity="'+(1-fraction*.55)+'" stroke-width="2" fill="none"/>'
    +'<path d="M'+posX+' '+(posY-7)+'l7 7-7 7-7-7Z" fill="#295951" stroke="#fff4cd" stroke-width="2"/>'
    +words(posX+9,posY-8,result.selected.id,'font-weight="700" paint-order="stroke" stroke="#254637" stroke-width="3"');
}

function readouts(result,id) {
  const shift = v => 439+(v-22)*145/12;
  const rail=(heading,value,y,color)=>words(429,y,heading)+words(597,y,temperature(value)+' °C','text-anchor="end" font-weight="700"')
    +stroke(439,y+16,584,y+16,'stroke="#73958b" stroke-width="2"')
    +'<circle cx="'+shift(value)+'" cy="'+(y+16)+'" r="5.6" fill="'+color+'" stroke="#fff3d0" stroke-width="1.6"/>';
  return '<rect x="332" y="49" width="10" height="255" rx="3" fill="url(#'+id+'-heat)"/>'
    +[22,26,30,34].map((v,i)=>words(348,309-i*85,v+'°')).join('')
    +stroke(399,36,399,326,'stroke="#608174" opacity=".55"')
    +words(429,65,'留出测点 '+result.id,'font-size="22" font-weight="700"')
    +rail('实测',result.actual,111,'#80d1c0')+rail('预测',result.predicted,164,'#f3ba63')
    +words(429,226,'预测 − 实测')+words(597,226,(result.error>0?'+':'')+temperature(result.error)+' °C','text-anchor="end" font-weight="700"')
    +'<path d="M429 248H597" stroke="#689289" opacity=".65"/>'
    +words(429,278,'参与预测')+words(597,278,result.count+' 个邻点','text-anchor="end"')
    +words(429,305,'第 '+(stations.indexOf(result.selected)+1)+' / '+stations.length+' 站');
}

function spatialVisual(_params,result) {
  const id='spatial-'+(++panelId);
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 351" role="img" aria-label="留出'+result.id
    +'站，实测 '+temperature(result.actual)+' 度，预测 '+temperature(result.predicted)+' 度，邻点 '+result.count+' 个。">'
    +'<defs><linearGradient id="'+id+'-case" x2="1" y2="1"><stop stop-color="#d0b575"/><stop offset=".33" stop-color="#684b29"/><stop offset=".68" stop-color="#edcc81"/><stop offset="1" stop-color="#74623b"/></linearGradient>'
    +'<linearGradient id="'+id+'-heat" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#0e475a"/><stop offset=".33" stop-color="#268d7e"/><stop offset=".66" stop-color="#a0bf69"/><stop offset="1" stop-color="#f2b13e"/></linearGradient>'
    +'<linearGradient id="'+id+'-surface" x2="1" y2="1"><stop stop-color="#233f34"/><stop offset="1" stop-color="#122e2b"/></linearGradient></defs>'
    +'<rect x="5" y="6" width="630" height="339" rx="13" fill="url(#'+id+'-case)"/><rect x="10" y="11" width="620" height="329" rx="10" fill="url(#'+id+'-surface)" stroke="#b69759"/>'
    +[20,620].flatMap(x=>[21,330].map(y=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#d8b973" stroke="#775a32"/>')).join('')
    +words(53,35,'校园温度估计','font-size="17" font-weight="700"')
    +words(36,35,'m')+drawMap(result)+words(336,325,'m')+readouts(result,id)+'</svg>';
}

export const methodsDataVisuals = { spatialInterpolation: spatialVisual };
