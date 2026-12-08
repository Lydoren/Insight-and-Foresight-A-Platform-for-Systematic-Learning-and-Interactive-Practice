import assert from 'node:assert/strict';
import test from 'node:test';
import { researchExperimentIndex } from '../src/components/research-experiment-index.js';
import { computerResearchDirections } from '../src/content/computer-research-directions.js';
import { computerGraphCourses, computerGraphNodes, computerLabIds } from '../src/content/computer-roadmap.js';
import { openAssignments } from '../src/content/open-assignments.js';
import { labLessons } from '../src/labs/course-labs.js';
import { labDefinitions } from '../src/labs/index.js';
import { researchExperimentHref } from '../src/tools/computer-visual-route.js';

const courseChapter = href => {
  const [, route, courseId, chapterId] = href.split('/');
  return route === 'learn' && computerGraphCourses.find(course => course.id === courseId)
    ?.chapters.find(chapter => chapter.id === chapterId);
};

test('六个科研方向共用真实目标路线、先修章节、实验与报告任务', () => {
  const expected = ['research-algorithms', 'research-systems', 'research-graphics',
    'research-software-reliability', 'research-ai-data', 'research-hci'];
  assert.deepEqual(computerResearchDirections.map(({ path }) => path.id), expected);
  for (const { id, path, actions, outcome } of computerResearchDirections) {
    assert.ok(path.steps.length > 8, id);
    assert.deepEqual(actions.map(({ caption }) => caption), ['学先修', '做实验', '写报告'], id);
    const [prerequisite, experiment, report] = actions;
    assert.ok(outcome.length > 10, id);
    assert.ok(courseChapter(prerequisite.href), prerequisite.href);
    assert.ok(path.steps.some(step => step.action?.[1] === experiment.href), experiment.href);
    const [, route, labId, origin, nodeId] = experiment.href.split('/');
    if (id === 'research-hci') assert.equal(experiment.href, '#/usability-lab');
    else {
      assert.equal(route, 'experiments', experiment.href);
      assert.ok(computerLabIds.has(labId), labId);
    }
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

test('科研首屏直接展示六个真实实验及其配套入口，模板可解码编辑', () => {
  const filters = { topic:'research', query:'对象', codeOnly:true };
  const markup = researchExperimentIndex(filters);
  assert.match(markup, /^<section class="research-experiment-index" data-research-index/u);
  assert.match(markup, /data-research-resources aria-expanded="false" aria-controls="rei-directions"/u);
  const cards = [...markup.matchAll(/<article[^>]*data-research-direction="([^"]+)">([\s\S]*?)<\/article>/gu)];
  assert.equal(cards.length, 6);
  for (const [index, [, id, card]] of cards.entries()) {
    const direction = computerResearchDirections[index];
    assert.equal(id, direction.id);
    assert.ok(card.includes('href="#/computer/path/' + id + '"'));
    const experiment = direction.actions.find(action => action.id === 'experiment');
    const renderedTitle = labDefinitions[experiment.href.split('/')[2]]?.label || experiment.label;
    assert.ok(card.includes('<strong>' + renderedTitle + '</strong>'));
    const links = [...card.matchAll(/data-research-action="([^"]+)" href="([^"]+)"/gu)];
    assert.deepEqual(links.map(([, key, href]) => [key, href]),
      ['experiment', 'prerequisite', 'report'].map(key => {
        const action = direction.actions.find(item => item.id === key);
        return [key, key === 'experiment' ? researchExperimentHref(action.href, filters) : action.href];
      }));
  }
  const link = markup.match(/data-research-template href="data:text\/markdown;charset=utf-8,([^"]+)" download="科研复现报告模板\.md"/u);
  assert.ok(link);
  const template = decodeURIComponent(link[1]);
  assert.match(template, /^# 科研复现报告\n/u);
  assert.match(template, /## 实验条件与复跑步骤[\s\S]+## 原始结果与核对[\s\S]+## 结论与适用范围/u);
});

test('科研实验都有清晰回程，原来的课内返回链接仍保留', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  const researchReturnHref = '#/computer-visual/catalogue/research/code/q/%E5%AF%B9%E8%B1%A1';
  try {
    const { view } = await import('../src/core/context.js');
    const { labs } = await import('../src/pages/experiments.js');
    const previousLab = view.lab;
    try {
      for (const {actions} of computerResearchDirections) {
        const experiment = actions.find(action => action.id === 'experiment');
        if (experiment.href === '#/usability-lab') {
          const { usabilityLabPage } = await import('../src/pages/usability-lab.js');
          const href = researchExperimentHref(experiment.href, {topic:'research', query:'对象', codeOnly:true});
          const html = usabilityLabPage(href.split('/').slice(2));
          assert.ok(html.includes('href="' + researchReturnHref + '"'));
          continue;
        }
        const [, , lab, , origin] = experiment.href.split('/');
        view.lab = lab;
        const page = labs(origin, { researchReturnHref });
        assert.ok(page.includes('data-research-return href="' + researchReturnHref + '"'), lab);
        if (origin) assert.ok(page.includes('exp-return-lesson'), origin);
        assert.ok(!labs(origin).includes('data-research-return'), lab);
      }
    } finally {
      view.lab = previousLab;
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
