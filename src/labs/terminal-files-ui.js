import { esc, icon, link } from '../components/ui.js';
import {
  runTerminalLine, terminalDataHref, terminalDataPath, terminalDisplayPath, terminalEntries, terminalInitialState,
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
    + '<nav class="tf-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/start',icon('flask')+'计算机入门实验','text-link')
    + '<a class="text-link" data-return-typing href="#/computer-studio/typing">‹ 返回打字训练</a>' + back + '</nav>'
    + '<header class="tf-hero"><div class="tf-title"><h1>终端找文件</h1>'
    + '<p>看清当前位置，再打开正确的学习记录。</p></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/terminal-files-shiji-mobile.webp">'
    + '<img src="assets/terminal-files-shiji.webp" width="1280" height="427" alt="" fetchpriority="high"></picture>'
    + '<div class="tf-hero-actions"><button type="button" data-tf-start>开始第一项 ' + icon('arrow')
    + '</button></div></header><div id="simulation-host"></div>' + related + '</article>';
}

export function terminalFilesThumbnail() {
  return '<img class="tf-thumb" src="assets/terminal-files-shiji-mobile.webp" width="130" height="70" alt="" loading="lazy">';
}

function workspace(id) {
  return '<div class="tf-workspace" data-tf-progress="0"><ol class="tf-missions" aria-label="练习进度">'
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
    + '<section class="tf-explorer" aria-labelledby="' + id + '-tree"><h2 id="' + id + '-tree">'
    + icon('layers') + '项目文件树</h2><ul data-tf-tree aria-label="虚拟项目文件"></ul>'
    + '<p>看完整后缀。<code>study.json</code> 与 <code>study.json.txt</code> 是两个文件。</p></section></div>'
    + '<div class="tf-foot"><p>命令只在本页的练习目录内生效。刷新会保留终端环境、当前位置和任务进度。</p>'
    + '<button type="button" data-tf-reset>' + icon('refresh') + '重新练习</button></div></div>';
}

function parent(path) {
  return path.slice(0,path.lastIndexOf('/')) || '/';
}

function treeMarkup(path = '/', depth = 0) {
  return terminalEntries.filter(entry=>entry.path!=='/' && parent(entry.path)===path).map(({path,name,type})=> {
    const subtree = type==='directory' ? treeMarkup(path,depth+1) : '';
    return '<li data-tf-tree-path="' + esc(path) + '" data-tf-depth="' + depth + '"><div>'
      + icon(type==='directory'?'layers':'file') + '<code>' + esc(name) + '</code></div>'
      + (subtree ? '<ul>' + subtree + '</ul>' : '') + '</li>';
  }).join('');
}

function suggestion(state) {
  const {dialect,cwd,progress} = state;
  const {list,enter,read} = dialects[dialect];
  const quote = path => '"' + terminalDisplayPath(path,dialect) + '"';
  if (progress===0) return [cwd===rootPath ? list : list + ' ' + quote(rootPath),'先列出项目文件，从完整名称辨认它们。'];
  if (progress===1) return [enter + ' ' + (cwd===rootPath ? '"lesson files"' : quote(lessonPath)),
    '目录名有空格，用一对引号把它写成同一个参数。'];
  if (progress===2) {
    const target = cwd===lessonPath ? (dialect==='bash' ? 'data/study.json' : 'data\\study.json')
      : cwd===lessonPath+'/data' ? 'study.json' : quote(terminalDataPath);
    return [read + ' ' + target,'读到 study.json 后，就能用这份数据运行第一段程序。'];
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
  const missionItems = [...root.querySelectorAll('[data-tf-mission]')];
  const start = surface.querySelector('[data-tf-start]');
  const cursor = q('[data-tf-path]');
  const logScroller = q('[data-tf-scroll]');
  q('[data-tf-tree]').innerHTML = treeMarkup();
  const tree = [...root.querySelectorAll('[data-tf-tree-path]')];
  let state = readProgress();
  let target = null;
  let suggested = '';
  const commands = [];
  let commandIndex = 0;

  function render() {
    root.dataset.tfProgress = String(state.progress);
    cursor.textContent = terminalDisplayPath(state.cwd,state.dialect);
    for (const button of allDialects) button.setAttribute('aria-pressed',String(button.dataset.tfDialect===state.dialect));
    for (const [index,item] of missionItems.entries()) {
      const done = index < state.progress;
      item.toggleAttribute('data-tf-done',done);
      item.firstElementChild.textContent = done ? '✓' : String(index+1);
      if (index === state.progress) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    }
    for (const item of tree) {
      const selected = item.dataset.tfTreePath===state.cwd;
      item.toggleAttribute('data-tf-current-path',selected);
      if (selected) item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
      item.toggleAttribute('data-tf-inspected',!selected && item.dataset.tfTreePath===(target ?? (state.progress===3 ? terminalDataPath : null)));
    }
    handoff.hidden = state.progress!==3;
    fill.hidden = state.progress===3;
    const [command,hint] = suggestion(state);
    suggested = command;
    q('[data-tf-suggestion]').textContent = hint;
    input.placeholder = command;
    if (start) start.innerHTML = (state.progress===0 ? '开始第一项' : '继续练习') + ' ' + icon('arrow');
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
    const row = document.createElement('li');
    row.setAttribute('data-tf-command','');
    row.dataset.tfStatus = response.ok ? 'success' : 'error';
    const line = document.createElement('p');
    const cmd = document.createElement('code');
    cmd.textContent = previous + '> ' + typed;
    line.append(cmd);
    const payload = document.createElement('pre');
    payload.setAttribute('data-tf-output','');
    payload.textContent = [response.message,...response.lines].filter(Boolean).join('\n');
    row.append(line,payload);
    if (history.children.length >= 20) history.firstElementChild.remove();
    history.append(row);
    q('[data-tf-empty]').hidden = true;
    if (commands.length >= 20) commands.shift();
    commands.push(typed);
    commandIndex = commands.length;
    state = response.state;
    if (response.ok) {
      target = response.target;
      rememberProgress(state);
    }
    announcement.textContent = (response.ok ? '' : '请重试。') + response.message;
    input.value = '';
    render();
    logScroller.scrollTop = logScroller.scrollHeight;
    input.focus({preventScroll:true});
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
    if (button.dataset.tfDialect && button.dataset.tfDialect!==state.dialect) {
      state = {...state,dialect:button.dataset.tfDialect};
      input.value = '';
      rememberProgress(state);
      render();
    } else if (button.hasAttribute('data-tf-reset')) {
      state = terminalInitialState(state.dialect);
      target = null;
      history.replaceChildren();
      commands.length = 0;
      commandIndex = 0;
      q('[data-tf-empty]').hidden = false;
      input.value = '';
      rememberProgress(state);
      render();
      announcement.textContent = '已从第一项重新开始。';
      input.focus();
    } else if (button.hasAttribute('data-tf-autofill') || button.dataset.tfInsert || button===start) {
      if (button.hasAttribute('data-tf-autofill')) input.value = suggested;
      if (button.dataset.tfInsert) input.value = button.dataset.tfInsert;
      input.focus();
    }
  }

  render();
  form.addEventListener('submit',execute);
  input.addEventListener('keydown',handleKeys);
  surface.addEventListener('click',handleClick);
  return () => {
    form.removeEventListener('submit',execute);
    input.removeEventListener('keydown',handleKeys);
    surface.removeEventListener('click',handleClick);
    root.remove();
  };
}
