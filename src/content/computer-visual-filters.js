export const computerVisualTopics = [
  {id:'all',label:'全部'},
  {id:'start',label:'计算机入门'},
  {id:'algorithm',label:'算法与数据结构'},
  {id:'spatial',label:'二维／三维空间'},
  {id:'systems',label:'系统与硬件'},
  {id:'build',label:'开发与数据'},
  {id:'math',label:'数学基础'},
  {id:'research',label:'科研复现'},
];

export const curatedComputerVisualTopics = {
  spatial:['affine2D','spatial-computing','vector','matrix','projection','nearClipping','triangleRaster','depthBuffer','perspectiveUv','diffuseLighting','imageConvolution'],
  research:['searchBenchmark','thresholdEvaluation','replicaRead','depthBuffer','imageConvolution','groupedValidation','residualMonitor','intervalCoverage','pca','trainingImputer','bootstrap','confidence','priorShift','usability-lab','abtest','sequentialLooks','selection','bayesianUpdate','missingMechanism'],
};

const topicSearchTerms=new Map(computerVisualTopics.map(({id,label})=>[id,label]));
topicSearchTerms.set('algorithm',topicSearchTerms.get('algorithm')+' 算法可视化');
topicSearchTerms.set('research',topicSearchTerms.get('research')+' 科研实验 科研向');

export function filterComputerExperiments(entries, topic='all', search='', codeOnly=false) {
  const words=normalizeSearch(search).trim().split(/\s+/u).filter(Boolean);
  const results=entries.filter(item=>{
    if(topic!=='all'&&item.topic!==topic&&!item.extraTopics?.includes(topic)) return false;
    if(codeOnly&&!item.code) return false;
    if(!words.length) return true;
    const topicTerms=[item.topic,...(item.extraTopics??[])].map(id=>topicSearchTerms.get(id));
    const description=normalizeSearch([item.label,item.title,item.course,item.intro,item.id,item.description,...topicTerms].filter(Boolean).join(' '));
    return words.every(word=>description.includes(word));
  });
  const order=Object.hasOwn(curatedComputerVisualTopics,topic)?curatedComputerVisualTopics[topic]:null;
  return order ? results.sort((left,right)=>order.indexOf(left.id)-order.indexOf(right.id)) : results;
}

function normalizeSearch(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase().replace(/[‐‑–—−]/gu,'-')
    .replace(/(?:二维|2d)\s*(?:[/、与和]\s*)?(?:三维|3d)/gu,'二维/三维');
}
