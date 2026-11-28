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
        <div class="share-box-feed-entry__closed-share-box">
          <button id="start-post-btn" type="button">Start a post</button>
        </div>
        <div class="scaffold-finite-scroll" data-testid="mainFeed">
          <div data-view-name="feed-full-update" data-urn="urn:li:activity:101">
            <div class="update-components-actor">
              <a class="update-components-actor__title" href="/in/alice-engineer/">
                <span aria-hidden="true">Alice Engineer</span>
              </a>
              <span class="update-components-actor__sub-description">1h</span>
            </div>
            <div class="update-components-text">Alice's real engineering post</div>
          </div>
          <div class="feed-shared-update-v2" data-urn="urn:li:activity:102">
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
        <article class="nt-card" data-id="urn:li:fsd_notificationCard:2">
          <a href="/in/bob-recruiter/"><strong>Bob Recruiter</strong> sent a note</a>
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
    executablePath: '/usr/bin/google-chrome',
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

test.describe('Stop LI Slop Chrome MV3 Extension E2E', () => {
  test('Full Block, DNR ruleset toggle, Per-post gate, Author Whitelist, Notifications, and Direct Post Links', async () => {
    const { context, extensionId } = await launchWithExtension();
    try {
      await setupLinkedInRoutes(context);
      const page: Page = context.pages()[0] ?? (await context.newPage());

      // 1. Default Full Block on /feed/
      await test.step('Full Block on /feed/ + DNR + compact bar + page theme sync', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await expect(page.locator('#start-post-btn')).toBeVisible();
        await expect(page.locator('#msg-overlay')).toBeVisible();
        await expect(page.locator('.sls-placeholder-card')).toBeVisible();
        await expect(page.locator('[data-testid="mainFeed"]')).toBeHidden();

        const box = await page.locator('.sls-placeholder-card').boundingBox();
        expect(box).not.toBeNull();
        expect(box!.height).toBeLessThan(90);

        await expect(page.locator('html')).toHaveAttribute('data-sls-page-theme', 'light');
        await page.evaluate(() => document.documentElement.classList.add('theme--dark'));
        await expect(page.locator('html')).toHaveAttribute('data-sls-page-theme', 'dark');
        await page.evaluate(() => {
          document.documentElement.classList.remove('theme--dark');
          document.documentElement.classList.add('theme--light');
        });
        await expect(page.locator('html')).toHaveAttribute('data-sls-page-theme', 'light');

        await expect(page.locator('#feed-news-module')).toBeHidden();
        await expect(page.locator('.games-entrypoints-module')).toBeHidden();
        await expect(page.locator('.feed-follows-module')).toBeHidden();

        const mainFeedFailed = await page.evaluate(async () => {
          try {
            await fetch('https://www.linkedin.com/voyager/api/graphql?queryId=voyagerFeedDashMainFeed.v1');
            return false;
          } catch {
            return true;
          }
        });
        expect(mainFeedFailed).toBe(true);

        const singlePostAllowed = await page.evaluate(async () => {
          const res = await fetch(
            'https://www.linkedin.com/voyager/api/graphql?queryId=voyagerFeedDashFeedUpdate.v1'
          );
          return res.ok;
        });
        expect(singlePostAllowed).toBe(true);

        const messagingAllowed = await page.evaluate(async () => {
          const res = await fetch('https://www.linkedin.com/voyager/api/messaging/conversations');
          return res.ok;
        });
        expect(messagingAllowed).toBe(true);
      });

      // 2. Direct post URL & highlightedUpdateUrn & /messaging/ stay completely functional
      await test.step('Direct post links and messaging stay untouched', async () => {
        await page.goto('https://www.linkedin.com/feed/update/urn:li:activity:999/');
        await expect(page.locator('#direct-post-body')).toBeVisible();
        await expect(page.locator('.sls-placeholder-card')).toHaveCount(0);

        await page.goto('https://www.linkedin.com/feed/?highlightedUpdateUrn=urn:li:activity:999');
        await expect(page.locator('#direct-post-body')).toBeVisible();
        await expect(page.locator('.sls-placeholder-card')).toHaveCount(0);

        await page.goto('https://www.linkedin.com/messaging/');
        await expect(page.locator('#messaging-app')).toBeVisible();
      });

      // 3. Notifications are untouched in default Full Block
      await test.step('Notifications untouched in default Full Block', async () => {
        await page.goto('https://www.linkedin.com/notifications/');
        await expect(page.locator('[data-sls-gated]')).toHaveCount(0);
        await expect(page.locator('article.nt-card').first()).toBeVisible();
      });

      // 4. Switch to Per-post gate via the calm card button on /feed/
      const popupPage = await context.newPage();
      await test.step('Switch to Per-post gate and verify DNR unblocks', async () => {
        await page.goto('https://www.linkedin.com/feed/');
        await page.locator('.sls-placeholder-card button').click();

        await expect(page.locator('.sls-placeholder-card')).toHaveCount(0);
        await expect(page.locator('[data-sls-gated="collapsed"]')).toHaveCount(3);
        await expect(page.locator('#sdui-post-103 .sls-gate-title')).toHaveText('SDUI Author');

        await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
        const activeRulesetsInGate = await popupPage.evaluate(() =>
          chrome.declarativeNetRequest.getEnabledRulesets()
        );
        expect(activeRulesetsInGate).toEqual([]);

        const mainFeedAllowedInGate = await page.evaluate(async () => {
          const res = await fetch(
            'https://www.linkedin.com/voyager/api/graphql?queryId=voyagerFeedDashMainFeed.v1'
          );
          return res.ok;
        });
        expect(mainFeedAllowedInGate).toBe(true);
      });

      // 5. Open first post, verify content visible, then Hide it
      const post1 = page.locator('[data-urn="urn:li:activity:101"]');
      const post2 = page.locator('[data-urn="urn:li:activity:102"]');
      await test.step('Per-post Open and Hide', async () => {
        await expect(post1.locator('.update-components-text')).toBeHidden();
        await post1.locator('.sls-btn-open').click();
        await expect(post1.locator('.update-components-text')).toBeVisible();
        await expect(post2.locator('.feed-shared-update-v2__description')).toBeHidden();
        await post1.locator('.sls-btn-hide').click();
        await expect(post1.locator('.update-components-text')).toBeHidden();
      });

      // 6. 1-click + Whitelist on Alice Engineer auto-opens across reloads in Per-post gate
      await test.step('1-click Whitelist auto-opens across reloads', async () => {
        await post1.locator('.sls-btn-whitelist').click();
        await expect(post1).toHaveAttribute('data-sls-gated', 'open');
        await page.reload();
        await expect(page.locator('[data-urn="urn:li:activity:101"]')).toHaveAttribute(
          'data-sls-gated',
          'open'
        );
        await expect(page.locator('[data-urn="urn:li:activity:102"]')).toHaveAttribute(
          'data-sls-gated',
          'collapsed'
        );
      });

      // 7. Notifications are gated in Per-post gate mode, and Alice's notification auto-opens
      await test.step('Notifications gated in Per-post mode with Whitelist', async () => {
        await page.goto('https://www.linkedin.com/notifications/');
        await expect(page.locator('[data-id="urn:li:fsd_notificationCard:1"]')).toHaveAttribute(
          'data-sls-gated',
          'open'
        );
        await expect(page.locator('[data-id="urn:li:fsd_notificationCard:2"]')).toHaveAttribute(
          'data-sls-gated',
          'collapsed'
        );
      });

      // 8. Popup controls: toggle News and Puzzles independently, remove whitelist chip, switch back to Full Block
      await test.step('Popup controls and re-enable Full Block DNR', async () => {
        await popupPage.bringToFront();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(1);
        await popupPage.locator('#opt-hide-news').uncheck();
        await popupPage.locator('.wl-chip-remove').click();
        await expect(popupPage.locator('.wl-chip')).toHaveCount(0);

        await page.goto('https://www.linkedin.com/feed/');
        await expect(page.locator('#feed-news-module .news-list')).toBeVisible();
        await expect(page.locator('#games-entrypoints-module')).toBeHidden();

        // Now hide News and show Puzzles independently (even though Puzzles is nested inside #feed-news-module)
        await popupPage.locator('#opt-hide-news').check();
        await popupPage.locator('#opt-hide-puzzles').uncheck();
        await expect(page.locator('#feed-news-module .news-list')).toBeHidden();
        await expect(page.locator('#games-entrypoints-module')).toBeVisible();

        await popupPage.locator('.seg-btn[data-mode="full-block"]').click();
        await expect(page.locator('.sls-placeholder-card')).toBeVisible();
        const activeRulesetsInFullBlock = await popupPage.evaluate(() =>
          chrome.declarativeNetRequest.getEnabledRulesets()
        );
        expect(activeRulesetsInFullBlock).toEqual(['feed_block_rules']);
      });
    } finally {
      await context.close();
    }
  });
});
