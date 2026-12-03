import { esc, icon, link } from '../components/ui.js';
import {
  intervalCodingHref, intervalDefaultAppointments, intervalMergeTrace, parseAppointments,
} from '../tools/interval-merge.js';
import { bindPlayback, playbackMarkup } from './playback.js';

export const intervalMergeDefinition = {
  label: '设备预约区间合并', subject: 'cs',
  intro: '逐条合并设备预约，区分实际占用时间、重复预约与空档。',
};

const presets = [
  ['course', '课程例题', intervalDefaultAppointments],
  ['gaps', '有空档', [[14,16],[2,8],[5,11]]],
  ['triple', '三重重叠', [[2,8],[0,10],[4,6]]],
];
const inputText = appointments => appointments.map(pair => pair.join(',')).join('\n');
const rangeLabel = ([start,end]) => '[' + start + ',' + end + ')';
const listRanges = ranges => ranges.map(rangeLabel).join('、');

export function intervalMergePage(back, related) {
  return '<article class="page im-page" data-lab="intervalMerge">'
    + '<nav class="im-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/algorithm', icon('flask') + '算法实验', 'text-link')
    + '<span aria-hidden="true">›</span><span aria-current="page">区间合并</span>' + back + '</nav>'
    + '<header class="im-hero"><picture><source media="(max-width:640px)" srcset="assets/interval-merge-shiji-mobile.webp">'
    + '<img src="assets/interval-merge-shiji.webp" width="1280" height="427" alt="" fetchpriority="high"></picture>'
    + '<div><h1>设备预约区间合并</h1><p>沿时间轴核对重叠、相接和空档。</p></div></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function intervalMergeThumbnail() {
  return '<img class="im-thumb" src="assets/interval-merge-shiji-mobile.webp" width="130" height="76" alt="" loading="lazy">';
}

function workbenchMarkup({ id, onSave }) {
  return '<div class="im-workspace" data-interval-workspace>'
    + '<div class="im-layout"><section class="im-timeline" aria-labelledby="' + id + '-timeline-title">'
    + '<div class="im-timeline-heading"><h2 id="' + id + '-timeline-title" tabindex="-1" data-interval-heading>预约时间轴</h2>'
    + '<button type="button" class="im-edit-jump" data-interval-edit>' + icon('settings') + '编辑预约</button></div>'
    + '<div data-interval-chart></div>'
    + '<p class="im-readout" data-interval-current role="status"></p>'
    + '<ol class="im-phases" aria-label="合并过程">'
    + '<li data-interval-phase="0">复制并排序</li><li data-interval-phase="1">扫描合并</li><li data-interval-phase="2">结算</li></ol>'
    + playbackMarkup(id, { extraSettings: '' }) + '</section>'
    + '<section class="im-input-panel" aria-labelledby="' + id + '-input-title">'
    + '<h2 id="' + id + '-input-title">预约记录</h2>'
    + '<div class="im-presets" role="group" aria-label="预约示例">'
    + presets.map(([key,label]) => '<button type="button" data-interval-preset="' + key
      + '" aria-pressed="false">' + label + '</button>').join('') + '</div>'
    + '<form data-interval-form><label for="' + id + '-data">每行填开始分钟和结束分钟</label>'
    + '<textarea id="' + id + '-data" data-interval-editor rows="4" maxlength="360" spellcheck="false"'
    + ' aria-describedby="' + id + '-hint ' + id + '-error"></textarea>'
    + '<p id="' + id + '-hint">例如 9,15 表示第 9 分钟起，到第 15 分钟时结束。最多 12 条。</p>'
    + '<p id="' + id + '-error" class="im-input-error" data-interval-error role="alert"></p>'
    + '<button type="submit" class="im-apply">应用输入</button></form>'
    + '<dl class="im-metrics"><div><dt>已覆盖</dt><dd><output data-interval-occupied>0</output> 分钟</dd></div>'
    + '<div><dt>已重叠</dt><dd><output data-interval-overlap>0</output> 分钟</dd></div></dl>'
    + '<p class="im-counting-note" data-interval-raw></p>'
    + '<p>相接可以合并；同一分钟有两条或更多预约，重叠只计一次。</p>'
    + '<a class="im-code" data-interval-code>' + icon('code') + '用这组预约写代码' + icon('arrow') + '</a>'
    + '<a class="im-replay text-link" data-interval-replay>打开当前步骤的回放链接</a></section></div>'
    + (onSave ? '<section class="im-record"><h2>记录你的观察</h2>'
      + '<label for="' + id + '-note">为什么直接相加会多算？</label>'
      + '<textarea id="' + id + '-note" data-interval-note rows="2" maxlength="800"></textarea>'
      + '<button type="button" data-interval-save>保存实验记录</button><span data-interval-save-status role="status"></span></section>' : '')
    + '</div>';
}

