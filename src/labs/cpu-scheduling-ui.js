import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { schedulingScenarioForChapter } from './simulation-session-key.js';
export { schedulingScenarioForChapter } from './simulation-session-key.js';
import { siteName } from '../core/brand.js';
import { storeSchedulingCodingCase } from '../tools/coding-lab-bridge.js';
import { nextSchedulingDispatch, parseSchedulingWorkload, schedulingFrameAtTime, schedulingScenarios, simulateScheduling } from '../tools/cpu-scheduling.js';
import { schedulingCodingHref, schedulingExerciseId, schedulingLogCase, schedulingReplayHref, schedulingWorkloadText as configText } from '../tools/scheduling-coding-bridge.js';
import { bindPlayback } from './playback.js';

const labId = 'scheduler';
const legacyScenario = schedulingScenarios[0];
const codingHref = '#/code/' + schedulingExerciseId + '/trace';
const modes = {fcfs:'先来先服务', 'round-robin':'时间片轮转'};
const modeAbbreviations = {fcfs:'FCFS', 'round-robin':'RR'};


export function schedulingRecordKey(record) {
  return record?.type === 'scheduler' && typeof record.at === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(record.at)
    ? encodeURIComponent(record.at) : null;
}

export function cpuSchedulingPage(back, related) {
  return '<div class="page scheduling-page" data-lab="scheduler">'
    + '<header class="sc-hero"><div><h1>进程调度<wbr>推演台</h1>'
    + '<p>把两种策略放在同一时钟下比较。</p></div>'
    + '<picture><source media="(max-width:780px)" srcset="assets/cpu-scheduling-clock-mobile.webp">'
    + '<img src="assets/cpu-scheduling-clock.webp" width="730" height="190" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="sc-crumb" aria-label="实验位置">' + link('#/computer-visual', icon('flask') + '可视化实验','text-link') + back + '</nav>'
    + '<div id="simulation-host"></div>' + related + '</div>';
}

const milliseconds = value => value === null ? '—' : value + ' ms';
const taskIndex = (tasks,id) => tasks.findIndex(task => task.id === id);
const taskBadge = (tasks,id) => '<span class="sc-job sc-job-' + taskIndex(tasks,id) + '">' + esc(id) + '</span>';
const activeTable = (headers,rows) => '<table><thead><tr>'
  + headers.map(title => '<th scope="col">' + title + '</th>').join('') + '</tr></thead><tbody>'
  + rows + '</tbody></table>';
const row = values => '<tr><th scope="row">' + values[0] + '</th>'
  + values.slice(1).map(value => '<td>' + value + '</td>').join('') + '</tr>';

function settings() {
  return '<section class="sc-settings" aria-label="调度设置"><form data-sc-form>'
    + '<label for="sc-scenario"><span>任务记录</span><select id="sc-scenario">'
    + schedulingScenarios.map(({id,label}) => '<option value="' + esc(id) + '">' + esc(label) + '</option>').join('')
    + '<option value="custom">自定义任务</option></select></label>'
    + '<fieldset class="sc-modes"><legend class="sr-only">调度策略</legend>'
    + Object.keys(modes).map(id => '<label><input type="radio" name="sc-mode" value="' + id + '"><span>'
      + modeAbbreviations[id] + '</span></label>').join('') + '</fieldset>'
    + '<div class="sc-quantum"><label for="sc-quantum">RR 时间片</label><select id="sc-quantum">'
    + [1,2,3,4,5,6].map(value => '<option value="' + value + '">' + value + ' ms</option>').join('') + '</select></div>'
    + '<details class="sc-edit"><summary>编辑任务记录</summary><label class="sr-only" for="sc-input">任务定义</label>'
    + '<textarea id="sc-input" rows="3" maxlength="260" aria-describedby="sc-format sc-error" spellcheck="false"></textarea>'
    + '<p id="sc-format">每行填任务名、到达、CPU/I/O 时长，例如 A 0 2/5/2。</p>'
    + '<button type="submit">应用任务</button><p id="sc-error" role="status"></p></details></form>'
    + '<details class="sc-workload"><summary>查看任务定义</summary><div data-sc-tasks></div><p data-sc-scenario-note></p></details></section>';
}

