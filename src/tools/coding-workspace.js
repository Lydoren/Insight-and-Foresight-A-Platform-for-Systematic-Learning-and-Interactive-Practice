export const codingLanguages = Object.freeze({
  javascript: 'JavaScript',
  python: 'Python',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
});
export const sourceLimit = 16000;
export const customInputLimit = 12000;

export function readCustomCodeInput(text) {
  if(typeof text!=='string'||text.length>customInputLimit) return {error:'输入超过允许的长度。'};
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

const cache = new Map();
const completed = new Set();
const storageKey = (id,language) => 'zhiwei:code:v1:'+id+':'+language;

export function readCodeDraft(id,language) {
  const key = storageKey(id,language);
  if (cache.has(key)) return cache.get(key);
  try {
    const source = globalThis.localStorage.getItem(key);
    return typeof source === 'string' ? source.slice(0,sourceLimit) : null;
  } catch {
    return null;
  }
}

export function writeCodeDraft(id,language,source) {
  const key = storageKey(id,language);
  const limited = String(source).slice(0,sourceLimit);
  cache.set(key,limited);
  try {
    globalThis.localStorage.setItem(key,limited);
    return true;
  } catch {
    return false;
  }
}

export function readCodingLanguage(exercise) {
  try {
    const language = globalThis.localStorage.getItem('zhiwei:code:v1:language');
    if (Object.hasOwn(codingLanguages,language) &&
        (!exercise || Object.hasOwn(exercise.starters,language))) return language;
  } catch {}
  return 'javascript';
}

export function writeCodingLanguage(language) {
  try { globalThis.localStorage.setItem('zhiwei:code:v1:language',language); } catch {}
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
      const draft = readCodeDraft(exercise.id, language)?.trim();
      if (draft && draft !== exercise.starters[language].trim()) counts[language].drafts += 1;
    }
  }
  return counts;
}

export function sameResult(result,expected) {
  if (result === expected) return true;
  if (result === null || expected === null || typeof result !== 'object' || typeof expected !== 'object') return false;
  if (Array.isArray(result) !== Array.isArray(expected)) return false;
  const keys = Object.keys(expected);
  return Object.keys(result).length === keys.length && keys.every(key =>
    Object.hasOwn(result,key) && sameResult(result[key],expected[key]));
}
