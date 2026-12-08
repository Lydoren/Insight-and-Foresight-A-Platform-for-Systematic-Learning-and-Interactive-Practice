import { check, example, links, starters } from './coding-exercise-definition.js';

const header = 'id\ttopic\tminutes';
const input = (...rows) => ({ text: rows.join('\n') });
const report = (records = [], errors = [], totalMinutes = 0) => ({
  records: records.map(([id, topic, minutes]) => ({ id, topic, minutes })),
  errors: errors.map(([line, reason]) => ({ line, reason })),
  totalMinutes,
});

export const importStudyTsv = {
  id: 'import-study-tsv',
  title: '把学习表格整理成有效记录',
  level: 'foundation',
  summary: '读入一段制表文本，保留课题编号、主题和数字用时，并指出需要修正的原文行。',
  task: '给学习看板编写一个导入检查函数。收到表格后，提取有效的学习记录，保留需要修改的行号和原因，让用户能修正后重新导入。',
  input: 'input.text 是已经读成字符串的文件内容。第 1 行应依次为 id、topic、minutes，中间各一个制表符。后面每行是一段学习记录，编号可以对应同一课题的多个学习段。',
  output: '返回对象 {records, errors, totalMinutes}。records 中每项为 {id, topic, minutes}，errors 中每项为 {line, reason}，totalMinutes 为有效用时之和。两张列表各沿用原文顺序。',
  constraints: [
    '至多 40 个数据行，文本至多 4000 个 UTF-8 字节。换行支持 LF 和 CRLF。若首字符是 UTF-8 的 BOM 标记字符，先去掉该字符。',
    '首行表头需要与约定完全相同。空文本或表头不匹配时，返回 line 为 1、reason 为 header 的一条错误，有效记录为空，总用时为 0。',
    '数据行若仅含普通空格或为空，跳过。每条其他行用一个制表符作为分隔符。列数必须恰为 3，再去掉各列两端的普通空格（U+0020）。',
    'id 需为 1 到 4 位 ASCII 数字并保留为文本。topic 需为非空文本，内部空格和逗号照常保留。',
    'minutes 需为可选的减号再加 1 到 6 位 ASCII 数字，并转换为数值。允许范围为 0 到 1440（含两端）。',
    '每行只记录首先失败的一项，原因顺序为 columns（列数）、id（编号）、topic（主题）、minutes（分钟写法）、range（分钟范围）。行号从 1 数起，空行也占一个位置。',
  ],
  pseudocode: [
    '先处理文件开头的标记与换行，用首行核对表头。',
    '从第 2 行按原文顺序检查。先计数，再验证并转换三个字段。',
    '合格时保存记录并增加总用时。有问题时只添加该行的行号与第一个失败原因。',
  ],
  hints: [
    '先试一条合格记录，再加入一条错误和一个空行。使用数组位置加一作为原文行号。',
    '识别分钟整数写法时逐字符核对 0 到 9，然后再转换。这样空字符串、3.0 或 1e2 不会混入报表。',
  ],
  links: links('cs-first-records', 'cs-first-records-report-accepted', 'n-cs-first-records-report-accepted', {
    lab: '#/experiments/studyMinutes/from/n-cs-first-records-report-accepted',
  }),
  starters: starters('const { text } = input;', 'text = input["text"]'),
  cases: [
    example('样例中两条有效记录和两处待修改的行',
      input(header, '0012\t图像,入门\t0', '', '0018\t复习\t10min', '0021\t编程\t1441', '0030\t文件与路径\t15', ''),
      report([['0012','图像,入门',0],['0030','文件与路径',15]], [[4,'minutes'],[5,'range']], 15)),
    example('保留课题编号，接受 Windows 换行和零起始编号',
      { text: '\uFEFF' + [header, ' 0007 \t 复习 计划 \t 0012 ', '   ', '0007\t图形\t1440', ''].join('\r\n') },
      report([['0007','复习 计划',12],['0007','图形',1440]], [], 1452)),
    check('只有有效表头时结果为空', input(header), report()),
    check('空文件文本缺少约定表头', input(''), report([], [[1,'header']])),
    check('表头列名顺序有误时暂停导入',
      input('id\tminutes\ttopic', '7\t5\t预习'), report([], [[1,'header']])),
    check('保留空列与行号，并报告第一个坏字段',
      input(header, '\t\t', '6\t \t10', '7\t图形,内容\t', '9\t只有两列', '10\t多\t1\t字段', '    '),
      report([], [[2,'id'],[3,'topic'],[4,'minutes'],[5,'columns'],[6,'columns']])),
    check('分钟格式、范围与确认后的零值分别报告',
      input(header, '1\t科学\t1e2', '2\t图形\t-1', '3\t语文\t+2', '四\t数学\t5', '5\t美术\t3.0', '6\t复习\t0'),
      report([['6','复习',0]], [[2,'minutes'],[3,'range'],[4,'minutes'],[5,'id'],[6,'minutes']])),
  ],
};