function timeAxis(rows) {
  const earliest = rows.length ? Math.min(...rows.map(row => row.start)) : 0;
  const latest = rows.length ? Math.max(...rows.map(row => row.end)) : 20;
  const roughSpacing = Math.max(1, (latest - earliest) / 4);
  const scale = 10 ** Math.floor(Math.log10(roughSpacing));
  const spacing = [1,2,5,10].find(number => number * scale >= roughSpacing) * scale;
  const start = Math.floor(earliest / spacing) * spacing;
  const end = Math.min(1440, Math.ceil(latest / spacing) * spacing);
  const ticks = [];
  for (let tick = start; tick <= end; tick += spacing) ticks.push(tick);
  if (end - ticks.at(-1) > spacing / 2) ticks.push(end);
  return { ticks, position: minute => 100 * (minute - start) / (end - start) };
}

function bar([start,end], position, type) {
  const left = position(start);
  const width = position(end) - left;
  return '<span class="im-bar im-bar-' + type + '" style="--im-left:' + left + '%;--im-width:' + width + '%"></span>';
}

function timeline(trace, frame) {
  const axis = timeAxis(trace.original);
  const rows = frame.kind === 'original' ? trace.original : trace.sorted;
  const scale = '<div class="im-axis"><span>分钟</span><div class="im-tick-lane">'
    + axis.ticks.map((tick,index) => '<span style="--im-left:' + axis.position(tick)
      + '%"' + (index === 0 ? ' data-im-first' : '') + '>' + tick + '</span>').join('') + '</div></div>';
  const bookings = rows.map((row, index) => {
    const selected = frame.row?.index === row.index;
    const scanned = index < frame.processed;
    const pair = [row.start,row.end];
    return '<li class="im-row" data-interval-row="' + row.index + '"'
      + (selected ? ' aria-current="step"' : '') + '><span><strong>预约 ' + (row.index + 1) + '</strong>'
      + '<small>' + rangeLabel(pair) + '</small></span><div class="im-lane" aria-hidden="true">'
      + bar(pair,axis.position,selected ? 'current' : scanned ? 'seen' : 'waiting') + '</div></li>';
  }).join('');
  const covered = [
    ...frame.finished.map(range => bar(range,axis.position,'finished')),
    ...(frame.active ? [bar(frame.active,axis.position,'active')] : []),
  ];
  const track = (label, bars, ranges) => '<div class="im-row im-summary-row"><span><strong>' + label + '</strong></span>'
    + '<div class="im-lane" aria-hidden="true">' + bars.join('') + '</div>'
    + '<p class="im-range-note">' + (ranges.length ? listRanges(ranges) : '暂无') + '</p></div>';
  const coveredRanges = frame.active ? [...frame.finished,frame.active] : frame.finished;
  return scale + (rows.length ? '<ol class="im-bookings" aria-label="预约记录">' + bookings + '</ol>'
    : '<p class="im-empty">当前没有预约，可以直接结算或输入一组时间。</p>')
    + '<div class="im-summary">' + track(frame.kind === 'complete' ? '合并结果' : '当前合并', covered, coveredRanges)
    + track('重叠分钟', frame.overlapRanges.map(range => bar(range,axis.position,'overlap')), frame.overlapRanges) + '</div>';
}

function renderTimeline(chart, trace, frame, animateOrder) {
  const positions = new Map();
  if (animateOrder) {
    for (const row of chart.querySelectorAll('[data-interval-row]')) {
      positions.set(row.dataset.intervalRow,row.getBoundingClientRect().top);
    }
  }
  chart.innerHTML = timeline(trace,frame);
  if (!positions.size) return;
  for (const row of chart.querySelectorAll('[data-interval-row]')) {
    const before = positions.get(row.dataset.intervalRow);
    const distance = before - row.getBoundingClientRect().top;
    if (Number.isFinite(distance) && distance) {
      row.animate?.([{ transform:'translateY(' + distance + 'px)' }, { transform:'none' }],
        { duration:340,easing:'cubic-bezier(.2,.72,.3,1)' });
    }
  }
}

function explain(frame, previous) {
  const row = frame.row ? '预约 ' + (frame.row.index + 1) + ' ' + rangeLabel([frame.row.start,frame.row.end]) + '。' : '';
  switch (frame.kind) {
    case 'original': return '这是原始记录的顺序。下一步复制记录并按开始分钟排序。';
    case 'sorted': return '已排好副本。开始分钟相同的预约仍按原记录次序处理。';
    case 'start': return '读到' + row + '用它作为第一个待合并时段。';
    case 'touch': return '读到' + row + '起点恰好等于当前终点，两个时段可相接合并。';
    case 'overlap': return '读到' + row + '起点早于当前终点，取较晚的结束时间。';
    case 'gap': return '读到' + row + '它和上一段之间有空档 '
      + rangeLabel([previous.active[1],frame.row.start]) + '，先结算上一段。';
    default: return '所有预约已处理。现在可以核对合并结果和重复预约分钟。';
  }
}

