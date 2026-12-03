import { validationSuites, isValidationValue } from '../content/validation.js';
import { learningSystems } from '../content/course-system.js';
import { practicumRecord } from '../tools/practicum.js';
import { specialties } from '../content/specialties.js';
import { normalizeWorksheets } from '../tools/assignment-workbook.js';
import { normalizeOpenAssignmentRecords } from '../tools/open-assignment.js';
import { normalizeRepairRecords, repairQuestions, trackRepairWrong } from '../tools/repair.js';
import { normalizeModelChecks } from '../tools/model-check.js';
import { normalizeExperimentDesigns } from '../tools/experiment-design.js';
import { normalizeGoalPath, normalizeGoalRouteProgress } from '../tools/goal-route-progress.js';

const STORAGE_KEY = 'zhiwei-learning-v1';
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const LESSON_VISIT_LIMIT = 120;

export function createDefaultState() {
  return {
    version: 1,
    completed: [],
    notes: {},
    bookmarks: [],
    answers: {},
    experiments: [],
    analysisRecords: [],
    projects: {},
    transfers: {},
    comparisons: {},
    diagnostics: {},
    validations: {},
    practicum: {},
    specialty: {},
    worksheets: {},
    openAssignmentRecords: {},
    repairRecords: {},
    modelChecks: {},
    experimentDesigns: {},
    studies: {},
    reviews: {},
    plan: [],
    lastLesson: null,
    lessonVisits: [],
    goalPath: null,
    goalRouteProgress: {},
    settings: { largeText: false, reducedMotion: false },
  };
}

function isRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isIdentifier(value) {
  return typeof value === 'string' && value.trim().length > 0 && !UNSAFE_KEYS.has(value);
}

function isLessonKey(value) {
  return isIdentifier(value) && /^[^/\s]+\/[^/\s]+$/u.test(value);
}

function stringList(value, accepts = isIdentifier) {
  return Array.isArray(value) ? [...new Set(value.filter(accepts))] : [];
}

function isDateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
  if (!match) return false;
  const year = Number(match[1]); const month = Number(match[2]); const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= days[month - 1];
}

function normalizePlan(value) {
  if (!Array.isArray(value)) return [];
  const entries = new Map();
  for (const item of value) {
    if (isIdentifier(item)) {
      if (!entries.has(item)) {
        entries.set(item, { legacy: true, item: { id: item, text: item, done: false } });
      }
      continue;
    }
    if (!isRecord(item) || !isIdentifier(item.id)
      || typeof item.text !== 'string' || item.text.trim().length === 0
      || typeof item.done !== 'boolean') continue;
    // Prefer a complete item over its legacy string without changing its position.
    if (!entries.has(item.id) || entries.get(item.id).legacy) {
      const plan = { id: item.id, text: item.text, done: item.done };
      // Invalid optional fields must not discard an otherwise valid old plan.
      if (isDateOnly(item.dueDate)) plan.dueDate = item.dueDate;
      if (isIdentifier(item.courseId)) plan.courseId = item.courseId;
      if (Number.isInteger(item.minutes) && item.minutes >= 5 && item.minutes <= 600) plan.minutes = item.minutes;
      entries.set(item.id, {
        legacy: false,
        item: plan,
      });
    }
  }
  return [...entries.values()].map((entry) => entry.item);
}

// Keep only JSON data. Never copy prototype-related keys or follow cycles.
function jsonValue(value, seen = new WeakSet(), depth = 0) {
  if (depth > 32) return undefined;
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'object' || seen.has(value)) return undefined;
  if (!Array.isArray(value) && !isRecord(value)) return undefined;
  seen.add(value);
  let result;
  if (Array.isArray(value)) {
    result = [];
    for (const item of value) {
      const clean = jsonValue(item, seen, depth + 1);
      if (clean !== undefined) result.push(clean);
    }
  } else {
    result = {};
    for (const [key, item] of Object.entries(value)) {
      if (UNSAFE_KEYS.has(key)) continue;
      const clean = jsonValue(item, seen, depth + 1);
      if (clean !== undefined) result[key] = clean;
    }
  }
  seen.delete(value);
  return result;
}

function isChoice(value) {
  return isIdentifier(value) || (typeof value === 'number' && Number.isFinite(value));
}

function isTimestamp(value) {
  return (typeof value === 'number' && Number.isFinite(value) && value >= 0)
    || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/u.test(value)
      && Number.isFinite(Date.parse(value)));
}

export function isISOString(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const localTime = Date.parse(match[1] + 'Z');
  return Number.isFinite(localTime)
    && new Date(localTime).toISOString().startsWith(match[1] + '.');
}

