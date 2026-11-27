import { knowledge, questions } from '../content/index.js';

export const repairQuestions = new Map(questions.map(q=>[q.id,q]));
const concepts = new Map(knowledge.map(node=>[node.id,node]));
const byConcept = new Map();
for (const q of questions) {
  if (!byConcept.has(q.concept)) byConcept.set(q.concept,[]);
  byConcept.get(q.concept).push(q);
}

const date = value => {
  const millis = typeof value==='number' ? value : typeof value==='string' ? Date.parse(value) : NaN;
  return Number.isFinite(millis) && millis>=0 ? millis : null;
};
const object = value => value && typeof value==='object' && !Array.isArray(value);
const choiceIndex = (value,q) => Number.isInteger(value) && value>=0 && value<q.choices.length ? value : null;
const stem = q => (q.prompt || q.stem || '').normalize('NFKC').replace(/[\s\p{P}]+/gu,'').toLowerCase();

function priorIndex(value,q) {
  if (choiceIndex(value,q)!==null) return value;
  if (typeof value!=='string') return null;
  if (/^\d+$/u.test(value)) return choiceIndex(Number(value),q);
  const exact = q.choices.findIndex(choice=>choice===value);
  if (exact>=0) return exact;
  return /^[A-Z]$/iu.test(value) ? choiceIndex(value.toUpperCase().charCodeAt(0)-65,q) : null;
}

function isDifferentQuestion(original, variant) {
  return Boolean(variant && variant.id!==original.id && variant.subject===original.subject
    && variant.concept===original.concept && stem(variant) && stem(original)!==stem(variant));
}

export function pickRepairVariant(question, answers, round=0, previousId=null) {
  const all = (byConcept.get(question.concept) || []).filter(q=>isDifferentQuestion(question,q));
  const unused = all.filter(q=>!Object.hasOwn(answers,q.id) && q.id!==previousId);
  const repeatable = all.filter(q=>q.id!==previousId);
  const pool = unused.length ? unused : repeatable.length ? repeatable : all;
  return pool.length ? pool[round % pool.length] : null;
}

export function repairStatus(question, record) {
  const variant = repairQuestions.get(record?.variantId);
  if (!record || record.first===null || record.first===undefined) return 'pending';
  if (record.first!==question.answer) return 'retry';
  if (!variant) return 'original';
  if (record.second===null || record.second===undefined) return 'pending';
  return record.second===variant.answer ? 'checked' : 'retry';
}

export function readRepairRecord(value, question) {
  const raw = object(value) ? value : {};
  const sourceChoice = priorIndex(raw.sourceChoice, question);
  const variant = repairQuestions.get(raw.variantId);
  const validVariant = isDifferentQuestion(question,variant) ? variant : null;
  const first = choiceIndex(raw.first,question);
  const second = first!==null && validVariant ? choiceIndex(raw.second,validVariant) : null;
  return {
    sourceChoice: sourceChoice!==question.answer ? sourceChoice : null,
    sourceAt: date(raw.sourceAt),
    step: [0,1,2].includes(raw.step) ? raw.step : 0,
    round: Number.isInteger(raw.round) && raw.round>=0 && raw.round<10000 ? raw.round : 0,
    first, variantId:validVariant?.id || null, second,
  };
}

export function normalizeRepairRecords(value) {
  if (!object(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([id,record])=>repairQuestions.has(id) && object(record))
    .map(([id,record])=>[id,readRepairRecord(record,repairQuestions.get(id))]));
}

export function trackRepairWrong(previous,question,choice,at) {
  const record = readRepairRecord(previous,question);
  const sourceChoice = priorIndex(choice,question);
  const sourceAt = date(at);
  if (sourceChoice===null || sourceChoice===question.answer || sourceAt===null) return record;
  if (record.sourceAt!==null && sourceAt<=record.sourceAt) return record;
  return readRepairRecord({sourceChoice,sourceAt},question);
}

export function repairRecordFor(question, state) {
  const existing = state.repairRecords?.[question.id];
  const old = state.answers?.[question.id];
  const record = readRepairRecord(existing,question);
  return old?.correct===false ? trackRepairWrong(record,question,old.choice,old.at) : record;
}

export function repairQueue(state) {
  const ids = new Set([...Object.keys(state.repairRecords||{}),
    ...Object.keys(state.answers||{}).filter(id=>state.answers[id]?.correct===false)]);
  return [...ids].map(id=>repairQuestions.get(id)).filter(Boolean).map(question=>{
    const record = repairRecordFor(question,state);
    return {question,record,status:repairStatus(question,record)};
  }).filter(({question,record})=>record.sourceChoice!==null || state.answers?.[question.id]?.correct===false)
    .sort((a,b)=>(b.record.sourceAt ?? -1)-(a.record.sourceAt ?? -1) || a.question.id.localeCompare(b.question.id));
}

export function repairResources(question, answers, index=concepts) {
  const target = index.get(question.concept);
  if (!target) return {target:null, prerequisites:[]};
  const missed = new Map();
  for (const [id,answer] of Object.entries(answers)) {
    if (answer?.correct!==false) continue;
    const q = repairQuestions.get(id);
    if (!q) continue;
    const count = missed.get(q.concept) || 0;
    missed.set(q.concept,count+1);
  }
  const queue = (target.prerequisites||[]).map(id=>({id,distance:1}));
  const seen = new Set([target.id]);
  const available = [];
  for (let i=0;i<queue.length;i++) {
    const {id,distance} = queue[i];
    if (seen.has(id)) continue;
    seen.add(id);
    const node = index.get(id);
    if (!node) continue;
    available.push({node,distance,misses:missed.get(id)||0});
    if (distance<3) for (const parent of node.prerequisites||[]) queue.push({id:parent,distance:distance+1});
  }
  const prereqs = available.sort((a,b)=>Number(b.misses>0)-Number(a.misses>0) || a.distance-b.distance);
  return {target,prerequisites:prereqs.slice(0,2)};
}

export function beginRepairCheck(question,record,answers,{restart=false} = {}) {
  const round = restart ? (record.round + 1) % 10000 : record.round;
  const variant = !restart && repairQuestions.get(record.variantId);
  const variantId = (variant || pickRepairVariant(question,answers,round,record.variantId))?.id || null;
  const reset = restart || variantId!==record.variantId;
  return { ...record,step:2,round,variantId,first:reset?null:record.first,second:reset?null:record.second };
}
