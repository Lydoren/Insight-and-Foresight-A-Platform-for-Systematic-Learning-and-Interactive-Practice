import { esc, icon } from '../components/ui.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { codingExercises } from '../content/coding-exercises.js';
import {
  codingCatalogueEntries, codingCatalogueHref, codingCatalogueQueryLimit, codingCatalogueStages,
  codingCatalogueTopics, findCodingCatalogueEntries, readCodingCatalogue,
} from '../tools/coding-catalogue.js';
import { readCodeDraft, readCodingCompletion } from '../tools/coding-workspace.js';

const lastExerciseKey = 'zhiwei:code:v1:last-exercise';
const exerciseById = new Map(codingExercises.map(item=>[item.id,item]));
const topicById = new Map(codingCatalogueTopics.map(item=>[item.id,item]));
const stageById = new Map(codingCatalogueStages.map(item=>[item.id,item]));
const mobileNames = {
  all:'全部练习', foundation:'入门', algorithms:'算法', graphics:'空间图形',
  systems:'系统硬件', data:'数据科研', development:'软件开发',
};
const experienceExamples = ['study-minutes','first-sensor-reading','kmeans-iteration'];
const artSizes = {
  foundation:[333,140], algorithms:[336,140], graphics:[508,213], systems:[506,191],
  data:[339,140], development:[508,202],
};

export function rememberCodingExercise(id) {
  if (!exerciseById.has(id)) return;
  try { globalThis.localStorage.setItem(lastExerciseKey,id); } catch {}
}

function hasDraft(item) {
  return item.languages.some(({id})=>{
    const code = readCodeDraft(item.id,id);
    return code!==null && code.trim()!==exerciseById.get(item.id).starters[id].trim();
  });
}

function resumeLink() {
  let id;
  try { id = globalThis.localStorage.getItem(lastExerciseKey); } catch {}
  if (exerciseById.has(id)) return {id,label:'继续上次练习',title:exerciseById.get(id).title};
  const draft = codingCatalogueEntries.find(hasDraft);
  return draft
    ? {id:draft.id,label:'继续已有草稿',title:draft.title}
    : {id:'study-minutes',label:'从第一段程序开始',title:exerciseById.get('study-minutes').title};
}

function topicArt({id,icon:art}) {
  if (id==='foundation' || id==='graphics') {
    const asset = id==='foundation'?'keyboard':'spatial';
    return '<img src="assets/learning-icons/home-'+asset+'.webp" width="128" height="128" class="illustrated-icon" alt="" decoding="async">';
  }
  return illustratedIcon(art);
}

function directions(topic) {
  return codingCatalogueTopics.map(item=>'<button class="codecat-topic" type="button" data-codecat-topic="'+item.id
    +'" aria-label="'+item.label+'" aria-pressed="'+String(item.id===topic)+'">'+topicArt(item)
    +'<span class="codecat-topic-desktop">'+item.label+'</span><span class="codecat-topic-mobile">'+mobileNames[item.id]+'</span></button>').join('');
}

function stageOptions(stage) {
  return codingCatalogueStages.map(({id,label})=>'<option value="'+id+'"'+(id===stage?' selected':'')+'>'+label+'</option>').join('');
}

function cardArt(item, index) {
  const [width,height] = artSizes[item.topic];
  return '<picture class="codecat-card-art">'+(item.topic==='foundation'
    ? '<source media="(max-width: 670px)" srcset="assets/code-catalogue-foundation-mobile.webp" width="950" height="138">' : '')
    + '<img src="assets/code-catalogue-'+item.topic+'.webp" alt="" width="'+width+'" height="'+height+'" '
    + (index<3?'':'loading="lazy" ')+'decoding="async"></picture>';
}

function resource(href,label,title) {
  return '<a href="'+esc(href)+'" aria-label="'+esc(label+' · '+title)+'" title="'+esc(title)+'">'+label+'</a>';
}

