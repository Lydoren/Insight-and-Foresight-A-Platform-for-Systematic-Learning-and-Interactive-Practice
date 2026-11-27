// Choose a short sample across the prerequisite order, always ending at the target.
export function selectPathQuestions(steps, byConcept, round = 0, limit = 5) {
  const eligible = steps.filter(({node}) => byConcept.get(node.id)?.length);
  if (!eligible.length) return [];
  const n = Math.min(limit, eligible.length);
  const target = eligible.at(-1);
  const chosen = Array.from({length:n-1}, (_,i) => {
    const first = Math.floor(i * (eligible.length-1) / (n-1));
    const end = Math.floor((i+1) * (eligible.length-1) / (n-1));
    return eligible[first + round % (end-first)];
  });
  return [...chosen,target].map(({node}) => {
    const pool = byConcept.get(node.id);
    return pool[round % pool.length];
  });
}

// If A and B were both missed and A precedes B, return A as the place to start.
// A correct answer cannot prove mastery of the unsampled prerequisites.
export function reviewFrontier(steps, questions, choices) {
  const missed = new Set(questions.filter((q,i) => choices[i] !== q.answer).map(q=>q.concept));
  const behindMiss = new Set();
  const roots = [];
  for (const {node} of steps) {
    const dependsOnMiss = node.prerequisites.some(p=>behindMiss.has(p));
    if (missed.has(node.id) && !dependsOnMiss) roots.push(node);
    if (dependsOnMiss || missed.has(node.id)) behindMiss.add(node.id);
  }
  return roots;
}

export function restoreCheck(saved, items, variant) {
  const fresh = {variant, answers:[], position:0};
  if (!saved || saved.variant!==variant || !Array.isArray(saved.items) || saved.items.join('/')!==items.map(q=>q.id).join('/')) return fresh;
  const answers = saved.answers;
  if (!Array.isArray(answers) || answers.length>items.length ||
      !answers.every((a,i)=>Number.isInteger(a) && a>=-1 && a<items[i].choices.length)) return fresh;
  // The last submitted question may still be open to show its explanation.
  const position = saved.position;
  if (!Number.isInteger(position) || position<Math.max(0,answers.length-1) || position>answers.length) return fresh;
  return {variant,answers:[...answers],position};
}
