import { check, example, links, withNativeStarters } from './coding-exercise-definition.js';

const serviceId = 'cs-api-delivery';
const serviceLinks = section => links(serviceId, serviceId+'-'+section, 'n-'+serviceId+'-'+section);
const record = (task, minutes) => ({ task, minutes });
const request = (key, task, minutes) => ({ key, task, minutes });
const saved = (id, task, minutes) => ({ id, task, minutes });
const response = (status, id = null) => ({ status, id });
const observation = (version, name, status) => ({ version, name, status });
const expectation = (name, status) => ({ name, status });
const audit = (missing, failed) => ({ ready: !missing.length && !failed.length, missing, failed });

const entries = [record('重读 C++ & 位运算', 35), record('Read JS', 40),
  record('复习二分查找', 15), record('Read CSS', 25)];
const standardChecks = [expectation('list', 200), expectation('create', 201), expectation('invalid', 400)];

export const studyServiceCodingExercises = [
  {
    id: 'study-service-query',
    title: '为学习记录服务实现搜索',
    level: 'algorithms',
    summary: '按任务名筛选学习记录，保留原有顺序并重新累计分钟。',
    task: '学习记录服务收到 GET /api/records?q=查询词。实现查询背后的纯函数，让前端可以展示匹配记录和合计时长。',
    input: '对象含字符串 query 及数组 records。每条记录含 task（任务名字符串）和 minutes（已验证的分钟数）。',
    output: '返回 {records, totalMinutes}。records 保留匹配任务的原字段和顺序，totalMinutes 只累计这些匹配记录。',
    constraints: [
      '移除 query 两端的半角空格。结果为空时返回所有记录，否则做子串匹配。',
      '匹配时只将英文字母 A–Z 转为 a–z，其他字符逐字匹配。加号、点号和空格都按普通字符处理。',
      '记录有 0 至 30 条，每条分钟数为 1 至 1440 的整数。任务名和查询词各不超过 120 个字，允许重复记录。',
    ],
    pseudocode: [
      '清理查询词并转换英文字母。设置空结果列表和初始合计 0。',
      '遍历记录。查询词为空，或任务名的对应子串匹配时，将原记录放进结果并累加分钟。',
    ],
    hints: [
      '不要用全字匹配或正则表达式。搜索 C++ 应匹配任务名中的字面量 C++。',
      '匹配时转换大小写即可，响应里的任务名保持原样。找不到时仍有 {records: [], totalMinutes: 0}。',
    ],
    links: serviceLinks('contract'),
    starters: withNativeStarters('study-service-query',
      'const { records, query } = input;', 'records, query = input["records"], input["query"]'),
    cases: [
      example('大小写与两端空格', { records: entries, query: ' read ' }, { records: [entries[1], entries[3]], totalMinutes: 65 }),
      example('加号按原样匹配', { records: entries, query: 'C++ &' }, { records: [entries[0]], totalMinutes: 35 }),
      check('无匹配结果', { records: entries, query: '内存' }, { records: [], totalMinutes: 0 }),
      check('空白查询保留所有记录', { records: entries, query: ' ' }, { records: entries, totalMinutes: 115 }),
      check('重复记录独立累计', { records: [entries[2], entries[2]], query: '二分' },
        { records: [entries[2], entries[2]], totalMinutes: 30 }),
      check('没有记录的空查询', { records: [], query: '' }, { records: [], totalMinutes: 0 }),
    ],
  },
  {
    id: 'study-service-retry',
    title: '让重复请求只保存一条记录',
    level: 'systems',
    summary: '用请求键识别重试，分别处理新建、重放、校验失败和键冲突。',
    task: '用户提交学习记录后遇到断网，恢复时会重发同一个 POST。为服务实现一批请求的处理逻辑，避免重复发放编号或悄悄覆盖第一次提交。',
    input: '对象含 requests，按到达顺序列出 {key, task, minutes}。key 是调用方保存的请求标识。',
    output: '返回 {responses, records}。每项响应为 {status, id}，records 含 {id, task, minutes}，最新创建的记录排在前面。',
    constraints: [
      '有 0 至 30 次请求。key 始终非空，区分大小写，最多 30 个字符。原始 task 至多 160 个字符，minutes 是安全整数。',
      '先移除 task 两端的半角空格。清理后空标题、长度超过 120 字或分钟数不在 1 至 1440 之间，返回 400 和 id:null，不占用 key。',
      '合法内容的新键返回 201，按首次成功创建顺序从 1 分配编号。同一键且清理后的内容相同返回 200 和原编号。合法内容不同时返回 409 和 id:null。',
      '每次请求都产生一个响应。只有 201 产生新记录。任务名大小写有区别，与搜索题不同。',
    ],
    pseudocode: [
      '建立请求键到成功记录的查找表。按输入顺序规范并检查内容。',
      '合法且新键就分配编号，登记原记录。已用键则比较原字段，并返回相应状态。',
      '以响应的到达顺序和记录的创建倒序组装结果。',
    ],
    hints: [
      '将无效内容放在查表前检查。先无效后合法的同键请求仍然能创建。',
      '列表可以先按创建顺序保存，最后再逆序返回。创建相同任务可以使用不同键。',
    ],
    links: serviceLinks('retries'),
    starters: withNativeStarters('study-service-retry', 'const { requests } = input;', 'requests = input["requests"]'),
    cases: [
      example('断网重发保留原记录', { requests: [request('r1', '读代码', 25), request('r1', ' 读代码 ', 25)] },
        { responses: [response(201, 1), response(200, 1)], records: [saved(1, '读代码', 25)] }),
      example('键冲突后仍能重放原请求', { requests: [request('r1', 'Read', 5), request('r1', 'read', 5), request('r1', 'Read', 5)] },
        { responses: [response(201, 1), response(409), response(200, 1)], records: [saved(1, 'Read', 5)] }),
      check('失败的校验不消耗编号或键', { requests: [request('r1', ' ', 20), request('r1', '练习', 1440), request('r1', '练习', 0)] },
        { responses: [response(400), response(201, 1), response(400)], records: [saved(1, '练习', 1440)] }),
      check('不同键可以创建相同内容，重放不改变记录顺序', { requests: [request('x', '练习', 8), request('y', '练习', 8), request('x', '练习', 8)] },
        { responses: [response(201, 1), response(201, 2), response(200, 1)], records: [saved(2, '练习', 8), saved(1, '练习', 8)] }),
      check('过长标题与超过上限的分钟数均拒绝', { requests: [request('x', 'a'.repeat(121), 1), request('y', '练习', 1441)] },
        { responses: [response(400), response(400)], records: [] }),
      check('没有写请求', { requests: [] }, { responses: [], records: [] }),
    ],
  },
  {
    id: 'study-service-release',
    title: '用冒烟检查判定发布能否通过',
    level: 'systems',
    summary: '验证目标版本的状态码，逐项列出缺失证据和观察到的失败。',
    task: '新旧服务实例可能同时返回响应。给学习记录服务添一个验收函数，读入预先约定的冒烟检查和实测日志，告诉同伴哪一项还不能作为发布凭据。',
    input: '对象含目标 version、预期清单 checks（各项含 name 和 status）和实测 observations（各项含 version、name 和 status）。',
    output: '返回 {ready, missing, failed}。missing、failed 各按 checks 顺序给出检查名称。两组均为空时 ready 为 true。',
    constraints: [
      '清单含 1 至 12 个不同检查名称，最多有 40 条实测记录。状态码是 100 至 599 的整数。名称和版本各含 1 至 40 个字符。',
      '仅使用 version 与目标相等且已登记 name 的实测记录。某项没有任何记录时归入 missing，有一次状态不同就归入 failed。',
      '同一项可以测多次。后一次成功无法抹去早先的失败，旧版本的记录也无法填补目标版本的缺失。',
    ],
    pseudocode: [
      '逐项读取预期，筛出目标版本和同名检查的实测记录。',
      '没有实测记录就登记缺失，有不同状态就登记失败。最后检查两个结果列表是否都为空。',
    ],
    hints: [
      '400 可以是有效结果，例如提交空标题应被拒绝。按预期码逐项比较。',
      '只保留最后一条记录会丢失间歇故障。以清单顺序生成输出，避免日志先后改变报告。',
    ],
    links: serviceLinks('release'),
    starters: withNativeStarters('study-service-release', 'const { version, checks, observations } = input;',
      'version, checks, observations = input["version"], input["checks"], input["observations"]'),
    cases: [
      example('三个关键动作达到预期', { version: 'v2', checks: standardChecks,
        observations: [observation('v2', 'invalid', 400), observation('v2', 'list', 200), observation('v2', 'create', 201)] }, audit([], [])),
      example('忽略旧版本并报告目标失败', { version: 'v2', checks: standardChecks,
        observations: [observation('v1', 'list', 200), observation('v2', 'create', 500), observation('v2', 'invalid', 400)] },
      audit(['list'], ['create'])),
      check('后来成功也保留先前失败', { version: 'v2', checks: standardChecks.slice(0, 1),
        observations: [observation('v2', 'list', 503), observation('v2', 'list', 200)] }, audit([], ['list'])),
      check('报告顺序跟随预期清单', { version: 'v2', checks: standardChecks,
        observations: [observation('v2', 'invalid', 200), observation('v2', 'create', 500), observation('v2', 'hidden', 400)] },
      audit(['list'], ['create', 'invalid'])),
      check('发布日志为空', { version: 'v3', checks: standardChecks, observations: [] }, audit(['list', 'create', 'invalid'], [])),
    ],
  },
];
