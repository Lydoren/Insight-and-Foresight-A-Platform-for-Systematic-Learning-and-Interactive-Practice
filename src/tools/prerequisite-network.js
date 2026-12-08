export const prerequisiteNetworkHref = '#/map/network/focus';
export const defaultPrerequisiteNode = 'n-cs-sequences-1';
const networkRoute = ['map','network','focus'];

export function isPrerequisiteNetwork(segments = []) {
  return segments.length >= networkRoute.length && segments.length <= networkRoute.length + 1
    && networkRoute.every((part,index) => segments[index] === part);
}

export const prerequisiteFocusHref = id =>
  id ? prerequisiteNetworkHref + '/' + encodeURIComponent(id) : prerequisiteNetworkHref;

export function buildPrerequisiteNetwork(nodes, edges, selectedId) {
  const byId = new Map(nodes.map(node => [node.id,node]));
  const selected = byId.get(selectedId);
  if (!selected) return null;

  const incoming = new Map();
  const outgoing = new Map();
  for (const edge of edges) {
    if (edge.type !== '前置' || !byId.has(edge.from) || !byId.has(edge.to)) continue;
    if (!incoming.has(edge.to)) incoming.set(edge.to, []);
    if (!outgoing.has(edge.from)) outgoing.set(edge.from, []);
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  const relations = (values = [], other) => Array.from(new Map(values.map(edge => [
    edge[other], { node:byId.get(edge[other]), explanation:edge.explanation },
  ])).values());

  // Postorder visits each prerequisite after its own prerequisites, even on convergent paths.
  const knownStages = new Map();
  const visiting = new Set([selectedId]);
  const studyGroups = [];
  let cycle = false;
  function stage(id) {
    if (knownStages.has(id)) return knownStages.get(id);
    if (visiting.has(id)) {
      cycle = true;
      return -1;
    }
    visiting.add(id);
    const prerequisites = incoming.get(id) || [];
    const group = Math.max(-1, ...prerequisites.map(edge => stage(edge.from))) + 1;
    visiting.delete(id);
    knownStages.set(id, group);
    (studyGroups[group] ??= []).push(byId.get(id));
    return group;
  }
  for (const edge of incoming.get(selectedId) || []) stage(edge.from);
  return {
    selected,
    previous: relations(incoming.get(selectedId), 'from'),
    next: relations(outgoing.get(selectedId), 'to'),
    studyGroups: cycle ? [] : studyGroups,
    prerequisiteCount: knownStages.size,
    cycle,
  };
}
