// Transient navigation context, separate from saved learning records.
const originsKey = Symbol.for('shiji.learning-origins');
const origins = globalThis[originsKey] ??= new Map();
const modules=new Set(['learn','experiments','reproduce','practice','code','repair','project','transfer','study','practicum','open-assignments','pathways','path-check','routes','walkthrough','specialty','compare','diagnose','validate','map','model-check','experiment-design','algorithm-workbench','computer','computer-visual','computer-studio','spatial-computing']);
const routePattern = /^#\/[a-z-]+(?:\/(?:[\w-]|%[0-9a-f]{2})+)*$/i;
const codingTracePattern = /^#\/code\/[a-z0-9-]+\/trace\/(?:[\w.!~*'()-]|%[0-9a-fA-F]{2}){1,4096}(?:\/language\/(?:javascript|python|java|c|cpp))?$/u;
const visualCatalogueQueryPattern = /^#\/computer-visual\/catalogue(?:\/[a-z0-9-]+)?(?:\/code)?(?:\/page\/[1-9]\d{0,15})?\/q\/((?:[\w.!~*'()-]|%[0-9a-fA-F]{2})+)(?:\/code)?(?:\/page\/[1-9]\d{0,15})?$/u;
const courseCatalogueQueryPattern = /^#\/computer\/catalogue(?:\/[a-z0-9-]+)?(?:\/page\/[1-9]\d{0,15})?\/q\/((?:[\w.!~*'()-]|%[0-9a-fA-F]{2})+)(?:\/page\/[1-9]\d{0,15})?$/u;
const invalidCatalogueQuery = /[\u0000-\u001f\u007f]|<\s*\/?\s*script\b/iu;

function routeOf(hash) {
  if (typeof hash !== 'string' || /[\u0000-\u001f\u007f]/u.test(hash)) return null;
  const courseQuery = courseCatalogueQueryPattern.exec(hash)?.[1];
  const query = courseQuery ?? visualCatalogueQueryPattern.exec(hash)?.[1];
  if (courseQuery?.length > 1200) return null;
  if (query) {
    try {
      return invalidCatalogueQuery.test(decodeURIComponent(query)) ? null : (courseQuery ? 'computer' : 'computer-visual');
    } catch {
      return null;
    }
  }
  if (codingTracePattern.test(hash)) return 'code';
  return routePattern.test(hash) ? hash.split('/')[1] : null;
}
const isGoalRoute=hash=>/^#\/computer\/path(?:\/[a-z0-9-]+)?$/.test(hash||'');
export const isCodingCatalogueHash=hash=>hash==='#/code'||hash==='#/code/catalogue'||hash?.startsWith('#/code/catalogue/');

export function rememberLearningOrigin(source,target,title) {
  const from=isCodingCatalogueHash(source)?'code':routeOf(source),to=isCodingCatalogueHash(target)?'code':routeOf(target);
  const goalIntoModule=from==='computer'&&to==='computer'&&isGoalRoute(source)&&!isGoalRoute(target);
  const catalogueIntoEditor=to==='code'&&isCodingCatalogueHash(source)&&!isCodingCatalogueHash(target);
  const withinCourse=from==='learn'&&to==='learn'&&source.split('/')[2]===target.split('/')[2];
  const previous=withinCourse?origins.get(source):null;
  const inherited=routeOf(previous?.hash)==='computer'?previous:null;
  if(!modules.has(from)||!modules.has(to)||source===target
    ||(from===to&&!goalIntoModule&&!catalogueIntoEditor&&!inherited)||origins.get(source)?.hash===target)return false;
  origins.delete(target);
  origins.set(target,inherited||{hash:source,title:String(title||'学习任务').trim().slice(0,100)});
  if(origins.size>60)origins.delete(origins.keys().next().value);
  return true;
}
export function learningOrigin(hash) {
  const origin=origins.get(hash);
  return origin?{...origin}:null;
}
export function goalLearningOrigin(hash) {
  const origin=learningOrigin(hash);
  return isGoalRoute(origin?.hash)?origin:null;
}
export function captureLearningLink(event,main,source) {
  if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const anchor=event.target.closest?.('a[href^="#/"]');
  if(!anchor||!main.contains(anchor)||anchor.hasAttribute('download')||anchor.target==='_blank'||anchor.dataset.learningReturn!==undefined)return;
  const title=main.querySelector('[data-goal-title]')||main.querySelector('h1');
  rememberLearningOrigin(source,anchor.getAttribute('href'),title?.textContent);
}
export function mountLearningReturn(main,hash) {
  const origin=learningOrigin(hash);
  if(!origin||!main.querySelector('h1'))return;
  // The experiment workspace already provides an explicit return to its lesson.
  if([...main.querySelectorAll('.exp-return-lesson,[data-research-return]')].some(link=>link.getAttribute('href')===origin.hash))return;
  if(isCodingCatalogueHash(origin.hash)&&main.querySelector('[data-coding-catalogue-return]'))return;
  if(main.querySelector('[data-codecat-practice]')?.getAttribute('href')===origin.hash)return;
  const nav=document.createElement('nav');nav.className='learning-return';nav.setAttribute('aria-label','返回学习任务');
  const link=document.createElement('a');link.href=origin.hash;link.dataset.learningReturn='';
  const arrow=document.createElement('span');arrow.textContent='←';arrow.setAttribute('aria-hidden','true');
  const text=document.createElement('span');text.textContent='返回：'+origin.title;
  link.append(arrow,text);nav.append(link);main.prepend(nav);
}
