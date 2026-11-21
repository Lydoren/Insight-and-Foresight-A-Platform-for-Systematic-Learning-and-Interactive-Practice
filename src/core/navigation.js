// UI continuity only: learning records remain in storage.js.
const scrollAreas = ['.km-scroll', '.kp-viewport', '.kg-viewport', '.outline', '.lesson-chapter-links', '.exp-directory', '.exp-search-results', '.main-nav', '.pv-directory', '.kg-view-switch','.review-directory nav','.study-outline nav'];
const pageHistory = new Map();
const viewKeys = ['subject','level','search','globalSearch','searchType','graphSearch','graphSubject','graphZoom','graphNode','graphMode','graphAll','graphTreeOpen','matrixFrom','matrixTo','panoramaCourse','panoramaZoom','lab','experimentSearch','practiceSubject','practiceMode','practiceCourse','practiceStatus','practiceFilterIds','practiceSearch','practiceConcept','practiceStage','practiceChapter','practiceTest','practiceAttempts','question','choice','checked','hints','reviewIds','projectSubject','projectStatus','transferSubject','transferFilter','seriesStages','noteTab','accountPlanStatus','accountPlanWhen','accountPlanSort','accountNotesQuery','accountNotesCourse','reviewSubject','reviewScope','reviewKey','reviewRevealed'];
function focusSelector(el) {
  if (!el || el === document.body || el.id === 'main') return null;
  if (el.id) return '#' + CSS.escape(el.id);
  const href=el.matches?.('a[href^="#/"]') && el.getAttribute('href');
  if(href){
    const selector='a[href="'+CSS.escape(href)+'"]';
    return el.closest('#main')?'#main '+selector:el.closest('.site-mobile-navigation')?'.site-mobile-navigation summary':'#header .main-nav '+selector;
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
  return {y:window.scrollY, focus:focusSelector(active), start:active?.selectionStart, end:active?.selectionEnd,
    scrolls:scrollAreas.flatMap(selector=>[...document.querySelectorAll(selector)].map((el,index)=>({selector,index,x:el.scrollLeft,y:el.scrollTop}))),
    openDetails:[...document.querySelectorAll('#main details')].flatMap((el,index)=>{const key=detailIdentity(el,index);return el.open&&key?[key]:[];})};
}
export function restorePage(snapshot,{focus=true}={}) {
  if (!snapshot) return;
  document.querySelectorAll('#main details').forEach((el,index)=>{const key=detailIdentity(el,index);if(key&&snapshot.openDetails.includes(key))el.open=true;});
  snapshot.scrolls.forEach(({selector,index,x,y})=>{const el=document.querySelectorAll(selector)[index];if(el){el.scrollLeft=x;el.scrollTop=y;}});
  window.scrollTo({top:snapshot.y,behavior:'instant'});
  if(focus&&snapshot.focus){const el=document.querySelector(snapshot.focus);el?.focus({preventScroll:true});if(typeof snapshot.start==='number')try{el?.setSelectionRange(snapshot.start,snapshot.end);}catch{}}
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
