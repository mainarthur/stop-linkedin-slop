import { beforeEach, describe, expect, it } from 'vitest';
import { ContentEngine } from '../../src/content/index';
import { DEFAULT_SETTINGS, ExtensionSettings } from '../../src/shared/settings';

function mountFeedDom(): void {
  document.documentElement.innerHTML = `
    <html>
      <body>
        <main class="scaffold-layout__main">
          <div class="scaffold-finite-scroll" data-testid="mainFeed">
            <div role="listitem">
              <div data-view-name="share-box-feed-entry">
                <button id="start-post-btn" type="button">Start a post</button>
              </div>
            </div>
            <div data-view-name="feed-full-update" data-urn="urn:li:activity:101" id="post-alice">
              <div class="update-components-actor">
                <a class="update-components-actor__title" href="/in/alice-engineer/">
                  <span aria-hidden="true">Alice Engineer</span>
                </a>
              </div>
              <div class="update-components-text">Alice engineering post</div>
            </div>
            <article class="feed-card" data-urn="urn:li:activity:202" id="mobile-post-bob">
              <a href="/mwlite/in/bob-mobile/">Bob Mobile</a>
              <p>Mobile web feed card</p>
            </article>
          </div>
        </main>
        <aside class="scaffold-layout__aside">
          <section id="feed-news-module">
            <div class="news-list"><h2>LinkedIn News</h2></div>
            <section id="games-entrypoints-module" class="games-entrypoints-module">
              <h2>Today's puzzle</h2>
              <a href="/games">Play</a>
            </section>
          </section>
          <section class="feed-follows-module"><h2>Add to your feed</h2></section>
        </aside>
      </body>
    </html>
  `;
}

describe('ContentEngine with Skeleton Overlay gate', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = '';
    window.history.replaceState({}, '', '/feed/');
  });

  it('renders compact Full Block placeholder and switches to per-post skeleton gate on click', () => {
    mountFeedDom();
    const engine = new ContentEngine(document, { ...DEFAULT_SETTINGS, mode: 'full-block' });
    engine.reconcile();

    expect(document.documentElement.getAttribute('data-sls-mode')).toBe('full-block');
    const card = document.querySelector('.sls-placeholder-card');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Feed blocked');

    const switchBtn = card?.querySelector('button') as HTMLButtonElement;
    switchBtn.click();

    expect(document.documentElement.getAttribute('data-sls-mode')).toBe('per-post');
    expect(document.querySelectorAll('.sls-gate-overlay')).toHaveLength(2);
    engine.stop();
  });

  it('renders skeleton overlays with Show and + Whitelist on desktop and mobile posts, and toggles to Hide', () => {
    mountFeedDom();
    const settings: ExtensionSettings = { ...DEFAULT_SETTINGS, mode: 'per-post' };
    const engine = new ContentEngine(document, settings);
    engine.reconcile();

    const desktopPost = document.getElementById('post-alice')!;
    const mobilePost = document.getElementById('mobile-post-bob')!;

    expect(desktopPost.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(mobilePost.getAttribute('data-sls-gated')).toBe('collapsed');

    const overlay = desktopPost.querySelector('.sls-gate-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.querySelector('.sls-skeleton')).not.toBeNull();
    expect(overlay?.querySelectorAll('.sls-skel-line').length).toBeGreaterThanOrEqual(4);
    expect(overlay?.textContent).toContain('Alice Engineer');

    const showBtn = overlay?.querySelector('.sls-btn-open') as HTMLButtonElement;
    expect(showBtn.textContent).toBe('Show');
    showBtn.click();

    expect(desktopPost.getAttribute('data-sls-gated')).toBe('open');
    expect(desktopPost.querySelector('.sls-gate-overlay')).toBeNull();
    const openBar = desktopPost.querySelector('.sls-gate-bar');
    expect(openBar).not.toBeNull();

    const hideBtn = openBar?.querySelector('.sls-btn-hide') as HTMLButtonElement;
    expect(hideBtn.textContent).toBe('Hide');
    hideBtn.click();

    expect(desktopPost.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(desktopPost.querySelector('.sls-gate-overlay .sls-skeleton')).not.toBeNull();
    engine.stop();
  });

  it('auto-opens posts matching the whitelist and updates when + Whitelist is clicked', () => {
    mountFeedDom();
    const settings: ExtensionSettings = { ...DEFAULT_SETTINGS, mode: 'per-post' };
    const engine = new ContentEngine(document, settings);
    engine.reconcile();

    const mobilePost = document.getElementById('mobile-post-bob')!;
    expect(mobilePost.getAttribute('data-sls-gated')).toBe('collapsed');

    const wlBtn = mobilePost.querySelector('.sls-btn-whitelist') as HTMLButtonElement;
    expect(wlBtn.textContent).toBe('+ Whitelist');
    wlBtn.click();

    expect(mobilePost.getAttribute('data-sls-gated')).toBe('open');
    expect(mobilePost.querySelector('.sls-badge-whitelisted')?.textContent).toBe('Whitelisted');
    engine.stop();
  });

  it('renders compact skeleton overlay on notifications when enabled', () => {
    window.history.replaceState({}, '', '/notifications/');
    document.documentElement.innerHTML = `
      <html>
        <body>
          <main>
            <article class="nt-card nt-card--unread" data-id="urn:li:fsd_notificationCard:1">
              <a href="/in/alice-engineer/"><strong>Alice Engineer</strong> shared a post</a>
            </article>
          </main>
        </body>
      </html>
    `;
    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      gateNotificationsInPerPost: true,
    });
    engine.reconcile();

    const card = document.querySelector('.nt-card')!;
    expect(card.getAttribute('data-sls-gated')).toBe('collapsed');
    expect(card.getAttribute('data-sls-kind')).toBe('notification');
    expect(card.querySelector('.sls-gate-overlay .sls-unread-dot')).not.toBeNull();
    expect(card.querySelector('.sls-btn-open')?.textContent).toBe('Show');
    engine.stop();
  });

  it('tags News and Puzzles independently and keeps /games/ unprotected', () => {
    mountFeedDom();
    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      hideNews: true,
      hidePuzzles: false,
    });
    engine.reconcile();

    expect(document.documentElement.getAttribute('data-sls-hide-news')).toBe('true');
    expect(document.documentElement.getAttribute('data-sls-hide-puzzles')).toBe('false');
    expect(document.getElementById('feed-news-module')?.getAttribute('data-sls-rail')).toBe(
      'news-and-puzzles'
    );
    expect(document.getElementById('games-entrypoints-module')?.getAttribute('data-sls-rail')).toBe(
      'puzzles'
    );

    window.history.replaceState({}, '', '/games/');
    engine.checkRouteAndReconcile();
    expect(document.documentElement.getAttribute('data-sls-hide-puzzles')).toBe('false');
    expect(
      document.getElementById('games-entrypoints-module')?.getAttribute('data-sls-puzzles-module')
    ).toBeNull();
    engine.stop();
  });

  it('removes all overlays and bars in Off mode', () => {
    mountFeedDom();
    const engine = new ContentEngine(document, { ...DEFAULT_SETTINGS, mode: 'per-post' });
    engine.reconcile();
    expect(document.querySelectorAll('.sls-gate-overlay')).toHaveLength(2);

    engine.setSettings({ ...DEFAULT_SETTINGS, mode: 'off' });
    expect(document.querySelectorAll('[data-sls-ui="true"]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-sls-gated]')).toHaveLength(0);
    engine.stop();
  });
});
