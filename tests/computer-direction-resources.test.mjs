import test from 'node:test';
import assert from 'node:assert/strict';
import { computerDirectionResources } from '../src/tools/computer-direction-resources.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerGraphCourses, computerModules, computerModuleById, computerPrimaryPath } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments } from '../src/content/computer-visual-data.js';
import { knowledge, projects } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';
import { labsForChapter } from '../src/labs/course-labs.js';
import { chooseCourseContinuation } from '../src/tools/course-continuation.js';
import { computerStudioPage } from '../src/pages/computer-studio.js';

const flatten = groups => groups.flatMap(group => group.entries);
const resources = id => computerDirectionResources(computerModuleById.get(id));
const scoped = new Map(computerGraphCourses.map(course => [course.id,course]));
const concepts = new Map(knowledge.map(node => [node.id,node]));
const exercises = new Map(codingExercises.map(exercise => [exercise.id,exercise]));

test('方向资源枚举现有实验与双语编程题，使用真实范围内的课程锚点', () => {
  const shownLabs = new Set();
  const shownExercises = new Set();
  for (const module of computerModules) {
    const {labs,code} = computerDirectionResources(module);
    const labIds = flatten(labs).map(action => action.id);
    const codeIds = flatten(code).map(action => action.id);
    assert.equal(new Set(labIds).size,labIds.length,module.id);
    assert.equal(new Set(codeIds).size,codeIds.length,module.id);
    if (module.labId) assert.ok(labIds.includes(module.labId),module.id);
    for (const groups of [labs,code]) {
      const courseIds = groups.map(({course}) => course.id);
      const owned = module.courseIds.filter(id => courseIds.includes(id));
      assert.deepEqual(courseIds.slice(0,owned.length),owned,module.id);
      for (const {course,entries} of groups) {
        const actual = scoped.get(course.id);
        assert.ok(actual?.title && actual.title === course.title);
        for (const entry of entries) {
          assert.equal(entry.lessonHref,'#/learn/' + course.id + '/' + entry.chapter.id);
          assert.equal(actual.chapters.find(chapter => chapter.id === entry.chapter.id)?.title,entry.chapter.title);
          if (groups === code) {
            const exercise = exercises.get(entry.id);
            assert.equal(entry.href,'#/code/' + exercise.id);
            assert.equal(entry.lessonHref,exercise.links.lesson);
            assert.ok(exercise.starters.javascript && exercise.starters.python);
            shownExercises.add(entry.id);
          } else {
            if (entry.id === 'spatial-computing') assert.equal(entry.href,'#/spatial-computing');
            else if (entry.id === 'usability-lab') {
              assert.equal(entry.href,'#/usability-lab');
              assert.equal(entry.lessonHref,'#/learn/cs-hci-evaluation/cs-hci-evaluation-paired-retest');
              assert.equal(entry.label, '可用性配对复测');
            } else {
              assert.equal(labDefinitions[entry.id].label,entry.label);
              const [prefix,origin] = entry.href.split('/from/');
              assert.equal(prefix,'#/experiments/' + entry.id);
              assert.equal(concepts.get(origin)?.chapterId,entry.chapter.id);
              assert.ok(labsForChapter(entry.chapter.id).includes(entry.id),entry.href);
            }
            shownLabs.add(entry.id);
          }
        }
      }
    }
  }
  assert.deepEqual(shownLabs,new Set(availableComputerExperiments().map(item => item.id)));
  assert.deepEqual(shownExercises,new Set(exercises.keys()));
});

test('图形方向直达空间实验，补学只贡献指明的实验与实际章节', () => {
  const graphics = resources('graphics');
  const spatial = flatten(graphics.labs).find(action => action.id === 'spatial-computing');
  assert.equal(spatial.href,'#/spatial-computing');
  assert.equal(spatial.lessonHref,'#/learn/cs-graphics/cs-graphics-coordinate-spaces');
  assert.equal(flatten(graphics.labs).find(action => action.id === 'matrix').href,
    '#/experiments/matrix/from/n-cs-graphics-homogeneous-transforms');
  assert.ok(!graphics.labs.some(group => group.course.id === 'math-linear'));
  const calculus = resources('calculus');
  const support = calculus.labs.find(group => group.course.id === 'math-basics');
  assert.deepEqual(support.entries.map(({id,href}) => [id,href]), [
    ['function','#/experiments/function/from/k-function-model'],
  ]);
  assert.equal(flatten(calculus.labs).find(entry => entry.id === 'taylor').href,
    '#/experiments/taylor/from/n-math-local-approximation-quadratic-correction');
  const optics = flatten(graphics.code).find(action => action.id === 'diffuse-lighting');
  assert.equal(optics.lessonHref,'#/learn/cs-graphics/cs-graphics-diffuse-lighting');
  const systems = flatten(resources('systems').labs);
  assert.equal(systems.find(entry => entry.id === 'scheduler').href,
    '#/experiments/scheduler/from/k-systems-process');
  const probability = flatten(resources('probability').labs);
  assert.equal(probability.find(entry => entry.id === 'onlineVariance').href,
    '#/experiments/onlineVariance/from/n-data-pipeline-partition-aggregate');
});

