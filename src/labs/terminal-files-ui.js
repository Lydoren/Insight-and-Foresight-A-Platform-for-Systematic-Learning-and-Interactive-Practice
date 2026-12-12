import { esc, icon, link } from '../components/ui.js';
import {
  runTerminalLine, terminalDataHref, terminalDataPath, terminalDisplayPath, terminalEntries, terminalInitialState,
  terminalRepairCases,
} from '../tools/terminal-files.js';

export const terminalFilesDefinition = {
  label:'终端找文件', subject:'cs',
  intro:'先查当前位置，再用目录树对照带空格的路径、完整文件名和第一份 JSON 学习记录。',
};

const storageKey = 'shiji.terminal-files.v1';
const dialects = {
  powershell:{ name:'PowerShell', locate:'Get-Location', list:'Get-ChildItem', enter:'Set-Location', read:'Get-Content' },
  bash:{ name:'Bash', locate:'pwd', list:'ls', enter:'cd', read:'cat' },
};
const missions = ['列出项目文件','进入含空格的目录','读出学习记录'];
const rootPath = '/workspace';
const lessonPath = '/workspace/lesson files';
const entryDirs = new Set(terminalEntries.filter(item=>item.type==='directory').map(item=>item.path));

function readProgress() {
  try {
    const data = JSON.parse(globalThis.localStorage.getItem(storageKey));
    if (Object.hasOwn(dialects,data?.dialect) && entryDirs.has(data.cwd) && Number.isInteger(data.progress)
      && data.progress>=0 && data.progress<=missions.length) {
      return { dialect:data.dialect,cwd:data.cwd,progress:data.progress };
    }
  } catch { /* This browser can still run the lesson for the current visit. */ }
  return terminalInitialState();
}

function rememberProgress(state) {
  try { globalThis.localStorage.setItem(storageKey,JSON.stringify(state)); } catch { /* See readProgress. */ }
}

export function terminalFilesPage(back, related) {
  return '<article class="page tf-page" data-lab="terminalFiles">'
    + '<header class="tf-hero"><div class="tf-title"><h1>终端找文件</h1>'
    + '<p>顺着路径，找到正确的学习记录。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/terminal-files-repair-mobile.webp">'
    + '<img src="assets/terminal-files-repair.webp" width="745" height="223" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="tf-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/start',icon('flask')+'计算机入门实验','text-link')
    + '<a class="text-link" data-return-typing href="#/computer-studio/typing">‹ 返回打字训练</a>' + back + '</nav>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function terminalFilesThumbnail() {
  return '<img class="tf-thumb" src="assets/terminal-files-shiji-mobile.webp" width="130" height="70" alt="" loading="lazy">';
}

