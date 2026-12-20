import { button, esc, icon, link, sectionIcon } from '../components/ui.js';
import { checkKeyboard, keyboardTarget, checkFile, tracePath, checkImage } from '../tools/intro-practice.js';
import { fileLessons, mountTextEditor, mountTerminal } from './intro-files.js';
import { introId, introTopic } from '../content/introductory-path.js';

const field = (id, label, placeholder, value='', limit=160) =>
  `<label class="ip-field" for="intro-${id}">${label}
    <input id="intro-${id}" type="text" autocomplete="off" autocorrect="off" autocapitalize="off"
      spellcheck="false" maxlength="${limit}" value="${value}" placeholder="${placeholder}" aria-describedby="intro-hint">
  </label>`;

const practice = {
  ...fileLessons,
  keyboard: {
    title:'把字符输入正确的位置', symbol:'keyboard', steps:['定位光标','输入字符','核对结果'],
    hint:'先点「标题」，再按 Tab 或点「练习内容」，观察光标的位置。', check:'核对输入',
    sample:`<strong>照着输入</strong><span class="ip-keys" role="img" aria-label="左括号、小写 a、等号、数字 1、右括号">${
      [...keyboardTarget].map(char => '<kbd>'+char+'</kbd>').join('')}</span>`,
    body:`<div class="ip-pair">${field('title','标题','标题','我的练习',32)}
      <span class="ip-tab" aria-hidden="true">${icon('arrow')}<kbd>Tab</kbd></span>
      ${field('input','练习内容','在这里输入','',32)}</div>`,
  },
  files: {
    title:'找出藏起来的扩展名', symbol:'file', steps:['建文件夹','显示后缀','改文件名'],
    hint:'照着上面的名字新建文件夹，里面有一份写好的网页。', check:'核对文件名',
    sample:'<strong>新建文件夹</strong><b>learning-notes</b>',
    body:`<div class="ip-row">${field('folder','文件夹名','在这里输入','',60)}
      <button type="button" data-intro-create>${icon('plus')}新建</button></div>
      <div class="ip-directory" hidden>
        <div class="ip-list">${icon('file')}<span data-file-name></span>
          <label><input id="intro-extension" type="checkbox">显示文件扩展名</label></div>
        <div data-rename hidden>${field('file','完整文件名','','index.html.txt',80)}</div>
      </div>`,
  },
  paths: {
    title:'从网页出发找到图片', symbol:'route', steps:['找起点','拼接路径','验证位置'],
    hint:'网页在 docs 里。点「上一级」回到项目根目录，或直接输入路径。', check:'核对路径',
    sample:'<strong>起点与目标</strong><b>docs/help.html</b><span>→</span><b>assets/pin.png</b>',
    body:`<div class="ip-parts"><button type="button" data-part="..">.. 上一级</button>
      <button type="button" data-part="assets">assets</button>
      <button type="button" data-part="pin.png">pin.png</button>
      <button type="button" data-undo>撤回一步</button></div>
      ${field('path','相对路径','按上方按钮拼接，或在这里输入')}
      <div class="ip-trail" aria-label="路径推演"></div>`,
  },
  'browser-check': {
    title:'让网页重新显示图片', symbol:'browser', steps:['查看请求','修改保存','刷新验证'],
    hint:'网页能打开，图片却找不到。比较文件名的大小写，改好路径后先保存。', check:'刷新网页',
    sample:'<strong>网站里的图片</strong><b>assets/pin.png</b>',
    body:`<div class="ip-browser"><div class="ip-preview">你好<span data-alt>图钉</span>
      <svg hidden data-pin role="img" aria-label="图钉" width="48" height="48" viewBox="0 0 48 48">
        <path d="M25 26L6 42l14-21" fill="#123455"/><path d="M18 7L41 30l-5 4-5-4-5 5-16-16 5-5-2-3z" fill="#e46936" stroke="#9f3420" stroke-width="2"/>
        <path d="M22 16l8 8" stroke="#ffe8a1" stroke-width="4" stroke-linecap="round"/></svg></div>
      <div><b>模拟请求记录</b><div data-request></div></div></div>
      <div class="ip-row">${field('src','图片路径','填写 src','assets/Pin.png')}
        <button type="button" data-intro-save>${icon('save')}保存</button></div>`,
  },
};

