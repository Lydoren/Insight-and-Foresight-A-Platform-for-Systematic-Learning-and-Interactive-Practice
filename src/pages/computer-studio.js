import { esc, icon, link } from '../components/ui.js';
import { illustratedIcon } from '../components/illustrated-icon.js';
import { projects } from '../content/index.js';
import { computerProjectIds } from '../content/computer-roadmap.js';
import {
  addTypingResult, measureTyping, nextTypingDrill, normalizeStudioState,
  projectAcceptanceText, projectChecks, projectSteps, typingDrills,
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
const projectDirections = {
  'learning-web': '网页、状态和无障碍',
  'image-tool': '图形处理和交互',
  schedule: '算法、约束和验证',
  dashboard: '数据处理和界面',
};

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
  return '<header class="studio-hero"><div class="studio-hero-copy"><h1>打字训练</h1><p>从基本键位练到第一段代码。</p>'
    + '<nav class="studio-tabs" aria-label="动手工作室"><a href="#/computer-studio/typing" aria-current="page">打字训练</a>'
    + '<a href="#/experiments/studyMinutes">第一段程序</a><a href="#/computer-studio/project">项目开发</a></nav></div>'
    + '<div class="studio-hero-art" aria-hidden="true">'
    + '<img class="studio-typing-mascot" src="assets/shiji-stickers/typing.webp" width="360" height="360" alt="">'
    + '<img class="studio-typing-keyboard" src="assets/learning-icons/home-keyboard.webp" width="208" height="208" alt="">'
    + '</div></header>';
}

function projectHero(track) {
  const choices = [
    ['browser', '浏览器任务看板', '实现任务创建、查看与状态更新。'],
    ['service', '学习记录服务', '实现可重试、可持久保存的学习记录接口。'],
    ['sensor', '传感器记录实作', '导入 ADC 记录，核对缺样并导出报告。'],
    ['compiler', '表达式编译器实作', '读懂源码，生成指令并测试。'],
  ];
  return '<header class="studio-delivery-hero" data-shiji="deploy"><div><h1>项目开发</h1>'
    + '<p>练习浏览器开发、接口服务、传感器记录和表达式编译。</p></div>'
    + '<picture><source media="(max-width: 660px)" srcset="assets/studio-delivery-observatory-mobile.webp">'
    + '<img src="assets/studio-delivery-observatory.webp" alt="" width="1050" height="328" fetchpriority="high"></picture>'
    + '<img class="studio-delivery-mascot" data-shiji-still src="assets/shiji-stickers/' + (track === 'service' ? 'match' : 'try')
    + '.webp" width="360" height="360" alt="' + (track === 'service' ? '拾迹检查交付清单' : '拾迹操作检测探针') + '">'
    + '<img class="shiji-motion-art studio-delivery-mascot studio-delivery-reaction" src="assets/shiji-stickers/celebrate.webp" width="360" height="360" alt="" hidden>'
    + '<span class="sr-only" role="status"></span></header><nav class="studio-project-choices" aria-label="选择练习项目">'
    + choices.map(([id, title, description]) => '<a href="#/computer-studio/project' + (id === 'browser' ? '' : '/' + id) + '"'
      + (id === track ? ' aria-current="page"' : '') + '>'
      + (id === 'browser'
        ? '<img src="assets/learning-icons/home-code.webp" width="208" height="208" alt="">'
        : id === 'compiler' ? '<img src="assets/learning-icons/home-code.webp" width="208" height="208" alt="">'
          : illustratedIcon(id === 'sensor' ? 'data' : 'systems'))
      + '<div><strong>' + title + '</strong><span>' + description + '</span></div>' + icon('arrow') + '</a>').join('')
    + '</nav>';
}

function drillItem(drill, index, active, state) {
  const record = state.typing[drill.id];
  const score = record ? '最好 ' + record.best + '%' : '待练习';
  return '<button class="studio-picker" type="button" data-studio-drill="' + drill.id + '" aria-pressed="'
    + (drill.id === active) + '"><span class="studio-item-number" aria-hidden="true">' + (index + 1)
    + '</span><span>' + drill.title + '</span><span class="studio-item-meta">' + score + '</span></button>';
}

