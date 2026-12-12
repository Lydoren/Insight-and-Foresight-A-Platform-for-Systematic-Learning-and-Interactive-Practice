import { decodeStudyMinutesConfig, encodeStudyMinutesConfig, studyMinutesPlan } from './study-minutes-trace.js';
import { textBytes, textSamples } from '../labs/computer-observation-models.js';

export const utf8ExerciseId = 'utf8-byte-budget';
export const studyMinutesExerciseId = 'study-minutes';
export const filteredStudyMinutesExerciseId = 'filtered-study-minutes';

const studyMinutesExercises = { total:studyMinutesExerciseId, filtered:filteredStudyMinutesExerciseId };
const studyMinutesReplayRoute = '#/experiments/studyMinutes/replay/';

export function studyMinutesCodingHref(config) {
  const token = encodeStudyMinutesConfig(config);
  const task = config?.task ?? 'total';
  const id = Object.hasOwn(studyMinutesExercises,task) ? studyMinutesExercises[task] : null;
  return token && id ? '#/code/' + id + '/trace/' + token : null;
}

export function studyMinutesCodingCase(id,token) {
  const config = decodeStudyMinutesConfig(token);
  if (!config || studyMinutesExercises[config.task] !== id) return null;
  const input = config.task==='filtered'
    ? {minutes:config.minutes,minMinutes:config.minimum} : {minutes:config.minutes};
  const { result } = studyMinutesPlan({...config,variant:'correct'});
  const diagnosing = config.variant==='reset';
  return {
    input,
    expected:result,
    replay:{
      href:studyMinutesReplayRoute + token,
      label:diagnosing ? '返回这组的错误示范' : '查看这组的参考流程',
    },
    note:diagnosing ? '返回实验会保留「每轮清零」示范。本题按正确的累计结果验收。' : '',
  };
}

export function studyMinutesReferenceHref(id,input) {
  const task = id===studyMinutesExerciseId?'total':id===filteredStudyMinutesExerciseId?'filtered':null;
  if (!task || !Array.isArray(input?.minutes) || (task==='filtered' && !Number.isInteger(input.minMinutes))) return null;
  const token = encodeStudyMinutesConfig({task,minutes:input.minutes,
    minimum:task==='total'?0:input.minMinutes,variant:'correct'});
  return token ? studyMinutesReplayRoute+token : null;
}

export function utf8ReplaySample(sample) {
  return typeof sample === 'string' && Object.hasOwn(textSamples, sample) ? sample : null;
}

export function utf8CodingHref(sample) {
  const id = utf8ReplaySample(sample);
  return '#/code/' + utf8ExerciseId + (id ? '/trace/' + id : '');
}

export function utf8CodingCase(sample) {
  const id = utf8ReplaySample(sample);
  if (!id) return null;
  const { text, groups, byteCount } = textBytes({ sample: id }, Number.MAX_SAFE_INTEGER);
  return {
    input: { text },
    expected: { perScalar: groups.map(group => group.bytes.length), totalBytes: byteCount },
  };
}

export function utf8CodingReplay({ text }) {
  const sample = Object.keys(textSamples).find(key => textSamples[key] === text);
  return sample ? '#/experiments/textBytes/sample/' + sample : null;
}
