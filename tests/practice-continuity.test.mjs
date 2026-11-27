import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.document = {
  querySelector: () => null,
  getElementById: () => ({ focus() {} }),
};
const { questions, state } = await import('../src/core/context.js');
const { currentQuestion, handlePracticeAction, practice, syncPracticeRoute } = await import('../src/pages/practice.js');
const { wrongHTML } = await import('../src/pages/account.js');

const action = (name, value) => handlePracticeAction(name,{dataset:{value}},()=>{});
const selected = value => new RegExp('data-value="' + value + '" aria-pressed="true"');

test('换题保留尚未提交的选项与提示，重做到该题时才清除草稿', () => {
  const question = questions[0];
  syncPracticeRoute('question',question.id);
  action('hint');
  action('answer-choice',question.answer);
  action('next-question');
  assert.notEqual(currentQuestion().id, question.id);
  assert.doesNotMatch(practice(), /class="pw-choice selected"/);
  assert.doesNotMatch(practice(), /class="pw-hints"/);
  action('previous-question');
  assert.equal(currentQuestion().id, question.id);
  assert.match(practice(), selected(question.answer));
  assert.match(practice(), /class="pw-hints"/);
  assert.equal(state.answers[question.id], undefined);

  action('check-answer');
  assert.equal(state.answers[question.id].correct,true);
  assert.equal(state.repairRecords?.[question.id],undefined);
  action('practice-redo');
  assert.doesNotMatch(practice(), /class="pw-choice selected"|class="pw-hints"|class="pw-feedback/);
});

test('答错入口记录原始选项，之后正确重练不覆盖修复来源', () => {
  const question = questions[1];
  const wrong = (question.answer + 1) % question.choices.length;
  syncPracticeRoute('question', question.id);
  action('answer-choice',wrong);
  action('check-answer');
  assert.equal(state.answers[question.id].correct,false);
  const previous = state.repairRecords[question.id];
  assert.equal(previous.sourceChoice,wrong);
  assert.ok(practice().includes('href="#/repair/' + question.id + '"'));
  assert.ok(wrongHTML().includes('href="#/repair/' + question.id + '"'));

  action('practice-redo');
  action('answer-choice',question.answer);
  action('check-answer');
  assert.equal(state.answers[question.id].correct,true);
  assert.deepEqual(state.repairRecords[question.id],previous);
  assert.ok(!practice().includes('href="#/repair/' + question.id + '"'));
  assert.ok(!wrongHTML().includes('href="#/repair/' + question.id + '"'));
  assert.ok(wrongHTML().includes('href="#/repair"'));
});
