import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { replicaReadPlan } from '../src/tools/replica-read.js';

const course = courses.find(item => item.id === 'cs-distributed');
const readChapterId = 'cs-distributed-read-guarantees';
const replayChapterId = 'cs-distributed-failure-replay';
const lessonHref = chapter => '#/learn/' + course.id + '/' + chapter;
const labHref = chapter => '#/experiments/replicaRead/from/n-' + chapter;
const quizAnswer = (chapter, number) => {
  const item = questions.find(question => question.id === 'q-core-' + chapter + '-' + number);
  return item.choices[item.answer];
};

test('原有分布式顺序、先修和题目保留，两章使用同一回放并以应用关系相连', () => {
  assert.deepEqual(course.chapters.map(item => item.id), [
    'cs-distributed-replicated-log', 'cs-distributed-quorum-replication',
    'cs-distributed-leader-election', readChapterId, 'cs-distributed-shards-and-replicas', replayChapterId,
  ]);
  assert.equal(course.chapters[1].simulation, 'distributedQuorum');
  assert.deepEqual(course.chapters[3].prerequisiteChapters, ['cs-distributed-leader-election']);
  assert.deepEqual(course.chapters[5].prerequisiteChapters, ['cs-distributed-shards-and-replicas']);
  for (const id of [readChapterId,replayChapterId]) {
    const node = knowledge.find(item => item.id === 'n-' + id);
    assert.equal(course.chapters.find(chapter => chapter.id === id).simulation, 'replicaRead');
    assert.equal(node.experiment, 'replicaRead');
    assert.equal(node.chapterId, id);
  }
  assert.ok(edges.some(({from,to,type}) => from === 'n-' + readChapterId && to === 'n-' + replayChapterId && type === '应用'));
  assert.equal(quizAnswer(readChapterId, 2), '等待应用到至少 50 后读取');
  assert.equal(quizAnswer(replayChapterId, 1), '61');
});

test('用同一组回放数据核对跨副本版本回退和等待，原系统研究入口继续可用', () => {
  const simulate = policy => replicaReadPlan({scenario:'offline',policy}).reads;
  const at = (reads, time) => reads.find(candidate => candidate.at === time);
  const old = simulate('nearby');
  const own = simulate('own');
  const session = simulate('session');
  assert.deepEqual([at(old,2).version, at(own,2).status, at(session,2).status], [31,'wait','wait']);
  assert.deepEqual([at(own,4).replica, at(session,4).replica], ['Y','Y']);
  assert.deepEqual([at(own,9).version, at(session,9).version], [32,33]);
  assert.equal(quizAnswer(readChapterId, 3), '读己之写从 X 返回 32，联合保证改从 Y 返回 33');
  assert.deepEqual([at(session,11).status, at(session,13).version, at(session,15).status, at(session,17).version],
    ['wait',33,'unavailable',33]);
  assert.equal(quizAnswer(replayChapterId, 3), 't=11 等待，t=13 从 X 返回 33');

  const {steps} = computerLearningPaths.find(route => route.id === 'research-systems');
  const advanced = steps.find(step => step.id === 'systems-advanced');
  const research = steps.find(step => step.id === 'research');
  assert.equal(advanced.action[1], '#/experiments/deadlockBench');
  assert.equal(research.action[1], '#/code/audit-repeatability');
  assert.deepEqual(advanced.resources.map(([,href]) => href), [
    '#/learn/cs-concurrent/cs-concurrent-bounded-buffer',
    '#/experiments/boundedBuffer/from/n-cs-concurrent-bounded-buffer',
    '#/code/bounded-buffer-wakeup', lessonHref(readChapterId), labHref(readChapterId),
  ]);
  assert.deepEqual(research.resources.map(([,href]) => href),
    [lessonHref(replayChapterId),labHref(replayChapterId),'#/code/replica-read-replay']);
});
