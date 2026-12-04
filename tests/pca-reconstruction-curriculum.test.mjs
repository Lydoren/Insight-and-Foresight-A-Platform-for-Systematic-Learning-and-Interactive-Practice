import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerGraphEdges, computerKnowledgeIds } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { courses, knowledge } from '../src/content/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { pcaCodingExpected, pcaPresets, pcaReconstruction } from '../src/tools/pca-reconstruction.js';

const byId = id => courses.find(course => course.id === id);
const data = byId('data-dimension');
const math = byId('math-spectral');
const reconstruction = data.chapters.find(chapter => chapter.id === 'data-dimension-reconstruction');
const lab = '#/experiments/pca';
const lessonHref = '#/learn/' + data.id + '/' + reconstruction.id;
const exerciseId = 'sensor-pca-reconstruction';

test('重建课、实验和编程示例复用同四条训练读数与冻结探针', () => {
  const exercise = codingExercises.find(item => item.id === exerciseId);
  const standard = exercise.cases[0];
  assert.deepEqual(standard.input,pcaPresets.calibration);
  assert.deepEqual(pcaCodingExpected(pcaPresets.calibration),standard.expected);
  assert.equal(exercise.links.lesson,lessonHref);
  assert.equal(exercise.links.graph,'#/map/node/n-data-dimension-reconstruction');
  assert.equal(exercise.links.lab,lab+'/from/n-data-dimension-reconstruction');
  assert.equal(reconstruction.simulation,'pca');
  const node = knowledge.find(item => item.id === 'n-data-dimension-reconstruction');
  assert.equal(node.experiment,'pca');
  assert.deepEqual(node.prerequisites,['n-data-dimension-principal-directions']);

  const {mean,covariance,axes,varianceRatio,trainMse,probe} = pcaReconstruction(pcaPresets.calibration);
  assert.deepEqual({mean,covariance,axis:axes[0],varianceRatio,trainMse},
    {mean:[3,3],covariance:[[2,0],[0,.5]],axis:[1,0],varianceRatio:.8,trainMse:.5});
  assert.deepEqual([probe.reconstructed,probe.squaredError],[[5,3],4]);
  assert.match(reconstruction.depth.scenario,/\(5,3\)、\(1,3\)、\(3,4\)、\(3,2\).*探针 \(5,5\)/u);
  assert.match(reconstruction.depth.steps.join(' '),/80%.*平均平方重建误差.*0.5.*\(5,3\).*平方误差为 4/u);

  const sample = pcaReconstruction({...pcaPresets.calibration,ddof:1});
  assert.deepEqual(sample.covariance,[[8/3,0],[0,2/3]]);
  assert.equal(sample.varianceRatio,.8);
  assert.equal(sample.trainMse,.5);
  assert.deepEqual(sample.probe,probe);
  assert.ok(data.materials.some(item => item.url.startsWith('https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html')));
});

test('数学与数据课使用真实回链，图谱保留从协方差到重建的顺序', () => {
  assert.equal(labLessons('pca')[0].chapter.id,'data-dimension-principal-directions');
  for (const [course,chapterId] of [
    [math,'math-spectral-pca-calibration'],[data,'data-dimension-covariance'],[data,'data-dimension-principal-directions'],
    [data,'data-dimension-reconstruction'],[data,'data-dimension-projection-case'],
  ]) {
    const chapter = course.chapters.find(chapter=>chapter.id===chapterId);
    assert.ok(computerKnowledgeIds.has('n-' + chapterId),chapterId);
    const links = chapterActionLinks(course,chapter,{scope:'computer'});
    assert.ok(links.labs.some(action=>action.href===lab+'/from/n-'+chapterId),chapterId);
  }
  assert.ok(computerGraphEdges.some(edge=>edge.from==='n-data-dimension-covariance' && edge.to==='n-data-dimension-principal-directions' && edge.type==='前置'));
  assert.ok(computerGraphEdges.some(edge=>edge.from==='n-math-spectral-pca-calibration' && edge.to==='n-data-dimension-reconstruction' && edge.type==='应用'));
});

test('学习路线和科研目录能直接找到同一实验与评测', () => {
  const step = pathId => computerLearningPaths.find(path=>path.id===pathId).steps.find(step=>step.id==='linear-algebra');
  const practiceHref = '#/code/' + exerciseId;
  assert.equal(step('ai-data').action[1],'#/learn/math-spectral/math-spectral-pca-calibration');
  assert.ok(step('ai-data').resources.some(([,href])=>href===practiceHref));
  assert.equal(step('research-ai-data').action[1],lab+'/from/n-data-dimension-reconstruction');
  assert.deepEqual(step('research-ai-data').resources.map(([,href])=>href),[lessonHref,practiceHref]);
  const entries = availableComputerExperiments();
  const [result] = filterComputerExperiments(entries,'research','PCA 主轴 重建误差',true);
  assert.equal(result?.id,'pca');
  assert.equal(result?.code,practiceHref);
  assert.equal(result?.observation,lab+'/from/n-data-dimension-principal-directions');
});
