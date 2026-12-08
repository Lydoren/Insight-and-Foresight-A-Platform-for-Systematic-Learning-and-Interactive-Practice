import { codingGraphExercises, codingGraphFollowup, codingReplayIds } from '../src/tools/coding-workspace-trace.js';

export function codingWorkspaceRuntimeSources() {
  const graphFollowups = Object.fromEntries(codingGraphExercises.map(id => [id,codingGraphFollowup(id)]));
  return {
    'src/tools/coding-workspace-trace.js': 'const graphFollowups = '+JSON.stringify(graphFollowups)+';\n'
      +'export const codingReplayIds = '+JSON.stringify(codingReplayIds)+';\n'+`
      let trace;
      let request;
      export function prepareCodingTrace() {
        if (trace) return null;
        request ??= import(new URL('coding-trace.js',import.meta.url).href)
          .then(module => { trace = module; })
          .finally(() => { request = null; });
        return request;
      }
      export const labCaseFor = (id, sample) => trace?.labCaseFor(id,sample);
      export const hasLinkedCodingCase = id => trace?.hasLinkedCodingCase(id);
      export const codingCaseReplay = (id, input) => trace?.codingCaseReplay(id,input);
      export const codingGraphFollowup = (id, sample) =>
        trace ? trace.codingGraphFollowup(id,sample) : graphFollowups[id];
      `,
  };
}
