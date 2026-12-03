import { benchScene, benchText } from './bench-scene.js';
import { textBytes, textBytesDefinition, toHex } from './computer-observation-models.js';

export { textBytes, textBytesDefinition };

const ink='#17374b', brass='#94510b', rule='#ead5b9', activeFill='#ffd58b';
const block=(x,y,w,h,fill,pulse=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="'+fill+'" stroke="'+rule+'"'
  +(pulse?' class="cv-observation-pulse"':'')+'/>';
const label=(x,y,text)=>benchText(x,y,text,'font-size="20" font-weight="700" fill="'+ink+'"');

export function textBytesVisual(_parameters,result) {
  const {active,bytes,groups,scalars,step}=result;
  const start=344;
  const width=Math.min(103,Math.floor(413/scalars.length));
  const letters=scalars.map((char,index)=>{
    const selected=index===step-1, arrived=index<step;
    const x=start+index*width;
    return block(x,63,width-7,66,selected?activeFill:arrived?'#f5e9d6':'#f9f4eb',selected)
      + benchText(x+(width-7)/2,103,char==='\u0301'?'◌́':char,'font-size="28" text-anchor="middle" fill="'+ink+'"')
      + benchText(x+(width-7)/2,151,String(index+1),'font-size="15" text-anchor="middle" fill="'+ink+'"');
  }).join('');
  const middle=active
    ? label(start+16,216,(active.character==='\u0301'?'重音':active.character)+'  →  U+'+toHex(active.codePoint,4))
      + benchText(start+16,249,'十进制 '+active.codePoint+'   ·   占 '+active.bytes.length+' 字节','font-size="17" fill="'+brass+'"')
    : benchText(start+16,224,'前进一步，读取第一个码点','font-size="18" fill="'+ink+'"');
  const slots=bytes.map((byte,index)=>{
    const x=start+index*50;
    const hot=active!==null&&index>=active.start;
    return block(x,329,43,48,hot?activeFill:'#f1e1ca',hot)
      + benchText(x+21.5,359,toHex(byte),'font-size="21" font-family="monospace" font-weight="700" text-anchor="middle" fill="'+brass+'"')
      + benchText(x+21.5,398,String(index),'font-size="14" text-anchor="middle" fill="'+ink+'"');
  }).join('');
  const drawing=label(start,45,'1  ·  待读取文字')+letters
    +label(start,184,'2  ·  当前 Unicode 码点')+block(start,193,415,72,'#fbf0dd')+middle
    +label(start,310,'3  ·  UTF-8 字节流（十六进制）')
    +(slots||benchText(start,358,'尚未写入字节','font-size="19" fill="'+ink+'"'))
    +benchText(start,433,step===scalars.length?'解码还原：'+result.text:'已读取 '+groups.length+' / '+scalars.length+' 个码点','font-size="18" fill="'+ink+'"');
  return benchScene('textBytes',{label:result.explanation,kicker:'已写入',value:String(result.byteCount),unit:'字节',detail:'UTF-8',drawing});
}
