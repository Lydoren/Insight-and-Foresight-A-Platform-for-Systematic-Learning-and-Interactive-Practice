import { esc, icon, link } from '../components/ui.js';
import {
  addTypingResult, firstTypingMismatch, measureTyping, nextTypingDrill, typingDrills,
  typingKeyGuidance, typingKeyRows,
} from '../tools/computer-studio.js';

const followups = [
  ['file', '终端找文件', '#/experiments/terminalFiles/from/n-cs-computer-use-terminal', 'data-studio-terminal'],
  ['play', '推演第一段程序', '#/experiments/studyMinutes/from/k-programming-control', 'data-studio-first-program'],
  ['code', '编写函数', '#/code/study-minutes', 'data-studio-first-code'],
];
const examples = {
  'home-keys': ['F  →  左手食指\nJ  →  右手食指', '先摸到 F、J 键上的凸点，练习把手指放回基准键。'],
  'english-line': ['Save the file, then run it.', '仔细核对逗号后的空格、句末的点和第一个大写字母。'],
  'file-names': ['study.json      → JSON 数据\nstudy.json.txt  → 文本文档\n data/study.json → data 里的 JSON 数据', '完整后缀是最后一个点之后的部分。斜杠把目录与文件名分开。'],
  punctuation: ['const items = ["read"];\nif (items.length > 0) {\n  console.log(items[0]);\n}', '方括号表示列表或下标，圆括号传入参数，花括号圈出代码块。'],
  'terminal-command': ['cd "lesson files"\ncat data/study.json\n[15, 0, 25]', '在终端实验中实际运行两条命令，看看 JSON 文件里的三个数字。'],
  javascript: ['const tasks = ["read", "build"];\nconsole.log(tasks.length);\n输出 2', '数组保存两项任务。length 读取项目数，添加第三项后会得到 3。'],
};

const keyboardLabels = { Enter: '换行', ShiftLeft: 'Shift', ShiftRight: 'Shift', Space: '空格' };
const touchKeys = [
  ['[', '左方括号'], [']', '右方括号'], ['{', '左花括号'], ['}', '右花括号'],
  ['(', '左圆括号'], [')', '右圆括号'], ['"', '双引号'], ['/', '正斜杠'],
  ['.', '点'], [',', '逗号'], [';', '分号'], ['=', '等号'],
  ['space', '空格'], ['enter', '换行'], ['delete', '退格'],
];
const specialText = { ' ': '空格', '\n': '换行', '\t': '制表符' };

function milestoneNavigation() {
  return '<nav class="project-frame-nav ty-milestones" aria-label="第一程练习导航">'
    + '<button type="button" data-studio-start aria-controls="studio-typing-input">' + icon('table') + '打字练习</button>'
    + followups.map(([glyph, label, href, marker]) =>
      '<a href="' + href + '" ' + marker + '>' + icon(glyph) + label + '</a>').join('') + '</nav>';
}

function drillMenu(state) {
  const active = nextTypingDrill(state);
  return '<nav class="ty-directory" aria-labelledby="ty-directory-title"><div class="ty-directory-header">'
    + '<h2 id="ty-directory-title">' + icon('layers') + '练习顺序</h2>'
    + '<label class="ty-mobile-select"><span class="sr-only">选择打字练习</span><select data-ty-drill-select>'
    + typingDrills.map(({ id, title }) => '<option value="' + id + '"' + (id === active ? ' selected' : '') + '>' + esc(title) + '</option>').join('')
    + '</select></label></div><div class="ty-progress"><span data-ty-progress-label></span>'
    + '<progress value="0" max="' + typingDrills.length + '" aria-label="打字已掌握的练习数"></progress></div>'
    + '<ol data-studio-drills>' + typingDrills.map(({ id, title }) => '<li><button type="button" data-studio-drill="' + id
      + '" aria-pressed="' + (id === active) + '">' + esc(title) + '<span data-ty-best></span></button></li>').join('')
    + '</ol></nav>';
}

function physicalKeyboard() {
  return '<div class="ty-keyboard" aria-hidden="true" data-studio-keyboard>'
    + typingKeyRows.map(row => '<div class="ty-key-row">' + row.map(key => '<kbd data-studio-key="' + esc(key) + '"'
      + (key === 'f' || key === 'j' ? ' class="ty-home-key"' : '') + '>'
      + esc(keyboardLabels[key] ?? key.toUpperCase()) + '</kbd>').join('') + '</div>').join('') + '</div>';
}

