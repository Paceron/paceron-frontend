function isSafeInternalPath(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\') || trimmed.includes('#')) return false;
  const path = trimmed.split('?')[0];
  if (!path) return false;
  const segments = path.split('/').filter(Boolean);
  if (segments.some((segment) => segment === '.' || segment === '..')) return false;
  return true;
}

export function normalizeAuthReturnTo(value) {
  if (!isSafeInternalPath(value)) return '/';
  const trimmed = value.trim();
  const path = trimmed.split('?')[0];
  if (path === '/login' || path === '/register') return '/';
  return trimmed;
}

export function buildAuthReturnTo(pathname, params = {}) {
  const path = isSafeInternalPath(pathname) ? pathname : '/';
  const pathSegments = path.split('/').filter(Boolean);
  const query = [];

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value == null || value === '') return;
    const values = Array.isArray(value) ? value : [value];
    values.forEach((item) => {
      if (item == null || item === '') return;
      if (pathSegments.includes(String(item))) return;
      query.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
    });
  });

  return query.length > 0 ? `${path}?${query.join('&')}` : path;
}
