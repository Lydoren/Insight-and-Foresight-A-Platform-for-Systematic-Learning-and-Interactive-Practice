// These frames explain the target computation, independently of the learner's
// program. Values keep their types so the view can show text in quotes.
function frame(value, note, expression) {
  return expression ? { value, note, expression } : { value, note };
}

function minuteText(input) {
  const minutes = Number(input);
  return [
    frame(input, '引号里的 ' + input + ' 是文字。'),
    frame(minutes, input.length > 1 && input.startsWith('0')
      ? '转成整数后，开头多余的零消失了。'
      : '转成整数后，就可以做加法了。'),
    frame(minutes + 3, '补上漏记的 3 分钟，得到总用时。', minutes + ' + 3'),
  ];
}

function filteredMinutes({ minutes, minMinutes }) {
  let total = 0;
  const frames = [frame(total, '合计从 0 开始，逐段检查用时。', '最低 ' + minMinutes + ' 分钟')];
  if (!minutes.length) frames.push(frame(total, '没有记录要检查，直接返回初值 0。'));
  for (const item of minutes) {
    if (item < minMinutes) {
      frames.push(frame(total, '这一段没达到门槛，合计不变。', item + ' < ' + minMinutes));
      continue;
    }
    const reason = item === minMinutes ? '刚好达标' : '超过门槛';
    const addition = item === 0 ? '加上 0，合计不变。' : total + ' 加 ' + item + '。';
    total += item;
    frames.push(frame(total, reason + '，' + addition, item + ' ≥ ' + minMinutes));
  }
  return frames;
}

function dailyTotals(days) {
  const frames = [];
  const totals = days.map((minutes, day) => {
    const name = day === 0 ? '第一天' : '第二天';
    const variable = day === 0 ? 'a' : 'b';
    let total = 0;
    if (!minutes.length) {
      frames.push(frame(total, name + '没有记录，' + variable + ' 得到本次调用的初值 0。'));
      return total;
    }
    frames.push(frame(total, day === 0 ? '第一天从 0 开始累加。' : '第二次调用，合计重新从 0 开始。'));
    minutes.forEach((item, i) => {
      const addition = total + ' + ' + item;
      total += item;
      const note = i === minutes.length - 1
        ? name + '统计完了，把合计交给 ' + variable + '。'
        : name + (item === 0 ? '这一段是 0 分钟，合计不变。' : '计入第 ' + (i + 1) + ' 段用时。');
      frames.push(frame(total, note, addition));
    });
    return total;
  });
  frames.push(frame(totals, '把两次调用的结果按天排好。', '[a, b]'));
  return frames;
}

function accumulatedMinutes(minutes) {
  let total = 0;
  const frames = [frame(total, '先把合计设为 0，只在循环前设一次。')];
  if (!minutes.length) frames.push(frame(total, '空列表跳过循环，合计仍是 0。'));
  minutes.forEach((item, i) => {
    const addition = total + ' + ' + item;
    total += item;
    const note = item === 0 ? '加上 0 要保留之前的总数。'
      : '把第 ' + (i + 1) + ' 段用时加到原来的合计上。';
    frames.push(frame(total, note, addition));
  });
  return frames;
}

function equipmentFee(input) {
  const frames = [frame(input, '先检查表单传来的时长。')];
  if (!input.trim()) return [...frames, frame('输入错误', '没有填写时长，不能当作 0 小时。')];
  const hours = Number(input);
  if (!Number.isFinite(hours)) return [...frames, frame('输入错误', '这段文字无法转成有限的小时数。')];
  frames.push(frame(hours, '把文字转成小时数，保留小数。'));
  if (hours < 0) return [...frames, frame('输入错误', '时长不能小于 0，停止计费。')];
  const usage = 2 * hours;
  frames.push(frame(usage, hours === 0 ? '用时为 0，用时费也是 0 元。' : '每小时 2 元，先算用时费。', '2 × ' + hours));
  frames.push(frame(5 + usage, '最后加一次固定费 5 元。', '5 + ' + usage));
  return frames;
}

function prefixSums(items) {
  const frames = [frame([], '还没处理任何数，记录列表为空。', 'total = 0')];
  const sums = [];
  let total = 0;
  if (!items.length) frames.push(frame([], '没有循环步骤，直接返回空列表。'));
  items.forEach((item, i) => {
    const addition = total + (item < 0 ? ' − ' + Math.abs(item) : ' + ' + item);
    total += item;
    sums.push(total);
    const note = item === 0 ? '加 0 后部分和没变，也要再记录一次。'
      : '已处理 ' + (i + 1) + ' 项，记下它们的和。';
    frames.push(frame([...sums], note, addition + ' = ' + total));
  });
  return frames;
}

export function programmingFrames(chapterId, input) {
  switch (chapterId) {
    case 'programming-variables': return minuteText(input);
    case 'programming-control': return filteredMinutes(input);
    case 'programming-functions': return dailyTotals(input);
    case 'programming-errors': return accumulatedMinutes(input);
    case 'cs-programming-application': return equipmentFee(input);
    case 'cs-programming-transfer': return prefixSums(input);
    default: return [];
  }
}
