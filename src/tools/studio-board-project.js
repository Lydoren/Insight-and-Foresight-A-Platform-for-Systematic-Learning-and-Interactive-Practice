export const boardFile = 'assets/studio-task-board.html';
export const boardStorage = 'zhiwei-task-board-example-v1';
export const boardSourceLimit = 54000;
export const boardFiles = [['html','HTML'],['css','CSS'],['js','JavaScript']];
export const boardExamples = [
  {id:1,title:'读完数组章节',done:true},
  {id:2,title:'写一段筛选逻辑',done:false},
  {id:3,title:'核对刷新结果',done:false},
];
export const boardChecks = [
  ['empty','空白输入','空白提交后记录数保持 0，页面给出输入提示。'],
  ['duplicate','同名任务','同名记录分别创建，完成一条时另一条仍为待办。'],
  ['filter','搜索与筛选','同一关键词可分别找到待办、已完成记录，未知词返回空列表。'],
  ['restore','刷新恢复','新预览从上轮数据恢复同名任务和各自完成状态。'],
];

export function extractBoardFiles(source) {
  const tags = {html:'main',css:'style',js:'script'};
  const parts=Object.fromEntries(boardFiles.map(([key])=>{
    const tag=tags[key];
    const start=source.indexOf('<'+tag+'>');
    const end=source.indexOf('</'+tag+'>',start+tag.length+2);
    return [key,start<0||end<0 ? null : source.slice(start+tag.length+2,end).trim()];
  }));
  return Object.values(parts).every(value=>value!==null) ? parts : null;
}

export function decodeBoardRecords(raw) {
  if(typeof raw!=='string'||raw.length>120000)return null;
  try {
    const items=JSON.parse(raw);
    if(!Array.isArray(items)||items.length>500)return null;
    const ids=new Set();
    for(const item of items) {
      if(!item||!Number.isSafeInteger(item.id)||item.id<=0||ids.has(item.id)
        ||typeof item.title!=='string'||!item.title.trim()||item.title.length>80||typeof item.done!=='boolean') return null;
      ids.add(item.id);
    }
    return items.map(({id,title,done})=>({id,title,done}));
  } catch {return null;}
}

function boardBridge({storage,seed,token,mode}) {
  const report=(kind,value)=>parent.postMessage({kind,token,value},'*');
  let stored=seed;
  let firstError='';
  Object.defineProperty(window,'localStorage',{
    value:Object.freeze({
      getItem:key=>key===storage?stored:null,
      setItem(key,value) {
        if(key!==storage)return;
        const text=String(value);
        if(text.length>120000)throw new RangeError('看板记录超过预览容量');
        stored=text;
        if(mode==='preview')report('board-save',stored);
      },
    }),
  });
  const onError=message=>{
    const detail=String(message || '预览脚本没有完成').slice(0,500);
    firstError ||= detail;
    if(mode==='preview')report('board-error',detail);
  };
  addEventListener('error',event=>onError(event.message));
  addEventListener('unhandledrejection',event=>onError(event.reason?.message||event.reason));
  addEventListener('load',()=>{
    if(mode==='preview') {
      if(!firstError)report('board-ready',true);
      return;
    }
    const check=(passed,actual)=>({passed:Boolean(passed),actual});
    const title=document.getElementById('title');
    const form=document.getElementById('task-form');
    const search=document.getElementById('board-search');
    const rows=()=>[...document.querySelectorAll('#tasks input[type=checkbox]')];
    const all=()=>document.querySelector('[data-filter="all"]')?.click();
    if(mode==='restore') {
      all();
      const shown=rows();
      const count=shown.filter(input=>input.checked).length;
      report('board-evidence', {restore:check(!firstError && shown.length===3 && count===1 && shown[0].checked,
        firstError||'恢复 '+shown.length+' 条，完成 '+count+' 条。')});
      return;
    }
    if(firstError || !title || !form || !document.getElementById('tasks')) {
      report('board-evidence',{error:firstError||'找不到表单、标题输入框或任务列表。'});
      return;
    }
    const results={};
    function add(text) {
      title.value=text;
      form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    }
    function query(text,status) {
      search.value=text;
      search.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('[data-filter="'+status+'"]')?.click();
      return rows().length;
    }
    add('   ');
    results.empty=check(rows().length===0&&Boolean(document.getElementById('status')?.textContent.trim()),
      rows().length+' 条记录；'+(document.getElementById('status')?.textContent.trim()||'没有输入提示。'));
    add('阵列复习');
    add('阵列复习');
    add('项目复核');
    const original=rows();
    original[0]?.click();
    const checked=rows().filter(input=>input.checked).length;
    results.duplicate=check(original.length===3&&checked===1&&original[0].dataset.id
      &&original[0].dataset.id!==original[1].dataset.id,'添加 '+original.length+' 条，勾选后 '+checked+' 条已完成。');
    if(search) {
      const open=query('阵列','open');
      const done=query('阵列','done');
      const missing=query('未匹配关键词','all');
      results.filter=check(open===1&&done===1&&missing===0,'匹配待办 '+open+' 条，完成 '+done+' 条，未知词 '+missing+' 条。');
    } else results.filter=check(false,'找不到标题搜索输入框。');
    report('board-evidence',{...results,stored,error:firstError});
  });
}

