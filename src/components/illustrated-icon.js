const names = new Set(['home','course','lab','graph','practice','project','notes','search','code','research','systems','data','calendar','journal','settings','image-resize']);

export function illustratedIcon(name) {
  if (!names.has(name)) return '';
  return '<img class="illustrated-icon" src="assets/learning-icons/'+name+'.webp" width="128" height="128" alt="" decoding="async">';
}
