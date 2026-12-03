import { esc } from './ui.js';

const javascriptTokens = /(?<line>\/\/)|(?<block>\/\*)|(?<quote>["'\x60])|(?<number>0[xX][\da-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?n?)|(?<name>[$_\p{ID_Start}][$\p{ID_Continue}\u200c\u200d]*)|(?<operator>[+\-*/%=&|<>!~^?:])/gu;
const pythonTokens = /(?<line>#)|(?<quote>["'])|(?<number>0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?[jJ]?)|(?<name>[_\p{ID_Start}][\p{ID_Continue}]*)|(?<operator>[+\-*/%=&|<>!~^@])/gu;
const cFamilyTokens = /(?<directive>^[ \t]*#[ \t]*[A-Za-z_]\w*)|(?<line>\/\/)|(?<block>\/\*)|(?<quote>["'])|(?<number>0[xX][\da-fA-F_']+(?:[uUlL]+)?|0[bB][01_']+(?:[uUlL]+)?|(?:\d[\d_']*(?:\.[\d_']*)?|\.\d[\d_']*)(?:[eE][+-]?\d[\d_']*)?[uUlLfFdD]*)|(?<name>[$_\p{ID_Start}][$\p{ID_Continue}]*)|(?<operator>[+\-*/%=&|<>!~^?:])/gmu;
const tokenPatterns={javascript:javascriptTokens,python:pythonTokens,java:cFamilyTokens,c:cFamilyTokens,cpp:cFamilyTokens};
const keywords={
  javascript:new Set('async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield'.split(' ')),
  python:new Set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' ')),
  java:new Set('abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public record return short static super switch synchronized this throw throws try var void volatile while yield'.split(' ')),
  c:new Set('auto bool break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while'.split(' ')),
  cpp:new Set('alignas auto bool break case catch char class const constexpr continue decltype default delete do double else enum explicit extern float for friend goto if inline int long namespace new operator override private protected public return short signed sizeof static struct switch template this throw try typedef typename union unsigned using virtual void volatile while'.split(' ')),
};
const constants={
  javascript:new Set(['false','true','null','undefined','NaN','Infinity']),
  python:new Set(['False','True','None']),
  java:new Set(['false','true','null']),
  c:new Set(['false','true','NULL']),
  cpp:new Set(['false','true','nullptr','NULL']),
};
const builtins={
  javascript:new Set('Array Boolean Date Error JSON Map Math Number Object Promise RegExp Set String Uint8Array console'.split(' ')),
  python:new Set('abs all any bool dict enumerate float int len list max min print range reversed round set sorted str sum tuple zip'.split(' ')),
  java:new Set('ArrayList Arrays Integer List Long Math String System'.split(' ')),
  c:new Set('int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t size_t printf scanf'.split(' ')),
  cpp:new Set('std int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t size_t vector array string cin cout'.split(' ')),
};
const call=/\s*\(/y;

function quotedEnd(source,start,marker,language) {
  const triple=marker.repeat(3);
  const allowsTriple=language==='python'||(language==='java'&&marker==='"');
  const quote=allowsTriple&&source.startsWith(triple,start)?triple:marker;
  const multiline=quote.length===3||marker.charCodeAt(0)===96;
  for(let i=start+quote.length;i<source.length;i++){
    if(source[i]==='\\'){
      i+=source[i+1]==='\r'&&source[i+2]==='\n'?2:1;
      continue;
    }
    if(source.startsWith(quote,i))return i+quote.length;
    if(!multiline&&(source[i]==='\n'||source[i]==='\r'))return i;
  }
  return source.length;
}

function tokenStyle(source,match,language) {
  const groups=match.groups;
  if(groups.directive)return language==='java'?'':'keyword';
  if(groups.name){
    if(constants[language].has(match[0]))return 'literal';
    if(keywords[language].has(match[0]))return 'keyword';
    if(builtins[language].has(match[0]))return 'builtin';
    call.lastIndex=match.index+match[0].length;
    return call.test(source)?'function':'';
  }
  if(groups.number)return 'literal';
  return 'operator';
}

export function highlightedCode(source,language) {
  const pattern=Object.hasOwn(tokenPatterns,language)?tokenPatterns[language]:null;
  if(!pattern)return esc(source);
  const parts=[];
  let cursor=0;
  pattern.lastIndex=0;
  for(let match;(match=pattern.exec(source));){
    const start=match.index;
    let end=pattern.lastIndex;
    let style;
    if(match.groups.quote){
      end=quotedEnd(source,start,match[0],language);
      style='string';
    }else if(match.groups.line||match.groups.block){
      const terminator=match.groups.block?'*/':'\n';
      const closing=source.indexOf(terminator,end);
      end=closing<0?source.length:closing+(match.groups.block?terminator.length:0);
      style='comment';
    }else{
      style=tokenStyle(source,match,language);
    }
    if(start>cursor)parts.push(esc(source.slice(cursor,start)));
    const token=esc(source.slice(start,end));
    parts.push(style?'<span class="cw-syntax-'+style+'">'+token+'</span>':token);
    cursor=end;
    pattern.lastIndex=end;
  }
  parts.push(esc(source.slice(cursor)));
  return parts.join('');
}

export function bindCodePaint({source,gutter,paint,print,signal}) {
  const surface=source.parentElement;
  const viewport=source.ownerDocument.defaultView;
  const options={signal};
  let activeLanguage='';
  let composing=false;

  function syncScroll() {
    gutter.scrollTop=source.scrollTop;
    print.style.transform='translate('+(-source.scrollLeft)+'px,'+(-source.scrollTop)+'px)';
  }

  function fitViewport() {
    paint.style.width=source.clientWidth+'px';
    paint.style.height=source.clientHeight+'px';
    syncScroll();
  }

  function draw(language) {
    activeLanguage=language;
    const value=source.value;
    gutter.textContent=value.split('\n').map((_,index)=>index+1).join('\n');
    if(!composing)print.innerHTML=highlightedCode(value,language);
    fitViewport();
  }

  const observer=viewport?.ResizeObserver?new viewport.ResizeObserver(fitViewport):null;
  observer?.observe(source);
  signal.addEventListener('abort',()=>observer?.disconnect(),{once:true});
  source.addEventListener('scroll',syncScroll,options);
  source.addEventListener('compositionstart',()=>{
    composing=true;
    surface.dataset.codeComposing='';
  },options);
  source.addEventListener('compositionend',()=>{
    composing=false;
    delete surface.dataset.codeComposing;
    draw(activeLanguage);
  },options);
  surface.dataset.codePainted='';
  return draw;
}

