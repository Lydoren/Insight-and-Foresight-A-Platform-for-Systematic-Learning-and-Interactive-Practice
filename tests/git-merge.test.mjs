import test from 'node:test';
import assert from 'node:assert/strict';
import { checkGitMergeRelease, decodeGitMergeScenario, gitMergeOutcome, gitMergePlan, gitMergeScenarios, mergeFiles } from '../src/tools/git-merge.js';

const page = 'page-size.txt';
const format = 'report-format.txt';

test('四种场景的书签、共用起点和两个分支指针一致', () => {
  const ids = ['contained', 'fast-forward', 'automatic', 'conflict'];
  assert.deepEqual(Object.keys(gitMergeScenarios), ids);
  for (const id of ids) {
    assert.equal(decodeGitMergeScenario(id), id);
    const plan = gitMergePlan(id);
    assert.equal(plan.baseId, 'A');
    assert.equal(plan.kind, id);
    assert.equal(plan.scenario, gitMergeScenarios[id]);
    assert.deepEqual(plan.input.base, { [page]: '20', [format]: 'json' });
    for (const key of ['main', 'feature']) {
      const head = plan.scenario.commits.find(entry => entry.id === plan.scenario[key]);
      assert.deepEqual(head.files, plan.input[key === 'main' ? 'current' : 'incoming']);
    }
  }
  for (const token of [undefined, null, [], '主分支', 'FAST-FORWARD', 'fast-forward/', 'constructor', '__proto__']) {
    assert.equal(decodeGitMergeScenario(token), null);
    assert.equal(gitMergePlan(token), null);
  }
});

test('已包含与快进都保留已有提交，并各自指向正确快照', () => {
  const contained = gitMergePlan('contained');
  const fast = gitMergePlan('fast-forward');
  assert.deepEqual([contained.scenario.main, contained.scenario.feature], ['B', 'A']);
  assert.deepEqual([fast.scenario.main, fast.scenario.feature], ['A', 'B']);
  for (const [plan, inputKey] of [[contained, 'current'], [fast, 'incoming']]) {
    const result = gitMergeOutcome(plan);
    assert.equal(result.commitId, 'B');
    assert.deepEqual(result.parents, ['A']);
    assert.deepEqual(result.files, plan.input[inputKey]);
    assert.deepEqual(result.unresolved, []);
    assert.equal(result.release.passed, true);
  }
});

test('分叉时独立变更自动进入双亲提交，CSV组合超出发布上限', () => {
  const plan = gitMergePlan('automatic');
  assert.deepEqual(plan.rows, [
    { name: page, base: '20', current: '60', incoming: '20', result: '60', conflict: false },
    { name: format, base: 'json', current: 'json', incoming: 'csv', result: 'csv', conflict: false },
  ]);
  assert.deepEqual(plan.conflicts, []);
  const result = gitMergeOutcome(plan, { [page]: 'feature' });
  assert.deepEqual(result.files, { [page]: '60', [format]: 'csv' });
  assert.deepEqual(result.unresolved, []);
  assert.deepEqual(result.parents, ['B','C']);
  assert.equal(result.commitId, 'M');
  assert.equal(result.release.passed, false);
  assert.match(result.release.reason, /CSV.*50.*60/u);
});

test('应用在原合并结果之外独立复查 CSV 和 JSON 的真实发布边界', () => {
  const final = gitMergeOutcome(gitMergePlan('automatic'));
  for (const [kind, size, passed] of [
    ['csv','49',true], ['csv','50',true], ['csv','51',false],
    ['json','60',true], ['json','100',true], ['json','101',false],
    ['csv','',false], ['csv','-3',false], ['json','1.5',false],
  ]) {
    assert.equal(checkGitMergeRelease({[page]:size,[format]:kind}).passed,passed,kind+' '+size);
  }
  assert.deepEqual(final.files,{[page]:'60',[format]:'csv'});
  assert.equal(final.release.passed,false);
});

