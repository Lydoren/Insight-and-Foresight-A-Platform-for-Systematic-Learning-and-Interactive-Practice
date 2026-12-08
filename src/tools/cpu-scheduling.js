const MAX_TASKS = 4;
const MAX_ARRIVAL = 18;
const MAX_BURSTS = 7;
const MAX_BURST_DURATION = 12;
const taskIdPattern = /^[A-Za-z][A-Za-z0-9]{0,5}$/u;

export const schedulingScenarios = [
  {
    id: 'legacy',
    label: '经典三任务',
    description: 'P1、P2、P3 同时到达，比较原调度实验中的执行顺序与等待。',
    tasks: [
      { id: 'P1', arrival: 0, bursts: [4] },
      { id: 'P2', arrival: 0, bursts: [2] },
      { id: 'P3', arrival: 0, bursts: [5] },
    ],
  },
  {
    id: 'classroom',
    label: '课堂调度对照',
    description: 'A、B、C 同时入队，核对首次响应、周转与等待。',
    tasks: [
      { id: 'A', arrival: 0, bursts: [3] },
      { id: 'B', arrival: 0, bursts: [2] },
      { id: 'C', arrival: 0, bursts: [1] },
    ],
  },
  {
    id: 'io',
    label: '编辑器等待设备',
    description: 'A 请求设备读取并阻塞，观察它何时重新就绪及何时再次运行。',
    tasks: [
      { id: 'A', arrival: 0, bursts: [2, 5, 2] },
      { id: 'B', arrival: 0, bursts: [8] },
    ],
  },
  {
    id: 'boundary',
    label: '到达与时间片同时发生',
    description: '使用 2 ms 时间片，在 2 ms 对照新到达任务和刚被抢占的任务如何入队。',
    tasks: [
      { id: 'A', arrival: 0, bursts: [5] },
      { id: 'B', arrival: 2, bursts: [1] },
      { id: 'C', arrival: 2, bursts: [1] },
    ],
  },
];

export function schedulingFrameAtTime(report, time) {
  const index = report.frames.findLastIndex(frame => frame.time <= time);
  return report.frames[Math.max(0, index)];
}

export function nextSchedulingDispatch(report, step) {
  for (let index = step + 1; index < report.frames.length; index++) {
    const frame = report.frames[index];
    const dispatch = frame.events.find(event => event.kind === 'run');
    if (dispatch) return { step: index, frame, task: dispatch.task };
  }
  return null;
}

function workloadError(tasks) {
  if (!Array.isArray(tasks) || tasks.length < 1 || tasks.length > MAX_TASKS) {
    return '请输入 1 到 ' + MAX_TASKS + ' 项任务。';
  }
  const ids = new Set();
  for (const task of tasks) {
    if (!task || typeof task.id !== 'string' || !taskIdPattern.test(task.id)) {
      return '任务名须以字母开头，最多使用 6 个字母或数字。';
    }
    if (ids.has(task.id)) return '任务名不能重复。';
    ids.add(task.id);
    if (!Number.isInteger(task.arrival) || task.arrival < 0 || task.arrival > MAX_ARRIVAL) {
      return '到达时刻须为 0 到 ' + MAX_ARRIVAL + ' 的整数。';
    }
    if (!Array.isArray(task.bursts) || task.bursts.length % 2 !== 1 || task.bursts.length > MAX_BURSTS
      || Array.from(task.bursts).some(duration => !Number.isInteger(duration) || duration < 1 || duration > MAX_BURST_DURATION)) {
      return '每项任务须有 1、3、5 或 7 段 CPU 与 I/O 时间，各段为 1 到 ' + MAX_BURST_DURATION + ' 的整数。';
    }
  }
  return null;
}

export function parseSchedulingWorkload(text) {
  if (typeof text !== 'string') return { tasks: [], error: '请按行输入任务。' };
  const lines = text.normalize('NFKC').split(/\r\n?|\n/u).map(line => line.trim()).filter(Boolean);
  if (lines.length > MAX_TASKS) return { tasks: [], error: workloadError(lines) };
  const tasks = [];
  for (const line of lines) {
    const match = /^(\S+)\s+([0-9]+)\s+([0-9]+(?:\s*\/\s*[0-9]+)*)$/u.exec(line);
    if (!match) return { tasks: [], error: '每行输入任务名、到达时刻和各段时长，例如 A 0 2/5/2。' };
    const [, id, arrival, bursts] = match;
    tasks.push({ id, arrival: Number(arrival), bursts: bursts.split('/').map(Number) });
  }
  const error = workloadError(tasks);
  return { tasks: error ? [] : tasks, error };
}

