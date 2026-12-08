import { bindCodePaint } from '../components/code-paint.js';
import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { bindCodingEditorTyping } from '../tools/coding-editor-typing.js';
import { projectAcceptanceText, projectSteps } from '../tools/computer-studio.js';
import {
  boardChecks, boardDocument, boardExamples, boardFile, boardFiles, boardFrameToken,
  boardSourceLimit, boardStorage, decodeBoardRecords, extractBoardFiles, verifyBoard,
} from '../tools/studio-board-project.js';

const draftKey='zhiwei-task-board-draft-v1';
const previewKey='zhiwei-task-board-preview-v1';
const filenames={html:'index.html · main',css:'index.html · style',js:'index.html · script'};
const panes=[['preview','预览','play'],['source','源码','code'],['acceptance','验收','flask']];

export function browserBoardHero() {
  return '<header class="board-hero"><div><h1>浏览器任务看板</h1><p>编辑源码、试跑自己的看板，再核对交付结果。</p></div>'
    +'<picture><source media="(max-width:680px)" srcset="assets/studio-board-mascot-mobile.jpg" width="546" height="239">'
    +'<img src="assets/studio-board-mascot.jpg" alt="" width="952" height="151" fetchpriority="high"></picture></header>';
}

export function browserBoardLayout(state) {
  const count=projectSteps.filter(step=>state.project[step.id]).length;
  return '<section class="board-workspace" data-board-workspace data-board-pane="preview">'
    +'<div class="board-pane-navigation" role="group" aria-label="项目工作区">'
    +panes.map(([key,title,symbol])=>'<button type="button" data-board-pane-target="'+key+'" aria-pressed="'+(key==='preview')+'">'
      +icon(symbol)+title+'</button>').join('')+'</div>'
    +'<div class="board-toolbar" role="group" aria-label="项目操作">'
    +'<button type="button" class="board-primary" data-studio-run-board aria-controls="board-preview-panel" disabled>'+icon('play')+'运行预览</button>'
    +'<button type="button" class="board-verify" data-board-verify disabled>'+icon('check')+'自动验收</button>'
    +'<a class="board-download" data-board-download href="'+boardFile+'" download="学习任务看板.html">'
    +icon('download')+'下载当前 HTML</a><p data-board-draft role="status">正在读取模板</p></div>'
    +'<div class="board-workspace-grid"><section class="board-preview-panel" id="board-preview-panel" aria-labelledby="studio-demo-title">'
    +'<header><h2 id="studio-demo-title" tabindex="-1">'+icon('play')+'实时预览</h2><p data-board-preview-status role="status"></p></header>'
    +'<iframe class="board-preview" data-studio-preview title="学习任务看板演示" sandbox="allow-scripts allow-forms" src="'+boardFile+'"></iframe></section>'
    +'<section class="board-source-panel" aria-labelledby="studio-source-title"><header><h2 id="studio-source-title">'+icon('code')
    +'源码编辑</h2><button type="button" data-board-reset disabled>'+icon('refresh')+'恢复模板</button>'
    +'<button type="button" data-board-undo hidden>撤销恢复</button></header>'
    +'<div class="board-file-tabs" role="group" aria-label="选择源码类型">'
    +boardFiles.map(([key,label])=>'<button type="button" data-studio-source-tab="'+key+'" aria-pressed="'+(key==='js')+'">'+label+'</button>').join('')
    +'</div><div class="board-filename">'+icon('file')+'<span data-board-filename>index.html · script</span>'
    +'<button type="button" data-board-indent title="Ctrl 或 ⌘ 加 ]">缩进</button>'
    +'<button type="button" data-board-outdent title="Ctrl 或 ⌘ 加 [">取消缩进</button></div>'
    +'<div class="cw-editor-body board-code-body"><pre aria-hidden="true" data-code-lines></pre><div class="cw-code-surface">'
    +'<div class="cw-code-paint" aria-hidden="true" data-code-paint><pre data-code-print></pre></div>'
    +'<textarea data-studio-source rows="12" aria-label="编辑项目源码" maxlength="'+boardSourceLimit+'" spellcheck="false" autocapitalize="off"'
    +' autocomplete="off" wrap="off" disabled></textarea></div></div></section></div>'
    +'<div class="board-check-grid"><section class="board-check-panel" aria-labelledby="studio-check-title">'
    +'<header><h2 id="studio-check-title" tabindex="-1">'+icon('check')+'验收清单</h2>'
    +'<button type="button" class="board-primary" data-board-verify disabled>'+icon('play')+'自动验收</button></header>'
    +'<p class="board-verification-message" data-board-verification role="status">用独立的测试任务验收当前源码。</p>'
    +'<table class="board-check-table"><thead><tr><th scope="col">检查项</th><th scope="col">预期结果</th><th scope="col">实际结果</th></tr></thead>'
    +'<tbody data-board-checks>'+checkRows()+'</tbody></table></section>'
    +'<section class="board-manual-panel" aria-labelledby="board-manual-title"><header><h2 id="board-manual-title">'+icon('notes')
    +'人工核对</h2><span data-studio-project-progress aria-live="polite">已自查 '+count+' / '+projectSteps.length+'</span></header>'
    +'<div class="board-manual-body"><div class="studio-checklist">'+projectSteps.map(step=>
      '<label><input type="checkbox" data-studio-project-step="'+step.id+'"'+(state.project[step.id]?' checked':'')+'>'
      +'<span>'+step.check+'</span></label>').join('')
    +'</div><label class="studio-field" for="studio-project-notes">我的验收记录</label>'
    +'<textarea id="studio-project-notes" data-studio-project-notes rows="3" maxlength="500" placeholder="记录功能、实际结果或部署网址">'+esc(state.notes)+'</textarea>'
    +'<button type="button" class="board-secondary" data-studio-export>'+icon('download')+'导出验收记录</button>'
    +'<p class="studio-message" data-studio-project-message role="status"></p></div></section></div>'
    +'<details class="board-guide"><summary>操作手册与关联学习</summary><ol>'
    +projectSteps.map(step=>'<li><strong>'+step.title+'</strong><p>'+step.guide+'</p><p>'+step.source+'</p></li>').join('')
    +'</ol><p>保留检查使用的表单、标题输入、搜索框、状态按钮和任务列表标识，自动验收才能逐项找到这些控件。</p>'
    +'<p>下载后的文件用本地预览服务或静态网址打开。编辑器的 HTML、CSS、JavaScript 会合并到同一个 index.html。</p>'
    +'<nav aria-label="关联学习">'+link('#/computer/development','应用开发课程')+link('#/computer/engineering','软件工程与交付')
    +link('#/computer-studio/typing','回到打字训练')+'</nav></details></section>';
}

