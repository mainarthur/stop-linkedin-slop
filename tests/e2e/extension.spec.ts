import fs from 'node:fs';
import path from 'node:path';
import { BrowserContext, Page, chromium, expect, test } from '@playwright/test';

const EXTENSION_PATH = path.resolve(process.cwd(), 'dist/chrome');

function homeFeedHtml(lang = 'en', promotedLabel = 'Promoted'): string {
  return `<!doctype html>
<html lang="${lang}">
  <head><meta charset="utf-8"><title>Feed | LinkedIn</title></head>
  <body>
    <header id="global-nav"><nav><a href="/messaging/">Messaging</a><a href="/jobs/">Jobs</a></nav></header>
    <div class="scaffold-layout">
      <aside class="scaffold-layout__sidebar">Profile Summary</aside>
      <main class="scaffold-layout__main">
        <div class="scaffold-finite-scroll" data-testid="mainFeed">
          <div role="listitem" class="_share_box_item">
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
            <div class="update-components-text">Alice's real engineering post</div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:102" id="post-ad">
            <div class="feed-shared-actor">
              <a href="/company/sponsored-slop/"><span class="feed-shared-actor__name">Sponsored Slop</span></a>
              <span class="feed-shared-actor__sub-description">${promotedLabel}</span>
            </div>
            <div class="feed-shared-update-v2__description">Promoted ad content</div>
          </div>
          <div role="listitem" class="_hashed_sdui_card" id="sdui-post-103">
            <div class="_hashed_hdr">
              <a href="/in/sdui-author/"><span>SDUI Author</span><span> • 1st</span></a>
            </div>
            <div class="_hashed_body">Modern React SDUI post without data-urn</div>
            <div class="_hashed_actions">
              <button type="button" aria-label="Like">Like</button>
            </div>
          </div>
          <div role="listitem" id="wrapped-outer">
            <div data-view-name="feed-full-update" data-urn="urn:li:activity:104" id="wrapped-post">
              <div class="update-components-actor">
                <a class="update-components-actor__title" href="/in/wrapped-author/">
                  <span aria-hidden="true">Wrapped Author</span>
                </a>
              </div>
              <div class="update-components-text" id="wrapped-post-body">Wrapped post content</div>
              <div data-urn="urn:li:share:999" id="quoted-repost">
                <a href="/in/quoted-author/">Quoted Author</a>
                <p id="quoted-repost-body">Quoted repost content</p>
              </div>
            </div>
          </div>
          <div role="listitem" class="_hashed_sdui_card" id="post-long-name">
            <div class="_hashed_hdr">
              <a href="/in/very-long-author-profile-slug-with-many-words-1234567890/">
                <div>Very Long Author Name That Should Truncate Cleanly Without Breaking Layout Or Chips</div>
                <div>Chief Principal Distinguished Architect | Building Global Platforms | Hiring Everywhere</div>
              </a>
            </div>
            <div class="_hashed_body">Long author post body</div>
            <div class="_hashed_actions">
              <button type="button" aria-label="Like">Like</button>
            </div>
          </div>
        </div>
      </main>
      <aside class="scaffold-layout__aside">
        <section id="feed-news-module">
          <div class="news-list"><h2>LinkedIn News</h2><p>Top stories</p></div>
          <section id="games-entrypoints-module" class="games-entrypoints-module">
            <h2 id="games-entrypoints-module__title-today-puzzles">Today's puzzle</h2>
            <a href="/games">Play</a>
          </section>
        </section>
        <section class="feed-follows-module"><h2>Add to your feed</h2></section>
      </aside>
    </div>
    <div id="msg-overlay">Messaging Overlay</div>
  </body>
</html>`;
}

function notificationsHtml(): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Notifications | LinkedIn</title></head>
  <body>
    <header id="global-nav"><nav>Nav</nav></header>
    <main class="scaffold-layout__main">
      <div class="nt-card-list">
        <article class="nt-card nt-card--unread" data-id="urn:li:fsd_notificationCard:1">
          <a href="/in/alice-engineer/"><strong>Alice Engineer</strong> shared a post</a>
        </article>
      </div>
    </main>
  </body>
