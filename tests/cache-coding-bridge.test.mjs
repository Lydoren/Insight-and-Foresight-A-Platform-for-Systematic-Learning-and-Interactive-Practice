import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { addressWorkloads, cacheAddress, directCacheTrace } from '../src/labs/computer-observation-models.js';
import { cacheCodingCase, cacheCodingHref, cacheTraceExerciseId, readCacheReplay } from '../src/tools/cache-coding-bridge.js';

test('authored exercise fixtures match the four-line cache simulator', () => {
  const exercise = codingExercises.find(({ id }) => id === cacheTraceExerciseId);
  assert.equal(exercise.links.lesson, '#/learn/cs-memory/cs-memory-4');
  assert.equal(exercise.links.graph, '#/map/node/n-cs-memory-4');
  assert.equal(exercise.links.lab, '#/experiments/cacheAddress/from/n-cs-memory-4');
  assert.equal(exercise.cases.length, 6);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(directCacheTrace(input), expected, label);
  }
});

test('the same address sequence produces conflicts or hits as the line size changes', () => {
  const conflict = cacheCodingCase('2.stride.5');
  const separate = cacheCodingCase('3.stride.5');
  assert.deepEqual(conflict.input, { lineBytes: 4, addresses: [0, 16, 0, 16, 0, 16, 0, 16] });
  assert.deepEqual(separate.input.addresses, conflict.input.addresses);
  assert.deepEqual(conflict.expected.accesses.map(({ outcome }) => outcome), ['fill', ...Array(7).fill('replace')]);
  assert.deepEqual(separate.expected.accesses.map(({ outcome }) => outcome), ['fill', 'fill', ...Array(6).fill('hit')]);
  assert.deepEqual([conflict.expected.hits, conflict.expected.misses], [0, 8]);
  assert.deepEqual([separate.expected.hits, separate.expected.misses], [6, 2]);
  assert.equal(conflict.replay.href, '#/experiments/cacheAddress/replay/2.stride.5');
});

test('every lab setting forwards all addresses and restores the exact visited prefix', () => {
  for (const linePower of [1, 2, 3]) {
    for (const workload of Object.keys(addressWorkloads)) {
      const parameters = { linePower, workload };
      const completed = cacheAddress(parameters, 8);
      for (let step = 0; step <= 8; step++) {
        const token = [linePower, workload, step].join('.');
        assert.equal(cacheCodingHref(parameters, step), '#/code/direct-cache-trace/trace/' + token);
        assert.deepEqual(readCacheReplay(token), { parameters, step });
        const exercise = cacheCodingCase(token);
        assert.equal(exercise.replay.href, '#/experiments/cacheAddress/replay/' + token);
        assert.deepEqual(exercise.input, { lineBytes: 2 ** linePower, addresses: addressWorkloads[workload] });
        assert.notEqual(exercise.input.addresses, addressWorkloads[workload]);
        assert.deepEqual(exercise.expected.rows, completed.rows.map(row => row?.tag ?? null));
        assert.equal(exercise.expected.hits, completed.hits);
        assert.equal(exercise.expected.misses, completed.misses);
        assert.deepEqual(exercise.expected.accesses.slice(0, step),
          cacheAddress(parameters, step).history.map(({ tag, row, offset, outcome }) => ({ tag, row, offset, outcome })));
      }
    }
  }
});

test('full-capacity and empty requests have exact counters and slots', () => {
  const addresses = Object.freeze(Array.from({ length: 64 }, (_, address) => address));
  const output = directCacheTrace({ lineBytes: 8, addresses });
  assert.deepEqual(output.rows, [1, 1, 1, 1]);
  assert.equal(output.hits, 56);
  assert.equal(output.misses, 8);
  assert.deepEqual(output.accesses.filter(({ outcome }) => outcome !== 'hit'), [
    ...[0, 1, 2, 3].map(row => ({ tag: 0, row, offset: 0, outcome: 'fill' })),
    ...[0, 1, 2, 3].map(row => ({ tag: 1, row, offset: 0, outcome: 'replace' })),
  ]);
  assert.deepEqual(directCacheTrace({ lineBytes: 8, addresses: [] }), { accesses: [], rows: [null, null, null, null], hits: 0, misses: 0 });
  assert.deepEqual(directCacheTrace({ lineBytes: 2, addresses: [-0] }), {
    accesses: [{ tag: 0, row: 0, offset: 0, outcome: 'fill' }], rows: [0, null, null, null], hits: 0, misses: 1,
  });
});

test('invalid inputs and noncanonical replay paths are rejected', () => {
  for (const input of [null, {}, { lineBytes: '4', addresses: [] }, { lineBytes: 3, addresses: [] },
    ...[[-1], [64], [1.5], ['0'], Array(1), Array(65).fill(0)].map(addresses => ({ lineBytes: 4, addresses }))]) {
    assert.equal(directCacheTrace(input), null);
  }
  for (const step of [-1, 9, 0.5, '0', NaN]) assert.equal(cacheCodingHref({ linePower: 2, workload: 'reuse' }, step), null);
  for (const config of [null, {}, { linePower: 2, workload: 'constructor' }, { linePower: 4, workload: 'sequential' }]) {
    assert.equal(cacheCodingHref(config, 0), null);
  }
  for (const token of [null, '', '02.stride.5', '2.STRIDE.5', '2.stride.9', '2.stride.05',
    '2.stride.-0', '2.stride.5/0', '2.stride.5\n', '2.__proto__.1']) {
    assert.equal(readCacheReplay(token), null);
    assert.equal(cacheCodingCase(token), null);
  }
});
