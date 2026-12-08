import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { reconcileCohortGroups } from '../src/content/coding-cohort-metrics.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

test('数据质量、管道与分组先修接入真实 SQLite、代码和看板', () => {
  const prefix = 'n-data-cohort-metrics-';
  for (const [from, to, type] of [
    ['d-observation-unit', prefix + 'cohort-scope', '前置'],
    ['d-data-missing-mechanism', prefix + 'cohort-scope', '前置'],
    ['k-data-grouping', prefix + 'cohort-scope', '前置'],
    ['n-data-pipeline-reproducible-release', prefix + 'cohort-scope', '前置'],
    [prefix + 'cohort-scope', prefix + 'membership-grain', '前置'],
    [prefix + 'membership-grain', prefix + 'reconcile-and-deliver', '前置'],
    [prefix + 'reconcile-and-deliver', 'k-testing-reproduction', '应用'],
  ]) assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);

  for (const slug of ['membership-grain', 'reconcile-and-deliver']) {
    const node = prefix + slug;
    const { course, chapter } = labLessons('sqlWorkbench').find(({ chapter }) => chapter.concepts.includes(node));
    const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
    assert.equal(actions.labs[0].href, '#/experiments/sqlWorkbench/from/' + node);
    if (slug === 'reconcile-and-deliver') {
      assert.equal(actions.labs[0].href, reconcileCohortGroups.links.lab);
      assert.equal(actions.code[0].href, '#/code/reconcile-cohort-groups');
      assert.ok(chapter.materials.some(({ href }) => href === '#/analysis'));
      assert.ok(course.materials.some(({ file }) => file === 'assets/cohort-metric-groups.csv'));
    }
  }
  const route = computerLearningPaths.find(path => path.id === 'cohort-dashboard-report');
  assert.equal(route.steps.length, 10);
  assert.equal(route.steps.find(step => step.id === 'development').action[1], '#/computer-studio/project/dashboard');
});

test('提供给分析工具的 CSV 只含分组，逐项与正式用例一致', () => {
  const rows = readFileSync(new URL('../assets/cohort-metric-groups.csv', import.meta.url), 'utf-8').trimEnd().split(/\r?\n/u);
  assert.equal(rows[0], 'group,eligible,known,done,unknown');
  const { groups } = reconcileCohortGroups.cases[0].expected;
  assert.deepEqual(rows.slice(1), groups.map(({ group, eligible, known, done }) => [group,eligible,known,done,eligible-known].join(',')));
});

test('按独立集合复查判题数据、未知结果、空组和总体交集关系', () => {
  const metrics = list => ({
    eligible: list.length,
    known: list.filter(row => row.status !== null).length,
    done: list.filter(row => row.status === 'done').length,
  });
  for (const { input, expected } of reconcileCohortGroups.cases) {
    const { window, learners, memberships } = input;
    const eligible = learners.filter(({ joined }) => window.start <= joined && joined < window.end);
    const web = eligible.filter(({ id }) => memberships.some(tag => tag.id === id && tag.group === 'web'));
    const data = eligible.filter(({ id }) => memberships.some(tag => tag.id === id && tag.group === 'data'));
    const unassigned = eligible.filter(person => !web.includes(person) && !data.includes(person));
    const overlap = eligible.filter(person => web.includes(person) && data.includes(person));
    assert.deepEqual({
      overall: metrics(eligible),
      groups: [
        { group: 'web', ...metrics(web) },
        { group: 'data', ...metrics(data) },
        { group: 'unassigned', ...metrics(unassigned) },
      ],
      overlap: metrics(overlap),
    }, expected);
    for (const key of ['eligible', 'known', 'done']) {
      assert.equal(expected.groups.reduce((sum, group) => sum + group[key], 0), expected.overall[key] + expected.overlap[key]);
    }
  }
});
