export const typingDrills = [
  {
    id: 'home-keys',
    title: '基准键位',
    target: 'asdf jkl; asdf jkl;',
    instruction: '先用 F 和 J 的凸点定位食指。',
  },
  {
    id: 'english-line',
    title: '英文短句',
    target: 'Save the file, then run it.',
    instruction: '练习空格、逗号和句号。首字母需要按住 Shift。',
  },
  {
    id: 'file-names',
    title: '文件与路径',
    target: 'study.json\nstudy.json.txt\ndata/study.json',
    instruction: '看清最后的后缀。用 Enter 换行，用正斜杠输入 data 目录下的文件。',
  },
  {
    id: 'punctuation',
    title: '代码符号',
    target: '[] {} () = + - : ; "x"',
    instruction: '切换到英文输入，观察成对符号出现的位置。',
  },
  {
    id: 'terminal-command',
    title: '终端命令',
    target: 'cd "lesson files"\ncat data/study.json',
    instruction: '目录名里有空格，成对的双引号把它作为一个路径交给 cd。',
  },
  {
    id: 'javascript',
    title: '一段 JavaScript',
    target: 'const tasks = ["read", "build"];\nconsole.log(tasks.length);',
    instruction: '输入完分号后按 Enter。第二行会读取数组中的元素个数。',
  },
];

export const typingKeyRows = [
  [...'1234567890-='],
  [...'qwertyuiop[]\\'],
  [..."asdfghjkl;'", 'Enter'],
  ['ShiftLeft', ...'zxcvbnm,./', 'ShiftRight'],
  ['Space'],
];

const unshiftedSymbols = "1234567890-=[]\\;',./";
const shiftedKeys = new Map([... '!@#$%^&*()_+{}|:"<>?'].map((key, index) =>
  [key, unshiftedSymbols[index]]));
const fingers = [
  ['左手小指', '1qaz'], ['左手无名指', '2wsx'], ['左手中指', '3edc'],
  ['左手食指', '45rtfgvb'], ['右手食指', '67yuhjnm'], ['右手中指', '8ik,'],
  ['右手无名指', '9ol.'], ['右手小指', "0p;/-=[]\\'"],
];

export function typingKeyGuidance(symbol) {
  if (symbol === '\n') return { key:'Enter', label:'Enter', finger:'右手小指', modifier:null };
  if (symbol === ' ') return { key:'Space', label:'空格', finger:'拇指', modifier:null };
  if (typeof symbol !== 'string' || symbol.length !== 1) return null;
  const shifted = shiftedKeys.get(symbol) ?? (/^[A-Z]$/u.test(symbol) ? symbol.toLowerCase() : null);
  const key = shifted ?? symbol;
  const finger = fingers.find(([,keys]) => keys.includes(key))?.[0];
  if (!finger) return null;
  const modifier = shifted ? (finger.startsWith('左') ? 'ShiftRight' : 'ShiftLeft') : null;
  return { key, label:key.toUpperCase(), finger, modifier };
}

export const projectSteps = [
  {
    id: 'requirement',
    title: '写下需求',
    guide: '先定义一个用户行为和它的结果。使用者能添加、完成、按标题搜索和筛选任务，刷新后还能找到记录。',
    check: '我写清了添加、完成、搜索、筛选与刷新后要保留什么。',
    source: '把需求写入项目说明，再打开演示逐项对照。',
  },
  {
    id: 'data',
    title: '画出数据结构',
    guide: '每条任务有编号、标题和完成状态。列表保留所有条目。界面根据筛选条件挑出当前要显示的条目。',
    check: '我能用两个对象解释全部、待办和已完成三种结果。',
    source: '在文件中查找 tasks 数组和 visibleTasks 函数。先用纸画出下面三组结果，再看实际输出。',
  },
  {
    id: 'interaction',
    title: '接通交互',
    guide: '先更新任务状态，再刷新列表。下载的示例已经能运行，接下来给它实现一项自主功能。',
    check: '我已经增加一项功能并验证能用，例如截止日期、排序或撤销删除。',
    source: '修改示例 HTML 里的 JavaScript。可以从 render、save、表单提交回调入手。',
  },
  {
    id: 'test',
    title: '验收边界',
    guide: '先跑正常流程，再试空输入、同名任务和刷新。两条同名任务通过编号区分，完成其中一条不会改动另一条。',
    check: '我已在自己的版本逐条执行下方验收步骤，并核对了结果。',
    source: '记录每次操作的输入、实际结果和预期。发现不一致时，只改一处，再跑一遍。',
  },
  {
    id: 'delivery',
    title: '独立交付',
    guide: '将入口文件命名为 index.html。提交源码、使用方法、扩展功能和验收记录，在静态托管预览中再验收一次。',
    check: '我已有能打开的交付版本，使用说明和验收记录都随源码保存。',
    source: '本地核对 git diff 后提交。把项目部署到你有权限的静态站点，使用实际地址重新加入一条任务。',
  },
];

