export const studyServiceCaseKinds = Object.freeze({
  create: '创建记录',
  replay: '幂等键复验',
  invalid: '字段拒绝',
});

export const maxStudyServiceCases = 12;

export function checkedStudyServiceCase(value) {
  const { kind, task, minutes, status } = value ?? {};
  if (typeof kind !== 'string' || !Object.hasOwn(studyServiceCaseKinds, kind) || typeof task !== 'string' || task.length > 120 ||
      (minutes !== null && !Number.isFinite(minutes)) || ![201, 400].includes(status)) {
    throw new Error('用例字段无效。');
  }
  return { kind, task, minutes, status };
}

export function checkedStudyServiceSuite(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > maxStudyServiceCases) {
    throw new Error('请保留 1 至 ' + maxStudyServiceCases + ' 条验收用例。');
  }
  return value.map(checkedStudyServiceCase);
}

export function conflictingMinutes(minutes) {
  return minutes === 1440 ? 1439 : minutes + 1;
}
