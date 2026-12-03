import { searchIndex } from './search-index.js';

export const searchScopes = [
  { id:'study', label:'学课程', icon:'course', types:['courses','routes','chapters','knowledge','studies'] },
  { id:'experiments', label:'看实验', icon:'lab', types:['labs','traces','walkthroughs','models','designs','diagnostics'] },
  { id:'practice', label:'做练习', icon:'practice', types:['coding','questions','specialties'] },
  { id:'projects', label:'做项目', icon:'project', types:['projects','transfers','practicum'] },
  { id:'notes', label:'翻笔记', icon:'notes', types:['notes'] },
];

const scopeByType = new Map(searchScopes.flatMap(scope => scope.types.map(type => [type,scope.id])));
const scopeIds = new Set(searchScopes.map(scope => scope.id));
const scopePageSize = 8;
const allPageSize = 3;

export function normalizeSearchScope(scope) {
  if (scopeIds.has(scope)) return scope;
  return scopeByType.get(scope) || 'all';
}

function matchPriority(item, keyword, terms) {
  const title = item.titleKey || item.title.toLocaleLowerCase();
  if (title === keyword) return 0;
  if (title.startsWith(keyword)) return 1;
  if (terms.every(part => title.includes(part))) return 2;
  return 3;
}

export function buildScopedSearch(index, query, kind = 'all', page = 1) {
  const scope = normalizeSearchScope(kind);
  const keyword = query.trim().toLocaleLowerCase();
  const terms = keyword.split(/\s+/u);
  const matches = searchIndex(index, keyword).map(item => ({ item, priority:matchPriority(item, keyword, terms) }));
  matches.sort((first, second) => first.priority - second.priority
    || Number(second.item.type === 'coding') - Number(first.item.type === 'coding'));

  const grouped = new Map(searchScopes.map(group => [group.id, new Map()]));
  const remaining = [];
  for (const { item } of matches) {
    const group = grouped.get(scopeByType.get(item.type));
    if (!group || group.has(item.href)) continue;
    remaining.push(item);
    group.set(item.href, item);
  }
  const counts = Object.fromEntries([...grouped].map(([id, group]) => [id, group.size]));
  counts.all = Object.values(counts).reduce((sum, count) => sum + count, 0);

  const practice = [...grouped.get('practice').values()].sort((first, second) =>
    Number(second.type === 'coding') - Number(first.type === 'coding'));
  const firstByScope = [...grouped].map(([id, group]) => id === 'practice' ? practice[0] : group.values().next().value).filter(Boolean);
  const first = new Set(firstByScope);
  const source = scope === 'all' ? firstByScope.concat(remaining.filter(item => !first.has(item)))
    : scope === 'practice' ? practice : [...grouped.get(scope).values()];
  const total = counts[scope];
  const pageSize = scope === 'all' ? allPageSize : scopePageSize;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = Number.isInteger(page) ? page : 1;
  const currentPage = Math.min(pageCount, Math.max(1, requestedPage));
  const offset = (currentPage - 1) * pageSize;

  return { scope, page:currentPage, pageCount, total, counts, items:source.slice(offset, offset + pageSize) };
}
