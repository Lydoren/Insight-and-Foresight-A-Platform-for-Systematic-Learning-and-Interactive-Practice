import test from 'node:test';
import assert from 'node:assert/strict';
import { lessonSimulationEntries } from '../scripts/lesson-simulation-data.mjs';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import * as dedicated from '../src/labs/dedicated-mounts.js';
import { advancedDefinitions, defaultParameters } from '../src/labs/advanced-config.js';
import { advancedModels } from '../src/labs/advanced-models.js';
import { expansionDefinitions, expansionVisuals } from '../src/labs/expansion.js';
import { dedicatedGroups, modelGroups, lessonSimulationFile, lessonModelFile } from '../src/pages/lesson-core-simulation.js';
import { lessonSimulationStyles } from '../src/pages/lesson-simulation-runtime.js';

const lessons = Object.fromEntries(computerGraphCourses.map(course =>
  [course.id, { chapters: course.chapters.map(chapter => ({ chapter })) }]));
const types = new Set(computerGraphCourses.flatMap(course => course.chapters.map(chapter => chapter.simulation)).filter(Boolean));
const entries = await lessonSimulationEntries(lessons);
const entry = name => entries[name.slice(0, -3)];

test('每种课内实验均有独立可达的入口，基础、共用和专属样式各保留一份', () => {
  const ids = [...Object.values(dedicatedGroups).flat(), ...Object.values(modelGroups).flat()];
  assert.equal(new Set(ids).size, ids.length);
  const css = Object.values(entries).flatMap(item => item.styles);
  assert.equal(new Set(css).size, css.length);
  assert.ok(!css.includes('styles/subject-tactile.css'));
  for (const type of types) {
    const engine = entry(lessonSimulationFile(type));
    assert.ok(engine, type);
    const files = ['styles/subject-tactile.css', ...entries['lesson-lab-shared'].styles, ...engine.styles];
    for (const path of lessonSimulationStyles(type)) assert.ok(files.includes(path.slice(4)), type+' '+path);
    const model = lessonModelFile(type);
    if (Object.hasOwn(dedicated, type)) {
      assert.ok(engine.contents.includes(type));
      assert.equal(model, undefined);
    } else if (Object.hasOwn(expansionDefinitions, type)) {
      assert.ok(model && entry(model), type);
      assert.equal(lessonSimulationFile(type), 'lesson-lab-model.js');
    } else {
      assert.equal(lessonSimulationFile(type), 'lesson-lab-engine.js');
      assert.equal(model, undefined);
    }
  }
});

test('分包实验使用完整课页原有的定义、计算函数、绘图和专属交互入口', async () => {
  const modules = new Map();
  async function source(file) {
    if (!modules.has(file)) {
      const path = new URL('../src/labs/', import.meta.url).href;
      const code = entry(file).contents.replaceAll('./src/labs/', path);
      modules.set(file, import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')));
    }
    return modules.get(file);
  }
  for (const type of types) {
    if (Object.hasOwn(dedicated, type)) {
      const engine = await source(lessonSimulationFile(type));
      assert.equal(engine[type], dedicated[type], type);
    } else if (lessonModelFile(type)) {
      const model = (await source(lessonModelFile(type)))[type];
      assert.equal(model.definition, advancedDefinitions[type], type);
      assert.equal(model.solve, advancedModels[type], type);
      assert.equal(model.draw, expansionVisuals[type], type);
      const parameters = defaultParameters(model.definition);
      assert.ok(model.draw(parameters, model.solve(parameters, 0)), type);
    }
  }
});
