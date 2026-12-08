import { icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import {
  pipelineKinds, pipelineMaxInstructions, pipelinePracticeCodingHref, pipelinePracticeFrames,
  pipelinePracticePresets, pipelinePracticeReplayHref, pipelineStages, validPipelineInput,
} from '../tools/pipeline-practice.js';
import { bindPlayback, playbackMarkup } from './playback.js';

const [defaultPreset] = pipelinePracticePresets;
const firstStep = 4;
const lesson = '#/learn/cs-architecture/cs-architecture-5';
const stageLabels = { IF:'取指', ID:'译码', EX:'执行', MEM:'访存', WB:'写回' };
const kindLabels = { alu:'运算', load:'读取', store:'写存', branch:'分支' };
const kindCodes = { alu:'ALU',load:'LD',store:'ST',branch:'BR' };
const notation = index => 'ABCDEFGH'[index];
const registers = Array.from({length:16},(_,index) => [index,'r'+index]);
const writesRegister = kind => kind === 'alu' || kind === 'load';
let counter = 0;

function codeLink() {
  return '<a class="pipe-code" data-pipe-coding href="' + pipelinePracticeCodingHref(defaultPreset.input,firstStep) + '">'
    + icon('code') + '用代码复算' + icon('arrow') + '</a>';
}

export function pipelinePracticePage(back, related) {
  return '<article class="page pipe-page" data-lab="pipelineCycle"><nav class="pipe-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/systems',icon('flask')+'系统实验','text-link') + back + '</nav>'
    + '<header class="pipe-hero"><div class="pipe-hero-copy"><h1>五级指令流水线</h1>'
    + '<p>逐拍核对停顿与作废。</p><div class="pipe-actions">'
    + link(lesson,icon('book')+'学流水线原理','pipe-lesson') + codeLink() + '</div></div>'
    + '<picture><source media="(max-width:680px)" srcset="assets/pipeline-shiji-mobile.webp" width="564" height="370">'
    + '<img src="assets/pipeline-shiji.webp" width="1350" height="450" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function pipelinePracticeThumbnail() {
  return '<img src="assets/series-pipeline.webp" width="545" height="147" alt="" loading="lazy" decoding="async">';
}

function options(items,value) {
  return items.map(([id,label]) => '<option value="' + id + '"' + (id === value ? ' selected' : '') + '>' + label + '</option>').join('');
}

function selectColumn(label,key,choices,value,disabled = false) {
  return '<label><span>' + label + '</span><select data-pipe-' + key + (disabled ? ' disabled' : '')
    + '>' + options(choices,value) + '</select></label>';
}

function tabularInstructions(program) {
  return program.map((instruction,index) => {
    const { kind, reads, write, target } = instruction;
    const successors = program.flatMap((_,destination) => destination >= index+2 ? [[destination,notation(destination)]] : []);
    return '<fieldset data-pipe-instruction="' + index + '"><legend>指令 ' + notation(index) + '</legend>'
      + selectColumn('类型','kind',pipelineKinds.map(value => [value,kindLabels[value]]),kind)
      + selectColumn('读取 1','read-one',[['','无'],...registers],reads[0] ?? '')
      + selectColumn('读取 2','read-two',[['','无'],...registers],reads[1] ?? '')
      + selectColumn('写回','write',registers,write ?? 0,!writesRegister(kind))
      + selectColumn('跳转到','target',[['','顺序执行'],...successors],target ?? '',kind !== 'branch') + '</fieldset>';
  }).join('');
}

function settingsMarkup(id) {
  return '<aside class="pipe-settings" aria-labelledby="' + id + '-settings"><h2 id="' + id + '-settings">'
    + icon('settings') + '程序与硬件</h2><div class="pipe-presets" role="group" aria-label="示例程序">'
    + pipelinePracticePresets.map(({ id,label }) =>
      '<button type="button" data-pipe-preset="' + id + '" aria-pressed="false">' + label + icon('arrow') + '</button>').join('')
    + '</div><fieldset class="pipe-flags"><legend class="sr-only">硬件设置</legend>'
    + '<label><input type="checkbox" data-pipe-forward>开启转发</label>'
    + '<label><input type="checkbox" data-pipe-port>共享访存端口</label></fieldset>'
    + '<details class="pipe-editor" data-pipe-edit><summary>' + icon('file') + '编辑指令表</summary>'
    + '<p>分支去向为已知条件。选前方隔至少一条的指令，或让程序顺序继续。</p>'
    + '<form><div class="pipe-instructions" data-pipe-instructions></div><div class="pipe-edit-actions">'
    + '<button type="button" data-pipe-add>添加指令</button><button type="button" data-pipe-remove>移除末条</button>'
    + '<button type="submit" class="pipe-primary" data-pipe-apply>应用指令</button></div></form></details>'
    + '<p data-pipe-edit-status class="pipe-status" role="status"></p></aside>';
}

