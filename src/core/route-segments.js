export const current = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
