import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeExpression, expressionCompilerCases } from '../src/tools/expression-compiler.js';

const ops = variant => variant.instructions.map(({ op, arg }) => arg === undefined ? op : [op, arg]);

test('乘法优先贯穿词法范围、语法树、栈和常量折叠', () => {
  const result = analyzeExpression('2 + 3 * 4');
  assert.deepEqual(result.tokens, [
    { kind:'number', text:'2', start:0, end:1 },
    { kind:'operator', text:'+', start:2, end:3 },
    { kind:'number', text:'3', start:4, end:5 },
    { kind:'operator', text:'*', start:6, end:7 },
    { kind:'number', text:'4', start:8, end:9 },
  ]);
  const { ast, folds, variants, diagnostic } = result;
  assert.equal(diagnostic, null);
  assert.equal(ast.operator, '+');
  assert.equal(ast.right.operator, '*');
  assert.deepEqual(ops(variants.raw), [['PUSH',2], ['PUSH',3], ['PUSH',4], 'MUL', 'ADD']);
  assert.deepEqual(variants.raw.frames.map(frame => frame.stack), [[], [2], [2,3], [2,3,4], [2,12], [14]]);
  assert.equal(variants.raw.maxDepth, 3);
  assert.deepEqual(folds, [{ start:4, end:9, value:12 }, { start:0, end:9, value:14 }]);
  assert.deepEqual(result.foldedAst, { kind:'number', value:14, start:0, end:9 });
  assert.deepEqual(ops(variants.folded), [['PUSH',14]]);
  assert.equal(variants.folded.maxDepth, 1);
  assert.equal(variants.folded.result, 14);
});

test('括号保留原位置，乘除和减法按左结合，一元正负号优先', () => {
  const grouped = analyzeExpression('(2 + 3) * 4');
  assert.equal(grouped.ast.operator, '*');
  assert.deepEqual([grouped.ast.left.operator, grouped.ast.left.start, grouped.ast.left.end], ['+',0,7]);
  assert.equal(grouped.variants.raw.result, 20);
  assert.equal(analyzeExpression('8 / 4 / 2').variants.raw.result, 1);
  assert.equal(analyzeExpression('18 - 6 - 3').variants.raw.result, 9);
  assert.equal(analyzeExpression('-(2 + 3) * 4').variants.folded.result, -20);

  const unary = analyzeExpression('+-x', 'x=2');
  assert.equal(unary.ast.kind, 'unary');
  assert.equal(unary.ast.operand.operator, '-');
  assert.deepEqual(ops(unary.variants.raw), [['LOAD','x'], 'NEG']);
  assert.equal(unary.variants.raw.result, -2);
  assert.ok(Object.is(analyzeExpression('-(1 - 1)').variants.folded.result, -0));
});

test('只折叠明确常量，保留运行变量及作用顺序', () => {
  const result = analyzeExpression('x + 3 * 4', 'x=2');
  assert.deepEqual(result.folds, [{ start:4, end:9, value:12 }]);
  assert.deepEqual(ops(result.variants.folded), [['LOAD','x'], ['PUSH',12], 'ADD']);
  assert.equal(result.variants.raw.result, 14);
  assert.equal(result.variants.folded.result, 14);
  assert.equal(analyzeExpression('x + 3 * 4', 'x=-3').variants.folded.result, 9);

  const formula = analyzeExpression('2 + 3 * q', 'q=4');
  assert.deepEqual(formula.folds, []);
  assert.deepEqual(ops(formula.variants.raw), [['PUSH',2], ['PUSH',3], ['LOAD','q'], 'MUL', 'ADD']);
  assert.equal(formula.variants.folded.result, 14);
  assert.equal(analyzeExpression('count12 + 1', 'count12=2').tokens[0].text, 'count12');
  assert.equal(analyzeExpression('x + y', ' x = 1.5 , y = -3 ').variants.raw.result, -1.5);
});

test('诊断按源文字区分词法、语法和绑定，标明半开范围', () => {
  const lex = analyzeExpression('2 + 🌟');
  assert.deepEqual([lex.diagnostic.phase, lex.diagnostic.start, lex.diagnostic.end], ['lex',4,6]);
  assert.equal(lex.ast, null);
  assert.equal(lex.variants, null);
  const parse = analyzeExpression('2 + * 3');
  assert.deepEqual([parse.diagnostic.phase, parse.diagnostic.start, parse.diagnostic.end], ['parse',4,5]);
  assert.equal(parse.tokens.length, 4);
  assert.equal(parse.variants, null);
  for (const source of ['', '2+', '(2 + 3']) {
    const { diagnostic } = analyzeExpression(source);
    assert.deepEqual([diagnostic.phase, diagnostic.start, diagnostic.end], ['parse',source.length,source.length]);
  }
  const bound = analyzeExpression('x + 3', 'x=1,x=2');
  assert.deepEqual([bound.diagnostic.phase, bound.diagnostic.start, bound.diagnostic.end], ['bindings',4,5]);
  assert.equal(bound.ast.operator, '+');
  assert.deepEqual(ops(bound.variants.raw), [['LOAD','x'], ['PUSH',3], 'ADD']);
  assert.deepEqual(bound.variants.raw.frames, [{ index:-1, stack:[], diagnostic:null }]);
  assert.equal(bound.variants.folded.result, null);
});

