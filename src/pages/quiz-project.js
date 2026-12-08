import { icon, link } from '../components/ui.js';
import { createQuizPlayer } from '../tools/quiz-player.js';
import { checkedQuizDeck, checkedQuizQuestion, quizLimit, starterQuiz, verifyQuiz } from '../tools/quiz-project-model.js';
import { downloadQuiz } from '../tools/quiz-project-export.js';

const key = 'shiji:quiz-project:v1';
const sections = [['edit', '编写题目'], ['play', '试答预览'], ['release', '发布验收']];

export function quizProjectHero() {
  return '<div class="quiz-project-opening"><header class="quiz-project-hero">'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-quiz-hero-mobile.jpg">'
    + '<img src="assets/studio-quiz-hero.jpg" width="794" height="263" fetchpriority="high" alt="拾迹用黄铜对号检查单选和数值答题卡"></picture>'
    + '<div><h1>答题学习页</h1><p><span class="quiz-subtitle-wide">把自己写的题做成能试答、能交付的网页</span><span class="quiz-subtitle-compact">从写题到交付网页</span></p></div></header>'
    + '<nav class="quiz-project-nav" aria-label="答题项目工作区">' + sections.map(([id, title], index) =>
      '<button type="button" data-quiz-jump="' + id + '"' + (index === 0 ? ' aria-current="location"' : '') + '>' + title + '</button>').join('')
    + '</nav></div>';
}

function editor() {
  return '<section class="quiz-author" data-quiz-section="edit" aria-labelledby="quiz-edit-title"><h2 id="quiz-edit-title" tabindex="-1">'
    + icon('notes') + '编写题目</h2><form data-quiz-editor novalidate><div class="quiz-editor-bar">'
    + '<label>正在编辑<select data-quiz-picker></select></label><button type="button" data-quiz-add>添加题目</button></div>'
    + '<label>题型<select name="kind"><option value="choice">单选题</option><option value="number">数值题</option></select></label>'
    + '<label>题干<textarea name="prompt" rows="2" maxlength="220" placeholder="你想让学习者回答什么？"></textarea></label>'
    + '<fieldset class="quiz-choice-fields" data-quiz-choice><legend>选项与正确答案</legend>'
    + ['A', 'B', 'C'].map((label, index) =>
      '<div><label><span>' + label + '<span class="sr-only"> 选项</span></span><input type="text" name="option' + index
      + '" maxlength="100"></label><label class="quiz-correct-choice"><input type="radio" name="correct" value="' + index
      + '"><span>选 ' + label + ' 为正确</span></label></div>').join('')
    + '</fieldset><div class="quiz-number-fields" data-quiz-number hidden>'
    + '<label>标准答案<input type="text" name="answer" inputmode="decimal" maxlength="32"></label>'
    + '<label>允许误差<input type="text" name="tolerance" inputmode="decimal" maxlength="32" aria-describedby="quiz-tolerance-hint"></label>'
    + '<p id="quiz-tolerance-hint">误差填 0 时须与标准答案相等。最多 8 位小数。</p></div>'
    + '<label>答题解析<textarea name="explanation" rows="2" maxlength="420"></textarea></label>'
    + '<div class="quiz-editor-actions"><button class="quiz-primary" type="submit">保存题目</button>'
    + '<button type="button" data-quiz-discard hidden>恢复已保存</button><button type="button" data-quiz-remove>移除题目</button></div></form>'
    + '<p role="status" data-quiz-editor-status class="quiz-editor-status"></p></section>';
}

