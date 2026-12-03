import { esc,icon,link } from '../components/ui.js';
import { courseArt } from '../components/course-art.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { exerciseSticker } from '../components/exercise-sticker.js';
import { chapterActionLinks } from '../tools/chapter-actions.js';
import { catalogueDirections,catalogueDirection,findCatalogueCourses,chooseCatalogueChapter } from '../tools/course-catalogue.js';

const pageSize = 9;
const browse = { direction:'all',query:'',page:0 };
const lesson = (courseId,chapterId) => '#/learn/'+courseId+'/'+chapterId;

function progressLabel(entry, done) {
  return '已完成 '+done+' / '+entry.chapters.length+' 节';
}

function chapterRows(course, chapters) {
  return chapters.map(({chapter,conceptId,matchingTopics=[]}) => {
    const actions=chapterActionLinks(course,chapter,{conceptId,scope:'computer'});
    const href=lesson(course.id,chapter.id);
    return '<li data-catalogue-chapter="'+esc(chapter.id)+'">'
      +link(href,esc(chapter.title),'cc-chapter-link')
      +(matchingTopics.length?'<ul class="cc-topic-matches">'+matchingTopics.map(({id,title})=>'<li>'
        +link(href+'/'+id,'深入单元 · '+esc(title))+'</li>').join('')+'</ul>':'')
      +(actions.labs.length||actions.code.length||conceptId?'<div class="cc-chapter-actions">'
        +actions.labs.map(({href,label})=>link(href,'实验 · '+esc(label))).join('')
        +actions.code.map(({href,label})=>link(href,'代码 · '+esc(label))).join('')
        +(conceptId?link('#/map/node/'+conceptId,'知识图谱'):'')+'</div>':'')+'</li>';
  }).join('');
}

function courseCover(course,direction) {
  if(course.id==='cs-computer-use') return exerciseSticker('typing');
  if(course.id==='cs-programming') return exerciseSticker('retry');
  return courseArt(course.id,{fallback:illustratedIcon(catalogueDirection(direction).icon)});
}

function courseCard({entry,matchingChapters},completed,lastLesson) {
  const {course,prerequisites,subjectLabel}=entry;
  const {next,label,done}=chooseCatalogueChapter(entry,completed,lastLesson);
  return '<article class="cc-course" data-catalogue-course="'+esc(course.id)+'">'
    +'<header class="cc-course-heading"><div class="cc-course-art" aria-hidden="true">'
    +courseCover(course,entry.direction)+'</div><div><h3>'+esc(course.title)+'</h3>'
    +'<p>'+esc(course.summary)+'</p></div></header>'
    +(subjectLabel?'<p class="cc-support">'+esc(subjectLabel)+'</p>':'')
    +'<div class="cc-prior"><strong>先修</strong>'
    +(prerequisites.length?'<div>'+prerequisites.map(prior=>link(lesson(prior.id,prior.chapters[0].id),esc(prior.title))).join('')+'</div>':'<span>可直接开始</span>')
    +'</div><label class="cc-progress"><span>'+progressLabel(entry,done)+'</span>'
    +'<progress value="'+done+'" max="'+entry.chapters.length+'"></progress></label>'
    +(matchingChapters.length?'<section class="cc-matches" aria-label="匹配章节"><h4>匹配章节</h4><ol>'
      +chapterRows(course,matchingChapters)+'</ol></section>':'')
    +'<div class="cc-course-actions">'+link(lesson(course.id,next.chapter.id),icon('play')+esc(label),'cc-primary')
    +'<details id="cc-chapters-'+esc(course.id)+'"><summary class="cc-secondary">'+icon('book')+'查看章节</summary>'
    +'<ol>'+chapterRows(course,entry.chapters)+'</ol>'
    +(entry.module?link('#/computer/'+entry.module.id,'学习方向 · '+esc(entry.module.title),'cc-course-module'):'')
    +'</details></div></article>';
}

function renderResults(results,progress) {
  if(!results.length) return '<div class="cc-empty"><p>没有符合条件的课程。</p>'
    +'<button type="button" class="cc-primary" data-cc-reset>清除筛选</button></div>';
  const completed=new Set(progress.completed ?? []);
  return results.slice(browse.page*pageSize,(browse.page+1)*pageSize)
    .map(result=>courseCard(result,completed,progress.lastLesson)).join('');
}

function resultSummary(count) {
  const context=browse.query.trim()?'“'+browse.query.trim()+'” · ':'';
  if(count<=pageSize) return context+count+' 门课程';
  const start=browse.page*pageSize+1;
  return context+count+' 门课程 · 显示 '+start+'–'+Math.min(count,start+pageSize-1);
}

const resultsTitle = () => browse.query.trim()?'搜索结果':catalogueDirection(browse.direction).label;