test('独立项目及进阶目标使用现有路径，科研专题入口独立保留', () => {
  const projectsById = new Map(projects.map(project => [project.id,project]));
  const goals = new Map(computerLearningPaths.map(path => [path.id,path]));
  for (const module of computerModules) {
    const {projects:entries} = computerDirectionResources(module);
    assert.equal(new Set(entries.map(entry=>entry.href)).size,entries.length,module.id);
    for (const {href,label} of entries) {
      if (href.startsWith('#/project/')) assert.equal(projectsById.get(href.split('/').at(-1)).title,label);
      else if (href.startsWith('#/computer/path/')) {
        const path = goals.get(href.split('/').at(-1));
        assert.equal(path.title,label);
        assert.ok(path.steps.some(step => step.id === module.id));
        assert.ok(path.id !== 'first-project' && path.steps.at(-1).id !== 'research');
      } else assert.ok(['#/computer-studio/project/browser','#/computer-studio/project/service','#/computer-studio/project/service/filter','#/computer-studio/project/sensor',
        '#/computer-studio/project/compiler','#/computer-studio/project/prediction','#/computer-studio/project/journal','#/computer-studio/project/topology',
        '#/computer-studio/project/batch'].includes(href));
    }
  }
  assert.ok(resources('deployment').projects.some(project => project.href === '#/computer-studio/project/service'));
  assert.ok(resources('embedded').projects.some(project => project.href === '#/computer-studio/project/sensor'));
  assert.ok(resources('theory').projects.some(project => project.href === '#/computer-studio/project/compiler'));
  assert.ok(resources('engineering').projects.some(project => project.href === '#/computer-studio/project/browser'));
  assert.ok(resources('engineering').projects.some(project => project.href === '#/computer/path/journal-delivery'));
  assert.ok(resources('engineering').projects.some(project => project.href === '#/computer/path/topology-delivery'));
  assert.ok(resources('data').projects.some(project => project.href === '#/computer/path/batch-acceptance'));
  for (const id of ['calculus', 'ai']) {
    assert.equal(resources(id).projects.find(project => project.id === 'studio-prediction')?.href, '#/computer-studio/project/prediction');
  }
  for (const id of ['systems', 'systems-advanced']) {
    assert.equal(resources(id).projects.find(project => project.id === 'studio-journal')?.href, '#/computer-studio/project/journal');
  }
  assert.equal(resources('networks').projects.find(project => project.id === 'studio-topology')?.href, '#/computer-studio/project/topology');
  assert.equal(resources('data').projects.find(project => project.id === 'studio-batch')?.href, '#/computer-studio/project/batch');
  assert.match(computerStudioPage('project','browser'), /data-studio-track="browser"/u);
  assert.deepEqual(resources('research').projects,[]);
  assert.deepEqual(computerDirectionResources(null),{labs:[],code:[],projects:[]});
});

test('首页六步对应的课程方向均能直达完整项目路线的当步实操', async () => {
  const { steps } = computerLearningPaths.find(path => path.id === 'first-project');
  assert.deepEqual(steps.map(step => step.id), computerPrimaryPath);
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { computerDirectionPage } = await import('../src/pages/computer-direction.js');
    for (const {id, action:[label,href], deliverable} of steps) {
      const html = computerDirectionPage(computerModuleById.get(id), { support:'', bridges:'', reference:'' });
      const hero = html.match(/<div class="cd-hero-actions">([\s\S]*?)<\/div>/u)[1];
      const links = [...hero.matchAll(/href="([^"]+)"/gu)].map(match => match[1]);
      assert.equal(links.filter(url => url === href).length, 1, id);
      if (!href.startsWith('#/computer-studio/project/')) continue;
      const project = resources(id).projects[0];
      assert.equal(project.href,href);
      assert.equal(project.label,label);
      assert.equal(project.detail,deliverable);
      assert.ok(html.includes('<ul class="cd-projects"><li class="cd-resource" data-direction-entry="'+project.id+'"><a href="'+href+'"'),id);
      const [,mode,track,token] = href.slice(2).split('/');
      const content = computerStudioPage(mode,track,token);
      assert.ok(content.includes('data-studio-track="'+track+'"'),href);
      if (token) assert.match(content,/data-studio-service-filter/u);
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('方向卡和总览可共用从历史未完章继续、完成后复习的选择规则', () => {
  const course = scoped.get('cs-computer-use');
  const [first, second, third] = course.chapters;
  const key = chapter => course.id+'/'+chapter.id;
  const choose = (done,last) => chooseCourseContinuation(course.id,course.chapters,new Set(done.map(key)),last);
  assert.deepEqual(choose([],null), { next:first, label:'开始课程', done:0 });
  assert.deepEqual(choose([first],key(third)), { next:third, label:'继续学习', done:1 });
  assert.deepEqual(choose([first],{courseId:course.id,chapterId:first.id}), { next:second, label:'继续学习', done:1 });
  assert.deepEqual(choose([first],course.id+'/expired'), { next:second, label:'继续学习', done:1 });
  assert.deepEqual(choose(course.chapters,key(third)), { next:first, label:'复习课程', done:course.chapters.length });
});

test('课程方向章节行直接给出当章已有的训练和项目入口', async () => {
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { computerDirectionPage } = await import('../src/pages/computer-direction.js');
    const cases = [
      ['foundations','cs-computer-use/cs-computer-use-keyboard', '#/computer-studio/typing'],
      ['theory','cs-compilers/cs-compilers-6', '#/computer-studio/project/compiler'],
      ['embedded','cs-embedded/cs-embedded-greenhouse-logger-case', '#/computer-studio/project/sensor'],
      ['deployment','cs-api-delivery/cs-api-delivery-contract', '#/computer-studio/project/service/filter'],
      ['engineering','cs-engineering/testing-reproduction', '#/computer-studio/project/service/filter'],
    ];
    for (const [moduleId, chapter, destination] of cases) {
      const html = computerDirectionPage(computerModuleById.get(moduleId), {support:'', bridges:'', reference:''});
      const chapters = html.match(/<li><a class="cd-chapter"[\s\S]*?<\/li>/gu);
      const row = chapters?.find(item => item.startsWith('<li><a class="cd-chapter" href="#/learn/'+chapter+'"'));
      assert.ok(row?.includes('<a class="cd-chapter-action" href="'+destination+'"'),chapter);
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
