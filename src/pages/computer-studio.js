import { esc, icon, link } from '../components/ui.js';
import { projectIndex } from '../components/studio-project-index.js';
import {
  addTypingResult, measureTyping, nextTypingDrill, normalizeStudioState,
  projectAcceptanceText, projectChecks, projectSteps, typingDrills, typingKeyGuidance, typingKeyRows,
} from '../tools/computer-studio.js';
import { downloadText } from '../core/storage.js';
import { mountStudyServiceProject, studyServiceProject } from './study-service-project.js';
import { mountSensorProject, sensorProjectPage } from './sensor-project.js';
import { compilerProjectPage, mountCompilerProject } from './compiler-project.js';

const storageKey = 'zhiwei-computer-studio-v1';
const projectFile = 'assets/studio-task-board.html';
const observations = {
  'home-keys': ['F  →  index finger\nJ  →  index finger\n\nA S D F   J K L ;', '左右食指靠 F、J 上的凸点定位。键位熟悉后，输入文件名和变量名会更连贯。'],
  'english-line': ['Save the file, then run it.', '文件或代码中的大小写、空格和标点各占一个位置。对照原句核对逗号后的空格。'],
  punctuation: ['const items = ["read"];\nif (items.length > 0) {\n  console.log(items[0]);\n}', '方括号标记数组和下标，圆括号包住参数，花括号圈出代码块。'],
  javascript: ['const tasks = ["read", "build"];\nconsole.log(tasks.length);\n\n输出\n2', '数组保存两项任务。length 读取当前条目数，添加第三项后这里会变成 3。'],
};
const sourceTabs = [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']];
function readState() {
  try {
    return normalizeStudioState(JSON.parse(window.localStorage.getItem(storageKey)));
  } catch {
    return normalizeStudioState(null);
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalizeStudioState(state)));
    return true;
  } catch {
    return false;
  }
}

function reaction(root, correct) {
  root.dispatchEvent(new CustomEvent('shiji-result', {
    bubbles: true, detail: { correct, activity: root.dataset.computerStudio },
  }));
}

function typingHero() {
  return '<header class="studio-hero"><div class="studio-hero-copy"><h1>打字训练</h1><p>从键位练到代码。</p>'
    + '<button type="button" class="studio-primary studio-typing-start" data-studio-start aria-controls="studio-typing-input">'
    + '<span data-studio-start-label>开始输入</span>' + icon('arrow') + '</button></div>'
    + '<picture class="studio-hero-art"><source media="(max-width:680px)" srcset="assets/studio-typing-shiji-mobile.webp" width="530" height="392">'
    + '<img src="assets/studio-typing-shiji.webp" width="1350" height="450" alt="" fetchpriority="high"></picture></header>';
}

function projectHero(track, challengeFirst) {
  const copy = {
    browser: ['浏览器任务看板','创建任务、更新状态，再用验收清单核对实际结果。'],
    service: ['学习记录服务','运行可重试的接口，并核对记录能否在重启后保留。'],
  };
  const [title, description] = copy[track] ?? ['项目开发',''];
  const heading = track === 'browser' ? '<span class="studio-project-phrase">浏览器</span><wbr><span class="studio-project-phrase">任务看板</span>' : title;
  const galleryActions = '<a class="studio-gold-action" data-studio-open-browser href="#/computer-studio/project/browser">'
    + icon('play') + '运行任务看板</a><button class="studio-gold-action" type="button" data-studio-start-independent aria-controls="studio-independent-projects">'
    + icon('code') + '启动自主项目</button>';
  const browserActions = '<button class="studio-gold-action" type="button" data-studio-run-board aria-controls="studio-demo-title">'
    + icon('play') + '运行看板</button>';
  const serviceActions = challengeFirst
    ? '<a class="studio-gold-action" href="assets/studio-study-service.zip" download="拾迹学习记录服务.zip">'
      + icon('download') + '下载项目 ZIP</a><button class="studio-gold-action studio-quiet-action" type="button" data-studio-service-jump="challenge">'
      + icon('code') + '对照 HTTP 响应</button>'
    : '<a class="studio-gold-action" data-studio-filter-challenge href="#/computer-studio/project/service/filter">'
      + icon('search') + '开始筛选挑战</a>';
  const art = challengeFirst
    ? '<picture><source media="(max-width:660px)" srcset="assets/studio-service-filter-shiji-mobile.webp" width="590" height="497">'
      + '<img src="assets/studio-service-filter-shiji.webp" alt="" width="1280" height="674" fetchpriority="high"></picture>'
    : '<picture><source media="(max-width:660px)" srcset="assets/studio-delivery-observatory-mobile.webp">'
      + '<img src="assets/studio-delivery-observatory.webp" alt="" width="1050" height="328" fetchpriority="high"></picture>'
      + '<img class="studio-delivery-mascot" data-shiji-still src="assets/shiji-stickers/' + (track === 'service' ? 'match' : 'try')
      + '.webp" width="360" height="360" alt="' + (track === 'service' ? '拾迹检查交付清单' : '拾迹操作检测探针') + '">'
      + '<img class="shiji-motion-art studio-delivery-mascot studio-delivery-reaction" src="assets/shiji-stickers/celebrate.webp" width="360" height="360" alt="" hidden>';
  return '<header class="studio-delivery-hero" data-shiji="deploy"><div><h1>' + heading + '</h1>'
    + (challengeFirst ? '<p class="studio-filter-subtitle">任务名筛选挑战</p>' : description ? '<p>' + description + '</p>' : '')
    + '<div class="studio-delivery-actions">' + ({browser:browserActions,service:serviceActions}[track] ?? galleryActions) + '</div></div>'
    + art + '<span class="sr-only" role="status"></span></header>';
}

