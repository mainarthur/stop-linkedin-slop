export type RightRailKind = 'news' | 'puzzles' | 'recommendations' | 'news-and-puzzles';

const RIGHT_RAIL_SELECTORS = [
  'aside.scaffold-layout__aside',
  '[data-view-name="right-rail"]',
  '[data-testid="right-rail"]',
  'aside:not(.scaffold-layout__sidebar)',
].join(', ');

const PUZZLES_SELECTORS = [
  '#games-entrypoints-module',
  '.games-entrypoints-module',
  '[data-view-name*="game"]',
  '[data-view-name*="puzzle"]',
  '[data-testid*="game"]',
  '[data-testid*="puzzle"]',
].join(', ');

const STANDALONE_PUZZLES_SELECTORS = [
  '#games-entrypoints-module',
  '.games-entrypoints-module',
  '[data-view-name*="game"]',
  '[data-view-name*="puzzle"]',
].join(', ');

function hasNewsHeading(el: HTMLElement): boolean {
  const headings = Array.from(
    el.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]')
  )
    .map((h) => h.textContent?.trim() || '')
    .join(' ');
  return /linkedin news|trending now/i.test(headings);
}

function hasPuzzlesSignal(el: HTMLElement): boolean {
  if (
    el.matches(PUZZLES_SELECTORS) ||
    Boolean(
      el.querySelector(
        `${PUZZLES_SELECTORS}, #games-entrypoints-module__title-today-puzzles, a[href*="/games"]`
      )
    )
  ) {
    return true;
  }
  const headings = Array.from(
    el.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]')
  )
    .map((h) => h.textContent?.trim() || '')
    .join(' ');
  return /today.?s puzzle|puzzles?|games/i.test(headings);
}

function isNewsModule(el: HTMLElement): boolean {
  return (
    el.id === 'feed-news-module' ||
    el.classList.contains('news-module') ||
    el.matches('[data-view-name*="news"]') ||
    Boolean(el.querySelector('#feed-news-module, .news-module, [data-view-name*="news"]')) ||
    hasNewsHeading(el)
  );
}

function findDirectPuzzlesChild(card: HTMLElement): HTMLElement | null {
  const puzzleTarget =
    card.querySelector<HTMLElement>(
      `${PUZZLES_SELECTORS}, #games-entrypoints-module__title-today-puzzles, a[href*="/games"]`
    ) ??
    Array.from(card.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]')).find((h) =>
      /today.?s puzzle|puzzles?|games/i.test(h.textContent?.trim() || '')
    );

  if (!puzzleTarget) return null;

  // Descend through single-child wrappers if LinkedIn wraps news + puzzles inside one inner container.
  let container: HTMLElement = card;
  while (container.children.length === 1 && container.firstElementChild instanceof HTMLElement) {
    const onlyChild = container.firstElementChild;
    if (onlyChild === puzzleTarget || !hasNewsHeading(onlyChild)) break;
    container = onlyChild;
  }

  let current: HTMLElement | null = puzzleTarget;
  while (current && current.parentElement !== container) {
    current = current.parentElement;
  }

  if (!current || current === card || hasNewsHeading(current)) {
    return null;
  }
  return current;
}

export function classifyRightRailModule(el: HTMLElement): RightRailKind | null {
  if (el.getAttribute('data-sls-ui') === 'true') return null;

  if (isNewsModule(el)) {
    return 'news';
  }

  if (hasPuzzlesSignal(el)) {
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

  if (/add to your feed|promoted/i.test(headings)) {
    return 'recommendations';
  }

  return null;
}

export function tagRightRailModules(root: ParentNode, isHomeFeed: boolean): void {
  const prevTagged = root.querySelectorAll<HTMLElement>('[data-sls-rail]');
  if (!isHomeFeed) {
    prevTagged.forEach((el) => el.removeAttribute('data-sls-rail'));
    return;
  }

  const rails = Array.from(root.querySelectorAll<HTMLElement>(RIGHT_RAIL_SELECTORS));
  for (const rail of rails) {
    const children = Array.from(rail.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement
    );
    for (const child of children) {
      if (child.getAttribute('data-sls-ui') === 'true') continue;

      if (isNewsModule(child)) {
        const puzzlesBlock = findDirectPuzzlesChild(child);
        if (puzzlesBlock && puzzlesBlock.parentElement) {
          child.setAttribute('data-sls-rail', 'news-and-puzzles');
          for (const sibling of Array.from(puzzlesBlock.parentElement.children)) {
            if (!(sibling instanceof HTMLElement)) continue;
            if (sibling === puzzlesBlock) {
              sibling.setAttribute('data-sls-rail', 'puzzles');
            } else {
              sibling.setAttribute('data-sls-rail', 'news');
            }
          }
        } else {
          child.setAttribute('data-sls-rail', 'news');
        }
        continue;
      }

      const kind = classifyRightRailModule(child);
      if (kind) {
        child.setAttribute('data-sls-rail', kind);
      }
    }
  }
}

export function tagStandalonePuzzles(root: ParentNode, isGamesPage: boolean): void {
  if (isGamesPage) {
    root
      .querySelectorAll<HTMLElement>('[data-sls-puzzles-module]')
      .forEach((el) => el.removeAttribute('data-sls-puzzles-module'));
    return;
  }

  root.querySelectorAll<HTMLElement>(STANDALONE_PUZZLES_SELECTORS).forEach((el) => {
    if (!el.closest('[data-sls-ui="true"]')) {
      el.setAttribute('data-sls-puzzles-module', 'true');
    }
  });
}
