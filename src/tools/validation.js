import { isValidationValue, validationSuites } from '../content/validation.js';

function findAllocation(reserve) {
  const availableHours = 24 - reserve;
  let best = { a:0, b:0, hours:0, materials:0, profit:0 };
  for (let a = 0; a * 3 <= availableHours && a <= 14; a++) {
    for (let b = 0; a * 3 + b * 2 <= availableHours && a + b * 2 <= 14; b++) {
      const hours = a * 3 + b * 2;
      const materials = a + b * 2;
      const profit = a * 8 + b * 7;
      if (profit > best.profit || (profit === best.profit && hours < best.hours)) {
        best = { a, b, hours, materials, profit };
      }
    }
  }
  return best;
}

function validateAllocation(cases, reserve) {
  const plan = findAllocation(reserve);
  const units = plan.a + plan.b;
  const rows = cases.map(({id,title,hours,materials,minimum}) => {
    const breaches = [];
    if (plan.hours > hours) breaches.push('工时超出 ' + (plan.hours - hours) + ' 小时');
    if (plan.materials > materials) breaches.push('原料少 ' + (plan.materials - materials) + ' 份');
    if (units < minimum) breaches.push('交付少 ' + (minimum - units) + ' 件');
    return {
      id, title,
      condition:hours + ' 小时、' + materials + ' 份原料',
      expected:'工时 ≤ ' + hours + '，用料 ≤ ' + materials + '，交付 ≥ ' + minimum + ' 件',
      actual:'工时 ' + plan.hours + '，用料 ' + plan.materials + '，交付 ' + units + ' 件',
      passed:breaches.length === 0,
      detail:breaches.length ? breaches.join('，') + '。' : '工时、原料和交付件数均符合要求。',
    };
  });
  return {
    rows,
    conclusion:'本轮方案生产甲品 ' + plan.a + ' 件、乙品 ' + plan.b + ' 件，预计收益 ' + plan.profit + '。增加预留可能减轻工时冲击，也可能减少交付量。',
  };
}

function findTarget(values, target, strategy) {
  let checks = 0;
  if (strategy === 2) {
    for (let i = 1; i < values.length; i++) {
      checks++;
      if (values[i] < values[i - 1]) return { result:null, checks, probes:0 };
    }
  }

  let left = 0;
  let right = values.length - 1;
  let probes = 0;
  let result = -1;
  while (left <= right) {
    const middle = left + Math.floor((right - left) / 2);
    probes++;
    if (values[middle] === target) {
      result = middle;
      if (strategy === 0) break;
      right = middle - 1;
    } else if (values[middle] < target) {
      left = middle + 1;
    } else {
      right = middle - 1;
    }
  }
  return { result, checks, probes };
}

function searchResult(index) {
  if (index === null) return '拒绝无序输入';
  return index < 0 ? '返回 −1' : '返回下标 ' + index;
}

function validateSearch(cases, strategy) {
  const rows = cases.map(({id,title,values,target,first}) => {
    const {result, checks, probes} = findTarget(values, target, strategy);
    return {
      id, title,
      condition:'[' + values.join(', ') + '] 中查找 ' + target,
      expected:searchResult(first),
      actual:searchResult(result),
      passed:result === first,
      detail:'顺序检查 ' + checks + ' 次，二分探查 ' + probes + ' 次。',
    };
  });
  return {
    rows,
    conclusion:rows.every(row => row.passed)
      ? '这五个样例均符合输入约定。观察顺序检查的开销，考虑何时可以在入口统一校验。'
      : '查看重复值和无序输入的结果。命中常规样例时，仍应检查首项下标和输入顺序。',
  };
}

function validateSensor(cases, tolerance) {
  const rows = cases.map(({id,title,reference,reading}) => {
    // Readings are hundredths of a degree. This keeps the limit comparison exact.
    const corrected = (reading - 60) / 103;
    const errorNumerator = Math.abs(reading - 60 - reference * 103);
    const absoluteError = errorNumerator / 103;
    const withinRange = reference >= 0 && reference <= 40;
    const withinTolerance = errorNumerator * 10 <= Math.round(tolerance * 10) * 103;
    return {
      id, title,
      condition:'参考 ' + reference + ' °C，读数 ' + (reading / 100).toFixed(2) + ' °C',
      expected:'参考值在 0–40 °C 内，绝对误差 ≤ ' + tolerance.toFixed(1) + ' °C',
      actual:'校正 ' + corrected.toFixed(3) + ' °C，误差 ' + absoluteError.toFixed(3) + ' °C',
      passed:withinRange && withinTolerance,
      detail:withinRange
        ? (withinTolerance ? '校正值满足当前容差。' : '绝对误差超出当前容差。')
        : '参考温度超出标定范围，外推值仅用于说明。',
    };
  });
  return {rows, conclusion:'放宽容差会改变验收结果，但校正值和误差保持不变。超出标定范围的读数仍需在扩展区间重新标定或验证。'};
}

function validateDecision(cases, threshold) {
  const rows = cases.map(({id,title,positives,negatives}) => {
    const missed = positives.filter(score => score < threshold).length;
    const falseAlarms = negatives.filter(score => score >= threshold).length;
    const size = positives.length + negatives.length;
    const cost = missed * 4 + falseAlarms;
    const meanCost = cost / size;
    const falseAlarmRate = falseAlarms / negatives.length * 100;
    return {
      id, title,
      condition:'异常 ' + positives.length + ' 件，正常 ' + negatives.length + ' 件',
      expected:'每件平均代价 ≤ 1，误报率 ≤ 50%',
      actual:'平均代价 ' + meanCost.toFixed(2) + '，误报率 ' + falseAlarmRate.toFixed(1) + '%',
      passed:cost <= size && falseAlarms * 2 <= negatives.length,
      detail:'漏报 ' + missed + ' 件，误报 ' + falseAlarms + ' 件。异常分数 [' + positives.join(', ') + ']，正常分数 [' + negatives.join(', ') + ']。',
    };
  });
  const pooled = rows.find(row => row.id === 'pooled');
  const separate = rows.filter(row => row.id === 'group-a' || row.id === 'group-b');
  const pooledMasksFailure = pooled.passed && separate.some(row => !row.passed);
  return {
    rows,
    conclusion:pooledMasksFailure
      ? '甲乙合计通过，但其中一组未通过。同一阈值的合计指标会掩盖分组失效。'
      : '对照漏报代价和误报率。降低阈值可能减少漏报，同时增加正常品被拦截的比例。',
  };
}

const validators = {
  math:validateAllocation,
  cs:validateSearch,
  physics:validateSensor,
  data:validateDecision,
};

export function runValidation(subject, value) {
  if (!isValidationValue(subject, value)) throw new RangeError('验证参数超出允许范围');
  const { rows, conclusion } = validators[subject](validationSuites[subject].cases, value);
  return {
    rows,
    passed:rows.filter(row => row.passed).length,
    total:rows.length,
    conclusion,
  };
}
