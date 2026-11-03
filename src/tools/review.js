import { localDate, isDateOnly } from './planning.js';

// Calendar arithmetic avoids 24-hour/DST assumptions.
export function nextReviewDate(today, days) {
  if (!isDateOnly(today) || ![1,3,7].includes(days)) throw new TypeError('Invalid review schedule');
  const [year,month,day]=today.split('-').map(Number);
  const date=new Date(2000,month-1,day,12);date.setFullYear(year);date.setDate(date.getDate()+days);
  return localDate(date);
}
const timestamp = value => typeof value==='number' ? value : Date.parse(value);

export function reviewQueue(courses, questions, state, today=localDate()) {
  const lessons=new Map(courses.flatMap(course=>course.chapters.map(chapter=>[course.id+'/'+chapter.id,{course,chapter}])));
  const queue=new Map();
  function add(key, reason) {
    if (!lessons.has(key)) return null;
    if (!queue.has(key)) queue.set(key,{key,...lessons.get(key),reasons:[],wrongQuestions:[],latestWrong:0});
    const entry=queue.get(key); if (!entry.reasons.includes(reason)) entry.reasons.push(reason); return entry;
  }
  (state.completed||[]).forEach(key=>add(key,'已学'));
  (state.bookmarks||[]).forEach(key=>add(key,'收藏'));
  Object.keys(state.reviews||{}).forEach(key=>add(key,'复习记录'));
  for (const question of questions) {
    const answer=state.answers?.[question.id];
    if (answer?.correct!==false) continue;
    const item=add(question.courseId+'/'+question.chapterId,'错题');
    if (item) { item.wrongQuestions.push(question);item.latestWrong=Math.max(item.latestWrong,timestamp(answer.at)||0); }
  }
  return [...queue.values()].map(item=>{
    const record=state.reviews?.[item.key]||{};
    const newWrong=item.latestWrong>(timestamp(record.reviewedAt)||0);
    const dueDate=isDateOnly(record.dueDate)?record.dueDate:null;
    return {...item,record,dueDate,newWrong,due:newWrong||!dueDate||dueDate<=today};
  }).sort((a,b)=>Number(b.due)-Number(a.due)||Number(b.newWrong)-Number(a.newWrong)||(a.dueDate||'').localeCompare(b.dueDate||'')||a.key.localeCompare(b.key));
}

export function scheduleReview(record, days, now=new Date()) {
  return {...record,dueDate:nextReviewDate(localDate(now),days),reviewedAt:now.toISOString()};
}
