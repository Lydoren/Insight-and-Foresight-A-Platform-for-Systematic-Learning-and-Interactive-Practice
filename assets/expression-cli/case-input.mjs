export function checkedCompilerCase(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || !Object.hasOwn(input, 'source') || typeof input.source !== 'string'
    || !Object.hasOwn(input, 'bindings') || typeof input.bindings !== 'string') {
    throw new TypeError('案例需要字符串字段 source 和 bindings。');
  }
  return { source: input.source, bindings: input.bindings };
}
