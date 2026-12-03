import { benchScene, benchText } from './bench-scene.js';
import { triangleSample } from '../tools/triangle-sample.js';

const gridSize = 8;
const policies = { 'top-left':'左上规则', inside:'全部边排除', inclusive:'全部边纳入' };

export const triangleRasterDefinition = {
  subject:'cs',
  label:'三角网格与像素归属',
  courseId:'cs-graphics',
  chapterId:'cs-graphics-triangle-rasterization',
  instrument:true,
  intro:'逐行扫描两个三角形，观察共享边上的像素是漏画、重复，还是恰好归入一侧。',
  fields:[['side','方形边长',2,6,1,4,'格'],['probeColumn','探针所在列',0,7,1,2,'']],
  select:['edgeRule','共享边规则',Object.entries(policies),'top-left'],
  presets:[
    ['左上规则',{side:4,probeColumn:2,edgeRule:'top-left'}],
    ['两边都画',{side:4,probeColumn:2,edgeRule:'inclusive'}],
    ['两边都跳过',{side:4,probeColumn:2,edgeRule:'inside'}],
  ],
  metrics:[['covered','已画像素','个'],['overlap','重复覆盖','个'],['missed','漏画像素','个']],
  frameInterval:460,
  formula:'E(A,B,P) = (Bₓ−Aₓ)(Pᵧ−Aᵧ) − (Bᵧ−Aᵧ)(Pₓ−Aₓ)。正边值通过。零值按选定规则处理。',
  assumption:'屏幕坐标向右、向下递增，每个像素只在中心采样。两个有向面积为正的三角形分割同一方形。漏画只统计本应处于方形内的中心。',
  guide:'先用左上规则走到末步，再对照两种边界条件。把探针放在共享斜边上核对位置、权重和归属。',
};

const rounded = (value,lo,hi,fallback) =>
  Number.isFinite(value)?Math.max(lo,Math.min(hi,Math.round(value))):fallback;

export function triangleRaster(parameters, frame=0) {
  const side=rounded(parameters.side,2,6,4);
  const probeColumn=rounded(parameters.probeColumn,0,gridSize-1,2);
  const edgeRule=Object.hasOwn(policies,parameters.edgeRule)?parameters.edgeRule:'top-left';
  const step=rounded(frame,0,gridSize,0);
  const a=[1,1],b=[1+side,1],c=[1,1+side],d=[1+side,1+side];
  const triangles=[[a,b,c],[b,d,c]];
  const cells=[];
  let covered=0,overlap=0,missed=0;
  let probe=null;
  for(let y=0;y<step;y++){
    for(let x=0;x<gridSize;x++){
      const point=[x+.5,y+.5];
      const samples=triangles.map(t=>triangleSample(t,point,edgeRule));
      const owners=samples.flatMap((sample,i)=>sample.covered?[i]:[]);
      const inSquare=x>=1 && x<1+side && y>=1 && y<1+side;
      const cell={x,y,owners,missed:inSquare&&!owners.length};
      covered+=Number(owners.length>0);
      overlap+=Number(owners.length>1);
      missed+=Number(cell.missed);
      if(owners.length||cell.missed) cells.push(cell);
      if(y===step-1&&x===probeColumn) {
        probe={point,owners,weights:owners.map(i=>samples[i].weights)};
      }
    }
  }
  return {
    step,totalSteps:gridSize,side,edgeRule,triangles,cells,probe,covered,overlap,missed,
    summary:step
      ? '已扫描 '+step+' 行。'+insideCount(covered,overlap,missed)
      : '从第一行开始。颜色分别表示两个三角形。',
  };
}

function insideCount(covered, overlap, missed) {
  return '已画 '+covered+' 个，重复 '+overlap+' 个，漏画 '+missed+' 个。';
}

const plotX = 389, plotY = 62, unit = 40, extent = gridSize*unit;
const px=x=>plotX+x*unit;
const py=y=>plotY+y*unit;
const fill = ['#397fb6','#ad6540'];
const stroke = ['#77c7ff','#ffb071'];
const triangleName=['三角形 A','三角形 B'];
const weightsText=weights=>weights.map(value=>Number(value.toFixed(3))).join(' / ');

export function triangleRasterVisual(_params, result) {
  const plot = '<rect x="350" y="14" width="420" height="454" rx="11" fill="#102942"/>';
  const grid = Array.from({length:gridSize+1},(_,i)=>'<path d="M'+px(i)+' '+plotY+'v'+extent+'M'+plotX+' '+py(i)+'h'+extent+'" stroke="#6688a3" stroke-opacity=".51"/>').join('');
  const cellLayer=result.cells.map(({x,y,owners,missed})=>{
    const colour=missed?'#ffd89a':owners.length>1?'#d59ce3':fill[owners[0]];
    const description=missed?'漏画':owners.length>1?'重复绘制':triangleName[owners[0]];
    return '<rect x="'+(px(x)+1)+'" y="'+(py(y)+1)+'" width="'+(unit-2)+'" height="'+(unit-2)+'" fill="'+colour+'" fill-opacity=".72">'
      + '<title>（'+(x+.5)+'，'+(y+.5)+'）'+description+'</title></rect>';
  }).join('');
  const contours=result.triangles.map((vertices,i)=>'<polygon points="'+vertices.map(([x,y])=>px(x)+','+py(y)).join(' ')
    +'" fill="none" stroke="'+stroke[i]+'" stroke-width="2.6"/>').join('');
  const selected=result.probe;
  const probeLabel=selected
    ? '中心 ('+selected.point.join(', ')+')'+(selected.owners.length?' · '+selected.owners.map(i=>triangleName[i]).join(' / '):' · 未覆盖')
    : '扫描线从第一行开始';
  const probe = selected ? '<g stroke="#b5f4ff"><path d="M'+plotX+' '+py(selected.point[1])+'h'+extent
    +'M'+px(selected.point[0])+' '+plotY+'v'+extent+'" opacity=".77" stroke-width="2"/><circle cx="'+px(selected.point[0])+'" cy="'+py(selected.point[1])
    +'" r="7" fill="#4ad5ff" stroke-width="2.5"/></g>' : '';
  const light='fill="#e7f5ff" font-size="15"';
  const captions=benchText(365,43,probeLabel,light)
    + benchText(365,407,selected?.weights.length ? '归属片权重 '+weightsText(selected.weights[0]) : '同一中心仅按所选规则归属',light)
    + benchText(369,443,'■ 三角形 A','fill="#88d0ff" font-size="15"')
    + benchText(478,443,'■ 三角形 B','fill="#ffb071" font-size="15"')
    + benchText(597,443,'■ 重复  ◇ 漏画','fill="#f2c4d5" font-size="15"');
  return benchScene('triangleRaster',{
    label:'扫描 '+result.step+' / 8 行，'+insideCount(result.covered,result.overlap,result.missed)+' '+probeLabel,
    kicker:'已画像素',value:String(result.covered),unit:'个',detail:policies[result.edgeRule],
    drawing:plot+grid+cellLayer+contours+probe+captions,
  });
}
