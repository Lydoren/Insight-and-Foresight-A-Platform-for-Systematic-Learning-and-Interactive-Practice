import { studyChallenges } from '../content/study-challenges.js';
export const studyKey = (study, step) => study.id + '/' + step.id;

export function checkStudyAnswer(step, value) {
  const text = String(value ?? '').normalize('NFKC').trim();
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return { valid:false, correct:false };
  const number = Number(text);
  const discrete=['个','次','条','字节'].includes(step.unit);
  return { valid:Number.isFinite(number), correct:Number.isFinite(number) && (!discrete||Number.isInteger(number)) && Math.abs(number-step.answer)<=1e-6*Math.max(1,Math.abs(step.answer)) };
}
export function studyProgress(study, records = {}) {
  return study.steps.filter(step => {
    const record = records[studyKey(study,step)];
    return record?.checked === true && checkStudyAnswer(step,record.answer).correct;
  }).length;
}
export function studyMarkdown(study, records = {}) {
  return '# '+study.title+'\n\n目标：'+study.goal+'\n\n'+study.steps.map(step=>{
    const record=records[studyKey(study,step)] || {};
    const checked=record.checked && checkStudyAnswer(step,record.answer).correct;
    return '## '+step.title+'\n\n检查题：'+step.check+'\n\n我的答案：'+(record.answer||'未填写')+' '+step.unit
      +'\n\n核对状态：'+(checked?'数值通过（不代表能力认证）':'尚未通过')+'\n\n我的解释：\n'+(record.reflection||'未记录')
      +'\n\n进一步尝试：'+step.challenge+'\n\n方法边界：'+step.boundary+'\n';
  }).join('\n')+'\n## 综合挑战记录\n\n任务：'+(studyChallenges[study.id]?.question||'')+'\n\n我的推导与验证：\n'+(records[study.id+'/capstone']?.reflection||'未记录')+'\n';
}
