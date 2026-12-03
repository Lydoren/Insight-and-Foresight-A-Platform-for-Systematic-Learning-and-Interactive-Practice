import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, edges, questions } from '../src/content/index.js';
import { dynamicLabDefinitions, dynamicLabModels, dynamicLabVisuals } from '../src/labs/dynamic-lessons.js';
import { labLessons, labsForChapter } from '../src/labs/course-labs.js';
import { defaultParameters } from '../src/labs/advanced-config.js';
import { revisedChapters } from '../src/content/revision.js';
import { workedSteps } from '../src/components/worked-steps.js';

test('生成函数把独立选择的全部系数相加，还原全部组合', () => {
  const { countingProducts } = dynamicLabModels;
  const counts = Array.from({length:6}, (_,goal)=>countingProducts({goal},20).count);
  assert.deepEqual(counts,[1,2,3,3,2,1]);
  assert.equal(counts.reduce((a,b)=>a+b), (2+1)*(3+1));
  assert.equal(countingProducts({a:2,b:3,goal:8},8).count,0);
});

test('逐轮最短路使用上轮数组，可达负环不显示有限最短路', () => {
  const { signedRoutes } = dynamicLabModels;
  assert.deepEqual([0,1,2,3,4].map(frame=>signedRoutes({},frame).distance),[null,null,8,3,3]);
  assert.equal(signedRoutes({network:'cycle'},4).negativeCycle,true);
  assert.equal(signedRoutes({network:'cycle'},4).distance,null);
  assert.equal(signedRoutes({network:'cycle',cost:-1},4).negativeCycle,false);
  assert.equal(signedRoutes({cost:4},4).distance,8);
});

test('双缝沿扫描位置更新强度，缝距翻倍使间距减半', () => {
  const { doubleSlit } = dynamicLabModels;
  assert.ok(Math.abs(doubleSlit({wavelength:600,separation:.3,distance:1.5},60).spacing-3)<1e-12);
  assert.equal(doubleSlit({},60).intensity,1);
  assert.ok(doubleSlit({wavelength:600,separation:.3,distance:1.5},114).intensity<1e-12);
  assert.ok(Math.abs(doubleSlit({separation:.3}).spacing/doubleSlit({separation:.6}).spacing-2)<1e-12);
});

test('入样权重正确换算，等概率回到普通均值', () => {
  const { surveyWeights }=dynamicLabModels;
  assert.equal(surveyWeights({},0).weighted,null);
  assert.equal(surveyWeights({},1).total,20);
  assert.equal(surveyWeights({},2).total,140);
  assert.equal(surveyWeights({},2).weighted,70/3);
  assert.equal(surveyWeights({chanceB:50},2).weighted,20);
});

test('新课程贯通先修、动态工作台与真实练习', () => {
  for (const [id,config] of Object.entries(dynamicLabDefinitions)) {
    const linked=labLessons(id);
    assert.equal(linked[0].chapter.id, config.chapterId);
    assert.ok(labsForChapter(config.chapterId).includes(id));
    assert.equal(knowledge.find(node=>node.chapterId===config.chapterId).experiment,id);
    const model=dynamicLabModels[id], render=dynamicLabVisuals[id], parameters=defaultParameters(config);
    for (const frame of [0, model(parameters,0).totalSteps]) {
      const result=model(parameters,frame), html=render(parameters,result);
      assert.match(html,/role="img"/);
      assert.doesNotMatch(html,/undefined|NaN|Infinity/);
    }
    const course=courses.find(item=>item.id===config.courseId);
    assert.equal(course.chapters.length,6);
    for (const [index,chapter] of course.chapters.entries()) {
      const concept=chapter.concepts[0];
      assert.ok(edges.some(edge=>edge.to===concept && edge.type==='前置' && (!index || edge.from===course.chapters[index-1].concepts[0])));
      assert.ok(chapter.depth.steps.length>=3);
      const chapterQuestions=questions.filter(q=>q.chapterId===chapter.id);
      assert.equal(chapterQuestions.filter(q=>q.id.startsWith('q-core-'+chapter.id+'-')).length,2);
      assert.equal(chapterQuestions.length,2+3*(chapter.topics?.length||0));
    }
  }
  const newQuestions=questions.filter(q=>q.id.startsWith('q-revision-'));
  assert.equal(Object.keys(revisedChapters).length,132);
  assert.equal(newQuestions.length,276);
  assert.equal(new Set(newQuestions.map(q=>q.prompt)).size,newQuestions.length);
});

test('例题初始仅强调第一步，并保留完整推导入口', () => {
  const html=workedSteps('test:example',['先列出变量','核对条件','比较结果']);
  assert.equal((html.match(/class="is-current"/g)||[]).length,1);
  assert.match(html,/data-worked-move="-1" disabled/);
  assert.match(html,/查看完整推导/);
});
