import { esc, icon, link } from './ui.js';
import { batchDefaultInput, traceBatchSavepoint } from '../labs/batch-savepoint.js';
import { batchStudyLinks } from '../tools/batch-study-links.js';

export function batchSavepointLesson() {
  const {frames}=traceBatchSavepoint(batchDefaultInput);
  const select=(phase,index=null)=>frames.find(frame=>frame.phase===phase&&frame.index===index);
  const released=select('release-item',0), deducted=select('update',1), restored=select('rollback-item',1), committed=select('commit');
  const comparison=[
    [released,'第一笔释放保存点','回执 A 暂存'],
    [deducted,'第二笔执行扣减','随后插入时发现编号重复'],
    [restored,'撤回第二笔','恢复到第一笔之后'],
    [committed,'提交通过的领用','外部可读到 A、C 两张回执'],
  ];
  const rows=comparison.map(([frame,name,result])=>'<tr><th scope="row">'+name+'</th><td>'
    +frame.remaining+'</td><td>'+frame.committedRemaining+'</td><td>'+esc(result)+'</td></tr>').join('');
  return '<section class="lesson-batch-result" aria-labelledby="lesson-batch-title">'
    +'<h2 id="lesson-batch-title">核对暂存与已提交</h2><div class="lesson-batch-layout">'
    +'<div class="lesson-batch-ledgers" aria-label="撤回第二笔后">'
    +'<div><strong>暂存</strong><span>'+restored.remaining+' 件 · 回执 A</span></div>'
    +'<div><strong>已提交</strong><span>'+restored.committedRemaining+' 件 · 尚无回执</span></div></div>'
    +'<div class="lesson-batch-table"><table><thead><tr><th scope="col">操作</th><th scope="col">暂存库存</th>'
    +'<th scope="col">已提交</th><th scope="col">结果</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'
    +'<div class="lesson-batch-actions">'+link(batchStudyLinks.lab,icon('flask')+' 实验中重放','lesson-training-action')
    +link(batchStudyLinks.code,icon('code')+' 用代码复算','lesson-training-action')
    +link(batchStudyLinks.project,icon('cube')+' 打开批次实作','lesson-training-action')+'</div></section>';
}

export function batchReaderLesson() {
  const sample={...batchDefaultInput,requests:batchDefaultInput.requests.slice(0,1)};
  const {frames,result}=traceBatchSavepoint(sample);
  const released=frames.find(frame=>frame.phase==='release-item');
  const steps=[
    {id:'release',label:'释放保存点',writer:released.remaining,reader:sample.initial,
      note:'外层还未提交，读者沿用原快照。'},
    {id:'commit',label:'提交外层',writer:result.remaining,reader:sample.initial,
      note:'外层已提交，原读事务仍沿用旧快照。'},
    {id:'restart',label:'重开读事务',writer:result.remaining,reader:result.remaining,
      note:'读者结束原事务，再查询时建立了新快照。'},
  ];
  return '<section class="lesson-reader-result" aria-labelledby="lesson-reader-title">'
    +'<h2 id="lesson-reader-title">什么时候看见扣减</h2><p>SQLite WAL 示例 · 库存 5 件，A 领 3 件</p>'
    +'<fieldset class="lesson-reader-phases"><legend class="sr-only">切换连接的观察阶段</legend>'
    +steps.map(({id,label})=>'<input id="lesson-reader-'+id+'" class="sr-only" type="radio" name="lesson-reader-phase"'
      +(id==='commit'?' checked':'')+'><label for="lesson-reader-'+id+'">'+label+'</label>').join('')
    +'<div class="lesson-reader-states">'+steps.map(({id,writer,reader,note,label})=>
      '<section data-lesson-reader-state="'+id+'" aria-label="'+label+'"><dl><div><dt>写者读数</dt><dd>'+writer
      +'</dd></div><div><dt>读者读数</dt><dd>'+reader+'</dd></div></dl><p>'+note+'</p></section>').join('')
    +'</div></fieldset><div class="lesson-batch-actions">'
    +link(batchStudyLinks.lab,icon('flask')+' 核对保存点实验','lesson-training-action')
    +link(batchStudyLinks.project,icon('cube')+' 打开两连接验收','lesson-training-action')+'</div></section>';
}
