import { encodeStudyMinutesConfig } from './study-minutes-trace.js';

const workspace = '/workspace';
const lessonFolder = workspace + '/lesson files';
const maximumLineLength = 200;

export const terminalDataPath = lessonFolder + '/data/study.json';
export const terminalDataText = '[15, 0, 25]\n';
export const terminalDataHref = '#/experiments/studyMinutes/replay/'
  + encodeStudyMinutesConfig({ minutes: JSON.parse(terminalDataText) }) + '/0';

export const terminalRepairCases = Object.freeze([
  { id:'relative', label:'相对路径从哪儿出发', cwd:workspace, operation:'read', argument:'data/study.json',
    target:terminalDataPath, prompt:'运行示例，找出相对路径从哪一层断开，再读出正确的 study.json。' },
  { id:'quote', label:'含空格的目录名', cwd:workspace, operation:'change', argument:'lesson files',
    target:lessonFolder, prompt:'运行示例，判断为什么命令还没查目录，再进入 lesson files。' },
  { id:'suffix', label:'识别双后缀文件', cwd:lessonFolder+'/data', operation:'read', argument:'study.json.txt',
    target:terminalDataPath, prompt:'两个文件都能打开。运行示例，再读出实际保存学习用时的 JSON 文件。' },
].map(Object.freeze));

const contents = new Map([
  [workspace + '/report.json', '{"title":"文件名练习"}\n'],
  [workspace + '/report.json.txt', '这是一份文本草稿，完整后缀为 .txt。\n'],
  [lessonFolder + '/index.html', '<h1>学习记录</h1>\n'],
  [lessonFolder + '/README.txt', '先进入 data 目录，再查看 study.json。\n'],
  [terminalDataPath, terminalDataText],
  [lessonFolder + '/data/study.json.txt', '这里是学习用时的文本说明。请读取 study.json 获取数据。\n'],
]);

const directories = ['/', workspace, lessonFolder, lessonFolder + '/data'];
export const terminalEntries = Object.freeze([...directories, ...contents.keys()].map(path => Object.freeze({
  path,
  name: path === '/' ? '/' : path.split('/').at(-1),
  type: contents.has(path) ? 'file' : 'directory',
})));
const byPath = new Map(terminalEntries.map(entry => [entry.path, entry]));
const windowsPaths = new Map(terminalEntries.map(entry => [entry.path.toLowerCase(), entry]));
const bashCommands = new Map([['pwd','location'],['ls','list'],['cd','change'],['cat','read']]);
const powershellCommands = new Map([
  ...bashCommands,
  ['get-location','location'],['get-childitem','list'],['set-location','change'],['get-content','read'],
]);

export function terminalInitialState(dialect = 'powershell') {
  return { dialect: dialect === 'bash' ? 'bash' : 'powershell', cwd: workspace, progress: 0 };
}

export function terminalDisplayPath(path, dialect) {
  return dialect === 'powershell' ? 'C:' + path.replaceAll('/', '\\') : path;
}

const parentOf = path => path.slice(0, path.lastIndexOf('/')) || '/';
const join = (folder, name) => (folder === '/' ? '' : folder) + '/' + name;

function requireState(state) {
  if ((state?.dialect === 'bash' || state?.dialect === 'powershell')
      && directories.includes(state.cwd) && [0,1,2,3].includes(state.progress)) {
    const { dialect, cwd, progress } = state;
    return { dialect, cwd, progress };
  }
  return terminalInitialState(state?.dialect);
}

