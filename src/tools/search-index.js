function entry(type, id, title, text, href, subject, subjects) {
  const subjectTitle = subjects.find(s => s.id === subject)?.title || (subject === 'both' ? '数学 计算机 跨学科' : '');
  const titleKey = title.toLocaleLowerCase();
  return { type, id, title, text: text || '', href, subject, subjectTitle, titleKey,
    searchText: [titleKey, text || '', subjectTitle].join(' ').toLocaleLowerCase() };
}

export function noteSearchEntries(courses, subjects, notes) {
  const entries = [];
  for (const [key, note] of Object.entries(notes)) {
    if (!note.trim()) continue;
    const [courseId, chapterId] = key.split('/');
    const course = courses.find(item => item.id === courseId);
    const chapter = course?.chapters.find(item => item.id === chapterId);
    if (chapter) entries.push(entry('notes', key, chapter.title + ' · 我的笔记', note, '#/learn/' + key, course.subject, subjects));
  }
  return entries;
}

export function buildSearchIndex({ courses, knowledge, questions, projects, labs, subjects = [], notes = {}, transfers = [], studies = [], diagnostics = [], teachingPlans = {}, walkthroughs = {}, lessonExtensions = [], specialties = {}, modelCases = {}, experimentDesigns = {}, traceModes = {}, additions = [], includeQuestionExplanations = true }) {
  const entries = [];
  const add = (type, id, title, text, href, subject) => entries.push(entry(type, id, title, text, href, subject, subjects));
  for (const c of courses) {
    add('courses', c.id, c.title, c.summary, '#/learn/' + c.id + '/' + c.chapters[0].id, c.subject);
    for(const ch of c.chapters) for(const unit of ch.topics || []) {
      add('chapters',unit.id,unit.title,[c.title,...unit.body,unit.formula].join(' '),'#/learn/'+c.id+'/'+ch.id+'/'+unit.id,c.subject);
    }
    for (const ch of c.chapters) add('chapters', c.id + '/' + ch.id, ch.title, [c.title, ...(ch.body || []), ...(ch.keyPoints || [])].join(' '), '#/learn/' + c.id + '/' + ch.id, c.subject);
  }
  for (const n of knowledge) add('knowledge', n.id, n.label || n.title, n.definition || n.description, '#/map/node/' + n.id, n.subject);
  for (const [id, lab] of Object.entries(labs)) {
    const result = entry('labs', id, lab.label, lab.description || lab.label, '#/experiments/' + id, lab.subject, subjects);
    if (lab.searchTerms?.length) result.searchText += ' ' + lab.searchTerms.join(' ').toLocaleLowerCase();
    entries.push(result);
  }
  for (const q of questions) {
    const prompt = q.stem || q.prompt || q.question || '';
    const explanation = includeQuestionExplanations && q.explanation ? ' ' + q.explanation : '';
    add('questions', q.id, q.title || prompt, prompt + explanation, '#/practice/question/' + q.id, q.subject);
  }
  for (const task of transfers) add('transfers', task.id, task.title, [task.theme, task.summary, ...task.scenes.map(scene => scene.title + ' ' + scene.text)].join(' '), '#/transfer/' + task.id, task.subject);
  for (const p of projects) add('projects', p.id, p.title, p.description || p.summary || p.goal, '#/project/' + p.id, p.subject);
  for (const item of diagnostics) add('diagnostics',item.id,item.title,item.intro+' '+item.claim,'#/diagnose/'+item.subject+'/'+item.id,item.subject);
  for (const item of Object.values(modelCases)) add('models',item.id,item.title+' · 模型检验',item.description,'#/model-check/'+item.id,item.id);
  for (const item of Object.values(experimentDesigns)) add('designs',item.id,item.title+' · 实验设计',item.intro,'#/experiment-design/'+item.id,item.id);
  for (const [id,item] of Object.entries(traceModes)) add('traces',id,item.title+' · 算法工作台',item.names.join(' '),'#/algorithm-workbench/'+id,'cs');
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
  for (const { type, id, title, text, href, subject } of additions) add(type, id, title, text, href, subject);
  return entries.concat(noteSearchEntries(courses, subjects, notes));
}
export function searchIndex(index, query, type = 'all') {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const titles = [], body = [];
  for (const item of index) {
    if (type !== 'all' && item.type !== type) continue;
    const text = item.searchText ?? [item.title, item.text, item.subjectTitle || ''].join(' ').toLocaleLowerCase();
    if (!tokens.every(token => text.includes(token))) continue;
    const title = item.titleKey ?? item.title.toLocaleLowerCase();
    (tokens.every(token => title.includes(token)) ? titles : body).push(item);
  }
  return titles.concat(body);
}
