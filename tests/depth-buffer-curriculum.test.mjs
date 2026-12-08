import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { depthBufferPlan } from '../src/tools/depth-buffer.js';

const course = courses.find(item => item.id === 'cs-graphics');
const depthChapter = 'cs-graphics-depth-and-color';
const visibleChapter = 'cs-graphics-exhibit-visibility-case';
const referenceChapter = 'cs-graphics-evaluation-reference-scenes';
const answer = (chapter, number) => {
  const question = questions.find(item => item.id === 'q-core-' + chapter + '-' + number);
  return question.choices[question.answer];
};

test('遮挡回放连接原课、图谱与独立参照，透视案例与透明混色内容保留', () => {
  assert.deepEqual(course.chapters.slice(2).map(({id, simulation}) => [id,simulation]), [
    ['cs-graphics-projection',undefined],
    ['cs-graphics-near-clipping','nearClipping'],
    ['cs-graphics-triangle-rasterization','triangleRaster'],
    [depthChapter,'depthBuffer'],
    ['cs-graphics-diffuse-lighting','diffuseLighting'],
    [visibleChapter,'depthBuffer'],
  ]);
  for (const id of [depthChapter,visibleChapter]) {
    const node = knowledge.find(item => item.id === 'n-' + id);
    assert.equal(node.experiment, 'depthBuffer');
    assert.equal(node.chapterId, id);
  }
  assert.ok(course.chapters.find(item => item.id === depthChapter).topics
    .some(topic => topic.id === 'topic-cs-graphics-depth-and-color-1'));
  assert.equal(answer(depthChapter, 2), '0.5');
  assert.equal(answer(visibleChapter, 2), '深度为 4 的三角形');
  assert.ok(edges.some(({from,to,type}) => from === 'n-' + visibleChapter && to === 'n-' + referenceChapter && type === '应用'));
});

test('用模型实际缓冲复核等深、关闭写入和交叉探针的课程答案', () => {
  const replay = (scene,rule,order='AB') => depthBufferPlan({scene,rule,order});
  const probe = (plan,x,y) => plan.result.pixels[y*plan.input.width+x];
  assert.equal(probe(replay('ties','less'),2,1).id,'A');
  assert.equal(probe(replay('ties','lequal'),2,1).id,'B');
  assert.equal(answer(depthChapter,3),'严格小于保留 A，含等号改写成 B');
  assert.deepEqual(probe(replay('layers','off'),2,1),{id:'B',depth:null});
  assert.equal(answer(depthChapter,4),'显示 B，深度仍为清空值');
  for (const order of ['AB','BA']) {
    const plan = replay('cross','less',order);
    for (const [x,winner] of [[2,'A'],[5,'B']]) {
      const attempts = plan.attempts.filter(item => item.x === x && item.y === 1);
      const depths = Object.fromEntries(attempts.map(({id,depth}) => [id,depth[0]/depth[1]]));
      assert.deepEqual(depths,{A:x+1.5,B:8.5-x});
      assert.deepEqual(probe(plan,x,1),{id:winner,depth:[7,2]});
    }
  }
  assert.equal(answer(visibleChapter,3),'左面 A、右面 B，反转顺序后相同');
});

test('图形研究保留覆盖核对主入口，并提供遮挡回放的实验与代码', () => {
  const {steps} = computerLearningPaths.find(route => route.id === 'research-graphics');
  const graphics = steps.find(step => step.id === 'graphics');
  const research = steps.find(step => step.id === 'research');
  assert.equal(graphics.action[1], '#/experiments/triangleRaster/from/n-cs-graphics-evaluation-sampling-contract');
  assert.equal(research.action[1], '#/code/raster-coverage-audit');
  assert.ok(graphics.resources.some(([,href]) => href === '#/experiments/depthBuffer/from/n-' + visibleChapter));
  assert.ok(research.resources.some(([,href]) => href === '#/code/depth-buffer-replay'));
});
