import { benchScene, benchText } from './bench-scene.js';
import { cacheAddress, cacheAddressDefinition } from './computer-observation-models.js';

export { cacheAddress, cacheAddressDefinition };

const ink='#17405c', surface='#e8f0f3', rule='#c5d2d8', amber='#ffe0a5', gold='#925512';
const box=(x,y,w,h,fill,pulse=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="'+fill+'" stroke="'+rule+'"'
  +(pulse?' class="cv-observation-pulse"':'')+'/>';
const label=(x,y,value)=>(benchText(x,y,value,'font-size="18" font-weight="700" fill="'+ink+'"'));
const center=(x,y,value,style='')=>benchText(x,y,value,'text-anchor="middle" fill="'+ink+'" '+style);
const resultNames={hit:'命中',fill:'调入',replace:'换块'};

export function cacheAddressVisual(_parameters,result) {
  const {active,history,rows,lineBytes,offsetBits}=result;
  const x=344;
  const binary=(value,bits)=>value==null?'—':value.toString(2).padStart(bits,'0');
  const fields=[
    {name:'标签',bits:4-offsetBits,key:'tag'},
    {name:'行索引',bits:2,key:'row'},
    {name:'行内偏移',bits:offsetBits,key:'offset'},
  ].map(({name,bits,key},i)=>{
    const left=x+i*142;
    return box(left,67,131,71,i===1?amber:surface)
      +center(left+65,91,name+' · '+bits+' 位','font-size="17"')
      +center(left+65,121,binary(active?.[key],bits),'font-size="25" font-family="monospace" font-weight="700"');
  }).join('');
  const slots=rows.map((record,row)=>{
    const y=213+row*38;
    const current=active?.row===row;
    return box(x,y,415,34,current?amber:record?'#f2f7f7':'#f9f6ed',current)
      +center(x+31,y+23,row)
      +center(x+105,y+23,record?'有':'空')
      +center(x+174,y+23,record?.tag??'—','font-family="monospace"')
      +center(x+282,y+23,record?record.start+'–'+(record.start+lineBytes-1):'—','font-family="monospace"')
      +center(x+373,y+23,current?resultNames[active.outcome]:'—','font-weight="650"');
  }).join('');
  const accesses=history.map((entry,index)=>{
    const left=x+index*52;
    const fill=entry.hit?'#d1eddd':entry.outcome==='replace'?'#ffe0a5':'#e2eaf1';
    return box(left,402,45,42,fill,index===history.length-1)
      +center(left+22,421,entry.address,'font-family="monospace" font-size="18"')
      +center(left+22,438,resultNames[entry.outcome],'font-size="13" fill="'+gold+'"');
  }).join('');
  const drawing=label(x,45,active?'地址 '+active.address+' 的位域':'地址拆分')+fields
    +label(x,171,'四行直映射缓存')
    +center(x+31,201,'索引')+center(x+105,201,'有效')+center(x+174,201,'标签')
    +center(x+282,201,'数据块地址')+center(x+373,201,'结果')+slots
    +label(x,390,'已完成的访问')
    +(accesses||benchText(x,431,'从空缓存开始','font-size="18" fill="'+ink+'"'));
  return benchScene('cacheAddress',{label:result.explanation,kicker:'每行容量',value:String(lineBytes),unit:'字节',detail:'固定 4 行',drawing});
}
