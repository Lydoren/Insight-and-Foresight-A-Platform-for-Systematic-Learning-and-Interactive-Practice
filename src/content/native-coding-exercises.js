function arrayStarters(values, bound, comment, placeholder) {
  return Object.freeze({
    java: [
      'public class Learner {',
      '    public static long solve(',
      '        long[] ' + values + ',',
      '        long ' + bound,
      '    ) {',
      '        // ' + comment,
      '        return ' + placeholder + ';',
      '    }',
      '}',
      '',
    ].join('\n'),
    c: [
      '#include <stdint.h>',
      '',
      'int64_t solve(',
      '    const int64_t *' + values + ',',
      '    int length,',
      '    int64_t ' + bound,
      ') {',
      '    // ' + comment,
      '    return ' + placeholder + ';',
      '}',
      '',
    ].join('\n'),
    cpp: [
      '#include <cstdint>',
      '#include <vector>',
      '',
      'std::int64_t solve(',
      '    const std::vector<std::int64_t>& ' + values + ',',
      '    std::int64_t ' + bound,
      ') {',
      '    // ' + comment,
      '    return ' + placeholder + ';',
      '}',
      '',
    ].join('\n'),
  });
}

function jsonStarters(fields, hint, result) {
  const javaFields = fields.map(([name, type]) => type === 'number'
    ? '        long ' + name + ' = input.get("' + name + '").asLong();'
    : type === 'real' ? '        double ' + name + ' = input.get("' + name + '").asDouble();'
    : type === 'text' ? '        String ' + name + ' = input.get("' + name + '").asString();'
    : '        Json ' + name + ' = input.get("' + name + '");');
  const cFields = fields.map(([name, type]) => type === 'number'
    ? '    int64_t ' + name + ' = json_integer(json_get(input, "' + name + '"));'
    : type === 'real' ? '    double ' + name + ' = json_real(json_get(input, "' + name + '"));'
    : type === 'text' ? '    const char *' + name + ' = json_string(json_get(input, "' + name + '"));'
    : '    const Json *' + name + ' = json_get(input, "' + name + '");');
  const cSource = [
    '#include "shiji-json.h"',
    '',
    'Json *solve(const Json *input) {',
    ...cFields,
    '',
    '    // ' + hint,
    '    return ' + result.c + ';',
    '}',
    '',
  ].join('\n');
  return Object.freeze({
    java: [
      'public class Learner {',
      '    public static Json solve(Json input) {',
      ...javaFields,
      '',
      '        // ' + hint,
      '        return ' + result.java + ';',
      '    }',
      '}',
      '',
    ].join('\n'),
    c: cSource,
    cpp: cSource,
  });
}

const arrayResult = { java: 'Json.array()', c: 'json_array()' };
const objectResult = { java: 'Json.object()', c: 'json_object()' };
const numberResult = { java: 'Json.number(0)', c: 'json_number(0)' };
const traversalFields = [['edges'], ['start', 'text'], ['target', 'text']];

export const nativeCodingStarters = Object.freeze({
  'study-minutes': arrayStarters('minutes', 'bound', '逐项累计用时。bound 为 0。', 0),
  'filtered-study-minutes': arrayStarters('minutes', 'minMinutes', '只累计大于或等于 minMinutes 的学习用时。', 0),
  'first-sensor-reading': arrayStarters('readings', 'target', '找到第一条等于 target 的读数，返回从 0 开始的下标。', -1),
  'stable-work-order': jsonStarters([['orders']], '比较 priority，相同优先级保留到达顺序。', arrayResult),
  'campus-route-costs': jsonStarters([['edges']], '分别求出最少道路条数和最低成本。', objectResult),
  'graph-route-bfs': jsonStarters(traversalFields, '在入队时记下父节点，在出队时记录访问顺序。', objectResult),
  'graph-route-traversal': jsonStarters(traversalFields, '分别返回 BFS 与 DFS 的访问顺序和路线。', objectResult),
  'service-queue': jsonStarters([['commands']], '按顺序处理到达和领取，保留 served 与 waiting。', objectResult),
  'stable-dispatch-queue': jsonStarters([['operations']], '按优先级与到达顺序选择任务，空队列领取返回 null。', arrayResult),
  'parcel-hash-index': jsonStarters([['capacity', 'number'], ['operations']], '为每次操作记录探查次数和实际结果。', arrayResult),
  'knapsack-capacity-limit': jsonStarters([['capacity', 'number'], ['items']], '逐件更新容量对应的最高价值。', numberResult),
  'camera-grid-projection': jsonStarters([['view'], ['vertices']], '先判断裁剪，再把相机坐标投到屏幕网格。', arrayResult),
  'raster-coverage-audit': jsonStarters([['reference'], ['hits']], '逐格比较掩码，再独立检查重复归属。', objectResult),
  'depth-buffer-replay': jsonStarters([['width','number'], ['height','number'], ['rule','text'], ['fragments']],
    '按顺序比较深度，用 64 位整数计算交叉乘积。', objectResult),
  'diffuse-lighting': jsonStarters([['normal'], ['light'], ['material'], ['strength','real']],
    '先缩放和归一化方向，再编码完整的线性分量。', objectResult),
  'affine-transform-replay': jsonStarters([['point'], ['direction'], ['scale'], ['turn','number'], ['translation'], ['order']],
    '先记录起始状态。每完成一次操作，就保存点与方向的新状态。', objectResult),
});
