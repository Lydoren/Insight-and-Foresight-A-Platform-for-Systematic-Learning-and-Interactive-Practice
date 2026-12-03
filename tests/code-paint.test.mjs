import test from 'node:test';
import assert from 'node:assert/strict';
import { highlightedCode } from '../src/components/code-paint.js';

test('JavaScript distinguishes syntax, strings, numbers and both comment forms',()=>{
  const source='function solve(input) {\n  /* return 7 */\n  const phrase = "// 字";\n  return Math.max(0xF, 1e-2);\n}';
  const html=highlightedCode(source,'javascript');
  assert.match(html,/<span class="cw-syntax-keyword">function<\/span>/);
  assert.match(html,/<span class="cw-syntax-function">solve<\/span>/);
  assert.match(html,/<span class="cw-syntax-comment">\/\* return 7 \*\/<\/span>/);
  assert.match(html,/<span class="cw-syntax-string">&quot;\/\/ 字&quot;<\/span>/);
  assert.match(html,/<span class="cw-syntax-literal">0xF<\/span>/);
  assert.match(html,/<span class="cw-syntax-literal">1e-2<\/span>/);
  assert.match(html,/<span class="cw-syntax-builtin">Math<\/span>/);
});

test('Python keeps triple quotes, comments and constants independent across lines',()=>{
  const source='def solve(x):\n\t"""说明 # 文本\n\treturn 3"""\n\t# None\n\treturn None if x else sum([1, 2])';
  const html=highlightedCode(source,'python');
  assert.match(html,/<span class="cw-syntax-string">&quot;&quot;&quot;说明 # 文本\n\treturn 3&quot;&quot;&quot;<\/span>/);
  assert.match(html,/<span class="cw-syntax-comment"># None<\/span>/);
  assert.match(html,/<span class="cw-syntax-literal">None<\/span>/);
  assert.match(html,/<span class="cw-syntax-builtin">sum<\/span>/);
});

test('unfinished text stays visible and the layer escapes all source as text',()=>{
  const source='const label = "<strong>&字\nreturn label;';
  const html=highlightedCode(source,'javascript');
  assert.match(html,/<span class="cw-syntax-string">&quot;&lt;strong&gt;&amp;字<\/span>\n/);
  assert.match(html,/<span class="cw-syntax-keyword">return<\/span> label/);
  assert.doesNotMatch(html,/<strong>/);
  assert.equal(highlightedCode('<div>', 'other'),'&lt;div&gt;');
  assert.match(highlightedCode('/* 未结束\n文字','javascript'),/cw-syntax-comment">\/\* 未结束\n文字<\/span>$/);
});

test('Java, C and C++ highlight their starter syntax and keep source escaped', () => {
  const java = highlightedCode('public final class Learner {\n  static long solve(long[] values, long bound) {\n    // return & < >\n    return 0L;\n  }\n}', 'java');
  assert.match(java, /cw-syntax-keyword">class<\/span> Learner/u);
  assert.match(java, /cw-syntax-function">solve<\/span>/u);
  assert.match(java, /cw-syntax-comment">\/\/ return &amp; &lt; &gt;<\/span>/u);
  assert.match(java, /cw-syntax-literal">0L<\/span>/u);
  const textBlock = highlightedCode('String item = """\n// not code\n""";', 'java');
  assert.match(textBlock, /cw-syntax-string">&quot;&quot;&quot;\n\/\/ not code\n&quot;&quot;&quot;<\/span>/u);

  const c = highlightedCode('#include <stdint.h>\nint64_t solve(const int64_t *values, int length, int64_t bound) {\n  return -1;\n}', 'c');
  assert.match(c, /cw-syntax-keyword">#include<\/span>/u);
  assert.match(c, /cw-syntax-builtin">int64_t<\/span>/u);
  assert.match(c, /cw-syntax-keyword">const<\/span>/u);
  assert.doesNotMatch(c, /<stdint.h>/u);

  const cpp = highlightedCode('std::vector<std::int64_t> items = {1\'000, 0xFFu};\nreturn nullptr;', 'cpp');
  assert.match(cpp, /cw-syntax-builtin">vector<\/span>/u);
  assert.match(cpp, /cw-syntax-literal">1&#39;000<\/span>/u);
  assert.match(cpp, /cw-syntax-literal">0xFFu<\/span>/u);
  assert.match(cpp, /cw-syntax-literal">nullptr<\/span>/u);
});

