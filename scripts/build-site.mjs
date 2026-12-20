import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firstLessonArt } from '../src/content/introductory-path.js';
import { transferCatalogData } from '../src/content/transfer-catalog.js';
import { courseSectionIndex } from '../src/content/course-section-index.js';
import { computerVisualEntries, computerVisualLabLabels } from '../src/content/computer-visual-content.js';
import { getStandaloneExperimentContent } from '../src/content/standalone-experiment-content.js';
import { shellPaths, graphStyles, visualPaths } from '../src/core/entry-styles.js';
import { homeResumeData } from './home-resume-data.mjs';
import { graphRuntimeSources } from './graph-runtime-data.mjs';
import { lessonSimulationEntries } from './lesson-simulation-data.mjs';
import { lessonRuntimeData } from './lesson-runtime-data.mjs';
import { curriculumRuntimeSources } from './curriculum-runtime-data.mjs';
import { catalogueRuntimeData } from './catalogue-runtime-data.mjs';
import { codingCatalogueRuntimeSources } from './coding-catalogue-runtime-data.mjs';
import { codingTraceFiles, codingWorkspaceRuntimeSources } from './coding-workspace-runtime-data.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const outdir = join(projectRoot, 'assets', 'site-runtime');
const tools = process.env.SHIJI_BUILD_TOOLS;
const require = createRequire(tools ? resolve(tools, 'package.json') : import.meta.url);
const { build, transform } = require('esbuild');
const portable = path => path.split(sep).join('/');
const styles = JSON.parse(await readFile(new URL('site-styles.json', import.meta.url), 'utf8'));
const lessons = lessonRuntimeData();
const lessonDir = join(outdir, 'lessons');
const lessonFiles = new Set(Object.keys(lessons).map(id => id+'.json'));

function stylesheetUrl(path, resolveDir, base = outdir) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/iu.test(path)) return { path, external: true };
  const marker = path.search(/[?#]/u);
  const name = marker < 0 ? path : path.slice(0, marker);
  const suffix = marker < 0 ? '' : path.slice(marker);
  const rebased = portable(relative(base, resolve(resolveDir, name)));
  return { path: rebased + suffix, external: true };
}

const sourceFiles = {
  name: 'site-source-files',
  setup(plugin) {
    const namespace = 'site-source';
    // Project modules have explicit paths. Avoid package discovery above this static site.
    plugin.onResolve({ filter: /.*/ }, ({ kind, path, resolveDir }) => {
      if (kind === 'url-token') return stylesheetUrl(path, resolveDir);
      const entry = kind === 'entry-point';
      if (!entry && !path.startsWith('./') && !path.startsWith('../')) return null;
      const target = resolve(entry ? projectRoot : resolveDir, path);
      const local = relative(projectRoot, target);
      if (isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) return null;
      return { path: target, namespace };
    });
    plugin.onLoad({ filter: /\.(css|[cm]?js)$/, namespace }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const resolveDir = dirname(path);
      if (path.endsWith('.css')) return { contents: source, loader: 'css', resolveDir };
      if (!/\bimport\s*\.\s*meta\s*\.\s*url\b/u.test(source)) return { contents: source, loader: 'js', resolveDir };
      // Keep each module's asset base while moving its code to the published entry point.
      const sourceUrl = portable(relative(outdir, path));
      const placeholder = '__shijiSourceModuleUrl';
      const { code } = await transform(source, {
        loader: 'js', sourcefile: portable(relative(projectRoot, path)),
        define: { 'import.meta.url': placeholder },
      });
      return {
        contents: `const ${placeholder} = new URL(${JSON.stringify(sourceUrl)}, import.meta.url).href;\n${code}`,
        loader: 'js', resolveDir,
      };
    });
  },
};

