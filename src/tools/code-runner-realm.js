// Both functions are serialized as trusted source. Learner input is sent as data.
export function workerMain() {
  self.addEventListener('message', async (event) => {
    const { language, source, inputJson, python, limits } = event.data;
    const reply = event.ports[0].postMessage.bind(event.ports[0]);
    const logs = [];
    let logSize = 0;
    let logTruncated = false;
    function writeLog(value) {
      const remaining = limits.log - logSize;
      if (remaining <= 0) {
        logTruncated = true;
        return;
      }
      const text = String(value).slice(0, remaining);
      logTruncated ||= text.length < value.length;
      logs.push(text);
      logSize += text.length + 1;
    }
    function pythonStream() {
      const utf8 = new TextDecoder();
      const line = new Uint8Array(limits.log);
      let length = 0;
      return {
        write(bytes) {
          if (logSize >= limits.log) {
            logTruncated = true;
            return;
          }
          for (const byte of bytes) {
            if (byte === 10) {
              writeLog(utf8.decode(line.subarray(0, length)));
              length = 0;
            } else if (length < line.length) {
              line[length++] = byte;
            } else {
              logTruncated = true;
            }
          }
        },
        flush() {
          if (length) writeLog(utf8.decode(line.subarray(0, length)));
          length = 0;
        },
      };
    }
    function programLogs() {
      return logTruncated ? [...logs, '…（日志已截断）'] : logs;
    }
    function encode(value) {
      const result = JSON.stringify(value, (_key, item) => {
        if (item === undefined || typeof item === 'function' || typeof item === 'symbol' ||
          (typeof item === 'number' && !Number.isFinite(item))) {
          throw new Error('请返回有限数字、文本、布尔值、列表、对象或空值。');
        }
        return item;
      });
      if (result.length > limits.result) throw new Error('返回结果太长，请缩小输出。');
      return result;
    }

    const stdout = language === 'python' ? pythonStream() : null;
    const stderr = language === 'python' ? pythonStream() : null;
    let phase = 'definition';
    try {
      // A single disposable worker owns this invocation and its capability port.
      for (const name of ['Worker', 'SharedWorker', 'BroadcastChannel']) {
        Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
      }
      for (const name of ['log', 'info', 'warn', 'error', 'debug']) {
        console[name] = (...args) => {
          if (logSize >= limits.log) {
            logTruncated = true;
            return;
          }
          writeLog(args.map((arg) => {
            try {
              return typeof arg === 'string' ? arg : JSON.stringify(arg) ?? String(arg);
            } catch {
              return '[无法展开的值]';
            }
          }).join(' '));
        };
      }

      let valueJson;
      if (language === 'javascript') {
        const solve = new Function('"use strict";\n' + source +
          '\n;return typeof solve === "function" ? solve : null;\n//# sourceURL=shiji-learner.js')();
        if (!solve) throw new Error('请定义 solve(input) 函数。');
        phase = 'function';
        valueJson = encode(await solve(JSON.parse(inputJson)));
      } else {
        const moduleUrl = URL.createObjectURL(new Blob([python.module], { type: 'text/javascript' }));
        let runtime;
        try {
          const { loadMicroPython } = await import(moduleUrl);
          runtime = await loadMicroPython({
            wasmBinary: new Uint8Array(python.wasm),
            heapsize: 1024 * 1024,
            linebuffer: false,
            stdout: stdout.write,
            stderr: stderr.write,
          });
        } finally {
          URL.revokeObjectURL(moduleUrl);
        }
        runtime.globals.set('__zhiwei_input_json', inputJson);
        runtime.runPython(source);
        phase = 'function';
        runtime.runPython('import json as __zhiwei_json\n' +
          '__zhiwei_value_json = __zhiwei_json.dumps(solve(__zhiwei_json.loads(__zhiwei_input_json)))');
        const encoded = runtime.globals.get('__zhiwei_value_json');
        if (typeof encoded !== 'string' || encoded.length > limits.result) throw new Error('返回结果太长，请缩小输出。');
        valueJson = encode(JSON.parse(encoded));
      }
      stdout?.flush();
      stderr?.flush();
      reply({ ok: true, valueJson, log: programLogs() });
    } catch (error) {
      stdout?.flush();
      stderr?.flush();
      const message = String(error?.message || error);
      const javascriptLine = /\bshiji-learner\.js:(\d+):\d+/u.exec(String(error?.stack ?? ''))?.[1];
      const pythonFrames = [...message.matchAll(/File "<stdin>", line (\d+)/gu)];
      const localLine = language === 'javascript' ? Number(javascriptLine) - 3
        : phase==='definition' || pythonFrames.length>1 ? Number(pythonFrames.at(-1)?.[1]) : NaN;
      const line = Number.isInteger(localLine) && localLine>=1 && localLine<=source.split('\n').length ? localLine : undefined;
      const kind = phase==='definition' && (error?.name==='SyntaxError' || /\b(?:IndentationError|SyntaxError):/u.test(message))
        ? 'compile' : 'runtime';
      reply({ ok: false, kind, error: message.slice(0, limits.error), line, log: programLogs() });
    }
  }, { once: true });
}

export function frameMain() {
  window.addEventListener('message', function start(event) {
    if (event.source !== parent || event.data?.type !== 'code-runner:start' || !event.ports[0]) return;
    window.removeEventListener('message', start);
    const reply = event.ports[0];
    const { workerSource, payload, deadline } = event.data;
    const workerChannel = new MessageChannel();
    let worker;
    let workerUrl;
    let timer;
    let ended = false;
    function finish(result) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      workerChannel.port1.close();
      reply.postMessage(result);
      reply.close();
    }

    try {
      workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
      worker = new Worker(workerUrl);
      worker.addEventListener('error', (error) => finish({ ok: false, kind: 'unavailable', error: error.message }), { once: true });
      workerChannel.port1.onmessage = ({ data }) => finish(data);
      reply.onmessage = ({ data }) => {
        if (data === 'cancel') finish({ ok: false, kind: 'cancelled' });
      };
      timer = setTimeout(() => finish({ ok: false, kind: 'timeout' }), deadline);
      worker.postMessage(payload, [workerChannel.port2]);
    } catch (error) {
      finish({ ok: false, kind: 'unavailable', error: error.message });
    }
  });
}
