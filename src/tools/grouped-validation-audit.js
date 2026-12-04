export const groupAuditExerciseId = 'group-split-audit';
const replayRoute = '#/experiments/groupedValidation/replay/';
const maxRecords = 48;
const maxNameLength = 24;

const binaryLabel = label => label === 0 || label === 1;
const validName = name => typeof name === 'string' && name.length > 0 && name.length <= maxNameLength
  && !/[\uD800-\uDFFF]/u.test(name);

export function auditGroupSplit(input) {
  const {records,train,test,fallback} = input ?? {};
  if (!Array.isArray(records) || records.length > maxRecords || !Array.isArray(train) || !Array.isArray(test)
      || train.length+test.length > records.length || !binaryLabel(fallback)) return null;

  const byId = new Map();
  const groupLabels = new Map();
  for (const record of records) {
    const {id,group,label} = record ?? {};
    if (!validName(id) || !validName(group) || !binaryLabel(label) || byId.has(id)
        || (groupLabels.has(group) && groupLabels.get(group) !== label)) return null;
    byId.set(id,record);
    groupLabels.set(group,label);
  }

  const usedRows = new Set();
  function rowsFor(ids) {
    const rows = [];
    for (const id of ids) {
      if (!byId.has(id) || usedRows.has(id)) return null;
      rows.push(byId.get(id));
      usedRows.add(id);
    }
    return rows;
  }

  const trainingRows = rowsFor(train);
  if (!trainingRows) return null;
  const testRows = rowsFor(test);
  if (!testRows) return null;
  const learnedGroups = new Map(trainingRows.map(({group,label}) => [group,label]));
  const sharedGroups = new Set();
  let correct = 0;
  const predictions = testRows.map(({group,label}) => {
    if (learnedGroups.has(group)) sharedGroups.add(group);
    const prediction = learnedGroups.get(group) ?? fallback;
    if (prediction === label) correct++;
    return prediction;
  });

  return {sharedGroups:[...sharedGroups],predictions,correct,tested:testRows.length};
}

const objectTraining = ['A1','A2','B1','B2'];
const fixedTest = ['C2','C3','D2','D3'];
const scenarioDefinitions = new Map([
  ['classroom',{
    label:'课堂八条记录',
    description:'两列各检验四条记录，检验名单不同。',
    rows:['A1','A2','B1','B2','C1','C2','D1','D2'],
    plans:{
      record:{train:['A1','B1','C1','D1'],test:['A2','B2','C2','D2']},
      object:{train:objectTraining,test:['C1','C2','D1','D2']},
    },
  }],
  ['controlled',{
    label:'固定测试集对照',
    description:'两列使用 C2、C3、D2、D3 检验，各取四条训练记录。',
    rows:['A1','A2','B1','B2','C1','C2','C3','D1','D2','D3'],
    plans:{
      record:{train:['A1','B1','C1','D1'],test:fixedTest},
      object:{train:objectTraining,test:fixedTest},
    },
  }],
]);

export function groupAuditScenario(id = 'classroom') {
  const definition = scenarioDefinitions.get(id);
  if (!definition) return null;
  const {label,description,rows,plans} = definition;
  const records = rows.map(id => ({id,group:id[0],label:Number(id[0] === 'B' || id[0] === 'D')}));
  const byId = new Map(records.map(record => [record.id,record]));

  const availablePlans = Object.fromEntries(Object.entries(plans).map(([split,{train,test}]) => {
    const input = {records,train:[...train],test:[...test],fallback:0};
    return [split,{
      input,result:auditGroupSplit(input),trainRows:train.map(id => byId.get(id)),testRows:test.map(id => byId.get(id)),
    }];
  }));
  return {id,label,description,records,plans:availablePlans,totalSteps:plans.record.test.length};
}

function validStep(scenario, split, step) {
  const { plans } = scenarioDefinitions.get(scenario) ?? {};
  return Boolean(plans && typeof split === 'string' && Object.hasOwn(plans,split)
    && Number.isInteger(step) && step >= 0 && step <= plans[split].test.length);
}

function replayToken(parameters, step) {
  const {scenario,split} = parameters ?? {};
  if (!validStep(scenario,split,step)) return null;
  return 'v1.' + scenario + '.' + split + '.' + step;
}

export function groupAuditCodingHref(parameters, step) {
  const token = replayToken(parameters,step);
  return token ? '#/code/' + groupAuditExerciseId + '/trace/' + token : null;
}

export function groupAuditReplayHref(parameters, step) {
  const token = replayToken(parameters,step);
  return token ? replayRoute + token : null;
}

export function readGroupAuditReplay(token) {
  const match = typeof token === 'string' && /^v1\.([a-z]+)\.(record|object)\.(0|[1-9]\d?)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [,scenario,split,rawStep] = match;
  const step = Number(rawStep);
  return validStep(scenario,split,step) ? {parameters:{scenario,split},step} : null;
}

export function groupAuditCodingCase(token) {
  const replay = readGroupAuditReplay(token);
  if (!replay) return null;
  const {scenario,split} = replay.parameters;
  const {input,result} = groupAuditScenario(scenario).plans[split];
  return {
    input,expected:result,
    replay:{href:groupAuditReplayHref(replay.parameters,replay.step),label:'回分组验证实验查看离开时的步骤'},
    note:'练习核对所选划分的全部测试记录。返回实验会恢复原场景、划分与播放步。',
  };
}