function releasePanel() {
  return '<section class="quiz-release" data-quiz-section="release" aria-labelledby="quiz-release-title">'
    + '<div class="quiz-release-head"><div><h2 id="quiz-release-title" tabindex="-1">' + icon('code') + '发布验收</h2>'
    + '<p>核对空答、错答、正确、重复提交和重试，再下载含有自己题目的离线网页。</p></div>'
    + '<div class="quiz-release-actions"><button type="button" data-quiz-check>' + icon('play') + '运行验收</button>'
    + '<button class="quiz-primary" type="button" data-quiz-download>' + icon('download') + '下载答题网页</button></div></div>'
    + '<details class="quiz-probe-details"><summary>写一条独立的验收用例</summary><div class="quiz-probe-grid">'
    + '<label>验收题目<select data-quiz-probe-question></select></label>'
    + '<label>试答输入<input type="text" data-quiz-probe-answer maxlength="32" placeholder="单选填 A、B、C，数值题填数字"></label>'
    + '<label>期望结果<select data-quiz-probe-expect><option value="">暂不添加</option><option value="correct">正确</option>'
    + '<option value="incorrect">错误</option><option value="missing">未作答</option><option value="invalid">格式错误</option></select></label></div></details>'
    + '<p class="quiz-release-status" data-quiz-release-status role="status"></p><ul class="quiz-release-results" data-quiz-results></ul>'
    + '<footer><span>题目保存在此浏览器。离线 HTML 包含题目与答案，适合自学练习。</span>'
    + link('#/project/learning-web', '返回项目工作簿 ' + icon('arrow'))
    + link('#/learn/cs-programming/programming-variables', '回到编程基础第一课 ' + icon('arrow'))
    + '</footer></section>';
}

export function quizProjectLayout() {
  return '<div class="quiz-project-stack"><div class="quiz-project-grid">' + editor()
    + '<section class="quiz-preview" data-quiz-section="play" aria-labelledby="quiz-preview-title"><h2 id="quiz-preview-title" tabindex="-1">'
    + icon('play') + '试答预览</h2><div data-quiz-player></div>'
    + '<p class="quiz-preview-note">使用 Tab、方向键和 Enter 也能完成作答与重试。</p></section>'
    + '</div>' + releasePanel() + '</div>';
}

function loadDeck() {
  try { return checkedQuizDeck(JSON.parse(localStorage.getItem(key))); }
  catch { return checkedQuizDeck(starterQuiz); }
}

