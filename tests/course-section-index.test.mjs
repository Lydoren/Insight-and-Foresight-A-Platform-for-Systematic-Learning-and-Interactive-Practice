import assert from 'node:assert/strict';
import { test } from 'node:test';
import { courseSectionIndex } from '../src/content/course-section-index.js';
import { computerGraphCourses, computerModules } from '../src/content/computer-roadmap.js';
import { moduleForLesson } from '../src/tools/computer-path.js';
import { sectionRailCurrentHref, sectionRailMarkup } from '../src/components/site-navigation.js';

const links = section => [...sectionRailMarkup(section).matchAll(/<a href="([^"]+)"/gu)].map(match => match[1]);
const course = id => '#/computer/' + id;
const current = hash => sectionRailCurrentHref('computer', hash);

test('课程索引保留六组，四组可折叠，键盘入口和二十三个课程方向各出现一次', () => {
  const { groups } = courseSectionIndex;
  assert.deepEqual(groups.map(([label]) => label),
    ['起步', '计算机基础', '数学工具', '系统与硬件', '开发与工程', '进阶与研究']);
  assert.deepEqual(groups.map(([, , folded]) => Boolean(folded)), [false, false, true, true, true, true]);
  assert.deepEqual(groups[1][1].slice(0,3).map(row=>row[1]), ['foundations','programming','data'].map(course));
  const routes = links('computer');
  assert.equal(routes.length, computerModules.length + 3);
  assert.equal(new Set(routes).size, routes.length);
  assert.deepEqual(new Set(routes), new Set(['#/computer', '#/computer-studio/typing', '#/computer/catalogue',
    ...computerModules.map(item => course(item.id))]));
  const html = sectionRailMarkup('computer');
  assert.equal(html.match(/<details /gu).length, 4);
  assert.match(html, /aria-expanded="false" aria-controls="lab-rail-links"/);
  assert.match(html, /键盘练习/);
  assert.equal(current('#/computer-studio'), '#/computer-studio/typing');
  assert.equal(current('#/computer-studio/typing'), '#/computer-studio/typing');
  assert.equal(current('#/computer/catalogue/q/os'), '#/computer/catalogue');
  assert.equal(current('#/computer/path/first-project'), '#/computer');
  assert.equal(current('#/courses'), '#/computer/catalogue');
  assert.equal(current('#/learn/unknown'), '#/computer/catalogue');
  for (const route of routes) assert.equal(current(route), route);
});

test('课程和章节深链与学习页所属方向一致，补充章可跨方向，启动数据只含索引', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(courseSectionIndex)), courseSectionIndex);
  for (const { id, chapters } of computerGraphCourses) {
    const owner = moduleForLesson(id);
    assert.ok(owner, id);
    assert.equal(current('#/learn/' + id), course(owner.id));
    for (const chapter of chapters) {
      const chapterOwner = moduleForLesson(id, chapter.id) ?? owner;
      const route = '#/learn/' + id + '/' + chapter.id;
      assert.equal(current(route), course(chapterOwner.id), route);
      assert.equal(current(route + '/topic/1'), course(chapterOwner.id));
    }
  }
  assert.equal(current('#/learn/physics-circuits/physics-circuits-transfer'), course('embedded'));
  assert.equal(current('#/learn/physics-transmission-lines'), course('networks'));
  assert.equal(current('#/learn/physics-transmission-lines/physics-transmission-lines-sensor-cable-check'), course('embedded'));
  assert.ok(Buffer.byteLength(JSON.stringify(courseSectionIndex)) < 10000);
});

test('项目原有入口、旧别名和分支场景指向同一项目', () => {
  const section = 'computer-studio/project';
  const root = '#/' + section;
  const projects = ['browser', 'quiz', 'image-tool', 'render-stage', 'planner', 'service', 'dashboard',
    'prediction', 'batch', 'sensor', 'compiler', 'journal', 'topology'];
  assert.deepEqual(links(section), [root, ...projects.map(id => root + '/' + id)]);
  for (const route of links(section)) assert.equal(sectionRailCurrentHref(section, route), route);
  for (const [alias, id] of [['schedule','planner'], ['learning-web','quiz'], ['dashboard','dashboard'], ['image-tool','image-tool']]) {
    assert.equal(sectionRailCurrentHref(section, '#/project/' + alias), root + '/' + id);
  }
  assert.equal(sectionRailCurrentHref(section, root + '/service/filter'), root + '/service');
});

test('科研目录、研究路线、复测与分析均有入口，图谱和实验保留原有快捷导航', () => {
  const research = links('research');
  assert.deepEqual(research, ['#/computer/research', '#/computer-visual/catalogue/research', '#/usability-lab', '#/experiment-design', '#/reproduce']);
  for (const route of research) assert.equal(sectionRailCurrentHref('research', route), route);
  assert.equal(sectionRailCurrentHref('research', research[1] + '/page/2'), research[1]);
  assert.equal(sectionRailCurrentHref('computer-visual', research[1]), null);
  assert.equal(sectionRailCurrentHref('map', '#/map/network/focus/k-binary-search'), '#/map/network/focus');
  assert.equal(sectionRailCurrentHref('map', '#/map/node/k-binary-search'), '#/map');
  for (const section of ['map', 'computer-visual']) {
    assert.equal(links(section).length, 8);
    for (const href of links(section)) assert.equal(sectionRailCurrentHref(section, href), href);
  }
  assert.equal(sectionRailMarkup('practice'), '');
});
