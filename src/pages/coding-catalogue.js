import { esc, icon, link } from '../components/ui.js';
import { smallIllustratedIcon } from '../components/illustrated-icon.js';
import { codingExercises } from '../content/coding-exercises.js';
import {
  codingCatalogueHref, codingCatalogueQueryLimit, codingCatalogueStages,
  codingCatalogueTopics, findCodingCatalogueEntries, readCodingCatalogue,
} from '../tools/coding-catalogue.js';
import { codingLanguages, hasCodeDraft, latestCodingDraft, readCodingCompletion } from '../tools/coding-workspace.js';
import { studyServicePractice, studyServicePracticeProgress } from '../tools/coding-practice-path.js';

const exerciseById = new Map(codingExercises.map(item => [item.id, item]));
const stepIcons = ['search', 'layers', 'target'];
const labels = { new: '未开始', draft: '进行中', passed: '已完成' };
const shortLanguages = { javascript: 'JS', python: 'Python', java: 'Java', c: 'C', cpp: 'C++' };
const topicIcons = { foundation:'home', algorithms:'graph', graphics:'lab', systems:'systems', data:'research', development:'code' };

function exerciseStatus(exercise) {
  if (readCodingCompletion(exercise.id).length) return 'passed';
  if (Object.keys(exercise.starters).some(language => hasCodeDraft(exercise, language))) return 'draft';
  return 'new';
}

function progressBadge(status) {
  const image = status==='passed' ? 'check' : status==='draft' ? 'clock' : undefined;
  return '<span class="codecat-status" data-progress="'+status+'">'+(image ? icon(image) : '')+labels[status]+'</span>';
}

function resumeLink() {
  const draft = latestCodingDraft();
  return draft
    ? {href:draft.href,label:'继续写代码',description:draft.title+' · '+draft.languageLabel}
    : {href:'#/code/study-minutes',label:'写第一段代码',description:exerciseById.get('study-minutes').title};
}

function directions(topic, practiceHref) {
  return '<aside class="codecat-directions" aria-label="编程练习入口"><div class="codecat-side-title">'+icon('code')+'编程练习</div>'
    +'<button type="button" data-codecat-jump="results">'+icon('table')+'全部编程题</button>'
    +'<button type="button" data-codecat-jump="path">'+icon('chart')+'学习记录服务</button>'
    +link('#/computer-studio/typing',icon('notes')+'从键盘开始')
    +link('#/computer-studio/project/service',icon('layers')+'独立项目')
    +'<a data-codecat-practice href="'+esc(practiceHref)+'">'+icon('book')+'章节练习</a>'
    +'<details class="codecat-topics"'+(topic==='all'?'':' open')+'><summary>按知识方向找题</summary>'
    +'<div class="codecat-direction-list" role="group" aria-label="按知识方向筛选">'+codingCatalogueTopics.map(item =>
      '<button class="codecat-topic" type="button" data-codecat-topic="'+item.id+'" aria-pressed="'
      +String(item.id===topic)+'">'+(item.id==='all'?icon('table'):smallIllustratedIcon(item.icon))+esc(item.label)+'</button>').join('')
    +'</div></details></aside>';
}

function practicePath() {
  const { steps, count } = studyServicePracticeProgress();
  return '<section class="codecat-path" data-codecat-practice-path aria-labelledby="codecat-path-title">'
    +'<header><h2 id="codecat-path-title" tabindex="-1">分步实战 · 学习记录服务</h2>'
    +'<p>'+count+' / '+steps.length+' 步完成</p></header><ol>'+steps.map(step => {
      const status = exerciseStatus(exerciseById.get(step.id));
      return '<li><a href="'+step.href+'" class="codecat-step"><span class="codecat-step-number">'
        +String(step.number).padStart(2,'0')+'</span><span class="codecat-step-icon">'+icon(stepIcons[step.number-1])+'</span>'
        +'<strong>'+esc(step.label)+'</strong>'+progressBadge(status)+'<span class="codecat-step-skill">'+esc(step.skill)+'</span>'
        +'<span class="codecat-step-level">'+(step.number===1?'基础实作':'进阶实作')+'</span>'
        +icon('arrow','codecat-step-arrow')+'</a></li>';
    }).join('')+'</ol></section>';
}

function stageOptions(stage) {
  return codingCatalogueStages.map(({id,label}) => '<option value="'+id+'"'+(id===stage?' selected':'')+'>'+label+'</option>').join('');
}

