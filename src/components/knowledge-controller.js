import { courses, current, isSubjectId, nodeBy, view } from '../core/context.js';
import { capturePage } from '../core/navigation.js';
import { treePath } from '../tools/knowledge-tree.js';

const graphModes = new Set(['network','tree','route','neighborhood','matrix','panorama']);
const viewKeys = [
  'graphSearch','graphSubject','graphZoom','graphNode','graphMode','graphAll','graphTreeOpen',
  'matrixFrom','matrixTo','panoramaCourse','panoramaZoom','computerGraphQuery','computerGraphPage',
  'computerGraphModule','computerGraphSelection','computerGraphFacet',
];
const historyKey = Symbol.for('shiji-graph-entry-history');
const graphHistory = globalThis[historyKey] ??= new Map();

export const isGraphMode = mode => graphModes.has(mode);

export function rememberGraphPage(hash) {
  graphHistory.delete(hash);
  graphHistory.set(hash, {
    page: capturePage(),
    view: structuredClone(Object.fromEntries(viewKeys.filter(key => Object.hasOwn(view, key)).map(key => [key, view[key]]))),
  });
  if (graphHistory.size > 24) graphHistory.delete(graphHistory.keys().next().value);
}

export function recalledGraphPage(hash) {
  const snapshot = graphHistory.get(hash);
  if (!snapshot) return null;
  for (const key of viewKeys) if (!Object.hasOwn(snapshot.view, key)) delete view[key];
  Object.assign(view, structuredClone(snapshot.view));
  return structuredClone(snapshot.page);
}

function revealTreePath(node) {
  view.graphTreeOpen = [...new Set([...(view.graphTreeOpen || []), ...treePath(node)])];
}

export function syncKnowledgeView([, mode, id]) {
  view.graphSearch = '';
  if (isGraphMode(mode)) {
    view.graphMode = mode;
    view.graphSubject = isSubjectId(id) ? id : 'all';
  } else if (mode === 'node') {
    if (view.graphMode !== 'tree') view.graphMode = 'neighborhood';
    view.graphNode = id;
    view.graphSubject = 'all';
    if (view.graphMode === 'tree') revealTreePath(nodeBy(id));
  } else if (isSubjectId(mode)) {
    view.graphMode = 'network';
    view.graphSubject = mode;
  } else view.graphSubject = 'all';
}

export function focusGraphPanel(root, id) {
  const panel = root.querySelector('#'+id);
  panel?.scrollIntoView({block:'start',behavior:'instant'});
  panel?.focus({preventScroll:true});
}

export function mountKnowledgeController(root, { render, replaceHash, prepareMode }) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let modeRequest = 0;

  async function changeMode(value, control) {
    const mode = isGraphMode(value) ? value : 'network';
    const scope = isSubjectId(view.graphSubject) ? '/'+view.graphSubject : '';
    const hash = '#/map/'+mode+scope;
    const previousHash = location.hash;
    const request = ++modeRequest;
    const switcher = control.closest('.kg-view-switch');
    const currentRequest = () => !controller.signal.aborted && request === modeRequest && previousHash === location.hash;
    const ready = prepareMode?.(mode);
    if (ready) {
      switcher?.setAttribute('aria-busy', 'true');
      try {
        await ready;
      } catch {
        if (currentRequest()) location.hash = hash;
        return;
      } finally {
        if (request === modeRequest) switcher?.removeAttribute('aria-busy');
      }
    }
    if (!currentRequest()) return;
    view.graphMode = mode;
    replaceHash(hash, null);
    render();
  }

  function selectNode(control, value) {
    view.graphNode = value;
    if (view.graphMode === 'neighborhood' && control.dataset.keepGraphSearch !== 'true') {
      view.graphSearch = '';
      view.graphSubject = 'all';
    }
    if (view.graphMode === 'tree') revealTreePath(nodeBy(value));
    const showDetail = window.matchMedia('(max-width: 1100px)').matches || Boolean(control.closest('.kg-detail-nav'));
    if (current()[1] === 'node' && nodeBy(value)) replaceHash('#/map/node/'+encodeURIComponent(value), history.state);
    render();
    if (showDetail) focusGraphPanel(root,'kg-node-detail');
    else {
      root.querySelector('#kg-relationship-canvas [data-action="graph-node"][data-value="'+CSS.escape(value)+'"]')
        ?.focus({preventScroll:true});
    }
  }

  function handleClick(event) {
    const control = event.target.closest?.('[data-action]');
    if (!control) return;
    const { action, value, from, to } = control.dataset;
    switch (action) {
      case 'panorama-course': view.panoramaCourse = value; break;
      case 'panorama-zoom': view.panoramaZoom = Number(value); break;
      case 'matrix-cell': view.matrixFrom = from; view.matrixTo = to; break;
      case 'graph-subject':
        view.graphSubject = value;
        if (value !== 'all') view.graphTreeOpen = [...(view.graphTreeOpen || []), 'subject:'+value];
        break;
      case 'graph-detail': focusGraphPanel(root,'kg-node-detail'); return;
      case 'graph-canvas': focusGraphPanel(root,'kg-relationship-canvas'); return;
      case 'graph-node': selectNode(control,value); return;
      case 'graph-view': void changeMode(value, control); return;
      case 'tree-expand':
        view.graphTreeOpen = [...new Set(courses.flatMap(course => ['subject:'+course.subject,'course:'+course.id]))];
        break;
      case 'tree-collapse':
        view.graphTreeOpen = [...new Set(courses.map(course => 'subject:'+course.subject))];
        break;
      case 'graph-all': view.graphAll = !view.graphAll; view.graphZoom = 1; break;
      case 'zoom-in': view.graphZoom = Math.min(2,view.graphZoom+.2); break;
      case 'zoom-out': view.graphZoom = Math.max(.6,view.graphZoom-.2); break;
      case 'zoom-reset': view.graphZoom = 1; break;
      default: return;
    }
    render();
  }

  function refreshSearch(input) {
    const position = input.selectionStart;
    view.graphSearch = input.value.trim();
    render();
    const next = root.querySelector('#graph-search');
    next?.focus({preventScroll:true});
    if (typeof position === 'number') next?.setSelectionRange(position,position);
  }

  root.addEventListener('click', handleClick, options);
  root.addEventListener('input', event => {
    if (!event.isComposing && event.target.id === 'graph-search') refreshSearch(event.target);
  }, options);
  root.addEventListener('compositionend', event => {
    if (event.target.id !== 'graph-search') return;
    event.stopPropagation();
    refreshSearch(event.target);
  }, options);
  root.addEventListener('toggle', event => {
    const element = event.target;
    if (!element.isConnected || !element.matches?.('details[data-tree-key]') || view.graphSearch) return;
    const opened = new Set(view.graphTreeOpen || []);
    if (element.open) opened.add(element.dataset.treeKey);
    else opened.delete(element.dataset.treeKey);
    view.graphTreeOpen = [...opened];
  }, { ...options, capture:true });
  root.addEventListener('keydown', event => {
    if ((event.key !== 'Enter' && event.key !== ' ') || !event.target.classList.contains('graph-node')) return;
    event.preventDefault();
    event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }, options);
  return () => controller.abort();
}