function drillItem(drill, index, active, state) {
  const record = state.typing[drill.id];
  const score = record ? '最好 ' + record.best + '%' : '待练习';
  const label = drill.id === 'javascript'
    ? '<span><span class="studio-drill-wide">一段 JavaScript</span><span class="studio-drill-short">一段代码</span></span>'
    : '<span>' + drill.title + '</span>';
  return '<button class="studio-picker" type="button" data-studio-drill="' + drill.id + '" aria-pressed="'
    + (drill.id === active) + '"><span class="studio-item-number" aria-hidden="true">' + (index + 1)
    + '</span>' + label + '<span class="studio-item-meta"' + (record ? '' : ' data-untried')
    + '>' + score + '</span></button>';
}

function typingKeyboard() {
  const labels = { Enter:'↵', ShiftLeft:'⇧', ShiftRight:'⇧', Space:'空格' };
  return '<div class="studio-keyboard" aria-hidden="true" data-studio-keyboard>'
    + typingKeyRows.map(row => '<div>' + row.map(key => '<kbd data-studio-key="' + esc(key) + '"'
      + (key === 'f' || key === 'j' ? ' class="studio-home-key"' : '') + '>'
      + esc(labels[key] ?? key.toUpperCase()) + '</kbd>').join('') + '</div>').join('') + '</div>';
}

function typingFollowup() {
  return '<nav class="studio-typing-followup" aria-label="继续学习"><h2>' + icon('layers') + '继续学习</h2>'
    + '<a data-studio-terminal href="#/experiments/terminalFiles/from/n-cs-computer-use-terminal">'
    + icon('file') + '终端找文件' + icon('arrow') + '</a>'
    + '<a data-studio-first-program href="#/experiments/studyMinutes">'
    + icon('code') + '第一段程序' + icon('arrow') + '</a></nav>';
}