export function mountQuizProject(root, signal) {
  const by = selector => root.querySelector(selector);
  const editor = by('[data-quiz-editor]');
  const picker = by('[data-quiz-picker]');
  const add = by('[data-quiz-add]');
  const discard = by('[data-quiz-discard]');
  const remove = by('[data-quiz-remove]');
  const playerRoot = by('[data-quiz-player]');
  const status = by('[data-quiz-editor-status]');
  const releaseStatus = by('[data-quiz-release-status]');
  const download = by('[data-quiz-download]');
  const prober = by('[data-quiz-probe-question]');
  const results = by('[data-quiz-results]');
  const field = name => editor.elements.namedItem(name);
  const deck = loadDeck();
  let index = 0;
  let dirty = false;
  let player;

  function questionOptions(select, selected) {
    select.replaceChildren(...deck.map((item, position) => new Option('题目 ' + (position + 1) + ' · ' + item.prompt, position)));
    select.value = String(Math.min(selected, deck.length - 1));
  }

  function updateFormat() {
    const choice = field('kind').value === 'choice';
    by('[data-quiz-choice]').hidden = !choice;
    by('[data-quiz-number]').hidden = choice;
  }

  function setDirty(value) {
    dirty = value;
    picker.disabled = dirty;
    add.disabled = dirty || deck.length >= quizLimit;
    remove.disabled = dirty || deck.length <= 1;
    discard.hidden = !dirty;
  }

  function displayQuestion(question, pending = false) {
    field('kind').value = question?.kind ?? 'choice';
    field('prompt').value = question?.prompt ?? '';
    field('explanation').value = question?.explanation ?? '';
    for (const radio of field('correct')) {
      radio.checked = question?.kind === 'choice' && question.correct === Number(radio.value);
    }
    for (let option = 0; option < 3; option += 1) {
      field('option' + option).value = question?.options?.[option] ?? '';
    }
    field('answer').value = question?.answer ?? '';
    field('tolerance').value = question?.tolerance ?? '0';
    updateFormat();
    setDirty(pending);
  }

  function save(message) {
    try {
      localStorage.setItem(key, JSON.stringify(deck));
      status.textContent = message;
    } catch {
      status.textContent = message + ' 当前浏览器无法保留题库，可以马上下载。';
    }
    results.replaceChildren();
    releaseStatus.textContent = '';
    questionOptions(picker, index);
    questionOptions(prober, Number(prober.value) || 0);
    player = createQuizPlayer().mount(playerRoot, deck, { active: index });
  }

  questionOptions(picker, index);
  questionOptions(prober, index);
  displayQuestion(deck[index]);
  player = createQuizPlayer().mount(playerRoot, deck, { active: index });

  editor.addEventListener('input', event => {
    if (event.target === picker) return;
    if (event.target === field('kind')) updateFormat();
    if (!dirty) {
      setDirty(true);
      status.textContent = '保存后，修改才会进入预览和下载。';
    }
  }, { signal });

  picker.addEventListener('change', () => {
    index = Number(picker.value);
    displayQuestion(deck[index]);
    player.show(index);
    status.textContent = '';
  }, { signal });

  add.addEventListener('click', () => {
    index = deck.length;
    picker.add(new Option('未保存的新题', index, true, true));
    displayQuestion(null, true);
    status.textContent = '正在编写新题。';
    field('prompt').focus();
  }, { signal });

  discard.addEventListener('click', () => {
    index = Math.min(index, deck.length - 1);
    questionOptions(picker, index);
    displayQuestion(deck[index]);
    player.show(index);
    status.textContent = '已恢复题目。';
    field('prompt').focus();
  }, { signal });

  remove.addEventListener('click', () => {
    deck.splice(index, 1);
    index = Math.min(index, deck.length - 1);
    displayQuestion(deck[index]);
    save('已移除该题。');
    picker.focus();
  }, { signal });

  editor.addEventListener('submit', event => {
    event.preventDefault();
    let question;
    try {
      question = checkedQuizQuestion({
        kind: field('kind').value, prompt: field('prompt').value, explanation: field('explanation').value,
        options: [0, 1, 2].map(option => field('option' + option).value),
        correct: field('correct').value === '' ? null : Number(field('correct').value),
        answer: field('answer').value, tolerance: field('tolerance').value,
      });
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    deck[index] = question;
    displayQuestion(question);
    save('题目已保存，可在预览中试答。');
  }, { signal });

  root.addEventListener('click', event => {
    const jump = event.target.closest('[data-quiz-jump]');
    if (!jump) return;
    const target = by('[data-quiz-section="' + jump.dataset.quizJump + '"] h2');
    for (const button of root.querySelectorAll('[data-quiz-jump]')) button.removeAttribute('aria-current');
    jump.setAttribute('aria-current', 'location');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }, { signal });

  by('[data-quiz-check]').addEventListener('click', () => {
    if (dirty) {
      releaseStatus.textContent = '请先保存正在编写的题目。';
      return;
    }
    const expected = by('[data-quiz-probe-expect]').value;
    const probe = expected ? { index: Number(prober.value), expected, answer: by('[data-quiz-probe-answer]').value } : null;
    const checks = verifyQuiz(deck, probe);
    const doc = root.ownerDocument;
    results.replaceChildren(...checks.map(check => {
      const item = doc.createElement('li');
      item.textContent = (check.passed ? '通过 · ' : '需修正 · ') + check.label;
      item.dataset.passed = String(check.passed);
      return item;
    }));
    const count = checks.filter(check => check.passed).length;
    releaseStatus.textContent = count + ' / ' + checks.length + ' 项验收通过。';
  }, { signal });

  download.addEventListener('click', async () => {
    if (dirty) {
      releaseStatus.textContent = '请先保存正在编写的题目。';
      return;
    }
    download.disabled = true;
    releaseStatus.textContent = '正在生成离线答题页…';
    try {
      await downloadQuiz(checkedQuizDeck(deck));
      if (!signal?.aborted) releaseStatus.textContent = '文件已交给浏览器下载。打开 HTML 即可试答。';
    } catch {
      if (!signal?.aborted) releaseStatus.textContent = '生成网页失败，请重新加载页面后再试。';
    } finally {
      if (!signal?.aborted) download.disabled = false;
    }
  }, { signal });
}
