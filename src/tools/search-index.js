export function buildSearchIndex({ courses, knowledge, questions, projects, labs, subjects = [], notes = {}, transfers = [], studies = [], diagnostics = [], teachingPlans = {}, walkthroughs = {}, lessonExtensions = [], specialties = {} }) {
  const entries = [];
  const add = (type, id, title, text, href, subject) => entries.push({ type, id, title, text: text || '', href, subject, subjectTitle: subjects.find(s => s.id === subject)?.title || (subject === 'both' ? '数学 计算机 跨学科' : '') });
  for (const c of courses) {
    add('courses', c.id, c.title, c.summary, '#/learn/' + c.id + '/' + c.chapters[0].id, c.subject);
    for (const ch of c.chapters) add('chapters', c.id + '/' + ch.id, ch.title, [c.title, ...(ch.body || []), ...(ch.keyPoints || [])].join(' '), '#/learn/' + c.id + '/' + ch.id, c.subject);
  }
  for (const n of knowledge) add('knowledge', n.id, n.label || n.title, n.definition || n.description, '#/map/node/' + n.id, n.subject);
  for (const [id, lab] of Object.entries(labs)) add('labs', id, lab.label, lab.label, '#/experiments/' + id, lab.subject);
  for (const q of questions) add('questions', q.id, q.title || q.stem || q.prompt || q.question, [q.stem || q.prompt || q.question || '', q.explanation || ''].join(' '), '#/practice/question/' + q.id, q.subject);
  for (const task of transfers) add('transfers', task.id, task.title, [task.theme, task.summary, ...task.scenes.map(scene => scene.title + ' ' + scene.text)].join(' '), '#/transfer/' + task.id, task.subject);
  for (const p of projects) add('projects', p.id, p.title, p.description || p.summary || p.goal, '#/project/' + p.id, p.subject);
  for (const item of diagnostics) add('diagnostics',item.id,item.title,item.intro+' '+item.claim,'#/diagnose/'+item.subject+'/'+item.id,item.subject);
  for (const [subject, plan] of Object.entries(teachingPlans)) {
    for (const [stageId, { task }] of Object.entries(plan.stages)) {
      const id = subject + '/' + stageId;
      add('practicum', id, task.title + ' · ' + plan.title, task.scenario + ' ' + task.prompt, '#/practicum/' + id, subject);
    }
  }
  for (const [subject, cases] of Object.entries(walkthroughs)) {
    for (const item of cases) add('walkthroughs', item.id, item.title, item.intro, '#/walkthrough/' + subject + '/' + item.id, subject);
  }
  for (const unit of lessonExtensions) {
    const key = unit.courseId + '/' + unit.chapterId;
    add('chapters', 'extension/' + key, unit.title + ' · 进阶讲解', unit.intro, '#/learn/' + key, unit.subject);
  }
  for (const [subject, series] of Object.entries(specialties)) {
    for (const stage of series.stages) {
      for (const lesson of stage.lessons) {
        add('specialties', subject + '/' + lesson.id, lesson.title + ' · ' + series.title,
          stage.title + ' ' + lesson.intro, '#/specialty/' + subject + '/' + lesson.id, subject);
      }
    }
  }
  for (const study of studies) {
    add('studies',study.id,study.title,study.summary+' '+study.goal,'#/study/'+study.id,study.subject);
    for(const step of study.steps) add('studies',study.id+'/'+step.id,step.title+' · '+study.title,[step.problem,step.relation,...step.reasoning,step.boundary].join(' '),'#/study/'+study.id+'/'+step.id,study.subject);
  }
  for (const [key, note] of Object.entries(notes)) {
    if (!note.trim()) continue;
    const [cid, chid] = key.split('/'), c = courses.find(c => c.id === cid), ch = c?.chapters.find(ch => ch.id === chid);
    if (ch) add('notes', key, ch.title + ' · 我的笔记', note, '#/learn/' + key, c.subject);
  }
  return entries;
}
export function searchIndex(index, query, type = 'all') {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return index.filter(item => (type === 'all' || item.type === type) && tokens.every(t => (item.title + ' ' + item.text + ' ' + (item.subjectTitle || '')).toLocaleLowerCase().includes(t)))
    .sort((a, b) => Number(tokens.every(t => b.title.toLocaleLowerCase().includes(t))) - Number(tokens.every(t => a.title.toLocaleLowerCase().includes(t))));
}