function stageCards() {
  return pipelineStages.map(stage => '<section aria-label="' + stage + ' ' + stageLabels[stage] + '" data-pipe-stage="' + stage
    + '" data-pipe-status="empty"><h3><strong>' + stage + '</strong><span>' + stageLabels[stage] + '</span></h3>'
    + '<p data-pipe-slot>—</p></section>').join('');
}

function counterCell(key, title, glyph) {
  return '<div><dt>' + icon(glyph) + title + '</dt><dd data-pipe-' + key + '>0</dd></div>';
}

function workbenchMarkup(id, inline, canSave) {
  return '<div class="pipe-workbench" data-pipe-workbench>'
    + (inline ? '<div class="pipe-actions">' + codeLink() + '</div>' : '')
    + '<div class="pipe-layout"><div class="pipe-visual"><section class="pipe-board" data-pipe-step="0" aria-label="指令阶段">'
    + '<header><h2>' + icon('clock') + '<span data-pipe-cycle-title>第 0 拍</span></h2>'
    + '<button class="pipe-jump" type="button" data-pipe-jump>改程序 ' + icon('arrow') + '</button></header>'
    + '<div class="pipe-stages">' + stageCards() + '</div></section>' + playbackMarkup(id)
    + '<div class="pipe-event" data-pipe-event="idle" role="status">' + icon('wave') + '<p data-pipe-explanation></p></div>'
    + '<dl class="pipe-counts">' + counterCell('retired','退休','check') + counterCell('data-stalls','数据停顿','clock')
    + counterCell('port-stalls','端口停顿','layers') + counterCell('flushed','作废','close') + '</dl>'
    + '<p class="pipe-completed"><strong>退休顺序</strong> <span data-pipe-completed>—</span></p></div>'
    + settingsMarkup(id)
    + '<section class="pipe-matrix" aria-labelledby="' + id + '-matrix"><h2 id="' + id + '-matrix">'
    + icon('table') + '指令 × 拍次</h2><p>选一个拍次，可查看该拍的五级状态。</p>'
    + '<div class="pipe-matrix-scroll" data-pipe-matrix></div></section></div>'
    + '<div class="pipe-footer-actions"><a class="text-link" data-pipe-replay>' + icon('route') + '本拍回放</a>'
    + '<button type="button" data-pipe-download>' + icon('download') + '下载时序记录</button></div>'
    + '<p data-pipe-download-status class="pipe-status" role="status"></p>'
    + '<details class="pipe-notes"><summary>实验条件</summary>'
    + '<p>顺序单发射，五级各一拍，取指和访存都只用一拍。寄存器可以在写回当拍被译码读取。'
    + ' 模型只推演指令时序，退休表示有效指令完成最后一级，存储与分支也计入。</p>'
    + '<p>分支默认预测为顺序执行，在 EX 确定跳转。跳转优先处理，其余同拍冲突先计数据停顿，再计端口停顿。</p></details>'
    + (canSave ? '<details class="pipe-notes"><summary>记录你的观察</summary><label for="' + id + '-note">'
      + '写下一拍停顿或作废及其原因。</label><textarea rows="2" maxlength="800" id="' + id + '-note" data-pipe-note></textarea>'
      + '<button type="button" data-pipe-save>保存实验记录</button><p data-pipe-save-status class="pipe-status" role="status"></p></details>' : '')
    + '</div>';
}

function stageFor(frame, index) {
  if (frame.clear.includes(index)) return '作废';
  const stage = pipelineStages.find(key => frame.slots[key] === index);
  return stage === 'ID' && frame.stopped === 'data' ? '等候' : stage ?? '';
}

