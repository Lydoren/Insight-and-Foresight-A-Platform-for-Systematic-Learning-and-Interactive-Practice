import { sumFunction } from './typed-program.js';

const followup = {
  keyboard: { label: '键盘、焦点与输入', href: '#/learn/cs-computer-use/cs-computer-use-keyboard' },
  files: { label: '辨认文件后缀', href: '#/learn/cs-computer-use/cs-computer-use-files' },
  paths: { label: '读懂相对路径', href: '#/learn/cs-computer-use/cs-computer-use-paths' },
  bytes: { label: '观察字符与字节', href: '#/experiments/textBytes/from/n-cs-computer-use-editor' },
  terminal: { label: '在终端找到文件', href: '#/experiments/terminalFiles/from/n-cs-computer-use-terminal' },
  variables: { label: '学习变量与输入', href: '#/learn/cs-programming/programming-variables' },
  functions: { label: '学习函数与返回值', href: '#/learn/cs-programming/programming-functions' },
  trace: { label: '逐行推演累计用时', href: '#/experiments/studyMinutes/from/k-programming-control' },
  code: { label: '编写累计用时函数', href: '#/code/study-minutes' },
};

export const typingDrills = [
  {
    id: 'home-keys', group: 'keys', title: '基准键位',
    target: 'asdf jkl; asdf jkl;',
    instruction: '摸到 F、J 上的凸点，左右食指归位。两组之间用拇指按一次空格。',
    example: '左手  A S D F\n右手  J K L ;',
    context: '先把手指轻放在这八个键上。输入一组后，闭眼摸一摸两个凸点，确认食指还在 F 和 J。',
    next: followup.keyboard,
  },
  {
    id: 'reach-up', group: 'keys', title: '向上找字母',
    target: 'aq sw de fr gt hy ju ki lo ;p',
    instruction: '每对先按中排，再向上伸一排。食指还要负责中间的 T 和 Y。',
    example: 'file    F → I → L → E\nopen    O → P → E → N',
    context: '输入 file 时，右手中指从 K 伸到 I，左手中指从 D 伸到 E。下一次敲键前，手指回到中排。',
    next: followup.keyboard,
  },
  {
    id: 'reach-down', group: 'keys', title: '向下找标点',
    target: 'az sx dc fv gb hn jm k, l. ;/',
    instruction: '从中排向下找同一根手指负责的键。最后三组依次是逗号、点和斜杠。',
    example: 'read, save\ndata/study.json',
    context: '逗号分隔两个动作，斜杠分隔目录和文件，点把文件名与后缀分开。用英文输入模式练习这三个符号。',
    next: followup.keyboard,
  },
  {
    id: 'number-row', group: 'keys', title: '数字与换行',
    target: '12345 67890\n15 0 25',
    instruction: '第一行按从左到右的顺序找数字。按一次 Enter，输入三段学习用时。',
    example: '15 分钟  阅读\n 0 分钟  暂停\n25 分钟  编程',
    context: '中间的 0 也是一条记录。保留它，稍后可以分别核对记录条数和总用时。',
    next: followup.variables,
  },
  {
    id: 'shift-case', group: 'text', title: '切换大小写',
    target: 'fF jJ\nsave Save SAVE',
    instruction: '用另一只手按住 Shift 输入大写字母，松开后继续打小写。',
    example: 'save\nSave\nSAVE',
    context: '三个单词的字母顺序相同，大小写不同。JavaScript 会把它们当成三个不同的名字。',
    next: followup.bytes,
  },
  {
    id: 'english-line', group: 'text', title: '英文短句',
    target: 'Save the file, then run it.',
    instruction: '句首用 Shift 输入 S。逗号前没有空格，逗号后留一个空格。',
    example: 'Save the file, then run it.\n先保存文件，再运行它。',
    context: '把这句话放在项目说明里，提醒同伴先保存修改。试着在字符实验中比较英文逗号与中文逗号所占的字节。',
    next: followup.bytes,
  },
  {
    id: 'file-suffix', group: 'text', title: '认清文件后缀',
    target: 'index.html\nREADME.txt\nstudy.json',
    instruction: '每个文件名单独一行。保留 README 的大写字母，用英文点连接后缀。',
    example: 'lesson files/\n  index.html\n  README.txt\n  data/study.json',
    context: '终端练习的目录里有网页、说明和学习记录。先打开 README.txt，里面会告诉你去哪个目录读数据。',
    next: followup.files,
  },
  {
    id: 'file-names', group: 'text', title: '文件与路径',
    target: 'study.json\nstudy.json.txt\ndata/study.json',
    instruction: '核对最后一个点后的后缀。第三行用正斜杠分开目录与文件名。',
    example: 'data/study.json      → [15, 0, 25]\ndata/study.json.txt  → 文本说明',
    context: '从 lesson files 出发，两份文件都在 data 目录。要拿到分钟数，路径应以 .json 结尾。',
    next: followup.paths,
  },
  {
    id: 'terminal-location', group: 'commands', title: '查看当前位置',
    target: 'pwd\nls',
    instruction: '每行输入一条命令。ls 的第一个字符是小写字母 L。',
    example: 'pwd\n/workspace\nls\n[目录] lesson files\n[文件] report.json\n[文件] report.json.txt',
    context: '在终端实验的 Bash 模式中，pwd 显示当前位置，ls 列出这里的目录与文件。找到名称中带空格的 lesson files。',
    next: followup.terminal,
  },
  {
    id: 'terminal-command', group: 'commands', title: '终端命令',
    target: 'cd "lesson files"\ncat data/study.json',
    instruction: '打字只练下面两行。进入终端实验后，先在起始目录运行 ls，再依次运行这两条命令。',
    example: 'ls\ncd "lesson files"\ncat data/study.json\n[15, 0, 25]',
    context: 'ls 列出项目文件，cd 进入目录，cat 读出学习用时。lesson files 含空格，要用一对英文双引号包住。',
    next: followup.terminal,
  },
  {
    id: 'punctuation', group: 'commands', title: '代码符号',
    target: '[] {} () = + - : ; "x"',
    instruction: '切到英文输入。每对括号先左后右，冒号与分号在同一个键上。',
    example: 'const data = { "x": [15, 25] };\nconsole.log(data.x[0] + data.x[1]);',
    context: '花括号包住对象，冒号把名字和数据配对，方括号里的 0 和 1 选出两项用时。加法结果为 40。',
    next: followup.variables,
  },
  {
    id: 'minutes-json', group: 'commands', title: '整理输入数据',
    target: '{"minutes": [15, 0, 25]}',
    instruction: '给数组起名 minutes，名字用双引号包住。冒号和每个逗号后各留一个空格。',
    example: 'const input = {"minutes": [15, 0, 25]};\nconsole.log(input.minutes[0]);',
    context: '终端读到的是一个数组。编程练习会把它放进对象的 minutes 字段，取下标 0 得到第一段用时 15。',
    next: followup.variables,
  },
  {
    id: 'javascript', group: 'program', title: '一段 JavaScript',
    target: 'const tasks = ["read", "build"];\nconsole.log(tasks.length);',
    instruction: '分号后按 Enter。第二行用点取出数组的 length，再用圆括号传给 console.log。',
    example: 'const tasks = ["read", "build"];\nconsole.log(tasks.length);\n输出 2',
    context: 'length 统计条数。把数组换成 [15, 0, 25] 会得到 3。要求总分钟数，还要把三项的值加起来。',
    next: followup.variables,
  },
  {
    id: 'indented-block', group: 'program', title: '缩进与返回值',
    target: 'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(15, 25));',
    instruction: '第二行开头按两次空格。右花括号回到行首，最后一行调用这个函数。',
    example: 'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(15, 25));\n输出 40',
    context: '缩进让函数内部的语句一目了然。return 把 40 交给调用者，console.log 才把这个结果显示出来。',
    next: followup.functions,
  },
  {
    id: 'running-total', group: 'program', title: '逐项累计',
    target: 'let total = 0;\nfor (const n of [15, 0, 25]) {\n  total += n;\n}\nconsole.log(total);',
    instruction: '循环外把 total 设为 0。循环里缩进两个空格，连续输入加号和等号。',
    example: '初值      0\n加 15    15\n加  0    15\n加 25    40',
    context: '每轮 n 取出一项用时，total += n 把这一项加到已有合计。去实验中逐步核对第二轮为什么仍是 15。',
    next: followup.trace,
  },
  {
    id: 'study-minutes', group: 'program', title: '统计学习用时',
    target: sumFunction,
    instruction: '把循环放进 solve。函数体缩进两个空格，循环体缩进四个。循环结束后再返回合计。',
    example: sumFunction + '\nconsole.log(solve({"minutes": [15, 0, 25]}));',
    context: '用 input.minutes 读取题目传入的记录。示例输出 40，空数组返回 0。打开编程练习，选择 JavaScript，写入 solve 函数并运行测试。',
    next: followup.code,
  },
];

