const SOURCE_LIMIT = 120;
const NUMBER_LIMIT = 999999;
const NAME_LIMIT = 12;
const reservedNames = new Set(['__proto__', 'constructor', 'prototype']);
const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
const binaryOps = { '+': 'ADD', '-': 'SUB', '*': 'MUL', '/': 'DIV' };

export const expressionCompilerCases = [
  { id: 'priority', label: '乘法优先', source: '2 + 3 * 4', bindings: '' },
  { id: 'parentheses', label: '括号改变分组', source: '(2 + 3) * 4', bindings: '' },
  { id: 'constant', label: '保留变量，折叠常量', source: 'x + 3 * 4', bindings: 'x=2' },
  { id: 'variables', label: '计算计费公式', source: '2 + 3 * q', bindings: 'q=4' },
  { id: 'division', label: '执行时除零', source: '18 - 6 / d', bindings: 'd=0' },
  { id: 'syntax', label: '定位语法错误', source: '2 + * 3', bindings: '' },
];

function report(phase, message, start, end) {
  return { phase, message, start, end };
}

function tokenize(source) {
  const tokens = [];
  if (source.length > SOURCE_LIMIT) {
    return { tokens, diagnostic: report('lex', '表达式最多包含 120 个字符。', SOURCE_LIMIT, source.length) };
  }
  const pattern = /\s+|[0-9]+|[A-Za-z_][A-Za-z0-9_]*|[+\-*/()]/y;
  let start = 0;
  while (start < source.length) {
    pattern.lastIndex = start;
    const match = pattern.exec(source);
    if (!match) {
      const character = String.fromCodePoint(source.codePointAt(start));
      return { tokens, diagnostic: report('lex', '不支持字符 ' + character + '。', start, start + character.length) };
    }
    const [text] = match;
    const end = pattern.lastIndex;
    if (!/^\s/u.test(text)) {
      let kind = 'operator';
      if (/^[0-9]/u.test(text)) {
        kind = 'number';
        if (Number(text) > NUMBER_LIMIT) {
          return { tokens, diagnostic: report('lex', '整数不能大于 999999。', start, end) };
        }
      } else if (/^[A-Za-z_]/u.test(text)) {
        kind = 'name';
        if (text.length > NAME_LIMIT) {
          return { tokens, diagnostic: report('lex', '变量名最多包含 12 个字符。', start, end) };
        }
      } else if (text === '(' || text === ')') {
        kind = text === '(' ? 'lparen' : 'rparen';
      }
      tokens.push({ kind, text, start, end });
    }
    start = end;
  }
  return { tokens, diagnostic: null };
}

function parseExpression(tokens, endOfSource) {
  let cursor = 0;

  function fail(token, message) {
    throw report('parse', message, token?.start ?? endOfSource, token?.end ?? endOfSource);
  }

  function operand() {
    const token = tokens[cursor];
    if (!token) fail(token, '此处需要数字、变量或括号。');
    const { kind, text, start, end } = token;
    cursor += 1;
    if (kind === 'number') return { kind, value: Number(text), start, end };
    if (kind === 'name') return { kind, name: text, start, end };
    if (kind === 'lparen') {
      const inner = expression(1);
      const close = tokens[cursor];
      if (close?.kind !== 'rparen') fail(close, '需要右括号。');
      cursor += 1;
      return { ...inner, start, end: close.end };
    }
    if (kind === 'operator' && (text === '+' || text === '-')) {
      const child = operand();
      return { kind: 'unary', operator: text, operand: child, start, end: child.end };
    }
    fail(token, '此处需要数字、变量或括号。');
  }

  function expression(minimum) {
    let left = operand();
    let operator = tokens[cursor];
    while (operator?.kind === 'operator' && precedence[operator.text] >= minimum) {
      cursor += 1;
      const right = expression(precedence[operator.text] + 1);
      left = { kind: 'binary', operator: operator.text, left, right, start: left.start, end: right.end };
      operator = tokens[cursor];
    }
    return left;
  }

  try {
    const ast = expression(1);
    if (cursor < tokens.length) fail(tokens[cursor], '此处需要运算符或表达式结束。');
    return { ast, diagnostic: null };
  } catch (error) {
    if (error?.phase !== 'parse') throw error;
    return { ast: null, diagnostic: error };
  }
}

