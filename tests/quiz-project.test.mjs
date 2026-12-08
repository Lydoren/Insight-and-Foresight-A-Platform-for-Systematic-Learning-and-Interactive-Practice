import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQuizPlayer } from '../src/tools/quiz-player.js';
import { checkedQuizDeck, checkedQuizQuestion, starterQuiz, verifyQuiz } from '../src/tools/quiz-project-model.js';
import { createOfflineQuiz } from '../src/tools/quiz-project-export.js';

const numeric = { kind:'number', prompt:'计量误差', answer:'0.4', tolerance:'0.1', explanation:'看允许误差。' };

test('数值判题按十进制边界比较，区分空值、零、格式和越界', () => {
  const { grade, readDecimal } = createQuizPlayer();
  assert.equal(grade(numeric, '0.3'), 'correct');
  assert.equal(grade(numeric, '.50'), 'correct');
  assert.equal(grade(numeric, '0.50000001'), 'incorrect');
  assert.equal(grade(numeric, ' '), 'missing');
  assert.equal(grade(numeric, '0x1'), 'invalid');
  assert.equal(grade(numeric, '0'), 'incorrect');
  assert.equal(grade({ ...numeric, answer:'0', tolerance:'0' }, '-0.000'), 'correct');
  assert.equal(readDecimal('10000000.00000001'), null);
  assert.throws(() => checkedQuizQuestion({ ...numeric, tolerance:'-0.1' }), /允许误差/u);
  assert.throws(() => checkedQuizDeck([]), /题目数量/u);
});

test('重复提交不加分，重试清空，自定验收能识别相反预期', () => {
  const { createSession } = createQuizPlayer();
  const run = createSession(starterQuiz);
  assert.equal(run.submit(0, '0'), 'correct');
  assert.equal(run.submit(0, '0'), 'correct');
  assert.equal(run.correct, 1);
  run.retry(0);
  assert.deepEqual(run.view(0), { answer:'', result:'' });
  assert.equal(run.correct, 0);
  const checks = verifyQuiz(starterQuiz, { index:0, expected:'correct', answer:'B' });
  assert.ok(checks.slice(0,-1).every(check => check.passed));
  assert.deepEqual(checks.at(-1), { label:'自定验收 · 第 1 题 · 预期正确 / 实际错误', passed:false });
});

test('离线 HTML 以安全文本内嵌用户题库', () => {
  const authored = { ...numeric, prompt:'字面 </script><b>标签</b>' };
  const html = createOfflineQuiz([authored]);
  const data = html.match(/id="quiz-data">([^<]*)<\/script>/u);
  assert.deepEqual(JSON.parse(data[1]), [checkedQuizQuestion(authored)]);
  assert.doesNotMatch(html, /<b>标签<\/b>/u);
  assert.doesNotMatch(html, /(?:src|href)="https?:\/\//u);
  assert.match(html, /default-src 'none'/u);
});