export function renderIntro({chapter, course, key, chapters, index, nextCourse}, state, goalReturn) {
  const id = introId(chapter.id);
  if (!id) return '';
  const item = practice[id];
  const next = chapters[index+1];
  const onward = next ? ['#/learn/'+course.id+'/'+next.id,'下一节 · '+(introTopic(next.id) || next.title)]
    : goalReturn ? [goalReturn.hash,'回到目标路线']
    : nextCourse ? ['#/learn/'+nextCourse.id+'/'+nextCourse.chapterId,'下一课 · '+nextCourse.title]
    : ['#/computer','回到课程路线'];
  return `<section class="ip-panel" aria-labelledby="intro-heading" data-intro-practice="${id}"
    data-lesson-key="${esc(key)}" data-completed="${state.completed.includes(key)}" data-solved="false">
    <div class="ip-head">
      <h2 id="intro-heading">${sectionIcon(item.symbol)}${item.title}</h2>
      <button type="button" data-intro-reset>${icon('refresh')}重练</button>
    </div>
    <ol class="ip-steps" aria-label="练习步骤">${item.steps.map((s,i) =>
      `<li${i===0?' aria-current="step"':''}><span>${i+1}</span>${s}</li>`).join('')}</ol>
    <div class="ip-night">${item.sample}
      <div class="ip-guide" data-shiji="intro" aria-hidden="true"><img alt="" width="400" height="400" decoding="async" src="assets/shiji-intro-practice.webp"></div>
    </div>
    ${item.body}
    <div class="ip-notice">${icon('help')}<span id="intro-hint" role="status" data-intro-feedback>${item.hint}</span></div>
    <div class="ip-actions"><span>${id==='keyboard'?'仅在此页练习':'本页模拟，不改动电脑文件'}</span>
      <button type="button" data-intro-check>${icon(id==='browser-check' || id==='editor'?'refresh':'play')}${item.check}</button></div>
    <div class="ip-success" hidden><span data-record></span>${link(onward[0],esc(onward[1])+icon('arrow'))}</div>
  </section>`;
}

function showRecord(panel) {
  panel.querySelector('[data-record]').innerHTML = panel.dataset.completed==='true'
    ? icon('check')+' 已完成本节'
    : button('complete',icon('check')+' 记录本节完成','', 'data-key="'+esc(panel.dataset.lessonKey)+'"');
}