</html>`;
}

function directPostHtml(): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Post | LinkedIn</title></head>
  <body>
    <main class="scaffold-layout__main">
      <div class="feed-shared-update-v2" data-urn="urn:li:activity:999">
        <div class="feed-shared-actor">
          <a href="/in/direct-author/"><span class="feed-shared-actor__name">Direct Author</span></a>
        </div>
        <div id="direct-post-body" class="feed-shared-update-v2__description">Direct post content always visible</div>
      </div>
    </main>
  </body>
</html>`;
}

function messagingHtml(): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Messaging | LinkedIn</title></head>
  <body>
    <main id="messaging-app"><h1>Messaging Inbox</h1></main>
  </body>
</html>`;
}

function gamesHtml(): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Games | LinkedIn</title></head>
  <body>
    <main class="scaffold-layout__main">
      <section id="games-entrypoints-module" class="games-entrypoints-module">
        <h1>Queens</h1>
      </section>
    </main>
  </body>
</html>`;
}

async function setupLinkedInRoutes(context: BrowserContext): Promise<void> {
  await context.route('https://www.linkedin.com/**', async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname.startsWith('/voyager/api/')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, query: url.search }),
      });
    }

    if (url.pathname.startsWith('/games')) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: gamesHtml() });
    }

    if (url.pathname.startsWith('/notifications')) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: notificationsHtml() });
    }

    if (
      url.pathname.startsWith('/feed/update/') ||
      url.searchParams.has('highlightedUpdateUrn')
    ) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: directPostHtml() });
    }

    if (url.pathname.startsWith('/messaging')) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: messagingHtml() });
    }

    if (url.searchParams.get('lang') === 'de') {
      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: homeFeedHtml('de', 'Anzeige'),
      });
    }

    return route.fulfill({ status: 200, contentType: 'text/html', body: homeFeedHtml() });
  });
}

