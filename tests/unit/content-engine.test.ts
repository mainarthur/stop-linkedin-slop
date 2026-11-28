import { beforeEach, describe, expect, it } from 'vitest';
import { ContentEngine } from '../../src/content/index';
import { DEFAULT_SETTINGS, ExtensionSettings } from '../../src/shared/settings';
import { parseWhitelistInput } from '../../src/shared/whitelist';

function buildClassicAndSduiHomeDom(): string {
  return `
    <header id="global-nav"><nav>Nav Search Messaging</nav></header>
    <div class="scaffold-layout">
      <aside class="scaffold-layout__sidebar">Left Profile Card</aside>
      <main class="scaffold-layout__main">
        <div class="share-box-feed-entry__closed-share-box">
          <button>Start a post</button>
        </div>
        <div class="scaffold-finite-scroll" data-testid="mainFeed">
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:1">
            <div class="feed-shared-actor">
              <a href="/in/alice-dev/"><span class="feed-shared-actor__name">Alice Dev</span></a>
              <span class="feed-shared-actor__sub-description">2h</span>
            </div>
            <div class="feed-shared-update-v2__description">
              Excited to share I got promoted to Staff Engineer today!
            </div>
          </div>

          <div data-view-name="feed-full-update" data-urn="urn:li:activity:2">
            <div class="update-components-actor">
              <a class="update-components-actor__title" href="/company/slop-ads/">
                <span aria-hidden="true">Slop Ads Inc</span>
              </a>
              <span class="update-components-actor__sub-description">Promoted</span>
            </div>
            <div class="update-components-text">Buy AI slop now!</div>
          </div>

          <div class="feed-shared-update-v2" data-urn="urn:li:activity:3">
            <div class="feed-shared-header">Bob Mentor reposted this</div>
            <div class="feed-shared-actor">
              <a href="/in/bob-mentor/"><span class="feed-shared-actor__name">Bob Mentor</span></a>
            </div>
            <div class="feed-shared-update-v2" data-urn="urn:li:activity:nested-99">
              <div class="feed-shared-actor">
                <a href="/in/charlie/"><span class="feed-shared-actor__name">Charlie</span></a>
              </div>
              <div class="feed-shared-update-v2__description">Quoted inner post</div>
            </div>
          </div>
        </div>
      </main>
      <aside class="scaffold-layout__aside">
        <section id="feed-news-module"><h2>LinkedIn News</h2></section>
        <section class="games-entrypoints-module"><h2>Today's puzzle</h2><a href="/games">Play</a></section>
        <section class="feed-follows-module"><h2>Add to your feed</h2></section>
      </aside>
    </div>
    <div id="msg-overlay">Messaging Overlay</div>
  `;
}

function buildNotificationsDom(): string {
  return `
    <header id="global-nav"><nav>Notifications</nav></header>
    <main class="scaffold-layout__main">
      <div class="nt-card-list">
        <article class="nt-card nt-card--unread" data-id="urn:li:fsd_notificationCard:1">
          <a href="/in/alice-dev/"><strong>Alice Dev</strong> posted a new article</a>
        </article>
        <div data-view-name="notification-card" data-id="urn:li:fsd_notificationCard:2">
          <a href="/in/dave-user/"><strong>Dave User</strong> viewed your profile</a>
        </div>
      </div>
    </main>
  `;
}

function setUrl(pathWithQuery: string): void {
  window.history.replaceState({}, '', pathWithQuery);
}