function board(onSave) {
  return '<div class="sc-board"><section class="sc-controls" aria-label="事件回放">'
    + '<h2>事件回放</h2><div class="sc-replay-buttons" role="group" aria-label="播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">播放</button></div>'
    + '<strong data-sc-time aria-label="当前时刻">0 ms</strong>'
    + '<div class="sc-track"><label for="sc-progress">事件 <output data-playback-position for="sc-progress"></output></label>'
    + '<input id="sc-progress" data-playback-range type="range" min="0" max="0" value="0"></div></section>'
    + '<section class="sc-timeline" aria-labelledby="sc-timeline-heading"><div class="sc-lane-heading"><h2 id="sc-timeline-heading">同一时钟下的调度</h2>'
    + '<label><input type="checkbox" data-sc-full-timeline>显示完整轨迹</label></div>'
    + '<div data-sc-chart></div><p class="sc-notice" data-sc-notice role="status"></p><dl class="sc-states" data-sc-states></dl></section>'
    + '<section class="sc-prediction" aria-labelledby="sc-forecast-heading"><h2 id="sc-forecast-heading">谁会下一次获得 CPU？</h2>'
    + '<p data-sc-forecast-prompt></p><form data-sc-forecast><fieldset data-sc-guesses><legend class="sr-only">预测获得 CPU 的任务</legend></fieldset>'
    + '<button type="submit" data-sc-forecast-check>核对预测</button><p class="sc-forecast-result" data-sc-forecast-result role="status"></p></form></section>'
    + '<section class="sc-metrics"><h2>对照首次响应和周转</h2><div data-sc-metrics></div>'
    + '<p>首次响应从到达算到第一次运行。周转从到达算到完成，包含 CPU 用时、就绪等待和 I/O 阻塞。</p></section>'
    + '<section class="sc-comparison"><h2>同一组任务的策略对照</h2><div data-sc-comparison></div>'
    + '<p>对照统计使用完整轨迹。只有时间片轮转使用所选时间片。</p></section>'
    + '<section class="sc-work"><h2>记录与复算</h2><p>练习根据完整调度日志，计算每个任务的首次响应、周转和 CPU 用时。</p>'
    + '<div class="sc-actions">' + link(codingHref,'用运行日志做编程练习 ' + icon('arrow'),'sc-code')
    + '<button type="button" data-sc-export>' + icon('download') + '下载编程用日志</button>'
    + '<button type="button" data-sc-share>复制当前帧链接</button><button type="button" data-playback="reset">回到开头</button>'
    + '<input class="sc-share-input" data-sc-share-url aria-label="当前帧链接" readonly hidden><p data-sc-share-status role="status"></p></div>'
    + '<label for="sc-note">记录你的观察</label><textarea id="sc-note" rows="2" maxlength="800"></textarea>'
    + (onSave ? '<button type="button" data-sc-save>保存实验记录</button><span data-sc-save-status role="status"></span>' : '')
    + '</section></div>';
}

function describeEvent({kind,task,until}) {
  const sentences = {
    wake: () => task + ' 设备操作完成，重新就绪',
    run: () => task + ' 获得 CPU',
    block: () => task + ' 等待设备至 ' + until + ' ms',
    expire: () => task + ' 时间片耗尽，排到就绪队尾',
    finish: () => task + ' 已完成',
    idle: () => 'CPU 空闲',
  };
  return sentences[kind]();
}

function describeFrame({events}) {
  const arrivals = events.filter(event => event.kind === 'arrive').map(event => event.task);
  const clauses = events.filter(event => event.kind !== 'arrive').map(describeEvent);
  if (arrivals.length) clauses.unshift(arrivals.join('、') + ' 到达并进入就绪队列');
  return clauses.join('。') + '。';
}

function renderTimeline(report, time, tasks, duration, full) {
  const {timeline} = report;
  const percent = time => (100 * time / duration).toFixed(4);
  const elapsed = full ? timeline : timeline.filter(segment => segment.start < time)
    .map(({task,start,end}) => ({task,start,end:Math.min(end,time)}));
  const bars = elapsed.map(({task,start,end}) => {
    const width = percent(end - start);
    const tone = task === null ? 'sc-bar-idle' : 'sc-job-' + taskIndex(tasks,task);
    return '<span class="sc-bar ' + tone + '" style="--start:' + percent(start) + '%;--size:' + width + '%"'
      + ' title="' + esc((task ?? '空闲') + ' ' + start + '–' + end + ' ms') + '">'
      + (Number(width) >= 6 ? esc(task ?? '空闲') : '') + '</span>';
  }).join('');
  const stride = Math.max(1, Math.ceil(duration / 7));
  const anchors = [0];
  for (let index = stride; index < duration - duration / 10; index += stride) anchors.push(index);
  anchors.push(duration);
  const ticks = anchors.map(value => '<span class="sc-tick'
    + (value === 0 ? ' sc-tick-first' : value === duration ? ' sc-tick-last' : '')
    + (value === time ? ' sc-tick-now' : '') + '" style="--start:' + percent(value) + '%">' + value + '</span>').join('');
  const ariaLabel = elapsed.length ? elapsed.map(({task,start,end}) => (task ?? '空闲') + '，' + start + ' 到 ' + end + ' 毫秒').join('；') : '尚未经过任何执行区间。';
  return '<div class="sc-chart" role="img" aria-label="' + esc(ariaLabel) + '">'
    + '<div class="sc-scale"><div class="sc-rail" aria-hidden="true">' + bars
    + '<span class="sc-cursor" style="--start:' + percent(time) + '%"></span></div>'
    + '<div class="sc-axis" aria-hidden="true">' + ticks + '</div></div></div>';
}

