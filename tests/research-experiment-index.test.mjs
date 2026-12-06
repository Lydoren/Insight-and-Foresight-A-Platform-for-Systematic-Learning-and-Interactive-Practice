import assert from 'node:assert/strict';
import test from 'node:test';
import { researchExperimentIndex } from '../src/components/research-experiment-index.js';
import { computerResearchDirections } from '../src/content/computer-research-directions.js';
import { computerGraphCourses, computerGraphNodes, computerLabIds } from '../src/content/computer-roadmap.js';
import { openAssignments } from '../src/content/open-assignments.js';
import { labLessons } from '../src/labs/course-labs.js';

const courseChapter = href => {
  const [, route, courseId, chapterId] = href.split('/');
  return route === 'learn' && computerGraphCourses.find(course => course.id === courseId)
    ?.chapters.find(chapter => chapter.id === chapterId);
};

test('五个科研方向共用真实目标路线、先修章节、实验与报告任务', () => {
  const expected = ['research-algorithms', 'research-systems', 'research-graphics',
    'research-software-reliability', 'research-ai-data'];
  assert.deepEqual(computerResearchDirections.map(({ path }) => path.id), expected);
  for (const { id, path, actions, outcome } of computerResearchDirections) {
    assert.ok(path.steps.length > 8, id);
    assert.deepEqual(actions.map(({ caption }) => caption), ['学先修', '做实验', '写报告'], id);
    const [prerequisite, experiment, report] = actions;
    assert.ok(outcome.length > 10, id);
    assert.ok(courseChapter(prerequisite.href), prerequisite.href);
    assert.ok(path.steps.some(step => step.action?.[1] === experiment.href), experiment.href);
    const [, route, labId, origin, nodeId] = experiment.href.split('/');
    assert.equal(route, 'experiments', experiment.href);
    assert.ok(computerLabIds.has(labId), labId);
    if (origin === 'from') {
      const node = computerGraphNodes.find(item => item.id === nodeId);
      assert.ok(node && labLessons(labId).some(({ chapter }) => chapter.id === node.chapterId), experiment.href);
    }
    if (id === 'research-ai-data') {
      assert.equal(report.href, '#/open-assignments/station-audit');
      assert.ok(openAssignments.find(task => task.id === 'station-audit').rubric.length);
    } else {
      const chapter = courseChapter(report.href);
      assert.ok(chapter?.depth?.transfer, report.href);
    }
  }
});

test('科研快捷栏默认折叠，每张卡有三步和整条路线，模板可解码编辑', () => {
  const markup = researchExperimentIndex();
  assert.match(markup, /^<details class="research-experiment-index" data-research-index><summary>/u);
  const cards = [...markup.matchAll(/<article[^>]*data-research-direction="([^"]+)">([\s\S]*?)<\/article>/gu)];
  assert.equal(cards.length, 5);
  for (const [index, [, id, card]] of cards.entries()) {
    const direction = computerResearchDirections[index];
    assert.equal(id, direction.id);
    assert.ok(card.includes('href="#/computer/path/' + id + '"'));
    const links = [...card.matchAll(/data-research-action="([^"]+)" href="([^"]+)"/gu)];
    assert.deepEqual(links.map(([, key, href]) => [key, href]),
      direction.actions.map(action => [action.id, action.href]));
  }
  const link = markup.match(/data-research-template href="data:text\/markdown;charset=utf-8,([^"]+)" download="科研复现报告模板\.md"/u);
  assert.ok(link);
  const template = decodeURIComponent(link[1]);
  assert.match(template, /^# 科研复现报告\n/u);
  assert.match(template, /## 实验条件与复跑步骤[\s\S]+## 原始结果与核对[\s\S]+## 结论与适用范围/u);
});
