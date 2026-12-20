import { esc, icon } from '../components/ui.js';
import { saveText, verifyText } from '../tools/intro-text.js';
import { runTerminalLine, terminalInitialState, terminalDataPath } from '../tools/terminal-files.js';

export const fileLessons = {
  editor: {
    title:'保存一行中文', symbol:'save', steps:['输入文字','选择编码','刷新预览'],
    hint:'在正文输入“你好”。网页按 UTF-8 读取，试试不同编码保存后再刷新。', check:'刷新网页',
    sample:'<strong>index.html</strong><b>你好</b>',
    body:`<div class="ip-editor">
        <label class="ip-field" for="intro-text">正文<input id="intro-text" type="text" maxlength="24" placeholder="输入你好"
          aria-describedby="intro-hint" autocomplete="off" spellcheck="false"></label>
        <label for="intro-encoding">保存编码<select id="intro-encoding">
          <option value="utf-16le">UTF-16LE</option><option value="utf-8">UTF-8</option>
        </select></label>
        <button type="button" data-intro-save>${icon('save')}保存</button>
      </div>
      <div class="ip-byte-box">
        <div data-bytes aria-label="保存的字节"></div>
        <div class="ip-readback"><strong data-byte-count></strong>
          <span>网页预览 <b data-page-text></b></span></div>
      </div>`,
  },
  terminal: {
    title:'读出学习记录', symbol:'terminal', steps:['列出目录','进入目录','读取文件'],
    hint:'点击示例填入命令，再按回车或点「执行」。ls 会列出当前位置的文件和目录。', check:'核对结果',
    sample:'<strong>目标文件</strong><b>data/study.json</b>',
    body:`<div class="ip-terminal">
        <div class="ip-terminal-title"><i aria-hidden="true"></i>模拟 Bash 终端</div>
        <div class="ip-cwd">当前位置 <strong data-cwd></strong></div>
        <pre role="log" aria-label="终端输出" tabindex="0" data-intro-output></pre>
        <div class="ip-command"><label class="ip-field" for="intro-command">
          <span aria-hidden="true">$</span><span class="sr-only">命令</span>
          <input id="intro-command" type="text" maxlength="200" autocomplete="off" spellcheck="false" autocorrect="off"
            aria-describedby="intro-hint" autocapitalize="off" placeholder="输入一条命令">
        </label><button type="button" data-intro-run>${icon('play')}执行</button></div>
      </div>
      <div class="ip-example">填入示例<button type="button" data-suggest></button></div>`,
  },
};

export function mountTextEditor(panel,feedback) {
  const find = selector=>panel.querySelector(selector);
  const text = find('#intro-text');
  const encoding = find('#intro-encoding');
  const preview = find('[data-page-text]');
  let file;

  function bytes() {
    find('[data-bytes]').innerHTML = file?.count ? file.groups.map(({character,bytes}) =>
      '<div><b>'+esc(character===' '?'空格':character)+'</b><span>'
        +bytes.map(n=>n.toString(16).toUpperCase().padStart(2,'0')).join(' ')+'</span></div>'
    ).join('') : '保存后查看字节';
    find('[data-byte-count]').textContent = file ? file.count+' 字节 · '+file.encoding.toUpperCase() : '尚未保存';
  }
  function save() {
    file = saveText(text.value,encoding.value);
    bytes();
    feedback(3,'已保存。刷新网页，看看浏览器如何按 UTF-8 读取这些字节。');
  }
  function changed() {
    feedback(text.value ? 2 : 1, text.value ? '改动尚未保存。选择编码，再点「保存」。' : fileLessons.editor.hint);
  }
  encoding.addEventListener('change',changed);
  return {
    reset() {
      file = undefined;
      encoding.selectedIndex = 0;
      preview.textContent = '等待刷新';
      bytes();
    },
    changed,
    save,
    check() {
      const result = verifyText(file,text.value,encoding.value);
      preview.textContent = file ? (file.preview.replaceAll('\0','␀') || '（空白）') : '尚未保存';
      feedback(result.step,result.message,result.ok?'ok':'error');
    },
  };
}

export function mountTerminal(panel,feedback) {
  const find = selector=>panel.querySelector(selector);
  const prompt = find('#intro-command');
  const example = find('[data-suggest]');
  const log = find('[data-intro-output]');
  let state, last;
  const history = [];

  function update() {
    const {cwd,progress} = state;
    find('[data-cwd]').textContent = cwd;
    if (progress<2) {
      example.textContent = cwd==='/workspace' ? (progress===0 ? 'ls' : 'cd "lesson files"') : 'cd /workspace';
    } else if (cwd==='/workspace/lesson files') example.textContent = 'cat data/study.json';
    else if (cwd==='/workspace/lesson files/data') example.textContent = 'cat study.json';
    else example.textContent = 'cd "/workspace/lesson files"';
  }
  function report(verify) {
    const {progress} = state;
    const read = last?.ok && last.operation==='read' && last.target===terminalDataPath;
    const step = Math.min(progress+1,3);
    if (verify && prompt.value.trim()) return feedback(step,'输入框里还有一条命令，请先执行。','error');
    if (progress===3 && read) {
      return verify ? feedback(3,'已读到 [15, 0, 25]。文件名以 .json 结尾，下一节去浏览器验收网页。','ok')
        : feedback(3,'已读出三个用时。点「核对结果」检查是否打开了目标文件。');
    }
    const command = example.textContent;
    const guidance = command==='ls' ? '输入 ls 查看当前目录中的文件和文件夹。'
      : command==='cd /workspace' ? '输入 cd /workspace 回到练习起点。'
      : command.startsWith('cd ') ? '输入 '+command+' 进入目录。名称里有空格，要加英文双引号。'
      : '输入 '+command+' 读取文件。留意文件名，末尾没有 .txt。';
    const message = last?.ok===false ? last.message+' ' : '';
    feedback(step,message+guidance,verify || message ? 'error' : 'hint');
  }
  function run() {
    const line = prompt.value;
    if (!line.trim()) return feedback(Math.min(state.progress+1,3),'请先输入一条命令，或点下方示例填入。','error');
    last = runTerminalLine(state,line);
    state = last.state;
    history.push('$ '+line+'\n'+(last.lines.join('\n') || last.message));
    if (history.length>8) history.shift();
    log.textContent = history.join('\n');
    log.scrollTop = log.scrollHeight;
    prompt.value = '';
    update();
    report(false);
  }
  function changed() {
    feedback(Math.min(state.progress+1,3),'按回车或点「执行」运行这一行。');
  }
  example.addEventListener('click',()=>{
    prompt.value = example.textContent;
    prompt.focus({preventScroll:true});
    changed();
  });
  find('[data-intro-run]').addEventListener('click',run);
  return {
    reset() {
      state = terminalInitialState('bash');
      history.length = 0;
      log.textContent = '用 ls 查看工作目录。';
      last = undefined;
      update();
    },
    changed,
    run,
    check() { report(true); },
  };
}
