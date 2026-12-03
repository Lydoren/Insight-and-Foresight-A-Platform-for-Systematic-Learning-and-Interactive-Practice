import test from 'node:test';
import assert from 'node:assert/strict';
import { knowledge } from '../src/content/index.js';
import { computerGraphNodes, computerKnowledgeIds, computerLabIds } from '../src/content/computer-roadmap.js';
import { buildPathway } from '../src/tools/pathway.js';

const reflection = 'n-physics-transmission-lines-reflection-and-load';
const archived = 'p-motion-velocity';
const archiveNodes = new Map(knowledge.map(node => [node.id, node]));

test('计算机规划与自测复用相同先修范围，旧目标仍可直接打开', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { pathwayPage } = await import('../src/pages/pathways.js');
    const { pathCheckPage } = await import('../src/pages/path-check.js');
    assert.match(pathwayPage(), /data-goal="n-cs-computer-use-keyboard"/);
    const plan = pathwayPage('physics', reflection);
    assert.match(plan, /电路与测量/);
    assert.match(plan, /\/learn\/math-trigonometry\/trig-sum/);
    assert.match(plan, /\/learn\/physics-measurement\/physics-measurement-calibration/);
    assert.doesNotMatch(plan, /p-motion-velocity|\/learn\/physics-motion\//);
    const labIds = [...plan.matchAll(/#\/experiments\/([^/]+)\/from\//g)].map(([, id]) => id);
    assert.ok(labIds.includes('lineReflection'));
    assert.ok(labIds.every(id => computerLabIds.has(id)));
    assert.doesNotMatch(pathCheckPage(reflection), /受力分析与运动关系/);
    assert.match(pathwayPage('physics', archived), /data-goal="p-motion-velocity"/);
    assert.match(pathCheckPage(archived), /data-goal="p-motion-velocity"/);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('全景先修只指向已收录的课程', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { view } = await import('../src/core/context.js');
    const { panoramaGraph } = await import('../src/pages/knowledge-panorama.js');
    const originalCourse = view.panoramaCourse;
    try {
      view.panoramaCourse = 'physics-ac-circuits';
      const acCircuits = panoramaGraph('');
      assert.match(acCircuits, /电路与测量 \/ /);
      assert.match(acCircuits, /href="#\/learn\/physics-circuits\//);
      assert.doesNotMatch(acCircuits, /href="#\/learn\/physics-(waves|fields)\//);
      view.panoramaCourse = 'physics-transmission-lines';
      const transmission = panoramaGraph('');
      assert.match(transmission, /href="#\/learn\/physics-ac-circuits\//);
      assert.doesNotMatch(transmission, /href="#\/learn\/physics-electromagnetism\//);
    } finally {
      view.panoramaCourse = originalCourse;
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('每条计算机路线保留所有已收录的先修并按依赖顺序排列', async () => {
  const { pathwayIndex } = await import('../src/content/pathway-curriculum.js');
  for (const goal of computerGraphNodes) {
    const original = buildPathway(archiveNodes, goal.id).steps
      .map(step => step.node.id).filter(id => computerKnowledgeIds.has(id));
    const scoped = buildPathway(pathwayIndex(goal.id), goal.id).steps;
    const emitted = new Set();
    for (const { node } of scoped) {
      assert.ok(node.prerequisites.every(id => emitted.has(id)), node.id);
      emitted.add(node.id);
    }
    assert.deepEqual(emitted, new Set(original), goal.id);
    assert.equal(scoped.at(-1).node.id, goal.id);
  }
  assert.deepEqual(
    buildPathway(pathwayIndex(archived), archived),
    buildPathway(archiveNodes, archived),
  );
});
