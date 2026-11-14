const population = Array.from({ length: 40 }, (_, index) => {
  const group = Math.floor(index / 20);
  const local = index % 20;
  const value = 5.5 + group * 4 + Math.floor(local / 2) * 0.4;
  return { group, index, value, order: (local * 7 + group * 3) % 20 };
});
const groupSize = 20;
const totalSteps = 40;
const modes = ['random','group','value'];

export const sequenceDataDefinitions = {
  missingMechanism: {
    subject: 'data',
    label: '缺失机制与估计',
    intro: '观察同一批设备如何漏报，比较观察均值和分组修正。',
    courseId: 'data-missing-inference',
    chapterId: 'data-missing-inference-missingness-mechanism',
    instrument: true,
    frameInterval: 122,
    fields: [['missingPercent','计划缺失比例',0,40,5,30,'%']],
    select: ['mode','漏报方式',[['random','工位内均衡抽去'],['group','仅在 B 工位均衡抽去'],['value','两工位高值先漏报']],'group'],
    presets: [['工位 B 漏报', { mode:'group', missingPercent:30 }], ['高值漏报', { mode:'value', missingPercent:30 }]],
    formula: '观测均值只用有记录的值。分组估计为 A、B 的观测均值按总体各 50% 加权。',
    assumption: '40 个教学观测，两组各 20。从低耗时到高耗时逐对配平。均衡模式使用固定的低高对称顺序，并非真实随机抽样。B 工位漏报模式只对 B 使用该顺序；高值模式在两工位都优先移除高值。揭示过程按设备轮流展开，分组估计仅在两组都有观测时计算。总体均值是仿真中可知的参照。',
    guide: '先用工位 B 漏报选项播放，比较观察与分组均值。再切换高值漏报：即使知道总体中每组占一半，能否补回同组内没看到的高值？',
    metrics: [['complete','完整组均值','秒'],['observed','观察均值','秒'],['adjusted','分组估计','秒']],
  },
};

function missingMechanism(parameters = {}, frame = 0) {
  const mode = modes.includes(parameters.mode) ? parameters.mode : 'group';
  const percentage = Number.isFinite(parameters.missingPercent) ? Math.max(0, Math.min(40, parameters.missingPercent)) : 30;
  const amount = Math.round(totalSteps * percentage / 100);
  const step = Math.max(0, Math.min(totalSteps, Number.isFinite(frame) ? Math.round(frame) : 0));
  const revealIndex = row => row.order * 2 + row.group;
  const pairedRanks = group => {
    const rows = population.filter(row => row.group === group).sort((a, b) => a.value - b.value || a.order - b.order);
    return Array.from({ length: groupSize }, (_, i) => rows[i % 2 ? groupSize - 1 - Math.floor(i / 2) : Math.floor(i / 2)]);
  };
  const largestFirst = group => population.filter(row => row.group === group).sort((a, b) => b.value - a.value || a.order - b.order);
  const removalOrder = mode === 'value' ? largestFirst : pairedRanks;
  const a = removalOrder(0), b = removalOrder(1);
  const candidates = mode === 'group' ? b : a.flatMap((row, i) => [row, b[i]]);
  const removed = new Set(candidates.slice(0, amount).map(row => row.index));
  const points = population.map(row => ({...row, shown: revealIndex(row) < step, missing: removed.has(row.index)}));
  const visible = points.filter(row => row.shown && !row.missing);
  const mean = list => list.length ? list.reduce((sum, row) => sum + row.value, 0) / list.length : null;
  const first = mean(visible.filter(row => row.group === 0));
  const second = mean(visible.filter(row => row.group === 1));
  return { step, totalSteps, mode, percentage, points, known:visible.length, missing:points.filter(row => row.shown && row.missing).length,
    complete:mean(population), observed:mean(visible), adjusted:first == null || second == null ? null : (first + second) / 2 };
}

export const sequenceDataModels = { missingMechanism };
const teal = '#276653', copper = '#ac582c', ink = '#344a3e', grid = '#c4d3c6';
const fixed = val => val == null ? '—' : val.toFixed(2);
const label = (x,y,t,options='') => '<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="15" '+options+'>'+t+'</text>';
const line = (x1,y1,x2,y2,color,options='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" '+options+'/>';
const middle = 'text-anchor="middle"';
let drawId = 0;

function missingVisual(_parameters, result) {
  const id = 'missing-' + ++drawId;
  const y = val => 260 - (val - 4) / 10 * 164;
  const mx = val => 408 + (val - 4) / 10 * 190;
  const points = result.points.filter(row => row.shown).map(row => {
    const x = 128 + row.group * 130 + ((row.index * 19) % 9 - 4) * 7;
    return '<circle cx="'+x+'" cy="'+y(row.value)+'" r="4.6" stroke="'+(row.missing ? copper : '#eff8ea')
      +'" stroke-width="'+(row.missing ? '2' : '1')+'" fill="'+(row.missing ? 'none' : 'url(#'+id+'-point)')+'"/>';
  }).join('');
  const sampleLines = [4,6,8,10,12,14].map(val => line(47,y(val),331,y(val),grid) + label(39,y(val)+4,val,'text-anchor="end"')).join('');
  const meanLine = (value, yv, heading, color) => label(402,yv-22,heading)
    + line(408,yv,598,yv,grid,'stroke-width="2"')
    + (value !== null ? '<circle cx="'+mx(value)+'" cy="'+yv+'" r="7" fill="'+color+'" stroke="#fbf4e6" stroke-width="2"/>' : '')
    + label(598,yv-22,fixed(value),'text-anchor="end" font-weight="700"');
  const ruler = [4,6,8,10,12,14].map(val => line(mx(val),260,mx(val),267,grid) + label(mx(val),286,val,middle)).join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 326" role="img" aria-label="已揭示 '+result.step
    +' 台，观测 '+result.known+' 台，漏报 '+result.missing+' 台。观察均值 '+fixed(result.observed)+' 秒，分组估计 '+fixed(result.adjusted)+' 秒。">'
    + '<defs><linearGradient id="'+id+'-paper" x2="1" y2="1"><stop stop-color="#f9f7eb"/><stop offset="1" stop-color="#dcebe2"/></linearGradient>'
    + '<radialGradient id="'+id+'-point" cx=".3" cy=".25"><stop stop-color="#a1d2a8"/><stop offset="1" stop-color="'+teal+'"/></radialGradient></defs>'
    + '<rect width="640" height="326" rx="12" fill="url(#'+id+'-paper)"/>'
    + label(49,37,'设备耗时（秒）') + label(402,37,'均值对照（秒）')
    + '<circle cx="54" cy="66" r="5" fill="'+teal+'"/>'+label(65,71,'有记录')
    + '<circle cx="159" cy="66" r="5" fill="none" stroke="'+copper+'" stroke-width="2"/>'+label(171,71,'漏报')
    + sampleLines + line(47,260,331,260,ink) + line(356,42,356,282,grid) + points
    + label(128,287,'工位 A',middle) + label(258,287,'工位 B',middle)
    + label(47,312,'已揭示 '+result.step+' / '+result.totalSteps+' 台')
    + line(mx(result.complete),78,mx(result.complete),259,'#a78b59','stroke-dasharray="5 5"')
    + meanLine(result.complete,108,'完整参照','#725836') + meanLine(result.observed,177,'观察样本',copper)
    + meanLine(result.adjusted,246,'按工位修正',teal) + ruler + '</svg>';
}

export const sequenceDataVisuals = { missingMechanism: missingVisual };