function workspace(id) {
  return '<div class="tf-workspace" data-tf-progress="0"><div class="tf-practice-toolbar">'
    + '<div class="tf-activities" role="group" aria-label="终端练习活动"><button type="button" data-tf-activity="basics" aria-pressed="true">基础三步</button>'
    + '<button type="button" data-tf-activity="repair" aria-pressed="false">修复路径</button></div>'
    + '<label class="tf-repair-select" for="' + id + '-case" data-tf-repair-pick hidden><span>场景选择</span><select id="' + id + '-case" data-tf-case>'
    + terminalRepairCases.map(({id,label})=>'<option value="' + id + '">' + label + '</option>').join('') + '</select></label>'
    + '<button type="button" data-tf-start>开始第一项 ' + icon('arrow') + '</button></div>'
    + '<section class="tf-repair-goal" data-tf-repair hidden aria-label="修复任务"><p data-tf-repair-goal></p><p data-tf-repair-status role="status"></p>'
    + '<button type="button" data-tf-seed>填入出错命令</button></section><ol class="tf-missions" aria-label="练习进度">'
    + missions.map((mission,index)=>'<li data-tf-mission="' + index + '"><span></span><strong>' + mission + '</strong></li>').join('')
    + '</ol><div class="tf-layout"><section class="tf-console" data-tf-terminal aria-labelledby="' + id + '-title">'
    + '<div class="tf-console-top"><h2 id="' + id + '-title">' + icon('code') + '练习终端</h2>'
    + '<div class="tf-dialects" role="group" aria-label="终端环境">'
    + Object.entries(dialects).map(([key,mode])=>'<button type="button" data-tf-dialect="' + key
      + '" aria-pressed="false">' + mode.name + '</button>').join('') + '</div></div>'
    + '<p class="tf-location"><span>当前位置</span><code data-tf-path></code></p>'
    + '<form data-tf-form><label for="' + id + '-input" class="tf-visually-hidden">终端命令</label>'
    + '<input id="' + id + '-input" data-tf-input maxlength="200" autocomplete="off" autocorrect="off"'
    + ' autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="' + id + '-hint">'
    + '<button type="submit">' + icon('play') + '运行</button></form>'
    + '<div class="tf-output" data-tf-scroll><p data-tf-empty>执行一条命令，输出会出现在这里。</p>'
    + '<ol data-tf-log aria-label="命令记录"></ol></div>'
    + '<div class="tf-hint" id="' + id + '-hint"><p data-tf-suggestion></p>'
    + '<button type="button" data-tf-autofill>填入提示命令</button>'
    + link(terminalDataHref,icon('play')+'用这份记录推演第一段程序','tf-data') + '</div>'
    + '<div class="tf-command-list" data-tf-commands role="group" aria-label="常用命令"></div>'
    + '<p class="tf-visually-hidden" role="status" data-tf-announcement></p></section>'
    + '<section class="tf-diagnostic" aria-labelledby="' + id + '-diagnostic"><h2 id="' + id + '-diagnostic">路径解析</h2>'
    + '<div data-tf-resolution><p>运行带路径的命令，可以看到从哪儿出发、经过了哪些目录。</p></div></section>'
    + '<section class="tf-explorer" aria-labelledby="' + id + '-tree"><h2 id="' + id + '-tree">'
    + icon('layers') + '项目文件树</h2><ul data-tf-tree aria-label="虚拟项目文件"></ul>'
    + '<div class="tf-file-details" data-tf-file-details><p>点选节点查看完整路径，再自行输入命令。</p></div>'
    + '<p>看完整后缀。<code>study.json</code> 与 <code>study.json.txt</code> 是两个文件。</p></section></div>'
    + '<div class="tf-foot"><p>命令只在本页的练习目录内生效。刷新会保留基础三步的进度与当前位置。</p>'
    + '<button type="button" data-tf-reset>' + icon('refresh') + '重新练习</button></div></div>';
}

function parent(path) {
  return path.slice(0,path.lastIndexOf('/')) || '/';
}

function treeMarkup(path = '/', depth = 0) {
  return terminalEntries.filter(entry=>entry.path!=='/' && parent(entry.path)===path).map(({path,name,type})=> {
    const subtree = type==='directory' ? treeMarkup(path,depth+1) : '';
    return '<li data-tf-tree-path="' + esc(path) + '" data-tf-depth="' + depth + '"><button type="button" data-tf-inspect-path="' + esc(path) + '" aria-pressed="false">'
      + icon(type==='directory'?'layers':'file') + '<code>' + esc(name) + '</code></button>'
      + (subtree ? '<ul>' + subtree + '</ul>' : '') + '</li>';
  }).join('');
}

function diagnosticMarkup(trace, dialect) {
  if (!trace) return '<p>运行带路径的命令，可以看到从哪儿出发、经过了哪些目录。</p>';
  const descriptions = {
    command:'命令没能开始查路径。核对命令名与所选环境。',
    argument:'路径还没开始解析。含空格的目录要作为完整的一个参数。',
    drive:'练习只识别 C: 盘。检查你输入的盘符。',
    separator:'Bash 使用正斜杠 /。更换路径分隔符后再试。',
    missing:'从起点逐层找。红色一项在上一级目录中不存在。',
    'not-directory':'路径到达了文件。文件不能作为目录继续进入。',
    'not-file':'路径到达了目录。需要继续指向具体文件。',
  };
  const origin = trace.origin === 'absolute' ? '绝对路径从根目录开始。' : '相对路径从当前位置开始。';
  const steps = trace.base === undefined ? '' : '<ol aria-label="路径解析步骤"><li><span>起点</span><code>'
    + esc(terminalDisplayPath(trace.base,dialect)) + '</code></li>' + trace.steps.map(({segment,path,status}) =>
      '<li data-tf-resolution-status="' + status + '"><code>' + esc(segment) + '</code><span>'
      + (status === 'matched' ? esc(terminalDisplayPath(path,dialect)) : status === 'missing' ? '未找到' : '被文件阻断') + '</span></li>').join('') + '</ol>';
  return steps + '<p>' + (trace.base === undefined ? '' : origin + ' ') + (descriptions[trace.issue] ?? '已找到指定位置。') + '</p>';
}

