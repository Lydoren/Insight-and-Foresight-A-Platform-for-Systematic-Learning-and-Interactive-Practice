export const ruleFacts = Object.freeze({
  'mount-level':'支架已调平', 'lens-calibrated':'镜头已校准',
  'observation-allowed':'允许观测', 'data-collectable':'可以采集数据',
  'sensor-online':'传感器在线', 'sync-allowed':'允许同步',
  'sky-report':'报告显示晴空', 'fog-alert':'雾传感器已告警',
  'observation-denied':'不允许观测', 'archive-ready':'可归档记录',
});

const scenarios = [
  {
    id:'conditions', title:'多条件开台', initial:['mount-level','lens-calibrated'],
    rules:[
      {id:'R1', premises:['mount-level','lens-calibrated'], conclusion:'observation-allowed'},
      {id:'R2', premises:['observation-allowed'], conclusion:'data-collectable'},
    ],
    observation:'核对 R1 的两个前提，再找出 R2 为什么要等到下一步。',
  },
  {
    id:'cycle', title:'无起点循环', initial:['mount-level'],
    rules:[
      {id:'R1', premises:['sensor-online'], conclusion:'sync-allowed'},
      {id:'R2', premises:['sync-allowed'], conclusion:'sensor-online'},
    ],
    observation:'追踪两个互为前提的结论，看看哪个能率先进入事实集合。',
  },
  {
    id:'opposition', title:'正反证据', initial:['sky-report','fog-alert'],
    rules:[
      {id:'R1', premises:['sky-report'], conclusion:'observation-allowed'},
      {id:'R2', premises:['fog-alert'], conclusion:'observation-denied'},
    ],
    queries:['archive-ready'],
    oppositions:[['observation-allowed','observation-denied']],
    observation:'分别检查两条证据，再核对规则中没有出现的归档结论。',
  },
];

export function inferRuleFrames({ initial, rules, queries = [], oppositions = [] }) {
  const known = new Set(initial);
  const mentioned = [...new Set([...rules.flatMap(rule=>[...rule.premises,rule.conclusion]),...queries])];
  const derivations = [];
  const frames = [];
  const enabledRule = () => rules.find(rule => !known.has(rule.conclusion) && rule.premises.every(fact => known.has(fact)));
  let step = 0;
  let next = enabledRule();
  for (;;) {
    frames.push({
      step, known:[...known], unproven:mentioned.filter(fact=>!known.has(fact)),
      derivations:derivations.slice(), firing:derivations.at(-1)??null,
      nextRule:next?.id??null, halted:!next,
      conflicts:oppositions.filter(pair=>pair.every(fact=>known.has(fact))),
    });
    if (!next) break;
    known.add(next.conclusion);
    derivations.push({ruleId:next.id,premises:[...next.premises],conclusion:next.conclusion});
    step++;
    next = enabledRule();
  }
  return frames;
}

export const ruleScenarios = scenarios.map(scenario => ({...scenario,frames:inferRuleFrames(scenario)}));
