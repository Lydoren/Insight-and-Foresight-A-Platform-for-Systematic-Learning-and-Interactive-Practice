import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  dnsCacheCodingCase, dnsCacheCodingHref, dnsCacheExerciseId,
} from '../src/tools/coding-lab-bridge.js';
import { dnsCachePlan, dnsCacheTrace, encodeDnsCacheConfig } from '../src/tools/dns-cache.js';

test('固定题例在模型中复算 TTL、同秒顺序、旧缓存独立和空事件', () => {
  const exercise = codingExercises.find(item => item.id === dnsCacheExerciseId);
  assert.equal(exercise.links.lesson, '#/learn/cs-protocols/network-dns-cutover');
  assert.equal(exercise.links.graph, '#/map/node/a-network-dns-cutover');
  assert.equal(exercise.links.lab, '#/experiments/dnsCache');
  assert.match(exercise.starters.javascript, /^function solve\(input\)/u);
  assert.match(exercise.starters.python, /^def solve\(input\):/u);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(dnsCacheTrace(input)?.answers, expected, label);
  }
});

test('实验链接保留三类情境和具体参数，代码页回放原查询顺序', () => {
  const configs = [
    { scenario:'late', oldTtl:303, cutoverAt:194, newTtl:60 },
    { scenario:'early', oldTtl:300, cutoverAt:180, newTtl:30 },
    { scenario:'zero', oldTtl:0, cutoverAt:121, newTtl:0 },
  ];
  for (const config of configs) {
    const token = encodeDnsCacheConfig(config);
    const href = dnsCacheCodingHref(config);
    assert.equal(href, '#/code/dns-cache-replay/trace/' + token);
    const record = dnsCacheCodingCase(token);
    const plan = dnsCachePlan(config);
    assert.deepEqual(record.input, plan.input);
    assert.deepEqual(record.expected, plan.answers);
    assert.equal(record.replay.href, '#/experiments/dnsCache/replay/' + token);
    const markup = codingWorkspacePage(dnsCacheExerciseId, true, token);
    assert.ok(markup.includes('data-coding-sample="' + token + '"'));
    assert.ok(markup.includes('data-code-run="lab">运行本次 DNS 事件'));
    assert.ok(markup.includes('href="' + record.replay.href + '"'));
  }
});

test('无效实验配置仍能打开普通 DNS 代码题', () => {
  const invalid = ['late.300.120.60', 'zero.0.180.-1', 'early.0300.180.15',
    'early.300.180.15\n', 'invalid', undefined];
  for (const token of invalid) {
    assert.equal(dnsCacheCodingCase(token), null);
    const markup = codingWorkspacePage(dnsCacheExerciseId, true, token);
    assert.match(markup, /复算域名切换后的缓存应答/u);
    assert.doesNotMatch(markup, /data-code-run="lab"/u);
  }
  assert.equal(dnsCacheCodingHref({ scenario:'late', oldTtl:700, cutoverAt:180, newTtl:30 }), null);
});