function training() {
  return '<section class="ty-training" aria-labelledby="studio-drill-title"><header><h2>'
    + icon('table') + '<span id="studio-drill-title"></span></h2></header><div class="ty-training-body">'
    + '<p class="ty-tip" data-studio-tip></p><pre class="ty-prompt" data-studio-target role="group"></pre>'
    + '<label class="ty-input-label" for="studio-typing-input">你的输入</label>'
    + '<textarea rows="2" id="studio-typing-input" data-studio-typing-input placeholder="照上面的内容输入"'
    + ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"'
    + ' aria-describedby="studio-typing-keyhint studio-typing-message"></textarea>'
    + '<dl class="ty-metrics">'
    + [['正确率','accuracy','—'],['已输入','count','—'],['用时','elapsed','0:00'],['正确字/分','pace','—']].map(([label,key,value]) =>
      '<div><dt>' + label + '</dt><dd data-studio-' + key + '>' + value + '</dd></div>').join('') + '</dl>'
    + '<div class="ty-actions"><button type="button" data-ty-fix disabled>' + icon('target') + '修正错字</button>'
    + '<button type="button" data-studio-reset>' + icon('refresh') + '重新练习</button>'
    + '<button type="button" data-ty-keep hidden>' + icon('save') + '记录本轮</button>'
    + '<button type="button" class="project-action" data-studio-next><span data-studio-next-label>下一练</span>' + icon('arrow') + '</button></div>'
    + '<p id="studio-typing-message" class="ty-status" data-studio-typing-message role="status"></p>'
    + physicalKeyboard() + '</div></section>';
}

function feedback() {
  return '<aside class="ty-feedback" aria-labelledby="ty-feedback-title"><h2 id="ty-feedback-title">'
    + icon('target') + '键位与错字</h2><p id="studio-typing-keyhint" class="ty-keyhint" data-studio-keyhint></p>'
    + '<dl data-ty-error hidden><div><dt>应输入</dt><dd data-ty-expected></dd></div>'
    + '<div><dt>实际输入</dt><dd data-ty-actual></dd></div></dl>'
    + '<img src="assets/studio-typing-ready.webp" width="309" height="272" alt="" data-ty-mascot>'
    + '<details><summary>这段字符怎么用</summary><pre data-studio-observation></pre>'
    + '<p data-studio-context></p></details>'
    + link('#/computer/path/first-record-import', '从文件导入记录 ' + icon('arrow'), 'ty-follow-records') + '</aside>';
}

function symbolTray() {
  return '<details class="ty-symbols"><summary>' + icon('code') + '常用符号</summary><div>'
    + touchKeys.map(([key, label]) => '<button type="button" data-ty-touch="' + esc(key) + '" aria-label="' + esc(label) + '">'
      + esc(key.length === 1 ? key : label) + '</button>').join('')
    + '</div></details>';
}

export function typingStudioPage(state) {
  return '<div class="page computer-studio project-frame ty-workshop" data-computer-studio="typing">'
    + '<header class="project-frame-hero ty-hero"><picture><source media="(max-width:680px)" srcset="assets/studio-first-typing-mobile.webp">'
    + '<img src="assets/studio-first-typing.webp" width="801" height="291" alt="" fetchpriority="high"></picture>'
    + '<div><h1>打字训练</h1><p>从找准键位，到输入第一段程序。</p>'
    + '<button type="button" class="project-action ty-start" data-studio-start aria-controls="studio-typing-input">'
    + '<span data-studio-start-label>开始输入</span>' + icon('arrow') + '</button></div></header>'
    + milestoneNavigation() + '<div class="ty-layout">' + drillMenu(state) + training() + symbolTray() + feedback() + '</div></div>';
}

function describeCharacter(character) {
  return specialText[character] ?? (character || '无');
}