export const projectChecks = [
  ['输入空格并添加', '任务数量保持不变，页面提示输入名称。'],
  ['连续添加两条同名任务', '列表中各有一条独立记录。'],
  ['完成第一条，再输入相同标题并选择待办', '只显示另一条。'],
  ['刷新页面，切回全部', '两条任务都还在，第一条保持完成。'],
  ['验证自己扩展的功能', '按你写下的验收条件运行，记录实际结果。'],
];

function boundedNumber(n, minimum, maximum) {
  return typeof n === 'number' && Number.isFinite(n) && n >= minimum && n <= maximum;
}

export function firstTypingMismatch(target, input) {
  const expected = [...target];
  let index = 0;
  let start = 0;
  for (const actual of input) {
    const end = start + actual.length;
    if (actual !== expected[index]) return { index, start, end, actual, expected: expected[index] ?? '' };
    index++;
    start = end;
  }
  return null;
}

export function measureTyping(target, input, elapsedMs) {
  const expected = [...target], entered = [...input];
  const correct = entered.reduce((sum, char, i) => sum + Number(char === expected[i]), 0);
  const accuracy = entered.length ? Math.round(correct / entered.length * 100) : null;
  const pace = entered.length && boundedNumber(elapsedMs, 1000, 3600000)
    ? Math.min(1500, Math.round(correct * 60000 / elapsedMs)) : null;
  return { correct, entered: entered.length, total: expected.length, accuracy, pace,
    complete: entered.length === expected.length };
}

export function normalizeStudioState(raw) {
  const state = { typing: {}, project: {}, notes: '' };
  if (!raw || typeof raw !== 'object') return state;
  for (const drill of typingDrills) {
    const stored = raw.typing?.[drill.id];
    if (!stored || !boundedNumber(stored.attempts, 1, 10000) || !boundedNumber(stored.best, 0, 100)) continue;
    state.typing[drill.id] = { attempts: Math.floor(stored.attempts), best: Math.round(stored.best),
      pace: boundedNumber(stored.pace, 0, 1500) ? Math.round(stored.pace) : null };
  }
  for (const step of projectSteps) if (raw.project?.[step.id] === true) state.project[step.id] = true;
  if (typeof raw.notes === 'string') state.notes = raw.notes.slice(0, 500);
  return state;
}

export function addTypingResult(state, id, stats) {
  if (!typingDrills.some(drill => drill.id === id) || !stats.complete || !boundedNumber(stats.accuracy, 0, 100)) return state;
  const previous = state.typing[id];
  const better = !previous || stats.accuracy > previous.best
    || (stats.accuracy === previous.best && stats.pace !== null && stats.pace > (previous.pace ?? -1));
  return {
    ...state,
    typing: { ...state.typing,
      [id]: { attempts: Math.min(10000, (previous?.attempts ?? 0) + 1),
        best: better ? stats.accuracy : previous.best, pace: better ? stats.pace : previous.pace } },
  };
}

export function nextTypingDrill(state) {
  const target = typingDrills.find(drill => (state.typing[drill.id]?.best ?? 0) < 95);
  return target?.id ?? typingDrills.at(-1).id;
}

export function projectAcceptanceText(state) {
  const done = projectSteps.filter(step => state.project[step.id]).length;
  return [
    '# 学习任务看板 · 交付验收', '',
    '已自查 ' + done + ' / ' + projectSteps.length + ' 个步骤。', '',
    ...projectSteps.map(step => '- [' + (state.project[step.id] ? 'x' : ' ') + '] ' + step.title + '。' + step.check),
    '', '## 操作与预期结果', '',
    ...projectChecks.map(([action, expectation]) => '- ' + action + '。预期结果为「' + expectation + '」'),
    '', '## 我的验收记录', '', state.notes || '在此记录你增加的功能、实际结果和部署网址。', '',
  ].join('\n');
}
