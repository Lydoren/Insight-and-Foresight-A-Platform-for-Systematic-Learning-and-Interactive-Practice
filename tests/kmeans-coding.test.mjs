import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  kmeansCodingCase, kmeansCodingHref, kmeansExerciseId, kmeansReferenceHref,
} from '../src/tools/coding-lab-bridge.js';
import { decodeKmeansConfig, encodeKmeansConfig, kmeansTrace } from '../src/tools/kmeans-trace.js';

const exercise = codingExercises.find(item => item.id === kmeansExerciseId);

test('聚类练习从对应课程进入，样例可用同组的实验更新帧复算', () => {
  assert.equal(exercise.links.lesson, '#/learn/data-clustering/clustering-kmeans');
  assert.equal(exercise.links.graph, '#/map/node/x-clustering-kmeans');
  assert.equal(exercise.links.lab, '#/experiments/kmeans/from/x-clustering-kmeans');
  assert.match(exercise.starters.javascript, /^function solve\(input\)/u);
  assert.match(exercise.starters.python, /^def solve\(input\):/u);
  for (const { input, expected, label } of exercise.cases) {
    const href = kmeansReferenceHref(input);
    assert.match(href, /^#\/experiments\/kmeans\/replay\/[^/]+\/2$/u);
    const token = href.split('/').at(-2);
    const config = decodeKmeansConfig(token);
    assert.equal(config.k, input.seedIds.length);
    assert.deepEqual(config.points, input.points, label);
    assert.deepEqual(config.seedIds, input.seedIds, label);
    const record = kmeansCodingCase(token);
    assert.deepEqual(record.input, input, label);
    assert.deepEqual(record.expected, expected, label);
    assert.equal(record.replay.href, href, label);
  }
});

test('自定义点及质心次序从实验携入并链接回同组第二帧', () => {
  const config = {
    dataset: 'ties', k: 3, start: 'b', maxIterations: 4,
    points: [{ id:'A', x:-2, y:0 }, { id:'B', x:-2, y:0 }, { id:'X', x:0, y:0 }, { id:'Z', x:2, y:0 }],
    seedIds: ['B', 'A', 'Z'],
  };
  const token = encodeKmeansConfig(config);
  assert.ok(token);
  assert.equal(kmeansCodingHref(config), '#/code/kmeans-iteration/trace/' + token);
  const record = kmeansCodingCase(token);
  assert.deepEqual(record.input, { points:config.points, seedIds:config.seedIds });
  assert.deepEqual(record.expected, { labels:[0,0,0,2], centersMilli:[[-1333,0],[-2000,0],[2000,0]] });
  const [, , type, route, storedToken, frame] = record.replay.href.split('/');
  assert.deepEqual([type,route,frame], ['kmeans','replay','2']);
  assert.deepEqual(decodeKmeansConfig(storedToken), decodeKmeansConfig(token));
  assert.deepEqual(kmeansTrace(config).frames[2].empty, [1]);

  const markup = codingWorkspacePage(kmeansExerciseId, true, token);
  assert.match(markup, /data-code-run="lab">运行本次传感器坐标/u);
  assert.ok(markup.includes('href="' + record.replay.href + '"'));
});

test('不匹配的轨迹和非法输入回到普通练习', () => {
  for (const token of [undefined, 'malformed', '../lesson']) {
    assert.equal(kmeansCodingCase(token), null);
    const markup = codingWorkspacePage(kmeansExerciseId, true, token);
    assert.match(markup, /给传感器读数分组并更新质心/u);
    assert.doesNotMatch(markup, /data-code-run="lab"/u);
  }
  assert.equal(kmeansReferenceHref(null), null);
  assert.equal(kmeansReferenceHref({ points:[{ id:'A',x:0,y:0 }], seedIds:['A','A'] }), null);
  assert.equal(kmeansCodingHref({ dataset:'unlisted', k:2, start:'a' }), null);
});
