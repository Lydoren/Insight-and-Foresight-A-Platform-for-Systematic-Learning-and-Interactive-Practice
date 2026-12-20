// Keep the landing page independent of the course / lab bundle. The data test
// checks these keys against the curriculum and against the progress store.
export const introductoryCourses = [
  ['入门', 'cs-computer-use', ['keyboard','files','paths','editor','terminal','browser-check'].map(id => 'cs-computer-use-'+id)],
  ['编程', 'cs-programming', ['programming-variables','programming-control','programming-functions','programming-errors','cs-programming-application','cs-programming-transfer']],
  ['数据', 'cs-data', ['data-structures','data-cleaning','data-grouping','data-reproducibility','cs-data-application','cs-data-transfer']],
];

const topics = [
  ['认识键盘','文件与后缀','相对路径','字符编码','使用终端','检查网页'],
  ['变量与输入','条件与循环','调用函数','定位错误','计费函数','循环不变量'],
  ['表格与记录','清理数据','分组统计','复现分析','分组均值','连接表格'],
];

export function introTopic(chapterId) {
  for (const [i, [, , chapters]] of introductoryCourses.entries()) {
    const position = chapters.indexOf(chapterId);
    if (position >= 0) return !i && !position ? '键盘与输入' : topics[i][position];
  }
}

export function introductoryProgress(completed) {
  const keys = new Set(Array.isArray(completed) ? completed : []);
  let done = 0, total = 0;
  const rows = introductoryCourses.map(([name, course, chapters]) => {
    const count = chapters.filter(id => keys.has(course+'/'+id)).length;
    done += count;
    total += chapters.length;
    return { name, count, size:chapters.length };
  });
  return { rows, done, total };
}

// Only completion records count. Opening a chapter or previewing a demo never skips a step.
export function nextIntroLesson(completed) {
  const done = new Set(Array.isArray(completed) ? completed : []);
  for (const [index,[name,course,chapters]] of introductoryCourses.entries()) {
    const n = chapters.findIndex(id => !done.has(course+'/'+id));
    if (n === -1) continue;
    const label = !index && !n ? '开始第一课' : name+' '+(n+1);
    return { href:'#/learn/'+course+'/'+chapters[n], label:label+' · '+topics[index][n] };
  }
  return { href:'#/computer/path/first-project', label:'进阶 · 任务看板项目' };
}

// Also inlined at build time for early image loading on direct lesson visits.
export const firstLessonArt = {
  'cs-computer-use': {
    'cs-computer-use-keyboard':'focus-typing', 'cs-computer-use-files':'think',
    'cs-computer-use-editor':'read-code', 'cs-computer-use-terminal':'inspect-console',
    'cs-computer-use-paths':'think', 'cs-computer-use-browser-check':'think',
  },
  'cs-programming': {
    'programming-variables':'lesson-plus', 'programming-control':'lesson-fork',
    'programming-functions':'lesson-return', 'programming-errors':'lesson-bug',
    'cs-programming-application':'lesson-fee', 'cs-programming-transfer':'lesson-prefix',
  },
  'cs-data': {
    'data-structures':'data-row', 'data-cleaning':'data-clean', 'data-grouping':'data-group',
    'data-reproducibility':'data-replay', 'cs-data-application':'data-mean', 'cs-data-transfer':'data-join',
  },
};

export function introId(chapterId) {
  if (Object.hasOwn(firstLessonArt['cs-computer-use'], chapterId)) return chapterId.slice('cs-computer-use-'.length);
}
