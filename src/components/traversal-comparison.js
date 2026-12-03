import { esc, icon, link } from './ui.js';
import { defaultTraversalWeight, traversalNodes, traversalScenarios, weightedTraversalId, weightedTraversalScenario } from '../labs/traversal-comparison.js';
import { bindPlayback, playbackMarkup } from '../labs/playback.js';
import { traceLink } from '../tools/algorithm-workbench.js';
import { visualSeriesReturnLink } from './visual-series-return.js';

const positions = { A:[48,91], B:[142,34], C:[142,149], D:[247,34], E:[247,149], F:[342,91] };
const costPositions = { A:[46,91], B:[191,34], C:[140,149], D:[254,149], E:[344,91] };
const breadth = { key:'breadth', title:'广度优先搜索', short:'BFS', structure:'队列（先进先出）', experiment:'bfs', icon:'route' };
const depth = { key:'depth', title:'深度优先搜索', short:'DFS', structure:'栈（后进先出）', experiment:'dfs', icon:'layers' };
const weighted = { key:'weighted', title:'按耗时搜索', short:'Dijkstra', structure:'候选（最小耗时先取）', experiment:'routingDijkstra', icon:'route' };
const scenarios = [...traversalScenarios, { id:weightedTraversalId, label:'加权最短路' }];

let selected = traversalScenarios[0];
let step = 0;
let answer = null;
let cost = defaultTraversalWeight;

const edgeId = (from, to) => from < to ? from + to : to + from;
const modesFor = scenario => [breadth, scenario.weights ? weighted : depth];
const frameFor = (scenario, mode, index) => scenario[mode.key][Math.min(index, scenario[mode.key].length - 1)];

function activeEdges(frame) {
  if (frame.path.length) return new Set(frame.path.slice(1).map((to, index) => edgeId(frame.path[index], to)));
  return new Set(frame.edge ? [frame.edge] : frame.via ? [edgeId(frame.current, frame.via)] : []);
}

function graph(scenario, index) {
  const frames = modesFor(scenario).map(mode => frameFor(scenario, mode, index));
  const [first, second] = frames.map(activeEdges);
  const coordinates = scenario.weights ? costPositions : positions;
  const edges = scenario.edges.map(edge => {
    const [a,b] = edge;
    const [x,y] = coordinates[a];
    const [endX,endY] = coordinates[b];
    const state = first.has(edge) ? second.has(edge) ? 'is-shared' : 'is-breadth' : second.has(edge) ? 'is-other' : '';
    if (edge === 'CF') return '<path class="'+state+'" d="M'+x+' '+y+' Q 266 216 '+endX+' '+endY+'"/>';
    return '<line class="'+state+'" x1="'+x+'" y1="'+y+'" x2="'+endX+'" y2="'+endY+'"/>';
  }).join('');
  const weights = scenario.weights ? scenario.edges.map(edge => {
    const [a,b] = edge;
    const [x,y] = coordinates[a];
    const [endX,endY] = coordinates[b];
    return '<g class="cv-edge-weight" transform="translate('+((x+endX)/2)+' '+((y+endY)/2)+')">'
      +'<rect x="-12" y="-11" width="24" height="22" rx="7"/><text y="1">'+scenario.weights[edge]+'</text></g>';
  }).join('') : '';
  const nodes = (scenario.nodes ?? traversalNodes).map(node => {
    const [x,y] = coordinates[node];
    const left = frames[0].current === node;
    const right = frames[1].current === node;
    const pending = frames.some(frame => frame.pending.includes(node));
    const visited = frames.some(frame => frame.visited.includes(node));
    const origin = node === scenario.start;
    const state = left || right ? (left && right ? 'is-shared' : left ? 'is-breadth' : 'is-other')
      : origin ? 'is-origin' : pending ? 'is-pending' : visited ? 'is-visited' : '';
    return '<g class="cv-traversal-node '+state+'" transform="translate('+x+' '+y+')">'
      +(node === scenario.target ? '<circle r="22" class="cv-goal-ring"/>' : '')
      +'<circle class="cv-node-body" r="17"/><text y="1">'+node+'</text></g>';
  }).join('');
  const routes = scenario.edges.map(edge => edge.split('').join('—')
    +(scenario.weights ? ' '+scenario.weights[edge]+' 分钟' : ''));
  return '<svg class="cv-traversal-graph" viewBox="0 0 390 190" role="img" aria-label="'
    +esc('起点 '+scenario.start+'，目标 '+scenario.target+'。边 '+routes.join('、'))
    +'"><g class="cv-traversal-edges">'+edges+'</g>'+weights+nodes+'</svg>';
}