function typingLayout(state) {
  const active = nextTypingDrill(state);
  return '<div class="studio-grid studio-typing-grid"><nav class="studio-directory" aria-label="打字练习顺序">'
    + '<h2>' + icon('layers') + '选一练</h2><div data-studio-drills>'
    + typingDrills.map((drill, i) => drillItem(drill, i, active, state)).join('') + '</div></nav>'
    + '<section class="studio-training" aria-labelledby="studio-drill-title">'
    + '<h2>' + icon('code') + '<span id="studio-drill-title"></span></h2>'
    + '<p data-studio-tip></p><pre class="studio-target" data-studio-target role="group" aria-label="要输入的内容"></pre>'
    + '<label class="sr-only" for="studio-typing-input">输入目标内容</label><textarea rows="2" id="studio-typing-input" data-studio-typing-input '
    + 'placeholder="在这里键入…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" '
    + 'aria-describedby="studio-typing-keyhint studio-typing-message"></textarea>'
    + '<p id="studio-typing-keyhint" class="studio-keyhint" data-studio-keyhint></p>'
    + '<dl class="studio-metrics"><div><dt>正确率</dt><dd data-studio-accuracy>—</dd></div>'
    + '<div><dt>已输入</dt><dd data-studio-count></dd></div><div><dt>用时</dt><dd data-studio-elapsed>0:00</dd></div>'
    + '<div><dt>正确字/分</dt><dd data-studio-pace>—</dd></div></dl>'
    + '<p class="studio-message" id="studio-typing-message" data-studio-typing-message role="status"></p>'
    + '<div class="studio-actions"><button class="studio-secondary" type="button" data-studio-reset>' + icon('refresh') + '重来</button>'
    + '<button class="studio-primary" type="button" data-studio-next><span data-studio-next-label>下一练</span>' + icon('arrow') + '</button>'
    + '</div></section>' + typingFollowup()
    + '<aside class="studio-observation" data-shiji="type"><h2>' + icon('table') + '键位提示</h2>'
    + typingKeyboard() + '<p>F 和 J 上的凸点能帮双手定位。按键高亮会随着输入移动。</p>'
    + '<details><summary>观察这组字符的用途</summary><pre class="studio-code" data-studio-observation></pre>'
    + '<p data-studio-context></p>' + link('#/computer/foundations', '学习计算机基础', 'studio-related') + '</details>'
    + '<img class="shiji-motion-art studio-typing-reaction" src="assets/shiji-stickers/match.webp" width="360" height="360" alt="" hidden>'
    + '<span class="sr-only" role="status"></span></aside></div>';
}

function projectLayout(state) {
  const count = projectSteps.filter(step => state.project[step.id]).length;
  const guideNavigation = '<div class="studio-project-guide-nav" data-studio-project-navigation>'
    + projectSteps.map((step, i) => '<button type="button" class="studio-picker" data-studio-project-view="' + step.id + '" aria-pressed="'
      + (i === 0) + '"><span class="studio-item-number" aria-hidden="true">' + (i + 1) + '</span><span>' + step.title + '</span></button>').join('')
    + '</div>';
  return '<div class="studio-project-content"><div class="studio-project-pair"><section class="studio-board-panel" data-studio-board-panel aria-labelledby="studio-demo-title">'
    + '<h2 id="studio-demo-title">' + icon('play') + '运行预览</h2>'
    + '<iframe class="studio-preview" data-studio-preview title="学习任务看板演示" src="' + projectFile + '"></iframe></section>'
    + '<section class="studio-source-panel" aria-labelledby="studio-source-title">'
    + '<h2 id="studio-source-title">源码预览</h2><div class="studio-code-tabs" role="group" aria-label="源码类型">'
    + sourceTabs.map(([id, label], index) => '<button type="button" data-studio-source-tab="' + id + '" aria-pressed="' + (index === 0)
      + '">' + label + '</button>').join('') + '</div><pre class="studio-code studio-project-code" tabindex="0"><code data-studio-source>正在读取源码…</code></pre>'
    + '<a class="studio-primary" href="' + projectFile + '" download="学习任务看板.html">下载可编辑 HTML</a></section></div>'
    + '<div class="studio-project-pair studio-project-details"><section aria-labelledby="studio-check-title"><h2 id="studio-check-title">验收清单</h2>'
    + '<p class="studio-progress" data-studio-project-progress aria-live="polite">已自查 ' + count + ' / ' + projectSteps.length + '</p>'
    + '<div class="studio-checklist">' + projectSteps.map(step => '<label><input type="checkbox" data-studio-project-step="' + step.id + '"'
      + (state.project[step.id] ? ' checked' : '') + '><span>' + step.check + '</span></label>').join('') + '</div>'
    + '<label class="studio-field" for="studio-project-notes">我的验收记录</label><textarea rows="3" maxlength="500" id="studio-project-notes" data-studio-project-notes '
    + 'placeholder="写下你添加的功能、实际结果或部署网址。">' + esc(state.notes) + '</textarea>'
    + '<button type="button" class="studio-secondary" data-studio-export>导出验收记录</button>'
    + '<p class="studio-message" data-studio-project-message role="status"></p></section>'
    + '<section aria-labelledby="studio-guide-title"><h2 id="studio-guide-title">操作手册</h2>' + guideNavigation
    + '<h3 data-studio-guide-heading tabindex="-1"></h3>'
    + '<p data-studio-guide></p><p data-studio-guide-source></p>'
    + '<ol class="studio-acceptance">' + projectChecks.map(([action, outcome]) => '<li><strong>' + action + '</strong><span>' + outcome + '</span></li>').join('')
    + '</ol><p>编辑时将下载文件保存为 <code>index.html</code>。验收刷新保留时，请通过本地预览服务或已发布的网址打开。</p>'
    + '<nav class="studio-project-learning" aria-label="关联学习">' + link('#/computer/development', '应用开发课程', 'studio-related')
    + link('#/computer/engineering', '软件工程与交付', 'studio-related')
    + link('#/computer-studio/typing', '回到打字训练', 'studio-related') + '</nav></section></div></div>';
}

