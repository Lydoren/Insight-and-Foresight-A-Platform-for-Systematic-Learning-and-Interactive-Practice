import { createQuizPlayer } from './quiz-player.js';

const { readDecimal, grade, createSession } = createQuizPlayer();
export const quizLimit = 12;

export const starterQuiz = [
  { kind: 'choice', prompt: '函数的返回值交给谁？',
    options: ['调用它的代码', '下一行注释', '变量的名称'], correct: 0,
    explanation: '函数的返回值交给调用它的代码。调用处可以把这个值存入变量，也可以继续计算。' },
  { kind: 'number', prompt: '学习用时为 4、6、6、8、0 分钟。只累计至少用时 6 分钟的记录，总共多少分钟？',
    answer: '20', tolerance: '0',
    explanation: '两条 6 分钟都达到阈值，再加上 8 分钟，共 20 分钟。' },
  { kind: 'choice', prompt: '表单输入为“  ”，检查整数答案前应当先做什么？',
    options: ['直接把它当作数字零', '去掉首尾空格并判断是否为空', '继续累计到下一项'], correct: 1,
    explanation: '先区分空输入和合法的 0，再尝试转换数字。' },
];

function cleanText(value, maximum) {
  return typeof value === 'string' ? value.trim().slice(0, maximum) : '';
}

export function checkedQuizQuestion(question) {
  const prompt = cleanText(question?.prompt, 220);
  const explanation = cleanText(question?.explanation, 420);
  if (!prompt || !explanation) throw new Error('请填写题干和答题解析。');
  if (question.kind === 'choice') {
    const options = Array.isArray(question.options) ? question.options.map(text => cleanText(text, 100)) : [];
    if (options.length !== 3 || options.some(text => !text) || new Set(options).size !== 3) {
      throw new Error('填入三条不同的选项。');
    }
    if (![0, 1, 2].includes(question.correct)) throw new Error('选择一项正确答案。');
    return { kind: 'choice', prompt, explanation, options, correct: question.correct };
  }
  if (question.kind !== 'number') throw new Error('请选择题型。');
  const answer = cleanText(question.answer, 32);
  const tolerance = cleanText(question.tolerance, 32);
  const margin = readDecimal(tolerance);
  if (readDecimal(answer) === null) throw new Error('标准答案须为绝对值不超过 1000 万、最多 8 位小数的十进制数字。');
  if (margin === null || margin < 0 || margin > readDecimal('1000000')) throw new Error('允许误差须为 0 至 100 万之间、最多 8 位小数的数字。');
  return { kind: 'number', prompt, explanation, answer, tolerance };
}

export function checkedQuizDeck(questions) {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > quizLimit) {
    throw new Error('题目数量应在 1 至 ' + quizLimit + ' 之间。');
  }
  return questions.map(checkedQuizQuestion);
}

const responseLabels = { missing: '未作答', correct: '正确', incorrect: '错误', invalid: '格式错误' };

export function verifyQuiz(questions, probe = null) {
  const deck = checkedQuizDeck(questions);
  const checks = deck.flatMap((question, index) => {
    const session = createSession(deck);
    const accepted = question.kind === 'choice' ? String(question.correct) : question.answer;
    const rejected = question.kind === 'choice' ? String((question.correct + 1) % 3) :
      readDecimal(question.answer) >= 0 ? '-10000000' : '10000000';
    const prefix = '第 ' + (index + 1) + ' 题 · ';
    const rows = [];
    const row = (label, passed) => rows.push({ label: prefix + label, passed });
    row('空答案', session.submit(index, '') === 'missing' && session.correct === 0);
    row('错误答案', session.submit(index, rejected) === 'incorrect' && session.correct === 0);
    row('正确答案', session.submit(index, accepted) === 'correct' && session.correct === 1);
    row('重复提交', session.submit(index, accepted) === 'correct' && session.correct === 1);
    session.retry(index);
    row('重试清空', !session.view(index).answer && !session.view(index).result && session.correct === 0);
    return rows;
  });

  if (probe && deck[probe.index] && Object.hasOwn(responseLabels, probe.expected)) {
    const question = deck[probe.index];
    const value = probe.answer.trim();
    const input = question.kind === 'choice' && /^[A-C]$/iu.test(value) ? String(value.toUpperCase().charCodeAt(0) - 65) : value;
    const actual = grade(question, input);
    checks.push({ label: '自定验收 · 第 ' + (probe.index + 1) + ' 题 · 预期' + responseLabels[probe.expected]
      + ' / 实际' + responseLabels[actual], passed: actual === probe.expected });
  }
  return checks;
}
