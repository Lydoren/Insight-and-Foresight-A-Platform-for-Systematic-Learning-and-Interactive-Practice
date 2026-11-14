const followerIds = ['B', 'C', 'D', 'E'];
const roundTripFactors = [0.8, 1.15, 1.5, 1.85];
const offlineByScenario = {
  healthy: [],
  'one-offline': ['E'],
  'two-offline': ['D', 'E'],
  'no-majority': ['C', 'D', 'E'],
};
const frameMs = 5;
const quorum = 3;

export const nextCsDefinitions = {
  distributedQuorum: {
    subject: 'cs',
    label: '副本确认与多数派',
    intro: '跟踪日志的发送、落盘和回执，看看失去多少副本后写入会停下来。',
    courseId: 'cs-distributed',
    chapterId: 'cs-distributed-quorum-replication',
    fields: [['delay', '回执基准延迟', 40, 160, 5, 80, 'ms']],
    select: ['scenario', '网络情况', [
      ['healthy', '所有副本可达'],
      ['one-offline', '副本 E 断开'],
      ['two-offline', '副本 D、E 断开'],
      ['no-majority', '只连通副本 B'],
    ], 'one-offline'],
    instrument: true,
    frameInterval: 78,
    presets: [['仍有多数', { scenario: 'two-offline' }], ['不足多数', { scenario: 'no-majority' }]],
    formula: '5 个固定副本需要 3 份持久化确认。主节点的本地日志计为 1 份。',
    assumption: '主节点已在本任期合法选出，日志前缀匹配。它在模拟时刻 0 持久化当前任期的日志 41，再向可达副本发送。B 至 E 的往返耗时分别是基准延迟的 0.8、1.15、1.5、1.85 倍，取整到毫秒。副本在约 42% 处收到日志，约 63% 处持久化并开始回执。每个副本只计一次。实验只演示固定成员下这条日志的确认，不模拟选举或全协议。',
    guide: '先预测断开两台与三台副本时是否还能提交。逐步对照节点上的「已落盘」和主节点的确认数，再把基准延迟翻倍，比较成功场景的提交时刻。',
    metrics: [['acks', '写入确认', '份'], ['quorum', '多数派阈值', '份'], ['commitTime', '提交时刻', 'ms']],
  },
};

function boundedInteger(value, min, max, fallback) {
  const number = value == null || value === '' ? NaN : Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback;
}

function distributedQuorum(parameters = {}, frame = 0) {
  const delay = boundedInteger(parameters.delay, 40, 160, 80);
  const scenario = Object.hasOwn(offlineByScenario, parameters.scenario) ? parameters.scenario : 'one-offline';
  const offline = offlineByScenario[scenario];
  const timings = followerIds.map((id, index) => {
    const confirmAt = Math.round(delay * roundTripFactors[index]);
    return { id, online: !offline.includes(id), confirmAt, receiveAt: Math.round(confirmAt * 0.42), persistAt: Math.round(confirmAt * 0.63) };
  });
  const totalSteps = Math.ceil((timings.at(-1).confirmAt + 50) / frameMs);
  const step = boundedInteger(frame, 0, totalSteps, 0);
  const time = step * frameMs;
  const nodes = timings.map(({ id, online, confirmAt, receiveAt, persistAt }) => {
    if (!online) return { id, state: 'offline', progress: 0 };
    if (time < receiveAt) return { id, state: 'sending', progress: time / receiveAt };
    if (time < persistAt) return { id, state: 'persisting', progress: (time - receiveAt) / (persistAt - receiveAt) };
    if (time < confirmAt) return { id, state: 'returning', progress: (time - persistAt) / (confirmAt - persistAt) };
    return { id, state: 'confirmed', progress: 1 };
  });
  const acks = 1 + nodes.filter(node => node.state === 'confirmed').length;
  const committed = acks >= quorum;
  const commitTime = committed ? timings.filter(node => node.online)[quorum - 2].confirmAt : null;
  return { step, totalSteps, time, acks, quorum, committed, commitTime, nodes };
}

export const nextCsModels = { distributedQuorum };

const primaryPosition = { x: 320, y: 166, scale: 1.13 };
const followerPositions = [
  { x: 115, y: 81, scale: 0.87 },
  { x: 525, y: 81, scale: 0.87 },
  { x: 100, y: 249, scale: 0.87 },
  { x: 540, y: 249, scale: 0.87 },
];
const positions = [primaryPosition, ...followerPositions];
const states = {
  offline: '未响应',
  sending: '等待日志',
  persisting: '写入日志',
  returning: '已落盘',
  confirmed: '回执已到',
};