test('一侧删除、双侧删除、空内容和同改分别正确归入结果', () => {
  const base = Object.freeze({ 'remove-current': 'v1', 'remove-incoming': 'v1', 'both-remove': 'v1',
    'both-edit': 'v1', unchanged: 'v1' });
  const current = Object.freeze({ 'remove-incoming': 'v1', 'both-edit': 'v2', unchanged: 'v1', 'current-add': '' });
  const incoming = Object.freeze({ 'remove-current': 'v1', 'both-edit': 'v2', unchanged: 'v1', 'incoming-add': 'new' });
  const result = mergeFiles({base,current,incoming});
  assert.deepEqual(result.files, {
    'both-edit':'v2', 'current-add':'', 'incoming-add':'new', unchanged:'v1',
  });
  assert.equal(Object.getPrototypeOf(result.files), Object.prototype);
  assert.deepEqual(result.conflicts, []);
});

test('删除与修改、双侧异改与异增显示为按路径排序的冲突', () => {
  const result = mergeFiles({
    base: { 'z-delete': 'old', 'a-edit': 'old', 'unchanged': 'old', 'c-remove': 'old' },
    current: { 'a-edit': 'current', 'b-add': 'current', 'unchanged': 'old', 'c-remove': null },
    incoming: { 'z-delete': 'incoming', 'a-edit': 'incoming', 'b-add': 'incoming', 'unchanged': 'old', 'c-remove': 'old' },
  });
  assert.deepEqual(result.conflicts, ['a-edit','b-add','z-delete']);
  assert.deepEqual(result.files, { unchanged:'old' });
  assert.deepEqual(mergeFiles({base:{},current:{x:'new'},incoming:{x:'new'}}),
    {files:{x:'new'},conflicts:[]});
});

test('文件名可与原型成员同名，原型属性不进入合并', () => {
  const tagged = JSON.parse('{"__proto__":"abc","constructor":"new"}');
  const base = Object.create({ 'untracked.txt': 'ignore' });
  const result = mergeFiles({base, current:tagged, incoming:{}});
  assert.deepEqual(result, {files:tagged,conflicts:[]});
  assert.equal(Object.getPrototypeOf(result.files), Object.prototype);
  assert.equal(Object.hasOwn(result.files, '__proto__'), true);
});

test('冲突需要明确选择，选择无关路径和继承属性无效', () => {
  const plan = gitMergePlan('conflict');
  assert.deepEqual(plan.rows[0],
    { name: page, base: '20', current: '40', incoming: '60', result: null, conflict: true });
  for (const choices of [undefined, {}, { [page]:'other' }, { [format]:'feature' }, Object.create({[page]:'main'})]) {
    const result = gitMergeOutcome(plan, choices);
    assert.deepEqual(result.unresolved, [page]);
    assert.equal(result.commitId, null);
    assert.deepEqual(result.parents, []);
    assert.deepEqual(result.files, {[format]:'json'});
    assert.equal(result.release.passed, false);
  }
});

test('再次切换冲突保留选项时独立重算，原场景与先前结果保持一致', () => {
  const plan = gitMergePlan('conflict');
  const choices = Object.freeze({ [page]:'main' });
  const current = gitMergeOutcome(plan, choices);
  const feature = gitMergeOutcome(plan, { [page]:'feature' });
  assert.deepEqual(current.files, { [page]:'40', [format]:'json' });
  assert.deepEqual(feature.files, { [page]:'60', [format]:'json' });
  for (const outcome of [current, feature]) {
    assert.equal(outcome.commitId, 'M');
    assert.deepEqual(outcome.parents, ['B','C']);
    assert.equal(outcome.release.passed, true);
  }
  current.files[page] = 'invalid';
  current.parents.push('invalid');
  assert.equal(gitMergeOutcome(plan, choices).files[page], '40');
  assert.deepEqual(gitMergeOutcome(plan, choices).parents, ['B','C']);
  assert.deepEqual(plan.conflicts, [page]);
  assert.equal(plan.input.current[page], '40');
  assert.equal(plan.input.incoming[page], '60');
});