export function terminalBasicSuggestion(state) {
  const {dialect,cwd,progress} = state;
  const {list,enter,read} = dialects[dialect];
  const quote = path => '"' + terminalDisplayPath(path,dialect) + '"';
  const enterLesson = enter + ' "lesson files"';
  if (progress < 2 && cwd !== rootPath) {
    const back = enter + ' ' + (cwd === lessonPath ? '..' : quote(rootPath));
    const missing = progress === 0 ? '第一步尚未完成' : '还需完成第二步';
    const next = progress === 0 ? list + ' 列出项目文件' : enterLesson + ' 进入目录';
    return [back, missing + '。先用 ' + back + ' 返回起始目录，再用 ' + next + '。'];
  }
  if (progress===0) return [list, '第一步用 ' + list + ' 列出项目文件，找到 lesson files。'];
  if (progress===1) return [enterLesson, '第二步用 ' + enterLesson + ' 进入目录。双引号把带空格的目录名合成一个参数。'];
  if (progress===2) {
    const target = cwd===lessonPath ? (dialect==='bash' ? 'data/study.json' : 'data\\study.json')
      : cwd===lessonPath+'/data' ? 'study.json' : quote(terminalDataPath);
    return [read + ' ' + target,'第三步用 ' + read + ' ' + target + ' 读出学习记录，再推演第一段程序。'];
  }
  return [dialects[dialect].locate,'三项练习已完成。接着用找到的读数推演第一段程序。'];
}