function renderMatrix(root, frames, { program }) {
  root.innerHTML = '<table><thead><tr><th scope="col">指令</th><th scope="col">类型</th>'
    + frames.map(({ step }) => '<th scope="col" data-pipe-column="' + step + '"><button type="button" data-pipe-frame="'
      + step + '" aria-label="第 ' + step + ' 拍">' + step + '</button></th>').join('') + '</tr></thead><tbody>'
    + program.map(({kind},index) => '<tr><th scope="row">' + notation(index) + '</th><td>' + kindCodes[kind] + '</td>'
      + frames.map(frame => {
        const phase = stageFor(frame,index);
        return '<td data-pipe-column="' + frame.step + '">' + (phase
          ? '<span data-pipe-phase="' + phase + '">' + phase + '</span>' : '—') + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
}

function frameMessage(frame, lastStep, program) {
  const { stopped, waitingRegister, clear, slots, step } = frame;
  if (stopped === 'redirect') return '分支在 EX 跳往 ' + notation(program[slots.EX].target)
    + (clear.length ? '，本拍作废 ' + clear.map(notation).join('、') + '。' : '。');
  if (stopped === 'data') return notation(slots.ID) + ' 等待 r' + waitingRegister + '，冻结取指，下一拍 EX 留空。';
  if (stopped === 'port') return notation(slots.MEM) + ' 的 MEM 占用共享端口，IF 下一拍重试。';
  if (step === lastStep) return '本轮完成。没有作废的指令按顺序退休。';
  if (step === 0) return '第一拍开始取指，右边的阶段暂时为空。';
  return slots.WB === null ? '本拍有效指令向下一级推进。' : notation(slots.WB) + ' 完成 WB，可以退休。';
}

function readEditor(form) {
  return [...form.querySelectorAll('[data-pipe-instruction]')].map(row => {
    const field = name => row.querySelector('[data-pipe-' + name + ']').value;
    const kind = field('kind');
    return {
      kind, reads:[field('read-one'),field('read-two')].filter(value => value !== '').map(Number),
      write:writesRegister(kind) ? Number(field('write')) : null,
      target:kind === 'branch' && field('target') !== '' ? Number(field('target')) : null,
    };
  });
}

export function mountPipelinePractice(host, { session, onSuspend, onSave } = {}) {
  const page = host.closest('.pipe-page');
  const restored = session?.parameters?.input;
  let input = validPipelineInput(restored) ? restored : defaultPreset.input;
  let frames = pipelinePracticeFrames(input);
  let example = pipelinePracticePresets.find(preset =>
    pipelinePracticeReplayHref(preset.input,0) === pipelinePracticeReplayHref(input,0))?.id ?? '';
  let saving = false;
  let disposed = false;
  host.innerHTML = workbenchMarkup('pipeline-' + (++counter),!page,onSave);
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const code = (page ?? root).querySelector('[data-pipe-coding]');
  const matrix = q('[data-pipe-matrix]');
  const form = q('[data-pipe-edit] form');
  const editorStatus = q('[data-pipe-edit-status]');
  const note = q('[data-pipe-note]');
  const stageElements = [...root.querySelectorAll('[data-pipe-stage]')];
  const transport = q('.lab-timeline');
  transport.prepend(q('[data-playback="previous"]'),q('[data-playback="next"]'));
  if (note) note.value = session?.observation ?? '';

  function updateEditor(program) {
    q('[data-pipe-instructions]').innerHTML = tabularInstructions(program);
    q('[data-pipe-add]').disabled = program.length >= pipelineMaxInstructions;
    q('[data-pipe-remove]').disabled = program.length <= 1;
  }

  function updateSettings() {
    q('[data-pipe-forward]').checked = input.forward;
    q('[data-pipe-port]').checked = input.singlePort;
    for (const button of root.querySelectorAll('[data-pipe-preset]')) {
      button.setAttribute('aria-pressed',String(button.dataset.pipePreset === example));
    }
  }

  function renderFrame(step) {
    const frame = frames[step];
    const { slots, stopped, clear, completed, retired, dataStalls, portStalls, flushed } = frame;
    q('[data-pipe-step]').dataset.pipeStep = String(step);
    q('[data-pipe-cycle-title]').textContent = '第 ' + step + ' 拍';
    for (const card of stageElements) {
      const stage = card.dataset.pipeStage;
      const index = slots[stage];
      const waiting = stage === 'ID' && stopped === 'data';
      const squashed = index !== null && clear.includes(index);
      card.dataset.pipeStatus = index === null ? 'empty' : squashed ? 'squashed' : waiting ? 'wait' : 'active';
      card.querySelector('[data-pipe-slot]').textContent = index === null ? '—'
        : notation(index) + (squashed ? ' 作废' : '');
    }
    q('[data-pipe-event]').dataset.pipeEvent = stopped ?? (step === frames.length-1 ? 'complete' : 'idle');
    q('[data-pipe-explanation]').textContent = frameMessage(frame,frames.length-1,input.program);
    q('[data-pipe-retired]').textContent = retired;
    q('[data-pipe-data-stalls]').textContent = dataStalls;
    q('[data-pipe-port-stalls]').textContent = portStalls;
    q('[data-pipe-flushed]').textContent = flushed;
    q('[data-pipe-completed]').textContent = completed.length ? completed.map(notation).join(' → ') : '—';
    for (const cell of matrix.querySelectorAll('[data-current]')) cell.removeAttribute('data-current');
    for (const cell of matrix.querySelectorAll('[data-pipe-column="' + step + '"]')) cell.setAttribute('data-current','');
    matrix.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const active = matrix.querySelector('[data-pipe-frame="' + step + '"]');
    active.setAttribute('aria-current','step');
    const activeBox = active.getBoundingClientRect();
    const viewport = matrix.getBoundingClientRect();
    if (activeBox.right > viewport.right) matrix.scrollLeft += activeBox.right - viewport.right + 8;
    if (activeBox.left < viewport.left) matrix.scrollLeft -= viewport.left - activeBox.left + 8;
    code.href = pipelinePracticeCodingHref(input,step);
    q('[data-pipe-replay]').href = pipelinePracticeReplayHref(input,step);
  }

  updateSettings();
  updateEditor(input.program);
  renderMatrix(matrix,frames,input);
  const playback = bindPlayback(root,{
    getMax:()=>frames.length-1,onFrame:renderFrame,interval:690,
    initialStep:session?.step ?? (page ? firstStep : 0),
  });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value = String(playback.state().speed);
  q('[data-playback="reset"]').textContent = '↺ 从头开始';

  function updateInput(next, step, message) {
    input = next;
    frames = pipelinePracticeFrames(next);
    updateSettings();
    renderMatrix(matrix,frames,next);
    playback.seek(step);
    editorStatus.textContent = message;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const next = {...input,program:readEditor(form)};
    if (!validPipelineInput(next)) {
      editorStatus.textContent = '核对寄存器编号与分支去向后再应用。';
      return;
    }
    example = '';
    updateInput(next,0,'已应用指令表，可以从第一拍开始核对。');
  });
  root.addEventListener('change',event => {
    const field = event.target;
    if (field.matches('[data-pipe-forward],[data-pipe-port]')) {
      const singlePort = q('[data-pipe-port]').checked;
      if (example === 'singlePort' || example === 'dualPort') example = singlePort ? 'singlePort' : 'dualPort';
      updateInput({...input,forward:q('[data-pipe-forward]').checked,singlePort},playback.state().step,'已更改硬件设置。');
    } else if (field.matches('[data-pipe-kind]')) {
      const row = field.closest('fieldset');
      row.querySelector('[data-pipe-write]').disabled = !writesRegister(field.value);
      row.querySelector('[data-pipe-target]').disabled = field.value !== 'branch';
    }
  });
  root.addEventListener('click',async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const preset = pipelinePracticePresets.find(item => item.id === button.dataset.pipePreset);
    if (preset) {
      example = preset.id;
      updateEditor(preset.input.program);
      updateInput(preset.input,0,'已载入' + preset.label + '。');
    } else if (button.hasAttribute('data-pipe-jump')) {
      q('[data-pipe-edit]').open = true;
      q('[data-pipe-edit] summary').focus({preventScroll:true});
      q('.pipe-settings').scrollIntoView({block:'start'});
    } else if (button.hasAttribute('data-pipe-frame')) {
      playback.seek(Number(button.dataset.pipeFrame));
    } else if (button.hasAttribute('data-pipe-add') || button.hasAttribute('data-pipe-remove')) {
      const draft = readEditor(form);
      const add = button.hasAttribute('data-pipe-add');
      if (add) draft.push({ kind:'alu',reads:[],write:0,target:null });
      else draft.pop();
      const next = draft.map(item => item.target !== null && item.target >= draft.length ? {...item,target:null} : item);
      updateEditor(next);
      const cleared = next.some((item,index) => item.target !== draft[index].target);
      editorStatus.textContent = '指令表有 ' + next.length + ' 条草稿。'
        + (cleared ? '已清除指向所删指令的跳转。' : '') + '请应用后再运行。';
      if (button.disabled) q('[data-pipe-apply]').focus();
    } else if (button.hasAttribute('data-pipe-download')) {
      playback.pause();
      const data = { kind:'shiji-pipeline-cycle',version:1,input,step:playback.state().step,frames };
      const saved = downloadText('五级流水线时序.json',JSON.stringify(data,null,2)+'\n','application/json');
      q('[data-pipe-download-status]').textContent = saved ? '已下载当前程序和全部拍次。' : '当前浏览器无法下载记录。';
    } else if (onSave && button.hasAttribute('data-pipe-save') && !saving) {
      playback.pause();
      const { step } = playback.state();
      const status = q('[data-pipe-save-status]');
      saving = true;
      button.disabled = true;
      try {
        const saved = await onSave({ type:'pipelineCycle',parameters:{input},
          result:{...frames[step],observation:note.value.trim()} });
        if (!disposed) status.textContent = saved === false ? '保存失败，请下载时序记录。' : '已保存程序、硬件设置与当前周期。';
      } catch {
        if (!disposed) status.textContent = '保存失败，请稍后再试。';
      } finally {
        saving = false;
        if (!disposed) button.disabled = false;
      }
    }
  });

  return () => {
    disposed = true;
    const { step,speed } = playback.state();
    onSuspend?.({ parameters:{input},step,speed,observation:note?.value ?? '' });
    playback.dispose();
    root.remove();
  };
}