export function computerStudioPage(mode = 'typing', track, token) {
  if (mode === 'project' && track === 'sensor') return sensorProjectPage(token);
  if (mode === 'project' && track === 'compiler') return compilerProjectPage(token);
  if ((mode !== 'typing' && mode !== 'project') || (track && (mode !== 'project' || !['browser','service'].includes(track)))) {
    return '<div class="page computer-studio"><h1>找不到这个页面</h1>'
      + link('#/computer-studio/typing', '返回打字训练', 'studio-secondary') + '</div>';
  }
  const state = readState();
  const training = mode === 'typing';
  const service = track === 'service';
  const challengeFirst = service && token === 'filter';
  return '<div class="page computer-studio" data-computer-studio="' + mode + '"'
    + (track ? ' data-studio-track="' + track + '"' : '')
    + (challengeFirst ? ' data-studio-service-filter' : '') + '>'
    + (training ? typingHero() + typingLayout(state) : projectHero(track, challengeFirst)
      + projectIndex(track,{ gallery: !track })
      + (service ? studyServiceProject({challengeFirst}) : track === 'browser' ? projectLayout(state) : '')) + '</div>';
}

function mountTyping(root, initial, signal) {
  let state = initial, current = nextTypingDrill(state), start = null, finished = false, composing = false;
  let timer = null;
  const by = selector => root.querySelector(selector);
  const input = by('[data-studio-typing-input]');
  const target = by('[data-studio-target]');
  const status = by('[data-studio-typing-message]');
  const next = by('[data-studio-next-label]');
  const startLabel = by('[data-studio-start-label]');
  const timerDisplay = by('[data-studio-elapsed]');
  const hint = by('[data-studio-keyhint]');
  const keyboard = by('[data-studio-keyboard]');
  const keys = [...keyboard.querySelectorAll('[data-studio-key]')];
  const reactionArt = by('.studio-typing-reaction');
  const drill = () => typingDrills.find(item => item.id === current);
  let characters = [];

  function paintTimer(elapsed) {
    const seconds = Math.floor(elapsed / 1000);
    timerDisplay.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
  }

  function stopTimer() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function focusInput() {
    input.focus({preventScroll:true});
    const { top, bottom } = input.getBoundingClientRect();
    if (top < 116 || bottom > window.innerHeight) input.scrollIntoView({block:'center'});
  }

  function markKey(symbol) {
    const guidance = typingKeyGuidance(symbol);
    for (const key of keys) {
      key.toggleAttribute('data-typing-next',key.dataset.studioKey === guidance?.key);
      key.toggleAttribute('data-typing-shift',key.dataset.studioKey === guidance?.modifier);
    }
    if (!guidance) {
      hint.textContent = '本轮完成';
      return;
    }
    const shift = guidance.modifier === 'ShiftLeft' ? '左 Shift + '
      : guidance.modifier === 'ShiftRight' ? '右 Shift + ' : '';
    hint.innerHTML = '下一键 <kbd>' + shift + esc(guidance.label) + '</kbd> <span>' + guidance.finger + '</span>';
  }

  function displaySequence() {
    for (const button of root.querySelectorAll('[data-studio-drill]')) {
      button.setAttribute('aria-pressed', String(button.dataset.studioDrill === current));
      const record = state.typing[button.dataset.studioDrill];
      const score = button.querySelector('.studio-item-meta');
      score.toggleAttribute('data-untried',!record);
      score.textContent = record ? '最好 ' + record.best + '%' : '待练习';
    }
  }

  function showFeedback(stats, entered) {
    by('[data-studio-accuracy]').textContent = stats.accuracy === null ? '—' : stats.accuracy + '%';
    by('[data-studio-count]').textContent = stats.entered + ' / ' + stats.total;
    by('[data-studio-pace]').textContent = stats.pace ?? '—';
    [...drill().target].forEach((char, index) => {
      const kind = index < entered.length ? (entered[index] === char ? 'correct' : 'wrong') : index === entered.length ? 'current' : '';
      characters[index].className = kind ? 'studio-char is-' + kind : 'studio-char';
    });
    markKey([...drill().target][entered.length]);
  }

  function switchDrill(id, focus = true) {
    current = id;
    stopTimer();
    paintTimer(0);
    start = null;
    finished = false;
    composing = false;
    input.readOnly = false;
    input.value = '';
    const targetText = drill().target;
    input.maxLength = targetText.length;
    by('#studio-drill-title').textContent = drill().title;
    by('[data-studio-tip]').textContent = drill().instruction;
    const [sample, note] = observations[id];
    by('[data-studio-observation]').textContent = sample;
    by('[data-studio-context]').textContent = note;
    status.textContent = '';
    startLabel.textContent = '开始输入';
    reactionArt.hidden = true;
    reactionArt.nextElementSibling.textContent = '';
    next.textContent = id === typingDrills.at(-1).id ? '再练一次' : '下一练';
    const parts = root.ownerDocument.createDocumentFragment();
    target.setAttribute('aria-label', '要输入的内容 ' + targetText);
    characters = [...targetText].map(char => {
      const span = root.ownerDocument.createElement('span');
      span.textContent = char === '\n' ? '↵' : char;
      span.setAttribute('aria-hidden', 'true');
      parts.append(span);
      if (char === '\n') parts.append(root.ownerDocument.createElement('br'));
      return span;
    });
    target.replaceChildren(parts);
    displaySequence();
    showFeedback(measureTyping(targetText, '', 0), []);
    if (focus) focusInput();
  }

  function settleInput(event) {
    if (composing || event?.isComposing || finished) return;
    const value = input.value;
    if (value.length && start === null) {
      start = performance.now();
      timer = setInterval(() => paintTimer(performance.now() - start),250);
    }
    const elapsed = start === null ? 0 : performance.now() - start;
    const stats = measureTyping(drill().target, value, elapsed);
    showFeedback(stats, [...value]);
    if (!stats.complete) return;
    finished = true;
    stopTimer();
    paintTimer(elapsed);
    input.readOnly = true;
    startLabel.textContent = '再练一遍';
    state = addTypingResult(state, current, stats);
    const saved = saveState(state);
    status.textContent = '本轮正确率 ' + stats.accuracy + '%。'
      + (stats.accuracy < 95 ? '重练时留意标记的字符。' : current !== typingDrills.at(-1).id ? '可以进入下一练。' : '可以逐步观察第一个循环。')
      + (saved ? '' : '本轮记录未能保存到浏览器。');
    displaySequence();
    reaction(root, stats.accuracy >= 95);
  }

  function blockPaste(event) {
    event.preventDefault();
    status.textContent = '这项练习需要逐字输入。';
  }

  root.addEventListener('click', event => {
    const choose = event.target.closest('[data-studio-drill]');
    if (choose) switchDrill(choose.dataset.studioDrill);
    else if (event.target.closest('[data-studio-start]')) {
      if (finished) switchDrill(current);
      else focusInput();
    }
    else if (event.target.closest('[data-studio-reset]')) switchDrill(current);
    else if (event.target.closest('[data-studio-next]')) switchDrill(typingDrills[typingDrills.findIndex(item => item.id === current) + 1]?.id ?? current);
  }, { signal });
  input.addEventListener('compositionstart', () => { composing = true; }, { signal });
  input.addEventListener('compositionend', () => { composing = false; settleInput(); }, { signal });
  input.addEventListener('input', settleInput, { signal });
  input.addEventListener('paste', blockPaste, { signal });
  input.addEventListener('drop', blockPaste, { signal });
  signal.addEventListener('abort',stopTimer,{ once:true });
  switchDrill(current, false);
}