describe('ContentEngine DOM integration', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-sls-route');
    document.documentElement.removeAttribute('data-sls-mode');
    localStorage.clear();
  });

  it('blocks home-feed in Full Block mode while keeping Start a post, nav, and messaging intact', () => {
    setUrl('/feed/');
    document.body.innerHTML = buildClassicAndSduiHomeDom();

    const engine = new ContentEngine(document, { ...DEFAULT_SETTINGS });
    engine.reconcile();

    expect(document.documentElement.getAttribute('data-sls-route')).toBe('home-feed');
    expect(document.documentElement.getAttribute('data-sls-mode')).toBe('full-block');
    expect(document.documentElement.getAttribute('data-sls-hide-news')).toBe('true');
    expect(document.documentElement.getAttribute('data-sls-hide-puzzles')).toBe('true');
    expect(document.documentElement.getAttribute('data-sls-hide-recs')).toBe('true');

    const placeholder = document.querySelector('.sls-placeholder-card');
    expect(placeholder).not.toBeNull();
    expect(placeholder?.textContent).toContain('Feed blocked');

    // Placeholder is inserted after Start a post composer, not replacing it
    const composer = document.querySelector('.share-box-feed-entry__closed-share-box');
    expect(composer?.nextElementSibling).toBe(placeholder);

    // Right rail modules are tagged individually
    expect(document.querySelector('#feed-news-module')?.getAttribute('data-sls-rail')).toBe('news');
    expect(
      document.querySelector('.games-entrypoints-module')?.getAttribute('data-sls-rail')
    ).toBe('puzzles');
    expect(document.querySelector('.feed-follows-module')?.getAttribute('data-sls-rail')).toBe(
      'recommendations'
    );

    // Clicking Switch to Per-post gate switches mode and gates posts
    const switchBtn = placeholder?.querySelector('button') as HTMLButtonElement;
    switchBtn.click();

    expect(document.documentElement.getAttribute('data-sls-mode')).toBe('per-post');
    expect(document.querySelector('.sls-placeholder-card')).toBeNull();
    expect(document.querySelectorAll('.sls-gate-bar').length).toBe(3);

    engine.stop();
  });

  it('handles Per-post gate, Promoted header detection without body false positives, hideAuthorNames, nested reposts, and Open/Hide', () => {
    setUrl('/feed/');
    document.body.innerHTML = buildClassicAndSduiHomeDom();

    const settings: ExtensionSettings = {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
    };
    const engine = new ContentEngine(document, settings);
    engine.reconcile();

    // Nested repost must NOT be double-gated: 3 outer posts = 3 gate bars
    const outerCards = document.querySelectorAll('[data-sls-gated]');
    expect(outerCards.length).toBe(3);

    const card1 = document.querySelector('[data-urn="urn:li:activity:1"]') as HTMLElement;
    const card2 = document.querySelector('[data-urn="urn:li:activity:2"]') as HTMLElement;
    const card3 = document.querySelector('[data-urn="urn:li:activity:3"]') as HTMLElement;

    // Post 1 says "got promoted" in body text, NOT in header -> should NOT have Promoted badge
    expect(card1.dataset.slsGated).toBe('collapsed');
    expect(card1.querySelector('.sls-gate-title')?.textContent).toBe('Alice Dev');
    expect(card1.querySelector('.sls-badge-promoted')).toBeNull();

    // Post 2 has "Promoted" in actor sub-description -> MUST have Promoted badge
    expect(card2.dataset.slsGated).toBe('collapsed');
    expect(card2.querySelector('.sls-badge-promoted')?.textContent).toBe('Promoted');

    // Post 3 is a repost -> Repost badge, and nested activity:nested-99 is NOT gated separately
    expect(card3.querySelectorAll('.sls-gate-bar').length).toBe(1);
    expect(card3.querySelector('.sls-badge')?.textContent).toBe('Repost');

    // Click Open on Post 1 only
    const openBtn1 = card1.querySelector('.sls-btn-open') as HTMLButtonElement;
    openBtn1.click();
    expect(card1.dataset.slsGated).toBe('open');
    expect(card2.dataset.slsGated).toBe('collapsed');
    expect(card1.querySelector('.sls-btn-hide')?.textContent).toBe('Hide');

    // Click Hide on Post 1
    (card1.querySelector('.sls-btn-hide') as HTMLButtonElement).click();
    expect(card1.dataset.slsGated).toBe('collapsed');

    // Hide author names mode hides author names on collapsed bars
    engine.setSettings({ ...settings, hideAuthorNames: true });
    expect(card1.querySelector('.sls-gate-title')?.textContent).toBe('Hidden post');

    engine.stop();
  });

  it('auto-opens whitelisted authors in Per-post gate mode only, supports 1-click whitelist toggle, and blocks ad name spoofing', () => {
    setUrl('/feed/');
    document.body.innerHTML = buildClassicAndSduiHomeDom();

    const aliceEntry = parseWhitelistInput('https://www.linkedin.com/in/alice-dev/')!;
    const spoofAdNameEntry = parseWhitelistInput('Slop Ads Inc')!;

    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      whitelist: [aliceEntry, spoofAdNameEntry],
    });
    engine.reconcile();

    const card1 = document.querySelector('[data-urn="urn:li:activity:1"]') as HTMLElement;
    const card2 = document.querySelector('[data-urn="urn:li:activity:2"]') as HTMLElement;
    const card3 = document.querySelector('[data-urn="urn:li:activity:3"]') as HTMLElement;

    expect(card1.dataset.slsGated).toBe('open');
    expect(card1.querySelector('.sls-badge-whitelisted')?.textContent).toBe('Whitelisted');
    // Promoted ad cannot bypass via display name match
    expect(card2.dataset.slsGated).toBe('collapsed');
    expect(card3.dataset.slsGated).toBe('collapsed');

    // Click 1-click "+ Whitelist" on Bob Mentor (card3)
    const wlBtn3 = card3.querySelector('.sls-btn-whitelist') as HTMLButtonElement;
    wlBtn3.click();
    expect(card3.dataset.slsGated).toBe('open');
    expect(card3.querySelector('.sls-btn-whitelist')?.textContent).toBe('✓ Whitelisted');

    // Switching to Full Block ignores whitelist and blocks 100%
    engine.setSettings({
      ...DEFAULT_SETTINGS,
      mode: 'full-block',
      whitelist: [aliceEntry],
    });
    expect(document.querySelectorAll('[data-sls-gated]').length).toBe(0);
    expect(document.querySelector('.sls-placeholder-card')).not.toBeNull();

    engine.stop();
  });

  it('gates newly appended infinite-scroll posts via MutationObserver', async () => {
    setUrl('/feed/');
    document.body.innerHTML = buildClassicAndSduiHomeDom();

    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
    });
    engine.start();

    const feed = document.querySelector('[data-testid="mainFeed"]')!;
    const newPost = document.createElement('div');
    newPost.setAttribute('data-view-name', 'feed-full-update');
    newPost.setAttribute('data-urn', 'urn:li:activity:999');
    newPost.innerHTML = `<div class="update-components-actor"><a href="/in/new-person/">New Person</a></div>`;
    feed.appendChild(newPost);

    await new Promise((r) => setTimeout(r, 40));
    expect(newPost.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(newPost.querySelector('.sls-gate-title')?.textContent).toBe('New Person');

    engine.stop();
  });

  it('gates /notifications/ in Per-post mode with unread dots, and leaves it unblocked in default Full Block', () => {
    setUrl('/notifications/');
    document.body.innerHTML = buildNotificationsDom();

    const engine = new ContentEngine(document, { ...DEFAULT_SETTINGS, mode: 'full-block' });
    engine.reconcile();

    expect(document.documentElement.getAttribute('data-sls-route')).toBe('notifications');
    expect(document.documentElement.getAttribute('data-sls-gate-notifs')).toBe('false');
    expect(document.querySelectorAll('[data-sls-gated]').length).toBe(0);

    // Switch to per-post gate -> notifications are gated and unread dot is preserved
    engine.setSettings({ ...DEFAULT_SETTINGS, mode: 'per-post' });
    expect(document.documentElement.getAttribute('data-sls-gate-notifs')).toBe('true');
    const notifs = document.querySelectorAll('[data-sls-gated="collapsed"]');
    expect(notifs.length).toBe(2);
    expect(notifs[0].querySelector('.sls-unread-dot')).not.toBeNull();
    expect(notifs[1].querySelector('.sls-unread-dot')).toBeNull();

    // Direct post link /feed/?highlightedUpdateUrn=... clears all gates
    setUrl('/feed/?highlightedUpdateUrn=urn:li:activity:1');
    engine.checkRouteAndReconcile();
    expect(document.documentElement.getAttribute('data-sls-route')).toBe('other');
    expect(document.querySelectorAll('[data-sls-gated]').length).toBe(0);

    engine.stop();
  });

  it('gates pure modern React SDUI hashed-class feed posts ([role="listitem"]) without touching Start a post, and restores bar if React removes it', async () => {
    setUrl('/feed/');
    document.body.innerHTML = `
      <main class="_main">
        <div data-testid="mainFeed" componentkey="FeedType_MAIN_FEED_1">
          <div role="listitem" class="_x1a2b">
            <div data-view-name="share-box-feed-entry"><button type="button">Start a post</button></div>
          </div>
          <div role="listitem" class="_x3c4d" id="sdui-post-1">
            <div class="_hdr">
              <a href="/in/jane-sdui/"><img alt="Jane SDUI" src="avatar.jpg" /></a>
              <a href="/in/jane-sdui/"><span>Jane SDUI</span><span> • 1st</span></a>
              <span>2h</span>
            </div>
            <div class="_body">
              <p>Excited I got promoted to Principal Engineer!</p>
            </div>
            <div class="_actions">
              <button type="button" aria-label="Like">Like</button>
              <button type="button" aria-label="Comment">Comment</button>
            </div>
          </div>
          <div role="listitem" class="_x5e6f" id="sdui-post-2">
            <div class="_hdr">
              <a href="/company/ad-corp/"><img alt="Ad Corp" src="logo.jpg" /></a>
              <a href="/company/ad-corp/"><span>Ad Corp</span></a>
              <span>Promoted</span>
            </div>
            <div class="_body"><p>Buy enterprise slop</p></div>
            <div class="_actions">
              <button type="button" aria-label="Reaction button state">Like</button>
            </div>
          </div>
          <div role="listitem" class="_x7g8h" id="show-more-row">
            <button type="button">Show more feed updates</button>
          </div>
        </div>
      </main>
    `;

    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
    });
    engine.start();

    // Only the 2 actual posts are gated; Start a post and Show more are untouched
    expect(document.querySelectorAll('[data-sls-gated="collapsed"]').length).toBe(2);

    const post1 = document.getElementById('sdui-post-1')!;
    const post2 = document.getElementById('sdui-post-2')!;
    const showMore = document.getElementById('show-more-row')!;

    expect(showMore.hasAttribute('data-sls-gated')).toBe(false);
    expect(post1.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(post1.querySelector('.sls-gate-title')?.textContent).toBe('Jane SDUI');
    expect(post1.querySelector('.sls-badge-promoted')).toBeNull();

    expect(post2.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(post2.querySelector('.sls-gate-title')?.textContent).toBe('Ad Corp');
    expect(post2.querySelector('.sls-badge-promoted')?.textContent).toBe('Promoted');

    // Simulate React hydration/re-render stripping .sls-gate-bar -> MutationObserver restores it
    post1.querySelector('.sls-gate-bar')?.remove();
    await new Promise((r) => setTimeout(r, 40));
    expect(post1.querySelector('.sls-gate-bar')).not.toBeNull();
    expect(post1.querySelector('.sls-gate-title')?.textContent).toBe('Jane SDUI');

    engine.stop();
  });

  it('decouples nested Puzzles inside #feed-news-module from LinkedIn News and leaves /games/ playable', () => {
    setUrl('/feed/');
    document.body.innerHTML = `
      <main class="scaffold-layout__main"></main>
      <aside class="scaffold-layout__aside">
        <section id="feed-news-module">
          <div class="news-header"><h2>LinkedIn News</h2></div>
          <ul class="news-stories"><li>Story 1</li></ul>
          <div id="games-entrypoints-module" class="games-entrypoints-module">
            <h2 id="games-entrypoints-module__title-today-puzzles">Today's puzzles</h2>
            <a href="/games/queens/">Queens</a>
          </div>
        </section>
      </aside>
    `;

    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      hideNews: true,
      hidePuzzles: false,
    });
    engine.reconcile();

    expect(document.getElementById('feed-news-module')?.getAttribute('data-sls-rail')).toBe(
      'news-and-puzzles'
    );
    expect(document.querySelector('.news-header')?.getAttribute('data-sls-rail')).toBe('news');
    expect(document.querySelector('.news-stories')?.getAttribute('data-sls-rail')).toBe('news');
    expect(
      document.getElementById('games-entrypoints-module')?.getAttribute('data-sls-rail')
    ).toBe('puzzles');
    expect(document.documentElement.getAttribute('data-sls-hide-news')).toBe('true');
    expect(document.documentElement.getAttribute('data-sls-hide-puzzles')).toBe('false');

    // Direct /games/ route always keeps puzzles playable
    setUrl('/games/queens/');
    engine.checkRouteAndReconcile();
    engine.setSettings({ ...DEFAULT_SETTINGS, hidePuzzles: true });
    expect(document.documentElement.getAttribute('data-sls-hide-puzzles')).toBe('false');
    expect(
      document.getElementById('games-entrypoints-module')?.hasAttribute('data-sls-puzzles-module')
    ).toBe(false);

    engine.stop();
  });
});
