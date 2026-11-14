import test from 'node:test';
import assert from 'node:assert/strict';
import { assessmentQuestions, createAssessment, chooseAssessmentAnswer, assessmentResults } from '../src/tools/practice-session.js';

const fixture = (courseId, chapterId, id, answer = 0) => ({
  courseId, chapterId, id, answer, choices: ['甲', '乙'],
});

test('阶段检测交替各课程，先覆盖不同章节，再取同章其他题', () => {
  const questions = [fixture('a', 'a1', 'a1-first'), fixture('a', 'a1', 'a1-second'),
    fixture('a', 'a2', 'a2-first'), fixture('b', 'b1', 'b1-first'),
    fixture('b', 'b1', 'b1-second'), fixture('b', 'b2', 'b2-first')];
  assert.deepEqual(assessmentQuestions(questions, 4).map(item => item.id),
    ['a1-first', 'b1-first', 'a2-first', 'b2-first']);
  assert.equal(assessmentQuestions(questions).length, 6);
  assert.equal(assessmentQuestions([]).length, 0);
});

test('阶段检测记录固定，草稿可修改，交卷后只读', () => {
  const first = fixture('a', 'a1', 'a1'), second = fixture('b', 'b1', 'b1', 1);
  const questions = [first, second];
  const byId = new Map(questions.map(question => [question.id, question]));
  const session = createAssessment(questions);
  assert.deepEqual(session.ids, ['a1', 'b1']);
  questions.reverse();
  assert.equal(chooseAssessmentAnswer(session, first, 1), true);
  assert.equal(chooseAssessmentAnswer(session, first, 0), true);
  assert.equal(chooseAssessmentAnswer(session, second, 2), false);
  assert.equal(chooseAssessmentAnswer(session, fixture('c', 'c1', 'c1'), 0), false);
  assert.equal(assessmentResults(session, byId).answered, 1);
  assert.equal(chooseAssessmentAnswer(session, second, 0), true);
  session.submitted = true;
  assert.equal(chooseAssessmentAnswer(session, second, 1), false);
  assert.equal(assessmentResults(session, byId).correct, 1);
});
