import { readFile } from 'node:fs/promises';
import { dedicatedGroups, modelGroups } from '../src/pages/lesson-core-simulation.js';
import { lessonSimulationStyles } from '../src/pages/lesson-simulation-runtime.js';
import * as dedicated from '../src/labs/dedicated-mounts.js';
import { expansionDefinitions, expansionModels, expansionVisuals } from '../src/labs/expansion.js';

// Resolve the original exports by identity. Never serialize functions or keep
// a second copy of the model code. A changed registry must fail the build if a
// lesson's definition, solver or renderer can no longer be located.
async function expansionSources(types) {
  const registry = new URL('../src/labs/expansion.js', import.meta.url);
  const imports = [...(await readFile(registry, 'utf8')).matchAll(/\bfrom\s+['"](\.\/[\w-]+\.js)['"]/gu)];
  const modules = await Promise.all(imports.map(([, path]) => import(new URL(path, registry))));
  const refs = new Map();
  for (const [i, module] of modules.entries()) {
    for (const [key, value] of Object.entries(module)) {
      const ref = { path: imports[i][1], key };
      refs.set(value, ref);
      if (value && typeof value === 'object') {
        for (const type of types) if (Object.hasOwn(value, type)) refs.set(value[type], { ...ref, type });
      }
    }
  }
  return group => {
    const bindings = new Map();
    function source(value, type) {
      const ref = refs.get(value);
      if (!value || !ref) throw new Error('未找到课内实验源文件 '+type);
      if (!bindings.has(ref.path)) bindings.set(ref.path, 'source'+bindings.size);
      return bindings.get(ref.path)+'.'+ref.key+(ref.type ? '.'+ref.type : '');
    }
    const records = group.map(type => 'export const '+type+' = {'
      + 'definition: '+source(expansionDefinitions[type], type)+','
      + 'solve: '+source(expansionModels[type], type)+','
      + 'draw: '+source(expansionVisuals[type], type)+'};');
    return [...bindings].map(([path, name]) =>
      'import * as '+name+' from "./src/labs/'+path.slice(2)+'";').concat(records).join('\n');
  };
}

export async function lessonSimulationEntries(lessons) {
  const direct = new Set(Object.values(dedicatedGroups).flat());
  const extra = new Set(Object.values(modelGroups).flat());
  for (const type of Object.keys(dedicated)) {
    if (!direct.has(type)) throw new Error('缺少课内推演入口 '+type);
  }
  const active = new Set(Object.values(lessons).flatMap(course =>
    Object.values(course.chapters).map(({chapter}) => chapter.simulation).filter(Boolean)));
  for (const type of active) {
    if (!direct.has(type) && Object.hasOwn(expansionDefinitions, type) && !extra.has(type)) {
      throw new Error('缺少课内推演模型 '+type);
    }
  }

  const shared = new Set(lessonSimulationStyles(''));
  const styles = types => [...new Set(types.flatMap(lessonSimulationStyles))]
    .filter(path => !shared.has(path)).map(path => path.slice(4));
  const entries = {
    'lesson-lab-shared': {
      contents: 'export * from "./src/pages/lesson-simulation-runtime.js";',
      // subject-tactile.css already ships with the reading view.
      styles: [...shared].filter(path => path !== 'src/styles/subject-tactile.css').map(path => path.slice(4)),
    },
    'lesson-lab-engine': {
      contents: 'export { mountGeneralSimulation as mountLessonSimulation } from "./src/labs/general-simulation.js";',
      styles: styles([...active].filter(type => !direct.has(type) && !extra.has(type))),
    },
    'lesson-lab-model': {
      contents: 'export * from "./src/pages/lesson-simulation.js";',
      styles: styles([...active].filter(type => extra.has(type))),
    },
  };
  for (const [group, types] of Object.entries(dedicatedGroups)) {
    const selected = types.filter(type => active.has(type));
    if (selected.length) entries['lesson-lab-'+group] = {
      contents: 'export { '+selected.join(', ')+' } from "./src/labs/dedicated-mounts.js";',
      styles: styles(selected),
    };
  }
  const sources = await expansionSources(extra);
  for (const [group, types] of Object.entries(modelGroups)) {
    const selected = types.filter(type => active.has(type));
    if (selected.length) entries['lesson-lab-'+group] = { contents: sources(selected), styles: [] };
  }
  return entries;
}
