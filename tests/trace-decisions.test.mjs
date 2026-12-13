import test from 'node:test';
import assert from 'node:assert/strict';
import { algorithmTraces, readTraceInput, traceModes, traceNodes, readTraceLink, traceLink } from '../src/tools/algorithm-workbench.js';
import { traceDecision, checkTraceDecision } from '../src/tools/trace-decisions.js';

const run = (mode, input, extra) => algorithmTraces(mode, readTraceInput(mode, input, extra));

function verifiedDecision(frames, step) {
  const question = traceDecision(frames, step);
  assert.ok(question, frames[0].strategy + ' at ' + step);
  const { options, answer, explanation } = question;
  assert.ok(options.length >= 2 && options.length <= 3);
  assert.equal(new Set(options.map(o => o.id)).size, options.length);
  assert.equal(new Set(options.map(o => o.label)).size, options.length);
  assert.doesNotMatch(explanation, /undefined|null|NaN|Infinity/);
  const results = options.map(option => checkTraceDecision(question, option.id));
  assert.equal(results.filter(r => r.correct).length, 1);
  for (const [i, result] of results.entries()) {
    assert.equal(result.correct, options[i].id === answer);
    assert.equal(result.answer, answer);
    assert.ok(result.feedback.includes(explanation));
  }
  assert.equal(checkTraceDecision(question, 'unknown'), null);
  return options.find(o => o.id === answer);
}

function *orderedArrays(prefix = [], min = -1) {
  yield prefix;
  if (prefix.length < 5) {
    for (let v = min; v <= 1; v++) yield* orderedArrays([...prefix,v], v);
  }
}

test('every read, exclusion, provisional match and final equality check agrees with the input', () => {
  const arrays = [...orderedArrays(), Array(12).fill(-99), [-99,-99,-3,0,0,0,0,12,12,72,75,99]];
  for (const values of arrays) for (const target of [-99,-2,-1,0,1,2,99]) {
    const first = values.indexOf(target);
    const bound = values.findIndex(value => value >= target);
    for (const frames of run('search', values.join(','), String(target))) {
      const binary = frames[0].strategy === 'binary';
      let reads = 0;
      let candidate = null;
      for (const [step, frame] of frames.entries()) {
        const prior = frames[step - 1] || frames[0];
        const { low, high, read } = frame;
        assert.deepEqual(frame.before, {low:prior.low, high:prior.high});
        assert.ok(0 <= low && low <= high && high <= values.length);
        if (read) {
          reads++;
          assert.ok(read.index >= 0 && read.index < values.length);
          assert.equal(read.value, values[read.index]);
          assert.equal(read.relation, read.value < target ? 'lt' : read.value > target ? 'gt' : 'eq');
          if (read.value === target) candidate = read.index;
          if (frame.phase === 'read') {
            const expected = binary ? Math.floor((prior.low + prior.high) / 2) : prior.low;
            assert.equal(read.index, expected);
          }
        }
        assert.equal(frame.candidate, candidate);
        assert.equal(frame.counts[0][1], reads);
        assert.equal(frame.reads, reads);
        for (const [left, right] of frame.excluded) assert.ok(0 <= left && left < right && right <= values.length);
        for (const index of values.keys()) {
          const excluded = frame.excluded.filter(([left,right]) => left <= index && index < right).length;
          const pending = low <= index && index < high;
          assert.equal(excluded + Number(pending) + Number(index === candidate), 1);
          if (index === first) assert.equal(excluded, 0);
        }
        if (frame.phase !== 'finish') assert.equal(frame.answer, null);
        if (!step) continue;
        const option = verifiedDecision(frames, step - 1);
        if (frame.phase === 'finish') {
          const action = binary ? (read ? 'check' : 'skip') : first === -1 ? 'missing' : 'found';
          assert.equal(option.id, action);
        } else if (binary) {
          assert.equal(option.label, '[' + low + ', ' + high + ')');
        } else {
          assert.equal(option.id, read.value === target ? 'found' : reads === values.length ? 'exhausted' : 'advance');
        }
      }
      const last = frames.at(-1);
      assert.equal(last.answer, first);
      assert.equal(last.low, last.high);
      assert.equal(last.read !== null, binary && bound >= 0);
      if (binary) assert.equal(last.low, bound < 0 ? values.length : bound);
      else assert.equal(reads, first < 0 ? values.length : first + 1);
      assert.equal(traceDecision(frames, frames.length - 1), null);
    }
  }
});

test('a hit is provisional in binary search, and comparison counts distinguish miss boundaries', () => {
  const [, binary] = run('search', '2,2,2,2', '2');
  assert.deepEqual(binary.map(f => f.candidate), [null, 2, 1, 0, 0]);
  assert.deepEqual(binary.map(f => f.read?.index ?? null), [null, 2, 1, 0, 0]);
  assert.equal(binary.at(-1).reads, 4);
  assert.equal(run('search','2,2','3')[1].at(-1).reads, 1);
  assert.equal(run('search','2,2','1')[1].at(-1).reads, 3);
  assert.equal(run('search','','1')[1].at(-1).reads, 0);
});

// The reference solver enumerates simple paths independently of either queue.
function routeCosts(edges) {
  const paths = [];
  function walk(nodes, cost) {
    const current = nodes.at(-1);
    if (current === 'E') {
      paths.push({hops:nodes.length - 1, cost});
      return;
    }
    for (const {a,b,weight} of edges) {
      if (current !== a && current !== b) continue;
      const other = current === a ? b : a;
      if (!nodes.includes(other)) walk([...nodes,other], cost + weight);
    }
  }
  walk(['A'], 0);
  return paths;
}

