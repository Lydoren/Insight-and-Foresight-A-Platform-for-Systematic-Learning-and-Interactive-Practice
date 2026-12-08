export const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function isRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function isIdentifier(value) {
  return typeof value === 'string' && value.trim().length > 0 && !UNSAFE_KEYS.has(value);
}

export function isLessonKey(value) {
  return isIdentifier(value) && /^[^/\s]+\/[^/\s]+$/u.test(value);
}

export function stringList(value, accepts = isIdentifier) {
  return Array.isArray(value) ? [...new Set(value.filter(accepts))] : [];
}

function isChoice(value) {
  return isIdentifier(value) || (typeof value === 'number' && Number.isFinite(value));
}

export function isTimestamp(value) {
  return (typeof value === 'number' && Number.isFinite(value) && value >= 0)
    || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/u.test(value)
      && Number.isFinite(Date.parse(value)));
}

export function readLearningProgress(value) {
  const progress = { completed: [], answers: {} };
  if (!isRecord(value) || (value.version !== undefined && value.version !== 1)) return progress;
  progress.completed = stringList(value.completed, isLessonKey);
  if (!isRecord(value.answers)) return progress;
  for (const [key, answer] of Object.entries(value.answers)) {
    if (!isIdentifier(key) || !isRecord(answer) || !isChoice(answer.choice)
      || typeof answer.correct !== 'boolean' || !isTimestamp(answer.at)) continue;
    progress.answers[key] = { choice: answer.choice, correct: answer.correct, at: answer.at };
  }
  return progress;
}

export function knowledgeStatus(state, questionConcepts, node) {
  if (Object.entries(state.answers).some(([id, answer]) => !answer.correct
    && questionConcepts.get(id) === node.id)) return 'review';
  return state.completed.includes(node.courseId+'/'+node.chapterId) ? 'done' : 'new';
}
