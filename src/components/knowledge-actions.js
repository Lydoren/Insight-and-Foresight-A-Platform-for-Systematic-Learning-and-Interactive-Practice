import { esc, icon, link } from './ui.js';
import { smallIllustratedIcon } from './illustrated-icon.js';
import { exerciseSticker } from './exercise-sticker.js';

const labels = {
  course: ['course', '学习课程'],
  lab: ['lab', '做可视化实验'],
  code: ['code', '写代码'],
  training: ['practice', '动手训练'],
  project: ['project', '做项目'],
  practice: ['practice', '练习题'],
};

function actionLink(type, action) {
  const [art, title] = labels[type];
  return '<a class="ka-card ka-' + type + '" data-knowledge-action="' + type + '" href="' + esc(action.href) + '">'
    + smallIllustratedIcon(art) + '<span><span>' + esc(action.caption ?? title) + '</span><strong>' + esc(action.label) + '</strong></span>'
    + icon('arrow') + '</a>';
}

export function knowledgeActionHeader(label, { id, tag = '', status = '' } = {}) {
  return '<header class="ka-title"><img class="ka-title-scene" loading="lazy" src="assets/shiji-graph-detail.webp" alt="" width="840" height="280" decoding="async">'
    + exerciseSticker('retest', 'ka-title-mascot', {lazy:true})
    + '<div><h2 id="' + esc(id) + '" tabindex="-1">' + esc(label) + '</h2>'
    + (tag ? '<p>' + esc(tag) + '</p>' : '') + (status ? '<p class="ka-status">' + esc(status) + '</p>' : '')
    + '</div></header>';
}

export function knowledgeActionPanel({ course, labs, code, labCode = [], studio = [], practice, chapterLabs, chapterCode }) {
  const linkedLabs = new Set(labCode.map(item => item.labId));
  const visibleLabs = [...labs, ...chapterLabs.filter(item => linkedLabs.has(item.id))];
  const visibleCode = [...code, ...labCode];
  const extras = [
    ...chapterLabs.filter(item => !linkedLabs.has(item.id)).map(action => ['lab',action]),
    ...chapterCode.filter(item => !visibleCode.some(primary => primary.id === item.id)).map(action => ['code',action]),
  ];
  return '<nav class="ka-actions" aria-label="学习与实作" data-knowledge-actions>'
    + '<h3>学习与实作</h3>'
    + '<div class="ka-cards">'
    + (course ? actionLink('course', course) : '')
    + visibleLabs.map(action => actionLink('lab', action)).join('')
    + visibleCode.map(action => actionLink('code', action)).join('')
    + studio.map(action => actionLink(action.kind, action)).join('')
    + (practice ? actionLink('practice', practice) : '')
    + '</div>'
    + (extras.length ? '<details class="ka-extension" data-knowledge-extension><summary>本章延伸</summary><ul>'
      + extras.map(([type,action]) => '<li>' + link(action.href, icon(type === 'lab' ? 'flask' : 'code')
        + '<span>' + esc(action.label) + '</span>' + icon('arrow')) + '</li>').join('')
      + '</ul></details>' : '') + '</nav>';
}

export function knowledgeWorkspace(canvas, detail, detailFirst) {
  return detailFirst ? detail + canvas : canvas + detail;
}

export function knowledgeDetailJump(selected, detailFirst) {
  return selected && !detailFirst ? '<button type="button" class="ka-detail-jump" data-action="graph-detail">'
    + '查看当前知识点 ' + icon('arrow') + '</button>' : '';
}
