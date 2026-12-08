import { isLessonKey, isRecord } from './learning-progress.js';

const LESSON_VISIT_LIMIT = 120;

export function isISOString(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const localTime = Date.parse(match[1] + 'Z');
  return Number.isFinite(localTime)
    && new Date(localTime).toISOString().startsWith(match[1] + '.');
}

export function normalizeLessonVisits(value) {
  if (!Array.isArray(value)) return [];
  const visits = new Map();
  for (const entry of value) {
    if (!isRecord(entry) || !isLessonKey(entry.key) || !isISOString(entry.at)) continue;
    const at = new Date(entry.at).toISOString();
    const previous = visits.get(entry.key);
    if (!previous || at > previous.at) visits.set(entry.key, { key: entry.key, at });
  }
  return [...visits.values()].sort((left, right) => Date.parse(right.at) - Date.parse(left.at))
    .slice(0, LESSON_VISIT_LIMIT);
}

export function recordLessonVisit(state, key, at = new Date().toISOString()) {
  if (!isRecord(state) || !isLessonKey(key) || !isISOString(at)) return false;
  state.lessonVisits = normalizeLessonVisits([{ key, at }, ...(Array.isArray(state.lessonVisits) ? state.lessonVisits : [])]);
  return true;
}
