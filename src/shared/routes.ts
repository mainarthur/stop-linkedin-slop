export type RouteKind = 'home-feed' | 'notifications' | 'other';

const HOME_FEED_PATH_RE = /^\/(feed\/?)?$/i;
const NOTIFICATIONS_PATH_RE = /^\/notifications(\/.*)?$/i;

/**
 * Classifies a LinkedIn URL into 'home-feed', 'notifications', or 'other'.
 * Direct post deep-links like /feed/?highlightedUpdateUrn=... or /feed/update/...
 * are classified as 'other' so clicking a notification or shared link always works.
 */
export function classifyRoute(url: Pick<URL, 'pathname' | 'search'>): RouteKind {
  const pathname = url.pathname || '/';

  if (NOTIFICATIONS_PATH_RE.test(pathname)) {
    return 'notifications';
  }

  if (HOME_FEED_PATH_RE.test(pathname)) {
    const params = new URLSearchParams(url.search || '');
    if (params.has('highlightedUpdateUrn') || params.has('updateEntityUrn')) {
      return 'other';
    }
    return 'home-feed';
  }

  return 'other';
}
