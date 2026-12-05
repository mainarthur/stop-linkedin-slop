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

describe('ContentEngine with Skeleton Overlay hiding', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = '';
    window.history.replaceState({}, '', '/feed/');
  });

  it('renders compact Full Block placeholder and switches to per-post skeleton hiding on click', () => {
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
    expect(document.querySelectorAll('.sls-hide-overlay')).toHaveLength(2);
    engine.stop();
  });

  it('renders skeleton overlays with Show and + Whitelist on desktop and mobile posts, and toggles to Hide', () => {
    mountFeedDom();
    const settings: ExtensionSettings = { ...DEFAULT_SETTINGS, mode: 'per-post' };
    const engine = new ContentEngine(document, settings);
    engine.reconcile();

    const desktopPost = document.getElementById('post-alice')!;
    const mobilePost = document.getElementById('mobile-post-bob')!;

    expect(desktopPost.getAttribute('data-sls-hidden')).toBe('collapsed');
    expect(mobilePost.getAttribute('data-sls-hidden')).toBe('collapsed');

    const overlay = desktopPost.querySelector('.sls-hide-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.querySelector('.sls-skeleton')).not.toBeNull();
    expect(overlay?.querySelectorAll('.sls-skel-line').length).toBeGreaterThanOrEqual(4);
    expect(overlay?.textContent).toContain('Alice Engineer');

    const showBtn = overlay?.querySelector('.sls-btn-open') as HTMLButtonElement;
    expect(showBtn.textContent).toBe('Show');
    showBtn.click();

    expect(desktopPost.getAttribute('data-sls-hidden')).toBe('open');
    expect(desktopPost.querySelector('.sls-hide-overlay')).toBeNull();
    const openBar = desktopPost.querySelector('.sls-hide-bar');
    expect(openBar).not.toBeNull();

    const hideBtn = openBar?.querySelector('.sls-btn-hide') as HTMLButtonElement;
    expect(hideBtn.textContent).toBe('Hide');
    hideBtn.click();

    expect(desktopPost.getAttribute('data-sls-hidden')).toBe('collapsed');
    expect(desktopPost.querySelector('.sls-hide-overlay .sls-skeleton')).not.toBeNull();
    engine.stop();
  });

  it('auto-opens posts matching the whitelist and updates when + Whitelist is clicked', () => {
    mountFeedDom();
    const settings: ExtensionSettings = { ...DEFAULT_SETTINGS, mode: 'per-post' };
    const engine = new ContentEngine(document, settings);
    engine.reconcile();

    const mobilePost = document.getElementById('mobile-post-bob')!;
    expect(mobilePost.getAttribute('data-sls-hidden')).toBe('collapsed');

    const wlBtn = mobilePost.querySelector('.sls-btn-whitelist') as HTMLButtonElement;
    expect(wlBtn.textContent).toBe('+ Whitelist');
    wlBtn.click();

    expect(mobilePost.getAttribute('data-sls-hidden')).toBe('open');
    const wlActiveBtn = mobilePost.querySelector('.sls-btn-whitelist.is-active');
    expect(wlActiveBtn?.textContent).toBe('✓ Whitelisted');
    expect(wlActiveBtn?.getAttribute('aria-pressed')).toBe('true');
    engine.stop();
  });

  it('masks + Whitelist on collapsed cards when hideAuthorNames is enabled and writes zero localStorage', () => {
    if (!window.localStorage) {
      const storage = new Map<string, string>();
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
          get length() {
            return storage.size;
          },
          clear: () => storage.clear(),
          getItem: (key: string) => storage.get(key) ?? null,
          key: (index: number) => Array.from(storage.keys())[index] ?? null,
          removeItem: (key: string) => {
            storage.delete(key);
          },
          setItem: (key: string, value: string) => {
            storage.set(key, String(value));
          },
        },
      });
    }
    window.localStorage.clear();
    mountFeedDom();
    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      hideAuthorNames: true,
    });
    engine.reconcile();

    const desktopPost = document.getElementById('post-alice')!;
    expect(desktopPost.querySelector('.sls-hide-title')?.textContent).toBe('Hidden post');
    expect(desktopPost.querySelector('.sls-btn-whitelist')).toBeNull();
    expect(window.localStorage.length).toBe(0);

    (desktopPost.querySelector('.sls-btn-open') as HTMLButtonElement).click();
    expect(desktopPost.getAttribute('data-sls-hidden')).toBe('open');
    expect(desktopPost.querySelector('.sls-hide-title')?.textContent).toBe('Alice Engineer');
    expect(desktopPost.querySelector('.sls-btn-whitelist')?.textContent).toBe('+ Whitelist');
    expect(window.localStorage.length).toBe(0);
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
      hideNotificationsInPerPost: true,
    });
    engine.reconcile();

    const card = document.querySelector('.nt-card')!;
    expect(card.getAttribute('data-sls-hidden')).toBe('collapsed');
    expect(card.getAttribute('data-sls-kind')).toBe('notification');
    expect(card.querySelector('.sls-hide-overlay .sls-unread-dot')).not.toBeNull();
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
    expect(document.querySelectorAll('.sls-hide-overlay')).toHaveLength(2);

    engine.setSettings({ ...DEFAULT_SETTINGS, mode: 'off' });
    expect(document.querySelectorAll('[data-sls-ui="true"]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-sls-hidden]')).toHaveLength(0);
    engine.stop();
  });

  it('adapts overlay language & RTL direction from <html lang> in auto mode and explicit language overrides', () => {
    mountFeedDom();
    document.documentElement.lang = 'ar';
    const engine = new ContentEngine(document, {
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      language: 'auto',
    });
    engine.reconcile();

    const overlay = document.querySelector('#post-alice > .sls-hide-overlay') as HTMLElement;
    expect(overlay.getAttribute('dir')).toBe('rtl');
    expect(overlay.getAttribute('lang')).toBe('ar');
    expect(overlay.querySelector('.sls-btn-open')?.textContent).toBe('إظهار');

    engine.setSettings({
      ...DEFAULT_SETTINGS,
      mode: 'per-post',
      language: 'de',
    });
    const updatedOverlay = document.querySelector('#post-alice > .sls-hide-overlay') as HTMLElement;
    expect(updatedOverlay.getAttribute('dir')).toBe('ltr');
    expect(updatedOverlay.getAttribute('lang')).toBe('de');
    expect(updatedOverlay.querySelector('.sls-btn-open')?.textContent).toBe('Anzeigen');

    document.documentElement.removeAttribute('lang');
    engine.stop();
  });
});