function typingLayout(state) {
  const active = nextTypingDrill(state);
  return '<div class="studio-grid studio-typing-grid"><aside class="studio-directory"><h2>学习序列</h2><div data-studio-drills>'
    + typingDrills.map((drill, i) => drillItem(drill, i, active, state)).join('') + '</div></aside>'
    + '<section class="studio-training" aria-labelledby="studio-drill-title"><div class="studio-training-head">'
    + '<h2 id="studio-drill-title"></h2><dl class="studio-metrics"><div><dt>正确率</dt><dd data-studio-accuracy>未开始</dd></div>'
    + '<div><dt>已输入</dt><dd data-studio-count></dd></div><div><dt>正确字符 / 分钟</dt><dd data-studio-pace>—</dd></div></dl></div>'
    + '<p data-studio-tip></p><pre class="studio-target" data-studio-target role="group" aria-label="要输入的内容"></pre>'
    + '<label class="studio-field" for="studio-typing-input">输入框</label><textarea rows="3" id="studio-typing-input" data-studio-typing-input '
    + 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="studio-typing-message"></textarea>'
    + '<p class="studio-message" id="studio-typing-message" data-studio-typing-message role="status"></p>'
    + '<div class="studio-actions"><button class="studio-secondary" type="button" data-studio-reset>重来</button>'
    + '<button class="studio-primary" type="button" data-studio-next>下一练</button>'
    + '<a class="studio-secondary" data-studio-first-program href="#/experiments/studyMinutes">逐步观察第一个循环</a></div></section>'
    + '<aside class="studio-observation"><h2>代码观察</h2><pre class="studio-code" data-studio-observation></pre><p data-studio-context></p>'
    + link('#/computer/foundations', '回到计算机基础', 'studio-related') + '</aside></div>';
}

function projectLayout(state) {
  const count = projectSteps.filter(step => state.project[step.id]).length;
  return '<div class="studio-grid studio-project-grid"><aside class="studio-directory"><h2>学习任务看板</h2>'
    + '<p>完成一个能独立运行、能验收的浏览器应用。</p><div data-studio-project-navigation>'
    + projectSteps.map((step, i) => '<button type="button" class="studio-picker" data-studio-project-view="' + step.id + '" aria-pressed="'
      + (i === 0) + '"><span class="studio-item-number" aria-hidden="true">' + (i + 1) + '</span><span>' + step.title + '</span></button>').join('')
    + '</div>' + link('#/computer/development', '应用开发课程', 'studio-related')
    + link('#/computer/engineering', '软件工程与交付', 'studio-related')
    + link('#/computer-studio/typing', '回到打字训练', 'studio-related') + '</aside>'
    + '<div class="studio-project-content"><div class="studio-project-pair"><section aria-labelledby="studio-source-title">'
    + '<h2 id="studio-source-title">源码预览</h2><div class="studio-code-tabs" role="group" aria-label="源码类型">'
    + sourceTabs.map(([id, label], index) => '<button type="button" data-studio-source-tab="' + id + '" aria-pressed="' + (index === 0)
      + '">' + label + '</button>').join('') + '</div><pre class="studio-code studio-project-code" tabindex="0"><code data-studio-source>正在读取源码…</code></pre>'
    + '<a class="studio-primary" href="' + projectFile + '" download="学习任务看板.html">下载可编辑 HTML</a></section>'
    + '<section aria-labelledby="studio-demo-title"><h2 id="studio-demo-title">运行预览</h2>'
    + '<iframe class="studio-preview" title="学习任务看板演示" src="' + projectFile + '"></iframe></section></div>'
    + '<div class="studio-project-pair studio-project-details"><section aria-labelledby="studio-check-title"><h2 id="studio-check-title">验收清单</h2>'
    + '<p class="studio-progress" data-studio-project-progress aria-live="polite">已自查 ' + count + ' / ' + projectSteps.length + '</p>'
    + '<div class="studio-checklist">' + projectSteps.map(step => '<label><input type="checkbox" data-studio-project-step="' + step.id + '"'
      + (state.project[step.id] ? ' checked' : '') + '><span>' + step.check + '</span></label>').join('') + '</div>'
    + '<label class="studio-field" for="studio-project-notes">我的验收记录</label><textarea rows="3" maxlength="500" id="studio-project-notes" data-studio-project-notes '
    + 'placeholder="写下你添加的功能、实际结果或部署网址。">' + esc(state.notes) + '</textarea>'
    + '<button type="button" class="studio-secondary" data-studio-export>导出验收记录</button>'
    + '<p class="studio-message" data-studio-project-message role="status"></p></section>'
    + '<section aria-labelledby="studio-guide-title"><h2 id="studio-guide-title">操作手册</h2><h3 data-studio-guide-heading tabindex="-1"></h3>'
    + '<p data-studio-guide></p><p data-studio-guide-source></p>'
    + '<ol class="studio-acceptance">' + projectChecks.map(([action, outcome]) => '<li><strong>' + action + '</strong><span>' + outcome + '</span></li>').join('')
    + '</ol><p>编辑时将下载文件保存为 <code>index.html</code>。验收刷新保留时，请通过本地预览服务或已发布的网址打开。</p></section></div></div></div>';
}

