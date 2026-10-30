export function isDateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return day >= 1 && day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}
export function localDate(date = new Date()) {
  if (!Number.isFinite(date.getTime())) throw new TypeError('Invalid date');
  return String(date.getFullYear()).padStart(4, '0') + '-'
    + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
export function weekDates(today = localDate()) {
  if (!isDateOnly(today)) throw new TypeError('Expected a calendar date');
  const [year, month, day] = today.split('-').map(Number);
  const monday = new Date(2000, month - 1, day, 12);
  monday.setFullYear(year);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + index);
    return localDate(date);
  });
}
const validPlans = (plans) => (Array.isArray(plans) ? plans : [])
  .filter((plan) => plan && typeof plan.id === 'string' && typeof plan.text === 'string'
    && typeof plan.done === 'boolean');

export function selectPlans(plans, { status = 'all', when = 'all', sort = 'date', today = localDate(), courseTitles = {} } = {}) {
  const dates = new Set(weekDates(today));
  const result = validPlans(plans).filter((plan) => {
    if (status === 'open' && plan.done) return false;
    if (status === 'done' && !plan.done) return false;
    const dated = isDateOnly(plan.dueDate);
    if (when === 'week') return dated && dates.has(plan.dueDate);
    if (when === 'undated') return !dated;
    if (when === 'overdue') return !plan.done && dated && plan.dueDate < today;
    if (isDateOnly(when)) return plan.dueDate === when;
    return true;
  });
  if (sort === 'date') result.sort((a, b) => {
    const first = isDateOnly(a.dueDate) ? a.dueDate : '9999-99-99';
    const second = isDateOnly(b.dueDate) ? b.dueDate : '9999-99-99';
    return first.localeCompare(second);
  });
  if (sort === 'course') result.sort((a, b) =>
    (courseTitles[a.courseId] || a.courseId || '\uffff')
      .localeCompare(courseTitles[b.courseId] || b.courseId || '\uffff', 'zh-CN'));
  return result;
}
export function planStatistics(plans, today = localDate()) {
  const all = validPlans(plans);
  const week = selectPlans(all, { when: 'week', today });
  const weekDone = week.filter((plan) => plan.done).length;
  return {
    total: all.length, done: all.filter((plan) => plan.done).length,
    weekTotal: week.length, weekDone, weekOpen: week.length - weekDone,
    weekMinutes: week.filter((plan) => !plan.done)
      .reduce((total, plan) => total + (Number.isInteger(plan.minutes) && plan.minutes >= 5 && plan.minutes <= 600 ? plan.minutes : 0), 0),
    overdue: selectPlans(all, { when: 'overdue', today }).length,
  };
}
export function setPlanDone(plans, id, done) {
  if (typeof done !== 'boolean') return [...plans];
  return plans.map((plan) => plan.id === id ? { ...plan, done } : plan);
}
export function removePlan(plans, id) {
  return plans.filter((plan) => plan.id !== id);
}
export function validatePlanDraft(input, courseIds = []) {
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  if (!text || text.length > 120) return { ok: false, error: '请填写 1—120 字的计划内容。' };
  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (date && !isDateOnly(date)) return { ok: false, error: '请填写有效的计划日期，或暂时留空。' };
  const course = typeof input.course === 'string' ? input.course : '';
  if (course && !courseIds.includes(course)) return { ok: false, error: '关联课程不存在，请重新选择。' };
  const minutes = input.minutes == null ? '' : String(input.minutes).trim();
  if (minutes && (!/^\d+$/.test(minutes) || Number(minutes) < 5 || Number(minutes) > 600)) {
    return { ok: false, error: '预计时长应为 5—600 分钟的整数，也可以留空。' };
  }
  return {
    ok: true,
    value: { text, done: false, ...(date ? { dueDate: date } : {}),
      ...(course ? { courseId: course } : {}), ...(minutes ? { minutes: Number(minutes) } : {}) },
  };
}
