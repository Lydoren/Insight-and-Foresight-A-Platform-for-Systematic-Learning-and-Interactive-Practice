import { createDefaultState, normalizeState } from '../core/storage.js';
import { siteName } from '../core/brand.js';

export const backupSizeLimit = 6 * 1024 * 1024;
const requiredFields = ['completed', 'bookmarks', 'notes', 'answers'];
const defaultState = createDefaultState();

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function readLearningBackup(text) {
  if (typeof text !== 'string' || text.length > backupSizeLimit) {
    return { error: '请选择 6 MB 以内的' + siteName + '备份文件。' };
  }

  try {
    const raw = JSON.parse(text.replace(/^\uFEFF/u, ''));
    if (!isObject(raw) || raw.version !== 1 || requiredFields.some(key => !Object.hasOwn(raw, key))) {
      return { error: '请选择版本 1 的学习备份文件。' };
    }
    for (const [key, value] of Object.entries(defaultState)) {
      if (!Object.hasOwn(raw, key)) continue;
      if ((Array.isArray(value) && !Array.isArray(raw[key])) || (isObject(value) && !isObject(raw[key]))) {
        return { error: '备份中的学习记录结构无效，请换用完整的导出文件。' };
      }
    }
    const state = normalizeState(raw);
    return {
      state,
      counts: {
        lessons: state.completed.length,
        notes: Object.values(state.notes).filter(note => note.trim()).length,
        plans: state.plan.length,
        experiments: state.experiments.length,
      },
    };
  } catch {
    return { error: '无法读取这个 JSON 备份，请检查文件内容。' };
  }
}
