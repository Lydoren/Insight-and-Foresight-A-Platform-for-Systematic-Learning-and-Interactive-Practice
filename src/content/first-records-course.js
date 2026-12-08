const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });

export const firstRecordsCourse = {
  id: 'cs-first-records', subject: 'cs', level: '入门', title: '从文本文件到第一份记录',
  summary: '找到并读取一份学习表格，按制表符提取字段，保存记录并指出待修复的原文行。',
  focus: '从打开文件开始，依次核对表头、字段和用时，最后在浏览器跑通第一份可信的报告。',
  outcome: '能把制表文本整理成可计算的记录，核对有效用时，并说出一行失败时该从哪里修起。',
  materials: [
    { file: 'assets/study-cli/first-records.tsv', label: '下载学习记录样例（TSV）' },
    { title: 'IANA · 制表符分隔文本说明', url: 'https://www.iana.org/assignments/media-types/text/tab-separated-values' },
    { title: 'MDN · JavaScript 字符串按指定分隔符拆开', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split' },
    { title: 'Python · 字符串的 split 方法', url: 'https://docs.python.org/3/library/stdtypes.html#str.split' },
  ],
  chapters: [
    {
      slug: 'open-tsv', title: '找到文件，确认实际读到了什么',
      prerequisites: ['n-cs-computer-use-editor', 'n-cs-computer-use-paths'],
      body: [
        '下载样例后用文本编辑器打开，查看完整文件名和所在目录。路径帮助程序找到文件，编码决定程序怎样把文件的字节读成文字。可以先在终端实验用文件清单和打开命令确认是哪份文件，再把同样的方法用到下载的制表文本上。',
        '能打开文件以后，请查看第一行。制表文本用键盘 Tab 对应的制表符隔开各列，换行分开每条记录。我们用 id、topic、minutes 表示课题编号、主题、分钟数。表头在第 1 行。只有表头时文件可读，而且目前统计得到零条记录。CSV 以逗号分列，带引号的字段还需要相应的读取规则。',
      ],
      formula: '完整路径确定要打开的文件。读取成功后，按约定检查首行和记录行数。',
      scenario: '同一目录里有 first-records.tsv 和 first-records.tsv.txt。打开其中一份后，内容只有一行表头。',
      steps: [
        '查看完整名称与路径。进入含空格的目录时，把一个完整路径用引号围住。',
        '用文本编辑器确认读到了约定的首行。把可读文件和空记录表分开说明。',
        '下载样例并打开，对照文件、表头和第二行分别代表什么。切勿编辑覆盖原样例。',
      ],
      simulation: 'terminalFiles',
      mistake: '看到文件管理器只显示「first-records.tsv」，便按这个名字随意读取另一个后缀的文件。',
      transfer: '另存一个仅有表头的文件，再改错一个表头列名。分别记录两次观察结果。',
      questions: [
        question('文件中只有正确的表头。现在能确定什么？', ['文件无法打开','没有有效表头','文件可读，记录数为零','有一条学习记录'], 2,
          '第一行是列名。记录从下一行开始，此时仍没有记录。', '分别数表头和数据行。'),
        question('实际收到 first-records.tsv.txt，要怎样先查清文件？', ['反复重试 first-records.tsv','显示完整文件名和所在目录','清空文字','把它当成电子表格计算'], 1,
          '完整文件名和目录共同确定要打开的文件。', '关注编辑器读取的是哪一个路径。'),
      ],
    },
    {
      slug: 'parse-columns', title: '把三列文本变成一条记录',
      prerequisites: ['n-cs-first-records-open-tsv', 'k-programming-variables'],
      body: [
        '读到的每列先是文本。JavaScript 可用 split("\\t") 按一个制表符拆开，Python 可以给 split 同样的分隔符。用了明确分隔符，两个连续制表符之间的空字段会保留下来。这能分清三列中的空格和多出或少掉一列。使用文件样例时，逗号出现在主题里仍属于该主题。',
        '先剥去字段两端的普通空格。示例编号 0012 是文字标识，保留前导零。分钟 0 在检查十进制整数写法后转换成数值，参与加法。UTF-8 实验可以演示一个文字如何对应多个字节。到这一节的代码练习时，浏览器已经取得字符串，接下来关心的是字符怎样分列。',
      ],
      formula: '原文三列 → 文本编号 id + 文本主题 topic + 数值 minutes。',
      code: [
        'const line = "0012\\t图像,入门\\t0";',
        'const [id, topic, minutesText] = line.split("\\t");',
        'const minutes = Number(minutesText);',
        'console.log({ id, topic, minutes });',
      ].join('\n'),
      scenario: '一行依次是「0012」「图像,入门」「0」，三栏之间各有一个制表符。',
      steps: [
        '按制表符拆开。得到三列，其中主题保留逗号。按逗号拆开会得到不同的字段。',
        '保留编号文字 0012。确认分钟字段的写法后转换成数值 0。',
        '把第二列换成空白，再做一次拆分。列数仍是三，但主题需要修补。',
      ],
      simulation: 'textBytes',
      mistake: '用空白通配规则拆行，忽略一个连续制表符形成的空列，导致字段位置变化。',
      transfer: '新增主题「复习 计划」。核对分列后主题内部的普通空格仍然可见。',
      questions: [
        question('课题编号 0012 应怎样保存在记录里？', ['作为整数 12','作为字符串 0012','改成分钟 12','删去编号'], 1,
          '示例的编号按文本保存，因此保留前导零。', '判断这个字段是否参与算术。'),
        question('一行有两个制表符，恰好相邻。中间发生了什么？', ['第二列是空文本','两个制表符合成一个','一定缺少最后一列','中间列是数值 0'], 0,
          '按显式分隔符拆分会保留两个制表符之间的空字段。', '查看分隔符左边、中间和右边。'),
      ],
    },
    {
      slug: 'report-accepted', title: '报告错误行，累计有效用时',
      prerequisites: ['n-cs-first-records-parse-columns', 'k-programming-control', 'k-programming-functions'],
      body: [
        '文件可读之后先核对表头，确认三列的名字和顺序。处理数据行时按原文从上到下检查，空行跳过，行号照原文计数。列数错误时先修制表符，分钟写法出错时换成十进制整数。合法的整数还有范围要求，课内规定每条为 0 到 1440 分钟。',
        '通过检查的行加入结果，有问题的行给出行号和第一处原因。合计从 0 开始，仅接收有效记录的数值分钟。把有效分钟交给累计实验可以逐步核对。修好一行后再运行同一份文本，比较错误数、保留的编号和新的总时长。',
      ],
      formula: '总用时 = 所有验证通过的分钟数之和。报告同时包含有效记录和错误行。',
      scenario: '第 1 行是表头。第 2 行用时 0，第 3 行为空白，第 4 行分钟写成 10min，第 5 行为 1441，第 6 行为 15。',
      steps: [
        '第 2 行的 0 可以加入结果，合计保持 0。空白的第 3 行没有记录，后面的行号保持原位。',
        '第 4 行需要修正整数写法，第 5 行需要将数值改到可用范围。保存两个行号和不同的原因。',
        '第 6 行增加 15，当前总用时为 15。将第 4 行改为 10 后再运行，有效记录增加一条，总用时变成 25。',
      ],
      simulation: 'studyMinutes',
      mistake: '把失败字段默认为 0，最终合计可能相同，但坏记录被误标为有效。',
      transfer: '试着导入仅有表头的文本，再导入第 2 行为合法 0 的文本。两次总用时相同，记录条数有差别。',
      materials: [
        { file: 'assets/study-cli/first-records.tsv', label: '用同一份样例核对行号' },
        { href: '#/code/import-study-tsv', label: '在浏览器编写学习表格检查程序' },
        { href: '#/learn/cs-cli-project/cs-cli-project-read-json', label: '下一步读取带类型的 JSON 记录' },
      ],
      questions: [
        question('第 4 行分钟是 10min，第 5 行为 1441。各要怎样修复？', ['都改文件名','先改第 4 行的写法，再检查第 5 行的允许范围','都删除前导零','把两行都按 0 记录'], 1,
          '10min 含有字母，1441 的十进制写法有效，但超出允许范围。', '把整数写法与数值范围分开看。'),
        question('程序处理时跳过第 3 行空白，再检查原文第 4 行。报告写哪个行号？', ['2','3','4','5'], 2,
          '报告使用原始文本中的行号，因此仍为 4。', '保留用户在编辑器看到的位置。'),
      ],
    },
  ],
};