function card(item, index, from) {
  const draft = hasDraft(item);
  const completed = readCodingCompletion(item.id);
  const action = draft?'继续写代码':completed.length?'再次练习':'开始写代码';
  const chapterName = item.course.title===item.chapter.title
    ? item.chapter.title : item.course.title+' · '+item.chapter.title;
  const related = [
    resource(item.chapter.href,'配套课程',chapterName),
    item.lab ? resource(item.lab.href,'看实验',item.lab.title) : '',
    item.project ? resource(item.project.href,'项目实作',item.project.title) : '',
  ].join('');
  return '<article class="codecat-card'+(item.id===from?' codecat-origin':'')+'" data-codecat-card="'+item.id+'" aria-labelledby="codecat-title-'+item.id+'">'
    + cardArt(item,index)
    + '<div class="codecat-card-copy"><h3 id="codecat-title-'+item.id+'">'+esc(item.title)+'</h3>'
    + '<p class="codecat-description">'+esc(item.description)+'</p>'
    + '<p class="codecat-course">'+esc(chapterName)+'</p>'
    + '<p class="codecat-card-meta"><span>'+stageById.get(item.stage).label+'</span><span>'+item.languages.map(({label})=>label).join(' · ')+'</span></p>'
    + '</div><div class="codecat-card-actions"><a class="codecat-start" data-codecat-start href="'+item.href+'" aria-label="'
    + esc(action+' · '+item.title)+'">'+icon('code')+'<span>'+action+'</span></a>'
    + '<nav aria-label="配套学习入口" class="codecat-links">'+related+'</nav></div></article>';
}

function visibleEntries(state) {
  const entries = findCodingCatalogueEntries(state);
  if (state.topic!=='all' || state.stage!=='all' || state.query) return entries;
  const examples = experienceExamples.map(id=>entries.find(item=>item.id===id)).filter(Boolean);
  return [...examples,...entries.filter(item=>!experienceExamples.includes(item.id))];
}

function renderCards(entries,from) {
  if (entries.length) return entries.map((item,index)=>card(item,index,from)).join('');
  return '<div class="codecat-empty" data-codecat-empty><p>没有找到符合当前条件的题目。</p>'
    + '<button type="button" data-codecat-reset>查看全部练习</button></div>';
}

export function codingCataloguePage(state,{practiceSource}={}) {
  const resume = resumeLink();
  const entries = visibleEntries(state);
  const practiceHref = /^#\/practice(?:\/[\w-]+)*$/u.test(practiceSource??'') ? practiceSource : '#/practice/cs';
  return '<section class="page codecat-page" data-coding-catalogue><header class="codecat-hero">'
    + '<div class="codecat-hero-copy"><h1>编程练习目录</h1>'
    + '<p>按知识方向找题，<br class="codecat-only-mobile">写出可验证的程序。</p>'
    + '<a data-codecat-resume href="#/code/'+resume.id+'" aria-label="'+esc(resume.label+' · '+resume.title)+'">'+resume.label+' '+icon('arrow')+'</a></div>'
    + '<picture class="codecat-hero-art"><source media="(max-width: 670px)" srcset="assets/code-catalogue-shiji-mobile.webp" width="567" height="311">'
    + '<img src="assets/code-catalogue-shiji.webp" width="854" height="296" alt="拾迹一手翻题卡，一手在键盘上敲代码" fetchpriority="high"></picture></header>'
    + '<div class="codecat-layout"><form class="codecat-search" role="search" aria-label="搜索编程练习"><label>'
    + icon('search')+'<input type="search" id="codecat-query" data-codecat-search value="'+esc(state.query)
    + '" maxlength="'+codingCatalogueQueryLimit+'" autocomplete="off" aria-label="搜题目、课程、实验或关键词" placeholder="搜题目、课程、实验或关键词"></label>'
    + '<button type="submit">搜索</button></form><label class="codecat-stages"><select id="codecat-stage" data-codecat-stage aria-label="练习阶段">'
    + stageOptions(state.stage)+'</select></label>'
    + '<aside class="codecat-directions" aria-labelledby="codecat-directions-title"><h2 id="codecat-directions-title">知识方向</h2>'
    + '<div class="codecat-direction-list" role="group" aria-label="按知识方向筛选">'+directions(state.topic)+'</div></aside>'
    + '<section class="codecat-results" aria-labelledby="codecat-result-title"><header class="codecat-result-heading">'
    + '<h2 id="codecat-result-title" tabindex="-1">'+topicById.get(state.topic).label+'</h2>'
    + '<p data-codecat-count role="status" aria-live="polite">'+entries.length+' 道题</p>'
    + '<button type="button" class="codecat-reset" data-codecat-reset'+(state.topic==='all'&&state.stage==='all'&&!state.query?' hidden':'')+'>清除筛选</button>'
    + '<a class="codecat-native" data-codecat-native href="'+codingCatalogueHref({query:'本机编译'})+'">Java、C、C++ 练习 '+icon('arrow')+'</a>'
    + '<a data-codecat-practice href="'+practiceHref+'">章节练习 '+icon('arrow')+'</a></header>'
    + '<div class="codecat-cards" data-codecat-results>'+renderCards(entries,state.from)+'</div></section></div></section>';
}

