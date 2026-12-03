import { copyNativeCase, nativeExerciseIds, nativeFilesFor } from '../../assets/native-coding/native-case.mjs';
import { codingExercises } from '../content/coding-exercises.js';
import { sourceLimit } from './coding-workspace.js';
import { downloadBlob, storedZip } from './stored-zip.js';

const assets = new URL('../../assets/native-coding/', import.meta.url);
const common = ['README.md', 'judge.mjs', 'native-case.mjs'];
const encoder = new TextEncoder();
const exercises = new Map(codingExercises.filter(exercise => nativeExerciseIds.includes(exercise.id))
  .map(exercise => [exercise.id, exercise]));

function projectManifest({ exercise, language, source, extraCase }) {
  const exerciseId = typeof exercise === 'string' ? exercise : exercise?.id;
  const registered = exercises.get(exerciseId);
  const file = typeof language === 'string' ? nativeFilesFor(exerciseId, language) : null;
  if (!registered || !file) {
    throw new Error('这道题暂未提供所选语言的本机练习包。');
  }
  if (typeof source !== 'string' || source.length > sourceLimit) throw new Error('本机源码的内容或长度不符合要求。');
  const cases = registered.cases.map(item => copyNativeCase(exerciseId, item));
  if (cases.some(item => !item)) throw new Error('题库用例无法转换成本机输入。');
  if (extraCase != null) {
    const extra = copyNativeCase(exerciseId, extraCase);
    if (!extra) throw new Error('附加用例的输入格式或范围不符合这道题。');
    cases.push({ ...extra, extra: true });
  }
  return {
    version: 1, exercise: registered.id, title: registered.title, language,
    source: file.source, cases,
  };
}

async function readAsset(filename, fetchFile, signal, archiveName = filename) {
  try {
    const response = await fetchFile(new URL(filename, assets), { redirect: 'error', signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = new Uint8Array(await response.arrayBuffer());
    if (!data.length) throw new Error('文件为空');
    return [archiveName, data];
  } catch (error) {
    signal?.throwIfAborted();
    throw new Error('无法读取本机练习包文件 ' + filename + '。', { cause: error });
  }
}

export async function createNativeCodingArchive(request, { fetch: fetchFile = globalThis.fetch, signal } = {}) {
  signal?.throwIfAborted();
  const manifest = projectManifest(request ?? {});
  const file = nativeFilesFor(manifest.exercise, manifest.language);
  const source = encoder.encode(request.source);
  const manifestBytes = encoder.encode(JSON.stringify(manifest, null, 2) + '\n');
  const packageFiles = common.map(name => readAsset(name, fetchFile, signal));
  packageFiles.push(readAsset(file.adapterAsset, fetchFile, signal, file.adapter));
  if (file.header) packageFiles.push(readAsset(file.header, fetchFile, signal));
  const entries = await Promise.all(packageFiles);
  signal?.throwIfAborted();
  entries.push([file.source, source], ['exercise.json', manifestBytes]);
  return storedZip(entries);
}

export async function downloadNativeCodingExercise(request, { signal } = {}) {
  const exerciseId = typeof request?.exercise === 'string' ? request.exercise : request?.exercise?.id;
  const archive = await createNativeCodingArchive(request, { signal });
  signal?.throwIfAborted();
  return downloadBlob(archive, '拾迹-' + exerciseId + '-' + request.language + '.zip');
}