function mountProject(root, state, signal) {
  const by = selector => root.querySelector(selector);
  const message = by('[data-studio-project-message]');
  const code = by('[data-studio-source]');
  const preview = by('[data-studio-preview]');
  let activeSource = 'html', sources;

  function openGuide(id, reveal = false) {
    const step = projectSteps.find(item => item.id === id);
    if (!step) return;
    const heading = by('[data-studio-guide-heading]');
    heading.textContent = step.title;
    by('[data-studio-guide]').textContent = step.guide;
    by('[data-studio-guide-source]').textContent = step.source;
    for (const button of root.querySelectorAll('[data-studio-project-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.studioProjectView === id));
    }
    if (reveal) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'nearest' });
    }
  }

  function showCode(id) {
    activeSource = id;
    for (const tab of root.querySelectorAll('[data-studio-source-tab]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.studioSourceTab === id));
    }
    if (sources) code.textContent = sources[id];
  }

  fetch(projectFile, { signal }).then(response => {
    if (!response.ok) throw new Error('源码未能读取');
    return response.text();
  }).then(source => {
    const parsed = new DOMParser().parseFromString(source, 'text/html');
    const excerpt = value => value.trim().split('\n').slice(0, 16).join('\n');
    sources = { html: excerpt(parsed.querySelector('main').outerHTML),
      css: excerpt(parsed.querySelector('style').textContent), js: excerpt(parsed.querySelector('script').textContent) };
    showCode(activeSource);
  }).catch(() => {
    if (!signal.aborted) code.textContent = '源码预览未能加载。打开或下载 HTML 后可以查看完整文件。';
  });

  root.addEventListener('click', event => {
    const guide = event.target.closest('[data-studio-project-view]');
    const tab = event.target.closest('[data-studio-source-tab]');
    if (event.target.closest('[data-studio-run-board]')) {
      by('[data-studio-board-panel]').scrollIntoView({block:'start'});
      const input = preview.contentDocument?.getElementById('title');
      if (input) input.focus({preventScroll:true});
      else preview.focus({preventScroll:true});
    } else if (guide) openGuide(guide.dataset.studioProjectView, true);
    else if (tab) showCode(tab.dataset.studioSourceTab);
    else if (event.target.closest('[data-studio-export]')) {
      message.textContent = downloadText('学习任务看板-验收记录.md', projectAcceptanceText(state), 'text/markdown')
        ? '已导出验收记录。' : '当前浏览器未能下载。';
    }
  }, { signal });
  root.addEventListener('change', event => {
    const id = event.target.dataset.studioProjectStep;
    if (!id) return;
    state.project[id] = event.target.checked;
    const count = projectSteps.filter(step => state.project[step.id]).length;
    by('[data-studio-project-progress]').textContent = '已自查 ' + count + ' / ' + projectSteps.length;
    message.textContent = saveState(state) ? '' : '当前浏览器无法保存自查进度。';
    if (count === projectSteps.length) reaction(root, true);
  }, { signal });
  by('[data-studio-project-notes]').addEventListener('input', event => {
    state.notes = event.target.value.slice(0, 500);
    message.textContent = saveState(state) ? '' : '当前浏览器无法保存验收记录。';
  }, { signal });
  openGuide(projectSteps[0].id);
}

function mountProjectGallery(root, signal) {
  const heading = root.querySelector('#studio-independent-projects');
  root.querySelector('[data-studio-start-independent]').addEventListener('click', () => {
    heading.scrollIntoView({block:'start'});
    heading.focus({preventScroll:true});
  }, {signal});
}

export function mountComputerStudio(root) {
  if (!root) return () => {};
  if (root.dataset.studioTrack === 'sensor') return mountSensorProject(root);
  if (root.dataset.studioTrack === 'compiler') {
    const controller = new AbortController();
    mountCompilerProject(root, { signal: controller.signal });
    return () => controller.abort();
  }
  const controller = new AbortController();
  if (root.dataset.studioTrack === 'service') mountStudyServiceProject(root, controller.signal);
  else if (root.dataset.studioTrack === 'browser') mountProject(root, readState(), controller.signal);
  else if (root.dataset.computerStudio === 'project') mountProjectGallery(root, controller.signal);
  else mountTyping(root, readState(), controller.signal);
  return () => controller.abort();
}
