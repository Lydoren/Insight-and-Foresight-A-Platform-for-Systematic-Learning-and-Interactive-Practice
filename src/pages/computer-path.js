import { courses,esc,icon,learnHref,link,missing,state,view } from '../core/context.js';
import { computerChapterIds,computerCurriculumSources,computerModuleById,computerPrimaryPath } from '../content/computer-roadmap.js';
import { computerKnowledgeAreas,computerLearningPaths } from '../content/computer-learning-paths.js';
import { courseDependencies } from '../content/course-system.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { computerGroups,bridgeFeedback } from '../tools/computer-path.js';
import { mountComputerGraph } from './computer-graph.js';
import { computerDirectionPage, mountComputerDirection } from './computer-direction.js';
import { chapterActionLinks } from '../tools/chapter-actions.js';
import { visualSeriesHref } from '../content/visual-experiment-series.js';
export { computerGraphPage } from './computer-graph.js';

const experiments='#/computer-visual';
const studio='#/computer-studio/';
const route=id=>id?'#/computer/'+id:'#/computer';

const homeExperiences = [
  ['code','敲代码解决真实问题','浏览器运行与本机编译','#/code/catalogue'],
  ['algorithm','算法可视化','从查找到图上选路',visualSeriesHref('algorithms')],
  ['spatial','二维／三维空间实验','从坐标变换到遮挡与光照',visualSeriesHref('spatial')],
];

function homeIcon(name) {
  return '<img class="cs-home-icon" src="assets/learning-icons/home-'+name+'.webp" alt="" width="208" height="208" decoding="async">';
}

export function computerHome() {
  const last=state.lastLesson;
  const [lastCourse,lastChapter] = typeof last === 'string' ? last.split('/') : [last?.courseId, last?.chapterId];
  const resume = computerChapterIds.has(lastChapter)
    && courses.some(course => course.id === lastCourse && course.chapters.some(chapter => chapter.id === lastChapter))
    ? learnHref(lastCourse,lastChapter) : '';
  const tiles=[
    ['键盘练习','从键位到代码输入','keyboard',studio+'typing'],
    ['课程总览','按方向找课程与章节','course',route('catalogue')],
    ['实验目录','按主题选择可视化实验','lab',experiments+'/catalogue'],
    ['独立项目','从需求做到可交付作品','project',studio+'project'],
  ];
  return '<div class="page cs-main cs-home"><div class="cs-home-observatory"><header class="cs-home-hero">'
    + '<div class="cs-home-copy"><h1>看见计算过程，<br>从零做出作品</h1>'
    + '<p><span class="cs-home-subtitle-lead">用实验、动手练习和项目，</span>系统学习计算机科学。</p></div>'
    + '<figure class="shiji-home-figure" data-shiji="welcome"><picture class="shiji-home-art"><source media="(max-width: 680px)" srcset="assets/shiji-observatory-mobile.webp">'
    + '<img src="assets/shiji-observatory.webp" alt="" width="953" height="419" fetchpriority="high"></picture>'
    + '<img class="shiji-home-mascot" data-shiji-still src="assets/shiji-stickers/match.webp" alt="拾迹举起核对板" width="360" height="360">'
    + '<img class="shiji-home-mascot shiji-motion-art" src="assets/shiji-stickers/think.webp" alt="" width="360" height="360" hidden>'
    + '<button type="button" class="cs-motion-button" data-shiji-play aria-pressed="false">看拾迹行动</button>'
    + '<figcaption class="sr-only" role="status"></figcaption></figure></header>'
    + '<nav class="cs-home-experiences" aria-label="立即动手体验">'
    + homeExperiences.map(([id,title,description,href]) => '<a class="cs-home-entry cs-home-entry-'+id+'" href="'+href+'">'
      + homeIcon(id)+'<span><strong>'+title+'</strong><span>'+description+'</span></span>'+icon('arrow')+'</a>').join('')
    + '</nav><nav class="cs-home-actions" aria-label="开始学习">'
    + link(experiments,'浏览可视化实验 '+icon('arrow'),'button cs-primary')
    + link(route('foundations'),'从基础开始 '+icon('arrow'),'button cs-secondary')
    + (resume ? link(resume,'继续上次学习 '+icon('arrow'),'cs-resume') : '')+'</nav></div>'
    + '<nav class="cs-home-entries" aria-label="计算机学习入口">'
    + tiles.map(([title,description,name,href]) => '<a href="'+href+'">'
      + (name==='keyboard' ? homeIcon(name) : illustratedIcon(name))+'<span><strong>'+title+'</strong><span>'+description+'</span></span></a>').join('')
    + '</nav><section class="cs-home-feature"><div><h2>顺序查找和二分查找，谁先找到？</h2>'
    + link('#/algorithm-workbench/search','对照两种查找 '+icon('arrow'),'button cs-primary')
    + '</div><img src="assets/home-compare-observatory.webp" alt="" width="840" height="202" loading="lazy"></section></div>';
}

