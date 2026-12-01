const EXACT_ROUTES = new Set([
  '/notifications',
  '/teams',
  '/calendar',
  '/training-session',
  '/training-session-review',
  '/achievements',
  '/profile/payments',
]);

const TEAM_DETAIL_PATTERN = /^\/teams\/[A-Za-z0-9_-]+$/;

function isAllowedPath(path) {
  return EXACT_ROUTES.has(path) || TEAM_DETAIL_PATTERN.test(path);
}

export function normalizeNotificationRoute(route) {
  if (typeof route !== 'string') return null;
  const trimmed = route.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (trimmed.includes('\\') || trimmed.includes('#')) return null;

  const [rawPath, ...queryParts] = trimmed.split('?');
  const segments = rawPath.split('/').filter(Boolean);
  if (segments.some((segment) => segment === '.' || segment === '..')) return null;

  const normalizedPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const targetPath = normalizedPath === '/invitations' ? '/notifications' : normalizedPath;
  if (!isAllowedPath(targetPath)) return null;

  return queryParts.length > 0 ? `${targetPath}?${queryParts.join('?')}` : targetPath;
}