const escapeRaw = (source,tag)=>source.replace(new RegExp('</'+tag,'giu'),'<\\/'+tag);
const previewPolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none'";
export function boardDocument(files, session) {
  const bridge = session
    ? '<meta http-equiv="Content-Security-Policy" content="'+previewPolicy+'"><script>('
      +boardBridge.toString()+')('+JSON.stringify({storage:boardStorage,...session}).replace(/</gu,'\\u003c')+');</script>'
    : '';
  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">'
    +'<meta name="viewport" content="width=device-width, initial-scale=1"><title>学习任务看板</title>'
    +bridge+'<style>\n'+escapeRaw(files.css,'style')+'\n</style></head><body>\n<main>\n'
    +files.html+'\n</main>\n<script>\n'+escapeRaw(files.js,'script')+'\n</script>\n</body></html>\n';
}

export function boardFrameToken() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), value=>value.toString(36)).join('.');
}

function measureBoard(owner,files,mode,seed,signal) {
  return new Promise(resolve=>{
    if(signal.aborted){resolve(null);return;}
    const viewport=owner.defaultView;
    const frame=owner.createElement('iframe');
    const token=boardFrameToken();
    function finish(result) {
      viewport.clearTimeout(timer);
      viewport.removeEventListener('message',receive);
      signal.removeEventListener('abort',abort);
      frame.remove();
      resolve(result);
    }
    function receive(event) {
      if(event.source!==frame.contentWindow || event.data?.token!==token || event.data.kind!=='board-evidence')return;
      finish(event.data.value);
    }
    const abort=()=>finish(null);
    const timer=viewport.setTimeout(()=>finish({error:'验收页面未完成初始化。'}),3500);
    viewport.addEventListener('message',receive);
    signal.addEventListener('abort',abort,{once:true});
    frame.hidden=true;
    frame.title='临时验收窗口';
    frame.setAttribute('sandbox','allow-scripts allow-forms');
    frame.srcdoc=boardDocument(files,{token,mode,seed});
    owner.body.append(frame);
  });
}

export async function verifyBoard(owner,files,signal) {
  const first=await measureBoard(owner,files,'verify','[]',signal);
  if(signal.aborted)return null;
  const stored=decodeBoardRecords(first?.stored);
  const last=stored ? await measureBoard(owner,files,'restore',JSON.stringify(stored),signal) : null;
  if(signal.aborted)return null;
  return boardChecks.map(([id,label,expected])=>{
    const observed=id==='restore'?last?.restore:first?.[id];
    const fallback=id==='restore'?'没有取得可重载的任务记录。':'无法取得可核对的结果。';
    const actual=observed?.actual ?? (id==='restore'?last?.error:first?.error) ?? fallback;
    return {id,label,expected,passed:observed?.passed===true,actual:typeof actual==='string'?actual.slice(0,500):fallback};
  });
}
