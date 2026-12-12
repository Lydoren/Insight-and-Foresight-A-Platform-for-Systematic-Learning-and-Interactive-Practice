// The drill and the editor are separate bundles. Only the completion flag crosses
// the boundary. The editor always reconstructs this fixed, reviewed example.
export const sumFunction = [
  'function solve(input) {',
  '  let total = 0;',
  '  for (const n of input.minutes) {',
  '    total += n;',
  '  }',
  '  return total;',
  '}',
].join('\n');

const key = 'zhiwei:typing:study-minutes:v1';
const inPage = Symbol.for(key);

export function markTypedProgram(value) {
  if (value !== sumFunction) return false;
  try {
    globalThis.sessionStorage.setItem(key, '1');
  } catch {
    // When storage is blocked, allow navigation within this document only.
    globalThis[inPage] = true;
  }
  return true;
}

export function hasTypedProgram() {
  if (globalThis[inPage] === true) return true;
  try { return globalThis.sessionStorage.getItem(key) === '1'; }
  catch { return false; }
}
