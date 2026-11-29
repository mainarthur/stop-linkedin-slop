import path from 'node:path';
import { BrowserContext, Page, chromium, expect, test } from '@playwright/test';

const EXTENSION_PATH = path.resolve(process.cwd(), 'dist/chrome');

function homeFeedHtml(): string {
  return `<!doctype html>
<html>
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
              <span class="feed-shared-actor__sub-description">Promoted</span>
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

    return route.fulfill({ status: 200, contentType: 'text/html', body: homeFeedHtml() });
  });
}

async function launchWithExtension(): Promise<{
  context: BrowserContext;
  extensionId: string;
}> {
  const context = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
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

test.describe('Stop LI Slop Pure-CSS Chrome MV3 Extension E2E', () => {
  test('Pure CSS Full Block, zero DOM injection, zero DNR, Whitelist-only mode, independent News/Puzzles, and Off mode', async () => {
    const { context, extensionId } = await launchWithExtension();
    try {
      await setupLinkedInRoutes(context);
      const page: Page = context.pages()[0] ?? (await context.newPage());

      // 1. Default Full Block on /feed/ via pure USER CSS (zero injected DOM, zero network blocking)
      await test.step('Pure CSS Full Block on /feed/ without DOM injection or API blocking', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await expect(page.locator('#start-post-btn')).toBeVisible();
        await expect(page.locator('#msg-overlay')).toBeVisible();
        await expect(page.locator('[data-sls-ui]')).toHaveCount(0);

        await expect(page.locator('#post-alice')).toBeHidden();
        await expect(page.locator('#post-ad')).toBeHidden();
        await expect(page.locator('#sdui-post-103')).toBeHidden();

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

      // 3. Switch via popup to Whitelist-only mode & add Alice's profile URL
      const popupPage = await context.newPage();
      await test.step('Pure CSS Whitelist-only mode shows only whitelisted slugs', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);

        await popupPage.locator('.seg-btn[data-mode="whitelist-only"]').click();
        await popupPage.locator('#whitelist-input').fill('https://www.linkedin.com/in/alice-engineer/');
        await popupPage.locator('#whitelist-form button[type="submit"]').click();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(1);

        await expect(page.locator('#start-post-btn')).toBeVisible();
        await expect(page.locator('#post-alice')).toBeVisible();
        await expect(page.locator('#post-ad')).toBeHidden();
        await expect(page.locator('#sdui-post-103')).toBeHidden();
      });

      // 4. Independent News vs Puzzles toggles (even when Puzzles is nested inside #feed-news-module)
      await test.step('Independent News and Puzzles toggles', async () => {
        await popupPage.locator('#opt-hide-news').uncheck();
        await expect(page.locator('#feed-news-module .news-list')).toBeVisible();
        await expect(page.locator('#games-entrypoints-module')).toBeHidden();

        await popupPage.locator('#opt-hide-news').check();
        await popupPage.locator('#opt-hide-puzzles').uncheck();
        await expect(page.locator('#feed-news-module .news-list')).toBeHidden();
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();
      });

      // 5. Off mode restores all posts & widgets cleanly
      await test.step('Off mode removes all injected CSS', async () => {
        await popupPage.locator('.seg-btn[data-mode="off"]').click();
        await expect(page.locator('#post-alice')).toBeVisible();
        await expect(page.locator('#post-ad')).toBeVisible();
        await expect(page.locator('#sdui-post-103')).toBeVisible();
        await expect(page.locator('#feed-news-module .news-list')).toBeVisible();
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();
      });
    } finally {
      await context.close();
    }
  });
});
