import * as starter from './coding-starter-trace.js';
import * as extended from './coding-extended-trace.js';

export { codingGraphExercises, codingGraphFollowup } from './coding-extended-trace.js';
export const codingReplayIds = [...starter.codingReplayIds, ...extended.codingReplayIds];

// In source mode both groups are available immediately. The published workspace loads just the requested group.
const traceFor = id => starter.hasLinkedCodingCase(id) ? starter : extended;
export const prepareCodingTrace = () => null;
export const labCaseFor = (id, sampleId) => traceFor(id).labCaseFor(id, sampleId);
export const hasLinkedCodingCase = id => traceFor(id).hasLinkedCodingCase(id);
export const codingCaseReplay = (id, input) => traceFor(id).codingCaseReplay(id, input);
