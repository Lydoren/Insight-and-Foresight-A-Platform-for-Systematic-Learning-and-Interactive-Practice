import assert from 'node:assert/strict';
import test from 'node:test';
import { traversalNodes, traversalScenarios } from '../src/labs/traversal-comparison.js';
import {
  graphBfsExerciseId, graphCodingCase, graphCodingHref, graphTraversalExerciseId, readGraphTraversalReplay,
} from '../src/tools/graph-coding-bridge.js';

function referenceResults(input) {
  const adjacency = new Map(traversalNodes.map(node => [node, []]));
  for (const [a, b] of input.edges) {
    adjacency.get(a).push(b);
    adjacency.get(b).push(a);
  }
  for (const neighbors of adjacency.values()) neighbors.sort();

  const queue = [[input.start]];
  const enqueued = new Set([input.start]);
  const bfs = { visited: [], path: [] };
  for (const path of queue) {
    const node = path.at(-1);
    bfs.visited.push(node);
    if (node === input.target) {
      bfs.path = path;
      break;
    }
    for (const neighbor of adjacency.get(node)) {
      if (enqueued.has(neighbor)) continue;
      enqueued.add(neighbor);
      queue.push([...path, neighbor]);
    }
  }

  const seen = new Set();
  const dfs = { visited: [], path: [] };
  function walk(path) {
    const node = path.at(-1);
    seen.add(node);
    dfs.visited.push(node);
    if (node === input.target) {
      dfs.path = path;
      return true;
    }
    return adjacency.get(node).some(next => !seen.has(next) && walk([...path, next]));
  }
  walk([input.start]);
  return { bfs, dfs };
}

test('every unweighted scenario gives matching BFS and recursive DFS terminal results', () => {
  assert.equal(graphBfsExerciseId, 'graph-route-bfs');
  assert.equal(graphTraversalExerciseId, 'graph-route-traversal');
  assert.deepEqual(traversalScenarios.map(scene => scene.id), ['shorter', 'tie', 'unreachable', 'cycle']);
  for (const scene of traversalScenarios) {
    const token = scene.id + '-0';
    const comparison = graphCodingCase(graphTraversalExerciseId, token);
    assert.deepEqual(comparison.input, { edges: scene.edges.map(edge => edge.split('')), start: scene.start, target: scene.target });
    const expected = referenceResults(comparison.input);
    assert.deepEqual(comparison.expected, expected, scene.id);
    assert.deepEqual(graphCodingCase(graphBfsExerciseId, token).expected, expected.bfs);
    assert.deepEqual(referenceResults({
      ...comparison.input,
      edges: comparison.input.edges.map(([a, b]) => [b, a]).reverse(),
    }), expected, 'orientation and edge list order do not change alphabetic traversal');
  }
});

test('stopping on target preserves the visited order and leaves unrelated candidates alone', () => {
  const { expected } = graphCodingCase(graphTraversalExerciseId, 'cycle-0');
  assert.deepEqual(expected, {
    bfs: { visited: ['A', 'B', 'C', 'D', 'E', 'F'], path: ['A', 'B', 'D', 'F'] },
    dfs: { visited: ['A', 'B', 'C', 'E', 'F'], path: ['A', 'B', 'C', 'E', 'F'] },
  });
  assert.deepEqual(graphCodingCase(graphTraversalExerciseId, 'unreachable-0').expected, {
    bfs: { visited: ['A', 'B', 'C', 'D', 'E'], path: [] },
    dfs: { visited: ['A', 'B', 'D', 'E', 'C'], path: [] },
  });
});

test('every playable frame round-trips between the experiment and the code exercise', () => {
  for (const { id, last } of traversalScenarios) {
    for (let step = 0; step <= last; step++) {
      for (const exercise of [graphBfsExerciseId, graphTraversalExerciseId]) {
        const href = graphCodingHref(exercise, id, step);
        assert.equal(href, '#/code/' + exercise + '/trace/' + id + '-' + step);
        const destination = graphCodingCase(exercise, href.split('/').at(-1));
        assert.equal(destination.replay.href, '#/computer-visual/traversal/' + id + '/' + step);
        assert.deepEqual(destination.expected, graphCodingCase(exercise, id + '-0').expected);
        assert.deepEqual(readGraphTraversalReplay(id, String(step)), { scenarioId: id, step });
      }
    }
  }
});

test('rejects weighted scenarios, unsupported exercises and noncanonical frames', () => {
  for (const example of [null, 0, '', 'weighted-0', 'shorter', 'shorter--1', 'shorter-01', 'shorter-1\n',
    'shorter-1.0', 'shorter-+1', 'shorter-1e0', 'shorter-0x1', 'shorter-7', 'unreachable-6', 'cycle-1/trailing']) {
    assert.equal(graphCodingCase(graphTraversalExerciseId, example), null);
  }
  for (const frame of [undefined, '00', '1 ', '1\n', '-0', '9007199254740993', 0, '6']) {
    assert.equal(readGraphTraversalReplay('unreachable', frame), null);
  }
  for (const step of [null, '0', -1, 1.5, Infinity, 6]) {
    assert.equal(graphCodingHref(graphTraversalExerciseId, 'unreachable', step), null);
  }
  assert.equal(graphCodingHref('campus-route-costs', 'shorter', 0), null);
  assert.equal(graphCodingHref(graphTraversalExerciseId, 'weighted', 0), null);
  assert.equal(graphCodingCase('campus-route-costs', 'shorter-0'), null);
});

test('learning views can copy and edit their case without mutating the scenario registry', () => {
  const taken = graphCodingCase(graphTraversalExerciseId, 'shorter-3');
  const independent = graphCodingCase(graphTraversalExerciseId, 'shorter-3');
  taken.input.edges[0][0] = 'F';
  taken.input.edges.push(['E', 'F']);
  taken.expected.bfs.visited.pop();
  taken.expected.dfs.path.reverse();
  taken.replay.href = '';
  assert.deepEqual(graphCodingCase(graphTraversalExerciseId, 'shorter-3'), independent);
});
