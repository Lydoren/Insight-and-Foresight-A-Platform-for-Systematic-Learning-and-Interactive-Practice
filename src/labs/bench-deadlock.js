import { benchScene, benchText } from './bench-scene.js';

const jobs = ['A', 'B'];
const resources = [1, 2];
const strategies = [
  ['opposite', '相反顺序'],
  ['ordered', '统一顺序'],
  ['release', '回退并让行'],
];

export const deadlockDefinition = {
  subject: 'cs',
  label: '互斥等待与死锁',
  courseId: 'cs-concurrent',
  chapterId: 'cs-concurrent-locks-deadlock',
  instrument: true,
  intro: '让两项任务申请两把锁，观察等待环何时形成，换一种策略验证能否完成。',
  fields: [],
  select: ['strategy', '申请策略', strategies, 'opposite'],
  metrics: [['blocked','正在等锁','项'],['cycles','循环等待','个'],['completed','已完成','/ 2 项']],
  frameInterval: 720,
  formula: '申请边从任务指向求而未得的锁，持有边从锁指向当前持有者。一个闭合的有向环表示这些任务互相等待。',
  guide: '先选相反顺序，逐步确认两条等待边分别何时出现。再试统一顺序，找出虽然有等待但仍能继续的一步。最后观察回退让行释放了什么，以及让行任务何时可以重试。',
  assumption: '每把锁只有一个实例，轮到可运行任务时才执行一步。模型只在任务拿齐两把锁后交付结果。回退让行会释放已取得的锁，等对方完成后再重新申请。',
};

function simulate(strategy) {
  const plans = strategy === 'ordered' ? [[1, 2], [1, 2]] : [[1, 2], [2, 1]];
  const tasks = jobs.map((id, index) => ({
    id, plan: plans[index], held: [], requested: null, yieldedTo: null, done: false,
  }));
  const owners = [null, null];
  const frames = [];
  const currentOwner = lock => lock === null ? null : owners[lock - 1];

  function release(task) {
    for (const lock of task.held) owners[lock - 1] = null;
    task.held.length = 0;
  }

  function advance(task, peer) {
    if (task.held.length === task.plan.length) {
      release(task);
      task.done = true;
      return { type:'commit', job:task.id, description:task.id+' 完成并释放两把锁' };
    }
    const lock = task.plan[task.held.length];
    const owner = currentOwner(lock);
    task.yieldedTo = null;
    if (!owner) {
      owners[lock - 1] = task.id;
      task.held.push(lock);
      task.requested = null;
      return { type:'grant', job:task.id, lock, description:task.id+' 申请并取得 R'+lock };
    }
    if (strategy === 'release' && task.held.length) {
      release(task);
      task.yieldedTo = peer.id;
      return { type:'rollback', job:task.id, lock, description:task.id+' 申请 R'+lock+' 受阻，释放并让行' };
    }
    task.requested = lock;
    return { type:'wait', job:task.id, lock, description:task.id+' 申请 R'+lock+'，等待 '+owner };
  }

  function capture(event) {
    const heldLocks = resources.map(lock => ({ lock, owner:currentOwner(lock) }));
    const waiting = tasks.flatMap(task => {
      const owner = currentOwner(task.requested);
      return owner ? [{ job:task.id, lock:task.requested, owner }] : [];
    });
    const state = tasks.map(task => ({
      id:task.id, held:[...task.held], done:task.done,
      status:task.done ? '已完成' : task.yieldedTo ? '让行后重试'
        : waiting.some(edge => edge.job === task.id) ? '等锁'
        : task.held.length === task.plan.length ? '待交付' : '可执行',
    }));
    const completed = state.filter(task => task.done).length;
    // A task can only request a resource it does not already hold. In this
    // two-task model a cycle exists exactly when both have a wait edge.
    const blocked = waiting.length;
    const cycles = blocked === tasks.length ? 1 : 0;
    const success = cycles ? false : completed === tasks.length ? true : null;
    frames.push({heldLocks,waiting,state,blocked,cycles,completed,success,event});
  }

  capture({ type:'ready', description:'两项任务准备申请锁' });
  let next = 0;
  while (frames.at(-1).success === null) {
    const index = [next,1-next].find(index => {
      const task = tasks[index];
      const peer = tasks[1-index];
      return !task.done && (!task.yieldedTo || peer.done) && !currentOwner(task.requested);
    });
    if (index === undefined) throw new Error('模型处于未定义的停止状态');
    capture(advance(tasks[index], tasks[1-index]));
    next = 1-index;
  }
  return frames;
}

export function deadlockBench(parameters = {}, frame = 0) {
  const strategy = strategies.some(([key]) => key === parameters.strategy) ? parameters.strategy : 'opposite';
  const frames = simulate(strategy);
  const totalSteps = frames.length - 1;
  const step = Number.isFinite(frame) ? Math.max(0, Math.min(totalSteps, Math.round(frame))) : 0;
  const snapshot = frames[step];
  const { success, blocked, completed, event } = snapshot;
  const checks = success === null ? [] : [
    {label:'在此策略下完成两项任务',actual:completed,expected:2,pass:success},
  ];
  let explanation = event.description + '。';
  if (success === false) explanation += '两项任务均握有对方所需的锁，等待环闭合，本轮无法完成。';
  else if (success === true) explanation += '全部任务结束，两把锁均已空闲。';
  else if (event.type === 'rollback') explanation += '已释放先前取得的锁，另一项任务现在可以继续。';
  else if (blocked) explanation += '当前有等待，另一项任务仍可执行。';
  return {...snapshot,step,totalSteps,strategy,checks,explanation};
}

