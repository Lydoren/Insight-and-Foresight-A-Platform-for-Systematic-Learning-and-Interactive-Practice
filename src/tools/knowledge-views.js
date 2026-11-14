import { knowledgeTerms, matchesCourseName } from './knowledge-search.js';

// Direct relations only: the neighbourhood never invents curriculum edges.
export function conceptNeighborhood(nodes, edges, selectedId) {
  const byId=new Map(nodes.map(node=>[node.id,node])); const center=byId.get(selectedId);
  if(!center)return {center:null,before:[],after:[],related:[],links:[]};
  const buckets={before:[],after:[],related:[]}; const seen=new Set([selectedId]);
  const links=edges.filter(edge=>(edge.from===selectedId||edge.to===selectedId)&&byId.has(edge.from)&&byId.has(edge.to));
  for(const type of ['before','after','related'])for(const edge of links){
    const group=edge.type==='前置'&&edge.to===selectedId?'before':edge.from===selectedId&&edge.type!=='关联'?'after':'related';
    const id=edge.from===selectedId?edge.to:edge.from;
    if(group===type&&!seen.has(id)){buckets[type].push({node:byId.get(id),edge});seen.add(id);}
  }
  return {center,...buckets,links};
}

export function routeGroups(system, courses, query = '', matchingCourseIds) {
  if (!system) return [];
  const byId = new Map(courses.map(course => [course.id, course]));
  const terms = knowledgeTerms(query);
  return system.stages.map(stage => ({ ...stage, courses: stage.courseIds.map(id => byId.get(id))
    .filter(course => course && (matchingCourseIds?.has(course.id) || matchesCourseName(course, terms))) }));
}