function resolveChromeExecutable(): string | undefined {
  if (process.env.CHROME_PATH) {
    return process.env.CHROME_PATH;
  }
  const candidates = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function launchWithExtension(): Promise<{
  context: BrowserContext;
  extensionId: string;
}> {
  const executablePath = resolveChromeExecutable();
  const context = await chromium.launchPersistentContext('', {
    ...(executablePath ? { executablePath } : { channel: 'chromium' }),
    headless: true,
    ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--enable-unsafe-extension-debugging'],
  });
  const browser = context.browser();
  if (!browser) {
    throw new Error('Expected browser instance from persistent context');
  }
  const bcdp = await browser.newBrowserCDPSession();
  const { id } = (await bcdp.send('Extensions.loadUnpacked', {
    path: EXTENSION_PATH,
  })) as { id: string };
  return { context, extensionId: id };
}

test.describe('Stop LinkedIn Slop Skeleton-Overlay MV3 Extension E2E', () => {
  test('Full Block, zero DNR, Skeleton-Overlay Per-post hiding (Show/Hide/+ Whitelist), independent News/Puzzles, and Off mode', async () => {
    const { context, extensionId } = await launchWithExtension();
    try {
      await setupLinkedInRoutes(context);
      const page: Page = context.pages()[0] ?? (await context.newPage());

      // 1. Default Full Block on /feed/ shows compact placeholder, hides posts, zero DNR
      await test.step('Full Block on /feed/ shows placeholder and leaves API unblocked', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await expect(page.locator('#start-post-btn')).toBeVisible();
        await expect(page.locator('#msg-overlay')).toBeVisible();
        await expect(page.locator('.sls-placeholder-card')).toBeVisible();

        await expect(page.locator('#post-alice')).toBeHidden();
        await expect(page.locator('#post-ad')).toBeHidden();
        await expect(page.locator('#sdui-post-103')).toBeHidden();
        await expect(page.locator('#wrapped-post')).toBeHidden();

        // Zero LinkedIn window.localStorage footprint
        expect(await page.evaluate(() => window.localStorage.length)).toBe(0);

        await expect(page.locator('#feed-news-module')).toBeHidden();
        await expect(page.locator('#games-entrypoints-module')).toBeHidden();
        await expect(page.locator('.feed-follows-module')).toBeHidden();

        // Zero network interception: Voyager API requests are untouched
        const mainFeedOk = await page.evaluate(async () => {
          const res = await fetch(
            'https://www.linkedin.com/voyager/api/graphql?queryId=voyagerFeedDashMainFeed.v1'
          );
          return res.ok;
        });
        expect(mainFeedOk).toBe(true);
      });

      // 2. Direct post URL, highlightedUpdateUrn, /notifications/, /messaging/, and /games/ remain intact
      await test.step('Direct posts, notifications, messaging, and /games/ remain functional', async () => {
        await page.goto('https://www.linkedin.com/feed/update/urn:li:activity:999/');
        await expect(page.locator('#direct-post-body')).toBeVisible();

        await page.goto('https://www.linkedin.com/feed/?highlightedUpdateUrn=urn:li:activity:999');
        await expect(page.locator('#direct-post-body')).toBeVisible();

        await page.goto('https://www.linkedin.com/notifications/');
        await expect(page.locator('article.nt-card').first()).toBeVisible();

        await page.goto('https://www.linkedin.com/messaging/');
        await expect(page.locator('#messaging-app')).toBeVisible();

        await page.goto('https://www.linkedin.com/games/queens/');
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();
      });

      // 3. Switch via popup to Per-post hiding & verify Skeleton Overlay Show/Hide/+ Whitelist + analytics
      const popupPage = await context.newPage();
      await test.step('Per-post hiding renders skeleton overlays with Show, Hide, and + Whitelist', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);

        await expect(popupPage.locator('#section-stats')).toBeVisible();
        await expect(popupPage.locator('#stat-days-label')).toHaveText(
          'Days without LinkedIn slop'
        );
        await expect(popupPage.locator('#stat-posts-label')).toHaveText('Posts hidden');
        await expect(popupPage.locator('#section-whitelist')).toBeHidden();

        await popupPage.locator('.seg-btn[data-mode="per-post"]').click();
        await expect(popupPage.locator('#section-whitelist')).toBeVisible();

        const aliceOverlay = page.locator('#post-alice > .sls-hide-overlay');
        await expect(aliceOverlay).toBeVisible();
        await expect(aliceOverlay.locator('.sls-skeleton')).toBeVisible();
        await expect(page.locator('#post-alice .update-components-text')).toBeHidden();
        await expect(page.locator('#post-ad > .sls-hide-overlay')).toBeVisible();
        await expect(page.locator('#sdui-post-103 > .sls-hide-overlay')).toBeVisible();

        // Debounced hidden-post counter persists to local stats and updates popup combined analytics
        await expect(popupPage.locator('#stat-days-label')).toHaveText(
          'Days without LinkedIn slop'
        );
        await expect(popupPage.locator('#stat-posts-label')).toHaveText('Posts hidden');
        await expect(popupPage.locator('#stat-posts-value')).not.toHaveText('0', {
          timeout: 3000,
        });

        // Click Show -> opens native post with slim top bar & Hide button
        await aliceOverlay.locator('.sls-btn-open').click();
        await expect(page.locator('#post-alice .update-components-text')).toBeVisible();
        const aliceBar = page.locator('#post-alice > .sls-hide-bar');
        await expect(aliceBar).toBeVisible();

        // Click Hide -> restores skeleton overlay
        await aliceBar.locator('.sls-btn-hide').click();
        await expect(aliceOverlay).toBeVisible();
        await expect(page.locator('#post-alice .update-components-text')).toBeHidden();

        // Click + Whitelist on SDUI post -> auto-opens and persists in popup
        await page.locator('#sdui-post-103 > .sls-hide-overlay .sls-btn-whitelist').click();
        await expect(page.locator('#sdui-post-103 ._hashed_body')).toBeVisible();
        await expect(
          page.locator('#sdui-post-103 > .sls-hide-bar .sls-btn-whitelist.is-active')
        ).toBeVisible();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(1);

        // Nested wrapped post + quoted repost stay visible once opened
        const wrappedOverlay = page.locator('#wrapped-post > .sls-hide-overlay');
        await expect(wrappedOverlay).toBeVisible();
        await expect(page.locator('#wrapped-post-body')).toBeHidden();
        await wrappedOverlay.locator('.sls-btn-open').click();
        await expect(page.locator('#wrapped-post-body')).toBeVisible();
        await expect(page.locator('#quoted-repost-body')).toBeVisible();

        // Long author name & slug stay bounded inside overlay card and popup chip (desktop + mobile)
        const longOverlay = page.locator('#post-long-name > .sls-hide-overlay');
        await expect(longOverlay).toBeVisible();
        const titleOverflow = await longOverlay.evaluate((el) => {
          const card = el.querySelector('.sls-overlay-card') as HTMLElement;
          const title = el.querySelector('.sls-hide-title') as HTMLElement;
          return title.getBoundingClientRect().right > card.getBoundingClientRect().right + 1;
        });
        expect(titleOverflow).toBe(false);

        await longOverlay.locator('.sls-btn-whitelist').click();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(2);

        await popupPage.setViewportSize({ width: 348, height: 600 });
        const popupOverflow = await popupPage.evaluate(() => {
          const doc = document.documentElement;
          const chip = document.querySelectorAll('.wl-chip')[1] as HTMLElement;
          const removeBtn = chip.querySelector('.wl-chip-remove') as HTMLElement;
          return (
            doc.scrollWidth > doc.clientWidth ||
            removeBtn.getBoundingClientRect().right > doc.clientWidth + 1
          );
        });
        expect(popupOverflow).toBe(false);

        // Clean up extra long-name whitelist entry so Off-mode checks remain clean
        await popupPage.locator('.wl-chip-remove').nth(1).click();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(1);
      });

      // 4. Open Settings & Backup drawer and verify independent News vs Puzzles toggles
      await test.step('Independent News and Puzzles toggles', async () => {
        await popupPage.locator('#settings-drawer-summary').click();
        await expect(popupPage.locator('#settings-drawer')).toHaveAttribute('open', '');

        await popupPage.locator('#opt-hide-news').uncheck();
        await expect(page.locator('#feed-news-module .news-list')).toBeVisible();
        await expect(page.locator('#games-entrypoints-module')).toBeHidden();

        await popupPage.locator('#opt-hide-news').check();
        await popupPage.locator('#opt-hide-puzzles').uncheck();
        await expect(page.locator('#feed-news-module .news-list')).toBeHidden();
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();
      });

      // 5. Mobile notification overlay layout (390x844)
      await test.step('Mobile viewport notification overlay renders cleanly without clipping Show', async () => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('https://www.linkedin.com/notifications/');
        const notifCard = page.locator('article.nt-card').first();
        const showBtn = notifCard.locator('.sls-hide-overlay .sls-btn-open');
        await expect(showBtn).toBeVisible();
        await showBtn.click();
        await expect(notifCard.locator('strong')).toBeVisible();
        await expect(notifCard.locator('.sls-hide-bar .sls-btn-hide')).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 800 });
      });

      // 6. Language switching (Arabic RTL) & auto-detection of localized German LinkedIn DOM
      await test.step('Internationalization: RTL Arabic popup/overlays and German DOM detection', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await popupPage.locator('#opt-language').selectOption('ar');
        await expect(popupPage.locator('html')).toHaveAttribute('dir', 'rtl');
        await expect(page.locator('#post-alice > .sls-hide-overlay')).toHaveAttribute('dir', 'rtl');
        await expect(page.locator('#post-alice > .sls-hide-overlay .sls-btn-open')).toHaveText(
          'إظهار'
        );

        await popupPage.locator('#opt-language').selectOption('auto');
        await expect(popupPage.locator('html')).toHaveAttribute('dir', 'ltr');

        await page.goto('https://www.linkedin.com/feed/?lang=de');
        await expect(page.locator('#post-ad > .sls-hide-overlay')).toHaveAttribute('lang', 'de');
        await expect(
          page.locator('#post-ad > .sls-hide-overlay .sls-badge-promoted')
        ).toHaveText('Anzeige');
        await expect(page.locator('#post-ad > .sls-hide-overlay .sls-btn-open')).toHaveText(
          'Anzeigen'
        );
      });

      // 7. Off mode removes all overlays/bars & reveals native posts
      await test.step('Off mode removes all overlays and bars', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await popupPage.locator('.seg-btn[data-mode="off"]').click();
        await expect(page.locator('[data-sls-ui="true"]')).toHaveCount(0);
        await expect(page.locator('#post-alice .update-components-text')).toBeVisible();
        await expect(page.locator('#post-ad .feed-shared-update-v2__description')).toBeVisible();
        await expect(page.locator('#sdui-post-103 ._hashed_body')).toBeVisible();
        await expect(page.locator('#post-long-name ._hashed_body')).toBeVisible();
        await expect(page.locator('#feed-news-module .news-list')).toBeVisible();
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();
      });
    } finally {
      await context.close();
    }
  });
});