let nextMount = 0;
export function mountTerminalFiles(host) {
  const page = host.closest('.tf-page');
  host.innerHTML = workspace('terminal-files-' + (++nextMount));
  const root = host.firstElementChild;
  const surface = page ?? root;
  const q = sel => root.querySelector(sel);
  const form = q('[data-tf-form]');
  const input = q('[data-tf-input]');
  const history = q('[data-tf-log]');
  const announcement = q('[data-tf-announcement]');
  const handoff = q('.tf-data');
  handoff.setAttribute('data-tf-data','');
  const fill = q('[data-tf-autofill]');
  const allDialects = [...root.querySelectorAll('[data-tf-dialect]')];
  const activityButtons = [...root.querySelectorAll('[data-tf-activity]')];
  const missionItems = [...root.querySelectorAll('[data-tf-mission]')];
  const start = surface.querySelector('[data-tf-start]');
  const cursor = q('[data-tf-path]');
  const logScroller = q('[data-tf-scroll]');
  const repairSelect = q('[data-tf-case]');
  const repairStatus = q('[data-tf-repair-status]');
  q('[data-tf-tree]').innerHTML = treeMarkup();
  const tree = [...root.querySelectorAll('[data-tf-tree-path]')];
  let learningState = readProgress();
  let state = learningState;
  let target = null;
  let selectedPath = null;
  let trace = null;
  let challenge = null;
  let challengeSolved = false;
  let suggested = '';
  const commands = [];
  let commandIndex = 0;

  function rememberBasics() {
    if (!challenge) {
      learningState = state;
      rememberProgress(state);
    }
  }

  function resetLog() {
    target = null;
    selectedPath = null;
    trace = null;
    history.replaceChildren();
    commands.length = 0;
    commandIndex = 0;
    q('[data-tf-empty]').hidden = false;
    input.value = '';
  }

  function openActivity(next) {
    const activeDialect = state.dialect;
    challenge = next;
    challengeSolved = false;
    state = next ? { ...terminalInitialState(activeDialect), cwd:next.cwd } : learningState;
    resetLog();
    repairStatus.textContent = '';
    render();
  }

  function render() {
    root.dataset.tfProgress = String(state.progress);
    q('.tf-missions').hidden = Boolean(challenge);
    q('[data-tf-repair-pick]').hidden = !challenge;
    q('[data-tf-repair]').hidden = !challenge;
    q('[data-tf-repair-goal]').textContent = challenge?.prompt ?? '';
    for (const button of activityButtons) button.setAttribute('aria-pressed',String((button.dataset.tfActivity==='repair')===Boolean(challenge)));
    cursor.textContent = terminalDisplayPath(state.cwd,state.dialect);
    for (const button of allDialects) button.setAttribute('aria-pressed',String(button.dataset.tfDialect===state.dialect));
    for (const [index,item] of missionItems.entries()) {
      const done = index < state.progress;
      item.toggleAttribute('data-tf-done',done);
      item.firstElementChild.textContent = done ? '✓' : String(index+1);
      if (index === state.progress) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    }
    const visited = new Set([trace?.base,...(trace?.steps.filter(step=>step.status==='matched').map(step=>step.path) ?? [])]);
    for (const item of tree) {
      const selected = item.dataset.tfTreePath===state.cwd;
      item.toggleAttribute('data-tf-current-path',selected);
      if (selected) item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
      item.toggleAttribute('data-tf-inspected',!selected && item.dataset.tfTreePath===(target ?? (state.progress===3 ? terminalDataPath : null)));
      item.toggleAttribute('data-tf-resolved',visited.has(item.dataset.tfTreePath));
      item.firstElementChild.setAttribute('aria-pressed',String(item.dataset.tfTreePath===selectedPath));
    }
    const selection = terminalEntries.find(entry=>entry.path===selectedPath);
    q('[data-tf-file-details]').innerHTML = selection ? '<p><strong>' + (selection.type==='directory' ? '目录' : '文件')
      + '</strong> <code>' + esc(terminalDisplayPath(selection.path,state.dialect)) + '</code></p>'
      : '<p>点选节点查看完整路径，再自行输入命令。</p>';
    q('[data-tf-resolution]').innerHTML = diagnosticMarkup(trace,state.dialect);
    handoff.hidden = challenge ? !challengeSolved || challenge.target!==terminalDataPath : state.progress!==3;
    fill.hidden = Boolean(challenge) || state.progress===3;
    const [command,hint] = challenge ? ['', '核对路径起点、分隔符和完整文件名。'] : terminalBasicSuggestion(state);
    suggested = command;
    q('[data-tf-suggestion]').textContent = hint;
    input.placeholder = command;
    if (start) {
      start.hidden = Boolean(challenge);
      start.innerHTML = (state.progress===0 ? '开始第一项' : '继续练习') + ' ' + icon('arrow');
    }
    const { locate,list,enter,read } = dialects[state.dialect];
    const snippets = [[locate,'查当前位置'],[list,'列出文件'],[enter,'进入目录'],[read,'读取内容']];
    q('[data-tf-commands]').innerHTML = snippets.map(([command,label]) =>
      '<button type="button" data-tf-insert="' + command + '" aria-label="' + label + ' ' + command
      + '"><code>' + command + '</code></button>').join('');
  }

  function execute(event) {
    event.preventDefault();
    const typed = input.value.trim();
    if (!typed) return;
    const previous = terminalDisplayPath(state.cwd,state.dialect);
    const response = runTerminalLine(state,typed);
    const earlyRead = !challenge && response.operation === 'read' && response.target === terminalDataPath
      && response.state.progress < missions.length;
    const unlocked = !challenge && state.progress < missions.length && response.state.progress === missions.length;
    const message = earlyRead
      ? '已读到正确文件。基础练习还需按顺序完成。' + terminalBasicSuggestion(response.state)[1]
      : unlocked ? '基础三步已完成，已解锁程序推演。点下方「用这份记录推演第一段程序」继续。' : response.message;
    const row = document.createElement('li');
    row.setAttribute('data-tf-command','');
    row.dataset.tfStatus = response.ok ? 'success' : 'error';
    const line = document.createElement('p');
    const cmd = document.createElement('code');
    cmd.textContent = previous + '> ' + typed;
    line.append(cmd);
    const payload = document.createElement('pre');
    payload.setAttribute('data-tf-output','');
    payload.textContent = [message,...response.lines].filter(Boolean).join('\n');
    row.append(line,payload);
    if (history.children.length >= 20) history.firstElementChild.remove();
    history.append(row);
    q('[data-tf-empty]').hidden = true;
    if (commands.length >= 20) commands.shift();
    commands.push(typed);
    commandIndex = commands.length;
    state = response.state;
    trace = response.trace;
    if (response.ok) {
      target = response.target;
      rememberBasics();
    } else target = null;
    if (challenge) {
      if (response.ok && response.operation === challenge.operation && response.target === challenge.target) {
        challengeSolved = true;
        repairStatus.textContent = challenge.operation==='change' ? '已修复。终端进入了包含空格的目标目录。' : '已修复。已读取目标 JSON，可以继续推演这份数据。';
      } else if (!challengeSolved && response.ok && response.operation==='read' && response.target!==challenge.target) {
        repairStatus.textContent = '这份文件可以打开，但完整文件名与目标不同。核对文件树末尾的后缀。';
      } else if (!challengeSolved) repairStatus.textContent = '';
    }
    announcement.textContent = (response.ok ? '' : '请重试。') + message;
    input.value = '';
    render();
    logScroller.scrollTop = logScroller.scrollHeight;
    input.focus({preventScroll:true});
    if (unlocked) {
      const view = root.ownerDocument.defaultView;
      const screen = view.visualViewport;
      const bottom = screen ? screen.offsetTop + screen.height : view.innerHeight;
      if (handoff.getBoundingClientRect().bottom > bottom) {
        const reduced = view.matchMedia('(prefers-reduced-motion: reduce)').matches
          || root.ownerDocument.body.classList.contains('reduce-motion');
        handoff.scrollIntoView({block:'nearest', behavior:reduced ? 'instant' : 'smooth'});
      }
    }
  }

  function handleKeys(event) {
    if ((event.key!=='ArrowUp' && event.key!=='ArrowDown') || !commands.length || event.isComposing) return;
    event.preventDefault();
    commandIndex = Math.min(commands.length,Math.max(0,commandIndex+(event.key==='ArrowUp'?-1:1)));
    input.value = commands[commandIndex] ?? '';
    input.setSelectionRange(input.value.length,input.value.length);
  }

  function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.tfActivity==='basics' && challenge) {
      openActivity(null);
    } else if (button.dataset.tfActivity==='repair' && !challenge) {
      openActivity(terminalRepairCases.find(item=>item.id===repairSelect.value) ?? terminalRepairCases[0]);
    } else if (button.dataset.tfInspectPath) {
      selectedPath = button.dataset.tfInspectPath;
      render();
    } else if (button.hasAttribute('data-tf-seed') && challenge) {
      const {read,enter} = dialects[state.dialect];
      const argument = state.dialect==='powershell' ? challenge.argument.replaceAll('/','\\') : challenge.argument;
      input.value = (challenge.operation==='change' ? enter : read) + ' ' + argument;
      input.focus();
    } else if (button.dataset.tfDialect && button.dataset.tfDialect!==state.dialect) {
      state = {...state,dialect:button.dataset.tfDialect};
      input.value = '';
      rememberBasics();
      render();
    } else if (button.hasAttribute('data-tf-reset')) {
      if (challenge) openActivity(challenge);
      else {
        state = terminalInitialState(state.dialect);
        resetLog();
        rememberBasics();
        render();
      }
      announcement.textContent = '已重新开始当前练习。';
      input.focus();
    } else if (button.hasAttribute('data-tf-autofill') || button.dataset.tfInsert || button===start) {
      if (button.hasAttribute('data-tf-autofill')) input.value = suggested;
      if (button.dataset.tfInsert) input.value = button.dataset.tfInsert;
      input.focus();
    }
  }

  function changeRepair() {
    const selected = terminalRepairCases.find(({id})=>id===repairSelect.value);
    if (selected) openActivity(selected);
  }

  render();
  form.addEventListener('submit',execute);
  input.addEventListener('keydown',handleKeys);
  repairSelect.addEventListener('change',changeRepair);
  surface.addEventListener('click',handleClick);
  return () => {
    form.removeEventListener('submit',execute);
    input.removeEventListener('keydown',handleKeys);
    repairSelect.removeEventListener('change',changeRepair);
    surface.removeEventListener('click',handleClick);
    root.remove();
  };
}