const staticVisualContent = {
  name: 'static-visual-content',
  setup(plugin) {
    plugin.onResolve({ filter: /computer-visual-content\.js$/ }, () => ({
      path: 'visual-content', namespace: 'static-visual-content',
    }));
    plugin.onLoad({ filter: /.*/, namespace: 'static-visual-content' }, () => {
      // Store each concept once instead of repeating it in three catalogue URLs.
      const entries = computerVisualEntries().map(item => {
        const {id, concept, graph, practice, observation, ...fields} = item;
        if (!concept || graph !== '#/map/node/' + concept || practice !== '#/practice/concept/' + concept) return item;
        const route = '#/experiments/' + id + '/from/' + concept;
        return {id, concept, ...fields, observation: observation === route ? undefined : observation};
      });
      return {
        contents: 'const entries = ' + JSON.stringify(entries) + ';\n'
          + 'for (const item of entries) if (item.concept && !("graph" in item)) {'
          + 'item.graph = "#/map/node/" + item.concept; item.practice = "#/practice/concept/" + item.concept;'
          + 'item.observation ??= "#/experiments/" + item.id + "/from/" + item.concept; }\n'
          + 'export const computerVisualEntries = () => entries;\n'
          + 'export const computerVisualLabLabels = ' + JSON.stringify(computerVisualLabLabels) + ';',
        loader: 'js',
      };
    });
  },
};

const staticExperimentContent = {
  name: 'static-experiment-content',
  setup(plugin) {
    plugin.onResolve({ filter: /standalone-experiment-content\.js$/ }, () => ({
      path: 'experiment-content', namespace: 'static-experiment-content',
    }));
    plugin.onLoad({ filter: /.*/, namespace: 'static-experiment-content' }, () => {
      const types = ['terminalFiles', 'studyMinutes', 'nearClipping', 'perspectiveUv', 'gradientBacktrack', 'journalCommit', 'arrayAddress', 'packetRoute', 'batchSavepoint', 'depthBuffer', 'boundedBuffer'];
      const content = Object.fromEntries(types.map(type => [type, getStandaloneExperimentContent(type)]));
      return {
        contents: 'const content = '+JSON.stringify(content)+';\n'
          +'export const getStandaloneExperimentContent = type => content[type];',
        loader: 'js',
      };
    });
  },
};

function projectedModules(namespace, sources, context) {
  return {
    name: namespace,
    setup(plugin) {
      plugin.onResolve({ filter: /\.js$/ }, ({ resolveDir, path }) => {
        const file = portable(relative(projectRoot, resolve(resolveDir, path)));
        if (context && file === 'src/core/context.js') return {
          path: join(projectRoot, context), namespace: 'site-source',
        };
        return Object.hasOwn(sources, file) ? { path: file, namespace } : null;
      });
      plugin.onLoad({ filter: /.*/, namespace }, ({ path }) => ({
        contents:sources[path], loader:'js', resolveDir:dirname(join(projectRoot,path)),
      }));
    },
  };
}

const { sources: graphSources, details: graphDetails, routeArt } = graphRuntimeSources({splitDetails:true});
const { sources: catalogueSources, searchFiles: catalogueSearchFiles } = catalogueRuntimeData();
const staticTransferCatalog = projectedModules('static-transfer-catalog', {
  'src/content/transfer-catalog.js': 'export const transferCatalogData = ' + JSON.stringify(transferCatalogData) + ';',
});
const staticCourseIndex = projectedModules('static-course-index', {
  'src/content/course-section-index.js': 'export const courseSectionIndex = ' + JSON.stringify(courseSectionIndex) + ';',
});
const staticGraphContent = projectedModules('static-graph-content', graphSources, 'src/core/graph-context.js');
const staticCurriculumContent = projectedModules('static-curriculum-content', curriculumRuntimeSources(), 'src/core/curriculum-context.js');
const staticCatalogueContent = projectedModules('static-catalogue-content', catalogueSources);
const staticCodingCatalogueContent = projectedModules('static-coding-catalogue-content', codingCatalogueRuntimeSources());
const staticCodingWorkspaceContent = projectedModules('static-coding-workspace-content', codingWorkspaceRuntimeSources());

const staticLessonIndex = {
  name: 'static-lesson-index',
  setup(plugin) {
    plugin.onResolve({ filter: /lesson-entry-index\.js$/ }, () => ({
      path: 'lesson-index', namespace: 'static-lesson-index',
    }));
    plugin.onLoad({ filter: /.*/, namespace: 'static-lesson-index' }, () => ({
      contents: 'export const lessonEntryCourseIds = '+JSON.stringify(Object.keys(lessons))+';\n'
        +'export const lessonStyleOrder = '+JSON.stringify(styles)+';',
      loader: 'js',
    }));
  },
};

