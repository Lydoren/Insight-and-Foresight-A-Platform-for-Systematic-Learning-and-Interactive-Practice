const messages = {
  INVALID_FIELDS: '任务需填写 1 至 120 个字符，分钟需为 1 至 1440 的整数。',
  KEY_CONFLICT: '同一个请求键已用于不同的学习记录。',
};

export const demoStatusLabels = new Map([
  [200, '200 OK'], [201, '201 Created'], [400, '400 Bad Request'], [409, '409 Conflict'],
]);

export function createStudyServiceDemo() {
  const records = [];
  const keys = new Map();
  let requestCount = 0;
  let lastWrite = null;

  const response = (method, status, body, request = null) => ({
    method, status, body, request, count: records.length,
    total: records.reduce((sum, record) => sum + record.minutes, 0),
  });
  const error = (status, code, request) => response('POST', status, {
    error: { code, message: messages[code] },
  }, request);

  const post = request => {
    const { task, minutes } = request.body;
    const cleanTask = task.trim();
    if (!cleanTask || cleanTask.length > 120 || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      return error(400, 'INVALID_FIELDS', request);
    }
    const match = keys.get(request.key);
    if (match) {
      if (match.task !== cleanTask || match.minutes !== minutes) return error(409, 'KEY_CONFLICT', request);
      return response('POST', 200, { record: { ...match }, replayed: true }, request);
    }
    // Stable IDs and times make it possible to compare repeated requests by eye.
    const record = {
      id: '00000000-0000-4000-8000-' + String(records.length + 1).padStart(12, '0'),
      task: cleanTask,
      minutes,
      createdAt: new Date(Date.UTC(2026, 0, 1, 8, records.length)).toISOString(),
    };
    keys.set(request.key, record);
    records.unshift(record);
    lastWrite = request;
    return response('POST', 201, { record: { ...record }, replayed: false }, request);
  };

  return {
    get canReplay() { return lastWrite !== null; },
    add(task, minutes) {
      requestCount += 1;
      return post({ key: 'study-' + String(requestCount).padStart(2, '0'), body: { task, minutes } });
    },
    repeat() {
      return lastWrite && post(lastWrite);
    },
    changeWithSameKey() {
      if (!lastWrite) return null;
      const { key, body: { task, minutes } } = lastWrite;
      const changedMinutes = minutes === 1440 ? minutes - 1 : minutes + 1;
      return post({ key, body: { task, minutes: changedMinutes } });
    },
    list() {
      const copies = records.map(record => ({ ...record }));
      return response('GET', 200, { records: copies, totalMinutes: copies.reduce((sum, record) => sum + record.minutes, 0) });
    },
  };
}