export function courseCataloguePage(progress={}) {
  const direction = catalogueDirection(browse.direction);
  const results=findCatalogueCourses(direction.id,browse.query);
  return '<div class="page cc-page" data-course-catalogue>'
    +'<header class="cc-hero" data-shiji="map-open"><div class="cc-hero-copy"><h1>课程总览</h1>'
    +'<p>按方向浏览，从先修课学到实验和项目。</p>'
    +link('#/computer','‹ 返回课程路线','cc-return')+'</div>'
    +'<img class="cc-hero-scene" src="assets/course-catalogue-observatory.webp" alt="" width="1680" height="560" fetchpriority="high">'
    +exerciseSticker('map-open','cc-hero-mascot')+'</header>'
    +'<div class="cc-layout"><form class="cc-search" data-cc-search>'+icon('search')
    +'<label class="sr-only" for="course-catalogue-query">搜索课程或章节</label>'
    +'<input id="course-catalogue-query" type="search" maxlength="100" placeholder="搜索课程或章节" value="'+esc(browse.query)+'">'
    +'<button class="cc-primary" type="submit">搜索</button></form>'
    +'<aside class="cc-facets" aria-labelledby="cc-direction-title"><h2 id="cc-direction-title">学习方向</h2>'
    +'<div role="group" aria-label="按学习方向筛选">'+catalogueDirections.map(({id,label,icon:name})=>'<button type="button" data-cc-direction="'
      +id+'" aria-pressed="'+(direction.id===id)+'">'+illustratedIcon(name)+'<span>'+esc(label)+'</span></button>').join('')+'</div></aside>'
    +'<section class="cc-result-section" aria-labelledby="cc-result-heading"><header class="cc-result-heading">'
    +'<h2 id="cc-result-heading" tabindex="-1">'+esc(resultsTitle())+'</h2>'
    +'<p role="status" data-cc-count>'+esc(resultSummary(results.length))+'</p></header>'
    +'<div class="cc-results" data-cc-results>'+renderResults(results,progress)+'</div>'
    +'<nav class="cc-pager" aria-label="课程分页"'+(results.length>pageSize?'':' hidden')+'>'
    +'<button type="button" class="cc-secondary" data-cc-page="-1">上一页</button>'
    +'<span data-cc-page-number></span><button type="button" class="cc-secondary" data-cc-page="1">下一页</button>'
    +'</nav></section></div></div>';
}

export function mountCourseCatalogue(root,progress) {
  const controller=new AbortController();
  const options={signal:controller.signal};
  const form=root.querySelector('[data-cc-search]');
  const input=form.querySelector('input');
  const directionButtons=[...root.querySelectorAll('[data-cc-direction]')];
  const heading=root.querySelector('#cc-result-heading');
  const count=root.querySelector('[data-cc-count]');
  const cards=root.querySelector('[data-cc-results]');
  const pager=root.querySelector('.cc-pager');
  const previous=pager.querySelector('[data-cc-page="-1"]');
  const next=pager.querySelector('[data-cc-page="1"]');
  const pagerStatus=pager.querySelector('[data-cc-page-number]');

  function update(renderCards=true) {
    const results=findCatalogueCourses(browse.direction,browse.query);
    const pageCount=Math.max(1,Math.ceil(results.length/pageSize));
    browse.page=Math.max(0,Math.min(browse.page,pageCount-1));
    heading.textContent=resultsTitle();
    count.textContent=resultSummary(results.length);
    if(renderCards) cards.innerHTML=renderResults(results,progress);
    pager.hidden=pageCount===1;
    previous.disabled=browse.page===0;
    next.disabled=browse.page===pageCount-1;
    pagerStatus.textContent='第 '+(browse.page+1)+' / '+pageCount+' 页';
    for(const button of directionButtons) button.setAttribute('aria-pressed',String(button.dataset.ccDirection===browse.direction));
  }

  function focusResults() {
    heading.scrollIntoView({block:'start'});
    heading.focus({preventScroll:true});
  }

  form.addEventListener('submit',event=>{
    event.preventDefault();
    browse.query=input.value.slice(0,100);
    browse.page=0;
    update();
    focusResults();
  },options);
  input.addEventListener('search',()=>{
    if(input.value || !browse.query) return;
    browse.query='';
    browse.page=0;
    update();
  },options);
  root.addEventListener('click',event=>{
    const direction=event.target.closest('[data-cc-direction]');
    const turn=event.target.closest('[data-cc-page]');
    if(direction) {
      browse.direction=direction.dataset.ccDirection;
      browse.page=0;
      update();
    } else if(turn) {
      browse.page+=Number(turn.dataset.ccPage);
      update();
      focusResults();
    } else if(event.target.closest('[data-cc-reset]')) {
      Object.assign(browse,{direction:'all',query:'',page:0});
      input.value='';
      update();
      input.focus();
    }
  },options);
  update(false);
  return ()=>controller.abort();
}

