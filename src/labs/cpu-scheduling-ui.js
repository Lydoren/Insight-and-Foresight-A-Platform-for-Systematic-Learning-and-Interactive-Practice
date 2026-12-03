import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/storage.js';
import { siteName } from '../core/brand.js';
import { storeSchedulingCodingCase } from '../tools/coding-lab-bridge.js';
import { parseSchedulingWorkload, schedulingScenarios, simulateScheduling } from '../tools/cpu-scheduling.js';
import { bindPlayback } from './playback.js';

const labId = 'scheduler';
const legacyScenario = schedulingScenarios[0];
const codingHref = '#/code/scheduler-log-metrics/trace';
const modes = {fcfs:'先来先服务', 'round-robin':'时间片轮转'};

export function schedulingScenarioForChapter(chapterId) {
  if (chapterId === 'cs-os-cpu-scheduling') return 'classroom';
  if (chapterId === 'cs-os-process-thread-states') return 'io';
  return 'legacy';
}

export function schedulingRecordKey(record) {
  return record?.type === 'scheduler' && typeof record.at === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(record.at)
    ? encodeURIComponent(record.at) : null;
}

export function cpuSchedulingPage(back, related) {
  return '<div class="page scheduling-page" data-lab="scheduler">'
    + '<nav class="sc-crumb" aria-label="实验位置">' + link('#/computer-visual', icon('flask') + '可视化实验','text-link')
    + '<span aria-hidden="true">/</span><span aria-current="page">进程调度推演台</span>' + back + '</nav>'
    + '<header class="sc-hero"><div><h1>进程调度<wbr>推演台</h1>'
    + '<p>看任务如何排队<span class="sc-wide-intro">、运行和等待设备</span>。</p></div>'
    + '<picture><source media="(max-width:600px)" srcset="assets/scheduling-observatory-mobile.webp">'
    + '<img src="assets/scheduling-observatory.webp" width="1026" height="258" alt="" fetchpriority="high"></picture></header>'
    + '<div id="simulation-host"></div>' + related + '</div>';
}

const configText = tasks => tasks.map(({id,arrival,bursts}) => id + ' ' + arrival + ' ' + bursts.join('/')).join('\n');
const milliseconds = value => value === null ? '—' : value + ' ms';
const taskIndex = (tasks,id) => tasks.findIndex(task => task.id === id);
const taskBadge = (tasks,id) => '<span class="sc-job sc-job-' + taskIndex(tasks,id) + '">' + esc(id) + '</span>';
const activeTable = (headers,rows) => '<table><thead><tr>'
  + headers.map(title => '<th scope="col">' + title + '</th>').join('') + '</tr></thead><tbody>'
  + rows + '</tbody></table>';
const row = values => '<tr><th scope="row">' + values[0] + '</th>'
  + values.slice(1).map(value => '<td>' + value + '</td>').join('') + '</tr>';

function settings() {
  return '<details class="sc-settings"><summary>' + icon('settings') + '调度设置</summary><form data-sc-form>'
    + '<label for="sc-scenario">任务记录</label><select id="sc-scenario">'
    + schedulingScenarios.map(({id,label}) => '<option value="' + esc(id) + '">' + esc(label) + '</option>').join('')
    + '<option value="custom">自定义任务</option></select>'
    + '<fieldset class="sc-modes"><legend class="sr-only">调度策略</legend>'
    + Object.entries(modes).map(([id,label]) => '<label><input type="radio" name="sc-mode" value="' + id + '"><span>'
      + label + '</span></label>').join('') + '</fieldset>'
    + '<div class="sc-quantum"><label for="sc-quantum">时间片</label><select id="sc-quantum">'
    + [1,2,3,4,5,6].map(value => '<option value="' + value + '">' + value + ' ms</option>').join('') + '</select></div>'
    + '<details class="sc-edit"><summary>编辑任务记录</summary><label class="sr-only" for="sc-input">任务定义</label>'
    + '<textarea id="sc-input" rows="3" maxlength="260" aria-describedby="sc-format sc-error" spellcheck="false"></textarea>'
    + '<p id="sc-format">每行填任务名、到达、CPU/I/O 时长，例如 A 0 2/5/2。</p>'
    + '<button type="submit">应用任务</button><p id="sc-error" role="status"></p></details></form>'
    + '<section class="sc-workload"><h2>任务预览</h2><div data-sc-tasks></div><p data-sc-scenario-note></p>'
    + '<button type="button" data-playback="reset">回到开头</button></section></details>';
}

