import { SupportedLocale } from '../shared/i18n/locales';
import { getDomMatchers } from './linkedin-dom-terms';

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

function getHeadingsText(el: HTMLElement): string {
  return Array.from(el.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]'))
    .map((h) => h.textContent?.trim() || '')
    .join(' ');
}

function hasNewsHeadingText(headingsText: string, locale: SupportedLocale): boolean {
  return getDomMatchers(locale).newsHeadingRe.test(headingsText);
}

function hasPuzzlesSignal(
  el: HTMLElement,
  headingsText: string,
  locale: SupportedLocale
): boolean {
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
  return getDomMatchers(locale).puzzlesHeadingRe.test(headingsText);
}

function isNewsModule(
  el: HTMLElement,
  headingsText: string,
  locale: SupportedLocale
): boolean {
  return (
    el.id === 'feed-news-module' ||
    el.classList.contains('news-module') ||
    el.matches('[data-view-name*="news"]') ||
    Boolean(el.querySelector('#feed-news-module, .news-module, [data-view-name*="news"]')) ||
    hasNewsHeadingText(headingsText, locale)
  );
}

function setAttrIfChanged(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

function findDirectPuzzlesChild(card: HTMLElement, locale: SupportedLocale): HTMLElement | null {
  const puzzlesRe = getDomMatchers(locale).puzzlesHeadingRe;
  const puzzleTarget =
    card.querySelector<HTMLElement>(
      `${PUZZLES_SELECTORS}, #games-entrypoints-module__title-today-puzzles, a[href*="/games"]`
    ) ??
    Array.from(card.querySelectorAll<HTMLElement>('h1, h2, h3, h4, [role="heading"]')).find((h) =>
      puzzlesRe.test(h.textContent?.trim() || '')
    );

  if (!puzzleTarget) return null;

  // Descend through single-child wrappers if LinkedIn wraps news + puzzles inside one inner container.
  let container: HTMLElement = card;
  while (container.children.length === 1 && container.firstElementChild instanceof HTMLElement) {
    const onlyChild = container.firstElementChild;
    if (onlyChild === puzzleTarget || !hasNewsHeadingText(getHeadingsText(onlyChild), locale)) {
      break;
    }
    container = onlyChild;
  }

  let current: HTMLElement | null = puzzleTarget;
  while (current && current.parentElement !== container) {
    current = current.parentElement;
  }

  if (!current || current === card || hasNewsHeadingText(getHeadingsText(current), locale)) {
    return null;
  }
  return current;
}

export function classifyRightRailModule(
  el: HTMLElement,
  precomputedHeadings?: string,
  locale: SupportedLocale = 'en'
): RightRailKind | null {
  if (el.getAttribute('data-sls-ui') === 'true') return null;

  const headings = precomputedHeadings ?? getHeadingsText(el);

  if (isNewsModule(el, headings, locale)) {
    return 'news';
  }

  if (hasPuzzlesSignal(el, headings, locale)) {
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

  if (getDomMatchers(locale).recsHeadingRe.test(headings)) {
    return 'recommendations';
  }

  return null;
}

export function tagRightRailModules(
  root: ParentNode,
  isHomeFeed: boolean,
  locale: SupportedLocale = 'en'
): void {
  const prevTagged = root.querySelectorAll<HTMLElement>('[data-sls-rail]');
  if (!isHomeFeed) {
    prevTagged.forEach((el) => el.removeAttribute('data-sls-rail'));
    return;
  }

  const activeTagged = new Set<HTMLElement>();
  const rails = Array.from(root.querySelectorAll<HTMLElement>(RIGHT_RAIL_SELECTORS));

  for (const rail of rails) {
    for (const child of rail.children) {
      if (!(child instanceof HTMLElement)) continue;
      if (child.getAttribute('data-sls-ui') === 'true') continue;

      const headings = getHeadingsText(child);
      if (isNewsModule(child, headings, locale)) {
        const puzzlesBlock = findDirectPuzzlesChild(child, locale);
        if (puzzlesBlock && puzzlesBlock.parentElement) {
          setAttrIfChanged(child, 'data-sls-rail', 'news-and-puzzles');
          activeTagged.add(child);
          for (const sibling of puzzlesBlock.parentElement.children) {
            if (!(sibling instanceof HTMLElement)) continue;
            setAttrIfChanged(sibling, 'data-sls-rail', sibling === puzzlesBlock ? 'puzzles' : 'news');
            activeTagged.add(sibling);
          }
        } else {
          setAttrIfChanged(child, 'data-sls-rail', 'news');
          activeTagged.add(child);
        }
        continue;
      }

      const kind = classifyRightRailModule(child, headings, locale);
      if (kind) {
        setAttrIfChanged(child, 'data-sls-rail', kind);
        activeTagged.add(child);
      }
    }
  }

  prevTagged.forEach((el) => {
    if (!activeTagged.has(el)) {
      el.removeAttribute('data-sls-rail');
    }
  });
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
      setAttrIfChanged(el, 'data-sls-puzzles-module', 'true');
    }
  });
}