function languageButtons(selected) {
  return Object.entries({ all:'全部', ...shortLanguages }).map(([id,label]) =>
    '<button type="button" data-codecat-language="'+id+'" aria-pressed="'+(id===(selected??'all'))+'" aria-label="'
    +esc(codingLanguages[id]??'全部语言')+'">'+label+'</button>').join('');
}

function progressOptions(selected) {
  return Object.entries({all:'全部状态',...labels}).map(([id,label]) =>
    '<option value="'+id+'"'+(id===(selected??'all')?' selected':'')+'>'+label+'</option>').join('');
}

function resource(href,label,title) {
  return '<a href="'+esc(href)+'" aria-label="'+esc(label+' · '+title)+'" title="'+esc(title)+'">'+label+'</a>';
}

function card(item, from, language) {
  const status = exerciseStatus(exerciseById.get(item.id));
  const action = status==='draft'?'继续写代码':status==='passed'?'再次练习':'开始写代码';
  const chapterName = item.course.title===item.chapter.title ? item.chapter.title : item.course.title+' · '+item.chapter.title;
  const related = [
    resource(item.chapter.href,'配套课程',chapterName),
    item.lab ? resource(item.lab.href,'看实验',item.lab.title) : '',
    item.project ? resource(item.project.href,'项目实作',item.project.title) : '',
  ].join('');
  return '<article class="codecat-card'+(item.id===from?' codecat-origin':'')+'" data-codecat-card="'+item.id+'" aria-labelledby="codecat-title-'+item.id+'">'
    +'<span class="codecat-row-art">'+smallIllustratedIcon(topicIcons[item.topic])+'</span>'
    +'<div class="codecat-card-copy"><h3 id="codecat-title-'+item.id+'">'+esc(item.title)+'</h3>'
    +'<p class="codecat-description">'+esc(item.description)+'</p>'
    +'<nav aria-label="配套学习入口" class="codecat-links">'+related+'</nav></div>'
    +'<div class="codecat-card-languages">'+item.languages.map(({id,label}) =>
      '<span data-language="'+id+'" title="'+esc(label)+'">'+esc(shortLanguages[id])+'</span>').join('')+'</div>'
    +'<div class="codecat-card-progress">'+progressBadge(status)+'<span class="codecat-stage-label">'+esc(codingCatalogueStages.find(stage => stage.id===item.stage).label)+'</span></div>'
    +'<a class="codecat-start" data-codecat-start href="'+item.href+(language?'/language/'+language:'')+'" aria-label="'
    +esc(action+' · '+item.title)+'">'+(status==='draft'?'继续':'练习')+icon('arrow')+'</a></article>';
}

function hasFilters({topic,stage,query,language,progress}) {
  return topic!=='all' || stage!=='all' || Boolean(query || language || progress);
}

function visibleEntries(state) {
  const entries = findCodingCatalogueEntries(state);
  if (state.progress) return entries.filter(item => exerciseStatus(exerciseById.get(item.id))===state.progress);
  if (hasFilters(state)) return entries;
  const ids = studyServicePractice.steps.map(step => step.id);
  const examples = ids.map(id => entries.find(item => item.id===id)).filter(Boolean);
  return [...examples, ...entries.filter(item => !ids.includes(item.id))];
}

function renderCards(entries,state) {
  if (entries.length) return entries.map(item => card(item,state.from,state.language)).join('');
  return '<div class="codecat-empty" data-codecat-empty><p>没有找到符合当前条件的题目。</p>'
    +'<button type="button" data-codecat-reset>查看全部练习</button></div>';
}

