import { describe, expect, it } from 'vitest';
import { buildLinkedInCss } from '../../src/shared/css-builder';
import { DEFAULT_SETTINGS } from '../../src/shared/settings';

describe('pure-CSS stylesheet builder', () => {
  it('returns empty CSS when mode is off', () => {
    expect(
      buildLinkedInCss('home-feed', { ...DEFAULT_SETTINGS, mode: 'off' })
    ).toBe('');
    expect(
      buildLinkedInCss('games', { ...DEFAULT_SETTINGS, mode: 'off' })
    ).toBe('');
  });

  it('hides home-feed containers and posts in full-block mode while preserving share-box', () => {
    const css = buildLinkedInCss('home-feed', { ...DEFAULT_SETTINGS, mode: 'full-block' });
    expect(css).toContain('[data-testid="mainFeed"]:not(:has(');
    expect(css).toContain('[data-view-name="feed-full-update"]');
    expect(css).toContain('.feed-shared-update-v2');
    expect(css).toContain('display: none !important;');
  });

  it('generates :not(:has(...)) slug rules in whitelist-only mode when whitelist is non-empty', () => {
    const css = buildLinkedInCss('home-feed', {
      ...DEFAULT_SETTINGS,
      mode: 'whitelist-only',
      whitelist: [
        { id: 'in/alice-dev', label: 'in/alice-dev', kind: 'slug' },
        { id: 'company/rust-lang', label: 'company/rust-lang', kind: 'slug' },
      ],
    });
    expect(css).toContain(':not(:has(a[href*="/in/alice-dev" i], a[href*="/company/rust-lang" i]))');
    // Does not blanket-hide mainFeed container when whitelist is active
    expect(css).not.toContain('[data-testid="mainFeed"]:not(:has([data-view-name*="share-box"]');
  });

  it('falls back to hiding feed posts in whitelist-only mode when whitelist is empty', () => {
    const css = buildLinkedInCss('home-feed', {
      ...DEFAULT_SETTINGS,
      mode: 'whitelist-only',
      whitelist: [],
    });
    expect(css).toContain('[data-testid="mainFeed"]:not(:has(');
  });

  it('decouples LinkedIn News and Puzzles independently via :has()', () => {
    const newsOnlyCss = buildLinkedInCss('home-feed', {
      ...DEFAULT_SETTINGS,
      hideNews: true,
      hidePuzzles: false,
      hideSidebarRecommendations: false,
    });
    expect(newsOnlyCss).toContain('#feed-news-module:not(:has(');
    expect(newsOnlyCss).toContain('#feed-news-module > :not(');
    expect(newsOnlyCss).not.toContain('#games-entrypoints-module,\n');

    const puzzlesOnlyCss = buildLinkedInCss('home-feed', {
      ...DEFAULT_SETTINGS,
      hideNews: false,
      hidePuzzles: true,
      hideSidebarRecommendations: false,
    });
    expect(puzzlesOnlyCss).toContain('#games-entrypoints-module');
    expect(puzzlesOnlyCss).not.toContain('#feed-news-module:not(:has');
  });

  it('never hides feed or puzzles on /games/ and leaves direct posts & messaging untouched', () => {
    const gamesCss = buildLinkedInCss('games', { ...DEFAULT_SETTINGS });
    expect(gamesCss).toBe('');

    const otherCss = buildLinkedInCss('other', {
      ...DEFAULT_SETTINGS,
      hidePuzzles: false,
    });
    expect(otherCss).toBe('');
  });
});
