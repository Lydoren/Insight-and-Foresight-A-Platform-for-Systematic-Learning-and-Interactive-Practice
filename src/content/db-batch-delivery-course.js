const question = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint });
const material = (label, href) => ({ label, href });
const experiment = '#/experiments/batchSavepoint/from/n-cs-db-batch-delivery-savepoint';
const project = '#/computer-studio/project/batch';

export const dbBatchDeliveryCourse = {
  id: 'cs-db-batch-delivery', subject: 'cs', level: '进阶', title: '用保存点验收批次事务',
  summary: '把条件扣减和唯一回执放进同一事务，比较局部回滚、整批回滚和读者可见性。',
  focus: '复算每笔写入的前后状态，记录外层提交边界，再用两连接 SQLite 验收。',
  outcome: '交付批次输入、逐笔执行理由、最终库存与回执、可复跑的 SQLite 验收结果。',
  materials: [
    { title: 'SQLite · 保存点与嵌套回滚', url: 'https://www.sqlite.org/lang_savepoint.html' },
    { title: 'SQLite · 约束冲突和默认 ABORT', url: 'https://www.sqlite.org/lang_conflict.html' },
    { title: 'SQLite · 受影响行数 changes()', url: 'https://www.sqlite.org/lang_corefunc.html#changes' },
    { title: 'SQLite · 连接隔离与 WAL 快照', url: 'https://www.sqlite.org/isolation.html' },
  ],
  chapters: [
    {
      slug: 'guarded-write', title: '用条件写入守住库存和回执',
      prerequisites: ['k-database-integrity', 'k-database-transaction', 'a-cs-database-transfer'],
      body: [
        '把库存余额和回执分成两张表。库存数量用整数表示并要求非负，回执使用唯一请求编号与正整数数量。扣减条件写进 UPDATE，只有受影响行数为一，才继续写回执。这样判断与修改使用同一次数据库写入的条件。',
        '一笔操作有两条写语句。即使回执的 UNIQUE 冲突导致 INSERT 失败，SQLite 默认 ABORT 只撤销出错语句的效果，之前的 UPDATE 留在当前事务中。业务规则还要求库存扣减和回执作为整体处理。',
      ],
      formula: 'UPDATE stock SET remaining = remaining - ? WHERE slot = 1 AND remaining >= ?。两个参数都绑定领用数量，用 changes() 核对受影响行数。',
      scenario: '库存初始 5 件，依次请求 A 取 3 件、A 取 1 件、C 取 1 件。每笔先扣减，再写唯一编号的回执。',
      steps: [
        '第一笔 A3 的条件成立，库存从 5 到 2。回执编号 A 首次出现，插入成功。',
        '第二笔 A1 的条件也成立，库存暂从 2 到 1。它写回执时违反编号唯一性，期待 ABORT 的这条 INSERT 自己撤回。',
        '若直接处理 C1 并提交，库存与两条成功回执不再对应。需要让第二笔临时扣减回到 2，再处理后续请求。',
      ],
      mistake: '捕获重复回执错误后直接继续，忽略同一笔先前的扣减仍在事务内。',
      transfer: '固定库存 2，先执行一个取 3 件的请求。写下受影响行数与是否应尝试插入回执，随后复核取 2 件的边界。',
      materials: [material('复习约束与记录完整性', '#/learn/cs-database/database-integrity')],
      questions: [
        question('在库存为 2 时申请 3 件，条件 UPDATE 影响零行。下一步怎样处理？',
          ['仍然写成功回执','记录本笔未获得库存','把库存更新为 −1','提交另一份相同编号回执'], 1,
          '条件更新没有取到库存，该笔无法产生成功回执。', '看该语句影响的行数。'),
        question('已扣库存，下一条 INSERT 因唯一键失败且采用 SQLite 默认 ABORT。之前那条扣减当前怎样？',
          ['已经自动撤销','一定跨连接可见','仍留在当前事务，需处理整个业务动作','变成自动重试'], 2,
          '默认 ABORT 撤销当前失败语句，先前成功完成的语句仍在事务里。', '分别追踪两条写语句。'),
      ],
    },
    {
      slug: 'savepoint', title: '用保存点撤回一笔',
      prerequisites: ['n-cs-db-batch-delivery-guarded-write'],
      simulation: 'batchSavepoint',
      body: [
        '在显式 BEGIN 与最终 COMMIT 之间，每笔请求建立一个 SAVEPOINT。成功就 RELEASE。遇到业务拒绝或回执唯一冲突，在保留通过项的策略下执行 ROLLBACK TO，再 RELEASE，之后允许尝试下一笔。ROLLBACK TO 执行后，目标保存点仍在栈中。',
        '整批成功才提交的策略在首笔失败时执行外层 ROLLBACK。已经释放的内层保存点属于外层事务，回滚外层也会撤销这些变化。不要把可处理的约束失败扩展为吞掉连接、写盘或其他未知错误。',
      ],
      formula: '显式 BEGIN → 本笔 SAVEPOINT → 扣减和回执。成功 RELEASE；失败 ROLLBACK TO 后 RELEASE，或回滚外层。',
      scenario: '从库存 5 开始，依次处理 A3、A1、C1。只改变失败时采用的策略，用同一 SQLite 输入复算最后结果。',
      steps: [
        'A3 成功并释放保存点，外层事务仍打开，当前连接读到库存 2。',
        'A1 暂扣到 1 后出现回执冲突。保留通过项时回到该笔保存点恢复库存 2，再释放该点。C1 成功，外层提交后余额 1，回执 A3 和 C1。',
        '要求整批成功时于 A1 失败后回滚外层，先前 A3 也撤销，C1 未执行。最终余额 5，回执列表为空。',
      ],
      mistake: '把内层 RELEASE 视作外层提交，或在 ROLLBACK TO 之后忘记释放已经处理的保存点。',
      transfer: '把 C1 改为 C3 后复算两种策略。对第一次通过、第二次重复、第三次库存不足分别写明动作。',
      materials: [material('逐笔运行 SQLite 保存点实验', experiment)],
      questions: [
        question('保留通过项时，A1 失败并 ROLLBACK TO 自己的保存点，C1 尚未执行。这一刻库存是多少？',
          ['0','1','2','5'], 2, '回到 A1 之前，仍保留 A3，因此余额 2。', '以该笔保存点为回退位置。'),
        question('显式 BEGIN 内第一笔已 RELEASE，第二笔失败后外层 ROLLBACK。第一笔怎样？',
          ['永久保留','只保留回执','只保留扣减','扣减和回执一起撤销'], 3,
          '先前 RELEASE 的内层变化仍属于尚未提交的外层事务。', '找出数据库对外完成的提交。'),
      ],
    },
    {
      slug: 'reader-visibility', title: '两个连接读到什么',
      prerequisites: ['n-cs-db-batch-delivery-savepoint', 'n-cs-db-internals-read-snapshots', 'n-cs-db-internals-wal-and-recovery'],
      body: [
        '实验的单连接可以读到本连接尚未提交的修改。要验证别人看到什么，用两个独立连接打开同一个 SQLite 文件。项目启用 WAL，写者在显式外层事务内运行保存点，读者在第一次 SELECT 建立自己的读快照。',
        '内层 RELEASE 后，写者能读到当前事务中的变化。另一连接仍读已提交快照。写者 COMMIT 后，一个已建立的 WAL 读事务还会读旧值。结束旧读事务再发出查询，读者才能比较新快照。记录连接、事务阶段与第一条读语句，而不是依靠等待时长推断。',
      ],
      formula: '默认连接隔离下核对三次读：RELEASE 后外部读、写者 COMMIT 后旧快照、读者重开快照。',
      scenario: '同一 SQLite 文件在 WAL 模式下开始于库存 5。写者执行 A3 并释放该笔保存点，等待执行外层 COMMIT。读者已经执行过 SELECT。',
      steps: [
        '写者从自己的未提交状态读取库存 2，读者若已建立读事务，此时还是 5。',
        '写者提交后，保留原读事务，再查询仍是 5。记录这两次观察采用同一读快照。',
        '结束读事务，再查询读到 2。项目的完整批次保留 A3 和 C1 时，老读者三次都读 5，写者提交前暂存 1，重开后的新读者读到库存 1 和两条回执。',
      ],
      mistake: '只用写连接自读后就宣称提交完成，或把 WAL 下老快照的行为泛化到另一个数据库模式。',
      transfer: '从同一份数据库起步，在写者最终回滚时重复三次读，分别记录两条连接的观察。',
      materials: [
        material('对照旧事务和重新读取', '#/experiments/transactionReplay/from/n-cs-db-internals-read-snapshots'),
        material('打开两连接 SQLite 验收项目', project),
      ],
      questions: [
        question('在教学项目的 WAL 模式下，写者提交后，先前已经读过一次的旧读事务看到什么？',
          ['一定看到新库存','仍看到旧快照','立即报唯一键冲突','永远只能返回空表'], 1,
          '老读事务沿用已经建立的快照，结束并重新查询可对照新版本。', '确认读事务有没有结束。'),
        question('如何让同一个读连接看到新快照？',
          ['仅增加等待时间','重新执行 RELEASE','结束旧读事务，再发起查询','重复扣减一件'], 2,
          '在新读事务里第一次读取会建立更新后的视图。', '比较连接和事务是两个不同对象。'),
      ],
    },
    {
      slug: 'batch-proof', title: '复算库存守恒和批次报告',
      prerequisites: ['n-cs-db-batch-delivery-reader-visibility', 'k-testing-reproduction', 'n-cs-api-delivery-verification'],
      body: [
        '把提交后的最终库存、成功回执、处理顺序、拒绝原因和未执行的记录放进报告。先从回执数量独立复算最后余额，再用导出的 SQLite 数据库或 Node 验收复现。保存初值和采用的策略，另一位学习者才能使用相同输入核对。',
        '从同样的 5 件库存跑两种策略，再覆盖刚好扣完、库存不足、重复编号和首笔失败触发整批回退。批次结束后的真实读者应核对余额与回执。浏览器中的单连接展示语句结果，离线两连接验收补充读事务的外部证据。',
      ],
      formula: '无补货批次：最终库存 + 已提交回执数量之和 = 初始库存。逐条核对回执编号及请求顺序。',
      scenario: '交付 A3、A1、C1 的批次验收报告。两种处理策略使用相同输入，报告指定观察位置和最后的可见状态。',
      steps: [
        '保留通过项时余额 1，回执 A3、C1，复算 1+3+1=5。报告 A1 的暂扣是局部回滚，后续 C1 有实际语句。',
        '整批回滚时余额 5，回执为空，报告第二笔导致回退、第三笔未执行。只检查最后余额会遗漏回执内容以及后续请求是否曾执行。',
        '下载本机 SQLite 项目，运行 npm start 复现报告，运行 npm test 进行验收。记录读者在 RELEASE 后、COMMIT 后的旧快照以及重开后的余额和回执。',
      ],
      mistake: '只按界面的成功提示验收，省略独立读连接、最终余额或成功回执的数量与顺序。',
      transfer: '把列表换成四笔并带有一笔数量不足。预先填写两种策略的余额、成功回执和每笔执行状态，再把输入交给同伴。',
      materials: [material('打开库存批次验收项目', project)],
      questions: [
        question('库存初始 5，最终已提交 A3 和 C1。余额应是多少？', ['0','1','2','5'], 1,
          '从初值减去已提交数量 3+1，余额为 1。', '局部回滚的扣减不属于已提交数量。'),
        question('整批在第二笔失败后回滚，报告应怎样标记第三笔？', ['已提交','库存不足','未执行','只完成扣减'], 2,
          '此策略在首个失败处结束批次，第三笔没有执行。', '区分失败的操作和未开始的操作。'),
      ],
    },
  ],
};