function drawFrame(scenario, mode, index) {
  const frame = frameFor(scenario, mode, index);
  const items = frame.pending.map(node => '<li>'+node+(scenario.weights ? ' '+frame.distances[node] : '')+'</li>').join('');
  const visit = frame.visited.join(' → ') || '尚未开始';
  let result = frame.message;
  if (frame.path.length) {
    const weight = scenario.weights ? '，'+frame.path.slice(1).reduce((sum, to, i) =>
      sum + scenario.weights[edgeId(frame.path[i], to)], 0)+' 分钟' : '';
    result = '路线 '+frame.path.join(' → ')+'，'+(frame.path.length - 1)+' 条边'+weight;
  } else if (!result) {
    result = frame.done ? '候选已用尽，终点不可达'
      : frame.current ? '已访问 '+frame.visited.length+' / '+traversalNodes.length+' 个节点，候选 '+frame.pending.length+' 个。'
      : '等待访问 '+scenario.start;
  }
  return '<div class="cv-traversal-facts"><div><strong>当前节点</strong><span class="cv-traversal-current">'+(frame.current ?? '—')+'</span></div>'
    +'<div class="cv-traversal-frontier"><strong>'+mode.structure+'</strong>'
    +(items ? '<ol aria-label="候选节点，先取首项">'+items+'</ol>' : '<span class="cv-traversal-empty">空</span>')+'</div></div>'
    +'<div class="cv-traversal-status"><p class="cv-traversal-visited"><strong>访问顺序</strong> '+visit+'</p>'
    +'<p class="cv-traversal-result" data-traversal-done="'+frame.done+'"><strong>状态</strong> '+esc(result)+'</p></div>';
}

function prediction() {
  const controls = selected.answers.map((label, i) => '<button type="button" data-traversal-answer="'+i+'" aria-pressed="'
    +(answer === i)+'">'+esc(label)+'</button>').join('');
  const feedback = answer === null ? '' : feedbackText(answer === selected.correct);
  return '<p id="cv-traversal-question">'+esc(selected.question)+'</p>'
    +'<div class="cv-traversal-choices" role="group" aria-labelledby="cv-traversal-question">'+controls+'</div>'
    +'<p class="cv-traversal-feedback" role="status">'+esc(feedback)+'</p>';
}

function feedbackText(correct) {
  return (correct ? '预测正确。' : '可以沿图中的路线核对。')+' '+selected.explanation;
}

const legend = () => '<span class="cv-traversal-key-breadth">BFS</span><span class="cv-traversal-key-other">'
  +modesFor(selected)[1].short+'</span><span class="cv-traversal-key-shared">共用边</span>';

function panel(mode, href) {
  return '<article class="cv-traversal-panel cv-traversal-'+mode.key+'"><header><h3>'
    +icon(mode.icon)+'<span>'+mode.title+' <b>('+mode.short+')</b></span></h3>'
    +(href ? link(href,'完整实验 '+icon('arrow')) : '')+'</header>'
    +'<div data-traversal-panel="'+mode.key+'">'+drawFrame(selected, mode, step)+'</div></article>';
}

const objective = () => selected.weights
  ? '比较最少边数与最短耗时。'
  : '对比 BFS 与 DFS 的访问过程。';

const workbenchHref = () => selected.weights
  ? traceLink('path', selected.input, step)
  : '#/algorithm-workbench/path';

