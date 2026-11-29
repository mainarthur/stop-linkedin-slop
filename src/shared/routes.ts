export type RouteKind = 'home-feed' | 'notifications' | 'games' | 'other';

const HOME_FEED_PATH_RE = /^\/(feed\/?)?$/i;
const NOTIFICATIONS_PATH_RE = /^\/notifications(\/.*)?$/i;
const GAMES_PATH_RE = /^\/games(\/|$)/i;

/**
 * Classifies a LinkedIn URL into 'home-feed', 'notifications', 'games', or 'other'.
 * Direct post deep-links like /feed/?highlightedUpdateUrn=... or /feed/update/...
 * are classified as 'other' so clicking a notification or shared link always works.
 */
export function classifyRoute(url: Pick<URL, 'pathname' | 'search'>): RouteKind {
  const pathname = url.pathname || '/';

  if (GAMES_PATH_RE.test(pathname)) {
    return 'games';
  }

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
