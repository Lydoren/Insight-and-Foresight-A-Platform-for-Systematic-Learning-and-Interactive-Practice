export const assessmentLimit = 12;

// Select one question per chapter before reusing a chapter. Alternate courses
// in the chosen scope so a long first course cannot fill the whole test.
export function assessmentQuestions(questions, limit = assessmentLimit) {
  const byCourse = new Map();
  for (const question of questions) {
    if (!byCourse.has(question.courseId)) byCourse.set(question.courseId, new Map());
    const chapters = byCourse.get(question.courseId);
    if (!chapters.has(question.chapterId)) chapters.set(question.chapterId, []);
    chapters.get(question.chapterId).push(question);
  }
  const queues = [...byCourse.values()].map(chapterMap => {
    const groups = [...chapterMap.values()];
    return groups.map(items => items[0])
      .concat(groups.flatMap(items => items.slice(1)));
  });
  const selected = [];
  for (let index = 0; selected.length < limit; index++) {
    const next = queues.flatMap(queue => queue[index] ? [queue[index]] : []);
    if (!next.length) break;
    selected.push(...next.slice(0, limit - selected.length));
  }
  return selected;
}

export function createAssessment(candidates) {
  return { ids: assessmentQuestions(candidates).map(question => question.id), choices: {}, submitted: false };
}

export function chooseAssessmentAnswer(assessment, question, value) {
  if (assessment.submitted || !assessment.ids.includes(question.id)
    || !Number.isInteger(value) || value < 0 || value >= question.choices.length) return false;
  assessment.choices[question.id] = value;
  return true;
}

export function assessmentResults(assessment, questionsById) {
  const items = assessment.ids.map(id => {
    const question = questionsById.get(id);
    const choice = assessment.choices[id];
    const answered = Number.isInteger(choice) && choice >= 0 && choice < question.choices.length;
    return { question, choice, answered, correct: answered && choice === question.answer };
  });
  const answered = items.filter(item => item.answered).length;
  return { items, answered, total: items.length, correct: items.filter(item => item.correct).length };
}