function checkRows(outcomes = []) {
  return boardChecks.map(([id,label,expected])=>{
    const result=outcomes.find(item=>item.id===id);
    const state=result ? result.passed?'passed':'failed' : 'waiting';
    const title=result ? result.passed?'通过':'待修改' : '待验收';
    return '<tr><th scope="row">'+label+'</th><td>'+expected+'</td><td><span class="board-check-state" data-board-result="'
      +state+'">'+title+'</span>'+(result?'<p>'+esc(result.actual)+'</p>':'')+'</td></tr>';
  }).join('');
}

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key,value) {
  try { localStorage.setItem(key,JSON.stringify(value));return true; } catch { return false; }
}

function restoreDraft(starter) {
  try {
    const previous=JSON.parse(readStorage(draftKey));
    return Object.fromEntries(boardFiles.map(([key])=>[key,
      typeof previous?.[key]==='string' ? previous[key].slice(0,boardSourceLimit) : starter[key]]));
  } catch { return {...starter}; }
}

export function mountBrowserBoard(root,state,{ signal,saveState,onComplete }) {
  const find=selector=>root.querySelector(selector);
  const workspace=find('[data-board-workspace]');
  const owner=root.ownerDocument;
  const viewport=owner.defaultView;
  const source=find('[data-studio-source]');
  const preview=find('[data-studio-preview]');
  const previewStatus=find('[data-board-preview-status]');
  const verification=find('[data-board-verification]');
  const draft=find('[data-board-draft]');
  const checkItems=find('[data-board-checks]');
  const notes=find('[data-studio-project-notes]');
  const message=find('[data-studio-project-message]');
  const buttons=[...root.querySelectorAll('[data-board-verify]')];
  const runButton=find('[data-studio-run-board]');
  const resetButton=find('[data-board-reset]');
  const undoButton=find('[data-board-undo]');
  const indentButton=find('[data-board-indent]');
  const outdentButton=find('[data-board-outdent]');
  const options={signal};
  const language=()=>active==='js'?'javascript':active;
  const paint=bindCodePaint({source,gutter:find('[data-code-lines]'),paint:find('[data-code-paint]'),print:find('[data-code-print]'),signal});
  bindCodingEditorTyping(source,{language,indentButton,outdentButton,signal});
  let active='js', starter, files, undo, running, outcomes=[];
  let token, previewTimer;
  let records=decodeBoardRecords(readStorage(previewKey)) ?? decodeBoardRecords(readStorage(boardStorage)) ?? boardExamples;

  function selectPane(pane) {
    workspace.dataset.boardPane=pane;
    for(const button of root.querySelectorAll('[data-board-pane-target]'))button.setAttribute('aria-pressed',String(button.dataset.boardPaneTarget===pane));
    if(pane==='source')paint(language());
  }

  function selectFile(file) {
    active=file;
    if(files)source.value=files[file];
    source.scrollTop=0;
    source.scrollLeft=0;
    find('[data-board-filename]').textContent=filenames[file];
    for(const tab of root.querySelectorAll('[data-studio-source-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.studioSourceTab===file));
    paint(language());
  }

  function saveDraft(text='草稿已保存，运行预览可应用修改。') {
    draft.textContent=writeStorage(draftKey,files) ? text : '当前浏览器无法保存草稿，本页内仍可编辑和下载。';
  }

  function runPreview(focus=false) {
    if(!files)return;
    if(focus) {
      selectPane('preview');
      find('#studio-demo-title').focus({preventScroll:true});
    }
    token=boardFrameToken();
    previewStatus.textContent='正在运行';
    viewport.clearTimeout(previewTimer);
    previewTimer=viewport.setTimeout(()=>{previewStatus.textContent='预览未完成初始化';},3500);
    preview.srcdoc=boardDocument(files,{mode:'preview',token,seed:JSON.stringify(records)});
  }

  function receivePreview(event) {
    if(event.source!==preview.contentWindow || !token || event.data?.token!==token)return;
    const {kind,value}=event.data;
    if(kind==='board-save') {
      const next=decodeBoardRecords(value);
      if(next) {
        records=next;
        if(!writeStorage(previewKey,next))previewStatus.textContent='本次预览记录未保存到浏览器';
      }
    } else if(kind==='board-ready' || kind==='board-error') {
      viewport.clearTimeout(previewTimer);
      previewStatus.textContent=kind==='board-ready'?'预览已更新':String(value).slice(0,500);
    }
  }
  viewport.addEventListener('message',receivePreview,options);

  function clearVerification(messageText='源码已修改，请重新验收。') {
    running?.abort();
    running=undefined;
    outcomes=[];
    checkItems.innerHTML=checkRows();
    verification.textContent=messageText;
    buttons.forEach(button=>{button.disabled=!files;});
  }

  async function inspect() {
    if(running || !files)return;
    selectPane('acceptance');
    const job=new AbortController();
    running=job;
    outcomes=[];
    checkItems.innerHTML=checkRows();
    verification.textContent='正在用独立测试数据验收。';
    buttons.forEach(button=>{button.disabled=true;});
    const heading=find('#studio-check-title');
    heading.scrollIntoView({block:'nearest'});
    heading.focus({preventScroll:true});
    try {
      const result=await verifyBoard(owner,files,job.signal);
      if(running!==job || !result)return;
      outcomes=result;
      checkItems.innerHTML=checkRows(result);
      verification.textContent=result.filter(item=>item.passed).length+' / '+boardChecks.length+' 项通过';
    } catch {
      if(running===job)verification.textContent='未能完成自动验收。请检查预览报错后重试。';
    } finally {
      if(running===job) {
        running=undefined;
        buttons.forEach(button=>{button.disabled=false;});
      }
    }
  }

  fetch(boardFile,{signal}).then(response=>{
    if(!response.ok)throw new Error('模板未能读取');
    return response.text();
  }).then(template=>{
    if(signal.aborted)return;
    starter=extractBoardFiles(template);
    if(!starter)throw new Error('无法拆出 HTML、CSS 和 JavaScript');
    files=restoreDraft(starter);
    source.disabled=false;
    runButton.disabled=false;
    resetButton.disabled=false;
    buttons.forEach(button=>{button.disabled=false;});
    selectFile(active);
    draft.textContent='在浏览器中保存草稿。';
    runPreview();
  }).catch(error=>{if(!signal.aborted)draft.textContent=error.message+'。可以下载原模板。';});

  root.addEventListener('click',event=>{
    const pane=event.target.closest('[data-board-pane-target]')?.dataset.boardPaneTarget;
    if(pane){selectPane(pane);return;}
    const file=event.target.closest('[data-studio-source-tab]')?.dataset.studioSourceTab;
    if(file){selectFile(file);return;}
    if(event.target.closest('[data-studio-run-board]')){runPreview(true);return;}
    if(event.target.closest('[data-board-verify]')){void inspect();return;}
    if(event.target.closest('[data-board-download]') && files) {
      event.preventDefault();
      draft.textContent=downloadText('index.html',boardDocument(files),'text/html')
        ? '已下载当前 HTML。' : '当前浏览器无法保存下载。';
      return;
    }
    if(event.target.closest('[data-board-reset]') && files) {
      undo={...files};
      files={...starter};
      undoButton.hidden=false;
      selectFile(active);
      clearVerification();
      saveDraft('已恢复模板。撤销可找回修改。');
      return;
    }
    if(event.target.closest('[data-board-undo]') && undo) {
      files=undo;
      undo=undefined;
      undoButton.hidden=true;
      selectFile(active);
      clearVerification();
      saveDraft('已撤销恢复，草稿已保存。');
      return;
    }
    if(event.target.closest('[data-studio-export]')) {
      const appendix=outcomes.length?'\n## 自动验收\n\n'+outcomes.map(item=>
        '- '+item.label+' · '+(item.passed?'通过':'待修改')+'。'+item.actual).join('\n')+'\n':'';
      message.textContent=downloadText('学习任务看板-验收记录.md',projectAcceptanceText(state)+appendix,'text/markdown')
        ? '已导出验收记录。' : '当前浏览器未能下载。';
    }
  },options);

  source.addEventListener('input',()=>{
    if(!files)return;
    files[active]=source.value;
    paint(language());
    clearVerification();
    saveDraft();
  },options);
  source.addEventListener('keydown',event=>{
    if(event.key==='Enter' && (event.ctrlKey||event.metaKey) && !event.isComposing) {
      event.preventDefault();
      runPreview(true);
    }
  },options);
  root.addEventListener('change',event=>{
    const id=event.target.dataset.studioProjectStep;
    if(!id)return;
    state.project[id]=event.target.checked;
    const count=projectSteps.filter(step=>state.project[step.id]).length;
    find('[data-studio-project-progress]').textContent='已自查 '+count+' / '+projectSteps.length;
    message.textContent=saveState(state)?'':'当前浏览器无法保存自查进度。';
    if(count===projectSteps.length)onComplete();
  },options);
  notes.addEventListener('input',()=>{
    state.notes=notes.value.slice(0,500);
    message.textContent=saveState(state)?'':'当前浏览器无法保存验收记录。';
  },options);
  signal.addEventListener('abort',()=>{running?.abort();viewport.clearTimeout(previewTimer);},{once:true});
}
