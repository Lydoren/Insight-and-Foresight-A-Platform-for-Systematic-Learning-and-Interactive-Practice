export const workflowStages=[
 {id:'requirements',title:'明确需求',fields:[['goal','任务目标'],['constraints','输入、输出与约束']]},
 {id:'design',title:'设计方案',fields:[['method','方案与推导'],['baseline','对照方案']]},
 {id:'execution',title:'执行与记录',fields:[['procedure','关键操作'],['evidence','结果或作品位置']]},
 {id:'verification',title:'检查结果',fields:[]},
 {id:'delivery',title:'总结与交付',fields:[['conclusion','结论与交付内容'],['limits','限制与下一步']]},
];
export const projectBriefs={
 survey:{deliverable:'一份能复核分母与缺失值处理的调查报告',materials:'本页提供 6 条原创教学记录，可导出 CSV。',criteria:['手算并核对有效记录均值','缺失值保留、排除或补充的依据明确','结论不超出教学样本的范围'],example:['有效时长为5、8、3、6、4小时','均值26÷5=5.2小时','从导出的记录独立重新计算']},
 'image-tool':{deliverable:'可批量计算尺寸的工具及边界测试记录',materials:'自备有使用权的横图、竖图和小图；先用1200×800像素作算例。',criteria:['900像素宽时等比高度为600','裁切与补边结果有明确区别','无输入与零尺寸有清楚反馈'],example:['1200×800等比缩放到900宽','高度600像素且不变形','比较输出宽高与比例1200/800']},
 schedule:{deliverable:'可行任务清单、枚举结果与时间扰动比较',materials:'教学任务 A:2小时/3分，B:3小时/5分，C:4小时/6分；预算5小时。',criteria:['所有方案满足5小时时间限制','枚举与手工方案一致','时长增加后重新验证可行性'],example:['预算5小时，三项任务各最多一次','A+B耗时5小时、收益8分','逐项核对可行组合与收益']},
 dashboard:{deliverable:'筛选一致、能独立核算的数据看板',materials:'自建至少6条原创记录，明确日期、分组与数值；保留一条缺失记录。',criteria:['总体与分组使用同一口径','空筛选有明确空状态','键盘与大字号下仍能完成筛选'],example:['筛选A组3条记录，数值2、4、6','计数3，均值4','核对表格、标题、图表三个区域']},
 model:{deliverable:'模型公式、留出数据误差及适用范围说明',materials:'教学数据 x=[0,1,2,3,4], y=[1,3,5,7,10]；最后一点留出。',criteria:['先写单位与范围','留出记录不参与拟合','异常残差有说明且保留原值'],example:['前4点拟合y=1+2x，x=4留出','预测9，实际10，残差1','独立代入与原始记录对照']},
 'learning-web':{deliverable:'可键盘作答的学习页与测试清单',materials:'自写3道题及独立解析，至少覆盖单选与数值输入。',criteria:['未选择时不能伪装提交成功','正确、错误、重试反馈一致','仅使用键盘能完成完整流程'],example:['题目2+3，输入5后检查','反馈正确且保留作答','再测试空输入、4、连续点击提交']},
 'p-motion-record':{deliverable:'位置表、速度计算和误差解释',materials:'教学模拟 t=[0,1,2,3]秒，x=[0,2,4,3]米；明确为模拟数据。',criteria:['区分路程与位移','平均速度保留方向','计时偏差的影响能重新计算'],example:['3秒内位置从0经4回到3米','位移3米、路程5米、平均速度1米/秒','逐段检查2、2、−1米的位移']},
 'p-measurement-design':{deliverable:'两种仪表参数下的测量方案与理论误差表',materials:'理想5V源、串联两个10kΩ电阻；对下端电阻并接100kΩ输入仪表。',criteria:['理想分压为2.5V','接表后读数约2.381V','输入电阻影响与分辨率分开解释'],example:['下端10kΩ并联100kΩ','等效9.091kΩ，分压约2.381V','检查5×9.091/(10+9.091)']},
 'd-experiment-comparison':{deliverable:'分组比较报告与不能推出的结论',materials:'原创教学分数 A=[60,70,80], B=[65,75,85]；不声称来自真实干预。',criteria:['预先定义比较指标','均值差与个体变化不混淆','明确样本小且没有随机因果证据'],example:['比较A、B平均分','70与75，差5分','独立求和除以3并说明局限']},
 'd-prediction-audit':{deliverable:'时间划分、基线对比与高峰误差报告',materials:'教学需求序列[10,12,11,15,14,18]；用前一日值预测后3天。',criteria:['预测时不使用未来信息','同一测试区间比较基线','分别报告平均和高峰误差'],example:['预测后3天为11、15、14','实际15、14、18；MAE为3','绝对误差4、1、4，均值3']},
};
export const noteKey=field=>'wf-'+field;
export function workflowValue(record,field){return typeof record?.notes?.[noteKey(field)]==='string'?record.notes[noteKey(field)]:'';}
export const verificationFields = [
  ['case', '输入与条件', '记录具体输入和边界条件'],
  ['expected', '预期结果', '在执行前写出期望'],
  ['actual', '实际结果', '记录实际观察或计算，附复核依据'],
];
export const verdictLabels = { pending: '待检查', pass: '符合预期', fail: '需要修正' };
const checkIndexes = [0, 1, 2];
const checkKey = (index, field) => 'test-' + index + '-' + field;