export function mountCodingCatalogue(root, initial, onState) {
  const subscriptions = new AbortController();
  const options = {signal:subscriptions.signal};
  const q = selector=>root.querySelector(selector);
  const form = q('.codecat-search');
  const input = q('[data-codecat-search]');
  const stage = q('[data-codecat-stage]');
  const results = q('[data-codecat-results]');
  const heading = q('#codecat-result-title');
  const count = q('[data-codecat-count]');
  const reset = q('.codecat-reset');
  const filters = [...root.querySelectorAll('[data-codecat-topic]')];
  let current = initial;
  let composing = false;

  function change(patch) {
    const href = codingCatalogueHref({...current,...patch,from:null});
    if (href===codingCatalogueHref(current)) return;
    current = readCodingCatalogue(href.split('/').slice(3));
    const entries = visibleEntries(current);
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.codecatTopic===current.topic)));
    stage.value = current.stage;
    heading.textContent = topicById.get(current.topic).label;
    const currentCount = entries.length+' 道题';
    if (count.textContent!==currentCount) count.textContent=currentCount;
    reset.hidden = current.topic==='all' && current.stage==='all' && !current.query;
    results.innerHTML = renderCards(entries,current.from);
    onState(current);
  }

  input.addEventListener('compositionstart',()=>{composing=true;},options);
  input.addEventListener('compositionend',()=>{composing=false;change({query:input.value});},options);
  input.addEventListener('input',event=>{if(!composing && !event.isComposing) change({query:input.value});},options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    change({query:input.value});
    input.value = current.query;
    heading.scrollIntoView({block:'nearest',behavior:'instant'});
    heading.focus({preventScroll:true});
  },options);
  stage.addEventListener('change',()=>change({stage:stage.value}),options);
  root.addEventListener('click',event=>{
    const topic = event.target.closest('[data-codecat-topic]');
    if (topic) change({topic:topic.dataset.codecatTopic});
    if (event.target.closest('[data-codecat-reset]')) {
      input.value='';
      change({topic:'all',stage:'all',query:''});
      input.focus();
    }
  },options);
  return ()=>subscriptions.abort();
}

export function focusCodingCatalogueCard(root,id) {
  if (!root || !exerciseById.has(id)) return;
  const card = root.querySelector('[data-codecat-card="'+id+'"]');
  if (!card) return;
  card.scrollIntoView({block:'center',behavior:'instant'});
  card.querySelector('[data-codecat-start]').focus({preventScroll:true});
}
