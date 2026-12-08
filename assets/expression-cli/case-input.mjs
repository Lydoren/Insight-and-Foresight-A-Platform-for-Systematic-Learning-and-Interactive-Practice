export function checkedCompilerCase(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || !Object.hasOwn(input, 'source') || typeof input.source !== 'string'
    || !Object.hasOwn(input, 'bindings') || typeof input.bindings !== 'string') {
    throw new TypeError('案例需要字符串字段 source 和 bindings。');
  }
  return { source: input.source, bindings: input.bindings };
}

export const compilerCaseInputLimits = Object.freeze({source:120,bindings:150});
export const compilerCaseLimit = 12;
export const compilerCaseNameLimit = 48;
export const compilerResultTextLimit = 64;
const diagnosticPhases = ['lex','parse','bindings','runtime'];

export function checkedCompilerExpectation(input) {
  const name=typeof input?.name==='string'?input.name.trim():'';
  if(!name || name.length>compilerCaseNameLimit)throw new RangeError('填写不超过 '+compilerCaseNameLimit+' 字的用例名称。');
  const example=checkedCompilerCase(input.input);
  if(example.source.length>compilerCaseInputLimits.source || example.bindings.length>compilerCaseInputLimits.bindings) {
    throw new RangeError('表达式或变量绑定超过用例长度上限。');
  }
  const expect=input.expect;
  if(expect?.kind==='diagnostic' && diagnosticPhases.includes(expect.value)) {
    return {name,input:example,expect:{kind:'diagnostic',value:expect.value}};
  }
  const value=typeof expect?.value==='string'?expect.value.trim():'';
  if(expect?.kind!=='number' || !value || value.length>compilerResultTextLimit
    || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/u.test(value)
    || !Number.isFinite(Number(value)))throw new RangeError('期望值应为有限数值，例如 20、-0 或 0.25。');
  return {name,input:example,expect:{kind:'number',value}};
}

export function checkedCompilerSuite(input) {
  if(!Array.isArray(input)||input.length>compilerCaseLimit)throw new RangeError('最多保存 '+compilerCaseLimit+' 条用例。');
  return Array.from(input,checkedCompilerExpectation);
}

function observedCompilerVariant(report, variant) {
  const output=report.variants?.[variant];
  const diagnostic=report.diagnostic ?? output?.diagnostic;
  if(diagnostic)return {kind:'diagnostic',value:diagnostic.phase};
  const result=output?.result;
  return Number.isFinite(result)
    ? {kind:'number',value:Object.is(result,-0)?'-0':String(result)}
    : {kind:'unknown',value:''};
}

export function compareCompilerCase(input, analyze) {
  const test=checkedCompilerExpectation(input);
  const report=analyze(test.input.source,test.input.bindings);
  const raw=observedCompilerVariant(report,'raw');
  const folded=observedCompilerVariant(report,'folded');
  const same=actual=>actual.kind===test.expect.kind && (actual.kind==='number'
    ? Object.is(Number(actual.value),Number(test.expect.value)) : actual.value===test.expect.value);
  return {raw,folded,passed:same(raw)&&same(folded)};
}
