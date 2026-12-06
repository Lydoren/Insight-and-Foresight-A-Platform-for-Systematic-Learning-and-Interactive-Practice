import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  runTerminalLine, terminalDataHref, terminalDataPath, terminalDataText, terminalDisplayPath,
  terminalEntries, terminalInitialState,
} from '../src/tools/terminal-files.js';
import { decodeStudyMinutesConfig, studyMinutesPlan } from '../src/tools/study-minutes-trace.js';

const windows = String.raw;

function sequence(dialect, commands) {
  let state = terminalInitialState(dialect);
  return commands.map(command => {
    const result = runTerminalLine(state, command);
    state = result.state;
    return result;
  });
}

test('PowerShell 三步训练从目录找到文件，并严格读取数据文件', () => {
  const [initial, listed, changed, wrong, read] = sequence('powershell', [
    'Get-Location', 'Get-ChildItem', 'Set-Location "lesson files"',
    windows`Get-Content .\data\study.json.txt`, windows`Get-Content .\data\study.json`,
  ]);
  assert.deepEqual(initial.lines, [windows`C:\workspace`]);
  assert.deepEqual(listed.lines, ['[目录] lesson files', '[文件] report.json', '[文件] report.json.txt']);
  assert.equal(changed.state.cwd, '/workspace/lesson files');
  assert.notEqual(wrong.target, terminalDataPath);
  assert.ok(wrong.ok);
  assert.deepEqual(read.lines, ['[15, 0, 25]']);
  assert.equal(read.target, terminalDataPath);
  assert.deepEqual([initial, listed, changed, wrong, read].map(result => result.state.progress), [0, 1, 2, 2, 3]);
});

test('Bash 接受带引号的绝对和相对路径，两个方言共享文件和进度', () => {
  const [listed, changed, child, returned, read] = sequence('bash', [
    'ls /workspace', "cd '/workspace/lesson files'", 'cd data', 'cd ..',
    'cat "./data/study.json"',
  ]);
  assert.deepEqual([listed, changed, child, returned, read].map(result => result.state.progress), [1, 2, 2, 2, 3]);
  assert.deepEqual([changed.state.cwd, child.state.cwd, returned.state.cwd], [
    '/workspace/lesson files', '/workspace/lesson files/data', '/workspace/lesson files',
  ]);
  const switched = runTerminalLine({ ...read.state, dialect:'powershell' }, 'get-location');
  assert.deepEqual(switched.lines, [windows`C:\workspace\lesson files`]);
  assert.equal(switched.state.progress, 3);
  assert.equal(terminalDisplayPath('/', 'bash'), '/');
  assert.equal(terminalDisplayPath('/', 'powershell'), 'C:\\');
});

test('PowerShell 匹配练习盘和文件名时忽略大小写，Bash 区分大小写', () => {
  const [changed, realFile] = sequence('powershell', [
    windows`SET-LOCATION "c:\WORKSPACE\LESSON FILES"`, windows`GET-CONTENT .\DATA\STUDY.JSON`,
  ]);
  assert.equal(changed.target, '/workspace/lesson files');
  assert.equal(realFile.target, terminalDataPath);
  assert.deepEqual(realFile.lines, ['[15, 0, 25]']);
  assert.equal(runTerminalLine(terminalInitialState('bash'), 'ls /WORKSPACE').ok, false);
  assert.equal(runTerminalLine(terminalInitialState('bash'), 'LS').ok, false);
  assert.equal(runTerminalLine(terminalInitialState('bash'), 'Get-Location').ok, false);
});

test('列出文件名与读取内容是两种动作，演示不会跳过训练任务', () => {
  const [premature, file, folder, correct] = sequence('bash', [
    'cat "/workspace/lesson files/data/study.json"', 'ls report.json.txt', 'cd "lesson files"',
    'ls ..',
  ]);
  assert.deepEqual(file.lines, ['[文件] report.json.txt']);
  assert.deepEqual([premature, file, folder, correct].map(result => result.state.progress), [0, 0, 0, 1]);
  assert.equal(correct.target, '/workspace');
});

test('根目录、父目录与绝对地址解析只涉及树里的节点', () => {
  const [root, list, rootAgain, absolute] = sequence('powershell', [
    'Set-Location ..', 'Get-ChildItem', 'Set-Location ../../..', windows`Set-Location C:\workspace`,
  ]);
  assert.equal(root.state.cwd, '/');
  assert.deepEqual(list.lines, ['[目录] workspace']);
  assert.equal(rootAgain.state.cwd, '/');
  assert.equal(absolute.state.cwd, '/workspace');
  assert.equal(runTerminalLine(absolute.state, 'Set-Location D:/Windows').ok, false);
  assert.equal(runTerminalLine(absolute.state, windows`Get-ChildItem \\server\share`).ok, false);
});

test('误输引号、缺失项、文件与目录混淆或操作符均保留原状态', () => {
  const active = sequence('bash', ['ls', 'cd "lesson files"']).at(-1).state;
  for (const command of [
    '', null, 'cat', 'pwd data', 'cd lesson files', 'cd "data', 'ls missing/../data',
    'cat data', 'cat data/study.json/', 'cd data/study.json', 'cd data/study.json/..',
    'ls; cat data/study.json', 'cat data/study.json | x', 'ls > saved.txt', 'ls &',
    'cat $HOME', 'ls data/*', 'ls "data/#file"', 'ls\ncat data/study.json',
    'node index.html', 'git status', 'ls ' + 'a'.repeat(201),
  ]) {
    const result = runTerminalLine(active, command);
    assert.equal(result.ok, false, String(command));
    assert.deepEqual(result.state, active, String(command));
    assert.deepEqual(result.lines, []);
    assert.equal(result.target, null);
  }
  assert.deepEqual(active, { dialect:'bash', cwd:'/workspace/lesson files', progress:2 });
});

test('推演入口由真实训练文件内容编码，默认从第一步开始', () => {
  const [, , , ,token, frame] = terminalDataHref.split('/');
  const config = decodeStudyMinutesConfig(token);
  assert.equal(frame, '0');
  assert.deepEqual(config.minutes, JSON.parse(terminalDataText));
  assert.equal(studyMinutesPlan(config).result, 40);
  assert.equal(terminalEntries.find(entry => entry.path === terminalDataPath).type, 'file');
});
