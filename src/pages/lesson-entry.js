import { loadLessonModel } from '../content/lesson-entry-data.js';
import { lessonStyleOrder } from '../content/lesson-entry-index.js';
import { isRecord, stringList } from '../core/learning-progress.js';
import { readStoredLearningRecord, updateStoredLearningRecord } from '../core/learning-storage-record.js';
import { recordLessonVisit } from '../core/lesson-visits.js';
import { notify } from '../core/notify.js';
import { view } from '../core/view-state.js';
import { capturePage, recalledPage, rememberPage, restorePage, revealTopic } from '../core/navigation.js';
import { goalLearningOrigin } from '../core/learning-return.js';
import { handleLessonInteraction, pauseWorkedPlayback } from '../components/worked-steps.js';
import { renderLesson, revealActiveLessonChapter } from './lesson-view.js';

let activeReader;
const firstLabs = new Set(['terminalFiles','studyMinutes','switchLearning','sqlWorkbench']);

export function lessonSimulationFile(type) {
  return firstLabs.has(type) ? 'lesson-core-simulation.js' : 'lesson-simulation.js';
}

function readingState(record) {
  const notes = isRecord(record?.notes) ? Object.fromEntries(Object.entries(record.notes)
    .filter(([,text]) => typeof text === 'string')) : {};
  return { completed: stringList(record?.completed), bookmarks: stringList(record?.bookmarks), notes };
}

function mountSimulation(host, model, { loadStyles, openFullApplication }) {
  if (!host || !model.chapter.simulation) return () => {};
  const type = model.chapter.simulation;
  let stopped = false;
  let starting;
  let dispose;
  const watcher = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) void start();
  }, { rootMargin: '160px' });
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = '启动课内推演';
  button.addEventListener('click', () => { void start(); });
  host.append(button);
  watcher.observe(host);

  function start() {
    if (stopped || starting) return starting;
    watcher.disconnect();
    const loading = document.createElement('p');
    loading.setAttribute('role','status');
    loading.textContent = '正在载入课内推演…';
    host.replaceChildren(loading);
    const file = lessonSimulationFile(type);
    starting = import(new URL('../../assets/site-runtime/'+file, import.meta.url).href)
      .then(async runtime => {
        if (stopped) return;
        await loadStyles(runtime.lessonSimulationStyles(type), lessonStyleOrder);
        if (stopped) return;
        host.replaceChildren();
        dispose = runtime.mountLessonSimulation(host, type, model.chapter.id);
      }).catch(() => {
        if (stopped) return;
        loading.textContent = '暂时无法载入推演。';
        button.textContent = '打开完整课页';
        button.addEventListener('click', openFullApplication, { once:true });
        host.replaceChildren(loading, button);
      });
    return starting;
  }

  return () => {
    stopped = true;
    watcher.disconnect();
    dispose?.();
  };
}

export async function prepareLessonEntry([, courseId, chapterId, topic, ...rest]) {
  if (rest.length || (topic && !topic.startsWith('topic-'))) return null;
  const hash = location.hash;
  const model = await loadLessonModel(courseId, chapterId);
  if (!model || location.hash !== hash) return null;

  activeReader?.remember();
  activeReader = undefined;
  const restored = recalledPage(hash, view);
  const goalReturn = goalLearningOrigin(hash);
  const state = readingState(readStoredLearningRecord());
  const render = () => renderLesson(model, { state, view, goalReturn });
  return {
    section: 'computer',
    html: render(),
    afterNavigation() {
      if (restored) restorePage(restored);
      else {
        revealActiveLessonChapter(document.getElementById('main'));
        if (topic) revealTopic(topic, hash);
      }
    },
    mount(main, options) {
      const { key } = model;
      const page = { remember: () => rememberPage(hash, view) };
      activeReader = page;
      updateStoredLearningRecord(record => {
        record.lastLesson = key;
        recordLessonVisit(record, key);
      });
      const controller = new AbortController();
      const listeners = { signal:controller.signal };
      const host = main.querySelector('#simulation-host');
      const disposeSimulation = mountSimulation(host, model, options);

      function rerender() {
        const snapshot = capturePage();
        pauseWorkedPlayback();
        main.innerHTML = render();
        if (host) main.querySelector('#simulation-host')?.replaceWith(host);
        options.decorate();
        restorePage(snapshot);
      }

      function save(update, message) {
        const saved = updateStoredLearningRecord(update);
        if (saved) Object.assign(state, readingState(readStoredLearningRecord()));
        else update(state);
        if (message) notify(saved ? message : '当前浏览器无法保存数据，请使用数据导出保留本次记录。');
      }

      function saveNote(input, message) {
        if (!input) return;
        save(record => {
          record.notes = { ...(isRecord(record.notes) ? record.notes : {}), [key]: input.value };
        }, message);
      }

      main.addEventListener('click', event => {
        if (handleLessonInteraction(event)) return;
        const control = event.target.closest?.('[data-action]');
        switch (control?.dataset.action) {
          case 'note-tab':
            view.noteTab = control.dataset.value === 'true';
            rerender();
            break;
          case 'complete':
            save(record => { record.completed = [...new Set([...stringList(record.completed), key])]; }, '已记录本节完成情况');
            rerender();
            break;
          case 'bookmark':
            save(record => {
              const bookmarks = stringList(record.bookmarks);
              record.bookmarks = bookmarks.includes(key) ? bookmarks.filter(item => item !== key) : [...bookmarks, key];
            }, '收藏已更新');
            rerender();
            break;
          case 'save-note':
            saveNote(main.querySelector('#lesson-note'), '笔记已保存');
            break;
          case 'review-add':
            save(record => {
              const reviews = isRecord(record.reviews) ? record.reviews : {};
              record.reviews = { ...reviews, [key]: isRecord(reviews[key]) ? reviews[key] : {recall:''} };
            }, '已加入复习工作台');
            break;
        }
      }, listeners);
      main.addEventListener('input', event => {
        if (event.target.id === 'lesson-note' && !event.isComposing) saveNote(event.target);
      }, listeners);
      main.addEventListener('compositionend', event => {
        if (event.target.id === 'lesson-note') saveNote(event.target);
      }, listeners);
      return () => {
        if (activeReader === page) {
          page.remember();
          activeReader = undefined;
        }
        controller.abort();
        pauseWorkedPlayback();
        disposeSimulation();
      };
    },
  };
}
