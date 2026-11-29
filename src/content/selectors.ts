import { SupportedLocale } from '../shared/i18n/locales';
import { extractSlugFromUrl } from '../shared/whitelist';
import { getDomMatchers } from './linkedin-dom-terms';

export const FEED_CONTAINER_SELECTORS = [
  '[data-testid="mainFeed"]',
  '[componentkey*="MainFeed"]',
  '[componentkey*="FeedType_MAIN_FEED"]',
  'div[data-view-name="feed-container"]',
  'section[data-view-name="feed-container"]',
  '#feed-container',
  'main .feed-container',
  '[data-testid="feed-container"]',
  '.scaffold-finite-scroll[data-finite-scroll-hotkey-context="FEED"]',
  'main.scaffold-layout__main .scaffold-finite-scroll',
  'main.scaffold-layout__main [role="feed"]',
  'div[role="feed"]',
] as const;

export const EXPLICIT_FEED_POST_SELECTORS = [
  '[data-view-name="feed-full-update"]',
  '[data-testid="main-feed-activity-card"]',
  '[data-finite-scroll-hotkey-item]',
  '.occludable-update',
  '.feed-shared-update-v2',
  'article.feed-card',
  'article[data-activity-urn]',
  'article[data-urn^="urn:li:activity:"]',
  'article[data-urn^="urn:li:aggregate:"]',
  'article[data-urn^="urn:li:ugcPost:"]',
  'article[data-urn^="urn:li:share:"]',
  'article[data-id^="urn:li:activity:"]',
  'article[data-id^="urn:li:aggregate:"]',
  'div[data-urn^="urn:li:activity:"]',
  'div[data-urn^="urn:li:aggregate:"]',
  'div[data-urn^="urn:li:ugcPost:"]',
  'div[data-urn^="urn:li:share:"]',
  'main [data-urn^="urn:li:activity:"]',
  'main [data-urn^="urn:li:aggregate:"]',
  'main [data-urn^="urn:li:ugcPost:"]',
  'main [data-urn^="urn:li:share:"]',
  'main [data-id^="urn:li:activity:"]',
  'main [data-id^="urn:li:aggregate:"]',
  'main [data-id^="urn:li:ugcPost:"]',
  'main [data-id^="urn:li:share:"]',
] as const;

export const STRUCTURAL_FEED_POST_SELECTORS = [
  '[data-testid="mainFeed"] [role="listitem"]',
  '[componentkey*="MainFeed"] [role="listitem"]',
  '[componentkey*="FeedType_MAIN_FEED"] [role="listitem"]',
  '[data-view-name="feed-container"] [role="listitem"]',
  '#feed-container > article',
  '#feed-container > div',
  'section[data-view-name="feed-container"] > article',
  'section[data-view-name="feed-container"] > div',
  '[role="feed"] [role="listitem"]',
  'main [role="list"] > [role="listitem"]',
] as const;

export const NOTIFICATION_CARD_SELECTORS = [
  'article.nt-card',
  'div.nt-card',
  'li.nt-card-list__item',
  '[data-id*="urn:li:fsd_notificationCard"]',
  '[data-view-name*="notification-card"]',
  'main [role="list"] > [role="listitem"]',
  '[data-testid*="notification"] [role="listitem"]',
] as const;

export const SHARE_BOX_SELECTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name*="share-box"]',
  '[data-testid*="share-box"]',
  '.share-box-feed-entry__top-bar',
].join(', ');

export const FEED_CONTAINER_SELECTOR_STR = FEED_CONTAINER_SELECTORS.join(', ');
const EXPLICIT_FEED_POST_SELECTOR_STR = EXPLICIT_FEED_POST_SELECTORS.join(', ');
const STRUCTURAL_FEED_POST_SELECTOR_STR = STRUCTURAL_FEED_POST_SELECTORS.join(', ');
const NOTIFICATION_CARD_SELECTOR_STR = NOTIFICATION_CARD_SELECTORS.join(', ');

const EXCLUDED_POST_ANCESTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name*="share-box"]',
  '[data-testid*="share-box"]',
  '#msg-overlay',
  '.msg-overlay-list-bubble',
  'header',
  'nav',
  'aside',
  '.comments-comments-list',
  '[role="menu"]',
  '[role="dialog"]',
  '[data-sls-ui="true"]',
].join(', ');