const options = {
  absWorkingDir: projectRoot, bundle: true, charset: 'utf8', legalComments: 'inline',
  minify: true, plugins: [sourceFiles], target: 'es2022', write: false,
};
// Inline styles are resolved against index.html. Keep local fragment URLs intact
// and rebase font and image files to the document rather than the JS directory.
async function compileStyleGroup(paths) {
  const relativeToDocument = {
    name: 'document-style-urls',
    setup(plugin) {
      plugin.onResolve({ filter: /.*/ }, ({ kind, path, resolveDir }) =>
        kind === 'url-token' ? stylesheetUrl(path, resolveDir, projectRoot) : null);
    },
  };
  const result = await build({
    ...options, entryPoints: paths.map(path => 'src/' + path),
    outbase: join(projectRoot, 'src'), outdir, plugins: [relativeToDocument, sourceFiles],
  });
  const entries = result.outputFiles.map(file => [portable(relative(outdir,file.path)),file.text]);
  const compiled = Object.fromEntries(entries);
  for (const path of paths) {
    if (!compiled[path]) throw new Error('缺少入口样式 ' + path);
  }
  return compiled;
}
const [shellCss, graphCss, visualCss] = await Promise.all([
  compileStyleGroup(shellPaths), compileStyleGroup(graphStyles.map(([path]) => path)), compileStyleGroup(visualPaths),
]);

const shellArtFiles = ['learning-icons/navigation.webp', 'shiji-compass.webp'];
const shellArt = Object.fromEntries(await Promise.all(shellArtFiles.map(async file => [
  file, (await readFile(join(projectRoot, 'assets', file))).toString('base64'),
])));

const lessonLabs = await lessonSimulationEntries(lessons);
const lessonRegistry = projectedModules('lesson-lab-registry', {
  'src/labs/expansion.js': 'export const expansionDefinitions={}, expansionModels={}, expansionVisuals={};',
});
// Every extension supplies its own solver and renderer. Share the controller,
// comparison and save/export logic without shipping the standard lab scenes.
const lessonModelRegistry = projectedModules('lesson-model-registry', {
  'src/labs/advanced-config.js': 'export { defaultParameters } from "./lab-values.js"; export const advancedDefinitions={};',
  'src/labs/advanced-models.js': 'export const advancedModels={};',
  'src/labs/scenes.js': 'import { expansionVisuals } from "./expansion.js";'
    + 'export const labScene = (type, parameters, result) => expansionVisuals[type](parameters, result);',
  'src/labs/advanced-visuals.js': 'export { labEscape, labNumber } from "./lab-values.js";'
    + 'export { labScene as advancedVisual } from "./scenes.js";',
});
// Both modules only collect workbench exports or case helpers. Skip unused
// branches so their top-level definitions do not pull in other experiments.
const lessonMounts = {
  name: 'lesson-workbench-exports',
  setup(plugin) {
    plugin.onResolve({ filter: /\.js$/ }, ({ importer, path, resolveDir }) =>
      (importer.endsWith('dedicated-mounts.js') || importer.endsWith('coding-lab-bridge.js'))
        ? { path: resolve(resolveDir, path), namespace: 'site-source', sideEffects: false }
        : null);
  },
};
// Keep small pages’ styles in their existing network response. The lesson
// engine only activates the current lab’s subset, in the global cascade order.
const entryStyles = {
  ...Object.fromEntries(Object.entries(lessonLabs).map(([name, entry]) => [name, entry.styles])),
  workbenches: ['styles/discovery.css', 'styles/algorithm-workbench.css'],
  'spatial-computing': ['styles/discovery.css', 'styles/spatial-computing.css'],
  'usability-lab': ['styles/usability-lab.css'],
  'visual-series': ['styles/discovery.css', 'styles/visual-experiment-series.css', 'styles/spatial-experiment-series.css'],
  typing: ['styles/typing-studio.css'],
  'project-gallery': ['styles/project-workspaces.css'],
  transfer: ['styles/transfer.css'],
  'coding-workspace': ['styles/coding-workspace.css'],
  'coding-catalogue': ['styles/coding-catalogue.css'],
  'lesson-intro': ['styles/first-lessons.css','styles/intro-practice.css'],
  'lesson-data-practice': ['styles/first-lessons.css','styles/data-practice.css'],
  'lesson-programming': ['styles/first-lessons.css','styles/programming-practice.css'],
  lesson: ['styles/learning-v2.css', 'styles/subject-tactile.css'],
  catalogue: ['styles/course-catalogue.css'],
  curriculum: ['styles/computer-direction.css', 'styles/computer-roadmap.css', 'styles/course-catalogue.css', 'styles/computer-goal.css'],
  experiments: ['labs/advanced.css', 'styles/experiments-v4.css', 'styles/terminal-files.css', 'styles/study-minutes-trace.css'],
};
const entryCss = await compileStyleGroup([...new Set(Object.values(entryStyles).flat())]);
function pageStyles(name) {
  const css = Object.fromEntries(entryStyles[name].map(path => [path, entryCss[path]]));
  return { js: 'export const styleSources = ' + JSON.stringify(css) + ';' };
}

