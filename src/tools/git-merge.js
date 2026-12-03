function commit(id, parents, pageSize, format) {
  return Object.freeze({
    id, parents: Object.freeze(parents),
    files: Object.freeze({ 'page-size.txt': String(pageSize), 'report-format.txt': format }),
  });
}

function scenario(label, description, commits, main, feature) {
  return Object.freeze({ label, description, commits: Object.freeze(commits), main, feature });
}

const initial = commit('A', [], 20, 'json');
export const gitMergeScenarios = Object.freeze({
  contained: scenario('已经包含', '主分支已更新每页条数，专题分支仍指向两边共有的起点。',
    [initial, commit('B', ['A'], 40, 'json')], 'B', 'A'),
  'fast-forward': scenario('快进', '主分支仍指向起点，专题分支已把报告格式改成 CSV。',
    [initial, commit('B', ['A'], 20, 'csv')], 'A', 'B'),
  automatic: scenario('自动合并', '主分支扩大每页条数，专题分支修改导出格式。检查两项改动一起发布的效果。',
    [initial, commit('B', ['A'], 60, 'json'), commit('C', ['A'], 20, 'csv')], 'B', 'C'),
  conflict: scenario('相同文件冲突', '两条分支分别修改每页条数。先选择要保留的值，再确认发布检查。',
    [initial, commit('B', ['A'], 40, 'json'), commit('C', ['A'], 60, 'json')], 'B', 'C'),
});

export function decodeGitMergeScenario(token) {
  return typeof token === 'string' && Object.hasOwn(gitMergeScenarios, token) ? token : null;
}

const fileValue = (snapshot, name) => Object.hasOwn(snapshot, name) ? snapshot[name] ?? null : null;

function compareFiles({ base, current, incoming }) {
  const names = [...new Set([...Object.keys(base), ...Object.keys(current), ...Object.keys(incoming)])].sort();
  return names.map(name => {
    const baseValue = fileValue(base, name);
    const currentValue = fileValue(current, name);
    const incomingValue = fileValue(incoming, name);
    const conflict = currentValue !== incomingValue && currentValue !== baseValue && incomingValue !== baseValue;
    const result = conflict ? null : currentValue === baseValue ? incomingValue : currentValue;
    return { name, base: baseValue, current: currentValue, incoming: incomingValue, result, conflict };
  });
}

function presentFiles(entries) {
  return Object.fromEntries(entries.filter(([, value]) => value !== null));
}

export function mergeFiles(input) {
  const rows = compareFiles(input);
  return {
    files: presentFiles(rows.filter(row => !row.conflict).map(row => [row.name, row.result])),
    conflicts: rows.filter(row => row.conflict).map(row => row.name),
  };
}

function ancestorIds(byId, head) {
  const seen = new Set();
  const pending = [head];
  while (pending.length) {
    const id = pending.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...byId.get(id).parents);
  }
  return seen;
}

function mergeBase(byId, main, feature) {
  const featureAncestors = ancestorIds(byId, feature);
  const common = [...ancestorIds(byId, main)].filter(id => featureAncestors.has(id));
  // A parent of any common ancestor is common too, but a later shared commit supersedes it.
  const earlier = new Set(common.flatMap(id => byId.get(id).parents));
  return common.find(id => !earlier.has(id));
}

export function gitMergePlan(id) {
  if (!decodeGitMergeScenario(id)) return null;
  const selected = gitMergeScenarios[id];
  const byId = new Map(selected.commits.map(entry => [entry.id, entry]));
  const baseId = mergeBase(byId, selected.main, selected.feature);
  const input = {
    base: byId.get(baseId).files,
    current: byId.get(selected.main).files,
    incoming: byId.get(selected.feature).files,
  };
  const rows = compareFiles(input);
  const conflicts = rows.filter(row => row.conflict).map(row => row.name);
  const kind = baseId === selected.feature ? 'contained'
    : baseId === selected.main ? 'fast-forward' : conflicts.length ? 'conflict' : 'automatic';
  return { scenarioId: id, scenario: selected, kind, baseId, input, rows, conflicts };
}

export function checkGitMergeRelease(files) {
  const format = files['report-format.txt'];
  if (!['json', 'csv'].includes(format)) {
    return { passed: false, reason: '报告格式必须是 JSON 或 CSV。' };
  }
  const pageSize = files['page-size.txt'];
  if (typeof pageSize !== 'string' || !/^[1-9]\d{0,2}$/u.test(pageSize) || Number(pageSize) > 100) {
    return { passed: false, reason: '每页条数必须是 1 到 100 的整数。' };
  }
  if (format === 'csv' && Number(pageSize) > 50) {
    return { passed: false, reason: 'CSV 每页最多允许 50 条，当前检查值为 ' + pageSize + ' 条。' };
  }
  return { passed: true, reason: format.toUpperCase() + ' 每页 ' + pageSize + ' 条，符合发布检查。' };
}

export function gitMergeOutcome(plan, choices = {}) {
  const entries = [];
  const unresolved = [];
  for (const row of plan.rows) {
    if (!row.conflict) {
      entries.push([row.name, row.result]);
      continue;
    }
    const choice = Object.hasOwn(choices ?? {}, row.name) ? choices[row.name] : null;
    if (choice === 'main' || choice === 'feature') {
      entries.push([row.name, choice === 'main' ? row.current : row.incoming]);
    } else {
      unresolved.push(row.name);
    }
  }
  const files = presentFiles(entries);
  if (unresolved.length) {
    return { files, unresolved, commitId: null, parents: [],
      release: { passed: false, reason: '请逐项选择冲突文件的保留版本，再检查发布。' } };
  }
  const { main, feature, commits } = plan.scenario;
  const existingId = plan.kind === 'contained' ? main : plan.kind === 'fast-forward' ? feature : null;
  const commitId = existingId ?? 'M';
  const parents = existingId ? [...commits.find(entry => entry.id === existingId).parents] : [main, feature];
  return { files, unresolved, commitId, parents, release: checkGitMergeRelease(files) };
}