export function traversalComparison(experiments) {
  const route = globalThis.location?.hash;
  const seriesBack = route?.startsWith('#/computer-visual/traversal/')
    ? visualSeriesReturnLink(route) : '';
  const links = ['bfs','dfs','routingDijkstra'].map(id =>
    ' data-traversal-link-'+id.toLowerCase()+'="'+esc(experiments.find(item => item.id === id)?.observation ?? '')+'"').join('');
  const options = scenarios.map(scenario => '<label><input type="radio" name="traversal-scenario" value="'
    +scenario.id+'" data-traversal-scenario'+(selected.id === scenario.id ? ' checked' : '')+'><span>'
    +esc(scenario.label)+'</span></label>').join('');
  return '<section class="cv-traversal" data-traversal aria-labelledby="cv-traversal-title"'+links+'>'
    +'<header><h2 id="cv-traversal-title" tabindex="-1">图搜索对照台</h2>'
    +'<fieldset class="cv-traversal-scenes"><legend>选择情境</legend><div>'+options+'</div></fieldset></header>'
    +seriesBack
    +'<div class="cv-traversal-weight" data-traversal-weight-controls'+(selected.weights ? '' : ' hidden')+'>'
    +'<label for="cv-traversal-weight">A—B 边耗时 <strong data-traversal-weight-value>'+cost+'</strong> 分钟</label>'
    +'<input id="cv-traversal-weight" data-traversal-weight type="range" min="0" max="9" step="1" value="'+cost+'" aria-valuetext="'+cost+' 分钟"></div>'
    +'<div class="cv-traversal-timeline"><p><strong>实验目标</strong> <span data-traversal-objective>'+objective()+'</span></p>'
    +playbackMarkup('cv-traversal').replace('实验播放控制','图搜索播放控制')+'</div>'
    +'<div class="cv-traversal-panels"><figure class="cv-traversal-graph-panel"><figcaption class="cv-traversal-legend" data-traversal-legend>'+legend()+'</figcaption>'
    +'<div data-traversal-graph>'+graph(selected, step)+'</div></figure><div class="cv-traversal-methods" data-traversal-methods>'
    +modesFor(selected).map(mode => panel(mode, experiments.find(entry => entry.id === mode.experiment)?.observation)).join('')+'</div></div>'
    +'<section class="cv-traversal-prediction" aria-label="预测并核对" data-traversal-prediction>'+prediction()+'</section>'
    +'<footer><a href="'+esc(workbenchHref())+'" data-traversal-workbench>在算法工作台练习边权选路 '+icon('arrow')+'</a></footer></section>';
}

export function mountTraversalComparison(root) {
  const methods = root.querySelector('[data-traversal-methods]');
  const graphHost = root.querySelector('[data-traversal-graph]');
  const activity = root.querySelector('[data-traversal-prediction]');
  const picker = root.querySelector('.cv-traversal-scenes');
  const weight = root.querySelector('[data-traversal-weight]');
  const weightValue = root.querySelector('[data-traversal-weight-value]');
  const workbench = root.querySelector('[data-traversal-workbench]');
  let modes = modesFor(selected);
  const playback = bindPlayback(root, {
    getMax: () => selected.last,
    initialStep: step,
    interval: 620,
    onFrame(index) {
      step = index;
      graphHost.innerHTML = graph(selected, step);
      for (const mode of modes) methods.querySelector('[data-traversal-panel="'+mode.key+'"]').innerHTML = drawFrame(selected, mode, step);
      workbench.setAttribute('href', workbenchHref());
    },
  });
  function resetAnswer() {
    answer = null;
    activity.innerHTML = prediction();
  }
  function selectScenario(id) {
    if (id === selected.id) return true;
    const scenario = id === weightedTraversalId ? weightedTraversalScenario(cost) : traversalScenarios.find(scene => scene.id === id);
    if (!scenario) return false;
    selected = scenario;
    picker.querySelector('[data-traversal-scenario][value="'+scenario.id+'"]').checked = true;
    modes = modesFor(selected);
    methods.innerHTML = modes.map(mode => panel(mode, root.getAttribute('data-traversal-link-'+mode.experiment.toLowerCase()))).join('');
    root.querySelector('[data-traversal-legend]').innerHTML = legend();
    root.querySelector('[data-traversal-weight-controls]').hidden = !selected.weights;
    root.querySelector('[data-traversal-objective]').textContent = objective();
    resetAnswer();
    playback.reset();
    return true;
  }
  function changeScenario(event) {
    if (event.target.matches('[data-traversal-scenario]')) selectScenario(event.target.value);
  }
  function changeWeight() {
    cost = Number(weight.value);
    weightValue.textContent = cost;
    weight.setAttribute('aria-valuetext',cost+' 分钟');
    selected = weightedTraversalScenario(cost);
    resetAnswer();
    playback.reset();
  }
  function check(event) {
    const control = event.target.closest('[data-traversal-answer]');
    if (!control) return;
    answer = Number(control.dataset.traversalAnswer);
    const correct = answer === selected.correct;
    for (const option of activity.querySelectorAll('[data-traversal-answer]')) {
      option.setAttribute('aria-pressed', String(option === control));
    }
    activity.querySelector('[role="status"]').textContent = feedbackText(correct);
    root.dispatchEvent(new CustomEvent('shiji-result', { bubbles:true, detail:{ correct, activity:'visual' } }));
  }
  picker.addEventListener('change', changeScenario);
  weight.addEventListener('input', changeWeight);
  activity.addEventListener('click', check);
  return {
    selectScenario,
    pause: () => playback.pause(),
    dispose() {
      picker.removeEventListener('change', changeScenario);
      weight.removeEventListener('input', changeWeight);
      activity.removeEventListener('click', check);
      playback.dispose();
    },
  };
}
