import { nativeCodingStarters } from './native-coding-exercises.js';

export const links = (course, chapter, concept, related = {}) => ({
  lesson: '#/learn/' + course + '/' + chapter,
  graph: '#/map/node/' + concept,
  ...related,
});

export const starters = (js, python) => ({
  javascript: ['function solve(input) {', '  ' + js, '  // 在这里实现处理逻辑。', '  return null;', '}', ''].join('\n'),
  python: ['def solve(input):', '    ' + python, '    # 在这里实现处理逻辑。', '    return None', ''].join('\n'),
});

export const withNativeStarters = (id, js, python) => ({ ...starters(js, python), ...nativeCodingStarters[id] });
export const example = (label, input, expected) => ({ label, input, expected, example: true });
export const check = (label, input, expected) => ({ label, input, expected, example: false });
