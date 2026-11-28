import { extractSlugFromUrl } from '../shared/whitelist';

export const FEED_CONTAINER_SELECTORS = [
  '[data-testid="mainFeed"]',
  '[componentkey*="MainFeed"]',
  'div[data-view-name="feed-container"]',
  '.scaffold-finite-scroll[data-finite-scroll-hotkey-context="FEED"]',
  'main.scaffold-layout__main .scaffold-finite-scroll',
  'main.scaffold-layout__main [role="feed"]',
] as const;

export const FEED_POST_SELECTORS = [
  'div[data-view-name="feed-full-update"]',
  '[data-testid="main-feed-activity-card"]',
  '.feed-shared-update-v2[data-urn]',
  'div[data-id^="urn:li:activity:"]',
  'div[data-id^="urn:li:aggregate:"]',
] as const;

export const NOTIFICATION_CARD_SELECTORS = [
  'article.nt-card',
  'div.nt-card',
  'li.nt-card-list__item',
  '[data-id*="urn:li:fsd_notificationCard"]',
  '[data-view-name*="notification-card"]',
] as const;

const EXCLUDED_POST_ANCESTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name="share-box"]',
  '#msg-overlay',
  '.msg-overlay-list-bubble',
  '[data-sls-ui="true"]',
].join(', ');

const ACTOR_CONTAINER_SELECTORS = [
  '.update-components-actor',
  '.feed-shared-actor',
  '[data-test-id="feed-actor-container"]',
  '[data-view-name*="actor"]',
].join(', ');

const ACTOR_NAME_SELECTORS = [
  '.update-components-actor__title span[aria-hidden="true"]',
  '.update-components-actor__name span[aria-hidden="true"]',
  '.update-components-actor__title',
  '.feed-shared-actor__name',
  '[data-test-id="feed-actor-container"] a span',
  '[data-test-id="feed-actor-container"] a',
  '[data-view-name="feed-actor-name"]',
] as const;

const PROMOTED_META_SELECTORS = [
  '.update-components-actor__sub-description',
  '.feed-shared-actor__sub-description',
  '.update-components-actor__description',
  '[data-view-name*="promoted"]',
  '[data-test-id="feed-actor-container"]',
].join(', ');

const POST_BODY_SELECTORS = [
  '.feed-shared-update-v2__description',
  '.feed-shared-update-v2__description-wrapper',
  '.update-components-text',
  '[data-test-id="main-feed-card-text"]',
].join(', ');

let fallbackCounter = 0;

function ensureElementKey(el: HTMLElement, prefix: string): string {
  const existing = el.getAttribute('data-sls-key');
  if (existing) return existing;
  fallbackCounter += 1;
  const key = `${prefix}-${fallbackCounter}`;
  el.setAttribute('data-sls-key', key);
  return key;
}

function cleanText(text: string | null | undefined): string | null {
  if (!text) return null;
  const normalized = text.trim().replace(/\s+/g, ' ');
  return normalized || null;
}

/**
 * Removes any matched element whose ancestor is also in the candidate set
 * so nested/quoted reposts are never double-gated.
 */
function filterOutNested(candidates: HTMLElement[]): HTMLElement[] {
  const set = new Set<HTMLElement>(candidates);
  return candidates.filter((el) => {
    let parent = el.parentElement;
    while (parent) {
      if (set.has(parent)) {
        return false;
      }
      parent = parent.parentElement;
    }
    return true;
  });
}

export function findFeedPosts(root: ParentNode): HTMLElement[] {
  const raw = Array.from(
    root.querySelectorAll<HTMLElement>(FEED_POST_SELECTORS.join(', '))
  ).filter((el) => !el.closest(EXCLUDED_POST_ANCESTORS));
  return filterOutNested(raw);
}

export function findNotificationCards(root: ParentNode): HTMLElement[] {
  const raw = Array.from(
    root.querySelectorAll<HTMLElement>(NOTIFICATION_CARD_SELECTORS.join(', '))
  ).filter((el) => !el.closest('[data-sls-ui="true"]'));
  return filterOutNested(raw);
}

