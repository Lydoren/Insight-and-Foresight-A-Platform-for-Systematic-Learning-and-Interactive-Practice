// This factory has no imports so the same player can run in the offline HTML.
export function createQuizPlayer() {
  function readDecimal(input) {
    const match = String(input ?? '').trim().match(/^([+-]?)(?:(\d+)(?:\.(\d{0,8}))?|\.(\d{1,8}))$/u);
    if (!match) return null;
    const [, sign, whole = '0', digits, fraction = ''] = match;
    const scaled = Number(whole) * 100000000 + Number((digits ?? fraction).padEnd(8, '0'));
    if (scaled > 1000000000000000) return null;
    return sign === '-' ? -scaled : scaled;
  }

  function grade(question, rawAnswer) {
    const value = String(rawAnswer ?? '').trim();
    if (!value) return 'missing';
    if (question.kind === 'choice') {
      if (!/^[0-2]$/u.test(value)) return 'invalid';
      return Number(value) === question.correct ? 'correct' : 'incorrect';
    }
    const answer = readDecimal(value);
    if (answer === null) return 'invalid';
    return Math.abs(answer - readDecimal(question.answer)) <= readDecimal(question.tolerance) ? 'correct' : 'incorrect';
  }

  function createSession(questions) {
    const entries = questions.map(() => ({ answer: '', result: '' }));
    return {
      view: index => entries[index],
      get correct() { return entries.filter(entry => entry.result === 'correct').length; },
      save: (index, answer) => { entries[index].answer = answer; },
      submit: (index, answer) => {
        entries[index] = { answer, result: grade(questions[index], answer) };
        return entries[index].result;
      },
      retry: index => { entries[index] = { answer: '', result: '' }; },
    };
  }

  function mount(root, questions, { active = 0, progress } = {}) {
    const doc = root.ownerDocument;
    const session = createSession(questions);
    let index = active;
    let score;
    const outcomes = {
      missing: ['先填写或选择答案', '完成作答后再检查。'],
      invalid: ['答案格式无效', '请输入绝对值不超过 1000 万、最多 8 位小数的十进制数字。'],
      correct: ['回答正确'],
      incorrect: ['回答有误，可以重试', '试试换一个答案，也可以查看解析。'],
    };

    function element(tag, text, className) {
      const node = doc.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    }

    function button(text, action) {
      const actionButton = element('button', text, 'quiz-play-button quiz-play-' + action);
      actionButton.type = action === 'check' ? 'submit' : 'button';
      actionButton.dataset.quizPlay = action;
      return actionButton;
    }

    function updateScore() {
      score.textContent = '已答对 ' + session.correct + ' / ' + questions.length;
    }

    function render(focus = false) {
      const question = questions[index];
      const state = session.view(index);
      const prompt = element('h3', question.prompt, 'quiz-play-question');
      prompt.tabIndex = -1;
      const form = element('form', '', 'quiz-play-form');
      form.noValidate = true;
      const choices = element('fieldset', '', 'quiz-play-answers');
      choices.append(element('legend', question.kind === 'choice' ? '选择一项答案' : '输入数值答案'));
      const options = question.kind === 'choice' ? question.options : [''];
      for (const [optionIndex, option] of options.entries()) {
        const label = element('label', '', 'quiz-play-option');
        const answer = element('input');
        answer.name = 'quizAnswer';
        if (question.kind === 'choice') {
          answer.type = 'radio';
          answer.value = String(optionIndex);
          answer.checked = state.answer === answer.value;
          label.append(answer, element('span', String.fromCharCode(65 + optionIndex) + '. ' + option));
        } else {
          answer.type = 'text';
          answer.inputMode = 'decimal';
          answer.maxLength = 32;
          answer.value = state.answer;
          label.append(element('span', '你的答案'), answer);
        }
        choices.append(label);
      }

      const actions = element('div', '', 'quiz-play-actions');
      const retry = button('重试本题', 'retry');
      actions.append(button('检查答案', 'check'), retry);
      const feedback = element('div', '', 'quiz-play-feedback');
      feedback.dataset.quizResponse = '';
      feedback.setAttribute('role', 'status');
      feedback.setAttribute('aria-live', 'polite');
      const nav = element('div', '', 'quiz-play-nav');
      const previous = button('← 上一题', 'previous');
      const next = button('下一题 →', 'next');
      previous.disabled = index === 0;
      next.disabled = index === questions.length - 1;
      score = progress ?? element('output', '', 'quiz-play-score');
      score.dataset.quizScore = '';
      if (progress) nav.append(previous, next);
      else nav.append(previous, score, next);
      form.append(choices, actions, feedback);
      root.replaceChildren(prompt, form, nav);

      function display(result) {
        feedback.replaceChildren();
        feedback.dataset.result = result;
        if (!result) return;
        const [title, hint] = outcomes[result];
        feedback.append(element('strong', title));
        if (hint) feedback.append(element('p', hint));
        if (result === 'correct') feedback.append(element('p', question.explanation));
        if (result === 'incorrect') {
          const details = element('details');
          details.append(element('summary', '查看解析'), element('p', question.explanation));
          feedback.append(details);
        }
      }

      function currentAnswer() {
        return form.elements.namedItem('quizAnswer').value || '';
      }

      form.addEventListener('input', () => session.save(index, currentAnswer()));
      form.addEventListener('submit', event => {
        event.preventDefault();
        display(session.submit(index, currentAnswer()));
        updateScore();
      });
      retry.addEventListener('click', () => {
        session.retry(index);
        render();
        root.querySelector('input')?.focus();
      });
      previous.addEventListener('click', () => { index -= 1; render(true); });
      next.addEventListener('click', () => { index += 1; render(true); });
      display(state.result);
      updateScore();
      if (focus) prompt.focus();
    }

    render();
    return { show(next) { index = next; render(); } };
  }

  return { createSession, grade, readDecimal, mount };
}
