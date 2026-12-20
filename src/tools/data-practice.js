// Each row represents one study session. A05 has no recorded duration.
export const studyRows = [
  { id:'A01', topic:'打字', minutes:12 },
  { id:'A02', topic:'编程', minutes:25 },
  { id:'A03', topic:'打字', minutes:18 },
  { id:'A04', topic:'编程', minutes:15 },
];

export const rawRows = [
  ...studyRows,
  { ...studyRows[1] },
  { id:'A05', topic:'编程', minutes:null },
  { id:'A06', topic:'打字', minutes:0 },
];

export const projectRows = [
  { topic:'打字', mentor:'小禾' },
  { topic:'编程', mentor:'阿远' },
  { topic:'编程', mentor:'小满' },
];

export function cleanRows(rows, { dedupe = false, fillZero = false } = {}) {
  const seen = new Set();
  const cleaned = [];
  for (const row of rows) {
    // Compare the original fields before an optional fill can make two rows look identical.
    if (dedupe) {
      const signature = JSON.stringify(row, Object.keys(row).sort());
      if (seen.has(signature)) continue;
      seen.add(signature);
    }
    cleaned.push({ ...row, minutes:fillZero && row.minutes === null ? 0 : row.minutes });
  }
  return cleaned;
}

function groupRows(rows, key) {
  const groups = new Map();
  const addGroup = name => groups.set(name, { name, ids:[], sum:0, count:0 });
  if (key === 'all') addGroup('全部');
  for (const row of rows) {
    const name = key === 'all' ? '全部' : row[key];
    if (!groups.has(name)) addGroup(name);
    if (row.minutes === null) continue;
    const group = groups.get(name);
    group.sum += row.minutes;
    group.count++;
    group.ids.push(row.id);
  }
  return [...groups.values()];
}

function means(groups) {
  return groups.map(group => ({ ...group, mean:group.count ? group.sum / group.count : null }));
}

export function summarizeRows(rows, key = 'topic') {
  return means(groupRows(rows, key));
}

export const replayOrder = ['去掉重复记录', '按项目分组', '计算平均用时'];

// This exercise reproduces a recorded sequence, including intermediate tables.
export function replayRows(order) {
  const steps = [];
  const stop = error => ({ ok:false, steps, groups:[], error });
  const [dedupe, group, average] = replayOrder;
  let rows = rawRows;
  let groups = [];
  for (const label of order) {
    if (!replayOrder.includes(label)) return stop('这一步不在原分析记录中，请按记录重放。');
    if (steps.some(step => step.label === label)) return stop('已经执行过“' + label + '”，请核对步骤是否重复。');
    if (label === average && !groups.length) {
      return stop('还没有按项目分组。现在求平均会把打字和编程算在一起。');
    }
    if (label === group && !steps.length) {
      return stop('组内也可以去重，但原记录先对整张表去重。请先去掉重复的 A02。');
    }
    if (label === dedupe) {
      rows = cleanRows(rows, { dedupe:true });
      steps.push({ label, note:'去掉重复的 A02，' + rawRows.length + ' 条记录剩下 ' + rows.length + ' 条。' });
    } else if (label === group) {
      groups = groupRows(rows, 'topic');
      steps.push({ label, note:groups.map(g => g.name + '有 ' + g.count + ' 个有效用时').join('，') + '。' });
    } else {
      groups = means(groups);
      steps.push({ label, note:groups.map(g => g.name + ' ' + g.sum + ' ÷ ' + g.count + ' = ' + g.mean + ' 分钟').join('，') + '。' });
    }
  }
  if (steps.length < replayOrder.length) return stop('重放还没完成，下一步是“' + replayOrder[steps.length] + '”。');
  return { ok:true, steps, groups, error:'' };
}

export function joinRows(rows, projects) {
  const mentors = new Map();
  for (const { topic, mentor } of projects) {
    if (topic == null) continue;
    if (!mentors.has(topic)) mentors.set(topic, []);
    mentors.get(topic).push(mentor);
  }
  return rows.flatMap(({ id, topic, minutes }) =>
    (mentors.get(topic) || []).map(mentor => ({ id, topic, minutes, mentor })));
}