export interface PostMeta {
  key: string;
  authorName: string | null;
  authorSlug: string | null;
  isPromoted: boolean;
  isRepost: boolean;
}

export function extractPostMeta(card: HTMLElement): PostMeta {
  const key =
    card.getAttribute('data-urn') ||
    card.getAttribute('data-id') ||
    card.getAttribute('componentkey') ||
    ensureElementKey(card, 'post');

  let authorName: string | null = null;
  for (const sel of ACTOR_NAME_SELECTORS) {
    const el = card.querySelector<HTMLElement>(sel);
    const text = cleanText(el?.textContent);
    if (text) {
      authorName = text;
      break;
    }
  }

  let authorSlug: string | null = null;
  const actorRoot = card.querySelector<HTMLElement>(ACTOR_CONTAINER_SELECTORS);
  if (actorRoot) {
    const link = actorRoot.querySelector<HTMLAnchorElement>(
      'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]'
    );
    if (link) {
      authorSlug = extractSlugFromUrl(link.getAttribute('href') || link.href);
      if (!authorName) {
        authorName = cleanText(link.textContent);
      }
    }
  } else {
    // Fallback: inspect profile/company links outside the post body text.
    const links = Array.from(
      card.querySelectorAll<HTMLAnchorElement>(
        'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]'
      )
    );
    for (const link of links) {
      if (link.closest(POST_BODY_SELECTORS)) continue;
      const slug = extractSlugFromUrl(link.getAttribute('href') || link.href);
      if (slug) {
        authorSlug = slug;
        if (!authorName) {
          authorName = cleanText(link.textContent);
        }
        break;
      }
    }
  }

  // Strictly inspect actor metadata headers for "Promoted", never post body text.
  let isPromoted = false;
  const metaNodes = Array.from(card.querySelectorAll<HTMLElement>(PROMOTED_META_SELECTORS));
  for (const node of metaNodes) {
    if (node.closest(POST_BODY_SELECTORS)) continue;
    if (/\bpromoted\b/i.test(node.textContent || '')) {
      isPromoted = true;
      break;
    }
  }

  const headerText =
    card.querySelector('.update-components-header__text-view, .feed-shared-header')
      ?.textContent || '';
  const isRepost = /\breposted\b/i.test(headerText);

  return {
    key,
    authorName,
    authorSlug,
    isPromoted,
    isRepost,
  };
}

export interface NotificationMeta {
  key: string;
  actorName: string | null;
  actorSlug: string | null;
  isUnread: boolean;
}

export function extractNotificationMeta(card: HTMLElement): NotificationMeta {
  const linkHref = card.querySelector<HTMLAnchorElement>('a[href]')?.getAttribute('href');
  const key =
    card.getAttribute('data-id') ||
    card.getAttribute('data-urn') ||
    linkHref ||
    ensureElementKey(card, 'notif');

  let actorName: string | null = null;
  const strongEl = card.querySelector<HTMLElement>(
    '.nt-card__text--3-line strong, strong, [data-view-name*="actor"]'
  );
  actorName = cleanText(strongEl?.textContent);
  if (!actorName) {
    const imgAlt = cleanText(card.querySelector<HTMLImageElement>('img[alt]')?.getAttribute('alt'));
    if (imgAlt) {
      actorName = imgAlt.replace(/\b(view profile|profile photo|photo)\b/gi, '').trim() || null;
    }
  }

  let actorSlug: string | null = null;
  const actorLink = card.querySelector<HTMLAnchorElement>(
    'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]'
  );
  if (actorLink) {
    actorSlug = extractSlugFromUrl(actorLink.getAttribute('href') || actorLink.href);
  }

  const isUnread =
    card.classList.contains('nt-card--unread') ||
    card.getAttribute('data-test-unread') === 'true' ||
    Boolean(card.querySelector('.nt-card__unread-dot, [data-test-unread="true"]'));

  return {
    key,
    actorName,
    actorSlug,
    isUnread,
  };
}
