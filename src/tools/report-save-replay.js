export const reportSaveExerciseId = 'report-save-recovery';

const methods = new Map([
  ['overwrite', {
    readyAt: 4,
    frames: [
      ['旧报告已保存', '正式文件已有一份完整并已持久化的报告。', 'absent', 'old', ['old']],
      ['打开并截断', '直接打开正式文件并截断，按文件名读取时会看到空文件。', 'absent', 'empty', ['old', 'empty']],
      ['写入第一段', '第一段新内容可读。发生断电时，这些还未确认持久化的字节可能消失。', 'absent', 'partial', ['old', 'empty', 'partial']],
      ['写入剩余内容', '完整新报告已能读到。尚未同步文件，模型保留多个恢复结果。', 'absent', 'new', ['old', 'empty', 'partial', 'new']],
      ['同步正式文件', '文件同步成功。在本实验条件下，重启后可确认得到完整新报告。', 'absent', 'new', ['new']],
      ['返回保存成功', '持久化确认后，程序才向调用方返回成功。', 'absent', 'new', ['new']],
    ],
  }],
  ['replace', {
    readyAt: 5,
    frames: [
      ['旧报告已保存', '正式文件已有一份完整并已持久化的报告。', 'absent', 'old', ['old']],
      ['在同目录建临时文件', '新内容先写到同一目录的临时文件，正式文件仍提供旧报告。', 'empty', 'old', ['old']],
      ['写完临时文件', '新报告在临时文件中已可读，正式文件仍是完整旧版。', 'new', 'old', ['old']],
      ['同步临时文件', '新内容已完成文件同步。正式文件名仍指向旧版。', 'synced', 'old', ['old']],
      ['重命名替换', '正式文件名已指向完整新版。目录尚未同步，本模型在重启后仍可能看到旧版。', 'absent', 'new', ['old', 'new']],
      ['同步父目录', '父目录同步成功。在本实验条件下，正式文件名和新版内容都已确认持久化。', 'absent', 'new', ['new']],
      ['返回保存成功', '确认文件内容和目录关系都已持久化后，再向调用方返回成功。', 'absent', 'new', ['new']],
    ],
  }],
]);

function readInput(input) {
  const { method, stop } = input ?? {};
  const plan = methods.get(method);
  return plan && Number.isInteger(stop) && stop >= 0 && stop < plan.frames.length
    ? { method, stop }
    : null;
}

function readResult(plan, frame, stop) {
  const [, , , visible, recovered] = frame;
  return { visible, recovered: [...recovered], ready: stop >= plan.readyAt, acknowledged: stop > plan.readyAt };
}

export function reportSaveResult(input) {
  const parameters = readInput(input);
  if (!parameters) return null;
  const { method, stop } = parameters;
  const plan = methods.get(method);
  return readResult(plan, plan.frames[stop], stop);
}

export function reportSaveFrames(method) {
  const plan = methods.get(method);
  if (!plan) return [];
  return plan.frames.map((frame, stop) => {
    const [label, explanation, temporary] = frame;
    return {
      label, explanation, temporary, input: { method, stop },
      result: readResult(plan, frame, stop),
    };
  });
}

function replayToken(input) {
  const parameters = readInput(input);
  return parameters ? 'v1.' + parameters.method + '.' + parameters.stop : null;
}

export function reportSaveCodingHref(input) {
  const token = replayToken(input);
  return token ? '#/code/' + reportSaveExerciseId + '/trace/' + token : null;
}

export function reportSaveReplayHref(input) {
  const token = replayToken(input);
  return token ? '#/experiments/reportSave/replay/' + token : null;
}

export function readReportSaveReplay(token) {
  const match = typeof token === 'string' && /^v1\.(overwrite|replace)\.([0-6])$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const input = readInput({ method: match[1], stop: Number(match[2]) });
  return input ? { parameters: { input }, step: input.stop } : null;
}

export function reportSaveCodingCase(token) {
  const replay = readReportSaveReplay(token);
  if (!replay) return null;
  const { input } = replay.parameters;
  return {
    label: '当前保存方案与中断步骤',
    input,
    expected: reportSaveResult(input),
    replay: { href: reportSaveReplayHref(input), label: '回实验核对当前中断点' },
    note: '代码题使用实验的固定教学模型。请分别计算运行时按正式文件名读到的版本、模型允许的恢复状态，以及可确认持久化和已返回成功的时机。',
  };
}