const [script, style, boot, visual, visualSeries, analysis, workbenches, spatial, usability, experiments, typing, gallery, transfer, graph, lesson, lessonAssignment, lessonIntro, lessonProgramming, lessonDataPractice, simulationBundles,
  curriculum, catalogue, codingWorkspace, codingCatalogue, codingStarterTrace, codingTrace] = await Promise.all([
  build({
    ...options, entryPoints: ['src/app.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'app.js'),
  }),
  build({
    ...options,
    stdin: { contents: styles.map(path => `@import ${JSON.stringify('./' + path)};`).join('\n'),
      loader: 'css', resolveDir: projectRoot },
    outfile: join(outdir, 'app.css'),
  }),
  build({
    ...options, entryPoints: ['src/boot.js'], plugins: [staticCourseIndex, sourceFiles], format: 'esm', platform: 'browser',
    define: { SHIJI_SHELL_CSS: JSON.stringify(shellCss), SHIJI_SHELL_ART: JSON.stringify(shellArt) }, outfile: join(outdir, 'boot.js'),
  }),
  build({
    ...options, format: 'esm', platform: 'browser', plugins: [staticVisualContent, sourceFiles],
    stdin: { contents: 'export { computerVisualPage, mountComputerVisual } from "./src/pages/computer-visual.js";\n'
      + 'export { readComputerVisualCatalogue, computerVisualCatalogueHref } from "./src/tools/computer-visual-route.js";',
      loader: 'js', resolveDir: projectRoot },
    outfile: join(outdir, 'visual.js'),
  }),
  build({
    ...options, entryPoints: ['src/pages/visual-series-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'visual-series.js'), footer: pageStyles('visual-series'),
  }),
  build({
    ...options, entryPoints: ['src/pages/analysis-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'analysis.js'),
  }),
  build({
    ...options, entryPoints: ['src/pages/workbench-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'workbenches.js'), footer: pageStyles('workbenches'),
  }),
  build({
    ...options, entryPoints: ['src/pages/spatial-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'spatial-computing.js'), footer: pageStyles('spatial-computing'),
  }),
  build({
    ...options, entryPoints: ['src/pages/usability-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'usability-lab.js'), footer: pageStyles('usability-lab'),
  }),
  build({
    ...options, entryPoints: ['src/pages/standalone-experiment.js'], format: 'esm', platform: 'browser',
    plugins: [staticExperimentContent, sourceFiles],
    outfile: join(outdir, 'experiments.js'), footer: pageStyles('experiments'),
  }),
  build({
    ...options, entryPoints: ['src/pages/typing-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'typing.js'), footer: pageStyles('typing'),
  }),
  build({
    ...options, entryPoints: ['src/pages/project-gallery-entry.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'project-gallery.js'), footer: pageStyles('project-gallery'),
  }),
  build({
    ...options, entryPoints: ['src/pages/transfer-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticTransferCatalog, sourceFiles], outfile: join(outdir, 'transfer.js'), footer: pageStyles('transfer'),
  }),
  build({
    ...options, entryPoints: ['src/pages/graph-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticGraphContent, sourceFiles], outfile: join(outdir, 'graph.js'),
    footer: {js:'export const styleSources = '+JSON.stringify(graphCss)+';'},
  }),
  build({
    ...options, entryPoints: ['src/pages/lesson-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticLessonIndex, sourceFiles], outfile: join(outdir, 'lesson.js'), footer: pageStyles('lesson'),
  }),
  build({
    ...options, entryPoints: ['src/pages/lesson-assignment.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'lesson-assignment.js'),
  }),
  build({
    ...options, entryPoints: ['src/pages/lesson-intro.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'lesson-intro.js'), footer: pageStyles('lesson-intro'),
  }),
  build({
    ...options, entryPoints: ['src/pages/lesson-programming.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'lesson-programming.js'), footer: pageStyles('lesson-programming'),
  }),
  build({
    ...options, entryPoints: ['src/pages/lesson-data-practice.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, 'lesson-data-practice.js'), footer: pageStyles('lesson-data-practice'),
  }),
  Promise.all(Object.entries(lessonLabs).map(([name, { contents, styles }]) => build({
    ...options, stdin: { contents, resolveDir: projectRoot }, format: 'esm', platform: 'browser',
    plugins: [lessonMounts, ...(name === 'lesson-lab-model' ? [lessonModelRegistry] : []), lessonRegistry, sourceFiles],
    outfile: join(outdir, name+'.js'),
    footer: styles.length ? pageStyles(name) : {},
  }))),
  build({
    ...options, entryPoints: ['src/pages/curriculum-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticCurriculumContent, sourceFiles], outfile: join(outdir, 'curriculum.js'), footer: pageStyles('curriculum'),
  }),
  build({
    ...options, entryPoints: ['src/pages/catalogue-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticCatalogueContent, sourceFiles], outfile: join(outdir, 'catalogue.js'), footer: pageStyles('catalogue'),
  }),
  build({
    ...options, entryPoints: ['src/pages/coding-workspace-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticCodingWorkspaceContent, sourceFiles], outfile: join(outdir, 'coding-workspace.js'), footer: pageStyles('coding-workspace'),
  }),
  build({
    ...options, entryPoints: ['src/pages/coding-catalogue-entry.js'], format: 'esm', platform: 'browser',
    plugins: [staticCodingCatalogueContent, sourceFiles], outfile: join(outdir, 'coding-catalogue.js'), footer: pageStyles('coding-catalogue'),
  }),
  build({
    ...options, entryPoints: ['src/tools/coding-starter-trace.js'], format: 'esm', platform: 'browser',
    outfile: join(outdir, codingTraceFiles.starter),
  }),
  build({
    ...options, format: 'esm', platform: 'browser',
    stdin: { contents: 'export { codingCaseReplay, codingGraphFollowup, hasLinkedCodingCase, labCaseFor }'
      +' from "./src/tools/coding-extended-trace.js";', loader:'js', resolveDir:projectRoot },
    outfile: join(outdir, codingTraceFiles.extended),
  }),
]);

const files = [
  ...script.outputFiles,
  ...style.outputFiles,
  ...boot.outputFiles,
  ...visual.outputFiles,
  { path: join(outdir, 'visual-styles.js'), contents: Buffer.from('export default '+JSON.stringify(visualCss)+';\n') },
  ...visualSeries.outputFiles,
  ...analysis.outputFiles,
  ...workbenches.outputFiles,
  ...spatial.outputFiles,
  ...usability.outputFiles,
  ...experiments.outputFiles,
  ...typing.outputFiles,
  ...gallery.outputFiles,
  ...transfer.outputFiles,
  ...graph.outputFiles,
  { path: join(outdir, 'graph-details.js'), contents: Buffer.from('export default '+JSON.stringify(graphDetails)+';\n') },
  ...lesson.outputFiles,
  ...lessonAssignment.outputFiles,
  ...lessonIntro.outputFiles,
  ...lessonProgramming.outputFiles,
  ...lessonDataPractice.outputFiles,
  ...simulationBundles.flatMap(bundle => bundle.outputFiles),
  ...curriculum.outputFiles,
  ...catalogue.outputFiles,
  ...codingWorkspace.outputFiles,
  ...codingCatalogue.outputFiles,
  ...codingStarterTrace.outputFiles,
  ...codingTrace.outputFiles,
  ...Object.entries(lessons).map(([id, data]) => ({
    path: join(lessonDir, id+'.json'), contents: Buffer.from(JSON.stringify(data)+'\n'),
  })),
  { path: join(outdir, 'graph-route-art.json'), contents: Buffer.from(JSON.stringify(routeArt) + '\n') },
  { path: join(outdir, 'home.json'), contents: Buffer.from(JSON.stringify(homeResumeData()) + '\n') },
];
const catalogueSearch = catalogueSearchFiles.map(({name,contents}) => ({path:join(outdir,name),contents}));
// Keep boot, preloaded modules and route styles in sync across static-host cache updates.
const loaderPath = join(projectRoot, 'src/core/module-preload.js');
const { code: loader } = await transform(await readFile(loaderPath, 'utf8'), {
  minify: true, format: 'iife', target: 'es2020', charset: 'utf8',
});
const releaseHash = createHash('sha256').update(loader);
for (const file of [...files, ...catalogueSearch]) releaseHash.update(file.contents);
const revision = releaseHash.digest('hex').slice(0, 16);
const index = join(projectRoot, 'index.html');
const html = await readFile(index, 'utf8');
const bootUrl = /assets\/site-runtime\/boot\.js\?v=[a-f0-9]+/gu;
if (html.match(bootUrl)?.length !== 2) throw new Error('启动脚本与预加载地址需要同时声明版本号');
const loaderSlot = /<script id="site-module-loader">[\s\S]*?<\/script>/u;
if (!loaderSlot.test(html)) throw new Error('缺少入口加载脚本位置');
const artSlot = /const firstLessonArt = .*;/u;
if (!artSlot.test(html)) throw new Error('缺少课程插画预加载位置');
const versioned = html.replace(artSlot, () => 'const firstLessonArt = ' + JSON.stringify(firstLessonArt) + ';')
  .replace(bootUrl, 'assets/site-runtime/boot.js?v=' + revision)
  .replace(loaderSlot, () => '<script id="site-module-loader">' + loader.trim() + '</script>');
const catalogueSearchNames = new Set(catalogueSearchFiles.map(({name})=>name));
async function outputNames(directory) {
  try { return await readdir(directory); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}
const [lessonNames, runtimeNames] = await Promise.all([outputNames(lessonDir),outputNames(outdir)]);
const obsoleteLessons = lessonNames.filter(name => /^[a-z0-9-]+\.json$/u.test(name) && !lessonFiles.has(name));
const obsoleteSimulations = runtimeNames.filter(name => /^lesson-(?:core-)?simulation\.js$/u.test(name)
  || (/^lesson-lab-[\w-]+\.js$/u.test(name) && !Object.hasOwn(lessonLabs, name.slice(0, -3))));
const obsoleteCatalogueSearch = runtimeNames.filter(name => (
  name === 'catalogue-search.json' || /^catalogue-search-[a-z0-9-]+-[a-f0-9]{16}\.json$/u.test(name)
) && !catalogueSearchNames.has(name));
if (process.argv.includes('--check')) {
  if (versioned !== html) throw new Error('请重新执行 npm run build 更新入口缓存版本');
  if (obsoleteSimulations.length) throw new Error('请重新执行 npm run build 移除失效的课内推演包');
  if (obsoleteLessons.length) throw new Error('请重新执行 npm run build 移除失效的课章数据');
  if (obsoleteCatalogueSearch.length) throw new Error('请重新执行 npm run build 移除失效的课程检索数据');
  for (const file of [...files,...catalogueSearch]) {
    const existing = await readFile(file.path).catch(() => null);
    if (!existing || !existing.equals(file.contents)) throw new Error('请重新执行 npm run build 更新 ' + portable(relative(projectRoot, file.path)));
  }
} else {
  await mkdir(lessonDir, { recursive: true });
  await Promise.all(catalogueSearch.map(file => writeFile(file.path, file.contents)));
  await Promise.all(files.map(file => writeFile(file.path, file.contents)));
  if (html !== versioned) await writeFile(index, versioned);
  await Promise.all([
    ...obsoleteSimulations.map(name => rm(join(outdir,name),{force:true})),
    ...obsoleteLessons.map(name => rm(join(lessonDir,name))),
    ...obsoleteCatalogueSearch.map(name => rm(join(outdir,name),{force:true})),
  ]);
}
for (const { path, contents } of [...files,...catalogueSearch]) if (dirname(path) !== lessonDir) {
  console.log(portable(relative(projectRoot, path)), contents.length + ' B');
}
console.log('assets/site-runtime/lessons/', lessonFiles.size + ' 个课章数据包');