test('all 1023 nonempty five-node topologies preserve real queue state and optimal goals', () => {
  const all = traceNodes.flatMap((a,i) => traceNodes.slice(i + 1).map(b => [a,b]));
  const changes = new Set();
  for (let mask = 1; mask < 2 ** all.length; mask++) {
    const raw = all.flatMap(([a,b],i) => mask & (1 << i) ? [a+'-'+b+':'+((mask+i*7)%9)] : []);
    const input = readTraceInput('path',raw.join(','));
    const paths = routeCosts(input.edges);
    for (const frames of algorithmTraces('path', input)) {
      const weighted = frames[0].strategy === 'dijkstra';
      for (let i = 1; i < frames.length; i++) {
        const frame = frames[i], prior = frames[i - 1];
        const { distances, previous, frontier } = prior;
        assert.deepEqual(frame.before,{distances, previous, frontier});
        const queue = [...frontier];
        const prev = {...previous}, dist = {...distances};
        const question = traceDecision(frames, i - 1);
        assert.ok(question);
        if (frame.phase === 'expand') {
          assert.equal(frame.active, queue.shift());
          assert.equal(question.answer, frame.active);
        }
        if (frame.phase === 'edge') {
          const {active, edge, edgeCheck:check} = frame;
          const neighbor = active === edge.a ? edge.b : edge.a;
          const nextCost = distances[active] + (weighted ? edge.weight : 1);
          assert.equal(check.next, neighbor);
          assert.equal(check.candidate, nextCost);
          assert.equal(check.oldDistance, distances[neighbor] ?? null);
          const action = prior.settled.includes(neighbor) ? 'settled'
            : dist[neighbor] === undefined ? 'discover'
            : dist[neighbor] === nextCost ? 'tie' : dist[neighbor] < nextCost ? 'worse' : 'decrease';
          changes.add(action);
          assert.equal(frame.change,action);
          if (action === 'discover') queue.push(neighbor);
          if (action === 'discover' || action === 'decrease') {
            dist[neighbor] = nextCost;
            prev[neighbor] = active;
            assert.equal(question.answer,action);
          } else assert.equal(question.answer,'keep');
        }
        if (weighted) queue.sort((a,b) => dist[a] - dist[b] || a.localeCompare(b));
        assert.deepEqual(frame.frontier,queue);
        assert.deepEqual(frame.previous,prev);
        assert.deepEqual(frame.distances,dist);
      }
      const result = frames.at(-1);
      const best = paths.length ? Math.min(...paths.map(p => weighted ? p.cost : p.hops)) : null;
      assert.equal(result.distances.E ?? null, best);
      assert.equal(result.cost === null, !paths.length);
      if (paths.length) {
        assert.equal(result.path[0],'A');
        assert.equal(result.path.at(-1),'E');
        assert.equal(new Set(result.path).size,result.path.length);
        assert.equal(weighted ? result.cost : result.path.length - 1, best);
        assert.equal(result.cost,result.path.slice(1).reduce((sum,v,k) => {
          const u = result.path[k];
          return sum + input.edges.find(e => (e.a === u && e.b === v) || (e.a === v && e.b === u)).weight;
        },0));
      }
      assert.equal(traceDecision(frames,frames.length - 2).answer,best === null ? 'unreachable' : String(best));
    }
  }
  assert.deepEqual(changes,new Set(['discover','tie','decrease','settled','worse']));
});

test('equal cost keeps the earlier parent; FIFO and alphabetical priority can disagree', () => {
  const [bfs, dijkstra] = run('path','A-C:1,A-B:1,B-D:1,C-D:1,D-E:0');
  assert.deepEqual(bfs.at(-1).path,['A','C','D','E']);
  assert.deepEqual(dijkstra.at(-1).path,['A','B','D','E']);
  assert.equal(bfs.find(f=>f.change==='tie').previous.D,'C');
  assert.equal(dijkstra.find(f=>f.change==='tie').previous.D,'B');
  for (const text of ['A-E:0','A-B:1,C-E:0','A-B:9,A-C:1,C-B:2,B-E:3,C-E:20','A-B:0,A-C:0,B-C:0,C-E:0']) {
    for (const frames of run('path', text)) {
      for (let step=0;step<frames.length-1;step++) verifiedDecision(frames,step);
    }
  }
});

test('prediction replay uses one side and stops at its own last frame', () => {
  for (const [mode,spec] of Object.entries(traceModes)) {
    const input = readTraceInput(mode,...spec.example);
    const pair = algorithmTraces(mode,input);
    for (const [side,frames] of pair.entries()) {
      for (const step of [-1,0.5,frames.length-1,frames.length,Infinity]) assert.equal(traceDecision(frames,step),null);
      if (!['search','path'].includes(mode)) {
        assert.equal(traceDecision(frames,0),null);
        continue;
      }
      const token = traceLink(mode,input,1).split('/').at(-1);
      const replay = readTraceLink(mode,token);
      const restored = algorithmTraces(mode,replay.input)[side];
      assert.deepEqual(traceDecision(restored,replay.step),traceDecision(frames,1));
    }
  }
  assert.equal(checkTraceDecision(null,'found'),null);
});
