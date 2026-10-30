import { subjects } from '../content/index.js';

// Content owns names and learning stages; this table owns visual presentation.
export const subjectVisuals = {
  math: {
    icon: 'curve', accent: '#59705a', soft: '#e7ede1',
    art: 'assets/math-art.png', heroViewBox: '610 82 926 400',
    cardViewBox: '54 563 337 270', simulation: 'function', layout: 'illustrated',
    stageIcons: ['graph', 'curve', 'chart', 'flask'],
  },
  cs: {
    icon: 'code', accent: '#456c9d', soft: '#e6edf5',
    art: 'assets/cs-art.png', heroViewBox: '610 82 926 400',
    cardViewBox: '420 563 334 270', simulation: 'binary', layout: 'illustrated',
    stageIcons: ['code', 'graph', 'cube', 'check'],
  },
  physics: {
    icon: 'flask', accent: '#9a642e', soft: '#f3eadb',
    art: 'assets/physics-art.png', heroViewBox: '620 82 916 330',
    cardViewBox: '780 563 339 270', simulation: 'motion', layout: 'illustrated',
    stageIcons: ['curve', 'flask', 'settings', 'cube'],
  },
  data: {
    icon: 'chart', accent: '#2b8484', soft: '#e1efeb',
    art: 'assets/data-art.png', heroViewBox: '650 82 886 410',
    cardViewBox: '1146 563 338 270', simulation: 'regression', layout: 'compact',
    stageIcons: ['help', 'chart', 'graph', 'file'],
  },
};
const defaultVisual = {
  icon: 'book', accent: '#59705a', soft: '#e7ede1', art: '',
  heroViewBox: '610 82 926 400', cardViewBox: null, simulation: null,
  layout: 'illustrated', stageIcons: ['book', 'graph', 'flask', 'check'],
};
export const subjectList = subjects.map((subject) => ({
  ...subject,
  visual: { ...defaultVisual, ...subjectVisuals[subject.id], ...subject.visual },
}));
export const subjectRegistry = new Map(subjectList.map((subject) => [subject.id, subject]));
export const getSubject = (id) => subjectRegistry.get(id) ?? null;
export const isSubjectId = (id) => subjectRegistry.has(id);
export const subjectOptions = (includeAll = false) => [
  ...(includeAll ? [['all', '全部学科']] : []),
  ...subjectList.map(({ id, title }) => [id, title]),
];
