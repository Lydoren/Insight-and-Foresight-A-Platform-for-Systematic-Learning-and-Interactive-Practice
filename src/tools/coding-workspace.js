import { codingExercises } from '../content/coding-exercises.js';
import {
  codingLanguages, sourceLimit, storageKey, recentDraftsKey, supportsLanguage,
  isEditedSource, traceToken, readRecentDrafts, readStoredCodeDraft, selectLatestCodingDraft,
} from './coding-draft-resume.js';

export { codingLanguages, sourceLimit };

export { sameNativeJson as sameResult } from '../../assets/native-coding/native-case.mjs';

export const customInputLimit = 12000;
export const customInputLimitFor = exercise => exercise === 'depth-buffer-replay' ? 160000 : customInputLimit;

export function readCustomCodeInput(text, exercise) {
  if(typeof text!=='string'||text.length>customInputLimitFor(exercise)) return {error:'输入超过允许的长度。'};
  if(!text.trim()) return {error:'请输入一组 JSON 数据。'};
  try {
    const input=JSON.parse(text,(_,value)=>{
      if(typeof value==='number'&&!Number.isFinite(value)) throw new RangeError('nonfinite');
      return value;
    });
    return {input};
  } catch(error) {
    return {error:error instanceof RangeError
      ? '检查输入大小与数值范围。'
      : 'JSON 格式有误，请检查括号、逗号和引号。'};
  }
}

const codingSessionKey = Symbol.for('shiji.coding-session');
const { unsavedDrafts, completed } = globalThis[codingSessionKey] ??= {
  unsavedDrafts: new Map(),
  completed: new Set(),
};
const exerciseById = new Map(codingExercises.map(exercise => [exercise.id, exercise]));

export function readCodeDraft(id,language) {
  const key = storageKey(id,language);
  if (unsavedDrafts.has(key)) return unsavedDrafts.get(key);
  return readStoredCodeDraft(id, language);
}

export function writeCodeDraft(id,language,source,{ sampleId } = {}) {
  const key = storageKey(id,language);
  const limited = String(source).slice(0,sourceLimit);
  const changed = unsavedDrafts.has(key) || limited !== readCodeDraft(id,language);
  try {
    globalThis.localStorage.setItem(key,limited);
    unsavedDrafts.delete(key);
  } catch {
    unsavedDrafts.set(key,limited);
    return false;
  }
  const exercise = exerciseById.get(id);
  if (changed && exercise && supportsLanguage(exercise, language)) {
    const records = readRecentDrafts(exerciseById).filter(record => record.id !== id || record.language !== language);
    if (isEditedSource(limited, exercise.starters[language])) {
      records.unshift({ id, language, sampleId: traceToken(sampleId) });
    }
    try { globalThis.localStorage.setItem(recentDraftsKey, JSON.stringify(records)); } catch {}
  }
  return true;
}

export function readCodingLanguage(exercise, requested) {
  if (supportsLanguage(exercise, requested)) return requested;
  try {
    const language = globalThis.localStorage.getItem('zhiwei:code:v1:language');
    if (supportsLanguage(exercise, language)) return language;
  } catch {}
  return 'javascript';
}

export function writeCodingLanguage(language) {
  try { globalThis.localStorage.setItem('zhiwei:code:v1:language',language); } catch {}
}

export function readCodingWorkspaceRoute([section, value, suffix, language, ...rest] = []) {
  if (section === 'trace') return {
    showTrace: true,
    sampleId: value,
    language: suffix === 'language' && !rest.length ? language : undefined,
  };
  return { language: section === 'language' && suffix === undefined ? value : undefined };
}

export function hasCodeDraft(exercise,language) {
  return isEditedSource(readCodeDraft(exercise.id,language), exercise.starters[language]);
}

export function latestCodingDraft() {
  return selectLatestCodingDraft(codingExercises, readCodeDraft, exerciseById);
}

export function readCodingCompletion(id) {
  return Object.keys(codingLanguages).filter(language=>{
    const key=storageKey(id,language)+':passed';
    if(completed.has(key))return true;
    try { return globalThis.localStorage.getItem(key)==='1'; } catch { return false; }
  });
}

export function markCodingComplete(id,language) {
  const key=storageKey(id,language)+':passed';
  completed.add(key);
  try { globalThis.localStorage.setItem(key,'1'); } catch {}
}

export function readCodingDashboardCounts(exercises) {
  const counts = Object.fromEntries(Object.keys(codingLanguages).map(language => [language, { completed: 0, drafts: 0 }]));
  for (const exercise of exercises) {
    const completedLanguages = readCodingCompletion(exercise.id);
    for (const language of Object.keys(exercise.starters)) {
      if (!Object.hasOwn(counts,language)) continue;
      if (completedLanguages.includes(language)) counts[language].completed += 1;
      if (hasCodeDraft(exercise,language)) counts[language].drafts += 1;
    }
  }
  return counts;
}
