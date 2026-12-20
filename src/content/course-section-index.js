import { computerGraphCourses, computerModules } from './computer-roadmap.js';
import { moduleForLesson } from '../tools/computer-path.js';

// Keep only labels, destinations and lesson ownership in the navigation bundle.
const directions = new Map(computerModules.map(module => [module.id, module]));
const direction = (id, glyph, shortTitle) => {
  const module = directions.get(id);
  if (!module) throw new Error('Unknown course direction: ' + id);
  return [shortTitle ?? module.title, '#/computer/' + module.id, glyph];
};

const groups = [
  ['起步', [
    ['路线总览', '#/computer', 'flow'],
    ['键盘练习', '#/computer-studio/typing', 'keyboard'],
    ['课程目录', '#/computer/catalogue', 'book', '#/courses'],
  ]],
  ['计算机基础', [
    direction('foundations', 'laptop', '计算机入门'),
    direction('programming', 'code'),
    direction('data', 'database', '数据处理与数据库'),
    direction('algorithms', 'layers'),
  ]],
  ['数学工具', [
    direction('discrete', 'logic'),
    direction('linear-algebra', 'table'),
    direction('calculus', 'pi'),
    direction('probability', 'chart'),
  ], true],
  ['系统与硬件', [
    direction('hardware', 'chip', '电路与组成原理'),
    direction('systems', 'settings'),
    direction('networks', 'graph'),
    direction('embedded', 'wave'),
    direction('systems-advanced', 'network', '并发与分布式'),
  ], true],
  ['开发与工程', [
    direction('development', 'browser', '网页与应用开发'),
    direction('deployment', 'cloud', '后端接口与部署'),
    direction('engineering', 'branch', '测试与工程交付'),
    direction('security', 'shield', '安全与隐私'),
  ], true],
  ['进阶与研究', [
    direction('theory', 'terminal', '编译与计算理论'),
    direction('graphics', 'cube'),
    direction('scientific-computing', 'curve', '科学计算'),
    direction('data-engineering', 'data', '数据工程'),
    direction('ai', 'spark', 'AI 与机器学习'),
    direction('research', 'scope', '研究设计与复现'),
  ], true],
];

const byCourse = {};
const byChapter = {};
for (const { id, chapters } of computerGraphCourses) {
  const owner = moduleForLesson(id);
  if (owner) byCourse[id] = owner.id;
  for (const chapter of chapters) {
    const exact = moduleForLesson(id, chapter.id);
    if (exact && exact !== owner) byChapter[id + '/' + chapter.id] = exact.id;
  }
}

export const courseSectionIndex = { groups, byCourse, byChapter };
