import { check, example, links, starters } from './coding-exercise-definition.js';

const row = (channel, issuedAt, prediction, labelAt = null, actual = null) => ({ channel, issuedAt, prediction, labelAt, actual });
const input = (asOf, minLabels, limit, ...rows) => ({ asOf, minLabels, limit, rows });
const summary = (channel, issued, labeled, pending, absError, decision) => ({ channel, issued, labeled, pending, absError, decision });
const groups = (web, mail) => [summary('web', ...web), summary('mail', ...mail)];

export const delayedLabelMonitor = {
  id: 'delayed-label-monitor',
  title: '核对延迟标签与分组误差',
  level: 'research',
  summary: '按指定观测时刻重放工单监测，分别核对网页和邮件的标签分母及误差阈值。',
  task: '实现一个上线监测汇总函数。运营同伴会用同一份工单日志回到过去某时刻，核对当时哪些标签已到、哪些组应继续观察。',
  input: '输入对象含整数 asOf（观测分钟）、minLabels（最少已到数）、limit（每组平均绝对误差阈值）及 rows。每条记录含 channel、issuedAt、prediction、labelAt、actual。channel 为 web 或 mail，时间与耗时均为非负整数。没有实际值时 labelAt 和 actual 都是 null。',
  output: '返回数组，先 web 后 mail。每项包含 channel、issued、labeled、pending、absError、decision。absError 是已到标签的绝对误差和。decision 为 await-labels、review 或 keep-watch。',
  constraints: [
    '给定 0 至 100 条记录，minLabels 至少为 1；时间和数值不超过 10,000。记录顺序可以任意。',
    'issuedAt 大于 asOf 的行完全排除。labelAt 为 null 或晚于 asOf 的有效发出记录计为待到；等于 asOf 计为已到。已给出的标签时刻不早于预测发出。',
    'labeled 小于 minLabels 返回 await-labels；否则 absError 严格大于 limit×labeled 时返回 review；其余返回 keep-watch。',
    '没有记录的渠道也返回一项，issued、labeled、pending、absError 均为 0，只等待标签。',
  ],
  pseudocode: [
    '初始化两个渠道都为零。跳过还未发出的预测，对其余按渠道累加 issued。',
    '只给已到标签累计 labeled 和 |actual−prediction|。用 issued−labeled 得到 pending。',
    '优先判断已到数是否足够，再交叉相乘比较阈值。按固定渠道顺序返回。',
  ],
  hints: [
    'labelAt=0 可以是有效时刻；只在 null、晚于观测时刻时视为待到。',
    '绝对误差要逐条取绝对值再相加，正负偏差不会互相抵消。先判分母，避免用零作除数。',
  ],
  links: links('data-model-monitoring','data-model-monitoring-slice-evidence','n-data-model-monitoring-slice-evidence', {
    lab: '#/experiments/residualMonitor/from/n-data-model-monitoring-slice-evidence',
  }),
  starters: starters('const { asOf, minLabels, limit, rows } = input;',
    'as_of, min_labels, limit, rows = (input[k] for k in ("asOf", "minLabels", "limit", "rows"))'),
  cases: [
    example('截止边界、待到标签和阈值恰好相等',
      input(10, 2, 4, row('web',1,10,8,12), row('mail',2,10,9,19), row('web',3,10,10,4),
        row('web',4,10,12,21), row('mail',5,9), row('web',11,7,12,4)),
      groups([3,2,1,8,'keep-watch'], [2,1,1,9,'await-labels'])),
    example('正负误差都计入，超阈值进入复查',
      input(8, 2, 3, row('mail',1,8,4,12), row('mail',2,8,8,4)),
      groups([0,0,0,0,'await-labels'], [2,2,0,8,'review'])),
    check('没有发出工单', input(0,1,0,row('web',1,9,2,8)),
      groups([0,0,0,0,'await-labels'], [0,0,0,0,'await-labels'])),
    check('分钟 0 的实际值可用', input(0,1,1,row('mail',0,2,0,3)),
      groups([0,0,0,0,'await-labels'], [1,1,0,1,'keep-watch'])),
    check('未到记录不度量，任何顺序都可读',
      input(5,1,2,row('web',5,10),row('web',1,0,5,3),row('mail',2,1,6,10)),
      groups([2,1,1,3,'review'], [1,0,1,0,'await-labels'])),
    check('允许阈值为零和记录完全匹配',
      input(5,2,0,row('mail',2,3,5,3),row('mail',0,0,0,0),row('web',1,3,5,3)),
      groups([1,1,0,0,'await-labels'], [2,2,0,0,'keep-watch'])),
  ],
};