const SHARE_BOX_DESCENDANT_SELECTORS = [
  '.share-box-feed-entry__closed-share-box',
  '[data-view-name*="share-box"]',
  '[data-testid*="share-box"]',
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

const MAX_AUTHOR_NAME_LENGTH = 60;
const HIDDEN_TEXT_SELECTOR = '.visually-hidden, .sr-only, [class*="visually-hidden"]';
const BLOCK_TAGS = new Set([
  'DIV',
  'P',
  'LI',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'BR',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
]);
const FOLLOWER_TAIL_RE = /\s+\d[\d,.\s]*\s*followers?\b.*$/i;

function cleanText(text: string | null | undefined): string | null {
  if (!text) return null;
  const normalized = text.trim().replace(/\s+/g, ' ');
  return normalized || null;
}

function truncateAuthorName(text: string, max = MAX_AUTHOR_NAME_LENGTH): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function dedupeRepeatedName(text: string): string {
  if (text.length > 200) return text;
  const match = /^(.{2,}?)\s*\1$/.exec(text);
  return match ? match[1].trim() : text;
}

function extractVisibleNameFromElement(el: HTMLElement): string | null {
  const parts: string[] = [];

  const walk = (node: Node): boolean => {
    if (node.nodeType === 3) {
      const text = node.textContent ?? '';
      const trimmed = text.trim();
      if (!trimmed) {
        if (parts.length > 0) parts.push(' ');
        return false;
      }
      if (/^[•·]/.test(trimmed) && parts.length > 0) {
        return true;
      }
      parts.push(text);
      return false;
    }
    if (node.nodeType !== 1) return false;
    const elem = node as HTMLElement;
    const tag = elem.tagName.toUpperCase();
    if (tag === 'SVG' || tag === 'IMG' || tag === 'BUTTON') {
      return false;
    }
    if (elem.matches(HIDDEN_TEXT_SELECTOR)) {
      return false;
    }
    if (tag === 'BR') {
      return parts.join('').trim().length > 0;
    }
    const isBlock = BLOCK_TAGS.has(tag);
    for (const child of elem.childNodes) {
      if (walk(child)) return true;
    }
    if (isBlock && parts.join('').trim().length > 0) {
      return true;
    }
    return false;
  };

  walk(el);
  return cleanText(parts.join(''));
}

function cleanAuthorDisplayName(
  text: string | null | undefined,
  locale: SupportedLocale = 'en'
): string | null {
  const normalized = cleanText(text);
  if (!normalized) return null;
  const deduped = dedupeRepeatedName(normalized);
  const stripped = deduped
    .replace(getDomMatchers(locale).connectionSuffixRe, '')
    .replace(FOLLOWER_TAIL_RE, '')
    .trim();
  const base = stripped || deduped;
  return truncateAuthorName(base);
}

function hasShareBoxComposer(
  el: HTMLElement,
  checkButtonText: boolean,
  locale: SupportedLocale
): boolean {
  if (el.matches(SHARE_BOX_DESCENDANT_SELECTORS) || el.querySelector(SHARE_BOX_DESCENDANT_SELECTORS)) {
    return true;
  }
  if (!checkButtonText) return false;
  const startPostRe = getDomMatchers(locale).startPostRe;
  const buttons = el.querySelectorAll<HTMLButtonElement>('button');
  for (const btn of buttons) {
    if (startPostRe.test(btn.textContent?.trim() || '')) {
      return true;
    }
  }
  return false;
}

function isLikelyFeedPost(
  el: HTMLElement,
  isExplicit: boolean,
  locale: SupportedLocale
): boolean {
  if (el.closest(EXCLUDED_POST_ANCESTORS)) return false;
  if (hasShareBoxComposer(el, !isExplicit, locale)) return false;

  const text = el.textContent?.trim() || '';
  if (!text && !el.querySelector('img, video, iframe')) {
    return false;
  }

  if (isExplicit) return true;

  // Let explicit post elements own the overlay & URN key instead of their outer structural wrapper.
  if (el.querySelector(EXPLICIT_FEED_POST_SELECTOR_STR)) {
    return false;
  }
  if (el.querySelector(getDomMatchers(locale).socialActionSelector)) {
    return true;
  }
  const hasActorLink = Boolean(
    el.querySelector('a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]')
  );
  if (hasActorLink && (text.length >= 15 || Boolean(el.querySelector('img, video')))) {
    return true;
  }
  return false;
}

/**
 * Drops wrapper elements that contain multiple candidate posts so a feed wrapper
 * is never collapsed as if it were a single post.
 */
function removeMultiPostWrappers(candidates: HTMLElement[]): HTMLElement[] {
  const candidateSet = new Set<HTMLElement>(candidates);
  const descendantCounts = new Map<HTMLElement, number>();

  for (const el of candidates) {
    let parent = el.parentElement;
    while (parent) {
      if (candidateSet.has(parent)) {
        descendantCounts.set(parent, (descendantCounts.get(parent) ?? 0) + 1);
      }
      parent = parent.parentElement;
    }
  }

  return candidates.filter((el) => (descendantCounts.get(el) ?? 0) < 2);
}

/**
 * Removes any matched element whose ancestor is also in the candidate set
 * so nested/quoted reposts are never double-hidden.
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

export function findFeedPosts(
  root: ParentNode,
  locale: SupportedLocale = 'en'
): HTMLElement[] {
  const seen = new Set<HTMLElement>();
  const matched: HTMLElement[] = [];

  for (const el of root.querySelectorAll<HTMLElement>(EXPLICIT_FEED_POST_SELECTOR_STR)) {
    if (!seen.has(el) && isLikelyFeedPost(el, true, locale)) {
      seen.add(el);
      matched.push(el);
    }
  }

  for (const el of root.querySelectorAll<HTMLElement>(STRUCTURAL_FEED_POST_SELECTOR_STR)) {
    if (!seen.has(el) && isLikelyFeedPost(el, false, locale)) {
      seen.add(el);
      matched.push(el);
    }
  }

  if (matched.length === 0) {
    const containers = root.querySelectorAll<HTMLElement>(FEED_CONTAINER_SELECTOR_STR);
    for (const container of containers) {
      const childHost =
        container.querySelector<HTMLElement>('.scaffold-finite-scroll__content') ?? container;
      for (const child of Array.from(childHost.children)) {
        if (
          child instanceof HTMLElement &&
          (child.tagName === 'DIV' || child.tagName === 'ARTICLE') &&
          !seen.has(child) &&
          isLikelyFeedPost(child, false, locale)
        ) {
          seen.add(child);
          matched.push(child);
        }
      }
    }
  }

  return filterOutNested(removeMultiPostWrappers(matched));
}

export function findNotificationCards(root: ParentNode): HTMLElement[] {
  const raw = Array.from(
    root.querySelectorAll<HTMLElement>(NOTIFICATION_CARD_SELECTOR_STR)
  ).filter((el) => {
    if (el.closest('header, nav, aside, [role="menu"], [role="dialog"], [data-sls-ui="true"]')) {
      return false;
    }
    const text = el.textContent?.trim() || '';
    return Boolean(text || el.querySelector('img'));
  });
  return filterOutNested(removeMultiPostWrappers(raw));
}

export interface PostMeta {
  key: string;
  authorName: string | null;
  authorSlug: string | null;
  isPromoted: boolean;
  isRepost: boolean;
}

function findDescendantUrn(card: HTMLElement): string | null {
  const urnEl = card.querySelector<HTMLElement>(
    '[data-urn^="urn:li:"]:not([data-sls-ui="true"] *), [data-id^="urn:li:"]:not([data-sls-ui="true"] *)'
  );
  if (!urnEl || urnEl.closest('[data-sls-ui="true"]')) return null;
  return urnEl.getAttribute('data-urn') || urnEl.getAttribute('data-id');
}

export function extractPostMeta(
  card: HTMLElement,
  locale: SupportedLocale = 'en'
): PostMeta {
  const matchers = getDomMatchers(locale);
  const key =
    card.getAttribute('data-urn') ||
    card.getAttribute('data-id') ||
    card.getAttribute('componentkey') ||
    findDescendantUrn(card) ||
    ensureElementKey(card, 'post');

  let authorName: string | null = null;
  for (const sel of ACTOR_NAME_SELECTORS) {
    const el = card.querySelector<HTMLElement>(sel);
    if (!el) continue;
    const text = cleanAuthorDisplayName(extractVisibleNameFromElement(el), locale);
    if (text) {
      authorName = text;
      break;
    }
  }

  let authorSlug: string | null = null;
  const actorRoot = card.querySelector<HTMLElement>(ACTOR_CONTAINER_SELECTORS);
  if (actorRoot) {
    const links = Array.from(
      actorRoot.querySelectorAll<HTMLAnchorElement>(
        'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]'
      )
    );
    for (const link of links) {
      const slug = extractSlugFromUrl(link.getAttribute('href') || link.href);
      if (slug && !authorSlug) {
        authorSlug = slug;
      }
      if (!authorName) {
        authorName = cleanAuthorDisplayName(extractVisibleNameFromElement(link), locale);
      }
      if (authorSlug && authorName) break;
    }
  } else {
    // Fallback for modern React SDUI cards: inspect profile/company links outside post body text.
    const links = Array.from(
      card.querySelectorAll<HTMLAnchorElement>(
        'a[href*="/in/"], a[href*="/company/"], a[href*="/school/"]'
      )
    );
    for (const link of links) {
      if (link.closest(POST_BODY_SELECTORS)) continue;
      const slug = extractSlugFromUrl(link.getAttribute('href') || link.href);
      if (!slug) continue;
      if (!authorSlug) {
        authorSlug = slug;
      }
      if (!authorName) {
        authorName = cleanAuthorDisplayName(extractVisibleNameFromElement(link), locale);
      }
      if (authorSlug && authorName) break;
    }

    if (!authorName) {
      const avatarImg = card.querySelector<HTMLImageElement>(
        'a[href*="/in/"] img[alt], a[href*="/company/"] img[alt], a[href*="/school/"] img[alt]'
      );
      const altName = cleanText(avatarImg?.getAttribute('alt'));
      if (altName) {
        authorName = cleanAuthorDisplayName(
          altName.replace(matchers.altNoiseRe, '').trim(),
          locale
        );
      }
    }
  }

  // Strictly inspect actor metadata headers or short leaf SDUI badges for "Promoted", never post body text.
  let isPromoted = false;
  const metaNodes = Array.from(card.querySelectorAll<HTMLElement>(PROMOTED_META_SELECTORS));
  for (const node of metaNodes) {
    if (node.closest(POST_BODY_SELECTORS)) continue;
    if (matchers.promotedContainsRe.test(node.textContent || '')) {
      isPromoted = true;
      break;
    }
  }

  if (!isPromoted) {
    const leafCandidates = card.querySelectorAll<HTMLElement>('span, p, div');
    const maxInspect = Math.min(leafCandidates.length, 40);
    for (let i = 0; i < maxInspect; i += 1) {
      const node = leafCandidates[i];
      if (node.children.length > 0) continue;
      if (node.closest(POST_BODY_SELECTORS)) continue;
      if (node.closest('[data-sls-ui="true"]')) continue;
      const text = node.textContent?.trim() || '';
      if (text.length <= 24 && matchers.promotedExactRe.test(text)) {
        const parentEl = node.parentElement;
        const parentText = parentEl?.textContent?.trim() || '';
        if (parentText.length > 60) continue;
        if (parentEl?.tagName === 'P' && parentText !== text) continue;
        isPromoted = true;
        break;
      }
    }
  }

  const headerText =
    card.querySelector('.update-components-header__text-view, .feed-shared-header')
      ?.textContent || '';
  const isRepost = matchers.repostedRe.test(headerText);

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

const GENERIC_PROFILE_PATH_RE = /^\/(?:mwlite\/)?(in|company|school)\/[^/?#]+\/?$/i;

function isGenericProfileHref(href: string | null | undefined): boolean {
  if (!href) return false;
  try {
    const url = new URL(href, 'https://www.linkedin.com');
    return GENERIC_PROFILE_PATH_RE.test(url.pathname);
  } catch {
    return false;
  }
}

export function extractNotificationMeta(
  card: HTMLElement,
  locale: SupportedLocale = 'en'
): NotificationMeta {
  const linkHref = card.querySelector<HTMLAnchorElement>('a[href]')?.getAttribute('href');
  const usableLinkHref = linkHref && !isGenericProfileHref(linkHref) ? linkHref : null;
  const key =
    card.getAttribute('data-id') ||
    card.getAttribute('data-urn') ||
    findDescendantUrn(card) ||
    usableLinkHref ||
    ensureElementKey(card, 'notif');

  let actorName: string | null = null;
  const strongEl = card.querySelector<HTMLElement>(
    '.nt-card__text--3-line strong, strong, [data-view-name*="actor"]'
  );
  if (strongEl) {
    actorName = cleanAuthorDisplayName(extractVisibleNameFromElement(strongEl), locale);
  }
  if (!actorName) {
    const imgAlt = cleanText(card.querySelector<HTMLImageElement>('img[alt]')?.getAttribute('alt'));
    if (imgAlt) {
      actorName = cleanAuthorDisplayName(
        imgAlt.replace(getDomMatchers(locale).altNoiseRe, '').trim(),
        locale
      );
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
