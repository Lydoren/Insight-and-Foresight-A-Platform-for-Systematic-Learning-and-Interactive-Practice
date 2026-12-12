import { arrayAddressCodingCase, arrayAddressExerciseId, arrayAddressReplayHref } from '../labs/array-address-model.js';
import {
  filteredStudyMinutesExerciseId, studyMinutesCodingCase, studyMinutesExerciseId, studyMinutesReferenceHref,
  utf8CodingCase, utf8CodingReplay, utf8ExerciseId,
} from './coding-foundation-bridge.js';
import { dependencyOrderCodingCase, dependencyOrderExerciseId } from './dependency-order.js';
import { intervalCodingCase, intervalExerciseId } from './interval-merge.js';
import { logicGateCodingCase, logicGateExerciseId } from './logic-gate-bridge.js';

const minutes = id => ({
  label: '本次学习记录', read: token => studyMinutesCodingCase(id, token),
  replay: input => studyMinutesReferenceHref(id, input), replayLabel: '查看这组的参考流程',
});

const cases = {
  [arrayAddressExerciseId]: {
    label: '这组数组下标', read: arrayAddressCodingCase,
    replay: arrayAddressReplayHref, replayLabel: '逐个查看下标和字节地址',
  },
  [utf8ExerciseId]: {
    label: '当前文字', read: utf8CodingCase,
    replay: utf8CodingReplay, replayLabel: '回实验逐步核对同组文字',
  },
  [studyMinutesExerciseId]: minutes(studyMinutesExerciseId),
  [filteredStudyMinutesExerciseId]: minutes(filteredStudyMinutesExerciseId),
  [logicGateExerciseId]: { label: '本次电路的八组输入', read: logicGateCodingCase },
  [intervalExerciseId]: { label: '本次设备预约记录', read: intervalCodingCase },
  [dependencyOrderExerciseId]: { label: '本次任务依赖', read: dependencyOrderCodingCase },
};

export const starterTraceIds = Object.keys(cases);
export const codingReplayIds = starterTraceIds.filter(id => cases[id].replay);
export const hasLinkedCodingCase = id => Object.hasOwn(cases, id);

export function labCaseFor(id, sampleId) {
  if (!hasLinkedCodingCase(id)) return null;
  const { read, label } = cases[id];
  const record = read(sampleId);
  return record && { ...record, label, lab: true };
}

export function codingCaseReplay(id, input) {
  const entry = cases[id];
  const href = entry?.replay?.(input);
  return href ? { href, label: entry.replayLabel } : null;
}