function readBindings(text) {
  if (typeof text !== 'string') return { bindings: {}, diagnostic: report('bindings', '请用 x=2 的格式输入绑定。', 0, 0) };
  const bindings = {};
  if (!text.trim()) return { bindings, diagnostic: null };
  const assignment = /^\s*([A-Za-z_][A-Za-z0-9_]{0,11})\s*=\s*([+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)\s*$/u;
  const fail = (message, start, end) => ({ bindings: {}, diagnostic: report('bindings', message, start, end) });
  let start = 0;
  for (const part of text.split(',')) {
    const match = assignment.exec(part);
    if (!match) return fail('每项绑定应包含变量名和有限数值，例如 x=2。', start, start + part.length);
    const [, name, valueText] = match;
    const nameStart = start + part.indexOf(name);
    if (reservedNames.has(name)) return fail('不能绑定保留名称 ' + name + '。', nameStart, nameStart + name.length);
    if (Object.hasOwn(bindings, name)) return fail('变量 ' + name + ' 已经绑定。', nameStart, nameStart + name.length);
    const value = Number(valueText);
    if (!Number.isFinite(value)) {
      const valueStart = start + part.lastIndexOf(valueText);
      return fail('绑定值须为有限数值。', valueStart, valueStart + valueText.length);
    }
    bindings[name] = value;
    start += part.length + 1;
  }
  return { bindings, diagnostic: null };
}

function arithmetic(op, left, right) {
  let value;
  switch (op) {
    case 'NEG': value = -left; break;
    case 'ADD': value = left + right; break;
    case 'SUB': value = left - right; break;
    case 'MUL': value = left * right; break;
    case 'DIV':
      if (right === 0) return { error: '除数为零。' };
      value = left / right;
      break;
  }
  return Number.isFinite(value) ? { value } : { error: '计算结果超出了有限数值范围。' };
}

function fold(node, folds) {
  if (node.kind === 'number' || node.kind === 'name') return { ...node };
  const { start, end, operator } = node;
  let simplified;
  let value;
  if (node.kind === 'unary') {
    const operand = fold(node.operand, folds);
    simplified = { ...node, operand };
    if (operand.kind === 'number') value = operator === '-' ? -operand.value : operand.value;
  } else {
    const left = fold(node.left, folds);
    const right = fold(node.right, folds);
    simplified = { ...node, left, right };
    if (left.kind === 'number' && right.kind === 'number') {
      value = arithmetic(binaryOps[operator], left.value, right.value).value;
    }
  }
  if (value === undefined) return simplified;
  folds.push({ start, end, value });
  return { kind: 'number', value, start, end };
}

function compile(ast) {
  const instructions = [];
  function emit(node) {
    const { kind, start, end } = node;
    if (kind === 'number') {
      instructions.push({ op: 'PUSH', arg: node.value, start, end });
    } else if (kind === 'name') {
      instructions.push({ op: 'LOAD', arg: node.name, start, end });
    } else if (kind === 'unary') {
      emit(node.operand);
      if (node.operator === '-') instructions.push({ op: 'NEG', start, end });
    } else {
      emit(node.left);
      emit(node.right);
      instructions.push({ op: binaryOps[node.operator], start, end });
    }
  }
  emit(ast);
  return instructions;
}

function run(instructions, bindings, blocked) {
  const stack = [];
  const frames = [{ index: -1, stack: [], diagnostic: null }];
  let maxDepth = 0;
  let diagnostic = null;
  if (blocked) return { instructions, frames, result: null, diagnostic, maxDepth };
  for (const [index, instruction] of instructions.entries()) {
    const { op, arg, start, end } = instruction;
    if (op === 'PUSH') {
      stack.push(arg);
    } else if (op === 'LOAD') {
      if (Object.hasOwn(bindings, arg)) stack.push(bindings[arg]);
      else diagnostic = report('runtime', '变量 ' + arg + ' 缺少运行绑定。', start, end);
    } else {
      const consumed = op === 'NEG' ? 1 : 2;
      const { value, error } = arithmetic(op, stack.at(-consumed), stack.at(-1));
      if (error) diagnostic = report('runtime', error, start, end);
      else stack.splice(-consumed, consumed, value);
    }
    maxDepth = Math.max(maxDepth, stack.length);
    frames.push({ index, stack: [...stack], diagnostic });
    if (diagnostic) break;
  }
  return { instructions, frames, result: diagnostic ? null : stack[0], diagnostic, maxDepth };
}

export function analyzeExpression(source, bindingText = '') {
  const text = typeof source === 'string' ? source : '';
  const lexed = tokenize(text);
  const bound = readBindings(bindingText);
  const { tokens } = lexed;
  const { bindings } = bound;
  const parsed = lexed.diagnostic ? null : parseExpression(tokens, text.length);
  const ast = parsed?.ast ?? null;
  const diagnostic = lexed.diagnostic || parsed?.diagnostic || bound.diagnostic;
  const folds = [];
  if (!ast) return { source: text, bindings, tokens, ast, foldedAst: null, folds, variants: null, diagnostic };
  const foldedAst = fold(ast, folds);
  const raw = run(compile(ast), bindings, Boolean(bound.diagnostic));
  const folded = run(compile(foldedAst), bindings, Boolean(bound.diagnostic));
  return { source: text, bindings, tokens, ast, foldedAst, folds, variants: { raw, folded }, diagnostic };
}
