import { computerHomeMarkup, homeResumeLink } from './pages/computer-home.js';
import { updateSiteNavigation, focusPageTitle, navItems } from './components/site-navigation.js';
import { watchLocalImages } from './components/local-images.js';
import { mountSiteLight } from './components/site-light.js';
import { mountShiji } from './components/shiji.js';
import { hasStoredCodeActivity, selectLatestCodingDraft } from './tools/coding-draft-resume.js';
import { captureLearningLink, mountLearningReturn } from './core/learning-return.js';
import { captureTopicLink, restoreTopicLink } from './core/navigation.js';
import { graphStyles, shellPaths } from './core/entry-styles.js';
import { siteName } from './core/brand.js';

const main = document.getElementById('main');
const header = document.getElementById('header');
const footer = document.getElementById('footer');
const homeStyles = [];
const entryLinks = [];
const entryModules = new Map();
const entryStyles = new Map();
const workbenchStyles = {
  'algorithm-workbench': [['styles/discovery.css', 'styles/computer.css'], ['styles/algorithm-workbench.css', 'styles/computer.css']],
  'spatial-computing': [['styles/discovery.css', 'styles/computer.css'], ['styles/spatial-computing.css']],
  'usability-lab': [['styles/usability-lab.css']],
};
const experimentStyles = {
  terminalFiles: 'terminal-files',
  studyMinutes: 'study-minutes-trace',
  depthBuffer: 'depth-buffer',
  nearClipping: 'near-clipping',
  perspectiveUv: 'perspective-uv',
  gradientBacktrack: 'gradient-backtrack',
  journalCommit: 'journal-commit',
  arrayAddress: 'array-address',
  packetRoute: 'packet-route',
  batchSavepoint: 'batch-savepoint',
  boundedBuffer: 'bounded-buffer',
};
const sourcePreview = new URLSearchParams(location.search).get('source') === '1';
const initialTitle = document.title;
const routeSegments = () => location.hash.replace(/^#\/?/u, '').split('/').filter(Boolean);
const scrollPositions = new Map();
let displayedHash;
let releaseView;
let releaseLight;
let status;
let startingApp;
let routeChange = 0;
let focusSearch = false;

const version = new URL(document.getElementById('site-boot').href).search;
function releaseAsset(path) {
  const url = new URL(path, import.meta.url);
  if (!sourcePreview) url.search = version;
  return url;
}

function readHomeState() {
  try {
    const data = JSON.parse(localStorage.getItem('zhiwei-learning-v1'));
    if (data && (data.version === undefined || data.version === 1)) return data;
  } catch {}
  return {};
}

async function showHomeHistory(lastLesson, page) {
  const lessonKey = typeof lastLesson === 'string' ? lastLesson
    : lastLesson?.courseId && lastLesson?.chapterId ? lastLesson.courseId+'/'+lastLesson.chapterId : '';
  const hasDraft = hasStoredCodeActivity();
  if (!lessonKey && !hasDraft) return;

  try {
    const response = await fetch(releaseAsset('../assets/site-runtime/home.json'));
    if (!response.ok) return;
    const { lessonKeys, codingExercises } = await response.json();
    if (!page.isConnected || startingApp) return;
    if (lessonKeys.includes(lessonKey)) {
      main.querySelector('.cs-home-actions')?.insertAdjacentHTML('beforeend', homeResumeLink('#/learn/'+lessonKey));
    }
    const draft = hasDraft && selectLatestCodingDraft(codingExercises);
    const entry = main.querySelector('[data-home-coding]');
    if (draft && entry) {
      entry.href = draft.href;
      entry.querySelector('strong').textContent = '继续写代码';
      const description = entry.querySelector('span > span');
      description.textContent = draft.title+' · '+draft.languageLabel;
      description.hidden = false;
    }
  } catch {
    // The default entry links still work when history data cannot be loaded.
  }
}

function showLoadStatus() {
  if (status) return status;
  status = document.createElement('div');
  status.className = 'site-load-status';
  status.setAttribute('role', 'status');
  status.textContent = '正在载入学习页面…';
  if (!document.getElementById('site-opening')) header.after(status);
  main.setAttribute('aria-busy', 'true');
  return status;
}

function finishLoading() {
  main.removeAttribute('aria-busy');
  status?.remove();
  status = null;
}

function preloadModule(url) {
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = url;
  document.head.append(link);
  return link;
}

function insertStyle(path, css, before = null) {
  const node = document.createElement('style');
  node.dataset.siteStyle = 'src/' + path;
  node.textContent = css;
  document.head.insertBefore(node, before);
  return node;
}

function mountShellStyles() {
  // The production boot bundle carries only the styles shared by every light entry.
  const compiled = typeof SHIJI_SHELL_CSS === 'undefined' ? {} : SHIJI_SHELL_CSS;
  for (const path of shellPaths) {
    if (compiled[path]) homeStyles.push(insertStyle(path, compiled[path]));
    else {
      void loadStyles(new URL('./' + path, import.meta.url), {links:homeStyles}).catch(() => {});
      homeStyles.at(-1).dataset.siteStyle = 'src/' + path;
    }
  }
}

function loadStyles(url, { before = null, links } = {}) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  const ready = new Promise((resolve, reject) => {
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', reject, { once: true });
  });
  document.head.insertBefore(link, before);
  links?.push(link);
  return ready;
}