test('除零不制造结果、不执行后续指令且保留失败操作前的栈', () => {
  const success = analyzeExpression('18 - 6 / d', 'd=3').variants.raw;
  assert.deepEqual(success.frames.map(frame => frame.stack), [[], [18], [18,6], [18,6,3], [18,2], [16]]);
  assert.equal(success.result, 16);
  for (const variant of Object.values(analyzeExpression('18 - 6 / d', 'd=0').variants)) {
    assert.equal(variant.result, null);
    assert.deepEqual([variant.diagnostic.phase, variant.diagnostic.start, variant.diagnostic.end], ['runtime',5,10]);
    assert.deepEqual(variant.frames.at(-1).stack, [18,6,0]);
    assert.deepEqual(variant.frames.at(-2).stack, [18,6,0]);
    assert.equal(variant.instructions[variant.frames.at(-1).index].op, 'DIV');
    assert.equal(variant.instructions.at(-1).op, 'SUB');
  }
  assert.equal(analyzeExpression('0*(1/0)').variants.folded.diagnostic.phase, 'runtime');
  const ordered = analyzeExpression('x*0 + 1/0').variants.folded;
  assert.equal(ordered.frames.at(-1).index, 0);
  assert.match(ordered.diagnostic.message, /缺少运行绑定/u);
});

test('拒绝保留名称和非有限绑定，并识别运算溢出', () => {
  for (const binding of ['__proto__=1','constructor=1','prototype=1','x=Infinity','x=1e309','x=0x10']) {
    const report = analyzeExpression('x',binding);
    assert.equal(report.diagnostic.phase, 'bindings');
    assert.deepEqual(report.bindings, {});
    assert.equal(report.variants.raw.result, null);
  }
  for (const name of ['toString','constructor','__proto__']) {
    const { diagnostic } = analyzeExpression(name).variants.raw;
    assert.equal(diagnostic.phase, 'runtime');
    assert.match(diagnostic.message, /缺少运行绑定/u);
  }
  const { variants } = analyzeExpression('x * 2 + y', 'x=1e308,y=4');
  for (const variant of Object.values(variants)) {
    assert.match(variant.diagnostic.message, /有限数值/u);
    assert.deepEqual(variant.frames.at(-1).stack, [1e308,2]);
    assert.equal(variant.frames.at(-1).index, 2);
    assert.equal(variant.result, null);
  }
});

test('源文字、数字和变量长度有明确上界，快照可独立复读', () => {
  assert.equal(analyzeExpression(' '.repeat(119) + '1').variants.raw.result, 1);
  assert.equal(analyzeExpression(' '.repeat(120) + '1').diagnostic.phase, 'lex');
  assert.equal(analyzeExpression('999999').variants.raw.result, 999999);
  assert.equal(analyzeExpression('1000000').diagnostic.phase, 'lex');
  assert.equal(analyzeExpression('abcdefghijkl', 'abcdefghijkl=1').variants.raw.result, 1);
  assert.equal(analyzeExpression('abcdefghijklm').diagnostic.phase, 'lex');

  const source = '2 + 3 * 4';
  const report = analyzeExpression(source);
  const baseline = structuredClone(report);
  report.variants.raw.frames[1].stack[0] = 99;
  assert.deepEqual(report.variants.raw.frames.slice(2), baseline.variants.raw.frames.slice(2));
  assert.deepEqual(report.variants.folded, baseline.variants.folded);
  assert.deepEqual(analyzeExpression(source), baseline);
});

test('所有预设从第一条优先级示例开始，原始与优化结果一致', () => {
  assert.deepEqual(expressionCompilerCases.map(item => item.id), [
    'priority','parentheses','constant','variables','division','syntax',
  ]);
  assert.deepEqual(expressionCompilerCases.map(({ source, bindings }) => {
    const report = analyzeExpression(source,bindings);
    if (!report.variants) return report.diagnostic.phase;
    assert.equal(report.variants.raw.result, report.variants.folded.result);
    assert.deepEqual(report.variants.raw.diagnostic, report.variants.folded.diagnostic);
    return report.variants.raw.diagnostic?.phase ?? report.variants.raw.result;
  }), [14,20,14,14,'runtime','parse']);
});
