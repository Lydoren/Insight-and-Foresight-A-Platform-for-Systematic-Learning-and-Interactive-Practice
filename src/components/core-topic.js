import {esc,link} from './ui.js';
import {workedSteps} from './worked-steps.js';

export function coreTopicSection(chapter) {
  if (!chapter.topics) return '';
  return '<section class="lesson-extension" id="lesson-topics" tabindex="-1" aria-labelledby="core-topic-heading"><h2 id="core-topic-heading">深入推导</h2>'+
    chapter.topics.map(u=>'<details class="core-topic-detail" id="'+esc(u.id)+'"><summary>'+esc(u.title)+'</summary>'+
      (u.readingBefore?.length ? '<nav class="topic-readings" aria-label="推导前可复习"><strong>先修回顾</strong>'+u.readingBefore.map(t=>link(t.href,esc(t.title),'text-link')).join('')+'</nav>' : '')+
      u.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="formula">'+esc(u.formula)+'</p>'+
      workedSteps(u.id+':derivation',u.steps)+'<p><strong>检查边界</strong> '+esc(u.counterexample)+'</p>'+
      '<nav class="topic-readings" aria-label="本段练习"><strong>动手检验</strong>'+u.questions.map((q,i)=>link('#/practice/question/q-'+u.id+'-'+(i+1),'第 '+(i+1)+' 题','text-link')).join('')+'</nav></details>').join('')+'</section>';
}
