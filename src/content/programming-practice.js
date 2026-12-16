// Each pair is the one editable line. Derive the 1-based line number from the
// source so changes to the surrounding example cannot move the editor off target.
function snippet(...lines) {
  const index = lines.findIndex(Array.isArray);
  const source = choice => lines.map((line, i) => i === index ? line[choice] : line).join('\n');
  return { starter: source(0), solution: source(1), focus: index + 1 };
}

const sample = (label, input, expected, why) => ({ label, input, expected, why });

export const programmingTasks = {
  'programming-variables': {
    title: '补上漏记的 3 分钟',
    goal: '把输入的文字转成整数，再加 3。',
    hint: {
      javascript: 'Number(input) 把数字文本转成数值。给 3 加上引号会让它变成文字。',
      python: 'int(input) 把整数文本转成整数。加号右边也要用整数 3，去掉引号。',
    },
    languages: {
      javascript: snippet(
        'function solve(input) {',
        ['  return input + "3";', '  return Number(input) + 3;'],
        '}',
      ),
      python: snippet(
        'def solve(input):',
        ['    return input + "3"', '    return int(input) + 3'],
      ),
    },
    cases: [
      sample('十二分钟', '12', 15, '拼接两段文字得到“123”。按分钟相加，12 加 3 得到 15。'),
      sample('从零开始', '0', 3, '原来登记了 0 分钟，补上 3 分钟后应返回数字 3。'),
      sample('开头有零', '007', 10, '“007”代表 7 分钟，加 3 后正好是 10 分钟。'),
      sample('跨过一小时', '58', 61, '58 加 3 是 61。题目按分钟统计，不需要把 60 分钟扣掉。'),
    ],
  },
  'programming-control': {
    title: '算上刚好达标的记录',
    goal: '逐条读取 minutes。每段用时达到最低分钟数 minMinutes 就计入合计。',
    hint: {
      javascript: '用 >= 表示“大于或等于”。条件成立时才执行花括号里的累加。',
      python: '用 >= 表示“大于或等于”。保留 if 行末的冒号和下一行的缩进。',
    },
    languages: {
      javascript: snippet(
        'function solve(input) {',
        '  let total = 0;',
        '  for (const item of input.minutes) {',
        ['    if (item > input.minMinutes) {', '    if (item >= input.minMinutes) {'],
        '      total += item;',
        '    }',
        '  }',
        '  return total;',
        '}',
      ),
      python: snippet(
        'def solve(input):',
        '    total = 0',
        '    for item in input["minutes"]:',
        ['        if item > input["minMinutes"]:', '        if item >= input["minMinutes"]:'],
        '            total += item',
        '    return total',
      ),
    },
    cases: [
      sample('刚好达标', { minutes: [15, 0, 25], minMinutes: 25 }, 25,
        '25 和最低用时相等。这一段要算进去，15 和 0 都不达标。'),
      sample('高于和等于', { minutes: [8, 12, 10], minMinutes: 10 }, 22,
        '8 分钟太短，12 和 10 都要计入。两段合起来是 22 分钟。'),
      sample('两次达标', { minutes: [6, 6], minMinutes: 6 }, 12,
        '两段记录各有 6 分钟，分别达标。相同的时长可以出现两次。'),
      sample('没有记录', { minutes: [], minMinutes: 0 }, 0,
        '空列表不会进入循环，合计保留初值 0。'),
    ],
  },
  'programming-functions': {
    title: '分开统计两天的用时',
    goal: '分别调用同一个函数统计两天的分钟数。按先后顺序返回两个合计。',
    hint: {
      javascript: 'a 保存第一天的合计，b 保存第二天的合计。方括号里的两个位置各填一个变量。',
      python: 'a 和 b 是两次调用的结果。用方括号按天排列，中间用英文逗号分隔。',
    },
    languages: {
      javascript: snippet(
        'function sumMinutes(minutes) {',
        '  let total = 0;',
        '  for (const item of minutes) {',
        '    total += item;',
        '  }',
        '  return total;',
        '}',
        'function solve(input) {',
        '  const a = sumMinutes(input[0]);',
        '  const b = sumMinutes(input[1]);',
        ['  return [a, a];', '  return [a, b];'],
        '}',
      ),
      python: snippet(
        'def sum_minutes(minutes):',
        '    total = 0',
        '    for item in minutes:',
        '        total += item',
        '    return total',
        '',
        'def solve(input):',
        '    a = sum_minutes(input[0])',
        '    b = sum_minutes(input[1])',
        ['    return [a, a]', '    return [a, b]'],
      ),
    },
    cases: [
      sample('第二天空着', [[6, 6], []], [12, 0], '第一天合计 12，第二天没有记录。第二次调用从 0 开始。'),
      sample('第一天空着', [[], [15, 0, 25]], [0, 40], '第一天返回 0，第二天仍要把三段用时逐个加起来。'),
      sample('两天都有', [[4, 3], [2, 6]], [7, 8], '两次调用各有自己的合计。7 放在第一个位置，8 放在第二个位置。'),
      sample('结果相同', [[5, 5], [10]], [10, 10], '两天恰好都是 10 分钟。只测这一组，即使误用了两次 a 也看不出来。'),
    ],
  },
  'programming-errors': {
    title: '找回消失的累计值',
    goal: '把所有学习用时相加。检查每一轮更新 total 时是否保留了之前的合计。',
    hint: {
      javascript: 'total = item 会覆盖旧值。用 += 把当前的 item 加进已有的 total。',
      python: 'total = item 会覆盖旧值。用 += 累加，并让这一行留在 for 循环中。',
    },
    languages: {
      javascript: snippet(
        'function solve(input) {',
        '  let total = 0;',
        '  for (const item of input) {',
        ['    total = item;', '    total += item;'],
        '  }',
        '  return total;',
        '}',
      ),
      python: snippet(
        'def solve(input):',
        '    total = 0',
        '    for item in input:',
        ['        total = item', '        total += item'],
        '    return total',
      ),
    },
    cases: [
      sample('中间有零', [15, 0, 25], 40, '读到 0 时，合计仍应是 15。最后再加 25，得到 40。'),
      sample('只留两项', [3, 1], 4, '第一轮得到 3。第二轮若只剩下 1，就能定位到覆盖旧值的那一行。'),
      sample('重复记录', [6, 6], 12, '两次学习各花 6 分钟。第二轮需要加上第一轮的 6。'),
      sample('空列表', [], 0, '没有用时可加，初始的 0 就是结果。'),
    ],
  },
  'cs-programming-application': {
    title: '算对设备使用费',
    goal: '表单填的是小时数。固定收 5 元，每小时另收 2 元，按实际时长计费。保留输入检查。',
    hint: {
      javascript: 'h 已经是小时数。用 * 计算每小时 2 元的费用，再加一次固定费 5 元。',
      python: 'h 可以带小数。用 * 计算每小时 2 元的费用，再加一次固定费 5 元。',
    },
    languages: {
      javascript: snippet(
        'function solve(input) {',
        '  if (input.trim() === "") {',
        '    return "输入错误";',
        '  }',
        '  const h = Number(input);',
        '  if (!Number.isFinite(h) || h < 0) {',
        '    return "输入错误";',
        '  }',
        ['  return 5 + h;', '  return 5 + 2 * h;'],
        '}',
      ),
      python: snippet(
        'from math import isfinite',
        '',
        'def solve(input):',
        '    try:',
        '        h = float(input)',
        '    except ValueError:',
        '        return "输入错误"',
        '    if not isfinite(h) or h < 0:',
        '        return "输入错误"',
        ['    return 5 + h', '    return 5 + 2 * h'],
      ),
    },
    cases: [
      sample('两小时半', '2.5', 10, '2.5 小时的用时费是 2 × 2.5 = 5 元，再加固定费 5 元，一共 10 元。'),
      sample('零小时', '0', 5, '填了 0 小时，用时费为 0，仍要收一次固定费。'),
      sample('没有填写', '', '输入错误', '空文本表示时长未知。应提示输入错误，不能按 0 小时收费。'),
      sample('负时长', '-1', '输入错误', '时长不能小于 0。发现负数就返回错误提示，不再计算费用。'),
    ],
  },
  'cs-programming-transfer': {
    title: '记下每一步的部分和',
    goal: '每读完一个数，就把到目前为止的总和记进列表。最后返回整个列表。',
    hint: {
      javascript: 'total 已经加上了当前项。把要记录的值放进 sums.push() 的括号里。',
      python: 'total 已经加上了当前项。把要记录的值放进 sums.append() 的括号里。',
    },
    languages: {
      javascript: snippet(
        'function solve(input) {',
        '  let total = 0;',
        '  const sums = [];',
        '  for (const item of input) {',
        '    total += item;',
        ['    sums.push(item);', '    sums.push(total);'],
        '  }',
        '  return sums;',
        '}',
      ),
      python: snippet(
        'def solve(input):',
        '    total = 0',
        '    sums = []',
        '    for item in input:',
        '        total += item',
        ['        sums.append(item)', '        sums.append(total)'],
        '    return sums',
      ),
    },
    cases: [
      sample('逐步累加', [2, 4, 1], [2, 6, 7], '处理前两项时，部分和是 2 + 4 = 6。最后再加 1，得到 7。'),
      sample('加上零', [15, 0, 25], [15, 15, 40], '第二项是 0。虽然总和没变，仍要把第二步的 15 记下来。'),
      sample('包含负数', [3, -2, 5], [3, 1, 6], '这里统计普通数字。加上 −2 后总和从 3 降到 1，仍等于前两项之和。'),
      sample('没有输入项', [], [], '总和从 0 开始，但没有处理任何项，所以结果列表里也没有记录。'),
    ],
  },
};
