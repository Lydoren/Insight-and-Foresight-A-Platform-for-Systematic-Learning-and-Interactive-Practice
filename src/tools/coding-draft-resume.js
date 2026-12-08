export const codingLanguages = Object.freeze({
  javascript: 'JavaScript',
  python: 'Python',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
});
export const sourceLimit = 16000;

export const storageKey = (id,language) => 'zhiwei:code:v1:'+id+':'+language;
export const recentDraftsKey = 'zhiwei:code:v1:recent-drafts';
const lastExerciseKey = 'zhiwei:code:v1:last-exercise';
export const supportsLanguage = (exercise, language) => Object.hasOwn(codingLanguages, language)
  && (!exercise || Object.hasOwn(exercise.starters, language));

export function isEditedSource(source, starter) {
  const trimmed = source?.trim();
  return Boolean(trimmed && trimmed !== starter.trim());
}

export function traceToken(value) {
  if (typeof value !== 'string' || !value || value.length > 4096) return undefined;
  const valid = /^(?:[\w.!~*'()-]|%[0-9a-fA-F]{2})+$/u.exec(value);
  return valid?.[0] === value ? value : undefined;
}

export function readRecentDrafts(exerciseById) {
  try {
    const records = JSON.parse(globalThis.localStorage.getItem(recentDraftsKey));
    if (Array.isArray(records)) return records.filter(record => {
      const exercise = exerciseById.get(record?.id);
      return exercise && supportsLanguage(exercise, record?.language);
    });
  } catch {}
  return [];
}

export function readStoredCodeDraft(id, language) {
  try {
    const source = globalThis.localStorage.getItem(storageKey(id, language));
    return typeof source === 'string' ? source.slice(0, sourceLimit) : null;
  } catch {
    return null;
  }
}

export function hasStoredCodeActivity() {
  try {
    const storage = globalThis.localStorage;
    for (let index = 0; index < storage.length; index++) {
      if (/^zhiwei:code:v1:[^:]+:(?:javascript|python|java|c|cpp)$/u.test(storage.key(index))) return true;
    }
  } catch {}
  return false;
}

export function selectLatestCodingDraft(codingExercises, readSource = readStoredCodeDraft,
  exerciseById = new Map(codingExercises.map(exercise => [exercise.id, exercise]))) {
  const hasDraft = (exercise, language) => isEditedSource(readSource(exercise.id, language), exercise.starters[language]);
  const resume = (exercise, language, sampleId) => ({
    id: exercise.id,
    title: exercise.title,
    language,
    languageLabel: codingLanguages[language],
    href: '#/code/' + exercise.id + (sampleId ? '/trace/' + sampleId : '') + '/language/' + language,
  });
  for (const { id, language, sampleId } of readRecentDrafts(exerciseById)) {
    const exercise = exerciseById.get(id);
    if (hasDraft(exercise,language)) return resume(exercise, language, traceToken(sampleId));
  }

  // Older drafts contain source alone. Prefer the last opened exercise when it still has a draft.
  let lastExercise;
  try { lastExercise = exerciseById.get(globalThis.localStorage.getItem(lastExerciseKey)); } catch {}
  for (const exercise of lastExercise ? [lastExercise, ...codingExercises] : codingExercises) {
    const language = Object.keys(exercise.starters).find(key => hasDraft(exercise,key));
    if (language) return resume(exercise, language);
  }
  return null;
}
