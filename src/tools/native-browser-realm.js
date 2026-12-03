export function nativeBrowserFrame() {
  window.addEventListener('message', event => {
    const { workerSource, payload, compileDeadline, caseDeadline } = event.data;
    const [report] = event.ports;
    if (event.source !== window.parent || !report || typeof workerSource !== 'string') return;
    const channel = new MessageChannel();
    let worker, url, watchdog, finished = false;
    let phase = 'compile';

    function finish(message) {
      if (finished) return;
      finished = true;
      clearTimeout(watchdog);
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      channel.port1.close();
      channel.port2.close();
      report.postMessage(message);
      report.close();
    }

    const fail = (kind, error) => finish({ type: 'failed', response: { ok: false, kind, error, log: [] } });
    function watch(time) {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => fail('timeout',
        phase === 'compile' ? '编译超时。请检查代码，或下载练习包在本机编译。' : '用例运行超时。请检查循环结束条件。'), time);
    }

    try {
      url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.addEventListener('error', error => {
        error.preventDefault();
        fail('unavailable', '浏览器编译环境启动失败。');
      });
      report.onmessage = ({ data }) => {
        if (data === 'cancel') fail('cancelled', '本次运行已停止。');
      };
      channel.port1.onmessage = ({ data }) => {
        switch (data?.type) {
          case 'case-start':
            phase = 'run';
            watch(caseDeadline);
            report.postMessage(data);
            break;
          case 'case-result':
            watch(caseDeadline);
            report.postMessage(data);
            break;
          case 'done':
          case 'failed':
            finish(data);
            break;
        }
      };
      watch(compileDeadline);
      worker.postMessage(payload, [channel.port2, ...Object.values(payload.assets)]);
    } catch {
      fail('unavailable', '无法启动当前语言的浏览器编译器。');
    }
  }, { once: true });
}
