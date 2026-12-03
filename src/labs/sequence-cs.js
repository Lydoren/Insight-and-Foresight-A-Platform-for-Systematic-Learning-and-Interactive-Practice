const numberOfRounds = 18;
const framesPerRound = 12;
const maxSending = 12;

export const sequenceCsDefinitions = {
  queueFeedback: {
    subject: 'cs',
    label: '队列与拥塞反馈',
    intro: '在同一条链路比较固定发送与拥塞反馈。沿着包的入队、送出和丢弃逐步核对。',
    courseId: 'cs-network-performance',
    chapterId: 'cs-network-performance-queue-feedback',
    instrument: true,
    frameInterval: 52,
    fields: [
      ['initialRate', '首轮发送量', 1, 12, 1, 8, '包'],
      ['service', '每轮服务上限', 2, 8, 1, 5, '包'],
      ['capacity', '队列容量', 6, 18, 1, 12, '包'],
    ],
    select: ['mode', '发送规则', [['feedback', '随队列反馈'], ['fixed', '固定发送量']], 'feedback'],
    presets: [
      ['核对前两轮', { mode: 'feedback', initialRate: 8, service: 5, capacity: 12 }],
      ['同条件固定发送', { mode: 'fixed', initialRate: 8, service: 5, capacity: 12 }],
    ],
    metrics: [['queued', '轮末队长', '包'], ['attempted', '本轮尝试发送', '包'], ['lostTotal', '累计丢弃', '包']],
    formula: '队首先到先出。队尾余量 Q′=Q+到达−丢弃−送出。Q′≥⌈容量/2⌉ 或丢弃>0 时，下轮尝试量减半向下取整，最少为 1。',
    assumption: '空队列开始，先入队、后服务。反馈按轮调整，未触发减速时下一轮加 1，最多 12 包。丢弃的包不重传。轮次无实际时间单位，动画在轮内展开入队、送出和反馈；读数和曲线只计已完成轮次。',
    guide: '按提供的同条件对照分别播放。比较第 2 轮后下一轮的发送量，以及 18 轮的丢弃和交付。为何减速不能立刻清空积压？',
  },
};

