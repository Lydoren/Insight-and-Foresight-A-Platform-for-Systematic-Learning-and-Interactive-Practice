// Transient navigation context, separate from saved learning records.
const origins=new Map();
const modules=new Set(['learn','experiments','reproduce','practice','repair','project','transfer','study','practicum','open-assignments','pathways','path-check','routes','walkthrough','specialty','compare','diagnose','validate','map','model-check']);
const routeOf=hash=>/^#\/[a-z-]+(?:\/[\w-]+)*$/.test(hash||'')?hash.split('/')[1]:null;

export function rememberLearningOrigin(source,target,title) {
  const from=routeOf(source),to=routeOf(target);
  if(!modules.has(from)||!modules.has(to)||from===to||origins.get(source)?.hash===target)return false;
  origins.delete(target);
  origins.set(target,{hash:source,title:String(title||'学习任务').trim().slice(0,100)});
  if(origins.size>60)origins.delete(origins.keys().next().value);
  return true;
}
export function learningOrigin(hash) {
  const origin=origins.get(hash);
  return origin?{...origin}:null;
}
export function captureLearningLink(event,main,source) {
  if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const anchor=event.target.closest?.('a[href^="#/"]');
  if(!anchor||!main.contains(anchor)||anchor.hasAttribute('download')||anchor.target==='_blank'||anchor.dataset.learningReturn!==undefined)return;
  rememberLearningOrigin(source,anchor.getAttribute('href'),main.querySelector('h1')?.textContent);
}
export function mountLearningReturn(main,hash) {
  const origin=learningOrigin(hash);
  if(!origin||!main.querySelector('h1'))return;
  // The experiment workspace already provides an explicit return to its lesson.
  if([...main.querySelectorAll('.exp-return-lesson')].some(link=>link.getAttribute('href')===origin.hash))return;
  const nav=document.createElement('nav');nav.className='learning-return';nav.setAttribute('aria-label','返回学习任务');
  const link=document.createElement('a');link.href=origin.hash;link.dataset.learningReturn='';
  const arrow=document.createElement('span');arrow.textContent='←';arrow.setAttribute('aria-hidden','true');
  const text=document.createElement('span');text.textContent='返回：'+origin.title;
  link.append(arrow,text);nav.append(link);main.prepend(nav);
}
