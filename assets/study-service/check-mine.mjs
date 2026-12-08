import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createStudyServer } from '../server.mjs';
import { checkedStudyServiceSuite, conflictingMinutes, studyServiceCaseKinds } from './cases.mjs';

const data = JSON.parse(await readFile(new URL('./my-cases.json', import.meta.url), 'utf8'));
const cases = checkedStudyServiceSuite(data.cases);
const path = '/api/records';

async function start(file) {
  const server = await createStudyServer({ file });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  return {
    fetch: async (route, options) => {
      const response = await fetch(origin + route, { ...options, signal: AbortSignal.timeout(5000) });
      return { status: response.status, body: await response.json() };
    },
    close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())),
  };
}

for (const [index, item] of cases.entries()) {
  test('用例 ' + (index + 1) + ' · ' + studyServiceCaseKinds[item.kind] + ' · ' + (item.task.trim() || '空任务'), async () => {
    const root = await mkdtemp(join(tmpdir(), 'shiji-study-check-'));
    const file = join(root, 'records.json');
    let app;
    const input = { task: item.task, minutes: item.minutes };
    const post = body => app.fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'my-case-' + (index + 1) },
      body: JSON.stringify(body),
    });
    const list = () => app.fetch(path);
    try {
      app = await start(file);
      const first = await post(input);
      assert.equal(first.status, item.status, '首次提交的 HTTP 状态');
      if (item.kind === 'invalid') {
        assert.equal(first.status, 400, '拒绝无效任务或分钟');
        assert.equal(first.body.error?.code, 'INVALID_FIELDS', '字段错误码');
        const empty = { status: 200, body: { records: [], totalMinutes: 0 } };
        assert.deepEqual(await list(), empty, '拒绝后记录列表保持为空');
        await app.close();
        app = null;
        app = await start(file);
        assert.deepEqual(await list(), empty, '重启后仍没有无效记录');
        return;
      }

      assert.equal(first.status, 201, '创建记录成功');
      const record = first.body.record;
      assert.equal(first.body.replayed, false, '首次提交生成记录');
      assert.equal(record?.task, input.task.trim(), '记录标题去掉首尾空白');
      assert.equal(record?.minutes, input.minutes, '记录保存原分钟数');
      assert.ok(record.id, '记录包含可供重试对照的编号');
      const expectedList = { status: 200, body: { records: [record], totalMinutes: input.minutes } };
      const expectedReplay = { status: 200, body: { record, replayed: true } };
      if (item.kind === 'replay') {
        assert.deepEqual(await post(input), expectedReplay, '同键同内容返回原记录');
        const conflict = await post({ ...input, minutes: conflictingMinutes(input.minutes) });
        assert.equal(conflict.status, 409, '同键不同内容返回冲突');
        assert.equal(conflict.body.error?.code, 'KEY_CONFLICT', '冲突错误码');
      }

      assert.deepEqual(await list(), expectedList, '记录仅写入一次且时长一致');
      await app.close();
      app = null;
      app = await start(file);
      assert.deepEqual(await list(), expectedList, '重启后读取同一份磁盘记录');
      if (item.kind === 'replay') {
        assert.deepEqual(await post(input), expectedReplay, '重启后仍保留重试键');
        assert.deepEqual(await list(), expectedList, '重启后再次重试仍只保留一条记录');
      }
    } finally {
      try { await app?.close(); }
      finally { await rm(root, { recursive: true, force: true }); }
    }
  });
}
