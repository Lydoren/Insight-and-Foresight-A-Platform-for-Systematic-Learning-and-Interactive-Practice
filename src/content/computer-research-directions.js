import { computerLearningPaths } from './computer-learning-paths.js';

const directions = [
  {
    id: 'research-algorithms', icon: 'graph', shortName: '算法性能',
    outcome: '记录相同输入的正确性用例、逐轮配对计时和复跑命令。',
    prerequisite: ['设定基线与少量小规模样例', '#/learn/cs-research-methods/cs-research-methods-baseline'],
    experimentStep: 'probability',
    report: ['写查找性能报告', '#/learn/cs-research-methods/cs-research-methods-claims'],
  },
  {
    id: 'research-systems', icon: 'systems', shortName: '系统性能',
    outcome: '记录队列容量和服务上限，提交逐轮队长、交付量及丢弃量。',
    prerequisite: ['用守恒核对瓶颈队列', '#/learn/cs-network-performance/cs-network-performance-fifo-capacity'],
    experimentStep: 'networks',
    report: ['用系统读数写服务核查报告', '#/learn/cs-network-performance/cs-network-performance-service-audit'],
  },
  {
    id: 'research-graphics', icon: 'lab', shortName: '图形评估',
    outcome: '保存场景和采样规则，核对漏画、多画、重复覆盖与配对耗时。透视场景记录近面和裁剪结果。',
    prerequisite: ['给每个像素约定采样位置', '#/learn/cs-graphics-evaluation/cs-graphics-evaluation-sampling-contract'],
    experimentStep: 'graphics',
    report: ['组织可复跑的图形评估', '#/learn/cs-graphics-evaluation/cs-graphics-evaluation-reproducible-report'],
  },
  {
    id: 'research-software-reliability', icon: 'code', shortName: '软件可靠性',
    outcome: '保留边界用例、输入日志和首次偏离的事件位置。',
    prerequisite: ['设计截止时间边界用例', '#/learn/cs-engineering/testing-boundaries'],
    experimentStep: 'development',
    report: ['写可复做的失败记录', '#/learn/cs-engineering/testing-reproduction'],
  },
  {
    id: 'research-ai-data', icon: 'data', shortName: 'AI 与数据',
    outcome: '记录时间和站点划分、可评估样本量和分组误差。',
    prerequisite: ['学习交叉验证与分组边界', '#/learn/data-validation/validation-folds'],
    experimentStep: 'discrete',
    report: ['复核新站点的等待时间预测并导出报告', '#/open-assignments/station-audit'],
  },
  {
    id: 'research-hci', icon: 'research', shortName: '交互与可用性',
    outcome: '保留匿名任务记录、键盘与状态反馈核对表，报告配对复测的差值和失败。',
    prerequisite: ['定义可观察的任务与完成条件', '#/learn/cs-hci-evaluation/cs-hci-evaluation-task-observation'],
    experimentStep: 'research',
    report: ['组织配对复测并写报告', '#/learn/cs-hci-evaluation/cs-hci-evaluation-paired-retest'],
  },
];

export const computerResearchDirections = directions.map(({ experimentStep, prerequisite, report, ...direction }) => {
  const path = computerLearningPaths.find(({ id }) => id === direction.id);
  const experiment = path.steps.find(({ id }) => id === experimentStep).action;
  const actions = [
    ['prerequisite', '学先修', ...prerequisite],
    ['experiment', '做实验', ...experiment],
    ['report', '写报告', ...report],
  ].map(([id, caption, label, href]) => ({ id, caption, label, href }));
  return { ...direction, path, actions };
});