async function loadSourceStyles() {
  const response = await fetch(new URL('../scripts/site-styles.json', import.meta.url));
  if (!response.ok) throw new Error('Could not load site styles');
  const files = await response.json();
  await Promise.all(files.map(file => loadStyles(new URL('../'+file, import.meta.url))));
}

async function startApp(moveFocus) {
  showLoadStatus();
  const appUrl = releaseAsset(sourcePreview ? './app.js' : '../assets/site-runtime/app.js');
  const preload = preloadModule(appUrl);
  try {
    if (sourcePreview) await loadSourceStyles();
    else await loadStyles(releaseAsset('../assets/site-runtime/app.css'));

    releaseView?.();
    releaseLight?.();
    if (moveFocus) window.scrollTo({ top: 0, behavior: 'instant' });
    await import(appUrl.href);
    [...homeStyles, ...entryLinks].forEach(link => link.remove());
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('keydown', searchShortcut);
    document.removeEventListener('click', captureEntryLink);
    finishLoading();
    if (moveFocus && (routeSegments()[0] || 'home') !== 'home') {
      if (focusSearch) document.getElementById('global-search')?.focus();
      else focusPageTitle(main);
    }
  } catch {
    main.removeAttribute('aria-busy');
    document.getElementById('site-opening')?.remove();
    if (!status.isConnected) header.after(status);
    status.textContent = '学习页面暂时无法载入。';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = '重新加载';
    retry.addEventListener('click', () => location.reload());
    status.append(' ', retry);
  } finally {
    preload.remove();
  }
}

function captureEntryLink(event) {
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    main.focus();
    return;
  }
  captureLearningLink(event, main, location.hash);
  captureTopicLink(event);
}

function renderHome(hash) {
  releaseView?.();
  updateSiteNavigation(header, footer, navItems, 'home');
  main.innerHTML = computerHomeMarkup();
  document.title = initialTitle;
  displayedHash = hash;
  releaseView = mountShiji(main, 'home');
  void showHomeHistory(readHomeState().lastLesson, main.firstElementChild);
}

function loadEntryModule(name) {
  if (!entryModules.has(name)) {
    const url = releaseAsset('../assets/site-runtime/'+name+'.js');
    entryModules.set(name, import(url.href).catch(() => {
      // A failed dynamic import stays cached by URL for this document.
      url.searchParams.set('retry', '1');
      return import(url.href);
    }));
  }
  return entryModules.get(name);
}

function loadEntryStyle(path, beforePath, orderedBefore, compiled) {
  if (!entryStyles.has(path)) {
    const before = orderedBefore || homeStyles.find(link => link.dataset.siteStyle === 'src/'+beforePath);
    if (compiled?.[path]) {
      entryLinks.push(insertStyle(path, compiled[path], before));
      entryStyles.set(path, Promise.resolve());
      return entryStyles.get(path);
    }
    const url = releaseAsset('./'+path);
    const loaded = loadStyles(url, { before, links: entryLinks });
    const link = entryLinks.at(-1);
    link.dataset.siteStyle = 'src/'+path;
    const ready = loaded.catch(() => {
      url.searchParams.set('retry', '1');
      const retry = loadStyles(url, { before: link, links: entryLinks });
      entryLinks.at(-1).dataset.siteStyle = 'src/'+path;
      link.remove();
      return retry;
    });
    entryStyles.set(path, ready);
  }
  return entryStyles.get(path);
}

function loadOrderedStyles(paths, order) {
  const positions = new Map(order.map((path,index) => [path,index]));
  return Promise.all(paths.map(path => {
    const before = [...document.head.querySelectorAll('link[rel="stylesheet"],style[data-site-style]')].find(link =>
      positions.get(link.dataset.siteStyle || link.getAttribute('href')) > positions.get(path));
    return loadEntryStyle(path.slice(4), null, before);
  }));
}

