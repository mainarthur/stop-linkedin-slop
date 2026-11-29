import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  EXPLICIT_FEED_POST_SELECTORS,
  FEED_CONTAINER_SELECTORS,
  NOTIFICATION_CARD_SELECTORS,
  extractNotificationMeta,
  extractPostMeta,
  findFeedPosts,
  findNotificationCards,
} from '../../src/content/selectors';

describe('LinkedIn DOM selectors & metadata extraction', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = '';
  });

  it('gives ownership and URN keys to explicit posts wrapped in [role="listitem"] and ignores quoted reposts', () => {
    document.body.innerHTML = `
      <main>
        <div data-testid="mainFeed">
          <div role="listitem" id="outer-wrapper">
            <div data-view-name="feed-full-update" data-urn="urn:li:activity:555" id="inner-post">
              <div class="update-components-actor">
                <a class="update-components-actor__title" href="/in/outer-author/">Outer Author</a>
              </div>
              <div class="update-components-text">Outer post text</div>
              <div data-urn="urn:li:share:777" id="quoted-repost">
                <a href="/in/quoted-author/">Quoted Author</a>
                <p>Quoted repost body</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const posts = findFeedPosts(document);
    expect(posts).toHaveLength(1);
    expect(posts[0].id).toBe('inner-post');

    const meta = extractPostMeta(posts[0]);
    expect(meta.key).toBe('urn:li:activity:555');
    expect(meta.authorName).toBe('Outer Author');
    expect(meta.authorSlug).toBe('in/outer-author');
  });

  it('drops multi-post wrappers without breaking nested explicit posts', () => {
    document.body.innerHTML = `
      <main>
        <div data-testid="mainFeed">
          <div role="listitem" id="multi-wrapper">
            <div data-urn="urn:li:activity:1">Post One by Alice</div>
            <div data-urn="urn:li:activity:2">Post Two by Bob</div>
          </div>
        </div>
      </main>
    `;

    const posts = findFeedPosts(document);
    expect(posts.map((p) => p.getAttribute('data-urn'))).toEqual([
      'urn:li:activity:1',
      'urn:li:activity:2',
    ]);
  });

  it('does not misclassify long SDUI post body text containing "Promoted" as an ad', () => {
    document.body.innerHTML = `
      <main>
        <div data-testid="mainFeed">
          <div role="listitem" id="sdui-card">
            <a href="/in/engineer/">Jane Engineer</a>
            <p class="_hashed_p">We just <span>Promoted</span> our new release to production across 12 regions today!</p>
            <button type="button" aria-label="Like">Like</button>
          </div>
        </div>
      </main>
    `;

    const posts = findFeedPosts(document);
    expect(posts).toHaveLength(1);
    const meta = extractPostMeta(posts[0]);
    expect(meta.isPromoted).toBe(false);
  });

  it('generates distinct notification keys for multiple notifications from the same actor', () => {
    document.body.innerHTML = `
      <main>
        <div role="list">
          <div role="listitem" id="notif-1">
            <a href="/in/alice-engineer/"><strong>Alice Engineer</strong> commented on your post</a>
          </div>
          <div role="listitem" id="notif-2">
            <a href="/in/alice-engineer/"><strong>Alice Engineer</strong> liked your reply</a>
          </div>
        </div>
      </main>
    `;

    const cards = findNotificationCards(document);
    expect(cards).toHaveLength(2);
    const meta1 = extractNotificationMeta(cards[0]);
    const meta2 = extractNotificationMeta(cards[1]);
    expect(meta1.key).not.toBe(meta2.key);
    expect(meta1.actorSlug).toBe('in/alice-engineer');
  });

  it('keeps key selector sets synchronized with src/content/content.css pre-paint shields', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/content/content.css'), 'utf8');

    for (const sel of FEED_CONTAINER_SELECTORS) {
      expect(css).toContain(sel);
    }
    for (const sel of [
      '[data-view-name="feed-full-update"]',
      '[data-testid="main-feed-activity-card"]',
      '.feed-shared-update-v2',
      'article.feed-card',
    ]) {
      expect(EXPLICIT_FEED_POST_SELECTORS).toContain(sel);
      expect(css).toContain(sel);
    }
    for (const sel of [
      'article.nt-card',
      'div.nt-card',
      'li.nt-card-list__item',
      '[data-id*="urn:li:fsd_notificationCard"]',
      '[data-view-name*="notification-card"]',
    ]) {
      expect(NOTIFICATION_CARD_SELECTORS).toContain(sel);
      expect(css).toContain(sel);
    }
  });
});
