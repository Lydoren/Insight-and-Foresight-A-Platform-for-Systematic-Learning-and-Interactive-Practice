import { codingExercises } from '../content/coding-exercises.js';
import { codingLanguages } from './coding-draft-resume.js';

export const codingCatalogueTopics = Object.freeze([
  { id:'all', label:'全部练习', icon:'practice' },
  { id:'foundation', label:'计算机入门', icon:'home', aliases:'零基础 语言基础 beginner' },
  { id:'algorithms', label:'算法与数据结构', icon:'graph', aliases:'算法设计 数据结构 algorithms data structures' },
  { id:'graphics', label:'空间计算与图形', icon:'lab', aliases:'二维 三维 2D 3D 计算机图形学 computer graphics' },
  { id:'systems', label:'系统与硬件', icon:'systems', aliases:'计算机系统 硬件系统 computer systems hardware' },
  { id:'data', label:'数据与科研', icon:'research', aliases:'数据方法 科研实验 data research' },
  { id:'development', label:'软件开发', icon:'code', aliases:'开发技能 软件工程 实际项目 software development' },
]);

export const codingCatalogueStages = Object.freeze([
  { id:'all', label:'全部阶段' },
  { id:'foundation', label:'基础入门' },
  { id:'algorithms', label:'核心算法实作' },
  { id:'systems', label:'系统与工程实作' },
  { id:'research', label:'研究与验证' },
]);

export const codingCatalogueQueryLimit = 120;

const rootHref = '#/code/catalogue';
const topicById = new Map(codingCatalogueTopics.map(item=>[item.id,item]));
const stageById = new Map(codingCatalogueStages.map(item=>[item.id,item]));
const knownExerciseIds = new Set(codingExercises.map(exercise=>exercise.id));

function normalizeQuery(value) {
  if (typeof value !== 'string') return '';
  const line = value.replace(/[\u0000-\u001F\u007F]/gu,' ').replace(/[\uD800-\uDFFF]/gu,'\uFFFD');
  return [...line].slice(0,codingCatalogueQueryLimit).join('').trim();
}

export function normalizeCatalogueWords(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−]/gu,'-')
    .replace(/\ba\s*\*/gu,'astar ')
    .replace(/(\p{Script=Han})([a-z0-9])/gu,'$1 $2')
    .replace(/([a-z0-9])(\p{Script=Han})/gu,'$1 $2');
}

export function codingCatalogueWords(value) {
  return normalizeCatalogueWords(value).match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function normalizeCodingCatalogueBrowse(raw) {
  const value = raw ?? {};
  return {
    topic:topicById.has(value.topic) ? value.topic : 'all',
    stage:stageById.has(value.stage) ? value.stage : 'all',
    query:normalizeQuery(value.query),
    from:knownExerciseIds.has(value.from) ? value.from : null,
    ...(Object.hasOwn(codingLanguages,value.language) ? {language:value.language} : {}),
    ...(['new','draft','passed'].includes(value.progress) ? {progress:value.progress} : {}),
  };
}

export function codingCatalogueHref(raw = {}) {
  const { topic,stage,query,from,language,progress } = normalizeCodingCatalogueBrowse(raw);
  if (topic==='all' && stage==='all' && !query && !from && !language && !progress) return rootHref;
  return rootHref + '/' + topic + (stage==='all' ? '' : '/stage/' + stage)
    + (query ? '/q/' + encodeURIComponent(query) : '') + (language ? '/language/' + language : '')
    + (progress ? '/progress/' + progress : '') + (from ? '/from/' + from : '');
}

export function readCodingCatalogue(segments = []) {
  if (!Array.isArray(segments)) return normalizeCodingCatalogueBrowse();
  const [leading,...tail] = segments;
  const firstIsOption = ['stage','q','language','progress','from'].includes(leading);
  const topic = firstIsOption ? 'all' : leading;
  const rest = firstIsOption ? segments : tail;
  const raw = { topic };
  const seen = new Set();
  for (let index = 0; index < rest.length && rest[index] !== undefined; index+=2) {
    const key = rest[index];
    const value = rest[index+1];
    if (seen.has(key) || typeof value !== 'string' || value.includes('/')) return normalizeCodingCatalogueBrowse();
    seen.add(key);
    if (['stage','language','progress'].includes(key)) raw[key]=value;
    else if (key==='from') raw.from=value;
    else if (key==='q') {
      if (value.length>codingCatalogueQueryLimit*12) continue;
      try { raw.query=decodeURIComponent(value); } catch { raw.query=''; }
    } else return normalizeCodingCatalogueBrowse();
  }
  return normalizeCodingCatalogueBrowse(raw);
}