// Keep the controls themselves for bookmark, notes and completion re-renders.
// Leaving the lesson drops the panel, its listeners and all unsaved input.
export function mountIntro(main, prior) {
  const panel = main.querySelector('[data-intro-practice]');
  if (!panel) return;
  if (prior?.dataset.lessonKey === panel.dataset.lessonKey) {
    prior.dataset.completed = panel.dataset.completed;
    prior.querySelector('.ip-success a').replaceWith(panel.querySelector('.ip-success a'));
    panel.replaceWith(prior);
    if (prior.dataset.solved==='true') showRecord(prior);
    return prior;
  }
  const id = panel.dataset.introPractice;
  const find = selector => panel.querySelector(selector);
  const input = field => find('#intro-'+field);
  const val = field => input(field).value;
  const steps = [...panel.querySelectorAll('.ip-steps li')];
  const keys = [...panel.querySelectorAll('.ip-keys kbd')];
  const directory = find('.ip-directory');
  const resultBox = find('.ip-success');
  const hint = practice[id].hint;
  let saved, composing = false;
  const fileLesson = id==='editor' ? mountTextEditor(panel,feedback)
    : id==='terminal' ? mountTerminal(panel,feedback) : null;

  function feedback(step, message, mode='hint') {
    const solved = mode==='ok';
    const checked = document.activeElement === find('[data-intro-check]');
    panel.dataset.solved = String(solved);
    panel.dataset.mode = mode;
    steps.forEach((el,i) => {
      if (i+1===step) el.setAttribute('aria-current','step');
      else el.removeAttribute('aria-current');
      el.classList.toggle('ip-done', solved || i+1<step);
    });
    const text = find('[data-intro-feedback]');
    if (text.textContent !== message) text.textContent = message;
    resultBox.hidden = !solved;
    if (solved) {
      showRecord(panel);
      if (checked) {
        resultBox.querySelector('button,a').focus({preventScroll:true});
      }
      resultBox.scrollIntoView({block:'nearest', behavior:'instant'});
    } else find('[data-record]').replaceChildren();
  }

  function keyboard(verify) {
    const result = checkKeyboard(val('input'));
    keys.forEach((key,i) => {
      key.classList.toggle('ip-hit', result.ok || i<result.index);
      key.classList.toggle('ip-miss', !!result.actual && i===result.index);
    });
    if (verify) feedback(result.ok?3:2,result.message,result.ok?'ok':'error');
    else if (!val('input')) feedback(2,matchMedia('(pointer: coarse)').matches
      ? '切到英文键盘，在符号页找到 ( 和 )。小写 a 和数字 1 之间是等号。'
      : '切换到英文输入。按住 Shift 再按数字行的 9 或 0，打出左右括号。');
    else feedback(result.ok?3:2,result.ok?'五个字符都输入了，点「核对输入」检查结果。':result.message);
  }

  function create() {
    const file = checkFile(val('folder'),'index.html');
    if (!file.ok) return feedback(1,file.message,'error');
    directory.hidden = false;
    showFile();
  }

  function showFile(verify=false) {
    if (directory.hidden) return feedback(1,'请先新建名为 learning-notes 的文件夹。','error');
    const file = checkFile(val('folder'),val('file'));
    const visible = input('extension').checked;
    find('[data-rename]').hidden = !visible;
    find('[data-file-name]').textContent = 'learning-notes / '+(visible?val('file'):file.hiddenName);
    if (!visible) {
      feedback(2,verify?'扩展名还藏着，勾选「显示文件扩展名」再核对。':'列表里只看到一部分名字。勾选「显示文件扩展名」看完整名称。',verify?'error':'hint');
    } else if (!verify) feedback(3,'让完整文件名只保留 index.html，去掉多余的后缀。');
    else feedback(3,file.message,file.ok?'ok':'error');
  }

  function walk(verify) {
    const result = tracePath(val('path'));
    const trail = find('.ip-trail');
    trail.replaceChildren();
    for (const step of result.steps) {
      const node = document.createElement('span');
      node.textContent = step.part ? (step.part==='..'?'回到 ':'')+(step.path || '项目根目录') : step.label;
      trail.append(node);
    }
    if (verify) feedback(result.ok?3:2,result.message,result.ok?'ok':'error');
    else if (!val('path')) feedback(1,hint);
    else if (result.ok) feedback(3,'已走到目标文件，点「核对路径」验证。');
    else if (result.path==='assets' || /^\.\.\/?$/u.test(val('path'))) feedback(2,result.path==='assets'?'进入图片目录后，选择图片文件。':'已回到项目根目录，接着进入 assets。');
    else feedback(2,result.message);
  }

  function refresh(initial=false) {
    const result = checkImage(saved);
    find('[data-request]').textContent = (saved || '（空路径）')+' · '+(result.status ? result.status+' ' : '')+result.label;
    find('[data-pin]').toggleAttribute('hidden',!result.ok);
    find('[data-alt]').hidden = result.ok;
    if (initial) feedback(1,hint);
    else if (val('src')!==saved) feedback(2,'刷新读取的是上次保存的路径。先保存改动，再刷新网页。','error');
    else feedback(result.ok?3:2,result.message,result.ok?'ok':'error');
  }

  function reset() {
    for (const el of panel.querySelectorAll('input')) {
      if (el.type==='checkbox') el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    }
    for (const key of keys) key.classList.remove('ip-hit','ip-miss');
    fileLesson?.reset();
    if (directory) directory.hidden = true;
    if (id==='paths') walk(false);
    if (id==='browser-check') {
      saved = val('src');
      refresh(true);
    }
    feedback(1,hint);
  }

  function check() {
    if (fileLesson) return fileLesson.check();
    if (id==='keyboard') keyboard(true);
    if (id==='files') showFile(true);
    if (id==='paths') walk(true);
    if (id==='browser-check') refresh();
  }

  function change(el) {
    if (fileLesson) return fileLesson.changed();
    switch (el.id) {
      case 'intro-input': keyboard(false); break;
      case 'intro-title': feedback(1,'现在输入的是标题。按 Tab 或点「练习内容」，把字符填在第二个框里。'); break;
      case 'intro-folder': directory.hidden=true; feedback(1,hint); break;
      case 'intro-extension':
      case 'intro-file': showFile(); break;
      case 'intro-path': walk(false); break;
      case 'intro-src': feedback(2,'修改后点「保存」，再刷新网页核对请求记录。'); break;
    }
  }

  panel.addEventListener('compositionstart', () => { composing = true; });
  panel.addEventListener('compositionend', e => { composing = false; change(e.target); });
  panel.addEventListener('input', e => { if (!composing && !e.isComposing) change(e.target); });
  panel.addEventListener('focusin', e => {
    if (id!=='keyboard' || panel.dataset.solved==='true' || composing) return;
    if (e.target.id==='intro-title') feedback(1,matchMedia('(pointer: coarse)').matches
      ? '标题框亮起了，焦点就在这里。现在点「练习内容」移动光标。'
      : '亮起的框有焦点。按 Tab 到下一个框，按 Shift + Tab 再回来。');
    if (e.target.id==='intro-input') keyboard(false);
  });
  panel.addEventListener('keydown', e => {
    if (!e.target.matches('input[type=text]') || e.key!=='Enter' || composing || e.isComposing || e.keyCode===229) return;
    e.preventDefault();
    if (id==='terminal') return fileLesson.run();
    if (id==='editor') return fileLesson.save();
    if (e.target.id==='intro-folder') create();
    else if (e.target.id==='intro-src' && val('src')!==saved) find('[data-intro-save]').click();
    else check();
  });
  panel.addEventListener('click', e => {
    const control = e.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-intro-check')) check();
    if (control.hasAttribute('data-intro-reset')) {
      reset();
      panel.scrollIntoView({block:'nearest', behavior:'instant'});
    }
    if (control.hasAttribute('data-intro-create')) {
      create();
      if (!directory.hidden) input('extension').focus({preventScroll:true});
    }
    if (control.hasAttribute('data-intro-save')) {
      if (id==='editor') return fileLesson.save();
      saved = val('src');
      feedback(3,'已保存。现在刷新网页，看看请求记录和图片是否都正确。');
    }
    if (control.matches('[data-part],[data-undo]')) {
      const path = input('path');
      const parts = path.value.replace(/\/$/u,'').split('/').filter(Boolean);
      if (control.dataset.part) parts.push(control.dataset.part);
      else parts.pop();
      const value = parts.join('/');
      if (value.length>path.maxLength) return feedback(2,'路径太长了，请先撤回一步。','error');
      path.value = value;
      walk(false);
    }
  });
  reset();
  return panel;
}