export function mountTypingStudio(root, initial, { signal, saveState }) {
  const by = selector => root.querySelector(selector);
  const input = by('[data-studio-typing-input]');
  const target = by('[data-studio-target]');
  const status = by('[data-studio-typing-message]');
  const startLabel = by('[data-studio-start-label]');
  const nextLabel = by('[data-studio-next-label]');
  const hint = by('[data-studio-keyhint]');
  const fix = by('[data-ty-fix]');
  const keep = by('[data-ty-keep]');
  const selector = by('[data-ty-drill-select]');
  const mascot = by('[data-ty-mascot]');
  const keys = [...root.querySelectorAll('[data-studio-key]')];
  const choices = [...root.querySelectorAll('[data-studio-drill]')];
  const touchButtons = [...root.querySelectorAll('[data-ty-touch]')];
  let state = initial;
  let current = nextTypingDrill(state);
  let start = null;
  let timer = null;
  let locked = false;
  let composing = false;
  let characters = [];

  const set = (selector, value) => { by(selector).textContent = value; };
  const active = () => typingDrills.find(drill => drill.id === current);
  const elapsedTime = () => start === null ? 0 : performance.now() - start;

  function paintTimer(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    set('[data-studio-elapsed]', Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'));
  }

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function focusInput(scroll = true) {
    input.focus({preventScroll:true});
    if (scroll) {
      const { top, bottom } = input.getBoundingClientRect();
      if (top < 110 || bottom > window.innerHeight) input.scrollIntoView({block:'center'});
    }
  }

  function updateMenu() {
    selector.value = current;
    let completed = 0;
    for (const button of choices) {
      const id = button.dataset.studioDrill;
      const record = state.typing[id];
      const mastered = (record?.best ?? 0) >= 95;
      completed += Number(mastered);
      button.setAttribute('aria-pressed', String(id === current));
      button.toggleAttribute('data-ty-mastered', mastered);
      button.querySelector('[data-ty-best]').textContent = record ? record.best + '%' : '';
    }
    set('[data-ty-progress-label]', '已掌握 ' + completed + ' / ' + typingDrills.length);
    by('.ty-progress progress').value = completed;
  }

  function renderFeedback(stats) {
    const expected = [...active().target];
    const entered = [...input.value];
    const error = firstTypingMismatch(active().target, input.value);
    const mark = error?.index ?? entered.length;
    const guidance = typingKeyGuidance(expected[mark]);
    set('[data-studio-accuracy]', stats.accuracy === null ? '—' : stats.accuracy + '%');
    set('[data-studio-count]', stats.entered + ' / ' + stats.total);
    set('[data-studio-pace]', stats.pace ?? '—');

    for (const [index, span] of characters.entries()) {
      span.toggleAttribute('data-ty-good', index < entered.length && entered[index] === expected[index]);
      span.toggleAttribute('data-ty-wrong', index < entered.length && entered[index] !== expected[index]);
      span.toggleAttribute('data-ty-current', index === mark && !locked);
    }
    for (const key of keys) {
      key.toggleAttribute('data-typing-next', !locked && key.dataset.studioKey === guidance?.key);
      key.toggleAttribute('data-typing-shift', !locked && key.dataset.studioKey === guidance?.modifier);
    }

    const prefix = error ? '第 ' + (error.index + 1) + ' 字 · ' : '下一键 · ';
    const shift = guidance?.modifier === 'ShiftLeft' ? '左 Shift + ' : guidance?.modifier === 'ShiftRight' ? '右 Shift + ' : '';
    hint.textContent = locked ? '本轮已记录' : guidance ? prefix + shift + guidance.label + ' · ' + guidance.finger : '';
    fix.disabled = locked || !error;
    keep.hidden = locked || !stats.complete || !error;
    by('[data-ty-error]').hidden = !error;
    if (error) {
      set('[data-ty-expected]', describeCharacter(error.expected));
      set('[data-ty-actual]', describeCharacter(error.actual));
    }
    const image = locked && !error ? 'passed' : error ? 'correct' : 'ready';
    if (mascot.dataset.pose !== image) {
      mascot.dataset.pose = image;
      mascot.src = 'assets/studio-typing-' + image + '.webp';
    }
    for (const button of touchButtons) button.disabled = locked;
    return error;
  }

  function switchDrill(id, focus = true) {
    if (!typingDrills.some(drill => drill.id === id)) return;
    current = id;
    stopTimer();
    start = null;
    locked = composing = false;
    input.readOnly = false;
    input.value = '';
    const { target: prompt, instruction, title } = active();
    input.maxLength = prompt.length;
    set('#studio-drill-title', title);
    set('[data-studio-tip]', instruction);
    set('[data-studio-observation]', examples[id][0]);
    set('[data-studio-context]', examples[id][1]);
    status.textContent = '';
    startLabel.textContent = '开始输入';
    nextLabel.textContent = id === typingDrills.at(-1).id ? '再练一次' : '下一练';
    const fragment = root.ownerDocument.createDocumentFragment();
    target.setAttribute('aria-label', '要输入的内容 ' + prompt);
    characters = [...prompt].map(char => {
      const span = root.ownerDocument.createElement('span');
      span.textContent = char === '\n' ? '↵' : char;
      span.setAttribute('aria-hidden', 'true');
      fragment.append(span);
      if (char === '\n') fragment.append(root.ownerDocument.createElement('br'));
      return span;
    });
    target.replaceChildren(fragment);
    updateMenu();
    paintTimer(0);
    renderFeedback(measureTyping(prompt, '', 0));
    if (focus) focusInput();
  }

  function recordRound(stats, elapsed) {
    locked = true;
    stopTimer();
    paintTimer(elapsed);
    input.readOnly = true;
    startLabel.textContent = '再次练习';
    state = addTypingResult(state, current, stats);
    const saved = saveState(state);
    status.textContent = '本轮正确率 ' + stats.accuracy + '%。'
      + (stats.accuracy < 95 ? '可以再练一次。'
        : current === typingDrills.at(-1).id ? '去推演第一段程序，或直接编写函数。' : '可以进入下一练。')
      + (saved ? '' : '浏览器未能保存本轮记录。');
    updateMenu();
    renderFeedback(stats);
  }

  function settleInput(event) {
    if (locked || composing || event?.isComposing) return;
    if (input.value && start === null) {
      start = performance.now();
      timer = setInterval(() => paintTimer(elapsedTime()), 250);
    }
    const elapsed = elapsedTime();
    const stats = measureTyping(active().target, input.value, elapsed);
    const error = renderFeedback(stats);
    const correction = error ? '第 ' + (error.index + 1) + ' 字应输入「' + describeCharacter(error.expected)
      + '」，实际输入「' + describeCharacter(error.actual) + '」。' : '';
    const message = correction + (stats.complete && error ? '可修正后完成，也可记录当前成绩。' : '');
    if (status.textContent !== message) status.textContent = message;
    if (stats.complete && !error) recordRound(stats, elapsed);
  }

  function tapSymbol(raw) {
    if (locked || composing) return;
    const insertion = raw === 'space' ? ' ' : raw === 'enter' ? '\n' : raw === 'delete' ? '' : raw;
    let start = input.selectionStart;
    const end = input.selectionEnd;
    if (raw === 'delete' && start === end) start -= [...input.value.slice(0, start)].at(-1)?.length ?? 0;
    if (input.value.length - (end - start) + insertion.length > input.maxLength) return;
    input.setRangeText(insertion, start, end, 'end');
    focusInput(false);
    settleInput();
  }

  root.addEventListener('click', event => {
    const choice = event.target.closest('[data-studio-drill]');
    const key = event.target.closest('[data-ty-touch]');
    if (choice) switchDrill(choice.dataset.studioDrill);
    else if (key) tapSymbol(key.dataset.tyTouch);
    else if (event.target.closest('[data-ty-fix]') && !locked) {
      const error = firstTypingMismatch(active().target, input.value);
      if (error) {
        focusInput();
        input.setSelectionRange(error.start,error.end);
      }
    } else if (event.target.closest('[data-ty-keep]') && !locked) {
      const elapsed = elapsedTime();
      const result = measureTyping(active().target,input.value,elapsed);
      if (result.complete) recordRound(result,elapsed);
    } else if (event.target.closest('[data-studio-start]')) {
      if (locked) switchDrill(current);
      else focusInput();
    } else if (event.target.closest('[data-studio-reset]')) switchDrill(current);
    else if (event.target.closest('[data-studio-next]')) {
      switchDrill(typingDrills[typingDrills.indexOf(active()) + 1]?.id ?? current);
    }
  }, {signal});

  selector.addEventListener('change', () => switchDrill(selector.value, false), {signal});
  input.addEventListener('compositionstart', () => { composing = true; }, {signal});
  input.addEventListener('compositionend', () => { composing = false; settleInput(); }, {signal});
  input.addEventListener('input', settleInput, {signal});
  const blockPaste = event => {
    event.preventDefault();
    status.textContent = '这项练习需要逐字输入，手机上可以使用常用符号面板。';
  };
  input.addEventListener('paste', blockPaste, {signal});
  input.addEventListener('drop', blockPaste, {signal});
  signal.addEventListener('abort', stopTimer, {once:true});
  switchDrill(current, false);
}