let nextMountId = 0;
export function mountIntervalMerge(host, { session, onSuspend, onSave } = {}) {
  const id = 'interval-' + (++nextMountId);
  const saved = session?.parameters?.appointments;
  let appointments = intervalCodingHref(saved,0) ? saved : intervalDefaultAppointments;
  let trace = intervalMergeTrace(appointments);
  let shownTrace;
  let currentStep = 0;
  let disposed = false;
  let busy = false;
  host.innerHTML = workbenchMarkup({ id, onSave });
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const editor = q('[data-interval-editor]');
  const form = q('[data-interval-form]');
  const chart = q('[data-interval-chart]');
  const timelineHeading = q('[data-interval-heading]');
  const note = q('[data-interval-note]');
  const code = q('[data-interval-code]');
  const replay = q('[data-interval-replay]');
  const error = q('[data-interval-error]');
  const saveStatus = q('[data-interval-save-status]');
  const phaseItems = [...root.querySelectorAll('[data-interval-phase]')];
  editor.value = inputText(appointments);
  if (note) note.value = session?.observation ?? '';

  function render(step) {
    const movedBetweenOrders = (currentStep === 0 && step === 1) || (currentStep === 1 && step === 0);
    const animateOrder = shownTrace === trace && movedBetweenOrders
      && !root.ownerDocument.body.classList.contains('reduce-motion')
      && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    currentStep = step;
    const frame = trace.frames[step];
    root.dataset.intervalKind = frame.kind;
    renderTimeline(chart,trace,frame,animateOrder);
    shownTrace = trace;
    q('[data-interval-current]').textContent = explain(frame,trace.frames[step-1]);
    q('[data-interval-occupied]').textContent = String(frame.occupied);
    q('[data-interval-overlap]').textContent = String(frame.overlap);
    const raw = trace.sorted.slice(0,frame.processed).reduce((sum,row) => sum + row.end - row.start,0);
    q('[data-interval-raw]').textContent = '已读时段直接相加为 ' + raw + ' 分钟。';
    code.href = intervalCodingHref(appointments,step);
    replay.href = '#/experiments/intervalMerge/replay/' + code.getAttribute('href').split('/').at(-1);
    const phase = frame.kind === 'complete' ? 2 : frame.processed ? 1 : 0;
    for (const [index,item] of phaseItems.entries()) {
      if (index === phase) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    }
  }

  const playback = bindPlayback(root, {
    getMax: () => trace.frames.length-1, onFrame: render,
    initialStep: session?.step ?? 0, interval: 850,
  });
  playback.speed(session?.speed ?? 1);
  q('[data-playback-speed]').value = playback.state().speed;
  const presetButtons = [...root.querySelectorAll('[data-interval-preset]')];
  function syncPresets() {
    for (const [index,button] of presetButtons.entries()) {
      button.setAttribute('aria-pressed',String(inputText(presets[index][2]) === inputText(appointments)));
    }
  }
  syncPresets();

  function load(next) {
    appointments = next;
    trace = intervalMergeTrace(next);
    editor.value = inputText(next);
    editor.removeAttribute('aria-invalid');
    error.textContent = '';
    if (saveStatus) saveStatus.textContent = '';
    syncPresets();
    playback.reset();
  }

  const apply = event => {
    event.preventDefault();
    const parsed = parseAppointments(editor.value);
    if (parsed.error) {
      playback.pause();
      editor.setAttribute('aria-invalid','true');
      error.textContent = parsed.error + ' 时间轴仍显示上次应用的记录。';
      editor.focus();
      return;
    }
    load(parsed.appointments);
    if (globalThis.matchMedia?.('(max-width: 810px)').matches) {
      timelineHeading.scrollIntoView({block:'start',behavior:'instant'});
      timelineHeading.focus({preventScroll:true});
    }
  };

  const action = async event => {
    if (event.target.closest('[data-interval-edit]')) {
      form.scrollIntoView({block:'start',behavior:'instant'});
      editor.focus({preventScroll:true});
      return;
    }
    const preset = event.target.closest('[data-interval-preset]')?.dataset.intervalPreset;
    if (preset) {
      load(presets.find(([key]) => key === preset)[2]);
      return;
    }
    const save = event.target.closest('[data-interval-save]');
    if (!save || !onSave || busy) return;
    playback.pause();
    busy = true;
    save.disabled = true;
    const frame = trace.frames[currentStep];
    try {
      const savedRecord = await onSave({
        type:'intervalMerge',
        parameters:{appointments:appointments.map(pair => [...pair])},
        result:{
          step:currentStep,occupied:frame.occupied,overlap:frame.overlap,
          ranges:frame.active ? [...frame.finished,frame.active] : frame.finished,
          observation:note.value.trim(),
        },
      });
      if (!disposed) saveStatus.textContent = savedRecord === false ? '保存失败，请稍后重试。' : '已保存当前步骤和读数。';
    } catch {
      if (!disposed) saveStatus.textContent = '保存失败，请稍后重试。';
    } finally {
      busy = false;
      if (!disposed) save.disabled = false;
    }
  };
  form.addEventListener('submit',apply);
  root.addEventListener('click',action);
  return () => {
    if (disposed) return;
    disposed = true;
    onSuspend?.({
      parameters:{appointments},step:currentStep,speed:playback.state().speed,observation:note?.value ?? '',
    });
    playback.dispose();
    form.removeEventListener('submit',apply);
    root.removeEventListener('click',action);
    root.remove();
  };
}
