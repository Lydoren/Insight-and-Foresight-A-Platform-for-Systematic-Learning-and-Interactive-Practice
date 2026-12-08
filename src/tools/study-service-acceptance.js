const examples = [
  { task:'Read CSS', minutes:25 },
  { task:'复习二分查找', minutes:15 },
  { task:'Read JS', minutes:40 },
  { task:'重读 C++ & 位运算', minutes:35 },
].reverse();

function report(records) {
  return { records:records.map(record=>({...record})), totalMinutes:records.reduce((sum,{minutes})=>sum+minutes,0) };
}

export function studyServiceQueryComparison(query='Read') {
  const keyword=query.trim().toLowerCase();
  const path='/api/records'+(query?('?'+new URLSearchParams({q:query})):'');
  return {
    path,
    before:report(examples),
    expected:report(examples.filter(({task})=>task.toLowerCase().includes(keyword))),
  };
}
