import { RouteKind } from './routes';
import { ExtensionSettings } from './settings';

const SHARE_BOX_SELECTOR =
  '[data-view-name*="share-box"], [data-testid*="share-box"], .share-box-feed-entry__closed-share-box';

const FEED_CONTAINER_SELECTORS = [
  `[data-testid="mainFeed"]:not(:has(${SHARE_BOX_SELECTOR}))`,
  `[componentkey*="MainFeed"]:not(:has(${SHARE_BOX_SELECTOR}))`,
  `[componentkey*="FeedType_MAIN_FEED"]:not(:has(${SHARE_BOX_SELECTOR}))`,
  `div[data-view-name="feed-container"]:not(:has(${SHARE_BOX_SELECTOR}))`,
  `.scaffold-finite-scroll[data-finite-scroll-hotkey-context="FEED"]:not(:has(${SHARE_BOX_SELECTOR}))`,
  `main.scaffold-layout__main .scaffold-finite-scroll:not(:has(${SHARE_BOX_SELECTOR}))`,
  `div[role="feed"]:not(:has(${SHARE_BOX_SELECTOR}))`,
];

const POST_SIGNAL =
  'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"], button[aria-label*="Like" i], button[aria-label*="Reaction" i]';

const BASE_POST_SELECTORS = [
  '[data-view-name="feed-full-update"]',
  '[data-testid="main-feed-activity-card"]',
  '[data-finite-scroll-hotkey-item]',
  '.occludable-update',
  '.feed-shared-update-v2',
  'main [data-urn^="urn:li:activity:"]',
  'main [data-urn^="urn:li:aggregate:"]',
  'main [data-urn^="urn:li:ugcPost:"]',
  'main [data-urn^="urn:li:share:"]',
  'main [data-id^="urn:li:activity:"]',
  'main [data-id^="urn:li:aggregate:"]',
  `[data-testid="mainFeed"] [role="listitem"]:has(${POST_SIGNAL}):not(:has(${SHARE_BOX_SELECTOR}))`,
  `[componentkey*="MainFeed"] [role="listitem"]:has(${POST_SIGNAL}):not(:has(${SHARE_BOX_SELECTOR}))`,
  `[componentkey*="FeedType_MAIN_FEED"] [role="listitem"]:has(${POST_SIGNAL}):not(:has(${SHARE_BOX_SELECTOR}))`,
  `[role="feed"] [role="listitem"]:has(${POST_SIGNAL}):not(:has(${SHARE_BOX_SELECTOR}))`,
];

const PUZZLE_INNER_SELECTORS =
  '#games-entrypoints-module, .games-entrypoints-module, [data-view-name*="game"], [data-view-name*="puzzle"], a[href*="/games"]';

/**
 * Generates a pure USER stylesheet for a LinkedIn route and settings snapshot.
 * Returns an empty string when no rules apply (e.g. mode === 'off' or unaffected routes).
 */
export function buildLinkedInCss(
  route: RouteKind,
  settings: ExtensionSettings
): string {
  if (settings.mode === 'off') {
    return '';
  }

  const rules: string[] = [];

  if (route === 'home-feed') {
    if (settings.mode === 'full-block' || settings.whitelist.length === 0) {
      const selectors = [...FEED_CONTAINER_SELECTORS, ...BASE_POST_SELECTORS];
      rules.push(`${selectors.join(',\n')} {\n  display: none !important;\n}`);
    } else {
      const allowMatchers = settings.whitelist
        .map((entry) => `a[href*="/${entry.id}" i]`)
        .join(', ');
      const whitelistSelectors = BASE_POST_SELECTORS.map(
        (selector) => `${selector}:not(:has(${allowMatchers}))`
      );
      rules.push(`${whitelistSelectors.join(',\n')} {\n  display: none !important;\n}`);
    }

    if (settings.hideNews) {
      if (settings.hidePuzzles) {
        rules.push(
          `#feed-news-module,\n.news-module,\naside [data-view-name*="news"] {\n  display: none !important;\n}`
        );
      } else {
        rules.push(
          `#feed-news-module:not(:has(${PUZZLE_INNER_SELECTORS})),\n` +
            `.news-module:not(:has(${PUZZLE_INNER_SELECTORS})),\n` +
            `aside [data-view-name*="news"]:not(:has(${PUZZLE_INNER_SELECTORS})),\n` +
            `#feed-news-module > :not(#games-entrypoints-module, .games-entrypoints-module, [data-view-name*="game"], [data-view-name*="puzzle"], :has(${PUZZLE_INNER_SELECTORS})),\n` +
            `.news-module > :not(#games-entrypoints-module, .games-entrypoints-module, [data-view-name*="game"], [data-view-name*="puzzle"], :has(${PUZZLE_INNER_SELECTORS})) {\n` +
            `  display: none !important;\n` +
            `}`
        );
      }
    }

    if (settings.hideSidebarRecommendations) {
      rules.push(
        `.feed-follows-module,\n` +
          `.ad-banner-container,\n` +
          `iframe.ad-banner,\n` +
          `[data-view-name*="add-to-your-feed"],\n` +
          `[data-test-id="ad-banner"] {\n` +
          `  display: none !important;\n` +
          `}`
      );
    }
  }

  if (route !== 'games' && settings.hidePuzzles) {
    rules.push(
      `#games-entrypoints-module,\n` +
        `.games-entrypoints-module,\n` +
        `[data-view-name*="game"],\n` +
        `[data-view-name*="puzzle"],\n` +
        `[data-testid*="game"],\n` +
        `[data-testid*="puzzle"],\n` +
        `aside section:has(a[href*="/games"]):not(#feed-news-module):not(.news-module):not(:has(#feed-news-module, .news-module)),\n` +
        `aside div:has(> #games-entrypoints-module__title-today-puzzles) {\n` +
        `  display: none !important;\n` +
        `}`
    );
  }

  return rules.join('\n\n');
}
