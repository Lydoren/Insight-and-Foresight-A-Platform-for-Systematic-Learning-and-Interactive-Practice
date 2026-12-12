import { esc, icon } from '../components/ui.js';
import {
  addTypingResult, firstTypingMismatch, measureTyping, nextTypingDrill, typingDrillGroups, typingDrills,
  typingKeyGuidance, typingKeyRows, typingReviewDrill,
} from '../tools/computer-studio.js';
import { markTypedProgram } from '../tools/typed-program.js';

const followups = [
  ['file', '终端找文件', '#/experiments/terminalFiles/from/n-cs-computer-use-terminal', 'data-studio-terminal'],
  ['play', '推演程序', '#/experiments/studyMinutes/from/k-programming-control', 'data-studio-first-program'],
  ['code', '编写函数', '#/code/study-minutes', 'data-studio-first-code'],
];
const keyboardLabels = { Enter:'Enter', ShiftLeft:'Shift', ShiftRight:'Shift', Space:'空格' };
const touchKeys = [
  ['[', '左方括号'], [']', '右方括号'], ['{', '左花括号'], ['}', '右花括号'],
  ['(', '左圆括号'], [')', '右圆括号'], ['"', '双引号'], ['/', '正斜杠'],
  ['.', '点'], [',', '逗号'], [';', '分号'], ['=', '等号'], ['+', '加号'],
  ['space', '空格'], ['indent', '缩进两格'], ['enter', '换行'], ['delete', '退格'],
];
const specialText = { ' ': '空格', '\n': '换行', '\t': '制表符' };
const drillById = new Map(typingDrills.map(drill => [drill.id, drill]));
const keyboardIcon = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 18" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round">'
  + '<rect x="1" y="1" width="22" height="16" rx="3"/><path d="M5 5h.1m3.4 0h.1M12 5h.1m3.4 0h.1M19 5h.1M5 9h.1m3.4 0h.1M12 9h.1m3.4 0h.1M19 9h.1M8 13h8"/></svg>';

function milestones() {
  return '<nav class="ty-milestones" aria-label="从键盘到程序">'
    + '<button type="button" data-studio-start aria-controls="studio-typing-input">' + keyboardIcon + '键盘练习</button>'
    + followups.map(([glyph, label, href, marker]) =>
      '<a href="' + href + '" ' + marker + '>' + icon(glyph) + label + '</a>').join('') + '</nav>';
}

function drillMenu(active) {
  return '<nav class="ty-directory" aria-label="按阶段选择练习">'
    + '<div class="ty-progress"><strong data-ty-progress-label></strong>'
    + '<progress value="0" max="' + typingDrills.length + '" aria-label="已掌握的练习数"></progress></div>'
    + '<div data-studio-drills>' + typingDrillGroups.map(({id,title,drills},index) =>
      '<details data-ty-group="' + id + '"' + (id === active.group ? ' open' : '') + '><summary><b>' + (index+1) + '</b>'
      + title + '<span data-ty-done></span></summary><ol>' + drills.map(({id,title},i) =>
        '<li><button type="button" data-studio-drill="' + id + '" aria-pressed="' + (active.id === id) + '">'
        + '<b>' + (i+1) + '</b>' + esc(title) + '<span data-ty-best></span></button></li>').join('') + '</ol></details>'
    ).join('') + '</div></nav>';
}

function drillPicker(active) {
  return '<label class="ty-picker">选择练习<span aria-hidden="true">⌄</span><select aria-label="选择练习" data-ty-drill-select>'
    + typingDrillGroups.map(({title,drills}) => '<optgroup label="' + title + '">'
      + drills.map(drill => '<option value="' + drill.id + '"' + (active === drill ? ' selected' : '') + '>'
        + esc(drill.title) + '</option>').join('') + '</optgroup>').join('') + '</select></label>';
}

function physicalKeyboard() {
  return '<div class="ty-keyboard" aria-hidden="true" data-studio-keyboard>'
    + typingKeyRows.map(row => '<div class="ty-key-row">' + row.map(key => '<kbd data-studio-key="' + esc(key) + '"'
      + (key === 'f' || key === 'j' ? ' class="ty-home-key"' : '') + '>'
      + esc(keyboardLabels[key] ?? key.toUpperCase()) + '</kbd>').join('') + '</div>').join('') + '</div>';
}