async function loadVisual(section) {
  const styles = section === 'catalogue'
    ? ['computer-visual.css', 'research-experiment-index.css']
    : ['computer-visual.css', 'traversal-comparison.css'];
  const compiled = loadEntryModule('visual-styles').then(module => module.default, () => null);
  const [visual] = await Promise.all([
    loadEntryModule('visual'),
    compiled.then(css => Promise.all([
      ...styles.map(path => loadEntryStyle('styles/'+path, 'styles/computer.css', null, css)),
      section ? null : loadEntryStyle('labs/advanced.css', 'styles/tools.css', null, css),
    ])),
  ]);
  return visual;
}

function renderVisual(visual, segments, hash) {
  releaseView?.();
  const catalogue = segments[1] === 'catalogue';
  const options = catalogue
    ? { catalogue, ...visual.readComputerVisualCatalogue(segments.slice(2)) }
    : { catalogue };
  updateSiteNavigation(header, footer, navItems, 'computer-visual');
  main.innerHTML = visual.computerVisualPage(options);
  displayedHash = hash;
  const dispose = visual.mountComputerVisual(main, {
    ...options,
    onCatalogueChange: catalogue ? state => {
      const href = visual.computerVisualCatalogueHref(state);
      if (location.hash !== href) history.replaceState(history.state, '', href);
      displayedHash = location.hash;
      updateSiteNavigation(header, footer, navItems, 'computer-visual');
    } : undefined,
  });
  const disposeShiji = mountShiji(main, 'computer-visual', segments[1]);
  releaseView = () => {
    dispose();
    disposeShiji();
  };
  mountLearningReturn(main, hash);
  document.title = main.querySelector('h1').textContent+' · '+siteName;
}

function isLightVisual([route, section]) {
  return route === 'computer-visual' && (!section || section === 'catalogue');
}

function workbenchEntry([route, section, detail]) {
  if (route === 'computer-visual' && section === 'series') return {
    name: 'visual-series',
    styles: [['styles/visual-experiment-series.css', 'styles/computer.css'],
      ...(detail === 'algorithms' ? [['styles/discovery.css', 'styles/computer.css']] : []),
      ...(detail === 'spatial' ? [['styles/spatial-experiment-series.css', 'styles/computer.css']] : [])],
    prepare: 'prepareVisualSeriesEntry',
  };
  if (route === 'transfer' && !section) return {
    name: 'transfer', styles: [['styles/transfer.css', 'styles/reading.css']], prepare: 'prepareTransferEntry',
  };
  if (route === 'analysis') return {
    name: 'analysis',
    styles: [['styles/analysis-workbench.css', 'styles/reading.css']],
    prepare: 'prepareAnalysisEntry',
  };
  if (route === 'code') {
    if (!section || section === 'catalogue') return {
      name:'coding-catalogue', styles:[['styles/coding-catalogue.css']], prepare:'prepareCodingCatalogueEntry',
    };
    return { name:'coding-workspace', styles:[['styles/coding-workspace.css', 'styles/observatory.css']],
      prepare:'prepareCodingWorkspaceEntry' };
  }
  if (route === 'computer-studio') {
    if (!section || section === 'typing') return {
      name: 'typing', styles: [['styles/typing-studio.css']], prepare: 'prepareTypingEntry',
    };
    if (section === 'project' && !detail) return {
      name: 'project-gallery', styles: [['styles/project-workspaces.css']], prepare: 'prepareProjectGalleryEntry',
    };
  }
  if (route === 'computer') {
    if (section === 'catalogue') return {
      name:'catalogue', styles:[['styles/course-catalogue.css']], prepare:'prepareCatalogueEntry',
    };
    const styles = section === 'path' ? [['styles/computer-goal.css']]
      : [['styles/computer-roadmap.css'],['styles/computer-direction.css'],
        ...(section==='calculus'?[['styles/calculus-direction.css']]:section==='systems'?[['styles/os-direction.css']]:section==='networks'?[['styles/network-direction.css']]:section==='data'?[['styles/database-direction.css']]:[]),
        ['styles/course-catalogue.css']];
    return { name:'curriculum', styles, prepare:'prepareCurriculumEntry' };
  }
  if (route === 'map') return { name: 'graph', styles: graphStyles, prepare: 'prepareGraphEntry' };
  if (route === 'learn') return {
    name: 'lesson', styles: [
      ['styles/learning-v2.css', 'styles/tools.css'],
      ['styles/subject-tactile.css', 'styles/site-light.css'],
    ],
    prepare: 'prepareLessonEntry',
  };
  if (Object.hasOwn(workbenchStyles, route)) {
    const name = route === 'algorithm-workbench' ? 'workbenches' : route;
    return { name, styles: workbenchStyles[route], prepare: 'prepareWorkbench' };
  }
  if (route === 'experiments' && Object.hasOwn(experimentStyles, section)) {
    return {
      name: 'experiments',
      styles: [
        ['labs/advanced.css', 'styles/tools.css'],
        ['styles/experiments-v4.css', 'styles/reading.css'],
        ...(['terminalFiles','studyMinutes'].includes(section) ? [] : [['styles/visual-experiment-series.css', 'styles/computer.css']]),
        ['styles/'+experimentStyles[section]+'.css', 'styles/computer.css'],
      ],
      prepare: 'prepareStandaloneExperiment',
    };
  }
  return null;
}

