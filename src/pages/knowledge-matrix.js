import { view, esc, link, icon, pills, search, learnHref, getSubject } from '../core/context.js';
import { computerGraphCourses as courses, computerGraphEdges as edges, computerGraphNodes as knowledge, computerGraphSubjects as subjects } from '../content/computer-roadmap.js';
import { buildKnowledgeMatrix, matrixKey, matrixSelection } from '../tools/knowledge-matrix.js';

const types = { '前置': { name:'前置', key:'before' }, '应用': { name:'应用', key:'application' }, '关联': { name:'关联', key:'related' } };
const symbols = { math:'∫', cs:'⌘', physics:'φ', data:'▥' };
const subjectColor = id => getSubject(id)?.visual?.accent || '#456a59';
const title = course => course.title.replace('基础数学与函数','函数').replace('数据结构与算法','算法').replace('数字逻辑与计算机组成','数字逻辑')
  .replace('数学建模','数学建模').replace('软件测试与工程实践','软件工程').replace('可靠输入与数据保护','数据保护')
  .replace('计算机系统与网络','计算机系统').replace('微分方程与变化','微分方程').replace('数值计算与近似','数值计算')
  .replace('三角函数与周期','三角函数').replace('概率与统计','概率统计').replace('离散数学与优化','离散数学')
  .replace('数据采集与抽样设计','采集与抽样').replace('模型选择与持续验证','模型验证').replace('因果问题与公平比较','因果比较');

function matrixTable(matrix, selected) {
  const n = matrix.courses.length;
  if (!n) return '<div class="km-empty"><h2>没有匹配的课程</h2><p>换个课程名称，或清空搜索后查看。</p></div>';
  return '<div class="km-scroll" tabindex="0" role="region" aria-label="课程联系矩阵，可横向和纵向滚动"><table class="km-table" style="--km-columns:'+n+'"><caption class="sr-only">行是来源课程，列是去向课程。数字表示已配置知识点关系的条数。点击单元查看原始关系。</caption><thead><tr><th scope="col" class="km-axis">从 <span>↓</span> 到 <span>→</span></th>'
    + matrix.courses.map((course,i)=>'<th scope="col" title="'+esc(course.title)+'" style="--km-subject:'+subjectColor(course.subject)+'"><span class="km-index">'+(i+1)+'</span><span>'+esc(title(course))+'</span></th>').join('')+'</tr></thead><tbody>'
    + matrix.courses.map((from,row)=>'<tr><th scope="row" title="'+esc(from.title)+'" style="--km-subject:'+subjectColor(from.subject)+'"><span class="km-index">'+(row+1)+'</span><span>'+esc(title(from))+'</span></th>'
      + matrix.courses.map(to=>{
        const cell=matrix.cells.get(matrixKey(from.id,to.id));
        const same=from.id===to.id;
        const active=selected?.fromId===from.id&&selected?.toId===to.id;
        const label=from.title+' → '+to.title+'，'+(same?'同一课程内部，':'')+(cell?cell.count+'条关系：'+cell.types.join('、'):'暂无直接关系');
        const cls=cell?(cell.types.length===1?(types[cell.types[0]]?.key||'related'):'mixed'):'none';
        return '<td><button type="button" class="km-cell '+cls+(same?' same-course':'')+(active?' active':'')+'" data-action="matrix-cell" data-from="'+esc(from.id)+'" data-to="'+esc(to.id)+'"'+(!cell&&!active?' tabindex="-1"':'')+' aria-pressed="'+active+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'
          +(cell?'<span class="km-cell-count">'+cell.count+'</span><span class="km-cell-types" aria-hidden="true">'+cell.types.map(type=>'<i class="'+(types[type]?.key||'related')+'"></i>').join('')+'</span>':'<span aria-hidden="true">·</span>')+'</button></td>';
      }).join('')+'</tr>').join('')+'</tbody></table></div>';
}

