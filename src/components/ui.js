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
export function icon(name, cls=''){return '<svg class="icon '+esc(cls)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+(Object.hasOwn(paths,name)?paths[name]:paths.book)+'"/></svg>';}
export function esc(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function link(href,text,cls=''){return '<a class="'+cls+'" href="'+esc(href)+'">'+text+'</a>';}
export const button=(action,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+text+'</button>';
export const pills=(items,selected,action)=>'<div class="pills">'+items.map(([id,label])=>button(action,esc(label),'pill'+(selected===id?' active':''),'data-value="'+id+'" aria-pressed="'+(selected===id)+'"')).join('')+'</div>';
export const search=(id,placeholder,value)=>'<label class="search">'+icon('search')+'<span class="sr-only">'+placeholder+'</span><input id="'+id+'" type="search" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>';
export function missing(href='#/courses',label='返回课程中心'){return '<div class="error-page"><h1>找不到这个页面</h1>'+link(href,esc(label),'button primary')+link('#/home','回到首页','button')+'</div>';}
