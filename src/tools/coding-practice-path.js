import { readCodingCompletion } from './coding-workspace.js';

export const studyServicePractice = {
  title: '搭建学习记录服务',
  project: '#/computer-studio/project/service',
  steps: [
    { id: 'study-service-query', label: '实现记录搜索', skill: '筛选列表与计算合计' },
    { id: 'study-service-retry', label: '处理重复提交', skill: '请求校验与幂等重试' },
    { id: 'study-service-release', label: '验证发布结果', skill: '核对目标版本与检查记录' },
  ],
};

export function studyServicePracticeProgress(currentId) {
  const steps = studyServicePractice.steps.map((step, index) => ({
    ...step,
    number: index + 1,
    href: '#/code/'+step.id,
    passed: readCodingCompletion(step.id).length > 0,
  }));
  const index = steps.findIndex(step => step.id === currentId);
  return {
    steps,
    count: steps.filter(step => step.passed).length,
    current: steps[index],
    next: steps.find((step, stepIndex) => stepIndex > index && !step.passed),
  };
}