const sceneMaterial = `<defs>
  <linearGradient id="dq-surface" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#e9eef3"/><stop offset=".52" stop-color="#f4f6f8"/><stop offset="1" stop-color="#d5dde6"/></linearGradient>
  <pattern id="dq-mesh" width="32" height="22" patternUnits="userSpaceOnUse" patternTransform="skewX(-28)"><path d="M32 0H0V22" fill="none" stroke="#748da9" opacity=".13"/></pattern>
  <linearGradient id="dq-steel" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#eef4fa"/><stop offset=".44" stop-color="#bac9d7"/><stop offset=".58" stop-color="#647f9a"/><stop offset="1" stop-color="#d7e1e7"/></linearGradient>
  <linearGradient id="dq-blue" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#19385a"/><stop offset=".24" stop-color="#3c6691"/><stop offset=".56" stop-color="#789ccc"/><stop offset=".76" stop-color="#3b6a9e"/><stop offset="1" stop-color="#1f4168"/></linearGradient>
  <radialGradient id="dq-blue-top" cx=".34" cy=".16" r=".87"><stop stop-color="#c7e9ff"/><stop offset=".48" stop-color="#7eb5ed"/><stop offset="1" stop-color="#436fae"/></radialGradient>
  <linearGradient id="dq-gray"><stop stop-color="#687481"/><stop offset=".53" stop-color="#b1bbc4"/><stop offset="1" stop-color="#778492"/></linearGradient>
  <linearGradient id="dq-gray-top" x2="0" y2="1"><stop stop-color="#e9eff4"/><stop offset="1" stop-color="#9aa7b6"/></linearGradient>
  <linearGradient id="dq-brass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f9e8bc"/><stop offset=".43" stop-color="#b8a06d"/><stop offset=".65" stop-color="#edcf8a"/><stop offset="1" stop-color="#766346"/></linearGradient>
  <linearGradient id="dq-packet" x2="0" y2="1"><stop stop-color="#fff2c7"/><stop offset=".6" stop-color="#ffbe65"/><stop offset="1" stop-color="#c17028"/></linearGradient>
  <radialGradient id="dq-glow"><stop stop-color="#ffd38c" stop-opacity=".82"/><stop offset="1" stop-color="#ffd38c" stop-opacity="0"/></radialGradient>
  <filter id="dq-shadow" x="-25%" y="-55%" width="165%" height="230%"><feDropShadow dx="4" dy="7" stdDeviation="5" flood-color="#27374c" flood-opacity=".24"/></filter>
</defs>`;