export function codingCataloguePage(state,{practiceSource}={}) {
  const resume = resumeLink();
  const entries = visibleEntries(state);
  const practiceHref = /^#\/practice(?:\/[\w-]+)*$/u.test(practiceSource??'') ? practiceSource : '#/practice/cs';
  return '<section class="page codecat-page" data-coding-catalogue>'+directions(state.topic,practiceHref)
    +'<div class="codecat-main"><header class="codecat-hero"><div class="codecat-hero-copy"><h1>编程练习</h1>'
    +'<p>从第一题到独立项目</p><a data-codecat-resume href="'+esc(resume.href)+'" aria-label="'
    +esc(resume.label+' · '+resume.description)+'">'+resume.label+' '+icon('arrow')+'</a></div>'
    +'<img class="codecat-hero-art" src="assets/shiji-code-hero.webp" alt="" width="868" height="244" fetchpriority="high"></header>'
    +practicePath()+'<section class="codecat-results" aria-labelledby="codecat-result-title">'
    +'<header class="codecat-toolbar"><h2 id="codecat-result-title" class="sr-only" tabindex="-1">编程题库</h2>'
    +'<form class="codecat-search" role="search" aria-label="搜索编程练习"><label>'+icon('search')
    +'<input type="search" id="codecat-query" data-codecat-search value="'+esc(state.query)+'" maxlength="'+codingCatalogueQueryLimit
    +'" autocomplete="off" aria-label="搜题目、课程、实验或关键词" placeholder="搜题目、课程、实验或关键词"></label></form>'
    +'<div class="codecat-language-filters" role="group" aria-label="筛选编程语言">'+languageButtons(state.language)+'</div>'
    +'<div class="codecat-selects"><select id="codecat-stage" data-codecat-stage aria-label="练习阶段">'+stageOptions(state.stage)+'</select>'
    +'<select data-codecat-progress aria-label="完成状态">'+progressOptions(state.progress)+'</select></div>'
    +'<p data-codecat-count role="status" aria-live="polite">共 '+entries.length+' 道题</p>'
    +'<button type="button" class="codecat-reset" data-codecat-reset'+(hasFilters(state)?'':' hidden')+'>清除筛选</button></header>'
    +'<div class="codecat-cards" data-codecat-results>'+renderCards(entries,state)+'</div></section></div></section>';
}

export function mountCodingCatalogue(root, initial, onState) {
  const subscriptions = new AbortController();
  const options = {signal:subscriptions.signal};
  const q = selector => root.querySelector(selector);
  const form = q('.codecat-search');
  const input = q('[data-codecat-search]');
  const stage = q('[data-codecat-stage]');
  const progress = q('[data-codecat-progress]');
  const results = q('[data-codecat-results]');
  const heading = q('#codecat-result-title');
  const count = q('[data-codecat-count]');
  const reset = q('.codecat-reset');
  const topics = [...root.querySelectorAll('[data-codecat-topic]')];
  const languages = [...root.querySelectorAll('[data-codecat-language]')];
  let current = initial;
  let composing = false;

  function change(patch) {
    const href = codingCatalogueHref({...current,...patch,from:null});
    if (href===codingCatalogueHref(current)) return;
    current = readCodingCatalogue(href.split('/').slice(3));
    const entries = visibleEntries(current);
    topics.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.codecatTopic===current.topic)));
    languages.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.codecatLanguage===(current.language??'all'))));
    stage.value = current.stage;
    progress.value = current.progress??'all';
    const currentCount = '共 '+entries.length+' 道题';
    if (count.textContent!==currentCount) count.textContent=currentCount;
    reset.hidden = !hasFilters(current);
    results.innerHTML = renderCards(entries,current);
    onState(current);
  }

  const resetSearch = () => {
    input.value = '';
    change({topic:'all',stage:'all',query:'',language:null,progress:null});
  };
  function jumpTo(anchor) {
    anchor.scrollIntoView({block:'start',behavior:'instant'});
    anchor.focus({preventScroll:true});
  }
  input.addEventListener('compositionstart',()=>{composing=true;},options);
  input.addEventListener('compositionend',()=>{composing=false;change({query:input.value});},options);
  input.addEventListener('input',event=>{if(!composing && !event.isComposing) change({query:input.value});},options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    change({query:input.value});
    input.value = current.query;
    jumpTo(heading);
  },options);
  stage.addEventListener('change',()=>change({stage:stage.value}),options);
  progress.addEventListener('change',()=>change({progress:progress.value}),options);
  root.addEventListener('click',event=>{
    const topic = event.target.closest('[data-codecat-topic]');
    if (topic) change({topic:topic.dataset.codecatTopic});
    const language = event.target.closest('[data-codecat-language]');
    if (language) change({language:language.dataset.codecatLanguage});
    const jump = event.target.closest('[data-codecat-jump]');
    if (jump?.dataset.codecatJump==='path') jumpTo(q('#codecat-path-title'));
    if (jump?.dataset.codecatJump==='results') {
      resetSearch();
      input.scrollIntoView({block:'start',behavior:'instant'});
      input.focus({preventScroll:true});
    }
    if (event.target.closest('[data-codecat-reset]')) {
      resetSearch();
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