async function loadWorkbench(entry) {
  if (['graph','typing','project-gallery','transfer','coding-catalogue','coding-workspace','lesson','catalogue','curriculum','experiments','workbenches','spatial-computing','usability-lab','visual-series'].includes(entry.name)) {
    const module = await loadEntryModule(entry.name);
    await Promise.all(entry.styles.map(([path,before]) => loadEntryStyle(path, before, null, module.styleSources)));
    return module[entry.prepare];
  }
  const [module] = await Promise.all([loadEntryModule(entry.name), ...entry.styles.map(([path, before]) =>
    loadEntryStyle(path, before))]);
  return module[entry.prepare];
}

function renderWorkbench(workbench, [route, section], hash) {
  releaseView?.();
  updateSiteNavigation(header, footer, navItems, workbench.section ?? 'computer-visual');
  main.innerHTML = workbench.html;
  displayedHash = hash;
  let disposeShiji;
  function decorate() {
    disposeShiji?.();
    disposeShiji = mountShiji(main, route, section);
    mountLearningReturn(main, location.hash);
  }
  const dispose = workbench.mount(main, {
    onHashReplace: hash => {
      displayedHash = hash;
      updateSiteNavigation(header, footer, navItems, workbench.section ?? 'computer-visual');
    },
    decorate,
    loadStyles: loadOrderedStyles,
    openFullApplication() {
      startingApp ??= startApp(false);
    },
  });
  decorate();
  releaseView = () => {
    dispose?.();
    disposeShiji();
  };
  document.title = (main.querySelector('h1')?.textContent || workbench.title)+' · '+siteName;
}

async function routeChanged(moveFocus = true) {
  if (startingApp) return;
  const transition = ++routeChange;
  const hash = location.hash || '#/home';
  if (displayedHash) {
    scrollPositions.set(displayedHash, window.scrollY);
    if (scrollPositions.size > 24) scrollPositions.delete(scrollPositions.keys().next().value);
  }
  const segments = routeSegments();
  const route = segments[0] || 'home';
  let afterNavigation;
  if (route === 'home') {
    if (displayedHash !== hash) renderHome(hash);
  } else {
    const visual = isLightVisual(segments);
    const workbench = workbenchEntry(segments);
    if (!visual && !workbench) {
      startingApp = startApp(moveFocus);
      return;
    }
    try {
      showLoadStatus();
      let page;
      if (visual) page = await loadVisual(segments[1]);
      else {
        const prepare = await loadWorkbench(workbench);
        if (transition !== routeChange || startingApp) return;
        page = await prepare(segments);
      }
      if (transition !== routeChange || startingApp) return;
      if (!page) {
        startingApp = startApp(moveFocus);
        return;
      }
      if (visual) renderVisual(page, segments, hash);
      else {
        renderWorkbench(page, segments, hash);
        afterNavigation = page.afterNavigation;
      }
    } catch {
      if (transition === routeChange && !startingApp) startingApp = startApp(moveFocus);
      return;
    }
  }
  finishLoading();
  if (moveFocus) {
    window.scrollTo({ top: scrollPositions.get(hash) ?? 0, behavior: 'instant' });
    if (!scrollPositions.has(hash)) focusPageTitle(main);
  }
  afterNavigation?.();
  if (route === 'learn') restoreTopicLink(hash);
}

const onHashChange = () => { void routeChanged(); };

function searchShortcut(event) {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    focusSearch = true;
    location.hash = '/search';
  }
}

mountShellStyles();
watchLocalImages(document);
const initialSegments = routeSegments();
const [initialRoute = 'home'] = initialSegments;
updateSiteNavigation(header, footer, navItems, initialRoute);
if (!sourcePreview && (initialRoute === 'home' || isLightVisual(initialSegments) || workbenchEntry(initialSegments))) {
  const { settings } = readHomeState();
  document.body.classList.toggle('large-text', settings?.largeText === true);
  document.body.classList.toggle('reduce-motion', settings?.reducedMotion === true);
  releaseLight = mountSiteLight(document);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', onHashChange);
  document.addEventListener('keydown', searchShortcut);
  document.addEventListener('click', captureEntryLink);
  void routeChanged(false);
} else {
  startingApp = startApp(false);
}
