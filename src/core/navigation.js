// UI continuity only: learning records remain in storage.js.
const scrollAreas = ['.km-scroll', '.kp-viewport', '.kg-viewport', '.outline', '.lesson-chapter-links', '.exp-directory', '.exp-search-results', '.main-nav', '.pv-directory', '.pw-directory', '.pw-chapters', '.pw-test-nav > div', '.pw-stages', '.kg-view-switch','.review-directory nav','.study-outline nav'];
const historyKey = Symbol.for('shiji.page-history');
const pageHistory = globalThis[historyKey] ??= new Map();
let pendingAssignmentStep=null;
let pendingTopicLink=null;
let pendingTopicAlignment=null;
const viewKeys = ['subject','level','search','globalSearch','searchType','searchPageNumber','searchPageQuery','graphSearch','computerGraphQuery','computerGraphPage','computerGraphModule','computerGraphSelection','computerGraphFacet','computerGraphActivity','graphSubject','graphCourse','graphRelation','graphZoom','graphNode','graphMode','graphAll','graphTreeOpen','matrixFrom','matrixTo','panoramaCourse','panoramaZoom','lab','experimentSearch','practiceSubject','practiceMode','practiceCourse','practiceStatus','practiceFilterIds','practiceSearch','practiceConcept','practiceStage','practiceChapter','practiceTest','practiceAttempts','question','choice','checked','hints','reviewIds','projectSubject','projectStatus','transferSubject','transferFilter','seriesStages','noteTab','accountPlanStatus','accountPlanWhen','accountPlanSort','accountNotesQuery','accountNotesCourse','reviewSubject','reviewScope','reviewKey','reviewRevealed'];
function focusSelector(el) {
  if (!el || el === document.body || el.id === 'main') return null;
  if (el.id) return '#' + CSS.escape(el.id);
  const href=el.matches?.('a[href^="#/"]') && el.getAttribute('href');
  if(href){
    const selector='a[href="'+CSS.escape(href)+'"]';
    if(el.closest('#main'))return '#main '+selector;
    if(el.closest('.site-compact-nav'))return '#header .site-compact-nav '+selector;
    if(el.closest('.main-nav'))return '#header .main-nav '+selector;
    return el.closest('#header')?'#header .site-navigation > '+selector:null;
  }
  if (!el.dataset.action) return null;
  return ['action','value','key','id','subject','from','to'].filter(key=>el.dataset[key]!==undefined)
    .map(key=>'[data-'+key+'="'+CSS.escape(el.dataset[key])+'"]' ).join('');
}
function detailIdentity(el, index) {
  // The knowledge tree is rendered from graphTreeOpen. DOM restoration must not
  // undo explicit expand/collapse actions or reapply an old tree selection.
  if (el.dataset.treeKey !== undefined) return null;
  if (el.id) return 'id:' + el.id;
  const summary = el.querySelector('summary')?.textContent || '';
  const path = [];
  let node = el;
  while (node && node.id !== 'main') {
    const peers = node.parentElement ? [...node.parentElement.children].filter(peer => peer.tagName === node.tagName) : [];
    path.unshift([node.tagName || 'details', peers.length ? peers.indexOf(node) : index]);
    node = node.parentElement;
  }
  // Adjacent links identify a course card / matrix relation. The same DOM slot
  // occupied by another course after changing stage must not inherit its state.
  const links = [...(el.parentElement?.querySelectorAll?.('a[href]') || [])]
    .slice(0, 4).map(anchor => anchor.getAttribute('href'));
  return JSON.stringify([path, summary, links]);
}
export function capturePage() {
  const active=document.activeElement;
  const detailsState=[...document.querySelectorAll('#main details')].flatMap((el,index)=>{const key=detailIdentity(el,index);return key?[{key,open:el.open}]:[];});
  return {y:window.scrollY, focus:focusSelector(active), start:active?.selectionStart, end:active?.selectionEnd,
    lessonLocation:document.querySelector('[data-lesson-jump][aria-current="location"]')?.dataset.lessonJump,
    scrolls:scrollAreas.flatMap(selector=>[...document.querySelectorAll(selector)].map((el,index)=>({selector,index,x:el.scrollLeft,y:el.scrollTop}))),
    detailsState,openDetails:detailsState.filter(item=>item.open).map(item=>item.key)};
}
export function restorePage(snapshot,{focus=true}={}) {
  if (!snapshot) return;
  cancelTopicAlignment();
  const detailsState=new Map((snapshot.detailsState||[]).map(item=>[item.key,item.open]));
  document.querySelectorAll('#main details').forEach((el,index)=>{const key=detailIdentity(el,index);if(!key)return;if(detailsState.has(key))el.open=detailsState.get(key);else if(snapshot.openDetails?.includes(key))el.open=true;});
  if(snapshot.lessonLocation)markLessonLocation(snapshot.lessonLocation);
  snapshot.scrolls.forEach(({selector,index,x,y})=>{const el=document.querySelectorAll(selector)[index];if(el){el.scrollLeft=x;el.scrollTop=y;}});
  window.scrollTo({top:snapshot.y,behavior:'instant'});
  if(focus&&snapshot.focus){const el=document.querySelector(snapshot.focus);el?.focus({preventScroll:true});if(typeof snapshot.start==='number')try{el?.setSelectionRange(snapshot.start,snapshot.end);}catch{}}
}
function markLessonLocation(id) {
  document.querySelectorAll('[data-lesson-jump]').forEach(control=>{
    if(control.dataset.lessonJump===id)control.setAttribute('aria-current','location');
    else control.removeAttribute('aria-current');
  });
}
export function captureAssignmentStep(event) {
  pendingAssignmentStep=null;
  if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const anchor=event.target.closest?.('.course-assignment nav a[href^="#/learn/"]');
  if(anchor&&anchor.target!=='_blank'&&!anchor.hasAttribute('download'))pendingAssignmentStep=anchor.getAttribute('href');
}
export function restoreAssignmentStep(hash) {
  const requested=pendingAssignmentStep;pendingAssignmentStep=null;
  if(!requested||requested!==hash)return false;
  const target=document.querySelector('#lesson-assignment');
  if(!target)return false;
  // Explicit step links continue the assignment. Browser Back keeps the exact
  // previous reading position instead, because it does not create this request.
  target.scrollIntoView({block:'start',behavior:'instant'});
  target.focus({preventScroll:true});markLessonLocation('lesson-assignment');
  return true;
}
export function captureTopicLink(event) {
  pendingTopicLink=null;
  if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const anchor=event.target.closest?.('#main a[href^="#/learn/"]');
  if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download')||anchor.dataset.learningReturn!==undefined)return;
  const href=anchor.getAttribute('href'),match=/^#\/learn\/[\w-]+\/[\w-]+\/(topic-[\w-]+)$/.exec(href);
  if(match)pendingTopicLink={href,id:match[1]};
}
export function restoreTopicLink(hash) {
  const requested=pendingTopicLink;pendingTopicLink=null;
  if(!requested||requested.href!==hash)return false;
  // An explicit search/graph result asks to read this topic. Unlike browser
  // Back or the return-task link, it takes precedence over a closed snapshot.
  return revealTopic(requested.id,hash);
}
export function cancelTopicAlignment() {
  pendingTopicAlignment?.cancel();
}
export function revealTopic(id,hash=window.location?.hash) {
  cancelTopicAlignment();
  const selector='#'+CSS.escape(id),detail=document.querySelector(selector);
  if(!detail?.matches('details.core-topic-detail'))return false;
  const summary=detail.querySelector('summary');
  detail.open=true;detail.scrollIntoView({block:'start',behavior:'instant'});
  summary?.focus({preventScroll:true});
  const doc=document,win=window;
  if(!doc.fonts?.ready||!win.requestAnimationFrame)return true;
  // Initial Chinese font layout can move a correctly aligned target. Correct
  // it once after fonts settle; never drag a reader back after any interaction,
  // restored history, route change, rerender, or explicit detail closure.
  const intentEvents=['wheel','touchstart','pointerdown','keydown','focusin','hashchange','popstate'];
  const task={frame:null,cancelled:false,cancel(){
    if(task.cancelled)return;
    task.cancelled=true;
    for(const type of intentEvents)win.removeEventListener(type,task.cancel,true);
    if(task.frame!==null)win.cancelAnimationFrame(task.frame);
    if(pendingTopicAlignment===task)pendingTopicAlignment=null;
  }};
  const stillRequested=()=>!task.cancelled&&pendingTopicAlignment===task&&win.location.hash===hash
    &&detail.isConnected&&detail.open&&doc.querySelector(selector)===detail&&doc.activeElement===summary;
  pendingTopicAlignment=task;
  for(const type of intentEvents)win.addEventListener(type,task.cancel,{capture:true,passive:true});
  Promise.resolve(doc.fonts.ready).then(()=>{
    if(!stillRequested()){task.cancel();return;}
    task.frame=win.requestAnimationFrame(()=>{
      if(stillRequested())detail.scrollIntoView({block:'start',behavior:'instant'});
      task.cancel();
    });
  }).catch(task.cancel);
  return true;
}
export function rememberPage(hash,view) {
  pageHistory.delete(hash);
  pageHistory.set(hash,{page:capturePage(),view:Object.fromEntries(viewKeys.filter(key=>Object.hasOwn(view,key)).map(key=>[key,structuredClone(view[key])]))});
  if(pageHistory.size>60)pageHistory.delete(pageHistory.keys().next().value);
}
export function recalledPage(hash,view) {
  const saved=pageHistory.get(hash);
  if(!saved)return;
  for(const key of viewKeys)if(!Object.hasOwn(saved.view,key))delete view[key];
  Object.assign(view,structuredClone(saved.view));
  return structuredClone(saved.page);
}
