export const nativeExerciseIds = Object.freeze(['study-minutes', 'filtered-study-minutes', 'first-sensor-reading']);
export const nativeLanguageFiles = Object.freeze({
  java: Object.freeze({ source: 'Learner.java', adapter: 'Judge.java' }),
  c: Object.freeze({ source: 'learner.c', adapter: 'c-runner.c' }),
  cpp: Object.freeze({ source: 'learner.cpp', adapter: 'cpp-runner.cpp' }),
});

const isMinutes = value => Number.isInteger(value) && value >= 0 && value <= 1440;

export function readNativeCaseInput(exercise, input) {
  if (!nativeExerciseIds.includes(exercise) || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  const search = exercise === 'first-sensor-reading';
  const values = search ? input.readings : input.minutes;
  if (!Array.isArray(values) || values.length > (search ? 10000 : 60)) return null;
  if (search) {
    if (!Number.isSafeInteger(input.target)) return null;
    for (const [index, value] of values.entries()) {
      if (!Number.isSafeInteger(value) || (index > 0 && value < values[index - 1])) return null;
    }
    return { values: [...values], bound: input.target };
  }
  const bound = exercise === 'filtered-study-minutes' ? input.minMinutes : 0;
  if (!isMinutes(bound) || ![...values].every(isMinutes)) return null;
  return { values: [...values], bound };
}

export function encodeNativeCaseInput(exercise, input) {
  const data = readNativeCaseInput(exercise, input);
  if (!data) return null;
  return data.values.length + ' ' + data.bound + '\n' + data.values.join(' ') + '\n';
}

export function copyNativeCase(exercise, item) {
  if (!item || typeof item.label !== 'string' || !item.label.trim()) return null;
  const data = readNativeCaseInput(exercise, item.input);
  if (!data || (item.expected !== undefined && !Number.isSafeInteger(item.expected))) return null;
  const input = exercise === 'first-sensor-reading' ? { readings: data.values, target: data.bound }
    : exercise === 'filtered-study-minutes' ? { minutes: data.values, minMinutes: data.bound }
      : { minutes: data.values };
  return {
    label: item.label,
    input,
    ...(item.expected === undefined ? {} : { expected: item.expected }),
    ...(typeof item.example === 'boolean' ? { example: item.example } : {}),
  };
}