export function simulateScheduling(tasks, { mode = 'round-robin', quantum = 2 } = {}) {
  const error = workloadError(tasks);
  if (error) throw new RangeError(error);
  const policy = typeof mode === 'string' ? mode.toLowerCase() : '';
  const roundRobin = policy === 'round-robin' || policy === 'rr';
  if (!roundRobin && policy !== 'fcfs') throw new RangeError('请选择 FCFS 或 RR。');
  if (!Number.isInteger(quantum) || quantum < 1 || quantum > 6) throw new RangeError('时间片须为 1 到 6 ms。');

  const jobs = tasks.map(task => ({
    ...task, phase: 'pending', burstIndex: 0, remaining: task.bursts[0], until: null,
    firstRun: null, completed: null,
  }));
  const ready = [];
  const finished = [];
  const frames = [];
  const timeline = [];
  let time = 0;
  let running = null;
  let sliceStart = 0;
  let sliceEnd = Infinity;
  let idleStart = null;

  function enqueue(job) {
    job.phase = 'ready';
    ready.push(job);
  }

  while (finished.length < jobs.length) {
    const events = [];
    for (const job of jobs) {
      if (job.phase === 'pending' && job.arrival === time) {
        enqueue(job);
        events.push({ kind: 'arrive', task: job.id });
      }
    }
    for (const job of jobs) {
      if (job.phase === 'blocked' && job.until === time) {
        job.until = null;
        enqueue(job);
        events.push({ kind: 'wake', task: job.id });
      }
    }

    if (running && sliceEnd === time) {
      const job = running;
      timeline.push({ task: job.id, start: sliceStart, end: time });
      job.remaining -= time - sliceStart;
      if (job.remaining > 0) {
        enqueue(job);
        events.push({ kind: 'expire', task: job.id });
      } else if (job.burstIndex < job.bursts.length - 1) {
        job.phase = 'blocked';
        job.until = time + job.bursts[job.burstIndex + 1];
        job.burstIndex += 2;
        job.remaining = job.bursts[job.burstIndex];
        events.push({ kind: 'block', task: job.id, until: job.until });
      } else {
        job.phase = 'finished';
        job.completed = time;
        finished.push(job.id);
        events.push({ kind: 'finish', task: job.id });
      }
      running = null;
      sliceEnd = Infinity;
    }

    if (!running && ready.length) {
      if (idleStart !== null) {
        timeline.push({ task: null, start: idleStart, end: time });
        idleStart = null;
      }
      running = ready.shift();
      running.phase = 'running';
      running.firstRun ??= time;
      sliceStart = time;
      sliceEnd = time + (roundRobin ? Math.min(quantum, running.remaining) : running.remaining);
      events.push({ kind: 'run', task: running.id });
    } else if (!running && idleStart === null && finished.length < jobs.length) {
      idleStart = time;
      events.push({ kind: 'idle', task: null });
    }

    frames.push({
      time,
      running: running?.id ?? null,
      ready: ready.map(job => job.id),
      blocked: jobs.filter(job => job.phase === 'blocked').map(job => ({ id: job.id, until: job.until })),
      finished: [...finished],
      events,
    });
    if (finished.length === jobs.length) break;
    time = Math.min(sliceEnd, ...jobs.map(job => {
      if (job.phase === 'pending') return job.arrival;
      if (job.phase === 'blocked') return job.until;
      return Infinity;
    }));
  }

  const summary = jobs.map(({ id, arrival, firstRun, completed, bursts }) => {
    const cpu = bursts.reduce((sum, duration, index) => index % 2 === 0 ? sum + duration : sum, 0);
    const blocked = bursts.reduce((sum, duration, index) => index % 2 === 1 ? sum + duration : sum, 0);
    const turnaround = completed - arrival;
    return { id, arrival, firstRun, completed, cpu, blocked, response: firstRun - arrival, turnaround, waiting: turnaround - cpu - blocked };
  });
  const switches = timeline.slice(1).filter((segment, index) => {
    const previous = timeline[index];
    return previous.task !== null && segment.task !== null && previous.task !== segment.task;
  }).length;
  return { frames, timeline, summary, duration: time, switches };
}