export const typingDrillGroups = [
  ['keys', '键位与数字'], ['text', '大小写与文件'],
  ['commands', '命令与符号'], ['program', '第一段程序'],
].map(([id, title]) => ({ id, title, drills: typingDrills.filter(drill => drill.group === id) }));

// Select familiar fragments from the authored prompt only. A review cannot
// overwrite the original drill's score because its ID is outside typingDrills.
export function typingReviewDrill(drillId, counts) {
  const drill = typingDrills.find(({ id }) => id === drillId);
  if (!drill || !counts || typeof counts !== 'object' || Array.isArray(counts)) return null;
  const keys = [...new Set(drill.target)].map(symbol => ({
    symbol, count: counts instanceof Map ? counts.get(symbol) : Object.hasOwn(counts, symbol) ? counts[symbol] : 0,
  })).filter(({ count }) => Number.isSafeInteger(count) && count > 0)
    .sort((a, b) => b.count - a.count).slice(0, 3);
  if (!keys.length) return null;

  const fragments = keys.map(({ symbol }) => {
    const index = drill.target.indexOf(symbol);
    let start = Math.max(index - 1, 0), end = Math.min(index + 2, drill.target.length);
    // Whitespace needs a visible key on both sides, especially for indentation.
    if (symbol === ' ' || symbol === '\n') {
      while (start > 0 && /\s/u.test(drill.target[start])) start--;
      while (end < drill.target.length && /\s/u.test(drill.target[end - 1])) end++;
    }
    return drill.target.slice(start, end).trim();
  });
  const line = [...new Set(fragments)].join(' ');
  return {
    ...drill, id: 'review-' + drill.id, title: '错键复练', keys,
    target: line + ' ' + line,
    instruction: '把原练习里的易错片段连打两遍。两遍之间留一个空格。',
    example: drill.target,
    context: '练完这些片段，再回到「' + drill.title + '」完整输入一遍。复练不计入掌握进度。',
  };
}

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
