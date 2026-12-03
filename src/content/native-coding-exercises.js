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

export const nativeCodingStarters = Object.freeze({
  'study-minutes': arrayStarters('minutes', 'bound', '逐项累计用时。bound 为 0。', 0),
  'filtered-study-minutes': arrayStarters('minutes', 'minMinutes', '只累计大于或等于 minMinutes 的学习用时。', 0),
  'first-sensor-reading': arrayStarters('readings', 'target', '找到第一条等于 target 的读数，返回从 0 开始的下标。', -1),
});