const courseFor=id=>courses.find(c=>c.id===id);
const roadmapDirections=[
  ['foundations','基础起步','计算机入门与编程',[0]],
  ['math','数学支撑','离散、线代、微积分与统计',[1]],
  ['core','计算机主干','算法、系统、网络与数据',[2]],
  ['practice','开发与研究','工程开发、硬件实践与科研',[3,4]],
];
const roadmapFeatures=[
  ['first-project','code','做一个实用网站','从创建任务到维护和验收。'],
  ['ai-data','chart','数据分析与可视化','整理记录并核对模型表现。'],
  ['command-line-tool','settings','我的第一个命令行工具','读入文件、汇总数据并写测试。'],
  ['research','flask','算法与科研探索','提交一份能复做的计算实验。'],
];
const roadmapMilestones=[
  ['计算机基础','熟悉键盘与文件','keyboard'],
  ['编程基础','写出第一个程序','code'],
  ['记录结构','组织与查询数据','data'],
  ['应用开发','把需求做成应用','project'],
  ['本机服务','让程序持续运行','systems'],
  ['工程交付','验证并发布作品','practice'],
];
const roadmapCoursePreview=['cs-computer-use','math-discrete','cs-algorithms'];
const researchDirections=[
  ['research-algorithms','graph','交付正确性用例、配对计时与复跑命令。',['engineering','algorithms','research']],
  ['research-systems','systems','提交逐轮队长、交付量、丢弃量及稳定条件。',['engineering','networks','research']],
  ['research-graphics','chart','提交覆盖差异、配对耗时与可复跑的图形评估。',['linear-algebra','graphics','research']],
  ['research-software-reliability','code','复跑截止时间边界，找到失败轨迹首次偏离的事件。',['engineering','development','research']],
  ['research-ai-data','data','交付包含分组划分、基线误差和失败组别的报告。',['ai','discrete','research']],
];
const researchActionLabels=['学先修','做实验','写报告'];

function subjectsIndex() {
  return '<aside class="rp-catalog" aria-labelledby="rp-catalog-title"><h2 id="rp-catalog-title">按方向选课</h2>'
    +link(route('catalogue'),illustratedIcon('search')+'<span>搜索课程与章节</span>'+icon('arrow'),'rp-catalogue-link')
    +roadmapDirections.map(([id,label,description,groups])=>{
      const modules=groups.flatMap(index=>computerGroups[index][1]);
      return '<details class="rp-direction'+(id==='foundations'?' is-current':'')+'">'
        +'<summary><img src="assets/roadmap-'+id+'.webp" alt="" width="108" height="82">'
        +'<span class="rp-direction-copy"><strong>'+esc(label)+'</strong><span class="rp-direction-description">'
        +esc(description)+'</span></span>'+icon('arrow')+'</summary>'
        +'<nav aria-label="'+esc(label)+'">'+modules.map(module=>link(route(module.id),esc(module.title))).join('')+'</nav></details>';
    }).join('')+'</aside>';
}