function renderLanes(reports, time, tasks, activeMode, full) {
  const duration = Math.max(...Object.values(reports).map(report => report.duration));
  return Object.entries(reports).map(([strategy, report]) => {
    const frame = schedulingFrameAtTime(report, time);
    const active = activeMode === strategy;
    const running = frame.running ? taskBadge(tasks, frame.running) : '无';
    const ready = frame.ready.length ? frame.ready.map(id => taskBadge(tasks, id)).join('') : '无';
    return '<div class="sc-lane" data-sc-lane="' + strategy + '" data-sc-active="' + active + '" data-sc-clock="' + time + '">'
      + '<h3>' + modes[strategy] + ' ' + modeAbbreviations[strategy] + (active ? '<span>当前回放</span>' : '') + '</h3>'
      + renderTimeline(report, time, tasks, duration, full)
      + '<div class="sc-lane-states"><div>当前运行 <strong data-sc-running>' + running + '</strong></div><div>就绪队列 <strong data-sc-ready>' + ready + '</strong></div></div></div>';
  }).join('');
}

function renderStates(frame, tasks) {
  const badges = ids => ids.length ? ids.map(id => taskBadge(tasks,id)).join('') : '无';
  const blocked = frame.blocked.map(({id,until}) => taskBadge(tasks,id) + '<small>到 ' + until + ' ms</small>').join('') || '无';
  return [['运行中', badges(frame.running ? [frame.running] : [])],
    ['就绪', badges(frame.ready)], ['阻塞', blocked], ['已完成', badges(frame.finished)]]
    .map(([label, content]) => '<div><dt>' + label + '</dt><dd>' + content + '</dd></div>').join('');
}

function renderMetrics(report, frame, tasks) {
  const written = report.summary.map(task => {
    const completed = task.completed <= frame.time;
    return row([taskBadge(tasks,task.id), milliseconds(task.arrival), milliseconds(task.firstRun <= frame.time ? task.response : null),
      milliseconds(completed ? task.turnaround : null), milliseconds(completed ? task.waiting : null),
      milliseconds(completed ? task.blocked : null)]);
  }).join('');
  return activeTable(['任务','到达','首次响应','周转','就绪等待','I/O 阻塞'], written);
}

