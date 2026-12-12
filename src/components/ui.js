const paths = {
upload:'M12 17V3m-5 5 5-5 5 5M3 16v6h18v-6',
user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 22v-3a8 8 0 0 1 16 0v3',
book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
arrow:'M4 12h16m-6-6 6 6-6 6', search:'m20 20-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
graph:'M12 4 4 19h16L12 4M4 19l8-7 8 7M12 4v12', cube:'m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7m9 5v10',
code:'m8 5-7 7 7 7m8-14 7 7-7 7m-3-15-2 16', chart:'M4 20V10m8 10V4m8 16V7M2 22h21', check:'m5 12 4 4 10-10',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2', file:'M5 2h10l4 4v16H5zM15 2v5h4M8 11h8M8 15h8M8 19h5',
play:'m7 3 14 9-14 9z', refresh:'M20 7V2m0 5h-5 M20 7a9 9 0 1 0 1 9', notes:'M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h4',
flask:'M9 2h6M10 2v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2M7 15h10', download:'M12 2v14m-5-5 5 5 5-5M3 16v6h18v-6',
bookmark:'M5 2h14v20l-7-5-7 5z', home:'m2 10 10-8 10 8M5 8v13h14V8M10 21v-8h4v8', plus:'M12 4v16M4 12h16', minus:'M4 12h16',
expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6', settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
calendar:'M3 5h18v17H3zM7 2v6m10-6v6M3 10h18m-14 4h2m3 0h2m3 0h2m-12 4h2m3 0h2',
science:'M4 3h16M12 3l6 13M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 5v15',
wave:'M2 8c3-8 7 8 10 0s7 8 10 0M2 16c3-8 7 8 10 0s7 8 10 0',
data:'M3 21h18M5 17v-5m5 5V8m5 9V4m5 13V2',
table:'M3 4h18v16H3zM3 9h18M8 4v16M14 9v11M3 14h18',
save:'M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-7h8v7',
target:'M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4M12 12l9-9M16 3h5v5',
filter:'M3 5h18M6 12h12M9 19h6M7 3v4M17 10v4M12 17v4',
alert:'M12 3 2 20h20L12 3Zm0 6v5m0 3v.25',
layers:'m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5m-18 5 9 5 9-5',
route:'M5 4v10a5 5 0 0 0 5 5h8M15 15l4 4-4 4M8 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
curve:'M2 20h20M4 22V2M4 18C9 18 9 3 13 5s3 13 9-1', sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
close:'m5 5 14 14M5 19 19 5', help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'
};
// These symbols are only included in entries that render the section index.
const sectionPaths = {
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.7 7.3l-3 6.4-6.4 3 3-6.4z',
  flow:'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4H5v4m7-4h7v4',
  keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
  laptop:'M4 17V5h16v12M2 17h20l-2 3H4z',
  logic:'M5 4h14v3M5 4l8 8-8 8h14v-3',
  pi:'M3 8q1-2 4-2h14M9 6q0 11-4 13M16 6v10q0 5 5 2',
  chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
  network:'M3 3h7v7H3zM14 14h7v7h-7zM14 3h7v7h-7zM3 14h7v7H3zM10 6h4M6 10v4m12-4v4m-8 4h4',
  database:'M4 6c0-5 16-5 16 0S4 11 4 6v12c0 5 16 5 16 0V6M4 12c0 5 16 5 16 0',
  browser:'M3 4h18v16H3zM3 9h18M7 6.5h.1m3 0h.1M9 9v11',
  cloud:'M6 18a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8M12 21v-9m-3 3 3-3 3 3',
  branch:'M6 8v8m0-8a3 3 0 1 0 0-6 3 3 0 1 0 0 6m0 8a3 3 0 1 0 0 6 3 3 0 1 0 0-6m0 0c0-6 12-2 12-8m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  shield:'M12 2q4 3 9 4c0 8-3 13-9 16C6 19 3 14 3 6q5-1 9-4M8 12l3 3 5-6',
  terminal:'M3 5l7 7-7 7m9 0h9',
  spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M19 2v6m-3-3h6m-3 12v4m-2-2h4',
  scope:'M12 2l5 3-6 10-5-3zM7 14l2 1M3 15h4m-4 6h18m-14 0 3-3m5-10a6 6 0 0 1-4 11H8',
  rocket:'M8 11C11 5 15 3 21 3c0 6-2 10-8 13zM8 11H3l4-4h4m2 9v5l4-4v-4M6 15l-3 6 6-3M16 8h.1',
  sliders:'M2 6h3m5 0h12M2 12h11m5 0h4M2 18h5m5 0h10M5 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m8 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m-6 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  tiles:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  monitor:'M2 4h20v13H2zM12 17v4m-5 0h10',
  hat:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8',
  picture:'M3 3h18v18H3zM3 17l5-5 4 4 5-6 4 5M8 8h.1',
  list:'M3 5h.1M3 12h.1M3 19h.1M8 5h13M8 12h13M8 19h13',
};
function pathIcon(path, cls){return '<svg class="icon '+esc(cls)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+path+'"/></svg>';}
export function icon(name, cls=''){return pathIcon(Object.hasOwn(paths,name)?paths[name]:paths.book,cls);}
export function sectionIcon(name){return Object.hasOwn(sectionPaths,name)?pathIcon(sectionPaths[name],''):icon(name);}
export function esc(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function link(href,text,cls=''){return '<a class="'+cls+'" href="'+esc(href)+'">'+text+'</a>';}
export const button=(action,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+text+'</button>';
export const pills=(items,selected,action)=>'<div class="pills">'+items.map(([id,label])=>button(action,esc(label),'pill'+(selected===id?' active':''),'data-value="'+id+'" aria-pressed="'+(selected===id)+'"')).join('')+'</div>';
export const search=(id,placeholder,value)=>'<label class="search">'+icon('search')+'<span class="sr-only">'+placeholder+'</span><input id="'+id+'" type="search" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>';
export function missing(href='#/courses',label='返回课程中心'){return '<div class="error-page"><h1>找不到这个页面</h1>'+link(href,esc(label),'button primary')+link('#/home','回到首页','button')+'</div>';}