function training(active) {
  return '<section class="ty-training" aria-labelledby="studio-drill-title">'
    + '<header><h2>' + keyboardIcon + '<span id="studio-drill-title">' + esc(active.title) + '</span></h2>'
    + drillPicker(active) + '</header>'
    + '<p class="ty-tip" data-studio-tip></p><pre class="ty-prompt" data-studio-target role="group"></pre>'
    + '<textarea id="studio-typing-input" data-studio-typing-input placeholder="照上面的内容输入" aria-label="你的输入"'
    + ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"'
    + ' aria-describedby="studio-typing-keyhint studio-typing-message"></textarea>'
    + '<dl class="ty-metrics">'
    + [['正确率','accuracy','—','check'],['已输入','count','—','table'],['用时','elapsed','0:00','clock'],['正确字/分','pace','—','chart']]
      .map(([label,key,value,glyph]) => '<div><dt>' + icon(glyph) + label + '</dt><dd data-studio-' + key + '>' + value + '</dd></div>').join('') + '</dl>'
    + '<p id="studio-typing-message" class="ty-status" data-studio-typing-message role="status"></p>'
    + '<div class="ty-coach"><img src="assets/studio-typing-ready.webp?v=2" width="220" height="220" alt="" data-ty-mascot>'
    + '<div id="studio-typing-keyhint" data-studio-keyhint><strong data-ty-guide></strong><kbd data-ty-key></kbd>'
    + '<span data-ty-finger></span></div><dl data-ty-error hidden><div><dt>应输入</dt><dd data-ty-expected></dd></div>'
    + '<div><dt>实际输入</dt><dd data-ty-actual></dd></div></dl></div>'
    + physicalKeyboard()
    + '<div class="ty-actions"><button type="button" data-studio-next><span data-studio-next-label>下一练</span>' + icon('arrow') + '</button>'
    + '<button type="button" data-studio-reset>' + icon('refresh') + '重练</button>'
    + '<button type="button" data-ty-fix disabled>' + icon('target') + '修正错字</button>'
    + '<button type="button" data-ty-keep hidden>' + icon('save') + '记录本轮</button>'
    + '<button type="button" data-ty-review hidden></button>'
    + '<button type="button" data-ty-import hidden>' + icon('code') + '带到代码区运行</button></div>'
    + '<details class="ty-symbols"><summary>' + icon('code') + '输入常用符号</summary><div>'
    + touchKeys.map(([key, label]) => '<button type="button" data-ty-touch="' + esc(key) + '" aria-label="' + esc(label) + '">'
      + esc(key.length === 1 ? key : label) + '</button>').join('') + '</div></details>'
    + '<section class="ty-explain"><h3>' + icon('book') + '这些字符怎么用</h3><pre data-studio-observation></pre>'
    + '<p data-studio-context></p><a data-ty-connection></a></section></section>';
}

export const hasTypingDrill = id => drillById.has(id);

export function typingStudioPage(state, requested) {
  const active = drillById.get(requested) || drillById.get(nextTypingDrill(state));
  return '<div class="page ty-workshop" data-computer-studio="typing" data-ty-initial="' + active.id + '" data-shiji="typing">'
    + '<header class="ty-hero"><div><h1>键盘练习</h1><p>从找准键位，到敲出第一段程序</p></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/studio-first-typing-mobile.webp?v=2">'
    + '<img src="assets/studio-first-typing.webp?v=2" width="510" height="510" alt="拾迹正在敲键盘" fetchpriority="high"></picture></header>'
    + milestones() + '<div class="ty-layout">' + drillMenu(active) + training(active) + '</div></div>';
}

function describeCharacter(character) {
  return specialText[character] ?? (character || '无');
}