function serverStack(position, node, committed = false) {
  const { x, y, scale } = position;
  const { id, state } = node;
  const active = state !== 'offline';
  const written = ['returning', 'confirmed', 'primary'].includes(state);
  const face = active ? 'blue' : 'gray';
  const base = active ? 'brass' : 'steel';
  const layers = [0, 1, 2].map(layer => {
    const top = -9 - layer * 15;
    return `<path d="M-37 ${top}V${top + 11}C-37 ${top + 29} 37 ${top + 29} 37 ${top + 11}V${top}Z" fill="url(#dq-${face})" stroke="#283b50" stroke-opacity=".46"/>
      <ellipse cy="${top}" rx="37" ry="13" fill="url(#dq-${face}-top)" stroke="#c9e6ff" stroke-opacity=".65"/>
      <path d="M-27 ${top + 12}Q0 ${top + 22} 27 ${top + 12}" fill="none" stroke="#f4f7fa" stroke-opacity=".33"/>
      <rect x="7" y="${top + 12}" width="18" height="4" rx="2" fill="${written ? '#b9f3ff' : '#b4c4d3'}"/>
      <circle cx="-18" cy="${top + 12}" r="2.5" fill="${written ? '#d7f9ad' : '#c5cbd0'}"/>`;
  }).join('');
  const title = state === 'primary' ? '主节点 · A' : '副本 ' + id;
  const status = state === 'primary' ? (committed ? '日志 41 已提交' : '日志 41 已落盘') : states[state];
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <g filter="url(#dq-shadow)">
      <path d="M-48 4V13C-48 34 48 34 48 13V4Z" fill="url(#dq-${base})" stroke="#8a7959" stroke-opacity=".56"/>
      <ellipse cy="4" rx="48" ry="15" fill="url(#dq-${base})" stroke="#fbf0d4" stroke-opacity=".9"/>
      ${layers}
    </g>
    <rect x="-53" y="31" width="106" height="26" rx="6" fill="${active ? '#f4e6c5' : '#e3e8ed'}" stroke="${active ? '#c3ae86' : '#a2b0bd'}"/>
    <text y="49" text-anchor="middle" fill="#20344a" font-size="18" font-weight="700">${title}</text>
    <text y="75" text-anchor="middle" fill="${active ? '#36516e' : '#506377'}" font-size="17">${status}</text>
  </g>`;
}

function connection(node, index) {
  const position = positions[index + 1];
  const right = position.x > primaryPosition.x;
  const low = position.y > primaryPosition.y;
  const x1 = primaryPosition.x + (right ? 45 : -45);
  const y1 = primaryPosition.y + (low ? 4 : -23);
  const x2 = position.x + (right ? -36 : 36);
  const y2 = position.y - 4;
  const offline = node.state === 'offline';
  const confirmed = node.state === 'confirmed';
  const returning = node.state === 'returning';
  const moving = returning || node.state === 'sending';
  const stroke = offline ? '#91a0ac' : (confirmed ? '#268975' : '#8daccd');
  const progress = returning ? 1 - node.progress : node.progress;
  const cx = x1 + (x2 - x1) * progress;
  const cy = y1 + (y2 - y1) * progress;
  return `<g fill="none">
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke="#4b5f73" stroke-width="8" opacity="${offline ? '.13' : '.22'}"/>
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke="${stroke}" stroke-width="4" ${offline ? 'stroke-dasharray="7 7"' : ''}/>
    ${offline ? '' : `<path d="M${x1} ${y1 - 1.8}L${x2} ${y2 - 1.8}" stroke="#f4f8ff" stroke-width="1.4" opacity=".8"/>`}
    ${moving ? `<g transform="translate(${cx} ${cy})">
      <circle r="30" fill="url(#dq-glow)"/>
      <rect x="-15" y="-10" width="30" height="20" rx="3.5" fill="${returning ? '#e1f8db' : 'url(#dq-packet)'}" stroke="${returning ? '#2b806a' : '#874815'}" stroke-width="1.4"/>
      <path d="${returning ? 'M-6 0l4 4l8 -8' : 'M-13 -7L0 2L13 -7M-13 7l7 -6m19 6l-7 -6'}" stroke="${returning ? '#246b58' : '#874815'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>` : ''}
  </g>`;
}

function distributedVisual(_parameters, result) {
  const { acks, committed, commitTime, time, nodes, step, totalSteps } = result;
  const label = `日志 41 · 已确认 ${acks}／5 · ${committed ? '已提交' : '尚未提交'} · ${time} ms`;
  const commitAge = committed ? time - commitTime : 0;
  const pulse = committed && commitAge < 45
    ? `<ellipse cx="320" cy="154" rx="${52 + 0.9 * commitAge}" ry="${33 + 0.42 * commitAge}" fill="none" stroke="#2a9c84" stroke-width="3" opacity="${1 - commitAge / 45}"/>`
    : '';
  const endWithoutQuorum = !committed && step === totalSteps;
  const banner = committed ? `${commitTime} ms · 已提交日志 41` : (endWithoutQuorum ? '本次未达到多数派' : '等待 3 份持久化确认');
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 354" role="img" aria-label="${label}">
    <title>${label}</title>${sceneMaterial}
    <rect x="0" y="0" width="640" height="354" rx="11" fill="url(#dq-surface)"/>
    <rect x="0" y="0" width="640" height="354" rx="11" fill="url(#dq-mesh)"/>
    <text x="320" y="28" text-anchor="middle" fill="#364e67" font-size="16" font-weight="700">日志 41 · 当前 ${time} ms</text>
    ${nodes.map(connection).join('')}
    ${pulse}
    ${nodes.map((node, index) => serverStack(followerPositions[index], node)).join('')}
    ${serverStack(primaryPosition, { id: 'A', state: 'primary' }, committed)}
    <g transform="translate(320 319)">
      <rect x="-116" y="-18" width="232" height="36" rx="18" fill="${committed ? '#dcefe7' : '#f1f5fa'}" stroke="${committed ? '#7fb6a4' : '#abbfd4'}"/>
      <circle cx="-99" cy="0" r="4.5" fill="${committed ? '#26755e' : '#547396'}"/>
      <text x="7" y="6" text-anchor="middle" fill="${committed ? '#1c5949' : '#304965'}" font-size="16" font-weight="700">${banner}</text>
    </g>
  </svg>`;
}

export const nextCsVisuals = { distributedQuorum: distributedVisual };