function normalizeLessonVisits(value) {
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

const ANALYSIS_DATA_KEYS = new Set([
  'raw', 'rawdata', 'rawrows', 'rawtext', 'rawcsv', 'importeddata', 'importedrows',
  'data', 'dataset', 'rows', 'records', 'values', 'numericvalues', 'samples',
  'points', 'fittedvalues', 'residuals', 'csv', 'text', 'content', 'sourcetext', 'file',
]);

// Only configuration belongs here. Arrays/datasets and common raw-content keys
// are intentionally excluded; source files and imported cells stay in memory.
// Supported parameters are finite JSON scalars or nested plain parameter objects.
function normalizeAnalysisParameters(value, seen = new WeakSet(), depth = 0) {
  const parameters = {};
  if (!isRecord(value) || seen.has(value) || depth > 16) return parameters;
  seen.add(value);
  for (const [key, item] of Object.entries(value)) {
    if (UNSAFE_KEYS.has(key) || ANALYSIS_DATA_KEYS.has(key.toLowerCase().replace(/[^a-z0-9]/gu, ''))) continue;
    if (isRecord(item)) {
      if (!seen.has(item) && depth < 16) parameters[key] = normalizeAnalysisParameters(item, seen, depth + 1);
    } else if (item === null || typeof item === 'string' || typeof item === 'boolean'
      || (typeof item === 'number' && Number.isFinite(item))) {
      parameters[key] = item;
    }
  }
  seen.delete(value);
  return parameters;
}

function isColumnReference(value) {
  return isIdentifier(value) || (Number.isSafeInteger(value) && value >= 0);
}

function normalizeAnalysisRecords(value) {
  if (!Array.isArray(value)) return [];
  const records = new Map();
  for (const item of value) {
    if (!isRecord(item) || !isIdentifier(item.id) || records.has(item.id)
      || typeof item.title !== 'string' || !item.title.trim()
      || typeof item.sourceName !== 'string' || typeof item.summary !== 'string'
      || !Number.isSafeInteger(item.rowCount) || item.rowCount < 0
      || !isColumnReference(item.xColumn) || !isColumnReference(item.yColumn)
      || !isRecord(item.parameters)) continue;
    const validTime = (typeof item.at === 'number' && Number.isFinite(item.at) && item.at >= 0
      && Number.isFinite(new Date(item.at).getTime())) || isISOString(item.at);
    if (!validTime) continue;
    records.set(item.id, {
      id: item.id, title: item.title, at: item.at, sourceName: item.sourceName,
      rowCount: item.rowCount, xColumn: item.xColumn, yColumn: item.yColumn,
      summary: item.summary, parameters: normalizeAnalysisParameters(item.parameters),
    });
  }
  return [...records.values()];
}

function normalizeProjects(value) {
  const projects = {};
  if (!isRecord(value)) return projects;
  for (const [id, record] of Object.entries(value)) {
    if (!isIdentifier(id) || !isRecord(record)) continue;
    const project = {
      step: Number.isSafeInteger(record.step) && record.step >= 0 ? record.step : 0,
      strategy: ['keep', 'drop', 'fill'].includes(record.strategy) ? record.strategy : 'keep',
      notes: {},
    };
    if (isRecord(record.notes)) {
      for (const [key, note] of Object.entries(record.notes)) {
        if (isIdentifier(key) && typeof note === 'string') project.notes[key] = note;
      }
    }
    const fill = record.fill;
    if (fill === '' || ((typeof fill === 'number' || (typeof fill === 'string' && fill.trim() !== ''))
      && Number.isFinite(Number(fill)) && Number(fill) >= 0 && Number(fill) <= 168)) {
      project.fill = fill;
    }
    if (typeof record.complete === 'boolean') project.complete = record.complete;
    if (isISOString(record.updated)) project.updated = record.updated;
    projects[id] = project;
  }
  return projects;
}

function normalizeTransfers(value) {
  const records={};if(!isRecord(value))return records;
  for(const [id,item] of Object.entries(value).slice(0,500)){
    if(!isIdentifier(id)||id.length>120||!/^[a-z0-9][a-z0-9-]*$/.test(id)||!isRecord(item))continue;
    const values=Array.from({length:2},(_,i)=>typeof item.values?.[i]==='string'?item.values[i].slice(0,32):'');
    const entry={values,choice:Number.isInteger(item.choice)&&item.choice>=0&&item.choice<3?item.choice:null,
      explanation:typeof item.explanation==='string'?item.explanation.slice(0,5000):'',checked:item.checked===true};
    if(isISOString(item.updatedAt))entry.updatedAt=item.updatedAt;
    records[id]=entry;
  }
  return records;
}

function normalizeDiagnostics(value) {
  const records={};if(!isRecord(value))return records;
  for(const [id,item] of Object.entries(value).slice(0,200)){
    if(!isIdentifier(id)||id.length>100||!isRecord(item))continue;
    const record={choice:Number.isInteger(item.choice)&&item.choice>=0&&item.choice<3?item.choice:null,answer:typeof item.answer==='string'?item.answer.slice(0,64):'',reflection:typeof item.reflection==='string'?item.reflection.slice(0,5000):'',checked:item.checked===true};
    if(isISOString(item.updatedAt))record.updatedAt=item.updatedAt;
    records[id]=record;
  }
  return records;
}
function normalizeValidations(value) {
  const records = {};
  if (!isRecord(value)) return records;
  for (const id of Object.keys(validationSuites)) {
    const item = value[id];
    if (!isRecord(item) || !isValidationValue(id, item.value)) continue;
    records[id] = {
      value: item.value,
      reflection: typeof item.reflection === 'string' ? item.reflection.slice(0, 5000) : '',
    };
  }
  return records;
}

function normalizePracticum(value) {
  const records = {};
  if (!isRecord(value)) return records;
  for (const [subject, { stages }] of Object.entries(learningSystems)) {
    for (const stage of stages) {
      const key = subject + '/' + stage.id;
      if (Object.hasOwn(value, key) && isRecord(value[key])) {
        records[key] = practicumRecord(value[key]);
      }
    }
  }
  return records;
}

function normalizeSpecialty(value) {
  const records = {};
  if (!isRecord(value)) return records;
  for (const [subject, series] of Object.entries(specialties)) {
    for (const lesson of series.stages.flatMap(stage => stage.lessons)) {
      const key = subject + '/' + lesson.id;
      if (!Object.hasOwn(value, key) || !isRecord(value[key])) continue;
      const record = value[key];
      const answers = {};
      if (isRecord(record.answers)) {
        for (const question of lesson.questions) {
          if (!Object.hasOwn(record.answers, question.id)) continue;
          const choice = record.answers[question.id];
          if (Number.isInteger(choice) && choice >= 0 && choice < question.options.length) {
            answers[question.id] = choice;
          }
        }
      }
      records[key] = { completed: record.completed === true, answers };
    }
  }
  return records;
}

function normalizeComparisons(value) {
  const records={};if(!isRecord(value))return records;
  for(const id of ['math','cs','physics','data']){
    const item=value[id];if(!isRecord(item))continue;
    const limits={math:[2,24],cs:[2,128],physics:[1,100],data:[0,12]}[id];
    if(!Number.isInteger(item.parameter)||item.parameter<limits[0]||item.parameter>limits[1])continue;
    records[id]={parameter:item.parameter,reflection:typeof item.reflection==='string'?item.reflection.slice(0,5000):''};
  }
  return records;
}
function normalizeStudyRecords(value) {
  const records={}; if(!isRecord(value))return records;
  for(const [key,item] of Object.entries(value).slice(0,1000)) {
    if(!isLessonKey(key)||key.length>240||!isRecord(item))continue;
    const record={answer:typeof item.answer==='string'?item.answer.slice(0,64):'',reflection:typeof item.reflection==='string'?item.reflection.slice(0,5000):'',checked:item.checked===true};
    if(isISOString(item.updatedAt))record.updatedAt=item.updatedAt;
    records[key]=record;
  }
  return records;
}
function normalizeReviewRecords(value) {
  const records={}; if(!isRecord(value))return records;
  for(const [key,item] of Object.entries(value).slice(0,2000)) {
    if(!isLessonKey(key)||key.length>240||!isRecord(item))continue;
    const record={recall:typeof item.recall==='string'?item.recall.slice(0,5000):''};
    if(isDateOnly(item.dueDate))record.dueDate=item.dueDate;
    if(isISOString(item.reviewedAt))record.reviewedAt=item.reviewedAt;
    records[key]=record;
  }
  return records;
}

function lastLesson(value) {
  if (isLessonKey(value)) return value;
  if (!isRecord(value)) return null;
  if (isIdentifier(value.courseId) && isIdentifier(value.chapterId)) {
    return { courseId: value.courseId, chapterId: value.chapterId };
  }
  return null;
}

export function normalizeState(value) {
  const state = createDefaultState();
  if (!isRecord(value) || (value.version !== undefined && value.version !== 1)) return state;
  state.completed = stringList(value.completed, isLessonKey);
  state.bookmarks = stringList(value.bookmarks);
  state.plan = normalizePlan(value.plan);
  state.analysisRecords = normalizeAnalysisRecords(value.analysisRecords);
  if (isRecord(value.notes)) {
    for (const [key, note] of Object.entries(value.notes)) {
      if (isLessonKey(key) && typeof note === 'string') state.notes[key] = note;
    }
  }
  if (isRecord(value.answers)) {
    for (const [key, answer] of Object.entries(value.answers)) {
      if (!isIdentifier(key) || !isRecord(answer) || !isChoice(answer.choice)
        || typeof answer.correct !== 'boolean' || !isTimestamp(answer.at)) continue;
      state.answers[key] = {
        choice: answer.choice,
        correct: answer.correct,
        at: answer.at,
      };
    }
  }
  if (Array.isArray(value.experiments)) {
    state.experiments = value.experiments.filter(isRecord).map((entry) => jsonValue(entry));
  }
  state.projects = normalizeProjects(value.projects);
  state.transfers = normalizeTransfers(value.transfers);
  state.comparisons = normalizeComparisons(value.comparisons);
  state.diagnostics = normalizeDiagnostics(value.diagnostics);
  state.validations = normalizeValidations(value.validations);
  state.practicum = normalizePracticum(value.practicum);
  state.specialty = normalizeSpecialty(value.specialty);
  state.worksheets = normalizeWorksheets(value.worksheets);
  state.openAssignmentRecords = normalizeOpenAssignmentRecords(value.openAssignmentRecords);
  state.repairRecords = normalizeRepairRecords(value.repairRecords);
  state.modelChecks = normalizeModelChecks(value.modelChecks);
  state.experimentDesigns = normalizeExperimentDesigns(value.experimentDesigns);
  for (const [id,answer] of Object.entries(state.answers)) {
    const question = repairQuestions.get(id);
    if (question && answer.correct===false) {
      state.repairRecords[id] = trackRepairWrong(state.repairRecords[id],question,answer.choice,answer.at);
    }
  }
  state.studies = normalizeStudyRecords(value.studies);
  state.reviews = normalizeReviewRecords(value.reviews);
  state.lastLesson = lastLesson(value.lastLesson);
  state.lessonVisits = normalizeLessonVisits(value.lessonVisits);
  state.goalPath = normalizeGoalPath(value.goalPath);
  state.goalRouteProgress = normalizeGoalRouteProgress(value.goalRouteProgress);
  if (isRecord(value.settings)) {
    for (const key of Object.keys(state.settings)) {
      if (typeof value.settings[key] === 'boolean') state.settings[key] = value.settings[key];
    }
  }
  return state;
}

export function loadState() {
  try {
    const storage = globalThis.localStorage;
    if (!storage || typeof storage.getItem !== 'function') return createDefaultState();
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return createDefaultState();
    return normalizeState(JSON.parse(text));
  } catch {
    // Reading must remain available even when persistence is blocked or corrupted.
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    if (!isRecord(state) || (state.version !== undefined && state.version !== 1)) return false;
    const storage = globalThis.localStorage;
    if (!storage || typeof storage.setItem !== 'function') return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
    return true;
  } catch {
    // The caller keeps its in-memory state and can tell the user saving failed.
    return false;
  }
}

export function downloadText(filename, text, mime = 'text/plain') {
  const document = globalThis.document;
  const URL = globalThis.URL;
  if (!document?.body || typeof document.createElement !== 'function'
    || typeof globalThis.Blob !== 'function'
    || typeof URL?.createObjectURL !== 'function'
    || typeof URL?.revokeObjectURL !== 'function') return false;

  let objectURL;
  let anchor;
  try {
    const safeName = String(filename || 'download.txt')
      .replace(/[<>:"/\\|?*\u0000-\u001f]/gu, '_');
    const type = typeof mime === 'string' && mime ? mime : 'text/plain';
    objectURL = URL.createObjectURL(new Blob([String(text)], { type }));
    anchor = document.createElement('a');
    anchor.href = objectURL;
    anchor.download = safeName;
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    const revoke = URL.revokeObjectURL.bind(URL);
    const timer = globalThis.setTimeout(() => revoke(objectURL), 1000);
    timer?.unref?.();
    return true;
  } catch {
    anchor?.remove?.();
    if (objectURL) URL.revokeObjectURL(objectURL);
    return false;
  }
}

export function exportJSON(state) {
  try {
    if (!isRecord(state) || (state.version !== undefined && state.version !== 1)) return false;
    const date = new Date().toISOString().slice(0, 10);
    return downloadText(
      'zhiwei-learning-' + date + '.json',
      JSON.stringify(normalizeState(state), null, 2) + '\n',
      'application/json',
    );
  } catch {
    return false;
  }
}
