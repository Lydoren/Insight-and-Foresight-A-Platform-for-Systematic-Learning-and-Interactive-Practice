import {checkedJournalScenario} from '../../assets/durable-journal/model.mjs';
import {journalWorkspace,mountJournalWorkspace} from '../../assets/durable-journal/player.mjs';
import {downloadJournal} from '../tools/journal-project-download.js';
import {icon,link} from '../components/ui.js';

const key='shiji:durable-journal:v1';
const sections=[['edit','编辑与写入'],['proof','恢复证据'],['export','下载实作']];

export function journalProjectHero(){
  return '<div class="journal-opening"><header class="journal-hero"><picture>'
    +'<source media="(max-width:660px)" srcset="assets/studio-journal-hero-mobile.jpg">'
    +'<img src="assets/studio-journal-hero.jpg" width="706" height="373" fetchpriority="high" alt="拾迹把盖好印记的一页放进本机记录簿"></picture>'
    +'<div><h1>可恢复记录簿实作</h1><p><span class="journal-hero-wide">追加、截断、重放，核对什么记录真正提交</span><span class="journal-hero-compact">写入，再重放</span></p></div>'
    +'</header><nav class="journal-project-nav" aria-label="可恢复记录簿工作区">'
    +sections.map(([id,label],index)=>'<button type="button" data-journal-jump="'+id+'"'+(index===0?' aria-current="location"':'')+'>'+label+'</button>').join('')
    +'</nav></div>';
}

export function journalProjectLayout(){
  return journalWorkspace()+'<div class="journal-learning-links">'
    +link('#/experiments/journalCommit','打开事务提交回放 '+icon('arrow'))
    +link('#/computer/path/journal-delivery','返回日志与恢复学习路线 '+icon('arrow'))+'</div>';
}

export function mountJournalProject(root,signal){
  let scenario;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved)scenario=checkedJournalScenario(saved);
  }catch{}
  mountJournalWorkspace(root,{scenario,signal,deliver:downloadJournal,save(value){
    try{localStorage.setItem(key,JSON.stringify(value));}catch{}
  }});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-journal-jump]');
    if(!button)return;
    const target=root.querySelector('#journal-'+button.dataset.journalJump+'-title');
    for(const node of root.querySelectorAll('[data-journal-jump]'))node.removeAttribute('aria-current');
    button.setAttribute('aria-current','location');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  },{signal});
}