function courseTable(catalog) {
  return '<section class="rp-course-list" aria-labelledby="rp-course-title"><h3 id="rp-course-title">课程与先修</h3>'
    +'<table role="table"><colgroup><col class="rp-course-name-col"><col class="rp-course-prior-col"><col><col class="rp-course-action-col"></colgroup>'
    +'<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">课程名称</th>'
    +'<th role="columnheader" scope="col">先修要求</th><th role="columnheader" scope="col" colspan="2">课程简介</th></tr></thead>'
    +'<tbody role="rowgroup">'+catalog.map(course=>{
      const chapters=course.chapters.filter(ch=>computerChapterIds.has(ch.id));
      const done=chapters.filter(ch=>state.completed.includes(course.id+'/'+ch.id)).length;
      const prerequisites=(courseDependencies[course.id]||[]).map(courseFor).filter(Boolean);
      const rowId='rp-lessons-'+course.id;
      return '<tr class="rp-course-row" role="row"><th role="rowheader" scope="row">'+esc(course.title)+'</th>'
        +'<td class="rp-course-prior" role="cell"><span>先修要求 </span>'
        +(prerequisites.length?prerequisites.map(prior=>link(learnHref(prior.id),esc(prior.title))).join('、'):'无')+'</td>'
        +'<td class="rp-course-summary" role="cell">'+esc(course.summary)+'</td>'
        +'<td role="cell"><button type="button" data-roadmap-course aria-expanded="false" aria-controls="'+rowId
        +'" aria-label="查看课程 '+esc(course.title)+'"><span>查看课程</span> '+icon('arrow')+'</button></td></tr>'
        +'<tr id="'+rowId+'" class="rp-course-lessons" role="row" hidden><td role="cell" colspan="4">'
        +'<p>'+esc(course.outcome||course.summary)+' <strong>已完成 '+done+' / '+chapters.length+' 节</strong></p>'
        +'<ol>'+chapters.map(ch=>{
          const actions=chapterActionLinks(course,ch,{scope:'computer'});
          return '<li>'+link(learnHref(course.id,ch.id),esc(ch.title))
            +actions.labs.map(({href,label})=>link(href,'实验 · '+esc(label),'cs-inline-lab')).join('')
            +actions.code.map(({href,label})=>link(href,'代码 · '+esc(label),'cs-inline-lab rp-code-entry')).join('')+'</li>';
        }).join('')
        +'</ol></td></tr>';
    }).join('')+'</tbody></table></section>';
}

function bridgeForms(module) {
  if(!module.bridges.length)return '';
  return '<section class="cs-bridges"><h3>先预测，再核对</h3>'+module.bridges.map(bridge=>'<form data-cs-bridge="'+bridge.id+'"><fieldset><legend>'+esc(bridge.title)+'</legend><p>'+esc(bridge.explain)+'</p><p class="cs-bridge-question">'+esc(bridge.task)+'</p>'
    +bridge.choices.map((choice,i)=>'<label><input type="radio" name="choice" value="'+i+'" required> '+esc(choice)+'</label>').join('')
    +'<button class="button cs-secondary" type="submit">核对判断</button><p role="status" class="cs-bridge-feedback"></p>'
    +(bridge.target?link(learnHref(bridge.target.courseId,bridge.target.chapterId),'打开对应章节 '+icon('arrow'),'cs-resume'):'')+'</fieldset></form>').join('')+'</section>';
}

function supportChapters(module) {
  return module.support.length?'<section class="cs-support"><h2>补课与迁移</h2><ul>'+module.support.map(item=>{
      const c=courseFor(item.courseId),chapter=c?.chapters.find(ch=>ch.id===item.chapterId);
      const lab=item.labId&&chapterActionLinks(c,chapter,{scope:'computer'}).labs.find(entry=>entry.id===item.labId);
      return '<li>'+link(learnHref(item.courseId,item.chapterId),esc(chapter?.title||c?.title||item.chapterId))+'<p>'+esc(item.reason)+'</p>'
        +(item.labId?link(lab?.href||'#/experiments/'+item.labId,'可视化实验 '+icon('arrow'),'cs-inline-lab'):'')+'</li>';
    }).join('')+'</ul></section>':'';
}

function outcomeDetail(path) {
  return '<h4>'+esc(path.title)+'</h4><p>'+esc(path.outcome)+'</p><ol>'+path.steps.map(step=>{
        const module=computerModuleById.get(step.id);
        const completed=module.courseIds.flatMap(id=>courseFor(id).chapters.map(ch=>[id,ch.id])).filter(([id,ch])=>state.completed.includes(id+'/'+ch)).length;
        return '<li><div><strong>'+link(route(module.id),esc(module.title))+'</strong><p>'+esc(step.deliverable)+'</p>'
          +(completed?'<span class="cs-step-progress">已完成 '+completed+' 节</span>':'')+'</div>'
          +(step.action?link(step.action[1],esc(step.action[0])+' '+icon('arrow'),'cs-step-action'):'')+'</li>';
      }).join('')+'</ol>'+link('#/computer/path/'+path.id,'打开完整路线 '+icon('arrow'),'button cs-secondary');
}