function renderComparison(reports) {
  const average = (summary,key) => (summary.reduce((total,task) => total + task[key],0) / summary.length).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const cards = Object.entries(modes).map(([mode,label]) => {
    const {summary,switches} = reports[mode];
    const measures = [['平均响应', average(summary,'response') + ' ms'], ['平均周转', average(summary,'turnaround') + ' ms'],
      ['平均就绪等待', average(summary,'waiting') + ' ms'], ['切换次数', switches]];
    return '<div class="sc-policy-card"><h3>' + label + ' ' + modeAbbreviations[mode] + '</h3><dl>'
      + measures.map(([name,value]) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join('') + '</dl></div>';
  }).join('');
  return '<div class="sc-policy-cards">' + cards + '</div>';
}

export function mountCpuScheduling(host, {chapterId,session,onSave,onSuspend} = {}) {
  const params = session?.parameters;
  const initialId = params?.scenario ?? (params ? 'legacy' : schedulingScenarioForChapter(chapterId));
  let preset = schedulingScenarios.find(item => item.id === initialId) ?? legacyScenario;
  let tasks = preset.tasks;
  let workload = configText(tasks);
  const supplied = params?.workload ? parseSchedulingWorkload(params.workload) : null;
  if (supplied && !supplied.error) { tasks = supplied.tasks; workload = params.workload; }
  let mode = Object.hasOwn(modes,params?.mode) ? params.mode : preset.id === 'io' ? 'fcfs' : 'round-robin';
  let quantum = Number.isInteger(params?.quantum) && params.quantum >= 1 && params.quantum <= 6 ? params.quantum : 2;
  const compare = () => Object.fromEntries(Object.keys(modes).map(strategy => [strategy, simulateScheduling(tasks,{mode:strategy,quantum})]));
  let reports = compare();
  let report = reports[mode];
  let disposed = false;
  let gradedPrediction = null;
  let forecastAtStep = null;
  host.innerHTML = '<div class="sc-lab">' + settings() + board(onSave) + '</div>';
  const root = host.firstElementChild;
  const browser = root.ownerDocument.defaultView;
  const q = selector => root.querySelector(selector);
  const form = q('[data-sc-form]');
  const editing = q('.sc-edit');
  const scenario = q('#sc-scenario');
  const input = q('#sc-input');
  const error = q('#sc-error');
  const note = q('#sc-note');
  const quantumOption = q('#sc-quantum');
  const codingLink = q('.sc-code');
  const forecast = q('[data-sc-forecast]');
  const guesses = q('[data-sc-guesses]');
  const full = q('[data-sc-full-timeline]');
  input.value = workload;
  scenario.value = workload === configText(preset.tasks) ? preset.id : 'custom';
  editing.open = scenario.value === 'custom';
  note.value = typeof session?.observation === 'string' ? session.observation : '';

  function updateParameters() {
    q('input[name="sc-mode"][value="' + mode + '"]').checked = true;
    quantumOption.value = String(quantum);
    q('[data-sc-tasks]').innerHTML = activeTable(['任务','到达','执行序列'], tasks.map(task => row([
      taskBadge(tasks,task.id), milliseconds(task.arrival),
      task.bursts.map((burst,index) => (index % 2 ? 'I/O ' : 'CPU ') + burst).join(' · '),
    ])).join(''));
    q('[data-sc-scenario-note]').textContent = scenario.value === 'custom' ? '' : preset.description;
    q('[data-sc-comparison]').innerHTML = renderComparison(reports);
    guesses.innerHTML = '<legend class="sr-only">预测获得 CPU 的任务</legend>'
      + tasks.map(task => '<label><input type="radio" name="sc-guess" value="' + esc(task.id) + '">'
        + taskBadge(tasks, task.id) + '</label>').join('');
  }
  updateParameters();

  const parameters = () => ({
    scenario: schedulingScenarios.find(item => configText(item.tasks) === workload)?.id ?? 'custom', workload, mode, quantum,
  });

  function paintLanes(time) {
    q('[data-sc-chart]').innerHTML = renderLanes(reports, time, tasks, mode, full.checked);
  }

  function updatePrediction(step) {
    const next = nextSchedulingDispatch(report, step);
    const controls = q('[data-sc-forecast-check]');
    controls.disabled = guesses.disabled = !next;
    if (forecastAtStep !== step) {
      forecastAtStep = step;
      const current = guesses.querySelector('input:checked');
      if (current) current.checked = false;
    }
    q('[data-sc-forecast-prompt]').textContent = next
      ? modeAbbreviations[mode] + ' 在 ' + report.frames[step].time + ' ms 之后，下一次会派发哪项任务？'
      : modeAbbreviations[mode] + ' 已经没有新的派发。回到较早的事件可继续预测。';
    q('[data-sc-forecast-result]').textContent = gradedPrediction?.step === step ? gradedPrediction.message : '';
  }

  function checkPrediction(event) {
    event.preventDefault();
    const next = nextSchedulingDispatch(report, playback.state().step);
    if (!next) return;
    const picked = guesses.querySelector('input:checked');
    if (!picked) { q('[data-sc-forecast-result]').textContent = '请先选择一项任务。'; return; }
    const correct = picked.value === next.task;
    gradedPrediction = { step: next.step, message: (correct ? '预测正确。' : '预测有偏差。')
      + next.frame.time + ' ms 发生下一次派发。' + describeFrame(next.frame) };
    playback.seek(next.step);
  }

  const playback = bindPlayback(root, {
    getMax: () => report.frames.length - 1,
    interval:1000,
    initialStep: session?.step ?? (params && !params.scenario && !params.workload ? report.frames.length - 1 : 0),
    onFrame(step) {
      codingLink.href = schedulingCodingHref(parameters(),step) ?? codingHref;
      const frame = report.frames[step];
      q('[data-sc-time]').textContent = '第 ' + milliseconds(frame.time);
      paintLanes(frame.time);
      q('[data-sc-notice]').textContent = describeFrame(frame);
      q('[data-sc-states]').innerHTML = renderStates(frame,tasks);
      q('[data-sc-metrics]').innerHTML = renderMetrics(report,frame,tasks);
      updatePrediction(step);
    },
  });

  function rebuild(frameTime = 0) {
    playback.pause();
    reports = compare();
    report = reports[mode];
    gradedPrediction = null;
    forecastAtStep = null;
    updateParameters();
    const index = report.frames.findLastIndex(frame => frame.time <= frameTime);
    playback.seek(Math.max(0,index));
  }

  function clearError() {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  }

  function change(event) {
    if (event.target === scenario) {
      const option = schedulingScenarios.find(item => item.id === scenario.value);
      if (!option) {
        editing.open = true;
        input.focus();
        return;
      }
      preset = option;
      tasks = preset.tasks;
      workload = configText(tasks);
      input.value = workload;
      clearError();
      rebuild();
    } else if (event.target === quantumOption || event.target.name === 'sc-mode') {
      mode = q('input[name="sc-mode"]:checked').value;
      quantum = Number(quantumOption.value);
      rebuild(report.frames[playback.state().step].time);
    }
  }

  function apply(event) {
    event.preventDefault();
    const parsed = parseSchedulingWorkload(input.value);
    if (parsed.error) {
      error.textContent = parsed.error;
      input.setAttribute('aria-invalid','true');
      input.focus();
      return;
    }
    clearError();
    tasks = parsed.tasks;
    workload = configText(tasks);
    scenario.value = schedulingScenarios.find(item => configText(item.tasks) === workload)?.id ?? 'custom';
    error.textContent = '已应用 ' + tasks.length + ' 个任务。';
    rebuild();
  }

  async function share() {
    playback.pause();
    const href = schedulingReplayHref(parameters(), playback.state().step);
    if (!href) return;
    const address = new URL(href, browser.location.href).href;
    const field = q('[data-sc-share-url]');
    const status = q('[data-sc-share-status]');
    try {
      await browser.navigator.clipboard.writeText(address);
      field.hidden = true;
      status.textContent = '已复制当前事件、任务和调度设置。';
    } catch {
      field.hidden = false;
      field.value = address;
      field.focus();
      field.select();
      status.textContent = '链接已选中，可以手动复制。';
    }
  }

  const updateScope = () => paintLanes(report.frames[playback.state().step].time);

  async function click(event) {
    if (event.target.closest('.sc-code') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      storeSchedulingCodingCase(schedulingLogCase(tasks,report));
      return;
    }
    if (event.target.closest('[data-sc-export]')) {
      downloadText(siteName + '-调度日志.json',JSON.stringify(schedulingLogCase(tasks,report).input,null,2),'application/json');
      return;
    }
    if (event.target.closest('[data-sc-share]')) { await share(); return; }
    const save = event.target.closest('[data-sc-save]');
    if (!save || save.disabled) return;
    playback.pause();
    save.disabled = true;
    const status = q('[data-sc-save-status]');
    try {
      const step = playback.state().step;
      const saved = await onSave({type:labId,parameters:parameters(),result:{
        step, time:report.frames[step].time, timeline:report.timeline, summary:report.summary,
        meanWaiting:report.summary.reduce((sum,task) => sum + task.waiting,0) / tasks.length,
        duration:report.duration, switches:report.switches, observation:note.value.trim(),
      }});
      if (!disposed) status.textContent = saved === false ? '保存失败。' : '实验记录已保存。';
    } catch {
      if (!disposed) status.textContent = '保存失败。';
    } finally {
      if (!disposed) save.disabled = false;
    }
  }

  form.addEventListener('change',change);
  form.addEventListener('submit',apply);
  input.addEventListener('input',clearError);
  root.addEventListener('click',click);
  forecast.addEventListener('submit',checkPrediction);
  full.addEventListener('change',updateScope);
  return () => {
    onSuspend?.({parameters:parameters(),step:playback.state().step,observation:note.value});
    disposed = true;
    playback.dispose();
    form.removeEventListener('change',change);
    form.removeEventListener('submit',apply);
    input.removeEventListener('input',clearError);
    root.removeEventListener('click',click);
    forecast.removeEventListener('submit',checkPrediction);
    full.removeEventListener('change',updateScope);
  };
}