const nodeX = { A:395, B:721 };
const lockX = 558;
const lockY = { 1:94, 2:353 };
const jobY = 224;
const lockHalf = 43;
const jobRadius = 43;
const blue = '#275c9b';
const amber = '#ae6508';
const dark = '#163e34';
const jobLabel = 'text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="38"';

function arrow(x, y, dx, dy, color) {
  const length = Math.hypot(dx,dy);
  const tx = dx / length;
  const ty = dy / length;
  const backX = x - tx * 11;
  const backY = y - ty * 11;
  return '<polygon points="'+x+','+y+' '+(backX + ty * 5)+','+(backY - tx * 5)+' '
    +(backX - ty * 5)+','+(backY + tx * 5)+'" fill="'+color+'"/>';
}

function holdingEdge(job, lock) {
  const direction = Math.sign(nodeX[job] - lockX);
  const vertical = Math.sign(lockY[lock] - jobY);
  const start = [lockX + direction*lockHalf, lockY[lock]];
  const end = [nodeX[job] - direction*34, jobY + vertical*26];
  return '<path d="M'+start.join(' ')+' L'+end.join(' ')+'" fill="none" stroke="'+blue+'" stroke-width="3.5"/>'
    + arrow(...end,end[0]-start[0],end[1]-start[1],blue);
}

function waitingEdge(job, lock, inCycle) {
  const direction = Math.sign(nodeX[job] - lockX);
  const vertical = Math.sign(lockY[lock] - jobY);
  const start = [nodeX[job] - direction*9, jobY + vertical*42];
  const end = [lockX + direction*lockHalf, lockY[lock]];
  const control1 = [start[0] - direction*16, end[1] - vertical*19];
  const control2 = [end[0] + direction*38, end[1] - vertical*4];
  const color = inCycle ? '#a54d18' : amber;
  return '<path d="M'+start.join(' ')+' C'+control1.join(' ')+' '+control2.join(' ')+' '+end.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+(inCycle?4:3.5)+'"/>'
    + arrow(...end,end[0]-control2[0],end[1]-control2[1],color);
}

export function deadlockVisual(_parameters, model) {
  const {step,totalSteps,heldLocks,waiting,state,cycles,success,event} = model;
  const relation = [
    ...heldLocks.filter(item => item.owner).map(item => 'R'+item.lock+' 由 '+item.owner+' 持有'),
    ...waiting.map(item => item.job+' 等待 '+item.owner+' 持有的 R'+item.lock),
  ].join('，');
  const status = success === true ? '全部完成' : success === false ? '死锁' : '执行中';
  const legend = '<line x1="353" y1="46" x2="375" y2="46" stroke="'+blue+'" stroke-width="3.5"/>'
    + benchText(384,51,'持有','font-size="16" font-weight="600"')
    + '<line x1="641" y1="46" x2="663" y2="46" stroke="'+amber+'" stroke-width="3.5"/>'
    + benchText(672,51,'等待','font-size="16" font-weight="600"');
  const edges = heldLocks.filter(item => item.owner).map(item => holdingEdge(item.owner,item.lock)).join('')
    + waiting.map(item => waitingEdge(item.job,item.lock,cycles>0)).join('');
  const locks = heldLocks.map(({lock,owner}) => '<rect x="'+(lockX-lockHalf)+'" y="'+(lockY[lock]-lockHalf)+'" width="86" height="86" rx="14"'
    + ' fill="'+(owner?'#e0e9f1':'#f1f2eb')+'" stroke="'+dark+'" stroke-width="2.8"/>'
    + benchText(lockX,lockY[lock]+13,'R'+lock,jobLabel)).join('');
  const nodes = state.map(task => {
    const x = nodeX[task.id];
    const fill = task.status === '等锁' && cycles ? '#f6dfca' : '#edf0d8';
    return '<circle cx="'+x+'" cy="'+jobY+'" r="'+jobRadius+'" fill="'+fill+'" stroke="'+dark+'" stroke-width="2.8"/>'
      + benchText(x,jobY+13,task.id,jobLabel)
      + benchText(x,jobY+68,task.status,'text-anchor="middle" font-size="16" font-weight="600"');
  }).join('');
  const eventText = benchText(lockX,428,event.description,'text-anchor="middle" font-size="17" font-weight="600"');
  return benchScene('deadlockBench',{
    label:'第 '+step+' 步。'+event.description+'。'+(relation ? relation+'。' : '')+status+'。',
    kicker:'当前步',value:String(step),unit:'/ '+totalSteps+' 步',detail:status,
    drawing:legend+edges+locks+nodes+eventText,
  });
}