function researchDirectionSection() {
  const selected=researchDirections.some(([id])=>id===view.computerRoadmapTarget)
    ?computerLearningPaths.find(path=>path.id===view.computerRoadmapTarget):null;
  return '<div class="rp-research-directions"><div class="rp-research-grid">'+researchDirections.map(([id,glyph,outcome,actionModules])=>{
      const path=computerLearningPaths.find(item=>item.id===id);
      return '<article class="rp-research-card">'+illustratedIcon(glyph)+'<h3>'+esc(path.title)+'</h3>'
        +'<p>'+esc(outcome)+'</p><ol class="rp-research-actions">'+actionModules.map((moduleId,index)=>{
          const [label,href]=path.steps.find(step=>step.id===moduleId).action;
          const caption=researchActionLabels[index];
          return '<li><a href="'+esc(href)+'" aria-label="'+esc(caption+' '+label)+'" title="'+esc(label)+'">'+caption+'</a></li>';
        }).join('')+'</ol><button type="button" data-roadmap-target="'+id+'" aria-controls="rp-outcome-detail" aria-pressed="'+(selected?.id===id)+'"'
        +' aria-label="查看学习路线 '+esc(path.title)+'">查看学习路线 '+icon('arrow')+'</button></article>';
    }).join('')+'</div><section class="rp-outcome-detail" id="rp-outcome-detail" data-roadmap-outcome'+(selected?'':' hidden')+'>'
    +(selected?outcomeDetail(selected):'')+'</section></div>';
}

function pathOverview() {
  const selected=computerLearningPaths.find(path=>path.id===view.computerRoadmapTarget);
  const otherPaths=computerLearningPaths.filter(path=>!roadmapFeatures.some(([id])=>id===path.id));
  return '<article class="cs-module-detail rp-active rp-overview">'
    +'<section class="rp-outcomes" aria-labelledby="rp-outcome-title"><header><h2 id="rp-outcome-title">按成果选路线</h2>'
    +(state.goalPath?link('#/computer/path','继续目标路线 '+icon('arrow'),'button cs-secondary rp-goal-entry'):'')
    +'<select data-roadmap-path-select aria-label="选择更多学习路线" aria-controls="rp-outcome-detail">'
    +'<option value="">更多学习路线</option>'+otherPaths.map(path=>'<option value="'+path.id+'"'
      +(selected?.id===path.id?' selected':'')+'>'+esc(path.title)+'</option>').join('')+'</select></header>'
    +'<div class="rp-outcome-shortcuts">'+roadmapFeatures.map(([id,glyph,label,description])=>
      '<button type="button" data-roadmap-target="'+id+'" aria-controls="rp-outcome-detail" aria-pressed="'+(selected?.id===id)+'">'
      +icon(glyph)+'<span><strong>'+esc(label)+'</strong><span class="rp-outcome-description">'+esc(description)+'</span></span></button>').join('')+'</div>'
    +'<section class="rp-outcome-detail" id="rp-outcome-detail" data-roadmap-outcome aria-live="polite"'+(selected?'':' hidden')+'>'
    +(selected?outcomeDetail(selected):'')+'</section></section>'
    +courseTable(roadmapCoursePreview.map(courseFor))+'</article>';
}

function mainline() {
  return '<section id="rp-mainline" aria-labelledby="rp-mainline-title"><h2 id="rp-mainline-title">从零基础到独立开发</h2>'
    +'<nav class="rp-milestones" aria-label="首次独立开发的学习顺序"><ol>'+computerPrimaryPath.map((id,index)=>{
      const [label,description,glyph]=roadmapMilestones[index];
      return '<li>'+link(route(id),'<strong>'+esc(label)+'</strong>'
        +(glyph==='keyboard'?homeIcon(glyph):illustratedIcon(glyph))
        +'<span class="rp-milestone-task">'+esc(description)+'</span>')+'</li>';
    }).join('')+'</ol></nav></section>';
}

