import { codingGraphExercises, codingGraphFollowup, codingReplayIds } from '../src/tools/coding-workspace-trace.js';
import { starterTraceIds } from '../src/tools/coding-starter-trace.js';

export const codingTraceFiles = {
  starter: 'coding-starter-trace.js',
  extended: 'coding-trace.js',
};

export function codingWorkspaceRuntimeSources(files = codingTraceFiles) {
  const graphFollowups = Object.fromEntries(codingGraphExercises.map(id => [id,codingGraphFollowup(id)]));
  return {
    'src/tools/coding-workspace-trace.js': 'const graphFollowups = '+JSON.stringify(graphFollowups)+';\n'
      +'export const codingReplayIds = '+JSON.stringify(codingReplayIds)+';\n'
      +'const starterIds = new Set('+JSON.stringify(starterTraceIds)+');\n'
      +'const files = '+JSON.stringify(files)+';\n'+`
      const modules = new Map();
      const requests = new Map();
      const fileFor = id => starterIds.has(id) ? files.starter : files.extended;
      const traceFor = id => modules.get(fileFor(id));
      export function prepareCodingTrace(id) {
        const file = fileFor(id);
        if (modules.has(file)) return null;
        if (!requests.has(file)) {
          const request = import(new URL(file,import.meta.url).href)
            .then(module => { modules.set(file,module); })
            .finally(() => { requests.delete(file); });
          requests.set(file, request);
        }
        return requests.get(file);
      }
      export const labCaseFor = (id, sample) => traceFor(id)?.labCaseFor(id,sample);
      export const hasLinkedCodingCase = id => traceFor(id)?.hasLinkedCodingCase(id);
      export const codingCaseReplay = (id, input) => traceFor(id)?.codingCaseReplay(id,input);
      export const codingGraphFollowup = (id, sample) =>
        modules.get(files.extended)?.codingGraphFollowup(id,sample) ?? graphFollowups[id];
      `,
  };
}