function board(onSave) {
  return '<div class="sc-board"><section class="sc-controls" aria-label="事件回放">'
    + '<h2>事件回放</h2><div class="sc-replay-buttons" role="group" aria-label="播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" aria-pressed="false">播放</button></div>'
    + '<strong data-sc-time aria-label="当前时刻">0 ms</strong>'
    + '<div class="sc-track"><label for="sc-progress">事件 <output data-playback-position for="sc-progress"></output></label>'
    + '<input id="sc-progress" data-playback-range type="range" min="0" max="0" value="0"></div></section>'
    + '<section class="sc-timeline" aria-labelledby="sc-timeline-heading"><h2 id="sc-timeline-heading">CPU 时间线</h2>'
    + '<div data-sc-chart></div><p class="sc-notice" data-sc-notice role="status"></p><dl class="sc-states" data-sc-states></dl></section>'
    + '<section class="sc-metrics"><h2>对照首次响应和周转</h2><div data-sc-metrics></div>'
    + '<p>首次响应从到达算到第一次运行。周转从到达算到完成，包含 CPU 用时、就绪等待和 I/O 阻塞。</p></section>'
    + '<section class="sc-comparison"><h2>同一组任务的策略对照</h2><div data-sc-comparison></div>'
    + '<p>对照统计使用完整轨迹。只有时间片轮转使用所选时间片。</p></section>'
    + '<section class="sc-work"><h2>记录与复算</h2><p>练习根据完整调度日志，计算每个任务的首次响应、周转和 CPU 用时。</p>'
    + '<div class="sc-actions">' + link(codingHref,'用运行日志做编程练习 ' + icon('arrow'),'sc-code')
    + '<button type="button" data-sc-export>' + icon('download') + '下载编程用日志</button></div>'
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

function renderTimeline(report, frame, tasks) {
  const {duration, timeline} = report;
  const percent = time => (100 * time / duration).toFixed(4);
  const runSegments = timeline.filter(segment => segment.start < frame.time);
  const elapsed = runSegments.map(({task,start,end}) => ({task,start,end:Math.min(end,frame.time)}));
  const bars = elapsed.map(({task,start,end}) => {
    const width = percent(end - start);
    const tone = task === null ? 'sc-bar-idle' : 'sc-job-' + taskIndex(tasks,task);
    return '<span class="sc-bar ' + tone + '" style="--start:' + percent(start) + '%;--size:' + width + '%"'
      + ' title="' + esc((task ?? '空闲') + ' ' + start + '–' + end + ' ms') + '">'
      + (Number(width) >= 6 ? esc(task ?? '空闲') : '') + '</span>';
  }).join('');
  const anchors = [0, frame.time, duration].filter((value,i,all) => all.indexOf(value) === i);
  let lastTick = 0;
  for (const {end} of elapsed) {
    const separates = [0,frame.time,duration,lastTick].every(value => Math.abs(value - end) >= duration * .16);
    if (separates) { anchors.push(end); lastTick = end; }
  }
  const ticks = anchors.sort((a,b) => a-b).map(value => '<span class="sc-tick'
    + (value === 0 ? ' sc-tick-first' : value === duration ? ' sc-tick-last' : '')
    + (value === frame.time ? ' sc-tick-now' : '') + '" style="--start:' + percent(value) + '%">' + value + '</span>').join('');
  const ariaLabel = elapsed.length ? elapsed.map(({task,start,end}) => (task ?? '空闲') + '，' + start + ' 到 ' + end + ' 毫秒').join('；') : '尚未经过任何执行区间。';
  return '<div class="sc-chart" role="img" aria-label="' + esc(ariaLabel) + '">'
    + '<div class="sc-scale"><div class="sc-rail" aria-hidden="true">' + bars
    + '<span class="sc-cursor" style="--start:' + percent(frame.time) + '%"></span></div>'
    + '<div class="sc-axis" aria-hidden="true">' + ticks + '</div></div></div>';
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

function renderComparison(tasks, quantum) {
  const average = (summary,key) => (summary.reduce((total,task) => total + task[key],0) / summary.length).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const rows = Object.entries(modes).map(([mode,label]) => {
    const {summary,switches} = simulateScheduling(tasks,{mode,quantum});
    return row([label, ...['response','turnaround','waiting'].map(key => average(summary,key) + ' ms'), switches]);
  }).join('');
  return activeTable(['策略','平均响应','平均周转','平均就绪等待','切换次数'], rows);
}

function exportCase(tasks, report) {
  return {
    input: {
      jobs:tasks.map(({id,arrival}) => ({id,arrival})),
      runs:report.timeline.filter(segment => segment.task !== null).map(({task,start,end}) => ({id:task,start,end})),
    },
    expected:report.summary.map(({id,response,turnaround,cpu}) => ({id,response,turnaround,cpu})),
  };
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
  let report = simulateScheduling(tasks,{mode,quantum});
  let disposed = false;
  host.innerHTML = '<div class="sc-lab">' + settings() + board(onSave) + '</div>';
  const root = host.firstElementChild;
  const q = selector => root.querySelector(selector);
  const details = q('.sc-settings');
  const form = q('[data-sc-form]');
  const editing = q('.sc-edit');
  const scenario = q('#sc-scenario');
  const input = q('#sc-input');
  const error = q('#sc-error');
  const note = q('#sc-note');
  const quantumOption = q('#sc-quantum');
  const narrow = matchMedia('(max-width:780px)');
  const syncDetails = () => { details.open = !narrow.matches; };
  syncDetails();
  narrow.addEventListener('change',syncDetails);
  input.value = workload;
  scenario.value = workload === configText(preset.tasks) ? preset.id : 'custom';
  note.value = typeof session?.observation === 'string' ? session.observation : '';

  function updateParameters() {
    q('input[name="sc-mode"][value="' + mode + '"]').checked = true;
    quantumOption.value = String(quantum);
    quantumOption.disabled = mode === 'fcfs';
    q('[data-sc-tasks]').innerHTML = activeTable(['任务','到达','执行序列'], tasks.map(task => row([
      taskBadge(tasks,task.id), milliseconds(task.arrival),
      task.bursts.map((burst,index) => (index % 2 ? 'I/O ' : 'CPU ') + burst).join(' · '),
    ])).join(''));
    q('[data-sc-scenario-note]').textContent = scenario.value === 'custom' ? '' : preset.description;
    q('[data-sc-comparison]').innerHTML = renderComparison(tasks,quantum);
  }
  updateParameters();

  const playback = bindPlayback(root, {
    getMax: () => report.frames.length - 1,
    interval:1000,
    initialStep: session?.step ?? (params && !params.scenario && !params.workload ? report.frames.length - 1 : 0),
    onFrame(step) {
      const frame = report.frames[step];
      q('[data-sc-time]').textContent = '第 ' + milliseconds(frame.time);
      q('[data-sc-chart]').innerHTML = renderTimeline(report,frame,tasks);
      q('[data-sc-notice]').textContent = describeFrame(frame);
      q('[data-sc-states]').innerHTML = renderStates(frame,tasks);
      q('[data-sc-metrics]').innerHTML = renderMetrics(report,frame,tasks);
    },
  });

  function rebuild(frameTime = 0) {
    playback.pause();
    report = simulateScheduling(tasks,{mode,quantum});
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
    scenario.value = 'custom';
    error.textContent = '已应用 ' + tasks.length + ' 个任务。';
    rebuild();
  }

  const parameters = () => ({
    scenario: schedulingScenarios.find(item => configText(item.tasks) === workload)?.id ?? 'custom', workload, mode, quantum,
  });

  async function click(event) {
    if (event.target.closest('.sc-code') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      storeSchedulingCodingCase(exportCase(tasks,report));
      return;
    }
    if (event.target.closest('[data-sc-export]')) {
      downloadText(siteName + '-调度日志.json',JSON.stringify(exportCase(tasks,report).input,null,2),'application/json');
      return;
    }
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
  return () => {
    onSuspend?.({parameters:parameters(),step:playback.state().step,observation:note.value});
    disposed = true;
    playback.dispose();
    form.removeEventListener('change',change);
    form.removeEventListener('submit',apply);
    input.removeEventListener('input',clearError);
    root.removeEventListener('click',click);
    narrow.removeEventListener('change',syncDetails);
  };
}
