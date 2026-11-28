export type RightRailKind = 'news' | 'puzzles' | 'recommendations';

const RIGHT_RAIL_SELECTORS = [
  'aside.scaffold-layout__aside',
  '[data-view-name="right-rail"]',
  '[data-testid="right-rail"]',
].join(', ');

export function classifyRightRailModule(el: HTMLElement): RightRailKind | null {
  if (el.getAttribute('data-sls-ui') === 'true') return null;

  if (
    el.id === 'feed-news-module' ||
    el.classList.contains('news-module') ||
    el.matches('[data-view-name*="news"]') ||
    Boolean(el.querySelector('#feed-news-module, .news-module, [data-view-name*="news"]'))
  ) {
    return 'news';
  }

  if (
    el.classList.contains('games-entrypoints-module') ||
    el.matches('[data-view-name*="game"], [data-view-name*="puzzle"]') ||
    Boolean(
      el.querySelector(
        '.games-entrypoints-module, [data-view-name*="game"], [data-view-name*="puzzle"], a[href*="/games"]'
      )
    )
  ) {
    return 'puzzles';
  }

  if (
    el.classList.contains('feed-follows-module') ||
    el.classList.contains('ad-banner-container') ||
    el.matches('[data-view-name*="add-to-your-feed"], [data-test-id="ad-banner"]') ||
    Boolean(
      el.querySelector(
        '.feed-follows-module, .ad-banner-container, iframe.ad-banner, [data-view-name*="add-to-your-feed"], [data-test-id="ad-banner"]'
      )
    )
  ) {
    return 'recommendations';
  }

  const headings = Array.from(
    el.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]')
  )
    .map((h) => h.textContent?.trim() || '')
    .join(' ');

  if (/linkedin news|trending now/i.test(headings)) {
    return 'news';
  }
  if (/today.?s puzzle|puzzles?|games/i.test(headings)) {
    return 'puzzles';
  }
  if (/add to your feed|promoted/i.test(headings)) {
    return 'recommendations';
  }

  return null;
}

export function tagRightRailModules(root: ParentNode, isHomeFeed: boolean): void {
  if (!isHomeFeed) {
    const tagged = root.querySelectorAll<HTMLElement>('[data-sls-rail]');
    tagged.forEach((el) => el.removeAttribute('data-sls-rail'));
    return;
  }

  const rails = Array.from(root.querySelectorAll<HTMLElement>(RIGHT_RAIL_SELECTORS));
  for (const rail of rails) {
    const children = Array.from(rail.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement
    );
    for (const child of children) {
      const kind = classifyRightRailModule(child);
      if (kind) {
        child.setAttribute('data-sls-rail', kind);
      }
    }
  }
}