function parseLine(line) {
  if (typeof line !== 'string' || line.length > maximumLineLength) {
    return { error: '一次输入一条命令，最多 200 个字符。' };
  }
  if (/[\r\n\u0000-\u0008\u000b-\u001f\u007f|&;<>$`*?{}\[\]~#!]/u.test(line)) {
    return { error: '练习只接受一条查看或切换目录的命令。请去掉运算符、通配符或变量。' };
  }
  const match = /^([^\s]+)(?:[ \t]+(.+))?$/u.exec(line.trim());
  if (!match) return { error: '先在输入框写一条命令。' };
  const [, command, rawPath] = match;
  if (rawPath === undefined) return { command };
  const path = /^(?:"([^"]+)"|'([^']+)'|([^\s'"]+))$/u.exec(rawPath);
  if (!path) return { error: '一个命令只能给一个路径。路径里有空格时，请用一对引号把整个路径括起来。', issue:'argument' };
  return { command, argument: path[1] ?? path[2] ?? path[3] };
}

function resolvePath(address, { cwd, dialect }) {
  const onWindows = dialect === 'powershell';
  if (!onWindows && /[:\\]/u.test(address)) return { error: 'Bash 练习用正斜杠 / 表示目录层级。', trace:{ issue:'separator', steps:[] } };
  let path = onWindows ? address.replaceAll('\\', '/') : address;
  if (onWindows && (path.startsWith('//') || (path.includes(':') && !/^c:\/[^:]*$/iu.test(path)))) {
    return { error: '请用练习盘 C: 的完整路径，如 C:\\workspace，或输入相对路径。', trace:{ issue:'drive', steps:[] } };
  }
  if (onWindows && /^c:\//iu.test(path)) path = path.slice(2);
  const index = onWindows ? windowsPaths : byPath;
  const origin = path.startsWith('/') ? 'absolute' : 'relative';
  const trace = { origin, base:origin === 'absolute' ? '/' : cwd, steps:[], issue:null };
  let entry = byPath.get(trace.base);
  for (const token of path.split('/').filter(Boolean)) {
    if (entry.type !== 'directory') {
      trace.issue = 'not-directory';
      trace.steps.push({ segment:token, path:entry.path, status:'blocked' });
      return { error:'这条路径把文件当成了目录。', trace };
    }
    const from = entry.path;
    const next = token === '.' ? from : token === '..' ? parentOf(from) : join(from, token);
    entry = index.get(onWindows ? next.toLowerCase() : next);
    trace.steps.push({ segment:token, path:entry?.path ?? next, status:entry ? 'matched' : 'missing' });
    if (!entry) {
      trace.issue = 'missing';
      return { error:'在 ' + terminalDisplayPath(from,dialect) + ' 找不到 ' + token + '。先列出目录内容，再核对完整名称。', trace };
    }
  }
  if (path.endsWith('/') && entry.type !== 'directory') {
    trace.issue = 'not-directory';
    return { error:'这条路径把文件当成了目录。', trace };
  }
  return { entry, trace };
}

export function runTerminalLine(state, line) {
  const current = requireState(state);
  const fail = (message, trace = { issue:'command', steps:[] }) => ({ state: current, ok: false, message, lines: [], target: null, trace });
  const parsed = parseLine(line);
  if (parsed.error) return fail(parsed.error,{ issue:parsed.issue ?? 'command', steps:[] });

  const { command, argument } = parsed;
  const onWindows = current.dialect === 'powershell';
  const commands = onWindows ? powershellCommands : bashCommands;
  const operation = commands.get(onWindows ? command.toLowerCase() : command);
  let trace = null;
  const output = (message, lines, target, next = current) => ({ state: next, ok: true, message, lines, target, trace, operation });
  if (!operation) return fail('这条命令不在练习范围内。试试查看当前位置、列目录、进入目录或读取文件。');
  if (operation === 'location') {
    if (argument !== undefined) return fail('查看当前位置时不用填写路径。');
    return output('这里是命令解析相对路径的起点。', [terminalDisplayPath(current.cwd,current.dialect)], current.cwd);
  }
  if (operation !== 'list' && argument === undefined) return fail('在命令后补上要打开的路径。',{ issue:'argument', steps:[] });
  const resolved = resolvePath(argument ?? '.', current);
  const { entry, error } = resolved;
  trace = resolved.trace;
  if (error) return fail(error,trace);

  const { path, type } = entry;
  const shownPath = terminalDisplayPath(path, current.dialect);
  const progress = current.progress;
  if (operation === 'list') {
    if (type === 'file') return output('已找到文件。要查看内容，请使用读取文件的命令。', ['[文件] ' + entry.name], path);
    const listing = terminalEntries.filter(item => item.path !== '/' && parentOf(item.path) === path);
    const lines = listing.map(item => (item.type === 'directory' ? '[目录] ' : '[文件] ') + item.name);
    return output('已列出 ' + shownPath + ' 中的完整名称。', lines, path, {
      ...current, progress: progress === 0 && path === workspace ? 1 : progress,
    });
  }
  if (operation === 'change') {
    if (type !== 'directory') return fail('切换位置需要一个目录路径。这里指向的是文件。',{ ...trace, issue:'not-directory' });
    return output('已切换到 ' + shownPath + '。', [], path, {
      ...current, cwd: path, progress: progress === 1 && path === lessonFolder ? 2 : progress,
    });
  }
  if (type !== 'file') return fail('这条路径指向一个目录。请补上文件名和完整后缀。',{ ...trace, issue:'not-file' });
  const file = contents.get(path);
  return output('已读取 ' + shownPath + '。', file.trimEnd().split('\n'), path, {
    ...current, progress: progress === 2 && path === terminalDataPath ? 3 : progress,
  });
}