export function computerStudioPage(mode = 'typing', track, token) {
  if (mode === 'project' && track === 'sensor') return sensorProjectPage(token);
  if (mode === 'project' && track === 'compiler') return compilerProjectPage(token);
  if ((mode !== 'typing' && mode !== 'project') || (track && (mode !== 'project' || track !== 'service'))) {
    return '<div class="page computer-studio"><h1>找不到这个页面</h1>'
      + link('#/computer-studio/typing', '返回打字训练', 'studio-secondary') + '</div>';
  }
  const state = readState();
  const training = mode === 'typing';
  const service = track === 'service';
  const extensions = training ? '' : '<section class="studio-project-extensions" aria-labelledby="studio-extensions-title">'
    + '<h2 id="studio-extensions-title">选一个方向做自己的项目</h2><div>'
    + [...computerProjectIds].map(id => {
      const project = projects.find(item => item.id === id);
      if (!project) return '';
      return '<a href="#/project/' + esc(id) + '"><span>' + esc(projectDirections[id] || '项目实践')
        + '</span><strong>' + esc(project.title) + ' ' + icon('arrow') + '</strong><p>' + esc(project.summary) + '</p></a>';
    }).join('') + '</div></section>';
  return '<div class="page computer-studio" data-computer-studio="' + mode + '"'
    + (service ? ' data-studio-track="service"' : '') + '>'
    + (training ? typingHero() + typingLayout(state) : projectHero(service ? 'service' : 'browser')
      + (service ? studyServiceProject() : projectLayout(state))) + extensions + '</div>';
}

function mountTyping(root, initial, signal) {
  let state = initial, current = nextTypingDrill(state), start = null, finished = false, composing = false;
  const by = selector => root.querySelector(selector);
  const input = by('[data-studio-typing-input]');
  const target = by('[data-studio-target]');
  const status = by('[data-studio-typing-message]');
  const next = by('[data-studio-next]');
  const drill = () => typingDrills.find(item => item.id === current);
  let characters = [];

  function displaySequence() {
    for (const button of root.querySelectorAll('[data-studio-drill]')) {
      button.setAttribute('aria-pressed', String(button.dataset.studioDrill === current));
      const record = state.typing[button.dataset.studioDrill];
      button.querySelector('.studio-item-meta').textContent = record ? '最好 ' + record.best + '%' : '待练习';
    }
  }

  function showFeedback(stats, entered) {
    by('[data-studio-accuracy]').textContent = stats.accuracy === null ? '未开始' : stats.accuracy + '%';
    by('[data-studio-count]').textContent = stats.entered + ' / ' + stats.total;
    by('[data-studio-pace]').textContent = stats.pace ?? '—';
    [...drill().target].forEach((char, index) => {
      const kind = index < entered.length ? (entered[index] === char ? 'correct' : 'wrong') : index === entered.length ? 'current' : '';
      characters[index].className = kind ? 'studio-char is-' + kind : 'studio-char';
    });
  }

  function switchDrill(id, focus = true) {
    current = id;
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
    if (focus) input.focus({ preventScroll: true });
  }

  function settleInput(event) {
    if (composing || event?.isComposing || finished) return;
    const value = input.value;
    if (value.length && start === null) start = performance.now();
    const stats = measureTyping(drill().target, value, start === null ? 0 : performance.now() - start);
    showFeedback(stats, [...value]);
    if (!stats.complete) return;
    finished = true;
    input.readOnly = true;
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
    else if (event.target.closest('[data-studio-reset]')) switchDrill(current);
    else if (event.target.closest('[data-studio-next]')) switchDrill(typingDrills[typingDrills.findIndex(item => item.id === current) + 1]?.id ?? current);
  }, { signal });
  input.addEventListener('compositionstart', () => { composing = true; }, { signal });
  input.addEventListener('compositionend', () => { composing = false; settleInput(); }, { signal });
  input.addEventListener('input', settleInput, { signal });
  input.addEventListener('paste', blockPaste, { signal });
  input.addEventListener('drop', blockPaste, { signal });
  switchDrill(current, false);
}

function mountProject(root, state, signal) {
  const by = selector => root.querySelector(selector);
  const message = by('[data-studio-project-message]');
  const code = by('[data-studio-source]');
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
    if (guide) openGuide(guide.dataset.studioProjectView, true);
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
  else if (root.dataset.computerStudio === 'project') mountProject(root, readState(), controller.signal);
  else mountTyping(root, readState(), controller.signal);
  return () => controller.abort();
}
