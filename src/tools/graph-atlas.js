export const atlasRelations = [
  ['all','所有关系'], ['前置','先修依赖'], ['应用','应用联系'], ['关联','一般关联'],
];

const relationIds = new Set(atlasRelations.map(([value]) => value));

export const atlasRelation = value => relationIds.has(value) ? value : 'all';

export function atlasShareId([root, mode, marker, id, ...tail] = []) {
  return root === 'map' && mode === 'network' && marker === 'at' && !tail.length
    && typeof id === 'string' && /^[A-Za-z0-9-]+$/u.test(id) ? id : null;
}

export const atlasShareHref = id => '#/map/network/at/' + encodeURIComponent(id);

export function atlasConcepts(nodes, subject, course = 'all') {
  return nodes.filter(node => (subject === 'all' || node.subject === subject)
    && (course === 'all' || node.courseId === course));
}

export function fitCourseHeading(title, cardWidth) {
  const room = Math.max(3, Math.floor((cardWidth - 18) / 13));
  const characters = [...title];
  return characters.length <= room ? title : characters.slice(0,room - 1).join('') + '…';
}