export function mountTypingStudio(root, initial, { signal, saveState }) {
  const by = selector => root.querySelector(selector);
  const input = by('[data-studio-typing-input]');
  const target = by('[data-studio-target]');
  const status = by('[data-studio-typing-message]');
  const nextLabel = by('[data-studio-next-label]');
  const reviewButton = by('[data-ty-review]');
  const transfer = by('[data-ty-import]');
  const fix = by('[data-ty-fix]');
  const keep = by('[data-ty-keep]');
  const selector = by('[data-ty-drill-select]');
  const mascot = by('[data-ty-mascot]');
  const keys = [...root.querySelectorAll('[data-studio-key]')];
  const choices = [...root.querySelectorAll('[data-studio-drill]')];
  const touchButtons = [...root.querySelectorAll('[data-ty-touch]')];
  let state = initial;
  let current = root.dataset.tyInitial ?? nextTypingDrill(state);
  let review = null;
  let lastError = null;
  const mistakes = new Map();
  let start = null;
  let timer = null;
  let locked = false;
  let composing = false;
  let characters = [];

  const set = (selector, value) => { by(selector).textContent = value; };
  const active = () => review || drillById.get(current);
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

  function updateMenu(reveal = false) {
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
    for (const group of root.querySelectorAll('[data-ty-group]')) {
      const count = group.querySelectorAll('[data-ty-mastered]').length;
      group.querySelector('[data-ty-done]').textContent = count + '/' + group.querySelectorAll('[data-studio-drill]').length;
      if (reveal) group.open = active().group === group.dataset.tyGroup;
    }
    set('[data-ty-progress-label]', '练习进度 ' + completed + ' / ' + typingDrills.length);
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

    const prefix = error ? '第 ' + (error.index + 1) + ' 字' : '下一个键位';
    const shift = guidance?.modifier === 'ShiftLeft' ? '左 Shift + ' : guidance?.modifier === 'ShiftRight' ? '右 Shift + ' : '';
    set('[data-ty-guide]', locked ? '本轮完成' : prefix);
    set('[data-ty-key]', locked ? stats.accuracy + '%' : guidance?.label ?? '');
    set('[data-ty-finger]', locked ? (review ? '已完成复练' : '已记录成绩') : guidance ? shift + guidance.finger : '');
    fix.disabled = locked || !error;
    keep.hidden = locked || !!review || !stats.complete || !error;
    by('[data-ty-error]').hidden = !error;
    if (error) {
      set('[data-ty-expected]', describeCharacter(error.expected));
      set('[data-ty-actual]', describeCharacter(error.actual));
    }
    const image = locked && !error ? 'passed' : error ? 'correct' : 'ready';
    if (mascot.dataset.pose !== image) {
      mascot.dataset.pose = image;
      mascot.src = 'assets/studio-typing-' + image + '.webp?v=2';
    }
    for (const button of touchButtons) button.disabled = locked;
    return error;
  }

  function switchDrill(id, focus = true, repeat = null) {
    if (!hasTypingDrill(id)) return;
    review = repeat;
    lastError = null;
    mistakes.clear();
    reviewButton.hidden = transfer.hidden = true;
    current = id;
    stopTimer();
    start = null;
    locked = composing = false;
    input.readOnly = false;
    input.value = '';
    const { target: prompt, instruction, title } = active();
    input.maxLength = prompt.length;
    input.rows = prompt.split('\n').length;
    target.classList.toggle('ty-code', input.rows > 1 || prompt.length > 23);
    set('#studio-drill-title', title);
    set('[data-studio-tip]', instruction);
    set('[data-studio-observation]', active().example);
    set('[data-studio-context]', active().context);
    status.textContent = '';
    const follow = by('[data-ty-connection]');
    follow.href = active().next.href;
    follow.textContent = active().next.label + ' →';
    nextLabel.textContent = review ? '回到原练习' : id === typingDrills.at(-1).id ? '再练一次' : '下一练';
    const fragment = root.ownerDocument.createDocumentFragment();
    target.setAttribute('aria-label', '要输入的内容 ' + prompt);
    characters = [...prompt].map(char => {
      const span = root.ownerDocument.createElement('span');
      span.textContent = char === '\n' ? '↵' : char;
      if (char === ' ') span.className = 'ty-space';
      span.setAttribute('aria-hidden', 'true');
      fragment.append(span);
      if (char === '\n') fragment.append(root.ownerDocument.createElement('br'));
      return span;
    });
    target.replaceChildren(fragment);
    updateMenu(true);
    paintTimer(0);
    renderFeedback(measureTyping(prompt, '', 0));
    if (focus) focusInput();
  }

  function recordRound(stats, elapsed) {
    locked = true;
    stopTimer();
    paintTimer(elapsed);
    input.readOnly = true;
    if (review) {
      status.textContent = '错键复练完成。回到原练习，再完整输入一遍。';
      renderFeedback(stats);
      return;
    }
    const repeat = typingReviewDrill(current, mistakes);
    if (repeat) {
      reviewButton.hidden = false;
      reviewButton.textContent = '复练错键 · ' + repeat.keys.map(({symbol}) => describeCharacter(symbol)).join('、');
    }
    transfer.hidden = current !== 'study-minutes' || input.value !== active().target;
    state = addTypingResult(state, current, stats);
    const saved = saveState(state);
    status.textContent = '本轮正确率 ' + stats.accuracy + '%。'
      + (stats.accuracy < 95 ? '可以再练一次。'
        : current === typingDrills.at(-1).id ? transfer.hidden ? '修正全部错误后可运行。' : '可以带到代码区运行了。' : '可以进入下一练。')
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
    if (error && (error.index !== lastError?.index || error.actual !== lastError.actual)) {
      mistakes.set(error.expected, (mistakes.get(error.expected) || 0) + 1);
    }
    lastError = error;
    const correction = error ? '第 ' + (error.index + 1) + ' 字应输入「' + describeCharacter(error.expected)
      + '」，实际输入「' + describeCharacter(error.actual) + '」。' : '';
    const message = correction + (stats.complete && error && !review ? '可修正后完成，也可记录当前成绩。' : '');
    if (status.textContent !== message) status.textContent = message;
    if (stats.complete && !error) recordRound(stats, elapsed);
  }

  function tapSymbol(raw) {
    if (locked || composing) return;
    const insertion = raw === 'indent' ? '  ' : raw === 'space' ? ' ' : raw === 'enter' ? '\n' : raw === 'delete' ? '' : raw;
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
    else if (event.target.closest('[data-ty-review]') && locked && !review) {
      switchDrill(current, true, typingReviewDrill(current, mistakes));
    } else if (event.target.closest('[data-ty-import]') && !transfer.hidden && locked) {
      if (markTypedProgram(input.value)) location.hash = '#/code/study-minutes/typing';
    }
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
      if (locked) switchDrill(current, true, review);
      else focusInput();
    } else if (event.target.closest('[data-studio-reset]')) switchDrill(current, true, review);
    else if (event.target.closest('[data-studio-next]')) {
      switchDrill(review ? current : typingDrills[typingDrills.indexOf(active()) + 1]?.id ?? current);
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
