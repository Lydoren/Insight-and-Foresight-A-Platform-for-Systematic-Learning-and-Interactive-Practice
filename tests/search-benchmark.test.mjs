import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeSearchEvidence, encodeSearchEvidence, prepareSearchBenchmark, readSearchBenchmarkConfig,
  runSearchBenchmark, searchBenchmarkDefault, searchBenchmarkRepeats, searchBenchmarkWarmupCount,
} from '../src/tools/search-benchmark.js';

const mini = { ...searchBenchmarkDefault, size:128, queries:16, pairs:4 };

function recursiveMerge(values) {
  if (values.length < 2) return { ordered:values, comparisons:0 };
  const middle = Math.floor(values.length / 2);
  const left = recursiveMerge(values.slice(0, middle));
  const right = recursiveMerge(values.slice(middle));
  const ordered = [];
  let comparisons = left.comparisons + right.comparisons;
  let l = 0;
  let r = 0;
  while (l < left.ordered.length && r < right.ordered.length) {
    comparisons++;
    if (left.ordered[l] <= right.ordered[r]) ordered.push(left.ordered[l++]);
    else ordered.push(right.ordered[r++]);
  }
  return { ordered:ordered.concat(left.ordered.slice(l), right.ordered.slice(r)), comparisons };
}

function midpointChecks(values, target) {
  if (values.length === 0) return 0;
  const midpoint = Math.floor(values.length / 2);
  return 1 + midpointChecks(values[midpoint] < target ? values.slice(midpoint + 1) : values.slice(0, midpoint), target);
}

test('固定种子可重建同一乱序工作量、命中与比较次数', () => {
  const first = prepareSearchBenchmark(mini);
  assert.equal(first.verified, true);
  assert.deepEqual(first.values.slice(0, 8), [26,24,14,10,6,30,24,8]);
  assert.deepEqual(first.targets, [10,3,2,9,24,25,30,15,12,21,0,1,12,23,22,1]);
  assert.deepEqual(first.expected, [3,-1,11,-1,1,-1,5,-1,8,-1,78,-1,8,-1,22,-1]);
  assert.deepEqual(first.counts, { linear:1168, build:738, binary:129 });
  assert.deepEqual(prepareSearchBenchmark(mini), first);
  assert.notDeepEqual(prepareSearchBenchmark({ ...mini, seed:38 }).values, first.values);
});

test('独立原序、递归归并与递归查找核验每种分布的结果和比较数', () => {
  for (const distribution of ['duplicates','unique']) {
    for (const targets of ['mixed','hit','miss']) {
      const workload = prepareSearchBenchmark({ ...mini, size:512, distribution, targets });
      const { values, targets: queries, expected, counts } = workload;
      const expectedPositions = queries.map(key => values.indexOf(key));
      assert.deepEqual(expected, expectedPositions);
      assert.equal(new Set(values).size, distribution === 'duplicates' ? values.length / 8 : values.length);
      const hits = expectedPositions.filter(position => position >= 0).length;
      assert.equal(hits, targets === 'mixed' ? queries.length / 2 : targets === 'hit' ? queries.length : 0);
      assert.equal(counts.linear, expectedPositions.reduce((sum, position) =>
        sum + (position < 0 ? values.length : position + 1), 0));
      const reference = recursiveMerge(values);
      assert.equal(counts.build, reference.comparisons);
      assert.equal(counts.binary, queries.reduce((sum, key) =>
        sum + midpointChecks(reference.ordered, key) + Number(key <= reference.ordered.at(-1)), 0));
    }
  }
});

test('配对计时按 AB 与 BA 的真实调用顺序分段读时钟，并按批次重复数换算微秒', () => {
  assert.equal(searchBenchmarkRepeats, 32);
  assert.equal(searchBenchmarkWarmupCount, 8);
  const stamps = Array.from({ length:12 }, (_, block) => [1000 * block, 1000 * block + 32 * (block + 1)]).flat();
  let calls = 0;
  const evidence = runSearchBenchmark(mini, () => stamps[calls++]);
  assert.equal(calls, 24);
  assert.deepEqual(evidence.config, mini);
  assert.deepEqual(evidence.rounds, [
    { order:'AB', linear:1000, build:2000, binary:3000 },
    { order:'BA', linear:6000, build:4000, binary:5000 },
    { order:'AB', linear:7000, build:8000, binary:9000 },
    { order:'BA', linear:12000, build:10000, binary:11000 },
  ]);
  assert.deepEqual(decodeSearchEvidence(encodeSearchEvidence(evidence)), evidence);
});

test('系统计时器能运行实测，过低分辨率允许零读数', () => {
  const evidence = runSearchBenchmark(mini);
  assert.equal(evidence.rounds.length, mini.pairs);
  assert.ok(evidence.rounds.every(({ linear, build, binary }) =>
    [linear, build, binary].every(time => Number.isInteger(time) && time >= 0)));
  const zero = runSearchBenchmark(mini, () => 0);
  assert.deepEqual(zero.rounds[0], { order:'AB', linear:0, build:0, binary:0 });
  let reversed = 5;
  assert.throws(() => runSearchBenchmark(mini, () => reversed--), /计时读数/u);
  assert.throws(() => runSearchBenchmark(mini, () => Infinity), /计时读数/u);
});

test('表单整数可规范化，并拒绝越界、缺字段和无效选项', () => {
  const canonical = readSearchBenchmarkConfig({ ...mini, seed:'000000', size:'128', pairs:'4', queries:'16' });
  assert.deepEqual(canonical, { ...mini, seed:0 });
  for (const invalid of [{ size:4096 }, { queries:8 }, { seed:1e6 }, { seed:-1 }, { seed:'37.0' },
    { distribution:'some' }, { targets:'all' }, { pairs:5 }]) {
    assert.throws(() => readSearchBenchmarkConfig({ ...mini, ...invalid }), RangeError);
  }
  assert.throws(() => readSearchBenchmarkConfig(), RangeError);
});

test('证据链接拒绝错误顺序、缺轮、无效时间、额外字段和非规范编码', () => {
  const valid = { config:mini, rounds:Array.from({length:4}, (_, i) =>
    ({ order:i%2===0?'AB':'BA', linear:5, build:8, binary:1 })) };
  const token = encodeSearchEvidence(valid);
  const variants = [
    { ...valid, rounds:valid.rounds.slice(1) },
    { ...valid, rounds:[{ ...valid.rounds[0], order:'BA' }, ...valid.rounds.slice(1)] },
    { ...valid, rounds:[{ ...valid.rounds[0], build:1e9+1 }, ...valid.rounds.slice(1)] },
    { ...valid, rounds:[{ ...valid.rounds[0], linear:-1 }, ...valid.rounds.slice(1)] },
    { ...valid, rounds:[{ ...valid.rounds[0], binary:0.1 }, ...valid.rounds.slice(1)] },
  ];
  for (const item of variants) {
    assert.throws(() => encodeSearchEvidence(item), RangeError);
    assert.equal(decodeSearchEvidence(encodeURIComponent(JSON.stringify(item))), null);
  }
  assert.equal(decodeSearchEvidence(encodeURIComponent(JSON.stringify({ ...valid, legacy:true }))), null);
  assert.equal(decodeSearchEvidence(token.replace('%7B','%7b')), null);
  assert.equal(decodeSearchEvidence(token + '%'), null);
  assert.equal(decodeSearchEvidence('x'.repeat(4097)), null);
});
