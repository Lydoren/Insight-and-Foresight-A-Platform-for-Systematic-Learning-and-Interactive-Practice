import { courses, current, isSubjectId, nodeBy, view } from '../core/context.js';
import { graphDetailGate } from '../core/graph-details.js';
import { capturePage } from '../core/navigation.js';
import { treePath } from '../tools/knowledge-tree.js';
import { atlasRelation, atlasShareHref, atlasShareId } from '../tools/graph-atlas.js';
import { observeCatalogueCovers } from './catalogue-covers.js';
import { syncGraphRail } from './graph-rail.js';
import { computerKnowledgeIds } from '../content/computer-roadmap.js';

const graphModes = new Set(['network','tree','route','neighborhood','matrix','panorama']);
const viewKeys = [
  'graphSearch','graphSubject','graphCourse','graphRelation','graphZoom','graphNode','graphMode','graphAll','graphTreeOpen',
  'matrixFrom','matrixTo','panoramaCourse','panoramaZoom','computerGraphQuery','computerGraphPage',
  'computerGraphModule','computerGraphSelection','computerGraphFacet','computerGraphActivity',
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

export function syncKnowledgeView(segments) {
  const [, mode, id] = segments;
  view.graphSearch = '';
  view.graphCourse = 'all';
  view.graphRelation = 'all';
  const shared = atlasShareId(segments);
  if (shared) {
    view.graphNode = shared;
    view.graphMode = 'network';
    view.graphSubject = 'all';
    return;
  }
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

export function locateAtlasSelection(root, { focus = true } = {}) {
  const viewport = root.querySelector('[data-atlas-viewport]');
  const node = viewport?.querySelector('.graph-node[aria-pressed="true"]');
  if (!node) return;
  const canvas = viewport.getBoundingClientRect();
  const target = node.getBoundingClientRect();
  viewport.scrollTo({
    left:viewport.scrollLeft + target.left - canvas.left - (viewport.clientWidth - target.width) / 2,
    top:viewport.scrollTop + target.top - canvas.top - (viewport.clientHeight - target.height) / 2,
    behavior:'instant',
  });
  if (focus) node.focus({preventScroll:true});
}

export function mountKnowledgeController(root, { render: draw, replaceHash, autoLocate = true, prepareDetails }) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let refreshCovers;
  let pan = null;
  const { defer, cancelPending } = graphDetailGate(root, controller.signal, prepareDetails);

  // A route can inherit the overview selection before its text has arrived.
  // Leave course toggles, focus, search and the scroll position untouched.
  function fillDetail() {
    const text = root.querySelector('[data-kg-pending]');
    if (!text) return;
    const node = nodeBy(view.graphNode);
    if (!node || defer(node.description === null, fillDetail)) return;
    text.textContent = node.description;
    text.removeAttribute('data-kg-pending');
    const example = root.querySelector('[data-kg-example]');
    const chapter = courses.find(c => c.id === node.courseId)?.chapters.find(ch => ch.id === node.chapterId);
    if (example && chapter?.example) {
      example.querySelector('p').textContent = chapter.example;
      example.hidden = false;
      example.removeAttribute('data-kg-example');
    }
  }

  // Navigation and course progress work immediately. Late artwork only replaces
  // its own placeholder, preserving expanded chapters, selection and focus.
  function sync() {
    if (controller.signal.aborted) return;
    syncGraphRail(root, computerKnowledgeIds.has(view.graphNode) ? view.graphNode : null, view.graphSubject);
    if (view.graphMode === 'route') refreshCovers ??= observeCatalogueCovers(root, controller.signal);
    refreshCovers?.();
    if (prepareDetails && view.graphMode === 'route') fillDetail();
  }
  const render = () => { draw(); sync(); };
  sync();

  function changeMode(value) {
    if (defer(value !== 'route', () => changeMode(value))) return;
    const mode = isGraphMode(value) ? value : 'network';
    const scope = isSubjectId(view.graphSubject) ? '/'+view.graphSubject : '';
    const hash = '#/map/'+mode+scope;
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
    else if (view.graphMode === 'neighborhood' && control.dataset.keepGraphSearch !== 'true') {
      const center = root.querySelector('.kv-center');
      center?.focus({preventScroll:true});
      center?.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    else {
      root.querySelector('#kg-relationship-canvas [data-action="graph-node"][data-value="'+CSS.escape(value)+'"]')
        ?.focus({preventScroll:true});
    }
  }

  function handleClick(event) {
    const control = event.target.closest?.('[data-action]');
    if (!control) return;
    const { action, value, from, to } = control.dataset;
    if (action === 'graph-node' || action === 'graph-subject') cancelPending();
    switch (action) {
      case 'panorama-course': view.panoramaCourse = value; break;
      case 'panorama-zoom': view.panoramaZoom = Number(value); break;
      case 'matrix-cell': view.matrixFrom = from; view.matrixTo = to; break;
      case 'graph-subject':
        view.graphSubject = value;
        if (value !== 'all' && courses.find(course => course.id === view.graphCourse)?.subject !== value) view.graphCourse = 'all';
        if (value !== 'all') view.graphTreeOpen = [...(view.graphTreeOpen || []), 'subject:'+value];
        break;
      case 'atlas-locate': locateAtlasSelection(root); return;
      case 'atlas-share': void shareAtlasSelection(); return;
      case 'graph-detail': focusGraphPanel(root,'kg-node-detail'); return;
      case 'graph-canvas': focusGraphPanel(root,'kg-relationship-canvas'); return;
      case 'graph-node': selectNode(control,value); return;
      case 'graph-view': changeMode(value); return;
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
    if (action === 'graph-subject') {
      root.querySelector('[data-action="graph-subject"][aria-pressed="true"]')?.focus({preventScroll:true});
    }
  }

  async function shareAtlasSelection() {
    if (!nodeBy(view.graphNode)) return;
    const url = new URL(location.href);
    url.hash = atlasShareHref(view.graphNode);
    const panel = root.querySelector('[data-atlas-share]');
    if (!panel) return;
    const status = panel.querySelector('[role="status"]');
    const field = panel.querySelector('input');
    try {
      await navigator.clipboard.writeText(url.href);
      if (signalActive()) status.textContent = '已复制当前知识点地址。';
    } catch {
      if (!signalActive()) return;
      field.hidden = false;
      field.value = url.href;
      field.focus();
      field.select();
      status.textContent = '可通过选中的地址分享当前知识点。';
    }
    function signalActive() { return !controller.signal.aborted && panel.isConnected; }
  }

  function refreshSearch(input) {
    if (defer(Boolean(input.value.trim()), () => refreshSearch(input))) return;
    const position = input.selectionStart;
    view.graphSearch = input.value.trim();
    render();
    const next = root.querySelector('#graph-search');
    next?.focus({preventScroll:true});
    if (typeof position === 'number') next?.setSelectionRange(position,position);
  }

  root.addEventListener('click', handleClick, options);
  root.addEventListener('change', event => {
    const input = event.target;
    if (input.id === 'atlas-course') {
      view.graphCourse = courses.some(course => course.id === input.value) ? input.value : 'all';
      view.graphZoom = 1;
      render();
      locateAtlasSelection(root, {focus:false});
    } else if (input.id === 'atlas-relation') {
      view.graphRelation = atlasRelation(input.value);
      render();
    }
  }, options);
  root.addEventListener('pointerdown', event => {
    const viewport = event.target.closest?.('[data-atlas-viewport]');
    if (!viewport || event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('.graph-node')) return;
    pan = { viewport, pointer:event.pointerId, x:event.clientX, y:event.clientY, left:viewport.scrollLeft, top:viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-panning');
  }, options);
  root.addEventListener('pointermove', event => {
    if (!pan || pan.pointer !== event.pointerId) return;
    pan.viewport.scrollLeft = pan.left - (event.clientX - pan.x);
    pan.viewport.scrollTop = pan.top - (event.clientY - pan.y);
  }, options);
  function endPan(event) {
    if (!pan || pan.pointer !== event.pointerId) return;
    pan.viewport.classList.remove('is-panning');
    pan = null;
  }
  root.addEventListener('lostpointercapture', endPan, options);
  root.addEventListener('input', event => {
    if (!event.isComposing && event.target.id === 'graph-search') refreshSearch(event.target);
  }, options);
  root.addEventListener('compositionstart', event => {
    if (event.target.id === 'graph-search') cancelPending();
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
  const initialLocation = autoLocate && root.querySelector('[data-atlas-viewport]')
    && (atlasShareId(current()) || matchMedia('(max-width: 760px)').matches)
    ? requestAnimationFrame(() => locateAtlasSelection(root, {focus:false})) : null;
  return () => {
    if (initialLocation !== null) cancelAnimationFrame(initialLocation);
    controller.abort();
  };
}
