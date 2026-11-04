export function checkDiagnostic(item, record={}) {
 const text=String(record.answer??'').normalize('NFKC').trim();
 const valid=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)&&Number.isFinite(Number(text));
 const numeric=valid&&Math.abs(Number(text)-item.answer)<=item.tolerance;
 const cause=record.choice===item.correct;
 return {valid,numeric,cause,passed:numeric&&cause};
}
export function diagnosticMarkdown(item, record={}) {
 const result=checkDiagnostic(item,record);
 return '# 问题诊断 · '+item.title+'\n\n'+item.intro+'\n\n原始记录：\n'+(item.code||[item.headers,...item.rows].map(r=>r.join(' | ')).join('\n'))+'\n\n待检查结论：'+item.claim+'\n\n我的判断：'+(item.choices[record.choice]||'未选择')+'\n\n修正结果：'+(record.answer||'未填写')+' '+item.unit+'\n\n核对：'+(record.checked?(result.passed?'原因与数值通过（解释未自动评分）':'尚未通过'):'未核对')+'\n\n我的验证依据：\n'+(record.reflection||'未记录')+'\n\n进一步验证：'+item.verification+'\n';
}
