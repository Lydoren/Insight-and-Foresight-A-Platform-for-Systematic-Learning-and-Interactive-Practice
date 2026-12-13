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
    : type === 'boolean' ? '        boolean ' + name + ' = input.get("' + name + '").asBoolean();'
    : type === 'real' ? '        double ' + name + ' = input.get("' + name + '").asDouble();'
    : type === 'text' ? '        String ' + name + ' = input.get("' + name + '").asString();'
    : '        Json ' + name + ' = input.get("' + name + '");');
  const cFields = fields.map(([name, type]) => type === 'number'
    ? '    int64_t ' + name + ' = json_integer(json_get(input, "' + name + '"));'
    : type === 'boolean' ? '    int ' + name + ' = json_boolean_value(json_get(input, "' + name + '"));'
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
  'array-byte-address': jsonStarters([['base', 'number'], ['width', 'number'], ['length', 'number'], ['indices']],
    '按下标顺序追加地址。越界时追加 JSON null 并继续。', arrayResult),
  'stable-work-order': jsonStarters([['orders']], '比较 priority，相同优先级保留到达顺序。', arrayResult),
  'campus-route-costs': jsonStarters([['edges']], '分别求出最少道路条数和最低成本。', objectResult),
  'astar-reopen': jsonStarters([['network', 'text'], ['estimate', 'number']],
    '分别运行两种 A* 策略，返回 lockedCost、reopenCost 和 reopens。', objectResult),
  'graph-route-bfs': jsonStarters(traversalFields, '在入队时记下父节点，在出队时记录访问顺序。', objectResult),
  'graph-route-traversal': jsonStarters(traversalFields, '分别返回 BFS 与 DFS 的访问顺序和路线。', objectResult),
  'project-dependency-order': jsonStarters([['count', 'number'], ['edges']],
    '先按入度选择任务，再从剩余任务找闭合依赖链。', objectResult),
  'service-queue': jsonStarters([['commands']], '按顺序处理到达和领取，保留 served 与 waiting。', objectResult),
  'stable-dispatch-queue': jsonStarters([['operations']], '按优先级与到达顺序选择任务，空队列领取返回 null。', arrayResult),
  'parcel-hash-index': jsonStarters([['capacity', 'number'], ['operations']], '为每次操作记录探查次数和实际结果。', arrayResult),
  'knapsack-capacity-limit': jsonStarters([['capacity', 'number'], ['items']], '逐件更新容量对应的最高价值。', numberResult),
  'camera-grid-projection': jsonStarters([['view'], ['vertices']], '先判断裁剪，再把相机坐标投到屏幕网格。', arrayResult),
  'near-plane-clip': jsonStarters([['near', 'number'], ['vertices']],
    '先为每条边保存精确交点，再计算投影并舍入。', objectResult),
  'raster-coverage-audit': jsonStarters([['reference'], ['hits']], '逐格比较掩码，再独立检查重复归属。', objectResult),
  'depth-buffer-replay': jsonStarters([['width','number'], ['height','number'], ['rule','text'], ['fragments']],
    '按顺序比较深度，用 64 位整数计算交叉乘积。', objectResult),
  'diffuse-lighting': jsonStarters([['normal'], ['light'], ['material'], ['strength','real']],
    '先缩放和归一化方向，再编码完整的线性分量。', objectResult),
  'affine-transform-replay': jsonStarters([['point'], ['direction'], ['scale'], ['turn','number'], ['translation'], ['order']],
    '先记录起始状态。每完成一次操作，就保存点与方向的新状态。', objectResult),
  'device-occupancy-intervals': jsonStarters([['appointments']],
    '保留原预约顺序，返回合并区间、占用分钟和有冲突的分钟。', objectResult),
  'logic-gate-trace': jsonStarters([['gate', 'text'], ['inputs']],
    '按行计算 first 和 output。输出整数 0 或 1，保留原有顺序与重复行。', arrayResult),
  'audit-cpu-pipeline': jsonStarters([['forward','boolean'], ['singlePort','boolean'], ['program']],
    '先形成这一拍的四个后续阶段，再决定是否取指、等待或冲刷。', objectResult),
  'direct-cache-trace': jsonStarters([['lineBytes', 'number'], ['addresses']],
    '先读取行内的旧标签，再记录命中、调入或替换。', objectResult),
  'page-fault-counter': jsonStarters([['capacity', 'number'], ['pages']],
    '按装入次序保存驻留页，命中不改变淘汰顺序。', objectResult),
  'scheduler-log-metrics': jsonStarters([['jobs'], ['runs']],
    '保留任务原顺序。累计运行时长，并记录首次开始与末次结束。', arrayResult),
  'bounded-buffer-wakeup': jsonStarters([['capacity', 'number'], ['initial'], ['mode', 'text'], ['schedule']],
    '分别保存队列、持锁者和每个线程的阶段，每个调度步只推进选中的线程。', objectResult),
  'group-split-audit': jsonStarters([['records'], ['train'], ['test'], ['fallback', 'number']],
    '只用训练记录记住对象标签，按测试顺序核对预测和共享对象。', objectResult),
  'pivot-linear-system': jsonStarters([['rows'], ['strategy', 'text'], ['digits', 'number']],
    '保留原始矩阵。工作矩阵逐列消元并量化，唯一解回代后用原始值计算残差。', objectResult),
  'sensor-pca-reconstruction': jsonStarters([['points'], ['probe'], ['components', 'number'], ['ddof', 'number']],
    '用训练点求主轴，重建训练点和探针。输出前才将结果转换成整数。', objectResult),
  'report-save-recovery': jsonStarters([['method', 'text'], ['stop', 'number']],
    '分别维护正式文件所见、恢复候选和程序回执。按题目给出的先后顺序执行到 stop。', objectResult),
  'study-service-query': jsonStarters([['records'], ['query', 'text']],
    '清理查询词，再检查每一条记录，保留输入顺序并累计分钟。', objectResult),
  'study-service-retry': jsonStarters([['requests']],
    '按顺序处理请求。只在首次合法创建时登记请求键和分配编号。', objectResult),
  'study-service-release': jsonStarters([['version', 'text'], ['checks'], ['observations']],
    '只按目标版本核对，各项缺失或不匹配的检查都要列出。', objectResult),
});