function mountRoadmap(root,options) {
  const panel=root.querySelector('[data-roadmap-outcome]');
  const select=root.querySelector('[data-roadmap-path-select]');
  const shortcuts=root.querySelectorAll('[data-roadmap-target]');
  function showOutcome(id) {
    const path=computerLearningPaths.find(item=>item.id===id);
    view.computerRoadmapTarget=path?.id||'';
    if(select)select.value=path&&!roadmapFeatures.some(([key])=>key===id)?id:'';
    for(const shortcut of shortcuts)shortcut.setAttribute('aria-pressed',String(path?.id===shortcut.dataset.roadmapTarget));
    if(panel){
      panel.hidden=!path;
      panel.innerHTML=path?outcomeDetail(path):'';
    }
  }
  select?.addEventListener('change',()=>showOutcome(select.value),options);
  root.addEventListener('click',event=>{
    const shortcut=event.target.closest('[data-roadmap-target]');
    if(shortcut){
      const target=shortcut.getAttribute('aria-pressed')==='true'?'':shortcut.dataset.roadmapTarget;
      showOutcome(target);
      if(target&&root.dataset.csModule==='research'){
        const title=panel.querySelector('h4');
        title.tabIndex=-1;
        title.focus();
      }
    }
    const control=event.target.closest('[data-roadmap-course]');
    if(!control?.closest('tr'))return;
    const row=root.querySelector('#'+control.getAttribute('aria-controls'));
    const opened=control.getAttribute('aria-expanded')==='true';
    const action=opened?'查看课程':'收起章节';
    control.setAttribute('aria-expanded',String(!opened));
    control.setAttribute('aria-label',action+' '+control.closest('tr').querySelector('th').textContent);
    control.querySelector('span').textContent=action;
    row.hidden=opened;
  },options);
}

function curriculumReference() {
  return '<details class="cs-sources"><summary>对照 CS2023 的 17 个知识领域</summary>'
    +'<p>覆盖层级按本站已有课程和实验标注。各领域可直接跳转到对应学习模块。</p>'
    +'<dl class="cs-standards-map">'+computerKnowledgeAreas.map(area=>'<div><dt>'+esc(area.label)+' <span>'+area.code+' · '+esc(area.level)+'</span></dt>'
      +'<dd>'+esc(area.detail)+'</dd><dd>'+area.moduleIds.map(id=>link(route(id),esc(computerModuleById.get(id).title))).join(' · ')+'</dd></div>').join('')+'</dl>'
    +'<ul>'+computerCurriculumSources.map(item=>'<li><a href="'+esc(item.url)+'" rel="noreferrer">'+esc(item.title)+'</a></li>').join('')+'</ul></details>';
}

export function computerRoadmapPage(id) {
  const module=id?computerModuleById.get(id):null;
  if(id&&!module)return missing(route(),'返回课程路线');
  if(module)return computerDirectionPage(module,{
    support:supportChapters(module), bridges:bridgeForms(module), reference:curriculumReference(),
    research:module.id==='research'?researchDirectionSection():'',
  });
  return '<div class="page cs-main cs-roadmap" data-cs-module=""><header class="rp-hero">'
    +'<div><h1>计算机课程路线</h1><p>从基本操作到独立开发，循着先修关系做出可以交付的项目。</p>'
    +'<nav class="rp-hero-actions" aria-label="开始学习">'
    +link(route('foundations'),'从计算机基础开始 '+icon('arrow'),'button rp-start')
    +link(route('path'),'按目标学 '+icon('arrow'),'button rp-goals')+'</nav></div>'
    +'<picture><source media="(max-width: 800px)" srcset="assets/roadmap-observatory-mobile.webp" width="690" height="372">'
    +'<img src="assets/roadmap-observatory.webp" alt="" width="1500" height="500" fetchpriority="high"></picture></header>'
    +mainline()
    +'<div class="rp-workspace">'+subjectsIndex()+'<div class="rp-main">'
    +pathOverview()+curriculumReference()+'</div></div></div>';
}

export function mountComputerPath(root) {
  if(root.matches('[data-cs-graph]'))return mountComputerGraph(root);
  const handler=new AbortController(),options={signal:handler.signal};
  if(root.matches('.cs-roadmap'))mountRoadmap(root,options);
  if(root.matches('[data-direction-page]'))mountComputerDirection(root,options);
  root.addEventListener('submit',event=>{
    const form=event.target.closest('[data-cs-bridge]');
    if(!form)return;
    event.preventDefault();
    const choice=new FormData(form).get('choice');
    const answer=bridgeFeedback(computerModuleById.get(root.dataset.csModule),form.dataset.csBridge,choice===null?-1:Number(choice));
    if(!answer)return;
    form.querySelector('[role="status"]').textContent=(answer.correct?'已核对正确。':'再试一次。')+answer.explanation;
    form.dispatchEvent(new CustomEvent('shiji-result',{bubbles:true,detail:{correct:answer.correct}}));
  },options);
  return ()=>handler.abort();
}
