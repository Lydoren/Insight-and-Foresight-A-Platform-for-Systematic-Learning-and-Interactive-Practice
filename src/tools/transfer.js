export function numericAnswer(value) {
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const text=String(value).trim();if(!text||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(text))return null;
 const parsed=Number(text);return Number.isFinite(parsed)?parsed:null;
}
export function evaluateTransfer(task,record={}) {
 const scenes=task.scenes.map((scene,index)=>{const value=numericAnswer(record.values?.[index]);const tolerance=scene.figure==='validation'?0:Math.max(.005,Math.abs(scene.answer)*.0001);return {value,valid:value!==null,correct:value!==null&&Math.abs(value-scene.answer)<=tolerance,expected:scene.answer};});
 const modelCorrect=record.choice===task.choice;const explained=typeof record.explanation==='string'&&record.explanation.trim().length>0;
 const verified=scenes.every(scene=>scene.correct)&&modelCorrect;
 return {scenes,modelCorrect,explained,verified,complete:record.checked===true&&verified&&explained};
}
export function transferStatus(task,record) {
 if(!record)return 'new';return evaluateTransfer(task,record).complete?'done':'progress';
}
export function exportTransferText(task,record={}) {
 const result=evaluateTransfer(task,record);return [task.title,'',...task.scenes.flatMap((scene,i)=>[String.fromCharCode(65+i)+' · '+scene.title,scene.text,'我的结果：'+(record.values?.[i]===undefined||record.values?.[i]===null||record.values?.[i]===''?'未填写':record.values[i])+' '+scene.unit]),'', '共同关系：'+(task.choices[record.choice]||'未选择'),'我的解释：'+(record.explanation||'未记录'),'',record.checked?'校验状态：'+(result.verified?'计算与关系选择已通过':'仍有结果需要检查'):'校验状态：尚未检查',record.checked?'参考解释：'+task.reason:'','开放解释由学习者自行或与教师共同复核。'].join('\n');
}