function matrixDetail(matrix, selected) {
  if (!selected) return '<aside class="km-detail"><h2>查看课程之间的联系</h2><p>选择一个有课程的范围，再点击矩阵单元。</p></aside>';
  const from=matrix.courses.find(c=>c.id===selected.fromId),to=matrix.courses.find(c=>c.id===selected.toId);
  const cell=selected.cell;
  const same=from.id===to.id;
  return '<aside class="km-detail" aria-label="所选课程关系"><div class="km-detail-tag">'+(same?'课程内部':cell?cell.types.join(' · ')+'关系':'暂无直接关系')+'</div>'
    +'<h2>'+ (same?esc(from.title):'从'+esc(title(from))+'到'+esc(title(to)))+'</h2>'
    +'<div class="km-course-pair"><div style="--km-subject:'+subjectColor(from.subject)+'"><span>来源课程</span><strong>'+esc(from.title)+'</strong><span class="km-subject-symbol" aria-hidden="true">'+symbols[from.subject]+'</span></div><span aria-hidden="true">'+(same?'↻':'→')+'</span><div style="--km-subject:'+subjectColor(to.subject)+'"><span>去向课程</span><strong>'+esc(to.title)+'</strong><span class="km-subject-symbol" aria-hidden="true">'+symbols[to.subject]+'</span></div></div>'
    + (cell?'<h3>'+cell.count+' 条知识联系</h3><ol class="km-relations">'+cell.relations.map(({edge,from:source,to:target})=>'<li class="'+(types[edge.type]?.key||'related')+'"><span class="km-edge-type">'+esc(edge.type)+'</span><div class="km-concept-pair">'
      +link('#/map/node/'+source.id,esc(source.label))+'<span aria-hidden="true">'+(edge.type==='关联'?'↔':'→')+'</span>'+link('#/map/node/'+target.id,esc(target.label))+'</div>'
      +(edge.explanation?'<details><summary>联系说明</summary><p>'+esc(edge.explanation)+'</p></details>':'')
      +link(learnHref(target.courseId,target.chapterId),'学习对应章节 '+icon('arrow'),'km-lesson-link')+'</li>').join('')+'</ol>':'')
    +'<div class="km-detail-actions">'+link(learnHref(to.id),icon('book')+'打开去向课程','button primary')+(from.id!==to.id?'<button type="button" class="button" data-action="matrix-cell" data-from="'+esc(to.id)+'" data-to="'+esc(from.id)+'">查看反向</button>':'')+'</div></aside>';
}

export function matrixGraph(modeSwitch) {
  const subject=subjects.some(s=>s.id===view.graphSubject)?view.graphSubject:'all';
  const matrix=buildKnowledgeMatrix(courses,knowledge,edges,{subject,query:view.graphSearch||''});
  const selected=matrixSelection(matrix,view.matrixFrom,view.matrixTo);
  if(selected){view.matrixFrom=selected.fromId;view.matrixTo=selected.toId;}
  return '<div class="page wide knowledge-v2 knowledge-matrix"><header class="kg-page-heading"><div><h1>知识图谱</h1></div></header><div class="kg-view-bar">'+modeSwitch+'</div>'
    +'<div class="kg-filter-bar">'+pills([['all','整个体系'],...subjects.map(s=>[s.id,s.title])],subject,'graph-subject')+'</div>'
    +'<div class="km-layout"><section class="km-board"><header class="km-board-heading"><div><h2>课程联系矩阵</h2><p>行是来源，列是去向。点击色块，查看具体知识点。</p></div>'+search('graph-search','搜索课程名称',view.graphSearch||'')+'</header>'
    +matrixTable(matrix,selected)+'<div class="km-legend">'+Object.values(types).map(type=>'<span><i class="'+type.key+'"></i>'+type.name+'</span>').join('')+'<span><i class="same-course"></i>同一课程</span><span><i class="none"></i>暂无直接关系</span></div>'
    +'<details class="km-reading"><summary>'+matrix.courses.length+' 门课程 · '+matrix.relationCount+' 条知识关系 · 如何读图</summary><p>色块聚合已配置的知识点关系，数字是关系条数。对角线查看同一课程内部的联系，边框表示对角位置，颜色仍表示关系类型。多种关系用分色条展示；关联关系没有先修方向，按原始记录所在格显示。课程层面的色块不代表整门课程的先修要求。</p></details></section>'
    +matrixDetail(matrix,selected)+'</div></div>';
}