function limit(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

function simulateRound(queue, rate, service, capacity, responsive, firstPacket) {
  const incoming = Array.from({ length: rate }, (_, i) => firstPacket + i);
  const available = capacity - queue.length;
  const admitted = incoming.slice(0, available);
  const dropped = incoming.slice(available);
  const filled = [...queue, ...admitted];
  const sent = filled.slice(0, service);
  const remaining = filled.slice(service);
  const congested = dropped.length > 0 || remaining.length >= Math.ceil(capacity / 2);
  const nextRate = responsive
    ? congested ? Math.max(1, Math.floor(rate / 2)) : Math.min(maxSending, rate + 1)
    : rate;
  return { original: queue, rate, incoming, admitted, dropped, filled, sent, remaining, congested, nextRate };
}

function queueFeedback(parameters = {}, frame = 0) {
  const capacity = limit(parameters.capacity, 6, 18, 12);
  const service = limit(parameters.service, 2, 8, 5);
  const initialRate = limit(parameters.initialRate, 1, maxSending, 8);
  const responsive = parameters.mode !== 'fixed';
  const totalSteps = numberOfRounds * framesPerRound;
  const step = limit(frame, 0, totalSteps, 0);
  const roundIndex = Math.floor(step / framesPerRound);
  const phase = (step % framesPerRound) / framesPerRound;
  const history = [{ round: 0, queue: [], queued: 0, attempted: 0, attemptedTotal: 0,
    sentTotal: 0, lostTotal: 0, nextRate: initialRate, congested: false }];
  let action = null;
  for (let round = 1; round <= Math.min(roundIndex + 1, numberOfRounds); round++) {
    const previous = history.at(-1);
    action = simulateRound(previous.queue, previous.nextRate, service, capacity, responsive, previous.attemptedTotal + 1);
    if (round > roundIndex) break;
    history.push({
      round, queue: action.remaining, queued: action.remaining.length, attempted: action.rate,
      admitted: action.admitted, sent: action.sent,
      attemptedTotal: previous.attemptedTotal + action.incoming.length,
      sentTotal: previous.sentTotal + action.sent.length,
      lostTotal: previous.lostTotal + action.dropped.length,
      nextRate: action.nextRate, congested: action.congested,
    });
  }
  return { ...history.at(-1), totalSteps, step, phase, capacity, service, responsive, history,
    action: roundIndex < numberOfRounds ? action : null };
}

export const sequenceCsModels = { queueFeedback };

const ink = '#23445c';
const blue = '#2c6590';
const brass = '#a96931';
let svgCount = 0;

function label(x, y, text, size = 16, extra = '') {
  return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + ink + '" ' + extra + '>' + text + '</text>';
}

function line(x1, y1, x2, y2, color, extra = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" ' + extra + '/>';
}

function materials(id) {
  return '<defs>'
    + '<linearGradient id="'+id+'-plate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6f6ec"/><stop offset="1" stop-color="#dce7ec"/></linearGradient>'
    + '<linearGradient id="'+id+'-casing" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7695a3"/><stop offset=".32" stop-color="#416d87"/><stop offset="1" stop-color="#21445b"/></linearGradient>'
    + '<linearGradient id="'+id+'-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8c6135"/><stop offset=".3" stop-color="#e2c080"/><stop offset=".47" stop-color="#ffe5a7"/><stop offset=".74" stop-color="#ac7740"/><stop offset="1" stop-color="#785434"/></linearGradient>'
    + '<linearGradient id="'+id+'-channel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1c3c4e"/><stop offset="1" stop-color="#5b6e70"/></linearGradient>'
    + '<radialGradient id="'+id+'-packet" cx=".25" cy=".2"><stop stop-color="#fff4cf"/><stop offset=".6" stop-color="#da9460"/><stop offset="1" stop-color="#ac5a23"/></radialGradient>'
    + '<radialGradient id="'+id+'-delivery" cx=".25" cy=".2"><stop stop-color="#d4f4ff"/><stop offset=".62" stop-color="#67abd8"/><stop offset="1" stop-color="#25618b"/></radialGradient>'
    + '<filter id="'+id+'-shadow" x="-20%" y="-25%" width="140%" height="160%"><feDropShadow dx="1" dy="4" stdDeviation="4" flood-color="#264054" flood-opacity=".22"/></filter>'
    + '</defs>';
}

function terminal(id, x, title, value) {
  const metal = 'url(#'+id+'-metal)';
  return '<g filter="url(#'+id+'-shadow)" transform="translate('+x+',58)">'
    + '<rect x="42" y="-18" width="25" height="17" rx="4" fill="'+metal+'"/><rect x="38" y="-21" width="33" height="7" rx="3" fill="'+metal+'"/>'
    + '<rect x="5" y="73" width="20" height="13" rx="3" fill="'+metal+'"/><rect x="82" y="73" width="20" height="13" rx="3" fill="'+metal+'"/>'
    + '<rect width="108" height="78" rx="11" fill="url(#'+id+'-casing)" stroke="#31536a" stroke-width="2"/>'
    + '<path d="M11 16V12Q11 7 17 7H91" fill="none" stroke="#e2f2f0" stroke-opacity=".55" stroke-width="2"/>'
    + '<text x="54" y="33" text-anchor="middle" fill="#fffdf4" font-size="18" font-weight="690">'+title+'</text>'
    + '<text x="54" y="56" text-anchor="middle" fill="#f0f9ff" font-size="15">'+value+'</text></g>';
}

function packet(id, x, y, kind, radius = 7, opacity = 1) {
  return '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" opacity="'+opacity+'" fill="url(#'+id+'-'+kind+')" stroke="#f8eed2" stroke-opacity=".7" stroke-width="1"/>';
}

function scenePackets(id, result) {
  const { action, phase, queue, capacity } = result;
  const left = 231, width = 218, cell = width / capacity;
  const seats = Array.from({ length: capacity }, (_, i) =>
    '<rect x="'+(left + cell*i+1)+'" y="80" width="'+(cell-2)+'" height="41" rx="1" fill="#ffffff" fill-opacity="'+(i % 2 ? '.09' : '.045')+'" stroke="#e1e5d4" stroke-opacity=".23"/>').join('');
  const slot = i => left + width - (i + .5)*cell;
  const radius = Math.min(8.2, cell*.44);
  const waiting = action && phase < 1/3 ? action.original : queue;
  let inBuffer = waiting.map((_, i) => packet(id,slot(i),101,'packet',radius)).join('');
  let inTransit = '';
  if (action && phase < 1/3) {
    const p = phase * 3;
    inTransit = action.incoming.map((_, i) => packet(id,
      160 + 68*p - (i % 4)*7, 89 + Math.floor(i/4)*13, 'packet', 4.8)).join('');
  }
  if (action && phase >= 1/3 && phase < 5/6) {
    const p = (phase-1/3)*2;
    inBuffer = action.remaining.map((_, i) => {
      const start = slot(i+action.sent.length);
      const end = slot(i);
      return packet(id, start + (end-start)*p, 101, 'packet', radius);
    }).join('');
    inTransit = action.sent.map((_, i) => {
      const from = slot(i);
      const progress = Math.min(1, p * (1.35 - .05*i));
      return packet(id, from + (533-from)*progress, 101, 'delivery', radius, 1 - Math.max(0,progress-.92)*8);
    }).join('');
    if (action.dropped.length) {
      inTransit += '<g opacity="'+(1-p*.62)+'"><path d="M218 124v30m-5-7 5 7 5-7" fill="none" stroke="#a8462e" stroke-width="2"/>'
        + label(174,173,'丢弃 '+action.dropped.length,14,'style="fill:#9d492f"') + '</g>';
    }
  }
  if (action && phase >= 5/6) {
    inBuffer = action.remaining.map((_, i) => packet(id,slot(i),101,'packet',radius)).join('');
  }
  const feedback = action && phase >= 5/6 && result.responsive
    ? '<path d="M522 146H153l9-5m-9 5 9 5" fill="none" stroke="'+brass+'" stroke-dasharray="4 4" stroke-width="1.7"/>'
      + packet(id, 522-369*(phase-5/6)*6, 146, 'packet', 5)
    : '';
  return '<rect x="222" y="72" width="235" height="58" rx="8" fill="url(#'+id+'-metal)" stroke="#775c3f" filter="url(#'+id+'-shadow)"/>'
    + '<rect x="229" y="78" width="222" height="45" rx="4" fill="url(#'+id+'-channel)" stroke="#314956" stroke-width="2"/>'
    + seats + inBuffer + inTransit + feedback;
}

function queuePlot(id, result) {
  const left = 68, right = 460, top = 235, base = 338;
  const x = round => left + (right-left) * round / numberOfRounds;
  const y = queue => base - (base-top) * queue / result.capacity;
  const path = result.history.map(record => x(record.round)+' '+y(record.queued)).join('L');
  const threshold = Math.ceil(result.capacity/2);
  const scales = [...new Set([0, threshold, result.capacity])];
  const lines = scales.map(q =>
    line(left,y(q),right,y(q),'#9bb5c1','stroke-opacity=".54"') + label(58,y(q)+5,q,13,'text-anchor="end"')).join('');
  const ticks = [0,3,6,9,12,15,18].map(t =>
    line(x(t),top,x(t),base,'#9bb5c1','stroke-opacity=".42"') + label(x(t),base+18,t,13,'text-anchor="middle"')).join('');
  return label(left,217,'队列长度历史',18,'font-weight="650"')
    + lines + ticks
    + '<path d="M'+path+'L'+x(result.round)+' '+base+'H'+left+'Z" fill="#769eb7" fill-opacity=".23"/>'
    + '<path d="M'+path+'" fill="none" stroke="'+blue+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    + line(left,y(threshold),right,y(threshold),brass,'stroke-width="1.4" stroke-dasharray="5 4"')
    + line(x(result.round),top,x(result.round),base,brass,'stroke-width="1.5" stroke-opacity=".8"')
    + packet(id,x(result.round),y(result.queued),'packet',6)
    + label(right,base+36,'轮次',14,'text-anchor="end"');
}

function queueVisual(_parameters, result) {
  const id = 'queue-stage-' + ++svgCount;
  const action = result.action;
  const stage = !action ? '回放结束'
    : result.phase < 1/3 ? '分组到达' : result.phase < 5/6 ? '链路送出' : '发送反馈';
  const next = result.responsive && result.round && result.congested ? '减速至 ' + result.nextRate + ' 包' : result.nextRate + ' 包';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 675 386" role="img" aria-label="完成 '+result.round+' 轮，队列余 '+result.queued+' 包，累计交付 '+result.sentTotal+' 包，丢弃 '+result.lostTotal+' 包。'+stage+'">'
    + materials(id)
    + '<rect width="675" height="386" rx="12" fill="url(#'+id+'-plate)"/>'
    + line(123,102,551,102,'#80633d','stroke-width="12" stroke-linecap="round"')
    + line(123,99,551,99,'#f0d08f','stroke-width="4" stroke-linecap="round"')
    + label(340,49,'有限缓冲队列 · 容量 '+result.capacity,16,'font-weight="680" text-anchor="middle"')
    + scenePackets(id,result)
    + terminal(id,29,'发送端',(action?.rate ?? result.attempted)+' 包/轮')
    + terminal(id,538,'接收端','上限 '+result.service+' 包/轮')
    + label(340,175,action ? '第 '+(result.round+1)+' 轮 · '+stage : stage,15,'font-weight="620" text-anchor="middle"')
    + line(25,194,650,194,'#b6c6c7','stroke-opacity=".75"')
    + queuePlot(id,result)
    + '<rect x="484" y="227" width="166" height="133" rx="9" fill="#f9f7ec" stroke="#a5b6bc"/>'
    + label(500,253,'已完成 '+result.round+' 轮',17,'font-weight="650"')
    + label(500,281,'送达 '+result.sentTotal+' 包') + label(500,307,'丢弃 '+result.lostTotal+' 包')
    + label(500,333,action ? '下一轮 '+next : '剩余 '+result.queued+' 包',15)
    + '</svg>';
}

export const sequenceCsVisuals = { queueFeedback: queueVisual };
