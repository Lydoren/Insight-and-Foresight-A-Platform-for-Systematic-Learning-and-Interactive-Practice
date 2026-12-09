const workerUrl=new URL('./batch-sqlite-worker.js',import.meta.url);
const failure=error=>({ok:false,error});

export function createBatchSqliteRunner() {
  let worker=null,pending=null,disposed=false,requestId=0;

  function settle(result) {
    if (!pending) return;
    const {resolve,timer}=pending;
    pending=null;
    clearTimeout(timer);
    resolve(result);
  }

  function terminate(message) {
    worker?.terminate();
    worker=null;
    settle(failure(message));
  }

  function launch() {
    const instance=new Worker(workerUrl,{type:'module'});
    instance.onmessage=({data})=>{
      if (worker===instance&&pending&&data?.id===pending.id) settle(data.result);
    };
    instance.onerror=event=>{
      if (worker!==instance) return;
      event.preventDefault();
      terminate('无法启动 SQLite 工作线程。请重试。');
    };
    instance.onmessageerror=()=>{
      if (worker===instance) terminate('无法读取批次结果。请重试。');
    };
    return instance;
  }

  function stop() {
    if (pending) terminate('已停止当前批次。');
  }

  function run(input) {
    if (disposed) return Promise.resolve(failure('批次工作台已关闭。'));
    stop();
    return new Promise(resolve=>{
      const id=++requestId;
      const timer=setTimeout(()=>terminate('SQLite 执行超时。请重试。'),10000);
      pending={id,resolve,timer};
      try {
        worker??=launch();
        worker.postMessage({id,input});
      } catch {
        terminate('当前浏览器无法运行批次工作线程。');
      }
    });
  }

  function dispose() {
    disposed=true;
    terminate('批次工作台已关闭。');
  }

  return {run,stop,dispose};
}