export function verificationRows(record) {
  return checkIndexes.map(index => {
    const fields = Object.fromEntries(verificationFields.map(([key]) => [key, workflowValue(record, checkKey(index, key))]));
    const verdict = workflowValue(record, checkKey(index, 'verdict'));
    const active = Boolean(verdict.trim()) || Object.values(fields).some(value => value.trim());
    const missing = verificationFields.filter(([key]) => !fields[key].trim()).map(([, label]) => label);
    const status = !active ? 'empty' : missing.length ? 'incomplete' : Object.hasOwn(verdictLabels, verdict) ? verdict : 'pending';
    return { ...fields, verdict, active, status, missing, number: index + 1 };
  });
}

export function updateProjectNotes(notes, entries) {
  const changes = Object.fromEntries(entries);
  for (const index of checkIndexes) {
    const verdict = checkKey(index, 'verdict');
    if (!['pass', 'fail'].includes(notes[noteKey(verdict)])) continue;
    const evidenceChanged = verificationFields.some(([key]) => {
      const field = checkKey(index, key);
      return Object.hasOwn(changes, field) && changes[field] !== (notes[noteKey(field)] ?? '');
    });
    if (evidenceChanged) changes[verdict] = '';
  }
  return { ...notes, ...Object.fromEntries(Object.entries(changes).map(([field, value]) => [noteKey(field), value])) };
}

export function evaluateProject(record={}){
 const stages=workflowStages.map(stage=>({id:stage.id,title:stage.title,complete:stage.fields.length>0&&stage.fields.every(([key])=>workflowValue(record,key).trim())}));
 const rows=verificationRows(record),active=rows.filter(row=>row.active);
 const testsComplete=active.length>0&&active.every(row=>row.status==='pass');
 stages[3].complete=testsComplete;
 const missing=stages.filter(stage=>!stage.complete).map(stage=>stage.title);
 return {stages,rows,active,testsComplete,complete:missing.length===0,missing,count:stages.filter(stage=>stage.complete).length};
}
const reportValue = value => value.trim() ? value : '尚未记录';

export function projectRecordText(project,record={}){
 const result=evaluateProject(record);let text='# '+project.title+'\n\n项目实践工作簿\n\n';
 text+='记录状态：'+(record.complete&&result.complete?'流程已完成':'进行中')+'。完整记录不等于作品已经通过专业审查。\n\n';
 text+='阶段进度 '+result.count+'/'+workflowStages.length+'\n\n'+result.stages.map(stage=>'- ['+(stage.complete?'x':' ')+'] '+stage.title).join('\n')+'\n\n';
 for(const stage of workflowStages){
  text+='## '+stage.title+'\n\n';
  for(const [key,label] of stage.fields)text+='### '+label+'\n\n'+reportValue(workflowValue(record,key))+'\n\n';
  if(stage.id==='requirements'&&workflowValue(record,'acceptance').trim())text+='### 自定验收标准\n\n'+workflowValue(record,'acceptance')+'\n\n';
  if(stage.id!=='verification')continue;
  if(!result.active.length)text+='尚未记录检查。\n\n';
  for(const row of result.active){
   const outcome=row.status==='incomplete'?'缺少'+row.missing.join('、'):verdictLabels[row.status];
   text+='### 检查 '+row.number+'\n\n输入/条件：'+reportValue(row.case)+'\n\n预期：'+reportValue(row.expected)+'\n\n实际：'+reportValue(row.actual)+'\n\n自查状态：'+outcome+'\n\n';
  }
 }
 if(workflowValue(record,'journal').trim())text+='## 项目笔记\n\n'+workflowValue(record,'journal')+'\n\n';
 const old=Object.entries(record.notes||{}).filter(([key,value])=>/^\d+$/.test(key)&&typeof value==='string'&&value.trim());
 if(old.length)text+='## 原阶段记录（保留）\n\n'+old.map(([key,value])=>'### '+(project.steps[Number(key)]||'阶段 '+key)+'\n\n'+value).join('\n\n')+'\n';
 return text;
}
