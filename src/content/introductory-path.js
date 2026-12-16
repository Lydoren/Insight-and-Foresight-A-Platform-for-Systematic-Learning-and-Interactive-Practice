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
  const programming = introductoryCourses[1][2].indexOf(chapterId);
  if (programming >= 0) return topics[1][programming];
  const position = introductoryCourses[0][2].indexOf(chapterId);
  return position === 0 ? '键盘与输入' : topics[0][position];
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
  return { href:'#/computer/path/first-project', label:'进阶 · 第一个项目' };
}

// The lightweight lesson reader only fetches the exercise bundle on these four pages.
export function introId(chapterId) {
  return /^cs-computer-use-(keyboard|files|paths|browser-check)$/u.exec(chapterId)?.[1];
}
